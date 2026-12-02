# FightTab 1.15.4 — Performance Reforging

- **Base:** v1.15.3 Rendering Optimization. The uploaded ZIP's sha256 is
  `dc4dfe65a1b7ee2807f20fa2d856efc7101790a0f829b8f3c475d55e3ce99d19`, and its per-file hashes are in
  `tools/perf/reports/1.15.4/reference-1.15.3-sha256.txt`.
- **Result:** every change is **exact output**. Every rendered frame of every benchmark scenario is
  pixel-identical to v1.15.3. The simulation, cloth, skirt collision, hair, art, animation, hitboxes, networking
  wire format and settings are unchanged. In headless benchmarks, frame CPU with 8 fighters fell by 25–39%.

## What changed (accepted optimizations)
All of them are in `docs/js/char-reforged.js` and `docs/js/hair-physics.js`. Each passed the full gate:
- Node tests
- native pixel/collision audit
- in-game exact parity on 10 scenarios × 300 frames
- benchmark

| # | Change | Why it is exact |
|---|---|---|
| 1 | **Colour lookup tables** for texture rows (`colorTable`). `fabric` and `LimbVolume.tri` read a prebuilt `colors[char]` table instead of doing a per-texel object lookup. | `table[r][q] === colors[rows[r][q]] \|\| 0`, and the code only writes when the value is truthy. The table is keyed by the exact palette and row array, and rebuilt if any row string changes (a regression test proves stale tables are caught). |
| 2 | **Cached row spans and spatial skirt rows** (`rowSpans`, `spatialSkirtRows`). | Same validation against the source strings. |
| 3 | **Pooled `LimbVolume` depth buffers** (per `paint()` call, released in `finally`). | `reset()` restores exactly the freshly-constructed state. No instance escapes `paint()`. |
| 4 | **Written-range tracking** (`lo`/`hi`) in LimbVolume. The composite, skirt coverage and outline loops scan only indices that were written. | Unwritten texels are the reset value, which the original loop skipped. Iteration order is unchanged. |
| 5 | **Hair compositing:** reused buffers, precomputed body proxy views, precomputed tail roots, and scanning only the written range. | Same arithmetic (`proxyView` is the same formula as `proxy`) in the same order. |
| 6 | **Hair and skirt solver micro-structure:** scalar Verlet step, inlined vector helpers, a `Float64Array` relax buffer and indexed loops in `evaluate`. | The floating-point operation order is kept, including `0+a+b+c` summation and `Math.hypot` argument order. |
| 7 | **Pooled composite mask** and a **windowed sprite-stamp scan** (only the sprite's possible footprint is visited and re-zeroed). | The window is the sprite grid's full diagonal plus 3 texels. A full-scan fallback handles non-finite input. |
| 8 | **Per-row clipping in `fabric`:** each scanline visits only the x-range where the texture row/column index can be valid. | The range is padded by one texel in texture space and two pixels on screen, and the original per-pixel test still decides. A full scan is used if any coefficient is non-finite. |
| 9 | **Partial reset of the hair scratch buffers:** only the range written by the previous call is reset. | The range is conservatively the whole buffer until the caller records what it wrote. |

Milestone 1 is changes 1–7. Milestone 2 is changes 8–9, which made fighter rendering 10–15% cheaper in a
repeated A/B against milestone 1.

## Results (headless Chromium, 1280×720, 4-core VM, software canvas; median of 3 trials, 60 warm-up frames)
These are frame CPU times on the deterministic virtual clock: the same inputs, the same random numbers and the
same frames on both builds. The full JSON is in `tools/perf/reports/1.15.4/`.

| Scenario | v1.15.3 mean / p95 / p99 ms | v1.15.4 mean / p95 / p99 ms | Δ mean | Frames over 16.7 ms, before → after |
|---|---|---|---:|---|
| idle-1 | 7.75 / 17.4 / 21.9 | 6.04 / 14.9 / 17.5 | −22% | 19 → 10 of 360 |
| idle-8 | 21.85 / 32.5 / 43.5 | 13.30 / 23.0 / 28.3 | −39% | 331 → 41 of 360 |
| locomotion-8 (run/jump/slide) | 27.65 / 40.3 / 46.9 | 18.47 / 28.7 / 37.1 | −33% | 600 → 335 of 600 |
| attacks-8 | 27.52 / 40.8 / 49.5 | 19.51 / 30.8 / 37.8 | −29% | 594 → 372 |
| spins-8 (roundhouse etc.) | 28.29 / 43.0 / 53.2 | 18.94 / 30.0 / 35.7 | −33% | 591 → 334 |
| props-8 (40 physics props) | 30.10 / 47.6 / 59.2 | 19.13 / 30.2 / 37.7 | −37% | 591 → 389 |
| destruction-8 | 28.53 / 42.8 / 54.7 | 20.14 / 30.8 / 35.4 | −29% | 594 → 463 |
| timestop-8 | 15.67 / 27.1 / 36.3 | 14.61 / 24.8 / 29.8 | −7% | 169 → 98 |
| split-8 (split screen) | 35.92 / 53.1 / 62.9 | 27.00 / 40.8 / 49.9 | −25% | 600 → 599 |
| match (full CTF, bots) | 12.72 / 24.8 / 35.1 | 8.70 / 18.1 / 24.0 | −32% | 192 → 60 of 900 |

Sub-system timers (`perf-cli timers`) show where the time is now:

| ms/frame | idle-8 1.15.3 → 1.15.4 | attacks-8 | split-8 |
|---|---|---|---|
| fighters (cel paint, secondary motion, blit) | 13.65 → ~5.7–6.5 | 19.12 → ~9.5–10.9 | 23.68 → 14.41 |
| skirt solve | 0.19 → 0.15 | 4.25 → 3.44 | 6.05 → 5.13 |
| hair solve | 1.14 → 0.20 | 1.16 → 0.21 | 2.38 → 0.38 |
| simulation (fixed 60 Hz) | 0.30 → 0.31 | 0.79 → 0.70 | 0.63 → 0.58 |

### Is it 60 FPS now?
- Not proven on your hardware yet. Headless numbers are software rendering on a small VM.
- The largest remaining headless cost (about 25–30% of a frame) is canvas `drawImage`/`setTransform`: blitting the
  baked campus layers and the final nearest-neighbour upscale to the 1280×720 screen. That cost is the same with
  1 or 8 fighters, and on a GPU-accelerated browser it is normally a small fraction of a millisecond.
- The 8-fighter CPU work that remains on the main thread is now about 6–11 ms per frame here (fighters plus
  simulation), which fits a 16.7 ms frame on a typical desktop CPU.
- **Run `RUN_PERF_BENCHMARK.bat` on the gaming PC** to get real presented-FPS numbers, and send me the JSON report.

## Verification
- **Node regression suite:**
  - 491/491 pass: the original 488, plus 3 new tests in `tests/performance-intelligence.test.cjs`.
  - The new tests check that the harness is inert, and that the cache invalidation works; the cache test fails on
    a deliberately broken build.
  - No tests were removed or weakened.
- **Native pixel and collision audit:** `FT_ASSERT_STABILITY=1 node tools/animation/spatial-stability-audit.cjs`
  reports that all 94 selected native pixel and collision hashes match. That covers the difficult garment poses,
  both uniforms and the stress fixtures. The audit's own run time dropped from 13.4 s to 8.2 s.
- **In-game exact parity:** for all 10 scenarios, frames 1–300 are IDENTICAL to v1.15.3 in both milestones
  (`parity-milestone1.json`, `parity-final.json`). That covers:
  - 8 simultaneous attacks, spins and roundhouses, both facings and both teams
  - sustained slides and jumps
  - time-stop activation and resumption
  - physics props and destruction
  - split-screen cameras
  - a full bot match
- **Broken fixtures:** a one-bit colour change in `fabric` is detected by parity (different from frame 0) and by the
  audit ("parity failed: 5L uniform 0"). A stale-cache bug (row validation disabled) is detected by the new Node test.
- **Gameplay determinism:**
  - The skirt-cache hit/miss counts after 9,600 frames are identical on both builds (28,748 / 6,477), which can
    only happen if the simulation and cloth inputs are identical.
  - The identical in-game frames above also show identical fighter positions, attacks, props and VFX on every frame.
- **Long session:** 9,600 frames of 8-fighter attacks, with forced GC.
  - v1.15.4 heap: 17.1 → 18.0 MB. v1.15.3 shows the same slow drift (15.7 → 16.4 MB), so it was already there.
  - The extra ~1.4 MB is the bounded pools and tables. The skirt cache stays capped at 512 and the canvas count
    stays at 1.
- **Real-time keyboard play** (Chromium, 8-fighter local match, player 1 on the real keyboard):
  - run, slide, double jump, J/K/L attacks, turn-and-roundhouse to the left, and the ability all responded
  - no page or console errors
  - the FPS counter read 60
  - screenshots inspected (`keyboard-play-grid.png`); skirt, shorts and hair are intact
- `FT.Perf` is undefined during ordinary play, so profiling has zero gameplay overhead.

## Rejected / not attempted (with reasons)
- **Worker or OffscreenCanvas paint of fighters:** it would need one frame of pipelining (a visible extra frame
  of latency) or a synchronous hand-off that costs more than it saves. Not done without your approval.
- **Pose quantization or reusing cels across nearby poses:** not exact. Forbidden by the brief.
- **Restructuring the campus background compositing:** the cost is mostly a software-canvas artifact here. Changing
  layer order or caching would risk exactness for little gain on real GPUs. Measure on hardware first.
- **Further `evaluate` (skirt collision) changes:** already tight. A faster contact solver would change the
  output, which would change cloth behaviour.
- **WASM / GPU skinning:** not justified by the profile yet.

## Known limitations / remaining bottlenecks
1. Headless split screen is still about 27 ms per frame: every fighter is painted for both viewports when the cel
   key differs, and the canvas blits are doubled.
2. The skirt contact solve still costs 3–5 ms per frame in attack-heavy 8-fighter scenes. Exact caching hits
   about 40–70% of the time.
3. Per-fighter cel painting is about 0.7–1.2 ms per fighter on this VM, because the hair changes every frame and
   so the cel cannot be reused.
4. Residual cloth imperfections from v1.15.3 are unchanged (pixel-identical): not hidden, not worsened.
5. Not verified here:
   - real GPU / vsync FPS
   - Windows execution of the BAT files
   - live online multiplayer
   - Firebase (untouched)

## Rollback
- Replace `docs/js/char-reforged.js` and `docs/js/hair-physics.js` with the v1.15.3 versions. They have no other
  dependants, and output is identical either way.
- Or re-extract `FightTab-1.15.3-Rendering-Optimization.zip`.
- The harness can stay: it is inert without `?perf`.
