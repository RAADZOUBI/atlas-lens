import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { usePortal } from '../lib/portal';
import { useStudio } from '../lib/store';
import { Frame } from '../shell/Frame';

// The Lens keeps its own code: its page runs inside the shared frame, and the server lays the shared look over it when it
// gives the page out. The portal only reads which building is picked in it, and offers the way on: the Desk's page of that
// building, or a piece about it.
export function Lens() {
  const loc = useLocation();
  const q = new URLSearchParams(loc.search);
  q.delete('desk');
  const src = '/lens-app/' + (q.toString() ? '?' + q.toString() : '');
  const frame = useRef<HTMLIFrameElement>(null);
  const [key, setKey] = useState<string | null>(null), [name, setName] = useState(''), [shut, setShut] = useState<string | null>(null);
  const { portal } = usePortal(), { data } = useStudio();
  useEffect(() => {
    const look = () => {
      let k: string | null = null;
      try {
        const d = frame.current?.contentDocument;
        const on = [...(d?.querySelectorAll<HTMLElement>('#v2R [data-v2pi][aria-pressed="true"]') ?? [])].map((x) => x.dataset.v2pi ?? '');
        const card = [...(d?.querySelectorAll<HTMLElement>('[data-islk]') ?? [])].filter((x) => x.offsetParent).map((x) => x.dataset.islk ?? '');
        k = [...on, ...card].map((x) => x.match(/ATL-[BP]-[a-z0-9]+|DXF-\d+/i)?.[0]).find((x) => !!x) ?? null;
        if (k?.startsWith('DXF')) setName(d?.querySelector('#v2R [data-v2pi][aria-pressed="true"] .v2pn b')?.textContent ?? 'This project');
      } catch {
        /* the Lens is still opening */
      }
      setKey(k);
    };
    const t = window.setInterval(look, 500);
    return () => window.clearInterval(t);
  }, []);
  const b = data?.buildings.find((x) => x.key === key) ?? null, ours = data?.listings.some((l) => l.building_key === key);
  // Outside the scored areas the Lens lists projects by their DLD number: those have a page in the Desk.
  const pn = key?.startsWith('DXF-') && portal.me.desk ? key.slice(4) : null;
  return (
    <Frame mood="lens" title="Lens" flush panel>
      <iframe ref={frame} className="fr-frame" title="Atlas Lens" src={src} allow="fullscreen; geolocation; autoplay" />
      {b && shut !== b.key && (
        <div className="lens-go" role="region" aria-label={b.name + ' in Atlas'}>
          {b.picture && <img src={b.picture.src} alt="" />}
          <span><b>{b.name}</b><small>{b.area}{ours ? ' · our listing' : ''}</small></span>
          {portal.me.desk && <Link to={'/desk/building/' + b.key}>Open in the Desk</Link>}
          <Link className="f" to={'/studio/building/' + b.key}>Make a piece</Link>
          <button type="button" aria-label="Close" onClick={() => setShut(b.key)}>×</button>
        </div>
      )}
      {pn && shut !== key && (
        <div className="lens-go" role="region" aria-label={name + ' in Atlas'}>
          <span><b>{name.toLowerCase().replace(/(^|[\s-])\w/g, (x) => x.toUpperCase())}</b><small>DLD project {pn}</small></span>
          <Link className="f" to={'/desk/project/p:' + pn}>Open in the Desk</Link>
          <button type="button" aria-label="Close" onClick={() => setShut(key)}>×</button>
        </div>
      )}
    </Frame>
  );
}
