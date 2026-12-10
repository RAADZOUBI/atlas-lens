# 3D pack: Creek Island

The Creek Island model from the Atlas 3D map chat, for the Lens's live Mapbox 3D map (step 2: the model inside the map).

- **Folder:** `data/3d/creek-island/`
- **Version:** 1.0.0, 10 Dec 2026
- **Source:** `creek_island_district15.blend` (exported 6 Dec 2026). The towers' current build state comes from the stage 5 "today" export.

## What's in it

| File | What it is | Size |
|---|---|---|
| `island.glb` | The whole island, light enough for phones: 79 buildings, ground, quays and water edges, roads and paths, parks, landmarks and trees. About 1.2 million triangles. | 5.0 MB |
| `island_full.glb` | The detailed version, to load only when zoomed in close. It adds all shrubs, full-detail trees, balcony planters, kerbs, street furniture, shop signs and entrance canopies. About 21.6 million triangles (most of them instanced trees). | 9.3 MB |
| `today.glb` | Creek Waters 1 and 2 towers as built today: the glazed part, the unclad frame and the crane. | 27 KB |
| `outline.geojson` | The island's outline in lon/lat. Hide the base map's own buildings inside it. | 6 KB |
| `pack.json` | The manifest: version, anchor, axes, files (bytes, sha256), and one row per building. | |

**Format**
- The GLBs use meshopt compression (`EXT_meshopt_compression`) with `KHR_mesh_quantization`.
- Load them with three.js `GLTFLoader` plus `MeshoptDecoder`. All three load in three.js r170.
- Only the trees have textures: WebP (`EXT_texture_webp`), 512 px at most, 256 px in `island.glb`.
- There is no Draco and no KTX2.
- Materials are plain colours. The viewer's ground textures are added at runtime and are not in the pack.

**Nodes**
- `creek-island` is the root.
- `creek-island/buildings/<model_id>`: one node per building, named with its `model_id` (`CW2-T`, `PAL-T`, …).
  - Its extras are the viewer's node extras: `engine_key`, `dld_project_no`, `dld_plot_no`, `dld_building_no`, `dld_sales_2006_jul2026`, `engine_note`.
  - The register fields are there too: `name`, `project`, `floors`, `height_m`, `centroid_lat`, `centroid_lon`, completion and the 2026 prices.
  - Everything that belongs to the building (body, facade, crown, podium decks, planters) is under that node.
- `creek-island/ground`: land, quays and water edges, roads, paths, promenades, and the island ends of the bridges (cut 120 m out; the map has the rest).
- `creek-island/park`: parks, gardens, beach, landmarks and trees.
- `creek-island/street`: street furniture, shop signs and entrance canopies (`island_full.glb` only).
- `today.glb` has the nodes `CW1-T` and `CW2-T`, with the same extras and `state: "today (under construction)"`.

## Placing it on the map

- **Units:** real-world metres.
- **Axes:** glTF, y up. x points east, y up, z south.
- **Anchor:** the model origin is lat 25.2058, lon 55.3455, at island ground level (y = 0).
  - The model's creek water is at y = −2, so the island ground is about 2 m above sea level.
  - With Mapbox terrain off, place the origin at altitude 0. With terrain on, use `map.queryTerrainElevation([55.3455, 25.2058])`.
- **Mapbox custom layer** (same matrix as Mapbox's "add a 3D model" example):
  `mc = MercatorCoordinate.fromLngLat([55.3455, 25.2058], alt)`, `s = mc.meterInMercatorCoordinateUnits()`.
  The model matrix is translate(mc) · scale(s, −s, s) · rotateX(π/2).
- **Model point to lon/lat:** `lon = 55.3455 + x / 100,720.088`, `lat = 25.2058 − z / 110,775.944`. The exact factors are in `pack.json` → `axes`.
- **Today's state:** hide `CW1-T` and `CW2-T` in `island.glb` and add `today.glb`, with the same anchor and matrix.

## Checked before publishing (10 Dec 2026)

- Each GLB loads in three.js r170 (`GLTFLoader` + `MeshoptDecoder`) with no errors. Each has all 79 buildings with their `engine_key` (today.glb: 2).
- Building positions:
  - Every building's model centre is within 0.01 m of its `centroid_lat`/`centroid_lon` for the towers, and within 10 m for podiums (their canopies and decks widen the box).
  - All 72 centroids with an OpenStreetMap outline fall inside that outline. The other 7 buildings were traced from imagery.
  - Every building's engine key point (geohash-9) is within 55 m of its centroid.
- Ground sits at y = 0 for every building.

## How to update it

1. Export the new files into the same folder, with the same file names.
2. Keep the node names (`model_id`) and the extras keys unchanged, so the Lens's links still work.
3. Rebuild `pack.json`: bump `version`, set `date`, and refresh `files` (bytes and sha256) and the `buildings` rows.
4. Add a line to the version list below.
5. Push to `layers` only. `main` is the live site.

**Versions**
- 1.0.0 (10 Dec 2026): first pack.
