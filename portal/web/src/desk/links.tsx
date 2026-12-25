import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { costs, full, monthly, RULES, SAMPLE_RATE } from '../../../shared/calc';
import type { Building } from '../../../shared/types';
import { api } from '../lib/api';
import { copyText, file, say } from '../lib/store';
import { cnt, isViewing, agents, beds, change, fairOf, first, gap, home, isReady, long, money, monYear, n0, openDeals, pct, person, reload, save, short, sizeOf, stock, unitRow, type Desk } from './data';
import { HomePick, openForm, priceForm } from './forms';
import { Bar, Card, Crumb, Demo, DeskPage, Face, Fig, Head, I, Nothing, Rt, SayLine, Tabs, Tag } from './ui';

// Integrations, what each one feeds, the file import, and the calculators.

type Sys = { id: string; mark: string; name: string; what: string; feeds: string; how: 'on' | 'hand' | 'ask'; now?: string; to?: string; act?: string };
const SYSTEMS: [string, Sys[]][] = [
  ['Atlas', [
    { id: 'engine', mark: 'AE', name: 'Atlas Engine', what: 'Ratings, fair prices, life, handovers', feeds: 'every page', how: 'on', to: '/desk/engine', act: 'Open' },
    { id: 'lens', mark: 'AL', name: 'Atlas Lens', what: 'The 3D map and its building pages', feeds: 'profiles, the Studio', how: 'on', to: '/lens', act: 'Open' },
    { id: 'studio', mark: 'AS', name: 'Atlas Studio', what: 'Proposals, posts, brochures, the buyer’s page', feeds: 'buyers, deals, alerts', how: 'on', to: '/studio', act: 'Open' },
  ]],
  ['Government', [
    { id: 'dld', mark: 'DL', name: 'Dubai Land Department', what: 'Sales, projects, handover dates', feeds: 'the engine, once a month', how: 'on' },
    { id: 'ejari', mark: 'EJ', name: 'Ejari', what: 'Rent contracts', feeds: 'the engine, once a month', how: 'on' },
    { id: 'trakheesi', mark: 'TK', name: 'Trakheesi permits', what: 'Advert permits for listings', feeds: 'Licences, the Studio’s check', how: 'hand', now: 'Typed in by you, with reminders before each one ends.', to: '/desk/licences', act: 'Open licences' },
  ]],
  ['Messages and calendar', [
    { id: 'whatsapp', mark: 'WA', name: 'WhatsApp', what: 'Replies, proposals, moments', feeds: 'Replies, the timeline', how: 'hand', now: 'Approved messages open in your own WhatsApp, ready to send. A two-way link needs a WhatsApp Business account.', to: '/desk/replies', act: 'Open replies' },
    { id: 'mail', mark: 'EM', name: 'Email', what: 'Proposals, invoices, chasing', feeds: 'Replies, Finance', how: 'hand', now: 'Opens in your own mail, filled in. Reading your inbox needs your Google or Microsoft account.' },
    { id: 'calendar', mark: 'CA', name: 'Google Calendar and Outlook', what: 'Viewings and meetings', feeds: 'Calendar', how: 'hand', now: 'Download the calendar and open it in Google, Apple or Outlook.', act: 'Download' },
  ]],
  ['Your records', [
    { id: 'csv', mark: 'CS', name: 'Any CRM, as a file', what: 'Buyers, listings and deals', feeds: 'HQ and the Stockyard', how: 'hand', now: 'Export a CSV from your CRM and bring it in here.', to: '/desk/import', act: 'Import' },
    { id: 'hubspot', mark: 'HS', name: 'HubSpot, Salesforce, Zoho', what: 'Buyers and deals, kept in step', feeds: 'HQ', how: 'ask' },
  ]],
  ['Listing portals', [
    { id: 'propertyfinder', mark: 'PF', name: 'Property Finder', what: 'Leads and what they cost', feeds: 'Stockyard, Dashrooms', how: 'ask' },
    { id: 'bayut', mark: 'BY', name: 'Bayut and dubizzle', what: 'Leads and what they cost', feeds: 'Stockyard, Dashrooms', how: 'ask' },
  ]],
  ['Money and signing', [
    { id: 'accounts', mark: 'XE', name: 'Xero or QuickBooks', what: 'Invoices and payments', feeds: 'Finance', how: 'ask', now: 'Until then, Finance exports a file for your accountant.' },
    { id: 'docusign', mark: 'DS', name: 'DocuSign', what: 'Form F, SPA, offer letters', feeds: 'the Deal Room', how: 'ask' },
  ]],
  ['Studio', [
    { id: 'higgsfield', mark: 'HF', name: 'Higgsfield', what: 'New made-up rooms and videos', feeds: 'the Studio’s PIX and reels', how: 'ask', now: 'It costs credits. Nothing is made without a yes to the cost.' },
    { id: 'instagram', mark: 'IG', name: 'Instagram and LinkedIn', what: 'Posting straight from the plan', feeds: 'Posts', how: 'ask', now: 'Until then, download the post and its caption.' },
  ]],
];
type AiState = { on: boolean; why: string | null; say: string | null; model: string; month: number; day: number; questions: number; month_limit: number; day_limit: number; trouble: { say: string; at: string } | null };
function AiCard() {
  const [s, setS] = useState<AiState | null>(null);
  useEffect(() => { let on = true; void api<AiState>('/ai').then((x) => on && setS(x), () => {}); return () => { on = false; }; }, []);
  const usd = (v: number) => '$' + v.toFixed(2);
  return (
    <Card>
      <div className="row"><span className="rt" style={{ height: 36, minWidth: 40 }}>AI</span><span className="sp"><b>AI for Holmes, Today.ai and Ask Studio</b><br /><span className="mut sm">Free questions, from your records and the engine only</span></span><span className={'chip ' + (s?.on ? (s.trouble ? 'y' : 'g') : '')}>{!s ? '…' : s.on ? (s.trouble ? 'Look at it' : 'Connected') : 'Not yet'}</span></div>
      {s && s.model && <p className="mut sm">{s.why === 'no_key' ? `It runs on ${s.model}. It needs your own key, kept in the host’s secrets under the name ANTHROPIC_API_KEY. Never write the key here or in a chat. Until then the ready answers stay.` : s.say ?? `It runs on ${s.model}.`}{s.trouble ? ` Last trouble: ${s.trouble.say}` : ''}</p>}
      {s && s.model && s.why !== 'no_key' && <><Bar v={s.month} of={s.month_limit || 1} /><p className="sm">{usd(s.month)} of {usd(s.month_limit)} this month, {usd(s.day)} of {usd(s.day_limit)} today, {s.questions} question{s.questions === 1 ? '' : 's'}. At the limit it stops, and the ready answers take over.</p></>}
    </Card>
  );
}
const ics = (d: Desk) => 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Atlas//Desk//EN\r\n' + d.meetings.filter((m) => !m.done_on && m.time).map((m) => { const s = new Date(`${m.day}T${m.time}:00+04:00`), f = (x: Date) => x.toISOString().replace(/[-:]|\.\d+/g, ''); return `BEGIN:VEVENT\r\nUID:${m.id}@atlas\r\nDTSTAMP:${f(new Date())}\r\nDTSTART:${f(s)}\r\nDTEND:${f(new Date(s.getTime() + m.minutes * 6e4))}\r\nSUMMARY:${m.title.replace(/[,;]/g, ' ')}\r\nLOCATION:${(home(d, m.building_key)?.name ?? '').replace(/[,;]/g, ' ')}\r\nEND:VEVENT\r\n`; }).join('') + 'END:VCALENDAR\r\n';
export function Integrations() {
  const [t, setT] = useState('');
  return (
    <DeskPage title="Integrations">
      {(d) => {
        const all = SYSTEMS.flatMap(([, l]) => l), hit = (s: Sys) => !t || `${s.name} ${s.what} ${s.feeds}`.toLowerCase().includes(t.toLowerCase());
        const asked = (id: string) => d.links.find((l) => l.id === id);
        const ask = (s: Sys) => void save(() => api('/links/' + s.id, { body: asked(s.id) ? { state: null } : { state: 'asked' } }), asked(s.id) ? `${s.name} is off the list.` : `${s.name} is on your list to connect.`);
        return (
          <>
            <Head t="Integrations" s="What is connected, what works by hand today, and what needs your own account."><input className="f" type="search" placeholder={`Search ${all.length} systems`} value={t} onChange={(e) => setT(e.target.value)} aria-label="Search the systems" /></Head>
            <Tabs of="links" d={d} />
            <div className="g4"><Fig t="Connected" v={all.filter((s) => s.how === 'on').length} tone="up" s="real data on every page" /><Fig t="Works by hand" v={all.filter((s) => s.how === 'hand').length} s="one touch, in your own apps" /><Fig t="Needs your account" v={all.filter((s) => s.how === 'ask').length} s="not connected yet" /><Fig t="On your list" v={d.links.length} s="asked for" /></div>
            <SayLine>Atlas’s own three, DLD and Ejari are live. Your buyers, deals and listings are {d.demo ? 'the demo agency’s until you bring in your own file' : 'your own'}. Start with the import, then Property Finder: it feeds the leads, their cost and the first answer times.</SayLine>
            {!t || 'ai holmes today.ai ask studio claude'.includes(t.toLowerCase()) ? <AiCard /> : null}
            {SYSTEMS.map(([g, l]) => { const s = l.filter(hit); return s.length > 0 && <section key={g} className="col"><h2>{g}</h2><div className="g3">{s.map((x) => <Card key={x.id}><div className="row"><span className="rt" style={{ height: 36, minWidth: 40 }}>{x.mark}</span><span className="sp"><b>{x.name}</b><br /><span className="mut sm">{x.what}</span></span><span className={'chip ' + (x.how === 'on' ? 'g' : x.how === 'hand' ? 'v' : asked(x.id) ? 'y' : '')}>{x.how === 'on' ? 'Connected' : x.how === 'hand' ? 'By hand' : asked(x.id) ? 'On your list' : 'Not yet'}</span></div><p className="mut sm" style={{ flex: 1 }}>{x.now ?? `Feeds ${x.feeds}.`}</p><div className="row">{x.to && <Link className="btn s" to={x.to}>{x.act}</Link>}{x.id === 'calendar' && <button className="btn s" onClick={() => file('atlas-calendar.ics', ics(d), 'text/calendar')}>{x.act}</button>}{x.how === 'ask' && d.me.ceo && <button className="btn s" onClick={() => ask(x)}>{asked(x.id) ? 'Take it off the list' : 'Put it on my list'}</button>}</div></Card>)}</div></section>; })}
            <p className="foot">A system is connected with the agency’s own account, on its own sign-in page. Atlas never sees or keeps a password.</p>
          </>
        );
      }}
    </DeskPage>
  );
}

type Room = 'portals' | 'talk' | 'time' | 'money';
export function Dashrooms() {
  const [q, setQ] = useSearchParams();
  const room = (q.get('r') ?? 'portals') as Room;
  const [per, setPer] = useState<'all' | '30'>('all');
  return (
    <DeskPage title="Dashrooms">
      {(d) => {
        const s = stock(d).filter((l) => per === 'all' || (l.days ?? 0) <= 30);
        const tot = (f: (l: (typeof s)[number]) => number | null) => s.reduce((n, l) => n + (f(l) ?? 0), 0);
        const leads = tot((l) => l.leads), pf = tot((l) => l.leads_pf), by = tot((l) => l.leads_by), spend = tot((l) => l.spend_aed), views = tot((l) => l.viewings), offers = tot((l) => l.offers);
        const wk = (l: (typeof s)[number]) => ((l.leads ?? 0) / Math.max(1, l.days ?? 1)) * 7;
        const slow = s.filter((l) => l.act.do === 'cut');
        const mates = agents(d).filter((a) => a.first_reply_min).sort((a, b) => (a.first_reply_min ?? 0) - (b.first_reply_min ?? 0)), med = mates[Math.floor(mates.length / 2)]?.first_reply_min;
        const msg = d.replies.filter((r) => r.status === 'approved'), t30 = d.touches.filter((t) => gap(d.today, t.day) <= 30);
        const kinds = Object.entries(t30.reduce<Record<string, number>>((o, t) => ({ ...o, [t.kind]: (o[t.kind] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
        const mt = d.meetings, inv = d.invoices;
        const sumI = (f: (i: (typeof inv)[number]) => boolean) => inv.filter(f).reduce((n, i) => n + i.amount, 0);
        return (
          <>
            <Head t="Integrations" s="Dashrooms: what each source brings in, on one page.">{room === 'portals' && <div className="segs"><button aria-pressed={per === 'all'} onClick={() => setPer('all')}>Since listed</button><button aria-pressed={per === '30'} onClick={() => setPer('30')}>Listed in 30 days</button></div>}</Head>
            <Tabs of="links" d={d} />
            <div className="pills">{([['portals', 'Portals'], ['talk', 'Messages'], ['time', 'Calendar'], ['money', 'Money']] as [Room, string][]).map(([id, n]) => <button key={id} aria-pressed={room === id} onClick={() => setQ({ r: id }, { replace: true })}>{n}</button>)}</div>
            {room === 'portals' && <>
              {slow.length > 0 && <SayLine act="Draft the price cut" onAct={() => openForm(priceForm(d, slow[0], slow[0].fair))}>{slow.map((l) => l.name).join(' and ')} had {cnt(slow.reduce((n, l) => n + (l.leads ?? 0), 0), 'lead')} in {slow.reduce((n, l) => n + (l.days ?? 0), 0)} listed days between them, and {slow.length > 1 ? 'both ask' : 'it asks'} about {Math.round((slow.reduce((n, l) => n + (l.over ?? 0), 0) / slow.length) * 100)}% over fair. Cut the price, or stop paying to feature {slow.length > 1 ? 'them' : 'it'}.</SayLine>}
              <div className="g5"><Fig t="Leads" v={leads} s={`Property Finder ${pf} · Bayut ${by}`} /><Fig t="Spent on adverts" v={money(spend)} s="credits and featured spots" /><Fig t="Cost of a lead" v={leads ? money(spend / leads) : '—'} s={views ? `${money(spend / views)} a viewing` : ''} /><Fig t="First answer, middle" v={med ? med + ' min' : '—'} s={mates.length ? `slowest: ${mates[mates.length - 1].name}, ${mates[mates.length - 1].first_reply_min} min` : 'typed in under Team'} /><Fig t="Offers" v={offers} s={leads ? `${((offers / leads) * 100).toFixed(0)}% of leads` : ''} /></div>
              <Card t="Leads by listing" demo={d.demo}><div className="tw"><table><thead><tr><th>Listing</th><th>Rating</th><th className="r">Listed</th><th className="r">Leads</th><th className="r">Viewings</th><th>Leads a week</th><th className="r">Asking, against fair</th><th className="r">Cost of a lead</th></tr></thead><tbody>{[...s].sort((a, b) => wk(b) - wk(a)).map((l) => <tr key={l.id}><td><Link to={'/desk/listings?open=' + l.id} style={{ color: 'var(--ink)' }}><b>{l.name}</b></Link></td><td><Rt r={l.rating} /></td><td className="r">{cnt(l.days, 'day')}</td><td className="r num">{l.leads}</td><td className="r num">{l.viewings}</td><td style={{ minWidth: 120 }}><div className="row"><span className="sp"><Bar v={wk(l)} of={Math.max(...s.map(wk))} /></span><span className="num">{wk(l).toFixed(1)}</span></div></td><td className={'r num ' + ((l.over ?? 0) > 0.08 ? 'dn' : '')}>{l.over !== null ? `${l.over > 0 ? '+' : ''}${(l.over * 100).toFixed(1)}%` : '—'}</td><td className="r num">{l.leads && l.spend_aed ? money(l.spend_aed / l.leads) : '—'}</td></tr>)}</tbody></table></div><p className="foot">Leads, viewings and what was spent are the listing’s own record: typed in, or imported, until the portals are connected. Ratings and fair prices: the engine.</p></Card>
              <Card t="From lead to offer"><div className="col">{([['Leads', leads], ['Viewings', views], ['Offers', offers]] as [string, number][]).map(([n, v]) => <div key={n} className="row"><span style={{ width: 90 }}>{n}</span><span className="sp"><Bar v={v} of={leads || 1} /></span><b className="num r" style={{ width: 34 }}>{v}</b></div>)}</div></Card>
            </>}
            {room === 'talk' && <><div className="g4"><Fig t="Messages approved" v={msg.length} s="opened in your own app" /><Fig t="Skipped" v={d.replies.filter((r) => r.status === 'skipped').length} /><Fig t="Contacts in 30 days" v={t30.length} s="calls, messages, meetings, steps" /><Fig t="Buyer’s pages opened" v={d.opens.filter((o) => o.kind === 'opened').length} s="live, from the Studio" /></div><div className="g2"><Card t="What kind"><div className="col">{kinds.map(([k, n]) => <div key={k} className="row"><span style={{ width: 90 }}>{k[0].toUpperCase() + k.slice(1)}</span><span className="sp"><Bar v={n} of={kinds[0][1]} c="c" /></span><b className="num">{n}</b></div>)}{!kinds.length && <Nothing t="Nothing logged yet" />}</div></Card><Card t="Who heard from us last"><div className="ls">{[...d.buyers].sort((a, b) => (a.last_talk ?? '').localeCompare(b.last_talk ?? '')).slice(0, 7).map((b) => <Link key={b.id} to={'/desk/buyers/' + b.id}><Face name={b.name} photo={b.photo} /><span className="t"><b>{b.name}</b><small>{person(d, b.agent_id)?.name}</small></span><span className={'sm ' + (!b.last_talk || gap(d.today, b.last_talk) > 10 ? 'dn' : 'mut')}>{b.last_talk ? `${cnt(gap(d.today, b.last_talk), 'day')} ago` : 'never called'}</span></Link>)}</div></Card></div></>}
            {room === 'time' && <><div className="g4"><Fig t="Booked ahead" v={mt.filter((m) => !m.done_on && m.day >= d.today).length} /><Fig t="Viewings" v={mt.filter(isViewing).length} s="in the calendar" /><Fig t="Tasks open" v={d.tasks.filter((t) => !t.done_on).length} /><Fig t="Tasks late" v={d.tasks.filter((t) => !t.done_on && t.due && gap(d.today, t.due) > 0).length} tone="dn" /></div><Card t="Time booked by agent"><div className="col">{agents(d).map((a) => { const m = mt.filter((x) => x.agent_id === a.id), h = m.reduce((n, x) => n + x.minutes, 0) / 60; return <div key={a.id} className="row"><Face name={a.name} photo={a.photo} /><span style={{ width: 90 }}>{a.name}</span><span className="sp"><Bar v={h} of={8} /></span><span className="num mut">{h.toFixed(1)} h, {cnt(m.length, 'time')}</span></div>; })}</div></Card></>}
            {room === 'money' && (d.me.ceo ? <><div className="g4"><Fig t="Paid" v={money(sumI((i) => i.status === 'paid'))} tone="up" /><Fig t="Sent, not paid" v={money(sumI((i) => i.status === 'sent'))} /><Fig t="Late" v={money(sumI((i) => i.status === 'sent' && !!i.due_on && gap(d.today, i.due_on) > 0))} tone="dn" /><Fig t="To invoice" v={money(sumI((i) => i.status === 'draft'))} /></div><Card t="Who pays us" right={<Link to="/desk/finance">Open Finance</Link>}><div className="ls">{inv.map((i) => <div key={i.id}><span className="t"><b>{i.payer}</b><small>{i.payer_kind}</small></span><b>{money(i.amount)}</b><span className="mut sm" style={{ width: 92, textAlign: 'right' }}>{i.status}{i.due_on ? ' · ' + short(i.due_on) : ''}</span></div>)}</div></Card></> : <Card><Nothing t="The money is the CEO’s" /></Card>)}
          </>
        );
      }}
    </DeskPage>
  );
}

// --- import -----------------------------------------------------------------------------------------------

type What = 'buyers' | 'listings' | 'deals';
const COLS: Record<What, { n: string; l: string; need?: boolean; like: RegExp }[]> = {
  buyers: [{ n: 'name', l: 'Name', need: true, like: /^(full )?name|client|buyer|contact/i }, { n: 'phone', l: 'Phone', like: /phone|mobile|whats/i }, { n: 'email', l: 'Email', like: /mail/i }, { n: 'agent', l: 'Agent', like: /agent|broker|owner|assigned/i }, { n: 'max_aed', l: 'Budget, AED', like: /budget|max|price/i }, { n: 'beds', l: 'Beds', like: /bed|type/i }, { n: 'areas', l: 'Areas', like: /area|location|community/i }, { n: 'source', l: 'Source', like: /source|channel/i }, { n: 'enquired_on', l: 'Enquired on', like: /date|created|enquir/i }, { n: 'note', l: 'Note', like: /note|comment|remark/i }],
  listings: [{ n: 'building', l: 'Building', need: true, like: /building|tower|project|property/i }, { n: 'unit_type', l: 'Home type', need: true, like: /bed|type/i }, { n: 'size_ft2', l: 'Size, ft²', like: /size|area.*ft|sq|bua/i }, { n: 'asking_aed', l: 'Asking, AED', need: true, like: /price|asking|aed/i }, { n: 'floor', l: 'Floor', like: /floor/i }, { n: 'agent', l: 'Agent', like: /agent|broker/i }, { n: 'owner_name', l: 'Owner', like: /owner|landlord|seller/i }, { n: 'advert_permit', l: 'Advert permit', like: /permit|trakheesi/i }, { n: 'permit_ends', l: 'Permit ends', like: /expir|ends|valid/i }, { n: 'listed_on', l: 'Listed on', like: /listed|date/i }, { n: 'leads', l: 'Leads', like: /lead/i }],
  deals: [{ n: 'client_name', l: 'Buyer', need: true, like: /buyer|client|name/i }, { n: 'building', l: 'Building', need: true, like: /building|tower|project|property/i }, { n: 'unit', l: 'Home', like: /unit|bed|type/i }, { n: 'price_aed', l: 'Price, AED', like: /price|aed|value|amount/i }, { n: 'stage', l: 'Stage', like: /stage|status/i }, { n: 'agent', l: 'Agent', like: /agent|broker/i }, { n: 'reserved_on', l: 'Date', like: /date|reserved|closed/i }],
};
function parseCsv(t: string): string[][] {
  const out: string[][] = []; let row: string[] = [], cell = '', q = false;
  const head = t.split('\n')[0] ?? '', sep = (head.match(/;/g)?.length ?? 0) > (head.match(/,/g)?.length ?? 0) ? ';' : head.includes('\t') ? '\t' : ',';
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; } else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); out.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c; }
  if (cell || row.length) { row.push(cell); out.push(row); }
  return out.map((r) => r.map((x) => x.replace(/^\ufeff/, '').trim())).filter((r) => r.some(Boolean));
}
const day = (s: string): string | null => { const a = s.match(/^(\d{4})-(\d\d?)-(\d\d?)/); if (a) return `${a[1]}-${a[2].padStart(2, '0')}-${a[3].padStart(2, '0')}`; const b = s.match(/^(\d\d?)[/.\- ](\d\d?|[a-z]{3,9})[/.\- ](\d{2,4})/i); if (!b) return null; const m = /^\d/.test(b[2]) ? Number(b[2]) : 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(b[2].slice(0, 3).toLowerCase()) / 3 + 1; if (!(m >= 1 && m <= 12)) return null; return `${b[3].length === 2 ? '20' + b[3] : b[3]}-${String(m).padStart(2, '0')}-${b[1].padStart(2, '0')}`; };
const bedsOf = (s: string) => { const t = s.toLowerCase(); if (/stud/.test(t)) return 'Studio'; if (/office/.test(t)) return 'Office'; const m = t.match(/(\d+)\s*(b|bed|br|$)/); return m ? `${m[1]} bed` : s; };
const stageOf = (s: string) => { const t = s.toLowerCase(); return /clos|won|transfer|complete/.test(t) ? 'closed' : /spa|contract|signed/.test(t) ? 'spa' : /reserv|book/.test(t) ? 'reservation' : /offer|negot/.test(t) ? 'offer' : /view/.test(t) ? 'viewing' : 'enquiry'; };
const nr = (s: string) => { const m = s.replace(/[, ]/g, '').match(/([\d.]+)\s*(m|k)?/i); return m ? Number(m[1]) * (/m/i.test(m[2] ?? '') ? 1e6 : /k/i.test(m[2] ?? '') ? 1e3 : 1) : null; };
type Found = Record<string, { key: string; name: string; area: string; sure: number } | null>;
export function Import() {
  const [sp] = useSearchParams();
  const [what, setWhat] = useState<What>((sp.get('what') as What) || 'buyers');
  const [name, setName] = useState('');
  const [rows, setRows] = useState<string[][]>([]);
  const [map, setMap] = useState<Record<string, number>>({});
  const [found, setFound] = useState<Found>({});
  const [fix, setFix] = useState<Record<string, { key: string; name: string } | null>>({});
  const [res, setRes] = useState<{ done: number; left: { row: number; why: string }[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const cols = COLS[what];
  const take = (f: File | undefined) => {
    if (!f) return;
    if (f.size > 4e6) return say('That file is over 4 MB. Split it in two.');
    if (/\.xlsx?$/i.test(f.name)) return say('Save it as CSV first: in Excel, File, Save as, CSV.');
    void f.text().then((t) => load(parseCsv(t), f.name));
  };
  const load = (r: string[][], n: string) => { if (r.length < 2) return say('No rows were found in that file.'); setRows(r); setName(n); setRes(null); setFix({}); };
  useEffect(() => { const h = rows[0] ?? [], used = new Set<number>(), m: Record<string, number> = {}; for (const c of cols) { const i = h.findIndex((x, k) => !used.has(k) && c.like.test(x)); if (i >= 0) { m[c.n] = i; used.add(i); } } setMap(m); }, [rows, what]); // eslint-disable-line react-hooks/exhaustive-deps
  const bi = map.building;
  useEffect(() => { if (what === 'buyers' || bi === undefined || !rows.length) return setFound({}); void api<{ found: Found }>('/import/check', { body: { names: rows.slice(1).map((r) => r[bi] ?? '') } }).then((r) => setFound(r.found), () => {}); }, [rows, bi, what]);
  const template = () => file(`atlas-${what}-template.csv`, cols.map((c) => c.l).join(',') + '\n' + { buyers: 'Example Buyer,+971500000000,buyer@example.com,,2800000,2 bed,Creek Island,Referral,2026-12-01,On the water', listings: 'Harbour Gate Tower 1,2 bed,1150,2550000,12,,Example Owner,0000000000,2027-03-01,2026-12-01,0', deals: 'Example Buyer,Harbour Gate Tower 1,"2 bed, 1,150 ft²",2550000,Reservation,,2026-12-10' }[what] + '\n');
  return (
    <DeskPage title="Import">
      {(d) => {
        const at = (r: string[], n: string) => (map[n] === undefined ? '' : r[map[n]] ?? '');
        const data = rows.slice(1).map((r, i) => {
          const ag = agents(d).find((a) => at(r, 'agent') && a.name.toLowerCase().startsWith(at(r, 'agent').toLowerCase().split(' ')[0])) ?? agents(d)[i % Math.max(1, agents(d).length)];
          const nm = at(r, 'building'), hit = nm in fix ? fix[nm] : (found[nm]?.sure ?? 0) >= 0.99 ? found[nm] : null, sug = found[nm];
          const miss = cols.filter((c) => c.need && !at(r, c.n)).map((c) => c.l);
          const twin = what === 'buyers' ? d.buyers.some((b) => b.name.toLowerCase() === at(r, 'name').toLowerCase()) : what === 'listings' ? d.listings.some((l) => l.building_key === hit?.key && l.asking_aed === nr(at(r, 'asking_aed'))) : d.deals.some((x) => x.name?.toLowerCase() === at(r, 'client_name').toLowerCase() && x.building_key === hit?.key);
          const row = what === 'buyers' ? { name: at(r, 'name'), phone: at(r, 'phone'), email: at(r, 'email'), agent_id: ag?.id, source: at(r, 'source') || 'Imported', enquired_on: day(at(r, 'enquired_on')) ?? d.today, brief: { max_aed: nr(at(r, 'max_aed')) ?? undefined, beds: at(r, 'beds') ? bedsOf(at(r, 'beds')) : undefined, areas: ['Creek Island', 'Business Bay', 'JVC'].filter((a) => new RegExp(a === 'JVC' ? 'jvc|jumeirah village' : a === 'Creek Island' ? 'creek' : 'business bay', 'i').test(at(r, 'areas'))), note: at(r, 'note') || undefined } }
            : what === 'listings' ? { building_key: hit?.key, name: hit?.name, area: (hit as { area?: string } | null)?.area ?? '', unit_type: bedsOf(at(r, 'unit_type')), size_ft2: nr(at(r, 'size_ft2')), asking_aed: nr(at(r, 'asking_aed')), floor: at(r, 'floor'), agent_id: ag?.id, owner_name: at(r, 'owner_name'), advert_permit: at(r, 'advert_permit'), permit_ends: day(at(r, 'permit_ends')), listed_on: day(at(r, 'listed_on')) ?? d.today, leads: nr(at(r, 'leads')) }
              : { client_name: at(r, 'client_name'), building_key: hit?.key, unit: at(r, 'unit'), price_aed: nr(at(r, 'price_aed')), stage: stageOf(at(r, 'stage')), agent_id: ag?.id, opened_on: day(at(r, 'reserved_on')) ?? d.today, last_activity: day(at(r, 'reserved_on')) ?? d.today, reserved_on: ['reservation', 'spa', 'closed'].includes(stageOf(at(r, 'stage'))) ? day(at(r, 'reserved_on')) : null };
          return { i: i + 1, nm, sug, hit, miss, twin, row };
        });
        const ok = data.filter((x) => !x.miss.length && !x.twin && (what === 'buyers' || x.hit)), look = what === 'buyers' ? [] : [...new Map(data.filter((x) => x.nm && !x.hit && !(x.nm in fix)).map((x) => [x.nm, x])).values()], bad = data.filter((x) => x.miss.length), twins = data.filter((x) => x.twin);
        const run = async () => { setBusy(true); try { const r = await api<{ done: number; left: { row: number; why: string }[] }>('/import', { body: { what, rows: ok.map((x) => Object.fromEntries(Object.entries(x.row).filter(([, v]) => v !== '' && v !== undefined && v !== null))) } }); setRes(r); await reload(); say(`${r.done} ${what} are in.`, { label: 'Open them', href: { buyers: '/desk/buyers', listings: '/desk/listings', deals: '/desk/deals?view=list' }[what] }); } catch (e) { say(e instanceof Error ? e.message : 'It was not imported.'); } finally { setBusy(false); } };
        return (
          <>
            <Head t="Integrations" s="Import: bring in your own buyers, listings and deals from a CSV file."><button className="btn" onClick={template}><I d="doc" s={14} /> Download a template</button></Head>
            <Tabs of="links" d={d} />
            <div className="pills">{(['buyers', 'listings', 'deals'] as What[]).map((w) => <button key={w} aria-pressed={what === w} onClick={() => { setWhat(w); setRes(null); }}>{w[0].toUpperCase() + w.slice(1)}</button>)}</div>
            <label className="c drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files[0]); }}><I d="doc" s={26} /><b>{name || `Drop a CSV of ${what} here, or touch to pick one`}</b><span className="mut sm">{rows.length ? `${rows.length - 1} rows, ${rows[0].length} columns. Touch to pick another file.` : 'It is read in your browser first. Nothing is saved until you press Import.'}</span><input type="file" accept=".csv,text/csv,.txt,.tsv,.xlsx" onChange={(e) => take(e.target.files?.[0])} /></label>
            {rows.length > 0 && !res && <>
              <div className="g4"><Fig t="Rows in the file" v={rows.length - 1} /><Fig t="Ready" v={ok.length} tone="up" s={what === 'buyers' ? 'with a name' : 'match a building the engine knows'} /><Fig t="Need a look" v={look.length + bad.length} tone={look.length + bad.length ? 'wn' : ''} s={bad.length ? `${bad.length} miss something` : 'a name written another way'} /><Fig t="Already here" v={twins.length} s="skipped, not doubled" /></div>
              <div className="gm">
                <div className="stk">
                  {look.length > 0 && <Card t={`${look.length} building name${look.length > 1 ? 's' : ''} to check`} right={look.some((x) => x.sug) ? <button className="btn pri s" onClick={() => setFix({ ...fix, ...Object.fromEntries(look.filter((x) => x.sug).map((x) => [x.nm, x.sug])) })}>Accept every suggestion</button> : undefined}><div className="ls">{look.slice(0, 40).map((x) => <div key={x.nm} className="wrap"><span className="t" style={{ flexBasis: 180 }}><b>{x.nm}</b><small>{x.sug ? <>Atlas thinks: {x.sug.name}, {x.sug.area}</> : 'Atlas has no suggestion'}</small></span>{x.sug && <button className="btn s" onClick={() => setFix({ ...fix, [x.nm]: x.sug })}>Yes</button>}<div style={{ width: 230 }}><HomePick label="" value={null} onPick={(k, h) => k && setFix({ ...fix, [x.nm]: { key: k, name: h?.name ?? '', area: h?.area ?? '' } as { key: string; name: string } })} /></div><button className="lk" onClick={() => setFix({ ...fix, [x.nm]: null })}>Skip it</button></div>)}</div></Card>}
                  <Card t="The first rows"><div className="tw"><table><thead><tr><th>Row</th>{cols.filter((c) => map[c.n] !== undefined).map((c) => <th key={c.n}>{c.l}</th>)}<th /></tr></thead><tbody>{data.slice(0, 8).map((x) => <tr key={x.i}><td className="dim">{x.i}</td>{cols.filter((c) => map[c.n] !== undefined).map((c) => <td key={c.n} className="cut" style={{ maxWidth: 170 }}>{c.n === 'building' && x.hit ? x.hit.name : rows[x.i][map[c.n]] || <span className="dn">—</span>}</td>)}<td className="sm">{x.miss.length ? <span className="dn">no {x.miss.join(', ').toLowerCase()}</span> : x.twin ? <span className="dim">already here</span> : what !== 'buyers' && !x.hit ? <span className="wn">check</span> : <span className="up">ready</span>}</td></tr>)}</tbody></table></div></Card>
                </div>
                <div className="stk"><Card t="Columns" note="change any"><div className="col" style={{ gap: 8 }}>{cols.map((c) => <label key={c.n} className="row"><span className="sp sm">{c.l}{c.need ? ' *' : ''}</span><select className="f" style={{ width: 150, height: 30 }} value={map[c.n] ?? ''} onChange={(e) => { const m = { ...map }; if (e.target.value === '') delete m[c.n]; else m[c.n] = Number(e.target.value); setMap(m); }}><option value="">not in the file</option>{rows[0].map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}</select></label>)}</div></Card><Card cls="hot"><b>{ok.length} {what} are ready</b><p className="mut sm">They stay in your agency’s records only. An agent’s name that Atlas doesn’t know is shared out among the team; you can move any of them later.</p><button className="btn pri" disabled={!ok.length || busy} onClick={() => void run()}>{busy ? 'Importing…' : `Import ${ok.length}`}</button></Card></div>
              </div>
            </>}
            {res && <Card><Nothing t={`${res.done} ${what} are in`}>{res.left.length ? `${res.left.length} were left out: ${res.left.slice(0, 5).map((l) => `row ${l.row}, ${l.why}`).join('; ')}` : 'Every row went in.'}</Nothing><div className="row" style={{ justifyContent: 'center' }}><Link className="btn pri" to={{ buyers: '/desk/buyers', listings: '/desk/listings', deals: '/desk/deals?view=list' }[what]}>Open them</Link><button className="btn" onClick={() => { setRows([]); setName(''); setRes(null); }}>Another file</button></div></Card>}
          </>
        );
      }}
    </DeskPage>
  );
}

// --- calculators ------------------------------------------------------------------------------------------

const N = ({ l, v, on, u = 'AED', step = 1000 }: { l: string; v: number; on: (n: number) => void; u?: string; step?: number }) => <label className="row"><span className="sp mut">{l}</span><input className="f num" style={{ width: 132, textAlign: 'right' }} inputMode="decimal" value={v ? v.toLocaleString('en-US') : ''} placeholder="0" onChange={(e) => on(Number(e.target.value.replace(/[^\d.]/g, '')) || 0)} onKeyDown={(e) => { if (e.key === 'ArrowUp') on(v + step); if (e.key === 'ArrowDown') on(Math.max(0, v - step)); }} aria-label={l} /><span className="dim sm" style={{ width: 30 }}>{u}</span></label>;
// The most a bank may lend, by the Central Bank's rule: who buys, which home it is, what it costs, and if it is built.
export const maxLoan = (who: string, firstHome: boolean, price: number, ready: boolean) => (!ready ? 50 : who === 'uae' ? (firstHome ? (price <= 5e6 ? 85 : 75) : 65) : firstHome ? (price <= 5e6 ? 80 : 70) : 60);
export function Calc() {
  const [q, setQ] = useSearchParams();
  const tab = q.get('t') ?? 'afford';
  return (
    <DeskPage title="Calculators">
      {(d) => {
        const x = d.deals.find((k) => k.id === q.get('deal')), l = d.listings.find((k) => k.id === q.get('listing')) ?? d.listings.find((k) => k.id === x?.listing_id);
        const by = d.buyers.find((k) => k.id === (q.get('buyer') ?? x?.buyer_id)), key = q.get('home') ?? x?.building_key ?? l?.building_key ?? '';
        const set = (o: Record<string, string>) => { const n = new URLSearchParams(q); for (const [k, v] of Object.entries(o)) { if (v) n.set(k, v); else n.delete(k); } setQ(n, { replace: true }); };
        return (
          <>
            <Crumb of={[['/desk/hq', 'HQ'], ...(x ? ([['/desk/deals/' + x.id, x.name ?? 'Deal']] as [string, string][]) : ([['/desk/deals', 'Deals']] as [string, string][]))]} last="Calculators" />
            <Head t="Calculators" s={`${by ? `For ${by.name}: the` : 'The'} asking price, the engine’s rents and the rules of ${long(RULES.checked_on)}.`}><select className="f" value={x?.id ?? ''} onChange={(e) => setQ(e.target.value ? { deal: e.target.value, t: tab } : { t: tab }, { replace: true })} aria-label="For a deal"><option value="">For no deal</option>{openDeals(d).map((k) => <option key={k.id} value={k.id}>{k.name}, {home(d, k.building_key)?.name}</option>)}</select></Head>
            <div className="pills">{[['afford', 'Can they afford it?'], ['rent', 'Rent or buy'], ['plan', 'Payment plan'], ['earn', 'What it earns']].map(([t, n]) => <button key={t} aria-pressed={tab === t} onClick={() => set({ t })}>{n}</button>)}</div>
            <Sums key={(x?.id ?? '') + key + (by?.id ?? '')} d={d} tab={tab} homeKey={key} unit={x?.unit ?? l?.unit_type ?? by?.brief.beds ?? '2 bed'} price0={Number(q.get('price')) || x?.price_aed || l?.asking_aed || 0} buyer={by ?? null} plan={l?.plan ?? null} pick={(k) => set({ home: k ?? '', deal: '' })} />
          </>
        );
      }}
    </DeskPage>
  );
}
function Sums({ d, tab, homeKey, unit, price0, buyer, plan, pick }: { d: Desk; tab: string; homeKey: string; unit: string; price0: number; buyer: Desk['buyers'][number] | null; plan: Desk['listings'][number]['plan']; pick: (k: string | null) => void }) {
  const [far, setFar] = useState<Building | null>(null);
  const near = home(d, homeKey);
  useEffect(() => { if (homeKey && !near) void api<{ building: Building }>('/home/' + homeKey).then((r) => setFar(r.building), () => {}); }, [homeKey, near]);
  const b = near ?? far, u = unitRow(b, unit), size = sizeOf(unit) ?? u?.size_ft2 ?? 1000;
  const [typed, setPrice] = useState(price0);
  const price = typed || u?.price_aed || 2_000_000;
  const ready = b ? isReady(b) : true;
  const [who, setWho] = useState(buyer?.residency && /uae national|emirati/i.test(buyer.residency) ? 'uae' : 'expat');
  const [one, setOne] = useState(buyer?.first_home ?? true);
  const cap = maxLoan(who, one, price, ready);
  const [lend, setLend] = useState<number | null>(null);
  const pctL = Math.min(lend ?? cap, cap);
  const [years, setYears] = useState(25), [rate, setRate] = useState(SAMPLE_RATE), [cash, setCash] = useState(0), [income, setIncome] = useState(buyer?.income_aed ?? 0), [debt, setDebt] = useState(0);
  const c = costs(price, 100 - pctL, years, { rate, offPlan: !ready });
  const bankPay = Math.max(0, income * 0.5 - debt), k = monthly(1, years, rate), byIncome = income ? bankPay / k / (cap / 100) : null;
  const share = (c.start - 0) / price, byCash = cash ? cash / share : null, most = byCash !== null || byIncome !== null ? Math.min(byCash ?? Infinity, byIncome ?? Infinity) : null;
  const charge = b?.charge_ft2 ? (b.charge_ft2 * size) / 12 : null, gross = u?.gross_yield ?? null, rentM = gross ? (price * gross) / 12 : null;
  const [stages, setStages] = useState<[string, number][]>(plan?.stages ?? [['On booking', 20], ['While it is built', 40], ['At handover', 40]]);
  const parts = plan?.parts ?? 4, tot = stages.reduce((n, s) => n + s[1], 0), end = plan?.handover ?? b?.handover ?? null;
  const fair = fairOf(b, unit, size);
  const rows = useMemo(() => { const o: [string, string, string, number][] = [['DLD registration, 4%', '', 'with the booking', price * 0.04], ['Our fee, 2% and VAT', '', 'with the booking', price * 0.021]]; const from = Date.parse(d.today), to = end ? Date.parse(end) : from + 730 * 864e5; for (const [n, p] of stages) { if (/built|construct|month/i.test(n) && parts > 1) for (let i = 0; i < parts; i++) o.push([`${n}, part ${i + 1}`, `${(p / parts).toFixed(p % parts ? 1 : 0)}%`, monYear(new Date(from + ((to - from) * (i + 1)) / (parts + 1)).toISOString().slice(0, 10)), (price * p) / 100 / parts]); else o.push([n, p + '%', /book/i.test(n) ? 'now' : /hand/i.test(n) ? (end ? long(end) : 'at handover') : '', (price * p) / 100]); } return o; }, [price, stages, parts, end, d.today]);
  const net = gross && b?.charge_ft2 ? price * gross - b.charge_ft2 * size : u?.net_yield ? price * u.net_yield : null;
  const text = { afford: `${b?.name ?? 'The home'}, AED ${full(price)}\nCash at the start: AED ${full(c.start)} (down payment ${full(c.down)}, DLD ${full(c.dld)}, our fee ${full(c.fee)}, the rest ${full(c.rest)})\nThen AED ${full(c.monthly)} a month for ${years} years at ${rate}%${rate === SAMPLE_RATE ? ', a sample rate' : ''}`, rent: `${b?.name ?? 'The home'}: ${rentM ? `rents here bring about AED ${full(rentM)} a month` : ''}. Buying with a ${pctL}% loan: AED ${full(c.monthly + (charge ?? 0))} a month.`, plan: `${b?.name ?? 'The home'}, AED ${full(price)}\n${rows.map((r) => `${r[0]}${r[1] ? ' ' + r[1] : ''}, ${r[2]}: AED ${full(r[3])}`).join('\n')}`, earn: `${b?.name ?? 'The home'}: rent about AED ${full(price * (gross ?? 0))} a year before costs, ${net ? `AED ${full(net)} after the service charge` : ''}.` }[tab] ?? '';
  return (
    <div className="gm">
      <div className="stk">
        {tab === 'afford' && <>
          <Card t={buyer ? `Can ${first(buyer.name)} afford it?` : 'Can they afford it?'} tag="RULES">
            <div className="g2"><div className="col"><N l="Cash they have" v={cash} on={setCash} step={10000} /><N l="Income a month" v={income} on={setIncome} /><N l="Other loans a month" v={debt} on={setDebt} step={500} /></div><div className="col" style={{ justifyContent: 'center' }}>{most !== null ? <><span className="mut">They can buy up to</span><b className="big">{money(most)}</b><p className="mut">{byIncome === null || (byCash !== null && byCash <= byIncome) ? 'Their cash sets the limit.' : 'Their income sets the limit.'}{byCash !== null && byIncome !== null ? ` By cash ${money(byCash)}, by income ${money(byIncome)}.` : ''}</p></> : <p className="mut">Type their cash or their income, and the limit shows here.</p>}</div></div>
            {cash > 0 && <p className={cash >= c.start ? 'up' : 'dn'}><b>{cash >= c.start ? `${money(cash - c.start)} to spare` : `${money(c.start - cash)} short`}</b> at this price: they need {money(c.start)} at the start.</p>}
            {income > 0 && <p className={c.monthly + debt <= income * 0.5 ? 'mut' : 'dn'}>All loans would come to {(((c.monthly + debt) / income) * 100).toFixed(0)}% of income. The most a bank may take is 50%.</p>}
          </Card>
          <Card t="What it costs" note="at the asking price"><div className="g4" style={{ gap: 10 }}><Fig inn t="Cash at the start" v={money(c.start)} /><Fig inn t="A month" v={money(c.monthly)} s={`${years} years, ${rate}%`} /><Fig inn t="The loan" v={money(c.loan)} s={pctL + '%'} /><Fig inn t="Interest in all" v={money(c.interest)} /></div><div className="kv"><span>Down payment, {100 - pctL}%</span><span>AED {full(c.down)}</span><span>DLD transfer fee, {RULES.dld_pct}%</span><span>AED {full(c.dld)}</span><span>Our fee, {RULES.fee_pct}% and VAT</span><span>AED {full(c.fee)}</span><span>Trustee, deed, mortgage registration, bank</span><span>AED {full(c.rest)}</span></div><div className="g3" style={{ gap: 10 }}>{[15, 20, 25].map((y) => <button key={y} type="button" className="in" style={y === years ? { borderColor: 'var(--lens-home)' } : undefined} onClick={() => setYears(y)}><span className="dim sm">{y} years</span><br /><b>{money(monthly(c.loan, y, rate))}</b></button>)}</div></Card>
        </>}
        {tab === 'rent' && <Card t="Rent or buy" note="for someone who will live in it" tag="ENGINE">{rentM ? <><div className="g2"><Fig inn t="Renting the same home" v={money(rentM)} s={`a month: ${unit.split(',')[0]} rents here are ${pct(gross)} of the price a year`} /><Fig inn t="Buying it, a month" v={money(c.monthly + (charge ?? 0))} s={`loan ${money(c.monthly)}${charge ? ` and service charge ${money(charge)}` : ''}`} /></div><div className="kv"><span>Of that, paid off their own loan at the start</span><span>{money(c.monthly - (c.loan * rate) / 1200)}</span><span>The real cost of owning a month</span><span>{money((c.loan * rate) / 1200 + (charge ?? 0))}</span><span>What moving in costs once (fees)</span><span>{money(c.extras)}</span></div><p className="mut">{(c.loan * rate) / 1200 + (charge ?? 0) < rentM ? `Owning costs ${money(rentM - (c.loan * rate) / 1200 - (charge ?? 0))} a month less than renting, before the ${money(c.extras)} of fees. They come back in about ${Math.ceil(c.extras / Math.max(1, rentM - (c.loan * rate) / 1200 - (charge ?? 0)) / 12)} years.` : 'Renting is cheaper a month here. Buying makes sense for how long they stay, not for the month.'}</p><p className="foot">No price change is assumed, up or down.</p></> : <Nothing t="No rents published for this home">Pick a building with leases in the last 12 months.</Nothing>}</Card>}
        {tab === 'plan' && <Card t="Payment plan" note={end ? 'hands over ' + long(end) : ''} right={plan ? <Demo on t="THE LISTING’S PLAN" /> : undefined}><div className="g3" style={{ gap: 10 }}>{stages.map(([n, p], i) => <label key={i} className="in"><input className="f" style={{ width: '100%', height: 28, padding: '0 8px', marginBottom: 6 }} value={n} onChange={(e) => setStages(stages.map((s, k2) => (k2 === i ? [e.target.value, s[1]] : s)))} aria-label="Name of the stage" /><span className="row"><input type="range" min={0} max={100} step={5} value={p} className="sp" onChange={(e) => setStages(stages.map((s, k2) => (k2 === i ? [s[0], Number(e.target.value)] : s)))} aria-label={`${n}, percent`} /><b>{p}%</b></span></label>)}</div>{tot !== 100 && <p className="dn">The parts add up to {tot}%, not 100%.</p>}<div className="tw"><table><thead><tr><th>Payment</th><th>Share</th><th>When</th><th className="r">AED</th></tr></thead><tbody>{rows.map((r) => <tr key={r[0]}><td>{r[0]}</td><td>{r[1]}</td><td className="mut">{r[2]}</td><td className="r num">{full(r[3])}</td></tr>)}<tr><td><b>All in</b></td><td /><td /><td className="r num"><b>{full(rows.reduce((n, r) => n + r[3], 0))}</b></td></tr></tbody></table></div><p className="foot">Dates between now and the handover are spread evenly. The developer’s own schedule decides.</p></Card>}
        {tab === 'earn' && <Card t="What it earns" tag="ENGINE">{gross ? <><div className="g3" style={{ gap: 10 }}><Fig inn t="Rent a year" v={money(price * gross)} s={`${pct(gross)} of the price, from ${u?.leases_12m ?? 0} leases`} /><Fig inn t="Service charge" v={b?.charge_ft2 ? money(b.charge_ft2 * size) : '—'} s={b?.charge_ft2 ? `AED ${b.charge_ft2.toFixed(1)}/ft² a year` : 'not published'} /><Fig inn t="Net a year" v={money(net)} s={net ? pct(net / price) + ' of the price' : ''} tone="up" /></div>{c.loan > 0 && net && <p className="mut">With a {pctL}% loan the payments are {money(c.monthly * 12)} a year, so {net - c.monthly * 12 >= 0 ? `${money(net - c.monthly * 12)} is left` : `${money(c.monthly * 12 - net)} comes from their own pocket`} each year.</p>}{!ready && end && <p className="mut">No rent before {monYear(end)}, the filed handover.</p>}</> : <Nothing t="No rents published for this home" />}</Card>}
      </div>
      <div className="stk">
        <Card t="The home"><HomePick d={d} value={homeKey || null} onPick={pick} />{b && <p className="mut sm">{unit}{fair ? ` · fair price ${money(fair)}` : ''} · {ready ? 'ready' : 'off-plan'}</p>}<N l="Price" v={price} on={setPrice} step={10000} /></Card>
        <Card t="The loan"><label className="row"><span className="sp mut">Who buys</span><select className="f" value={who} onChange={(e) => setWho(e.target.value)}><option value="expat">Expat</option><option value="uae">UAE national</option></select></label><label className="row"><span className="sp mut">Which home</span><select className="f" value={one ? '1' : '2'} onChange={(e) => setOne(e.target.value === '1')}><option value="1">Their first</option><option value="2">A second one</option></select></label><label className="row"><span className="mut">Loan</span><input type="range" className="sp" min={0} max={cap} step={5} value={pctL} onChange={(e) => setLend(Number(e.target.value))} aria-label="Loan, percent" /><b style={{ width: 40, textAlign: 'right' }}>{pctL}%</b></label><N l="Rate a year" v={rate} on={(n) => setRate(Math.min(15, n))} u="%" step={0.25} /><p className="foot">The most a bank may lend here is {cap}% (Central Bank). {rate === SAMPLE_RATE ? 'The rate is a sample: type the bank’s own.' : ''}</p></Card>
        <Card><button className="btn pri" onClick={async () => say((await copyText(text)) ? 'The sums are copied.' : 'The browser did not let me copy.')}>Copy the sums</button><Link className="btn" to={`/studio/create?${buyer ? 'buyer=' + buyer.id + '&' : ''}${homeKey ? 'home=' + homeKey : ''}`}>Put it in a proposal</Link>{buyer && income > 0 && income !== buyer.income_aed && <button className="lk" onClick={() => void save(() => change('buyer', buyer.id, { income_aed: income }), `Saved on ${first(buyer.name)}’s file.`)}>Keep this income on {first(buyer.name)}’s file</button>}<p className="foot">Not financial advice. The bank and the trustee office confirm the numbers.</p></Card>
      </div>
    </div>
  );
}
void beds; void n0; void Tag;
