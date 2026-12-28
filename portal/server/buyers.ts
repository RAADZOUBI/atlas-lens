import { answersPct, QUESTIONS, type Afile } from '../shared/afile';
import type { Home } from '../shared/piece';
import type { User } from './auth';
import { building, buildings, type Building, NO_NAME } from './buildings';
import { db } from './db';
import { clock } from './desk';
import { isCeo } from './policy';

// A buyer as the Studio needs them, read from the Desk's own records: the brief, the A.file, where the deal stands,
// what holds them back. And the homes that fit, from the engine.

type Plan = { stages: [string, number][]; handover: string | null; parts: number };
export type ListingRow = { id: string; building_key: string; name: string; area: string; unit_type: string; size_ft2: number | null; asking_aed: number; leads: number | null; viewings: number | null; advert_permit: string | null; agent_id: string | null; listed_on: string | null; agent_name: string | null; plan: Plan | null; facts: Record<string, string> };
export const LISTING = `select l.id, l.building_key, l.name, l.area, l.unit_type, l.size_ft2::float, l.asking_aed::float, l.leads, l.viewings, l.advert_permit, l.agent_id,
  l.listed_on, p.name as agent_name, l.plan, l.facts, l.floor from listing l left join person p on p.id = l.agent_id where l.status = 'live'`;
export const liveListings = async (): Promise<ListingRow[]> => (await db().query(LISTING + ' order by l.created_at, l.id')).rows as ListingRow[];

export type Brief = { areas?: string[]; beds?: string; stage?: string; max_aed_ft2?: number; max_aed?: number; min_rating?: string; note?: string; when?: string; purpose?: string };
export type StudioBuyer = Awaited<ReturnType<typeof buyersFor>>[number];
const M = (v: number) => 'AED ' + (v / 1e6).toFixed(2) + 'M';
const k = (v: number) => (Math.abs(v) >= 1e6 ? M(Math.abs(v)) : 'AED ' + Math.round(Math.abs(v) / 1000) + 'k');
const area = (a: string) => (/Jumeirah Village/.test(a) ? 'JVC' : a);
const DAY = 864e5;
const within = (d: string, today: string) => Math.round((Date.parse(d) - Date.parse(today)) / DAY);
const say = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 0 ? `${-n} day${n < -1 ? 's' : ''} late` : `in ${n} days`);

export async function buyersFor(u: User) {
  const mine = isCeo(u) ? '' : 'where b.agent_id = $1';
  const p = isCeo(u) ? [] : [u.id];
  const [{ today }, rows, deals, meets] = await Promise.all([
    clock(),
    db().query(`select b.id, b.name, b.kind, b.agent_id, p.name as agent, b.is_client, b.brief, b.afile, b.photo, b.demo, b.limit_aed::float, b.angle, b.blockers, b.matches, b.phone, b.email, b.prefers, b.news_ok, b.taste from buyer b join person p on p.id = b.agent_id ${mine} order by b.created_at, b.id`, p).then((r) => r.rows),
    db().query(`select id, buyer_id, stage, building_key, next_step, to_char(next_due,'YYYY-MM-DD') as next_due, to_char(last_activity,'YYYY-MM-DD') as last_activity from deal where buyer_id is not null and lost_on is null`).then((r) => r.rows),
    db().query(`select buyer_id, to_char(day,'YYYY-MM-DD') as day, time, kind, building_key from meeting where buyer_id is not null and done_on is null and kind = 'Viewing' order by day, time`).then((r) => r.rows),
  ]);
  const ORDER = ['layla', 'mei', 'chen', 'ahmed', 'khalid', 'priya', 'hassan', 'fatima'];
  const at = (id: string) => (ORDER.indexOf(id) < 0 ? -1 : ORDER.indexOf(id));
  const WORD: Record<string, string> = { enquiry: 'Enquiry', viewing: 'Viewing', offer: 'Offer', reservation: 'Reservation', spa: 'SPA signed', closed: 'Closed' };
  return rows
    .map((b) => {
      const br = b.brief as Brief;
      const af = (b.afile ?? {}) as Afile;
      const d = deals.find((x) => x.buyer_id === b.id && x.stage !== 'closed') ?? deals.find((x) => x.buyer_id === b.id);
      const v = meets.find((x) => x.buyer_id === b.id && within(x.day, today) >= 0);
      const quiet = d?.last_activity ? -within(d.last_activity, today) : 0;
      const open = (b.blockers as { title: string; status?: string; found_on?: string; seen?: string[] }[]).filter((x) => x.status !== 'done');
      const limit = b.limit_aed ?? br.max_aed ?? null;
      const stage = v && within(v.day, today) === 0 && d?.stage === 'viewing' ? `Viewing today ${v.time ?? ''}`.trim() : d ? `${WORD[d.stage]}${quiet >= 7 ? ` · quiet ${quiet} days` : d.next_step ? ` · ${String(d.next_step).toLowerCase().replace(/^spa/, 'SPA').replace('dld', 'DLD')}${d.next_due ? ' ' + say(within(d.next_due, today)) : ''}` : ''}` : 'Looking · no deal yet';
      return {
        id: b.id as string, name: b.name as string, kind: b.kind as string, agent_id: b.agent_id as string, agent: b.agent as string, is_client: b.is_client as boolean, brief: br, afile: af, photo: b.photo as string | null, demo: b.demo as boolean,
        phone: b.phone as string | null, email: b.email as string | null, prefers: b.prefers as string | null, news_ok: b.news_ok as boolean | null, taste: b.taste as string | null,
        afile_pct: Object.keys(af).length ? answersPct(af) : 0,
        stage,
        where: d ? (building(d.building_key)?.name ?? '') : (br.areas ?? []).map(area).join(', ') || 'no deal yet',
        limit_aed: limit as number | null,
        chips: [limit ? 'Up to ' + M(limit) : '', br.beds ?? '', br.stage && br.stage !== 'any' ? br.stage[0].toUpperCase() + br.stage.slice(1) : '', ...(br.areas ?? []).map(area), br.min_rating ? br.min_rating + ' or better' : '', br.purpose ?? '', br.when ?? ''].filter(Boolean),
        note: br.note ?? null,
        blockers: open.length,
        blocker: open[0]?.title ?? null,
        blocker_src: open[0]?.found_on ? 'Holmes, ' + new Date(open[0].found_on).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : null,
        asked_twice: open.some((x) => /top/i.test(x.title)) ? 'whether prices will fall' : null,
        viewing: v ? (within(v.day, today) === 0 ? (v.time as string) : new Date(v.day).toLocaleDateString('en-GB', { weekday: 'long' })) : null,
        viewing_key: (v?.building_key as string) ?? null,
        angle: (b.angle as string) ?? (br.purpose === 'Invest' || b.kind === 'Investor' ? 'Investment' : 'Lifestyle'),
        missing: QUESTIONS.filter((q) => !af[q.id]).map((q) => q.name),
        matches: (b.matches as { find?: string; key?: string; score: number }[]).map((m) => {
          const h = m.key ? building(m.key) : buildings().find((x) => x.name === m.find) ?? null;
          return { key: h?.key ?? null, name: h?.name ?? m.find ?? '', score: m.score, yes: null as string | null, no: null as string | null };
        }),
      };
    })
    .sort((x, y) => at(x.id) - at(y.id));
}

export const plain = (s: string | null) =>
  s ? s.replace(/(\d{4})-(\d{2})-(\d{2})/g, (_m, y, m, d) => `${Number(d)} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m) - 1]} ${y}`) : null;

// A home on a page: the engine's numbers for the building and its type of home, and the owner's price where it is ours.
export function homeOf(b: Building, l: ListingRow | null, beds: string | null): Home {
  const type = l?.unit_type ?? beds ?? '2 bed';
  const u = b.units.find((x) => x.type.toLowerCase().startsWith(type.toLowerCase())) ?? (l ? null : b.units.find((x) => x.type === '1 bed') ?? b.units[0] ?? null);
  const size = l?.size_ft2 ?? u?.size_ft2 ?? null;
  const fairFt = u?.fair_ft2 ?? null;
  // The project's register still says "off-plan"; the engine's risk note says when the first ready home was sold.
  const ready = /handed over|first ready/i.test(b.risk_note ?? '');
  return {
    key: b.key, name: b.name, short: b.short, tower: b.tower, area: b.area,
    unit: l?.unit_type ?? u?.type ?? type,
    size_ft2: size,
    price: l ? l.asking_aed : (u?.price_aed ?? null),
    ours: !!l,
    fair: fairFt && size ? fairFt * size : null,
    usual_error: b.usual_error,
    sales_12m: u?.sales_12m ?? null,
    off_plan: ready ? false : b.off_plan,
    handover: b.handover,
    rating: b.rating, outlook: b.outlook, odds_3y: b.odds_3y, place: b.place, risk: b.risk,
    risk_note: plain(b.risk_note),
    life: b.life,
    net_yield: u?.net_yield ?? b.net_yield,
    picture: b.picture, pictures: b.pictures,
    match: null,
    plan: l?.plan ? { ...l.plan, handover: plain(l.plan.handover ?? b.handover) ?? 'at handover' } : null,
    permit: l?.advert_permit ?? null,
  };
}

// What speaks for a home and against it, read against the brief. Facts only.
export function lines(x: { limit_aed: number | null; brief: Brief }, h: Home): { yes: string[]; no: string[]; met: number; of: number; asks: [string, boolean | null][] } {
  const yes: string[] = [], no: string[] = [];
  const O = ['C', 'B', 'BB', 'BBB', 'A', 'AA', 'AAA'];
  let met = 0, of = 0;
  const asks: [string, boolean | null][] = [];
  const ask = (ok: boolean | null, y: string, n: string, w = '') => { if (w) asks.push([w, ok]); if (ok === null) return; of++; if (ok) { met++; if (y) yes.push(y); } else no.push(n); };
  const lim = x.limit_aed;
  ask(lim && h.price ? h.price <= lim : null, lim && h.price ? (lim - h.price < 5000 ? 'At the limit' : `${k(lim - h.price)} under the limit`) : '', lim && h.price ? `${h.ours ? 'Asking is ' : ''}${k(h.price - lim)} over the limit` : '', lim ? 'Up to ' + (lim / 1e6).toFixed(2) + 'M' : '');
  const br = x.brief;
  ask(br.stage && br.stage !== 'any' && h.off_plan !== null ? (br.stage === 'ready') === !h.off_plan : null, h.off_plan ? 'Off-plan, as asked' : 'Ready now', h.off_plan ? 'Not ready yet' : 'Already built', br.stage && br.stage !== 'any' ? (br.stage === 'ready' ? 'Ready' : 'Off-plan') : '');
  ask(br.areas?.length ? br.areas.map(area).includes(h.area) : null, '', `In ${h.area}`, (br.areas ?? []).map(area).join(' or '));
  ask(br.min_rating ? (h.rating ? O.indexOf(h.rating) >= O.indexOf(br.min_rating) : false) : null, h.rating && O.indexOf(h.rating) >= 4 ? `Rated ${h.rating}${h.odds_3y ? `: homes rated like it beat their area ${h.odds_3y} times in 100` : ''}` : '', h.rating ? `Rated ${h.rating}` : 'Not rated yet', br.min_rating ? br.min_rating + ' or better' : '');
  ask(br.beds ? h.unit.toLowerCase().startsWith(br.beds.toLowerCase()) : null, '', `A ${h.unit}`, br.beds ?? '');
  if (br.max_aed_ft2) ask(h.price && h.size_ft2 ? h.price / h.size_ft2 <= br.max_aed_ft2 * 1.005 : null, '', `Over AED ${br.max_aed_ft2.toLocaleString('en-US')} a ft²`, `AED ${br.max_aed_ft2.toLocaleString('en-US')} a ft²`);
  if (h.rating === 'BB' || h.rating === 'B' || h.rating === 'C') { const t = `Rated ${h.rating}${h.odds_3y ? `: beat its area ${h.odds_3y}% of the time` : ''}`; if (!no.some((n) => n.startsWith('Rated'))) no.push(t); }
  if (h.life.places !== null && h.life.places >= 10) yes.push(`${h.life.places} shops, cafés and services in a 10-minute walk`);
  if (h.life.schools !== null && h.life.schools >= 3) yes.push(`${h.life.schools} schools and clinics within 2 km`);
  if (h.life.places !== null && h.life.places < 8) no.push(`Only ${h.life.places} shops and cafés in a 10-minute walk`);
  return { yes: yes.filter(Boolean), no: no.filter(Boolean), met, of, asks };
}
export function reasons(x: { limit_aed: number | null; brief: Brief }, h: Home): string[][] {
  const l = lines(x, h);
  const cut = (t: string): [string, string] => { const m = t.match(/^(\d+) (.+?)(?: (within|in a) (.+))?$/); return m && m[3] ? [m[2], m[1]] : [t, '']; };
  return [...l.yes.slice(0, 3).map((t) => ['y', cut(t)[0], cut(t)[1], '']), ...l.no.slice(0, 2).map((t) => ['n', cut(t)[0], cut(t)[1], ''])];
}

export function fitsFor(x: StudioBuyer, listings: ListingRow[], n: number, also: string[] = []): (Home & { yes: string | null; no: string | null; met: number; of: number; asks: [string, boolean | null][]; all: { yes: string[]; no: string[] } })[] {
  const br = x.brief;
  const out: ReturnType<typeof fitsFor> = [];
  const seen = new Set<string>();
  const mine = (key: string) => listings.find((q) => q.building_key === key && (!br.beds || q.unit_type.toLowerCase().startsWith(br.beds.toLowerCase()))) ?? null;
  const add = (b: Building | null, score: number | null) => {
    if (!b || b.name === NO_NAME || seen.has(b.key)) return;
    seen.add(b.key);
    const h = homeOf(b, mine(b.key), br.beds ?? null);
    const w = lines(x, h);
    h.match = score !== null ? { score, reasons: reasons(x, h) } : null;
    out.push({ ...h, yes: w.yes[0] ?? null, no: w.no[0] ?? null, met: w.met, of: w.of, asks: w.asks, all: { yes: w.yes, no: w.no } });
  };
  for (const k of also) add(building(k), x.matches.find((m) => m.key === k)?.score ?? null);
  n += also.length;
  for (const m of x.matches) if (m.key) add(building(m.key), m.score);
  if (out.length < n) {
    const O = ['C', 'B', 'BB', 'BBB', 'A', 'AA', 'AAA'];
    const areas = (br.areas ?? []).map(area);
    const ours = new Set(listings.filter((l) => mine(l.building_key)).map((l) => l.building_key));
    const c = buildings()
      .filter((b) => (!areas.length || areas.includes(b.area)) && b.outlook !== null)
      // At our own listing's price where we have one of that type there, and at a typical sale where we don't.
      .map((b) => ({ b, h: homeOf(b, mine(b.key), br.beds ?? null) }))
      .filter(({ h }) => !br.stage || br.stage === 'any' || h.off_plan === null || (br.stage === 'ready') === !h.off_plan)
      .filter(({ b }) => !br.min_rating || (b.rating && O.indexOf(b.rating) >= O.indexOf(br.min_rating)))
      .filter(({ h }) => h.price !== null && (!br.beds || h.unit.toLowerCase().startsWith(br.beds.toLowerCase())) && (!x.limit_aed || h.price <= x.limit_aed * 1.05) && (!br.max_aed_ft2 || !h.size_ft2 || h.price / h.size_ft2 <= br.max_aed_ft2 * 1.02))
      .sort((p, q) => Number(ours.has(q.b.key)) - Number(ours.has(p.b.key)) || (q.b.outlook as number) - (p.b.outlook as number));
    const names = new Set(out.map((h) => h.short));
    for (const { b } of c) { if (out.length >= n) break; if ((names.has(b.short) && !ours.has(b.key)) || /podium|villas/i.test(b.name)) continue; names.add(b.short); add(b, null); }
  }
  return out;
}

// The buildings in today's work: viewings and meetings of these days, deals due now, and what fits the buyers in them.
export async function todayKeys(u: User): Promise<string[]> {
  const { today } = await clock();
  const p = isCeo(u) ? [] : [u.id];
  const a = isCeo(u) ? '' : ' and agent_id = $1';
  const r = await db().query(
    `select building_key from (
       select building_key, 0 as o, day as d from meeting where building_key is not null and day between '${today}'::date and '${today}'::date + 1${a}
       union all select building_key, 1, next_due from deal where stage in ('enquiry','viewing','offer') and next_due <= '${today}'::date + 1${a}
     ) x group by building_key order by min(o), min(d)`, p);
  const keys = r.rows.map((x) => x.building_key as string);
  const viewer = (await buyersFor(u)).find((b) => b.viewing);
  for (const m of viewer?.matches ?? []) if (m.key) keys.push(m.key);
  for (const l of await liveListings()) if ((l.leads ?? 0) >= 4) keys.push(l.building_key);
  return [...new Set(keys)].filter((x) => building(x)).slice(0, 9);
}
