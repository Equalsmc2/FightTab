# 1.61.0 — Embodied Information

A branch of Kinetic Materialism: *don't tell the player what is happening if you can make them perceive it.* Hierarchy: the game itself > world-attached information > contextual screen information > permanent HUD. Implemented in `docs/js/embodied.js` (`FT.Embodied`); presentation only, no simulation, balance, input, timing or networking changes. Firebase config/rules, feedback storage, Creator Engine, Non-Cannon (1.60.0 atmosphere, slime bubble and counter) are untouched.

## HUD modes (Settings → HUD; persisted as `settings.hudMode`)
- **Embodied** (default): world-integrated information, compact personal readout, living CTF bar.
- **Hybrid**: the same world-integrated information PLUS the conventional fixed panels.
- **Classic**: the previous HUD, untouched (`FT.Embodied.active()` is false; all legacy paths run).
- Also: **HUD scale** (0.8–1.4, scales the fixed screen HUD), **Reduce interface motion** (also honours the OS `prefers-reduced-motion`): springs, wakes, pulses, sway and rolling numbers become immediate.

## HUD audit (what happened to each indicator)
| Indicator | Decision | Embodied form |
|---|---|---|
| Large player card (portrait, name, area, hp bar, ability tiles) | Integrated + reduced | 168 px personal strip: seat, 10 hp segments, rolling hp number, one character line. Ability tiles removed: gameplay and world instruments communicate them. Top-left on touch devices so it never meets the controls. |
| Pip bar under the name tag | Integrated | Segmented health at the feet (emerges on damage, recedes; always visible when ≤35%; ghost segments show what was just lost; press-and-recover on hit). Team 1 uses slanted segments (shape, not just colour). |
| Canary STOP/BANK tile | Integrated | Clockwork dial next to her (see Phase 2) + one text line in the strip. |
| Janny sticky-pair panel, 8 paper icons | Integrated | Paper fan wheel, thread between a note and its twin, pair count in the strip. |
| Harrison capture/release panel | Integrated | Spatial tension, brackets, glass cracks, dispersion streak; the existing projection timing cue and above-head bank pill are unchanged and remain primary. |
| Teammate list | Retained | Off-screen allies' location and health is essential information. |
| Scoreboard + banner status strips + objective line | Replaced (embodied) / kept (hybrid, classic) | Compact CTF bar: timer, first-to, rolling scores, cloth flags tethered to team anchors. |
| Interaction hints (F LIFT, vent) | Attached to objects | Prompt grows out of the exact object that interact would use. |
| Off-screen item badges | Redesigned | Directional-force trackers (see Phase 3). |
| Combo cue, mash-to-escape, flag carry/throw reminder | Retained, contextual | Appear only while relevant; key names come from the player's mapping. |

## Phase 1 — world-attached information
- `FT.Fighter.interactCandidate(w,f)`: a read-only mirror of the real interact path (carry → enemy grab → pickup → ally carry → door) in the same precedence, reusing `canPickupProp`, `pickupReachable`, `canCarryAlly`, `BackgroundDoors.near`. The prompt appears only when it returns pickup/ally/door; it never mutates state. A unit test proves pressing interact lifts exactly the highlighted object for all three characters.
- Prompt uses the player's configured mapping (`FT.Input.keys()`, keyboard 1/2, gamepad glyph) and a "Use" touch glyph on touch devices. It grows out of the object, tethers to it, and glides to the next object instead of restarting (warm-tooltip behaviour).
- Numbers (hp, score, speed, charge) move continuously (`roll`/`num`): compression while changing, settling exactly on the true value.
- Not covered: cushion take-off prompts (`takeCushion` decides internally; kept silent rather than guessing), enemy-grab prompts (deliberately not shown during fights).

## Phase 2 — character interfaces
- **Canary (clockwork, time, light).** Dial beside her: 12 tick segments that light as time is stored, a hand with a short comet trail, a restrained golden temporal arc, a precise seconds reading, a mechanical overshoot-and-settle click plus ring when stored time becomes usable (also an SND01 cue). While any stop is active the dial's ambient motion halts completely. Stored charge is shown only to the owner; an active stop is public and shown to everyone. Placed next to her rather than on the wristwatch so it stays legible at gameplay scale.
- **Janny (paper, adhesion, relationships).** The existing wheel is the same selection system (no second one): notes fan out from a shared pivot as it opens, the chosen note peels outward with a larger folded corner, and the thread between a note and its twin is a sagging tension curve with a travelling bead. When a pair reunites, the paper folds shut at its location. Eight distinct ink marks (dot, bars, slash, cross, ring, triangle, diamond, zigzag) make the eight colours distinguishable without colour; marks also appear on HUD/tracker notes. Eight-colour system, pair logic and mobile drag selection are unchanged.
- **Harrison (tension, momentum, glass).** Velocity stretches parallel lines behind him; stored momentum compresses brackets around the body aimed at the stored direction; release draws a chromatic-dispersion streak along the release direction; a successful beat draws a small glass fracture; speed appears numerically only while chaining at speed. His projection cue, Q/E controls, thresholds and YOmotion are untouched; nothing is automated; no fullscreen shader was added.

## Phase 3 — directional forces and CTF
- Trackers keep `ItemMarkers.collect` (eligibility and ownership rules) unchanged; only layout order and drawing changed. Each tracker is a local dot field leaning toward the true target: alignment/tension = direction; spacing tightens with distance up to a clamp; a short wake follows target motion on screen; symbol = identity (existing icons); Wildcats flags use a diamond, Owls a circle (shape, not only colour); flags pulse gently (urgency). Flags are placed first so crowded markers displace less urgent ones. Verified for flags, Canary's trombone/cushion, Harrison's gear and Janny's notes through `collect`; vertical/other-layer targets are handled by the same angle (no minimap).
- CTF bar: at base the pennant rests beside its anchor; stolen — it is pulled along a lane under the bar on a taut tether in proportion to its distance from home; dropped — dotted slack tether, unsteady pennant, return countdown ring; returned — the pennant settles with a damped spring; captured — the score numeral rolls and the scoring side's cloth ripples. Cloth wave and tethers are drawn from state; no liquid.

## Phase 4 — cohesion, sound, accessibility
- Materials: clockwork (Canary), paper (Janny), tension + glass (Harrison), cloth + tether (flags), fields (trackers), light (prompts/dial), liquid stays in Non-Cannon.
- Sound: SND01 cues already in the build, with bounded pitch (`interfaceSound(action, scale, rate)`): time stored `on` ×1.5, momentum released `select` ×1.3, pair reunited `back` ×1.22, flag stolen `caution`, flag returned `enter`, capture `success`. No new audio files, so no new licensing. Every cue has a visual twin; sound is never the only channel.
- Accessibility: mode persistence, HUD scale, reduce motion, non-colour cues (shape for team, patterns for Janny colours, hollow/triangle low-health marker, numbers for charge/hp/speed). Touch: strip relocates away from the touch stick/buttons; "Use" glyph.

## Reference and licence notes
- The linked sites (Bencho, React Bits, Motion-Primitives, Memorables, Paper Shaders, SND, UI SFX) were **not opened** in this session (usage was limited); the behaviours were implemented from the descriptions in the assignment (segmented quantity, warm tooltip glide, morph-from-source, continuous numbers, dial with comet trail, tension release, magnetic field attraction, wake decay, settle). No third-party source, code, asset or Pro component was copied or fetched. Nothing to attribute beyond the existing SND01 credit (Yasuhiro Tsuchiya), which is unchanged. No React or UI framework added.

## Verification — what was actually done
- `node --test tests/*.test.cjs`: **569/569** (10 new in `tests/embodied.test.cjs`: modes/defaults/persistence rules, health segment math and visibility, prompt-vs-interact agreement for all three characters and doors, no mutation, rolling numbers, field geometry bounds/reduced motion, tracker priority and separation, eligibility unchanged, every CTF state draws, paper pattern distinctness).
- `tools/qa/creator-all.sh`: ALL PASSED (equivalence hashes unchanged; Creator and Non-Cannon real-browser suites pass).
- Firebase config, net, feedback and rules fragments byte-identical to 1.59.0.
- Real Chromium (SwiftShader) in an actual four-fighter match, all three characters, Classic vs Embodied vs Hybrid, no page errors: health, prompts, Canary dial states (winding/ready/stop), Janny fan/thread, Harrison bank/speed, tracker and CTF bar states, phone landscape emulation (844×390, touch).
- Performance (relative, software rendering): 240-frame mean 16.8 ms (Classic) vs 16.9–17.2 ms (Embodied); `FT.Embodied` world pass for 4 fighters + CTF bar ≈ 37 µs CPU per frame, no heap growth.

## Not verified / outstanding
- Real hardware FPS on the low-power laptop baseline and the 30 FPS cap in play (only relative software-rendered numbers).
- Real phone or tablet; safe-area insets are not read by the canvas (strip is positioned conservatively).
- Multiplayer with two real browsers (guests use the same state fields; unit tests only for logic). Rapid camera movement was not stress-captured; prompts and health are world-space and follow the camera by construction.
- Colour-blind simulation was not run; non-colour cues exist but have not been reviewed by a colour-blind player.
- Harrison's glass crack/release streak depend on `woodbeat`/`woodexchange` event payload positions; verified by code reading and an event-free render, not by a recorded live exchange. Janny's fold on reunion uses `stickyRecall`, likewise not captured live.
- Sounds not auditioned by ear. The hp/segment layout is tuned for 100-hp characters; higher max hp scales the same 10 segments.
- Hybrid mode shows fixed panels beside the world information, so some duplication is intentional.
- Next: have a human review the dial and fan at full gameplay scale; consider a higher-resolution tick mark for Canary's dial; capture a live Harrison exchange to tune the streak.
