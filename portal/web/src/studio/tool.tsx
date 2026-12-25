import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { caption, checkMedia, date, heads, KIND, mon, type Brand, type Check, type Facts, type Kind, type Media, type Tone } from '../../../shared/media';
import { aed } from '../../../shared/calc';
import { areaContent, areaPics, contentOf, numberContent, soldContent } from '../../../shared/content';
import { useDesk } from '../desk/data';
import { api, ApiError } from '../lib/api';
import { usePortal } from '../lib/portal';
import { copyText, refresh, say, useStudio, type PieceRow } from '../lib/store';
import { Dlg } from '../shell/Dlg';
import { gather, type G, type MapData, type Pics } from './art';
import { Frame, Wait } from '../shell/Frame';
import { Head, Ic, P } from './kit';

// What every tool of the Studio shares: the home it is about, the piece being made (kept, with undo), the check, the
// CEO's OK, the week's plan, and the drawing on the screen.

export type Pic = { src: string; label: string; name: string; id?: string; own?: boolean };
export type Source = { facts: Facts; brand: Brand; listings: { id: string; unit_type: string; asking_aed: number; size_ft2: number | null }[]; pics: Pic[]; plans: Pic[]; map: MapData };
export const T_ICON = { undo: P.undo, redo: P.redo, plus: P.plus, tick: P.tick, x: 'M6 6l12 12M18 6L6 18', down: 'M12 4v11M7 11l5 5 5-5M5 20h14', copy: 'M9 9h10v11H9zM5 15V4h10', again: 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z' };

const memory = new Map<string, Promise<Source>>();
export function getSource(home: string, listing?: string | null, fresh = false): Promise<Source> {
  const k = home + '|' + (listing ?? '');
  if (fresh || !memory.has(k)) memory.set(k, api<Source>(`/studio/source?home=${encodeURIComponent(home)}${listing ? '&listing=' + listing : ''}`).catch((e) => { memory.delete(k); throw e; }));
  return memory.get(k) as Promise<Source>;
}
export const forget = () => memory.clear();

export type Draft = {
  src: Source | null; m: Media | null; id: string | null; status: string; planned: string | null; note: string | null; check: Check | null; busy: boolean; problem: string | null; saved: string;
  set: (p: Partial<Media> | ((m: Media) => Partial<Media>)) => void; undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean;
  keep: (title?: string) => Promise<string | null>; ask: () => Promise<void>; plan: (day: string | null) => Promise<void>; posted: (where?: string) => Promise<void>; back: () => Promise<void>; decide: (ok: boolean, note?: string) => Promise<void>; pick: (s: { home?: string; listing?: string | null }) => void; reset: (m: Media) => void; reread: () => void;
};
export function useDraft(make: (s: Source | null) => Media, needsHome = true): Draft {
  const [q, setQ] = useSearchParams();
  const { data } = useStudio();
  const [src, setSrc] = useState<Source | null>(null);
  const [m, setM] = useState<Media | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [st, setSt] = useState<{ status: string; planned: string | null; note: string | null }>({ status: 'new', planned: null, note: null });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState('Not kept yet');
  const past = useRef<Media[]>([]), next = useRef<Media[]>([]), [, tick] = useState(0);
  const makes = useRef(make); makes.current = make;
  const want = q.get('id'), home = q.get('home') ?? (needsHome ? data?.listings[0]?.building_key ?? null : null), listing = q.get('listing');
  useEffect(() => {
    let on = true;
    if (want && want === id) return;
    setProblem(null);
    if (want) {
      void api<{ piece: { data: Media; status: string; planned_on: string | null }; approval: { status: string; note: string | null } | null }>('/media/' + want).then(async (r) => {
        const s = r.piece.data.facts?.key ? await getSource(r.piece.data.facts.key, r.piece.data.facts.listing) : null;
        if (!on) return;
        setSrc(s); setM({ ...r.piece.data, facts: s ? { ...s.facts, beds: r.piece.data.facts?.beds ?? s.facts.beds } : r.piece.data.facts }); setId(want); setSt({ status: r.piece.status, planned: r.piece.planned_on, note: r.approval?.status === 'sent_back' ? r.approval.note : null }); setSaved('Kept in the Library'); past.current = []; next.current = [];
      }, (e) => on && setProblem(e instanceof Error ? e.message : 'It did not load.'));
    } else if (home) {
      void getSource(home, listing).then((s) => { if (!on) return; setSrc(s); setM(lead(makes.current(s), s)); setId(null); setSt({ status: 'new', planned: null, note: null }); setSaved('Made just now, not kept yet'); past.current = []; next.current = []; }, (e) => on && setProblem(e instanceof Error ? e.message : 'It did not load.'));
    } else if (!needsHome) { setSrc(null); setM(makes.current(null)); setId(null); setSt({ status: 'new', planned: null, note: null }); }
    return () => { on = false; };
  }, [want, home, listing]); // eslint-disable-line react-hooks/exhaustive-deps
  // Opened with one picture in mind (from the Library or the photos): it goes first.
  const lead = (x: Media, s: Source): Media => { const p = s.pics.find((k) => k.src === q.get('p')); return p && x.kind !== 'text' ? { ...x, pics: [{ src: p.src, label: p.label }, ...x.pics.filter((k) => k.src !== p.src)].slice(0, 8) } : x; };
  const live = useRef({ m, id }); live.current = { m, id };
  const timer = useRef<number>(), dirty = useRef(false);
  const write = useCallback(async () => {
    const { m: now, id: at } = live.current; if (!now || !at || !dirty.current) return; dirty.current = false;
    try { const r = await api<{ status: string }>('/media/' + at, { method: 'PATCH', body: { data: now, title: titleOf(now) } }); setSt((o) => ({ ...o, status: r.status })); setSaved('Kept in the Library'); refresh(); } catch (e) { dirty.current = true; setSaved('Not kept: ' + (e instanceof Error ? e.message : 'try again')); }
  }, []);
  const later = () => { if (!live.current.id) return; dirty.current = true; setSaved('Keeping…'); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => void write(), 700); };
  const set: Draft['set'] = (p) => setM((o) => { if (!o) return o; const n = { ...o, ...(typeof p === 'function' ? p(o) : p) }; past.current = [...past.current.slice(-40), o]; next.current = []; live.current.m = n; later(); return n; });
  const step = (a: typeof past, b: typeof next) => () => { const x = a.current.pop(); if (!x || !m) return; b.current.push(m); live.current.m = x; setM(x); later(); tick((n) => n + 1); };
  const keep = async (title?: string): Promise<string | null> => {
    if (!live.current.m) return null;
    if (live.current.id) { window.clearTimeout(timer.current); await write(); return live.current.id; }
    setBusy(true);
    try { const r = await api<{ id: string }>('/media', { body: { data: live.current.m, title: title ?? titleOf(live.current.m) } }); setId(r.id); live.current.id = r.id; setSt((o) => ({ ...o, status: 'draft' })); setSaved('Kept in the Library'); refresh(); const n = new URLSearchParams(q); n.set('id', r.id); n.delete('home'); n.delete('listing'); setQ(n, { replace: true }); return r.id; } catch (e) { say(e instanceof Error ? e.message : 'It was not kept.'); return null; } finally { setBusy(false); }
  };
  const act = async (path: string, body: object, done: (r: { status?: string }) => void) => { const at = await keep(); if (!at) return; setBusy(true); try { done(await api('/media/' + at + path, { body })); refresh(); } catch (e) { say(e instanceof ApiError || e instanceof Error ? e.message : 'That did not work.'); } finally { setBusy(false); } };
  return {
    src, m, id, status: st.status, planned: st.planned, note: st.note, busy, problem, saved, check: useMemo(() => (m ? checkMedia(src ? { ...m, brand: src.brand } : m) : null), [m, src]),
    set, undo: step(past, next), redo: step(next, past), canUndo: past.current.length > 0, canRedo: next.current.length > 0, keep,
    ask: () => act('/ask', {}, (r) => { setSt((o) => ({ ...o, status: r.status === 'ok' && o.planned ? 'planned' : r.status ?? 'waiting_ok', note: null })); say(r.status === 'ok' ? 'OK given. Download it and post it.' : 'Sent to the CEO. The answer shows on the workbench.'); }),
    plan: (day) => act('/plan', { on: day }, () => { setSt((o) => ({ ...o, planned: day, status: day && o.status === 'ok' ? 'planned' : !day && o.status === 'planned' ? 'ok' : o.status })); say(day ? `Planned for ${date(day)}.` : 'Taken off the plan.'); }),
    posted: (where) => act('/posted', { where }, () => { setSt((o) => ({ ...o, status: 'posted' })); say('Marked as posted.'); }),
    back: async () => { if (!id) return; await api('/pieces/' + id + '/back', { body: {} }).then(() => { setSt((o) => ({ ...o, status: 'draft' })); refresh(); }, (e) => say(e.message)); },
    decide: async (ok, note) => { if (!id) return; await api('/pieces/' + id + '/ok', { body: ok ? {} : { back: true, note } }).then(() => { setSt((o) => ({ ...o, status: ok ? (o.planned ? 'planned' : 'ok') : 'draft', note: ok ? null : note ?? null })); refresh(); say(ok ? 'OK given.' : 'Sent back with your note.'); }, (e) => say(e.message)); },
    pick: (s) => { const n = new URLSearchParams(q); n.delete('id'); if (s.home) n.set('home', s.home); if (s.listing) n.set('listing', s.listing); else n.delete('listing'); setQ(n); },
    reset: (x) => { setM(x); live.current.m = x; later(); }, reread: () => { if (m?.facts?.key) void getSource(m.facts.key, m.facts.listing, true).then((s) => { setSrc(s); setM((o) => (o ? { ...o, facts: s.facts } : o)); }); },
  };
}
const titleOf = (m: Media) => { const f = m.facts, s = m.subject; const about = s.type === 'area' ? s.area : s.type === 'number' ? mon(m.brief?.month ? m.brief.month + '-01' : null) || 'the market' : f ? f.name : ''; return `${s.type === 'sold' ? 'Just sold' : KIND[m.kind]}${about ? ' · ' + about : ''}`; };
export const blank = (kind: Kind, s: Source | null, tone: Tone = 'Plain'): Media => ({ v: 1, kind, subject: { type: 'listing', key: s?.facts.key, listing: s?.facts.listing }, facts: s?.facts ?? null, brand: s?.brand ?? ({ name: '', mark: 'A', logo: null, colour: '#0F766E', on_dark: '#14B8A6', office: null, trade: null, phone: null, web: null, fee_pct: 2, rights: {} } as Brand), look: 'picture', tone, head: s ? heads(s.facts)[0] : '', sub: '', a: 'Outside.', b: 'Inside.', caption: s ? caption(s.facts, tone, 'picture', s.brand) : '', pics: (s?.pics ?? []).slice(0, 8).map((p) => ({ src: p.src, label: p.label })), show: { rating: true, facts: true, price: true } });

// --- what a post can be about, besides a listing ---------------------------------------------------------

export { areaContent, areaPics, contentOf, numberContent, soldContent };

// --- the parts on the screen -----------------------------------------------------------------------------

export function Art({ w, h, m, draw, extra, style, cls = '', onClick, label, scale = 1 }: { w: number; h: number; m: Media; draw: (g: G, w: number, h: number, p: Pics) => void; extra?: string[]; style?: React.CSSProperties; cls?: string; onClick?: () => void; label?: string; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), fn = useRef(draw); fn.current = draw;
  const key = JSON.stringify([m, extra, w, h, scale]);
  useEffect(() => {
    let on = true;
    void gather(m, extra).then((p) => { const c = ref.current; if (!on || !c) return; const k = Math.min(1, ((c.clientWidth || 300) * Math.min(2, window.devicePixelRatio || 1) * 1.25) / w) * scale; c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); if (g) { g.imageSmoothingQuality = 'high'; fn.current(g, c.width, c.height, p); } });
    return () => { on = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const el = <canvas ref={ref} style={{ display: 'block', width: '100%', aspectRatio: `${w} / ${h}`, ...(onClick ? {} : style) }} {...(label && !onClick ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} className={onClick ? '' : 'art ' + cls} />;
  return onClick ? <button type="button" className={'art ' + cls} style={style} onClick={onClick} aria-label={label}>{el}</button> : el;
}
export const Eh = ({ t, n, act, on }: { t: ReactNode; n?: ReactNode; act?: string; on?: () => void }) => <div className="sl-eh"><h2 className="sl-e">{t}</h2>{act ? <button type="button" className="lnk" onClick={on}>{act}</button> : n && <span>{n}</span>}</div>;
export function Seg<T extends string>({ v, of, on }: { v: T; of: [T, string][]; on: (v: T) => void }) { return <div className="chips tight">{of.map(([id, t]) => <button key={id} type="button" className="wchip" aria-pressed={v === id} onClick={() => on(id)}>{t}</button>)}</div>; }
export const Tones = ({ v, on }: { v: Tone; on: (t: Tone) => void }) => <Seg v={v} on={on} of={[['Warm', 'Warm'], ['Plain', 'Plain'], ['Formal', 'Formal']]} />;
export const Read = ({ rows }: { rows: [string, ReactNode, string][] }) => <ul className="tl-read">{rows.map(([a, b, c]) => <li key={a}><Ic d={T_ICON.lock} s={12} /><span>{a}</span><b>{b}</b><small>{c}</small></li>)}</ul>;

export function HomeCard({ d, change = true }: { d: Draft; change?: boolean }) {
  const [open, setOpen] = useState(false); const f = d.src?.facts, pic = d.src?.pics[0]; if (!f) return null;
  return (
    <>
      <div className="tl-home">{pic ? <img src={pic.src} alt="" /> : <i />}{pic && <em>{pic.label}</em>}<div><b>{f.name}</b><span>{f.ours && f.price ? aed(f.price) : 'Not ours'}{f.rating ? ` · ${f.rating}` : ''}</span></div>{change && <button type="button" className="lnk" onClick={() => setOpen(true)}>Change</button>}</div>
      {(d.src?.listings.length ?? 0) > 1 && <div className="chips tight">{d.src?.listings.map((l) => <button key={l.id} type="button" className="wchip" aria-pressed={f.listing === l.id} onClick={() => d.pick({ home: f.key, listing: l.id })}>{l.unit_type.split(',')[0]} <small>{aed(l.asking_aed).replace('AED ', '')}</small></button>)}</div>}
      {open && <PickHome onClose={() => setOpen(false)} onPick={(home, listing) => { setOpen(false); d.pick({ home, listing }); }} />}
    </>
  );
}
export function PickHome({ onPick, onClose, title = 'Which home is it about?', any = true }: { onPick: (home: string, listing: string | null) => void; onClose: () => void; title?: string; any?: boolean }) {
  const { data } = useStudio(); const [t, setT] = useState(''); const q = t.trim().toLowerCase();
  const ours = (data?.listings ?? []).filter((l) => !q || l.name.toLowerCase().includes(q)), rest = any && q ? (data?.buildings ?? []).filter((b) => b.name.toLowerCase().includes(q)).slice(0, 14) : [];
  const pic = (k: string) => data?.buildings.find((b) => b.key === k)?.picture?.src;
  return <Dlg title={title} onClose={onClose} wide={620}><input className="sl-in" style={{ width: '100%' }} autoFocus type="search" placeholder={any ? 'One of our listings, or any building' : 'Name of a listing'} value={t} onChange={(e) => setT(e.target.value)} aria-label="Name of a building" /><div className="tl-list">{ours.map((l) => <button key={l.id} type="button" className="sl-row" onClick={() => onPick(l.building_key, l.id)}>{pic(l.building_key) ? <img src={pic(l.building_key)} alt="" /> : <i className="nop" />}<span><b>{l.name}</b><small>Our listing · {l.unit_type} · {aed(l.asking_aed)}</small></span></button>)}{rest.map((b) => <button key={b.key} type="button" className="sl-row" onClick={() => onPick(b.key, null)}>{b.picture ? <img src={b.picture.src} alt="" /> : <i className="nop" />}<span><b>{b.name}</b><small>{b.area}</small></span></button>)}{!ours.length && !rest.length && <p className="sl-n">{q ? 'Nothing by that name.' : 'No listings yet. Type the name of a building.'}</p>}</div></Dlg>;
}
// A photo from the person's computer or phone, made smaller here and kept with the building.
export async function upload(f: File, o: { building?: string; kind?: 'photo' | 'plan' | 'logo' }): Promise<Pic | null> {
  try {
    const bm = await createImageBitmap(f, { imageOrientation: 'from-image' }); const k = Math.min(1, (o.kind === 'logo' ? 800 : 2400) / Math.max(bm.width, bm.height)), c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d')?.drawImage(bm, 0, 0, c.width, c.height);
    const keep = o.kind === 'logo' || f.type === 'image/png', data = c.toDataURL(keep ? 'image/png' : 'image/jpeg', 0.86); const name = f.name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ').slice(0, 60) || 'Our photo';
    const r = await api<{ id: string; src: string }>('/pictures', { body: { building_key: o.building, kind: o.kind ?? 'photo', name, data, w: c.width, h: c.height } }); forget();
    return { src: r.src, label: o.kind === 'plan' ? 'Floor plan' : 'Our photo', name, id: r.id, own: true };
  } catch (e) { say(e instanceof Error && e.message ? e.message : 'That picture could not be read.'); return null; }
}
export const AddPic = ({ on, building, kind, children, cls = 'add', multi }: { on: (p: Pic) => void; building?: string; kind?: 'photo' | 'plan' | 'logo'; children?: ReactNode; cls?: string; multi?: boolean }) => <label className={cls}>{children ?? <Ic d={P.plus} />}<input type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple={multi} hidden onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; void (async () => { for (const f of l) { const p = await upload(f, { building, kind }); if (p) on(p); } })(); }} /></label>;
// The pictures of the home. The numbers say which picture stands first, second, third.
export function Tray({ d, max = 8 }: { d: Draft; max?: number }) {
  const { m, src } = d; if (!m || !src) return null; const all = [...src.pics.filter((p) => !m.pics.some((q) => q.src === p.src) || true), ...m.pics.filter((q) => !src.pics.some((p) => p.src === q.src)).map((q) => ({ ...q, name: q.label }))];
  return <div className="tl-tray">{all.map((p) => { const i = m.pics.findIndex((q) => q.src === p.src); return <button key={p.src} type="button" title={`${p.name} · ${p.label}`} aria-label={`${p.name}${i >= 0 ? `, picture ${i + 1}` : ''}`} aria-pressed={i >= 0} onClick={() => d.set((o) => ({ pics: i === 0 && o.pics.length > 1 ? [...o.pics.slice(1)] : i > 0 ? [o.pics[i], ...o.pics.filter((_, k) => k !== i)] : [{ src: p.src, label: p.label }, ...o.pics].slice(0, max) }))}><img src={p.src} alt="" loading="lazy" />{i >= 0 && <em>{i + 1}</em>}</button>; })}<AddPic building={src.facts.key} multi on={(p) => { d.set((o) => ({ pics: [{ src: p.src, label: p.label }, ...o.pics].slice(0, max) })); d.reread(); }} /></div>;
}

export function CheckBox({ c, more }: { c: Check | null; more?: boolean }) {
  const [open, setOpen] = useState(!!more); if (!c) return null; const n = c.hold.length;
  return (
    <div className="sl-check tl-check">
      <button type="button" className={n ? 'bad' : c.note.length ? 'warn' : 'good'} aria-expanded={open} onClick={() => setOpen(!open)}><b>{n ? `${n} thing${n > 1 ? 's' : ''} hold${n > 1 ? '' : 's'} it back` : c.note.length ? 'One rule to confirm' : 'Nothing holds it back'}</b><span>{open ? 'Hide' : 'See'}</span></button>
      {open && <ul>{c.hold.map((x) => <li key={x} className="h">{x}</li>)}{c.note.map((x) => <li key={x} className="n">{x}</li>)}{c.ok.map((x) => <li key={x}>{x}</li>)}</ul>}
      {!open && n > 0 && <p className="sl-n x">{c.hold[0]}</p>}
    </div>
  );
}
export function Caption({ d, again }: { d: Draft; again: () => void }) {
  if (!d.m) return null;
  return <><div className="sl-eh"><h2 className="sl-e">Caption</h2><span className="row2"><button type="button" className="lnk" onClick={again}>Rewrite</button><button type="button" className="lnk" onClick={async () => say((await copyText(d.m?.caption ?? '')) ? 'The caption is copied.' : 'The browser did not let me copy.')}>Copy</button></span></div><textarea className="tl-text" rows={9} value={d.m.caption} onChange={(e) => d.set({ caption: e.target.value })} aria-label="Caption" /></>;
}
// The way out: the CEO's OK, then the files, then “it is posted”.
export function Out({ d, files, name }: { d: Draft; files: () => Promise<void>; name: string }) {
  const { portal } = usePortal(); const ceo = portal.me.role === 'ceo', [busy, setBusy] = useState(false); const hold = (d.check?.hold.length ?? 0) > 0, s = d.status;
  const get = async () => { setBusy(true); try { await files(); } catch (e) { say(e instanceof Error ? e.message : 'The files were not made.'); } finally { setBusy(false); } };
  return (
    <div className="tl-out">
      {d.note && <p className="sl-n x">Sent back: “{d.note}”</p>}
      {['new', 'draft', 'put_away'].includes(s) && <button type="button" className="cta full" disabled={hold || d.busy} onClick={() => void d.ask()}>{ceo ? 'Give the OK' : 'Ask for the CEO’s OK'} <Ic d={P.arrow} /></button>}
      {s === 'waiting_ok' && <><p className="sl-n">It waits for the CEO’s OK.</p>{ceo ? <><button type="button" className="cta full" disabled={d.busy || hold} onClick={() => void d.decide(true)}>Give the OK <Ic d={P.tick} /></button><form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); const t = String(new FormData(e.currentTarget).get('n')).trim(); if (t) void d.decide(false, t); }}><input name="n" className="tl-in" style={{ fontWeight: 400 }} placeholder="Or send it back, and say why" aria-label="Why it goes back" /><button className="btn sm">Send back</button></form></> : <button type="button" className="btn" onClick={() => void d.back()}>Take it back to change it</button>}</>}
      {['ok', 'planned', 'posted'].includes(s) && <><button type="button" className="cta full" disabled={busy} onClick={() => void get()}>{busy ? 'Making the files…' : `Download ${name}`} <Ic d={T_ICON.down} /></button>{s !== 'posted' ? <button type="button" className="btn" onClick={() => void d.posted()}>I posted it</button> : <p className="sl-n y">Posted.</p>}</>}
      <p className="sl-n c">{['new', 'draft'].includes(s) ? 'Then download it and copy the caption. Atlas posts nothing by itself.' : s === 'posted' ? 'New leads show in the Desk.' : 'Post it from your own app.'}</p>
    </div>
  );
}
export const planDay = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function Week({ d }: { d: Draft }) {
  const { data } = useStudio(); const { d: desk } = useDesk(); const [at, setAt] = useState(0); if (!desk) return null;
  const wd = (new Date(desk.today + 'T00:00:00Z').getUTCDay() + 6) % 7, mon0 = planDay(desk.today, (wd > 4 ? 7 : 0) - wd + at * 7), days = Array.from({ length: 7 }, (_, i) => planDay(mon0, i));
  const by = (x: string) => (data?.pieces ?? []).filter((p) => (p as PieceRow & { planned_on?: string }).planned_on === x && p.id !== d.id && p.status !== 'put_away');
  const st: Record<string, [string, string]> = { planned: ['OK given', 'good'], ok: ['OK given', 'good'], waiting_ok: ['With the CEO', 'wt'], draft: ['Needs the OK', 'nd'], posted: ['Posted', 'good'] };
  return (
    <section className="wb-p tl-week" aria-label="The plan"><div className="tl-wk"><b>{at === 0 ? (wd > 4 ? 'Next week' : 'This week') : at > 0 ? `In ${at} week${at > 1 ? 's' : ''}` : 'Earlier'}</b><span><button type="button" className="rb sm" aria-label="The week before" onClick={() => setAt(at - 1)}><Ic d={P.back} /></button><button type="button" className="rb sm" aria-label="The week after" onClick={() => setAt(at + 1)}><Ic d={P.next} /></button></span></div>
      {days.map((x) => { const mine = d.planned === x, l = by(x), n = Number(x.slice(8)); return <button key={x} type="button" className={'tl-day' + (mine ? ' on' : '')} disabled={x < desk.today} aria-pressed={mine} title={mine ? 'Take it off this day' : 'Put this one here'} onClick={() => void d.plan(mine ? null : x)}><span className="i">{mine ? <Ic d={P.tick} /> : l[0] ? ((l[0] as PieceRow & { cover?: string }).cover ? <img src={(l[0] as PieceRow & { cover?: string }).cover} alt="" /> : <Ic d={P.posts} />) : <Ic d={P.plus} />}</span><span className="t"><b>{DAY[new Date(x).getUTCDay()]} {n}</b>{mine ? <small className="v">This one</small> : l.length ? <small>{l.length > 1 ? `${l.length} pieces` : l[0].title.replace(/^\w+ · /, '')}</small> : null}{!mine && l[0] && <small className={st[l[0].status]?.[1]}>{st[l[0].status]?.[0]}</small>}</span></button>; })}
    </section>
  );
}
export function ToolPage({ title, trail, d, tabs, right, left, children, aside, week, act }: { title: string; trail?: ReactNode; d: Draft; tabs?: ReactNode; right?: ReactNode; left: ReactNode; children: ReactNode; aside: ReactNode; week?: boolean; act?: ReactNode }) {
  const f = d.src?.facts;
  return (
    <Frame mood="studio" title={title}>
      <div className="st3 sl tl">
        <Head trail={trail ?? <><Link to="/studio">Workbench</Link> / {f && (!d.m || d.m.subject.type === 'listing') && <><Link to={'/studio/building/' + f.key}>{f.short}</Link> / </>}<b>{title}</b></>} tabs={tabs}>
          <span className="sl-saved">{d.saved}</span>{right}
          {act}
          {d.m && d.status === 'new' && <button type="button" className="btn sm" disabled={d.busy} onClick={() => void d.keep().then((x) => x && say('Kept in the Library.', { label: 'Open the Library', href: '/studio/library' }))}>Keep it</button>}
          <button type="button" className="rb sm" aria-label="Undo" disabled={!d.canUndo} onClick={d.undo}><Ic d={P.undo} /></button><button type="button" className="rb sm" aria-label="Redo" disabled={!d.canRedo} onClick={d.redo}><Ic d={P.redo} /></button>
        </Head>
        {!d.m ? <Wait title={d.problem ? 'It did not open' : undefined}>{d.problem ?? 'Opening…'}</Wait> : <><div className="tl-grid"><section className="wb-p sl-pad tl-l">{left}</section><section className="wb-p sl-canvas tl-c">{children}</section><section className="wb-p sl-pad tl-r">{aside}</section></div>{week && <Week d={d} />}</>}
      </div>
    </Frame>
  );
}
