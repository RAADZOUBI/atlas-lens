import { aed, costs } from '../../../shared/calc';
import type { Buyer, FitHome } from '../lib/store';

// Small drawn marks of the setup and send screens. Each one shows a number it was given; none of them makes one up.

export const init = (n: string) => n.split(' ').map((x) => x[0]).join('').slice(0, 2).toUpperCase();
export const face = (b: { photo: string | null } | null | undefined) => (b?.photo ? '/' + b.photo.replace(/^\//, '') : null);
export const M = (n: number | null | undefined) => aed(n ?? null).replace('AED ', '');

export function Ring({ v, s = 56, w = 5, c = '#a7f3d0' }: { v: number; s?: number; w?: number; c?: string }) {
  const r = s / 2 - w / 2, l = 2 * Math.PI * r;
  return <svg className="l2-ring" width={s} height={s} viewBox={`0 0 ${s} ${s}`} role="img" aria-label={`${v} of 100`}><circle cx={s / 2} cy={s / 2} r={r} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth={w} /><circle cx={s / 2} cy={s / 2} r={r} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeDasharray={`${(l * v) / 100} ${l}`} transform={`rotate(-90 ${s / 2} ${s / 2})`} /></svg>;
}
export const Segs = ({ of }: { of: [number, string][] }) => <span className="mseg">{of.map(([n, c], i) => <i key={i} style={{ flex: n, background: c, height: 8 }} />)}</span>;
const RED = '#fb7185', GREEN = '#34d399', GREY = 'rgba(255,255,255,.16)';
export const wishSegs = (h: FitHome): [number, string][] => (h.asks ?? []).map(([, ok]) => [1, ok === null ? GREY : ok ? GREEN : RED]);
export const riskSegs = (r: string | null): [number, string][] => { const n = r ? { low: 1, medium: 2, moderate: 2, high: 3 }[r.toLowerCase()] ?? 0 : 0; return Array.from({ length: 4 }, (_, i): [number, string] => [1, i < n ? (n === 1 ? GREEN : n === 2 ? '#fbbf24' : RED) : GREY]); };
export const feeSegs = (price: number, offPlan: boolean): [number, string][] => { const c = costs(price, 20, 25, { offPlan }); return [[c.down, '#3b82f6'], [c.dld, '#22d3ee'], [c.fee, '#a78bfa'], [Math.max(1, c.rest), '#f472b6']]; };
export const FairMark = ({ price, fair }: { price: number; fair: number }) => { const x = Math.max(6, Math.min(52, 29 + ((price / fair - 1) / 0.25) * 23)); return <svg width="58" height="20" viewBox="0 0 58 20" aria-hidden="true"><rect y="8" width="58" height="4" rx="2" fill={GREY} /><circle cx="29" cy="10" r="5" fill="#fff" /><circle cx={x} cy="10" r="5" fill={price > fair ? RED : GREEN} /></svg>; };
export const MapMark = () => <svg width="58" height="22" viewBox="0 0 58 22" aria-hidden="true"><path d="M0 5C16 0 22 14 36 10S52 2 58 6V22H0z" fill="rgba(56,189,248,.24)" /><circle cx="29" cy="11" r="9.5" fill="rgba(45,212,191,.12)" stroke="#2dd4bf" strokeDasharray="3 2.5" /><circle cx="29" cy="11" r="3" fill="#2dd4bf" /></svg>;

// Where each home's price stands against the buyer's limit.
export function PriceLine({ homes, limit, on }: { homes: FitHome[]; limit: number | null; on: string[] }) {
  const l = homes.filter((h) => h.price).sort((a, b) => a.price! - b.price!);
  if (!l.length) return null;
  const all = [...l.map((h) => h.price!), ...(limit ? [limit] : [])], lo = Math.min(...all), hi = Math.max(...all), pad = Math.max((hi - lo) * 0.13, hi * 0.03), x = (v: number) => ((v - lo + pad) / (hi - lo + 2 * pad)) * 624;
  const taken: number[] = [], label = new Set<string>();
  for (const h of [...l].sort((a, b) => Number(on.includes(b.key)) - Number(on.includes(a.key)))) { const p = x(h.price!); if (taken.every((t) => Math.abs(t - p) > 104)) { taken.push(p); label.add(h.key); } }
  const lx = limit ? x(limit) : 0;
  return (
    <svg className="l2-ln" width="100%" viewBox="0 0 624 74" role="img" aria-label={`Prices${limit ? ' against the limit of ' + aed(limit) : ''}: ${l.map((h) => `${h.short} ${M(h.price)}`).join(', ')}`}>
      <rect x="0" y="35" width={limit ? lx : 624} height="6" rx="3" fill={limit ? 'rgba(167,243,208,.34)' : 'rgba(255,255,255,.12)'} />{limit && <><rect x={lx} y="35" width={624 - lx} height="6" rx="3" fill="rgba(255,255,255,.12)" /><path d={`M${lx} 20V56`} stroke="#a996ff" strokeWidth="2" /><text x={Math.max(50, Math.min(574, lx))} y="70" textAnchor="middle" className="v">the limit {M(limit)}</text></>}
      {l.map((h) => { const is = on.includes(h.key), p = x(h.price!); return <g key={h.key}><circle cx={p} cy="38" r={is ? 10 : 7} fill={is ? '#fff' : '#8b86a3'} stroke="#0c0c13" strokeWidth="3"><title>{`${h.name}, ${aed(h.price)}`}</title></circle>{label.has(h.key) && <text x={Math.max(48, Math.min(576, p))} y="16" textAnchor="middle" className={is ? 'on' : ''}>{h.short.length > 17 ? h.short.slice(0, 16) + '…' : h.short}</text>}</g>; })}
    </svg>
  );
}
// What the buyer asked for, in a sentence.
export function Wish({ b }: { b: Buyer }) {
  const r = b.brief, W = ['no', 'One', 'Two', 'Three', 'Four', 'Five'], n = parseInt(r.beds ?? '', 10), beds = r.beds ? (n ? `${W[n] ?? n} bed${n > 1 ? 's' : ''}` : 'A studio') : 'A home', area = (r.areas ?? []).map((a) => (/Jumeirah Village/.test(a) ? 'JVC' : a));
  return <p className="l2-wish"><b>{beds}</b>{area.length ? <> {/Island/.test(area[0]) ? 'on' : 'in'} <b>{area.join(' or ')}</b></> : ''}{r.stage && r.stage !== 'any' ? <>, <b>{r.stage === 'ready' ? 'ready' : 'off-plan'}</b></> : ''}.{r.min_rating ? <> Rated <b>{r.min_rating} or better</b>.</> : ''}{b.limit_aed ? <> Up to <b>{aed(b.limit_aed)}</b>.</> : ''}{r.note ? ` “${r.note.replace(/\.$/, '')}.”` : ''}</p>;
}
