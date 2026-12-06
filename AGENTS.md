# Creator Engine (1.23.0)

Play-first editor: `CREATOR_ENGINE.bat` or `docs/index.html?creator=1`. Shared human/AI tuning file: `docs/data/tuning.js`. Agents: read `CREATOR_FOR_AGENTS.md` first; values tagged `protected` are off-limits without the owner's permission (enforced by `tests/creator-tuning.test.cjs`).

# FightTab 1.22.0 — Layered World + Momentum Articulation (merge)

Merge of the layered-world line (1.20.0 to 1.21.2: layers, interiors, vents, crawl) with the momentum line (1.19.90 to 1.19.93: universal door polish, elastic space, momentum sources, momentum articulation). Three-way merge from the shared 1.19.89 base; nothing from either side was dropped. Only intentional integration change: the bathroom entrance now sits beneath the return-stair landing (1.19.90), so the whole interior stack (bathroom, closet, ducts) is hosted by the stairwell and stays depth-aligned behind it (x0 = entrance - 150). The hall-exit grate (formerly dropping into the hall) now drops onto clear floor beside the stair landing. Details in FightTab_1.22.0_Merge_QA.md.

# FightTab 1.21.2 — Crawl: planted hands and feet, rig-level flat hands

- **Crawl gait rebuilt on the rig's IK contacts.** Each hand and foot is a floor-pinned IK target for its whole stance (stance sweep 16 art units, duty 0.44), then swings forward with a lift. Stride length is derived from sweep/duty (`CRAWL_LEN` ≈ 54.5 world px) so a planted hand does not slide. Speed/phase blends continue to come from distance, so rest ↔ gait is continuous. `FT.CRAWL_SPEED` is now 4.0 (was 4.5) because the planted stride cannot be stretched to 4.5 px/tick without a frantic cadence. Head lifted (`hd:[2,-4]`) so the face and reaching arms read; small yaw sway only.
- **Rig rule (all poses): a hand whose wrist is at floor height lies flat**, palm down, fingers forward, drawn from rig primitives (capsule ink/skin/shade) the way a planted foot is. Opt out with `pose.noHandPlant`; grips, held props, hero hands and trombone grip are untouched. Applied in the native-density (in-game) arm path. Not done for the `volumeRig` path (still the existing palm plate) and not generalised to elbows/knees beyond the existing planted-foot and kneel-knee behaviour.
- Tests: 401/401 → crawl-anatomy has contact tests (hands/feet at floor height in stance, pinned to under 1.2 px while the body travels, lifted in swing, continuity incl. IK targets) and a rig test for the flat-hand rule.
- Verification: Chromium slow-motion capture of a held-D crawl in the real game render. Not tested: live multiplayer, hardware FPS, volumeRig path, hand flatness on non-crawl poses beyond the generic rule.

# FightTab 1.21.1 — Vents: faster crawl, ambush drop, fluid crawl animation

Design follow-up after play feedback ("it feels slow"). The crawl is now `FT.CRAWL_SPEED` 4.5 px/tick (was 2.3; closet grate to bathroom grate about 2 s, to the hall grate about 4 s total) with snappier acceleration. A vent is now a flank: dropping out of a grate starts a 50-tick **ambush window** (`FT.AMBUSH_TICKS`, `f.ambushT`) and the first hit landed in it deals x1.3 damage (`FT.AMBUSH_BONUS`), once (`ambush` event). The crawl animation is rebuilt the way the inertial run is: a continuous, distance-driven procedural gait (`CanaryAnim.crawlPose(u)`, stride `CRAWL_LEN` 72) with diagonal limb pairs, torso bob at twice the stride frequency, shoulder twist, pitch sway and a lifted head (`hd`), blended out of the rest pose by speed; no stepped cels. Tests 400/400 (+4: continuity of the gait, blend out of rest, ambush window/bonus). Map crawl labels follow the speed.

# FightTab 1.21.0 — Layered World (Checkpoint D: final)

Final package of the layered-world assignment (checkpoints A-D, see the 1.20.0 / 1.20.1 / 1.20.2 entries below and FightTab_1.21.0_QA.md).

New in D: bots now follow a foe through the bathroom door and the closet passage (aggressive bots only, `aggr > .4`; they never chase into ducts, and cautious bots stay out); the camera keeps the closet's ceiling grate below the scoreboard (extra top room for layered rooms) and centres the low duct in its viewport; the campus map shows hidden rooms behind the main campus (checkpoint C follow-up). Verified: sim cost unchanged vs the 1.19.89 baseline (doorway-bench, within noise), render cost per frame unchanged within noise (7-10 ms CPU in hall/bathroom/closet/duct on the software canvas, 60 fps held), split-screen with one player in a duct and one in the hall renders independent viewports. Tests 396/396 (3 new bot-pursuit tests in `tests/layers.test.cjs`).

Layer summary: layer 0 main; layer 1 interiors (bathroom, closet) at the same world x as the hall they hide behind, entered by F through a depth door (no fade/teleport) or a same-floor passage; layer 2 ducts (60 px, crawl only) reached through ceiling grates. Everything shares one physics world; collisions are per layer (island offsets), doors/breakables/state are shared, carry/throw through doors, Harrison momentum, Canary stop and Janny behave as before. Art only through the art agent gate; no generated images. Not done / next: live multiplayer test of the new states, Windows BAT run, hardware FPS, hub-campus layer visuals, map click-to-ping in the hidden view, a sound cue for crawl/hoist, a second vent route for variety.

# FightTab 1.20.2 — Layered World (Checkpoint C: vents and crawl)

A third traversal layer. A ceiling grate above the top closet rack is an entry to a maintenance duct on layer 2 (y offset -3600, same world x). Stand on the top rack with empty hands and press F: a reach, hoist and hang animation plays (16 ticks, body held in place, a hit cancels it) and an aperture transition brings the duct into view. Inside, Canary crawls hands-and-knees at a fixed slow speed (`FT.CRAWL_SPEED`, see 1.21.1): no jump, dash, attack or carry. F under a grate hangs and drops you into the room below with no damage (bathroom ceiling grate, and a hall grate further along); there is no fast travel. Carrying a fighter, a banner or holding is denied (`ventdeny` event, no state change). Six vents exist in total (three per hall, mirrored for both halves).

Implementation: `FT.campus.vents`, `FT.Vents` (near/request/advance/transfer) in `campus.js`; duct rooms (layer 2, theme `vent`, h 60) built by `FT.Layers.duct`; states `crawl` and `vent` in `fighter.js`, appended to the `STATES` net list in `main.js`; crawl hitbox 44; the duct is drawn with the same spatial tools (synthetic vent scene in `interior-art.js`, authored `vent-duct-low`, `vent-grate-lit-low` (60 px duct, re-authored after the first 84 px duct dwarfed the crawler) and `vent-grate`, applied through the art agent gate, receipts in `review/vent-v1/` and `review/vent-low-v1/`; the first-pass `vent-duct`/`vent-grate-lit` stay in the library unused because the gate has no asset.delete). Camera: vent transfers rebase the viewport per fighter and play the aperture over the grate rect. Rig poses (current char-reforged rig): distance-driven eight-cel crawl cycle, reach / hoist / hang tracks in `canary-anim.js`, exported as `CRAWL_CYCLE`, `CRAWL_REST`, `VENT_*_POSE`. Bots only enter ducts if a human puts them there; if one is inside it crawls to the nearest grate and climbs out.

Tests 393/393 (new: `tests/vents.test.cjs` 11 tests - topology, entry rules, hoist continuity, carry denial, hit cancel, fixed crawl speed/no jump or attack, no fast travel, exit drop and hp, bot exit; `tests/crawl-anatomy.test.cjs` 5 tests - fixed bone lengths and backward knees, low silhouette inside the duct, limb alternation, distance-driven cycle, hoist track). See FightTab_1.20.2_QA.md.

Map: hidden rooms and ducts are drawn behind the main campus at their true x (toggle button, vent routes with crawl times), plus an on-screen `F CLIMB` / `F DROP` prompt.

# FightTab 1.20.1 — Layered World (Checkpoint B: custodial closet)

A second, connected interior with a different tactical identity. The Custodial Closet sits on layer 1 directly beside the bathroom and opens through a real doorway in the shared wall (`FT.campus.passages`): no teleport, no fade; you simply walk from one room into the next on the same floor and the camera pans slowly across the doorway (per viewport). It has no hall door of its own, so it is reached only through the bathroom, whose left end (stall-free) is the route. `FT.Layers.validate()` now checks passages sit on a shared wall at one floor and that every space is reachable through portals or passages.

2.5D pass (same release): both interiors now use the project's spatial tools through synthetic scenes in `docs/js/interior-art.js` (no new art library entries): projected receding floor plane and ceiling cutaway with beams (`RoomArt.volumeBase`, themed palettes via `scene.pal`), window recesses, window light beams and dynamic shadows, and oblique top/side faces on the sink counter, stall blocks, closet racks and cabinet (`volumeBox`). The closet wall art deliberately leaves the floor and ceiling bands open so the projected planes show; the bathroom art is unchanged and its flat floor/ceiling bands are covered. Camera is unchanged. 377/377 tests.

Tactical identity: bathroom = wide, flat duel space with breakable stall cover; closet = cramped (600x450), vertical and cluttered: two free-standing steel racks form a zig-zag of three real ledges (100/200/300 above the floor) under a ceiling vent bay (reserved for Checkpoint C), a blocking supply cart and breakable crates split the floor, and a slatted cabinet door can be smashed. Art is authored only through the art-agent pixel pipeline (review-job -> inspected -> approve -> apply), after feedback that background furniture must not float: every rack stands on the floor with posts, back panels and contact shadows, items rest on boards, the mop rail is wall-bracketed over a floor bucket.

Bots in an interior walk the passage chain back to the hall (closet -> bathroom -> hall) with ordinary controls, break or jump past a blocking slat/crate instead of getting stuck. Tests 374/374 (new passage/closet tests in tests/layers.test.cjs; room-count assertions in two older tests updated for the two added rooms). See FightTab_1.20.1_QA.md.

# FightTab 1.20.0 — Layered World (Checkpoint A: spatial foundation + bathroom depth traversal)

Background rooms are now physically anchored layers of the school instead of free-floating teleport targets. `FT.Layers` (docs/js/campus.js) is a declarative plan: layer 0 = main combat layer (unchanged), layer 1 = interiors, layer 2 = maintenance/crawl (reserved, filled in Checkpoint C). Every interior keeps the same world x as the main-layer door it sits behind and differs only by a per-layer y offset, so a doorway is a pure depth step (dx = 0). `FT.Layers.validate()` enforces non-overlapping spaces, reachability and door depth-alignment; `toHost()` maps an interior point back onto the hall it hides behind.

Traversal is continuous: F (alone) → 5-tick reach/turn → 7-tick walk into depth (fighter turns back-to-camera, scales to .88, rises, dims) → the destination room opens from the physical door leaf outward as an aperture over 14 ticks while the previous view recedes behind it; the fighter emerges at the matching door with the same unwinding pose. No fade, no cut. Slow entry is interruptible (any hit, freeze, stun, hitstop cancels it). Fast (|vx|>12), carried, thrown, knocked-back and open-door entries still transfer immediately with full momentum/carry/Harrison bank/Canary stop/Janny pair state preserved; door durability, glass, destroyed-door openings and net sync unchanged. Camera is per-viewport (split-screen verified: one player inside while the other stays in the hall).

Tests: 366/366 (356 existing, none weakened — the two entry-delay tests only gained the new reach+depth constants — plus `tests/layers.test.cjs`). Real-keyboard Chromium: F in, F out, split-screen separated viewports, no page errors. See `FightTab_1.20.0_QA.md` for limits and `review/layered-world/` for captures.
# FightTab 1.19.93 — Momentum Articulation

Tap Q/E and perfect timing remain immediate. Holding Q extends capture into conservative absorption of incoming motion; holding E replaces the former manual precision-travel slowdown with bounded curved steering. Straight travel retains speed, ground reversals brake into a pivot, and upward redirection has a finite airborne budget. Damage and hitstun remain. Direction-responsive rig overlays, curved elastic refraction, local filtered wind/resonance, two supplied sound accents, and cached spectral redshift on live damaging residual attack poses. Existing cadence, projected blue poses, 26/40/56 barriers, normal trails, dynamic soundtrack, door and carry mechanics retained. 375 automated tests passed, plus scripted Chromium movement, pixel-mask and audio checks. See `FightTab_1.19.93_QA.md` and `MOMENTUM_ARTICULATION_MERGE.patch`.

# FightTab 1.19.92 — Momentum Sources

Harrison retains the additive momentum bank, but ordinary capture consumes real acquired motion rather than generating free speed. Grounded gravity and repeated fast-fall capture no longer farm momentum; repeated fall captures use a descent budget. The existing projected Q timing now also supports falling, rising jumps, aerial dashes, sprinting, sliding and received knockback. Timed captures amplify momentum; received damage and hitstun remain intact. Preserve Q/E cadence, 26/40/56 progression, existing locomotion, Elastic Space VFX and soundtrack. 367 automated tests passed; Chromium fall/impact projection and capture verified. See `FightTab_1.19.92_QA.md` and `MOMENTUM_SOURCES_MERGE.patch`.

# FightTab 1.19.91 — Elastic Space

Restored the bullet-shaped refractive travel bubble and event-only spatial fracture. Continuous glass removed; Q contraction, E stretch and brief reversal wake are presentation-only. Preserve running rigs, residual attacks, dynamic audio and all door polish. 359 tests pass; Chromium Canvas renderer verified through all three barriers. See `FightTab_1.19.91_QA.md` and `ELASTIC_SPACE_MERGE.patch` for verification, limitations and merge instructions.

# FightTab 1.19.90 — Universal Door Polish

Independent merge branch from 1.19.89: restored shared 60-tick door recovery, relocated both bathroom entrances beneath stair landings, polished frames/signage and closing audio. See `FightTab_1.19.90_QA.md` and `DOOR_POLISH_MERGE.patch`. Preserve Claude’s connected-world changes during merge. 358 tests pass; live multiplayer and hardware performance not verified.

# FightTab 1.19.89 — Universal Doors

Current checkpoint. F enters or exits background rooms; W+F deliberately carries a load through. Both door orientations use the same door art, damage, glass, swing and destruction routines; background door leaves do not block horizontal travel. Explicit upward throws can enter an aligned open door; strong eligible impacts open closed doors. Fully destroyed doors stay broken for the match. Preserve the short rig-based reach/turn, existing momentum and carry state, and synced door state. 356/356 automated tests and scripted Chromium entry/exit/knockback/split-screen checks passed. See FightTab_1.19.89_QA.md for details and remaining limitations.

## 1.19.87 — Shoulder Carry

Unified enemy/ally indefinite shoulder carries, fresh-edge mash escape, friendly dismount, directional momentum throws and controlled physical tumble, using existing rig and collision systems. F grabs/throws; down+F sets down; W+F enters a background doorway. 347 regression tests and scripted Chromium carry/run/jump/throw passed. See `FightTab_1.19.87_QA.md` for limitations.

## 1.19.85 — Dynamic Vocals

Instrumental/full-mix synchronized native playback with vocals unlocked at the second barrier (40). Preserves exclusive soundtrack routing, all three breakthroughs, animations and timing SFX. See `FightTab_1.19.85_QA.md` for validation and limitations.

## 1.19.83 — Three Breaks

Harrison now has three distinct cadence breakthroughs at 26, 40 and 56 (hard cap unchanged), once per uninterrupted chain. Existing four running profiles and animation assets retained. Ordinary successful timings randomly use supplied Parry 1–3; first and second breaks use Parry Win; final uses Stagger. Native speed music exclusively owns the soundtrack while active: score gain zero and procedural scheduling suspended. See `FightTab_1.19.83_QA.md` for tests and remaining limitations.

## 1.19.81 — Unified Doorways

Current mainline combines Audible YOmotion and Background Doorways. See FightTab_1.19.81_QA.md for integration changes and verification (340/340 tests). Use this build for future development.

## 1.19.78 - Background Doorways checkpoint

See FightTab_1.19.78_QA.txt. Preserve paired aperture state, separate hallway movement, room persistence, momentum and per-viewport camera rebasing. New art is published through review/bathroom-checkpoint/review.json. Keep doorway tests and matching network edition. Remaining depth animation, interactive fixtures, bot routing and online verification are explicitly unfinished.

## 1.19.77 — Residual Momentum

Replaced independent moving action echoes with fixed normal-attack pose samples. Above accumulated speed 26: 11 live ticks (~183 ms); above 40: 22 ticks (~367 ms). A sample requires actual movement and active normal-attack geometry, not startup, recovery or Q/E activation. Each individual strike and all its snapshots share the original contact ledger; no new strike serial, future animation, autonomous follow-up, or independent bank. Residual prop contacts use normal mass-aware base impulse but do not spend the live runner’s bank. Q/P remains vector redirection; E/; and cadence remain intact. Other fighters retain ordinary harmless full-colour pose trails. Active snapshots use stronger alpha, no new distortion/filter; matching rendered frames are copied, missed presentations use stored pose geometry. See FightTab_1.19.77_QA.md.

## 1.19.76 — Pose Trails

Ordinary speed trails retain the exact rendered character colours and pose; only opacity fades. Existing trail budget, attacking echoes, projections and gameplay unchanged. See FightTab_1.19.76_QA.md (324 tests, six exact-pixel browser checks).

## 1.19.75 — Momentum Navigation

Predictive swept YOmotion and offscreen-only diagonal cut; momentum-preserving slide, manual expressed-speed regulation, navigation cues, timestamped keyboard buffers, stride-aware attack preparation and adaptive render budgeting. No obstacle course. See FightTab_1.19.75_QA.md. 321 tests pass; Chromium scripted parity/visibility/slide checks pass. Hardware FPS, multiplayer, full-school forecasts and live control feel remain unverified.

## 1.19.73 — Combat Clarity
Adaptive combat presentation and removal of redundant optical passes. See FightTab_1.19.73_QA.md. Preserve full travel VFX, attacking echoes, game mechanics and native art.

## 1.19.71 — Kinetic Choreography

Harrison animation-only reconstruction of impulse and barrage families. See FightTab_1.19.71_QA.md. Preserve existing moveset stats, input, YOmotion, camera, audio and VFX. 308 tests pass; hardware FPS and live multiplayer remain unverified.

## 1.19.66 — Kinetic Contact

Q/P now ordinary taunt; E/; self momentum and cadence unchanged. Confirmed prop attacks redirect existing motion and transfer finite mass-aware impulse; ordinary real contact may spend up to 10% of own momentum (max 30 units) and 120 bank units once per attack. Successful normal moving-prop pickups capture linear momentum before resetting motion; normal prop and enemy throws spend up to 120 bank units, subject to 60 speed envelope. Echoes reserve up to 120 bank units at detachment, share the original hit ledger, strike props using bounded swept collision, and refund unused reserve on expiry for living owners. No additional drain from runner after echo creation. Objectives, ally toss, gear retrieval and frozen-object handling remain separate. Camera/VFX/audio files unchanged; actual live browser/hardware/multiplayer balance not verified. See FightTab_1.19.66_QA.md.

# Current checkpoint — 1.19.44 Helmet Refinement

Reauthored all eight Woodrow helmet views to better match the Canary/Janny native palette and silhouette. See FightTab_1.19.44_QA.md. Preserve body, rig, abilities and speed effects.

# Current checkpoint — 1.19.43 Flame Helmet

Woodrow now uses eight original indexed helmet plates and the existing shared directional head renderer. See `FightTab_1.19.43_QA.md`. Preserve Grounded Overdrive contact solver and Pressure Front mechanics. No gameplay/name/identity-key changes.

# Current checkpoint — 1.19.41 Kinetic Choreography

Merged Pressure Front and Four-Stage Overdrive. See `FightTab_1.19.41_QA.md` for changes, validation and limitations. Preserve both speed barriers, cap 56, all pressure effects, original artwork and gameplay. Live browser testing remains pending.

# Current checkpoint — 1.19.40 Pressure Front

See `FightTab_1.19.40_QA.md`. Replaces giant viewport fractures with curved local pressure shell, continuous rear scene stretch, fine glass grains and forward camera framing. Preserve cadence physics, sound and other characters. 199 tests pass; live Chromium still blocked.

## 1.19.34 — Kinetic Cadence
See `FightTab_1.19.34_QA.md` for controls, anti-spam fix, rhythm mechanic, VFX/audio changes and limitations. This supersedes 1.19.33.

# 1.19.32 — Kinetic Paper (current mainline)
Preserve the cumulative 1.19.31 specials and original art. Woodrow Q external / E self; tap store, hold aim and release. Janny Q copy / E recall. See `FightTab_1.19.32_QA.md`. Keep actual previews aligned with the authoritative solver, bounded event effects, owner-only preview metadata, and unchanged Canary controls. Older controls and checkpoints below are historical. No AI images or deployment.

# 1.19.31 — Momentum Clarity

Fixed the Shift/E sprint conflict: E (or S+E) now stores own motion, W+E stores nearby moving object, guard (U)+E releases into self, grab (I)+E releases into object, interact (F)+E explicitly exchanges with nearby body. Aim release with directions. Successful self transfers retain applied velocity for six ticks (gravity still acts; hitstun preserved). No bank formula or cap changes. Bigger overhead arrow/number, explicit empty state and labeled success/failure feedback. Updated bot inputs, hub and practice instructions. Existing springboard persistence and specials retained. See `FightTab_1.19.31_QA.md`.

# 1.19.30 — Lasting Spring

Woodrow's Up Special recovery springboard has no lifetime timer and no impact destruction or F retrieval. The next successful deployment replaces all prior recovery pads owned by that Woodrow, including sticky-note copies; failed placement preserves them. Other players' pads and the scooter are untouched. Standard out-of-bounds and round reset cleanup still apply. The once-per-airborne-cycle recovery rule and Conservation of Motion inputs/formulas are unchanged. Updated in-game instructions teach STORE and SPEND. See `FightTab_1.19.30_QA.md`.

---

# 1.19.29 — Kinetic Return

Current checkpoint: Woodrow neutral is Kinetic Punch (clean fighter hit spends at most 180 banked momentum); down is timed Grab Counter (close enemy strikes lead to a normal techable hold, hostile flying props are caught and thrown back after seven ticks with a bounded ballistic lead). Up recovery springboard, side scooter and E bank/vector readout remain. Host snapshot slots 78–79 store return metadata. See `FightTab_1.19.29_QA.md` for limits and validation.

# 1.19.28 — Spring Vector

Current checkpoint: Woodrow Up Special deploys a temporary physical springboard beneath his feet, independent of neutral gear. Preserve the scalar bank and free direction release; the bank arrow records the latest capture, gold AIM previews release. New snapshot slot 77 and matching network edition. See `FightTab_1.19.28_QA.md` for implementation, 154 passing tests, valid environment audit and browser verification limitations. No new art or deployment.

---

# 1.19.23 — Clean Runtime

Current mainline, superseding 1.19.22. Start `PLAY_FIGHTTAB.bat` (or `PLAY_FIGHTTAB_SAFE.bat` for the separate software-rendering browser profile). GitHub publishing: `UPLOAD_FIGHTTAB.bat` (choose current ZIP or drag it onto the BAT). Firebase setup: `SETUP_ENTER_ONLINE.bat` (existing enter-f1c88 project; do not change the project or rules casually). The other five BAT shortcuts are retired, not their features. From the extracted game root use `PLAY_FIGHTTAB.bat --lan`, `PLAY_FIGHTTAB.bat --art`, `PLAY_FIGHTTAB.bat --perf` or `PLAY_FIGHTTAB.bat --perf2` as needed; art agents use `node tools/art/agent.cjs catalog` and `tools/art/AESTHETIC_QUICKSTART.md`.

The game ZIP retains all current source, editable asset libraries, runtime files, tests, authoring tools and five approved art-review directories. Historical screenshots, duplicate staged/baseline snapshots, old review scripts and redundant launchers are in the separate `FightTab-1.19.22-Historical-Review-Archive.zip`; extract into the project root if historical reproduction is needed. Older documentation may refer to retired launchers or archived paths. Do not rerun historical art jobs on current assets.

See `FightTab_1.19.23_QA.md` for exact renderer parity, the local CLI benchmark, release audit and remaining limits. Preserve the network edition, gameplay and visual quality. No deployment or live rule changes.

---

# 1.19.21 — Chromatic Reforging: completed checkpoint

A/B/C and D shared props are finished. Preserve the bedroom, main hall, clubroom and all 27 physical variants plus shared foliage. Additional school/neighborhood architecture remains optional and unchanged. See `FightTab_1.19.21_QA.md` and `review/chromatic-props/` for 137 passing tests, exact simulation-state parity in 6/8-bot checks, source parity and measured render cost. All gameplay/stats/networking remain unchanged.

Authoritative reviews: bedroom `gate` + `ceiling-cap`, hall `final-gate`, club `approved-gate`, props `approved-gate`. Use the existing gated art workflow for future changes. Keep immutable jobs/receipts; do not rerun old recipes on current art. Every milestone is cumulative and playable. Original code/assets/tools and Windows BAT launchers are included. No AI images. Whole-world architectural coverage is not claimed.

# 1.19.20 — Chromatic Clubroom
A/B/C finished. Preserve bedroom/hall/clubroom. See `FightTab_1.19.20_QA.md`; use `review/chromatic-club/approved-gate/review.json`, not older drafts. Continue with shared props through the existing gate; preserve stats, silhouettes, networking and all gameplay.

# 1.19.19 — Chromatic Hall
A/B finished and reviewed. See `FightTab_1.19.19_QA.md`. Preserve bedroom and hall; continue C then D through agent review jobs. No gameplay edits. Authoritative hall receipt: `review/chromatic-hall/final-gate/review.json`; older drafts are not release approvals.

# 1.19.18 — Chromatic Reforging: Bedroom

Milestone A only. Original native pixel bedroom artwork published through the existing aesthetic review gate. Gameplay, network edition, room topology and all object stats remain unchanged. See `FightTab_1.19.18_QA.md` and `review/chromatic-bedroom/`.

Continue with Main Hall (B), then Clubroom (C). Do not treat this as a whole-campus remaster. The bedroom uses two native surfaces (512+22 texels) plus the existing editable details; author/edit through agent jobs and reviewed receipts. `chromatic-bedroom.cjs` is a recipe for the original 1.19.17 base, followed by `jobs/bedroom-ceiling-cap.json`; do not blindly rerun either on the published result. Preserve the visible shared ceiling cap, live clock, exact bed/alarm/window anchors and all gameplay geometry.

# Current checkpoint — 1.19.17 Aesthetic Intelligence
Every environmental art task MUST read `tools/art/AESTHETIC_QUICKSTART.md` then use the agent CLI. Start with `aesthetic-check`; plan changes, run `review-job`, inspect full renders and maps, refine, then `approve` with actual visual review rationale and `apply --receipt`. Run `aesthetic-check` and tests before delivery. No bypass/rebaseline of the gate. Treat metrics as heuristics, not beauty scores; review composition and game readability. Use color ramps, material identity, depth, contrast hierarchy and organized detail. Actual external screenshot profiles must be imported, not fabricated. Preserve all gameplay and original pixel art. See `FightTab_1.19.17_QA.md`. Older conflicting instructions superseded.

# Current checkpoint — 1.19.16 Agent Art Workflow
For environmental art tasks, start with `tools/art/AGENT_QUICKSTART.md` and `node tools/art/agent.cjs catalog`. Do not ingest entire art libraries or generated JS into model context. Use compact room/asset manifests, batched dry runs and actual native PNG comparisons. Preserve full quality, inspect full compositions, and keep all gameplay stats/geometry unchanged. See `FightTab_1.19.16_QA.md`. Runtime files unchanged from 1.19.15. Older instructions below are historical; use the latest checkpoint for conflicting details.

# 1.18.24 Stillwater checkpoint

See `FightTab_1.18.24_QA.md`. Six outdoor tables replace bench props; no golden scene geometry or watch envelope; simple native-display bubble over the existing grade. Preserve entry/release timings, cache invalidation, prior fixes and 60 Hz simulation. Matching network edition required.

# Current checkpoint — 1.18.22 Still Hour

Finalized on user request to finish. Read FightTab_1.18.22_QA.md before continuing. Baseline ZIP preserved (SHA256 E8EE9DC1B7926782C6187CC7A796458757A189E53407747CD561C2CEFFC16C31). No external repository edits or deployment.

Accepted changes: exact Golden Hour environment reuse and background skip, hair/watch invariant math, retired local watch-distortion branch removal, diagnostic coverage and CPU clock fix. Preserve cache invalidation, full world-space art and live foreground. All gameplay/protocol unchanged; 30 FPS cap retains 60 Hz gameplay.

625 passing Node tests, two unchanged historical diagnostic-hash failures, one skip. Standard 3,000-frame parity plus final 350-frame moving Golden Hour parity and keyboard/cadence checks passed. Matched timing batch stopped after timestop-8; split-8 partial and later scenarios outstanding. Stationary hold mean ~48% lower, moving-split mean ~15% lower with p95 ~29.6 ms. No real-display/low-power 60 FPS claim. See QA for all limitations.

Development source companion preserves historical captures, tools and source. Two retired audio revisions are under archive/retired-audio. Runtime files and launch helpers are in the playable ZIP. Next steps: moving-camera cost, unfinished performance scenarios, long memory soak, startup, live networking, historical hash diagnosis. Do not silently rebaseline tests.

## v1.18.17 — Deadpan
- Q now performs a 90-tick vulnerable grounded taunt; P preserves spot ping. Move or act to cancel. Original crossed-ankle 3D-rig pose and four hand-lettered purple ゴ glyphs. New replicated taunt state and input bit require matching network editions. Golden Hour VFX unchanged. 41 focused tests and actual Chromium keyboard capture passed. See `FightTab_1.18.17_QA.md`. No deployment.

## v1.18.13 — Campus Tools
- Six movable backless benches (two per courtyard and two on Maple Street) replace the old courtyard bench platforms. Standing fighters collide with the full prop; an upright, settled, unarmed bench gives slide/landing-roll clearance via `FT.underpass`. Keep the seat rideable, the bench heavy/non-liftable, and its rotated/armed collision solid. Desk clearance remains unchanged. Practice can spawn benches. Bots use ordinary input bits for obstacle approach/slide/exit, downhill movement, sustained sprint, air dash, trombone extension, cushion removal/throw, Woodrow brace, springboard deployment/retrieval and scooter follow-up. Retain existing bot combat and navigation. All 595 CJS regressions passed; real Chromium CPU-input slide and a 3,600-tick 4v4 soak passed. No claim of optimal AI, complete objective strategy or Windows/online FPS validation. Matching network edition required. See `FightTab_1.18.13_QA.md`.

## v1.18.12 — Open Campus
- Ground-level exterior now uses one canonical gameplay area (ID 8, Outside); retain physical art sector IDs 7/8/9 for courtyard/street caches, decor, signs, navigation waypoints and practice destinations. Resolve gameplay IDs with `C.areaId`, bounds/labels with `C.areas`, map regions with `C.areaList`. Roofs remain separate. Time stop covers the whole exterior. Doors forced open by attacks, launched fighters or heavy props stay open for 60 local ticks, pause during time stop, and close only when clear. Normal interaction remains 26 ticks. Preserve the prior interruptible 18-tick full-turn watch activation, distinct entry/resume poses, 72-tick entry/exit holds, hit contact reveal, and performance changes. Matching network edition required. See `FightTab_1.18.12_QA.md`.

## v1.18.3 — Over-the-Shoulder Trombone
- Canary now uses a two-handed overhead heave, with a rear shoulder load, hip weight transfer, overhead swing, simultaneous release and forward follow-through. One rigid shared brass instrument is bound to fixed brace contacts by fixed-length spatial arm IK. The real hand trajectory drives the existing release ribbon; no duplicate ghost limb. The new native pixel asset is shared between held, thrown, retracted, extended and tracker versions. Existing physical throw/slide timing, pickup, collision, time stop, and v1.18.2 stability work are retained. No generated images. See FightTab_1.18.3_QA.md.

## v1.18.2 — Bot Match Stability
- Bot AI must call `canPickupProp(w,f,p)` with the world argument. Preserve defensive validation, bounded campus canvas caches, lazy room baking, audio cleanup and safe launcher. Canvas2D is the default; WebGL is optional. All 567 tests passed; three seeded bot matches completed, including hard 4v4 seed 31337 (previously crashed at tick 2463). Chromium replay reached tick 3915 with no page errors. Windows browser-window closure itself remains unverified. See FightTab_1.18.2_QA.md. Preserve poses, art and mechanics.

## v1.18.1 — Time Pose Ensemble
- Canary's eleven approved screen-facing stills form one shared entry/resume pool. Choose a deterministic cosmetic pair without replacement per cast (110 ordered combinations); replicate the pair in fighter snapshots. Do not reroll on the client, consume combat RNG, alter time-stop timing, or reuse the entry pose as its exit. Preserve frozen perception and overlapping-stop behavior. Resume uses inward-moving scene distortion and restores original colors; the original 24-frame room-resume hold is retained. Fixed rig, two uniforms, airborne variants, camera-local visibility and cut-in fallback for obstructed bodies. No image generation. QA: 564/564 automated tests, three real keyboard split-screen cycles, 44 native still cases, all 110 pairs. Remote multiplayer, WebGL, Windows uploader and eight-player hardware performance unverified. No deployment. See `FightTab_1.18.1_QA.md` and `screenshots/time-pose-ensemble/`.

## v1.18.0 — Supernatural Rendering
- Permanent visual rule: ordinary combat affects the world; supernatural powers affect how its framebuffer is rendered. Use `FT.Supernatural` and explicit power-specific profiles. Preserve natural pixel art and physical-item effects. Canary uses golden spiral refraction and negative stopped-time palette; Woodrow uses directional exchange compression/rebound. HUD and camera-local visibility stay intact. No power or simulation changes. Keep shader pass bounded at native resolution; Canvas2D fallback and accessibility toggle required. Use `docs/supernatural-lab.html` or VFX Workshop link to inspect profiles. Performance Intelligence records compositor cost. See `FightTab_1.18.0_QA.md` for tests and limitations (WebGL unverified in this browser). No deployment.

## v1.17.1 — Spin Depth Fix
- Targeted visual-only patch to the Golden Spin envelope: ambiguous midline ribbon pixels near the watch are now promoted to the foreground, and the front/rear classification has a small camera-facing bias so the wrap reads cleanly over Canary's torso instead of letting parts of the dramatic front sweep slip behind her body. Protected head/hand/watch regions still block overdraw, and the far arc remains masked by the silhouette. No gameplay, timing, charge, Golden Ratio construction, inputs, items, networking or Woodrow changes. See FightTab_1.17.1_QA.md. No image generation or deployment.

## v1.17.0 — Perfect Spin
- The native watch envelope is now a continuous, charge-shaped logarithmic spiral with asymmetric bright heads, tapered tails and a tilted projected orbital plane. Front strokes intentionally cross the torso; rear strokes are occluded by the silhouette. Protect face, fists and physical watch; split carried-object rendering uses separate front/rear passes. The orbit has a camera-facing readability bias rather than a fully physical 3D volume. Do not restore the old transparent-pixels-only envelope.
- At exact maximum, the rotating trails briefly contract and expand; a golden-rectangle construction traces outward from the watch pole, the fine guides appear later, and then the projection dissolves within about 1.2 s. Banked charge retains the rotating spiral but not the diagram. Completed full-charge pulls can echo the reveal (at least 1.65 s between echoes); activation also retriggers it. Keep the existing 0–9 rps physical rotor, slower envelope, team-neutral colors and one-shot metallic completion cue. Geometry stays near the watch with an outward readability bias. Tiny subdivisions remain pixel-limited.
- A brief, interruptible JoJo-inspired finishing gesture adds upper-body attitude without modifying gameplay, grounded foot targets or the ripcord IK solution. No changes to simulation, controls, damage, time stop, normal attacks, Woodrow or network edition. See FightTab_1.17.0_QA.md for verification and limitations. No image generation or deployment.

## v1.16.9 — Golden Ratio Awakening
- Strengthened the asymmetric gold rotor highlight and added a slower, charge-dependent rotating visual envelope (up to 2.3 turns/sec) so rotation remains readable even when the physical rotor reaches 9 turns/sec. Preserve the permanent forearm mount, ripcord, and team-neutral palette.
- At exact maximum charge, reveal an outward golden rectangle with eight recursively subdivided squares and joined quarter-circle arcs, with a travelling bright tracer and one-time radial snap. Its underlying geometry is phi:1; the physical rotor still uses the true logarithmic golden spiral. The projection stays while full charge is banked and clears as charge is consumed. Freeze/hitstop pause the visual clocks. The projection is deliberately screen-facing, anchored near the watch and drawn into transparent pixels; it is suppressed on front-only split passes to avoid covering carried objects.
- Synthesized metallic completion cue latches once per full charge. No changes to combat, controls, mechanics, networking edition or base animation keys. No image generation. 553/553 automated tests passed, plus Chromium E charge/bank/activate including exact maximum-charge reveal. Both palettes reviewed in native previews (1128 frames total, no canvas-edge pixels). Hardware multiplayer/FPS, auditory quality and extreme pose projection are unverified. See FightTab_1.16.9_QA.md.

## v1.16.8 — Golden Spin Polish
- Original JoJo / Steel Ball Run-inspired artistic direction for Canary: asymmetrical silhouettes, theatrical bravado, exaggerated weight shifts and confident expressions, with continuous fluid choreography and believable fixed-bone body mechanics. Preserve her resourceful dirty-fighting identity; avoid copying existing characters, specific poses or artwork. Apply this direction to future normal and special animation passes, not just the watch.
- Permanent forearm watch now sits at 40% of the elbow-to-wrist segment, with a more compact case and the ripcord socket on its outer crown. Dark neutral enamel and warm brass/ivory make the actual spinning spiral legible on both uniforms. True golden logarithmic spiral: radius multiplies by phi each quarter-turn, with phi-spaced rings and tapered golden spiral trails. Keep hand silhouettes visible and use local depth rather than flat overlays.
- Reauthored watch rev anticipation and recoil: stronger torso countertwist, deeper knee load, opening chest, smirk on recovery, continuous closed loop with existing socket IK and timing. No changes to normal attacks, other specials, simulation, charge rates, inputs or wire edition. No image generation.
- QA: 550/550 Node tests (547 CJS + 3 setup MJS), 94/94 historical native body/collision audit hashes, 1,048 candidate watch frames across both uniforms without canvas-edge pixels. Chromium live idle/charge/bank/activate passed. Visual previews use engine frames. See `FightTab_1.16.8_QA.md`. No deployment; eight-player hardware performance, live online multiplayer, Windows uploader execution and subjective visual approval unverified.

## v1.16.7 — Golden Ratio Spin Refinement
- Moved Canary's permanent spin watch higher up the forearm so it no longer crowds the hand silhouette during charge, item holds and special acting. The mount remains anatomical and follows the same right forearm through yaw/facing, but is now biased slightly back toward the elbow with a cleaner socket placement.
- Reworked the live rotor face around the Golden Ratio / golden-angle idea: a phi-based hub/ring layout, a more deliberate logarithmic spiral, a bright golden-angle fiducial and an off-centre counterweight. The moving interior uses team-neutral warm brass / amber / ivory tones so the Spin reads cleanly on both schools instead of leaning blue. Existing time-stop gameplay, charge logic, input, timings and Woodrow's watch-free status stay unchanged.
- Targeted QA passed: 6/6 watch/action Node tests and live Chromium charge/bank/activate screenshots. Human aesthetic approval, multiplayer and Windows uploader execution remain unverified. See FightTab_1.16.7_QA.md.

## v1.16.6 — Golden Spin
- Canary now wears a permanent anatomical forearm-mounted watch in the live renderer. Use `FT.WatchSpin` for charge-dependent phase, mount and socket; maintain one anatomical wrist through yaw, pause rotation on freeze/hitstop, and preserve the original gameplay. Gold spiral and tapered orbital trails use native pixels and local depth, not screen-space glow. Rev IK targets the socket, and the arm/torso track uses continuous cubic interpolation. No generated images. Woodrow remains watch-free. See GOLDEN_SPIN_QA.md and `tools/animation/watch-spin-review.cjs`. 549/549 Node tests; 94 legacy body/cloth hashes match excluding the new watch overlay; live Chromium charging/banking/activation test passed. Hardware performance and online play unverified.

## v1.16.5 — Fluid Specials & Practice Map
- Rebuilt all four directional/neutral Canary specials using continuous, shape-preserving cubic torso and arm tracks with foot-target interpolation, distinct anticipation, overshoot and recovery. Pop-Its include ground, air and fast stopped-time variants; a fixed-length spatial arm reaches toward the off-hand carton. The box, held trombone, bundled net, cushion and clicker are attached to the relevant hand and painted within the character layers, not as screen overlays. The held instrument and other small props are stylized placeholders. Existing watch choreography, normals and slide remain unchanged.
- M opens the existing campus map in practice; M or Escape closes it. Personal equipment pins use the existing owner-only tracker rules. No new gameplay timing, damage, input, networking, or collision changes; wire edition remains 1.16.4.
- 546/546 Node tests passed; all 94 historical native pixel/collision audit results matched; 476 new special-pose frames rendered across both uniforms in the added regression, checking fixed arm lengths and canvas edges. Chromium keyboard test passed for all four specials, remote trigger and practice-map toggles/pins. Subjective animation quality, live multiplayer, eight-fighter performance and Windows uploader execution remain unverified. No deployment. See FLUID_SPECIALS_QA.md.

## v1.16.4 — Special Acting Pass
- Canary down special is now a fictional sticky whoopee cushion rather than the counter. One persistent charge per Canary, remote detonation, moving prop/fighter attachment, frozen-room queue. F removes the cushion from a surface, prop or fighter; F again throws it, as do I/attack buttons. Throwing does not detonate it. Ownership never changes. Any fighter may remove or carry it, only the planter can remotely trigger it or see its tracker.
- **Tracker convention:** all tracked personal kit uses the shared `FT.ItemMarkers.collect` provider for HUD direction badges and campus map (M) pins. Preserve ownership and offscreen snapshot privacy. Public displaced flags use existing rules. Explicit exception to owner-only retrieval: transferable hostile sticky charges are physical pickups, not equipment returned to inventory. Do not generalize this exception to Woodrow's boards or Canary's trombone.
- Pop-Its use a provisional short snap from supplied SoundEffects.zip; no changes to their damage/physics. The cushion has a balloon-burst sample. Waveform-based selection only; actual listening still needed. Source provenance in docs/audio/sources.json.
- Character design: show personality through visible behavior, belongings and choreography, not biography exposition. Canary is a dirty-fighting delinquent; remove explicit robotics-club affiliation, preserve the campus Robotics Lab itself. Normal attacks not remade in this release.
- See WHOOPEE_CUSHION_QA.md. No deployment. All peers need matching game versions.

## v1.16.2 — Pop-Its & Equipment Trackers (current checkpoint)
- Canary's LED side special is now called Pop-it scatter. Only projectile art, particle effects, UI text and audio changed. Keep internal `led` identifiers and all timing, physics, chain, freeze and damage behavior unchanged.
- **Permanent character equipment convention:** persistent deployable or recoverable personal kit (e.g. trombone, springboard, scooter) gets an owner-only, per-viewport directional badge with the actual item icon using `FT.ItemMarkers`. Track the persistent deployer (`kitOwner` or equivalent), never the last attacker. Retain owner-visible positions beyond guest view rooms; do not reveal others' equipment. Remove the marker when recovered/destroyed/expired. Public flags keep their existing displaced-only rules. Do not add trackers to disposable projectiles.
- Personal kit should be retrievable with the normal interact binding (F by default) when nearby, settled, reachable, owned, unfrozen and unoccupied. Never delete an occupied board or another player's gear. Woodrow's original special retrieval remains as an alternate. Reuse the same eligibility predicate rather than duplicating rules.
- 524/524 Node tests and 94/94 historical Canary pixel/collision hashes passed. Actual Chromium keyboard pickup of both boards, pop-it throw/impact and tracker rendering passed. Real remote multiplayer, hardware FPS, subjective audio quality and Windows uploader remain unverified. No deployment.

# Current checkpoint — v1.15.5 Spatial Sprite Integration (opt-in)

Based on user-provided v1.15.4 Performance Reforging. Read `SPATIAL_SPRITE_INTEGRATION_QA.md` before editing. The complete candidate sprite library is now available in Settings → New Canary sprite library (experimental, visual only), with eight independent group switches. Original art remains default pending real eight-player benchmark and visual approval. Preserve Claude's exact-output optimizations, simulation, motion recipes, hair and cloth solver, original sprites, physics, wire edition and regression gates. No deployment. Use Motion Intelligence → Spatial sprite library, `complete-sprites`, and `sprite_library_catalog` to review candidate materials; use the existing Performance Intelligence framework before promoting any candidates. All 493 discovered Node tests passed, 94 historical pixel/collision hashes match with art off; 2,960 enabled native frames audited across both palettes, unchanged physical/cloth geometry. Some manual variants are provisional; do not automatically force them onto live poses. Real browser performance and online play are not verified in this environment. The original asset source and PNGs are in `tools/art/canary-spatial-library/`.

# Latest checkpoint — v1.14.7 Motion Intelligence 2.0
The previous two inspection tools are now integrated. Read `tools/animation/MOTION_INTELLIGENCE_2.md` and `MOTION_INTELLIGENCE_2_QA.md`. For every new animation candidate, call `review_motion_complete` or `node tools/animation/intelligence-cli.cjs complete MOVE_OR_RECIPE OUTPUT_DIR`; review both actual native render paths and both palettes, compare the original move and inspect flagged ticks/full playback before integration. Existing `inspect_motion`, `review_motion` and `volume_review` remain compatible. All 470 tests passed. 39 attacks audited, 0 errors / 19 existing warnings / 45 advisory hints (including palette duplicates). Keep the original renderer default. No gameplay, collision, recipe, art or network changes; wire edition stays 1.14.6. No publishing. Do not automatically modify a move to silence a geometric heuristic. Next: actual artistic choreography review, not infrastructure for its own sake.

## v1.14.6 Volumetric Rig
Read `tools/animation/VOLUMETRIC_RIG.md` and `VOLUMETRIC_RIG_QA.md`. Use the `volume_review` API to inspect experimental native spatial render alongside original with identical pose and timing. Keep the original mode default until explicit approval; do not change motion or collisions for renderer experiments.

# FightTab project instructions

For animation work, use the built-in `tools/animation/` interface first. Read `tools/animation/AGENTS.md` and `tools/animation/README.md`. It can extract existing moves, validate JSON pose timelines, render the actual pixel-art rig, and export animation data. Preserve gameplay unless specifically requested, inspect actual output, never use AI-generated artwork, and do not publish without permission.

## Motion API (v1.8.5)
Use `tools/animation/MOTION_API.md` and `motion-server.cjs` for all new animation work. The project-local MCP server is configured in `.mcp.json`; CLI is always available. Use authored keys and holds first, independent root motion, IK targets/locks, live hair and exact contact ticks. Inspect real rendered PNG/GIF output, then integrate only approved animation into the live rig. Never mistake a preview for gameplay verification. Keep the existing game's art and gameplay unchanged unless explicitly asked.

## v1.8.6 Motion Workshop
Read `tools/animation/WORKSHOP.md` before animation work. The existing MCP/HTTP/CLI now provides pose inspection, key and IK editing, editable one-tick tapered smears, frame-specific hitbox editing, reference breakdown and overlay PNGs. Use the isolated actual practice preview to test move-linked drafts before integrating. Keep authored holds, independent hair and original game timing. Do not install examples or change combat balance without approval. No image generation.

## v1.8.7 slide integration
Use `tools/animation/motion-examples/slide-runtime.json` as the installed slide pose study. Only compiled authored pose values are integrated, not preview motion. Check neck attachment and silhouette at every held key and both facings; use the shared neck bridge, not disconnected sprite offsets. Use focused gameplay output checks rather than new editor features.

## v1.8.8 VFX workflow
Read `tools/animation/VFX_API.md`. Use the shared 60 Hz effect timeline and actual VFX preview images for authored particles, impacts, trails, camera, screen and sound cues. Reuse the bundled Surface Lab VIII source (`tools/animation/surface-lab/Surface-Lab-VIII.html`) for future screen effects; do not recreate its algorithms needlessly. Preview first, port only requested effects, preserve accessibility and gameplay, and never claim a studio preview proves live gameplay.

## v1.9.4 leg anatomy (user-approved slide benchmark)
Preserve the current downhill slide; it is the user's preferred animation. When authoring an ordinary grounded pose, make the shoe the support, not the kneecap. Knees hinge backward relative to the thigh (negative relative flexion); use a forward knee and planted ankle for squats, low kicks and recovery. Keep fixed thigh/shin lengths, a credible weight-bearing support leg, and inspect the actual rendered foot and knee silhouette. Do not use a kneeling pose as a shortcut for a crouch. Intentional rolls, aerial poses, knockdowns, climbing and the approved slide are separate contact cases. Run `node --test tests/leg-anatomy.test.cjs` with existing hitbox and gait checks. Keep authored smear cels and exaggerated acting, without forcing anatomically impossible support poses. Review before/after at normal game scale.

## Running anatomy (v1.9.5)
Preserve anatomical-sprint.json and the installed eight free sprint keys; check actual planted support and knee clearance across the full distance clock, not just raw authored keys. Preserve loaded running and the approved downhill slide. Use tests/running-anatomy.test.cjs.

Keep the movement inertia overlay presentation-only. Preserve authored combat cels and approved downhill slide; check full-speed braking, takeoff and landing with synchronized state traces. Grounded support must be on the shoes, not the knees.

## v1.9.9 full locomotion momentum
Keep the authored impulse keys and presentation-only traversal context in anim-core.js/canary-anim.js. Second-jump and wall-kick impulses use actual jump-resource and wall-lock changes, not attack or input delays. Contact IK must run after the inertia overlay so feet and hands remain anchored. Preserve active downhill slide, loaded gait, held attack cels and defensive reaction/roll timing. Exercise the actual keyboard movement routes with tests/browser-full-locomotion.py, and run tests/full-locomotion.test.cjs alongside the entire suite. Do not describe synthetic previews as gameplay tests.

## v1.9.10 Combat Anatomy
Use the move-specific `COMBAT_LEGS` keys in `docs/js/canary-anim.js` as the current normal/auto-combo anatomy source. All 39 live attacks now have explicit support-leg, chamber, contact and recovery cels, fixed bone lengths, and a combat flexion limit of 120 degrees. Keep the grounded support shoe at 1.6 rig units and knees clear of the floor. Low sweep and sliding *attack* are distinct from the approved downhill locomotion slide, which is unchanged. Recovery uses cached, simulation-tick-keyed lower-body cels and a bounded presentation-only momentum spring for torso/shoulder recoil. Do not smooth the active contact or authored smear; do not alter gameplay timing. Run `tests/combat-anatomy.test.cjs`, `tests/leg-anatomy.test.cjs`, and real keyboard checks. The compiler under `tools/animation/compile-combat-anatomy.cjs` accepts an extracted v1.9.9 baseline and output JSON path for reproducibility; it is not a runtime dependency. Inspect rendered silhouettes, not just numeric angle bounds.

### Uniform cloth (v1.9.11)
`FT.UniformCloth` in `docs/js/hair-physics.js` supplies bounded secondary deformation through `CharReforged.clothFor` and `render.js`. Preserve the pinned waist/neck and original skirt coverage envelope; keep anatomical body poses independent. Do not make the cloth a gameplay collider. Maintain freeze and single-update-per-timestamp behavior. Static cel comparisons may omit cloth; gameplay previews should include it.

## Climbing (v1.9.13)
Preserve the three-dimensional climbing contact solve in `char-reforged.js` and the authored reach/pull/step cycle in `canary-anim.js`. Knees bend toward the climbing surface, not laterally; keep fixed lengths and narrow, natural limb positions. Use continuous actual traversal distance, alternating support, and bounded torso settling. Keep the approved downhill slide unchanged. Run `tests/climbing-anatomy.test.cjs` and `tests/browser-climbing.py`; inspect ladder, rope and sideways net renders. Do not modify climbing gameplay or trombone mechanics for an animation-only request.

## Motion Intelligence
For animation work, follow `tools/animation/MOTION_INTELLIGENCE.md` (AI-first authoring, reference retargeting, whole-motion quality checks, 3D target solving, actual raster review and practice tests). The CLI and MCP are interchangeable. Keep rejected fixtures as negative controls and never overwrite approved animations automatically.

v1.14.8: use the unified review with `spatialCloth:true` or CLI `complete-cloth` to inspect hair and skirt. See SPATIAL_SECONDARY_QA.md. Preserve simulation fingerprint and independent volume/cloth options. Always inspect actual native rasters in addition to diagnostics.

### v1.14.9 skirt clearance
See `SKIRT_CLEARANCE_QA.md` in the project root. Use Motion Intelligence `front-kick` / `front-kick-quarter` fixtures and inspect `secondary.skirt.coverage` and `volume.proximalLeaks` / `distalInFront` when editing spatial cloth; distinguish a legitimate foreground distal limb from proximal garment penetration. 479/479 regression tests passed. No gameplay changes; preserve optional volume setting.

## v1.15.0 — Spatial Garments
Latest checkpoint: `FightTab-1.15.0-Spatial-Garments.zip`. See `SPATIAL_GARMENTS_QA.md` for implementation, 481 passing regressions, browser verification and residual collision/stretch limitations. Spatial skirt now uses triangle-sampled full-leg constraints and midpoint sweep proxies, NOT exact continuous collision; fitted authored charcoal athletic shorts share the thigh and pelvis rig. Use `secondary.skirt.collision` and `coverage.visibleShorts` (relative to skirt), not the retired proximal mask leakage assertion. Preserve all approved combat recipes and the optional arm volume control. Check both forward-kick fixtures and 5H with actual native cels. Do not hide geometric residuals; improve the extreme-pose panel stretch and profile eight-player rendering next.


## 1.15.1 Stable Motion
See [STABLE_MOTION_QA.md](STABLE_MOTION_QA.md). Slide state no longer times out on flat ground while Down remains held; speed pose transitions blend. Cloth spike candidates are guarded against new deep contacts and the unsupported waist triangle is removed. Preserve approved slide keys and run the full test suite plus native comparisons. 485 tests passed; headless render performance cost and residual cloth intersections remain known limitations. Wire edition changed; use matching versions.


## v1.15.2 — Spatial Stability
See `SPATIAL_STABILITY_QA.md`. Exact-output collision broad-phase optimization; existing authored art, poses, simulation, and slide behavior retained. New stress fixtures and v1.15.1 pixel/diagnostic parity gate. 487 tests passed; further fold-compression experiment rejected rather than risk clipping. Do not silently replace baseline hashes or claim cloth is intersection-free. Wire edition unchanged.

## v1.15.3 — Rendering Optimization
Exact cloth cache, invariant geometry/topology and conservative broad phase; no changes to art, poses, collision accuracy, simulation or wire edition. 488 regression tests and full native pixel/collision parity passed. Eight-fighter FPS improved but remains below 60 in local smoke samples. See `RENDERING_OPTIMIZATION_QA.md`. Preserve per-fighter inertia and swept inputs in all future optimizations.

## v1.15.4 — Performance workflow (permanent)
Before and after any change that may affect frame cost (renderer, cloth, hair, limbs, VFX, props, campus), follow `tools/perf/PERFORMANCE_INTELLIGENCE.md`.
- **Measure:** run `node tools/perf/perf-cli.cjs bench . --out before.json`, then `timers` or `profile`.
- **Prove exact output:** run `perf-cli parity <previousReleaseRoot> .` on all 10 scenarios; it must report IDENTICAL. Also run `FT_ASSERT_STABILITY=1 node tools/animation/spatial-stability-audit.cjs` and the full `node --test tests/*.test.*`.
- **Benchmark and keep or revert:** run `bench` and `compare`, and keep a change only if it is measurably faster.
- **Forbidden:**
  - pose quantization
  - lowering the sim rate, quality or resolution
  - removing fighters, cloth, hair, collision or VFX
  - stale caches (every key must include every input; validate cached tables against their source rows)
- **The harness:** `docs/js/perf-intelligence.js` must stay inert unless `?perf` or `window.FT_PERF` is set.
- **Real hardware:** headless numbers are relative CPU on a software canvas. Use `RUN_PERF_BENCHMARK.bat` (`?perf`) on real hardware for FPS.

## Performance Intelligence 2.0 (v1.18.9)
For performance work, follow `tools/perf/PERFORMANCE_INTELLIGENCE_2.md`. Capture matching baseline/candidate scenarios and inspect exclusive timers, ability buckets, lag spikes and resource trends; use the old CDP profiler and exact pixel-parity tools. Retain disabled-by-default diagnostics and reversible wrappers. Do not claim GPU timings, confirmed leaks or FPS gains without appropriate measurements.

## v1.18.10 — Temporal Motion Synchronization
For changes to the renderer, animation clocks, particles, or time stop, run `node --test tests/temporal-motion.test.cjs` and `python tests/browser-temporal-motion.py` (optional previous ZIP path for comparison). The latter invokes `FT.Perf.temporalAudit()` in the real shell with virtual 1/2/4/irregular tick frame gaps, exporting `screenshots/temporal-motion/cadence-report.json`. A compatible Node Playwright installation can also invoke `node tools/perf/perf-cli.cjs temporal . --out temporal.json`. Require zero position, motion and trail differences at shared ticks. Do not require pixel identity between different frame rates: cloth, hair and ghost capture are still bounded presentation samples. No per-tick rasterization or changes to gameplay timing. Preserve room-local locks and 72/72 tableaux; use cached entry transition for 24 ticks and the full native negative thereafter. Test normal and contact-ended exit using `tests/browser-time-tableau.py`. The deterministic audit is not a hardware FPS benchmark.

## Exact optimization gate (v1.18.11)
For optimization-only releases, use `tests/browser-fps-parity.py` and `tools/perf/cloth-parity.cjs` against the prior build, in addition to normal regression checks. Time the game without forcing canvas readbacks; use separate deterministic parity captures to check every sampled canvas hash. Do not treat a matching sample as proof of every possible pose or a CPU benchmark as hardware FPS. Keep the same collision samples, time-step logic, animation cels, render resolution and feature settings unless the user explicitly authorizes a change.

## v1.18.14 — Slide Tools
- Carry objects/cushions/flags while sliding; retain mass penalties and cargo-sensitive clearance. Do not enable ally piggyback slides. Low carry grips and folded flag cloth preserve existing locomotion and flag ownership.
- Canary slide rev uses simulation-tick progress and the existing single-rev bank semantics; continue charging on exit with E held. Preserve banked charge on interruption, no topping up. Cargo grips take precedence over the two-handed ripcord animation. Snapshot transmits slideRev and flag angle. Bots use cargo-aware slide routes and safe slide charging.
- 606/606 full tests before final refinements, 128/128 final focused tests, live Chromium renderer/controller checks. See FightTab_1.18.14_QA.md.

## v1.18.15 — Render Cap
Optional persistent Settings → Frame rate → 30 FPS mode gates only canvas drawing, not input, 60 Hz simulation, motion/effects sampling, audio or networking. Default display refresh unchanged; same wire edition as 1.18.14. FPS display counts actual draws; Performance Intelligence distinguishes draw FPS from callback rate. Keep this local presentation preference out of gameplay/snapshots. No art or mechanics removed. 615 unique tests passed; deterministic Chromium parity (240 ticks, 240 vs 120 draws) and real keyboard smoke test passed. Low-power hardware and online performance unverified. See FightTab_1.18.15_QA.md.

## v1.18.16 — Golden Hour
User-selected Golden Fracture recipe: legacy palette including Canary, exact screen-aligned golden square shutters and luminous dark-edged gold engraving, stylized construction lines, no time-stop particles. Ripple Glass replaced by bounded previous-image Temporal Feedback during entry and release. Live stopped scene is regraded each redraw; only the gold overlay and genuinely immutable tableau are cached. No gameplay, animation, simulation, wire edition or render-cap changes. See `FightTab_1.18.16_QA.md` and browser golden-hour tests. Never reintroduce stale full-screen live caches or continuous high-resolution feedback for this effect.

## v1.18.18 — World Refraction
World-aligned room-sized golden optical seams and temporal feedback rendered behind live fighters; preserve palette, no particles, unchanged simulation and protocol. See FightTab_1.18.18_QA.md for tests and performance limitations.


# FightTab 1.19.88 — Weighted Choreography
Base: 1.19.87 Shoulder Carry. No combat or physics values changed.

- Rider pelvis and abdomen align to the live carrier shoulder skeleton, with bent hanging legs, lowered head and asymmetric arm placement. Both grip targets are derived from rider anatomy and solved through the existing fixed-length arm IK. The renderer shares one evaluated pose between carrier layers and draws the rider in a complete articulated layer. This is a presentation anchor; existing simulation collision positions remain unchanged.
- Lifting blends from a standing rider into the load pose and adds knee compression for a stationary grounded carrier. Movement keeps distance-driven gait, continuous interpolation, slope-aware foot targets and original run/slide/air pose logic. Rider sway and struggle are bounded; no new movement stats or art.
- Directional throw uses an interpolated heave/follow-through/recovery track; release remains immediate at the same gameplay frame. Dismount mechanics unchanged.
- Removed two matching decorative foreground pillars in main hall and clubroom through the existing reviewed agent art pipeline. Legitimate walls, shafts, railings and stair supports retained. All 33 match and hub room instances rendered as static audit thumbnails, zero authored foreground pillars; full before/after and diagnostic maps for the two changed room scenes. The art preview passes packed JSON as script source to avoid slow Playwright nested argument serialization. No approval gate bypass.
- 348/348 Node regression tests passed; Chromium grab/lift/run/jump/throw with Canary carrying Janny passed, no runtime errors. Inspected held pose and room thumbnails. See review/shoulder-carry and review/remove-foreground-pillars.
- Not verified: every pairing/facing and slide/landing/throw animation at human play speed, live multiplayer, hardware FPS, Windows BAT, exhaustive interactive room traversal. Rider pose is not a full physical ragdoll.
