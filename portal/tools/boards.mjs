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
        html: pics(body).replace(/\son[a-z]+="[^"]*"/gi, ''),
        css: scoped(css),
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
