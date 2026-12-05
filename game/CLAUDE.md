# Mandatory Artistic Development Protocol

Before performing any character art, environment art, animation, choreography, VFX, spatial rendering, sound synchronization or visual presentation work, read `ARTISTIC_INTELLIGENCE.md` in full.

This document contains the accumulated artistic knowledge, technical techniques, user preferences, historical mistakes and development workflows established throughout FightTab's development.

Its principles are standing project requirements, not optional suggestions.

Discover and use the existing development workshops and APIs. Perform native visual inspection and artistic review before delivering changes. Automated test success alone is insufficient.

When new artistic lessons are learned through development or user feedback, update `ARTISTIC_INTELLIGENCE.md` so that future agents inherit that knowledge.

# Latest checkpoint — v1.14.7 Motion Intelligence 2.0
The previous two inspection tools are now integrated. Read `tools/animation/MOTION_INTELLIGENCE_2.md` and `MOTION_INTELLIGENCE_2_QA.md`. For every new animation candidate, call `review_motion_complete` or `node tools/animation/intelligence-cli.cjs complete MOVE_OR_RECIPE OUTPUT_DIR`; review both actual native render paths and both palettes, compare the original move and inspect flagged ticks/full playback before integration. Existing `inspect_motion`, `review_motion` and `volume_review` remain compatible. All 470 tests passed. 39 attacks audited, 0 errors / 19 existing warnings / 45 advisory hints (including palette duplicates). Keep the original renderer default. No gameplay, collision, recipe, art or network changes; wire edition stays 1.14.6. No publishing. Do not automatically modify a move to silence a geometric heuristic. Next: actual artistic choreography review, not infrastructure for its own sake.

## v1.14.6 Volumetric Rig
Read `tools/animation/VOLUMETRIC_RIG.md`. New read-only `volume_catalog`, `volume_preset`, `volume_review` MCP tools, local `/volume` workshop. Use with Motion Intelligence to inspect actual depth and native pixels; do not replace the approved default or retune locomotion.

# FightTab animation workflow

Read `AGENTS.md` and `tools/animation/AGENTS.md` before making animation changes. The local animation studio and CLI are in `tools/animation/`; follow its README to extract, author, render, inspect and integrate animations. Do not publish without permission.

Prefer the project-local `fighttab-motion` MCP tools, or the CLI `node tools/animation/motion-server.cjs catalog`. Read `tools/animation/MOTION_API.md` for schema 2. Author strong held key poses, render and inspect, then integrate approved clips. See `motion-examples/slide.json` for the stepped keyframe technique.

## v1.8.6 Motion Workshop
Read `tools/animation/WORKSHOP.md` before animation work. The existing MCP/HTTP/CLI now provides pose inspection, key and IK editing, editable one-tick tapered smears, frame-specific hitbox editing, reference breakdown and overlay PNGs. Use the isolated actual practice preview to test move-linked drafts before integrating. Keep authored holds, independent hair and original game timing. Do not install examples or change combat balance without approval. No image generation.

## v1.8.8 VFX workflow
Read `tools/animation/VFX_API.md`. Use the shared 60 Hz effect timeline and actual VFX preview images for authored particles, impacts, trails, camera, screen and sound cues. Reuse the bundled Surface Lab VIII source (`tools/animation/surface-lab/Surface-Lab-VIII.html`) for future screen effects; do not recreate its algorithms needlessly. Preview first, port only requested effects, preserve accessibility and gameplay, and never claim a studio preview proves live gameplay.

Follow the leg-anatomy guidance in AGENTS.md. The user likes the existing downhill slide; preserve its actual cels. New low poses must bear weight on shoes, not knees. Run the leg anatomy regression and inspect actual rendered output before integrating animations.

## Running anatomy (v1.9.5)
Preserve anatomical-sprint.json and the installed eight free sprint keys; check actual planted support and knee clearance across the full distance clock, not just raw authored keys. Preserve loaded running and the approved downhill slide. Use tests/running-anatomy.test.cjs.

Keep the movement inertia overlay presentation-only. Preserve authored combat cels and approved downhill slide; check full-speed braking, takeoff and landing with synchronized state traces. Grounded support must be on the shoes, not the knees.

## Full locomotion momentum (v1.9.9)
See AGENTS.md for traversal inertia and contact constraints. Keep gameplay physics, active downhill-slide art, attack timing and loaded gait unchanged; check the real keyboard traversal routes with browser-full-locomotion.py.

## Combat anatomy (v1.9.10)
Follow AGENTS.md's latest combat-anatomy guidance. Preserve the user-approved downhill slide. Use explicit grounded foot placement, human knee flexion, and distinct held contact/smear keys; use the cached lower-body recovery cels and bounded recoil spring rather than reintroducing floor-knee balancing or changing hitbox timing. The project-local Motion Workshop remains the authoring interface.

Uniform fabric: preserve the pinned waist and collar roots, bounded spring-driven fabric, minimum skirt coverage and independent hair/flag physics in v1.9.11. Use actual gameplay for cloth preview; static studio cels intentionally omit it. See AGENTS.md.

Climbing v1.9.13 uses fixed-length 3D contact IK and a distance-driven reach/pull/step cycle. Follow the climbing notes in AGENTS.md and preserve the approved downhill slide. Test actual ladder, rope and net movement before approving animation changes.

## Motion Intelligence authoring
Before animation work read `tools/animation/MOTION_INTELLIGENCE.md` and `tools/animation/AGENTS.md`. The local `fighttab-motion` MCP exposes eight new intelligence tools; the CLI is an equivalent model-independent fallback. Use continuous-action inspection, 3D goal solving, actual renderer GIFs and reference retargeting before integrating any approved motion change. Preserve gameplay and fluid movement. See `MOTION_INTELLIGENCE_QA.md` for known limitations and current audit findings.

### Spatial secondary motion (v1.14.8)
When modifying animation or rig, run `node tools/animation/intelligence-cli.cjs complete-cloth MOVE OUTPUT_DIR` in addition to the established motion/volume audit. Inspect both native atlases and the per-tick `secondary` diagnostics; evaluate skirt contact sector, hair fixed lengths, depth and waist attachment. Maintain the visual-only separation, original palette, fixed-step clock, frozen behavior and fallback setting. Do not change attack timing/hitboxes to fix a garment. Do not introduce AI-generated imagery or claim exact cloth collision.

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
