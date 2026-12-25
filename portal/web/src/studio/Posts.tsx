import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { briefNumbers, caption, goodRating, heads, mon, type Media, type Tone } from '../../../shared/media';
import { aed, full } from '../../../shared/calc';
import { useDesk } from '../desk/data';
import { usePortal } from '../lib/portal';
import { say } from '../lib/store';
import { give, zip } from '../shell/shot';
import { drawPost, gather, LOOKS, looksFor, shot, SIZES } from './art';
import { Ic, P } from './kit';
import { STYLES } from './Pix';
import { areaContent, areaPics, Art, blank, Caption, CheckBox, contentOf, Eh, HomeCard, numberContent, Out, Read, Seg, soldContent, T_ICON, Tones, ToolPage, Tray, useDraft } from './tool';

// Posts: eight ways to show one thing, each in three sizes, with its words, its check and its day.

type About = Media['subject']['type'];
const safe = (s: string) => s.replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim();
export async function postFiles(m: Media, name: string) {
  const c = contentOf(m), p = await gather(m), files: { name: string; body: Blob | string }[] = [];
  for (const [id, [w, h]] of Object.entries(SIZES)) files.push({ name: `${name} ${id}.png`, body: (await shot(w, h, (g) => drawPost(g, w, h, m, c, p))).blob });
  files.push({ name: 'caption.txt', body: m.caption });
  return files;
}
export function Posts() {
  const [q, setQ] = useSearchParams();
  const { portal } = usePortal();
  const { d: desk } = useDesk();
  const d = useDraft((s) => { const b = blank('post', s), x = STYLES.find((k) => k.id === q.get('pix')); return { ...b, look: q.get('look') ?? (x ? 'two' : 'picture'), pics: x ? [...b.pics.slice(0, 1), ...x.pics.map((i) => ({ src: `/pic/${i}.jpg`, label: 'PIX · sample' })), ...b.pics.slice(1)].slice(0, 8) : b.pics }; });
  const open = q.get('open') === '1', setOpen = (v: boolean) => { const n = new URLSearchParams(q); if (v) n.set('open', '1'); else n.delete('open'); setQ(n, { replace: true }); };
  const [group, setGroup] = useState<'all' | 'Picture' | 'Number' | 'Two'>('all');
  const m = d.m, f = m?.facts, c = useMemo(() => (m ? contentOf(m) : null), [m]);
  const about = m?.subject.type ?? 'listing', looks = m && c ? looksFor(c, m) : [], list = looks.filter((l) => group === 'all' || l.group === group), look = looks.find((l) => l.id === m?.look) ?? looks[0];
  const words = (tone: Tone, lookId = m?.look ?? 'picture'): string => { if (!m) return ''; if (about === 'listing' && f) return caption(f, tone, lookId, m.brand); if (about === 'area' && desk) return areaContent(desk, m.subject.area ?? '').caption; if (about === 'number' && desk) return numberContent(desk, m.subject.number ?? 'sales').caption; if (about === 'sold' && desk) return soldContent(desk, m.subject.deal ?? '', m.show.price)?.caption ?? ''; return m.caption; };
  const closed = (desk?.deals ?? []).filter((x) => x.stage === 'closed' && !x.lost_on);
  const turn = (t: About, x: { area?: string; number?: string; deal?: string; price?: boolean } = {}) => {
    if (!m || !desk) return;
    if (t === 'listing' && d.src) return d.set({ ...blank('post', d.src, m.tone), look: 'picture' });
    if (t === 'area') { const a = x.area ?? m.subject.area ?? desk.dubai.areas[0].name, r = areaContent(desk, a); return d.set({ subject: { type: 'area', area: a }, facts: null, content: r.content, head: r.head, caption: r.caption, pics: areaPics(a), look: 'number' }); }
    if (t === 'number') { const n = x.number ?? m.subject.number ?? 'sales', r = numberContent(desk, n); return d.set({ subject: { type: 'number', number: n }, facts: null, content: r.content, head: r.head, caption: r.caption, pics: areaPics('Burj Khalifa'), look: 'bars', brief: { month: desk.dubai.months[desk.dubai.months.length - 1].month, scope: 'Dubai', lead: n, blocks: [], note: '', numbers: [], months: [], areas: [] } }); }
    const id = x.deal ?? m.subject.deal ?? closed[0]?.id, r = id ? soldContent(desk, id, x.price ?? false) : null; if (!r) return say('No closed deal yet. Close one in the Desk first.');
    const pics = desk.homes[r.key]?.pictures.slice(0, 6).map((p) => ({ src: p.src, label: p.label })) ?? []; d.set({ subject: { type: 'sold', deal: id, key: r.key }, facts: null, content: r.content, head: r.head, caption: r.caption, pics: pics.length ? pics : areaPics(desk.homes[r.key]?.area ?? ''), look: 'picture', show: { rating: false, facts: true, price: x.price ?? false } });
  };
  // Asked for from another page: a market number, an area, a sale.
  const asked = useRef(false);
  useEffect(() => { const a = q.get('about') as About | null; if (!asked.current && a && m && desk && d.status === 'new') { asked.current = true; turn(a, { area: q.get('area') ?? undefined, deal: q.get('deal') ?? undefined, number: q.get('number') ?? undefined }); } }, [!!m, !!desk]); // eslint-disable-line react-hooks/exhaustive-deps
  const nextHead = () => { if (!m) return; const l = about === 'listing' && f ? heads(f) : about === 'number' && desk ? briefNumbers(desk.dubai).find((n) => n.id === (m.subject.number ?? 'sales'))?.heads ?? [m.head] : c ? [c.head, c.alt] : [m.head]; d.set({ head: l[(l.indexOf(m.head) + 1) % l.length] }); };
  const more = (id?: string) => { if (!m) return; const l = about === 'listing' && f ? heads(f) : c ? [c.head, c.alt] : [m.head]; d.set((o) => ({ look: id ?? o.look, head: l[(l.indexOf(o.head) + 1) % l.length], pics: o.pics.length > 1 ? [...o.pics.slice(1), o.pics[0]] : o.pics })); };
  const name = safe(`${f?.name ?? m?.subject.area ?? 'Dubai'} ${look?.name ?? 'post'}`);
  const files = async () => { if (!m) return; give(await zip(await postFiles(m, name)), name + '.zip'); };
  const pic = (id: string, w: number, h: number) => (g: Parameters<typeof drawPost>[0], W: number, H: number, p: Parameters<typeof drawPost>[5]) => { if (m && c) drawPost(g, W, H, { ...m, look: id }, c, p); void w; void h; };
  const left = m && (
    <>
      {!open ? <>
        <Eh t="What it is about" />
        <div className="tl-opts">{([['listing', 'A listing', `${desk?.listings.length ?? 0} of ours`], ...(portal.me.desk ? [['sold', 'Just sold', `${closed.length} closed`]] : []), ['area', 'An area', 'three months'], ['number', 'A market number', desk ? mon(desk.dubai.months[desk.dubai.months.length - 1].month + '-01') : '']] as [About, string, string][]).map(([t, n, s]) => <button key={t} type="button" aria-pressed={about === t} onClick={() => turn(t)}>{n}<small>{s}</small></button>)}</div>
        {about === 'listing' && <HomeCard d={d} />}
        {about === 'sold' && <><select className="tl-in" value={m.subject.deal} onChange={(e) => turn('sold', { deal: e.target.value })} aria-label="Which deal">{closed.map((x) => <option key={x.id} value={x.id}>{desk?.homes[x.building_key]?.name}, {x.unit}</option>)}</select><div className="tl-ticks"><label><input type="checkbox" checked={m.show.price} onChange={(e) => turn('sold', { price: e.target.checked })} />The owner agreed to show the price</label></div><p className="sl-n">The buyer is never named.</p></>}
        {about === 'area' && desk && <Seg v={m.subject.area ?? ''} on={(a) => turn('area', { area: a })} of={[...desk.dubai.areas, ...desk.dubai.busiest.filter((b) => !desk.dubai.areas.some((a) => a.name === b.name)).slice(0, 5)].map((a): [string, string] => [a.name, a.name])} />}
        {about === 'number' && desk && <Seg v={m.subject.number ?? 'sales'} on={(n) => turn('number', { number: n })} of={briefNumbers(desk.dubai).map((n): [string, string] => [n.id, n.name])} />}
        <Eh t="Look" /><Seg v={group} on={setGroup} of={[['all', `All ${looks.length}`], ...(['Picture', 'Number', 'Two'] as const).filter((x) => looks.some((l) => l.group === x)).map((x): [typeof x, string] => [x, `${x} ${looks.filter((l) => l.group === x).length}`])]} />
      </> : <>
        <Eh t="Look" n="same content" /><div className="tl-tray">{looks.map((l) => <button key={l.id} type="button" aria-pressed={l.id === look?.id} title={l.name} style={{ height: 'auto' }} onClick={() => d.set({ look: l.id })}><Art w={1080} h={1350} m={{ ...m, look: l.id }} draw={pic(l.id, 1080, 1350)} /></button>)}</div>
        <Eh t="Pictures" n="touch to put it first" /><Tray d={d} />
      </>}
      {(open || about !== 'listing') && <><Eh t="Words" act="Another" on={nextHead} />{look?.id === 'two' ? <div className="sl-two" style={{ gap: 8 }}><input className="tl-in" value={m.a} onChange={(e) => d.set({ a: e.target.value })} aria-label="On the first picture" /><input className="tl-in" value={m.b} onChange={(e) => d.set({ b: e.target.value })} aria-label="On the second picture" /></div> : <textarea className="tl-in" rows={2} value={m.head} onChange={(e) => d.set({ head: e.target.value })} aria-label="Headline" />}</>}
      {about === 'listing' && <><Eh t="Tone" /><Tones v={m.tone} on={(t) => d.set({ tone: t, caption: words(t) })} /></>}
      {f && <><Eh t="Read, not typed" /><Read rows={[['Price', aed(f.price), 'Desk'], ['Size', f.size ? full(f.size) + ' ft²' : '—', 'Desk'], [f.ready ? 'Ready' : 'Handover', f.ready ? (f.since ? 'since ' + mon(f.since) : 'now') : mon(f.handover) || '—', 'Desk'], ['Outlook', goodRating(f.rating) ?? 'left out', 'engine']]} /></>}
      {open && <div className="tl-ticks"><label><input type="checkbox" checked={m.show.facts} onChange={(e) => d.set({ show: { ...m.show, facts: e.target.checked } })} />The facts</label>{about === 'listing' && <label><input type="checkbox" checked={m.show.price} onChange={(e) => d.set({ show: { ...m.show, price: e.target.checked } })} />The price</label>}{c?.rating && <label><input type="checkbox" checked={m.show.rating} onChange={(e) => d.set({ show: { ...m.show, rating: e.target.checked } })} />The rating</label>}</div>}
      <p className="sl-n" style={{ marginTop: 'auto' }}>The price, the size and the rating are read, not typed.</p>
    </>
  );
  return (
    <ToolPage title="Posts" d={d} week left={left} right={f && <span className="sl-pill">{f.ours ? 'Our listing' : 'Not our listing'} <b>{f.beds}{f.price ? ' · ' + aed(f.price) : ''}</b></span>}
      aside={m && c && <>
        {!open && <><Eh t="You picked this" n="in every size" /><div className="tl-sizes" style={{ gap: 12, padding: 0 }}>{Object.entries(SIZES).map(([id, [w, h, n]]) => <figure key={id}><Art w={w} h={h} m={m} draw={pic(look?.id ?? 'picture', w, h)} onClick={() => setOpen(true)} label={n} /><figcaption>{n.split(' ')[0]}</figcaption></figure>)}</div></>}
        <Caption d={d} again={() => d.set({ caption: words(m.tone) })} />
        <CheckBox c={d.check} />
        <Out d={d} files={files} name="the post" />
      </>}>
      {m && c && (!open ? <>
        <div className="tl-top"><h1>The wall</h1><p>{looks.length} posts, made from {about === 'listing' ? 'this listing' : about === 'sold' ? 'the closed deal' : 'DLD’s numbers'}</p><button type="button" className="btn sm" onClick={() => more()}><Ic d={T_ICON.again} s={14} /> Other words, other pictures</button></div>
        <div className="tl-wall">{list.map((l) => { const on = l.id === look?.id; return <figure key={l.id} className={on ? 'on' : ''}><Art w={1080} h={1350} m={m} draw={pic(l.id, 1080, 1350)} cls={on ? 'on' : ''} onClick={() => (on ? setOpen(true) : d.set({ look: l.id, caption: about === 'listing' ? words(m.tone, l.id) : m.caption }))} label={l.name} /><figcaption>{l.name}{on && <button type="button" className="lnk" onClick={() => setOpen(true)}>Open</button>}</figcaption></figure>; })}</div>
      </> : <>
        <div className="tl-top"><button type="button" className="rb sm" aria-label="Back to the wall" onClick={() => setOpen(false)}><Ic d={P.back} /></button><h1>Every size at once</h1><p>Change it at the left. The three follow.</p><button type="button" className="btn sm" onClick={() => more(look?.id)}><Ic d={T_ICON.again} s={14} /> More like this</button></div>
        <div className="tl-sizes">{Object.entries(SIZES).map(([id, [w, h, n]]) => <figure key={id}><Art w={w} h={h} m={m} draw={pic(look?.id ?? 'picture', w, h)} label={n} /><figcaption>{n}<span>{w} × {h}</span></figcaption></figure>)}</div>
      </>)}
    </ToolPage>
  );
}
export const lookName = (id: string) => LOOKS.find((l) => l.id === id)?.name ?? 'Post';
export { safe };
