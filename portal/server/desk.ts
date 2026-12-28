import express, { type NextFunction, type Request, type Response } from 'express';
import { answersPct, type Afile } from '../shared/afile';
import { first, names, type Job } from '../shared/desk';
import { meterIn, meterStop } from '../shared/meters';
import type { User } from './auth';
import { aiOn } from './ai';
import { areaName, developer, dubaiNow, guess, project, projectList, scoresOf, whyOf } from './book';
import { building, buildings, type Building } from './buildings';
import { db, tx, type Q } from './db';
import { engineStatus } from './engine';
import { canOpenDesk, isCeo } from './policy';
import { buyersFor, fitsFor, liveListings } from './buyers';
import { jobStates } from './jobs';

// The agency's records, read and changed. One call brings everything a person may see; every change is saved here,
// checked here, and written down on the buyer's or the deal's own timeline.

export const desk = express.Router();
const wrap =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res).catch(next);
  };
const no = (res: Response, status: number, message: string, error = 'refused') => void res.status(status).json({ error, message });
const D = (c: string) => `to_char(${c}, 'YYYY-MM-DD') as ${c.split('.').pop()}`;

// The agency's own clock. A demo agency stands at its demo day; a real one is at today.
export async function clock(q: Q = db()): Promise<{ today: string; now: string; demo: boolean }> {
  const r = (await q.query(`select a.demo, d.demo_day from agency a left join demo_state d on true limit 1`)).rows[0];
  const at = r?.demo && r.demo_day ? new Date(r.demo_day) : new Date();
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(at).map((x) => [x.type, x.value]));
  return { today: `${p.year}-${p.month}-${p.day}`, now: `${p.hour}:${p.minute}`, demo: !!r?.demo };
}

// Everything this person may see, and nothing else. The Desk's pages read it, and so does the AI: it can never know more
// than the person who asks.
export async function recordsFor(u: User) {
  const ceo = isCeo(u);
  const mine = ceo ? '' : ' where x.agent_id = $1';
  const p = ceo ? [] : [u.id];
  const q = (sql: string, a: unknown[] = []) => db().query(sql, a).then((r) => r.rows);
  const [t, agency, people, buyers, deals, listings, tasks, meetings, touches, replies, invoices, licences, watches, seen, links, approvals, opens] = await Promise.all([
    clock(),
    q(`select id, name, mark, city, office_no, trade_licence_no, month_target, demo from agency limit 1`),
    q(`select id, name, role, title, photo, phone, email, month_target, first_reply_min, fee_share::float from person where active order by sort`),
    q(`select x.id, x.name, x.kind, x.agent_id, x.is_client, x.brief, x.afile, x.phone, x.email, x.photo, x.news_ok, x.taste, x.first_home, x.residency, x.income_aed::float, x.limit_aed::float, x.source, ${D('x.enquired_on')}, ${D('x.last_talk')}, x.prefers, x.angle, x.blockers, x.matches, x.moments, x.care, x.demo from buyer x${mine} order by x.created_at, x.id`, p),
    q(`select x.id, x.buyer_id, coalesce(x.client_name, b.name) as name, x.agent_id, x.building_key, x.listing_id, x.unit, x.price_aed::float, x.stage, ${D('x.reserved_on')}, ${D('x.last_activity')}, x.next_step, ${D('x.next_due')}, ${D('x.opened_on')}, x.source, x.steps, x.offers, ${D('x.lost_on')}, x.demo from deal x left join buyer b on b.id = x.buyer_id${mine} order by x.id`, p),
    q(`select id, building_key, name, area, unit_type, size_ft2::float, floor, asking_aed::float, ${D('listed_on')}, agent_id, advert_permit, ${D('permit_ends')}, leads, viewings, offers, leads_pf, leads_by, spend_aed::float, owner_name, plan, facts, status, demo from listing where status = 'live' order by created_at, id`),
    q(`select x.id, x.title, x.owner_id, ${D('x.due')}, ${D('x.done_on')}, x.deal_id, x.kind, x.draft, x.job, x.demo from task x${ceo ? '' : ' where x.owner_id = $1'} order by x.due nulls last, x.id`, p),
    q(`select x.id, ${D('x.day')}, x.time, x.kind, x.title, x.agent_id, x.buyer_id, x.building_key, x.minutes, ${D('x.done_on')}, x.note, x.demo from meeting x${mine} order by x.day, x.time`, p),
    q(`select x.id::int, x.buyer_id, x.deal_id, ${D('x.day')}, x.kind, x.title, x.note, x.by_id, x.demo, x.created_at from touch x${ceo ? '' : ' left join buyer b on b.id = x.buyer_id left join deal d on d.id = x.deal_id where coalesce(b.agent_id, d.agent_id) = $1'} order by x.day desc, x.id desc limit 600`, p),
    q(`select id, buyer_id, deal_id, listing_id, to_name, title, why, source, channel, text, facts, from_id, status, ${D('later_until')}, decided_at from reply${ceo ? '' : ' where from_id = $1'} order by created_at desc limit 300`, p),
    ceo ? q(`select id, deal_id, payer, payer_kind, amount::float, status, ${D('due_on')}, ${D('sent_on')}, ${D('paid_on')}, demo from invoice order by due_on nulls first`) : [],
    ceo ? q(`select id, kind, person_id, number, ${D('ends_on')}, renewal, demo from licence order by ends_on nulls last`) : [],
    q(`select key, alerts from watch where person_id = $1 order by added_at`, [u.id]),
    q(`select key from seen where person_id = $1`, [u.id]),
    q(`select id, state, note, at from link_state`),
    q(`select a.id, a.piece_id, a.asked_at, a.asked_by, x.title, x.kind, x.buyer_id from approval a join piece x on x.id = a.piece_id where a.status = 'waiting'${ceo ? '' : ' and a.asked_by = $1'} order by a.asked_at`, p),
    q(`select e.id::int, e.at, e.kind, e.buyer_id, e.piece_id, e.data, x.title, exists (select 1 from event r where r.piece_id = e.piece_id and r.kind = 'agent_answer' and (r.data->>'to')::bigint = e.id) as answered from event e join piece x on x.id = e.piece_id left join buyer b on b.id = e.buyer_id where e.kind in ('opened','read','question','answered','viewing','reply','changed')${ceo ? '' : ' and b.agent_id = $1'} order by e.at desc limit 80`, p),
  ]);
  const keys = new Set<string>();
  for (const x of [...deals, ...listings, ...meetings]) if (x.building_key) keys.add(x.building_key);
  for (const w of watches) keys.add(w.key);
  const found = new Map<string, string>();
  for (const b of buyers) for (const m of b.matches as { find?: string; key?: string }[]) {
    if (!m.key && m.find) m.key = found.get(m.find) ?? buildings().find((x) => x.name === m.find)?.key;
    if (m.key) keys.add(m.key);
  }
  const homes: Record<string, Building> = {};
  const projects: Record<string, unknown> = {};
  for (const k of keys) {
    if (k.startsWith('p:')) { const x = project(k); if (x) projects[k] = x; }
    else { const b = building(k); if (b) homes[k] = b; }
  }
  for (const b of buyers) b.afile_pct = answersPct(b.afile as Afile);
  const given = (tasks as { job: Job | null }[]).filter((x) => x.job), states = await jobStates(db(), given.map((x) => x.job as Job));
  given.forEach((x, i) => { (x.job as Job).state = states[i]; });
  const stock = await liveListings();
  const fits = Object.fromEntries((await buyersFor(u)).filter((b) => !b.is_client).map((b) => [b.id, fitsFor(b, stock, 6)]));
  return { ...t, ai: aiOn(t.demo), fits, me: { id: u.id, ceo }, agency: agency[0], people, buyers, deals, listings, tasks, meetings, touches, replies, invoices, licences, watches, seen: seen.map((s) => s.key), links, approvals, opens, homes, projects, dubai: dubaiNow(), engine: { name: engineStatus().engine, data_as_of: engineStatus().data_as_of }, counts: { projects: projectList().length, buildings: buildings().length } };
}
desk.get('/records', wrap(async (req, res) => void res.json(await recordsFor(req.user as User))));

// --- changes ---------------------------------------------------------------------------------------

type Kind = 'text' | 'num' | 'date' | 'json' | 'bool';
type Table = { cols: Record<string, Kind>; need: string[]; prefix: string; ceo?: boolean; own?: string };
const T: Record<string, Table> = {
  deal: { prefix: 'd', own: 'agent_id', need: ['agent_id', 'building_key', 'stage'], cols: { buyer_id: 'text', client_name: 'text', agent_id: 'text', building_key: 'text', listing_id: 'text', unit: 'text', price_aed: 'num', stage: 'text', reserved_on: 'date', last_activity: 'date', next_step: 'text', next_due: 'date', opened_on: 'date', source: 'text', steps: 'json', offers: 'json', lost_on: 'date' } },
  buyer: { prefix: 'b', own: 'agent_id', need: ['name', 'agent_id'], cols: { name: 'text', kind: 'text', agent_id: 'text', is_client: 'bool', brief: 'json', afile: 'json', phone: 'text', email: 'text', news_ok: 'bool', taste: 'text', first_home: 'bool', residency: 'text', income_aed: 'num', limit_aed: 'num', source: 'text', enquired_on: 'date', last_talk: 'date', prefers: 'text', angle: 'text', blockers: 'json', matches: 'json', moments: 'json', care: 'json' } },
  listing: { prefix: 'l', own: 'agent_id', need: ['building_key', 'name', 'unit_type', 'asking_aed'], cols: { building_key: 'text', name: 'text', area: 'text', unit_type: 'text', size_ft2: 'num', floor: 'text', asking_aed: 'num', listed_on: 'date', agent_id: 'text', advert_permit: 'text', permit_ends: 'date', leads: 'num', viewings: 'num', offers: 'num', leads_pf: 'num', leads_by: 'num', spend_aed: 'num', owner_name: 'text', plan: 'json', facts: 'json', status: 'text' } },
  task: { prefix: 't', own: 'owner_id', need: ['title', 'owner_id'], cols: { title: 'text', owner_id: 'text', due: 'date', done_on: 'date', deal_id: 'text', kind: 'text', draft: 'text' } },
  meeting: { prefix: 'm', own: 'agent_id', need: ['day', 'title', 'agent_id'], cols: { day: 'date', time: 'text', kind: 'text', title: 'text', agent_id: 'text', buyer_id: 'text', building_key: 'text', minutes: 'num', done_on: 'date', note: 'text' } },
  invoice: { prefix: 'i', ceo: true, need: ['payer', 'amount', 'status'], cols: { deal_id: 'text', payer: 'text', payer_kind: 'text', amount: 'num', status: 'text', due_on: 'date', sent_on: 'date', paid_on: 'date' } },
  licence: { prefix: 'c', ceo: true, need: ['kind'], cols: { kind: 'text', person_id: 'text', number: 'text', ends_on: 'date', renewal: 'text' } },
  agency: { prefix: 'a', ceo: true, need: ['name'], cols: { name: 'text', mark: 'text', city: 'text', office_no: 'text', trade_licence_no: 'text', month_target: 'num' } },
  person: { prefix: 'u', ceo: true, need: ['name'], cols: { title: 'text', phone: 'text', email: 'text', month_target: 'num', first_reply_min: 'num', fee_share: 'num', broker_no: 'text' } },
};
// Only the tables and the fields written above: a name like “constructor” is not one of them.
const tableOf = (name: string): Table | null => (Object.hasOwn(T, name) ? T[name] : null);
const STAGES = ['enquiry', 'viewing', 'offer', 'reservation', 'spa', 'closed'];

function clean(t: Table, body: Record<string, unknown>): { cols: string[]; vals: unknown[] } | string {
  const cols: string[] = [];
  const vals: unknown[] = [];
  for (const [k, v] of Object.entries(body)) {
    const kind = Object.hasOwn(t.cols, k) ? t.cols[k] : null;
    if (!kind) return `“${k}” can’t be changed here.`;
    let x: unknown = v === '' ? null : v;
    if (x !== null) {
      if (kind === 'num') { x = Number(x); if (!Number.isFinite(x) || (x as number) < 0 || (x as number) > 1e11) return `“${k.replace(/_/g, ' ')}” has to be a number.`; }
      else if (kind === 'date') { if (typeof x !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(x) || Number.isNaN(Date.parse(x))) return `“${k.replace(/_/g, ' ')}” has to be a date.`; }
      else if (kind === 'bool') { if (typeof x !== 'boolean') return `“${k}” is yes or no.`; }
      else if (kind === 'json') { x = JSON.stringify(x); if ((x as string).length > 40000) return 'That is too long.'; }
      else { if (typeof x !== 'string') x = String(x); x = (x as string).trim().slice(0, 4000); if (k === 'stage' && !STAGES.includes(x as string)) return 'No such stage.'; }
    }
    cols.push(k);
    vals.push(x);
  }
  return { cols, vals };
}
export async function note(c: Q, t: { buyer_id?: string | null; deal_id?: string | null; kind: string; title: string; note?: string | null; by: string }): Promise<void> {
  const { today } = await clock(c);
  await c.query('insert into touch (buyer_id, deal_id, day, kind, title, note, by_id) values ($1,$2,$3,$4,$5,$6,$7)', [t.buyer_id ?? null, t.deal_id ?? null, today, t.kind, t.title.slice(0, 300), t.note?.slice(0, 2000) ?? null, t.by]);
  if (t.deal_id) await c.query('update deal set last_activity = $2, updated_at = now() where id = $1', [t.deal_id, today]);
  if (t.buyer_id && ['call', 'meeting', 'message', 'viewing', 'holmes'].includes(t.kind)) await c.query('update buyer set last_talk = $2 where id = $1', [t.buyer_id, today]);
}
const may = (u: User, t: Table, row: Record<string, unknown>) => isCeo(u) || (!t.ceo && (!t.own || row[t.own] === u.id));
const STAGE_WORD: Record<string, string> = { enquiry: 'Enquiry', viewing: 'Viewing', offer: 'Offer', reservation: 'Reservation', spa: 'SPA signed', closed: 'Closed' };

desk.post(
  '/records/:table',
  wrap(async (req, res) => {
    const u = req.user as User;
    const t = tableOf(req.params.table);
    if (!t || ['agency', 'person'].includes(req.params.table)) return no(res, 404, 'No such record.', 'not_found');
    const body = { ...(req.body ?? {}) } as Record<string, unknown>;
    if (req.params.table === 'listing' && !isCeo(u) && !body.agent_id) body.agent_id = u.id; // an agent's new listing is theirs
    const c = clean(t, body);
    if (typeof c === 'string') return no(res, 400, c);
    for (const n of t.need) if (body[n] === undefined || body[n] === null || body[n] === '') return no(res, 400, `“${n.replace(/_id$|_key$|_aed$/, '').replace(/_/g, ' ')}” is needed.`);
    if (!may(u, t, body)) return no(res, 403, 'That belongs to another agent.');
    if (body.building_key && !building(String(body.building_key))) return no(res, 400, 'Pick the building from the list, so its numbers can be read from the engine.');
    const id = t.prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    await tx(async (q) => {
      const { today } = await clock(q);
      if (req.params.table === 'deal') {
        if (!('opened_on' in body)) { c.cols.push('opened_on'); c.vals.push(today); }
        if (!('last_activity' in body)) { c.cols.push('last_activity'); c.vals.push(today); }
        if (!('reserved_on' in body) && ['reservation', 'spa', 'closed'].includes(String(body.stage))) { c.cols.push('reserved_on'); c.vals.push(today); }
      }
      if (req.params.table === 'buyer') { if (!('kind' in body)) { c.cols.push('kind'); c.vals.push('End user'); } if (!('enquired_on' in body)) { c.cols.push('enquired_on'); c.vals.push(today); } }
      if (req.params.table === 'listing' && !('listed_on' in body)) { c.cols.push('listed_on'); c.vals.push(today); }
      await q.query(`insert into ${req.params.table} (id, ${c.cols.join(', ')}) values ($1, ${c.cols.map((_, i) => '$' + (i + 2)).join(', ')})`, [id, ...c.vals]);
      if (req.params.table === 'deal') await note(q, { deal_id: id, buyer_id: (body.buyer_id as string) ?? null, kind: 'stage', title: `Deal opened at ${STAGE_WORD[String(body.stage)]}`, by: u.id });
      if (req.params.table === 'buyer') await note(q, { buyer_id: id, kind: 'enquiry', title: `Added${body.source ? ', from ' + body.source : ''}`, by: u.id });
    });
    res.json({ ok: true, id });
  }),
);

desk.patch(
  '/records/:table/:id',
  wrap(async (req, res) => {
    const u = req.user as User;
    const name = req.params.table;
    const t = tableOf(name);
    if (!t) return no(res, 404, 'No such record.', 'not_found');
    const was = (await db().query(`select * from ${name} where id = $1`, [req.params.id])).rows[0];
    if (!was) return no(res, 404, 'It is not there any more.', 'not_found');
    if (!may(u, t, was)) return no(res, 403, 'That belongs to another agent.');
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (!isCeo(u) && t.own && body[t.own] && body[t.own] !== u.id) return no(res, 403, 'Only the CEO can give it to someone else.');
    const c = clean(t, body);
    if (typeof c === 'string') return no(res, 400, c);
    if (!c.cols.length) return res.json({ ok: true });
    await tx(async (q) => {
      const { today } = await clock(q);
      if (name === 'deal' && body.stage && body.stage !== was.stage) {
        const back = STAGES.indexOf(String(body.stage)) < STAGES.indexOf(was.stage);
        if (['reservation', 'spa', 'closed'].includes(String(body.stage)) && !was.reserved_on && !('reserved_on' in body)) { c.cols.push('reserved_on'); c.vals.push(today); }
        await q.query(`update deal set ${c.cols.map((k, i) => `${k} = $${i + 2}`).join(', ')}, updated_at = now() where id = $1`, [was.id, ...c.vals]);
        await note(q, { deal_id: was.id, buyer_id: was.buyer_id, kind: 'stage', title: `${back ? 'Back to' : 'Moved to'} ${STAGE_WORD[String(body.stage)]}`, by: u.id });
        return;
      }
      const stamp = ['deal', 'buyer', 'listing', 'agency'].includes(name) ? ', updated_at = now()' : '';
      await q.query(`update ${name} set ${c.cols.map((k, i) => `${k} = $${i + 2}`).join(', ')}${stamp} where id = $1`, [was.id, ...c.vals]);
      if (name === 'deal' && body.agent_id && body.agent_id !== was.agent_id) await note(q, { deal_id: was.id, buyer_id: was.buyer_id, kind: 'note', title: 'Given to another agent', by: u.id });
      if (name === 'listing' && body.asking_aed && Number(body.asking_aed) !== Number(was.asking_aed)) await q.query(`insert into event (kind, actor_id, data) values ('price', $1, $2)`, [u.id, JSON.stringify({ listing: was.id, from: Number(was.asking_aed), to: Number(body.asking_aed) })]);
      if (name === 'task' && body.done_on && was.deal_id) await note(q, { deal_id: was.deal_id, kind: 'note', title: 'Done: ' + was.title, by: u.id });
    });
    res.json({ ok: true });
  }),
);
desk.delete(
  '/records/:table/:id',
  wrap(async (req, res) => {
    const u = req.user as User;
    const name = req.params.table;
    if (!['task', 'meeting', 'invoice', 'licence', 'deal'].includes(name)) return no(res, 400, 'That can’t be deleted.');
    const was = (await db().query(`select * from ${name} where id = $1`, [req.params.id])).rows[0];
    if (!was) return res.json({ ok: true });
    if (!may(u, T[name], was)) return no(res, 403, 'That belongs to another agent.');
    await db().query(`delete from ${name} where id = $1`, [req.params.id]);
    res.json({ ok: true });
  }),
);

// A job: the CEO gives one home and the buyers it fits to an agent. A new buyer who is with nobody yet goes to that agent
// with the job. A buyer who already has an agent stays with him: what they told us is between them and the CEO.
desk.post(
  '/jobs',
  wrap(async (req, res) => {
    const u = req.user as User;
    if (!isCeo(u)) return no(res, 403, 'Only the CEO gives a job.');
    const b = (req.body ?? {}) as Record<string, unknown>;
    const key = String(b.building_key ?? ''), h = building(key), ids = [...new Set((Array.isArray(b.buyers) ? b.buyers : []).filter((x): x is string => typeof x === 'string'))].slice(0, 6);
    if (!h) return no(res, 400, 'Pick the home first.');
    if (!ids.length) return no(res, 400, 'Tick at least one buyer.');
    if (b.due && !/^\d{4}-\d\d-\d\d$/.test(String(b.due))) return no(res, 400, '“due” has to be a date.');
    const to = (await db().query(`select id, name from person where id = $1 and role = 'agent' and active`, [String(b.agent ?? '')])).rows[0] as { id: string; name: string } | undefined;
    if (!to) return no(res, 400, 'Pick the agent.');
    const rows = (await db().query(`select b.id, b.name, b.agent_id, p.name as agent, p.role from buyer b join person p on p.id = b.agent_id where b.id = any($1)`, [ids])).rows as { id: string; name: string; agent_id: string; agent: string; role: string }[];
    if (rows.length !== ids.length) return no(res, 400, 'One of the buyers is not there any more.');
    const other = rows.find((x) => x.role !== 'ceo' && x.agent_id !== to.id);
    if (other) return no(res, 409, `${other.name} is with ${other.agent}. Give that one to ${first(other.agent)}.`);
    const l = (await db().query(`select id, agent_id from listing where building_key = $1 and status = 'live' order by (id = $2) desc, created_at limit 1`, [key, String(b.listing_id ?? '')])).rows[0] as { id: string; agent_id: string | null } | undefined;
    const id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const inOrder = ids.map((i) => rows.find((x) => x.id === i)!);
    await tx(async (q) => {
      const { today } = await clock(q);
      for (const x of inOrder.filter((y) => y.role === 'ceo')) {
        await q.query('update buyer set agent_id = $2, updated_at = now() where id = $1', [x.id, to.id]);
        await note(q, { buyer_id: x.id, kind: 'note', title: `Given to ${to.name}, with ${h.name}`, by: u.id });
      }
      if (l && !l.agent_id) await q.query('update listing set agent_id = $2, updated_at = now() where id = $1', [l.id, to.id]);
      const job: Job = { building_key: key, listing_id: l?.id ?? null, buyers: ids, given_on: today };
      await q.query(`insert into task (id, title, owner_id, due, kind, job) values ($1,$2,$3,$4,'job',$5)`, [id, `Show ${h.name} to ${names(inOrder.map((x) => x.name))}`, to.id, b.due || today, JSON.stringify(job)]);
      await q.query(`insert into event (kind, actor_id, data) values ('job_given', $1, $2)`, [u.id, JSON.stringify({ task: id, to: to.id, buyers: ids, home: key })]);
    });
    res.json({ ok: true, id });
  }),
);

// A call, a note, a message: on the timeline of the buyer and the deal.
desk.post(
  '/touch',
  wrap(async (req, res) => {
    const u = req.user as User;
    const { buyer_id, deal_id, kind, title, note: text } = (req.body ?? {}) as Record<string, string | undefined>;
    if (!title || !kind || !/^[a-z]{3,10}$/.test(kind)) return no(res, 400, 'Say what happened.');
    const own = await db().query('select (select agent_id from buyer where id = $1) as b, (select agent_id from deal where id = $2) as d, (select buyer_id from deal where id = $2) as buyer', [buyer_id ?? null, deal_id ?? null]);
    const o = own.rows[0];
    if (!isCeo(u) && ![o.b, o.d].includes(u.id)) return no(res, 403, 'That belongs to another agent.');
    await note(db(), { buyer_id: buyer_id ?? o.buyer, deal_id, kind, title, note: text, by: u.id });
    res.json({ ok: true });
  }),
);

// A drafted message, approved, skipped, or kept for later. Nothing is sent from here: it opens in the person's own app.
desk.post(
  '/reply',
  wrap(async (req, res) => {
    const u = req.user as User;
    const b = (req.body ?? {}) as Record<string, unknown>;
    if (typeof b.id !== 'string' || b.id.length > 120 || typeof b.to_name !== 'string' || typeof b.title !== 'string' || typeof b.text !== 'string') return no(res, 400, 'That could not be read.');
    const status = ['waiting', 'approved', 'skipped'].includes(String(b.status)) ? String(b.status) : 'waiting';
    const meter = status === 'approved' && meterIn(b.text);
    if (meter) return no(res, 409, meterStop(meter));
    const from = isCeo(u) ? ((b.from_id as string) ?? u.id) : u.id;
    if (!isCeo(u)) {
      const o = (await db().query('select (select agent_id from buyer where id = $1) as b, (select agent_id from deal where id = $2) as d, (select from_id from reply where id = $3) as r', [b.buyer_id ?? null, b.deal_id ?? null, b.id])).rows[0];
      if ([o.b, o.d, o.r].some((x) => x && x !== u.id)) return no(res, 403, 'That belongs to another agent.');
    }
    await tx(async (q) => {
      await q.query(
        `insert into reply (id, buyer_id, deal_id, listing_id, to_name, title, why, source, channel, text, facts, from_id, status, later_until, decided_by, decided_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15, case when $13 = 'waiting' then null else now() end)
         on conflict (id) do update set text = excluded.text, channel = excluded.channel, status = excluded.status, later_until = excluded.later_until, decided_by = excluded.decided_by, decided_at = excluded.decided_at, from_id = excluded.from_id`,
        [b.id, b.buyer_id ?? null, b.deal_id ?? null, b.listing_id ?? null, b.to_name, b.title, b.why ?? null, b.source ?? null, b.channel ?? 'WhatsApp', (b.text as string).slice(0, 6000), JSON.stringify(b.facts ?? []), from, status, b.later_until ?? null, u.id],
      );
      if (status === 'approved') {
        if (b.buyer_id || b.deal_id) await note(q, { buyer_id: b.buyer_id as string, deal_id: b.deal_id as string, kind: 'message', title: `${b.title}, by ${b.channel ?? 'WhatsApp'}`, note: b.text as string, by: from });
        if (typeof b.task_id === 'string') { const { today } = await clock(q); await q.query('update task set done_on = $2 where id = $1', [b.task_id, today]); }
      }
    });
    res.json({ ok: true });
  }),
);

desk.post('/watch', wrap(async (req, res) => {
  const u = req.user as User;
  const { key, on, alerts } = (req.body ?? {}) as { key?: string; on?: boolean; alerts?: string[] };
  if (!key || !(building(key) || project(key))) return no(res, 400, 'No such building.');
  if (on === false) await db().query('delete from watch where person_id = $1 and key = $2', [u.id, key]);
  else await db().query(`insert into watch (person_id, key, alerts) values ($1,$2,$3) on conflict (person_id, key) do update set alerts = excluded.alerts`, [u.id, key, JSON.stringify((alerts ?? ['Rating', 'Price', 'Sales', 'Handover']).slice(0, 6))]);
  res.json({ ok: true });
}));
desk.post('/seen', wrap(async (req, res) => {
  const u = req.user as User;
  for (const k of ((req.body?.keys ?? []) as string[]).slice(0, 100)) await db().query('insert into seen (person_id, key) values ($1,$2) on conflict do nothing', [u.id, String(k).slice(0, 160)]);
  res.json({ ok: true });
}));
desk.post('/links/:id', wrap(async (req, res) => {
  const u = req.user as User;
  if (!isCeo(u)) return no(res, 403, 'Only the CEO connects a system.');
  if (!/^[a-z_]{2,30}$/.test(req.params.id)) return no(res, 400, 'No such system.');
  if (req.body?.state === null) await db().query('delete from link_state where id = $1', [req.params.id]);
  else await db().query(`insert into link_state (id, state, note, by_id) values ($1,$2,$3,$4) on conflict (id) do update set state = excluded.state, note = excluded.note, by_id = excluded.by_id, at = now()`, [req.params.id, 'asked', String(req.body?.note ?? '').slice(0, 500), u.id]);
  res.json({ ok: true });
}));

// --- the agency's own file, brought in -------------------------------------------------------------

desk.post('/import/check', wrap(async (req, res) => {
  if (!canOpenDesk(req.user as User)) return no(res, 403, 'The Desk is the CEO’s.');
  const names = [...new Set(((req.body?.names ?? []) as unknown[]).map(String))].slice(0, 5000);
  const known = new Map(buildings().map((b) => [b.name.toLowerCase(), b]));
  res.json({ found: Object.fromEntries(names.map((n) => { const k = known.get(n.trim().toLowerCase()); return [n, k ? { key: k.key, name: k.name, area: k.area, sure: 1 } : (guess(n).find((g) => !g.key.startsWith('p:')) ?? null)]; })) });
}));
desk.post('/import', wrap(async (req, res) => {
  const u = req.user as User;
  if (!canOpenDesk(u)) return no(res, 403, 'The Desk is the CEO’s.');
  const { what, rows } = (req.body ?? {}) as { what?: string; rows?: Record<string, unknown>[] };
  const name = { buyers: 'buyer', listings: 'listing', deals: 'deal' }[String(what)];
  if (!name || !Array.isArray(rows) || rows.length > 5000) return no(res, 400, 'That file could not be read.');
  const t = T[name];
  let done = 0;
  const left: { row: number; why: string }[] = [];
  await tx(async (q) => {
    for (const [i, r] of rows.entries()) {
      const c = clean(t, r);
      const miss = t.need.find((n) => r[n] === undefined || r[n] === null || r[n] === '');
      if (typeof c === 'string' || miss) { left.push({ row: i + 1, why: typeof c === 'string' ? c : `“${miss}” is missing` }); continue; }
      const id = t.prefix + Date.now().toString(36) + i.toString(36);
      if (name === 'buyer' && !c.cols.includes('kind')) { c.cols.push('kind'); c.vals.push('End user'); }
      await q.query(`insert into ${name} (id, ${c.cols.join(', ')}) values ($1, ${c.cols.map((_, k) => '$' + (k + 2)).join(', ')})`, [id, ...c.vals]);
      done++;
    }
    await q.query(`insert into event (kind, actor_id, data) values ('import', $1, $2)`, [u.id, JSON.stringify({ what, done, left: left.length })]);
  });
  res.json({ ok: true, done, left });
}));

// --- the market ------------------------------------------------------------------------------------

const RANK = ['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'C'];
desk.get('/market', wrap(async (req, res) => {
  const g = (k: string) => (typeof req.query[k] === 'string' ? String(req.query[k]) : '');
  const q = g('q').toLowerCase().trim();
  const beds = g('beds');
  const max = Number(g('max')) || 0;
  const ft = Number(g('ft')) || 0;
  let l = projectList().filter((p) => (!q || p.name.toLowerCase().includes(q) || (p.developer ?? '').toLowerCase().includes(q) || p.area.toLowerCase().includes(q)) && (!g('area') || p.area === g('area')) && (!g('ours') || ['Creek Island', 'Business Bay', 'JVC'].includes(p.area)) && (!g('stage') || (g('stage') === 'off-plan') === p.off_plan) && (!g('rating') || (p.rating !== null && RANK.indexOf(p.rating) <= RANK.indexOf(g('rating')))) && (!g('reading') || (p.reading ?? '').includes(g('reading'))));
  if (beds || max || ft) l = l.filter((p) => p.units.some((u) => (!beds || u.type === beds) && (!max || (u.price_aed ?? 1e12) <= max) && (!ft || (u.price_ft2 ?? 1e9) <= ft)));
  const by = g('sort') || 'sales';
  const v = (p: (typeof l)[number]) => (by === 'rating' ? -RANK.indexOf(p.rating ?? 'C') * 1e5 + (p.sales_12m ?? 0) : by === 'yield' ? p.net_yield ?? -1 : by === 'price' ? -(p.sale_ft2 ?? 1e9) : by === 'handover' ? -Date.parse(p.handover ?? '2100-01-01') : p.sales_12m ?? 0);
  l = [...l].sort((a, b) => v(b) - v(a));
  const from = Math.max(0, Number(g('from')) || 0);
  const areas: Record<string, number> = {};
  for (const p of projectList()) areas[p.area] = (areas[p.area] ?? 0) + 1;
  res.json({ total: l.length, all: projectList().length, items: l.slice(from, from + Math.min(120, Number(g('n')) || 48)), areas: Object.entries(areas).sort((a, b) => b[1] - a[1]) });
}));
desk.get('/project/:key', wrap(async (req, res) => {
  const p = project(req.params.key);
  if (!p) return no(res, 404, 'The engine has no such project.', 'not_found');
  const b = p.buildings.map((k) => building(k)).filter((x): x is Building => !!x);
  res.json({ project: p, buildings: b, why: whyOf(p.buildings[0] ?? '', p.pn), scores: p.buildings[0] ? scoresOf(p.buildings[0]) : null, area: projectList().filter((x) => x.area === p.area && x.key !== p.key && x.rating && RANK.indexOf(x.rating) <= 2).sort((x, y) => (y.sales_12m ?? 0) - (x.sales_12m ?? 0)).slice(0, 6) });
}));
desk.get('/home/:key', wrap(async (req, res) => {
  const b = building(req.params.key);
  if (!b) return no(res, 404, 'The engine has no such building.', 'not_found');
  const p = b.project_no ? project(b.project_no) : null;
  res.json({ building: b, project: p, why: whyOf(b.key, b.project_no), scores: scoresOf(b.key), towers: buildings().filter((x) => x.project_no && x.project_no === b.project_no && x.key !== b.key).map((x) => ({ key: x.key, name: x.name, rating: x.rating })) });
}));
desk.get('/homes', wrap(async (req, res) => {
  const keys = String(req.query.keys ?? '').split(',').filter(Boolean).slice(0, 6);
  res.json({ homes: keys.map((k) => building(k)).filter(Boolean), scores: Object.fromEntries(keys.map((k) => [k, scoresOf(k)])) });
}));
desk.get('/developer', wrap(async (req, res) => {
  const d = developer(String(req.query.name ?? ''));
  if (!d) return no(res, 404, 'The engine has no such developer.', 'not_found');
  res.json(d);
}));
desk.get('/find', wrap(async (req, res) => {
  const q = String(req.query.q ?? '').toLowerCase().trim();
  if (q.length < 2) return res.json({ homes: [], projects: [], developers: [] });
  const hit = (s: string) => { const i = s.toLowerCase().indexOf(q); return i < 0 ? 99 : i === 0 ? 0 : s[i - 1] === ' ' ? 1 : 2; };
  const homes = buildings().map((b) => ({ key: b.key, name: b.name, area: b.area, rating: b.rating, picture: b.picture?.src ?? null, units: b.units.map((x) => x.type), project_no: b.project_no, h: hit(b.name) })).filter((x) => x.h < 99).sort((a, b) => a.h - b.h).slice(0, 12);
  const have = new Set(homes.map((h) => h.project_no));
  const ps = projectList().map((p) => ({ key: p.key, name: p.name, area: p.area, rating: p.rating, picture: p.picture, h: hit(p.name) })).filter((x) => x.h < 99 && !have.has(x.key.slice(2))).sort((a, b) => a.h - b.h).slice(0, 8);
  const devs = [...new Set(projectList().map((p) => p.developer))].filter((d): d is string => !!d && hit(d) < 99).slice(0, 5);
  const close = !homes.length && !ps.length ? guess(q).filter((g) => g.sure > 0.4).slice(0, 4) : [];
  res.json({ homes, projects: ps, developers: devs, close });
}));
void areaName;
