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
