import fs from 'node:fs';
import path from 'node:path';
import { config } from './config';
import { engineStatus } from './engine';

// Every building the engine knows, put together from the engine's published files. Nothing is worked
// out here except a change of unit (a square metre into a square foot) and a price that is the engine's
// own price per foot times a home's size. What the engine has not published stays empty.

const FT = 10.7639;

export type UnitType = {
  type: string;
  size_ft2: number | null;
  price_aed: number | null;
  price_ft2: number | null;
  fair_ft2: number | null;
  reading: string | null;
  sales_12m: number | null;
  leases_12m: number | null;
  gross_yield: number | null;
  net_yield: number | null;
};

export type Building = {
  key: string;
  name: string;
  short: string;
  tower: string | null;
  project: string | null;
  project_no: string | null;
  area: string;
  area_id: string;
  developer: string | null;
  off_plan: boolean | null;
  handover: string | null;
  pct_built: number | null;
  late: string | null;
  rating: string | null;
  outlook: number | null;
  odds_1y: number | null;
  odds_3y: number | null;
  odds_dubai_3y: number | null;
  sales_6m: number | null;
  timing: string | null;
  risk: string | null;
  risk_note: string | null;
  place: { rank: number; of: number; fifth: string } | null;
  life: { places: number | null; brands: number | null; beach_km: number | null; schools: number | null; rank: number | null };
  sale_ft2: number | null;
  fair_ft2: number | null;
  usual_error: number | null;
  charge_ft2: number | null;
  charge_source: string | null;
  net_yield: number | null;
  sales_12m: number | null;
  homes: number | null;
  units: UnitType[];
  picture: { src: string; label: string } | null;
  pictures: { src: string; label: string; name: string }[];
};

type Row = Record<string, unknown>;
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);
const read = (f: string): Row => JSON.parse(fs.readFileSync(path.join(config.engineDir, f), 'utf8')) as Row;

const AREA: Record<string, string> = { creek: 'Creek Island', bb: 'Business Bay', jvc: 'JVC' };
const FIFTH = ['Top fifth', 'Second fifth', 'Middle fifth', 'Fourth fifth', 'Bottom fifth'];

// Pictures from the projects' own books, as on the approved boards. Everything else comes from data/photos.
const P = (id: string) => `/pic/${id}.jpg`;
const DEV = 'Developer’s image';
const CREEK_BOOK = [
  { src: P('4913a4015cade35e9c175d5727dcbebf'), label: DEV, name: 'The park' },
  { src: P('5c9560eac336d6c96bcd83bdecb8d18b'), label: DEV, name: 'The marina' },
  { src: P('679bc3cf793a5aad3b8ff3b27c8dbd4a'), label: DEV, name: 'The island' },
];
const BOOK: { test: RegExp; cover: string; more: { src: string; label: string; name: string }[] }[] = [
  {
    test: /^Creek Waters 2/i,
    cover: '2752bd9fb850775dead1d5b8e20111c2',
    more: [
      { src: P('8f36b4dd604627fbbb5e498084bc428c'), label: DEV, name: 'The towers' },
      { src: P('8c9f60c6a4b61023a0f2f8661418f93c'), label: DEV, name: 'The promenade' },
      { src: P('14fbad4ef3b324de8449394028f4b7d0'), label: DEV, name: 'The pool' },
      { src: P('3226a72cd2392ab4e3811ad1d409288f'), label: DEV, name: 'The podium' },
      ...CREEK_BOOK,
    ],
  },
  {
    test: /^The Cove II/i,
    cover: 'fa3804ab1ff7f28f2ee307995afb84a2',
    more: [
      { src: P('0f689fd46f1db90c3edb926dce639bbb'), label: DEV, name: 'The pool' },
      { src: P('18f8d26bd4e7197fcbe2dc6d66638444'), label: DEV, name: 'From the water' },
      { src: P('42887507c990a2fca055107f16013a49'), label: DEV, name: 'The quay' },
      ...CREEK_BOOK,
    ],
  },
  {
    test: /^Harbour Gate/i,
    cover: '0ac247bdd69adc1e489a08230f79dcf8',
    more: [{ src: P('cdbd1a3241a7e00d4d7d6e0bdb6e8329'), label: DEV, name: 'From the park' }, ...CREEK_BOOK].filter((x) => !x.src.includes('cdbd1a32')),
  },
  {
    test: /^Creek Horizon/i,
    cover: '3c499bb032fe194041e3129d846b2481',
    more: [
      { src: P('133a28f2c67738d966e82f5bb20819f7'), label: DEV, name: 'The towers' },
      { src: P('0ae93e348d4d978ef220cce06cce5c7a'), label: DEV, name: 'From the park' },
      ...CREEK_BOOK,
    ],
  },
];

function life(why: string | null) {
  const g = (re: RegExp) => {
    const m = why?.match(re);
    return m ? Number(m[1]) : null;
  };
  // The metro is left out: the nearest station to the island is not open yet, and the engine does not
  // say which stations it counts.
  return {
    places: g(/(\d+) shops?,/),
    brands: g(/(\d+) chain brands?/),
    beach_km: g(/beach ([\d.]+) km/),
    schools: g(/(\d+) schools?/),
  };
}

// The engine writes names as the register does. The boards write them for people: no capitals throughout,
// no developer tacked on (kept where the name is only that: "One by Binghatti").
const KEEP_BY = /^(One by Binghatti|The Pad by Omniyat|UPSIDE Living by SRG|Regalia By Deyaar|The Opus By Omniyat|Avarra by Palace)$/i;
const SHORTS = new Set(['VYB', 'MAG', 'AG', 'JVC', 'DCR', 'SRG', 'SLS', 'DAMAC']);
export function cleanName(raw: string): string {
  let n = raw.trim();
  if (/^DCR (North|South)/.test(n)) n = n.replace(/^DCR (North|South)/, 'Creek Residence $1');
  if (KEEP_BY.test(n)) return n.replace(/\bBy\b/, 'by');
  n = n.replace(/\s+By\s+.+$/i, '');
  if (n === n.toUpperCase() && /[A-Z]{3}/.test(n))
    n = n
      .split(' ')
      .map((w, i) => (SHORTS.has(w) || /\d/.test(w) || w.length === 1 ? w : i && /^(AT|OF|THE|AND)$/.test(w) ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase()))
      .join(' ');
  return n.replace(/\b(Ii|Iii|Iv|Vi)\b/g, (x) => x.toUpperCase());
}

let all: Building[] | null = null;
let byKey = new Map<string, Building>();

export function buildings(): Building[] {
  if (all) return all;
  const ok = new Set(engineStatus().files.filter((f) => f.ok).map((f) => f.file));
  const need = ['engine-outlook.json', 'engine-parts.json'];
  if (!need.every((f) => ok.has(f))) return [];

  const parts = (read('engine-parts.json').buildings as Row[]) || [];
  const looks = new Map<string, Row>();
  const place = new Map<string, { rank: number; of: number; fifth: string }>();
  for (const a of read('engine-outlook.json').areas as Row[]) {
    const bs = a.buildings as Row[];
    for (const b of bs) looks.set(b.engine_building_key as string, b);
    const rated = bs.filter((b) => num(b.outlook) !== null).sort((x, y) => (y.outlook as number) - (x.outlook as number));
    rated.forEach((b, i) =>
      place.set(b.engine_building_key as string, { rank: i + 1, of: rated.length, fifth: FIFTH[Math.min(4, Math.floor((i / rated.length) * 5))] }),
    );
  }

  const maps = new Map<string, Row>();
  for (const f of ok)
    if (f.endsWith('-map.geojson'))
      for (const ft of (read(f).features as { properties: Row }[]) || []) {
        const k = str(ft.properties?.engine_building_key);
        if (k) maps.set(k, ft.properties);
      }

  // The engine's table of prices by project and by type of home.
  const projects = new Map<string, Row>();
  const units = new Map<string, UnitType[]>();
  if (ok.has('engine-v4.json')) {
    const v = read('engine-v4.json');
    const pc = v.columns as string[];
    for (const r of v.projects as unknown[][]) projects.set(String(r[0]), Object.fromEntries(pc.map((c, i) => [c, r[i]])));
    const uc = v.unit_columns as string[];
    for (const r of v.units as unknown[][]) {
      const u = Object.fromEntries(uc.map((c, i) => [c, r[i]])) as Row;
      const t = String(u.type);
      const list = units.get(String(u.project_number)) || [];
      const m2 = (x: unknown) => (num(x) === null ? null : (x as number) / FT);
      list.push({
        type: /^studio/i.test(t) ? 'Studio' : t.replace(/^(\d)BR(\+?)$/, '$1 bed$2'),
        size_ft2: num(u.size_m2) === null ? null : (u.size_m2 as number) * FT,
        price_aed: num(u.price_aed),
        price_ft2: m2(u.aed_m2),
        fair_ft2: m2(u.fair_aed_m2),
        reading: str(u.value_reading),
        sales_12m: num(u.sales_12m),
        leases_12m: num(u.type_leases_12m),
        gross_yield: num(u.gross_yield),
        net_yield: num(u.net_yield),
      });
      units.set(String(u.project_number), list);
    }
  }

  type Pho = Record<string, Record<string, { f: string; src: string }>>;
  let pho: Pho = {};
  try {
    pho = JSON.parse(fs.readFileSync(path.join(config.dataDir, 'photos', 'index.json'), 'utf8')) as Pho;
  } catch {
    pho = {};
  }

  all = parts.map((p): Building => {
    const key = p.engine_building_key as string;
    const name = cleanName(String(p.name));
    const o = looks.get(key) || {};
    const m = maps.get(key) || {};
    const pn = p.dld_project_no == null ? null : String(p.dld_project_no);
    const pr = (pn && projects.get(pn)) || {};
    const area = p.area as string;
    const tower = name.match(/\b((?:Tower|Building|Bldg)\s+[\w-]+)$/i)?.[1] ?? null;
    const short = name.replace(/\s+(?:Tower|Building|Bldg)(?:\s+[\w-]+)?$/i, '').trim() || name;
    const book = area === 'creek' ? BOOK.find((b) => b.test.test(name)) : undefined;
    const ci = pho.ci || {};
    const ciName = area === 'creek' ? Object.keys(ci).filter((k) => name.toLowerCase().startsWith(k.toLowerCase())).sort((a, b) => b.length - a.length)[0] : undefined;
    const own = area === 'creek' ? (ciName ? ci[ciName] : undefined) : pn ? pho[area]?.[pn] : undefined;
    const cover = book
      ? { src: P(book.cover), label: DEV }
      : own
        ? { src: '/ph/' + own.f, label: own.src === 'ai' ? 'Made picture' : DEV }
        : null;
    const status = str(pr.model);
    return {
      key,
      name,
      short,
      tower,
      project: str(pr.name),
      project_no: pn,
      area: AREA[area] ?? area,
      area_id: area,
      developer: str(pr.developer) ?? str(m.developer_name),
      off_plan: status ? status === 'off-plan' : null,
      handover: str(pr.handover),
      pct_built: num(pr.pct_built),
      late: str(pr.late_flag),
      rating: str(o.rating_v3),
      outlook: num(o.outlook),
      odds_1y: num(o.odds_beat_area_1y_pct),
      odds_3y: num(o.odds_beat_area_3y_pct),
      odds_dubai_3y: num(o.odds_beat_dubai_3y_pct),
      sales_6m: num(o.n6),
      timing: str(o.timing_v3),
      risk: str(o.risk) ?? str(m.risk),
      risk_note: str(m.risk_note),
      place: place.get(key) ?? null,
      life: { ...life(str(o.life_why)), rank: num(o.life_in_area) },
      sale_ft2: num(pr.sale_aed_m2) === null ? null : (pr.sale_aed_m2 as number) / FT,
      fair_ft2: num(pr.fair_aed_m2) === null ? null : (pr.fair_aed_m2 as number) / FT,
      usual_error: num(pr.usual_error),
      charge_ft2: num(pr.charge_aed_m2) === null ? null : (pr.charge_aed_m2 as number) / FT,
      charge_source: str(pr.charge_source),
      net_yield: num(pr.net_yield),
      sales_12m: num(pr.sales_12m),
      homes: num(pr.homes_in_register),
      units: (pn && units.get(pn)) || [],
      picture: cover,
      pictures: [...(cover ? [{ ...cover, name: 'The building' }] : []), ...(book?.more ?? [])],
    };
  });
  byKey = new Map(all.map((b) => [b.key, b]));
  return all;
}

export function building(key: string): Building | null {
  buildings();
  return byKey.get(key) ?? null;
}

export function towersOf(b: Building): { key: string; name: string; tower: string }[] {
  return buildings()
    .filter((x) => x.area_id === b.area_id && x.tower && x.short === b.short)
    .map((x) => ({ key: x.key, name: x.name, tower: x.tower as string }));
}

// What the home on a card needs, for all of them at once.
export function shelf() {
  return buildings().map((b) => ({
    key: b.key,
    name: b.name,
    short: b.short,
    tower: b.tower,
    area: b.area,
    rating: b.rating,
    outlook: b.outlook,
    picture: b.picture,
    off_plan: b.off_plan,
    unit: (() => {
      const u = b.units.find((x) => x.type === '2 bed') ?? b.units.find((x) => x.type === '1 bed') ?? b.units[0];
      return u?.price_aed ? { type: u.type, price_aed: u.price_aed } : null;
    })(),
  }));
}

// Dubai's flat sales month by month and the three areas, as the engine published them.
export function market() {
  if (!engineStatus().files.some((f) => f.file === 'engine-today.json' && f.ok)) return null;
  const t = read('engine-today.json');
  const y = t.yesterday as Row;
  return { data_as_of: t.data_as_of, months: y.months, last_3_months: y.last_3_months, areas: y.engine_areas };
}
