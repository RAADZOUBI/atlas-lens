import { config } from './config';
import { db } from './db';

// The one door to the AI. The key is used here and nowhere else; the page never sees it. Every call is counted with
// what it cost, and when the month's or the day's limit is reached the door closes and the ready answers take over.

export const MODEL = 'claude-sonnet-5-6';
export const MODEL_NAME = 'Claude Sonnet 5.6';
// US dollars for a million tokens, from Anthropic's price page on 25 Dec 2026: read, kept in the cache, read from it, written.
const PRICE = { in: 2, keep: 2.5, cached: 0.1, out: 10 };

export type Place = 'today' | 'holmes' | 'debrief' | 'studio' | 'review';
export type Why = 'no_key' | 'real_data' | 'limit' | 'busy' | 'fast' | 'key' | 'credit' | 'down' | 'refused' | 'short';
const SAY: Record<Why, string> = {
  no_key: 'The AI is not switched on yet.',
  real_data: 'The AI works on the demo agency only, until the stronger sign-in is in.',
  limit: 'The AI’s spending limit is reached, so it stopped.',
  busy: 'One question at a time: the last one is still being answered.',
  fast: 'That is a lot of questions in one minute. Wait a moment, then ask again.',
  key: 'The AI’s key was refused. Check it in the host’s secrets.',
  credit: 'The AI account has no credit left.',
  down: 'The AI did not answer just now.',
  refused: 'The AI would not answer that.',
  short: 'The answer came back incomplete.',
};
export class AiError extends Error {
  constructor(public why: Why) {
    super(SAY[why]);
  }
}

// Live answers for the demo agency only. A real agency's buyers go to no outside service before Raed says so.
export const aiOn = (demo: boolean): boolean => !!config.aiKey && demo;

let trouble: { why: Why; at: string } | null = null;

export async function spent(): Promise<{ month: number; day: number; questions: number }> {
  const r = await db().query(
    `select coalesce(sum(usd), 0)::float as month, count(*)::int as questions,
            coalesce(sum(usd) filter (where date_trunc('day', at at time zone 'Asia/Dubai') = date_trunc('day', now() at time zone 'Asia/Dubai')), 0)::float as day
       from ai_use where date_trunc('month', at at time zone 'Asia/Dubai') = date_trunc('month', now() at time zone 'Asia/Dubai')`,
  );
  return r.rows[0];
}
const over = (s: { month: number; day: number }) => s.month >= config.aiMonthUsd || s.day >= config.aiDayUsd;

export async function aiState(demo: boolean) {
  const s = await spent();
  const why: Why | null = !config.aiKey ? 'no_key' : !demo ? 'real_data' : over(s) ? 'limit' : null;
  return { on: !why, why, say: why ? SAY[why] : null, model: MODEL_NAME, ...s, month_limit: config.aiMonthUsd, day_limit: config.aiDayUsd, trouble: trouble && { say: SAY[trouble.why], at: trouble.at } };
}

// --- one call ---------------------------------------------------------------------------------------

type Block = { type: string; text?: string; id?: string; name?: string; input?: Record<string, unknown>; [k: string]: unknown };
type Turn = { role: 'user' | 'assistant'; content: string | Block[] };
type Got = { content: Block[]; stop_reason: string; usage: { input_tokens?: number; output_tokens?: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null } };

const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
async function call(body: object, until: number): Promise<Got> {
  for (let n = 0; ; n++) {
    let r: Response | null = null;
    try {
      r = await fetch(config.aiUrl + '/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'anthropic-version': '2026-10-21', 'x-api-key': config.aiKey },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(Math.max(1000, until - Date.now())),
      });
      if (r.ok) return (await r.json()) as Got;
    } catch (e) {
      console.error('[ai] no answer:', (e as Error).name);
    }
    if (r) {
      const e = ((await r.json().catch(() => null)) as { error?: { type?: string; message?: string } } | null)?.error;
      console.error(`[ai] ${r.status} ${e?.type ?? ''}: ${(e?.message ?? '').slice(0, 200)}`);
      if (r.status === 401 || r.status === 403) throw new AiError('key');
      if (r.status === 402 || /credit balance/i.test(e?.message ?? '')) throw new AiError('credit');
      if (r.status < 500 && r.status !== 429 && r.status !== 408) throw new AiError('down');
    }
    if (n >= 1 || Date.now() + 4000 > until) throw new AiError('down');
    await wait(Math.min(5, Number(r?.headers.get('retry-after')) || 1.5) * 1000);
  }
}

// --- one question -----------------------------------------------------------------------------------

export type Tool = { name: string; description: string; input_schema: object };
export type Job = {
  person: string;
  place: Place;
  system: string[]; // the rules, then what this person may see; both are kept in the AI's cache between questions
  turns: Turn[];
  schema: object; // the shape the answer has to come in
  tools?: Tool[];
  run?: (name: string, input: Record<string, unknown>) => Promise<string> | string;
  // Reads the answer. What it returns as text is sent back once, for the AI to put right.
  judge?: (answer: Record<string, unknown>) => string | null;
  // A long read beside the questions of the same person: its own lane, more time, more thought.
  lane?: string;
  seconds?: number;
  effort?: 'low' | 'medium' | 'high';
  max?: number;
};
const running = new Set<string>();
const lately = new Map<string, number[]>();
const ROUNDS = 6;

export async function talk(job: Job): Promise<Record<string, unknown>> {
  if (!config.aiKey) throw new AiError('no_key');
  if (over(await spent())) throw new AiError('limit');
  const lane = job.lane ?? job.person;
  const mine = (lately.get(lane) ?? []).filter((t) => Date.now() - t < 60_000);
  if (running.has(lane)) throw new AiError('busy');
  if (mine.length >= 12) throw new AiError('fast');
  lately.set(lane, [...mine, Date.now()]);
  running.add(lane);
  const until = Date.now() + (job.seconds ?? 75) * 1000;
  const use = { calls: 0, in: 0, out: 0, usd: 0 };
  let id: string | null = null;
  let ended = 'ok';
  try {
    id = (await db().query('insert into ai_use (person_id, place) values ($1, $2) returning id', [job.person, job.place])).rows[0].id;
    const turns: Turn[] = [...job.turns];
    let fixed = false, again = false;
    for (let round = 0; round < ROUNDS + 2; round++) {
      if (round && over(await spent())) throw new AiError('limit');
      const got = await call(
        {
          model: MODEL,
          max_tokens: job.max ?? 6000, // its thinking counts too
          cache_control: { type: 'ephemeral' },
          system: job.system.map((text) => ({ type: 'text', text, cache_control: { type: 'ephemeral' } })),
          ...(job.tools?.length ? { tools: job.tools, tool_choice: { type: round >= ROUNDS - 1 ? 'none' : 'auto' } } : {}),
          thinking: { type: 'adaptive' },
          output_config: { effort: job.effort ?? 'low', format: { type: 'json_schema', schema: job.schema } },
          messages: turns,
        },
        until,
      );
      const u = got.usage ?? {}, keep = u.cache_creation_input_tokens ?? 0, cached = u.cache_read_input_tokens ?? 0;
      use.calls++;
      use.in += (u.input_tokens ?? 0) + keep + cached;
      use.out += u.output_tokens ?? 0;
      use.usd += ((u.input_tokens ?? 0) * PRICE.in + keep * PRICE.keep + cached * PRICE.cached + (u.output_tokens ?? 0) * PRICE.out) / 1e6;
      await db().query('update ai_use set calls = $2, tokens_in = $3, tokens_out = $4, usd = $5 where id = $1', [id, use.calls, use.in, use.out, use.usd]);

      if (got.stop_reason === 'refusal') throw new AiError('refused');
      if (got.stop_reason === 'schema_enforcement_failed' && !again) { again = true; continue; }
      if (got.stop_reason === 'tool_use' && job.run) {
        // Its thinking goes back exactly as it came.
        turns.push({ role: 'assistant', content: got.content });
        const back: Block[] = [];
        for (const b of got.content.filter((x) => x.type === 'tool_use')) {
          let text: string, bad = false;
          try { text = await job.run(String(b.name), b.input ?? {}); } catch (e) { bad = true; text = (e as Error).message || 'That could not be read.'; }
          back.push({ type: 'tool_result', tool_use_id: b.id, content: text.slice(0, 24_000), ...(bad ? { is_error: true } : {}) });
        }
        turns.push({ role: 'user', content: back });
        continue;
      }
      if (got.stop_reason !== 'end_turn' && got.stop_reason !== 'stop_sequence') throw new AiError('short');
      const answer = parse(got.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join(''));
      if (!answer) throw new AiError('short');
      const wrong = fixed ? null : job.judge?.(answer) ?? null;
      if (!wrong) { trouble = null; return answer; }
      fixed = true;
      turns.push({ role: 'assistant', content: got.content }, { role: 'user', content: wrong });
    }
    throw new AiError('short');
  } catch (e) {
    const a = e instanceof AiError ? e : null;
    ended = a?.why ?? 'error';
    if (a && ['key', 'credit', 'down'].includes(a.why)) trouble = { why: a.why, at: new Date().toISOString() };
    throw e;
  } finally {
    running.delete(lane);
    if (id) await db().query('update ai_use set ended = $2 where id = $1', [id, ended]).catch(() => {});
  }
}
function parse(t: string): Record<string, unknown> | null {
  for (const s of [t, t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)]) {
    try {
      const x: unknown = JSON.parse(s);
      if (x && typeof x === 'object' && !Array.isArray(x)) return x as Record<string, unknown>;
    } catch { /* not that */ }
  }
  return null;
}
