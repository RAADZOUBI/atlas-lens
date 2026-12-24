// Screenshots of the base on a desktop, an iPad and a phone, with a check for page errors.
// Not part of "npm test": it needs Playwright and Chrome on the machine.
//
//   NODE_PATH=<where playwright is> node tests/shots.mjs http://127.0.0.1:5055 tests/shots
//
// It signs in with the local test passwords below, so it is only for a local server whose logins
// were set with them (SHOTS_SETUP_KEY lets it run the first set-up itself).

import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.argv[2] || 'http://127.0.0.1:5055';
const OUT = path.resolve(process.argv[3] || 'tests/shots');
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(BASE)) throw new Error('shots.mjs only runs against a local server');
const KEY = process.env.SHOTS_SETUP_KEY || '';
const PW = { raed: 'local-raed-0001', sara: 'local-sara-0002', omar: 'local-omar-0003', dev: 'local-dev-00004', lina: 'local-lina-0005', james: 'local-james-006', noor: 'local-noor-0007' };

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
  await page.fill('input[name=username]', id);
  await page.fill('input[name=password]', PW[id]);
  await Promise.all([page.waitForURL((u) => !u.pathname.startsWith('/login')), page.click('button[type=submit]')]);
}

// 1. Before the set-up: the sign-in says so, and the set-up page.
const status = await (await fetch(BASE + '/api/setup')).json();
if (status.open) {
  await open('desk', async (page) => {
    await page.goto(BASE + '/login');
    await page.waitForSelector('.msg.note');
    await shot(page, '01-signin-before-setup-desk');
    await page.goto(BASE + '/setup');
    await page.waitForSelector('.rows');
    await shot(page, '02-setup-desk');
  }, 'setup');
  await open('phone', async (page) => {
    await page.goto(BASE + '/setup');
    await page.waitForSelector('.rows');
    await page.screenshot({ path: path.join(OUT, '02-setup-phone.png'), fullPage: true });
  }, 'setup');
  if (!KEY) throw new Error('the set-up is still open: give SHOTS_SETUP_KEY to run it');
  await open('desk', async (page) => {
    await page.goto(BASE + '/setup');
    await page.waitForSelector('.rows');
    await page.fill('.gate-card > form > label.fld input, .gate-card label.fld input', KEY);
    const inputs = page.locator('.row input');
    const ids = status.people.map((p) => p.id);
    for (let i = 0; i < ids.length; i++) await inputs.nth(i).fill(PW[ids[i]]);
    await Promise.all([page.waitForURL(/\/login\?ready=1/), page.click('button[type=submit]')]);
    await shot(page, '03-signin-after-setup-desk');
  }, 'setup');
}

// 2. The sign-in, and a wrong password.
for (const size of ['desk', 'phone'])
  await open(size, async (page) => {
    await page.goto(BASE + '/login');
    await page.waitForSelector('.gate-card');
    await shot(page, `04-signin-${size}`);
    if (size === 'desk') {
      await page.fill('input[name=username]', 'raed');
      await page.fill('input[name=password]', 'not-the-password');
      await page.click('button[type=submit]');
      await page.waitForSelector('.msg.bad');
      await shot(page, '05-signin-wrong-desk');
    }
  }, 'sign-in');

// 3. The CEO: Desk, Studio, Lens, Settings on every size.
for (const size of Object.keys(SIZES))
  await open(size, async (page) => {
    await signIn(page, 'raed');
    await page.waitForSelector('.desk-main');
    if (!page.url().endsWith('/desk')) problems.push(`the CEO landed on ${page.url()}, not the Desk`);
    await shot(page, `10-desk-today-${size}`);
    if (size === 'desk') {
      await page.click('.pm-btn');
      await page.waitForSelector('.pm-pop');
      await shot(page, '11-person-menu-desk');
      await page.keyboard.press('Escape');
    }
    // the menu: Desk → HQ (rail) → Studio → Lens → back
    if (size === 'phone') await page.click('.desk-tabs a:has-text("HQ")');
    else await page.click('nav[aria-label^="Desk"] >> visible=true >> a:has-text("HQ")');
    await page.waitForURL(/\/desk\/hq$/);
    await shot(page, `12-desk-hq-${size}`);
    if (size === 'phone') {
      await page.click('.desk-tabs a:has-text("More")');
      await page.waitForSelector('.desk-more:not([hidden])');
      await shot(page, '13-desk-more-phone');
    }
    await page.click('nav[aria-label="Atlas moods"] a:has-text("Studio")');
    await page.waitForURL(/\/studio$/);
    await page.waitForSelector('.wb-grid');
    await shot(page, `20-studio-${size}`);
    if (size !== 'desk') await page.screenshot({ path: path.join(OUT, `20-studio-${size}-full.png`), fullPage: true });
    await page.click('nav[aria-label="Atlas moods"] a:has-text("Lens")');
    await page.waitForURL(/\/lens$/);
    const frame = page.frameLocator('iframe.lens-frame');
    await frame.locator('body').waitFor();
    await page.waitForTimeout(2500);
    // The Lens's own page is in the frame, whole, and it reads its files from this site.
    const inside = page.frames().find((f) => f.url().includes('/lens-app/'));
    const facts = await inside.evaluate(async () => ({
      title: document.title,
      scripts: document.scripts.length,
      manifest: await fetch('data/engine/engine-manifest.json').then((r) => r.status),
      placeholder: document.documentElement.innerHTML.includes('%%MAPBOX_' + 'TOKEN%%'),
    }));
    if (facts.manifest !== 200) problems.push(`the Lens could not read its files from this site (${facts.manifest})`);
    if (size === 'desk') console.log('the Lens inside the frame:', JSON.stringify(facts));
    await shot(page, `30-lens-${size}`);
    await page.click('nav[aria-label="Atlas moods"] a:has-text("Desk")');
    await page.waitForURL(/\/desk$/);
    await page.goto(BASE + '/settings');
    await page.waitForSelector('.files');
    await page.screenshot({ path: path.join(OUT, `40-settings-${size}.png`), fullPage: true });
    if (size === 'desk') {
      await page.click('button:has-text("Reset the demo")');
      await page.waitForSelector('[role=alertdialog]');
      await page.locator('[aria-label="The demo"]').screenshot({ path: path.join(OUT, '41-settings-reset-ask.png') });
      await page.click('button:has-text("Keep it")');
      // still signed in after a reload
      await page.reload();
      await page.waitForSelector('.files');
    }
  }, 'ceo');

// 4. An agent: no Desk in the menu, and the Desk's address leads to the Studio.
for (const size of ['desk', 'phone'])
  await open(size, async (page) => {
    await signIn(page, 'sara');
    await page.waitForSelector('.wb-grid');
    if (!page.url().endsWith('/studio')) problems.push(`an agent landed on ${page.url()}, not the Studio`);
    const moods = await page.locator('nav[aria-label="Atlas moods"] a').allTextContents();
    if (moods.join(',') !== 'Lens,Studio') problems.push(`an agent's menu shows ${moods.join(',')}`);
    await shot(page, `50-agent-studio-${size}`);
    await page.goto(BASE + '/desk');
    await page.waitForURL(/\/studio$/);
    await page.goto(BASE + '/settings');
    await page.waitForSelector('.set-card');
    const cards = await page.locator('.set-card h2').allTextContents();
    if (cards.join(',') !== 'Your password') problems.push(`an agent's settings show ${cards.join(',')}`);
    if (size === 'desk') await shot(page, '51-agent-settings-desk');
    // signing out really ends it
    await page.click('.pm-btn');
    await Promise.all([page.waitForURL(/\/login/), page.click('.pm-item:has-text("Sign out")')]);
    await page.goto(BASE + '/studio');
    await page.waitForURL(/\/login/);
  }, 'agent');

await browser.close();
console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'no page errors, nothing sticks out');
console.log('screenshots in', OUT);
process.exit(problems.length ? 1 : 0);
