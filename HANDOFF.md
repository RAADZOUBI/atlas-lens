# Atlas Lens — handoff

Read this first in a new chat. It says what is built, how to work on it, and where we stopped.
Last updated: 4 Dec 2026.

## Layout v2 from the design system (branch `layers`, 11 Dec 2026) — NOT live
Raed approved rebuilding the Lens from the design system: https://claude.ai/artifact/PsuNJ4eyc57ojVZNuUarTn (tokens, lenses, moods, 39 layers, 13 switches, guidelines). The layout design it came from: https://claude.ai/artifact/EtZYr8s4kQEFoSxztPhfqN. Step 1 is on `layers`; main is untouched (ask Raed before pushing to main).
- **Tokens** in `head.html` between `/* ===== Atlas Lens design system: tokens` and `end of the design system tokens` — generated from the system's `tokens.json` (regenerate, don't hand-edit). `body[data-theme]` follows the mood (set in `lmStyle`). In the app, Bones changes only the map tokens: its light glass waits until every panel takes its colours from tokens. The old `--glass` is now `--glass-old`.
- **Lens colours** (`V2LQ`): Value #fb923c, Access #22d3ee, Living #34d399, Light & Air #facc15, Growth #a78bfa, Home #60a5fa. The old Home gold (#f5b83d, #f2bd55) is Home blue everywhere: 4503 is always Home blue.
- **Real at dusk by default** (`lightPreset()` → dusk; `?light=day` keeps day). Base map colours per mood: `LMCOL` / `lmCols()` in livemood.js (the system's map tokens); city buildings `LMBLD.dusk`; our island's lights ×0.5 and environment ×0.45 at dusk (`l3Light`); `mlight` (lighter glass tint) only for Real by day and Bones. Not testable in the sandbox (the keyless test map is satellite): check on the live site.
- **Layout** (`src/v3.js`, CSS block `the layout, version 2` in head.html; `body.v3`, desktop and iPad landscape ≥ 1000 px wide; `?v2` keeps the old layout): one header row (brand · place · search · mood · For · All data · Layers · clock), lens tabs under it, the **answer card** (`#v3ans`: eyebrow, one sentence with its number from `v3Answer()`, a supporting line, the story's three points from `v2CoList`), the area column (`#v2L`) under it or, when the screen is short, behind the key "On the map and more" (`#v3more`, opens beside the answer), the **inspector** (`#v2R`) folded until a tower or 4503 is picked (`islSelect` / `mapTwSel` wrapped; ✕, Esc and the 4503 tab), the map tools top right, the minimap under them, one **dock** (`#v3dock`) with the four numbers (`#v2kp`) and the years (`#depth`). Story discs take the lens colour (`--v3lc`); tags are glass with sans names.
- **Phone**: the answer card leads the sheet (under the place), peek 236 px; lens chips in the system's style.
- **Step 2 (14 Dec)**: the dock's **time chart** over the rail (`v3Chart`, `#v3tc` in `#ttrack`, on the rail's own `tPct` scale): Creek Harbour's price line (`CHQR` solid, `CHQD` before Q3 2024 dashed, DEMO), handovers within 4 km by year as columns (`flSu`, DEMO), 4503's keys (Home blue) and the Blue Line (cyan, dashed) as lines; the legend carries the latest price and a DEMO tag. **On-the-map chips** (`v3Chips`, `#v3chips`, the lens's first five switches from `flRows`, toggling through `flToggle`) sit above the dock in the map's window (placed by `v3Lay`, clear of the column, the inspector and the radar). **Value on the map** (filters.js, behind `window.__v3on`): the price classes as a heat field (radial gradients `flhg<i>` instead of the dot pattern), and the yield gauges' feet as yield rings (rx 12–30, stroke 2–5 by yield). **Cards, nav, roadmap and the welcome** restyled to the system's type roles (label mono 11 capitals .1em; body sans 13/19; tags radius-6; switches and pressed states in the lens colour).
- **14 Dec, after going live**: the live map is **day** again by default (Raed: no dusk; `?light=dusk` still shows it). **Always on screen** (`v3Top`, `#v3top`): the engine's Atlas score (Market Atlas 0–10 with its confidence, `market_atlas` / `market_atlas_conf_pct`) for 4503's tower, or for the tower picked on the map (island `engine_key`, the two towers' `TWEK`); beside it **Dubai Fear & Greed** 0–100, worked out in the Lens (Raed chose this) from engine-today.json `phase.now` until the engine publishes its own index: sales last 3 months vs a year before 35% · sales this year vs last 25% · same-building price change 25% · off-plan share 15% (sales 50 + change %, price 50 + 5 × change %, off-plan 40%→0 … 90%→100); tap it for the inputs. Desktop: beside the lens tabs (tightens before it reaches the map tools); phone: a compact row under the levels. Start-up is guarded (a failure in `v2Init` no longer stops the later files; `v3Init` starts on its own); `?why` shows errors on the page; short screens (≤ 820 px high) tighten the answer card; the radar steps aside when the map tools reach it; the clock gives way below 1440 px.
- **One theme everywhere (14 Dec)**: the old CSS (before the tokens block) was rewritten by script onto the tokens: text colours → `--ink/--ink-2/--ink-3`, dark panel fills → `--glass-strong/--glass`, cyan tints → `--raised/--raised-hover/--selected`, cyan borders → `--glass-line`, Rajdhani → Plex Sans, sizes under 11 px → 11, letter-spacing over .1em → .1em (map SVG and canvas rules skipped). The old variables point at tokens (`--mute --dim --edge --edge2 --glass2 --hud --v2t --v2l --v2n`); `--lock` is the lens colour, `--v2c` too in v3. Every card, menu, drawer and pop-up (`#flcard #v2pm #v2aum #layers #intel #road .rm #card #holo #twFl #twTip #qres #flwave #v2case #v2mr #v2nvh #xhint #xback #bchip`) takes glass, a hairline and the system's radius; the map card in the type roles, under the score row beside the map tools; drawers between header and dock; menus over the score row; All data's tiles, the Roadmap's tiles, the district value tags, the radar (canvas colours neutral, view cone Home blue) and the phone's header, moods, levels and place title restyled.
- **Fear & Greed is the engine's own since 27 Dec 2026** (`portal` branch only): `v3Fg()` reads `now` of `data/engine/engine-fng.json` and works nothing out; the method above is gone. The number is never shown alone: the bar shows the needle and the word, the panel the number with the month before, the plain line, the five parts and "Passed its first test, live record from December 2026".
- **Still to do**: Bones' light glass; the radar's look.

## Where things live

| What | Where |
|---|---|
| Live site | https://atlas-lens.replit.app |
| Code | GitHub `RAADZOUBI/atlas-lens` — `main` is what is live, `live3d` is the working branch (keep them level). **`one-look`** holds the one-app rebuild (see below), not live until Raed approves. **`xray`** held the X-ray (see below); live since 2 Dec 2026 (`main` = `live3d` = `film4503` = `xray`) |
| Atlas Desk | Since 9 Dec 2026 on `main`, behind `?desk` only (without it the Lens is unchanged: no Desk button). Built on branch `desk`; read `DESK.md`. Its files: `src/desk*.js`, `data/engine/engine-today.json`, `data/desk/`. `build.py` lists the three desk files last |
| Hosting | Replit app, replId `1b75fd9a-e840-4942-87e2-05cfe78745f0`. Its `serve.mjs` / `fetch-page.mjs` fetch `index.html` from GitHub `main`, put the Mapbox token in, and serve only `/` |
| Mapbox token | Only in the Replit secret `MAPBOX_TOKEN`. Never in the repo: the page keeps the placeholder `%%MAPBOX_TOKEN%%` |
| Photos and clips | Higgsfield CDN `https://d2ol7oe51mr4n9.cloudfront.net/user_39wvlc1C5jE8VjNzGYnopx5vE1b/<id>.jpg|.mp4` (CORS open, byte ranges) |
| Test machine | Higgsfield sandbox (`sandbox_exec`): Playwright + SwiftShader. Files there are wiped after a day unused; the test scripts are kept in `tools/test/` |

## Working with Raed (the owner)

- **Ask before building anything** (code, files, artifacts). Propose, then wait for a clear go. "Ok / Oky / proceed" after a proposal is a go.
- **Quote Higgsfield credits before any spend**, and stay inside the agreed amount. Balance on 1 Dec 2026: **266.78 credits**.
- **Short, direct answers.** No long explanations.
- Demo numbers stay tagged **DEMO**. AI images stay labelled **"AI render of this 3D model · not a photograph"**.
- He judges by eye: show screenshots (desktop and phone) after every visual change, **next to the lens**.
- **One look (1 Dec 2026, his rule):** the lens is the only approved look and the only app. Nothing gets its own bars, tabs or style. `LOOK.md` is the rulebook: check every screen against it before showing it.
- The pitch is for an agency CEO: one project, Creek Waters 1 + 2 (Emaar, Dubai Creek Harbour), story home **4503** (CW2, level 45).

## What is built

1. **The lens (film + HUD)** — six levels from Dubai down to the living room of B203, with the intelligence HUD: tags, data lines, rings, cards, the right-hand panel, the time rail. `FILM` plays the rendered flight; `LIVE 3D` swaps in the real city on the aerial levels.
2. **Live 3D map** (`src/live.js`) — Mapbox Standard Satellite at dawn, with the lens's full look (tint, glass panels, every tag and data line, tower wireframes, Layers panel open). Creek Waters 1 + 2 are the 3D world's own tower models (three.js inside Mapbox), growing with the time rail: glass, bare concrete frame, crane, site. Tap any building: height and distance. `?map=std` gives the bright Mapbox Standard city with 3D landmark models instead.
3. **3D world** (`src/twin.js`) — both towers, every floor, every home. Shots: Project, Tower, Floor, Home, View, Street. Layers: Status, Price, Sun, View, **Build** (timeline + play: frame, glass, cranes, crown).
4. **Photo mode** (3D world → **Photo**) — 9 AI renders (aerial, tower, street × Jan 2025, Nov 2026, Handover) laid exactly over the model from the same cameras. Drag sideways to wipe 3D ↔ render; floors glow on the photo under the pointer, tap selects (gold), the chosen home lights up; date buttons change photo and build state together.
5. **The film inside Photo mode** — picking a later date plays a construction **time-lapse** on the photo's own frame while the 3D model and the floor band build along; **Fly in** (aerial → lands on the tower view) and **Rise** (street) camera moves. Clips are 720p.

## The film to home 4503 (branch `film4503`, 1 Dec 2026) — current direction

Raed: "yes this direction 1080 quailty". One photographic film top to bottom, one mode, story home **4503** (CW2, level 45, west corner). Built on `film4503` (from `one-look`); live since 1 Dec 2026 (`main` = `live3d` = `film4503`).

- **Seven stops:** Dubai (f0) · Creek Harbour (120) · Creek Waters 2 (240) · The tower (372) · Level 45 (492) · Home 4503 (612) · The view (732). `LAST=732`. Frames 0–240 are the approved film; 240–732 are four new 1080p Seedance 2.5 moves (orbit round CW2, push in to level 45, through the glass, turn to the Burj view). Each move starts with a short blend from the stop it leaves (8 frames; 14 at level 45, where the light changes from the backlit hold to the front-lit facade).
- **Under every new stop is a known camera** (`tools/cam4503.js` rewrites `CAM` in `src/data.js` after frame 240 and prints the poses): stops 5–7 are the 3D model's own cameras (the stills were made from clean model frames, `cf.js` in the sandbox), so the 4503 box, room tags and city tags sit exactly on the picture. Stop 4 (the tower) is where the orbit was trimmed: an AI frame, camera fitted by eye (tower 1.6° left of centre, crown at y≈110/1080), so its tags are close, not exact. The film's lens changes with the stills (`FOVK` in `app.js`: 45.75° to 40° at level 45, 55° inside). In the new moves the tags stand down (`body.mv`) and come back at the stop.
- **One question per stop** (`L[j].q`, under the stop name in the panel, read out with the stop). **Roadmap** button in the top bar (and a link at the last stop): Now / Year 1 / Year 2 / Year 3 +.
- **One mode:** `ONE=true` in `app.js` hides the Film / Live 3D / Model switch, the Enter-3D button and the Open-in-3D badges, and keeps the live map off. The code for those is still there.
- **Home 4503 content** lives in `src/home.js` (after `app.js` in the build): metrics `h45*`, the panel for stops 4–7 (`intel45`) and their holo cards (`hero45`). Size and layout come from the 3D model (`twUnit('03')`, `twLayout('03')`); the price is demo (AED 2,750/ft² → AED 4.27M). Sun on the glass is now the west corner (SW 234°, NW 324°).
- **Known:** in the push to level 45 the background behind the tower morphs for about a quarter second (river → city) while the tower stays solid. The orbit was trimmed at its frame 132 because Seedance dissolved into its end frame after that.
- **Credits:** 492 for this pass (5 stills, 8 drafts, 4 finals at 1080p). The account also shows Cinematic Studio spending at the same time that was not this work.

## One look (branch `one-look`, 1 Dec 2026)

Raed rejected the 3D world as a second app (its own bars, a bright toy-model look, its own story home). Plan he approved: one rulebook, one look, one set of controls, one story home. Done so far on `one-look` (step 1, the Tower view):

- The 3D model is the third world under the lens: **Film · Live 3D · Model** on the top bar's world switch. It draws in the lens's stage (`#twin` inside `#stage`) under the lens's own HUD and chrome. Its own bars, tabs, chips, floor list, card and floating panels are gone.
- The rail's stops in the model: 01 Dubai · 02 Creek Harbour (both go back to the lens) · 03 Creek Waters · 04 tower · 05 floor · 06 home. Crumbs follow. Descend walks tower → floor → home → view.
- The intel panel shows the model in the lens's own hero, tiles and sections; the layers panel lists the model's six layers (Status, Price, Sun, View, Build, Photo) with their controls; Build uses the lens's own time rail. The floor list is a lens-style floor tape at the window's right edge. On a desktop the lens's holo card sits on the chosen home.
- The lens's tags, edge arrows, rings, scanner wireframes, data lines, sun, compass, radar and telemetry are projected from the 3D camera (`camTwin`, `l3Geom`).
- The world: hazy Gulf light and fog matching the film, Mapbox satellite ground (3 static images, near to far; flat colours without a token), the real building footprints from the radar data (`BI`) with window grids and curtain-wall glass, buildings between the camera and its subject step aside. No modelled lawn, palms or lamps.
- Framing: square pixels, subject centred in the lens window (phone: below the top bar). Photo mode keeps its photos' original framing (tower station 11% left, stretched as captured), so the photos still line up.
- Open: Raed's approval of the Tower view; the story home (**B203** = film already ends there, 0 credits, or **4503** = re-render the film's last levels, quote credits first); then Floor, Home, View, Street and Photo mode passes, then merge to `live3d` and `main` and publish.

## Code map

| File | Holds |
|---|---|
| `src/head.html` | Markup and all CSS (desktop, then the phone media query) |
| `src/data.js` | Camera path, map, buildings, points of interest |
| `src/intel.js` | Layers, sources, presets |
| `src/demo.js` | Demo data: CW2 progress (DLD 74% Apr, 82% Jul 2026), CW1 (demo), `towerBuild(id,t)` = the build sequence (frame leads, glass 25–85%, crane, crown at 92%) |
| `src/charts.js` | Chart kit |
| `src/live.js` | Live map: `MAPSTD/MAPSAT`, satellite buildings `bld`, `liveTowers` (simple extrusions, then the `cw-3d` three.js layer via `live3d`), `liveClick` (tower → 3D world, building → chip), `liveVisit` (fly to a landmark) |
| `src/twin.js` | 3D world: `TWT` towers, `twStations` (the camera for each shot), `twShot`, layers, Build (`twCMBuild/twCMApply`, `twBuildN`), Photo mode (`TWPH_*`, `twPhOn/Off/Shot/Date`, `twPhPick`, `twRender`), film (`TWFILM`, `twFilmTL`, `twFilmMove`, `twFilmStep`) |
| `src/app.js` | Lens engine: levels, labels, time rail (`setT`), cards, panel |
| `src/lens3d.js` | The model under the lens (`one-look`): world switch (`l3World`), camera bridge (`camTwin`, `l3Geom`), rail (`l3Rail`, `l3Go`), intel (`l3Intel`), layers (`l3Layers`), floor tape, holo, rings and wireframes (`l3Geo`), per-frame HUD (`l3Frame`) |

Scripts run in one `{ }` block in this order: data, intel, demo, charts, live, twin, app, lens3d (on `one-look`). Top-level code in an early file must not use a `const` from a later file.
Debug handles in the page: `window.__lens` (`t`, `setT`, `live`), `window.__tw` (the 3D world state: `pm` = Photo mode, `pm.film` = clip playing).

## Build, check, publish

```
python3 build.py          # writes index.html from src/
node tools/check.js       # syntax + top-level dry run + token placeholder; must print TOP LEVEL OK and token placeholder OK
git push origin live3d    # work and test here
# when good: git checkout main && git merge --ff-only live3d && git push origin main && git checkout live3d
```
Then publish on Replit: `mcp__Replit__publish_app` with the replId above, poll `get_publish_status` every ~40 s (pending → running → promoting → success, ~3–4 min), and check the live page from the sandbox (`curl https://atlas-lens.replit.app | grep ...`; the local workspace cannot reach replit.app).

## Testing (Higgsfield sandbox)

Set-up in the sandbox:
```
mkdir -p /home/user/lens/t5 /home/user/lens/rend /home/user/lens/vid
# copy tools/test/*.js into /home/user/lens/t5 (write them there from the repo)
cd /home/user/lens/t5
curl -sf https://raw.githubusercontent.com/RAADZOUBI/atlas-lens/<commit sha>/index.html -o lens.html
export NODE_PATH=/usr/local/lib/node_modules
export MBT=$(curl -s https://atlas-lens.replit.app | grep -o "pk\.eyJ[A-Za-z0-9._-]*" | head -1)   # only for the live-map tests
```
Run long tests with `background:true` and poll with `sleep` ≤ 55 s (a foreground call over ~100 s returns Bad Gateway). One Chromium at a time.

| Script | Checks |
|---|---|
| `lens.js <tag> desk|phone` | Live map levels (Dubai, Creek Harbour, CW2), building pick, optional landmark visit (`VISIT=1`), 3D world entry |
| `ttime3.js <tag> desk|phone` | Towers on the time rail (live map) |
| `tbuild.js desk|phone` | 3D world Build layer |
| `tphoto.js desk|phone` | Photo mode: hover, tap, wipe, dates, stations |
| `tfilm.js desk|phone` | Time-lapses, Fly in, Rise (needs the WebM map below) |
| `t4503.js <tag> desk|phone [lens.html]` | The 4503 film: all seven stops, a frame inside each new move, the roadmap. Fetch the build with `curl https://raw.githubusercontent.com/RAADZOUBI/atlas-lens/<commit>/index.html`; needs `/home/user/prod/asm/webmap.json` (film ids → `in_t.webm` / `out_t.webm`) |
| `rshot.js project:now,...` | Clean 1920×1080 frames (no UI) for new renders, camera pinned on the station |
| `live.js desk|phone` | The published site |
| `tone.js <tag> desk|phone [tower,project,floor,home]` | One look: the lens, then the model under the lens via the world switch and the rail (`one-look`) |

Gotchas learnt:
- Test Chromium cannot play H.264: `tfilm.js` answers the CDN MP4 requests with local WebM transcodes (with byte ranges). Make them with `ffmpeg -i clip.mp4 -an -c:v libvpx-vp9 -b:v 0 -crf 34 -deadline realtime -cpu-used 8 clip.webm`, and list them in `/home/user/lens/vid/webmap.json` (see `tools/test/webmap.example.json`).
- Screenshots take seconds under SwiftShader: pause a clip to capture its middle (`tfilm.js` does).
- The wide shot has an idle auto-orbit after 2.5 s: pin the camera before capturing frames for renders (`rshot.js` does), or the render will not line up.
- three.js keeps video textures linear: the Photo-mode shader decodes video frames itself (`s2l`); a custom shader that skips this shows washed-out clips.

## Assets (Higgsfield CDN ids)

Photos — GPT Image 2.6, high, 2k, 16:9, from clean frames of the Build layer; served as 2560×1440 JPEG (`TWPH_ID` in `twin.js`):

| Shot | Jan 2025 | Nov 2026 | Handover |
|---|---|---|---|
| project (aerial) | `38e3c38c-c24b-4c1e-b5b1-d1c733e03573` | `c8634292-a17c-411d-a6f0-ceb5159550b1` | `2cb67166-f1d9-4321-a177-2510414772da` |
| tower | `10a530cc-374f-4c83-823a-6e2fc067fe26` | `9a0b17e1-57f4-45e4-a340-53339bb3be38` | `4707e5dc-00f7-4083-8d40-73842a15ee9c` |
| street | `a1d5f588-e5de-4677-869e-7abd77a36b67` | `6e6487e8-2633-4656-84e8-ee78bc364523` | `5a7df008-c0ff-4744-8a76-1c4248ce0202` |

The clean 3D frames they came from (PNG, same CDN, for re-renders): project now `0d218584-2dab-45a4-8945-3a6abb3afb89`, 2025 `2a6a2b9b-c435-4cd7-91a9-294cb2d81088`, done `6f9b2239-a779-4e04-83fd-2b7cbb4def01`; tower now `16eb85a2-be03-4ef7-8bf3-a1b6540fa03b`, 2025 `6c1db7ae-2b68-45f7-b768-40678f9b2d76`, done `ca9cc8fb-53d1-49bb-ac15-5ba00f9d5fdc`; street now `64b450a6-800d-4290-86d2-ada4595b51b0`, 2025 `3c6bf426-c689-43f5-8787-cfc52df47370`, done `b065457d-7d67-4794-9384-1cc851f2b774`.

Clips — Seedance 2.5, omni_reference, 720p, 5 s, no audio; re-encoded H.264 + faststart (`TWFILM` in `twin.js`):

| Clip | id | Notes |
|---|---|---|
| Time-lapse, aerial | `c07e372e-434a-4e0b-8f0f-22f69efaab90` | start Jan 2025 photo, end Handover photo; Nov 2026 at 50% |
| Time-lapse, tower | `6b788caa-ccaf-466b-9518-66325bdeead5` | Nov 2026 at 62% |
| Time-lapse, street | `815f9c46-c1e7-495b-baa3-4a1edfe99c6d` | Nov 2026 at 50% |
| Fly in (aerial) | `58158aed-06d4-40f0-a4ce-fe2b6ead7311` | start Nov 2026 aerial photo; lands on the tower view |
| Rise (street) | `f35ed3ae-87bb-44a7-a319-5d3654b149be` | start Nov 2026 street photo |

The 4503 film (branch `film4503`, `SRC` in `app.js`), 1920×1080 and 960×540, H.264, GOP 12, faststart, 733 frames (30.5 s):

| File | id |
|---|---|
| in, 1080p | `5aa7e7fa-189a-47b8-93ca-27d8f56f7854` |
| in, 540p (phone) | `3a840338-9c5d-4ef6-a864-8c6b94daa8f5` |
| out (exact reverse), 1080p | `8f81d6fe-7f7c-4f94-b49d-3e6cd157254c` |
| out, 540p | `2c8c5ceb-974d-44a4-8b76-623850078f66` |

Its parts (Seedance 2.5 finals, 1080p, no audio; Higgsfield job ids): orbit `9a05c2d7-04c3-44eb-803d-8c352f153e2e` (8 s, used to frame 132), push to level 45 `89119b08-ee04-4185-b15c-60c317f7cea0`, through the glass `12ad968b-d358-40c0-a50a-b4f52c47fc85`, turn to the view `c5353526-dd63-4bd5-8e85-fcc82052f0d5`. Stills (1920×1080 PNG, media ids): film frame 240 `206e0cd0-5ef2-4a2b-bfe7-d6c8dd0d4cbd`, tower (orbit end) `042caf71-9db7-4cf1-a184-f7f1ed9ef21d`, level 45 backlit `76566762-21bf-4160-87ae-483ca6f60338`, level 45 front-lit `f66cdcea-539f-41fe-bf95-2a2f0d489bc1`, inside `8ce48658-858f-479b-842f-19d974422787`, view `5c109696-660b-4289-8fca-04e3659abf1d`; clean model frames: level 45 `caef8a30-14ef-47e2-9175-ee53990dddfd`, inside `4a6bb1b5-91c7-48b6-a1e9-412c7a64c719`, view `53efe41a-4170-455e-b0a5-5fe084e88928`. Assembly in the sandbox: `/home/user/prod/asm/assemble.py` (frames + blends) and `encode.sh in|out|test`.

How they were made (repeat this for new ones):
- **Photo:** Image 1 = the clean 3D frame (fixes camera and geometry: "keep exactly the camera, framing and every building; do not add, remove or move any"); Image 2 = the Nov 2026 aerial photo, so light and surroundings match across dates. Describe the towers' state for the date. GPT Image 2.6 kept geometry; Seedream added buildings.
- **Time-lapse:** start = the station's Jan 2025 photo, end = its Handover photo, "locked-off camera, does not move". Same viewpoint at both ends or it cuts.
- **Camera move:** one start photo only and a described move. Two far-apart viewpoints as start + end make a jump cut.
- Costs: photo 2 credits; clip 720p 35, 1080p 80; a 480p test 15 — but turning a test into a final costs 80, so render finals fresh.
- Lessons from the 4503 pass: start + end frames work when both are the same kind of view (push-in, a turn in a room, through the glass). A big orbit to an end frame dissolves near the end: give it 8 s and trim before the dissolve, then make the next stop from the trimmed frame. Light must match between start and end (a backlit start into a front-lit end dissolved): relight the end still with GPT Image (Image 1 clean frame, Image 2 the start frame for light, Image 3 the old still for the facade).
- Drafts (`draft:true`, 480p, 15) finalize with `draft_job_id` at 1080p (80; 8 s = 128) and keep the same motion.

## Known issues and open items

- Aerial time-lapse: around 3–4 s the crowns appear as dark blocks lowered onto the towers (AI quirk). Re-render: 35 credits.
- Clips are 720p: a little soft full-screen on a laptop.
- Time-lapses play forward only; going back fades.
- The AI does not keep the exact floor count, so a floor band can sit a floor or so off on the photo.
- Photos exist only for those three stations and three dates; moving the camera or the Build timeline returns to 3D.
- On satellite the landmarks (Burj Khalifa…) are plain blocks; `?map=std` has the 3D landmark models.

## X-ray (branch `xray`, 1 Dec 2026) — step 1, live since 2 Dec

Raed (with three smart-city dashboard references): "a xray featuer where map become a full data lines, waves, effects and show how the city moves". Agreed plan, code only, 0 credits: **1 the look** at Creek Harbour · 2 real layers (roads, metro, zones, projects, quality-of-life rings, flight path) · 3 movement (traffic, wind, water; people as DEMO) · 4 data columns and money flows · 5 all seven stops and phone.

- **A filter on the lens, not a world:** `X-ray` button in the top bar (key **X**). Same camera (`S.cam`), HUD, rail and panels. The photo dims (`body.xr`), a glowing twin of the same view spreads out from 4503 (`body.xr2` hides the photo when it is complete). One number drives it: `XR.P` 0 → 1 (on in 2.1 s, off in 1.3 s; reversing mid-way is seamless).
- **Code:** `src/xray.js` (after `app.js`, before `home.js` in the build). Three.js through the 3D model's loader (`twLoad`) plus EffectComposer + UnrealBloomPass; the bloom's blend keeps the canvas alpha so the photo shows outside the wave. Everything is built in **scene metres** (`w2s`), so the camera is the lens's own matrix (`xrCam`, `setViewOffset` for the cover crop) and the film's seam warp near f240 is applied to the canvas.
- **What it draws (all real geometry):** the radar's 3,311 footprints with heights (risen as the wave passes; edges, floors, taller = brighter; Creek Island buildings brighter), land with a north-up grid (100 m / 1 km), water with drifting current lines, coast and zones from `MAP` (Creek Harbour, Ras Al Khor mangroves and parks, DXB), Creek Waters 1 + 2 + podiums from the lens's own boxes (`TOWER`, `TOWER1`, `PODIUM`) in amber with a construction scan, Burj Khalifa (the 3D model's stepped hexagon), home 4503 in gold through the walls with a beam (fades within ~250 m). A pulse runs out from 4503 every 4.5 s. Key at the top of the intel panel (`xrKey`).
- **Tests:** `tools/test/txr.js <tag> desk|phone` (Creek Harbour on the real film: photo, half way, on, clean) and `vid` mode (frames of the switch at 1280×720, pinned P/clock; run in two jobs: `0 51` (the switch, ≈10 s a frame) then `51 90` (≈6 s a frame), XL sandbox). Test hooks: `__lens.xr(on)`, `__lens.xrP`, `window.__xrHold` (pins P), `window.__xrT` (pins the X-ray clock).
- **Phones:** the full-screen button is hidden where the page cannot go full screen (iPhone), and the clock drops "GST" on phones, which makes room for X-ray in the top bar.

## X-ray map (branch `xray`, 2 Dec 2026) — step 2, live since 2 Dec

Raed: "can't it be like a living grid with layers of data, an interactive map with scores, data and zones" → "Lets go".

- **Free camera in X-ray** (`src/xmap.js`, after `xray.js` in the build): drag to move (grabs the ground), wheel or pinch to zoom (towards the pointer), right-drag / Ctrl-drag / two fingers to turn and tilt. The orbit (`XF`) is turned into a lens camera, so `render()` uses it (`XF.C`) and every tag, the compass, telemetry and radar follow; the film's seam warp is off while free. In X-ray the wheel on the stage never changes stops. A stop, Descend, Esc, **Back to the stop** or X-ray off first fly back onto the film's camera (`xfBack`, quaternion slerp), then go on. A hint shows once when X-ray completes.
- **Tap anything** (`xmPick`): 4503, metro stations, places, buildings (three.js raycast on the instanced city; Creek Waters 1/2 by index `XR.cw2`/`XR.cw1`), Burj Khalifa, roads, grid cells, else the spot. The card sits at the top of the intel panel (`xmSelHTML`), the object lights up in gold. On phones the panel is below the map, so a chip on the map (`#xchip`, `xmChip`) names what was tapped with one line of numbers; tapping it scrolls to the card.
- **Layers** (Layers panel, group X-ray, shown only in X-ray; presets do not touch them): Buildings · Roads & traffic · Metro · Data grid · Daily life · Communities · Wind (live).
- **Data** (`tools/osm_xray.py` + `tools/osm_queries.txt`, run in the sandbox; Overpass mirror maps.mail.ru): `xmap.json`, 490 KB, on the CDN: media `289023e7-2c1b-47c4-8be2-18a1f843283a` (CORS open). 9,678 roads (streets only within 4.5 km of 4503), Red/Green metro + Blue Line works, 37 stations (three Blue Line stations have only Arabic names in OSM: Emaar Properties, Dubai Festival City, Souq Al Sayarat), 1,726 places, 488 land-use areas, 60 communities.
- **Grid**: hexagons of 220 m over land within 6.5 km of 4503 (980 cells). Real: buildings, floor-area ratio, tallest. Calculated: walk minutes (metro, park, shop, mosque) and drive minutes (school, clinic) to the nearest OSM place, and Quality of life 0–10 (buyer lens changes the weights). DEMO: Asset, Pulse, Alpha (formulas in `xmGrid`). Metric buttons in the X-ray section: Life · Density · Asset · Pulse · Alpha (blend 0.6 s).
- **Traffic is DEMO**: light streaks along every road (white towards you, red away), density by road type and Dubai hour (peaks 08:00, 18:20). Live traffic needs the Mapbox Traffic tiles (token on the live site only).
- **Tests**: `tools/test/txm.js <tag> desk|phone` (sandbox: real film + real map data: map, tap, free camera, grid on Pulse) and `tools/test/txs.js <tag> desk|phone` (the showcase shots: stop, overview, closer with a tap). In the sandbox run them with `NODE_PATH=/usr/local/lib/node_modules`. Hooks: `__lens.xm` (state), `__lens.xmdbg` (scene objects), `__lens.xfSet`, `__lens.xmPick`, `__lens.xmMetric`.
- The 24-hour slider and sun and shade came in step 3; population, flight-path noise and live traffic in step 4 (below). Old vs new was left out (Raed's call, 2 Dec).

## X-ray sun and shade (branch `xray`, 2 Dec 2026) — step 3, live since 2 Dec

Raed approved step 3 ("Go"): the 24-hour slider and sun and shade. Step 4 (old vs new, population, flight-path noise, live traffic) is next.

- **Day bar** (`app.js`, after the time rail): in X-ray the bottom time row (years) gives its place to a day row (CSS: `body.xr #depth .trow:not(.xdrow)` hidden, `.xdrow` shown). Drag or arrow keys (15 min, Page keys 1 h), ▶ plays an hour a second round the clock while X-ray is on, Now goes back to the clock; within 5 minutes of the clock it snaps to now. It sets the lens's one time of day `S.sunMin` (null = now), so the Sun section's slider, the sun marker, the compass and the radar follow it, and `sunRefresh()` updates the bar (`xdUI`). Traffic (DEMO) takes its hour from it.
- **Sun and shade** (`src/xsun.js`, after `xmap.js` in the build; layer X-ray › Sun & shade, `xsun`): NOAA sun (`sunSel`) → uniforms shared by every X-ray shader: `uSun` (direction, scene), `uDay` (−6° to 6°), `uLit` (dark: lights on from 7° down), `uWin` (dark × share of windows lit by hour, `XOCC`), `uWarm` (low sun), `uSunA` (layer, eased), `uShK` (shadows: layer × sun 0.3° to 4°). Sky lighter by day, warm glow towards a low sun, the sun's disc, stars at night; water lighter by day with the sun's glint; land lifted by day; facades towards the sun brighter; after sunset windows (4.2 m bays, the building's floor height) and streets light up; Burj floors at night. With Sun & shade on, the lens's sun path, sun marker and RISE/SET compass marks show in X-ray whatever the Sun layers say (`xsOn()`).
- **Shadows**: `xsBuild` makes an R8 target (4096² desktop, 2048² phone) covering every building round the home (half size R + 1.5 km, max 10 km; about 4.9 m a texel); `xsRender` draws every building box (sharing the city's instance matrices) and Burj Khalifa pressed onto the ground along the sun (vertex shader), only when the sun moves (key: az and alt to 0.1°). `xrSh(p)` (fragment header `XRF`) reads it in land, water, zones, land use and grid tiles; the land draws a faint line on the shadow's edge.
- **Sun hours on tap** (`xsRows`, added to the card by `xmSelHTML`): spot, place, grid cell (centre and six points 110 m out, points inside buildings left out): minutes of direct sun today at 1.5 m, the sun every 10 minutes (`day().path`, altitude ≥ 0.5°) against every building box and Burj Khalifa's steps (`xsBlk`, ray against oriented boxes), cached on the selection for the day; and in the sun or in shade at the bar's time. 4503: sun on the glass (its two facades, `glassLit`) at level 45, other towers counted (its own tower left out). Buildings: shadow length and direction at the bar's time. Phone chip: `Sun 8.0 h`.
- **Fixed**: the traffic streaks used `pow(m/Lc,1.6)` with `m=mod(...)` a hair below zero: NaN pixels that the bloom spread into black blocks at random moments (since step 2). Every `pow(x,2.)` in the X-ray shaders is now `x*x`. Keep bases of `pow` ≥ 0.
- **Tests**: `tools/test/txd.js <tag> desk|phone` (sandbox, real film and map data: 16:00 shadows, looking west at 16:50, night at 19:30, a tapped cell). Hooks: `__lens.sun(min)`, `__lens.xs` (state), `__lens.xsNaN()` (renders the X-ray scene to a float target and counts NaN pixels), `__lens.xsMask(x,y,w,h)` (reads the shadow mask), `window.__xsPin={uName:value}` (pins a sun uniform).

## X-ray step 4 (branch `xray`, 2 Dec 2026) — live since 2 Dec

Raed: "Go" on step 4 (old vs new, population, flight-path noise, live traffic).

- **People** (`xmPop`, data `xpop.json` on the CDN, media `660bee5e-820e-4492-8f20-81988d6cc80d`, made by `tools/xr_data.py` in the sandbox): WorldPop Global2 R2025A 2026, UAE, constrained, 100 m, people per cell (modelled), re-gridded on the lens's metres (180 × 180, 18 km square, each WorldPop pixel whole into the cell under its centre) and summed into the grid's hexagons. Grid metric **People** (coral; value √(people / 3,150) so the column height is linear in people); cell card: people and people a km². Checks: 457,649 within 6.5 km of 4503, 3,581 within 1 km; WorldPop spreads people over built ground, not by height, so tower districts are undercounted (said on the card). GHSL GHS-POP 2025 was worse here (512 within 1 km).
- **Flights and noise** (`src/xair.js`, layer X-ray › Flights & noise, `xair`): DXB runways from `MAP.runways` (ends = midpoints of the short sides); the direction in use from the live wind (`xaDir`: into the wind, 30 if the wind has a north-west component, else 12); arrivals on a 3° glide path from 19 km, departures climbing at 5° from 60% down the runway, 15 km straight (real departures turn). Planes: DEMO timing, an arrival and a departure every 150 s per runway, white light with a red strobe and a trail. Noise: an ESTIMATE of the yearly Lden on the ground from slant distance to all 8 paths (both directions, 60% runway 30), 1,100 movements a day, weight 3 for evening and night, SEL at 300 m 92 dB (arrival) / 97 dB (departure), −20 log10(r/300) and 2 dB a km; bands from 55 dB every 5 dB (`xaNoise` in JS for the cards, the same sum in the ground shader). Creek Harbour reads about 43–46 dB: quiet.
- **Live traffic** (`src/xtraf.js`): with a Mapbox token (the live site's injected one, or `?mbt=` in tests) the X-ray reads Mapbox Traffic v1 (`https://api.mapbox.com/v4/mapbox.mapbox-traffic-v1/13/x/y.vector.pbf`) round the home every 5 minutes, decodes the tiles itself (`mvtLayers`, `mvtLines`), offsets each direction 3.5 m to its right and draws ribbons by congestion (green, amber, red, deep red) with streaks as slow and dense as the congestion; the OpenStreetMap roads dim and their DEMO streaks stop. The road card's traffic row reads the nearest live segment. Without a token or if the tiles fail: DEMO as before. Tested with synthetic tiles only (`mvtgen.js` in the local test kit); the real feed shows only on the live site. © Mapbox in the key.
- **Old vs new**: the data is in hand (`xage.json` from DLR WSF evolution 1985–2015 + WSF 2019, see `tools/xr_data.py`), but the satellite record dates the first building on the ground: rebuilt districts read old (Downtown about 1990, Business Bay about 1994; per-community medians checked against what we know). Raed chose to leave it out (2 Dec). Not built; `xage.json` stays unused.
- **Fixed on the way**: none new; `__lens.xmdbg` returns `{o:{group:…}, …}` (use `.o.xair`).
- **Tests**: `tools/test/txa.js <tag> desk|phone` (sandbox, real film and data: DXB oblique and from high up, grid on People, a tapped cell). Hooks: `__lens.xt` (traffic state).

## Bones (branch `bones`, merged to `main` 2 Dec 2026) — rebuilt after Raed's review; on the live site only with `?bones`

Raed's four moods for the 3D view: X-ray (data), **Bones** (the skeleton: a white, clean, detailed model with an architect's annotations), the rough real city, the beauty of the projects. Creek Island is the test land ("the zero island"). All code, no credits.

Raed's review of the first Bones (2 Dec, 19:44): no night scene or lights, the white clean model, more detail, and the layers we agreed ("heights and distances drawn like an architect's drawing, planned towers as see-through outlines, numbers on the buildings"). He said go to: always white, detail, layers, screenshots; Bones hidden on the live site until he approves (`BN_GATE`: opens only with `?bones` in the address; `html.nobn` hides the button). When approved: remove the gate, merge, publish.

- **Where**: `src/bones.js` (own WebGL canvas `#bn` over the X-ray canvas, same film camera, rail, free camera and day bar), button **Bones** (key B) next to X-ray; X-ray ↔ Bones is a 1.1 s crossfade (`BN.M`).
- **Look**: white at any hour (the day bar's sun while it is 8° or more up, a studio sun from 228° / 36° before and after; no window lights); towers of 24 m and up show a white slab at each floor and pale glass between (shader `fac`, by building height `vH`); thin ink outlines on every edge (`bnEdges`, `bnCityEdges`); ambient occlusion on desktop (three's GTAOPass through an EffectComposer, `BN.comp`; phones draw straight); neutral tone mapping; Creek Waters 1 + 2 with floor slabs, glass balconies and a glass core set back.
- **Data**: `bones.json` v3 (CDN media `3a668d9e-1a3f-460f-9fbb-4b240a2cff5b`, made by `tools/bones/` — `bones_data.py` then `proj.py`): the island (425 buildings: 42 mapped heights, 169 ESTIMATE, 208 radar boxes), ground layers, trees, and 19 projects from Raed's register (plots from OpenStreetMap, status, floors and tower counts where CTBUH, Emaar, OpenStreetMap or the register give them; `bp` links buildings to projects). Not placed yet: Creek Palace, Palace Residences North, The Cove II, the Address and Palace hotels.
- **Layers** (group Bones; key at the top of the right panel): Heights (roof tags; ≈ = radar), Projects (plots on the ground + names, towers, floors), Status (under construction in cyan: Creek Waters 1 + 2 with DLD and Emaar progress from Progress.csv; planned dashed: the Creek Tower site), Height filter (off / by height / above your floor; `uHF`, `atlas.bhf` in localStorage), Distances (dashed site-plan lines from 4503 to Burj Khalifa, DIFC, Dubai Frame, DXB, the metro, Festival City, Ras Al Khor), Your floor, Your view (off by default), Rings (off), Trees, Rest of Dubai. Label counts follow LOW / MID / HIGH. The film's tags are off in Bones. Bones' sub-layer defaults reset once (`bnv:2` in the saved state).
- **X-ray's layers in Bones** (Raed, 21:04: "we need these all to show on the bones mood"; on `main` and live behind `?bones` 2 Dec 2026, Raed's go at 21:22): one layer list for both moods. Roads and traffic, metro, data grid, daily life, communities, flights and noise and wind are X-ray's own objects drawn over Bones by X-ray's renderer in an ink finish (`xrInk`: only the layer groups draw, the city writes depth only and first so layers hide behind buildings, no bloom or fog; the last pass `XR.inkPass` keeps each layer's hue, darker, with opacity from brightness); `body.xov` puts `#xr` above `#bn`. Buildings and Sun & shade act on Bones itself (the white buildings; the shadows). A tap on the ground with these layers on goes to X-ray's pick, and its card shows under Bones' key. The circle's edge is gone (no rim line or label, the island's water and ground at the city's level and colour).
- **Tap**: a building names its project (status, height and its source, floors and source, towers, your floor, your view, distance from 4503).
- **Tests**: `tools/test/tbn.js <tag> desk|phone` (sandbox; opens `?bones=1`): the stop, the island, Creek Waters in the afternoon, a tapped tower, the height filter (by height, above your floor), night (stays white), half way X-ray to Bones. The test clock is pinned, so the crossfade is pinned too (`__bnHold`). Hooks: `__lens.bones(on)`, `__lens.bnMood(b)`, `__lens.bn` (state), `__lens.bnPick(x,y)`, `__lens.bnSel(o)`, `__lens.bnHF(v)`.

## The lens system plan and the metro, rebuilt (branch `metro`, 3 Dec 2026) — only with `?bones`
- **The plan** (Raed: "restructure and build the lens system, functional and design"): on a Whiteboard, https://claude.ai/artifact/FXgbigWVzjmmW7h8pJ42X8 —
  four controls (Place, Question, Time, Mood), six lenses instead of 39 switches (Value, Access, Living, Light & air, Growth, Home), highlights in
  three levels (focus, context, ground), one visual language (solid exists, dashed planned, dotted estimated; one icon family; three kinds of label),
  controls to add (smart search, filter chips, compare, presenter mode, saved views), more data (DLD prices, handover pipeline, Blue Line, walking times,
  every floor). Raed asked first for the metro and the layers' look; nothing of the rest is built yet.
- **The metro** (`src/xmetro.js`, data `tools/metro`): tracks at their true height from OpenStreetMap (bridge = viaduct, rail 13 m up; tunnel = 15 m down;
  ramps about 1 in 20; yards at ground), a pillar every 30 m (one row for two tracks), stations sized by their platforms with a shell roof (concourse
  6 m under the rail to 9 m over it), entrances, underground stations as boxes under the ground, the Blue Line (OSM: construction) dashed as planned
  with its pillars, the Emaar Properties station at Creek Harbour as a 74 m x 38 m see-through outline (RTA, Railway Gazette; the line opens 9 Sep 2029),
  trains on a DEMO timetable (5:00 to midnight by the day bar, 54 km/h, one every 2.6 km a track, five cars, right-hand running), walk areas of
  5 and 10 minutes along OSM's paths and streets (stations within 2.6 km of 4503; round Blue Line stations on building sites a dotted estimate:
  a circle of the walk over 1.3), labels like a transit map (`#mtl`: the lines' dots, name, walk from 4503; tap one for the card), and a station
  card (lines, the walk along the streets or "no walking route on the map", platform level and length, metro hours from RTA, walk areas, DEMO trains).
- **Two finishes, one structure**: X-ray draws it in light (its group `xmetro`); Bones draws it in white with ink edges and the line's colour as a band
  along the deck (`MT.b` in Bones' scene; `xrInk` leaves X-ray's metro out so it is not drawn twice). Washes and lines are kept out of Bones' AO.
- **Gate**: `mtOn()` is `BN_GATE` (`?bones`). Without it the public X-ray keeps today's metro (`xmMetro`), so nothing changes for everyone else.
- Walk from 4503: along the mapped streets (Creek 1.1 km in a straight line has no walking route: it is across the Creek); straight line in the card
  when there is none. Creek is the Blue Line's interchange (RTA), added by hand (`EXTRA`) because OSM's Blue track stops short of it.
- Looks: X-ray bodies are dark and glow in the line's colour, edges lit, dashed where planned or under the ground; Bones: white deck with the
  line's colour as a band, white pillars, shells and kiosks with ink edges, trains in the line's colour; planned outlines in a darker blue (`MTP`)
  so they read on water. In Bones the Distances layer leaves its Creek metro label to the metro's own labels.
- A station's card (and any X-ray card) now sits at the top of Bones' panel, above Bones' key (`xrKey(true)` skips it lower down).
- Roads in X-ray glow as wide ribbons and can outshine the metro; the shots for Raed were taken with Roads, Data grid, Daily life,
  Communities, Flights and Wind off.
- Tests: `tmt.js` / `tmt2.js` in the sandbox (as `tbn.js`, plus `__lens.mt()`, `mtSel(name)`, `mtSt(name)`, `mtCars()`, `mtDbg()`).

## The layers' new look (branch `layers`, 3 Dec 2026) — step 1 of the lens system plan; only with `?bones`
- Raed: "keep the current one saved and apply a new branch for this". The live site as it was is saved as branch `saved-2026-12-03`
  (= `main` at e33ab87; a tag push was cut off by the proxy, so it is a branch). This work is on `layers`; nothing is on `main` yet.
- `LK2` (app.js, the `?bones` test, so it exists before bones.js runs: the layer list is built at start) switches the new look:
  roads at real carriageway widths (`XRW2`) in a quieter grey-blue with dimmer traffic (`uQ`); daily life as one family of icons drawn
  into an atlas at run time (`xmAtlas`: book, cross, tree, bag, crescent, dumbbell), three sizes: named and within 1.5 km of 4503,
  named, unnamed (`xmIcons`); the data grid's colour scale with its numbers in the key (`xmScale`); communities and land use as
  hatching and outlines only (no flat fill); the noise estimate's contours dotted and its bands lighter; wind subtler; each layer's
  own mark in the layer list (`SW`), so the list is also the key.
- Without `?bones` everything is as it was.

## The new screen (branch `layers`, 3 Dec 2026) — step 2 of the lens system plan; live behind `?bones` since 3 Dec
- Raed: "yes" to putting it on the live site behind `?bones` (main = layers at c5ec71d, published on Replit). Without `?bones` the
  public lens is unchanged (checked live: no `lk2`, no new parts, classic panels, no page errors). Check with `tv2live.js` in the sandbox.
- Raed approved the command-centre design (Design canvas https://claude.ai/artifact/8EEigUpkGmAM7CVTJYfwDe: desktop, phone, kit) and said
  "yes" to building it, starting with the Value lens. `src/shell.js` (last in the build) builds it when `LK2`; every hook (`v2Render`,
  `v2Path`, `v2Tv`, `v2Mood`) is a function declaration that first checks `body.lk2`, so the earlier files can call it at any time.
- Layout (desktop): title plate (place, layer, date, live weather) between the place selector (crumbs + `#v2pl` menu of every stop and
  Descend) and the clock; search (`.srch` moved out of the layer manager), six lens tabs (Value built, the rest disabled "next"), four
  number tiles (`#v2kp`); left column Area prices, Resale Q3 2026, Atlas scores (DEMO; a ring sets the X-ray grid via `data-xm`); right
  column what was tapped (X-ray or Bones card), Home 4503 (progress ring follows the time rail), Around you 1.5 km, Metro; footer = `#depth`
  as a grid: day bar, mood (Real / X-ray / Bones, clicks `#xrB`/`#bnB`; the world switch beside it in Real), time rail.
- Nothing is lost: "Layers" and "All data" open the layer manager and the classic intel panel as drawers; every number keeps `data-m`.
  Hidden in the new screen: compass tape, telemetry, radar, holo card, Demo badge (DEMO sits on the cards). The 3D model world (`body.twin`)
  switches the new screen off and back (a MutationObserver), because it has its own panels.
- `measure()` takes the lens window between the two columns when `lk2`. Around you and the metro count from the X-ray's data once loaded
  (`XM.po`, `MT.sts`), else the same counts kept in `V2AR0` / `V2MT0`. `__lens.v2()` returns them for tests.
- Phone: header = place + mood, lens chips over the map (46svh), then the sheet: plate, tiles 2×2, cards, day bar, time rail, drawers.
- Test: `tv2.js <tag> desk|phone [lens.html]` in the sandbox (shots real, menu, lv0, lv2, lv4, xray, data, bones; `FULL=1` for a
  full-length phone shot).
- Value lens finished (Raed's "yes", 3 Dec; live behind `?bones` after his "oky": main = layers at 59108ac, checked live): **callouts** (`v2Callouts`, called in `render()` before `updMarks`): three numbered points
  per stop from `v2CoList(j)` (Dubai: Creek Harbour price, Downtown price, Blue Line; Creek Harbour and Creek Waters 2: your floor (gold),
  Blue Line at Dubai Festival City station, Creek Harbour price; none from level 45 down). The number sits on the point, the box takes
  the first free side; `V2.box` keeps the film tags, metro labels and Bones labels clear (`v2Boxes()`), `V2.skip` hides the tags they
  repeat (`m_dch`, `st:Dubai Festival City`, `bn:floor`; `v2Skip()`). Other tags: at most 4 (3 on a phone), 2 edge arrows, smaller and
  dimmer. Phone: numbers on the map, the list (`#v2st`) in the sheet. **Cards follow the place** (`v2G(j)`): city = Dubai market, area
  prices, scores; district = area prices, resale, scores; project = pricing, the project, scores; home (level 3 down) = price of 4503
  (DEMO), area prices, scores; tiles likewise. The right column stays (home, around you, metro).
- Every stop from the tower down has its own cards again (Raed, 3 Dec: "why the data cards are not changed in each layer when we zoom
  in"): tower = the tower, construction, price of 4503 | where 4503 is, sun on the tower; level 45 = the floor's 8 homes (`TWU`), price |
  sun and light; home 4503 = layout room by room (`H45R`) | light today, the AI-render label; the view = what is in it (places, `data-p`) |
  sun and sunset, the roadmap. Tiles per stop as the classic panel's (`intel45`). `sunRefresh()` re-renders, so the sun cards follow the day bar.
- **Atlas scores, calculated** (Raed, 3 Dec: "more data, scoring system, micro scoring"; items 1 and 2 of the plan; on `layers`, not live).
  `v2Atlas()` builds the four scores from micro-scores 0–10, each tagged calc / pub / demo (`v2tg`): Asset = sunlight .1 + summer heat .1
  (`v2SunStd()`, below) + view .3 (landmarks within 60° of the glass, `V2VW` weights) + corner .1 + delivery .2 (`cw2Prog`) + income .2
  (5.56% yield, 4–8%); Life = the X-ray's places from 4503 (metro on foot
  along the streets, only stations open at the rail date; school and clinic by car; park, shop, mosque on foot; curves `v2fw`/`v2fd`,
  buyer weights from "For"); Pulse = price trend .4 + sales .3 (published) + new supply .3 (`supRatio`, demo); Alpha = value for money
  .5 (home score less 1 per 5% over the area median; demo price) + Blue Line ahead .5 (the walk to Festival City until 9 Sep 2029, then 0).
  Atlas = Asset 35 + Pulse 25 + Alpha 20 + Life 20 (`V2AW`). On 3 Dec 2026: 5.8 (Asset 7.2, Life 7.3, Pulse 2.9, Alpha 5.6); Life → 9.2
  after the Blue Line opens. The card (`v2Scores(j)`) is at every stop; rings (`data-v2sc`, `V2.scU`) pick whose parts are listed; parts
  open `MET.v2sc_*`. Level 45: `v2Units()` scores the 8 homes (light 2 : view 3 : corner 1; facades `V2FAC`), rows open `MET.v2u01`…;
  tile "Home score · rank of 8". `v2Tv()` re-renders when the Blue Line opens, the tower grows or the year turns. `__lens.v2().sc/.units`.
- Sun counts both ways (Raed, 3 Dec: "the sun could be positive and negative based on the standard needs of sun for each apartment"):
  enough sun = hours of direct sun on the glass on 21 March against BRE 209 / EN 17037 (1.5 h minimum = 5, 3 h medium = 7.5, 4 h high = 10,
  `v2Need`); summer heat = clear-sky direct sun on the glass noon to sunset, 15 May–15 Sep (`v2Dni` Meinel with Kasten–Young air mass,
  `v2Irr` on vertical glass; a corner home averages its sides), against glass facing due west (≈2.8 kWh/m² a day) → 10 none, 0 west.
  Home sun = the mean of the two. Every home on level 45 meets the high level (4.8–11.9 h); summer heat ranks them: SW 2.3, NW 1.6,
  SE 0.1, NE 0 kWh/m². Home scores: 4503 8.2 (best view), 4508 8.0 (cooler, south corner), 4504 6.9, 4501/02 6.3, 4507 5.6, 4505/06 4.6.
  Live behind `?bones` since 3 Dec (main 9cccfb3, with the per-stop cards).
- **Money for 4503 and the verdict for each buyer** (Raed, 3 Dec: "ok" to items 3 and 4; on `layers`, not live). Home stop: layout,
  verdict, scores | money, rent and yield, light today, the AI-render label. `v2Money()`: the 10/80/10 plan in AED, DLD (Oqood) 4%, a
  ready-home mortgage (80% expat first home ≤ AED 5M, 3.99% 3-year fixed with salary transfer (FAB, CBD), 25 years; off-plan 50%),
  3-bed rent = mean of 4 Creek Crescent contracts Apr–Jun 2026 (`V2R3`, AED 241k), service charge = mean of 3 Emaar towers (`V2SVC`,
  AED 19.8/ft²), gross and net yield, own vs rent a month. Price card: Creek Waters 2 3-bed sales (`V2CW3`, AED 2,034–2,437/ft², median
  2,101) against the demo asking 2,750. Rows open `MET.v2m_*` with every input and source. `v2Verdicts()`: the four `BUY` lenses scored
  from the score parts and the money (bands `vBand`, colours `VCOL`); reasons = the parts that lift or pull most (weight × distance).
  On 3 Dec at the demo price: investor Avoid 4.2, yield Thin income 4.6, end-user Strong fit 8.0, flipper Hold to handover 2.8.
  Raed, 3 Dec: "the data is demo! no need to be true, but the cards and what data we need to add is the important" — keep the demo
  price; spend the effort on the cards and on the list of data each card needs, not on checking demo numbers.
  Money and verdicts live behind `?bones` since 3 Dec (main b7c091a).
- **Timing and the buyer match** (Raed, 3 Dec: "yes please" to Timing and Buyer match first; on `layers`, not live).
  `v2Time()`: Buy / Hold / Wait from Creek Harbour's price series (`chAt`, published to Q3 2026, demo forecast after): prices now
  against the two-year high, the next 12 months, supply ahead (`supRatio`), sales pace (`liqAt`), the Blue Line ahead (best 12–36
  months before 9 Sep 2029); phase from the 12-month change and its turn; window = 3 months before to 6 after the month the next
  12 months turn up ≥1%; weights follow the buyer's horizon. Card `v2Timing()` on the district and home stops; `MET.v2tim`.
  Buyer match (Holmes' cold read, Afile): the For menu (`#v2aum`, now a dialog) asks five questions (`V2Q`: what for, who lives there,
  getting around, how long, what matters most), saved in localStorage `atlasLens.afile` (`V2.af`). "What for" applies the preset
  (`applyPreset`), so S.buyer and the layers follow; `v2LifeW()` re-weights Life from the answers (so the Atlas score changes per
  buyer); `v2Match()` scores five dimensions → match %, strongest, biggest gap, and Present / Present and explain the gap / Show
  alternatives (75 / 55). Home stop: match, verdict, timing, scores | layout, money, rent and yield, light, the AI-render label.
  Phone: the questions open as a bottom sheet. Test: `tools/test/tmatch.js <tag> desk|phone` (no page errors on both).
  Live behind `?bones` since 3 Dec (main c9a3db8).
- **The graphic layer for the filters: mockup first** (Raed, 3 Dec: "yes"). Design canvas "Atlas Lens: the new screen design"
  (https://claude.ai/artifact/8EEigUpkGmAM7CVTJYfwDe), new page "Filters on the map": `Filters-Family` (Living lens, for a young
  family: schools, parks and the clinic lit on stems, walk rings 5/10/15 min in green, a 10-minute drive ring in cyan, routes with
  minutes, shops/mosques/metro at 30%, three numbered points in their layer's colour, the "On the map" panel of switches with the
  buyer's answers on top), `Filters-Investor` (Growth lens: districts filled by price in five steps, change since spring by the name,
  hatched "no homes", the Blue Line dashed with hollow stations and an 800 m ring, towers tagged by handover year 2026–29),
  `Filters-Phone` (the family state; numbers on the map, the list and the layer chips in the sheet), `Filters-Kit` (places, reach,
  value, time, focus and context, the filter row). Over the X-ray still; positions and figures illustrative. Not built in the app yet.
  Raed, 3 Dec: the filters show in Bones too, not only X-ray → one map layer in all three moods, strength by mood. Row "The same
  filters in Real and Bones": `Filters-Real-Family` (lighter over the film: thin rings with a dark under-line, pins and three
  points, no fill), `Filters-Bones-Family` (darker greens and cyan on the light model, dark stems), `Filters-Bones-Investor`
  (towers tinted by handover year, light price tint, Blue Line dashed). Backgrounds: clean frames from the app (UI hidden; Bones at
  the X-ray free camera), assets /_blob/2ccd62a158f885241d21859af29300e0 (Real) and /_blob/d6c3d86d9ec983b1d2c492aa7d1e6668 (Bones).
- **The filters, built** (Raed, 3 Dec: "oky approved 4 stpes"; live behind `?bones` since 3 Dec, Raed's "go": main 9c0c06a). `src/filters.js` (last in the build), one SVG
  group `#gflt` in `#geo`, drawn by `flDraw(C,j)` from `render()` with the tags' camera. Where: the district stop in every mood, the
  X-ray/Bones free camera at any stop, and for an investor the city stop too (`flStop`); not while flying. Hooks in earlier files are
  guarded by `var FLREADY` (`render`, `updGeo` walk rings, `xmFrame` hides X-ray's Daily life, `xmUI` → `flSync`, `v2CoList`, `v2Render`).
  1. **Family layer**: `flPlan0()` from the answers (`V2.af`, else `S.buyer`): kinds lit on stems (enduser: school, clinic, park; yield:
     park, shop, sport; who/care add), the rest faint; walk rings 5/10/15 min (`FLW`), 10-min drive ring (`FLD`), labelled at the front,
     left out when edge-on; routes to the first point on foot and by car; three points (`flFocusList`) replace the stop's callouts.
  2. **"On the map"** (`flPanel`, top of the left column): answers as chips (tap → the five questions), one switch per layer, the story.
     Switches (`flToggle`) are kept per set of answers in localStorage `atlasLens.onmap`; back to the plan drops the change.
  3. **Investor layers** (use investor/flipper; Blue Line also for yield and metro): districts from OpenStreetMap (`XM.cm`, or the
     X-ray file read alone) filled by price in five steps (`FLPS`/`FLPB`), clipped to the frame in camera space (`flClip`); chips with
     price and change since spring (`FLPX`: market data for Creek Harbour = the island, Downtown, Business Bay, Al Jaddaf; the rest DEMO,
     the airport hatched "no homes"; no chip where the lens tags the district); the Blue Line from the metro file (`flBl`), dashed with
     hollow stations until `BLUE`, 800 m round the nearest station; building sites = OpenStreetMap construction land within 4 km,
     handover years DEMO (`FLSY`), tags on stems, plots outlined in the year's colour; in Bones the buildings on a site take its
     colour too (`flBnSites` → bones.js uniforms `uSiteK/uSiteN/uSite[12]/uSiteC[12]`, circles of the site's area, in the `hf`
     materials); points: Creek Harbour's price, Festival City station, the supply wave (`flWave`). District chips use `FLNM` names.
  4. **Phone** (`flPhone` into `#v2st.fl`, right under the place's name): who it is for in one line, the layers as 40 px chips, the
     points as a list with minutes; the desktop card is hidden on phones; numbers only on the map, only the outer ring labelled,
     no minutes on routes or pins (the list carries them), at most three district chips.
  Test: `tools/test/tflt.js` in the sandbox (`ANS=use:investor,hz:l`, `ONLY=rd,rc,rp,sw,xr,bn`, `XD=` X-ray distance); `__lens.fl()`.
- **Map layers, designed (mockup first)** (Raed, 3 Dec: "Yes and i need to advanced and detailed and unique"). Design canvas, new page
  "Map layers · the kit" (launch page): two full screens (family at the district over the Real frame, investor at the city over a new
  clean city frame, asset /_blob/722867fcb07936be4b2e13eea4538ce0), the phone, and boards 01–10: the grammar (anchor, mast, head, dial,
  badge, ticket; head shape per family: circle places, hexagon transport, diamond value, gauge yield, square supply, gold diamond home;
  six states), the rules (what each stop shows, collision priority, groups, motion), places (7 kinds incl. hospital vs clinic, data to
  add), reach (bezel rings with minute ticks, measured routes, end badges), value (halftone dots against Creek Harbour), yield (gauges
  with a gold Creek Harbour tick), supply (year tags, ripples, Bones tint, the wave on the time rail with 4503's window), transport
  (before/after opening, station states), tap cards (8), three moods. Generator: /home/claude/design-canvas/gen/kit_*.py (not in the
  repo).
- **Map layers, building on `layers`** (Raed, 3 Dec: "Oky let build this"), in five steps, screenshots after each, nothing live until
  Raed says: 1 grammar, places and reach; 2 shared collision and same-kind groups; 3 price dots and yield gauges (Al Jaddaf change
  marked DEMO); 4 supply wave and transport; 5 tap cards.
  - **Step 1 (built, 781dfef):** filters.js `flPin`/`flPinSet` — anchor ellipse on the ground (flattened by the camera: a 12 m
    circle round home, projected, `fl`), mast, round head (plate, X-ray glow, Bones inner ring in the kind's darker colour `FLKB`),
    the kit's line glyphs `FLG` (health places named "hospital" get the H square), the minutes dial round the head (a full turn
    is 15 min, ticks at 5/10/15); states `on` (R12 H36), `fx` story point (R15 H50, ground pulses), `off` faint (R6.2, no dial);
    smaller on a phone (`FLSTP`). Heads drawn far-to-near, story points on top. Schools and clinics count by car only when the buyer
    drives. Rings: `flTicks` (a tick each minute, long each five, in screen pixels), pill labels kept inside the window
    (`flCircle(C,H,r,hw)`). Routes: `flRoute` — walk dotted with chain ticks every 26 px, drive dashed with chevrons every 64 px,
    a badge (walker/car, minutes) at the first of seven points along the line clear of the heads and story boxes. Home 4503: three
    gold rings on the ground + crosshair ticks (`flHomeMark`). Story points of places: number on the head's shoulder
    (`dy/dx/hb` in flFocusList, shell.js moves it and keeps boxes off the head), a 15-cell minutes bar in the box (`.v2mb`).
    Panel icons: the same head with the nearest one's dial (`FL.nm`). CSS per mood in head.html (#gflt block).
  - **Step 2 (built, 1242a9a):** one list of taken boxes for every label on the map. app.js `updMarks` ends with
    `V2.taken=placed` (the story's boxes, the lens's own tags, their reticles and edge tags; reset each frame in v2Callouts), and
    `flDraw` places on top of a copy of it in the kit's priority order: the story's heads (kept first), value chips, the Blue
    Line, supply tags, reach (ring labels at the first free spot along the ring, bottom first, `flCircle(...).cand`; route
    badges at the first free of seven points), lit places kind by kind in the buyer's order (nearest first), faint places last.
    Same kind within 48 px on screen = one group head (`grp`: two plates behind, a count pill, no dial) at the nearest one;
    lit places of a story point's kind within 48 px of it step out. A head with no room comes down its mast (R+6), then steps
    out (`.so`: anchor only). Drawn far to near, the story's on top. `__lens.fl()` adds ps (marks by state), grp, taken, badges.
    Heads come before the ring labels and route badges (those can move along their lines). Story boxes now sit beside their
    number (the head's square `hb` is tight to its dial, R+6; a hidden number still keeps its head clear). X-ray metro labels
    (xmetro.js `mtLabels`) avoid `V2.taken`, keep their boxes in `MT.box` for the buyer's layer, and mark the frame dirty when
    they move (22ea1ec). The tower's "82% BUILT" line is a taken box too (`CONBOX`, app.js conFill; 59b58c8); render() now
    runs conFill first (before the story and the tags; the ghost class moved to updGeo), and `conYield()` hides the line under a
    story box (the story outranks Home 4503 in the kit's ladder; 8463678).
  - **Step 3 (built, 2a26aaf):** value and yield. filters.js: `FLVC`/`flVcl` five classes against Creek Harbour (`flRef()` =
    MKT.m_dch, AED 2,238: ≤−20% c2, −20..−5 c1, ±5 n, +5..+20 w1, ≥+20 w2), `flDotR` dot size from the price (0.8–2.8 px);
    `flPxDefs` one dot pattern per district in #gflt defs (`flht{i}`, flattened with the ground: `scale(1 fl)`), Creek Harbour
    gold (`ref`) with a dotted gold outline (`FL.pxr`), airport hatched. Value tags `flVtag/flVtagSet` (184×62, ×0.8 on a phone):
    diamond, name, DEMO (or CHANGE DEMO for Al Jaddaf), price, change, a bar against Creek Harbour with a gold tick; market-data
    districts first, then the nearest DEMO; 4 at the city (2 on a phone), 2 at the district; off their point with a leader.
    While the price layer is on, the lens's own price tags (m_dch, m_dt, m_bb, m_jd) step aside (`flSkipTags`, from v2Callouts).
    Yield: `P.yld` for investors and landlords (`use==='yield'`, who now also get the layer at the city stop); `FLYD` gross yields
    (Creek Harbour 5.56% real, resale Q3 2026; the rest DEMO; Downtown, Business Bay, Al Jaddaf as in demo.js GD); gauges
    `flGauge/flGaugeSet/flDrawYd` at each district's centre, Creek Harbour first, 4 (2 on a phone), size `flGr`, mast `flGaugeH`,
    gold tick at 5.56, DEMO beside the DEMO ones; placed before the value tags (those move). Landlords' story starts with 'yl'
    (Creek Harbour's gauge). Panel: "Price against Creek Harbour" with a dot key (`flLegend`), "Gross yield" row (`flYLegend`,
    `FLGI` icon), switch 'yld'; phone chip "Yield".
  - **Step 4 (built, 0ab18d2):** supply and transport. Sites: DEMO quarter `FLSQ` and units (~6× floor area in 100 m² flats) per
    site; tags `flStag/flStagSet` (ripples flattened with the ground, mast, square head with a tower, year tag with a 6-bar stack of
    units, UNITS, DEMO; right of the head, else left, else lower), the coming ones first; handed over (`flDone`: the rail past its
    quarter) turns grey with HANDED OVER. The wave `flDrawWave`: an HTML panel `#flwave` at the foot of the lens window (above
    "Back to the stop" in the free camera), desktop only: units a quarter 2026–29 by year colour, 4503's window (2027 Q4 ± 2
    quarters, `flWin`), the gold handover line, NOW from the rail; "For a flipper: N sites hand over within 6 months of 4503"
    (also the flipper's story point). Blue Line `flDrawBl`: dark underlay in Real, glow, dashed track with sleepers every 19 px
    (`flProj3`, `flAlong`), solid with a light core once S.t ≥ BLUE; hexagon stations `flBstn` (planned hollow, open filled,
    interchange ring in the other line's colour, the nearest with a glow, a ring filling from 2025 to the opening and a "1,011
    DAYS"/"OPEN" pill), the nearest's 800 m walk zone filled and labelled. `flBl` switches to X-ray's own metro data once loaded
    (the stations then sit on its models).
  - **Step 5 (built, dc11ea2):** tap cards. filters.js `flCardHTML(d)` builds a card for each kind of mark (`d.t`: place,
    group, dist, yld, stn, site) in the kit's shell (`flShell`: the mark small, kind, name, ×; one big number; rows `flKv`;
    actions and sources). Real data where the lens has it (minutes, counts in 3 km / 1.5 km, district price and change, Creek
    Harbour's yield with rents and service charges from shell.js `v2Money`, the nearest Blue Line station, walking minutes along
    OSM streets, site area); what it doesn't have reads "to add · KHDA/DHA/DLD/Ejari" rather than invented values; DEMO numbers
    keep their DEMO pill. `#flcard` sits over the top of the right column (z 11), under the map on a phone (before #v2st).
    Marks carry their data (`flTapAttr`: `_d`, role=button, tabindex, aria-label); one capture-phase click handler opens cards
    from marks, from story callouts and story rows (`data-flcard`: the story point's index, `flStoryCard`) and runs the card's
    buttons (`data-flact`: close, route, fan, mem:i). Route here (`FL.rtTo`) replaces the story's route; fan out (`FL.fan`)
    keeps that group's places apart; the tapped mark is lit (`.tap`). Esc, a new stop or the layer off close it.
    A place's card keeps "How it's worked out" (the old `data-m` card).
    Fixes after the first test (1fbcbaa, 80c70a6): the open card pushes the right column down by its height (`#v2R` padding-top,
    desktop only) instead of covering it, and is opaque; a district's Blue Line row only within 3 km; fan out lays the group's
    heads on an arc round their spot (up, or down when the top cards are in the way), each on a leaning mast to its own anchor
    (`flPinSet(..., ox)`), placed before the other lit heads, all lit while the group's card is open. A head with no room
    steps out (`.so`: anchor only), so a crowded stop can show few heads; the X-ray wide view is the test for groups.
    (c4fb647, fa0d472, fb6cecb): in X-ray/Bones the free camera's pointerdown skipped buttons only, so it captured the pointer
    and a real tap on a mark never reached it: xmap.js `xfOn` now skips the marks too. Esc (capture phase) closes the card
    without also taking the free camera back to the stop. A route the buyer asks for (`sel`) is drawn stronger (X-ray: light
    on a dark band) and its badge tries more spots (either side of the line, then round the place); never over a label.
    Test: sandbox tcard.js with real mouse clicks (MODE=family STORY=0|1, inv, group), all cards open, no page errors.
  - **Fixed (570a610):** step 1 broke the investor's layer on `layers` (a `const S` in flFocusList shadowed the lens's state `S`
    and threw for the metro point, so the layer never drew for investors). No local `S` left in filters.js. Test every step with
    both buyers: family (default ANS) and investor (`ANS='use:investor,hz:l'`, shots rd, rc, xr).

## The six lenses (branch `layers`, 4 Dec 2026) — live for everyone since 4 Dec (main 4d6a14e)
Raed, 4 Dec: "build them all" (the five tabs after Value were disabled). The plan on the Whiteboard (section 2): six lenses replace the
39 switches; each sets the layers, the map's three points, the key and the cards; the buyer's answers choose what comes first.
- **Switch**: `V2.lens` (shell.js), the tabs `[data-v2lens]` → `v2Lens(k)`; kept in localStorage `atlasLens.lens`; `?lens=access` opens on one.
  `body[data-lens]`; each tab has its colour (`V2LQ`: colour and question).
- **Layers**: `V2LL[lens]` = the photo's marks, X-ray's and Bones' layers turned on (`v2LensApply`, everything else off, not saved);
  re-applied after the buyer's "what for" changes the preset. The Layers drawer still changes any of them.
- **Map layer** (filters.js `flPlan0`): the lens sets the flags (price, chg, yld, blue, sup, walk, drive, view, lit places) and the
  three points; it now draws for all buyers (no answers needed). City stop too for Value, Access, Light, Growth, Home (`P.city`).
  Points: Value px · yl · hm (the order follows the buyer), Access m · dt · ap (car: dt first), Living the buyer's places,
  Light sn · vw · wd, Growth px · sw · m (flipper sw first), Home fl · vw · ap. The lens's own points are `FLX` (no tap card; they
  open their data card). Light and Home draw sight lines from level 45 (`flDrawVw`); Access walks to Festival City station
  (`flStRt`, minutes along the streets). A point off the window waits at the window's edge with an arrow (`v2Callouts`, `.edge`).
- **Cards** (`v2LensCards`) and **four numbers** (`v2KpL`): Access (getting around with published drive times, Blue Line, metro,
  airports), Living (schools, health, daily life, scores | around you, community), Light & air (sun by the standard, sun today, the
  8 homes | the view, air now), Growth (price trend sparkline, timing, scores | supply ahead, construction), Home (where, match,
  verdict, scores | distances, money, yield, layout). Data we do not have reads "to add · source" (`v2add`).
- Test: sandbox `tlens.js <tag> desk|phone [lens.html]` (LENSES, STOP=0, XR=1, ANS).

## The corner map and the map tools (branch `layers`, 4 Dec 2026) — live since 4 Dec (main 7623bff)
Raed, 4 Dec: "bring back the map square [that] was in the corner and add advanced map control tools: zoom, zoom out, camera tilt,
3D, hand, rotate camera, and more". His choice for Real: "Zoom only in Real" (the film is a fixed flight).
- **Corner map**: the old lens's radar (`#radar`, app.js `drawRadar`) is shown again in the new screen, at the picture's
  bottom-left (`.lk2 #radar`, left 352 px, bottom 96 px, 206 px wide); on a phone it is a card in the page after the tiles. In the
  free camera its range grows (steps of 15%) so the camera stays on it. Its canvas text is 10–11 px now.
- **Tool bar** (`#v2nav`, shell.js `v2NavInit`, `v2NavDo`, `v2Nav` every frame from `main`): compass (heading, tap = north up),
  zoom + / −, tilt toward the horizon / down, turn 15° left / right, 2D / 3D, hand or rotate (what a plain drag does), back to 4503,
  back to the stop, measure (readout `#v2mr` at the top of the picture: the old `#measR` moved there), spin (a slow turn). Phone:
  compass, + / −, one 2D / 3D button (`dim`), 4503, under the lens tabs.
- **How they move**: X-ray and Bones step the free camera with eased moves (xmap.js `xfTo(f,dur)`, tween in `xfStep`; a second
  press adds to the step in flight; any drag or wheel stops a step or the spin); `XF.tool` 'rot' makes a plain drag turn. Real:
  + / − fly the film a layer (`go(base()±1)`), 4503 = `go(5)`, measure works; the camera tools are greyed (`.off`,
  aria-disabled) and a tap opens `#v2nvh` ("Turn, tilt and move the camera freely in X-ray or Bones …" with the two moods).
- The radar and the bar are obstacles for the callouts, the tags and the buyer's marks (`v2UIBoxes` seeds `V2.box`); the supply
  wave starts right of the radar (filters.js `flDrawWave`). Test hook `__lens.xf`; sandbox `tnav.js <tag> desk|phone <file>`
  (Real: greyed hint, + / −, measure, Growth; X-ray: zoom, turn, 2D, north, tilt, rotate-drag, hand-drag, spin, back),
  `tnb.js` (Bones). Checked 4 Dec on desktop and phone: every tool as above, no page errors.

## Glass, folding cards and touch (branch `layers`, 4 Dec 2026) — live since 4 Dec (main 7623bff)
Raed, 4 Dec: rejected the trays mock-up ("I don't like the new layout"; keep every card), "remove the sun bar", cards should be
"transparent liquid glass"; took option 2 ("oky"): today's layout + glass + no sun bar + cards that fold to one line with their key
number + a tap on a map point opens its card; and "most use of the portal and the map is on iPad and desktop, so touch UI, swipe
and gestures can help".
- **Liquid glass** (head.html, end of styles): vars on `body.lk2` (`--gl1/--gl2` tint, `--glf` blur 24 px + saturate 165% +
  brightness .62, `--gle` edge, `--glh` highlights); on cards, tiles, sub rows, radar, tool bar, header plate, buttons, search,
  menus, drawers. The brightness in the filter keeps text readable over a bright sky.
- **No sun bar** in the new screen (`.lk2 #depth .trow.xdrow` hidden); the left column and the radar go down to 12 px.
- **Folding cards**: `v2c(t,body,cls,sum)` makes the title a button (`.v2fb`); a tap folds the card to one line, title + key number
  (`.v2sum`: given for Home, Around you, Metro; the rest by `v2SumOf`). Kept in localStorage `atlasLens.fold` (keys = title text).
- **Folding columns** (desktop and iPad): the tab halfway down a column's inner edge (`#v2eL/#v2eR`) or a swipe toward the screen
  edge; folded, a 30×120 tab with the column's name at the screen edge brings it back. Kept in `atlasLens.cols`. `--fl/--fr` move
  the radar, the tool bar and the four numbers; `measure()` reads layout edges (offsetLeft/Width + the fold classes), not the
  sliding transform, so the film widens at once.
- **A tap on a map point** (a callout with `data-m`/`data-p`, a marker label, a filter list row) runs `v2Reveal`: opens the column
  and the card if folded, scrolls to it, flashes it (`.v2hl`). A data card wins over the On the map list; `V2AKA` sends a point
  whose own card is not in the lens to a related one (4503's price → the home card). Callouts with `data-flcard` open the map's
  own story card (filters.js `flOpen`).
- **Gestures** (`v2Touch`): swipe the four numbers (`#v2kp`) = next / previous lens; swipe a column toward its edge = fold it;
  pinch on the film in Real = fly a layer in / out (1.28 / .78). X-ray and Bones keep their own touch camera.
- **iPad** (900–1279 px landscape): columns 280 / 300, no Roadmap button in the header, tile labels may wrap, the radar sits above
  the mood switch; touch screens get 42×40 tool buttons (two columns on desktop and iPad landscape, one on phones and portrait).
- **Narrow iPad landscape** (900–1139 px): the lens tabs start after the search (left 252 px) and scroll sideways if the row is
  still short; `v2TabShow` keeps the current tab in view in any scrolling tab row (also fixes `?lens=home` on a phone).
- The film's top follows the four numbers (`LW.t` = max(178, under `#v2kp`); a ResizeObserver re-measures when they grow a line).
- Gotcha: `CSS` is a page constant (app.js, `getComputedStyle`), so write `window.CSS.escape`.
- Sandbox `tglass.js <tag> desk|ipadL|ipadS|ipadP|phone <file>`: folds six cards and reads their lines, taps a map point, folds a
  column, CDP touch swipes and pinch, shots `a_value`, `b_folded`, `c_foldR`. `ttab.js <tag> desk|phone <file>` (env `VW`, `VH`,
  `Q`, `SHOT`): lens tabs vs the top-right buttons, the current tab in view. `trv.js`: fold the right column, tap a map point with
  a card (the column comes back, the card flashes), tap marker labels (no errors).

## Quieter map, focus mode, smarter tools (branch `layers`, 4 Dec 2026) — live since 4 Dec (main 1aa8b94)
Raed, 4 Dec: "looks good, but still can improve"; of the six ideas he said "yes" to 1–3 (built on the branch, shown as screenshots).
- **Quieter map** (`v2Quiet()` in shell.js: the new screen, unless the free camera is closer than 900 m): two place tags and one
  edge pointer (phone: two, none) instead of four and two (app.js `updMarks`); value tags are chips, the full tag on a tap or when
  Price / Change was just switched on (`FL.loud`, filters.js `flDrawPx`); two yield gauges (phone one) unless Yield was just
  switched on (`flDrawYd`); gauges keep their DEMO label inside the film. A tap on a place's dot in Real shows its tag for 8 s
  (`V2.peek`; the dot gets a 40 px hit area; the tag is forced in, even in a crowded spot, `clampLabel` as the last resort).
- **Focus mode**: a FOCUS button at the bottom of the tool bar, or a double tap / double click on an empty spot of the film in
  Real, folds both columns (`v2Focus`, `v2DblInit`: touch timing from `e.timeStamp`; the free camera keeps its own double tap).
  An iPad (coarse pointer, screen ≥ 700 px on its short side) starts with the 4503 column folded when no column choice is saved.
- **Smarter tools**: in Real the camera tools are hidden (`.nvx`), not greyed: compass (a reading; a tap says where the camera
  tools are), zoom + / −, 4503, measure, focus; the full set in X-ray and Bones. Phone: compass, + / −, 4503 in Real.
- Sandbox `tquiet.js <tag> desk|ipadL|phone <file>` (env `H` = hash, default `#creek-harbour`): tools per mode, tags, chips,
  gauges, focus button, double tap (iPad: touch events dispatched in the page with exact timing), a dot tap, X-ray tools.

## Bones without white graphics (branch `layers`, 4 Dec 2026) — live since 4 Dec (main b9c8799)
Raed, 4 Dec (screenshot of Bones, Growth): "I don't like the white graphics on the Bones mood"; his choice: "White tags and chart"
(the city stays white). In head.html the Bones (`body.bn2`) paper-white plates and dark text are gone: metro labels (`#mtl`), pins
(`.fp`), ring and station plates (`.flrp`, `.flrb`, `.flbrp`, `.flbs`), value tags (`.flvt`), gauges (`.flyg`), supply tags
(`.flsg`) and the supply chart (`#flwave`) now take the X-ray / default dark plates (`body.xr2` rules no longer say `:not(.bn2)`);
Bones' own tags (`#bnl .bl/.bt/.bp/.bd`: heights, names, plots) are dark glass without live blur (they move with the camera); the
casings under the walk rings (`.flu`) and the Blue Line (`.flbg`) are dark instead of white. Kept for the white city: the route,
heat-dot and district colours. Sandbox `tbn61.js <tag> desk|ipadL <file>` (env `Q`, default `?lens=growth`): Bones on, reads the
plates' colours, one shot (Bones frames are slow in the sandbox: the shot has a 170 s timeout).

## Real island data (branch `layers`, 4 Dec 2026) — live since 5 Dec (main d4c1360)
Raed shared his Drive folder "Atlas — Creek Island, Dubai Creek Harbour" (owner r.zoubi@the-office.me; id
1czztQhx3uhcEz8RIsG4Az_jkxqmaibrn): a sourced register of 2 Dec 2026 (Atlas-Creek-Island-Register.xlsx and CSVs: Projects,
Sales-Medians-Jan-Oct-2026, Measured-Plans, Progress, Source-Index; creek_island_buildings.csv; island places; plus the 3D island model
stages). His go ("oky") for two steps:
- **4503's value from sales** (home.js `H45CMP`, `H45PS`): no asking price is public, so the demo AED 2,750/ft² is gone; the value is the
  median AED/ft² of the tower's 5 registered 3-bed sales (Aug 2025–May 2026, two of them 1,598 ft² homes on levels 39–48) × 1,552 ft²
  = AED 2,100/ft², AED 3.26M. Everything worked out from it (money, yield, mortgage, own-or-rent, Value for money, verdicts) is now
  `calc`, not demo; the premium prints both ways (6% under Creek Harbour). Gross yield at this value: 7.4% (it was 5.6% at the demo).
- **Island towers** (`src/island.js` `CI`: 22 projects, 792 sales, Jan–Oct 2026 medians by bedroom from each project's fact sheet,
  Oct 2026; DXB Interact 12-month cross-check for Creek Waters 1 and 2; points and floors from the register's building file):
  filters.js `flDrawTw` draws a dot per project at its towers in the Price layer (stop 2 and the free camera), coloured like the
  districts against Creek Harbour (`flVcl`), sized by sales; chips for 4503's tower and the dearest and cheapest in view (all of
  them close in or when Price was just switched on); a tap opens `flCardHTML` 'twr' (bedrooms, 12 months, status, the fact sheet
  link). Creek Waters 1 and 2 stand at the lens's own tower positions (`TWT`): the register traced them off a render (CW2 ~210 m
  off); the other projects use OpenStreetMap footprints.
- Sandbox `tci.js <tag> desk|phone <file>`: tower dots and chips, a tap on 4503's tower, the Home lens's value and money.

## The engine and Gravity (branch `layers`, 5 Dec 2026) — live since 5 Dec (main 7500645)
Raed (5 Dec): "the scoring models are very basic and not as we build them in atlas engine, there is not gravity tool or filter",
then "for gravity we need a special graphic and design, no more blue lines and red dots … unique layers, no overlapping … more advanced
visual communication". His choices: "Build Gravity first" (then restyle the other layers in the same visual language) and "Engine rule"
(only real signals count; every score shows its confidence; under 40% says "insufficient data"). Agreed order: 1 scoring core,
2 Gravity, 3 the real filter, 4 buyer × building match (Afile × Cfile).
- **Engine** (`src/engine.js`, in the build after island.js): the engine reference's signal library with its weights (Asset 13, Pulse 10,
  Alpha 7, Life 7 dimensions, Gravity 6), each signal 0–1. Real now: the island's 22 projects ranked against each other (peers) on sales
  a month and sales value (`CI`, Jan–Oct 2026), the like-for-like price gap (each bedroom size against the island's median for that
  size), the Creek Harbour price trend (−6.4%, Westgate/DLD), the walk to Dubai Festival City station (OSM; straight line × 1.72, the
  factor measured for 4503), the handover. Confidence = coverage × .6 + freshness × .4; fresh = within the source's release cycle
  (monthly 45 days, quarterly 123; with the engine's strict 7 days nothing published would count — told Raed). Display: ≥80 shown,
  60–80 "~" (`engFmtH`: a small mono ~, it read as a minus in Rajdhani), 40–60 "low confidence", <40 "insufficient data".
  Atlas = Asset 35 · Life 30 · Pulse 20 · Alpha 15 over scores ≥40%; its confidence is the weighted one. Meta-layers = 1 (no data).
  Today for 4503 (CW2): Asset 5.2 (54%), Pulse 7.6 (46%), Alpha 6.5 (57%), Life insufficient without answers, **Atlas insufficient
  (37%)** until the five questions are answered (then e.g. 7.3 at 59%). Gravity of CW2 5.6 (80%), 5 of 22. The island data must be
  refreshed monthly (November fact sheets) or the sales signals go stale after 15 Dec and the confidences drop.
- The old parts model is `v2Old()` (shell.js): still used by the verdicts and the match report (step 4 moves them onto the engine).
  The sun, view and corner are the **Home score** (not market signals), shown under the rings.
- Cards: the Atlas score card (`v2Scores`): confidence on every ring, the selected score's signals with data, "Not in yet" with
  each missing signal, a Gravity row and the Home score; data cards `MET.v2sc_*` (and `MET.gv0…gv21` per project) list every signal
  with its source or the data it needs (`v2SigX`, bars in the score's colour, `V2SCC`).
- **Gravity layer** (filters.js `GV`, `gvFrame` from the main loop, canvas `#flgv` under the SVG labels): the Growth lens's own view.
  The film is veiled (rgba 3,6,18,.4) inside the lens window; a ground grid sinks into a well at each project (depth 14 + 210·s²,
  width 62 + 48·s m, s = Gravity/10), white to violet with depth; light streams down the slopes (230 desktop, 90 phone; none with
  reduced motion); the coming Festival City station sends ripples, stronger as the opening nears (none once open). Chips for the
  strongest wells (`flDrawGv`, tap = card 'gv'); story points `gv` (strongest), `gh` (4503's tower), `gf` (the new station, in
  Gravity's colours — the Growth lens no longer draws the Blue Line in blue). Growth lens: Gravity card first, tile "Gravity · 4503's
  tower" in place of the demo handovers. The wells change on the time rail (2029: CW2 6.5, 3 of 22).
- Sandbox `tgv.js <tag> desk|phone|ipadL <file>` (`SC=1` scores card only, `AF=1` five answers): scores, the Growth lens at the stop
  and from above, a well's card, the rail at 2029.
- Recording: `__lens.gv(true, ms)` steps the field by hand (the main loop leaves it alone), `__lens.gv(false)` hands it back. Sandbox
  `trec.js <file>` (ONLY=rec|xray|bones): 144 frames at 24 fps at the Creek Harbour stop, then X-ray and Bones from above (the free
  camera works only there; Real follows the film). Launch Chromium with `--disable-accelerated-2d-canvas` in the sandbox: with the
  canvas on SwiftShader one Gravity frame took ~11 s, on the CPU 50 ms. The 6 s clip is in Raed's Higgsfield media
  (7dcfe1b6-b702-4fd2-84c6-9cc3ec4d86b3.mp4 on the CDN). Seen: in X-ray the field competes with X-ray's own cyan ground grid; in
  Bones the project and height labels crowd it (both for the restyle step).

## Gravity, all of Dubai from above (branch `layers`, 5 Dec 2026) — replaced the same evening by the Gravity mood (below)
Raed: "gravity should only be on 2D top view, because it should show full Dubai gravity", then shared his Atlas Drive root
(1a41HDANygzaFrng45Ens9vyoPX1qmq11: the engine's seeds, the DLD exports of July 2026, area packs for JVC, Downtown, Business Bay, Creek Harbour).
- His own architecture docs set the model: `12-ATLAS-GRAVITY-PREDICTION-CONTRACT.md` (Gravity = predictions: type, direction, probability,
  horizon 30d–24m, confidence, evidence, assumptions, drivers, model version, evaluated, expiry; missing inputs never become zero) and
  `ADR-ATLAS-0002` (the legacy `district_gravity` tables are evidence, not prediction authority). The film's 3D wells are gone.
- Data: `src/dxb.js` from `seed_district_gravity_v2` (207 DLD areas, yearly deals and AED/m² 2007 – 8 Jul 2026, Ejari renewals) and the DLD
  project register (`projects_2026-07-06`, 3,039 projects; names from master projects, pipeline = active + not started). Money flow: deals
  1 Jan–8 Jul 2026 against the district's 2025 share of Dubai (`ex`, `sg`). Prediction (`p`): "price per m² beats Dubai's in 12 months",
  empirical: after a share gain >10% Dubai's districts beat Dubai the next year 57.4% of 296 cases (flat 51%, loss 50.1%), each district's
  own cases weighted in with 12 years' weight. Confidence by the engine rule: 5 of 7 signals at best, nothing fresh (July data) → 43%,
  "low confidence"; under 40% the probability says insufficient data. Model "lens-gravity 0.1, empirical, not back-tested".
- Geometry (`GDX_URL`, CDN 54a7f7f5…json, 128 KB): OSM community boundaries (admin_level 10), coastline, motorways and trunk roads, built
  in the sandbox (`/home/user/dxb/geo.py`: Arabic and English names, an alias table, Nominatim for the rest, 4 by hand: Dubai South at
  24.92, 55.16; Al Khawaneej 1 and 2; Al Khairan 2). 204 of 207 placed (not Hatta, Saih Aldahal, Tawi Al Muraqqab). The metro from metro.json.
- `src/gdx.js`: the map in the lens window (canvas `#gdxc`, input `#gdxin`; body.gdx hides the film's marks, callouts, radar, supply
  wave). Wells (violet) where money moves in, grey ripples where it moves out, the grid bends to the wells, light streams in; names chips
  clear of the key and the tools; drag, wheel, pinch, double-click; + / − / home work it (`gdxNav`). Close in on Creek Harbour (s > .09 px/m):
  the island's 22 projects as wells (engine.js). Tap → card 'gdx' (`gdxCard`). The Gravity card lists the top 5 in, top 3 out (tap =
  find on the map), then the island. Story points gx1–gx3.
- Sandbox `tgdx.js <tag> desk|phone|ipadL <file>`: city, a tap on the strongest well, Creek Harbour close in, a middle zoom.

## Gravity, the fourth mood (branch `layers`, 5 Dec 2026, evening) — live since 5 Dec (main 7500645)
Raed on the map in the lens window: "no this is totally wrong!! this should be a mood like X-ray and Bones: when you click, the map becomes
2D and changes colour, the camera moves and locks in 2D and the gravity results appear, no map over map".
- A fourth mood button (Real · X-ray · Bones · Gravity, desktop footer and phone header; key G). `gvToggle` in `src/gdx.js`; `v2SetMood`,
  `v2Mood`, `v2NavMode` (shell.js) know it; the Growth lens's Gravity switch is the mood's switch (`flToggle('grav')`); the story points and
  the Gravity card's districts enter the mood and fly there (`gvFocus`, `gvPend` while the map of Dubai loads).
- How it runs: on X-ray's free camera (XF). Phases in `GV.ph`: `wait` (X-ray covers the photo, `XR.kf` = 1/1.1 s instead of 2.1 s),
  `in` (2.6 s: turn north up and tilt straight down over 38%, the X-ray city flattens, `XR.city.scale.z`; rise to all of Dubai from 20%;
  Gravity's map fades in 40–78%), `on`, `out` (1.7 s: down first, the map fades out by 40%, then tilt back to where it was; then the mood
  asked for: Real = `xrToggle(false)`, Bones = `bnMood(true)`). `xfLive()` is false while Gravity runs (X-ray's own input stays out).
- One map: the canvas `#gdxc` covers the whole picture (under the glass columns too) and is drawn through the camera itself: world → screen
  = principal point (G.ox+G.dw/2, G.oy+G.dh/2) + (e, −n) × focal/height (focal = KY·G.dh). Tested: `__lens.gdx().align` = [0,0] (canvas vs
  `prj`), `north1km` = [0, −s·1000]. Once Gravity covers everything X-ray stops drawing (`XR.gh`, canvas hidden). body.gvm hides the
  film's marks, callouts, radar, Bones' and the metro's labels, the window frame.
- Locked 2D: drag pans, wheel / pinch / double-click / + − zoom (all Dubai ×0.7 to ×60), the compass = all of Dubai, the house = 4503's
  island (0.16 px/m: the 22 project wells), 2D shown held; tilt, turn, 3D, hand, measure hidden (the hint points to X-ray and Bones).
  Escape closes a card, then leaves; arrows pan. A flight on the film (`go`) leaves Gravity for Real first (`gvGo`).
- Gravity's colours from the start (Raed's pick of four ideas, 5 Dec): a ShaderPass after X-ray's ink pass (`XR.gvPass`, uK = `XR.gvK`)
  maps X-ray's picture to Gravity's ramp (#04060d night → indigo → violet #6b4ddb → lavender → white, by brightness; 4503's gold kept).
  On while Gravity runs (`XR.gvK`=1 at once from the photo); back to X-ray's colours from 45% of the way down into X-ray or Bones; back to
  the photo the twin fades out violet (`XR.gvHold` until P = 0). While on (`XR.gvL`): only the roads and the metro of X-ray's layers, no
  cars (uTraf 0), no home pulse; the towers and the Burj flatten as the camera looks down (`gvFlat`).
- A clearer map and more of the phone (Raed: "yes, that order", 5 Dec; 90ecf34): each community filled a shade lighter than the sea
  (#0c1020 on #04060d), mixed toward violet as money moves in, grey as it moves out (`gdxTint`, as strong as the well or ripples); the
  three strongest pulls (`GDX.top`, by deals above share) get brighter wells, a ring closing in and larger names, the rest are quieter;
  the key has a line for the tint (`GDXKH` 100). Phone: `body.lk2.gvm #app{--sh:min(72svh,150vw)}`, `gvUI` re-measures.
  Not built yet: Gravity over the years (the time bar plays 2019 → 2026 from DLD yearly deals).
- Sandbox: `tgvm.js <tag> desk|phone|ipadL <file>` (enter, settle, card, Creek close in, compass, back to Real; prints `__lens.gdx()`),
  `trgv.js <file>` (the transition recorded frame by frame: `__xrT` and `__lens.gv(true, ms)` pin both clocks).

## Where we stopped (5 Dec 2026)

**Gravity card and Customer Success layer (6 Dec), live at a0e9124 (6 Dec, Raed "yes"; live test desktop + phone, no page errors).** Raed: "more numbers and gravity value big, the
full engine details, and where is the customer success engine layer"; answers: Gravity score big, CS on film + city map.
- gdxCard (2026): engine district gravity big (g2, "legacy evidence"); six tiles (share change, deals 2026/2025, AED/m², price change,
  probability); deals a year bars and median AED/m² against Dubai's (DXB dl/py, PY); rank among districts adding deals; permanence (pi),
  formation windows (fw); `gdxEng(d)`: the engine v2 Forward list for that DLD area (area_l matches all 59 areas), Timing counts, top 5,
  "ALL n IN THE FORWARD LIST" (data-gxfw → Projects · Forward · Dubai, searched); Customer Success for Al Khairan First, Business Bay,
  Al Barsha South Fourth (most and fewest in profit, 30+ deals) with a switch for the layer.
- Customer Success layer: `P.cs` row in every lens (chip "Success" on phone); `flDrawCs` island buildings at their roofs (colour = in
  profit, size = deals, ring = grades A–E, labels for 4503's tower and two best); in Gravity, `csAll()` dots for island + Business Bay + JVC
  on the city map (`GDX.csp`, `gdxCsHit`); tap → `csCard(k)` (eng2.js). Switching it on loads the Business Bay and JVC map files.
- Test: tools/test/tgx.js (desk and phone), no page errors. Phone: tapping a film dot in the island cluster is hard (small, packed).

**Photos (6 Dec): live at 4535286** (Raed: "yes"), tested on the live site, phone, no page errors. Raed: projects and buildings from the project PDFs on Drive, areas by AI.
- `data/photos/` (155 jpgs, 2.6 MB) + `index.json` {areas, ci, bb, jvc}; `phoLoad`/`phoImg` in eng2.js (GitHub fallback like
  the engine data); rows get `x.ph` in `v2PjPho`; drawn in `v2PjShots`; AI pictures carry an "AI" tag; footnote credits them.
- Areas: 13 Higgsfield images (9.75 credits, approved), one per area in the Dubai list.
- Creek Island: 18 of 22 projects (brochure PDFs ≤10 MB; bigger ones via the Drive "Project renders"); buildings use their
  project's picture. No picture: The Grand, The Cove II, Island Park I and II (film crop stays).
- Business Bay 31 of 106, JVC 93 of 232: brochure, else the exterior photo listed in the area's Drive media sheet (fetched from
  its recorded source link, since the Drive connector caps downloads at 10 MB). Sources: tools/photos/bb-jvc-sources.tsv.

**Live (6 Dec, ~09:10): steps 1–3 are live at 6aab1f5** (Raed: "put alive"). Tested on the live URL, phone: no page errors.
- Gotcha: the Replit server serves only index.html (its build fetches the page from GitHub main; any other path returns the
  page). So `eng2Get` reads `data/engine/*` from raw.githubusercontent.com (main) when the site has no such file. Data files
  must therefore be on GitHub main to work live.
- Gotcha: raw.githubusercontent caches about 5 minutes. Publish right after a push can ship the old page: check the live page
  for the new code (curl | grep) and republish if needed.

**Step 3 (6 Dec), built on `layers` (ceeccdf).** Raed: "Go to 3".
- Notes: each engine building card has a Note panel (the engine's `note_en` / `note_ar`), English or Arabic (IBM Plex Sans Arabic,
  right to left) with a Copy button; Home opens it first. The language switch works in place (`V2.nl`).
- Business Bay (107 keys, 106 projects) and JVC (232) from `data/engine/business-bay-map.geojson` and `jvc-map.geojson`, loaded
  when the Dubai Projects list opens (`ENG2X`, `eng2LoadX`). Dubai rows: Creek Harbour, Business Bay, JVC, then the Forward list;
  no area score (no averaging). Tap an area → its projects (`V2.pja`), sort Forward / Rating / In profit, filter Buy / BBB+,
  search box, 30 rows at a time; tap a row → the full engine card. No film map for them: the picture is the project's GPS point
  among the area's others (`v2PjPts`).
- Dubai-wide Forward list from `data/engine/forward-scores-dubai.csv` (1,258 projects, loaded on tap, `ENG2F`): search by name or
  area, sort Forward / Confidence, filter Buy; card = Forward and look-alikes only (`eng2FwCard`); picture = its likely range.
- Why panels name the area's score inputs file. Test: tst3.js in the sandbox (desk and phone), no page errors.
- Open: no clipboard API on plain http (falls back to execCommand; the live site is https). Business Bay and JVC still need the
  full 3D map from the other chat.

**Earlier (6 Dec, 08:10): Value map on the engine, on `layers` (0da2911+), not live.** Raed asked for a recommendation; the two
Creek Island price sources differ little (median 1.8%, 20 of 22 projects within 5%, max 6.2% Address Harbour Point), so: the
engine's value today on the map, the fact sheets as the second source. `flTwr` now prices each island dot with the main tower's
`cs_value_now_aed_sqm` ÷ 10.764 (colour against Creek Harbour as before); a ring = deals in profit, a tick under the dot = recent
buyers vs value (slate under, ember over); the dot's card shows the engine first, each building's value, then the fact sheet's
Jan–Oct 2026 median with the gap and its bedrooms. Still open: fresher DLD sales in the engine (its data stop at 20 May 2026).

**Latest (6 Dec, 00:15): Engine v2, step 2 (Growth and Value), on `layers` (48e5455 → dc031a3+), not live.** Raed: "Step 2 first".
Growth: `flDrawFw` (filters.js) draws Forward vs its area at each island project's tallest building (violet above, slate below,
pale near zero; size = cs_recent_sales_6m; dashed edge under 40% confidence; Timing chip where it has room, the phone shows 4503's
only); its switch `fwd` ("Forward vs its area") is on by default in Growth; tapping a dot (`data-v2fw`) opens the project in the
Projects column. Growth's four numbers: Forward, expected vs its area, Timing, its area's 12 months (4503's tower key). Value's four at
the project and tower levels: value today AED/ft², paid vs fair, deals in profit, median ROI. A building's card is now a header +
folding panels (`eng2Card`): Forward (range bar `eng2Range`), Look-alikes and stage (island look-alikes open in the list), Value and
deals (A–E bar `eng2Deals`), Rating (parts, Gravity 10%, its test). Each lens opens its own panel first. Not done, waiting on Raed's
price-source call: the Value map's price dots (fair price, paid-vs-fair tick, deals-in-profit ring). Test: sandbox `tst2.js`.

**Latest (5 Dec, 23:10): Engine v2, step 1 (Creek Island), on `layers` (a99dbd4 → b529efb+), not live.** Raed shared the
"Atlas Lens — Design Brief for Engine v2" doc (claude.ai artifact FVjw25LzpPrJNbif7x6Ce9) and said yes to step 1. The Lens reads
`data/engine/creek-island-map.geojson` (the Atlas project's file, unchanged; 79 keys, 58 scored; engine 2.0.0-beta.2, data to 20 May
2026) through `src/eng2.js` (after engine.js in build.py): names, floors and heights from the key table v3 (`ENG2B`; the engine's
names lag v3 for Address Harbour Point's towers and The Bay), projects grouped by the 3D map's project (22), test results from the
health report (`ENG2T`), a Why card per number (`eng2Why` → MET `eng:<key>:<field>`, tag `eng`). Projects column at Creek Harbour:
the 22 projects (Forward, vs area + confidence, Timing, Rating range best–worst, risk when not Low; sort Forward / Rating / In profit;
only Buy / BBB or better); a project opens its buildings (CW2 flies the map), a building opens its card (Rating + outlook, Market
Atlas + confidence, Timing learned/rule, risk, the four parts, Forward + likely range, data date, disclaimer). Dubai: Creek Harbour's
area score pending (no averaging). `engAtlas()` and `engGravity()` return the engine's numbers once loaded (pending while loading or
if it fails); Life and the Personal Atlas stay the Lens's. The DEMO Timing (Value card, Growth number) is replaced by the engine's.
Still the Lens's: the buyer match's "How long" uses the DEMO timing; the homes levels (tower, level 45) are the Lens's estimates.
Open: the engine zip's deals file and score_inputs.csv (for Why's signals); Raed's calls on the two price sources and the Rating.
Test: sandbox `tpj3.js`, `tsm.js` (the route serves /data/ from a local copy).

**LIVE (5 Dec, 22:20): main = 257ba1f, published.** Raed: "put it alive". Projects is live; checked on the live site,
desktop and phone: every level, the path back up, the map mark, no page errors.

**Latest (5 Dec, 22:00): Projects, on `layers` (7222b73 → 34ac568), not live.** Raed: a Projects lens on the right with a switch
on top; areas from the top, projects when zoomed in, then buildings, then units; the number moves from the Atlas score to the unit
price. His choices: photos = map snapshots; scores = the lens's own + DEMO. Built (shell.js `v2Proj`, `v2PjItems`, `v2PjShots`,
`v2PjMark`; engine.js `engMarketOf`): a "4503 | Projects" switch tops `#v2R` (localStorage `atlasLens.rp`); the list follows the
level: Dubai → 12 areas (Creek Harbour = the average Market Atlas of the island's 22; others DEMO, listed under a DEMO line);
Creek Harbour → the 22 island projects (Market Atlas, confidence); Creek Waters → its two towers; the tower → homes by bedrooms
(CW2 Jan–Oct 2026 medians); level 45 → its eight homes (4503 from sales; the rest size × the tower's median AED/ft², estimate).
Pictures: crops of the film's frame at the stop (`v2PjCrop`), a floor plan for homes, an area's outline where the film can't show
it; none in Live or the free camera. A path back up (`data-v2pgo`); a card goes down a level where the lens has it, else marks the
place on the map with its name and number (`.v2pmk`, also on hover). Gold = 4503's line. Phone: switch and list at order 4.
Test: sandbox `tpj.js` / `tpj2.js`.

**LIVE (5 Dec, 20:10): main = 0a71b23, published to https://atlas-lens.replit.app.** Raed: "put it alive". Live now: the UX
review fixes 1–8, Gravity over the years, the engine weights (v2 spec), the layer style. Checked live on phone and desktop: the new
code is served, the welcome shows once, the questions step through, the phone order holds, no page errors.

**Latest (5 Dec, 20:00): UX review items 4–8, on `layers` (52a22be, da9e3c6), not live.** Raed: "yes". 4: the old G labels
and flows (gravGeo, layer `gravity`) are in no lens now: Gravity is its own view, opened from Growth; the quiet first view
(`v2Quiet`) shows real numbers only: DEMO district tags and DEMO yield gauges wait for a closer look, a tap or the layer switched
on. 5: the corner map 206 → 158 px on desktop, 230 px on the phone; 8b: caption on one line (the word "Range" hidden, `.rk`).
6: phone order: place, on the map, four numbers, the home card (or the picked item, `#v2R` is display:contents), the area's cards,
the rest of the home column, the corner map, the tools. 7: a welcome once per browser (`v2Hi`, localStorage `atlasLens.hi`):
lenses, For, time; Answer five questions / Descend to 4503 / Look around; a lens, a menu or Escape closes it. 8a: `#v2tools` z 12,
above the columns' fold arrows (z 10). Test: sandbox `tux3.js` (desk/phone/ipadL).

**Latest (5 Dec, 19:50): UX review fixes 1–3, on `layers` (8d0e762 → ef4a5ff), not live.** Raed (19:00): this chat designs the
lens and its UX; the full 3D map and the engine are built in other chats and plugged in later. From the 8-item UX review he okayed
1–3: (1) phone and iPad upright: the time bar is fixed at the foot of the screen with a compact For button (For over the answer);
narrow bar = date alone, small Now, three year marks; page padding 72px. (2) The five questions one at a time: "Buyer match · n of
5", five dots (answered filled, tap to jump: `data-v2q="step:n"`; `go:` is the Getting-around answer), Back / Skip, an answer moves
on, the last finishes; it starts at the first unanswered one. Desktop: the panel opens fixed beside the button that opened it
(`v2Menu('au',el)`, clamped); phone/iPad keep the sheet, now above the bar. (3) Done → `v2LensFor`: rent out → Value, grow/flip →
Growth, the view → Light & air, live in or any place → Living; the tab lights once (`.v2pick`), the phone scrolls back to the map.
Test: sandbox `tux2.js` (phone/desk/ipadP). Still to do from the review on his say: 4 cluttered first view and the old purple G
chips, 5 radar minimap too big, 6 phone card order, 7 first-run guidance, 8 small bugs (collapse arrow through the popover, radar
caption wraps). Correction: the review's "phone questions jump far down the page" came from the test scrolling; the phone already
had a sheet.

**Latest (5 Dec, 19:05): the lens's engine aligned with Atlas Engine v2's agreed weights, on `layers` (1bbd099), not live.** From
the v2 spec (Claude Doc 2e23caaf…, engine.yaml): Market Atlas = Asset 45 · Pulse 30 · Alpha 25 (`ENGM`); Personal Atlas = 70% Market +
30% Life (`ENGPA`), the headline shows Personal once the buyer has answered, else Market; Pulse = sales activity 70 · price change 30;
Alpha = Gravity gap 10 (`ENGGA`, cap `ENGGAX` 30; rank of Gravity against rank of price among the 22, `engGravAll`) · fair-value gap
58 · rent yield against peers 32 (pending, Ejari by project); display rule ≥40 shown, 20–40 low confidence, <20 pending. 4503 now:
Market Atlas 5.6 (74%): Asset 5.2 (54%), Pulse 5.9 (100%), Alpha 5.9 (80%). Not aligned: Gravity's Mass/Velocity/Resistance (the
lens's Gravity signals do not map; Gravity failed the engine's backtest) and confidence's formula. The engine chat's own run
(`claude/creek-island-scores.csv`, v2.0.0-draft v0.4, data to 20 May 2026) gives CW2's tower Market Atlas 5.9 at 22%, Pulse 7.9 —
the spec says the Lens should only read the engine's scores. Raed (18:56): "the engine is not finished yet" → the lens keeps its own
scores until the engine is done; read them then.

**Latest (5 Dec, 18:40): Gravity over the years, on `layers` (c604138, 2ea0125), not live.** Raed chose it next. The time bar picks
the year (`gvYear`: 2019–2026, 2026 = 1 Jan–8 Jul); `gdxFlow(r,yr)`: deals against the district's share of Dubai the year before
(class only with ≥30 deals the year before). dxb.js rows gained deals a year and median AED/m² a year 2018–2026 (`DXB.Y/TY/PY`,
`tools/dxb_years.py` from seed_district_gravity_v2). The map, tint, wells, key, story points and the panel's Gravity card follow the
year; the year stands large on the map (top right; top middle on a phone); a past year's card (`gdxCardPast`) shows that year's flow
and the year after (its price per m² against Dubai's; the record, not a prediction). In Gravity ▶ plays 2019 → now at 0.8 years a
second. Test: sandbox `tgvy.js`. Also fixed (2ea0125, live bug since the layer style): the supply card's bars renamed their container.
Raed: "Only the card fix" live → `main` = 6577276 (the fix alone, built on the live code), published, checked live (card right, no
Gravity years, no page errors); merged back into `layers` (f804f97). Gravity over the years waits on `layers` for his go.

**Latest (5 Dec, 18:25): the layer style is LIVE** (Raed: "Put it live now"): `main` = `layers` at f905095, published on Replit
(deployment 7c40cea2). Live check (sandbox `tlens_live.js`, URL env): desktop Value in Real and X-ray, phone Access; the new colours
are in the live page; no page errors.

**Latest (5 Dec, night): the layer style, built on `layers` (not live).** Raed OK'd the page ("looks good, proceed"); built lens by lens,
screenshots after each (sandbox `tval.js`, `tacc.js`, `tlens.js` with LENS/H/STEPS env; shots come back through `image_paths`, saved
by the harness under /tmp/claude-tool-results/…/mcp-Higgsfield-blob-*.jpg, then copied to /home/claude/shots and sent).
- Palette: tabs Value ember, Light lemon, Growth violet; root groups --mkt ember, --move blue, --sun lemon, --qibla green, --grav violet,
  --neg coral, --vdn slate, --pls lavender (head.html :root).
- Value (acb55f8…c3dad9d): FLVC slate · sand · ember against Creek Harbour (sand, not gold); value tags, yield rings (ember above 5.56%,
  slate below, sand tick), the panel's area bars by class, DEMO pink; X-ray's grid follows the lens (Value asset, Living life, Growth
  pulse) and the asset grid takes the slate · sand · ember ramp round Creek Harbour's own cells (uRef); density and people left cyan/coral.
  Fixed a live bug: the island tower chips kept their dot in `_d`, which flTapAttr overwrote (now `_dot`).
- Access (7b00ecc, 3796cb5): walks light blue dashed, drive reach a deep-blue outline, drives mid blue; the Blue Line on the palette's
  blues; X-ray metro lines in three blues (MTC; MTB on Bones), RTA colours only as dots (MTH); flights and traffic blue (DEMO); the
  picked road white; the Blue Line countdown card `acc` (blue), not gold.
- Living (b863b30): FLK/FLKB/XPC one green (glyphs tell kinds apart); priorities breathe once when the lit kinds change (#gflt.br);
  Around you one green; Qibla green; Bones trees pale green.
- Light & air, Growth (01d9c66): sun lemon, pulsing (#sunm); wind silver; aircraft noise coral bands; Sunset / Sun on the glass cards
  `sun`; handover towers all lavender with the year written (FLYC); DEMO on supply and yield pink.
- Follow-ups (8a34c2e, 17fb8c1): the Life score card `life` (green); Living's X-ray shows the life grid (xgrid in V2LL.living); the
  sun's story point lemon, wind's silver; the supply wave header and the supply card bars lavender (`.v2b.gr`, 4503's year gold).
- Screenshots sent: Value, Access, Living (desktop, iPad, phone); Light & air and Growth (desktop, phone); Home (desktop). Starting a
  test at `#level-45` times out on the loader: start at Creek Harbour and use `STEPS=real,stop:level-45`.
- Raed's OK (5 Dec, 18:07) to my four suggestions, built (ad3177b, 62925ed): Bones water a pale neutral (0xaebccb); the price grid's
  span from the cells' spread within 3 km and brightness by class (slate dim, sand mid, ember bright); verdict words and fit dots
  strong bright · good light · thin slate · weak coral (VCOL), Timing Buy bright · Hold slate · Wait coral; the score card V2SC/V2SCC
  Asset ember, Life green, Pulse lavender, Alpha violet. Screenshots sent. tlens.js: Bones waits for `bn.built`; step `scores`.
- Next: Raed's review, then live only on his explicit go (`git push origin layers:main`, publish, live check).
- Open: Bones water is the stills' blue (0x2f6fc4) — asked Raed whether it should go neutral now that blue means movement. The score
  card (V2SC) keeps the Atlas brand colours (Asset blue, Pulse amber); X-ray's score bars follow the lens families.

**Latest (5 Dec, 14:55):** live (Raed: "yes"): `main` = `layers` at 7500645 (code 90ecf34), published (deployment 7c40cea2). Live
check in the sandbox (`tgvm_live.js`, URL=https://atlas-lens.replit.app/, desktop and phone): the Gravity mood enters, settles aligned
(align [0,0], north up), card, Creek close in with the 22 wells, compass, back to Real; the phone's fit 0.0059 px/m (the bigger map); no
page errors. The engine (scores with their confidence) went live with it. Next: Gravity over the years; restyle the other layers;
the real filter; Afile × Cfile.

**Then (5 Dec, 16:45):** Raed: "we need to develop the full visual communication layers as planned … for everything"; he chose
"layer style page first". The page: https://claude.ai/artifact/9dHjiEMSY4sgDJvL4AKCUe (Design canvas "Atlas Lens · Layer style").
It proposes: reserved meanings (gold 4503 · violet money in · slate below/leaving · coral decline/warning · pink DEMO tag · white halo
selected · cyan the instrument); one colour family per lens (Value ember, Access blue, Living green, Light & air lemon + silver, Growth
violet, Home gold) plus the instrument (cyan) and the ground (neutral); one job per shape and per movement; every layer (lens layers,
X-ray's 9, Bones' 9, the drawer's 39) with its colour, shape, movement and moods; what changes from today (8 items). Waiting for his OK;
then build Value → Access → Living → Light & air → Home, screenshots after each, live only on his go.
Open: the engine chat agreed (5 Dec) Market Atlas = Asset 45 / Pulse 30 / Alpha 25 and Personal = 70% Market + 30% Life, Gravity =
Mass 35 / Velocity 40 / Resistance 25 inside Alpha (capped 30%); the lens's engine.js still weighs Asset 35 · Life 30 · Pulse 20 ·
Alpha 15 (ENGW). Align when the `atlas-engine` module is ready (or sooner on his say).

**Latest (5 Dec, evening):** Gravity rebuilt as the fourth mood (Raed: "this should be a mood like X-ray and Bones … no map over map"),
on `layers` only, not live (2982f85; Gravity's colours from the start 867f66d, recording CDN f8417f30-ec94-4390-bcbb-96e95d987253.mp4). Sent: the four steps, desktop all Dubai and Creek close in, iPad, phone, and the recording
(CDN 113ee766-43bf-40a8-966b-a702c2f97b45.mp4, 6.4 s, 1120×700, photo → X-ray → straight down → up to all of Dubai). Then the clearer map and the bigger phone map
(90ecf34), screenshots sent. Next: live on his go; then Gravity over the years; restyle the other layers; the real filter; Afile × Cfile.

**Latest (5 Dec, afternoon, later):** Gravity is now a 2D map of all Dubai (Raed's ask), on `layers` only (0bbca77: the district
card in two columns; the scale fits its space, top left on a phone); screenshots sent (desktop, Creek close-in, iPad card, phone). Next after
his review: restyle the other layers in the same language; the real filter; Afile × Cfile. A fresh DLD export (to November) would lift
the district predictions' confidence: the Drive connector cannot download files over 10 MB (the 12 transaction parts are 40–47 MB).

**Latest (5 Dec, afternoon):** the engine core and Gravity are built on `layers` (not live), screenshots sent to Raed. Next, after
his review: restyle the other layers in the same visual language (one look per layer, no colour meaning two things), then the real
filter, then Afile × Cfile. Fix still open: none known.

**Latest (5 Dec, 10:35):** the real island data is **live** (Raed: "put it"): `main` = `layers` at d4c1360, published on Replit
(deployment 7c40cea2). Checked live with sandbox `tlive65.js`: desktop 22 island tower dots and the 4503 chip (2,334), the story point
"4503 · AED 2,100/ft² · value", the Home lens "4503 · value AED 3.26M" and "Gross yield 7.4%"; phone one dot (4503's tower); no page
errors. Still DEMO: other districts' changes and yields, the supply wave and handovers, Timing. Next data ideas: rents by tower (yields),
the island's measured plans (sizes by unit), places (76, 29 mapped) for the Living lens, real heights for Bones.

**Latest (4 Dec, 19:35):** Bones without white graphics is **live** (Raed: "oky better", then "Put it live"): `main` = `layers` at
b9c8799, published on Replit (deployment 7c40cea2). Checked live: the page serves the dark casings; sandbox `tlive62.js` (desktop,
Growth, Bones on): the height tag and the station plates are dark, no page errors.

**Latest (4 Dec, 18:45):** the quieter map, focus mode and the smarter tools are **live** (Raed: "pu ti" = put it): `main` =
`layers` at 1aa8b94, published on Replit (deployment 7c40cea2). Checked on the live site from the sandbox with `tlive60.js`
(desktop, iPad Pro 11 landscape, phone): new build served; Real tools = compass, + / −, 4503, measure, focus (phone: compass,
+ / −, 4503); two place tags and one edge pointer on desktop; value chips; two gauges; focus folds both columns (716 → 1368 px)
and back; the iPad opens with the 4503 column folded (842 px film); no page errors. Next ideas Raed has seen but not ordered:
a shorter "On the map" card (explanations behind an "i"), lens dots and a one-time swipe hint under the four numbers, one-line
numbers on iPad; still open from the audit: compression, test scripts into the repo, lock the Mapbox key to the site's address.

**Latest (4 Dec, 15:30):** glass, folding cards, touch, the corner map and the map tools are **live** (Raed: "ok" to "put it"):
`main` = `layers` at 7623bff, published on Replit (deployment 7c40cea2). Checked on the live site from the sandbox with
`tlive55.js` (desktop, iPad Pro 11 landscape, phone `?lens=home`): new build served, glass, 7 fold buttons, edge tabs, tool bar,
corner map, no sun bar, a card folds to its line, folding the 4503 column widens the film (716 → 1052 px desktop, 542 → 842 iPad),
the Home tab in view on the phone, no page errors. Before that: tested in the sandbox on desktop 1440, iPad 1194 and 1080
landscape, iPad portrait and phone (fold, summaries, swipes, pinch, map-point taps; cut-text audit: only the known phone header
end). Still open from the audit: compression (Replit static → small Node server, uses Replit credit), test scripts into the
repo, lock the Mapbox key to the site's address. Touch gestures were tested with simulated touch, not on a real iPad.

**Earlier (4 Dec, 13:15):** the corner map and the map tools were built on `layers` and shown to Raed (live since 15:30 with the
glass work).

**Latest (4 Dec, 12:35):** speed and text from the audit (Raed: "yes", then "put it") are **live**: `main` = fc17638, published
on Replit (deployment 7c40cea2), checked on the live site with sandbox `tlive43.js` (desktop and phone: the new header line and
tile labels, no page errors). Small open nit: on a phone a `?lens=home` link opens with the lens tabs scrolled to the start (the
Home tab is off-screen until you swipe). Speed: the reverse film `vout` loads `preload="metadata"` and is warmed
by `warmOut()` 4 s after ready or on the first move (app.js); measured on the real CDN bytes (sandbox `tspeed.js <file> desk`,
`NOROUTE=1`): the first seconds after ready fetch 24.5 MB instead of 39.9 MB on desktop (phones get the 7 MB films). Text: the
new screen's 8–10.5 px text is now 10–12 px; text under 11 px went from 77% to 11% on desktop and 93% to 1% on a phone. A fit
pass then fixed what the bigger text cut: tile labels `.07em` and tile lines untracked (1440 wide), DEMO moved into tile labels
(`Handovers · DEMO`, `Gross yield · DEMO`), the header line drops "Layer" (`District · 2/7 · …`), metro, eight-homes and verdict
lines wrap, `.v2calc`/`.v2demo` never shrink, the trend's 2022 shows, the top-right buttons size to fit. Sandbox `tovf.js <tag>
desk|phone <file>` lists cut or spilling text per lens (`SHOT=1` also shoots); left on purpose: the phone header line's end, a
2 px spill of "10.0" in the score parts, the sun bar's "Now". Still open: compression needs the Replit deployment moved from
static to a small Node server (Replit Agent, uses Replit credit; page 0.98 MB → 0.37 MB gzip) — ask Raed; test scripts into the
repo; lock the Mapbox key to the site's address.

**Latest (4 Dec, 11:30):** the new screen is the site for everyone (Raed: "yes"): `LK2` and `BN_GATE` are now on unless the
address has `?classic` (the old lens, kept as a fallback). Old `?bones` links still open the new screen. The six lenses are live with
it. `main` = `layers` at 4d6a14e, published on Replit. `tools/check.js` dry-runs both screens. Sandbox test of the switch: `tflip.js
<file> [live]` (no query, `?classic`, `?lens=living` on a phone, an old `?bones` link). Still open from the audit: compression and
caching in the Replit server (`serve.mjs` sends 0.96 MB uncompressed, `no-store`), text under 11 px, test scripts into the repo,
lock the Mapbox key to the site's address in the Mapbox account.

**Latest (4 Dec, morning):** the map-layer kit, all 5 steps (grammar and places, shared collision and groups, price dots and
yield gauges, supply wave and Blue Line, tap cards), is live behind `?bones`: Raed's "yes allive" after the step 5 screenshots.
`main` = `layers` at 7aea61f, published on Replit (deployment 7c40cea2). Checked live from the sandbox: without `?bones` the
public lens is unchanged (no `lk2`, no new parts, classic panels, no page errors; `tv2live.js`); with `?bones` real clicks open the
cards (`tcardlive.js` = tcard.js on the live URL: group, fan out, a fanned place, Esc keeps the free camera, a lit place and its
route; investor value tag, gauge, station, site; family phone story card), no page errors. Next: Raed's call.

**Latest (2 Dec, night):** Raed rejected the first live Bones (night scene, low detail, no layers). Bones is now hidden on the live site (`?bones` opens it) and rebuilt on `bones` (see the Bones section): always white, detail, layers. Raed saw the screenshots and said "yes" to putting it on the live site behind `?bones` (atlas-lens.replit.app/?bones) so he can try it; public once he approves. The tower-naming step is part of the Projects layer.

Before that: X-ray is live (Raed: "Ignore the second Burj, and proceed"): steps 1–4 merged to `main`, `live3d`, `film4503` and published on Replit after the 4503 film test (desktop and phone, every stop and move, no errors) and the X-ray tests. Old vs new left out (Raed: B). The second-Burj re-shoot is dropped. Check the live site with `tools/test/txlive.js` (also prints whether Mapbox live traffic loaded). Before that, X-ray step 3 — day bar, sun and shade, lights at night, sun hours on tap — on `xray`; shown to Raed; not live. Step 2 (the living map: free camera, tap for data, OSM layers, data grid with scores, live wind) was shown the same morning. Step 1 (the look) was shown the evening before. Still waiting for his go on the film fixes from the same evening: re-shoot the turn to the view to remove the second, fake Burj on the right (≈95 credits, up to ≈190 with a middle keyframe), tags moving with the picture in the new moves (0), colour match of the level-45 blend (0), optional re-shoot of the push (≈95).

Before that: the film to home 4503 is live (Raed: "go", 1 Dec 2026). `film4503`, `live3d` and `main` are level; published on Replit. Tested on desktop and phone (`tools/test/t4503.js a desk|phone`: every stop, a frame inside each new move, the roadmap), no errors. Open: the quarter-second background morph in the push to level 45 (redo ≈95 credits if Raed wants it).

Before that: one-look step 1 (Tower view) on `one-look`; superseded by the one-film direction.

Earlier the same day:

Everything above is live and tested on desktop and phone with no errors. Nothing is pending. Ideas Raed has seen but not ordered: re-render the aerial time-lapse, Full HD clips, more stations or dates, a stitched showreel of the clips for social.

**Forward and Success take turns; Success in Projects (7 Dec), live at 7dc372f (Raed "yes").** Raed picked "Cleaner film" and "Success in Projects".
- filters.js flToggle: switching Success on turns Forward off, and Forward on turns Success off (one engine layer at a time on the film and city map).
- Projects: each row (Creek Island projects, a project's buildings, Business Bay / JVC) carries a CS chip (`csChip` in eng2.js, coloured by CSC). Sorted by In profit, the right number becomes the % and the chip gives the deal count; rows under 30 deals (`CSFEW`) sort last and say "few". A project's buildings now have a Sort row too (Market Atlas, Rating, In profit). Island projects carry `csd` (deals).
- 4 Business Bay/JVC keys have no name: they show "Unnamed · DLD project N" instead of the key.
- Test: tools/test/tcs.js (desk + phone, no page errors).
- No-photo thumbnails (Business Bay / JVC Projects rows) now read as small maps, not charts: water (blue), big roads, dashed community lines, dots for every scored building, the ring for this one, and the area's name. Geometry is the city map's OSM file clipped in the sandbox (tools/photos/pjgeo.json, embedded as `V2PJG` in shell.js); the frame drops stray points (one Business Bay key sits outside and its ring clamps to the edge). Live at 7dc372f.

**Engine track record, muted low-confidence calls, verdict slot (7 Dec), live at de1e763 (9 Dec, Raed "Yes"; the verdict slot shows nothing until the engine writes `verdict_en`).** Raed: "do them all" (after my review: back-test, one-line verdict, mute BUY).
- Correction: the engine IS back-tested (its health report, Atlas project `claude/atlas-engine-health.md`): Forward rank 0.256 (2017–2025, 9 of 9 years, top tenth beat bottom tenth by 8.1 pts, bands held 57%); learned Timing Buy − Wait 10.3 pts; Rating below its bar (−0.148); Gravity failed. Only the Lens's own district gravity (lens-gravity 0.1) is untested.
- `data/engine/engine-accuracy.json`: those results copied as written (the Lens computes nothing); `ENG2ACC` / `eng2LoadAcc` load it, `eng2Track(sk,area)` writes the list's "Track record" line by sort (Forward, Rating/Market Atlas, In profit); the card's Forward section carries it too; the Gravity card has an "Engine's test" row.
- `eng2Tm`: Buy/Hold/Wait outlined with "low conf" when forward confidence < 40, dashed "pending" under 20 (the engine's display rule); the Forward number dims (`.v2pv.lc`); the film's Timing tag goes outlined; 4503's Timing tile and card say low confidence. Most calls are low confidence today (only 3 Buys of 89 have ≥ 40%).
- Verdict: `eng2Vd(p)` shows `verdict_en` / `verdict_ar` as the row line and first in the card, when the engine writes them. Not there yet: the ask is in `ENGINE-ASKS.md` (the Atlas project was full, so it lives here). Raed passes it to the engine chat.
- Test: tools/test/ttr.js (injects a TEST verdict to see where it shows).

**Engine run of 9 Dec in the Lens (data to 30 Nov 2026), live at ee15dc4 (9 Dec, Raed "yes").** Raed: "the engine has finished".
- The engine now lives in `RAADZOUBI/atlas-engine`; its `publish` step copies the app's files + `engine-manifest.json` into `data/engine/` (checked: same version, same data date, not empty). Run here with the engine's own `publish.py` and `engine.yaml` (the full CLI needs lightgbm; publish alone does not). Keys unchanged (79 / 142 / 247); new fields: `verdict_en`, `verdict_ar`, `verdict_flags`, `developer_name`, `developer_registered`, `developer_licence_expiry` (developer not shown yet).
- NB: data files are read from GitHub raw `main` at runtime, so pushing `data/engine/` to `main` puts the new scores live without a Replit publish. Keep engine data on `layers` until Raed says live.
- Lens: verdicts on rows and cards (Projects, Forward list) in English or Arabic (follows the note's language switch, `V2.nl`); dates and version from `engine-manifest.json` (`ENG2MAN`, `eng2Date`); the track record adds the engine's half-way live check (20 May → 30 Nov: right order 0.162, Buy +0.8 pts vs area, Wait −0.2 — much weaker than the back-test so far); the fair-price line gives its window (Business Bay now 10.9%).

**Map first, step 1 (10 Dec), live at 6974610 (Raed: "yes, put it live").** Raed: "replace the current map with the map from the 3D Blender map chat" → "keep the video as case study optional tour; for the rest of the map use the Mapbox 3D map" → "Yes, and I will build the map in the map chat".
- Plan: 1) Mapbox 3D as the base + new navigation (this step); 2) the Blender Creek Island model inside the Mapbox map (three.js custom layer at real coordinates, replacing Mapbox's buildings there; the island is built in the 3D map chat, which should publish its files into this repo on `layers`); 3) the Lens layers on the 3D buildings (engine keys are in the model).
- `MAP3D` (app.js): the live map (`src/live.js`, which already existed behind the old Live switch) is on by default for stops 0–2 (`LTOP`); `?film` keeps the film first. Deeper stops (tower → view) are the film.
- Tool bar on the map (`liveNavDo` in live.js; `v2Nav` / `v2NavDo` in shell.js, `mapNav()`): + / − zoom one level, tilt ±12°, turn ±15°, north up, 2D / 3D, re-centre (the home button: back to this level), spin; Hand and Rotate hidden (Mapbox's own drag / right-drag / pinch / two-finger tilt). Level scale City / District / Project (`data-nvl`, `go(j)`); on phone it sits on the map's top edge (`#v2lvl`) with the case button, and the long live note is hidden.
- Case study tour (`caseTour` / `caseEnd` in live.js, `CASE`): plays the 4503 film from Dubai (LIVE.on off, not saved), note `#v2case` with "Back to the map" (jumps to the nearest map level).
- Test: `tools/test/tmap.js` sets `window.MB_STYLE` to a keyless style (Esri World Imagery + OpenFreeMap buildings), so it never uses the production token; the real look (Mapbox Standard Satellite at dawn, 3D buildings, Creek Waters towers) shows only on the live site. Flights are slow under swiftshader, not in a real browser. Never launch Chromium with `--disable-accelerated-2d-canvas` for map tests: in a phone layout it makes the map's WebGL draw black (the cause of black phone shots on 10 Dec). Tested desktop + phone, no page errors (layers 6dda8ec).

**Map first, step 2 (10 Dec), live at abdf9c9 (Raed: "ok"; merged with main's Desk and engine work first).** The 3D map chat published the Creek Island pack at 99b7d5d (`data/3d/creek-island/`: island.glb 5.0 MB meshopt, island_full.glb 9.3 MB, today.glb, outline.geojson, pack.json v1.0.0; 3D-PACK.md). Its frame is the 3D world's (x east, y up, z south, metres), anchor lat 25.2058 lon 55.3455, ground at y = 0.
- `ISL` / `islLoad` (live.js): once the towers' three.js layer is up and the map is at the district or closer (zoom ≥ 12.5), GLTFLoader + MeshoptDecoder (three r170 addons) load `island.glb` (relative URL, else GitHub main: `islUrl`) into `L3.scene` at the anchor, 0.12 m up. The pack's CW1-T, CW2-T and their podiums are hidden (`ISLSKIP`): the Lens's own Creek Waters models stay, on the time rail. island_full.glb is not loaded yet (21.6 M triangles).
- The map's own buildings on the island are flattened: `islHideBld` tests each streets `building` feature's centre against the pack outline and sets feature state `hide` (the `bld` layer's height and base read it).
- Tap: `islPick` raycasts the model with the layer's camera; `islSelect` draws a gold box and fills `#bchip` (name, floors, height, Forward, Timing, % in profit, "Open its card" → `islOpen`: the building in its project's Projects list).
- Test: `tools/test/tisl.js` (keyless style with a `streets` source = OpenFreeMap and a `bld` layer; `window.MB_TEST` runs the three.js layer without the token).
- Taps (fix): the map's tap layers can't tell depth (the Creek Waters `cw-proxy` extrusions caught taps meant for island buildings in front), so with the island up `l3Pick` raycasts the whole towers' scene and the nearest hit decides: an island building → chip; the Lens's Creek Waters → `twinOpen` as before.
- Open item: names differ for Address Harbour Point's towers (pack v3 says the tapped tower is "Tower 2"; the Lens's key table and card say "Tower 1"), the swap the 3D chat flagged in creek-island-3d-map-v3.md §4 for the engine to check against DLD.
- Tested desktop + phone (`tisl.js`), no page errors (layers 67b7381).

**Map first, step 3 (10 Dec), live at 7be9eba (Raed: "yes").** Raed: "oky" to "the Lens layers (Forward, Success, Handover) sitting on the 3D buildings themselves".
- `islTint` (live.js), called from `liveTowerSync`: the active layer colours the island's buildings (`islTintMode` reads `flPlan()`: Success wins over Forward, as on the dots). Success: `CSC` of `cs_successful_pct`; Forward: `forward_vs_area_pct` > 0.5 violet #8b5cf6, < −0.5 slate #475569 (deeper than the dots' #94a3b8: the sunlit towers wash pale shades to white), else a lit white #f1f5f9. Strength: Success .9 (.7 under `CSFEW` deals); Forward 1 / .85 / .7 for confidence ≥ 40 / 20–40 / < 20. Buildings with nothing to say: dark #0f141a at .8.
- How: one cloned material per (material, colour), mixed in sRGB (in linear light a slate or white wash vanishes), turned to clay (metalness 0, roughness ≥ .7, no transmission, env .35) so glass reflections don't drown the colour. Off: each mesh's own material back (`userData.m0`); old clones disposed.
- The rings stand on the pack's measured roof heights (`k.h = height_m` in `islLoad`).
- Handover is not on the buildings: the island's towers are handed over; Handover shows sites off the island.
- Test: `tools/test/tlay.js` (Growth lens: Forward → Success → off; shots after the map is idle + 6 s). All the map tests now abort `api.mapbox.com/map-sessions|events` and `events.mapbox.com`: Mapbox's sign-in check answered 401 to the placeholder token at random and then the map drew black (not a Lens bug; the live site has the real token). Desktop: Forward 48 buildings, Success 54, off 0, no page errors.

**Creek Waters taps stay on the map (10 Dec), live at 216b2c9 (Raed: "yes").** Raed (screenshot of the old model): "this is the old lens !!" → chose "Stay on the new map".
- Cause: tapping Creek Waters 1 / 2 on the live map called `twinOpen` (the 1 Dec 3D model, `twin.js` + `lens3d.js`, with its own rail and panels).
- Now `mapTwSel(id,pt)` (live.js): gold box (`selBox`) round the tower's model and the chip (`chipAt`): name, floors, built (`progTxt`), handover, Forward / Timing / % in profit (engine keys `TWEK`: CW2 = home 4503's ATL-B-thrr7kzmu, CW1 ATL-B-thrr7mp9b). Buttons: "Open home 4503" (CW2: the 4503 tab) or "Open its card" (CW1: its Projects row, `islOpen`) via `mapTwCard`; "Floors and homes · 3D model" opens the old model (its only door now; `#world` and `#twinB` stay hidden in ONE mode).
- NB names: twin.js already has `twSelect`, `twCard`, and lens3d.js `l3Box`; function declarations share one scope, so the later one silently wins.
- Test: `tools/test/ttw.js` (taps where `__lens.pickAt` agrees the tower is in front). Desktop and phone: chip, cards, old model only from its button, no page errors. On the phone at the district view CW1 stands behind CW2.

**Map first in liquid glass (10 Dec), live (Raed: "Yes").** Raed (phone shot): "This need much enhance a better design! Bigger screen, slide bar for the data, better navigation tools! Transparent glass liquid style" → chose a bottom sheet you drag up, and all three screens.
- `body.lq` (shell.js `lqInit`, on unless `?classic`). Styles at the end of head.html.
- Glass: lighter, rounder (18 px cards, pill buttons and chips), no corner ticks, a sheen at the top edge (`--lqs`); `--gl1/--gl2/--glf/--glbt` retuned (brightness .66 so text reads over bright desert); small print `--v2n` lighter.
- Map tools: one glass capsule (`#v2nav`), round-cornered keys, the compass round.
- Phone and portrait (incl. an upright iPad): `#stage` and `#v2co` fixed full screen (z −2 in `#app`, which is `isolation:isolate`); `#app` starts a peek (`--peek` 176 px) above the time rail, so the sheet is the page's own scroll (a drag on the sheet scrolls, a drag on the map moves the map; `#app` is pointer-events none, its children auto). `#v2sheet` is the glass behind the flow (z −1) with the grabber `#v2grab` (peek ↔ half). Heading and the four numbers first (they swipe sideways: the lens swipe on `#v2kp` is off here, `lqPhone()`); `body.sheetup` hides the map tools and shows `#v2band` behind the top controls. `measure()`: the lens window runs from under the level scale to the sheet's peek.
- Test: `tools/test/tlq.js <tag> desk|phone|ipadp|ipadl <file>` (peek, half, pulled up). Desktop, iPad and phone: no page errors.
- Not tested on a real iPhone: Safari's blur under a stacking context (`isolation`) may differ; the sheet's fallback tint keeps text readable.

**Map speed (10 Dec), live (Raed: "Yes"; merged main's Desk trial month first).** Raed: "the map is so slow and keep glitching, and the rendering is ugly and not like the 3d chat map". His screenshot's flat pale and grey patches were map tiles that had not loaded yet (steep City view to the horizon). He chose: speed first, then District and Project in the 3D chat's own renderer (a viewer pack from the map chat, prompt given 10 Dec).
- Blur budget: only the big glass pieces blur (cards, numbers, sheet, tool capsule, time rail); buttons, chips, tags and notes take a tinted fill; blur 16 px. Visible blurred elements on desktop: 19 (it was 143 in the page, about 50 on screen).
- `livePR()`: the map draws at most 1.5 px per CSS px on a big screen, 2 on a phone (Mapbox `pixelRatio`).
- `liveShade()`: the city's buildings (`bld`) cast shadows and get ambient occlusion only from zoom 15.5.
- `poseCap()` in `setPose`: above 1.4 km the camera tilts less (60° above 3.2 km), swinging round the same ground point; free hands get the same limit (`setMaxPitch` from `PCAP` + 3° on zoom). City now pitch 69 at 2.2 km (was 72), District unchanged (74 at 450 m).
- `lensFrame()` (app.js): the lens's tags and callouts draw in the map's own `render` event as well as the frame loop, so they no longer trail the map by a frame.
- Test: tspeed (sandbox only): City and District, no page errors. The sandbox has no GPU, so frame rates there say nothing; Raed's own screen is the judge.

**Full 3D city and the moods on the live map (11 Dec), live (Raed: "push it with the update").** Raed: "xray, bones, gravity is not working on the new map !! and yes do the full 3d city"; chose "all moods on the 3D city"; "keep gravity 2d".
- Base map: Mapbox Standard (the 3D city) by default; `?map=sat` keeps the satellite photo. The city's buildings are ours (`bld` from mapbox-streets-v8, Standard's own `show3dBuildings:false`) so they take the moods' colours and step aside on the island; Standard keeps landmarks and trees; `isl-clip` (clip layer, models) keeps its trees and landmarks off the island.
- `src/livemood.js` (`LMD` state; `lmSet(m)` from the mood buttons, X/B/G keys, `gvToggle` on the live map):
  - Real: `lightPreset()` (day), default theme. Bones: day, `monochrome`, `bld` near-white, our scene white clay (`lmWhite`, `lmWhiteOf`; `islTint` uses white as the base, layer tints still show). X-ray: `night`, `monochrome`, `bld` dark blue with a little glow, `l3Light` dims our scene, and X-ray's data as map layers (`lxBuild` from `XMAP_URL`: data grid hexes as columns (`lxGrid`, the same cells and metrics as `xmGrid`), roads, live traffic (mapbox-traffic-v1), metro and stations, daily life, communities), each following its X-ray switch in the Layers panel (`lxVis` on every lens render).
  - Gravity: 2D. `lgvIn`: Gravity's view of all Dubai (`gvFit`), the map camera tweens to straight down, north up over it (`lgvPose`), then gdx.js's own map fades over it and takes the input (as over the film); `lgvOut` fades it and brings the camera back to where it was. `GV.lv` marks the live path; `gvStep` hands the way up and down to `lgvStep`.
  - Leaving the live map (case study, the old model) resets the mood (`lmReset` from `main`).
- Deeper glass on the light map (`body.mlight`).
- Test: `tools/test/tmood.js` (keyless test map, so Standard's night and monochrome are not in its shots): Real → X-ray (6 layers on in Value) → Bones → Gravity (pitch 0, bearing 0, zoom 9.6, its map on) → Real (camera back), no page errors.
- Names: `LM` was taken (lens3d.js); `GV` is not yet defined when the shell first draws (guard with `GV&&`).
