import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { usePortal } from '../lib/portal';
import { getDeals, getStudio, say, type Deal, type StudioData } from '../lib/store';
import { Wait } from './Frame';
import { wire } from './wire';

// One approved board, alive: its own markup and styles inside a shadow root, so no board can touch
// another; its states and small-screen rules laid over it; and every button and link connected (wire.ts).

type Raw = { html: string; css: string; sheets: string[]; w: number; h: number };
const raws = new Map<string, Promise<Raw>>();
const sheets = new Map<string, Promise<string>>();
export const getBoard = (area: string, name: string): Promise<Raw> => {
  const k = area + '/' + name;
  if (!raws.has(k)) raws.set(k, api<Raw>('/boards/' + k).catch((e) => { raws.delete(k); throw e; }));
  return raws.get(k) as Promise<Raw>;
};
export const getSheet = (url: string): Promise<string> => {
  if (!sheets.has(url))
    sheets.set(
      url,
      fetch(url).then((r) => {
        if (!r.ok) throw new Error('A style sheet did not load.');
        return r.text();
      }).catch((e) => { sheets.delete(url); throw e; }),
    );
  return sheets.get(url) as Promise<string>;
};
export const cssFor = async (list: string[], own = '', skin: string[] = []): Promise<string> => {
  const parts = await Promise.all([...list.map((s) => getSheet('/sheets/' + s)), ...skin.map((s) => getSheet('/skins/' + s))]);
  return [...parts.slice(0, list.length), own, ...parts.slice(list.length)].join('\n');
};

export type Act = { key: string; value: unknown; label: string | null };
export type Ctx = {
  area: 'desk' | 'studio';
  name: string;
  root: ShadowRoot;
  page: HTMLElement;
  go: (to: string) => void;
  say: typeof say;
  ceo: boolean;
  phone: boolean;
  data: StudioData | null;
  deals: Deal[];
  acts: Map<string, unknown>;
  save: (key: string, value: unknown, label?: string) => void;
  open: (dialog: string, arg?: unknown) => void;
  onEnd: (f: () => void) => void;
};

function useNarrow(q: string): boolean {
  const [n, set] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => set(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [q]);
  return n;
}
export const usePhone = () => useNarrow('(max-width: 760px)');

export function Board({ area, name, phone, onDialog, after }: { area: 'desk' | 'studio'; name: string; phone?: string; onDialog?: (d: string, arg?: unknown) => void; after?: (c: Ctx) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const nav = useNavigate();
  const { portal } = usePortal();
  const small = usePhone();
  const use = small && phone ? phone : name;
  const [state, setState] = useState<'load' | 'ready' | { problem: string }>('load');

  useEffect(() => {
    let on = true;
    const ends: (() => void)[] = [];
    setState('load');
    const screen = area === 'desk' ? 'desk/acts' : 'studio/' + use;
    (async () => {
      const [raw, data, acts, deals] = await Promise.all([
        getBoard(area, use),
        getStudio().catch(() => null),
        api<{ acts: Act[] }>('/acts?screen=' + encodeURIComponent(screen)).then((r) => r.acts, () => [] as Act[]),
        area === 'desk' ? getDeals().catch(() => [] as Deal[]) : Promise.resolve([] as Deal[]),
      ]);
      const css = await cssFor(raw.sheets, raw.css, area === 'desk' ? ['atlas.css', 'desk.css'] : ['theme.css', 'studio.css']);
      if (!on || !host.current) return;
      const el = host.current;
      const root = el.shadowRoot ?? el.attachShadow({ mode: 'open' });
      root.innerHTML = '';
      const st = document.createElement('style');
      st.textContent = css;
      const box = document.createElement('div');
      box.innerHTML = raw.html;
      const page = area === 'desk' ? deskPage(box) : studioPage(box, raw);
      if (small && area === 'desk' && use === name && !phone) page.classList.add('narrow');
      root.append(st, page);
      const map = new Map(acts.map((a) => [a.key, a.value]));
      const ctx: Ctx = {
        area,
        name: use,
        root,
        page,
        go: (to) => nav(to),
        say,
        ceo: portal.me.role === 'ceo',
        phone: small,
        data,
        deals,
        acts: map,
        save: (key, value, label) => {
          if (value == null) map.delete(key);
          else map.set(key, value);
          api('/acts', { body: { screen, key, value, label } }).catch((e) => say(e instanceof Error ? e.message : 'It was not saved.'));
        },
        open: (d, arg) => onDialog?.(d, arg),
        onEnd: (f) => ends.push(f),
      };
      wire(ctx);
      after?.(ctx);
      if (area === 'studio') ends.push(fit(el, page, raw));
      setState('ready');
    })().catch((e) => {
      if (on) setState({ problem: e instanceof ApiError ? e.message : 'This page did not load.' });
    });
    return () => {
      on = false;
      ends.forEach((f) => f());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area, use, portal.me.role]);

  return (
    <>
      {state === 'load' && <Wait />}
      {typeof state === 'object' && <Wait title="Not here">{state.problem}</Wait>}
      <div ref={host} data-board={use} className={area === 'studio' ? 'bd-studio' : 'bd-desk'} style={{ visibility: state === 'ready' ? 'visible' : 'hidden', height: state === 'ready' ? undefined : 0, overflow: state === 'ready' ? undefined : 'hidden' }} />
    </>
  );
}

// The Desk board without its own bar and menu: the shared frame draws those.
function deskPage(box: HTMLElement): HTMLElement {
  const out = document.createElement('div');
  out.setAttribute('data-theme', 'real');
  out.className = 'dpage';
  const grid = box.querySelector<HTMLElement>('.sg');
  if (grid) {
    const kids = [...grid.children].slice(1) as HTMLElement[];
    out.style.cssText = kids.length > 1 ? 'display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:24px;align-items:start' : '';
    if (kids.length > 1) out.classList.add('sg');
    out.append(...kids);
    // A strip that floats over the page on the board (import) keeps its place at the foot of it.
    const rest = [...(box.firstElementChild?.children ?? [])].filter((x) => !x.contains(grid) && (x as HTMLElement).style.position !== 'absolute');
    out.append(...rest);
    return out;
  }
  const top = box.firstElementChild as HTMLElement;
  const body = [...top.children].find((c) => c.querySelector('header')) as HTMLElement | undefined;
  if (body) {
    const head = body.querySelector('header') as HTMLElement;
    // On a phone page the bar also holds the way back; the frame's bar does the rest.
    const back = [...head.querySelectorAll('button,a')].find((x) => /^‹|back/i.test((x.textContent || '') + (x.getAttribute('aria-label') || '')));
    head.remove();
    if (back) {
      const b = document.createElement('button');
      b.className = 's-chip';
      b.style.alignSelf = 'flex-start';
      b.textContent = '‹ Back';
      b.setAttribute('data-back', '1');
      body.prepend(b);
    }
    body.style.padding = '4px 0 12px';
    out.append(body);
  } else {
    top.style.width = '100%';
    top.style.height = 'auto';
    top.style.background = 'none';
    out.append(top);
  }
  return out;
}

// A Studio board is one fixed screen. Its bar goes (the frame has it) and the rest is sized to the window.
function studioPage(box: HTMLElement, raw: Raw): HTMLElement {
  const out = document.createElement('div');
  out.setAttribute('data-theme', 'real');
  out.className = 'spage';
  out.style.cssText = `position:absolute;left:0;top:0;width:${raw.w}px;height:${raw.h}px;transform-origin:0 0`;
  const bar = box.querySelector('header.tb');
  if (bar) (bar as HTMLElement).style.visibility = 'hidden';
  out.append(...box.children);
  return out;
}
function fit(host: HTMLElement, page: HTMLElement, raw: Raw): () => void {
  const f = () => {
    const box = host.parentElement;
    if (!box) return;
    const W = box.clientWidth;
    const H = window.innerHeight - 60;
    let k = Math.min(W / raw.w, H / (raw.h - 60));
    const floor = Math.min(0.72, 760 / raw.w);
    k = Math.max(Math.min(k, 1.4), W < 760 ? 0.62 : floor);
    const w = raw.w * k;
    host.style.cssText += `;position:relative;overflow:hidden;width:${Math.ceil(w)}px;height:${Math.ceil((raw.h - 60) * k)}px;margin:0 auto`;
    page.style.transform = `translateY(${-60 * k}px) scale(${k})`;
  };
  f();
  window.addEventListener('resize', f);
  return () => window.removeEventListener('resize', f);
}
