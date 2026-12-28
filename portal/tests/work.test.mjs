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
let raed, sara, lina, omar, out;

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
  [raed, sara, lina, omar, out] = await Promise.all([who('raed'), who('sara'), who('lina'), who('omar'), who(null)]);
});
after(() => server?.kill('SIGTERM'));

test('the Desk: one set of records, saved and read back', async () => {
  const r = (await raed.get('/api/records')).json;
  assert.equal(r.today, '2026-12-19');
  assert.equal(r.deals.find((d) => d.id === 'd04').price_aed, 3280000);
  assert.equal(r.homes[COVE].rating, 'AA');
  assert.ok(r.dubai.months.length >= 13);
  // A stage moves, is written down, and moves back.
  assert.equal((await raed.patch('/api/records/deal/d20', { stage: 'viewing' })).status, 200);
  const after = (await raed.get('/api/records')).json;
  assert.equal(after.deals.find((d) => d.id === 'd20').stage, 'viewing');
  assert.ok(after.touches.some((t) => t.deal_id === 'd20' && /Viewing/.test(t.title)));
  await raed.patch('/api/records/deal/d20', { stage: 'enquiry' });
  // What cannot be is refused.
  assert.equal((await raed.patch('/api/records/deal/d20', { stage: 'nonsense' })).status, 400);
  assert.equal((await sara.patch('/api/records/deal/d01', { stage: 'closed' })).status, 403); // Lina's deal
  assert.equal((await sara.patch('/api/records/agency/demo', { name: 'x' })).status === 200, false);
  assert.equal((await out.get('/api/records')).status, 401);
});

test('the workbench: 408 buildings, our listings, and only the agent’s own buyers', async () => {
  const r = (await raed.get('/api/studio')).json;
  assert.equal(r.buildings.length, 408);
  assert.equal(r.listings.length, 9);
  assert.equal(r.buyers.length, 12);
  assert.equal(r.today.length, 9); // the viewings, briefs and enquiries of these two days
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
  assert.equal(p.piece.data.homes[0].price, 3280000);
  assert.equal((await lina.get('/api/pieces/' + id)).status, 404); // not her buyer
  // A promise is held; an engine number cannot be changed.
  const bad = await sara.patch('/api/pieces/' + id, { note: { title: 'Prices will rise.' }, homes: [{ price: 1 }] });
  assert.equal(bad.json.check.hold.length, 1);
  assert.equal(bad.json.data.homes[0].price, 3280000);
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
  assert.match(a.json.answer.text, /3\.09M/);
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

test('a page shows the type of home the buyer asked for, as the list of fits does', async () => {
  const HV = 'ATL-B-thrr7kkvy'; // our listing there is a 1 bed; Layla wants two
  const fit = (await sara.get('/api/studio/fits/layla?also=' + HV)).json.homes.find((h) => h.key === HV);
  const page = (await sara.post('/api/pieces/preview', { kind: 'comparison', buyer: 'layla', homes: [COVE, HV] })).json.piece.homes;
  assert.deepEqual([page[1].unit, page[1].price, page[1].ours], [fit.unit, fit.price, fit.ours]);
  assert.match(page[1].unit, /^2 bed/);
  assert.equal(page[0].ours, true);
  assert.equal((await sara.post('/api/pieces/preview', { kind: 'offer', buyer: 'layla', homes: [HV] })).json.piece.homes[0].ours, true); // an offer stays on our listing
});

test('a price offer needs a date, and an agent’s needs the CEO’s OK', async () => {
  assert.equal((await lina.post('/api/pieces', { kind: 'offer', buyer: 'khalid', homes: ['ATL-B-thrr7mn2k'] })).status, 400); // not our listing
  const id = (await lina.post('/api/pieces', { kind: 'offer', buyer: 'khalid', homes: [CW2] })).json.id;
  assert.equal((await lina.post(`/api/pieces/${id}/send`, {})).status, 409);
  await lina.patch('/api/pieces/' + id, { until: '2026-12-26' });
  assert.equal((await lina.post(`/api/pieces/${id}/send`, {})).json.waiting, true);
  assert.equal((await lina.patch('/api/pieces/' + id, { until: '2027-01-30' })).status, 409); // what waits cannot change
  assert.equal((await lina.post(`/api/pieces/${id}/ok`)).status, 403);
  assert.ok((await raed.get('/api/approvals')).json.pieces.some((x) => x.id === id));
  const ok = await raed.post(`/api/pieces/${id}/ok`);
  assert.equal((await out.get('/p/' + ok.json.token)).status, 200);
});

test('new records: the building comes from the engine, and a listing joins the Studio', async () => {
  const d = { building_key: CW2, client_name: 'Test P.', agent_id: 'sara', price_aed: 2600000, stage: 'enquiry' };
  assert.equal((await lina.post('/api/records/deal', d)).status, 403); // for another agent
  assert.equal((await raed.post('/api/records/deal', { ...d, building_key: 'nope' })).status, 400);
  const id = (await raed.post('/api/records/deal', d)).json.id;
  assert.equal((await raed.patch('/api/records/deal/' + id, { stage: 'viewing' })).status, 200);
  assert.equal((await sara.get('/api/records')).json.deals.find((x) => x.id === id).stage, 'viewing');
  assert.equal((await lina.get('/api/records')).json.deals.some((x) => x.id === id), false);
  assert.equal((await raed.post('/api/records/listing', { building_key: COVE, name: 'The Cove II Building 10', area: 'Creek Island', unit_type: '1 bed', asking_aed: 1700000, agent_id: 'sara' })).status, 200);
  assert.equal((await raed.get('/api/studio')).json.listings.length, 10);
  assert.equal((await raed.post('/api/records/task', { title: 'Call the bank', owner_id: 'sara', due: '2026-12-20' })).status, 200);
  const b = (await raed.post('/api/studio/buyers', { name: 'Omar T.', max_aed: 2000000, beds: '1 bed', areas: ['JVC'], purpose: 'Invest' })).json.id;
  const fits = (await raed.get('/api/studio/fits/' + b)).json.homes;
  assert.ok(fits.length > 0 && fits.every((h) => h.area === 'JVC' && h.price <= 2100000 && h.asks.length >= 3));
});

test('a listing is changed by its own agent and the CEO, by nobody else', async () => {
  const l = (await raed.get('/api/records')).json.listings;
  const his = l.find((x) => x.agent_id === 'lina'), hers = l.find((x) => x.agent_id === 'sara');
  const price = (id) => raed.get('/api/records').then((r) => r.json.listings.find((x) => x.id === id).asking_aed);
  for (const body of [{ asking_aed: 1 }, { status: 'withdrawn' }, { agent_id: 'sara' }, { owner_name: 'x' }]) assert.equal((await sara.patch('/api/records/listing/' + his.id, body)).status, 403, JSON.stringify(body));
  assert.equal((await sara.post('/api/listing-facts/' + his.id, { view: 'The sea' })).status, 403);
  assert.equal(await price(his.id), his.asking_aed);
  assert.equal((await sara.patch('/api/records/listing/' + hers.id, { asking_aed: 1690000 })).status, 200);
  assert.equal((await sara.post('/api/listing-facts/' + hers.id, { view: 'The park' })).status, 200);
  assert.equal((await sara.patch('/api/records/listing/' + hers.id, { agent_id: 'lina' })).status, 403); // only the CEO gives it away
  assert.equal((await raed.patch('/api/records/listing/' + his.id, { asking_aed: his.asking_aed })).status, 200);
  const add = { building_key: COVE, name: 'The Cove II Building 10', area: 'Creek Island', unit_type: '3 bed', asking_aed: 5000000 };
  assert.equal((await sara.post('/api/records/listing', { ...add, agent_id: 'lina' })).status, 403);
  const id = (await sara.post('/api/records/listing', add)).json.id; // without a name on it, it is hers
  assert.equal((await raed.get('/api/records')).json.listings.find((x) => x.id === id).agent_id, 'sara');
  assert.equal((await raed.patch('/api/records/listing/' + id, { status: 'withdrawn' })).status, 200);
  assert.equal((await raed.patch('/api/records/listing/' + hers.id, { asking_aed: hers.asking_aed })).status, 200);
});

test('a table or a field that is not there is refused, whatever it is called', async () => {
  for (const t of ['constructor', '__proto__', 'toString', 'piece']) assert.equal((await raed.post('/api/records/' + t, { a: 1 })).status, 404, t);
  for (const t of ['constructor', '__proto__']) assert.equal((await raed.patch(`/api/records/${t}/x`, { a: 1 })).status, 404, t);
  assert.equal((await raed.patch('/api/records/buyer/layla', { constructor: 'x' })).status, 400);
  const l = (await raed.get('/api/records')).json.listings[0].id;
  assert.equal((await raed.patch('/api/records/listing/' + l, { status: 'gone' })).status, 400);
  assert.equal((await raed.patch('/api/records/listing/' + l, { agent_id: 'nobody' })).status, 400);
});

test('every name reads as a name, also where the register has two spaces in it', async () => {
  const all = (await raed.get('/api/studio')).json.buildings.map((b) => b.name);
  for (const q of ['ritaj', 'mayfair', 'armada', 'hamilton', 'binghatti']) all.push(...(await raed.get('/api/market?q=' + q)).json.items.map((p) => p.name));
  assert.ok(all.some((n) => n === 'Mayfair Residency') && all.some((n) => n === 'Ritaj A'), 'the two that were broken');
  assert.deepEqual(all.filter((n) => /undefined|\s\s/.test(n)), []);
});

test('a post: facts read again, the CEO’s OK, a change needs a new one', async () => {
  const src = (await omar.get(`/api/studio/source?home=${COVE}&listing=l08`)).json;
  assert.equal(src.facts.price, 3280000);
  assert.equal(src.facts.size, 1312);
  const data = { v: 1, kind: 'post', subject: { type: 'listing', key: COVE, listing: 'l08' }, facts: { ...src.facts, price: 1 }, brand: { ...src.brand, name: 'Another agency' }, look: 'number', tone: 'Plain', head: 'Two beds.', sub: '', a: '', b: '', caption: 'Two beds on the water.', pics: src.pics.slice(0, 2), show: { rating: true, facts: true, price: true } };
  const id = (await omar.post('/api/media', { data, title: 'Post' })).json.id;
  const kept = (await omar.get('/api/media/' + id)).json.piece;
  assert.equal(kept.data.facts.price, 3280000); // a price typed in from outside is not kept
  assert.equal(kept.data.brand.name, 'Demo Agency');
  assert.equal((await omar.post(`/api/media/${id}/posted`)).status, 409); // not before the OK
  assert.equal((await omar.post(`/api/media/${id}/ask`)).json.status, 'waiting_ok');
  assert.equal((await omar.patch('/api/media/' + id, { data: kept.data })).status, 409);
  assert.equal((await omar.post(`/api/pieces/${id}/ok`)).status, 403);
  assert.equal((await raed.post(`/api/pieces/${id}/ok`)).status, 200);
  await omar.post(`/api/media/${id}/plan`, { on: '2026-12-23' });
  assert.equal((await omar.patch('/api/media/' + id, { data: kept.data })).json.status, 'planned'); // the same piece keeps its OK
  assert.equal((await omar.patch('/api/media/' + id, { data: { ...kept.data, caption: 'Other words.' } })).json.status, 'draft');
  // A promise is held back.
  await omar.patch('/api/media/' + id, { data: { ...kept.data, caption: 'Prices will rise, guaranteed.' } });
  assert.equal((await omar.post(`/api/media/${id}/ask`)).status, 409);
  assert.equal((await out.get('/api/media/' + id)).status, 401);
});

test('a market brief goes only to people who said yes to news', async () => {
  const kit = (await raed.get('/api/studio/kit')).json.kit;
  const data = { v: 1, kind: 'brief', subject: { type: 'number', number: 'sales' }, facts: null, brand: kit, look: 'brief', tone: 'Plain', head: 'Sales fell by half.', sub: '', a: '', b: '', caption: '', pics: [], show: { rating: false, facts: true, price: true }, brief: { month: '2026-11', scope: 'Dubai', lead: 'sales', blocks: [], note: 'Ask me.', numbers: [{ id: 'sales', name: 'Flat sales', value: '8,073', change: '−48%', tone: 'down', line: 'x', source: 'DLD', heads: ['x'], size: 48 }], months: [{ month: '2026-11', sales: 8073 }], areas: [] } };
  const id = (await raed.post('/api/media', { data })).json.id;
  const r = (await raed.post(`/api/media/${id}/send`, { buyers: ['layla', 'chen', 'mei'] })).json.sent;
  assert.deepEqual(r.map((x) => x.buyer), ['layla']); // the other two have not said yes
  const page = await out.get('/p/' + r[0].token);
  assert.equal(page.status, 200);
  assert.match(page.text, /Sales fell by half/);
  assert.equal((await lina.post(`/api/media/${id}/send`, { buyers: ['layla'] })).status, 400); // not her buyer
});

test('our own pictures: a real picture is kept, anything else is not', async () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const r = await sara.post('/api/pictures', { building_key: COVE, kind: 'photo', name: 'The terrace', data: png, w: 1, h: 1 });
  assert.equal(r.status, 200);
  assert.equal((await out.get(r.json.src)).status, 200); // a buyer's page may show it
  assert.equal((await sara.get(`/api/studio/source?home=${COVE}`)).json.pics[0].label, 'Our photo');
  assert.equal((await sara.post('/api/pictures', { data: 'data:image/png;base64,PGh0bWw+' })).status, 400);
  assert.equal((await sara.post('/api/pictures', { data: 'data:image/svg+xml;base64,PHN2Zy8+' })).status, 400);
  assert.equal((await sara.post('/api/pictures', { kind: 'logo', data: png })).status, 403);
  assert.equal((await out.get('/own/not-a-picture')).status, 404);
});

test('the demo pieces, the Library and the news of the moment keep to who may see them', async () => {
  const mine = (await sara.get('/api/library')).json.data, all = (await raed.get('/api/library')).json.data;
  assert.ok(Object.keys(all).length > Object.keys(mine).length);
  assert.doesNotMatch(JSON.stringify(mine), /Priya N\.|Mei L\.|Khalid A\./);
  const at = (await sara.get('/api/pulse?after=0')).json.last;
  const id = (await lina.post('/api/pieces', { kind: 'proposal', buyer: 'khalid', homes: [CW2] })).json.id;
  const t = (await lina.post(`/api/pieces/${id}/send`, { channel: 'link' })).json.token;
  await out.post(`/p/${t}/event`, { kind: 'question', text: 'Is it quiet?' });
  assert.equal((await lina.get('/api/pulse?after=' + at)).json.news[0].text, 'Is it quiet?');
  assert.equal((await sara.get('/api/pulse?after=' + at)).json.news.length, 0);
});

test('the Engine page is the CEO’s and is its own file', async () => {
  const r = await raed.get('/engine-app/');
  assert.equal(r.status, 200);
  const body = (t) => t.slice(t.indexOf('<body')).replace(/\s+/g, ' ');
  assert.equal(body(r.text), body(fs.readFileSync(path.join(here, '..', 'boards', 'engine', 'index.html'), 'utf8')));
  assert.equal((await sara.get('/engine-app/')).status, 404);
  assert.notEqual((await out.get('/engine-app/')).status, 200);
});

test('a page never says two calls: Outlook leads, on the Engine page and on a project', async () => {
  const src = fs.readFileSync(path.join(here, '..', 'boards', 'engine', 'index.html'), 'utf8'), part = (n) => src.match(new RegExp(`const ${n} = .*`))[0];
  const saidOf = new Function(`${part('callOf')}\n${part('saidOf')}\nreturn saidOf`)();
  const all = JSON.parse(fs.readFileSync(path.join(here, '..', 'boards', 'engine', 'data.json'), 'utf8')).b;
  const calls = (t) => [...String(t).matchAll(/\b(Buy|Hold|Wait)\b/g)].map((m) => m[1]);
  for (const b of all.filter((x) => x.v && x.t3)) assert.deepEqual([...new Set(calls(saidOf(b)))], [b.t3], b.n);
  assert.equal(saidOf(all.find((b) => b.n === 'The Cove II Building 10')), 'Outlook says Hold. The Lens notes: 6% cheaper than its area and behind its usual path.');
  assert.doesNotMatch(src, /'FAILED'|1 failed/);
  // the projects of our three areas that carry a live rating, through the portal's own address
  const rated = [];
  for (let from = 0; ; from += 120) {
    const { items } = (await raed.get(`/api/market?ours=1&n=120&from=${from}`)).json;
    rated.push(...items.filter((p) => p.live));
    if (items.length < 120) break;
  }
  assert.ok(rated.length > 40, String(rated.length));
  for (const { key } of rated) {
    const { project: p } = (await raed.get('/api/project/' + key)).json;
    if (p.verdict && p.timing) assert.deepEqual([...new Set(calls(p.verdict))], [p.timing], p.name + ': ' + p.verdict);
  }
});

test('the Lens is given only the small portal fixes and is otherwise its own file', async () => {
  const own = fs.readFileSync(path.join(here, '..', '..', 'index.html'), 'utf8');
  const r = await raed.get('/lens-app/');
  assert.equal(r.text.replace('<link rel="stylesheet" href="/skins/lens.css">', ''), own);
});

test('a job: only the CEO gives it, a new buyer goes with it, another agent’s buyer does not, and it closes when all are sent', async () => {
  const raed = await who('raed'), lina = await who('lina'), sara = await who('sara');
  const home = 'ATL-B-thrr77s7u';
  const d0 = (await raed.get('/api/records')).json;
  for (const b of ['nora', 'daniel', 'maha']) assert.ok(d0.fits[b].some((f) => f.key === home && f.ours && f.met === f.of), `${b} is fitted by the new home, at our price`);
  assert.ok(!(await lina.get('/api/records')).json.buyers.some((b) => b.id === 'nora'), 'a buyer who is with nobody yet is seen by the CEO only');
  const body = { building_key: home, agent: 'lina', buyers: ['nora', 'daniel', 'maha'], due: '2026-12-19' };
  assert.equal((await lina.post('/api/jobs', body)).status, 403);
  assert.equal((await raed.post('/api/jobs', { ...body, buyers: [] })).status, 400);
  assert.equal((await raed.post('/api/jobs', { ...body, agent: 'raed' })).status, 400);
  const no = await raed.post('/api/jobs', { ...body, buyers: ['nora', 'layla'] });
  assert.equal(no.status, 409);
  assert.match(no.json.message, /Layla H\. is with Sara M\./);
  assert.equal((await raed.get('/api/records')).json.buyers.find((b) => b.id === 'nora').agent_id, 'raed', 'a refused job moves nobody');
  const id = (await raed.post('/api/jobs', body)).json.id;
  const l = (await lina.get('/api/records')).json, job = l.tasks.find((t) => t.id === id);
  assert.deepEqual(job.job.buyers, ['nora', 'daniel', 'maha']);
  assert.deepEqual(Object.values(job.job.state), ['none', 'none', 'none']);
  assert.deepEqual(['nora', 'daniel', 'maha'].map((b) => l.buyers.find((x) => x.id === b).agent_id), ['lina', 'lina', 'lina']);
  assert.ok(!(await sara.get('/api/records')).json.tasks.some((t) => t.id === id), 'the job is seen by its agent and the CEO');
  for (const b of ['nora', 'daniel', 'maha']) {
    const p = (await lina.post('/api/pieces', { kind: 'proposal', buyer: b, homes: [home] })).json.id;
    assert.ok((await lina.post(`/api/pieces/${p}/send`, { channel: 'whatsapp' })).json.token);
  }
  const end = (await raed.get('/api/records')).json.tasks.find((t) => t.id === id);
  assert.deepEqual(Object.values(end.job.state), ['sent', 'sent', 'sent']);
  assert.equal(end.done_on, '2026-12-19');
});
test('homes that fit: the message names only homes that meet every ask', async () => {
  const d = (await (await who('raed')).get('/api/records')).json;
  const f = d.fits.victor;
  assert.ok(f.length > 0);
  for (const h of f.filter((x) => x.ours)) assert.equal(h.price, d.listings.find((l) => l.building_key === h.key && l.unit_type === h.unit).asking_aed);
});
