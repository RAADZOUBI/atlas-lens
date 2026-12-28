import fs from 'node:fs';
import { tidy, type Desk } from '../shared/desk';
import { MODEL_NAME, spent } from './ai';
import type { User } from './auth';
import { config } from './config';
import { closeDb, db, migrate } from './db';
import { recordsFor } from './desk';
import { think } from './review';
import { seedIfEmpty } from './seed';

// Tries Today.ai's list with the real AI, without a page and without a sign-in: a tool for whoever builds Atlas, run by hand
// on the host's development copy, never on the published one. It writes what the AI said, what was sent back and what is left.
//   node dist/server/try-review.js 2      (how many times; each costs about 10 to 15 cents)
async function main() {
  if (config.prod) throw new Error('Not on the published copy.');
  if (!config.aiKey) throw new Error('ANTHROPIC_API_KEY is not set here.');
  await migrate();
  const c = await db().connect();
  try { await c.query('begin'); await seedIfEmpty(c); await c.query('commit'); } finally { c.release(); }
  const u: User = { id: 'raed', name: 'Raed', role: 'ceo', title: null, photo: null }, out: string[] = [];
  const say = (s: string) => { out.push(s); console.log(s); };
  const n = Math.min(4, Math.max(1, Number(process.argv[2]) || 1));
  for (let i = 1; i <= n; i++) {
    const d = tidy((await recordsFor(u)) as unknown as Desk), was = await spent(), at = Date.now();
    say(`\n===== READING ${i} of ${n}, ${MODEL_NAME}, ${d.buyers.length} buyers, ${d.deals.length} deals, ${d.listings.length} listings`);
    try {
      const { things: l, pages } = await think(u, d, [], (what, x) => say(`--- ${what}\n${JSON.stringify(x, null, what === 'sent back' ? 1 : undefined)}`));
      say(`--- kept, ${l.length}`);
      l.forEach((t, k) => say(`${k + 1}. ${t.title}  [${t.key}]${t.by ? ' by ' + t.by : ''}\n${t.why.map((w) => `   - ${w.text}  (${w.open})`).join('\n')}\n   => ${t.so}\n   DO ${JSON.stringify(t.do)}`));
      say(`--- lines kept, ${pages.length} of 7`);
      pages.forEach((t) => say(`${t.page.toUpperCase()}: ${t.text}  (${t.open})\n   DO ${JSON.stringify(t.do)}`));
    } catch (e) { say('--- it failed: ' + (e as Error).message); }
    say(`--- ${Math.round((Date.now() - at) / 1000)} seconds, ${((await spent()).month - was.month).toFixed(3)} dollars`);
  }
  fs.writeFileSync('try-review.txt', out.join('\n'));
  await closeDb();
}
main().catch((e) => { console.error((e as Error).message); process.exit(1); });
