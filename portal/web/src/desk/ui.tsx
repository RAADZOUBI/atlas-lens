import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { DeskSide, Frame, Wait } from '../shell/Frame';
import { Icon } from '../shell/icons';
import { Forms, openForm, type Form } from './forms';
import { useDesk, lateDeals, openDeals, type Desk } from './data';

// The parts every Desk page is made of.

export { openForm };
export const Ic = {
  spark: 'M12 4v3M12 17v3M4 12h3M17 12h3M6.5 6.5l2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2',
  send: 'M4 12l16-7-6 15-3-6zM11 14l9-9', plus: 'M12 5v14M5 12h14', tick: 'M5 12l5 5 9-10', x: 'M6 6l12 12M18 6L6 18', doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  phone: 'M6 3h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z', chart: 'M4 18l5-6 4 3 7-9M15 6h5v5', deal: 'M4 8h16v11H4zM9 8V5h6v3', share: 'M4 12l16-7-6 15-3-6z', star: 'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9z',
  scale: 'M12 4v16M6 20h12M5 8h14M5 8l-2 6h4zM19 8l-2 6h4z', risk: 'M12 4l9 16H3zM12 10v4M12 17h.01', cal: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4', left: 'M14 6l-6 6 6 6', right: 'M10 6l6 6-6 6', file: 'M7 3h7l5 5v13H7zM14 3v5h5', dots: 'M6 12h.01M12 12h.01M18 12h.01', edit: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20a6 6 0 0 1 12 0M16 5.5a3 3 0 0 1 0 5.5M17 14a6 6 0 0 1 4 6', key: 'M14 10a4 4 0 1 0-4 4l1 1v2h2v2h3v-3l-3-3a4 4 0 0 0 1-3z', mega: 'M4 10v4h3l7 4V6L7 10zM17 9a4 4 0 0 1 0 6', bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4', down: 'M6 9l6 6 6-6', out: 'M7 17L17 7M9 7h8v8',
};
export const I = ({ d, s = 16 }: { d: keyof typeof Ic; s?: number }) => <Icon d={Ic[d]} size={s} />;

export const Rt = ({ r, big }: { r: string | null | undefined; big?: boolean }) => <span className={`rt r-${r ?? 'none'}${big ? ' big' : ''}`} title={r ? `Atlas Outlook ${r}` : 'Not rated yet'}>{r ?? '—'}</span>;
export const Call = ({ t }: { t: string | null | undefined }) => (t ? <span className={'chip ' + (t === 'Buy' ? 'g' : t === 'Wait' ? 'b' : '')}>{t}</span> : null);
const src = (p: string) => (/^(\/|https?:|data:)/.test(p) ? p : '/' + p);
export const Face = ({ name, photo, s = 28 }: { name: string | null | undefined; photo?: string | null; s?: number }) =>
  photo ? <img className="face" src={src(photo)} alt="" width={s} height={s} style={{ width: s, height: s }} /> : <i className="face" style={{ width: s, height: s, fontSize: s * 0.38 }}>{(name ?? '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</i>;
const AREA_PIC: Record<string, string> = { JVC: 'area-jvc', 'Business Bay': 'area-business-bay', 'Creek Island': 'area-creek-harbour', 'Burj Khalifa': 'area-downtown-dubai', 'Al Jadaf': 'area-al-jaddaf', 'Umm Ramool': 'area-umm-ramool', 'Nad Al Hamar': 'area-nadd-al-hamar' };
export const areaPic = (a: string | null | undefined) => (a && AREA_PIC[a] ? `/ph/${AREA_PIC[a]}.jpg` : null);
// A picture that falls back to its area's, then to a plain card. It never shows a broken frame.
export function Pic({ at, area, s, h, style, children }: { at: string | null | undefined; area?: string | null; s?: number; h?: number; style?: CSSProperties; children?: ReactNode }) {
  const [bad, setBad] = useState(0);
  const list = [at, areaPic(area)].filter((x): x is string => !!x);
  const now = list[bad];
  return (
    <span className="pic" style={{ width: s ?? '100%', height: h ?? s ?? '100%', ...style }}>
      {now ? <img src={now} alt="" loading="lazy" onError={() => setBad((n) => n + 1)} /> : <Icon d="M4 20V9l8-5 8 5v11M9 20v-6h6v6" size={Math.min(26, (s ?? 60) / 2)} />}
      {children}
    </span>
  );
}
export function Im({ at, area }: { at: string | null | undefined; area?: string | null }) {
  const [bad, setBad] = useState(0);
  const now = [at, areaPic(area)].filter((x): x is string => !!x)[bad];
  return now ? <img src={now} alt="" loading="lazy" onError={() => setBad((n) => n + 1)} /> : null;
}
export const Demo = ({ on = true, t = 'DEMO' }: { on?: boolean; t?: string }) => (on ? <span className="tag demo">{t}</span> : null);
export const Tag = ({ children, g }: { children: ReactNode; g?: boolean }) => <span className={'tag' + (g ? ' gr' : '')}>{children}</span>;
export const Bar = ({ v, c = '', of = 1, w }: { v: number; c?: string; of?: number; w?: number | string }) => <span className="bar" style={{ width: w, flex: w ? 'none' : undefined }}><i className={c} style={{ width: `${Math.max(0, Math.min(100, (v / (of || 1)) * 100))}%` }} /></span>;
export function Card({ t, note, right, demo, tag, children, cls = '', id, style }: { t?: ReactNode; note?: ReactNode; right?: ReactNode; demo?: boolean; tag?: string; children?: ReactNode; cls?: string; id?: string; style?: CSSProperties }) {
  return (
    <section className={'c ' + cls} id={id} style={style}>
      {(t || right) && (
        <div className="ch">
          {t && <h2>{t}</h2>}
          {note && <span className="dim">{note}</span>}
          <span className="sp" />
          {right}
          {tag && <Tag>{tag}</Tag>}
          {demo && <Demo />}
        </div>
      )}
      {children}
    </section>
  );
}
export const Fig = ({ t, v, s, tone = '', inn }: { t: ReactNode; v: ReactNode; s?: ReactNode; tone?: string; inn?: boolean }) => <div className={(inn ? 'in ' : '') + 'fig'}><small>{t}</small><b className={tone}>{v}</b>{s && <span>{s}</span>}</div>;
export function SayLine({ children, act, onAct }: { children: ReactNode; act?: string; onAct?: () => void }) {
  return (
    <div className="say">
      <Icon d={Ic.spark} size={16} />
      <p><b>Today.ai:</b> {children}</p>
      {act && <button className="btn pri s" type="button" onClick={onAct}>{act}</button>}
    </div>
  );
}
export function Segs<T extends string>({ v, of, on, label }: { v: T; of: [T, string][]; on: (v: T) => void; label: string }) {
  return <div className="segs" role="group" aria-label={label}>{of.map(([id, t]) => <button key={id} type="button" aria-pressed={v === id} onClick={() => on(id)}>{t}</button>)}</div>;
}
export function Pills<T extends string>({ v, of, on, children, label = 'Show' }: { v: T; of: [T, ReactNode, number?][]; on: (v: T) => void; children?: ReactNode; label?: string }) {
  return <div className="pills" role="group" aria-label={label}>{of.map(([id, t, n]) => <button key={id} type="button" aria-pressed={v === id} onClick={() => on(id)}>{t}{n !== undefined && <span className="dim">{n}</span>}</button>)}{children}</div>;
}
export const Nothing = ({ t, children }: { t: string; children?: ReactNode }) => <div className="none"><b>{t}</b>{children}</div>;
export function Spark({ v, h = 90, dash, dot, label }: { v: number[]; h?: number; dash?: number[]; dot?: string; label?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const [w, setW] = useState(300);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const o = new ResizeObserver(() => setW(Math.max(60, el.clientWidth)));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const max = Math.max(...v, ...(dash ?? [])) * 1.08 || 1, n = Math.max(v.length, dash?.length ?? 0) - 1 || 1;
  const X = (i: number) => (i / n) * (w - 12) + 6, Y = (x: number) => h - 4 - (x / max) * (h - 14);
  const pts = (l: number[]) => l.map((x, i) => `${X(i)},${Y(x)}`).join(' ');
  const end = v.length - 1, ex = X(end), ey = Y(v[end] ?? 0);
  return (
    <span ref={box} style={{ display: 'block', height: h }}>
      <svg width={w} height={h} role="img" aria-label={label} style={{ display: 'block' }}>
        <polygon points={`${X(0)},${h - 4} ${pts(v)} ${ex},${h - 4}`} fill="rgba(155,123,255,.16)" />
        {dash && <polyline points={pts(dash)} fill="none" stroke="var(--ink-3)" strokeWidth="1.4" strokeDasharray="4 4" />}
        <polyline points={pts(v)} fill="none" stroke="var(--lens-home)" strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx={ex} cy={ey} r="4" fill="var(--lens-home)" />
        {dot && <text x={Math.min(w - 64, ex + 10)} y={ey + 15} fontSize="12.5" fontWeight="600" fill="var(--ink)">{dot}</text>}
      </svg>
    </span>
  );
}
export const Dial = ({ v, s = 74, c = 'var(--lens-home)', sub }: { v: number; s?: number; c?: string; sub?: string }) => {
  const r = s / 2 - 5, L = 2 * Math.PI * r;
  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} role="img" aria-label={`${v} of 100`} style={{ flex: 'none' }}>
      <circle cx={s / 2} cy={s / 2} r={r} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="5" />
      <circle cx={s / 2} cy={s / 2} r={r} fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(v / 100) * L} ${L}`} transform={`rotate(-90 ${s / 2} ${s / 2})`} />
      <text x="50%" y={sub ? '48%' : '55%'} textAnchor="middle" fontSize={s * 0.27} fontWeight="600" fill="var(--ink)">{Math.round(v)}</text>
      {sub && <text x="50%" y="68%" textAnchor="middle" fontSize={Math.max(8, s * 0.11)} fill="var(--ink-3)">{sub}</text>}
    </svg>
  );
};

const HQ: [string, string, (d: Desk) => number | null][] = [
  ['/desk/hq', 'Overview', () => null], ['/desk/buyers', 'Buyers', (d) => d.buyers.length], ['/desk/deals', 'Deals', (d) => openDeals(d).length], ['/desk/calendar', 'Calendar', (d) => d.meetings.filter((m) => m.day === d.today && !m.done_on).length + d.tasks.filter((t) => !t.done_on && t.due !== null && t.due <= d.today).length + lateDeals(d).length],
  ['/desk/team', 'Team', (d) => d.people.length - 1], ['/desk/finance', 'Finance', () => null],
];
const SY: [string, string, (d: Desk) => number | null][] = [['/desk/listings', 'Our listings', (d) => d.listings.length], ['/desk/market', 'The market', (d) => d.counts.projects], ['/desk/compare', 'Compare', () => null], ['/desk/watchlist', 'Watchlist', (d) => d.watches.length]];
const MK: [string, string, (d: Desk) => number | null][] = [['/desk/news', 'Market now', () => null], ['/desk/news/changes', 'What changed', (d) => d.dubai.changed.items.length], ['/desk/news/launches', 'Launches', (d) => d.dubai.launches.projects]];
const IN: [string, string, (d: Desk) => number | null][] = [['/desk/integrations', 'Integrations', () => null], ['/desk/dashrooms', 'Dashrooms', () => null], ['/desk/import', 'Import', () => null]];
export function Tabs({ of, d }: { of: 'hq' | 'stock' | 'market' | 'links'; d: Desk }) {
  const path = useLocation().pathname;
  const l = { hq: HQ, stock: SY, market: MK, links: IN }[of];
  return <nav className="tabs" aria-label="Pages">{l.map(([to, t, n]) => { const c = n(d); return <Link key={to} to={to} aria-current={path === to || (to === '/desk/team' && path === '/desk/licences') || (to !== '/desk/news' && path.startsWith(to + '/')) ? 'page' : undefined}>{t}{c !== null && <span>{c.toLocaleString('en-US')}</span>}</Link>; })}</nav>;
}
// The label stands beside every page's title while the agency is the demo. Only a page that shows nothing but the engine's
// own numbers leaves it out (engine).
export function Head({ t, s, engine, children }: { t: ReactNode; s?: ReactNode; engine?: boolean; children?: ReactNode }) {
  const { d } = useDesk();
  return <div className="top"><div><h1>{t} <Demo on={!engine && !!d?.demo} /></h1>{s && <p className="mut">{s}</p>}</div>{children}</div>;
}
export function Crumb({ of, last }: { of: [string, string][]; last: string }) {
  return <nav className="crumb" aria-label="Where you are">{of.map(([to, t]) => <span key={to} className="row" style={{ gap: 7 }}><Link to={to}>{t}</Link>›</span>)}<b>{last}</b></nav>;
}

// Every page: the frame, the records, the windows its buttons open.
export function DeskPage({ title, children }: { title: string; children: (d: Desk) => ReactNode }) {
  const { d, problem } = useDesk();
  const [form, setForm] = useState<Form>(null);
  openForm.to = setForm;
  return (
    <Frame mood="desk" side={<DeskSide />} tabs title={title}>
      {d ? <div className="pgwrap kx">{children(d)}</div> : <Wait title={problem ? 'The Desk did not open' : undefined}>{problem ?? 'Opening…'}</Wait>}
      {d && <Forms d={d} form={form} close={() => setForm(null)} />}
    </Frame>
  );
}
export function useGo() {
  const nav = useNavigate();
  return (to: string) => () => nav(to);
}
