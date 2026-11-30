# FightTab 1.2.0 — Character Reforged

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
| Use door | F | Num8 or Enter | D-pad ↑ |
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
