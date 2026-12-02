# Volumetric Rig Workshop

The 1.14.6 experiment is intentionally opt-in. The approved default is still the 1.14.5 raster. This renderer gives existing explicit 3D limb channels a true cross-section and depth-buffered overlap. It is not a new animation solver, asset generator, or dynamics system. See VOLUMETRIC_RIG_QA.md for boundaries.

## For an artist or AI coding agent
1. Load `START_VOLUME_WORKSHOP.bat`, or run `node tools/animation/motion-server.cjs serve 8787` and visit `/volume`. Select a move or the technical arm-orbit, run or carry sample. Compare both at the same tick; alternate yaw reveals depth and projected length. Edit the recipe JSON and save a draft, never the live clip. A `limb3.na: [pitch1, azimuth1, pitch2, azimuth2]` describes two fixed-length segments, independent of body yaw. Other limbs are `fa`, `nl`, `fl`. Use `solve_spatial_targets` from Motion Intelligence for anatomically constrained target editing; the orbit is a technical fixture, not a plausible human animation.
2. Apply the usual `inspect_motion` and `review_motion`, then use `volume_review` to inspect visibility and projected/physical lengths. Examine normal-speed and slow-motion actual native comparison GIFs. Neither pixel counts nor automated diagnostics guarantee choreography quality. Reject ballooned joints, detached hands, floating shoes, sudden depth swaps and texture flips on visual review. Keep silhouette, authored smears, fixed bones, grounded support and contact timing. Run real practice before approving new animation.
3. Only add independent directional art when it solves a demonstrated silhouette or readability problem. Current tube material comes from the existing indexed plates in `tools/art/canary-e/refined-assets.json`, exported to `docs/js/canary-art.js`. Material basis follows pitch/azimuth. The 12-sided mesh closes end caps and depth-tests each native texel. Physical skeleton and collider never change. Existing cloth deformation remains independent. Hands are still depth-placed sprites; the body and hair are approximate occluders. Split carry layers fall back to original renderer to avoid changing prop layering.

## API
All actions are local/read-only. MCP and HTTP use identical arguments. Example CLI:
```
node tools/animation/motion-server.cjs workshop volume_preset request.json
```
`request.json`: `{"id":"5H"}`. Save returned recipe, then pass `{"recipe": <recipe object>, "uniform":0, "tick":8, "viewYaw":0}` to `volume_review`. Result has actual side-by-side PNG as base64, `frame` and whole `report`: changed, added and removed pixels, silhouette areas, volume segment/visibility counts, 3D joint points and projected ratios, physical lengths, unchanged frame count and raster audits. Alternate yaw bakes original solved local poses before changing view. `volume_catalog` takes `{}`. All 39 moves can be requested even if they do not use spatial channels. The workshop lists the nine spatial moves and three technical samples.

To export exact synchronized native GIFs at 60 Hz and 4x slower:
```
node tools/animation/volume-review.cjs REVIEW_DIR 5L 5H jH arm-orbit run carry
python tools/animation/volume-review.py REVIEW_DIR GIF_DIR
```
Pillow is required only for GIF composition. The carry sample shows the solved pose, not the prop artwork; the actual split-layer grip contract is regression tested separately. No external downloads are needed. Keep this experimental renderer disabled by default until motion and performance acceptance are established.
