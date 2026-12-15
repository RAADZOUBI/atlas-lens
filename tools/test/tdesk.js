// Atlas Desk browser test (Playwright + the machine's own Chrome; no Higgsfield sandbox needed).
//   python3 -m http.server 8790 --bind 127.0.0.1        (in the repo root, after python3 build.py)
//   node tools/test/tdesk.js http://127.0.0.1:8790/ /tmp/desk-shots desk|phone|ipad
// It blocks every outside request (the Lens's film, Mapbox, GitHub), opens the Desk through the mood switch and through ?desk,
// checks Today against engine-today.json and Stockyard's counts against counts made straight from data/engine/, and takes screenshots.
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

  // 1. without ?desk the Lens is unchanged; with ?desk the mood switch has a fifth button and it opens the Desk
  await page.goto(URL0 + 'index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.v2mood [data-v2mood]', { state: 'attached', timeout: 15000 });
  await page.waitForTimeout(500);
  check('without ?desk: no Desk button, the Desk stays shut', (await page.$$eval('.v2mood [data-desk]', E => E.length)) === 0 && await page.$eval('#desk', e => e.hidden));
  await page.goto(URL0 + 'index.html?desk', { waitUntil: 'domcontentloaded' });
  await page.addStyleTag({ content: fontCss });
  await page.waitForSelector('#desk:not([hidden]) #dkMain .dkbrief', { timeout: 20000 });
  await page.click('#dkBack');
  await page.waitForSelector('.v2mood [data-desk="open"]', { state: 'attached', timeout: 15000 });
  const nBtn = await page.$$eval('.v2mood [data-desk="open"]', E => E.length);
  check('mood switch has the Desk button', nBtn >= 1, `${nBtn} found`);
  const order = await page.$$eval('.v2mood', G => G.map(g => [...g.querySelectorAll('button')].map(b => b.textContent.trim()).join('|')));
  check('Desk comes after Gravity in the mood switch', order.every(o => /Gravity\|Desk/.test(o)), order.join(' ; '));
  await page.evaluate(() => { const b = [...document.querySelectorAll('.v2mood [data-desk="open"]')].find(x => x.offsetParent) || document.querySelector('.v2mood [data-desk="open"]'); b.click(); });
  await page.waitForSelector('#desk:not([hidden]) #dkMain .dkbrief', { timeout: 20000 });
  check('the mood button opens the Desk', true);
  await page.click('#dkBack');
  check('Lens ▸ closes the Desk', await page.$eval('#desk', e => e.hidden));

  // 2. ?desk opens it directly
  await page.goto(URL0 + 'index.html?desk', { waitUntil: 'domcontentloaded' });
  await page.addStyleTag({ content: fontCss });
  await page.waitForSelector('#desk:not([hidden]) #dkMain .dkbrief', { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  const plate = await page.$eval('#dkEng', e => e.textContent);
  const d = new Date(man.data_as_of + 'T00:00:00Z'), want = `${d.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  check('engine plate shows the manifest date and version', plate.includes(want) && plate.includes(man.engine), plate.replace(/\s+/g, ' '));

  // 2b. Today, against engine-today.json itself
  const TD = JSON.parse(fs.readFileSync(path.join(DATA, 'engine-today.json'), 'utf8')), C = TD.today.counts;
  const W = v => Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const KO = ['newly_severe', 'new_buy', 'buy_dropped', 'rating_down', 'rating_up', 'newly_scored'];
  const spillX = async () => page.evaluate(() => { const m = document.querySelector('#dkMain'); return Math.max(m.scrollWidth - m.clientWidth, document.documentElement.scrollWidth - innerWidth); });
  const sideH2 = async () => { await page.waitForSelector('#dkSide:not([hidden]) h2'); await page.waitForFunction(() => !/Reading the engine/.test(document.querySelector('#dkSide h2').textContent), null, { timeout: 20000 }); return page.$eval('#dkSide h2', e => e.textContent.trim()); };
  check('the Desk opens on Today', await page.$eval('[data-dkday="today"]', e => e.getAttribute('aria-pressed') === 'true') && await page.$eval('#dkNav [data-dkview="today"]', e => e.getAttribute('aria-pressed') === 'true'));
  const briefT = await page.$eval('.dkbrief .tx.mk', e => e.textContent);
  check('Today brief: the file\'s counts', KO.slice(0, 5).every(k => briefT.includes(W(C[k]))), briefT);
  const rings = await page.$$eval('.dkrings [data-dktk]', E => Object.fromEntries(E.filter(e => e.dataset.dktk).map(e => [e.dataset.dktk, +e.querySelector('.rg').textContent.replace(/,/g, '')])));
  check('rings carry the file\'s counts', Object.keys(C).every(k => rings[k] === C[k]), JSON.stringify(rings));
  const byArea = await page.$$eval('.dktb tbody tr', R => R.map(r => r.innerText.replace(/\s+/g, ' ')));
  check('area table: then → now as written', byArea.length === TD.today.by_area.length && TD.today.by_area.every((a, i) => byArea[i].includes(a.area) && byArea[i].includes(`${W(a.buy_then)} → ${W(a.buy_now)}`) && byArea[i].includes(`${W(a.wait_then)} → ${W(a.wait_now)}`) && byArea[i].includes(`${W(a.median_market_atlas_then)} → ${W(a.median_market_atlas_now)}`)), byArea.join(' | '));
  const tnames = async () => page.$$eval('.dkfeed .dkpost:not(.ag) .dkit .nm > b', E => E.map(e => e.textContent));
  const wantT = KO.flatMap(k => TD.today.items.filter(i => i.kind === k).map(i => !i.name || String(i.name).toLowerCase() === 'nan' ? 'No name in the file' : i.name));
  check('every project the file lists, each kind in the file\'s order', JSON.stringify(await tnames()) === JSON.stringify(wantT), `${(await tnames()).length} vs ${wantT.length}`);
  const pk = await page.$$eval('.dkfeed .dkpost:not(.ag) footer > span', E => E.map(e => e.textContent));
  check('each kind says how many of the file\'s count it shows', KO.every((k, i) => pk[i + 0] && pk[i].includes(`of ${W(C[k])}`)), pk.join(' | '));
  await shot('10-today');
  await page.click('[data-dkta="Business Bay"]');
  const bb = await page.$$eval('.dkfeed .dkpost:not(.ag) .dkit .sb', E => E.map(e => e.textContent));
  check('area filter keeps only that area', bb.length === TD.today.items.filter(i => i.area === 'Business Bay').length && bb.every(t => t.startsWith('Business Bay')), `${bb.length}`);
  await page.click('[data-dkta=""]');
  await page.click('[data-dktk="new_buy"]');
  check('a ring shows one kind', (await page.$$eval('.dkfeed .dkpost', E => E.length)) === 1 && (await tnames()).length === TD.today.items.filter(i => i.kind === 'new_buy').length);
  await shot('11-today-ring');
  await page.click('[data-dktk="new_buy"]');
  const first = TD.today.items.find(i => i.kind === KO[0]);
  await page.click('.dkfeed .dkpost:not(.ag) button.dkit');
  check('a project opens its engine card', (await sideH2()) === first.name && /THE NEXT 12 MONTHS/i.test(await page.$eval('#dkSide', e => e.innerText)), first.name);
  await shot('12-today-card');
  await page.keyboard.press('Escape');
  await page.click('.dk2bar [data-dklang="ar"]');
  check('Arabic verdicts on Today', (await page.$$eval('.dkfeed .dkpost:not(.ag) .dkvd[lang=ar]', E => E.length)) === wantT.length);
  await page.click('.dk2bar [data-dklang="en"]');
  check('Today: no sideways scroll', (await spillX()) <= 1, String(await spillX()));

  // 2c. Today.ai's cases for the demo agency (DEMO), against the demo file and the engine's files read here.
  // Desk v2 (15 Dec 2026): the cases are one-line rows in Today.ai's card that open one at a time; the engine's report follows below.
  await page.waitForSelector('.dk2rows .dk2c[id]', { timeout: 20000 });
  const AG = JSON.parse(fs.readFileSync(path.join(DATA, '..', 'desk', 'demo-agency.json'), 'utf8'));
  const RO2 = ['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'CCC', 'CC', 'C'], rk2 = r => { const i = RO2.indexOf(r); return i < 0 ? 99 : i; };
  const MR = []; for (const f of man.files) if (/-map\.geojson$/.test(f.file)) for (const x of JSON.parse(fs.readFileSync(path.join(DATA, f.file), 'utf8')).features) MR.push({ p: x.properties, area: f.area });
  const fits = (br, x) => { const p = x.p, v = p.cs_value_now_aed_sqm, ft = v == null ? null : Math.round(v / 10.764), st = String(p.path_stage || '');
    return !!p.name && br.areas.includes(x.area) && p.timing === 'Buy' && p.risk !== 'Severe' && p.risk !== 'High' && ft != null && ft <= br.max_aed_ft2 && (!br.min_rating || rk2(p.rating) <= rk2(br.min_rating)) && (br.stage === 'ready' ? /^handed over/.test(st) : br.stage === 'off-plan' ? /^off-plan/.test(st) : true); };
  const projects = xs => new Set(xs.map(x => x.p.dld_project_no || x.p.engine_building_key)).size;
  const showAll = async () => { const m = await page.$('[data-dk2all]'); if (m && !/fewer/i.test(await m.textContent())) { await m.click(); await page.waitForTimeout(150); } };
  const agPosts = async () => { await showAll(); return page.$$eval('.dk2rows .dk2c[id]', E => E.map(e => ({ id: e.id, kind: e.dataset.k, ring: e.dataset.ring, title: e.querySelector('.t b').textContent }))); };
  const openCase = async id => { if ((await page.$eval(`[id="${id}"] .dk2row`, e => e.getAttribute('aria-expanded'))) !== 'true') await page.click(`[id="${id}"] .dk2row`); await page.waitForSelector(`[id="${id}"] .dk2d`); };
  let AP = await agPosts();
  check('Today.ai\'s cases are tagged DEMO, the engine\'s report is not', AP.length > 0 && !!(await page.$('.dk2ai .dk2ey .dkdemo')) && (await page.$$eval('.dkfeed .dkpost:not(.ag) .ph .dkdemo', E => E.length)) === 0 && (await page.$$eval('.dkfeed .dkpost.ag', E => E.length)) === 0, `${AP.length}`);
  check('Today.ai leads with the deal on the project that moved to Severe risk', /One by Binghatti/.test(AP[0].title) && /Severe risk/.test(AP[0].title), AP[0].title);
  const one = MR.find(x => x.p.name === 'One by Binghatti').p;
  await openCase('dkc-risk-d01');
  const eng0 = await page.$eval('[id="dkc-risk-d01"] .dk2d', e => e.innerText);
  check('one score inside a case: the file\'s Atlas score, call and verdict', eng0.includes(Number(one.market_atlas).toFixed(1)) && eng0.includes(one.timing) && eng0.includes(one.verdict_en) && /Why this score/.test(eng0), eng0.replace(/\s+/g, ' ').slice(0, 200));
  await page.click('[id="dkc-risk-d01"] .dk2why');
  check('"Why this score" opens the engine card', (await sideH2()) === 'One by Binghatti');
  await page.keyboard.press('Escape');
  const newBuy = new Set(TD.today.items.filter(i => i.kind === 'new_buy').map(i => i.engine_building_key));
  for (const b of AG.buyers.filter(b => b.looking)) {
    const all = MR.filter(x => fits(b.brief, x)), nb = all.filter(x => newBuy.has(x.p.engine_building_key)), post = AP.find(x => x.title.includes(b.name + "'s brief"));
    const want = nb.length ? projects(nb) : projects(all);
    check(`${b.name}: the engine's Buy calls that pass the brief (${want})`, !!post && post.title.startsWith(`${want} `), post ? post.title : 'no post');
  }
  const ringN = await page.$$eval('.dk2tabs [data-dk2tk^="a:"]', E => Object.fromEntries(E.map(e => [e.dataset.dk2tk, +e.textContent.replace(/\D+/g, '')])));
  check('the kind tabs count the open cases', Object.entries(ringN).every(([k, n]) => n === AP.filter(x => x.ring === k).length) && Object.keys(ringN).length >= 3, JSON.stringify(ringN));
  const agb = await page.$eval('.dk2sub', e => e.textContent);
  check('the answer counts the same cases', agb.includes(`${AP.length} cases open`) && (await page.$eval('.dk2ans', e => e.textContent)).startsWith(`${Math.min(3, AP.length)} case`), agb);
  const t0 = new Date(); t0.setHours(0, 0, 0, 0); const on = n => { const d = new Date(t0); d.setDate(d.getDate() + n); return d; };
  const paceN = AG.deals.filter(d => ['reservation', 'spa', 'closed'].includes(d.stage) && d.reserved_on != null && on(d.reserved_on).getMonth() === t0.getMonth() && on(d.reserved_on).getFullYear() === t0.getFullYear()).length;
  check('reservations this month, counted from the demo file', (await page.$eval('.dkpace b', e => e.textContent)).replace(/\s+/g, ' ').startsWith(`${paceN} / ${AG.target.month_reservations}`), String(paceN));
  check('the map pins the cases on screen', (await page.$$eval('.dk2p', E => E.length)) > 0 && (await page.$$eval('.dk2p', E => E.length)) <= AP.length && !!(await page.$('.dk2ht')));
  await page.click('[data-dk2tk="a:match"]');
  AP = await agPosts();
  check('the Matches tab shows only matches', AP.length === ringN['a:match'] && AP.every(x => x.kind === 'match'));
  await page.click('[data-dk2tk=""]');
  await page.click('[data-dkta="Business Bay"]');
  AP = await agPosts();
  check('the area filter keeps Business Bay cases', !AP.some(x => /Layla|Cove|Creek Waters|Rise|Fatima|Priya/.test(x.title)) && AP.some(x => /One by Binghatti/.test(x.title)), AP.map(x => x.title).join(' | '));
  await page.click('[data-dkta=""]');
  await showAll(); await openCase('dkc-match-ahmed');
  await page.click('[id="dkc-match-ahmed"] [data-dkcmp]');
  await page.waitForSelector('#dkSide:not([hidden]) .dkcmp');
  const cmpN = await page.$$eval('#dkSide .dkcmp thead th button', E => E.map(e => e.textContent)), caseN = await page.$$eval('[id="dkc-match-ahmed"] .dk2m > b', E => E.map(e => e.textContent));
  check('Compare puts the case\'s projects side by side', cmpN.length >= 2 && JSON.stringify(cmpN) === JSON.stringify(caseN.slice(0, 3)), cmpN.join(', '));
  await shot('15-compare');
  await page.keyboard.press('Escape');
  await openCase('dkc-risk-d01');
  await page.click('[id="dkc-risk-d01"] [data-dkdone]');
  check('a case marked done leaves the list for "Closed today"', !(await page.$('[id="dkc-risk-d01"]')) && /One by Binghatti/.test(await page.$eval('.dk2dn', e => e.innerText)));
  await openCase('dkc-risk-d02');
  await page.click('[id="dkc-risk-d02"] [data-dkasg]');
  await page.click('[id="dkc-risk-d02"] [data-dkasgto$="|sara"]');
  check('a case can be assigned', /Assigned to\s*Sara M\./.test(await page.$eval('[id="dkc-risk-d02"]', e => e.innerText)));
  await showAll(); await openCase('dkc-task-t01');
  await page.click('[id="dkc-task-t01"] [data-dkapprove]');
  check('approving a draft says nothing was sent', /nothing was sent/i.test(await page.$eval('.dk2dn', e => e.innerText)));
  await showAll(); await openCase('dkc-stall-d05');
  await page.click('[id="dkc-stall-d05"] [data-dksnz]');
  await showAll();
  check('a snoozed case leaves Today', !(await page.$('[id="dkc-stall-d05"]')));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.addStyleTag({ content: fontCss });
  await page.waitForSelector('.dk2rows .dk2c[id]', { timeout: 20000 });
  await showAll();
  check('what was done is kept after a reload (this browser)', !(await page.$('[id="dkc-risk-d01"]')) && !(await page.$('[id="dkc-stall-d05"]')) && /Assigned to\s*Sara M\./.test(await page.$eval('[id="dkc-risk-d02"]', e => e.innerText)));
  await shot('16-cases-done');
  await page.click('[data-dkday="tomorrow"]');
  await page.waitForSelector('[data-dkday="tomorrow"][aria-pressed="true"]');
  const tAP = await agPosts();
  const hoDeals = AG.deals.filter(d => ['reservation', 'spa'].includes(d.stage) && TD.tomorrow.handovers_engine_areas.some(h => h.engine_building_key === d.project));
  check('Tomorrow: a case for each client with a filed handover', tAP.filter(x => x.kind === 'ho').length === hoDeals.length, String(hoDeals.length));
  const zen = TD.tomorrow.handovers_engine_areas.find(h => /Zenith/.test(h.name));
  await openCase('dkc-ho-d06');
  check('the handover case carries the engine\'s late-handover chance', (await page.$eval('[id="dkc-ho-d06"]', e => e.innerText)).includes(`${W(zen.late_handover_chance_pct)}% chance of a late handover`));
  check('Tomorrow: the meetings and tasks of the demo file', tAP.filter(x => x.kind === 'meet').length === AG.meetings.filter(m => m.day === 1 && m.kind !== 'Team').length && tAP.filter(x => x.kind === 'task').length === AG.tasks.filter(t => t.due === 1 && t.done_on == null).length);
  check('the snoozed case waits on Tomorrow', !!(await page.$('[data-dkundo="stall:d05"]')));
  await shot('17-tomorrow-cases');
  await page.click('[data-dkundo="stall:d05"]');
  await page.click('[data-dkday="yesterday"]');
  const rc = await page.$$eval('.dkrc li', E => E.length);
  const wantR = AG.deals.filter(d => d.reserved_on === -1).length + AG.meetings.filter(m => m.day === -1 && m.kind !== 'Team').length + AG.tasks.filter(t => t.done_on === -1).length + AG.log.filter(g => g.day === -1).length;
  check('Yesterday: the recap lists what the demo file says happened', rc === wantR, `${rc} vs ${wantR}`);
  await page.click('[data-dkday="today"]');
  await page.click('[data-dkreset]');
  await showAll();
  check('Reset the demo brings every case back', !!(await page.$('[id="dkc-risk-d01"]')) && !!(await page.$('[id="dkc-stall-d05"]')) && !(await page.$('.dk2dn')));
  await page.evaluate(() => { document.querySelector('#dkMain').scrollTop = 0; });

  // Yesterday, by key
  await page.keyboard.press('1');
  await page.waitForSelector('[data-dkday="yesterday"][aria-pressed="true"]');
  const Y = TD.yesterday, L3 = Y.last_3_months, lastM = Y.months[Y.months.length - 1];
  check('key 1 opens Yesterday; one column a month', (await page.$$eval('.dkmc .col', E => E.length)) === Y.months.length);
  check('the month detail is the file\'s last month', (await page.$eval('.dkmd', e => e.textContent)).includes(`${W(lastM.sales)} sales`) && (await page.$eval('.dkmd', e => e.textContent)).includes(`median ${W(lastM.median_aed_sqm)} AED/m²`));
  const yb = await page.$eval('.dkbrief .tx.mk', e => e.textContent);
  check('Yesterday brief: last three months as written', yb.includes(W(L3.sales)) && yb.includes(W(Math.abs(L3.sales_vs_last_year_pct)) + '%') && yb.includes(W(L3.median_aed_sqm)), yb);
  await page.click('[data-dkymo="0"]');
  check('a month can be picked', (await page.$eval('.dkmd', e => e.textContent)).includes(`${W(Y.months[0].sales)} sales`));
  await page.click('[data-dkym="median"]');
  check('the price is drawn as a line', !!(await page.$('.dkmc.line polyline')));
  await page.click('[data-dkym="sales"]');
  const busy = await page.$$eval('.dkba1 .nm > b', E => E.map(e => e.textContent));
  check('busiest areas in the file\'s order', JSON.stringify(busy) === JSON.stringify(Y.busiest_areas_3_months.map(a => a.dld_area)));
  check('Yesterday: no sideways scroll', (await spillX()) <= 1, String(await spillX()));
  await shot('13-yesterday');

  // Tomorrow
  await page.click('[data-dkday="tomorrow"]');
  await page.waitForSelector('[data-dkday="tomorrow"][aria-pressed="true"]');
  const M = TD.tomorrow, FW = M.forward;
  const mb = await page.$eval('.dkbrief .tx.mk', e => e.textContent);
  check('Tomorrow brief: the file\'s counts', [FW.projects, FW.shown, FW.buy, FW.wait, M.handovers_engine_areas.length, M.launches.projects, M.launches.sales].every(v => mb.includes(W(v))), mb);
  const fwn = async () => page.$$eval('.dkfeed .dkit.fw .nm > b', E => E.map(e => e.textContent));
  check('Forward leaders in the file\'s order', JSON.stringify(await fwn()) === JSON.stringify(FW.leaders.map(x => x.name)));
  await page.click('[data-dkfl="lag"]');
  check('Forward laggards in the file\'s order', JSON.stringify(await fwn()) === JSON.stringify(FW.laggards.map(x => x.name)));
  await page.click('.dkfeed .dkit.fw');
  const fh = await sideH2();
  check('a Forward row opens its card from the Forward list', fh.toLowerCase() === FW.laggards[0].name.toLowerCase() && /forward list/i.test(await page.$eval('#dkSide', e => e.innerText)), fh);
  await page.keyboard.press('Escape');
  await page.click('[data-dkfl="lead"]');
  check('every filed handover in the three areas', (await page.$$eval('.dkfeed .dkit.ho', E => E.length)) === M.handovers_engine_areas.length);
  await page.click('.dkpost [data-dkta="Jumeirah Village Circle"]');
  check('handovers by area', (await page.$$eval('.dkfeed .dkit.ho', E => E.length)) === M.handovers_engine_areas.filter(h => h.area === 'Jumeirah Village Circle').length);
  const nokey = await page.$$eval('.dkfeed .dkit.ho', E => E.filter(e => /no engine key/.test(e.textContent)).map(e => e.tagName));
  check('a handover with no engine key says so and opens nothing', nokey.length === M.handovers_engine_areas.filter(h => h.area === 'Jumeirah Village Circle' && !h.engine_building_key).length && nokey.every(t => t === 'DIV'), nokey.join(','));
  await page.click('.dkpost [data-dkta=""]');
  check('Dubai handovers: one column a month', (await page.$$eval('.dkfeed .dkmc .col', E => E.length)) === Object.keys(M.handovers_dubai.by_month).length);
  check('the register\'s date is shown', (await page.$eval('.dkfeed', e => e.textContent)).includes(M.handovers_dubai.source));
  check('launches as listed', (await page.$$eval('.dkfeed .dkit.la', E => E.length)) === M.launches.top.length);
  check('Tomorrow: no sideways scroll', (await spillX()) <= 1, String(await spillX()));
  await shot('14-tomorrow');
  await page.keyboard.press('2');
  await page.waitForSelector('[data-dkday="today"][aria-pressed="true"]');

  await page.click('#dkNav [data-dkview="stockyard"]');
  await page.waitForSelector('#dkList .dkrow', { timeout: 20000 });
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
  await page.click('#dkNav [data-dkview="hq"]');
  check('HQ says it is the next step', /next step/i.test(await page.$eval('#dkMain', e => e.innerText)));
  await shot('07-next');
  await page.click('#dkMain [data-dkview="stockyard"]');
  await page.waitForSelector('#dkList .dkrow');

  // 5b. Engine: the map and its cards against engine-graph.json; a layer's page and table against engine-today.json
  const G = JSON.parse(fs.readFileSync(path.join(DATA, 'engine-graph.json'), 'utf8'));
  const nameOf = id => G.nodes.find(n => n.id === id).name;
  await page.click('#dkNav [data-dkview="engine"]');
  await page.waitForSelector('#dkMain .dkegcs .dkegc', { timeout: 20000 });
  const cards = await page.$$eval('#dkMain .dkegc', E => E.map(e => e.dataset.dkeng));
  check('Engine: a card for every box in engine-graph.json', cards.length === G.nodes.length && G.nodes.every(n => cards.includes(n.id)), `${cards.length} of ${G.nodes.length}`);
  if (DEV !== 'phone') {
    const nb = await page.$$eval('svg.dkeg g.en', E => E.length), na = await page.$$eval('svg.dkeg path.eg', E => E.length);
    check('Engine: the map draws every box and arrow', nb === G.nodes.length && na === G.edges.length, `${nb} boxes, ${na} arrows`);
    await page.hover('svg.dkeg g.en[data-dkegn="life"]');
    const lit = await page.$$eval('svg.dkeg path.eg.on', E => E.map(e => e.dataset.s + '>' + e.dataset.d).sort());
    const want = G.edges.filter(e => e.src === 'life' || e.dst === 'life').map(e => e.src + '>' + e.dst).sort();
    check('Engine: pointing at Life lights its arrows', JSON.stringify(lit) === JSON.stringify(want), lit.join(' '));
    await page.mouse.move(2, VP.height - 2);
  }
  const spE = await page.evaluate(() => { const m = document.querySelector('#dkMain'); return m.scrollWidth - m.clientWidth; });
  check('Engine: the page does not spill sideways', spE <= 1, String(spE));
  await shot('08-engine-map');
  // Gravity: the group on the map and in the cards; its page; Money's page with the money map
  if (DEV !== 'phone') check('Gravity: the map draws the Gravity group', await page.$$eval('svg.dkeg .grp', E => E.length) === 1);
  const gvCards = await page.$$eval('#dkMain .dkegcs.gv .dkegc', E => E.map(e => e.dataset.dkeng).sort());
  check('Gravity: Money, People, Life and Gravity sit together', JSON.stringify(gvCards) === JSON.stringify(['gravity', 'life', 'money', 'people']), gvCards.join(','));
  await page.click('#dkMain .dkegc[data-dkeng="gravity"]');
  await page.waitForSelector('#dkMain .dkegt tbody tr', { timeout: 20000 });
  const gTop = TD.phase.areas.filter(a => a.gravity != null).sort((a, b) => b.gravity - a.gravity || a.area.localeCompare(b.area))[0].area;
  check('Gravity: the table leads with the top Gravity area', (await page.$eval('#dkMain .dkegt tbody tr th', e => e.textContent)) === gTop, gTop);
  const nAll3 = TD.phase.areas.filter(a => (a.gravity_strong || []).length === 3 && a.gravity != null).length;
  check('Gravity: the overlap lists the areas strong on all three', await page.$$eval('#dkMain .dkgva .dkegk', E => E.length) === nAll3 && await page.$$eval('#dkMain .dkgvl > div', E => E.length) === 4, String(nAll3));
  await shot('13-gravity');
  await page.click('#dkMain .dkegk[data-dkeng="money"]');
  await page.waitForSelector('#dkMain .dkmm .c', { timeout: 20000 });
  const MM = JSON.parse(fs.readFileSync(path.join(DATA, 'engine-money.json'), 'utf8'));
  check('Money: the money map has a bar for every year', await page.$$eval('#dkMain .dkmm .c', E => E.length) === MM.dubai.length, String(MM.dubai.length));
  check('Money: the movers lists show', await page.$$eval('#dkMain .dkmmv', E => E.length) === 3);
  await shot('14-money');
  await page.click('#dkMain .dkegb[data-dkeng]');
  await page.waitForSelector('#dkMain .dkegcs .dkegc');
  await page.click('#dkMain .dkegc[data-dkeng="life"]');
  await page.waitForSelector('#dkMain .dkegt tbody tr', { timeout: 20000 });
  const life = G.nodes.find(n => n.id === 'life'), lp = await page.$eval('#dkMain', e => e.innerText);
  check('Engine: the Life page has its question, proof, inputs and outputs', lp.includes(life.question) && lp.includes(life.proof.figure) && [...life.inputs, ...life.feeds].every(id => lp.includes(nameOf(id))));
  const bars = await page.$$eval('#dkMain .dkegy span', E => E.length);
  check('Engine: a bar for each year of the Life proof', bars === Object.keys(life.proof.by_year).length, `${bars}`);
  const byL = (k, A) => A.filter(a => a[k] != null).sort((a, b) => b[k] - a[k] || a.area.localeCompare(b.area));
  const firstRow = async () => page.$eval('#dkMain .dkegt tbody tr th', e => e.childNodes[0].textContent);
  let fr = await firstRow(), top = byL('life', TD.phase.areas)[0].area;
  check('Engine: the Life table leads with the top Life area', fr === top, `${fr} vs ${top}`);
  await page.click('#dkMain .dkegt [data-dkes="arrivals"]');
  fr = await firstRow(); top = byL('arrivals', TD.phase.areas)[0].area;
  check('Engine: sorting by Arrivals puts the top Arrivals area first', fr === top, `${fr} vs ${top}`);
  await page.click('#dkMain .dkegt [data-dkes="arrivals"]');
  fr = await firstRow(); top = TD.phase.areas.filter(a => a.arrivals != null).sort((a, b) => a.arrivals - b.arrivals || b.area.localeCompare(a.area))[0].area;
  check('Engine: a second click turns the order', fr === top, `${fr} vs ${top}`);
  await shot('09-engine-life');
  // why this score: the parts add up, and the pages show the engine's own numbers
  const WY = JSON.parse(fs.readFileSync(path.join(DATA, 'engine-why.json'), 'utf8'));
  const badF = Object.values(WY.projects).filter(p => Math.abs(p.forward.parts.reduce((a, x) => a + x[2], 0) - p.forward.total) > 0.003);
  check('Why: each Forward Score is the sum of its parts', badF.length === 0, `${badF.length} of ${Object.keys(WY.projects).length} off`);
  const badM = Object.values(WY.projects).filter(p => Math.abs(p.model.inputs.reduce((a, x) => a + x[2], 0) + p.model.other.pts - (p.model.pred_pts - p.model.avg_pts)) > 0.15);
  check('Why: the model inputs add up to the model figure', badM.length === 0, `${badM.length} off`);
  const ewA = await page.$eval('#dkMain .dkegt tbody .dkewl', e => e.dataset.dkew);
  await page.click('#dkMain .dkegt tbody .dkewl');
  await page.waitForSelector('#dkMain .dkws', { timeout: 20000 });
  const wa = WY.areas[ewA.slice(2)], wt = await page.$eval('#dkMain', e => e.innerText);
  check('Why: an area name opens its page', (await page.$eval('#dkMain h1', e => e.textContent)) === wa.area, ewA);
  const tdA = TD.phase.areas.find(a => a.area === wa.area);
  const hs = await page.$$eval('#dkMain .dkws h3', E => E.map(e => e.textContent));
  check('Why: the area page heads each layer with Today\'s figure', hs.some(h => h.startsWith(`Life Gravity${tdA.life}`)) && hs.some(h => h.startsWith(`People Gravity${tdA.people}`)), hs.join(' | ').slice(0, 160));
  check('Why: the area page agrees with Today on People and the reading', wa.people.value === tdA.people && (!wa.reading || wa.reading.value === tdA.reading_now));
  check('Why: the area page agrees with Today on Money and Gravity', (!wa.money || wa.money.value === tdA.money) && (!wa.gravity || wa.gravity.value === tdA.gravity));
  const spW = await page.evaluate(() => { const m = document.querySelector('#dkMain'); return m.scrollWidth - m.clientWidth; });
  check('Why: the page does not spill sideways', spW <= 1, String(spW));
  await shot('11-why-area');
  await page.click('#dkMain .dkegb[data-dkew]');
  await page.waitForSelector('#dkMain .dkegt tbody tr');
  check('Why: Back returns to the layer page', (await page.$eval('#dkMain h1', e => e.textContent)) === life.name);
  await page.click('#dkMain .dkegk[data-dkeng="area_score"]');
  await page.waitForSelector('#dkMain .dkegt tbody tr');
  check('Engine: an arrow chip opens that box', (await page.$eval('#dkMain h1', e => e.textContent)) === nameOf('area_score'));
  await page.click('#dkMain .dkegk[data-dkeng="outlook"]');
  await page.waitForSelector('#dkMain [data-dkea]');
  const nOut = await page.$$eval('#dkMain .dkegt tbody tr', E => E.length), nL = TD.outlook.dubai.leaders.length + TD.outlook.dubai.laggards.length;
  check('Engine: the Outlook page opens on the Dubai list', nOut === Math.min(25, nL), `${nOut}`);
  const A0 = TD.outlook.areas[0];
  await page.click(`#dkMain [data-dkea="${A0.id}"]`);
  await page.click('#dkMain [data-dketa]');
  const nB = await page.$$eval('#dkMain .dkegt tbody tr', E => E.length);
  check(`Engine: ${A0.name} lists every building with Show all`, nB === A0.buildings.length, `${nB} of ${A0.buildings.length}`);
  await shot('10-engine-outlook');
  const ewB = await page.$eval('#dkMain .dkegt tbody .dkewl', e => e.dataset.dkew), wb = WY.buildings[ewB.slice(2)];
  await page.click('#dkMain .dkegt tbody .dkewl');
  await page.waitForSelector('#dkMain .dkws', { timeout: 20000 });
  const tdB = A0.buildings.find(b => b.engine_building_key === ewB.slice(2));
  const rt = await page.$eval('#dkMain .dkst1 b', e => e.textContent.trim());
  check('Why: a building opens with the rating Today shows', rt === (tdB.rating_v3 || 'pending') && (wb.rating.value || null) === (tdB.rating_v3 || null), `${rt} / ${tdB.rating_v3}`);
  const wp = WY.projects[String(wb.pn)];
  if (wp) { const fs_ = await page.$$eval('#dkMain .dkwd', E => E.length);
    check('Why: the building shows the Forward parts and the model inputs', fs_ >= 2); }
  await shot('12-why-building');
  await page.keyboard.press('Escape');
  check('Why: Escape returns to the layer page', (await page.$eval('#dkMain h1', e => e.textContent)) === nameOf('outlook'));
  await page.keyboard.press('Escape');
  check('Engine: Escape goes back to the map', (await page.$eval('#dkMain h1', e => e.textContent)) === 'Engine');
  await page.click('#dkNav [data-dkview="stockyard"]');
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

  // a one-digit change keeps the size, so only the checksum can catch it
  // 8. a changed Today file is refused, with the reason
  await page.route('**/data/engine/engine-today.json', async route => { const r = await route.fetch(); const t = (await r.text()).replace(/"sales":\s?(\d)/, (m, d) => m.slice(0, -1) + (d === '9' ? '8' : String(+d + 1))); route.fulfill({ body: t, contentType: 'application/json' }); });
  await page.goto(URL0 + 'index.html?desk', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#dkMain .dkmsg h2', { timeout: 20000 });
  const refused = await page.$eval('#dkMain', e => e.innerText);
  check('a changed engine-today.json is refused', /could not be used/i.test(refused) && /checksum differs/.test(refused), refused.replace(/\s+/g, ' ').slice(0, 160));
  await page.unroute('**/data/engine/engine-today.json');

  console.log(`\n[${DEV}] ${ok.length} passed, ${fails.length} failed, ${errors.length} page errors`);
  for (const f of fails) console.log('  FAIL ' + f);
  for (const e of [...new Set(errors)].slice(0, 12)) console.log('  ERR  ' + e);
  if (process.env.VERBOSE) for (const o of ok) console.log('  ok   ' + o);
  await browser.close();
  process.exit(fails.length || errors.length ? 1 : 0);
})().catch(e => { console.error('TEST CRASHED', e); process.exit(2); });
