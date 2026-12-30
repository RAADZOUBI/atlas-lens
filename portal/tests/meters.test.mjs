// The five market meters (engine ask 10): the Desk shows the engine's own lines and numbers, nobody else is given them,
// and nothing that leaves the agency carries one. Its own scratch database, dropped at the start.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import pg from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));
const ADMIN = process.env.TEST_ADMIN_DATABASE_URL || 'postgres://postgres@127.0.0.1:5433/postgres';
assert.ok(/127\.0\.0\.1|localhost/.test(ADMIN), 'the tests only run against a local database');
const DB = 'atlas_test_meters', URL_ = ADMIN.replace(/\/[^/]*$/, '/' + DB);
const PORT = 5700 + Math.floor(Math.random() * 40), BASE = `http://127.0.0.1:${PORT}`;
const START = JSON.parse(fs.readFileSync(path.join(here, '..', 'server', 'seed', 'story.json'), 'utf8')).start_pin;
const M = JSON.parse(fs.readFileSync(path.join(here, '..', '..', 'data', 'engine', 'engine-meters.json'), 'utf8')).meters;
const FNG = JSON.parse(fs.readFileSync(path.join(here, '..', '..', 'data', 'engine', 'engine-fng.json'), 'utf8'));
const COVE = 'ATL-B-thrr77fbg';
let server, raed, sara, out, k;

// Every sentence the file has, whatever meter it is from.
const lines = [];
(function walk(x) { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') for (const [key, v] of Object.entries(x)) { if (key === 'meter_en' && v) lines.push(v); else walk(v); } })(M);
const ONE = [M.same_building_price.city, M.owner_borrowing.city, M.visa_demand.projects[0], M.hidden_discount.projects.find((p) => p.meter_en), M.shock_reaction.city.ready].map((x) => x.meter_en);

async function who(id) {
  let cookie = '';
  const call = async (method, url, body) => {
    const r = await fetch(BASE + url, { method, headers: { 'x-atlas': '1', 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* a page */ }
    return { status: r.status, json, text };
  };
  if (id) assert.equal((await call('POST', '/api/auth/login', { id, pin: START })).status, 200);
  return { get: (u) => call('GET', u), post: (u, b = {}) => call('POST', u, b), patch: (u, b) => call('PATCH', u, b) };
}
before(async () => {
  const r = await build({ entryPoints: [path.join(here, '..', 'shared', 'meters.ts')], bundle: true, format: 'esm', write: false });
  k = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].contents).toString('base64'));
  const a = new pg.Client({ connectionString: ADMIN });
  await a.connect();
  await a.query(`drop database if exists ${DB} with (force)`);
  await a.query(`create database ${DB}`);
  await a.end();
  let log = '';
  server = spawn(process.execPath, [path.join(here, '..', 'dist', 'server', 'index.js')], { env: { ...process.env, PORT: String(PORT), DATABASE_URL: URL_, NODE_ENV: 'test' }, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const s of [server.stdout, server.stderr]) s.on('data', (d) => (log += d));
  for (let i = 0; i < 100 && !log.includes('[portal] ready'); i++) await new Promise((r) => setTimeout(r, 100));
  assert.match(log, /\[portal\] ready/);
  [raed, sara, out] = await Promise.all([who('raed'), who('sara'), who(null)]);
});
after(() => server?.kill('SIGTERM'));
const meter = async (at) => { const r = await raed.get('/api/meters/' + at); assert.equal(r.status, 200, at); return r.json.meter; };

test('each place on the Desk is given the engine’s own line and numbers, word for word', async () => {
  const s = await meter('stock'), o = M.owner_borrowing;
  assert.equal(s.city.meter_en, o.city.meter_en);
  assert.match(s.city.meter_en, /cash taken out or an old loan moved to another bank; the data cannot tell which/);
  assert.deepEqual(s.areas.map((a) => [a.dld_area, a.owners, a.owners_year_before, a.meter_en]), o.areas.map((a) => [a.dld_area, a.owners, a.owners_year_before, a.meter_en]));
  assert.deepEqual([s.now, s.before, s.by_match_days.length, s.named_pct], [o.window.label, o.year_before.label, 3, o.loans_with_building_name_pct]);
  for (const p of M.visa_demand.projects) { const v = await meter('project?no=' + p.dld_project_no); assert.deepEqual(v.project, { just_above: p.just_above, just_below: p.just_below, meter_en: p.meter_en }); assert.equal(v.lines.length, 6); }
  const t = await meter('today'), c = M.shock_reaction.city;
  assert.deepEqual([t.ready.sales, t.off_plan.sales, t.ready.meter_en, t.off_plan.meter_en, t.window], [c.ready.sales, c.off_plan.sales, c.ready.meter_en, c.off_plan.meter_en, M.shock_reaction.window.label]);
  assert.ok(!/alert/i.test(JSON.stringify(t)), 'no alert is on, so none is spoken of');
  const e = await raed.get('/engine-app/meters.json');
  const { window, city, areas, note_en } = M.same_building_price;
  assert.equal(e.text, JSON.stringify({ window, city, areas, note_en }));
});

test('a project shows a meter only when the engine wrote its line, and nobody reads “no discount”', async () => {
  const visa = new Set(M.visa_demand.projects.map((p) => String(p.dld_project_no)));
  let shown = 0;
  for (const p of M.hidden_discount.projects) {
    const h = await meter('deal?no=' + p.dld_project_no);
    if (p.meter_en) { shown++; assert.deepEqual(h, { at_list_pct: p.at_list_pct, known_discount_pct: p.known_discount_pct, not_known_pct: p.not_known_pct, meter_en: p.meter_en }); assert.doesNotMatch(JSON.stringify(h), /no discount/i); } else assert.equal(h, null);
    if (!visa.has(String(p.dld_project_no))) assert.equal(await meter('project?no=' + p.dld_project_no), null);
  }
  assert.equal(shown, 50);
  assert.equal(await meter('deal?no=nothing'), null);
  assert.equal((await raed.get('/api/meters/constructor')).status, 404);
});

test('only the CEO’s Desk is given them, and the file itself is given to nobody', async () => {
  for (const at of ['stock', 'today', 'project?no=3585', 'deal?no=2634']) { assert.equal((await sara.get('/api/meters/' + at)).status, 404); assert.equal((await out.get('/api/meters/' + at)).status, 401); }
  assert.equal((await sara.get('/engine-app/meters.json')).status, 404);
  assert.notEqual((await out.get('/engine-app/meters.json')).status, 200);
  for (const u of ['/data/engine/engine-meters.json', '/lens-app/data/engine/engine-meters.json', '/data/engine/ENGINE-meters.json', '/data/engine/%65ngine-meters.json', '/data/engine/engine%2Dmeters.json', '/data/desk/../engine/engine-meters.json', '/data/engine/x/..%2fengine-meters.json'])
    for (const p of [raed, sara]) assert.equal((await p.get(u)).status, 404, u);
});

test('the records, the Studio and a buyer’s page hold none of it', async () => {
  const id = (await sara.post('/api/pieces', { kind: 'proposal', buyer: 'layla', homes: [COVE], angle: 'Investment' })).json.id;
  const token = (await sara.post(`/api/pieces/${id}/send`, { channel: 'link' })).json.token;
  const read = [raed.get('/api/records'), sara.get('/api/records'), raed.get('/api/studio/kit'), sara.get(`/api/studio/source?home=${COVE}&listing=l08`), raed.get('/api/pieces/' + id), raed.get('/api/project/p:3585'), raed.get('/api/market?n=120'), out.get('/p/' + token)];
  for (const r of await Promise.all(read)) { assert.equal(r.status, 200); assert.equal(k.meterLine(r.text), null); assert.doesNotMatch(r.text, /owner borrowing|visa demand|hidden discount|shock reaction/i); for (const l of ONE) assert.ok(!r.text.includes(l)); }
});

test('every line of the file is known for what it is, and ordinary words are not', () => {
  assert.equal(lines.length, 88);
  for (const l of lines) { assert.ok(k.meterLine(l), l); assert.ok(k.meterIn(l), l); }
  for (const n of ['Same-building price', 'Owner Borrowing', 'Visa demand', 'a hidden discount', 'Shock Reaction', 'Fear & Greed', 'fear and greed', 'Extreme fear']) assert.ok(k.meterIn(n), n);
  for (const l of [FNG.now.line_en, FNG.now.plain_en, FNG.now.parts.find((p) => p.part === 'price').part_en]) assert.ok(k.meterIn(l), l);
  for (const t of ['Prices of the same buildings are +0.4% this year against last year.', 'A golden visa starts at AED 2M.', 'We can ask for a discount of 3%.', 'Home sales fell by half in four weeks.', 'The bank gives a new loan in two weeks.', 'There is no reason to fear a quiet month.']) assert.equal(k.meterIn(t), null, t);
});

test('a post, a brief, a proposal and a message that carry a meter are held', async () => {
  const src = (await raed.get(`/api/studio/source?home=${COVE}&listing=l08`)).json;
  const post = { v: 1, kind: 'post', subject: { type: 'listing', key: COVE, listing: 'l08' }, facts: src.facts, brand: src.brand, look: 'number', tone: 'Plain', head: 'Two beds.', sub: '', a: '', b: '', caption: 'Two beds on the water.', pics: src.pics.slice(0, 2), show: { rating: true, facts: true, price: true } };
  const brief = { v: 1, kind: 'brief', subject: { type: 'number', number: 'sales' }, facts: null, brand: src.brand, look: 'brief', tone: 'Plain', head: 'Sales fell by half.', sub: '', a: '', b: '', caption: '', pics: [], show: { rating: false, facts: true, price: true }, brief: { month: '2026-11', scope: 'Dubai', lead: 'sales', blocks: [], note: 'Ask me.', numbers: [{ id: 'sales', name: 'Flat sales', value: '8,073', change: '−48%', tone: 'down', line: 'x', source: 'DLD', heads: ['x'], size: 48 }], months: [{ month: '2026-11', sales: 8073 }], areas: [] } };
  const pid = (await sara.post('/api/pieces', { kind: 'proposal', buyer: 'layla', homes: [COVE], angle: 'Lifestyle' })).json.id;
  for (const l of [...ONE, 'Ask me about our Visa Demand meter.', 'Fear & Greed reads 13.', FNG.now.plain_en]) {
    const a = await raed.post('/api/media', { data: { ...post, caption: l } });
    assert.ok(a.json.check.hold.some((h) => /market meter/.test(h)), l);
    assert.equal((await raed.post(`/api/media/${a.json.id}/ask`)).status, 409);
    const b = await raed.post('/api/media', { data: { ...brief, brief: { ...brief.brief, note: l } } });
    assert.equal((await raed.post(`/api/media/${b.json.id}/send`, { buyers: ['layla'] })).status, 409, l);
    await sara.patch('/api/pieces/' + pid, { note: { text: l } });
    assert.equal((await sara.post(`/api/pieces/${pid}/send`, { channel: 'link' })).status, 409, l);
    const m = await raed.post('/api/reply', { id: 'meter-1', buyer_id: 'layla', to_name: 'Layla', title: 'A note', text: 'Hi Layla. ' + l, status: 'approved' });
    assert.equal(m.status, 409, l);
    assert.match(m.json.message, /stay inside the agency/);
  }
  await sara.patch('/api/pieces/' + pid, { note: { text: 'Shall we see it on Sunday?' } });
  assert.equal((await sara.post(`/api/pieces/${pid}/send`, { channel: 'link' })).status, 200);
});

test('Fear & Greed is the engine’s own file on the Lens and the Engine page, and no page works it out', async () => {
  const e = await raed.get('/engine-app/fng.json');
  assert.deepEqual(e.json, FNG);
  assert.equal((await sara.get('/engine-app/fng.json')).status, 404);
  assert.deepEqual((await sara.get('/lens-app/data/engine/engine-fng.json')).json, FNG);
  const n = FNG.now;
  assert.deepEqual([n.parts.length, new Set(n.parts.map((p) => p.weight)).size, FNG.weight], [5, 1, 0]);
  assert.ok(n.month_before?.month && n.plain_en);
  const page = (await raed.get('/engine-app/')).text, lens = fs.readFileSync(path.join(here, '..', '..', 'index.html'), 'utf8');
  for (const t of [page, lens]) {
    assert.match(t, /Passed its first test, live record from December 2026/);
    assert.doesNotMatch(t, /fngCalc|until the engine publishes its own index|fewer deals than usual/i);
  }
  assert.doesNotMatch(page, /not tested/i);
});

test('"How it works" on the Engine page shows the engine’s own parts, to the CEO only', async () => {
  const P = JSON.parse(fs.readFileSync(path.join(here, '..', '..', 'data', 'engine', 'engine-parts.json'), 'utf8')).buildings;
  const r = await raed.get('/engine-app/parts.json');
  assert.equal(r.status, 200);
  assert.equal((await sara.get('/engine-app/parts.json')).status, 404);
  assert.notEqual((await fetch(BASE + '/engine-app/parts.json', { redirect: 'manual' })).status, 200);
  assert.equal(Object.keys(r.json).length, P.length);
  for (const b of P) for (const s of ['asset', 'pulse', 'alpha']) {
    const mine = r.json[b.engine_building_key][s];
    assert.equal(mine.conf, b[s].conf_pct);
    assert.deepEqual(mine.parts.map((p) => [p.n, p.s, p.c, p.en]), b[s].parts.map((p) => [p.name, p.score, p.contrib, p.part_en]));
  }
  const page = (await raed.get('/engine-app/')).text;
  assert.match(page, /id="how"/);
  assert.doesNotMatch(page, /(five|5) (similar|look-alike)/i);
});
