import { QUESTIONS, type Afile } from './afile';
import { aed } from './calc';
import type { Home } from './piece';
import type { Building as B, Project as Pj, UnitType } from './types';

// The Desk's records and everything read out of them: what is late, what is quiet, the fees, the team, the listings,
// the messages to write. One file, used by the Desk's pages and by the AI on the server, so both say the same number.

export type Building = B;
export type Project = Pj;
export type Person = { id: string; name: string; role: string; title: string | null; photo: string | null; phone: string | null; email: string | null; month_target: number | null; first_reply_min: number | null; fee_share: number };
export type Blocker = { id: string; title: string; found_on?: string; seen?: string[]; status?: string };
export type Moment = { id: string; on: string; title: string; note?: string; done?: boolean };
export type Care = { bought_on?: string; health?: Record<string, number>; why?: string[]; owns?: number; paid?: [number, string, string | null][] };
export type Buyer = { id: string; name: string; kind: string; agent_id: string; is_client: boolean; brief: { areas?: string[]; beds?: string; stage?: string; max_aed_ft2?: number; max_aed?: number; min_rating?: string; note?: string }; afile: Afile; afile_pct: number; phone: string | null; email: string | null; photo: string | null; news_ok: boolean | null; taste: string | null; first_home: boolean | null; residency: string | null; income_aed: number | null; limit_aed: number | null; source: string | null; enquired_on: string | null; last_talk: string | null; prefers: string | null; angle: string | null; blockers: Blocker[]; matches: { key?: string; find?: string; score: number }[]; moments: Moment[]; care: Care; demo: boolean };
export type Deal = { id: string; buyer_id: string | null; name: string | null; agent_id: string; building_key: string; listing_id: string | null; unit: string | null; price_aed: number | null; stage: Stage; reserved_on: string | null; last_activity: string | null; next_step: string | null; next_due: string | null; opened_on: string | null; source: string | null; steps: Record<string, { on?: string; note?: string } | undefined>; offers: { id: string; by: string; aed: number; on: string; note?: string }[]; lost_on: string | null; demo: boolean };
export type Stage = 'enquiry' | 'viewing' | 'offer' | 'reservation' | 'spa' | 'closed';
export type Plan = { stages: [string, number][]; handover: string | null; parts: number };
export type Listing = { id: string; building_key: string; name: string; area: string; unit_type: string; size_ft2: number | null; floor: string | null; asking_aed: number; listed_on: string | null; agent_id: string | null; advert_permit: string | null; permit_ends: string | null; leads: number | null; viewings: number | null; offers: number | null; leads_pf: number | null; leads_by: number | null; spend_aed: number | null; owner_name: string | null; plan: Plan | null; facts: Record<string, string>; demo: boolean };
export type Task = { id: string; title: string; owner_id: string; due: string | null; done_on: string | null; deal_id: string | null; kind: string | null; draft: string | null; job: Job | null; demo: boolean };
// A job the CEO gives to an agent: one home, and the buyers to show it to. `state` is counted by the server from the pieces.
export type Job = { building_key: string; listing_id: string | null; buyers: string[]; given_on: string; state?: Record<string, 'none' | 'draft' | 'sent' | 'opened' | 'replied'> };
export type Meeting = { id: string; day: string; time: string | null; kind: string | null; title: string; agent_id: string | null; buyer_id: string | null; building_key: string | null; minutes: number; done_on: string | null; note: string | null; demo: boolean };
export type Touch = { id: number; buyer_id: string | null; deal_id: string | null; day: string; kind: string; title: string; note: string | null; by_id: string | null; demo: boolean; created_at: string };
export type Reply = { id: string; status: 'waiting' | 'approved' | 'skipped'; text: string; later_until: string | null; decided_at: string | null; to_name: string; title: string; buyer_id: string | null; deal_id: string | null };
export type Invoice = { id: string; deal_id: string | null; payer: string; payer_kind: string; amount: number; status: 'draft' | 'sent' | 'paid' | 'expected'; due_on: string | null; sent_on: string | null; paid_on: string | null; demo: boolean };
export type Licence = { id: string; kind: 'broker' | 'trade' | 'office'; person_id: string | null; number: string | null; ends_on: string | null; renewal: string | null; demo: boolean };
export type Open = { id: number; at: string; kind: string; buyer_id: string | null; piece_id: string; data: Record<string, unknown>; title: string | null; answered: boolean };
export type Fit = Home & { yes: string | null; no: string | null; met: number; of: number; all: { yes: string[]; no: string[] } };
export type AreaNow = { name: string; sales: number; sales_vs_last_year_pct: number; price_vs_last_year_pct: number; offplan_share_pct: number };
export type Handover = { key: string; pn: string; name: string; area: string; filed: string; pct: number | null; on: string | null; late_pct: number | null; risk: string };
export type Dubai = {
  data_as_of: string; engine: string;
  months: { month: string; sales: number; offplan_share_pct: number; value_aed_bn: number }[];
  last_3_months: { sales: number; sales_vs_last_year_pct: number; offplan_share_pct: number };
  areas: AreaNow[]; busiest: AreaNow[];
  changed: { since: string; by_area: { area: string; scored_now: number; rating_up: number; rating_down: number; buy_now: number; buy_then: number; wait_now: number; wait_then: number }[]; counts: Record<string, number>; items: { kind: string; area: string; key: string; name: string; was: string | null; now: string | null; verdict: string | null }[] };
  leaders: { key: string; name: string; verdict: string; timing: string }[];
  handovers: Handover[];
  handovers_dubai: { projects: number; units: number; by_month: Record<string, number>; source: string };
  launches: { projects: number; sales: number; window: string; top: { key: string; name: string; area: string; first_sale: string; sales: number; median_price_aed: number }[] };
  phase: { phase: string; side: string; price_change_pct: number; sales_change_pct: number; offplan_share_pct: number; last_3_months: { home_sales: number; vs_last_year_pct: number }; if_turns: string };
  phase_areas: { area: string; price_aed_sqm: number; momentum_pct: number | null; yield_pct: number | null; life: number | null; people: number | null; labels: string[] }[];
  money: { dubai: { year: number; total_aed_bn: number; aed_bn: Record<string, number>; sales: Record<string, number> }[]; areas: { area: string; total_aed_m: number; change_pct: number | null }[] };
};
export type Desk = {
  today: string; now: string; demo: boolean; ai: boolean; me: { id: string; ceo: boolean };
  agency: { id: string; name: string; mark: string | null; city: string | null; office_no: string | null; trade_licence_no: string | null; month_target: number | null; demo: boolean };
  people: Person[]; buyers: Buyer[]; deals: Deal[]; listings: Listing[]; tasks: Task[]; meetings: Meeting[]; touches: Touch[]; replies: Reply[]; invoices: Invoice[]; licences: Licence[];
  watches: { key: string; alerts: string[] }[]; seen: string[]; links: { id: string; state: string; note: string | null; at: string }[];
  approvals: { id: string; piece_id: string; asked_at: string; asked_by: string; title: string; kind: string; buyer_id: string | null }[]; opens: Open[];
  homes: Record<string, Building>; projects: Record<string, Project>; fits: Record<string, Fit[]>; dubai: Dubai; engine: { name: string | null; data_as_of: string | null }; counts: { projects: number; buildings: number };
};

// One name for each area, however a record spells it.
export function tidy(d: Desk): Desk {
  for (const l of d.listings) l.area = area(l.area);
  for (const b of d.buyers) if (b.brief.areas) b.brief.areas = b.brief.areas.map(area);
  return d;
}
export const month = (m: string | undefined) => (m ? `${MON[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}` : '—');
// A list of names at the end of a sentence: “Layla H.” brings its own full stop.
export const names = (l: (string | null | undefined)[]) => { const x = l.filter(Boolean) as string[]; return x.length < 2 ? x[0] ?? '' : x.slice(0, -1).join(', ') + ' and ' + x[x.length - 1]; };
export const stop = (s: string) => (s.endsWith('.') ? s : s + '.');

// --- dates and money --------------------------------------------------------------------------------

const T = (s: string) => Date.parse(s + 'T00:00:00Z');
export const gap = (a: string, b: string) => Math.round((T(a) - T(b)) / 864e5);
export const plus = (day: string, n: number) => new Date(T(day) + n * 864e5).toISOString().slice(0, 10);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const part = (d: string) => [Number(d.slice(8, 10)), MON[Number(d.slice(5, 7)) - 1], d.slice(0, 4)] as const;
export const short = (d: string | null | undefined, week = false) => (d ? `${week ? DAY[new Date(T(d)).getUTCDay()] + ' ' : ''}${part(d)[0]} ${part(d)[1]}` : '—');
export const long = (d: string | null | undefined) => (d ? part(d).join(' ') : '—');
export const monYear = (d: string | null | undefined) => (d ? `${part(d)[1]} ${part(d)[2]}` : '—');
// The first letter small, unless the word is written in capitals (SPA, NOC).
export const lc = (s: string | null | undefined) => (!s ? '' : /^[A-Z]{2}/.test(s) ? s : s[0].toLowerCase() + s.slice(1));
// A title inside a sentence: “viewing pack”, but “Maison Elysee III brochure”.
export const inLine = (d: Desk, s: string) => (Object.values(d.homes).some((h) => s.startsWith(h.name)) ? s : lc(s));
// The engine writes its days as 2026-05-30. People read 30 May 2026.
export const dated = (s: string | null | undefined) => (s ?? '').replace(/\d{4}-\d\d-\d\d/g, (x) => long(x));
export const when = (d: string, today: string) => { const n = gap(d, today); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n < 0 ? short(d) : n < 14 ? `in ${n} days` : short(d); };
export const lateBy = (d: string, today: string) => { const n = gap(today, d); return n <= 0 ? null : `${n} day${n > 1 ? 's' : ''} late`; };
export const money = aed;
export const n0 = (v: number | null | undefined) => (v == null ? '—' : Math.round(v).toLocaleString('en-US'));
// A count with its word: 1 lead, 2 leads.
export const cnt = (n: number | null | undefined, one: string, many = one + 's') => `${n0(n)} ${n != null && Math.round(n) === 1 ? one : many}`;
export const isViewing = (m: { kind: string | null }) => /viewing/i.test(m.kind ?? '');
export const pct = (v: number | null | undefined, dp = 1) => (v == null ? '—' : (v * 100).toFixed(dp) + '%');
export const first = (n: string | null | undefined) => (n ?? '').split(' ')[0];
export const area = (a: string) => (/Jumeirah Village/.test(a) ? 'JVC' : a);
export const FEE = 0.02;
export const STAGES: { id: Stage; name: string }[] = [
  { id: 'enquiry', name: 'Enquiry' }, { id: 'viewing', name: 'Viewing' }, { id: 'offer', name: 'Offer' }, { id: 'reservation', name: 'Reservation' }, { id: 'spa', name: 'SPA signed' }, { id: 'closed', name: 'Closed' },
];
export const stageName = (s: string) => STAGES.find((x) => x.id === s)?.name ?? s;

// --- reading the records ----------------------------------------------------------------------------

export const person = (d: Desk, id: string | null | undefined) => d.people.find((p) => p.id === id) ?? null;
export const home = (d: Desk, key: string | null | undefined): Building | null => (key ? d.homes[key] ?? null : null);
export const buyer = (d: Desk, id: string | null | undefined) => d.buyers.find((b) => b.id === id) ?? null;
export const pc = (v: number) => `${v > 0 ? '+' : ''}${v}%`;
// Two price numbers for Dubai stand in Atlas, and they are not the same thing. The Desk says which one is here.
export const PRICE_NOTE = 'Atlas Engine, from DLD sales: the same buildings, this year against last year. The Lens opens with the ValuStrat index, a valuer’s estimate, so the two differ.';
export const meetName = (d: Desk, m: Meeting) => { const b = buyer(d, m.buyer_id), h = home(d, m.building_key); const t = b && !m.title.includes(first(b.name)) ? `${m.title}: ${b.name}` : m.title; return h && !b ? `${t}: ${h.name}` : t; };
export const agents = (d: Desk) => d.people.filter((p) => p.role === 'agent');
export const beds = (unit: string | null | undefined) => (unit ?? '').split(',')[0].trim();
export const sizeOf = (unit: string | null | undefined) => { const m = (unit ?? '').match(/([\d,]+)\s*ft/); return m ? Number(m[1].replace(/,/g, '')) : null; };
export function unitRow(b: Building | null, type: string | null | undefined): UnitType | null {
  const t = beds(type).toLowerCase();
  return b?.units.find((u) => t && u.type.toLowerCase().startsWith(t)) ?? null;
}
export function fairOf(b: Building | null, type: string | null | undefined, size: number | null | undefined): number | null {
  const u = unitRow(b, type);
  return u?.fair_ft2 && size ? u.fair_ft2 * size : null;
}
export const isReady = (b: Building | null) => !!b && (b.off_plan === false || /handed over|first ready/i.test(b.risk_note ?? ''));
export const readySince = (b: Building | null) => (b?.risk_note ?? '').match(/(\d{4}-\d\d-\d\d)/)?.[1] ?? null;
export function handoverLine(b: Building | null): string {
  if (!b) return '—';
  if (isReady(b)) { const s = readySince(b) ?? b.handover; return s ? 'Ready since ' + monYear(s) : 'Ready'; }
  return b.handover ? 'Hands over ' + long(b.handover) : 'Handover not filed';
}
// The chance of a late handover is scored one year after a launch. Close to the filed date, or past it, it says nothing any
// more: what is built, and the days that are left, say it.
export const NEAR = 90;
export const lateChance = (filed: string | null | undefined, pct: number | null | undefined, today: string): number | null => (pct == null || (filed && gap(filed, today) <= NEAR) ? null : pct);
export function handoverFacts(h: { filed: string | null; built: number | null; late: number | null }, today: string): { built: string; left: string; bad: boolean } {
  const n = h.filed ? gap(h.filed, today) : null, c = lateChance(h.filed, h.late, today);
  return { built: h.built === null ? 'Built: not filed' : h.built + '% built', left: n === null ? '' : n < 0 ? `${cnt(-n, 'day')} past the date` : c !== null ? `${c}% chance of late` : n === 0 ? 'due today' : `${cnt(n, 'day')} left`, bad: n !== null && (n < 0 || (n <= NEAR ? (h.built ?? 100) < 90 : (c ?? 0) >= 40)) };
}
export const live = (d: Desk) => d.deals.filter((x) => !x.lost_on);
export const openDeals = (d: Desk) => live(d).filter((x) => x.stage !== 'closed');
export const quietDays = (d: Desk, x: Deal) => (x.last_activity ? gap(d.today, x.last_activity) : 0);
export const quiet = (d: Desk) => openDeals(d).filter((x) => quietDays(d, x) >= 7).sort((a, b) => quietDays(d, b) - quietDays(d, a));
export const lateDeals = (d: Desk) => openDeals(d).filter((x) => x.next_due && gap(d.today, x.next_due) > 0);
export const sum = (l: Deal[]) => l.reduce((n, x) => n + (x.price_aed ?? 0), 0);
export type Period = 'month' | 'quarter' | 'year';
export function inPeriod(day: string | null, today: string, p: Period): boolean {
  if (!day || gap(day, today) > 0) return false;
  if (day.slice(0, 4) !== today.slice(0, 4)) return false;
  if (p === 'year') return true;
  const m = Number(day.slice(5, 7)), t = Number(today.slice(5, 7));
  return p === 'month' ? m === t : Math.ceil(m / 3) === Math.ceil(t / 3);
}
export const reserved = (d: Desk, p: Period = 'month') => live(d).filter((x) => inPeriod(x.reserved_on, d.today, p));
export const monthWord = (today: string) => new Date(T(today)).toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'long' });
export const daysIn = (today: string) => new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0)).getUTCDate();

export type Mate = ReturnType<typeof team>[number];
export function team(d: Desk, p: Period = 'month') {
  return agents(d).map((a) => {
    const mine = openDeals(d).filter((x) => x.agent_id === a.id);
    const res = reserved(d, p).filter((x) => x.agent_id === a.id);
    const late = lateDeals(d).filter((x) => x.agent_id === a.id);
    const lateTasks = d.tasks.filter((t) => t.owner_id === a.id && !t.done_on && t.due && gap(d.today, t.due) > 0);
    const bs = d.buyers.filter((b) => b.agent_id === a.id);
    const target = a.month_target === null ? null : a.month_target * (p === 'month' ? 1 : p === 'quarter' ? 3 : 12);
    return { ...a, open: mine, res, value: sum(res), fee: sum(res) * FEE, late, lateTasks, target, afile: bs.length ? Math.round(bs.reduce((n, b) => n + b.afile_pct, 0) / bs.length) : null, room: mine.filter((x) => ['enquiry', 'viewing', 'offer'].includes(x.stage)).length };
  });
}

// Who reserved the most this period; where two are level, the one with the higher sales, and who they are level with.
export function bestOf(d: Desk, p: Period = 'month') {
  const l = team(d, p).sort((a, b) => b.res.length - a.res.length || b.value - a.value), top = l[0];
  return top ? { ...top, level: l.slice(1).filter((a) => a.res.length === top.res.length) } : null;
}

// --- listings ---------------------------------------------------------------------------------------

export type Shelfed = Listing & { b: Building | null; fair: number | null; over: number | null; days: number | null; rating: string | null; fits: Buyer[]; act: { do: 'push' | 'cut' | 'tell' | 'drop' | 'hold'; word: string; why: string } };
export function stock(d: Desk): Shelfed[] {
  return d.listings.map((l) => {
    const b = home(d, l.building_key);
    const fair = fairOf(b, l.unit_type, l.size_ft2);
    const over = fair ? l.asking_aed / fair - 1 : null;
    const days = l.listed_on ? gap(d.today, l.listed_on) : null;
    const fits = d.buyers.filter((x) => !x.is_client && ((x.matches.some((m) => m.key === l.building_key) && (!x.brief.beds || beds(l.unit_type).startsWith(x.brief.beds))) || meets(d, x.id, l.building_key)));
    const onIt = openDeals(d).find((x) => x.listing_id === l.id && x.buyer_id);
    const late = b && !isReady(b) && b.handover ? gap(d.today, b.handover) : 0;
    const good = ['AAA', 'AA', 'A'].includes(b?.rating ?? '');
    const lead = `${l.leads ?? 0} lead${l.leads === 1 ? '' : 's'}${days !== null ? ` in ${cnt(days, 'day')}` : ''}`;
    const act: Shelfed['act'] = onIt
      ? { do: 'hold', word: 'Hold the price', why: `${onIt.name} is on it: ${stageName(onIt.stage).toLowerCase()}${onIt.next_due ? ' ' + when(onIt.next_due, d.today) : ''}` }
      : late > 30
        ? { do: 'tell', word: 'Tell buyers', why: `handover ${cnt(Math.round(late / 30), 'month')} late${b?.pct_built ? `, ${b.pct_built}% built` : ''}` }
        : over !== null && over >= 0.08
          ? { do: 'cut', word: 'Cut to fair', why: `${lead}, ${Math.round(over * 100)}% over fair` }
          : good
            ? { do: 'push', word: 'Push', why: `${lead}${over !== null ? ', priced near fair' : ''}` }
            : { do: 'drop', word: 'Decide', why: `rated ${b?.rating ?? '—'}, ${lead}` };
    return { ...l, b, fair, over, days, rating: b?.rating ?? null, fits, act };
  });
}

// --- who is new, and what fits them -----------------------------------------------------------------

// A home meets a brief when every ask we know is met. One ask missed is not “what you asked for”.
export const full = (f: Fit) => f.of > 0 && f.met === f.of;
export const meets = (d: Desk, buyerId: string, key: string) => (d.fits[buyerId] ?? []).some((f) => f.key === key && f.ours && full(f));
// New: asked since yesterday, no deal and no talk yet.
export const newBuyers = (d: Desk) => d.buyers.filter((b) => !b.is_client && b.enquired_on && gap(d.today, b.enquired_on) >= 0 && gap(d.today, b.enquired_on) <= 1 && !b.last_talk && !live(d).some((x) => x.buyer_id === b.id));
export const newHomes = (d: Desk) => stock(d).filter((l) => l.days !== null && l.days >= 0 && l.days <= 1);
// Holmes puts the homes in order: all asks met first, then the Life Match, then our own listings, then the Outlook.
export function picks(d: Desk, b: Buyer): (Fit & { lm: number | null })[] {
  const life = (k: string) => (b.afile_pct >= 50 ? b.matches.find((m) => m.key === k)?.score ?? null : null);
  return (d.fits[b.id] ?? []).map((f) => ({ ...f, lm: life(f.key) })).sort((x, y) => Number(full(y)) - Number(full(x)) || (y.lm ?? 0) - (x.lm ?? 0) || y.met / (y.of || 1) - x.met / (x.of || 1) || Number(y.ours) - Number(x.ours) || (y.outlook ?? 0) - (x.outlook ?? 0));
}
export const jobsOf = (d: Desk, key?: string) => d.tasks.filter((t) => t.job && (!key || t.job.building_key === key));
export const JOB_WORD = { none: 'not made yet', draft: 'a draft is ready', sent: 'sent, not opened yet', opened: 'opened it', replied: 'answered' } as const;

// --- the closing steps of a deal --------------------------------------------------------------------

export function closing(d: Desk, x: Deal): { id: string; name: string; note: string; done: string | null; now: boolean }[] {
  const b = home(d, x.building_key);
  const ready = isReady(b);
  const at = STAGES.findIndex((s) => s.id === x.stage);
  const p = x.price_aed ?? 0;
  const ours = !!x.listing_id;
  const list: [string, string, string, number][] = ready
    ? [
        ['formb', 'Form B signed', 'Buyer and agency agreement', 2],
        ...(ours ? ([['forma', 'Form A signed', 'The owner listed with us', 1]] as [string, string, string, number][]) : []),
        ['bank', 'Mortgage pre-approval, or proof of cash', 'From the buyer’s bank', 3],
        ['viewing', 'Viewing', x.stage === 'viewing' && x.next_due ? 'Set for ' + short(x.next_due, true) : 'The home seen by the buyer', 2],
        ['offer', 'Offer accepted', 'Offer letter, then the owner’s answer', 3],
        ['formf', 'Form F (MOU) and 10% deposit', `${money(p * 0.1)} cheque held by the agency`, 4],
        ['noc', 'Developer NOC', 'Asked once Form F is signed', 5],
        ['transfer', 'Transfer at a DLD trustee office', `4% DLD fee, ${money(p * 0.04)}, paid by the buyer`, 5],
      ]
    : [
        ['formb', 'Form B signed', 'Buyer and agency agreement', 2],
        ['choose', 'Home and payment plan chosen', 'With the developer’s sales team', 3],
        ['reserve', 'Reservation form and booking fee', 'Paid to the project’s escrow account', 4],
        ['spa', 'SPA signed', 'Sale and purchase agreement with the developer', 4],
        ['oqood', 'Registered with DLD (Oqood)', `4% DLD fee, ${money(p * 0.04)}`, 5],
        ['plan', 'Instalments paid on time', 'As in the payment plan', 6],
        ['keys', 'Handover, snagging and keys', b?.handover ? 'Filed for ' + long(b.handover) : 'The date is not filed', 6],
      ];
  let seenNow = false;
  return list.map(([id, name, note, from]) => {
    const s = x.steps[id];
    const auto = at >= from ? 'before' : null;
    const mine = id === 'formb' || id === 'forma' ? d.touches.find((t) => t.deal_id === x.id && t.kind === 'form' && t.title.toLowerCase().startsWith(id === 'formb' ? 'form b' : 'form a'))?.day ?? null : null;
    const done = s?.on ?? mine ?? auto;
    const now = !done && !seenNow;
    if (now) seenNow = true;
    return { id, name, note: s?.note ?? note, done, now };
  });
}
export function offerPlan(d: Desk, x: Deal) {
  const b = home(d, x.building_key);
  const size = sizeOf(x.unit);
  const u = unitRow(b, x.unit);
  const l = d.listings.find((q) => q.id === x.listing_id) ?? null;
  const by = buyer(d, x.buyer_id);
  const fair = fairOf(b, x.unit, size);
  const ask = l?.asking_aed ?? x.price_aed;
  if (!fair || !ask || !size) return null;
  const r = (v: number) => Math.round(v / 1e4) * 1e4;
  const typical = u?.price_ft2 ? u.price_ft2 * size : null;
  const open = r(Math.min(fair, typical ?? fair) * 0.985);
  const lo = r(Math.min(fair, typical ?? fair)), hi = r(fair * 1.01);
  return { fair, ask, typical, typicalFt: u?.price_ft2 ?? null, sales: u?.sales_12m ?? null, limit: by?.limit_aed ?? null, open, lo, hi, over: ask / fair - 1, err: b?.usual_error ?? null, ours: !!l, size };
}

// --- blockers, and what to say ----------------------------------------------------------------------

export function script(d: Desk, b: Buyer, x: Blocker): string {
  const deal = openDeals(d).find((q) => q.buyer_id === b.id);
  const h = home(d, deal?.building_key) ?? home(d, b.matches[0]?.key);
  const fair = deal ? fairOf(h, deal.unit, sizeOf(deal.unit)) : null;
  const odds = h?.odds_3y ? `homes rated ${h.rating} beat their area ${h.odds_3y}% of the time over three years` : null;
  if (x.id === 'top') return `“Don’t pay the asking.${fair ? ` The fair price for this home is ${money(fair)}` : ''}${odds ? `${fair ? ', and ' : ' '}${odds}` : ''}. You’re buying for years, not for next year.”`;
  if (x.id === 'yield') { const u = unitRow(h, deal?.unit); return `“After the service charge, homes like this one here bring about ${pct(u?.net_yield ?? h?.net_yield)} net a year${u?.leases_12m ? `, from ${u.leases_12m} leases in the last 12 months` : ''}. Let’s put that next to the bank’s own rate, not mine.”`; }
  if (x.id === 'price') return `“You told me the price is a stretch.${deal && fair && deal.price_aed && deal.price_aed > fair ? ` The fair price for this home is ${money(fair)}, so there is room to ask.` : ''} Let’s see what we offer first, and what else you like below it.”`;
  if (x.id === 'answer') return '“I’m calling the seller’s agent again today, and I’ll tell you what they say either way. Meanwhile here are two more homes that fit, so you’re never waiting on one person.”';
  if (x.id === 'first') return '“After the offer there are five steps, and I’m with you at each one. Let me write them down with the dates and who pays what.”';
  return `“You said: ${x.title.startsWith('“') ? x.title.slice(1, -1) : lc(x.title)}. What would you need to see to feel sure about it?”`;
}
export const missing = (b: Buyer) => QUESTIONS.filter((q) => !b.afile[q.id]);

// --- messages Today.ai drafts -----------------------------------------------------------------------

export type Draft = { id: string; to: string; buyer_id: string | null; deal_id: string | null; listing_id?: string | null; task_id?: string; invoice_id?: string; from: Person | null; title: string; why: string; source: string; channel: string; text: string; facts: [string, string, string][]; how: string; due?: string; urgent: boolean; photo: string | null };
export function drafts(d: Desk, all = false): Draft[] {
  const out: Draft[] = [];
  const hi = (n: string) => `Hi ${first(n)},`;
  const put = (x: Omit<Draft, 'photo'>) => {
    const r = d.replies.find((q) => q.id === x.id);
    if (!all && r && (r.status !== 'waiting' || (r.later_until && gap(r.later_until, d.today) > 0))) return;
    out.push({ ...x, text: r?.text ?? x.text, photo: buyer(d, x.buyer_id)?.photo ?? null });
  };
  // A handover date that passed, for each client who bought there.
  for (const x of openDeals(d).filter((q) => q.stage === 'spa')) {
    const b = home(d, x.building_key);
    if (!b || isReady(b) || !b.handover || !x.name) continue;
    const n = gap(d.today, b.handover);
    if (n < 0 || n > 60) continue;
    const next = buyer(d, x.buyer_id)?.care.paid?.find((q) => q[1] === 'due');
    put({ id: `handover:${x.id}`, to: x.name, buyer_id: x.buyer_id, deal_id: x.id, from: person(d, x.agent_id), title: 'Handover update', why: 'The filed handover date has passed', source: 'ENGINE + DLD', channel: 'WhatsApp', urgent: true,
      text: `${hi(x.name)} a quick update on ${b.name}. The handover date the developer filed with DLD was ${long(b.handover)}, and it has now passed.${b.pct_built ? ` The last DLD reading showed the building ${b.pct_built}% built${b.built_on ? ` (${short(b.built_on)})` : ''}.` : ''} We are asking the developer for the new date and will tell you as soon as we have it in writing.${next?.[2] ? ` Your next instalment stays on ${short(next[2])}.` : ''}`,
      facts: [['Filed handover', long(b.handover), 'DLD'], ...(b.pct_built ? ([['Built at the last reading', `${b.pct_built}%${b.built_on ? ' on ' + short(b.built_on) : ''}`, 'DLD']] as [string, string, string][]) : []), ],
      how: 'Leads with what we know, says when they hear next, and makes no guess at the new date.' });
  }
  // Promises: tasks with a message already written.
  for (const t of d.tasks.filter((q) => !q.done_on && q.draft)) {
    const x = d.deals.find((q) => q.id === t.deal_id);
    const to = x?.name ?? 'the client';
    put({ id: `task:${t.id}`, to, buyer_id: x?.buyer_id ?? null, deal_id: t.deal_id, task_id: t.id, from: person(d, t.owner_id), title: t.title.replace(/^Send (the )?/i, '').replace(/ to .+$/, '').replace(/^./, (c) => c.toUpperCase()), why: t.due && gap(d.today, t.due) > 0 ? `Promised, ${lateBy(t.due, d.today)}` : t.due ? 'Due ' + when(t.due, d.today) : 'Promised', source: 'DESK', channel: 'WhatsApp', text: t.draft ?? '', facts: [], how: 'It keeps the promise first and offers a call.', due: t.due ?? undefined, urgent: !!t.due && gap(d.today, t.due) >= 0 });
  }
  // Enquiries that wait for a first answer.
  for (const x of openDeals(d).filter((q) => q.stage === 'enquiry' && q.name)) {
    const b = home(d, x.building_key);
    const u = unitRow(b, x.unit);
    put({ id: `enquiry:${x.id}`, to: x.name as string, buyer_id: x.buyer_id, deal_id: x.id, from: person(d, x.agent_id), title: x.next_step === 'Send the brochure' ? `${b?.name ?? 'Project'} brochure` : `First answer on ${b?.name ?? 'the home'}`, why: `Enquiry waiting${x.next_due ? ', due ' + when(x.next_due, d.today) : ''}`, source: 'DESK', channel: 'WhatsApp', urgent: !!x.next_due && gap(d.today, x.next_due) >= 0,
      text: `${hi(x.name as string)} thank you for asking about ${b?.name ?? 'the home'}${b ? ` in ${b.area}` : ''}. ${beds(x.unit) ? `The ${beds(x.unit)} you asked about is ${sizeOf(x.unit) ? `about ${n0(sizeOf(x.unit))} ft²` : 'available'}${x.price_aed ? `, at ${money(x.price_aed)}` : ''}. ` : ''}${b ? handoverLine(b) + '. ' : ''}I can send the floor plans today. Are you buying to live in it, or to rent it out?`,
      facts: [...(b?.rating ? ([['Atlas Outlook', b.rating, 'ENGINE']] as [string, string, string][]) : []), ...(u?.sales_12m ? ([['Sold in 12 months', `${u.sales_12m} ${u.type}`, 'DLD']] as [string, string, string][]) : [])], how: 'Answers the question, then asks the one thing that decides what to show next.', due: x.next_due ?? undefined });
  }
  // Buyers who are looking, with homes that fit and no answer from us lately.
  for (const b of d.buyers.filter((q) => !q.is_client && !openDeals(d).some((x) => x.buyer_id === q.id))) {
    const f = picks(d, b).filter(full).slice(0, 3);
    if (!f.length) continue;
    put({ id: `fits:${b.id}:${f.map((h) => h.key.slice(-4)).join('')}`, to: b.name, buyer_id: b.id, deal_id: null, from: person(d, b.agent_id), title: `${f.length} homes that fit`, why: `${f.length} homes meet the brief`, source: 'ENGINE', channel: b.prefers === 'Email' ? 'Email' : 'WhatsApp', urgent: false,
      text: `${hi(b.name)} I found ${f.length === 1 ? 'a home' : f.length + ' homes'} that meet${f.length === 1 ? 's' : ''} what you asked for:\n${f.map((h) => `• ${h.name}, ${h.area}: ${h.unit}${h.price ? ', about ' + money(h.price) : ''}${h.rating ? `, rated ${h.rating}` : ''}`).join('\n')}\nWould you like to see them this week?`,
      facts: f.map((h) => [h.name, `${h.rating ?? 'not rated'} · ${h.met} of ${h.of} asks met`, 'ENGINE']), how: 'Short, with one line for each home and one question.' });
  }
  // Meetings of tomorrow, confirmed today.
  for (const m of d.meetings.filter((q) => !q.done_on && gap(q.day, d.today) === 1 && q.buyer_id)) {
    const b = buyer(d, m.buyer_id);
    if (b) put({ id: `meet:${m.id}`, to: b.name, buyer_id: b.id, deal_id: openDeals(d).find((x) => x.buyer_id === b.id)?.id ?? null, from: person(d, m.agent_id), title: `Confirm the ${lc(m.title)}`, why: `Tomorrow at ${m.time ?? '—'}`, source: 'DESK', channel: 'WhatsApp', urgent: false, text: `${hi(b.name)} just confirming our ${m.title.toLowerCase()} tomorrow at ${m.time}${home(d, m.building_key) ? ` about ${home(d, m.building_key)?.name}` : ''}. Does the time still work for you?`, facts: [], how: 'One line, easy to answer.' });
  }
  // A fee that is late.
  for (const i of d.invoices.filter((q) => q.status === 'sent' && q.due_on && gap(d.today, q.due_on) > 0)) {
    const x = d.deals.find((q) => q.id === i.deal_id);
    const b = home(d, x?.building_key);
    const over = b?.handover && !isReady(b) && gap(d.today, b.handover) > 0;
    put({ id: `chase:${i.id}`, to: `Accounts, ${i.payer}`, buyer_id: null, deal_id: i.deal_id, invoice_id: i.id, from: person(d, d.me.id), title: `Chase ${money(i.amount)}`, why: `Invoice ${lateBy(i.due_on as string, d.today)}`, source: 'DESK', channel: 'Email', urgent: true, text: `Dear team, our invoice of ${long(i.sent_on)} for ${'AED ' + n0(i.amount)}${b ? ` (${b.name}${x?.name ? `, unit sold to ${x.name}` : ''})` : ''} fell due on ${long(i.due_on)}. Could you confirm the payment date?${over ? ` We would also welcome an update on the handover filed for ${long(b?.handover)}, which our client is asking about.` : ''}`, facts: [['Sent', long(i.sent_on), 'DESK'], ['Due', long(i.due_on), 'DESK']], how: 'Both open questions in one message.' });
  }
  // An instalment coming.
  for (const b of d.buyers) for (const q of b.care.paid ?? []) if (q[1] === 'due' && q[2] && gap(q[2], d.today) >= 0 && gap(q[2], d.today) <= 10) {
    const x = d.deals.find((y) => y.buyer_id === b.id && y.stage === 'spa');
    put({ id: `pay:${b.id}:${q[2]}`, to: b.name, buyer_id: b.id, deal_id: x?.id ?? null, from: person(d, b.agent_id), title: 'Instalment reminder', why: `Due ${when(q[2], d.today)}`, source: 'DESK', channel: 'WhatsApp', urgent: false, text: `${hi(b.name)} a reminder that your next instalment${x?.price_aed ? `, ${money((x.price_aed * q[0]) / 100)} (${q[0]}%),` : ''} is due on ${long(q[2])}. I can send the account details again if that helps.`, facts: [], how: 'A week before, with the amount.' });
  }
  return out.sort((a, b) => Number(b.urgent) - Number(a.urgent));
}

// --- alerts -----------------------------------------------------------------------------------------

export type Alert = { key: string; kind: 'needs' | 'deals' | 'market'; tone: 'bad' | 'good' | 'info'; title: string; sub: string; to: string };
export function alerts(d: Desk): Alert[] {
  const a: Alert[] = [];
  for (const o of d.opens.slice(0, 12)) { const b = buyer(d, o.buyer_id); if (!b) continue; const w: Record<string, string> = { opened: 'opened', question: 'asked a question on', viewing: 'asked for a viewing on', reply: 'replied to', changed: 'changed the brief on', answered: 'answered on', read: '' }; if (w[o.kind]) a.push({ key: 'open:' + o.id, kind: 'needs', tone: o.kind === 'opened' ? 'good' : 'info', title: `${b.name} ${w[o.kind]} ${o.title ?? 'the page'}`, sub: 'Studio · ' + new Date(o.at).toLocaleString('en-GB', { timeZone: 'Asia/Dubai', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), to: '/studio/open/' + o.piece_id }); }
  for (const p of d.approvals) a.push({ key: 'ok:' + p.id, kind: 'needs', tone: 'info', title: `${p.title} waits for your OK`, sub: 'Studio · ' + (person(d, p.asked_by)?.name ?? ''), to: '/studio/open/' + p.piece_id });
  for (const x of openDeals(d)) {
    const b = home(d, x.building_key);
    if (b && x.stage === 'spa' && !isReady(b) && b.handover && gap(d.today, b.handover) >= 0 && gap(d.today, b.handover) < 30) a.push({ key: `late:${x.id}`, kind: 'needs', tone: 'bad', title: `${b.name} missed its filed handover date`, sub: `Engine · DLD · ${x.name} owns there`, to: `/desk/deals/${x.id}` });
    if (x.reserved_on && gap(d.today, x.reserved_on) <= 1) a.push({ key: `new:${x.id}`, kind: 'deals', tone: 'good', title: `${x.name} reserved ${b?.name ?? ''} · ${money(x.price_aed)}`, sub: `${person(d, x.agent_id)?.name} · ${when(x.reserved_on, d.today)}`, to: `/desk/deals/${x.id}` });
    if (quietDays(d, x) >= 9 && x.next_due && gap(d.today, x.next_due) > 0) a.push({ key: `quiet:${x.id}:${x.last_activity}`, kind: 'needs', tone: 'bad', title: `${x.name}: no movement for ${quietDays(d, x)} days`, sub: `${person(d, x.agent_id)?.name} · ${x.next_step}, ${lateBy(x.next_due, d.today)}`, to: `/desk/deals/${x.id}` });
    if (x.next_step && /SPA/.test(x.next_step) && x.next_due && gap(x.next_due, d.today) >= 0 && gap(x.next_due, d.today) <= 3 && b && ['B', 'C'].includes(b.rating ?? '')) a.push({ key: `sign:${x.id}`, kind: 'deals', tone: 'info', title: `${x.name} signs ${when(x.next_due, d.today)}; the home is rated ${b.rating}`, sub: `${person(d, x.agent_id)?.name} · before ${short(x.next_due, true)}`, to: `/desk/deals/${x.id}` });
  }
  for (const l of d.listings) if (l.permit_ends && gap(l.permit_ends, d.today) <= 14) a.push({ key: `permit:${l.id}:${l.permit_ends}`, kind: 'needs', tone: 'bad', title: `The advert permit of ${l.name} ends ${when(l.permit_ends, d.today)}`, sub: 'Licences · ' + (person(d, l.agent_id)?.name ?? ''), to: '/desk/licences' });
  for (const l of d.licences) if (l.ends_on && l.person_id && gap(l.ends_on, d.today) <= 20) a.push({ key: `card:${l.id}:${l.ends_on}`, kind: 'needs', tone: 'bad', title: `${person(d, l.person_id)?.name}’s broker card ends ${when(l.ends_on, d.today)}`, sub: 'Licences', to: '/desk/licences' });
  const drop = [...d.dubai.changed.by_area].sort((x, y) => x.buy_now - x.buy_then - (y.buy_now - y.buy_then))[0];
  if (drop && drop.buy_now !== drop.buy_then) a.push({ key: 'buy:' + d.dubai.data_as_of, kind: 'market', tone: 'info', title: `Buy calls in ${drop.area} went from ${drop.buy_then} to ${drop.buy_now}`, sub: 'Engine · data to ' + short(d.dubai.data_as_of), to: '/desk/news' });
  return a;
}
export const unread = (d: Desk) => alerts(d).filter((x) => !d.seen.includes(x.key));
