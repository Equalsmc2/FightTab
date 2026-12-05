# FightTab 1.21.1 — Vent follow-up QA

## Changed
- Crawl speed 2.3 -> 4.5 px/tick; acceleration .5 -> .9, deceleration .7 -> 1.1. Map crawl-time labels follow (about 2 s and 1 s).
- Ambush payoff: dropping out of a grate gives a 50-tick window; the first hit in it deals x1.3 damage and consumes the window (`applyHit`; `ambush` event). Host-authoritative; `ambushT` is not snapshotted.
- Crawl animation: continuous procedural gait (distance-driven phase, diagonal limb pairs, bob, shoulder twist, pitch sway, lifted head) replaces the eight stepped cels; blended from the rest pose by speed. Same approach as `inertialGait`.

## Verified
- 400/400 tests; new: gait continuity (largest per-1/96-cycle joint step < 4.5 deg), repeat after one stride length, smooth blend out of rest, ambush window expiry, bonus applied once.
- Chromium real keys: full route (F on rack, D crawl, F at far grate, drop to bathroom, hp 100) at the new speed, no page errors; slow-motion frame strip of the new gait in `review/layered-world-E/`.

## Not verified / limits
- Feel at full speed on real hardware; whether x1.3 and 50 ticks are the right ambush numbers (placeholders to tune by play). Stance hands and feet still slip a little relative to the floor (no per-limb pinning for hands), as in the run gait.
- Everything under 'Not verified' in FightTab_1.21.0_QA.md still applies (multiplayer, BAT, hardware FPS, hub visuals).
