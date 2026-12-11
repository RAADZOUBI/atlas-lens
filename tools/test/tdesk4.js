// Engine v4 preview test (Playwright + the machine's own Chrome). Same set-up as tdesk.js:
//   python3 -m http.server 8790 --bind 127.0.0.1        (in the repo root, after python3 build.py)
//   DK_FONTS=<@fontsource folder> node tools/test/tdesk4.js http://127.0.0.1:8790/ /tmp/desk-shots desk|phone
// Checks the page against engine-v4.json itself: counts, kinds, sort order, a card's values, the late filter, search, and that a
// changed file is refused. Takes screenshots.
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const [,, URL0 = 'http://127.0.0.1:8790/', OUT = '/tmp/desk-shots', DEV = 'desk', DATA = path.join(__dirname, '..', '..', 'data', 'engine')] = process.argv;
const FS = process.env.DK_FONTS || path.join(__dirname, 'node_modules/@fontsource');
const FONTS = [['IBM Plex Sans', 'ibm-plex-sans', 'latin', [400, 500, 600, 700]], ['IBM Plex Mono', 'ibm-plex-mono', 'latin', [400, 500, 600]],
  ['IBM Plex Sans Arabic', 'ibm-plex-sans-arabic', 'arabic', [400, 500, 600]], ['Rajdhani', 'rajdhani', 'latin', [600, 700]]];
const fontCss = FONTS.map(([fam, pkg, sub, ws]) => ws.map(w => `@font-face{font-family:"${fam}";font-weight:${w};font-style:normal;src:url(http://fonts.local/${pkg}/files/${pkg}-${sub}-${w}-normal.woff2) format("woff2")}`).join('')).join('');
const VP = { desk: { width: 1440, height: 900 }, phone: { width: 390, height: 844 }, ipad: { width: 1194, height: 834 } }[DEV];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const raw = fs.readFileSync(path.join(DATA, 'engine-v4.json'));
  const d = JSON.parse(raw), cols = d.columns, P = d.projects.map(r => Object.fromEntries(cols.map((c, i) => [c, r[i]])));
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu'] });
  const ctx = await browser.newContext({ viewport: VP, deviceScaleFactor: DEV === 'phone' ? 2 : 1, isMobile: DEV === 'phone', hasTouch: DEV !== 'desk' });
  const page = await ctx.newPage();
  const errors = [], fails = [], ok = [];
  const check = (n, c, det = '') => (c ? ok : fails).push(n + (det ? ' — ' + det : ''));
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text().slice(0, 200)); });
  let tamper = false;
  await page.route('**/*', route => {
    const u = route.request().url();
    if (tamper && u.endsWith('data/engine/engine-v4.json')) { const b = Buffer.from(raw); const i = b.indexOf('"projects"') + 40; b[i] = b[i] === 0x31 ? 0x32 : 0x31; return route.fulfill({ body: b, contentType: 'application/json' }); }
    if (u.startsWith(URL0)) return route.continue();
    if (u.startsWith('http://fonts.local/')) { const f = path.join(FS, u.slice(19)); return fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' } }) : route.abort(); }
    if (u.startsWith('https://fonts.googleapis.com/')) return route.fulfill({ body: fontCss, contentType: 'text/css' });
    return route.abort();
  });
  const shot = async n => { await page.waitForTimeout(300); await page.screenshot({ path: path.join(OUT, `v4-${DEV}-${n}.png`) }); };
  const cnt = async () => page.$eval('#dk4List .dkcnt b', e => +e.textContent.replace(/,/g, ''));
  const firstIds = async k => page.$$eval('#dk4List .dkrow', (E, k) => E.slice(0, k).map(e => e.dataset.dk4row), k);

  await page.goto(URL0 + 'index.html?desk=v4', { waitUntil: 'domcontentloaded' });
  await page.addStyleTag({ content: fontCss });
  await page.waitForSelector('#dk4List .dkrow', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  check('the nav has Engine v4 and it is pressed', await page.$eval('#dkNav [data-dkview="v4"]', e => e.getAttribute('aria-pressed') === 'true'));
  check('all projects counted as the file has them', (await cnt()) === P.length, `${await cnt()} vs ${P.length}`);
  check('six answer cards, in the file\'s order', JSON.stringify(await page.$$eval('.dk4a h3', E => E.map(e => e.textContent))) === JSON.stringify(d.answers.map(a => a.name)));
  const cmpRows = await page.$$eval('.dk4cmp tbody tr', E => E.map(r => [...r.querySelectorAll('td')].map(t => t.textContent.trim())));
  check('comparison table has the file\'s years and values', cmpRows.length === d.compare.rows.length && cmpRows.every((r, i) => +r[0] === d.compare.rows[i].year && (+r[2]).toFixed(2) === d.compare.rows[i].ready[0].toFixed(2) && (+r[3]).toFixed(2) === d.compare.rows[i].ready[1].toFixed(2)));
  const byRet = P.slice().sort((a, b) => (b.return_score ?? -1) - (a.return_score ?? -1));
  check('default order is the file\'s Return score, high first', (await firstIds(20)).every((id, i) => byRet[i].return_score === P.find(p => String(p.project_number) === id).return_score));
  await shot('1-top');
  await page.$eval('#dk4List', e => e.scrollIntoView()); await shot('1b-list');
  await page.click('[data-dk4k="ready"]');
  check('Ready filter', (await cnt()) === P.filter(p => p.model === 'ready').length);
  await page.click('[data-dk4k="off"]');
  check('Off-plan filter', (await cnt()) === P.filter(p => p.model === 'off-plan').length);
  await page.click('[data-dk4late]');
  check('Late handover filter', (await cnt()) === P.filter(p => p.model === 'off-plan' && p.late_flag).length, `${await cnt()}`);
  await page.click('[data-dk4late]');
  await page.click('[data-dk4k="all"]');
  await page.selectOption('#dk4Sort', 'val');
  const vals = (await firstIds(30)).map(id => P.find(p => String(p.project_number) === id).value_gap);
  check('Value sort: lowest paid-vs-fair first', vals.every((v, i) => i === 0 || (vals[i - 1] ?? 9) <= (v ?? 9)));
  await page.selectOption('#dk4Sort', 'ret');
  await page.fill('#dk4Q', 'burj khalifa');
  await page.waitForTimeout(200);
  const q = P.filter(p => [p.name, p.area_name, p.developer, String(p.project_number)].some(x => x && String(x).toLowerCase().includes('burj khalifa'))).length;
  check('search', (await cnt()) === q, `${await cnt()} vs ${q}`);
  await page.fill('#dk4Q', '');
  await page.waitForTimeout(200);
  // a card: the project with the most unit types among the top 40
  const pick = P.slice(0, 40).find(p => (d.units.filter(u => u[0] === p.project_number).length >= 3)) || P[0];
  await page.fill('#dk4Q', String(pick.project_number)); await page.waitForTimeout(200);
  await page.click(`[data-dk4row="${pick.project_number}"]`);
  await page.waitForSelector('#dkSide:not([hidden]) h2');
  const side = await page.$eval('#dkSide', e => e.textContent);
  check('card shows the file\'s name, rating and Return score', side.includes(pick.name) && side.includes(pick.rating) && side.includes(String(Math.round(pick.return_score))));
  const nu = d.units.filter(u => u[0] === pick.project_number).length;
  check('card lists every unit type the file has for it', (await page.$$eval('#dkSide .dk4ut tbody tr', E => E.length)) === nu, `${nu}`);
  if (pick.yield != null) check('gross yield as written', side.includes((pick.yield * 100).toFixed(1) + '%'));
  await shot('2-card');
  await page.keyboard.press('Escape');
  check('Escape closes the card', await page.$eval('#dkSide', e => e.hidden));
  // a capped one
  const cap = P.find(p => p.rating_capped);
  if (cap) { await page.fill('#dk4Q', String(cap.project_number)); await page.waitForTimeout(200); await page.click(`[data-dk4row="${cap.project_number}"]`); await page.waitForSelector('#dkSide:not([hidden]) h2');
    const s2 = await page.$eval('#dkSide', e => e.textContent); check('a capped project shows the cap and its reason', s2.includes(cap.rating_capped) && s2.includes('Late handover')); await shot('3-capped'); await page.keyboard.press('Escape'); }
  await page.fill('#dk4Q', '');
  // a changed file is refused
  tamper = true;
  await page.goto(URL0 + 'index.html?desk=v4', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#dkMain .dkmsg h1', { timeout: 30000 });
  const msg = await page.$eval('#dkMain', e => e.textContent);
  check('a changed engine-v4.json is refused', /could not be used/.test(msg) && /checksum|size/.test(msg), msg.slice(0, 120));
  tamper = false;
  await browser.close();
  console.log(`${DEV}: ${ok.length} passed, ${fails.length} failed, ${errors.length} page errors`);
  for (const f of fails) console.log('FAIL', f);
  for (const e of errors) console.log(e);
  process.exit(fails.length || errors.length ? 1 : 0);
})();
