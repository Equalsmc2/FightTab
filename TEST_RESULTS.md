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
