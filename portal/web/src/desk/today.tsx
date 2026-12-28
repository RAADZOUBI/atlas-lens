import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { copyText, say } from '../lib/store';
import { askAi, type AiDraft, type Answer, type Turn } from './ask';
import { bestOf, pc, PRICE_NOTE, cnt, dated, inLine, names, agents, alerts, answer, change, drafts, fairOf, FEE, first, gap, handoverFacts, handoverLine, home, isReady, lateBy, money, month, monthWord, n0, openDeals, person, plus, quiet, quietDays, reload, reserved, save, short, stock, sum, team, touch, when, type Buyer, type Desk, type Draft, lateChance, lc, meetName, meets, newBuyers, newHomes } from './data';
import { dealForm, meetForm, noteForm, openForm, taskForm } from './forms';
import { AreaPrices, HomeSalesCard } from './meters';
import { First, useSaid } from './review';
import { Bar, Card, Demo, DeskPage, Face, I, Nothing, Pic, Pills, Rt, Spark, Tag } from './ui';

// Today: what needs a person, first; then what happened; then what the market did.

export const Ai = ({ s = 38 }: { s?: number }) => <span className="ai" style={{ width: s, height: s }}><I d="spark" s={s * 0.5} /></span>;
// Words the AI wrote for someone. They are shown, never sent: approving copies them and opens the person's own app.
export function Words({ d, x, after }: { d: Desk; x: AiDraft; after?: () => void }) {
  const [t, setT] = useState(x.text), [edit, setEdit] = useState(false);
  const b = d.buyers.find((q) => q.id === x.to?.id), deal = b && openDeals(d).find((q) => q.buyer_id === b.id);
  const WHO: Record<string, string> = { owner: 'the owner', developer: 'the developer', team: 'the team', other: 'them', buyer: 'the buyer' };
  const out: Draft | null = b ? { id: 'ai:' + b.id + ':' + Date.now().toString(36), to: b.name, buyer_id: b.id, deal_id: deal?.id ?? null, from: person(d, b.agent_id), title: 'A message', why: 'Asked of the AI', source: 'AI', channel: x.channel, text: t, facts: [], how: '', urgent: false, photo: b.photo } : null;
  return (
    <>
      {edit ? <textarea className="f" rows={8} value={t} autoFocus onChange={(e) => setT(e.target.value)} aria-label="The message" /> : <div className="bub"><div className="row" style={{ marginBottom: 6 }}>{b && <Face name={b.name} photo={b.photo} s={24} />}<b>To {b?.name ?? WHO[x.kind] ?? 'them'}</b><span className="dim sm">{x.channel} · draft, not sent</span></div>{t}</div>}
      <div className="row wrap" style={{ gap: 8 }}>
        {out && <button className="btn pri s" type="button" onClick={() => void answer(d, out, 'approved', { text: t }).then((ok) => ok && after?.())}><I d="send" s={14} /> Approve and open {x.channel === 'Email' ? 'email' : 'WhatsApp'}</button>}
        <button className="btn s" type="button" onClick={async () => say((await copyText(t)) ? 'Copied.' : 'The browser did not let me copy.')}>Copy</button>
        <button className="btn s" type="button" onClick={() => setEdit(!edit)}>{edit ? 'Done' : 'Edit'}</button>
      </div>
    </>
  );
}
export function Reply({ d, a, q, onClose }: { d: Desk; a: Answer; q?: string; onClose?: () => void }) {
  return (
    <div className="in col" style={{ gap: 7 }} role="status">
      {q && <span className="dim sm">“{q}”</span>}
      <div className="row"><b>{a.title}</b><span className="sp" />{onClose && <button className="ib" type="button" aria-label="Close the answer" onClick={onClose}><I d="x" s={14} /></button>}</div>
      {a.lines.map((l, i) => <p key={i} className="mut" style={{ fontSize: 13.5 }}>{l}</p>)}
      {a.draft && <Words d={d} x={a.draft} />}
      {a.note && <p className="wn sm">{a.note}</p>}
      {a.ask && <p style={{ fontSize: 13.5 }}>{a.ask}</p>}
      <div className="row wrap">{a.links.map(([t, to]) => <Link key={to} className="btn s" to={to}>{t}</Link>)}<span className="sp" /><span className="foot">{a.from}</span></div>
    </div>
  );
}
export const Thinking = ({ t }: { t: string }) => <div className="in row" role="status"><span className="dots" aria-hidden="true"><i /><i /><i /></span><span className="mut sm">{t}</span></div>;
// A question, its answer, and the next question about the same thing.
export function useTalk(d: Desk, holmes?: Buyer) {
  const [l, setL] = useState<Turn[]>([]), [busy, setBusy] = useState('');
  const go = async (q: string) => { if (busy) return; setBusy(q); try { const a = await askAi(d, q, l, holmes); setL((x) => [...x, { q, a }]); } catch { say('That did not load. Try again.'); } finally { setBusy(''); } };
  return { l, busy, go, clear: () => setL([]) };
}
function Composer({ d }: { d: Desk }) {
  const [t, setT] = useState('');
  const { l, busy, go, clear } = useTalk(d);
  const shown = d.ai ? l.slice(-3) : l.slice(-1);
  return (
    <Card>
      <form className="row" onSubmit={(e) => { e.preventDefault(); const q = t.trim(); if (!q || busy) return; if (d.ai) setT(''); void go(q); }}>
        <Ai />
        <input className="f sp" style={{ height: 40 }} value={t} onChange={(e) => setT(e.target.value)} placeholder="Ask Today.ai, or post to the team…" aria-label="Ask Today.ai, or post to the team" />
        {t.trim() && <button className="btn pri" disabled={!!busy}>Ask</button>}
        {t.trim() && <button className="btn" type="button" onClick={() => void save(() => touch({ kind: 'post', title: t.trim() }), 'Posted to the team.').then((ok) => ok && setT(''))}>Post</button>}
      </form>
      {shown.map((x, i) => <Reply key={l.length - shown.length + i} d={d} a={x.a} q={d.ai ? x.q : undefined} onClose={i === shown.length - 1 ? clear : undefined} />)}
      {busy && d.ai && <Thinking t={`“${busy}”. Reading your records and the engine…`} />}
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn s" type="button" onClick={() => openForm(dealForm(d))}><I d="deal" s={14} /> Deal</button>
        <button className="btn s" type="button" onClick={() => openForm(meetForm(d))}><I d="cal" s={14} /> Viewing</button>
        <button className="btn s" type="button" onClick={() => openForm(taskForm(d))}><I d="tick" s={14} /> Task</button>
        <Link className="btn s" to="/studio/create"><I d="file" s={14} /> Proposal</Link>
        <Link className="btn s" to="/studio/posts"><I d="mega" s={14} /> Post</Link>
      </div>
    </Card>
  );
}

export function DraftCard({ d, x, inbox }: { d: Desk; x: Draft; inbox?: boolean }) {
  const [edit, setEdit] = useState(false);
  const [t, setT] = useState(x.text);
  const deal = d.deals.find((q) => q.id === x.deal_id);
  const b = home(d, deal?.building_key);
  return (
    <>
      {!inbox && (
        <div className="ph"><Ai /><div className="sp"><b>Today.ai</b> <Tag>{x.urgent ? 'NEEDS YOU' : 'DRAFT'}</Tag><small>For {x.from?.name ?? 'you'}{x.due ? ` · ${lateBy(x.due, d.today) ?? 'due ' + when(x.due, d.today)}` : ''}</small></div></div>
      )}
      {!inbox && <h2>{x.why.startsWith('Promised') ? `${x.to} is still waiting: ${inLine(d, x.title)}` : `${x.to}: ${inLine(d, x.title)}`}</h2>}
      {b && !inbox && (
        <Link className="in row" to={'/desk/building/' + b.key}>
          <Pic at={b.picture?.src} area={b.area} s={70} h={52} />
          <span style={{ minWidth: 0 }}><b>{b.name}</b><span className="mut"> · {b.area}{deal?.unit ? ' · ' + deal.unit : ''}{deal?.price_aed ? ' · ' + money(deal.price_aed) : ''}</span><br /><span className={!isReady(b) && b.handover && gap(d.today, b.handover) >= 0 ? 'wn' : 'mut'}>{!isReady(b) && b.handover && gap(d.today, b.handover) >= 0 ? `Filed handover ${short(b.handover)} passed` : handoverLine(b)}{b.pct_built !== null && b.off_plan ? ` · ${b.pct_built}% built` : ''}</span></span>
        </Link>
      )}
      {edit ? <textarea className="f" rows={7} value={t} autoFocus onChange={(e) => setT(e.target.value)} aria-label={'Message to ' + x.to} /> : (
        <div className={'bub' + (inbox ? ' wa' : '')}>
          <div className="row" style={{ marginBottom: 6 }}><Face name={x.to} photo={x.photo} s={24} /><b>To {x.to}</b><span className="dim sm">{x.channel} · draft, not sent</span></div>
          {t}
        </div>
      )}
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn pri" type="button" onClick={() => void answer(d, x, 'approved', { text: t })}><I d="send" s={14} /> Approve and open {x.channel === 'Email' ? 'email' : 'WhatsApp'}</button>
        <button className="btn" type="button" onClick={() => { if (edit && t !== x.text) void answer(d, x, 'waiting', { text: t }); setEdit(!edit); }}>{edit ? 'Done' : 'Edit'}</button>
        <button className="btn" type="button" onClick={() => openForm(taskForm(d, { title: `${x.title} for ${x.to}`, deal: x.deal_id ?? undefined }))}>Assign</button>
        <button className="btn" type="button" onClick={() => void answer(d, x, 'waiting', { text: t, later: plus(d.today, 1) })}>Tomorrow</button>
        <button className="btn" type="button" onClick={() => void answer(d, x, 'skipped', { text: t })}>Skip</button>
      </div>
    </>
  );
}

type FeedCard = { id: string; kind: 'needs' | 'deals' | 'market' | 'team'; el: ReactNode };
function feed(d: Desk): FeedCard[] {
  const out: FeedCard[] = [];
  const card = (id: string, kind: FeedCard['kind'], el: ReactNode) => out.push({ id, kind, el });
  for (const x of drafts(d).filter((q) => q.urgent).slice(0, 5)) card(x.id, 'needs', <DraftCard d={d} x={x} />);
  const nb = newBuyers(d), nh = newHomes(d).map((l) => ({ l, n: nb.filter((b) => meets(d, b.id, l.building_key)) })).filter((x) => x.n.length);
  if (nb.length) card('newbuyers', 'needs', <><div className="ph"><Ai /><div className="sp"><b>Today.ai</b> <Tag>NEW</Tag><small>HQ · since yesterday</small></div><Demo on={d.demo} /></div><h2>{cnt(nb.length, 'new buyer')} came in{nh[0] ? `, and ${nh[0].n.length === nb.length ? (nb.length === 1 ? 'the new home fits' : 'the new home fits all of them') : `${cnt(nh[0].n.length, 'of them wants', 'of them want')} what we listed yesterday`}` : ''}</h2>{nh[0] && <Link className="in row" to={'/desk/listings?open=' + nh[0].l.id}><Pic at={nh[0].l.b?.picture?.src} area={nh[0].l.area} s={70} h={52} /><span className="sp"><b>{nh[0].l.name}</b><br /><span className="mut">{nh[0].l.unit_type} · asks {money(nh[0].l.asking_aed)} · fits {names(nh[0].n.map((b) => first(b.name)))}</span></span><Rt r={nh[0].l.rating} /></Link>}<div className="row"><Link className="btn pri" to="/desk/hq">See the matches</Link></div></>);
  for (const o of d.opens.filter((q) => !q.answered && ['question', 'viewing', 'reply', 'changed'].includes(q.kind)).slice(0, 5)) {
    const b = d.buyers.find((q) => q.id === o.buyer_id);
    card('open:' + o.id, 'needs', <><div className="ph"><Face name={b?.name} photo={b?.photo} s={38} /><div className="sp"><b>{b?.name ?? 'A buyer'}</b> <Tag>LIVE</Tag><small>on “{o.title}” · {new Date(o.at).toLocaleString('en-GB', { timeZone: 'Asia/Dubai', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></div></div><h2>{o.kind === 'viewing' ? 'Wants a viewing' : o.kind === 'question' ? 'Asked a question' : o.kind === 'changed' ? 'Something changed' : 'Replied to your page'}</h2>{!!(o.data.text ?? o.data.q) && <div className="bub">{String(o.data.text ?? o.data.q)}</div>}<div className="row wrap"><Link className="btn pri" to={'/studio/open/' + o.piece_id}>Answer</Link>{b && <button className="btn" onClick={() => openForm(meetForm(d, { buyer: b.id }))}>Book a time</button>}</div></>);
  }
  for (const x of openDeals(d).filter((q) => q.reserved_on && gap(d.today, q.reserved_on) <= 1)) {
    const b = home(d, x.building_key), a = person(d, x.agent_id);
    card('new:' + x.id, 'deals', <><div className="ph"><Face name={a?.name} photo={a?.photo} s={38} /><div className="sp"><b>{a?.name}</b><small>{when(x.reserved_on as string, d.today)} · Deals</small></div><Demo on={x.demo} /></div><h2>{x.name} reserved {b?.name} for {money(x.price_aed)}</h2><Link className="in row" to={'/desk/deals/' + x.id}><Pic at={b?.picture?.src} area={b?.area} s={70} h={52} /><span className="sp"><b>{x.unit}</b><br /><span className="mut">Next: {lc(x.next_step)} {x.next_due ? when(x.next_due, d.today) : ''}</span></span><Rt r={b?.rating} /></Link><p className="mut">{reserved(d).length} of {d.agency.month_target ?? '—'} reserved in {monthWord(d.today)}. Our fee here: {money((x.price_aed ?? 0) * FEE)}.</p><div className="row"><Link className="btn" to={'/desk/deals/' + x.id}>Open the deal</Link></div></>);
  }
  const warn = openDeals(d).filter((x) => /SPA/.test(x.next_step ?? '') && x.next_due && gap(x.next_due, d.today) >= 0 && gap(x.next_due, d.today) <= 4 && ['B', 'C'].includes(home(d, x.building_key)?.rating ?? ''));
  for (const x of warn) {
    const b = home(d, x.building_key);
    card('sign:' + x.id, 'needs', <><div className="ph"><Ai /><div className="sp"><b>Today.ai</b> <Tag>BEFORE SIGNING</Tag><small>For {person(d, x.agent_id)?.name} · before {short(x.next_due, true)}</small></div></div><h2>{x.name} signs {when(x.next_due as string, d.today)}, and {b?.name} is rated {b?.rating}</h2><p className="mut">{b?.risk_note ? dated(b.risk_note[0].toUpperCase() + b.risk_note.slice(1)) + '. ' : ''}{b && lateChance(b.handover, b.late_pct, d.today) !== null ? `The engine sees a ${b.late_pct}% chance of a late handover. ` : ''}Tell {first(x.name)} now, not after. If {first(x.name)} still wants it, the choice is made with open eyes.</p><div className="row wrap"><Link className="btn pri" to={'/desk/deals/' + x.id}>Open the deal</Link><Link className="btn" to={`/desk/compare?h=${x.building_key}${d.fits[x.buyer_id ?? '']?.slice(0, 2).map((f) => '&h=' + f.key).join('') ?? ''}`}>Compare with what else fits</Link></div></>);
  }
  const q = quiet(d);
  if (q.length) card('quiet', 'deals', <><div className="ph"><Ai /><div className="sp"><b>Today.ai</b><small>Deals · {money(sum(q))}</small></div></div><h2>{q.length === 1 ? 'One deal has' : `${q.length} deals have`} been quiet for a week or more</h2><div className="ls">{q.map((x) => <div key={x.id}><Face name={x.name} photo={d.buyers.find((b) => b.id === x.buyer_id)?.photo} s={32} /><Link className="t" to={'/desk/deals/' + x.id}><b>{x.name}</b> <span className="dn sm">{cnt(quietDays(d, x), 'day')}</span><small className="cut">{x.next_step}{x.next_due ? `, ${lateBy(x.next_due, d.today) ?? when(x.next_due, d.today)}` : ''} · {person(d, x.agent_id)?.name}</small></Link><button className="btn s" onClick={() => openForm(noteForm({ deal: x.id, buyer: x.buyer_id, name: x.name ?? 'the buyer' }))}>Log a call</button></div>)}</div></>);
  const cut = stock(d).filter((l) => l.act.do === 'cut');
  if (cut.length) card('cut', 'needs', <><div className="ph"><Ai /><div className="sp"><b>Today.ai</b><small>Stockyard · asking against the fair price</small></div></div><h2>{cut.length === 1 ? 'One listing asks' : `${cut.length} listings ask`} too much, and the leads show it</h2><div className="ls">{cut.map((l) => <div key={l.id}><Pic at={l.b?.picture?.src} area={l.area} s={46} /><Link className="t" to={'/desk/listings?open=' + l.id}><b>{l.name}</b><small>Asks {money(l.asking_aed)} · fair {money(l.fair)} · {l.act.why}</small></Link><Link className="btn s" to={'/desk/listings?open=' + l.id}>Decide</Link></div>)}</div></>);
  const ch = [...d.dubai.changed.by_area].sort((a, b) => a.buy_now - a.buy_then - (b.buy_now - b.buy_then))[0];
  if (ch) card('changed', 'market', <><div className="ph"><Ai /><div className="sp"><b>Market</b> <Tag>ENGINE</Tag><small>since {short(d.dubai.changed.since)} · data to {short(d.dubai.data_as_of)}</small></div></div><h2>{ch.buy_now < ch.buy_then ? `Buy calls in ${ch.area} fell from ${ch.buy_then} to ${ch.buy_now}` : `Buy calls in ${ch.area} went from ${ch.buy_then} to ${ch.buy_now}`}</h2><p className="mut">{cnt(ch.scored_now, 'building')} scored. {ch.rating_up} went up a rating, {ch.rating_down} went down. {ch.wait_now} are at “wait”, against {ch.wait_then} before.</p><div className="row"><Link className="btn" to="/desk/news/changes">See every change</Link></div></>);
  const hd = d.dubai.handovers.filter((h) => { const n = gap(h.filed, d.today); return n >= 0 && n <= 45; });
  const own = (h: (typeof hd)[number]) => openDeals(d).filter((x) => home(d, x.building_key)?.project_no === h.pn);
  const low = hd.filter((h) => h.pct !== null && h.pct < 90), first4 = [...hd].sort((a, b) => Number(!!own(b).length) - Number(!!own(a).length) || (a.pct ?? 100) - (b.pct ?? 100)).slice(0, 4);
  if (hd.length) card('hand', 'market', <><div className="ph"><Ai /><div className="sp"><b>Market</b> <Tag>DLD</Tag><small>Handovers filed for the next six weeks, in our areas</small></div></div><h2>{hd.length === 1 ? 'One project is' : `${hd.length} projects are`} filed to hand over by {short(hd[hd.length - 1].filed)}{low.length ? `. ${low.length === hd.length ? (hd.length === 1 ? 'It is' : 'All are') : `${low.length} are`} under 90% built` : ''}</h2><div className="ls">{first4.map((h) => { const f = handoverFacts({ filed: h.filed, built: h.pct, late: h.late_pct }, d.today), o = own(h); return <Link key={h.key + h.pn} to={'/desk/project/p:' + h.pn}><span className="t"><b>{h.name}</b><small>{h.area} · filed for {short(h.filed)}{o.length ? ` · ${names(o.map((x) => x.name))} bought there` : ''}</small></span><span className="r sm"><b>{f.built}</b><br /><span className={f.bad ? 'dn' : 'dim'}>{f.left}</span></span></Link>; })}</div><p className="foot">Built: the last DLD reading of each project.</p>{hd.length > 4 && <div className="row"><Link className="btn" to="/desk/news">See all {hd.length}</Link></div>}</>);
  for (const t of d.touches.filter((q) => q.kind === 'post').slice(0, 6)) { const a = person(d, t.by_id); card('post:' + t.id, 'team', <><div className="ph"><Face name={a?.name} photo={a?.photo} s={38} /><div className="sp"><b>{a?.name}</b><small>to the team · {when(t.day, d.today)}</small></div></div><p style={{ fontSize: 15, lineHeight: '22px', whiteSpace: 'pre-line' }}>{t.title}</p></>); }
  const tm = bestOf(d);
  if (tm?.res.length) card('top', 'team', <><div className="ph"><Face name={tm.name} photo={tm.photo} s={38} /><div className="sp"><b>{tm.name}</b><small>{tm.title} · {monthWord(d.today)}</small></div><Demo on={d.demo} /></div><h2>{cnt(tm.res.length, 'reservation')} so far, {tm.level.length ? `level with ${names(tm.level.map((a) => a.name))}` : 'the most in the team'}</h2><p className="mut">{money(tm.value)} in sales, {money(tm.fee)} in fees.{tm.late.length ? ` ${tm.late.length} of the next steps ${tm.late.length === 1 ? 'is' : 'are'} late.` : ' No next step is late.'}</p><div className="row"><Link className="btn" to="/desk/team">Open the team</Link></div></>);
  return out;
}

function Stories({ d }: { d: Desk }) {
  const dr = drafts(d), al = alerts(d), q = quiet(d);
  const key = (id: string) => `story:${id}:${d.today}`;
  const m = d.meetings.filter((x) => x.day === d.today && !x.done_on);
  const l: { id: string; t: string; face: ReactNode; n?: number; body: ReactNode }[] = [
    { id: 'brief', t: 'Morning brief', face: <I d="spark" s={20} />, body: <><p>{m.length ? `${m.length} time${m.length > 1 ? 's' : ''} booked today, the first at ${m[0].time}.` : 'No times booked today.'} {cnt(dr.filter((x) => x.urgent).length, 'message')} can’t wait. {q.length === 1 ? '1 deal is' : `${q.length} deals are`} quiet.</p><div className="ls">{m.map((x) => <div key={x.id}><b style={{ width: 46 }}>{x.time}</b><span className="t"><b>{meetName(d, x)}</b><small>{person(d, x.agent_id)?.name}</small></span></div>)}</div><p className="mut">{reserved(d).length} of {d.agency.month_target ?? '—'} reserved in {monthWord(d.today)}, {money(sum(reserved(d)))}.</p></> },
    { id: 'market', t: 'Market', face: <I d="chart" s={20} />, body: <><p>Dubai sold {n0(d.dubai.last_3_months.sales)} flats in the last three months, {d.dubai.last_3_months.sales_vs_last_year_pct}% on a year ago. {d.dubai.last_3_months.offplan_share_pct}% were off-plan.</p><AreaPrices areas={d.dubai.areas.slice(0, 5)} /><p className="foot">DLD, through the engine. Data to {short(d.dubai.data_as_of)}. Prices: ready flats in the same buildings, this year against last year.</p></> },
    { id: 'ok', t: 'Approvals', face: <I d="tick" s={20} />, n: dr.length + d.approvals.length + d.invoices.filter((i) => i.status === 'draft').length, body: <Approvals d={d} all /> },
    { id: 'risk', t: 'Risks', face: <I d="risk" s={20} />, n: al.filter((x) => x.tone === 'bad').length, body: <div className="ls">{al.filter((x) => x.tone === 'bad').map((x) => <Link key={x.key} to={x.to}><span className="t"><b>{x.title}</b><small>{x.sub}</small></span></Link>)}</div> },
    ...team(d).map((a) => ({ id: a.id, t: a.name, face: <Face name={a.name} photo={a.photo} s={56} />, body: <><p>{a.res.length} reserved in {monthWord(d.today)}{a.target ? ` of ${a.target}` : ''}. {a.open.length} open deals, {money(sum(a.open))}.</p><div className="ls">{a.open.slice(0, 5).map((x) => <Link key={x.id} to={'/desk/deals/' + x.id}><span className="t"><b>{x.name}</b><small>{home(d, x.building_key)?.name}</small></span><span className="sm mut">{x.next_step}</span></Link>)}</div></> })),
  ];
  return (
    <Card demo={d.demo} t={`Good ${Number(d.now.slice(0, 2)) < 12 ? 'morning' : Number(d.now.slice(0, 2)) < 17 ? 'afternoon' : 'evening'}, ${first(person(d, d.me.id)?.name)}`} note={`${l.filter((s) => !d.seen.includes(key(s.id))).length} new`}>
      <div className="stories">
        {l.map((s) => (
          <button key={s.id} className={'story' + (d.seen.includes(key(s.id)) ? ' seen' : '')} type="button" onClick={() => { openForm({ title: s.t, wide: 440, show: s.body }); void api('/seen', { body: { keys: [key(s.id)] } }).then(reload, () => {}); }}>
            <span>{typeof s.face === 'object' && <span style={{ display: 'grid', placeItems: 'center' }}>{s.face}</span>}{!!s.n && <em>{s.n}</em>}</span>
            {s.t}
          </button>
        ))}
      </div>
    </Card>
  );
}
function Approvals({ d, all }: { d: Desk; all?: boolean }) {
  const l = drafts(d);
  const inv = d.invoices.filter((i) => i.status === 'draft');
  return (
    <div className="ls">
      {d.approvals.map((a) => <div key={a.id}><Face name={person(d, a.asked_by)?.name} photo={person(d, a.asked_by)?.photo} s={30} /><Link className="t" to={'/studio/open/' + a.piece_id}><b>{a.title}</b><small>{person(d, a.asked_by)?.name} · asks for your OK</small></Link><Link className="btn pri s" to={'/studio/open/' + a.piece_id}>Look</Link></div>)}
      {inv.map((i) => <div key={i.id}><Face name={i.payer} s={30} /><Link className="t" to="/desk/finance"><b>Invoice for {i.payer}</b><small>{money(i.amount)} · not sent</small></Link><button className="btn pri s" onClick={() => void save(() => change('invoice', i.id, { status: 'sent', sent_on: d.today, due_on: plus(d.today, 30) }), 'Marked as sent. It falls due in 30 days.', { label: 'Undo', run: () => void save(() => change('invoice', i.id, { status: 'draft', sent_on: null })) })}>Mark sent</button></div>)}
      {(all ? l : l.slice(0, 3)).map((x) => <div key={x.id}><Face name={x.to} photo={x.photo} s={30} /><Link className="t" to={'/desk/replies?m=' + encodeURIComponent(x.id)}><b>{x.to}</b><small className="cut">{x.title} · {x.why}</small></Link><Link className="btn s" to={'/desk/replies?m=' + encodeURIComponent(x.id)}>Read</Link></div>)}
      {!l.length && !inv.length && !d.approvals.length && <Nothing t="Nothing waits for you" />}
    </div>
  );
}
function YourDay({ d }: { d: Desk }) {
  const l = d.meetings.filter((m) => m.day === d.today);
  const next = l.find((m) => !m.done_on && (m.time ?? '') > d.now);
  const tm = d.meetings.filter((m) => gap(m.day, d.today) === 1);
  const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const togo = next?.time ? min(next.time) - min(d.now) : 0;
  return (
    <Card t="Your day" note={`${short(d.today, true)} · ${d.now}`} right={<button className="ib" aria-label="Book a time" onClick={() => openForm(meetForm(d, { day: d.today }))}><I d="plus" /></button>}>
      <div className="ls">
        {l.map((m) => (
          <div key={m.id}>
            <span className="num" style={{ width: 42, color: m === next ? 'var(--lens-home-ink)' : 'var(--ink-2)', fontWeight: m === next ? 600 : 400 }}>{m.time}</span>
            <Link className="t" to={m.buyer_id ? '/desk/buyers/' + m.buyer_id : '/desk/calendar'}><b style={m.done_on || (m !== next && (m.time ?? '') < d.now) ? { textDecoration: 'line-through', color: 'var(--ink-3)', fontWeight: 400 } : undefined}>{meetName(d, m)}</b><small>{person(d, m.agent_id)?.name}{m === next ? ` · in ${togo >= 60 ? Math.floor(togo / 60) + ' h ' : ''}${togo % 60} min` : ''}</small></Link>
            <button className={'tick' + (m.done_on ? ' on' : '')} aria-label={m.done_on ? 'Not done' : 'Done'} onClick={() => void save(() => change('meeting', m.id, { done_on: m.done_on ? null : d.today }))}><I d="tick" s={12} /></button>
          </div>
        ))}
        {!l.length && <p className="mut">Nothing booked today.</p>}
        {!!tm.length && <div><span className="dim" style={{ width: 42 }}>{short(plus(d.today, 1), true).slice(0, 3)}</span><Link className="t" to="/desk/calendar"><small style={{ color: 'var(--ink-2)' }}>{tm.map((m) => meetName(d, m)).join(' · ')}</small></Link></div>}
      </div>
    </Card>
  );
}
export function Today() {
  const [show, setShow] = useState<'all' | FeedCard['kind']>('all');
  const said = useSaid();
  return (
    <DeskPage title="Today">
      {(d) => {
        const all = feed(d).filter((x) => !(x.id.startsWith('sign:') && said.has('buyer:' + d.deals.find((q) => 'sign:' + q.id === x.id)?.buyer_id)));
        const l = show === 'all' ? all : all.filter((x) => x.kind === show);
        const r = reserved(d);
        const mo = d.dubai.months.slice(-13);
        return (
          <div className="gm">
            <div className="stk">
              <Stories d={d} />
              <First d={d} />
              <Composer d={d} />
              <Pills v={show} on={setShow} of={[['all', 'For you'], ['needs', 'Needs me', all.filter((x) => x.kind === 'needs').length], ['deals', 'Deals'], ['market', 'Market'], ['team', 'Team']]} />
              {l.map((x) => <Card key={x.id} cls="post">{x.el}</Card>)}
              {!l.length && <Card><Nothing t="All clear here">New things land here as they happen.</Nothing></Card>}
            </div>
            <div className="stk">
              <YourDay d={d} />
              <Card t="Approvals" right={<Link to="/desk/replies">All</Link>}><Approvals d={d} /></Card>
              <Card t="Pulse" right={<Link to="/desk/hq">Open HQ</Link>}>
                <div className="row"><span className="sm mut sp">Reserved in {monthWord(d.today)}</span><b>{r.length} of {d.agency.month_target ?? '—'}</b></div>
                <Bar v={r.length} of={d.agency.month_target ?? r.length} />
                <div className="row"><span className="sm mut sp">Dubai flat sales a month</span><Tag>DLD</Tag></div>
                <Spark v={mo.map((x) => x.sales)} h={64} label="Dubai flat sales a month" />
                <div className="row sm"><span className="dim">{month(mo[0]?.month)} · {n0(mo[0]?.sales)}</span><span className="sp" /><b>{month(mo[mo.length - 1]?.month)} · {n0(mo[mo.length - 1]?.sales)}</b></div>
                <p className="mut sm">Prices of the same buildings {pc(d.dubai.phase.price_change_pct)} this year against last year, home sales this year {pc(d.dubai.phase.sales_change_pct)}.</p><p className="foot">{PRICE_NOTE}</p>
              </Card>
              <HomeSalesCard />
              <Card t="Agents now">{agents(d).slice(0, 6).map((a) => { const m = d.meetings.find((q) => q.agent_id === a.id && !q.done_on && q.day >= d.today); return <Link key={a.id} className="row" to={'/desk/deals?agent=' + a.id} style={{ color: 'var(--ink)' }}><Face name={a.name} photo={a.photo} /><span className="cut sp"><b>{a.name}</b> <span className="dim sm">{m ? `${when(m.day, d.today)} ${m.time ?? ''}: ${meetName(d, m)}` : 'nothing booked'}</span></span></Link>; })}</Card>
            </div>
          </div>
        );
      }}
    </DeskPage>
  );
}

export function AlertsPage() {
  const [show, setShow] = useState<'all' | 'needs' | 'deals' | 'market'>('all');
  return (
    <DeskPage title="Alerts">
      {(d) => {
        const all = alerts(d);
        const l = all.filter((x) => show === 'all' || x.kind === show);
        const mark = (keys: string[]) => void api('/seen', { body: { keys } }).then(reload, () => {});
        return (
          <div style={{ maxWidth: 760 }} className="stk">
            <div className="top"><div><h1>Alerts <Demo on={d.demo} /></h1><p className="mut">What changed in your records and in the engine. Nothing here is sent to anyone.</p></div><button className="btn" onClick={() => mark(all.map((x) => x.key))}>Mark all as read</button></div>
            <Pills v={show} on={setShow} of={[['all', 'All', all.length], ['needs', 'Needs you', all.filter((x) => x.kind === 'needs').length], ['deals', 'Deals'], ['market', 'Market']]} />
            <Card><div className="ls">{l.map((x) => { const un = !d.seen.includes(x.key); return <Link key={x.key} to={x.to} onClick={() => mark([x.key])}><i style={{ width: 9, height: 9, borderRadius: 9, flex: 'none', background: un ? (x.tone === 'bad' ? '#fb7185' : x.tone === 'good' ? '#4ade80' : 'var(--lens-home)') : 'rgba(255,255,255,.14)' }} /><span className="t"><b style={{ fontWeight: un ? 600 : 400 }}>{x.title}</b><small>{x.sub}</small></span><span className="dim">›</span></Link>; })}{!l.length && <Nothing t="Nothing new" />}</div></Card>
          </div>
        );
      }}
    </DeskPage>
  );
}
export const useOnce = <T,>(f: () => T, deps: unknown[]) => useMemo(f, deps); // eslint-disable-line react-hooks/exhaustive-deps
export { fairOf };
