import { api } from '../lib/api';
import { copyText, type Deal } from '../lib/store';
import type { Ctx } from './Board';
import { give, pdf, shoot, zip } from './shot';
import { sums } from './sums';

// What every link and button on an approved board does. A rule names the board, the words on the button
// and what happens. Nothing is left dead: a part that is not built says so.

type El = HTMLElement;
type Rule = [boards: RegExp, words: RegExp, run: (c: Ctx, el: El, text: string) => void];

const flat = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, '');
// Everywhere on the page that says the same thing: the same line in a post's three sizes, on a cover, in a box.
const same = (P: El, t: string) => [...P.querySelectorAll<El>('[data-tk]')].filter((x) => flat(x.textContent) === flat(t) && !x.closest('nav'));
export const words = (el: Element | null): string => (el?.textContent || '').replace(/\s+/g, ' ').trim();
const label = (el: El): string => words(el) || el.getAttribute('aria-label') || (el as HTMLInputElement).placeholder || '';
const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
const CARD = 'article,section,.g-card,.w,.s-li,.fr-row,tr,li,.wb-r,aside';
const card = (el: El): El => (el.closest(CARD) as El) ?? el;
const titleOf = (el: El): string => {
  let c: El | null = card(el);
  for (let i = 0; c && i < 4; i++) {
    const h = c.querySelector('h1,h2,h3,b,strong');
    const t = words(h);
    if (t && t !== words(el)) return t;
    c = c.parentElement?.closest(CARD) as El | null;
  }
  return '';
};
const keyOf = (el: El): string => slug(titleOf(el)) + ':' + slug(label(el));

const PAST: [RegExp, string][] = [
  [/^approve and send|^approve/i, 'Approved'],
  [/^nudge/i, 'Nudged'],
  [/^remind/i, 'Reminder set'],
  [/^schedule/i, 'Scheduled'],
  [/^assign/i, 'Assigned'],
  [/^book/i, 'Booked'],
  [/^renew|^start/i, 'Started'],
  [/^do it/i, 'Done'],
  [/^connect/i, 'Asked for'],
  [/^share/i, 'Shared'],
  [/^brief/i, 'Briefed'],
  [/^applaud/i, 'Applauded'],
  [/^accept|^yes/i, 'Accepted'],
  [/^message|^send|^chase|^review|^ask/i, 'Ready to send'],
  [/^log/i, 'Logged'],
  [/^add/i, 'Added'],
  [/^watch/i, 'Watching'],
];
const past = (t: string) => PAST.find(([re]) => re.test(t))?.[1] ?? 'Done';
const TICK = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M5 12l5 5 9-10"/></svg>';

function mark(el: El, t = past(label(el)), key = 'done:' + keyOf(el)): void {
  el.dataset.key = key;
  if (!el.dataset.was) el.dataset.was = el.innerHTML;
  el.innerHTML = TICK + ' ' + t;
  el.classList.add('is-done');
}
function unmark(el: El): void {
  if (el.dataset.was) el.innerHTML = el.dataset.was;
  delete el.dataset.was;
  el.classList.remove('is-done');
}

// The draft a button speaks of: the longest running text in its card.
function draftOf(el: El): string {
  const c = card(el);
  let best = '';
  c.querySelectorAll('p,.bub,blockquote,[data-draft],div,span').forEach((x) => {
    if (x.children.length > 2) return;
    const t = words(x);
    if (/(Good (morning|afternoon)|Hi |Dear |Hello)/.test(t) && t.length > best.length) best = t;
  });
  return best;
}
const wa = (t: string) => 'https://wa.me/?text=' + encodeURIComponent(t);

// Pieces as files, made in the browser.
const real = (x: El): El => (x.firstElementChild?.firstElementChild as El) ?? x;
async function busy(c: Ctx, f: () => Promise<void>): Promise<void> {
  c.say('Making the files. It takes a few seconds.');
  try {
    await f();
    c.say('Downloaded.');
  } catch {
    c.say('This browser could not make the files. Chrome on a computer can.');
  }
}
const at = (c: Ctx, q: string) => [...c.page.querySelectorAll<El>('.pk-at')].map(real).filter((x) => x.matches(q));
const name = (x: El, i: number) => String(i + 1).padStart(2, '0') + '-' + (slug(x.getAttribute('aria-label') ?? '') || (x.matches('.pk-reel') ? 'reel-cover' : x.matches('.s45') ? 'post-feed' : x.matches('.s11') ? 'post-square' : x.matches('.s916') ? 'post-story' : x.matches('.pk-txt') ? 'listing-text' : x.matches('.pk-plan') ? 'payment-plan' : x.matches('.pk-pix') ? 'pix-rooms' : x.matches('.pk-3d') ? 'photo' : 'page'));
const pages = (c: Ctx, q: string, file_: string, w: number) =>
  busy(c, async () => {
    const all = at(c, q).slice(0, 1);
    const p = [];
    for (const x of all) p.push(await shoot(c.root, x, w, 'image/jpeg'));
    give(await pdf(p), file_ + '.pdf');
  });
const brochure = (c: Ctx) =>
  busy(c, async () => {
    // The five pages stand once in the strip, in their order.
    const all = at(c, '.bo');
    const by = new Map<string, El>();
    for (const n of ['Cover, the picture fills the page', 'The home', 'The rooms', 'Around it', 'How you pay']) {
      const x = all.find((y) => (y.getAttribute('aria-label') ?? '').startsWith(n.slice(0, 12)));
      if (x) by.set(n, x);
    }
    const p = [];
    for (const x of by.values()) p.push(await shoot(c.root, x, 1240, 'image/jpeg'));
    give(await pdf(p), 'creek-waters-2-brochure.pdf');
  });
const pieceFiles = (c: Ctx) =>
  busy(c, async () => {
    const reel = /^Reel/.test(c.name);
    let list = at(c, reel ? '.rl' : '.pk-post');
    if (c.name === 'PostOpen') list = list.slice(0, 3);
    else if (c.name === 'PostWall') list = list.slice(8, 11);
    else list = list.filter((x) => x.matches('.st')).slice(0, 8);
    const out: { name: string; body: Blob }[] = [];
    for (const [i, x] of list.entries()) out.push({ name: (reel ? name(x, i) : ['01-feed-4x5', '02-' + (c.name === 'PostWall' ? 'square' : 'story'), '03-' + (c.name === 'PostWall' ? 'story' : 'square')][i]) + '.png', body: (await shoot(c.root, x, 1080)).blob });
    give(await zip(out), reel ? 'creek-waters-2-reel-scenes.zip' : 'creek-waters-2-post.zip');
  });
const pack = (c: Ctx) =>
  busy(c, async () => {
    // Public pieces need the CEO's OK, so an agent's folder leaves them out.
    const list = [...c.page.querySelectorAll<El>('.pk-at')].map(real).filter((x) => c.ceo || !x.matches('.pk-reel,.pk-post'));
    const out: { name: string; body: Blob | string }[] = [];
    const a4 = list.filter((x) => x.matches('.pk-a4'));
    const pg = [];
    for (const x of a4) pg.push(await shoot(c.root, x, 1240, 'image/jpeg'));
    if (pg.length) out.push({ name: 'brochure.pdf', body: await pdf(pg) });
    for (const [i, x] of list.filter((y) => !y.matches('.pk-a4,.pk-txt')).entries()) out.push({ name: name(x, i) + '.png', body: (await shoot(c.root, x, 1080)).blob });
    out.push({ name: 'listing-text.txt', body: LISTING_TEXT });
    give(await zip(out), 'creek-waters-2-pack.zip');
    if (!c.ceo) c.say('The post and the reel are left out: they need the CEO’s OK first.');
  });

function done(c: Ctx, el: El, msg?: string, opts: { wa?: boolean; as?: string } = {}): void {
  if (el.classList.contains('is-done')) return;
  const t = label(el);
  const key = 'done:' + keyOf(el);
  const about = titleOf(el);
  c.save(key, opts.as ?? past(t), (opts.as ?? past(t)) + (about ? ': ' + about : ''));
  mark(el, opts.as, key);
  badges(c);
  const text = opts.wa ? draftOf(el) : '';
  if (msg === '') return;
  c.say(msg ?? (opts.wa ? 'Approved. Nothing leaves Atlas by itself: send it from your own WhatsApp.' : 'Saved in the Desk.'), text
    ? { label: 'Open WhatsApp', href: wa(text) }
    : { label: 'Undo', run: () => { c.save(key, null); unmark(el); badges(c); } });
}
function putAway(c: Ctx, el: El, why: string, whole?: El): void {
  const box = whole ?? (el.closest('article,.s-li,.g-card,section') as El) ?? card(el);
  const key = 'away:' + slug(titleOf(box) || label(el));
  const t = titleOf(el) || 'This one';
  const row = document.createElement('div');
  row.className = 'undo-row';
  row.innerHTML = `<span></span><button type="button" data-own="1">Bring it back</button>`;
  (row.firstChild as El).textContent = `${t}: ${why}.`;
  row.querySelector('button')!.addEventListener('click', () => {
    c.save(key, null);
    box.hidden = false;
    row.remove();
  });
  box.hidden = true;
  box.after(row);
  c.save(key, why, `${why}: ${t}`);
}
function edit(c: Ctx, el: El): void {
  const on = el.dataset.editing === '1';
  const box = card(el);
  if (on) {
    const t = box.querySelector<El>('[contenteditable="true"]');
    if (t) {
      t.removeAttribute('contenteditable');
      c.save('text:' + (t.dataset.tk ?? ''), words(t), 'Words changed: ' + titleOf(el));
    }
    el.dataset.editing = '';
    unmark(el);
    c.say('Your words are saved.');
    return;
  }
  const t = longest(box);
  if (!t) return c.say('There are no words to change here.');
  if (!el.dataset.was) el.dataset.was = el.innerHTML;
  t.setAttribute('contenteditable', 'true');
  t.focus();
  el.dataset.editing = '1';
  el.innerHTML = TICK + ' Save the words';
}
const longest = (box: El): El | null => {
  let best: El | null = null;
  box.querySelectorAll<El>('[data-tk]').forEach((x) => {
    if (!best || words(x).length > words(best).length) best = x;
  });
  return best;
};

function badges(c: Ctx): void {
  // The count beside "Approvals" follows what is still open.
  c.root.querySelectorAll<El>('section').forEach((s) => {
    const h = words(s.querySelector('h2'));
    if (!/^Approvals/.test(h)) return;
    const left = [...s.querySelectorAll('button')].filter((b) => /^Approve$/.test(words(b))).length;
    const n = [...s.querySelectorAll<El>('span')].find((x) => /^\d$/.test(words(x)));
    if (n) {
      n.textContent = String(left);
      n.hidden = left === 0;
    }
  });
}

// Which button of a row is on.
function press(el: El): void {
  const attr = ['aria-pressed', 'aria-selected', 'aria-current'].find((a) => el.hasAttribute(a));
  const row = (el.closest('[role="group"],[role="tablist"],.seg,.chips,.vcs,.frow,.byctl') as El) ?? el.parentElement;
  if (!row || !attr) return;
  row.querySelectorAll<El>(`[${attr}]`).forEach((b) => b.setAttribute(attr, String(b === el)));
}
const filterCards = (cards: Iterable<Element>, keep: (t: string, el: El) => boolean): number => {
  let n = 0;
  for (const x of cards) {
    const ok = keep(words(x), x as El);
    (x as El).hidden = !ok;
    if (ok) n++;
  }
  return n;
};

// Whose or what a card is about: the first buyer, deal or building named on it.
export function whoIs(c: Ctx, text: string): { buyer?: string; deal?: Deal; building?: string } {
  const out: { buyer?: string; deal?: Deal; building?: string } = {};
  const t = text.replace(/\u00a0/g, ' ');
  let at = 1e9;
  for (const b of c.data?.buyers ?? []) {
    const i = t.indexOf(b.name);
    if (i >= 0 && i < at) {
      at = i;
      out.buyer = b.id;
    }
  }
  at = 1e9;
  for (const d of c.deals) {
    const nm = d.buyer_name ?? d.client_name;
    const i = nm ? t.indexOf(nm) : -1;
    if (i >= 0 && i < at) {
      at = i;
      out.deal = d;
    }
  }
  let len = 0;
  const low = t.toLowerCase();
  for (const b of c.data?.buildings ?? [])
    for (const nm of [b.name, b.short])
      if (nm.length > 4 && nm.length > len && low.includes(nm.toLowerCase())) {
        len = nm.length;
        out.building = b.key;
      }
  return out;
}
const building = (c: Ctx, text: string): string | undefined => whoIs(c, text.replace(/Cove II (B|Bldg ?)(\d+)/, 'Cove II Building $2').replace('Dubai Creek Residence', 'Creek Residence').replace('Magnolia 1', '- Magnolia 1').replace('- - ', '- ')).building;

const S = {
  soon: (what: string) => (c: Ctx) => c.say(what),
  to: (path: string) => (c: Ctx) => c.go(path),
  dlg: (d: string, arg?: unknown) => (c: Ctx, el: El) => c.open(d, arg ?? titleOf(el)),
};
const any = /./;
const onlyDec = 'The demo’s story holds December only, so the other periods stay closed.';

const DESK: Rule[] = [
  // the parts of the Desk
  [any, /^Overview$/, S.to('/desk/hq')],
  [any, /^Buyers \d+$|^Buyers$|^All buyers/, S.to('/desk/buyers')],
  [any, /^Deals \d+$|^Open in the pipeline$|^HQ$/, (c, _e, t) => c.go(t === 'HQ' ? '/desk/hq' : '/desk/deals')],
  [any, /^Calendar \d*$/, S.to('/desk/calendar')],
  [any, /^Team \d+$|^People \d+$|^All 6$/, S.to('/desk/team')],
  [any, /^Finance$/, S.to('/desk/finance')],
  [any, /^Licences/, S.to('/desk/licences')],
  [any, /^Our listings/, S.to('/desk/listings')],
  [any, /^The market( |$)/, S.to('/desk/market')],
  [/Shelf|Watch|Compare4/, /^Compare$/, S.to('/desk/compare')],
  [any, /^Watchlist/, S.to('/desk/watchlist')],
  [/Integ|Dash|Import/, /^Market 17$/, S.to('/desk/integrations')],
  [/Dash|Import/, /^Connected \d$/, S.to('/desk/integrations?show=connected')],
  [any, /^Dashrooms/, S.to('/desk/dashrooms')],
  [any, /^Import$/, S.to('/desk/import')],
  [any, /^Newsroom/, S.to('/desk/news')],
  [any, /^Phase$/, S.to('/desk/engine')],
  [any, /^Launches/, S.to('/desk/buildings?status=off-plan')],
  [/News2Desk/, /^Calendar$/, S.to('/desk/calendar')],

  // Today
  [/TodayFeed/, /^Morning brief$/, S.dlg('story')],
  [/TodayFeed/, /^Market$/, (c, el) => (el.tagName === 'A' ? c.go('/desk/news') : feed(c, el, /Buy calls|handovers|fit/))],
  [/TodayFeed/, /^2 ?Approvals$|^Approvals$/, (c) => scrollTo(c, 'Approvals')],
  [/TodayFeed/, /^3 ?Risks$|^Risks$/, S.to('/desk/hq')],
  [/TodayFeed/, /^(Dev R\.|Lina A\.|Omar K\.|Sara M\.|Noor S\.|James P\.)$/, S.to('/desk/team')],
  [/TodayFeed/, /^For you$/, (c, el) => feed(c, el, any)],
  [/TodayFeed/, /^Needs me/, (c, el) => feed(c, el, /schedule|viewing|enquiries|signs|closed/)],
  [/TodayFeed/, /^Deals$/, (c, el) => feed(c, el, /closed|signs|viewing|schedule/)],
  [/TodayFeed/, /^Team$/, (c, el) => feed(c, el, /Dev R\.|enquiries/)],
  [/TodayFeed/, /^Deal$/, S.dlg('deal')],
  [/TodayFeed/, /^Mandate$/, S.dlg('listing')],
  [/TodayFeed/, /^Campaign$/, S.to('/studio/pack')],
  [/TodayFeed/, /^Presentation$/, S.to('/studio/create')],
  [/TodayFeed/, /^Open the pack$/, S.to('/studio/create?buyer=layla&home=The Cove II Building 10')],
  [/TodayFeed/, /^Send all 3 to Priya$/, S.to('/studio/create?buyer=priya&all=1')],
  [/TodayFeed/, /^See all 18 handovers$/, S.to('/desk/buildings?status=handover')],
  [/TodayFeed/, /^See the 13 new Buy calls$/, S.to('/desk/engine')],
  [/TodayFeed/, /^See the facts$/, (c) => c.go('/desk/building/' + (building(c, 'One by Binghatti') ?? ''))],
  [/TodayFeed/, /^Send Zaid the brochure$/, S.to('/studio/brochure')],
  [/TodayFeed/, /^Open HQ$/, S.to('/desk/hq')],
  [/TodayFeed/, /^All$/, S.to('/desk/alerts')],
  [/TodayFeed/, /^14:00/, S.to('/desk/calendar')],
  [/TodayFeed/, /^Comment$/, S.dlg('note')],
  [/TodayFeed/, /^Message the owner$/, S.dlg('message', { to: 'the owner of The Cove II Building 10', text: 'Good morning. We have a viewing of The Cove II Building 10 today at 16:30. Would you be open to an offer below AED 2.95M? If so, tell me the lowest price you would look at, and I will come back to you this evening.' })],
  [/TodayFeed/, /^Message Hana and Fatima$/, S.dlg('message', { to: 'Hana R. and Fatima Z.', text: 'Hello, a short update on your home. The handover date filed for the project was 15 December, and it has passed. We are asking the developer for the new date and will write to you by Monday. Nothing is needed from you now.' })],

  // the brief as a story
  [/StoryBrief/, /^Close/, S.dlg('close')],
  [/StoryBrief/, /^Send to the team$/, (c, el) => done(c, el, 'Saved in the Desk’s log for the team.')],

  // HQ
  [any, /^(December|Quarter|Year|Since listed|30 days|Month|Day|Week)$/, (c, el, t) => (/December|Since listed|Week/.test(t) ? press(el) : c.say(/Day|Month/.test(t) ? 'The demo’s calendar holds this week. Day and month come with your own calendar.' : t === '30 days' ? 'The demo counts since each listing went live.' : onlyDec))],
  [/HQFeed|BuyerList/, /^CEO$/, (_c, el) => press(el)],
  [/HQFeed|BuyerList/, /^(Manager|Agent)$/, (c, _el, t) => c.say(t === 'Agent' ? 'Sign in as an agent to see an agent’s view: each one sees only their own buyers.' : 'The demo agency has no manager login.')],
  [/HQFeed/, /^Open records$/, S.to('/desk/deals')],
  [/HQFeed/, /^Edit widgets$/, (c, el) => widgets(c, el)],
  [/HQFeed/, /^Close$/, (_c, el) => { (el.closest('aside') as El).hidden = true; }],
  [any, /^Nudge/, (c, el) => {
    if (/all/i.test(words(el))) c.root.querySelectorAll<El>('button').forEach((b) => /^Nudge$/.test(words(b)) && (c.save('done:' + keyOf(b), true, 'Nudged: ' + titleOf(b)), mark(b, 'Nudged')));
    done(c, el, 'Written in the Desk’s log for the owner of the deal.');
  }],
  [any, /^Connect accounting$/, S.to('/desk/integrations')],
  [any, /^Add office number$|^Add the ORN$/, S.dlg('office')],

  // buyers
  [any, /^New buyer/, S.dlg('buyer')],
  [/BuyerList/, /^Send to Omar and James$/, (c, el) => done(c, el, 'Written in the Desk’s log for Omar K. and James P.')],
  [any, /^On the map$|^On the Lens$/, S.to('/lens')],
  [/BuyerList/, /^(All|Looking|Clients|A\.file under half|Blocked) \d$/, (c, el, t) => {
    press(el);
    filterCards(c.root.querySelectorAll('a.g-card,a.w,main a[href="#"]:not([role="tab"])'), (x) => !/A\.file \d/.test(x) || (/^All/.test(t) ? true : /^Looking/.test(t) ? !/Client A\.file|SPA signed/.test(x) : /^Clients/.test(t) ? /SPA signed/.test(x) : /^Blocked/.test(t) ? /blocker/.test(x) : Number(x.match(/A\.file (\d+)%/)?.[1] ?? 100) < 50));
  }],
  [/BuyerProfile/, /^‹$|^›$/, (c, _el, t) => { const o = (c.data?.buyers ?? []).map((b) => b.id); const i = o.indexOf('layla'); c.go('/desk/buyers/' + o[(i + (t === '›' ? 1 : -1) + o.length) % o.length]); }],
  [any, /^Ask Holmes/, S.dlg('holmes')],
  [any, /^Make (a|the) proposal$/, S.to('/studio/create?buyer=layla')],
  [any, /^Deal Room$/, (c) => c.go('/desk/deals/' + (c.deals.find((d) => d.buyer_id === 'layla')?.id ?? ''))],
  [/BuyerProfile/, /^Share profile$/, S.to('/studio/create?buyer=layla')],
  [/BuyerProfile/, /^Compare 3$/, S.to('/desk/compare')],
  [/BuyerProfile/, /^Send$/, (c, el) => c.go('/studio/create?buyer=layla&home=' + encodeURIComponent(titleOf(el)))],
  [/BuyerProfile/, /^Add to 16:30$/, (c, el) => done(c, el, 'Harbour Gate Tower 1 is added to today’s viewing.')],
  [/BuyerProfile/, /^All 14 touches$|^All 14$/, S.dlg('log', 'layla')],
  [/DealRoom/, /^All 14$/, S.dlg('log', 'layla')],
  [/BuyerProfile|HolmesPhone/, /^(Cold Read|Deep Dive|Blockers|Debrief)$/, (c, el, t) => { press(el); if (t !== 'Blockers') c.open('holmes', t); }],
  [/BuyerProfile|Holmes/, /^Use it$/, async (c, el) => { const q = words(card(el).querySelector('blockquote')) || [...card(el).querySelectorAll('*')].map(words).filter((x) => /^“/.test(x)).sort((a, b) => b.length - a.length)[0] || ''; await copyText(q.replace(/[“”]/g, '')); c.say('The words are copied, ready to paste.'); }],
  [/BuyerProfile/, /^Other blockers$/, S.dlg('blockers')],
  [any, /^Voice note$|^Hold to talk$|^Say it$/, S.soon('Voice needs the AI key. Until then, type it.')],
  [any, /^Open the building profile$|^Open the building$/, (c) => c.go('/desk/building/' + (building(c, 'The Cove II Building 10') ?? ''))],
  [/BuyerProfile/, /^(Affordability|Mortgage|Fees)$/, S.to('/desk/calc')],
  [/HolmesPhone/, /^‹$/, S.dlg('close')],
  [/HolmesPhone/, /^Show the script$/, S.dlg('blockers')],

  // clients and replies
  [/Client360|ClientPhone/, /^Send both replies$/, (c, el) => { c.root.querySelectorAll<El>('button').forEach((b) => /^Approve and send$/.test(words(b)) && (c.save('done:' + keyOf(b), true), mark(b, 'Approved'))); done(c, el, 'Both are approved. Send them from your own WhatsApp.', { as: 'Both approved' }); }],
  [/Client/, /^Call/, S.soon('Her number is not in the demo’s data, so there is nothing to call.')],
  [/Client360/, /^Her portfolio page$/, S.to('/studio/create?buyer=fatima')],
  [/Client/, /^Open the project$/, (c) => c.go('/desk/building/' + (building(c, 'Sapphire 32') ?? ''))],
  [/Client/, /^Send the update$|^Send the schedule$/, (c, el) => done(c, el, undefined, { wa: true })],
  [any, /^Open Client 360$/, S.to('/desk/buyers/fatima')],
  [/RepliesInbox/, /^Replies/, (_c, el) => press(el)],
  [/RepliesInbox/, /^Moments/, S.to('/desk/buyers/fatima')],
  [/RepliesInbox/, /^Tone and rules$/, S.dlg('rules')],
  [/RepliesInbox/, /^Review all 6$/, (c) => { c.root.querySelector<El>('[data-reply]')?.click(); }],
  [/RepliesInbox/, /^Shorter$/, (c) => shorten(c)],
  [/RepliesInbox/, /^In Arabic$/, S.soon('English only for now.')],
  [/RepliesInbox/, /^Skip$/, (c) => skip(c)],
  [any, /^Open replies|^Replies \d/, S.to('/desk/replies')],

  // deals
  [any, /^New deal$/, S.dlg('deal')],
  [/DealsBoard/, /^Board$/, (_c, el) => press(el)],
  [/DealsBoard/, /^List$/, S.to('/desk/deals?view=list')],
  [/DealsBoard/, /^Calendar$/, S.to('/desk/calendar')],
  [/DealsBoard|DealsPhone/, /^Open the 4$|^Quiet \d$/, (c, el) => { press(el); filterCards(c.root.querySelectorAll('a[href="#"]:not([role="tab"])'), (x) => /quiet/.test(x) || !/AED/.test(x)); }],
  [/DealsBoard|DealsPhone/, /^Late \d$/, (c, el) => { press(el); filterCards(c.root.querySelectorAll('a[href="#"]:not([role="tab"])'), (x) => /late/.test(x) || !/AED/.test(x)); }],
  [/DealsBoard|DealsPhone/, /^All \d+$/, (c, el) => { press(el); filterCards(c.root.querySelectorAll('a[href="#"]:not([role="tab"])'), () => true); }],
  [/DealsBoard|DealsPhone/, /^(Omar|Sara|Lina|James|Dev|Noor)$/, (c, el, t) => { press(el); filterCards(c.root.querySelectorAll('a[href="#"]:not([role="tab"])'), (x, e) => !/AED/.test(x) || !!e.querySelector(`img[alt*="${t} "]`)); }],
  [/DealRoom/, /^Offer letter$|^Draft the offer letter/, S.dlg('letter')],
  [/DealRoom/, /^Log a (call|counter-offer)$/, S.dlg('note')],
  [/DealRoom/, /^Share with Layla$/, S.to('/studio/create?buyer=layla&home=The Cove II Building 10')],
  [/DealRoom/, /^Open the buyer$/, S.to('/desk/buyers/layla')],
  [/DealRoom/, /^Add$/, S.dlg('file')],
  [any, /^Deals$/, S.to('/desk/deals')],

  // calendar and tasks
  [/CalDesk|CalPhone/, /^Google Calendar/, S.to('/desk/integrations')],
  [/CalDesk/, /^Open the 3 late$/, (c) => scrollTo(c, 'Tasks')],
  [any, /^Add a task$/, S.dlg('task')],
  [/CalDesk|CalPhone/, /^Send draft$/, (c, el) => (/pack/.test(words(card(el))) || /Layla/.test(near(el)) ? c.go('/studio/create?buyer=layla&home=The Cove II Building 10') : c.go('/desk/replies'))],
  [/CalDesk/, /^(Call|Book|Send)$/, (c, el) => done(c, el)],

  // team, finance, licences
  [/TeamDesk|TeamPhone/, /^Set targets$/, S.dlg('targets')],
  [/TeamDesk|TeamPhone/, /^Open James’s notes$/, (c) => scrollTo(c, 'James P.')],
  [/Finance/, /^Export for the accountant$/, (c) => { csv(c, 'atlas-finance-december.csv'); }],
  [/Finance/, /^Review both$/, (c) => scrollTo(c, 'Invoices and fees due')],
  [/Finance/, /^Call instead$/, S.soon('The developer’s number is not in the demo’s data.')],
  [/Lic/, /^Add a licence$/, S.dlg('licence')],
  [/Lic/, /^View$|^Add the permit$/, (c, el) => c.go('/desk/building/' + (building(c, words(el.closest('tr') ?? el.parentElement)) ?? ''))],

  // buildings, projects, developers
  [/Profile/, /^Market$/, S.to('/desk/market')],
  [/Profile/, /^Creek Island$/, S.to('/desk/buildings?area=Creek Island')],
  [/Profile/, /^Developers$|^All 21$/, S.to('/desk/buildings?area=Creek Island')],
  [/BuildingProfile/, /^← back/, S.to('/desk/buyers/layla')],
  [/ProjectProfile/, /^← back/, S.to('/desk/listings')],
  [/BuildingProfile/, /^Add to a Life Match$/, S.to('/studio/create?home=The Cove II Building 10')],
  [/ProjectProfile/, /^Add to a Life Match$/, S.to('/studio/create?home=Creek Waters 2 Tower')],
  [/Profile/, /^Compare$/, (c, _e) => c.go('/desk/compare?h=' + (building(c, words(c.root.querySelector('h1'))) ?? ''))],
  [/Profile/, /^Compare days$/, S.to('/desk/compare')],
  [/Profile/, /^Watch$/, (c, el) => { const k = building(c, words(c.root.querySelector('h1'))); if (k) c.save('watch:' + k, true, 'Watching ' + words(c.root.querySelector('h1'))); done(c, el, 'It is on your watchlist.', { as: 'Watching' }); }],
  [/BuildingProfile/, /^Share$/, S.to('/studio/building/ATL-B-thrr77fbg')],
  [/ProjectProfile/, /^Share$/, S.to('/studio/building/ATL-B-thrr7kzmu')],
  [/ProjectProfile/, /^Payment calculator$|^Rent against payments$/, S.to('/desk/plan')],
  [/BuildingProfile|ProjectProfile/, /^Open$/, S.to('/desk/developer')],

  // the stockyard
  [any, /^Add a listing$/, S.dlg('listing')],
  [any, /^Connect a portal$/, S.to('/desk/integrations')],
  [/Shelf/, /^All 8 ›$|^See all ›$|^All matches ›$|^All handovers ›$/, (c, el) => { const t = words(el.parentElement?.closest('section') ?? el.parentElement?.parentElement ?? el); c.go('/desk/buildings' + (/Handing/.test(t) ? '?status=handover' : /Priya/.test(t) ? '?area=JVC&status=off-plan' : /Ahmed/.test(t) ? '?area=Business Bay&status=ready' : /Khalid/.test(t) ? '?status=off-plan' : /Push now|Needs your/.test(t) ? '?ours=1' : '')); }],
  [/Shelf/, /^The market ›$/, S.to('/desk/market')],
  [/Shelf/, /^List view$|^All Dubai/, S.to('/desk/buildings')],
  [/Shelf/, /^Our 3 areas/, (_c, el) => press(el)],
  [/ShelfListings|ListingSheet/, /^Send to Khalid A\.$/, S.to('/studio/create?buyer=khalid&home=Creek Waters 2 Tower')],
  [/ShelfListings|ListingSheet/, /^Compare$/, S.to('/desk/compare?h=ATL-B-thrr7kzmu')],
  [/ShelfListings/, /^Close$/, (_c, el) => { (el.closest('aside') as El).hidden = true; }],
  [/Compare4/, /^For Layla H\.$/, S.to('/studio/create?buyer=layla')],
  [/Compare4/, /^Send as a PDF$/, S.to('/studio/create?buyer=layla&kind=comparison&all=3')],
  [/Compare4/, /^Make it a proposal$/, S.to('/studio/create?buyer=layla&all=3')],
  [/Compare4/, /^Ask Layla about the metro$/, S.dlg('message', { to: 'Layla H.', text: 'Hi Layla, one question before today: how important is a metro station within walking distance? It would change which of the three homes suits you best.' })],
  [/Compare4/, /^Find a seller$/, (c, el) => done(c, el, 'Written in the Desk: find a seller in this tower.')],
  [/Compare4/, /^Remove$/, (c, el) => {
    // Its column: the biggest box that holds this one button for taking out.
    let col: El = el;
    while (col.parentElement && col.parentElement.querySelectorAll('[aria-label="Remove"]').length === 1) col = col.parentElement;
    if (c.root.querySelectorAll<El>('[aria-label="Remove"]').length - c.root.querySelectorAll('[hidden] [aria-label="Remove"]').length <= 2) return c.say('Two homes are the least to compare.');
    col.hidden = true;
    c.say('Taken out of the comparison.', { label: 'Undo', run: () => { col.hidden = false; } });
  }],
  [/Watch2/, /^Watch a project$/, S.dlg('watch')],
  [/Watch2/, /^Brief Noor$/, (c, el) => done(c, el, 'Written in the Desk’s log for Noor S.')],

  // calculators
  [/CalcDesk/, /^Add to her proposal$|^Send to Layla$/, S.to('/studio/create?buyer=layla&home=The Cove II Building 10')],
  [/PlanDesk/, /^Add to his proposal$/, S.to('/studio/create?buyer=khalid&home=Creek Waters 2 Tower')],

  // integrations
  [/IntegDesk/, /^Connected \d$/, (c, el) => { press(el); integ(c, true); }],
  [/IntegDesk/, /^Search 17 integrations$/, (c, el) => finder(c, el)],
  [/IntegDesk/, /^Open$/, (c, el) => c.go(/Lens/.test(titleOf(el)) ? '/lens' : '/desk/engine')],
  [/IntegDesk/, /^Upload$/, S.dlg('upload')],
  [/IntegDesk|HQFeed|Finance/, /^Connect/, S.dlg('connect')],
  [/DashDesk/, /^(Portals|WhatsApp|Calendar|Money)$/, (c, _el, t) => c.go(t === 'Money' ? '/desk/finance' : t === 'Calendar' ? '/desk/calendar' : t === 'WhatsApp' ? '/desk/replies' : '/desk/dashrooms')],
  [/DashDesk/, /^Draft the price cut$/, S.dlg('message', { to: 'the owner of Creek Edge Tower 1', text: 'Good morning. Your home has had 2 enquiries in 64 days, and it is asked about 11% over the fair price of homes like it. At AED 2.75M to 2.80M it would stand where buyers are looking. Shall we change the price this week?' })],
  [/ImportDesk/, /^Download a template$/, (c) => { file('atlas-import-template.csv', 'date,building,unit,price_aed,buyer,phone,agent,agency_fee_pct,commission_split,notes\n'); c.say('The template is downloaded.'); }],
  [/ImportDesk/, /^Accept all 18/, (c, el) => { c.root.querySelectorAll<El>('button').forEach((b) => /^Yes$/.test(words(b)) && mark(b, 'Yes')); done(c, el, 'All 18 suggestions are accepted.'); }],
  [/ImportDesk/, /^Pick another$/, S.dlg('watch', 'pick')],
  [/ImportDesk/, /^Check the 18 first$/, (c) => scrollTo(c, '18 rows need a look')],
  [/ImportDesk/, /^Import 386 now$/, S.soon('This file is a sample, so nothing is imported. Your own file comes in the same way.')],
  [/ImportDesk/, /^Edit$/, S.soon('The columns are matched by name. Changing them comes with your own file.')],

  // the newsroom
  [/News2/, /^(Touches us|Our areas|Our developers|Our clients|All Dubai)/, (c, el, t) => { press(el); const arts = [...c.root.querySelectorAll('article')].slice(1); filterCards(arts.length ? arts : c.root.querySelectorAll('.nw'), (x) => (/^Touches|^All/.test(t) ? true : /areas/.test(t) ? /JVC|Business Bay|Creek/.test(x) : /developers/.test(t) ? /Emaar|Object 1|Binghatti/.test(x) : /Layla|Khalid|Priya|Ahmed|client/i.test(x))); }],
  [/News2/, /^Read/, (c, el) => { const t = titleOf(el); c.say('The article itself stays with its paper.', { label: 'Find it', href: 'https://www.google.com/search?q=' + encodeURIComponent(t) }); }],
  [/News2/, /^Send on WhatsApp$/, (c, el) => { const t = [...card(el).querySelectorAll('*')].map(words).filter((x) => /^Hi /.test(x)).sort((a, b) => a.length - b.length)[0] ?? ''; c.open('message', { to: 'Layla H.', text: t.replace(/ Draft by.*$/, '') }); }],
  [/News2/, /^2 drafts ready$/, S.to('/desk/replies')],
  [/News2/, /^Make a post in Studio$/, S.to('/studio/posts')],
  [/News2/, /^Alert rules$/, S.dlg('rules')],
  [/News2/, /^Connect a feed$/, S.dlg('connect')],

  // alerts
  [/AlertsPanel/, /^See everything in the feed$/, S.to('/desk')],
  [/AlertsPanel/, /^Mark all read$/, (c, el) => { c.root.querySelectorAll<El>('a').forEach((a) => a.querySelectorAll<El>('span').forEach((s) => { if (s.offsetWidth && s.offsetWidth < 12) s.style.visibility = 'hidden'; })); done(c, el, 'All read.'); }],
  [/AlertsPanel/, /^(All|Needs me|Deals|Market)$/, (c, el, t) => { press(el); filterCards([...c.root.querySelectorAll('a')].filter((a) => words(a).length > 40), (x) => t === 'All' || (t === 'Needs me' ? /late|missed|signs/.test(x) : t === 'Deals' ? /AED|offer|signs/.test(x) : /Buy calls|Engine/.test(x))); }],

  // the usual ones
  [any, /^More options$/, (c, el) => more(c, el)],
  [any, /^Snooze$/, (c, el) => putAway(c, el, 'put off until tomorrow')],
  [any, /^Edit$/, (c, el) => edit(c, el)],
  [any, /^Save the words$/, (c, el) => edit(c, el)],
  [any, /^Assign$/, S.dlg('assign')],
  [any, /^Approve and send$/, (c, el) => done(c, el, undefined, { wa: true })],
  [any, /^Approve$/, (c, el) => done(c, el, 'Approved, and written in the Desk.')],
  [any, /^Send invoice$/, (c, el) => done(c, el, 'Approved. The invoice goes from your accounting tool once it is connected.')],
  [any, /^(Send|Share|Brief|Remind|Book|Applaud|Renew|Start|Chase|Do it|Yes|Schedule|Add)\b/, (c, el) => done(c, el)],
  [any, /^Messages$/, S.to('/desk/replies')],
];

const near = (el: El): string => words(el.parentElement?.parentElement ?? null);
function scrollTo(c: Ctx, t: string): void {
  const h = [...c.root.querySelectorAll<El>('h2,h3,b')].find((x) => words(x).startsWith(t));
  const box = (h?.closest('section,article,.g-card,.w') as El | null) ?? h;
  if (!box) return;
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  box.animate([{ boxShadow: '0 0 0 3px rgba(182,168,255,.9)' }, { boxShadow: '0 0 0 3px rgba(182,168,255,0)' }], { duration: 1800, easing: 'ease-out' });
}
function feed(c: Ctx, el: El, re: RegExp): void {
  press(el);
  filterCards(c.root.querySelectorAll('article'), (_t, x) => re.test(x.getAttribute('aria-label') ?? ''));
}
function more(c: Ctx, el: El): void {
  c.root.querySelectorAll('.pop-menu').forEach((m) => m.remove());
  const box = (el.closest('article,section') as El) ?? card(el);
  box.style.position = 'relative';
  const m = document.createElement('div');
  m.className = 'pop-menu';
  m.style.cssText = 'right:14px;top:52px';
  for (const [t, run] of [
    ['Put it off until tomorrow', () => putAway(c, el, 'put off until tomorrow', box)],
    ['Not useful', () => putAway(c, el, 'taken off your feed', box)],
    ['Add a note', () => c.open('note', titleOf(el))],
  ] as [string, () => void][]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t;
    b.dataset.own = '1';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      m.remove();
      run();
    });
    m.append(b);
  }
  box.append(m);
}
function widgets(c: Ctx, el: El): void {
  c.root.querySelectorAll('.pop-menu').forEach((m) => m.remove());
  const m = document.createElement('div');
  m.className = 'pop-menu';
  m.style.cssText = 'right:0;top:44px';
  const host = el.parentElement as El;
  host.style.position = 'relative';
  c.root.querySelectorAll<El>('main section.w[aria-label], .hg section.w[aria-label]').forEach((w) => {
    const l = w.getAttribute('aria-label') as string;
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.own = '1';
    const say = () => (b.textContent = (w.hidden ? '○  ' : '●  ') + l);
    say();
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      w.hidden = !w.hidden;
      c.save('widget:' + slug(l), w.hidden ? 'off' : null);
      say();
    });
    m.append(b);
  });
  host.append(m);
}
function integ(c: Ctx, only: boolean): void {
  c.root.querySelectorAll<El>('section,.g-card,.w').forEach((x) => {
    const b = x.querySelector('button');
    if (!b || x.querySelectorAll('button').length > 1) return;
    x.hidden = only && !/Connected/.test(words(x));
  });
}
function finder(c: Ctx, el: El): void {
  const i = document.createElement('input');
  i.placeholder = 'Name of a tool';
  i.setAttribute('aria-label', 'Search integrations');
  i.style.cssText = 'height:38px;padding:0 16px;border-radius:999px;border:1px solid var(--acc2);background:var(--glass);color:var(--ink);font:inherit;outline:0;width:230px';
  el.replaceWith(i);
  i.focus();
  i.addEventListener('input', () => {
    const q = i.value.toLowerCase();
    c.root.querySelectorAll<El>('section,.g-card,.w,.in-c').forEach((x) => {
      if (x.querySelectorAll('button').length === 1 && words(x).length < 160) x.hidden = !!q && !words(x).toLowerCase().includes(q);
    });
  });
}
export function file(name: string, text: string, type = 'text/csv'): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function csv(c: Ctx, name: string): void {
  const q = (s: string) => '"' + s.replace(/"/g, '""') + '"';
  file(name, 'client,agent,home,price_aed,fee_2pct_aed,stage\n' + c.deals.map((d) => [d.buyer_name ?? d.client_name ?? '', d.agent_id, d.unit ?? '', String(d.price_aed ?? ''), String(Math.round(Number(d.price_aed ?? 0) * 0.02)), d.stage].map(q).join(',')).join('\n'));
  c.say('The deals and their fees are downloaded as a table.');
}

// The six replies that wait. The board shows the first; the others were only titles, so their words are here.
const REPLIES: { re: RegExp; ask?: string; text: string }[] = [
  { re: /Handover update/, text: '' },
  { re: /Payment schedule/, text: 'Good afternoon Fatima, as promised, here is the payment schedule for your one-bedroom at Sapphire 32. The developer has not handed over yet; we will confirm the new date by Monday.' },
  { re: /Viewing pack/, text: 'Hi Layla, here is The Cove II before we meet at 16:30. The page has the price, the fees and what is around the building. See you there. Sara' },
  { re: /3 off-plan/, text: 'Hi Priya, three off-plan homes in JVC fit what you asked for: Maison Elysee III, Sapphire 32 and Q Gardens Lofts 2. One of them may hand over late, and I say which on the page. Dev' },
  { re: /brochure/, text: 'Hi Zaid, thank you for your question about Maison Elysee III. Here is the brochure of the one-bedroom. When would be a good time for a short call?' },
  { re: /handover call/i, text: 'Good afternoon Hassan, a reminder of our call on Sunday at 15:00 about the handover of Zenith Tower J1. I will have the snagging list ready. Noor' },
];
function replies(c: Ctx): void {
  const items = [...c.root.querySelectorAll<El>('a')].filter((a) => /Why now/.test(words(a)));
  if (!items.length) return;
  const thread = [...c.root.querySelectorAll<El>('section')].find((s) => /When will I get my keys/.test(words(s)));
  const bub = thread && [...thread.querySelectorAll<El>('*')].filter((x) => /^Hi Fatima, a quick update/.test(words(x)))[0];
  const mine = bub?.querySelector<El>('[data-tk]') ?? bub;
  const head = thread?.querySelector<El>('b,h2');
  const first = mine?.firstChild?.nodeType === 3 ? mine : (mine ?? null);
  const orig = words(first).replace(/ ?draft · not sent$/, '');
  items.forEach((a, i) => {
    a.dataset.reply = String(i);
    a.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      items.forEach((x) => { x.style.background = ''; x.style.boxShadow = ''; });
      a.style.background = 'var(--lens-home-soft)';
      a.style.boxShadow = 'inset 0 0 0 1px var(--lens-home)';
      const r = REPLIES.find((q) => q.re.test(words(a)));
      if (first) first.textContent = r?.text || orig;
      if (head) head.textContent = words(a.querySelector('b')) || words(a).slice(0, 10);
      if (thread) {
        const facts = [...thread.querySelectorAll<El>('div,section')].filter((x) => /^FACTS IN THE MESSAGE/i.test(words(x)) && x.children.length <= 8)[0];
        if (facts) facts.style.visibility = i ? 'hidden' : '';
        const q = [...thread.querySelectorAll<El>('*')].filter((x) => /^When will I get my keys/.test(words(x)))[0];
        if (q) q.style.visibility = i ? 'hidden' : '';
        thread.querySelectorAll<El>('button').forEach((b) => b.classList.contains('is-done') && unmark(b));
      }
    });
  });
}
function shorten(c: Ctx): void {
  const t = [...c.root.querySelectorAll<El>('[data-tk]')].filter((x) => words(x).length > 90).sort((a, b) => words(b).length - words(a).length)[0];
  if (!t) return;
  const s = words(t).split(/(?<=[.?!])\s+/);
  if (s.length < 3) return c.say('It is already short.');
  t.textContent = [s[0], ...s.slice(2, s.length - 1).slice(0, 1), s[s.length - 1]].join(' ');
  c.say('Shorter: the facts stayed, a sentence went.');
}
function skip(c: Ctx): void {
  const items = [...c.root.querySelectorAll<El>('[data-reply]')].filter((x) => !x.hidden);
  const on = items.find((x) => x.style.boxShadow) ?? items[0];
  const next = items[items.indexOf(on) + 1];
  if (!on) return;
  on.hidden = true;
  c.save('away:' + slug(words(on).slice(0, 60)), 'skipped', 'Skipped: ' + words(on.querySelector('b')));
  (next ?? items[0])?.click();
  c.say('Skipped. It stays in the Desk’s log.');
}

// --- the Studio's boards ----------------------------------------------------------------------------

const W = '/studio';
const STUDIO: Rule[] = [
  [any, /^Put it in his proposal$/, S.to(W + '/create?buyer=khalid&home=Creek Waters 2 Tower')],
  [/CalcHomes/, /^Change a home$/, S.to(W + '/create?kind=comparison&buyer=khalid&home=Creek Waters 2 Tower')],
  [/BroOpen/, /^Add a page$/, S.soon('Five pages are drawn: the cover, the home, the rooms, around it and how you pay. More come with your own pictures.')],
  [/BroOpen/, /^Turn (back|the page)$/, (c, _e, t) => c.page.dispatchEvent(new CustomEvent('turn', { detail: /back/.test(t) ? -1 : 1 }))],
  [/BriefLead/, /^(Swap|Lead with it|Use it)$/, S.soon('The page leads with the number that moved most: flat sales. To say it your way, double-click the headline.')],
  [/PixKeep/, /^Add a tag$/, (c, el) => {
    const last = el.parentElement?.querySelector<El>('.wchip.sm:last-of-type') ?? [...c.page.querySelectorAll<El>('.wchip.sm')].pop();
    if (!last) return;
    const n = last.cloneNode(true) as El;
    n.textContent = 'New tag';
    n.dataset.tk = 'tag' + Date.now();
    last.after(n);
    begin(c, n);
    getSelection()?.selectAllChildren(n);
  }],
  [/KitAgent/, /^Copy$/, (c, el) => { const t = words(el.parentElement).match(/#[0-9A-F]{6}/i)?.[0] ?? words(el.parentElement).replace(/Copy$/, ''); void copyAll(c, t, t + ' is copied.'); }],
  [/KitAgent/, /^Take it$/, S.soon('Your own logo file comes in with your brand. The demo’s mark is drawn, not a file.')],
  [/TextFacts/, /^(A 2 bed in Creek Waters 2 Tower, Creek Island|2 bed, 1,210 ft², handover December 2027|Creek Island: a 2 bed on a 10\/60\/30 plan)$/, (c, el, t) => { const now = [...(el.parentElement?.children ?? [])].map(words).find((x) => same(c.page, x).some((y) => !y.closest('button'))); press(el); if (now && now !== t) swap(c, now, t); }],
  [/BriefPage/, /^(Sales fell by almost half|Dubai sold about half|8,073 flats sold)/, (c, el, t) => { const now = c.page.querySelector<El>('.mb-p h2'); press(el); if (now && flat(now.textContent) !== flat(t)) swap(c, now.textContent ?? '', t); }],
  [/Ask/, /^Say it$/, S.soon('Ask Studio needs the AI key, which costs money with every use. Until you decide, its answers are a sample.')],
  [any, /^Back to the building$/, S.to(W + '/building/ATL-B-thrr7kzmu')],
  [/ReadyTable/, /^Back to one draft$/, S.to(W + '/ready')],
  [/(PostOpen|ReelOpen|BroOpen|PixHome|PixRoom|PixKeep|ViewOpen|ViewMap|TextLong|BriefSend|BriefShapes|BriefLead)/, /^Back$|^Back to the workbench$|^Back to the front page$/, (c) => c.go(W + ({ PostOpen: '/posts', ReelOpen: '/reel', BroOpen: '/brochure', PixHome: '/pix', PixRoom: '/pix/home', PixKeep: '/pix/home', ViewOpen: '/photos', ViewMap: '/photos', TextLong: '/text', BriefSend: '/brief', BriefShapes: '/brief', BriefLead: '/brief' } as Record<string, string>)[c.name])],
  [/Kit/, /^Back$/, (c, el) => (el.closest('.bp-head') ? c.go(W) : c.go(c.name === 'KitPeople' ? W + '/kit' : W + '/kit/people'))],
  [any, /^Back( to the workbench)?$|^Workbench$/, S.to(W)],
  [any, /^Creek Waters 2 Tower$/, S.to(W + '/building/ATL-B-thrr7kzmu')],
  [any, /^Posts$/, S.to(W + '/posts')],
  [any, /^Reel$/, S.to(W + '/reel')],
  [any, /^Brochure$/, S.to(W + '/brochure')],
  [any, /^Market brief$/, S.to(W + '/brief')],
  [any, /^PIX$/, S.to(W + '/pix')],
  [any, /^Modern with boho$/, S.to(W + '/pix/home')],
  [any, /^Photos and map$/, S.to(W + '/photos')],
  [any, /^Calculators$/, S.to(W + '/calculators')],
  [any, /^Ready for you$/, S.to(W + '/ready')],
  [any, /^Ask Studio$/, S.to(W + '/ask')],
  [any, /^(Ways to pay|Two homes)$/, (c, _e, t) => c.go(/^Two/.test(t) ? W + '/calculators/homes' : W + '/calculators')],
  [any, /^Undo$/, (c) => undo(c, -1)],
  [any, /^Redo$/, (c) => undo(c, 1)],

  // the listing pack
  [/Pack/, /^Ask for it$/, (c, el) => done(c, el, 'It stands in the CEO’s queue.', { as: 'Asked' })],
  [/Pack/, /^Copy$/, (c) => copyAll(c, LISTING_TEXT, 'The listing text is copied.')],
  [/Pack/, /^WhatsApp$/, (c) => c.open('message', { to: 'one client', text: 'Hi, here is the 2 bed in Creek Waters 2 Tower: 1,210 ft², AED 2.75M, on a 10/60/30 plan, handover December 2027. Shall I send you the brochure?' })],
  [/Pack/, /^Download the pack$/, (c) => void pack(c)],
  [/Pack/, /^Open$/, S.to(W + '/posts/open')],
  // posts
  [/PostWall/, /^Open$/, S.to(W + '/posts/open')],
  [/PostWall|ReelCuts|BroDesigns/, /^Keep$/, (c, el) => done(c, el, 'Kept in the Library.', { as: 'Kept' })],
  [/PostWall|ReelCuts|BroDesigns/, /^(More like this|Another \d)$/, (c) => shuffle(c)],
  [/PostWall|ReelCuts/, /^(A listing|Just sold|An area|A market number)/, (c, el, t) => { if (/^A listing/.test(t)) return press(el); c.say(/market/.test(t) ? 'The market’s number is made in the Market brief.' : 'The demo’s wall is made for our listing. ' + (/sold/.test(t) ? 'Just sold' : 'An area') + ' comes next.', /market/.test(t) ? { label: 'Open the brief', href: W + '/brief' } : undefined); }],
  [/PostWall/, /^(All 8|Picture 3|Number 3|Two 2)$/, (c, el, t) => { press(el); const by = [0, 1, 2, 1, 1, 0, 2, 0]; const k = /^All/.test(t) ? -1 : /^Pic/.test(t) ? 0 : /^Num/.test(t) ? 1 : 2; wall(c).slice(0, 8).forEach((x, i) => { x.style.opacity = k < 0 || by[i] === k ? '' : '.14'; }); }],
  [/PostOpen/, /^Picture$|^Number$|^Two$/, (_c, el) => press(el)],
  [/PostOpen/, /^(The post before|The next post)$/, S.to(W + '/posts')],
  [/PostOpen/, /^Take it off$/, (c, el) => done(c, el, 'Taken off Wednesday.', { as: 'Off the day' })],
  [/Post|Reel/, /^Ask for the CEO’s OK$/, (c, el) => {
    if (!c.ceo) return done(c, el, 'It stands in the CEO’s queue. Nothing is posted by itself.', { as: 'Waiting for the OK' });
    done(c, el, '', { as: 'OK given' });
    c.say('Your OK is given. Atlas posts nothing by itself.', { label: 'Download it', run: () => void pieceFiles(c) });
  }],
  // reel
  [/ReelCuts/, /^Open$/, S.to(W + '/reel/open')],
  [/ReelOpen/, /^(The cut before|The next cut)$/, S.to(W + '/reel')],
  [/ReelOpen/, /^Pause$|^Play$/, (c, el) => { const p = c.page.dataset.paused === '1'; c.page.dataset.paused = p ? '' : '1'; c.page.querySelectorAll<El>('*').forEach((x) => { x.style.animationPlayState = p ? '' : 'paused'; }); el.setAttribute('aria-label', p ? 'Pause' : 'Play'); }],
  [/Reel/, /^Record$/, S.soon('Recording your voice comes with the video file. The cut plays without it.')],
  [/ReelOpen/, /^Pick another scene$/, S.soon('Click a scene in the storyboard: the cover follows it.')],
  [/ReelOpen/, /^[−+]$/, (c, el, t) => { const n = [...(el.parentElement?.querySelectorAll<El>('*') ?? [])].find((x) => /^\d+ seconds?$/.test(words(x))); if (n) { const v = Math.max(1, Math.min(6, parseInt(words(n), 10) + (t === '+' ? 1 : -1))); n.textContent = v + (v === 1 ? ' second' : ' seconds'); c.save('len', v); } }],
  // brochure
  [/BroDesigns/, /^Open$/, S.to(W + '/brochure/open')],
  [/BroDesigns/, /^Change the order$/, S.to(W + '/brochure/open')],
  [/BroOpen/, /^(Turn back|Turn the page)$/, S.soon('These two pages are the home and its rooms. The others are in the strip below.')],
  [/Bro/, /^Send to Khalid$/, (c) => c.open('message', { to: 'Khalid A.', text: boxText(c, /^Hi Khalid/), file: { label: 'Download the brochure', run: () => void brochure(c) } })],
  [/BroOpen/, /^Leave this page out$/, (c, el) => done(c, el, 'The page is out. The numbers follow.', { as: 'Left out' })],
  // listing text
  [/TextFacts/, /^Short/, S.to(W + '/text/long')],
  [/TextFacts/, /^Long/, S.to(W + '/text/long')],
  [/TextFacts/, /^Medium/, (_c, el) => press(el)],
  [/TextLong/, /^See the medium one$/, S.to(W + '/text')],
  [/Text/, /^Copy the (text|long one)$|^Copy$/, (c, el) => { const all = [...c.page.querySelectorAll<El>('*')].filter((x) => /^(Two bedrooms and|A 2 bed of)/.test(words(x)) && x.children.length); const long = c.name === 'TextLong' && !/^Copy$/.test(words(el)) ? 'long' : 'text'; void long; const t = all.map((x) => (x as El).innerText || words(x)).sort((a, b) => b.length - a.length)[0] ?? LISTING_TEXT; copyAll(c, t, 'The text is copied, with its permit line.'); }],
  [/TextFacts/, /^Ask the owner$/, (c, el) => { const f = words(el.parentElement).replace(/Ask the owner/, '').trim(); c.open('message', { to: 'the owner of the 2 bed in Creek Waters 2', text: `Good morning. For the listing of your 2 bed in Creek Waters 2 Tower: could you tell me about ${/view/i.test(f) ? 'the view from the living room' : /park/i.test(f) ? 'the parking places' : 'the floor'}? I only write what you confirm.` }); }],
  // the market brief
  [/Brief/, /^Check and send$/, S.to(W + '/brief/send')],
  [/BriefPage|BriefLead/, /^Use it$/, S.to(W + '/brief/lead')],
  [/BriefSend/, /^(Layla|Khalid|Ahmed|Priya|Hassan|Fatima)$/, (c, el, t) => { press(el); c.page.querySelectorAll<El>('*').forEach((x) => { if (x.children.length === 0 && /, your area first$/.test(words(x))) x.textContent = t + ', your area first'; }); }],
  [/BriefSend/, /^Ask (both|for a yes)$/, (c) => c.open('message', { to: 'a buyer who has not said yes yet', text: 'Hi, once a month I send one page with the numbers of your area. Would you like to get it? A yes is enough, and you can stop it any time.' })],
  [/BriefSend/, /^Send to 6$/, (c, el) => { done(c, el, '', { as: 'Ready for 6 agents' }); c.say('Ready for its six agents to send.', { label: 'Download the page', run: () => void pages(c, '.mb-p', 'market-brief-november-2026', 1240) }); }],
  [/Brief/, /^(All of Dubai|November 2026)$/, (c, _e, t) => c.say(t === 'November 2026' ? 'November is the newest month the engine has published.' : 'One area at a time comes with the engine’s monthly numbers by area.')],
  [/BriefPage|BriefLead/, /^Write your own$/, (c) => headline(c)],
  // PIX and photos
  [/PixLib/, /^Use this style$|^All 5 rooms$|^Change it for Layla$/, S.to(W + '/pix/home')],
  [/PixHome|PixRoom/, /^Put it in her proposal$/, S.to(W + '/create?buyer=layla&home=The Cove II Building 10')],
  [/PixHome/, /^Keep it in the library$/, S.to(W + '/pix/keep')],
  [/PixKeep/, /^Keep it$/, (c, el) => done(c, el, 'Kept in the Library, without the buyer’s name.', { as: 'Kept' })],
  [/Pix/, /^Make a new one$|^Another idea$|^Add a wish$|^Swap$|^Another colour$|^Take it out$|^Rustic$|^Luxury$|^Sage$|^Clay$/, S.soon('A new picture costs Higgsfield credits (0.75 a room, 3.75 for five rooms). None is made without your yes.')],
  [/Pix/, /^Ask her/, (c) => c.open('message', { to: 'Layla H.', text: 'Hi Layla, four pictures of the same living room, furnished four ways. Which one is you? One tap is enough.' })],
  [/ViewSheet/, /^(All 12|Photos 8|Maps 4)$/, (c, el, t) => { press(el); const f = [...c.page.querySelectorAll<El>('.px-fr')]; f.forEach((x, i) => { const map = i >= 8; x.style.opacity = /^All/.test(t) || (/^Maps/.test(t) ? map : !map) ? '' : '.14'; }); }],
  [/ViewSheet/, /^Make it the cover$/, (c, el) => done(c, el, 'It is the cover of the brochure now.', { as: 'It is the cover' })],
  [/ViewSheet/, /^Read another PDF$|^Add your photo$/, S.soon('Uploading your own pictures comes with the picture store.')],
  [/ViewOpen/, /^Make a post with it$/, S.to(W + '/posts')],
  [/ViewMap/, /^Put it in his proposal$/, S.to(W + '/create?buyer=khalid&home=Creek Waters 2 Tower')],
  // brand kit
  [/Kit/, /^The board$/, S.to(W + '/kit')],
  [/Kit/, /^The design$|^See them large$/, S.to(W + '/kit/design')],
  [/Kit/, /^The brand$/, S.to(W + '/kit/people')],
  [/KitPeople/, /^Next: the numbers$/, S.to(W + '/kit/brand')],
  [/KitBrand/, /^Next: our choices$|^Later$/, S.to(W + '/kit')],
  [/Kit/, /^Save the kit$/, (c) => c.open('kit-save', kitValues(c))],
  [/KitPeople/, /^(Change|Another photo)$/, S.soon('Photos and broker numbers come from the Desk’s team.')],
  [/KitDesign/, /^(DA The face|The people|The numbers|2% Our choices|What we may use)/, (c, el, t) => { press(el); if (/^The people/.test(t)) c.go(W + '/kit/people'); else if (/^The numbers/.test(t)) c.go(W + '/kit/brand'); else if (/^2%|^What we/.test(t)) c.go(W + '/kit'); }],
  [/KitAgent/, /^Ask the CEO$/, (c, el) => done(c, el, 'Your question stands in the CEO’s queue.', { as: 'Asked' })],
  // the library
  [/Lib/, /^The wall$|^Pieces$/, S.to(W + '/library')],
  [/Lib/, /^The shelves$/, S.to(W + '/library/shelves')],
  [/Lib/, /^The days$/, S.to(W + '/library/days')],
  [/Lib/, /^Pictures$/, S.to(W + '/library/pictures')],
  [/Lib/, /^PIX styles$/, S.to(W + '/library/styles')],
  [/LibStyles/, /^Use it for a buyer$/, S.to(W + '/pix')],
  [/LibStyles/, /^Make a new one$/, S.soon('A new style costs 3.75 Higgsfield credits. None is made without your yes.')],
  [/LibPictures/, /^Use it in a piece$/, S.to(W + '/photos')],
  [/Lib/, /^(Open it|Go on with it|New version|Copy for another (buyer|home)|Send it to someone else|Make another)$/, (c, _el, t) => c.go(/buyer|someone/.test(t) ? W + '/create' : /Make another/.test(t) ? W + '/pack' : W + '/create?buyer=layla&home=The Cove II Building 10')],
  [/Lib/, /^Put it away$|^Leave it out$|^Turn it round$|^Show the 3$|^Put our own/, (c, el) => done(c, el)],
  [/LibDays/, /^\d+ (Oct|Nov|Dec) ?\d+$/, (c, el) => { press(el); c.say('The demo holds this week’s pieces.'); }],
  // ready for you
  [/ReadyDay/, /^The table$/, S.to(W + '/ready/table')],
  [/Ready/, /^Open it$|^Send it$|^Ask for the OK$/, (c, el) => { const col = whichDraft(c, el); c.go(W + ['/create?buyer=layla&home=The Cove II Building 10', '/create?buyer=mei', '/create?buyer=ahmed', '/brief', '/create?buyer=khalid&home=Creek Waters 2 Tower&kind=offer'][col]); }],
  [/Ready/, /^Later$|^Not this$/, (c, el) => done(c, el, /Later/.test(label(el)) ? 'It comes back this afternoon.' : 'Fewer like this will come.', { as: /Later/.test(label(el)) ? 'Later' : 'Not this' })],
  [/Ready/, /^Open$|^Change it$/, S.soon('What makes a draft is set for the whole agency.')],
  // ask studio
  [/AskBar/, /^(One page with three|A letter|An invitation|One chart|How Khalid|Something like)/, (c, _el, t) => c.go(/^One page/.test(t) ? W + '/ask' : /^How Khalid/.test(t) ? W + '/create?buyer=khalid&home=Creek Waters 2 Tower' : /^One chart/.test(t) ? W + '/brief' : /^Something/.test(t) ? W + '/posts' : W + '/create')],
  [/AskThree/, /^Take this one$/, S.to(W + '/ask/talk')],
  [/AskThree/, /^(One page|three ready homes|Layla H\.|the schools)$/, S.soon('Changing the wish by tapping needs the AI key. These three answers are the sample.')],
  [/Ask/, /^Go$/, S.soon('Ask Studio needs the AI key, which costs money with every use. Until you decide, the three answers are a sample.')],
  [/AskTalk/, /^Open in the editor$|^Check and send$/, S.to(W + '/create?buyer=layla&all=3')],
  [/AskTalk/, /^Start again$/, S.to(W + '/ask')],
  [/Ask/, /^(Go back to before this|I add it myself|Leave it out|Say it so|I add the names|Show what changed|Keep it as a template)$/, (c, el) => { press(el); if (/Keep/.test(label(el))) done(c, el, 'Kept under Your templates.', { as: 'Kept' }); }],

  // the usual ones
  [any, /^Rewrite$/, (c, el) => rewrite(c, el)],
  [any, /^Type$/, (c) => typeOn(c)],
  [any, /^Shorter$/, (c) => { const t = [...c.page.querySelectorAll<El>('p')].filter((x) => words(x).length > 80); if (t.length < 2) return c.say('It is already short.'); hist(c); t[t.length - 1].hidden = true; c.say('Shorter: one paragraph went, the facts stayed.', { label: 'Undo', run: () => { t[t.length - 1].hidden = false; } }); }],
  [any, /^Leave (out|this scene out)$|^Take out$/, (c, el) => done(c, el, 'Left out. Its place is kept.', { as: 'Left out' })],
  [any, /^(Warm|Plain|Formal)$/, (c, el, t) => { press(el); c.save('tone', t); }],
  [any, /^Change$/, (c, el) => (/music|beats/i.test(near(el)) ? c.say('The music list is set in the brand kit. No track is cleared yet.') : c.go(W))],
  [any, /^Swap sides$/, (c, el) => { press(el); const p = [...c.page.querySelectorAll<El>('.pk-at')].slice(0, 3); p.forEach((x) => { x.style.scale = x.style.scale === '-1 1' ? '' : ''; }); shuffle(c); }],
  [any, /^\+$/, S.soon('Uploading your own pictures comes with the picture store.')],
];

const LISTING_TEXT =
  'A 2 bed in Creek Waters 2 Tower, Creek Island\n\nTwo bedrooms and 1,210 ft² in Creek Waters 2 Tower, Creek Island. It is off-plan, so there is time to plan the move: the keys come in December 2027.\n\nThe price is AED 2.75M, paid in steps on a 10/60/30 plan. AED 275,000 books it, six payments of the same amount follow while it is built, and AED 825,000 is due at handover.\n\nDaily life is close by: seven shops, cafés and services within a 10-minute walk, two schools and clinics within 2 km, and the beach 2.5 km away.\n\nAtlas Outlook rates the building AAA, with data to 30 November 2026.\n\nBroker no. 00000 · Office no. 00000 · Permit 0000000000 · sample numbers';
async function copyAll(c: Ctx, t: string, msg: string): Promise<void> {
  c.say((await copyText(t)) ? msg : 'The browser did not let me copy.');
}
const boxText = (c: Ctx, re: RegExp): string => {
  const x = [...c.page.querySelectorAll<El>('*')].filter((e) => re.test(words(e))).sort((a, b) => words(a).length - words(b).length)[0];
  return x ? (x.innerText || words(x)).trim() : '';
};
const wall = (c: Ctx) => [...c.page.querySelectorAll<El>('.pk-at')];
function shuffle(c: Ctx): void {
  const n = c.name === 'PostWall' ? 8 : 3;
  const p = wall(c).slice(0, n);
  const at = p.map((x) => [x.style.left, x.style.top]);
  p.forEach((x, i) => {
    const [l, t] = at[(i + 1) % n];
    x.style.transition = 'left .5s, top .5s';
    x.style.left = l;
    x.style.top = t;
  });
  c.say('The same pictures and facts, in another order.');
}
// Words changed by hand, step by step, so Undo and Redo are true.
type Step = { all: El[]; from: string; to: string };
const steps = new WeakMap<HTMLElement, { list: Step[]; at: number }>();
function hist(c: Ctx): { list: Step[]; at: number } {
  let h = steps.get(c.page);
  if (!h) steps.set(c.page, (h = { list: [], at: 0 }));
  return h;
}
function undo(c: Ctx, d: -1 | 1): void {
  const h = hist(c);
  const s = d < 0 ? h.list[h.at - 1] : h.list[h.at];
  if (!s) return c.say(d < 0 ? 'Nothing to undo yet.' : 'Nothing to redo.');
  s.all.forEach((x) => setText(x, d < 0 ? s.from : s.to));
  h.at += d;
  c.save('text:' + s.all[0].dataset.tk, d < 0 ? s.from : s.to);
}
const setText = (el: El, t: string) => {
  el.textContent = t;
};
export function typeOn(c: Ctx, el?: El): void {
  const t = el ?? c.page.querySelector<El>('[data-picked] [data-tk],[data-picked][data-tk]') ?? null;
  if (!t) return c.say('Click the words you want to change, then type.');
  begin(c, t);
}
function begin(c: Ctx, t: El): void {
  const from = t.textContent ?? '';
  t.setAttribute('contenteditable', 'true');
  t.focus();
  const end = () => {
    t.removeAttribute('contenteditable');
    const to = (t.textContent ?? '').trim() || from;
    if (to !== from) {
      // The same words elsewhere on the page follow: the post in its other sizes, the brochure's cover.
      setText(t, from);
      const all = same(c.page, from).filter((x) => x !== t);
      setText(t, to);
      all.forEach((x) => setText(x, to));
      const h = hist(c);
      h.list = [...h.list.slice(0, h.at), { all: [t, ...all], from, to }];
      h.at = h.list.length;
      c.save('text:' + t.dataset.tk, to, 'Words changed');
      const bad = to.match(/\b(will (?:rise|go up|grow|double)|guaranteed?|risk[- ]free|best (?:tower|building|investment))\b/i);
      c.say(bad ? `“${bad[0]}” reads like a promise. The check will hold it.` : all.length ? `Saved. ${all.length} other place${all.length > 1 ? 's' : ''} followed.` : 'Saved.');
    }
    t.removeEventListener('blur', end);
    t.removeEventListener('keydown', key);
  };
  const key = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      t.blur();
    }
    if (e.key === 'Escape') {
      setText(t, from);
      t.blur();
    }
  };
  t.addEventListener('blur', end);
  t.addEventListener('keydown', key);
}
const LINES = ['Two beds, Creek Island.', 'Two beds. One island.', '1,210 ft² on Creek Island.', 'Keys in December 2027.', 'Seven places to walk to.'];
function rewrite(c: Ctx, el: El): void {
  // The line this "Rewrite" stands beside, or the headline the pieces carry.
  if (/PostOpen/.test(c.name) && /^Words/i.test(near(el))) {
    for (const set of [['Outside.', 'The towers.', 'The island.'], ['Inside.', 'The room.', 'Come in.']]) {
      const i = set.findIndex((w) => same(c.page, w).some((x) => x.closest('.pk-hl') || x.matches('.pk-hl')));
      if (i >= 0) swap(c, set[i], set[(i + 1) % set.length]);
    }
    return c.say('Two other words for the same two pictures.');
  }
  const box = card(el).querySelector<El>('.pk-hl') ?? c.page.querySelector<El>('.pk-hl');
  const cur = [words(box), ...LINES].find((l) => l && same(c.page, l).length) ?? '';
  if (!cur || /caption|note/i.test(near(el))) return c.say('Writing new words by itself needs the AI key. Double-click the words to change them yourself.');
  swap(c, cur, LINES[(LINES.findIndex((l) => flat(l) === flat(cur)) + 1) % LINES.length]);
  c.say('A line from the same facts. Every size follows.', { label: 'Undo', run: () => undo(c, -1) });
}
function swap(c: Ctx, from: string, to: string): void {
  const all = same(c.page, from).filter((x) => !x.closest('button'));
  if (!all.length) return;
  all.forEach((x) => setText(x, to));
  const h = hist(c);
  h.list = [...h.list.slice(0, h.at), { all, from, to }];
  h.at = h.list.length;
  c.save('text:' + all[0].dataset.tk, to);
}
function headline(c: Ctx): void {
  const h = c.page.querySelector<El>('.mb-p h2');
  if (h) begin(c, h);
}
const kitValues = (c: Ctx) => {
  const v = (l: RegExp) => [...c.page.querySelectorAll<HTMLInputElement>('input')].find((i) => l.test(i.getAttribute('aria-label') || i.parentElement?.textContent || ''))?.value;
  return { colour: v(/colour’s code/) ?? null, name: v(/^Name/) ?? null };
};
const whichDraft = (c: Ctx, el: El): number => {
  if (c.name !== 'ReadyTable') {
    const on = [...c.page.querySelectorAll<El>('[data-ev]')].findIndex((x) => x.dataset.on === '1');
    return Math.max(0, on);
  }
  const r = el.getBoundingClientRect();
  const p = c.page.getBoundingClientRect();
  return Math.max(0, Math.min(4, Math.floor(((r.left - p.left) / p.width) * 5)));
};

// --- putting it together ----------------------------------------------------------------------------

const CLICK = 'a,button,[role="button"],[role="tab"],[role="switch"],[role="checkbox"]';

export function ruleFor(area: string, name: string, text: string): Rule | undefined {
  return (area === 'desk' ? DESK : STUDIO).find(([b, w]) => b.test(name) && w.test(text));
}
const DEAL_BOARDS = /Deals(Board|Phone)|HQFeed|DealRoom/;

function fallback(c: Ctx, el: El, text: string): boolean {
  if (el.tagName !== 'A' && !el.classList.contains('g-card')) return false;
  const w = whoIs(c, text);
  if (c.area === 'desk') {
    if (DEAL_BOARDS.test(c.name) && w.deal) return c.go('/desk/deals/' + w.deal.id), true;
    if (/AlertsPanel/.test(c.name)) return c.go(/Buy calls/.test(text) ? '/desk/engine' : w.deal ? '/desk/deals/' + w.deal.id : w.building ? '/desk/building/' + w.building : '/desk/hq'), true;
    if (w.buyer && !/Shelf|Watch|Dash/.test(c.name)) return c.go('/desk/buyers/' + w.buyer), true;
    const b = building(c, text);
    if (b) return c.go('/desk/building/' + b), true;
    if (w.buyer) return c.go('/desk/buyers/' + w.buyer), true;
    if (/^Business Bay$/.test(text)) return c.go('/desk/buildings?area=Business Bay'), true;
  }
  // A project the engine lists, without a page of its own yet.
  if (c.area === 'desk' && /Shelf/.test(c.name)) {
    const t = words(el.querySelector('b,strong,h3')) || 'This project';
    return c.say(`${t} is on the engine’s list of 2,625 projects. It has no page of its own yet.`, { label: 'See the 408 that do', href: '/desk/buildings' }), true;
  }
  return false;
}

export function wire(c: Ctx): void {
  const all = c.page;
  // Every run of plain words gets a name, so a change to it can be kept.
  let i = 0;
  all.querySelectorAll<El>('h1,h2,h3,p,b,strong,span,div,em,small,td,li').forEach((x) => {
    if ([...x.children].every((k) => k.tagName === 'BR' || (k.tagName === 'SPAN' && !k.children.length && /^H[12]$/.test(x.tagName))) && (x.textContent ?? '').trim()) x.dataset.tk = String(i);
    i++;
  });
  // Links on a board lead nowhere by themselves.
  all.querySelectorAll('a[href="#"]').forEach((a) => a.setAttribute('role', a.getAttribute('role') ?? 'link'));

  // What was done before.
  for (const [k, v] of c.acts) {
    if (k.startsWith('text:') && typeof v === 'string' && c.area === 'studio') {
      const t = all.querySelector<El>(`[data-tk="${CSS.escape(k.slice(5))}"]`);
      if (t && t.textContent !== v) {
        const from = t.textContent;
        same(all, from ?? '').forEach((x) => !x.closest('button') && setText(x, v));
      }
    }
  }
  all.querySelectorAll<El>('button,a').forEach((b) => {
    const v = c.acts.get('done:' + keyOf(b));
    if (v) mark(b, typeof v === 'string' ? v : undefined);
  });
  if (c.area === 'desk') {
    all.querySelectorAll<El>('article').forEach((a) => {
      if (c.acts.has('away:' + slug(titleOf(a)))) a.hidden = true;
    });
    all.querySelectorAll<El>('section.w[aria-label]').forEach((w) => {
      if (c.acts.get('widget:' + slug(w.getAttribute('aria-label') ?? '')) === 'off') w.hidden = true;
    });
    all.querySelectorAll<El>('[role="checkbox"]').forEach((b) => tick(c, b, true));
    replies(c);
  }
  badges(c);
  sums(c);
  if (c.area === 'studio') studioParts(c);

  // One listener for the whole page.
  const click = (e: Event) => {
    const t = e.target as El;
    if (t.closest('[contenteditable="true"]')) return;
    const own = t.closest<El>('[data-own]');
    if (own) return;
    const box = t.closest<El>('[role="checkbox"]');
    if (box) return tick(c, box);
    const el = t.closest<El>(CLICK);
    if (!t.closest('.pop-menu')) c.root.querySelectorAll('.pop-menu').forEach((m) => el?.contains(m) || m.remove());
    if (!el) return;
    if (el.tagName === 'A') e.preventDefault();
    if (el.dataset.back) return c.go('/desk');
    const text = label(el);
    if (el.classList.contains('is-done')) {
      const k = el.dataset.key;
      if (/^OK given/.test(text)) return c.say('Your OK is given. Atlas posts nothing by itself.', { label: 'Download it', run: () => void pieceFiles(c) });
      return c.say(`Already done: ${text}.`, k ? { label: 'Undo', run: () => { c.save(k, null); unmark(el); badges(c); } } : undefined);
    }
    if (el.getAttribute('role') === 'switch') {
      const on = el.getAttribute('aria-checked') !== 'true' && !el.classList.contains('on');
      el.setAttribute('aria-checked', String(on));
      el.classList.toggle('on', on);
      return c.save('switch:' + slug(text), on);
    }
    if (c.area === 'studio' && el.closest('.egx')) {
      const open = /^Ready/.test(c.name) ? [...all.querySelectorAll<El>('button,a')].find((x) => /^Open it$/.test(words(x))) : null;
      return open ? open.click() : c.say('A small sample page. Make a real one to try its buttons.', { label: 'Make one', href: W + '/create' });
    }
    const r = ruleFor(c.area, c.name, text);
    if (r) return r[2](c, el, text);
    if (fallback(c, el, text)) return;
    if (el.hasAttribute('aria-pressed') || el.getAttribute('role') === 'tab') return press(el);
    (window as unknown as { __loose?: string[] }).__loose = [...((window as unknown as { __loose?: string[] }).__loose ?? []), c.name + ': ' + text];
    c.say('This one is drawn, but not connected yet.');
  };
  all.addEventListener('click', click);
  const input = (e: Event) => {
    const x = e.target as HTMLInputElement;
    if (x.type === 'checkbox') c.save('box:' + slug(words(x.closest('label')) || x.getAttribute('aria-label') || ''), x.checked);
    else if (x.type !== 'range') c.save('in:' + slug(x.getAttribute('aria-label') || x.placeholder || ''), x.value);
  };
  all.addEventListener('change', input);
  all.querySelectorAll<HTMLInputElement>('input').forEach((x) => {
    if (x.type === 'checkbox') {
      const v = c.acts.get('box:' + slug(words(x.closest('label')) || x.getAttribute('aria-label') || ''));
      if (typeof v === 'boolean') x.checked = v;
    } else if (x.type !== 'range') {
      const v = c.acts.get('in:' + slug(x.getAttribute('aria-label') || x.placeholder || ''));
      if (typeof v === 'string') x.value = v;
    }
  });
  const key = (e: KeyboardEvent) => {
    const t = e.target as El;
    if (t.getAttribute?.('contenteditable') === 'true') return;
    if (e.key === 'Enter' && t instanceof HTMLInputElement && t.type !== 'checkbox') {
      const v = t.value.trim();
      if (!v) return;
      if (/Ask Today|post to the team/i.test(t.placeholder + (t.getAttribute('aria-label') ?? ''))) {
        t.value = '';
        c.save('post:' + Date.now(), v, 'Posted to the team: ' + v.slice(0, 120));
        c.say('Posted to the team’s log. Answers from Today.ai need the AI key.');
      } else if (c.area === 'studio' && /Ask|own words|What should change|say it another/i.test(t.placeholder)) c.say('Ask Studio needs the AI key, which costs money with every use. Until you decide, its answers are a sample.');
    }
    if ((e.key === 'Enter' || e.key === ' ') && t.getAttribute?.('role') === 'checkbox') {
      e.preventDefault();
      tick(c, t);
    }
  };
  all.addEventListener('keydown', key);
}

function tick(c: Ctx, b: El, start = false): void {
  const row = (b.parentElement as El) ?? b;
  const k = 'task:' + slug(words(row).slice(0, 80));
  let on = b.getAttribute('aria-checked') === 'true';
  if (start) {
    const v = c.acts.get(k);
    if (typeof v !== 'boolean' || v === on) return;
    on = v;
  } else {
    on = !on;
    c.save(k, on, (on ? 'Done: ' : 'Opened again: ') + words(row.querySelector('b') ?? row).slice(0, 100));
  }
  b.setAttribute('aria-checked', String(on));
  b.style.background = on ? 'var(--up)' : 'transparent';
  b.style.borderColor = on ? 'var(--up)' : 'var(--ink-3)';
  b.innerHTML = on ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#07070b" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:auto"><path d="M5 12l5 5 9-10"/></svg>' : '';
  const t = row.querySelector<El>('b') ?? row;
  t.style.textDecoration = on ? 'line-through' : '';
  row.style.opacity = on ? '.6' : '';
}

// What is alive on a Studio board besides its buttons: words, pictures, pieces, scenes, events.
function studioParts(c: Ctx): void {
  const P = c.page;
  // Words on a piece are changed where they stand, with a double click.
  P.addEventListener('dblclick', (e) => {
    const t = (e.target as El).closest<El>('[data-tk]');
    if (t && t.closest('.pk-at,.po,.br,.egx,.tf-paper,.pk-in,.mb-page') && !t.closest('button')) {
      e.preventDefault();
      begin(c, t);
    }
  });
  // The headline's own box.
  P.querySelectorAll<El>('[role="textbox"]').forEach((x) => {
    x.style.cursor = 'text';
    x.setAttribute('tabindex', '0');
    x.addEventListener('click', () => x.dataset.tk && x.getAttribute('contenteditable') !== 'true' && begin(c, x));
  });
  // The brochure's pages turn; a scene of the reel shows large.
  if (c.name === 'BroOpen') {
    const at_ = wall(c);
    const [L, R] = at_;
    const strip = at_.slice(2, 7);
    const big = (L.firstElementChild as El).style.zoom;
    const spread = [[-1, 0], [1, 2], [3, 4]];
    let k = 1;
    const show = (n: number) => {
      k = Math.max(0, Math.min(2, n));
      P.querySelectorAll<El>('.mb-ring,.mb-tb,[role="toolbar"]').forEach((x) => { x.style.visibility = k === 1 ? '' : 'hidden'; });
      const label_ = [...P.querySelectorAll<El>('[data-tk]')].find((x) => /^(Pages \d and \d|The cover, page 1) of 5$/.test(words(x)));
      if (label_) label_.textContent = ['The cover, page 1 of 5', 'Pages 2 and 3 of 5', 'Pages 4 and 5 of 5'][k];
      [L, R].forEach((slot, i) => {
        const x = spread[k][i];
        slot.style.visibility = x < 0 ? 'hidden' : '';
        if (x < 0) return;
        const w = document.createElement('div');
        w.style.zoom = big;
        w.append(real(strip[x]).cloneNode(true));
        slot.replaceChildren(w);
      });
    };
    P.addEventListener('turn', (e) => show(k + (e as CustomEvent<number>).detail));
    strip.forEach((x, i) => {
      x.dataset.pick = '1';
      x.addEventListener('click', () => show(spread.findIndex((q) => q.includes(i))));
    });
  }
  if (c.name === 'ReelOpen') {
    const at_ = wall(c);
    const big = at_[0];
    const film = big.innerHTML;
    const zoom = (big.firstElementChild as El).style.zoom;
    at_.slice(1, 9).forEach((x) => {
      x.dataset.pick = '1';
      x.addEventListener('click', () => {
        const w = document.createElement('div');
        w.style.zoom = zoom;
        w.append(real(x).cloneNode(true));
        big.replaceChildren(w);
        c.say(`${real(x).getAttribute('aria-label')?.replace('Scene: ', 'The scene “') ?? 'The scene'}”, large.`, { label: 'Play the reel', run: () => { big.innerHTML = film; } });
      });
    });
  }
  // Pick a piece on the wall, a cut or a design.
  if (/PostWall|ReelCuts|BroDesigns/.test(c.name)) {
    const n = c.name === 'PostWall' ? 8 : 3;
    const bar = P.querySelector<El>('.mb-tb,[role="toolbar"]');
    const ps = wall(c).slice(0, n);
    ps.forEach((p) => {
      p.dataset.pick = '1';
      p.addEventListener('click', () => {
        c.root.querySelector('.pickring')?.remove();
        const r = document.createElement('span');
        r.className = 'pickring';
        const k = P.getBoundingClientRect().width / P.offsetWidth;
        const q = (p.firstElementChild as El)?.getBoundingClientRect() ?? p.getBoundingClientRect();
        const o = P.getBoundingClientRect();
        r.style.cssText = `left:${(q.left - o.left) / k - 5}px;top:${(q.top - o.top) / k - 5}px;width:${q.width / k + 10}px;height:${q.height / k + 10}px`;
        P.append(r);
        if (bar) {
          bar.style.left = Math.max(300, (q.left - o.left) / k) + 'px';
          bar.style.top = (q.top - o.top) / k - 42 + 'px';
          bar.style.zIndex = '7';
        }
      });
    });
  }
  // The day's events: pick one, and its draft comes to the front.
  if (c.name === 'ReadyDay') {
    const ev = [...P.querySelectorAll<El>('*')].filter((x) => /^(16:30|9 days|Sun 20|10 Dec|New)\b/.test(words(x)) && words(x).length < 90 && x.children.length >= 2).filter((x, _i, a) => !a.some((y) => y !== x && x.contains(y)));
    ev.forEach((x, k) => {
      x.dataset.ev = String(k);
      if (k === 0) x.dataset.on = '1';
      x.style.cursor = 'pointer';
      x.addEventListener('click', () => {
        ev.forEach((y) => { y.dataset.on = ''; y.style.outline = ''; });
        x.dataset.on = '1';
        x.style.outline = '1.5px solid #7c5cff';
        x.style.outlineOffset = '6px';
        x.style.borderRadius = '10px';
        c.say('Open it or send it: the buttons follow the event you picked.');
      });
    });
  }
  // The pictures on the contact sheet and in the library.
  P.querySelectorAll<El>('.px-fr').forEach((f, k) => {
    f.dataset.pick = '1';
    f.addEventListener('click', () => c.go(k < 8 ? W + '/photos/open' : W + '/photos/map'));
  });
  if (c.name === 'PixLib' || c.name === 'PixHome')
    P.querySelectorAll<El>('.px-im').forEach((f) => {
      f.dataset.pick = '1';
      f.addEventListener('click', (e) => { if (!(e.target as El).closest('a,button')) c.go(c.name === 'PixLib' ? W + '/pix/home' : W + '/pix/room'); });
    });
  if (/LibWall|LibShelves|LibDays/.test(c.name))
    wall(c).forEach((p) => {
      p.dataset.pick = '1';
      p.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); const t = words(p); c.go(/Layla/i.test(t) ? W + '/create?buyer=layla&home=The Cove II Building 10' : /Khalid/i.test(t) ? W + '/create?buyer=khalid&home=Creek Waters 2 Tower' : /Sales fell/.test(t) ? W + '/brief' : /Sold/.test(t) ? W + '/posts' : W + '/pack'); }, true);
    });
  if (/PackPage|PackFollow/.test(c.name))
    wall(c).forEach((p) => {
      p.dataset.pick = '1';
      p.addEventListener('click', () => { const t = words(p); const x = parseFloat(p.style.left); const y = parseFloat(p.style.top); c.go(W + (y < 560 ? (x < 480 ? '/reel' : x < 850 ? '/posts/open' : '/brochure/open') : x < 510 ? '/text' : x < 730 ? '/photos' : x < 900 ? '/calculators/plan' : '/pix')); void t; });
    });
  // The brand kit opens as it was last saved.
  if (/^Kit/.test(c.name))
    api<{ kit: { data: { colour?: string; name?: string } } | null }>('/kit').then((r) => {
      const k = r.kit?.data;
      if (k?.colour && k.colour.toUpperCase() !== '#0F766E') {
        recolour(P, k.colour);
        P.querySelectorAll<HTMLInputElement>('input').forEach((x) => { if (/code/.test(x.getAttribute('aria-label') ?? '')) x.value = k.colour as string; });
      }
      if (k?.name && k.name !== 'Demo Agency') same(P, 'Demo Agency').forEach((x) => setText(x, k.name as string));
    }, () => {});
  // Colours in the brand kit show at once.
  if (/Kit(Board|Design)/.test(c.name)) {
    const code = [...P.querySelectorAll<HTMLInputElement>('input')].find((x) => /code/.test(x.getAttribute('aria-label') ?? ''));
    const sw: Record<string, string> = { Teal: '#0F766E', Blue: '#1D4ED8', Rust: '#C2410C', Wine: '#9F1239' };
    P.querySelectorAll<El>('button').forEach((b) => {
      const n = b.getAttribute('aria-label') ?? '';
      if (!sw[n]) return;
      b.addEventListener('click', () => {
        if (code) code.value = sw[n];
        recolour(P, sw[n]);
      });
    });
    code?.addEventListener('change', () => /^#[0-9a-f]{6}$/i.test(code.value) && recolour(P, code.value));
  }
}
function recolour(P: El, hex: string): void {
  P.dataset.brand = hex;
  P.querySelectorAll<El>('*').forEach((x) => {
    const b = getComputedStyle(x).backgroundColor;
    if (b === 'rgb(15, 118, 110)' || x.dataset.brand) {
      x.dataset.brand = '1';
      x.style.backgroundColor = hex;
    }
  });
}
