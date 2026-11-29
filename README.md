# Atlas Lens

An intelligence lens over a flight into Creek Waters 2, Dubai Creek Harbour, ending in unit B203.
Six levels: Dubai → Creek Harbour → Creek Waters 2 → Creekside Park → Unit B203 → Living room.

Numbers tagged **DEMO** are design placeholders, not engine output.

## Run

It is a static site. Serve the folder from any web server and open `index.html`.
On Replit, deploy it as a static site with the repo root as the public folder.

## Build

`index.html` is generated. Edit the files in `src/`, then run:

```
python3 build.py
```

## Files

| File | What it holds |
|---|---|
| `src/head.html` | Markup and styles |
| `src/data.js` | Camera path, map, buildings, points of interest |
| `src/intel.js` | Layers, sources, presets |
| `src/demo.js` | Demo data (tagged DEMO) |
| `src/charts.js` | Chart kit |
| `src/app.js` | Lens engine: film, overlays, time rail, buyer lenses |

The film streams from the Higgsfield CDN: 1080p on desktop, 540p on phones.
