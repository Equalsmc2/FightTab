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

## Not verified / limits
- The crawl cycle and hoist were judged from in-game screenshots at game scale and slow-motion capture, not by a human animator. The reach pose (arms overhead) is subtle at game scale.
- The closet grate sits at the top of the viewport and is partly covered by the scoreboard HUD; no on-screen F prompt yet (Checkpoint D).
- No sound cues yet. No hardware FPS (software canvas only), no live multi-browser netplay (the new states are in the snapshot list but untested over a real connection), no Windows BAT run, split-screen not re-captured with vents, hub-campus ducts not visually reviewed.
- Hall grate duct exit not walked in a browser (covered by validate()'s reachability).
