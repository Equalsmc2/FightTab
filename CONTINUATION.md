# 1.65.30 — Return Paths

See RETURN_PATHS.md for the Track → Training → Non-Cannon return orbs, test results, limitations and rollback.

# 1.65.29 — Coherence III

See COHERENCE_III.md for the previous release-readiness pass.

# 1.65.28 — Suspended Surface

See SUSPENDED_SURFACE.md for ripple suspension, circular time-stop front repair, verification and rollback.

# 1.65.27 — Quiet Hour

See QUIET_HOUR.md for the optimized time-stop rendering path.

# 1.65.26 — Material Hierarchy

See MATERIAL_HIERARCHY.md for nested Track, Team absorption, combined Room membrane, verification and rollback.

# 1.65.25 — Thin Membrane

See THIN_MEMBRANE.md for portal-matched lip thickness, corner geometry, verification and rollback.

# 1.65.24 — Surface Tension

See SURFACE_TENSION.md for compact information membranes, revised rim shading, verification and rollback.

# 1.65.7 — Non-Cannon Reconstruction

See RECONSTRUCTION.md for the fixed-stage architecture, optical lifecycle, F8 inspector, 651-test result, actual Canvas2D captures, merge scope and limitations. Separate 1.66.0 Work Mode branch was unavailable.

# 1.65.0 — Non-Cannon Continuum

Continue from CONTINUUM.md for launch instructions, artistic review, benchmark results, projection support, merge paths and rollback checkpoints. Matched captures and the tested patch are under review/continuum.

# 1.64.0 — Convergence

Merged Embodied Materiality and Vastness. See CONVERGENCE_MERGE.md.

# 1.61.0-recess.1 — Non-Cannon Recess

The standalone Recess branch continues 1.61.0 Embodied Information. Press the lobby Pass binding (B by default) or tap Recess/Menu while idle to step between the menu and shared sparring floor. Janny can duplicate and recall the physical juggling ball and other playground objects. Start with RECESS_DEVELOPMENT.md for controls, artistic comparisons and the two-client regression results. RECESS_MERGE.md records the common baseline, network contract and Sonic Identity integration points. RECESS_MANIFEST.txt lists the complete delta. The current package passed 577 Node tests. Physical-device and cloud checks remain open.



## 1.62.7 — Clear Pressure

Harrison-only dash/release one-shot cleanup, stronger recorded barrier booms and brief ducking of both music tracks. No gameplay or art changes. 594/594 tests passed; 306 approved audio assets. See CLEAR_PRESSURE.md and CLEAR_PRESSURE_CHANGED_FILES.json. Recess merge pending.

## 1.62.6 — Recorded Pressure

Harrison pressure cues rebuilt exclusively from the ten supplied Freesound recordings. Existing launch thresholds, combat, movement, music, Canary and visual systems retained. Recess merge pending. See RECORDED_PRESSURE.md and RECORDED_PRESSURE_CHANGED_FILES.json. Rebuild final Harrison cues with tools/audio/harrison_recordings.py, not the retired synthesis builder.

## 1.62.5 — Pressure Front

Harrison-only audio overhaul. Actual launch events (`woodsonic`, `woodquickrelease`) are presentation-only additions in fighter.js. Existing thresholds, timings, physics, assets, music, rendering and Firebase preserved. See PRESSURE_FRONT.md and PRESSURE_FRONT_CHANGED_FILES.json. Recess merge pending.

## 1.62.4 — Kinetic Foley

Replaces all 132 remaining Shonen-derived runtime sounds plus 30 surface/footwork replacements (162 total rebuilt banks). Six new licensed source packs, per-file provenance, credit and publishing validation; old procedural score retired. Three licensed music tracks and CJspellsfish time-stop cues unchanged. See KINETIC_FOLEY.md. The previous builders are retired; use tools/audio/kinetic_foley.py for new banks. Recess merge pending.

## 1.62.3 — Pause / Resume

Canary now uses CJspellsfish’s CC0 recording. See PAUSE_RESUME.md for cue edits, sync design, credits and limitations. Recess merge pending; this is still the Sonic Identity branch.

## 1.62.2 — Grounded Motion

Refines movement sound and Canary time-stop/resume on the separate Sonic Identity branch. Read GROUNDED_MOTION.md; 584 tests passed, 300 audio/music files validated. Recess merge pending.

## 1.62.0 — Sonic Identity
Licensed combat audio library, manifest-driven uploader, Boogie Party/Heavy Battle 1 music, per-character and per-material sound routing. Read SONIC_IDENTITY.md first; AUDIO_CHOREOGRAPHY.md lists every move. Rebuild with tools/audio/build_runtime_audio.py (sources in audio-sources/, not uploaded). Nothing was auditioned by a human.

# 1.61.0 — Embodied Information

- Based on 1.60.0. New `docs/js/embodied.js` (`FT.Embodied`) plus small hooks: renderer label pass, HUD gating (`hudMode`: embodied/hybrid/classic), tracker drawing in `item-markers.js`, `FT.Fighter.interactCandidate`, Janny patterns/fan/thread, Settings (HUD mode, HUD scale, reduce motion). World-attached health, object-attached prompts that agree with the real interact logic, Canary clockwork dial, Janny paper fan, Harrison tension/glass, directional-force trackers, cloth CTF bar, SND01 cues with pitch, reduced motion. No gameplay, balance, input, timing or networking change; Firebase untouched.
- 569/569 tests, `creator-all.sh` ALL PASSED. Real-browser captures of all three characters and all three modes; hardware FPS, real phone, two-browser multiplayer, colour-blind review and sound by ear are unverified. References were not opened (usage limits); see EMBODIED_INFORMATION.md for the audit table, design, licence notes and outstanding work.
- Next: human review at gameplay scale; live Harrison exchange capture; hardware FPS; keep Kinetic Materialism: no new toys, fun for what the interface already needs.

# 1.60.0 — Non-Cannon Coherence

- Based on 1.59.0 Non-Cannon Liquid. The lobby chair is replaced by a physical slime bubble (`docs/js/slime.js`): an area-preserving modal soft body with directional dents by attack family, an embedded combo counter that deforms with the body (one count per real contact; ends on a meaningful landing; holds, then returns to 0), host-authoritative multiplayer with guest prediction, and SND01 cues with pitch variation. Native carry, throw, juggle and seam behaviour are kept.
- Atmosphere restored inside the newer renderer: localized purple key light, floor grid legible at rest, contact shadows, deformation-following reflections. Destination spheres dent differently for punch, kick, sweep and throw. The `?ncgl=0` fallback now matches (purple, perspective grid).
- 559/559 Node tests and `tools/qa/creator-all.sh` ALL PASSED (hashes unchanged; Creator and Non-Cannon real-browser suites). Firebase config and rules byte-identical. SwiftShader relative cost is about 9% over 1.59.0. Real hardware FPS, two-browser multiplayer, real phone touch and audio by ear are unverified. Details, limits and next steps: NON_CANNON_COHERENCE.md. Review images and GIF: `game/non-cannon-coherence/` in the git repo.
- Next: run `await FT.NonCannonGL.bench()` on the laptop; do a two-browser LAN test of the bubble; tune juggle lift by hand-play if streaks feel too hard. Do not add more toys (Kinetic Materialism).

# 1.58.0 — Non-Cannon Touch (reconstructed checkpoint)

- Independent reconstruction from 1.57.0; interrupted Work mode workspace was inaccessible. See TOUCH_RECOVERY.md for features, rights, verification and limitations. Preserve original 1.57.0 archive.

# 1.57.0 — Non-Cannon Loop

- Share test pages now expose exactly one Open Graph image and matching Twitter image; `summary_large_image` is a layout hint, not a guarantee. Removed redundant description, kept FightTab title for accessibility. GIF and PNG have distinct URLs; video remains experimental. V2 crops the procedural animation to 320 square (orb diameter ~266 px), 144 frames, 6 seconds, transparent GIFs under 2 MB, no clipping; v1 metadata corrected for existing links. Homepage retains static preview. Room share route now uses warm v2 GIF, preserving query/hash. Use fresh `/share/orb-gif-v2.html` and `/share/orb-png-v2.html` to check actual previews. Discord may still choose a thumbnail or not animate. No image generation.
- Non-Cannon only: loose props and free cushions wrap modulo the 804-unit room width after each simulation tick, preserving overshoot and momentum. Attached cushions follow their prop. Ordinary furniture and held furniture survive fighter cycling; character-specific ability objects and duplicated sticky-note copies reset as before. Menu targets and deployed anchored nets remain fixed. Seam rendering clips prop sprites and draws a presentation-only opposite-edge counterpart. Physics is not fully toroidal: contact across the seam remains local to each side until a body wraps, split stacks may detach. Existing shared lobby uses replicated visual props rather than authoritative shared physics. Network edition and match physics unchanged.
- Each local fighter wrap and prop-wrap batch emits the existing SND01 swipe cue (quieter for objects), using normal SFX volume/mute and sample rate limiting. Simultaneous crossings can coalesce; no repeated cue at rest.
- Verified 542/542 Node tests, all GIF frames decoded, alpha bounds, loop duration, single image metadata and preserved invite query/hash. Firebase config byte-for-byte unchanged. Live Discord/iMessage/Google Messages previews, audio audition, browser rendering, multiplayer and hardware FPS not verified. No deployment.

# FightTab 1.56.0 — Non-Cannon Living Orb

- Added reproducible transparent 6-second GIF loops (cool general and warm room) plus matching PNG and experimental silent dark-background MP4. The public root keeps its proven static preview; separate static metadata test pages navigate immediately to the game with query/hash intact. Public GitHub Pages room copy links now use the warm share route; LAN/other hosts retain original route. Corrected Firebase config byte-for-byte unchanged, network edition remains 1.54.0. No extra menus, AI-generated art, or gameplay changes.
- 536/536 Node tests passed; decoded GIF frame/duration/alpha and ffprobe media checks passed; sample frames visually inspected (GIF quantization visible). No live deployment or device messaging preview verification. See LIVING_ORB.md for test URLs, caveats and source renderer. Test Discord, Google Messages and iMessage before making animation the default homepage preview.

# FightTab 1.55.0 — Non-Cannon Orb

- Share-only update: transparent procedural Online sphere PNG and static link preview metadata. No runtime routing, simulation, Firebase, or online protocol changes; network edition remains compatible with 1.54.0. See SHARE_PREVIEW.md and tools/art/render-share-orb.py.
- 531 existing Node tests plus two share metadata regression tests pass; PNG alpha and crop verified. Actual Discord, iMessage and Google Messages previews not verified; client UI and caching remain outside site control. No deployment.

# FightTab 1.54.0 — Non-Cannon Gateway

- Main Online sphere now swaps the existing room's native attack targets to Back, Northfield, Host, Join, Suncrest and Name. The live fighter/world/renderer stay in place. School selection uses existing crest artwork and persists; roster edge cycle is unchanged except during a connection attempt, when it wraps without changing the submitted profile. Name and invitation code use small matching overlays (Enter/Escape supported). Name overlay also selects LAN. Invite URLs automatically join using saved profile, with playable gateway status/errors and cancel via Back/Escape. Explicit classic/schoolhub routes retained.
- Connection attempts have a 35-second timeout and cancellation token; stale network callbacks are ignored. On authenticated roster/host readiness, existing shared waiting room opens. Invite sphere has a minimal code/copy/roster overlay; Room settings is host-only and visually matched. Existing waiting-room Ready/Team/Start/Exit and match-return flow retained. Existing shader unchanged; spring response and waves reused rather than a new renderer. No full optical dissolve or new shared physics.
- The Firebase web API key is corrected to match the user's live GitHub config; no live deployment, rules changes, or other credential changes. Both game and feedback page configuration URLs cache-busted. All peers must use this new edition. Preserve corrected config on subsequent uploads.
- 531/531 Node tests pass. Gateway coverage includes native attacks on all 18 fighter/target pairs, same-world gateway/back, persisted school, simulated host/guest handoff, invalid codes, cancellation and stale callback, LAN selection, error recovery. Existing browser QA updated; Chromium first required no-sandbox and then timed out before lobby load, so live visual/browser/network testing, audio audition and hardware FPS remain unverified. No Creator Engine or match physics changes. See NON_CANNON_GATEWAY.md.

# FightTab 1.53.0 — Non-Cannon Sine

- Integrated the user-supplied SND01 “sine” UI pack by Yasuhiro Tsuchiya using semantic event cues, shared WebAudio sample bank and player volume/mute settings. Original combat and music untouched. Added release-note credit and permanent linked Updates footer.
- 527/527 Node tests passed, including semantic audio cue and mute test; browser audio audition and hardware checks not performed. See SND01_INTEGRATION.md for exact mapping, licensing, and limitations.

# FightTab 1.52.0 — Non-Cannon Together

- Implemented both-direction periodic roster cycling with native crossfade preview, seam waves, stable local fighter identity and fresh ability state. Reuses 1.51.0 renderer (no GLSL changes) and 1.50.1 visibility framing.
- Connected host/join sessions now open an isolated playable Non-Cannon waiting room. Native attack targets operate readiness, team, host start/settings, invite and exit. Host-relayed bounded pose/prop presentation with local interpolation; character selection clears ready, host starts only when all connected profiles are ready. Match uses existing authoritative runtime; results host can return the group to the room.
- Harmless sparring is limited to native-hitbox contact, host range/rate checks, local recoil/ripples; shared authoritative physics/ability interactions are not implemented. Props are locally interactive and selected props replicated visually. No live security rule changes or Creator Engine changes. Sealed invitations stay sealed after match.
- See NON_CANNON_TOGETHER.md for exact scope and manual acceptance checklist. Browser navigation was blocked in this environment; live multiplayer, rendered appearance and hardware FPS are unverified. Next: two-browser LAN test, then fix issues before deployment and consider full shared pre-match spar simulation if wanted.

# FightTab 1.51.0 — Non-Cannon Flow (Once More)

- Base: 1.50.1 Visibility. Preserved fighter crop/camera/reflection mapping, native attack hit geometry, six targets and gameplay/Creator Engine systems. No character art, movement stats, Firebase rules, or editor changes.
- `docs/js/noncannon-gl.js`: replaced the fixed purple horizon with layered cool/warm flowing light fields and an evolving palette; replaced directional marble shading with three moving internal pigment lobes, transmitted rim light and softer reflections; removed decorative glass posts and pebbles from shader and CPU view preparation (collision walls retained). Floor reflections use stronger slope displacement, and wave energy reveals the actual displaced world-coordinate lattice. Fallback has a matching static two-tone palette, not full displacement.
- More visible footstep/landing/strike waves, bounded to existing 16 slots. LOW packs the newest eight live packets rather than arbitrary ring slots; irrelevant packet tails are skipped, and both tiers avoid the old slab/pebble passes. Adaptive resolution begins at .70, floor .40, reacts earlier to slow frames. Full-res character layer and labels retained. Labels slightly brighter at rest.
- Verification: 519/519 Node tests, including added newest-live-wave packing test. Both full/LOW fragment shaders independently compiled and rendered in offscreen EGL OpenGL ES (Mesa llvmpipe); manually inspected shader-only stills in `review/noncannon-flow/`. Fixed 768x432 synthetic pass, 12 synchronous draws per condition, old/new full idle 7.69/5.78 ms and 8 active packets 9.89/5.38 ms in final sequential run. Software renderer only, run-to-run variation, not browser/game FPS. Chromium could not create WebGL here; no integrated visual gameplay, audio, Windows or Yoga hardware FPS verification. See NON_CANNON.md. No external code or art added.
- Next: play-test on Infinity (normal and high jumps, landing and target hits, all routes); run `await FT.NonCannonGL.bench()` and check adaptive quality. Only refine further if useful; do not begin the Creator Engine aesthetic overhaul in this pass.

# FightTab 1.50.1 — Non-Cannon jump visibility hotfix

- Fixed the floor-anchored offscreen fighter crop in `docs/js/noncannon.js`: its vertical position now follows the actual fighter, retaining the complete native cel. The shader receives the moved rectangle for reflection sampling. The camera retains its original composition at rest and reframes only when necessary to keep the fighter visible during extreme jumps. No change to movement, attacks, shader material or Creator Engine.
- `node --test tests/*.test.cjs`: 518/518 passed; new regression checks the full sprite bounds at six heights and five viewport shapes. Geometry verified, actual live browser appearance and FPS not independently verified in this pass.

# FightTab 1.49.0 | Non-Cannon playable main menu

- Replaced default school-route menu with compact procedural Non-Cannon lobby, using an isolated campus and the native fighter/attack simulation. Hit six targets (Training, Bot Match, Track, Online, Updates, Ideas); walking through them does not select. Existing mode routes and Creator Engine retained. Old school hub available at `?schoolhub=1`.
- Public update board reads `docs/data/release-notes.js`; local Creator Engine save now generates grouped notes from saved numeric diffs. Publishing remains manual. New feedback input, browser-local inbox and optional Firebase cloud inbox with developer reader at `docs/developer-feedback.html`. Cloud rules are supplied separately, not deployed.
- Verification: 511/511 unit tests; all three recorded equivalence hashes matched. Real browser navigation blocked by environment; final visual, Windows, online and human testing remain outstanding.
- Read `NON_CANNON.md` for controls, data flow, Firebase owner setup/security and exact limitations. Creator Engine remains at Claude's 1.48.0 breadth checkpoint; no sensory overhaul yet. Continue from this build; do not replace Claude’s completed editor work.

# FightTab 1.48.0 | Unified integration and testing


## 1.50.0 — Non-Cannon: Kinetic Materialism (Claude)

The lobby is now a procedural WebGL environment, `docs/js/noncannon-gl.js`. It is one full-screen fragment pass on its own canvas beneath the 2D game canvas, and it runs only while the lobby is drawn. The fighter, labels and text stay crisp on the 2D canvas.

- **Room:** a flowing colour field, and a perspective liquid-mirror floor whose height field carries a bounded ring of 16 ripple packets. Ripples come from footsteps (`anim.stepCount`, a presentation counter in render.js), jumps, landings and swings, plus strikes on the spheres. Waves bend the reflections and reveal the floor's lattice, and wave crests catch the spheres' colours.
- **Spheres:** six soft gradient spheres at different heights and depths, each with its own internal colour motif and tone. They have magnetic lean, elastic squash and recoil, light pools and reflections.
- **Scenery:** fluted-glass monoliths that refract the background, and dark dormant spheres half-sunk in the floor that bob as waves pass. Two fluted posts are the room's real walls (x 200–1004, hub-world.js NCDEF).
- **Hit geometry:** `x`/`y`/`r` are the projected circle on the fighter's plane, so the drawn disc and the hit circle are the same shape. `hitTarget` tests circle against rectangle. Activation still needs real attack boxes, uses the same debounce, and the hand-off is now 16 ticks. The strike sends its wave from the exact contact point.
- **Performance:**
  - Adaptive resolution (0.45–1.0 of CSS pixels).
  - An automatic lighter shader tier (LOW) when frames stay slow at minimum scale.
  - Half-rate rendering when paused with nothing moving.
  - A Canvas 2D fallback when WebGL is unavailable, the context is lost, or with `?ncgl=0`.
  - Hidden and idle outside the lobby (main.js draw and Hub.leave).
- **Benchmark on real hardware:** open the lobby, then in the browser console run `await FT.NonCannonGL.bench()` or `bench({ripples:true})`.
- **Sound:** original sine synthesis through FT.Audio.fx, which respects the existing mix and mute settings. There are no samples, and the game's own footstep and landing sounds are unchanged.
- **Tests:** 6 new unit tests (517 in total) and the hashes are unchanged. `node tools/qa/noncannon-browser.mjs` (CHROME_PATH as for creator-all) covers 3 characters × 6 spheres with real keystrokes, exactly one transition each, plus walk-throughs, environment stop and restart, release notes, local feedback and the fallback.
- **Not changed:** feedback storage and Firebase rules, the Creator Engine, and gameplay rendering.
- **Limitations:**
  - No GPU was available in the build environment. The FPS on real GPUs is unmeasured; SwiftShader (CPU) numbers are in NON_CANNON.md.
  - snd.dev and motion-primitives could not be reached.

## Completed
- **Integration sweep** (Playwright, then added to `creator-browser.mjs`):
  - all 18 tabs render with no page or console errors from the menu and in Practice as Harrison, Canary and Janny;
  - search works on every tab;
  - 16 paths (one per root: fighters, anim.lib, look, plat, physics, material, breakable, effects, sound, sound.vary, audiomix, script, specials, props, doors, vfx lens) go through set, one undo step each, A/B (A = saved or code value), Changes listing, Changes → Open landing on the row, undo all (exact defaults), redo all (exact values) and Discard.
- Fixed: Changes → Open on a platform/solid path now selects that geometry in World (it previously opened the tab without the row).
- `tools/qa/creator-all.sh`: one command for unit tests, the three equivalence hashes against recorded values, a data-file check and the browser test.
  - The hash tools moved from scratch into the repo as `tools/qa/creator-live-pose-hash.cjs` and `tools/qa/creator-sim-hash.cjs`.
- `CREATOR_ENGINE.md` has a map of every tab → data paths → source → whether it changes the game.

## Verification
- `CHROME_PATH=… bash tools/qa/creator-all.sh` → ALL PASSED: 506/506 unit tests; authored/live/sim hashes ok; data file empty; browser test PASS including the new sweep (every tab, 14 roots through set/A-B/Changes/Open/undo/redo, undone again before saving).

## State of the roadmap (first usable versions, breadth before depth)
1. Animation authoring: Poses, Actions, Sprint look (1.32–1.40).
2. Character construction and assets: Look, Assets (1.41).
3. World construction: World tab (1.42), plus Objects and Doors & ladders from earlier.
4. Physics: Physics tab (1.43).
5. VFX Workshop (1.44).
6. Audio Workshop (1.45).
7. Visual scripting: Rules (1.46).
8. Supernatural abilities: Abilities (1.47).
9. Integration and testing (1.48).

## Suggested next (refinement, in the user's order)
- Animation: timeline/keyframe editing for library cycles (currently per-frame sliders).
- Characters: new character slots and palettes beyond colours; a sample/asset import flow.
- World: add/remove platforms, and move decorative art with geometry.
- Rules: multiple actions per rule, counters/variables, custom text.
- Abilities: hoist Janny's sticky constants; new input bindings for custom powers.
- Do not start the aesthetic overhaul until asked.

# FightTab 1.47.0 | Abilities (supernatural ability authoring)

## Completed
- **Abilities** tab (`R.abilityGroups`): 53 rows in 7 groups.
  - Time stop (`fighters.canary.stop.*`, the 7 fields the game reads), Momentum (`fighters.dummy.wood.*`), Counter, Cushion, LED (including lifetime min/max as `life.0/1`), Trombone toss and Net (`fighters.canary.specials.*`).
  - stop and specials are one object shared by all fighters, so the tab always edits through the canary path. Unused fields are left out: stop.wind/recharge/refund, led.fastS/fastR, trombone.slideDmg.
  - Bench: Practice as Harrison / Canary / Janny; ⚡ Full time-stop charge (sets stopCharge to stop.frames; refused for Harrison); links to the VFX lenses and Audio.
  - **Custom powers**: lists rules on the new power hooks. ＋ New custom power creates one (power → push opponents 10, wait 60) and opens Rules.
- `fighter.js`: a successful taunt now emits a `taunt` event (presentation/rules only; the state change is unchanged).
- `script.js` WHEN gains three appended triggers (indices of saved rules are unchanged):
  - 18 taunt (only Canary taunts: Janny's and Harrison's taunt input drives their powers);
  - 19 power (stop, woodexchange, stickyThrow, stickyRecall);
  - 20 special (cushionplant, led, netcast, toss).
- Changes → Open routes stop/specials paths to Abilities.

## Verification (Linux, Node 22, headless Chromium)
- 506/506 tests. New `tests/creator-abilities.test.cjs`:
  - every Abilities row exists and is within its slider range;
  - the shared table and reset;
  - a Canary taunt emits exactly one taunt event, and a taunt rule launches the opponent;
  - a power rule fires once when Canary casts her time stop;
  - the WHEN order is unchanged.
- Pose, live-pose and sim hashes are unchanged (the taunt event changes no state).
- `creator-browser.mjs` passes, extended with: counter window 15 via the canary path changes Harrison's table too, and the value is present after reload.
- Playwright: 53 rows, Practice as Canary, cast delay 4 shared to Janny, full charge = 300, a custom power created and listed. Capture `abilities_tab.png`.

## Limitations (honest)
- Janny's sticky notes (hold 12 frames, range 300 px and the slot wheel) are code constants exported as `FT.Janny.hold`; not yet editable.
- Momentum's internal physics (capture/release maths) beyond the 12 `wood.*` values is code.
- Custom powers add to an existing power's moment (time stop, exchange, sticky, specials, Canary's taunt); a brand-new input binding for a new power needs code.

# FightTab 1.46.0 | Rules (visual scripting)

## Completed
- New `docs/js/script.js` (`FT.Script`), loaded after sim.js and in `tests/load.cjs`.
  - Rules are `script.<rN>.<field>` numbers: on, when, who, side, min, chance, every, cool, do, amt, to, kind, fx, snd, msg. Tables: `WHEN` (18 triggers), `DO` (10 actions), `FX`, `MSG`.
  - `World.step` ends with `FT.Script?.run(this)`. It returns at once unless a rule is on.
  - Rules react only to events the game produced on that tick (never to `script:true` events, so no loops).
  - Chance is a hash of seed, tick, rule number and event index (never `World.rng` or Math.random), so matches stay reproducible and online peers agree. Cooldowns live on the World (`w.scriptLast`).
  - "Hurt" never KOs (hp ≥ 1); heal caps at the character's max hp.
  - Effects use real event types marked `script:true`. Text is a new `scripttext` event (render.js pop) and sound is `scriptsound` (audio.js plays the sample key).
- Tuning root `script` (also accepted by `tools/serve.mjs`). Rules are created on first access by `FT.Script.ensure` (ids `r1..r999` only; unknown fields are rejected). Reset returns a field to its default; a rule with every field reset is inactive and disappears from the tab.
- **Rules** tab: cards with WHEN (purple), IF (green) and THEN (orange) blocks.
  - Each control is a dropdown or number writing one path through setExp. Creating and deleting a rule are single undo steps (`setMany`).
  - Five examples, on/off, ▶ Test (`FT.Script.test` on your fighter; its presentation events go straight to the renderer and audio), and a live "fired N×" counter that glows on fire.
- Changes → Open jumps to Rules for script paths.

## Verification (Linux, Node 22, headless Chromium)
- 501/501 tests. New `tests/creator-script.test.cjs` (6 tests):
  - path creation and validation, reset to inactive;
  - lifesteal conditions (min damage, character, side) and the heal cap;
  - hurt never KOs, freeze;
  - no loops on a rule's own events; deterministic chance (same seed, same result, 0 < chance-50 count < all); cooldown;
  - an inactive rule leaves the simulation identical;
  - spawn creates the chosen object; text emits `scripttext`.
- Pose, live-pose and sim hashes are unchanged; simhash now loads script.js.
- Bot match (4 hard bots, seed 4, 6000 ticks) with Lifesteal (Harrison), a KO text rule and a 50% heavy-landing slam: they fired 6, 1 and 14 times, and two runs are identical.
- `creator-browser.mjs` passes, extended with: Lifesteal example, amount 4, ▶ Test fires, and the rule is present after save and reload.
- Playwright: a Book rain timer rule set to every 1 s spawned 4 books in 2.3 s with the counter showing "fired 4×". ▶ Test of a text rule popped "COMBO!". Undo, toggle and delete work. Capture `rules_tab.png`.

## Limitations (honest)
- One action per rule. Chain effects with several rules on the same WHEN.
- Fixed lists: the text messages (8), effects (8) and targets. No variables, counters or custom text yet (the tuning file holds numbers only).
- Cooldowns (`w.scriptLast`) reset each match.
- Gameplay rules change matches: keep them off (or remove them) before online play unless every player has the same file.

# FightTab 1.45.0 | Audio Workshop

## Completed
- `audio.js`:
  - `FT.AudioMix` = { sfx, music, synth } = 1 multiplies the SFX bus, the music bus, the streamed music track, and the peaks of synthesized tone/noise on the SFX bus.
  - New per-sound `vary` (random pitch spread multiplier; at 1 the original `.965 + random*.07` expression runs unchanged).
  - `FT.Audio.heard`: the last 40 sounds played ({seq, key, file, synth, event}). Synth-only events are logged under their event name.
  - `previewSample(key, vol, index)` can play a specific variant; `FT.Audio.mix()` re-applies the mix; `FT.Audio.loaded(file)`.
- New tuning root `audiomix.<sfx|music|synth>` (also accepted by `tools/serve.mjs`), plus `sound.<key>.vary`.
- **Audio Workshop** tab (replaces Sounds, same `data-tab="sounds"`):
  - **Just heard** updates live (4×/s) while you play. Clicking a sample selects it; clicking a synth entry replays it and explains that it follows the synth mix.
  - The selected sound's variants each have their own ▶, plus length and placeholder source from `docs/audio/sources.json`. Volume, pitch and variation sliders.
  - **Project mix** sliders.
  - 70 events in 6 categories, each ▶ runs `FT.Audio.consume` with a generic payload and reports which sound played.
  - The full sound bank list.
- Changes tab **Open** now jumps correctly for the newer roots: effects, audiomix, physics, material, breakable, plat, solid, look and anim.lib. Value help names the source file for effects, audiomix and sound.

## Verification (Linux, Node 22, headless Chromium)
- 495/495 tests. New `tests/creator-audio.test.cjs` uses a fake Web Audio context:
  - paths and neutral defaults;
  - the default playback rate and gain are byte-identical to the original formula; vary 0 gives exactly 1, vary 2 doubles the spread, and reset restores it;
  - audiomix.sfx scales the SFX bus and reset restores it exactly;
  - heard log entries for samples and synth events;
  - synth 0 silences synthesized peaks, and reset returns the same peak.
- Pose, live-pose and sim hashes are unchanged.
- `creator-browser.mjs` passes, extended with: event ▶ (block heard when audio is running), select block, vary 0, project SFX 0.8, both present after save and reload.
- Playwright sweep with audio running (92/92 samples loaded): every one of the 70 event buttons produced a logged sound. Most are samples; crack, cushion click, sticky ×4, net break, counter ready, flag ×4, ping and match end are synthesized. Clicking a Just heard entry selects the sound. Capture `audio_workshop.png`.

## Limitations (honest)
- Event previews use a generic payload (glass material, level 2, move 5M), so a material- or move-specific variant plays only its glass / mid-level version.
- Synthesized sounds (tones/noise in audio.js) can only be scaled as a group (synth mix). Their shapes are still code.
- No sample import yet: new recorded files still go into `docs/audio/` and `docs/js/sample-bank.js` by hand. The Assets tab links to the tools.
- Generative menu/match music is not editable beyond the music mix level.

# FightTab 1.44.0 | VFX Workshop

## Completed
- `render.js`: `FT.VFXTuning` = { all, <event>… } each { amount, speed, size, shake, text } = 1, plus `EVENTS` (58 event types that draw something; `throw` and `woodbeat` draw nothing and are left out). `consume()` records the current event; `burst`/`dust` scale the particle count (amount) and velocity (speed), `ring` scales the radius (size), `shake` scales camera shake, `pop` scales the text (0 hides it). At 1 every path returns the original value untouched.
- New tuning root `effects.<all|event>.<amount|speed|size|shake|text>`, accepted by `tools/serve.mjs`.
- **VFX Workshop** tab:
  - All-effects multipliers at the top.
  - Events in categories (Combat, Momentum (Harrison), Objects & level, Specials, Movement, Flag & messages) with ▶ to play the event on your fighter in the running match and a select button that opens its multipliers with its own ▶ Preview.
  - Lenses (custom effects such as momentum folds and LED glow that only follow Shake/Text) are explained in the note.
- Presentation only: never changes the simulation; online play doesn't need matching values.

## Verification (Linux, Node 22, headless Chromium)
- 491/491 tests. New `tests/creator-vfx.test.cjs`:
  - every event × key exists and defaults to 1;
  - multipliers at 1 give byte-identical effect output (seeded random), shatter amount ×2 adds particles without touching slam, and reset restores exact output;
  - all.amount 0 removes particles; shake and text multipliers scale shake and hide popups.
- Pose hash, live-pose hash and simhash are all unchanged from 1.39.0.
- `creator-browser.mjs` passes, extended with: select shatter, ▶ preview draws particles, amount 3 more than doubles them, and the value is present after save and reload.
- Playwright sweep clicking every ▶ in the tab: all 58 events draw something (time stop draws its own overlay). Shatter: 18 particles by default, 54 at ×3. Capture `vfx_workshop.png`.

## Limitations (honest)
- Multipliers scale existing effects; colours, particle shapes and lifetimes are still code. Custom drawn effects (impact cels, momentum folds, paper seals, LED glows) follow only Shake and Text.
- Previews use a generic event payload (glass material, power 60 for impact), so material-dependent effects show their glass version.

# FightTab 1.43.0 | Physics authoring

## Completed
- `sim.js`: loose-object motion literals moved into `FT.PHYS` = { gravity .6, ledGravity .42, maxFall 16, slide .5, slideBase .02, spillGrip .15 }, with the same numbers. `STRENGTH` (per-material damage threshold) and `BREAK_STR` (window/skylight/floor) are exported as `FT.STRENGTH` / `FT.BREAK_STR`.
- New tuning roots, accepted by `tools/serve.mjs`: `physics.<field>`, `material.<mat>`, `breakable.<window|skylight|floor>`.
- **Physics** tab:
  - Object motion, material strength and breakable surfaces as sliders, with links to Objects (per-kind mass/durability/bounce/friction) and Character (fighter gravity/jumps).
  - **Test bench**: pick any object kind, then **Drop** it 300 px above your fighter or **Throw** it forward at a chosen speed. Test objects exist only in the running match and are never saved; **Clear test objects** removes them.
- The value help now names the source table for every new root: anim.lib, look, plat/solid, physics, material and breakable.

## Verification (Linux, Node 22, headless Chromium)
- 488/488 tests. New `tests/creator-physics.test.cjs`:
  - paths read the simulation tables;
  - lowering object gravity makes a dropped book fall more than 1.5× longer, and reset gives the exact original landing tick;
  - material threshold set/reset.
- **Simulation equivalence:** new `simhash` (scratch tool) hashes fighters plus every object's position, velocity, angle, hp and dead flag every 5 ticks over 3 seeded 4-bot rivalry matches × 4000 ticks. Pristine 1.39.0 and this build both give `764a3360b45385497f1568ee4c368741593ecb40bf695a3501c095bf3fb6576d`. Pose hashes are also unchanged.
- `creator-browser.mjs` passes, extended with:
  - gravity edit, drop test object, clear;
  - gravity saved and present after reload.
- Playwright: a dropped book lands in 28 ticks at default gravity and 58 at 0.15. Clear and undo work. Capture `physics_tab.png`.

## Limitations (honest)
- Fighter knockback and hitstun formulas, wall-bounce, the momentum (wood) system's internal constants, and the carry/throw release speeds are still in code. Per-character values in the Character tab cover the common ones.
- Physics values change the simulation: online players need identical `docs/data/tuning.js`, as with every gameplay value.
- Breakable-floor and skylight strengths apply when an impact is checked; already-broken surfaces stay broken until the match restarts.

# FightTab 1.42.0 | World construction: level geometry editing

## Completed
- **World** tab:
  - With it open, click any platform or wall/floor block in the game to select it. **Show collision geometry** overlays every platform surface (yellow) and solid block (blue) in view.
  - The selected geometry gets sliders for its ends. On the match campus, the mirrored twin on the other school moves with it: x mirrors as TOTAL−x, and platform ends swap.
  - Lists all edited geometry, and has a **Rooms** list with **Go there**, which teleports your fighter to the room.
- New tuning roots, applied to the layout (`campus.js` / `hub-world.js` lists) and so to every match:
  - `plat.<match|hub>.<i>.<x0|x1|y0|y1>`: platforms; y0/y1 = surface height at each end, so slopes work.
  - `solid.<match|hub>.<i>.<x0|x1|y0|y1>`: walls/floors.

  `tools/serve.mjs` accepts both.
- Live: the running match's `staticPlats`, ledge anchors and the solid collision grid update at once, and rooms overlapping the edit are re-baked. Undo, A/B, save, reload and Changes work as usual.

## Verification (Linux, Node 22, headless Chromium)
- 485/485 tests. New `tests/creator-world.test.cjs`:
  - every platform/wall end has an equal path, and non-geometry fields don't;
  - a raised platform is what a new world stands on (`surfaceY`), and reset restores it;
  - the campus is an exact mirror, so twins exist.
- Pose hash and live-play hash unchanged (`98287d45…`, `5ea96e02…`).
- `creator-browser.mjs` passes, extended with:
  - select the trophy-shelf platform and raise it 60 px;
  - running match updated;
  - twin edited in the same step;
  - saved, and present after a fresh reload.
- Playwright: clicking the platform on the canvas selects it; two undos restore layout and live geometry. Captures: `world_moved.png`, `world_ledge_after.png`.

## Limitations (honest)
- **Most platform art does not move.** Shelves, sinks, bleachers, stairs and trees are drawn as part of the room decoration. Moving a platform moves what fighters and objects stand on, and the overlay shows the real surface. Use it for layout/collision tuning, or keep art and surface aligned by eye.
- No adding or deleting platforms/walls yet. Physical objects (desks, tables, carts) can be added in Objects and work as platforms.
- Bot navigation (`campus.js` nav graph) is built from the original layout. Bots still path as before and may misjudge moved ledges.
- Doors, ladders, vents, depth doorways, lifts and rooms can't be moved (they are cut into the rooms and art). "Go there" only teleports; it does not handle depth-layer transitions specially.

# FightTab 1.41.0 | Character construction (Look) and asset management (Assets)

## Completed
- **Look** tab: every character colour palette is editable with a colour picker, live, in play and in every pose. Pick Harrison, Canary or Janny.
  - Harrison: his two school palettes.
  - Canary: her head/skin pigments.
  - Janny: her own head palette.
  - Shared by Canary and Janny: the girls' body and both school uniforms.
- Colours are stored as numbers (0xRRGGBB) under the new tuning root:
  - `look.girl.<uniform.<0|1>|body|head>.<key>`
  - `look.harrison.<northfield|suncrest>.<key>`
  - `look.janny.head.<key>`

  The save file, the server validation (`tools/serve.mjs` now accepts `look`), undo, A/B, Changes (shown as #hex), Versions and reload work unchanged.
- **Only colours that actually show are listed up front.** When the Look tab opens it measures each entry: it recolours it magenta for a moment, draws the sprite on both uniforms (standing and mid-attack), compares, and puts it back. It takes about half a second per character. Entries with no visible change go into a collapsed "No visible change in the measured frames" group, because they are unused by the current sprite art or only appear in rare frames. Measured: Harrison 28 visible / 12 not, Canary 32 / 30, Janny 23 / 32. The whole `BODY` table (skin/socks/shoes/hair/watch) is drawn only by the older body painter, so it is in the quiet group.
- A change gives the palette objects a new identity and clears the character cel caches. The renderer caches palettes by object identity, and this makes those caches miss.
- **Assets** tab, a catalogue of shipped art and sound:
  - All 29 object art assets as real thumbnails from the game data, with size, palette size, and how many are in the current level (same art choice as `pixcampus.js`). Each has a "Physics & placement" jump to Objects.
  - Character art sets and their source files, room art scenes, and the sound count (jumps to Sounds).
  - Links to the existing tools: Art Studio, Room art studio, Art direction, Pose lab, Supernatural lab, YO-motion lab.
  - Sources and build steps are stated, e.g. `docs/art-studio-library.json` → `node tools/art/studio.cjs build`.

## Verification (Linux, Node 22, headless Chromium)
- `node --test tests/*.test.cjs`: 482/482, zero failures or skips. 4 new tests in `tests/creator-look.test.cjs` cover:
  - every palette colour has a path whose value equals its hex;
  - set, identity refresh and reset;
  - clamping;
  - applying from a saved table.
- Pose hash `98287d45…377018b0` (12,542 samples) and the live-play pose hash `5ea96e02…6234d3`: both unchanged.
- `tools/qa/creator-browser.mjs` passes, extended with:
  - a Look colour edit (palette string changed, sprite changed);
  - Assets thumbnails drawn;
  - save and fresh reload keeping the colour.
- Playwright sweep over all 3 characters: every listed colour changes the sprite, and undo/reset restores the exact sprite hash. Screenshot `look_tab.png`: Canary's Northfield uniform recoloured green in a practice match.

## Limitations (honest)
- Colours only. Body proportions and shapes are not editable. Bone lengths are shared with the animation IK constants in canary-anim.js, so changing them would break foot planting. New characters, new garments and new hair still need code and art files.
- Palette letters without a certain meaning are labelled "Pigment X". Changing one shows where it is used.
- The quiet group is measured on two poses × two uniforms. A few of its entries may still show in other facings or expressions.
- Assets are browsed here and edited in the existing standalone tools; there is no import/replace of an image file from the editor.
- Looks are presentation only: they do not affect the simulation or online sync.

# FightTab 1.40.0 | Actions tab: general animation authoring (shared pose library)

## Completed
- Blocking regression fixed: 1.39.0's editor threw `ReferenceError: keyFrame is not defined` on load (`docs/js/creator/quick-edit.js`, the `FT.Creator` export named a removed function). Removed it; `tools/qa/creator-browser.mjs` passes again.
- New **Actions** tab (between Poses and Sprint look) edits the shared pose library: everything that is not an attack key. That is 63 stances/reactions/throws/grabs/getups/rolls (`P`), 75 movement and traversal poses (`M`: wall, ledge, mantle, vault, slide, dash, brake, landing, climb, carry…), 26 special-move poses (`SP`), nine 8-frame cycles (run, jog, walk, sprint drive, carry run, climb, crawl, guard shuffle, backpedal) and 4 vent poses. 240 poses / several thousand numeric values.
- Pick a pose and your fighter freezes in it on the real renderer (the game pauses; `CanaryAnim.setPreview` overrides only that fighter's displayed pose, matched by object or id). You get the magnifier, drag handles for the pelvis, chest, hands and feet (feet use IK targets where the pose pins them), sliders for every numeric field (body, arms, legs, foot targets, head seat, flare, head offset, crawl hand targets), copy/paste between poses, undo/redo, A/B and Save. Cycles have frame buttons and a Play cycle loop at 4–15 fps.
- Each pose shows who was **seen using it in play** (H/C/J). This comes from `tools/qa/pose-usage.cjs`, which traces reads of every library field during 3 seeded 4-bot matches plus scripted states. 126 of 240 were seen. It writes `docs/js/creator/pose-usage.js`, which is only loaded with `?creator=1`. Re-run it after adding poses.
- Engine: `CanaryAnim.POSE_LIBRARY` exposes the existing tables. At load, nested arrays that two poses shared are cloned, so one edit never leaks into another pose. The new tuning root is `anim.lib.<group>.<pose|frame>.<field>[.<j>]`. Edits flush the pose caches like other anim edits.

## Verification (Linux, Node 22, Chromium via Playwright and CDP)
- `node --test tests/*.test.cjs`: 478/478, zero failures or skips. That is 474 existing plus 4 new in `tests/creator-actions.test.cjs`: every library field is reachable, no shared nested arrays, an edit changes the displayed pose and reset restores it exactly, and the preview affects only the chosen fighter.
- Default output unchanged:
  - `tools/qa/creator-pose-hash.cjs`: 12,542 samples, `98287d4557579d925a69ec8742da8c848b7db8916ef920e45faaec15377018b0`, same as 1.39.0.
  - Live-play displayed-pose hash (all fighters, 3 seeded rivalry matches, every 3rd frame, 16,008 samples, 31 states): `5ea96e02…6234d3`, identical before and after.
- `tools/qa/creator-browser.mjs` (headless Chromium) passes, now including the Actions tab. It covers: Run cycle frame 3, a slider edit visible in `CanaryAnim.pose` and in a different fighter sprite from `FT.drawFighter`, copy/paste to frame 4, undo, the vent crawl reach rows, preview cleared on leaving the tab, and save and reload keeping the value. The test now sets a 1400×800 viewport.
- A separate Playwright check dragged Canary's near hand on `M.brake` in the magnifier; the shoulder/elbow angles changed, and one undo restored them.

## Limitations (honest)
- A pose the game copies at load time (shown as `·` / "not seen") may not change in play when edited. Typical cases are rare states, or special code that builds its own pose from a library pose. The preview always shows the edit.
- Library poses are edited in place. There is no "new action track" or new-state authoring yet; adding a brand-new animation still needs code.
- Some states layer procedural motion on top: gait physics, IK, carry and climb grips, depth-door turns. In play they can differ from the frozen preview.
- Airborne/hanging poses (`ground:false`) float above the floor in the preview, because the fighter stays where it stood.

## Next
Roadmap item 2: character construction and asset management. Then world construction, physics, VFX, audio, visual scripting and ability authoring. Breadth first.

# FightTab 1.39.0 | Once More — cross-character structural attack authoring

## Completed
- Canary retains her native stable-ID structural editing from 1.38.0. Janny and Harrison now have per-move structural wind-up and recovery authoring on both shared pose specs and Harrison's kinetic styles, using the actual `celFor` game pose pipeline. Added keys have persistent IDs, independent timing and easing, duplicate/remove/restore, numeric editing and existing rig handles, copy/paste of compatible channels, grouped undo and existing A/B and save paths. Original interior keys can be suppressed/restored for an individual move without modifying the shared underlying pose set. Existing original pose edits remain shared as before. No changes to hit data, default tuning or artwork.
- New canonical numeric paths: `anim.actionExtra.<janny|dummy>.<move>.<wN|rN>.created|enabled|fraction|bias`, `...pose.<field>[.<component>]`, and `anim.actionOriginal.<character>.<move>.<originalKeyId>.enabled`. New slots use fixed defaults and are allocated on path resolution, so old tuning remains valid and saved values load in any order. The `w`/`r` identifiers mean wind-up/recovery; fractions are relative to those regions. Original omission paths use authored identities and survive retiming, even when an original temporarily collapses onto an anchor. Removing a key is reversible and checks the saved protected paths (including native shared source pose/timing paths). Structural edits are per move; edit the original pose set to make changes shared by multiple moves.
- New layer interpolates native sampled numeric poses around authored keys, keeps native spatial limb azimuth and pinned-foot semantics, and leaves strike/release/stance endpoints alone. It skips throw chains and the separate blitz pose variant. Inserting changes interpolation between adjacent keys; do not interpret inserted default samples as guaranteed bit-identical curves after an edit. It is a practical extension of the native tracks, not a replacement of the three animation systems with a general arbitrary-channel animation engine. Very short intervals may not expose an integer playback frame, and some fractional keys may only be visible in the scrubber. Existing gameplay data is untouched; edited poses can of course affect visual hurtboxes where the game derives them from poses.
- Try: `CREATOR_ENGINE.bat` > Poses > Janny > 5L (Practice as Janny) > Insert recovery key. Harrison > 5H > Insert wind-up key. Edit lean, duplicate, move fraction, remove/restore, compare, save. Original shared key edits work as before. On grounded kinetic keys, foot target editing applies when the underlying pose is pinned. Original contact/barrage strike/release/stance endpoints are protected structurally; arbitrary active-window keys, throws, locomotion, new action track creation, exact 3D channel editing and unified authoring remain future work.

## Verification
- Linux Node 22.16.0: 474/474 automated tests (468 existing + 6 new), zero failures/skips. New tests cover live shared and kinetic pose changes, default/reset parity, original omission, protected strike boundaries, stable IDs, ordering and tied positions, unordered tuning application, and per-move isolation. Default pose hash: 12,542 samples, SHA-256 `98287d4557579d925a69ec8742da8c848b7db8916ef920e45faaec15377018b0` (matches same-environment earlier builds). JS syntax checks pass.
- Chromium test attempted with `/usr/bin/chromium --no-sandbox`. It timed out waiting for initial `[data-tab="poses"]`; no page exceptions reported by the harness, but no successful UI interaction. Browser coverage is therefore NOT verified. `tools/qa/creator-browser.mjs` now includes Janny/Harrison insert/duplicate/remove/undo/A/B/save/reload assertions; run in an unrestricted browser (Node 22+, CHROME_PATH if needed). No hardware FPS, Windows BAT double-click, direct human playtest, or multiplayer verification. Shipped tuning remains empty.

## Next for Claude — practical breadth before further polish
1. Run the browser smoke test first and fix any regressions in the new controls. Close only blocking structural attack defects. The keyframe milestone now supports all three fighters' principal attack systems; do not spend another usage cycle exhaustively polishing the same tool.
2. Move directly to a usable general animation/action-track authoring workflow (locomotion, throws, traversal, arbitrary supported channels, new/reusable action tracks). Reuse real canonical data and existing choreography tools. Expose limitations rather than inventing nonfunctional controls.
3. Establish usable versions of character construction, world construction, physics, VFX, audio, then visual scripting and ability authoring; integrate and deepen them after each functional workflow exists. Refer to the ordered roadmap below. Test real gameplay, save/reload and undo; maintain downloadable checkpoints. Functionality first, aesthetic overhaul postponed. Do not replace established game systems or introduce AI-generated artwork.

# 1.38.0 | Keyframe authoring
Canary attack intervals allocate stable IDs beyond the original three slots. Existing saves retain their numeric and eN paths. Insert, duplicate, remove and restore operate in Poses. Mark keys in timeline order, Copy and Paste across compatible channels on all three fighters. One pose fills all marked destinations. Multi-pose pastes require the same number of destination keys and use one undo step. Protected destinations block the whole transaction.
Windows Node 24.22.2: 468/468 tests. Same-environment pose hash unchanged across 12,542 samples (41ed3f1eb7acd6f6fabe26a50615ff2c71634dd1b754b33c6643956acd2ae4fe). Edge headless on Windows: real practice and attack, five added keys in one interval, multi-paste, undo/redo, A/B, save to a disposable project and re-read from a new page. No uncaught exceptions in that scenario. No hardware FPS or human playtest.
Next: extend attack structures to shared and kinetic tracks. Extend the pose editor to action choreography, then continue phases 3–10 of the functional roadmap. Shipped tuning is empty.

# FightTab 1.37.0 | Once More pass 2: multi-key intervals and reversible original keys

## Completed
- Canary attack tracks now have three stable slots per original interval. Existing `eN` paths are unchanged; new `eN_1` and `eN_2` slots start at quarter and three-quarter fractions. Their positions can cross; a deterministic tiny separation resolves identical fractions, preventing zero-width cubic segments without order-dependent save application. Pose edits stay on their stable IDs. Original non-contact keys can be disabled and restored via `anim.canaryOriginal.<move>.<id>.enabled`; original pose/time/bias paths survive. Contact and stance endpoints remain fixed. Shared attacks keep existing pose links. UI provides insert/add/remove/restore buttons and reselects by stable ID after structure or ordering changes. Structural toggles check saved protected descendants (including original time/ease/pose paths). No shipped tuning, gameplay balance, artwork or aesthetic changes.

## Verification
- Linux Node 22.16.0: `node --test tests/*.test.cjs` 467/467 passing, zero failures/skips. Two new tests cover multiple slots, crossing, tied times, different tuning application orders, real pose sampling, non-contact key removal, contact protection by absence of a removal path, restoring edited values and shared tracks. `node --check docs/js/creator/quick-edit.js` passed.
- `node tools/qa/creator-pose-hash.cjs .` matched the 1.36.0 Linux baseline exactly: 12,542 samples, SHA-256 `98287d4557579d925a69ec8742da8c848b7db8916ef920e45faaec15377018b0`. The default game pose behavior is unchanged.
- Local Node creator server responded to the status endpoint. Direct Chromium navigation was blocked by environment policy (`ERR_BLOCKED_BY_ADMINISTRATOR`), so native UI interactions, save/reload via UI, actual choreography, Windows BAT, multiplayer and hardware FPS were not independently verified in this pass.

## Next
1. Finish structural authoring: arbitrary capacity/track creation, copy/paste, improve selection and timeline ergonomics, extend to shared Janny/Harrison attack specs and kinetic tracks. Current Canary capacity is three added keys per original gap; disabled originals retain gap anchors. Validate protected saves and actual browser interactions in an unrestricted environment.
2. Continue the ordered roadmap below. Functionality first; no cosmetic redesign until the foundation is complete.

# FightTab 1.36.0 | Once More: stable additional attack keys

## Completed
- Canary attack tracks now support one optional, editable key in each original interval. In Poses, select an original key, then Insert before/after. Remove added key disables it while keeping its edits for undo and reactivation. New slot IDs `e0`, `e1`, … never renumber existing numeric keys. Contact remains fixed. Shared tracks retain their established links. Slot position is a fraction between original neighbours. The default pose is a sample of the authored midpoint; insertion can affect cubic tangents.
- Registered canonical paths `anim.canaryExtra.<move>.<slot>.enabled|fraction|bias|pose.<field>`, real runtime interpolation, existing undo/redo, A/B, save/export, protection and version mechanisms. Original poses, frame data, hitboxes and shipped tuning unchanged. No aesthetic redesign or generated art.

## Verification
- Linux Node 22.16.0: original ZIP 463/463; new build 465/465; zero failures/skips. Two additional tests cover stable IDs, real pose sampling, fraction and bias limits, removal/reactivation, original edit preservation, shared tracks, and tuning application. Command: `node --test tests/*.test.cjs`.
- Same-environment comparison with `node tools/qa/creator-pose-hash.cjs .`: both baseline and new build produced 12,542 identical pose samples, SHA-256 `98287d4557579d925a69ec8742da8c848b7db8916ef920e45faaec15377018b0`. Historical Windows hash below differs; the comparison here uses the same Linux environment for both versions.
- Direct Chromium URL navigation was blocked by environment policy. In a fallback Chromium inline-script harness, actual UI clicks and keyboard actions inserted e1 on Canary 5M, edited lean to 37, compared A/B, removed, undid/redid, saved through a bridge to the real Node creator server in a disposable project and restored on a fresh page. The tested data persisted. One `Failed to construct 'URL': Invalid URL` startup exception occurred under the about:blank harness; screenshot showed the editor controls but no rendered game scene. This is not a clean end-to-end native browser or visual-quality pass. No human playtest, Windows BAT double-click, full pointer rig drag, FPS or multiplayer check. Shipped tuning is empty as in the baseline.

## Ordered functional roadmap
1. Finish unrestricted structural animation authoring: remove/restore original non-contact keys with stable identities; support multiple arbitrary inserted keys per gap, copy/paste and selection-safe timelines; extend to Janny/Harrison shared and kinetic tracks. Ensure protected edits survive history loads and structural operations.
2. Advanced animation: easing curves, locomotion, throw tracks and arbitrary channels.
3. Rig and character construction: canonical skeletal topology and editable art assets.
4. World construction: structural walls/floors/rooms/portals/layers and live selection.
5. Physics authoring: constraints, collision geometry and behavior.
6. General VFX authoring and reusable render-backed effects.
7. Audio authoring and event routing/import.
8. Visual scripting and 9. custom supernatural ability authoring.
10. Integration, asset interchange, human playtesting, regression and performance QA.
11. Only then sensory craftsmanship: necessary tools enjoyable, no new gimmicks; function before decoration, speed before spectacle, precision without stiffness, calm at rest and depth without clutter.

The remaining items are not implemented in this checkpoint. Existing features and original documentation follow.

# FightTab 1.35.0 | Recovery poses and project persistence

Launch CREATOR_ENGINE.bat with Node 18+ installed. F2 toggles the dock, F6 pauses, F8 compares saved and experimental values. The game, source, tools and original project history are included.

## Completed in this checkpoint

- Direct editing of all four existing alternate Canary recoil poses across eight moves. In Poses, try Canary > 2H > On miss, or 6M > On block. Sliders, rig handles and the timeline use the existing pose data. The preview includes extra whiff recovery time and restores the fighter's contact and block flags on exit. Other moves using the same recoil are listed in the dock.
- Prop creation can use variants drawn from the match and hub layouts. Add, mirror, undo, redo, save and export use the existing placement paths.
- Full-track retiming now moves neighbouring keys in a safe order on load, A/B and grouped undo/redo. A saved sequence can move several keys beyond their old neighbours.
- Versions > Export tuning.js downloads current tuning, including experiments, tags and variants. Local saves compare against the project loaded by the editor and report concurrent edits. The server serializes writes and preserves distinct history entries for rapid saves. Protected paths are checked by grouped undo/redo and object placement operations. Older undo records expire after saving.
- Carries forward the 1.34.0 VFX lenses, incoming Canary transition bias, Harrison shared attack editing and version-load fixes below. Shipped tuning is the original empty project.

## Verification

- Windows, Node 26.13.1. Extracted 1.33.0 baseline: 459/459. This build: 463/463, zero failures or skips, using node --test tests/*.test.cjs. New regressions cover transition sampling and reset, eight alternate recoveries, optical settings, and neighbouring key restore order.
- Default poses compared across all three characters, every defined attack with hit data, each integer frame and three outcomes (hit, miss and block). Both archives produced 12,542 identical JSON pose samples by SHA-256: 41ed3f1eb7acd6f6fabe26a50615ff2c71634dd1b754b33c6643956acd2ae4fe. Reproduce with node tools/qa/creator-pose-hash.cjs . in each source tree using the same script.
- Existing doorway-bench.cjs, eight bots over 1,200 ticks per trial, six trials. Baseline median 91.93 ms, current median 90.01 ms for the simulated run. Final fighter fingerprints matched. These are simulation timings on this machine.
- Headless Chrome on Windows, local creator server and a disposable project copy. Pointer and keyboard checks exercised Canary practice, key selection, timing bias 1 to 2, F8-equivalent A/B control, undo/redo, 2H miss lean 38 to 44 and 6M block lean to -20. Hit mode cleared the block preview. Harrison acL4 opened and held. Momentum exchange duration 2 generated a 0.4-second preview event. Two wet cones appeared on add, disappeared on undo and returned on redo. Save/reload restored pose values, VFX and variant placement paths.
- Version load was also invoked through the editor API. A ladder override was removed and restored by grouped undo. Two neighbouring times (.90/.95) survived A/B, undo and redo. A competing project save was simulated through the server. The stale editor reported the conflict and retained its experiment. Zero uncaught page exceptions during the successful interaction run. A separate Chrome export completed as tuning.js.
- Inspected the live recovery magnifier capture. No human playtest, audio listening, FPS/GPU benchmark, multiplayer session, or BAT double-click test. The tests sampled recovery numeric edits and selected placement variants; exhaustive hand-dragging of the new recoil joints and hub editing are outstanding.

## Remaining against the assignment

| Area | Status and next functional work |
|---|---|
| Play, inspect and compare | Working for covered fighters, moves, props, doors and ladders. Additional viewport targets include vents, interior entrances and spatial layers. |
| Canonical assets, save and undo | Working for registered numeric tuning and existing variants. Export covers tuning. Standalone art/audio lab outputs and complete project asset interchange remain partial. |
| Rig, attack and animation authoring | Partial. Existing joint manipulation, attack frame data, retiming, shared keys and recoil edits work. Key insertion/removal, arbitrary tracks, throw choreography, editable skeleton topology and broad locomotion authoring remain open. Next priority is stable IDs for inserting and deleting keys without retargeting existing manual edits. |
| Physics, environment and construction | Partial. Profile and prop physics, variant placement, mirroring, door and ladder settings exist. Structural walls, floors, rooms, portals and layer construction remain open. |
| Audio and VFX | Partial. Existing sample audition/gain/pitch and two render-backed lens recipes. Importing or recording sound, event routing, and general effect authoring remain open. |
| Visual scripting and ability authoring | Unimplemented. Existing hard-coded powers and presentation previews do not constitute an ability graph editor. |

# FightTab 1.34.0 Creator Engine checkpoint

Based on the supplied 1.33.0 key-timing archive. Launch CREATOR_ENGINE.bat for the editor or PLAY_FIGHTTAB.bat for the game.

- Poses > Canary > attack > key > Timing bias edits the incoming transition. Scrub the interval to compare it. Values below 1 anticipate and above 1 delay progress along the existing interpolation. The key and its frame stay fixed. Harrison's shared attack-spec moves now open from his own list.
- VFX exposes the existing momentum exchange and partial time-resume lenses. Radius, strength and duration feed the real renderer. Preview creates a presentation event in the current match. No combat event or ability fires.
- A loaded variant/history snapshot now removes absent per-instance overrides, respects asymmetric mirror values and can be undone as a batch. Crash recovery skips locked paths.
- Canonical paths are anim.canaryEase.<move>.<key> and vfx.<exchange|resume>.<radius|strength|duration>. The tuning file ships at the source defaults.
- Node 26.13.1, node --test tests/*.test.cjs, 460 passed, zero failed or skipped. Windows headless Chrome with pointer and keyboard interaction verified Canary practice/key edit, A/B, undo/redo, Harrison acL4 hold, exchange VFX event delivery, project save and reload. Programmatic version-load probe and UI undo/redo restored a ladder override. Reset save was empty. Zero uncaught page exceptions on the successful run.
- Partial: fixed attack-key authoring, rig posing, combat and physics tuning, placement and local door/ladder settings, sample gain/pitch and two VFX recipes. Missing: key insertion/deletion, general rig/locomotion and throw authoring, structural room/connection building, ability graphs and integrated audio asset authoring. Existing labs and CLI tools remain in the package.
- No human playtest, visual quality judgment, audio listening, LAN session, hardware frame-time benchmark or BAT double-click test. Browser used the BAT's Node server entry point.

# FightTab 1.33.0 — Creator Engine: key timing

- canary-anim.js: `HARRISON_TIMING[fam][style].single|barrage = {load, chamber, recovery}` replaces the literal shares in kineticCel (defaults .3/.72/.5 and .35/.7/.55; `rest()` keeps the original literals at the defaults so output is bit-identical); `CANARY_TIMES[move][i]` getters/setters on bullyTracks key times (clamped strictly inside neighbours and on its side of contact, acH2Shove follows acH2); `ATTACK_TIMES[spec][a0..|ft0..]` getters/setters on the A/PURSUIT key weights (min .05). Paths `anim.harrisonTime.*`, `anim.canaryTime.*`, `anim.attackTime.*`; time edits flush the attack frame caches.
- Proven identical: all-character attack pose hash (8288 poses) a9c406b0… and bot-match hash f0bed3c5… unchanged.
- Editor: Key timing group under each key (registry `timingGroups`); key buttons show their frame (`f10.8`); after a timing change the buttons, neighbour slider limits and the held frame update without rebuilding the panel (`queueTiming`). Typed values: Canary/attack times are recorded as the value the game clamps to; Harrison load/chamber are clamped to the shown limits. Lone wind-up / follow-through key lengths are hidden (no effect).
- Tests 459/459 (+4). Chromium: Harrison 5H load .3 -> .5 moves the key f4.5 -> f7.5 and the held fighter, chamber min follows; Canary 5M wind-up 1 .49 -> .2 (f3.92 -> f1.6), typed .99 clamps to .73, undo; Janny 5L follow-through length 3 shifts the next key f11 -> f12; save -> reload -> gotoPath -> reset -> save empty. Earlier pose / door / ladder / selection scripts pass. No page errors.
- Not done: easing curves between keys, adding/removing keys, Canary missed/blocked recoveries and throws. No human review of retimed attacks. No human playtest.

# FightTab 1.32.0 — Creator Engine: poses for Canary and Janny

- canary-anim.js: Canary's tracks (bullyTracks) expose their in-between keys (0<t<2) as `CANARY_KEYS` (each key its own copy; acH2 still enters from 5H's contact, acH2Shove shares acH2's keys); shared attack specs (A + PURSUIT, used by every Janny attack and Harrison's acL4, kineticPunch(Air), liftPalm and flight moves) as `ATTACK_KEYS` (each key its own copy; hit and smear used to share limb arrays; smear still points at the last wind-up limb). Helpers `canaryKeyTimes/canaryKeyFrames`, `attackSpecName`, `attackKeyFrames`, `flushPoseCaches` (attack frame / Canary frame / ribbon caches; tuning.js calls it on `anim.canary|attack` set/reset).
- Proven identical: hash of every attack pose of all three characters (all moves, every frame, hit and whiff: 8288 poses) is the same before/after (a9c406b0…); bot-match hash unchanged (f0bed3c5…).
- Editor: Poses tab character buttons (Harrison / Canary / Janny) + Practice as …; per-move key lists with names (Wind-up n / Release / Contact / Follow-through n), exact frames, greyed hidden keys; handles/ranges/onion skin generalised; users list across characters; gotoPath/selection Pose link for any of the three. registry `keyPoseGroups(prefix)`.
- Fix (editor, pre-existing): an experiment value of `null` ("remove the saved value") on a path with a code default was sent to the server (HTTP 400) and applied as 0 live; now it means the code default.
- Checks: every Canary key (231) shows exactly on its frame and an edit changes it; 245/248 Janny keys change their frame (3 = roundhouse follow-through, engine sets them; noted in the editor). Yaw / pelvis height / lean edits change the rendered magnifier for both. Tests 455/455 (+6 creator-poses-all). Chromium: Canary 5M hold contact (exact key, onion prev/next), drag hand, lean slider live, undo; Janny 5L hold, drag; save -> reload values applied -> gotoPath -> reset -> save empty. Harrison pose scripts pe1–pe3 pass. No page errors.
- Not done: Canary's missed/blocked recovery poses, throws, entry/settle stance, key timing; no human review of any edited pose. No human playtest.

# FightTab 1.31.1 — Creator Engine: own-value lists update instantly

- quick-edit.js: the "Doors / Ladders & ropes with their own values" lists live in `.ce-ownlists` (`ownListsHtml()`). `applyPath` queues a microtask redraw of just that box for any `door.*` / `ladder.*` path, so typing, ⌂, undo/redo, F8 A/B, Discard and loading a version all update it; the rest of the panel is not rebuilt.
- Chromium: list appears / changes / shrinks / empties on each of those actions; same DOM panel before and after (no full redraw). Tests 449/449; lad1/door2/level1/sel1/add1/drag1 pass; smoke: editor absent in normal mode. No page errors.

# FightTab 1.31.0 — Creator Engine: per-ladder settings

- `ladder.<set>.<i>.<speed|reach|jumpUp|jumpSide>` (i = index in `world.climbs`): overrides stored on the ladder entry or the rope's anchor (`.rules`; world ropes now keep `src`). `FT.climbRule(l,k)` (util.js) = override, else shared (`speed`: 1 / `climb.ropeSpeed`; `jumpSide`: `climb.jumpSide` / `climb.ropeJumpSide`). fighter.js grab, climb speed and jump-off read it. Server accepts `ladder`.
- No overrides = identical simulation (same 4-match hash f0bed3c5… as 1.29.0/1.30.x).
- Editor: This ladder only / This rope only group (grey inherited values, ⌂), Mirror links the twin (same kind, x -> TOTAL - x), list of ladders/ropes with own values + Select, labels and gotoPath for ladder paths. Grab distance min 12 (bots line up within 12 px; shared `climb.reach` min also raised from 4 to 12 in the editor). Changes reach the running match at once (world ladders are the layout objects).
- Tests 449/449 (+2: override per ladder only, 2× speed climbs twice as fast, rope override via anchor; every shown value exists, reach min ≥ 12). Chromium: click ladder -> group, own speed 2 + mirror twin, live climb 117 px/250 ms (2×), ⌂ removes both, undo, rope jumpSide 9 + twin, save -> reload -> list/Select/gotoPath -> reset -> save empty. door2/level1/sel1/add1/drag1 still pass. No page errors.
- Not done: hub ladders not browser-tested; own-value list redraws only on panel render (fixed in 1.31.1); no "closed ladder" option (would break bot roof routes). No human playtest.

# FightTab 1.30.1 — padlock art on locked doors

- pixcampus.js `drawPadlock`: hand-placed pixels on the art grid under the handle of a closed, locked door (dw > 10): steel staple and shackle (lit left / shaded right leg, palette `steel`), 6×5 brass body (`gold` ramp: upper-left highlight cluster, shade column, dark base, keyhole), 1-px contact shadow in the leaf's own shadow colour. Not drawn when unlocked, open or broken. Verified by 5× magnified captures from the real renderer on a Northfield (wood) and a Suncrest (burgundy) door, plus unlocked and swung-open states. Tests 447/447; door script passes. No human review of the art yet.

# FightTab 1.30.0 — Creator Engine: per-door settings

- `door.<set>.<id>.<field>` stores overrides on the layout door entry (`d.rules`); `FT.doorRule(d,k)` (util.js) = override or shared `FT.DOOR[k]`; sim.js uses it everywhere FT.DOOR was used. New `locked` field: fighter interact shows "LOCKED" (blocked event with locked flag) and does nothing; slams/hits still break it; bots at a locked door on their route tap toward it and use heavy attacks (buttons only). Pixel door crack lines scale with the door's own hp; stopped-time door sprite cache key includes rules.
- No overrides = identical simulation (same 4-match hash as 1.29.0).
- Editor: This door only group (rows with `inherit`: grey shared value, ⌂ = back to shared via `setExp(p, null)`), Mirror links the twin door (same undo step via `linked()`), list of doors with own values + Select, live status shows own hp and 🔒.
- Tests 447/447 (+3: override beats shared and stays per door; locked door blocks hand opening but breaks; bot breaks through a locked door in a rivalry match). Chromium: select door, lock (twin locked too), interact -> LOCKED, own hp 6 live, ⌂ back, shared change flows to inheriting door, undo, save -> reload -> list/Select -> unlock -> save empty. Earlier scripts pass. No page errors.
- Not done: padlock art on locked doors, per-ladder settings, hub doors not browser-tested. No human playtest.

# FightTab 1.29.0 — Creator Engine: doors and ladders

- Door rules hoisted to `FT.DOOR = {hp:3, openFrames:26, slamFrames:60, cooldown:24, slamSpeed:8, propSlam:70, smash:95, glassSpeed:14}` and ladder rules to `FT.CLIMB = {reach:20, jumpUp:7.5, jumpSide:3.4, ropeJumpSide:6.2, ropeSpeed:.85}` (util.js; sim.js/fighter.js read them; pixcampus crack lines scale with hp, identical at 3). Proven identical: 4 seeded 4-bot rivalry matches × 9000 frames (12 slams, 250 door uses, 8325 climb frames) hash the same before/after.
- Paths `doors.*`, `climb.*` (+ existing `fighters.<char>.climbSpeed`); server accepts them. Click doors (FT.campus.doors), ladders and ropes (world.climbs); new **Doors & ladders** tab: live door state (refreshes every 200 ms), Open it / Repair (world only), door + climbing groups. Changing `doors.hp` updates undamaged doors in the match.
- Tests 444/444 (+creator-level: every exposed value exists; doors.hp 5 needs 5 hits; openFrames; climb.reach). Chromium: click door -> tab + status, hp 5 live, Open/Repair, F8, click ladder, climbSpeed, save -> reload keeps both -> reset + save empty; sel1/drag1/add1 still pass. No page errors.
- Not done: moving/adding/removing doors or ladders (walls, rooms, nav, baked art), per-door settings, depth doorways/vents/lifts selection. No human playtest.

# FightTab 1.28.0 — Creator Engine: add, duplicate and delete objects

- Delete: `place.<set>.<i>.off = 1` (World skips `off` layout entries). Add: `place.<set>.new.<kind>.<variant|none>.<n>.<x|y>` appends an entry marked `added` to the layout list (tuning.js `setNew`); reset marks it `gone` (slot kept so indices never shift). Mirror twin of added `n` is `nm` at TOTAL-x. `null` in editor experiments = "remove a saved value" (deleting an added object that is already saved); `near` treats null like undefined so it never reaches the file.
- Editor: ＋ Add in front of you (Objects tab, per kind), Ctrl+D / ⧉ duplicate, Delete / 🗑, Deleted level objects + Restore; syncPlace creates/removes world objects live (removeWorldProp clears ground/riding refs and releases a carrier).
- Tests 441/441. Chromium script: Delete key removes trash can + its mirror, undo/redo/Restore; add chair in front of Harrison (+ mirror), drag it (new.* paths move), Ctrl+D duplicate then Delete it, F8 A hides / B shows the added chair, Save -> reload keeps added chairs and the deletion; deleting the saved chair + restoring + Save -> empty file. No page errors. 1.27.0 drag script still passes.
- Not done: variant picker when adding, rotation, overlap check, doors/ladders. Hub add/delete not browser-tested. No human playtest.

# FightTab 1.27.0 — Creator Engine: drag objects in the game

- Press on an object and drag: game pauses while held, object follows the cursor and rests on the highest floor/platform/upright desk under it (`surfaceBelow`: `World.cushionFloor` at three x samples + blocking prop tops). Drop = new start spot, path `place.<match|hub>.<i>.<x|y>` (index into the layout's props list; `World` now tags layout objects with `home = i`, no gameplay effect). One undo step; A/B, Save, reload, ⌂ reset; Esc cancels. Match campus: mirrored twin (`x -> TOTAL - x`, found from code defaults) moves too unless Mirror is unchecked. Objects tab shows a Placement section for the selected object. Spawned objects move for the match only.
- **Fix:** `tools/serve.mjs` rejected `props.*` paths, so saving Object values from 1.26.0 failed with HTTP 400 (my 1.26.0 test never pressed Save on one). Now accepts `props` and `place`; a test checks every tuning root is accepted by Save.
- Tests 440/440. Chromium script: drag trash can 90 px while playing (paused during drag, resumed after, twin moved to TOTAL-x), drop onto a library desk (y = desk top), undo/redo, F8, Esc cancel, click still selects, Save -> file has the place paths -> reload keeps the spot -> reset + Save empties the file; Object value save works. No page errors.
- Not done: add/delete/duplicate objects, rotation, overlap checks on drop, doors/ladders. No human playtest.

# FightTab 1.26.0 — Creator Engine: click to select in the game

- Hover outlines fighters and physical objects with a label; click selects (amber) and opens the most relevant panel: the attack a fighter is performing, otherwise their Character values; objects open the new **Objects** tab. Selection bar with Character / Attack / Pose shortcuts; empty click clears. Overlay is a separate editor canvas (no drawing into the game frame); layered interiors only pick what the camera's layer shows; split-screen picks the viewport under the mouse. Editor binds once `Game.cv` exists.
- **Objects**: `props.<kind>.<mass|hp|bounce|friction>` (named view of `FT.KINDS` in tuning.js); editing also updates objects already in the world (hp only for undamaged ones). Size is deliberately not exposed.
- Tests 439/439 (+`creator-objects.test.cjs`). Chromium script: click opponent -> Canary Character, click trash can -> Objects (weight 5 -> 25 applied to the live object, A/B and undo restore 5), paused Harrison 5H -> Attacks 5H, Pose shortcut -> Poses holding, empty click clears; no page errors.
- Not done: doors/ladders/vents/rooms selection, exact sprite outlines, gizmos to move objects. No human playtest.

# FightTab 1.25.0 — Creator Engine: onion skin + drag joints (Poses tab)

- **Onion skin** in the magnifier: the previous key (blue) and next key (orange), captured from the real renderer (hold on neighbouring keys for 3 frames each, per-pixel majority vote finds the background, only Harrison's pixels are tinted, never drawn over the live pose). Brief flicker in the main view while capturing.
- **Drag joints**: pelvis (square, x/y), chest (diamond, lean), hands and feet (circles). Damped Gauss-Newton over the key's own values through the real pipeline (CanaryAnim.pose -> preparePose foot IK -> skeleton -> projector), so barrage mirroring and IK are respected; mirrored pulses are detected by perturbation. One drag = one batch undo entry. Handles only on exact keys. Measured: hip/foot/air-kick-leg land within ~2 magnifier px of the cursor; a hand stops at full arm reach.
- **Fix (found while building this)**: Milestone 2 showed sliders that could not change anything: leg angles for punches and for ground kicks (legs follow the foot targets by IK), the striking elbow on barrage contact/follow keys (vary() locks it straight), and foot targets for the air-only round kick. The registry now shows only live values (`styleUsers`), and `tests/creator-poses.test.cjs` proves every exposed value on every key changes the skeleton for some attack using it.
- Tests 438/438. Not done: elbow/knee handles, key timing, adding keys, Canary/specials. No human playtest.

# FightTab 1.24.0 — Creator Engine, Milestone 2: Pose editing (Harrison's attacks)

- **Data**: Harrison's hand-authored attack keys (load, chamber, contact, follow-through, recovery for punch styles straight/upper/hook/drive/back and kick styles thrust/rise/round/sweep/axe) moved out of `kineticCel` into `FT.CanaryAnim.HARRISON_KEYS` (named fields); `harrisonStyle(id, move)` says which style an attack uses. Proven output-identical: 7,052 poses (38 kinetic attacks × ground/air × standing/running × every frame) byte-identical before/after. Tuning path `anim.harrison.<punch|kick>.<style>.<key>.<field>`.
- **Editor (Poses tab)**: pick an attack or the last one used; Harrison freezes on a key in the real game (paused) with a sticky live magnifier (2-6×, nearest-neighbour copy of the game canvas); key buttons, timeline scrub, F7 frame step, loop at ¼/½/1×, Try it; sliders for body/arms/legs/foot targets; shared-style notice; ⚠ when a grounded foot can't reach its IK target; leaving the tab, Stop holding or unpausing restores the fighter exactly.
- Tests 437/437 (+4 `creator-poses.test.cjs`: style coverage, live edit + exact reset, no data mutation by barrages, shared edits mirrored on alternate pulses). Chromium (Playwright) acceptance: hold on each of the 5 keys of 5L, sculpt contact arm 91→130 visible in the magnifier, IK warning appears and clears on undo, scrub/F7/loop, stop-hold restore, try it, air attack jM, save → reload keeps the pose, Changes → Open jumps to the pose; normal game loads no editor code; no page errors.
- Not done: onion skin, drag handles on limbs, key timing editing, adding/removing keys, Canary's attacks, Harrison specials/momentum moves, locomotion beyond sprint profiles. No human playtest; Windows BAT not run.

# FightTab 1.23.0 — Creator Engine, Milestone 1: Quick Edit

- **Play-first editor** (`CREATOR_ENGINE.bat`, `node tools/serve.mjs --open --creator`, or `?creator=1`). Dock with Character / Attacks / Sprint look / Sounds / Changes / Versions tabs; changes apply live as experiments; A/B (F8), pause (F6), frame step (F7), slow motion, undo/redo, reset to saved or code default, last-attack chip and ▶ Try it, sound preview, tags incl. protected (locked), named variants, save history, crash-recovery autosave.
- **Canonical data**: `docs/data/tuning.js` (`FT.TUNING = {version, values, meta, variants}`), applied at startup by `docs/js/tuning.js` in the normal game too. Path grammar and agent rules: `CREATOR_FOR_AGENTS.md`. User guide: `CREATOR_ENGINE.md`. Audit of earlier tools: `CREATOR_AUDIT.md`.
- Editor code (`docs/js/creator/`) loads only with `?creator=1`. Server save endpoints only with `--creator` (writes the file + `docs/data/history/`). `Game.timeScale`/`Game.stepOnce` hooks are inert otherwise.
- Also in this build: 1.22.9 flare anchoring + Harrison run pass, sound gain/pitch hooks in audio.js.
- Tests 433/433 (+7 creator tests). Browser acceptance by Playwright script in Chromium (run 6→9 measured in play, A/B, 5L barrage knockback on all 12 pulses, try it, undo/redo, sound, protect, variant, save → reload persists, history load + discard, no page errors). Not done: pose/keyframe editing (Milestone 2), click-to-select in the viewport, props/environment, visual scripting; Windows BAT not run; no human playtest; online peers need the same tuning file.

# FightTab 1.22.2 — Harrison barrage hit fix + flurry animation; see FightTab_1.22.2_QA.md

# FightTab 1.22.1 — vent/crawl sound pass (placeholders), transition review, hub audit; see FightTab_1.22.1_QA.md

# FightTab 1.22.0 — Layered World + Momentum Articulation (merge)

Merge of the layered-world line (1.20.0 to 1.21.2: layers, interiors, vents, crawl) with the momentum line (1.19.90 to 1.19.93: universal door polish, elastic space, momentum sources, momentum articulation). Three-way merge from the shared 1.19.89 base; nothing from either side was dropped. Only intentional integration change: the bathroom entrance now sits beneath the return-stair landing (1.19.90), so the whole interior stack (bathroom, closet, ducts) is hosted by the stairwell and stays depth-aligned behind it (x0 = entrance - 150). The hall-exit grate (formerly dropping into the hall) now drops onto clear floor beside the stair landing. Details in FightTab_1.22.0_Merge_QA.md.

# FightTab 1.21.2 — Crawl: planted hands and feet, rig-level flat hands

- **Crawl gait rebuilt on the rig's IK contacts.** Each hand and foot is a floor-pinned IK target for its whole stance (stance sweep 16 art units, duty 0.44), then swings forward with a lift. Stride length is derived from sweep/duty (`CRAWL_LEN` ≈ 54.5 world px) so a planted hand does not slide. Speed/phase blends continue to come from distance, so rest ↔ gait is continuous. `FT.CRAWL_SPEED` is now 4.0 (was 4.5) because the planted stride cannot be stretched to 4.5 px/tick without a frantic cadence. Head lifted (`hd:[2,-4]`) so the face and reaching arms read; small yaw sway only.
- **Rig rule (all poses): a hand whose wrist is at floor height lies flat**, palm down, fingers forward, drawn from rig primitives (capsule ink/skin/shade) the way a planted foot is. Opt out with `pose.noHandPlant`; grips, held props, hero hands and trombone grip are untouched. Applied in the native-density (in-game) arm path. Not done for the `volumeRig` path (still the existing palm plate) and not generalised to elbows/knees beyond the existing planted-foot and kneel-knee behaviour.
- Tests: 401/401 → crawl-anatomy has contact tests (hands/feet at floor height in stance, pinned to under 1.2 px while the body travels, lifted in swing, continuity incl. IK targets) and a rig test for the flat-hand rule.
- Verification: Chromium slow-motion capture of a held-D crawl in the real game render. Not tested: live multiplayer, hardware FPS, volumeRig path, hand flatness on non-crawl poses beyond the generic rule.

# FightTab 1.21.1 — Vents: faster crawl, ambush drop, fluid crawl animation

Design follow-up after play feedback ("it feels slow"). The crawl is now `FT.CRAWL_SPEED` 4.5 px/tick (was 2.3; closet grate to bathroom grate about 2 s, to the hall grate about 4 s total) with snappier acceleration. A vent is now a flank: dropping out of a grate starts a 50-tick **ambush window** (`FT.AMBUSH_TICKS`, `f.ambushT`) and the first hit landed in it deals x1.3 damage (`FT.AMBUSH_BONUS`), once (`ambush` event). The crawl animation is rebuilt the way the inertial run is: a continuous, distance-driven procedural gait (`CanaryAnim.crawlPose(u)`, stride `CRAWL_LEN` 72) with diagonal limb pairs, torso bob at twice the stride frequency, shoulder twist, pitch sway and a lifted head (`hd`), blended out of the rest pose by speed; no stepped cels. Tests 400/400 (+4: continuity of the gait, blend out of rest, ambush window/bonus). Map crawl labels follow the speed.

# FightTab 1.21.0 — Layered World (Checkpoint D: final)

Final package of the layered-world assignment (checkpoints A-D, see the 1.20.0 / 1.20.1 / 1.20.2 entries below and FightTab_1.21.0_QA.md).

New in D: bots now follow a foe through the bathroom door and the closet passage (aggressive bots only, `aggr > .4`; they never chase into ducts, and cautious bots stay out); the camera keeps the closet's ceiling grate below the scoreboard (extra top room for layered rooms) and centres the low duct in its viewport; the campus map shows hidden rooms behind the main campus (checkpoint C follow-up). Verified: sim cost unchanged vs the 1.19.89 baseline (doorway-bench, within noise), render cost per frame unchanged within noise (7-10 ms CPU in hall/bathroom/closet/duct on the software canvas, 60 fps held), split-screen with one player in a duct and one in the hall renders independent viewports. Tests 396/396 (3 new bot-pursuit tests in `tests/layers.test.cjs`).

Layer summary: layer 0 main; layer 1 interiors (bathroom, closet) at the same world x as the hall they hide behind, entered by F through a depth door (no fade/teleport) or a same-floor passage; layer 2 ducts (60 px, crawl only) reached through ceiling grates. Everything shares one physics world; collisions are per layer (island offsets), doors/breakables/state are shared, carry/throw through doors, Harrison momentum, Canary stop and Janny behave as before. Art only through the art agent gate; no generated images. Not done / next: live multiplayer test of the new states, Windows BAT run, hardware FPS, hub-campus layer visuals, map click-to-ping in the hidden view, a sound cue for crawl/hoist, a second vent route for variety.

# FightTab 1.20.2 — Layered World (Checkpoint C: vents and crawl)

A third traversal layer. A ceiling grate above the top closet rack is an entry to a maintenance duct on layer 2 (y offset -3600, same world x). Stand on the top rack with empty hands and press F: a reach, hoist and hang animation plays (16 ticks, body held in place, a hit cancels it) and an aperture transition brings the duct into view. Inside, Canary crawls hands-and-knees at a fixed slow speed (`FT.CRAWL_SPEED`, see 1.21.1): no jump, dash, attack or carry. F under a grate hangs and drops you into the room below with no damage (bathroom ceiling grate, and a hall grate further along); there is no fast travel. Carrying a fighter, a banner or holding is denied (`ventdeny` event, no state change). Six vents exist in total (three per hall, mirrored for both halves).

Implementation: `FT.campus.vents`, `FT.Vents` (near/request/advance/transfer) in `campus.js`; duct rooms (layer 2, theme `vent`, h 60) built by `FT.Layers.duct`; states `crawl` and `vent` in `fighter.js`, appended to the `STATES` net list in `main.js`; crawl hitbox 44; the duct is drawn with the same spatial tools (synthetic vent scene in `interior-art.js`, authored `vent-duct-low`, `vent-grate-lit-low` (60 px duct, re-authored after the first 84 px duct dwarfed the crawler) and `vent-grate`, applied through the art agent gate, receipts in `review/vent-v1/` and `review/vent-low-v1/`; the first-pass `vent-duct`/`vent-grate-lit` stay in the library unused because the gate has no asset.delete). Camera: vent transfers rebase the viewport per fighter and play the aperture over the grate rect. Rig poses (current char-reforged rig): distance-driven eight-cel crawl cycle, reach / hoist / hang tracks in `canary-anim.js`, exported as `CRAWL_CYCLE`, `CRAWL_REST`, `VENT_*_POSE`. Bots only enter ducts if a human puts them there; if one is inside it crawls to the nearest grate and climbs out.

Tests 393/393 (new: `tests/vents.test.cjs` 11 tests - topology, entry rules, hoist continuity, carry denial, hit cancel, fixed crawl speed/no jump or attack, no fast travel, exit drop and hp, bot exit; `tests/crawl-anatomy.test.cjs` 5 tests - fixed bone lengths and backward knees, low silhouette inside the duct, limb alternation, distance-driven cycle, hoist track). See FightTab_1.20.2_QA.md.

Map: hidden rooms and ducts are drawn behind the main campus at their true x (toggle button, vent routes with crawl times), plus an on-screen `F CLIMB` / `F DROP` prompt.

# FightTab 1.20.1 — Layered World (Checkpoint B: custodial closet)

A second, connected interior with a different tactical identity. The Custodial Closet sits on layer 1 directly beside the bathroom and opens through a real doorway in the shared wall (`FT.campus.passages`): no teleport, no fade; you simply walk from one room into the next on the same floor and the camera pans slowly across the doorway (per viewport). It has no hall door of its own, so it is reached only through the bathroom, whose left end (stall-free) is the route. `FT.Layers.validate()` now checks passages sit on a shared wall at one floor and that every space is reachable through portals or passages.

2.5D pass (same release): both interiors now use the project's spatial tools through synthetic scenes in `docs/js/interior-art.js` (no new art library entries): projected receding floor plane and ceiling cutaway with beams (`RoomArt.volumeBase`, themed palettes via `scene.pal`), window recesses, window light beams and dynamic shadows, and oblique top/side faces on the sink counter, stall blocks, closet racks and cabinet (`volumeBox`). The closet wall art deliberately leaves the floor and ceiling bands open so the projected planes show; the bathroom art is unchanged and its flat floor/ceiling bands are covered. Camera is unchanged. 377/377 tests.

Tactical identity: bathroom = wide, flat duel space with breakable stall cover; closet = cramped (600x450), vertical and cluttered: two free-standing steel racks form a zig-zag of three real ledges (100/200/300 above the floor) under a ceiling vent bay (reserved for Checkpoint C), a blocking supply cart and breakable crates split the floor, and a slatted cabinet door can be smashed. Art is authored only through the art-agent pixel pipeline (review-job -> inspected -> approve -> apply), after feedback that background furniture must not float: every rack stands on the floor with posts, back panels and contact shadows, items rest on boards, the mop rail is wall-bracketed over a floor bucket.

Bots in an interior walk the passage chain back to the hall (closet -> bathroom -> hall) with ordinary controls, break or jump past a blocking slat/crate instead of getting stuck. Tests 374/374 (new passage/closet tests in tests/layers.test.cjs; room-count assertions in two older tests updated for the two added rooms). See FightTab_1.20.1_QA.md.

# FightTab 1.20.0 — Layered World (Checkpoint A: spatial foundation + bathroom depth traversal)

Background rooms are now physically anchored layers of the school instead of free-floating teleport targets. `FT.Layers` (docs/js/campus.js) is a declarative plan: layer 0 = main combat layer (unchanged), layer 1 = interiors, layer 2 = maintenance/crawl (reserved, filled in Checkpoint C). Every interior keeps the same world x as the main-layer door it sits behind and differs only by a per-layer y offset, so a doorway is a pure depth step (dx = 0). `FT.Layers.validate()` enforces non-overlapping spaces, reachability and door depth-alignment; `toHost()` maps an interior point back onto the hall it hides behind.

Traversal is continuous: F (alone) → 5-tick reach/turn → 7-tick walk into depth (fighter turns back-to-camera, scales to .88, rises, dims) → the destination room opens from the physical door leaf outward as an aperture over 14 ticks while the previous view recedes behind it; the fighter emerges at the matching door with the same unwinding pose. No fade, no cut. Slow entry is interruptible (any hit, freeze, stun, hitstop cancels it). Fast (|vx|>12), carried, thrown, knocked-back and open-door entries still transfer immediately with full momentum/carry/Harrison bank/Canary stop/Janny pair state preserved; door durability, glass, destroyed-door openings and net sync unchanged. Camera is per-viewport (split-screen verified: one player inside while the other stays in the hall).

Tests: 366/366 (356 existing, none weakened — the two entry-delay tests only gained the new reach+depth constants — plus `tests/layers.test.cjs`). Real-keyboard Chromium: F in, F out, split-screen separated viewports, no page errors. See `FightTab_1.20.0_QA.md` for limits and `review/layered-world/` for captures.
# FightTab 1.19.93 — Momentum Articulation

Tap Q/E and perfect timing remain immediate. Holding Q extends capture into conservative absorption of incoming motion; holding E replaces the former manual precision-travel slowdown with bounded curved steering. Straight travel retains speed, ground reversals brake into a pivot, and upward redirection has a finite airborne budget. Damage and hitstun remain. Direction-responsive rig overlays, curved elastic refraction, local filtered wind/resonance, two supplied sound accents, and cached spectral redshift on live damaging residual attack poses. Existing cadence, projected blue poses, 26/40/56 barriers, normal trails, dynamic soundtrack, door and carry mechanics retained. 375 automated tests passed, plus scripted Chromium movement, pixel-mask and audio checks. See `FightTab_1.19.93_QA.md` and `MOMENTUM_ARTICULATION_MERGE.patch`.

# FightTab 1.19.92 — Momentum Sources

Harrison retains the additive momentum bank, but ordinary capture consumes real acquired motion rather than generating free speed. Grounded gravity and repeated fast-fall capture no longer farm momentum; repeated fall captures use a descent budget. The existing projected Q timing now also supports falling, rising jumps, aerial dashes, sprinting, sliding and received knockback. Timed captures amplify momentum; received damage and hitstun remain intact. Preserve Q/E cadence, 26/40/56 progression, existing locomotion, Elastic Space VFX and soundtrack. 367 automated tests passed; Chromium fall/impact projection and capture verified. See `FightTab_1.19.92_QA.md` and `MOMENTUM_SOURCES_MERGE.patch`.

# FightTab 1.19.91 — Elastic Space

Restored the bullet-shaped refractive travel bubble and event-only spatial fracture. Continuous glass removed; Q contraction, E stretch and brief reversal wake are presentation-only. Preserve running rigs, residual attacks, dynamic audio and all door polish. 359 tests pass; Chromium Canvas renderer verified through all three barriers. See `FightTab_1.19.91_QA.md` and `ELASTIC_SPACE_MERGE.patch` for verification, limitations and merge instructions.

# FightTab 1.19.90 — Universal Door Polish

Independent merge branch from 1.19.89: restored shared 60-tick door recovery, relocated both bathroom entrances beneath stair landings, polished frames/signage and closing audio. See `FightTab_1.19.90_QA.md` and `DOOR_POLISH_MERGE.patch`. Preserve Claude’s connected-world changes during merge. 358 tests pass; live multiplayer and hardware performance not verified.

# FightTab 1.19.89 — Universal Doors

Current checkpoint. F enters or exits background rooms; W+F deliberately carries a load through. Both door orientations use the same door art, damage, glass, swing and destruction routines; background door leaves do not block horizontal travel. Explicit upward throws can enter an aligned open door; strong eligible impacts open closed doors. Fully destroyed doors stay broken for the match. Preserve the short rig-based reach/turn, existing momentum and carry state, and synced door state. 356/356 automated tests and scripted Chromium entry/exit/knockback/split-screen checks passed. See FightTab_1.19.89_QA.md for details and remaining limitations.

## 1.19.87 — Shoulder Carry

Unified enemy/ally indefinite shoulder carries, fresh-edge mash escape, friendly dismount, directional momentum throws and controlled physical tumble, using existing rig and collision systems. F grabs/throws; down+F sets down; W+F enters a background doorway. 347 regression tests and scripted Chromium carry/run/jump/throw passed. See `FightTab_1.19.87_QA.md` for limitations.

## 1.19.85 — Dynamic Vocals

Instrumental/full-mix synchronized native playback with vocals unlocked at the second barrier (40). Preserves exclusive soundtrack routing, all three breakthroughs, animations and timing SFX. See `FightTab_1.19.85_QA.md` for validation and limitations.

## 1.19.84 — Exclusive Music

Removed the retired 63.7-second Harrison projection audio loop from the sound-effects bus and asset bank; the ordinary procedural score is disconnected while the MP3 owns music playback. Timing and breakthrough effects remain unchanged.

## 1.19.83 — Three Breaks

Harrison now has three distinct cadence breakthroughs at 26, 40 and 56 (hard cap unchanged), once per uninterrupted chain. Existing four running profiles and animation assets retained. Ordinary successful timings randomly use supplied Parry 1–3; first and second breaks use Parry Win; final uses Stagger. Native speed music exclusively owns the soundtrack while active: score gain zero and procedural scheduling suspended. See `FightTab_1.19.83_QA.md` for tests and remaining limitations.

## 1.19.82 — Speed Music

Harrison music now starts during active supernatural speed in offline single-player practice, endless track and CPU matches, even without a nearby rival. Online proximity remains victim-only. Trusted-input native playback priming, playback-state diagnostics and stronger score crossfade added. Same MP3, no combat or doorway changes. See `FightTab_1.19.82_QA.md` for validation and limits.

## 1.19.81 — Unified Doorways

Current mainline combines Audible YOmotion and Background Doorways. See FightTab_1.19.81_QA.md for integration changes and verification (340/340 tests). Use this build for future development.

# Latest update — 1.19.78 Capture Cadence

Q/P now captures self momentum, timed Q at the glass projection earns recursion impulse; E/semicolon releases in a direction or redirects existing overdrive. Timing clock pauses during storage and resumes on release. Prior earned chain and passage unlock persist unless interrupted. Existing residual momentum retained. 322 tests and Chromium scripted timing sequence passed. See FightTab_1.19.78_QA.md for verification and limits.

## 1.19.77 — Residual Momentum

Replaced independent moving action echoes with fixed normal-attack pose samples. Above accumulated speed 26: 11 live ticks (~183 ms); above 40: 22 ticks (~367 ms). A sample requires actual movement and active normal-attack geometry, not startup, recovery or Q/E activation. Each individual strike and all its snapshots share the original contact ledger; no new strike serial, future animation, autonomous follow-up, or independent bank. Residual prop contacts use normal mass-aware base impulse but do not spend the live runner’s bank. Q/P remains vector redirection; E/; and cadence remain intact. Other fighters retain ordinary harmless full-colour pose trails. Active snapshots use stronger alpha, no new distortion/filter; matching rendered frames are copied, missed presentations use stored pose geometry. See FightTab_1.19.77_QA.md.

## 1.19.76 — Pose Trails

Ordinary speed trails retain the exact rendered character colours and pose; only opacity fades. Existing trail budget, attacking echoes, projections and gameplay unchanged. See FightTab_1.19.76_QA.md (324 tests, six exact-pixel browser checks).

## 1.19.75 — Momentum Navigation

Predictive swept YOmotion and offscreen-only diagonal cut; momentum-preserving slide, manual expressed-speed regulation, navigation cues, timestamped keyboard buffers, stride-aware attack preparation and adaptive render budgeting. No obstacle course. See FightTab_1.19.75_QA.md. 321 tests pass; Chromium scripted parity/visibility/slide checks pass. Hardware FPS, multiplayer, full-school forecasts and live control feel remain unverified.

## 1.19.74 — Scaled Encounter

Speed-scaled predictive YOmotion, stronger precision at maximum momentum, delayed ETA-gated diagonal introduction with slower easing. See FightTab_1.19.74_QA.md. 314 tests and scripted Chromium replay pass. Human playtest and laptop FPS remain unverified.

## 1.19.71 — Kinetic Choreography

Harrison animation-only reconstruction of impulse and barrage families. See FightTab_1.19.71_QA.md. Preserve existing moveset stats, input, YOmotion, camera, audio and VFX. 308 tests pass; hardware FPS and live multiplayer remain unverified.

## 1.19.66 — Kinetic Contact

Q/P now ordinary taunt; E/; self momentum and cadence unchanged. Confirmed prop attacks redirect existing motion and transfer finite mass-aware impulse; ordinary real contact may spend up to 10% of own momentum (max 30 units) and 120 bank units once per attack. Successful normal moving-prop pickups capture linear momentum before resetting motion; normal prop and enemy throws spend up to 120 bank units, subject to 60 speed envelope. Echoes reserve up to 120 bank units at detachment, share the original hit ledger, strike props using bounded swept collision, and refund unused reserve on expiry for living owners. No additional drain from runner after echo creation. Objectives, ally toss, gear retrieval and frozen-object handling remain separate. Camera/VFX/audio files unchanged; actual live browser/hardware/multiplayer balance not verified. See FightTab_1.19.66_QA.md.

## 1.19.65 Blitz Flow

Single continuously scaled YOmotion travel, 60 Hz input/attack/defense updates; repeatable impulse cycles on missed capture; early attack commitment at a fixed location; authored Blitz attack poses and reverse backfist; moving action echoes; optional track diagnostics. Renderer/camera/VFX, audio, Canary Recoil and keyboard bindings retained. See FightTab_1.19.65_QA.md.

## 1.19.64 Blitz Recoil

Merged Canary Recoil with Harrison's Blitz Combat. See FightTab_1.19.64_QA.md. Start with PLAY_FIGHTTAB.bat.

# Current checkpoint — 1.19.63 Canary Recoil

Start PLAY_FIGHTTAB.bat. See FightTab_1.19.63_QA.md and review/canary-recoil for the defended and whiff recoveries, trail changes, and checks. All 261 automated tests pass.

# Current checkpoint — 1.19.62 Canary Counterplay

Start PLAY_FIGHTTAB.bat. See FightTab_1.19.62_QA.md for guard, grab, OTG and aerial tuning. All 260 tests pass. Confirm the resulting punish windows and positional tradeoffs in live matchup sessions.

# Current checkpoint — 1.19.61 Canary Spacing

Start PLAY_FIGHTTAB.bat. The spacing and whiff penalties are in moves.js and fighter.js. The revised rising air keys, trace anchors, and capture results are documented in FightTab_1.19.61_QA.md. All 258 tests pass.

# Current checkpoint — 1.19.60 Canary Impact

Canary Reforge and Echo Flow are merged. Keep the exact contact poses while editing the windup and follow-through keys. See FightTab_1.19.60_QA.md for the audio source manifest, visual comparison and measured checks. 255 automated tests pass.

# Current checkpoint — 1.19.59 Canary Reforge

Base 1.19.58 Overdrive Passage. Start PLAY_FIGHTTAB.bat. Canary uses separate move definitions and native rig keys. The 39 inherited attack IDs and eight added IDs are mapped in CANARY_MOVE_AUDIT.md. That file also records the utility mappings and fixed-step contact changes. The original production brief is included.

Continue from FightTab_1.19.59_QA.md and the captures in review/canary-reforge. All 251 tests pass. The pressing items are full-speed artistic sign-off against the movement slide, closer upper-strike and aerial contact matching, directional combo branch review, paired grab/throw choreography and sustained attack-frame profiling. Keep the victim-wide OTG ledger and the original team, stop, locomotion, and pickup rules.
# Current checkpoint — 1.19.56 Steady Cadence

Includes Quiet Cruise cutoff and stable stride camera. See `FightTab_1.19.55_QA.md` and `FightTab_1.19.56_QA.md`. Preserve local timing feedback and overdrive effects; no timing-triggered camera recoil.

# Current checkpoint — 1.19.45 Angular Helmet

Rebuilt the eight helmet plates with a flatter base, forward chin guard and longer peak. Native palette, pivots, body, gameplay and speed effects preserved. See FightTab_1.19.45_QA.md.

# Current checkpoint — 1.19.44 Helmet Refinement

Reauthored all eight Woodrow helmet views to better match the Canary/Janny native palette and silhouette. See FightTab_1.19.44_QA.md. Preserve body, rig, abilities and speed effects.

# Current checkpoint — 1.19.43 Flame Helmet

Woodrow now uses eight original indexed helmet plates and the existing shared directional head renderer. See `FightTab_1.19.43_QA.md`. Preserve Grounded Overdrive contact solver and Pressure Front mechanics. No gameplay/name/identity-key changes.

# Current checkpoint — 1.19.41 Kinetic Choreography

Merged Pressure Front and Four-Stage Overdrive. See `FightTab_1.19.41_QA.md` for changes, validation and limitations. Preserve both speed barriers, cap 56, all pressure effects, original artwork and gameplay. Live browser testing remains pending.

# Current checkpoint — 1.19.40 Pressure Front

See `FightTab_1.19.40_QA.md`. Replaces giant viewport fractures with curved local pressure shell, continuous rear scene stretch, fine glass grains and forward camera framing. Preserve cadence physics, sound and other characters. 199 tests pass; live Chromium still blocked.

# Current checkpoint: 1.19.38 Fractured Space
See FightTab_1.19.38_QA.md for barriers, presentation, audio, tests and remaining live QA.

## 1.19.34 — Kinetic Cadence
See `FightTab_1.19.34_QA.md` for controls, anti-spam fix, rhythm mechanic, VFX/audio changes and limitations. This supersedes 1.19.33.

# Latest checkpoint — 1.19.32 Kinetic Paper

Continue from this archive, not the older 1.19.28 Janny-Wood UI. All cumulative 1.19.31 Woodrow specials and fixes retained. New Q/E controls, previews, character HUD, directional motion and sticky-note effects complete. See `FightTab_1.19.32_QA.md` for input rules, snapshot changes, test results and unverified live browser/FPS/audio. Next: hands-on keyboard and laptop performance review; don't change Canary's Q/E or time stop without request.

# 1.19.31 — Momentum Clarity

Fixed the Shift/E sprint conflict: E (or S+E) now stores own motion, W+E stores nearby moving object, guard (U)+E releases into self, grab (I)+E releases into object, interact (F)+E explicitly exchanges with nearby body. Aim release with directions. Successful self transfers retain applied velocity for six ticks (gravity still acts; hitstun preserved). No bank formula or cap changes. Bigger overhead arrow/number, explicit empty state and labeled success/failure feedback. Updated bot inputs, hub and practice instructions. Existing springboard persistence and specials retained. See `FightTab_1.19.31_QA.md`.

# 1.19.30 — Lasting Spring

Woodrow's Up Special recovery springboard has no lifetime timer and no impact destruction or F retrieval. The next successful deployment replaces all prior recovery pads owned by that Woodrow, including sticky-note copies; failed placement preserves them. Other players' pads and the scooter are untouched. Standard out-of-bounds and round reset cleanup still apply. The once-per-airborne-cycle recovery rule and Conservation of Motion inputs/formulas are unchanged. Updated in-game instructions teach STORE and SPEND. See `FightTab_1.19.30_QA.md`.

---

# 1.19.29 — Kinetic Return

Current checkpoint: Woodrow neutral is Kinetic Punch (clean fighter hit spends at most 180 banked momentum); down is timed Grab Counter (close enemy strikes lead to a normal techable hold, hostile flying props are caught and thrown back after seven ticks with a bounded ballistic lead). Up recovery springboard, side scooter and E bank/vector readout remain. Host snapshot slots 78–79 store return metadata. See `FightTab_1.19.29_QA.md` for limits and validation.

# 1.19.28 — Spring Vector

Current checkpoint: Woodrow Up Special deploys a temporary physical springboard beneath his feet, independent of neutral gear. Preserve the scalar bank and free direction release; the bank arrow records the latest capture, gold AIM previews release. New snapshot slot 77 and matching network edition. See `FightTab_1.19.28_QA.md` for implementation, 154 passing tests, valid environment audit and browser verification limitations. No new art or deployment.

---

# 1.19.27 — Uniform Finish

Current mainline. Woodrow: removed screen-space shoulder pads, continuous sleeve shading, 29% longer and wider physical tie, larger rounded loafers with unchanged sole support height. Original gameplay, female art, environmental art and four BAT launchers preserved. 148/148 tests pass; environment aesthetic audit valid. Actual eight-direction and five motion-pose render comparisons reviewed in both palettes. Live gameplay and hardware FPS not verified. See `FightTab_1.19.27_QA.md`. Start `PLAY_FIGHTTAB.bat`.

---

# 1.19.25 — Garment Contact

Male-only jacket shoulder/collar coverage, shared chest/tie envelope, and rounded spatial loafers. The tie uses fixed-length segments and collision clearance against the exact piecewise-linear front envelope; existing spring state and freeze behavior remain. New shoe mesh rotates with the rig instead of using the side silhouette in frontal views. 148/148 tests pass. See `FightTab_1.19.25_QA.md`. Use `PLAY_FIGHTTAB.bat`.

---

# 1.19.24 — Male Uniform Pass

This checkpoint refines the male school uniform upper body. The torso now follows the shoulder line more faithfully, the jacket silhouette is broader and more tailored, the tie is re-centered and enlarged for readability, and the sleeves blend into the torso more naturally so the arms no longer look detached or oddly angled. Female renders and gameplay remain unchanged. Cache/version tags refreshed for the updated renderer. Verified with the full Node test suite (147/147 pass), including all male garment and tie regressions. Start `PLAY_FIGHTTAB.bat`.

---

# 1.19.23 — Clean Runtime

Current mainline, superseding 1.19.22. Start `PLAY_FIGHTTAB.bat` (or `PLAY_FIGHTTAB_SAFE.bat` for the separate software-rendering browser profile). GitHub publishing: `UPLOAD_FIGHTTAB.bat` (choose current ZIP or drag it onto the BAT). Firebase setup: `SETUP_ENTER_ONLINE.bat` (existing enter-f1c88 project; do not change the project or rules casually). The other five BAT shortcuts are retired, not their features. From the extracted game root use `PLAY_FIGHTTAB.bat --lan`, `PLAY_FIGHTTAB.bat --art`, `PLAY_FIGHTTAB.bat --perf` or `PLAY_FIGHTTAB.bat --perf2` as needed; art agents use `node tools/art/agent.cjs catalog` and `tools/art/AESTHETIC_QUICKSTART.md`.

The game ZIP retains all current source, editable asset libraries, runtime files, tests, authoring tools and five approved art-review directories. Historical screenshots, duplicate staged/baseline snapshots, old review scripts and redundant launchers are in the separate `FightTab-1.19.22-Historical-Review-Archive.zip`; extract into the project root if historical reproduction is needed. Older documentation may refer to retired launchers or archived paths. Do not rerun historical art jobs on current assets.

See `FightTab_1.19.23_QA.md` for exact renderer parity, the local CLI benchmark, release audit and remaining limits. Preserve the network edition, gameplay and visual quality. No deployment or live rule changes.

---

# 1.19.22 — Chromatic Uniforms (merged checkpoint)

Use this as the current mainline. Merged Work Mode 1.19.21 Chromatic Reforging with the complete male torso reconstruction branch using 1.19.17 Aesthetic Intelligence as their common ancestor. No overlapping edits. All original 1.19.21 files retained; room/prop art, editable sources, tools and review receipts byte-identical. Male renderer and associated tests copied exactly from the cumulative male branch, excluding an accidental .bak file. New version and cache tags only; network edition unchanged. 145/145 Node tests pass, including 52 pixel-identical female renders, 72 male rotation/bend cases and tie freeze/length/state tests. Art release audit valid, source/output hashes match. Browser smoke test attempted but local navigation blocked by administrator; fresh live gameplay, multiplayer and physical laptop FPS remain unverified. Historical Chromatic performance numbers predate the male merge. See FightTab_1.19.22_QA.md. Start PLAY_FIGHTTAB.bat. Do not apply earlier male patches again.

# 1.19.21 — Chromatic Reforging: completed checkpoint

A/B/C and D shared props are finished. Preserve the bedroom, main hall, clubroom and all 27 physical variants plus shared foliage. Additional school/neighborhood architecture remains optional and unchanged. See `FightTab_1.19.21_QA.md` and `review/chromatic-props/` for 137 passing tests, exact simulation-state parity in 6/8-bot checks, source parity and measured render cost. All gameplay/stats/networking remain unchanged.

Authoritative reviews: bedroom `gate` + `ceiling-cap`, hall `final-gate`, club `approved-gate`, props `approved-gate`. Use the existing gated art workflow for future changes. Keep immutable jobs/receipts; do not rerun old recipes on current art. Every milestone is cumulative and playable. Original code/assets/tools and Windows BAT launchers are included. No AI images. Whole-world architectural coverage is not claimed.

# 1.19.20 — Chromatic Clubroom
A/B/C finished. Preserve bedroom/hall/clubroom. See `FightTab_1.19.20_QA.md`; use `review/chromatic-club/approved-gate/review.json`, not older drafts. Continue with shared props through the existing gate; preserve stats, silhouettes, networking and all gameplay.

# 1.19.19 — Chromatic Hall
A/B finished and reviewed. See `FightTab_1.19.19_QA.md`. Preserve bedroom and hall; continue C then D through agent review jobs. No gameplay edits. Authoritative hall receipt: `review/chromatic-hall/final-gate/review.json`; older drafts are not release approvals.

## Bedroom release verification
137/137 regressions pass; art gate valid; 0 pixel difference from approved image after the raster-cache correction. Final measured rendering 2.809 ms baseline / 2.774 ms bedroom (software Chromium, not laptop FPS). See FightTab_1.19.18_QA.md for actual captures, timing variability and unverified hardware/network cases.

# 1.19.18 — Chromatic Reforging: Bedroom

Milestone A only. Original native pixel bedroom artwork published through the existing aesthetic review gate. Gameplay, network edition, room topology and all object stats remain unchanged. See `FightTab_1.19.18_QA.md` and `review/chromatic-bedroom/`.

Continue with Main Hall (B), then Clubroom (C). Do not treat this as a whole-campus remaster. The bedroom uses two native surfaces (512+22 texels) plus the existing editable details; author/edit through agent jobs and reviewed receipts. `chromatic-bedroom.cjs` is a recipe for the original 1.19.17 base, followed by `jobs/bedroom-ceiling-cap.json`; do not blindly rerun either on the published result. Preserve the visible shared ceiling cap, live clock, exact bed/alarm/window anchors and all gameplay geometry.

# 1.19.16 — Agent Art Workflow
Use `tools/art/AGENT_QUICKSTART.md` for the short agent path. Agent CLI and optional local Python/Chromium preview are tested; source and shipped runtime art remain identical to 1.19.15. Example job is demonstrative and not applied. The next artistic pass should use this workflow to refine actual rooms, not build more tooling unless needed. See QA.

# 1.19.11 — Paper Flick

Janny can tag deployed bounce pads, wheelboards, trombones and native whoopee cushions. A compact wrist-flick animation and paper feedback accompany guided throws; controls and twin trackers remain intact. See FightTab_1.19.11_QA.md for behavior, tests and remaining limitations.

---

# 1.19.10 — Guided Notes

Janny now uses directional soft lock-on, a gently guided note projectile, and immediate placement on contact. Tap E to throw, hold E to choose, release E to recall; a neutral hold recalls the newest pair. Both attached twins have color-coded compass trackers with actual object icons. Offscreen markers persist; nearby markers appear while holding E. See `FightTab_1.19.10_QA.md` for tests and limitations.

# 1.19.9 — Awareness

Time stop now reveals the stationary changed room for 0.5 seconds, with buffered defensive/ability inputs for frozen victims. Canary can stop the morning clock and school bell. Original 1.19.7 audio behavior restored. See `FightTab_1.19.9_QA.md`.

# 1.19.8 — Time Skip

The authoritative resume hold is now 12 ticks (0.2 seconds), down from 72. The 72-tick entry hold and actual charged stop duration are unchanged. Reverse reveal runs during the short hold; the view snaps to the live scene at unlock, followed by a cosmetic edge fade. Frozen listener sound is attenuated and combat cues suppressed; shared local audio favors an unfrozen viewport. See `FightTab_1.19.8_QA.md` for verification and limitations.

# 1.19.7 — Frozen Doorways

Added `FT.Supernatural.doorStopSignal` and `Renderer.drawStoppedDoorLeaf` to grade adjacent stopped-room door leaves without double-filtering the local stopped scene. `PixCampus.drawDoor` can render the leaf independently. Cached sprites are bounded to 32 per renderer; the shader-disabled setting uses a static tint. No gameplay or timing edits. 78 Node tests pass. Live visual verification remains outstanding. Future perception improvement: retain actual duration and consider shortening the separate authoritative resume hold only with explicit approval; distinguish presentation from simulated time.

# 1.19.6 handoff — Sticky Flight

Janny now throws notes via tap E, with directional aim; `janny.js` reserves a color in flight and uses substep projectile contact, and `sim.js` continues recalled prop travel after hits. Only attached pairs appear in the wheel and HUD. Canary's local watch spiral is restored in `char-reforged.js`; no scene-wide golden-ratio effect. `FT.localRoster` in `moves.js` drafts unique characters per school for local bot/versus play; `main.js` uses it, `ui.js` clamps local match size, and only the internal performance stress harness can request duplicate 4v4 rosters. Online roster rules unchanged. 74 automated tests pass; three mixed six-CPU runs of 3600 ticks each completed. Browser navigation blocked. See `FightTab_1.19.6_QA.md` for limitations.

# 1.19.5 handoff — Janny

Janny uses the approved V3 packed pixel data and loose-hair solver on the existing female rig. The host owns pair state in `docs/js/janny.js`; `sim.js` advances recall through the regular prop solver. Snapshot fields 71–72 carry selector state and `sn` carries visible notes. See `FightTab_1.19.5_QA.md` and `tests/janny.test.cjs`.

## 1.19.4 handoff — Woodrow Conservation of Motion

Implemented over 1.19.3. Main logic is `woodExchange` / `woodTarget` / `woodApply` in `docs/js/fighter.js`; parameters in `moves.js`; exact bank initialized in `sim.js`, snapshot slot 70 in `main.js`. Hub and match HUD, controls, effects and CPU inputs updated. Ten focused tests in `tests/conservation-motion.test.cjs`. Full 55-test suite passes. Browser navigation blocked by administrator; prioritize real keyboard and LAN testing next. See `FightTab_1.19.4_QA.md` for controls, intentional choices and limitations.

# 1.19.3 Before the Bell checkpoint

1.19.3 = clarity pass: HUD objective + control hint (`hud()` in hub.js), Main Hall directory (`hallArt` + `directory` interactable), `levelPlate` in pixcampus.js, hub skips banner-stand art (`C.hub`), skyline treetops grounded.

# 1.19.2 notes

1.19.2 = art/placement pass (see QA doc "1.19.2 changes"): `rooflight` anchor, `house:true` ridge/porch plats (RIDGE/PORCH helpers in hub-world.js), rewritten `facade()` in hub-art.js. Remaining audit candidates: shared school interior proportions, further Main Street dressing.

# 1.19.1 notes

Read `FightTab_1.19.0_QA.md` first. The main menu is now a playable world (bedroom → house → Linden Court → Main Street → school → Classroom 114);
menu functions are interactables (F). Files: `hub-world.js` (campus + FT.Segments), `hub-art.js` (art), `hub.js` (FT.Hub). Game.mode stays "match";
the hub is a practice World on the swapped hub campus (`FT.CampusSet.use('hub'|'match')`), always restored before any match/online/classic menu.
Never swap campus/world inside a sim step (use `Hub.run`, which defers). To add a segment: add rooms in `buildHub()` (hub-world.js), a painter in `FT.HubArt.themes`,
a `FT.Segments` entry (rooms + x-range), and interactables in `objects()` in hub.js. Home art/geometry is driven by one `FT.HubLayout` table (hub-world.js) at fighter scale (72 units); keep new furniture to human proportions (see the proportions test). The Robotics Lab is the Clubroom (CLUB table + `clubArt` + `ringClubBell` in hub.js) on the existing lobby; `main.js` guards (`!Game.hub`) keep a hub with an open room from acting as a net match. Not done: avatars/spectating in the clubroom, richer destinations, Phase VI art review of the shared school proportions.
Tests: 45 pass. No deploy, no PR.

# 1.18.24 Stillwater checkpoint

See `FightTab_1.18.24_QA.md`. Six outdoor tables replace bench props; no golden scene geometry or watch envelope; simple native-display bubble over the existing grade. Preserve entry/release timings, cache invalidation, prior fixes and 60 Hz simulation. Matching network edition required.

# Current checkpoint — 1.18.22 Still Hour

Finalized on user request to finish. Read FightTab_1.18.22_QA.md before continuing. Baseline ZIP preserved (SHA256 E8EE9DC1B7926782C6187CC7A796458757A189E53407747CD561C2CEFFC16C31). No external repository edits or deployment.

Accepted changes: exact Golden Hour environment reuse and background skip, hair/watch invariant math, retired local watch-distortion branch removal, diagnostic coverage and CPU clock fix. Preserve cache invalidation, full world-space art and live foreground. All gameplay/protocol unchanged; 30 FPS cap retains 60 Hz gameplay.

625 passing Node tests, two unchanged historical diagnostic-hash failures, one skip. Standard 3,000-frame parity plus final 350-frame moving Golden Hour parity and keyboard/cadence checks passed. Matched timing batch stopped after timestop-8; split-8 partial and later scenarios outstanding. Stationary hold mean ~48% lower, moving-split mean ~15% lower with p95 ~29.6 ms. No real-display/low-power 60 FPS claim. See QA for all limitations.

Development source companion preserves historical captures, tools and source. Two retired audio revisions are under archive/retired-audio. Runtime files and launch helpers are in the playable ZIP. Next steps: moving-camera cost, unfinished performance scenarios, long memory soak, startup, live networking, historical hash diagnosis. Do not silently rebaseline tests.

# 1.18.22 performance checkpoint (work in progress)

Baseline: original Downloads/FightTab-1.18.21-Rubberworks.zip, SHA256 E8EE9DC1B7926782C6187CC7A796458757A189E53407747CD561C2CEFFC16C31. Preserved under ../baseline. No external repository changes.

Prioritize Golden Hour VFX, per user follow-up. Added environment-only compositor reuse with full dynamic signature plus exact viewport, room, world, stop, strength and dimensions; foreground always redrawn. Added missing compositor timers and hoisted invariant hair/watch geometry from texel loops. No simulation edits. Focused 350-frame Golden Hour moving split-screen parity passed before character changes. Full gates pending.

Baseline full Node suite: 627 tests, 623 pass, 3 fail, 1 skip. Two historical collision diagnostic hashes mismatch; one test still expects explicitly retired watch distortion. Preserve historical hashes; do not silently rebaseline. Runtime on this Windows host: Node 24.22.2, existing Playwright 1.56 / Chromium 1194. Headless CPU is not laptop FPS.

## v1.18.17 — Deadpan
- Q now performs a 90-tick vulnerable grounded taunt; P preserves spot ping. Move or act to cancel. Original crossed-ankle 3D-rig pose and four hand-lettered purple ゴ glyphs. New replicated taunt state and input bit require matching network editions. Golden Hour VFX unchanged. 41 focused tests and actual Chromium keyboard capture passed. See `FightTab_1.18.17_QA.md`. No deployment.

## v1.18.13 — Campus Tools
- Six movable backless benches (two per courtyard and two on Maple Street) replace the old courtyard bench platforms. Standing fighters collide with the full prop; an upright, settled, unarmed bench gives slide/landing-roll clearance via `FT.underpass`. Keep the seat rideable, the bench heavy/non-liftable, and its rotated/armed collision solid. Desk clearance remains unchanged. Practice can spawn benches. Bots use ordinary input bits for obstacle approach/slide/exit, downhill movement, sustained sprint, air dash, trombone extension, cushion removal/throw, Woodrow brace, springboard deployment/retrieval and scooter follow-up. Retain existing bot combat and navigation. All 595 CJS regressions passed; real Chromium CPU-input slide and a 3,600-tick 4v4 soak passed. No claim of optimal AI, complete objective strategy or Windows/online FPS validation. Matching network edition required. See `FightTab_1.18.13_QA.md`.

## v1.18.12 — Open Campus
- Ground-level exterior now uses one canonical gameplay area (ID 8, Outside); retain physical art sector IDs 7/8/9 for courtyard/street caches, decor, signs, navigation waypoints and practice destinations. Resolve gameplay IDs with `C.areaId`, bounds/labels with `C.areas`, map regions with `C.areaList`. Roofs remain separate. Time stop covers the whole exterior. Doors forced open by attacks, launched fighters or heavy props stay open for 60 local ticks, pause during time stop, and close only when clear. Normal interaction remains 26 ticks. Preserve the prior interruptible 18-tick full-turn watch activation, distinct entry/resume poses, 72-tick entry/exit holds, hit contact reveal, and performance changes. Matching network edition required. See `FightTab_1.18.12_QA.md`.

## v1.18.10 — Temporal Motion Synchronization
- Motion context follows fixed simulation ticks and measured ground displacement, not render calls. Existing foot-plant solver and authored poses retained. Trails record actual simulation samples; effect lifetimes use tick clocks, afterimages use actual previously painted poses. First 24 ticks of the 72-tick entry tableau use a cached expanding radial refraction into the mature negative; the remaining 48 ticks hold the final image. Normal and hit-triggered exit behavior unchanged. 51 focused tests passed; actual shell/renderer virtual cadence audit at 60/30/15 FPS and irregular intervals matched positions, motion, and ribbons at shared ticks, and real split-screen keyboard tests passed. Full suite not completed. See `FightTab_1.18.10_QA.md`.

## 1.18.8 — Ability Performance
- Preserve local scene distortion and spectral attack/impact style; never reintroduce a full-screen high-resolution combined particle buffer for continuous ability distortion. The initial full stop in an otherwise active room uses `entryUntil` (snapshot stop tuple index 6), equal to 72 ticks. `roomLocked` covers entry and resume; `roomResuming` means exit only. Watch time begins after the entry hold. Later overlapping watch activation must not freeze existing personal-time users. Mini stops remain unchanged. Final contact-ended exit still shows the strike. Legacy direct `beginStop` test injection bypasses entry unless requested; real ability routes request it.

## v1.18.7 — Time Tableau
- Entry clear still up to 1.2 s; 72-tick final reveal (24-tick reverse lens + 48-tick clear hold). Hit-ended full stops retain the actual contact cel; normal exits use distinct randomized poses. Contact capture hides obstructive local player card. Active watch duration and startup unchanged. Matching network edition required. See `FightTab_1.18.7_QA.md` for tests and limitations.

## v1.18.6 — Spectral Refinement
- Refined attack ribbons using measured startup approach, actual world-space limb history, individual section fade, character-specific spectral palettes and restrained bright cores. Two-tone speed echoes preserve historical poses; stale room histories are discarded. Contact flash settles faster. No gameplay or artwork changes. All 570 Node regressions passed; actual Chromium keyboard attack/echo tests and in-browser split-screen resume passed; 18-second eight-player stress check had no crash or page error. Performance is not yet verified at 60 fps on Windows. See `FightTab_1.18.6_QA.md`.

## v1.18.5 — Spectral Motion
- Speed-triggered historical pose echoes, detached world-space attack trails, and continuous-resolution combat VFX. The character/campus pixel artwork, previous heavy side-loaded trombone revision, and simulation are retained. Actual pose snapshots are bounded and freeze with the fighter; ordinary run speed does not emit them. Vector attack/impact/fragment effects use spectral violet, cool highlights and warm impact accents. See `FightTab_1.18.5_QA.md` for tests, captures, and limitations.

## v1.18.4 — Heavy Side-Loaded Trombone
- Reauthored the existing two-handed trombone body and grip tracks to draw from behind Canary's back, coil toward her side and use a weighted hip/shoulder swing. Throw timing and physical instrument art are unchanged from 1.18.3.

## v1.18.3 — Over-the-Shoulder Trombone
- Canary now uses a two-handed overhead heave, with a rear shoulder load, hip weight transfer, overhead swing, simultaneous release and forward follow-through. One rigid shared brass instrument is bound to fixed brace contacts by fixed-length spatial arm IK. The real hand trajectory drives the existing release ribbon; no duplicate ghost limb. The new native pixel asset is shared between held, thrown, retracted, extended and tracker versions. Existing physical throw/slide timing, pickup, collision, time stop, and v1.18.2 stability work are retained. No generated images. See FightTab_1.18.3_QA.md.

## v1.18.2 — Bot Match Stability
- Bot AI must call `canPickupProp(w,f,p)` with the world argument. Preserve defensive validation, bounded campus canvas caches, lazy room baking, audio cleanup and safe launcher. Canvas2D is the default; WebGL is optional. All 567 tests passed; three seeded bot matches completed, including hard 4v4 seed 31337 (previously crashed at tick 2463). Chromium replay reached tick 3915 with no page errors. Windows browser-window closure itself remains unverified. See FightTab_1.18.2_QA.md. Preserve poses, art and mechanics.

## v1.18.1 — Time Pose Ensemble
- Canary's eleven approved screen-facing stills form one shared entry/resume pool. Choose a deterministic cosmetic pair without replacement per cast (110 ordered combinations); replicate the pair in fighter snapshots. Do not reroll on the client, consume combat RNG, alter time-stop timing, or reuse the entry pose as its exit. Preserve frozen perception and overlapping-stop behavior. Resume uses inward-moving scene distortion and restores original colors; the original 24-frame room-resume hold is retained. Fixed rig, two uniforms, airborne variants, camera-local visibility and cut-in fallback for obstructed bodies. No image generation. QA: 564/564 automated tests, three real keyboard split-screen cycles, 44 native still cases, all 110 pairs. Remote multiplayer, WebGL, Windows uploader and eight-player hardware performance unverified. No deployment. See `FightTab_1.18.1_QA.md` and `screenshots/time-pose-ensemble/`.

## v1.18.0 — Supernatural Rendering
- Permanent visual rule: ordinary combat affects the world; supernatural powers affect how its framebuffer is rendered. Use `FT.Supernatural` and explicit power-specific profiles. Preserve natural pixel art and physical-item effects. Canary uses golden spiral refraction and negative stopped-time palette; Woodrow uses directional exchange compression/rebound. HUD and camera-local visibility stay intact. No power or simulation changes. Keep shader pass bounded at native resolution; Canvas2D fallback and accessibility toggle required. Use `docs/supernatural-lab.html` or VFX Workshop link to inspect profiles. Performance Intelligence records compositor cost. See `FightTab_1.18.0_QA.md` for tests and limitations (WebGL unverified in this browser). No deployment.

## v1.17.1 — Spin Depth Fix
- Targeted visual-only patch to the Golden Spin envelope: ambiguous midline ribbon pixels near the watch are now promoted to the foreground, and the front/rear classification has a small camera-facing bias so the wrap reads cleanly over Canary's torso instead of letting parts of the dramatic front sweep slip behind her body. Protected head/hand/watch regions still block overdraw, and the far arc remains masked by the silhouette. No gameplay, timing, charge, Golden Ratio construction, inputs, items, networking or Woodrow changes. See FightTab_1.17.1_QA.md. No image generation or deployment.

## v1.17.0 — Perfect Spin
- The native watch envelope is now a continuous, charge-shaped logarithmic spiral with asymmetric bright heads, tapered tails and a tilted projected orbital plane. Front strokes intentionally cross the torso; rear strokes are occluded by the silhouette. Protect face, fists and physical watch; split carried-object rendering uses separate front/rear passes. The orbit has a camera-facing readability bias rather than a fully physical 3D volume. Do not restore the old transparent-pixels-only envelope.
- At exact maximum, the rotating trails briefly contract and expand; a golden-rectangle construction traces outward from the watch pole, the fine guides appear later, and then the projection dissolves within about 1.2 s. Banked charge retains the rotating spiral but not the diagram. Completed full-charge pulls can echo the reveal (at least 1.65 s between echoes); activation also retriggers it. Keep the existing 0–9 rps physical rotor, slower envelope, team-neutral colors and one-shot metallic completion cue. Geometry stays near the watch with an outward readability bias. Tiny subdivisions remain pixel-limited.
- A brief, interruptible JoJo-inspired finishing gesture adds upper-body attitude without modifying gameplay, grounded foot targets or the ripcord IK solution. No changes to simulation, controls, damage, time stop, normal attacks, Woodrow or network edition. See FightTab_1.17.0_QA.md for verification and limitations. No image generation or deployment.

## v1.16.9 — Golden Ratio Awakening
- Strengthened the asymmetric gold rotor highlight and added a slower, charge-dependent rotating visual envelope (up to 2.3 turns/sec) so rotation remains readable even when the physical rotor reaches 9 turns/sec. Preserve the permanent forearm mount, ripcord, and team-neutral palette.
- At exact maximum charge, reveal an outward golden rectangle with eight recursively subdivided squares and joined quarter-circle arcs, with a travelling bright tracer and one-time radial snap. Its underlying geometry is phi:1; the physical rotor still uses the true logarithmic golden spiral. The projection stays while full charge is banked and clears as charge is consumed. Freeze/hitstop pause the visual clocks. The projection is deliberately screen-facing, anchored near the watch and drawn into transparent pixels; it is suppressed on front-only split passes to avoid covering carried objects.
- Synthesized metallic completion cue latches once per full charge. No changes to combat, controls, mechanics, networking edition or base animation keys. No image generation. 553/553 automated tests passed, plus Chromium E charge/bank/activate including exact maximum-charge reveal. Both palettes reviewed in native previews (1128 frames total, no canvas-edge pixels). Hardware multiplayer/FPS, auditory quality and extreme pose projection are unverified. See FightTab_1.16.9_QA.md.

## v1.16.8 — Golden Spin Polish
- Original JoJo / Steel Ball Run-inspired artistic direction for Canary: asymmetrical silhouettes, theatrical bravado, exaggerated weight shifts and confident expressions, with continuous fluid choreography and believable fixed-bone body mechanics. Preserve her resourceful dirty-fighting identity; avoid copying existing characters, specific poses or artwork. Apply this direction to future normal and special animation passes, not just the watch.
- Permanent forearm watch now sits at 40% of the elbow-to-wrist segment, with a more compact case and the ripcord socket on its outer crown. Dark neutral enamel and warm brass/ivory make the actual spinning spiral legible on both uniforms. True golden logarithmic spiral: radius multiplies by phi each quarter-turn, with phi-spaced rings and tapered golden spiral trails. Keep hand silhouettes visible and use local depth rather than flat overlays.
- Reauthored watch rev anticipation and recoil: stronger torso countertwist, deeper knee load, opening chest, smirk on recovery, continuous closed loop with existing socket IK and timing. No changes to normal attacks, other specials, simulation, charge rates, inputs or wire edition. No image generation.
- QA: 550/550 Node tests (547 CJS + 3 setup MJS), 94/94 historical native body/collision audit hashes, 1,048 candidate watch frames across both uniforms without canvas-edge pixels. Chromium live idle/charge/bank/activate passed. Visual previews use engine frames. See `FightTab_1.16.8_QA.md`. No deployment; eight-player hardware performance, live online multiplayer, Windows uploader execution and subjective visual approval unverified.

## v1.16.7 — Golden Ratio Spin Refinement
- Moved Canary's permanent spin watch higher up the forearm so it no longer crowds the hand silhouette during charge, item holds and special acting. The mount remains anatomical and follows the same right forearm through yaw/facing, but is now biased slightly back toward the elbow with a cleaner socket placement.
- Reworked the live rotor face around the Golden Ratio / golden-angle idea: a phi-based hub/ring layout, a more deliberate logarithmic spiral, a bright golden-angle fiducial and an off-centre counterweight. The moving interior uses team-neutral warm brass / amber / ivory tones so the Spin reads cleanly on both schools instead of leaning blue. Existing time-stop gameplay, charge logic, input, timings and Woodrow's watch-free status stay unchanged.
- Targeted QA passed: 6/6 watch/action Node tests and live Chromium charge/bank/activate screenshots. Human aesthetic approval, multiplayer and Windows uploader execution remain unverified. See FightTab_1.16.7_QA.md.

## v1.16.6 — Golden Spin
- Canary now wears a permanent anatomical forearm-mounted watch in the live renderer. Use `FT.WatchSpin` for charge-dependent phase, mount and socket; maintain one anatomical wrist through yaw, pause rotation on freeze/hitstop, and preserve the original gameplay. Gold spiral and tapered orbital trails use native pixels and local depth, not screen-space glow. Rev IK targets the socket, and the arm/torso track uses continuous cubic interpolation. No generated images. Woodrow remains watch-free. See GOLDEN_SPIN_QA.md and `tools/animation/watch-spin-review.cjs`. 549/549 Node tests; 94 legacy body/cloth hashes match excluding the new watch overlay; live Chromium charging/banking/activation test passed. Hardware performance and online play unverified.

## v1.16.5 — Fluid Specials & Practice Map
- Rebuilt all four directional/neutral Canary specials using continuous, shape-preserving cubic torso and arm tracks with foot-target interpolation, distinct anticipation, overshoot and recovery. Pop-Its include ground, air and fast stopped-time variants; a fixed-length spatial arm reaches toward the off-hand carton. The box, held trombone, bundled net, cushion and clicker are attached to the relevant hand and painted within the character layers, not as screen overlays. The held instrument and other small props are stylized placeholders. Existing watch choreography, normals and slide remain unchanged.
- M opens the existing campus map in practice; M or Escape closes it. Personal equipment pins use the existing owner-only tracker rules. No new gameplay timing, damage, input, networking, or collision changes; wire edition remains 1.16.4.
- 546/546 Node tests passed; all 94 historical native pixel/collision audit results matched; 476 new special-pose frames rendered across both uniforms in the added regression, checking fixed arm lengths and canvas edges. Chromium keyboard test passed for all four specials, remote trigger and practice-map toggles/pins. Subjective animation quality, live multiplayer, eight-fighter performance and Windows uploader execution remain unverified. No deployment. See FLUID_SPECIALS_QA.md.

## v1.16.3 — Whoopee Cushion & Map Trackers
- Canary down special is now a fictional sticky whoopee cushion rather than the counter. One persistent charge per Canary, remote detonation, moving prop/fighter attachment, frozen-room queue. F removes the cushion from a surface, prop or fighter; F again throws it, as do I/attack buttons. Throwing does not detonate it. Ownership never changes. Any fighter may remove or carry it, only the planter can remotely trigger it or see its tracker.
- **Tracker convention:** all tracked personal kit uses the shared `FT.ItemMarkers.collect` provider for HUD direction badges and campus map (M) pins. Preserve ownership and offscreen snapshot privacy. Public displaced flags use existing rules. Explicit exception to owner-only retrieval: transferable hostile sticky charges are physical pickups, not equipment returned to inventory. Do not generalize this exception to Woodrow's boards or Canary's trombone.
- Pop-Its use a provisional short snap from supplied SoundEffects.zip; no changes to their damage/physics. The cushion has a balloon-burst sample. Waveform-based selection only; actual listening still needed. Source provenance in docs/audio/sources.json.
- Character design: show personality through visible behavior, belongings and choreography, not biography exposition. Canary is a dirty-fighting delinquent; remove explicit robotics-club affiliation, preserve the campus Robotics Lab itself. Normal attacks not remade in this release.
- See WHOOPEE_CUSHION_QA.md. No deployment. All peers need matching game versions.

# Current checkpoint — v1.15.5 Spatial Sprite Integration (opt-in)

Based on user-provided v1.15.4 Performance Reforging. Read `SPATIAL_SPRITE_INTEGRATION_QA.md` before editing. The complete candidate sprite library is now available in Settings → New Canary sprite library (experimental, visual only), with eight independent group switches. Original art remains default pending real eight-player benchmark and visual approval. Preserve Claude's exact-output optimizations, simulation, motion recipes, hair and cloth solver, original sprites, physics, wire edition and regression gates. No deployment. Use Motion Intelligence → Spatial sprite library, `complete-sprites`, and `sprite_library_catalog` to review candidate materials; use the existing Performance Intelligence framework before promoting any candidates. All 493 discovered Node tests passed, 94 historical pixel/collision hashes match with art off; 2,960 enabled native frames audited across both palettes, unchanged physical/cloth geometry. Some manual variants are provisional; do not automatically force them onto live poses. Real browser performance and online play are not verified in this environment. The original asset source and PNGs are in `tools/art/canary-spatial-library/`.

# Latest checkpoint — v1.15.4 Performance Reforging
Read `PERFORMANCE_REFORGING_QA.md` and `tools/perf/PERFORMANCE_INTELLIGENCE.md`. All changes are exact-output renderer optimizations: every frame of 10 benchmark scenarios × 300 frames is pixel-identical to v1.15.3, and the 94-hash native pixel/collision audit matches. In headless Chromium, 8-fighter frame CPU is 25–39% lower; real-hardware FPS is still to be measured with `RUN_PERF_BENCHMARK.bat`. 491 tests pass. Art, animation, cloth, skirt collision, hair, simulation, hitboxes, wire edition, Firebase and settings are unchanged. Nothing has been published.
Next steps:
- Get the real-hardware `?perf` JSON from the user.
- If split screen or skirt contact is still the limit, profile those first.
- Any optimization must pass the gate in PERFORMANCE_INTELLIGENCE.md, including `perf-cli parity` against the immutable previous release.

# Latest checkpoint — v1.14.7 Motion Intelligence 2.0
The previous two inspection tools are now integrated. Read `tools/animation/MOTION_INTELLIGENCE_2.md` and `MOTION_INTELLIGENCE_2_QA.md`. For every new animation candidate, call `review_motion_complete` or `node tools/animation/intelligence-cli.cjs complete MOVE_OR_RECIPE OUTPUT_DIR`; review both actual native render paths and both palettes, compare the original move and inspect flagged ticks/full playback before integration. Existing `inspect_motion`, `review_motion` and `volume_review` remain compatible. All 470 tests passed. 39 attacks audited, 0 errors / 19 existing warnings / 45 advisory hints (including palette duplicates). Keep the original renderer default. No gameplay, collision, recipe, art or network changes; wire edition stays 1.14.6. No publishing. Do not automatically modify a move to silence a geometric heuristic. Next: actual artistic choreography review, not infrastructure for its own sake.

# Latest checkpoint — v1.14.6 Volumetric Rig (experimental)

Recovered exact 1.14.5 base. Native spatial cross-sections and depth raster added as opt-in Settings mode; preserve baseline by default. Workshop `/volume`, editable JSON, three read-only MCP operations, native A/B review and orbit/run/carry benchmarks. All 465 Node tests passed; local Chromium settings/jab both facings and workshop passed. See VOLUMETRIC_RIG_QA.md and tools/animation/VOLUMETRIC_RIG.md. Keep the existing physical bones, IK, hitboxes, animation recipes, locomotion, artwork and multiplayer state. Head/hair/torso depth approximations and depth-placed hand sprites remain limitations. Do not globally turn on the experimental renderer, alter collision or publish without approval. Next: compare gameplay feel/visual quality at actual scale, refine material and hand/boot artwork only when necessary, profile busy scenes, then decide whether to adopt.

# Latest checkpoint — v1.14.5 Motion Intelligence

Six spatial punches no longer double-extend during recovery. Use the Motion Intelligence toolkit before changing future attacks. Read `MOTION_INTELLIGENCE_QA.md` and `tools/animation/MOTION_INTELLIGENCE.md` for actual implementation, limitations, and QA. Preserve the fluid locomotion, run, spatial rig, connected deformation, local kinematics and original active hitboxes. The user wants the artist to supply artwork while ChatGPT and Claude author animations through the tools. All 460 tests passed; both facings practice jab checked. Optional video pose estimator requires installed MediaPipe and .task model; use JSON references in the meantime. Batch audit still flags 19 heuristic warnings, particularly pursuit spin, and 18 review hints. Do not silently change those attacks just to pass the audit; use actual native review.

## Latest — v1.14.4 Spatial Strikes

Ground roundhouse now completes its body turn before contact, chambering behind the pelvis and striking from the side. Six fist attacks use elbow-back, chest-height spatial chambers; aerial spin variants share the 3D approach. `limb3` is an optional four-angle per-limb channel in both Motion API schemas. Keep old planar poses, existing locomotion, fixed-length joints, and first-contact silhouettes intact. Collision rebaked; only nine hurtbox tracks and 5H later active hitboxes changed. See SPATIAL_STRIKES_QA.md. 454 tests passed, local mirrored keyboard checks passed. No online multiplayer or Windows deployment tested.

# Latest: v1.14.3 Acting Continuity
User rejected v1.14.2 abrupt/glitchy acting. Keep the v1.14.1 continuous attack base with bounded phase-wide accents; do not reinsert extreme poses one tick before release. Keep locomotion, run, local kinematics and active contact geometry. See ACTING_CONTINUITY_QA.md. 451 tests passed.

## Latest checkpoint — v1.14.2 Expressive Acting

Completed the interrupted artistic overhaul from v1.14.1. All 39 melee attacks have revised chamber keys; 38 have revised recovery accents. The turning kick retains its established complete spin. No new holds: entry flows into the chamber. Preserve current running, locomotion, physical rig, head, hair, cloth and deformation. Original attack bounds and metadata unchanged; articulated hurtboxes rebaked. 450/450 tests and mirrored keyboard practice/roundhouse checks passed. See EXPRESSIVE_ACTING_QA.md.

## v1.14.1 — Expressive Motion
All 39 melee attack timelines use six family-specific pose-emphasis profiles with staggered proximal/distal timing, controlled recovery accents and soft contact emphasis. Exact authored keys, first-contact poses, physical locomotion and original smear timing retained. Collision tables rebaked. Motion Workshop and API expose expressive_catalog / expressive_preset for editable draft generation. See EXPRESSIVE_MOTION_QA.md; 450 tests passed. Preserve this baseline.

## v1.14.0 — Attack Flow
All 39 melee attacks use deterministic continuous tick-sampled pose transitions and rebaked attack/hurt regions. First contact poses and manual move metadata retained; 5H performs a complete planted pivot. Preserve locomotion, head/hair/cloth physics, original authored smear, and editable API. See ATTACK_FLOW_QA.md; 447 tests passed.

## Latest — v1.13.9 Targeted Contact
Five requested attacks refitted with pose and collision changes; two combo-specific startup lunges tuned to retain routes. All other 34 attacks hash-identical to v1.13.8. Preserve general locomotion, physical rig, existing deformation and art. See TARGETED_CONTACT_QA.md and tools/animation/target-contact-review/.

## v1.13.8 — Combat Hitbox Reforging
Current playable checkpoint. All 39 attacks refitted, 183 active rectangles, articulated melee hurtboxes during authored attacks. Original manual sources remain; locomotion and local kinematics unchanged. Read COMBAT_HITBOX_REFORGE_QA.md for exceptions, testing and scope. Use Motion/Hitbox Workshop editable sources; no global sprite stretch or rejected dagger smears.

## v1.13.7 — Practice Overlay
Fixed missing render option for Show/Hide hitboxes. Existing debug renderer displays actual live collision data. All 441 Node tests and real-button keyboard browser regression passed. No simulation or animation changes. See PRACTICE_OVERLAY_QA.md.

# FightTab v1.13.6 — Bound Hitboxes

Current playable baseline. All 39 melee attacks use 183 offline-baked rectangles; original manual data preserved. Keep physical rig, artwork, head articulation, fluid locomotion and deformation renderer unchanged. Use Hitbox Rig Workshop and `hitbox-bindings.json` for collision development. See HITBOX_RIG_QA.md and Motion API documentation.

# Latest: v1.13.5 — Connected Deformation

Rejected dagger-like procedural contact smears removed. Separate visual limb hierarchy and shared-joint texture strips, bounded stretch/width/bend, planted landing squash, new Motion API/MCP tools and Deformation Workshop. Live opt-in limited to jab, turning kick, hard landing. Preserve original movement, local kinematics, head/hair/cloth and fixed physical bones; art remains independently replaceable. See DEFORMATION_QA.md and tools/animation/MOTION_API.md. 435/435 tests, unchanged simulation fingerprint, live running/traversal keyboard checks passed. Do not force the jab to its full box edge with extreme limb elongation; residual is deliberately reported.

# Latest: v1.13.4 — Reach Smears

See REACH_SMEAR_QA.md. Keep head articulation, athletic run, actual hitboxes and physics unchanged. The new visual contact layer is in char-reforged.js; Motion API renders it against live/draft hitboxes. 430 tests passed.

## Latest: v1.13.3 Head Articulation

- Independent fixed-length neck and head segments in the rig, with local `neckPitch` and `headPitch` channels. Neck bend adjusts the existing collar-to-chin attachment; head pitch rotates the native sprite about its established chin pivot. Pose-specific head seating is retained.
- Native rotation uses inverse nearest-neighbor sampling without antialiasing, fractional native-pixel placement, and the same rotated attachment transform for ribbons and hair sockets. The existing hair solver and cloth solver are unchanged. The archived low-resolution renderer keeps its old head art behavior.
- All live poses receive a local head policy, with specific accents for locomotion, jumps, landings, dashes, slides, climbing, watch revving, defense, hits and attack phases. An independent per-fighter acceleration spring supplies bounded recoil/lag; it is held on frozen and hitstop frames. Active and smear attack frames retain their fixed head accent, without an inertial offset.
- Existing gait keys, foot planting, attack poses, gameplay timing and limb angles have not been rewritten. `headPitch` and `neckPitch` are presentation metadata. There is no new hitbox or full 3D facial pitch artwork. Front/rear pitch is foreshortened.
- Motion API and native Motion Workshop accept and interpolate both angle channels, validate limits and expose head/neck joints in inspection. The older low-resolution Studio preview stays on the legacy rendering path. Both offline art labs regenerated from the current renderer.


See `HEAD_ARTICULATION_QA.md` for test and release notes.

## Latest update — v1.13.2 Canary silhouette-volume sprite replacement

Completed a sprite-only visual pass on Canary using the approved fuller-volume direction. This keeps the current authored locomotion and run cadence intact while replacing the native art source for the body silhouette.

### What changed
- Reworked native Canary sprite parts in `tools/art/canary-e/refined-assets.json`.
- Re-exported runtime art into `docs/js/canary-art.js`.
- Increased skirt volume in front / three-quarter / profile / rear views.
- Bulked the twin-tail lock silhouette for a fuller hair mass.
- Thickened the socks / calves and widened the shoes slightly.
- Added a little more jacket body in side-facing views so the silhouette reads less flat.
- Preserved the current run animation system and timing; no motion recipes were changed.
- Updated `tests/pixel-restoration.test.cjs` so it validates the new silhouette-volume editable art rather than the older restoration-only snapshot chain.

### Verification
Focused art / motion suite passes, including skirt selection, cloth stability, face rules, locomotion posture, run preservation, and export parity.

### Key files
- `tools/art/canary-e/refined-assets.json`
- `docs/js/canary-art.js`
- `tests/pixel-restoration.test.cjs`
- `Canary_Silhouette_Volume_Compare.png`
- `SILHOUETTE_VOLUME_QA.md`

# FightTab v1.12.0 — E Motion Candidate
Base: v1.11.0 After Practice, plus approved E modular sprite prototype. This is an incremental playable character candidate, not a complete campus/VFX overhaul.

## Changes
- Installed E-derived indexed art at the existing 0.75-world-unit native grid; legacy 1.5-unit renderer and its historical sprites retained.
- Four head orientations, small expression cels, two team palettes, jacket, skirt, sleeves, hands, legs, shoes, ribbon and dynamic lock artwork. Existing open palm retained. No new image generation; approved generated source is used as converted editable art.
- Refined visual hair rail curvature and tips only. Existing two independent eight-node hair chains, root anchors, solver, damping, freeze and update clock unchanged. No gameplay collider added or modified. Uniform cloth samples drive skirt sway, drop, spread and existing collar flap; cloth solver unchanged. Motion API previews now use the cloth solver as well as hair.
- No motion key, locomotion, simulation, hitbox, camera, moves, networking or Firebase change. No invented music/rhythm mechanics. Visual proportions remain those of the E prototype, constrained to original bone lengths; narrow stance remains a possible artwork improvement.

## Verification
- 401/401 Node tests passed: previous 398 plus three native-art tests (all 39 moves, contact/startup/smear/recovery samples, both palettes and facing inputs; expression alpha and grip parity; live hair and cloth rendering).
- Deterministic simulation fingerprint unchanged: db6a3c92-d543308a-425c9621.
- Chromium full-locomotion keyboard checks passed (second jump both facings, wall kick both facings, air-dash exit, vault, climb exit, slide jump, mantle, cart balance). Live uniform cloth browser check passed run/jump/slide for both facings/uniforms, finite solver output and no page errors. These browser tests inline the shipped scripts; separate clean-package smoke below.
- Actual Motion API run, slide-runtime, kick and throw sequences rendered with no audit errors/warnings. Artwork preview sheets visually inspected. No exhaustive visual inspection of every transitional frame, live internet multiplayer, Windows BAT execution or performance profiling.
- Environments, props, VFX/UI beyond character art, exhaustive visual refinement and hardware performance acceptance remain open. Preserve this checkpoint for continuation.
- Clean archive extraction and CRC verification passed. Direct file:// and loopback HTTP smoke attempts were blocked by Chromium's environment policy (ERR_BLOCKED_BY_ADMINISTRATOR); installed-script keyboard tests passed, but direct/Pages player launch remains unverified in this run.

## 1.12.1 Directional Cloth
Corrected the front/quarter jacket appearing in profile and the fixed skirt letting legs protrude through it. See DIRECTIONAL_CLOTH_QA.md. Keep the native E design, shared view selection and projected thigh-contact envelope. Do not alter locomotion, hair or cloth simulation to fix artwork.

## 1.12.2 — Upright Flow
See UPRIGHT_FLOW_QA.md. Keep original locomotion, hair/cloth solver, E artwork, and directional leg-contact skirt. New upright free run/jog, native hair chain rendering, and live walk blend are the current baseline.

## 1.12.4 — Pixel Restoration
Selective corrections on 1.12.2, rejecting the 1.12.3 redraw. See PIXEL_RESTORATION_QA.md and tools/art/canary-e/Pixel-Restoration-Workshop.html. Keep the E proportions and original motion.

## 1.12.5 — Performance
Current base: 1.12.5 Performance. Preserve approved E artwork, native grid, original hair/cloth physics and locomotion. FPS overlay default on; frozen view snapshots only when needed, recycled internal cel uploads, native collar/head gap repair. See PERFORMANCE_QA.md for 413-test result, mixed benchmark and remaining deployment gates.

## 1.12.6 — Neck Seam
Current base: 1.12.6. Visible neck skin and lower head plate seam corrected; 414 Node tests and live stance captures passed. Preserve the approved E artwork, locomotion, hair and cloth physics. See NECK_SEAM_QA.md.

### 1.12.7 — Low Neck Anchor
User requested a lower anime head with minimal visible neck, rather than another painted seam. Native rendering lowers the head and hair roots by two logical art pixels (four native texels) along the projected spine, preserving authored offsets, rotations and all limb anchors. Legacy rendering stays unchanged.
# FightTab 1.12.8 — Pose Specific Anchor
Starting from 1.12.7, restore the original 1.12.6 head placement and neck bridge for the authored ready, breathe and standing guard keys, for both teams. Keep the lowered 1.12.7 head placement for actingReady, actingBreathe and other poses by default. The new visual-only headSeat metadata follows the same layout path for the sprite and hair roots; runtime momentum interpolation and authoring tools support the value. All face artwork, bone lengths, locomotion timing, cloth and hair solvers, hitboxes, simulation and FPS display are retained. Crouching guard and guard-hit were not explicitly changed. No new art generation.

Verification: 415/415 Node tests pass, including a new exact RGBA SHA-256 snapshot regression for guard, ready, actingReady and actingBreathe in both palettes. Guard and ready match the 1.12.6 source pixel-for-pixel; actingReady and actingBreathe match 1.12.7. Existing collar connectivity and limb-anchor checks pass. Chromium inline installed-script face-to-face stance, guard, attack and movement test passed with no page errors. Deterministic simulation fingerprint db6a3c92-d543308a-425c9621 unchanged. No deployment, Windows BAT execution, live Internet multiplayer or exhaustive motion-transition review performed.
# FightTab 1.12.9 — Track Run

Base: 1.12.8 Pose Specific Anchor. No new source imagery or artwork redesign.

- Reauthored free run and jog upper-body keys: run pitch 2/3/4/3 degrees, jog 1/2/3/2; alternating bent-elbow arm drive. Run seat 0.5 rig units, jog seat 1, continuously blended to the existing walk seat. This is specific to the free gait, not a global head offset. Existing guard, ready and acting-ready pixel parity tests passed.
- Free sprint has a higher recovering knee/heel and taller passing silhouette; support targets, phase length and planted-foot solver retained. Live passing lift is reach-clamped by the existing leg solver. Loaded run and jog, launch, braking, pivot, traversal, and attack poses preserved. Speed, acceleration, hair/cloth solver, combat and simulation unchanged.
- The live run was already using 1.12.2 upright pitch keys; the reported hunched appearance was addressed visually, not treated as a proven code rollback.
- Motion API audit: zero errors/warnings. Native before/after comparison renders actual rig, dynamic hair and uniform cloth, on synchronized synthetic motion states. Comparison GIF is a rig preview, not a gameplay recording. Both uniforms/facings rendered.
- Node regression suite 416/416 passed; existing grounded-foot, bone-length, pose hash, hair/cloth tests and new mirrored track gait test. Simulation fingerprint db6a3c92-d543308a-425c9621, matches baseline. Live Chromium keyboard acceleration, walking, run, release, reversal, jump, fast fall and landing passed (182 recorded frames); all eight run phase names present; sampled full-speed accelerating run pitch 2.25–4.95 degrees. Browser used the project's inlined-page test harness. Full live multiplayer, Windows BAT execution and player-side deployment not verified. No GitHub publishing.

## Pixel Rendering Lab extension
Base is the supplied v1.13.0 Athletic Arm Drive archive. No playable files changed. Four filter modes in a self-contained Motion Workshop extension; see `tools/animation/pixel-render-lab/README.md`. Keep Original as production baseline. Experimental Clean and Artistic preserve sampled silhouettes but produce small changes; Motion coverage voting has not established a worthwhile visual/performance win. Do not apply globally without visual approval.

## v1.13.1 — Directional Asset Cleanup
The approved E model remains the baseline. Four directional skirt plates, clean directional head crowns and a single independent visible bow layer are active in the native renderer. Pale back flap replaced by a short jacket fold; original cloth and hair physics remain. Editable art is in tools/art/canary-e/refined-assets.json with directional-asset-changes.json and sprites. Both workshops rebuilt. See DIRECTIONAL_ASSET_CLEANUP_QA.md. 422 tests pass; simulation fingerprint unchanged. Do not revert locomotion, athletic arm drive, pose-specific head seating, or physics. No new image generation.

## v1.14.8 — Spatial Secondary Motion
Use this checkpoint as the new base. Spatial skirt/hair motion defaults on (Settings fallback); limb volumes still independently opt-in. See `SPATIAL_SECONDARY_QA.md`. The skirt now uses pinned spatial pleat rings and local thigh clearance with release lag, hair uses world-space 3D chains with bounded collision proxies and depth-aware full-cel rendering, jacket free edge trails yaw. No attack recipes or gameplay changes. Motion Intelligence supports `review_motion_complete` with `spatialCloth:true`, CLI `complete-cloth`, and its Compare selector. Inspect both palettes, both facings, and slow-motion native GIFs when changing kicks. Full cloth collision and eight-player sustained performance are not certified. Do not treat zero report errors as proof of attractive choreography.

## v1.14.9 — Skirt Clearance
User reported the kick leg popping/clipping through the skirt and requested a camera-facing leg animation with GIFs. Added pelvis-local high-thigh hem following, local 3D proximal coverage and native volume raster tags, fixed the near-leg smear drawing order; Motion Intelligence reports protected pixels and distinguishes legitimate distal overlap. Use `front-kick` and `front-kick-quarter` in the unified workshop or volume API as editable tests (not gameplay moves). Actual before/after renders compare v1.14.8 and v1.14.9 at identical poses. 479 Node tests passed; browser fixture and both-facing 5H passed. See `SKIRT_CLEARANCE_QA.md`. Exact protection is measured on the tagged first 40% of volumetric thigh; do not claim all fabric collision is solved. Preserve original pixel artwork and optional volume setting. Further work should visually review high-angle poses and eight-player performance, not change combat mechanics without permission.

## v1.15.0 — Spatial Garments
Latest checkpoint: `FightTab-1.15.0-Spatial-Garments.zip`. See `SPATIAL_GARMENTS_QA.md` for implementation, 481 passing regressions, browser verification and residual collision/stretch limitations. Spatial skirt now uses triangle-sampled full-leg constraints and midpoint sweep proxies, NOT exact continuous collision; fitted authored charcoal athletic shorts share the thigh and pelvis rig. Use `secondary.skirt.collision` and `coverage.visibleShorts` (relative to skirt), not the retired proximal mask leakage assertion. Preserve all approved combat recipes and the optional arm volume control. Check both forward-kick fixtures and 5H with actual native cels. Do not hide geometric residuals; improve the extreme-pose panel stretch and profile eight-player rendering next.


## 1.15.1 Stable Motion
See [STABLE_MOTION_QA.md](STABLE_MOTION_QA.md). Slide state no longer times out on flat ground while Down remains held; speed pose transitions blend. Cloth spike candidates are guarded against new deep contacts and the unsupported waist triangle is removed. Preserve approved slide keys and run the full test suite plus native comparisons. 485 tests passed; headless render performance cost and residual cloth intersections remain known limitations. Wire edition changed; use matching versions.


## v1.15.2 — Spatial Stability
See `SPATIAL_STABILITY_QA.md`. Exact-output collision broad-phase optimization; existing authored art, poses, simulation, and slide behavior retained. New stress fixtures and v1.15.1 pixel/diagnostic parity gate. 487 tests passed; further fold-compression experiment rejected rather than risk clipping. Do not silently replace baseline hashes or claim cloth is intersection-free. Wire edition unchanged.

## v1.15.3 — Rendering Optimization
Exact cloth cache, invariant geometry/topology and conservative broad phase; no changes to art, poses, collision accuracy, simulation or wire edition. 488 regression tests and full native pixel/collision parity passed. Eight-fighter FPS improved but remains below 60 in local smoke samples. See `RENDERING_OPTIMIZATION_QA.md`. Preserve per-fighter inertia and swept inputs in all future optimizations.


## v1.15.6 — Watch / Menu / Tail Rig Follow-up
- Rebuilt Canary's watch rev presentation from scratch into a multi-phase bayblade-style pull cycle (brace → set → rip → follow-through → reset).
- Added main-menu disclaimer text: `ALL AI ASSETS ARE JUST PLACEHOLDERS AND WILL BE REPLACED ONCE ABLE`.
- Promoted twin-tail spatial layering into an explicit renderer path (`spatialHair`) so tail depth can resolve in front of or behind the head/body using the existing native rig depth pass.
- Regression checks run: targeted JS syntax checks, `tests/canary-e-native.test.cjs`, `tests/native-hair-flow.test.cjs`, `tests/hair-physics.test.cjs`, `tests/motion-intelligence.test.cjs`, `tests/full-locomotion.test.cjs`, and full `tests/mechanics.test.cjs`.
- Not yet visually signed off in browser by hand in this pass: exact feel/readability of the new rev animation and menu notice positioning.


## v1.15.7 — Visual Polish Pass
- Polished the bayblade-style watch rev poses for clearer anticipation, stronger rip motion, and better follow-through while preserving the same mechanics and timing behavior.
- Refined main-menu placeholder notice styling so it reads as an intentional development banner instead of a temporary debug line.
- Kept twin-tail rig integration from v1.15.6 and preserved the explicit spatial hair render path.
- Regression checks rerun after visual-only changes: native art, hair, Motion Intelligence, locomotion, and mechanics suites.

## v1.15.8 — Action Choreography
See ACTION_CHOREOGRAPHY_QA.md. New dash/guard/dodge/rev tracks; shared rev phase for audio; depth-tested ripcord and restored authoring spatial-hair compatibility. Preserve approved attack pixels and gameplay. Final focused tests passed; full final browser and eight-player verification pending.


## v1.15.9 — Sprint and Practice Controls
Hold Shift + direction for the existing dash peak; tap dash and guard/slide/jump behavior retained. Dedicated forward-leaning sprint cycle and continuous speed blend. Practice HUD uses live keyboard bindings and can be hidden in Tab tools. See SPRINT_QA.md for 501 tests, 94 visual hash comparisons, browser test and limitations.

## v1.16.0 — Woodrow / shared male rig
Second selectable fighter `dummy` (Woodrow). Reuses Canary normal move table and physical rig, but has `powers:false`; input and special/ability entry guards prevent ability use. Male native material rows and dummy heads are in `docs/js/canary-art.js` (`FT.MaleArt`), originals under `tools/male-uniform-source`. Male-specific body render in `char-reforged.js`, separate cel cache identity; no skirt or hair solver. Keep Canary path unchanged. Character selection flows through local/practice/versus/online start and snapshot; edition bumped. See WOODROW_QA.md and tests/woodrow.test.cjs, tests/browser-woodrow.py. Future male characters should share this body and use distinct head/hair assets. All 507 tests and 94 historical visual hashes passed; actual remote multiplayer and 8-player performance not verified.

## v1.16.1 — Woodrow Momentum Exchange
Woodrow (`dummy`) now has `momentum:true` and his own kit, while `powers:false` remains the guard for Canary-specific watch/trombone/net mechanics. E performs bounded mass-aware momentum exchange. Neutral/side/down/up specials deploy a springboard, ride a scooter, brace and launch, respectively. Six new simulation states are encoded in network snapshots; deployed equipment owner and lifespan also replicate. Both old and new character art remain intact. New native poses and props use current renderer; no new hair/skirt solver. See WOODROW_MOMENTUM_QA.md, tests/woodrow-momentum.test.cjs and tests/browser-woodrow-momentum.py. No deployment. Maintain historic deterministic replay, native pixel/collision audit and host authority. Balance in human mixed-team matches remains to be tested. All online clients must use matching edition.

## v1.16.2 — Pop-Its & Equipment Trackers (current checkpoint)
- Canary's LED side special is now called Pop-it scatter. Only projectile art, particle effects, UI text and audio changed. Keep internal `led` identifiers and all timing, physics, chain, freeze and damage behavior unchanged.
- **Permanent character equipment convention:** persistent deployable or recoverable personal kit (e.g. trombone, springboard, scooter) gets an owner-only, per-viewport directional badge with the actual item icon using `FT.ItemMarkers`. Track the persistent deployer (`kitOwner` or equivalent), never the last attacker. Retain owner-visible positions beyond guest view rooms; do not reveal others' equipment. Remove the marker when recovered/destroyed/expired. Public flags keep their existing displaced-only rules. Do not add trackers to disposable projectiles.
- Personal kit should be retrievable with the normal interact binding (F by default) when nearby, settled, reachable, owned, unfrozen and unoccupied. Never delete an occupied board or another player's gear. Woodrow's original special retrieval remains as an alternate. Reuse the same eligibility predicate rather than duplicating rules.
- 524/524 Node tests and 94/94 historical Canary pixel/collision hashes passed. Actual Chromium keyboard pickup of both boards, pop-it throw/impact and tracker rendering passed. Real remote multiplayer, hardware FPS, subjective audio quality and Windows uploader remain unverified. No deployment.

## v1.18.9 — Performance Intelligence 2.0
- Optional `?perf2` dashboard and `RUN_PERFORMANCE_INTELLIGENCE.bat`: live CPU/rAF recording, exclusive timers, ability-associated samples, lag history, resource trends and JSON export. Preserve ordinary play opt-out, reversible wrappers, bounded histories and old virtual/pixel-parity CLI. New stress scenarios and report gate are documented in `tools/perf/PERFORMANCE_INTELLIGENCE_2.md`. Use these for future optimization; do not treat rAF as GPU execution or growth flags as proof of leaks. Existing time-tableau timing and art/gameplay remain unchanged. No deployment.


## v1.18.11 — Exact Performance
Conservative cloth broad-phase, depth capsule, scanline and canvas context optimization. Existing simulation, authored animation, abilities and rendering quality unchanged. Baseline v1.18.10; four paired workload comparisons showed exact sampled pixels/ticks/state, 9.6–11.6% lower mean CPU frame cost and 20.9% lower mixed-ability p95. 128 cloth poses exactly matched geometry/contact stats. Live tableau and bot stress passed; dense rendering remains expensive. Use the new parity tests in future optimization passes. See `FightTab_1.18.11_QA.md`.

## v1.18.14 — Slide Tools
- Carry objects/cushions/flags while sliding; retain mass penalties and cargo-sensitive clearance. Do not enable ally piggyback slides. Low carry grips and folded flag cloth preserve existing locomotion and flag ownership.
- Canary slide rev uses simulation-tick progress and the existing single-rev bank semantics; continue charging on exit with E held. Preserve banked charge on interruption, no topping up. Cargo grips take precedence over the two-handed ripcord animation. Snapshot transmits slideRev and flag angle. Bots use cargo-aware slide routes and safe slide charging.
- 606/606 full tests before final refinements, 128/128 final focused tests, live Chromium renderer/controller checks. See FightTab_1.18.14_QA.md.

## v1.18.15 — Render Cap
Optional persistent Settings → Frame rate → 30 FPS mode gates only canvas drawing, not input, 60 Hz simulation, motion/effects sampling, audio or networking. Default display refresh unchanged; same wire edition as 1.18.14. FPS display counts actual draws; Performance Intelligence distinguishes draw FPS from callback rate. Keep this local presentation preference out of gameplay/snapshots. No art or mechanics removed. 615 unique tests passed; deterministic Chromium parity (240 ticks, 240 vs 120 draws) and real keyboard smoke test passed. Low-power hardware and online performance unverified. See FightTab_1.18.15_QA.md.

## v1.18.16 — Golden Hour
User-selected Golden Fracture recipe: legacy palette including Canary, exact screen-aligned golden square shutters and luminous dark-edged gold engraving, stylized construction lines, no time-stop particles. Ripple Glass replaced by bounded previous-image Temporal Feedback during entry and release. Live stopped scene is regraded each redraw; only the gold overlay and genuinely immutable tableau are cached. No gameplay, animation, simulation, wire edition or render-cap changes. See `FightTab_1.18.16_QA.md` and browser golden-hour tests. Never reintroduce stale full-screen live caches or continuous high-resolution feedback for this effect.

## v1.18.18 — World Refraction
World-aligned room-sized golden optical seams and temporal feedback rendered behind live fighters; preserve palette, no particles, unchanged simulation and protocol. See FightTab_1.18.18_QA.md for tests and performance limitations.

## 1.18.21 Rubberworks
See FightTab_1.18.21_QA.md for the latest changes and verified test scope.

## 1.18.23 — Second Wind
Runtime patch on 1.18.22. See FightTab_1.18.23_QA.md and tests/second-wind.test.cjs. Preserve respawn timing and cushion identity.

## 1.19.12 — Environment Art Studio
Keep the render-only boundary. 29 editable assets in `tools/art/prop-library.json`; generated bank and browser source produced by `node tools/art/studio.cjs build`. Do not alter KINDS, collision geometry or abilities while editing art. Browser studio and real read-only room inspector, `OPEN_ART_STUDIO.bat`. 102 passing tests, isolated renderer/UI checks. Full in-game play and Windows launcher unverified. Next: broader room/town visual redesign, actual room placement authoring, parallax/perspective workflow; preserve original pixels and no image generation. See QA and tools/art/README.md.

## 1.19.13 Art Direction
See `FightTab_1.19.13_QA.md` and `tools/art/README.md`. Studio II introduces actual room decoration placement export/import, layered cached renderer overlays, material tiles, shared pixel authoring and art diagnostics. Bedroom, Main Hall and hub Robotics Lab/clubroom are first visual benchmarks. Preserve all physics definitions and prior mechanics. Use `OPEN_ART_STUDIO.bat`, then Art Direction / Room Editor. Next: refine benchmark compositions at live gameplay zoom with character scale, expand all campus rooms, add real parallax authoring and automated contact sheets, more material variations and advanced perspective/lighting tools. Do not rerun the room source generator over manual changes unless intended.

## 1.19.14 — Spatial Reforging
Use `FightTab_1.19.14_QA.md` as current checkpoint. Exact 1.19.13 base. New `docs/js/spatial-art-core.js` contains shared projection/height-normal/clock/occlusion helpers, `room-art.js` integrates cached lighting and bounded dynamic accents. `tools/art/room-library.json` is editable scene source; regenerate with `node tools/art/art-direction.cjs build`. Editor exports/imports room JSON and relief maps. Preserve fixed physical trophy case, all collision/prop stats and existing time stop/network systems. 114/114 Node tests, isolated Chromium room/editor checks. Do not claim live normal shading, full spatial meshes, all-room remake or hardware FPS. Next: better authored room architecture and dynamic real-fixture lighting, editable occluder placement, camera-aware foreground cutaways and real gameplay visual/performance verification. No deployment.

## 1.19.15 — Spatial Construction
Current checkpoint: `FightTab_1.19.15_QA.md`. Shared box/recess/floor geometry and editable scene volume in `tools/art/room-library.json`; rebuild with `node tools/art/art-direction.cjs build`. Actual room bake draws volume under existing furniture. Foreground columns use a bounded cel cache, camera shift and proximity alpha; no collision. 119/119 tests and isolated Chromium editor/render checks. Retain all physics/stats/abilities and time-stop lighting. Next: improve art at gameplay camera scale, extend authored geometry to remaining rooms, add genuinely textured mesh faces and physically motivated lighting only with measured render cost, test actual gameplay and low-power performance. No generated art or deployment.

## 1.19.17 Aesthetic Intelligence
Authoring-only checkpoint. Read `tools/art/AESTHETIC_QUICKSTART.md`. The CLI publishing gate requires an actual proposed render review with approval, hashes and per-change regression diagnostics. Color/shape authoring, profile import, preference records, grayscale/heatmaps and proportional guides are available. Baselines of three existing rooms are measured; reference-game screenshot files were unavailable. No external targets or user preference pairs invented. Next: import comparable real references, calibrate, then do the actual Chromatic Reforging pass with art review and preserve simulation. All runtime files unchanged. See QA for limits.

## 2026-12-04 — v1.19.26 arm / jacket integration
- Reworked the male upper-sleeve geometry so the jacket sleeve reads as a sewn garment rather than a detached cylinder.
- Added a restrained shoulder-cap overlay for male arms to cover the shoulder root and improve continuity with the torso jacket in front / 3-4 / side headings.
- Bumped runtime version strings to `1.19.26-arm-jacket-integration`.
- QA: `node --test tests/male-garment.test.cjs tests/male-tie.test.cjs tests/cleanup-render.test.cjs` -> pass.


## 1.19.35 — Endless Track
Solo analytic floor speed lab; see FightTab_1.19.35_QA.md. Latest cumulative build; 185/185 tests passed.

## 1.19.37 — Spectral Overdrive
Continuous projection audio/optical fade, speed-driven camera pressure, exact diegetic cadence cue, HUD cleanup. See FightTab_1.19.37_QA.md. No mechanics changes.

## 1.19.42 — Grounded Overdrive
See `FightTab_1.19.42_QA.md`. Wood's stance uses true surface-relative travel and exact touchdown/release phase, with yaw projection compensation; swing arc and less-horizontal posture reauthored. 207 passing tests. Real contact at 56 is shorter than one simulation tick, so offline sub-frame preview demonstrates contact; hardware and live-game visual verification remain outstanding. No gameplay or VFX changes.

## 1.19.46 — Helmet Mastercraft
See FightTab_1.19.46_QA.md. Editable art source: tools/art/author-wood-helmet.py. Shared paint map and unchanged angular silhouettes; no runtime geometry or effects added. 210 tests pass.

## 1.19.47 — Rear Vent Refinement
See FightTab_1.19.47_QA.md. Revised rear and mirrored rear-quarter exhaust louvers in tools/art/author-wood-helmet.py. Other directional plates, palette, contours, neck pivots and gameplay unchanged.

## 1.19.48 — Front Intake
See FightTab_1.19.48_QA.md. Local chin intake refinement in tools/art/author-wood-helmet.py; generated indexed art in docs/js/canary-art.js. Rear vent, contours, palette, neck pivots and mechanics unchanged. 210/210 tests passed.

## 1.19.49 — Optics Perspective
See FightTab_1.19.49_QA.md. Shared curved visor and intake projection, front/quarter/profile and mirrors. Rear views, silhouette, pivots and mechanics retained. 211 tests passed; live browser verification pending.

## 1.19.50 — Projected Stride
Harrison replaces Woodrow as display name; stable internal IDs remain. Perfect input cue is a local copy of the actual cel at the end-of-age-17 predicted root; exact age-18 event fractures it. Existing acceptance window and speed mechanics preserved. See FightTab_1.19.50_QA.md; 214 tests pass. Browser renderer exercised via inline harness, not full live game.

## 1.19.53 — Breakthrough Cadence
See `FightTab_1.19.53_QA.md`. Harrison now has tiered barrier fractures, animation-clock-driven projection pose estimates, adaptive camera framing and imperfect-timing collapse. Restores 1.19.51 glass polish lost in the 1.19.52 branch. 217 tests pass, actual Chromium track capture reached 56 and kept both target/runner visible on 458/458 approach frames. Preserve the unchanged gameplay/timing logic. Next priority: low-power hardware profiling and optimizing zoomed-out scene composition without reducing native pixel detail. The snapshot refraction is not a live shader.

## 1.19.54 — Clean Runtime
See `FightTab_1.19.54_QA.md` and `review/runtime-cleanup/benchmark.json`. Preserve the original art resolution, the pressure shell and 24-strip wake, all projection cues, barrier shatters and sound bank. 219 tests pass; short browser game-shell and track checks passed, with modest slow-frame improvement overall but no guaranteed hardware FPS gain. Further work should target eight-fighter time stop and split-screen performance; verify on the actual low-power Lenovo. Do not remove workshop assets solely because they are not used by the runtime.

## 1.19.55 — Quiet Cruise
See FightTab_1.19.55_QA.md. Sustained Harrison VFX now gate above the ordinary sprint cap; timing projection and discrete glass feedback remain. 222/222 tests passed. Live visuals and hardware FPS pending.

## 1.19.57 — YOmotion / Momentum Echo
First playable local pair clock and ordinary attack persistence. Read FightTab_1.19.57_QA.md for exact behavior, controls, test results and limitations. Lab: docs/yomotion-lab.html. Preserve Steady Cadence comfort fixes; next priority real 6–8 player matches, third-party collisions, network latency and low-power laptop FPS. Do not silently treat the new prototype as production-balanced.

## 1.19.58 — Overdrive Passage
Harrison above 26 can traverse loose props and smash ordinary doors open without a momentum penalty. See FightTab_1.19.58_QA.md (233/233 tests).







## 1.19.59 — Echo Flow
See FightTab_1.19.59_Echo_Flow_QA.md. Buffered reverse inputs, widened directional tolerance, earlier YOmotion approach detection and bounded reversal linger. Use docs/yomotion-lab.html to practice.


## 1.19.60 — Reversal Cadence
During active cadence opposite direction + E/semicolon preserves speed and beat age outside the timing window; valid beats redirect and accelerate together. First perfect barrier break sets a replicated passage latch, cleared by cadence loss or respawn. Passage now requires the actual unlock and persists through speed dips and room changes. Neutral E during ordinary cadence banks and stops; early non-reverse input retains the prior swap penalty. P aliases Q, H replaces default team ping, P2 heavy retains Numpad 3. Camera uses a centered bidirectional reserve after reversals; no visual asset reductions. See QA.

## 1.19.61 — Momentum Recursion
See FightTab_1.19.61_QA_Blitz.md for impulse profile, predictive YOmotion, track opponent tools, echo drill and keyboard alias fix. 248 tests pass.

## 1.19.62 — Blitz Combat
See `FightTab_1.19.62_QA_Blitz.md` for changes, tests and known limits. Preserve full-rate defender counterplay, momentum-preserving strikes, bounded echoes, and camera/visual quality.

## 1.19.67 Action Separation
See FightTab_1.19.67_QA.md. Q/P is deliberate echo separation, E/; remains self momentum. YOmotion contact slow rate is now adaptive; cap self release to 56. Prioritize real manual playtesting of Q chords, full animation reconstruction for reversals, and two-fight combo positioning. No camera or VFX changes requested.

## 1.19.68 Vector Encounter
See `FightTab_1.19.68_QA.md` for the new Q/P vector redirection, quiet missed timing, predictive encounter split screen, validation and open sound-asset/performance work.

## 1.19.69 Combat Flow
Use this as the new mainline. See `FightTab_1.19.69_QA.md` for the absolute precision cap, one-time diagonal introduction, shared camera, parry recovery, perfect timing MP3 and two-sided lab replay. Start PLAY_FIGHTTAB.bat. All peers require matching edition. Live human feel, audio audition, school hallway and target hardware still need validation.

## 1.19.70 Kinetic Martial Arts
Use this as the latest checkpoint. Read FightTab_1.19.70_QA.md. New Harrison independent normal/auto data is at end of moves.js, kineticCel in canary-anim.js, per-pulse contact keys and bounded impulse launch in fighter.js. Preserve existing E/Q controls, Combat Flow, and other fighters. Next: live playtest and polish each move, combo routing and spacing, tune multi-hit hitstun/escape, inspect echoes in CTF and measure 60 FPS on target hardware.

## 1.19.72 — Athletic Combat
Latest checkpoint. See FightTab_1.19.72_QA.md. Independent Harrison choreography, kick-led mediums, live gait entry and recovery blending. 308/308 tests pass. Prioritize testing max-speed and reversal transitions in actual play.

## 1.19.73 — Combat Clarity
Preserve context-sensitive rendering, no mechanics or animation changes. See QA and benchmark; hardware FPS and live multiplayer outstanding.

## 1.19.79 — YOmotion Rock
User supplied Kickstart My Heart (Mötley Crüe). Streaming proximity music in `docs/music/harrison-yomotion.mp3`, separate from decoded SFX bank. Retains existing YOmotion eligibility and fades, ducks standard score, keeps playback across 1.25s encounter gaps and resets outside match. 322/322 tests pass; isolated Chromium real MP3 playback check passes. See QA notes for verification limitations. Commercial recording; do not publicly distribute without appropriate rights.

## 1.19.80 — Audible YOmotion

Fix for reported missing Kickstart My Heart. The MP3 was present in 1.19.79. Native media element output now avoids the MediaElementSource routing path, resolves its URL relative to the document and omits the query string for file launches. The Node launcher supports streamed MP3 GET/HEAD and byte ranges. The score ducks only while media is playing. The active authoritative encounter is enough to retain the cue during braking/crossing. Offline single-player Harrison monitors the threatened target's cue; multiplayer keeps victim-only sound. No movement or combat changes. See the QA report for verification limitations.

## 1.19.86 — Spatial Stress / Audible Vocals

See FightTab_1.19.86_QA.md for the consolidated VFX, three distinct breaks, verse-entry music correction, validation and limitations. Continue from this build.


# FightTab 1.19.88 — Weighted Choreography
Base: 1.19.87 Shoulder Carry. No combat or physics values changed.

- Rider pelvis and abdomen align to the live carrier shoulder skeleton, with bent hanging legs, lowered head and asymmetric arm placement. Both grip targets are derived from rider anatomy and solved through the existing fixed-length arm IK. The renderer shares one evaluated pose between carrier layers and draws the rider in a complete articulated layer. This is a presentation anchor; existing simulation collision positions remain unchanged.
- Lifting blends from a standing rider into the load pose and adds knee compression for a stationary grounded carrier. Movement keeps distance-driven gait, continuous interpolation, slope-aware foot targets and original run/slide/air pose logic. Rider sway and struggle are bounded; no new movement stats or art.
- Directional throw uses an interpolated heave/follow-through/recovery track; release remains immediate at the same gameplay frame. Dismount mechanics unchanged.
- Removed two matching decorative foreground pillars in main hall and clubroom through the existing reviewed agent art pipeline. Legitimate walls, shafts, railings and stair supports retained. All 33 match and hub room instances rendered as static audit thumbnails, zero authored foreground pillars; full before/after and diagnostic maps for the two changed room scenes. The art preview passes packed JSON as script source to avoid slow Playwright nested argument serialization. No approval gate bypass.
- 348/348 Node regression tests passed; Chromium grab/lift/run/jump/throw with Canary carrying Janny passed, no runtime errors. Inspected held pose and room thumbnails. See review/shoulder-carry and review/remove-foreground-pillars.
- Not verified: every pairing/facing and slide/landing/throw animation at human play speed, live multiplayer, hardware FPS, Windows BAT, exhaustive interactive room traversal. Rider pose is not a full physical ragdoll.

## Layered world — working notes for the next session
- Roadmap: A (done) bathroom depth traversal + plan/validation; B (done, 1.20.1) custodial closet: `FT.Layers.defs` entry with `before:'bathroom'`, builder `custodial()`, `FT.campus.passages`, art `tools/art/author-custodial.cjs` -> job -> review-job/approve/apply; C layer-2 ventilation with choreographed crawl, standing↔crawl transitions, carry limits, no fast-travel; D bots across layers, camera/perf polish, final package.
- Portal rule: a.x must equal b.x. If a new space needs lateral offset, add a depth-walk lateral segment rather than breaking the rule.
- Entry timing constants: FT.DEPTH_REACH=5, FT.DEPTH_WALK=7, FT.DEPTH_TICKS=14 (aperture). Tests reference them.
- Pose: canary-anim.js depth block (yaw 82 → −78 walk-away, unwinds on emerge). Presentation: render.js beginDepth/drawDepth/depthPresence.
- QA scripts used this checkpoint live in review/layered-world/qa/ (Playwright; serve docs/ on :8766).

## 1.59.0 — Non-Cannon Liquid
Use this checkpoint after 1.58.0 Touch Rebuilt. See NON_CANNON_LIQUID.md for procedural share blobs, independent balanced rows, tests and verification limits.

## 1.62.8 — Spatial Stagger
Use 1.62.8 as the audio branch checkpoint. See SPATIAL_STAGGER.md. User identified voice in all three sonic releases and crash; retired shared aircraft source and rebuilt five cues from Kenney CC0 impacts. No gameplay or visual changes. Recess merge still pending.

## 1.64.1 — Resonance
Presentation-only follow-up to 1.64.0 Convergence. Music credits now use playback-position-synchronized recording analysis, top-right material animation and a source-credit recall knot. See RESONANCE.md for generation, settings, testing and limitations. Keep the native audio graph and Convergence network edition intact.

## 1.64.2 — Resonant Halo
See RESONANT_HALO.md. Top-right music credits morph into a hollow reactive ring and use per-track visual normalization; audio and gameplay remain unchanged. 640 Node tests passed; isolated Chromium overlay checks passed.

## 1.65.1 — Resonant Optics fallback
See RESONANT_OPTICS.md. Independent UI-only continuation of intact 1.65.0; original Work Mode files not recovered. Preserve both branches until compared. 644 tests pass; isolated overlay browser checks pass.

## 1.65.2 Coherence I
Continues 1.65.1 Resonant Optics Fallback. See COHERENCE_I.md for exact scope, verification and remaining Phase II assignments. Finite bounds, explicit Pause character selection, framing, native combat effects and active-world audio restored. Original art/GL shader and network edition retained. Full suite 644/644; Chromium Canvas2D smoke passed; hardware WebGL/audio listening and deployed multiplayer remain unverified. Do not restart from an older baseline for Phase II.

## 1.65.3 Gallery Loop
See GALLERY_LOOP.md. Restores foreground 2D edge wrapping and directional roster cycling with momentum and SND01 swipe; no circular projection, wall flash or camera sweep. Playground remains bounded. 645/645 automated tests passed. Browser/hardware/listening/live multiplayer unverified in this patch. Continue Phase II from this build.

## 1.65.4 Sticky Flight
See STICKY_FLIGHT.md. Removes the 100-tick thrown sticky-note expiry without altering launch speed, gravity, aim assist or collision/duplication rules. 647/647 tests passed. Continue from this build for Phase II; gallery loop and Coherence I retained.

## 1.65.8 Spatial Studies (experimental)
See SPATIAL_STUDIES.md for decisions, exact scope and QA. F9 cycles three local art presets. Compact physical stage uses new network edition, so do not mix with earlier clients. Keep 1.65.7 as rollback; no 1.66.0 merge. Artistic acceptance and WebGL runtime testing pending.

## 1.65.9 — Spatial Studies II: Chamber
See SPATIAL_STUDIES_II.md for user-selected proportions, art changes and verification. Experimental branch; no deployment.

## 1.65.11 — Low Horizon
See LOW_HORIZON.md for changes, tests and outstanding WebGL/device verification. Next: render sharpness and adaptive resolution audit, then user playtest.

## 1.65.14 — Spatial Alignment
See SPATIAL_ALIGNMENT.md for root-cause audit, verification and remaining limitations.

## 1.65.15 — Original Purple
See ORIGINAL_PURPLE.md. Original palette restored as default; geometry and ripple fixes retained.


## 1.65.16 — Depth Order
See DEPTH_ORDER.md. Fixed playground slime vs foreground destination compositing, including reflections and fallback. 658 tests and forced-overlap raster check passed; hardware WebGL unverified.

## 1.65.17 — Maintenance
See MAINTENANCE_1.65.17.md and MAINTENANCE_ARCHIVED_MEDIA.json. Conservative dead-local cleanup and exact cached Canvas2D grid wave constants; 179 obsolete generated review media files archived separately. Source assets and public links retained. 659/659 tests and perspective raster check passed. Network edition remains 1.65.16 for compatibility. No gameplay changes intended; hardware FPS not measured.

## 1.65.18 — Material Intent
See MATERIAL_INTENT.md. Anchored strike-to-preview, explicit confirmation, scrollable information. Original 1.65.17 retained as rollback.

## 1.65.19 — Limb & Contact
See LIMB_AND_CONTACT.md and MATERIAL_INTENT.md. Harrison kinetic flares use actual joint geometry and footstep cadence respects active locomotion. 664/664 tests pass.

## 1.65.20 — Leap of Intent

Continue from LEAP_OF_INTENT.md. Jump into smaller anchored portals; F/click no longer commit. Harrison flare foreground pass corrected. 664/664 tests passed; controlled Chromium Track entry, credits and rapid strikes checked. Rollback: 1.65.19 Limb & Contact.

## 1.65.21 — Spatial Refraction
See SPATIAL_REFRACTION.md. Character-sized unfolded rings, portal-centered 490 ms optical contraction/expansion and reduced-motion dissolve. 666/666 tests pass; actual Chromium Track jump and capture verified. Rollback: 1.65.20 Leap of Intent. Live multiplayer and hardware/mobile performance remain unverified.

## 1.65.22 — Circular Fold
See CIRCULAR_FOLD.md. Jump-height anchored expanded portals, circular 560 ms optical transition, momentum-biased lens, sound resonance and local arrival ripple. 668/668 tests passed; real Chromium Track and Training entry recorded with staged alignment. Rollback: 1.65.21 Spatial Refraction. Hardware FPS, actual audio listening, live online and mobile remain unverified.

## 1.65.23 — Morphological Continuity
See MORPHOLOGICAL_CONTINUITY.md. Ideas becomes an editable local information membrane; Credits and Updates use the native rounded rectangular liquid frame and retain scrolling. Existing inbox, draft recovery, input isolation and jump portals retained. 671/671 tests passed; Canvas2D Chromium interaction verified with mocked feedback responses. WebGL runtime and live Firebase/mobile remain unverified. Rollback: 1.65.22 Circular Fold.

## 1.65.24–1.65.26
See SURFACE_TENSION.md, THIN_MEMBRANE.md and MATERIAL_HIERARCHY.md for compact information frames, portal-matched rims and consolidated gallery/team/room orbs.

## 1.65.27 — Quiet Hour
See QUIET_HOUR.md. Non-Cannon-only time-stop grade optimization, minor redundant fringe/timer removal, actual staged visual breakdown, 679/679 tests. Controlled Canvas2D draw-call comparison improved; hardware WebGL and gameplay FPS unverified. Rollback: 1.65.26 Material Hierarchy.

## 1.65.28 — Suspended Surface
See SUSPENDED_SURFACE.md: frozen environmental effects and restored time-stop expansion; 682 automated tests. Rollback: 1.65.27 Quiet Hour.

## 1.65.29 — Coherence III
See COHERENCE_III.md and review/coherence-iii. Conservative static halo, disabled-touch and Room refresh optimization plus independent touch cancellation ownership. No gameplay/art/audio/network changes intended. 684/684 tests; 12,542 attack pose and 2,400 seeded physical-state samples identical to 1.65.28. Asset checks clean. Browser navigation blocked; hardware, memory and live multiplayer acceptance pending. No deployment. Rollback: 1.65.28 Suspended Surface.
