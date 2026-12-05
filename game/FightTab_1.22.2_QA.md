# FightTab 1.22.2 — Harrison barrage fix + flurry animation

## Bug: only the first 3–4 pulses of a Harrison string connected
Cause (reproduced headless, 5L: 12 pulses -> 4 hits; 6L 10 -> 3; 2L 8 -> 3; 8L 10 -> 3): the "blitz" safety rule in `fighter.js` (`applyHit`/`resolveOne`) put the victim on a ~30-frame rest window after the 3rd pulse of the same string. Later pulses were consumed (contact ledger written) but dealt nothing, and the hitstun cap fell to 4 frames, shorter than the 3–5 frame pulse gap, so the defender dropped out of the string.
Fix: pulses of the same string (`a.id:atkSerial`) are exempt from the window; hitstun is held >= 7 between pulses; the window starts after the final pulse (or on the 3rd separate string, counted once per string). The victim's combo escape (Shift after 3 hits) is untouched.
Result: all 15 Harrison barrage moves land every pulse (5L 12/12, 6L 10/10, 2L 8/8, 8L 10/10, acL2 14/14, air strings too) with a target in range.
Tests: `blitz-combat`/`blitz-flow` previously asserted `hits<=3` for drive-bys (the old cap as spec) — now bounded by the move's pulse count; kinetic test updated (no rest mid-string) + new test that full strings land every pulse then rest. Suite: 425 passing.
Balance note: full strings now do their authored damage (5L about 14 total incl. finisher). If that is too strong, tune per-pulse `dmg` in `barrage()` (moves.js), not the contact rule.

## Animation: flurry reads as a rhythm
Before: each pulse switched strike style (straight/hook/straight/upper) and body height/lean every 3–5 frames -> flicker (lunge-crouch, stand, lunge). After (`kineticCel` in canary-anim.js): one style per string family, alternating sides, with a continuous eased hand-over between contacts so the striking arm retracts as the other extends; finisher keeps its follow-through/recovery. GIFs: `harrison_5L_before.gif` / `harrison_5L_after.gif`; contact sheets checked for 5L, 2L, 8L in the real in-game 2.5D render.
Not done / honest limits: only barrage strings were reworked (impulse moves like Rail Kick/Total Transfer untouched); judged from frames, not live feel; kick strings alternate legs by pose blend (foot anchors may still shift slightly); hit-confirm effects (sparks/audio per pulse) not reviewed; multiplayer untested.
