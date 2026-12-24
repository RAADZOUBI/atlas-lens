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
const SETUP_KEY = 'test-only-setup-key';
const TOKEN = 'pk.test-only-map-token';
// Test-only passwords, made up here and used nowhere else.
const PW = { raed: 'test-raed-0001', sara: 'test-sara-0002', omar: 'test-omar-0003' };

assert.ok(/127\.0\.0\.1|localhost/.test(ADMIN), 'the tests only run against a local database');

let server;
let log = '';
let dbc;

async function startServer() {
  log = '';
  server = spawn(process.execPath, [path.join(here, '..', 'dist', 'server', 'index.js')], {
    env: { ...process.env, PORT: String(PORT), DATABASE_URL: DB_URL, SETUP_KEY, MAPBOX_TOKEN: TOKEN, NODE_ENV: 'test' },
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
    cookie: () => cookie,
    setCookie: (c) => (cookie = c),
    login: async (id, password) => call('POST', '/api/auth/login', { id, password }),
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
  assert.deepEqual(n, { people: 7, buyers: 8, listings: 8, deals: 20, tasks: 7, meetings: 7, kits: 1 });
  const d = (await dbc.query(`select demo_day, resets from demo_state`)).rows[0];
  assert.equal(new Date(d.demo_day).toISOString(), '2026-12-19T07:43:00.000Z'); // Sat 19 Dec 2026, 11:43 in Dubai
  assert.equal(d.resets, 0);
  // Layla's viewing is on the demo day; her deal is on the listed home in The Cove II Building 10.
  const layla = (await dbc.query(`select d.next_due::text, d.listing_id, l.name, l.asking_aed::int from deal d join listing l on l.id = d.listing_id where d.buyer_id = 'layla'`)).rows[0];
  assert.deepEqual(layla, { next_due: '2026-12-19', listing_id: 'l08', name: 'The Cove II Building 10', asking_aed: 2950000 });
  assert.equal((await dbc.query(`select count(*)::int n from deal where stage <> 'closed'`)).rows[0].n, 19);
  // No password exists before the owner sets them.
  assert.equal((await dbc.query(`select count(*)::int n from person where password_hash is not null`)).rows[0].n, 0);
});

test('signed out: nothing but the sign-in is given out', async () => {
  const b = browser();
  assert.equal((await b.get('/healthz')).text, 'ok');
  assert.equal((await b.get('/api/portal')).status, 401);
  assert.equal((await b.get('/api/buyers')).status, 401);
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
  assert.ok(!page.text.includes(TOKEN) && !page.text.includes(SETUP_KEY));
  assert.match(page.headers.get('content-security-policy') || '', /frame-ancestors 'self'/);
  assert.equal(page.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal((await b.get('/p/some-buyers-page')).status, 404);
});

test('the first set-up needs the key, sets the passwords once, then closes', async () => {
  const b = browser();
  const open = await b.get('/api/setup');
  assert.equal(open.json.open, true);
  assert.equal(open.json.key_set, true);
  assert.equal(open.json.people.length, 7);
  assert.ok(!JSON.stringify(open.json).includes('password_hash'));

  assert.equal((await b.post('/api/setup', { key: SETUP_KEY, passwords: PW }, { 'x-atlas': null })).status, 403); // not from the portal
  assert.equal((await b.post('/api/setup', { key: 'a guess', passwords: PW })).status, 403);
  const short = await b.post('/api/setup', { key: SETUP_KEY, passwords: { raed: 'short' } });
  assert.equal(short.status, 400);
  const noCeo = await b.post('/api/setup', { key: SETUP_KEY, passwords: { sara: PW.sara } });
  assert.equal(noCeo.status, 400);
  assert.equal((await dbc.query(`select count(*)::int n from person where password_hash is not null`)).rows[0].n, 0);

  const ok = await b.post('/api/setup', { key: SETUP_KEY, passwords: PW });
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.json.set.sort(), ['omar', 'raed', 'sara']);
  const hashes = (await dbc.query(`select id, password_hash from person where password_hash is not null order by id`)).rows;
  assert.equal(hashes.length, 3);
  for (const h of hashes) {
    assert.match(h.password_hash, /^scrypt\$/);
    assert.ok(!h.password_hash.includes(PW[h.id])); // stored scrambled, never as typed
  }
  assert.equal((await b.get('/api/setup')).json.open, false);
  assert.equal((await b.post('/api/setup', { key: SETUP_KEY, passwords: { raed: 'another-password' } })).status, 403);
});

test('signing in: only the right name and password, and a session the page cannot read', async () => {
  const b = browser();
  const wrong = await b.login('raed', 'not-the-password');
  assert.equal(wrong.status, 401);
  const nobody = await b.login('nobody', 'not-the-password');
  assert.equal(nobody.status, 401);
  assert.equal(nobody.json.message, wrong.json.message); // the same answer, so a name can't be probed
  assert.equal((await b.login('dev', '')).status, 401); // an agent with no password yet
  assert.equal((await b.login('dev', 'anything-at-all')).status, 401);

  const ok = await b.login('  Raed ', PW.raed);
  assert.equal(ok.status, 200);
  assert.equal(ok.json.me.role, 'ceo');
  assert.match(ok.setCookie, /HttpOnly/);
  assert.match(ok.setCookie, /SameSite=Lax/);
  assert.ok(!ok.setCookie.includes(PW.raed));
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
  await b.login('raed', PW.raed);
  const p = (await b.get('/api/portal')).json;
  assert.equal(p.me.desk, true);
  assert.deepEqual(
    { people: p.agency.people, open_deals: p.agency.open_deals, deals: p.agency.deals, listings: p.agency.listings, buyers: p.agency.buyers },
    { people: 6, open_deals: 19, deals: 20, listings: 8, buyers: 8 },
  );
  assert.equal(p.agency.name, 'Demo Agency');
  assert.equal(p.engine.ok, true);
  assert.equal(p.engine.engine, '2.0.0-beta.2');
  assert.equal(p.engine.data_as_of, '2026-11-30');
  assert.equal((await b.get('/api/buyers')).json.buyers.length, 8);
  assert.equal((await b.get('/api/deals')).json.deals.length, 20);
  assert.equal((await b.get('/api/listings')).json.listings.length, 8);
  assert.equal((await b.get('/api/buyers/khalid')).json.buyer.name, 'Khalid A.');
  const people = (await b.get('/api/people')).json.people;
  assert.equal(people.length, 7);
  assert.equal(people.filter((x) => x.has_password).length, 3);
  assert.ok(!JSON.stringify(people).includes('scrypt'));

  const s = (await b.get('/api/status')).json;
  assert.equal(s.database.ok, true);
  assert.equal(s.engine.ok, true);
  assert.equal(s.engine.files.length, 13);
  assert.deepEqual(s.secrets, { mapbox_token: true, setup_key: true, session_secret_from_host: false });
  assert.ok(!JSON.stringify(s).includes(TOKEN) && !JSON.stringify(s).includes(SETUP_KEY)); // never a value
});

test('an agent sees only their own buyers and deals; the server checks, not the screen', async () => {
  const b = browser();
  await b.login('sara', PW.sara);
  const p = (await b.get('/api/portal')).json;
  assert.equal(p.me.role, 'agent');
  assert.equal(p.me.desk, false);
  assert.equal(p.agency.people, undefined); // the agency's totals are the CEO's
  const buyers = (await b.get('/api/buyers')).json.buyers;
  assert.deepEqual(buyers.map((x) => x.id), ['layla']);
  assert.equal((await b.get('/api/buyers/layla')).status, 200);
  const other = await b.get('/api/buyers/khalid'); // Lina's buyer
  assert.equal(other.status, 404);
  assert.deepEqual(other.json, (await b.get('/api/buyers/no-such-buyer')).json); // someone else's = does not exist
  const deals = (await b.get('/api/deals')).json.deals;
  assert.deepEqual(deals.map((d) => d.id).sort(), ['d04', 'd09', 'd15', 'd20']);
  assert.ok(deals.every((d) => d.agent_id === 'sara'));
  assert.equal((await b.get('/api/listings')).json.listings.length, 8); // listings are for everyone
  const people = (await b.get('/api/people')).json.people;
  assert.equal(people.length, 7);
  assert.ok(people.every((x) => !('has_password' in x)));
  // What is the CEO's stays the CEO's.
  assert.equal((await b.get('/api/status')).status, 403);
  assert.equal((await b.post('/api/demo/reset', { confirm: 'reset' })).status, 403);
  assert.equal((await b.post('/api/people/omar/password', { password: 'another-password' })).status, 403);
  assert.equal((await b.post('/api/people/raed/signout')).status, 403);
  assert.equal((await dbc.query(`select count(*)::int n from event where kind = 'demo_reset'`)).rows[0].n, 0);
});

test('the Lens and the engine’s files come from the server, only when signed in', async () => {
  const b = browser();
  await b.login('omar', PW.omar);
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
  await agent.login('omar', PW.omar);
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
  await ceo.login('raed', PW.raed);
  assert.equal((await ceo.get('/data/desk/demo-agency.json')).status, 200);
});

test('a change must come from the portal’s own pages', async () => {
  const b = browser();
  await b.login('raed', PW.raed);
  assert.equal((await b.post('/api/demo/reset', { confirm: 'reset' }, { 'x-atlas': null })).status, 403);
  assert.equal((await b.post('/api/demo/reset', { confirm: 'reset' }, { origin: 'https://elsewhere.example' })).status, 403);
  assert.equal((await dbc.query(`select resets from demo_state`)).rows[0].resets, 0);
});

test('passwords: the CEO sets one for an agent; the old sessions stop at once', async () => {
  const ceo = browser();
  await ceo.login('raed', PW.raed);
  const sara = browser();
  await sara.login('sara', PW.sara);
  assert.equal((await sara.get('/api/portal')).status, 200);

  assert.equal((await ceo.post('/api/people/sara/password', { password: 'short' })).status, 400);
  assert.equal((await ceo.post('/api/people/nobody/password', { password: 'long-enough-one' })).status, 404);
  assert.equal((await ceo.post('/api/people/sara/password', { password: 'test-sara-new-0004' })).status, 200);
  assert.equal((await sara.get('/api/portal')).status, 401); // signed out everywhere
  assert.equal((await sara.login('sara', PW.sara)).status, 401); // the old one is gone
  assert.equal((await sara.login('sara', 'test-sara-new-0004')).status, 200);
  PW.sara = 'test-sara-new-0004';

  // Her own change needs her current password, and keeps this device signed in.
  assert.equal((await sara.post('/api/me/password', { current: 'wrong-current', password: 'test-sara-own-0005' })).status, 403);
  assert.equal((await sara.post('/api/me/password', { current: PW.sara, password: 'test-sara-own-0005' })).status, 200);
  PW.sara = 'test-sara-own-0005';
  assert.equal((await sara.get('/api/portal')).status, 200);

  // The CEO signs an agent out everywhere.
  const omar = browser();
  await omar.login('omar', PW.omar);
  assert.equal((await ceo.post('/api/people/omar/signout')).status, 200);
  assert.equal((await omar.get('/api/portal')).status, 401);
  assert.equal((await omar.login('omar', PW.omar)).status, 200);
  assert.equal((await ceo.get('/api/portal')).status, 200);
});

test('“Reset the demo” brings the start back and keeps the logins', async () => {
  const ceo = browser();
  await ceo.login('raed', PW.raed);
  // Things happen after the demo day…
  await dbc.query(`update listing set asking_aed = 2700000 where id = 'l01'`);
  await dbc.query(`update buyer set news_ok = true, news_ok_on = current_date where id = 'layla'`);
  await dbc.query(`insert into piece (kind, audience, title, buyer_id, owner_id) values ('proposal', 'buyer', 'A test piece', 'layla', 'sara')`);
  assert.equal((await ceo.post('/api/demo/reset', {})).status, 400); // it asks you to mean it
  assert.equal((await dbc.query(`select asking_aed::int a from listing where id = 'l01'`)).rows[0].a, 2700000);

  const r = await ceo.post('/api/demo/reset', { confirm: 'reset' });
  assert.equal(r.status, 200);
  assert.equal(r.json.demo.resets, 1);
  assert.equal((await dbc.query(`select asking_aed::int a from listing where id = 'l01'`)).rows[0].a, 2750000);
  assert.equal((await dbc.query(`select news_ok from buyer where id = 'layla'`)).rows[0].news_ok, null);
  assert.equal((await dbc.query(`select count(*)::int n from piece`)).rows[0].n, 0);
  const n = (await dbc.query(`select (select count(*) from buyer)::int buyers, (select count(*) from listing)::int listings, (select count(*) from deal)::int deals`)).rows[0];
  assert.deepEqual(n, { buyers: 8, listings: 8, deals: 20 });
  assert.equal((await dbc.query(`select count(*)::int n from event where kind = 'demo_reset' and actor_id = 'raed'`)).rows[0].n, 1);
  // The logins are kept: the same session and the same passwords still work.
  assert.equal((await ceo.get('/api/portal')).status, 200);
  assert.equal((await browser().login('sara', PW.sara)).status, 200);
});

test('what is saved is still there after the server restarts', async () => {
  const before = browser();
  await before.login('raed', PW.raed);
  const cookie = before.cookie();
  await stopServer();
  await startServer();
  assert.ok(!log.includes('the demo agency was put in place')); // an existing database is left as it is
  assert.ok(!log.includes('database changes applied'));
  const b = browser();
  assert.equal((await b.login('sara', PW.sara)).status, 200);
  assert.deepEqual((await b.get('/api/buyers')).json.buyers.map((x) => x.id), ['layla']);
  assert.equal((await dbc.query(`select resets from demo_state`)).rows[0].resets, 1);
  // A session from before the restart is still good: the secret that signs it is kept.
  const again = browser();
  again.setCookie(cookie);
  assert.equal((await again.get('/api/portal')).status, 200);
});

test('guessing a password is slowed down', async () => {
  const b = browser();
  let last;
  for (let i = 0; i < 7; i++) last = await b.login('james', 'guess-number-' + i);
  assert.equal(last.status, 429);
  assert.match(last.json.message, /Too many tries/);
  // Another person is not locked out by it.
  assert.equal((await browser().login('raed', PW.raed)).status, 200);
});

test('nothing secret is written to the log', async () => {
  for (const s of [SETUP_KEY, TOKEN, ...Object.values(PW)]) assert.ok(!log.includes(s));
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
  await dbc.query(fs.readFileSync(path.join(here, '..', 'server', 'migrations', '001_base.sql'), 'utf8'));
  await startServer();
  assert.equal((await dbc.query('select count(*)::int n from buyer')).rows[0].n, 8);
  assert.equal((await dbc.query('select count(*)::int n from schema_migration')).rows[0].n, 1);
  assert.equal((await browser().get('/api/setup')).json.open, true);
});
