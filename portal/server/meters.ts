import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type { Compare, HiddenDiscount, HomeSales, Loans, OwnerBorrowing, Sales4w, VisaDemand } from '../shared/meters';
import type { User } from './auth';
import { areaName } from './book';
import { config } from './config';
import { engineStatus } from './engine';
import { canOpenDesk } from './policy';

// The five market meters, given out one place at a time and only to someone who may open the Desk. This is their one way
// out of the server: the file itself is not served (static.ts), and neither the records (/records), nor the Studio, nor
// what the AI reads (facts.ts) holds any of it. Nothing is worked out here; a meter without its line is left out.

export const METERS_FILE = 'engine-meters.json';
type Rec<T> = T & Record<string, unknown>;
type File = {
  same_building_price?: { window: { label: string }; city: { compare: Compare[]; meter_en: string }; areas: { dld_area: string; compare: Compare[]; meter_en: string }[]; note_en?: string };
  owner_borrowing?: { window: { label: string }; year_before: { label: string }; city: Rec<Loans>; areas: Rec<Loans & { dld_area: string }>[]; by_match_days: OwnerBorrowing['by_match_days']; loans_with_building_name_pct?: number; note_en?: string };
  visa_demand?: { window: { label: string }; line: { aed: number; confirmed?: string; source?: string }; city: { just_above: number; just_below: number; compare_lines: VisaDemand['lines']; meter_en?: string }; projects: { dld_project_no: number | string; just_above: number; just_below: number; meter_en: string | null }[] };
  hidden_discount?: { projects: { dld_project_no: number | string; at_list_pct: number; known_discount_pct: number; not_known_pct: number; meter_en: string | null }[] };
  shock_reaction?: { window: { label: string }; city: { ready: Rec<Sales4w>; off_plan: Rec<Sales4w> }; note_en?: string };
};

let held: { file: File | null } | null = null;
function file(): File {
  if (!held) {
    const ok = engineStatus().files.some((f) => f.file === METERS_FILE && f.ok);
    held = { file: ok ? ((JSON.parse(fs.readFileSync(path.join(config.engineDir, METERS_FILE), 'utf8')) as { meters?: File }).meters ?? null) : null };
  }
  return held.file ?? {};
}

// The Engine page's card reads this one, in the engine's own shape.
export const samePrice = () => {
  const m = file().same_building_price;
  return m ? { window: m.window, city: m.city, areas: m.areas, note_en: m.note_en ?? '' } : null;
};
const loans = (x: Loans): Loans => ({ owners: x.owners, owners_year_before: x.owners_year_before, owners_change_pct: x.owners_change_pct, buyers: x.buyers, buyers_year_before: x.buyers_year_before, buyers_change_pct: x.buyers_change_pct, meter_en: x.meter_en });
function stock(): OwnerBorrowing | null {
  const m = file().owner_borrowing;
  if (!m?.city?.meter_en) return null;
  return {
    now: m.window.label, before: m.year_before.label, city: loans(m.city),
    areas: m.areas.filter((a) => a.meter_en).map((a) => ({ ...loans(a), dld_area: a.dld_area, area: areaName(a.dld_area) })),
    by_match_days: m.by_match_days.map((r) => ({ match_days: r.match_days, owners: r.owners, owners_year_before: r.owners_year_before, owners_change_pct: r.owners_change_pct })),
    named_pct: m.loans_with_building_name_pct ?? null, note: m.note_en ?? null,
  };
}
function visa(no: string): VisaDemand | null {
  const m = file().visa_demand;
  const p = m?.projects.find((x) => String(x.dld_project_no) === no);
  if (!m || !p?.meter_en) return null;
  const lines = [...m.city.compare_lines, { line_aed: m.line.aed, just_above: m.city.just_above, just_below: m.city.just_below }].map((l) => ({ line_aed: l.line_aed, just_above: l.just_above, just_below: l.just_below })).sort((a, b) => a.line_aed - b.line_aed);
  return { window: m.window.label, line_aed: m.line.aed, checked: m.line.confirmed ?? null, source: m.line.source ?? null, project: { just_above: p.just_above, just_below: p.just_below, meter_en: p.meter_en }, lines, city_line: m.city.meter_en ?? null };
}
function discount(no: string): HiddenDiscount | null {
  const p = file().hidden_discount?.projects.find((x) => String(x.dld_project_no) === no);
  return p?.meter_en ? { at_list_pct: p.at_list_pct, known_discount_pct: p.known_discount_pct, not_known_pct: p.not_known_pct, meter_en: p.meter_en } : null;
}
const four = (x: Sales4w): Sales4w => ({ sales: x.sales, four_weeks_before: x.four_weeks_before, year_before: x.year_before, meter_en: x.meter_en });
function today(): HomeSales | null {
  const m = file().shock_reaction;
  return m?.city?.ready?.meter_en && m.city.off_plan?.meter_en ? { window: m.window.label, ready: four(m.city.ready), off_plan: four(m.city.off_plan), note: m.note_en ?? null } : null;
}

// Prices of the same buildings, this year against a year before, for the areas on the Desk's Market page. Where too few
// buildings sold in both years there is no number, and the page says so.
function areas(): { window: string; against: string; areas: { area: string; change_pct: number | null }[] } | null {
  const m = file().same_building_price;
  const year = (l: Compare[]) => l.find((c) => c.months_earlier === 12);
  const c = m && year(m.city.compare);
  return m && c ? { window: m.window.label, against: c.against.label, areas: m.areas.map((a) => ({ area: areaName(a.dld_area), change_pct: year(a.compare)?.change_pct ?? null })) } : null;
}

export const meters = express.Router();
const PLACE: Record<string, (no: string) => unknown> = { stock, today, areas, project: visa, deal: discount };
meters.get('/meters/:place', (req: Request, res: Response) => {
  const f = Object.hasOwn(PLACE, req.params.place) ? PLACE[req.params.place] : null;
  if (!f || !canOpenDesk(req.user as User)) return void res.status(404).json({ error: 'not_found', message: 'Not found.' });
  res.json({ meter: f(String(req.query.no ?? '')) });
});
