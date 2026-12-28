import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { first, names, useDesk, when } from '../desk/data';
import { usePortal } from '../lib/portal';
import { useStudio, type PieceRow, type Shelf } from '../lib/store';
import { day } from '../lib/api';
import { Frame, Wait } from '../shell/Frame';
import { BCard, Ic, P, priceOf } from './kit';

export const TOOLS: { g: string; t: [string, string, string, string?][] }[] = [
  { g: 'For a buyer', t: [['Proposal', '/studio/create?kind=proposal', P.proposal], ['Comparison', '/studio/create?kind=comparison', P.comparison], ['Price offer', '/studio/create?kind=offer', P.offer]] },
  { g: 'For a listing', t: [['Listing pack', '/studio/pack', P.pack], ['Posts', '/studio/posts', P.posts], ['Reel', '/studio/reel', P.reel], ['Brochure', '/studio/brochure', P.brochure], ['Listing text', '/studio/text', P.text]] },
  { g: 'For the market', t: [['Market brief', '/studio/brief', P.brief]] },
  { g: 'Pictures', t: [['PIX', '/studio/pix', P.pix, 'SAMPLE'], ['Photos and map', '/studio/photos', P.photos]] },
  { g: 'Numbers', t: [['Calculators', '/studio/calculators', P.calc]] },
];
export function Toolbox({ pieces }: { pieces?: number }) {
  const nav = useNavigate();
  return (
    <aside className="wb-p wb-tools" aria-label="Toolbox">
      <div className="wb-h">
        <b>Toolbox</b>
        <span>12 tools</span>
      </div>
      {TOOLS.map((g) => (
        <div key={g.g} className="wb-set">
          <span className="wb-g">{g.g}</span>
          {g.t.map(([l, to, d, demo]) => (
            <Link key={l} className="wb-t" to={to}>
              <span className="i">
                <Ic d={d} />
              </span>
              {l}
              {demo && <span className="demo">{demo}</span>}
            </Link>
          ))}
        </div>
      ))}
      <span style={{ flex: 1 }} />
      <span className="wb-hr" />
      <Link className="wb-t" to="/studio/library">
        <span className="i">
          <Ic d={P.library} />
        </span>
        Library{!!pieces && <span className="cnt">{pieces}</span>}
      </Link>
      <Link className="wb-t" to="/studio/kit">
        <span className="i">
          <Ic d={P.kit} />
        </span>
        Brand kit
      </Link>
      <form className="wb-ask" onSubmit={(e) => { e.preventDefault(); const t = String(new FormData(e.currentTarget).get('q')).trim(); nav('/studio/ask' + (t ? '?q=' + encodeURIComponent(t) : '')); }}>
        <input name="q" placeholder="Ask Studio…" aria-label="Ask Studio" style={{ flex: 1, minWidth: 0, border: 0, background: 'none', outline: 0, color: 'inherit', font: 'inherit' }} />
      </form>
    </aside>
  );
}

const MADE: [string, string, string, string][] = [
  ['Post', '3 sizes', '/studio/posts', P.posts],
  ['Reel', 'about 15 seconds', '/studio/reel', P.reel],
  ['Brochure', 'PDF, 5 pages', '/studio/brochure', P.brochure],
  ['Listing text', '3 lengths', '/studio/text', P.text],
  ['Photos and map', 'every shape', '/studio/photos', P.photos],
  ['What it costs', 'and the payment plan', '/studio/calculators', P.calc],
  ['Proposal', 'for one buyer', '/studio/create', P.proposal],
];
type Set = 'today' | 'ours' | 'all';
// What waits for this person: a question, a note from the CEO, an OK to give or one just given.
export const needs = (p: PieceRow, me: { id: string; role: string }): string | null => (p.status === 'put_away' ? null : p.waiting ? 'A question waits' : p.status === 'waiting_ok' && me.role === 'ceo' ? 'Needs your OK' : p.status === 'draft' && p.asked === 'sent_back' && (p.owner_id === me.id || me.role === 'ceo') ? 'Sent back with a note' : p.kind === 'offer' && p.asked === 'ok' && p.status === 'sent' && !p.opens && p.owner_id === me.id ? 'OK given: send it now' : null);
export const stateOf = (p: PieceRow) => (p.status === 'draft' && p.asked === 'sent_back' ? 'Sent back with a note' : p.status === 'draft' ? 'Draft' : p.status === 'waiting_ok' ? 'Waits for the OK' : p.status === 'ok' ? 'OK given' : p.status === 'planned' ? 'Planned' : p.status === 'posted' ? 'Out' : p.status === 'put_away' ? 'Put away' : p.waiting ? 'Waiting for your answer' : p.opens ? `Opened ${p.opens}×` : 'Not opened yet');

export function Workbench() {
  const { portal } = usePortal();
  const { d: desk } = useDesk();
  const { data, problem } = useStudio();
  const nav = useNavigate();
  const [q, setQ] = useSearchParams();
  const set = (q.get('show') as Set) || 'today';
  const area = q.get('area') ?? '';
  const grid = q.get('grid') === '1';
  const at = q.get('at') ?? '';
  const [menu, setMenu] = useState(false);
  const [text, setText] = useState('');
  const put = (o: Record<string, string>) => {
    const n = new URLSearchParams(q);
    Object.entries(o).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    setQ(n, { replace: true });
  };
  const by = useMemo(() => new Map((data?.buildings ?? []).map((b) => [b.key, b])), [data]);
  const list = useMemo<Shelf[]>(() => {
    if (!data) return [];
    const base = area
      ? data.buildings.filter((b) => b.area === area)
      : set === 'today'
        ? data.today.map((k) => by.get(k)).filter((b): b is Shelf => !!b)
        : set === 'ours'
          ? [...new Set(data.listings.map((l) => l.building_key))].map((k) => by.get(k)).filter((b): b is Shelf => !!b)
          : data.buildings;
    const s = text.trim().toLowerCase();
    const l = s ? base.filter((b) => b.name.toLowerCase().includes(s)) : base;
    return set === 'all' || area ? [...l].sort((x, y) => Number(!!y.picture) - Number(!!x.picture) || (y.outlook ?? -1) - (x.outlook ?? -1)) : l;
  }, [data, set, area, by, text]);
  let i = list.findIndex((b) => b.key === at);
  if (i < 0) i = Math.max(0, list.findIndex((b) => !!b.picture));
  const b = list[i] as Shelf | undefined;
  const turn = (d: number) => list.length && put({ at: list[(i + d + list.length) % list.length].key });
  const keys = useRef(turn);
  keys.current = turn;
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,dialog')) return;
      if (e.key === 'ArrowLeft') keys.current(-1);
      if (e.key === 'ArrowRight') keys.current(1);
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);
  const drag = useRef<number | null>(null);
  // The fan is sized to the room it has: the cards never stand under the row on top or the buttons below.
  const stage = useRef<HTMLElement>(null);
  const [room, setRoom] = useState({ h: 728, w: 818 });
  const there = !!data;
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const o = new ResizeObserver(() => setRoom({ h: el.clientHeight, w: el.clientWidth }));
    o.observe(el);
    return () => o.disconnect();
  }, [there]);
  const two = room.w < 700; // the title and the four buttons don't fit on one line
  const top = two ? 146 : 92;
  const big = Math.round(Math.max(170, Math.min(300, room.w * 0.72, (room.h - top - 158) / 1.36)));
  const mid = top + (big * 1.36) / 2;
  const z = big / 300;
  if (!data) return <Frame mood="studio" title="Studio"><Wait title={problem ? 'The Studio did not open' : undefined}>{problem ?? 'Opening the buildings…'}</Wait></Frame>;
  const l = b ? data.listings.find((x) => x.building_key === b.key) : null;
  const areas = [...new Set(data.buildings.map((x) => x.area))].sort();
  const ours = new Set(data.listings.map((x) => x.building_key));
  const own = l ? `&listing=${l.id}` : '';
  const call = data.pieces.filter((p) => needs(p, portal.me));
  const drafts = [...call, ...data.pieces.filter((p) => (p.status === 'draft' || p.status === 'waiting_ok') && !call.includes(p))];
  const sent = data.pieces.filter((p) => ['sent', 'posted', 'planned', 'ok'].includes(p.status));
  const next = data.buyers.filter((x) => !x.is_client && x.matches[0]?.key).slice(0, 3);
  const spots: [number, number, number, number, number][] = [
    [-2, -446 * z, 106 * z, -22.8, 180 * z],
    [-1, -261 * z, 46 * z, -13.1, 180 * z],
    [0, 0, 0, 0, big],
    [1, 261 * z, 46 * z, 13.1, 180 * z],
    [2, 446 * z, 106 * z, 22.8, 180 * z],
  ];
  const fan = list.length ? spots.map(([d, x, y, r, w]) => ({ d, x, y, r, w, b: list[(i + d + list.length * 3) % list.length] })).filter((s, _k, a) => a.findIndex((z) => z.b.key === s.b.key && Math.abs(z.d) < Math.abs(s.d)) < 0 && (list.length > 4 || Math.abs(s.d) * 2 < list.length + 1)) : [];
  const sub = area ? `${list.length} buildings in ${area}.` : set === 'today' ? `Today: the ${list.length} buildings in your viewings, briefs and enquiries.` : set === 'ours' ? 'The homes we have for sale.' : `The ${data.buildings.length} buildings the engine knows, of ${data.projects.toLocaleString('en-US')} projects.`;
  return (
    <Frame mood="studio" title="Studio" flush>
      <div className="st3 sl-wb">
        <Toolbox pieces={data.pieces.length} />
        <section ref={stage} className={'wb-p wb-stage' + (grid ? ' as-grid' : '')} aria-label="Pick a building">
          {!grid && <span className="pool" aria-hidden="true" style={{ top: 40, width: 760, height: 600 }} />}
          <div className={'sl-stop' + (two ? ' sl-2row' : '')}>
            <h1 className="disp">Pick a building.</h1>
            <span style={{ flex: 1 }} />
            {([['today', 'Today', data.today.length], ['ours', 'Our listings', ours.size], ['all', 'The market', data.buildings.length]] as [Set, string, number][]).map(([k, t, n]) => (
              <button key={k} className="wchip" type="button" aria-pressed={!area && set === k} onClick={() => put({ show: k, area: '', at: '' })}>
                {t} <small>{n}</small>
              </button>
            ))}
            <span className="sl-menu">
              <button className={'wchip' + (area ? ' sel' : '')} type="button" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
                {area || 'Area'}
                <Ic d={P.chev} s={14} />
              </button>
              {menu && (
                <span className="pan">
                  {area && <button type="button" onClick={() => { put({ area: '', at: '' }); setMenu(false); }}>Every area</button>}
                  {areas.map((a) => (
                    <button key={a} type="button" onClick={() => { put({ area: a, at: '' }); setMenu(false); }}>
                      {a}
                      <small>{data.buildings.filter((x) => x.area === a).length}</small>
                    </button>
                  ))}
                </span>
              )}
            </span>
          </div>
          <p className="wb-sub">{sub}</p>
          {grid ? (
            <>
              <div className="sl-gfind">
                <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Name of a building" aria-label="Name of a building" />
                <button type="button" className="wchip" onClick={() => { put({ grid: '' }); setText(''); }}>Back to the fan</button>
              </div>
              <div className="sl-grid">
                {list.map((x) => (
                  <BCard key={x.key} b={x} w={150} on={x.key === b?.key} sub={priceOf(x, data.listings.find((z) => z.building_key === x.key)) || x.area} onClick={() => nav('/studio/building/' + x.key)} />
                ))}
              </div>
              {!list.length && <Wait title="Nothing by that name">Try part of the name, or another area.</Wait>}
            </>
          ) : (
            <div
              className="sl-fan"
              onPointerDown={(e) => { drag.current = e.clientX; }}
              onPointerUp={(e) => {
                const d = drag.current == null ? 0 : e.clientX - drag.current;
                drag.current = null;
                if (Math.abs(d) > 50) turn(d < 0 ? 1 : -1);
              }}
            >
              {fan.map((s) => (
                <BCard
                  key={s.b.key}
                  b={s.b}
                  w={s.w}
                  on={s.d === 0}
                  sub={s.d === 0 ? [s.b.area, priceOf(s.b, l)].filter(Boolean).join(' · ') : undefined}
                  label={s.d === 0 ? `Open ${s.b.name}` : undefined}
                  onClick={() => (s.d === 0 ? nav('/studio/building/' + s.b.key) : put({ at: s.b.key }))}
                  style={{ position: 'absolute', left: `calc(50% + ${s.x}px)`, top: mid + s.y, transform: `translate(-50%,-50%) rotate(${s.r}deg)`, zIndex: 4 - Math.abs(s.d) }}
                />
              ))}
              {!list.length && <Wait title="Nothing here yet">Pick another set above.</Wait>}
              {b && (
                <div className="sl-foot" style={{ top: top + big * 1.36 + 20 }}>
                  <div>
                    <button className="rb" type="button" aria-label="The building before" onClick={() => turn(-1)}><Ic d={P.back} s={18} /></button>
                    <Link className="cta" to={l ? `/studio/pack?home=${b.key}${own}` : `/studio/create?home=${b.key}`}>
                      {l ? 'Make the whole pack' : 'Make a proposal'}
                      <Ic d={P.arrow} s={18} />
                    </Link>
                    <button className="rb" type="button" aria-label="The next building" onClick={() => turn(1)}><Ic d={P.next} s={18} /></button>
                  </div>
                  <p>{l ? `7 pieces, filled from the engine · with ${l.agent_name ?? 'the team'}` : 'On the market, not our listing'} · data to {day(data.data_as_of)}</p>
                  <button className="lnk" type="button" onClick={() => put({ grid: '1' })}>See {area || set !== 'all' ? `these ${list.length}` : `all ${list.length}`} as a grid</button>
                </div>
              )}
            </div>
          )}
        </section>
        <aside className="wb-p wb-made" aria-label="Made for this building">
          {desk?.tasks.filter((t) => t.job && !t.done_on && (t.owner_id === portal.me.id)).slice(0, 2).map((t) => (
            <Link key={t.id} className="wb-job" to={'/studio/job/' + t.id}>
              <span className="eyebrow">A job from {desk.people.find((p) => p.role === 'ceo')?.name ?? 'the CEO'}</span>
              <b>{desk.homes[t.job!.building_key]?.name}</b>
              <span className="s">for {names(t.job!.buyers.map((b) => first(desk.buyers.find((x) => x.id === b)?.name)))}{t.due ? ` · ${when(t.due, desk.today)}` : ''}</span>
              <Ic d={P.arrow} s={18} />
            </Link>
          ))}
          <div className="wb-h2">
            <span className="eyebrow">Make for</span>
            <div>
              <b>{b?.short ?? '—'}</b>
              <span>{l ? 'our listing' : ''}</span>
            </div>
          </div>
          {b && MADE.filter(([t]) => l || !['Post', 'Reel', 'Brochure', 'Listing text'].includes(t)).map(([t, s, to, d]) => (
            <Link key={t} className="wb-r" to={`${to}?home=${b.key}${to.endsWith('create') ? '' : own}`}>
              <span className="th ph">{['Listing text', 'What it costs', 'Proposal'].includes(t) || !b.picture ? <Ic d={d} /> : <img src={b.picture.src} alt="" />}</span>
              <span className="tx"><b>{t}</b><span className="s">{s}</span></span>
              <span className="ch"><Ic d={P.next} /></span>
            </Link>
          ))}
          {b && !l && <p className="et">Posts, reels and brochures are for our own listings: each one needs its advert permit.</p>}
          <span className="wb-hr" />
          <div className="wb-h2">
            <span className="eyebrow">Ready for you</span>
            <div>
              <b>{call.length ? `${call.length} need${call.length > 1 ? '' : 's'} you` : drafts.length ? `${drafts.length} draft${drafts.length > 1 ? 's' : ''}` : 'Next to make'}</b>
              <Link to="/studio/ready">See all</Link>
            </div>
          </div>
          {drafts.slice(0, 3).map((p) => (
            <Link key={p.id} className="wb-r dr" to={'/studio/open/' + p.id}>
              <span className="tx"><b>{p.title}</b><span className="s" style={call.includes(p) ? { color: '#fde68a' } : undefined}>{needs(p, portal.me) ?? stateOf(p)}</span></span>
              <span className="ch"><Ic d={P.next} /></span>
            </Link>
          ))}
          {drafts.length < 3 &&
            next.slice(0, 3 - drafts.length).map((x) => (
              <Link key={x.id} className="wb-r dr" to={`/studio/create?buyer=${x.id}&home=${x.viewing && x.matches[1] ? x.matches[1].key : x.matches[0].key}`}>
                <span className="tx"><b>Proposal for {x.name}</b><span className="s">{x.stage}</span></span>
                <span className="ch"><Ic d={P.next} /></span>
              </Link>
            ))}
        </aside>
        <section className="wb-p wb-recent" aria-label="Recent work">
          <div className="sl-rh"><b>Recent work</b></div>
          {sent.slice(0, 4).map((p) => (
            <Link key={p.id} className="it" to={'/studio/open/' + p.id}>
              <span><b>{p.title}</b><span className={'s' + (p.waiting ? ' w' : p.opens ? ' good' : '')}>{stateOf(p)}</span></span>
            </Link>
          ))}
          {!sent.length && <span className="s none">Nothing sent yet. What you send shows here, with who opened it.</span>}
          <Link className="lib" to="/studio/library">Library <Ic d={P.arrow} /></Link>
        </section>
      </div>
    </Frame>
  );
}
