# FightTab 1.15.2 — Spatial Stability & Optimization

Base: the exact 1.15.1 Stable Motion archive. Stability-only release: no new gameplay, choreography, hitboxes, sprites, hair behavior, shorts, camera, slide mechanics or art changes. The only changed runtime files are `docs/js/hair-physics.js` (solver optimization), `docs/js/util.js` (display version), and `docs/index.html` (cache busting). Wire edition remains 1.15.1; no simulation or network contract change.

## Safe performance improvement
- Conservative capsule endpoint AABB rejection expanded by maximum capsule radius and a numerical margin. Squared-distance rejection with margin before `Math.hypot` skips only noncontacts. Actual accepted contacts and correction ordering remain unchanged.
- Precompute the pinned barycentric weights once per solve and avoid repeated allocation of triangle point arrays; prefilter nonswept obstacles. Skip remaining identical collision-only iterations once a pass performs zero corrections.
- The attempt to further compress severely stretched folds with strict non-increase in current/swept/pinned contacts did not produce an accepted improvement in the focused nine-recipe audit. It was **removed**, not shipped as an unverified visual change. Existing angular folds and residual intersections remain. No claim of true continuous collision, fabric volume preservation, or fully finished cloth simulation.

## Regression evidence
- Full final `node --test --test-concurrency=4 tests/*.test.cjs tests/*.test.mjs`: 487 passed, 0 failed; two new native render parity tests. Existing simulation fingerprint and slide continuity checks passed. Runtime code for combat, movement and art byte-identical to archive baseline.
- Complete native A/B audit: 94 sequence/uniform pairs, 2,768 rendered ticks (39 attacks, forward kick in two views, run, carry, four new stress fixtures, both school uniforms). Every raw RGBA SHA-256 and every frame's recorded collision/shorts diagnostic exactly matched v1.15.1. No compiler errors/warnings. This is evidence of no regression on these fixtures, not a proof of zero bugs. Stress fixtures are editable motion recipes, not additional gameplay moves; extreme synthetic poses deliberately expose known cloth limitations.
- Browser `tests/browser-skirt-clearance.py`: actual Settings toggles, real keyboard roundhouse in both directions, unified workshop HTTP/API selection, scrubbing and actual render passed; no captured page errors. The browser loads the installed game scripts inlined, workshop via local HTTP adapter. Live internet multiplayer and Windows BAT execution not tested.
- Sequential native benchmark: six recipes (5H, jH, flightSpin, run, front-kick-quarter, stress-tuck-stop), both uniforms, two runs per release on same machine, no parallel audit/test processes. Mean total render+audit time 5738.7 ms -> 2965.7 ms (48.3% lower, approximately 1.94x throughput). This is not gameplay FPS or a guarantee of hardware performance.

## Reproducible checks
`FT_ASSERT_STABILITY=1 node tools/animation/spatial-stability-audit.cjs /tmp/spatial-audit.json` (PowerShell: `$env:FT_ASSERT_STABILITY='1'` first). The compact baseline file stores actual v1.15.1 native sequence hashes and diagnostic hashes. Any deviation fails the parity gate. Future intentional art/cloth changes require a reviewed new baseline, not silently updating hashes to clear a failure. Stress fixtures live in `tools/animation/stability-fixtures/` and can be opened with the existing Motion API or Motion Intelligence authoring tools. They are not aesthetically authored combat sequences.

## Release boundary
Preserve the stable slide fix and all art/choreography. The cloth system still has high measured edge stretching in extreme poses (existing aerial kick 7.46x; synthetic tuck-stop 10.49x) and residual sampled contacts. Do not ship an aggressive new solver without improved actual native frames and comparable collision statistics. Nothing deployed to GitHub.

## Eight-fighter browser sample
Sequential short headless Chromium runs, same machine, 1280x720, 120 requested frames per mode. Baseline -> candidate: single view 17.46 -> 27.36 mean FPS, render p50 47.4 -> 28.9 ms, p95 65.7 -> 44.8 ms. Split view 19.25 -> 26.64 mean FPS, render p50 12.1 -> 10.8 ms, p95 52.3 -> 32.5 ms. Both runs reported no page errors. These are short synthetic smoke measurements, not sustained human multiplayer, and do not establish a universal FPS target.
