# Feature parity and status

Legend: ✅ implemented and exercised · 🟡 partial / simplified · ❌ not implemented. Evidence refers to `TEST_RESULTS.md` sections.

| Area | Item | Status | Evidence / notes |
| --- | --- | --- | --- |
| Mode | 3v3 / 4v4 capture the banner, 6–8 seats | ✅ | sim tests 18–19, CPU matches, 8-client LAN test |
| Mode | Solo vs independent CPUs, private online rooms, LAN, local split-screen, practice | ✅ | browser screenshots 03, 14; LAN test |
| Mode | Balanced 4v3 | 🟡 | Host can choose "Leave empty" for empty seats, allowing uneven teams; no special balancing |
| Mode | Classic arena / stock versus from v0.6 | ❌ | Superseded; local versus uses the campus |
| Rules | Spawn in own gym, banner stand, capture while own banner missing | ✅ | test 18 |
| Rules | First to 3, 8 min, higher score / draw | ✅ | CPU match seed 4 ended 3–1 at 329 s |
| Rules | 100 HP, KO drop, 5 s respawn, spawn protection | ✅ | test 18; respawn picks the spawn point farthest from enemies |
| Rules | Pass/throw, own-team return, 24 s auto-return | ✅ | test 18 |
| Rules | Atomic simultaneous captures | ✅ | test 19 |
| Rules | Friendly fire off incl. team-owned objects | ✅ | tests 10, 20 |
| Agency | No roles/routes/plans/auto-targeting; factual map; optional pings | ✅ | map shows teammates and banners only; enemy snapshots withheld from guests outside nearby rooms |
| Agency | Disconnected human never AI-controlled | ✅ | stale/absent input = neutral; label "(left)" |
| Movement | Accel/brake, crouch, short/full jump, double jump, fast fall, drop-through, air control, air dash, instant air dash, dodge/roll, air dodge, tech/recovery | ✅ | tests 1–3 |
| Combat | 24 directional L/M/H normals with frame data | ✅ | test 4, `moves.js` |
| Combat | Hit-confirm chains, launcher, jump cancel, air-dash cancel on hit, reverse beat (once), no whiff cancels | ✅ | test 5 |
| Combat | Damage scaling, hitstun decay, repeat penalty, combo break-away, DI | ✅ | test 6 |
| Combat | Guard, high/low, parry, grab beats guard, directional throws, throw tech, clashes | ✅ | tests 7–8; clashes in renderer/feeds |
| Combat | Wall bounce, ground bounce, knockdown/getup rolls | ✅ | exercised in combos; no dedicated assertion |
| Canary | Counter → 0.35 s mini stop, no auto punish, cooldown, throw beats it | ✅ | test 9, screenshot 07 |
| Canary | LED scatter, per-target cap, lifetime, ownership | ✅ | test 10, screenshot 05 |
| Canary | Trombone toss + second-press slide, retrieval, recall | ✅ | test 11, screenshot 06 |
| Canary | Wire lasso latch/reel/release/miss, once per airtime, solid walls | ✅ | test 12, screenshot 08 |
| Time stop | Real room-local suspension, global clock, first damaging hit resumes once | ✅ | test 13, screenshot 09 |
| Time stop | Manual end, expiry, leave room, KO, simultaneous users, room cooldown | ✅ | test 14 |
| Time stop | Thrown objects hang and resume with momentum; one-hit token for prepared objects | ✅ | test 15 |
| Time stop | Carry/rescue allies, move furniture during stop | ✅ | carry test 8; grab works on frozen bodies |
| World | One continuous campus, 17 rooms, real stairs, ladders, roof hatch, fire escape | ✅ | screenshots 11–12, tour montage |
| World | Doors (F), dashing into doors is solid, slam doors both directions, 3-slam break | ✅ | test 16, screenshot 10 |
| World | Barricades with heavy props | ✅ | test 17 |
| World | Breakable window, skylight, floor patch; persistent | ✅ | test 21; state persists all match |
| World | Railings, gates, fences, partitions destructible | ❌ | Only doors, windows, skylights and the floor patch break |
| World | Props with mass, friction, restitution, materials, durability, debris cap, spills | ✅ | `sim.js`; soda/paint spills change friction |
| World | Rotation affecting collision | 🟡 | Rotating props use a rotated footprint in flight and settle to a quarter-turn footprint; not polygon contact |
| World | Freight lift with switches | ✅ | Robotics↔Classroom and Band↔Cafeteria |
| World | No starting prop blocks a door | ✅ | test 23 |
| CPU | Navigate whole campus (doors, stairs, ladders, lift, drops), steal/return/hunt/escort/defend, fight, specials, time stop, pings | ✅ | CPU match table |
| CPU | Never scoreless | 🟡 | 9/10 seeded matches had captures; one 4v4 ended 0–0 |
| Art | Original rig, 2 uniforms, authored poses for every state, smears, secondary hair motion | ✅ | screenshots |
| Art | Environment art for every room, facades, roofs, street | ✅ | tour montage |
| UI | Menu, school select, online/LAN lobby, practice tools, HUD, map, pause, settings, controls/remap, results/rematch | ✅ | screenshots |
| Audio | Synth SFX per event, generative music, ducking in time stop, independent volumes, mute | ✅ | no automated audio test; checked for errors only |
| Input | Keyboard ×2 remap, gamepad mapping, tap latching, buffering | 🟡 | Gamepad code path not tested on hardware |
| Input | Touch controls | ❌ | v0.6 had on-screen touch; not rebuilt |
| Net | Firebase rooms, WebRTC, relay fallback, invites, roster lock, rematch | 🟡 | Code ported unchanged from v0.6; **not run against live Firebase in this session** |
| Net | LAN server multi-client | ✅ | 8 real Chromium clients |
| Net | Latency/jitter/loss tolerance | ✅ | 120 ms / 30 ms / 5 % conditioned run |
| Net | Client prediction / rollback | 🟡 | Guests predict their own movement and attack animation and reconcile by replaying unacknowledged inputs; specials, grabs, doors and all hits are host-confirmed. Not rollback. |
| Net | Reconnect after disconnect | ❌ | A dropped guest cannot rejoin a locked room |
| Net | Background host tab keeps simulating | 🟡 | Worker timer drives the host when hidden; browsers may still throttle |
| Ship | Windows launchers, setup, uploader (with PUBLISH confirm) | 🟡 | Scripts adapted; not executed on Windows in this session |
