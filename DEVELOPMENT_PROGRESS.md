# Development progress and where to resume

Branch: `claude/epic-volta-io05gh` in `Equalsmc2/FightTab`. The new game lives in `game/`; the live site (`main`, `/docs`) and the repository root are untouched.

## Done
- Complete rebuild as one continuous physical campus (17 rooms) with doors, slam doors, stairs, ladders, lift, breakables, barricades, props/materials/spills.
- Canary: movement, 24 normals, cancels, guard/parry/grab/throws, four specials, full and mini time stop with the one-hit rule, multi-Canary rules.
- School Rivalry rules, results/rematch, independent CPUs, practice lab, local split-screen.
- Original code-drawn art (character rig with two uniforms, every room, facades, roofs, street), HUD, menus, synthesized audio and music.
- Online: v0.6.0 Firebase/WebRTC/relay/LAN room layer ported; host-authoritative protocol with per-guest snapshots and fog of war; LAN verified with 8 real browser clients and a conditioned network.
- 28 automated tests, CPU match runner, browser screenshot/perf/LAN scripts, screenshots.

## Before going live (needs the owner's approval)
1. Play a real online test between two households: open `game/docs/index.html` from a test host (for example serve `game/docs` locally or push this branch to a test Pages site) → Play Online → Create room → join from another network. No Firebase rules change is needed (same `fighttab_rooms_v2` collection and rules; v0.6 and 1.0 clients reject each other by edition).
2. If satisfied, deploy: either merge this branch so `game/` replaces the root package, or run `game/UPLOAD_FIGHTTAB.bat` (type PUBLISH) from an extracted copy of `game/`. That overwrites `main:/docs` and makes 1.0 the live game. Old v0.6 files in `docs/` that 1.0 no longer loads are left in place (harmless).
3. Tell friends to reload; mixed versions cannot share a room.

## Known limitations (prioritized)
1. **No live Firebase / internet test yet** (see above).
2. **Prediction is partial.** Guests predict their own movement and attack animation (reconciled each snapshot); hits, specials, grabs, doors and time stop still wait for the host (about one round trip). Other players are shown from 20 Hz snapshots with smoothing. Relayed guests (Firestore relay or LAN server) share one snapshot without per-guest fog of war.
3. **CPU matches occasionally end 0–0** (1 of 10 seeds) and rarely reach three captures. Next: carrier escorts that body-block, defenders that stay home, smarter pick-up timing.
4. **No reconnect** for dropped guests; host leaving ends the room (as in v0.6).
5. **Relay fallback is slow** (~4 updates/s shared Firestore document) and costs Firestore writes: about 4 writes/s for the host plus ~6/s per relayed guest while a match runs. Direct WebRTC uses no Firestore writes after setup. Without a TURN service some strict NATs will fall back to the relay. A TURN service would need a paid or self-hosted provider; not added.
6. **Host trust:** the host's browser decides everything; a modified host can cheat. Guests cannot (inputs are validated and rate-limited).
7. Rotation physics are simplified (quarter-turn footprints), no destructible railings/gates/fences, no touch controls, gamepads untested on hardware, Windows launchers untested on Windows.
8. Art: single fighter rig (no frame-by-frame sprite sheets), Suncrest geometry mirrors Northfield (dressing differs), music is a simple generative loop.

## Where to resume
- Feel/balance: `docs/js/moves.js` (frames, boxes, damage) and the top of `docs/js/sim.js`.
- Map: `docs/js/campus.js` (`N` layout constants; everything is relative to them, Suncrest is mirrored).
- CPU: `docs/js/bot.js` (`chooseGoal`, `shouldFight`, `fight`).
- Net: `docs/js/main.js` (protocol: `hostBroadcast`, `snapFor`, `applySnap`, `acceptInput`).
- Run `node --test` and `node tests/match-run.cjs 6 3` after changes; `node tests/browser-screens.cjs` to refresh screenshots.
