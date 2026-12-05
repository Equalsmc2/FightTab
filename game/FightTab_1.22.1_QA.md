# FightTab 1.22.1 — Vent/crawl sound pass, transition review, hub audit

## 1. Sound (placeholders, external packs)
New short mp3s in `docs/audio/` (credited in `audio/sources.json`, `status: placeholder`; all external assets are to be replaced with the owner's own before any release):
- `crawl-1/2/3` (MBTL Move_WalkShoes, BBCF cloth_a, UNIB FootStep_ShoesA) — crawl contacts
- `vent-grab` (UNIB se_grab), `vent-cloth` (BBCF cloth_b), `vent-clank` (MBTL Cmn_Clank), `vent-drop` (UNIB BoundMetal), `ambush-heavy` (UNIB BoundHeavy)
Wiring: `canary-anim.js stepLength` returns `CRAWL_LEN/2` for `crawl` (contacts on the planted diagonal pairs, u=0 and .5); `render.js` passes `'crawl'` to `Audio.footstep(kind)`; `audio.js` handles `ventstart` (grab, then cloth after VENT_REACH on the way up / clank on the way down), `ventpass` (clank up, drop down), `ventdeny`, `ambush`.
Live check (headless Chromium, crawl at CRAWL_SPEED): 26 crawl footsteps in 3 s, ~115 ms apart, no console errors. **Not verified: how it sounds** — I cannot listen; levels (.12 step, .2–.4 events) are by-number guesses. Tests: `tests/crawl-sound.test.cjs`; full suite 424 passing.

## 2. Transition review (reach → hoist → crawl → hang → drop)
Captured 145 slow-motion frames in the real 2.5D render (`vent_transition.gif`). Sequence plays: stand on shelf → reach/hoist (state `vent`, y −2700) → `crawl` in duct (y −3600) → hang → `air` drop with y easing back (−2774 … −2721). No console errors. Observations: the layer swap shows a short crossfade and a camera re-frame at the hoist→crawl step (intended depth transition, but the biggest visual discontinuity left); the crawl-in-place check with a synthetic key press did not move the fighter in this run (input focus in the harness), so the crawl↔stand transition was not re-reviewed this round. No pose pops were seen in the sampled frames, but 1 frame in 6 was logged numerically, not all.

## 3. Hub / clubroom audit (read-only)
Built: `hub-world.js` (230 lines: Linden Court, Home with bedroom upstairs, house, neighbourhood, Main Street via `FT.HubLayout`/`FT.Segments`), `hub-art.js` (600, original pixel art for those), `hub.js` (470, `FT.Hub`: HUD objective, interactables = menu functions, `Hub.run` defers campus swap). The game is the menu: wake in bedroom, run the route. **Not found in code: any "clubroom".** Nothing links the hub to the layered world (no layers/vents in the hub campus). Hub art predates the 1.21.x rig rule; whether it uses legacy sprites needs a visual pass before planning.

## Known unverified
Live multiplayer of crawl/vent; hardware FPS; volumeRig flat-hand path; sound quality by ear; hub-campus layer visuals; ambush numbers are placeholders.
