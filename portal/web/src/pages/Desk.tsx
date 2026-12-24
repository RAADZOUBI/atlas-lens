import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, NavLink, useParams } from 'react-router-dom';
import { day } from '../lib/api';
import { usePortal } from '../lib/portal';
import { DeskBackdrop } from '../shell/DeskBackdrop';
import { Diamond, EngineIcon, I, Icon, SearchIcon } from '../shell/icons';
import { Moods } from '../shell/Moods';
import { PersonMenu } from '../shell/PersonMenu';

// The Desk's frame, from the approved boards: the top bar, the side menu (wide on Today, a rail of
// icons on the other parts and on an iPad, a tab bar on a phone). Its pages are built after the
// first full path; until then each part says so and shows what the base already holds.

type Part = { id: string; label: string; short?: string; icon: ReactNode; what: string };

const PARTS: Part[] = [
  { id: 'today', label: 'Today', icon: <Icon d={I.today} />, what: 'the feed, the stories, your day, approvals and alerts' },
  { id: 'hq', label: 'HQ', icon: <Icon d={I.hq} />, what: 'the overview, buyers, deals, calendar, team and finance' },
  { id: 'stockyard', label: 'Stockyard', icon: <Icon d={I.stockyard} />, what: 'our listings, the market and compare' },
  { id: 'market', label: 'Market', icon: <Icon d={I.market} />, what: 'the Newsroom and the market’s numbers' },
  { id: 'integrations', label: 'Integrations', short: 'Integ.', icon: <Icon d={I.integrations} />, what: 'the Integration Market and its dashrooms' },
  { id: 'engine', label: 'Engine', icon: <EngineIcon />, what: 'the Atlas Engine, from the smallest number to the score' },
];

export function Desk() {
  const { portal } = usePortal();
  const params = useParams();
  const partId = params.part ?? 'today';
  const part = PARTS.find((p) => p.id === partId);

  const [more, setMore] = useState(false);

  useEffect(() => {
    document.title = `${part?.label ?? 'Desk'} · Atlas Desk`;
    setMore(false);
  }, [part]);

  // The Desk is the CEO's in the demo. The server refuses its records to anyone else; this only
  // sends an agent on to the Studio.
  if (!portal.me.desk) return <Navigate to="/studio" replace />;
  if (!part) return <Navigate to="/desk" replace />;

  const a = portal.agency;
  const wide = part.id === 'today';
  const count = (id: string) => (id === 'stockyard' && a?.listings != null ? a.listings : null);

  return (
    <div className="desk-ui" data-lens="home">
      <DeskBackdrop />
      <div className="desk-wrap">
        <header className="s-top al-glass">
          <Link className="desk-brand" to="/desk" aria-label="Atlas Desk">
            <Diamond />
            <span>
              ATLAS <span>DESK</span>
            </span>
          </Link>
          <div className="s-search later" aria-disabled="true" title="Search comes with the Desk’s pages">
            <SearchIcon />
            <span>Search clients, deals and projects</span>
          </div>
          <span className="sp" />
          <Moods wrapClass="desk-moods" />
          <button className="s-ib later" type="button" aria-label="Messages" disabled title="Messages come with the Desk’s pages">
            <Icon d={I.messages} size={20} />
          </button>
          <button className="s-ib later" type="button" aria-label="Alerts" disabled title="Alerts come with the Desk’s pages">
            <Icon d={I.alerts} size={20} />
          </button>
          <PersonMenu />
        </header>

        <div className={wide ? 'desk-grid' : 'desk-grid rail'}>
          {wide && (
            <div className="desk-full">
              <aside className="desk-side">
                <section className="s-box" style={{ overflow: 'hidden' }}>
                  <div style={{ height: 64, background: 'linear-gradient(120deg, var(--lens-home-soft), rgba(45, 212, 191, .18))' }} />
                  <div style={{ padding: '0 16px 16px', marginTop: -26 }}>
                    <div style={{ width: 52, height: 52, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'var(--map-ground)', border: '3px solid var(--map-ground)', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--brand-lock)' }}>
                      <span style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', borderRadius: 11, background: 'var(--raised-hover)' }}>{a?.mark ?? '—'}</span>
                    </div>
                    <div style={{ marginTop: 8, fontSize: 16, fontWeight: 600 }}>{a?.name ?? '—'}</div>
                    <div className="dim" style={{ fontSize: 13, lineHeight: '19px' }}>
                      {a?.people ?? '—'} people · {a?.open_deals ?? '—'} open deals · {a?.listings ?? '—'} listings
                    </div>
                    {a?.demo && (
                      <span className="c-note" style={{ marginTop: 10 }}>
                        Sample data
                      </span>
                    )}
                  </div>
                </section>
                <nav aria-label="Desk" className="desk-nav">
                  {PARTS.map((p) => (
                    <NavLink key={p.id} className="s-menu" to={p.id === 'today' ? '/desk' : `/desk/${p.id}`} end>
                      {p.icon}
                      {p.label}
                      {count(p.id) != null && <span className="ct">{count(p.id)}</span>}
                    </NavLink>
                  ))}
                </nav>
              </aside>
            </div>
          )}
          <aside className={wide ? 'desk-rail desk-railonly' : 'desk-rail'}>
            <span className="mark" aria-label={a?.name ?? 'The agency'}>
              {a?.mark ?? '—'}
            </span>
            <nav aria-label={wide ? 'Desk, short' : 'Desk'} className="desk-nav">
              {PARTS.map((p) => (
                <NavLink key={p.id} className="s-menu" to={p.id === 'today' ? '/desk' : `/desk/${p.id}`} end aria-label={p.label}>
                  {p.icon}
                  <span>{p.short ?? p.label}</span>
                </NavLink>
              ))}
            </nav>
          </aside>

          <main className="desk-main">
            <section className="w split" style={{ flexDirection: 'row', gap: 28, alignItems: 'center', padding: 26 }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 440 }}>
                <span className="stt" style={{ color: 'var(--ink-3)' }}>
                  <i style={{ background: 'var(--ink-3)' }} />
                  {part.label.toUpperCase()} · NOT BUILT YET
                </span>
                <b style={{ fontSize: 24, lineHeight: '30px' }}>The base is in place. {part.label} is built next.</b>
                <span className="mut" style={{ fontSize: 14, lineHeight: '21px' }}>
                  This part will hold {part.what}, as on the approved boards. It is coded after the first full path, page by page, and each
                  page waits for your yes.
                </span>
              </div>
              <div style={{ flex: 1.2, display: 'grid', gap: 10 }}>
                {[
                  ['One login', 'The CEO and the agents. Who sees what is checked on the server.'],
                  ['One database', 'One record of each buyer, deal, listing and piece, used by all three.'],
                  ['One menu', 'Lens, Desk and Studio, in the same place on every screen.'],
                ].map(([t, s]) => (
                  <div key={t} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: 14, borderRadius: 14, background: 'var(--raised)' }}>
                    <span className="eic" style={{ background: 'color-mix(in srgb, var(--up) 16%, transparent)', color: 'var(--up)' }}>
                      <Icon d="M5 12l5 5 9-10" size={20} />
                    </span>
                    <span style={{ fontSize: 13.5, lineHeight: '19px' }}>
                      <b>{t}</b>
                      <br />
                      <span className="mut">{s}</span>
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="w" aria-label="What the base holds">
              <div className="w-h">
                <h2>What the base holds</h2>
                <span className="sp" />
                {a?.demo && <span className="tg tg-demo">DEMO</span>}
              </div>
              <div className="base-tiles">
                {[
                  ['Buyers', a?.buyers],
                  ['Deals', a?.deals],
                  ['Our listings', a?.listings],
                  ['People', a?.people],
                ].map(([l, v]) => (
                  <div className="bp-tile" key={l as string}>
                    <span className="l">{l}</span>
                    <span className="v" style={{ fontSize: 22, lineHeight: '27px' }}>
                      {v ?? '—'}
                    </span>
                  </div>
                ))}
              </div>
              <div className="base-lines">
                <div>
                  <span className="k">The demo day</span>
                  <span>{portal.demo ? day(portal.demo.demo_day, true) : '—'}</span>
                </div>
                <div>
                  <span className="k">The engine</span>
                  <span className={portal.engine.ok ? 'dotok' : 'dotno'} aria-hidden="true" />
                  <span>
                    {portal.engine.engine ?? '—'} · data to {day(portal.engine.data_as_of)} ·{' '}
                    {portal.engine.ok ? `${portal.engine.files} files match the manifest` : 'a file does not match the manifest'}
                    <span className="tg tg-eng" style={{ marginLeft: 8 }}>
                      ENGINE
                    </span>
                  </span>
                </div>
              </div>
              <div>
                <Link className="s-b" to="/settings" style={{ textDecoration: 'none' }}>
                  Logins, the demo and what is running
                  <Icon d={I.arrow} size={16} />
                </Link>
              </div>
            </section>
          </main>
        </div>
      </div>

      <div className="desk-more al-glass al-glass-strong" hidden={!more}>
        {PARTS.slice(4).map((p) => (
          <NavLink key={p.id} className="s-menu" to={`/desk/${p.id}`} end>
            {p.icon}
            {p.label}
          </NavLink>
        ))}
        <Link className="s-menu" to="/settings">
          <Icon d={I.settings} />
          Settings
        </Link>
      </div>
      <nav aria-label="Desk" className="desk-tabs al-glass al-glass-strong">
        {PARTS.slice(0, 4).map((p) => (
          <NavLink key={p.id} to={p.id === 'today' ? '/desk' : `/desk/${p.id}`} end>
            {p.icon}
            {p.label}
          </NavLink>
        ))}
        <a
          href="#more"
          aria-expanded={more}
          aria-current={PARTS.slice(4).some((p) => p.id === part.id) ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault();
            setMore((v) => !v);
          }}
        >
          <Icon d={I.more} />
          More
        </a>
      </nav>
    </div>
  );
}
