# v1.5.0 — Motion Reforged test report

**Automated (Node):** `node --test tests/*.test.*` gives 187/187 passing. That is the 171 from 1.4.2 (including the 41 approved E2 cels, pixel-identical) plus:
- `sim-fingerprint.test.cjs`: identical scripted inputs (movement, jumps, dashes, the auto-combo and pursuit, grabs and carries, net, watch rev and time stop, LED volley) on 3 seeds reproduce the fingerprint recorded from the untouched 1.4.2 build. Gameplay outcomes are unchanged.
- `motion-reforged-anim.test.cjs` (15 tests):
  - the core registry
  - authored, non-fallback cels for 34 reachable movement and traversal cases
  - fixed bone lengths for all 96 new poses and the leg IK
  - E2 art hash equal to 1.4.2
  - planted-foot slip bounded to 0.7 per world unit in stance cels (1.4.2: 1.0) with no snaps
  - brake, skid, pivot and start sequence with presentation-only facing (and none while carrying)
  - eight-way air dash
  - wall-slide hand and foot on the wall face, ledge hands on the lip (within 1 px)
  - rope and net grips
  - pursuit contact pinned to the active ticks
  - mass-specific throws
  - counter phases (10 startup, 12 window, whiff, settle)
  - freeze and wall-time independence
  - guest pose identical when rebuilt from snapshot fields
  - footsteps on gait contacts

**Chromium, real game page (paused loop, real World stepped tick by tick with scripted inputs):** 21 sequences captured with no page errors and reviewed as zoomed frame sheets and at full and half speed:
- idle, accelerate, run, brake and reverse
- emergency stop and pivot
- run, jump, air dash, land and run
- jump types, double jump and fast fall, dash jump, air dash directions
- vault, slide under a desk, wall slide and kick, ledge grab and mantle
- landing roll, floor tech, rope climb
- net deployment and ally climbing, net entanglement
- full five-hit aerial pursuit
- heavy pickup, carry and throw; light pickup and throw
- counter whiff
- time stop, overlapping stop and resume

The same scripts run on 1.4.2 give the 10 side-by-side comparisons in `screenshots/motion/beforeafter`. Issues found and fixed during review: an over-reclined slide that pushed the tails through the floor, a hang that couldn't reach its lip, and clip setups that hid the real behaviour (a vending machine in the run lane, a wall slide that landed before the kick).

**Performance (same machine, headless Chromium, 2 alternating runs per configuration, `tests/perf-compare.cjs`):**

| Configuration | 1.4.2 render p50/p95 | 1.5.0 render p50/p95 |
| --- | --- | --- |
| 720p, 4v4 CPU | 4.3/6.8 ms | 4.2/6.6 ms |
| 720p, 2P split | 3.9/6.2 ms | 4.1/6.4 ms |
| 1080p, 4v4 | 4.3/6.9 ms | 4.2/6.5 ms |
| 1080p, 2P split | 4.6/7.4 ms | 4.5/7.1 ms |

Frame times match between builds (the 1080p split screen runs at 33 ms in both, a property of this machine).

**LAN (two Chromium clients, `tools/serve.mjs --lan`, `tests/browser-movement-lan.cjs`):** PASS. A guest performed the full keyboard pursuit route (liftPalm through flightMeteor) with the defender's damage replicated.

**Not tested:** live internet/Firebase play, Windows launchers and the uploader (never executed), real-GPU timings, a human play-feel and readability review.

---

# v1.4.2 — Streamlined release

Removed the dedicated movement laboratory, its UI, standalone HTML and build script. Normal Practice and the separate animation viewer remain. No movement or combat tuning changed from v1.4.1. Prior lab references below are historical. Internal movement benchmarks and engine tests remain available.

---

# v1.4.1 — Weighted Momentum

Targeted movement retune of v1.4.0 based on player feedback that movement was too fast. New default: run 6.0, acceleration .40, braking .34, reversal .58, traction .10, air max 6.5, air acceleration .66, air braking .075, ground dash 10.0, air dash 11.0, dash retention .90. Jump heights and combat cancel rules unchanged. Prior Expressive Momentum is retained under `Expressive Momentum (1.4.0)` in the lab. Slide entry threshold is 64% of run speed (previously 68%) so early slide inputs still work with slower acceleration. Slide regression uses a longer traversal window to account for reduced speed.

Independent engine benchmark: max run 7.35 -> 6.0, run-up 10 -> 15 frames, reversal 6 -> 11 frames, coast 33.90 -> 49.98 px, dash carry 86% -> 90%. 171/171 automated tests passed including the new weighted-momentum regression and existing five-hit aerial pursuit, time stop, object physics, traversal and snapshot tests. Standalone movement lab rebuilt from shipping engine. Chromium navigation was blocked by environment administrator policy; no new hands-on, live multiplayer or Windows verification. No deployment.

---

## Prior release history

# FightTab 1.4.0 · Movement Reforged validation

## Results

| Check | Result |
| --- | --- |
| Deterministic simulation and regression suite | 170 passed, zero failed, zero skipped. The unmodified 1.3.3 baseline passed its 149 tests. |
| Practice and actual keyboard control | Chromium completed all five pursuit hits, reached each preset's expected run speed, exported tuning to JSON, restored saved tuning, vaulted a desk and returned to a six-fighter match using the release physics. Passed on both the normal site entry and the standalone HTML. |
| Remote guest's pursuit combo | Two Chromium clients connected through the local LAN relay. The guest used keyboard inputs. The host confirmed Lift Palm, air jab, knee, spin and meteor in order. The guest saw defender health decrease. |
| Eight-client LAN match | One host and seven guests joined. Every guest moved through keyboard input and the host processed the attacks. No page errors. |
| Personal time, presentation and props | Browser checks covered split-screen resume, frozen objects, delayed projectile contact, collisions from desk through two balls to a fighter, decoded audio and fallback when a sample was missing. |
| Performance sample | Across 600 Chromium frames with eight fighters and 61 props, frame time was 16.7 ms median, 16.8 ms at p95 and 50 ms at p99. Simulation step p95 was 0.9 ms. This is a single headless Linux run. |

The inherited 1.3.3 browser presentation check assumed an early minimum watch charge and failed on the original build. The updated check waits for sufficient simulated charge before triggering the watch. It then verifies activation, cancellation, frozen furniture, combat sound and 4v4 startup. The original simulation rules for charging the watch are retained.

## Seeded School Rivalry matches

Scores show the two schools in the same order on each build. Doors count transitions over the match. The eight-minute limit ended the 1.4.0 3v3 seed 1 match with a one-point lead and the 4v4 seed 2 match in a draw.

| Teams | Seed | 1.3.3 score, time | 1.4.0 score, time | 1.4.0 rooms | 1.4.0 doors | 1.4.0 KOs |
| --- | ---: | --- | --- | ---: | ---: | ---: |
| 3v3 | 1 | 3–2, 4:29 | 0–1, 8:00 | 13 | 269 | 17 |
| 3v3 | 2 | 1–3, 7:00 | 1–3, 4:15 | 15 | 226 | 7 |
| 4v4 | 1 | 3–1, 6:21 | 2–3, 6:19 | 13 | 467 | 19 |
| 4v4 | 2 | 2–1, 8:00 | 2–2, 8:00 | 13 | 408 | 30 |

These seeds exercise traversal, scoring and match completion. They are a small sample for evaluating competitive balance. The lab lets a human compare maneuverability and combo timing on the same course. Outstanding hands-on checks include physical controllers, Windows launcher and uploader execution, separate devices and live Firebase/WebRTC rooms.

## Reproducing the checks

From the extracted game folder, run `node --test tests/*.test.cjs tests/*.test.mjs` and `node tests/movement-bench.cjs`. For keyboard checks with Python Playwright and Chromium installed, run `python tests/browser-movement.py` for the site and `python tests/browser-movement.py FightTab-Movement-Lab.html` for the standalone lab. Set `FT_CHROMIUM` to use a specific Chromium executable. The lab can be rebuilt with `python tools/build-movement-lab.py`.

The complete movement measurements and default configuration are in [MOVEMENT_REFORGED.md](MOVEMENT_REFORGED.md). Earlier validation notes follow.

# v1.0.2 micro-patch validation

`node --test tests/*.test.cjs tests/*.test.mjs`: 36/36 passed on Linux. Five new checks cover underhand LED rise/fall, repeated grounded slide toggling, floor propulsion, wall recoil/free-air momentum, and frozen stroke deferral. Existing art screenshots are historical. Browser/controller/Windows/live Firebase not retested. Rotated instrument collisions use a conservative axis-aligned bounding box, not full rigid-body contact geometry.

# v1.0.1 micro-patch validation

`node --test tests/*.test.cjs tests/*.test.mjs`: 31/31 passed on Linux. Includes the original 28 checks with updated hold inputs and three new charge/stacking checks. Browser, controller hardware, Windows and live Firebase were not retested. Existing screenshots and the historical report below are from the original build.

# Test results

Environment: Linux container, 4 vCPU Intel Xeon @ 2.10 GHz, Node.js 22.23.5, headless Chromium via Playwright (pre-installed). No GPU, no Windows machine, no real human players, no live Firebase access. Categories are kept separate below.

## A. Static / simulation tests (Node)

Command (from this folder):

```
node --test
```

Output (abridged to the result lines):

```
ok 1 - movement: run, short hop vs full jump, double jump, fast fall
ok 2 - drop through a one-way platform and climb stairs only when holding up
ok 3 - air dash and instant air dash
ok 4 - normals: every ground and air move starts and ends
ok 5 - hit-confirm chain L > M > up-H launcher > jump cancel, whiffs do not cancel
ok 6 - damage scaling and hitstun decay end long combos (no infinite)
ok 7 - guard blocks, low hits standing guard, parry punishes
ok 8 - grab beats guard; throw escape works; ally can be carried and hops off
ok 9 - counter: valid window negates the hit and starts a short room-local mini stop; whiff recovers
ok 10 - LED scatter: six small pieces, per-target damage cap, finite lifetime, no friendly fire
ok 11 - trombone: short heavy toss, second press extends the slide, retrieval and recall
ok 12 - wire lasso: latches to a fixture and reels; once per airtime; misses recoil
ok 13 - time stop: room-local freeze, first damaging hit resumes exactly once, global clock runs
ok 14 - time stop: manual end, leaving the room, expiry, simultaneous users clash
ok 15 - time stop: thrown object freezes after a few personal frames and resumes with its momentum
ok 16 - doors: interact to enter, dashing into a closed door does not pass, slam both directions
ok 17 - barricade: a heavy prop on the far side blocks ordinary entry
ok 18 - banners: steal, capture with own banner missing, KO drops, own team returns, timed return
ok 19 - simultaneous captures in one tick are both counted
ok 20 - friendly fire: allied attacks and team-owned objects do not hurt teammates
ok 21 - breakables: window needs a real impact; skylight survives a normal landing
ok 22 - determinism: same seed and inputs give the same world
ok 23 - no starting prop blocks a doorway
ok 24 - coalesced relay writes preserve action edges and never deliver a packet twice   (v0.6 test, unchanged relay)
ok 25 - a listener that missed updates receives match start and newest snapshot         (v0.6 test)
ok 26 - merge preserves existing unrelated rules and is repeatable for database         (v0.6 Firebase setup test)
ok 27 - merge preserves existing unrelated rules and is repeatable for db
ok 28 - ambiguous and locally edited rules stop cleanly
# tests 28
# pass 28
# fail 0
```

## B. Simulated CPU matches (Node, seeded, all 6/8 seats CPU)

```
node tests/match-run.cjs 6 3 normal
node tests/match-run.cjs 4 4 normal
```

| Seed | Size | Score | Time | KOs | Rooms visited | Door uses | Slams | Time stops | Longest gap without a capture |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 3v3 | 2–1 | 480 s | 43 | 11 | 405 | 0 | 5 | 171 s |
| 2 | 3v3 | 2–2 | 480 s | 41 | 13 | 416 | 1 | 4 | 245 s |
| 3 | 3v3 | 1–2 | 480 s | 41 | 11 | 376 | 0 | 11 | 243 s |
| 4 | 3v3 | 2–1 | 480 s | 35 | 14 | 386 | 0 | 9 | 224 s |
| 5 | 3v3 | 0–1 | 480 s | 47 | 11 | 360 | 0 | 11 | 385 s |
| 6 | 3v3 | 0–2 | 480 s | 45 | 12 | 372 | 0 | 4 | 261 s |
| 1 | 4v4 | 0–1 | 480 s | 61 | 12 | 446 | 1 | 13 | 343 s |
| 2 | 4v4 | 0–0 | 480 s | 63 | 14 | 508 | 0 | 7 | 480 s |
| 3 | 4v4 | 2–0 | 480 s | 61 | 12 | 504 | 3 | 12 | 391 s |
| 4 | 4v4 | 1–0 | 480 s | 58 | 12 | 477 | 1 | 13 | 353 s |

9 of 10 matches scored; one 4v4 seed ended 0–0. (Before the last CPU change — carriers using time stop to escape and passing ahead to teammates — it was 7 of 10; the earlier run also had one 3v3 match won 3–1 at 329 s.) None reached three captures in this sample. Bots use LEDs (11–43 per match), trombone (3–17), time stop, doors and ladders; they rarely land counters (0–1) or lasso latches (0–1). These numbers show the objective loop works end to end; they say nothing about human fun or balance.

## C. Real browser (Chromium, served from `tools/serve.mjs`)

- `node tests/browser-screens.cjs` — drives the real page: menu, school select, a rivalry match, campus map, practice (all four specials, full time stop, slam door, stairwell ladder to roof, Suncrest cafeteria), split-screen local versus. **No page errors.** Output: `screenshots/01…14`.
- Manual scripted checks earlier in development caught and fixed: short key taps lost inside a frame; buffered direction lost on chained moves; practice panel overflow.
- `node tests/browser-perf.cjs` (1280×720, 4v4 CPU match, 600 frames):
  `{"fighters":8,"props":61,"frameMs":{"p50":16.7,"p95":16.7,"p99":16.8},"simStepMs":{"p50":0.1,"p95":0.3},"renderMs":{"p50":0.4,"p95":0.9}}`
  Frame pacing held 60 fps. Render time is JavaScript-side command recording in headless (software) Chromium; GPU rasterization cost on a real desktop is not captured. Input-to-visible latency was not instrumented.

## D. Network

### LAN, real browsers (8 independent Chromium contexts, one machine)
```
node tools/serve.mjs --lan --port 4180
node tests/browser-lan.cjs 7
```
Host + 7 guests joined by invite code, lobby filled 4v4 (8 human seats, no CPUs), host started; each guest held "left" for 0.7 s and pressed light. On the host every guest's fighter moved (−146 px for those who reached the gym wall, −246 to −293 px otherwise); each guest's predicted position converged to within a few pixels of the host after release. **PASS, no page errors.**

This test also exposed a real bug, now fixed: in relay/LAN mode a held direction was de-duplicated by the relay writer and released by the host after 0.5 s (fighters used to stop after −186 px).

### LAN with conditioning (120 ms latency, 30 ms jitter, 5 % loss on unreliable frames, both directions)
```
node tests/browser-lan.cjs 5 120,30,5
```
All 5 guests' fighters moved on the host (−146 px at the wall, −246 to −293 px otherwise); guest and host positions agreed within 5 px after release. **PASS, no page errors.**
A per-tick trace (`hold 11923 / guest 11867`) shows the predicted local fighter leading the host by roughly the conditioned latency and converging exactly once the key is released.

### Not tested
- **Live Firebase (Enter) rooms and internet WebRTC were not exercised in this session** (no authorization to create documents in the live project). The room/relay code is the v0.6.0 code with only the profile/edition changes; it should behave as before, but it needs a real two-household test.
- Real WAN latency, NAT traversal, TURN, mobile networks.
- Disconnect/reconnect beyond the idle-on-leave rule.

## E. Not done
- Human playtests (none; balance and fun are unverified).
- Windows execution of the BAT/PowerShell launchers and uploader.
- Physical gamepads.

## 1.0.4 regression
`node --test tests/mechanics.test.cjs tests/relay.test.cjs tests/setup.test.mjs`: 37 passed, 0 failed. Added a simulation check for six upward launches, distinct measured apex heights and travel distances, descent, and both facing directions. Existing LED damage cap, friendly fire, expiry, charged stop, stacked knockback and trombone tests pass. No new browser, live Firebase or Windows runs.

## 1.0.5 — Visual pass
- Node test suite: 37 passed, 0 failed.
- Chromium: rendered a sprite sheet from the actual new renderer, including every defined normal move and all specials; menu and practice mode rendered using the actual game scripts in an inline page (local file navigation blocked by the environment). No page errors during the checked scenarios.
- Full manual playtesting, live Firebase and Windows uploader not tested.


## 1.0.6 — Compact Canary
37/37 automated tests passed (mechanics, relay, setup). The 33-pose sprite sheet rendered in Chromium with inline source and no page errors. Direct file navigation was blocked in this environment; no full gameplay or live network retest was performed.


## 1.0.7 — Smear Frames

39/39 Node tests passed (37 existing plus two frame-window tests). Chromium rendered the inline preview and 420 normal-attack pose samples across both directions and school palettes without page errors. Full browser gameplay and live multiplayer not retested. Local file navigation was blocked; preview used the actual renderer scripts in an inline page.

## 1.0.8 — Combat Choreography
49/49 Node tests: 39 baseline + 10 auto-combo tests. Six chains connect on stationary dummy in both directions; hold, whiff, manual branch, directional override, opt-out, and explicit charge tested. Chromium inline preview rendered six simulated routes with actual character renderer, 300 samples, no JS page errors. Full local page blocked by environment (ERR_BLOCKED_BY_ADMINISTRATOR); no actual full game or live network retest. New multiplayer protocol fields reviewed but not tested across clients. Balance is provisional.

## 1.0.9 — Animation & Impact

`node --test tests/*.test.cjs tests/*.test.mjs`: **52 passed, 0 failed**. Includes the 49 existing tests plus finite/distinct pose coverage, all normal move frame windows and all 54 sample assets/provenance. JS syntax checks pass. Chromium: actual game scripts loaded inline (normal navigation returned ERR_BLOCKED_BY_ADMINISTRATOR); fetched/decoded all 54 assets with intercepted local files. Scripted keyboard E hold triggered one full stop; E press manually released it; captured actual activation and resume sample playback. Verified opt-out did not start sampled audio. Two simulated strikes on a frozen chair left x=1740 unchanged and accumulated two impulses; displayed live markers. Eight fighters rendered during local 4v4 smoke. No page errors. All six routes re-rendered at 50 frames each and connected in deterministic simulation. Local server HTTP check returned `audio/mpeg` for MP3. Not a human playtest; LAN / Firebase / Windows and actual perceived mix quality not independently verified.

## 1.0.11 verification
`node --test tests/*.test.*`: 58 passed, 0 failed. Old charge tests updated for new controls; threshold cases 0/90/120/121/240 frames, cap, retained charge, movement and no passive recharge covered. Chromium: actual game scripts inline because navigation blocked, banked 101 frames using S+E, E activates, E cancels; all 54 supplied audio samples decode, two frozen chair strikes accumulate, eight fighters render, zero page errors. Live multiplayer and Windows not tested.

## 1.0.13 — Side Profile & Compact Combat
- `node --test tests/*.test.*`: 59 passed, 0 failed, including new per-frame limb-length bounds across attacks and locomotion/special poses. All six auto-combo routes pass both directions; manual launch/jump cancel remains tested.
- `python tests/render-choreography.py`: pose sheet and all six simulated combo GIFs rendered in Chromium (300 sampled frames), zero page errors; observed full 4/3/3/3/3/3 hit chains. The pose sheet was visually inspected.
- Shorter attack rectangles are a balance change; fixed forward motion added to launcher/rising palm, upward and forward motion to air snap kick, increased forward movement of aerial backfist. No tracking or forced target adjustment. Body collision and hurtboxes unchanged. Legacy sprite styles not reauthored. Windows/live multiplayer and human balance testing not performed.

## 1.0.14 validation
63/63 Node tests passed. Added same-frame counter, guard-to-counter and active window, exact three-frame activation, and interruption/charge retention tests. Existing timing tests adjusted for intentional startup. Browser/live multiplayer and Windows uploader execution not retested.

## v1.0.15
64/64 Node tests passed. New gait test checks foot travel, lift, ground height, loop closure and braking in both directions. Chromium rendered 28 two-fighter preview frames without errors. Live gameplay and Windows uploader not retested.

## v1.0.16 — Fabric, Hit Particles & Locked Watch

- Both legs render behind a pelvis-aligned skirt with knee-responsive hem and pleats. Refined anticipation/recovery, idle, jumps, dashes and defensive poses; existing gait and attack data unchanged.
- Confirmed hits emit short contact flashes, moving directional sparks and tumbling fragments. Reduced-effects setting lowers particle count; effect count and lifetime are bounded.
- Hold E with an empty watch to rev; release to lock the bank (0.5 s minimum, 5 s maximum). The next press activates the entire bank after the existing three-frame startup, even if held or combined with down. No top-ups. Hits interrupt revving and lock valid charge; startup interruption retains it. Counter still uses a bank over 2 seconds and otherwise grants 2 seconds without consuming the bank. HUD displays BANK, REV, SET or STOP. Bot and controls updated.
- 68/68 automated tests passed, including no-top-up behavior, counter thresholds, animation/skirt coverage and particle lifetime. Updated renderer pose sheet and combo GIFs included. Live multiplayer and Windows execution not retested.

## v1.0.17 — Sound Direction & Animation Timing
- Reaudited 61 supplied sound samples by original filename, source category, decoded waveform and duration; trimmed leading silence and excess tails, level-matched short sounds and preserved the time-stop/resume recordings. Source and measured processing details are in `docs/audio/sources.json`.
- Punch/kick and swing routing follows the actual move; glass LEDs, metal instruments, cans, throws and doors use appropriate contact cues. Counter and manual freeze both use supplied time-stop and resume audio. Rev pulses follow the visible watch pull cadence; quiet local footsteps track traveled distance. Existing synthesized fallback and volume controls remain available.
- Neutral arms hang closer to the torso. Normal attack windup/recovery and selected defensive/special recovery interpolation are snappier; contact frames, run gait, move data and collision rules are unchanged.
- 70 automated tests passed. All 61 files decoded using Chromium WebAudio and representative real event calls started the expected sample buffers; six real-renderer combo previews (300 frames) completed without page errors. Browser normal page navigation was blocked, so the audio smoke test used in-memory asset transport. Human listening, full browser gameplay, live multiplayer and Windows publishing were not verified. No public deployment. Supplied commercial-game audio licensing has not been verified.

## 1.1.0 — Campus Reforged
**Automated (Node):** `node --test tests/*.test.*` → 81/81 pass (70 from 1.0.17 + 11 new), also from a fresh extract of the ZIP.
- `geometry-signature.test.cjs` (3): hashes of rooms, solids, platforms, doors, breakables, ladders, lift, switches, lasso anchors, props, prop kinds, nav graph, spawns, banner stands and campus dimensions match 1.0.17 exactly; an 8-CPU 2400-tick seeded replay hash is identical (simulation untouched).
- `environment-art.test.cjs` (8): every room bake is world-aligned and exactly the room's size; facades and cut sections bake; painters use only flat colours (no gradients); every physical prop has an outlined pixel sprite; every door/breakable/ladder/lift/switch state draws; bakes are cached; particle cap (≤260) holds and particles neither move nor age inside a stopped room, then resume; real platform kinds are unchanged.

**Browser (Chromium, real game page from `tools/serve.mjs`):**
- `browser-tour.cjs`: all 17 areas captured before (1.0.17) and after, no page errors → `screenshots/before`, `screenshots/after`, contact sheets.
- `browser-interactions.cjs`: door transition, stair climb, roof run/jump, window cracked/shatter/after, prop flight/impact, frozen debris + stored force, time resumes, local split screen, 4v4 combat — no page errors → `screenshots/reforged`, `screenshots/reforged_interactions_contact.png`.

**Performance (same machine, same session, headless Chromium, software GPU, 4 vCPU):** `node tests/perf-compare.cjs <1.0.17 URL> <1.1.0 URL> 3`. Each configuration alternates baseline/new runs 3 times; each run = 600 rAF frames after a 1.2 s warm-up, seed 9; numbers are medians of per-run percentiles. Render = time inside `Renderer.frame` (all views).

| Viewport | Mode | Render p50 / p95 (1.0.17) | Render p50 / p95 (1.1.0) | Frame p50 / p95 (1.0.17) | Frame p50 / p95 (1.1.0) |
| --- | --- | --- | --- | --- | --- |
| 1280×720 | 4v4 CPU, 8 fighters | 0.9 / 2.0 ms | 2.7 / 4.7 ms | 16.7 / 16.7 | 16.7 / 16.7 |
| 1280×720 | 2P split | 0.8 / 1.8 ms | 2.8 / 4.0 ms | 16.7 / 16.8 | 16.7 / 16.7 |
| 1920×1080 | 4v4 CPU | 1.0 / 1.9 ms | 2.9 / 4.3 ms | 16.7 / 16.7 | 16.7 / 16.8 |
| 1920×1080 | 2P split | 0.9 / 2.2 ms | 3.1 / 4.5 ms | 16.7 / 16.7 | 16.7 / 33.3 |

Render cost roughly triples (pixel pipeline + upscale) but stays far below the 16.7 ms budget; every configuration holds 60 fps at the median. The one 33.3 ms p95 (1080p split) was investigated: a dedicated profile of that case measured combined two-view render time ≤ 8.3 ms worst-case and 1 frame over 20 ms out of 600 per run, so the outlier is scheduler noise on the shared machine rather than render cost. Room/facade bakes (facades 50–90 ms each) are now pre-baked one per idle tick while the menu is up, so the first trip outdoors does not hitch. Real-GPU / Windows numbers not measured.

**Not tested:** live Firebase/internet play, LAN with 1.1.0 clients, Windows launchers, the uploader (never executed; no PowerShell available), human play-feel review.

## v1.2.1 face-only regression
`node --test tests/*.test.cjs tests/*.test.mjs`: 97 passed, 0 failed.
Added grid dimension/pivot/palette and eye-count tests. Rendered 11 state cels with original renderer and compared source hashes to 1.2.0. Gameplay/animation/carry modules unchanged. Windows uploader and live multiplayer not run for this cosmetic update.

## v1.2.2 — Anime Face
97/97 existing automated tests passed. Rendered actual rasteriser state cels and compared front and side against 1.2.1. Windows and live multiplayer not tested. No deployment.

## v1.2.4 — Exact E2
Restored the selected E2 design from the original Soft Pastel lab: exact 15×14 grids, [8,13] neck pivot, palette, hair root/shape and front-view layering. 41 reference cels match the original preview byte-for-byte, including all 36 heavy-animation ticks. Added permanent cel-hash regression. Body skeleton, animation definitions, simulation, carrying, maps, networking and audio unchanged from 1.2.2. Supersedes the inaccurate 1.2.3 artwork. Windows and live online play not retested; no deployment.

## v1.2.5 — Free Specials, Physical Flags & 360° Guard
103/103 automated Node tests passed (including the existing 41-cel E2 pixel hash check, rear melee and projectile guards in both facings, repeated specials without cooldown, explicit flag pickup and release, and eight reversible ladder cels with fixed 3D bone lengths). Existing geometry signature still matches; replay is checked for repeatability rather than identical historical outcome because gameplay rules changed intentionally. Chromium in-memory lab smoke test rendered climbing and a held flag, with zero page errors. Full live match/browser navigation, live Firebase multiplayer, Windows launch and uploader were not tested. No deployment performed.

## v1.2.6 — Living Hair
- `node --test tests/*.test.cjs tests/*.test.mjs`: 109/109 passed (103 baseline + six hair tests). The original 41 static E2 reference cels retain their exact hashes; dynamic hair is intentionally different. Tests cover chain length, anchoring, independent state, acceleration/braking, freeze/duplicate layered draw, reset, high-refresh constant-motion results and actual renderer integration.
- Chromium in-memory scripts: lab loaded; run, climb, banner and hair toggle exercised without page errors. Real `Renderer.frame` ran 90 frames with eight colocated fighters and all eight hair states present; synthetic movement and freeze, no errors (rough p95 12.9 ms in this software-rendered environment, not a full-match benchmark).
- Full browser navigation, human play-feel, Windows uploader and live multiplayer not retested. No deployment. The game protocol remains unchanged.

## v1.2.7 — Gym Net & Personal Time
- Up special (W + O; A/D + W + O offsets placement) replaces wire lasso with a rectangular knotted gym rope net. One net per caster; 270 active simulation ticks including six unfolding ticks; recasting replaces the old net without a cooldown. Clear spans are selected within room bounds, nearby fixtures can receive visible support ropes, and smaller spans are tried in tight spaces. A clear span without a fixture is an emergency suspended net; placement can fail if no clear span exists.
- Owner/team hold up or down in reach to attach; WASD traverses the net, jump detaches. Opponents touching the active net are immobilized in a tied-rope pose, eight fresh input presses escape; maximum 150 personal ticks, or escape on a hit, expiration or replacement. No repeat trap by the same net after escape. Flag/prop carriers drop on entanglement. Net is a simulation entity rather than a projectile, with team ownership and synchronized snapshots. Net lifetime pauses in another player's room stop unless the owner is active.
- Watch rev requires 120 earned ticks (2 seconds); earlier release or interruption discards the charge. Five-second cap, bank locking and three-frame normal activation remain. Counter default is 60 ticks (1 second); a valid bank (at least 120 ticks) is consumed instead. Frozen players can spend a valid watch bank instantly with E. Multiple room-local stops now coexist and expire independently. First damaging hit, manual cancel, leaving the room or KO still ends only the owner's stop. Frozen players without an active stop see the last rendered viewport and HUD, including split-screen isolation.
- Existing E2 face, reactive hair, object carrying, flag pickup, 360-degree guard, maps and regular attacks preserved. The internal casting state remains named lasso for legacy art compatibility; no wire is cast by the current move. Network edition changed, so all players must update.
- 112 automated tests passed, including intentional new rules replacing old wire/charge/clash assertions and new net and overlapping-stop cases. Chromium full game page smoke (local HTML and scripts injected in-memory because ordinary navigation is blocked): net cast, enemy trapped, frozen canvas held pixel-identically across frames, E wakes into overlapping stop, no JS errors. Live internet/LAN multiplayer, Windows uploader and human play-feel not tested. No deployment.

## v1.2.8 — Tactical Bots & Frozen Sight
- Reworked CPU decisions: role-based flag recovery, escort, interception and raid, hit-confirmed attack cancels, range-aware move choice, difficulty-dependent threat response, counters, thrown prop avoidance, net use and escape, valid watch banking and escape from overlapping stops. Bots output standard input bits; simulation, move timing, carrying and art modules remain unchanged.
- Frozen local viewport captures its first rendered stopped frame, including the room-local time-stop effect and static border/message. A valid watch bank prompts the player to use their watch. The captured HUD and camera are held without live updates until movement resumes. The live map is closed during frozen sight. Each viewport maintains its own latch.
- 120/120 automated tests passed (8 new AI tests). Three normal-difficulty seeded 4v4 matches scored 11 captures versus 2 in v1.2.7, with all new matches producing captures. This is a small sample, not a guarantee of match quality. Chromium in-memory full-game smoke confirmed the stopped frame differs from the live image, the stopped canvas remains pixel-identical across subsequent frames, and E restores live sight and movement. No browser page errors. Live network, split-screen frozen sight, Windows execution and human play-feel not independently retested. No deployment. Network edition unchanged because gameplay rules and snapshot schema are unchanged.

## v1.2.9 — Shared Time
`node --test tests/*.test.cjs tests/*.test.mjs` — 128/128 passed. Added eight regressions covering both activation orders, eight simultaneous users with independent expiry, interrupted cast startup, real melee, block and prop contacts, frozen-target cancellation, final coherent freeze flags/resume events, and mini-counter overlap.
`python tests/browser-shared-time.py` — Chromium loaded actual game modules and exercised local split screen with real keyboard inputs. First player stops time, second sees held view, second spends own bank and both viewports update and fighters walk, second timer expires and their view freezes again, final stop expires and both views resume; zero page errors. The expiry portion shortened timers for the browser test; full duration and independent expiry are checked in simulation. Live internet/LAN and Windows execution not tested.

## v1.3.0 — Net, Counter & Audio
- `node --test tests/*.test.cjs tests/*.test.mjs`: 131/131 passed, including revised counter startup/active/recovery boundaries and three new net cases (no aerial refill, real landing restoration, allied immunity, deduplicated enemy damage, destruction and occupant release, and frozen-net damage applied on thaw). Existing shared-time, carrying, objective, and character-art tests also passed.
- `python tests/browser-audio.py`: 61/61 files decoded; representative combat/time-stop/resume events started the correct supplied audio; no page errors.
- `python tests/browser-audio-fallback.py`: missing-all-assets scenario, browser gesture unlock succeeds, analyser observes nonzero output for synthesized combat/time effects; no page errors. This is a signal/routing test, not a human listening test.
- `python tests/browser-shared-time.py`: both players walk during overlapping personal stops; independent expiry re-freezes only the expired player; final expiry restores both; no page errors.
- Uploader opt-in uses explicit forced staging of selected audio files. Windows BAT execution and real GitHub publication were not tested; no deployment. Live network and human play-feel not tested. Commercial sample redistribution rights not verified.

## v1.3.1 — Net Combos & LED Burst
`node --test tests/*.test.cjs tests/*.test.mjs`: 138/138 passed (131 existing + 7 new). New coverage: actual heavy launch into net, high-speed movement substeps, exit/re-entry immunity, frozen and invulnerable trapping exclusions, seeded variation/replay/mirroring, single-use world contacts, per-target damage cap, friendly-fire exclusions, guard and frozen LED behavior. `python tests/browser-net-led-contact.py`: browser build rendered heavy-launch trap and LED contact particles without page errors (held input for 100 ms to ensure a simulation input tick). `python tests/browser-audio-fallback.py`: all 61 samples missing; new LED burst and other existing fallback effects produce nonzero waveform (LED burst peak 0.168 on this run). Browser HTML loaded with inline local scripts; no live online/Windows test or human listening assessment. No deployment.

## v1.3.2 — Chain Reactions
- `node --test tests/*.test.cjs tests/*.test.mjs`: 146/146 passed (138 prior + 8 new). New checks: mass-aware normal impulse and energy loss; desk→ball→ball→fighter chain and attacker credit; vertical collision and grounded support; frozen stored impulse and deferred damage; held/LED/debris exclusions; damage versus mass and speed; high-speed substep contact and friendly-fire protection; actual heavy attack into a desk/ball chain. Existing deterministic 8-CPU replay test, carry, LED and shared-time tests pass.
- `python tests/browser-prop-chain.py`: actual game renderer and live simulation in Chromium (in-memory local HTML/scripts). Desk→ball→ball→opponent; two or more collision events, target HP 91, no page errors. Screenshot `screenshots/prop_chain_1.3.2.png`.
- `node tests/match-run.cjs 1 4`: seeded full 4v4 CPU match completed 1–3 after 405 simulated seconds, 31 KOs, 15 rooms. Not a broad balance evaluation.
- Limitations: axis-aligned collision bounds, approximate rotation, no solid collision for held props/flags or tiny debris/LED targets; initial damage curve and restitution need human playtesting. Live LAN/online, Windows BAT and human audio listening not independently tested. No deployment.

## v1.3.3 — Time Resume
- `node --test tests/*.test.cjs tests/*.test.mjs`: 149/149 passed. Three new tests cover exact reveal tick boundaries, stationary fighters and stored projectile velocity, no charge spending while held, other-room movement, full/mini overlap and hit cancellation. Eight existing tests updated to account for the new intentional delay before thaw; their original momentum/net/LED assertions still run.
- `python tests/browser-time-resume.py`: actual Chromium local split-screen game with keyboard input, shortened final timer for deterministic test; both viewports captured the changed scene, the underlying canvases remained byte-identical during reveal, fighter/projectile positions held, stored projectile moved afterward, no page errors. Screenshot `screenshots/time-resume.png`.
- `python tests/browser-shared-time.py`: passed simultaneous movement, independent expiry, final reveal and release. Guest snapshot wiring inspected, not live network tested; delayed snapshots may shorten the visible portion of the host-timed transition. Windows uploader not executed; no deployment.
