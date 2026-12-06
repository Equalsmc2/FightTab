## 1.39.0 structural action tuning

For Janny and Harrison, use `anim.actionExtra.<character>.<move>.<wN|rN>.<field>` where `character` is `janny` or `dummy`; fields are `created`, `enabled`, `fraction` (0.01–0.99), `bias` (0.25–4), and numeric `pose` channels. Use `FT.CanaryAnim.actionSample(character,move,frame)` to seed a new key with actual native values. `FT.CanaryAnim.actionBounds` gives protected region boundaries; `actionEntries` returns stable key identities and frame positions. `anim.actionOriginal.<character>.<move>.<key>.enabled=0` omits eligible native interior keys per move. Never overwrite protected original or new-key values. Do not hand-edit the existing shared pose set merely to remove it from a single move. Browser smoke test still needs unrestricted verification. See CONTINUATION.md for the next development phase.

# Creator Engine — rules and data format for AI agents

Humans tune FightTab in the Creator Engine (`?creator=1`, see CREATOR_ENGINE.md). You and they share one file: **`docs/data/tuning.js`**. Read this before changing gameplay numbers.

## Rules

1. **Never change a value whose `meta[path].tag` is `"protected"`.** Its `lock` must equal `values[path]`; `tests/creator-tuning.test.cjs` fails otherwise. Only the owner unlocks it, in the editor. Ask instead.
2. Treat `"intentional"` values as deliberate design, even if they look odd. Don't "fix" them toward convention.
3. When you change a value here, set `meta[path] = { "tag": "ai", "by": "agent", "at": "<ISO time>" }` (keep an existing `protected`/`intentional` tag — and see rule 1).
4. Prefer tuning values here over editing code defaults; a code edit to a value that has an entry here is overridden by the file.
5. Don't delete `variants` or files in `docs/data/history/`; they are the owner's versions.
6. Keep the file in exactly this format (the server and tests parse it): header comment, then `window.FT=window.FT||{};FT.TUNING=`, then JSON, then `;`.

## Format

```js
window.FT=window.FT||{};FT.TUNING=
{
 "version": 1,
 "values":   { "fighters.dummy.run": 7 },
 "meta":     { "fighters.dummy.run": { "tag": "protected", "by": "owner", "at": "2026-12-06T00:24:55Z", "lock": 7 } },
 "variants": { "fast floaty": { "values": { ... }, "note": "", "at": "..." } }
};
```

`values` holds only differences from the code defaults. Applied at load by `docs/js/tuning.js` (after all game modules).

## Path grammar

| Path | Meaning |
|---|---|
| `fighters.<char>.<prop>[.<sub>]` | profile value, e.g. `fighters.dummy.run`, `fighters.dummy.dash.speed`, `fighters.dummy.wood.counterWindow` |
| `fighters.<char>.moves.<id>.<s\|a\|r\|lvl>` | startup / active / recovery / level |
| `fighters.<char>.moves.<id>.hit.<i\|*>.<field>[.<j>]` | hit data: `dmg hs bs kb.0 kb.1 x0 y0 x1 y1`. `*` = every pulse, value is the **first pulse's** new value and the others move by the same offset |
| `anim.harrisonRun.<0-3>.<field>` | Harrison's sprint profiles (`WOOD_PROFILES` in canary-anim.js) |
| `anim.canary.<move>.<i>.<field>[.<j>]` | Canary's in-between attack keys (`CANARY_KEYS`, i = original stable numeric ID, not the current visible index; use `canaryKeyIds(move)` paired with `canaryKeyTimes(move)` <1 wind-up, 1 contact, >1 follow-through; exact frames `canaryKeyFrames(move, m)`). Fields `y lean yaw nl.0/1 fl.0/1 na.0/1 fa.0/1`, some keys also `x headPitch feet.nl.0/1 feet.fl.0/1`. acH2Shove uses acH2's keys (`CANARY_SHARED`) |
| `anim.attack.<spec>.<a0..\|sm\|hit\|ft0..>.<field>[.<j>]` | shared attack specs (`ATTACK_KEYS`: A + PURSUIT) used by every Janny attack and by Harrison's acL4, kineticPunch, kineticPunchAir, liftPalm and flight* attacks. Spec of a move: `FT.CanaryAnim.attackSpecName(id, m)`; exact frames `attackKeyFrames(spec, m)` (null = hidden). Editing flushes the cached attack frames |
| `anim.harrisonTime.<punch\|kick>.<style>.<single\|barrage>.<load\|chamber\|recovery>` | when Harrison's keys happen (`HARRISON_TIMING`): load/chamber = share of startup (default .3/.72, strings .35/.7), recovery = share of recovery (.5, strings .55). Keep load < chamber |
| `anim.canaryTime.<move>.<i>` | time of Canary key i (`CANARY_TIMES`; contact has none, it is 1). Wind-up keys in (0,1), follow-through in (1,2); the game clamps a value to stay 0.01 inside its neighbours |
| `anim.attackTime.<spec>.<a0..\|ft0..>` | relative length of a shared attack-spec key (`ATTACK_TIMES`, the weights in A / PURSUIT), minimum 0.05 |
| `anim.harrison.<punch\|kick>.<style>.<0-4>.<field>[.<j>]` | Harrison's attack key poses (`HARRISON_KEYS`). Keys 0 load, 1 chamber, 2 contact, 3 follow-through, 4 recovery. Fields `y x lean yaw shoulder head`, `nl.0/1 fl.0/1` (thigh, knee bend), `na.0/1 fa.0/1` (upper arm, elbow bend), `feet.0.0/1 feet.1.0/1` (ground IK targets, leg reach 18.85). Which attacks use which style: `FT.CanaryAnim.harrisonStyle(id, move)` |
| `anim.canaryEase.<move>.<i>` | Incoming timing bias on Canary key i, 0.25–4. Default 1. Shared tracks use the same canonical move ID as the pose. |
| `anim.canaryExtra.<canonicalMove>.e<gap>.<enabled\|fraction\|bias>` | Optional stable gap slot in the original track. Enabled 0/1, fraction 0.1–0.9, incoming bias 0.25–4. The slot follows its original neighbours; never renumber original keys or gap IDs. Do not disable a slot if it contains protected edits. |
| `anim.canaryExtra.<canonicalMove>.e<gap>.pose.<field>[.<j>]` | Optional key pose. Disabling a slot preserves its fields. `canaryKeyIds(move)` and `canaryKeyTimes(move)` are aligned in active chronological order. |
| `anim.lib.<P\|M\|SP\|vent>.<name>.<field>[.<j>]`, `anim.lib.<RUN_CYCLE\|JOG_CYCLE\|WALK_CYCLE\|SPRINT_DRIVE\|CARRY_RUN_CYCLE\|CLIMB_CYCLE\|CRAWL_CYCLE\|SHUFFLE_CYCLE\|REV_CYCLE>.<0-7>.<field>[.<j>]` | Shared pose library (`CanaryAnim.POSE_LIBRARY`): stances, reactions, throws, traversal, specials, cycles, vent poses. Fields `y lean yaw headSeat flare` (numbers), `na fa nl fl` ([joint angle, bend] in degrees), `hd`, `feet.<nl\|fl>`, `reach.<na\|fa>` ([forward, height] rig units). Only numbers are editable. `FT.PoseUsage` (docs/js/creator/pose-usage.js, generated by tools/qa/pose-usage.cjs) lists which fighters were seen using each pose |
| `look.girl.<uniform.<0\|1>\|body\|head>.<key>`, `look.harrison.<northfield\|suncrest>.<key>`, `look.janny.head.<key>` | Character colours as numbers 0xRRGGBB (e.g. `0x2e8b57`), clamped to 0–0xFFFFFF. Sources: canary-art.js `UNIFORMS` (0 Northfield, 1 Suncrest), `BODY`, `pigments`; `MaleArt.palettes`; new-girl-art.js `NewGirlArt.palette`. Keys are the palette's own keys (`top`, `skin`, or single pigment letters). Presentation only |
| `plat.<match\|hub>.<i>.<x0\|x1\|y0\|y1>`, `solid.<match\|hub>.<i>.<x0\|x1\|y0\|y1>` | Level geometry: platform `i` of `FT.CampusSet.<set>.plats` (one-way surface from (x0,y0) to (x1,y1); y up is negative, ground floor 0) and solid block `i` of `.solids`. Applies to matches started after loading; the editor also updates the running match. Match campus is mirrored: twin of a platform has x0'=TOTAL-x1, x1'=TOTAL-x0, y0'=y1, y1'=y0; for a solid y stays. Moving geometry does not move room art or bot navigation |
| `physics.<gravity\|ledGravity\|maxFall\|slide\|slideBase\|spillGrip>`, `material.<glass\|wood\|plastic\|metal\|paper\|can\|brass\|rubber\|concrete>`, `breakable.<window\|skylight\|floor>` | Loose-object motion (`FT.PHYS`, sim.js): gravity per frame, LED gravity, terminal fall speed, floor friction = `fric*slide+slideBase` (×`spillGrip` on spills). Material / breakable values are impact thresholds (mass × speed); 9999 = unbreakable. Gameplay values: online players need the same file |
| `effects.<all\|eventType>.<amount\|speed\|size\|shake\|text>` | VFX multipliers (`FT.VFXTuning`, render.js), default 1. `all` applies to everything, the event entry multiplies on top. amount = particle count (bursts, dust), speed = particle velocity, size = ring radius, shake = camera shake, text = popup scale (0 hides it). Event names: `FT.VFXTuning.EVENTS`. Presentation only: never affects the simulation |
| `anim.recovery.<name>.<field>[.<j>]` | Shared Canary recoil poses: shoveRecoil, tripRecoil, stompMiss or heelMiss. FT.CanaryAnim.recoveryKey(id,m) gives ownership, outcome and frame. |
| `vfx.<exchange\|resume>.<radius\|strength\|duration>` | Multipliers for the existing supernatural lenses. Radius 0.25–2, strength 0–1, duration 0.25–3. All default to 1. |
| `sound.<key>.<gain\|pitch\|vary>` | per-sound multipliers (default 1). vary scales the random pitch spread (±3.5% at 1; 0 = fixed); sounds played at a fixed rate ignore it |
| `script.<r1..r999>.<on\|when\|who\|side\|min\|chance\|every\|cool\|do\|amt\|to\|kind\|fx\|snd\|msg>` | Rules (`FT.Script`, docs/js/script.js). Indices: when → `FT.Script.WHEN` (append-only; 18 taunt, 19 power = stop/woodexchange/stickyThrow/stickyRecall, 20 special = cushionplant/led/netcast/toss), do → `FT.Script.DO`, who 0 any / 1 Harrison / 2 Canary / 3 Janny, side 0 victim / 1 cause, to 0 that fighter / 1 other / 2 everyone / 3 opponents, kind → `Object.keys(FT.KINDS)`, fx → `FT.Script.FX`, snd → `Object.keys(FT.sampleBank)`, msg → `FT.Script.MSG`. Default on 0 (inactive). Run at the end of World.step on that tick's game events only; deterministic (chance = hash of seed, tick, rule, event index). Gameplay values: online players need the same file |
| `fighters.<c>.stop.<startup\|frames\|minCharge\|revRate\|revMove\|minCancel\|personal>`, `fighters.<c>.specials.<counter\|cushion\|led\|trombone\|net>.<field>` | Time stop and specials. ONE table shared by every fighter (moves.js profile): edit through the `canary` path only, so one path owns each value. `stop.wind/recharge/refund` and `led.fastS/fastR`, `trombone.slideDmg` are not read by the game. Gameplay values |
| `audiomix.<sfx\|music\|synth>` | project mix (`FT.AudioMix`, audio.js), default 1, on top of the player's own volume settings. synth = synthesized tones/noise (fallbacks and code-made sounds). Presentation only |
| `props.<kind>.<mass\|hp\|bounce\|friction>` | physical object table (`FT.KINDS` in sim.js, columns 2/4/7/8). Objects copy it when created |
| `doors.<hp\|openFrames\|slamFrames\|cooldown\|slamSpeed\|propSlam\|smash\|glassSpeed>` | rules shared by every door (`FT.DOOR`, util.js). `doors.hp` resets to the new value when a broken door rebuilds |
| `door.<match\|hub>.<id>.<field>` | one door's own value for any `doors.*` field, or `locked` (1 = can't be opened by hand; can still be slammed/broken; bots attack it). No entry = the door uses the shared value (`FT.doorRule(d, field)`). The match campus is mirrored: give the twin door (same label, other school) the same value unless the owner wants the sides to differ |
| `ladder.<match\|hub>.<i>.<speed\|reach\|jumpUp\|jumpSide>` | one ladder's or rope's own climbing value; `i` indexes `world.climbs` (ladders first, then ropes; match order: hatch 2810, fire 4429, hatch 9710, fire 8091, rope 370, rope 12150). Stored on the ladder entry / rope anchor (`.rules`). `speed` multiplies climb speed (no entry = 1 for ladders, `climb.ropeSpeed` for ropes); `jumpSide` falls back to `climb.ropeJumpSide` on ropes. Read with `FT.climbRule(l, field)`. Keep `reach` ≥ 12 (bots line up within 12 px). Mirror twins: same kind, x → 12520 − x |
| `climb.<reach\|jumpUp\|jumpSide\|ropeJumpSide\|ropeSpeed>` | ladder/rope rules (`FT.CLIMB`, util.js); climb speed itself is `fighters.<char>.climbSpeed` |
| `place.<match\|hub>.<i>.<x\|y>` | start spot of placed object `i` = index in the layout's `props` list (`FT.CampusSet.match.props` from campus.js, `.hub.props` from hub-world.js). `y` is the surface it stands on (0 = ground floor, negative = higher). `place.<set>.<i>.off` = 1 removes level object i. `place.<set>.new.<kind>.<variant|none>.<n>.<x\|y>` adds an object (both x and y are required; the mirrored twin on the match campus is named `<n>m`; resetting either removes it). World objects carry `home = i`. The match campus is mirrored (`x -> TOTAL - x`, TOTAL 12520): move the twin too unless the owner wants the schools to differ. Indices shift if level code inserts objects before `i` |

Char ids: `dummy` = Harrison, `canary` = Canary. Unknown paths are ignored with a console warning. Canary's hitboxes are baked from animation (`bakedHit`), so `hit.*.x0..y1` has no effect for her.

To expose another value in the editor, add an entry to `docs/js/creator/registry.js` (name, plain-language help, unit, slider range). FT.Tuning reaches anything the path grammar can address.

Pose edits are art direction: read `ARTISTIC_INTELLIGENCE.md` first, check the result in the real in-game render (Poses tab hold + magnifier, or a Chromium capture), and never change a pose the owner tagged protected or intentional.

## Runtime API (browser console)

`FT.Tuning.get(path)`, `.set(path, v)`, `.reset(path)`, `.original(path)` (code default), `.exists(path)`. In the editor: `FT.Creator.setExp(path, v)`, `FT.Creator.save()`.

## Verifying

`node --test tests/*.test.cjs`. For feel changes, also check in the browser (`node tools/serve.mjs --creator`) and say which checks were technical, visual, simulated or human.
