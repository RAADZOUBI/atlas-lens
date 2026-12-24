import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePortal } from '../lib/portal';
import { Diamond, Icon, SearchIcon } from '../shell/icons';
import { Moods } from '../shell/Moods';
import { PersonMenu } from '../shell/PersonMenu';

// The Studio's frame: the workbench of the approved boards (section 1, layout A), in its empty
// state. Tools on the left, the stage in the middle, the pieces on the right, recent work below.
// The tools are built one by one after the first full path; until then they are shown, not live.

const TOOLS: { group: string; items: { name: string; d: string; demo?: boolean }[] }[] = [
  {
    group: 'For a buyer',
    items: [
      { name: 'Proposal', d: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6' },
      { name: 'Comparison', d: 'M5 4h5v16H5zM14 4h5v16h-5z' },
      { name: 'Price offer', d: 'M4 4h8l8 8-8 8-8-8zM8.5 8.5h.01' },
    ],
  },
  {
    group: 'For a listing',
    items: [
      { name: 'Listing pack', d: 'M4 10v4h3l7 4V6L7 10zM17 9a4 4 0 0 1 0 6' },
      { name: 'Posts', d: 'M4 4h10v10H4zM10 10h10v10H10z' },
      { name: 'Reel', d: 'M8 5l11 7-11 7z' },
      { name: 'Brochure', d: 'M4 5h7v14H4zM13 5h7v14h-7zM6.5 9h2M15.5 9h2M15.5 12h2' },
      { name: 'Listing text', d: 'M5 6h14M5 10h14M5 14h14M5 18h8' },
    ],
  },
  { group: 'For the market', items: [{ name: 'Market brief', d: 'M4 18l5-6 4 3 7-9M15 6h5v5' }] },
  {
    group: 'Pictures',
    items: [
      { name: 'PIX', d: 'M4 5h16v14H4zM4 16l4.5-4.5 4 4 3-3L20 17M9 9.5h.01', demo: true },
      { name: 'Photos and map', d: 'M12 21s6-5.5 6-10a6 6 0 0 0-12 0c0 4.5 6 10 6 10zM12 13.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z' },
    ],
  },
  { group: 'Numbers', items: [{ name: 'Calculators', d: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01' }] },
];

const FOOT = [
  { name: 'Library', d: 'M4 7l8-4 8 4-8 4zM4 12l8 4 8-4M4 17l8 4 8-4' },
  { name: 'Your templates', d: 'M5 4h14v5H5zM5 13h6v7H5zM15 13h4v7h-4z' },
  { name: 'Brand kit', d: 'M12 3c3 4 6 7 6 10.5a6 6 0 0 1-12 0C6 10 9 7 12 3z' },
];

// The fan of the boards: four ghost cards on the arc, and the picked place in the middle.
const GHOSTS = [
  { x: -445.6, y: 405.9, r: -22.8, z: 2 },
  { x: -260.6, y: 345.9, r: -13.1, z: 3 },
  { x: 260.6, y: 345.9, r: 13.1, z: 3 },
  { x: 445.6, y: 405.9, r: 22.8, z: 2 },
];

const NOTE = {
  title: 'The workbench is built next',
  text: 'The base is in place. The first proposal comes with the first full path, then the tools, one by one.',
};

export function Studio() {
  const { portal } = usePortal();
  const stage = useRef<HTMLElement>(null);
  const [fit, setFit] = useState(1);

  useEffect(() => {
    document.title = 'Atlas Studio';
  }, []);

  // The stage is drawn for the board's width. On a narrower screen the whole fan is scaled down,
  // so the cards keep their place on the arc instead of running off the sides.
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setFit(Math.min(1, el.clientWidth / 852));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const listings = portal.agency?.listings;
  // On a small screen the fan shrinks to a backdrop, and the words are set at a size that reads.
  const small = fit < 0.7;
  const inBase = `${listings != null ? `${listings} listings` : 'The listings'} and every building the engine scores are already in the base.`;

  return (
    <div className="studio-ui">
      <div className="st3 wb">
        <header className="tb">
          <Link className="logo" to="/studio" style={{ textDecoration: 'none' }} aria-label="Atlas Studio">
            <Diamond size={16} colour="#7c5cff" filled />
            <span className="word">ATLAS STUDIO</span>
          </Link>
          <Moods className="" />
          <span className="right">
            <span className="srch later" aria-disabled="true" title="Search comes with the workbench">
              <SearchIcon size={16} />
              Search buildings and buyers
            </span>
            {portal.agency?.demo && <span className="note-s">Sample data</span>}
            <PersonMenu />
          </span>
        </header>
        <div className="wb-grid">
          <aside className="wb-p wb-tools" aria-label="Toolbox">
            <div className="wb-h">
              <b>Toolbox</b>
              <span>12 tools</span>
            </div>
            {TOOLS.map((g) => (
              <div key={g.group} style={{ display: 'contents' }}>
                <span className="wb-g">{g.group}</span>
                {g.items.map((t) => (
                  <span className="wb-t later" key={t.name} aria-disabled="true" title="Built after the first full path">
                    <span className="i">
                      <Icon d={t.d} size={16} />
                    </span>
                    {t.name}
                    {t.demo && <span className="demo">DEMO</span>}
                  </span>
                ))}
              </div>
            ))}
            <span style={{ flex: 1 }} />
            <span className="wb-hr" />
            {FOOT.map((t) => (
              <span className="wb-t later" key={t.name} aria-disabled="true" title="Built after the first full path">
                <span className="i">
                  <Icon d={t.d} size={16} />
                </span>
                {t.name}
              </span>
            ))}
          </aside>

          <section className="wb-p wb-stage" aria-label="Pick a building" ref={stage}>
            <span className="pool" aria-hidden="true" style={{ top: 40, width: 760, height: 600 }} />
            <span className="arcline" aria-hidden="true" style={{ left: 'calc(50% - 1150px)', top: 316, width: 2300, height: 2300 }} />
            <div style={{ position: 'absolute', left: 24, right: 24, top: 20, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', zIndex: 6 }}>
              <h1 className="disp" style={{ margin: 0, fontSize: 22, lineHeight: '30px', whiteSpace: 'nowrap' }}>
                Pick a building.
              </h1>
              <span style={{ flex: 1 }} />
              <span className="wchip later" aria-disabled="true">
                Our listings <small>{listings ?? '—'}</small>
              </span>
              <span className="wchip later" aria-disabled="true">
                The market
              </span>
            </div>
            <div className="stage-fit" style={{ transform: `translateX(-50%) scale(${fit})` }}>
              {GHOSTS.map((g, i) => (
                <span
                  key={i}
                  className="bc ghost"
                  aria-hidden="true"
                  style={{ ['--w' as string]: '180px', position: 'absolute', left: `calc(50% + ${g.x}px)`, top: g.y, transform: `translate(-50%, -50%) rotate(${g.r}deg)`, zIndex: g.z }}
                />
              ))}
              <div
                className="bc ghost"
                style={{ ['--w' as string]: '300px', position: 'absolute', left: 'calc(50% - 150px)', top: 96, zIndex: 5, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: '0 30px', textAlign: 'center' }}
              >
                {!small && (
                  <>
                    <span className="eic">
                      <Icon d="M4 20V9l8-5 8 5v11M9 20v-6h6v6" size={22} />
                    </span>
                    <h2 className="disp" style={{ margin: 0, fontSize: 20, lineHeight: '28px' }}>
                      {NOTE.title}
                    </h2>
                    <p style={{ margin: 0, fontSize: 14.5, lineHeight: '21px', color: 'var(--mute)' }}>{NOTE.text}</p>
                  </>
                )}
              </div>
              {!small && (
                <p className="foot" style={{ top: 560 }}>
                  {inBase}
                </p>
              )}
            </div>
            {small && (
              <div className="stage-note">
                <h2 className="disp">{NOTE.title}</h2>
                <p>{NOTE.text}</p>
                <p>{inBase}</p>
              </div>
            )}
          </section>

          <aside className="wb-p wb-made" aria-label="Made for the picked building">
            <div className="wb-h2">
              <span className="eyebrow">Made for</span>
              <div>
                <b>No building yet</b>
              </div>
            </div>
            <p className="et">Pick a building and its pieces show here: a post, a reel, a brochure, the listing text and more.</p>
            <span style={{ flex: 1 }} />
            <span className="wb-hr" style={{ margin: '10px 8px' }} />
            <div className="wb-h2">
              <span className="eyebrow">Ready for you</span>
              <div>
                <b>0 drafts</b>
              </div>
            </div>
            <p className="et" style={{ paddingBottom: 24 }}>
              Nothing waiting. Drafts are left here before a viewing, an offer or a handover.
            </p>
          </aside>

          <section className="wb-p wb-recent" aria-label="Recent work">
            <div className="lab">
              <b>Recent work</b>
            </div>
            <p className="et" style={{ padding: 0, margin: 0, flex: 1 }}>
              Nothing sent yet. What you send shows here, with its opens and replies.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
