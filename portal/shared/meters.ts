// The five market meters (engine ask 10, 26 Dec 2026). Facts under test, weight 0 in every score, and for the Desk only:
// never in a proposal, a post, a message or an AI answer. The Desk shows them as the engine wrote them and works nothing out.

export type Window = { label: string };
export type Compare = { months_earlier: number; against: Window; groups: number; change_pct: number | null; low_pct: number | null; high_pct: number | null; fell_pct: number | null; pending_reason: string | null };
export type Loans = { owners: number; owners_year_before: number; owners_change_pct: number; buyers: number; buyers_year_before: number; buyers_change_pct: number; meter_en: string };
export type OwnerBorrowing = { now: string; before: string; city: Loans; areas: (Loans & { area: string; dld_area: string })[]; by_match_days: { match_days: number; owners: number; owners_year_before: number; owners_change_pct: number }[]; named_pct: number | null; note: string | null };
export type VisaDemand = { window: string; line_aed: number; checked: string | null; source: string | null; project: { just_above: number; just_below: number; meter_en: string }; lines: { line_aed: number; just_above: number; just_below: number }[]; city_line: string | null };
export type HiddenDiscount = { at_list_pct: number; known_discount_pct: number; not_known_pct: number; meter_en: string };
export type Sales4w = { sales: number; four_weeks_before: number; year_before: number; meter_en: string };
export type HomeSales = { window: string; ready: Sales4w; off_plan: Sales4w; note: string | null };

// Dubai Fear & Greed (engine-fng.json, 27 Dec 2026) is held back in the same way; the Lens and the Engine page show it.
// What a meter looks like in words: its name, or a sentence of its own line. Anything that leaves the agency is stopped by
// either; an AI answer inside the Desk may name the page that shows a meter, but never repeats what it says.
const NAME = /\b(same[- ]building price|owner borrowing|visa demand|hidden discounts?|shock reaction|market meters?|fear (?:and|&|&amp;) greed|extreme (?:fear|greed))\b/i;
const LINE = /\b(flats in the same buildings, |owners took [\d,]+ new loans?|homes? sold within AED 10,000 (?:above|below)|at a known discount|at a list price|home sales, 4 weeks to|times their 10-year average|prices in the same buildings[^.]*(?:\.\d[^.]*)?(?:months earlier|groups\)))/i;
export const meterLine = (words: string): string | null => words.match(LINE)?.[0].trim() ?? null;
export const meterIn = (words: string): string | null => words.match(NAME)?.[0] ?? meterLine(words);
export const meterStop = (found: string): string => `“${found}” is from a market meter. Those stay inside the agency: take it out.`;
