// Satellite views on the Desk (Engine v4 list and card). Same set-up as tdesk4.js:
//   python3 -m http.server 8790 --bind 127.0.0.1        (in the repo root, after python3 build.py)
//   node tools/test/tdesk4sat.js http://127.0.0.1:8790/ /tmp/desk-shots desk|phone
// Mapbox is not reachable here: its images are answered with a plain grey picture, and the token is a stand-in ("pk.test"),
// so this checks what the Desk asks for and how it labels it, not Mapbox's imagery.
const path = require('path'), fs = require('fs'), zlib = require('zlib');
const { chromium } = require('playwright');
const [,, URL0 = 'http://127.0.0.1:8790/', OUT = '/tmp/desk-shots', DEV = 'desk', DATA = path.join(__dirname, '..', '..', 'data', 'engine')] = process.argv;
const VP = { desk: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } }[DEV];

function png(w, h) { // a plain grey PNG
  const crc = b => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 }
    let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0 };
  const chunk = (ty, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(ty), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]) };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 0;
  const raw = Buffer.alloc((w + 1) * h, 0x70); for (let y = 0; y < h; y++) raw[y * (w + 1)] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const d = JSON.parse(fs.readFileSync(path.join(DATA, 'engine-v4.json'))), m = JSON.parse(fs.readFileSync(path.join(DATA, 'engine-media.json')));
  const P = d.projects.map(r => Object.fromEntries(d.columns.map((c, i) => [c, r[i]])));
  const k = p => String(p.project_number);
  const medNo = P.find(p => m.sites[k(p)] && m.sites[k(p)][2] === 'Medium' && !m.projects[k(p)]);
  const highNo = P.find(p => m.sites[k(p)] && m.sites[k(p)][2] === 'High' && !m.projects[k(p)]);
  const both = P.find(p => m.sites[k(p)] && m.projects[k(p)]);
  const areaNo = P.find(p => m.sites[k(p)] && m.sites[k(p)][2] === 'Area' && !m.projects[k(p)]);
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu'] });
  const fails = [], ok = [], errors = [];
  const check = (n, c, det = '') => (c ? ok : fails).push(n + (det ? ' — ' + det : ''));
  const GREY = png(64, 64);

  async function open(token, mapbox = 'ok') {
    const ctx = await browser.newContext({ viewport: VP, deviceScaleFactor: DEV === 'phone' ? 2 : 1, isMobile: DEV === 'phone', hasTouch: DEV !== 'desk' });
    if (token) await ctx.addInitScript(t => { try { localStorage.setItem('atlas.mbt', t) } catch (e) {} }, token);
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await page.route('**/*', route => {
      const u = route.request().url();
      if (u.startsWith(URL0)) return route.continue();
      if (u.startsWith('https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/')) return mapbox === 'ok' ? route.fulfill({ body: GREY, contentType: 'image/png' }) : route.fulfill({ status: 404, body: '' });
      if (route.request().resourceType() === 'image') return route.fulfill({ body: GREY, contentType: 'image/png' }); // developer photos and logos
      return route.abort();
    });
    await page.goto(URL0 + 'index.html?desk=v4', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#dk4List .dkrow', { timeout: 30000 });
    await page.waitForSelector('#dk4List .dklg img', { timeout: 30000, state: 'attached' }); // logos appear once engine-media.json is in
    return { ctx, page };
  }
  const find = async (page, p) => { await page.fill('#dk4Q', String(p.project_number)); await page.waitForTimeout(250); return page.$(`[data-dk4row="${p.project_number}"]`) };

  // 1. no token: no Mapbox picture anywhere, rows keep initials
  let { ctx, page } = await open(null);
  check('no token: no satellite requested', (await page.$$eval('#desk img', E => E.filter(i => /api\.mapbox\.com/.test(i.getAttribute('src'))).length)) === 0);
  let row = await find(page, medNo);
  check('no token: a project with a site but no photo shows initials', !!row && await row.$eval('.dkph', e => e.classList.contains('no') && !e.querySelector('img')));
  await ctx.close();

  // 2. with a token
  ({ ctx, page } = await open('pk.test'));
  row = await find(page, medNo);
  const tsrc = row && await row.$eval('.dkph img', e => e.getAttribute('src')).catch(() => null);
  check('row without a photo shows the satellite, marked SAT', !!tsrc && /satellite-v9\/static\//.test(tsrc) && await row.$eval('.dkph', e => e.classList.contains('sat')), tsrc ? tsrc.slice(0, 90) : 'no img');
  const [la, lo] = m.sites[k(medNo)];
  check('row satellite at the file\'s point, Medium wider (z15.5), no pin', !!tsrc && tsrc.includes(`/${lo.toFixed(6)},${la.toFixed(6)},15.5,0/64x64@2x?`) && !tsrc.includes('pin-'));
  check('token sent, no Mapbox logo or attribution on the picture', !!tsrc && tsrc.includes('access_token=pk.test') && tsrc.includes('attribution=false') && tsrc.includes('logo=false'));
  await row.click(); await page.waitForSelector('#dkSide .dkgal', { timeout: 10000 });
  const g1 = await page.$eval('#dkSide .dkgal', f => ({ hero: f.querySelector('.hero img').getAttribute('src'), cap: f.querySelector('figcaption').textContent, strip: f.querySelectorAll('[data-dkph]').length }));
  check('card without photos: the satellite is the picture, area view (z15) with no pin', /satellite-v9/.test(g1.hero) && g1.hero.includes(',15,0/560x315@2x') && !g1.hero.includes('pin-') && g1.strip === 0, g1.hero.slice(0, 100));
  check('Medium caption says area around the project, approximate, its source and © Mapbox', /area around the project/.test(g1.cap) && /location approximate/.test(g1.cap) && g1.cap.includes(m.sites[k(medNo)][3]) && /© Mapbox © Maxar/.test(g1.cap), g1.cap);
  await page.screenshot({ path: path.join(OUT, `sat-${DEV}-medium.png`) });
  const closeCard = async () => { await page.click('#dkSide [data-dkx]'); await page.waitForTimeout(250) };
  await closeCard();

  row = await find(page, highNo); await row.click(); await page.waitForTimeout(400);
  const g2 = await page.$eval('#dkSide .dkgal', f => ({ hero: f.querySelector('.hero img').getAttribute('src'), cap: f.querySelector('figcaption').textContent }));
  check('High site: close view (z16.6) with a gold pin, caption "the site"', g2.hero.includes('pin-s+e8c26a(') && g2.hero.includes(',16.6,0/') && /Satellite · the site/.test(g2.cap), g2.cap);

  await closeCard();
  if (areaNo) {
    row = await find(page, areaNo); await row.click(); await page.waitForTimeout(400);
    const ga = await page.$eval('#dkSide .dkgal', f => ({ hero: f.querySelector('.hero img').getAttribute('src'), cap: f.querySelector('figcaption').textContent }));
    check('Area: widest view (z14.3), no pin, caption says not the building\'s own spot', ga.hero.includes(',14.3,0/') && !ga.hero.includes('pin-') && /not the building's own spot/.test(ga.cap) && ga.cap.includes(m.sites[k(areaNo)][3]), ga.cap);
    await closeCard();
  }
  row = await find(page, both); await row.click(); await page.waitForTimeout(400);
  const g3 = await page.$eval('#dkSide .dkgal', f => ({ hero: f.querySelector('.hero img').getAttribute('src'), last: [...f.querySelectorAll('[data-dkph]')].pop()?.dataset.dkcap || '', cap: f.querySelector('figcaption').textContent }));
  check('card with photos: the developer\'s photo first', !/mapbox/.test(g3.hero) && /The developer's image/.test(g3.cap));
  check('card with photos: the satellite comes last in the strip', /^Satellite/.test(g3.last), g3.last);
  await page.click('#dkSide .strip button:last-child'); await page.waitForTimeout(200);
  const g4 = await page.$eval('#dkSide .dkgal', f => ({ hero: f.querySelector('.hero img').getAttribute('src'), cap: f.querySelector('figcaption').textContent }));
  check('choosing the satellite in the strip swaps picture and caption', /satellite-v9/.test(g4.hero) && /^Satellite/.test(g4.cap));
  await page.screenshot({ path: path.join(OUT, `sat-${DEV}-both.png`) });
  await ctx.close();

  // 3. Mapbox refuses: the card's gallery goes, the row falls back to initials
  ({ ctx, page } = await open('pk.test', 'fail'));
  row = await find(page, medNo); await page.waitForTimeout(800);
  check('Mapbox fails: the row shows initials', await row.$eval('.dkph', e => e.classList.contains('no') && !e.querySelector('img')));
  await row.click(); await page.waitForTimeout(1200);
  check('Mapbox fails: no empty picture in the card', (await page.$$('#dkSide .dkgal')).length === 0);
  await ctx.close();

  await browser.close();
  for (const f of fails) console.log('FAIL', f);
  for (const e of errors) console.log('ERR', e);
  console.log(`${DEV}: ${ok.length} passed, ${fails.length} failed, ${errors.length} page errors`);
  process.exit(fails.length || errors.length ? 1 : 0);
})();
