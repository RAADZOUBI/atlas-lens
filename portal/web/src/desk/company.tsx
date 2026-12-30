import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { aed2, CONTACTS, daysBetween, figures, kaed, SOURCES, STATUS, teamName, total, WAITS, type Company, type Figures, type Lead, type LeadStatus, type Match, type Rec } from '../../../shared/company';
import { api } from '../lib/api';
import { copyText, say } from '../lib/store';
import { Ai } from './today';
import { Bar, Card, Demo, DeskPage, Face, I, Nothing, openForm, Pic, Pills, Rt, Tag } from './ui';
import './company.css';

// The Desk's first page: the whole company. Yesterday is what came out, today is what runs, tomorrow is what is due.
// Every figure is counted from the company's records and opens them.

// --- the records, held once for the page and its windows ------------------------------------------------
let held: Company | null = null;
const ears = new Set<(c: Company) => void>();
async function load(): Promise<void> { held = await api<Company>('/company'); ears.forEach((f) => f(held as Company)); }
function useCompany(): { c: Company | null; f: Figures | null; problem: string | null } {
  const [c, set] = useState<Company | null>(held), [problem, setProblem] = useState<string | null>(null);
  useEffect(() => { ears.add(set); load().catch((e) => setProblem(e instanceof Error ? e.message : 'It did not load.')); return () => void ears.delete(set); }, []);
  return { c, f: c ? figures(c) : null, problem };
}
async function undo(id: number) { try { await api('/company/undo', { body: { id } }); await load(); say('Taken back.'); } catch (e) { say(e instanceof Error ? e.message : 'That was not taken back.'); } }
async function act(body: object): Promise<boolean> {
  try { const r = await api<{ id: number; what: string }>('/company/act', { body }); await load(); say(r.what + '.', { label: 'Undo', run: () => void undo(r.id) }); return true; }
  catch (e) { say(e instanceof Error ? e.message : 'That was not saved. Try again.'); return false; }
}

const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const wd = (d: string) => DAY[new Date(d.slice(0, 10) + 'T00:00:00Z').getUTCDay()], dm = (d: string) => `${Number(d.slice(8, 10))} ${MON[Number(d.slice(5, 7)) - 1].slice(0, 3)}`, sd = (d: string) => `${wd(d).slice(0, 3)} ${dm(d)}`;
const mon = (d: string) => MON[Number(d.slice(5, 7)) - 1];
const W = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const nw = (n: number) => W[n] ?? String(n), Nw = (n: number) => { const w = nw(n); return w[0].toUpperCase() + w.slice(1); };
const s = (n: number, one: string, many = one + 's') => (n === 1 ? one : many);
const ago = (f: Figures, d: string) => { const n = daysBetween(f.today, d); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`; };
const at = (f: Figures, d: string) => (d.slice(0, 10) === f.today ? d.slice(11) : `${sd(d)}, ${d.slice(11)}`);
const listOf = (l: string[]) => (l.length < 2 ? l[0] ?? '' : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);

// --- small parts ----------------------------------------------------------------------------------------
const Note = ({ children }: { children: ReactNode }) => <div className="co-note"><Ai s={24} /><p>{children}</p></div>;
const Key = ({ c, dash }: { c?: string; dash?: boolean }) => <i className="co-key" style={dash ? { border: '1.5px dashed rgba(255,255,255,.45)' } : { background: c }} />;
const More = ({ on, children = 'Open' }: { on: () => void; children?: ReactNode }) => <button className="lk" type="button" onClick={on}>{children}</button>;
const TeamFace = ({ f, id, z = 28 }: { f: Figures; id: string | null; z?: number }) => { const t = f.teams.find((x) => x.id === id); return <Face name={t?.lead.name ?? 'Company'} photo={t?.lead.photo} s={z} />; };
function Rec1({ h, children, act: a, on, done, id }: { h: string; children: ReactNode; act?: string; on?: () => void; done?: ReactNode; id: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <Card cls="co-rec co-12" id={id}>
      <Ai s={44} />
      <div className="sp"><span className="mut sm">Today.ai recommendation</span><h3>{h}</h3><p className="mut">{children}</p></div>
      {done ? <span className="co-ok"><I d="tick" s={15} /> {done}</span> : a && <button className="btn pri" type="button" disabled={busy} onClick={() => { setBusy(true); void Promise.resolve(on?.()).finally(() => setBusy(false)); }}>{a}</button>}
    </Card>
  );
}
// On a phone the row of choices scrolls sideways: the chosen one is brought into view.
function Win({ children }: { children: ReactNode }) {
  const at = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = setTimeout(() => { const b = at.current?.querySelector<HTMLElement>('.pills [aria-pressed=true]'), p = b?.parentElement; if (b && p) p.scrollLeft += b.getBoundingClientRect().left - p.getBoundingClientRect().left - 24; }, 60); return () => clearTimeout(t); }, []);
  return <div ref={at}>{children}</div>;
}
const win = (title: string, show: ReactNode, wide = 780) => openForm({ title, wide, show: <Win>{show}</Win> });
const Foot = ({ children }: { children: ReactNode }) => <p className="foot">{children}</p>;

// --- the windows: the records behind a figure --------------------------------------------------------------
function Leads({ start }: { start: { status?: LeadStatus; source?: string; team?: string } }) {
  const { f } = useCompany();
  const [st, setSt] = useState<LeadStatus | 'all'>(start.status ?? 'all'), [open, setOpen] = useState<string | null>(null), [n, setN] = useState(25);
  if (!f) return null;
  const base = f.leads.all.filter((x) => (!start.source || x.source === start.source) && (!start.team || x.team === start.team)), l = base.filter((x) => st === 'all' || x.status === st);
  const one = f.leads.all.find((x) => x.id === open);
  if (one) return <LeadOne f={f} x={one} back={() => setOpen(null)} />;
  return (
    <div className="col">
      <Pills v={st} on={(v) => { setSt(v); setN(25); }} of={[['all', 'All', base.length], ...STATUS.map((x) => [x.id, x.name, base.filter((q) => q.status === x.id).length] as [LeadStatus, string, number])]} />
      <div className="ls">{l.slice(0, n).map((x) => (
        <button key={x.id} type="button" className="co-row co-w" onClick={() => setOpen(x.id)}>
          <Face name={x.name} photo={x.photo} s={34} />
          <span className="t"><b>{x.name}</b><small>{x.brief.beds}, {listOf(x.brief.areas)}, up to {aed2(x.brief.max_aed)}</small></span>
          <span className="mut sm co-hide">{x.source}</span>
          <span className="sm r" style={{ minWidth: 104 }}>{x.given ? <b className="up">{teamName(x.given.team)}</b> : teamName(x.team)}<small className="dim">{x.came.slice(11)}</small></span>
          <span className={'chip co-s ' + x.status}>{STATUS.find((q) => q.id === x.status)?.name}</span>
        </button>
      ))}{!l.length && <Nothing t="No leads here" />}</div>
      {l.length > n && <button className="btn" type="button" onClick={() => setN(n + 50)}>Show {Math.min(50, l.length - n)} more</button>}
    </div>
  );
}
function LeadOne({ f, x, back }: { f: Figures; x: Rec<'lead'>; back: () => void }) {
  const [m, setM] = useState<Match | null | undefined>(undefined);
  useEffect(() => { let on = true; api<{ match: Match | null }>('/company/match/' + x.id).then((r) => on && setM(r.match), () => on && setM(null)); return () => { on = false; }; }, [x.id]);
  const who = f.teams.flatMap((t) => t.people).find((p) => p.id === (x.given?.by ?? x.by)), team = x.given?.team ?? x.team;
  return (
    <div className="col" style={{ gap: 16 }}>
      <button className="lk" type="button" style={{ alignSelf: 'flex-start' }} onClick={back}>‹ Back to the list</button>
      <div className="g2 co-lead">
        <div className="col" style={{ gap: 14 }}>
          <div className="row"><Face name={x.name} photo={x.photo} s={52} /><span><b style={{ fontSize: 18 }}>{x.name}</b><br /><span className="mut">{x.type}, budget {aed2(x.brief.max_aed)}</span></span><span className="sp" /><span className={'chip co-s ' + x.status}>{STATUS.find((q) => q.id === x.status)?.name}</span></div>
          <div className="kv">
            <span>Source</span><b>{x.source}</b><span>Received</span><b>{sd(x.came)}, {x.came.slice(11)}</b><span>Responsible</span><b>{who?.name}, {teamName(team)}</b>
            <span>First contact</span><b className={x.contacted ? '' : 'dn'}>{x.contacted ? `${sd(x.contacted)}, ${x.contacted.slice(11)}` : 'Not contacted'}</b>
            {x.minutes && <><span>Call</span><b>Completed, {x.minutes} min</b></>}{x.opened !== undefined && <><span>Proposal</span><b>{x.opened ? `Opened ${x.opened === 1 ? 'once' : x.opened === 2 ? 'twice' : x.opened + ' times'}` : 'Sent, not opened'}</b></>}{x.viewing && <><span>Viewing</span><b>{sd(x.viewing)}</b></>}
          </div>
          {['not_contacted', 'no_answer'].includes(x.status) && <div className="col"><span className="dim sm">Result of the call</span><div className="row wrap">{STATUS.filter((q) => !['not_contacted', x.status].includes(q.id) && q.id !== 'matched').map((q) => <button key={q.id} className="btn s" type="button" onClick={() => void act({ do: 'lead', id: x.id, status: q.id })}>{q.name}</button>)}</div></div>}
        </div>
        <div className="in col">
          <div className="row"><b className="sp">Holmes: best match</b><Tag>ENGINE</Tag></div>
          {m === undefined && <p className="mut">Reading 408 buildings…</p>}{m === null && <p className="mut">No building meets this brief today.</p>}
          {m && <><Pic at={m.picture} area={m.area} h={132} /><div className="row"><Rt r={m.rating} /><span><b>{m.name}</b><br /><span className="mut sm">{m.unit}, {m.area}{m.price ? `, ${aed2(m.price)}` : ''}</span></span></div><div className="co-asks">{m.asks.map(([t, ok]) => <span key={t} className={ok ? 'up' : ok === null ? 'dim' : 'dn'}>{ok ? '✓' : ok === null ? '–' : '✕'} {t}</span>)}</div><div className="row"><span className="mut sm sp">{m.met} of {m.of} criteria met</span><Link className="btn s" to={'/desk/building/' + m.key} onClick={() => openForm(null)}>Open the property</Link></div></>}
        </div>
      </div>
    </div>
  );
}
const DealRow = ({ x, f, right, children }: { x: Rec<'deal'>; f: Figures; right?: ReactNode; children?: ReactNode }) => <div className="co-row co-w"><TeamFace f={f} id={x.team} z={34} /><span className="t"><b>{x.client}</b><small>{x.name}, {x.unit}</small><small className="dim">{teamName(x.team)}{children ? <> · {children}</> : null}</small></span><b className="num">{aed2(x.price)}</b>{right}</div>;
function DealsWin({ start }: { start: 'closed' | 'moved' | 'lost' }) {
  const { f } = useCompany(), [v, setV] = useState(start);
  if (!f) return null;
  const l = { closed: f.deals.closed, moved: f.deals.moved, lost: f.deals.lost }[v], STEP: Record<string, string> = { viewing: 'Viewing', offer: 'Offer', contract: 'Contract' };
  return <div className="col"><Pills v={v} on={setV} of={[['closed', 'Closed', f.deals.closed.length], ['moved', 'Progressed', f.deals.moved.length], ['lost', 'Lost', f.deals.lost.length]]} /><p className="mut">{sd(f.yes)}, {kaed(total(l))} in total.</p><div className="ls">{l.map((x) => <DealRow key={x.id} x={x} f={f} right={<span className="sm mut r" style={{ width: 120 }}>{v === 'lost' ? x.why : v === 'moved' ? 'to ' + STEP[x.stage].toLowerCase() : x.source}</span>}>{v === 'closed' && x.age ? `lead received ${x.age} days before` : null}</DealRow>)}</div></div>;
}
function Contracts({ start }: { start: 'all' | 'buyer' | 'developer' | 'document' }) {
  const { f } = useCompany(), [v, setV] = useState(start);
  if (!f) return null;
  const l = f.contracts.waiting.filter((x) => v === 'all' || x.waits === v).sort((a, b) => (a.signs ?? '').localeCompare(b.signs ?? ''));
  return (
    <div className="col">
      <Pills v={v} on={setV} of={[['all', 'All', f.contracts.waiting.length], ...f.contracts.by.map((w) => [w.id, w.name, w.list.length] as ['buyer', string, number])]} />
      <p className="mut">{kaed(total(l))} in contracts, {kaed(total(l) * f.s.fee)} in commission at {f.s.fee * 100}%.</p>
      <div className="ls">{l.map((x) => <DealRow key={x.id} x={x} f={f} right={x.waits === 'document' ? <button className="btn s" type="button" onClick={() => void act({ do: 'document_in', id: x.id })}>Mark as received</button> : <button className="btn s" type="button" onClick={() => void act({ do: 'signed', id: x.id })}>Mark as signed</button>}>{x.waits === 'document' ? <b className="dn">{x.doc} missing{x.asked ? ', requested' : ''}</b> : `${WAITS.find((w) => w.id === x.waits)?.name}, signing ${x.signs === f.today ? 'today' + (x.at ? ' at ' + x.at : '') : sd(x.signs as string)}`}</DealRow>)}{!l.length && <Nothing t="Nothing pending here" />}</div>
    </div>
  );
}
function Messages({ start }: { start: { who?: string; show: 'old' | 'pending' | 'all' } }) {
  const { f } = useCompany(), [v, setV] = useState(start.show), [open, setOpen] = useState<string | null>(start.show === 'old' ? '' : null);
  if (!f) return null;
  const base = f.messages.all.filter((x) => !start.who || x.who === start.who), old = new Set(f.messages.old.map((x) => x.id));
  const l = (v === 'old' ? f.messages.old.filter((x) => base.includes(x)) : v === 'pending' ? base.filter((x) => !x.answered) : base).slice().sort((a, b) => (v === 'old' ? 0 : b.got.localeCompare(a.got)));
  const now = open === '' ? l[0]?.id : open;
  return (
    <div className="col">
      <Pills v={v} on={(x) => { setV(x); setOpen(null); }} of={[['old', 'More than 24 hours', base.filter((x) => old.has(x.id)).length], ['pending', 'Pending', base.filter((x) => !x.answered).length], ['all', 'All', base.length]]} />
      <div className="ls">{l.slice(0, 60).map((x) => (
        <div key={x.id} className="co-msg">
          <button type="button" className="co-row" aria-expanded={now === x.id} onClick={() => setOpen(now === x.id ? null : x.id)}><Face name={x.from} s={34} /><span className="t"><b>{x.from}</b><small>{x.subject}</small></span><span className="mut sm co-hide">{CONTACTS.find((q) => q.id === x.who)?.name}</span><span className="mut sm">{x.channel}</span><span className={'sm r ' + (old.has(x.id) ? 'dn' : 'mut')} style={{ width: 96 }}>{at(f, x.got)}</span></button>
          {now === x.id && <div className="in col">{x.text ? <p>“{x.text}”</p> : <p className="mut">{x.subject}. The full text shows once {x.channel} is connected in Integrations.</p>}{x.draft && <><span className="dim sm">Reply drafted</span><div className="bub">{x.draft}</div></>}<div className="row wrap">{x.draft && <button className="btn s" type="button" onClick={async () => say((await copyText(x.draft as string)) ? 'Copied. Send it from your own ' + x.channel + '.' : 'The browser did not let me copy.')}>Copy the reply</button>}{!x.answered ? <button className="btn s pri" type="button" onClick={() => void act({ do: 'answered', id: x.id })}>Mark as answered</button> : <span className="up sm">Answered {at(f, x.answered)}</span>}</div></div>}
        </div>
      ))}{!l.length && <Nothing t="No messages here" />}</div>
      {l.length > 60 && <Foot>The latest 60 of {l.length}.</Foot>}
    </div>
  );
}
function Money({ start }: { start: 'recv' | 'pay' | 'month_in' | 'month_out' }) {
  const { c, f } = useCompany(), [v, setV] = useState(start), [open, setOpen] = useState<string | null>(null);
  if (!f || !c) return null;
  const mo = f.today.slice(0, 7), l = (v === 'recv' ? f.cash.recv : v === 'pay' ? f.cash.payToday : v === 'month_in' ? c.cash.filter((x) => x.dir === 'in' && ((x.paid ?? x.due).slice(0, 7) === mo || (!x.paid && x.due < f.today))) : c.cash.filter((x) => x.dir === 'out' && (x.paid ?? x.due).slice(0, 7) === mo)).slice().sort((a, b) => a.due.localeCompare(b.due));
  return (
    <div className="col">
      <Pills v={v} on={setV} of={[['recv', 'Receivables'], ['pay', 'Payables today'], ['month_in', `${mon(f.today)}, cash in`], ['month_out', `${mon(f.today)}, cash out`]]} />
      <p className="mut">{kaed(total(l))} in total.</p>
      <div className="ls">{l.map((x) => { const n = daysBetween(f.today, x.due), need = x.needs ? c.request.find((q) => q.id === x.needs) : null; return (
        <div key={x.id} className="co-msg"><div className="co-row co-w co-m"><Face name={x.dir === 'in' ? x.party : x.what} s={34} /><span className="t"><b>{x.dir === 'in' ? x.party : x.what}</b><small>{x.dir === 'in' ? x.what : x.party}{x.risk ? <span className="wn"> · {x.risk}</span> : ''}{need && need.status !== 'approved' && !x.paid ? <span className="wn"> · needs your approval</span> : ''}{x.reminded ? ' · reminder noted' : ''}</small></span><b className="num">{kaed(x.amount)}</b><span className={'sm r ' + (x.paid ? 'up' : n > 0 ? 'dn' : 'mut')} style={{ width: 104 }}>{x.paid ? (x.dir === 'in' ? 'Received' : 'Paid') : n > 0 ? `${n} days overdue` : n === 0 ? 'Due today' : sd(x.due)}</span>{!x.paid && x.draft && <button className="btn s" type="button" onClick={() => setOpen(open === x.id ? null : x.id)}>Reminder</button>}{!x.paid && n >= 0 && <button className="btn s" type="button" onClick={() => void act({ do: 'paid', id: x.id })}>{x.dir === 'in' ? 'Mark as received' : 'Mark as paid'}</button>}</div>
          {open === x.id && x.draft && <div className="in col"><div className="bub">{x.draft}</div><div className="row"><button className="btn s pri" type="button" onClick={async () => { const ok = await copyText(x.draft as string); await act({ do: 'reminded', id: x.id }); if (ok) say('Copied. Send it from your own email.'); }}>Copy the reminder</button></div></div>}</div>
      ); })}{!l.length && <Nothing t="Nothing open here" />}</div>
    </div>
  );
}
function People({ start }: { start: string }) {
  const { c, f } = useCompany(), [v, setV] = useState(start);
  if (!f || !c) return null;
  const WORD = { client: 'With clients', launch: 'Launch team', office: 'In the office', leave: 'On leave' } as const, l = c.staff.filter((x) => v === 'all' || x.now === v || x.team === v);
  return <div className="col"><Pills v={v} on={setV} of={[['all', 'All', f.people.all], ['client', WORD.client, f.people.client], ['launch', WORD.launch, f.people.launch], ['office', WORD.office, f.people.office], ['leave', WORD.leave, f.people.leave]]} /><div className="ls">{l.map((x) => <div key={x.id} className="co-row"><Face name={x.name} photo={x.photo} s={34} /><span className="t"><b>{x.name}</b><small>{x.title}, {teamName(x.team)}</small></span>{x.leave && <span className="mut sm">{dm(x.leave[0])} to {dm(x.leave[1])}</span>}<span className={'chip co-n ' + x.now}>{WORD[x.now]}</span></div>)}</div></div>;
}
function Offers() {
  const { f } = useCompany();
  if (!f) return null;
  const q = f.target.quiet, live = f.target.active.length;
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="kv co-kv"><span>Signing date confirmed, or signed this month</span><b>{f.target.dated.length}</b><span>{live} active offers, {f.s.rate_offer * 100}% close</span><b>{Math.round(live * f.s.rate_offer * 10) / 10}</b><span>{f.target.viewings.length} viewings, {f.s.rate_viewing * 100}% close</span><b>{Math.round(f.target.viewings.length * f.s.rate_viewing * 10) / 10}</b><span>Forecast for {mon(f.today)}</span><b>{f.target.forecast} of {f.target.month}</b></div>
      <Foot>The two rates are your own, from November. The forecast counts your deals only, not market prices.</Foot>
      <h3>Offers without a reply for seven days or more, {q.length}</h3>
      <div className="ls">{q.map((x) => <DealRow key={x.id} x={x} f={f} right={<button className="btn s" type="button" onClick={() => void act({ do: 'replied', id: x.id })}>Mark as replied</button>}>{daysBetween(f.today, x.last as string)} days without a reply{x.asked ? ', follow-up assigned' : ''}</DealRow>)}{!q.length && <Nothing t="Every offer has a reply" />}</div>
    </div>
  );
}
const Dates = ({ f }: { f: Figures }) => <div className="ls">{f.contracts.signDay('2026-12-04').map((x) => <DealRow key={x.id} x={x} f={f}>{WAITS.find((w) => w.id === x.waits)?.name}</DealRow>)}</div>;
const Areas = ({ f, c }: { f: Figures; c: Company }) => <div className="col"><div className="tw"><table><thead><tr><th>Area</th><th className="r">{sd(f.yes)}</th><th className="r">Week before</th></tr></thead><tbody>{c.market.top.map((x) => <tr key={x.area}><td><b>{x.area}</b></td><td className={'r num ' + (x.now > x.before * 1.3 ? 'up' : '')}>{x.now}</td><td className="r num mut">{x.before}</td></tr>)}</tbody></table></div><Foot>The twelve busiest areas of the day, in DLD’s names, except JVC and Business Bay. Apartment sales only, without mortgages and gifts. DLD file of {dm(c.market.exported)}.</Foot></div>;

// --- the page ----------------------------------------------------------------------------------------------
const Tile = ({ t, v, n, tone, on }: { t: string; v: string; n: string; tone: 'up' | 'dn' | 'mut'; on: () => void }) => <button type="button" className="co-tile" onClick={on}><small>{t}</small><b>{v}</b><span className={tone}>{n}</span></button>;
const TONE: Record<string, string> = { g: '#4ade80', v1: '#d9ccff', v2: '#b49cff', v3: '#8f6bff', d: '#6b6f8c', r: '#fb7185' };

function Flow({ f }: { f: Figures }) {
  const H = 372, N = f.leads.all.length || 1, k = 270 / N, x0 = 176, x1 = 430, g0 = 30, g1 = 16;
  let y = (H - N * k - g0 * (f.leads.flow.length - 1)) / 2;
  const L = f.leads.flow.map((r) => { const o = { y, h: r.n * k, c: 0 }; y += o.h + g0; return o; });
  y = (H - N * k - g1 * 5) / 2;
  const R = STATUS.map((_, i) => { const h = f.leads.flow.reduce((n, r) => n + r.by[i], 0) * k, o = { y, h, c: 0 }; y += h + g1; return o; });
  const paths = f.leads.flow.flatMap((r, a) => r.by.map((v, b) => { if (!v) return null; const w = v * k, ya = L[a].y + L[a].c + w / 2, yb = R[b].y + R[b].c + w / 2, m = (x0 + x1) / 2; L[a].c += w; R[b].c += w; return <path key={a + '-' + b} d={`M${x0 + 8} ${ya}C${m} ${ya} ${m} ${yb} ${x1} ${yb}`} fill="none" stroke={TONE[STATUS[b].tone]} strokeWidth={w} opacity={b === 4 ? 0.34 : b === 5 ? 0.55 : 0.44} />; }));
  const press = (on: () => void) => ({ role: 'button', tabIndex: 0, onClick: on, onKeyDown: (e: { key: string; preventDefault: () => void }) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on(); } } });
  return (
    <svg className="co-flow" viewBox={`0 0 640 ${H}`} aria-label={`${N} leads by source and status`}>
      {paths}
      {f.leads.flow.map((r, i) => <g key={r.source} {...press(() => win(`${r.source}, ${sd(f.yes)}`, <Leads start={{ source: r.source }} />))} aria-label={`${r.source}, ${r.n} leads`}><rect x={0} y={L[i].y - 4} width={x0} height={Math.max(L[i].h + 8, 32)} fill="transparent" /><rect x={x0} y={L[i].y} width="8" height={L[i].h} rx="4" fill="#cbb9ff" /><text x={x0 - 50} y={L[i].y + L[i].h / 2 + 6} textAnchor="end" className="l">{r.source}</text><text x={x0 - 14} y={L[i].y + L[i].h / 2 + 7} textAnchor="end" className="n">{r.n}</text></g>)}
      {STATUS.map((x, i) => { const n = f.leads.at(x.id).length; return <g key={x.id} className={'t-' + x.tone} {...press(() => win(`New leads, ${sd(f.yes)}`, <Leads start={{ status: x.id }} />))} aria-label={`${x.name}, ${n} leads`}><rect x={x1} y={R[i].y - 6} width={210} height={Math.max(R[i].h + 12, 30)} fill="transparent" /><rect x={x1} y={R[i].y} width="8" height={R[i].h} rx="4" fill={TONE[x.tone]} /><text x={x1 + 22} y={R[i].y + R[i].h / 2 + 7} className="n">{n}</text><text x={x1 + 54} y={R[i].y + R[i].h / 2 + 6} className="l">{x.name}</text></g>; })}
    </svg>
  );
}

function Performance({ f, c }: { f: Figures; c: Company }) {
  const open = f.leads.open, given = open.filter((x) => x.given), left = open.filter((x) => !x.given), b = f.best, mx = Math.max(...f.market.mondays.map((x) => x.sales)), strong = f.deals.closed.length >= f.s.day_target * 1.5;
  return (
    <section className="co-sec" id="performance" aria-label="Yesterday: performance">
      <h2 className="co-h">Yesterday <span>Performance, {sd(f.yes)}</span></h2>
      <div className="co-g">
        {open.length > 0 ? (
          <Rec1 id="r-leads" h={strong ? 'Strong sales, slow follow-up.' : 'Follow-up is slow.'} act={`Reassign ${left.length} ${s(left.length, 'lead')} to ${b.name}`} on={() => act({ do: 'reassign', to: b.id })} done={!left.length && <>With {listOf([...new Set(given.map((x) => teamName(x.given?.team)))])} <More on={() => win(`New leads, ${sd(f.yes)}`, <Leads start={{ status: 'not_contacted' }} />)}>Open the list</More></>}>
            {f.deals.closed.length} deals closed, but {open.length} {s(open.length, 'lead was', 'leads were')} not contacted. {b.name} contacted {b.contacted === b.leads ? `all of its ${b.leads} leads` : `${b.contacted} of its ${b.leads} leads`} and has {nw(b.office)} {s(b.office, 'agent')} in the office.
          </Rec1>
        ) : <Rec1 id="r-leads" h="Every lead is contacted.">{f.leads.all.length} leads came in yesterday. Each one has a result.</Rec1>}
        <Card cls="co-7" t="New leads by source and status" demo right={<span className={'chip ' + (f.leads.change >= 0 ? 'g' : 'b')}>{f.leads.change > 0 ? '+' : ''}{f.leads.change}% vs previous Monday</span>}>
          <Flow f={f} />
          <div className="co-flat">{STATUS.map((x) => { const n = f.leads.at(x.id).length; return <button key={x.id} type="button" className="row" onClick={() => win(`New leads, ${sd(f.yes)}`, <Leads start={{ status: x.id }} />)}><Key c={TONE[x.tone]} /><span className="sp" style={{ textAlign: 'left' }}>{x.name}</span><b>{n}</b></button>; })}</div>
          <Note>{open.length ? `${f.leads.worst.by[5]} of the ${open.length} leads not contacted came from ${f.leads.worst.source}.` : 'No lead is waiting for a first call.'}</Note>
        </Card>
        <Card cls="co-5" t="Dubai apartment sales" tag={c.market.source} right={<More on={() => win(`Apartment sales by area, ${sd(f.yes)}`, <Areas f={f} c={c} />, 560)}>Areas</More>}>
          <div className="row"><span className="co-big">{f.market.now?.sales}</span><span className="mut"><b className="up">{(f.market.change ?? 0) > 0 ? '+' : ''}{f.market.change}%</b> vs previous Monday<br />{kaed((f.market.now?.value_aed_m ?? 0) * 1e6).replace(/ [\d.]+M$/, ` ${f.market.now?.value_aed_m}M`)}, {f.market.offPlan}% off-plan</span></div>
          <div className="co-bars">{f.market.mondays.map((x, i, l) => <div key={x.day} className={i === l.length - 1 ? 'on' : ''}><b>{x.sales}</b><i style={{ height: Math.round((x.sales / mx) * 92) }} /><small>{dm(x.day)}</small></div>)}</div>
          <div className="tw co-t"><table><thead><tr><th>Core areas</th><th className="r">{dm(f.yes)}</th><th className="r">{dm(f.market.mondays[f.market.mondays.length - 2].day)}</th></tr></thead><tbody>{f.market.core.map((x) => <tr key={x.area}><td><b>{x.area}</b></td><td className={'r num ' + (x.now > x.before * 1.3 ? 'up' : '')}><b>{x.now}</b></td><td className="r num mut">{x.before}</td></tr>)}</tbody></table></div>
          {f.market.best && <Note>{f.market.best.area}: strongest Monday of {mon(f.yes)}.</Note>}
        </Card>
        <Card cls="co-7" t="Team performance" demo>
          <div className="tw co-t"><table><thead><tr><th>Yesterday</th><th>Leads contacted</th><th>Deals closed</th><th>{mon(f.yes)}<span className="co-mb">, target {f.teams[0].target} deals</span></th></tr></thead><tbody>{f.teams.map((t) => <tr key={t.id} className="co-go" onClick={() => win(`${t.name}, leads of ${sd(f.yes)}`, <Leads start={{ team: t.id }} />)}><td><span className="row"><Face name={t.lead.name} photo={t.lead.photo} s={32} /><button type="button" className="co-n0"><b>{t.name}</b></button></span></td><td><b className={t.contacted === t.leads ? 'up' : t.leads - t.contacted > 3 ? 'dn' : ''}>{t.contacted} of {t.leads}</b></td><td><span className="co-dots">{Array.from({ length: t.closed }, (_, i) => <i key={i} />)}{!t.closed && <b className="dn">0</b>}</span></td><td><span className="row"><span className="sp co-mb"><Bar v={t.month} of={t.target} c={t.month >= t.target ? 'g' : t.month < t.target * 0.6 ? 'r' : 'y'} /></span><b className="num r" style={{ minWidth: 22 }}>{t.month}</b><span className="mut co-only">of {t.target}</span></span></td></tr>)}</tbody></table></div>
          {(() => { const w = [...f.teams].sort((a, z) => a.contacted / a.leads - z.contacted / z.leads)[0]; return <Note>{w.name}: {w.contacted} of {w.leads} leads contacted, {w.month} of {w.target} deals in {mon(f.yes)}.</Note>; })()}
        </Card>
        <Card cls="co-5" t="Deals" demo>
          <div className="co-3">{([['closed', 'Closed', f.deals.closed.length, kaed(total(f.deals.closed)), 'co-up'], ['moved', 'Progressed', f.deals.moved.length, `${f.deals.toContract.length} to contract stage`, ''], ['lost', 'Lost', f.deals.lost.length, listOf(Object.entries(f.deals.lost.reduce<Record<string, number>>((o, x) => ({ ...o, [x.why ?? '']: (o[x.why ?? ''] ?? 0) + 1 }), {})).map(([w, n]) => `${n} on ${w.toLowerCase()}`)), 'co-dn']] as const).map(([id, t, n, x, tone]) => <button key={id} type="button" className={'co-box ' + tone} onClick={() => win('Deals of yesterday', <DealsWin start={id} />)}><b>{n}</b><span className="t">{t}</span><small>{x}</small></button>)}</div>
          <span className="dim sm">Closed deals by source</span>
          <div className="col" style={{ gap: 8, flex: 1 }}>{f.deals.bySource.map((x) => <div key={x.source} className="row"><span style={{ width: 118 }}>{x.source}</span><span className="sp"><Bar v={x.n} of={f.deals.closed.length} /></span><b className="num r" style={{ width: 20 }}>{x.n}</b></div>)}</div>
          <div className="kv in"><span>Average deal</span><b className="r">{f.deals.closed.length ? kaed(total(f.deals.closed) / f.deals.closed.length) : '—'}</b><span>Average time from lead to closing</span><b className="r">{f.deals.age ? `${f.deals.age} days` : '—'}</b></div>
          {(() => { const x = f.deals.bySource[0], l = f.leads.flow.find((q) => q.source === x?.source); return x && l ? <Note>{x.source}: {Math.round((l.n / f.leads.all.length) * 100)}% of leads, {Math.round((x.n / f.deals.closed.length) * 100)}% of closed deals.</Note> : null; })()}
        </Card>
      </div>
    </section>
  );
}

function Operations({ f, c }: { f: Figures; c: Company }) {
  const docs = f.contracts.docs, need = docs.filter((x) => !x.asked), l = c.launch[0], kinds = (['Viewing', 'Client meeting', 'Internal'] as const).map((w) => [w === 'Viewing' ? 'Viewings' : w === 'Client meeting' ? 'Client meetings' : 'Internal', f.meetings.filter((m) => m.what === w).length] as const), next = f.meetings.find((m) => m.time > f.s.now);
  const nextDay = f.contracts.waiting.filter((x) => (x.signs ?? '') > f.today).map((x) => x.signs as string).sort()[0], bySign = f.contracts.signDay(f.today).slice().sort((a, b) => (a.at ?? '').localeCompare(b.at ?? ''));
  const soon: [string, Rec<'deal'>[]][] = [...bySign.map((x) => [`Today ${x.at ?? ''}, ${teamName(x.team)}`, [x]] as [string, Rec<'deal'>[]]), ...(nextDay ? [[`${sd(nextDay)}, ${f.contracts.signDay(nextDay).length} ${s(f.contracts.signDay(nextDay).length, 'contract')}`, f.contracts.signDay(nextDay)] as [string, Rec<'deal'>[]]] : [])];
  const today = [...f.deals.closedToday.map((x) => ({ t: 'Closed', a: (x.closed as string).slice(11), b: teamName(x.team), c: 'g' })), ...f.contracts.signDay(f.today).filter((x) => x.at).sort((a, b) => (a.at as string).localeCompare(b.at as string)).map((x) => ({ t: 'Signing', a: x.at as string, b: teamName(x.team), c: 'v' }))], hol = c.date.find((x) => /holiday/i.test(x.title) && daysBetween(x.on, f.today) === 1);
  // What a pending approval holds up: a signing of today comes before a payment of today.
  const sign = f.requests.find((x) => /signing today/.test(x.detail)), pay = f.cash.payToday.find((x) => f.requests.some((q) => q.id === x.needs));
  const first = sign ? `Priority: the ${sign.title.toLowerCase()}. ${teamName(sign.team)} signs at ${/\d\d:\d\d/.exec(sign.detail)?.[0]}.` : pay ? `Priority: ${pay.what.toLowerCase()}, due today.` : null;
  const late = f.cash.late, NOW: [string, string][] = [['client', '#b9a4ff'], ['launch', '#3fc7ba'], ['office', '#4b3f80']], lt = f.teams.find((t) => t.id === l.team), free = [...f.teams].sort((a, b) => b.office - a.office || a.contacted / a.leads - b.contacted / b.leads)[0];
  return (
    <section className="co-sec" id="operations" aria-label="Today: operations">
      <h2 className="co-h">Today <span>Operations, {sd(f.today)}</span></h2>
      <div className="co-g">
        {docs.length > 0 ? (
          <Rec1 id="r-docs" h={`${kaed(f.contracts.hold)} in commission is on hold.`} act="Request the documents" on={() => act({ do: 'documents' })} done={!need.length && <>Assigned to {listOf([...new Set(docs.map((x) => teamName(x.team)))])} <More on={() => win('Missing documents', <Contracts start="document" />)}>Open the list</More></>}>
            {docs.length === 1 ? 'One contract is ready and misses one document.' : `${Nw(docs.length)} contracts are ready, each missing one document.`} {docs.length === 1 ? 'It' : docs.length === 2 ? 'Both' : `All ${nw(docs.length)}`} can still be sent today{hol ? ', before the public holiday' : ''}. Nothing is sent to a buyer by itself.
          </Rec1>
        ) : <Rec1 id="r-docs" h="No contract is missing a document.">{f.contracts.waiting.length} contracts are pending signature.</Rec1>}
        <Card cls="co-5" t={`Daily target: ${f.target.day} deals`} demo><div className="co-slots">{Array.from({ length: Math.max(f.target.day, today.length) }, (_, i) => today[i]).map((x, i) => <div key={i} className={'co-slot ' + (x?.c ?? '')}><b>{x?.t ?? 'Open'}</b><small>{x ? <>{x.a}<br />{x.b}</> : <>Offers<br />pending</>}</small></div>)}</div></Card>
        <Card cls="co-3c" t="Meetings" demo><button type="button" className="co-n0 row" onClick={() => win(`Meetings today, ${f.meetings.length}`, <div className="ls">{f.meetings.map((m) => <div key={m.id} className="co-row"><b className="num" style={{ width: 48, opacity: m.time < f.s.now ? 0.5 : 1 }}>{m.time}</b><span className="t"><b>{m.title}</b><small>{m.what}{m.who ? ', ' + m.who : ''}</small></span><span className="mut sm">{teamName(m.team)}</span></div>)}</div>, 620)}><span className="co-big">{f.meetings.length}</span><span className="mut sm" style={{ textAlign: 'left' }}>{next ? <>next at {next.time}<br />{next.title}</> : 'all done'}</span></button><div className="col" style={{ gap: 5 }}>{kinds.map(([t, n]) => <div key={t} className="row"><span className="mut sp">{t}</span><b>{n}</b></div>)}</div></Card>
        <Card cls="co-4" t="Project launch" demo right={<span className="chip v">{l.time}</span>}><div><b style={{ fontSize: 19 }}>{l.name}</b><br /><span className="mut">{l.units} units, from {kaed(l.from)}</span></div><div className="row"><span className="sp"><Bar v={l.confirmed} of={l.matching} /></span><b>{l.confirmed} of {l.matching}</b></div><span className="mut sm">matching buyers confirmed. {teamName(l.team)} runs the launch.</span></Card>
        <Card cls="co-7" t={`Team status, ${f.s.now}`} demo right={<More on={() => win('Team status', <People start="all" />)}>All people</More>}>
          <div className="col co-people">{[...f.teams.map((t) => ({ id: t.id, name: t.name, people: t.people, on: t.on })), { id: 'office', name: 'Office', people: c.staff.filter((x) => x.team === 'office'), on: c.staff.filter((x) => x.team === 'office' && x.now !== 'leave').length }].map((t) => <div key={t.id} className="row"><span className="co-tn">{t.name}</span><span className="co-pp">{t.people.map((p) => p.photo ? <img key={p.id} className={p.now} src={'/' + p.photo} alt={p.name} title={p.name} /> : <i key={p.id} className={p.now} title={p.name}>{p.name.split(' ').map((w) => w[0]).join('')}</i>)}</span><span className="sp" /><b className={'num co-nw ' + (t.people.length - t.on > 1 && t.id !== 'office' ? 'dn' : '')}>{t.on} of {t.people.length}</b></div>)}</div>
          <div className="row wrap sm co-keys">{NOW.map(([id, k]) => <button key={id} type="button" className="co-n0" onClick={() => win('Team status', <People start={id} />)}><Key c={k} /><b>{f.people[id as 'client']}</b> <span className="mut">{{ client: 'with clients', launch: 'launch team', office: 'in the office' }[id]}</span></button>)}<button type="button" className="co-n0" onClick={() => win('Team status', <People start="leave" />)}><Key dash /><b>{f.people.leave}</b> <span className="mut">on leave</span></button></div>
          {lt && lt.on < lt.people.length && <Note>Launch team is {nw(lt.people.length - lt.on)} short. {free.name} has {nw(free.office)} available.</Note>}
        </Card>
        <div className="co-5 col" style={{ gap: 14 }}><Card cls="sp" t="Pending approvals" note={String(f.requests.length)} demo><div className="ls">{f.requests.map((x) => <div key={x.id}><span className="t"><b>{x.title}{x.amount ? `, ${kaed(x.amount)}` : ''}</b><small>{x.detail}</small></span><button className="btn s" type="button" onClick={() => void act({ do: 'decline', id: x.id })}>Decline</button><button className="btn s pri" type="button" onClick={() => void act({ do: 'approve', id: x.id })}>Approve</button></div>)}{!f.requests.length && <Nothing t="No approval is pending" />}</div>{first && <Note>{first}</Note>}</Card>
        {f.birthday.length > 0 && <Card>{f.birthday.map((x) => <div key={x.id} className="row"><Face name={x.name} photo={x.photo} s={38} /><span className="sp"><b>{x.name}</b><br /><span className="mut sm">{x.title}, {teamName(x.team)}</span></span><span className="chip v">Birthday today</span></div>)}</Card>}</div>
        <Card cls="co-6" t="Communications" note="WhatsApp and email, since Sunday" demo>
          <div className="tw co-t"><table><thead><tr><th>Contact</th><th className="r">Received</th><th className="r">Pending</th></tr></thead><tbody>{f.messages.by.map((k) => <tr key={k.id} className="co-go" onClick={() => win(`Communications: ${k.name}`, <Messages start={{ who: k.id, show: 'pending' }} />)}><td><button type="button" className="co-n0"><b>{k.name}</b></button></td><td className="r num mut">{k.list.length}</td><td className="r num"><b>{k.pending.length}</b></td></tr>)}</tbody></table></div>
          {f.messages.old.length > 0 && <button type="button" className="co-box co-dn wide" onClick={() => win('Pending for more than 24 hours', <Messages start={{ show: 'old' }} />)}><span className="t">{f.messages.old.length} pending for more than 24 hours</span>{f.messages.old.map((x) => <small key={x.id}>{x.subject}, {x.from}, {ago(f, x.got)}</small>)}</button>}
          <Note>{f.messages.old[0]?.first ? 'Priority: the handover complaint. A reply is drafted.' : f.messages.pending.length ? `${f.messages.pending.length} messages are pending a reply.` : 'Every message has a reply.'}</Note>
        </Card>
        <Card cls="co-6" t="Contracts pending signature" note={kaed(total(f.contracts.waiting))} demo>
          <div className="co-3">{f.contracts.by.map((w) => <button key={w.id} type="button" className={'co-box ' + (w.id === 'document' && w.list.length ? 'co-dn' : '')} onClick={() => win('Contracts pending signature', <Contracts start={w.id} />)}><b>{w.list.length}</b><span className="t">{w.name}</span><small>{kaed(total(w.list))}</small></button>)}</div>
          {docs.length > 0 && <div className="in"><b className="sm">Missing documents</b>{docs.map((x) => <div key={x.id} className="row sm" style={{ paddingTop: 5 }}><span className="mut sp">{x.doc}, {teamName(x.team)}</span><span className={x.asked ? 'up' : 'dim'}>{x.asked ? 'Requested' : x.client}</span></div>)}</div>}
          {soon.length > 0 && <div className="in"><b className="sm">Next signings</b>{soon.map(([t, l]) => <div key={t} className="row sm" style={{ paddingTop: 5 }}><span className="mut sp">{t}</span><span>{l.length === 1 ? aed2(total(l)) : kaed(total(l))}</span></div>)}</div>}
          <Note>{docs.length ? `${kaed(f.contracts.hold)} in commission is on hold until ${docs.length === 1 ? 'it arrives' : 'they arrive'}.` : `${kaed(total(f.contracts.waiting) * f.s.fee)} in commission follows these signatures.`}</Note>
        </Card>
        <Card cls="co-12" t="Cash flow today" demo>
          <div className="co-cash">
            <button type="button" className="co-box" onClick={() => win('Cash flow', <Money start="recv" />)}><small>Receivables</small><b>{kaed(total(f.cash.recv))}</b><span className="co-line"><i>Due today</i><b className="up">{kaed(total(f.cash.due))}</b></span><span className="co-line"><i>Overdue{late[0] ? `, ${daysBetween(f.today, late[0].due)} days` : ''}</i><b className={late.length ? 'dn' : ''}>{kaed(total(late))}</b></span><span className="co-line"><i>Due {wd(f.cash.friday)}</i><b>{kaed(total(f.cash.soon))}</b></span></button>
            <button type="button" className="co-box" onClick={() => win('Cash flow', <Money start="pay" />)}><small>Payables today</small><b>{kaed(total(f.cash.payToday))}</b>{f.cash.payToday.map((x) => <span key={x.id} className="co-line"><i>{x.what}</i><b>{kaed(x.amount)}</b></span>)}</button>
          </div>
          <Note>{late.length ? <>The overdue {kaed(total(late))} is with {late.length === 1 ? 'one developer' : `${nw(late.length)} developers`}. A reminder is drafted. <More on={() => win('Cash flow', <Money start="recv" />)}>Open it</More></> : 'Nothing is overdue.'}</Note>
        </Card>
      </div>
    </section>
  );
}

function Outlook({ f, c }: { f: Figures; c: Company }) {
  const t = f.target, q = t.quiet.filter((x) => !x.asked), IN: [string, number, string][] = [...(f.cash.paidIn.length ? [['Received', total(f.cash.paidIn), '#4ade80'] as [string, number, string]] : []), ['Receivables today', total(f.cash.recv), '#8f6bff'], ['Due later in ' + mon(f.today), total(f.cash.later), '#b9a4ff'], ['At risk of delay', total(f.cash.risk), '#fb7185']], OUT = f.cash.outBy.map((x, i) => [x.what, x.sum, ['#5b4a9c', '#74689f', '#8b83a8', '#a39dba'][i]] as [string, number, string]);
  const two = (n: number) => (n / 1e6).toFixed(2) + 'M', big = Math.max(f.cash.cashIn, f.cash.cashOut), row = (name: string, sum: number, l: [string, number, string][], on: () => void) => <button type="button" className="co-n0 co-flowrow" onClick={on}><span className="row"><span className="mut sp">{name}</span><b className="co-mid">{kaed(sum)}</b></span><span className="co-stack" style={{ width: `${(sum / big) * 100}%` }}>{l.filter((x) => x[1] > 0).map(([n, v, k]) => <i key={n} style={{ flex: v, background: k }} />)}</span><span className="co-legend">{l.map(([n, v, k]) => <span key={n}><Key c={k} /><i>{n}</i><b>{two(v)}</b></span>)}</span></button>;
  const date = (x: Rec<'date'>): [string, string] => { if (x.detail === 'signings') { const l = f.contracts.signDay(x.on); return [`${l.length} ${s(l.length, 'signing')}`, kaed(total(l))]; } if (x.title === 'due') { const l = c.cash.filter((q) => q.dir === 'in' && q.due === x.on); return [`${kaed(total(l))} due`, x.detail]; } return [x.title, x.detail === 'target' ? `Target: ${t.month} deals` : x.detail]; };
  return (
    <section className="co-sec" id="outlook" aria-label="Tomorrow: outlook">
      <h2 className="co-h">Tomorrow <span>Outlook, {mon(f.today)}</span></h2>
      <div className="co-g">
        <Rec1 id="r-gap" h={t.gap ? `${mon(f.today)} forecast: ${nw(t.gap)} ${s(t.gap, 'deal')} below target.` : `${mon(f.today)} forecast: on target.`} act={q.length ? 'Assign follow-ups' : undefined} on={() => act({ do: 'followups' })} done={!q.length && t.quiet.length > 0 && <>{t.quiet.length} {s(t.quiet.length, 'follow-up')} assigned <More on={() => win('Forecast and open offers', <Offers />)}>Open the list</More></>}>
          {t.quiet.length ? <>{Nw(t.quiet.length)} open {s(t.quiet.length, 'offer has', 'offers have')} had no reply for a week and {s(t.quiet.length, 'is', 'are')} not in the forecast.{t.gap > 0 && t.quiet.length >= t.gap ? ` ${Nw(t.gap)} of them would close the gap.` : ''}</> : 'Every open offer has a reply.'}
        </Rec1>
        <Card cls="co-6" t={`${mon(f.today)} sales target: ${t.month} deals`} demo right={<More on={() => win('Forecast and open offers', <Offers />)}>How it is counted</More>}>
          <div className="row"><span className="co-big">{t.forecast}</span><span className="mut">of {t.month} deals forecast<br />{t.gap ? <b className="dn">{t.gap} below target</b> : <b className="up">on target</b>}</span></div>
          <div className="co-84" role="img" aria-label={`${t.dated.length} with a signing date, ${t.likely} forecast, ${t.gap} below target`}>{Array.from({ length: t.month }, (_, i) => <i key={i} className={i < f.deals.closedToday.length ? 'z' : i < t.dated.length ? 'a' : i < t.forecast ? 'b' : 'm'} />)}</div>
          <div className="row wrap sm co-keys"><span><Key c="#a78bff" /><b>{t.dated.length}</b> <span className="mut">with signing date</span></span><span><Key c="rgba(155,123,255,.4)" /><b>{t.likely}</b> <span className="mut">forecast from open offers</span></span>{t.gap > 0 && <span><i className="co-key" style={{ border: '2px solid #fb7185' }} /><b>{t.gap}</b> <span className="mut">below target</span></span>}</div>
        </Card>
        <Card cls="co-6" t={`${mon(f.today)} cash flow`} demo>
          {row('Cash in', f.cash.cashIn, IN, () => win('Cash flow', <Money start="month_in" />))}{row('Cash out', f.cash.cashOut, OUT, () => win('Cash flow', <Money start="month_out" />))}
          <Note>Net cash flow {kaed(f.cash.net)}{f.cash.risk.length ? `, with ${kaed(total(f.cash.risk))} at risk from ${nw(f.cash.riskParties)} ${s(f.cash.riskParties, 'developer')}` : ''}.</Note>
        </Card>
        <Card cls="co-12" t={`${mon(f.today)} key dates`} demo><ol className="co-dates">{c.date.map((x) => { const [a, b] = date(x); return <li key={x.id}><small>{x.to ? `${sd(x.on).replace(/ \w+$/, '')} and ${sd(x.to)}` : sd(x.on)}</small>{x.detail === 'signings' ? <button type="button" className="co-n0" onClick={() => win(`Signings on ${sd(x.on)}`, <Dates f={f} />, 620)}><b>{a}</b></button> : <b>{a}</b>}<span className="mut">{b}</span></li>; })}</ol></Card>
        <Card cls="co-12" t="Strategic projects" note={`${c.project.filter((x) => x.state === 'on_track').length} of ${c.project.length} on track`} demo><div className="co-pr">{c.project.map((x) => <div key={x.id} className="col" style={{ gap: 8 }}><div className="row"><b className="sp">{x.title}</b><span className={'chip ' + (x.state === 'on_track' ? 'g' : 'y')}>{x.state === 'on_track' ? 'On track' : 'At risk'}</span></div><div className="row"><span className="sp"><Bar v={x.done} of={x.of} c={x.state === 'on_track' ? 'g' : 'y'} /></span><b className="num">{x.unit ? x.done + x.unit : `${x.done} of ${x.of}`}</b></div><span className="mut sm">{x.word === 'by' ? 'By' : 'Opening'} {dm(x.by)}. {x.next}.</span></div>)}</div></Card>
      </div>
    </section>
  );
}

function Body() {
  const { c, f, problem } = useCompany();
  if (problem && !c) return <Card><Nothing t="The overview did not open">{problem}</Nothing></Card>;
  if (!c || !f) return <Card><p className="mut">Opening the company’s records…</p></Card>;
  const go = (id: string) => () => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  const L = f.leads.open.length;
  return (
    <div className="co">
      <div className="top"><div><h1>Company overview <Demo /></h1><p className="mut">{wd(f.today)}, {Number(f.today.slice(8))} {mon(f.today)} {f.today.slice(0, 4)}, {f.s.now}. Open a figure to see its records.</p></div></div>
      <div className="co-tiles">
        <Tile t="Dubai apartment sales" v={String(f.market.now?.sales ?? '—')} n={`${(f.market.change ?? 0) > 0 ? '+' : ''}${f.market.change}% vs previous Monday`} tone={(f.market.change ?? 0) >= 0 ? 'up' : 'dn'} on={() => win(`Apartment sales by area, ${sd(f.yes)}`, <Areas f={f} c={c} />, 560)} />
        <Tile t="New leads" v={String(f.leads.all.length)} n={L ? `${L} not contacted` : 'all contacted'} tone={L ? 'dn' : 'up'} on={() => win(`New leads, ${sd(f.yes)}`, <Leads start={L ? { status: 'not_contacted' } : {}} />)} />
        <Tile t="Communications" v={String(f.messages.all.length)} n={`${f.messages.pending.length} pending reply`} tone={f.messages.pending.length ? 'dn' : 'up'} on={() => win('Communications', <Messages start={{ show: f.messages.old.length ? 'old' : 'pending' }} />)} />
        <Tile t="Deals closed" v={String(f.deals.closed.length)} n={kaed(total(f.deals.closed))} tone="up" on={() => win('Deals of yesterday', <DealsWin start="closed" />)} />
        <Tile t="Contracts pending" v={String(f.contracts.waiting.length)} n={f.contracts.docs.length ? `${f.contracts.docs.length} missing a document` : 'complete'} tone={f.contracts.docs.length ? 'dn' : 'up'} on={() => win('Contracts pending signature', <Contracts start="all" />)} />
        <Tile t="Receivables" v={kaed(total(f.cash.recv))} n={f.cash.late.length ? `${kaed(total(f.cash.late))} overdue` : 'nothing overdue'} tone={f.cash.late.length ? 'dn' : 'up'} on={() => win('Cash flow', <Money start="recv" />)} />
        <Tile t="Team on duty" v={`${f.people.on} of ${f.people.all}`} n={`${f.below.length} ${s(f.below.length, 'team')} below target`} tone={f.below.length ? 'dn' : 'up'} on={() => win('Team status', <People start="all" />)} />
      </div>
      <nav className="co-road" aria-label="Yesterday, today, tomorrow">{([['performance', 'Yesterday', 'Performance'], ['operations', 'Today', 'Operations'], ['outlook', 'Tomorrow', 'Outlook']] as const).map(([id, a, b]) => <button key={id} type="button" onClick={go(id)}><i /><b>{a}</b><span>{b}</span></button>)}</nav>
      <Performance f={f} c={c} /><Operations f={f} c={c} /><Outlook f={f} c={c} />
      <Foot>The company, its people and its amounts are DEMO, on 1 December 2026. Dubai’s sales are counted from DLD’s transactions to 30 November 2026. The property matches come from the Atlas Engine.</Foot>
    </div>
  );
}
export function Overview() { return <DeskPage title="Company overview">{() => <Body />}</DeskPage>; }
export type { Lead };
export { SOURCES };
