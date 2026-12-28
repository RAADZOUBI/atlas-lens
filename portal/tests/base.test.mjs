// Tests for the portal's base: one login, one database, one menu.
// They run the built server against a throwaway local database and talk to it like a browser.
//
//   npm run build && npm test
//
// TEST_ADMIN_DATABASE_URL names a local PostgreSQL the tests may create and drop "atlas_test" in
// (default: postgres://postgres@127.0.0.1:5433/postgres). Never point it at a real database.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));
const ADMIN = process.env.TEST_ADMIN_DATABASE_URL || 'postgres://postgres@127.0.0.1:5433/postgres';
const DB_NAME = 'atlas_test';
const DB_URL = ADMIN.replace(/\/[^/]*$/, '/' + DB_NAME);
const PORT = 5600 + Math.floor(Math.random() * 300);
const BASE = `http://127.0.0.1:${PORT}`;
const TOKEN = 'pk.test-only-map-token';
// Every demo login starts with the starting PIN; a test that changes one changes it here too.
const START = JSON.parse(fs.readFileSync(path.join(here, '..', 'server', 'seed', 'story.json'), 'utf8')).start_pin;
const PIN = { raed: START, sara: START, omar: START };

assert.ok(/127\.0\.0\.1|localhost/.test(ADMIN), 'the tests only run against a local database');

const MIGRATIONS = fs.readdirSync(path.join(here, '..', 'server', 'migrations')).filter((f) => f.endsWith('.sql')).sort();

let server;
let log = '';
let dbc;

async function startServer() {
  log = '';
  server = spawn(process.execPath, [path.join(here, '..', 'dist', 'server', 'index.js')], {
    env: { ...process.env, PORT: String(PORT), DATABASE_URL: DB_URL, MAPBOX_TOKEN: TOKEN, NODE_ENV: 'test' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.on('data', (d) => (log += d));
  server.stderr.on('data', (d) => (log += d));
  for (let i = 0; i < 100; i++) {
    await new Promise((r) => setTimeout(r, 100));
    if (log.includes('[portal] ready')) return;
    if (log.includes('could not start')) break;
  }
  throw new Error('the server did not start:\n' + log);
}

async function stopServer() {
  if (!server) return;
  const done = new Promise((r) => server.once('exit', r));
  server.kill('SIGTERM');
  await done;
  server = null;
}

// A tiny browser: keeps its cookie, sends the portal's header on changes.
function browser() {
  let cookie = '';
  const call = async (method, url, body, extra = {}) => {
    const headers = { ...extra };
    if (cookie) headers.cookie = cookie;
    if (method !== 'GET') {
      headers['content-type'] = 'application/json';
      if (!('x-atlas' in extra)) headers['x-atlas'] = '1';
    }
    if (headers['x-atlas'] === null) delete headers['x-atlas'];
    const res = await fetch(BASE + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0];
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* not JSON */
    }
    return { status: res.status, json, text, headers: res.headers, setCookie: set };
  };
  return {
    get: (url, extra) => call('GET', url, undefined, extra),
    post: (url, body = {}, extra) => call('POST', url, body, extra),
    patch: (url, body = {}, extra) => call('PATCH', url, body, extra),
    cookie: () => cookie,
    setCookie: (c) => (cookie = c),
    login: async (id, pin) => call('POST', '/api/auth/login', { id, pin }),
  };
}

before(async () => {
  const admin = new pg.Client({ connectionString: ADMIN });
  await admin.connect();
  await admin.query(`drop database if exists ${DB_NAME} with (force)`);
  await admin.query(`create database ${DB_NAME}`);
  await admin.end();
  await startServer();
  dbc = new pg.Client({ connectionString: DB_URL });
  await dbc.connect();
});

after(async () => {
  await dbc?.end();
  await stopServer();
});

test('the database starts with the demo agency in place, on the demo day', async () => {
  const n = (await dbc.query(`select (select count(*) from person)::int people, (select count(*) from buyer)::int buyers,
    (select count(*) from listing)::int listings, (select count(*) from deal)::int deals, (select count(*) from task)::int tasks,
    (select count(*) from meeting)::int meetings, (select count(*) from brand_kit)::int kits`)).rows[0];
  assert.deepEqual(n, { people: 7, buyers: 12, listings: 9, deals: 20, tasks: 7, meetings: 7, kits: 1 });
  const d = (await dbc.query(`select demo_day, resets from demo_state`)).rows[0];
  assert.equal(new Date(d.demo_day).toISOString(), '2026-12-19T07:43:00.000Z'); // Sat 19 Dec 2026, 11:43 in Dubai
  assert.equal(d.resets, 0);
  // Layla's viewing is on the demo day; her deal is on the listed home in The Cove II Building 10.
  const layla = (await dbc.query(`select d.next_due::text, d.listing_id, d.price_aed::int, l.name, l.asking_aed::int from deal d join listing l on l.id = d.listing_id where d.buyer_id = 'layla'`)).rows[0];
  assert.deepEqual(layla, { next_due: '2026-12-19', listing_id: 'l08', price_aed: 3280000, name: 'The Cove II Building 10', asking_aed: 3280000 });
  // One price for her home everywhere (Raed, 25 Dec 2026); 1,312 ft² and AED 3.28M.
  assert.equal((await dbc.query(`select sum(price_aed)::int n from deal where stage <> 'closed'`)).rows[0].n, 30570000);
  assert.equal((await dbc.query(`select count(*)::int n from deal where stage <> 'closed'`)).rows[0].n, 19);
});

test('signed out: nothing but the sign-in is given out', async () => {
  const b = browser();
  assert.equal((await b.get('/healthz')).text, 'ok');
  assert.equal((await b.get('/api/portal')).status, 401);
  assert.equal((await b.get('/api/records')).status, 401);
  assert.equal((await b.get('/api/status')).status, 401);
  assert.equal((await b.get('/data/desk/demo-agency.json')).status, 401);
  assert.equal((await b.get('/data/engine/engine-manifest.json')).status, 401);
  assert.equal((await b.get('/lens-app/data/engine/engine-today.json')).status, 401);
  const lens = await b.get('/lens-app/', { accept: 'text/html' });
  assert.equal(lens.status, 302);
  assert.equal(lens.headers.get('location'), '/login');
  assert.ok(!lens.text.includes(TOKEN));
  const page = await b.get('/desk');
  assert.equal(page.status, 200);
  assert.match(page.text, /<div id="root">/);
  assert.ok(!page.text.includes(TOKEN));
  assert.match(page.headers.get('x-robots-tag') || '', /noindex/); // not for search engines
  assert.match(page.headers.get('content-security-policy') || '', /frame-ancestors 'self'/);
  assert.equal(page.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal((await b.get('/p/some-buyers-page')).status, 404);
});

test('every login starts with the starting PIN, kept only scrambled', async () => {
  const r = (await browser().get('/api/signin')).json; // what the sign-in page shows: names, nothing more
  assert.deepEqual(r.people.map((p) => p.id), ['raed', 'omar', 'sara', 'dev', 'lina', 'james', 'noor']);
  assert.deepEqual(Object.keys(r.people[0]).sort(), ['id', 'name', 'role', 'title']);
  assert.match(START, /^[0-9]{4}$/);
  const rows = (await dbc.query('select password_hash, password_set_at from person')).rows;
  assert.equal(rows.length, 7);
  assert.ok(rows.every((x) => x.password_hash.startsWith('scrypt$') && x.password_set_at === null));
  assert.equal(new Set(rows.map((x) => x.password_hash)).size, 7); // the same PIN never looks the same
  for (const p of r.people) assert.equal((await browser().login(p.id, START)).status, 200, p.id);
  assert.equal((await browser().get('/api/setup')).status, 401); // the old set-up address is gone
  await dbc.query(`delete from event where kind = 'signed_in'`);
});

test('signing in: only the right name and PIN, and a session the page cannot read', async () => {
  const b = browser();
  const wrong = await b.login('raed', '9999');
  assert.equal(wrong.status, 401);
  const nobody = await b.login('nobody', '9999');
  assert.equal(nobody.status, 401);
  assert.equal(nobody.json.message, wrong.json.message); // the same answer, so a name can't be probed
  assert.equal((await b.login('dev', '')).status, 401);
  assert.equal((await b.login('dev', START + '0')).status, 401);

  const ok = await b.login('  Raed ', PIN.raed);
  assert.equal(ok.status, 200);
  assert.equal(ok.json.me.role, 'ceo');
  assert.match(ok.setCookie, /HttpOnly/);
  assert.match(ok.setCookie, /SameSite=Lax/);
  assert.equal((await dbc.query(`select count(*)::int n from event where kind = 'signed_in' and actor_id = 'raed'`)).rows[0].n, 1);

  // A cookie that was changed by hand is worth nothing.
  const [v, body, sig] = b.cookie().split('=')[1].split('.');
  const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, 'base64url').toString()), u: 'omar' })).toString('base64url');
  const c = browser();
  c.setCookie(`atlas_s=${v}.${forged}.${sig}`);
  assert.equal((await c.get('/api/portal')).status, 401);
  assert.equal((await c.get('/data/engine/engine-manifest.json')).status, 401);

  await b.post('/api/auth/logout');
  assert.equal((await b.get('/api/portal')).status, 401);
});

test('the CEO sees the whole agency', async () => {
  const b = browser();
  await b.login('raed', PIN.raed);
  const p = (await b.get('/api/portal')).json;
  assert.equal(p.me.desk, true);
  assert.deepEqual(
    { people: p.agency.people, open_deals: p.agency.open_deals, deals: p.agency.deals, listings: p.agency.listings, buyers: p.agency.buyers },
    { people: 6, open_deals: 19, deals: 20, listings: 9, buyers: 12 },
  );
  assert.equal(p.agency.name, 'Demo Agency');
  assert.equal(p.engine.ok, true);
  assert.equal(p.engine.engine, '2.0.0-beta.2');
  assert.equal(p.engine.data_as_of, '2026-11-30');
  const rec = (await b.get('/api/records')).json;
  assert.equal(rec.buyers.length, 12);
  assert.equal(rec.deals.length, 20);
  assert.equal(rec.listings.length, 9);
  assert.equal(rec.buyers.find((x) => x.id === 'khalid').name, 'Khalid A.');
  const people = (await b.get('/api/people')).json.people;
  assert.equal(people.length, 7);
  assert.ok(people.every((x) => x.pin_changed_at === null)); // all still on the starting PIN
  assert.ok(!JSON.stringify(people).includes('scrypt'));

  const s = (await b.get('/api/status')).json;
  assert.equal(s.database.ok, true);
  assert.equal(s.engine.ok, true);
  assert.equal(s.engine.files.length, 15);
  assert.deepEqual(s.secrets, { mapbox_token: true, session_secret_from_host: false });
  assert.ok(!JSON.stringify(s).includes(TOKEN)); // never a value
});

test('an agent sees only their own buyers and deals; the server checks, not the screen', async () => {
  const b = browser();
  await b.login('sara', PIN.sara);
  const p = (await b.get('/api/portal')).json;
  assert.equal(p.me.role, 'agent');
  assert.equal(p.me.desk, false);
  assert.equal(p.agency.people, undefined); // the agency's totals are the CEO's
  const rec = (await b.get('/api/records')).json;
  assert.deepEqual(rec.buyers.map((x) => x.id), ['layla']);
  assert.ok(!/Khalid A\.|Priya N\.|Mei L\./.test(JSON.stringify({ ...rec, people: [] }))); // no other agent's buyer anywhere in it
  assert.equal((await b.patch('/api/records/buyer/khalid', { name: 'Mine' })).status, 403);
  assert.equal((await b.get('/api/studio/fits/khalid')).status, 404);
  assert.deepEqual((await b.get('/api/buyers/khalid/pieces')).json, (await b.get('/api/buyers/no-such-buyer/pieces')).json); // someone else's = does not exist
  const deals = rec.deals;
  assert.deepEqual(deals.map((d) => d.id).sort(), ['d04', 'd09', 'd15', 'd20']);
  assert.ok(deals.every((d) => d.agent_id === 'sara'));
  assert.equal(rec.listings.length, 9); // listings are for everyone
  const people = (await b.get('/api/people')).json.people;
  assert.equal(people.length, 7);
  assert.ok(people.every((x) => !('pin_changed_at' in x)));
  // What is the CEO's stays the CEO's.
  assert.equal((await b.get('/api/status')).status, 403);
  assert.equal((await b.post('/api/demo/reset', { confirm: 'reset' })).status, 403);
  assert.equal((await b.post('/api/people/omar/pin', { pin: '1234' })).status, 403);
  assert.equal((await b.post('/api/people/raed/signout')).status, 403);
  assert.equal((await dbc.query(`select count(*)::int n from event where kind = 'demo_reset'`)).rows[0].n, 0);
});

test('the Lens and the engine’s files come from the server, only when signed in', async () => {
  const b = browser();
  await b.login('omar', PIN.omar);
  const lens = await b.get('/lens-app/', { accept: 'text/html' });
  assert.equal(lens.status, 200);
  assert.match(lens.headers.get('content-type'), /text\/html/);
  assert.equal(lens.headers.get('cache-control'), 'no-store');
  assert.ok(lens.text.length > 1_000_000); // the Lens's own page, whole
  assert.ok(!lens.text.includes('%%MAPBOX_TOKEN%%')); // the token is put in by the server…
  assert.ok(lens.text.includes(TOKEN));
  assert.equal((await b.get('/lens-app', { accept: 'text/html' })).headers.get('location'), '/lens-app/');

  // …and the page's data files are served from this site, so it never has to fall back to GitHub.
  for (const f of ['engine/engine-manifest.json', 'engine/creek-island-map.geojson', 'engine/engine-parts.json']) {
    const r = await b.get('/lens-app/data/' + f);
    assert.equal(r.status, 200, f);
    assert.ok(!/text\/html/.test(r.headers.get('content-type')), f);
  }
  const csv = await b.get('/lens-app/data/engine/forward-scores-dubai.csv');
  assert.equal(csv.status, 200);
  assert.equal((await b.get('/data/desk/people/sara.jpg')).status, 200);
  // A file that is not there is "not found" in plain text: the Lens reads an HTML answer as "not on this site".
  const missing = await b.get('/lens-app/data/engine/no-such-file.json');
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get('content-type'), /text\/plain/);
  assert.equal((await b.get('/lens-app/data/../server/seed/story.json')).status, 404);
  assert.equal((await b.get('/data/.gitignore')).status, 404);
});

test('the agency’s own file is the CEO’s: an agent cannot read other buyers there', async () => {
  const agent = browser();
  await agent.login('omar', PIN.omar);
  for (const u of [
    '/data/desk/demo-agency.json',
    '/lens-app/data/desk/demo-agency.json',
    '/data/desk/%64emo-agency.json',
    '/data/%64esk/demo-agency.json',
    '/data//desk/demo-agency.json',
    '/data/engine/%2e%2e/desk/demo-agency.json',
    '/data/desk/people/%2e%2e/demo-agency.json',
    '/data/engine/..%2fdesk/demo-agency.json',
    '/data/desk/people/..%2fdemo-agency.json',
    '/data/engine/..%5cdesk%5cdemo-agency.json',
  ]) {
    const r = await agent.get(u);
    assert.equal(r.status, 404, u);
    assert.ok(!r.text.includes('Layla'), u);
  }
  assert.equal((await agent.get('/data/desk/people/sara.jpg')).status, 200); // photos are for everyone
  assert.equal((await agent.get('/lens-app/?desk=hq&lens=home')).headers.get('location'), '/lens-app/?lens=home');
  assert.equal((await agent.get('/lens-app/?lens=home')).status, 200);
  const ceo = browser();
  await ceo.login('raed', PIN.raed);
  assert.equal((await ceo.get('/data/desk/demo-agency.json')).status, 200);
});

test('a change must come from the portal’s own pages', async () => {
  const b = browser();
  await b.login('raed', PIN.raed);
  assert.equal((await b.post('/api/demo/reset', { confirm: 'reset' }, { 'x-atlas': null })).status, 403);
  assert.equal((await b.post('/api/demo/reset', { confirm: 'reset' }, { origin: 'https://elsewhere.example' })).status, 403);
  assert.equal((await dbc.query(`select resets from demo_state`)).rows[0].resets, 0);
});

test('PINs: the CEO sets one for an agent; the old sessions stop at once', async () => {
  const ceo = browser();
  await ceo.login('raed', PIN.raed);
  const sara = browser();
  await sara.login('sara', PIN.sara);
  assert.equal((await sara.get('/api/portal')).status, 200);

  for (const bad of ['123', '12345', 'abcd', '', null, 1234, '١٢٣٤']) assert.equal((await ceo.post('/api/people/sara/pin', { pin: bad })).status, 400, String(bad));
  assert.equal((await ceo.post('/api/people/nobody/pin', { pin: '7319' })).status, 404);
  assert.equal((await ceo.post('/api/people/sara/pin', { pin: '7319' })).status, 200);
  assert.equal((await sara.get('/api/portal')).status, 401); // signed out everywhere
  assert.equal((await sara.login('sara', PIN.sara)).status, 401); // the old one is gone
  assert.equal((await sara.login('sara', '7319')).status, 200);

  // Her own change needs her current PIN, and keeps this device signed in.
  assert.equal((await sara.post('/api/me/pin', { current: '1111', pin: '8264' })).status, 403);
  assert.equal((await sara.post('/api/me/pin', { current: '7319', pin: '8264' })).status, 200);
  PIN.sara = '8264';
  assert.equal((await sara.get('/api/portal')).status, 200);
  assert.equal((await ceo.get('/api/people')).json.people.filter((x) => x.pin_changed_at).length, 1);

  // The CEO signs an agent out everywhere.
  const omar = browser();
  await omar.login('omar', PIN.omar);
  assert.equal((await ceo.post('/api/people/omar/signout')).status, 200);
  assert.equal((await omar.get('/api/portal')).status, 401);
  assert.equal((await omar.login('omar', PIN.omar)).status, 200);
  assert.equal((await ceo.get('/api/portal')).status, 200);
});

test('“Reset the demo” brings the start back and keeps the logins', async () => {
  const ceo = browser();
  await ceo.login('raed', PIN.raed);
  // Things happen after the demo day…
  await dbc.query(`update listing set asking_aed = 2700000 where id = 'l01'`);
  await dbc.query(`update buyer set news_ok = false, news_ok_on = current_date where id = 'layla'`);
  await dbc.query(`insert into piece (kind, audience, title, buyer_id, owner_id) values ('proposal', 'buyer', 'A test piece', 'layla', 'sara')`);
  assert.equal((await ceo.post('/api/demo/reset', {})).status, 400); // it asks you to mean it
  assert.equal((await dbc.query(`select asking_aed::int a from listing where id = 'l01'`)).rows[0].a, 2700000);

  const r = await ceo.post('/api/demo/reset', { confirm: 'reset' });
  assert.equal(r.status, 200);
  assert.equal(r.json.demo.resets, 1);
  assert.equal((await dbc.query(`select asking_aed::int a from listing where id = 'l01'`)).rows[0].a, 2750000);
  assert.equal((await dbc.query(`select news_ok from buyer where id = 'layla'`)).rows[0].news_ok, true);
  assert.equal((await dbc.query(`select count(*)::int n from piece where not demo`)).rows[0].n, 0);
  assert.equal((await dbc.query(`select count(*)::int n from piece where demo`)).rows[0].n, 7); // the Studio's first pieces are made again
  const n = (await dbc.query(`select (select count(*) from buyer)::int buyers, (select count(*) from listing)::int listings, (select count(*) from deal)::int deals`)).rows[0];
  assert.deepEqual(n, { buyers: 12, listings: 9, deals: 20 });
  assert.equal((await dbc.query(`select count(*)::int n from event where kind = 'demo_reset' and actor_id = 'raed'`)).rows[0].n, 1);
  // The logins are kept: the same session and the same PINs still work, the changed one too.
  assert.equal((await ceo.get('/api/portal')).status, 200);
  assert.equal((await browser().login('sara', PIN.sara)).status, 200);
});

test('what is saved is still there after the server restarts', async () => {
  const before = browser();
  await before.login('raed', PIN.raed);
  const cookie = before.cookie();
  await stopServer();
  await startServer();
  assert.ok(!log.includes('the demo agency was put in place')); // an existing database is left as it is
  assert.ok(!log.includes('database changes applied'));
  const b = browser();
  assert.equal((await b.login('sara', PIN.sara)).status, 200);
  assert.deepEqual((await b.get('/api/records')).json.buyers.map((x) => x.id), ['layla']);
  assert.equal((await dbc.query(`select resets from demo_state`)).rows[0].resets, 1);
  // A session from before the restart is still good: the secret that signs it is kept.
  const again = browser();
  again.setCookie(cookie);
  assert.equal((await again.get('/api/portal')).status, 200);
});

test('guessing a PIN is slowed down', async () => {
  const b = browser();
  let last;
  for (let i = 0; i < 7; i++) last = await b.login('james', '900' + i);
  assert.equal(last.status, 429);
  assert.match(last.json.message, /Too many tries/);
  // Another person is not locked out by it.
  assert.equal((await browser().login('raed', PIN.raed)).status, 200);
});

test('nothing secret is written to the log', async () => {
  assert.ok(!log.includes(TOKEN));
  assert.ok(!/\bpin\b.*\d{4}/i.test(log));
});

test('a request that cannot be read is refused, not crashed on', async () => {
  const res = await fetch(BASE + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json', 'x-atlas': '1' }, body: '{not json' });
  assert.equal(res.status, 400);
  assert.equal((await fetch(BASE + '/api/no-such-address')).status, 401); // signed out: nothing is told about what exists
  assert.equal((await fetch(BASE + '/healthz')).status, 200);
});

// Last on purpose: it starts again from a new, empty database.
test('the server starts on a database whose tables were made for it, still empty', async () => {
  // A host may copy the tables (not their rows) into a new database before the server first runs.
  await dbc.end();
  await stopServer();
  const admin = new pg.Client({ connectionString: ADMIN });
  await admin.connect();
  await admin.query(`drop database if exists ${DB_NAME} with (force)`);
  await admin.query(`create database ${DB_NAME}`);
  await admin.end();
  dbc = new pg.Client({ connectionString: DB_URL });
  await dbc.connect();
  for (const f of MIGRATIONS) await dbc.query(fs.readFileSync(path.join(here, '..', 'server', 'migrations', f), 'utf8'));
  await startServer();
  assert.equal((await dbc.query('select count(*)::int n from buyer')).rows[0].n, 12);
  assert.equal((await dbc.query('select count(*)::int n from schema_migration')).rows[0].n, MIGRATIONS.length);
  assert.equal((await browser().login('raed', START)).status, 200);
});

test('a database from before the PIN: old passwords and sessions end, the starting PIN works', async () => {
  // Put the database back to how the first version left it, with one password set.
  const old = browser();
  await old.login('raed', START);
  assert.equal((await old.get('/api/portal')).status, 200);
  await stopServer();
  await dbc.query(`delete from schema_migration where name = '002_pin.sql'`);
  await dbc.query(`update person set password_hash = null`);
  await dbc.query(`update person set password_hash = 'scrypt$32768$8$1$AAAA$AAAA', password_set_at = now() where id = 'raed'`);
  await dbc.query(`update listing set asking_aed = 2700000 where id = 'l01'`); // something saved by a person
  await startServer();
  assert.match(log, /002_pin\.sql/);
  assert.equal((await old.get('/api/portal')).status, 401);
  assert.equal((await browser().login('raed', START)).status, 200);
  assert.equal((await browser().login('noor', START)).status, 200);
  assert.equal((await dbc.query(`select asking_aed::int a from listing where id = 'l01'`)).rows[0].a, 2700000); // untouched
});
