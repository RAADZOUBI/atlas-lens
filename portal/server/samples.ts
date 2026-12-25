import type pg from 'pg';
import { heads, caption, listingText, bitText, titles, type Media } from '../shared/media';
import { areaPics, numberContent } from '../shared/content';
import { dubaiNow } from './book';
import { buyersFor } from './buyers';
import { db, tx } from './db';
import type { User } from './auth';
import { brand, sourceOf } from './media';
import { build, freeze } from './work';

// The demo agency's Studio is not empty on its first day: these pieces are made by the same code as any other, from the
// same facts, and then given the date the story puts them on. They are marked demo and go with "Reset the demo".

const at = (day: string, time: string) => `${day}T${time}:00+04:00`;
export async function makeSamples(): Promise<number> {
  const st = (await db().query('select demo_day from demo_state limit 1')).rows[0];
  if (!st || (await db().query("select 1 from event where kind = 'samples_made' limit 1")).rowCount) return 0;
  const people = (await db().query('select id, name, role from person where demo and active')).rows as User[];
  const who = Object.fromEntries(people.map((p) => [p.id, p])) as Record<string, User>;
  const ceo = people.find((p) => p.role === 'ceo');
  if (!ceo) return 0;
  const k = await brand(), dubai = dubaiNow();
  let n = 0;
  const base = async (u: User, home: string, listing: string, kind: Media['kind'], tone: Media['tone']): Promise<Media | null> => {
    const s = await sourceOf(u, home, listing);
    if (!s) return null;
    return { v: 1, kind, subject: { type: 'listing', key: home, listing }, facts: s.facts, brand: k, look: 'picture', tone, head: heads(s.facts)[0], sub: '', a: 'Outside.', b: 'Inside.', caption: caption(s.facts, tone, 'picture', k), pics: s.pics.slice(0, 8).map((p) => ({ src: p.src, label: p.label })), show: { rating: true, facts: true, price: true } };
  };
  const keep = async (c: pg.PoolClient, u: User, m: Media, title: string, o: { made: string; status: string; planned?: string; out?: string }) => {
    const r = await c.query('insert into piece (kind, audience, title, listing_id, building_keys, owner_id, data, status, planned_on, out_on, demo, created_at, updated_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true,$11,$11) returning id', [m.kind, m.subject.type === 'number' ? 'market' : 'listing', title, m.facts?.listing ?? null, m.facts?.key ? [m.facts.key] : [], u.id, JSON.stringify(m), o.status, o.planned ?? null, o.out ?? null, o.made]);
    await c.query("insert into event (kind, actor_id, piece_id, at, demo) values ('piece_made',$1,$2,$3,true)", [u.id, r.rows[0].id, o.made]);
    n++;
    return r.rows[0].id as string;
  };
  const post = await base(who.omar, 'ATL-B-thrr77fbg', 'l08', 'post', 'Warm');
  const text = await base(who.omar, 'ATL-B-thrr77fbg', 'l08', 'text', 'Warm');
  const bro = await base(who.lina, 'ATL-B-thrr7kzmu', 'l01', 'brochure', 'Plain');
  const out = await base(who.dev, 'ATL-P-thrq834vg', 'l02', 'post', 'Plain');
  const sales = dubai ? numberContent({ dubai, deals: [], homes: {} } as unknown as Parameters<typeof numberContent>[0], 'sales') : null;
  const priya = (await buyersFor(who.dev)).find((b) => b.id === 'priya');
  const three = priya ? await build(who.dev, { kind: 'comparison', buyer: 'priya', homes: priya.matches.map((m) => m.key).filter((x): x is string => !!x).slice(0, 3) }) : 'none';
  const mei = await build(who.james, { kind: 'proposal', buyer: 'mei', homes: ['ATL-P-thrq87dht'] });
  await tx(async (c) => {
    if (post) {
      const id = await keep(c, who.omar, { ...post, head: heads(post.facts!)[1] ?? post.head }, `Post · ${post.facts!.name}`, { made: at('2026-12-18', '15:20'), status: 'waiting_ok', planned: '2026-12-25' });
      await c.query('insert into approval (piece_id, asked_by, asked_at) values ($1,$2,$3)', [id, 'omar', at('2026-12-18', '15:22')]);
      await c.query("insert into event (kind, actor_id, piece_id, at, demo) values ('ok_asked','omar',$1,$2,true)", [id, at('2026-12-18', '15:22')]);
    }
    if (sales) {
      const m: Media = { v: 1, kind: 'post', subject: { type: 'number', number: 'sales' }, facts: null, brand: k, look: 'bars', tone: 'Plain', head: sales.head, sub: '', a: '', b: '', caption: sales.caption, pics: areaPics('Burj Khalifa'), show: { rating: false, facts: true, price: true }, content: sales.content };
      const id = await keep(c, ceo, m, 'Post · November sales', { made: at('2026-12-17', '09:40'), status: 'planned', planned: '2026-12-21' });
      await c.query("insert into event (kind, actor_id, piece_id, at, demo) values ('ok_given',$1,$2,$3,true)", [ceo.id, id, at('2026-12-17', '09:42')]);
    }
    if (bro) await keep(c, who.lina, { ...bro, look: 'picture' }, `Brochure · ${bro.facts!.name}`, { made: at('2026-12-16', '12:05'), status: 'draft' });
    if (out) {
      const id = await keep(c, who.dev, { ...out, look: 'number' }, `Post · ${out.facts!.name}`, { made: at('2026-12-13', '17:30'), status: 'posted', planned: '2026-12-14', out: at('2026-12-14', '10:02') });
      await c.query("insert into event (kind, actor_id, piece_id, at, demo) values ('ok_given',$1,$2,$3,true),('posted','dev',$2,$4,true)", [ceo.id, id, at('2026-12-13', '18:10'), at('2026-12-14', '10:02')]);
    }
    if (text) await keep(c, who.omar, { ...text, look: 'none', len: 'medium', title: titles(text.facts!)[0], text: undefined, caption: bitText(listingText(text.facts!, 'medium', 'Warm')).slice(0, 400), pics: text.pics.slice(0, 1) }, `Listing text · ${text.facts!.name}`, { made: at('2026-12-10', '11:15'), status: 'posted', out: at('2026-12-10', '11:20') });
    const send = async (made: Awaited<ReturnType<typeof build>>, by: string, title: string, when: string[]) => {
      if (typeof made === 'string') return;
      const p = made.piece;
      const r = await c.query('insert into piece (kind, audience, title, buyer_id, building_keys, owner_id, data, demo) values ($1,$2,$3,$4,$5,$6,$7,true) returning id', [p.kind, 'buyer', title, p.buyer.id, p.homes.map((h) => h.key), made.owner, JSON.stringify(p)]);
      const id = r.rows[0].id as string;
      await freeze(c, { id, buyer_id: p.buyer.id, data: p }, by, 'whatsapp');
      const v = (await c.query('update piece_version set frozen_at = $2 where piece_id = $1 returning id', [id, when[0]])).rows[0].id;
      await c.query('update event set at = $2, demo = true where piece_id = $1', [id, when[0]]);
      await c.query('update piece set created_at = $2, updated_at = $2 where id = $1', [id, when[0]]);
      for (const t of when.slice(1)) await c.query("insert into event (kind, buyer_id, piece_id, version_id, at, demo) values ('opened',$1,$2,$3,$4,true)", [p.buyer.id, id, v, t]);
      n++;
    };
    await send(three, 'dev', 'Comparison for Priya N.', [at('2026-12-17', '10:20'), at('2026-12-17', '19:05'), at('2026-12-18', '08:41')]);
    await send(mei, 'james', 'Proposal for Mei L.', [at('2026-12-10', '16:30')]);
    await c.query("insert into event (kind, actor_id, data, demo) values ('samples_made', $1, $2, true)", [ceo.id, JSON.stringify({ n })]);
  });
  return n;
}
