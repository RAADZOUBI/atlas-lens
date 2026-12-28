// What the Desk's pages read out of the records: small sums and sentences, checked without a server.

import assert from 'node:assert/strict';
import path from 'node:path';
import { before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));
let k, pub;
before(async () => {
  const r = await build({ entryPoints: [path.join(here, '..', 'shared', 'desk.ts')], bundle: true, format: 'esm', write: false });
  k = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].contents).toString('base64'));
  const m = await build({ entryPoints: [path.join(here, '..', 'shared', 'content.ts')], bundle: true, format: 'esm', write: false });
  pub = await import('data:text/javascript;base64,' + Buffer.from(m.outputFiles[0].contents).toString('base64'));
});
const deal = (id, agent_id, price_aed) => ({ id, agent_id, price_aed, stage: 'reservation', reserved_on: '2026-12-10', lost_on: null, next_due: null });
const desk = (deals) => ({ today: '2026-12-19', people: ['sara', 'lina', 'omar'].map((id) => ({ id, name: id, role: 'agent', month_target: 3 })), deals, buyers: [], tasks: [], homes: { a: { name: 'Maison Elysee III' } } });

test('the agent with the most reservations is the one with the most, not the highest sales', () => {
  const d = desk([deal('1', 'sara', 5e6), deal('2', 'sara', 4e6), deal('3', 'lina', 1e6), deal('4', 'lina', 1e6), deal('5', 'lina', 1e6)]);
  assert.equal(k.bestOf(d).id, 'lina');
  assert.deepEqual(k.bestOf(d).level, []);
  const t = k.bestOf(desk([deal('1', 'sara', 5e6), deal('2', 'omar', 1e6)]));
  assert.equal(t.id, 'sara');
  assert.deepEqual(t.level.map((a) => a.id), ['omar']);
});
test('a count and its word agree', () => {
  assert.deepEqual([0, 1, 2, 1234].map((n) => k.cnt(n, 'lead')), ['0 leads', '1 lead', '2 leads', '1,234 leads']);
  assert.equal(k.cnt(null, 'day'), '— days');
});
test('a viewing is a viewing, however it was written', () => {
  assert.deepEqual(['Viewing', 'viewing', 'Second viewing', 'Team', null].map((kind) => k.isViewing({ kind })), [true, true, true, false, false]);
});
test('names keep their capitals inside a sentence, and days are written for people', () => {
  const d = desk([]);
  assert.equal(k.inLine(d, 'Maison Elysee III brochure'), 'Maison Elysee III brochure');
  assert.equal(k.inLine(d, 'Chase AED 19.6k'), 'chase AED 19.6k');
  assert.equal(k.dated('Filed handover 2026-05-30 passed'), 'Filed handover 30 May 2026 passed');
});
test('a public piece never says that prices held: a small change is the number it is', () => {
  const months = Array.from({ length: 13 }, (_, i) => ({ month: `${i < 2 ? 2025 : 2026}-${String(((i + 10) % 12) + 1).padStart(2, '0')}`, sales: 15000 - i * 500, offplan_share_pct: 70, value_aed_bn: 20 }));
  for (const price of [0.4, 0, -1.2, 1.4, 5, -5]) {
    const d = { dubai: { data_as_of: '2026-11-30', months, last_3_months: { sales: 1, sales_vs_last_year_pct: -47 }, areas: [{ name: 'JVC', sales: 2310, sales_vs_last_year_pct: -52, price_vs_last_year_pct: -5 }], phase: { price_change_pct: price } }, deals: [], homes: {} };
    for (const id of ['sales', 'value', 'price', 'offplan', 'month']) assert.doesNotMatch(JSON.stringify(pub.numberContent(d, id)), /held|about the same|steady|flat price/i, `${id} at ${price}`);
  }
  const x = (price) => pub.numberContent({ dubai: { data_as_of: '2026-11-30', months, last_3_months: {}, areas: [], phase: { price_change_pct: price } }, deals: [], homes: {} }, 'price').head;
  assert.equal(x(0.4), 'Prices in the same buildings: +0.4% this year.');
  assert.equal(x(-5), 'Prices fell by 5%.');
});
test('close to the filed date, or past it, the days and what is built speak, not the chance', () => {
  const t = '2026-12-19';
  assert.equal(k.lateChance('2026-12-31', 21, t), null);
  assert.equal(k.lateChance('2026-05-30', 21, t), null);
  assert.equal(k.lateChance('2027-12-31', 19, t), 19);
  assert.deepEqual(k.handoverFacts({ filed: '2026-12-31', built: 36, late: 21 }, t), { built: '36% built', left: '12 days left', bad: true });
  assert.deepEqual(k.handoverFacts({ filed: '2026-12-15', built: 90, late: 23 }, t), { built: '90% built', left: '4 days past the date', bad: true });
  assert.deepEqual(k.handoverFacts({ filed: '2027-12-31', built: 82, late: 19 }, t), { built: '82% built', left: '19% chance of late', bad: false });
});
test('Holmes shows first the homes that meet every ask', () => {
  const f = (key, met, outlook, ours = false) => ({ key, met, of: 5, outlook, ours });
  const d = { fits: { a: [f('x', 4, 99), f('y', 5, 58), f('z', 5, 50, true)] } };
  assert.deepEqual(k.picks(d, { id: 'a', afile_pct: 10, matches: [{ key: 'x', score: 91 }] }).map((h) => h.key), ['z', 'y', 'x']);
});
