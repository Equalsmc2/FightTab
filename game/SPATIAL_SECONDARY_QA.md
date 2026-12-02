# FightTab v1.14.8 — Spatial Secondary Motion

Base: exact recovered v1.14.7 Motion Intelligence 2.0. No new artwork or AI-generated imagery. Same combat recipes, movement, hitboxes, physics, inputs and wire edition.

## Implementation
- Default-on, independently switchable **Spatial skirt and hair motion (visual only)** in Settings. The existing experimental limb volume option is unchanged and remains opt-in. Disabling spatial secondary restores the old cloth/hair render path. The default-on choice allows immediate review; this is not a full physically simulated cloth engine.
- Skirt: pinned waist, 24 angular sectors and four rings oriented around the pelvis. Local lift and outward expansion respond to actual proximal thigh positions in 3D, including azimuth rather than screen angle alone. Bounded spring twist follows torso yaw with lag; the local contact envelope releases over several ticks. Mesh triangles use native pixel rasterization, the original uniform pleat pigment/texture, and per-pixel depth. The volumetric limb path uses that actual skirt depth rather than a fixed foreground hull. Upper coverage is maintained by the pinned band and garment design; this is approximate pose-driven contact, not proof of continuous collision-free cloth.
- Hair: independent anchored three-dimensional Verlet chains with world-space inertia, fixed segment lengths, approximate head/torso/upper-arm capsule separation, projection to the native lock brush and per-pixel depth compositing in full-character cels. Original painted face and hair ties are protected. Split carrying layers retain existing ordering while using spatial projected chains. Freeze and layered draw timestamps are respected. Hair collision constraints are approximate and may need visual refinement in extreme poses.
- Jacket: small sewn free-edge fold trails body rotation; the main directional jacket and sleeve artwork remain intact. No simulation of every individual seam or bow. The existing flag/object cloth is unaffected.
- Motion Intelligence workshop: new **Compare → Spatial skirt & hair** option holds limb volumes on for both sides; shared choreography report, native A/B raster audit, skirt ring positions, sector lift/push/twist, hair depth/length/visibility diagnostics. MCP `review_motion_complete` accepts `spatialCloth:true`. Legacy volume comparison retained. CLI `complete-cloth MOVE OUTPUT_DIR` writes a shared report and both palette atlases. This detects invalid spatial coordinates; visual collision quality still needs judgment.

## Verification
- 475/475 Node regression tests passed, including five new tests: actual kick azimuth sectors and pinned waist, yaw wrapping/freeze/deduplication/settling, 3D anchored hair lengths/freeze, all 39 attack recipes in both palettes with finite garment/strand data and unchanged hand metadata, and unified report/native PNG. All original 470 tests passed. Existing deterministic simulation fingerprints passed (44269cd6-2314a415-ddcb3b3b and legacy db6a3c92-d543308a-425c9621).
- Existing Chromium volume settings, both-facing keyboard attacks, and real HTTP volume workshop passed. New Chromium spatial test passed: default-on setting, off/on toggle, keyboard 5H roundhouse facing both directions with actual secondary metadata and volumes enabled; unified workshop cloth comparison selector and hem-lift diagnostic at tick 8. Both browser tests used the shipped scripts in an inline browser harness and real local HTTP API.
- Native before/after GIFs compare identical poses, identical limb renderer (volumetric enabled on both sides) and identical sample clocks; only secondary motion differs. Standing roundhouse (5H), aerial kick (jH), flightSpin, 5L, runtime run/carry pose samples. These are engine-generated isolated cel previews, not live match recordings; carrying fixture is a pose sample, not a complete split-layer object capture. Roundhouse contact sheet inspected. Normal and four-times-slow GIFs and sheets included in separate comparison archive.
- No Windows BAT execution, live multiplayer or sustained eight-player FPS test. No GitHub publication. Body proxies and cloth lift/push are approximate; full exact cloth/body collision, individual loose garment details, and extreme pose visual acceptance remain open.

## Reproduce
`node --test --test-concurrency=4 tests/*.test.cjs tests/*.test.mjs`
`python tests/browser-spatial-secondary.py`
`node tools/animation/motion-server.cjs serve 8787` then open `/intelligence` and choose Spatial skirt & hair.
`node tools/animation/intelligence-cli.cjs complete-cloth 5H REVIEW_DIR`
`node tools/animation/spatial-cloth-review.cjs REVIEW_DIR 5H jH flightSpin run 5L carry`
`python tools/animation/spatial-cloth-review.py REVIEW_DIR GIF_DIR`
