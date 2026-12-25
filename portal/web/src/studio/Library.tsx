import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { bitText, listingText, type Media } from '../../../shared/media';
import type { Piece } from '../../../shared/piece';
import { cnt, useDesk } from '../desk/data';
import { api, day } from '../lib/api';
import { usePortal } from '../lib/portal';
import { refresh, say, useStudio, type PieceRow, type StudioData } from '../lib/store';
import { Frame, Wait } from '../shell/Frame';
import { drawBrief, drawPage, drawPost, drawScene } from './art';
import { evText, when } from './events';
import { Head, Ic, P, PageView } from './kit';
import { AddPic, Art, contentOf, Eh, PickHome, Seg } from './tool';
import { stateOf } from './Workbench';

// The Library: everything that was made, every picture, and the way back into each.

type Row = PieceRow & { planned_on?: string | null; cover?: string | null; head?: string | null; look?: string | null };
const TOOL: Record<string, string> = { post: 'posts', reel: 'reel', brochure: 'brochure', text: 'text', brief: 'brief' };
export const pieceLink = (p: { id: string; kind: string; status?: string; buyer_id?: string | null }) => (TOOL[p.kind] && !(p.kind === 'brief' && p.buyer_id) ? `/studio/${TOOL[p.kind]}?id=${p.id}${p.kind === 'post' ? '&open=1' : ''}` : p.kind === 'brief' ? '/studio/piece/' + p.id : p.status === 'draft' ? ((p as Row).asked === 'sent_back' ? '/studio/send/' : '/studio/edit/') + p.id : p.status === 'waiting_ok' ? '/studio/send/' + p.id : '/studio/piece/' + p.id);
export function OpenPiece() { const { id = '' } = useParams(); const { data, problem } = useStudio(); const p = data?.pieces.find((x) => x.id === id); if (!data) return <Frame mood="studio" title="Opening"><Wait>{problem ?? 'Opening…'}</Wait></Frame>; return p ? <Navigate replace to={pieceLink(p)} /> : <Frame mood="studio" title="Not here"><Wait title="Not here">It was put away, or it belongs to another agent. <Link className="lnk" to="/studio/library">The Library</Link></Wait></Frame>; }
// --- a piece, drawn small as it is ---------------------------------------------------------------------------

const phoneLike = (k: string) => ['proposal', 'comparison', 'offer'].includes(k);
function Thumb({ p, x }: { p: Row; x: unknown }) {
  const m = x as Media | undefined;
  if (!x) return <i className="nop">{NAMES[p.kind] ?? p.kind}</i>;
  if (phoneLike(p.kind)) return <span className="th-ph" {...{ inert: '' }}><PageView piece={x as Piece} /></span>; // a picture of the page: its own buttons are not for here
  if (!m) return null;
  if (p.kind === 'post') return <Art w={1080} h={1350} m={m} draw={(g, w, h, i) => drawPost(g, w, h, m, contentOf(m), i)} />;
  if (p.kind === 'reel') { const s = m.scenes?.[0]; return <Art w={1080} h={1350} m={m} draw={(g, w, h, i) => (s ? drawScene(g, w, h, s, 0.6, m, contentOf(m), i) : drawPost(g, w, h, m, contentOf(m), i))} />; }
  if (p.kind === 'brochure') return <Art w={1240} h={1550} m={m} draw={(g, w, h, i) => drawPage(g, w, h, 'cover', [1, 5], m, i, { plan: null, map: null, link: null, photo: null })} />;
  if (p.kind === 'brief') return <Art w={1240} h={1550} m={m} draw={(g, w, h, i) => drawBrief(g, w, h, m, i, null, null)} />;
  return <span className="tl-paper mini th-tx"><b>{m.title}</b>{m.text ?? (m.facts ? bitText(listingText(m.facts, m.len ?? 'medium', m.tone)) : '')}</span>;
}
const NAMES: Record<string, string> = { proposal: 'Proposal', comparison: 'Comparison', offer: 'Price offer', post: 'Post', reel: 'Reel', brochure: 'Brochure', text: 'Listing text', brief: 'Market brief' };
const about = (p: Row) => p.buyer ?? (p.title.split(' · ')[1] || p.owner);
const badge = (p: Row): [string, string] => (p.waiting ? ['a question', 'hot'] : p.status === 'waiting_ok' ? ['needs the OK', 'hot'] : p.status === 'draft' ? (p.asked === 'sent_back' ? ['sent back', 'hot'] : ['draft', '']) : p.status === 'posted' ? ['out', 'g'] : ['ok', 'planned'].includes(p.status) ? ['OK given', 'g'] : p.status === 'put_away' ? ['put away', ''] : p.opens ? [`opened ${p.opens}×`, 'g'] : ['not opened', '']);
type Lib = Record<string, unknown>;
type One = { versions: { version: number; frozen_at: string; share_token: string; share_open: boolean }[]; events: Parameters<typeof evText>[0][]; approval: { status: string; note: string | null; asked_by: string } | null };
const dub = (iso: string) => new Date(Date.parse(iso) + 4 * 36e5).toISOString().slice(0, 10);

function Pieces({ data }: { data: StudioData }) {
  const nav = useNavigate(), { portal } = usePortal(), { d: desk } = useDesk();
  const [lib, setLib] = useState<Lib>({}), [need, setNeed] = useState<string[]>([]), [kinds, setKinds] = useState<string[]>(['buyer', 'listing', 'market']), [mine, setMine] = useState<'all' | 'me'>('all'), [q, setQ] = useState(''), [by, setBy] = useState<'new' | 'home' | 'buyer' | 'worked'>('new'), [away, setAway] = useState(false), [at, setAt] = useState<string | null>(null), [one, setOne] = useState<{ id: string; r: One } | null>(null);
  const all = data.pieces as Row[], stamp = all.map((p) => p.id + p.updated_at + p.status).join();
  useEffect(() => { void api<{ data: Lib }>('/library').then((r) => setLib(r.data), () => {}); }, [stamp]);
  const today = desk?.today ?? dub(new Date().toISOString());
  // “Old”: the listing's price or size changed after the piece was made, and it still shows the first one.
  const old = (p: Row) => { const f = (lib[p.id] as Media | undefined)?.facts, l = data.listings.find((x) => x.id === f?.listing); return !!(f?.listing && p.status !== 'put_away' && l && (l.asking_aed !== f.price || (l.size_ft2 && l.size_ft2 !== f.size))); };
  const NEED: [string, string, (p: Row) => boolean][] = [['ask', 'A question waits', (p) => p.waiting > 0], ['ok', 'Needs the OK', (p) => p.status === 'waiting_ok'], ['back', 'Sent back', (p) => p.status === 'draft' && p.asked === 'sent_back'], ['cold', 'Not opened, 5 days', (p) => p.status === 'sent' && !p.opens && !!p.sent_at && Date.parse(today) - Date.parse(dub(p.sent_at)) >= 5 * 864e5], ['old', 'An old price in it', old]];
  const live = all.filter((p) => (p.status === 'put_away') === away), word = q.trim().toLowerCase();
  const rows = live.filter((p) => kinds.includes(p.audience) && (!need.length || need.some((n) => NEED.find((x) => x[0] === n)?.[2](p))) && (mine === 'all' || p.owner_id === portal.me.id) && (p.title + (p.buyer ?? '') + p.owner + (p.head ?? '')).toLowerCase().includes(word));
  const homeName = (p: Row) => data.buildings.find((b) => b.key === p.building_keys[0])?.short ?? 'The market';
  const groups: [string, string, Row[]][] = [], into = (t: string, s: string, p: Row) => { const g = groups.find((x) => x[0] === t); if (g) g[2].push(p); else groups.push([t, s, [p]]); };
  for (const p of by === 'worked' ? [...rows].sort((a, b) => b.opens + b.waiting * 3 - a.opens - a.waiting * 3) : rows) {
    const n = Math.round((Date.parse(today) - Date.parse(dub(p.updated_at))) / 864e5);
    if (by === 'home') into(homeName(p), '', p); else if (by === 'buyer') into(p.buyer ?? 'Not for one buyer', '', p); else if (by === 'worked') into(p.opens ? 'Opened' : 'Not opened yet, or not sent', '', p); else into(n <= 0 ? 'Today' : n < 7 ? 'This week' : 'Earlier', n <= 0 ? day(today) : '', p);
  }
  const it = rows.find((p) => p.id === at) ?? groups[0]?.[2][0] ?? null;
  useEffect(() => { if (it) void api<One>('/pieces/' + it.id).then((r) => setOne({ id: it.id, r }), () => setOne(null)); }, [it?.id, stamp]); // eslint-disable-line react-hooks/exhaustive-deps
  const flip = (l: string[], x: string) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]), r = one && it && one.id === it.id ? one.r : null, ev = (r?.events ?? []).filter((e) => evText(e)).slice(0, 7), nNeed = live.filter((p) => NEED.some((x) => x[2](p))).length;
  const put = () => it && void api(`/pieces/${it.id}/away`, { body: {} }).then(() => { refresh(); say('Put away. You find it under Put away.'); }, (e) => say(e.message));
  return (
    <div className="tl-grid">
      <section className="wb-p sl-pad tl-l"><Eh t="Find" /><input className="tl-in" type="search" style={{ fontWeight: 400 }} placeholder="Home, buyer or word" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search your pieces" />
        <Eh t="Needs you" n={nNeed ? <b className="tl-n">{nNeed}</b> : 'nothing'} /><div className="tl-ticks">{NEED.map(([k, n, f]) => <label key={k}><input type="checkbox" checked={need.includes(k)} onChange={() => setNeed(flip(need, k))} />{n}<small>{live.filter(f).length || ''}</small></label>)}</div>
        <Eh t="Kind" /><div className="tl-ticks">{[['buyer', 'For a buyer'], ['listing', 'For a listing'], ['market', 'For the market']].map(([k, n]) => <label key={k}><input type="checkbox" checked={kinds.includes(k)} onChange={() => setKinds(flip(kinds, k))} />{n}<small>{live.filter((p) => p.audience === k).length || ''}</small></label>)}</div>
        <Eh t="Made by" /><Seg v={mine} on={setMine} of={[['all', 'Everyone'], ['me', 'Me']]} /><button type="button" className="lnk" style={{ alignSelf: 'flex-start' }} onClick={() => setAway(!away)}>{away ? 'Back to the pieces' : `Put away, ${all.filter((p) => p.status === 'put_away').length}`}</button>
        <p className="sl-n" style={{ marginTop: 'auto' }}>A buyer’s pieces are seen by that buyer’s agent and the CEO only.</p></section>
      <section className="wb-p sl-canvas tl-c"><div className="tl-top"><h1>{away ? 'Put away' : 'Everything'}</h1><p>{rows.length} piece{rows.length === 1 ? '' : 's'}</p><Seg v={by} on={setBy} of={[['new', 'Newest'], ['home', 'Home'], ['buyer', 'Buyer'], ['worked', 'What worked']]} /></div>
        {groups.map(([t, s, l]) => <div key={t}><p className="tl-gh"><b>{t}</b>{s}</p><div className="tl-lib">{l.map((p) => { const [bt, bc] = badge(p); return <figure key={p.id} className={it?.id === p.id ? 'on' : ''}><button type="button" aria-label={p.title} aria-pressed={it?.id === p.id} onClick={() => setAt(p.id)} onDoubleClick={() => nav(pieceLink(p))}><Thumb p={p} x={lib[p.id]} /><em className={bc}>{bt}</em></button><figcaption><b>{NAMES[p.kind]}</b>{about(p)}</figcaption></figure>; })}</div></div>)}
        {!rows.length && <Wait title={live.length ? 'Nothing here' : 'Nothing made yet'}>{live.length ? 'Try another list.' : <>What you make is kept here, with every version that was sent. <Link to="/studio/create" className="lnk">Make the first one</Link></>}</Wait>}</section>
      <section className="wb-p sl-pad tl-r">{it ? <><Eh t="The one you picked" /><h2 className="tl-big" style={{ fontSize: 22, lineHeight: '28px', margin: 0 }}>{NAMES[it.kind]}</h2><p className="sl-n" style={{ margin: 0 }}>{[it.buyer, homeName(it)].filter(Boolean).join(' · ')}<br />made by {it.owner}</p>
        <ul className="tl-story">{ev.map((e) => <li key={e.id} className={['question', 'reply', 'viewing', 'changed'].includes(e.kind) && it.waiting ? 'w' : ''}><time>{when(e.at)}</time><span>{evText(e)}</span></li>)}</ul>
        <ul className="tl-read"><li><span>State</span><b>{stateOf(it)}</b></li>{r && r.versions.length > 0 && <li><span>Versions</span><b>{r.versions.length}</b></li>}{it.sent_at && <li><span>Numbers</span><b>of {day(it.sent_at)}</b><small>frozen</small></li>}{it.planned_on && <li><span>Planned</span><b>{day(it.planned_on)}</b></li>}</ul>
        {old(it) && <p className="sl-n x">The listing’s price or size changed after this was made. Open it: it reads the new one.</p>}{r?.approval?.status === 'sent_back' && it.status === 'draft' && <p className="sl-n x">Sent back: “{r.approval.note}”</p>}
        <div className="tl-out"><button type="button" className="cta full" onClick={() => nav(pieceLink(it))}>{it.waiting ? 'Answer it' : it.status === 'waiting_ok' && portal.me.role === 'ceo' ? 'Look and give the OK' : 'Open it'} <Ic d={P.arrow} /></button>{phoneLike(it.kind) && <button type="button" className="btn" onClick={() => nav(`/studio/create?kind=${it.kind}&home=${it.building_keys.join(',')}`)}>Copy for another buyer</button>}{!['waiting_ok', 'put_away'].includes(it.status) && <button type="button" className="lnk" onClick={put}>Put it away</button>}{phoneLike(it.kind) && it.buyer && <p className="sl-n c">{it.buyer.split(' ')[0]}’s own details do not go along.</p>}</div></> : <p className="sl-n">Pick a piece to see its story.</p>}</section>
    </div>
  );
}
type Pics = { pictures: { id: string; src: string; name: string; kind: string; building: string | null; building_key: string | null }[]; books: { key: string; name: string; area: string; developer: string | null; pictures: { src: string; label: string; name: string }[] }[] };
const SHOWS: [string, string, RegExp][] = [['all', 'All', /./], ['out', 'Outside', /tower|building|street|fa[cç]ade|podium|entrance|air|night|day|outside|skyline|island|promenade|park/i], ['in', 'Inside', /living|bed|kitchen|bath|lobby|gym|inside|room|dining|show home/i], ['water', 'Water', /pool|marina|beach|water|creek|bay|canal|boat|lagoon/i]];
type Shot = { src: string; label: string; name: string; home: string; key: string | null; own: boolean; by: string };
function Pictures() {
  const nav = useNavigate(), { data } = useStudio(), [d, setD] = useState<Pics | null>(null), [q, setQ] = useState(''), [n, setN] = useState(24), [add, setAdd] = useState<string | null>(null), [ask, setAsk] = useState(false), [from, setFrom] = useState<string[]>(['book', 'own']), [shows, setShows] = useState('all'), [at, setAt] = useState<string | null>(null), [dim, setDim] = useState<[number, number] | null>(null), [use, setUse] = useState(false), [first, setFirst] = useState<'ours' | 'all'>('ours');
  const load = () => api<Pics>('/pictures').then(setD, (e) => say(e.message)); useEffect(() => { void load(); }, []);
  const mine = new Set((data?.listings ?? []).map((l) => l.building_key)), word = q.trim().toLowerCase(), re = SHOWS.find((x) => x[0] === shows)?.[2] ?? /./;
  const homes = (d?.books ?? []).map((b) => ({ key: b.key, name: b.name, developer: b.developer, pics: [...(d?.pictures ?? []).filter((p) => p.building_key === b.key && from.includes('own')).map((p): Shot => ({ src: p.src, label: 'Our photo', name: p.name, home: b.name, key: b.key, own: true, by: 'our own' })), ...(from.includes('book') ? b.pictures.map((p): Shot => ({ ...p, home: b.name, key: b.key, own: false, by: b.developer ? `from ${b.developer}’s project book` : 'from the project book' })) : [])].filter((p) => (shows === 'all' || re.test(p.name)) && (!word || (b.name + b.area + p.name).toLowerCase().includes(word))) })).filter((b) => b.pics.length).sort((x, y) => (first === 'ours' ? Number(mine.has(y.key)) - Number(mine.has(x.key)) : 0) || y.pics.length - x.pics.length);
  const all = homes.flatMap((h) => h.pics), it = all.find((p) => p.src === at) ?? all[0] ?? null, used = (data?.pieces as Row[] | undefined)?.filter((p) => it && p.cover === it.src) ?? [];
  useEffect(() => { setDim(null); if (!it) return; const i = new Image(); i.onload = () => setDim([i.naturalWidth, i.naturalHeight]); i.src = it.src; }, [it?.src]);
  if (!d) return <Wait />;
  const nb = d.books.reduce((k, b) => k + b.pictures.length, 0), to = (t: string) => nav(`/studio/${t}?home=${it?.key ?? ''}&p=${encodeURIComponent(it?.src ?? '')}`), devs = [...new Set(homes.filter((h) => mine.has(h.key)).map((h) => h.developer).filter(Boolean))].slice(0, 4) as string[];
  const drop = () => it?.own && void api('/pictures/' + it.src.split('/').pop(), { method: 'DELETE' }).then(() => { void load(); say('Deleted.'); }, (e) => say(e.message));
  return (
    <div className="tl-grid">
      <section className="wb-p sl-pad tl-l"><Eh t="Find" /><input className="tl-in" type="search" style={{ fontWeight: 400 }} placeholder="Pool, tower, marina" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the pictures" />
        <Eh t="From" /><div className="tl-ticks">{[['book', 'Project books', nb], ['own', 'Our own photos', d.pictures.length]].map(([k, l, c]) => <label key={k}><input type="checkbox" checked={from.includes(String(k))} onChange={() => setFrom(from.includes(String(k)) ? from.filter((x) => x !== k) : [...from, String(k)])} />{l}<small>{c}</small></label>)}</div>
        <Eh t="What it shows" /><Seg v={shows} on={setShows} of={SHOWS.map(([k, l]): [string, string] => [k, l])} />
        {!!devs.length && <><Eh t="The right to use them" /><ul className="tl-read">{devs.map((x) => <li key={x}><span>{x}</span><small style={{ color: '#fde68a' }}>to confirm</small></li>)}</ul></>}
        <button type="button" className="tl-add" onClick={() => setAsk(true)}><i><Ic d={P.plus} /></i><span><b>Add our own</b><small>photos you took</small></span></button></section>
      <section className="wb-p sl-canvas tl-c"><div className="tl-top"><h1>Pictures</h1><p>{all.length} of {nb + d.pictures.length}, by home.</p><Seg v={first} on={setFirst} of={[['ours', 'Our listings first'], ['all', 'Most pictures']]} /></div>
        {add && <div className="sl-row"><span><b>{d.books.find((b) => b.key === add)?.name ?? 'The building you picked'}</b><small>Your photos join its pictures, first in line.</small></span><AddPic building={add} multi cls="btn sm" on={() => { void load(); say('Your photo is in.'); }}>Pick the photos</AddPic></div>}
        <div className="tl-homes">{homes.slice(0, n).map((h) => <div key={h.key} style={{ flex: `${h.pics.length} 1 ${Math.min(4, h.pics.length) * 172}px`, maxWidth: h.pics.length < 3 ? h.pics.length * 250 : undefined }}><p className="tl-gh"><b>{h.name}</b>{h.pics.length}</p><div>{h.pics.map((p) => <button key={p.src} type="button" aria-label={`${p.name}, ${h.name}`} aria-pressed={it?.src === p.src} onClick={() => setAt(p.src)}><img src={p.src} alt="" loading="lazy" /></button>)}</div></div>)}</div>
        {homes.length > n && <button type="button" className="btn" style={{ alignSelf: 'center' }} onClick={() => setN(n + 24)}>More, {cnt(homes.length - n, 'home')} left</button>}{!homes.length && <p className="sl-n">Nothing by that word.</p>}</section>
      <section className="wb-p sl-pad tl-r">{it ? <><Eh t="The one you picked" /><div className="tl-home"><img src={it.src} alt="" style={{ height: 160 }} /><em>{it.label}</em></div><h2 className="tl-big" style={{ fontSize: 21, lineHeight: '27px', margin: 0 }}>{it.name}</h2><p className="sl-n" style={{ margin: 0 }}>{it.home}, {it.by}</p>
        <ul className="tl-read"><li><span>Size</span><b>{dim ? `${dim[0]} × ${dim[1]}` : '—'}</b></li><li><span>Phone, posts</span><b>{!dim ? '—' : dim[0] >= 1080 ? 'large enough' : 'a little small'}</b></li><li><span>On paper</span><b>{!dim ? '—' : dim[0] >= 2400 ? 'a full page' : dim[0] >= 1200 ? 'half a page' : 'too small'}</b></li><li><span>Leads in</span><b>{used.length} piece{used.length === 1 ? '' : 's'}</b></li></ul>
        <div className="tl-out">{use ? <div className="tl-opts">{[['posts', 'A post'], ['brochure', 'The brochure'], ['reel', 'A reel'], ['photos', 'Its shapes and maps']].map(([k, l]) => <button key={k} type="button" onClick={() => to(k)}>{l}<Ic d={P.next} /></button>)}</div> : <button type="button" className="cta full" onClick={() => setUse(true)}>Use it in a piece <Ic d={P.arrow} /></button>}{it.own ? <button type="button" className="btn" onClick={drop}>Delete our photo</button> : <button type="button" className="btn" onClick={() => setAdd(it.key)}>Put our own in its place</button>}<p className="sl-n c">Sent pieces keep the picture they went with.</p></div></> : <p className="sl-n">No picture to show.</p>}</section>
      {ask && <PickHome title="Which home are they of?" onClose={() => setAsk(false)} onPick={(k) => { setAsk(false); setAdd(k); }} />}
    </div>
  );
}
export function Library() {
  const { data, problem } = useStudio(); const [q, setQ] = useSearchParams(); const t = (q.get('t') ?? 'pieces') as 'pieces' | 'pictures';
  if (!data) return <Frame mood="studio" title="Library"><Wait>{problem ?? 'Opening the library…'}</Wait></Frame>;
  return <Frame mood="studio" title="Library"><div className="st3 sl tl"><Head trail={<><Link to="/studio">Workbench</Link> / <b>Library</b></>} tabs={<Seg v={t} on={(x) => setQ(x === 'pieces' ? {} : { t: x }, { replace: true })} of={[['pieces', 'Pieces'], ['pictures', 'Pictures']]} />}><span className="sl-saved">{t === 'pieces' ? `${cnt(data.pieces.filter((p) => p.status !== 'put_away').length, 'piece')}` : 'By home'}</span><Link className="btn sm" to="/studio/pix">PIX styles</Link><Link className="cta sm" to="/studio/create">Make a new one</Link></Head>{t === 'pieces' ? <Pieces data={data} /> : <Pictures />}</div></Frame>;
}
