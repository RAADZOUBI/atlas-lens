// Atlas Desk browser test (Playwright + the machine's own Chrome; no Higgsfield sandbox needed).
//   python3 -m http.server 8790 --bind 127.0.0.1        (in the repo root, after python3 build.py)
//   node tools/test/tdesk.js http://127.0.0.1:8790/ /tmp/desk-shots desk|phone|ipad
// It blocks every outside request (the Lens's film, Mapbox, GitHub), opens the Desk through the mood switch and through ?desk,
// checks Stockyard's counts against counts made straight from data/engine/, and takes screenshots.
// Fonts: set DK_FONTS to a folder of @fontsource packages (npm i @fontsource/ibm-plex-sans @fontsource/ibm-plex-mono
// @fontsource/ibm-plex-sans-arabic @fontsource/rajdhani) to see the real type in the screenshots; without it they use fallbacks.
// Chrome: CHROME=/path/to/chrome (default /usr/bin/google-chrome).
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const [,, URL0 = 'http://127.0.0.1:8790/', OUT = '/tmp/desk-shots', DEV = 'desk', DATA = path.join(__dirname, '..', '..', 'data', 'engine')] = process.argv;
const FS = process.env.DK_FONTS || path.join(__dirname, 'node_modules/@fontsource');
const FONTS = [
  ['IBM Plex Sans', 'ibm-plex-sans', 'latin', [400, 500, 600, 700]],
  ['IBM Plex Mono', 'ibm-plex-mono', 'latin', [400, 500, 600]],
  ['IBM Plex Sans Arabic', 'ibm-plex-sans-arabic', 'arabic', [400, 500, 600]],
  ['Rajdhani', 'rajdhani', 'latin', [600, 700]],
];
const fontCss = FONTS.map(([fam, pkg, sub, ws]) => ws.map(w =>
  `@font-face{font-family:"${fam}";font-weight:${w};font-style:normal;src:url(http://fonts.local/${pkg}/files/${pkg}-${sub}-${w}-normal.woff2) format("woff2")}`).join('')).join('');
const VP = { desk: { width: 1440, height: 900 }, phone: { width: 390, height: 844 }, ipad: { width: 1194, height: 834 }, wide: { width: 1680, height: 1000 } }[DEV];

// counts made straight from the engine files, to compare with what the Desk shows
function truth() {
  const man = JSON.parse(fs.readFileSync(path.join(DATA, 'engine-manifest.json'), 'utf8')), T = {};
  for (const f of man.files) {
    if (/-map\.geojson$/.test(f.file)) {
      const g = JSON.parse(fs.readFileSync(path.join(DATA, f.file), 'utf8')), c = { Buy: 0, Hold: 0, Wait: 0, none: 0 };
      for (const x of g.features) { const t = x.properties.timing; c[t === 'Buy' || t === 'Hold' || t === 'Wait' ? t : 'none']++; }
      T[f.file] = { n: g.features.length, c, bbb: g.features.filter(x => ['AAA', 'AA', 'A', 'BBB'].includes(x.properties.rating)).length,
        conf: g.features.filter(x => x.properties.forward_conf_pct >= 40).length };
    }
  }
  return { man, T };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { man, T } = truth();
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: VP, deviceScaleFactor: DEV === 'phone' ? 2 : 1, isMobile: DEV === 'phone', hasTouch: DEV !== 'desk' && DEV !== 'wide' });
  const page = await ctx.newPage();
  const errors = [], fails = [], ok = [];
  const check = (name, cond, detail = '') => { (cond ? ok : fails).push(name + (detail ? ' — ' + detail : '')); };
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text().slice(0, 200)); });
  await page.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(URL0)) return route.continue();
    if (u.startsWith('http://fonts.local/')) {
      const f = path.join(FS, u.slice('http://fonts.local/'.length));
      return fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' } }) : route.abort();
    }
    if (u.startsWith('https://fonts.googleapis.com/')) return route.fulfill({ body: fontCss, contentType: 'text/css' });
    return route.abort();
  });
  const shot = async n => { await page.waitForTimeout(250); await page.screenshot({ path: path.join(OUT, `${DEV}-${n}.png`) }); };
  const tiles = async () => page.$$eval('#dkTiles .dktile', E => Object.fromEntries(E.map(e => [e.dataset.dktim, +e.querySelector('b').textContent.replace(/,/g, '')])));
  const rowsShown = async () => page.$$eval('#dkList .dkrow', E => E.length);
  const cnt = async () => page.$eval('.dkcnt b', e => +e.textContent.replace(/,/g, ''));

  // 1. the mood switch has a fifth button and it opens the Desk
  await page.goto(URL0 + 'index.html', { waitUntil: 'domcontentloaded' });
  await page.addStyleTag({ content: fontCss });
  await page.waitForSelector('.v2mood [data-desk="open"]', { state: 'attached', timeout: 15000 });
  const nBtn = await page.$$eval('.v2mood [data-desk="open"]', E => E.length);
  check('mood switch has the Desk button', nBtn >= 1, `${nBtn} found`);
  const order = await page.$$eval('.v2mood', G => G.map(g => [...g.querySelectorAll('button')].map(b => b.textContent.trim()).join('|')));
  check('Desk comes after Gravity in the mood switch', order.every(o => /Gravity\|Desk/.test(o)), order.join(' ; '));
  await page.evaluate(() => { const b = [...document.querySelectorAll('.v2mood [data-desk="open"]')].find(x => x.offsetParent) || document.querySelector('.v2mood [data-desk="open"]'); b.click(); });
  await page.waitForSelector('#desk:not([hidden]) #dkList .dkrow', { timeout: 20000 });
  check('the mood button opens the Desk', true);
  await page.click('#dkBack');
  check('Lens ▸ closes the Desk', await page.$eval('#desk', e => e.hidden));

  // 2. ?desk opens it directly
  await page.goto(URL0 + 'index.html?desk', { waitUntil: 'domcontentloaded' });
  await page.addStyleTag({ content: fontCss });
  await page.waitForSelector('#desk:not([hidden]) #dkList .dkrow', { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  const plate = await page.$eval('#dkEng', e => e.textContent);
  const d = new Date(man.data_as_of + 'T00:00:00Z'), want = `${d.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  check('engine plate shows the manifest date and version', plate.includes(want) && plate.includes(man.engine), plate.replace(/\s+/g, ' '));
  await shot('01-stockyard');

  // 3. every area: counts equal the engine file's
  const scopes = await page.$$eval('[data-dkscope]', E => E.map(e => e.dataset.dkscope));
  check('scopes come from the manifest', scopes.length === man.files.filter(f => /-map\.geojson$|forward-scores/.test(f.file)).length, scopes.join(', '));
  for (const s of scopes) {
    await page.click(`[data-dkscope="${s}"]`);
    await page.waitForFunction(id => document.querySelector('#dkMain').dataset.scope === id && document.querySelector('#dkList .dkrow'), s, { timeout: 20000 });
    const t = await tiles(), total = await cnt(), ent = man.files.find(f => f.file === s);
    check(`${s}: row count equals the manifest`, total === ent.rows, `${total} vs ${ent.rows}`);
    if (T[s]) {
      check(`${s}: Buy/Hold/Wait/none equal the file`, ['Buy', 'Hold', 'Wait', 'none'].every(k => t[k] === T[s].c[k]), JSON.stringify(t) + ' vs ' + JSON.stringify(T[s].c));
      await page.click('[data-dktg="bbb"]');
      check(`${s}: BBB-or-better filter`, (await cnt()) === T[s].bbb, `${await cnt()} vs ${T[s].bbb}`);
      await page.click('[data-dktg="bbb"]');
      await page.click('[data-dktg="conf"]');
      check(`${s}: confidence filter`, (await cnt()) === T[s].conf, `${await cnt()} vs ${T[s].conf}`);
      await page.click('[data-dktg="conf"]');
      await page.click('[data-dktim="Buy"]');
      check(`${s}: Buy tile filters`, (await cnt()) === T[s].c.Buy);
      await page.click('[data-dktim="Buy"]');
    } else {
      check(`${s}: tiles add up to the rows`, t.Buy + t.Hold + t.Wait + t.none === total, JSON.stringify(t));
    }
    check(`${s}: file verified against the manifest`, /checked against the manifest by (checksum|size)/.test(await page.$eval('.dkfoot', e => e.textContent)));
    await shot('02-' + s.replace(/\..*$/, ''));
  }

  // 4. search, sort, a row's card, Arabic, the engine pane
  await page.click(`[data-dkscope="${scopes[0]}"]`);
  await page.waitForFunction(id => document.querySelector('#dkMain').dataset.scope === id && document.querySelector('#dkList .dkrow'), scopes[0]);
  await page.click('[data-dktim="none"]');
  check('rows the engine did not score give its reason', await page.$$eval('#dkList .dkwhy', E => E.length && E.every(e => /not scored|new project/i.test(e.textContent))));
  await shot('08-not-called');
  await page.click('[data-dktim="none"]');
  await page.fill('#dkQ', 'creek waters');
  await page.waitForTimeout(200);
  const names = await page.$$eval('#dkList .dkrow .nm > b', E => E.map(e => e.textContent));
  check('search narrows the list and keeps focus', names.length > 0 && names.every(n => /creek waters/i.test(n)) && await page.evaluate(() => document.activeElement.id === 'dkQ'), names.join(', '));
  await page.fill('#dkQ', '');
  await page.selectOption('#dkSort', 'rat');
  await page.waitForTimeout(150);
  const rats = await page.$$eval('#dkList .dkrow .dkr', E => E.map(e => e.childNodes[0].textContent.trim()));
  const RO = ['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'CCC', 'CC', 'C'], rk = rats.map(r => RO.indexOf(r) < 0 ? 99 : RO.indexOf(r));
  check('sort by Rating is in order', rk.every((v, i) => !i || rk[i - 1] <= v), rats.slice(0, 12).join(' '));
  await page.selectOption('#dkSort', 'fwd');
  await page.waitForTimeout(150);
  const fw = await page.$$eval('#dkList .dkrow .fw > b', E => E.map(e => +e.textContent));
  check('sort by Forward is in order', fw.length > 3 && fw.every((v, i) => !i || fw[i - 1] >= v), fw.slice(0, 10).join(' '));
  await page.click('#dkList .dkrow');
  await page.waitForSelector('#dkSide:not([hidden]) h2');
  const card = await page.$eval('#dkSide', e => e.innerText);
  check('a row opens its engine card', /THE NEXT 12 MONTHS/i.test(card) && /VALUE AND DEALS/i.test(card) && /Key ATL-/.test(card));
  await shot('03-card');
  await page.evaluate(() => { const s = document.querySelector('#dkSide'); s.scrollTop = s.scrollHeight; });
  await shot('04-card-end');
  await page.click('#dkSide [data-dklang="ar"]');
  await page.waitForTimeout(200);
  check('Arabic verdicts show right to left', await page.$$eval('#dkList .dkvd[lang=ar]', E => E.length) > 0 && await page.$$eval('#dkSide .dknote[lang=ar]', E => E.length) === 1);
  await page.evaluate(() => { document.querySelector('#dkSide').scrollTop = 0; });
  await shot('05-arabic');
  await page.click('#dkSide [data-dklang="en"]');
  await page.keyboard.press('Escape');
  check('Escape closes the card', await page.$eval('#dkSide', e => e.hidden));
  await page.click('#dkEng');
  await page.waitForSelector('#dkSide:not([hidden]) .fl');
  const eng = await page.$eval('#dkSide', e => e.innerText);
  check('engine pane lists the manifest files', man.files.every(f => eng.includes(f.file)) && /matches the manifest/.test(eng));
  await shot('06-engine');
  await page.keyboard.press('Escape');

  // 5. a part not built yet says so
  await page.click('[data-dkview="today"]');
  check('Today says it is the next step', /next step/i.test(await page.$eval('#dkMain', e => e.innerText)));
  await shot('07-next');
  await page.click('#dkMain [data-dkview="stockyard"]');
  await page.waitForSelector('#dkList .dkrow');

  // 6. nothing spills sideways
  const spill = await page.evaluate(() => { const m = document.querySelector('#dkMain'); return [m.scrollWidth - m.clientWidth, document.documentElement.scrollWidth - innerWidth]; });
  check('no sideways scroll', spill[0] <= 1 && spill[1] <= 1, spill.join(','));
  // 7. while the Desk is open the Lens does not hear the keys or the wheel
  const before = await page.evaluate(() => document.body.className);
  await page.keyboard.press('x'); await page.keyboard.press('b'); await page.keyboard.press('g');
  await page.mouse.move(VP.width / 2, VP.height / 2); await page.mouse.wheel(0, 600);
  await page.waitForTimeout(300);
  check('the Lens underneath ignores keys and wheel', before === await page.evaluate(() => document.body.className));

  console.log(`\n[${DEV}] ${ok.length} passed, ${fails.length} failed, ${errors.length} page errors`);
  for (const f of fails) console.log('  FAIL ' + f);
  for (const e of [...new Set(errors)].slice(0, 12)) console.log('  ERR  ' + e);
  if (process.env.VERBOSE) for (const o of ok) console.log('  ok   ' + o);
  await browser.close();
  process.exit(fails.length || errors.length ? 1 : 0);
})().catch(e => { console.error('TEST CRASHED', e); process.exit(2); });
