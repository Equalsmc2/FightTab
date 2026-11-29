# FightTab 1.0 — Canary

A supernatural school-rivalry fighting game for the browser. Two fictional American high schools —
**Northfield Academy (Owls)** and **Suncrest High (Wildcats)** — share Maple Street in Maple Junction,
around 2019. Steal the other school's banner and bring it home. One fighter, **Canary**, with a
simple power (time stop) and a lot of ways to use it.

*Simple powers. Complex interactions. Extraordinary situations in ordinary places.*

Everything here — art, animation, sound, music — is authored directly in code (Canvas vector
drawing and WebAudio synthesis). No generated images, samples or third-party assets.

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
| Time stop | E | Num7 or \ | Right stick (click or flick) |
| Use door | F | Num8 or Enter | D-pad ↑ |
| Switch (freight lift) | G | Num9 or - | D-pad ↓ |
| Pass banner · Ping team | B · Q | Num+ · Num- | D-pad ← · → |
| Map · Pause/menu · Practice tools | M · Esc · Tab | | Back · Start |

Online, Esc opens the menu without pausing anyone.

### Canary's kit
- **Normals:** Light, Medium and Heavy, each neutral/forward/up/down, on the ground and in the air (24 moves). Chain L → M → H on hit; up-heavy launches and can be jump-cancelled; air normals can be air-dash-cancelled on hit; air down-heavy is a spiking heel drop.
- **Down special — Counter:** a short stance (frames 3–17). A strike during it is cancelled and time stops in the room for 21 frames (0.35 s). You get the moment; you choose what to do with it. Throws beat it. 2.5 s cooldown.
- **Side special — LED scatter:** a handful (6) of broken LED bulbs. 2 damage each, at most 3 pieces per target per throw, only the first 2 add hitstun. Short-lived, no traps.
- **Neutral special — Trombone toss:** a short, weighty arc. Press special again while it flies to shoot the slide out (longer reach, harder hit). Walk over it to pick it back up; anyone can grab and throw it. If it is far away and abandoned, she fetches it after 6 s.
- **Up special — Wire lasso:** casts a wire straight up (or 45° with a direction). It latches onto real fixtures (lamps, pipes, ropes, rails, ledges, ladders) and reels her in; misses recoil with a small hop. Once per airtime.
- **Time stop (E):** everyone else in her room freezes; other rooms, the match clock and the network keep running. She can move, carry teammates, rearrange furniture, throw things (they fly a few frames then hang in the air). **The first damaging contact she lands restarts time** (it is applied once). She can also end it early with E (refunds part of the recharge). It ends after 2.5 s, if she leaves the room, or if she is KO'd. 12 s recharge.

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
```

| File | What it holds |
| --- | --- |
| `docs/js/campus.js` | The whole campus: rooms, walls, doors, stairs, ladders, breakables, lift, props, decor, nav graph |
| `docs/js/moves.js` | Canary's data: movement constants, 24 normals (frames, boxes, damage, knockback), specials, time stop |
| `docs/js/sim.js` | Fixed-step world: physics, props/materials, doors/slams, time domains, banners, match rules |
| `docs/js/fighter.js` | Fighter state machine, cancels, guard/parry, grabs, hit resolution, specials, time stop |
| `docs/js/bot.js` | Independent CPU players (navigation, objectives, fighting) |
| `docs/js/char.js` · `env.js` · `render.js` · `hud.js` | Character rig and poses, environment art, renderer, HUD |
| `docs/js/audio.js` | Synthesized sound effects and music |
| `docs/js/net.js` · `relay.js` · `config.js` | Rooms (Firebase/WebRTC/relay/LAN), ported from v0.6.0 |
| `docs/js/main.js` · `ui.js` · `input.js` | Game shell, online protocol, menus, input |
