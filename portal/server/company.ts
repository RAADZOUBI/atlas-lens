import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import type pg from 'pg';
import { daysBetween, figures, STATUS, TEAMS, teamName, type Company, type Kind, type Lead, type Market, type Match, type Rec } from '../shared/company';
import type { User } from './auth';
import { fitsFor, liveListings, type StudioBuyer } from './buyers';
import { config } from './config';
import { db, tx, type Q } from './db';
import { canOpenDesk } from './policy';

// The Desk's Company overview: its records, and the decisions taken on it. Only the CEO opens it. A decision changes
// records here and is written down with the rows as they stood, so it can be taken back. Nothing is sent to anyone.

export const company = express.Router();
const wrap =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res).catch(next);
  };
const no = (res: Response, status: number, message: string, error = 'refused') => void res.status(status).json({ error, message });
const KINDS: Kind[] = ['staff', 'lead', 'message', 'deal', 'cash', 'request', 'meeting', 'target', 'date', 'project', 'launch', 'setup'];

let days: Market | null = null;
const market = (): Market => (days ??= JSON.parse(fs.readFileSync(config.marketDaysFile, 'utf8')) as Market);

export async function fillCompany(c: pg.PoolClient): Promise<void> {
  const f = JSON.parse(fs.readFileSync(config.companyFile, 'utf8')) as { demo: boolean; records: { id: string; kind: string; data: object }[] };
  if (f.demo !== true) throw new Error('server/seed/company.json does not say "demo": true, so it is not used');
  await c.query(
    `insert into company_record (id, kind, data, sort, demo) select x.id, x.kind, x.data, x.n::int, true from jsonb_to_recordset($1::jsonb) as x(id text, kind text, data jsonb, n int) on conflict (id) do nothing`,
    [JSON.stringify(f.records.map((r, n) => ({ ...r, n })))],
  );
}

async function read(q: Q = db()): Promise<Company> {
  const [rows, done] = await Promise.all([
    q.query('select id, kind, data from company_record order by kind, sort').then((r) => r.rows as { id: string; kind: Kind; data: object }[]),
    q.query(`select id::int, what, to_char(at at time zone 'Asia/Dubai', 'YYYY-MM-DD"T"HH24:MI') as at, undone from company_act order by id desc limit 60`).then((r) => r.rows),
  ]);
  const out = Object.fromEntries(KINDS.map((k) => [k, [] as unknown[]])) as unknown as Company;
  for (const r of rows) if (out[r.kind]) (out[r.kind] as unknown[]).push({ ...r.data, id: r.id, kind: r.kind });
  out.market = market();
  out.done = done as Company['done'];
  return out;
}

// Holmes's own rule, the one the Studio and the buyers' pages use: the home that meets the most of what the lead asked for.
async function match(l: Lead): Promise<Match | null> {
  const f = fitsFor({ brief: l.brief, limit_aed: l.brief.max_aed, matches: [] } as unknown as StudioBuyer, await liveListings(), 3);
  const h = [...f].sort((a, b) => b.met / b.of - a.met / a.of)[0];
  return h ? { key: h.key, name: h.name, area: h.area, unit: h.unit, price: h.price, rating: h.rating, met: h.met, of: h.of, asks: h.asks, picture: h.picture?.src ?? null } : null;
}

company.use('/company', (req, res, next) => (canOpenDesk(req.user as User) ? next() : no(res, 403, 'The Desk is the CEO’s.')));
company.get('/company', wrap(async (_req, res) => {
  const c = await read();
  if (!c.setup.length) return no(res, 404, 'There are no company records yet.', 'not_found');
  res.json(c);
}));
company.get('/company/match/:id', wrap(async (req, res) => {
  const r = (await db().query(`select data from company_record where id = $1 and kind = 'lead'`, [req.params.id])).rows[0] as { data: Lead } | undefined;
  if (!r) return no(res, 404, 'It is not there any more.', 'not_found');
  res.json({ match: await match(r.data) });
}));

type Change = { id: string; set: Record<string, unknown> };
// What each decision does to the records. It answers with the changes and the sentence that is written down.
function decide(c: Company, b: Record<string, unknown>): { what: string; changes: Change[] } | string {
  const f = figures(c), clock = `${f.today}T${f.s.now}`, id = String(b.id ?? '');
  const one = <K extends Kind>(k: K) => (c[k] as unknown as Rec<K>[]).find((x) => x.id === id);
  switch (b.do) {
    case 'reassign': {
      const to = String(b.to ?? '');
      if (!TEAMS.includes(to)) return 'Pick the team.';
      const l = f.leads.open.filter((x) => (x.given?.team ?? x.team) !== to), who = c.staff.filter((p) => p.team === to && p.now === 'office' && !p.lead);
      if (!l.length) return 'There is no lead left to reassign.';
      if (!who.length) return `Nobody from ${teamName(to)} is in the office now.`;
      return { what: `${l.length} lead${l.length > 1 ? 's' : ''} reassigned to ${teamName(to)}`, changes: l.map((x, i) => ({ id: x.id, set: { given: { team: to, by: who[i % who.length].id } } })) };
    }
    case 'lead': {
      const x = one('lead'), st = STATUS.find((q) => q.id === b.status);
      if (!x || !st || st.id === 'not_contacted') return 'Pick what came out of the call.';
      return { what: `${x.name}: ${st.name.toLowerCase()}`, changes: [{ id: x.id, set: { status: st.id, contacted: x.contacted ?? clock } }] };
    }
    case 'documents': {
      const l = f.contracts.docs.filter((x) => !x.asked);
      if (!l.length) return 'All documents are requested already.';
      return { what: `${l.length} document${l.length > 1 ? 's' : ''} requested`, changes: l.map((x) => ({ id: x.id, set: { asked: clock } })) };
    }
    case 'document_in': {
      const x = one('deal');
      if (!x || x.waits !== 'document') return 'This contract is complete already.';
      return { what: `${x.doc} of ${x.client} received`, changes: [{ id: x.id, set: { waits: 'buyer' } }] };
    }
    case 'signed': {
      const x = one('deal');
      if (!x || x.stage !== 'contract') return 'This contract is signed already.';
      return { what: `${x.client} signed`, changes: [{ id: x.id, set: { stage: 'closed', closed: clock, waits: null } }] };
    }
    case 'followups': {
      const l = f.target.quiet.filter((x) => !x.asked);
      if (!l.length) return 'All follow-ups are assigned already.';
      return { what: `${l.length} follow-up${l.length > 1 ? 's' : ''} assigned`, changes: l.map((x) => ({ id: x.id, set: { asked: clock } })) };
    }
    case 'replied': {
      const x = one('deal');
      if (!x || x.stage !== 'offer') return 'This offer is not open any more.';
      return { what: `${x.client} replied`, changes: [{ id: x.id, set: { last: f.today, asked: x.asked ?? clock } }] };
    }
    case 'approve': case 'decline': {
      const x = one('request');
      if (!x || x.status !== 'waiting') return 'This one is decided already.';
      return { what: `${x.title} ${b.do === 'approve' ? 'approved' : 'declined'}`, changes: [{ id: x.id, set: { status: b.do === 'approve' ? 'approved' : 'declined' } }] };
    }
    case 'answered': {
      const x = one('message');
      if (!x || x.answered) return 'This message is answered already.';
      return { what: `${x.from}: answered`, changes: [{ id: x.id, set: { answered: clock } }] };
    }
    case 'paid': {
      const x = one('cash');
      if (!x || x.paid) return 'This one is paid already.';
      const need = x.needs ? c.request.find((q) => q.id === x.needs) : null;
      if (need && need.status !== 'approved') return `${need.title} needs your approval first.`;
      return { what: `${x.party}: ${x.dir === 'in' ? 'received' : 'paid'}`, changes: [{ id: x.id, set: { paid: f.today } }] };
    }
    case 'reminded': {
      const x = one('cash');
      if (!x || x.dir !== 'in' || x.paid || daysBetween(f.today, x.due) < 0) return 'Nothing is overdue here.';
      return { what: `${x.party}: reminder noted`, changes: [{ id: x.id, set: { reminded: clock } }] };
    }
    default:
      return 'That can’t be done here.';
  }
}
company.post('/company/act', wrap(async (req, res) => {
  const u = req.user as User, b = (req.body ?? {}) as Record<string, unknown>;
  const out = await tx(async (q) => {
    await q.query('select pg_advisory_xact_lock(815011)'); // one decision at a time, each on what the one before left
    const r = decide(await read(q), b);
    if (typeof r === 'string') return r;
    const was = (await q.query('select id, data from company_record where id = any($1)', [r.changes.map((x) => x.id)])).rows;
    for (const x of r.changes) await q.query('update company_record set data = data || $2::jsonb, updated_at = now() where id = $1', [x.id, JSON.stringify(x.set)]);
    const a = (await q.query('insert into company_act (person_id, what, before) values ($1, $2, $3) returning id::int', [u.id, r.what, JSON.stringify(was)])).rows[0];
    return { id: a.id as number, what: r.what };
  });
  if (typeof out === 'string') return no(res, 409, out);
  res.json({ ok: true, ...out });
}));
// The way back: the rows as they stood, as long as nothing newer was decided about them.
company.post('/company/undo', wrap(async (req, res) => {
  const id = Number(req.body?.id);
  const out = await tx(async (q) => {
    await q.query('select pg_advisory_xact_lock(815011)');
    const a = (await q.query('select id, before, undone from company_act where id = $1', [Number.isFinite(id) ? id : 0])).rows[0] as { id: string; before: { id: string; data: object }[]; undone: boolean } | undefined;
    if (!a || a.undone) return 'There is nothing to take back.';
    const newer = await q.query(`select 1 from company_act x, jsonb_array_elements(x.before) e where x.id > $1 and not x.undone and e->>'id' = any($2) limit 1`, [a.id, a.before.map((x) => x.id)]);
    if (newer.rowCount) return 'Something newer was decided about it. Take that back first.';
    for (const x of a.before) await q.query('update company_record set data = $2, updated_at = now() where id = $1', [x.id, JSON.stringify(x.data)]);
    await q.query('update company_act set undone = true where id = $1', [a.id]);
    return null;
  });
  if (out) return no(res, 409, out);
  res.json({ ok: true });
}));
