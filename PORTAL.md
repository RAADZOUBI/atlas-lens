# Atlas portal — handoff

Read this first when picking up the portal in a new chat. The plan and every decision are in the Claude
project docs `claude/portal-brief.md` (the brief) and `claude/studio-brief.md`. The Lens's own notes are
in `HANDOFF.md`, the old Desk's in `DESK.md`, the Lens's look in `LOOK.md`.

Last updated: 25 Dec 2026, 13:30 (the Desk's violet look approved by Raed at 13:04; Layla's home is AED 2.95M everywhere).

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

## The build order (the brief, section 1)

1. **The base** — done. On Raed's word (24 Dec, 22:07) it went further at once: one look for all three (the Studio's; undone on 25 Dec for the Desk and the Lens),
   the approved Desk pages with their data, a Studio that works, the Engine page as designed. Waiting for his yes.
2. One full path, end to end: pick a building in the Lens → Layla H. in the Desk → her proposal in the
   Studio → sent as a page on a phone → her opening shows in her Deal Room.
3. The rest, page by page: the Desk first, then the Studio.

## Where things are

| What | Where |
|---|---|
| The portal's code | `portal/` (this branch only) |
| The server | `portal/server/` — Node, Express, PostgreSQL. `index.ts` starts it |
| The database's tables | `portal/server/migrations/*.sql`, run once each at start, in name order |
| The demo agency | `data/desk/demo-agency.json` + `portal/server/seed/story.json`, put in place by `server/seed.ts` |
| Who sees what | `portal/server/policy.ts` (checked on the server for every request) |
| The screens | `portal/web/src/` — React, built by Vite into `portal/dist/web` |
| The approved boards | `portal/boards/{desk,studio,engine}`: the design canvases' own files, unchanged. `portal/tools/boards.mjs` turns each into `dist/boards/<area>/<Name>.json` at build |
| Two looks | **On Raed's word (25 Dec) the Desk does not wear the Studio's look (10:19), and its main colour is violet, not blue, with the Engine's glass and light (11:06).** `portal/web/public/skins/atlas.css` holds those values, read from the approved Engine page, for the frame (`.fr.dk`) and inside every Desk board (`:host`); `portal/web/src/styles/atlas.css` is the bar, the menu and the light behind. The approved boards are not edited: `tools/boards.mjs` turns the last written-out blues violet at build time and keeps Asset blue and Alpha violet in the score rows, as on the Engine page. The Studio keeps its own: `skins/theme.css` + `studio.css`. `skins/desk.css` holds only states, the main button and small-screen rules; `skins/lens.css` (added to the Lens's page when it is served) hides its second name and makes the chosen button readable on a small screen; `page.css` + `page.js` are the buyer's page. `Frame.tsx` (`family()`) decides which look a page gets |
| What the buttons do | `portal/web/src/shell/wire.ts` (one rule per button), `Dialogs.tsx`, `sums.ts` (the calculators' sliders), `shot.ts` (PNG, PDF and .zip made in the browser) |
| The Studio's own pages | `portal/web/src/studio/`: workbench, building, create, editor, send, piece, library, calculators |
| A buyer's piece | `portal/shared/piece.ts` draws it, in the editor and on the page that is sent; `server/work.ts` makes, checks, freezes and sends; `server/page.ts` is the public page `/p/<token>` |
| Tests | `portal/tests/base.test.mjs` and `work.test.mjs` (26 checks), `shots.mjs` (every page on four sizes), `clicks.mjs` (clicks every button) |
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
  buyers and deals; listings and the market are for everyone; the Desk is the CEO's in the demo.
  Someone else's buyer answers exactly like a buyer who does not exist. The demo agency's own file
  (`data/desk/demo-agency.json`) holds every buyer, so the server gives it to the CEO only.
- **One database**: one record of each thing — agency, person, buyer (with the A.file), listing, deal, task,
  meeting, piece, version of a piece (the frozen copy that was sent), event, approval, brand kit, rule.
  A building is not a table: the engine's key is its record.
- **The demo** starts on Sat 19 Dec 2026, 11:43 (Dubai) with its story in place. What people do after that is
  saved with its real time. "Reset the demo" (Settings, CEO) brings the start back and keeps the logins.
- **The database sleeps** when nobody uses it (it is billed by the hour awake). So: no timers that touch it,
  connections closed after 10 idle seconds, and pages, the Lens and data files are served without it.

- **The Desk's pages are the approved boards.** Each is mounted in its own shadow root inside the shared frame, with
  its own bar and menu taken off. A buyer, deal or building the boards were not drawn for gets the same page from the
  database and the engine's files (`pages/Desk.tsx`). What a board shows is the approved demo story; what is added or
  done (a deal, a listing, a task, an approval, a note) is saved and shown beside it.
- **Real, end to end**: pick a building (408) or a buyer → create a proposal, comparison or price offer from the
  engine's files → change words, order, angle, tone → the check → send as a link → the buyer opens `/p/<token>`, moves
  the fees, asks → the agent answers; the Deal Room shows it. An agent's price offer waits for the CEO's OK.
- **Approved boards for Creek Waters 2, with working buttons and downloads**: listing pack, posts, reel (its scenes, not
  a video file), brochure, listing text, market brief, PIX, photos and map, brand kit, the sample library.
- **Says plainly that it is not there yet**: Ask Studio, Holmes and voice (the AI key), new PIX pictures (Higgsfield credits),
  connections to other tools, file uploads, the reel as a video.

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

Last run (25 Dec 2026, noon): 26 of 26 tests passed; every Desk page looked at on desktop, the main ones on iPad and phone; the Studio's
pages compared picture by picture with the version before: no change.

## Working beside the other chats

- The **Lens chat** keeps `main` and `layers`. To take its latest work: `git merge origin/main` into `portal`
  (the portal adds only `portal/` and this file, so there is nothing to clash).
- The **engine chat** delivers files into `data/engine/` with their manifest entries, as before.
- `portal` already holds `desk`'s one extra commit (`engine-parts.json`). `main` does not.

## Going live (only on Raed's go)

Not decided yet how: either the live app is pointed at the `portal` branch, or `portal` is merged into
`main` and the live app is given the portal's server. Either way the live app then needs a database and the
secrets above, and once it serves the data itself both repos can go private (Raed does that).

## To correct or decide (collected in step 1)

- **Layla's home is AED 2.95M in her deal too** (settled by Raed, 25 Dec): her asking price, as in the listing. The shared demo
  file still says 2.75M; `story.json` lays the new price over it, migration 004 corrects an agency already filled, and
  `tools/boards.mjs` (`LAYLA`) corrects the boards and the totals with it in. The price of an offer stays 2.75 to 2.80M.
- **The Cove II's size and price: open again, asked on 25 Dec.** The brief (section 9, changed 25 Dec, 12:34) says 1,312 ft² at
  AED 3.28M, ready since May 2026, Layla's limit AED 3.15M, on Raed's yes in the Studio chat. In this chat he said yes to
  AED 2.95M at 13:04, to a question asked before that change was seen. The database and the boards hold 1,180 ft² at 2.95M
  until he says which one counts.
- **A.files**: the database has each buyer's A.file share (65%, 30%, …) from the Buyers board, but not the ten
  answers. Layla's are needed for step 2 (and for engine ask 4).
- **Listings**: days on the market, leads and viewings are empty where the boards give none (One by Binghatti,
  The Cove II). Whether a home is ready or off-plan is not stored: it is read from the engine by the key.
- **The Studio's tool boards on a phone** are only shown small (Raed: no phone for the Studio for now). Its own pages do fit.
