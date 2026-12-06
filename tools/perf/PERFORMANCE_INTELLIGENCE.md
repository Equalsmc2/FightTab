# FightTab Performance Intelligence

The permanent profiling and regression framework (added in v1.15.4). Use it for **every** change that may affect
frame cost, and before accepting any optimization.

It has two parts:

| Part | File | Purpose |
|---|---|---|
| In-game harness | `docs/js/perf-intelligence.js` | Benchmark scenarios, a deterministic virtual clock, a seeded `Math.random`, scripted inputs, frame hashing, sub-system timers, memory and cache stats, and a real-hardware run with a JSON report. |
| CLI | `tools/perf/perf-cli.cjs` | Drives headless Chromium: bench, timers, exact pixel parity, CPU profile, screenshots and report comparison. |

## Zero gameplay overhead
The harness script is loaded by `index.html`, but its first statement returns unless the page was opened with
`?perf` **or** `window.FT_PERF` was set before the scripts loaded. It never wraps or patches anything during
ordinary play. Timers are installed only when a run requests them (`instrument`).

## Scenarios
All scenarios start a local 8-fighter game (4v4, seed 9). Fighters are grouped 35 px apart so they are all on
screen; inputs are scripted per seat (deterministic).

| Name | Content |
|---|---|
| `idle-1` | one fighter on screen (the other seven are moved far away) |
| `idle-8` | eight idle fighters |
| `locomotion-8` | run, jump, slide and double jump |
| `attacks-8` | all eight cycle through light/medium/heavy/directional attacks |
| `spins-8` | roundhouse, directional heavies, aerial spins and down-heavies (hard garment poses) |
| `props-8` | 40 physics props (trash cans, cones, balls, cans) among the fighters |
| `destruction-8` | 24 props near a breakable, plus attacks (debris and VFX) |
| `timestop-8` | two time-stop activations and their resumption while fighting |
| `split-8` | two local keyboard players: split screen with camera changes |
| `match` | a full 900-frame bot CTF match |

## CLI
Run these from the project root. Playwright and Chromium must be installed.

```
node tools/perf/perf-cli.cjs bench   .  [scenario,...] [--trials 3] [--out bench.json]
node tools/perf/perf-cli.cjs timers  .  [scenario,...]
node tools/perf/perf-cli.cjs parity  <referenceRoot> . [scenario,...] [--frames 300] [--out parity.json]
node tools/perf/perf-cli.cjs profile .  attacks-8 --out attacks.cpuprofile
node tools/perf/perf-cli.cjs compare before.json after.json
node tools/perf/perf-cli.cjs shots   .  spins-8 30,120,240 out-dir
```

- **bench** — warm-up of 60 frames, then N measured frames per trial. The median of the trials is reported:
  mean, p50, p95, p99, max and the count of frames over 16.7 ms. It also records memory and cache sizes.
- **timers** — wraps the main sub-systems:
  - simulation step
  - renderer frame
  - per-fighter draw
  - cel paint/blit
  - skirt solve
  - hair solve
  - skirt contact
  - uniform cloth
  - HUD
- **parity** — runs the same scenario on a reference build and the candidate, and hashes every presented
  canvas frame (FNV-1a over the RGBA data). The exit code is 1 on the first different frame, and the report
  says which frame. This is the exact-output gate: an optimization is accepted only when every frame of every
  scenario is identical.
- **profile** — a CDP CPU profile of the scenario. Use `tools/perf/inclusive.cjs` (or Chrome DevTools) to read it.
- The harness is injected from **this** checkout into whatever build root you pass. An older reference build is
  therefore measured with exactly the same scenarios and clock.

## Real hardware (the numbers that matter for 60 FPS)
Headless Chromium uses a software canvas on a 4-core VM. Its `drawImage`/`putImageData` costs are far higher
than on a GPU-accelerated browser, and it cannot show vsync. Use headless results only as a *relative* CPU
comparison between builds.

On the actual gaming PC:

1. Run `PLAY_FIGHTTAB.bat --perf` (or open `docs/index.html?perf` through `PLAY_FIGHTTAB.bat`'s local server
   by adding `?perf` to the URL).
2. Keep the tab focused and do not resize it. Each scenario runs with the real requestAnimationFrame.
3. The overlay prints FPS, presented-frame p50/p95/p99/max and renderer CPU.
4. **Download JSON report** saves `fighttab-perf-report.json`.
5. Optional query arguments:
   - `?perf&scenarios=idle-8,attacks-8` selects scenarios.
   - `&instrument` adds the sub-system timers.

## The optimization gate (mandatory)
For each change:
1. Measure (bench and timers or profile).
2. Make one isolated change.
3. Run `node --test tests/*.test.*`, which must report all pass.
4. Run `FT_ASSERT_STABILITY=1 node tools/animation/spatial-stability-audit.cjs out.json`, which must print
   *All selected native pixel and collision hashes match*.
5. Run `parity` against the immutable previous release for all ten scenarios. It must be IDENTICAL.
6. Check the cloth/collision diagnostics: the audit above, plus `complete-cloth` for garment work.
7. Inspect the frames visually (`shots`).
8. Run `bench` and `compare`.
9. Keep the change only if it is measurably faster. Otherwise revert it.

Exactness rules learned in v1.15.4:
- Keep the floating-point operation order. Write `reduce` sums as `0 + a + b + c`; `Math.hypot(...v)` is the same as
  `Math.hypot(v0, v1, v2)`.
- Cache keys must include every input. Validate cached tables against their source arrays (see `colorTable`,
  `rowSpans` and `sameRows` in char-reforged.js).
- Pooled buffers must be cleared exactly as freshly allocated ones would be. When a scan is restricted to a written
  window, the window must be conservative.
- Never quantize poses, lower the simulation rate, drop fighters, cloth, hair, collision or VFX, or lower the resolution.
