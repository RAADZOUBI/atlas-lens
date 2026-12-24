import { useLocation } from 'react-router-dom';
import { Frame } from '../shell/Frame';

// The Lens keeps its own code: its page runs inside the shared frame, and the server lays the shared
// look over it when it gives the page out.
export function Lens() {
  const loc = useLocation();
  const q = new URLSearchParams(loc.search);
  q.delete('desk');
  const src = '/lens-app/' + (q.toString() ? '?' + q.toString() : '');
  return (
    <Frame mood="lens" title="Lens" flush panel>
      <iframe className="fr-frame" title="Atlas Lens" src={src} allow="fullscreen; geolocation; autoplay" />
    </Frame>
  );
}
