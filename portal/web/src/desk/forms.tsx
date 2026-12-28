import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { QUESTIONS } from '../../../shared/afile';
import { meterIn, meterStop } from '../../../shared/meters';
import { api } from '../lib/api';
import { copyText, say } from '../lib/store';
import { Dlg } from '../shell/Dlg';
import { STAGES, add, agents, beds, change, first, gap, home, money, plus, save, short, sizeOf, touch, unitRow, type Buyer, type Deal, type Desk, type Invoice, type Licence, type Listing } from './data';

// One window for every form: a list of fields, what to save, what to say when it is saved.

type Val = string | number | boolean | string[] | null;
export type Field = { n: string; l: string; t?: 'text' | 'num' | 'date' | 'time' | 'pick' | 'area' | 'many' | 'home' | 'yes' | 'tel'; of?: (string | [string, string])[]; v?: Val; ph?: string; need?: boolean; full?: boolean; if?: (v: Record<string, Val>) => boolean };
export type Spec = { title: string; note?: ReactNode; fields: Field[]; label: string; done?: string; go?: (id?: string) => string; run: (v: Record<string, Val>, d: Desk) => Promise<unknown>; drop?: { label: string; ask: string; run: () => Promise<unknown>; done: string } };
export type Form = null | Spec | { show: ReactNode; title: string; wide?: number };
export const openForm: { (f: Form): void; to: (f: Form) => void } = Object.assign((f: Form) => openForm.to(f), { to: (_: Form) => {} });

type Hit = { key: string; name: string; area: string; rating: string | null };
export function HomePick({ value, onPick, d, autoFocus, label = 'Building' }: { value: string | null; onPick: (k: string | null, h?: Hit) => void; d?: Desk; autoFocus?: boolean; label?: string }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    if (q.trim().length < 2) return setHits([]);
    const t = setTimeout(() => void api<{ homes: Hit[]; close: Hit[] }>('/find?q=' + encodeURIComponent(q)).then((r) => setHits(r.homes.length ? r.homes : r.close.filter((x) => !x.key.startsWith('p:'))), () => setHits([])), 160);
    return () => clearTimeout(t);
  }, [q]);
  if (value)
    return <div className="fld">{label}<span className="picked"><span><b>{name ?? (d && home(d, value)?.name) ?? 'Picked'}</b></span><button className="btn sm" type="button" onClick={() => onPick(null)}>Change</button></span></div>;
  return (
    <label className="fld">
      {label}
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a part of its name" autoFocus={autoFocus} />
      {q.trim().length > 1 && (
        <span className="hits">
          {hits.slice(0, 7).map((b) => <button key={b.key} type="button" onClick={() => { setName(b.name); onPick(b.key, b); }}><span>{b.name}<small>{b.area}</small></span><span className={'rt sl r-' + (b.rating ?? 'none')}>{b.rating ?? '—'}</span></button>)}
          {!hits.length && <small>No building in the engine has that name.</small>}
        </span>
      )}
    </label>
  );
}
const num = (v: Val) => (v === null || v === '' ? null : Number(String(v).replace(/[^\d.]/g, '')));

function SpecForm({ d, f, close }: { d: Desk; f: Spec; close: () => void }) {
  const nav = useNavigate();
  const [v, setV] = useState<Record<string, Val>>(() => Object.fromEntries(f.fields.map((x) => [x.n, x.v ?? (x.t === 'many' ? [] : x.t === 'yes' ? false : x.t === 'pick' ? (typeof x.of?.[0] === 'string' ? (x.of[0] as string) : x.of?.[0]?.[0] ?? '') : '')])));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const set = (n: string, x: Val) => setV((o) => ({ ...o, [n]: x }));
  const one = (x: Field, i: number) => {
    if (x.if && !x.if(v)) return null;
    const p = { value: String(v[x.n] ?? ''), onChange: (e: { target: { value: string } }) => set(x.n, e.target.value), placeholder: x.ph, autoFocus: i === 0 && x.t !== 'pick' && x.t !== 'date' };
    const st = { gridColumn: x.full || x.t === 'area' || x.t === 'many' || x.t === 'home' ? '1 / -1' : undefined };
    if (x.t === 'home') return <div key={x.n} style={st}><HomePick d={d} label={x.l} value={(v[x.n] as string) || null} onPick={(k) => set(x.n, k)} autoFocus={i === 0} /></div>;
    if (x.t === 'many') return <fieldset className="chk" key={x.n} style={st}><legend>{x.l}</legend>{x.of?.map((o) => { const [id, t] = typeof o === 'string' ? [o, o] : o; const on = (v[x.n] as string[]).includes(id); return <label key={id}><input type="checkbox" checked={on} onChange={() => set(x.n, on ? (v[x.n] as string[]).filter((q) => q !== id) : [...(v[x.n] as string[]), id])} /> {t}</label>; })}</fieldset>;
    if (x.t === 'yes') return <label className="chk one" key={x.n} style={st}><input type="checkbox" checked={!!v[x.n]} onChange={(e) => set(x.n, e.target.checked)} /> {x.l}</label>;
    return (
      <label className="fld" key={x.n} style={st}>
        {x.l}
        {x.t === 'pick' ? <select value={p.value} onChange={p.onChange}>{x.of?.map((o) => { const [id, t] = typeof o === 'string' ? [o, o] : o; return <option key={id} value={id}>{t}</option>; })}</select>
          : x.t === 'area' ? <textarea rows={4} {...p} />
          : <input {...p} type={x.t === 'date' ? 'date' : x.t === 'time' ? 'time' : x.t === 'tel' ? 'tel' : 'text'} inputMode={x.t === 'num' ? 'decimal' : undefined} />}
      </label>
    );
  };
  return (
    <Dlg title={f.title} onClose={close}>
      <form className="dlg-form" onSubmit={(e) => {
        e.preventDefault();
        const miss = f.fields.find((x) => x.need && (!x.if || x.if(v)) && (v[x.n] === '' || v[x.n] === null));
        if (miss) return setProblem(`“${miss.l}” is needed.`);
        const bad = f.fields.find((x) => x.t === 'num' && v[x.n] !== '' && !Number.isFinite(num(v[x.n]) ?? NaN));
        if (bad) return setProblem(`“${bad.l}” has to be a number.`);
        const out = Object.fromEntries(f.fields.filter((x) => !x.if || x.if(v)).map((x) => [x.n, x.t === 'num' ? num(v[x.n]) : v[x.n] === '' ? null : v[x.n]]));
        setBusy(true);
        setProblem(null);
        let made: string | undefined;
        void save(async () => { try { const r = (await f.run(out, d)) as { id?: string } | undefined; made = r?.id; } catch (x) { setProblem(x instanceof Error ? x.message : 'It was not saved.'); throw x; } }, f.done).then((ok) => { setBusy(false); if (ok) { close(); if (f.go) nav(f.go(made)); } });
      }}>
        {f.note && <p>{f.note}</p>}
        <div className="fgrid">{f.fields.map(one)}</div>
        {problem && <div className="msg bad" role="alert">{problem}</div>}
        <div className="acts">
          <button className="btn pri" type="submit" disabled={busy}>{busy ? 'Saving…' : f.label}</button>
          {f.drop && !sure && <button className="btn" type="button" onClick={() => setSure(true)}>{f.drop.label}</button>}
          {f.drop && sure && <><span className="ask">{f.drop.ask}</span><button className="btn" type="button" onClick={() => { const x = f.drop; if (x) void save(x.run, x.done).then((ok) => ok && close()); }}>Yes</button><button className="btn" type="button" onClick={() => setSure(false)}>No</button></>}
        </div>
      </form>
    </Dlg>
  );
}
export function Forms({ d, form, close }: { d: Desk; form: Form; close: () => void }) {
  if (!form) return null;
  if ('show' in form) return <Dlg title={form.title} onClose={close} wide={form.wide}><div className="kx">{form.show}</div></Dlg>;
  return <SpecForm key={form.title} d={d} f={form} close={close} />;
}

// --- the forms ---------------------------------------------------------------------------------------

const BEDS = ['Studio', '1 bed', '2 bed', '3 bed', '4 bed', 'Office'];
const who = (d: Desk): [string, string][] => (d.me.ceo ? agents(d).map((a) => [a.id, a.name]) : d.people.filter((p) => p.id === d.me.id).map((a) => [a.id, a.name]));
const stageList = STAGES.map((s): [string, string] => [s.id, s.name]);

export const dealForm = (d: Desk, p: { buyer?: string; home?: string; listing?: string; stage?: string } = {}): Spec => {
  const l = d.listings.find((x) => x.id === p.listing);
  const b = d.buyers.find((x) => x.id === p.buyer);
  return {
    title: 'New deal', label: 'Save the deal', done: 'The deal is saved.', go: (id) => '/desk/deals/' + id,
    fields: [
      { n: 'buyer_id', l: 'Buyer', t: 'pick', of: [['', 'Someone new'], ...d.buyers.map((x): [string, string] => [x.id, x.name])], v: p.buyer ?? '', full: true },
      { n: 'client_name', l: 'Name', ph: 'First name and initial', if: (v) => !v.buyer_id, need: true },
      { n: 'agent_id', l: 'Agent', t: 'pick', of: who(d), v: b?.agent_id ?? l?.agent_id ?? who(d)[0]?.[0] },
      { n: 'building_key', l: 'Building', t: 'home', v: l?.building_key ?? p.home ?? null, need: true },
      { n: 'type', l: 'Home', t: 'pick', of: BEDS, v: beds(l?.unit_type) || b?.brief.beds || '2 bed' },
      { n: 'size', l: 'Size, ft²', t: 'num', ph: '1,210', v: l?.size_ft2 ?? '' },
      { n: 'price_aed', l: 'Asking price, AED', t: 'num', ph: '2,750,000', v: l?.asking_aed ?? '', need: true },
      { n: 'stage', l: 'Stage', t: 'pick', of: stageList, v: p.stage ?? 'enquiry' },
      { n: 'next_step', l: 'Next step', ph: 'First call' },
      { n: 'next_due', l: 'By', t: 'date', v: plus(d.today, 1) },
    ],
    run: async ({ type, size, buyer_id, client_name, ...v }) => add('deal', { ...v, buyer_id, client_name: buyer_id ? null : client_name, listing_id: l && l.building_key === v.building_key ? l.id : null, unit: `${type}${size ? `, ${Number(size).toLocaleString('en-US')} ft²` : ''}` }),
  };
};
export const buyerForm = (d: Desk, b?: Buyer): Spec => ({
  title: b ? `The brief of ${b.name}` : 'New buyer', label: 'Save the buyer', done: b ? 'The brief is saved.' : 'The buyer is saved.', go: b ? undefined : (id) => '/desk/buyers/' + id,
  fields: [
    { n: 'name', l: 'Name', v: b?.name ?? '', need: true },
    { n: 'phone', l: 'Phone', t: 'tel', v: b?.phone ?? '', ph: '+971 50 123 4567' },
    { n: 'max_aed', l: 'Budget, up to, AED', t: 'num', v: b?.brief.max_aed ?? '' },
    { n: 'limit_aed', l: 'The hard limit, AED (only you see it)', t: 'num', v: b?.limit_aed ?? '' },
    { n: 'beds', l: 'Beds', t: 'pick', of: ['Any', ...BEDS], v: b?.brief.beds ?? '2 bed' },
    { n: 'stage', l: 'Ready or off-plan', t: 'pick', of: ['Either', 'ready', 'off-plan'], v: b?.brief.stage ?? 'Either' },
    { n: 'min_rating', l: 'Rated from', t: 'pick', of: ['Any', 'AAA', 'AA', 'A', 'BBB', 'BB', 'B'], v: b?.brief.min_rating ?? 'Any' },
    { n: 'agent_id', l: 'Agent', t: 'pick', of: [...who(d), ...(d.me.ceo ? ([[d.me.id, 'Nobody yet']] as [string, string][]) : [])], v: b?.agent_id ?? who(d)[0]?.[0] },
    { n: 'areas', l: 'Areas', t: 'many', of: ['Creek Island', 'Business Bay', 'JVC'], v: b?.brief.areas ?? [] },
    { n: 'email', l: 'Email', v: b?.email ?? '' },
    { n: 'source', l: 'Where from', t: 'pick', of: ['Property Finder', 'Bayut', 'Walk-in', 'Referral', 'WhatsApp', 'Phone', 'Our website', 'Other'], v: b?.source ?? 'Property Finder' },
    { n: 'note', l: 'In the buyer’s own words', t: 'area', v: b?.brief.note ?? '' },
  ],
  run: async ({ max_aed, beds: bd, stage, min_rating, areas, note, ...v }) => {
    const brief = { ...(b?.brief ?? {}), max_aed: max_aed ?? undefined, beds: bd === 'Any' ? undefined : bd, stage: stage === 'Either' ? undefined : stage, min_rating: min_rating === 'Any' ? undefined : min_rating, areas, note: note ?? undefined };
    return b ? change('buyer', b.id, { ...v, brief }) : add('buyer', { ...v, brief });
  },
});
export const listingForm = (d: Desk, l?: Listing): Spec => ({
  title: l ? l.name : 'Add a listing', label: 'Save the listing', done: 'The listing is saved. The Studio can make its pieces now.', go: l ? undefined : () => '/desk/listings',
  fields: [
    { n: 'building_key', l: 'Building', t: 'home', v: l?.building_key ?? null, need: true, if: () => !l },
    { n: 'type', l: 'Home', t: 'pick', of: BEDS, v: beds(l?.unit_type) || '2 bed' },
    { n: 'size_ft2', l: 'Size, ft²', t: 'num', v: l?.size_ft2 ?? '', need: true },
    { n: 'asking_aed', l: 'Asking price, AED', t: 'num', v: l?.asking_aed ?? '', need: true },
    { n: 'floor', l: 'Floor', v: l?.floor ?? '' },
    { n: 'owner_name', l: 'Owner', v: l?.owner_name ?? '', ph: 'First name and initial' },
    { n: 'agent_id', l: 'Agent', t: 'pick', of: agents(d).map((a) => [a.id, a.name]), v: l?.agent_id ?? agents(d)[0]?.id },
    { n: 'advert_permit', l: 'Advert permit (Trakheesi)', v: l?.advert_permit ?? '' },
    { n: 'permit_ends', l: 'Permit ends', t: 'date', v: l?.permit_ends ?? '' },
  ],
  run: async ({ type, ...v }) => {
    if (l) return change('listing', l.id, { ...v, unit_type: type });
    const b = (await api<{ building: { name: string; area: string } }>('/home/' + v.building_key)).building;
    return add('listing', { ...v, unit_type: type, name: b.name, area: b.area });
  },
  drop: l ? { label: 'Take it off', ask: 'Take it off your listings?', done: 'It is off your listings.', run: () => change('listing', l.id, { status: 'withdrawn' }) } : undefined,
});
export const priceForm = (_d: Desk, l: Listing, to?: number | null): Spec => ({ title: `Asking price, ${l.name}`, label: 'Save the price', done: 'The asking price is changed everywhere: the listing, its pieces, its deals’ sums.', note: 'Agree it with the owner first. Pieces already sent keep the price they were sent with.', fields: [{ n: 'asking_aed', l: 'New asking price, AED', t: 'num', v: to ? Math.round(to / 1e4) * 1e4 : l.asking_aed, need: true, full: true }], run: ({ asking_aed }) => change('listing', l.id, { asking_aed }) });
export const taskForm = (d: Desk, p: { title?: string; deal?: string; owner?: string; due?: string } = {}): Spec => ({
  title: 'Add a task', label: 'Save the task', done: 'The task is saved.',
  fields: [{ n: 'title', l: 'What has to be done', v: p.title ?? '', need: true, full: true }, { n: 'owner_id', l: 'Who does it', t: 'pick', of: [...who(d), ...(d.me.ceo ? ([[d.me.id, 'Me']] as [string, string][]) : [])], v: p.owner ?? who(d)[0]?.[0] }, { n: 'due', l: 'By', t: 'date', v: p.due ?? plus(d.today, 1) }, { n: 'deal_id', l: 'For the deal', t: 'pick', of: [['', 'No deal'], ...d.deals.filter((x) => x.stage !== 'closed' && !x.lost_on).map((x): [string, string] => [x.id, `${x.name}, ${home(d, x.building_key)?.name ?? ''}`])], v: p.deal ?? '', full: true }],
  run: (v) => add('task', v),
});
export const meetForm = (d: Desk, p: { buyer?: string; home?: string; day?: string; kind?: string } = {}): Spec => ({
  title: 'Book a time', label: 'Save it', done: 'It is in the calendar.',
  fields: [
    { n: 'kind', l: 'What', t: 'pick', of: [['viewing', 'Viewing'], ['call', 'Call'], ['meeting', 'Meeting'], ['handover', 'Handover'], ['signing', 'Signing']], v: p.kind ?? 'viewing' },
    { n: 'buyer_id', l: 'With', t: 'pick', of: [['', 'No buyer'], ...d.buyers.map((b): [string, string] => [b.id, b.name])], v: p.buyer ?? '' },
    { n: 'day', l: 'Day', t: 'date', v: p.day ?? plus(d.today, 1), need: true },
    { n: 'time', l: 'Time', t: 'time', v: '11:00' },
    { n: 'minutes', l: 'Minutes', t: 'num', v: 45 },
    { n: 'agent_id', l: 'Agent', t: 'pick', of: who(d), v: d.buyers.find((b) => b.id === p.buyer)?.agent_id ?? who(d)[0]?.[0] },
    { n: 'building_key', l: 'Building', t: 'home', v: p.home ?? null },
  ],
  run: async (v) => {
    const name = d.buyers.find((b) => b.id === v.buyer_id)?.name;
    const clash = d.meetings.find((m) => m.day === v.day && m.agent_id === v.agent_id && !m.done_on && m.time && v.time && Math.abs(mins(m.time) - mins(String(v.time))) < Math.max(Number(v.minutes) || 30, m.minutes));
    if (clash) throw new Error(`${d.people.find((x) => x.id === v.agent_id)?.name} already has “${clash.title}” at ${clash.time}. Pick another time.`);
    return add('meeting', { ...v, title: String(v.kind)[0].toUpperCase() + String(v.kind).slice(1) + (name ? ` with ${name}` : '') });
  },
});
export const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const noteForm = (p: { buyer?: string | null; deal?: string | null; name: string; kind?: 'call' | 'note' | 'meeting' }): Spec => ({
  title: `Log it for ${p.name}`, label: 'Save', done: 'Saved on the timeline.',
  fields: [{ n: 'kind', l: 'What was it', t: 'pick', of: [['call', 'A call'], ['meeting', 'A meeting'], ['message', 'A message'], ['note', 'A note']], v: p.kind ?? 'call' }, { n: 'title', l: 'In one line', ph: 'Asked about the service charge', need: true }, { n: 'note', l: 'More, if you want', t: 'area' }],
  run: (v) => touch({ buyer_id: p.buyer, deal_id: p.deal, kind: String(v.kind), title: String(v.title), note: v.note ? String(v.note) : undefined }),
});
export const nextForm = (d: Desk, x: Deal, p: { step?: string; due?: string } = {}): Spec => ({ title: `Next step for ${x.name}`, label: 'Save', done: 'The next step is saved.', fields: [{ n: 'next_step', l: 'What happens next', v: p.step ?? x.next_step ?? '', need: true }, { n: 'next_due', l: 'By', t: 'date', v: p.due ? p.due : x.next_due && gap(x.next_due, d.today) >= 0 ? x.next_due : plus(d.today, 1) }], run: (v) => change('deal', x.id, v) });
export const offerForm = (d: Desk, x: Deal, first?: number): Spec => ({
  title: 'Log an offer', label: 'Save the offer', done: 'The offer is on the deal.', note: 'It stays in the Deal Room. Nothing is sent.',
  fields: [{ n: 'by', l: 'From', t: 'pick', of: [['buyer', 'The buyer'], ['owner', 'The owner’s side']] }, { n: 'aed', l: 'Amount, AED', t: 'num', v: first ?? '', need: true }, { n: 'on', l: 'Day', t: 'date', v: d.today }, { n: 'note', l: 'Note', full: true }],
  run: async (v) => { await change('deal', x.id, { offers: [...x.offers, { ...v, id: Date.now().toString(36) }], ...(x.stage === 'enquiry' || x.stage === 'viewing' ? { stage: 'offer' } : {}) }); return touch({ deal_id: x.id, buyer_id: x.buyer_id, kind: 'offer', title: `${v.by === 'buyer' ? 'Offer' : 'Counter-offer'}: ${money(Number(v.aed))}`, note: v.note ? String(v.note) : undefined }); },
});
export const answerForm = (d: Desk, b: Buyer, id: string): Spec => {
  const q = QUESTIONS.find((x) => x.id === id) ?? QUESTIONS[0];
  const now = b.afile[q.id];
  return {
    title: q.name, note: <>Ask {first(b.name)}: “{q.ask}”</>, label: 'Save the answer', done: 'Saved in the A.file.',
    fields: [...(q.picks.length ? [{ n: 'pick', l: 'Answer', t: 'pick' as const, of: ['', ...q.picks], v: q.picks.includes(now?.a ?? '') ? now?.a : '', full: true }] : []), { n: 'a', l: q.picks.length ? 'Or in their own words' : 'Answer', v: now && !q.picks.includes(now.a) ? now.a : '', full: true }, { n: 'd', l: 'How sure', t: 'pick', of: [['2', 'They said it clearly'], ['1', 'A first impression']], v: String(now?.d ?? 2), full: true }],
    run: async (v) => {
      const a = String(v.a ?? v.pick ?? '').trim();
      if (!a) throw new Error('Pick an answer or type it.');
      return change('buyer', b.id, { afile: { ...b.afile, [q.id]: { d: Number(v.d), a, on: d.today, by: d.me.id } } });
    },
    drop: now ? { label: 'Clear it', ask: 'Clear this answer?', done: 'Cleared.', run: () => { const f = { ...b.afile }; delete f[q.id]; return change('buyer', b.id, { afile: f }); } } : undefined,
  };
};
export const blockerForm = (d: Desk, b: Buyer): Spec => ({
  title: `What holds ${first(b.name)} back?`, label: 'Save', done: 'Saved. The Studio opens with it now.',
  fields: [{ n: 'id', l: 'The blocker', t: 'pick', of: [['top', 'Afraid of buying at the top'], ['late', 'Afraid of a late handover'], ['partner', 'The partner is not convinced'], ['bank', 'The bank is not sure'], ['yield', 'The return is not proven'], ['many', 'Too many choices'], ['price', 'The price is more than they want to pay'], ['fees', 'The fees were a surprise'], ['first', 'Never bought before'], ['answer', 'Waiting for an answer'], ['other', 'Something else']], full: true }, { n: 'title', l: 'In their words', ph: 'Will prices fall next year?', full: true }],
  run: ({ id, title }) => { const names: Record<string, string> = { top: 'Afraid of buying at the top', late: 'Afraid of a late handover', partner: 'The partner is not convinced', bank: 'The bank is not sure', yield: 'The return is not proven', many: 'Too many choices', fees: 'The fees were a surprise', first: 'Never bought before', answer: 'Waiting for an answer', other: 'Something else' }; return change('buyer', b.id, { blockers: [...b.blockers.filter((x) => x.id !== id), { id, title: names[String(id)], found_on: d.today, seen: title ? [`“${title}”`] : [], status: 'open' }] }); },
});
export const momentForm = (d: Desk, b: Buyer): Spec => ({ title: `A moment for ${first(b.name)}`, label: 'Save', done: 'Saved.', fields: [{ n: 'title', l: 'What', ph: 'Moves in, a birthday, school starts', need: true, full: true }, { n: 'on', l: 'When', t: 'date', v: plus(d.today, 30), need: true }], run: (v) => change('buyer', b.id, { moments: [...b.moments, { ...v, id: Date.now().toString(36) }] }) });
export const licenceForm = (d: Desk, l?: Licence): Spec => ({
  title: l ? 'Licence' : 'Add a licence', label: 'Save', done: 'The licence is saved.',
  fields: [{ n: 'kind', l: 'What', t: 'pick', of: [['broker', 'Broker card (RERA)'], ['trade', 'Trade licence'], ['office', 'Office registration (ORN)']], v: l?.kind ?? 'broker' }, { n: 'person_id', l: 'Whose', t: 'pick', of: d.people.map((p) => [p.id, p.name]), v: l?.person_id ?? d.people[0]?.id, if: (v) => v.kind === 'broker' }, { n: 'number', l: 'Number', v: l?.number ?? '' }, { n: 'ends_on', l: 'Ends', t: 'date', v: l?.ends_on ?? '', need: true }, { n: 'renewal', l: 'Renewal', t: 'pick', of: [['', 'Not started'], ['started', 'Started'], ['done', 'Done']], v: l?.renewal ?? '' }],
  run: (v) => (l ? change('licence', l.id, v) : add('licence', v)),
  drop: l ? { label: 'Delete', ask: 'Delete this licence?', done: 'Deleted.', run: () => api('/records/licence/' + l.id, { method: 'DELETE' }) } : undefined,
});
export const invoiceForm = (d: Desk, p: { deal?: Deal; inv?: Invoice } = {}): Spec => {
  const x = p.deal ?? d.deals.find((q) => q.id === p.inv?.deal_id);
  const b = home(d, x?.building_key);
  return {
    title: p.inv ? 'Invoice' : 'New invoice', label: 'Save the invoice', done: 'The invoice is saved.', note: 'Before VAT. Atlas keeps the record; your accounts software makes the tax invoice.',
    fields: [{ n: 'deal_id', l: 'For the deal', t: 'pick', of: [['', 'No deal'], ...d.deals.map((q): [string, string] => [q.id, `${q.name}, ${home(d, q.building_key)?.name ?? ''}`])], v: x?.id ?? '', full: true }, { n: 'payer', l: 'Who pays', v: p.inv?.payer ?? (x?.listing_id ? 'The owner' : b?.developer ?? ''), need: true }, { n: 'payer_kind', l: 'Which is', t: 'pick', of: ['developer', 'owner', 'buyer'], v: p.inv?.payer_kind ?? (x?.listing_id ? 'owner' : 'developer') }, { n: 'amount', l: 'Amount, AED', t: 'num', v: p.inv?.amount ?? (x?.price_aed ? x.price_aed * 0.02 : ''), need: true }, { n: 'due_on', l: 'Due', t: 'date', v: p.inv?.due_on ?? plus(d.today, 30) }],
    run: (v) => (p.inv ? change('invoice', p.inv.id, v) : add('invoice', { ...v, status: 'draft' })),
    drop: p.inv ? { label: 'Delete', ask: 'Delete this invoice?', done: 'Deleted.', run: () => api('/records/invoice/' + (p.inv as Invoice).id, { method: 'DELETE' }) } : undefined,
  };
};
export const targetForm = (d: Desk, id?: string): Spec => (id ? { title: `${d.people.find((x) => x.id === id)?.name}’s month`, label: 'Save', done: 'Saved.', fields: [{ n: 'month_target', l: 'Reservations a month', t: 'num', v: d.people.find((x) => x.id === id)?.month_target ?? '' }, { n: 'fee_share', l: 'Share of the fee, %', t: 'num', v: Math.round((d.people.find((x) => x.id === id)?.fee_share ?? 0.5) * 100) }], run: ({ month_target, fee_share }) => change('person', id, { month_target, fee_share: Number(fee_share) / 100 }) } : { title: 'The month’s target', label: 'Save', done: 'The target is saved.', fields: [{ n: 'month_target', l: 'Reservations a month, the whole team', t: 'num', v: d.agency.month_target ?? '', need: true, full: true }], run: (v) => change('agency', d.agency.id, v) });
export const agencyForm = (d: Desk): Spec => ({ title: 'The agency', label: 'Save', done: 'Saved.', fields: [{ n: 'name', l: 'Name', v: d.agency.name, need: true }, { n: 'city', l: 'City', v: d.agency.city ?? '' }, { n: 'office_no', l: 'Office number (ORN)', v: d.agency.office_no ?? '' }, { n: 'trade_licence_no', l: 'Trade licence number', v: d.agency.trade_licence_no ?? '' }], run: (v) => change('agency', d.agency.id, v) });
export const loseForm = (d: Desk, x: Deal): Spec => ({ title: `Close ${x.name}’s deal without a sale`, label: 'Close it', done: 'It is off the board. You can find it under “Not sold” in the list.', fields: [{ n: 'why', l: 'Why', t: 'pick', of: ['Bought elsewhere', 'Price', 'Could not get a mortgage', 'Changed their mind', 'No answer', 'Other'], full: true }], run: async ({ why }) => { await change('deal', x.id, { lost_on: d.today }); return touch({ deal_id: x.id, buyer_id: x.buyer_id, kind: 'stage', title: `Closed without a sale: ${String(why).toLowerCase()}` }); } });

export function Message({ to, text, phone, email, onSent }: { to: string; text: string; phone?: string | null; email?: string | null; onSent?: () => void }) {
  const [t, setT] = useState(text);
  const meter = meterIn(t);
  return (
    <>
      <textarea className="f" rows={9} value={t} onChange={(e) => setT(e.target.value)} aria-label={'Message to ' + to} />
      {meter ? <p className="dn" role="alert">{meterStop(meter)}</p> : <><p className="foot">It opens in your own app, ready to send. Atlas sends nothing by itself.</p>
      <div className="row wrap">
        <a className="btn pri" href={`https://wa.me/${(phone ?? '').replace(/\D/g, '')}?text=${encodeURIComponent(t)}`} target="_blank" rel="noopener noreferrer" onClick={onSent}>Open WhatsApp</a>
        <a className="btn" href={`mailto:${email ?? ''}?body=${encodeURIComponent(t)}`} onClick={onSent}>Open email</a>
        <button className="btn" type="button" onClick={async () => say((await copyText(t)) ? 'Copied.' : 'The browser did not let me copy.')}>Copy</button>
      </div></>}
    </>
  );
}
export const messageTo = (p: { to: string; text: string; phone?: string | null; email?: string | null; buyer?: string | null; deal?: string | null }): Form => ({ title: 'To ' + p.to, wide: 560, show: <Message {...p} onSent={p.buyer || p.deal ? () => void save(() => touch({ buyer_id: p.buyer, deal_id: p.deal, kind: 'message', title: 'Message opened to send', note: p.text })) : undefined} /> });
export const sizeText = (d: Desk, key: string, unit: string) => { const u = unitRow(home(d, key), unit); return sizeOf(unit) ?? u?.size_ft2 ?? null; };
export { short };
