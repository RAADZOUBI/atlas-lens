import { useEffect, useMemo, useRef, useState } from 'react';
import { caption, goodRating, heads, mon, planLine, short, type Media, type Scene } from '../../../shared/media';
import { full } from '../../../shared/calc';
import { give, zip } from '../shell/shot';
import { beat, BEATS, drawReel, drawScene, film, gather, reelLength, type Pics } from './art';
import { Ic, P } from './kit';
import { safe } from './Posts';
import { Art, blank, Caption, CheckBox, contentOf, Eh, HomeCard, Out, Seg, T_ICON, Tones, ToolPage, useDraft, type Source } from './tool';

// A reel: scenes cut from the home's own pictures, played here as it will be filmed, with a beat made on the spot.

const nid = () => Math.random().toString(36).slice(2, 8);
const label = (n: string) => { const w = n.replace(/^(The|A|An) /i, '').split(/[,(]/)[0].trim(); return w ? w.charAt(0).toUpperCase() + w.slice(1).split(' ').slice(0, 2).join(' ') + '.' : 'Look.'; };
export function cuts(s: Source): { id: string; name: string; scenes: Scene[] }[] {
  const f = s.facts, p = s.pics, at = (i: number) => (p.length ? p[i % p.length] : null), h = heads(f), pic = (i: number, word: string, sec: number, move: Scene['move'], sub?: string): Scene => ({ id: nid(), pic: at(i)?.src ?? null, word, sub, sec, move, type: 'pic' });
  const price: Scene | null = f.price ? { id: nid(), pic: at(0)?.src ?? null, word: 'AED ' + short(f.price), sub: `${f.beds}${f.size ? `, ${full(f.size)} ft²` : ''}. Asking price.`, sec: 3, move: 'still', type: 'light' } : null;
  const plan: Scene | null = f.plan && !f.ready ? { id: nid(), pic: null, word: planLine(f.plan)!.split(' / ').slice(-1)[0] + '%', sub: `at handover, ${mon(f.handover, true)}. The plan is ${planLine(f.plan)}.`, sec: 3, move: 'still', type: 'colour' } : null;
  const big: Scene = { id: nid(), pic: at(1)?.src ?? null, word: /stud/i.test(f.beds) ? 'Studio' : f.beds.replace(/ .*/, ''), sub: `${/stud|off/i.test(f.beds) ? 'a home' : parseInt(f.beds, 10) === 1 ? 'bed' : 'beds'} on ${f.area}`.replace('on Business Bay', 'in Business Bay').replace('on JVC', 'in JVC'), sec: 4, move: 'still', type: 'light' };
  const n = Math.min(6, Math.max(2, p.length));
  return [
    { id: 'quick', name: 'Quick', scenes: [...Array.from({ length: n }, (_, i) => pic(i, i ? label(at(i)?.name ?? '') : `${f.short}.`, i === 3 ? 1.5 : 2, (['pan', 'in', 'pan', 'in'] as const)[i % 4])), ...(plan ? [{ ...plan, sec: 2 }] : []), ...(price ? [price] : [])] },
    { id: 'slow', name: 'Slow', scenes: [pic(0, h[0], 4, 'in'), pic(1, h[1] ?? f.area + '.', 4, 'pan'), pic(2, label(at(2)?.name ?? ''), 4, 'in'), ...(price ? [{ ...price, id: nid(), sec: 4 }] : [pic(0, h[2] ?? h[0], 4, 'pan')])] },
    { id: 'numbers', name: 'Numbers', scenes: [big, ...(f.size ? [{ ...big, id: nid(), type: 'colour' as const, pic: null, word: full(f.size), sub: 'square feet' }] : []), ...(f.life.places ? [pic(3, String(f.life.places), 3, 'pan', 'places to walk to in 10 minutes')] : []), ...(plan ? [plan] : []), ...(price ? [{ ...price, id: nid() }] : [])] },
  ];
}
function Player({ m, live = true, onScene, big, seek }: { m: Media; live?: boolean; onScene?: (i: number) => void; big?: boolean; seek?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), t = useRef(0), [on, setOn] = useState(live), [pos, setPos] = useState(0), pics = useRef<Pics | null>(null), sound = useRef<AudioContext | null>(null), [loud, setLoud] = useState(false);
  const mm = useRef(m); mm.current = m; const len = reelLength(m.scenes ?? []), key = JSON.stringify([m.pics, m.scenes?.map((s) => s.pic), m.brand.logo]);
  useEffect(() => { let go = true; void gather(m).then((p) => { if (go) pics.current = p; }); return () => { go = false; }; }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (seek !== undefined) t.current = seek; }, [seek]);
  useEffect(() => { let raf = 0, last = performance.now(), sc = -1, k = 0; const f = (now: number) => { const L = reelLength(mm.current.scenes ?? []) || 1; if (on) { t.current += (now - last) / 1000; if (t.current >= L) t.current = 0; } last = now; const c = ref.current; if (c && pics.current && c.offsetParent) { const W = big ? 540 : 324; if (c.width !== W) { c.width = W; c.height = (W * 16) / 9; } const g = c.getContext('2d'); if (g) { const i = drawReel(g, c.width, c.height, t.current, mm.current, contentOf(mm.current), pics.current); if (i !== sc) { sc = i; onScene?.(i); } } } if (++k % 6 === 0) setPos(t.current / L); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [on, big]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => void sound.current?.close(), []);
  const mute = () => { void sound.current?.close(); sound.current = null; setLoud(false); };
  const play = () => { mute(); const a = new AudioContext(); void a.resume(); sound.current = a; t.current = 0; setOn(true); setLoud(true); beat(a, a.destination, mm.current.beat ?? 'bright', len); window.setTimeout(() => { if (sound.current === a) mute(); }, len * 1000 + 200); };
  return <div><canvas ref={ref} className="art" style={{ width: '100%', aspectRatio: '9 / 16', display: 'block' }} role="img" aria-label={`The reel, ${len} seconds`} />{big && <div className="tl-scrub" style={{ marginTop: 12 }}><button type="button" className="rb sm" aria-label={on ? 'Pause' : 'Play'} onClick={() => { if (on) mute(); setOn(!on); }}><Ic d={on ? T_ICON.pause : T_ICON.play} /></button><input type="range" min={0} max={1} step={0.002} value={Math.min(1, pos)} onChange={(e) => { mute(); setOn(false); t.current = Number(e.target.value) * len; setPos(Number(e.target.value)); }} aria-label="Where in the reel" /><button type="button" className="lnk" onClick={() => (loud ? mute() : play())}>{loud ? 'Sound off' : 'With sound'}</button></div>}</div>;
}
export function Reel() {
  const d = useDraft((s) => { const b = blank('reel', s), c = s ? cuts(s)[0] : null; return { ...b, look: 'quick', scenes: c?.scenes ?? [], beat: 'bright' }; });
  const m = d.m, f = m?.facts, [at, setAt] = useState(0), [now, setNow] = useState(0), [seek, setSeek] = useState<number>(), [open, setOpen] = useState(false), [part, setPart] = useState<number | null>(null), stop = useRef({ now: false });
  const all = useMemo(() => (d.src ? cuts(d.src) : []), [d.src]); const sc = m?.scenes ?? [], s = sc[at], len = reelLength(sc);
  const put = (p: Partial<Scene>) => d.set((o) => ({ scenes: (o.scenes ?? []).map((x, i) => (i === at ? { ...x, ...p } : x)) }));
  const move = (from: number, to: number) => { if (to < 0 || to >= sc.length) return; const l = [...sc]; l.splice(to, 0, ...l.splice(from, 1)); d.set({ scenes: l }); setAt(to); };
  const drag = useRef<number | null>(null);
  const files = async () => { if (!m) return; stop.current = { now: false }; setPart(0); try { const name = safe(`${f?.name ?? 'Reel'} ${m.look}`), v = await film(m, contentOf(m), await gather(m), setPart, stop.current); give(await zip([{ name: `${name}.${v.ext}`, body: v.blob }, { name: 'caption.txt', body: m.caption }]), name + '.zip'); } finally { setPart(null); } };
  const jump = (i: number) => { setAt(i); setSeek(sc.slice(0, i).reduce((n, x) => n + x.sec, 0) + Math.random() * 1e-6); };
  return (
    <ToolPage title="Reel" d={d} week right={f && <span className="sl-pill">{sc.length} scenes · <b>{len} seconds</b></span>}
      left={m && <>
        {!open || !s ? <><Eh t="What it is about" /><HomeCard d={d} /><Eh t="Beat" n="made here, free to use" /><Seg v={m.beat ?? 'bright'} on={(b) => d.set({ beat: b })} of={Object.entries(BEATS).map(([k, [n]]): [string, string] => [k, n.split(',')[0]])} /><Eh t="Tone" /><Tones v={m.tone} on={(t) => d.set({ tone: t, caption: f ? caption(f, t, 'reel', m.brand) : m.caption })} /><p className="sl-n">The price, the size and the rating are read, not typed. {f && !goodRating(f.rating) && 'The rating is under A, so it is left out.'}</p></> : <>
          <Eh t={`Scene ${at + 1} of ${sc.length}`} />
          {d.src && <div className="tl-tray">{d.src.pics.map((p) => <button key={p.src} type="button" aria-label={p.name} title={p.name} aria-pressed={p.src === s.pic} onClick={() => { put({ pic: p.src }); if (!m.pics.some((x) => x.src === p.src)) d.set((o) => ({ pics: [...o.pics, { src: p.src, label: p.label }] })); }}><img src={p.src} alt="" /></button>)}</div>}
          <Eh t="Words" n="short is better" /><textarea className="tl-in" rows={2} value={s.word} onChange={(e) => put({ word: e.target.value })} aria-label="The words of the scene" /><input className="tl-in" style={{ fontWeight: 400 }} value={s.sub ?? ''} placeholder="A second line, if it needs one" onChange={(e) => put({ sub: e.target.value })} aria-label="The second line" />
          <Eh t="It stands on" /><Seg v={s.type} on={(t) => put({ type: t })} of={[['pic', 'A picture'], ['colour', 'Our colour'], ['light', 'White']]} />
          {s.type === 'pic' && <><Eh t="Move" /><Seg v={s.move} on={(v) => put({ move: v })} of={[['still', 'Still'], ['in', 'Push in'], ['pan', 'Pan']]} /></>}
          <Eh t="Length" /><div className="chips"><button type="button" className="rb sm" aria-label="Shorter" onClick={() => put({ sec: Math.max(1, s.sec - 0.5) })}>−</button><b>{s.sec} seconds</b><button type="button" className="rb sm" aria-label="Longer" onClick={() => put({ sec: Math.min(8, s.sec + 0.5) })}>+</button></div>
          <div className="chips"><button type="button" className="btn sm" disabled={!at} onClick={() => move(at, at - 1)}>Earlier</button><button type="button" className="btn sm" disabled={at === sc.length - 1} onClick={() => move(at, at + 1)}>Later</button></div>
          <button type="button" className="btn" style={{ marginTop: 'auto', justifyContent: 'center' }} disabled={sc.length < 3} onClick={() => { d.set({ scenes: sc.filter((_, i) => i !== at) }); setAt(Math.max(0, at - 1)); }}>Leave this scene out</button>
        </>}
      </>}
      aside={m && <>{!open && <Eh t={`You picked ${m.look}`} n={`${sc.length} scenes · ${len} s`} />}<Caption d={d} again={() => f && d.set({ caption: caption(f, m.tone, 'reel', m.brand) })} /><CheckBox c={d.check} />{part !== null ? <div className="tl-out"><p className="sl-n">Filming it: {Math.round(part * 100)}%. It takes as long as the reel. Keep this page in front.</p><progress value={part} style={{ width: '100%' }} /><button type="button" className="btn" onClick={() => { stop.current.now = true; }}>Stop</button></div> : <Out d={d} files={files} name="the video" />}</>}>
      {m && (!open ? <>
        <div className="tl-top"><h1>Three cuts</h1><p>All three are playing. Touch one to pick it.</p></div>
        <div className="tl-sizes tl-cuts">{all.map((c) => { const on = m.look === c.id; return <figure key={c.id} className={on ? 'on' : ''}><button type="button" className={'art' + (on ? ' on' : '')} aria-label={c.name} onClick={() => { if (!on) { d.set({ look: c.id, scenes: c.scenes }); setAt(0); } else setOpen(true); }}><Player m={on ? m : { ...m, look: c.id, scenes: c.scenes }} /></button><figcaption>{c.name}<span>{(on ? sc : c.scenes).length} scenes · {reelLength(on ? sc : c.scenes)} s {on && <button type="button" className="lnk" onClick={() => setOpen(true)}>Open</button>}</span></figcaption></figure>; })}</div>
        <div className="tl-strip">{sc.map((x, i) => <figure key={x.id}><Art w={1080} h={1920} m={m} draw={(g, w, h, p) => drawScene(g, w, h, x, 0.6, m, contentOf(m), p)} onClick={() => { setOpen(true); jump(i); }} label={x.word} /><figcaption>{x.word.replace(/\n/g, ' ').slice(0, 16)}<span>{x.sec} s</span></figcaption></figure>)}</div>
      </> : <>
        <div className="tl-top"><button type="button" className="rb sm" aria-label="Back to the three cuts" onClick={() => setOpen(false)}><Ic d={P.back} /></button><h1>The storyboard</h1><p>Touch a scene to change it. Drag it to move it.</p><button type="button" className="btn sm" onClick={() => { const n: Scene = { id: nid(), pic: m.pics[sc.length % Math.max(1, m.pics.length)]?.src ?? null, word: 'New.', sec: 2, move: 'in', type: 'pic' }; d.set({ scenes: [...sc, n] }); setAt(sc.length); }}><Ic d={P.plus} s={14} /> A scene</button></div>
        <div className="tl-board"><div className="tl-play"><Player m={m} big onScene={setNow} seek={seek} /></div><div className="tl-scenes">{sc.map((x, i) => <figure key={x.id} className={i === at ? 'on' : ''} draggable onDragStart={() => { drag.current = i; }} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag.current !== null) move(drag.current, i); drag.current = null; }}><Art w={1080} h={1920} m={m} draw={(g, w, h, p) => drawScene(g, w, h, x, 0.6, m, contentOf(m), p)} cls={i === at ? 'on' : ''} onClick={() => jump(i)} label={`Scene ${i + 1}: ${x.word}`} /><figcaption><span style={{ color: i === now ? 'var(--acc2)' : undefined }}>{i + 1} {x.word.replace(/\n/g, ' ').slice(0, 12)}</span><span>{x.sec} s</span></figcaption></figure>)}</div></div>
      </>)}
    </ToolPage>
  );
}
