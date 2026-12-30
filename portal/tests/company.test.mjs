// The Desk's Company overview: the demo company's records meet the totals Raed agreed on 30 Dec 2026, every figure is counted
// from them, and a decision changes the records and can be taken back.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import pg from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const ADMIN = process.env.TEST_ADMIN_DATABASE_URL || 'postgres://postgres@127.0.0.1:5433/postgres';
assert.ok(/127\.0\.0\.1|localhost/.test(ADMIN), 'the tests only run against a local database');
const DB_URL = ADMIN.replace(/\/[^/]*$/, '/atlas_company_test'), PORT = 5900 + Math.floor(Math.random() * 90), BASE = `http://127.0.0.1:${PORT}`;
const START = JSON.parse(fs.readFileSync(path.join(root, 'server/seed/story.json'), 'utf8')).start_pin;

const js = await build({ entryPoints: [path.join(root, 'shared/company.ts')], bundle: true, write: false, format: 'esm', platform: 'node' });
const S = await import('data:text/javascript;base64,' + Buffer.from(js.outputFiles[0].text).toString('base64'));
const seed = JSON.parse(fs.readFileSync(path.join(root, 'server/seed/company.json'), 'utf8')), market = JSON.parse(fs.readFileSync(path.join(root, 'server/seed/market-days.json'), 'utf8'));
const load = (records) => { const c = { market, done: [] }; for (const k of ['staff', 'lead', 'message', 'deal', 'cash', 'request', 'meeting', 'target', 'date', 'project', 'launch', 'setup']) c[k] = records.filter((r) => r.kind === k).map((r) => ({ ...r.data, id: r.id, kind: k })); return c; };
const f = S.figures(load(seed.records));

test('the market is DLD’s own, and adds up to the engine’s November', () => {
  const nov = JSON.parse(fs.readFileSync(path.join(root, '../data/engine/engine-today.json'), 'utf8')).yesterday.months.find((m) => m.month === '2026-11');
  assert.equal(market.days.reduce((n, d) => n + d.sales, 0), nov.sales);
  assert.equal((market.days.reduce((n, d) => n + d.value_aed_m, 0) / 1000).toFixed(1), nov.value_aed_bn.toFixed(1));
  assert.equal(f.market.now.sales, 522); assert.equal(f.market.change, 8); assert.equal(f.market.now.value_aed_m, 853); assert.equal(f.market.offPlan, 68);
  assert.equal(f.market.best.area, 'Business Bay'); assert.deepEqual([f.market.best.now, f.market.best.before], [30, 18]);
});
test('yesterday: leads, deals and teams', () => {
  assert.equal(f.leads.all.length, 76); assert.equal(f.leads.open.length, 15); assert.equal(f.leads.contacted, 61); assert.equal(f.leads.change, 25);
  assert.deepEqual(S.STATUS.map((x) => f.leads.at(x.id).length), [8, 5, 10, 18, 20, 15]);
  assert.deepEqual(f.leads.flow.map((x) => x.by), [[3, 2, 4, 9, 9, 4], [1, 0, 1, 3, 8, 9], [1, 1, 3, 4, 3, 2], [3, 2, 2, 2, 0, 0]]);
  assert.equal(f.deals.closed.length, 8); assert.equal(S.kaed(S.total(f.deals.closed)), 'AED 19.6M'); assert.equal(f.deals.moved.length, 11); assert.equal(f.deals.toContract.length, 4); assert.equal(f.deals.lost.length, 3);
  assert.deepEqual(f.deals.bySource.map((x) => [x.source, x.n]), [['Referrals', 4], ['Property portals', 3], ['Instagram ads', 1]]);
  assert.deepEqual(f.teams.map((t) => [t.contacted, t.leads, t.closed, t.month]), [[15, 15, 4, 19], [13, 14, 2, 17], [13, 13, 1, 14], [8, 12, 1, 13], [8, 12, 0, 10], [4, 10, 0, 6]]);
  assert.equal(f.below.length, 3); assert.equal(f.best.id, 'dev'); assert.equal(f.best.office, 6);
});
test('today: people, messages, contracts, money', () => {
  assert.deepEqual(f.people, { all: 60, on: 54, client: 17, launch: 8, office: 29, leave: 6 });
  assert.equal(f.messages.all.length, 214); assert.equal(f.messages.pending.length, 26); assert.equal(f.messages.old.length, 4); assert.equal(f.messages.old[0].subject, 'Handover complaint');
  assert.deepEqual(f.messages.by.map((x) => [x.list.length, x.pending.length]), [[131, 15], [38, 6], [27, 4], [18, 1]]);
  assert.equal(f.contracts.waiting.length, 14); assert.deepEqual(f.contracts.by.map((x) => [x.list.length, S.kaed(S.total(x.list))]), [[6, 'AED 13.9M'], [5, 'AED 11.6M'], [3, 'AED 6.9M']]);
  assert.equal(S.kaed(f.contracts.hold), 'AED 138K'); assert.equal(f.contracts.signDay('2026-12-04').length, 5); assert.equal(S.kaed(S.total(f.contracts.signDay('2026-12-04'))), 'AED 11.2M'); assert.equal(f.contracts.signDay(f.today).length, 2);
  assert.equal(S.total(f.cash.recv), 640000); assert.equal(S.total(f.cash.due), 420000); assert.equal(S.total(f.cash.late), 140000); assert.equal(S.total(f.cash.soon), 80000); assert.equal(S.total(f.cash.payToday), 476000);
  assert.equal(S.daysBetween(f.today, f.cash.late[0].due), 12); assert.equal(f.meetings.length, 23); assert.equal(f.requests.length, 4); assert.equal(f.deals.closedToday.length, 1); assert.equal(f.birthday[0].name, 'Lina A.');
});
test('tomorrow: the target and the cash', () => {
  assert.equal(f.target.dated.length, 31); assert.equal(f.target.likely, 48); assert.equal(f.target.forecast, 79); assert.equal(f.target.gap, 5); assert.equal(f.target.quiet.length, 9);
  assert.equal(f.cash.cashIn, 3400000); assert.equal(f.cash.cashOut, 2400000); assert.equal(f.cash.net, 1000000); assert.equal(S.total(f.cash.risk), 500000); assert.equal(S.total(f.cash.later), 2260000); assert.equal(f.cash.riskParties, 2);
  assert.deepEqual(f.cash.outBy.map((x) => x.sum), [1500000, 380000, 300000, 220000]);
  const work = (y, m) => { let n = 0; for (let d = 1; d <= new Date(Date.UTC(y, m, 0)).getUTCDate(); d++) if (![0, 6].includes(new Date(Date.UTC(y, m - 1, d)).getUTCDay())) n++; return n; };
  assert.equal((work(2026, 12) - 2) * f.s.day_target, f.s.month_target, 'four deals on each working day, without the two days of holiday');
});
test('every record is whole: people exist, buildings are the engine’s', () => {
  const c = load(seed.records), staff = new Set(c.staff.map((x) => x.id)), ids = seed.records.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length); for (const l of c.lead) assert.ok(staff.has(l.by), l.name);
  for (const x of c.message) if (x.answered) assert.ok(x.answered > x.got); for (const l of c.lead) if (l.contacted) assert.ok(l.contacted > l.came);
});

let server, db;
const call = async (method, url, body, cookie) => { const r = await fetch(BASE + url, { method, headers: { 'x-atlas': '1', ...(cookie ? { cookie } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => null), cookie: r.headers.get('set-cookie')?.split(';')[0] }; };
before(async () => {
  const a = new pg.Client(ADMIN); await a.connect(); await a.query('drop database if exists atlas_company_test with (force)'); await a.query('create database atlas_company_test'); await a.end();
  let log = ''; server = spawn(process.execPath, [path.join(root, 'dist/server/index.js')], { env: { ...process.env, PORT: String(PORT), DATABASE_URL: DB_URL, NODE_ENV: 'test' } });
  server.stdout.on('data', (d) => (log += d)); server.stderr.on('data', (d) => (log += d));
  for (let i = 0; i < 120 && !log.includes('[portal] ready'); i++) await new Promise((r) => setTimeout(r, 100));
  assert.ok(log.includes('[portal] ready'), log); db = new pg.Client(DB_URL); await db.connect();
});
after(async () => { await db?.end(); if (server) { const d = new Promise((r) => server.once('exit', r)); server.kill('SIGTERM'); await d; } const a = new pg.Client(ADMIN); await a.connect(); await a.query('drop database if exists atlas_company_test with (force)'); await a.end(); });
const login = async (id) => (await call('POST', '/api/auth/login', { id, pin: START })).cookie;

test('the CEO opens it, an agent does not', async () => {
  const ceo = await login('raed'), sara = await login('sara');
  const r = await call('GET', '/api/company', null, ceo); assert.equal(r.status, 200); assert.equal(S.figures(r.body).target.forecast, 79);
  for (const [m, u, b] of [['GET', '/api/company'], ['GET', '/api/company/match/l01'], ['POST', '/api/company/act', { do: 'documents' }], ['POST', '/api/company/undo', { id: 1 }]]) assert.equal((await call(m, u, b, sara)).status, 403, u);
  assert.equal((await call('GET', '/api/company')).status, 401);
});
test('decisions change the records, once, and can be taken back', async () => {
  const ceo = await login('raed'), now = async () => S.figures((await call('GET', '/api/company', null, ceo)).body), act = (b) => call('POST', '/api/company/act', b, ceo), undo = (id) => call('POST', '/api/company/undo', { id }, ceo);
  const a = await act({ do: 'reassign', to: 'dev' }); assert.equal(a.status, 200); assert.equal(a.body.what, '15 leads reassigned to Team Dev');
  let g = await now(); assert.ok(g.leads.open.every((x) => x.given.team === 'dev')); assert.equal(g.teams.find((t) => t.id === 'dev').leads, 13, 'yesterday’s figures of a team stay');
  assert.equal((await act({ do: 'reassign', to: 'dev' })).status, 409); assert.equal((await act({ do: 'reassign', to: 'nobody' })).status, 409);
  const lead = g.leads.open[0]; const one = await act({ do: 'lead', id: lead.id, status: 'interested' }); assert.equal(one.status, 200); g = await now(); assert.equal(g.leads.open.length, 14); assert.equal(g.leads.contacted, 62);
  assert.equal((await undo(a.body.id)).status, 409, 'a newer decision stands on it'); assert.equal((await undo(one.body.id)).status, 200); assert.equal((await undo(a.body.id)).status, 200); assert.equal((await undo(a.body.id)).status, 409);
  g = await now(); assert.equal(g.leads.open.length, 15); assert.ok(g.leads.open.every((x) => !x.given));
  const c1 = g.contracts.docs[0]; await act({ do: 'documents' }); g = await now(); assert.ok(g.contracts.docs.every((x) => x.asked)); await act({ do: 'document_in', id: c1.id }); g = await now(); assert.equal(g.contracts.docs.length, 2); assert.equal(g.contracts.waiting.length, 14); assert.ok(g.contracts.hold < 138000);
  const s1 = g.contracts.signDay(g.today)[0]; await act({ do: 'signed', id: s1.id }); g = await now(); assert.equal(g.deals.closedToday.length, 2); assert.equal(g.contracts.waiting.length, 13); assert.equal(g.target.forecast, 79, 'a signed deal was in the forecast already');
  await act({ do: 'followups' }); const q = (await now()).target.quiet[0]; await act({ do: 'replied', id: q.id }); g = await now(); assert.equal(g.target.quiet.length, 8); assert.ok(g.target.forecast >= 79);
  const pay = g.cash.payToday.find((x) => x.needs); assert.equal((await act({ do: 'paid', id: pay.id })).status, 409, 'commissions need the approval first'); await act({ do: 'approve', id: 'r2' }); assert.equal((await act({ do: 'paid', id: pay.id })).status, 200); assert.equal((await act({ do: 'approve', id: 'r2' })).status, 409);
  const late = g.cash.late[0]; await act({ do: 'reminded', id: late.id }); await act({ do: 'paid', id: late.id }); g = await now(); assert.equal(g.cash.late.length, 0); assert.equal(g.cash.cashIn, 3400000, 'money that came in stays in the month'); assert.equal(g.cash.cashOut, 2400000);
  const m = g.messages.old[0]; await act({ do: 'answered', id: m.id }); g = await now(); assert.equal(g.messages.pending.length, 25); assert.equal(g.messages.all.length, 214);
  assert.equal((await act({ do: 'drop table' })).status, 409); assert.equal((await act({ do: 'signed', id: "x' or 1=1" })).status, 409);
});
test('a matched lead opens Holmes’s own match', async () => {
  const ceo = await login('raed'), g = S.figures((await call('GET', '/api/company', null, ceo)).body), l = g.leads.at('matched');
  const k = l.find((x) => x.name === 'Khalid A.'); assert.equal(k.team, 'lina'); const m = (await call('GET', '/api/company/match/' + k.id, null, ceo)).body.match;
  assert.equal(m.name, 'Creek Waters 2 Tower'); assert.equal(m.rating, 'AAA'); assert.deepEqual([m.met, m.of], [6, 6]); assert.equal(m.price, 2750000);
  for (const x of l) { const r = (await call('GET', '/api/company/match/' + x.id, null, ceo)).body.match; assert.ok(r, x.name); assert.equal(r.met, r.of, `${x.name}: ${JSON.stringify(r.asks)}`); }
});
test('resetting the demo brings the company back', async () => {
  const ceo = await login('raed'); assert.equal((await call('POST', '/api/demo/reset', { confirm: 'reset' }, ceo)).status, 200);
  const c = (await call('GET', '/api/company', null, ceo)).body, g = S.figures(c); assert.equal(g.leads.open.length, 15); assert.equal(g.messages.pending.length, 26); assert.equal(g.requests.length, 4); assert.equal(c.done.length, 0);
});
test('an older database gets the company on its next start, and keeps what is there', async () => {
  await db.query('truncate company_record, company_act'); await db.query('update demo_state set seed_version = 3'); await db.query(`update listing set asking_aed = 1234567 where id = 'l05'`);
  const d = new Promise((r) => server.once('exit', r)); server.kill('SIGTERM'); await d; let log = '';
  server = spawn(process.execPath, [path.join(root, 'dist/server/index.js')], { env: { ...process.env, PORT: String(PORT), DATABASE_URL: DB_URL, NODE_ENV: 'test' } }); server.stdout.on('data', (x) => (log += x)); server.stderr.on('data', (x) => (log += x));
  for (let i = 0; i < 120 && !log.includes('[portal] ready'); i++) await new Promise((r) => setTimeout(r, 100));
  assert.equal((await db.query('select count(*)::int as n from company_record')).rows[0].n, seed.records.length); assert.equal(Number((await db.query(`select asking_aed from listing where id = 'l05'`)).rows[0].asking_aed), 1234567);
});
