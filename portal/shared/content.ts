// What a post can be about besides a listing: an area, a market number, a sale that closed. Counts from the engine's
// files and the Desk's own deals; the words are by rule.
import { aed, full } from './calc';
import { bedsWord, briefNumbers, date, listingContent, mon, word, type Content, type Dubai, type Media } from './media';

export type From = {
  dubai: Dubai & { busiest: { name: string; sales: number; sales_vs_last_year_pct: number; offplan_share_pct: number }[]; areas: { offplan_share_pct: number }[] };
  deals: { id: string; building_key: string; unit?: string | null; price_aed: number | null; opened_on?: string | null; last_activity?: string | null }[];
  homes: Record<string, { name: string; area: string }>;
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const AREA_PIC: Record<string, string> = { JVC: 'area-jvc', 'Business Bay': 'area-business-bay', 'Creek Island': 'area-creek-harbour', 'Burj Khalifa': 'area-downtown-dubai', 'Al Jadaf': 'area-al-jaddaf', 'Umm Ramool': 'area-umm-ramool', 'Nad Al Hamar': 'area-nadd-al-hamar' };
export const areaPics = (a: string) => (AREA_PIC[a] ? [{ src: `/ph/${AREA_PIC[a]}.jpg`, label: 'The area' }] : [{ src: '/ph/area-downtown-dubai.jpg', label: 'Dubai' }]);
export function contentOf(m: Media): Content {
  if (m.content && m.subject.type !== 'listing') return { ...m.content, head: m.head || m.content.head };
  return m.facts ? listingContent(m.facts, m.head, m.show.price) : { head: m.head, alt: m.head, name: '', facts: [], foot: '', rating: null };
}
export function areaContent(d: From, name: string): { content: Content; caption: string; head: string } {
  const a = [...d.dubai.areas, ...d.dubai.busiest].find((x) => x.name === name) ?? d.dubai.areas[0], until = date(d.dubai.data_as_of), ch = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}%`;
  const head = `${full(a.sales)} homes sold\nin ${a.name}.`;
  return { head, content: { head, alt: `${a.offplan_share_pct} of 100\nwere off-plan.`, name: a.name, facts: [[full(a.sales), 'homes sold, 3 months'], [ch(a.sales_vs_last_year_pct), 'against a year ago'], [a.offplan_share_pct + '%', 'off-plan']], number: { top: 'Homes sold in three months', big: full(a.sales), sub: a.name }, rows: [[full(a.sales), 'homes sold in three months'], [ch(a.sales_vs_last_year_pct), 'against the same months last year'], [a.offplan_share_pct + '%', 'of them off-plan']], bars: { title: 'Homes sold in three months', items: [...d.dubai.areas].sort((x, y) => y.sales - x.sales).map((x): [string, number, string] => [x.name, x.sales, full(x.sales)]) }, foot: `DLD registered sales, data to ${until}. Counts, not a forecast.`, rating: null }, caption: `${a.name}, in numbers.\n\n${full(a.sales)} homes sold in the last three months, ${ch(a.sales_vs_last_year_pct)} on the same months last year. ${a.offplan_share_pct}% of them were off-plan.\n\nSource: DLD registered sales, data to ${until}. Counts of what was sold, not a forecast.\n\n#${a.name.replace(/[^A-Za-z]/g, '')} #DubaiProperty` };
}
export function numberContent(d: From, id: string): { content: Content; caption: string; head: string } {
  const l = briefNumbers(d.dubai), n = l.find((x) => x.id === id) ?? l[0], until = date(d.dubai.data_as_of), ms = d.dubai.months.slice(-13);
  return { head: n.heads[0], content: { head: n.heads[0], alt: n.heads[1] ?? n.heads[0], name: 'Dubai · ' + mon(ms[ms.length - 1].month + '-01', true), facts: l.filter((x) => ['sales', 'value', 'price'].includes(x.id)).map((x): [string, string] => [x.value, { sales: 'flats sold', value: 'spent on flats', price: 'price, same buildings' }[x.id] as string]), number: { top: n.name, big: n.value.replace('AED ', ''), sub: `${n.change} ${n.id === 'price' ? 'this year against last year' : 'on a year ago'}` }, bars: { title: 'Flat sales in Dubai, by month', items: ms.map((x): [string, number, string] => [mon(x.month + '-01').slice(0, 3), x.sales, full(x.sales)]) }, foot: `${n.source}, data to ${until}. Counts, not a forecast.`, rating: null }, caption: `${n.heads[0]}\n\n${cap(n.line)}\n\nSource: ${n.source}, data to ${until}. Counts of what happened, not a forecast.\n\n#DubaiProperty #DubaiRealEstate` };
}
export function soldContent(d: From, dealId: string, showPrice: boolean): { content: Content; caption: string; head: string; key: string } | null {
  const x = d.deals.find((q) => q.id === dealId), h = x ? d.homes[x.building_key] : null; if (!x || !h) return null;
  const days = x.opened_on && x.last_activity ? Math.max(1, Math.round((Date.parse(x.last_activity) - Date.parse(x.opened_on)) / 864e5)) : null, unit = (x.unit ?? 'A home').split(',')[0], ft = x.unit?.match(/([\d,]+)\s*ft/)?.[1];
  const facts: [string, string][] = [[unit, 'home'], ...(ft ? ([[ft + ' ft²', 'size']] as [string, string][]) : []), ...(showPrice ? ([[aed(x.price_aed ?? null), 'price, the owner agreed']] as [string, string][]) : [])];
  return { key: x.building_key, head: 'Sold.', content: { head: 'Sold.', alt: days && days < 60 ? `Sold in\n${days === 1 ? 'one day' : (days < 11 ? word(days) : days) + ' days'}.` : `Sold in\n${h.area}.`, name: `${h.name} · ${h.area}`, facts, number: days ? { top: 'From the first call to the sale', big: String(days), sub: `days · ${h.name}` } : undefined, rows: [['Sold', h.name], ...facts.slice(0, 2)], foot: 'Sold by our agency. The buyer and the owner are not named.', rating: null }, caption: `Sold: ${bedsWord(unit).toLowerCase()} in ${h.name}, ${h.area}.\n\nThinking of selling yours? We can show you what homes like it sold for.\n\n#${h.area.replace(/[^A-Za-z]/g, '')} #JustSold #DubaiProperty` };
}
