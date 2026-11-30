# Atlas Lens

An intelligence lens over a flight into Creek Waters 2, Dubai Creek Harbour, ending in unit B203.
Six levels: Dubai → Creek Harbour → Creek Waters 2 → Creekside Park → Unit B203 → Living room.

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
```

## Files

| File | What it holds |
|---|---|
| `src/head.html` | Markup and styles |
| `src/data.js` | Camera path, map, buildings, points of interest |
| `src/intel.js` | Layers, sources, presets |
| `src/demo.js` | Demo data (tagged DEMO) |
| `src/charts.js` | Chart kit |
| `src/live.js` | Live 3D: Mapbox Standard in daylight (Dubai's landmarks in 3D) with Creek Waters 1 and 2 in blue glass; add `?map=sat` for the satellite city |
| `src/twin.js` | The 3D world: both towers, every floor, homes, graphic layers |
| `src/app.js` | Lens engine: film, overlays, time rail, buyer lenses |

The film streams from the Higgsfield CDN: 1080p on desktop, 540p on phones.
