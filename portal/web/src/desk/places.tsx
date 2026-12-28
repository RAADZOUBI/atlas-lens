import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { Building, Project } from '../../../shared/types';
import { api } from '../lib/api';
import { copyText, say } from '../lib/store';
import { cnt, dated, pc, PRICE_NOTE, fairOf, gap, handoverFacts, handoverLine, isReady, lateChance, long, money, month, monYear, n0, openDeals, pct, person, short, stageName, stock, when, type Buyer, type Desk } from './data';
import { dealForm, listingForm, messageTo, openForm } from './forms';
import { areaPrice, useAreaPrices, VisaDemandCard } from './meters';
import { watch } from './stock';
import { Bar, Call, Card, Crumb, Demo, DeskPage, Face, Fig, Head, I, Nothing, Pic, Pills, Rt, SayLine, Spark, Tabs, Tag } from './ui';

// A building, a project, a developer, and the market around them. The engine's numbers, and our own business there.

type Why = { building?: { rating?: { cap?: string | null; capped?: boolean } }; project?: { forward?: { parts?: [string, string, number][]; lookalikes?: string; of?: number }; model?: { inputs?: [string, string, number][]; pred_pts?: number }; timing?: { stage?: string; price_pos?: string; path_next_pct?: number } } };
type ScoreFile = Record<string, { score: number | null; sure: number | null; parts?: { name: string; score: number | null; text: string }[]; why?: string }>;
type HomeFile = { building: Building; project: Project | null; why: Why | null; scores: ScoreFile | null; towers: { key: string; name: string; rating: string | null }[] };
type ProjectFile = { project: Project; buildings: Building[]; why: Why | null; scores: ScoreFile | null; area: { key: string; name: string; rating: string | null; sales_12m: number | null; picture: string | null; off_plan: boolean }[] };
function useFile<T>(url: string): { f: T | null; problem: string | null } {
  const [s, set] = useState<{ url: string; f: T | null; problem: string | null }>({ url, f: null, problem: null });
  useEffect(() => { let on = true; void api<T>(url).then((f) => on && set({ url, f, problem: null }), (e) => on && set({ url, f: null, problem: e instanceof Error ? e.message : 'It did not load.' })); return () => { on = false; }; }, [url]);
  return s.url === url ? s : { f: null, problem: null };
}
const PART: Record<string, string> = { model: 'Model', cheap: 'Price', lookalike: 'Lookalikes' };
const INPUT: Record<string, (v: string) => string> = {
  sell_through: (v) => `Sold through ${v} of its units`, n_90: (v) => `${v} in the last 90 days`, n_365: (v) => `${v} in a year`, units: (v) => `Size: ${v}`, rel_dubai: (v) => `${v}’s price`.replace('Dubai’s', 'Dubai’s'), mom_6m: (v) => `Prices over 6 months: ${v}`, mom_12m: (v) => `Prices over 12 months: ${v}`, yrs_since_launch: (v) => `${v} since launch`, log_ppsm: (v) => `Price level: ${v}`, rel_area: (v) => `Priced ${v}`, offplan_share: (v) => `Off-plan share: ${v}`, yrs_since_handover: (v) => (/not/.test(v) ? 'Not handed over yet' : `${v} since handover`),
};
const sign = (n: number, dp = 2) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(dp);
function WhyCard({ why, rating }: { why: Why | null; rating: string | null }) {
  const f = why?.project?.forward, m = why?.project?.model;
  if (!f?.parts?.length) return <Card t="Why this rating" tag="ENGINE"><p className="mut">{rating ? 'The engine has not published what this rating is made of.' : 'Not rated yet: a rating needs at least 10 sales in six months.'}</p></Card>;
  const max = Math.max(...f.parts.map((p) => Math.abs(p[2])), 0.01);
  const looks = (f.lookalikes ?? '').split(';').map((x) => x.trim()).filter(Boolean);
  return (
    <Card t={`Why ${rating ?? 'this score'}`} note="what the rating is made of" tag="ENGINE">
      <div className="col">{f.parts.map(([k, t, v]) => <div key={k} className="row"><span className="sp"><b>{PART[k] ?? k}</b><br /><span className="mut sm">{t}</span></span><span className="why"><i style={{ [v < 0 ? 'right' : 'left']: '50%', width: `${(Math.abs(v) / max) * 50}%`, background: v < 0 ? '#fb7185' : '#4ade80' }} /></span><span className={'num r ' + (v < 0 ? 'dn' : 'up')} style={{ width: 46 }}>{sign(v)}</span></div>)}</div>
      <div className="g2" style={{ borderTop: '1px solid var(--glass-line)', paddingTop: 12 }}>
        <div className="col" style={{ gap: 6 }}><span className="dim sm">Strongest inputs</span>{(m?.inputs ?? []).slice(0, 8).map(([k, t, v]) => <div key={k} className="row sm"><span className={v < 0 ? 'dn' : 'up'} style={{ width: 9 }}>{v < 0 ? '−' : '+'}</span><span className="sp">{INPUT[k]?.(t) ?? t}</span><span className="num dim">{sign(v)}</span></div>)}</div>
        <div className="col" style={{ gap: 6 }}><span className="dim sm">Lookalikes, against their areas</span>{looks.map((l) => { const [n, p] = l.split(':'); return <div key={l} className="row sm"><span className="sp cut">{n}</span><span className={/−|-/.test(p ?? '') ? 'dn' : 'up'}>{p}</span></div>; })}{!looks.length && <span className="mut sm">None close enough.</span>}</div>
      </div>
      {why?.building?.rating?.capped && <p className="wn sm">Capped: {why.building.rating.cap}</p>}
    </Card>
  );
}
function Units({ b, p }: { b?: Building; p?: Project }) {
  const u = b?.units ?? p?.units ?? [];
  if (!u.length) return null;
  return <Card t="Homes in it" note="typical sales in the last 12 months" tag="DLD + EJARI"><div className="tw"><table><thead><tr><th>Home</th><th className="r">Size</th><th className="r">Typical price</th><th className="r">AED/ft²</th><th className="r">Fair AED/ft²</th><th>Reads</th><th className="r">Sold</th><th className="r">Rent, net</th></tr></thead><tbody>{u.map((x) => <tr key={x.type}><td><b>{x.type}</b></td><td className="r num">{x.size_ft2 ? n0(x.size_ft2) + ' ft²' : '—'}</td><td className="r num">{money(x.price_aed)}</td><td className="r num">{n0(x.price_ft2)}</td><td className="r num">{n0(x.fair_ft2)}</td><td className={/below/.test(x.reading ?? '') ? 'up' : /above/.test(x.reading ?? '') ? 'dn' : 'mut'}>{x.reading ?? '—'}</td><td className="r num">{x.sales_12m ?? '—'}</td><td className="r num">{pct(x.net_yield)}</td></tr>)}</tbody></table></div></Card>;
}
const SC: [string, string, string][] = [['atlas', 'Atlas', 'everything together'], ['asset', 'Asset', 'price level and growth'], ['pulse', 'Pulse', 'activity now'], ['alpha', 'Alpha', 'against its peers'], ['gravity', 'Gravity', 'people, life, money']];
function Scores({ s }: { s: ScoreFile | null }) {
  const [at, setAt] = useState('');
  if (!s || !Object.keys(s).length) return null;
  const x = s[at];
  return <Card t="On the Lens" note="scores out of 10, for your eyes" right={<Link to="/lens">Open the Lens</Link>} tag="ENGINE"><div className="g5">{SC.filter(([k]) => s[k]).map(([k, n]) => <button key={k} type="button" className="in" style={k === at ? { borderColor: 'var(--lens-home)' } : undefined} onClick={() => setAt(at === k ? '' : k)}><span className="dim sm">{n}</span><br /><b style={{ fontSize: 17 }}>{s[k].score?.toFixed(1) ?? '—'}</b><Bar v={s[k].score ?? 0} of={10} /></button>)}</div>{x && <div className="col" style={{ gap: 6 }}>{x.parts?.map((p) => <p key={p.name} className="mut"><b style={{ color: 'var(--ink)' }}>{p.name}{p.score !== null ? ` ${p.score.toFixed(1)}` : ''}</b>: {p.text}</p>)}{x.sure !== null && <p className="foot">{x.sure}% sure of this score.</p>}</div>}</Card>;
}
function OurBusiness({ d, keys, name }: { d: Desk; keys: string[]; name: string }) {
  const l = stock(d).filter((x) => keys.includes(x.building_key)), ds = openDeals(d).filter((x) => keys.includes(x.building_key)), own = d.deals.filter((x) => keys.includes(x.building_key) && x.stage === 'closed');
  return <Card t="Our business here" demo={d.demo} right={<button className="lk" onClick={() => openForm(listingForm({ ...d, listings: d.listings }))}>Add a listing</button>}><div className="ls">{l.map((x) => <Link key={x.id} to={'/desk/listings?open=' + x.id}><Face name={person(d, x.agent_id)?.name} photo={person(d, x.agent_id)?.photo} /><span className="t"><b>Our listing: {x.unit_type}, {money(x.asking_aed)}</b><small>{x.fair ? `fair ${money(x.fair)} · ` : ''}{x.act.word.toLowerCase()}</small></span>{x.over !== null && x.over > 0.05 && <span className="chip y">over fair {Math.round(x.over * 100)}%</span>}</Link>)}{ds.map((x) => <Link key={x.id} to={'/desk/deals/' + x.id}><Face name={x.name} photo={d.buyers.find((b) => b.id === x.buyer_id)?.photo} /><span className="t"><b>{x.name}: {stageName(x.stage).toLowerCase()}</b><small>{x.next_step}{x.next_due ? ', ' + when(x.next_due, d.today) : ''}</small></span></Link>)}{!l.length && !ds.length && <p className="mut">{own.length ? `${own.length} closed deal${own.length > 1 ? 's' : ''} in ${name}.` : `Nothing in ${name} yet.`}</p>}</div></Card>;
}
export function whoFits(d: Desk, b: Building): { x: Buyer; score: number | null; line: string }[] {
  return d.buyers.filter((x) => !x.is_client).map((x) => {
    const m = x.matches.find((q) => q.key === b.key)?.score ?? null, q = x.brief;
    const u = b.units.find((k) => q.beds && k.type.startsWith(q.beds)) ?? null;
    const yes = [q.areas?.length ? q.areas.includes(b.area) : null, q.stage && q.stage !== 'any' ? (q.stage === 'ready') === isReady(b) : null, q.beds ? !!u : null, q.max_aed && u?.price_aed ? u.price_aed <= q.max_aed : null].filter((v) => v !== null);
    const met = yes.filter(Boolean).length;
    return { x, score: m, line: yes.length ? `${met} of ${yes.length} asks met` : 'no brief yet', w: m ?? (yes.length ? (met / yes.length) * 60 : 0), all: yes.length > 0 && met === yes.length };
  }).filter((r) => r.score !== null || r.all).sort((a, b2) => b2.w - a.w).slice(0, 5);
}
function Fits({ d, b }: { d: Desk; b: Building }) {
  const l = whoFits(d, b);
  return <Card t="Buyers who fit" note="the brief against the building" demo={d.demo}><div className="ls">{l.map(({ x, score, line }) => <div key={x.id}><Face name={x.name} photo={x.photo} s={32} /><Link className="t" to={'/desk/buyers/' + x.id}><b>{x.name}</b><small>{x.kind} · {line}</small></Link>{score !== null && <b style={{ color: 'var(--lens-home-ink)' }}>{score}</b>}<Link className="btn s" to={`/studio/create?buyer=${x.id}&home=${b.key}`}>Propose</Link></div>)}{!l.length && <p className="mut">None of your buyers asks for this.</p>}</div></Card>;
}
function Hand({ b, d }: { b: Building | Project; d: Desk }) {
  const ready = 'risk' in b ? isReady(b as Building) : !b.off_plan;
  const past = !ready && b.handover && gap(d.today, b.handover) > 0;
  const dev = 'risk_dev' in b ? (b as Project).risk_dev : null;
  return <Card t={ready ? 'Handed over' : 'Build and handover'} tag="DLD">{!ready && <Bar v={b.pct_built ?? 0} of={100} c={past ? 'r' : ''} />}<div className="g4" style={{ gap: 10 }}><Fig inn t={ready ? 'Ready' : 'Filed handover'} v={ready ? ('risk' in b ? handoverLine(b as Building).replace('Ready since ', '') : monYear(b.handover)) : long(b.handover)} tone={past ? 'dn' : ''} s={past ? 'the date has passed' : ready ? '' : b.handover ? when(b.handover, d.today) : ''} /><Fig inn t="Built" v={ready ? 'Yes' : b.pct_built !== null ? b.pct_built + '%' : 'Not filed'} s={b.built_on ? 'read ' + short(b.built_on) : ''} />{(() => { const c = lateChance(b.handover, b.late_pct, d.today), f = handoverFacts({ filed: b.handover, built: b.pct_built, late: b.late_pct }, d.today); return ready || c !== null || !b.handover ? <Fig inn t="Chance of late" v={ready ? 'None' : c !== null ? c + '%' : '—'} tone={(c ?? 0) >= 40 && !ready ? 'dn' : ''} s={'risk' in b ? `risk: ${(b as Building).risk ?? '—'}` : ''} /> : <Fig inn t="Time left" v={f.left} tone={f.bad ? 'dn' : ''} s={f.built} />; })()}<Fig inn t="The developer" v={dev?.done != null ? `${dev.done} handed over` : '—'} s={dev?.late != null ? `${dev.late} late now` : ''} /></div>{'risk_note' in b && (b as Building).risk_note && <p className="mut">{dated((b as Building).risk_note)}.</p>}</Card>;
}
const spec = (b: Building): string => `${b.name}, ${b.area}\n${b.rating ? `Atlas Outlook: ${b.rating}\n` : ''}${handoverLine(b)}\n${b.units.filter((u) => u.price_aed).slice(0, 3).map((u) => `${u.type}: about ${money(u.price_aed)}${u.size_ft2 ? `, ${n0(u.size_ft2)} ft²` : ''}`).join('\n')}`;

export function BuildingPage() {
  const { key = '' } = useParams();
  const { f, problem } = useFile<HomeFile>('/home/' + key);
  const [at, setAt] = useState(0);
  return (
    <DeskPage title={f?.building.name ?? 'Building'}>
      {(d) => {
        if (!f) return <Card><Nothing t={problem ? 'No such building' : 'Opening…'}>{problem}</Nothing></Card>;
        const b = f.building, p = f.project, on = d.watches.some((w) => w.key === b.key), u = [...b.units].sort((x, y) => (y.sales_12m ?? 0) - (x.sales_12m ?? 0))[0];
        const pic = b.pictures[at] ?? b.picture;
        return (
          <>
            <Crumb of={[['/desk/news', 'Market'], ['/desk/market?area=' + encodeURIComponent(b.area), b.area], ...(p && p.buildings.length > 1 ? ([['/desk/project/' + p.key, 'The project']] as [string, string][]) : [])]} last={b.name} />
            <Card>
              <div className="hero">
                <div className="col"><Pic at={pic?.src} area={b.area} h={264} style={{ borderRadius: 14 }}>{pic && <span className="chip" style={{ position: 'absolute', left: 10, bottom: 10, background: 'rgba(8,10,18,.8)', color: '#fff' }}>{pic.label}</span>}</Pic>{b.pictures.length > 1 && <div className="row" style={{ gap: 6, overflowX: 'auto' }}>{b.pictures.slice(0, 9).map((q, i) => <button key={q.src} aria-label={q.name} onClick={() => setAt(i)} style={{ padding: 0, background: 'none', border: i === at ? '1.5px solid var(--lens-home)' : '1.5px solid transparent', borderRadius: 9, flex: 'none' }}><Pic at={q.src} s={50} h={36} style={{ borderRadius: 7 }} /></button>)}</div>}</div>
                <div className="col">
                  <div className="row wrap"><h1>{b.name}</h1><span className="chip">{handoverLine(b)}</span><Tag>ENGINE</Tag></div>
                  <p className="mut">{b.area}{b.homes ? ` · ${cnt(b.homes, 'home')} in the project` : ''}{b.developer && <> · <Link to={'/desk/developer?name=' + encodeURIComponent(b.developer)}>{b.developer}</Link></>}</p>
                  <div className="g3" style={{ gap: 10 }}>
                    <div className="in row" style={{ borderColor: 'var(--lens-home)' }}><Rt r={b.rating} big /><span><b>{b.outlook !== null ? `Outlook ${b.outlook}` : 'Not rated'}</b> <Call t={b.timing} /><br /><span className="mut sm">{b.place ? `${b.place.fifth.toLowerCase()} of ${b.place.of} in ${b.area}` : 'under 10 sales in six months'}</span></span></div>
                    <Fig inn t="Fair price" v={b.fair_ft2 ? `AED ${n0(b.fair_ft2)}/ft²` : '—'} s={b.sale_ft2 ? `sells at ${n0(b.sale_ft2)}${b.fair_ft2 ? `, ${Math.abs(b.sale_ft2 / b.fair_ft2 - 1) < 0.02 ? 'about fair' : `${Math.round((b.sale_ft2 / b.fair_ft2 - 1) * 100)}% against fair`}` : ''}` : ''} />
                    <Fig inn t="Beat its area" v={b.odds_3y ? b.odds_3y + '%' : '—'} s="of the time, over 3 years" />
                    <Fig inn t="Rent" v={pct(b.net_yield) + ' net'} s={u?.leases_12m ? `${b.units.reduce((n, x) => n + (x.leases_12m ?? 0), 0)} leases in a year` : 'expected, from its area'} />
                    <Fig inn t="Late handover" v={b.risk ?? '—'} tone={b.risk === 'High' ? 'dn' : b.risk === 'Medium' ? 'wn' : 'up'} s={isReady(b) ? 'already handed over' : b.handover ? handoverFacts({ filed: b.handover, built: b.pct_built, late: b.late_pct }, d.today).left : ''} />
                    <Fig inn t="Life around it" v={b.life.rank ? `${b.life.rank} of 100` : '—'} s={b.life.beach_km ? `beach ${b.life.beach_km.toFixed(1)} km` : ''} />
                  </div>
                  <div className="row wrap" style={{ gap: 8 }}>
                    <Link className="btn pri" to={'/studio/building/' + b.key}><I d="mega" s={14} /> Open in the Studio</Link>
                    <Link className="btn" to={'/studio/create?home=' + b.key}><I d="file" s={14} /> Proposal</Link>
                    <Link className="btn" to={'/desk/compare?h=' + b.key}><I d="scale" s={14} /> Compare</Link>
                    <button className="btn" aria-pressed={on} onClick={() => void watch(d, b.key, b.name)}><I d="star" s={14} /> {on ? 'Watching' : 'Watch'}</button>
                    <button className="btn" onClick={() => openForm(dealForm(d, { home: b.key }))}><I d="deal" s={14} /> Deal</button>
                    <button className="btn" onClick={() => openForm(messageTo({ to: 'someone', text: spec(b) }))}><I d="share" s={14} /> Share</button>
                  </div>
                </div>
              </div>
            </Card>
            <div className="gm">
              <div className="stk">
                <WhyCard why={f.why} rating={b.rating} />
                <Units b={b} />
                <Hand b={p && !isReady(b) ? { ...b, risk_dev: p.risk_dev } as unknown as Building : b} d={d} />
                <Scores s={f.scores} />
              </div>
              <div className="stk">
                <Fits d={d} b={b} />
                <OurBusiness d={d} keys={[b.key]} name={b.name} />
                <Card t="Around it" tag="OSM"><div className="kv"><span>Shops and cafés, 10 min on foot</span><span>{b.life.places ?? '—'}</span><span>Chain brands within 1.5 km</span><span>{b.life.brands ?? '—'}</span><span>Schools and clinics within 2 km</span><span>{b.life.schools ?? '—'}</span><span>The beach</span><span>{b.life.beach_km ? b.life.beach_km.toFixed(1) + ' km' : '—'}</span><span>Service charge</span><span>{b.charge_ft2 ? `AED ${b.charge_ft2.toFixed(1)}/ft²` : '—'}</span></div>{b.charge_source && <p className="foot">Service charge: {b.charge_source}.</p>}</Card>
                {f.towers.length > 0 && <Card t="Same project" note={String(f.towers.length)}><div className="row wrap" style={{ gap: 7 }}>{f.towers.map((t) => <Link key={t.key} className="btn s" to={'/desk/building/' + t.key}><Rt r={t.rating} /> {t.name}</Link>)}</div></Card>}
                <p className="foot">Atlas Engine, data to {long(d.engine.data_as_of?.slice(0, 10) ?? null)}. A dash means the engine has not published it.</p>
              </div>
            </div>
          </>
        );
      }}
    </DeskPage>
  );
}

export function ProjectPage() {
  const { key = '' } = useParams();
  const { f, problem } = useFile<ProjectFile>('/project/' + key);
  return (
    <DeskPage title={f?.project.name ?? 'Project'}>
      {(d) => {
        if (!f) return <Card><Nothing t={problem ? 'No such project' : 'Opening…'}>{problem}</Nothing></Card>;
        const p = f.project, b0 = f.buildings[0], on = d.watches.some((w) => w.key === p.key), rating = p.live ?? p.rating;
        const src = p.pictures[0] ?? b0?.picture?.src;
        return (
          <>
            <Crumb of={[['/desk/news', 'Market'], ['/desk/market?area=' + encodeURIComponent(p.area), p.area]]} last={p.name} />
            <Card>
              <div className="hero">
                <Pic at={src} area={p.area} h={264} style={{ borderRadius: 14 }}>{!src && <span className="chip" style={{ position: 'absolute', left: 10, bottom: 10, background: 'rgba(8,10,18,.8)', color: '#fff' }}>The area, not the project</span>}{p.pictures[0] && <span className="chip" style={{ position: 'absolute', left: 10, bottom: 10, background: 'rgba(8,10,18,.8)', color: '#fff' }}>Developer’s image</span>}</Pic>
                <div className="col">
                  <div className="row wrap"><h1>{p.name}</h1>{p.off_plan && <span className="chip v">Off-plan</span>}<Tag>{p.live ? 'ENGINE' : 'ENGINE, PREVIEW'}</Tag></div>
                  <p className="mut">{p.area}{p.homes ? ` · ${cnt(p.homes, 'home')}` : ''} · {cnt(p.sales_12m ?? 0, 'sale')} in 12 months{p.developer && <> · <Link to={'/desk/developer?name=' + encodeURIComponent(p.developer)}>{p.developer}</Link></>}</p>
                  <div className="g3" style={{ gap: 10 }}>
                    <div className="in row" style={{ borderColor: 'var(--lens-home)' }}><Rt r={rating} big /><span><b>{p.outlook !== null ? `Outlook ${p.outlook}` : rating ? 'Preview' : 'Not rated'}</b> <Call t={p.timing} /><br /><span className="mut sm">{p.live ? 'live rating' : 'engine v4, not final'}</span></span></div>
                    <Fig inn t="Fair price" v={p.fair_ft2 ? `AED ${n0(p.fair_ft2)}/ft²` : '—'} s={p.sale_ft2 ? `sells at ${n0(p.sale_ft2)}: ${p.reading ?? ''}` : ''} />
                    <Fig inn t="Rent" v={pct(p.net_yield) + ' net'} s={p.leases_12m ? `${p.leases_12m} leases in a year` : 'expected, from its area'} />
                    <Fig inn t={p.off_plan ? 'Hands over' : 'Handed over'} v={monYear(p.handover)} s={p.pct_built !== null && p.off_plan ? `${p.pct_built}% built` : ''} />
                    <Fig inn t="Service charge" v={p.charge_ft2 ? `AED ${p.charge_ft2.toFixed(1)}/ft²` : '—'} s="a year" />
                    <Fig inn t="Resale" v={p.resale_12m !== null ? p.resale_12m.toFixed(1) + '%' : '—'} s="of homes, in 12 months" />
                  </div>
                  {p.verdict && <p>{p.verdict}</p>}
                  <div className="row wrap" style={{ gap: 8 }}>
                    {b0 && <Link className="btn pri" to={'/studio/building/' + b0.key}><I d="mega" s={14} /> Open in the Studio</Link>}
                    {b0 && <Link className="btn" to={'/desk/compare?' + f.buildings.slice(0, 4).map((b) => 'h=' + b.key).join('&')}><I d="scale" s={14} /> Compare</Link>}
                    <button className="btn" aria-pressed={on} onClick={() => void watch(d, p.key, p.name)}><I d="star" s={14} /> {on ? 'Watching' : 'Watch'}</button>
                    <button className="btn" onClick={async () => say((await copyText(`${p.name}, ${p.area}. ${p.off_plan ? `Hands over ${monYear(p.handover)}. ` : ''}${p.units.filter((u) => u.price_aed).map((u) => `${u.type} about ${money(u.price_aed)}`).join(', ')}.`)) ? 'Copied: name, area, handover and prices. No scores.' : 'The browser did not let me copy.')}><I d="share" s={14} /> Copy the facts</button>
                  </div>
                </div>
              </div>
            </Card>
            <div className="gm">
              <div className="stk"><Hand b={p} d={d} /><Units p={p} />{p.key.startsWith('p:') && <VisaDemandCard no={p.key.slice(2)} />}<WhyCard why={f.why} rating={rating} /><Scores s={f.scores} /></div>
              <div className="stk">
                {b0 ? <Fits d={d} b={b0} /> : <Card t="Buyers who fit"><p className="mut">Counted for buildings the engine scores one by one. This project is read as a whole.</p></Card>}
                <OurBusiness d={d} keys={f.buildings.map((b) => b.key)} name={p.name} />
                {f.buildings.length > 0 && <Card t="Buildings in it" note={String(f.buildings.length)}><div className="ls">{f.buildings.map((b) => <Link key={b.key} to={'/desk/building/' + b.key}><Pic at={b.picture?.src} area={b.area} s={40} /><span className="t"><b>{b.name}</b><small>{handoverLine(b)}</small></span><Rt r={b.rating} /></Link>)}</div></Card>}
                {f.area.length > 0 && <Card t={`Well rated in ${p.area}`}><div className="ls">{f.area.map((x) => <Link key={x.key} to={'/desk/project/' + x.key}><Pic at={x.picture} area={p.area} s={36} /><span className="t"><b>{x.name}</b><small>{x.sales_12m ?? 0} sold in a year · {x.off_plan ? 'off-plan' : 'ready'}</small></span><Rt r={x.rating} /></Link>)}</div></Card>}
              </div>
            </div>
          </>
        );
      }}
    </DeskPage>
  );
}

type Dev = { name: string; site: string | null; projects: { key: string; name: string; area: string; rating: string | null; off_plan: boolean; handover: string | null; pct_built: number | null; sales_12m: number | null; net_yield: number | null; sale_ft2: number | null; picture: string | null }[]; done: number | null; building: number | null; late: number | null; homes: number; sales_12m: number; yields: [number, number] | null; ratings: Record<string, number> };
export function DeveloperPage() {
  const [q] = useSearchParams();
  const { f, problem } = useFile<Dev>('/developer?name=' + encodeURIComponent(q.get('name') ?? ''));
  const [show, setShow] = useState<'all' | 'off' | 'ready'>('all');
  return (
    <DeskPage title={f?.name ?? 'Developer'}>
      {(d) => {
        if (!f) return <Card><Nothing t={problem ? 'No such developer' : 'Opening…'}>{problem}</Nothing></Card>;
        const l = f.projects.filter((p) => show === 'all' || p.off_plan === (show === 'off'));
        const ours = openDeals(d).filter((x) => d.homes[x.building_key]?.developer === f.name);
        return (
          <>
            <Crumb of={[['/desk/news', 'Market'], ['/desk/market', 'Developers']]} last={f.name} />
            <Head engine t={f.name} s={`${f.projects.length} project${f.projects.length > 1 ? 's' : ''} the engine reads, ${cnt(f.homes, 'home')}.`}>{f.site && /^https?:\/\//.test(f.site) && <a className="btn" href={f.site} target="_blank" rel="noopener noreferrer">Their site</a>}</Head>
            <div className="g5"><Fig t="Handed over" v={f.done ?? '—'} s="projects" /><Fig t="Building now" v={f.building ?? '—'} /><Fig t="Late now" v={f.late ?? '—'} tone={f.late ? 'dn' : 'up'} s="past their filed date" /><Fig t="Sold in 12 months" v={n0(f.sales_12m)} s="homes" /><Fig t="Rent, net" v={f.yields ? `${pct(f.yields[0])} to ${pct(f.yields[1])}` : '—'} s="across its projects" /></div>
            {ours.length > 0 && <Card t="Our deals with them"><div className="ls">{ours.map((x) => <Link key={x.id} to={'/desk/deals/' + x.id}><span className="t"><b>{x.name}</b><small>{d.homes[x.building_key]?.name}</small></span><span className="mut sm">{stageName(x.stage)}</span></Link>)}</div></Card>}
            <Pills v={show} on={setShow} of={[['all', 'All', f.projects.length], ['off', 'Off-plan', f.projects.filter((p) => p.off_plan).length], ['ready', 'Ready', f.projects.filter((p) => !p.off_plan).length]]} />
            <div className="shelf">{l.slice(0, 60).map((p) => <Link key={p.key} className="home" to={'/desk/project/' + p.key}><span className="im"><Pic at={p.picture} area={p.area} h={128} style={{ borderRadius: 0 }} /><span className="tl"><Rt r={p.rating} />{p.off_plan && <span className="chip on-im">Off-plan</span>}</span></span><span className="bd"><b className="cut">{p.name}</b><small>{p.area}</small><small>{p.handover ? monYear(p.handover) : '—'}{p.pct_built !== null && p.off_plan ? ` · ${p.pct_built}% built` : ''} · {p.sales_12m ?? 0} sold a year</small></span></Link>)}</div>
          </>
        );
      }}
    </DeskPage>
  );
}

// --- the market now -------------------------------------------------------------------------------------

const KIND: Record<string, [string, string]> = { rating_up: ['Up', 'up'], rating_down: ['Down', 'dn'], new_buy: ['Now a Buy', 'up'], buy_dropped: ['No longer a Buy', 'dn'], newly_severe: ['Big risk found', 'dn'], newly_scored: ['First reading', 'mut'] };
export function News() {
  const ap = useAreaPrices();
  return (
    <DeskPage title="Market">
      {(d) => {
        const m = d.dubai, t = m.last_3_months, mo = m.months.slice(-24), y = m.money.dubai[m.money.dubai.length - 1];
        const touch = m.handovers.filter((h) => { const n = gap(h.filed, d.today); return n >= -30 && n <= 90; });
        const owners = openDeals(d).filter((x) => x.stage === 'spa' || x.stage === 'reservation');
        const drop = [...m.changed.by_area].sort((a, b) => a.buy_now - a.buy_then - (b.buy_now - b.buy_then))[0];
        const stories: { k: string; area: string; t: string; p: string; who: Desk['deals']; to: string }[] = [
          ...(drop ? [{ k: 'buy', area: drop.area, t: `${drop.area}: Buy calls ${drop.buy_now < drop.buy_then ? 'fell' : 'went'} from ${drop.buy_then} to ${drop.buy_now}`, p: `${cnt(drop.rating_up, 'building')} went up a rating and ${drop.rating_down} went down since ${long(m.changed.since)}.`, who: openDeals(d).filter((x) => d.homes[x.building_key]?.area === drop.area && ['enquiry', 'viewing', 'offer'].includes(x.stage)), to: '/desk/news/changes' }] : []),
          ...touch.filter((h) => owners.some((x) => d.homes[x.building_key]?.project_no === h.pn) || handoverFacts({ filed: h.filed, built: h.pct, late: h.late_pct }, d.today).bad).slice(0, 4).map((h) => ({ k: h.key + h.pn, area: h.area, t: `${h.name} ${gap(h.filed, d.today) < 0 ? 'missed its filed handover' : 'should hand over ' + when(h.filed, d.today)}`, p: `${h.pct !== null ? `${h.pct}% built at the last reading${h.on ? ', ' + short(h.on) : ''}. ` : ''}${gap(h.filed, d.today) < 0 ? '' : lateChance(h.filed, h.late_pct, d.today) !== null ? `The engine sees a ${h.late_pct}% chance it is late.` : `${cnt(gap(h.filed, d.today), 'day')} left to the filed date.`}`, who: owners.filter((x) => d.homes[x.building_key]?.project_no === h.pn), to: '/desk/project/p:' + h.pn })),
          ...m.areas.slice(0, 3).map((a) => ({ k: 'a' + a.name, area: a.name, t: areaPrice(ap, a.name) !== null ? `${a.name}: prices in the same buildings are ${areaPrice(ap, a.name)! >= 0 ? 'up' : 'down'} ${Math.abs(areaPrice(ap, a.name)!).toFixed(1)}% on a year ago` : `${a.name}: ${cnt(a.sales, 'flat')} sold in three months, ${a.sales_vs_last_year_pct > 0 ? '+' : ''}${a.sales_vs_last_year_pct}% on a year ago`, p: `${areaPrice(ap, a.name) === null ? 'Too few sales in the same buildings to compare the price. ' : ''}${cnt(a.sales, 'sale')} in three months, ${a.sales_vs_last_year_pct > 0 ? '+' : ''}${a.sales_vs_last_year_pct}% on a year ago. ${a.offplan_share_pct}% off-plan.`, who: [] as Desk['deals'], to: '/desk/market?area=' + encodeURIComponent(a.name) })),
        ];
        return (
          <>
            <Head t="Market" s={`What Dubai is doing, and what it means for your buyers. DLD and Ejari through the engine, data to ${long(m.data_as_of)}.`}><Link className="btn pri" to="/studio/brief"><I d="file" s={14} /> Make a market brief</Link></Head>
            <Tabs of="market" d={d} />
            <div className="g4"><Fig t="Flat sales, three months" v={n0(t.sales)} s={<span className={t.sales_vs_last_year_pct < 0 ? 'dn' : 'up'}>{t.sales_vs_last_year_pct}% on a year ago</span>} /><Fig t="Prices, same buildings" v={pc(m.phase.price_change_pct)} s="this year against last, all Dubai" /><Fig t="Off-plan share" v={t.offplan_share_pct + '%'} s="of the sales" /><Fig t={`Traded in ${y?.year}`} v={y ? `AED ${Math.round(y.total_aed_bn)}bn` : '—'} s="homes, land and buildings" /></div>
            <p className="foot">The price: {PRICE_NOTE}</p>
            <div className="gm">
              <div className="stk">
                <Card t="Flat sales a month" note={`${cnt(mo.length, 'month')}`} tag="DLD"><Spark v={mo.map((x) => x.sales)} h={170} label="Flat sales a month" /><div className="row sm dim"><span>{month(mo[0]?.month)}: {n0(mo[0]?.sales)}</span><span className="sp" /><span>{month(mo[mo.length - 1]?.month)}: {n0(mo[mo.length - 1]?.sales)}</span></div></Card>
                {stories.map((s) => <Card key={s.k}><div className="row" style={{ alignItems: 'flex-start', gap: 14 }}><Pic at={null} area={s.area} s={96} h={74} /><span className="sp"><span className="chip" style={{ marginBottom: 6 }}>{s.area}</span><h2 style={{ fontSize: 16.5, lineHeight: '23px' }}>{s.t}</h2><p className="mut">{s.p}</p></span></div>{s.who.length > 0 && <div className="in"><p className="dim sm" style={{ marginBottom: 6 }}>Who to tell</p><div className="ls">{s.who.slice(0, 4).map((x) => <div key={x.id}><Face name={x.name} photo={d.buyers.find((b) => b.id === x.buyer_id)?.photo} /><Link className="t" to={'/desk/deals/' + x.id}><b>{x.name}</b><small>{d.homes[x.building_key]?.name} · {stageName(x.stage).toLowerCase()} · {person(d, x.agent_id)?.name}</small></Link><button className="btn s" onClick={() => openForm(messageTo({ to: x.name ?? '', buyer: x.buyer_id, deal: x.id, phone: d.buyers.find((b) => b.id === x.buyer_id)?.phone, text: `Hi ${(x.name ?? '').split(' ')[0]}, a short update that touches you. ${s.t}. ${s.p.replace(/The engine sees[^.]*\./, '')}\nHappy to talk it through.` }))}>Write</button></div>)}</div></div>}<div className="row"><Link className="btn" to={s.to}>Look closer</Link></div></Card>)}
              </div>
              <div className="stk">
                <Card t="Our areas" note="sales, and the price in the same buildings" tag="DLD"><div className="ls">{m.areas.map((a) => <Link key={a.name} to={'/desk/market?area=' + encodeURIComponent(a.name)}><span className="t"><b>{a.name}</b><small>{cnt(a.sales, 'sale')}, {a.sales_vs_last_year_pct > 0 ? '+' : ''}{a.sales_vs_last_year_pct}%</small></span>{(() => { const p = areaPrice(ap, a.name); return <span className={p === null ? 'dim sm' : p >= 0 ? 'up' : 'dn'}>{p === null ? 'too few' : `${p > 0 ? '+' : '−'}${Math.abs(p).toFixed(1)}%`}</span>; })()}</Link>)}</div></Card>
                <Card t="Where Dubai buys" note="most sales in three months" tag="DLD"><div className="ls">{m.busiest.slice(0, 8).map((a) => <Link key={a.name} to={'/desk/market?area=' + encodeURIComponent(a.name)}><span className="t"><b>{a.name}</b><small>{a.offplan_share_pct}% off-plan</small></span><span className="num">{n0(a.sales)}</span></Link>)}</div></Card>
                <Card t="Handovers filed" note="our areas" tag="DLD"><div className="ls">{m.handovers.slice(0, 8).map((h) => <Link key={h.key + h.pn} to={'/desk/project/p:' + h.pn}><span className="t"><b>{h.name}</b><small>{h.area} · {long(h.filed)}</small></span>{(() => { const f = handoverFacts({ filed: h.filed, built: h.pct, late: h.late_pct }, d.today); return <span className={'sm r ' + (f.bad ? 'dn' : 'mut')}>{f.built}<br />{f.left}</span>; })()}</Link>)}</div></Card>
                {d.me.ceo && <Card t="The phase" note="for your eyes only" tag="ENGINE"><p><b>{m.phase.phase}, {m.phase.side}.</b> <span className="mut">If it turns, the next phase is {m.phase.if_turns.toLowerCase()}. It never goes into a piece that is sent.</span></p></Card>}
              </div>
            </div>
          </>
        );
      }}
    </DeskPage>
  );
}
export function Changes() {
  const [area, setArea] = useState('');
  const [kind, setKind] = useState('');
  return (
    <DeskPage title="What changed">
      {(d) => {
        const c = d.dubai.changed, l = c.items.filter((i) => (!area || i.area === area) && (!kind || i.kind === kind));
        const kinds = [...new Set(c.items.map((i) => i.kind))];
        return (
          <>
            <Head t="Market" s={`What the engine changed its mind about since ${long(c.since)}: its reading of today’s price, not the Atlas Outlook.`} />
            <Tabs of="market" d={d} />
            <div className="g3">{c.by_area.map((a) => <Card key={a.area} t={a.area} note={`${a.scored_now} scored`}><div className="g2" style={{ gap: 9 }}><Fig inn t="Buy" v={`${a.buy_then} → ${a.buy_now}`} tone={a.buy_now < a.buy_then ? 'dn' : 'up'} /><Fig inn t="Wait" v={`${a.wait_then} → ${a.wait_now}`} /><Fig inn t="Went up" v={a.rating_up} tone="up" /><Fig inn t="Went down" v={a.rating_down} tone="dn" /></div></Card>)}</div>
            <div className="pills"><button aria-pressed={!area} onClick={() => setArea('')}>All areas</button>{c.by_area.map((a) => <button key={a.area} aria-pressed={area === a.area} onClick={() => setArea(a.area)}>{a.area}</button>)}{kinds.map((k) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(kind === k ? '' : k)}>{KIND[k]?.[0] ?? k.replace(/_/g, ' ')} <span className="dim">{c.items.filter((i) => i.kind === k).length}</span></button>)}</div>
            <Card><div className="ls">{l.map((i, n) => { const ours = openDeals(d).filter((x) => x.building_key === i.key), our = d.listings.some((x) => x.building_key === i.key); return <Link key={i.key + i.kind + n} to={'/desk/building/' + i.key}><span className={'sm ' + (KIND[i.kind]?.[1] ?? 'mut')} style={{ width: 104, flex: 'none' }}>{KIND[i.kind]?.[0] ?? i.kind.replace(/_/g, ' ')}</span><span className="t"><b>{i.name}</b><small>{i.verdict}</small></span>{ours.length > 0 && <span className="chip v">{ours.length} deal{ours.length > 1 ? 's' : ''}</span>}{our && <span className="chip v">our listing</span>}<span className="row" style={{ gap: 5 }}><Rt r={i.was} /> → <Rt r={i.now} /></span></Link>; })}{!l.length && <Nothing t="Nothing changed here" />}</div></Card>
          </>
        );
      }}
    </DeskPage>
  );
}
export function Launches() {
  return (
    <DeskPage title="Launches">
      {(d) => {
        const l = d.dubai.launches;
        return (
          <>
            <Head engine t="Market" s="Launches: projects whose first sale was registered in the last three months." />
            <Tabs of="market" d={d} />
            <SayLine>{cnt(l.projects, 'project')} launched and sold {n0(l.sales)} flats between them.{l.top[0] ? ` ${l.top[0].name} in ${l.top[0].area} leads with ${l.top[0].sales}.` : ''}</SayLine>
            <Card tag="DLD" t="By sales"><div className="tw"><table><thead><tr><th>Project</th><th>Area</th><th>First sale</th><th className="r">Sold</th><th className="r">Typical price</th></tr></thead><tbody>{l.top.map((x) => <tr key={x.key}><td><Link to={'/desk/project/' + x.key}><b>{x.name}</b></Link></td><td>{x.area}</td><td>{long(x.first_sale)}</td><td className="r num">{x.sales}</td><td className="r num">{money(x.median_price_aed)}</td></tr>)}</tbody></table></div></Card>
            <p className="foot">Counted from DLD registrations, so a launch shows here once its first sale is registered. A new brand or a sales office opening is not in this list.</p>
          </>
        );
      }}
    </DeskPage>
  );
}
export type { ReactNode }; void Demo; void fairOf;
