// Today.ai, the right hand: it reads the whole company and says what to do first. Against the stand-in, with its own database:
// what it may read, how its list is checked, what the CEO's own steps do to it, when it reads again and when it does not.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { KEY, last, standIn } from './claude.mjs';
import { LINES } from './review-lines.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ADMIN = process.env.TEST_ADMIN_DATABASE_URL || 'postgres://postgres@127.0.0.1:5433/postgres';
assert.ok(/127\.0\.0\.1|localhost/.test(ADMIN), 'the tests only run against a local database');
const DB = 'atlas_test_review', URL_ = ADMIN.replace(/\/[^/]*$/, '/' + DB);
const START = JSON.parse(fs.readFileSync(path.join(here, '..', 'server', 'seed', 'story.json'), 'utf8')).start_pin;
let claude, server, log = '', base, raed, sara, db;

const NONE = { kind: 'open', buyer: '', deal: '', listing: '', home: '', buyers: [], agent: '', aed: 0, day: '', title: '', channel: 'WhatsApp', text: '' };
const does = (x) => ({ ...NONE, ...x });
// A good list, every number of it in the demo's own records.
export const HARBOUR = { about: 'listing:l05', title: 'Agree the lower price for Harbour Views Tower 1 before you renew its permit', why: [{ fact: 'It asks AED 1.75M, 10% over the fair price of AED 1.59M.', open: 'listing:l05' }, { fact: 'It had 1 lead in 74 days.', open: 'listing:l05' }, { fact: 'Its advert permit ends on 24 Dec.', open: 'page:licences' }], so: 'A new permit at the old price pays for more silence.', by: '2026-12-24', action: does({ kind: 'price', listing: 'l05', aed: 1590000 }) };
export const MEI = { about: 'deal:d05', title: 'Stop waiting for the seller and show Mei other studios', why: [{ fact: 'Her offer is AED 560k, and that is also her limit.', open: 'buyer:mei' }, { fact: 'The fair price of this home is AED 604k.', open: 'deal:d05' }, { fact: 'The answer was due on 13 Dec.', open: 'buyer:mei' }], so: 'She cannot go higher, so a better answer is not coming.', by: '', action: does({ kind: 'message', buyer: 'mei', channel: 'WhatsApp', text: 'Hi Mei, the seller is still silent, so I looked further. Emirates Garden II - Magnolia 1 in JVC is a ready studio, about AED 460k. Shall I show it to you this week?' }) };
const list = (...things) => ({ json: { things, pages: LINES } });
const age = (min) => db.query(`update review set at = at - interval '${min} minutes'`);

async function start(env) {
  if (server) { server.kill('SIGTERM'); await new Promise((r) => server.once('exit', r)); }
  const port = 5940 + Math.floor(Math.random() * 40);
  let mine = '';
  server = spawn(process.execPath, [path.join(here, '..', 'dist', 'server', 'index.js')], { env: { ...process.env, ANTHROPIC_API_KEY: '', ATLAS_AI_URL: claude.url, PORT: String(port), DATABASE_URL: URL_, NODE_ENV: 'test', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const s of [server.stdout, server.stderr]) s.on('data', (d) => { log += d; mine += d; });
  for (let i = 0; i < 100 && !mine.includes('[portal] ready'); i++) await new Promise((r) => setTimeout(r, 100));
  assert.match(mine, /\[portal\] ready/);
  base = `http://127.0.0.1:${port}`;
  [raed, sara] = await Promise.all(['raed', 'sara'].map(who));
}
async function who(id) {
  let cookie = '';
  const call = async (method, url, body) => {
    const r = await fetch(base + url, { method, headers: { 'x-atlas': '1', 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const text = await r.text();
    return { status: r.status, text, json: JSON.parse(text) };
  };
  assert.equal((await call('POST', '/api/auth/login', { id, pin: START })).status, 200);
  return { get: (u) => call('GET', u), post: (u, b = {}) => call('POST', u, b), patch: (u, b) => call('PATCH', u, b) };
}
const ON = { ANTHROPIC_API_KEY: KEY };
const again = async () => (await raed.post('/api/review', { again: true })).json;

before(async () => {
  const a = new pg.Client({ connectionString: ADMIN });
  await a.connect();
  await a.query(`drop database if exists ${DB} with (force)`);
  await a.query(`create database ${DB}`);
  await a.end();
  claude = await standIn(() => list());
  await start({});
  db = new pg.Client({ connectionString: URL_ });
  await db.connect();
});
after(async () => { server?.kill('SIGTERM'); claude?.close(); await db?.end(); });

test('without a key it is off, and nothing is asked', async () => {
  const s = (await raed.get('/api/review')).json;
  assert.equal(s.on, false); assert.equal(s.due, false); assert.equal(s.review, null);
  await raed.post('/api/review', { again: true });
  assert.equal(claude.seen.length, 0);
});

test('the first time the Desk opens it reads everything, once, and the list is kept', async () => {
  await start(ON);
  claude.answer = () => list(HARBOUR, MEI);
  assert.equal((await raed.get('/api/review')).json.due, true);
  const [a, b] = await Promise.all([raed.post('/api/review'), raed.post('/api/review')]);
  assert.equal(claude.seen.length, 1, 'two pages, one reading');
  for (const s of [a.json, b.json]) {
    assert.equal(s.reading, false); assert.equal(s.due, false); assert.equal(s.stale, false);
    assert.deepEqual(s.review.items.map((t) => t.key), ['listing:l05', 'buyer:mei'], log.slice(-600));
  }
  const [h, m] = a.json.review.items;
  assert.equal(h.why.length, 3); assert.equal(h.by, '2026-12-24'); assert.deepEqual(h.do, { kind: 'price', listing: 'l05', aed: 1590000 });
  assert.equal(m.do.kind, 'message'); assert.equal(m.do.buyer, 'mei');
  assert.equal((await db.query('select count(*)::int n from ai_use where place = $1', ['review'])).rows[0].n, 1);
  await raed.get('/api/review'); await raed.post('/api/review');
  assert.equal(claude.seen.length, 1, 'nothing changed, nothing is read');
});

test('it is given the whole company, and never what stays out', async () => {
  const b = claude.seen[0].body, all = claude.seen[0].raw, facts = b.system[1].text;
  const d = (await raed.get('/api/records')).json;
  for (const x of d.buyers) assert.ok(facts.includes(`[buyer:${x.id}]`), x.name);
  for (const s of ['Broker card of James P.: ends 3 Jan 2027', 'first answer in 160 minutes', 'Dar Al Karama', 'WHAT THE DESK ALREADY SAYS', 'ALREADY HANDLED']) assert.ok(facts.toLowerCase().includes(s.toLowerCase()), s);
  for (const p of [...d.buyers, ...d.people]) for (const v of [p.phone, p.email]) if (v) assert.ok(!all.includes(v), v);
  for (const l of [...d.licences.map((x) => x.number), ...d.listings.map((x) => x.advert_permit)]) if (l) assert.ok(!all.includes(l), 'a licence number');
  assert.ok(!/fear and greed|market phase|buy calls|gravity|alpha score|metro station|undefined|NaN|\[object/i.test(facts), facts.match(/.{40}(fear and greed|market phase|buy calls|gravity|alpha score|metro station|undefined|NaN|\[object).{40}/i)?.[0]);
});

test('what is wrong is sent back once, and what stays wrong goes', async () => {
  claude.seen.length = 0;
  const bad = { ...HARBOUR, why: [{ fact: 'It asks AED 1.95M.', open: 'listing:l05' }, HARBOUR.why[1]] };
  claude.answer = () => list(bad, { ...MEI, title: 'Mei has waited 6 days, so call her', about: 'buyer:nobody' });
  const s = await again();
  assert.equal(claude.seen.length, 2);
  const back = last(claude.seen[1].body);
  for (const w of [/AED 1\.95M/, /6 days/, /not an id/]) assert.match(back, w);
  assert.equal(s.review.items.length, 1);
  assert.deepEqual(s.review.items[0].why.map((w) => w.text), ['It had 1 lead in 74 days.']);
  // Put right the second time, nothing is lost.
  claude.answer = (b) => list(b.messages.length === 1 ? bad : HARBOUR, MEI);
  assert.equal((await again()).review.items[0].why.length, 3);
});

test('a number has to stand in a line about the same home or person, not just anywhere', async () => {
  const facts = async (about, ...why) => { claude.answer = () => list({ ...HARBOUR, about, title: 'Look at this one first', why: why.map(([fact, open]) => ({ fact, open })), so: '', action: does({ title: about }) }); return ((await again()).review.items[0]?.why ?? []).map((w) => w.text); };
  // AED 2.75M is the price of Creek Waters 2 Tower, 64 days and 2 leads are Creek Edge Tower 1's, 160 minutes are James's.
  assert.deepEqual(await facts('listing:l05', ['It asks AED 2.75M.', 'listing:l05'], ['It had 2 leads in 64 days.', 'listing:l05'], ['It asks AED 1.75M.', 'listing:l05']), ['It asks AED 1.75M.']);
  assert.deepEqual(await facts('agent:Lina', ['Her first answer takes 160 minutes.', 'page:team'], ['Her first answer takes 9 minutes.', 'page:team']), ['Her first answer takes 9 minutes.']);
  assert.deepEqual(await facts('buyer:khalid', ['Creek Waters 2 Tower asks AED 2.75M and meets 6 of 6 asks.', 'listing:l01'], ['He signs in 3 days.', 'deal:d01'], ['His broker card ends on 3 Jan 2027.', 'buyer:khalid']), ['Creek Waters 2 Tower asks AED 2.75M and meets 6 of 6 asks.', 'He signs in 3 days.']);
});

test('who owes us is somebody too, and a question a buyer asked is not a promise of ours', async () => {
  claude.answer = () => list({ ...HARBOUR, about: 'buyer:fatima', title: 'Ask the developer for the date and for our money', why: [{ fact: 'Dar Al Karama, its developer, owes us AED 19.6k, 30 days late.', open: 'page:finance' }, { fact: 'Dar Al Karama owes us AED 29.6k.', open: 'page:finance' }], so: '', action: does({ title: 'buyer:fatima' }) }, { ...HARBOUR, about: 'buyer:layla', title: 'Look at this one first', why: [{ fact: 'She asked twice on 17 Dec whether prices will fall.', open: 'buyer:layla' }, { fact: 'Prices will fall next year.', open: 'buyer:layla' }], so: '', action: does({ title: 'buyer:layla' }) });
  assert.deepEqual((await again()).review.items.map((t) => t.why.map((w) => w.text)), [['Dar Al Karama, its developer, owes us AED 19.6k, 30 days late.'], ['She asked twice on 17 Dec whether prices will fall.']]);
});

test('sentences the real AI wrote: true ones stay, the same with a wrong number go', async () => {
  await start(ON);
  await raed.post('/api/demo/reset', { confirm: 'reset' });
  const fact = async (about, text, open) => { claude.answer = () => list({ ...HARBOUR, about, title: 'Look at this one first', why: [{ fact: text, open }, { fact: 'It waits for an answer.', open }], so: '', action: does({ title: about }) }); return (await again()).review.items[0].why.length === 2; };
  assert.ok(await fact('buyer:layla', 'Layla H. views Building 10 at 16:30, asking AED 130k over her limit.', 'buyer:layla'));
  assert.ok(!(await fact('buyer:layla', 'Layla H. views Building 10 at 16:30, asking AED 230k over her limit.', 'buyer:layla')));
  assert.ok(await fact('buyer:fatima', 'She bought at AED 980k, and our same-size listing there now asks AED 860k.', 'listing:l02'));
  await start(ON);
  const hq = async (line) => { claude.answer = () => ({ json: { things: [HARBOUR], pages: LINES.map((l) => (l.page === 'hq' ? { ...l, line, open: 'deal:d10' } : l)) } }); return (await again()).review.pages.some((p) => p.page === 'hq'); };
  assert.ok(await hq("December has 10 reservations of 20; protect the signings ahead, starting with Yousef M.'s on Monday for AED 960k."));
  assert.ok(!(await hq("December has 10 reservations of 20; protect the signings ahead, starting with Yousef M.'s on Monday for AED 860k.")));
  assert.ok(!(await hq('December has 12 reservations of 20, and Yousef M. signs in 2 days.')));
  const tom = async (aed) => { claude.answer = () => ({ json: { things: [HARBOUR], pages: LINES.map((l) => (l.page === 'hq' ? { ...l, line: `Tom B.'s transfer is in 9 days with AED ${aed} in fees expected; have Sara M. confirm every paper is ready.`, open: 'deal:d09' } : l)) } }); return (await again()).review.pages.some((p) => p.page === 'hq'); };
  await start(ON);
  assert.ok(await tom('78.0k')); assert.ok(!(await tom('87.0k')));
});

test('an action that does not hold becomes a way to the record', async () => {
  await start(ON);
  const one = async (action, about = 'listing:l05') => { claude.answer = () => list({ ...HARBOUR, about, action: does(action) }); return (await again()).review.items[0]?.do; };
  assert.deepEqual(await one({ kind: 'price', listing: 'l05', aed: 1234567 }), { kind: 'open', to: 'listing:l05' });
  assert.deepEqual(await one({ kind: 'price', listing: 'l05', aed: 1750000 }), { kind: 'open', to: 'listing:l05' });
  assert.equal((await one({ kind: 'job', home: 'ATL-B-thrr77s7u', buyers: ['nora', 'daniel'], agent: 'Lina' })).kind, 'job');
  assert.equal((await one({ kind: 'job', home: 'ATL-B-thrr77s7u', buyers: ['victor'], agent: 'Lina' })).kind, 'open', 'the home does not fit him');
  assert.equal((await one({ kind: 'job', home: 'ATL-B-thrr7kzmu', buyers: ['khalid'], agent: 'Omar' })).kind, 'open', 'he is with Lina');
  assert.deepEqual(await one({ kind: 'task', title: 'Ask the owner for a lower price', agent: 'Omar', day: '2026-12-21' }), { kind: 'task', title: 'Ask the owner for a lower price', agent: 'omar', day: '2026-12-21', deal: null });
  assert.equal((await one({ kind: 'task', title: 'Ask the owner', agent: 'Omar', day: '2026-12-01' })).day, '2026-12-19', 'never a day that is over');
  assert.equal((await one({ kind: 'step', deal: 'd01', title: 'Compare two homes', day: '2026-12-20' })).kind, 'open', 'his signing on 22 Dec still stands');
  assert.equal((await one({ kind: 'step', deal: 'd17', title: 'Call him about the second viewing', day: '2026-12-20' })).kind, 'step', 'this one is late');
  assert.equal((await one({ kind: 'message', buyer: 'layla', text: 'Hi Layla, prices will go up next year. Shall we sign?' })).kind, 'open', 'no promise');
  assert.equal((await one({ kind: 'message', buyer: 'layla', text: 'Hi Layla, Khalid liked it too. Shall we meet?' })).kind, 'open', 'no other buyer');
});

test('one record has one place on the list, and there are five places', async () => {
  await start(ON); // a fresh minute: at most twelve readings in one
  const about = (id, i) => ({ ...HARBOUR, about: id, title: `Look at this one first, ${['a', 'b', 'c', 'd', 'e', 'f', 'g'][i]}`, why: [{ fact: 'It waits for an answer.', open: id }], so: '', action: does({ title: id }) });
  claude.answer = () => list(...['deal:d05', 'buyer:mei', 'buyer:layla', 'agent:James', 'page:finance', 'deal:d08', 'buyer:khalid'].map(about));
  assert.deepEqual((await again()).review.items.map((t) => t.key), ['buyer:mei', 'buyer:layla', 'person:james', 'page:finance', 'deal:d08']);
});

test('done and skipped: it stays away while the record stands, and can be taken back', async () => {
  await start(ON);
  claude.answer = () => list(HARBOUR, MEI);
  let s = await again();
  const id = s.review.id;
  s = (await raed.post('/api/review/act', { review: id, key: 'buyer:mei', how: 'skipped' })).json;
  assert.deepEqual(s.review.items.map((t) => t.handled), [null, 'skipped']);
  s = await again();
  assert.match(claude.seen.at(-1).body.system[1].text, /Skipped: \[buyer:mei\] Stop waiting/);
  assert.equal(s.review.items[1].handled, 'skipped', 'the same thing again: it stays away');
  await raed.post('/api/touch', { buyer_id: 'mei', kind: 'call', title: 'The seller called back' });
  s = await again();
  assert.equal(s.review.items[1].handled, null, 'something new happened to it');
  await raed.post('/api/review/act', { review: s.review.id, key: 'buyer:mei', how: 'done' });
  s = (await raed.post('/api/review/act', { review: s.review.id, key: 'buyer:mei', how: 'back' })).json;
  assert.equal(s.review.items[1].handled, null);
  assert.equal((await raed.post('/api/review/act', { review: s.review.id, key: 'buyer:zaid', how: 'done' })).status, 400);
});

test('it reads again when something important changes, not at every click, and not all the time', async () => {
  await start(ON); // a fresh minute: at most twelve readings in one
  claude.answer = () => list(HARBOUR, MEI);
  await again();
  const n = claude.seen.length, look = async () => (await raed.get('/api/review')).json;
  await raed.post('/api/touch', { buyer_id: 'layla', kind: 'note', title: 'Asked for the keys' });
  assert.equal((await look()).stale, false, 'a note is not enough');
  await raed.patch('/api/records/listing/l04', { asking_aed: 2800000 });
  assert.equal((await look()).stale, true);
  assert.equal((await look()).due, false, 'it read a moment ago');
  await raed.post('/api/review');
  assert.equal(claude.seen.length, n);
  await age(11);
  assert.equal((await look()).due, true);
  const m = (await look()).review.id;
  assert.equal((await raed.post('/api/review')).json.stale, false);
  assert.equal(Number((await look()).review.id), Number(m) + 1);
  // The records of a thing changed under the list: it says so.
  await raed.patch('/api/records/listing/l05', { asking_aed: 1600000 });
  assert.equal((await look()).review.items[0].changed, true);
  await age(11);
  await db.query(`insert into review (day, mark, why, ended, at) select '2026-12-19', 'x', 'change', 'ok', now() - interval '3 hours' from generate_series(1, 12)`);
  assert.equal((await look()).due, false, 'twelve times a day is the most');
  await db.query(`delete from review where mark = 'x'`);
});

test('one line for each page, from the same reading, checked like the rest', async () => {
  await start(ON);
  await raed.post('/api/demo/reset', { confirm: 'reset' }); // the lines speak of the demo as it starts
  claude.seen.length = 0;
  claude.answer = () => list(HARBOUR);
  let s = await again();
  assert.equal(claude.seen.length, 1, 'no second reading for the pages');
  assert.deepEqual(s.review.pages.map((p) => p.page), ['hq', 'buyers', 'deals', 'listings', 'team', 'finance', 'licences']);
  assert.equal(s.review.pages[0].do.kind, 'open'); assert.equal(s.review.pages[3].do.kind, 'price'); assert.equal(s.review.pages[5].do.buyer, 'fatima');
  // A wrong number and a missing line go back once; then the line by rule stands there again.
  const put = (page, x) => ({ json: { things: [HARBOUR], pages: LINES.filter((l) => l.page !== 'team').map((l) => (l.page === page ? { ...l, ...x } : l)) } });
  claude.answer = () => put('deals', { line: 'Lucas G. is quiet for 9 days: call him.' });
  s = await again();
  const back = last(claude.seen.at(-1).body);
  assert.match(back, /Page deals: .*9 days/); assert.match(back, /Page team: its line is missing/);
  assert.deepEqual(s.review.pages.map((p) => p.page), ['hq', 'buyers', 'listings', 'finance', 'licences']);
  // It holds only while its record stands as it was read.
  await raed.patch('/api/records/listing/l04', { asking_aed: 2790000 });
  assert.ok(!(await raed.get('/api/review')).json.review.pages.some((p) => p.page === 'listings'));
  await raed.post('/api/touch', { buyer_id: 'mei', kind: 'call', title: 'She called us' });
  assert.ok(!(await raed.get('/api/review')).json.review.pages.some((p) => p.page === 'buyers'));
  // Skipped, and taken back.
  const f = s.review.pages.find((p) => p.page === 'finance'), act = async (how) => (await raed.post('/api/review/act', { review: s.review.id, key: f.key, how })).json.review.pages.some((p) => p.page === 'finance');
  assert.equal(await act('skipped'), false); assert.equal(await act('back'), true);
  // An action that does not hold is only a way to the record.
  claude.answer = () => ({ json: { things: [HARBOUR], pages: LINES.map((l) => (l.page === 'licences' ? { ...l, action: { ...l.action, agent: 'Nobody' } } : l)) } });
  assert.deepEqual((await again()).review.pages.find((p) => p.page === 'licences').do, { kind: 'open', to: 'listing:l05' });
});

test('when the AI fails, the last list stays and the page is told', async () => {
  const was = (await raed.get('/api/review')).json.review.id;
  claude.answer = () => ({ status: 529 });
  const s = await again();
  assert.match(s.trouble, /did not answer/); assert.equal(s.review.id, was); assert.equal(s.due, false);
  claude.answer = () => list(HARBOUR);
  assert.equal((await again()).trouble, null);
});

test('a reading that never ended does not lock the list', async () => {
  await db.query(`insert into review (day, mark, why) values ('2026-12-19', 'x', 'first')`);
  assert.equal((await raed.get('/api/review')).json.reading, true);
  await age(5);
  assert.equal((await raed.get('/api/review')).json.reading, false);
});

test('it is the CEO’s: an agent gets nothing', async () => {
  for (const r of [await sara.get('/api/review'), await sara.post('/api/review', { again: true }), await sara.post('/api/review/act', { review: 1, key: 'buyer:mei', how: 'done' })]) { assert.equal(r.status, 403); assert.ok(!/mei|harbour/i.test(r.text)); }
});

test('the spending limit stops it too, and a reset of the demo clears the list but not the cost', async () => {
  await start({ ...ON, AI_DAY_USD: '0.001' });
  const n = claude.seen.length, s = await again();
  assert.equal(s.on, false); assert.match(s.say, /limit/); assert.equal(claude.seen.length, n);
  await raed.post('/api/demo/reset', { confirm: 'reset' });
  assert.equal((await db.query('select count(*)::int n from review')).rows[0].n, 0);
  assert.ok((await db.query('select count(*)::int n from ai_use')).rows[0].n > 5);
});
