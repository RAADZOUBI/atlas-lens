import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Building, Project } from '../../../shared/types';
import { api } from '../lib/api';
import { file } from '../lib/store';
import { cnt, change, fairOf, first, gap, handoverFacts, handoverLine, home, isReady, long, money, monYear, n0, names, openDeals, pct, person, save, short, sizeOf, stageName, stock, stop, unitRow, when, type Buyer, type Desk, type Shelfed } from './data';
import { dealForm, HomePick, listingForm, messageTo, openForm, priceForm } from './forms';
import { OwnerBorrowingCard } from './meters';
import { PageLine } from './review';
import { Bar, Call, Card, Demo, DeskPage, Face, Fig, Head, I, Nothing, Pic, Pills, Rt, SayLine, Segs, Tabs, Tag } from './ui';

// The Stockyard: what to sell, to whom, and at what price.

const stepTone = { push: 'g', cut: 'b', tell: 'y', drop: 'y', hold: 'v' } as const;
export const watch = (d: Desk, key: string, name: string) => { const on = !d.watches.some((w) => w.key === key); return save(() => api('/watch', { body: { key, on } }), on ? `${name} is on your watchlist.` : `${name} is off your watchlist.`, on ? { label: 'Open the watchlist', href: '/desk/watchlist' } : undefined); };

function HomeCard({ l, on, go }: { l: Shelfed; on: boolean; go: () => void }) {
  return (
    <button type="button" className={'home' + (on ? ' on' : '')} onClick={go}>
      <span className="im"><Pic at={l.b?.picture?.src} area={l.area} h={128} style={{ borderRadius: 0 }} /><span className="tl"><Rt r={l.rating} /></span><span className="bl"><span className="chip on-im">{money(l.asking_aed)}</span>{l.fair && <span className="chip on-im" style={{ color: (l.over ?? 0) > 0.08 ? '#fda4af' : (l.over ?? 0) > 0.05 ? '#fde68a' : '#a7f3d0' }}>fair {money(l.fair).replace('AED ', '')} {(l.over ?? 0) > 0 ? '+' : ''}{Math.round((l.over ?? 0) * 100)}%</span>}</span></span>
      <span className="bd"><b>{l.name}</b><small>{l.unit_type}{l.size_ft2 ? ` · ${n0(l.size_ft2)} ft²` : ''} · {l.area}</small><small>{l.days !== null && l.days <= 1 ? <b style={{ color: 'var(--lens-home-ink)', display: 'inline' }}>New, listed {l.days === 0 ? 'today' : 'yesterday'}</b> : <>{l.days !== null ? `${cnt(l.days, 'day')} · ` : ''}{cnt(l.leads ?? 0, 'lead')} · {l.viewings ?? 0} viewing{l.viewings === 1 ? '' : 's'}</>}</small><span className="row" style={{ marginTop: 6 }}><span className="row sp" style={{ gap: 0 }}>{l.fits.slice(0, 3).map((b) => <span key={b.id} style={{ marginRight: -6 }}><Face name={b.name} photo={b.photo} s={22} /></span>)}<small style={{ marginLeft: l.fits.length ? 12 : 0 }}>{l.fits.length ? `${l.fits.length} fit` : 'no buyer yet'}</small></span><span className={'chip ' + stepTone[l.act.do]}>{l.act.word}</span></span></span>
    </button>
  );
}
function Sheet({ d, l, close }: { d: Desk; l: Shelfed; close: () => void }) {
  const u = unitRow(l.b, l.unit_type), [at, setAt] = useState(0), pics = l.b?.pictures ?? [];
  const deals = openDeals(d).filter((x) => x.listing_id === l.id);
  const act: ReactNode = l.act.do === 'cut' ? <button className="btn pri" onClick={() => openForm(priceForm(d, l, l.fair))}>Cut to {money(l.fair)}</button> : l.act.do === 'push' ? <Link className="btn pri" to={'/studio/building/' + l.building_key}><I d="mega" s={14} /> Make its pieces</Link> : l.act.do === 'tell' ? <button className="btn pri" onClick={() => openForm(messageTo({ to: 'buyers of ' + l.name, text: `Hello, a quick update on ${l.name}. The handover date filed with DLD was ${long(l.b?.handover ?? null)}, and it has passed.${l.b?.pct_built ? ` The last reading shows ${l.b.pct_built}% built.` : ''} We will tell you as soon as the developer files a new date.` }))}>Write to buyers</button> : l.act.do === 'hold' && deals[0] ? <Link className="btn pri" to={'/desk/deals/' + deals[0].id}>Open {first(deals[0].name)}’s deal</Link> : <button className="btn pri" onClick={() => openForm(priceForm(d, l, l.fair))}>Change the price</button>;
  return (
    <Card cls="hot">
      <div className="row"><span className="dim sm sp">Our stock › {l.area}</span><button className="ib" aria-label="Close" onClick={close}><I d="x" /></button></div>
      <Pic at={pics[at]?.src ?? l.b?.picture?.src} area={l.area} h={190} style={{ borderRadius: 14 }}>{pics[at] && <span className="chip on-im" style={{ position: 'absolute', left: 9, bottom: 9, background: 'rgba(8,10,18,.8)', color: '#fff' }}>{pics[at].label}</span>}</Pic>
      {pics.length > 1 && <div className="row" style={{ gap: 7, overflowX: 'auto' }}>{pics.slice(0, 8).map((p, i) => <button key={p.src} type="button" onClick={() => setAt(i)} aria-label={p.name} style={{ padding: 0, border: i === at ? '1.5px solid var(--lens-home)' : '1.5px solid transparent', borderRadius: 9, background: 'none', flex: 'none' }}><Pic at={p.src} s={48} h={34} style={{ borderRadius: 7 }} /></button>)}</div>}
      <div className="row" style={{ alignItems: 'baseline' }}><h2 className="sp" style={{ fontSize: 17 }}>{l.name}</h2><b style={{ fontSize: 17 }}>{money(l.asking_aed)}</b></div>
      <p className="mut">{l.unit_type}{l.size_ft2 ? `, ${n0(l.size_ft2)} ft²` : ''}{l.floor ? `, floor ${l.floor}` : ''} · {handoverLine(l.b)}</p>
      <div className="in row"><Rt r={l.rating} big /><span className="sp"><b>{l.b?.place ? `${l.b.place.fifth} of its area` : 'Not placed yet'}</b><br /><span className="mut sm">{l.b?.odds_3y ? `Homes rated ${l.rating} beat their area ${l.b.odds_1y}% of the time over a year, ${l.b.odds_3y}% over three.` : 'Too few sales for a rating.'}</span></span></div>
      <div className="g2" style={{ gap: 10 }}>
        <Fig inn t="Fair price" v={money(l.fair)} s={l.over !== null ? `ours ${l.over > 0 ? '+' : ''}${(l.over * 100).toFixed(0)}%` : 'not published'} tone={(l.over ?? 0) > 0.08 ? 'dn' : ''} />
        <Fig inn t="Rent" v={pct(u?.net_yield ?? l.b?.net_yield) + ' net'} s={u?.leases_12m ? `${u.leases_12m} leases in a year` : 'from Ejari'} />
        <Fig inn t="Late handover" v={l.b?.risk ?? '—'} tone={l.b?.risk === 'High' ? 'dn' : l.b?.risk === 'Medium' ? 'wn' : 'up'} s={isReady(l.b) ? 'already handed over' : l.b?.handover ? handoverFacts({ filed: l.b.handover, built: l.b.pct_built, late: l.b.late_pct }, d.today).left : ''} />
        <Fig inn t="On the market" v={l.days !== null ? `${cnt(l.days, 'day')}` : '—'} s={`${cnt(l.leads ?? 0, 'lead')} · ${cnt(l.viewings ?? 0, 'viewing')} · ${cnt(l.offers ?? 0, 'offer')}`} />
      </div>
      <div className="in"><span className="dim sm">What to do</span><br /><b>{l.act.word}</b><span className="mut">: {l.act.why}.</span></div>
      <div className="row wrap" style={{ gap: 8 }}>{act}<Link className="btn" to={'/desk/building/' + l.building_key}>Building</Link><Link className="btn" to={'/studio/building/' + l.building_key}>Studio</Link><button className="btn" onClick={() => openForm(listingForm(d, l))}>Edit</button></div>
      <div><p className="dim sm" style={{ marginBottom: 4 }}>Buyers it fits</p><div className="ls">{l.fits.map((b) => <div key={b.id}><Face name={b.name} photo={b.photo} s={30} /><Link className="t" to={'/desk/buyers/' + b.id}><b>{b.name}</b><small>{b.kind} · {person(d, b.agent_id)?.name}</small></Link><b style={{ color: 'var(--lens-home-ink)' }}>{b.matches.find((m) => m.key === l.building_key)?.score}</b><Link className="btn s" to={`/studio/create?buyer=${b.id}&home=${l.building_key}`}>Propose</Link></div>)}{!l.fits.length && <p className="mut">None of your buyers yet.</p>}</div></div>
      {deals.length > 0 && <div><p className="dim sm" style={{ marginBottom: 4 }}>Deals on it</p><div className="ls">{deals.map((x) => <Link key={x.id} to={'/desk/deals/' + x.id}><span className="t"><b>{x.name}</b><small>{stageName(x.stage)}</small></span><span className="sm mut">{x.next_due ? when(x.next_due, d.today) : ''}</span></Link>)}</div></div>}
      <div className="kv"><span>Owner</span><span>{l.owner_name ?? '—'}</span><span>Agent</span><span>{person(d, l.agent_id)?.name ?? '—'}</span><span>Advert permit</span><span className={l.permit_ends && gap(l.permit_ends, d.today) < 14 ? 'dn' : ''}>{l.advert_permit ? `${l.advert_permit}, to ${short(l.permit_ends)}` : 'none'}</span><span>Leads from</span><span>Property Finder {l.leads_pf ?? 0}, Bayut {l.leads_by ?? 0}</span><span>Spent on adverts</span><span>{money(l.spend_aed)}{l.spend_aed && l.leads ? `, ${money(l.spend_aed / l.leads)} a lead` : ''}</span></div>
      <button className="lk" style={{ alignSelf: 'flex-start' }} onClick={() => openForm(dealForm(d, { listing: l.id }))}>Open a deal on it</button>
    </Card>
  );
}
export function Listings() {
  const [q, setQ] = useSearchParams();
  const [area, setArea] = useState('');
  return (
    <DeskPage title="Our listings">
      {(d) => {
        const all = stock(d), l = all.filter((x) => !area || x.area === area), areas = [...new Set(all.map((x) => x.area))];
        const cur = all.find((x) => x.id === q.get('open')) ?? null;
        const go = (id: string | null) => setQ(id ? { open: id } : {}, { replace: true });
        const push = l.filter((x) => x.act.do === 'push' || x.act.do === 'hold'), need = l.filter((x) => !push.includes(x));
        const cut = need.filter((x) => x.act.do === 'cut'), best = [...push].filter((x) => x.fits.length).sort((a, b) => (b.leads ?? 0) - (a.leads ?? 0))[0];
        return (
          <>
            <Head t="Stockyard" s="What to sell, to whom, and at what price."><button className="btn pri" onClick={() => openForm(listingForm(d))}><I d="plus" s={14} /> Add a listing</button><Link className="btn" to="/desk/import?what=listings">Import a list</Link></Head>
            <Tabs of="stock" d={d} />
            <PageLine d={d} page="listings">{all.length > 0 && <SayLine>{push.length} listing{push.length === 1 ? '' : 's'} to push or hold, {need.length} that need your decision.{cut.length ? ` ${cut.map((x) => x.name).join(' and ')} ask${cut.length === 1 ? 's' : ''} too much: ${cut.map((x) => `${Math.round((x.over ?? 0) * 100)}% over fair`).join(' and ')}.` : ''}{best ? ` ${best.name} moves best: show it to ${stop(names(best.fits.slice(0, 2).map((b) => b.name)))}` : ''}</SayLine>}</PageLine>
            {areas.length > 1 && <Pills v={area} on={setArea} of={[['', 'All areas', all.length], ...areas.map((a): [string, ReactNode, number] => [a, a, all.filter((x) => x.area === a).length])]} />}
            <div className={cur ? 'gm' : ''} style={cur ? { gridTemplateColumns: undefined } : undefined}>
              <div className="stk">
                {([['Push now', 'rated well, priced near fair', push], ['Needs your decision', 'one touch each: what to do is on the card', need]] as const).map(([t, s, g]) => g.length > 0 && <section key={t} className="col"><div className="row"><h2>{t}</h2><span className="dim sm">{g.length} · {s}</span><span className="sp" /><Demo on={d.demo} /></div><div className="shelf">{g.map((x) => <HomeCard key={x.id} l={x} on={cur?.id === x.id} go={() => go(cur?.id === x.id ? null : x.id)} />)}</div></section>)}
                {!all.length && <Card><Nothing t="No listings yet">Add the first one, or bring in your list.</Nothing></Card>}
              </div>
              {cur && <Sheet key={cur.id} d={d} l={cur} close={() => go(null)} />}
            </div>
          </>
        );
      }}
    </DeskPage>
  );
}

// --- the market --------------------------------------------------------------------------------------

type Row = Project & { picture: string | null };
export function Market() {
  const [q, setQ] = useSearchParams();
  const [res, setRes] = useState<{ total: number; all: number; items: Row[]; areas: [string, number][] } | null>(null);
  const [text, setText] = useState(q.get('q') ?? '');
  const g = (k: string) => q.get(k) ?? '';
  const set = (o: Record<string, string>) => { const n = new URLSearchParams(q); for (const [k, v] of Object.entries(o)) { if (v) n.set(k, v); else n.delete(k); } if (!('n' in o)) n.delete('n'); setQ(n, { replace: true }); };
  useEffect(() => { const t = setTimeout(() => { if (text !== (q.get('q') ?? '')) set({ q: text }); }, 250); return () => clearTimeout(t); }); // eslint-disable-line react-hooks/exhaustive-deps
  const url = q.toString();
  useEffect(() => { let on = true; const p = new URLSearchParams(url); if (!p.get('n')) p.set('n', '36'); if (!p.get('sort')) p.set('sort', 'rating'); void api<typeof res>('/market?' + p.toString()).then((r) => on && setRes(r), () => {}); return () => { on = false; }; }, [url]);
  const by = g('buyer');
  return (
    <DeskPage title="The market">
      {(d) => {
        const forBuyer = (id: string) => { const b = d.buyers.find((x) => x.id === id); if (!b) return set({ buyer: '' }); set({ buyer: id, area: b.brief.areas?.length === 1 ? b.brief.areas[0] : '', ours: (b.brief.areas?.length ?? 0) > 1 ? '1' : '', stage: b.brief.stage ?? '', beds: b.brief.beds ?? '', max: b.brief.max_aed ? String(b.brief.max_aed) : '', ft: b.brief.max_aed_ft2 ? String(b.brief.max_aed_ft2) : '', rating: b.brief.min_rating ?? '' }); };
        const buyer = d.buyers.find((x) => x.id === by);
        const csv = () => file('atlas-market.csv', 'project,area,developer,rating,stage,handover,typical_aed_ft2,fair_aed_ft2,net_yield,sales_12m\n' + (res?.items ?? []).map((p) => [p.name, p.area, p.developer, p.rating, p.off_plan ? 'off-plan' : 'ready', p.handover, p.sale_ft2 && Math.round(p.sale_ft2), p.fair_ft2 && Math.round(p.fair_ft2), p.net_yield && (p.net_yield * 100).toFixed(1) + '%', p.sales_12m].map((v) => `"${String(v ?? '')}"`).join(',')).join('\n'));
        const any = [...q.keys()].some((k) => k !== 'sort' && k !== 'n' && q.get(k));
        return (
          <>
            <Head engine t="Stockyard" s={`The market: ${n0(res?.all ?? d.counts.projects)} projects in Dubai, as the engine reads them.`}><button className="btn" onClick={csv}>Download this list</button></Head>
            <Tabs of="stock" d={d} />
            <Card>
              <div className="row wrap" style={{ gap: 8 }}>
                <input className="f" style={{ flex: '1 1 220px' }} type="search" placeholder="Project, developer or area" value={text} onChange={(e) => setText(e.target.value)} aria-label="Search the market" />
                <select className="f" value={by} onChange={(e) => forBuyer(e.target.value)} aria-label="For a buyer"><option value="">For any buyer</option>{d.buyers.filter((b) => !b.is_client).map((b) => <option key={b.id} value={b.id}>For {b.name}</option>)}</select>
                <select className="f" value={g('area')} onChange={(e) => set({ area: e.target.value })} aria-label="Area"><option value="">All areas</option>{res?.areas.map(([a, n]) => <option key={a} value={a}>{a} ({n})</option>)}</select>
                <select className="f" value={g('beds')} onChange={(e) => set({ beds: e.target.value })} aria-label="Beds"><option value="">Any size</option>{['Studio', '1 bed', '2 bed', '3 bed'].map((b) => <option key={b}>{b}</option>)}</select>
                <select className="f" value={g('max')} onChange={(e) => set({ max: e.target.value })} aria-label="Price up to"><option value="">Any price</option>{[...new Set([750e3, 1e6, 1.5e6, 2e6, 3e6, 4e6, 6e6, 1e7, ...(Number(g('max')) ? [Number(g('max'))] : [])])].sort((a, b) => a - b).map((v) => <option key={v} value={v}>up to {money(v)}</option>)}</select>
                <select className="f" value={g('rating')} onChange={(e) => set({ rating: e.target.value })} aria-label="Rated from"><option value="">Any rating</option>{['AAA', 'AA', 'A', 'BBB', 'BB', 'B'].map((r) => <option key={r} value={r}>{r} or better</option>)}</select>
                <select className="f" value={g('sort') || 'rating'} onChange={(e) => set({ sort: e.target.value })} aria-label="Sort by"><option value="rating">Best rated</option><option value="sales">Most sold</option><option value="yield">Highest rent</option><option value="price">Lowest AED/ft²</option><option value="handover">Soonest handover</option></select>
              </div>
              <div className="row wrap" style={{ gap: 8 }}><Segs label="Stage" v={g('stage')} on={(v) => set({ stage: v })} of={[['', 'Any'], ['off-plan', 'Off-plan'], ['ready', 'Ready']]} /><button className={'btn s'} aria-pressed={g('ours') === '1'} onClick={() => set({ ours: g('ours') ? '' : '1', area: '' })}>{g('ours') ? '✓ ' : ''}Our three areas</button><button className="btn s" onClick={() => set({ reading: g('reading') ? '' : 'below' })}>{g('reading') ? '✓ ' : ''}Below fair price</button>{any && <button className="lk" onClick={() => { setText(''); setQ({}, { replace: true }); }}>Clear all</button>}<span className="sp" /><b>{res ? n0(res.total) : '…'}</b><span className="mut">{res?.total === 1 ? 'project' : 'projects'}{buyer ? ` for ${buyer.name}` : ''}</span></div>
            </Card>
            <OwnerBorrowingCard area={g('area')} pick={(a) => set({ area: a, ours: '' })} />
            <div className="shelf">{res?.items.map((p) => { const u = (g('beds') && p.units.find((x) => x.type === g('beds'))) || [...p.units].sort((a, b) => (b.sales_12m ?? 0) - (a.sales_12m ?? 0))[0]; return <Link key={p.key} className="home" to={'/desk/project/' + p.key + (by ? '?buyer=' + by : '')}><span className="im"><Pic at={p.picture} area={p.area} h={128} style={{ borderRadius: 0 }} /><span className="tl"><Rt r={p.rating} />{p.off_plan && <span className="chip on-im">Off-plan</span>}</span><span className="bl">{u?.price_aed ? <span className="chip on-im">{u.type} {money(u.price_aed).replace('AED ', '')}</span> : <span />}{p.reading && <span className="chip on-im" style={{ color: /below/.test(p.reading) ? '#a7f3d0' : /above/.test(p.reading) ? '#fda4af' : '#fff' }}>{p.reading}</span>}</span></span><span className="bd"><b className="cut">{p.name}</b><small className="cut">{p.area}{p.developer ? ' · ' + p.developer : ''}</small><small>{p.off_plan ? (p.handover ? 'hands over ' + monYear(p.handover) : 'no handover date') : 'ready'}{p.pct_built !== null && p.off_plan ? ` · ${p.pct_built}% built` : ''}</small><small>{p.sales_12m ?? 0} sold in 12 months{p.net_yield ? ` · ${pct(p.net_yield)} net` : ''}</small></span></Link>; })}</div>
            {res && res.total > res.items.length && <button className="btn" style={{ alignSelf: 'center' }} onClick={() => set({ n: String(Math.min(120, res.items.length + 36)) })}>{res.items.length >= 120 ? 'Narrow the search to see the rest' : `Show more, ${n0(res.total - res.items.length)} left`}</button>}
            {res && !res.items.length && <Card><Nothing t="Nothing in Dubai meets all of that">Take one filter off.</Nothing></Card>}
            <p className="foot">The ratings of projects outside our 408 scored buildings are the engine’s v4 preview: for your eyes, never in a piece that is sent. A dash means the engine has not published it. Data to {long(d.engine.data_as_of?.slice(0, 10) ?? null)}.</p>
          </>
        );
      }}
    </DeskPage>
  );
}

// --- compare -------------------------------------------------------------------------------------------

type Cmp = { homes: Building[]; scores: Record<string, unknown> };
export function Compare() {
  const [q, setQ] = useSearchParams();
  const keys = q.getAll('h').slice(0, 4), url = keys.join(','), by = q.get('buyer') ?? '';
  const [res, setRes] = useState<Cmp | null>(null);
  const [bed, setBed] = useState(q.get('beds') ?? '');
  useEffect(() => { if (!url) return setRes({ homes: [], scores: {} }); void api<Cmp>('/homes?keys=' + encodeURIComponent(url)).then(setRes, () => {}); }, [url]);
  const put = (l: string[], b = by) => setQ([...l.map((h): [string, string] => ['h', h]), ...(b ? ([['buyer', b]] as [string, string][]) : [])], { replace: true });
  return (
    <DeskPage title="Compare">
      {(d) => {
        const buyer = d.buyers.find((x) => x.id === by), hs = keys.map((k) => res?.homes.find((h) => h.key === k)).filter((x): x is Building => !!x);
        const type = bed || buyer?.brief.beds || '2 bed';
        const u = (h: Building) => unitRow(h, type), size = (h: Building) => u(h)?.size_ft2 ?? null, ours = (h: Building) => d.listings.find((l) => l.building_key === h.key && l.unit_type.startsWith(type));
        const price = (h: Building) => ours(h)?.asking_aed ?? u(h)?.price_aed ?? null, fair = (h: Building) => fairOf(h, type, ours(h)?.size_ft2 ?? size(h));
        const best = (v: (number | null | undefined)[], up = true) => { const n = v.filter((x): x is number => x != null); return n.length > 1 ? (up ? Math.max(...n) : Math.min(...n)) : null; };
        type R = [string, (h: Building) => ReactNode, ((h: Building) => number | null | undefined)?, boolean?];
        const rows: [string, R[]][] = [
          ['The price', [[`A typical ${type}`, (h) => <>{money(price(h))}{ours(h) && <small>our listing, asking</small>}</>, price, false], ['Size', (h) => (u(h)?.size_ft2 ? n0(ours(h)?.size_ft2 ?? size(h)) + ' ft²' : '—'), size], ['Fair price', (h) => money(fair(h))], ['Against fair', (h) => { const p = price(h), f = fair(h); return p && f ? <span className={p / f > 1.05 ? 'dn' : p / f < 0.98 ? 'up' : ''}>{p > f ? '+' : ''}{((p / f - 1) * 100).toFixed(0)}%</span> : '—'; }, (h) => { const p = price(h), f = fair(h); return p && f ? p / f : null; }, false], ['Sold in 12 months', (h) => u(h)?.sales_12m ?? '—', (h) => u(h)?.sales_12m]]],
          ['The outlook', [['Atlas Outlook', (h) => <span className="row" style={{ gap: 7 }}><Rt r={h.rating} />{h.outlook ?? '—'}</span>, (h) => h.outlook], ['Beat its area, 3 years', (h) => (h.odds_3y ? h.odds_3y + '%' : '—'), (h) => h.odds_3y], ['Place in its area', (h) => (h.place ? h.place.fifth : '—')]]],
          ['Living there', [['Ready', (h) => handoverLine(h)], ['Late handover risk', (h) => <span className={h.risk === 'High' ? 'dn' : h.risk === 'Medium' ? 'wn' : ''}>{h.risk ?? '—'}</span>], ['Life around it', (h) => (h.life.rank ? h.life.rank + ' of 100' : '—'), (h) => h.life.rank], ['Schools within 2 km', (h) => h.life.schools ?? '—', (h) => h.life.schools], ['To the beach', (h) => (h.life.beach_km ? h.life.beach_km.toFixed(1) + ' km' : '—'), (h) => h.life.beach_km, false]]],
          ['Renting it out', [['Rent, net a year', (h) => pct(u(h)?.net_yield ?? h.net_yield), (h) => u(h)?.net_yield ?? h.net_yield], ['Service charge', (h) => (h.charge_ft2 ? `AED ${h.charge_ft2.toFixed(1)}/ft²` : '—'), (h) => h.charge_ft2, false], ['Leases in 12 months', (h) => u(h)?.leases_12m ?? '—', (h) => u(h)?.leases_12m]]],
        ];
        const pool = [...new Set([...(buyer ? (d.fits[buyer.id] ?? []).map((f) => f.key) : []), ...d.listings.map((l) => l.building_key), ...d.watches.filter((w) => !w.key.startsWith('p:')).map((w) => w.key)])].filter((k) => !keys.includes(k)).slice(0, 6);
        return (
          <>
            <Head t="Stockyard" s="Compare up to four homes side by side, on the engine’s numbers."><select className="f" value={type} onChange={(e) => setBed(e.target.value)} aria-label="Type of home">{['Studio', '1 bed', '2 bed', '3 bed', '4 bed'].map((b) => <option key={b}>{b}</option>)}</select><select className="f" value={by} onChange={(e) => put(keys, e.target.value)} aria-label="For a buyer"><option value="">For no one yet</option>{d.buyers.filter((b) => !b.is_client).map((b) => <option key={b.id} value={b.id}>For {b.name}</option>)}</select>{hs.length > 1 && <Link className="btn pri" to={`/studio/create?${buyer ? 'buyer=' + buyer.id + '&' : ''}${keys.map((k) => 'home=' + k).join('&')}`}>Send it as a comparison</Link>}</Head>
            <Tabs of="stock" d={d} />
            <Card>
              {hs.length > 0 && <div className="tw"><table className="cmp"><thead><tr><th style={{ width: 170 }} />{hs.map((h) => <th key={h.key} style={{ minWidth: 170 }}><Pic at={h.picture?.src} area={h.area} h={92} /><span className="row" style={{ marginTop: 8 }}><Link to={'/desk/building/' + h.key} className="sp" style={{ color: 'var(--ink)', fontSize: 14, fontWeight: 600, whiteSpace: 'normal' }}>{h.name}</Link><button className="ib" aria-label={`Take ${h.name} out`} onClick={() => put(keys.filter((k) => k !== h.key))}><I d="x" s={13} /></button></span><span className="dim">{h.area}</span></th>)}{hs.length < 4 && <th style={{ minWidth: 190, verticalAlign: 'top', whiteSpace: 'normal' }}><HomePick label="Add a home" value={null} onPick={(k) => k && put([...keys, k])} /></th>}</tr></thead>
                <tbody>{rows.map(([t, rs]) => [<tr key={t}><td colSpan={hs.length + 2} className="dim sm" style={{ paddingTop: 16 }}>{t}</td></tr>, ...rs.map(([n, f, v, up = true]) => { const b = v ? best(hs.map(v), up) : null; return <tr key={t + n}><td className="mut">{n}</td>{hs.map((h) => <td key={h.key} style={b !== null && v?.(h) === b ? { color: 'var(--up-ink)', fontWeight: 600 } : undefined}>{f(h)}</td>)}{hs.length < 4 && <td />}</tr>; })])}</tbody></table></div>}
              {!hs.length && res && <div style={{ maxWidth: 420 }}><HomePick label="Start with a home" value={null} onPick={(k) => k && put([k])} /></div>}
              {pool.length > 0 && hs.length < 4 && <><p className="dim sm">{buyer ? `What fits ${buyer.name}, your listings and your watchlist` : 'Your listings and your watchlist'}</p><div className="row wrap" style={{ gap: 8 }}>{pool.map((k) => { const h = home(d, k); const f = d.fits[by]?.find((x) => x.key === k); return h || f ? <button key={k} className="btn s" onClick={() => put([...keys, k])}><I d="plus" s={12} /> {h?.name ?? f?.name}</button> : null; })}</div></>}
            </Card>
            {hs.length > 1 && <p className="foot">Green is the best of these on that line. Prices are the asking price where it is our listing, and a typical sale otherwise. The fair price stays in here: a comparison that is sent shows the asking price and the rating.</p>}
          </>
        );
      }}
    </DeskPage>
  );
}

export function Watchlist() {
  const [pick, setPick] = useState(false);
  return (
    <DeskPage title="Watchlist">
      {(d) => {
        const items = d.watches.map((w) => ({ w, b: home(d, w.key), p: d.projects[w.key] })).filter((x) => x.b || x.p);
        const ch = new Map(d.dubai.changed.items.map((c) => [c.key, c]));
        const flip = (key: string, alerts: string[], a: string) => void save(() => api('/watch', { body: { key, on: true, alerts: alerts.includes(a) ? alerts.filter((x) => x !== a) : [...alerts, a] } }));
        return (
          <>
            <Head t="Stockyard" s="Watchlist: what you follow, and what moved since the last update."><button className="btn pri" onClick={() => setPick(!pick)}><I d="plus" s={14} /> Watch a building</button></Head>
            <Tabs of="stock" d={d} />
            {pick && <Card><HomePick autoFocus value={null} onPick={(k, h) => { if (k) { void watch(d, k, h?.name ?? 'It'); setPick(false); } }} /></Card>}
            <Card t="Watching" note={String(items.length)} tag="ENGINE">
              <div className="ls">{items.map(({ w, b, p }) => { const n = (b ?? p)!, c = ch.get(w.key); return <div key={w.key} className="wrap" style={{ rowGap: 8 }}><Pic at={b ? b.picture?.src : p?.pictures[0]} area={n.area} s={56} /><Link className="t" to={b ? '/desk/building/' + w.key : '/desk/project/' + w.key} style={{ flexBasis: 200 }}><b>{n.name}</b><small>{n.area} · {b ? handoverLine(b) : p?.handover ? (p.off_plan ? 'hands over ' : 'handed over ') + monYear(p.handover) : ''}</small>{c && <small className={/up/.test(c.kind) ? 'up' : 'dn'}>today’s reading: {c.was ?? '—'} to {c.now ?? '—'}</small>}</Link><span className="sm r" style={{ width: 96 }}>AED {n0(n.sale_ft2)}/ft²<br /><span className="dim">{n.sales_12m ?? 0} sold a year</span></span><Rt r={n.rating} /><span className="row wrap" style={{ gap: 5 }}>{['Rating', 'Price', 'Sales', 'Handover'].map((a) => <button key={a} className={'chip' + (w.alerts.includes(a) ? ' v' : '')} aria-pressed={w.alerts.includes(a)} onClick={() => flip(w.key, w.alerts, a)}>{a}</button>)}</span><button className="ib" aria-label={`Stop watching ${n.name}`} onClick={() => void watch(d, w.key, n.name)}><I d="x" s={14} /></button></div>; })}{!items.length && <Nothing t="You follow nothing yet">Watch a building from its page, or add one here.</Nothing>}</div>
              {items.length > 1 && <div className="row"><Link className="btn" to={'/desk/compare?' + items.filter((x) => x.b).slice(0, 4).map((x) => 'h=' + x.w.key).join('&')}>Compare the first four</Link></div>}
            </Card>
            <p className="foot">What moved is read when the engine publishes a new month. Last data: {long(d.engine.data_as_of?.slice(0, 10) ?? null)}.</p>
          </>
        );
      }}
    </DeskPage>
  );
}
export const useOnceMemo = useMemo;
void Bar; void Call; void Tag; void change; void sizeOf; export type { Buyer };
