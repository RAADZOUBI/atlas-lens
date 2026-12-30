// Screenshots of the base on a desktop, an iPad and a phone, with a check for page errors.
// Not part of "npm test": it needs Playwright and Chrome on the machine.
//
//   NODE_PATH=<where playwright is> node tests/shots.mjs http://127.0.0.1:5055 tests/shots
//
// It signs in with the starting PIN, so it is only for a fresh local server.

import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.argv[2] || 'http://127.0.0.1:5055';
const OUT = path.resolve(process.argv[3] || 'tests/shots');
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(BASE)) throw new Error('shots.mjs only runs against a local server');
const PIN = JSON.parse(fs.readFileSync(new URL('../server/seed/story.json', import.meta.url), 'utf8')).start_pin;

const SIZES = {
  desk: { width: 1440, height: 900 },
  ipad: { width: 1024, height: 768 },
  ipadp: { width: 820, height: 1180 },
  phone: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};

fs.mkdirSync(OUT, { recursive: true });
const problems = [];
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });

async function open(size, fn, label) {
  const { isMobile, hasTouch, deviceScaleFactor, ...viewport } = SIZES[size];
  const ctx = await browser.newContext({ viewport, isMobile, hasTouch, deviceScaleFactor: deviceScaleFactor || 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`${label} [${size}] page error: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    // The Lens inside the frame reaches for its film, fonts and map on other hosts; a test machine has no way out.
    if (/net::ERR_|Failed to load resource/.test(t)) return;
    problems.push(`${label} [${size}] console: ${t}`);
  });
  page.on('response', (r) => {
    const u = r.url();
    if (u.startsWith(BASE) && r.status() >= 400 && !/\/api\/(portal|auth\/login)$/.test(u)) problems.push(`${label} [${size}] ${r.status()} ${u.replace(BASE, '')}`);
  });
  try {
    await fn(page, ctx);
  } finally {
    await ctx.close();
  }
}

const shot = async (page, name) => {
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT, name + '.png') });
  // Nothing may stick out sideways.
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (over > 1) problems.push(`${name}: the page is ${over}px wider than the screen`);
};

async function signIn(page, id) {
  await page.goto(BASE + '/login');
  await page.click(`.who-btn:has-text("${id === 'raed' ? 'Raed' : 'Sara M.'}")`);
  // the fourth digit signs in by itself
  await Promise.all([page.waitForURL((u) => !u.pathname.startsWith('/login')), page.locator('input[name=pin]').pressSequentially(PIN)]);
}
const DESK = ['', '/today', '/hq', '/buyers', '/buyers/layla', '/buyers/fatima', '/buyers/mei', '/replies', '/deals', '/deals/d04', '/calendar', '/team', '/licences', '/finance', '/listings', '/market', '/buildings', '/compare', '/watchlist', '/news', '/building/ATL-B-thrr77fbg', '/building/ATL-B-thrr7kzmu', '/building/ATL-B-thrr7mn2k', '/developer', '/calc', '/plan', '/integrations', '/dashrooms', '/import', '/engine', '/alerts'];
const STUDIO = ['', '/building/ATL-B-thrr7kzmu', '/create', '/create?buyer=layla&home=ATL-B-thrr77fbg', '/library', '/calculators', '/pack', '/posts', '/posts/open', '/reel', '/brochure', '/text', '/brief', '/pix', '/pix/home', '/photos', '/calculators/plan', '/calculators/earn', '/kit', '/ready', '/ask'];
const file = (u) => u.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home';
for (const size of Object.keys(SIZES))
  await open(size, async (page) => {
    await signIn(page, 'raed');
    for (const u of ['/lens', ...DESK.map((x) => '/desk' + x), ...STUDIO.map((x) => '/studio' + x), '/settings']) {
      await page.goto(BASE + u);
      await page.waitForFunction(() => !/Opening/.test(document.querySelector('.wait')?.textContent ?? ''), null, { timeout: 8000 }).catch(() => problems.push(`${u} [${size}] is still opening after 8 seconds`));
      await page.waitForTimeout(500);
      await shot(page, `${file(u)}-${size}`);
    }
  }, 'ceo');
await open('desk', async (page) => {
  await signIn(page, 'sara');
  if (!page.url().endsWith('/studio')) problems.push(`an agent landed on ${page.url()}, not the Studio`);
  await shot(page, 'agent-studio');
}, 'agent');

await browser.close();
console.log(problems.length ? 'PROBLEMS\n' + problems.join('\n') : 'no problems');
process.exit(problems.length ? 1 : 0);
