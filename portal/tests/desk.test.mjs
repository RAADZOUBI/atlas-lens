// What the Desk's pages read out of the records: small sums and sentences, checked without a server.

import assert from 'node:assert/strict';
import path from 'node:path';
import { before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));
let k;
before(async () => {
  const r = await build({ entryPoints: [path.join(here, '..', 'shared', 'desk.ts')], bundle: true, format: 'esm', write: false });
  k = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].contents).toString('base64'));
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
