// The working part: the approved pages by role, what is saved on them, the pieces from draft to the
// buyer's page and back, the new records of the Desk. Its own scratch database, dropped at the start.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));
const ADMIN = process.env.TEST_ADMIN_DATABASE_URL || 'postgres://postgres@127.0.0.1:5433/postgres';
assert.ok(/127\.0\.0\.1|localhost/.test(ADMIN), 'the tests only run against a local database');
const DB = 'atlas_test_work';
const URL_ = ADMIN.replace(/\/[^/]*$/, '/' + DB);
const PORT = 5950 + Math.floor(Math.random() * 40);
const BASE = `http://127.0.0.1:${PORT}`;
const START = JSON.parse(fs.readFileSync(path.join(here, '..', 'server', 'seed', 'story.json'), 'utf8')).start_pin;
const COVE = 'ATL-B-thrr77fbg';
const CW2 = 'ATL-B-thrr7kzmu';
let server;

async function who(id) {
  let cookie = '';
  const call = async (method, url, body) => {
    const headers = { 'x-atlas': '1', 'content-type': 'application/json', ...(cookie ? { cookie } : {}) };
    const r = await fetch(BASE + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const text = await r.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* a page */
    }
    return { status: r.status, json, text, headers: r.headers };
  };
  if (id) assert.equal((await call('POST', '/api/auth/login', { id, pin: START })).status, 200);
  return { get: (u) => call('GET', u), post: (u, b = {}) => call('POST', u, b), patch: (u, b) => call('PATCH', u, b) };
}
let raed, sara, lina, out;

before(async () => {
  const a = new pg.Client({ connectionString: ADMIN });
  await a.connect();
  await a.query(`drop database if exists ${DB} with (force)`);
  await a.query(`create database ${DB}`);
  await a.end();
  let log = '';
  server = spawn(process.execPath, [path.join(here, '..', 'dist', 'server', 'index.js')], { env: { ...process.env, PORT: String(PORT), DATABASE_URL: URL_, NODE_ENV: 'test' }, stdio: ['ignore', 'pipe', 'pipe'] });
  server.stdout.on('data', (d) => (log += d));
  server.stderr.on('data', (d) => (log += d));
  for (let i = 0; i < 100 && !log.includes('[portal] ready'); i++) await new Promise((r) => setTimeout(r, 100));
  assert.match(log, /\[portal\] ready/);
  [raed, sara, lina, out] = await Promise.all([who('raed'), who('sara'), who('lina'), who(null)]);
});
after(() => server?.kill('SIGTERM'));

test('the approved pages: the CEO opens all, an agent only the Studio, a stranger none', async () => {
  const boards = path.join(here, '..', 'dist', 'boards');
  for (const area of ['desk', 'studio'])
    for (const f of fs.readdirSync(path.join(boards, area))) {
      const u = `/api/boards/${area}/${f.slice(0, -5)}`;
      const r = await raed.get(u);
      assert.equal(r.status, 200, u);
      assert.ok(r.json.html.length > 200, u);
      assert.doesNotMatch(r.text, /\/_blob\//, u);
      assert.equal((await out.get(u)).status, 401, u);
      if (area === 'desk') assert.equal((await sara.get(u)).status, 403, u);
    }
  assert.equal((await raed.get('/api/boards/desk/..%2F..%2Fpackage')).status, 404);
});

test('an agent’s pages never name another agent’s buyer', async () => {
  for (const f of fs.readdirSync(path.join(here, '..', 'dist', 'boards', 'studio'))) {
    const n = f.slice(0, -5);
    const s = await sara.get('/api/boards/studio/' + n);
    if (s.status === 200) assert.doesNotMatch(s.text, /\b(Khalid|Ahmed|Mei|Chen|Priya|Hassan|Fatima)\b/, 'sara ' + n);
    const l = await lina.get('/api/boards/studio/' + n);
    if (l.status === 200) assert.doesNotMatch(l.text, /\bLayla\b|2\.83M/, 'lina ' + n);
  }
  assert.equal((await sara.get('/api/boards/studio/LibWall')).status, 403);
});

test('what is done on a page is kept, and can be undone', async () => {
  const b = { screen: 'desk/acts', key: 'done:x', value: 'Approved', label: 'Approved: the schedule' };
  assert.equal((await sara.post('/api/acts', b)).status, 403);
  assert.equal((await raed.post('/api/acts', b)).status, 200);
  assert.equal((await raed.get('/api/acts?screen=desk/acts')).json.acts[0].value, 'Approved');
  assert.ok((await raed.get('/api/acts')).json.acts.some((a) => a.label === b.label));
  assert.ok(!(await sara.get('/api/acts')).json.acts.some((a) => a.label === b.label));
  await raed.post('/api/acts', { ...b, value: null });
  assert.equal((await raed.get('/api/acts?screen=desk/acts')).json.acts.length, 0);
});

test('the workbench: 408 buildings, our listings, and only the agent’s own buyers', async () => {
  const r = (await raed.get('/api/studio')).json;
  assert.equal(r.buildings.length, 408);
  assert.equal(r.listings.length, 8);
  assert.equal(r.buyers.length, 8);
  assert.equal(r.today.length, 7);
  assert.deepEqual((await sara.get('/api/studio')).json.buyers.map((b) => b.id), ['layla']);
  assert.equal((await sara.get('/api/studio/fits/khalid')).status, 404);
  const b = (await raed.get('/api/buildings/' + COVE)).json;
  assert.equal(b.building.rating, 'AA');
  assert.equal((await out.get('/api/studio')).status, 401);
});

test('a proposal, from the draft to the buyer’s phone and back', async () => {
  const made = await sara.post('/api/pieces', { kind: 'proposal', buyer: 'layla', homes: [COVE], angle: 'Lifestyle' });
  assert.equal(made.status, 200);
  const id = made.json.id;
  const p = (await sara.get('/api/pieces/' + id)).json;
  assert.equal(p.piece.data.homes[0].price, 2950000);
  assert.equal((await lina.get('/api/pieces/' + id)).status, 404); // not her buyer
  // A promise is held; an engine number cannot be changed.
  const bad = await sara.patch('/api/pieces/' + id, { note: { title: 'Prices will rise.' }, homes: [{ price: 1 }] });
  assert.equal(bad.json.check.hold.length, 1);
  assert.equal(bad.json.data.homes[0].price, 2950000);
  assert.equal((await sara.post(`/api/pieces/${id}/send`, { channel: 'link' })).status, 409);
  await sara.patch('/api/pieces/' + id, { note: { title: 'Layla, <b>here</b> it is.' } });
  const s = await sara.post(`/api/pieces/${id}/send`, { channel: 'whatsapp' });
  assert.equal(s.status, 200);
  const url = '/p/' + s.json.token;
  const page = await out.get(url);
  assert.equal(page.status, 200);
  assert.match(page.text, /The Cove II Building 10/);
  assert.match(page.text, /&lt;b&gt;here/); // words are words
  assert.doesNotMatch(page.text, /Fear|Greed|Pulse|Gravity|metro/i);
  assert.match(page.headers.get('content-security-policy'), /script-src 'self'/);
  // What is sent stays as it went.
  await sara.patch('/api/pieces/' + id, { note: { title: 'Another title.' } });
  assert.doesNotMatch((await out.get(url)).text, /Another title/);
  // The buyer opens, asks and writes; the agent and the CEO see it, another agent does not.
  assert.equal((await out.post(url + '/event', { kind: 'opened' })).status, 200);
  const a = await out.post(url + '/event', { kind: 'asked', q: 'fair' });
  assert.match(a.json.answer.text, /2\.78M/);
  assert.equal((await out.post(url + '/event', { kind: 'question', text: 'Short stays?' })).status, 200);
  assert.equal((await out.post(url + '/event', { kind: 'nonsense' })).status, 400);
  const seen = (await sara.get('/api/pieces/' + id)).json;
  assert.equal(seen.piece.opens, 1);
  assert.equal(seen.piece.waiting, 1);
  const q = seen.events.find((e) => e.kind === 'question');
  await sara.post(`/api/pieces/${id}/answer`, { to: q.id, text: 'I will check.' });
  assert.equal((await sara.get('/api/pieces/' + id)).json.piece.waiting, 0);
  assert.equal((await lina.get('/api/buyers/layla/pieces')).status, 404);
  assert.ok((await raed.get('/api/buyers/layla/pieces')).json.events.length >= 3);
  await sara.post(`/api/pieces/${id}/stop`, { open: false });
  assert.equal((await out.get(url)).status, 410);
  assert.equal((await out.post(url + '/event', { kind: 'opened' })).status, 404);
  assert.equal((await out.get('/p/' + 'x'.repeat(24))).status, 404);
});

test('a price offer needs a date, and an agent’s needs the CEO’s OK', async () => {
  assert.equal((await lina.post('/api/pieces', { kind: 'offer', buyer: 'khalid', homes: ['ATL-B-thrr7mn2k'] })).status, 400); // not our listing
  const id = (await lina.post('/api/pieces', { kind: 'offer', buyer: 'khalid', homes: [CW2] })).json.id;
  assert.equal((await lina.post(`/api/pieces/${id}/send`, {})).status, 409);
  await lina.patch('/api/pieces/' + id, { until: '2026-12-26' });
  assert.equal((await lina.post(`/api/pieces/${id}/send`, {})).json.waiting, true);
  assert.equal((await lina.patch('/api/pieces/' + id, { until: '2027-01-30' })).status, 409); // what waits cannot change
  assert.equal((await lina.post(`/api/pieces/${id}/ok`)).status, 403);
  assert.equal((await raed.get('/api/approvals')).json.pieces.length, 1);
  const ok = await raed.post(`/api/pieces/${id}/ok`);
  assert.equal((await out.get('/p/' + ok.json.token)).status, 200);
});

test('the Desk’s new records: the CEO adds, an agent does not', async () => {
  const d = { building_key: CW2, client_name: 'Test P.', agent_id: 'sara', price_aed: 2600000, stage: 'enquiry' };
  assert.equal((await sara.post('/api/desk/deals', d)).status, 403);
  assert.equal((await raed.post('/api/desk/deals', { ...d, building_key: 'nope' })).status, 400);
  const id = (await raed.post('/api/desk/deals', d)).json.id;
  assert.equal((await raed.patch('/api/desk/deals/' + id, { stage: 'viewing', note: 'Called.' })).status, 200);
  assert.equal((await sara.get('/api/desk/deals/' + id)).json.deal.stage, 'viewing');
  assert.equal((await lina.get('/api/desk/deals/' + id)).status, 404);
  assert.equal((await raed.post('/api/desk/listings', { building_key: COVE, unit_type: '1 bed', asking_aed: 1700000, agent_id: 'sara' })).status, 200);
  assert.equal((await raed.get('/api/studio')).json.listings.length, 9);
  assert.equal((await raed.post('/api/desk/tasks', { title: 'Call the bank', owner_id: 'sara', due: '2026-12-20' })).status, 200);
  const b = (await raed.post('/api/studio/buyers', { name: 'Omar T.', max_aed: 2000000, beds: '1 bed', areas: ['JVC'], purpose: 'Invest' })).json.id;
  const fits = (await raed.get('/api/studio/fits/' + b)).json.homes;
  assert.ok(fits.length > 0 && fits.every((h) => h.area === 'JVC' && h.price <= 2100000));
});

test('the Engine page is the CEO’s and is the approved file', async () => {
  const r = await raed.get('/engine-app/');
  assert.equal(r.status, 200);
  const body = (t) => t.slice(t.indexOf('<body')).replace(/\s+/g, ' ');
  assert.equal(body(r.text), body(fs.readFileSync(path.join(here, '..', 'boards', 'engine', 'index.html'), 'utf8')));
  assert.equal((await sara.get('/engine-app/')).status, 404);
  assert.notEqual((await out.get('/engine-app/')).status, 200);
});

test('the Lens is given only the small portal fixes and is otherwise its own file', async () => {
  const own = fs.readFileSync(path.join(here, '..', '..', 'index.html'), 'utf8');
  const r = await raed.get('/lens-app/');
  assert.equal(r.text.replace('<link rel="stylesheet" href="/skins/lens.css">', ''), own);
});
