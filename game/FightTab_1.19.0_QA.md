# FightTab 1.19.0 — Before the Bell (The Death of the Main Menu)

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
| Multiplayer | Robotics Lab sheet / club computer / noticeboard | **interim**: opens the existing online host/join and versus screens (see limits) |
Pause menu: Resume, Controls, Settings, Go straight to school (after one completed run), Back to bed, "I'm stuck" recovery, Classic menu.
`?classic` restores the old menu; `?room=`/`?lan` links still boot straight into online.

### Architecture
- `hub-world.js` — hub campus (`FT.CampusSet.use('hub'|'match')` swaps the shared `FT.campus` in place), `FT.HubLayout`, `FT.Segments`.
- `hub-art.js` — original pixel art for home, Linden Court, Main Street, ground kinds, dynamic bedding/clock/shade helpers.
- `hub.js` — `FT.Hub` (state machine sleep → wake → morning → free, interactables, NPC students, title, HUD, recovery) + `FT.HubInfo`.
- Renderer hooks (`hiddenIds, noLabels, bgArt, fgArt, worldOverlay, bias`), pixcampus `flush/evictRoom`, audio `morning` mode.
- Game.mode stays `"match"`; the hub is a practice-mode World. Match/practice/online code is untouched. Matches use the unmodified match campus.

## Testing (this build)
- Node: `node --test tests/*.test.cjs` → 44/44 pass (41 existing + 3 new in `tests/hub-world.test.cjs`).
- Chromium (Playwright, headless software canvas): boot, wake animation, full autopilot run to desk (19 s, "EARLY", new PB), title sequence,
  NPC students, segment streaming, all interactables above, 3 consecutive bot-match round trips (courtyard → match → back at school, x=4760,
  hub phase `free`, 1 fighter) with JS heap flat at 28 MB and zero console/page errors.
- Bug found and fixed by QA: hub actions that swapped campus/world ran inside a sim step and threw `blockers` errors; `Hub.run` now defers to the next task.
- **Bot-match crash investigation:** no crash reproduced in three rounds; heap/canvas counts stayed flat. The hub frees baked hub rooms on leave (`PixCampus.flush`),
  and match entry always restores the match campus first, so the hub cannot add to match memory. Treat the original crash as unreproduced, not proven fixed; the 64 MiB baked-room cache budget is the likely guard.
- Not verified: real-GPU 60 FPS, Windows BAT execution, live online play, Firebase, CTF in the new flow beyond the bot match above.

## Known limits / remaining work
- Phase V (synchronized Clubroom: ready bell, spectate couch, map, rules chalkboard) is **not built**; interim Robotics Lab objects open the existing online/versus UIs.
- Upstairs floor hole acts as a slide shortcut/trap (falls to the kitchen); wake leap is long (~0.9 s); EARLY threshold 40 s may want 35 s.
- Existing school art still reads "WORTHFIELD" in places (pre-existing). Hallway/classroom set-dressing and gym/rooftop/library as richer destinations are minimal.
- No art/technical reforging pass (Phase VI) beyond the new original assets.
