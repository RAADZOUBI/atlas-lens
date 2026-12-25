// Turns the approved boards (boards/desk, boards/studio) into the portal's screens.
// A board is plain HTML with its own css. Nothing in it is redrawn here: this only takes the board's
// body and its styles out of the canvas file, and points its pictures at the portal's own.
//
//   node tools/boards.mjs     (part of "npm run build")
//
// Out:  dist/boards/<area>/<Name>.json   {html, css, sheets, w, h}   given out by the server, to signed-in people
//       web/public/sheets/*.css          the shared style sheets the boards link to
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'dist', 'boards');
const sheets = path.join(root, 'web', 'public', 'sheets');
fs.rmSync(out, { recursive: true, force: true });
fs.rmSync(sheets, { recursive: true, force: true });
fs.mkdirSync(sheets, { recursive: true });

const pics = (s) => s.replace(/\/_blob\/([0-9a-f]{32})/g, '/pic/$1.jpg');
// Inside a shadow root the page's own root is the host.
// The Desk's one main colour is violet (Raed, 25 Dec 2026). The boards name it by token; where a drawing wrote the old
// blue out in numbers, it is turned here. The approved boards themselves are not touched.
const violet = (s, area) => (area === 'desk' ? s.replace(/rgba\(\s*96\s*,\s*165\s*,\s*250\s*,/g, 'rgba(155,123,255,') : s);
// Violet was also a chart colour. On the Desk that second colour is now the Engine's blue (skins/atlas.css), so two
// things never share one. In the score rows Asset stays blue and Alpha violet, as on the Engine page; the payment
// plan's bars, one colour only, take the main one.
const second = (s, name) =>
  name === 'Compare4Desk'
    ? s.replace(/(<i style="background: var\(--lens-)(home|growth)(\)">)/g, (_, a, b, c) => a + (b === 'home' ? 'growth' : 'home') + c)
    : name === 'PlanDesk'
      ? s.replace(/--lens-growth/g, '--lens-home')
      : s;
// Raed, 25 Dec 2026: Layla's home is AED 2.95M in her deal too, its asking price, not 2.75M. These are the boards
// that show that price or a total with it in. Each line must be found as many times as it says, or the build stops.
const LAYLA = {
  DealRoom: [['>Expected</span><br><b style="font-size: 20px">AED 2.75M<', '>Asking</span><br><b style="font-size: 20px">AED 2.95M<', 1], ['AED 55k', 'AED 59k', 1]],
  DealRoomPhone: [['>Expected</span><br><b>AED 2.75M<', '>Asking</span><br><b>AED 2.95M<', 1], ['AED 55k', 'AED 59k', 1]],
  DealsBoard: [['AED 2.75M', 'AED 2.95M', 1], ['AED 3.76M · fee 75k', 'AED 3.96M · fee 79k', 1], ['AED 30.0M', 'AED 30.2M', 1]],
  DealsPhone: [['AED 30.0M', 'AED 30.2M', 1]],
  HQFeed: [['AED 30.0M', 'AED 30.2M', 1], ['AED 3.76M', 'AED 3.96M', 1], ['<i style="width: 36%"></i></div><span style="text-align: right; font-variant-numeric: tabular-nums">AED 3.96M', '<i style="width: 38%"></i></div><span style="text-align: right; font-variant-numeric: tabular-nums">AED 3.96M', 1]],
  HQFeedPhone: [['AED 30.0M', 'AED 30.2M', 1], ['AED 3.76M', 'AED 3.96M', 1], ['<i style="width: 36%"></i></div><span style="text-align: right; font-variant-numeric: tabular-nums">AED 3.96M', '<i style="width: 38%"></i></div><span style="text-align: right; font-variant-numeric: tabular-nums">AED 3.96M', 1]],
  TodayFeed: [['AED 30.0M', 'AED 30.2M', 1]],
  DeveloperProfile: [['AED 11.4M', 'AED 11.6M', 2]],
};
const settled = (s, area, name) =>
  (area === 'desk' ? LAYLA[name] ?? [] : []).reduce((t, [from, to, times]) => {
    const n = t.split(from).length - 1;
    if (n !== times) throw new Error(`${name}: "${from}" is there ${n} times, not ${times}`);
    return t.split(from).join(to);
  }, s);
const scoped = (css) => pics(css).replace(/@import[^;]*;/g, '').replace(/:root\b/g, ':host').replace(/(^|[},\s])(?:html\s*,\s*)?body\s*\{/g, '$1:host{');

const have = new Set(fs.readdirSync(path.join(root, 'web', 'public', 'pic')).map((f) => f.slice(0, -4)));
const missing = new Set();
let n = 0;
for (const area of ['desk', 'studio']) {
  const dir = path.join(root, 'boards', area);
  const sizes = JSON.parse(fs.readFileSync(path.join(dir, 'canvas.json'), 'utf8')).boards;
  fs.mkdirSync(path.join(out, area), { recursive: true });
  for (const f of fs.readdirSync(dir)) {
    if (f.endsWith('.css')) {
      const name = area === 'desk' ? f : 'st-' + f;
      fs.writeFileSync(path.join(sheets, name), scoped(fs.readFileSync(path.join(dir, f), 'utf8')));
      // The same tokens for an ordinary page: the portal's frame and the buyer's page.
      if (name === 'tokens.css') fs.writeFileSync(path.join(sheets, 'page-tokens.css'), pics(fs.readFileSync(path.join(dir, f), 'utf8')).replace(/@import[^;]*;/g, ''));
      continue;
    }
    if (!f.endsWith('.dc.html')) continue;
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    const body = src.slice(src.indexOf('</helmet>') + 9, src.indexOf('</x-dc>'));
    const css = [...src.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    const links = [...src.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]).filter((h) => !/^https?:/.test(h));
    for (const m of body.matchAll(/\/_blob\/([0-9a-f]{32})/g)) if (!have.has(m[1])) missing.add(f + ' ' + m[1]);
    const name = f.slice(0, -8);
    const size = sizes[f] || { w: 1440, h: 900 };
    fs.writeFileSync(
      path.join(out, area, name + '.json'),
      JSON.stringify({
        html: settled(second(violet(pics(body).replace(/\son[a-z]+="[^"]*"/gi, ''), area), name), area, name),
        css: violet(scoped(css), area),
        sheets: links.map((h) => (h.endsWith('ds/atlas-lens/tokens.css') ? 'tokens.css' : h.endsWith('bundle.css') ? 'bundle.css' : 'st-' + path.basename(h))),
        w: size.w,
        h: size.h,
      }),
    );
    n++;
  }
}

// The fonts, carried with the portal: no outside font service.
const fonts = path.join(root, 'web', 'public', 'fonts');
fs.rmSync(fonts, { recursive: true, force: true });
fs.mkdirSync(fonts, { recursive: true });
let faces = '';
for (const [dir, name, weights] of [
  ['unbounded', 'Unbounded', [600, 700, 800]],
  ['ibm-plex-sans', 'IBM Plex Sans', [400, 500, 600, 700]],
  ['ibm-plex-mono', 'IBM Plex Mono', [400, 500, 600]],
  ['inter', 'Inter', [400, 500, 600, 700]],
  ['jetbrains-mono', 'JetBrains Mono', [400, 500, 600, 700]],
])
  for (const w of weights)
    for (const [set, range] of [['latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'], ['latin-ext', 'U+0100-02BA,U+1E00-1E9F,U+20A0-20AB,U+2113,U+2C60-2C7F,U+A720-A7FF']]) {
      const f = `${dir}-${set}-${w}-normal.woff2`;
      const from = path.join(root, 'node_modules', '@fontsource', dir, 'files', f);
      if (!fs.existsSync(from)) continue;
      fs.copyFileSync(from, path.join(fonts, f));
      faces += `@font-face{font-family:"${name}";font-style:normal;font-display:swap;font-weight:${w};src:url(/fonts/${f}) format("woff2");unicode-range:${range}}\n`;
    }
fs.writeFileSync(path.join(fonts, 'fonts.css'), faces);
if (missing.size) {
  console.error('pictures missing:', [...missing].join(', '));
  process.exit(1);
}
console.log(`boards: ${n} screens, ${fs.readdirSync(sheets).length} style sheets`);
