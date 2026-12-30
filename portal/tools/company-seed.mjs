// Makes server/seed/company.json: the records behind the Desk's Company overview for the demo company of 60 people (DEMO).
// Every person, client, developer and amount is made up. Every building is real and comes from the engine, with its own
// typical price. The market's days are DLD's own counts and stand in server/seed/market-days.json, not here.
//
//   node tools/company-seed.mjs <buildings.json>     the list of the engine's buildings: key, name, area, rating, off, units
//
// It always makes the same file. The totals it has to meet are written below and checked again in tests/company.test.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';

let s = 20261201;
const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (l) => l[Math.floor(rnd() * l.length)];
const mix = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pad = (n) => String(n).padStart(2, '0');
const DAY = '2026-12-01', YES = '2026-11-30';
const out = [];
const add = (kind, id, data) => (out.push({ id, kind, data }), data);

// --- people: six teams of nine and an office of six --------------------------------------------------
const TEAMS = ['sara', 'lina', 'dev', 'omar', 'james', 'noor'];
const LEAD = { sara: 'Sara M.', lina: 'Lina A.', dev: 'Dev R.', omar: 'Omar K.', james: 'James P.', noor: 'Noor S.' };
const FOLK = {
  sara: ['Ahmed H.', 'Maya B.', 'Rohan K.', 'Zeina T.', 'Faisal S.', 'Nadia H.', 'Yusuf A.', 'Clara P.'],
  lina: ['Daniel L.', 'Olivia M.', 'Tariq R.', 'Huda K.', 'Samir B.', 'Laura P.', 'Joseph N.', 'Ghada A.'],
  dev: ['William M.', 'Elena V.', 'Bilal R.', 'Isha S.', 'Karim D.', 'Priya T.', 'Umar M.', 'Qasim A.'],
  omar: ['Fadi N.', 'Xin H.', 'Vikram R.', 'Amal S.', 'Mariam K.', 'Talal A.', 'Rania H.', 'Luis S.'],
  james: ['Dina B.', 'Nour E.', 'George K.', 'Hassan A.', 'Julia P.', 'Carlos M.', 'Sofia O.', 'Zaid F.'],
  noor: ['Anita R.', 'Mona T.', 'Yara K.', 'Basil H.', 'Farah L.', 'Nabil S.', 'Rita D.', 'Khaled T.'],
};
const OFFICE = [['Emma H.', 'Marketing'], ['Paul L.', 'Finance'], ['Salma M.', 'People'], ['Tina K.', 'Operations'], ['Adam W.', 'IT'], ['Noura B.', 'Administration']];
const CLIENT = { sara: 6, lina: 5, dev: 3, omar: 0, james: 2, noor: 1 }, OFF = { sara: 0, lina: 1, dev: 0, omar: 2, james: 0, noor: 1 };
const LEAVE = { 'Ghada A.': ['2026-11-23', '2026-12-06'], 'Rania H.': ['2026-11-30', '2026-12-04'], 'Luis S.': ['2026-11-26', '2026-12-08'], 'Khaled T.': ['2026-12-01', '2026-12-01'], 'Adam W.': ['2026-11-29', '2026-12-06'], 'Noura B.': ['2026-12-01', '2026-12-04'] };
const staff = [];
const man = (d) => { const id = 's' + pad(staff.length + 1); staff.push({ id, ...d }); add('staff', id, d); return id; };
for (const t of TEAMS) {
  const l = [LEAD[t], ...FOLK[t]], on = 9 - OFF[t];
  l.forEach((name, i) => {
    const now = i >= on ? 'leave' : t === 'omar' ? 'launch' : i < CLIENT[t] ? 'client' : 'office';
    man({ name, team: t, lead: i === 0, title: i === 0 ? 'Team Leader' : 'Agent', photo: i === 0 ? `data/desk/people/${t}.jpg` : null, now, ...(now === 'leave' ? { leave: LEAVE[name] } : {}), ...(t === 'lina' && i === 0 ? { birthday: '12-01' } : {}) });
  });
}
OFFICE.forEach(([name, title], i) => man({ name, team: 'office', lead: false, title, photo: null, now: i >= 4 ? 'leave' : i === 0 ? 'launch' : 'office', ...(i >= 4 ? { leave: LEAVE[name] } : {}) }));
const agent = (t) => pick(staff.filter((x) => x.team === t && x.now !== 'leave' && !x.lead)).id;

// --- real buildings, each with its own typical price ---------------------------------------------------
const B = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).filter((b) => b.rating && b.out !== null && !/podium|villas|no name/i.test(b.name));
const HOMES = B.flatMap((b) => b.units.filter((u) => u.p && u.s && u.n > 2 && /^(studio|[123] bed)$/i.test(u.t)).map((u) => ({ key: b.key, name: b.name, area: b.area, off: b.off === true, rating: b.rating, unit: u.t, size: Math.round(u.s), typical: u.p })));
const homeAt = (h, k = 0.97 + rnd() * 0.05) => ({ key: h.key, name: h.name, area: h.area, unit: `${h.unit}, ${h.size.toLocaleString('en-US')} ft²`, price: Math.round((h.typical * k) / 1e4) * 1e4 });
// n homes whose prices add up to a total, within a tenth of a percent.
function group(n, total, ok = () => true) {
  const l = HOMES.filter(ok);
  for (let tries = 0; tries < 4e5; tries++) {
    const g = Array.from({ length: n }, () => homeAt(pick(l)));
    if (new Set(g.map((x) => x.key)).size < n) continue;
    if (Math.abs(g.reduce((a, x) => a + x.price, 0) - total) <= 1e4) return g;
  }
  throw new Error(`no ${n} homes add up to ${total}`);
}
const near = (lo, hi) => (h) => h.typical > lo && h.typical < hi;
const ready = (f) => (h) => !h.off && f(h), plan = (f) => (h) => h.off && f(h);

const FIRST = 'Aisha Adel Alia Amir Anna Anton Arjun Asma Ayman Bassam Carla Chen Dalia Dana Diego Dina Eman Emil Eva Fahad Farid Felix Fiona Gita Grace Hadi Hala Hamad Hana Hector Hiba Ibrahim Ines Irina Ivan Jamal Jana Jin Jonas Judy Kareem Katya Kavya Kenji Lama Lana Leila Leo Lucas Lulwa Majid Marco Marta Maryam Mateo Meera Mina Mira Mohsen Nada Naveen Nina Noah Olga Oscar Pavel Peter Rami Rana Rashid Ravi Reem Rosa Ruth Saad Sahar Salem Sami Sana Selin Shan Simon Sonia Stella Sunil Tala Tamer Tanya Tom Vera Victor Wael Walid Wei Yasmin Youssef Zara Ziad'.split(' ');
const used = new Set(['Khalid A.']);
const client = () => { for (;;) { const n = `${pick(FIRST)} ${pick([...'ABCDEFGHJKLMNOPRSTVWYZ'])}.`; if (!used.has(n)) { used.add(n); return n; } } };

// --- leads of yesterday: where each came from, and where it stands -------------------------------------
const STATUS = ['potential', 'viewing', 'interested', 'matched', 'no_answer', 'not_contacted'];
const FLOW = { 'Property portals': [3, 2, 4, 9, 9, 4], 'Instagram ads': [1, 0, 1, 3, 8, 9], WhatsApp: [1, 1, 3, 4, 3, 2], Referrals: [3, 2, 2, 2, 0, 0] };
const TOOK = { sara: 15, lina: 14, dev: 13, omar: 12, james: 12, noor: 10 }, OPEN = { sara: 0, lina: 1, dev: 0, omar: 4, james: 4, noor: 6 };
const cells = Object.entries(FLOW).flatMap(([source, l]) => l.flatMap((n, i) => Array.from({ length: n }, () => ({ source, status: STATUS[i] }))));
const cold = mix(cells.filter((x) => x.status === 'not_contacted')), warm = mix(cells.filter((x) => x.status !== 'not_contacted'));
const teamOf = [];
for (const t of TEAMS) { for (let i = 0; i < OPEN[t]; i++) teamOf.push([t, cold.pop()]); for (let i = 0; i < TOOK[t] - OPEN[t]; i++) teamOf.push([t, warm.pop()]); }
const kh = teamOf.find(([t, x]) => t === 'lina' && x.status === 'matched' && x.source === 'Referrals') ?? teamOf.find(([t, x]) => t === 'lina' && x.status === 'matched');
const RATE = ['C', 'B', 'BB', 'BBB', 'A', 'AA', 'AAA'];
const good = HOMES.filter((h) => RATE.indexOf(h.rating) >= 2 && near(6e5, 4.6e6)(h));
let L = 0;
for (const [team, x] of mix(teamOf)) {
  const k = x === kh?.[1], h = pick(good), id = 'l' + pad(++L), came = int(8 * 60, 21 * 60), called = Math.min(came + int(3, 95), 22 * 60 + 30);
  const brief = k ? { areas: ['Business Bay', 'Creek Island'], stage: 'off-plan', beds: '2 bed', min_rating: 'BB', max_aed: 3100000, max_aed_ft2: 2500 } : { areas: [h.area], stage: h.off ? 'off-plan' : 'ready', beds: h.unit, min_rating: RATE[Math.max(2, RATE.indexOf(h.rating) - int(0, 1))], max_aed: Math.ceil((h.typical * (1.06 + rnd() * 0.1)) / 5e4) * 5e4 };
  const talked = !['no_answer', 'not_contacted'].includes(x.status);
  add('lead', id, {
    name: k ? 'Khalid A.' : client(), type: k || rnd() < 0.45 ? 'Investor' : 'End user', ...(k ? { photo: 'data/desk/people/khalid.jpg' } : {}), source: x.source, team, by: agent(team), came: `${YES}T${pad(Math.floor(came / 60))}:${pad(came % 60)}`,
    status: x.status, contacted: x.status === 'not_contacted' ? null : `${YES}T${pad(Math.floor(called / 60))}:${pad(called % 60)}`, brief,
    ...(talked ? { minutes: k ? 9 : int(3, 14) } : {}), ...(x.status === 'matched' ? { opened: k ? 2 : int(0, 3) } : {}), ...(x.status === 'viewing' ? { viewing: pick(['2026-12-04', '2026-12-05', '2026-12-07']) } : {}),
  });
}

// --- deals --------------------------------------------------------------------------------------------
let D = 0;
const deal = (team, h, more) => add('deal', 'd' + String(++D).padStart(3, '0'), { client: client(), team, ...h, ...more });
const CLOSED = { sara: [4, 9.8e6], lina: [2, 5.1e6], dev: [1, 2.6e6], omar: [1, 2.1e6] };
const SRC = mix(['Referrals', 'Referrals', 'Referrals', 'Referrals', 'Property portals', 'Property portals', 'Property portals', 'Instagram ads']);
for (const [t, [n, sum]] of Object.entries(CLOSED)) for (const h of group(n, sum, near(8e5, 5.5e6))) deal(t, h, { stage: 'closed', closed: `${YES}T${pad(int(10, 17))}:${pick(['05', '20', '40'])}`, source: SRC.pop(), age: int(19, 58) });
deal('dev', group(1, 1.9e6, near(1e6, 3e6))[0], { stage: 'closed', closed: `${DAY}T10:20`, source: 'Property portals', signs: DAY });
for (const [t, why] of [['james', 'Price'], ['noor', 'Response time'], ['omar', 'Price']]) deal(t, homeAt(pick(HOMES.filter(near(9e5, 4e6)))), { stage: 'lost', lost: YES, why });
// Contracts that wait for a signature: AED 13.9M with the buyer, 11.6M with the developer, 6.9M for want of one document.
let buyers, devs, fri;
for (;;) {
  // The two contracts signed today are the largest two: a discount of AED 40K has to be small beside its contract.
  buyers = group(6, 13.9e6, near(9e5, 4.5e6)).sort((a, b) => b.price - a.price); if (buyers[0].price < 3.6e6) continue;
  devs = group(5, 11.6e6, plan(near(9e5, 4.5e6)));
  const pool = [...buyers.slice(2), ...devs];
  for (let i = 0; i < 400 && !fri; i++) { const g = mix(pool).slice(0, 5); if (Math.abs(g.reduce((a, x) => a + x.price, 0) - 11.2e6) <= 4e4) fri = new Set(g); }
  if (fri) break;
}
const DOC = [['lina', 'Passport copy'], ['dev', 'Bank letter'], ['james', 'Emirates ID']], LATER = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21', '2026-12-22', '2026-12-23'];
const sign = (h) => (fri.has(h) ? '2026-12-04' : pick(LATER.slice(0, 5)));
buyers.forEach((h, i) => deal(i === 0 ? 'sara' : i === 1 ? 'lina' : pick(TEAMS), h, { stage: 'contract', waits: 'buyer', signs: i < 2 ? DAY : sign(h), ...(i < 2 ? { at: ['13:00', '15:30'][i] } : {}) }));
devs.forEach((h) => deal(pick(TEAMS), h, { stage: 'contract', waits: 'developer', signs: sign(h) }));
group(3, 6.9e6, near(1.2e6, 3.6e6)).forEach((h, i) => deal(DOC[i][0], h, { stage: 'contract', waits: 'document', doc: DOC[i][1], signs: ['2026-12-07', '2026-12-08', '2026-12-09'][i] }));
const some = () => homeAt(pick(HOMES.filter(near(6e5, 5e6))));
for (let i = 0; i < 16; i++) deal(pick(TEAMS), some(), { stage: 'contract', waits: null, signs: pick(LATER), ...(i < 4 ? { moved: YES } : {}) });
const recent = () => pick(['2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-30', '2026-12-01']);
for (let i = 0; i < 38; i++) deal(pick(TEAMS), some(), { stage: 'offer', last: i < 4 ? YES : recent(), ...(i < 4 ? { moved: YES } : {}) });
for (let i = 0; i < 9; i++) deal(pick(['lina', 'omar', 'james', 'noor', 'james', 'noor']), some(), { stage: 'offer', last: pick(['2026-11-19', '2026-11-20', '2026-11-21', '2026-11-23', '2026-11-24']) });
for (let i = 0; i < 42; i++) deal(pick(TEAMS), some(), { stage: 'viewing', last: i < 3 ? YES : recent(), ...(i < 3 ? { moved: YES } : {}) });

// --- WhatsApp and email since Sunday --------------------------------------------------------------------
const DEVS = ['Lantern Properties', 'Saffron Living', 'Northgate Homes', 'Bluestone Estates', 'Meridian Bay', 'Ridgeway Developments', 'Fairwater Homes'];
const SUBJECT = {
  buyer: ['Payment plan', 'Floor plan request', 'Price of the 2 bed', 'Viewing time', 'Service charge', 'Mortgage documents', 'Offer reply', 'Handover date', 'Parking', 'More photos'],
  developer: ['Updated price list', 'Commission statement', 'Unit availability', 'Contract copy', 'Construction update', 'Launch invitation'],
  client: ['Instalment receipt', 'Handover appointment', 'Snagging list', 'Oqood certificate', 'Key collection'],
};
const WHO = [['buyer', 131, 13], ['developer', 38, 5], ['client', 27, 3], ['supplier', 18, 1]];
const names = out.filter((r) => r.kind === 'deal' && r.data.stage !== 'lost').map((r) => r.data);
let M = 0;
const stamp = (m) => { const d = Math.floor(m / 1440); return `${['2026-11-29', '2026-11-30', '2026-12-01'][d]}T${pad(Math.floor((m % 1440) / 60))}:${pad(m % 60)}`; };
const NOW = 2 * 1440 + 703, msg = (who, d) => add('message', 'm' + String(++M).padStart(3, '0'), { who, channel: rnd() < 0.7 ? 'WhatsApp' : 'Email', ...d });
// Existing clients bought earlier in the year: they wait for a handover, a certificate or their keys, so none of them is a deal of this month.
const past = Array.from({ length: 16 }, () => ({ client: client(), name: pick(good).name, team: pick(TEAMS) }));
const from = (who) => (who === 'buyer' ? names.filter((x) => x.stage !== 'closed') : who === 'client' ? past : null);
const HOUSE = [['Print house', 'Invoice copy'], ['Print house', 'Signboard permit'], ['Photographer', 'Photo shoot'], ['Photographer', 'Invoice copy'], ['Stationery', 'Office supplies'], ...FOLK.dev.slice(0, 3).map((n) => [n, 'Leave request']), ...FOLK.sara.slice(0, 3).map((n) => [n, 'Signboard permit'])];
for (const [who, n, open] of WHO) {
  const old = who === 'buyer' ? 2 : who === 'developer' || who === 'client' ? 1 : 0;
  for (let i = 0; i < n - open - old; i++) { const got = int(0, 1) * 1440 + int(9 * 60, 20 * 60), l = from(who), c = l && pick(l), h = pick(HOUSE); msg(who, { from: c ? c.client : who === 'developer' ? pick(DEVS) : h[0], team: c?.team ?? null, subject: who === 'supplier' ? h[1] : pick(SUBJECT[who]), got: stamp(got), answered: stamp(got + int(4, 170)) }); }
  for (let i = 0; i < open; i++) { const l = from(who), c = l && pick(l); msg(who, { from: c ? c.client : who === 'developer' ? pick(DEVS) : 'Print house', team: c?.team ?? null, subject: who === 'supplier' ? 'Invoice copy' : pick(SUBJECT[who]), got: stamp(NOW - int(20, 1300)), answered: null }); }
}
const [c1, b1, b2] = [past[0], ...names.filter((x) => x.stage === 'viewing').slice(-2)];
msg('client', { channel: 'Email', from: c1.client, team: c1.team, subject: 'Handover complaint', got: stamp(10 * 60 + 5), answered: null, first: true, text: 'My handover appointment was moved twice and nobody explained why. Please tell me who is responsible.', draft: `Dear ${c1.client.split(' ')[0]}, thank you for writing, and I am sorry that the appointment moved twice without an explanation. I have asked for the reason and the confirmed date, and I will call you myself today with both.` });
msg('developer', { channel: 'Email', from: 'Northgate Homes', team: null, subject: 'Signature request', got: stamp(1440 + 9 * 60 + 40), answered: null, text: 'Please sign the updated agency agreement so that we can release the December price list.' });
for (const b of [b1, b2]) msg('buyer', { channel: 'WhatsApp', from: b.client, team: b.team, subject: 'Viewing request', got: stamp(1440 + int(8 * 60, 11 * 60)), answered: null, text: `Can I see ${b.name} this week?` });

// --- money ----------------------------------------------------------------------------------------------
let K = 0;
const cash = (d) => add('cash', 'c' + pad(++K), d);
const inn = (party, amount, due, more = {}) => cash({ dir: 'in', what: 'Commission', party, amount, due, paid: null, ...more });
inn('Lantern Properties', 180000, DAY); inn('Saffron Living', 135000, DAY); inn('Bluestone Estates', 105000, DAY);
inn('Ridgeway Developments', 140000, '2026-11-19', { draft: 'Dear team, our commission invoice of 20 October for AED 140,000 fell due on 19 November and is still open. Could you please confirm the payment date today?' });
inn('Fairwater Homes', 80000, '2026-12-04');
inn('Meridian Bay', 260000, '2026-12-08'); inn('Lantern Properties', 240000, '2026-12-10'); inn('Northgate Homes', 410000, '2026-12-15'); inn('Saffron Living', 310000, '2026-12-15'); inn('Bluestone Estates', 380000, '2026-12-17'); inn('Meridian Bay', 330000, '2026-12-22'); inn('Fairwater Homes', 330000, '2026-12-28');
inn('Ridgeway Developments', 290000, '2026-12-23', { risk: 'Paid late in October and November' }); inn('Quayline Homes', 210000, '2026-12-30', { risk: 'Paid late in October and November' });
const pay = (what, party, amount, due, more = {}) => cash({ dir: 'out', what, party, amount, due, paid: null, ...more });
pay('Payroll', '60 people', 380000, DAY); pay('Agent commissions', 'Five deals closed in October', 96000, DAY, { needs: 'r2' });
pay('Agent commissions', 'Deals closed in October', 704000, '2026-12-15'); pay('Agent commissions', 'Deals closed in November', 700000, '2026-12-30');
pay('Marketing', 'Lantern Court launch', 18000, '2026-12-04', { needs: 'r3' }); pay('Marketing', 'Property portals and ads', 182000, '2026-12-15'); pay('Marketing', 'Photo and video', 100000, '2026-12-20');
pay('Office', 'Rent', 160000, '2026-12-05'); pay('Office', 'Utilities and services', 60000, '2026-12-20');

// --- the day, what waits for the CEO, the month ahead ----------------------------------------------------
add('request', 'r1', { title: 'Buyer discount', amount: 40000, detail: `Contract of AED ${(buyers[0].price / 1e6).toFixed(1)}M, signing today at 13:00`, team: 'sara', status: 'waiting' });
add('request', 'r2', { title: 'Agent commissions', amount: 96000, detail: 'Five deals closed in October', team: null, status: 'waiting' });
add('request', 'r3', { title: 'Marketing budget', amount: 18000, detail: 'Lantern Court launch', team: 'omar', status: 'waiting' });
add('request', 'r4', { title: 'Leave request', amount: null, detail: 'Two days, Team Lina', team: 'lina', status: 'waiting' });
const TIMES = ['09:00', '09:45', '10:00', '10:30', '11:00', '11:15', '11:30', '12:00', '14:00', '14:30', '15:00', '16:30', '17:00', '18:00'];
const views = names.filter((x) => x.stage === 'viewing');
let Q = 0;
const meet = (d) => add('meeting', 'g' + pad(++Q), d);
TIMES.forEach((time, i) => meet({ time, what: 'Viewing', title: views[i].name, who: views[i].client, team: views[i].team === 'omar' ? 'sara' : views[i].team }));
const today = out.filter((r) => r.kind === 'deal' && r.data.at).map((r) => r.data);
for (const x of today) meet({ time: x.at, what: 'Client meeting', title: 'Contract signing', who: x.client, team: x.team });
for (const [time, i] of [['10:20', 20], ['11:00', 24], ['12:15', 28], ['16:00', 32]]) meet({ time, what: 'Client meeting', title: 'Offer and payment plan', who: views[i].client, team: views[i].team === 'omar' ? 'dev' : views[i].team });
meet({ time: '09:15', what: 'Internal', title: 'Team leaders', who: null, team: null }); meet({ time: '12:30', what: 'Internal', title: 'Launch briefing', who: null, team: 'omar' }); meet({ time: '17:30', what: 'Internal', title: 'Finance review', who: null, team: null });
add('launch', 'launch', { name: 'Lantern Court', developer: 'Lantern Properties', time: '16:00', units: 120, from: 1300000, matching: 34, confirmed: 21, team: 'omar' });
const NOV = { sara: 19, lina: 17, dev: 14, omar: 13, james: 10, noor: 6 };
for (const t of TEAMS) add('target', 't-' + t, { team: t, month: '2026-11', target: 14, done: NOV[t] });
add('setup', 'setup', { day: DAY, now: '11:43', leads_before: 61, day_target: 4, month_target: 84, fee: 0.02, rate_offer: 0.8, rate_viewing: 0.42, since: '2026-11-29' });
[['k1', '2026-12-02', '2026-12-03', 'Public holiday', 'Offices closed'], ['k2', '2026-12-04', null, '5 signings', 'signings'], ['k3', '2026-12-08', null, '2 ad permits expire', 'Renewal required'], ['k4', '2026-12-15', null, 'due', 'From two developers'], ['k5', '2026-12-21', null, 'Second office', 'Opening'], ['k6', '2026-12-31', null, 'Month end', 'target']].forEach(([id, on, to, title, detail]) => add('date', id, { on, to, title, detail }));
add('project', 'p1', { title: 'Second office', by: '2026-12-21', word: 'opening', done: 70, of: 100, unit: '%', state: 'on_track', next: 'Fit-out finished on 14 Dec, telephone lines on 17 Dec' });
add('project', 'p2', { title: 'Recruitment, ten agents', by: '2026-12-31', word: 'by', done: 6, of: 10, unit: '', state: 'at_risk', next: 'Four interviews on 7 and 8 Dec' });
add('project', 'p3', { title: 'Saffron House, exclusive sales', by: '2027-01-31', word: 'by', done: 62, of: 80, unit: '', state: 'on_track', next: '18 units left, three price offers out' });

assert.equal(out.filter((r) => r.kind === 'staff').length, 60); assert.equal(out.filter((r) => r.kind === 'lead').length, 76); assert.equal(out.filter((r) => r.kind === 'message').length, 214); assert.equal(out.filter((r) => r.kind === 'meeting').length, 23);
fs.writeFileSync(new URL('../server/seed/company.json', import.meta.url), JSON.stringify({ note: 'DEMO. A made-up company of 60 people for the Desk’s Company overview, on 1 December 2026. Made by tools/company-seed.mjs. People, clients, developers and amounts are invented; the buildings are real and come from the engine.', demo: true, records: out }, null, 0).replace(/(\{"id")/g, '\n$1') + '\n');
console.log(out.length, 'records');
