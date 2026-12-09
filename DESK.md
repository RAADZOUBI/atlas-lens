# Atlas Desk — handoff

Read this first when picking up the Desk in a new chat. The Lens's own notes are in `HANDOFF.md`; its look is in `LOOK.md`.
Last updated: 9 Dec 2026.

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
| Code | `src/desk.js` (data reading, Stockyard, the side panel, events, its CSS in `DKCSS`) and `src/desk-today.js` (the Today view and its CSS in `DKTCSS`) |
| Build | `build.py` lists `desk-today.js` then `desk.js` last (desk-today.js must come first: `dkInit` at the end of desk.js uses its CSS). That line is the only change to the Lens's files |
| Test | `tools/test/tdesk.js` (Playwright with the machine's own Chrome; no Higgsfield sandbox, no credits) |
| Engine data | `data/engine/` = the engine's run of 9 Dec 2026 (sales to 30 Nov 2026) with `engine-manifest.json`. `desk` was merged with `main` at 3caeb3b and with the engine's `engine-today` branch (5dacc76), which added `engine-today.json` and its manifest entry. `main` does not have `engine-today.json` yet |
| Opening it | The **Desk** button at the end of the mood switch, or `?desk` in the address (opens on Today); `?desk=stockyard` opens Stockyard |

Everything in `desk.js` is prefixed `dk` / `DK` and lives under `#desk`, a full-screen layer over the Lens. While it is open the Lens
underneath does not hear the wheel, touches or keys. The Lens's files are not touched, so the two chats can work side by side.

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

Last run (9 Dec 2026, with Today): 68 checks passed on desktop, phone and iPad sizes, no page errors. For Today it compares the
briefs, rings, area table, every listed project and its order, the month chart, the busiest areas, Forward leaders and laggards,
handovers and launches with `engine-today.json` itself, opens cards from Today, and checks that a copy of the file with one digit
changed is refused ("its checksum differs from the manifest"). For Stockyard it compares the tiles and filters with counts made
straight from the files, checks the sort orders, the card, Arabic, the engine pane, and that the Lens ignores keys and wheel while
the Desk is open. A missing manifest stops the Desk (checked by hand).

**Not checked here:** the Desk over the running Lens (film playing), and the live site. Both need the film, which this workspace
cannot reach.

## Going live (only on Raed's go)

1. Merge `main` into `desk` first (the Lens chat keeps changing `main`), then run `python3 build.py` again. Never hand-merge
   `index.html`: it is generated. Until `engine-today.json` is on `main`, the live site's Today says the file is not in the
   manifest (the live site reads the engine files from GitHub `main`).
2. `node tools/check.js`, run `tools/test/tdesk.js` on all three sizes, then test the Desk over the running Lens in the Higgsfield
   sandbox as `HANDOFF.md` describes.
3. Push `desk` to `main` and publish on Replit as `HANDOFF.md` says. The engine's files are already on `main`.

## Next steps (agreed order)

3. ~~Today, market side~~ built from `engine-today.json` (above). Still to add, on Raed's go: the agency's cases (DEMO) in the
   same feed: pipeline attention, target pace, follow-ups, meeting preparation, buyer-to-project matching, with actions.
4. **HQ** (DEMO): pipeline, team, targets, commissions. One fictional agency, used everywhere, its buyers matched to real projects.
5. **Integration Market and Dashrooms** (DEMO), with one real Dashroom for the Atlas Engine.

Structure and decisions: the Claude doc "Atlas structure: Lens, Desk, Studio and the engine".

## Asks for the engine

The Desk cannot show these truthfully from today's files:

- ~~What changed since the last run~~: now in `engine-today.json` (`today`), against an earlier date the engine scores itself.
- **Handover dates** as a field. Today they sit inside `risk_note` as text.
- **Payment plans and a unit's asking price** are not engine data; Studio's templates need them typed in for now.

## Open items

- Stockyard lists every engine key, including the Creek Island buildings that are not homes (kiosks, the sales centre, hotels). They
  sort last and say why they are not scored. A "homes only" switch is a small add if wanted.
- "Our stock" (the agency's own mandates) comes with the demo agency in step 4; Stockyard today is the market view.
- A link from a Stockyard row into the Lens at that project is not built.
- `atlas-engine` on GitHub is public; its README says private (Raed's call, 9 Dec 2026).
