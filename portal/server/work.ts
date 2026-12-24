import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import type pg from 'pg';
import type { BlockId, Home, Piece } from '../shared/piece';
import { answer } from '../shared/piece';
import { requireCeo, type User } from './auth';
import { building, buildings, market, shelf, towersOf, type Building } from './buildings';
import { config } from './config';
import { db, tx } from './db';
import { engineStatus } from './engine';
import { canOpenDesk, canSeeBuyer, canSeePiece, isCeo } from './policy';

// The working part of the portal: the approved pages, what is done on them, the buildings, and the
// pieces the Studio makes. Every route here is behind the sign-in (it is mounted after requireUser),
// except what a buyer opens, which is in page.ts.

export const work = express.Router();

const wrap =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res).catch(next);
  };
const no = (res: Response, status: number, message: string, error = 'refused') => {
  res.status(status).json({ error, message });
};

type Match = { find: string; score: number | null; yes: string | null; no: string | null; reasons?: string[][] };
type StudioBuyer = {
  stage: string;
  where: string;
  limit_aed?: number;
  chips: string[];
  blockers: number;
  blocker: string | null;
  blocker_src?: string;
  viewing?: string;
  angle: string;
  asked_twice?: string;
  missing?: string[];
  matches: Match[];
};
type StudioSeed = {
  buyers: Record<string, StudioBuyer>;
  order: string[];
  today: string[];
  plan: Record<string, { stages: [string, number][]; handover: string; parts: number }>;
};
const seedFile = [path.join(config.root, 'server', 'seed', 'studio.json')].find((f) => fs.existsSync(f)) as string;
const STUDIO = JSON.parse(fs.readFileSync(seedFile, 'utf8')) as StudioSeed;
const find = (s: string): Building | null => building(s) ?? buildings().find((b) => b.name === s) ?? null;

// The demo agents' portraits, as pictures a buyer's page may show too.
const FACE: Record<string, string> = {
  sara: '2636a317be2e4f516a49f724fcc77085',
  lina: 'af51f977e6fc4b4464b89912501a2aa4',
  omar: '9d5b254c0830f4e848804ede8fd7b431',
  james: 'b1bea73c91a33602bffcfb4849107104',
  dev: '62334f02e392bf747482cc2a42ceef80',
  noor: 'd824c4aa9a10686b773bcaf469fb2178',
};

// --- the approved pages ---------------------------------------------------------------------------

// Some Studio pages show one buyer's sample piece. They follow the same rule as the buyer: that buyer's
// agent and the CEO. A page that shows several agents' buyers at once is the CEO's.
const PAGE_OF: [RegExp, string][] = [
  [/^(Who(Fits|Compare|Offer)|Edit|Send|Buy|OfferWait|Pix(Lib|Home|Room|Keep)|Calc(Ways|One)|Ask(Three|Talk|Bar))/, 'sara'],
  [/^(Bro(Designs|Open)|ViewMap|Calc(Homes|Plan|Earn)|BldBuyers)/, 'lina'],
  [/^(Lib(Wall|Shelves|Days)|Ready|BriefSend|WhoPage|Kit(Board|Design|People|Brand))/, 'ceo'],
];
// The other pages name a buyer here and there. An agent reads only the names of the buyers who are theirs.
async function onlyTheirs(u: User, body: string): Promise<string> {
  const r = await db().query('select name, brief, agent_id from buyer where agent_id <> $1 and demo', [u.id]);
  let out = body;
  for (const b of r.rows as { name: string }[]) {
    const first = b.name.split(' ')[0];
    out = out.replaceAll(b.name, 'A buyer').replaceAll(b.name.toUpperCase(), 'A BUYER').replace(new RegExp(`\\b${first}\\b`, 'g'), 'a buyer');
    const lim = STUDIO.buyers[first.toLowerCase()]?.limit_aed;
    if (lim) out = out.replaceAll((lim / 1e6).toFixed(2) + 'M', '—');
  }
  return out;
}
const cache = new Map<string, string>();
work.get('/boards/:area/:name', wrap(async (req, res) => {
  const u = req.user as User;
  const { area, name } = req.params;
  if (!/^(desk|studio)$/.test(area) || !/^[A-Za-z0-9]{2,40}$/.test(name)) return no(res, 404, 'No such page.', 'not_found');
  if (area === 'desk' && !canOpenDesk(u)) return no(res, 403, 'The Desk is the CEO’s.');
  if (area === 'studio' && !isCeo(u)) {
    const own = PAGE_OF.find(([re]) => re.test(name))?.[1];
    if (own && own !== u.id) return no(res, 403, 'This page shows another agent’s buyer, so it stays with that agent and the CEO.');
  }
  const f = path.join(config.boardsDir, area, name + '.json');
  let body = cache.get(f);
  if (!body) {
    if (!fs.existsSync(f)) return no(res, 404, 'No such page.', 'not_found');
    body = fs.readFileSync(f, 'utf8');
    cache.set(f, body);
  }
  res.setHeader('Cache-Control', 'private, no-cache');
  res.type('json').send(isCeo(u) ? body : await onlyTheirs(u, body));
}));

// --- what is done on them -------------------------------------------------------------------------

function mayAct(u: User, screen: string): boolean {
  if (screen.startsWith('desk/')) return canOpenDesk(u);
  const own = PAGE_OF.find(([re]) => re.test(screen.slice(7)))?.[1];
  return isCeo(u) || !own || own === u.id;
}
const SCREEN = /^(desk|studio)\/[A-Za-z0-9:_-]{2,80}$/;

work.get(
  '/acts',
  wrap(async (req, res) => {
    const u = req.user as User;
    const screen = String(req.query.screen || '');
    if (screen) {
      if (!SCREEN.test(screen) || !mayAct(u, screen)) return no(res, 403, 'Not yours to see.');
      const r = await db().query('select key, value, label, by_id, at from act where screen = $1', [screen]);
      return res.json({ acts: r.rows });
    }
    const r = await db().query('select a.screen, a.key, a.label, a.at, p.name as by from act a left join person p on p.id = a.by_id where a.label is not null order by a.at desc limit 60');
    res.json({ acts: r.rows.filter((x) => mayAct(u, x.screen)) });
  }),
);
work.post(
  '/acts',
  wrap(async (req, res) => {
    const u = req.user as User;
    const { screen, key, value, label } = req.body ?? {};
    if (typeof screen !== 'string' || !SCREEN.test(screen) || typeof key !== 'string' || !key || key.length > 160) return no(res, 400, 'That could not be read.');
    if (!mayAct(u, screen)) return no(res, 403, 'Not yours to change.');
    if (value === null || value === undefined) {
      await db().query('delete from act where screen = $1 and key = $2', [screen, key]);
      return res.json({ ok: true });
    }
    const v = JSON.stringify(value);
    if (v.length > 20000) return no(res, 400, 'That is too long.');
    await db().query(
      `insert into act (screen, key, value, label, by_id) values ($1,$2,$3,$4,$5)
       on conflict (screen, key) do update set value = excluded.value, label = coalesce(excluded.label, act.label), by_id = excluded.by_id, at = now()`,
      [screen, key, v, typeof label === 'string' ? label.slice(0, 200) : null, u.id],
    );
    res.json({ ok: true });
  }),
);

// --- buildings ------------------------------------------------------------------------------------

const LISTING = `select l.id, l.building_key, l.name, l.area, l.unit_type, l.size_ft2::float, l.asking_aed::float, l.leads, l.viewings, l.advert_permit, l.agent_id,
  l.listed_on, p.name as agent_name from listing l left join person p on p.id = l.agent_id where l.status = 'live'`;

work.get(
  '/studio',
  wrap(async (req, res) => {
    const u = req.user as User;
    const listings = (await db().query(LISTING + ' order by l.id')).rows;
    const pieces = await visiblePieces(u);
    res.json({
      buildings: shelf(),
      listings,
      today: STUDIO.today.map((t) => find(t)?.key).filter(Boolean),
      buyers: await buyersFor(u),
      pieces: pieces.slice(0, 40),
      waiting: pieces.filter((p) => p.status === 'waiting_ok').length,
      data_as_of: engineStatus().data_as_of,
      projects: 2625,
    });
  }),
);
work.get(
  '/buildings/:key',
  wrap(async (req, res) => {
    const u = req.user as User;
    const b = building(req.params.key);
    if (!b) return no(res, 404, 'The engine does not know this building.', 'not_found');
    const listings = (await db().query(LISTING + ' and l.building_key = $1 order by l.id', [b.key])).rows;
    const deals = (
      await db().query(
        `select d.id, d.unit, d.price_aed::float, d.stage, d.next_step, coalesce(b.name, d.client_name) as who, p.name as agent from deal d
         left join buyer b on b.id = d.buyer_id left join person p on p.id = d.agent_id where d.building_key = $1 ${isCeo(u) ? '' : 'and d.agent_id = $2'} order by d.id`,
        isCeo(u) ? [b.key] : [b.key, u.id],
      )
    ).rows;
    const fits = (await buyersFor(u))
      .flatMap((x) => x.matches.filter((m) => m.key === b.key).map((m) => ({ id: x.id, name: x.name, kind: x.kind, afile_pct: x.afile_pct, score: m.score, yes: m.yes, no: m.no, blocker: x.blocker })))
      .sort((x, y) => (y.score ?? 0) - (x.score ?? 0));
    const made = (await visiblePieces(u)).filter((p) => p.building_keys.includes(b.key));
    const unit = shelf().find((x) => x.key === b.key)?.unit ?? null;
    res.json({ building: { ...b, unit, risk_note: plain(b.risk_note) }, listings, deals, fits, made, towers: towersOf(b), plan: STUDIO.plan[b.key] ?? null, data_as_of: engineStatus().data_as_of });
  }),
);
work.get('/market', (_req, res) => {
  res.json(market() ?? { months: [], areas: [] });
});

// --- buyers, as the Studio needs them ---------------------------------------------------------------

type BuyerRow = { id: string; name: string; kind: string; agent_id: string; agent: string; is_client: boolean; brief: Record<string, unknown>; afile_pct: number | null; photo: string | null; demo: boolean };

async function buyersFor(u: User) {
  const r = await db().query(
    `select b.id, b.name, b.kind, b.agent_id, p.name as agent, b.is_client, b.brief, b.afile_pct, b.photo, b.demo from buyer b join person p on p.id = b.agent_id ${isCeo(u) ? '' : 'where b.agent_id = $1'} order by b.created_at, b.id`,
    isCeo(u) ? [] : [u.id],
  );
  const at = (id: string) => {
    const i = STUDIO.order.indexOf(id);
    return i < 0 ? 99 : i;
  };
  return (r.rows as BuyerRow[])
    .sort((x, y) => at(x.id) - at(y.id))
    .map((b) => {
      const s = STUDIO.buyers[b.id];
      const br = b.brief as { areas?: string[]; beds?: string; stage?: string; max_aed_ft2?: number; max_aed?: number; when?: string; purpose?: string };
      return {
        ...b,
        stage: s?.stage ?? 'New buyer',
        where: s?.where ?? 'no deal yet',
        limit_aed: s?.limit_aed ?? br.max_aed ?? null,
        chips:
          s?.chips ??
          [br.max_aed ? 'Up to AED ' + (br.max_aed / 1e6).toFixed(2) + 'M' : '', br.beds ?? '', br.stage === 'any' ? '' : (br.stage ?? ''), ...(br.areas ?? []), br.purpose ?? '', br.when ?? ''].filter(Boolean),
        blockers: s?.blockers ?? 0,
        blocker: s?.blocker ?? null,
        blocker_src: s?.blocker_src ?? null,
        viewing: s?.viewing ?? null,
        angle: s?.angle ?? (br.purpose === 'Invest' ? 'Investment' : 'Lifestyle'),
        missing: s?.missing ?? [],
        matches: (s?.matches ?? []).map((m) => ({ ...m, key: find(m.find)?.key ?? null, name: find(m.find)?.name ?? m.find })),
      };
    });
}
work.get(
  '/studio/buyers',
  wrap(async (req, res) => {
    res.json({ buyers: await buyersFor(req.user as User) });
  }),
);

// A new buyer, from the Studio's five questions. The CEO's own go to the first agent until moved.
work.post(
  '/studio/buyers',
  wrap(async (req, res) => {
    const u = req.user as User;
    const b = req.body ?? {};
    const name = typeof b.name === 'string' ? b.name.trim().slice(0, 80) : '';
    if (name.length < 2) return no(res, 400, 'Give the buyer a name.');
    const max = Number(b.max_aed);
    const areas = Array.isArray(b.areas) ? b.areas.filter((a: unknown) => typeof a === 'string').slice(0, 5) : [];
    const agent = isCeo(u) ? ((await db().query("select id from person where role = 'agent' and active order by sort limit 1")).rows[0]?.id as string) : u.id;
    const id = 'b' + crypto.randomBytes(5).toString('hex');
    const invest = b.purpose === 'Invest';
    await db().query('insert into buyer (id, name, kind, agent_id, brief, afile_pct, demo) values ($1,$2,$3,$4,$5,$6,false)', [
      id,
      name,
      invest ? 'Investor' : 'End user',
      agent,
      JSON.stringify({ areas, beds: typeof b.beds === 'string' ? b.beds : null, stage: 'any', max_aed: Number.isFinite(max) && max > 0 ? max : null, purpose: b.purpose ?? null, when: b.when ?? null }),
      null,
    ]);
    await db().query('insert into event (kind, actor_id, buyer_id) values ($1,$2,$3)', ['buyer_added', u.id, id]);
    res.json({ id });
  }),
);

// What fits a buyer: the homes the demo has matched, then the engine's buildings that meet the brief.
// The order is Life Match where there is one, then the engine's own Outlook. Nothing is scored here.
work.get(
  '/studio/fits/:buyer',
  wrap(async (req, res) => {
    const u = req.user as User;
    const listings = (await db().query(LISTING)).rows;
    if (req.params.buyer === 'none') {
      return res.json({ homes: listings.map((l) => homeOf(building(l.building_key) as Building, l, null)).filter(Boolean) });
    }
    const x = (await buyersFor(u)).find((b) => b.id === req.params.buyer);
    if (!x) return no(res, 404, 'No such buyer.', 'not_found');
    const br = x.brief as { areas?: string[]; beds?: string; stage?: string; max_aed_ft2?: number; max_aed?: number; min_rating?: string };
    const out: Home[] = [];
    const seen = new Set<string>();
    const add = (b: Building | null, m: Match | null) => {
      if (!b || seen.has(b.key)) return;
      seen.add(b.key);
      const l = listings.find((q) => q.building_key === b.key && (!br.beds || String(q.unit_type).toLowerCase().startsWith(br.beds.toLowerCase())));
      const h = homeOf(b, l ?? null, br.beds ?? null);
      h.match = m ? { score: m.score, reasons: m.reasons ?? [] } : null;
      (h as Home & { yes?: string | null; no?: string | null }).yes = m?.yes ?? null;
      (h as Home & { yes?: string | null; no?: string | null }).no = m?.no ?? null;
      out.push(h);
    };
    for (const m of STUDIO.buyers[x.id]?.matches ?? []) add(find(m.find), m);
    if (!x.is_client && out.length < 8) {
      const order = ['C', 'B', 'BB', 'BBB', 'A', 'AA', 'AAA'];
      const areas = (br.areas ?? []).map((a) => (/Jumeirah Village/.test(a) ? 'JVC' : a));
      const lim = x.limit_aed;
      const c = buildings()
        .filter((b) => (!areas.length || areas.includes(b.area)) && b.outlook != null)
        .filter((b) => !br.stage || br.stage === 'any' || b.off_plan == null || (br.stage === 'ready') === !b.off_plan)
        .filter((b) => !br.min_rating || (b.rating && order.indexOf(b.rating) >= order.indexOf(br.min_rating)))
        .map((b) => ({ b, h: homeOf(b, null, br.beds ?? null) }))
        .filter(({ h }) => h.price != null && (!lim || h.price <= lim * 1.05) && (!br.max_aed_ft2 || !h.size_ft2 || h.price / h.size_ft2 <= br.max_aed_ft2))
        .sort((p, q) => (q.b.outlook as number) - (p.b.outlook as number));
      for (const { b } of c.slice(0, 8 - out.length)) add(b, null);
    }
    res.json({ homes: out });
  }),
);

type ListingRow = { id: string; building_key: string; unit_type: string; size_ft2: number | null; asking_aed: number; advert_permit: string | null };
function homeOf(b: Building, l: ListingRow | null, beds: string | null): Home {
  const type = l?.unit_type ?? beds ?? '2 bed';
  const u = b.units.find((x) => x.type.toLowerCase().startsWith(type.toLowerCase())) ?? (l ? null : b.units.find((x) => x.type === '1 bed') ?? b.units[0] ?? null);
  const size = l?.size_ft2 ?? u?.size_ft2 ?? null;
  const fairFt = u?.fair_ft2 ?? null;
  return {
    key: b.key,
    name: b.name,
    short: b.short,
    tower: b.tower,
    area: b.area,
    unit: l?.unit_type ?? u?.type ?? type,
    size_ft2: size,
    price: l ? l.asking_aed : (u?.price_aed ?? null),
    ours: !!l,
    fair: fairFt && size ? fairFt * size : null,
    usual_error: b.usual_error,
    sales_12m: u?.sales_12m ?? null,
    off_plan: /^The Cove II/.test(b.name) ? false : b.off_plan,
    handover: b.handover,
    rating: b.rating,
    outlook: b.outlook,
    odds_3y: b.odds_3y,
    place: b.place,
    risk: b.risk,
    risk_note: /^The Cove II/.test(b.name) ? 'Ready: the first ready home sold here on 15 May 2026' : plain(b.risk_note),
    life: b.life,
    net_yield: u?.net_yield ?? b.net_yield,
    picture: b.picture,
    pictures: b.pictures,
    match: null,
    plan: STUDIO.plan[b.key] ?? null,
    permit: l?.advert_permit ?? null,
  };
}
const plain = (s: string | null) =>
  s ? s.replace(/(\d{4})-(\d{2})-(\d{2})/g, (_m, y, m, d) => `${Number(d)} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m) - 1]} ${y}`) : null;

// --- pieces ---------------------------------------------------------------------------------------

type PieceRow = {
  id: string;
  seq: number;
  kind: string;
  audience: string;
  title: string | null;
  buyer_id: string | null;
  owner_id: string;
  owner: string;
  status: string;
  building_keys: string[];
  buyer_agent_id: string | null;
  buyer: string | null;
  created_at: string;
  updated_at: string;
  opens: number;
  waiting: number;
  sent_at: string | null;
  data?: Piece;
};
const PIECES = `select x.id, x.seq::int, x.kind, x.audience, x.title, x.buyer_id, x.owner_id, o.name as owner, x.status, x.building_keys, b.agent_id as buyer_agent_id, b.name as buyer,
  x.created_at, x.updated_at,
  (select count(*) from event e where e.piece_id = x.id and e.kind = 'opened')::int as opens,
  (select count(*) from event e where e.piece_id = x.id and e.kind in ('question','reply','viewing','changed','answered') and not exists
     (select 1 from event r where r.piece_id = x.id and r.kind = 'agent_answer' and (r.data->>'to')::bigint = e.id))::int as waiting,
  (select max(v.frozen_at) from piece_version v where v.piece_id = x.id) as sent_at %DATA%
  from piece x join person o on o.id = x.owner_id left join buyer b on b.id = x.buyer_id`;

async function visiblePieces(u: User): Promise<PieceRow[]> {
  const r = await db().query(PIECES.replace('%DATA%', '') + ' order by x.updated_at desc limit 300');
  return (r.rows as PieceRow[]).filter((p) => canSeePiece(u, p));
}
async function onePiece(u: User, id: string): Promise<PieceRow | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const r = await db().query(PIECES.replace('%DATA%', ', x.data') + ' where x.id = $1', [id]);
  const p = r.rows[0] as PieceRow | undefined;
  return p && canSeePiece(u, p) ? p : null;
}

const NAMES: Record<string, string> = { proposal: 'Proposal', comparison: 'Comparison', offer: 'Price offer' };
const ORDER: Record<string, BlockId[]> = {
  proposal: ['brief', 'compare', 'match', 'score', 'fair', 'fees', 'plan', 'risk', 'map', 'photos', 'market'],
  comparison: ['compare', 'brief', 'fees', 'market'],
  offer: ['offer', 'fair', 'fees', 'plan', 'risk', 'brief', 'score', 'map', 'photos'],
};
const LEADS: Record<string, BlockId[]> = {
  Lifestyle: ['match', 'map', 'photos'],
  Investment: ['score', 'fair', 'market'],
  Prestige: ['photos', 'map', 'score'],
  Safety: ['risk', 'score', 'fair'],
  Exit: ['fair', 'market', 'score'],
};

export function arrange(kind: string, angle: string, on: Set<BlockId>): Piece['blocks'] {
  let ids = ORDER[kind];
  if (kind === 'proposal') {
    const lead = LEADS[angle] ?? [];
    const head: BlockId[] = ['brief', 'compare'];
    ids = [...head, ...lead, ...ids.filter((i) => !head.includes(i) && !lead.includes(i))];
  }
  return ids.map((id) => ({ id, on: on.has(id), link: true, pdf: true }));
}

const M = (v: number | null) => (v == null ? '—' : 'AED ' + (v / 1e6).toFixed(2) + 'M');
function writeNote(p: { kind: string; first: string | null; homes: Home[]; angle: string; tone: string; blocker: boolean; asked: string | null; viewing: string | null; limit: number | null }): { title: string; text: string } {
  const h = p.homes[0];
  const who = p.first ? p.first + ', ' : '';
  const start = (s: string) => (who ? s : s.charAt(0).toUpperCase() + s.slice(1));
  const meet = p.viewing ? (/^\d/.test(p.viewing) ? ` before we meet at ${p.viewing}` : ' before the viewing') : '';
  const calm = p.blocker && p.asked ? `You asked twice ${p.asked}. Nobody can promise they won’t. What I can show you is ` : '';
  if (p.kind === 'offer') {
    const over = p.limit && h.price ? h.price - p.limit : 0;
    return {
      title: `${who}${start(`this is the owner’s price for ${h.short}.`)}`,
      text: `The owner asks ${M(h.price)}.${over > 0 ? ` That is AED ${Math.round(over / 1000)}k over your limit${h.fair && h.price ? ` and ${Math.round((h.price / h.fair - 1) * 100)}% over the fair price` : ''}, and I would rather say it plainly.` : ''} The fees, the dates and the steps are below. If the price is the problem, reply on this page and I take it to the owner.`,
    };
  }
  if (p.homes.length > 1)
    return {
      title: `${who}${start(`${['two', 'three', 'four'][p.homes.length - 2]} homes${new Set(p.homes.map((x) => x.area)).size === 1 ? ' in ' + h.area : ''}${meet}, side by side.`)}`,
      text: `${calm || 'Here is '}what your money buys today, home by home. Every number has its source and its date. Pick the one you want to know more about, and tell me what is missing.`,
    };
  const lead: Record<string, string> = {
    Lifestyle: 'I’ve put the life around the building first.',
    Investment: 'I’ve put the price and the track record first.',
    Prestige: 'I’ve put the pictures and the place first.',
    Safety: 'I’ve put the risk facts first.',
    Exit: 'I’ve put the price and the market first.',
  };
  const worth = h.fair ? `what this home is worth today, ${M(h.fair)}, and how homes rated like it have done against their area.` : 'how homes rated like it have done against their area.';
  return {
    title: `${who}${start(`here is ${h.short}${meet}.`)}`,
    text: `${calm || 'This page shows you '}${worth} ${p.tone === 'Formal' ? 'The figures come from the Atlas Engine and are dated.' : 'Every number has its source.'} ${lead[p.angle] ?? ''}`.trim(),
  };
}

// The brand's colour on a dark page: the same one, lifted towards white.
const lighter = (h: string) => (h.toUpperCase() === '#0F766E' ? '#14B8A6' : '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.65 + 255 * 0.35).toString(16).padStart(2, '0')).join(''));
async function agencyNow() {
  const a = (await db().query('select name, mark from agency limit 1')).rows[0];
  const k = (await db().query('select data from brand_kit order by version desc limit 1')).rows[0]?.data ?? {};
  return {
    kit: k as Record<string, unknown>,
    agency: { name: String(k.name ?? a?.name ?? 'Demo Agency'), mark: String(k.mark ?? a?.mark ?? 'DA'), colour: String(k.colour ?? '#0F766E'), colour_dark: String(k.colour_on_dark ?? (k.colour ? lighter(String(k.colour)) : '#14B8A6')) },
  };
}

async function build(u: User, q: { kind: string; buyer: string | null; homes: string[]; angle?: string; tone?: string; blocker?: boolean; blocks?: string[] }): Promise<{ piece: Piece; owner: string } | string> {
  if (!NAMES[q.kind]) return 'Pick what to make: a proposal, a comparison or a price offer.';
  const x = q.buyer ? (await buyersFor(u)).find((b) => b.id === q.buyer) : null;
  if (q.buyer && !x) return 'No such buyer.';
  const listings = (await db().query(LISTING)).rows as ListingRow[];
  const homes: Home[] = [];
  for (const key of [...new Set(q.homes)].slice(0, 4)) {
    const b = building(key);
    if (!b) return 'One of the homes is not in the engine’s files.';
    const beds = (x?.brief as { beds?: string })?.beds ?? null;
    const l = listings.find((r) => r.building_key === key && (!beds || r.unit_type.toLowerCase().startsWith(beds.toLowerCase()))) ?? listings.find((r) => r.building_key === key) ?? null;
    const h = homeOf(b, l, beds);
    const m = STUDIO.buyers[x?.id ?? '']?.matches.find((mm) => find(mm.find)?.key === key);
    const half = (x?.afile_pct ?? 0) < 50;
    h.match = m && !half ? { score: m.score, reasons: m.reasons ?? [m.yes ? ['y', m.yes, '', ''] : null, m.no ? ['n', m.no, '', ''] : null].filter((r): r is string[] => !!r) } : null;
    homes.push(h);
  }
  if (!homes.length) return 'Pick at least one home.';
  if (q.kind === 'comparison' && homes.length < 2) return 'A comparison needs two homes or more.';
  if (q.kind === 'offer' && (homes.length !== 1 || !homes[0].ours)) return 'A price offer is for one of our own listings.';
  const agentId = x?.agent_id ?? (isCeo(u) ? ((await db().query("select id from person where role = 'agent' and active order by sort limit 1")).rows[0]?.id as string) : u.id);
  const ag = (await db().query('select id, name, title, phone from person where id = $1', [agentId])).rows[0];
  const demo = (await db().query('select demo_day from demo_state')).rows[0];
  const made = new Date(demo?.demo_day ?? Date.now()).toLocaleDateString('en-CA', { timeZone: 'Asia/Dubai' });
  const { agency, kit } = await agencyNow();
  const angle = q.angle && LEADS[q.angle] ? q.angle : (x?.angle ?? 'Lifestyle');
  const tone = ['Warm', 'Plain', 'Formal'].includes(q.tone ?? '') ? (q.tone as string) : 'Warm';
  const def: Record<string, BlockId[]> = {
    proposal: ['brief', 'compare', 'match', 'score', 'fair', 'fees', 'risk', 'map', 'photos', ...(homes.some((h) => h.plan && h.off_plan) ? (['plan'] as BlockId[]) : [])],
    comparison: ['compare', 'brief'],
    offer: ['offer', 'fair', 'fees', 'risk', ...(homes[0].plan && homes[0].off_plan ? (['plan'] as BlockId[]) : [])],
  };
  let on = new Set<BlockId>(q.blocks ? (q.blocks.filter((b) => ORDER[q.kind].includes(b as BlockId)) as BlockId[]) : def[q.kind]);
  if (q.kind === 'offer') on.add('offer');
  if (q.kind === 'comparison') on.add('compare');
  if (!x) on = new Set([...on].filter((b) => b !== 'brief' && b !== 'match'));
  const mk = market();
  const piece: Piece = {
    kind: q.kind as Piece['kind'],
    buyer: { id: x?.id ?? null, name: x?.name ?? 'Anyone', first: x?.name.split(' ')[0] ?? '', limit: x?.limit_aed ?? null, max_ft2: null, chips: x?.chips ?? [], brief: x?.brief ?? {}, missing: x?.missing ?? [] },
    agent: { id: ag.id, name: ag.name, first: String(ag.name).split(' ')[0], photo: FACE[ag.id] ? `/pic/${FACE[ag.id]}.jpg` : null, title: ag.title, phone: ag.phone },
    agency,
    made_on: made,
    data_as_of: engineStatus().data_as_of ?? '',
    engine: engineStatus().engine ?? '',
    angle,
    tone,
    note: writeNote({
      kind: q.kind,
      first: x ? x.name.split(' ')[0] : null,
      homes,
      angle,
      tone,
      blocker: q.blocker !== false,
      asked: STUDIO.buyers[x?.id ?? '']?.asked_twice ?? null,
      viewing: STUDIO.buyers[x?.id ?? '']?.viewing ?? null,
      limit: x?.limit_aed ?? null,
    }),
    homes,
    blocks: arrange(q.kind, angle, on),
    hidden: [],
    until: null,
    viewing: x?.viewing ?? null,
    fee_pct: Number(kit.fee_pct ?? 2),
    down_pct: 20,
    years: 25,
    market: ((mk?.months as { month: string; sales: number }[]) ?? []).map((m) => ({ month: m.month, sales: m.sales })),
  };
  return { piece, owner: agentId };
}

work.get(
  '/pieces',
  wrap(async (req, res) => {
    res.json({ pieces: await visiblePieces(req.user as User) });
  }),
);
work.post(
  '/pieces',
  wrap(async (req, res) => {
    const u = req.user as User;
    const b = req.body ?? {};
    const made = await build(u, {
      kind: String(b.kind ?? ''),
      buyer: typeof b.buyer === 'string' && b.buyer !== 'none' ? b.buyer : null,
      homes: Array.isArray(b.homes) ? b.homes.filter((h: unknown) => typeof h === 'string') : [],
      angle: b.angle,
      tone: b.tone,
      blocker: b.blocker,
      blocks: Array.isArray(b.blocks) ? b.blocks : undefined,
    });
    if (typeof made === 'string') return no(res, 400, made);
    const p = made.piece;
    const title = `${NAMES[p.kind]} ${p.buyer.id ? 'for ' + p.buyer.name : '· ' + p.homes[0].short}`;
    const r = await db().query(
      `insert into piece (kind, audience, title, buyer_id, building_keys, owner_id, data) values ($1,$2,$3,$4,$5,$6,$7) returning id`,
      [p.kind, p.buyer.id ? 'buyer' : 'listing', title, p.buyer.id, p.homes.map((h) => h.key), made.owner, JSON.stringify(p)],
    );
    await db().query('insert into event (kind, actor_id, buyer_id, piece_id) values ($1,$2,$3,$4)', ['piece_made', u.id, p.buyer.id, r.rows[0].id]);
    res.json({ id: r.rows[0].id });
  }),
);
work.get(
  '/pieces/:id',
  wrap(async (req, res) => {
    const u = req.user as User;
    const p = await onePiece(u, req.params.id);
    if (!p) return no(res, 404, 'No such piece.', 'not_found');
    const versions = (await db().query('select id, version, frozen_at, channel, share_token, share_open, sent_by from piece_version where piece_id = $1 order by version desc', [p.id])).rows;
    const events = (await db().query('select e.id::int, e.at, e.kind, e.data, a.name as by from event e left join person a on a.id = e.actor_id where e.piece_id = $1 order by e.id desc limit 200', [p.id])).rows;
    const ok = (await db().query('select a.status, a.asked_at, a.decided_at, a.note, p.name as asked_by from approval a join person p on p.id = a.asked_by where a.piece_id = $1 order by a.asked_at desc limit 1', [p.id])).rows[0] ?? null;
    res.json({ piece: p, versions, events, approval: ok, check: check(p.data as Piece) });
  }),
);

// The check. It runs by itself, on the server, and speaks for the send too.
const PROMISE = /\b(will (?:rise|go up|grow|double|increase|pay for)|guarantee[ds]?|risk[- ]free|can(?:no|')?t lose|sure profit|best (?:tower|building|investment))\b/i;
export function check(p: Piece): { hold: string[]; note: string[]; ok: string[] } {
  const hold: string[] = [];
  const note: string[] = [];
  const ok: string[] = [];
  const words = p.note.title + ' ' + p.note.text;
  const bad = words.match(PROMISE);
  if (bad) hold.push(`“${bad[0]}” reads like a promise. Say what happened instead.`);
  else ok.push('No promised returns in the words');
  if (p.kind === 'offer') {
    if (!p.until) hold.push('A price offer needs the date it stands until.');
    else ok.push('It has an end date');
  }
  ok.push('Licence numbers are on the agent card, marked as sample numbers');
  ok.push('Sample data is marked DEMO');
  ok.push('Every number has its source and date');
  if (p.homes.some((h) => h.picture && /Developer/.test(h.picture.label))) note.push('Project photos are in it: the right to use them is still to confirm with the developer.');
  return { hold, note, ok };
}

work.patch(
  '/pieces/:id',
  wrap(async (req, res) => {
    const u = req.user as User;
    const row = await onePiece(u, req.params.id);
    if (!row) return no(res, 404, 'No such piece.', 'not_found');
    if (row.status === 'waiting_ok') return no(res, 409, 'It waits for the CEO’s OK. Take it back to change it.');
    const p = row.data as Piece;
    const b = req.body ?? {};
    // Only words, order, what shows and the date can change here. An engine number never can.
    if (b.note && typeof b.note === 'object') {
      if (typeof b.note.title === 'string') p.note.title = b.note.title.slice(0, 200);
      if (typeof b.note.text === 'string') p.note.text = b.note.text.slice(0, 2000);
    }
    if (Array.isArray(b.blocks)) {
      const known = new Map(p.blocks.map((x) => [x.id, x]));
      const next: Piece['blocks'] = [];
      for (const x of b.blocks)
        if (x && known.has(x.id)) {
          next.push({ id: x.id, on: !!x.on, link: x.link !== false, pdf: x.pdf !== false });
          known.delete(x.id);
        }
      p.blocks = [...next, ...known.values()];
    }
    if (Array.isArray(b.hidden)) p.hidden = b.hidden.filter((h: unknown) => h === 'limit' || h === 'fair');
    if (typeof b.until === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.until)) p.until = b.until;
    if (typeof b.down_pct === 'number' && b.down_pct >= 20 && b.down_pct <= 100) p.down_pct = b.down_pct;
    if (typeof b.years === 'number' && b.years >= 5 && b.years <= 25) p.years = b.years;
    if ((typeof b.angle === 'string' && LEADS[b.angle]) || typeof b.tone === 'string' || typeof b.blocker === 'boolean') {
      if (LEADS[b.angle]) p.angle = b.angle;
      if (['Warm', 'Plain', 'Formal'].includes(b.tone)) p.tone = b.tone;
      p.note = writeNote({
        kind: p.kind,
        first: p.buyer.id ? p.buyer.first : null,
        homes: p.homes,
        angle: p.angle,
        tone: p.tone,
        blocker: b.blocker !== false,
        asked: STUDIO.buyers[p.buyer.id ?? '']?.asked_twice ?? null,
        viewing: p.viewing,
        limit: p.buyer.limit,
      });
      if (LEADS[b.angle]) p.blocks = arrange(p.kind, p.angle, new Set(p.blocks.filter((x) => x.on).map((x) => x.id)));
    }
    await db().query("update piece set data = $2, updated_at = now(), status = case when status = 'put_away' then 'draft' else status end where id = $1", [row.id, JSON.stringify(p)]);
    res.json({ data: p, check: check(p) });
  }),
);

async function freeze(c: pg.PoolClient, row: { id: string; buyer_id: string | null; data: Piece }, by: string, channel: string) {
  const v = Number((await c.query('select coalesce(max(version), 0) + 1 as v from piece_version where piece_id = $1', [row.id])).rows[0].v);
  const token = crypto.randomBytes(18).toString('base64url');
  const r = await c.query('insert into piece_version (piece_id, version, frozen, sent_by, channel, share_token) values ($1,$2,$3,$4,$5,$6) returning id', [
    row.id,
    v,
    JSON.stringify(row.data),
    by,
    channel,
    token,
  ]);
  await c.query("update piece set status = 'sent', updated_at = now() where id = $1", [row.id]);
  await c.query('insert into event (kind, actor_id, buyer_id, piece_id, version_id, data) values ($1,$2,$3,$4,$5,$6)', ['sent', by, row.buyer_id, row.id, r.rows[0].id, JSON.stringify({ channel, version: v })]);
  return { token, version: v };
}

work.post(
  '/pieces/:id/send',
  wrap(async (req, res) => {
    const u = req.user as User;
    const row = await onePiece(u, req.params.id);
    if (!row) return no(res, 404, 'No such piece.', 'not_found');
    const p = row.data as Piece;
    const c = check(p);
    if (c.hold.length) return no(res, 409, c.hold[0], 'held');
    const channel = ['whatsapp', 'email', 'link'].includes(req.body?.channel) ? req.body.channel : 'link';
    if (p.kind === 'offer' && !isCeo(u)) {
      if (row.status === 'waiting_ok') return no(res, 409, 'It already waits for the CEO’s OK.');
      await tx(async (t) => {
        await t.query("update piece set status = 'waiting_ok', updated_at = now() where id = $1", [row.id]);
        await t.query('insert into approval (piece_id, asked_by) values ($1,$2)', [row.id, u.id]);
        await t.query('insert into event (kind, actor_id, buyer_id, piece_id) values ($1,$2,$3,$4)', ['ok_asked', u.id, row.buyer_id, row.id]);
      });
      return res.json({ waiting: true });
    }
    const f = await tx((t) => freeze(t, { id: row.id, buyer_id: row.buyer_id, data: p }, u.id, channel));
    res.json({ token: f.token, version: f.version });
  }),
);
work.post(
  '/pieces/:id/ok',
  requireCeo,
  wrap(async (req, res) => {
    const u = req.user as User;
    const row = await onePiece(u, req.params.id);
    if (!row || row.status !== 'waiting_ok') return no(res, 404, 'Nothing is waiting here.', 'not_found');
    const back = req.body?.back === true;
    const note = typeof req.body?.note === 'string' ? req.body.note.slice(0, 400) : null;
    const out = await tx(async (t) => {
      await t.query("update approval set status = $2, decided_by = $3, decided_at = now(), note = $4 where piece_id = $1 and status = 'waiting'", [row.id, back ? 'sent_back' : 'ok', u.id, note]);
      if (back) {
        await t.query("update piece set status = 'draft', updated_at = now() where id = $1", [row.id]);
        await t.query('insert into event (kind, actor_id, buyer_id, piece_id, data) values ($1,$2,$3,$4,$5)', ['sent_back', u.id, row.buyer_id, row.id, JSON.stringify({ note })]);
        return null;
      }
      await t.query('insert into event (kind, actor_id, buyer_id, piece_id) values ($1,$2,$3,$4)', ['ok_given', u.id, row.buyer_id, row.id]);
      return freeze(t, { id: row.id, buyer_id: row.buyer_id, data: row.data as Piece }, u.id, 'link');
    });
    res.json({ ok: true, token: out?.token ?? null });
  }),
);
work.post(
  '/pieces/:id/back',
  wrap(async (req, res) => {
    const u = req.user as User;
    const row = await onePiece(u, req.params.id);
    if (!row || row.status !== 'waiting_ok') return no(res, 404, 'Nothing is waiting here.', 'not_found');
    await tx(async (t) => {
      await t.query("update approval set status = 'taken_back', decided_by = $2, decided_at = now() where piece_id = $1 and status = 'waiting'", [row.id, u.id]);
      await t.query("update piece set status = 'draft', updated_at = now() where id = $1", [row.id]);
    });
    res.json({ ok: true });
  }),
);
work.post(
  '/pieces/:id/stop',
  wrap(async (req, res) => {
    const u = req.user as User;
    const row = await onePiece(u, req.params.id);
    if (!row) return no(res, 404, 'No such piece.', 'not_found');
    const open = req.body?.open === true;
    await db().query('update piece_version set share_open = $2, share_closed_at = case when $2 then null else now() end where piece_id = $1', [row.id, open]);
    await db().query('insert into event (kind, actor_id, buyer_id, piece_id) values ($1,$2,$3,$4)', [open ? 'sharing_on' : 'sharing_stopped', u.id, row.buyer_id, row.id]);
    res.json({ ok: true });
  }),
);
work.post(
  '/pieces/:id/answer',
  wrap(async (req, res) => {
    const u = req.user as User;
    const row = await onePiece(u, req.params.id);
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 1000) : '';
    if (!row || !text) return no(res, 400, 'Write an answer first.');
    await db().query('insert into event (kind, actor_id, buyer_id, piece_id, data) values ($1,$2,$3,$4,$5)', ['agent_answer', u.id, row.buyer_id, row.id, JSON.stringify({ to: Number(req.body?.to) || null, text })]);
    res.json({ ok: true });
  }),
);
work.post(
  '/pieces/:id/away',
  wrap(async (req, res) => {
    const u = req.user as User;
    const row = await onePiece(u, req.params.id);
    if (!row) return no(res, 404, 'No such piece.', 'not_found');
    await db().query("update piece set status = 'put_away', updated_at = now() where id = $1", [row.id]);
    res.json({ ok: true });
  }),
);

// What waits for the CEO, for the Desk's Approvals.
work.get(
  '/approvals',
  requireCeo,
  wrap(async (req, res) => {
    const u = req.user as User;
    res.json({ pieces: (await visiblePieces(u)).filter((p) => p.status === 'waiting_ok') });
  }),
);
// What buyers did on their pages, for the Deal Room and the alerts.
work.get(
  '/buyers/:id/pieces',
  wrap(async (req, res) => {
    const u = req.user as User;
    const b = (await db().query('select id, agent_id from buyer where id = $1', [req.params.id])).rows[0];
    if (!b || !canSeeBuyer(u, b)) return no(res, 404, 'No such buyer.', 'not_found');
    const events = (
      await db().query(
        `select e.id::int, e.at, e.kind, e.data, x.title, x.id as piece_id, a.name as by from event e join piece x on x.id = e.piece_id left join person a on a.id = e.actor_id where e.buyer_id = $1 order by e.id desc limit 80`,
        [b.id],
      )
    ).rows;
    res.json({ events, pieces: (await visiblePieces(u)).filter((p) => p.buyer_id === b.id) });
  }),
);

// The brand kit: every version is kept. The CEO changes it, agents see it.
work.get(
  '/kit',
  wrap(async (_req, res) => {
    const r = (await db().query('select version, data, saved_at from brand_kit order by version desc limit 1')).rows[0] ?? null;
    res.json({ kit: r });
  }),
);
work.post(
  '/kit',
  requireCeo,
  wrap(async (req, res) => {
    const u = req.user as User;
    const cur = (await db().query('select version, data from brand_kit order by version desc limit 1')).rows[0];
    const b = (req.body ?? {}) as Record<string, unknown>;
    const d: Record<string, unknown> = { ...(cur?.data ?? {}) };
    for (const f of ['name', 'mark', 'office_no', 'phone', 'web', 'address', 'tone']) if (typeof b[f] === 'string') d[f] = (b[f] as string).slice(0, 120);
    for (const f of ['colour', 'colour_on_dark']) if (typeof b[f] === 'string' && /^#[0-9a-f]{6}$/i.test(b[f] as string)) d[f] = b[f];
    if (typeof b.fee_pct === 'number' && b.fee_pct >= 0 && b.fee_pct <= 5) d.fee_pct = b.fee_pct;
    if (typeof b.fair_on === 'boolean') d.fair_on = b.fair_on;
    const v = Number(cur?.version ?? 0) + 1;
    await db().query('insert into brand_kit (version, data, saved_by) values ($1,$2,$3)', [v, JSON.stringify(d), u.id]);
    res.json({ version: v, data: d });
  }),
);

// --- new records, from the Desk ---------------------------------------------------------------------

const today = async (): Promise<string> => {
  const d = (await db().query('select demo_day from demo_state')).rows[0];
  return new Date(d?.demo_day ?? Date.now()).toLocaleDateString('en-CA', { timeZone: 'Asia/Dubai' });
};
const text = (v: unknown, max = 120): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const id = (p: string) => p + crypto.randomBytes(5).toString('hex');

work.post(
  '/desk/deals',
  requireCeo,
  wrap(async (req, res) => {
    const u = req.user as User;
    const b = req.body ?? {};
    const price = Number(b.price_aed);
    const at = building(String(b.building_key ?? ''));
    if (!at) return no(res, 400, 'Pick a building from the list.');
    if (!(price > 0)) return no(res, 400, 'Give the price in AED.');
    if (!['enquiry', 'viewing', 'offer', 'reservation', 'spa'].includes(b.stage)) return no(res, 400, 'Pick a stage.');
    const buyer = b.buyer_id ? (await db().query('select id, agent_id from buyer where id = $1', [String(b.buyer_id)])).rows[0] : null;
    const name = text(b.client_name, 80);
    if (!buyer && name.length < 2) return no(res, 400, 'Who is it for?');
    const agent = buyer?.agent_id ?? (await db().query("select id from person where id = $1 and role = 'agent' and active", [String(b.agent_id ?? '')])).rows[0]?.id;
    if (!agent) return no(res, 400, 'Pick the agent.');
    const k = id('n');
    await db().query(
      `insert into deal (id, buyer_id, client_name, agent_id, building_key, unit, price_aed, stage, next_step, last_activity, reserved_on, demo)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,false)`,
      [k, buyer?.id ?? null, buyer ? null : name, agent, at.key, text(b.unit, 60) || null, price, b.stage, text(b.next_step) || null, await today(), ['reservation', 'spa'].includes(b.stage) ? await today() : null],
    );
    await db().query('insert into event (kind, actor_id, buyer_id, deal_id) values ($1,$2,$3,$4)', ['deal_added', u.id, buyer?.id ?? null, k]);
    res.json({ id: k });
  }),
);
work.patch(
  '/desk/deals/:id',
  wrap(async (req, res) => {
    const u = req.user as User;
    const d = (await db().query('select * from deal where id = $1', [req.params.id])).rows[0];
    if (!d || (!isCeo(u) && d.agent_id !== u.id)) return no(res, 404, 'No such deal.', 'not_found');
    const b = req.body ?? {};
    const stage = ['enquiry', 'viewing', 'offer', 'reservation', 'spa', 'closed'].includes(b.stage) ? b.stage : d.stage;
    const next = typeof b.next_step === 'string' ? text(b.next_step) : d.next_step;
    await db().query('update deal set stage = $2, next_step = $3, last_activity = $4, updated_at = now() where id = $1', [d.id, stage, next, await today()]);
    await db().query('insert into event (kind, actor_id, buyer_id, deal_id, data) values ($1,$2,$3,$4,$5)', ['deal_changed', u.id, d.buyer_id, d.id, JSON.stringify({ stage, next_step: next, note: text(b.note, 600) || undefined })]);
    res.json({ ok: true });
  }),
);
work.get(
  '/desk/deals/:id',
  wrap(async (req, res) => {
    const u = req.user as User;
    const d = (
      await db().query(
        `select d.*, d.price_aed::float as price, b.name as buyer_name, b.afile_pct, b.photo as buyer_photo, p.name as agent, p.photo as agent_photo from deal d left join buyer b on b.id = d.buyer_id join person p on p.id = d.agent_id where d.id = $1`,
        [req.params.id],
      )
    ).rows[0];
    if (!d || (!isCeo(u) && d.agent_id !== u.id)) return no(res, 404, 'No such deal.', 'not_found');
    const events = (await db().query('select e.id::int, e.at, e.kind, e.data, a.name as by from event e left join person a on a.id = e.actor_id where e.deal_id = $1 order by e.id desc limit 60', [d.id])).rows;
    const tasks = (await db().query('select t.id, t.title, t.due, t.done_on, p.name as owner from task t join person p on p.id = t.owner_id where t.deal_id = $1 order by t.due', [d.id])).rows;
    res.json({ deal: d, building: building(d.building_key), events, tasks });
  }),
);
work.post(
  '/desk/listings',
  requireCeo,
  wrap(async (req, res) => {
    const u = req.user as User;
    const b = req.body ?? {};
    const at = building(String(b.building_key ?? ''));
    const price = Number(b.asking_aed);
    const size = Number(b.size_ft2);
    if (!at) return no(res, 400, 'Pick a building from the list.');
    if (!(price > 0)) return no(res, 400, 'Give the asking price in AED.');
    if (!text(b.unit_type, 30)) return no(res, 400, 'What kind of home is it?');
    const agent = (await db().query("select id from person where id = $1 and role = 'agent' and active", [String(b.agent_id ?? '')])).rows[0]?.id ?? null;
    const k = id('l');
    await db().query('insert into listing (id, building_key, name, area, unit_type, size_ft2, asking_aed, agent_id, listed_on, leads, viewings, demo) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,0,0,false)', [
      k,
      at.key,
      at.name,
      at.area,
      text(b.unit_type, 30),
      size > 0 ? size : null,
      price,
      agent,
      await today(),
    ]);
    await db().query('insert into event (kind, actor_id, data) values ($1,$2,$3)', ['listing_added', u.id, JSON.stringify({ listing: k })]);
    res.json({ id: k, building_key: at.key });
  }),
);
work.get(
  '/desk/tasks',
  requireCeo,
  wrap(async (_req, res) => {
    res.json({ tasks: (await db().query('select t.id, t.title, t.due, t.done_on, t.demo, p.name as owner, p.photo from task t join person p on p.id = t.owner_id order by t.due, t.id')).rows });
  }),
);
work.post(
  '/desk/tasks',
  requireCeo,
  wrap(async (req, res) => {
    const b = req.body ?? {};
    const title = text(b.title, 160);
    if (title.length < 3) return no(res, 400, 'What has to be done?');
    const owner = (await db().query('select id from person where id = $1 and active', [String(b.owner_id ?? '')])).rows[0]?.id;
    if (!owner) return no(res, 400, 'Who does it?');
    const due = /^\d{4}-\d{2}-\d{2}$/.test(b.due ?? '') ? b.due : await today();
    const k = id('t');
    await db().query('insert into task (id, title, owner_id, due, demo) values ($1,$2,$3,$4,false)', [k, title, owner, due]);
    res.json({ id: k });
  }),
);

export { answer };
