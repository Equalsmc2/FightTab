# v1.5.2 — Campus Refinement
Rebuilt all staircases, bleachers, fire stairs and decks as supported structures with a reusable stair renderer, added a per-room floor material, baseboards and per-room ground sections, and replaced the generic ground strip. Collision, routes and gameplay are unchanged. The zig-zag outdoor stairs were attempted and reverted because the engine doesn't transfer a fighter from a flat landing onto a rising flight; see `CAMPUS_REFINEMENT.md`. 197/197 tests passing. Nothing deployed.

---

# 1.5.1 — Pickup & Motion Fix

- F picks up the nearest reachable loose prop or banner (both sides); otherwise opens doors. I still grabs fighters/props and throws held objects. No new movement balance changes.
- Fixed inverted short-hop classification, visible pivot/landing transitions, missing launch/spike selection on uninitialized wall-pose timer, and vault-release visibility.
- New animation sequences only use the Canary Reforged pixel style; existing legacy styles remain selectable.

# v1.5.0 — Motion Reforged

- Animation overhaul for the weighted-momentum movement. Includes a reusable `anim-core.js` (registry, motion context, held-cel and attack timelines, distance-driven gaits with planted feet, geometry contact finders) and 96 new authored Canary poses: start, jog and run bands, coast, brake, skid and pivot; jump types, double jump, fast fall, eight-way air dash, air brake and landings; contact-aware wall slide and kick, ledge, mantle and vault; floor slide, rolls and techs; rope and net climbing; net throw and entanglement; five dedicated aerial-pursuit timelines with launched and spiked reactions; mass-specific object throws; counter phases. The renderer gains leg IK, planted-foot pinning, a presentation-only facing override, climb lateral grips and net bundle and rope art. Footsteps follow the drawn foot contacts.
- Gameplay unchanged and proven: a new simulation fingerprint test reproduces v1.4.2 exactly under identical scripted inputs. The E2 face, the 41 approved cels, the bone lengths, hair physics, moves, physics, maps, bots and networking are unchanged; the network edition is unchanged (compatible with 1.4.2).
- 187/187 automated tests (171 earlier, the fingerprint test and 15 animation tests). Real-game Chromium previews of 21 sequences, before/after comparisons against 1.4.2, cel sheets. See `MOTION_REFORGED.md` and `TEST_RESULTS.md`. Nothing deployed.

---

# v1.4.2 — Streamlined release

Removed the dedicated movement laboratory, its UI, standalone HTML and build script. Normal Practice and the separate animation viewer remain. No movement or combat tuning changed from v1.4.1. Prior lab references below are historical. Internal movement benchmarks and engine tests remain available.

---

# v1.4.1 — Weighted Momentum

Targeted movement retune of v1.4.0 based on player feedback that movement was too fast. New default: run 6.0, acceleration .40, braking .34, reversal .58, traction .10, air max 6.5, air acceleration .66, air braking .075, ground dash 10.0, air dash 11.0, dash retention .90. Jump heights and combat cancel rules unchanged. Prior Expressive Momentum is retained under `Expressive Momentum (1.4.0)` in the lab. Slide entry threshold is 64% of run speed (previously 68%) so early slide inputs still work with slower acceleration. Slide regression uses a longer traversal window to account for reduced speed.

Independent engine benchmark: max run 7.35 -> 6.0, run-up 10 -> 15 frames, reversal 6 -> 11 frames, coast 33.90 -> 49.98 px, dash carry 86% -> 90%. 171/171 automated tests passed including the new weighted-momentum regression and existing five-hit aerial pursuit, time stop, object physics, traversal and snapshot tests. Standalone movement lab rebuilt from shipping engine. Chromium navigation was blocked by environment administrator policy; no new hands-on, live multiplayer or Windows verification. No deployment.

---

## Prior release history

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

# v1.2.1 — Canary Face
- Re-authored seven head pixel grids, keeping their dimensions, neck pivots and expression IDs.
- Original renderer, animation library, move frame data, object carrying, maps, audio and networking are byte-identical to v1.2.0. Only canary-art.js and the util.js display version changed among JS modules.
- Updated game/lab script cache keys and the standalone uploader. Protocol edition deliberately unchanged (cosmetic-only release).
- 97/97 Node tests passed, including two new art-grid checks. Rendered idle, run, guard, turn, flip and reaction cels from the real rasterizer and compared against 1.2.0. No new live multiplayer or Windows execution testing.

# v1.2.2 — Anime Face
Face-only refinement of the user-approved v1.2.1 front view, extending the same eye treatment to side, focus, and smirk. Hurt/KO expressions remain distinct. Back view, head pivot, body and every animation remain unchanged.

## v1.2.4 — Exact E2
Restored the selected E2 design from the original Soft Pastel lab: exact 15×14 grids, [8,13] neck pivot, palette, hair root/shape and front-view layering. 41 reference cels match the original preview byte-for-byte, including all 36 heavy-animation ticks. Added permanent cel-hash regression. Body skeleton, animation definitions, simulation, carrying, maps, networking and audio unchanged from 1.2.2. Supersedes the inaccurate 1.2.3 artwork. Windows and live online play not retested; no deployment.

## v1.2.5 — Free Specials, Physical Flags & 360° Guard
- Removed LED Scatter, counter, trombone slide and post-resume room timer gates. Normal startup/recovery, watch charge/bank, one active room stop, instrument state, and one lasso per airborne sequence remain. The HUD shows special commands and actual physical state, with only the watch using a charge meter.
- In rivalry, I (grab) picks up an enemy flag in reach, or returns a dropped friendly flag. No proximity auto-pickup. I, B or attack throws a held enemy flag; down+I drops it. The same objective object eases into a one-handed pole grip, uses physical gravity/collisions on release, drops on hit/KO and retains scoring/return rules. Flag holding still reduces run speed as before; ordinary prop damage is not assigned to flag throws. CPU pickup uses grab input. Network edition bumped because simulation and snapshot schema changed.
- U guards strikes and projectiles from either side without requiring a facing change. Full surrounding guard indicator. Low/high and throw rules, parry timing and combo escape are preserved.
- Eight distance-driven ladder cels with alternating hands and feet, fixed-length limb IK, correct reverse playback when descending, and a held pose when stationary. Lab includes up/down and flag previews. Existing ladder movement physics unchanged. E2 artwork and all 41 approved non-climbing reference cels exactly preserved.

## v1.2.6 — Living Hair
- Added a shared fixed-step Verlet hair solver with per-lock rest shapes, constraint lengths, gravity, damping and shape stiffness. Canary's two eight-point chains use her existing E2 sockets, tapered pixel art, ribbon palette and front-view depth order; no head-art, body-keyframe, gameplay or carry changes.
- Presentation state is per fighter and per viewport, reused for layered carrying draws; freeze/hitstop/pause suspend the solver, and visibility gaps/teleports reinitialize it. No new network state. Separate bounded dynamic cel cache; static E2 regression renders unchanged. Animation lab supports toggling physics and rebuilding chain history during scrubs.
- Future character standard: configurable secondary-motion chains for all movable hairstyles; fixed scalp pixels remain authored. See HAIR_PHYSICS.md. No wall/prop hair collision or legacy-style conversion.
- 109/109 automated tests passed; Chromium in-memory lab and eight-fighter renderer smoke test passed. No live multiplayer/Windows test or deployment.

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
- Fixed inherited first-contact cancellation for combat between two active time-stop users, including melee, guard contact, throws and projectile/LED damage. Preserved cancellation against frozen targets.
- Staggered cast startup can finish inside another player's stop. Recompute final frozen flags before snapshots after expirations, counters, contact and room exits. Suppress premature resume sound/flash when another timer is still active. Existing watch charge, 1-second counter floor, hair and character art unchanged.
- 128/128 Node tests; eight new shared-time regressions. Chromium split-screen keyboard and frozen-viewport test passed. Live network and Windows uploader not run. No deployment.

## v1.3.0 — Net, Counter & Audio
- Added a landing-gated net resource using the existing replicated aerial-use bit. Net climbing cannot restore jump/dash or net cast resources. Enemy melee destroys the net after 2 durability points (light/medium = 1, heavy = 2), with per-attack deduplication, team checks, wall checks, occupant release and deferred damage during frozen time. Net health replicated for the damaged-rope visual. Updated CPU net and counter decisions.
- Counter changed from instant/30 active/16 recovery to 10 startup/12 active/24 recovery; original total duration stays 46 ticks. Added counter anticipation pose, ready sound and controls help. No timed cooldown.
- Audio engine now retries interrupted audio unlock, normalizes malformed volume settings, adds sound-test control and additional net/counter sounds. Fixed opt-in staging of gitignored original audio in both upload scripts; redistribution rights remain unverified. No public deployment.
- 131/131 automated tests passed. Browser audio tests confirmed all 61 supplied samples decode, event routing starts sample buffers, and fallback produces nonzero audio when all 61 files return 404. Chromium shared-time split-screen regression passed. Windows execution, live online multiplayer and subjective balance/listening not tested.

## v1.3.1 — Net Combos & LED Burst
- Removed hit/tumble exclusion from net trapping; added checks at collision-resolved movement substeps. Escape/release protection applies while overlapping the same net, then clears on exit. Trapping cancels current knockback. Frozen nets/targets and invulnerability retain their existing restrictions.
- LED scatter now independently randomizes horizontal/vertical speed bands, spawn offsets, spin, colors and lifetime per volley using world RNG. Contact consumes each piece exactly once; floor, ceiling, wall, prop and eligible fighter contacts generate `ledburst`. Damage remains direct contact only (2 per piece, 3 damaging pieces per target per volley); no explosion splash or extra knockback. Existing sampled audio is retained and a small synthesized burst accompanies the impact.
- No changes to character art, body animations, carry, map geometry, counter timing or time-stop rules. Multiplayer edition/cache keys updated. 138/138 automated tests; Chromium browser smoke and missing-samples audio waveform check passed. Windows and live online play not run; no deployment.

## v1.3.2 — Chain Reactions
- Expanded ordinary prop collision from blocking furniture only to loose props, resolving nearest horizontal contacts and vertical impacts in movement substeps. Mass and material restitution determine normal impulses; transfer attack ownership/team/token down chains. Frozen targets retain their positions and store collision impulses and material damage until thaw. Resting stacks respect ground constraints; held props and tiny projectile/debris targets are excluded from solid-prop collisions. Objective banner behavior is unchanged.
- Ordinary impact damage (including trombone) uses a compressed kinetic-energy curve, 1–32 base damage, and momentum-scaled knockback. Existing guard/counter/combo scaling, LED damage cap, team protection and time-stop cancellation rules retained. Fast prop-fighter contacts checked along movement substeps, with invulnerability filtering. Existing material impact sounds/particles reused. No new assets.
- Bumped network edition and cache keys; standalone uploader retains audio opt-in handling. See TEST_RESULTS.md. No deployment.

## v1.3.3 — Time Resume
- Authoritative, room-local 24-tick reveal after the final full or mini stop ends, including manual cancellation, hit cancellation, expiry or exit. Input, entity motion, hit resolution, nets, banners and room machinery are held during the reveal. Stored impulses retain their original release rules and do not advance until the hold ends. Global clock and other rooms continue.
- Each affected viewport discards the old stopped frame and captures the updated scene and HUD once, with camera repositioned and no shake. Cool tint and warm shutter brackets fade over the fixed base image; TIME RESUMING label remains legible. Existing resume sound plays at the final stop's end. Guest snapshots carry the countdown and authoritative positions; network edition/cache keys bumped.
- 149/149 Node tests, including three added reveal-specific cases. Updated eight prior thaw tests to account for the intentional 24-tick hold. Chromium split-screen resume and shared-time regression passed. Live network latency, Windows execution and subjective timing not tested. No deployment.
