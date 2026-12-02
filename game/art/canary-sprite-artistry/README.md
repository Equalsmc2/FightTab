# FightTab — Canary Sprite Artistry (base: 1.13.1 Cleanup-Lite)

Canary's native E sprites, redrawn from scratch as original pixel art at the same grid sizes, palette letters and
anchors. They drop straight into the existing rig: hair and cloth physics, locomotion, hitboxes, hand/weapon
attachment points and per-pose head sockets are all unchanged.

| Folder | Contents |
|---|---|
| `sprites/<northfield|suncrest>/heads` | 24 head plates (front / three-quarter / profile / rear × side, focus, blink, hurt, smirk, ko). Transparent PNG at 1x and @4x. |
| `sprites/<uniform>/parts` | jackets (4 views), sleeve, forearm, fist, open palm, thigh, shin + sock, high-top, skirts (4 views + fallback), ribbon, lock. 1x and @4x. |
| `sprites/<uniform>/parts_far_side` | the same parts in the renderer's far-side "turn" inks |
| `source/` | editable indexed sources: `canary_parts.json`, `canary_heads.json` (grids of pigment letters), indexed-palette PNGs, a merged `refined-assets.json`, and the construction scripts |
| `palettes/` | every ink set for both uniforms (`palettes.json` plus GIMP `.gpl` files) |
| `atlases/` | one packed atlas per uniform (PNG + JSON coordinates) |
| `turnarounds/` | the new art rendered by the real FightTab rig in four views, both uniforms, on transparent, light and dark backgrounds |
| `sheets/` | separated asset sheets (parts per uniform, all head expressions) on light and dark backgrounds |
| `before_after/` | every asset, E next to new, plus the rig turnaround (E on top, new below) on three backgrounds |
| `animated_previews/` | run, slide, kick and throw from the real rig (E left / new right, and new only) |
| `drop-in/` | `canary-art.js` and `refined-assets.json` already exported for 1.13.1 |
| `manifest.json` | each new sprite mapped to the E asset it replaces |
| `attachment_and_layering.json` | joint mapping, rows, pivots, width scale, ink set and layer for each part |

See INTEGRATION.md for how to install the art and CONTINUATION.md for what is still open.
