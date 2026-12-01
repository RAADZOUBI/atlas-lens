# Atlas Lens — handoff

Read this first in a new chat. It says what is built, how to work on it, and where we stopped.
Last updated: 1 Dec 2026.

## Where things live

| What | Where |
|---|---|
| Live site | https://atlas-lens.replit.app |
| Code | GitHub `RAADZOUBI/atlas-lens` — `main` is what is live, `live3d` is the working branch (keep them level). **`one-look`** holds the one-app rebuild (see below), not live until Raed approves |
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

How they were made (repeat this for new ones):
- **Photo:** Image 1 = the clean 3D frame (fixes camera and geometry: "keep exactly the camera, framing and every building; do not add, remove or move any"); Image 2 = the Nov 2026 aerial photo, so light and surroundings match across dates. Describe the towers' state for the date. GPT Image 2.6 kept geometry; Seedream added buildings.
- **Time-lapse:** start = the station's Jan 2025 photo, end = its Handover photo, "locked-off camera, does not move". Same viewpoint at both ends or it cuts.
- **Camera move:** one start photo only and a described move. Two far-apart viewpoints as start + end make a jump cut.
- Costs: photo 2 credits; clip 720p 35, 1080p 80; a 480p test 15 — but turning a test into a final costs 80, so render finals fresh.

## Known issues and open items

- Aerial time-lapse: around 3–4 s the crowns appear as dark blocks lowered onto the towers (AI quirk). Re-render: 35 credits.
- Clips are 720p: a little soft full-screen on a laptop.
- Time-lapses play forward only; going back fades.
- The AI does not keep the exact floor count, so a floor band can sit a floor or so off on the photo.
- Photos exist only for those three stations and three dates; moving the camera or the Build timeline returns to 3D.
- On satellite the landmarks (Burj Khalifa…) are plain blocks; `?map=std` has the 3D landmark models.

## Where we stopped (1 Dec 2026)

**Latest:** one-look step 1 (Tower view) built and tested on `one-look`, desktop and phone, no errors; screenshots sent to Raed next to the lens. Waiting for his approval and the story-home decision. `main` (live) is unchanged.

Earlier the same day:

Everything above is live and tested on desktop and phone with no errors. Nothing is pending. Ideas Raed has seen but not ordered: re-render the aerial time-lapse, Full HD clips, more stations or dates, a stitched showreel of the clips for social.
