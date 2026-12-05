# FightTab 1.22.0 — merge QA (layered world 1.21.2 + momentum line 1.19.90-1.19.93)

Method: three-way merge. Base = 1.19.89 (the package both lines started from), ours = layered-world 1.21.2, theirs = the uploaded 1.19.93 package (which contains 1.19.90 door polish, 1.19.91 elastic space, 1.19.92 momentum sources, 1.19.93 momentum articulation).

Result by file
- Taken from theirs (we never touched them): audio.js, supernatural.js, ui.js, hub.js, sample-bank.js, 5 existing tests, 2 new mp3 accents, all new tests/tools/review/QA files (43 new files).
- Auto-merged without conflict (both sides changed): canary-anim.js, fighter.js, sim.js, render.js, hud.js, main.js, pixcampus.js.
- Hand-resolved: campus.js, tests/universal-doors.test.cjs, util.js + index.html (version), README/AGENTS/CONTINUATION (both histories kept, new 1.22.0 header).

Features kept (verified by line audit): every added line of the uploaded 1.19.93 patch is present in the merged tree except the two version strings; every line our side added versus the base is present except the old hall-door lines replaced below and the version strings.

The one real integration decision
1.19.90 moved each bathroom entrance from the hall to beneath the return-stair landing (door in the stairwell at stair.x0+510 / stair.x1-510). The layered world keeps every interior depth-aligned behind its host room. Merged result: the bathroom portal is hosted by the stairwell, the stack stays aligned (bathroom x0 = entrance - 150, closet and ducts follow). Consequences, all intentional and visible:
- Interior stack positions moved: school 0 closet 2200-2800, bathroom 2800-3700 (was 1180-2680); school 1 mirrored accordingly.
- The exit-only "hall" grate (vent 2/5) now drops into the stairwell beside the landing (x 3130 / 9450) instead of into the hall; the fighter lands on the upper walkway. This changes where the ambush drop lands for that route.
- Hidden-room map positions follow the new host.

Tests: 421/421 (402 ours incl. layers/vents/crawl + 19 from the momentum line). universal-doors: took 1.19.90's door-recovery tests (shared slam timer), kept our DEPTH_REACH/DEPTH_WALK entry test.
Browser (Chromium): version 1.22.0-layered-momentum, F at the stairwell restroom door lands in the bathroom (room 17), vent 2 drop lands in the stairwell, no console errors. Screenshots in game/merge-1.22.0/.
Not checked: the momentum features themselves in play (relying on their 19 tests and their own review captures), bots routing through the relocated door beyond the existing bot-pursuit tests, hardware FPS, live multiplayer.

