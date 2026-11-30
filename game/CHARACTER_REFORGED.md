# FightTab 1.2.0 — Character Reforged

Canary has been redrawn and re-animated from scratch as hand-authored pixel art, and characters now
physically carry objects in their hands, with a different grip, stance and gait for each kind of object.
Combat data, watch/counter rules, hitboxes, sounds, map geometry and the multiplayer layer are unchanged
(details below). The 1.1.0 Campus Reforged art and renderer are kept, and the exterior stairs/doors
reported hidden behind the school walls are fixed.

No generated images and no copied assets. Every pixel comes from code in this repository: hand-placed
head sprites, an original pose library, and an original rasteriser.

## How Canary is drawn now

| | |
| --- | --- |
| Skeleton | A compact 3D-angle rig (`docs/js/char-reforged.js`): pelvis height, lean, body yaw, hip/knee and shoulder/elbow angles. Bone lengths are fixed constants; nothing can stretch (a test checks every pose and every IK solve). Yaw projects the near/far limbs and swaps depth order, so turns and spins (roundhouse, aerial backfist) show her front or back honestly |
| Pixels | An integer rasteriser paints capsules, hull-filled torso and skirt cones and the twin tails straight into a buffer at the campus art scale (1 art pixel = 1.5 world units, same as the rooms). No anti-aliasing, no blur, no pixelation filter. Cels are cached and blitted pixel-snapped; facing left is an exact mirror |
| Head | Hand-placed pixel sprites (`docs/js/canary-art.js`): side profile with one eye (neutral, focused, hurt, smirk, KO), back of head (spins, ladder), front (turns). Rotated only in lossless quarter turns |
| Design | Compact cute proportions kept; blonde twin tails with ribbon ties in the school colour, one blue eye in profile, sailor collar and neck ribbon, pleated skirt over both legs, knee socks and loafers. Northfield navy, Suncrest orange/burgundy; the seat colour mark stays on the near sleeve |
| Timing | `docs/js/canary-anim.js`: every cel is chosen from simulation counters (state frame, move frame data, distance travelled). Anticipation cels share the startup, a one-tick smear sits on the last startup tick, the contact cel is shown exactly on the move's active ticks and held a few ticks into recovery, then authored follow-through and recovery cels. Hitstop and time stop freeze the pose automatically; no global frame-rate cap; simulation stays 60 Hz |
| Smears | One tick, drawn as the limb's real swept arc (sleeve or sock colour with a highlight edge), then normal anatomy returns |

### Coverage manifest
All 34 move ids (21 normals and the 13 auto-combo follow-ups) and every fighter state have authored cels; tests fail if any falls back.

- **Ground normals:** Jab, Shin Kick, Palm Up, Low Poke, Elbow Step, Hop Knee, Rising Elbow, Trip Sweep, Turning Kick (hip-driven roundhouse on a planted pivot, back turned at chamber, spin-out through the front view), Shoulder Charge (40° lunge), Launcher, Floor Slide.
- **Air normals:** Air Knee, Flip Tap, Toe Stomp, Air Kick, Scissor Flip, Dive Kick, Air Roundhouse, Overhead Flip, Heel Drop.
- **Auto-combo follow-ups (six routes):** Cross, Close Elbow, Snap Kick; Driving Knee, Rising Palm; Pivot Hook (stepping hook), Thrust Kick; Air Cross, Air Snap Kick; Air Elbow, Scissor Lift; Aerial Backfist (spinning), Axe Kick.
- **Locomotion:** idle with breathing and a smirk glance, 8-cel forward run (v1.0.15 gait kept: planted foot travels back, swing foot lifts forward, arms oppose), 8-cel walk (rev pace and heavy carries), brake, front-view turn, jump squat, rise, apex, fall, air-jump flip, landing, dash, air dash, ladder climb, door push.
- **Defence and reactions:** guard high and low, block stun, stagger (parried and clash), high and low hits, air hit, wall splat, four-cel tumble, knockdown, sit-up, getup, tucked-ball roll, back-step dodge, air dodge, KO.
- **Grabs:** grab windup, reach and whiff, holding a foe (hands take the collar via IK), being held, forward, up and down throws, object throw.
- **Specials:** LED scatter (gather, underhand windup, smear, release, follow-through), trombone toss (windup, lift, smear, release), counter (stance, success smirk), lasso (windup, throw, line, reel), manual time stop (watch raise, snap), watch rev (grip, pull and reset cycle with the cord between the hands, legs walking while moving).

### Gameplay untouched
`moves.js` is unchanged: startup, active and recovery frames, hitboxes (including the 1.0.13 shortened boxes), damage, knockback, cancels, auto-combo rules and the watch and counter values. Upward strikes were posed up and forward, so the hand sits inside the existing hitbox rather than the box being moved.

## Physical carrying (`docs/js/carry.js`)

Each liftable kind has its own profile, with hold position, grip points in the object's own space, held angle, stance and gait. Mass and existing movement penalties are not changed; the profile only decides pose and grip.

| Kind | Mass | Hold |
| --- | ---: | --- |
| ball, lacrosse | 1, 0.6 | relaxed one-hand cup at the waist, palm under the ball |
| can | 0.8 | one hand wrapped round the can, upright |
| paint | 1.2 | hangs from its wire handle beside the hip |
| book | 1 | cradled against the chest |
| tray | 1 | flat, both palms under the rim |
| cone | 1.5 | held by the neck, tipped forward |
| music stand | 2 | upright stem, hands spaced along it |
| easel | 4 | folded, shouldered behind her, board tipped back (drawn behind the body) |
| toolbox | 5 | by its handle, hanging beside the hip, body leaning away |
| trash can | 5 | both hands round rim and side, in front of the torso, leaning back, short steps |
| chair | 6 | backrest top and seat edge, legs angled away from the body |
| robot | 10 | cradled from underneath, knees bent, short steps |
| desk | 18 | both hands under the near rim, knees bent, weight back, shuffling walk |
| trombone | 5 | both hands on brace and slide (owner retrieval unchanged) |
| ally | fighter | piggyback: hips against her back, legs round her waist, an arm over her shoulder; her hands hook under the knees. The ally can still hop off with jump |

**How it is attached (authoritative, not render-only).** The simulation now places a carried prop every
tick from its profile (`FT.Carry.simStep`, called from `sim.js`). At pick-up the object starts where it lay
and travels in a straight line into the grip at a mass-dependent rate (heavier objects rise more slowly).
On a turn it swings across the body over a few ticks instead of teleporting. The offset is fixed-tick
deterministic math, and the host sends it to guests in the snapshot (`flip`, `cdx`, `cdy`). Guests draw
the object in the carrier's hands, even while their own movement is predicted. The renderer then bends
the arms with two-bone IK (fixed bone lengths) onto the grip points of the one real prop sprite.

Draw order is: far arm and body, then the object, then the near arm gripping it. The easel and the ally
go behind. Carried props are drawn once, by their carrier.

**Why authoritative.** The old overhead position was also authoritative, and drop or throw release
points depend on where the object is. Making the hands and the simulation agree is the only way the
object leaves from where the hands are. Releasing (drop, KO, banner pick-up) keeps the object at the
grip. A new deterministic clearance step pushes it out of walls, closed doors and breakables, towards the
carrier's centre line. Throw speed, spin, owner/team arming and personal-time rules are unchanged.

**Body.** While the object is still rising from the floor she crouches. Bulky, cradle and heavy carries
lean back with bent knees and use the short walk cycle. Light carries keep the normal run. Hands stay on
the grips while idle, walking, running, turning, jumping and during time stop. A test checks every kind,
both facings and the walk, run and air poses, within 2.5 world units.

## Tools and editable assets
- `docs/js/canary-art.js`, `docs/js/canary-anim.js`, `docs/js/carry.js`: the head pixels, every keyframe and timeline, and every carry profile, all as readable data.
- `docs/lab.html`, the Canary Animation Lab (open it from the local server): play/pause, single-cel stepping, stepped-versus-smooth comparison, 1×/½×/¼×/0.1× speed, facing, school, hitbox overlay and carry-object selection, using the real game modules.
- `tools/canary-sheets.cjs` and `tools/canary-sheet.py` build cel sheets from source; `tests/browser-gifs.cjs` and `tests/make-gifs.py` capture animated previews from the real game (paused loop, stepped tick by tick, so one-tick smears are visible); `tests/browser-carry.cjs` makes carry captures.

## Files changed outside the new modules
- `docs/js/sim.js`: carried props are placed by `FT.Carry.simStep` (the old overhead line is kept as a fallback), and leftover carry state is cleared on release.
- `docs/js/fighter.js`: drop and throw call `FT.Carry.release` and `FT.Carry.clear` (wall clearance). Nothing else changed.
- `docs/js/main.js`: the prop snapshot gains `flip`, `cdx` and `cdy` (stored-impact fields shifted by three), and settings default to and migrate once to the `reforged` style.
- `docs/js/render.js`: layered carry drawing, a single draw for carried props, the piggyback rider drawn with its carrier, mirrored carried props, turn and air-jump triggers, the world passed to the fighter renderer, and the facade fix (facades end at the real exterior walls; outdoor doors always drawn).
- `docs/js/pixcampus.js`: facade width matches the exterior wall.
- `docs/js/pixel.js` and `docs/js/ui.js`: the `reforged` style is the default; the older styles stay selectable.
- `docs/index.html` and `docs/js/util.js`: new scripts, cache keys `v=1.2.0`, edition `fighttab-1.2.0-character` (1.1.0 and 1.2.0 clients will not share a room).
- `tools/upload.ps1` and `UPLOAD_FIGHTTAB_1.2.0.bat`: 1.2.0 commit message; the `INCLUDE-AUDIO` gate is kept.

Not changed: `moves.js`, `audio.js`, `sample-bank.js`, `net.js`, `relay.js`, `input.js`, `config.js`, `campus.js`, `bot.js`, `hud.js`, `char-yomi.js`, Firebase configuration and rules.

## Known limitations
- Hit sparks, LED trails, lasso wire and time-stop overlays are still the 1.1.0 effect code, pixel-snapped but not hand-clustered.
- Throwing a foe and throwing an object reuse one release cel each, rather than per-object throw art.
- Tumble, flip and roll cels rotate the head sprite in quarter turns, so in-between angles snap.
- Carried objects do not collide while carried, as before, so a long object can poke into a wall until it is released, when it is cleared.
- Turn and air-jump-flip triggers are render-side timers (frozen with the fighter); every other cel comes from simulation ticks.
- The old styles (YOMI, cute and others) draw carried props in front of the fighter as before, without grips.
- No subjective human playtest. Online, LAN and Windows checks are listed in `TEST_RESULTS.md`.
- The supplied commercial sound samples are in the private ZIP only, and their redistribution rights are unverified.
