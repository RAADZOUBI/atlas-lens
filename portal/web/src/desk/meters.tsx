import { useEffect, useState, type ReactNode } from 'react';
import type { HiddenDiscount, HomeSales, Loans, OwnerBorrowing, VisaDemand } from '../../../shared/meters';
import { api } from '../lib/api';
import { long, n0 } from './data';
import { Card, Tag } from './ui';

// The engine's market meters on the Desk: a TEST, with no part in any score. Every number and sentence is the engine's
// own (engine-meters.json); nothing is worked out here but how wide a bar is drawn. A meter with nothing to say for a
// place is not drawn. They come from their own address (/api/meters), so the records, the Studio and the AI never hold them.

function useMeter<T>(at: string): T | null {
  const [s, set] = useState<{ at: string; m: T | null }>({ at, m: null });
  useEffect(() => { let on = true; void api<{ meter: T | null }>('/meters/' + at).then((r) => on && set({ at, m: r.meter }), () => {}); return () => { on = false; }; }, [at]);
  return s.at === at ? s.m : null;
}
const pct1 = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}%`;
const marks = <><Tag g>TEST</Tag><Tag>DLD</Tag></>;
const EYES = 'For your eyes only. It never goes into a piece that is sent.';

// --- Owner Borrowing, on the Stockyard ----------------------------------------------------------------

const CAVEAT = 'This may be cash taken out or an old loan moved to another bank; the data cannot tell which.';
function Line({ t }: { t: string }) {
  const [a, b] = t.split(CAVEAT);
  return <p className="mt-l">{b === undefined ? t : <>{a}<b>{CAVEAT}</b>{b}</>}</p>;
}
function Slope({ x, from, to }: { x: Loans; from: string; to: string }) {
  const top = Math.max(x.buyers, x.buyers_year_before, x.owners, x.owners_year_before) * 1.02, Y = (v: number) => 160 - (v / top) * 134;
  const row = (name: string, a: number, b: number, c: string, ink: string, w: number) => (
    <g key={name}>
      <line x1="98" y1={Y(a)} x2="262" y2={Y(b)} stroke={c} strokeWidth={w} strokeLinecap="round" /><circle cx="98" cy={Y(a)} r="4.5" fill={c} /><circle cx="262" cy={Y(b)} r="6" fill={c} />
      <text x="85" y={Y(a) + 5} textAnchor="end" fontSize="14" fill="var(--ink-2)">{n0(a)}</text><text x="276" y={Y(b) - 1} fontSize="16" fontWeight="700" fill="var(--ink)">{n0(b)}</text><text x="276" y={Y(b) + 14} fontSize="12.5" fill={ink}>{name}</text>
    </g>
  );
  return (
    <svg className="ob-s" viewBox="0 0 350 196" role="img" aria-label={`New loans: owners ${n0(x.owners_year_before)} then ${n0(x.owners)}, buyers ${n0(x.buyers_year_before)} then ${n0(x.buyers)}`}>
      {[98, 262].map((v) => <line key={v} x1={v} x2={v} y1="16" y2="164" stroke="rgba(255,255,255,.1)" />)}
      {row('Buyers', x.buyers_year_before, x.buyers, '#6ea3ff', '#a9c7ff', 2.2)}
      {row('Owners', x.owners_year_before, x.owners, '#9b7bff', '#c9b8ff', 3.2)}
      <text x="98" y="186" textAnchor="middle" fontSize="12" fill="var(--ink-3)">{from}</text><text x="262" y="186" textAnchor="middle" fontSize="12" fill="var(--ink-2)">{to}</text>
    </svg>
  );
}
export function OwnerBorrowingCard({ area, pick }: { area: string; pick: (area: string) => void }) {
  const m = useMeter<OwnerBorrowing>('stock');
  const [open, setOpen] = useState(false), [how, setHow] = useState(false);
  if (!m) return null;
  const me = m.areas.find((a) => a.area === area), x = me ?? m.city;
  const top = Math.max(...m.areas.flatMap((a) => [a.owners, a.owners_year_before])), used = m.by_match_days.find((r) => r.owners === m.city.owners && r.owners_year_before === m.city.owners_year_before);
  return (
    <Card t="Owner Borrowing" note="new home loans, owners and buyers" right={marks} cls="mt">
      <Line t={x.meter_en} />
      {area && !me && <p className="mut sm">{area} is not one of the {m.areas.length} areas the engine reads for this, so this is all of Dubai.</p>}
      {open && (
        <div className="ob-g" id="ob-more">
          <div className="ob-l"><span className="ob-t">{me?.area ?? 'Dubai'}</span><Slope x={x} from={m.before} to={m.now} /></div>
          <div className="ob-r">
            <div className="row wrap sm"><span className="mut">Owners’ new loans, by area</span><span className="sp" /><span className="dim ob-k"><i />{m.now}<i className="b4" />{m.before}</span></div>
            <div className="ob-a">{m.areas.map((a) => (
              <button key={a.dld_area} type="button" className="in ob-c" aria-pressed={a === me} title={a === me ? 'Show every area' : `Only ${a.area}`} onClick={() => pick(a === me ? '' : a.area)}>
                <b className="cut" title={a.dld_area}>{a.area}</b>
                <span className="ob-n"><strong>{n0(a.owners)}</strong><em>{pct1(a.owners_change_pct)}</em></span>
                <span className="ob-b"><i style={{ width: `${(a.owners / top) * 100}%` }} /><i className="b4" style={{ width: `${(a.owners_year_before / top) * 100}%` }} /></span>
                <small>{n0(a.owners_year_before)} a year before</small>
              </button>
            ))}</div>
          </div>
        </div>
      )}
      {open && how && (
        <div className="in ob-h">
          <p>{used && <>A loan counts as an owner’s when no sale of a home of the same size, in the same building, was registered within {used.match_days} days before or after it. </>}All Dubai:</p>
          <div className="tw"><table><thead><tr><th>Days checked</th><th className="r">Owners, {m.before}</th><th className="r">Owners, {m.now}</th><th className="r">Change</th></tr></thead><tbody>{m.by_match_days.map((r) => <tr key={r.match_days} className={r === used ? 'on' : undefined}><td><b>{r.match_days} days</b>{r === used && <small>used above</small>}</td><td className="r num">{n0(r.owners_year_before)}</td><td className="r num">{n0(r.owners)}</td><td className="r num">{pct1(r.owners_change_pct)}</td></tr>)}</tbody></table></div>
          <p className="foot">{m.note}{m.named_pct !== null && ` ${m.named_pct}% of the loans have a building’s name.`}</p>
        </div>
      )}
      <div className="row wrap foot"><button type="button" className="lk" aria-expanded={open} aria-controls="ob-more" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Show the chart and the areas'}</button>{open && <button type="button" className="lk" aria-expanded={how} onClick={() => setHow(!how)}>{how ? 'Hide how it is counted' : 'How it is counted'}</button>}<span className="sp" /><span>{EYES}</span></div>
    </Card>
  );
}

// --- Visa Demand, on the profile of the twelve projects that have it ------------------------------------

const mil = (aed: number) => aed / 1e6 + 'M';
function Dots({ below, above, line }: { below: number; above: number; line: string }) {
  const S = 13, ROWS = 6, CX = 118, Y0 = 58, base = Y0 + ROWS * S;
  // The wider side sets the drawing's width, so a project with many sales never runs out of it.
  const W = Math.max(340, CX + 30 + Math.ceil(above / ROWS) * S), X0 = Math.min(0, CX - 30 - Math.ceil(below / ROWS) * S);
  const side = (n: number, dir: number, c: string) => Array.from({ length: n }, (_, i) => <circle key={dir + '-' + i} cx={CX + dir * (16 + Math.floor(i / ROWS) * S)} cy={Y0 + (ROWS - 1 - (i % ROWS)) * S} r="4.6" fill={c} />);
  return (
    <svg className="vd-s" viewBox={`${X0} 0 ${W - X0} ${base + 30}`} role="img" aria-label={`${above} homes sold within AED 10,000 above ${line}, ${below} within AED 10,000 below`}>
      {side(below, -1, '#8f9ab0')}{side(above, 1, '#9b7bff')}
      <line x1={CX} x2={CX} y1="22" y2={base + 6} stroke="#eef2f8" strokeWidth="1.6" /><text x={CX} y="14" textAnchor="middle" fontSize="12.5" fontWeight="600" fill="var(--ink)">{line}</text><line x1={X0 + 6} x2={W - 6} y1={base + 6} y2={base + 6} stroke="rgba(255,255,255,.16)" />
      <text x={CX - 14} y="42" textAnchor="end" fontSize="22" fontWeight="700" fill="var(--ink-2)">{below}<tspan fontSize="12.5" fontWeight="500" dx="5">below</tspan></text><text x={CX + 14} y="42" fontSize="22" fontWeight="700" fill="#c9b8ff">{above}<tspan fontSize="12.5" fontWeight="500" dx="5">above</tspan></text>
      <text x={CX - 14} y={base + 24} textAnchor="end" fontSize="12" fill="var(--ink-3)">within AED 10,000</text><text x={CX + 14} y={base + 24} fontSize="12" fill="var(--ink-3)">within AED 10,000</text>
    </svg>
  );
}
export function VisaDemandCard({ no }: { no: string }) {
  const m = useMeter<VisaDemand>('project?no=' + no);
  if (!m) return null;
  const top = Math.max(...m.lines.flatMap((l) => [l.just_above, l.just_below])), line = 'AED ' + mil(m.line_aed);
  const site = m.source && /^https:\/\//.test(m.source) ? new URL(m.source).hostname : null;
  return (
    <Card t="Visa Demand" note="homes sold just above and just below the Golden Visa line" right={marks} cls="mt">
      <div className="vd-g">
        <div><p className="mut sm">This project, {m.window}. One dot is one home sold.</p><Dots below={m.project.just_below} above={m.project.just_above} line={line} /></div>
        <div className="in vd-c">
          <p className="mut sm">All Dubai, at {m.lines.length} round prices</p>
          <div className="vd-h"><span>just below</span><span>just above</span></div>
          {m.lines.map((l) => <div key={l.line_aed} className={'vd-r' + (l.line_aed === m.line_aed ? ' on' : '')}><span className="num">{l.just_below}</span><span className="tr l"><i style={{ width: `${(l.just_below / top) * 100}%` }} /></span><b>{mil(l.line_aed)}</b><span className="tr"><i style={{ width: `${(l.just_above / top) * 100}%` }} /></span><span className="num">{l.just_above}</span></div>)}
        </div>
      </div>
      <Line t={m.project.meter_en} />
      {m.city_line && <p className="mut sm">{m.city_line}</p>}
      <div className="row wrap foot">{site && m.checked && <span>The {line} line was checked on <a href={m.source!} target="_blank" rel="noreferrer">{site}</a>, {long(m.checked)}.</span>}<span className="sp" /><span>{EYES}</span></div>
    </Card>
  );
}

// --- Hidden Discount, in the Deal Room ------------------------------------------------------------------

export function HiddenDiscountCard({ no }: { no: string }) {
  const m = useMeter<HiddenDiscount>('deal?no=' + no);
  if (!m) return null;
  const parts: [string, number, string][] = [['ha', m.at_list_pct, 'at a list price'], ['hb', m.known_discount_pct, 'at a known discount'], ['hc', m.not_known_pct, 'not known']];
  return (
    <Card t="Hidden Discount" note="about the project, not about this deal" right={marks} cls="mt">
      <div className="hd-b" role="img" aria-label={parts.map((p) => `${p[1]}% ${p[2]}`).join(', ')}>{parts.map(([c, v]) => v > 0 && <i key={c} className={c} style={{ width: `${v}%` }} />)}</div>
      <div className="hd-l">{parts.map(([c, v, t]) => <span key={c}><i className={c} /><b>{v.toFixed(1)}%</b><small>{t}</small></span>)}</div>
      <Line t={m.meter_en} />
      <div className="row wrap foot"><span>A price can match a discount by chance, so this proves nothing about one deal.</span><span className="sp" /><span>{EYES}</span></div>
    </Card>
  );
}

// --- Home sales, last 4 weeks (the engine's Shock Reaction), on Today: plain numbers -----------------------

// The price of each area on Today and in the Market: the same buildings, this year against last year. The median of
// whatever was sold moves with what was sold, so it never stands alone as “the price”.
type AreaP = { window: string; against: string; areas: { area: string; change_pct: number | null }[] };
export const useAreaPrices = () => useMeter<AreaP>('areas');
export const areaPrice = (m: AreaP | null, name: string): number | null => m?.areas.find((a) => a.area === name)?.change_pct ?? null;
export function AreaPrices({ areas }: { areas: { name: string; sales: number }[] }) {
  const m = useAreaPrices();
  return <div className="ls">{areas.map((a) => { const p = areaPrice(m, a.name); return <div key={a.name}><span className="t"><b>{a.name}</b><small>{n0(a.sales)} sales</small></span><span className={p === null ? 'dim sm' : p >= 0 ? 'up' : 'dn'}>{p === null ? 'too few to compare' : `${pct1(p)} price`}</span></div>; })}</div>;
}
export function HomeSalesCard() {
  const m = useMeter<HomeSales>('today');
  if (!m) return null;
  const row = (t: ReactNode, x: HomeSales['ready']) => <tr><td><b>{t}</b></td><td className="r num"><b>{n0(x.sales)}</b></td><td className="r num">{n0(x.four_weeks_before)}</td><td className="r num">{n0(x.year_before)}</td></tr>;
  const [head, day] = m.window.split(' to ');
  return (
    <Card t="Home sales, last 4 weeks" right={<Tag>DLD</Tag>} cls="mt">
      <div className="tw"><table className="hs"><thead><tr><th aria-label="Kind of home" /><th className="r">{day ? <>{head} to<br />{day}</> : m.window}</th><th className="r">4 weeks<br />before</th><th className="r">Same weeks,<br />a year before</th></tr></thead><tbody>{row('Ready', m.ready)}{row('Off-plan', m.off_plan)}</tbody></table></div>
      <p className="sm">{m.ready.meter_en}</p><p className="sm">{m.off_plan.meter_en}</p>
      {m.note && <p className="foot">{m.note}</p>}
    </Card>
  );
}
