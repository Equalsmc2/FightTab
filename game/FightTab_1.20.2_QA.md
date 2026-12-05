# FightTab 1.20.2 — Layered World, Checkpoint C QA

## Added
- Maintenance duct layer (layer 2) with three duct rooms per hall; crawl grates (`FT.campus.vents`, 6 total) and `FT.Vents`.
- Closet top rack -> closet duct -> bathroom duct -> bathroom ceiling grate / hall grate. F only; reach, hoist, hang, then crawl; fixed 2.3 px/tick; no jump, dash, attack or carry; exit drops you without damage.
- `crawl` and `vent` states (fighter.js, net STATES appended), crawl hitbox 44.
- Rig animation on the current rig: eight-cel distance-driven crawl cycle (limbs alternate, torso near-horizontal), reach / hoist / hang tracks. Reviewed in-game in Chromium; anatomy checks in `tests/crawl-anatomy.test.cjs`.
- Duct sized to the crawler (user feedback: the first 84 px duct was too big): 60 px high, art re-authored as `vent-duct-low` / `vent-grate-lit-low` (`tools/art/author-vent-low.cjs`, receipts `review/vent-low-v1/`); old assets unused. Ceiling cutaway and floor plane depths tuned for the low duct.
- Duct art authored through the art agent gate (`tools/art/author-vent.cjs`, receipts `review/vent-v1/`), 2.5D scene via the project's spatial tools; neighbouring rooms dim as elsewhere.
- Camera: vent transfers rebase the per-fighter camera and play the aperture over the grate; layer-2 background fill.
- Bot: crawls to the nearest grate and climbs out if found in a duct.

## Verified
- 393/393 automated tests (377 previous + 11 vents + 5 crawl anatomy).
- Chromium real keyboard (`qa2/t10.cjs`): F on the top rack, 60 ms hoist, crawl with D from x 1450 to x 2007 (no page errors), F at the far grate, drop to the bathroom (room 17, x 2000, hp 100, standing). Screenshots in `review/layered-world-C/`.

Map + prompt pass (same release, after user feedback): the campus map (`hud.js`) now draws the hidden layers where they really are, directly behind the main campus at the same x scale (layer 1 at floor height; ducts just above the interior they run over), instead of in a separate strip at the top. Click the button at the top right of the map to switch between "main campus" (hidden rooms are faint dashed ghosts behind it) and "hidden rooms" (they are solid and the main campus fades); it opens on hidden rooms if you are in one. Vents are yellow risers with the crawl time between grates (e.g. ~4s, ~2s). Doors/crates/dots in hidden rooms are mapped the same way. An `F CLIMB` / `F DROP` prompt appears beside the local fighter when a grate is usable (`render.js`). Browser-verified only (screenshots in review/layered-world-C/map_*.png, prompt_closet.png); no automated test for the map drawing.

## Not verified / limits
- The crawl cycle and hoist were judged from in-game screenshots at game scale and slow-motion capture, not by a human animator. The reach pose (arms overhead) is subtle at game scale.
- The closet grate still sits at the top of the viewport under the scoreboard HUD (the F prompt now sits beside the fighter instead).
- No sound cues yet. No hardware FPS (software canvas only), no live multi-browser netplay (the new states are in the snapshot list but untested over a real connection), no Windows BAT run, split-screen not re-captured with vents, hub-campus ducts not visually reviewed.
- Hall grate duct exit not walked in a browser (covered by validate()'s reachability).
