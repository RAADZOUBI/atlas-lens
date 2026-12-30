import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { usePortal } from '../lib/portal';
import { api } from '../lib/api';
import { cnt, home as homeOf, reload, unread, useDesk } from '../desk/data';
import { hush, pulse, useSays, useStudio } from '../lib/store';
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
        <Link className="s-logo" to={mood === 'settings' ? '/' : '/' + mood} aria-label={`Atlas ${mood}`}>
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
      <Link className="logo" to={mood === 'settings' ? '/' : '/' + mood} aria-label={`Atlas ${mood}`}>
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
  const { d } = useDesk();
  const n = d ? unread(d).length : 0;
  return (
    <Link className="s-ib" to="/desk/alerts" aria-label={n ? `Alerts, ${n} new` : 'Alerts'}>
      <Icon d={I.alerts} size={19} />
      {n > 0 && <span className="s-badge">{n > 9 ? '9+' : n}</span>}
    </Link>
  );
}

// Buildings, buyers, deals and pages, from anywhere.
function Search() {
  const { portal } = usePortal();
  const { data } = useStudio();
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
  const { d: rec } = useDesk(desk && open);
  const [more, setMore] = useState<{ projects: { key: string; name: string; area: string; rating: string | null; picture: string | null }[]; developers: string[]; homes: { key: string; name: string; area: string; rating: string | null; picture: string | null }[]; close: { key: string; name: string; area: string }[] } | null>(null);
  useEffect(() => {
    if (!desk || studio || q.trim().length < 2) return setMore(null);
    const t = window.setTimeout(() => void api<NonNullable<typeof more>>('/find?q=' + encodeURIComponent(q)).then(setMore, () => setMore(null)), 140);
    return () => window.clearTimeout(t);
  }, [q, desk, studio]);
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
    if (desk && rec)
      groups.push({ t: 'Deals', r: rec.deals.filter((x) => hit(x.name ?? '') || hit(homeOf(rec, x.building_key)?.name ?? '')).slice(0, 5).map((x) => ({ to: '/desk/deals/' + x.id, b: x.name ?? '', s: [homeOf(rec, x.building_key)?.name, x.next_step].filter(Boolean).join(' · '), mono: (x.name ?? '·').slice(0, 1) })) });
    if (more?.projects.length) groups.push({ t: 'Projects', r: more.projects.slice(0, 6).map((x) => ({ to: '/desk/project/' + x.key, b: x.name, s: x.area, pic: x.picture, mono: x.name.slice(0, 2), rating: x.rating })) });
    if (more?.developers.length) groups.push({ t: 'Developers', r: more.developers.map((x) => ({ to: '/desk/developer?name=' + encodeURIComponent(x), b: x, s: 'Developer', mono: x.slice(0, 1) })) });
    if (more?.close.length) groups.push({ t: 'Did you mean', r: more.close.map((x) => ({ to: (x.key.startsWith('p:') ? '/desk/project/' : '/desk/building/') + x.key, b: x.name, s: x.area, mono: x.name.slice(0, 2) })) });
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
  { to: '/desk', label: 'Overview', icon: I.overview },
  { to: '/desk/today', label: 'Today', icon: I.today },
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
  [/^\/desk\/(news|building|project|developer)/, 'news'],
  [/^\/desk\/(integrations|dashrooms|import)/, 'integrations'],
  [/^\/desk\/engine/, 'engine'],
  [/^\/desk\/(today|alerts)/, 'today'],
  [/^\/desk\/?$/, 'overview'],
];

function DeskMenu({ inMore = false }: { inMore?: boolean }) {
  const { d } = useDesk();
  const path = useLocation().pathname;
  const part = PART.find(([re]) => re.test(path))?.[1] ?? 'today';
  const count: Record<string, number | undefined> = { '/desk/buyers': d?.buyers.length, '/desk/deals': d?.deals.filter((x) => x.stage !== 'closed' && !x.lost_on).length, '/desk/listings': d?.listings.length };
  return (
    <>
      {DESK_PAGES.filter((p) => inMore || !p.under || p.under === part).map((p) => {
        const id = p.to === '/desk' ? 'overview' : p.to.slice(6);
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
  const { d } = useDesk();
  const path = useLocation().pathname;
  const part = PART.find(([re]) => re.test(path))?.[1] ?? 'today';
  const wide = /^\/desk\/today\/?$/.test(path);
  const a = portal.agency;
  const top = DESK_PAGES.filter((p) => !p.under);
  // What the person watches stands under the menu, one touch away.
  const pins = (d?.watches ?? []).map((w) => { const b = d?.homes[w.key], p = d?.projects[w.key]; return b ? { to: '/desk/building/' + w.key, l: b.name, src: b.picture?.src ?? null } : p ? { to: '/desk/project/' + w.key, l: p.name, src: null } : null; }).filter((x): x is { to: string; l: string; src: string | null } => !!x).slice(0, 3);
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
            {d ? d.deals.filter((x) => x.stage !== 'closed' && !x.lost_on).length : a?.open_deals} open deals · {cnt(d?.listings.length ?? a?.listings, 'listing')}
          </p>
          {a?.demo && <em>Sample data</em>}
        </div>
      </section>
      <nav aria-label="Desk">
        {top.map((p) => {
          const id = p.to === '/desk' ? 'overview' : p.to.slice(6);
          return (
            <Link key={p.to} className="s-menu" to={p.to} aria-current={id === part ? 'page' : undefined}>
              {p.icon === 'engine' ? <EngineIcon size={19} /> : <Icon d={p.icon} size={19} />}
              <span>{!wide && p.label === 'Integrations' ? 'Integ.' : p.label}</span>
              {wide && p.to === '/desk/listings' && <span className="ct">{d?.listings.length}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="s-sec">Watching</div>
      <div className="ds-pins">
        {pins.map(({ to, l, src }) => (
          <Link key={to} className="s-menu" to={to} title={l} aria-label={l}>
            {src ? <img src={src} alt="" /> : <span className="dot"><Icon d={I.market} size={14} /></span>}
            <span>{l}</span>
          </Link>
        ))}
        {d && !pins.length && <Link className="s-menu" to="/desk/watchlist"><span className="dot">+</span><span>Watch a building</span></Link>}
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
        {DESK_PAGES.filter((p) => ['/desk', '/desk/today', '/desk/hq', '/desk/listings'].includes(p.to)).map((p) => (
          <NavLink key={p.to} to={p.to} end aria-current={(p.to === '/desk' ? 'overview' : p.to.slice(6)) === part ? 'page' : undefined}>
            <Icon d={p.icon} size={21} />
            {p.label}
          </NavLink>
        ))}
        <button type="button" aria-expanded={more} aria-current={['news', 'integrations', 'engine'].includes(part) ? 'page' : undefined} onClick={() => setMore((v) => !v)}>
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
  // Every fifteen seconds: did a buyer open something, did someone ask for an OK? Only while the page is in front and
  // someone is at it: a screen left open must not keep the database awake.
  useEffect(() => {
    let last = Date.now();
    const here = () => {
      const away = Date.now() - last > 300000;
      last = Date.now();
      if (away) go();
    };
    const go = () => {
      if (document.visibilityState === 'visible' && Date.now() - last < 300000) void pulse(portal.me.desk ? () => void reload() : undefined);
    };
    go();
    const t = window.setInterval(go, 15000);
    const ev = ['pointermove', 'pointerdown', 'keydown', 'focus'] as const;
    ev.forEach((x) => window.addEventListener(x, here, { passive: true }));
    return () => {
      window.clearInterval(t);
      ev.forEach((x) => window.removeEventListener(x, here));
    };
  }, [portal.me.id, portal.me.desk]);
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
          <div className={'dk-body' + (side ? (/^\/desk\/today\/?$/.test(loc.pathname) ? ' wide' : '') : ' full')}>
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
