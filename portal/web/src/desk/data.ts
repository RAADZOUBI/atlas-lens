import { useEffect, useState } from 'react';
import { buyer, tidy, when, type Desk, type Draft } from '../../../shared/desk';
import { meterIn, meterStop } from '../../../shared/meters';
import { api } from '../lib/api';
import { copyText, refresh, say } from '../lib/store';

// The Desk's one source on the page: it loads every record the person may see, and every change goes to the server and
// comes back here. What is read out of the records is in shared/desk.ts.

export * from '../../../shared/desk';

let held: Desk | null = null;
let asking: Promise<Desk> | null = null;
const ears = new Set<(d: Desk) => void>();
async function load(): Promise<Desk> {
  asking ??= api<Desk>('/records').finally(() => (asking = null));
  held = tidy(await asking);
  ears.forEach((f) => f(held as Desk));
  return held;
}

export const reload = () => load().catch(() => null);
export function useDesk(on = true): { d: Desk | null; problem: string | null } {
  const [d, set] = useState<Desk | null>(held);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    if (!on) return;
    ears.add(set);
    load().catch((e) => setProblem(e instanceof Error ? e.message : 'It did not load.'));
    return () => void ears.delete(set);
  }, [on]);
  return { d, problem };
}

// One way to change anything: save, read everything again, say what happened, offer the way back.
export async function save(run: () => Promise<unknown>, done?: string, act?: { label: string; run?: () => void; href?: string }): Promise<boolean> {
  try {
    await run();
    await load();
    refresh();
    if (done) say(done, act);
    return true;
  } catch (e) {
    say(e instanceof Error ? e.message : 'That was not saved. Try again.');
    return false;
  }
}
export const add = (table: string, body: object) => api<{ id: string }>('/records/' + table, { body });
export const change = (table: string, id: string, body: object) => api('/records/' + table + '/' + id, { method: 'PATCH', body });
export const remove = (table: string, id: string) => api('/records/' + table + '/' + id, { method: 'DELETE' });
export const touch = (body: { buyer_id?: string | null; deal_id?: string | null; kind: string; title: string; note?: string }) => api('/touch', { body });

const send = (x: Pick<Draft, 'channel' | 'title'>, text: string, phone?: string | null, email?: string | null) => (x.channel === 'Email' ? `mailto:${email ?? ''}?subject=${encodeURIComponent(x.title)}&body=${encodeURIComponent(text)}` : `https://wa.me/${(phone ?? '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`);
export async function answer(d: Desk, x: Draft, how: 'approved' | 'skipped' | 'waiting', o: { text?: string; later?: string } = {}): Promise<boolean> {
  const text = o.text ?? x.text;
  const body = { id: x.id, buyer_id: x.buyer_id, deal_id: x.deal_id, to_name: x.to, title: x.title, why: x.why, source: x.source, channel: x.channel, text, facts: x.facts, from_id: x.from?.id, status: how, later_until: o.later ?? null, task_id: x.task_id };
  const meter = how === 'approved' && meterIn(text);
  if (meter) { say(meterStop(meter)); return false; }
  const b = buyer(d, x.buyer_id);
  const href = send(x, text, b?.phone, b?.email);
  if (how === 'approved') await copyText(text);
  return save(() => api('/reply', { body }), how === 'approved' ? `Approved and copied. Nothing leaves Atlas by itself: send it from your own ${x.channel}.` : how === 'skipped' ? 'Skipped.' : o.later ? `It comes back ${when(o.later, d.today)}.` : 'Saved.', how === 'approved' ? { label: `Open ${x.channel === 'Email' ? 'email' : 'WhatsApp'}`, href } : { label: 'Undo', run: () => void save(() => api('/reply', { body: { ...body, status: 'waiting', later_until: null } })) });
}
