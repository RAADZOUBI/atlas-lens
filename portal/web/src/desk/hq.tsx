import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { file } from '../lib/store';
import { cnt, isViewing, stop, add, agents, change, daysIn, drafts, FEE, first, gap, home, lateBy, lateDeals, long, money, monthWord, openDeals, person, plus, quiet, quietDays, remove, reserved, save, short, STAGES, stock, sum, team, touch, when, type Deal, type Desk, type Invoice, type Period, meetName } from './data';
import { agencyForm, invoiceForm, licenceForm, meetForm, mins, noteForm, openForm, targetForm, taskForm } from './forms';
import { NewSince } from './jobs';
import { DraftCard } from './today';
import { PageLine } from './review';
import { Bar, Card, Demo, DeskPage, Face, Fig, Head, I, Nothing, Pic, Rt, SayLine, Segs, Spark, Tabs, Tag } from './ui';

// HQ: is the company healthy, and where is it stuck? Every number is a sum of records, and opens them.

const PERIOD = (d: Desk): [Period, string][] => [['month', monthWord(d.today)], ['quarter', 'Quarter'], ['year', 'Year']];
const nudge = (d: Desk, x: Deal) => () => void save(async () => { await add('task', { title: `Call ${x.name}: ${x.next_step ?? 'no word for a week'}`, owner_id: x.agent_id, due: d.today, deal_id: x.id }); }, `${first(person(d, x.agent_id)?.name)} has it as a task for today.`);

const WIDGETS: [string, string][] = [['pace', 'Pace'], ['pipe', 'Pipeline'], ['stuck', 'Stuck deals'], ['team', 'Team'], ['areas', 'Areas'], ['money', 'Money'], ['stock', 'Stock'], ['papers', 'Licences']];
const kept = (): string[] => { try { return JSON.parse(localStorage.getItem('atlas.hq') ?? '[]') as string[]; } catch { return []; } };

export function HQ() {
  const [p, setP] = useState<Period>('month');
  const [off, setOff] = useState<string[]>(kept);
  const [edit, setEdit] = useState(false);
  const [open, setOpen] = useState<string>('stuck');
  const nav = useNavigate();
  const flip = (id: string) => { const n = off.includes(id) ? off.filter((x) => x !== id) : [...off, id]; setOff(n); try { localStorage.setItem('atlas.hq', JSON.stringify(n)); } catch { /* kept for this visit only */ } };
  return (
    <DeskPage title="HQ">
      {(d) => {
        const res = reserved(d, p), val = sum(res);
        const target = (d.agency.month_target ?? 0) * (p === 'month' ? 1 : p === 'quarter' ? 3 : 12);
        const q = quiet(d), late = lateDeals(d), st = stock(d), tm = team(d, p);
        const day = Number(d.today.slice(8)), days = daysIn(d.today);
        const even = p === 'month' ? Math.round((target * day) / days) : null;
        const run = Array.from({ length: day }, (_, i) => res.filter((x) => Number(x.reserved_on?.slice(8)) <= i + 1).length);
        const byArea = Object.entries(openDeals(d).reduce<Record<string, Deal[]>>((o, x) => { const a = home(d, x.building_key)?.area ?? 'Other'; (o[a] ??= []).push(x); return o; }, {})).sort((a, b) => sum(b[1]) - sum(a[1]));
        const owed = d.invoices.filter((i) => i.status === 'sent' || i.status === 'draft');
        const papers = d.licences.filter((l) => l.ends_on && gap(l.ends_on, d.today) <= 45);
        const w: Record<string, ReactNode> = {
          pace: (
            <Card t={p === 'month' ? `${monthWord(d.today)} pace` : p === 'quarter' ? 'The quarter' : 'The year'} demo={d.demo} right={<button className="lk" onClick={() => openForm(targetForm(d))}>Set the target</button>}>
              <div className="row wrap"><span className="big">{res.length}</span><span>{target ? `of ${target} reserved` : 'reserved'}</span>{even !== null && target > 0 && <span className={res.length < even ? 'dn' : 'up'}>{res.length === even ? 'on an even pace' : `${Math.abs(even - res.length)} ${res.length < even ? 'behind' : 'ahead of'} an even pace`}</span>}</div>
              {p === 'month' && <><Spark v={[0, ...run]} dash={Array.from({ length: days + 1 }, (_, i) => (target * i) / days)} h={150} label={`${cnt(res.length, 'reservation')} by ${short(d.today)}, target ${target}`} dot={`${res.length} today`} /><div className="row sm dim"><span>1 {monthWord(d.today).slice(0, 3)}</span><span className="sp" /><span>{days} {monthWord(d.today).slice(0, 3)}, target {target}</span></div></>}
              {p !== 'month' && <Bar v={res.length} of={target} />}
              <div className="row wrap mut sm"><span>{money(val)} reserved</span><span>{money(val * FEE)} in fees (2%)</span>{p === 'month' && <span>{cnt(days - day, 'day')} left</span>}</div>
            </Card>
          ),
          pipe: (
            <Card t="Pipeline" note={`${money(sum(openDeals(d)))} open`} right={<Link to="/desk/deals">Open the board</Link>}>
              <div className="col" style={{ gap: 9 }}>{STAGES.map((s) => { const l = d.deals.filter((x) => x.stage === s.id && !x.lost_on); const m = Math.max(...STAGES.map((z) => sum(d.deals.filter((x) => x.stage === z.id && !x.lost_on)))); return <Link key={s.id} className="row" to={'/desk/deals?view=list&stage=' + s.id} style={{ color: 'var(--ink)' }}><span style={{ width: 108 }}>{s.name} <span className="dim">{l.length}</span></span><span className="sp"><Bar v={sum(l)} of={m} c={s.id === 'closed' ? 'g' : ''} /></span><span className="num r" style={{ width: 86 }}>{money(sum(l))}</span></Link>; })}</div>
            </Card>
          ),
          stuck: (
            <Card t="Stuck deals" cls={open === 'stuck' ? 'hot' : ''} right={<button className="lk" onClick={() => setOpen(open === 'stuck' ? '' : 'stuck')}>{open === 'stuck' ? 'Shown at the side' : 'Show'}</button>}>
              <div className="row"><span className="big dn">{q.length}</span><span className="mut">quiet 7 days or more · {money(sum(q))}</span></div>
              {q[0] && <p className="mut">Longest: {q[0].name}, {cnt(quietDays(d, q[0]), 'day')}. {q[0].next_step}, {stop(`with ${person(d, q[0].agent_id)?.name ?? 'no agent'}`)}</p>}<div className="row"><span className="row" style={{ gap: 0 }}>{q.slice(0, 6).map((x) => <span key={x.id} style={{ marginRight: -6 }}><Face name={x.name} photo={d.buyers.find((b) => b.id === x.buyer_id)?.photo} s={30} /></span>)}</span><span className="sp" /><span className="mut sm">{late.length} next step{late.length === 1 ? '' : 's'} late</span></div>
            </Card>
          ),
          team: (
            <Card t="Team" right={<Link to="/desk/team">Open</Link>}><div className="col" style={{ gap: 9 }}>{[...tm].sort((a, b) => b.value - a.value).map((a) => <Link key={a.id} className="row" to={'/desk/deals?agent=' + a.id} style={{ color: 'var(--ink)' }}><Face name={a.name} photo={a.photo} s={26} /><span style={{ width: 74 }} className="cut">{a.name}</span><span className="sp"><Bar v={a.res.length} of={a.target || Math.max(...tm.map((z) => z.res.length), 1)} c={a.target && a.res.length >= a.target ? 'g' : ''} /></span><span className="num sm r" style={{ width: 40 }}>{a.res.length}{a.target ? '/' + a.target : ''}</span><span className="num sm r mut" style={{ width: 78 }}>{money(a.value)}</span></Link>)}</div></Card>
          ),
          areas: <Card t="Where we sell" note="open deals by area"><div className="col" style={{ gap: 9 }}>{byArea.slice(0, 6).map(([a, l]) => <div key={a} className="row"><span style={{ width: 118 }} className="cut">{a} <span className="dim">{l.length}</span></span><span className="sp"><Bar v={sum(l)} of={sum(byArea[0][1])} c="c" /></span><span className="num r" style={{ width: 86 }}>{money(sum(l))}</span></div>)}</div></Card>,
          money: d.me.ceo && <Card t="Money" right={<Link to="/desk/finance">Open Finance</Link>}><div className="g2" style={{ gap: 10 }}><Fig inn t="Owed to us" v={money(owed.reduce((n, i) => n + i.amount, 0))} s={`${cnt(owed.length, 'invoice')}`} tone={owed.some((i) => i.due_on && gap(d.today, i.due_on) > 0) ? 'dn' : ''} /><Fig inn t="Paid this month" v={money(d.invoices.filter((i) => i.paid_on?.slice(0, 7) === d.today.slice(0, 7)).reduce((n, i) => n + i.amount, 0))} /></div></Card>,
          stock: <Card t="Stock" right={<Link to="/desk/listings">Open the Stockyard</Link>}><div className="g2" style={{ gap: 10 }}><Fig inn t="To push" v={st.filter((l) => l.act.do === 'push').length} s="rated A or better, near fair" /><Fig inn t="Need a decision" v={st.filter((l) => ['cut', 'tell', 'drop'].includes(l.act.do)).length} s={`${st.filter((l) => l.act.do === 'cut').length} over fair`} tone="wn" /></div></Card>,
          papers: d.me.ceo && <Card t="Papers" right={<Link to="/desk/licences">Open</Link>}><div className="ls">{papers.slice(0, 3).map((l) => <button key={l.id} type="button" onClick={() => openForm(licenceForm(d, l))} style={{ background: 'none', border: 0, textAlign: 'left' }}><span className="t"><b>{l.person_id ? person(d, l.person_id)?.name + '’s broker card' : l.kind === 'trade' ? 'Trade licence' : 'Office registration'}</b><small>ends {when(l.ends_on as string, d.today)}{l.renewal ? ' · renewal started' : ''}</small></span></button>)}{!papers.length && <p className="mut">Nothing ends in the next six weeks.</p>}</div></Card>,
        };
        const shown = WIDGETS.filter(([id]) => !off.includes(id) && w[id]);
        return (
          <>
            <Head t="HQ" s="Is the company healthy, and where is it stuck? Every number opens its records.">
              <Segs label="Period" v={p} on={setP} of={PERIOD(d)} />
              <button className="btn" aria-pressed={edit} onClick={() => setEdit(!edit)}><I d="edit" s={14} /> {edit ? 'Done' : 'Edit widgets'}</button>
            </Head>
            <Tabs of="hq" d={d} />
            <PageLine d={d} page="hq" />
            {edit && <div className="pills">{WIDGETS.map(([id, t]) => <button key={id} aria-pressed={!off.includes(id)} onClick={() => flip(id)}>{t}</button>)}<button onClick={() => openForm(agencyForm(d))}>The agency’s details</button></div>}
            <NewSince d={d} />
            <div className="gm">
              <div className="stk">
                {shown.some(([id]) => id === 'pace') && w.pace}
                <div className="g2 same">{shown.filter(([id]) => id !== 'pace').map(([id]) => <div key={id} style={{ display: 'grid' }}>{w[id]}</div>)}</div>
              </div>
              <div className="stk">
                {open === 'stuck' && (
                  <Card cls="hot">
                    <div className="row"><span className="dim sm sp">HQ › Stuck deals</span><button className="ib" aria-label="Close" onClick={() => setOpen('')}><I d="x" /></button></div>
                    <h2 style={{ fontSize: 17 }}>{cnt(q.length, 'deal')} quiet for 7 days or more</h2>
                    <p className="mut sm">The records behind the number, longest wait first.</p>
                    <div className="ls">{q.map((x) => <div key={x.id} style={{ alignItems: 'flex-start' }}><Face name={x.name} photo={d.buyers.find((b) => b.id === x.buyer_id)?.photo} s={32} /><span className="t"><span className="row"><Link to={'/desk/deals/' + x.id} style={{ color: 'var(--ink)' }}><b>{x.name}</b></Link><span className="sp" /><b className="dn sm">{cnt(quietDays(d, x), 'day')}</b></span><small>{home(d, x.building_key)?.name} · {money(x.price_aed)}</small><small style={{ color: 'var(--ink-2)' }}>{x.next_step}{x.next_due ? `, ${lateBy(x.next_due, d.today) ?? when(x.next_due, d.today)}` : ''}</small><span className="row" style={{ marginTop: 6 }}><Face name={person(d, x.agent_id)?.name} photo={person(d, x.agent_id)?.photo} s={20} /><span className="sm mut sp">{person(d, x.agent_id)?.name}</span><button className="btn pri s" onClick={nudge(d, x)}>Nudge</button></span></span></div>)}{!q.length && <Nothing t="Nothing is stuck">Every open deal moved in the last week.</Nothing>}</div>
                  </Card>
                )}
                <Card t="Next steps that are late"><div className="ls">{late.map((x) => <Link key={x.id} to={'/desk/deals/' + x.id}><span className="t"><b>{x.name}</b><small>{x.next_step} · {person(d, x.agent_id)?.name}</small></span><span className="dn sm">{lateBy(x.next_due as string, d.today)}</span></Link>)}{!late.length && <p className="mut">None.</p>}</div><button className="btn" onClick={() => nav('/desk/calendar')}>Open the calendar</button></Card>
              </div>
            </div>
          </>
        );
      }}
    </DeskPage>
  );
}

export function Team() {
  const [p, setP] = useState<Period>('month');
  return (
    <DeskPage title="Team">
      {(d) => {
        const l = [...team(d, p)].sort((a, b) => b.value - a.value);
        const busy = [...l].sort((a, b) => b.late.length + b.lateTasks.length - (a.late.length + a.lateTasks.length))[0];
        const free = [...l].sort((a, b) => a.open.length - b.open.length)[0];
        const lateN = busy ? busy.late.length + busy.lateTasks.length : 0;
        const move = (x: Deal, to: string) => void save(() => change('deal', x.id, { agent_id: to }), `${x.name} is with ${person(d, to)?.name} now.`, { label: 'Undo', run: () => void save(() => change('deal', x.id, { agent_id: x.agent_id })) });
        return (
          <>
            <Head t="HQ" s="Team: who carries what, who needs a hand."><Segs label="Period" v={p} on={setP} of={PERIOD(d)} />{d.me.ceo && <button className="btn" onClick={() => openForm(targetForm(d))}>Set the target</button>}</Head>
            <Tabs of="hq" d={d} />
            <div className="pills"><Link className="chip v" to="/desk/team">People</Link>{d.me.ceo && <Link className="chip" to="/desk/licences">Licences</Link>}</div>
            <PageLine d={d} page="team">{lateN > 0 && free && busy.id !== free.id && <SayLine act={`Give one to ${first(free.name)}`} onAct={() => { const x = busy.late[0] ?? busy.open[0]; if (x) openForm({ title: 'Give a deal to someone else', wide: 460, show: <><p className="mut">{x.name}, {home(d, x.building_key)?.name}. {busy.name} has {busy.open.length} open deals, {free.name} has {free.open.length}.</p><div className="ls">{l.filter((a) => a.id !== x.agent_id).map((a) => <button key={a.id} type="button" style={{ background: 'none', border: 0 }} onClick={() => { move(x, a.id); openForm(null); }}><Face name={a.name} photo={a.photo} /><span className="t" style={{ textAlign: 'left' }}><b>{a.name}</b><small>{a.open.length} open deals</small></span></button>)}</div></> }); }}>{busy.name} has {lateN} late step{lateN > 1 ? 's' : ''}{busy.late[0] ? ` (${busy.late.map((x) => x.name).join(', ')})` : ''}. {free.name} has the lightest load, {free.open.length} open deals.</SayLine>}</PageLine>
            <Card t="People" note={`${cnt(l.length, 'agent')}`} demo={d.demo}>
              <div className="tw"><table><thead><tr><th>Agent</th><th>Reserved</th><th className="r">Sales</th><th className="r">Fees</th><th className="r">Open deals</th><th className="r">Late</th><th className="r">A.file, average</th><th className="r">First answer</th><th /></tr></thead>
                <tbody>{l.map((a) => <tr key={a.id}><td><Link className="row" to={'/desk/deals?agent=' + a.id} style={{ color: 'var(--ink)' }}><Face name={a.name} photo={a.photo} s={32} /><span><b>{a.name}</b><small>{a.title}</small></span></Link></td><td style={{ minWidth: 130 }}><div className="row"><span className="sp"><Bar v={a.res.length} of={a.target || 1} c={a.target && a.res.length >= a.target ? 'g' : ''} /></span><span className="num">{a.res.length}{a.target ? `/${a.target}` : ''}</span></div></td><td className="r num">{money(a.value)}</td><td className="r num">{money(a.fee)}</td><td className="r num">{a.open.length}<small>{money(sum(a.open))}</small></td><td className={'r num ' + (a.late.length + a.lateTasks.length ? 'dn' : '')}>{a.late.length + a.lateTasks.length || '—'}</td><td className="r num">{a.afile === null ? '—' : a.afile + '%'}</td><td className="r num">{a.first_reply_min ? a.first_reply_min + ' min' : '—'}</td><td>{d.me.ceo && <button className="btn s" onClick={() => openForm(targetForm(d, a.id))}>Edit</button>}</td></tr>)}</tbody></table></div>
            </Card>
            <div className="g3 same">{l.map((a) => <Card key={a.id}><div className="row"><Face name={a.name} photo={a.photo} s={40} /><span className="sp"><b>{a.name}</b><br /><span className="mut sm">{cnt(a.room, 'deal')} before reservation, {a.open.length - a.room} after</span></span></div><div className="ls">{a.open.slice(0, 4).map((x) => <Link key={x.id} to={'/desk/deals/' + x.id}><span className="t"><b>{x.name}</b><small className="cut">{x.next_step}</small></span><span className={'sm ' + (x.next_due && gap(d.today, x.next_due) > 0 ? 'dn' : 'mut')}>{x.next_due ? lateBy(x.next_due, d.today) ?? when(x.next_due, d.today) : ''}</span></Link>)}{!a.open.length && <p className="mut">No open deals.</p>}</div></Card>)}</div>
          </>
        );
      }}
    </DeskPage>
  );
}

export function Licences() {
  return (
    <DeskPage title="Licences">
      {(d) => {
        const soon = d.licences.filter((l) => l.ends_on && gap(l.ends_on, d.today) <= 30);
        const permits = [...d.listings].sort((a, b) => (a.permit_ends ?? '9').localeCompare(b.permit_ends ?? '9'));
        const left = (x: string | null) => { if (!x) return <span className="chip">no date</span>; const n = gap(x, d.today); return <span className={'chip ' + (n < 0 ? 'b' : n <= 14 ? 'b' : n <= 45 ? 'y' : 'g')}>{n < 0 ? 'ended' : n + ' days left'}</span>; };
        return (
          <>
            <Head t="HQ" s="Licences: every card, permit and office paper, and when it ends."><button className="btn pri" onClick={() => openForm(licenceForm(d))}><I d="plus" s={14} /> Add a licence</button></Head>
            <Tabs of="hq" d={d} />
            <div className="pills"><Link className="chip" to="/desk/team">People</Link><Link className="chip v" to="/desk/licences">Licences</Link></div>
            <PageLine d={d} page="licences">{soon.length > 0 && <SayLine act="Make a task for each" onAct={() => void save(async () => { for (const l of soon) await add('task', { title: `Renew ${l.person_id ? person(d, l.person_id)?.name + '’s broker card' : 'the ' + l.kind + ' licence'}`, owner_id: l.person_id ?? d.me.id, due: plus(d.today, 2) }); }, `${soon.length} task${soon.length > 1 ? 's' : ''} made.`)}>{soon.map((l) => `${l.person_id ? person(d, l.person_id)?.name + '’s broker card' : 'the ' + l.kind + ' licence'} ends ${when(l.ends_on as string, d.today)}`).join(', ')}. An agent without a valid card can’t advertise or sign.</SayLine>}</PageLine>
            <div className="g2">
              <Card t="People and office" demo={d.demo}><div className="ls">{d.licences.map((l) => <button key={l.id} type="button" style={{ background: 'none', border: 0, textAlign: 'left' }} onClick={() => openForm(licenceForm(d, l))}><Face name={l.person_id ? person(d, l.person_id)?.name : d.agency.mark} photo={person(d, l.person_id)?.photo} s={32} /><span className="t"><b>{l.person_id ? person(d, l.person_id)?.name : l.kind === 'trade' ? 'Trade licence' : 'Office registration (ORN)'}</b><small>{l.number ?? 'number not in yet'} · ends {long(l.ends_on)}{l.renewal === 'started' ? ' · renewal started' : ''}</small></span>{left(l.ends_on)}</button>)}</div></Card>
              <Card t="Advert permits" note="one for each listing" demo={d.demo}><div className="ls">{permits.map((l) => <div key={l.id}><Pic at={home(d, l.building_key)?.picture?.src} area={l.area} s={38} /><Link className="t" to={'/desk/listings?open=' + l.id}><b>{l.name}</b><small>{l.advert_permit ? 'Permit ' + l.advert_permit : 'No permit: it can’t be advertised'}</small></Link>{left(l.permit_ends)}</div>)}</div></Card>
            </div>
            <p className="foot">Numbers and dates are typed in by you. Atlas does not check them with DLD.</p>
          </>
        );
      }}
    </DeskPage>
  );
}

export function Finance() {
  const [p, setP] = useState<Period>('month');
  return (
    <DeskPage title="Finance">
      {(d) => {
        const res = reserved(d, p);
        const inPer = (day: string | null) => !!day && (p === 'year' ? day.slice(0, 4) === d.today.slice(0, 4) : p === 'month' ? day.slice(0, 7) === d.today.slice(0, 7) : day.slice(0, 4) === d.today.slice(0, 4) && Math.ceil(Number(day.slice(5, 7)) / 3) === Math.ceil(Number(d.today.slice(5, 7)) / 3));
        const paid = d.invoices.filter((i) => i.status === 'paid' && inPer(i.paid_on));
        const owed = d.invoices.filter((i) => i.status === 'sent' || i.status === 'draft');
        const late = owed.filter((i) => i.due_on && i.status === 'sent' && gap(d.today, i.due_on) > 0);
        const tot = (l: Invoice[]) => l.reduce((n, i) => n + i.amount, 0);
        const share = (i: Invoice) => { const x = d.deals.find((q) => q.id === i.deal_id); return i.amount * (person(d, x?.agent_id)?.fee_share ?? 0.5); };
        const has = (x: Deal) => d.invoices.some((i) => i.deal_id === x.id && i.status !== 'expected');
        const act = d.deals.filter((x) => !x.lost_on);
        const cols: [string, string, number, number, string][] = [
          ['Reserved', '#9b7bff', sum(act.filter((x) => x.stage === 'reservation')) * FEE, act.filter((x) => x.stage === 'reservation').length, 'no SPA yet'],
          ['SPA signed', '#22d3ee', sum(act.filter((x) => x.stage === 'spa' && !has(x))) * FEE, act.filter((x) => x.stage === 'spa' && !has(x)).length, 'waiting for DLD'],
          ['To invoice', '#94a3b8', tot(d.invoices.filter((i) => i.status === 'draft')), d.invoices.filter((i) => i.status === 'draft').length, 'drafted'],
          ['Invoiced', '#fb7185', tot(d.invoices.filter((i) => i.status === 'sent')), d.invoices.filter((i) => i.status === 'sent').length, 'not paid'],
          ['Paid', '#4ade80', tot(paid), paid.length, p === 'month' ? monthWord(d.today) : 'this ' + p],
        ];
        const all = cols.reduce((n, c) => n + c[2], 0) || 1;
        const chase = drafts(d, true).find((x) => x.invoice_id && late.some((i) => i.id === x.invoice_id));
        const mark = (i: Invoice, to: Partial<Invoice>, say: string) => void save(() => change('invoice', i.id, to), say, { label: 'Undo', run: () => void save(() => change('invoice', i.id, { status: i.status, sent_on: i.sent_on, due_on: i.due_on, paid_on: i.paid_on })) });
        const order = [...d.invoices].sort((a, b) => ['sent', 'draft', 'expected', 'paid'].indexOf(a.status) - ['sent', 'draft', 'expected', 'paid'].indexOf(b.status) || (a.due_on ?? '').localeCompare(b.due_on ?? ''));
        const csv = () => file('atlas-fees.csv', 'payer,kind,deal,agent,amount_aed,status,sent,due,paid,agent_share_aed\n' + order.map((i) => { const x = d.deals.find((q) => q.id === i.deal_id); return [i.payer, i.payer_kind, x?.name ?? '', person(d, x?.agent_id)?.name ?? '', Math.round(i.amount), i.status, i.sent_on ?? '', i.due_on ?? '', i.paid_on ?? '', Math.round(share(i))].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','); }).join('\n'));
        return (
          <>
            <Head t="HQ" s="Finance: is money coming in on time, and what is owed."><Segs label="Period" v={p} on={setP} of={PERIOD(d)} /><button className="btn" onClick={csv}><I d="doc" s={14} /> Export for the accountant</button><button className="btn pri" onClick={() => openForm(invoiceForm(d))}><I d="plus" s={14} /> Invoice</button></Head>
            <Tabs of="hq" d={d} />
            <PageLine d={d} page="finance">{(late.length > 0 || owed.some((i) => i.status === 'draft')) && <SayLine>{late.length ? `${late.length} fee${late.length > 1 ? 's are' : ' is'} late: ${late.map((i) => `${money(i.amount)} from ${i.payer}, ${lateBy(i.due_on as string, d.today)}`).join('; ')}. ` : ''}{owed.filter((i) => i.status === 'draft').map((i) => `${i.payer}’s ${money(i.amount)} invoice is drafted but not sent. `).join('')}</SayLine>}</PageLine>
            <div className="g4">
              <Fig t={`Fees booked, ${p === 'month' ? monthWord(d.today) : p}`} v={money(sum(res) * FEE)} s={`${cnt(res.length, 'reservation')} · 2% of ${money(sum(res))}`} />
              <Fig t="Cash in" v={money(tot(paid))} s={`${paid.length} paid`} />
              <Fig t="Owed to us" v={money(tot(owed))} tone={late.length ? 'dn' : ''} s={`${money(tot(late))} late · ${money(tot(owed.filter((i) => i.status === 'draft')))} not sent`} />
              <Fig t="Owed to agents" v={money(paid.reduce((n, i) => n + share(i), 0))} s={`${money(owed.reduce((n, i) => n + share(i), 0))} more once we are paid`} />
            </div>
            <Card t="Where the fees are" note={`${money(all)}, left is furthest from cash`} demo={d.demo}>
              <div style={{ display: 'flex', height: 46, borderRadius: 10, overflow: 'hidden', gap: 2 }}>{cols.filter((c) => c[2] > 0).map(([t, c, v]) => <div key={t} title={`${t}: ${money(v)}`} style={{ background: c, flex: Math.max(v / all, 0.06), minWidth: 0 }} />)}</div>
              <div className="g5">{cols.map(([t, c, v, n, s]) => <div key={t}><div className="row sm" style={{ gap: 7 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: c }} />{t}</div><b>{money(v)}</b><div className="sm dim">{n} · {s}</div></div>)}</div>
              <p className="foot">Ready homes pay the fee at the DLD transfer. Off-plan developers pay about 30 days after the sale is registered. Fees are counted at 2% of the price, before VAT.</p>
            </Card>
            <div className="gm w">
              <Card t="Invoices and fees due" note={`${d.invoices.length}, what needs you first`} demo={d.demo}>
                <div className="tw"><table><thead><tr><th>Who pays</th><th className="r">Fee</th><th>Due</th><th>State</th><th /></tr></thead><tbody>{order.map((i) => { const x = d.deals.find((q) => q.id === i.deal_id); const l = i.status === 'sent' && i.due_on ? lateBy(i.due_on, d.today) : null; return <tr key={i.id}><td><button className="lk" style={{ color: 'var(--ink)', textAlign: 'left' }} onClick={() => openForm(invoiceForm(d, { inv: i }))}><b>{i.payer}</b></button><small>{i.payer_kind}{x ? <> · <Link to={'/desk/deals/' + x.id}>{x.name}</Link> · {home(d, x.building_key)?.name}</> : ''}</small></td><td className="r num"><b>{money(i.amount)}</b></td><td>{i.paid_on ? short(i.paid_on) : i.due_on ? short(i.due_on, true) : '—'}<small>{i.sent_on ? 'sent ' + short(i.sent_on) : 'not sent'}</small></td><td><span className={'chip ' + (i.status === 'paid' ? 'g' : l ? 'b' : i.status === 'expected' ? '' : 'y')}>{l ?? { draft: 'Draft', sent: 'Sent', paid: 'Paid', expected: 'Expected' }[i.status]}</span></td><td className="r">{i.status === 'draft' && <button className="btn pri s" onClick={() => mark(i, { status: 'sent', sent_on: d.today, due_on: plus(d.today, 30) }, 'Marked as sent. It falls due in 30 days.')}>Mark sent</button>}{i.status === 'sent' && <button className="btn s" onClick={() => mark(i, { status: 'paid', paid_on: d.today }, `${money(i.amount)} from ${i.payer} is in.`)}>Paid</button>}{i.status === 'expected' && <button className="btn s" onClick={() => mark(i, { status: 'draft' }, 'Moved to drafts.')}>To invoice</button>}</td></tr>; })}</tbody></table></div>
              </Card>
              <div className="stk">
                {chase && <Card cls="hot post"><div className="row"><h2 className="sp">Chase {d.invoices.find((i) => i.id === chase.invoice_id)?.payer}</h2><Demo on={d.demo} /></div><DraftCard d={d} x={chase} inbox /></Card>}
                <Card t="What we owe the agents" note="on fees already paid"><div className="ls">{agents(d).map((a) => { const l = d.invoices.filter((i) => d.deals.find((x) => x.id === i.deal_id)?.agent_id === a.id); const now = l.filter((i) => i.status === 'paid').reduce((n, i) => n + share(i), 0); const next = l.filter((i) => i.status !== 'paid').reduce((n, i) => n + share(i), 0); return <div key={a.id}><Face name={a.name} photo={a.photo} /><span className="t"><b>{a.name}</b><small>{Math.round(a.fee_share * 100)}% of the fee</small></span><span className="r num"><b>{money(now)}</b><br /><span className="sm dim">{next ? '+' + money(next) + ' later' : ''}</span></span></div>; })}</div></Card>
              </div>
            </div>
          </>
        );
      }}
    </DeskPage>
  );
}

const HOURS = Array.from({ length: 11 }, (_, i) => 9 + i);
export function Calendar() {
  const [q, setQ] = useSearchParams();
  const at = Number(q.get('w') ?? 0);
  const [mine, setMine] = useState('');
  const go = (n: number) => { const s = new URLSearchParams(q); if (n) s.set('w', String(n)); else s.delete('w'); setQ(s, { replace: true }); };
  return (
    <DeskPage title="Calendar">
      {(d) => {
        const wd = (new Date(d.today + 'T00:00:00Z').getUTCDay() + 6) % 7;
        const mon = plus(d.today, -wd + at * 7);
        const days = Array.from({ length: 7 }, (_, i) => plus(mon, i));
        const ms = d.meetings.filter((m) => days.includes(m.day) && (!mine || m.agent_id === mine));
        const steps = openDeals(d).filter((x) => x.next_due && days.includes(x.next_due) && (!mine || x.agent_id === mine));
        const tasks = d.tasks.filter((t) => !t.done_on && (!mine || t.owner_id === mine));
        const done = d.tasks.filter((t) => t.done_on && gap(d.today, t.done_on) < 8);
        const late = tasks.filter((t) => t.due && gap(d.today, t.due) > 0);
        const row = (t: (typeof tasks)[number]) => { const n = t.due ? lateBy(t.due, d.today) : null; return <div key={t.id}><button className={'tick' + (t.done_on ? ' on' : '')} aria-label={t.done_on ? 'Open it again' : 'Done'} onClick={() => void save(() => change('task', t.id, { done_on: t.done_on ? null : d.today }), t.done_on ? undefined : 'Done.', { label: 'Undo', run: () => void save(() => change('task', t.id, { done_on: null })) })}><I d="tick" s={12} /></button><span className="t"><b style={t.done_on ? { textDecoration: 'line-through', fontWeight: 400 } : undefined}>{t.title}</b><small>{person(d, t.owner_id)?.name}{t.deal_id ? <> · <Link to={'/desk/deals/' + t.deal_id}>{d.deals.find((x) => x.id === t.deal_id)?.name}</Link></> : ''}</small></span><span className={'sm ' + (n ? 'dn' : 'mut')}>{n ?? (t.due ? when(t.due, d.today) : '')}</span>{!t.done_on && <button className="ib" aria-label="Delete the task" onClick={() => void save(() => remove('task', t.id), 'The task is deleted.')}><I d="x" s={13} /></button>}</div>; };
        return (
          <>
            <Head t="HQ" s="Calendar: every time booked, every next step, every promise."><button className="btn" onClick={() => openForm(taskForm(d))}><I d="tick" s={14} /> Task</button><button className="btn pri" onClick={() => openForm(meetForm(d))}><I d="plus" s={14} /> Book a time</button></Head>
            <Tabs of="hq" d={d} />
            {late.length > 0 && <SayLine>{late.length} promise{late.length > 1 ? 's are' : ' is'} late: {late.map((t) => `${t.title} (${person(d, t.owner_id)?.name}, ${lateBy(t.due as string, d.today)})`).join('; ')}.</SayLine>}
            <div className="pills"><button aria-pressed={!mine} onClick={() => setMine('')}>Everyone</button>{agents(d).map((a) => <button key={a.id} aria-pressed={mine === a.id} onClick={() => setMine(mine === a.id ? '' : a.id)}><Face name={a.name} photo={a.photo} s={20} />{first(a.name)}</button>)}</div>
            <div className="gm">
              <Card cls="p0">
                <div className="row" style={{ padding: '13px 16px 4px' }}><h2 className="sp">{short(days[0])} to {short(days[6])}</h2><button className="ib" aria-label="The week before" onClick={() => go(at - 1)}><I d="left" /></button><button className="btn s" onClick={() => go(0)}>Today</button><button className="ib" aria-label="The week after" onClick={() => go(at + 1)}><I d="right" /></button></div>
                <div className="cal" role="group" aria-label="The week" ref={(el) => { if (el && el.scrollWidth > el.clientWidth && !el.dataset.set) { el.dataset.set = '1'; el.scrollLeft = Math.max(0, (el.scrollWidth - 46) * (days.indexOf(d.today) / 7) - 20); } }}>
                  <div className="cal-h"><span />{days.map((x) => <span key={x} className={x === d.today ? 'now' : ''}>{short(x, true).split(' ')[0]}<b>{Number(x.slice(8))}</b></span>)}</div>
                  <div className="cal-s"><span className="dim">due</span>{days.map((x) => <span key={x}>{steps.filter((s) => s.next_due === x).map((s) => <Link key={s.id} to={'/desk/deals/' + s.id} title={`${s.name}: ${s.next_step}`}>{s.name}: {s.next_step}</Link>)}</span>)}</div>
                  <div className="cal-b">
                    <div className="cal-t">{HOURS.map((h) => <span key={h}>{String(h).padStart(2, '0')}:00</span>)}</div>
                    {days.map((x) => (
                      <div key={x} className={'cal-d' + (x === d.today ? ' now' : '')}>
                        {HOURS.map((h) => <button key={h} type="button" aria-label={`Book ${short(x, true)} at ${h}:00`} onClick={() => { const f = meetForm(d, { day: x }); const tm = f.fields.find((k) => k.n === 'time'); if (tm) tm.v = String(h).padStart(2, '0') + ':00'; openForm(f); }} />)}
                        {x === d.today && mins(d.now) >= 540 && mins(d.now) < 1200 && <i className="cal-n" style={{ top: ((mins(d.now) - 540) / 60) * 44 }} />}
                        {ms.filter((m) => m.day === x).map((m) => { const same = ms.filter((z) => z.day === x && z.time === m.time); const a = person(d, m.agent_id); return <button key={m.id} type="button" className={'cal-m' + (m.done_on ? ' done' : '')} style={{ top: ((mins(m.time ?? '09:00') - 540) / 60) * 44 + 1, height: Math.max(26, (m.minutes / 60) * 44 - 2), left: `calc(${(same.indexOf(m) / same.length) * 100}% + 2px)`, width: `calc(${100 / same.length}% - 4px)` }} onClick={() => openForm({ title: meetName(d, m), wide: 460, show: <><p className="mut">{short(m.day, true)} at {m.time}, {cnt(m.minutes, 'minute')}, with {a?.name}{home(d, m.building_key) ? `. ${home(d, m.building_key)?.name}` : ''}.</p><div className="row wrap"><button className="btn pri" onClick={() => { void save(async () => { await change('meeting', m.id, { done_on: d.today }); if (m.buyer_id) await touch({ buyer_id: m.buyer_id, deal_id: openDeals(d).find((z) => z.buyer_id === m.buyer_id)?.id, kind: isViewing(m) ? 'viewing' : 'meeting', title: m.title }); }, 'Done, and on the timeline.'); openForm(null); }}>It happened</button>{m.buyer_id && <Link className="btn" to={'/desk/buyers/' + m.buyer_id} onClick={() => openForm(null)}>Open the buyer</Link>}{m.buyer_id && <button className="btn" onClick={() => openForm(noteForm({ buyer: m.buyer_id, name: d.buyers.find((b) => b.id === m.buyer_id)?.name ?? '', kind: 'meeting' }))}>Write what came out</button>}<button className="btn" onClick={() => { void save(() => remove('meeting', m.id), 'Taken out of the calendar.'); openForm(null); }}>Cancel it</button></div></> })}><b>{m.time} {meetName(d, m)}</b><small>{a?.name}</small></button>; })}
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
              <div className="stk">
                <Card t="Tasks and promises" note={String(tasks.length)} right={<button className="ib" aria-label="Add a task" onClick={() => openForm(taskForm(d))}><I d="plus" /></button>}><div className="ls">{[...tasks].sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9')).map(row)}{!tasks.length && <p className="mut">Nothing open.</p>}</div>{done.length > 0 && <details><summary className="dim sm" style={{ cursor: 'pointer' }}>Done this week, {done.length}</summary><div className="ls">{done.map(row)}</div></details>}</Card>
                <Card t="Next steps this week" note={String(steps.length)}><div className="ls">{[...steps].sort((a, b) => (a.next_due ?? '').localeCompare(b.next_due ?? '')).map((x) => <Link key={x.id} to={'/desk/deals/' + x.id}><Rt r={home(d, x.building_key)?.rating} /><span className="t"><b>{x.name}</b><small>{x.next_step}</small></span><span className={'sm ' + (gap(d.today, x.next_due as string) > 0 ? 'dn' : 'mut')}>{lateBy(x.next_due as string, d.today) ?? when(x.next_due as string, d.today)}</span></Link>)}{!steps.length && <p className="mut">None.</p>}</div></Card>
              </div>
            </div>
          </>
        );
      }}
    </DeskPage>
  );
}

export function Replies() {
  const [q, setQ] = useSearchParams();
  const [show, setShow] = useState<'waiting' | 'done'>('waiting');
  return (
    <DeskPage title="Replies">
      {(d) => {
        const l = drafts(d);
        const past = d.replies.filter((r) => r.status !== 'waiting' || (r.later_until && gap(r.later_until, d.today) > 0));
        const x = l.find((r) => r.id === q.get('m')) ?? l[0];
        const b = d.buyers.find((k) => k.id === x?.buyer_id);
        return (
          <>
            <Head t="HQ" s="Replies: messages Today.ai drafted for each buyer and client. Each one goes only after a person approves it, from your own app."><button className="btn" onClick={() => openForm({ title: 'Tone and rules', wide: 480, show: <div className="ls"><div><span className="t"><b>Tone</b><small>Warm and short, in the agent’s own name.</small></span></div><div><span className="t"><b>Always</b><small>The source of a number. A person’s yes before it goes.</small></span></div><div><span className="t"><b>Never</b><small>A promise about prices, another buyer’s name, or a buyer’s limit to the owner’s side.</small></span></div></div> })}>Tone and rules</button></Head>
            <Tabs of="hq" d={d} />
            <div className="pills"><button aria-pressed={show === 'waiting'} onClick={() => setShow('waiting')}>Waiting <span className="dim">{l.length}</span></button><button aria-pressed={show === 'done'} onClick={() => setShow('done')}>Decided <span className="dim">{past.length}</span></button></div>
            {show === 'done' ? (
              <Card><div className="ls">{past.map((r) => <div key={r.id}><Face name={r.to_name} photo={d.buyers.find((k) => k.id === r.buyer_id)?.photo} s={32} /><span className="t"><b>{r.to_name}</b> · {r.title}<small className="cut">{r.text}</small></span><span className={'chip ' + (r.status === 'approved' ? 'g' : '')}>{r.status === 'approved' ? 'Approved' : r.status === 'skipped' ? 'Skipped' : 'Later, ' + short(r.later_until)}</span></div>)}{!past.length && <Nothing t="Nothing decided yet" />}</div></Card>
            ) : !x ? <Card><Nothing t="No messages wait">New drafts land here when a promise falls due, a date passes or a home fits.</Nothing></Card> : (
              <div className="gm l">
                <div className="stk" style={{ order: 1 }}>
                  <Card key={x.id} cls="post">
                    <div className="row"><Face name={x.to} photo={x.photo} s={44} /><span className="sp"><h2>{x.to}</h2><span className="mut sm">{x.title} · from {x.from?.name ?? 'you'} · {x.channel}</span></span>{b && <Link to={'/desk/buyers/' + b.id}>Open {first(b.name)}</Link>}</div>
                    <DraftCard d={d} x={x} inbox />
                    <div className="g2"><div><p className="dim sm" style={{ marginBottom: 6 }}>Facts in this message</p>{x.facts.map(([t, v, s]) => <div key={t} className="row" style={{ padding: '4px 0' }}><span className="mut sp">{t}</span><b>{v}</b><Tag>{s}</Tag></div>)}{!x.facts.length && <p className="mut">From your own records only.</p>}</div><div><p className="dim sm" style={{ marginBottom: 6 }}>Why this wording</p><p className="mut">{x.how}</p></div></div>
                  </Card>
                </div>
                <Card t="Waiting for approval" note={String(l.length)}>
                  <div className="col" style={{ gap: 8 }}>{l.map((r) => <button key={r.id} type="button" className="in row" style={r.id === x.id ? { borderColor: 'var(--lens-home)' } : undefined} onClick={() => setQ({ m: r.id }, { replace: true })}><Face name={r.to} photo={r.photo} s={36} /><span className="sp" style={{ minWidth: 0 }}><b>{r.to}</b><span className="cut" style={{ display: 'block' }}>{r.title}</span><span className={'sm ' + (r.urgent ? 'wn' : 'dim')}>{r.why}</span></span><Tag>{r.source}</Tag></button>)}</div>
                </Card>
              </div>
            )}
          </>
        );
      }}
    </DeskPage>
  );
}
