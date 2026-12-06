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

## 1.19.84 — Exclusive Music

Removed the retired 63.7-second Harrison projection audio loop from the sound-effects bus and asset bank; the ordinary procedural score is disconnected while the MP3 owns music playback. Timing and breakthrough effects remain unchanged.

## 1.19.83 — Three Breaks

Harrison now has three distinct cadence breakthroughs at 26, 40 and 56 (hard cap unchanged), once per uninterrupted chain. Existing four running profiles and animation assets retained. Ordinary successful timings randomly use supplied Parry 1–3; first and second breaks use Parry Win; final uses Stagger. Native speed music exclusively owns the soundtrack while active: score gain zero and procedural scheduling suspended. See `FightTab_1.19.83_QA.md` for tests and remaining limitations.

## 1.19.82 — Speed Music

Harrison music now starts during active supernatural speed in offline single-player practice, endless track and CPU matches, even without a nearby rival. Online proximity remains victim-only. Trusted-input native playback priming, playback-state diagnostics and stronger score crossfade added. Same MP3, no combat or doorway changes. See `FightTab_1.19.82_QA.md` for validation and limits.

## 1.19.81 — Unified Doorways

Current mainline combines Audible YOmotion and Background Doorways. See FightTab_1.19.81_QA.md for integration changes and verification (340/340 tests). Use this build for future development.

## 1.19.78 — Capture Cadence

Harrison: Q/P captures current momentum; a correctly timed capture adds the existing Momentum Recursion impulse. E/semicolon releases the bank in the held direction (or facing). When already in live overdrive, directional E can redirect without banking or granting an impulse. Release restarts the running timing window; intentional storage pauses it, retaining earned tiers while banked. Rapid Q→E retains the locomotion state and holds camera framing on the capture tick. Residual Momentum and the rest of the combat system are unchanged. See FightTab_1.19.78_QA.md.

# 1.19.78 - Background Doorways checkpoint

Run PLAY_FIGHTTAB.bat. Use Up + Interact (W + F) at the RESTROOM door in Main Hall. See FightTab_1.19.78_QA.txt for tests and explicit first-checkpoint limitations.

## 1.19.77 — Residual Momentum

Replaced independent moving action echoes with fixed normal-attack pose samples. Above accumulated speed 26: 11 live ticks (~183 ms); above 40: 22 ticks (~367 ms). A sample requires actual movement and active normal-attack geometry, not startup, recovery or Q/E activation. Each individual strike and all its snapshots share the original contact ledger; no new strike serial, future animation, autonomous follow-up, or independent bank. Residual prop contacts use normal mass-aware base impulse but do not spend the live runner’s bank. Q/P remains vector redirection; E/; and cadence remain intact. Other fighters retain ordinary harmless full-colour pose trails. Active snapshots use stronger alpha, no new distortion/filter; matching rendered frames are copied, missed presentations use stored pose geometry. See FightTab_1.19.77_QA.md.

## 1.19.66 — Kinetic Contact

Q/P now ordinary taunt; E/; self momentum and cadence unchanged. Confirmed prop attacks redirect existing motion and transfer finite mass-aware impulse; ordinary real contact may spend up to 10% of own momentum (max 30 units) and 120 bank units once per attack. Successful normal moving-prop pickups capture linear momentum before resetting motion; normal prop and enemy throws spend up to 120 bank units, subject to 60 speed envelope. Echoes reserve up to 120 bank units at detachment, share the original hit ledger, strike props using bounded swept collision, and refund unused reserve on expiry for living owners. No additional drain from runner after echo creation. Objectives, ally toss, gear retrieval and frozen-object handling remain separate. Camera/VFX/audio files unchanged; actual live browser/hardware/multiplayer balance not verified. See FightTab_1.19.66_QA.md.

## 1.19.34 — Kinetic Cadence
See `FightTab_1.19.34_QA.md` for controls, anti-spam fix, rhythm mechanic, VFX/audio changes and limitations. This supersedes 1.19.33.

# 1.19.32 — Kinetic Paper

Current cumulative checkpoint. Woodrow: Q target, E self; tap to store, hold 0.2 s, aim and release to launch. Janny: Q copy, E recall; tap a pair or hold E for the fixed color dial. New character-specific ability HUD, kinetic strokes, paper flick/seal effects and distinct audio. Preserves Kinetic Punch, Grab Counter, persistent bounce pad and Canary's original controls. See `FightTab_1.19.32_QA.md`. Matching network editions required.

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

# 1.19.27 — Uniform Finish

Current mainline. Woodrow: removed screen-space shoulder pads, continuous sleeve shading, 29% longer and wider physical tie, larger rounded loafers with unchanged sole support height. Original gameplay, female art, environmental art and four BAT launchers preserved. 148/148 tests pass; environment aesthetic audit valid. Actual eight-direction and five motion-pose render comparisons reviewed in both palettes. Live gameplay and hardware FPS not verified. See `FightTab_1.19.27_QA.md`. Start `PLAY_FIGHTTAB.bat`.

---

# 1.19.25 — Garment Contact

Male-only jacket shoulder/collar coverage, shared chest/tie envelope, and rounded spatial loafers. The tie uses fixed-length segments and collision clearance against the exact piecewise-linear front envelope; existing spring state and freeze behavior remain. New shoe mesh rotates with the rig instead of using the side silhouette in frontal views. 148/148 tests pass. See `FightTab_1.19.25_QA.md`. Use `PLAY_FIGHTTAB.bat`.

---

# 1.19.24 — Male Uniform Pass

This checkpoint refines the male school uniform upper body. The torso now follows the shoulder line more faithfully, the jacket silhouette is broader and more tailored, the tie is re-centered and enlarged for readability, and the sleeves blend into the torso more naturally so the arms no longer look detached or oddly angled. Female renders and gameplay remain unchanged. Cache/version tags refreshed for the updated renderer. Verified with the full Node test suite (147/147 pass), including all male garment and tie regressions. Start `PLAY_FIGHTTAB.bat`.

---

# 1.19.23 — Clean Runtime

Current mainline, superseding 1.19.22. Start `PLAY_FIGHTTAB.bat` (or `PLAY_FIGHTTAB_SAFE.bat` for the separate software-rendering browser profile). GitHub publishing: `UPLOAD_FIGHTTAB.bat` (choose current ZIP or drag it onto the BAT). Firebase setup: `SETUP_ENTER_ONLINE.bat` (existing enter-f1c88 project; do not change the project or rules casually). The other five BAT shortcuts are retired, not their features. From the extracted game root use `PLAY_FIGHTTAB.bat --lan`, `PLAY_FIGHTTAB.bat --art`, `PLAY_FIGHTTAB.bat --perf` or `PLAY_FIGHTTAB.bat --perf2` as needed; art agents use `node tools/art/agent.cjs catalog` and `tools/art/AESTHETIC_QUICKSTART.md`.

The game ZIP retains all current source, editable asset libraries, runtime files, tests, authoring tools and five approved art-review directories. Historical screenshots, duplicate staged/baseline snapshots, old review scripts and redundant launchers are in the separate `FightTab-1.19.22-Historical-Review-Archive.zip`; extract into the project root if historical reproduction is needed. Older documentation may refer to retired launchers or archived paths. Do not rerun historical art jobs on current assets.

See `FightTab_1.19.23_QA.md` for exact renderer parity, the local CLI benchmark, release audit and remaining limits. Preserve the network edition, gameplay and visual quality. No deployment or live rule changes.

---

# 1.19.22 — Chromatic Uniforms (merged checkpoint)

Use this as the current mainline. Merged Work Mode 1.19.21 Chromatic Reforging with the complete male torso reconstruction branch using 1.19.17 Aesthetic Intelligence as their common ancestor. No overlapping edits. All original 1.19.21 files retained; room/prop art, editable sources, tools and review receipts byte-identical. Male renderer and associated tests copied exactly from the cumulative male branch, excluding an accidental .bak file. New version and cache tags only; network edition unchanged. 145/145 Node tests pass, including 52 pixel-identical female renders, 72 male rotation/bend cases and tie freeze/length/state tests. Art release audit valid, source/output hashes match. Browser smoke test attempted but local navigation blocked by administrator; fresh live gameplay, multiplayer and physical laptop FPS remain unverified. Historical Chromatic performance numbers predate the male merge. See FightTab_1.19.22_QA.md. Start PLAY_FIGHTTAB.bat. Do not apply earlier male patches again.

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

# 1.19.16 — Agent Art Workflow
Use `OPEN_ART_AGENT.bat` or `node tools/art/agent.cjs catalog`. Read `tools/art/AGENT_QUICKSTART.md` for batched edits, native previews, exact comparisons and revision checks. Runtime/art untouched from Spatial Construction; this is an authoring-only release. See `FightTab_1.19.16_QA.md`.

# 1.19.15 — Spatial Construction

Open `OPEN_ART_STUDIO.bat` → Art Direction / Room Editor. New projected floor, window recess, furniture faces, foreground cutaways and spatial architecture controls. See `FightTab_1.19.15_QA.md` for tests and limitations. All gameplay definitions unchanged.

# 1.19.14 — Spatial Reforging

Open `OPEN_ART_STUDIO.bat` → Art Direction / Room Editor. Source-aligned window/fixture lighting, bounded occlusion, solid decorative extrusion, camera crop scrubber and height/normal authoring. New live accents and ground shadows are render-only. Three benchmark scenes; not a complete 3D world or campus remaster. See `FightTab_1.19.14_QA.md`.

# 1.19.13 — Art Direction

Open `OPEN_ART_STUDIO.bat` and choose Art Direction / Room Editor. Editable room layers, 3 benchmark scenes, material library and art-only authoring API. No physics changes. See `FightTab_1.19.13_QA.md`.

# 1.19.12 — Environment Art Studio

Open `OPEN_ART_STUDIO.bat` to use the new editor. 27 prop variants and two bedroom art assets; no changes to physics or character mechanics. Local AI authoring API: `tools/art/README.md`. QA: `FightTab_1.19.12_QA.md`.

# 1.19.11 — Paper Flick

Janny can tag deployed bounce pads, wheelboards, trombones and native whoopee cushions. A compact wrist-flick animation and paper feedback accompany guided throws; controls and twin trackers remain intact. See FightTab_1.19.11_QA.md for behavior, tests and remaining limitations.

---

# 1.19.10 — Guided Notes

Janny now uses directional soft lock-on, a gently guided note projectile, and immediate placement on contact. Tap E to throw, hold E to choose, release E to recall; a neutral hold recalls the newest pair. Both attached twins have color-coded compass trackers with actual object icons. Offscreen markers persist; nearby markers appear while holding E. See `FightTab_1.19.10_QA.md` for tests and limitations.

# 1.19.9 — Awareness

Time stop now reveals the stationary changed room for 0.5 seconds, with buffered defensive/ability inputs for frozen victims. Canary can stop the morning clock and school bell. Original 1.19.7 audio behavior restored. See `FightTab_1.19.9_QA.md`.

# 1.19.8 — Time Skip

The authoritative resume hold is now 12 ticks (0.2 seconds), down from 72. The 72-tick entry hold and actual charged stop duration are unchanged. Reverse reveal runs during the short hold; the view snaps to the live scene at unlock, followed by a cosmetic edge fade. Frozen listener sound is attenuated and combat cues suppressed; shared local audio favors an unfrozen viewport. See `FightTab_1.19.8_QA.md` for verification and limitations.

# 1.19.7 — Frozen Doorways

Doors bordering an active time-stop or resume-locked room now show a cached Still Hour color grade on the physical door leaf when viewed from outside. Open gaps remain unfiltered. The authoritative time stop, entry and resume durations are unchanged. See `FightTab_1.19.7_QA.md`.

# 1.19.6 — Sticky Flight

Run `PLAY_FIGHTTAB.bat`. Choose Janny from the bed with A/D or from the classic character menu. Tap E to throw a note and duplicate the prop it hits. Hold E and press a direction on the wheel to recall the matching pair. Only currently attached pairs appear; each color keeps its fixed direction. Recall damages all fighters along both flight paths, including Janny and allies, subject to normal guard and invulnerability. Local bot matches now draft one of each fighter per school (3v3 with the current roster); opposing mirror picks are allowed. The compact watch spiral is restored without the scene-wide distortion. See `FightTab_1.19.6_QA.md` for controls and verification.

## 1.19.4 — Conservation of Motion

Woodrow now absorbs, banks, redirects, releases and swaps momentum. E = swap (or bank self if no target), S+E = bank self, W+E = bank object, Shift+E = release self, I+E = release object. Hold WASD to aim release. No gameplay bank cap or cooldown; numerical speed envelope retains unspent bank. See `FightTab_1.19.4_QA.md` for details and test limitations.

# 1.19.0 Before the Bell

The main menu is now a place: wake in a bedroom and run to class. See `FightTab_1.19.0_QA.md` and `CONTINUATION.md`. `?classic` restores the old menu. Run PLAY_FIGHTTAB.bat as before.

# 1.18.24 Stillwater checkpoint

See `FightTab_1.18.24_QA.md`. Six outdoor tables replace bench props; no golden scene geometry or watch envelope; simple native-display bubble over the existing grade. Preserve entry/release timings, cache invalidation, prior fixes and 60 Hz simulation. Matching network edition required.

# FightTab 1.18.22 — Still Hour

Extract and run PLAY_FIGHTTAB.bat. Optional 30 FPS rendering remains in Settings; gameplay stays 60 Hz. Read FightTab_1.18.22_QA.md for measured results and unresolved checks. Authoring materials and historical screenshots are in the full source companion.

## v1.18.17 — Deadpan
- Q now performs a 90-tick vulnerable grounded taunt; P preserves spot ping. Move or act to cancel. Original crossed-ankle 3D-rig pose and four hand-lettered purple ゴ glyphs. New replicated taunt state and input bit require matching network editions. Golden Hour VFX unchanged. 41 focused tests and actual Chromium keyboard capture passed. See `FightTab_1.18.17_QA.md`. No deployment.

## v1.18.13 — Campus Tools
- Six movable backless benches (two per courtyard and two on Maple Street) replace the old courtyard bench platforms. Standing fighters collide with the full prop; an upright, settled, unarmed bench gives slide/landing-roll clearance via `FT.underpass`. Keep the seat rideable, the bench heavy/non-liftable, and its rotated/armed collision solid. Desk clearance remains unchanged. Practice can spawn benches. Bots use ordinary input bits for obstacle approach/slide/exit, downhill movement, sustained sprint, air dash, trombone extension, cushion removal/throw, Woodrow brace, springboard deployment/retrieval and scooter follow-up. Retain existing bot combat and navigation. All 595 CJS regressions passed; real Chromium CPU-input slide and a 3,600-tick 4v4 soak passed. No claim of optimal AI, complete objective strategy or Windows/online FPS validation. Matching network edition required. See `FightTab_1.18.13_QA.md`.

## v1.18.12 — Open Campus
- Ground-level exterior now uses one canonical gameplay area (ID 8, Outside); retain physical art sector IDs 7/8/9 for courtyard/street caches, decor, signs, navigation waypoints and practice destinations. Resolve gameplay IDs with `C.areaId`, bounds/labels with `C.areas`, map regions with `C.areaList`. Roofs remain separate. Time stop covers the whole exterior. Doors forced open by attacks, launched fighters or heavy props stay open for 60 local ticks, pause during time stop, and close only when clear. Normal interaction remains 26 ticks. Preserve the prior interruptible 18-tick full-turn watch activation, distinct entry/resume poses, 72-tick entry/exit holds, hit contact reveal, and performance changes. Matching network edition required. See `FightTab_1.18.12_QA.md`.

## v1.18.11 — Exact Performance
- Conservative character raster/depth and cloth solver optimizations, with no feature or animation removals. Four paired Chromium workload comparisons, exact sampled canvas/state parity, and live time tableau/bot stress checks. See `FightTab_1.18.11_QA.md` and `tools/perf/reports/1.18.11-comparison.json`.

## v1.18.10 — Temporal Motion Synchronization
- Motion context follows fixed simulation ticks and measured ground displacement, not render calls. Existing foot-plant solver and authored poses retained. Trails record actual simulation samples; effect lifetimes use tick clocks, afterimages use actual previously painted poses. First 24 ticks of the 72-tick entry tableau use a cached expanding radial refraction into the mature negative; the remaining 48 ticks hold the final image. Normal and hit-triggered exit behavior unchanged. 51 focused tests passed; actual shell/renderer virtual cadence audit at 60/30/15 FPS and irregular intervals matched positions, motion, and ribbons at shared ticks, and real split-screen keyboard tests passed. Full suite not completed. See `FightTab_1.18.10_QA.md`.

## v1.18.8 — Ability Performance
- Faster Canvas2D local distortion tiles, bounded reverse shutter and independent smooth combat overlay. First full time stop now has an authoritative 72-tick entry hold before the watch timer starts; final reveal remains 72 ticks. Hit-ended stops retain the contact pose. See `FightTab_1.18.8_QA.md`. Matching network edition required.

## v1.18.7 — Time Tableau
- Entry clear still up to 1.2 s; 72-tick final reveal (24-tick reverse lens + 48-tick clear hold). Hit-ended full stops retain the actual contact cel; normal exits use distinct randomized poses. Contact capture hides obstructive local player card. Active watch duration and startup unchanged. Matching network edition required. See `FightTab_1.18.7_QA.md` for tests and limitations.

## v1.18.6 — Spectral Refinement
- Refined attack ribbons using measured startup approach, actual world-space limb history, individual section fade, character-specific spectral palettes and restrained bright cores. Two-tone speed echoes preserve historical poses; stale room histories are discarded. Contact flash settles faster. No gameplay or artwork changes. All 570 Node regressions passed; actual Chromium keyboard attack/echo tests and in-browser split-screen resume passed; 18-second eight-player stress check had no crash or page error. Performance is not yet verified at 60 fps on Windows. See `FightTab_1.18.6_QA.md`.

## v1.18.5 — Spectral Motion
- Speed-triggered historical pose echoes, detached world-space attack trails, and continuous-resolution combat VFX. The character/campus pixel artwork, previous heavy side-loaded trombone revision, and simulation are retained. Actual pose snapshots are bounded and freeze with the fighter; ordinary run speed does not emit them. Vector attack/impact/fragment effects use spectral violet, cool highlights and warm impact accents. See `FightTab_1.18.5_QA.md` for tests, captures, and limitations.

## v1.18.4 — Heavy Side-Loaded Trombone
- Reauthored the existing two-handed trombone body and grip tracks to draw from behind Canary's back, coil toward her side and use a weighted hip/shoulder swing. Throw timing and physical instrument art are unchanged from 1.18.3.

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

# Current release — v1.16.1 Momentum Exchange

Open `PLAY_FIGHTTAB.bat` or `docs/index.html`. Select Woodrow to use his new E ability and four directional specials; Canary remains selectable. See `WOODROW_MOMENTUM_QA.md` for controls, mechanics, tests and limitations.

# Current checkpoint — v1.15.5 Spatial Sprite Integration (opt-in)

Based on user-provided v1.15.4 Performance Reforging. Read `SPATIAL_SPRITE_INTEGRATION_QA.md` before editing. The complete candidate sprite library is now available in Settings → New Canary sprite library (experimental, visual only), with eight independent group switches. Original art remains default pending real eight-player benchmark and visual approval. Preserve Claude's exact-output optimizations, simulation, motion recipes, hair and cloth solver, original sprites, physics, wire edition and regression gates. No deployment. Use Motion Intelligence → Spatial sprite library, `complete-sprites`, and `sprite_library_catalog` to review candidate materials; use the existing Performance Intelligence framework before promoting any candidates. All 493 discovered Node tests passed, 94 historical pixel/collision hashes match with art off; 2,960 enabled native frames audited across both palettes, unchanged physical/cloth geometry. Some manual variants are provisional; do not automatically force them onto live poses. Real browser performance and online play are not verified in this environment. The original asset source and PNGs are in `tools/art/canary-spatial-library/`.

# Latest checkpoint — v1.14.7 Motion Intelligence 2.0
The previous two inspection tools are now integrated. Read `tools/animation/MOTION_INTELLIGENCE_2.md` and `MOTION_INTELLIGENCE_2_QA.md`. For every new animation candidate, call `review_motion_complete` or `node tools/animation/intelligence-cli.cjs complete MOVE_OR_RECIPE OUTPUT_DIR`; review both actual native render paths and both palettes, compare the original move and inspect flagged ticks/full playback before integration. Existing `inspect_motion`, `review_motion` and `volume_review` remain compatible. All 470 tests passed. 39 attacks audited, 0 errors / 19 existing warnings / 45 advisory hints (including palette duplicates). Keep the original renderer default. No gameplay, collision, recipe, art or network changes; wire edition stays 1.14.6. No publishing. Do not automatically modify a move to silence a geometric heuristic. Next: actual artistic choreography review, not infrastructure for its own sake.

# Current release — v1.14.6 Volumetric Rig (experimental)

Open docs/index.html or PLAY_FIGHTTAB.bat. Original renderer is still default; enable Experimental spatial limb volumes in Settings to test. Open `tools/animation/START_VOLUME_WORKSHOP.bat` for native A/B inspection and editable recipes. Read VOLUMETRIC_RIG_QA.md.

## v1.14.4 — Spatial Strikes
Pre-contact ground roundhouse turn; depth-driven punch chambers and aerial spins. Motion API now accepts independent spatial segment directions. See SPATIAL_STRIKES_QA.md.

# Current release: v1.14.2 — Expressive Acting

Stronger individually authored attack poses using the existing Motion API. See EXPRESSIVE_ACTING_QA.md.

## Current release — v1.14.1 Expressive Motion
See [EXPRESSIVE_MOTION_QA.md](EXPRESSIVE_MOTION_QA.md) for the new attack timing profiles, editable Motion Workshop controls, collision bake and verification.

# Latest update — 1.14.0 Attack Flow

Continuous attack animation, full turning kick, and per-frame collision rebake. See `ATTACK_FLOW_QA.md`.

# FightTab v1.13.8 — Combat Hitbox Reforging
See COMBAT_HITBOX_REFORGE_QA.md for the current collision changes and limitations. Start with PLAY_FIGHTTAB.bat; Tab → Show hitboxes in Practice.

## v1.13.3 — Head Articulation

Independent neck/head pitch, local motion and inertial response, with preserved athletic run and native artwork. See `HEAD_ARTICULATION_QA.md`.

# v1.13.1 — Directional Asset Cleanup

Four directional skirt plates, separated head and bow artwork, and repaired jacket cloth overlay. Original motion and gameplay retained. See `DIRECTIONAL_ASSET_CLEANUP_QA.md`.

## v1.9.21 — Personal Setup
- Selective personal-time acceleration on Canary's own live full or mini stop in her current room. Trombone toss authored clock 1.75x (14→8 startup ticks, 30→18 total); net deployment 2x (6→3 startup, 18→9 total). Integer action frames and crossed milestones retain a single release event and the pre-release smear. The host still advances physics, input buffers, invulnerability, stop/match clocks, prop arming, LED fuses and net lifetime once per real 60 Hz tick.
- Directional grab reaches a prop in 2 rather than 4 ticks, a teammate in 3 rather than 4; enemy combat grabs and objective grabs retain their old timing and priority. F pickup and teammate carry attachment are already immediate. Initial prop lift into the hands moves at 2x, with ordinary carried turns unchanged. Prop and teammate throw release remains immediate, with 1.75x / 1.5x authored recovery (grounded 13→8 / 13→9 ticks). The ordinary launch impulses, collision and no-melee-hitbox rules are preserved.
- Doors commit in 2 rather than 14 ticks. Initial and commit-stage barricade checks, door lock, end-of-traversal invulnerability and actual room-exit stop termination remain. An accelerated action that loses personal time resumes its ordinary clock after the existing reveal/freeze, rather than banking the bonus. Direct attack, watch, movement, counter, LED, damage, knockback, flag, scoring, HUD and networking behavior were otherwise left intact. Existing LED 14→5 startup / 41→15 total during personal stop preserved. No experimental whiff recovery changes.
- Slide scope decision: the existing mobile instrument stroke already executes in one physics tick, so a separate 1.5x speed multiplier is not meaningful. Earlier toss release/recovery lets the owner reach the second-press opportunity sooner; the stroke remains immediate for a live body or queued for a frozen body. No artificial delay or velocity/recoil multiplier was introduced. All item locators retained. The network edition/cache keys are bumped; all clients must update.
- Verification: 396/396 Node regressions (383 original, 13 new). Previous simulation fingerprint unchanged. Actual Chromium keyboard comparison verified normal and personal trombone and net casts, directional prop pickup/throw recovery, and fast door/room exit. Representative screenshots reviewed. Existing LED browser test (one normal volley 16 HP/4 hits; three prepared volleys 43 HP/13 hits), mirrored slide-contact browser checks, and item-marker browser checks pass; the marker test initially timed out on a flag-catch window while running concurrently, then passed on sequential rerun. No live Internet multiplayer, hardware controller, Mac or Windows BAT execution or full human-match balance testing. No deployment.

## v1.9.20 — Item Locators
- Reusable `FT.ItemMarkers` HUD module: `collect(world, me)` selects targets, `layout(targets, view, scale, W, H, opt)` projects world positions to viewport coordinates and separates overlapping badges, `draw(...)` draws the circular upright item icon and independent directional pointer. Add new target providers and icon painters for future abilities. No simulation changes.
- A deployed trombone is tracked only in its owner's local viewport using the fighter's persistent `tromb` ID, not the prop's last attacker. Existing guest snapshots supply that ID. Marker disappears when retrieved, destroyed, or the viewer is KO/respawning. This is HUD visibility, not additional network-level secrecy.
- Both CTF flags receive team-colored icons only in carried/thrown/dropped states; no locator while at the flag stand. Carried positions follow the carrier offsets. Returning or capturing a flag removes the locator immediately. Onscreen badges sit above their items; offscreen badges point toward their actual positions at the viewport's safe inset. Existing map and score rules unchanged. Locators follow existing frozen-view latching.
- Verification: 383/383 Node regressions (six new); actual Chromium keyboard toss/retrieve, real roof flag pickup/throw/catch/capture, both split-screen owner views, controlled offscreen left/right reposition. Actual screenshots inspected. Live Internet multiplayer, Windows uploader and macOS execution untested; no publishing.

## v1.9.19 — Slide Contact
- The trombone slide now sweeps the actual rotated and mirrored U-tip across its 36-unit extension. A small 6.5-unit rounded contact radius includes the visible tip and gameplay tolerance. Only confirmed tip contact generates recoil; unrelated body obstruction denies the stroke rather than adding thrust. The bell anchor stays fixed when freely extending/retracting; real contacts retreat along the slide axis, with a swept clearance check preventing the bell from passing through a second obstacle. A maximum 3-unit extra clearance correction is allowed only after confirmed contact.
- Instrument rotation and horizontal contact use a two-piece oriented approximation instead of the full inflated rectangle; crowded props ignore empty corners. Ordinary vertical/floor support and attack hitboxes still use conservative arcade bounds, not a full rigid-body solver. No changes to toss speed, original spin direction, bounce force range, LED damage, other abilities or animations. All online players need matching versions.
- Verification: 377/377 Node regressions, including four new tests for mirrored diagonal book contact/near-miss, stationary visual bell and unchanged incoming velocity in free air, and a blocked retreat. Original deterministic simulation fingerprint unchanged. Chromium controlled practice actual keyboard O throws/settled floor bounces in both directions; O slide against a book in each direction (true contact delta velocity approximately ±6.084 horizontal, -6.084 vertical; near-miss delta zero). Representative screenshot inspected. These are controlled scenarios, not an exhaustive human playtest. Live multiplayer, macOS hardware and Windows uploader execution untested. No deployment or videos.

## v1.9.18 — LED Chain
- Replaced v1.9.16's shared 12-HP cap with per-defender diminishing damage: nominal first blast 6 (ordinary combo scaling applies), second 4, subsequent 3 while recent damage remains within 36 ticks. No blast is discarded solely for overlapping another. Only the first damaging blast after a quiet interval applies a reaction; follow-ups do not reset hitstun, hitstop or knockback. Guard, dodge/invulnerability, cover, one-hit time-stop rule and friendly-fire rules remain. Chain propagation delay 3 → 6 live ticks; direct attack priming remains 3 ticks. Existing cast timings, six-bulb fans, subtle recoil and trombone mirror behavior remain.
- Practice HUD now displays a separate LED chain hit count and total actual damage, including damage-only follow-ups, independent of the melee combo counter and practice dummy regeneration. Resets with practice reset/room/restore. Host-authoritative damage; network edition bumped; all players must update.
- Verification: 373/373 Node tests; actual Chromium keyboard casts at identical starting range (120 units) and seed 11: one normal cast = 4 damaging blasts / 16 HP; three stopped-time casts = 18 suspended bulbs, 13 damaging blasts / 43 HP after thaw. Practice HUD agrees. Guarded throw does zero damage, priming and freeze/resume tested. This is a controlled practice setup, not proof every setup deals more damage. Live multiplayer and Windows uploader execution untested. No publication.

## v1.9.17 — Mirrored Trombone
- Preserve the existing leftward toss. Rightward toss now mirrors the instrument's local slide axis and art, with identical spin speed and mirrored angular velocity. Existing snapshot flip field is reused; no new wire fields. Extension and recoil use the same axis as the drawn slide, including after rotation. No changes to LED traps, attack values, toss speed or collision clearance. A bounce still requires contact with the extending end; free-air extension supplies no extra thrust. All clients must update.
- Verification: 371/371 Node tests; new tests cover 40 matched post-release timings, settled floor bounces, retraction/retrieval, mirrored furniture contact and free air. Actual Chromium practice keyboard O toss and O slide after settling pass in both directions; rendered bounce inspected. Existing simulation fingerprint unchanged. Live multiplayer and Windows uploader execution not tested; not published.

## v1.9.16 — LED Traps
- Side special is now a setup tool: 14 startup + 27 recovery ticks in normal time, 5 startup + 10 recovery when cast during the user's active personal stop. Cast timing is latched, synchronized to authored animation/smear/trail and replicated in snapshots. During the latter fast recovery the fighter may reposition; no cooldown, ammo or additional resource. Six stratified randomized bulbs retain grounded upward / wide aerial downward fans. Air recoil remains small and no air resources are restored; a fast fall can be slowed without reversing it.
- Contact or expiration bursts once with a 42-unit radius. First damaging blast is nominally 6 HP (ordinary combo scaling applies); nearby blasts do 4 or remaining budget, maximum 12 HP per target across all bulbs in any 36-tick window. Only the first damaging blast in that window applies hitstun; repeated guard contacts do not refresh existing blockstun. Owners and teammates (unless friendly fire enabled) are protected, and invulnerability, guards, physical cover and escape distance matter. A 3-live-tick chain fuse can be triggered by nearby blasts or attacks. The fuse pauses during frozen time and the reveal. Each bulb retains its owner. Prepared LEDs stay armed; other props retain the old token rule. The existing one-hit rule still ends personal stop on contact with a frozen fighter. A cast too close to an enemy may end the stop early.
- Visible outlined frozen/primed bulbs, larger blast cores, rings and shards; restrained synthesized impact layer, no imported samples. Host-authoritative snapshot includes fast timing, fuse and radius. The normal combat/locomotion, cloth, climb, attack trails, trombone and CTF systems are preserved. All players must use the matching network edition.
- Validation: 368/368 Node tests passed, including 11 new tests (timing, frozen volleys, blast radius and cover, caps/stagger, chain and frozen fuse, attack priming, guard/invulnerability, own stop contact, smear timing, guest snapshot). Existing LED tests now read authored startup and the intentional new damage cap; deterministic simulation fingerprint updated to f34ecd9a-f34ecd9a-f34ecd9a. Actual Chromium keyboard practice: normal release at tick 14; three real casts at tick 5 with 18 frozen bulbs, manual resume, damaging burst + chain and visible ring, guard without damage; both aerial directions and original grounded fan checked. Browser fixtures position players; no full human match or live internet multiplayer, macOS/Windows execution, subjective sound or balance verification. Screenshots inspected; no comparison videos or publication.

# FightTab v1.9.1 — Anime Motion

Three-animation benchmark: exaggerated idle, sprint and neutral heavy. Actual live renderer integration; no combat or movement balance changes. See `tools/animation/anime-motion-review/README.md`.

# FightTab v1.9.0 — Canary Character

Original Diego-inspired acting pass integrated into the actual game, based on the Canary Recovery Preview. All 39 moves revised, along with movement, abilities, defense and interaction posing. No gameplay balance or physics changes. See `tools/animation/canary-review/ANIMATION_COVERAGE.md` for GIFs and verification. The original Work Mode tree remains unavailable; this is our independent implementation. The previous release notes follow below.

# v1.8.4 — Animation Studio (development-tool release)

- New project-local `tools/animation/` workspace with an offline browser pose/timeline editor and dependency-free Node CLI. Uses live Canary pose library, real fixed-length rig and pixel renderer, and current attack frame data. Supports base poses, held/interpolated keys, existing attack extraction, active hitbox preview, onion skin, both uniforms, JSON validation, rendering, and full 60-Hz pose export. Optional Python/Pillow makes GIFs/contact sheets.
- Root `AGENTS.md` and `CLAUDE.md` direct future coding agents to the studio; uploader managed paths include these files. Three draft animation examples plus an original 5H extraction, actual rendered GIFs, contact sheets and a Chromium editor screenshot are included. Start with `tools/animation/OPEN_STUDIO.bat` or `editor.html`.
- The playable `docs/` directory is identical to v1.8.3, including its runtime version and network edition. No examples are installed into the game. No gameplay, artwork, audio, mechanics, or netcode changes.
- Validation: 281/281 Node tests (four new studio cases); every authored attack cel round-trips exactly, all example ticks render in both uniforms, deterministic interpolation and invalid-input tests pass. Actual Chromium editor UI tested from in-memory HTML because file navigation is blocked in the sandbox: select, scrub, overlay, edit, play, audit, extract, export. Rendered contact sheets inspected. No claim of new live gameplay or multiplayer testing. Windows launcher/uploader execution unverified. No publication.
- Preview uses static rig origin and authored hair fallback, not actual dynamic movement, world collision, hair simulation, camera, or game effects. Integration is explicitly reviewed/manual; no automatic runtime patch or autonomous AI service.

# v1.8.1 — Visible Impact

- Independent source comparison of the actual v1.8.0 package against v1.6.2 and v1.7.0 found the combat-feel implementation was retained but its rendering was too subtle: tiny, immediately fading contact sparks and low-amplitude camera shake often lost to pixel snapping. Light, medium, heavy and launcher/meteor effects now have distinguishable outlined directional silhouettes and duration; heavy impacts have stronger local shake. Reduced-effects mode retains visible contact cues; screen-shake/flash preferences still apply. Hitstop, damage, authored move frames, knockback, cancel windows, geometry and existing artwork are unchanged from v1.8.0. Impact lifetime follows elapsed render time and the first contact frame is not aged away before drawing.
- Flag passes previously emitted an event with no matching audio or FX handler. They now emit actual launch velocity, a short directional release trace and the existing throw cue (with synthesized fallback). Flag cloth uses elapsed presentation time and freezes during pause, time stop and resume. Capture and flag physics rules are unchanged.
- Verification: all 267 prior regressions plus 4 new tests (271/271). Actual in-memory Chromium keyboard suites passed light/medium/heavy/low attacks, manual confirm and whiff rejection, all seven auto routes, running forward light, trashcan spin, F/I ally grab and throw, roof flag pickup/pass/catch/gym capture/reset, elevator switch, frozen LED jump, cart passage and hinged closure, both wood floors without spawned panels, weight-based prop launches, pin escape and single capped impact, edge support and single active art style. Actual screenshots of impact inspected against v1.7.0; screenshot comparison captures independently timed keyboard strikes, not frame-perfect identical replays. Audio fallback measured nonzero output for flag pass and existing contacts with all 61 samples missing; no subjective listening or newly imported samples. Live internet multiplayer, human match feel, controller hardware, and Windows uploader execution not verified. No publication. All clients must update together.

# v1.8.0 — School Rivalry

- Each match selects one of three mirrored flag starting positions (rear gym, back roof, upper library/arts wing) from its seed. The original gym HOME capture zones remain fixed. Capture requires a living enemy-flag carrier at their own HOME zone; loose flags cannot score. Captured or returned flags reset to their selected origin. Existing rule allowing capture while your own flag is missing remains.
- B, I or attack throws the flag; directional throws are stronger and inherit run momentum. F/I can catch it; the thrower cannot instantly regrab it. Friendly recovery returns the flag. The flag is not a damage projectile. The flag cloth uses Canary's cosmetic anchored Verlet-chain solver, reacting to movement and freezing with stopped time. The pole stays upright and retains its existing collision/hold dimensions.
- HUD identifies flag origin and flight state; the map shows both gym capture zones and actual flag positions. Bots route to the actual spawn, escort, intercept, recover and can choose an ordinary directional pass when pressured with a clear lane. Snapshot payload includes flag velocity/facing. Edition bumped; update all clients together.
- Validation: 267/267 Node regressions; three full 3v3 seeded bot matches (roof 2–3, upper 3–1, gym 3–2). Chromium fixture used actual I, B and second-player Enter inputs for roof pickup, directional throw, catch, and gym capture; fixture repositioned fighters to exercise interactions, not a full human match. Rendered roof/carry/throw screenshots inspected. No live online, physical controller or Windows uploader test. Nothing published.

# v1.7.0 — Combat Feel

- Distinct contact pauses: light 5 ticks, medium 7, heavy 10; assisted light launcher 7, throws 10, stun-producing LED contact 2. Authored moves, damage, knockback, world physics and map art unchanged. Longer simultaneous contact pauses are not truncated.
- Hit and guard effects originate at the hitbox/hurtbox intersection; props use the actual strike contact. Low recoil state now reaches the existing art, hit reaction facing follows the incoming contact and the direction is included in snapshots. Launch effects follow knockback direction. Ordinary prop impacts get short material-colored contact cuts.
- Valid manual branches can be buffered during long startup; a whiff cannot cancel. Rejected directional cancels no longer turn the current move. Existing seven assist routes unchanged.
- Existing 61 processed sound assets kept byte-for-byte; no new samples from the supplied archive (655 audio files, 666 entries; 59 existing source paths match). No auditory audition capability here. Sound code changes: subtle synthesized low-frequency weight on heavy melee/launch contacts, material-aware strike mix and per-prop direct-impact audio deduplication. Existing synthesized fallback and default no-commercial-sample publishing protection retained. Subjective mix needs human listening.
- Original 259/259 regressions passed; final 263/263, unchanged scripted fingerprint 8b9ab445-11193931-11193931. Chromium actual keyboard: light/medium/heavy and low-hit reactions, early manual branch and whiff rejection, all seven auto routes, running forward light, trashcan spin, F pickup/I throw and I grab. The prior I-grab browser fixture failed on both base and modified builds because the preceding I release was not sampled; fixture now waits for release, then passes. Four rendered combat screenshots inspected. Browser audio: all 61 assets decode; expected event routing, fallback with all files unavailable produces nonzero audio. No actual listening, full human match, live LAN/WAN, physical controller or Windows uploader verification. No publication.
- Next: user playtest; only address actual gameplay issues, then move to Living Campus or objective improvements as desired.

# v1.6.2 — Arcade Spin

- Restore spinning loose props on upward launches: rotation can retain the old bottom contact until the object lifts, provided the resulting footprint fits. Heavy furniture, walls, and trombone keep the stricter collision checks.
- I still grabs teammates directionally. F also picks up a nearby teammate if no eligible item/banner is available; F never grabs enemies. CPU riders wait 90 frames before automatically hopping off, instead of immediately escaping. Human riders can jump off immediately. Ally pickup clears stale support and releases carried items to prevent orphaned carries.
- 259/259 regression tests passed (five added cases); simulation fingerprint unchanged. Chromium actual J, F and I input confirmed trash-can rotation, ally carry and throw, and original I grab, with no page errors. Visual screenshots inspected. No broader physics redesign or full new bot-match/LAN/WAN/controller/Windows tests in this targeted patch. No publication. Next priority: fun gameplay additions rather than another physics overhaul.

# v1.6.1 — Physics Reforged II

- Loose cargo requires its centre over a stable support plus a minimum contact width. Off-centre landings slide off; sleeping props wake immediately when their breakable floor disappears. Bottom-up stack motion and frozen airborne support remain intact.
- Residual crowded-prop overlaps resolve in two bounded positional passes, favouring the lighter movable object. Corrections are swept, never add damage or velocity, do not move frozen objects, and do not shift a loaded base after its cargo advances. Genuine blocked arrangements remain blocked rather than clipping through geometry.
- Angular motion is swept through intermediate orientations, stopping at the last safe angle. Tipping force and material coefficients remain as in 1.6.0; a sideways desk no longer offers the upright desk's slide-under gap. Rider transport uses a swept collision check.
- Heavy impacts retain the existing damage curve and 32-damage cap. No passive crushing damage or extra stun state. Accidental overlap with heavy furniture allows outward movement; a bounded escape correction prefers the held direction, then the other clear side or available headroom, without crossing unrelated obstacles or moving frozen/held/netted fighters. Incidental chain rearming, gravity and fighter bumps preserve recent per-prop hit history. Explicit attacks still reset contact history as before.
- Network edition/cache revision 1.6.1; no Firebase configuration, artwork, move damage/timing or map geometry changes. All clients need the same version. No publication.
- Baseline 243/243 tests; final 254/254 (11 new regression cases). Fingerprint 8b9ab445-11193931-11193931, intentionally changed by physics corrections. Tests cover edge support, loaded bases, crowd correction, frozen immobility, pin release and geometry safety, repeated-impact history, swept rider transport, intermediate angular obstruction and broken-floor support.
- Chromium: six actual game-script browser test suites passed on final code, including keyboard-driven pin escape, live off-centre cargo and falling locker (one 32-damage hit), centered/high aerial heavy tipping comparison, moving cart stack, all seven combo routes, running forward light, mass-dependent knockback, hinged door passage and reclosure, lift switch, frozen LED jump, both destructible wooden floors with no spawned panels. Screenshots inspected for pin escape, edge support and falling impact. Fixtures placed for focused scenarios; no human match. The concurrent tipping fixture initially struck too low and tipped the cabinet the other way, so the starting height was adjusted to test a genuine center strike and all six browser suites were rerun serially.
- Final seeded normal bot matches: 3v3 2–3 in 292 simulated seconds, 10 KOs; 4v4 3–2 in 341 seconds, 17 KOs. Both reached capture limit. Not broad balance proof.
- Limitations: still conservative AABB movement rather than a full rigid-body manifold; constrained piles may remain blocked when every legal exit is sealed. No extra damage/stun is inflicted by that condition; existing movement and attacks remain available. No guarantee of resolving every possible fully enclosed geometry arrangement. Live WAN/LAN, physical controller, Windows uploader and subjective human play-feel not verified. Next pass: stress crowded and frozen stacks, barricade escape paths, and performance under many moving props before Living Campus.

# v1.6.0 — Physics Reforged (first stabilization pass)

- Existing linear attack knockback, combo routes and fighter movement values retained. Solid furniture gets angular impulse from the height and location of the actual hitbox overlap; side prop collisions transfer contact-height torque. Tall cabinets can tip over after an off-center strike; centered hits slide them, wide low furniture is more resistant. Grounded overturning uses a bounded stability threshold and controlled face settling, not a full torque/rigid-body solver.
- Continuous conservative rotated bounds replace instantaneous quarter-turn dimension swaps for rectangular loose props. Airborne rotation preserves center; grounded rotation preserves bottom contact. Geometry checks refuse rotations into walls, props and platforms. Rotated rectangle combat contact additionally rejects empty AABB corners; prop attacks respect intervening solid geometry. Tipping edges can deal one existing armed impact, not repeated passive crushing damage.
- Round balls roll in relation to horizontal travel, keeping fixed collision dimensions; carts and robots lose their low rolling resistance on their sides. Existing material restitution and friction, spill traction, mass-based impulses and damage cap retained.
- Supported stacks advance bottom-up, moving with the support independent of spawn order. Swept cargo displacement prevents crossing thin obstacles; blocked cargo detaches, and broken or unstable supports release it. Frozen supports retain their actual shape and ignore stored spin for stack support. Held objects keep base grip dimensions; release restores their rotated bounds. Snapshots reconstruct matching geometry from a more precise angle. Fighter riding, frozen projectile platforms, hinged doors and destructible floors remain as before.
- Edition/cache version 1.6.0; all online players must use matching builds. Firebase configuration unchanged. No deployment.
- Baseline: 233/233 tests on extracted v1.5.11. Final: 243/243 tests, including ten added cases (contact-height torque, continuous bounds, corner rejection, blocked rotation, stack transport, support destruction, freeze/thaw, wheel friction, rolling, collision torque, guest dimensions, swept cargo, frozen airborne support). Some cases cover several behaviors. The intentional new fingerprint is e2c4c2f4-e2c4c2f4-c6809f47.
- Chromium: actual keyboard-driven low/high aerial heavy against vending machine, actual rendered tipping and fallen frames inspected; live cart transported book. Existing keyboard checks passed for all seven combo routes, running forward light, previous mass-based Up+Light/Up+Heavy behavior, hinged door passage and reclosure, lift call, frozen LED jump and both wooden floor breaks (no props spawned). New physics browser test rerun after final stack fixes. In-memory browser HTML uses real game scripts; not a live multiplayer session.
- Seed 1 full simulated 3v3 match finished 3–2 in 302 simulated seconds (10 KOs); 4v4 finished 3–1 in 214 seconds (12 KOs). These runs preceded the final swept-stack/frozen-support safeguard; final automated suite and focused browser checks passed afterward. No subjective human balance claim.
- Remaining limitations: conservative axis-aligned movement/obstacle collision, approximate overturning and no full rigid-body contact manifold or continuous pinning/crushing system. No verified live internet or LAN session, controller hardware, Windows uploader execution, or human match in this release. Future pass should focus on crowded collision, edge support, and careful crush/pin behavior before expanding environmental systems.

# v1.5.11 — Prop Knockback and Wooden Breakables

- The assisted Up + Light pursuit launcher retains its original fighter knockback and combo route, but uses ordinary Up + Light's impulse against props. With combo assistance enabled or disabled, the same prop receives the same impulse under equivalent contact conditions.
- Solid collision no longer forces every prop to slide horizontally. Deliberate rising strikes lift desks, carts and book carts according to mass; light rising hits leave heavy vending machines and lockers grounded while Up + Heavy can lift them. Side strikes preserve existing airborne vertical motion on solid props. Frozen props accumulate impulses without moving until time resumes.
- Both destructible wooden upper-floor sections remain breakable and open a real passage. They now spawn only the existing visual shatter particles and sound, never a loose panel or physical debris. Removed the obsolete live wallpanel kind, grip profile and artwork. Doors remain hinged; glass and other destructibles retain their previous behavior. Geometry and objective routes unchanged.
- Final Node suite: 233/233 passed. Chromium keyboard prop tests confirmed equal assisted/unassisted chair impulse, desk/cart lift, mass resistance for lockers/vending machines, and stronger upward hits. Both wooden sections were separately broken using two down-heavy keyboard strikes in Chromium: zero spawned props, one shatter per floor, fighter fell through the opening, no page errors. Captured screenshots. Previous same-update checks of all seven combo routes, frozen LED jump and door passage passed before the floor-only cleanup; live WAN multiplayer, physical controller and Windows uploader execution not verified. No publication.

# v1.5.10 — Single Art Style

- The current Canary Reforged character and Campus Reforged pixel-art pipeline is the only live renderer, including menus, portraits, carried objects and both school uniforms. Removed the style selector, the alternate character renderers, and the vector campus frame path. Legacy experiments are retained only in `tests/legacy-art/` to reproduce historical QA; they are not served or selectable. The existing shared loose-prop artwork is unchanged.
- Old saved art preferences are discarded on load; unrelated settings remain intact. The edition and script cache versions are updated. No changes to combat, movement, map geometry, assets or authoritative simulation.
- 228/228 Node tests passed, including the unchanged deterministic simulation fingerprint. Chromium exercised all seven keyboard combo routes, running forward light, and F pickup (one carried prop draw). The settings migration check used a mock storage API with actual Chromium UI and rendering; six deterministic campus canvas frames matched v1.5.9 pixel for pixel. The old style flags cannot select an alternative render path. Chromium also verified the lift switch, frozen LED jump, cart passage and door reclosure. No live online multiplayer, physical controller or Windows publishing test; nothing deployed.

# v1.5.9 — Second Pass

- Audited input-to-simulation-to-rendering and the host/guest transport independently of the existing tests. Preserved all move timings, damage, movement physics, character assets, hinged doors and campus geometry from 1.5.8.
- Each online round has an explicit identity. Rematches reset input sequences, histories, effects and acknowledgements; delayed state/input/results from the previous round are rejected. Recent confirmed effects repeat in a bounded 24-tick/40-event history and guests deduplicate by event ID. This mitigates short packet loss, not arbitrary outages.
- Map-click pings are queued into the next simulation tick so feedback is not cleared before consumption; team pings now reach relay guests and are filtered locally. Direct packets filter opponent pings on the host. Shared relay packets still carry shared state, including both teams' pings; this is not a new secure per-team relay.
- Guests correct room changes immediately, drop stale props omitted from complete visibility snapshots, and receive outdoor prop/net visibility across camera joins. Local movement prediction respects nopredict during reconciliation and clears stale ground references.
- Legacy vector environments no longer render held props twice or draw a carried ally twice when using the layered Reforged rig. Existing pixel renderer retained.
- 228/228 automated tests pass, including four new protocol regressions. Actual Chromium keyboard checks passed for all seven combo routes, running 6L, all six character styles, glass destruction, trombone retrieval, cart passage and door reclosure, frozen LED jump, elevator switch hit, and split-screen time-resume. The vector renderer was instrumented in Chromium after actual F pickup: exactly one held-prop draw per frame; screenshot inspected. The time-resume check initially failed under concurrent browser load (real-time screenshot sampling exceeded the reveal window), then passed on rerun. Localhost browser navigation was blocked by policy (ERR_BLOCKED_BY_ADMINISTRATOR); the two-client LAN test did not run. No live Firebase, human match, physical gamepad or Windows uploader execution. No deployment. All clients should use this edition.

# v1.5.8 — Feature Visibility

- Running forward light (A/D + J) always performs the directional Shin Kick (6L), even at full speed. Only explicit Up + Light (W + J) starts the five-hit pursuit when assistance is enabled. All six neutral auto-combo routes and manual cancels remain available.
- Reviewed input buffering, hit-confirm windows, state transitions, animation dispatch, throw contact, snapshot transport, rendering and HUD. Early deliberate repeat presses now survive auto-chain startup until the hit-confirm window; holding a button, whiffs and blocked contacts still cannot advance an auto chain. Reset reverse-beat state when starting a fresh chain. Throw release animations no longer create unintended melee hitboxes.
- Legacy character styles use authored combo and traversal poses instead of generic jab/idle fallbacks; throw direction and mass are captured at release. A compact, contextual combo counter shows confirmed route progress and current move, and controls help explains the actual routes. Online snapshots now transmit throw, dodge, uniform, ledge, counter and hit-reaction state and combo damage; intermediate received effect events and relay-window events are retained instead of discarded. Edition/cache revision bumped; existing Firebase configuration unchanged.
- 224/224 Node tests passed, including new early-repeat, phantom-hitbox and snapshot tests. The deterministic simulation fingerprint was intentionally updated because combat input and throw behavior changed, not because of presentation alone. Actual Chromium keyboard tests confirmed all seven complete routes, running forward light, and rendering across six style paths; screenshots inspected (seven views). Local script contents were inlined because localhost HTTP navigation is blocked by this sandbox. Additional Chromium checks confirmed hinged-door cart passage and reclosure, lift call, frozen LED jumping, glass destruction, F retrieval, and split-screen time resume. No full human match, live Firebase/WAN session, hardware controller or Windows uploader execution; no publication. This is a targeted visibility and behavior audit, not a claim that every rare game state has been human-playtested.

# v1.5.7 — Fixed Doors

- Doors are permanent hinged architecture, not physics props. Sufficiently strong prop collisions still swing the door open and pass through with the existing 86% impact velocity retention. Fighter slam-through and repeated melee strikes still open doors. No loose door panels, detached-door carry profiles, or broken-door visual state remain.
- Six wooden infill sections above interior ground-floor doors have been replaced with the original continuous brick walls. Glass, skylights and destructible wooden floor panels remain unchanged.
- Open doors stay open while the passage is occupied, and reclose after it clears; exhausted door impact HP resets on closing. The timer respects stopped time. Existing riding, stopped-time platforms, ally throws, and elevator interactions are retained.
- Updated multiplayer build edition and cache-busting version. Existing Firebase settings unchanged. Use matching 1.5.7 clients.
- 221/221 Node tests passed. Real Chromium practice checks passed for a moving cart clearing a door, door reclosure, no detached door or wooden header, a melee lift call, jumping off a frozen LED, and both elevators' keyboard round trips. Captured and inspected `screenshots/fixed-doors-1.5.7.png`. Live online multiplayer, Windows uploader execution and subjective human playtesting not performed. No deployment.

# v1.5.6 — Environmental Interaction

- Stable moving props support riders, preserve relative motion and pass takeoff velocity to a jumping fighter. Armed props no longer automatically eject riders; spinning, destroyed or carried props lose footing. Normal small loose projectiles remain unsuitable platforms. During a personal time stop, frozen loose props (including LEDs and debris) become one-way footholds; moving or thawed projectiles do not. Airborne frozen footholds do not refill the net or air resources. Existing stop/reveal timings unchanged.
- Heavy props (including carts, book carts, robots, vending machines and lockers) break through closed doors when mass times impact speed reaches the new threshold of 95 and mass is at least 10; slower qualifying impacts still swing the door. Broken doors produce a single real carryable door panel. Six localized nonstructural wooden infill panels above interior lower doorways can be broken and picked up; wooden floor breakage also releases a carryable panel. Structural brick/concrete walls remain intact. F or I retrieves props; I/J/K/L throws held props or carried teammates. Ally throws retain steering and do not inflict friendly damage by themselves.
- Drink spills now span 320 world units, versus 92 previously; paint spans 276. Friction uses the same enlarged bounds as the rendered puddle.
- Both freight elevator decks are now solid (10 units thick); no drop-through from above or pass-through from below. F/G call or ride; melee and moving-object impact on a wall switch calls the lift if absent or dispatches it to the other floor if docked. The lift pauses for obstructions rather than clipping/crushing bodies. Both served rooms' time stops pause the lift.
- 220/220 Node tests passed, including 10 new environment interaction tests. Existing geometry and carry coverage expectations updated only for intentional partition and prop additions. Chromium keyboard-based practice checks verified a jab calls the lift, jumping off a frozen LED, detached door pickup/throw, and both elevators' complete F/G round trips. Fixtures were positioned for these focused tests; no extended human playtest, live online multiplayer, or Windows uploader execution. New props use existing authoritative snapshots, and the build edition is updated. No deployment. Momentum configuration and base combat damage/timings preserved; new structural thresholds, puddle sizes and ally launch speed are initial tuning choices.

---

# v1.5.5 — Stabilization

- Audited input focus, controller pause, practice reset, delayed results, stale online edition and snapshot state. Fixed stuck inputs, practice object/flag release, lift restoration, and frozen snapshot interpolation. Removed obsolete grapple markers, wire rendering/audio paths, cooldown state and unused branches; retained reserved snapshot slots and legacy selectable styles.
- Replaced the Band Room's oversized square acoustic panels with narrow fabric baffles, simplified gym support grids, and corrected clipped courtyard canopy artwork. No generated images.
- Trombone stays where it lands. Only the original instrument owner can retrieve it with F or I; collision ownership does not change instrument ownership. Other fighters can still strike it. No proximity or timed recall. Practice reset restores the instrument; removed remote ghost instruments when absent from the full instrument snapshot.
- Physical windows, skylights and wooden floor panels take direct melee damage without the thrown-object mass/speed threshold. Closed doors take one durability point per light/medium and two per heavy hit. Real hitbox overlap and obstruction checks are required; each target takes damage once per attack instance. Cracks, material-appropriate sounds and debris, collision removal, and snapshot health synchronization. Background decorative windows and structural walls remain intact. Existing thrown-object impacts are preserved.
- Baseline 205 tests passed. Final 210/210 tests passed; added owner-only F/I retrieval, no auto recall, both mirrored windows, skylights, floors, and door destruction checks. Chromium keyboard test verified two down-heavy attacks break a skylight and F manually retrieves the trombone. Final 39-view campus tour passed with aligned outdoor seams and no page errors. Earlier same-update Chromium elevator round trips and live animation dispatch passed. Source-level logic reviewed; no full live online multiplayer or Windows uploader execution. JavaScript syntax checked; exploratory TypeScript check of untyped legacy JS reports existing typing issues and is not a clean type check.
- No changes to weighted momentum configuration, approved E2 artwork, map routes, time-stop duration, or fighter-vs-fighter damage/frame data. All online clients must update. Nothing deployed.

---

# FightTab 1.5.2 — Campus Refinement

The default movement now has lower top speed, more gradual acceleration and braking, and stronger dash momentum retention. The dedicated movement laboratory has been removed from the release; ordinary Practice remains available.

Extract the ZIP and run **PLAY_FIGHTTAB.bat**. Choose **Practice** to train with a dummy. For the aerial route, press **W + J** near the dummy, release W, then tap **J** four more times.

See [movement controls, final configuration, architecture and changelog](MOVEMENT_REFORGED.md) and [release validation](TEST_RESULTS.md).


A supernatural school-rivalry fighting game for the browser. Two fictional American high schools —
**Northfield Academy (Owls)** and **Suncrest High (Wildcats)** — share Maple Street in Maple Junction,
around 2019. Steal the other school's banner and bring it home. One fighter, **Canary**, with a
simple power (time stop) and a lot of ways to use it.

*Simple powers. Complex interactions. Extraordinary situations in ordinary places.*

Everything here — art, animation, sound, music — is authored directly in code (hand-placed pixel art
and Canvas drawing, WebAudio synthesis). No generated images. Version 1.0.9 adds selected user-supplied sound samples; the original synthesized audio remains available.

## Play

| What you want | How |
| --- | --- |
| Play right now, offline | Open `docs/index.html`, or double-click `PLAY_FIGHTTAB.bat` (uses Node.js if present) |
| Play with friends over the internet | The FightTab website (GitHub Pages) → **Play Online** → Create room → share the invite |
| Play on the same Wi-Fi | `PLAY_LAN.bat` on one computer; everyone opens the address it prints → **LAN Room** |
| Two players on one computer | **Local Versus** (split screen; keyboard + keyboard or gamepads) |
| Learn and lab | **Practice** (dummy behaviours, hitboxes, frame data, prop spawning, room teleport) |

### School Rivalry rules (defaults)
- 3v3 or 4v4 (6–8 seats). Spawn in your own gym. Flags begin at matched rear gym, back roof or upper library/arts wing locations selected by the match seed.
- Grab the enemy banner with F or I; bring it to your gym's **HOME** stand. You can capture even while your own banner is missing.
- First to **3** captures wins; after **8 minutes** the higher score wins; a tie is a draw.
- **100 HP**. At 0 you are KO'd, drop any banner, and respawn in your gym after **5 s** (1.5 s spawn protection that ends when you attack).
- **B** chucks a carried banner directionally (I or an attack also throws it). Teammates can grab it in flight or after landing. Grab a dropped friendly banner to return it; an untouched dropped banner returns to its original spawn after **24 s**. A thrown flag alone never scores.
- Friendly fire is off for attacks and for objects your team threw or knocked (including Canary's LEDs and trombone). Neutral objects (nobody touched them) hurt anyone.
- No roles, plans, routes or tutorials are assigned. The map (M) is factual: rooms, doors, your teammates, banners. It never shows enemies.

## Controls (remappable in Controls)

| Action | Keyboard P1 | Keyboard P2 | Gamepad |
| --- | --- | --- | --- |
| Move / aim | A D W S | Arrows | Left stick |
| Jump (tap = short hop) | Space | Num0 or / | A |
| Dash · air dash · (with guard) dodge/roll · combo break-away | Left Shift | Right Shift | LT |
| Light / Medium / Heavy | J / K / L | Num1-3 or , . ; | X / Y / B |
| Guard (tap just before a hit = parry) | U | Num4 or ' | LB |
| Grab · throw · pick up objects or a teammate | I | Num5 or [ | RB |
| Directional special | O | Num6 or ] | RT |
| Watch (hold to rev, release to bank, press to stop) | E | Num7 or \ | Right stick (hold click or tilt) |
| Pick up nearby object / banner, otherwise use door | F | Num8 or Enter | D-pad ↑ |
| Switch (freight lift) | G | Num9 or - | D-pad ↓ |
| Pass banner · Ping team | B · Q | Num+ · Num- | D-pad ← · → |
| Map · Pause/menu · Practice tools | M · Esc · Tab | | Back · Start |

Online, Esc opens the menu without pausing anyone.

### Canary's kit
- **Normals:** Light, Medium and Heavy, each neutral/forward/up/down, on the ground and in the air (24 moves). Chain L → M → H on hit; up-heavy launches and can be jump-cancelled; air normals can be air-dash-cancelled on hit; air down-heavy is a spiking heel drop.
- **Down special — Counter:** an instant stance (frames 0–29, including direct from guard). A strike during it is cancelled and time stops in the room for 120 frames (2 s), or the stored watch duration if above 2 s (consumes that charge). You get the moment; you choose what to do with it. Throws beat it. 1.5 s cooldown; 16-frame whiff recovery.
- **Side special — LED scatter:** an underhand upward arc of six broken LED bulbs. 2 damage each, at most 3 pieces per target per throw, only the first 2 add hitstun. Short-lived, no traps.
- **Neutral special — Trombone toss:** a short, weighty arc. Press neutral special again to extend or retract the slide in flight or on the ground, until manual retrieval. Extension against a floor or wall pushes the instrument away from that surface; free-air extension adds no propulsion. Frozen instruments queue the stroke until time resumes. Only its original owner can retrieve it with F or I. Walking over it and waiting do not collect it; other players can still knock it around.
- **Up special — Wire lasso:** casts a wire straight up (or 45° with a direction). It latches onto real fixtures (lamps, pipes, ropes, rails, ledges, ladders) and reels her in; misses recoil with a small hop. Once per airtime.
- **Watch rev (hold E with an empty watch):** Bank one second of time stop per second of revving, up to five seconds. Walk at 45% speed; you can jump while revving. Release E or get hit to lock in the charge (minimum 0.5 seconds; shorter attempts fizzle). You cannot add to the bank afterward. Press E alone to spend at least 0.5 seconds of banked time after a three-frame interruptible startup. The first fighter contact (including a block or parry, as before), manual E after the minimum cancel window, room exit, KO or timeout ends time stop. Frozen-object impulse stacking remains unchanged. No passive recharge; a new match or KO respawn starts empty. The existing room anti-chain cooldown prevents overlapping freezes.

### The campus
17 rooms in one continuous side-view world: Northfield gym, Main Hall, Library, stairwell, Classroom 114, Robotics Lab, roof and Owl Courtyard; Maple Street; and Suncrest's mirrored-but-different Sun Court, roof, Band Room, Cafeteria, stairwell, Arts Wing, Commons and gym. Each gym is reachable by the ground floor, the upper floor (through the bleacher balcony) and from the roof through a skylight you have to break. Stairs are real stairs (hold up to climb, down to descend); roofs are reached by ladders through a stairwell hatch or a fire escape. Doors open with F; **hit someone hard into a closed door and they burst through into the next room** (both directions; three slams break it off its hinges). Furniture can be pushed, thrown, broken and used as barricades. Windows, skylights and a worn library floor break under enough force. The freight lift has real switches.

## Windows launchers

| File | Does |
| --- | --- |
| `PLAY_FIGHTTAB.bat` | Starts a local server (Node.js ≥ 18) and opens the game, or opens `docs/index.html` directly |
| `PLAY_LAN.bat` | LAN server for same-Wi-Fi play (Node.js ≥ 20, offers to install Node LTS via winget) |
| `SETUP_ENTER_ONLINE.bat` | One-time Firebase setup for the existing **Enter** project (`enter-f1c88`); only needed if online rooms were never configured |
| `UPLOAD_FIGHTTAB.bat` | Publishes this folder to `Equalsmc2/FightTab` `main` and GitHub Pages `/docs`. **This replaces the live website**; it asks you to type PUBLISH first |

## Online play: how it works
- Hosting: the existing GitHub Pages site serves `docs/` (static files only).
- Rooms: the existing Firestore collection `fighttab_rooms_v2` in the **Enter** project, anonymous sign-in, the same document shapes and security rules as v0.6.0 — **no rules change is required**. Builds are kept apart by an edition string in the roster handshake, so v0.6 players and 1.0 players cannot end up in the same match.
- Play: WebRTC data channels between each guest and the host (inputs up, 20 Hz per-guest snapshots down). The host's browser runs the authoritative simulation (health, hits, doors, banners, time stop, scoring). If a direct connection fails, the guest falls back to the Firestore relay (about 4 updates/s — playable for testing, not for serious fights).
- Invites last ~10 minutes; starting the match locks the roster. If a guest disconnects, their fighter stands idle (never AI-controlled). If the host leaves, the room closes.

See `DEVELOPMENT_PROGRESS.md` for limitations and the deployment checklist.

## Develop and test

```
node --test                          # 28 simulation, relay and Firebase-setup tests
node tests/match-run.cjs 6 3         # seeded all-CPU 3v3 matches (captures, KOs, rooms)
node tools/serve.mjs                 # local server on :4173
node tools/serve.mjs --lan --port 4180
node tests/browser-lan.cjs 7         # 8 real Chromium clients over LAN (needs Playwright)
node tests/browser-lan.cjs 5 120,30,5   # with 120 ms latency, 30 ms jitter, 5 % loss
node tests/browser-perf.cjs          # frame time in Chromium, 4v4
node tests/browser-screens.cjs       # regenerates screenshots/
node --test tests/*.test.*           # full suite (95 tests in 1.2.0)
node tests/browser-tour.cjs screenshots/after          # all 17 areas at gameplay zoom
node tests/browser-interactions.cjs screenshots/reforged  # doors, stairs, roof, window, props, freeze, split, 4v4
node tests/perf-compare.cjs <baselineURL> <newURL> 3  # same-machine A/B frame cost
python3 tests/contact-sheet.py screenshots/after screenshots/after_contact.png 4
```

| File | What it holds |
| --- | --- |
| `docs/js/campus.js` | The whole campus: rooms, walls, doors, stairs, ladders, breakables, lift, props, decor, nav graph |
| `docs/js/moves.js` | Canary's data: movement constants, 24 normals (frames, boxes, damage, knockback), specials, time stop |
| `docs/js/sim.js` | Fixed-step world: physics, props/materials, doors/slams, time domains, banners, match rules |
| `docs/js/fighter.js` | Fighter state machine, cancels, guard/parry, grabs, hit resolution, specials, time stop |
| `docs/js/bot.js` | Independent CPU players (navigation, objectives, fighting) |
| `docs/js/char-reforged.js` · `canary-anim.js` · `pixcampus.js` · `render.js` · `hud.js` | Single pixel-art character and campus renderer, poses, HUD |
| `docs/js/pixkit.js` · `pixcampus.js` | 1.1.0 pixel-art toolkit and every campus painter/sprite |
| `docs/js/canary-art.js` · `char-reforged.js` · `canary-anim.js` · `carry.js` | 1.2.0 head pixels, rig and rasteriser, keyframes and timelines, carry profiles |
| `docs/js/audio.js` | Synthesized sound effects and music |
| `docs/js/net.js` · `relay.js` · `config.js` | Rooms (Firebase/WebRTC/relay/LAN), ported from v0.6.0 |
| `docs/js/main.js` · `ui.js` · `input.js` | Game shell, online protocol, menus, input |


### 1.0.6 — Compact Canary
Visual-only refinement of the YOMI-style renderer: shorter skeleton, larger head, wider torso, thicker limbs and shoes, fuller twin tails. Prior styles remain available. Combat, physics, LED art and networking are unchanged.


## 1.0.7 — Smear Frames

Compact Canary now has original pixel smear cels during attack contact and special releases. Visual only; mechanics and alternate styles unchanged. See screenshots/23_canary_smear_cels.png.

## 1.0.8 — Combat Choreography
Repeat J/K/L after a successful hit (neutral directions) for ground or aerial auto-combos. Every step requires a new press. Settings > Repeated-press auto-combos disables them. Normal directions and existing manual cancel routes remain available. Hold E with an empty watch to rev; release to lock the bank, then press E to spend it; never automatic. Ground light is four hits; others are three. The new moves feature fixed authored attack motion, not tracking. Preview GIFs in screenshots/. The default compact pixel renderer has distinct contact poses and smears; alternate styles reuse compatible base pose families.

## 1.0.9 — Animation & Impact

- Compact YOMI-inspired sprite style retained. Authored movement and defensive/reaction cels, frame-tied attack transitions, throw reactions, special-move anticipation and recovery, hair follow-through and landing poses.
- Directional contact silhouettes and restrained impact effects; screen shake is room-local. Reduced flashing remains selectable.
- Charge cue, full time-stop activation and resume sounds, room-local still-frame brackets, and directional markers indicating net stored force on struck frozen objects. Markers are presentation only; two opposing hits still cancel horizontal momentum.
- 54 compressed sound samples selected from the user-supplied archive and two MP3s. Different punch/kick, guard, movement, surface and special effects; volume and mute settings retained. Settings → Use supplied combat sounds switches to original synth sounds. Samples are loaded after interaction; missing or unavailable audio falls back to synthesis. The full time-stop activation clip is faded out when time resumes, and the short counter uses separate short cues. Music filter resets on room changes and match exit.
- Source filenames are documented in `docs/audio/sources.json`. These samples include commercial-game sound effects supplied by the creator; their redistribution licenses have not been verified. Obtain appropriate permission or replace/remove those assets before public deployment. The synth toggle changes playback only; it does not remove files from hosting.
- No changes to attack damage, hitboxes, frame data, combo routes, time-stop timing, LED trajectories, trombone mechanics, match rules, or Firebase settings. Cache/online edition advanced to 1.0.9; all clients must update.
- New visual references: `screenshots/26…31` and regenerated six `combo_*.gif` previews. Earlier screenshots are historical.

## 1.0.11 — Watch Rev
- Persistent banked time, physical watch pull pose, pitch-rising rev sound and seconds display.
- Counter defaults to two seconds and spends a longer stored duration only when strictly above two seconds. At or below two seconds the bank is preserved.
- Manual activation spends the full bank; early release does not refund time. Existing room cooldown and hit rules remain.
- Cache and multiplayer edition updated, including v1.0.10 eye fix.

## 1.0.13 — Side Profile & Compact Combat

YOMI combat sprites show exactly one visible eye, including focused and closed-eye poses. The run-cycle revision from 1.0.12 is preserved. Cache version and room build identifier updated. Alternative legacy sprite styles are unchanged.

The primary YOMI renderer now limits torso, upper/lower arm and leg length after pose blending; smear cels are narrower and less exaggerated. All 34 normal/follow-up attack rectangles have been retuned around the compact poses. The launcher and selected auto-combo follow-ups use fixed, authored steps or aerial motion to maintain combo routes. Body collision and hurtboxes, damage, attack timing, and the four specials are unchanged. Legacy optional render styles retain their old artwork and share the retuned combat boxes.

## v1.0.15 — Forward Gait
Replaced the YOMI locomotion cycle with a direction-correct planted-foot and lifted-swing gait. Movement speed, audio, combat and watch mechanics unchanged.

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
All 17 campus areas rebuilt as hand-authored pixel art at a fixed 360-line internal resolution
(1 art pixel = 1.5 world units, the same pixel as Canary's sprite), nearest-neighbour upscaled, with a
pixel-snapped camera, layered parallax town backdrop and outlined sprites for everything interactive.
Northfield (1920s brick, oak, navy) and Suncrest (stucco, glass, orange) now look like different schools
on identical geometry. Combat, map layout, multiplayer and audio are unchanged. Details, area list,
files changed and limitations: `CAMPUS_REFORGED.md`. Before/after shots: `screenshots/before`,
`screenshots/after`, `screenshots/before_contact.png`, `screenshots/after_contact.png`,
interaction captures in `screenshots/reforged`.

Sound note: the supplied commercial sound samples in `docs/audio` are kept in the private build ZIP only.
Their redistribution rights are not verified, so they are excluded from git, and the uploaders leave them
out of a public upload unless you type `INCLUDE-AUDIO` (the game then uses its synthesized sounds).

## 1.2.0 — Character Reforged
Canary is redrawn and re-animated as hand-authored pixel art. A compact 3D-angle skeleton with fixed bone
lengths is painted by an original integer rasteriser at the campus art scale, with hand-placed head sprites
(one eye in profile, back and front views for spins and turns). Every move and state has authored
keyframes; cels are held deliberately, smears last one tick, and contact shows exactly on each move's
active frames. Characters now physically carry objects: each liftable kind has its own grip, stance and
gait (ball cupped, toolbox by the handle, trash can hugged, desk lifted at the rim, ally piggyback), placed
deterministically by the simulation, with IK hands on the real object. Gameplay data, hitboxes, watch and
counter rules, sounds and map geometry are unchanged. The exterior fire escapes, ladders and doors that
were hidden behind the school walls are fixed.

Details: `CHARACTER_REFORGED.md`. Animation lab: serve the game and open `/lab.html`. Previews:
`screenshots/gifs`, `screenshots/character`, `screenshots/beforeafter_contact.png`.

## 1.2.1 — Canary Face
A face-only artwork pass: all seven original 19×16 head cels have cleaner bangs, a rounder profile,
more readable blue eyes, and revised expression pixels. Original head pivot, hair-tail animation,
body rig, carry system, combat timing and map are unchanged. Network edition intentionally remains
compatible with 1.2.0. New previews: `screenshots/character/face_comparison_1.2.1.png` and
`face_poses_1.2.1.png`; earlier screenshots and GIFs are historical. 97/97 automated tests pass.

## 1.2.2 — Anime Face
Preserves the approved 1.2.1 head proportions and hair silhouette, with hand-edited bangs, iris colors, lashes, catchlights and expression pixels. No animation, physics or carrying changes. New comparison and pose sheets in screenshots/character.

## v1.2.4 — Exact E2
Restored the selected E2 design from the original Soft Pastel lab: exact 15×14 grids, [8,13] neck pivot, palette, hair root/shape and front-view layering. 41 reference cels match the original preview byte-for-byte, including all 36 heavy-animation ticks. Added permanent cel-hash regression. Body skeleton, animation definitions, simulation, carrying, maps, networking and audio unchanged from 1.2.2. Supersedes the inaccurate 1.2.3 artwork. Windows and live online play not retested; no deployment.

## v1.2.5 — Free Specials, Physical Flags & 360° Guard
- Removed LED Scatter, counter, trombone slide and post-resume room timer gates. Normal startup/recovery, watch charge/bank, one active room stop, instrument state, and one lasso per airborne sequence remain. The HUD shows special commands and actual physical state, with only the watch using a charge meter.
- In rivalry, I (grab) picks up an enemy flag in reach, or returns a dropped friendly flag. No proximity auto-pickup. I, B or attack throws a held enemy flag; down+I drops it. The same objective object eases into a one-handed pole grip, uses physical gravity/collisions on release, drops on hit/KO and retains scoring/return rules. Flag holding still reduces run speed as before; ordinary prop damage is not assigned to flag throws. CPU pickup uses grab input. Network edition bumped because simulation and snapshot schema changed.
- U guards strikes and projectiles from either side without requiring a facing change. Full surrounding guard indicator. Low/high and throw rules, parry timing and combo escape are preserved.
- Eight distance-driven ladder cels with alternating hands and feet, fixed-length limb IK, correct reverse playback when descending, and a held pose when stationary. Lab includes up/down and flag previews. Existing ladder movement physics unchanged. E2 artwork and all 41 approved non-climbing reference cels exactly preserved.

## v1.2.6 — Living Hair
Canary's E2 twin tails now use reusable anchored hair physics in the default Reforged renderer. Each lock responds independently to inertia, gravity, braking, jumps, rotation and knockback while her body keeps its authored stepped poses. Hair is cosmetic, freezes with the fighter, and does not affect combat or the network protocol. The lab includes a Hair physics toggle. See `HAIR_PHYSICS.md` for future-character integration. Existing legacy styles keep their old artwork.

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

## 1.2.9 — Shared Time
Every player with a running personal stop can move and fight other active stop users. The old first-contact cancellation remains for attacks on frozen targets only. Timers expire independently, including mini-counters; earlier activations are never replaced by later ones. A pending watch cast interrupted only by a freeze completes without a second button press. A player who loses their personal timer freezes again while any other stop remains. The first stopped frame remains locked for frozen players; room resume effects and sound only play when the last stop ends. Updated controls help and multiplayer edition.

## 1.3.0 — Net, Counter & Audio
- Climbing net is available once between real landings. Hanging from any net does not refill the net cast, air jump or air dash; ordinary grounded use remains unrestricted. Enemy melee attacks damage a deployed net: two light/medium attacks or one heavy attack destroy it. Allies cannot damage their own nets. A damaged rope shows a split strand; destruction releases climbers and trapped fighters. Damage against a frozen net is stored until it thaws.
- Counter has 10 vulnerable startup frames, 12 active frames and 24 recovery frames on a miss at 60 Hz. The stance has a distinct anticipation cel and a readiness cue. Successful counters retain the 1-second mini-stop or consume a valid watch bank, with no timed cooldown. CPU counter timing and net tactics respect the same rules.
- Audio retains all 61 supplied effects in the private ZIP. Browser audio unlock/recovery is more reliable and Settings has a sound test. Missing files fall back to synthesized effects. The upload scripts now force-stage the supplied sounds only after explicit `INCLUDE-AUDIO` confirmation (normal Git staging could previously skip ignored files). Only publish those samples if you have redistribution rights; otherwise the synthesized effects remain available. Nothing was published by this update.
- Network edition changed; all online players need this version. See `TEST_RESULTS.md` for checks and limitations.

## 1.3.1 — Net Combos & LED Burst
Enemies launched into a hostile climbing net can become entangled even during hitstun or tumble. Movement substeps catch fast launches without passing through solid walls. Escape prevents re-entanglement until the fighter leaves the net; the net can then catch them on re-entry. Existing mash, duration, destruction and aerial-use limits remain. Side special scatters six independently randomized LED trajectories and colors using the authoritative seeded RNG, with short and tall arcs in every volley. Bulbs burst once on contact with an eligible enemy or solid surface/prop, with colored sparks and an audible pop; no extra splash damage. Existing damage cap, friendly-fire rule, and time-stop behavior remain. Update all multiplayer clients.

## 1.3.2 — Chain Reactions
Loose physical props now collide horizontally and vertically, transfer impulses according to mass and restitution, and pass attack attribution along a collision chain. Ordinary object impact damage is `clamp(round(0.45 * sqrt(mass) * speed), 1, 32)` before combo scaling; actual speed at contact determines damage, and momentum influences knockback. Fast falls and sufficiently energetic unowned collisions can create neutral hazards. LED scatter uses diminishing overlapping blast damage without a hard cap (v1.9.18). Held props, banners and tiny LED/debris collision targets are not part of the solid-prop solver. Frozen props store impulses and material damage until thaw. Collision shapes remain axis-aligned approximations, not a full rotational rigid-body solver. See TEST_RESULTS.md. Everyone must update for online play.

## v1.3.3 — Time Resume
After the final personal time stop in a room ends, the affected room enters a 24-tick (400 ms at 60 Hz) reveal. Both sides see the updated scene, held still while a fading cool tint, shutter brackets and TIME RESUMING label indicate the transition. Fighters, props (including stored impulses), banners, nets and room machinery wait; the existing resume audio plays at the reveal. The global clock and other rooms continue. Personal stop overlaps retain independent timers; there is no reveal while another personal stop is active. The host publishes the room reveal countdown with snapshots and guests snap to the authoritative final positions before capturing the still. Update all clients together.

## 1.5.0 — Motion Reforged
Animation overhaul for weighted momentum. Run start-up, speed-banded running with planted feet, coasting,
braking, emergency skids and pivot reversals. Distinct standing, short-hop, running and dash jumps, a
kick-off double jump, a committed fast fall and eight-way air dashes. Contact-aware wall slides, wall
kicks, ledge hangs, mantles and vaults, a feet-first floor slide and landing rolls. Rope and net climbing,
a new gym-net throw and entanglement struggle. A dedicated five-hit aerial pursuit with launched and
spiked reactions, and mass-specific object throws. Footsteps follow the drawn feet. Gameplay is
byte-for-byte unchanged (simulation fingerprint test), and the E2 face and approved cels are untouched.
A reusable animation core (`docs/js/anim-core.js`) is documented for future characters. Details:
`MOTION_REFORGED.md`. Previews: `screenshots/motion`.

## 1.5.2 — Campus Refinement
Structural staircases, gym bleachers, fire stairs and decks, per-room flooring and ground sections. Gameplay and collision are unchanged. Details: `CAMPUS_REFINEMENT.md`.


## v1.5.3 — Seamless Campus
Render-only changes: complete street houses and monuments, continuous outdoor approach pavement and soil, connected traffic signal, continuous outdoor camera, and corrected backdrop tiling. Geometry, gameplay, movement, characters, and networking unchanged. 197/197 existing Node tests passed.


## v1.5.4 — Architectural Reforging
- Four indoor/exterior return staircases use shorter opposing flights, supported landings and continuous pixel-art stair silhouettes. Both gyms have seating-bank and aisle artwork. Stair geometry, stair anchors, navigation waypoints and localized support selection changed; room bounds, door connections and non-stair geometry remain intact. Hold W while moving onto an ascending flight, S while moving onto a descending flight, and reverse horizontal direction at the landing.
- Owl Courtyard, Maple Street and Sun Court regain individual camera framing, with a blended transition near each join. Ground artwork still matches at both street seams.
- Elevator wall buttons now request the floor they are on, F works for calling/riding when no item is selected, G is the dedicated lift input. Boarding at the bottom attaches bodies to the moving lift rather than static ground. Rider requests the opposite floor; active travel is not reversed by repeated input. F keeps item pickup priority.
- 205/205 automated tests passed, including four switchbacks in both directions, both gym aisles, carrying a prop and a flag, bot traversal, camera blend at three viewport widths and elevator calls/rides. Chromium rendered 45 environment views (all 17 rooms, doorways, joins and six stair structures) without page errors. Both sidewalk/subsoil samples matched across joins. Chromium keyboard F/G call and round-trip tests passed on both lifts using in-memory local game HTML.
- No image generation. Existing weighted movement values, combat, character art/animations, audio and Firebase configuration retained. Geometry changes require all clients to update. Live online multiplayer, Windows uploader execution, extended human playtesting and every possible traversal interaction were not tested. No deployment.

## v1.8.2 — Objective Output
- Reviewed the complete flag state-to-HUD/map/render path and the environmental collision-to-effect path. Added explicit team flag markers, a marked 112-unit gym capture zone, a dynamic objective line, room names for dropped/airborne flags, and distinct take/catch/drop/return feedback. The map now draws flags above players and roof labels inside roof regions; narrow split-screen HUD no longer overlays the scoreboard with the roster/feed. Removed noninteractive flags from normal practice rendering. Corrected defender return feedback to occur at the recovery location rather than only the distant spawn. Added material contact sparks for real chain impacts, avoiding duplicate strike/prop cues.
- Combat values, physical impulse/rotation, scoring requirements, campus geometry, art and AI behavior unchanged.
- 271 existing Node regressions and 2 new targeted tests passed (273 total across runs). New normal-rivalry two-local-keyboard Chromium check exercised actual pickups at all three seeded spawn types, a directional airborne throw and catch, map, carrier walking into the gym to score, respawn at the original roof, and a free flag entering the gym without scoring. Controlled placement sets up each scene, not an uninterrupted human match. Seven separate Chromium physics checks passed (arcade spin/grab, tipping/stacking, edge/pin/falling impacts, doors/frozen LED/lift, chain, mass-based knockback, both destructible floors). Additional browser check captured actual cart riding/jump-off and a rendered chain-contact effect. Inspected rendered images and corrected map roof labels and split-screen HUD overlap; an initial catch attempt missed because screenshot capture consumed the catch window; corrected fixture and reran.
- Flag cloth pause/thaw covered by existing regression; no full visual time-stop flag-cloth match, internet multiplayer, physical controller, Windows execution or subjective human playtest. No deployment.
- Completed bot runs observed at packaging: seed 1, 3v3, 2-3; seed 2, 4v4, 3-1.

## v1.8.3 — Cloth Flag
Flag art now uses a 48-point 3D Verlet cloth mesh, projected and rasterized into the existing pixel art. Gravity, damped motion through air, ambient gusts, structural/shear/bend constraints and depth occlusion create folds and slack. The rigid pole, CTF collision, controls, throws, score and networking schema are unchanged. Visual-only mesh; no full self-collision or cloth-to-world collisions. See `screenshots/1.8.3-flag-cloth.gif` for actual rooftop gameplay (camera follows free flag in demo only).

## v1.8.5 — Motion API
AI-facing authoring is now embedded in `tools/animation/`. Read `tools/animation/MOTION_API.md` for local HTTP, MCP and CLI access. The twelve-key slide and run/kick/throw examples use actual game rasterization and hair simulation. No runtime gameplay files changed.

## v1.8.6 — Motion Workshop
- Extended the existing project-local Motion API/MCP and added a browser workshop for hand/foot IK, alternate-yaw inspection, held keys, expression controls, authored one-tick fan or adjustable tapered-ribbon smears, frame-specific active hitbox rectangles, reference timing analysis, and isolated real gameplay preview. Read `tools/animation/WORKSHOP.md`. Launch `tools/animation/START_MOTION_API.bat` then open `http://127.0.0.1:8787/workshop`.
- Added an editable kick study and seven demonstration GIFs (six feature views and a second gameplay collision view). No new example is installed in the normal game. The only changes under `docs/` are opt-in ribbon rendering and its script cache version; default move definitions, damage, physics, art assets and existing animation selection are unchanged. Existing normal attack renders and all four previous motion studies match v1.8.5 pixel-for-pixel in both uniforms.
- 292/292 Node tests passed (286 previous plus six workshop checks). Chromium UI: actual IK drag, key hold/expression, alternate yaw, smear edit/removal, rectangle drawing, GIF analysis. Separate actual in-game keyboard 5H test hit the dummy using the edited collision rectangle. Two captures show real practice combat, with and without debug boxes. Chromium local URL navigation is blocked in the environment; UI tested using exact HTML/JS with an API test bridge, practice separately through inlined actual game scripts and the same preview hook. Direct HTTP endpoints were independently tested. No assertion of full end-to-end iframe/Windows/Claude Code/live multiplayer execution. The reference analyzer is measurement and contact-sheet assistance, not automatic pose reconstruction. Free 3D pose sculpting and arbitrary locomotion gameplay overrides are not supported. No publication.

## v1.8.8 — VFX Workshop
Open the Motion API and visit /vfx for the shared VFX timeline. Surface Lab VIII is also bundled at /surface-lab; import an exported animation frame to study its 47 effects. See tools/animation/VFX_API.md. This is a development-only update, not an online edition change.

## Canary Recovery Preview (independent fallback from 1.8.8)
See `tools/animation/recovery-review/README.md` for the scope, tests and limitations. This is not the recovered Work Mode source or a complete character overhaul.

## v1.9.2 — Motion Polish
Focused revision of the three v1.9.1 benchmark animations following player feedback that the personality improved but the motion felt janky. Idle retains a wide asymmetrical stance and smug expression, with smaller breathing changes and a staged gesture return. Eight sprint cels are compiled using the existing Motion API from `tools/animation/motion-examples/anime-sprint-refined.json`; less extreme swing-leg folding, coherent arm swings, 32–36 degree forward lean, planted stance and a visual upper-body jog transition. Loaded gait and gameplay speed unchanged. Neutral heavy uses four windup poses, a more compact but distinct smear, the same striking foot geometry, and a staged pivot/recoil instead of the abrupt full turn. New pose recipe and actual rendered comparison sheets are in `tools/animation/anime-motion-review/polish/`. No simulation, timing, input, network edition or assets changed. Display and cache version bumped.
Verification: all 320 Node regressions passed, including foot planting, head connectivity, carry grip and the unchanged 5H contact window. Motion API sprint audit: zero warnings/errors; max target error 0.039 art pixels. Chromium recorded actual idle, run and 5H input sequences for 1.9.1 and 1.9.2; 5H landed in both directions and both uniforms; refined running lean reached 36 degrees. Reviewed contact sheets and actual gameplay stills. Captures use controlled starts and separate sessions; subjective smoothness, live multiplayer and Windows uploader execution not verified. No deployment.

## v1.9.3 — Combat Choreography
Reauthored the contact and recovery silhouettes for the 38 remaining attacks and retained the approved 5H contact/recovery while enlarging its smear. All 39 move IDs use bold authored startup smear cels; distinct width and curvature per move. Previously implemented special smears widened; brief movement/gesture smears added to the earlier animation set. Gameplay data unchanged. See `tools/animation/choreography-review/README.md` for verification and limitations. 320/320 Node regressions pass, all seven keyboard-driven auto-combo routes connect in Chromium, and contact/neck geometry checks pass. Live video captures partial; subjective quality and WAN multiplayer unverified. Nothing published.

## v1.9.4 — Leg Anatomy

Reauthored low attack support legs, crouch/guard/landing/braking/recovery keys to avoid knee-supported standing poses. Preserved the approved downhill slide (140 sampled rendered cels identical), all hitboxes and gameplay mechanics. Added `tests/leg-anatomy.test.cjs`; see `tools/animation/leg-review/` for actual before/after renders and browser logs. 320 existing checks plus three new anatomy checks. All 21 direct attacks, seven combo routes, four specials and watch activation were triggered in Chromium. No live WAN or Windows execution test.


## v1.9.5 — Running Anatomy
Reauthored the eight free sprint cels with the Motion API (`tools/animation/motion-examples/anatomical-sprint.json`), with a taller pelvis, naturally flexing loading leg, more extended support leg, a less folded swing leg and a clear push-off. Maximum rendered knee flexion reduced from 134 to 111.25 degrees in controlled running tests. Retains existing eight-cel distance clock, speed, foot planting, arm counter-swing, live hair, and acceleration smear. The loaded gait, jog, slide and all attacks remain unchanged. No physics, input, hitbox, network edition or balance changes; cache/display version updated.
Verification: 325/325 Node tests, including 800 distance/facing samples of live knee and foot placement, original 140 identical slide renders, and preexisting gait, carry, combo and hitbox checks. Motion API target error <0.046 art px; no compile warnings. Actual Chromium keyboard runs triggered all eight sprint cels in both directions and both uniforms, in both builds, without page errors. Browser uses the actual HTML/script content via a local test bridge, not an online deployment. Synchronized close-up comparison is rendered with the game pose and hair renderer; separate normal-scale gameplay clips are independent recordings. No live internet multiplayer, Windows uploader or subjective human sign-off.

## v1.9.6 — Athletic Run
Reduced free-running cadence from a 100- to 160-world-unit cycle (37.5% fewer steps per second at the same speed; 7.2 to 4.5 at 6 units/tick and 60 Hz). Reauthored eight held running cels via Motion API: 18–21 degree torso lean, quieter arm swing, lower swing-foot lift, peak sampled knee flexion 102.5 degrees. Free jog gets eight complementary cels and a 112-unit cycle; loaded jogging and running preserve their original poses, 76- and 100-unit cycles. Footstep timing follows the corresponding gait. Physics, controls, combat, slide, network edition and character art remain unchanged. Only canary-anim.js, util.js and index.html differ within the playable website.
Verification: 326/326 Node tests, including all prior anatomy, carry, contact and unchanged-slide tests plus cadence and loaded-gait regression. Actual Chromium keyboard runs triggered all eight running cels for both directions/uniforms in old and new builds, no page errors. Motion API target errors below 0.044 art pixels, no compile warnings. The enlarged comparison renders at equal world velocity (6 units/tick) in normal and half speed; gameplay video uses independent browser captures. Some approximate stance-foot slip remains; human animation quality, live online multiplayer and Windows uploader execution unverified. Nothing published.

## v1.9.8 — Momentum Motion
Presentation-only extension of the inertial gait. Ordinary jump preparation, takeoff, ascent, apex, falling, fast-fall recovery, hard-stop, direction reversal and ordinary landing now use authored poses modulated by bounded damped springs, velocity-dependent blends and fixed-bone foot IK. Landing compression persists into the ordinary standing state, allowing visible recovery without changing the two-tick landing lockout. Brake/reversal visual context continues across deceleration and turns. No gameplay physics or networking changes. Existing slide, slide recovery, attacks, guarded actions, scripted traversal and loaded poses are bypassed.
Verification: 331/331 Node tests (328 previous + three targeted checks). Actual Chromium keyboard run exercised acceleration, release, reversal, jump, fast fall and landing; 195 rendered state samples, peak normalized impact 0.803, peak brake 0.868, minimum measured grounded knee clearance 5.47 art pixels. The phone MP4 is a synchronized enlarged sprite replay from the same recorded input/state trace using the old and new game renderers, with live hair simulation; it is not a recording of two live matches. The inspection sheet selects representative frames. Steady running remains largely unchanged by design. Human subjective quality, alternate uniform/facing combinations beyond the captured recording, live internet multiplayer, slope transitions and Windows uploader execution have not been independently tested in this release. No publishing performed.

## v1.9.9 — Full Locomotion Momentum
- Presentation-only traversal context derived from actual velocity, remaining air jumps, wall lock, terrain and traversal states. Second jump uses a distinct thrust, tuck and reach; wall kick uses a forceful leg extension, tuck and release. Both have short impulse smears and bounded spring-like torso/arm follow-through. The old stepped full flip on ordinary second jump is replaced by this controlled burst.
- Ground/air dash transitions, air steering, slide-to-jump and slide recovery, vault/release, wall contact, ledge catch/mantle, climb mount/dismount and moving-prop balance use momentum-aware transitions. Climb IK retains rung/rope/net targets and wall/ledge contacts are solved after the visual overlay. Mantle uses distance to the lip to blend the pull, chest-over and rise phases. Ordinary landing absorption also receives impulses after air traversal. Defensive rolls, techs, attacks, specials, existing carrying animations and the active downhill slide retain their authored behavior.
- Only anim-core.js, canary-anim.js, util.js and index.html changed under docs; all simulation, movement speed, damage, hitbox, input and networking code is unchanged. Display and cache version bumped; network edition unchanged because this is cosmetic.
- Verification: 335/335 Node tests (331 existing + 4 new). Existing 140-frame active-slide image fingerprint still matches. Chromium using the project's actual scripts/HTML through the local test bridge: keyboard second jump and wall kick in both directions/uniforms, air dash and exit, vault and exit, rope climb/dismount, slide-to-jump, ledge catch/mantle, plus live moving-cart balance in a controlled setup. Inspected representative gameplay screenshots in screenshots/full-locomotion/. Tests are controlled practice scenarios, not a full human match. No new videos requested. Direct net climbing, stair/elevator routes in the new build, arbitrary defensive transitions, live online multiplayer, Mac/Windows execution and subjective animation quality were not separately verified. No publication.
- macOS local launch if Node.js 18+ is installed: from the extracted project folder run `node tools/serve.mjs`, then open http://127.0.0.1:4173 (or the URL printed by the server). The BAT remains for Windows publishing.

## v1.9.10 — Combat Anatomy & Momentum
- Starting point: verified 93 playable files from FightTab v1.9.9 Full Locomotion.
- Revised lower-body choreography across all 39 live normal/auto-combo attacks (1,034 attack ticks). Explicit stance targets for grounded strikes, corrected low-kick and sweep support, fixed-length leg chains, combat knee flexion bounded to 120 degrees, and retained original active-window alignment. The crouching heavy sliding *attack* is corrected separately from the untouched downhill slide movement.
- Cached authored recovery cels provide eased, articulated foot/hip transitions. A bounded spring in the presentation context responds to actual velocity/acceleration during recovery only; active poses, one-tick bold smears and hitstop/time-stop freezing are preserved. No combat mechanics, movement physics, attacks, CTF, abilities, or audio changed. Existing studio and all prior art/tooling retained.
- Reviewed contact, windup and recovery comparisons for every move, plus selected gameplay screenshots. The comparison PNG is in `tools/animation/combat-anatomy-review/`; no new comparison videos were made, per the user's preference.
- Full regression suite: 338/338. All 21 direct attacks exercised by real keyboard in Chromium (alternating facings/uniforms) and observed in contact and recovery during controlled practice whiffs. All seven auto-combo routes actually connected in Chromium, and running forward light remained 6L. All 140 downhill-slide render samples match the approved reference. Previous authoritative simulation fingerprint unchanged. Recoil only affects the renderer; live Internet multiplayer, Mac execution, long human matches and subjective animation quality remain unverified. Nothing published.

### v1.9.11 — Uniform Cloth
The skirt and white sailor back collar now have independent, bounded spring-driven secondary motion in gameplay. Waist and neck attachments stay fixed; the original coverage envelope is preserved. The fabric is cosmetic and does not affect attacks, speed, collisions or multiplayer. Open `docs/index.html` to try it.

## v1.9.12 — Impact Trails
- Actual live renderer: short tapered ribbons trace each move's authored smear limb sweep using the existing rig projection. All 39 attacks have traces; the renderer can reconstruct a missed one-tick smear from its authored pose. Selected LED, toss and net casting animations share the same trigger. No attack cels, hitboxes, damage, sound or movement parameters changed. Trails are distinct from confirmed-hit effects; they appear on whiffs, once per attack, and hold on hitstop/freeze. Reduced-effects mode retains thinner trails and fewer particles.
- Light, medium and heavy hit cores have distinct silhouettes, directional streaks and tumbling chips; heavy impacts add brief angular prongs. Metal/brass sparks, wood splinters, glass shards and other material chips have their own palette and motion. Confirmed impacts remain event-driven. All effects are local presentation and capped to the existing 260-effect budget.
- Trombone: remove the accidental instrument exception from the existing loose-prop upward rotation clearance rule. Grounded strikes can spin it without bypassing the swept footprint or changing the extension/recoil/retrieval rules. Network edition bumped because this is an authoritative collision change; all online players need the same release. Existing simulation fingerprint remains unchanged in its scripted baseline.
- No edits to the downhill slide, body poses, uniform/hair/flag cloth, character art or gameplay rules other than the stated trombone rotation correction. No publication. No video requested.

## v1.9.13 — Climb Motion
- Rebuilt the ladder, rope and net climbing poses and grip solver. Eight authored alternating reach/pull/step cels provide the design; the live pose is evaluated from continuous traversal distance with eased swing targets and restrained momentum-driven torso settling. Descending reverses the vertical cycle. Stopping on a net retains the last movement axis rather than snapping back to a vertical pose.
- Fixed-length three-dimensional IK bends knees toward the climbing surface and elbows downward/back instead of splaying limbs sideways. Ladder hand and opposite shoe support target the rung pitch; net/rope grip locations are approximate visual contacts, not new gameplay colliders. Retained original uniform cloth, hair, existing airborne dismount motion, and approved slide. No simulation or trombone changes.
- 349/349 Node regressions passed (346 previous + 3 climbing anatomy/contact checks). Actual Chromium keyboard practice tested indoor ladder, fire escape and rope ascent, pause, descent and dismount; net ascent, left/right traversal, pause and dismount. Inspected rendered pose sheets and gameplay screenshots. No comparison videos. Live multiplayer, physical controllers and macOS hardware not tested. No deployment.

## v1.9.14 — Aerial Scatter
Airborne directional special uses a new overhead-to-downward throw sequence, authored smear and recoil recovery. Six LEDs fan forward/down with the same damage, lifetime and target limits as before. A small backward/upward nudge on release adds feel, without refreshing air jumps or air dashes. Grounded directional special retains the original upward underhand scatter. Landing before release uses the grounded toss. The aerial pose flag is included in multiplayer snapshots; online players need matching builds.

## v1.9.15 — Motion Trails
Slower climbing poses and directional net reaches, corrected climbing arm/head draw order, live limb-anchored attack trails, and a wider aerial LED fan. Climbing movement speed, grounded LED throw, subtle aerial recoil, trombone mechanics and the downhill slide are unchanged. Matching clients are required for multiplayer.

## 1.12.2 — Upright Flow
See UPRIGHT_FLOW_QA.md for visual changes and checks.

## 1.12.4 — Pixel Restoration
Conservative art corrections on 1.12.2; new standalone Pixel Restoration Workshop in tools/art/canary-e. See PIXEL_RESTORATION_QA.md.

## 1.12.5 — Performance
Toggle the live FPS indicator under Settings. Reduced rendering allocation and frozen-view copies, repaired native neck gaps; see PERFORMANCE_QA.md. Gameplay and motion unchanged.

## 1.12.6 — Neck Seam
Correct visible neck/collar overlap and indexed head seam; retain all gameplay and performance settings. See NECK_SEAM_QA.md.

## 1.12.7 — Low Neck Anchor
The native E head is seated four native texels closer to the shoulders along the projected spine, with its hair sockets. A small neck bridge is retained only when needed for offset poses. No gameplay or locomotion changes.

## 1.12.8 — Pose Specific Anchor
Restore v1.12.6 head height for ready, breathe and standing guard; keep v1.12.7 acting-ready head seating. See POSE_SPECIFIC_ANCHOR_QA.md.

## 1.12.9 — Track Run

See TRACK_RUN_QA.md for upright athletic free gait and validation.

### Motion Intelligence (1.14.5)
Run `tools/animation/START_INTELLIGENCE_WORKSHOP.bat` or use the existing Motion Workshop link. Both ChatGPT and Claude can use the eight new tools through CLI or MCP. See `tools/animation/MOTION_INTELLIGENCE.md` and `MOTION_INTELLIGENCE_QA.md`. The double-punch recovery bug is fixed on six moves.

### Spatial Secondary Motion (1.14.8)
Settings → Spatial skirt and hair motion (visual only) is on by default; disable to compare the previous cloth system. Experimental spatial limb volumes are independent. The Motion Intelligence workshop now offers a Spatial skirt & hair comparison, with both sides using the same volumetric limb mode. See SPATIAL_SECONDARY_QA.md for details.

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

### Performance Intelligence 2.0
Run `RUN_PERFORMANCE_INTELLIGENCE.bat` or append `?perf2` to the game URL. Record your own match or select a stress scenario; export a JSON report after reproducing lag. See `tools/perf/PERFORMANCE_INTELLIGENCE_2.md` for analysis and regression comparison. Ordinary gameplay is not instrumented.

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

## 1.18.21 Rubberworks
New cushion sprites and physical contact placement, gold ember sparks, standard spatial artwork, F contextual combat grab. See FightTab_1.18.21_QA.md.

## 1.18.23 — Second Wind
Respawn countdown advances through stopped time; cushion room tracking, attached rendering and out-of-map recovery corrected. See FightTab_1.18.23_QA.md.

### 1.19.17 — Aesthetic Intelligence
Use `OPEN_ART_AGENT.bat`, then `tools/art/AESTHETIC_QUICKSTART.md`. New mandatory agent publishing workflow with local perceptual color and composition diagnostics, real-render review receipts, reference import, preference calibration, artistic regression warnings, and optional golden/thirds/fractal construction tools. Requires Python NumPy/Pillow/Playwright for diagnostic renders, not for playing. Existing game artwork is unchanged; this is the foundation for the next remaster.

## 1.19.70 — Kinetic Martial Arts
Harrison normal moves and auto routes reconstructed as impulse strikes and recursive barrages. See FightTab_1.19.70_QA.md. Start PLAY_FIGHTTAB.bat; use matching versions online.

## 1.19.71 — Kinetic Choreography

Harrison animation-only reconstruction of impulse and barrage families. See FightTab_1.19.71_QA.md. Preserve existing moveset stats, input, YOmotion, camera, audio and VFX. 308 tests pass; hardware FPS and live multiplayer remain unverified.


## 1.19.72 — Athletic Combat
Harrison clean-sheet athletic attack choreography and kick-led mediums. See FightTab_1.19.72_QA.md.

## 1.19.73 — Combat Clarity
Adaptive Harrison combat VFX and shared-camera framing. See FightTab_1.19.73_QA.md and benchmark JSON.

## 1.19.74 — Scaled Encounter
Speed-scaled YOmotion prediction and precision regulation, with a separate slower cinematic intro. See FightTab_1.19.74_QA.md.

## 1.19.86 — Spatial Stress / Audible Vocals

Consolidated Harrison travel VFX, fewer refractive fragments, distinct 26/40/56 breakthroughs, verse-entry synchronized soundtrack with quicker vocal transition. See FightTab_1.19.86_QA.md.


# FightTab 1.19.88 — Weighted Choreography
Base: 1.19.87 Shoulder Carry. No combat or physics values changed.

- Rider pelvis and abdomen align to the live carrier shoulder skeleton, with bent hanging legs, lowered head and asymmetric arm placement. Both grip targets are derived from rider anatomy and solved through the existing fixed-length arm IK. The renderer shares one evaluated pose between carrier layers and draws the rider in a complete articulated layer. This is a presentation anchor; existing simulation collision positions remain unchanged.
- Lifting blends from a standing rider into the load pose and adds knee compression for a stationary grounded carrier. Movement keeps distance-driven gait, continuous interpolation, slope-aware foot targets and original run/slide/air pose logic. Rider sway and struggle are bounded; no new movement stats or art.
- Directional throw uses an interpolated heave/follow-through/recovery track; release remains immediate at the same gameplay frame. Dismount mechanics unchanged.
- Removed two matching decorative foreground pillars in main hall and clubroom through the existing reviewed agent art pipeline. Legitimate walls, shafts, railings and stair supports retained. All 33 match and hub room instances rendered as static audit thumbnails, zero authored foreground pillars; full before/after and diagnostic maps for the two changed room scenes. The art preview passes packed JSON as script source to avoid slow Playwright nested argument serialization. No approval gate bypass.
- 348/348 Node regression tests passed; Chromium grab/lift/run/jump/throw with Canary carrying Janny passed, no runtime errors. Inspected held pose and room thumbnails. See review/shoulder-carry and review/remove-foreground-pillars.
- Not verified: every pairing/facing and slide/landing/throw animation at human play speed, live multiplayer, hardware FPS, Windows BAT, exhaustive interactive room traversal. Rider pose is not a full physical ragdoll.
