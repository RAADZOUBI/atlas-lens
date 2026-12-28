import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { say } from '../lib/store';
import { buyer, cnt, first, home, money, openDeals, person, reload, short, when, type Desk } from './data';
import { meetForm, nextForm, openForm, priceForm, taskForm, type Spec } from './forms';
import { giveJob } from './jobs';
import { Ai, Thinking, Words } from './today';
import { Card, Face, I, Pic } from './ui';

// Today.ai, the right hand: it has read the whole company, and this is what it would do first. Each thing opens into the
// facts behind it, what they mean together, and one action that is ready. Nothing is saved or sent before a person says so.

type Do =
  | { kind: 'message'; buyer: string; channel: 'WhatsApp' | 'Email'; text: string } | { kind: 'price'; listing: string; aed: number }
  | { kind: 'job'; home: string; listing: string | null; buyers: string[]; agent: string | null } | { kind: 'task'; title: string; agent: string; day: string; deal: string | null }
  | { kind: 'meeting'; buyer: string; home: string | null; what: string; day: string } | { kind: 'step'; deal: string; title: string; day: string } | { kind: 'open'; to: string };
type Thing = { key: string; about: string; title: string; why: { text: string; open: string | null }[]; so: string; by: string | null; do: Do; handled: 'done' | 'skipped' | null; changed: boolean };
type Line = { key: string; page: string; text: string; open: string | null; do: Do | null };
type State = { on: boolean; say: string | null; reading: boolean; stale: boolean; due: boolean; trouble: string | null; review: { id: string; at: string; read: { buyers: number; deals: number; homes: number; people: number }; items: Thing[]; pages: Line[] } | null };

let held: State | null = null;
let busy = false;
const ears = new Set<(s: State) => void>();
const put = (s: State) => { held = s; ears.forEach((f) => f(s)); };
// Asks for the list, and stays on the line while it reads: up to a few minutes, in pieces of forty seconds.
async function follow(go: () => Promise<State>): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    let s = await go();
    put(s);
    for (let i = 0; s.reading && i < 8; i++) { s = await api<State>('/review?wait=1'); put(s); }
  } catch { if (held) put({ ...held, reading: false }); } finally { busy = false; }
}
function useReview(d: Desk): State | null {
  const [s, set] = useState<State | null>(held);
  useEffect(() => { ears.add(set); return () => void ears.delete(set); }, []);
  useEffect(() => {
    if (!d.ai) return;
    void follow(async () => {
      const x = await api<State>('/review');
      if (!x.due) return x;
      put({ ...x, reading: true });
      return api<State>('/review', { body: {} });
    });
  }, [d]);
  return s;
}
// The buyers it speaks of now: the page does not say the same thing twice.
export function useSaid(): Set<string> {
  const [s, set] = useState<State | null>(held);
  useEffect(() => { ears.add(set); return () => void ears.delete(set); }, []);
  return new Set((s?.review?.items ?? []).filter((t) => t.handled !== 'skipped').map((t) => t.key));
}
const act = (t: { key: string }, how: 'done' | 'skipped' | 'back') => api<State>('/review/act', { body: { review: held?.review?.id, key: t.key, how } }).then(put, () => say('That was not saved. Try again.'));

// Where an id leads, and what it is called.
function place(d: Desk, id: string | null): { to: string; name: string; what: string } | null {
  if (!id) return null;
  const k = id.slice(0, id.indexOf(':')), v = id.slice(id.indexOf(':') + 1);
  if (k === 'buyer') { const b = buyer(d, v); return b && { to: '/desk/buyers/' + v, name: b.name, what: b.name }; }
  if (k === 'deal') { const x = d.deals.find((q) => q.id === v); return x ? { to: '/desk/deals/' + v, name: `${x.name ?? 'the'} deal`, what: `Deal · ${x.name ?? ''}` } : null; }
  if (k === 'listing') { const l = d.listings.find((q) => q.id === v); return l ? { to: '/desk/listings?open=' + v, name: l.name, what: 'Our listing' } : null; }
  if (k === 'home') { const h = home(d, v); return { to: '/desk/building/' + v, name: h?.name ?? 'the building', what: h?.name ?? 'Building' }; }
  if (k === 'person') { const p = person(d, v); return p && { to: '/desk/deals?agent=' + v, name: `${first(p.name)}’s deals`, what: p.name }; }
  const P: Record<string, [string, string]> = { finance: ['/desk/finance', 'Finance'], licences: ['/desk/licences', 'Licences'], team: ['/desk/team', 'Team'], calendar: ['/desk/calendar', 'Calendar'], replies: ['/desk/replies', 'Replies'], deals: ['/desk/deals', 'Deals'], listings: ['/desk/listings', 'Stockyard'], market: ['/desk/market', 'Market'] };
  return k === 'page' && P[v] ? { to: P[v][0], name: P[v][1], what: P[v][1] } : null;
}
function Mark({ d, t, s = 44 }: { d: Desk; t: Thing; s?: number }) {
  const [k, v] = [t.key.slice(0, t.key.indexOf(':')), t.key.slice(t.key.indexOf(':') + 1)];
  const b = k === 'buyer' ? buyer(d, v) : null, p = k === 'person' ? person(d, v) : null, x = k === 'deal' ? d.deals.find((q) => q.id === v) : null, l = k === 'listing' ? d.listings.find((q) => q.id === v) : null;
  if (l) { const h = home(d, l.building_key); return <Pic at={h?.picture?.src} area={l.area} s={s} h={s} />; }
  if (b ?? p ?? x) return <Face name={(b ?? p ?? x)?.name} photo={(b ?? p)?.photo} s={s} />;
  return <Ai s={s} />;
}

const withAfter = (f: Spec, after: () => void): Spec => ({ ...f, run: async (v, d) => { const r = await f.run(v, d); after(); return r; } });
function button(d: Desk, a: Do, done: () => void): { label: string; icon: Parameters<typeof I>[0]['d']; run?: () => void; to?: string } | null {
  if (a.kind === 'price') { const l = d.listings.find((x) => x.id === a.listing); return l ? { label: `Change the price to ${money(a.aed)}`, icon: 'edit', run: () => openForm(withAfter(priceForm(d, l, a.aed), done)) } : null; }
  if (a.kind === 'job') return { label: `Give it to ${first(person(d, a.agent)?.name) || 'an agent'}`, icon: 'send', run: () => giveJob(d, a.home, { listing: a.listing, tick: a.buyers, agent: a.agent, after: done }) };
  if (a.kind === 'task') return { label: `Give ${first(person(d, a.agent)?.name)} the task`, icon: 'tick', run: () => openForm(withAfter(taskForm(d, { title: a.title, owner: a.agent, deal: a.deal ?? undefined, due: a.day }), done)) };
  if (a.kind === 'meeting') return { label: `Book the ${a.what}`, icon: 'cal', run: () => openForm(withAfter(meetForm(d, { buyer: a.buyer, home: a.home ?? undefined, day: a.day, kind: a.what }), done)) };
  if (a.kind === 'step') { const x = openDeals(d).find((q) => q.id === a.deal); return x ? { label: 'Set the next step', icon: 'deal', run: () => openForm(withAfter(nextForm(d, x, { step: a.title, due: a.day }), done)) } : null; }
  if (a.kind === 'open') { const p = place(d, a.to); return p && { label: `Open ${p.name}`, icon: 'right', to: p.to }; }
  return null;
}

// What stands behind one thing: the facts, what they mean together, the action.
function Body({ d, t }: { d: Desk; t: Thing }) {
  const [read, setRead] = useState(false);
  const done = () => void act(t, 'done').then(() => void reload());
  const b = button(d, t.do, done), a = t.do, to = a.kind === 'message' ? buyer(d, a.buyer) : null;
  return (
    <>
      <div className={'fst-w n' + t.why.length}>
        {t.why.map((w, i) => { const p = place(d, w.open); const box: ReactNode = <><small>{p?.what ?? 'Your records'}</small><span>{w.text}</span></>; return p ? <Link key={i} className="in" to={p.to}>{box}</Link> : <div key={i} className="in">{box}</div>; })}
      </div>
      {t.so && <div className="fst-s"><I d="spark" s={17} /><p>{t.so}</p></div>}
      {a.kind === 'message' && to && (read ? <Words d={d} x={{ to: { id: to.id, name: to.name }, kind: 'buyer', channel: a.channel, text: a.text }} after={done} /> : null)}
      <div className="row wrap" style={{ gap: 8 }}>
        {t.handled === 'done' ? <button type="button" className="btn s" onClick={() => void act(t, 'back')}>Take it back</button> : <>
          {a.kind === 'message' && to && !read && <button type="button" className="btn pri" onClick={() => setRead(true)}><I d="send" s={14} /> Read the message to {first(to.name)}</button>}
          {b?.run && <button type="button" className="btn pri" onClick={b.run}><I d={b.icon} s={14} /> {b.label}</button>}
          {b?.to && <Link className="btn pri" to={b.to}>{b.label}</Link>}
          <span className="sp" />
          <button type="button" className="btn s" onClick={done}>Already done</button>
          <button type="button" className="btn s" onClick={() => void act(t, 'skipped').then(() => say('Skipped. It comes back only when something changes there.', { label: 'Undo', run: () => void act(t, 'back') }))}>Skip</button>
        </>}
      </div>
    </>
  );
}
const dayWord = (d: Desk, t: Thing) => (t.by ? (t.by === d.today ? 'Today' : `By ${short(t.by, true)}, ${when(t.by, d.today)}`) : '');

// The line on top of a page, from the same reading. Without one, or when its record changed since, the line by rule stands there.
export function PageLine({ d, page, children = null }: { d: Desk; page: 'hq' | 'buyers' | 'deals' | 'listings' | 'team' | 'finance' | 'licences'; children?: ReactNode }) {
  const s = useReview(d), l = s?.review?.pages.find((x) => x.page === page);
  if (!l) return <>{children}</>;
  const done = () => void act(l, 'done').then(() => void reload()), a = l.do, to = a?.kind === 'message' ? buyer(d, a.buyer) : null, b = a && button(d, a, done);
  const msg = a?.kind === 'message' && to ? () => openForm({ title: 'To ' + to.name, wide: 540, show: <Words d={d} x={{ to: { id: to.id, name: to.name }, kind: 'buyer', channel: a.channel, text: a.text }} after={() => { openForm(null); done(); }} /> }) : null;
  return (
    <div className="say sayl">
      <I d="spark" s={17} />
      <p><b>Today.ai:</b> {l.text}</p>
      {msg && <button type="button" className="btn pri s" onClick={msg}>Read the message</button>}
      {b?.run && <button type="button" className="btn pri s" onClick={b.run}>{b.label}</button>}
      {b?.to && <Link className="btn pri s" to={b.to}>{b.label}</Link>}
      <button type="button" className="ib" aria-label="Skip this line" title="Skip" onClick={() => void act(l, 'skipped').then(() => say('Skipped.', { label: 'Undo', run: () => void act(l, 'back') }))}><I d="x" s={14} /></button>
    </div>
  );
}
// On the page of a buyer or a deal: the thing of today that is about them.
export function Advice({ d, buyer: who, deal }: { d: Desk; buyer?: string | null; deal?: string | null }) {
  const s = useReview(d), l = s?.review?.items ?? [], i = l.findIndex((t) => !t.handled && ((who && t.key === 'buyer:' + who) || (deal && t.key === 'deal:' + deal)));
  if (i < 0) return null;
  const t = l[i];
  return (
    <Card cls="hot fsts">
      <div className="ch fst-t"><Ai s={36} /><div className="sp"><h2 style={{ fontSize: 17, lineHeight: '23px' }}>{t.title}</h2><small className="mut sm">{['Today.ai', `number ${i + 1} of today`, dayWord(d, t)].filter(Boolean).join(' · ')}</small></div></div>
      <Body d={d} t={t} />
    </Card>
  );
}

function One({ d, t, n, open, onOpen }: { d: Desk; t: Thing; n: number; open: boolean; onOpen: () => void }) {
  const ok = t.handled === 'done';
  return (
    <div className={'fst' + (open ? ' on' : '') + (ok ? ' ok' : '')}>
      <button type="button" className="fst-h" aria-expanded={open} onClick={onOpen}>
        <i className="fst-n">{ok ? <I d="tick" s={13} /> : n}</i>
        <Mark d={d} t={t} />
        <span className="sp"><b>{t.title}</b>{(t.by || ok || t.changed) && <small>{ok ? 'Done' : t.changed ? 'Something changed here since I read it' : dayWord(d, t)}</small>}</span>
        <span className="fst-c"><I d="right" s={15} /></span>
      </button>
      {open && <div className="fst-b"><Body d={d} t={t} /></div>}
    </div>
  );
}

const NUM = ['Nothing', 'One thing', 'Two things', 'Three things', 'Four things', 'Five things'];
export function First({ d }: { d: Desk }) {
  const s = useReview(d);
  const [open, setOpen] = useState<string | null>(null);
  const was = useRef<string | null>(null);
  const r = s?.review ?? null, l = (r?.items ?? []).filter((t) => t.handled !== 'skipped'), left = l.filter((t) => !t.handled);
  // The first one that is still to do stands open; when it is done, the next one opens.
  useEffect(() => { const k = r ? r.id + ':' + left.map((t) => t.key).join() : null; if (k !== was.current) { was.current = k; setOpen(left[0]?.key ?? null); } }, [r, left]);
  if (!d.ai || !s || (!s.on && !r)) return null;
  const all = `${cnt(d.buyers.length, 'buyer')}, ${cnt(openDeals(d).length, 'deal')}, ${cnt(d.listings.length, 'home')}, the team, the papers and the money`;
  return (
    <Card cls="hot fsts">
      <div className="ch fst-t">
        <Ai s={40} />
        <div className="sp"><h2 style={{ fontSize: 18, lineHeight: '24px' }}>{!r ? 'Today.ai is reading your company' : left.length ? `${NUM[left.length] ?? left.length + ' things'} I would do first` : l.length ? 'All done here' : 'Nothing needs you before the list below'}</h2><small className="mut sm">{r ? `I read ${all}` : 'The list below is ready already'}</small></div>
        {d.demo && <span className="tag demo">DEMO</span>}
        {r && !s.reading && s.on && <button type="button" className="btn s" onClick={() => void follow(() => { put({ ...s, reading: true }); return api<State>('/review', { body: { again: true } }); })}>Read again</button>}
      </div>
      {s.reading && <Thinking t={r ? 'Something changed. Reading it all again; this list stays until then…' : `Reading ${all}. It takes a minute or two…`} />}
      {s.trouble && !s.reading && <p className="wn sm">{s.trouble} {r ? 'This is what it said before.' : 'The list below works without it.'}</p>}
      {l.length > 0 && <div className="fst-l">{l.map((t, i) => <One key={(r?.id ?? '') + t.key} d={d} t={t} n={i + 1} open={open === t.key} onOpen={() => setOpen(open === t.key ? null : t.key)} />)}</div>}
      {r && l.length > 0 && <p className="foot">Nothing is saved or sent before you say so. Under this stands the full list, by date and by rule.</p>}
    </Card>
  );
}
