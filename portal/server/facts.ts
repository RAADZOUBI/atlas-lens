import { QUESTIONS } from '../shared/afile';
import { costs, RULES, SAMPLE_RATE } from '../shared/calc';
import {
  agents, alerts, buyer, closing, dated, drafts, FEE, first, gap, handoverLine, home, isReady, lateBy, lateDeals, long, meetName, missing, money, monthWord, n0, offerPlan,
  openDeals, pc, pct, person, quiet, quietDays, reserved, short, stageName, stock, sum, team, when, type Buyer, type Deal, type Desk, type Fit, type Listing, full, lateChance,
} from '../shared/desk';
import type { Building, Project, UnitType } from '../shared/types';
import { developer, guess, project } from './book';
import { building, buildings, NO_NAME } from './buildings';
import { homeOf, type ListingRow } from './buyers';
import { engineStatus } from './engine';

// What the AI may read, written out in words and with the numbers already in the form the pages show. It is made from
// the records of the person who asks, so it holds nothing they can't open themselves. Left out on purpose: phone
// numbers, emails, incomes, residency and licence numbers; and what stays off every piece: Fear and Greed, the market
// phase, Timing, the Lens's scores and the engine's preview rating.

// “Layla H.” brings its own full stop.
const dot = (s: string) => s.replace(/\.\.(?!\.)/g, '.');
const yes = (l: (string | false | null | undefined | '')[]) => (l.filter(Boolean) as string[]).map(dot);
const plain = dated;
const ft = (v: number | null | undefined) => (v ? `AED ${n0(v)} a ft²` : '—');

const unitLine = (u: UnitType) =>
  `${u.type}: ${u.size_ft2 ? `about ${n0(u.size_ft2)} ft², ` : ''}typical price ${money(u.price_aed)} (${ft(u.price_ft2)}), fair price ${ft(u.fair_ft2)}${u.reading ? ` (${u.reading})` : ''}; ${u.sales_12m ?? 0} sold and ${u.leases_12m ?? 0} rented in 12 months; rent ${pct(u.net_yield)} net a year`;

export function listingLine(d: Desk, l: Listing): string {
  const s = stock(d).find((x) => x.id === l.id);
  return `[listing:${l.id}] ${l.name} [${l.building_key}], ${l.area}: ${l.unit_type}, ${n0(l.size_ft2)} ft²${l.floor ? `, floor ${l.floor}` : ''}. Asking ${money(l.asking_aed)}, fair ${money(s?.fair)}${s?.over != null ? ` (${pc(Math.round(s.over * 100))} against fair)` : ''}. Listed ${s?.days ?? '—'} days, ${l.leads ?? 0} leads, ${l.viewings ?? 0} viewings, ${l.offers ?? 0} offers. Agent ${person(d, l.agent_id)?.name ?? '—'}. Atlas suggests: ${s?.act.word}, ${s?.act.why}.${l.permit_ends ? ` Advert permit ends ${short(l.permit_ends)}.` : ' No advert permit date.'}`;
}

export function homeFacts(d: Desk, key: string): string | null {
  if (key.startsWith('p:')) { const p = project(key); return p && projectFacts(p); }
  const b: Building | null = building(key);
  if (!b) return null;
  const l = d.listings.filter((x) => x.building_key === key);
  const fits = d.buyers.filter((x) => !x.is_client && (x.matches.some((m) => m.key === key) || d.fits[x.id]?.some((f) => f.key === key && full(f))));
  const none = yes([!b.rating && 'a rating', b.life.schools === null && 'schools', !b.charge_ft2 && 'the service charge', !b.handover && 'a handover date', !b.developer && 'the developer']);
  return yes([
    `[home:${b.key}] ${b.name}, ${b.area}${b.developer ? `, by ${b.developer}` : ''}${b.project && b.project !== b.name ? ` (project: ${b.project}${b.project_no ? `, [project:p:${b.project_no}]` : ''})` : ''}`,
    b.rating ? `Atlas Outlook ${b.outlook} of 100, rated ${b.rating}${b.place ? `: ${b.place.fifth.toLowerCase()} of ${b.place.of} buildings in ${b.area}, place ${b.place.rank}` : ''}. ${b.sales_6m ?? 0} sales in six months.` : 'Not rated yet: fewer than 10 sales in six months.',
    b.odds_3y !== null && `Track record: homes rated like it beat their area ${b.odds_3y}% of the time over three years${b.odds_1y !== null ? `, ${b.odds_1y}% over one year` : ''}. It is a record, not a forecast.`,
    `${handoverLine(b)}.${!isReady(b) && b.pct_built !== null ? ` ${b.pct_built}% built${b.built_on ? ` on ${long(b.built_on)}` : ''}.` : ''} Risk of a late handover: ${b.risk ?? 'not published'}${!isReady(b) && lateChance(b.handover, b.late_pct, d.today) !== null ? `, ${b.late_pct}% chance of late` : ''}.${b.risk_note ? ` Engine’s note: ${plain(b.risk_note)}.` : ''}`,
    ...b.units.map((u) => 'By type, ' + unitLine(u) + '.'),
    b.usual_error !== null && `The fair price is usually within ${pct(b.usual_error, 0)} of the real one.`,
    `Whole building: ${b.homes ? `${n0(b.homes)} homes, ` : ''}${b.sales_12m ?? 0} sales in 12 months, rent ${pct(b.net_yield)} net a year, service charge ${b.charge_ft2 ? `AED ${b.charge_ft2.toFixed(1)} a ft² a year` : 'not published'}.`,
    `Around it: ${yes([b.life.places !== null && `${b.life.places} shops, cafés and services in a 10-minute walk`, b.life.schools !== null && `${b.life.schools} schools and clinics within 2 km (counted together, no names published)`, b.life.beach_km !== null && `the beach ${b.life.beach_km} km away`, b.life.brands !== null && `${b.life.brands} chain brands within 1.5 km`]).join('; ') || 'nothing published'}.`,
    ...l.map((x) => 'Our listing: ' + listingLine(d, x)),
    fits.length > 0 && `Buyers it may fit: ${fits.map((x) => `${x.name} [buyer:${x.id}]`).join(', ')}.`,
    none.length > 0 && `Not published for it: ${none.join(', ')}.`,
  ]).join('\n');
}
function projectFacts(p: Project): string {
  return yes([
    `[project:${p.key}] ${p.name}, ${p.area}${p.developer ? `, by ${p.developer}` : ''}. ${p.off_plan ? 'Off-plan' : 'Ready'}.`,
    p.live ? `Atlas Outlook${p.outlook !== null ? ` ${p.outlook} of 100` : ''}, rated ${p.live} (its best building).` : 'No live Atlas Outlook rating.',
    `${p.handover ? `Handover filed for ${long(p.handover)}` : 'No handover date filed'}${p.pct_built !== null ? `, ${p.pct_built}% built` : ''}${lateChance(p.handover, p.late_pct, engineStatus().data_as_of ?? '2026-01-01') !== null ? `, ${p.late_pct}% chance of late` : ''}.`,
    ...p.units.map((u) => 'By type, ' + unitLine(u) + '.'),
    `${p.homes ? `${n0(p.homes)} homes. ` : ''}${p.sales_12m ?? 0} sales in 12 months, rent ${pct(p.net_yield)} net a year.`,
    p.risk_dev.done !== null && `The developer: ${p.risk_dev.done} projects handed over, ${p.risk_dev.building ?? '—'} building now, ${p.risk_dev.late ?? '—'} late now.`,
    p.buildings.length > 0 && `Its buildings: ${p.buildings.slice(0, 12).map((k) => `${building(k)?.name} [home:${k}]`).join(', ')}.`,
  ]).join('\n');
}
export function developerFacts(name: string): string | null {
  const x = developer(name);
  return x && `${x.name}: ${x.projects.length} projects in the engine, ${x.done ?? '—'} handed over, ${x.building ?? '—'} building now, ${x.late ?? '—'} late now. ${n0(x.sales_12m)} sales in 12 months.${x.yields ? ` Rent from ${pct(x.yields[0])} to ${pct(x.yields[1])} net a year.` : ''} Best sellers: ${x.projects.slice(0, 6).map((p) => `${p.name}, ${p.area} [project:${p.key}] (${p.sales_12m ?? 0} sold)`).join('; ')}.`;
}

const fitLine = (f: Fit, i: number) => `${i + 1}. ${f.name} [home:${f.key}], ${f.area}: ${f.unit}${f.size_ft2 ? `, ${n0(f.size_ft2)} ft²` : ''}, ${f.price ? `${f.ours ? 'our listing, asking' : 'typical price'} ${money(f.price)}` : 'no price published'}, ${f.off_plan === null ? '' : f.off_plan ? 'off-plan, ' : 'ready, '}${f.rating ? `rated ${f.rating}` : 'not rated yet'}, meets ${f.met} of ${f.of} asks.${f.all.yes.length ? ` For: ${f.all.yes.slice(0, 4).join('; ')}.` : ''}${f.all.no.length ? ` Against: ${f.all.no.slice(0, 3).join('; ')}.` : ''}`;
const briefOf = (b: Buyer) => yes([(b.brief.areas ?? []).join(' or '), b.brief.beds, b.brief.stage && b.brief.stage !== 'any' && b.brief.stage, !!b.brief.max_aed_ft2 && `up to AED ${n0(b.brief.max_aed_ft2)} a ft²`, b.brief.min_rating && `rated ${b.brief.min_rating} or better`, b.brief.note && `in their words: “${b.brief.note}”`]).join(', ');
const dealLine = (d: Desk, x: Deal) => {
  const h = home(d, x.building_key), q = quietDays(d, x);
  return `[deal:${x.id}] ${x.name ?? 'No name'}${x.buyer_id ? ` [buyer:${x.buyer_id}]` : ''}: ${stageName(x.stage)}, ${h?.name ?? '—'} [home:${x.building_key}], ${x.unit ?? '—'}, ${money(x.price_aed)}. Agent ${person(d, x.agent_id)?.name}. Next: ${x.next_step ?? 'nothing set'}${x.next_due ? ` (${lateBy(x.next_due, d.today) ?? when(x.next_due, d.today)})` : ''}.${q >= 7 ? ` Quiet for ${q} days.` : ''}${x.reserved_on ? ` Reserved ${short(x.reserved_on)}.` : ''}`;
};
const EVENT: Record<string, string> = { opened: 'opened', read: 'read', question: 'asked on', answered: 'answered on', viewing: 'asked for a viewing on', reply: 'replied on', changed: 'changed the brief on' };

export function buyerFacts(d: Desk, id: string): string | null {
  const b = buyer(d, id);
  if (!b) return null;
  const deals = d.deals.filter((x) => x.buyer_id === id && !x.lost_on);
  const x = deals.find((q) => q.stage !== 'closed') ?? deals[0];
  const plan = x ? offerPlan(d, x) : null;
  const what = (o: Desk['opens'][number]) => String(o.data.text ?? o.data.q ?? o.data.block ?? '').slice(0, 300);
  return yes([
    `[buyer:${b.id}] ${b.name}, ${b.kind}${b.is_client ? ', already a client: bought with us' : ''}. Agent ${person(d, b.agent_id)?.name}.`,
    `Brief: ${briefOf(b) || 'empty'}. ${b.limit_aed ?? b.brief.max_aed ? `Limit ${money(b.limit_aed ?? b.brief.max_aed)}: for the agent and the CEO only, never for the owner’s side.` : 'No limit told yet.'}`,
    `A.file ${b.afile_pct}%. ${QUESTIONS.filter((q) => b.afile[q.id]).map((q) => `${q.name}: ${b.afile[q.id]?.a} (${b.afile[q.id]?.d === 2 ? 'clear answer' : 'first impression'})`).join('; ')}.`,
    missing(b).length > 0 && `Still to ask: ${missing(b).map((q) => `${q.name} (“${q.ask}”)`).join('; ')}.`,
    ...b.blockers.map((k) => `Holds them back${k.status === 'solved' ? ' (solved)' : ''}: ${k.title}${k.found_on ? `, found ${short(k.found_on)}` : ''}.${k.seen?.length ? ` Seen: ${k.seen.join('; ')}.` : ''}`),
    ...deals.map((q) => 'Deal ' + dealLine(d, q)),
    x && x.offers.length > 0 && `Offers on ${home(d, x.building_key)?.name}: ${x.offers.map((o) => `${o.by === 'buyer' ? 'buyer' : 'owner’s side'} ${money(o.aed)} on ${short(o.on)}${o.note ? ` (${o.note})` : ''}`).join('; ')}.`,
    x && `Closing steps: ${closing(d, x).map((s) => `${s.name}${s.done ? ' (done)' : s.now ? ' (next)' : ''}`).join('; ')}.`,
    plan && x && `${home(d, x.building_key)?.name}, this very home: fair price ${money(plan.fair)}, asking ${money(plan.ask)}, ${pc(Math.round(plan.over * 100))} against fair. Atlas would open at ${money(plan.open)} and settle between ${money(plan.lo)} and ${money(plan.hi)}: for our side only.`,
    ...d.meetings.filter((m) => m.buyer_id === id && !m.done_on).map((m) => `Booked: ${short(m.day, true)} ${m.time ?? ''}, ${m.title}${m.building_key ? `, ${home(d, m.building_key)?.name}` : ''}.`),
    ...d.touches.filter((t) => t.buyer_id === id || (t.deal_id && deals.some((q) => q.id === t.deal_id))).slice(0, 14).map((t) => `${short(t.day)}, ${t.kind}: ${t.title}${t.note ? `. ${t.note.slice(0, 400)}` : ''}`),
    ...d.opens.filter((o) => o.buyer_id === id).slice(0, 10).map((o) => `On the page “${o.title}”: ${EVENT[o.kind] ?? o.kind} it${what(o) ? `, “${what(o)}”` : ''}${o.kind === 'question' && !o.answered ? ' (waits for an answer)' : ''}.`),
    b.moments.length > 0 && `Moments: ${b.moments.map((m) => `${long(m.on)} ${m.title}${m.note ? ` (${m.note})` : ''}`).join('; ')}.`,
    b.care.paid && `Instalments: ${b.care.paid.map((q) => `${q[0]}% ${q[1]}${q[2] ? ' ' + short(q[2]) : ''}`).join('; ')}.`,
    `${b.prefers ? `Prefers ${b.prefers}. ` : ''}${b.last_talk ? `Last talk ${short(b.last_talk)}. ` : 'Never called. '}${b.first_home === true ? 'First home. ' : ''}${b.taste ? `Taste: ${b.taste}. ` : ''}${b.news_ok === true ? 'Said yes to news.' : b.news_ok === false ? 'Said no to news.' : 'Not asked about news.'}`,
    ...(d.fits[id]?.length ? ['Homes that fit the brief, best first:', ...d.fits[id].map(fitLine)] : []),
  ]).join('\n');
}

export const LISTS = ['deals', 'late', 'quiet', 'listings', 'calendar', 'team', 'money', 'papers', 'messages', 'alerts'] as const;
export function listFacts(d: Desk, what: string): string {
  const none = (l: string[], t: string) => (l.length ? l.map(dot).join('\n') : t);
  if (what === 'deals') return none(openDeals(d).map((x) => dealLine(d, x)), 'No open deals.');
  if (what === 'late') return none([...lateDeals(d).map((x) => dealLine(d, x)), ...d.tasks.filter((t) => !t.done_on && t.due && gap(d.today, t.due) > 0).map((t) => `Task: ${t.title}, ${person(d, t.owner_id)?.name}, ${lateBy(t.due as string, d.today)}.`)], 'Nothing is late.');
  if (what === 'quiet') return none(quiet(d).map((x) => dealLine(d, x)), 'No deal is quiet for a week.');
  if (what === 'listings') return none(d.listings.map((l) => listingLine(d, l)), 'No listings.');
  if (what === 'calendar') return none([...d.meetings.filter((m) => !m.done_on && gap(m.day, d.today) >= 0).slice(0, 25).map((m) => `${short(m.day, true)} ${m.time ?? ''}: ${meetName(d, m)}, ${person(d, m.agent_id)?.name ?? '—'}.`), ...d.tasks.filter((t) => !t.done_on).slice(0, 25).map((t) => `Task: ${t.title}, ${person(d, t.owner_id)?.name}${t.due ? `, ${lateBy(t.due, d.today) ?? when(t.due, d.today)}` : ''}.`)], 'Nothing is booked.');
  if (what === 'team') return d.me.ceo ? none(team(d).map((m) => `${m.name}, ${m.title}: ${m.res.length} reserved in ${monthWord(d.today)}${m.target ? ` of ${m.target}` : ''}, ${money(m.value)} in sales, ${money(m.fee)} in fees. ${m.open.length} open deals, ${money(sum(m.open))}. ${m.late.length} late next steps, ${m.lateTasks.length} late tasks. Buyers’ A.files ${m.afile ?? '—'}% on average.${m.first_reply_min ? ` First answer in ${m.first_reply_min} minutes.` : ''}`), 'No agents.') : 'The team’s numbers are the CEO’s.';
  if (what === 'money') {
    if (!d.me.ceo) return 'The money is the CEO’s.';
    const r = reserved(d), o = d.invoices.filter((i) => i.status === 'sent' || i.status === 'draft');
    return [`${monthWord(d.today)}: ${r.length} reservations of ${d.agency.month_target ?? '—'}, worth ${money(sum(r))}, ${money(sum(r) * FEE)} in fees at 2%, before VAT.`, `This year: ${reserved(d, 'year').length} reservations, ${money(sum(reserved(d, 'year')))}.`, `Owed to us: ${money(o.reduce((n, i) => n + i.amount, 0))} on ${o.length} invoices.`, ...d.invoices.map((i) => `${i.payer}: ${money(i.amount)}, ${i.status}${i.sent_on ? ` on ${long(i.sent_on)}` : ''}${i.status === 'sent' && i.due_on ? `, due ${long(i.due_on)}${lateBy(i.due_on, d.today) ? `, ${lateBy(i.due_on, d.today)}` : ''}` : ''}${i.paid_on ? ` ${short(i.paid_on)}` : ''}.`)].join('\n');
  }
  if (what === 'papers') return none([...d.licences.map((l) => `${l.kind === 'broker' ? `Broker card of ${person(d, l.person_id)?.name}` : l.kind === 'trade' ? 'Trade licence' : 'Office registration'}: ${l.ends_on ? `ends ${long(l.ends_on)}` : 'no end date'}${l.renewal ? `, renewal ${l.renewal}` : ''}.`), ...d.listings.map((l) => `Advert permit of ${l.name}: ${l.permit_ends ? `ends ${long(l.permit_ends)}` : 'none'}.`)], 'No papers.');
  if (what === 'messages') return none(drafts(d).map((x) => `To ${x.to} by ${x.channel}, for ${x.from?.name ?? '—'}: ${x.title}. ${x.why}. Text: ${x.text}`), 'No messages wait.');
  if (what === 'alerts') return none(alerts(d).map((a) => `${a.title}. ${a.sub}.`), 'No alerts.');
  return 'No such list.';
}

export function marketFacts(d: Desk, name?: string): string {
  const x = d.dubai, t = x.last_3_months, q = (name ?? '').toLowerCase();
  const areas = q ? x.areas.filter((a) => a.name.toLowerCase().includes(q) || q.includes(a.name.toLowerCase())) : x.areas;
  const busy = q ? x.busiest.filter((a) => a.name.toLowerCase().includes(q)) : x.busiest.slice(0, 8);
  const line = (a: (typeof x.areas)[number]) => `${a.name}: ${n0(a.sales)} flat sales in the last three months, ${pc(a.sales_vs_last_year_pct)} on a year ago; median price ${pc(a.price_vs_last_year_pct)} on a year ago; ${a.offplan_share_pct}% off-plan.`;
  const near = x.handovers.filter((h) => (!q || h.area.toLowerCase().includes(q)) && gap(h.filed, d.today) >= -60).slice(0, 14);
  return yes([
    `Data from DLD, through the engine, to ${long(x.data_as_of)}.`,
    `Dubai: ${n0(t.sales)} flat sales in the last three months, ${pc(t.sales_vs_last_year_pct)} on a year ago; ${t.offplan_share_pct}% off-plan. Prices of the same buildings ${pc(x.phase.price_change_pct)} this year against last year: the engine’s own measure, from DLD sales. The Lens opens with the ValuStrat index, a valuer’s estimate, so its number differs.`,
    ...x.months.slice(-6).map((m) => `${m.month}: ${n0(m.sales)} sales, AED ${m.value_aed_bn} bn.`),
    ...areas.map(line),
    ...busy.filter((a) => !areas.some((y) => y.name === a.name)).map(line),
    ...near.map((h) => `Handover filed ${long(h.filed)}: ${h.name}, ${h.area} [project:p:${h.pn}]${h.pct !== null ? `, ${h.pct}% built` : ''}${lateChance(h.filed, h.late_pct, d.today) !== null ? `, ${h.late_pct}% chance of late` : ''}.`),
    !q && `New launches, ${x.launches.window.replace(/(\d{4}-\d\d-\d\d)/g, (s) => long(s))}: ${x.launches.projects} projects, ${n0(x.launches.sales)} sales. ${x.launches.top.slice(0, 6).map((l) => `${l.name}, ${l.area} [project:${l.key}]: ${l.sales} sold, middle price ${money(l.median_price_aed)}`).join('; ')}.`,
    q && !areas.length && !busy.length && `Atlas publishes no market line for “${name}”. It has: ${[...new Set([...x.areas, ...x.busiest].map((a) => a.name))].join(', ')}.`,
  ]).join('\n');
}

export type Wish = { areas?: string[]; beds?: string; stage?: string; max_aed?: number; min_rating?: string; order?: string };
const O = ['C', 'B', 'BB', 'BBB', 'A', 'AA', 'AAA'];
export function homesFacts(d: Desk, w: Wish): string {
  const type = w.beds?.toLowerCase().replace(/^(\d).*/, '$1 bed') || null;
  const l = buildings().filter((b) => b.name !== NO_NAME && (!w.areas?.length || w.areas.includes(b.area))).map((b) => {
    const mine = d.listings.find((x) => x.building_key === b.key && (!type || x.unit_type.toLowerCase().startsWith(type)));
    return { b, h: homeOf(b, (mine as unknown as ListingRow) ?? null, type) };
  }).filter(({ b, h }) => (!type || h.unit.toLowerCase().startsWith(type)) && (!w.stage || (w.stage === 'ready') === !h.off_plan) && (!w.max_aed || (h.price !== null && h.price <= w.max_aed)) && (!w.min_rating || (!!b.rating && O.indexOf(b.rating) >= O.indexOf(w.min_rating))));
  const by: Record<string, (x: (typeof l)[number]) => number> = { price: (x) => -(x.h.price ?? 1e12), rent: (x) => x.h.net_yield ?? -1, sales: (x) => x.h.sales_12m ?? -1, outlook: (x) => x.b.outlook ?? -1 };
  const f = by[w.order ?? 'outlook'] ?? by.outlook;
  l.sort((x, y) => f(y) - f(x));
  return [`${l.length} buildings match, of ${buildings().length} in Creek Island, Business Bay and JVC. The first ${Math.min(12, l.length)}, by ${w.order === 'price' ? 'the lowest price' : w.order === 'rent' ? 'the highest rent' : w.order === 'sales' ? 'the most sales' : 'Atlas Outlook'}:`,
    ...l.slice(0, 12).map(({ b, h }) => `${b.name} [home:${b.key}], ${b.area}: ${h.unit}, ${h.ours ? 'our listing, asking' : 'typical price'} ${money(h.price)}${h.size_ft2 ? `, ${n0(h.size_ft2)} ft²` : ''}, ${h.off_plan ? 'off-plan' : 'ready'}, ${b.rating ? `rated ${b.rating}, Outlook ${b.outlook}` : 'not rated yet'}, rent ${pct(h.net_yield)} net, ${h.sales_12m ?? 0} sold in 12 months.`)].join('\n');
}

export function costFacts(price: number, down: number, years: number, offPlan: boolean): string {
  const c = costs(price, down, years, { offPlan });
  return `At a price of ${money(price)} (AED ${n0(price)}), ${down}% down, ${years} years, ${SAMPLE_RATE}% a year (a sample rate, not an offer): down payment AED ${n0(c.down)}; DLD fee ${RULES.dld_pct}%: AED ${n0(c.dld)}; our fee ${RULES.fee_pct}% and VAT: AED ${n0(c.fee)}; other fees: AED ${n0(c.rest)}; needed at the start: AED ${n0(c.start)}; loan: AED ${n0(c.loan)}; each month: AED ${n0(c.monthly)}. Rules checked ${long(RULES.checked_on)}.`;
}

export function findFacts(d: Desk, name: string): string {
  const q = name.toLowerCase().trim(), hit = (s: string | null | undefined) => !!s && (s.toLowerCase().includes(q) || q.includes(first(s).toLowerCase()));
  const l = yes([
    ...d.buyers.filter((b) => hit(b.name)).map((b) => `Buyer ${b.name} [buyer:${b.id}]`),
    ...d.deals.filter((x) => !x.lost_on && !x.buyer_id && hit(x.name)).map((x) => `Deal ${dealLine(d, x)}`),
    ...agents(d).filter((p) => hit(p.name)).map((p) => `Agent ${p.name}`),
    ...guess(name).filter((g) => g.sure > 0.45).map((g) => `${g.key.startsWith('p:') ? 'Project' : 'Building'} ${g.name}, ${g.area} [${g.key.startsWith('p:') ? 'project' : 'home'}:${g.key}]${g.sure > 0.99 ? '' : ', a near name'}`),
  ]);
  const dev = [...new Set(buildings().map((b) => b.developer).filter((x): x is string => !!x && x.toLowerCase().includes(q)))].slice(0, 3);
  return [...l, ...dev.map((x) => developerFacts(x) ?? '')].filter(Boolean).join('\n') || `Nothing in Atlas is called “${name}”.`;
}

// What the AI knows before it reads anything: the day, the people, and one line for each buyer, deal and listing.
export function overview(d: Desk, studio = false): string {
  const seen = d.buyers.slice(0, 40), open = openDeals(d);
  const l = [
    `TODAY is ${short(d.today, true)} ${d.today.slice(0, 4)}. The agency is ${d.agency.name}${d.demo ? ', a demo agency with made-up people' : ''}. Engine data to ${long(d.engine.data_as_of?.slice(0, 10))}.`,
    `ASKED BY ${person(d, d.me.id)?.name}, ${d.me.ceo ? 'the CEO, who sees everything' : 'an agent, who sees only their own buyers and deals'}.`,
    `AGENTS: ${agents(d).map((a) => a.name).join(', ')}.`,
    'BUYERS:',
    ...seen.map((b) => { const x = open.find((q) => q.buyer_id === b.id); return `[buyer:${b.id}] ${b.name}, ${b.is_client ? 'client' : b.kind.toLowerCase()}, with ${person(d, b.agent_id)?.name}: ${x ? `${stageName(x.stage).toLowerCase()}, ${home(d, x.building_key)?.name}` : 'no open deal'}. Wants ${briefOf(b) || '—'}${b.limit_aed ?? b.brief.max_aed ? `, limit ${money(b.limit_aed ?? b.brief.max_aed)}` : ''}.`; }),
  ];
  if (studio) for (const b of seen.filter((x) => !x.is_client).slice(0, 12)) if (d.fits[b.id]?.length) l.push(`HOMES FOR ${b.name}:`, ...d.fits[b.id].map(fitLine));
  if (!studio) l.push('OPEN DEALS:', ...open.slice(0, 40).map((x) => dealLine(d, x)));
  const soon = d.meetings.filter((m) => !m.done_on && gap(m.day, d.today) >= 0 && gap(m.day, d.today) < 4).slice(0, 15);
  if (soon.length) l.push('BOOKED, the next days:', ...soon.map((m) => `${short(m.day, true)} ${m.time ?? ''}: ${meetName(d, m)}${m.buyer_id && m.building_key ? `, ${home(d, m.building_key)?.name}` : ''}, ${person(d, m.agent_id)?.name ?? '—'}.`));
  l.push('OUR LISTINGS:', ...d.listings.slice(0, 30).map((x) => listingLine(d, x)));
  return l.map(dot).join('\n');
}
