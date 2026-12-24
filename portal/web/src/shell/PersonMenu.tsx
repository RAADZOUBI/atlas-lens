import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePortal } from '../lib/portal';
import { I, Icon } from './icons';

// The signed-in person, top right on every screen: who it is, Settings, Sign out.
export function PersonMenu() {
  const { portal, signOut } = usePortal();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const me = portal.me;

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div className="pm" ref={box}>
      <button className="pm-btn" type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`${me.name}, ${me.title ?? me.role}`} onClick={() => setOpen((v) => !v)}>
        {me.photo ? <img src={'/' + me.photo} alt="" /> : me.name.slice(0, 1).toUpperCase()}
      </button>
      {open && (
        <div className="pm-pop" role="menu">
          <div className="pm-who">
            <b>{me.name}</b>
            <span>
              {me.title ?? (me.role === 'ceo' ? 'CEO' : 'Agent')}
              {portal.agency ? ` · ${portal.agency.name}` : ''}
            </span>
          </div>
          <Link className="pm-item" role="menuitem" to="/settings" onClick={() => setOpen(false)}>
            <Icon d={I.settings} size={17} />
            Settings
          </Link>
          <button className="pm-item" role="menuitem" type="button" onClick={() => void signOut()}>
            <Icon d={I.out} size={17} />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
