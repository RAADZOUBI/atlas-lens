import { useEffect, useMemo, useState } from 'react';
import { bedsWord, type Media } from '../../../shared/media';
import { api } from '../lib/api';
import { copyText, say, useStudio, type Buyer } from '../lib/store';
import { give, pdf } from '../shell/shot';
import { BRO, drawPage, gather, PAGES, shot, type Extra } from './art';
import { Ic, P } from './kit';
import { safe } from './Posts';
import { AddPic, Art, blank, CheckBox, Eh, HomeCard, Tones, ToolPage, Tray, useDraft, type Source } from './tool';

// A brochure: three designs, the pages that have something to say, and a real PDF for the phone or the printer.

const PLANS: Record<string, string> = { 'ATL-B-thrr77fbg': '/pic/d5bd539159a5dcfc0f039d5cd8748985.jpg', 'ATL-B-thrr7kzmu': '/pic/58eceaf2ae758f1c24ebcb3bc71d8bf5.jpg' };
export const planOf = (s: Source | null) => (s ? s.plans[0]?.src ?? PLANS[s.facts.key] ?? null : null);
export const extraOf = (s: Source | null, link: string | null): Extra => ({ plan: planOf(s), map: s?.map ?? null, link, photo: s?.facts.agent.photo ? '/' + s.facts.agent.photo.replace(/^\//, '') : null });
export const broMake = (s: Source | null): Media => { const b = blank('brochure', s); b.pages = PAGES.map((p) => ({ id: p.id, on: ['cover', 'home', 'rooms', 'around', 'pay'].includes(p.id) })); b.b = 'Come in.'; return b; };
export async function brochurePdf(m: Media, x: Extra, print: boolean): Promise<Blob> {
  const w = print ? 2480 : 1240, h = print ? 3508 : 1754, pics = await gather(m, [x.plan, x.photo].filter((q): q is string => !!q)), on = (m.pages ?? []).filter((p) => p.on && PAGES.find((q) => q.id === p.id)?.can(m, x));
  const out = []; for (const [i, p] of on.entries()) out.push(await shot(w, h, (g) => drawPage(g, w, h, p.id, [i + 1, on.length], m, pics, x), 'image/jpeg', print ? 0.94 : 0.86)); return pdf(out);
}
export function Brochure() {
  const d = useDraft(broMake); const { data } = useStudio();
  const m = d.m, f = m?.facts, x = useMemo(() => extraOf(d.src, m?.link ?? null), [d.src, m?.link]), more = [x.plan, x.photo].filter((q): q is string => !!q);
  const [at, setAt] = useState<number | null>(null), [busy, setBusy] = useState(''), [drag, setDrag] = useState<number | null>(null);
  const pages = (m?.pages ?? []).filter((p) => PAGES.find((q) => q.id === p.id)?.can(m as Media, x)), on = pages.filter((p) => p.on);
  const buyers = (data?.buyers ?? []).filter((b) => !b.is_client), fit = buyers.filter((b) => b.matches.some((k) => k.key === f?.key)).sort((a, b) => (b.matches.find((k) => k.key === f?.key)?.score ?? 0) - (a.matches.find((k) => k.key === f?.key)?.score ?? 0));
  const to = buyers.find((b) => b.id === m?.buyer?.id) ?? null;
  const hello = (b: Buyer | null, link: string | null) => (f ? `${b ? `Hi ${b.name.split(' ')[0]}, here` : 'Here'} is the brochure for the ${f.beds} in ${f.name}: ${on.length} pages, with ${f.plan && !f.ready ? 'the plan and ' : ''}what it costs.${link ? `\n\nThe live page: ${link}` : ''}\n\nTell me if you want to see it.\n${f.agent.first}` : '');
  const [msg, setMsg] = useState(''); useEffect(() => setMsg(hello(to, m?.link ?? null)), [to?.id, m?.link, f?.key, on.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const file = async (print: boolean) => { if (!m) return null; setBusy(print ? 'print' : 'phone'); try { const b = await brochurePdf(m, x, print); return { b, n: safe(`${f?.name} ${f?.beds}${print ? ' print' : ''}`) + '.pdf' }; } catch (e) { say(e instanceof Error ? e.message : 'The PDF was not made.'); return null; } finally { setBusy(''); } };
  const live = async () => { if (!f) return; setBusy('live'); try { const r = await api<{ id: string }>('/pieces', { body: { kind: 'proposal', buyer: to?.id ?? null, homes: [f.key] } }), s = await api<{ token: string }>('/pieces/' + r.id + '/send', { body: { channel: 'link' } }); d.set({ link: `${location.origin}/p/${s.token}` }); say('The live page is made. Its code is on the last page.'); } catch (e) { say(e instanceof Error ? e.message : 'The live page was not made.'); } finally { setBusy(''); } };
  const go = async () => { if (!m) return; const id = await d.keep(); if (!id) return; const r = await file(false); if (!r) return; const fl = new File([r.b], r.n, { type: 'application/pdf' }); if (navigator.canShare?.({ files: [fl] })) { await navigator.share({ files: [fl], text: msg }).then(() => say('Handed to your app.'), () => {}); } else { give(r.b, r.n); await copyText(msg); say('The PDF is downloaded and the message is copied. Attach the PDF in WhatsApp.', { label: 'Open WhatsApp', href: 'https://wa.me/' + ((data?.buyers.find((b) => b.id === to?.id) as (Buyer & { phone?: string }) | undefined)?.phone ?? '').replace(/\D/g, '') + '?text=' + encodeURIComponent(msg) }); } if (to) void api('/touch', { body: { buyer_id: to.id, kind: 'message', title: `Brochure of ${f?.name}`, note: msg } }).catch(() => {}); await api('/media/' + id + '/posted', { body: { where: to?.name ?? 'file' } }).catch(() => {}); };
  const cur = at !== null ? on[Math.min(at, on.length - 1)] : null, spread = at === null ? [] : on.slice(at % 2 ? at : Math.max(0, at - (at === 0 ? 0 : 1)), (at % 2 ? at : Math.max(0, at - (at === 0 ? 0 : 1))) + (at === 0 ? 1 : 2));
  const move = (a: string, b: string) => d.set((o) => { const l = [...(o.pages ?? [])], i = l.findIndex((p) => p.id === a), [q] = l.splice(i, 1); l.splice(l.findIndex((p) => p.id === b) + (i <= l.findIndex((p) => p.id === b) ? 1 : 0), 0, q); return { pages: l }; });
  return (
    <ToolPage title="Brochure" d={d} right={f && <span className="sl-pill"><b>{on.length} pages</b> · A4</span>}
      left={m && <>
        <Eh t="The home" /><HomeCard d={d} />
        {cur && <><Eh t={`Page ${on.indexOf(cur) + 1} · ${PAGES.find((p) => p.id === cur.id)?.name}`} />{cur.id === 'cover' && <textarea className="tl-in" rows={2} value={m.head} onChange={(e) => d.set({ head: e.target.value })} aria-label="Headline" />}{cur.id === 'rooms' && <input className="tl-in" value={m.b} onChange={(e) => d.set({ b: e.target.value })} aria-label="Words on the rooms" />}{cur.id === 'home' && <AddPic building={f?.key} kind="plan" cls="btn sm" on={() => { d.reread(); say('The floor plan is in.'); }}>{x.plan ? 'Another floor plan' : 'Add the floor plan'}</AddPic>}<p className="sl-n">The numbers are read, not typed.</p></>}
        <Eh t="Pages" n="tick, and drag to order" />
        <div className="tl-ticks">{pages.map((p, i) => <label key={p.id} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag !== null && drag !== i) move(pages[drag].id, p.id); setDrag(null); }}><input type="checkbox" checked={p.on} disabled={p.id === 'cover'} onChange={() => d.set((o) => ({ pages: o.pages?.map((q) => (q.id === p.id ? { ...q, on: !q.on } : q)) }))} />{PAGES.find((q) => q.id === p.id)?.name}<small>{{ home: x.plan ? 'with the plan' : 'no floor plan yet', rooms: '3 pictures', around: 'engine', pay: f?.plan && !f.ready ? 'the plan' : 'the costs', rating: 'engine', us: 'brand kit' }[p.id] ?? ''}</small></label>)}</div>
        <Eh t="Pictures" n="the first is the cover" /><Tray d={d} max={8} />
        <Eh t="Tone" /><Tones v={m.tone} on={(t) => d.set({ tone: t })} />
      </>}
      aside={m && <>
        <Eh t="Who it goes to" /><select className="tl-in" value={to?.id ?? ''} onChange={(e) => { const b = buyers.find((q) => q.id === e.target.value); d.set({ buyer: b ? { id: b.id, name: b.name } : null }); }} aria-label="Who it goes to"><option value="">Anyone</option>{[...fit, ...buyers.filter((b) => !fit.includes(b))].map((b) => <option key={b.id} value={b.id}>{b.name}{fit.includes(b) ? `, match ${b.matches.find((k) => k.key === f?.key)?.score}` : ''}</option>)}</select>
        <Eh t="The message" act="Rewrite" on={() => setMsg(hello(to, m.link ?? null))} /><textarea className="tl-text" rows={7} value={msg} onChange={(e) => setMsg(e.target.value)} aria-label="The message" />
        <Eh t="The files" /><button type="button" className="btn" style={{ justifyContent: 'center' }} disabled={!!busy} onClick={() => void file(false).then((r) => r && give(r.b, r.n))}>{busy === 'phone' ? 'Making it…' : 'PDF for the phone'}</button><button type="button" className="btn" style={{ justifyContent: 'center' }} disabled={!!busy} onClick={() => void file(true).then((r) => r && give(r.b, r.n))}>{busy === 'print' ? 'Making it…' : 'PDF for the printer'}</button>
        {!m.link ? <button type="button" className="lnk" disabled={!!busy} onClick={() => void live()}>Add a live page, with its code on the last page</button> : <p className="sl-n y">The live page’s code is on the last page.</p>}
        <CheckBox c={d.check} />
        <div className="tl-out"><button type="button" className="cta full" disabled={!!busy || (d.check?.hold.length ?? 0) > 0} onClick={() => void go()}>{busy ? 'One moment…' : to ? `Send to ${to.name.split(' ')[0]}` : 'Send it'} <Ic d={P.arrow} /></button><p className="sl-n c">From your own WhatsApp. No CEO’s OK needed.</p></div>
      </>}>
      {m && f && (at === null ? <>
        <div className="tl-top"><h1>Three designs</h1><p>Filled already. {bedsWord(f.beds)}, {f.area}.</p></div>
        <div className="tl-sizes" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>{BRO.map((b) => { const sel = (m.look || 'picture') === b.id; return <figure key={b.id} className={sel ? 'on' : ''}><Art w={1240} h={1754} m={m} extra={more} draw={(g, w, h, p) => drawPage(g, w, h, 'cover', [1, on.length], { ...m, look: b.id }, p, x)} cls={sel ? 'on' : ''} onClick={() => (sel ? setAt(0) : d.set({ look: b.id }))} label={b.name} /><figcaption>{b.name}{sel && <button type="button" className="lnk" onClick={() => setAt(0)}>Open the book</button>}</figcaption></figure>; })}</div>
      </> : <>
        <div className="tl-top"><button type="button" className="rb sm" aria-label="Back to the designs" onClick={() => setAt(null)}><Ic d={P.back} /></button><h1>The open book</h1><p>Touch a page to change it.</p><button type="button" className="rb sm" aria-label="Turn back" disabled={at === 0} onClick={() => setAt(Math.max(0, at <= 2 ? 0 : at - 2))}><Ic d={P.back} /></button><button type="button" className="rb sm" aria-label="Turn the page" disabled={at >= on.length - 1} onClick={() => setAt(Math.min(on.length - 1, at === 0 ? 1 : at + 2))}><Ic d={P.next} /></button></div>
        <div className="tl-sizes" style={{ gridTemplateColumns: spread.length > 1 ? '1fr 1fr' : 'minmax(0, 1fr)', gap: 3, maxWidth: spread.length > 1 ? 960 : 480, margin: '0 auto', width: '100%' }}>{spread.map((p) => <Art key={p.id} w={1240} h={1754} m={m} extra={more} draw={(g, w, h, pc) => drawPage(g, w, h, p.id, [on.indexOf(p) + 1, on.length], m, pc, x)} cls={p === cur ? 'on' : ''} onClick={() => setAt(on.indexOf(p))} label={PAGES.find((q) => q.id === p.id)?.name} />)}</div>
      </>)}
      {m && <div className="tl-strip">{on.map((p, i) => <figure key={p.id}><Art w={1240} h={1754} m={m} extra={more} draw={(g, w, h, pc) => drawPage(g, w, h, p.id, [i + 1, on.length], m, pc, x)} onClick={() => setAt(i)} cls={p === cur ? 'on' : ''} label={PAGES.find((q) => q.id === p.id)?.name} /><figcaption>{i + 1} {PAGES.find((q) => q.id === p.id)?.name}</figcaption></figure>)}</div>}
    </ToolPage>
  );
}
