# Atlas Lens — the look (the rulebook)

Approved by Raed on 1 Dec 2026: the lens (film + HUD) is the only look. Everything new is built inside it.
Check every screen against this page before it is shown or published.

## One app

- **The lens is the app.** Film, Live 3D and the 3D model are *worlds under the lens*, never separate screens.
- **One set of controls**, always the lens's own: top bar (ATLAS · DEMO DATA · world switch · clock), compass tape,
  layers panel, radar, telemetry, level rail + time rail, intel panel, data cards.
  No view gets its own bars, tabs, cards or floating panels.
- **One level rail.** Deeper places (tower, floor, home) are more stops on the same rail, not tabs.
- **One story home** everywhere (open decision: B203 or 4503).

## Colour (CSS variables in `src/head.html`)

| Var | Hex | Use |
|---|---|---|
| `--bg` | `#03060b` | page, loading |
| `--ink` / `--mute` / `--dim` | `#eef3fa` / `#a9b5c7` / `#7c899e` | text, three levels |
| `--lock` | `#5fe0ff` | the lens's lock colour: reticles, selected, wireframes, primary button |
| `--hud` | `#bfeaff` | HUD lines and ticks |
| `--land` `--water` `--move` `--life` `--sun` `--mkt` `--grav` | `#e8eef7` `#36d3f2` `#a78bfa` `#22c58b` `#f5a524` `#5b8cff` `#bef264` | data categories |
| demo pink | `#f472b6` | DEMO tags only |

## Type

IBM Plex Sans for names and prose; IBM Plex Mono for numbers, labels and all-caps tags (tracking .12–.18em).

## Panels

Dark glass: `rgba(5,10,19,.5–.86)`, blur 14px, 1px edge `rgba(150,205,255,.16)`, radius 6px; cyan corner brackets on primary panels.

## HUD parts (the vocabulary)

Locked reticle + leader + glass tag with a coloured left edge · edge arrows for what is off screen · dashed ground rings
with distance labels · scanner wireframes on real geometry (cyan, drawn in) · dashed data lines · sun marker and path ·
compass tape with heading box · holo card on the layer's subject · window corner brackets · vignette and faint scan lines over the world.

## The world

- Photographic or photo-real: real light and haze, the real city (film, satellite ground, real building footprints).
- Never: flat colour grounds, toy props (cartoon palms, lawns, lamp posts), a bright saturated blue sky, a white "model" look.
- The one exception is the **Bones** mood (Raed, 2 Dec 2026: "the skeleton, a full 3D white clean beautiful detailed"): the city as a white architectural model, blue water, real sun and shadows from the day bar; labels in ink on paper. Bones shows shape and height only; prices and other data stay in X-ray.
- Numbers stay tagged **DEMO**. AI images stay labelled **"AI render of this 3D model · not a photograph"**.

## Before showing anything

Screenshot desktop and phone **next to the lens**. Anything that would look out of place in the lens screenshot is wrong.
