# FightTab v1.14.9 — Skirt Clearance

Base: exact v1.14.8 Spatial Secondary ZIP. Visual-only patch. The two new forward kick recipes are development fixtures, not live attacks. No AI-generated imagery or new art.

## Cause and correction

- The old local skirt lift capped at 3.9 rig px even if a raised thigh rose above the resting hem. The near-leg smear path also repainted planar leg pixels after the skirt had already drawn. A volumetric thigh could pass the original skirt depth comparison even within its proximal section.
- Added a bounded pelvis-local contact term: the hem follows the raised thigh's axial height and azimuth, with the waistband pinned, smooth angular falloff, existing lag/release and the rest of the skirt retained. Free hem maximum lift is now 9.3 rig px (previous cap 3.9); the old finite/bounded test was updated for that deliberate parameter change. No live pose or limb lengths changed.
- A camera-ray/capsule surface intersection provides a small local protective fabric envelope around proximal thigh. It uses the same skirt pigment, not a global foreground mask. The actual native volumetric raster also tags thigh surface texels through the first 40% of the bone (including stylized plate extensions); those texels are checked and the garment depth sealed if needed. The distal limb still uses ordinary depth comparisons. This is a visual contact correction, not a full continuous fabric simulation.
- Near-leg smears and planar redraws are drawn before the spatial garment, preventing them from overwriting it. Legacy fallback remains unchanged. The default flat limb option receives the new garment geometry and local protection; exact raster tagging is for the optional volumetric limb path.
- Motion Intelligence 2.0 reports protected thigh texels, remaining proximal leaks, and distal texels visible over the skirt. `skirt-proximal-clip` is an error if a measured leak occurs. `volume_preset` and the workshop expose `front-kick` (80-degree yaw, near-end-on) and `front-kick-quarter` (40-degree yaw) as editable 54-tick recipes: ready, chamber, forward extension, hold, retract, settle. The support foot is stationary in the recipe. The same physical poses are rendered in both views.

## Verification

- Full Node regression suite: 479/479 passed, including 4 new focused tests. All 39 existing attacks in both palettes had zero tagged upper-thigh leakage in the volume path; distal-over-garment visibility remained nonzero. Both forward fixtures passed fixed bone lengths, depth travel, finite raster and coverage checks. Default flat path tested for new coverage and unchanged hand positions. Unified review PNG and diagnostics verified.
- Chromium test: existing Settings toggles and both-facing keyboard 5H, real local HTTP workshop, cloth comparison, forward fixture selection and scrubbing, protected texel/readout, zero leaks, no page errors. Browser harness in `tests/browser-skirt-clearance.py`.
- Existing deterministic simulation/hitbox tests pass. No change to combat recipes, hitboxes, physics, inputs, wire edition or hair solver. The only hair-physics.js change is the skirt solver.
- Native A/B GIFs were rendered separately using the actual extracted v1.14.8 and v1.14.9 sources with the exact same recipes, original art, same uniform and volumetric limbs enabled in both. Compared 5H, jH, front-kick, front-kick-quarter, run, 5L. No blank/canvas-edge-clipped frames. Visual contact sheets inspected for roundhouse, both forward views and running. GIFs are isolated cel previews, not live match recordings.
- In Northfield comparisons: roundhouse 726 protected tagged texels, 45 distal-over-skirt texels, zero tagged leaks; forward near-end-on 1495 protected, 3638 distal-over-skirt, zero tagged leaks; quarter 2561 protected, 2399 distal-over-skirt, zero tagged leaks. Counts sum across ticks, not unique screen pixels. The forward kick still has legitimate screen overlap from the foreshortened knee/shin/boot. The cloth is not mathematically guaranteed collision-free in every view/pose, and visual judgment remains important.
- No deployment; Windows BAT execution, live multiplayer and sustained eight-player performance were not tested. Existing volume opt-in and spatial secondary default-on settings retained.

## Reproduce

`node --test --test-concurrency=4 tests/*.test.cjs tests/*.test.mjs`

`python tests/browser-skirt-clearance.py`

`node tools/animation/motion-server.cjs serve 8787` → `/intelligence` → Forward kick (near end-on or three-quarter).

`node tools/animation/skirt-clearance-review.cjs EXTRACTED_V1_14_8_DIRECTORY REVIEW_DIR 5H front-kick front-kick-quarter jH run 5L`

`python tools/animation/skirt-clearance-review.py REVIEW_DIR GIF_DIR`
