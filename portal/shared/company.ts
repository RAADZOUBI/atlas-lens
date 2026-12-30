// The whole company, read out of its records: what came out yesterday, what runs today, what is due. Every figure on the
// Desk's Company overview is counted here, from the same records its lists open. Nothing is typed in as a result.

export type Now = 'client' | 'launch' | 'office' | 'leave';
export type Staff = { name: string; team: string; lead: boolean; title: string; photo: string | null; now: Now; leave?: [string, string]; birthday?: string };
export type LeadStatus = 'potential' | 'viewing' | 'interested' | 'matched' | 'no_answer' | 'not_contacted';
export type Match = { key: string; name: string; area: string; unit: string; price: number | null; rating: string | null; met: number; of: number; asks: [string, boolean | null][]; picture: string | null };
export type Lead = { name: string; type: string; photo?: string; source: string; team: string; by: string; came: string; status: LeadStatus; contacted: string | null; brief: { areas: string[]; stage: string; beds: string; min_rating: string; max_aed: number; max_aed_ft2?: number }; minutes?: number; opened?: number; viewing?: string; given?: { team: string; by: string }; match?: Match | null };
export type Message = { who: 'buyer' | 'developer' | 'client' | 'supplier'; channel: 'WhatsApp' | 'Email'; from: string; team: string | null; subject: string; got: string; answered: string | null; first?: boolean; text?: string; draft?: string };
export type CoDeal = { client: string; team: string; key: string; name: string; area: string; unit: string; price: number; stage: 'viewing' | 'offer' | 'contract' | 'closed' | 'lost'; closed?: string; source?: string; age?: number; lost?: string; why?: string; waits?: 'buyer' | 'developer' | 'document' | null; doc?: string; signs?: string; at?: string; moved?: string; last?: string; asked?: string };
export type Cash = { dir: 'in' | 'out'; what: string; party: string; amount: number; due: string; paid: string | null; risk?: string; needs?: string; draft?: string; reminded?: string };
export type Request = { title: string; amount: number | null; detail: string; team: string | null; status: 'waiting' | 'approved' | 'declined' };
export type Meet = { time: string; what: 'Viewing' | 'Client meeting' | 'Internal'; title: string; who: string | null; team: string | null };
export type Target = { team: string; month: string; target: number; done: number };
export type KeyDate = { on: string; to: string | null; title: string; detail: string };
export type CoProject = { title: string; by: string; word: string; done: number; of: number; unit: string; state: 'on_track' | 'at_risk'; next: string };
export type Launch = { name: string; developer: string; time: string; units: number; from: number; matching: number; confirmed: number; team: string };
export type Setup = { day: string; now: string; leads_before: number; day_target: number; month_target: number; fee: number; rate_offer: number; rate_viewing: number; since: string };
export type Market = { source: string; exported: string; days: { day: string; sales: number; value_aed_m: number; off_plan: number }[]; mondays: string[]; core: { area: string; mondays: number[] }[]; top: { area: string; now: number; before: number }[] };
type Kinds = { staff: Staff; lead: Lead; message: Message; deal: CoDeal; cash: Cash; request: Request; meeting: Meet; target: Target; date: KeyDate; project: CoProject; launch: Launch; setup: Setup };
export type Kind = keyof Kinds;
export type Rec<K extends Kind = Kind> = { id: string; kind: K } & Kinds[K];
export type Company = { [K in Kind]: Rec<K>[] } & { market: Market; done: Done[] };
export type Done = { id: number; what: string; at: string; undone: boolean };

export const TEAMS = ['sara', 'lina', 'dev', 'omar', 'james', 'noor'];
export const teamName = (t: string | null | undefined) => (!t ? 'Company' : t === 'office' ? 'Office' : 'Team ' + t[0].toUpperCase() + t.slice(1));
export const STATUS: { id: LeadStatus; name: string; tone: string }[] = [
  { id: 'potential', name: 'Potential deal', tone: 'g' }, { id: 'viewing', name: 'Viewing scheduled', tone: 'v1' }, { id: 'interested', name: 'Interested', tone: 'v2' },
  { id: 'matched', name: 'Matched', tone: 'v3' }, { id: 'no_answer', name: 'No answer', tone: 'd' }, { id: 'not_contacted', name: 'Not contacted', tone: 'r' },
];
export const SOURCES = ['Property portals', 'Instagram ads', 'WhatsApp', 'Referrals'];
export const CONTACTS: { id: Message['who']; name: string }[] = [{ id: 'buyer', name: 'Buyers' }, { id: 'developer', name: 'Developers' }, { id: 'client', name: 'Existing clients' }, { id: 'supplier', name: 'Suppliers and staff' }];
export const WAITS: { id: 'buyer' | 'developer' | 'document'; name: string }[] = [{ id: 'buyer', name: 'With the buyer' }, { id: 'developer', name: 'With the developer' }, { id: 'document', name: 'Missing a document' }];

const ms = (s: string) => Date.parse((s.length > 10 ? s : s + 'T00:00') + ':00Z');
export const dayOf = (s: string) => s.slice(0, 10);
export const addDays = (d: string, n: number) => new Date(ms(d) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((ms(dayOf(a)) - ms(dayOf(b))) / 864e5);
export const hours = (now: string, then: string) => (ms(now) - ms(then)) / 36e5;
export const total = (l: { price?: number; amount?: number | null }[]) => l.reduce((n, x) => n + (x.price ?? x.amount ?? 0), 0);
// Amounts as a report writes them: AED 640K, AED 19.6M.
export const kaed = (n: number) => { const a = Math.abs(n); return 'AED ' + (a >= 999500 ? (n / 1e6).toFixed(1) + 'M' : a >= 1000 ? Math.round(n / 1e3) + 'K' : String(Math.round(n))); };
// One deal, one budget: two decimals, so that a list adds up to its total by eye.
export const aed2 = (n: number) => (Math.abs(n) >= 1e6 ? 'AED ' + (n / 1e6).toFixed(2) + 'M' : kaed(n));
export const pctOf = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export function figures(c: Company) {
  const s = c.setup[0], today = s.day, now = `${s.day}T${s.now}`, yes = addDays(today, -1);
  // Market: DLD's own days. A Monday is compared with the Monday before it.
  const m = c.market, day = (d: string) => m.days.find((x) => x.day === d) ?? null;
  const mk = day(yes), before = day(addDays(yes, -7));
  const core = m.core.map((x) => ({ area: x.area, now: x.mondays[x.mondays.length - 1], before: x.mondays[x.mondays.length - 2], best: x.mondays.slice(0, -1).every((v) => v < x.mondays[x.mondays.length - 1]) }));
  // Leads that came in yesterday.
  const leads = c.lead, at = (id: LeadStatus) => leads.filter((x) => x.status === id), open = at('not_contacted');
  const flow = SOURCES.map((source) => ({ source, by: STATUS.map((x) => leads.filter((l) => l.source === source && l.status === x.id).length), n: leads.filter((l) => l.source === source).length }));
  // Deals.
  const closed = c.deal.filter((x) => x.stage === 'closed' && dayOf(x.closed as string) === yes), closedToday = c.deal.filter((x) => x.stage === 'closed' && dayOf(x.closed as string) === today);
  const lost = c.deal.filter((x) => x.stage === 'lost' && x.lost === yes), moved = c.deal.filter((x) => x.moved === yes);
  const contracts = c.deal.filter((x) => x.stage === 'contract'), waiting = contracts.filter((x) => x.waits), docs = waiting.filter((x) => x.waits === 'document');
  const offers = c.deal.filter((x) => x.stage === 'offer'), quiet = offers.filter((x) => daysBetween(today, x.last as string) >= 7), viewings = c.deal.filter((x) => x.stage === 'viewing');
  // People. A team's own figures for yesterday stay with the team that received the lead, whoever has it now.
  const teams = TEAMS.map((id) => {
    const p = c.staff.filter((x) => x.team === id), l = leads.filter((x) => x.team === id), t = c.target.find((x) => x.team === id);
    return { id, name: teamName(id), lead: p.find((x) => x.lead) ?? p[0], people: p, on: p.filter((x) => x.now !== 'leave').length, office: p.filter((x) => x.now === 'office').length, leads: l.length, contacted: l.filter((x) => x.contacted && dayOf(x.contacted) <= yes).length, closed: closed.filter((x) => x.team === id).length, month: t?.done ?? 0, target: t?.target ?? 0 };
  });
  const people = { all: c.staff.length, on: c.staff.filter((x) => x.now !== 'leave').length, client: c.staff.filter((x) => x.now === 'client').length, launch: c.staff.filter((x) => x.now === 'launch').length, office: c.staff.filter((x) => x.now === 'office').length, leave: c.staff.filter((x) => x.now === 'leave').length };
  const below = teams.filter((t) => t.month < t.target);
  // Messages.
  const pending = c.message.filter((x) => !x.answered), old = pending.filter((x) => hours(now, x.got) >= 24).sort((a, b) => Number(!!b.first) - Number(!!a.first) || a.got.localeCompare(b.got));
  // Money.
  const inn = c.cash.filter((x) => x.dir === 'in' && !x.paid), out = c.cash.filter((x) => x.dir === 'out' && !x.paid), month = (x: Cash) => x.due.slice(0, 7) <= today.slice(0, 7);
  const friday = addDays(today, (12 - new Date(ms(today)).getUTCDay()) % 7 || 7); // the end of this working week
  const due = inn.filter((x) => x.due === today), late = inn.filter((x) => x.due < today), soon = inn.filter((x) => x.due > today && x.due <= friday), recv = [...late, ...due, ...soon];
  const risk = inn.filter((x) => x.risk && month(x)), later = inn.filter((x) => !recv.includes(x) && !x.risk && month(x)), payToday = out.filter((x) => x.due === today);
  const paidIn = c.cash.filter((x) => x.dir === 'in' && x.paid?.slice(0, 7) === today.slice(0, 7)), paidOut = c.cash.filter((x) => x.dir === 'out' && x.paid?.slice(0, 7) === today.slice(0, 7));
  const cashIn = total([...recv, ...later, ...risk, ...paidIn]), cashOut = total([...out.filter(month), ...paidOut]);
  const outBy = ['Agent commissions', 'Payroll', 'Marketing', 'Office'].map((what) => ({ what, sum: total([...out.filter(month), ...paidOut].filter((x) => x.what === what)) }));
  // The month: what has a signing date, and what the open offers and viewings bring at November's own rates.
  const dated = [...closedToday, ...contracts.filter((x) => x.signs && x.signs.slice(0, 7) === today.slice(0, 7))];
  const active = offers.filter((x) => !quiet.includes(x) || (x.asked && x.last === today)), likely = Math.round(active.length * s.rate_offer + viewings.length * s.rate_viewing), forecast = Math.min(dated.length + likely, 999);
  const gap = Math.max(0, s.month_target - forecast);
  const asks = c.request.filter((x) => x.status === 'waiting');
  const signDay = (d: string) => contracts.filter((x) => x.signs === d);
  // The two recommendations a rule can make: who takes the open leads, and what is asked for first.
  const best = [...teams].filter((t) => t.leads && t.contacted === t.leads).sort((a, b) => b.office - a.office)[0] ?? [...teams].sort((a, b) => b.contacted / b.leads - a.contacted / a.leads)[0];
  return {
    s, today, now, yes,
    market: { now: mk, before, change: mk && before ? Math.round((mk.sales / before.sales - 1) * 100) : null, mondays: m.mondays.map((d) => ({ day: d, sales: day(d)?.sales ?? 0 })), core, best: core.find((x) => x.best) ?? null, offPlan: mk ? pctOf(mk.off_plan, mk.sales) : null },
    leads: { all: leads, at, open, flow, contacted: leads.length - open.length, change: Math.round((leads.length / s.leads_before - 1) * 100), worst: [...flow].sort((a, b) => b.by[5] - a.by[5])[0] },
    deals: { closed, closedToday, lost, moved, age: Math.round(closed.reduce((n, x) => n + (x.age ?? 0), 0) / (closed.length || 1)), toContract: moved.filter((x) => x.stage === 'contract'), bySource: SOURCES.map((source) => ({ source, n: closed.filter((x) => x.source === source).length })).filter((x) => x.n).sort((a, b) => b.n - a.n) },
    contracts: { all: contracts, waiting, docs, by: WAITS.map((w) => ({ ...w, list: waiting.filter((x) => x.waits === w.id) })), hold: total(docs) * s.fee, signDay },
    teams, people, below, best, birthday: c.staff.filter((x) => x.birthday === today.slice(5)),
    messages: { all: c.message, pending, old, by: CONTACTS.map((k) => ({ ...k, list: c.message.filter((x) => x.who === k.id), pending: pending.filter((x) => x.who === k.id) })) },
    cash: { recv, due, late, soon, later, risk, payToday, cashIn, cashOut, net: cashIn - cashOut, outBy, paidIn, friday, riskParties: new Set(risk.map((x) => x.party)).size },
    target: { day: s.day_target, month: s.month_target, dated, likely, active, viewings, quiet, forecast, gap },
    requests: asks,
    meetings: [...c.meeting].sort((a, b) => a.time.localeCompare(b.time)),
  };
}
export type Figures = ReturnType<typeof figures>;
