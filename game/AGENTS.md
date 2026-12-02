# Latest checkpoint — v1.14.7 Motion Intelligence 2.0
The previous two inspection tools are now integrated. Read `tools/animation/MOTION_INTELLIGENCE_2.md` and `MOTION_INTELLIGENCE_2_QA.md`. For every new animation candidate, call `review_motion_complete` or `node tools/animation/intelligence-cli.cjs complete MOVE_OR_RECIPE OUTPUT_DIR`; review both actual native render paths and both palettes, compare the original move and inspect flagged ticks/full playback before integration. Existing `inspect_motion`, `review_motion` and `volume_review` remain compatible. All 470 tests passed. 39 attacks audited, 0 errors / 19 existing warnings / 45 advisory hints (including palette duplicates). Keep the original renderer default. No gameplay, collision, recipe, art or network changes; wire edition stays 1.14.6. No publishing. Do not automatically modify a move to silence a geometric heuristic. Next: actual artistic choreography review, not infrastructure for its own sake.

## v1.14.6 Volumetric Rig
Read `tools/animation/VOLUMETRIC_RIG.md` and `VOLUMETRIC_RIG_QA.md`. Use the `volume_review` API to inspect experimental native spatial render alongside original with identical pose and timing. Keep the original mode default until explicit approval; do not change motion or collisions for renderer experiments.

# FightTab project instructions

For animation work, use the built-in `tools/animation/` interface first. Read `tools/animation/AGENTS.md` and `tools/animation/README.md`. It can extract existing moves, validate JSON pose timelines, render the actual pixel-art rig, and export animation data. Preserve gameplay unless specifically requested, inspect actual output, never use AI-generated artwork, and do not publish without permission.

## Motion API (v1.8.5)
Use `tools/animation/MOTION_API.md` and `motion-server.cjs` for all new animation work. The project-local MCP server is configured in `.mcp.json`; CLI is always available. Use authored keys and holds first, independent root motion, IK targets/locks, live hair and exact contact ticks. Inspect real rendered PNG/GIF output, then integrate only approved animation into the live rig. Never mistake a preview for gameplay verification. Keep the existing game's art and gameplay unchanged unless explicitly asked.

## v1.8.6 Motion Workshop
Read `tools/animation/WORKSHOP.md` before animation work. The existing MCP/HTTP/CLI now provides pose inspection, key and IK editing, editable one-tick tapered smears, frame-specific hitbox editing, reference breakdown and overlay PNGs. Use the isolated actual practice preview to test move-linked drafts before integrating. Keep authored holds, independent hair and original game timing. Do not install examples or change combat balance without approval. No image generation.

## v1.8.7 slide integration
Use `tools/animation/motion-examples/slide-runtime.json` as the installed slide pose study. Only compiled authored pose values are integrated, not preview motion. Check neck attachment and silhouette at every held key and both facings; use the shared neck bridge, not disconnected sprite offsets. Use focused gameplay output checks rather than new editor features.

## v1.8.8 VFX workflow
Read `tools/animation/VFX_API.md`. Use the shared 60 Hz effect timeline and actual VFX preview images for authored particles, impacts, trails, camera, screen and sound cues. Reuse the bundled Surface Lab VIII source (`tools/animation/surface-lab/Surface-Lab-VIII.html`) for future screen effects; do not recreate its algorithms needlessly. Preview first, port only requested effects, preserve accessibility and gameplay, and never claim a studio preview proves live gameplay.

## v1.9.4 leg anatomy (user-approved slide benchmark)
Preserve the current downhill slide; it is the user's preferred animation. When authoring an ordinary grounded pose, make the shoe the support, not the kneecap. Knees hinge backward relative to the thigh (negative relative flexion); use a forward knee and planted ankle for squats, low kicks and recovery. Keep fixed thigh/shin lengths, a credible weight-bearing support leg, and inspect the actual rendered foot and knee silhouette. Do not use a kneeling pose as a shortcut for a crouch. Intentional rolls, aerial poses, knockdowns, climbing and the approved slide are separate contact cases. Run `node --test tests/leg-anatomy.test.cjs` with existing hitbox and gait checks. Keep authored smear cels and exaggerated acting, without forcing anatomically impossible support poses. Review before/after at normal game scale.

## Running anatomy (v1.9.5)
Preserve anatomical-sprint.json and the installed eight free sprint keys; check actual planted support and knee clearance across the full distance clock, not just raw authored keys. Preserve loaded running and the approved downhill slide. Use tests/running-anatomy.test.cjs.

Keep the movement inertia overlay presentation-only. Preserve authored combat cels and approved downhill slide; check full-speed braking, takeoff and landing with synchronized state traces. Grounded support must be on the shoes, not the knees.

## v1.9.9 full locomotion momentum
Keep the authored impulse keys and presentation-only traversal context in anim-core.js/canary-anim.js. Second-jump and wall-kick impulses use actual jump-resource and wall-lock changes, not attack or input delays. Contact IK must run after the inertia overlay so feet and hands remain anchored. Preserve active downhill slide, loaded gait, held attack cels and defensive reaction/roll timing. Exercise the actual keyboard movement routes with tests/browser-full-locomotion.py, and run tests/full-locomotion.test.cjs alongside the entire suite. Do not describe synthetic previews as gameplay tests.

## v1.9.10 Combat Anatomy
Use the move-specific `COMBAT_LEGS` keys in `docs/js/canary-anim.js` as the current normal/auto-combo anatomy source. All 39 live attacks now have explicit support-leg, chamber, contact and recovery cels, fixed bone lengths, and a combat flexion limit of 120 degrees. Keep the grounded support shoe at 1.6 rig units and knees clear of the floor. Low sweep and sliding *attack* are distinct from the approved downhill locomotion slide, which is unchanged. Recovery uses cached, simulation-tick-keyed lower-body cels and a bounded presentation-only momentum spring for torso/shoulder recoil. Do not smooth the active contact or authored smear; do not alter gameplay timing. Run `tests/combat-anatomy.test.cjs`, `tests/leg-anatomy.test.cjs`, and real keyboard checks. The compiler under `tools/animation/compile-combat-anatomy.cjs` accepts an extracted v1.9.9 baseline and output JSON path for reproducibility; it is not a runtime dependency. Inspect rendered silhouettes, not just numeric angle bounds.

### Uniform cloth (v1.9.11)
`FT.UniformCloth` in `docs/js/hair-physics.js` supplies bounded secondary deformation through `CharReforged.clothFor` and `render.js`. Preserve the pinned waist/neck and original skirt coverage envelope; keep anatomical body poses independent. Do not make the cloth a gameplay collider. Maintain freeze and single-update-per-timestamp behavior. Static cel comparisons may omit cloth; gameplay previews should include it.

## Climbing (v1.9.13)
Preserve the three-dimensional climbing contact solve in `char-reforged.js` and the authored reach/pull/step cycle in `canary-anim.js`. Knees bend toward the climbing surface, not laterally; keep fixed lengths and narrow, natural limb positions. Use continuous actual traversal distance, alternating support, and bounded torso settling. Keep the approved downhill slide unchanged. Run `tests/climbing-anatomy.test.cjs` and `tests/browser-climbing.py`; inspect ladder, rope and sideways net renders. Do not modify climbing gameplay or trombone mechanics for an animation-only request.

## Motion Intelligence
For animation work, follow `tools/animation/MOTION_INTELLIGENCE.md` (AI-first authoring, reference retargeting, whole-motion quality checks, 3D target solving, actual raster review and practice tests). The CLI and MCP are interchangeable. Keep rejected fixtures as negative controls and never overwrite approved animations automatically.

v1.14.8: use the unified review with `spatialCloth:true` or CLI `complete-cloth` to inspect hair and skirt. See SPATIAL_SECONDARY_QA.md. Preserve simulation fingerprint and independent volume/cloth options. Always inspect actual native rasters in addition to diagnostics.

### v1.14.9 skirt clearance
See `SKIRT_CLEARANCE_QA.md` in the project root. Use Motion Intelligence `front-kick` / `front-kick-quarter` fixtures and inspect `secondary.skirt.coverage` and `volume.proximalLeaks` / `distalInFront` when editing spatial cloth; distinguish a legitimate foreground distal limb from proximal garment penetration. 479/479 regression tests passed. No gameplay changes; preserve optional volume setting.

## v1.15.0 — Spatial Garments
Latest checkpoint: `FightTab-1.15.0-Spatial-Garments.zip`. See `SPATIAL_GARMENTS_QA.md` for implementation, 481 passing regressions, browser verification and residual collision/stretch limitations. Spatial skirt now uses triangle-sampled full-leg constraints and midpoint sweep proxies, NOT exact continuous collision; fitted authored charcoal athletic shorts share the thigh and pelvis rig. Use `secondary.skirt.collision` and `coverage.visibleShorts` (relative to skirt), not the retired proximal mask leakage assertion. Preserve all approved combat recipes and the optional arm volume control. Check both forward-kick fixtures and 5H with actual native cels. Do not hide geometric residuals; improve the extreme-pose panel stretch and profile eight-player rendering next.


## 1.15.1 Stable Motion
See [STABLE_MOTION_QA.md](STABLE_MOTION_QA.md). Slide state no longer times out on flat ground while Down remains held; speed pose transitions blend. Cloth spike candidates are guarded against new deep contacts and the unsupported waist triangle is removed. Preserve approved slide keys and run the full test suite plus native comparisons. 485 tests passed; headless render performance cost and residual cloth intersections remain known limitations. Wire edition changed; use matching versions.


## v1.15.2 — Spatial Stability
See `SPATIAL_STABILITY_QA.md`. Exact-output collision broad-phase optimization; existing authored art, poses, simulation, and slide behavior retained. New stress fixtures and v1.15.1 pixel/diagnostic parity gate. 487 tests passed; further fold-compression experiment rejected rather than risk clipping. Do not silently replace baseline hashes or claim cloth is intersection-free. Wire edition unchanged.

## v1.15.3 — Rendering Optimization
Exact cloth cache, invariant geometry/topology and conservative broad phase; no changes to art, poses, collision accuracy, simulation or wire edition. 488 regression tests and full native pixel/collision parity passed. Eight-fighter FPS improved but remains below 60 in local smoke samples. See `RENDERING_OPTIMIZATION_QA.md`. Preserve per-fighter inertia and swept inputs in all future optimizations.

## v1.15.4 — Performance workflow (permanent)
Before and after any change that may affect frame cost (renderer, cloth, hair, limbs, VFX, props, campus), follow `tools/perf/PERFORMANCE_INTELLIGENCE.md`.
- **Measure:** run `node tools/perf/perf-cli.cjs bench . --out before.json`, then `timers` or `profile`.
- **Prove exact output:** run `perf-cli parity <previousReleaseRoot> .` on all 10 scenarios; it must report IDENTICAL. Also run `FT_ASSERT_STABILITY=1 node tools/animation/spatial-stability-audit.cjs` and the full `node --test tests/*.test.*`.
- **Benchmark and keep or revert:** run `bench` and `compare`, and keep a change only if it is measurably faster.
- **Forbidden:**
  - pose quantization
  - lowering the sim rate, quality or resolution
  - removing fighters, cloth, hair, collision or VFX
  - stale caches (every key must include every input; validate cached tables against their source rows)
- **The harness:** `docs/js/perf-intelligence.js` must stay inert unless `?perf` or `window.FT_PERF` is set.
- **Real hardware:** headless numbers are relative CPU on a software canvas. Use `RUN_PERF_BENCHMARK.bat` (`?perf`) on real hardware for FPS.
