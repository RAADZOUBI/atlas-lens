import { NavLink } from 'react-router-dom';
import { usePortal } from '../lib/portal';

// The one menu: Lens, Desk, Studio. It is the "Atlas moods" switch of the approved boards, in the
// same place on every screen. The Desk is the CEO's in the demo, so an agent does not see it here
// (and the server refuses it too).
export function Moods({ className = 'mood', wrapClass }: { className?: string; wrapClass?: string }) {
  const { portal } = usePortal();
  const items = [
    { to: '/lens', label: 'Lens' },
    ...(portal.me.desk ? [{ to: '/desk', label: 'Desk' }] : []),
    { to: '/studio', label: 'Studio' },
  ];
  return (
    <nav aria-label="Atlas moods" className={wrapClass}>
      {items.map((m) => (
        <NavLink key={m.to} to={m.to} className={className}>
          {m.label}
        </NavLink>
      ))}
    </nav>
  );
}
