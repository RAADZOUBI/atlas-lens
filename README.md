# Atlas Lens

**Picking this up in a new chat? Read [HANDOFF.md](HANDOFF.md) first.**

An intelligence lens over one photographic flight into Creek Waters 2, Dubai Creek Harbour, ending inside home 4503 (level 45).
Seven stops: Dubai → Creek Harbour → Creek Waters 2 → The tower → Level 45 → Home 4503 → The view. One question per stop; a roadmap screen for the pitch.

Numbers tagged **DEMO** are design placeholders, not engine output.

## Run

It is a static site. Serve the folder from any web server and open `index.html`.
On Replit, deploy it as a static site with the repo root as the public folder.

Live 3D (the real city under the lens) needs a Mapbox public token. It is not stored in this repo:
the page has the placeholder `%%MAPBOX_TOKEN%%`, which the host replaces with the `MAPBOX_TOKEN` secret
when it serves the page. Live 3D only works when the page is opened from a web address, not as a file.

## Build

`index.html` is generated. Edit the files in `src/`, then run:

```
python3 build.py
node tools/check.js
```

`tools/test/` holds the browser tests (Playwright, run in the Higgsfield sandbox; see HANDOFF.md).

## Files

| File | What it holds |
|---|---|
| `src/head.html` | Markup and styles |
| `src/data.js` | Camera path, map, buildings, points of interest |
| `src/intel.js` | Layers, sources, presets |
| `src/demo.js` | Demo data (tagged DEMO) |
| `src/charts.js` | Chart kit |
| `src/live.js` | Live 3D: Mapbox satellite at dawn with the lens's full HUD, and Creek Waters 1 and 2 as the 3D world's tower models growing on the time rail; add `?map=std` for the bright Mapbox Standard city with 3D landmarks |
| `src/twin.js` | The 3D world: both towers, every floor, homes, graphic layers, the Build layer, and Photo mode (AI renders of the model at Jan 2025, Nov 2026 and handover, laid exactly over it; hosted on the Higgsfield CDN) |
| `src/app.js` | Lens engine: film, overlays, time rail, buyer lenses |
| `src/lens3d.js` | The 3D model as the third world under the lens: its rail stops, panel, layers and HUD drawn by the lens |

The film streams from the Higgsfield CDN: 1080p on desktop, 540p on phones.
