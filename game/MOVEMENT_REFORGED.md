# v1.4.2 — Streamlined release

Removed the dedicated movement laboratory, its UI, standalone HTML and build script. Normal Practice and the separate animation viewer remain. No movement or combat tuning changed from v1.4.1. Prior lab references below are historical. Internal movement benchmarks and engine tests remain available.

---

# v1.4.1 — Weighted Momentum

Targeted movement retune of v1.4.0 based on player feedback that movement was too fast. New default: run 6.0, acceleration .40, braking .34, reversal .58, traction .10, air max 6.5, air acceleration .66, air braking .075, ground dash 10.0, air dash 11.0, dash retention .90. Jump heights and combat cancel rules unchanged. Prior Expressive Momentum is retained under `Expressive Momentum (1.4.0)` in the lab. Slide entry threshold is 64% of run speed (previously 68%) so early slide inputs still work with slower acceleration. Slide regression uses a longer traversal window to account for reduced speed.

Independent engine benchmark: max run 7.35 -> 6.0, run-up 10 -> 15 frames, reversal 6 -> 11 frames, coast 33.90 -> 49.98 px, dash carry 86% -> 90%. 171/171 automated tests passed including the new weighted-momentum regression and existing five-hit aerial pursuit, time stop, object physics, traversal and snapshot tests. Standalone movement lab rebuilt from shipping engine. Chromium navigation was blocked by environment administrator policy; no new hands-on, live multiplayer or Windows verification. No deployment.

---

## Prior release history

# FightTab 1.4.0 · Movement Reforged

Open **Movement lab** from the title screen, or open **FightTab-Movement-Lab.html** directly in a browser. The lab starts with Canary facing a dummy at striking distance. For a full match on Windows, extract the ZIP and run **PLAY_FIGHTTAB.bat**.

## Try the aerial combo

**Press W + J, release W, then tap J four more times.** The opener is Lift Palm. The next press sends Canary after the opponent with an air jab, followed by a rising knee, spinning kick and meteor kick. As of v1.5.8, only Up + Light begins pursuit. Standing neutral J keeps the four-hit ground chain. Forward J always uses the directional shin kick, regardless of running speed.

Every contact uses the regular hitbox and hurtbox checks. You can press slightly early, including during hitstop. The attacker gets a bounded velocity impulse for pursuit. A block, escape, interrupted attack, missed hit or expired window breaks the route. Medium and heavy attacks provide manual branches under the existing chain rules. Up + heavy remains the manual launcher. **Settings → Ground and aerial auto-combo assistance** switches off both forms of assistance and restores the ordinary up-light. Forward light stays directional with assistance on or off.

## Movement controls

| Action | Default keyboard input |
| --- | --- |
| Build speed or reverse | A or D. Release to coast, press the opposite direction to brake harder. |
| Short hop, full jump, double jump | Tap or hold Space. Press again in the air for the extra jump. |
| Dash jump | Hold a direction, tap left Shift, then jump. |
| Air dash or backdash | Tap left Shift with a direction. Dash opposite facing for a backdash. Neutral uses facing. |
| Fast fall | Tap S near the apex or during descent. Tap down after a confirmed aerial hit to cancel into fast fall. |
| Floor slide | Hold S with running speed. Release after clearing the obstruction, or jump when there is headroom. |
| Vault | Run into a low, settled desk or cart while holding W. |
| Wall slide and kick | Hold toward a wall while descending. Press Space to kick away. |
| Ledge grab and climb | Hold toward the lip and W near hand height. Keep W held to climb, tap Space to release upward, or press down or away to drop. |
| Gym rope or teammate net | Hold W at the rope or net. Jump with a direction to dismount. Nets also allow horizontal movement. |
| Drop through platform | S + Space on a one-way surface. |
| Landing roll | Press guard (U) near touchdown while moving horizontally after a hard fall. |
| Floor or wall tech | Tap U shortly before hitting the surface in hitstun. Direction steers the floor recovery. |
| Air recovery and throw | After tumble hitstun, use a recovery input with direction. I grabs within reach, then attack with direction to throw. The defender can tech with I. |

The release keeps the existing remapping and gamepad action names. The nets, wall kick, air dash and extra jump have distinct resource rules. A wall or net grab gives no air resources. A secure landing resets them. Falling or armed furniture cannot rearm a net on contact. Banner movement keeps the original 0.88 running multiplier and existing restrictions on aerial dashes. Carried props and allies retain their original weight classes.

## Movement laboratory

| Station | What to try |
| --- | --- |
| Combo practice | Stand, guard, tech, escape or CPU dummy. Try the same opening against a passive dummy and then against escape. |
| Empty hall | Compare starts, reversals, jump release heights and dash exits in the same clear stretch. |
| Gym course | Vault the desk, slide under it, ride the cart, climb the gym rope, or use the locker and bleachers to take a higher route. |

**Tuning** changes the active practice fighters immediately. **Reset** rebuilds the station with the selected settings and restores resources, props and the dummy. The optional dotted line shows the last 100 sampled positions. The readout shows the move/state, velocity, air jumps, dashes and last combo. **Save & export JSON** downloads the current physics values and stores your selection in the browser. **Load saved** restores that selection on the same origin. Local rivalry and hosted matches use the release configuration. The original preset reproduces the older basic movement measurements inside the updated game.

## Measured before and after

Measurements use the same 60 Hz input script in an empty hall. Speed is in world pixels per tick, distance in world pixels. Reversal counts ticks until velocity points the other way. Dash carry is exit speed divided by peak speed on a neutral horizontal air dash.

| Preset | Run speed | Ticks to run | Release stopping distance | Reversal ticks | Dash-jump takeoff speed | Air dash carry |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1.3.3 release / Original FightTab | 6.30 | 7 | 13.50 | 7 | 5.20 | 42% |
| Refined | 6.80 | 8 | 18.12 | 5 | 11.41 | 76% |
| Momentum-heavy | 8.20 | 14 | 76.00 | 6 | 12.15 | 94% |
| Snappy arcade | 7.50 | 5 | 8.10 | 3 | 11.08 | 68% |
| **Expressive Momentum** | **7.35** | **10** | **33.90** | **6** | **11.82** | **86%** |

Expressive Momentum gives a running player about one fighter-width of coast, preserves most of a dash through takeoff, and reverses within six ticks. The full jump rose from 139.80 to 168.00 pixels. The tap jump stayed close to its old height, changing from 67.92 to 69.40 pixels. Momentum-heavy remains available for comparison, with more than twice the release stopping distance.

## Final Canary configuration

| Setting | Value |
| --- | --- |
| Run / ground acceleration / release braking / opposing-input acceleration | 7.35 / 0.76 / 0.72 / 1.45 |
| Ground speed loss while holding the direction of excess speed | 0.14 per tick |
| Air steer target / acceleration / neutral drag | 7.35 / 0.82 / 0.095 |
| First jump / short hop / second jump / startup | −13.8 / −8.7 / −11.4 / 2 ticks |
| Rising / apex / falling gravity | 0.60 / 0.40 / 0.79 |
| Apex band / terminal fall / fast fall | absolute vertical speed below 1.9 / 13.4 / 17 |
| Ground dash / air dash | 12.4 for a 12-tick ground dash with taper / 12.6 for 11 ticks in the air |
| Air dash exit retention | 0.86 |
| Coyote time / jump buffer / dash buffer | 6 / 6 / 4 active ticks |
| Climb rate / wall slide limit / horizontal kick / vault height limit | 3.9 / 2.5 / 8.4 / 60 |
| Fighter mass / air jumps / air dashes / wall kicks | 15 / 1 / 1 / 1 per supported airtime |

## Architecture and changelog

- **Movement data.** Character profiles in `docs/js/moves.js` own speed, braking, mass, gravity, jumps, dashes, climbing, retention and cancel permissions. The ordered pursuit route references authored moves, each with its own timing, pose, hitbox and knockback. A future character can supply a different route and profile.
- **Fundamentals.** `fighter.js` handles grounded acceleration, overspeed, opposing input, variable jump height, apex gravity and touchdown. Hitstop pauses the input-buffer countdown. The near-ground jump buffer can carry a press across touchdown. Jumping out of a dash keeps the launch velocity.
- **Combat.** Light aerial attacks keep drift, medium can suspend descent, heavy can add thrust, and the directional dive kick keeps its downward motion. Airborne hits can branch to dash or jump when resources and cancel permissions allow. A fresh directional guard enables a floor or wall tech. Air-to-air grabs use the existing startup, reach and throw-tech window.
- **Campus.** The original 17-room geometry and navigation graph are retained. Both gyms now use their rope artwork as climbable fixtures. Locker tops and platform edges support ledge grabs and climbing. Grounded desks have a tabletop collision profile for low slides. Cart and desk riders inherit physical motion and jump-off velocity. Existing impact, ownership and personal-time logic still resolves the objects.
- **Character and camera.** Stepped vault, hang, mantle, slide, roll, kick, fast-fall and backdash poses use the existing pixel-art rig, face and hair system. Grounded gait responds to acceleration and braking. Camera lead blends facing and horizontal velocity, tracks vertical speed and biases toward a confirmed aerial opponent. Wall kicks reuse a restrained dust cue.
- **Bots.** Navigation and combat decisions use ordinary input masks for desk vaults, rope or net travel, ledge climbs, recovery and hit-confirmed pursuit. Higher difficulty can branch into a manual air-dash cancel. Flag-role planning and escort logic remain active.
- **Multiplayer.** The host owns the 60 Hz simulation, resources, hit confirmations and support collisions. Guest snapshots carry the new states, dash direction, grace timer, landing speed and relevant animation data. Movement prediction is limited around shared objects. The remote input queue preserves release/repress order when several input changes arrive together.
- **Tools and release.** `movement-lab.js` uses the normal World, keyboard/gamepad input, fight renderer and practice loop. The offline HTML bundles the same modules and sound assets. The versioned Windows uploader recognizes the new ZIP and retains the existing repository, Pages and audio-handling workflow.
- **Verification.** See `TEST_RESULTS.md` for the new tests, browser and multiplayer results, seeded match outcomes and remaining limitations.
