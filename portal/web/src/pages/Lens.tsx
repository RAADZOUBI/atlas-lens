import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Moods } from '../shell/Moods';
import { PersonMenu } from '../shell/PersonMenu';
import { usePortal } from '../lib/portal';

// The Lens stays as it is coded: its own page runs untouched inside the frame, under one slim bar
// with the menu. The server gives that page out only to a signed-in person.
export function Lens() {
  const loc = useLocation();
  const { portal } = usePortal();
  const a = portal.agency;
  useEffect(() => {
    document.title = 'Lens · Atlas';
  }, []);
  // What is asked of the Lens in the address (a lens, a mood) goes on to it. The old Desk that
  // still sits inside the Lens's page is not opened from here.
  const q = new URLSearchParams(loc.search);
  q.delete('desk');
  const src = '/lens-app/' + (q.toString() ? '?' + q.toString() : '');
  return (
    <div className="lens-ui">
      <header className="lens-bar">
        <span className="agency">
          <b>{a?.mark ?? '—'}</b>
          <span>{a?.name ?? ''}</span>
          {a?.demo && <span className="tg-demo">SAMPLE DATA</span>}
        </span>
        <span className="sp" />
        <Moods wrapClass="desk-moods" />
        <PersonMenu />
      </header>
      <iframe className="lens-frame" title="Atlas Lens" src={src} allow="fullscreen; geolocation; autoplay" />
    </div>
  );
}
