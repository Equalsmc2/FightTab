# FightTab 1.18.22 performance validation

Compare the original 1.18.21 ZIP and this release on the same machine, browser,
viewport, power mode and feature settings. Never use reciprocal frame CPU as FPS.

The runtime still simulates at 60 Hz. Settings → Frame rate → 30 FPS only caps
rendering. Ordinary launch keeps diagnostics off. PLAY_FIGHTTAB.bat --perf2
opens the optional capture tool; it now attributes the world-space Golden Hour
background, foreground grading and transition separately.

## Reproduction

Install/use Node Playwright and its matching Chromium locally. From this project:

```
node tools/perf/perf-cli.cjs bench <reference> --trials 3 --out before.json
node tools/perf/perf-cli.cjs bench . --trials 3 --out after.json
node tools/perf/perf-cli.cjs compare before.json after.json
node tools/perf/perf-cli.cjs parity <reference> . --frames 300 --out parity.json
node tools/perf/perf-cli.cjs temporal . --out temporal.json
node tools/perf/cloth-parity.cjs <reference>
node tools/perf/cloth-parity.cjs .
node --test tests/*.test.cjs tests/*.test.mjs
```

The focused `checkpoint-review.cjs` runner adds guaranteed entry/hold/release
coverage, rather than assuming scripted attacks successfully activate the watch:

```
node tools/perf/checkpoint-review.cjs bench . static.json golden-static
node tools/perf/checkpoint-review.cjs bench . moving.json golden-moving-split
node tools/perf/checkpoint-review.cjs diagnostics . diagnostic.json golden-moving-split
node tools/perf/checkpoint-review.cjs parity . visual.json golden-moving-split
```

It invokes the real world's full-stop mechanism with a 72-tick entry, 160-tick
active period and normal release, eight real fighters, fixed seed, real renderer
and camera. This is a controlled renderer workload, not a bot match or a keyboard
activation test. Timing runs have no pixel readback. Parity runs save every canvas
hash and selected screenshots separately. Run three alternating before/after
trials; do not run other tests concurrently with measurements.

Use `tests/browser-checkpoint.cjs <projectRoot> <outputDirectory>` for actual
keyboard grabbing/throwing, taunt, watch charge/bank/activation, normal release,
cushion placement and map, plus the existing 240-tick 30/60 cap/contact-release
fixture and temporal cadence audit.

## Cache contract

Only the environment-only treated background is retained. Each lookup checks the
world object, full-stop start, room ID/bounds, native canvas dimensions, exact
snapped view, strength and dynamic paint signature. The renderer's signature
includes door state/HP/direction, breakable HP/broken state, lift Y/moving state,
spill bounds/type and frozen backdrop time. Foreground is restored to a separate
target before painting actors, props, shadows and flags. Boundary captures still
render the raw scene. Camera movement or any signature change repaints normally.
Direct workshop callers without a signature always repaint. If future runtime
editing changes static campus artwork, invalidate the renderer or extend this
signature; do not mutate art behind a valid signature.

The cache owns one additional native-size RGBA canvas per active renderer; it is
weakly keyed by renderer and does not retain a collection of views/rooms. Heap
measurements do not include all canvas/GPU storage. No lower resolution, reduced
particle count, altered animation sampling or simulation-rate change is used.

## Historical regression warning

The supplied 1.18.21 package fails two 1.15.1 collision-diagnostic hash tests on
this Windows/Node runtime, although their checked pixel hashes pass. Do not
overwrite those historical hashes. Compare the current reference and candidate
cloth fingerprints and native audit separately. A third baseline failure tested
the explicitly retired watch distortion; its replacement asserts that charging,
banking and frozen watches never reintroduce that distortion.
