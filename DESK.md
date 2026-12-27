# Atlas Desk — handoff

Read this first when picking up the Desk in a new chat. The Lens's own notes are in `HANDOFF.md`; its look is in `LOOK.md`.
Last updated: 15 Dec 2026.

## What the Desk is

The agency's side of Atlas: where the CEO runs the company. It is a fifth mood of this app (Real, X-ray, Bones, Gravity, **Desk**),
not a second app. Four parts: **Today**, **HQ**, **Stockyard**, **Integration Market**.

Raed's rules for it (9 Dec 2026):

- It lives in this repo on its own branch, **`desk`**. Nothing goes to `main` (the live site) without his go.
- It **reads `data/engine/` only** and takes every date and version from **`engine-manifest.json`**.
- It **never calculates a score.** It may sort, filter, count rows and turn AED/m² into AED/ft². No average, no re-score, no filled gap.
- Stockyard and Today's market side run on real engine data. HQ and the Integration Market run on demo data, tagged **DEMO**.
- This is an MVP demo portal: build every function now, connect real systems later.
- Ask before building anything. Short answers. Screenshots (desktop and phone) after every visual change.

## Where it is

| What | Where |
|---|---|
| Code | `src/desk.js` (data reading, Stockyard, the side panel, events, its CSS in `DKCSS`), `src/desk-today.js` (the Today view, `DKTCSS`) and `src/desk-cases.js` (Today.ai's cases for the demo agency, `DKCCSS`) |
| Build | `build.py` lists `desk-cases.js`, `desk-today.js`, then `desk.js` last (the first two must come first: `dkInit` at the end of desk.js uses their CSS). That line is the only change to the Lens's files |
| Demo data | `data/desk/demo-agency.json`: the made-up agency (DEMO). Not the engine's, so it is not in the manifest |
| Test | `tools/test/tdesk.js` (Playwright with the machine's own Chrome; no Higgsfield sandbox, no credits) |
| Engine data | `data/engine/` = the engine's run of 9 Dec 2026 (sales to 30 Nov 2026) with `engine-manifest.json`. `desk` was merged with `main` at 3caeb3b and with the engine's `engine-today` branch (5dacc76), which added `engine-today.json` and its manifest entry. `main` does not have `engine-today.json` yet |
| Opening it | `?desk` in the address (opens on Today); `?desk=stockyard` opens Stockyard. Only with `?desk` does the mood switch get its **Desk** button: without it the Lens is unchanged |
| Test over the Lens | `tools/test/tdesklens.js` in the Higgsfield sandbox (the film streams from the CDN; no credits): a checkout of the branch, or the live URL |

Everything in `desk.js` is prefixed `dk` / `DK` and lives under `#desk`, a full-screen layer over the Lens. While it is open the Lens
underneath does not hear the wheel, touches or keys. The Lens's files are not touched, so the two chats can work side by side.

## Desk v2: the left menu and Today on one screen (15 Dec 2026; live on `main` behind `?desk` since 15 Dec, 9d5fab7)

Raed, 15 Dec: "ok" to putting Desk v2 live. `main` was fast-forwarded to `desk` (so the Engine v4 page, the liquid glass, the photos and
portraits went live behind `?desk` too) and the Replit app republished. The Lens without `?desk` is unchanged: the engine numbers it
reads (`engine-today.json` today, yesterday, tomorrow and the phase) are the same; the newer files only add the money and Gravity parts.

Raed, 15 Dec: "yes" to Today v2 from the design canvas *Atlas Desk · the feed* (https://claude.ai/artifact/CJ6j3ytVbYbXmkdYdzo7Jj),
drawn in the Lens design system. `desk` was first merged with `main` (Lens Layout v2, one theme everywhere) at fff9193.

- **Code**: `src/desk-v2.js` (`dk2*`, CSS `DK2CSS`, built before `desk.js`). `desk.js` calls `dk2Shell()` from `dkRender`,
  `dk2Today()` for Today and `dk2Click()` first in `dkClick`. `DK.v2` is on; `?desk&deskv1` shows the old Desk.
- **Frame**: header (brand, find in Today's cases, the Lens moods: Real, X-ray, Bones and Gravity close the Desk and switch the Lens,
  Demo Agency, clock, Lens ▸); a **left menu** (the parts, Flat 4503 with its Atlas score, the engine plate). iPad landscape
  (≤ 1279 px): a rail of icons, the plate in the header. Phones and iPad portrait (≤ 899 px): a **tab bar**; the bar hides while a
  card is open.
- **Today**: Today.ai's answer ("3 cases need you first today"), tabs by kind, the cases as **one-line rows**; the open one shows
  **one score** (the engine's Atlas score, its call, its risk when not Low), the engine's verdict, the deal, the actions; "Why this
  score" opens the engine card (v3, Outlook and v4 live there); "The full case" shows the old post. 7 rows on a desktop, 4 on a phone,
  the rest behind "N more cases". Closed today (Undo) and snoozed (Bring back) sit under the list. Yesterday lists the recap; Tomorrow
  the cases lined up.
- **The map** ("The day on the city"): the cases on screen as numbered pins at their projects' points from the map files (`ll`, kept
  by `dkLoadScope`), every engine project as a faint dot, each area with its Buy count, 4503 with its Atlas score; on the Lens's
  Mapbox token a dark static map underneath (`dk2MapFit`, Mercator by hand so the pins sit right). No token (tests): dots only.
- **Numbers**: Fear & Greed is the engine's (`engine-fng.json`, read once by the Lens's `v3Fg()`), always with the month before and its plain line, the market
  phase from `engine-today.json`, reservations this month (`dkPace`, DEMO), the open pipeline (sum of the demo deals, DEMO).
  **Agenda**: the demo meetings of that day; "Reset the demo" sits there.
- Below the screen: **the engine's report for the day** as before (`dkY`/`dkT`/`dkM` and the rail), without the agency parts.
- Buttons and timing chips take the design system's look everywhere in v2; the engine report's cards keep the kit's glass for now.
- Test: `tools/test/tdesk.js` (section 2c rewritten for the rows): desk 124, ipad 124, phone 121 passed on 15 Dec.

## The market phase (10 Dec 2026, from the engine chat)

Raed, 10 Dec: "Ok" to the engine's market-phase switch on the engine and the Desk.

- `engine-today.json` has a `phase` block (engine `atlas_engine/phase.py`): the Dubai phase this year (Rising, Peak, Falling,
  Bottom) with its numbers, the phase of every year since 2008, the rule, the frozen model and, for 61 DLD areas, the phase
  reading now and if the phase turns, People, holding and yield ranks, and labels from the tests.
- **Tomorrow** opens with it: one line in the brief, then the post "Dubai is at Peak" (the numbers, the years strip, each
  area's reading). Pills order the areas by Reading now, If it turns, People or Yield; "Show all" lists all 61. The Desk
  only sorts and shows the file's values.
- Code: `dkPhLine` and `dkPhase` in `src/desk-today.js` (its CSS in `DKTCSS`); two click lines in `src/desk.js`
  (`data-dkps`, `data-dkpa`); `DK.ps` and `DK.pa` are in the Today view's repaint signature.
- This branch also has the engine's `engine-today` branch merged (ratings hold, 8ed4165).
- Merged into `main` on 10 Dec 2026 with Raed's go ("ok"), together with the clean accuracy figures; Lens map work from `main` merged in first.

## Atlas Outlook, side by side (10 Dec 2026, from the engine chat)

Raed decided (10 Dec): name **Atlas Outlook**; the rating means expected to beat its area; old and new side by side for a
month, then the switch (ratings restart that day); the fair-value gap is shown and recorded, with no weight for 12 months.

- `engine-today.json` has an `outlook` block; the full file is `data/engine/engine-outlook.json` (in the manifest).
  Per engine area: the area layer, and per building `outlook` (0-100), `outlook_source`, `n6`, `odds_beat_area_1y_pct` /
  `_3y_pct`, `outlook_dubai`, `odds_beat_dubai_3y_pct`, `rating_v3` (and `rating_v3_uncapped` before the Risk cap),
  `timing_v3`, today's `rating` and `timing_today`, `quality`, `liquidity`, `value_signal`, `life_in_area`. Dubai:
  `leaders` and `laggards` (60 each) with `outlook_dubai`, odds, `area_score`, `forward_score`.
- **Tomorrow** shows it after the phase post: "Atlas Outlook · Trial month", pills Dubai / each area; Dubai lists leaders
  and laggards; each area lists its buildings with Today (rating · timing) beside Atlas (rating · timing), Outlook,
  odds, Quality, Liquidity, Life here. On a phone each building carries a one-line comparison.
- Code: `dkOutlook` in `src/desk-today.js`; clicks `data-dkov`, `data-dkol`, `data-dkoa` in `src/desk.js`.
- For the Lens chat: the same file can feed the building card (Atlas Outlook and odds beside today's rating).
- `tools/test/tdesk.js` step 8 now changes one digit of the Today file (the file is written compactly).

## Engine: the engine without the map (10 Dec 2026, from the engine chat)

The fifth part of the nav, between Stockyard and Integration Market (`?desk=engine`, `?desk=engine&eng=life` opens one box).
It reads `engine-graph.json` (checked against the manifest like every engine file) and draws it; it computes nothing.

- **The map**: 24 boxes (7 data sources, 13 layers, 4 outputs) in columns worked out from the arrows, ordered to cut crossings.
  Colour is the box's status from the clean proof (Works, Works modestly, Partly, Describes, Weak, Fails, Warning, Data).
  Dashed arrows are not carried into Atlas Outlook; dashed boxes are on trial. Pointing at a box lights its arrows.
  Under the map, every box again as a card (the phone shows only the cards).
- **A box's page**: its question, clean proof, level and status; what it does; what it takes in and what it feeds, with the
  weight on each arrow (each chip opens that box); how it was measured; the proof year by year; and the values it gives.
- **The values** come from files the Desk already reads: `engine-today.json` `phase.areas` (Phase, People, Life, Supply,
  Area score, now published per area), `outlook.areas[].buildings` (Forward, Alpha, Quality, Liquidity, Risk, Atlas rating,
  Buy/Hold/Wait, Market Atlas), `outlook.dubai` (the Outlook's Dubai list) and `engine-accuracy.json` (Value by area).
  Sortable by any column (a second click turns the order), 25 rows, Show all.
- Data contract: `engine-graph.json` = `{engine, data_as_of, what, nodes[{id, kind, name, short, question, level, status,
  status_text, what, proof{figure, years_right, by_year, measure, bar}, facts, inputs, feeds, table, trial}], edges[{src, dst,
  label, weak}], status, tables}`. Written by `python3 -m atlas_engine graph` (and by `today`), from proof.json, the study files
  and the calibration; nothing is typed twice.
- **Why this score** (10 Dec 2026): tap any area, building or project name in a layer's table (`?desk=engine&why=a:<area>`,
  `b:<building key>`, `p:<project no>`). It reads `engine-why.json` (manifest-checked) and lays out the engine's own parts:
  - an area: Area score (its phase reading, People and Life, each ranked across Dubai's projects, averaged); the phase
    reading as constant + price rank × weight + momentum rank × weight, now and if it turns; People's three ranks; Life's six;
    Supply ahead;
  - a building: Atlas rating (Outlook band, then the Risk cap); Outlook in its area with the odds; the Forward Score as three
    pushes (model, cheaper than its area, look-alikes) that add up to it; inside the model, each input's push in points
    against the average Dubai project; Buy/Hold/Wait from its rule; the Dubai Outlook as half area, half project;
  - a project on the Dubai list: the same without the building's rating.
  The tests check that every Forward Score equals the sum of its parts and that the pages agree with engine-today.json.
- **Gravity** (10 Dec 2026, on the `desk` branch until Raed's go): Money, People and Life sit together as one Gravity group (a
  bracket on the map, their own row of cards). Money Gravity v1 (family transfers, family homes' share of the money, family
  pull; land purchases and the price ripple watched) and Gravity (equal thirds, ranked again) come from `engine-today.json`
  `phase.areas` (`money`, `gravity`, `gravity_strong`, `money_parts`, `watch`). The Gravity page shows where the three overlap
  (the tested ladder: 0, 1, 2, 3 strong layers ended at the 42nd, 52nd, 61st, 68th percentile; the areas strong on all three
  now). The Money page carries the money map from `engine-money.json`: Dubai's home sales value by type each year, this year's
  movers (gaining family-home money, gaining investor-unit money, losing family-home money) and every area's split.
  "Why this score" for an area now opens with Gravity and Money. Gravity is not in Atlas Outlook during the trial.
- Next in this tab: data pages (each source: coverage, dates, quirks, what is missing) and the track record (live readings
  against what happened, as the registry fills).

## Photos, logos and portraits (12 Dec 2026, `desk` branch only)

Raed, 12 Dec: "add photos for people and developers, projects, buildings, units". His choices (asked): AI portraits for the
demo agency's people; each developer's logo from its own site; developer brochure photos for projects and buildings; units later.
- People: `data/desk/people/<id>.jpg` (256 px), Higgsfield Soul 2 portraits of the 14 made-up people (6 team, 8 buyers), made
  12 Dec 2026 (about 2 credits). `demo-agency.json` gives each person a `photo`; the Desk reads it from wherever the demo file was
  found (`DK.demo._base`). Shown on deal and brief lines and in the agenda; hover says "AI portrait · DEMO".
- Projects, buildings, developers: `engine-media.json`, written by the engine (`python3 -m atlas_engine.v4.media4 <lens>/data/engine`,
  atlas-engine `atlas_engine/v4/media4.py`), in the manifest and checked like every engine file. Per DLD project number its
  photos and their source (Bayut, DXB Interact / FAM Properties, broker sites; matched by name; every link checked in a browser on
  12 Dec 2026: Oliva's image host did not answer and Oliva rates projects itself, so its photos are out; 164 projects, 284 photos),
  per DLD developer number its name, site and logo (the site's icon through Google's site icon service; 298 of 828 have a site),
  and `pdev`, each project's developer. Photos are linked where they are hosted: a preview only, licence before selling.
- On the Desk (`src/desk-media.js`, `dkM…`, CSS `DKMCSS`; listed before `desk.js` in `build.py`): a thumbnail at the start of every
  Stockyard and Engine v4 row and on case cards; a photo, a strip of up to five and a caption on the building's card; the
  developer's logo before its name (looked up by the project's DLD number through `pdev`). A photo or logo that fails gives way
  to the next picture, then initials.
- Satellite (Raed, 12 Dec: "Yes" to satellite views where there is no developer photo): `engine-media.json` `sites` gives a
  checked GPS point per DLD project and its confidence (atlas-engine `atlas_engine/v4/sites4.py`: Atlas pins first, then
  OpenStreetMap's named buildings and catalogue points matched by name that lie inside their DLD area, are not a geocoder's
  shared fallback spot and agree with any second source; then, for a project with no point of its own, the middle of its
  development's located phases ("AZIZI VENICE 14-BUILDING G" -> Azizi Venice) or of its DLD master project). 1,163 projects:
  483 High, 399 Medium, 281 Area. Checked against the pins: High median 36 m off, 91% within 150 m; Medium median 72 m, 16% over
  500 m; Area (hold-out) family median 94 m, 10% over 1 km, master project median 374 m, 78% within 600 m. So the Desk draws
  High as the site (close, gold pin), Medium as the area around the project (wider, "location approximate") and Area widest
  ("the area of ..., not the building's own spot"). With the developer photos, 1,178 projects have a picture: 38% of last
  year's off-plan sales and 48% of ready sales. Drawn from Mapbox satellite with the Lens's own token (`liveToken()`, never in
  the repo): in a row only where there is no photo (marked SAT), in the card after the developer's photos with its own caption
  and © Mapbox © Maxar © OpenStreetMap. Without a token (a githack preview) there is no satellite and rows keep initials.

## The Desk in the Lens's liquid glass (12 Dec 2026, `desk` branch only)

Raed, 12 Dec: "We need to apply the latest design system from the lens chat for the desk and the engine", then, on the first
try in the older Kit board's dark bracket cards: "The look is not right! That was glass liquid modern style". The Lens's live look
since 10 Dec is liquid glass (`head.html`, `body.lk2.lq`). `src/desk-kit.js` (`DKKCSS`, added last in `dkInit`, listed before
`desk.js` in `build.py`) restyles every part, Engine and Engine v4 included, without moving anything:
- the Desk blurs the city behind it once (blur 30 px, saturate 170%, brightness .52) over soft cyan, violet and gold glows;
  the panes inside take a light glass fill with a sheen at the top edge and no blur of their own (the Lens's blur budget);
- panes rounded (18 px; number tiles 16 px), white hairline edges, an inset light along the top; lists are one glass pane with
  hairline rows; the side card is a floating glass sheet (24 px), full screen on a phone;
- the parts in one glass capsule; every control a pill; the active one cyan glass; the selected row gold;
- numbers in Rajdhani 700 (names stay Plex Sans), labels in Plex Mono caps, titles with a rule that fades right;
- fall #FF8A7F, rise #3DDC97, DEMO #FF6FAE; the Desk loads Rajdhani itself; the Engine graph's boxes round (10 px, groups 16 px).

## Engine v4 preview (11 Dec 2026, from the engine chat; `desk` branch only)

Raed, 11 Dec: "Yes" to putting v4 on the Desk's test branch to see it before anything goes live. v3 and its Atlas Outlook
trial stay live; nothing of v4 goes to `main` without his go.

- A sixth part of the nav, **Engine v4** (`?desk=v4`), after Engine. It reads `engine-v4.json` (in the manifest, checked by
  size and checksum like every engine file, and its `data_as_of` must equal the manifest's). The engine writes it with
  `python3 -m atlas_engine.v4.publish4 <lens>/data/engine` (atlas-engine `atlas_engine/v4/publish4.py`), which also adds
  its manifest entry and leaves the other entries as they were.
- The page: the six answer cards (Return, Value, Liquidity, Risk, Unit types, Rating) with each test's status, proof and
  limit as the file writes them; v4 against v3 year by year (the higher of the two in each pair is lit); every project v4
  scored (All / Ready / Off-plan, search, sort by Return score, Rating, Value below fair first, Liquidity, Net yield or
  Name, a Late handover switch). A row opens the card: Rating (and the cap), Return, Value, Liquidity, Risk facts,
  the unit types table and v3 today for comparison.
- The Desk writes fractions as percentages and AED/m² as AED/ft² (m² as ft² for sizes); everything else is as written.
- Code: `src/desk-v4.js` (`dk4…`, CSS `DK4CSS`), listed before `desk.js` in `build.py`; hook lines in `desk.js` (the view,
  the side card, clicks, retry, search and sort events, CSS). The `?desk=` check now accepts digits (`v4`).
- Test: `tools/test/tdesk4.js` (16 checks against the file itself, desktop and phone; a changed file is refused).

## What is built (steps 1 to 3, 9 Dec 2026)

**The shell.** Top bar (Atlas Desk plate, the four parts, the engine plate, `Lens ▸` to go back). HQ and Integration Market
say "next step" until they are built. The Desk opens on Today.

**Today, from `engine-today.json` only** (Raed, 9 Dec: "Build the Today view from that file and change nothing in it").

- A feed in the look of the "Atlas Desk · the feed" design canvas: Yesterday / Today / Tomorrow switch (also keys 1, 2, 3), a brief
  on top of each, then one post per part of the file, and a rail beside it (the numbers, the next filed handovers, where the data
  comes from, the keys). On phone and iPad portrait the rail goes under the feed.
- **Yesterday:** DLD flat sales month by month (sales, median price as a line, off-plan share, value; tap a month for all four),
  the last three months against a year earlier, the engine's three areas in DLD's names, the ten busiest areas. The file's scope and
  completeness notes are shown under the chart.
- **Today:** what the scores did between the file's `compared_with` date and the manifest's data date: rings per kind of change
  (Severe risk, New Buy, Buy dropped, Rating down, Rating up, First rated) that filter the feed, an area filter, the three areas
  then → now, and the projects the file lists for each kind ("Showing 10 of 94": the file lists up to 10 per kind).
- **Tomorrow:** the Forward list's leaders and laggards with the confidence rule and the track record, the 27 filed handovers in the
  three areas by month (progress, risk, late-handover chance), Dubai handovers by month with the register's 6 Jul 2026 date shown,
  and the launches.
- A project opens its full engine card from its area's map file (or the Forward list); that file is read and checked the first time
  it is needed. Two handovers have no engine key in the file (Iridian Park 2, Canal Crown) and say so.
- Prices are shown per m², as the file writes them (Stockyard converts its own values to ft²). The Desk counts and orders rows and
  scales bars; it shows no difference, average or total that is not in the file. The brief is fixed wording around the file's
  numbers, not a live AI call.

**Today.ai's cases for a demo agency (DEMO), in the same feed** (Raed, 9 Dec: "Go ahead").

- `data/desk/demo-agency.json` is one made-up agency, "Demo Agency": 6 people, 8 buyers with briefs, 20 deals, 7 tasks, 7 meetings
  and a log. Its dates are days from the day the Desk is opened (0 today, -1 yesterday, 1 tomorrow), so the demo never goes stale.
  Every deal and meeting points at a real engine project. The file must say `"demo": true` or the Desk will not use it.
- Today.ai is a set of rules in `dkCases` (desk-cases.js) that joins those records with the map files and `engine-today.json`:
  1. a live deal on a project the engine just moved against it (Severe risk, Buy dropped, rating down);
  2. a task past its day; 3. a buyer who is looking, and the engine's Buy calls that fit the brief, first when one is a new Buy call;
  4. a meeting today or tomorrow, with a pack from the engine card; 5. a live deal with no contact for 7 days or more;
  6. a task due today or tomorrow; 7. other buyer matches; 8. a client whose project has a filed handover ahead (engine progress,
  risk and late-handover chance).
- A buyer's matches are a filter, not a score: the engine's Buy calls in the brief's areas, at or under its AED/ft², at its rating
  or better, ready or off-plan as asked, never at High or Severe risk, one per DLD project, in the engine's Forward order.
- Rules compare dates and count records of the demo agency; every engine value in a case is the engine's, as written.
- Each case has actions: done (and Undo), approve a draft ("DEMO: nothing was sent"), assign, snooze to tomorrow, compare (the
  engine's values side by side in the side panel), open the engine card. They are kept in this browser only
  (`localStorage` `atlasDesk.cases`); "Reset the demo" in the rail clears them.
- Today: the agency's line in the brief, four DEMO rings (Deals, Matches, Follow-ups, Meetings) before the engine's, the cases in
  the order a CEO needs them, and "Done today". Tomorrow: meetings, tasks, handovers and snoozed cases. Yesterday: a recap from the
  demo records. The rail: reservations this month against the target, today's agenda, the pipeline by stage.
- Every agency post carries a pink DEMO tag; engine posts never do.

**Stockyard, on real engine data.**

- Areas come from the manifest, in its order: Creek Island (79 keys), Business Bay (142), Jumeirah Village Circle (247), and the
  Dubai-wide Forward list (979 projects).
- Four tiles count the engine's Timing calls (Buy, Hold, Wait, Not called); a tile filters the list.
- Search (name, developer, DLD number), sort (Forward, Rating, Market Atlas, Value today, In profit, Name), two switches
  (BBB or better, Forward confidence 40%+), and English or Arabic for the engine's verdicts.
- A track-record line under the tools, in the Lens's words, from `engine-accuracy.json`.
- Each row: name, developer, DLD number, the engine's one-line verdict, Rating and outlook, Timing, Forward, Market Atlas,
  value today in AED/ft² with paid vs fair, deals in profit, Risk. A row the engine did not score shows the engine's reason.
- A row opens its full card: the next 12 months (Forward, likely range, reasons, look-alikes, stage), value and deals
  (launch to today, deals in profit, deals by grade), Market Atlas and its parts, Risk, developer, the engine's note with Copy.
- The engine plate opens "What the Desk is reading": the manifest's dates, each file and whether it matched, and the engine's own
  test results.

**The confidence rule** is the Lens's (`eng2.js`): 40% and over shown; 20–40% shown and flagged "low confidence"; under 20% "pending".
A Timing call under 40% is outlined, under 20% dashed.

**The file check.** The Desk reads the manifest first, then takes a file only if its size matches the manifest, its SHA-256 matches
(where the browser can check: https or localhost), and, for a map file or `engine-today.json`, its own data date and engine version match the manifest's.
A file that does not match is refused with the reason; the Desk shows nothing from it. With no manifest the Desk shows nothing at all.
Files are looked for on the site first, then on GitHub `main`, then on GitHub `desk` (the live server serves only the page).

## Build, check, test

```
python3 build.py
node tools/check.js                                   # must print TOP LEVEL OK and token placeholder OK
python3 -m http.server 8790 --bind 127.0.0.1 &        # in the repo root
node tools/test/tdesk.js http://127.0.0.1:8790/ /tmp/desk-shots desk     # then phone, then ipad
```

`tdesk.js` needs Playwright (`NODE_PATH` to where it is installed) and Chrome (`CHROME=`). Set `DK_FONTS` to a folder of
`@fontsource` packages to get the real type in the screenshots. It blocks every outside request, so the Lens under the Desk stays on
its loading screen there: that is expected (its film is on the Higgsfield CDN).

Last run (9 Dec 2026, with Today and the agency cases): 91 checks passed on desktop, phone and iPad sizes, no page errors. For the
agency cases it re-reads the demo file and the engine files itself and checks the matches, the ring and brief counts, the pace,
the handover values, the recap, the DEMO tags, the area and ring filters, compare, done, approve, assign, snooze, a reload and reset. For Today it compares the
briefs, rings, area table, every listed project and its order, the month chart, the busiest areas, Forward leaders and laggards,
handovers and launches with `engine-today.json` itself, opens cards from Today, and checks that a copy of the file with one digit
changed is refused ("its checksum differs from the manifest"). For Stockyard it compares the tiles and filters with counts made
straight from the files, checks the sort orders, the card, Arabic, the engine pane, and that the Lens ignores keys and wheel while
the Desk is open. A missing manifest stops the Desk (checked by hand).

The Desk over the running Lens and on the live site is checked in the Higgsfield sandbox with `tools/test/tdesklens.js` (this
workspace cannot reach the film or replit.app).

## Going live (only on Raed's go)

**10 Dec 2026, on Raed's go: `desk` merged into `main`; the trial month starts.** Atlas Outlook side by side with today's
scores (both shown, readings recorded) from 10 Dec 2026 to 10 Jan 2027; then Raed decides the switch. With it: the Engine
tab and "why this score". Desk tests on the merged `main`: 115 desk, 113 phone, 115 iPad; `tools/check.js` OK.
Published on Replit the same evening (main 5151176) and checked on https://atlas-lens.replit.app: `?desk=engine&why=b:…`
opens the building's breakdown, Tomorrow shows Atlas Outlook, no console errors; without `?desk` the Lens is unchanged.

**Live since 9 Dec 2026, behind `?desk`:** `main` = `desk` = a87e505, published on Replit the same day. Checked with
`tools/test/tdesklens.js` in the Higgsfield sandbox over the running Lens (film playing) and on https://atlas-lens.replit.app,
desktop and phone: 9 of 9 each, no page errors. Without `?desk` the Lens is unchanged. To update it later:


1. Merge `main` into `desk` first (the Lens chat keeps changing `main`), then run `python3 build.py` again. Never hand-merge
   `index.html`: it is generated. Until `engine-today.json` is on `main`, the live site's Today says the file is not in the
   manifest (the live site reads the engine files from GitHub `main`).
2. `node tools/check.js`, run `tools/test/tdesk.js` on all three sizes, then test the Desk over the running Lens in the Higgsfield
   sandbox as `HANDOFF.md` describes.
3. Push `desk` to `main` and publish on Replit as `HANDOFF.md` says. The engine's files are already on `main`.

## Next steps (agreed order)

3. ~~Today~~ built: the market from `engine-today.json`, the agency's cases (DEMO) by rules. Later: a live AI layer to write the
   wording and answer questions (needs a small server and an API key: Raed's call), and real integrations in place of the demo file.
4. **HQ** (DEMO): pipeline, team, targets, commissions. One fictional agency, used everywhere, its buyers matched to real projects.
5. **Integration Market and Dashrooms** (DEMO), with one real Dashroom for the Atlas Engine.

Structure and decisions: the Claude doc "Atlas structure: Lens, Desk, Studio and the engine".

## Asks for the engine

The Desk cannot show these truthfully from today's files:

- ~~What changed since the last run~~: now in `engine-today.json` (`today`), against an earlier date the engine scores itself.
- **Handover dates** as a field. Today they sit inside `risk_note` as text.
- **Payment plans and a unit's asking price** are not engine data; Studio's templates need them typed in for now.
- **Every change, not 10 per kind.** `engine-today.json` lists up to 10 projects per kind of change, so Today.ai only sees a deal's
  project change if it is among them. A full list (keys only would do) lets it catch every deal.
- One change item has the name `nan` (Business Bay, new Buy); the Desk shows "No name in the file".

## Open items

- Stockyard lists every engine key, including the Creek Island buildings that are not homes (kiosks, the sales centre, hotels). They
  sort last and say why they are not scored. A "homes only" switch is a small add if wanted.
- "Our stock" (the agency's own mandates) comes with the demo agency in step 4; Stockyard today is the market view.
- A link from a Stockyard row into the Lens at that project is not built.
- `atlas-engine` on GitHub is public; its README says private (Raed's call, 9 Dec 2026).
