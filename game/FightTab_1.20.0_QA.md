# FightTab 1.20.0 — Layered World, Checkpoint A QA

## What changed
- `FT.Layers` plan/validator; bathrooms are built from it (same world x as host door, layer-1 y offset).
- Doorway entry = reach (5) → depth walk (7) → aperture reveal (14 ticks) from the physical door; no fade/cut. Back-to-camera depth-walk pose via the existing rig (yaw blend; foot IK untouched).
- Fast/carried/thrown/knockback/open-door transfers unchanged and immediate (momentum, carry, resources, door state, sync).

## Verified
- Automated: 366/366 (`node --test tests/*.test.cjs`). New `tests/layers.test.cjs`: plan validation (and that validate() really detects overlap/unreachable/misalignment), host mapping, pure depth step (x unchanged), no early room change, interruptible entry, layer collision separation, return to exact doorway, shoulder-carried fighter through the doorway.
- Chromium (software canvas): real F key in and out (room 1→17→1); slow-motion capture of the full transition (`transition_sheet.png`, `door_depth_transition.gif`); two local split-screen viewports with one player inside the bathroom while the other stays in the hall (`splitscreen_sheet.png`); zero page errors.

## Not verified / limitations
- Real hardware framerate on an iGPU (only software canvas available); live networked multiplayer between browsers (snapshot restore is unit-tested only); Windows BAT launchers unchanged and not run here.
- Slow-mo captures use direct `BackgroundDoors.request` because real keyboard input does not register under the time-scaling patch; normal-speed runs use real keys.
- Camera world position still rebases by the layer offset at the moment the aperture opens; the transition masks it, visual continuity was checked by screenshots only (no automated visual metric).
- Depth-walk pose is a body-yaw blend on the walk cycle, not a dedicated authored clip; judged adequate at gameplay scale, may get further polish in D.
- Bathroom art unchanged from 1.19.89 (checkpoint A is traversal/spatial; new art starts in B).
