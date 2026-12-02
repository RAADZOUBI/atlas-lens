# Bones data: Creek Island in detail

How `bones.json` (the Bones mood's island model, served from the CDN, `BONES_URL` in `src/bones.js`) is made.
Run in a Python 3 box with internet (the Higgsfield sandbox was used): `pip install shapely mapbox-earcut numpy pillow`.

1. `q.overpass`: the OpenStreetMap query for the island's box. Post it to Overpass and save the answer as `raw.json`.
2. `proc.py`: raw.json → `island_osm.json` (east/north metres from the lens origin, LAT0 25.20985, LON0 55.34825).
3. `prep.py`: island_osm.json + the lens's radar boxes (`BLD` in index.html, path at the top of the script) → `island_geo.json`:
   land from the coastline, roads by width, parks, piers, bridges, buildings with heights, trees. Creek Waters 1 and 2 are cut out
   (the lens draws them from its own model). Also writes `prev_plan.png`, a plan to check by eye.
4. `bones_data.py`: island_geo.json → `bones.json` (v2): ground layers that do not overlap, buildings `[h, min_h, est, name, rings…]`,
   radar boxes where OpenStreetMap has no building, tree points. Upload it to the CDN and point `BONES_URL` at it.

Heights: `est` 0 = mapped in OpenStreetMap, 1 = from the lens radar, 2 = estimated from the building type (the lens marks these ESTIMATE),
3 = a radar box added where OpenStreetMap has nothing. Source line in the lens: OpenStreetMap contributors (ODbL).
