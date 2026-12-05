# FightTab 1.20.1 — Layered World, Checkpoint B QA

## Added
- Custodial Closet (layer 1) beside the bathroom, joined by a passage in the shared wall; `FT.campus.passages`, `FT.Layers.custodial()`.
- Closet geometry: racks as 3 real ledges (heights 100/200/300), supply cart, 2 breakable crates, breakable cabinet slat, trash can, toolbox/paint props, ceiling vent bay art (functional vent = Checkpoint C).
- Art through the art agent (`tools/art/author-custodial.cjs`, receipts in `review/custodial-v2/`); v1 was rejected by the user's feedback (floating shelves) and redone as grounded racks.
- Camera: slow pan (rate 5) across a same-layer interior doorway; depth doors unchanged.
- Bot: passage routing + unstick (attack/jump retry).

## Verified
- 374/374 automated tests. New: closet topology, validate() negative cases, continuous walk through the passage (same floor, monotonic x, room switch at the wall), stall-free route, climbable shelf zig-zag with a plain controller, bot recovery from 4 start points incl. behind the cabinet slat, closet damage persistence.
- Chromium real keyboard: F into bathroom, hold A through the passage (room 17 -> 19, no page errors; fighter on-screen step peak 53px/frame vs 128 before the slow pan), Space+direction hops reach heights ~100 and ~188; screenshots/GIF in `review/layered-world/`.
- Aesthetic gate: `aesthetic-check` valid after apply; no metric warnings.

## 2.5D pass
- `docs/js/interior-art.js`: synthetic spatial scenes for bathroom and custodial (floorDepth/windowDepth/furnitureDepth, windows, occluders), plus per-box depth faces. `room-art.js` gained theme palettes (`scene.pal`) and returns these scenes for layered rooms. Agent preview/audit scripts load the new file.
- Tests: scene validity (SpatialArt.validateVolume, everything inside bounds), scene size vs room rect, closet rack tops line up with the real ledges.
- Art-tool survey: art-agent (plan/review-job/approve/apply gate), room scenes + `volume`/`spatial` ops (no scene-create op, hence synthetic scenes in code), spatial-art-core (project/prism/boxFaces/recessFaces/floorGrid/cutawayAlpha), art-direction-core, studio (sprite/prop editor), aesthetic gate. Only the agent gate and spatial core were needed here.

## Not verified / limits
- Real-key full climb to the top rack was only partly confirmed (heights 100 and ~188 reached in air); the complete route is verified in the simulation test.
- No hardware FPS (software canvas only), no live multi-browser netplay, no Windows BAT run. Split-screen was not re-captured with the closet (camera code is per viewport and unchanged).
- Closet also exists in the hub campus (built from the same plan); not visually reviewed there.
- Vent bay is art only until Checkpoint C.
