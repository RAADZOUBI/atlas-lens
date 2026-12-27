import fs from 'node:fs';
import path from 'node:path';
import type { Project, UnitType } from '../shared/types';
import { building, buildings, cleanName } from './buildings';
import { config } from './config';
import { engineStatus } from './engine';

// The market's book: every project the engine publishes (2,625 in Dubai), its developer, its homes by type, its
// pictures and its handover, read from the engine's files. Nothing is worked out here but units (a square metre to a
// square foot) and counts of what is in the files.

const FT = 10.7639;
type Row = Record<string, unknown>;
const whole = (v: number | null) => (v === null ? null : Math.round(v));
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);
const read = (f: string): Row => JSON.parse(fs.readFileSync(path.join(config.engineDir, f), 'utf8')) as Row;
const m2 = (v: unknown) => (num(v) === null ? null : (v as number) / FT);

const AREA_NAME: Record<string, string> = { 'al khairan first': 'Creek Island', 'al barsha south fourth': 'JVC', 'business bay': 'Business Bay' };
export const areaName = (a: string | null): string => (a ? AREA_NAME[a.toLowerCase()] ?? a : '—');

export type { Project } from '../shared/types';
let all: Project[] | null = null;
let byKey = new Map<string, Project>();
const nice = (n: string) => cleanName(n).replace(/\s+-\s+/g, ' ');

/** One call on a page. Outlook leads until the decision on 10 Jan 2027: where the Lens's own line opens with another
 *  call than Outlook's, Outlook's stands and the Lens's reason stands beside it. The Engine page does the same (`saidOf`). */
export function oneCall(line: string | null, outlook: string | null): string | null {
  if (!line || !outlook || /^(Buy|Hold|Wait)\b/.exec(line)?.[1] === outlook) return line;
  return `Outlook says ${outlook}. The Lens notes: ${line.slice(line.indexOf(':') + 1).trim()}`;
}

export function projects(): Project[] {
  if (all) return all;
  const ok = new Set(engineStatus().files.filter((f) => f.ok).map((f) => f.file));
  if (!ok.has('engine-v4.json')) return [];
  const v = read('engine-v4.json');
  const cols = v.columns as string[];
  const uc = v.unit_columns as string[];
  const units = new Map<string, UnitType[]>();
  for (const r of v.units as unknown[][]) {
    const u = Object.fromEntries(uc.map((c, i) => [c, r[i]])) as Row;
    const t = String(u.type);
    const l = units.get(String(u.project_number)) ?? [];
    l.push({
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
    units.set(String(u.project_number), l);
  }
  const media = ok.has('engine-media.json') ? read('engine-media.json') : {};
  const pics = (media.projects ?? {}) as Record<string, [string, string][]>;
  const sites = (media.sites ?? {}) as Record<string, [number, number]>;
  const late = new Map<string, Row>();
  if (ok.has('engine-today.json')) for (const h of ((read('engine-today.json').tomorrow as Row).handovers_engine_areas as Row[]) ?? []) late.set(String(h.dld_project_no), h);
  const own: Record<string, string> = {};
  try {
    const idx = JSON.parse(fs.readFileSync(path.join(config.dataDir, 'photos', 'index.json'), 'utf8')) as Record<string, Record<string, { f: string }>>;
    for (const a of ['bb', 'jvc']) for (const [k, v2] of Object.entries(idx[a] ?? {})) own[k] = v2.f;
  } catch {
    /* no photo list: the engine's own links are used */
  }
  for (const b of buildings()) if (b.project_no && b.picture && !own[b.project_no]) own[b.project_no] = b.picture.src.replace(/^\/ph\//, '');
  const mine = new Map<string, string[]>();
  const best = new Map<string, { rating: string | null; outlook: number | null; timing: string | null }>();
  for (const b of buildings())
    if (b.project_no) {
      mine.set(b.project_no, [...(mine.get(b.project_no) ?? []), b.key]);
      const o = best.get(b.project_no);
      if (!o || (b.outlook ?? -1) > (o.outlook ?? -1)) best.set(b.project_no, { rating: b.rating, outlook: b.outlook, timing: b.timing });
    }
  const said = new Map<string, string>();
  if (ok.has('forward-scores-dubai.csv'))
    for (const line of fs.readFileSync(path.join(config.engineDir, 'forward-scores-dubai.csv'), 'utf8').split('\n').slice(1)) {
      const c = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.map((x) => x.replace(/,$/, '').replace(/^"|"$/g, '').replaceAll('""', '"')) ?? [];
      if (c[0]) said.set(String(Number(c[0])), c[17] ?? '');
    }
  all = (v.projects as unknown[][]).map((r): Project => {
    const p = Object.fromEntries(cols.map((c, i) => [c, r[i]])) as Row;
    const pn = String(p.project_number);
    const h = late.get(pn);
    const b = best.get(pn);
    return {
      key: 'p:' + pn,
      pn,
      name: nice(String(p.name)),
      area: areaName(str(p.area_name)),
      dld_area: str(p.area_name) ?? '',
      developer: str(p.developer),
      off_plan: p.model === 'off-plan',
      handover: str(p.handover),
      pct_built: whole(h ? num(h.progress_pct) : num(p.pct_built)),
      built_on: h ? str(h.progress_date) : null,
      late_pct: h ? num(h.late_handover_chance_pct) : null,
      months_late: num(p.months_past_filed_handover),
      rating: str(p.rating),
      live: b?.rating ?? null,
      outlook: b?.outlook ?? null,
      timing: b?.timing ?? null,
      verdict: oneCall(said.get(pn) || null, b?.timing ?? null),
      sale_ft2: m2(p.sale_aed_m2),
      fair_ft2: m2(p.fair_aed_m2),
      reading: str(p.value_reading),
      usual_error: num(p.usual_error),
      net_yield: num(p.net_yield),
      charge_ft2: m2(p.charge_aed_m2),
      sales_12m: num(p.sales_12m),
      leases_12m: num(p.leases_12m_named),
      homes: num(p.homes_in_register),
      renewals: num(p.renewal_share_12m),
      resale_12m: num(p.resale_rate_12m) ?? num(p.area_resale_rate_12m),
      risk_dev: { done: num(p.dev_handed_over), building: num(p.dev_building_now), late: num(p.dev_late_now) },
      edge: { mid: num(p.edge_3y), low: num(p.edge_low), high: num(p.edge_high) },
      units: units.get(pn) ?? [],
      pictures: [...(own[pn] ? [own[pn].startsWith('/') ? own[pn] : '/ph/' + own[pn]] : []), ...(pics[pn] ?? []).filter((x) => /^https:\/\//.test(x[0])).map((_, i) => `/pimg/${pn}/${i}`)],
      picture_from: pics[pn]?.[0]?.[1] ?? null,
      spot: sites[pn] ? [sites[pn][0], sites[pn][1]] : null,
      buildings: mine.get(pn) ?? [],
    };
  });
  byKey = new Map(all.map((p) => [p.key, p]));
  return all;
}
// The address of a project's picture on the developer's own page, for the picture route. Only addresses in the engine's file.
export function pictureUrl(pn: string, i: number): string | null {
  const l = (read('engine-media.json').projects as Record<string, [string, string][]>)[pn];
  const u = l?.filter((x) => /^https:\/\//.test(x[0]))[i]?.[0];
  return u ?? null;
}
export function project(key: string): Project | null {
  projects();
  return byKey.get(key.startsWith('p:') ? key : 'p:' + key) ?? null;
}

// A name as a person writes it, to the building or project it means.
const flat = (s: string) => s.toLowerCase().replace(/\bii\b/g, '2').replace(/\biii\b/g, '3').replace(/\b(bldg|bld)\b/g, 'building').replace(/\bt(\d)\b/g, 'tower $1').replace(/harbor/g, 'harbour').replace(/[^a-z0-9]+/g, '');
function near(a: string, b: string): number {
  if (a === b) return 1;
  if (!a || !b) return 0;
  const g = (s: string) => { const m = new Map<string, number>(); for (let i = 0; i < s.length - 1; i++) m.set(s.slice(i, i + 2), (m.get(s.slice(i, i + 2)) ?? 0) + 1); return m; };
  const x = g(a), y = g(b);
  let same = 0;
  for (const [k, n] of x) same += Math.min(n, y.get(k) ?? 0);
  return (2 * same) / (a.length + b.length - 2);
}
export function guess(name: string): { key: string; name: string; area: string; sure: number }[] {
  const q = flat(name);
  const pool = [...buildings().map((b) => ({ key: b.key, name: b.name, area: b.area })), ...projects().map((p) => ({ key: p.key, name: p.name, area: p.area }))];
  return pool.map((p) => ({ ...p, sure: near(q, flat(p.name)) })).sort((a, b) => b.sure - a.sure).slice(0, 5);
}
export function watchKey(w: string): string | null {
  if (w.startsWith('p:')) return projects().find((p) => p.name.toLowerCase() === w.slice(2).toLowerCase())?.key ?? null;
  return buildings().find((b) => b.name === w)?.key ?? null;
}

const lite = (p: Project) => {
  const u = p.units.find((x) => x.type === '1 bed') ?? p.units[0];
  return { key: p.key, name: p.name, area: p.area, developer: p.developer, off_plan: p.off_plan, handover: p.handover, pct_built: p.pct_built, built_on: p.built_on, late_pct: p.late_pct, rating: p.live ?? p.rating, live: p.live, reading: p.reading, sale_ft2: p.sale_ft2, sales_12m: p.sales_12m, net_yield: p.net_yield, unit: u ? { type: u.type, price_aed: u.price_aed, price_ft2: u.price_ft2 } : null, units: p.units.map((x) => ({ type: x.type, price_aed: x.price_aed, price_ft2: x.price_ft2, net_yield: x.net_yield })), picture: p.pictures[0] ?? p.buildings.map((k) => building(k)?.picture?.src).find((x) => !!x) ?? null, spot: p.spot, buildings: p.buildings };
};
export type ProjectLite = ReturnType<typeof lite>;
let lites: ProjectLite[] | null = null;
export const projectList = () => (lites ??= projects().map(lite));

export function developer(name: string) {
  const ps = projects().filter((p) => p.developer === name);
  if (!ps.length) return null;
  const media = read('engine-media.json').developers as Record<string, [string, string | null, string | null]>;
  const logo = Object.values(media).find((d) => d[0] === name);
  const y = ps.map((p) => p.net_yield).filter((x): x is number => x !== null).sort((a, b) => a - b);
  const bs = buildings().filter((b) => b.developer === name);
  return {
    name,
    logo: logo?.[1] && /^https:\/\//.test(logo[1]) ? logo[1] : null,
    site: logo?.[2] ?? null,
    projects: ps.map(lite).sort((a, b) => (b.sales_12m ?? 0) - (a.sales_12m ?? 0)),
    done: ps[0].risk_dev.done,
    building: ps[0].risk_dev.building,
    late: ps[0].risk_dev.late,
    homes: ps.reduce((n, p) => n + (p.homes ?? 0), 0),
    sales_12m: ps.reduce((n, p) => n + (p.sales_12m ?? 0), 0),
    yields: y.length ? [y[0], y[y.length - 1]] : null,
    ratings: bs.reduce<Record<string, number>>((m, b) => (b.rating ? { ...m, [b.rating]: (m[b.rating] ?? 0) + 1 } : m), {}),
    buildings: bs.map((b) => b.key),
  };
}

// Dubai now: months, areas, phase, handovers, launches, and what changed since the last reading.
let now: ReturnType<typeof makeNow> | null = null;
function makeNow() {
  const t = read('engine-today.json');
  const y = t.yesterday as Row, d = t.today as Row, m = t.tomorrow as Row, ph = t.phase as Row;
  const w = read('engine-why.json').market as Row | undefined;
  const mo = read('engine-money.json');
  return {
    data_as_of: t.data_as_of as string,
    engine: t.engine as string,
    months: y.months as { month: string; sales: number; offplan_share_pct: number; value_aed_bn: number }[],
    last_3_months: y.last_3_months as Row,
    areas: (y.engine_areas as Row[]).map((a) => ({ ...a, name: areaName(str(a.dld_area)) })),
    busiest: (y.busiest_areas_3_months as Row[]).map((a) => ({ ...a, name: areaName(str(a.dld_area)) })),
    changed: { since: d.compared_with, by_area: (d.by_area as Row[]).map((a) => ({ ...a, area: a.area === 'Jumeirah Village Circle' ? 'JVC' : a.area })), counts: d.counts, items: (d.items as Row[]).map((i) => ({ kind: i.kind, area: i.area === 'Jumeirah Village Circle' ? 'JVC' : i.area, key: i.engine_building_key, name: nice(String(i.name)), was: i.was, now: i.now, verdict: i.verdict_en })) },
    leaders: ((m.forward as Row).leaders as Row[]).map((l) => ({ key: 'p:' + l.pn, name: nice(String(l.name)), verdict: l.verdict_en, timing: l.timing_learned })),
    handovers: (m.handovers_engine_areas as Row[]).map((h) => ({ key: h.engine_building_key, pn: String(h.dld_project_no), name: nice(String(h.name)), area: h.area === 'Jumeirah Village Circle' ? 'JVC' : h.area, filed: h.filed_handover, pct: h.progress_pct, on: h.progress_date, late_pct: h.late_handover_chance_pct, risk: h.risk })),
    handovers_dubai: m.handovers_dubai,
    launches: { ...(m.launches as Row), top: ((m.launches as Row).top as Row[]).map((l) => ({ ...l, name: nice(String(l.name)), key: 'p:' + l.dld_project_no, area: areaName(str(l.dld_area)) })) },
    phase: ph.now as Row,
    history: ph.history,
    phase_areas: ((ph.areas as Row[]) ?? []).slice(0, 61),
    why: w ?? null,
    money: { dubai: mo.dubai, areas: (mo.areas as Row[]).slice(0, 40).map((a) => ({ ...a, area: areaName(str(a.area)) })) },
  };
}
export const dubaiNow = () => (now ??= makeNow());

// Why a building has its rating: the engine's own parts and words.
let why: Row | null = null;
export function whyOf(key: string, pn: string | null) {
  why ??= read('engine-why.json');
  const b = ((why.buildings as Record<string, Row>) ?? {})[key] ?? null;
  const p = pn ? ((why.projects as Record<string, Row>) ?? {})[pn] ?? null : null;
  return { building: b, project: p };
}
let parts: Map<string, Row> | null = null;
export function scoresOf(key: string) {
  parts ??= new Map(((read('engine-parts.json').buildings as Row[]) ?? []).map((b) => [b.engine_building_key as string, b]));
  const p = parts.get(key);
  if (!p) return null;
  const one = (x: Row | null | undefined) => (x ? { score: num(x.score), sure: num(x.conf_pct), parts: ((x.parts as Row[]) ?? []).map((q) => ({ name: q.name, score: num(q.score), text: str(q.part_en) })) } : null);
  return { asset: one(p.asset as Row), pulse: one(p.pulse as Row), alpha: one(p.alpha as Row) };
}
