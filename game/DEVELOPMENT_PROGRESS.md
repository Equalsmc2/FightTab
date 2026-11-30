# v1.0.2 — Underhand & Physical Slide

- LED spread launches from lower release point with a steeper upward ballistic arc and corresponding underhand pose. Damage, piece count, cooldown and lifetime unchanged.
- Neutral special toggles the deployed trombone slide regardless of grounded status or former 42-frame restriction; 18-frame stroke cooldown. It retains the expanded hitbox when resting. Active use refreshes the existing abandonment recall timer.
- The slide extends along its current orientation. Contact with blocking geometry shifts the instrument away along its axis and imparts recoil, with collision checks; free extension does not grant velocity. Frozen strokes defer until thaw.
- Rotated collision footprint and guest rendering updated; Firebase and GitHub configuration unchanged.
- Tests: 36/36 passed. Browser feel, Windows and online play not independently verified.

# v1.0.1 — Charged Time Stop

Hold ability for 36 simulation frames (0.6 s); release early or take an interrupting hit to cancel without spending charge. Full time stop duration, recharge, manual release, and counter mini-stop unchanged. Frozen props accumulate directional velocity and spin from normal strikes; they do not move or break until time resumes. Extreme accumulated speed capped at 60 px/frame and spin at 2 rad/frame. Normal carry/throw and wire mechanics remain distinct. Updated CPU hold behavior, charge HUD, controls, animation timing, and multiplayer build identifier. 31/31 Node tests passed. No live deployment.

# Development progress and where to resume

Branch: `claude/epic-volta-io05gh` in `Equalsmc2/FightTab`. The new game lives in `game/`; the live site (`main`, `/docs`) and the repository root are untouched.

## Done
- Complete rebuild as one continuous physical campus (17 rooms) with doors, slam doors, stairs, ladders, lift, breakables, barricades, props/materials/spills.
- Canary: movement, 24 normals, cancels, guard/parry/grab/throws, four specials, full and mini time stop with the one-hit rule, multi-Canary rules.
- School Rivalry rules, results/rematch, independent CPUs, practice lab, local split-screen.
- Original code-drawn art (character rig with two uniforms, every room, facades, roofs, street), HUD, menus, synthesized audio and music.
- Online: v0.6.0 Firebase/WebRTC/relay/LAN room layer ported; host-authoritative protocol with per-guest snapshots and fog of war; LAN verified with 8 real browser clients and a conditioned network.
- 28 automated tests, CPU match runner, browser screenshot/perf/LAN scripts, screenshots.

## Before going live (needs the owner's approval)
1. Play a real online test between two households: open `game/docs/index.html` from a test host (for example serve `game/docs` locally or push this branch to a test Pages site) → Play Online → Create room → join from another network. No Firebase rules change is needed (same `fighttab_rooms_v2` collection and rules; v0.6 and 1.0 clients reject each other by edition).
2. If satisfied, deploy: either merge this branch so `game/` replaces the root package, or run `game/UPLOAD_FIGHTTAB.bat` (type PUBLISH) from an extracted copy of `game/`. That overwrites `main:/docs` and makes 1.0 the live game. Old v0.6 files in `docs/` that 1.0 no longer loads are left in place (harmless).
3. Tell friends to reload; mixed versions cannot share a room.

## Known limitations (prioritized)
1. **No live Firebase / internet test yet** (see above).
2. **Prediction is partial.** Guests predict their own movement and attack animation (reconciled each snapshot); hits, specials, grabs, doors and time stop still wait for the host (about one round trip). Other players are shown from 20 Hz snapshots with smoothing. Relayed guests (Firestore relay or LAN server) share one snapshot without per-guest fog of war.
3. **CPU matches occasionally end 0–0** (1 of 10 seeds) and rarely reach three captures. Next: carrier escorts that body-block, defenders that stay home, smarter pick-up timing.
4. **No reconnect** for dropped guests; host leaving ends the room (as in v0.6).
5. **Relay fallback is slow** (~4 updates/s shared Firestore document) and costs Firestore writes: about 4 writes/s for the host plus ~6/s per relayed guest while a match runs. Direct WebRTC uses no Firestore writes after setup. Without a TURN service some strict NATs will fall back to the relay. A TURN service would need a paid or self-hosted provider; not added.
6. **Host trust:** the host's browser decides everything; a modified host can cheat. Guests cannot (inputs are validated and rate-limited).
7. Rotation physics are simplified (quarter-turn footprints), no destructible railings/gates/fences, no touch controls, gamepads untested on hardware, Windows launchers untested on Windows.
8. Art: single fighter rig (no frame-by-frame sprite sheets), Suncrest geometry mirrors Northfield (dressing differs), music is a simple generative loop.

## Where to resume
- Feel/balance: `docs/js/moves.js` (frames, boxes, damage) and the top of `docs/js/sim.js`.
- Map: `docs/js/campus.js` (`N` layout constants; everything is relative to them, Suncrest is mirrored).
- CPU: `docs/js/bot.js` (`chooseGoal`, `shouldFight`, `fight`).
- Net: `docs/js/main.js` (protocol: `hostBroadcast`, `snapFor`, `applySnap`, `acceptInput`).
- Run `node --test` and `node tests/match-run.cjs 6 3` after changes; `node tests/browser-screens.cjs` to refresh screenshots.

## 1.0.4 — Varied LED arcs
Six deterministic, individually varied underhand ballistic paths with separate horizontal and vertical launch velocities and small seed-based variation. Extended finite LED lifetime to 52–60 frames to allow the high arcs to descend. Damage, count, cooldown, friendly-fire rules and other specials unchanged. Updated asset cache keys and online build edition from 1.0.2 to 1.0.4 (the intervening 1.0.3 package had retained 1.0.2 metadata). Prior screenshots are historical references.

## 1.0.5 — Canary Pixel Choreography
Original YOMI-inspired character renderer, with slender silhouettes, small blonde twin-tail head, both uniforms, individually authored active strike poses, angular smears and explicit poses for all four specials and charged time stop. The existing styles are still selectable. The default migrates once when settings are saved. No gameplay code, hitboxes, attack timings, LED asset, LED flight, physics, or Firebase config changed. Old screenshots are historical; new ones are marked YOMI.


## 1.0.6 — Compact Canary
37/37 automated tests passed (mechanics, relay, setup). The 33-pose sprite sheet rendered in Chromium with inline source and no page errors. Direct file navigation was blocked in this environment; no full gameplay or live network retest was performed.


## 1.0.7 — Smear Frames

Added short, direction-specific filled limb smears for all normal attack animations and special release gestures. Kept compact anatomy and existing gameplay. Updated cache version.

## 1.0.8 — Combat Choreography
Reconstructed independently from v1.0.7 handoff; no separate Work Mode checkpoint was recovered. Six repeat-press routes, 13 new follow-up moves, per-player opt-out bit, host snapshot chain/confirm state, new pixel contact cels and smears, contact effect, explicit ability charge cancel on hit. Existing maps, special moves, original infrastructure and art styles retained. 49 Node tests passed; six browser-rendered simulation GIFs (50 samples each) with no page errors. Local game navigation blocked by environment; full gameplay, live/LAN multiplayer, Windows uploader, and comprehensive defensive/special animation overhaul remain unverified or incomplete.

## 1.0.9 — Animation & Impact

Continued v1.0.8. Implemented locomotion, landing, defensive, hit/recovery and special pose refinements; directional impact art; freeze-aware hair and pose time; charge / release presentation; visual frozen-prop impulse markers and snapshot fields. Added selected supplied sample bank with synthesized fallback, per-event volume, rate limiting, voice cap, master compressor, early stop cancellation and room-based music filtering. Existing gameplay unchanged except presentation events/metadata. 52 Node tests pass. Full real game scripts ran in Chromium via inline document after environment blocked navigation. All 54 sample files fetched via local test route and decoded; keyboard charge/resume, sample opt-out, two stacked frozen chair strikes and 8-fighter local rendering checked without page errors. Six simulated combo GIFs re-rendered. Not tested: full human playthrough, Windows, new snapshot fields across live LAN/internet clients, actual listening mix on user hardware. Commercial sample redistribution permissions unverified. Nothing deployed.

## 1.0.11 — Watch Rev
Implemented persistent stored-time charge, slower movement while revving, two-second counter with longer-charge substitution, watch animation and rev audio, CPU support, seconds HUD and updated controls. All 58 automated tests passed. Chromium inline-document fallback exercised actual keyboard charge, release, activation and cancellation; 54 audio assets decoded, stored prop impulse and eight-fighter rendering passed with no page errors. Live Firebase, LAN network and Windows execution not tested.

### 1.0.13 — Side Profile
Removed the far-eye hint and second brow in the default YOMI renderer; only the near eye is rendered. No changes to simulation, run cycle, audio, or infrastructure.

- Compact articulated combat poses and smaller smears; one visible eye in the side-profile renderer. All attack boxes reviewed, fixed step/air motion added for selected follow-ups. All six combo routes tested both directions. No changes to watch resource, audio, environments or live services.

## 1.0.14 — Counter Timing
- Counter active on input frame (0–29); recovery 16 frames, cooldown 90 frames; usable directly from guard. Throws still beat it.
- Manual E activation now has three simulation frames of interruptible startup, with a watch-snap pose. Interrupted activation preserves charge. Counter freeze remains instant.
- Existing charge, duration, room cooldown and object physics unchanged.

## v1.0.15 — Forward Gait
Distance-driven forward locomotion, directional braking, mirrored rendering, and compact rig preserved.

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

## v1.1.0 — Campus Reforged
- All 17 areas rebuilt as hand-authored pixel art (`docs/js/pixkit.js`, `docs/js/pixcampus.js`), rendered into a 360-line internal framebuffer with a pixel-snapped camera, parallax town backdrop and nearest-neighbour upscale; crisp overlay for labels. Interactive objects are outlined sprites; decoration is render-only. Northfield and Suncrest have distinct architecture, materials, palettes and crests on identical geometry. Bakes prewarm during menu idle. Vector campus kept as `settings.envStyle = "vector"`.
- Outside the art modules: `render.js` (new pixel pipeline, old path kept), `index.html` (scripts, `v=1.1.0` cache keys), `util.js` (edition/version), `tools/upload.ps1` + new `UPLOAD_FIGHTTAB_1.1.0.bat` (1.1.0 message; supplied audio excluded from public upload unless `INCLUDE-AUDIO`). Combat, simulation, character, audio, net and input files untouched.
- 81/81 tests; geometry and replay hashes identical to 1.0.17. Performance and captures in `TEST_RESULTS.md`; details and limitations in `CAMPUS_REFORGED.md`. Nothing deployed.
- Next: hand-clustered pixel versions of hit sparks/smears/time-stop effects, richer N stairwell and Band upper walls, an in-menu switch for the vector fallback.

## v1.2.0 — Character Reforged
- Canary rebuilt as hand-authored pixel art: fixed-length 3D-angle skeleton (`char-reforged.js`), original integer rasteriser at the campus pixel scale, hand-placed head sprites (`canary-art.js`), and authored keyframes for all 34 moves and every state, with held cels, one-tick swept smears, and contact pinned to the real active frames (`canary-anim.js`). Old styles stay selectable; `reforged` is the default (migrated once).
- Physical carrying (`carry.js`): per-kind grip profiles for all 15 liftable kinds plus a piggyback for allies. The simulation places carried props deterministically (they ease into the grip and swing across on turns), snapshots carry the offset, releases are cleared of walls, and IK arms land on the real grip points. Movement multipliers, masses, throw physics and controls are unchanged.
- Exterior fire escapes, ladders and doors now draw in front of the facades (facades end at the real exterior walls).
- Tools: `docs/lab.html` animation lab, `tools/canary-sheets.cjs` cel sheets, `tests/browser-gifs.cjs` and `make-gifs.py` previews, `tests/browser-carry.cjs` and `tests/browser-beforeafter.cjs` captures.
- 95/95 tests (81 earlier and 14 new); details, limitations and the list of files changed are in `CHARACTER_REFORGED.md` and `TEST_RESULTS.md`. Nothing deployed.
- Next: hand-clustered pixel versions of hit sparks, LED trails and time-stop overlays; per-object throw cels; a human play-feel pass.
