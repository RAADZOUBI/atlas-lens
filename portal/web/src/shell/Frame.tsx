import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { usePortal } from '../lib/portal';
import { getDeals, hush, useSays, useStudio, type Deal } from '../lib/store';
import { DeskBackdrop } from './DeskBackdrop';
import { Diamond, EngineIcon, I, Icon, SearchIcon } from './icons';
import { PersonMenu } from './PersonMenu';

// The bar on top: where you are, Lens · Desk · Studio, search, who you are. It comes in two looks. The Lens,
// the Desk and the Engine are one family, the Atlas design system: the approved Desk's own bar and menu.
// The Studio keeps its own.
export type Mood = 'lens' | 'desk' | 'studio';

export function Seal({ r }: { r: string | null }) {
  return <span className={'rt sl r-' + (r ?? 'none')}>{r ?? '—'}</span>;
}

const family = (mood: Mood | 'settings', desk: boolean) => mood === 'lens' || mood === 'desk' || (mood === 'settings' && desk);

export function TopBar({ mood }: { mood: Mood | 'settings' }) {
  const { portal } = usePortal();
  const items = [
    { to: '/lens', label: 'Lens', id: 'lens' },
    ...(portal.me.desk ? [{ to: '/desk', label: 'Desk', id: 'desk' }] : []),
    { to: '/studio', label: 'Studio', id: 'studio' },
  ];
  if (family(mood, portal.me.desk))
    return (
      <header className="s-top">
        <Link className="s-logo" to={mood === 'settings' ? '/' : '/' + mood}>
          <Diamond size={16} />
          <span>
            ATLAS <em>{mood.toUpperCase()}</em>
          </span>
        </Link>
        <Search />
        <span className="sp" />
        <nav aria-label="Atlas moods" className="s-moods">
          {items.map((m) => (
            <Link key={m.id} className="mood" to={m.to} aria-current={mood === m.id ? 'page' : undefined}>
              {m.label}
            </Link>
          ))}
        </nav>
        {portal.me.desk && (
          <Link className="s-ib s-msg" to="/desk/replies" aria-label="Replies">
            <Icon d={I.messages} size={18} />
          </Link>
        )}
        {portal.me.desk && <Alerts />}
        <PersonMenu />
      </header>
    );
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
        <PersonMenu />
      </span>
    </header>
  );
}

function Alerts() {
  const { data } = useStudio();
  const waiting = (data?.waiting ?? 0) + (data?.pieces.reduce((a, p) => a + p.waiting, 0) ?? 0);
  return (
    <Link className="s-ib" to="/desk/alerts" aria-label={`Alerts, ${4 + waiting} new`}>
      <Icon d={I.alerts} size={19} />
      <span className="s-badge">{4 + waiting}</span>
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
          placeholder={studio ? 'Search buildings and buyers' : desk ? 'Search clients, deals and projects' : 'Search buildings and buyers'}
          aria-label="Search"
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
        {!studio && <kbd>⌘K</kbd>}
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

// The approved menu: with the agency's card on Today, as a rail with names under the icons everywhere else.
export function DeskSide() {
  const { portal } = usePortal();
  const { data } = useStudio();
  const path = useLocation().pathname;
  const part = PART.find(([re]) => re.test(path))?.[1] ?? 'today';
  const wide = /^\/desk\/?$/.test(path);
  const a = portal.agency;
  const top = DESK_PAGES.filter((p) => !p.under);
  const pins: [string, string, string | null][] = [
    ['/desk/building/ATL-B-thrr7kzmu', 'Creek Waters 2 Tower', '/pic/9c738bebd2df0a0eb1993036d5c94039.jpg'],
    ['/desk/buyers/khalid', 'Khalid A.', '/pic/7bcf22494c4f47efe2dfec22f8b75c18.jpg'],
    ['/desk/buildings?area=Business%20Bay', 'Business Bay', null],
  ];
  return (
    <aside className={'ds-side' + (wide ? ' wide' : '')} aria-label="Desk">
      <Link className="ds-mark" to="/desk/hq" aria-label={a?.name}>
        {a?.mark ?? 'A'}
      </Link>
      <section className="ds-agency">
        <div className="ds-band" />
        <div>
          <i>
            <span>{a?.mark ?? 'A'}</span>
          </i>
          <b>{a?.name}</b>
          <p>
            {a?.people != null ? `${a.people} people · ` : ''}
            {a?.open_deals} open deals · {data?.listings.length ?? a?.listings} listings
          </p>
          {a?.demo && <em>Sample data</em>}
        </div>
      </section>
      <nav aria-label="Desk">
        {top.map((p) => {
          const id = p.to === '/desk' ? 'today' : p.to.slice(6);
          return (
            <Link key={p.to} className="s-menu" to={p.to} aria-current={id === part ? 'page' : undefined}>
              {p.icon === 'engine' ? <EngineIcon size={19} /> : <Icon d={p.icon} size={19} />}
              <span>{!wide && p.label === 'Integrations' ? 'Integ.' : p.label}</span>
              {wide && p.to === '/desk/listings' && <span className="ct">{data?.listings.length}</span>}
              {wide && p.to === '/desk/integrations' && <span className="ct">2</span>}
            </Link>
          );
        })}
      </nav>
      <div className="s-sec">Pinned</div>
      <div className="ds-pins">
        {pins.map(([to, l, src]) => (
          <Link key={to} className="s-menu" to={to} title={l} aria-label={l}>
            {src ? <img src={src} alt="" className={l === 'Khalid A.' ? 'face' : ''} /> : <span className="dot"><Icon d={I.market} size={14} /></span>}
            <span>{l}</span>
          </Link>
        ))}
      </div>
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

export function Frame({ mood, side, flush = false, panel = false, tabs = false, children, title }: { mood: Mood | 'settings'; side?: ReactNode; flush?: boolean; panel?: boolean; tabs?: boolean; children: ReactNode; title: string }) {
  const main = useRef<HTMLDivElement>(null);
  const all = useRef<HTMLDivElement>(null);
  const { portal } = usePortal();
  const dk = family(mood, portal.me.desk);
  const loc = useLocation();
  useEffect(() => {
    document.title = title + ' · Atlas';
  }, [title]);
  useEffect(() => {
    main.current?.scrollTo(0, 0);
    all.current?.scrollTo(0, 0);
  }, [loc.pathname]);
  // The Desk's pages scroll as a whole under their bar, as on the approved boards. The Lens and the Engine
  // are pages of their own and fill the room under it.
  if (dk)
    return (
      <div className={'fr dk' + (flush ? ' fill' : '') + (tabs ? ' has-tabs' : '') + (mood === 'lens' ? ' is-lens' : flush ? ' is-engine' : '')} data-theme="real" ref={all}>
        {mood !== 'lens' && <DeskBackdrop />}
        <div className="dk-page">
          <TopBar mood={mood} />
          <div className={'dk-body' + (side ? (/^\/desk\/?$/.test(loc.pathname) ? ' wide' : '') : ' full')}>
            {side}
            <main className="dk-main">{children}</main>
          </div>
        </div>
        {tabs && <PhoneTabs />}
        <Toasts />
      </div>
    );
  return (
    <div className="fr">
      <TopBar mood={mood} />
      <div className={'fr-body' + (side ? '' : ' full')}>
        {side}
        <main className={'fr-main' + (flush ? ' flush' : '') + (panel ? ' panel' : '')} ref={main}>
          {children}
        </main>
      </div>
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
