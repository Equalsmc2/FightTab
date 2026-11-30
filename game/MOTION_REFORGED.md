# FightTab 1.5.0 — Motion Reforged

This is an animation overhaul on top of 1.4.2 Weighted Momentum. Canary's movement, traversal, aerial
combat and object handling now read through her body: weight shifts, planted feet, real contact with
walls, ledges, desks, ropes and nets, and authored transitions between actions.

**Gameplay is unchanged, and proven so.** `tests/sim-fingerprint.test.cjs` runs identical scripted input
(movement, jumps, dashes, auto-combos, grabs, carries, a net, a watch rev, a time stop and an LED volley)
through the authoritative `World` on three seeds. The result matches the fingerprint recorded from the
untouched 1.4.2 build. `moves.js`, `sim.js`, `fighter.js`, `campus.js`, `bot.js`, `net.js`, `relay.js`,
`config.js`, the snapshot protocol and the network edition are unchanged, so 1.4.2 and 1.5.0 clients can
share a room.

**Kept exactly:**
- the approved E2 face: head grids, pivots, palette and uniforms, checked against a hash taken from 1.4.2
- the 41 approved reference cels, pixel-identical (`tests/canary-face.test.cjs`)
- fixed bone lengths
- the 60 Hz simulation
- the stepped look
- the living-hair solver
- the weighted-momentum tuning

No generated images. Every new pose is an authored keyframe in code.

## Audit of 1.4.2 (what was wrong)
| Area | Problem found |
| --- | --- |
| Run | The stance foot slid: the cycle advanced every 112 world units while the authored poses only move the foot about 81, so each planted foot drifted forward at full body speed. Footsteps used a separate 56-unit counter, unrelated to the drawn feet. |
| Start / stop | Moving from rest jumped straight to a full-speed run cel (plus a +7° lean). There was no coasting or settle. Braking was one pose. A reversal drew her facing the new direction while she was still sliding the old way. |
| Air | Rise, apex and fall only. There was no short-hop, running-jump or dash-jump identity. A double jump was a spin. Fast fall was one pose. Every air dash used the same pose (or the backdash pose), whatever its direction. There was no air braking. |
| Traversal | Slide, vault, ledge, mantle and wall slide were each one static pose. Wall kick reused the vault pose. Landing roll reused the dodge-roll cels. Ledge and wall poses had no contact with the actual surface. |
| Climbing | The climb indexer only searched campus ladders, so gym ropes (which live in `world.climbs`) fell back to a time-based cycle. Nets used the vertical ladder cycle in every direction. |
| Specials | The net special reused two inline poses and kept the old lasso code path. Entanglement was one pose. The counter jumped from its window to idle after 8 ticks, so the 24-tick whiff recovery was invisible. |
| Pursuit | The five-hit aerial pursuit reused older animations (rising palm, air cross, air knee, air roundhouse, axe kick). |
| Reactions | Every airborne hit used one pose, whether she was launched up or spiked down. |
| Throws | Every object throw used one pose, whether a can or a desk. |

## What changed
### Ground movement (weighted momentum made visible)
- **Acceleration:** a push-off cel (weight forward, driving off the back foot), then a first step, then the jog band, opening into the approved run at 62% of top speed. Lean follows acceleration.
- **Run:** speed bands (jog uses a shorter stride, less lean and lower arms; run is the approved 1.0.15 gait, unchanged). Planted feet: during each held cel the stance foot is pinned to the floor with fixed-length leg IK while the body keeps moving smoothly. The cycle is 100 world units (run) and 76 (jog). A fully planted cycle would be 81, which reads as frantic at this rig's scale, so the foot is pinned in proportion: stance slip falls from 100% of body speed to about 45%, and cel changes never snap. Push-off cels are toe-off.
- **Coasting** (no input): stride relaxes, lean drops back, the arms settle, then a settle cel brings the feet under her.
- **Braking** against the motion: a heel-planted brake. Above 80% speed it becomes an **emergency skid**: low, front heel driven forward, leaning hard back, skirt flaring. Both are drawn facing the travel direction, a presentation-only facing that never touches hitboxes or input. As velocity crosses zero, a **pivot** turns through the front view, then push-off in the new direction. Controls are not delayed: the simulation turns instantly as before.
- **Walks:** the rev walk is a careful short-step cycle with both hands on the watch. Bulky and heavy carries and the piggyback use a bent-knee shuffle.
- **Footsteps** now play on the drawn foot contacts (two per gait cycle, none while braking or airborne), for the local fighter in each viewport.

### Air
- Running jump squat. Separate rises for a **standing jump** (tuck), **short hop** (released early), **running jump** (split stride) and **dash jump** (long-jump reach). A running apex keeps the legs cycling. A long fall braces for landing.
- **Double jump:** a kick-off cel (stepping down on the air, arms up) then a forward tuck flip.
- **Fast fall:** a snap cel (stomp down) then the committed plummet.
- **Air dash** follows the replicated dash direction relative to facing: forward, up, down, up-forward, down-forward, up-back, down-back and backdash. Each has a 2-tick burst cel and a 2-tick exit cel.
- **Air braking:** pressing against horizontal momentum leans her back with her legs forward.
- **Landings:** soft (under 7 px/tick) is a light knee bend; hard (over 10) is a deep absorb.

### Traversal (contact-aware)
- **Wall slide:** drawn facing the wall, near hand and foot planted on the real wall face (IK), hair streaming up.
- **Wall kick:** the push cel extends the legs back against the wall, then a turning tuck. It no longer reuses the vault pose.
- **Ledge:** a reach cel, then a hang with both hands IK'd onto the real lip and the body under the grip, with a slow sway.
- **Mantle:** phases chosen from her actual height against the lip. Pull (hands on the lip), chest over, knee up (near foot placed on the top surface), then rise.
- **Vault:** hand plant (hands IK'd to the obstacle top), tucked swing over, then release into landing.
- **Floor slide:** a feet-first traversal slide (drop, slide, stabilise, recover into stand or run), distinct from the 2H slide kick.
- **Landing roll and floor tech:** impact absorb, shoulder contact, roll (floor-fitted so it rolls over the contact point), rise.
- **Wall tech:** push off the wall. **Air tech:** recovery flips into a guard-ready airborne pose. **Knockback recovery:** guard-ready.
- The lip, wall and obstacle are found from campus geometry and replicated positions (`FT.AnimCore.ledgeFor`, `wallFor`, `obstacleFor`), so guests pose identically without new snapshot fields.

### Climbing and the gym net
- Ladders keep the approved 8-cel rung cycle.
- Ropes now find their fixture, so the cycle is distance-driven. Both hands stack on the single line, with the feet wrapped close.
- Net climbing uses the vertical cycle, and moving sideways switches to a traverse cycle (hands on one knot row, alternating lateral reach).
- Catching a ladder, rope or net plays a catch cel; jumping off plays a push-off cel.
- **Net special:** retrieve the bundled rope net from her back (a pixel rope bundle in her hand), lift it overhead, a one-tick unfold smear, release with both arms forward as the simulation unfolds the net, follow-through, then back to stance. The lasso visuals are retired from the default art.
- **Entanglement:** three struggle cels with ropes drawn over the arms and body, alternating faster as the victim mashes. Breaking free plays an escape burst.

### Aerial pursuit showcase (frame data unchanged)
Each hit has its own timeline (anticipation, one-tick smear, contact exactly on the active ticks, held contact, follow-through):
1. **Lift Palm:** crouch load, rising palm extending the whole body onto her toes, then looking up at the launched foe.
2. **Pursuit Jab:** a forward-leaning chase into a fully stretched jab.
3. **Rising Knee:** the knee drives up while the arms pull down and the body arches back.
4. **Spinning Kick:** chamber with her back turned, held contact, then a spin through the front view into a tuck that flows into the meteor wind-up.
5. **Meteor Kick:** a tucked turn, heel raised over her head, a downward smear, then a body-angled slam pose.

**Opponent reactions:** an airborne hit moving up fast shows a launched arch, one moving down fast shows a head-first spike, otherwise the existing air-hit and tumble cels. It is still the real combat route: interruptible and branchable exactly as before.

### Objects, specials and secondary motion
- **Object throws** by the thrown object's real mass: a light (2 or less) one-hand toss; a medium two-hand chest push; a heavy (8 or more) overhead heave with a step. Up and down throws keep their poses. The object leaves from its real release position (unchanged simulation).
- **Counter:** drop into stance, a coiled readable tell (watch hand raised) over the 10 vulnerable startup ticks, the guard-catch pose for exactly the 12 active ticks, the success snap, then a visible 12-tick over-extended whiff and a settle (24 recovery ticks).
- **Skirt:** a restrained flare while falling (0–4 px) and during skids. Twin tails keep the shared living-hair solver, driven by the new root motion.

## Animation architecture for future characters
`docs/js/anim-core.js` is character-agnostic. A character registers its data and a selector:

```js
FT.AnimCore.register("newchar", {
  pose(f, o),            // final pose for the renderer (call AnimCore helpers inside)
  celFor(f, o),          // { pose, name, phase } — phase: anticipation | smear | contact | hold | recovery
  stepLength(f, a),      // world distance between foot contacts of the gait being drawn (drives footsteps)
  states, moves, pursuit, cycles: { run, jog, walk, ... }, poses
});
```

The core provides:
- `track(a, f, dt)`: motion context kept by the renderer per fighter and viewport. It holds the movement phase (start, run, coast or brake), brake strength, pivot timer, takeoff kind (stand, run, dash or vault), landing power, fast-fall time, transition timers (recovery, mount, dismount, escape) and footstep events. It is updated only on unfrozen, non-hitstop frames, so hitstop, time stop and the resume hold freeze it. It is derived only from replicated fighter data.
- `motion(f, a)`: speed, fraction of run speed, input direction, phase, rising or falling.
- `share()` and `attackCel()`: weighted held cels, plus an attack timeline that pins contact to `[s, s+a)` with a one-tick smear on `s-1`.
- `cycle(dist, len, n)`: a distance-driven gait index plus the distance travelled inside the cel, used for planted feet.
- `ledgeFor`, `wallFor`, `obstacleFor` and `toRig`: geometry contact targets computed from positions.

The renderer (`char-reforged.js`) takes a character's proportions from its skeleton constants and honours these pose fields:
- `plant` (stance-foot pinning) and `feet` (leg IK targets)
- `reach` (arm IK targets)
- `climbGrip` with `hz` and `fz` lateral offsets
- `faceOverride` (presentation-only facing)
- `fit` and `flat` (floor fitting), `point` (pointed feet), `smear` (one-tick swept arc)
- `bundle` and `ropes`

Hair uses the shared `hair-physics.js` registry, carrying uses `carry.js` profiles, and combo routes come from the character's `moves.js` profile.

## Coverage manifest
| Group | Cels |
| --- | --- |
| Idle / turn | ready, breathe, look; turn (front view) |
| Start / run | push, firstStep; jog ×8, run ×8 with a planted stance foot; accelerate lean; coast ×8, settle |
| Stop / reverse | brake, skid (emergency), pivot, pivot2 |
| Walk | walk ×8, rev walk ×8, carry shuffle ×8 |
| Jump | squat, squatRun, hop, rise (stand), riseRun, riseDash, apex, apexRun, fall, fallBrace |
| Air resources | kickoff + flip ×3 (double jump), stompSnap + plummet (fast fall), airBrake |
| Air dash | dashBurst, forward, up, down, up-forward, down-forward, up-back, down-back, backdash, dashEnd |
| Land | landSoft, land, landHard, crouch |
| Wall | wallSlide (hand and foot IK on the wall), wallKick, wallKickTuck |
| Ledge | ledgeReach, ledgeHang, ledgeSway (hands IK on the lip); mantlePull, mantleChest, mantleKnee (foot on the top), mantleRise |
| Vault | vaultPlant (hands IK on the obstacle), vaultOver, vaultRelease |
| Slide | slideDrop, slideRun, slideSlow, slideRecover |
| Roll / tech | rollAbsorb, shoulder contact, roll, rollRise; wallTech, airReady; tech flips |
| Climb | ladder ×8, rope ×8 (stacked hands), net climb ×8, net traverse ×4, climbCatch, climbPush |
| Net special | netReach (bundle), netLoad, netSmear, netRelease, netFollow, ready |
| Entangled | tangle1–3 (ropes), netBurst |
| Reactions | hitHigh, hitHold, hitLow, hitAir, launched, spiked, wall, tumble ×4, down, sitUp, getup, KO |
| Pursuit | liftPalm, flightJab, flightKnee, flightSpin, flightMeteor (2–3 anticipation, smear, contact, 1–3 follow-through each) |
| Throws | tossLight + follow, pushThrow + follow, heave + follow, throwUp, throwDown, throwF (foe/flag) |
| Counter | counterDrop, counterWind (tell), counter, counterSnap (success), counterWhiff, settle |
| Unchanged and approved | all 34 normal and auto-combo timelines, LED, trombone toss, watch rev and stop, guard, grabs, carries |

Sheets: `screenshots/motion/cels_motion_reforged.png` (all 96 new poses) and `screenshots/motion/cels_aerial_pursuit.png`.

## Files changed
- **New:** `docs/js/anim-core.js`, `MOTION_REFORGED.md`, and the tests and tools `tests/motion-reforged-anim.test.cjs`, `tests/sim-fingerprint.cjs` and `.test.cjs`, `tests/browser-motion.cjs`, `tests/motion-sheet.py`, `tests/side-by-side.py`.
- **Animation:** `docs/js/canary-anim.js` (new sets and selector; approved keyframes and the attack library byte-identical) and `docs/js/char-reforged.js` (leg IK, planted feet, facing override, climb lateral grips, net bundle and rope art, finer leg IK).
- **Integration:** `docs/js/render.js` (calls `AnimCore.track`, footsteps for the local fighter) and `docs/js/audio.js` (a `footstep()` entry point; the distance counter is skipped while animation drives steps).
- **Release:** `docs/index.html` and `docs/lab.html` (`anim-core.js`, cache keys `v=1.5.0`), `docs/js/util.js` (version 1.5.0; edition unchanged), `tests/load.cjs`, `tools/canary-sheets.cjs` (motion mode), `tests/make-gifs.py` (half speed), `UPLOAD_FIGHTTAB_1.5.0.bat`, `tools/upload.ps1` (commit message).

## Known limitations and unverified behaviour
- **Planted feet are partial by design** (about 45% stance slip against 100% before) so the run doesn't look frantic at this rig's scale. Push-off cels are toe-off and can still slip.
- **Mantle:** the knee-up phase places the near foot on the top surface. The far leg hangs past the edge, and while she steps over it can read as slightly lifted.
- **Nets:** hands follow travel-driven cycles, not the exact knot intersections. Ladder rungs and the rope line are matched; net knots are approximate.
- **Not newly authored** (existing cels kept): air throws, flag carrying and throwing, the trombone slide stroke and push reactions, the watch-rev upper body, the time-stop activation gesture, and LED scatter. The LED release already coincides with the spawn tick. Balancing on moving furniture uses the normal stand and run cels.
- **Hair** gets no extra event impulses; it responds through its physics to the new root motion. The new pose sets have no cloth beyond the restrained skirt flare.
- **Presentation timers** (pivot, double-jump flip, transition timers) live in the renderer and run on frames. They freeze with the fighter, but on a guest they start when the replicated state change arrives, so up to one snapshot late.
- **Ledge, wall and obstacle detection** on guests uses campus geometry and positions. With unusual stacked props it may pick a different lip from the host's internal record (visual only).
- **Testing:** no human play-feel review, live internet or LAN session, Windows uploader run, or real-GPU performance measurement was performed. See `TEST_RESULTS.md`.
