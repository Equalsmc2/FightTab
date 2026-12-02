# FightTab 1.15.3 — Rendering Optimization

Exact base: FightTab-1.15.2-Spatial-Stability.zip. The only changed runtime implementation is docs/js/hair-physics.js; version/cache-busting strings are updated in util.js/index.html. Network edition and all simulation, choreography, artwork, hitboxes and slide code are unchanged. Spatial garments remain enabled by default, and no update-rate or collision-quality reductions are introduced.

## Optimization
- Bounded 512-entry LRU cache for solved skirt geometry, keyed by all relevant exact hip, torso, leg, deformation, cloth and swept-history inputs. Independent per-fighter inertia; defensive copies prevent renderer coverage metadata or caller edits from contaminating cached geometry. No approximate/rounded pose reuse.
- Precompute invariant thigh samples and static mesh topology. Conservative triangle AABB rejection skips all seven samples only when every obstacle is provably outside the panel bounds. Bounds are recomputed per triangle visit so preceding corrections remain visible.
- Conservative squared-distance checks avoid unnecessary hypot calls for noncontacts and unstretched edges. Original comparisons retained near numerical boundaries. No reduction in solver iterations, obstacle coverage, mesh resolution, or collision samples.

## Verification
- 488/488 tests passed, including the exact cache isolation and swept-input regression. Simulation fingerprints unchanged. All 94 sequence/uniform pairs (2,768 frames) matched the existing native RGBA and collision diagnostic hashes in the reviewed 1.15.1 baseline, which 1.15.2 also matched. Full command: `FT_ASSERT_STABILITY=1 node tools/animation/spatial-stability-audit.cjs /tmp/audit.json`. No new clipping detected in these fixtures; old residual extreme-pose cloth contacts and stretching remain.
- Eight-character synthetic browser smoke benchmark at 1280x720, 120 requested frames per view, baseline then candidate in separate sequential runs. Single view 25.32 -> 31.18 FPS, render median 30.2 -> 23.9 ms, p95 45.9 -> 41.8 ms. Split view 26.94 -> 32.02 FPS, render median 16.3 -> 8.9 ms, p95 31.3 -> 26.0 ms. No page errors. Bot-driven samples vary; this does not guarantee device FPS, sustained eight-player load or 60 FPS. Use `python tests/performance-sample.py <extracted-root>` to reproduce. The eight-fighter performance target is not met; further profiling and exact rendering/solver optimizations are needed.
- No GitHub deployment, Windows BAT execution, or live multiplayer test performed. Keep v1.15.2 available for rollback.

- Local Chromium settings, keyboard 5H in both facings, and Motion Intelligence workshop browser checks passed.
