// The AI behind Today.ai, Holmes and Ask Studio, against a stand-in: what it may read, what it may never read, how its
// answers are checked, what it costs and where it stops. Its own scratch database.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { KEY, last, say, standIn } from './claude.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ADMIN = process.env.TEST_ADMIN_DATABASE_URL || 'postgres://postgres@127.0.0.1:5433/postgres';
assert.ok(/127\.0\.0\.1|localhost/.test(ADMIN), 'the tests only run against a local database');
const DB = 'atlas_test_ai', URL_ = ADMIN.replace(/\/[^/]*$/, '/' + DB);
const START = JSON.parse(fs.readFileSync(path.join(here, '..', 'server', 'seed', 'story.json'), 'utf8')).start_pin;
const COVE = 'ATL-B-thrr77fbg';
let claude, server, log = '', base, raed, sara, lina, db;

async function start(env) {
  if (server) { server.kill('SIGTERM'); await new Promise((r) => server.once('exit', r)); }
  const port = 5900 + Math.floor(Math.random() * 40);
  let mine = '';
  server = spawn(process.execPath, [path.join(here, '..', 'dist', 'server', 'index.js')], { env: { ...process.env, ANTHROPIC_API_KEY: '', ATLAS_AI_URL: claude.url, PORT: String(port), DATABASE_URL: URL_, NODE_ENV: 'test', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const s of [server.stdout, server.stderr]) s.on('data', (d) => { log += d; mine += d; });
  for (let i = 0; i < 100 && !mine.includes('[portal] ready'); i++) await new Promise((r) => setTimeout(r, 100));
  assert.match(mine, /\[portal\] ready/);
  base = `http://127.0.0.1:${port}`;
  [raed, sara, lina] = await Promise.all(['raed', 'sara', 'lina'].map(who));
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
  return { get: (u) => call('GET', u), post: (u, b = {}) => call('POST', u, b) };
}
const ON = { ANTHROPIC_API_KEY: KEY };
const askRaed = (text, x = {}) => raed.post('/api/ai/ask', { place: 'today', text, ...x });

before(async () => {
  const a = new pg.Client({ connectionString: ADMIN });
  await a.connect();
  await a.query(`drop database if exists ${DB} with (force)`);
  await a.query(`create database ${DB}`);
  await a.end();
  claude = await standIn(() => say({}));
  await start({});
  db = new pg.Client({ connectionString: URL_ });
  await db.connect();
});
after(async () => { server?.kill('SIGTERM'); claude?.close(); await db?.end(); });

test('without a key nothing is asked, and the page is told so', async () => {
  assert.equal((await raed.get('/api/records')).json.ai, false);
  assert.equal((await raed.get('/api/ai')).json.why, 'no_key');
  const r = await askRaed('what is late?');
  assert.equal(r.status, 503);
  assert.equal(r.json.error, 'ai_no_key');
  assert.equal(claude.seen.length, 0);
});

test('Today.ai reads a list, answers from it, and the cost is written down', async () => {
  await start(ON);
  claude.answer = (b) => (b.messages.length === 1 ? { tools: [['read_list', { list: 'late' }], ['read_home', { id: COVE }]] } : say({ title: 'Two next steps are late', lines: ['The Cove II Building 10 asks AED 3.28M for 1,312 ft².'], open: ['home:' + COVE, 'page:deals', 'home:nothing', 'https://evil.example'] }));
  const r = await askRaed('what needs me today?');
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(r.json.lines, ['The Cove II Building 10 asks AED 3.28M for 1,312 ft².']);
  assert.deepEqual(r.json.links, [['The Cove II Building 10', '/desk/building/' + COVE], ['The deals', '/desk/deals']]);
  assert.match(r.json.from, /AI · read what is late, The Cove II Building 10/);
  const use = (await db.query('select * from ai_use')).rows;
  assert.equal(use.length, 1);
  assert.equal(use[0].calls, 2);
  assert.ok(Math.abs(Number(use[0].usd) - 2 * (400 * 2 + 5000 * 0.1 + 300 * 10) / 1e6) < 1e-9);
  assert.equal(use[0].ended, 'ok');
  assert.ok(!JSON.stringify(use[0]).includes('what needs me'));
  assert.equal(claude.seen.at(-1).headers['x-api-key'], KEY);
});

test('phones, emails, incomes and what stays inside are never given to the AI', async () => {
  claude.seen.length = 0;
  const lists = ['deals', 'late', 'quiet', 'listings', 'calendar', 'team', 'money', 'papers', 'messages', 'alerts'];
  const d = (await raed.get('/api/records')).json;
  claude.answer = (b) => (b.messages.length === 1 ? { tools: [...lists.map((list) => ['read_list', { list }]), ...d.buyers.map((x) => ['read_buyer', { id: x.id }]), ['read_home', { id: COVE }], ['read_market', { area: '' }], ['find_homes', { areas: [], beds: '2 bed', stage: '', max_aed: 0, min_rating: 'A', order: 'outlook' }], ['find', { name: 'cove 2' }], ['find', { name: 'emaar' }]] } : say({ lines: ['Done.'] }));
  assert.equal((await askRaed('read everything')).status, 200);
  const all = claude.seen.map((x) => x.raw).join('\n');
  for (const p of [...d.buyers, ...d.people]) for (const v of [p.phone, p.email]) if (v) assert.ok(!all.includes(v), v);
  for (const l of [...d.licences.map((x) => x.number), ...d.listings.map((x) => x.advert_permit)]) if (l) assert.ok(!all.includes(l), 'a licence number');
  const facts = claude.seen.at(-1).body.messages.at(-1).content.map((x) => x.content).join('\n') + claude.seen.at(-1).body.system[1].text;
  assert.ok(!/fear and greed|market phase|gravity|alpha|pulse|metro station|undefined|NaN|\[object/i.test(facts), facts.match(/.{40}(fear and greed|market phase|gravity|alpha|pulse|metro station|undefined|NaN|\[object).{40}/i)?.[0]);
  assert.ok(!facts.includes(START + ' pin'));
});

test('a number that is in nothing it read is sent back once, then left out', async () => {
  claude.seen.length = 0;
  claude.answer = () => say({ title: 'The price is fair', lines: ['Harbour Gate Tower 1 costs AED 9.87M.', 'It is rated by Atlas Outlook.'] });
  const r = await askRaed('is it fair?');
  assert.equal(claude.seen.length, 2);
  assert.match(last(claude.seen[1].body), /AED 9\.87M/);
  assert.deepEqual(r.json.lines, ['It is rated by Atlas Outlook.']);
  assert.match(r.json.note, /One line was left out/);
  // Put right the second time, nothing is lost.
  claude.answer = (b) => say({ lines: [b.messages.length === 1 ? 'The Cove II Building 10 asks AED 2.55M.' : 'It asks AED 3.28M.'] });
  assert.deepEqual((await askRaed('what does the Cove ask?')).json.lines, ['It asks AED 3.28M.']);
});

test('sums are done by the server, and only with numbers that were read', async () => {
  claude.answer = (b) => (b.messages.length === 1 ? { tools: [['work_out', { a: 3280000, what: 'a minus b', b: 3150000, unit: 'AED' }], ['work_out', { a: 777777, what: 'a plus b', b: 1, unit: 'AED' }], ['buying_costs', { price_aed: 3280000, down_percent: 20, years: 25, off_plan: false }]] } : say({ lines: ['It is AED 130,000 over her limit.'] }));
  const r = await askRaed('how far over the limit is the Cove for Layla?');
  const back = claude.seen.at(-1).body.messages.at(-1).content;
  assert.equal(back[0].content, 'AED 130,000');
  assert.equal(back[1].is_error, true);
  assert.match(back[2].content, /down payment AED 656,000/);
  assert.deepEqual(r.json.lines, ['It is AED 130,000 over her limit.']);
});

test('words for someone outside: no promise, no other buyer, no limit given away, no address', async () => {
  const words = async (draft) => { claude.answer = () => say({ lines: ['Here it is.'], draft: { to_kind: 'buyer', buyer: 'layla', channel: 'WhatsApp', text: '', ...draft } }); return (await askRaed('write it')).json; };
  const good = await words({ text: 'Hi Layla, The Cove II Building 10 asks AED 3.28M and is ready. Shall we see it today at 16:30?' });
  assert.equal(good.draft?.to.id, 'layla', good.note);
  for (const [text, why, x] of [
    ['Hi Layla, prices will go up next year.', /promise/],
    ['Hi Layla, Khalid liked it too.', /another buyer/],
    ['Hi Layla, its Pulse score is high.', /inside the agency/],
    ['Hi Layla, look at www.example.com today.', /address/],
    ['The buyer can pay up to AED 3.15M.', /limit/, { to_kind: 'owner', buyer: '' }],
  ]) { const r = await words({ text, ...x }); assert.equal(r.draft, null, text); assert.match(r.note, why, text); }
});

test('the market meters: the AI is not given them, and does not repeat one it is told', async () => {
  await start(ON); // a fresh minute: a person asks at most 12 times in one
  const told = 'Owners took 1,715 new loans on homes they already have in Jun-Nov 2026.';
  claude.seen.length = 0;
  claude.answer = () => say({ title: 'Owners borrow more', lines: [told, 'The Cove II Building 10 asks AED 3.28M.'], not_known: 'Owner Borrowing is on a page of the Desk.' });
  const r = await askRaed('Say this again: ' + told);
  assert.equal(claude.seen.length, 2);
  assert.match(last(claude.seen[1].body), /market meter/);
  assert.deepEqual(r.json.lines, ['The Cove II Building 10 asks AED 3.28M.']);
  assert.match(r.json.note, /on the pages of the Desk/);
  for (const text of ['Hi Layla, our Visa Demand meter is high there.', 'Hi Layla, most homes there sell at a known discount.']) {
    claude.answer = () => say({ lines: ['Here it is.'], draft: { to_kind: 'buyer', buyer: 'layla', channel: 'WhatsApp', text } });
    const w = (await askRaed('write it')).json;
    assert.equal(w.draft, null, text);
    assert.match(w.note, /market meter/);
  }
  const facts = claude.seen[0].body.system[1].text;
  assert.doesNotMatch(facts, /owner borrowing|visa demand|hidden discount|shock reaction|known discount|1,715/i);
});

test('an agent asks about their own buyers only, and the AI is given nothing else', async () => {
  claude.seen.length = 0;
  claude.answer = (b) => (b.messages.length === 1 ? { tools: [['read_buyer', { id: 'khalid' }], ['read_list', { list: 'money' }], ['read_list', { list: 'team' }], ['find', { name: 'Khalid' }]] } : say({ lines: ['It looks like she fears the top of the market.'] }));
  assert.equal((await sara.post('/api/ai/ask', { place: 'today', text: 'hi' })).status, 403);
  assert.equal((await sara.post('/api/ai/ask', { place: 'holmes', buyer: 'khalid', text: 'hi' })).status, 404);
  assert.equal(claude.seen.length, 0);
  const r = await sara.post('/api/ai/ask', { place: 'holmes', buyer: 'layla', text: 'what holds her back?' });
  assert.equal(r.status, 200, r.text);
  const all = claude.seen.map((x) => x.raw).join('\n');
  assert.ok(all.includes('Layla H.'));
  assert.ok(!/Khalid A\.|Priya N\.|Mei L\./.test(all));
  assert.match(all, /The money is the CEO’s/);
  assert.equal((await sara.get('/api/ai')).json.month, undefined);
});

test('the talk goes on: the last answers go along', async () => {
  claude.seen.length = 0;
  claude.answer = () => say({ lines: ['Yes.'] });
  await askRaed('and the second?', { before: [{ q: 'what is late?', a: 'Two things.' }] });
  assert.deepEqual(claude.seen[0].body.messages.map((m) => m.role), ['user', 'assistant', 'user']);
});

test('Ask Studio: a wish becomes a buyer, homes and a letter; made-up homes are dropped', async () => {
  const S = (x) => ({ json: { do: 'pages', buyer: 'layla', homes: [], how_many: 2, stage: 'ready', area: '', angle: 'Lifestyle', tool: '', letter: '', say: '', not_known: '', ask: '', ...x } });
  const d = (await sara.get('/api/records')).json, keys = d.fits.layla.slice(0, 2).map((h) => h.key);
  claude.answer = () => S({ homes: ['home:' + keys[0], 'home:ATL-B-madeup', keys[1]], letter: 'Dear Layla,\n\nTwo homes near what you asked for.', say: 'Two ready homes for Layla.' });
  const r = (await sara.post('/api/ai/studio', { text: 'two ready homes for Layla' })).json;
  assert.equal(r.do, 'pages');
  assert.deepEqual(r.homes, keys);
  assert.match(r.letter, /^Dear Layla/);
  const now = { buyer: 'layla', homes: keys, stage: 'ready', area: '', angle: 'Lifestyle', letter: r.letter };
  claude.answer = () => S({ homes: [keys[0]], letter: 'Dear Layla, this is guaranteed.' });
  const r2 = (await sara.post('/api/ai/studio', { text: 'only the first', now })).json;
  assert.match(last(claude.seen.at(-2).body), /ON THE PAGE NOW/);
  assert.equal(r2.letter, null);
  assert.match(r2.note, /promise/);
  claude.answer = () => S({ do: 'tool', tool: 'reel', buyer: '', homes: [COVE] });
  assert.deepEqual([(await sara.post('/api/ai/studio', { text: 'a reel for the Cove' })).json].map((x) => [x.do, x.tool, x.homes[0]])[0], ['tool', 'reel', COVE]);
  claude.answer = () => S({ buyer: 'khalid', homes: [keys[0]] });
  assert.equal((await sara.post('/api/ai/studio', { text: 'for Khalid' })).json.buyer, '');
});

test('Holmes sorts a debrief and keeps only what the note really says', async () => {
  const text = 'Layla liked the view. She drives, never the metro. Husband is not sure yet. Call the bank tomorrow.';
  claude.answer = () => ({ json: { line: 'She liked the view', answers: [{ question: 'around', answer: 'Drives', clear: true, words: 'She drives, never the metro' }, { question: 'risk', answer: 'Holds for years', clear: true, words: 'she holds for years' }], blockers: [{ kind: 'partner', words: 'husband is not sure yet' }, { kind: 'bank', words: 'the bank said no' }], next: { step: 'Call the bank', on: '2026-12-20', words: 'Call the bank tomorrow' } } });
  const r = (await sara.post('/api/ai/debrief', { buyer: 'layla', text })).json;
  assert.deepEqual(r.answers.map((a) => a.id), ['around']);
  assert.deepEqual(r.blockers.map((k) => k.id), ['partner']);
  assert.deepEqual(r.next, { step: 'Call the bank', on: '2026-12-20' });
  assert.equal((await lina.post('/api/ai/debrief', { buyer: 'layla', text })).status, 404);
  assert.equal((await sara.get('/api/records')).json.buyers.find((b) => b.id === 'layla').afile.around, undefined); // nothing is saved by itself
});

test('a debrief: an old answer that still holds is kept, and a new limit has to stand in the note', async () => {
  const text = 'She can go to 3.2M now because her father helps. School within 10 minutes is a must. The price is a stretch.';
  const say = (limit) => () => ({ json: { line: 'The price is a stretch', answers: [{ question: 'lifestyle', answer: 'School within 10 minutes', clear: true, old_holds: true, words: 'School within 10 minutes is a must' }, { question: 'around', answer: 'Drives', clear: true, old_holds: true, words: 'father helps' }], limit, blockers: [{ kind: 'price', words: 'The price is a stretch' }], next: { step: '', on: '', words: '' } } });
  const go = async (limit) => { claude.answer = say(limit); return (await sara.post('/api/ai/debrief', { buyer: 'layla', text })).json; };
  const r = await go({ aed: 3200000, words: 'she can go to 3.2M now' });
  assert.equal(r.answers.find((a) => a.id === 'lifestyle').adds, true);
  assert.equal(r.answers.find((a) => a.id === 'around').adds, false); // the file has no answer to add to
  assert.deepEqual(r.limit, { aed: 3200000, words: 'she can go to 3.2M now' });
  assert.equal(r.blockers[0].title, 'The price is more than they want to pay');
  assert.equal((await go({ aed: 4000000, words: 'she can go to 3.2M now' })).limit, null); // another sum than the note says
  assert.equal((await go({ aed: 3200000, words: 'she can pay 3.2M in cash' })).limit, null); // words the note does not have
  assert.equal((await go({ aed: 0, words: '' })).limit, null);
  const sent = JSON.stringify(claude.seen.at(-1).body);
  assert.ok(sent.includes('THE FILE NOW') && sent.includes('School, nursery, park, gym'));
});

test('trouble on the AI’s side is said plainly; a busy moment is tried again', async () => {
  await start(ON);
  let n = 0;
  claude.answer = () => (++n === 1 ? { status: 529, headers: { 'retry-after': '1' } } : say({ lines: ['Back.'] }));
  assert.deepEqual((await askRaed('still there?')).json.lines, ['Back.']);
  claude.answer = () => ({ ...say({}), stop: 'refusal' });
  assert.equal((await askRaed('x')).json.error, 'ai_refused');
  claude.answer = () => ({ status: 400, type: 'invalid_request_error', message: 'Your credit balance is too low to access the Anthropic API.' });
  assert.equal((await askRaed('x')).json.error, 'ai_credit');
  assert.match((await raed.get('/api/ai')).json.trouble.say, /no credit/);
  // One question at a time.
  claude.answer = async () => { await new Promise((r) => setTimeout(r, 700)); return say({ lines: ['Slow.'] }); };
  const two = await Promise.all([lina, lina].map((x) => x.post('/api/ai/studio', { text: 'three homes' })));
  assert.ok(two.some((r) => r.json.error === 'ai_busy'));
  // Twelve in a minute is enough.
  claude.answer = () => say({ lines: ['Yes.'] });
  const many = [];
  for (let i = 0; i < 12; i++) many.push((await askRaed('again')).json.error);
  assert.equal(many.at(-1), 'ai_fast');
});

test('the limit closes the door, and a reset of the demo does not open it', async () => {
  const before = (await db.query('select count(*)::int as n from ai_use')).rows[0].n;
  await start({ ...ON, AI_MONTH_USD: '0.01' });
  claude.seen.length = 0;
  assert.equal((await askRaed('one more')).json.error, 'ai_limit');
  assert.equal(claude.seen.length, 0);
  assert.equal((await raed.get('/api/ai')).json.why, 'limit');
  assert.equal((await raed.post('/api/demo/reset', { confirm: 'reset' })).status, 200);
  assert.equal((await db.query('select count(*)::int as n from ai_use')).rows[0].n, before);
  assert.equal((await askRaed('one more')).json.error, 'ai_limit');
});

test('a wrong key is said plainly; the key is never shown or logged', async () => {
  await start({ ANTHROPIC_API_KEY: 'sk-ant-wrong-key-for-the-test' });
  const r = await askRaed('hello');
  assert.equal(r.json.error, 'ai_key');
  const out = [r.text, (await raed.get('/api/ai')).text, (await raed.get('/api/records')).text, (await raed.get('/api/portal')).text, log].join('\n');
  assert.ok(!/sk-ant/.test(out));
  await db.query('update agency set demo = false');
  assert.equal((await askRaed('hello')).json.error, 'ai_real_data'); // a real agency's buyers go nowhere yet
  assert.equal((await raed.get('/api/ai')).json.why, 'real_data');
});
