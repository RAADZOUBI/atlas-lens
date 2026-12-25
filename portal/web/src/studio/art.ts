import qrcode from 'qrcode-generator';
import { bedsWord, date, goodRating, mon, planLine, short, word, type Brand, type Content, type Facts, type Media, type Num, type Scene } from '../../../shared/media';
import { aed, full } from '../../../shared/calc';

// The Studio's drawing. A post, a reel's frame, a brochure's page, a market page: each is drawn here, at any size, from
// the piece alone. What is seen on the screen is the file that is downloaded.

export type G = CanvasRenderingContext2D;
const held = new Map<string, Promise<HTMLImageElement | null>>();
export const image = (src: string): Promise<HTMLImageElement | null> => {
  if (!held.has(src)) held.set(src, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
  return held.get(src) as Promise<HTMLImageElement | null>;
};
let ready: Promise<unknown> | null = null;
const fonts = () => (ready ??= Promise.all(['700 40px Inter', '600 40px Inter', '500 40px Inter', '400 40px Inter', '600 40px "JetBrains Mono"'].map((f) => document.fonts.load(f).catch(() => null))));
export type Pics = Map<string, HTMLImageElement | null>;
export async function gather(m: Media, more: string[] = []): Promise<Pics> {
  await fonts();
  const l = [...new Set([...m.pics.map((p) => p.src), ...(m.scenes ?? []).map((s) => s.pic).filter((x): x is string => !!x), ...(m.brand.logo ? [m.brand.logo] : []), ...more])];
  return new Map(await Promise.all(l.map(async (s): Promise<[string, HTMLImageElement | null]> => [s, await image(s)])));
}
const INK = '#0F172A', MUTE = '#64748B', LINE = '#E2E8F0', CYAN = '#22D3EE';
const F = (px: number, w = 700, mono = false) => `${w} ${Math.round(px)}px ${mono ? '"JetBrains Mono", monospace' : 'Inter, sans-serif'}`;
const space = (g: G, em: string) => { (g as G & { letterSpacing: string }).letterSpacing = em; };
function rr(g: G, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
export function cover(g: G, img: HTMLImageElement | null | undefined, x: number, y: number, w: number, h: number, fx = 0.5, fy = 0.42, zoom = 1) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (img) { const k = Math.max(w / img.width, h / img.height) * zoom, iw = img.width * k, ih = img.height * k; g.drawImage(img, x + (w - iw) * fx, y + (h - ih) * fy, iw, ih); }
  else { const q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, '#1e2a44'); q.addColorStop(1, '#0a0f1c'); g.fillStyle = q; g.fillRect(x, y, w, h); }
  g.restore();
}
function shade(g: G, x: number, y: number, w: number, h: number, from = 0, to = 0.92) { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(6,9,18,${from})`); q.addColorStop(0.55, `rgba(6,9,18,${from + (to - from) * 0.62})`); q.addColorStop(1, `rgba(6,9,18,${to})`); g.fillStyle = q; g.fillRect(x, y, w, h); }
export function lines(g: G, t: string, w: number): string[] {
  const out: string[] = [];
  for (const par of t.split('\n')) { let l = ''; for (const x of par.split(' ')) { const n = l ? l + ' ' + x : x; if (l && g.measureText(n).width > w) { out.push(l); l = x; } else l = n; } out.push(l); }
  return out;
}
// Words set as large as they fit: at most so many lines, never wider than the room.
function setText(g: G, t: string, x: number, y: number, w: number, o: { px: number; max?: number; min?: number; weight?: number; lh?: number; col?: string; from?: 'top' | 'bottom'; align?: CanvasTextAlign; ls?: string }): number {
  let px = o.px, l: string[] = [];
  space(g, o.ls ?? '-0.03em');
  for (; ; px *= 0.94) { g.font = F(px, o.weight ?? 700); l = lines(g, t, w); if ((l.length <= (o.max ?? 3) && l.every((q) => g.measureText(q).width <= w + 1)) || px < (o.min ?? 14)) break; }
  const lh = px * (o.lh ?? 1.08), h = l.length * lh, top = o.from === 'bottom' ? y - h : y;
  g.fillStyle = o.col ?? '#fff'; g.textAlign = o.align ?? 'left'; g.textBaseline = 'alphabetic';
  l.forEach((q, i) => g.fillText(q, x, top + lh * i + px * 0.88));
  g.textAlign = 'left'; space(g, '0em');
  return h;
}
const t1 = (g: G, t: string, x: number, y: number, px: number, col: string, w = 500, align: CanvasTextAlign = 'left', max?: number) => { g.font = F(px, w); g.fillStyle = col; g.textAlign = align; g.textBaseline = 'alphabetic'; if (max) { let q = t; while (g.measureText(q).width > max && q.length > 4) q = q.slice(0, -2).trimEnd() + '…'; g.fillText(q, x, y); } else g.fillText(t, x, y); g.textAlign = 'left'; };
export function mark(g: G, k: Brand, pics: Pics, x: number, y: number, s: number, dark: boolean) {
  const logo = k.logo ? pics.get(k.logo) : null;
  if (logo) { const r = Math.min((s * 4.6) / logo.width, s / logo.height); g.drawImage(logo, x, y + (s - logo.height * r) / 2, logo.width * r, logo.height * r); return; }
  rr(g, x, y, s, s, s * 0.26); g.fillStyle = dark ? k.on_dark : k.colour; g.fill();
  g.font = F(s * 0.42, 700); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k.mark.slice(0, 2), x + s / 2, y + s / 2 + s * 0.02); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  t1(g, k.name, x + s * 1.28, y + s * 0.65, s * 0.42, dark ? '#fff' : INK, 600);
}
function chip(g: G, t: string, right: number, y: number, u: number, solid = false) {
  g.font = F(25 * u, 700); const a = g.measureText(t).width; g.font = F(22 * u, 500); const b = g.measureText('Atlas Outlook').width, w = a + b + 54 * u, h = 52 * u, x = right - w;
  rr(g, x, y, w, h, 12 * u); g.fillStyle = solid ? '#0b1220' : 'rgba(6,10,20,.62)'; g.fill(); g.lineWidth = 1.5 * u; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke();
  t1(g, t, x + 18 * u, y + 35 * u, 25 * u, CYAN, 700); t1(g, 'Atlas Outlook', x + 34 * u + a, y + 34.5 * u, 22 * u, '#fff', 500);
}
const tagOf = (g: G, t: string, x: number, y: number, u: number) => { g.font = F(19 * u, 500); const w = g.measureText(t).width + 22 * u; rr(g, x, y, w, 32 * u, 9 * u); g.fillStyle = 'rgba(6,10,20,.6)'; g.fill(); t1(g, t, x + 11 * u, y + 22 * u, 19 * u, '#fff', 500); };
function factRow(g: G, f: [string, string][], x: number, y: number, w: number, u: number, col: string, dim: string) {
  const n = f.length || 1, cw = w / n; let px = 38 * u;
  g.font = F(px, 600, true); while (f.some((a) => g.measureText(a[0]).width > cw - 14 * u) && px > 14 * u) { px *= 0.95; g.font = F(px, 600, true); }
  f.forEach(([v, c], i) => { g.font = F(px, 600, true); g.fillStyle = col; g.fillText(v, x + cw * i, y); t1(g, c, x + cw * i, y + 32 * u, 21 * u, dim, 500, 'left', cw - 10 * u); });
}
const foot = (g: G, t: string, x: number, y: number, u: number, col: string, w: number) => t1(g, t, x, y, 18 * u, col, 500, 'left', w);

// --- the posts ----------------------------------------------------------------------------------------

type Look = { id: string; name: string; group: 'Picture' | 'Number' | 'Two'; pics: number; can: (c: Content, m: Media) => boolean; draw: (g: G, w: number, h: number, m: Media, c: Content, p: Pics) => void };
const at = (m: Media, i: number) => m.pics[i % Math.max(1, m.pics.length)];
const put = (g: G, m: Media, p: Pics, i: number, x: number, y: number, w: number, h: number, zoom = 1) => { const q = at(m, i); cover(g, q ? p.get(q.src) : null, x, y, w, h, q?.fx ?? 0.5, q?.fy ?? 0.42, zoom); };
const lower = (g: G, w: number, h: number, u: number, m: Media, c: Content, pad: number) => { // the lines at the foot of a picture; gives back where they start
  const y = h - pad; foot(g, c.foot, pad, y, u, 'rgba(255,255,255,.62)', w - pad * 2);
  let top = y - 52 * u;
  if (m.show.facts && c.facts.length) { factRow(g, c.facts, pad, top - 32 * u, w - pad * 2, u, '#fff', 'rgba(255,255,255,.72)'); top -= 32 * u + 62 * u; }
  t1(g, c.name, pad, top, 29 * u, '#fff', 600, 'left', w - pad * 2);
  return top - 44 * u;
};
const pad0 = (w: number, h: number) => (h / w > 1.6 ? 72 : 54) * (w / 1080);
const topbar = (g: G, w: number, h: number, u: number, m: Media, c: Content, p: Pics, dark = true) => { const pad = pad0(w, h), y = h / w > 1.6 ? 130 * u : pad; mark(g, m.brand, p, pad, y, 58 * u, dark); if (m.show.rating && c.rating && m.look !== 'giant') chip(g, c.rating, w - pad, y + 3 * u, u, !dark); return y; };
export const LOOKS: Look[] = [
  { id: 'picture', name: 'The picture leads', group: 'Picture', pics: 1, can: () => true, draw: (g, w, h, m, c, p) => {
    const u = w / 1080, pad = pad0(w, h); put(g, m, p, 0, 0, 0, w, h); shade(g, 0, h * 0.36, w, h * 0.64); shade(g, 0, 0, w, h * 0.2, 0.4, 0);
    topbar(g, w, h, u, m, c, p); const y = lower(g, w, h, u, m, c, pad); const hh = setText(g, m.head || c.head, pad, y, w - pad * 2, { px: 116 * u, from: 'bottom', max: h / w > 1.6 ? 4 : 3 }); if (at(m, 0)) tagOf(g, at(m, 0).label, pad, y - hh - 52 * u, u);
  } },
  { id: 'number', name: 'The number leads', group: 'Number', pics: 1, can: (c) => !!c.number, draw: (g, w, h, m, c, p) => {
    const u = w / 1080, pad = pad0(w, h), cut = h * (h / w > 1.6 ? 0.44 : 0.47); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const y = topbar(g, w, h, u, m, { ...c, rating: null }, p, false) + 100 * u; const n = c.number!;
    t1(g, n.top, pad, y + 30 * u, 27 * u, MUTE, 500); setText(g, n.big, pad - 6 * u, y + 40 * u, w - pad * 2, { px: Math.min(280 * u, (cut - y - 120 * u) / 0.98), max: 1, col: INK, lh: 1, ls: '-0.05em' }); t1(g, n.sub, pad, cut - 40 * u, 36 * u, m.brand.colour, 600, 'left', w - pad * 2);
    put(g, m, p, 0, 0, cut, w, h - cut); shade(g, 0, cut + (h - cut) * 0.3, w, (h - cut) * 0.7); if (m.show.rating && c.rating) chip(g, c.rating, w - pad, cut + 26 * u, u); if (at(m, 0)) tagOf(g, at(m, 0).label, pad, cut + 26 * u, u); lower(g, w, h, u, m, c, pad);
  } },
  { id: 'two', name: 'Two pictures', group: 'Two', pics: 2, can: (_c, m) => m.pics.length > 1, draw: (g, w, h, m, c, p) => {
    const u = w / 1080, pad = pad0(w, h), tall = h / w > 1.6, base = h - (m.show.facts ? 230 : 150) * u, gap = 6 * u; g.fillStyle = '#080c16'; g.fillRect(0, 0, w, h);
    const box: [number, number, number, number][] = tall ? [[0, 0, w, base / 2 - gap / 2], [0, base / 2 + gap / 2, w, base / 2 - gap / 2]] : [[0, 0, w / 2 - gap / 2, base], [w / 2 + gap / 2, 0, w / 2 - gap / 2, base]];
    box.forEach(([x, y, bw, bh], i) => { put(g, m, p, i, x, y, bw, bh); shade(g, x, y + bh * 0.5, bw, bh * 0.5, 0, 0.82); const hh = setText(g, [m.a || 'Outside.', m.b || 'Inside.'][i], x + pad * 0.7, y + bh - pad * 0.6, bw - pad * 1.2, { px: (tall ? 112 : 92) * u, from: 'bottom', max: 2 }); if (at(m, i)) tagOf(g, at(m, i).label, x + pad * 0.7, y + bh - pad * 0.6 - hh - 46 * u, u); });
    shade(g, 0, 0, w, h * 0.17, 0.45, 0); topbar(g, w, h, u, m, c, p); lower(g, w, h, u, m, c, pad * (tall ? 0.8 : 0.72));
  } },
  { id: 'colour', name: 'The colour leads', group: 'Number', pics: 1, can: (c) => !!c.rows?.length, draw: (g, w, h, m, c, p) => {
    const u = w / 1080, pad = pad0(w, h); g.fillStyle = m.brand.colour; g.fillRect(0, 0, w, h); const ph = h * 0.23; put(g, m, p, 0, 0, h - ph, w, ph); shade(g, 0, h - ph, w, ph, 0.05, 0.75);
    const y0 = topbar(g, w, h, u, m, { ...c, rating: null }, { get: (k: string) => p.get(k) } as Pics) + 92 * u, rows = c.rows!.slice(0, 3), room = h - ph - y0 - 34 * u, rh = room / rows.length;
    rows.forEach(([v, t], i) => { const y = y0 + rh * i; setText(g, v, pad - 4 * u, y + 6 * u, w - pad * 2, { px: rh * (i ? 0.62 : 0.68), max: 1, lh: 1, ls: '-0.05em' }); t1(g, t, pad, y + rh * 0.9, 30 * u, 'rgba(255,255,255,.86)', 500, 'left', w - pad * 2); if (i) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(pad, y, w - pad * 2, 1.5 * u); } });
    t1(g, c.name, pad, h - 68 * u, 29 * u, '#fff', 600, 'left', w - pad * 2); foot(g, c.foot, pad, h - 32 * u, u, 'rgba(255,255,255,.75)', w - pad * 2);
  } },
  { id: 'giant', name: 'The rating leads', group: 'Number', pics: 1, can: (c, m) => !!c.giant && m.show.rating, draw: (g, w, h, m, c, p) => {
    const u = w / 1080, pad = pad0(w, h); put(g, m, p, 0, 0, 0, w, h); g.fillStyle = 'rgba(6,14,34,.55)'; g.fillRect(0, 0, w, h); shade(g, 0, h * 0.4, w, h * 0.6);
    const y = topbar(g, w, h, u, m, c, p) + 110 * u; const hh = setText(g, c.giant!.t, pad - 14 * u, y, w - pad * 1.4, { px: 560 * u, max: 1, col: CYAN, lh: 0.86, ls: '-0.07em' }); t1(g, c.giant!.sub, pad, y + hh + 74 * u, 46 * u, '#fff', 700); lower(g, w, h, u, m, c, pad); if (at(m, 0)) tagOf(g, at(m, 0).label, pad, y + hh + 104 * u, u);
  } },
  { id: 'words', name: 'The words lead', group: 'Picture', pics: 1, can: () => true, draw: (g, w, h, m, c, p) => {
    const u = w / 1080, pad = pad0(w, h); put(g, m, p, 1, 0, 0, w, h); g.fillStyle = 'rgba(6,9,18,.34)'; g.fillRect(0, 0, w, h); shade(g, 0, h * 0.5, w, h * 0.5); const y = topbar(g, w, h, u, m, c, p) + 110 * u; setText(g, c.alt, pad, y, w - pad * 2, { px: 150 * u, max: 4, lh: 1.02 }); lower(g, w, h, u, m, c, pad); if (at(m, 1)) tagOf(g, at(m, 1).label, w - pad - 210 * u, h - pad - (m.show.facts ? 250 : 130) * u, u);
  } },
  { id: 'card', name: 'The facts lead', group: 'Two', pics: 1, can: (c) => c.facts.length > 1 || !!c.rows, draw: (g, w, h, m, c, p) => {
    const u = w / 1080, pad = pad0(w, h); g.fillStyle = '#ECFDF5'; g.fillRect(0, 0, w, h); const cut = h * 0.5; put(g, m, p, 2, 0, h - cut, w, cut);
    const y = topbar(g, w, h, u, m, { ...c, rating: null }, p, false) + 92 * u; const hh = setText(g, m.head || c.head, pad, y, w - pad * 2, { px: 84 * u, max: 2, col: INK }); const f = c.facts.length ? c.facts : (c.rows ?? []); const fy = y + hh + 62 * u;
    if (fy + 50 * u < h - cut) factRow(g, f, pad, fy, w - pad * 2, u * 1.08, m.brand.colour, MUTE); shade(g, 0, h - cut * 0.45, w, cut * 0.45); if (at(m, 2)) tagOf(g, at(m, 2).label, pad, h - cut + 24 * u, u); t1(g, c.name, pad, h - 74 * u, 29 * u, '#fff', 600, 'left', w - pad * 2); foot(g, c.foot, pad, h - 36 * u, u, 'rgba(255,255,255,.75)', w - pad * 2); if (m.show.rating && c.rating) chip(g, c.rating, w - pad, h - cut + 24 * u, u);
  } },
  { id: 'around', name: 'The place leads', group: 'Picture', pics: 1, can: (c) => !!c.around, draw: (g, w, h, m, c, p) => {
    const u = w / 1080, pad = pad0(w, h); put(g, m, p, 3, 0, 0, w, h); shade(g, 0, h * 0.34, w, h * 0.66); shade(g, 0, 0, w, h * 0.2, 0.4, 0); topbar(g, w, h, u, m, c, p); const y = lower(g, w, h, u, m, c, pad); t1(g, c.around!.sub, pad, y, 30 * u, 'rgba(255,255,255,.88)', 500, 'left', w - pad * 2); const hh = setText(g, c.around!.head, pad, y - 48 * u, w - pad * 2, { px: 124 * u, from: 'bottom', max: 3 }); if (at(m, 3)) tagOf(g, at(m, 3).label, pad, y - 48 * u - hh - 50 * u, u);
  } },
  { id: 'bars', name: 'The bars lead', group: 'Number', pics: 0, can: (c) => !!c.bars, draw: (g, w, h, m, c, p) => {
    const u = w / 1080, pad = pad0(w, h), b = c.bars!; g.fillStyle = '#0a1020'; g.fillRect(0, 0, w, h); const y = topbar(g, w, h, u, m, { ...c, rating: null }, p) + 100 * u; const hh = setText(g, m.head || c.head, pad, y, w - pad * 2, { px: 104 * u, max: 3 }); const top = y + hh + 90 * u, base = h - 220 * u, max = Math.max(...b.items.map((i) => i[1])), n = b.items.length, bw = (w - pad * 2) / n;
    t1(g, b.title, pad, top - 34 * u, 25 * u, 'rgba(255,255,255,.65)', 500); b.items.forEach(([l, v, t], i) => { const bh = (v / max) * (base - top - 40 * u), last = i === n - 1; rr(g, pad + bw * i + bw * 0.1, base - bh, bw * 0.8, bh, 8 * u); g.fillStyle = last ? m.brand.on_dark : n < 5 ? '#33415c' : '#26324a'; g.fill(); if (n < 5 || last || !i) t1(g, t, pad + bw * i + bw / 2, base - bh - 14 * u, (n < 5 ? 30 : 23) * u, '#fff', 600, 'center'); if (n < 14) t1(g, l, pad + bw * i + bw / 2, base + 34 * u, (n < 5 ? 25 : 20) * u, 'rgba(255,255,255,.6)', 500, 'center', bw); });
    t1(g, c.name, pad, h - 96 * u, 28 * u, '#fff', 600, 'left', w - pad * 2); foot(g, c.foot, pad, h - pad * 0.9, u, 'rgba(255,255,255,.6)', w - pad * 2);
  } },
];
export const looksFor = (c: Content, m: Media) => LOOKS.filter((l) => l.can(c, m));
export const SIZES: Record<string, [number, number, string]> = { feed: [1080, 1350, 'Feed 4:5'], story: [1080, 1920, 'Story 9:16'], square: [1080, 1080, 'Square'] };
export function drawPost(g: G, w: number, h: number, m: Media, c: Content, p: Pics) { (LOOKS.find((l) => l.id === m.look) ?? LOOKS[0]).draw(g, w, h, m, c, p); }

// --- the reel -----------------------------------------------------------------------------------------

export function drawScene(g: G, w: number, h: number, s: Scene, t: number, m: Media, c: Content, p: Pics) {
  const u = w / 1080, pad = 76 * u, e = 1 - Math.pow(1 - Math.min(1, t * 2.6), 3), light = s.type === 'light';
  g.globalAlpha = 1; g.fillStyle = s.type === 'colour' ? m.brand.colour : light ? '#ECFDF5' : '#080c16'; g.fillRect(0, 0, w, h);
  const q = m.pics.find((x) => x.src === s.pic), img = s.pic ? p.get(s.pic) : null;
  if (s.type === 'pic') { const z = s.move === 'in' ? 1.02 + t * 0.13 : s.move === 'pan' ? 1.18 : 1.02; cover(g, img, 0, 0, w, h, s.move === 'pan' ? 0.2 + t * 0.6 : q?.fx ?? 0.5, q?.fy ?? 0.42, z); shade(g, 0, h * 0.42, w, h * 0.58); shade(g, 0, 0, w, h * 0.16, 0.42, 0); }
  else if (img) { const ph = h * 0.36; cover(g, img, 0, h - ph, w, ph, 0.5, 0.4, 1.02 + t * 0.08); shade(g, 0, h - ph * 0.5, w, ph * 0.5, 0, 0.7); }
  mark(g, m.brand, p, pad, 150 * u, 60 * u, !light); if (s.type === 'pic' && m.show.rating && c.rating) chip(g, c.rating, w - pad, 153 * u, u);
  g.save(); g.globalAlpha = e; g.translate(0, (1 - e) * 60 * u);
  if (s.type === 'pic') { const y = h - 300 * u; if (s.sub) t1(g, s.sub, pad, y, 38 * u, 'rgba(255,255,255,.9)', 600, 'left', w - pad * 2); const hh = setText(g, s.word, pad, s.sub ? y - 58 * u : y, w - pad * 2, { px: 168 * u, from: 'bottom', max: 3 }); if (q) tagOf(g, q.label, pad, (s.sub ? y - 58 * u : y) - hh - 56 * u, u * 1.15); }
  else { const y = h * 0.26; const hh = setText(g, s.word, pad, y, w - pad * 2, { px: 330 * u, max: 2, lh: 0.96, col: light ? INK : '#fff', ls: '-0.05em' }); if (s.sub) setText(g, s.sub, pad, y + hh + 34 * u, w - pad * 2, { px: 58 * u, max: 3, col: light ? m.brand.colour : 'rgba(255,255,255,.92)', weight: 600, ls: '-0.02em', lh: 1.2 }); }
  g.restore(); t1(g, c.name, pad, h - 214 * u, 32 * u, light && !img ? INK : '#fff', 600, 'left', w - pad * 2); foot(g, c.foot, pad, h - 168 * u, u * 1.15, light && !img ? MUTE : 'rgba(255,255,255,.72)', w - pad * 2);
}
export const reelLength = (s: Scene[]) => s.reduce((n, x) => n + x.sec, 0);
export function drawReel(g: G, w: number, h: number, t: number, m: Media, c: Content, p: Pics): number {
  const l = m.scenes ?? []; let k = 0, i = 0; for (; i < l.length - 1 && t >= k + l[i].sec; i++) k += l[i].sec; if (!l[i]) return 0;
  drawScene(g, w, h, l[i], Math.min(1, (t - k) / l[i].sec), m, c, p);
  const all = reelLength(l), pad = 40 * (w / 1080), bw = (w - pad * 2) / l.length; let s = 0; l.forEach((x, j) => { const f = Math.max(0, Math.min(1, (t - s) / x.sec)); g.fillStyle = 'rgba(255,255,255,.32)'; g.fillRect(pad + bw * j + 3, 84 * (w / 1080), bw - 6, 5 * (w / 1080)); g.fillStyle = '#fff'; g.fillRect(pad + bw * j + 3, 84 * (w / 1080), (bw - 6) * f, 5 * (w / 1080)); s += x.sec; }); void all;
  return i;
}

// --- the brochure ---------------------------------------------------------------------------------------

export const PAGES: { id: string; name: string; can: (m: Media, x: Extra) => boolean }[] = [
  { id: 'cover', name: 'Cover', can: () => true }, { id: 'home', name: 'The home', can: () => true }, { id: 'rooms', name: 'The rooms', can: (m) => m.pics.length > 2 }, { id: 'around', name: 'Around it', can: (m) => !!(m.facts?.life.places || m.facts?.life.beach_km) },
  { id: 'pay', name: 'How you pay', can: (m) => !!m.facts?.price }, { id: 'rating', name: 'The rating', can: (m) => !!goodRating(m.facts?.rating ?? null) }, { id: 'photos', name: 'More photos', can: (m) => m.pics.length > 5 }, { id: 'us', name: 'About us', can: () => true },
];
export type MapData = { spot: [number, number] | null; near: { key: string; name: string; at: [number, number] }[]; outline: [number, number][][] };
export type Extra = { plan: string | null; map: MapData | null; link: string | null; photo: string | null };
export const BRO = [{ id: 'picture', name: 'Picture' }, { id: 'quiet', name: 'Quiet' }, { id: 'numbers', name: 'Numbers' }];
export function qr(g: G, t: string, x: number, y: number, s: number, col = INK) { const q = qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(), k = s / n; g.fillStyle = col; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(x + c * k, y + r * k, k + 0.4, k + 0.4); }
export function drawPage(g: G, w: number, h: number, id: string, no: [number, number], m: Media, p: Pics, x: Extra) {
  const u = w / 1240, pad = 92 * u, f = m.facts as Facts, k = m.brand, look = m.look;
  const paper = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); };
  const base = (dark = false) => { t1(g, `${k.name}`, pad, h - 58 * u, 21 * u, dark ? 'rgba(255,255,255,.75)' : MUTE, 500); t1(g, `${no[0]} / ${no[1]}`, w - pad, h - 58 * u, 21 * u, dark ? 'rgba(255,255,255,.75)' : MUTE, 500, 'right'); };
  const row = (a: string, b: string, y: number, bold = false) => { g.fillStyle = LINE; g.fillRect(pad, y - 48 * u, w - pad * 2, 1.5 * u); t1(g, a, pad, y, 29 * u, bold ? k.colour : MUTE, bold ? 700 : 500); t1(g, b, w - pad, y, 29 * u, bold ? k.colour : INK, 700, 'right'); };
  const label = (i: number, xx: number, y: number) => { if (at(m, i)) tagOf(g, at(m, i).label, xx, y, u * 1.05); };
  const r = goodRating(f.rating), c = { head: m.head } as Content; void c;
  if (id === 'cover') {
    if (look === 'quiet') { paper(); mark(g, k, p, pad, pad, 62 * u, false); const ph = h * 0.52; put(g, m, p, 0, pad, pad + 130 * u, w - pad * 2, ph); label(0, pad + 20 * u, pad + 150 * u); const hh = setText(g, m.head, pad, pad + 130 * u + ph + 64 * u, w - pad * 2, { px: 92 * u, col: INK, max: 3 }); t1(g, `${f.name} · ${f.area}`, pad, pad + 130 * u + ph + 64 * u + hh + 54 * u, 33 * u, k.colour, 600, 'left', w - pad * 2); if (r && m.show.rating) chip(g, r, w - pad, pad + 6 * u, u, true); base(); }
    else if (look === 'numbers') { g.fillStyle = k.colour; g.fillRect(0, 0, w, h); mark(g, k, p, pad, pad, 62 * u, true); const ph = h * 0.27; put(g, m, p, 0, 0, h - ph, w, ph); shade(g, 0, h - ph, w, ph, 0, 0.7); const l: [string, string][] = [[/stud/i.test(f.beds) ? 'Studio' : f.beds.replace(/ .*/, ''), /stud|off/i.test(f.beds) ? 'home' : 'bedrooms'], ...(f.size ? ([[full(f.size), 'square feet']] as [string, string][]) : []), ...(f.price ? ([[short(f.price), 'asking price, AED']] as [string, string][]) : [])]; const y0 = pad + 140 * u, rh = (h - ph - y0 - 30 * u) / l.length; l.forEach(([v, t], i) => { setText(g, v, pad - 6 * u, y0 + rh * i, w - pad * 2, { px: rh * 0.68, max: 1, lh: 1, ls: '-0.05em' }); t1(g, t, pad, y0 + rh * i + rh * 0.88, 35 * u, 'rgba(255,255,255,.86)', 500); }); t1(g, `${f.name} · ${f.area}`, pad, h - 112 * u, 34 * u, '#fff', 600, 'left', w - pad * 2); base(true); }
    else { put(g, m, p, 0, 0, 0, w, h); shade(g, 0, h * 0.4, w, h * 0.6); shade(g, 0, 0, w, h * 0.16, 0.4, 0); mark(g, k, p, pad, pad, 62 * u, true); if (r && m.show.rating) chip(g, r, w - pad, pad + 5 * u, u * 1.08); t1(g, `${f.name} · ${f.area}`, pad, h - 140 * u, 36 * u, '#fff', 600, 'left', w - pad * 2); const hh = setText(g, m.head, pad, h - 200 * u, w - pad * 2, { px: 148 * u, from: 'bottom' }); label(0, pad, h - 200 * u - hh - 58 * u); base(true); }
    return;
  }
  if (id === 'home') {
    paper(); const plan = x.plan ? p.get(x.plan) : null, ph = h * 0.4; if (plan) { const q = Math.min((w - pad * 2) / plan.width, (ph + 40 * u) / plan.height); g.drawImage(plan, (w - plan.width * q) / 2, pad, plan.width * q, plan.height * q); tagOf(g, 'Floor plan, as the developer drew it', pad, pad, u); } else { put(g, m, p, 1, 0, 0, w, ph); label(1, pad, ph - 60 * u); }
    let y = (plan ? pad + ph + 110 * u : ph + 90 * u); y += setText(g, f.size ? `${full(f.size)} ft²,\n${bedsWord(f.beds).toLowerCase()}.` : bedsWord(f.beds) + '.', pad, y, w - pad * 2, { px: 92 * u, col: INK, max: 2 }) + 88 * u;
    const l: [string, string][] = [['Home', f.beds], ...(f.size ? ([['Size', full(f.size) + ' ft²']] as [string, string][]) : []), [f.ready ? 'Ready' : 'Handover', f.ready ? (f.since ? 'since ' + mon(f.since, true) : 'now') : f.handover ? mon(f.handover, true) : '—'], ...(f.answers.floor ? ([['Floor', f.answers.floor]] as [string, string][]) : []), ...(f.answers.view ? ([['View', f.answers.view]] as [string, string][]) : []), ...(f.answers.parking ? ([['Parking', f.answers.parking]] as [string, string][]) : []), ...(f.price ? ([['Asking price', 'AED ' + full(f.price)]] as [string, string][]) : [])];
    l.slice(0, 7).forEach((q, i) => { if (y + 70 * u * i < h - 130 * u) row(q[0], q[1], y + 70 * u * i, q[0] === 'Asking price'); }); base(); return;
  }
  if (id === 'rooms' || id === 'photos') {
    paper(); const s = id === 'rooms' ? 1 : 4, gp = 10 * u, a = h * 0.5; put(g, m, p, s, 0, 0, w, a - gp / 2); put(g, m, p, s + 1, 0, a + gp / 2, w / 2 - gp / 2, h - a); put(g, m, p, s + 2, w / 2 + gp / 2, a + gp / 2, w / 2, h - a); shade(g, 0, a * 0.45, w, a * 0.55, 0, 0.8);
    setText(g, id === 'rooms' ? m.b || 'Come in.' : 'A longer look.', pad, a - 50 * u, w - pad * 2, { px: 120 * u, from: 'bottom', max: 2 }); label(s, pad, 40 * u); label(s + 1, 30 * u, a + 34 * u); label(s + 2, w / 2 + 34 * u, a + 34 * u); shade(g, 0, h * 0.9, w, h * 0.1, 0, 0.6); base(true); return;
  }
  if (id === 'around') {
    paper(); const mh = h * 0.42; if (x.map?.spot) drawMap(g, 0, 0, w, mh, x.map, 'foot', f, k); else { put(g, m, p, 3, 0, 0, w, mh); label(3, pad, 40 * u); }
    let y = mh + 78 * u; const L = f.life; y += setText(g, L.places ? `${word(L.places).replace(/^./, (q) => q.toUpperCase())} places on foot${L.beach_km ? `,\na beach at ${L.beach_km.toFixed(1)} km.` : '.'}` : `The beach, ${L.beach_km?.toFixed(1)} km away.`, pad, y, w - pad * 2, { px: 76 * u, col: INK, max: 3 }) + 60 * u;
    const q: [string, string][] = [[L.places, 'shops, cafés, services\n10 minutes on foot'], [L.schools, 'schools and clinics\nwithin 2 km'], [L.brands, 'chain brands\nwithin 1.5 km'], [L.beach_km ? L.beach_km.toFixed(1) + ' km' : null, 'to the beach\nin a straight line']].filter((z) => z[0] !== null).map((z) => [String(z[0]), String(z[1])]); const cw = (w - pad * 2 - 24 * u) / 2, ch = 190 * u;
    q.forEach(([v, t], i) => { const cx = pad + (i % 2) * (cw + 24 * u), cy = y + Math.floor(i / 2) * (ch + 24 * u); rr(g, cx, cy, cw, ch, 22 * u); g.fillStyle = '#F1F5F9'; g.fill(); t1(g, v, cx + 28 * u, cy + 70 * u, 56 * u, k.colour, 700); t.split('\n').forEach((z, j) => t1(g, z, cx + 28 * u, cy + 116 * u + j * 34 * u, 26 * u, MUTE, 500)); });
    t1(g, `Counts: Atlas Engine, data to ${date(f.data_as_of)}. Map: © OpenStreetMap contributors.`, pad, h - 110 * u, 20 * u, MUTE, 500); base(); return;
  }
  if (id === 'pay') {
    paper(); let y = pad + 40 * u; const price = f.price ?? 0, plan = f.plan && !f.ready ? f.plan : null; y += setText(g, plan ? planLine(plan)! : 'What it costs.', pad, y, w - pad * 2, { px: plan ? 160 * u : 110 * u, col: INK, max: 1 }) + 34 * u; t1(g, plan ? `How you pay${f.demo ? ' · demo plan' : ''}` : 'At the asking price, with every fee', pad, y + 14 * u, 34 * u, k.colour, 600); y += 62 * u;
    if (plan) { const sum = plan.stages.reduce((n, s) => n + s[1], 0); let xx = pad; plan.stages.forEach((s, i) => { const bw = ((w - pad * 2) * s[1]) / sum; rr(g, xx, y, bw - 6 * u, 26 * u, 6 * u); g.fillStyle = [k.colour, k.on_dark, INK][i % 3]; g.fill(); xx += bw; }); y += 110 * u; plan.stages.forEach((s) => { row(`${s[0]}, ${s[1]}%`, 'AED ' + full((price * s[1]) / 100), y); y += 74 * u; }); } else y += 50 * u;
    if (!plan) { row('The home', 'AED ' + full(price), y); y += 74 * u; } row('DLD fee, 4%', 'AED ' + full(price * 0.04), y); y += 74 * u; row('Our fee, 2% and VAT', 'AED ' + full(price * 0.021), y); y += 74 * u; row('All in', 'AED ' + full(price * 1.061), y, true); y += 60 * u; t1(g, f.ready ? 'Trustee office and title deed: about AED 4,800 more. A mortgage has its own fees.' : 'The developer’s own schedule decides the dates.', pad, y, 23 * u, MUTE, 500);
    const s = 210 * u, by = h - 150 * u - s; if (x.link) { qr(g, x.link, pad, by, s); t1(g, 'The live page', pad + s + 34 * u, by + 46 * u, 36 * u, INK, 700); lines((g.font = F(26 * u, 500), g), 'Scan it for more pictures, today’s numbers and a viewing.', w - pad * 2 - s - 40 * u).forEach((q, i) => t1(g, q, pad + s + 34 * u, by + 92 * u + i * 36 * u, 26 * u, MUTE, 500)); }
    t1(g, `${f.agent.name}${f.agent.phone ? ' · ' + f.agent.phone : ''}`, x.link ? pad + s + 34 * u : pad, h - 196 * u, 28 * u, INK, 600); t1(g, `Broker no. ${f.agent.broker ?? '—'} · Office no. ${k.office ?? '—'} · Permit ${f.permit ?? '—'}${f.demo ? ' · sample numbers' : ''}`, x.link ? pad + s + 34 * u : pad, h - 156 * u, 21 * u, MUTE, 500); base(); return;
  }
  if (id === 'rating') { put(g, m, p, 0, 0, 0, w, h); g.fillStyle = 'rgba(6,14,34,.7)'; g.fillRect(0, 0, w, h); mark(g, k, p, pad, pad, 62 * u, true); const hh = setText(g, r ?? '', pad - 16 * u, h * 0.26, w - pad * 1.4, { px: 560 * u, max: 1, lh: 0.9, col: CYAN, ls: '-0.07em' }); setText(g, `Rated by Atlas Outlook, on a scale from AAA to C. It compares the building with the others in ${f.area}.`, pad, h * 0.26 + hh + 60 * u, w - pad * 2, { px: 48 * u, max: 5, lh: 1.32, weight: 600, ls: '-0.015em' }); t1(g, `Atlas Engine, data to ${date(f.data_as_of)}. An opinion from past sales, not a forecast.`, pad, h - 120 * u, 24 * u, 'rgba(255,255,255,.75)', 500, 'left', w - pad * 2); base(true); return; }
  // about us
  g.fillStyle = k.colour; g.fillRect(0, 0, w, h); mark(g, k, p, pad, pad, 84 * u, true); const face = x.photo ? p.get(x.photo) : null; const s = 250 * u, y = h * 0.42; if (face) { g.save(); g.beginPath(); g.arc(pad + s / 2, y + s / 2, s / 2, 0, 7); g.clip(); const q = Math.max(s / face.width, s / face.height); g.drawImage(face, pad + (s - face.width * q) / 2, y, face.width * q, face.height * q); g.restore(); }
  t1(g, f.agent.name, pad, y + s + 90 * u, 62 * u, '#fff', 700); t1(g, `Your agent for ${f.short}`, pad, y + s + 140 * u, 32 * u, 'rgba(255,255,255,.85)', 500, 'left', w - pad * 2); [f.agent.phone, k.phone, k.web].filter((q): q is string => !!q).forEach((q, i) => t1(g, q, pad, y + s + 214 * u + i * 50 * u, 34 * u, '#fff', 600)); base(true);
}

// --- the map ----------------------------------------------------------------------------------------------

export type MapKind = 'tower' | 'foot' | 'far' | 'area';
export const MAPS: [MapKind, string][] = [['tower', 'The building'], ['foot', 'On foot'], ['far', 'How far'], ['area', 'The area']];
export function drawMap(g: G, x: number, y: number, w: number, h: number, d: MapData, kind: MapKind, f: { name: string; short: string; area: string; life: Facts['life'] }, k: Pick<Brand, 'colour' | 'on_dark'>, dark = false) {
  const spot = d.spot; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = dark ? '#0b1424' : '#DCEBEF'; g.fillRect(x, y, w, h); if (!spot) { g.restore(); return; }
  const u = Math.min(w, h * 1.3) / 1000, M = 111320, cx = Math.cos((spot[1] * Math.PI) / 180) * M; let mx = 0, my = 0, half = { tower: 260, foot: 1050, far: 2700, area: 1500 }[kind];
  if (kind === 'area' && d.near.length) { const xs = d.near.map((q) => q.at[0]), ys = d.near.map((q) => q.at[1]); mx = (Math.min(...xs) + Math.max(...xs)) / 2 - spot[0]; my = (Math.min(...ys) + Math.max(...ys)) / 2 - spot[1]; half = Math.max(((Math.max(...xs) - Math.min(...xs)) * cx) / 2 / Math.max(1, w / h), ((Math.max(...ys) - Math.min(...ys)) * M) / 2) * 1.18; }
  const s = h / 2 / half, X = (lng: number) => x + w / 2 + (lng - spot[0] - mx) * cx * s, Y = (lat: number) => y + h / 2 - (lat - spot[1] - my) * M * s;
  if (d.outline.length) { g.fillStyle = dark ? '#16233a' : '#F6F3EC'; for (const r of d.outline) { g.beginPath(); r.forEach((q, i) => (i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1])))); g.closePath(); g.fill(); g.strokeStyle = dark ? '#2a3c5c' : '#D8D2C4'; g.lineWidth = 2 * u; g.stroke(); } } else { g.fillStyle = dark ? '#16233a' : '#F6F3EC'; g.fillRect(x, y, w, h); }
  const ring = (m: number, t: string, fill = false) => { g.beginPath(); g.arc(X(spot[0]), Y(spot[1]), m * s, 0, 7); if (fill) { g.fillStyle = k.colour + '22'; g.fill(); } g.setLineDash([9 * u, 8 * u]); g.strokeStyle = dark ? k.on_dark : k.colour; g.lineWidth = 3 * u; g.stroke(); g.setLineDash([]); g.font = F(23 * u, 600); const tw = g.measureText(t).width + 24 * u, ty = Y(spot[1]) - m * s; rr(g, X(spot[0]) - tw / 2, ty - 19 * u, tw, 38 * u, 19 * u); g.fillStyle = dark ? '#0b1424' : '#fff'; g.fill(); t1(g, t, X(spot[0]), ty + 8 * u, 23 * u, dark ? '#fff' : INK, 600, 'center'); };
  if (kind === 'foot') ring(800, '10 minutes on foot', true); if (kind === 'far') { ring(1500, '1.5 km'); if (half > 2000) ring(2500, '2.5 km'); }
  const b = kind === 'tower' ? 26 : kind === 'foot' ? 13 : 8; g.fillStyle = dark ? '#4a5d80' : '#B9B2A2'; for (const q of d.near) { const px = X(q.at[0]), py = Y(q.at[1]); if (px < x - 40 || px > x + w + 40 || py < y - 40 || py > y + h + 40) continue; rr(g, px - (b * u) / 2, py - (b * u) / 2, b * u, b * u, 4 * u); g.fill(); if (kind === 'tower' && Math.hypot(px - X(spot[0]), py - Y(spot[1])) > 60 * u) t1(g, q.name, px, py + 42 * u, 20 * u, dark ? '#9fb0cd' : MUTE, 500, 'center', 230 * u); }
  g.beginPath(); g.arc(X(spot[0]), Y(spot[1]), 30 * u, 0, 7); g.fillStyle = k.colour + '33'; g.fill(); g.beginPath(); g.arc(X(spot[0]), Y(spot[1]), 15 * u, 0, 7); g.fillStyle = dark ? k.on_dark : k.colour; g.fill(); g.lineWidth = 4 * u; g.strokeStyle = '#fff'; g.stroke();
  const cap = kind === 'foot' && f.life.places ? `${f.life.places} places on foot` : kind === 'area' ? f.area : f.short; g.font = F(34 * u, 700); const cw = g.measureText(cap).width + 40 * u; rr(g, X(spot[0]) - cw / 2, Y(spot[1]) + 34 * u, cw, 56 * u, 14 * u); g.fillStyle = dark ? 'rgba(11,20,36,.92)' : 'rgba(255,255,255,.94)'; g.fill(); t1(g, cap, X(spot[0]), Y(spot[1]) + 74 * u, 34 * u, dark ? '#fff' : INK, 700, 'center');
  t1(g, '© OpenStreetMap contributors', x + w - 16 * u, y + h - 16 * u, 17 * u, dark ? '#7286ab' : MUTE, 500, 'right'); g.restore();
}

// --- the market brief, one page -----------------------------------------------------------------------------

export function drawBrief(g: G, w: number, h: number, m: Media, p: Pics, agent: { name: string; first: string; photo: string | null } | null, link: string | null) {
  const u = w / 1240, pad = 92 * u, k = m.brand, b = m.brief!, lead = b.numbers.find((n) => n.id === b.lead) ?? b.numbers[0]; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); mark(g, k, p, pad, pad * 0.8, 60 * u, false); t1(g, `Market brief · ${mon(b.month + '-01', true)}`, w - pad, pad * 0.8 + 40 * u, 25 * u, MUTE, 500, 'right');
  let y = pad * 0.8 + 130 * u; const parts = m.head.split(/(?<=\.)\s+/), last = parts.length > 1 ? parts.pop()! : null; y += setText(g, parts.join(' '), pad, y, w - pad * 2, { px: 104 * u, col: INK, max: 3 }); if (last) y += setText(g, last, pad, y, w - pad * 2, { px: 104 * u, col: k.colour, max: 2 }); y += 34 * u;
  g.font = F(30 * u, 500); lines(g, lead.line, w - pad * 2).forEach((l) => { t1(g, l, pad, y + 26 * u, 30 * u, '#334155', 500); y += 44 * u; }); y += 26 * u;
  const bh = 410 * u; rr(g, pad, y, w - pad * 2, bh, 22 * u); g.fillStyle = '#F1F5F9'; g.fill(); const areas = lead.id === 'areas'; t1(g, areas ? 'Flats sold, three months against a year before' : `Flat sales in Dubai, by month`, pad + 28 * u, y + 46 * u, 24 * u, INK, 600);
  if (areas) { const a = [...b.areas].sort((q, z) => z.pct - q.pct), mx = Math.max(...a.map((q) => Math.abs(q.pct)), 1), rh = (bh - 100 * u) / a.length; a.forEach((q, i) => { const yy = y + 76 * u + rh * i; t1(g, q.name, pad + 28 * u, yy + rh / 2 + 8 * u, 26 * u, INK, 600, 'left', 230 * u); rr(g, pad + 280 * u, yy + rh / 2 - 17 * u, ((w - pad * 2 - 560 * u) * Math.abs(q.pct)) / mx, 34 * u, 7 * u); g.fillStyle = i ? '#94A3B8' : k.colour; g.fill(); t1(g, `${q.pct > 0 ? '+' : '−'}${Math.abs(q.pct).toFixed(0)}%`, w - pad - 150 * u, yy + rh / 2 + 9 * u, 27 * u, INK, 700, 'right'); t1(g, full(q.sales), w - pad - 28 * u, yy + rh / 2 + 8 * u, 23 * u, MUTE, 500, 'right'); }); }
  else { const ms = b.months, mx = Math.max(...ms.map((q) => q.sales)), bw = (w - pad * 2 - 56 * u) / ms.length, b0 = y + bh - 62 * u; ms.forEach((q, i) => { const hh = (q.sales / mx) * (bh - 170 * u), l = i === ms.length - 1; rr(g, pad + 28 * u + bw * i + bw * 0.1, b0 - hh, bw * 0.8, hh, 6 * u); g.fillStyle = l ? k.colour : i ? '#CBD5E1' : '#64748B'; g.fill(); if (l || !i) t1(g, full(q.sales), pad + 28 * u + bw * i + bw / 2, b0 - hh - 12 * u, 23 * u, INK, 700, 'center'); t1(g, mon(q.month + '-01').slice(0, 1), pad + 28 * u + bw * i + bw / 2, b0 + 30 * u, 19 * u, MUTE, 500, 'center'); }); }
  y += bh + 46 * u; const bl = b.blocks.map((i) => b.numbers.find((n) => n.id === i)).filter((n): n is Num => !!n && n.id !== lead.id).slice(0, 3), cw = (w - pad * 2) / Math.max(1, bl.length);
  bl.forEach((n, i) => { const xx = pad + cw * i; t1(g, n.name, xx, y + 20 * u, 23 * u, INK, 600); setText(g, n.value, xx, y + 36 * u, cw - 26 * u, { px: 46 * u, max: 1, col: n.tone === 'up' ? k.colour : INK }); g.font = F(22 * u, 500); lines(g, n.line, cw - 34 * u).slice(0, 5).forEach((l, j) => t1(g, l, xx, y + 126 * u + j * 31 * u, 22 * u, '#475569', 500)); t1(g, n.source, xx, y + 300 * u, 18 * u, MUTE, 500); });
  const fy = h - 250 * u; g.fillStyle = LINE; g.fillRect(pad, fy, w - pad * 2, 1.5 * u); const face = agent?.photo ? p.get(agent.photo) : null, s = 92 * u; if (face) { g.save(); g.beginPath(); g.arc(pad + s / 2, fy + 34 * u + s / 2, s / 2, 0, 7); g.clip(); const q = Math.max(s / face.width, s / face.height); g.drawImage(face, pad + (s - face.width * q) / 2, fy + 34 * u, face.width * q, face.height * q); g.restore(); }
  const tx = face ? pad + s + 28 * u : pad; g.font = F(27 * u, 500); const nl = lines(g, `“${b.note}”`, w - tx - pad - (link ? 190 * u : 0)).slice(0, 3); nl.forEach((l, i) => t1(g, l, tx, fy + 62 * u + i * 37 * u, 27 * u, INK, 500)); if (agent) t1(g, `${agent.name}, your agent`, tx, fy + 62 * u + nl.length * 37 * u, 22 * u, MUTE, 500); if (link) qr(g, link, w - pad - 130 * u, fy + 30 * u, 130 * u);
  t1(g, `Counts of registered sales, not a forecast. The newest month may still rise a little.${k.office ? ` Office no. ${k.office}.` : ''}`, pad, h - 48 * u, 19 * u, MUTE, 500, 'left', w - pad * 2);
}
export const money = aed;

// --- files ------------------------------------------------------------------------------------------------

export async function shot(w: number, h: number, draw: (g: G) => void, type: 'image/png' | 'image/jpeg' = 'image/png', q = 0.9): Promise<{ blob: Blob; w: number; h: number }> {
  const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; draw(g);
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, type, q)); if (!blob) throw new Error('The picture was not made.'); return { blob, w: c.width, h: c.height };
}
// A beat made here, note by note, so there is no music right to ask for.
export const BEATS: Record<string, [string, number]> = { bright: ['Bright, 120 beats', 120], calm: ['Calm, 84 beats', 84], none: ['No sound', 0] };
export function beat(ctx: BaseAudioContext, out: AudioNode, id: string, sec: number, from = 0) {
  const bpm = BEATS[id]?.[1]; if (!bpm) return; const q = 60 / bpm, scale = id === 'bright' ? [261.6, 329.6, 392, 440, 523.2] : [220, 261.6, 329.6, 392], t0 = ctx.currentTime + 0.05 - from, note = (f: number, t: number, d: number, v: number, type: OscillatorType) => { if (t < ctx.currentTime) return; const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0004, t + d); o.connect(a).connect(out); o.start(t); o.stop(t + d + 0.02); };
  for (let i = 0; i * q < sec; i++) { const t = t0 + i * q; if (t >= ctx.currentTime) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); a.gain.setValueAtTime(id === 'bright' ? 0.5 : 0.28, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(a).connect(out); o.start(t); o.stop(t + 0.2); } const n = scale[(i * 2 + Math.floor(i / 4)) % scale.length]; note(n, t, q * 1.6, 0.11, 'triangle'); note(n * 1.5, t + q / 2, q, 0.06, 'sine'); if (i % 4 === 0) note(scale[(i / 4) % 3] / 2, t, q * 3.6, 0.14, 'sine'); }
}
export async function film(m: Media, c: Content, p: Pics, on: (f: number) => void, stop: { now: boolean }): Promise<{ blob: Blob; ext: string }> {
  const w = 1080, h = 1920, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')!; const sec = reelLength(m.scenes ?? []);
  const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']; const mime = types.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)); if (!mime) throw new Error('This browser can’t make a video. Try Chrome or Safari.');
  drawReel(g, w, h, 0, m, c, p); const st = cv.captureStream(30); let ac: AudioContext | null = null; if (m.beat && m.beat !== 'none') { ac = new AudioContext(); await ac.resume(); const d = ac.createMediaStreamDestination(); beat(ac, d, m.beat, sec); d.stream.getAudioTracks().forEach((t) => st.addTrack(t)); }
  const rec = new MediaRecorder(st, { mimeType: mime, videoBitsPerSecond: 9_000_000 }), parts: Blob[] = []; rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; const end = new Promise<void>((ok) => { rec.onstop = () => ok(); }); rec.start(500);
  const t0 = performance.now(); await new Promise<void>((ok) => { const f = () => { const t = (performance.now() - t0) / 1000; drawReel(g, w, h, Math.min(t, sec - 0.001), m, c, p); on(Math.min(1, t / sec)); if (t >= sec || stop.now) ok(); else requestAnimationFrame(f); }; f(); });
  rec.stop(); await end; void ac?.close(); if (stop.now) throw new Error('Stopped.'); return { blob: new Blob(parts, { type: mime.split(';')[0] }), ext: mime.startsWith('video/mp4') ? 'mp4' : 'webm' };
}
