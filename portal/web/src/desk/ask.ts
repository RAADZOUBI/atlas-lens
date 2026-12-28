import { api } from '../lib/api';
import { QUESTIONS } from '../../../shared/afile';
import { cnt, pc, agents, alerts, drafts, fairOf, FEE, first, gap, handoverFacts, handoverLine, home, lateBy, lateDeals, missing, money, monthWord, n0, openDeals, pct, quiet, quietDays, reserved, script, short, sizeOf, stageName, stock, sum, team, unitRow, when, type Buyer, type Building, type Desk, lc, meetName } from './data';

// Questions about the records and the engine's files. With the AI switched on, the server asks it (server/ask.ts) and
// checks every number. Without it, or when it does not answer, the ready answers below take over: by rule, and where
// neither holds the answer, they say so.

export type AiDraft = { to: { id: string; name: string } | null; kind: string; channel: 'WhatsApp' | 'Email'; text: string };
export type Answer = { title: string; lines: string[]; links: [string, string][]; from: string; note?: string; ask?: string; draft?: AiDraft | null };
export type Turn = { q: string; a: Answer };
const said = (a: Answer) => [a.title + '.', ...a.lines, a.note, a.ask, a.draft?.text].filter(Boolean).join('\n');
export async function askAi(d: Desk, text: string, before: Turn[], holmes?: Buyer): Promise<Answer> {
  const ready = () => (holmes ? Promise.resolve(aboutBuyer(d, holmes)) : askDesk(d, text));
  if (!d.ai) return ready();
  try {
    return await api<Answer>('/ai/ask', { body: { place: holmes ? 'holmes' : 'today', buyer: holmes?.id, text, before: before.slice(-4).map((x) => ({ q: x.q, a: said(x.a) })) } });
  } catch (e) {
    const a = await ready();
    return { ...a, from: 'Ready answer', note: e instanceof Error ? e.message : undefined };
  }
}
const low = (s: string) => s.toLowerCase();

export function aboutBuyer(d: Desk, b: Buyer): Answer {
  const x = openDeals(d).find((q) => q.buyer_id === b.id);
  const h = home(d, x?.building_key);
  const f = d.fits[b.id]?.[0];
  const lines = [
    x ? `${stageName(x.stage)}: ${h?.name ?? 'a home'}, ${x.unit ?? ''}, ${money(x.price_aed)}${x.next_step ? `. Next: ${lc(x.next_step)}${x.next_due ? `, ${lateBy(x.next_due, d.today) ?? when(x.next_due, d.today)}` : ''}` : ''}.` : b.is_client ? 'Bought with us.' : 'Looking, no deal yet.',
    `A.file ${b.afile_pct}%${missing(b).length ? `. Still to ask: ${missing(b).slice(0, 3).map((q) => q.name.toLowerCase()).join(', ')}` : ', complete'}.`,
    ...b.blockers.slice(0, 1).map((k) => `What holds them back: ${low(k.title)}. Say: ${script(d, b, k)}`),
    ...(f && !b.is_client ? [`Best fit now: ${f.name}, ${f.met} of ${f.of} asks met${f.no ? `. Against: ${low(f.no)}` : ''}.`] : []),
  ];
  return { title: b.name, lines, links: [[`Open ${first(b.name)}`, '/desk/buyers/' + b.id], ...(x ? ([['Deal Room', '/desk/deals/' + x.id]] as [string, string][]) : []), ['Make a proposal', '/studio/create?buyer=' + b.id]], from: 'Your records and the engine' };
}
export function aboutHome(b: Building, d?: Desk): Answer {
  const u = [...b.units].sort((x, y) => (y.sales_12m ?? 0) - (x.sales_12m ?? 0))[0];
  const ours = d?.listings.filter((l) => l.building_key === b.key) ?? [];
  return {
    title: `${b.name}, ${b.area}`,
    lines: [
      b.rating ? `Atlas Outlook ${b.outlook} of 100, rated ${b.rating}${b.place ? `: ${b.place.fifth.toLowerCase()} of ${b.place.of} in ${b.area}` : ''}.` : 'Not rated yet: fewer than 10 sales in six months.',
      u ? `A typical ${u.type}: ${money(u.price_aed)}, ${u.fair_ft2 ? `fair price AED ${n0(u.fair_ft2)} a square foot, ${u.reading ?? ''}` : 'no fair price published'}; ${u.sales_12m ?? 0} sold in 12 months.` : 'No sales by home type published.',
      `${handoverLine(b)}. Late handover risk: ${b.risk ?? 'not published'}${b.pct_built !== null && b.off_plan ? `; ${b.pct_built}% built` : ''}.`,
      `Rent ${pct(b.net_yield)} net a year${b.charge_ft2 ? `, after a service charge of AED ${b.charge_ft2.toFixed(1)} a square foot` : ''}.`,
      ...ours.map((l) => `Our listing: ${l.unit_type}, asking ${money(l.asking_aed)}${fairOf(b, l.unit_type, l.size_ft2) ? `, fair ${money(fairOf(b, l.unit_type, l.size_ft2))}` : ''}.`),
    ],
    links: [['Open it', '/desk/building/' + b.key], ['Open in the Studio', '/studio/building/' + b.key]],
    from: 'Atlas Engine',
  };
}

export async function askDesk(d: Desk, text: string): Promise<Answer> {
  const q = low(text);
  const has = (...w: string[]) => w.some((x) => q.includes(x));
  const b = d.buyers.find((x) => new RegExp(`\\b${low(first(x.name))}\\b`).test(q));
  if (b) return aboutBuyer(d, b);
  const mate = agents(d).find((x) => new RegExp(`\\b${low(first(x.name))}\\b`).test(q));
  if (mate) {
    const m = team(d).find((x) => x.id === mate.id)!;
    return { title: mate.name, lines: [`${m.res.length} reserved in ${monthWord(d.today)}${m.target ? ` of ${m.target}` : ''}, ${money(m.value)}, ${money(m.fee)} in fees.`, `${m.open.length} open deals, ${money(sum(m.open))}.`, m.late.length ? `Late next steps: ${m.late.map((x) => x.name).join(', ')}.` : 'No next step is late.'], links: [['Open the team', '/desk/team'], ['The deals', '/desk/deals?agent=' + mate.id]], from: 'Your records' };
  }
  if (has('quiet', 'stuck', 'silent')) { const l = quiet(d); return { title: `${cnt(l.length, 'deal')} quiet for 7 days or more`, lines: l.map((x) => `${x.name}, ${home(d, x.building_key)?.name}: ${cnt(quietDays(d, x), 'day')}. ${x.next_step ?? ''}`), links: [['Open them', '/desk/deals?show=quiet']], from: 'Your records' }; }
  if (has('late', 'overdue', 'forgot', 'missed')) { const l = lateDeals(d); const t = d.tasks.filter((x) => !x.done_on && x.due && gap(d.today, x.due) > 0); return { title: `${l.length + t.length} things are late`, lines: [...l.map((x) => `${x.name}: ${x.next_step}, ${lateBy(x.next_due as string, d.today)}.`), ...t.map((x) => `${x.title}, ${lateBy(x.due as string, d.today)}.`)], links: [['Open them', '/desk/calendar']], from: 'Your records' }; }
  if (has('fee', 'earn', 'commission', 'invoice', 'owed', 'money')) { const r = reserved(d); const o = d.invoices.filter((i) => i.status === 'sent' || i.status === 'draft'); return { title: 'Money', lines: [`${monthWord(d.today)}: ${money(sum(r) * FEE)} in fees booked, from ${cnt(r.length, 'reservation')} worth ${money(sum(r))}.`, `Owed to us: ${money(o.reduce((n, i) => n + i.amount, 0))} on ${cnt(o.length, 'invoice')}.`, ...o.map((i) => `${i.payer}: ${money(i.amount)}, ${i.status === 'draft' ? 'not sent' : i.due_on ? lateBy(i.due_on, d.today) ?? 'due ' + short(i.due_on) : 'sent'}.`)], links: [['Open Finance', '/desk/finance']], from: 'Your records' }; }
  if (has('target', 'pace', 'reserv')) { const r = reserved(d); return { title: `${r.length} of ${d.agency.month_target ?? '—'} reserved`, lines: [`${money(sum(r))} in ${monthWord(d.today)}.`, ...team(d).map((m) => `${m.name}: ${m.res.length}${m.target ? ` of ${m.target}` : ''}.`)], links: [['Open HQ', '/desk/hq']], from: 'Your records' }; }
  if (has('listing', 'stock', 'push', 'overpriced')) { const s = stock(d); return { title: `${cnt(s.length, 'listing')}`, lines: s.map((l) => `${l.name}, ${l.unit_type}: ${l.act.word.toLowerCase()}, ${l.act.why}.`), links: [['Open the Stockyard', '/desk/listings']], from: 'Your records and the engine' }; }
  if (has('today', 'tomorrow', 'viewing', 'calendar', 'meeting')) { const m = d.meetings.filter((x) => !x.done_on && gap(x.day, d.today) >= 0 && gap(x.day, d.today) < 3); return { title: 'The next three days', lines: m.map((x) => `${short(x.day, true)} ${x.time ?? ''}: ${meetName(d, x)}.`), links: [['Open the calendar', '/desk/calendar']], from: 'Your records' }; }
  if (has('handover', 'handing', 'keys')) return { title: 'Handovers in our areas', lines: d.dubai.handovers.slice(0, 6).map((h) => `${h.name}, ${h.area}: filed for ${short(h.filed)}${h.pct !== null ? `, ${h.pct}% built` : ''}, ${handoverFacts({ filed: h.filed, built: h.pct, late: h.late_pct }, d.today).left}.`), links: [['Open the market', '/desk/news']], from: 'Atlas Engine and DLD' };
  if (has('permit', 'licence', 'license', 'card')) return { title: 'Papers that end soon', lines: alerts(d).filter((a) => /^(permit|card):/.test(a.key)).map((a) => a.title + '.'), links: [['Open licences', '/desk/licences']], from: 'Your records' };
  if (has('message', 'reply', 'approve', 'draft')) { const l = drafts(d); return { title: `${l.length} messages wait for you`, lines: l.map((x) => `${x.to}: ${x.title.toLowerCase()}, ${x.why.toLowerCase()}.`), links: [['Open the replies', '/desk/replies']], from: 'Your records' }; }
  const ar = d.dubai.areas.find((a) => q.includes(low(a.name))) ?? (has('jvc') ? d.dubai.areas.find((a) => /Village/.test(a.name)) : undefined);
  if (ar) return { title: ar.name, lines: [`${n0(ar.sales)} home sales in the last three months, ${ar.sales_vs_last_year_pct > 0 ? '+' : ''}${ar.sales_vs_last_year_pct}% on a year ago.`, `The median price ${pc(ar.price_vs_last_year_pct)} on a year ago. ${ar.offplan_share_pct}% of the sales are off-plan.`], links: [['Open the market', '/desk/market?area=' + encodeURIComponent(ar.name)]], from: 'DLD, through the engine' };
  if (has('dubai', 'market')) { const p = d.dubai.phase, t = d.dubai.last_3_months; return { title: 'Dubai now', lines: [`${n0(t.sales)} flat sales in three months, ${t.sales_vs_last_year_pct}% on a year ago. ${t.offplan_share_pct}% off-plan.`, `Prices of the same buildings ${pc(p.price_change_pct)} this year against last year. The Lens opens with the ValuStrat index, which counts differently.`], links: [['Open the market', '/desk/news']], from: 'DLD, through the engine' }; }
  const words = text.replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\b(what|is|the|price|of|fair|rating|how|about|tell|me|for|in|a|an|and|who|fits|buyers?|good|worth|yield|rent|tower|open)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  if (words.length > 2) {
    const r = await api<{ homes: { key: string; name: string }[]; close: { key: string }[] }>('/find?q=' + encodeURIComponent(words)).catch(() => null);
    const k = r?.homes[0]?.key ?? r?.close.find((x) => !x.key.startsWith('p:'))?.key;
    if (k) { const h = (await api<{ building: Building }>('/home/' + k)).building; const fit = d.buyers.filter((x) => !x.is_client && x.matches.some((m) => m.key === k)); const a = aboutHome(h, d); if (fit.length) a.lines.push(`Buyers it fits: ${fit.map((x) => x.name).join(', ')}.`); return a; }
  }
  return { title: 'I can’t answer that yet', lines: ['I answer from your records and the engine: a buyer, an agent, a building, an area, what is late, what is quiet, the fees, the listings, the handovers.'], links: [], from: 'Ready answers. Free questions come with the AI key.' };
}
export const nextQuestion = (b: Buyer) => missing(b)[0] ?? QUESTIONS.find((q) => b.afile[q.id]?.d === 1) ?? null;
export const money0 = (d: Desk, b: Buyer) => { const x = openDeals(d).find((q) => q.buyer_id === b.id); return x ? { x, h: home(d, x.building_key), u: unitRow(home(d, x.building_key), x.unit), size: sizeOf(x.unit) } : null; };
