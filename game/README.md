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
- 3v3 or 4v4 (6–8 seats). Spawn in your own gym, where your banner stands.
- Touch the enemy banner to take it; bring it to your gym's **HOME** stand. You can capture even while your own banner is missing.
- First to **3** captures wins; after **8 minutes** the higher score wins; a tie is a draw.
- **100 HP**. At 0 you are KO'd, drop any banner, and respawn in your gym after **5 s** (1.5 s spawn protection that ends when you attack).
- **B** passes/throws a carried banner. Your team touching a dropped banner returns it; an untouched dropped banner returns after **24 s**.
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
- **Neutral special — Trombone toss:** a short, weighty arc. Press neutral special again to extend or retract the slide in flight or on the ground, until retrieval/recall. Extension against a floor or wall pushes the instrument away from that surface; free-air extension adds no propulsion. Frozen instruments queue the stroke until time resumes. Walk over it to pick it back up; anyone can grab and throw it. If it is far away and abandoned, she fetches it after 6 s.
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
| `docs/js/char.js` · `env.js` · `render.js` · `hud.js` | Character rig and poses, 1.0 vector environment art, renderer, HUD |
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
Loose physical props now collide horizontally and vertically, transfer impulses according to mass and restitution, and pass attack attribution along a collision chain. Ordinary object impact damage is `clamp(round(0.45 * sqrt(mass) * speed), 1, 32)` before combo scaling; actual speed at contact determines damage, and momentum influences knockback. Fast falls and sufficiently energetic unowned collisions can create neutral hazards. LED scatter keeps its special per-target cap. Held props, banners and tiny LED/debris collision targets are not part of the solid-prop solver. Frozen props store impulses and material damage until thaw. Collision shapes remain axis-aligned approximations, not a full rotational rigid-body solver. See TEST_RESULTS.md. Everyone must update for online play.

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
