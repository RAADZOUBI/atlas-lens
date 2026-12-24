import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { usePortal } from '../lib/portal';
import { getDeals, hush, useSays, useStudio, type Deal } from '../lib/store';
import { Diamond, EngineIcon, I, Icon, SearchIcon } from './icons';
import { PersonMenu } from './PersonMenu';

// The same bar on top of all three: where you are, Lens · Desk · Studio, search, who you are.
export type Mood = 'lens' | 'desk' | 'studio';

export function Seal({ r }: { r: string | null }) {
  return <span className={'rt sl r-' + (r ?? 'none')}>{r ?? '—'}</span>;
}

export function TopBar({ mood }: { mood: Mood | 'settings' }) {
  const { portal } = usePortal();
  const items = [
    { to: '/lens', label: 'Lens', id: 'lens' },
    ...(portal.me.desk ? [{ to: '/desk', label: 'Desk', id: 'desk' }] : []),
    { to: '/studio', label: 'Studio', id: 'studio' },
  ];
  return (
    <header className="tb">
      <Link className="logo" to={mood === 'settings' ? '/' : '/' + mood}>
        <Diamond size={16} colour="#7c5cff" filled />
        <span>ATLAS {mood.toUpperCase()}</span>
      </Link>
      <nav aria-label="Atlas moods">
        {items.map((m) => (
          <Link key={m.id} to={m.to} aria-current={mood === m.id ? 'page' : undefined}>
            {m.label}
          </Link>
        ))}
      </nav>
      <span className="right">
        <Search />
        {portal.agency?.demo && <span className="samp">Sample data</span>}
        {portal.me.desk && mood === 'desk' && <Alerts />}
        <PersonMenu />
      </span>
    </header>
  );
}

function Alerts() {
  const { data } = useStudio();
  const waiting = (data?.waiting ?? 0) + (data?.pieces.reduce((a, p) => a + p.waiting, 0) ?? 0);
  return (
    <Link className="ib" to="/desk/alerts" aria-label={`Alerts, ${4 + waiting} new`}>
      <Icon d={I.alerts} size={18} />
      <span className="n">{4 + waiting}</span>
    </Link>
  );
}

// Buildings, buyers, deals and pages, from anywhere.
function Search() {
  const { portal } = usePortal();
  const { data } = useStudio();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const inp = useRef<HTMLInputElement>(null);
  const nav = useNavigate();
  const loc = useLocation();
  const desk = portal.me.desk;
  const studio = loc.pathname.startsWith('/studio');
  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    if (open && desk) getDeals().then(setDeals, () => {});
  }, [open, desk]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
        inp.current?.focus();
      }
    };
    const away = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', k);
    document.addEventListener('mousedown', away);
    return () => {
      document.removeEventListener('keydown', k);
      document.removeEventListener('mousedown', away);
    };
  }, []);
  const s = q.trim().toLowerCase();
  const hit = (t: string) => t.toLowerCase().includes(s);
  type R = { to: string; b: string; s: string; pic?: string | null; mono?: string; rating?: string | null };
  const groups: { t: string; r: R[] }[] = [];
  if (s && data) {
    const bs = data.buildings.filter((b) => hit(b.name) || hit(b.area)).sort((a, b) => Number(!a.name.toLowerCase().startsWith(s)) - Number(!b.name.toLowerCase().startsWith(s)) || (b.outlook ?? -1) - (a.outlook ?? -1));
    groups.push({
      t: 'Buildings',
      r: bs.slice(0, 6).map((b) => ({ to: (studio || !desk ? '/studio/building/' : '/desk/building/') + b.key, b: b.name, s: b.area + (data.listings.some((l) => l.building_key === b.key) ? ' · our listing' : ''), pic: b.picture?.src, mono: b.short.slice(0, 2), rating: b.rating })),
    });
    groups.push({
      t: 'Buyers',
      r: data.buyers.filter((b) => hit(b.name)).slice(0, 5).map((b) => ({ to: studio || !desk ? `/studio/create?buyer=${b.id}` : '/desk/buyers/' + b.id, b: b.name, s: b.stage + ' · ' + b.where, pic: b.photo ? '/' + b.photo : null, mono: b.name.slice(0, 1) })),
    });
    if (desk)
      groups.push({
        t: 'Deals',
        r: deals
          .filter((d) => hit(d.buyer_name ?? d.client_name ?? ''))
          .slice(0, 5)
          .map((d) => ({ to: '/desk/deals/' + d.id, b: d.buyer_name ?? d.client_name ?? '', s: [d.stage, d.next_step].filter(Boolean).join(' · '), mono: (d.buyer_name ?? d.client_name ?? '·').slice(0, 1) })),
      });
    if (desk) groups.push({ t: 'Pages', r: DESK_PAGES.filter((p) => hit(p.label)).map((p) => ({ to: p.to, b: p.label, s: 'Desk', mono: '›' })) });
  }
  const flat = groups.flatMap((g) => g.r);
  const go = (r: R) => {
    setQ('');
    setOpen(false);
    inp.current?.blur();
    nav(r.to);
  };
  let i = -1;
  return (
    <div className={'srch' + (open ? ' open' : '')} ref={box}>
      <label onClick={() => setOpen(true)}>
        <SearchIcon size={16} />
        <input
          ref={inp}
          type="search"
          placeholder="Search buildings and buyers"
          aria-label="Search buildings and buyers"
          value={q}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value);
            setAt(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              setQ('');
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              setAt((v) => Math.min(flat.length - 1, v + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setAt((v) => Math.max(0, v - 1));
            } else if (e.key === 'Enter' && flat[at]) go(flat[at]);
          }}
        />
      </label>
      {open && s && (
        <div className="srch-pop" role="listbox" aria-label="What was found">
          {!data && <p>Opening the buildings…</p>}
          {data && !flat.length && <p>Nothing is called “{q}”. Try part of a building’s name, an area or a buyer.</p>}
          {groups
            .filter((g) => g.r.length)
            .map((g) => (
              <div key={g.t}>
                <h3>{g.t}</h3>
                {g.r.map((r) => {
                  i++;
                  const me = i;
                  return (
                    <button key={r.to + r.b} type="button" className={'r' + (me === at ? ' on' : '')} role="option" aria-selected={me === at} onMouseEnter={() => setAt(me)} onClick={() => go(r)}>
                      <span className="th">{r.pic ? <img src={r.pic} alt="" /> : r.mono}</span>
                      <span>
                        <b>{r.b}</b>
                        <small>{r.s}</small>
                      </span>
                      {'rating' in r && <Seal r={r.rating ?? null} />}
                    </button>
                  );
                })}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

export const DESK_PAGES: { to: string; label: string; icon?: string; under?: string }[] = [
  { to: '/desk', label: 'Today', icon: I.today },
  { to: '/desk/hq', label: 'HQ', icon: I.hq },
  { to: '/desk/buyers', label: 'Buyers', under: 'hq' },
  { to: '/desk/deals', label: 'Deals', under: 'hq' },
  { to: '/desk/calendar', label: 'Calendar', under: 'hq' },
  { to: '/desk/team', label: 'Team', under: 'hq' },
  { to: '/desk/finance', label: 'Finance', under: 'hq' },
  { to: '/desk/listings', label: 'Stockyard', icon: I.stockyard },
  { to: '/desk/market', label: 'The market', under: 'listings' },
  { to: '/desk/compare', label: 'Compare', under: 'listings' },
  { to: '/desk/watchlist', label: 'Watchlist', under: 'listings' },
  { to: '/desk/news', label: 'Market', icon: I.market },
  { to: '/desk/integrations', label: 'Integrations', icon: I.integrations },
  { to: '/desk/engine', label: 'Engine', icon: 'engine' },
];
// Which part of the menu a page belongs to.
const PART: [RegExp, string][] = [
  [/^\/desk\/(hq|buyers|deals|calendar|team|licences|finance|replies|calc|plan)/, 'hq'],
  [/^\/desk\/(listings|market|compare|watchlist|buildings)/, 'listings'],
  [/^\/desk\/(news|building|developer)/, 'news'],
  [/^\/desk\/(integrations|dashrooms|import)/, 'integrations'],
  [/^\/desk\/engine/, 'engine'],
  [/^\/desk\/?$|^\/desk\/alerts/, 'today'],
];

function DeskMenu({ inMore = false }: { inMore?: boolean }) {
  const { portal } = usePortal();
  const { data } = useStudio();
  const path = useLocation().pathname;
  const part = PART.find(([re]) => re.test(path))?.[1] ?? 'today';
  const count: Record<string, number | undefined> = { '/desk/buyers': portal.agency?.buyers, '/desk/deals': portal.agency?.open_deals, '/desk/listings': data?.listings.length };
  return (
    <>
      {DESK_PAGES.filter((p) => inMore || !p.under || p.under === part).map((p) => {
        const id = p.to === '/desk' ? 'today' : p.to.slice(6);
        const here = p.under ? path.startsWith(p.to) : id === part && !DESK_PAGES.some((x) => x.under === part && path.startsWith(x.to));
        return (
          <Link key={p.to} className={'fr-t' + (p.under ? ' sub' : '')} to={p.to} aria-current={here ? 'page' : undefined} title={p.label} aria-label={p.label}>
            {p.icon && <span className="i">{p.icon === 'engine' ? <EngineIcon size={16} /> : <Icon d={p.icon} size={16} />}</span>}
            <span className="tx">{p.label}</span>
            {count[p.to] != null && <span className="cnt">{count[p.to]}</span>}
          </Link>
        );
      })}
    </>
  );
}

export function DeskSide() {
  const { portal } = usePortal();
  return (
    <aside className="fr-panel fr-side" aria-label="Desk">
      <div className="fr-h">
        <b>Desk</b>
        <span>{portal.agency?.name}</span>
      </div>
      <span className="fr-g">Run the agency</span>
      <DeskMenu />
      <span className="fr-hr" />
      <span className="fr-g" style={{ marginTop: 4 }}>
        Pinned
      </span>
      {[
        ['/desk/building/ATL-B-thrr7kzmu', 'Creek Waters 2', '/pic/9c738bebd2df0a0eb1993036d5c94039.jpg'],
        ['/desk/buyers/khalid', 'Khalid A.', '/pic/7bcf22494c4f47efe2dfec22f8b75c18.jpg'],
      ].map(([to, l, src]) => (
        <Link key={to} className="fr-t" to={to} title={l} aria-label={l}>
          <span className="i">
            <img src={src} alt="" />
          </span>
          <span className="tx">{l}</span>
        </Link>
      ))}
      <Link className="fr-t" to="/desk/buildings?area=Business%20Bay" title="Business Bay" aria-label="Business Bay">
        <span className="i">
          <Icon d={I.building} size={16} />
        </span>
        <span className="tx">Business Bay</span>
      </Link>
    </aside>
  );
}

function PhoneTabs() {
  const [more, setMore] = useState(false);
  const path = useLocation().pathname;
  const part = PART.find(([re]) => re.test(path))?.[1] ?? 'today';
  useEffect(() => setMore(false), [path]);
  return (
    <>
      {more && (
        <div className="fr-more">
          <DeskMenu inMore />
        </div>
      )}
      <nav className="fr-tabs" aria-label="Desk">
        {DESK_PAGES.filter((p) => ['/desk', '/desk/hq', '/desk/listings', '/desk/news'].includes(p.to)).map((p) => (
          <NavLink key={p.to} to={p.to} end aria-current={(p.to === '/desk' ? 'today' : p.to.slice(6)) === part ? 'page' : undefined}>
            <Icon d={p.icon} size={21} />
            {p.label}
          </NavLink>
        ))}
        <button type="button" aria-expanded={more} aria-current={['integrations', 'engine'].includes(part) ? 'page' : undefined} onClick={() => setMore((v) => !v)}>
          <Icon d={I.more} size={21} />
          More
        </button>
      </nav>
    </>
  );
}

export function Toasts() {
  const says = useSays();
  const nav = useNavigate();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {says.map((s) => (
        <div className="toast" key={s.id}>
          <span>{s.text}</span>
          {s.act && (
            <button
              type="button"
              onClick={() => {
                hush(s.id);
                if (s.act?.run) s.act.run();
                else if (s.act?.href?.startsWith('/')) nav(s.act.href);
                else if (s.act?.href) window.open(s.act.href, '_blank', 'noopener');
              }}
            >
              {s.act.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function Frame({ mood, side, flush = false, panel = false, tabs = false, rail = false, children, title }: { mood: Mood | 'settings'; side?: ReactNode; flush?: boolean; panel?: boolean; tabs?: boolean; rail?: boolean; children: ReactNode; title: string }) {
  const main = useRef<HTMLDivElement>(null);
  const loc = useLocation();
  useEffect(() => {
    document.title = title + ' · Atlas';
  }, [title]);
  useEffect(() => {
    main.current?.scrollTo(0, 0);
  }, [loc.pathname]);
  return (
    <div className={'fr' + (tabs ? ' has-tabs' : '') + (mood === 'lens' ? ' is-lens' : '')}>
      <TopBar mood={mood} />
      <div className={'fr-body' + (side ? '' : ' full') + (rail ? ' rail' : '')}>
        {side}
        <main className={'fr-main' + (flush ? ' flush' : '') + (panel ? ' panel' : '')} ref={main}>
          {children}
        </main>
      </div>
      {tabs && <PhoneTabs />}
      <Toasts />
    </div>
  );
}

export function Wait({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <div className="wait" role="status">
      <div>
        {title && <b>{title}</b>}
        {children ?? 'Opening…'}
      </div>
    </div>
  );
}
