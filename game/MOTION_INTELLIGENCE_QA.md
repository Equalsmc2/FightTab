# FightTab 1.14.5 — Motion Intelligence
Base: 1.14.4 Spatial Strikes. User requested double-punch repair and all proposed AI-first motion intelligence capabilities.

## Live changes
- Fixed all six punch recoveries (5L, acL2, acH2, ajL2, ajH2, flightJab). Replaced temporary spatial override and legacy rebound with a single root-relative projected hand recovery trajectory and continuous fixed-length 3D two-bone solve. Recovery reaches original authored endpoint; startup and active poses are unchanged. No added strike frames.
- All 39 attack rectangles are identical to v1.14.4. Recomputed articulated hurtboxes; only six punch recovery tracks changed. Other 33 melee tracks, rendering rig, local kinematics, hair/cloth, carry, run and simulation files unchanged (except animation source, generated move data and release version string).

## Toolkit
- Eight new MCP / HTTP / CLI actions: intelligence catalog, choreography preset, semantic stage author, spatial target solver, motion inspector, native visual review, landmark analyzer, reference retargeter. Named stages and bounded controls for all 39 attacks; independent 3D target and pole authoring including explicit support targets. Returns editable drafts only.
- Whole-motion checks: repeated forward extension, step/acceleration/jerk, fixed length/root continuity, hinge limits, support slip, approximate torso overlap and depth crossing, hitbox-to-joint separation, adjacent clip transitions when supplied, weighted center-of-mass proxy, native raster occupancy/clipping in both palettes. Warnings and review hints distinguish intentional exaggeration from technical errors. No claims of exact self-collision or automatic artistic judgment.
- Local Motion Intelligence Workshop, real native previews, CLI GIF and orthographic trajectory export, baseline comparisons, JSON reports and model-independent instructions for Claude and ChatGPT.
- Reference JSON 2D/3D import and retarget tested. Optional local MediaPipe/OpenCV video extractor included; requires user-provided .task pose model and compatible Python packages. MediaPipe and model absent here: automatic real footage extraction not end-to-end tested. Synthetic landmark conversion verified. No external upload.

## Verification
- 460/460 Node tests passed (454 existing plus six new tests). Negative-control fixtures extracted from 1.14.4: inspector detects one repeat-strike on each of six punches. Repaired six have zero and monotonic post-contact reach. All 39 moves inspected; 0 technical errors, 19 heuristic warnings, 18 review hints in non-raster batch audit. Of warnings, 17 are acceleration/jerk samples in flightSpin, one in jH and one in flightMeteor. These are candidates for later visual review, not proven bugs; not changed in this release. Raster jab review both palettes reports zero issues. New audit does not claim to catch all animation defects.
- Actual practice keyboard jab and hitbox overlay both facings passed. New Workshop catalog, move selection, bounded author controls and native preview passed Chromium inline browser harness with actual localhost HTTP endpoints. Direct Chromium navigation blocked by environment policy; standalone navigation/Windows BAT execution not independently validated. Full multiplayer not tested.
- Old and new attack bounds compared programmatically; unchanged. Rebuilt embedded art workshops. All six original failed recipes retained as negative controls. No online publishing.
- Reference landmarks fixture is generated from our own rig for test purposes, not captured human motion. No claim of real-world biomechanics ground truth; the solver is geometric, not a dynamics/force solver.

## Reproduce
`node --test tests/*.test.cjs tests/*.test.mjs`
`node tools/animation/intelligence-cli.cjs audit-all all-attacks.json`
`node tools/animation/intelligence-cli.cjs review 5L jab-review tools/animation/intelligence-examples/rejected-5L.json`
`python tests/browser-motion-intelligence.py`
`python tests/browser-practice-hitboxes.py`
See tools/animation/MOTION_INTELLIGENCE.md for CLI, MCP, schema and video instructions.
