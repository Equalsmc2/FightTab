# FightTab 1.21.0 — Layered World, Checkpoint D (final) QA

## Added in D
- Bot pursuit across layers: through the depth door into the bathroom, then the passage into the closet (and back); aggressive bots only; never into ducts. Bot in a duct still crawls to the nearest grate and exits.
- Camera: extra top room for layered rooms so the ceiling grate sits under the scoreboard row instead of behind it; low duct centred in its viewport.
- Campus map: hidden rooms/ducts drawn behind the main campus, toggle, vent routes with crawl times; F CLIMB / F DROP prompt (from the 1.20.2 follow-up).

## Verified
- 396/396 tests (`node --test tests/*.test.cjs`): 377 + 11 vents + 5 crawl anatomy + 3 bot pursuit. No existing test was weakened; two room-count constants were updated earlier for the added rooms.
- Both campus plans validate (`FT.Layers.validate`): match 25 rooms, 6 vents; hub 17 rooms, 4 layered, 3 vents.
- Sim performance: tools/perf/doorway-bench.cjs, 8 fighters x 1200 ticks, 1.19.89 baseline vs this build, 5 alternating runs: baseline 168-237 ms, new 147-281 ms (machine noise dominates; no regression detectable).
- Render performance: CDP TaskDuration over 5 s, Chromium software canvas 1280x720: baseline hall 8.3-8.9 ms/frame, new hall 8.8-10.0, bathroom 8.2-8.7, closet 7.5-8.9, duct 7.1-7.3; 60 fps (301 frames/5 s) in all.
- Chromium real keyboard: F onto the top rack, crawl with D, F at the far grate, drop to the bathroom (hp 100); two-player split-screen with P1 in the duct and P2 in the hall; map toggle by mouse.

## Not verified / limits
- Human animator review of the crawl/hoist poses; reach pose subtle at game scale.
- Live multiplayer (new states are in the snapshot list), Windows BAT, hardware FPS, low-power device runs, controller input.
- Hub-campus bathroom/closet/ducts visually; the hidden-map view click-to-ping.
- Bots never use vents themselves (by design) and never chase into ducts; a human in a duct is safe from bot pursuit until they drop out.
- First-pass `vent-duct`/`vent-grate-lit` art assets remain in the library unused (the art gate has no delete).
