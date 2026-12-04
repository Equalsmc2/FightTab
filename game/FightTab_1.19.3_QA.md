# FightTab 1.19.3 — Before the Bell (The Death of the Main Menu)

(1.19.1 = 1.19.0 + the proportion rescale and the working Clubroom described under "1.19.1 changes".)

## 1.19.3 changes (clarity pass: nothing confusing to look at or to do)
- **Always know where to go**: during the morning run the HUD shows an objective under the clock — `◂ Classroom 114 · 146 m`, `▾ Classroom 114 is downstairs` on the upper floor, `Sit at your desk` at the door — and the first 10 s show the five controls that matter.
- **Directory board in the Main Hall** (interactable, opens the School map): arrows to Gym, Class 114, stairs to Library / Robotics / Roof, Courtyard. The School map screen now also lists what lives where and labels the route.
- **Stairwell**: the level "1" numeral was hidden behind a structural column — both levels are now a navy plaque with a bitmap numeral clear of the columns; the "WALK KEEP RIGHT" notice no longer sits behind the staircase.
- **Courtyard**: the match campus's "HOME" banner pads (meaningless in the hub, and misleading next to a home route) are not drawn in the hub; the bot-match marker has an A-frame board to belong to.
- **Distant treetops** no longer float above the horizon (they now stand on the ground line).
- Tests 45/45; inter/match/play/lan clean. Screenshots `screenshots/aud_*.png`.

## 1.19.2 changes (environment beautification pass)
- **Floating roof light fixed**: the school-roof "light" anchor is now a `rooflight` — a real lamp post planted on the roof deck with a gooseneck arm, shaded head and light cone. The roof also gets potted shrubs and a bench.
- **Neighbourhood houses**: ridge caps now sit exactly on the roof apex (3 px, standable ledge matches the art); porch roofs are centred over each door with posts and a porch light; doors are fighter-height with number plates; the garage hoop is wall-mounted instead of floating; planter boxes sit on the ground.
- **Home facade rebuilt**: brick foundation with vents, clapboard, belt course, hip roof with chimney, a cross-gable over the living room with a round attic window, a dormer over the bedroom, five windows with shutters/sills/flower boxes, lanterns, downspouts, shrubs; a porch with flagstone landing, mat, bench and pots in front of the door.
- **Main Street**: traffic signal moved out of the dark alley onto the kerb, repainted with steel pole, hazard backplate and walk signal; street lamp no longer stands through the Laundry window.
- **Courtyard / trees**: sign monument and tables no longer overlap; campus trees get tapered limbs, root flare and bark instead of a floating flat bar.
- Tests 45/45, inter/match/play/lan scripts clean (0 console errors). Screenshots: `screenshots/f_*.png`, `m_*.png`.

## 1.19.1 changes
- **Everything in the house is now sized against the 72-unit fighters** (1 m is about 42 units). The 1.19.0 home had been painted at about twice that scale (bed ~250 units long, wardrobe ~5 fighters tall, 2480-unit-wide house).
  Bed 110 long / mattress 28 high, desk 70, wardrobe 56x96, nightstand 28, sofa 104, dining table 82, kitchen counter 190 long, fridge 78 tall, doors 100, floor-to-floor 240
  (a double jump is 246 high, a single jump 168, so ceilings never block a normal hop). The house shrank from 2480 to 1460 units wide, the route got shorter (autopilot 19 s -> 16.6 s)
  and the floor-hole shortcut/trap was removed. All furniture platforms, art, interactables, clocks, the alarm, wake hop and facade were re-laid out from one `FT.HubLayout` table.
  A new Node test pins these proportions.
- **Clubroom (Phase V) is real:** the Robotics Lab is dressed as the clubroom (couch, framed school map, chalkboard, cork noticeboard, bell, clipboard on the bench) and drives the *existing* lobby protocol.
  Registration sheet / club computer: host or join (online or LAN); inside a room they open the lobby (who is here, ready state, match options). Club bell: guests toggle ready, the host starts the match.
  Chalkboard: rules. School map: route list + shortcuts once you have made the bell. Noticeboard: split-screen versus (or the lobby when in a room). Couch: wait for the bell. Door: leave the room.
  Verified with two Chromium pages over the local LAN server: host -> join by code -> guest rings bell (ready) -> host rings bell -> both load the same match, no errors.
  The hub world is local-only while in a room (no snapshots are sent or applied from it); the match uses the normal network path.
- Fixed: hub actions and the bell no longer swap campuses in the middle of a sim step; EARLY threshold is 35 s; wake hop is smaller; pause works while in a room.

### Honest limits of the Clubroom
Other players are **not** shown as avatars in the clubroom (that needs a net-protocol addition); the lobby panel shows who is in. There is no live spectating (the couch just waits for the bell).
The school itself (hallway/classroom/gym, pre-existing match campus) keeps its original, larger-than-life proportions (halls ~516 tall, doors 124): they are shared with the match campus and changing them would change combat geometry.

## What changed
The title/main menu is gone. Boot drops you in a bedroom on the real engine. Pick your fighter from the bed (A/D, name shown softly,
last choice remembered), press Space to throw off the covers, and run bedroom → house → Linden Court → Main Street → school grounds →
hallways → Classroom 114 before the bell. A real-time timer (sim ticks, unaffected by time stop) starts when you get control; the
first bell is at 45 s, the final at 60 s. Early / on-time / late cards; personal best stored in `localStorage["fighttab.hub"]`;
lateness never locks anything. The FIGHTTAB — BEFORE THE BELL logo appears once per session in the neighbourhood while you keep control,
and music ("morning" mode: tempo and layers rise with urgency) is introduced at that moment.

### Menu function map (all verified in Chromium)
| Function | Where | Result |
|---|---|---|
| Character select | bed | A/D cycles, Space wakes |
| Settings | bedroom computer (F) | settings screen overlay |
| Controls | notebook | controls screen |
| Credits | yearbook (hall) | credits |
| Update history | newspaper | history (new screen) |
| Character mechanics | library | mechanics (new screen) |
| Training | gym | practice session |
| Free practice + tools | rooftop | practice with tools panel |
| Bot matches | courtyard | match setup → match → back to school |
| Multiplayer | Robotics Lab clubroom (sheet, computer, bell, noticeboard, chalkboard, map, couch, door) | host/join/ready/start through the existing lobby (see 1.19.1) |
Pause menu: Resume, Controls, Settings, Go straight to school (after one completed run), Back to bed, "I'm stuck" recovery, Classic menu.
`?classic` restores the old menu; `?room=`/`?lan` links still boot straight into online.

### Architecture
- `hub-world.js` — hub campus (`FT.CampusSet.use('hub'|'match')` swaps the shared `FT.campus` in place), `FT.HubLayout`, `FT.Segments`.
- `hub-art.js` — original pixel art for home, Linden Court, Main Street, ground kinds, dynamic bedding/clock/shade helpers.
- `hub.js` — `FT.Hub` (state machine sleep → wake → morning → free, interactables, NPC students, title, HUD, recovery) + `FT.HubInfo`.
- Renderer hooks (`hiddenIds, noLabels, bgArt, fgArt, worldOverlay, bias`), pixcampus `flush/evictRoom`, audio `morning` mode.
- Game.mode stays `"match"`; the hub is a practice-mode World. Match/practice/online code is untouched. Matches use the unmodified match campus.

## Testing (this build)
- Node: `node --test tests/*.test.cjs` → 45/45 pass (41 existing + 4 new in `tests/hub-world.test.cjs`).
- Chromium (Playwright, headless software canvas): boot, wake animation, full autopilot run to desk (19 s, "EARLY", new PB), title sequence,
  NPC students, segment streaming, all interactables above, 3 consecutive bot-match round trips (courtyard → match → back at school, x=4760,
  hub phase `free`, 1 fighter) with JS heap flat at 28 MB and zero console/page errors.
- Bug found and fixed by QA: hub actions that swapped campus/world ran inside a sim step and threw `blockers` errors; `Hub.run` now defers to the next task.
- **Bot-match crash investigation:** no crash reproduced in three rounds; heap/canvas counts stayed flat. The hub frees baked hub rooms on leave (`PixCampus.flush`),
  and match entry always restores the match campus first, so the hub cannot add to match memory. Treat the original crash as unreproduced, not proven fixed; the 64 MiB baked-room cache budget is the likely guard.
- Not verified: real-GPU 60 FPS, Windows BAT execution, live online play, Firebase, CTF in the new flow beyond the bot match above.

## Known limits / remaining work
- Clubroom has no avatars for other players and no spectating (see above). Real online (Firebase) was not testable here; LAN transport was.
- Existing school art still reads "WORTHFIELD" in places (pre-existing). Hallway/classroom set-dressing and gym/rooftop/library as richer destinations are minimal.
- No art/technical reforging pass (Phase VI) beyond the new original assets.
