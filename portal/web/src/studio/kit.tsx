import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { pageHtml, type Piece } from '../../../shared/piece';
import { cssFor } from '../shell/sheets';
import type { Shelf } from '../lib/store';

// Small parts the Studio's own pages share.

export const P = {
  proposal: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  comparison: 'M5 4h5v16H5zM14 4h5v16h-5z',
  offer: 'M4 4h8l8 8-8 8-8-8zM8.5 8.5h.01',
  pack: 'M4 10v4h3l7 4V6L7 10zM17 9a4 4 0 0 1 0 6',
  posts: 'M4 4h10v10H4zM10 10h10v10H10z',
  reel: 'M8 5l11 7-11 7z',
  brochure: 'M4 5h7v14H4zM13 5h7v14h-7zM6.5 9h2M15.5 9h2M15.5 12h2',
  text: 'M5 6h14M5 10h14M5 14h14M5 18h8',
  brief: 'M4 18l5-6 4 3 7-9M15 6h5v5',
  pix: 'M4 5h16v14H4zM4 16l4.5-4.5 4 4 3-3L20 17M9 9.5h.01',
  photos: 'M12 21s6-5.5 6-10a6 6 0 0 0-12 0c0 4.5 6 10 6 10zM12 13.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z',
  calc: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
  library: 'M4 7l8-4 8 4-8 4zM4 12l8 4 8-4M4 17l8 4 8-4',
  templates: 'M5 4h14v5H5zM5 13h6v7H5zM15 13h4v7h-4z',
  kit: 'M12 3c3 4 6 7 6 10.5a6 6 0 0 1-12 0C6 10 9 7 12 3z',
  back: 'M14 6l-6 6 6 6',
  next: 'M10 6l6 6-6 6',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  tick: 'M5 12l5 5 9-10',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  undo: 'M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2',
  redo: 'M15 7l5 5-5 5M20 12H9a5 5 0 0 0 0 10h2',
  chev: 'M6 9l6 6 6-6',
  plus: 'M12 5v14M5 12h14',
  house: 'M4 20V9l8-5 8 5v11M9 20v-6h6v6',
};
export const Ic = ({ d, s = 16 }: { d: string; s?: number }) => (
  <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const lines = (b: Shelf): [string, string] => {
  const w = b.short.split(' ');
  if (w.length < 2) return [b.short, ''];
  const m = w.length === 3 && w[2].length < 3 ? 1 : Math.ceil(w.length / 2);
  return [w.slice(0, m).join(' '), w.slice(m).join(' ')];
};
export const priceOf = (b: Shelf, asking?: { unit_type: string; asking_aed: number } | null) =>
  asking ? `${asking.unit_type} · AED ${(asking.asking_aed / 1e6).toFixed(2)}M` : b.unit?.price_aed ? `${b.unit.type} · AED ${(b.unit.price_aed / 1e6).toFixed(2)}M` : '';
// The building card of the approved workbench: --w sets its size.
export function BCard({ b, w, on, sub, style, onClick, label }: { b: Shelf; w: number; on?: boolean; sub?: string; style?: React.CSSProperties; onClick?: () => void; label?: string }) {
  const [a, z] = lines(b);
  return (
    <button type="button" className={'bc' + (on ? ' on' : '') + (b.picture ? '' : ' nopic')} style={{ ['--w' as string]: w + 'px', border: 0, padding: 0, textAlign: 'left', ...style }} onClick={onClick} aria-label={label ?? `${b.name}${b.rating ? ', rated ' + b.rating : ''}`}>
      {b.picture ? (
        <img src={b.picture.src} alt="" loading="lazy" draggable={false} />
      ) : (
        <svg className="wf" viewBox="0 0 190 258" fill="none" stroke="rgba(182,168,255,.5)" strokeWidth="1" aria-hidden="true">
          <path d="M62 200V74l34-14 34 14v126M96 60v140M62 92l34-12 34 12M62 112l34-12 34 12M62 132l34-12 34 12M62 152l34-12 34 12M62 172l34-12 34 12M40 200h112" />
        </svg>
      )}
      <span className={'bc-seal r-' + (b.rating ?? 'none')}>{b.rating ?? '—'}</span>
      <span className="bc-t">
        <b className="bc-n">
          {a}
          {z && <br />}
          {z}
        </b>
        <span className="bc-s">{sub ?? [b.tower, b.area].filter(Boolean).join(' · ')}</span>
      </span>
    </button>
  );
}

export function Head({ back = '/studio', trail, children, tabs }: { back?: string; trail: ReactNode; children?: ReactNode; tabs?: ReactNode }) {
  return (
    <div className="sl-head">
      <Link className="rb sm" to={back} aria-label="Back">
        <Ic d={P.back} />
      </Link>
      <span className="sl-trail">{trail}</span>
      {tabs}
      <span className="sp" />
      {children}
    </div>
  );
}
export function Steps({ at, sent }: { at: 1 | 2 | 3; sent?: boolean }) {
  return (
    <ol className="sl-steps">
      {['Set up', 'Edit', sent ? 'Sent' : 'Send'].map((l, i) => (
        <li key={l} className={i + 1 < at || (sent && i === 2) ? 'done' : i + 1 === at ? 'now' : ''}>
          <i>{i + 1 < at || (sent && i === 2) ? <Ic d={P.tick} s={12} /> : i + 1}</i>
          {l}
        </li>
      ))}
    </ol>
  );
}

const SHEETS = ['tokens.css', 'bundle.css', 'st-blk.css', 'st-eng.css', 'st-edit2.css', 'st-tpl.css', 'st-tpl2.css', 'st-buy.css', 'st-ed3.css'];
// The buyer's page, drawn by the same code as the page that is sent.
export function PageView({ piece, view = 0, onView, form = 'link', edit, pick, picked, wide, onFees }: { piece: Piece; view?: number; onView?: (v: number) => void; form?: 'link' | 'pdf'; edit?: (what: 'title' | 'text', to: string) => void; pick?: (block: string) => void; picked?: string | null; wide?: boolean; onFees?: (what: 'down_pct' | 'years', n: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [css, setCss] = useState<string | null>(null);
  const live = useRef({ onView, edit, pick, onFees });
  live.current = { onView, edit, pick, onFees };
  useEffect(() => {
    cssFor(SHEETS, '', ['page.css']).then(setCss, () => setCss(''));
  }, []);
  useEffect(() => {
    const el = host.current;
    if (!el || css == null) return;
    const root = el.shadowRoot ?? el.attachShadow({ mode: 'open' });
    root.innerHTML = '';
    const st = document.createElement('style');
    st.textContent = css;
    const box = document.createElement('div');
    box.innerHTML = pageHtml(piece, view, form);
    root.append(st, box);
    box.querySelectorAll<HTMLElement>('[data-block]').forEach((b) => b.classList.toggle('sel', !!live.current.pick && b.dataset.block === picked));
    if (live.current.edit) box.querySelectorAll<HTMLElement>('[data-edit]').forEach((x) => x.classList.add('can'));
    box.addEventListener('change', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.dataset.feeIn) live.current.onFees?.(t.dataset.feeIn === 'down' ? 'down_pct' : 'years', Number(t.value));
    });
    box.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const v = t.closest<HTMLElement>('[data-view]');
      if (v) return live.current.onView?.(Number(v.dataset.view));
      const w = t.closest<HTMLElement>('[data-edit]');
      if (w && live.current.edit && w.getAttribute('contenteditable') !== 'true') {
        const from = w.textContent ?? '';
        w.setAttribute('contenteditable', 'plaintext-only');
        if (w.contentEditable !== 'plaintext-only') w.setAttribute('contenteditable', 'true');
        w.focus();
        const end = () => {
          w.removeAttribute('contenteditable');
          const to = (w.innerText ?? '').trim();
          if (to && to !== from) live.current.edit?.(w.dataset.edit as 'title' | 'text', to);
          else w.textContent = from;
        };
        w.addEventListener('blur', end, { once: true });
        w.addEventListener('keydown', (k) => {
          if (k.key === 'Escape') {
            w.textContent = from;
            w.blur();
          }
          if (k.key === 'Enter' && w.dataset.edit === 'title') {
            k.preventDefault();
            w.blur();
          }
        });
        return;
      }
      const b = t.closest<HTMLElement>('[data-block]');
      if (b) live.current.pick?.(b.dataset.block as string);
    });
  }, [css, piece, view, form, picked]);
  return <div ref={host} className={'pv' + (wide ? ' wide' : '')} />;
}
// The phone it stands in.
export function Phone({ children, bar }: { children: ReactNode; bar?: ReactNode }) {
  return (
    <div className="phone">
      <div className="phone-in">{children}</div>
      {bar && <div className="phone-bar">{bar}</div>}
    </div>
  );
}
