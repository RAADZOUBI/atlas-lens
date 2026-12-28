import { useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { costs } from '../../../shared/calc';
import { file } from '../lib/store';
import { cnt, agents, beds, change, closing, drafts, FEE, first, gap, handoverLine, home, isReady, lateBy, lateDeals, long, money, n0, offerPlan, pct, person, plus, quiet, quietDays, remove, save, script, short, STAGES, stageName, stock, sum, touch, unitRow, when, type Deal, type Desk, type Stage } from './data';
import { dealForm, invoiceForm, loseForm, meetForm, messageTo, nextForm, noteForm, offerForm, openForm, taskForm } from './forms';
import { Journey, Ring, Timeline } from './buyers';
import { HiddenDiscountCard } from './meters';
import { Ai, DraftCard } from './today';
import { Advice, PageLine } from './review';
import { Card, Crumb, Demo, DeskPage, Face, Fig, Head, I, Nothing, Pic, Rt, SayLine, Segs, Tabs } from './ui';

// Deals: every deal from the first call to the keys, and what each one waits for.

function moveTo(d: Desk, x: Deal, stage: Stage) {
  if (stage === x.stage) return;
  void save(() => change('deal', x.id, { stage }), `${x.name} is at ${stageName(stage)}.`, stage === 'closed' && !d.invoices.some((i) => i.deal_id === x.id && i.status !== 'expected') ? { label: 'Draft the invoice', run: () => openForm(invoiceForm(d, { deal: x })) } : { label: 'Undo', run: () => void save(() => change('deal', x.id, { stage: x.stage, reserved_on: x.reserved_on })) });
}
const marks = (d: Desk, x: Deal) => {
  const b = d.buyers.find((q) => q.id === x.buyer_id), out: [string, string][] = [];
  if (x.reserved_on === d.today) out.push(['g', 'new today']);
  if (quietDays(d, x) >= 7 && x.stage !== 'closed') out.push(['b', `quiet ${quietDays(d, x)} d`]);
  if (b && b.blockers.some((k) => k.status !== 'solved') && x.stage !== 'closed') out.push(['b', 'blocker']);
  if (b && b.afile_pct < 50 && ['enquiry', 'viewing', 'offer'].includes(x.stage)) out.push(['y', 'A.file low']);
  return out;
};
export function Deals() {
  const [q, setQ] = useSearchParams();
  const [over, setOver] = useState<string | null>(null);
  const held = useRef<string | null>(null);
  const [text, setText] = useState('');
  const view = (q.get('view') ?? 'board') as 'board' | 'list' | 'cal';
  const set = (o: Record<string, string>) => { const n = new URLSearchParams(q); for (const [k, v] of Object.entries(o)) { if (v) n.set(k, v); else n.delete(k); } setQ(n, { replace: true }); };
  return (
    <DeskPage title="Deals">
      {(d) => {
        const ag = q.get('agent') ?? '', show = q.get('show') ?? '', stage = q.get('stage') ?? '';
        const qu = quiet(d), la = lateDeals(d);
        const base = d.deals.filter((x) => (show === 'lost' ? !!x.lost_on : !x.lost_on));
        const l = base.filter((x) => (!ag || x.agent_id === ag) && (show !== 'quiet' || qu.includes(x)) && (show !== 'late' || la.includes(x)) && (!text || `${x.name} ${home(d, x.building_key)?.name}`.toLowerCase().includes(text.toLowerCase())));
        const lost = d.deals.filter((x) => x.lost_on).length;
        const days = Array.from({ length: 21 }, (_, i) => plus(d.today, i - 3));
        const csv = () => file('atlas-deals.csv', 'buyer,building,area,home,price_aed,stage,agent,opened,reserved,next_step,next_due\n' + l.map((x) => { const b = home(d, x.building_key); return [x.name, b?.name, b?.area, x.unit, x.price_aed, stageName(x.stage), person(d, x.agent_id)?.name, x.opened_on, x.reserved_on, x.next_step, x.next_due].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','); }).join('\n'));
        return (
          <>
            <Head t="HQ" s="Deals: every deal from first call to keys, and what each one waits for."><Segs label="View" v={view} on={(v) => set({ view: v === 'board' ? '' : v })} of={[['board', 'Board'], ['list', 'List'], ['cal', 'Dates']]} /><button className="btn pri" onClick={() => openForm(dealForm(d))}><I d="plus" s={14} /> New deal</button></Head>
            <Tabs of="hq" d={d} />
            <PageLine d={d} page="deals">{(qu.length > 0 || la.length > 0) && <SayLine act={show === 'quiet' ? 'Show all' : `Open the ${qu.length || la.length}`} onAct={() => set({ show: show ? '' : qu.length ? 'quiet' : 'late' })}>{qu.length} deal{qu.length === 1 ? ' is' : 's are'} quiet for a week or more, {money(sum(qu))}. {la.length ? `${la.length} next step${la.length > 1 ? 's are' : ' is'} late: ${la.map((x) => `${x.name} (${person(d, x.agent_id)?.name})`).join(', ')}.` : 'No next step is late.'}</SayLine>}</PageLine>
            <div className="pills">
              <button aria-pressed={!ag && !show} onClick={() => set({ agent: '', show: '', stage: '' })}>All <span className="dim">{base.length}</span></button>
              {agents(d).map((a) => <button key={a.id} aria-pressed={ag === a.id} onClick={() => set({ agent: ag === a.id ? '' : a.id })}><Face name={a.name} photo={a.photo} s={20} />{first(a.name)}</button>)}
              <button aria-pressed={show === 'quiet'} onClick={() => set({ show: show === 'quiet' ? '' : 'quiet' })}>Quiet <span className="dim">{qu.length}</span></button>
              <button aria-pressed={show === 'late'} onClick={() => set({ show: show === 'late' ? '' : 'late' })}>Late <span className="dim">{la.length}</span></button>
              {lost > 0 && <button aria-pressed={show === 'lost'} onClick={() => set({ show: show === 'lost' ? '' : 'lost', view: 'list' })}>Not sold <span className="dim">{lost}</span></button>}
              <input className="f" type="search" placeholder="Name or building" value={text} onChange={(e) => setText(e.target.value)} aria-label="Search the deals" /><Demo on={d.demo} />
            </div>
            {view === 'board' && (
              <div className="board">
                {STAGES.map((s) => { const c = l.filter((x) => x.stage === s.id); return (
                  <div key={s.id} className={'lane' + (over === s.id ? ' over' : '')} onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (over !== s.id) setOver(s.id); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null); }} onDrop={(e) => { e.preventDefault(); setOver(null); const x = d.deals.find((k) => k.id === held.current); if (x) moveTo(d, x, s.id); }}>
                    <div style={{ borderBottom: '1px solid var(--glass-line)', paddingBottom: 8 }}><b>{s.name}</b> <span className="dim">{c.length}</span><br /><span className="sm dim">{money(sum(c))} · fee {money(sum(c) * FEE).replace('AED ', '')}</span></div>
                    {c.map((x) => { const b = home(d, x.building_key), by = d.buyers.find((k) => k.id === x.buyer_id), a = person(d, x.agent_id), late = x.next_due && x.stage !== 'closed' ? lateBy(x.next_due, d.today) : null; return (
                      <Link key={x.id} to={'/desk/deals/' + x.id} className={'deal' + (late || quietDays(d, x) >= 7 ? (x.stage === 'closed' ? '' : ' hot') : '')} draggable onDragStart={(e) => { held.current = x.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', x.name ?? ''); }}>
                        <span className="row" style={{ gap: 7 }}><Face name={x.name} photo={by?.photo} s={24} /><b className="sp cut" style={{ fontSize: 13.5 }}>{x.name}</b><Face name={a?.name} photo={a?.photo} s={18} /></span>
                        <span className="row" style={{ gap: 6 }}><Rt r={b?.rating} /><span className="cut">{b?.name}</span></span>
                        <span className="dim">{x.unit}</span>
                        <b style={{ fontSize: 14 }}>{money(x.price_aed)}</b>
                        <span className="mut">{x.stage === 'closed' ? 'Closed ' + short(x.last_activity) : <>{x.next_step ?? 'No next step'}{x.next_due && <> · <span className={late ? 'dn' : ''}>{late ?? when(x.next_due, d.today)}</span></>}</>}</span>
                        {marks(d, x).length > 0 && <span className="row wrap" style={{ gap: 5 }}>{marks(d, x).map(([t, w]) => <span key={w} className={'chip ' + t} style={{ height: 19, fontSize: 11, padding: '0 7px' }}>{w}</span>)}</span>}
                      </Link>
                    ); })}
                  </div>
                ); })}
              </div>
            )}
            {view === 'list' && <Card right={<button className="lk" onClick={csv}>Download the list</button>} t={`${cnt(l.filter((x) => !stage || x.stage === stage).length, 'deal')}`}>
              <div className="pills"><button aria-pressed={!stage} onClick={() => set({ stage: '' })}>Every stage</button>{STAGES.map((s) => <button key={s.id} aria-pressed={stage === s.id} onClick={() => set({ stage: stage === s.id ? '' : s.id })}>{s.name} <span className="dim">{l.filter((x) => x.stage === s.id).length}</span></button>)}</div>
              <div className="tw"><table><thead><tr><th>Buyer</th><th>Home</th><th className="r">Price</th><th>Stage</th><th>Next step</th><th>Agent</th><th className="r">Last heard</th></tr></thead><tbody>{l.filter((x) => !stage || x.stage === stage).map((x) => { const b = home(d, x.building_key), late = x.next_due && x.stage !== 'closed' && !x.lost_on ? lateBy(x.next_due, d.today) : null; return <tr key={x.id}><td><Link to={'/desk/deals/' + x.id} style={{ color: 'var(--ink)' }}><b>{x.name}</b></Link></td><td>{b?.name}<small>{x.unit} · {b?.area}</small></td><td className="r num">{money(x.price_aed)}</td><td>{x.lost_on ? <span className="chip">Not sold</span> : <select className="f" style={{ height: 30, padding: '0 10px' }} value={x.stage} aria-label={`Stage of ${x.name}`} onChange={(e) => moveTo(d, x, e.target.value as Stage)}>{STAGES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}</td><td>{x.next_step ?? '—'}<small className={late ? 'dn' : ''}>{x.next_due ? late ?? when(x.next_due, d.today) : ''}</small></td><td>{person(d, x.agent_id)?.name}</td><td className="r">{x.last_activity ? when(x.last_activity, d.today) : '—'}</td></tr>; })}</tbody></table></div>
              {!l.length && <Nothing t="No deal here" />}
            </Card>}
            {view === 'cal' && <Card t="What falls when" note="three weeks"><div className="ls">{days.map((day) => { const c = l.filter((x) => x.next_due === day && x.stage !== 'closed'); return c.length || day === d.today ? <div key={day} style={{ alignItems: 'flex-start' }}><b style={{ width: 92, flex: 'none', color: day === d.today ? 'var(--lens-home-ink)' : gap(day, d.today) < 0 ? 'var(--down-ink)' : undefined }}>{day === d.today ? 'Today' : short(day, true)}</b><span className="row wrap sp" style={{ gap: 8 }}>{c.map((x) => <Link key={x.id} className="in" to={'/desk/deals/' + x.id} style={{ padding: '7px 11px' }}><b>{x.name}</b> <span className="mut">{x.next_step}</span> <span className="dim">{money(x.price_aed)}</span></Link>)}{!c.length && <span className="mut">nothing due</span>}</span></div> : null; })}</div></Card>}
            {view === 'board' && <p className="foot">Drag a card to another stage, or open it and touch the stage. Prices are asking prices; the fee is 2%.</p>}
          </>
        );
      }}
    </DeskPage>
  );
}

function OfferPlan({ d, x }: { d: Desk; x: Deal }) {
  const o = offerPlan(d, x);
  if (!o) return <Card t="Offer plan"><p className="mut">The engine has no fair price for this type of home here, so there is no plan to draw. Talk from the last sales instead.</p></Card>;
  const pts = [o.open, o.fair, o.ask, o.limit ?? o.ask, o.typical ?? o.fair, ...x.offers.map((q) => q.aed)];
  const min = Math.min(...pts) * 0.985, max = Math.max(...pts) * 1.015, at = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  const top: [string, number, string, string][] = [['Open at', o.open, '#9b7bff', 'suggested'], ...(o.limit ? ([['The limit', o.limit, '#fbbf24', 'A.file']] as [string, number, string, string][]) : []), ['Asking', o.ask, '#fb7185', o.ours ? 'our listing' : 'asked']];
  // Labels that would touch step down a row.
  const rows: number[] = []; let last = -99;
  [...top].sort((a, b) => a[1] - b[1]).forEach((t) => { const p = ((t[1] - min) / (max - min)) * 100; rows[top.indexOf(t)] = p - last < 19 ? 1 - (rows[top.findIndex((z) => z === t) - 1] ?? 0) : 0; last = p; });
  const by = d.buyers.find((b) => b.id === x.buyer_id);
  return (
    <Card t="Offer plan" note="where to open, where to settle" tag="ENGINE + DLD">
      <div className="offer">
        {top.map(([t, v, c, s], i) => <span key={t} className="up1" style={{ left: at(v), top: rows[i] ? 2 : 36, ['--c' as string]: c, ['--h' as string]: rows[i] ? '46px' : '12px' }}><b>{t} {money(v).replace('AED ', '')}</b><small>{s}</small><i /></span>)}
        <span className="ln"><i style={{ left: at(o.lo), width: `calc(${at(Math.max(o.hi, o.lo * 1.004))} - ${at(o.lo)})`, background: '#4ade80' }} />{top.map(([t, v, c]) => <em key={t} style={{ left: at(v), background: c }} />)}{x.offers.map((q) => <em key={q.id} title={`${q.by}: ${money(q.aed)}`} style={{ left: at(q.aed), background: q.by === 'buyer' ? '#22d3ee' : '#fff', width: 9, height: 9 }} />)}</span>
        <span className="dn1" style={{ left: at((o.lo + o.hi) / 2) }}><b className="up">Settle {money(o.lo).replace('AED ', '')} to {money(o.hi).replace('AED ', '')}</b><small>fair is {money(o.fair)}{o.err ? `, usually within ${(o.err * 100).toFixed(1)}%` : ''}</small></span>
      </div>
      <div className="g3" style={{ gap: 10 }}>
        <Fig inn t="Asking, over fair" v={(o.over > 0 ? '+' : '') + (o.over * 100).toFixed(0) + '%'} tone={o.over > 0.08 ? 'dn' : o.over > 0.03 ? 'wn' : 'up'} s={money(Math.abs(o.ask - o.fair)) + (o.over > 0 ? ' more' : ' less')} />
        <Fig inn t={`A typical ${beds(x.unit)} sells at`} v={o.typical ? money(o.typical) : '—'} s={o.typicalFt ? `AED ${n0(o.typicalFt)}/ft² · ${o.sales ?? 0} sold in 12 months` : 'no recent sales'} />
        <Fig inn t="Room to the limit" v={o.limit ? money(o.limit - o.fair) : '—'} tone={o.limit && o.limit < o.ask ? 'wn' : ''} s={o.limit ? (o.limit < o.ask ? `asking is ${money(o.ask - o.limit)} over it` : 'asking is inside it') : 'ask what the limit is'} />
      </div>
      {x.offers.length > 0 && <div className="ls">{[...x.offers].reverse().map((q) => <div key={q.id}><span className="t"><b>{q.by === 'buyer' ? first(x.name) + ' offered' : 'The owner’s side answered'} {money(q.aed)}</b><small>{short(q.on)}{q.note ? ' · ' + q.note : ''} · {((q.aed / o.fair - 1) * 100).toFixed(1)}% against fair</small></span></div>)}</div>}
      <div className="row wrap"><button className="btn pri" onClick={() => openForm(offerForm(d, x, x.offers.length ? undefined : o.open))}>Log an offer</button><button className="btn" onClick={() => openForm(messageTo({ to: o.ours ? 'the owner’s side' : 'the seller’s agent', deal: x.id, text: `Dear ${o.ours ? 'owner' : 'colleague'},\n\nOur buyer viewed the ${x.unit ?? 'home'} in ${home(d, x.building_key)?.name} and would like to offer ${'AED ' + n0(x.offers.filter((q) => q.by === 'buyer').slice(-1)[0]?.aed ?? o.open)}, subject to contract.\n\n${o.sales ? `In the last 12 months ${o.sales} homes of this type sold in the building, at about AED ${n0(o.typicalFt)} a square foot. ` : ''}The buyer can sign Form F with a 10% deposit this week.\n\nWould you like to answer, or shall we meet?` }))}>Offer letter</button>{by && <span className="foot sp">{first(by.name)}’s limit is not in the letter.</span>}</div>
    </Card>
  );
}
function Costs({ x, ready }: { x: Deal; ready: boolean }) {
  const [down, setDown] = useState(20);
  const p = x.price_aed ?? 0;
  if (!p) return null;
  const c = costs(p, down, 25, { offPlan: !ready });
  return <Card t="What it costs the buyer" note="at the asking price" right={<Link to={`/desk/calc?price=${p}`}>Calculator</Link>}><div className="row"><span className="mut sm">Down payment</span><input type="range" min={ready ? 20 : 10} max={100} step={5} value={down} onChange={(e) => setDown(Number(e.target.value))} aria-label="Down payment, percent" className="sp" /><b>{down}%</b></div><div className="kv"><span>Down payment</span><span>{money(c.down)}</span><span>DLD fee, 4%</span><span>{money(c.dld)}</span><span>Agency fee, 2% and VAT</span><span>{money(c.fee)}</span>{c.rest > 0 && <><span>Bank and trustee fees</span><span>{money(c.rest)}</span></>}<span>Cash needed at the start</span><span>{money(c.start)}</span>{c.loan > 0 && <><span>A month, 25 years at 4.5%</span><span>{money(c.monthly)}</span></>}</div><p className="foot">A sample rate. The bank sets the real one.</p></Card>;
}

export function DealRoom() {
  const { id = '' } = useParams();
  return (
    <DeskPage title="Deal Room">
      {(d) => {
        const x = d.deals.find((q) => q.id === id);
        if (!x) return <Card><Nothing t="No deal at this address">It may belong to another agent. <Link to="/desk/deals">All deals</Link></Nothing></Card>;
        const b = home(d, x.building_key), by = d.buyers.find((q) => q.id === x.buyer_id), a = person(d, x.agent_id), l = d.listings.find((q) => q.id === x.listing_id), own = person(d, l?.agent_id);
        const late = x.next_due && x.stage !== 'closed' ? lateBy(x.next_due, d.today) : null, qd = quietDays(d, x), o = offerPlan(d, x), ready = isReady(b);
        const health = x.lost_on ? ['Not sold', 'mut'] : x.stage === 'closed' ? ['Closed', 'up'] : qd >= 7 ? [`Quiet ${cnt(qd, 'day')}`, 'dn'] : late ? ['Late', 'dn'] : ['On track', 'up'];
        const life = by?.matches.find((m) => m.key === x.building_key)?.score, fit = by ? d.fits[by.id]?.find((f) => f.key === x.building_key) : undefined;
        const steps = closing(d, x), tasks = d.tasks.filter((t) => t.deal_id === x.id && !t.done_on), dr = drafts(d).filter((r) => r.deal_id === x.id);
        const u = unitRow(b, x.unit), block = by?.blockers.find((k) => k.status !== 'solved');
        const inv = d.invoices.find((i) => i.deal_id === x.id);
        const alt = by && !by.is_client ? (d.fits[by.id] ?? []).filter((f) => f.key !== x.building_key).slice(0, 3) : [];
        const tick = (s: (typeof steps)[number]) => { const has = x.steps[s.id]?.on; const n = { ...x.steps }; if (has) delete n[s.id]; else n[s.id] = { on: d.today }; void save(async () => { await change('deal', x.id, { steps: n }); if (!has) await touch({ deal_id: x.id, buyer_id: x.buyer_id, kind: 'step', title: s.name }); }, has ? undefined : `${s.name}: done.`); };
        return (
          <>
            <div className="row"><Crumb of={[['/desk/hq', 'HQ'], ['/desk/deals', 'Deals']]} last={`${x.name} · ${b?.name ?? ''}`} /></div>
            <Card>
              <div className="row wrap" style={{ gap: 16, alignItems: 'flex-start' }}>
                <span className="row" style={{ gap: 0 }}>{by ? <Ring b={by} s={62} /> : <Face name={x.name} s={58} />}<span style={{ marginLeft: -10 }}><Pic at={b?.picture?.src} area={b?.area} s={58} /></span></span>
                <div className="sp" style={{ minWidth: 240 }}><div className="row wrap"><h1 style={{ fontSize: 23 }}>{x.name} · {b?.name}</h1><Demo on={x.demo} /></div><p className="mut">{x.unit}{l ? ' · our listing' : ''}{x.opened_on ? ` · opened ${short(x.opened_on)}` : ''}</p><p className="row mut" style={{ gap: 6, marginTop: 4 }}><Face name={a?.name} photo={a?.photo} s={20} /> {a?.name} for the buyer{own && own.id !== a?.id && <> · <Face name={own.name} photo={own.photo} s={20} /> {own.name} for the owner</>}</p></div>
                <div className="row r" style={{ gap: 22, alignItems: 'flex-start' }}><span><span className="dim sm">Asking</span><br /><b style={{ fontSize: 17 }}>{money(x.price_aed)}</b></span><span><span className="dim sm">Our fee, 2%</span><br /><b style={{ fontSize: 17 }}>{money((x.price_aed ?? 0) * FEE)}</b></span><span><span className="dim sm">Health</span><br /><b style={{ fontSize: 15 }} className={health[1]}>{health[0]}</b></span></div>
              </div>
              <div style={{ borderTop: '1px solid var(--glass-line)', paddingTop: 12 }}><Journey d={d} b={by} x={x} /></div>
              <div className="row wrap" style={{ gap: 8 }}>
                <select className="f" value={x.stage} aria-label="Stage" onChange={(e) => moveTo(d, x, e.target.value as Stage)}>{STAGES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                <Link className="btn pri" to={`/studio/create?${by ? 'buyer=' + by.id + '&' : ''}home=${x.building_key}`}><I d="file" s={14} /> Make a proposal</Link>
                <button className="btn" onClick={() => openForm(noteForm({ deal: x.id, buyer: x.buyer_id, name: x.name ?? 'the buyer' }))}><I d="phone" s={14} /> Log a call</button>
                <button className="btn" onClick={() => openForm(meetForm(d, { buyer: x.buyer_id ?? undefined, home: x.building_key }))}><I d="cal" s={14} /> Book a viewing</button>
                <button className="btn" onClick={() => openForm(messageTo({ to: x.name ?? 'the buyer', buyer: x.buyer_id, deal: x.id, phone: by?.phone, email: by?.email, text: `Hi ${first(x.name)}, about ${b?.name}: ` }))}><I d="send" s={14} /> Message</button>
                {x.stage !== 'closed' && !x.lost_on && <button className="btn" onClick={() => openForm(loseForm(d, x))}>Not going ahead</button>}
                {x.lost_on && <button className="btn" onClick={() => void save(() => change('deal', x.id, { lost_on: null }), 'The deal is open again.')}>Open it again</button>}
              </div>
            </Card>
            <Advice d={d} buyer={x.buyer_id} deal={x.id} />
            <div className="gm">
              <div className="stk">
                <Card t="Buyer and home" note="the brief against the building">
                  <div className="row wrap" style={{ gap: 14, alignItems: 'stretch' }}>
                    <div className="in sp col" style={{ gap: 6, minWidth: 220 }}><div className="row">{by ? <Ring b={by} s={42} /> : <Face name={x.name} s={38} />}<span><b>{x.name}</b><br /><span className="sm mut">{by ? `A.file ${by.afile_pct}%` : 'not in your buyers yet'}</span></span></div>{by && <><span className="mut">{by.afile.purpose?.a ?? 'Purpose not asked'}{by.afile.horizon ? `, ${by.afile.horizon.a.toLowerCase()}` : ''}</span><span className="mut">{by.afile.stage?.a ?? ''}</span><span className="mut">Limit {money(by.limit_aed ?? by.brief.max_aed)}</span>{block && <span className="chip b" style={{ alignSelf: 'flex-start' }}>{block.title}</span>}<Link to={'/desk/buyers/' + by.id}>Open the buyer</Link></>}</div>
                    <div className="col" style={{ alignItems: 'center', justifyContent: 'center', width: 96 }}><b style={{ fontSize: 30, color: 'var(--lens-home-ink)' }}>{life ?? (fit ? `${fit.met}/${fit.of}` : '—')}</b><span className="dim sm" style={{ textAlign: 'center' }}>{life ? 'Life Match' : fit ? 'asks met' : 'no match yet'}</span>{life && <Demo />}</div>
                    <div className="in sp col" style={{ gap: 6, minWidth: 220 }}><div className="row"><Pic at={b?.picture?.src} area={b?.area} s={42} /><span className="sp" style={{ minWidth: 0 }}><b>{b?.name}</b><br /><span className="sm mut">{b?.area}</span></span><Rt r={b?.rating} /></div><span className="mut">Fair {o ? money(o.fair) : '—'}{b?.usual_error ? `, usually within ${(b.usual_error * 100).toFixed(1)}%` : ''}</span><span className="mut">Beat its area {b?.odds_3y ?? '—'}% of the time over 3 years</span><span className="mut">{handoverLine(b)}{b?.net_yield ? ` · ${pct(b.net_yield)} net rent` : ''}</span><Link to={'/desk/building/' + x.building_key}>Open the building</Link></div>
                  </div>
                  {fit && (fit.yes || fit.no) && <p className="mut">{fit.yes && <span className="up">✓ {fit.yes}. </span>}{fit.no && <span className="dn">✕ {fit.no}.</span>}</p>}
                </Card>
                {b?.project_no && <HiddenDiscountCard no={b.project_no} />}
                {['enquiry', 'viewing', 'offer'].includes(x.stage) && <OfferPlan d={d} x={x} />}
                <Card t={ready ? 'From offer to keys' : 'From reservation to keys'} note={`${steps.filter((s) => s.done).length} of ${steps.length} done`}>
                  <div className="ls">{steps.map((s, i) => <div key={s.id}><button className={'tick' + (s.done ? ' on' : '')} aria-label={s.done ? `${s.name}: not done` : `${s.name}: done`} onClick={() => tick(s)} disabled={s.done !== null && !x.steps[s.id]?.on} style={s.done && !x.steps[s.id]?.on ? { opacity: 0.55 } : undefined}><I d="tick" s={12} /></button><span className="t"><b style={{ color: s.done || s.now ? undefined : 'var(--ink-2)', fontWeight: s.now ? 600 : 500 }}>{i + 1}. {s.name}</b><small>{s.note}</small></span>{s.now && <span className="chip v">next</span>}<span className="dim sm">{s.done && s.done !== 'before' ? short(s.done) : ''}</span></div>)}</div>
                  <p className="foot">The usual steps in Dubai. Your conveyancer confirms them for each deal.</p>
                </Card>
                {alt.length > 0 && <Card t="If this one falls through" note={`what else fits ${first(x.name)}`} right={<Link to={`/desk/compare?h=${x.building_key}${alt.map((f) => '&h=' + f.key).join('')}&buyer=${by?.id}`}>Compare</Link>}><div className="ls">{alt.map((f) => <Link key={f.key} to={'/desk/building/' + f.key}><Pic at={f.picture?.src} area={f.area} s={46} /><span className="t"><b>{f.name}</b><small>{f.unit}{f.price ? ` · ${money(f.price)}` : ''} · {f.met} of {f.of} asks met{f.no ? ` · against: ${f.no.toLowerCase()}` : ''}</small></span><Rt r={f.rating} /></Link>)}</div></Card>}
              </div>
              <div className="stk">
                {dr.slice(0, 1).map((r) => <Card key={r.id} cls="post hot"><DraftCard d={d} x={r} inbox /></Card>)}
                {block && by && <Card cls={dr.length ? '' : 'hot'}><div className="row"><Ai s={32} /><span><b>Holmes</b><br /><span className="mut sm">what stops {first(by.name)}</span></span></div><b>{block.title}</b><p style={{ borderLeft: '2px solid var(--lens-home)', paddingLeft: 12 }}>{script(d, by, block)}</p></Card>}
                <Card t="Next step" right={<button className="lk" onClick={() => openForm(nextForm(d, x))}>Change</button>}><div className="row"><span className="sp"><b>{x.next_step ?? 'Nothing set'}</b><br /><span className={late ? 'dn sm' : 'mut sm'}>{x.next_due ? late ?? when(x.next_due, d.today) : 'Every open deal needs one.'}</span></span>{x.next_step && x.stage !== 'closed' && <button className="btn s" onClick={() => { void save(async () => { await touch({ deal_id: x.id, buyer_id: x.buyer_id, kind: 'step', title: 'Done: ' + x.next_step }); await change('deal', x.id, { next_step: null, next_due: null }); }, 'Done. What comes next?', { label: 'Set it', run: () => openForm(nextForm(d, { ...x, next_step: null, next_due: null })) }); }}>Done</button>}</div>{tasks.length > 0 && <div className="ls">{tasks.map((t) => <div key={t.id}><button className="tick" aria-label="Done" onClick={() => void save(() => change('task', t.id, { done_on: d.today }), 'Done.')}><I d="tick" s={12} /></button><span className="t"><b>{t.title}</b><small>{person(d, t.owner_id)?.name}</small></span><span className={'sm ' + (t.due && gap(d.today, t.due) > 0 ? 'dn' : 'mut')}>{t.due ? lateBy(t.due, d.today) ?? when(t.due, d.today) : ''}</span></div>)}</div>}<button className="btn s" style={{ alignSelf: 'flex-start' }} onClick={() => openForm(taskForm(d, { deal: x.id, owner: x.agent_id }))}><I d="plus" s={13} /> Task</button></Card>
                {['reservation', 'spa', 'closed'].includes(x.stage) && d.me.ceo && <Card t="Our fee">{inv ? <div className="row"><span className="sp"><b>{money(inv.amount)}</b><br /><span className="mut sm">{inv.payer} · {inv.status === 'paid' ? 'paid ' + short(inv.paid_on) : inv.status === 'sent' ? 'due ' + short(inv.due_on) : inv.status}</span></span><Link className="btn s" to="/desk/finance">Finance</Link></div> : <><p className="mut">{money((x.price_aed ?? 0) * FEE)} at 2%, before VAT. No invoice yet.</p><button className="btn" onClick={() => openForm(invoiceForm(d, { deal: x }))}>Draft the invoice</button></>}</Card>}
                {l && <Card t="Our listing" right={<Link to={'/desk/listings?open=' + l.id}>Open</Link>}><p className="mut">{stock(d).find((s) => s.id === l.id)?.act.word}: {stock(d).find((s) => s.id === l.id)?.act.why}.</p></Card>}
                <Costs x={x} ready={ready} />
                <Card t="Timeline"><Timeline d={d} buyer={x.buyer_id} deal={x.id} /></Card>
                {!x.demo && <button className="lk" style={{ alignSelf: 'flex-start' }} onClick={() => openForm({ title: 'Delete this deal', label: 'Delete it', fields: [], note: 'The deal goes, with its next step. The buyer stays.', done: 'The deal is deleted.', go: () => '/desk/deals', run: () => remove('deal', x.id) })}>Delete the deal</button>}
                {u && <p className="foot">Numbers: Atlas Engine, data to {long(d.engine.data_as_of?.slice(0, 10) ?? null)}. {cnt(u.sales_12m ?? 0, 'sale')} and {u.leases_12m ?? 0} leases of this type in 12 months.</p>}
              </div>
            </div>
          </>
        );
      }}
    </DeskPage>
  );
}
