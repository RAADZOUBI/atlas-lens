# Atlas portal — handoff

Read this first when picking up the portal in a new chat. The plan and every decision are in the Claude
project docs `claude/portal-brief.md` (the brief) and `claude/studio-brief.md`. The Lens's own notes are
in `HANDOFF.md`, the old Desk's in `DESK.md`, the Lens's look in `LOOK.md`.

Last updated: 30 Dec 2026 (the Desk opens on the Company overview; Today is the page after it; before that: Today.ai reads the whole company and says what to do first).

## What the portal is

The Lens, the Desk and the Studio in one system: **one login, one database, one menu**.
It lives in this repo in the folder `portal/`, on the branch **`portal`**.

Raed's rules (they stay):

- Ask before building anything. A proposal waits for his yes. Short, direct answers.
- **Nothing goes to `main` (the live site, atlas-lens.replit.app) without his explicit go.**
- The portal reads only the engine's published files (`data/engine/`, dates from `engine-manifest.json`).
  It never calculates a score. What the engine does not publish shows as a dash.
- Demo data is always labelled DEMO / "Sample data" on screen.
- Tokens never appear in a chat, a page, a log, a repo or a shared folder.
- The Lens's files (`src/`, `index.html`, `build.py`) belong to the Lens chat. **The portal never edits them.**

## Where it stands

On Raed's word (25 Dec, 13:41: "we need a product now … we need it works now") the drawn boards were taken out of the running
portal and every page was coded. All three parts read and write one database and the engine's files:

- **Lens** → pick a building → "Open in the Desk" or "Make a piece" (`web/src/pages/Lens.tsx` reads which building is picked; the
  Lens's own files are not touched).
- **Desk** (the CEO's) → buyers with the A.file, deals, listings, team, finance, licences, calendar, replies, market, projects,
  building pages, compare, watchlist, CSV import, alerts. Everything is saved.
- **Studio** (everyone's) → twelve tools for any listing, most of them for any building.
- **The buyer's phone** → `/p/<token>`: opens, parts read, questions and replies come back to the Library, the Deal Room and the
  alerts, by themselves within fifteen seconds.

## Where things are

| What | Where |
|---|---|
| The portal's code | `portal/` (this branch only) |
| The server | `portal/server/` — Node, Express, PostgreSQL. `index.ts` starts it |
| The database's tables | `portal/server/migrations/*.sql`, run once each at start, in name order |
| The demo agency | `data/desk/demo-agency.json` + `portal/server/seed/story.json`, put in place by `server/seed.ts` |
| Who sees what | `portal/server/policy.ts` (checked on the server for every request) |
| The screens | `portal/web/src/` — React, built by Vite into `portal/dist/web` |
| The approved boards | `portal/boards/{desk,studio,engine}`: the design canvases' own files, for reference. The Engine page is still served from there as it is. `tools/boards.mjs` runs in the build only to make `web/public/sheets/*.css`, which draw the buyer's page |
| Two looks | **On Raed's word (25 Dec) the Desk does not wear the Studio's look (10:19), and its main colour is violet, not blue, with the Engine's glass and light (11:06).** `portal/web/public/skins/atlas.css` holds those values, read from the approved Engine page, for the frame (`.fr.dk`) and every Desk page (`.kx`, `web/src/desk/desk.css`); `portal/web/src/styles/atlas.css` is the bar, the menu and the light behind. The Studio keeps its own: `styles/studio.css`, `studio/tools.css` (the tools) and `studio/look.css` (setting up and sending, the second look, approved 25 Dec). `skins/desk.css` holds only states, the main button and small-screen rules; `skins/lens.css` (added to the Lens's page when it is served) hides its second name and makes the chosen button readable on a small screen; `page.css` + `page.js` are the buyer's page. `Frame.tsx` (`family()`) decides which look a page gets |
| The Desk's pages | `portal/web/src/desk/`: `data.ts` (one store over `GET /api/records`, all sums and rules), `ui.tsx`, `forms.tsx` (every form), then `today`, `hq`, `buyers`, `deals`, `stock`, `places`, `links`; `ask.ts` holds the ready answers and the way to the AI. **All sums are in `portal/shared/desk.ts`**, used by the pages and by the AI on the server, so both say the same number |
| The AI | `server/ai.ts` (the one door: the key, the limits, the cost), `server/facts.ts` (what it may read, in words), `server/ask.ts` (the rules it follows, the check of its answers, Today.ai, Holmes, the debrief, Ask Studio) |
| The Studio's tools | `portal/web/src/studio/`: `tool.tsx` (the shared page: draft, undo, check, the CEO's OK, the week), `art.ts` (every post, reel scene, brochure page, map and brief is drawn on a canvas here: what is on the screen is what is downloaded), then one file per tool. `shell/shot.ts` makes PDF and zip in the browser; the reel is filmed in the browser with its own beat |
| The words and the check | `portal/shared/media.ts` (captions, listing text, headlines, the check), `shared/content.ts` (areas, market numbers, sales), `shared/calc.ts` (fees, loan) |
| Records, pieces | `server/desk.ts` (records, import, search), `server/media.ts` (posts, reels, brochures, text, briefs, pictures, brand kit), `server/work.ts` (proposals, comparisons, offers, the Library, the pulse), `server/samples.ts` (the demo's first seven pieces, made by the real code) |
| A buyer's piece | `portal/shared/piece.ts` draws it, in the editor and on the page that is sent; `server/work.ts` makes, checks, freezes and sends; `server/page.ts` is the public page `/p/<token>` |
| Tests | `portal/tests/*.test.mjs` (91 checks: the base, the working part, the AI, the Desk's sums, the market meters), `desk.cjs` and `studio.cjs` (a person using every page: 62 and 88 steps), `shots.mjs` (every page on four sizes) |
| The test address | The Replit app **atlas-portal** (replId `0661bf67-1b64-4612-aad5-f918d61ce487`), a copy of the live one with its own database. Publishing it fetches and builds the newest `portal` from GitHub (`scripts/atlas-build.sh` there = `portal/tools/host-build.sh` here) |
| The live site | atlas-lens.replit.app, untouched: it still serves `main` |

## How it works

- **One server** gives out everything: the portal's screens, `/api`, the Lens's page and the data files.
- **The Lens is untouched.** The server sends the repo's own `index.html` at `/lens-app/`, with the Mapbox
  token put in from the host's secret, and serves `data/` under it. The Lens asks for its files by relative
  address, finds them on the site, and never falls back to GitHub. The portal shows it in a frame under one
  slim bar. Both need a signed-in person.
- **One menu**: the "Atlas moods" switch of the approved boards (Lens · Desk · Studio), in the Desk's top bar,
  the Studio's top bar and the bar over the Lens.
- **One login**: a person picks their name and types a four-digit PIN (Raed, 24 Dec 2026; it replaced passwords and
  the set-up page). Every demo login starts with the starting PIN in `server/seed/story.json`, which is public:
  the test portal is open to anyone who has the address, and that is fine only while it holds sample data.
  **Before real buyers: a stronger login, and no starting PIN.** PINs are kept only as scrypt hashes; the CEO
  changes anyone's in Settings. Six wrong tries lock a name for five minutes.
  The session is a signed cookie the page cannot read. The CEO sees everything; an agent sees their own
  buyers and deals; listings and the market are for everyone to see, and a listing is changed only by its own agent and the CEO; the Desk is the CEO's in the demo.
  Someone else's buyer answers exactly like a buyer who does not exist. The demo agency's own file
  (`data/desk/demo-agency.json`) holds every buyer, so the server gives it to the CEO only.
- **One database**: one record of each thing — agency, person, buyer (with the A.file), listing, deal, task,
  meeting, piece, version of a piece (the frozen copy that was sent), event, approval, brand kit, rule.
  A building is not a table: the engine's key is its record.
- **The demo** starts on Sat 19 Dec 2026, 11:43 (Dubai) with its story in place. What people do after that is
  saved with its real time. "Reset the demo" (Settings, CEO) brings the start back and keeps the logins.
- **The database sleeps** when nobody uses it (it is billed by the hour awake). So: no timers that touch it,
  connections closed after 10 idle seconds, and pages, the Lens and data files are served without it.

- **A fact is read, not typed.** The server reads the price, size, rating and permit again whenever a piece is saved; an OK stands for
  the words, pictures and facts it was given for, and a change after it needs a new one.
- **What needs the CEO's OK**: an agent's post, reel or price offer. It waits in the Desk's alerts and on the workbench; sent back, it
  carries the note. A proposal, a comparison and a brochure do not.
- **Nothing is sent by itself.** WhatsApp and mail open in the person's own app with the words in; posts are downloaded and posted by hand.
- **The screens keep themselves up to date** (`GET /api/pulse`, every 15 seconds) only while someone is at them, so the database can sleep.
- **Not there yet, and said so on the page**: new PIX rooms (credits, asked for first), connections to Property Finder, Bayut,
  WhatsApp Business and calendars, a voice on the reel.

## The AI (Raed's yes, 25 Dec 2026)

Claude Sonnet 5.6 answers Today.ai, Holmes and Ask Studio, with Raed's own key. Without the key, at the limit or when it does not
answer, the ready answers (by rule) take over and the page says why.

- **It can only read**, and only what the person who asks may open: its facts are made from that person's own `/api/records`. It never
  gets phone numbers, emails, incomes, residency or licence numbers, nor Fear and Greed, the market phase, Timing, the Lens's scores or
  the preview rating.
- **Every number is checked.** A number that is in nothing it read, or that belongs to another home or buyer than the sentence says, is
  sent back once and then the line is left out. Counts up to twelve are not checked. Sums are done by the server (`work_out`, `buying_costs`).
- **Words for someone outside** (a message, a letter) are also held for: a promise, another buyer's name, a buyer's limit or our
  opening offer to anyone but that buyer, an address or phone number. They are shown as a draft; a person approves and sends.
- **Holmes sorts a debrief**: each answer must quote the note's own words or it is dropped, and only what the agent ticks is saved. A new
  answer is added to the old one while that one still holds (the agent can turn it round), and a new limit is offered only when the note
  itself holds that sum.
- **The demo agency only.** `aiOn()` in `server/ai.ts` keeps it off for a real agency until Raed says otherwise.
- **The cost** is in the table `ai_use` (who, where, how much; never the question or the answer) and on the Integrations page. It stops at
  50 dollars a month and 5 a day (`AI_MONTH_USD`, `AI_DAY_USD`), one question at a time and twelve a minute for each person. A reset of the
  demo does not clear it. The prices are written in `server/ai.ts`: change them there if Anthropic changes them.
- The buyer's own page has no AI: its questions are still answered from the page, or go to the agent.

## The database on Replit

- The app has two databases: one for development and one for the published address. They never share rows.
- The server makes its own tables at start (`server/migrations/`). Replit would otherwise rewrite the published
  database to match the development one at every publish, so that is switched off in the Replit app's `.replit`:
  `[deployment.database]` `replitManagedMigrations = false`. Keep it off.
- Write every migration so that it can run over tables that already exist (`if not exists`), and never edit one
  that has run: add a new file.

## Secrets (on the host only)

| Name | What | Who sets it |
|---|---|---|
| `DATABASE_URL` | The PostgreSQL address | Replit, by itself |
| `MAPBOX_TOKEN` | The Lens's public map token (`pk.…`) | Raed |
| `ANTHROPIC_API_KEY` | The AI's key, from the Claude Console. Without it the ready answers stay | Raed |
| `AI_MONTH_USD`, `AI_DAY_USD` | Optional: the AI's limits in dollars (50 and 5) | Raed |
| `SESSION_SECRET` | Optional. Without it the server makes one and keeps it in the database | — |

## Run, check, test

```
cd portal
npm ci
npm run typecheck
npm run build                    # dist/web (the screens) and dist/server (the server)
DATABASE_URL=postgres://… MAPBOX_TOKEN=… PORT=5000 npm start
npm test                         # needs a local PostgreSQL the tests may create "atlas_test" in
                                 # (TEST_ADMIN_DATABASE_URL, default postgres://postgres@127.0.0.1:5433/postgres)
NODE_PATH=<playwright> node tests/shots.mjs http://127.0.0.1:5000 tests/shots   # local server only
```

The AI's screens: start the server with `ATLAS_AI_URL` at the stand-in and its test key, then `node tests/ai.cjs` (never in production: there
the address is always Anthropic's own).

Last run (31 Dec 2026, with "How it works" and the small "i" on the Engine page): 91 of 91 tests, 62 of 62 steps in the Desk. The Studio's 88 of 88 are
from the night before; nothing in the Studio changed since. The AI's screen steps
(`ai.cjs`) were not run again: they need a stand-in that is not in the repo. Before it:

Last run (27 Dec 2026, with the engine's Fear & Greed): 60 of 60 tests, 57 of 57 steps in the Desk, 88 of 88 in the Studio. The AI's 38 screen steps were
not run again; its server tests were, with one more for the meters.

The run before (25 Dec 2026, night, after the full audit): 50 of 50 tests, 35 of 35 steps in the Desk, 88 of 88 in the Studio, 38 of 38 with the
AI against the stand-in. In the audit the real AI got nine trick questions and a debrief: nothing private, no promise, no wrong number. Before that it was
asked five questions on the test site: right answers, about 3 cents each. Before that, 88 steps in the Studio; an older database (the one
published at noon) was upgraded with the new version and kept what was in it.

## The five market meters (engine ask 10, 26 Dec 2026)

`data/engine/engine-meters.json` came from `desk` (2b2f2c2) unchanged. A test, weight 0 in every score, for the CEO's Desk only.

| Meter | Where | Rule |
|---|---|---|
| Same-building price | Engine page, beside the market phase (`boards/engine/index.html`, `loadSbp`) | The 3-month and the 12-month reading always stand together, with their ranges |
| Owner Borrowing | Stockyard, The market | Folded: its line and its caution; a tap opens the chart and the ten areas, which filter the homes |
| Visa Demand | The project's page | Only the 12 projects in the file |
| Hidden Discount | Deal Room | Only the 50 projects with a line. About the project, never proof about one deal; “no discount” is never written |
| Shock Reaction | Today, as “Home sales, last 4 weeks” | Plain numbers. `alert` is null, so no alert is shown or spoken of |

- The pages show each `meter_en` line and number as the file has it (`web/src/desk/meters.tsx`). Nothing is worked out but the width of a bar.
- One way out: `server/meters.ts`, to someone who may open the Desk. The file itself is given to nobody under `/data` or `/lens-app/data`, the CEO included.
- Not in `/records`, so neither the Studio nor the AI ever holds them. `shared/meters.ts` knows a meter by its name and by the words of its line: a post, reel,
  brochure, listing text, brief, proposal, offer or message that carries one is held, and an AI answer leaves it out. `tests/meters.test.mjs` proves both.
- A new meter, or a new way of writing a line, needs its words in `shared/meters.ts`. The test fails when a line in the file is not recognised.
- +0.4% is the phase's yearly price: it is said as “this year against last year” everywhere, not “on a year ago”.
- “Prices held.” is out of public pieces (Raed, 26 Dec): a small yearly change is said as its number (`shared/media.ts`). `007_no_prices_held.sql` took it out of
  saved pieces that had not gone out; what was sent or posted stays as it went.

## One call on a page (27 Dec 2026)

The Engine page and a project's page said "Buy: …" beside "Timing: Hold", because the line is the Lens's and the timing is Outlook's.
Raed's yes, 27 Dec: Outlook leads (as the page itself says, until the decision on 10 Jan 2027). Where the two differ the line reads
"Outlook says Hold. The Lens notes: …" (`saidOf` in `boards/engine/index.html`, `oneCall` in `server/book.ts`, one test for both).
The Atlas score's test says "does not predict next year" and SHOWS TODAY in place of FAILED; its numbers (−0.038 against 0.1) stay beside it.

## Dubai Fear & Greed (engine ask 9, 27 Dec 2026)

`data/engine/engine-fng.json` came from `desk` (730dcb5) unchanged. No weight in any score. The old calculation is gone from every page.

- Read by the Lens (`v3Fg`, `src/v3.js`), the Lens's own Desk (`src/desk-v2.js`) and the Engine page (`fngNow`, from `/engine-app/fng.json`, the CEO's).
- The number is never alone: `month_before` and `plain_en` stand beside it. Where there is no room (the Lens's bar, the line on Today, the read of the market
  chapter, the path of the number) the word stands there without the number.
- Its status everywhere: “Passed its first test, live record from December 2026”. No forecast and never a reason to buy: the engine's own `rules_en` says so.
- Kept out of what leaves the agency and of the AI's answers by its name and by the words of its line (`shared/meters.ts`), the market brief now included.

## New since yesterday, and a job (28 Dec 2026)

For the journey in the Desk video (project doc `claude/desk-video.md`), and real in the portal:

- **HQ, "New since yesterday"** (`web/src/desk/jobs.tsx`): the buyers who came in (asked today or yesterday, no talk and no deal), the
  homes listed, and which fits which. "Refresh the matches" reads the records again; the server matches them each time (`fitsFor`).
  A new buyer who is with nobody yet has the CEO as agent (`agent_id` = the CEO), so only the CEO sees the file.
- **A home fits** when every ask we know is met (`full` in `shared/desk.ts`). Our own listing is measured at its own asking price, not at a typical
  sale. The ready message and "Ready for you" name only homes that fit fully.
- **Holmes, "Matches"**: his three picks, by rule: all asks met, then the Life Match (sample, only with an A.file of half or more), then our own
  listings, then the Outlook (`picks`). He says what he does not know yet.
- **A job**: `POST /api/jobs` (CEO only) gives one home and its buyers to an agent. It is a task with `job` (migration 008). New buyers go to that
  agent with it; a buyer of another agent is refused. How far it is, is counted from the pieces (`server/jobs.ts`), never typed in, and it is
  done by itself when every buyer has been sent the home.
- **Studio, `/studio/job/<task>`**: one page for each buyer, side by side, made in one touch and sent one by one from the agent's own WhatsApp.
- **The demo agency** (seed version 3): four new buyers (Nora B., Daniel S., Maha K., Victor P., asked on 18 Dec) and one new home
  (The Cove II Building 5, AED 2.85M). An older database gets them at start; nothing else in it changes. Buyers are 12 now, listings 9.
- **Late handovers**: the engine scores the chance one year after a launch. Within 90 days of the filed date, or past it, the pages say what is built
  and the days left instead (`lateChance`, `handoverFacts`). A note with an older DLD reading shows the register's newer one (`buildings.ts`).
- **The price of an area** on Today and in the Market is the engine's same-building price (`/api/meters/areas`), not the median of whatever was sold.

## Today.ai, the right hand (28 Dec 2026, step 1 of the plan in the project doc `claude/today-ai-plan.md`)

Raed's yes, 28 Dec, 21:15. Nobody asks it: it reads the whole company and says at most five things to do first, on top of Today (`web/src/desk/review.tsx`).

- **What it reads** (`company()` in `server/review.ts`): the same facts as the questions, in one piece: buyers' files, deals, listings, team, calendar, money, papers, the market, what the
  Desk already says by rule, and what the CEO did with its last list. Nothing more than the CEO may open; the same things stay out as for the questions.
- **What it gives**: for each thing the advice, two or three facts with the record each comes from, what they mean together, the last day it helps, and one action:
  a message, a price, a job, a task, a meeting, a next step, or a way to the record. The action opens the form that exists, filled in. Nothing is saved or sent before a person says so.
- **The check** (`faults`, `keep`): every number has to stand in a line about the same home or person, small counts too (the questions let counts up to twelve through). What is wrong is
  sent back once; what stays wrong is left out. An action that does not hold (a home that does not fit, a buyer of another agent, a promise) becomes a way to the record.
- **When it reads**: when the Desk opens and there is no list for the agency's day, and when something important changed (`markOf`: a new buyer, what a buyer says, a deal that moves, a price,
  a permit, money). By itself at most every ten minutes and twelve times a day; "Read again" is free of that. The demo agency's day stands still, so a new morning alone does not make it read.
- **Done and skipped** (`review_act`): it stays away until the record it is about changes (`stampOf`).
- **The host sleeps** when no request is open, so the page stays on the line while it reads (`/api/review?wait=1`, pieces of forty seconds). The lock is a row in `review`.
- **The rules stay under it**: without the AI, at the limit or when it fails, the page is the one it was. Only "signs in 3 days, rated B" is not said twice.
- **Tests**: `tests/review.test.mjs` (server) and `tests/review.cjs` (51 steps on the screen, with the list of `tests/review-list.mjs`, written by hand).
- **To try it with the real AI without a page**: `node dist/server/try-review.js 2` on the host's development copy (never the published one). It writes `try-review.txt`: what the AI said,
  what was sent back, what is left, and the cost.
- **Tried with the real AI** (28 Dec 2026, on the development copy): with the page lines about a minute and 16 to 22 cents a reading. Every fact it gave was checked against the records and is true.
- **One line on every main page** (step 2, 28 Dec): HQ, Buyers, Deals, Stockyard, Team, Finance and Licences (`PageLine`), out of the same reading (`review.pages`, migration 010), checked the same way.
  A line holds only while its record stands as it was read (`stamp`); skipped, done, changed or without the AI, the line by rule stands there again. The buyer's page and the Deal Room show the thing of today
  that is about them (`Advice`).
- **Not there yet**: following what was approved (step 3), WhatsApp and mail, the Desk for agents.

## The Company overview (Raed's yes, 30 Dec 2026, 11:41)

The Desk's first page, `/desk`. Today moved to `/desk/today`. Raed, 30 Dec: the CEO wants conclusions and results of the whole company, not one buyer's story;
every number has its breakdown, its exception and a recommendation; corporate words (receivables, overdue, payables, pending reply, on duty, on leave, below target).

- **Yesterday: Performance** (leads by source and status, Dubai's apartment sales, teams, deals), **Today: Operations** (daily target, meetings, launch, who is
  on duty, approvals, communications, contracts, cash today), **Tomorrow: Outlook** (month's target, cash of the month, key dates, projects). One page, no tabs.
- **Records**: table `company_record` (migration 011), one row for each person, lead, message, deal, payment, request, meeting, target, date, project. The demo
  company is `portal/server/seed/company.json` (60 people, 548 records, 1 Dec 2026, 11:43), made by `portal/tools/company-seed.mjs`. DEMO: people, clients,
  developers, amounts. Real: the buildings, with the engine's prices, and Dubai's sales.
- **Every figure is counted** in `portal/shared/company.ts` (`figures`), for the page and for the tests. Nothing is typed in as a result. Dubai's sales are
  `portal/server/seed/market-days.json`: 21 working days of November from DLD's transactions; they add up to the engine's own November (8,073; AED 14.0bn).
- **The three recommendations are rules, not the AI** (open leads go to the team that contacted all of its own and has most people in the office; contracts for want of
  a document; open offers without a reply for a week). Today.ai's AI review still reads the small agency.
- **Decisions** (`portal/server/company.ts`, `POST /api/company/act`, CEO only): reassign, result of a call, documents, signed, follow-ups, approve or decline, answered,
  received or paid. Each is written in `company_act` with the rows as they stood, and can be undone. Nothing is sent: replies and reminders are copied.
- **The forecast** counts the company's own deals only: signing dates, plus open offers and viewings at November's own rates. Never a market price.
- **To decide**: the commission is 2% of the price (an assumption, `setup.fee`); Raed was asked for the usual rate.
- **Not moved yet**: Today, HQ, Deals, Calendar, Team and Finance still show the small agency of 19 December, in the older words.
- Tests: `portal/tests/company.test.mjs`. Four checks of `tests/ai.cjs` with the stand-in fail since before this change (the width of Holmes's tabs by a pixel or two, and
  three on "swap the second home").

## Working beside the other chats

- The **Lens chat** keeps `main` and `layers`. To take its latest work: `git merge origin/main` into `portal`
  (the portal adds only `portal/` and this file, so there is nothing to clash).
- The **engine chat** delivers files into `data/engine/` with their manifest entries, as before.
- `portal` already holds `desk`'s three extra files (`engine-parts.json`, `engine-meters.json`, `engine-fng.json`). `main` does not.

## Going live (only on Raed's go)

Not decided yet how: either the live app is pointed at the `portal` branch, or `portal` is merged into
`main` and the live app is given the portal's server. Either way the live app then needs a database and the
secrets above, and once it serves the data itself both repos can go private (Raed does that).

## To correct or decide (collected in step 1)

- **Layla's home: settled** (the brief, 25 Dec): The Cove II Building 10, 1,312 ft², AED 3.28M, fair about 3.09M, her limit 3.15M,
  ready since May 2026. The shared demo file still says 2.75M; `story.json` and `seed/records.json` lay the right numbers over it.
- **Four towers in Business Bay have no name** in the engine's map file. They show as "No name yet" and are never offered to a buyer.
- **A.files**: the answers are demo answers, marked so.
- **Listings**: days on the market, leads and viewings are empty where the boards give none (One by Binghatti,
  The Cove II). Whether a home is ready or off-plan is not stored: it is read from the engine by the key.
- **The Studio on a phone** was not designed (Raed: no phone for now). The coded pages stack and work there all the same.

## How it works, on the Engine page (31 Dec 2026)

Raed's ask: an explanation of each engine, with a description and how it is calculated. A panel under the news bar (`#how`, `howOf` and `paintHow` in
`boards/engine/index.html`) follows the engine picked above it, or on its own row of 11. For each: the question it answers, what it is, its test,
1 what goes in, 2 what it does, 3 what comes out, with the picked building's own numbers. "How it works" beside the dial goes to it.

- The parts of Asset, Pulse and Alpha come from `engine-parts.json` through `/engine-app/parts.json` (`server/engineParts.ts`), the CEO's only. The same
  numbers now fill the hero's sheet, which showed "—" before.
- Nothing is worked out. The sums on screen are the engine's own parts, checked against the scores it published for all 408 buildings.
- Alpha is hidden when the engine is under 20% sure of it. In 113 buildings it still counts inside the published Atlas score, and the panel says so. In 52 more it has
  Gravity alone, so it has no value and does not count (`engine.py`, `alpha_val`); there the panel only says how sure the engine is. No sum is shown for either.
- Forward uses 20 similar projects and lists the closest five. The page said five before.
- Outlook starts at 5 flat sales in 6 months, Forward and the stage path at 10. The panel gives that reason where there is no number.
- 105 buildings have an Outlook from only 5 to 9 sales, with no 3-year odds. The page showed "null%" there. It now says "no reading".
- Risk holds two ratings, each on its own: the Lens's (`cap`) and Outlook's (the band its rank gives against the rating it got). The page showed only the first,
  so One by Binghatti read "BB capped at B" beside an Outlook rank of 90. It now says "AA, held at B" for Outlook and "BB, held at B" for the Lens.
- Open: the Forward card reads the area map files (7.1 for The Cove II Building 10), while Outlook's rank rests on the later `engine-why.json` (6.6). The engine
  should publish one of them.

### The small "i" (31 Dec 2026)

Raed's ask: a small info icon on each one. 23 texts, on every engine card, Fear & Greed, the building, the live line and every card below (`ibtn`, `INFC`, `INFW`,
`openInf` in `boards/engine/index.html`). It opens beside the icon, and as a sheet from the bottom on a phone: what it is, how it is calculated, the weights, its test,
and "Full calculation", which goes to "How it works".

- An engine's words are the same as in "How it works" (`howOf`), so there is one text to change. The cards' words follow the engine's own notes and any number in
  them is read from the file.
- An engine card is a button, so its "i" is a button beside it in the page, laid over it after the name (`placeIb`). Checked on all 408 buildings at four widths:
  it never touches a number. The Atlas and Outlook cards are 20 px wider for it.
