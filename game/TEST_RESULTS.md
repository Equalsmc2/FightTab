## v1.15.4 — Performance Reforging
- **Tests:** 491/491 Node tests pass: the 488 existing tests are unchanged, plus 3 new tests in `performance-intelligence.test.cjs`.
- **Native audit:** the spatial-stability audit's 94 selected native pixel and collision hashes match v1.15.1.
- **In-game parity:** `perf-cli parity` against v1.15.3 is IDENTICAL for 300/300 frames in each of these scenarios:
  - idle-1, idle-8
  - locomotion-8, attacks-8, spins-8
  - props-8, destruction-8
  - timestop-8, split-8
  - match
- **Broken fixtures:**
  - A one-bit change in `fabric` is detected by both parity and the audit.
  - Disabling the row validation is detected by the new Node test.
- **Long session:** 9,600 frames with forced GC show no growth beyond the drift already present in the reference build. The skirt cache stays bounded at 512.
- **Real-time keyboard check:** the Chromium play check had no errors.
- **Not tested:** real-GPU FPS, Windows BAT execution and online play.
- **Reports:** see PERFORMANCE_REFORGING_QA.md and tools/perf/reports/1.15.4/.

# Latest checkpoint — v1.14.7 Motion Intelligence 2.0
The previous two inspection tools are now integrated. Read `tools/animation/MOTION_INTELLIGENCE_2.md` and `MOTION_INTELLIGENCE_2_QA.md`. For every new animation candidate, call `review_motion_complete` or `node tools/animation/intelligence-cli.cjs complete MOVE_OR_RECIPE OUTPUT_DIR`; review both actual native render paths and both palettes, compare the original move and inspect flagged ticks/full playback before integration. Existing `inspect_motion`, `review_motion` and `volume_review` remain compatible. All 470 tests passed. 39 attacks audited, 0 errors / 19 existing warnings / 45 advisory hints (including palette duplicates). Keep the original renderer default. No gameplay, collision, recipe, art or network changes; wire edition stays 1.14.6. No publishing. Do not automatically modify a move to silence a geometric heuristic. Next: actual artistic choreography review, not infrastructure for its own sake.

## v1.14.6 — Volumetric Rig
465/465 Node tests passed. Browser real Settings and both facing keyboard jab with experimental mode; local HTTP workshop selected and scrubbed actual roundhouse. Simulation fingerprint 44269cd6-2314a415-ddcb3b3b; simulation files unchanged. Full hardware performance and online/Windows verification not performed. See VOLUMETRIC_RIG_QA.md.

## v1.9.18 — LED Chain
- Replaced v1.9.16's shared 12-HP cap with per-defender diminishing damage: nominal first blast 6 (ordinary combo scaling applies), second 4, subsequent 3 while recent damage remains within 36 ticks. No blast is discarded solely for overlapping another. Only the first damaging blast after a quiet interval applies a reaction; follow-ups do not reset hitstun, hitstop or knockback. Guard, dodge/invulnerability, cover, one-hit time-stop rule and friendly-fire rules remain. Chain propagation delay 3 → 6 live ticks; direct attack priming remains 3 ticks. Existing cast timings, six-bulb fans, subtle recoil and trombone mirror behavior remain.
- Practice HUD now displays a separate LED chain hit count and total actual damage, including damage-only follow-ups, independent of the melee combo counter and practice dummy regeneration. Resets with practice reset/room/restore. Host-authoritative damage; network edition bumped; all players must update.
- Verification: 373/373 Node tests; actual Chromium keyboard casts at identical starting range (120 units) and seed 11: one normal cast = 4 damaging blasts / 16 HP; three stopped-time casts = 18 suspended bulbs, 13 damaging blasts / 43 HP after thaw. Practice HUD agrees. Guarded throw does zero damage, priming and freeze/resume tested. This is a controlled practice setup, not proof every setup deals more damage. Live multiplayer and Windows uploader execution untested. No publication.

## v1.9.17 — Mirrored Trombone
- Preserve the existing leftward toss. Rightward toss now mirrors the instrument's local slide axis and art, with identical spin speed and mirrored angular velocity. Existing snapshot flip field is reused; no new wire fields. Extension and recoil use the same axis as the drawn slide, including after rotation. No changes to LED traps, attack values, toss speed or collision clearance. A bounce still requires contact with the extending end; free-air extension supplies no extra thrust. All clients must update.
- Verification: 371/371 Node tests; new tests cover 40 matched post-release timings, settled floor bounces, retraction/retrieval, mirrored furniture contact and free air. Actual Chromium practice keyboard O toss and O slide after settling pass in both directions; rendered bounce inspected. Existing simulation fingerprint unchanged. Live multiplayer and Windows uploader execution not tested; not published.

## v1.9.16 — LED Traps
- Side special is now a setup tool: 14 startup + 27 recovery ticks in normal time, 5 startup + 10 recovery when cast during the user's active personal stop. Cast timing is latched, synchronized to authored animation/smear/trail and replicated in snapshots. During the latter fast recovery the fighter may reposition; no cooldown, ammo or additional resource. Six stratified randomized bulbs retain grounded upward / wide aerial downward fans. Air recoil remains small and no air resources are restored; a fast fall can be slowed without reversing it.
- Contact or expiration bursts once with a 42-unit radius. First damaging blast is nominally 6 HP (ordinary combo scaling applies); nearby blasts do 4 or remaining budget, maximum 12 HP per target across all bulbs in any 36-tick window. Only the first damaging blast in that window applies hitstun; repeated guard contacts do not refresh existing blockstun. Owners and teammates (unless friendly fire enabled) are protected, and invulnerability, guards, physical cover and escape distance matter. A 3-live-tick chain fuse can be triggered by nearby blasts or attacks. The fuse pauses during frozen time and the reveal. Each bulb retains its owner. Prepared LEDs stay armed; other props retain the old token rule. The existing one-hit rule still ends personal stop on contact with a frozen fighter. A cast too close to an enemy may end the stop early.
- Visible outlined frozen/primed bulbs, larger blast cores, rings and shards; restrained synthesized impact layer, no imported samples. Host-authoritative snapshot includes fast timing, fuse and radius. The normal combat/locomotion, cloth, climb, attack trails, trombone and CTF systems are preserved. All players must use the matching network edition.
- Validation: 368/368 Node tests passed, including 11 new tests (timing, frozen volleys, blast radius and cover, caps/stagger, chain and frozen fuse, attack priming, guard/invulnerability, own stop contact, smear timing, guest snapshot). Existing LED tests now read authored startup and the intentional new damage cap; deterministic simulation fingerprint updated to f34ecd9a-f34ecd9a-f34ecd9a. Actual Chromium keyboard practice: normal release at tick 14; three real casts at tick 5 with 18 frozen bulbs, manual resume, damaging burst + chain and visible ring, guard without damage; both aerial directions and original grounded fan checked. Browser fixtures position players; no full human match or live internet multiplayer, macOS/Windows execution, subjective sound or balance verification. Screenshots inspected; no comparison videos or publication.

# v1.8.4 — Animation Studio (development-tool release)

- New project-local `tools/animation/` workspace with an offline browser pose/timeline editor and dependency-free Node CLI. Uses live Canary pose library, real fixed-length rig and pixel renderer, and current attack frame data. Supports base poses, held/interpolated keys, existing attack extraction, active hitbox preview, onion skin, both uniforms, JSON validation, rendering, and full 60-Hz pose export. Optional Python/Pillow makes GIFs/contact sheets.
- Root `AGENTS.md` and `CLAUDE.md` direct future coding agents to the studio; uploader managed paths include these files. Three draft animation examples plus an original 5H extraction, actual rendered GIFs, contact sheets and a Chromium editor screenshot are included. Start with `tools/animation/OPEN_STUDIO.bat` or `editor.html`.
- The playable `docs/` directory is identical to v1.8.3, including its runtime version and network edition. No examples are installed into the game. No gameplay, artwork, audio, mechanics, or netcode changes.
- Validation: 281/281 Node tests (four new studio cases); every authored attack cel round-trips exactly, all example ticks render in both uniforms, deterministic interpolation and invalid-input tests pass. Actual Chromium editor UI tested from in-memory HTML because file navigation is blocked in the sandbox: select, scrub, overlay, edit, play, audit, extract, export. Rendered contact sheets inspected. No claim of new live gameplay or multiplayer testing. Windows launcher/uploader execution unverified. No publication.
- Preview uses static rig origin and authored hair fallback, not actual dynamic movement, world collision, hair simulation, camera, or game effects. Integration is explicitly reviewed/manual; no automatic runtime patch or autonomous AI service.

# v1.8.1 — Visible Impact

- Independent source comparison of the actual v1.8.0 package against v1.6.2 and v1.7.0 found the combat-feel implementation was retained but its rendering was too subtle: tiny, immediately fading contact sparks and low-amplitude camera shake often lost to pixel snapping. Light, medium, heavy and launcher/meteor effects now have distinguishable outlined directional silhouettes and duration; heavy impacts have stronger local shake. Reduced-effects mode retains visible contact cues; screen-shake/flash preferences still apply. Hitstop, damage, authored move frames, knockback, cancel windows, geometry and existing artwork are unchanged from v1.8.0. Impact lifetime follows elapsed render time and the first contact frame is not aged away before drawing.
- Flag passes previously emitted an event with no matching audio or FX handler. They now emit actual launch velocity, a short directional release trace and the existing throw cue (with synthesized fallback). Flag cloth uses elapsed presentation time and freezes during pause, time stop and resume. Capture and flag physics rules are unchanged.
- Verification: all 267 prior regressions plus 4 new tests (271/271). Actual in-memory Chromium keyboard suites passed light/medium/heavy/low attacks, manual confirm and whiff rejection, all seven auto routes, running forward light, trashcan spin, F/I ally grab and throw, roof flag pickup/pass/catch/gym capture/reset, elevator switch, frozen LED jump, cart passage and hinged closure, both wood floors without spawned panels, weight-based prop launches, pin escape and single capped impact, edge support and single active art style. Actual screenshots of impact inspected against v1.7.0; screenshot comparison captures independently timed keyboard strikes, not frame-perfect identical replays. Audio fallback measured nonzero output for flag pass and existing contacts with all 61 samples missing; no subjective listening or newly imported samples. Live internet multiplayer, human match feel, controller hardware, and Windows uploader execution not verified. No publication. All clients must update together.

# v1.8.0 — School Rivalry

- Each match selects one of three mirrored flag starting positions (rear gym, back roof, upper library/arts wing) from its seed. The original gym HOME capture zones remain fixed. Capture requires a living enemy-flag carrier at their own HOME zone; loose flags cannot score. Captured or returned flags reset to their selected origin. Existing rule allowing capture while your own flag is missing remains.
- B, I or attack throws the flag; directional throws are stronger and inherit run momentum. F/I can catch it; the thrower cannot instantly regrab it. Friendly recovery returns the flag. The flag is not a damage projectile. The flag cloth uses Canary's cosmetic anchored Verlet-chain solver, reacting to movement and freezing with stopped time. The pole stays upright and retains its existing collision/hold dimensions.
- HUD identifies flag origin and flight state; the map shows both gym capture zones and actual flag positions. Bots route to the actual spawn, escort, intercept, recover and can choose an ordinary directional pass when pressured with a clear lane. Snapshot payload includes flag velocity/facing. Edition bumped; update all clients together.
- Validation: 267/267 Node regressions; three full 3v3 seeded bot matches (roof 2–3, upper 3–1, gym 3–2). Chromium fixture used actual I, B and second-player Enter inputs for roof pickup, directional throw, catch, and gym capture; fixture repositioned fighters to exercise interactions, not a full human match. Rendered roof/carry/throw screenshots inspected. No live online, physical controller or Windows uploader test. Nothing published.

# v1.7.0 — Combat Feel

- Distinct contact pauses: light 5 ticks, medium 7, heavy 10; assisted light launcher 7, throws 10, stun-producing LED contact 2. Authored moves, damage, knockback, world physics and map art unchanged. Longer simultaneous contact pauses are not truncated.
- Hit and guard effects originate at the hitbox/hurtbox intersection; props use the actual strike contact. Low recoil state now reaches the existing art, hit reaction facing follows the incoming contact and the direction is included in snapshots. Launch effects follow knockback direction. Ordinary prop impacts get short material-colored contact cuts.
- Valid manual branches can be buffered during long startup; a whiff cannot cancel. Rejected directional cancels no longer turn the current move. Existing seven assist routes unchanged.
- Existing 61 processed sound assets kept byte-for-byte; no new samples from the supplied archive (655 audio files, 666 entries; 59 existing source paths match). No auditory audition capability here. Sound code changes: subtle synthesized low-frequency weight on heavy melee/launch contacts, material-aware strike mix and per-prop direct-impact audio deduplication. Existing synthesized fallback and default no-commercial-sample publishing protection retained. Subjective mix needs human listening.
- Original 259/259 regressions passed; final 263/263, unchanged scripted fingerprint 8b9ab445-11193931-11193931. Chromium actual keyboard: light/medium/heavy and low-hit reactions, early manual branch and whiff rejection, all seven auto routes, running forward light, trashcan spin, F pickup/I throw and I grab. The prior I-grab browser fixture failed on both base and modified builds because the preceding I release was not sampled; fixture now waits for release, then passes. Four rendered combat screenshots inspected. Browser audio: all 61 assets decode; expected event routing, fallback with all files unavailable produces nonzero audio. No actual listening, full human match, live LAN/WAN, physical controller or Windows uploader verification. No publication.
- Next: user playtest; only address actual gameplay issues, then move to Living Campus or objective improvements as desired.

# v1.6.2 — Arcade Spin

- Restore spinning loose props on upward launches: rotation can retain the old bottom contact until the object lifts, provided the resulting footprint fits. Heavy furniture, walls, and trombone keep the stricter collision checks.
- I still grabs teammates directionally. F also picks up a nearby teammate if no eligible item/banner is available; F never grabs enemies. CPU riders wait 90 frames before automatically hopping off, instead of immediately escaping. Human riders can jump off immediately. Ally pickup clears stale support and releases carried items to prevent orphaned carries.
- 259/259 regression tests passed (five added cases); simulation fingerprint unchanged. Chromium actual J, F and I input confirmed trash-can rotation, ally carry and throw, and original I grab, with no page errors. Visual screenshots inspected. No broader physics redesign or full new bot-match/LAN/WAN/controller/Windows tests in this targeted patch. No publication. Next priority: fun gameplay additions rather than another physics overhaul.

# v1.6.1 — Physics Reforged II

- Loose cargo requires its centre over a stable support plus a minimum contact width. Off-centre landings slide off; sleeping props wake immediately when their breakable floor disappears. Bottom-up stack motion and frozen airborne support remain intact.
- Residual crowded-prop overlaps resolve in two bounded positional passes, favouring the lighter movable object. Corrections are swept, never add damage or velocity, do not move frozen objects, and do not shift a loaded base after its cargo advances. Genuine blocked arrangements remain blocked rather than clipping through geometry.
- Angular motion is swept through intermediate orientations, stopping at the last safe angle. Tipping force and material coefficients remain as in 1.6.0; a sideways desk no longer offers the upright desk's slide-under gap. Rider transport uses a swept collision check.
- Heavy impacts retain the existing damage curve and 32-damage cap. No passive crushing damage or extra stun state. Accidental overlap with heavy furniture allows outward movement; a bounded escape correction prefers the held direction, then the other clear side or available headroom, without crossing unrelated obstacles or moving frozen/held/netted fighters. Incidental chain rearming, gravity and fighter bumps preserve recent per-prop hit history. Explicit attacks still reset contact history as before.
- Network edition/cache revision 1.6.1; no Firebase configuration, artwork, move damage/timing or map geometry changes. All clients need the same version. No publication.
- Baseline 243/243 tests; final 254/254 (11 new regression cases). Fingerprint 8b9ab445-11193931-11193931, intentionally changed by physics corrections. Tests cover edge support, loaded bases, crowd correction, frozen immobility, pin release and geometry safety, repeated-impact history, swept rider transport, intermediate angular obstruction and broken-floor support.
- Chromium: six actual game-script browser test suites passed on final code, including keyboard-driven pin escape, live off-centre cargo and falling locker (one 32-damage hit), centered/high aerial heavy tipping comparison, moving cart stack, all seven combo routes, running forward light, mass-dependent knockback, hinged door passage and reclosure, lift switch, frozen LED jump, both destructible wooden floors with no spawned panels. Screenshots inspected for pin escape, edge support and falling impact. Fixtures placed for focused scenarios; no human match. The concurrent tipping fixture initially struck too low and tipped the cabinet the other way, so the starting height was adjusted to test a genuine center strike and all six browser suites were rerun serially.
- Final seeded normal bot matches: 3v3 2–3 in 292 simulated seconds, 10 KOs; 4v4 3–2 in 341 seconds, 17 KOs. Both reached capture limit. Not broad balance proof.
- Limitations: still conservative AABB movement rather than a full rigid-body manifold; constrained piles may remain blocked when every legal exit is sealed. No extra damage/stun is inflicted by that condition; existing movement and attacks remain available. No guarantee of resolving every possible fully enclosed geometry arrangement. Live WAN/LAN, physical controller, Windows uploader and subjective human play-feel not verified. Next pass: stress crowded and frozen stacks, barricade escape paths, and performance under many moving props before Living Campus.

# v1.6.0 — Physics Reforged (first stabilization pass)

- Existing linear attack knockback, combo routes and fighter movement values retained. Solid furniture gets angular impulse from the height and location of the actual hitbox overlap; side prop collisions transfer contact-height torque. Tall cabinets can tip over after an off-center strike; centered hits slide them, wide low furniture is more resistant. Grounded overturning uses a bounded stability threshold and controlled face settling, not a full torque/rigid-body solver.
- Continuous conservative rotated bounds replace instantaneous quarter-turn dimension swaps for rectangular loose props. Airborne rotation preserves center; grounded rotation preserves bottom contact. Geometry checks refuse rotations into walls, props and platforms. Rotated rectangle combat contact additionally rejects empty AABB corners; prop attacks respect intervening solid geometry. Tipping edges can deal one existing armed impact, not repeated passive crushing damage.
- Round balls roll in relation to horizontal travel, keeping fixed collision dimensions; carts and robots lose their low rolling resistance on their sides. Existing material restitution and friction, spill traction, mass-based impulses and damage cap retained.
- Supported stacks advance bottom-up, moving with the support independent of spawn order. Swept cargo displacement prevents crossing thin obstacles; blocked cargo detaches, and broken or unstable supports release it. Frozen supports retain their actual shape and ignore stored spin for stack support. Held objects keep base grip dimensions; release restores their rotated bounds. Snapshots reconstruct matching geometry from a more precise angle. Fighter riding, frozen projectile platforms, hinged doors and destructible floors remain as before.
- Edition/cache version 1.6.0; all online players must use matching builds. Firebase configuration unchanged. No deployment.
- Baseline: 233/233 tests on extracted v1.5.11. Final: 243/243 tests, including ten added cases (contact-height torque, continuous bounds, corner rejection, blocked rotation, stack transport, support destruction, freeze/thaw, wheel friction, rolling, collision torque, guest dimensions, swept cargo, frozen airborne support). Some cases cover several behaviors. The intentional new fingerprint is e2c4c2f4-e2c4c2f4-c6809f47.
- Chromium: actual keyboard-driven low/high aerial heavy against vending machine, actual rendered tipping and fallen frames inspected; live cart transported book. Existing keyboard checks passed for all seven combo routes, running forward light, previous mass-based Up+Light/Up+Heavy behavior, hinged door passage and reclosure, lift call, frozen LED jump and both wooden floor breaks (no props spawned). New physics browser test rerun after final stack fixes. In-memory browser HTML uses real game scripts; not a live multiplayer session.
- Seed 1 full simulated 3v3 match finished 3–2 in 302 simulated seconds (10 KOs); 4v4 finished 3–1 in 214 seconds (12 KOs). These runs preceded the final swept-stack/frozen-support safeguard; final automated suite and focused browser checks passed afterward. No subjective human balance claim.
- Remaining limitations: conservative axis-aligned movement/obstacle collision, approximate overturning and no full rigid-body contact manifold or continuous pinning/crushing system. No verified live internet or LAN session, controller hardware, Windows uploader execution, or human match in this release. Future pass should focus on crowded collision, edge support, and careful crush/pin behavior before expanding environmental systems.

# v1.5.11 — Prop Knockback and Wooden Breakables

- The assisted Up + Light pursuit launcher retains its original fighter knockback and combo route, but uses ordinary Up + Light's impulse against props. With combo assistance enabled or disabled, the same prop receives the same impulse under equivalent contact conditions.
- Solid collision no longer forces every prop to slide horizontally. Deliberate rising strikes lift desks, carts and book carts according to mass; light rising hits leave heavy vending machines and lockers grounded while Up + Heavy can lift them. Side strikes preserve existing airborne vertical motion on solid props. Frozen props accumulate impulses without moving until time resumes.
- Both destructible wooden upper-floor sections remain breakable and open a real passage. They now spawn only the existing visual shatter particles and sound, never a loose panel or physical debris. Removed the obsolete live wallpanel kind, grip profile and artwork. Doors remain hinged; glass and other destructibles retain their previous behavior. Geometry and objective routes unchanged.
- Final Node suite: 233/233 passed. Chromium keyboard prop tests confirmed equal assisted/unassisted chair impulse, desk/cart lift, mass resistance for lockers/vending machines, and stronger upward hits. Both wooden sections were separately broken using two down-heavy keyboard strikes in Chromium: zero spawned props, one shatter per floor, fighter fell through the opening, no page errors. Captured screenshots. Previous same-update checks of all seven combo routes, frozen LED jump and door passage passed before the floor-only cleanup; live WAN multiplayer, physical controller and Windows uploader execution not verified. No publication.

# v1.5.10 — Single Art Style

- The current Canary Reforged character and Campus Reforged pixel-art pipeline is the only live renderer, including menus, portraits, carried objects and both school uniforms. Removed the style selector, the alternate character renderers, and the vector campus frame path. Legacy experiments are retained only in `tests/legacy-art/` to reproduce historical QA; they are not served or selectable. The existing shared loose-prop artwork is unchanged.
- Old saved art preferences are discarded on load; unrelated settings remain intact. The edition and script cache versions are updated. No changes to combat, movement, map geometry, assets or authoritative simulation.
- 228/228 Node tests passed, including the unchanged deterministic simulation fingerprint. Chromium exercised all seven keyboard combo routes, running forward light, and F pickup (one carried prop draw). The settings migration check used a mock storage API with actual Chromium UI and rendering; six deterministic campus canvas frames matched v1.5.9 pixel for pixel. The old style flags cannot select an alternative render path. Chromium also verified the lift switch, frozen LED jump, cart passage and door reclosure. No live online multiplayer, physical controller or Windows publishing test; nothing deployed.

# v1.5.9 — Second Pass

- Audited input-to-simulation-to-rendering and the host/guest transport independently of the existing tests. Preserved all move timings, damage, movement physics, character assets, hinged doors and campus geometry from 1.5.8.
- Each online round has an explicit identity. Rematches reset input sequences, histories, effects and acknowledgements; delayed state/input/results from the previous round are rejected. Recent confirmed effects repeat in a bounded 24-tick/40-event history and guests deduplicate by event ID. This mitigates short packet loss, not arbitrary outages.
- Map-click pings are queued into the next simulation tick so feedback is not cleared before consumption; team pings now reach relay guests and are filtered locally. Direct packets filter opponent pings on the host. Shared relay packets still carry shared state, including both teams' pings; this is not a new secure per-team relay.
- Guests correct room changes immediately, drop stale props omitted from complete visibility snapshots, and receive outdoor prop/net visibility across camera joins. Local movement prediction respects nopredict during reconciliation and clears stale ground references.
- Legacy vector environments no longer render held props twice or draw a carried ally twice when using the layered Reforged rig. Existing pixel renderer retained.
- 228/228 automated tests pass, including four new protocol regressions. Actual Chromium keyboard checks passed for all seven combo routes, running 6L, all six character styles, glass destruction, trombone retrieval, cart passage and door reclosure, frozen LED jump, elevator switch hit, and split-screen time-resume. The vector renderer was instrumented in Chromium after actual F pickup: exactly one held-prop draw per frame; screenshot inspected. The time-resume check initially failed under concurrent browser load (real-time screenshot sampling exceeded the reveal window), then passed on rerun. Localhost browser navigation was blocked by policy (ERR_BLOCKED_BY_ADMINISTRATOR); the two-client LAN test did not run. No live Firebase, human match, physical gamepad or Windows uploader execution. No deployment. All clients should use this edition.

# v1.5.8 — Feature Visibility

- Running forward light (A/D + J) always performs the directional Shin Kick (6L), even at full speed. Only explicit Up + Light (W + J) starts the five-hit pursuit when assistance is enabled. All six neutral auto-combo routes and manual cancels remain available.
- Reviewed input buffering, hit-confirm windows, state transitions, animation dispatch, throw contact, snapshot transport, rendering and HUD. Early deliberate repeat presses now survive auto-chain startup until the hit-confirm window; holding a button, whiffs and blocked contacts still cannot advance an auto chain. Reset reverse-beat state when starting a fresh chain. Throw release animations no longer create unintended melee hitboxes.
- Legacy character styles use authored combo and traversal poses instead of generic jab/idle fallbacks; throw direction and mass are captured at release. A compact, contextual combo counter shows confirmed route progress and current move, and controls help explains the actual routes. Online snapshots now transmit throw, dodge, uniform, ledge, counter and hit-reaction state and combo damage; intermediate received effect events and relay-window events are retained instead of discarded. Edition/cache revision bumped; existing Firebase configuration unchanged.
- 224/224 Node tests passed, including new early-repeat, phantom-hitbox and snapshot tests. The deterministic simulation fingerprint was intentionally updated because combat input and throw behavior changed, not because of presentation alone. Actual Chromium keyboard tests confirmed all seven complete routes, running forward light, and rendering across six style paths; screenshots inspected (seven views). Local script contents were inlined because localhost HTTP navigation is blocked by this sandbox. Additional Chromium checks confirmed hinged-door cart passage and reclosure, lift call, frozen LED jumping, glass destruction, F retrieval, and split-screen time resume. No full human match, live Firebase/WAN session, hardware controller or Windows uploader execution; no publication. This is a targeted visibility and behavior audit, not a claim that every rare game state has been human-playtested.

# v1.5.7 — Fixed Doors

- Doors are permanent hinged architecture, not physics props. Sufficiently strong prop collisions still swing the door open and pass through with the existing 86% impact velocity retention. Fighter slam-through and repeated melee strikes still open doors. No loose door panels, detached-door carry profiles, or broken-door visual state remain.
- Six wooden infill sections above interior ground-floor doors have been replaced with the original continuous brick walls. Glass, skylights and destructible wooden floor panels remain unchanged.
- Open doors stay open while the passage is occupied, and reclose after it clears; exhausted door impact HP resets on closing. The timer respects stopped time. Existing riding, stopped-time platforms, ally throws, and elevator interactions are retained.
- Updated multiplayer build edition and cache-busting version. Existing Firebase settings unchanged. Use matching 1.5.7 clients.
- 221/221 Node tests passed. Real Chromium practice checks passed for a moving cart clearing a door, door reclosure, no detached door or wooden header, a melee lift call, jumping off a frozen LED, and both elevators' keyboard round trips. Captured and inspected `screenshots/fixed-doors-1.5.7.png`. Live online multiplayer, Windows uploader execution and subjective human playtesting not performed. No deployment.

# v1.5.6 — Environmental Interaction

- Stable moving props support riders, preserve relative motion and pass takeoff velocity to a jumping fighter. Armed props no longer automatically eject riders; spinning, destroyed or carried props lose footing. Normal small loose projectiles remain unsuitable platforms. During a personal time stop, frozen loose props (including LEDs and debris) become one-way footholds; moving or thawed projectiles do not. Airborne frozen footholds do not refill the net or air resources. Existing stop/reveal timings unchanged.
- Heavy props (including carts, book carts, robots, vending machines and lockers) break through closed doors when mass times impact speed reaches the new threshold of 95 and mass is at least 10; slower qualifying impacts still swing the door. Broken doors produce a single real carryable door panel. Six localized nonstructural wooden infill panels above interior lower doorways can be broken and picked up; wooden floor breakage also releases a carryable panel. Structural brick/concrete walls remain intact. F or I retrieves props; I/J/K/L throws held props or carried teammates. Ally throws retain steering and do not inflict friendly damage by themselves.
- Drink spills now span 320 world units, versus 92 previously; paint spans 276. Friction uses the same enlarged bounds as the rendered puddle.
- Both freight elevator decks are now solid (10 units thick); no drop-through from above or pass-through from below. F/G call or ride; melee and moving-object impact on a wall switch calls the lift if absent or dispatches it to the other floor if docked. The lift pauses for obstructions rather than clipping/crushing bodies. Both served rooms' time stops pause the lift.
- 220/220 Node tests passed, including 10 new environment interaction tests. Existing geometry and carry coverage expectations updated only for intentional partition and prop additions. Chromium keyboard-based practice checks verified a jab calls the lift, jumping off a frozen LED, detached door pickup/throw, and both elevators' complete F/G round trips. Fixtures were positioned for these focused tests; no extended human playtest, live online multiplayer, or Windows uploader execution. New props use existing authoritative snapshots, and the build edition is updated. No deployment. Momentum configuration and base combat damage/timings preserved; new structural thresholds, puddle sizes and ally launch speed are initial tuning choices.

---

# v1.5.5 — Stabilization

- Audited input focus, controller pause, practice reset, delayed results, stale online edition and snapshot state. Fixed stuck inputs, practice object/flag release, lift restoration, and frozen snapshot interpolation. Removed obsolete grapple markers, wire rendering/audio paths, cooldown state and unused branches; retained reserved snapshot slots and legacy selectable styles.
- Replaced the Band Room's oversized square acoustic panels with narrow fabric baffles, simplified gym support grids, and corrected clipped courtyard canopy artwork. No generated images.
- Trombone stays where it lands. Only the original instrument owner can retrieve it with F or I; collision ownership does not change instrument ownership. Other fighters can still strike it. No proximity or timed recall. Practice reset restores the instrument; removed remote ghost instruments when absent from the full instrument snapshot.
- Physical windows, skylights and wooden floor panels take direct melee damage without the thrown-object mass/speed threshold. Closed doors take one durability point per light/medium and two per heavy hit. Real hitbox overlap and obstruction checks are required; each target takes damage once per attack instance. Cracks, material-appropriate sounds and debris, collision removal, and snapshot health synchronization. Background decorative windows and structural walls remain intact. Existing thrown-object impacts are preserved.
- Baseline 205 tests passed. Final 210/210 tests passed; added owner-only F/I retrieval, no auto recall, both mirrored windows, skylights, floors, and door destruction checks. Chromium keyboard test verified two down-heavy attacks break a skylight and F manually retrieves the trombone. Final 39-view campus tour passed with aligned outdoor seams and no page errors. Earlier same-update Chromium elevator round trips and live animation dispatch passed. Source-level logic reviewed; no full live online multiplayer or Windows uploader execution. JavaScript syntax checked; exploratory TypeScript check of untyped legacy JS reports existing typing issues and is not a clean type check.
- No changes to weighted momentum configuration, approved E2 artwork, map routes, time-stop duration, or fighter-vs-fighter damage/frame data. All online clients must update. Nothing deployed.

---

# v1.5.2 — Campus Refinement test report
197/197 Node tests passed: 193 from 1.5.1, plus 4 stair tests (all six flights climbable without falling through; stop, reverse and jump on interior stairs; a trash can carried up a flight; tread centring). The geometry-signature and simulation-fingerprint tests are unchanged and passing. A Chromium tour of all 17 rooms ran with no page errors, with before/after screenshots in `screenshots/campus152`. Not run: performance, LAN, live internet, Windows, or a human visual review.

---

# v1.4.2 — Streamlined release

Removed the dedicated movement laboratory, its UI, standalone HTML and build script. Normal Practice and the separate animation viewer remain. No movement or combat tuning changed from v1.4.1. Prior lab references below are historical. Internal movement benchmarks and engine tests remain available.

---

# v1.4.1 — Weighted Momentum

Targeted movement retune of v1.4.0 based on player feedback that movement was too fast. New default: run 6.0, acceleration .40, braking .34, reversal .58, traction .10, air max 6.5, air acceleration .66, air braking .075, ground dash 10.0, air dash 11.0, dash retention .90. Jump heights and combat cancel rules unchanged. Prior Expressive Momentum is retained under `Expressive Momentum (1.4.0)` in the lab. Slide entry threshold is 64% of run speed (previously 68%) so early slide inputs still work with slower acceleration. Slide regression uses a longer traversal window to account for reduced speed.

Independent engine benchmark: max run 7.35 -> 6.0, run-up 10 -> 15 frames, reversal 6 -> 11 frames, coast 33.90 -> 49.98 px, dash carry 86% -> 90%. 171/171 automated tests passed including the new weighted-momentum regression and existing five-hit aerial pursuit, time stop, object physics, traversal and snapshot tests. Standalone movement lab rebuilt from shipping engine. Chromium navigation was blocked by environment administrator policy; no new hands-on, live multiplayer or Windows verification. No deployment.

---

## Prior release history

# FightTab 1.4.0 · Movement Reforged validation

## Results

| Check | Result |
| --- | --- |
| Deterministic simulation and regression suite | 170 passed, zero failed, zero skipped. The unmodified 1.3.3 baseline passed its 149 tests. |
| Practice and actual keyboard control | Chromium completed all five pursuit hits, reached each preset's expected run speed, exported tuning to JSON, restored saved tuning, vaulted a desk and returned to a six-fighter match using the release physics. Passed on both the normal site entry and the standalone HTML. |
| Remote guest's pursuit combo | Two Chromium clients connected through the local LAN relay. The guest used keyboard inputs. The host confirmed Lift Palm, air jab, knee, spin and meteor in order. The guest saw defender health decrease. |
| Eight-client LAN match | One host and seven guests joined. Every guest moved through keyboard input and the host processed the attacks. No page errors. |
| Personal time, presentation and props | Browser checks covered split-screen resume, frozen objects, delayed projectile contact, collisions from desk through two balls to a fighter, decoded audio and fallback when a sample was missing. |
| Performance sample | Across 600 Chromium frames with eight fighters and 61 props, frame time was 16.7 ms median, 16.8 ms at p95 and 50 ms at p99. Simulation step p95 was 0.9 ms. This is a single headless Linux run. |

The inherited 1.3.3 browser presentation check assumed an early minimum watch charge and failed on the original build. The updated check waits for sufficient simulated charge before triggering the watch. It then verifies activation, cancellation, frozen furniture, combat sound and 4v4 startup. The original simulation rules for charging the watch are retained.

## Seeded School Rivalry matches

Scores show the two schools in the same order on each build. Doors count transitions over the match. The eight-minute limit ended the 1.4.0 3v3 seed 1 match with a one-point lead and the 4v4 seed 2 match in a draw.

| Teams | Seed | 1.3.3 score, time | 1.4.0 score, time | 1.4.0 rooms | 1.4.0 doors | 1.4.0 KOs |
| --- | ---: | --- | --- | ---: | ---: | ---: |
| 3v3 | 1 | 3–2, 4:29 | 0–1, 8:00 | 13 | 269 | 17 |
| 3v3 | 2 | 1–3, 7:00 | 1–3, 4:15 | 15 | 226 | 7 |
| 4v4 | 1 | 3–1, 6:21 | 2–3, 6:19 | 13 | 467 | 19 |
| 4v4 | 2 | 2–1, 8:00 | 2–2, 8:00 | 13 | 408 | 30 |

These seeds exercise traversal, scoring and match completion. They are a small sample for evaluating competitive balance. The lab lets a human compare maneuverability and combo timing on the same course. Outstanding hands-on checks include physical controllers, Windows launcher and uploader execution, separate devices and live Firebase/WebRTC rooms.

## Reproducing the checks

From the extracted game folder, run `node --test tests/*.test.cjs tests/*.test.mjs` and `node tests/movement-bench.cjs`. For keyboard checks with Python Playwright and Chromium installed, run `python tests/browser-movement.py` for the site and `python tests/browser-movement.py FightTab-Movement-Lab.html` for the standalone lab. Set `FT_CHROMIUM` to use a specific Chromium executable. The lab can be rebuilt with `python tools/build-movement-lab.py`.

The complete movement measurements and default configuration are in [MOVEMENT_REFORGED.md](MOVEMENT_REFORGED.md). Earlier validation notes follow.

# v1.0.2 micro-patch validation

`node --test tests/*.test.cjs tests/*.test.mjs`: 36/36 passed on Linux. Five new checks cover underhand LED rise/fall, repeated grounded slide toggling, floor propulsion, wall recoil/free-air momentum, and frozen stroke deferral. Existing art screenshots are historical. Browser/controller/Windows/live Firebase not retested. Rotated instrument collisions use a conservative axis-aligned bounding box, not full rigid-body contact geometry.

# v1.0.1 micro-patch validation

`node --test tests/*.test.cjs tests/*.test.mjs`: 31/31 passed on Linux. Includes the original 28 checks with updated hold inputs and three new charge/stacking checks. Browser, controller hardware, Windows and live Firebase were not retested. Existing screenshots and the historical report below are from the original build.

# Test results

Environment: Linux container, 4 vCPU Intel Xeon @ 2.10 GHz, Node.js 22.23.5, headless Chromium via Playwright (pre-installed). No GPU, no Windows machine, no real human players, no live Firebase access. Categories are kept separate below.

## A. Static / simulation tests (Node)

Command (from this folder):

```
node --test
```

Output (abridged to the result lines):

```
ok 1 - movement: run, short hop vs full jump, double jump, fast fall
ok 2 - drop through a one-way platform and climb stairs only when holding up
ok 3 - air dash and instant air dash
ok 4 - normals: every ground and air move starts and ends
ok 5 - hit-confirm chain L > M > up-H launcher > jump cancel, whiffs do not cancel
ok 6 - damage scaling and hitstun decay end long combos (no infinite)
ok 7 - guard blocks, low hits standing guard, parry punishes
ok 8 - grab beats guard; throw escape works; ally can be carried and hops off
ok 9 - counter: valid window negates the hit and starts a short room-local mini stop; whiff recovers
ok 10 - LED scatter: six small pieces, per-target damage cap, finite lifetime, no friendly fire
ok 11 - trombone: short heavy toss, second press extends the slide, retrieval and recall
ok 12 - wire lasso: latches to a fixture and reels; once per airtime; misses recoil
ok 13 - time stop: room-local freeze, first damaging hit resumes exactly once, global clock runs
ok 14 - time stop: manual end, leaving the room, expiry, simultaneous users clash
ok 15 - time stop: thrown object freezes after a few personal frames and resumes with its momentum
ok 16 - doors: interact to enter, dashing into a closed door does not pass, slam both directions
ok 17 - barricade: a heavy prop on the far side blocks ordinary entry
ok 18 - banners: steal, capture with own banner missing, KO drops, own team returns, timed return
ok 19 - simultaneous captures in one tick are both counted
ok 20 - friendly fire: allied attacks and team-owned objects do not hurt teammates
ok 21 - breakables: window needs a real impact; skylight survives a normal landing
ok 22 - determinism: same seed and inputs give the same world
ok 23 - no starting prop blocks a doorway
ok 24 - coalesced relay writes preserve action edges and never deliver a packet twice   (v0.6 test, unchanged relay)
ok 25 - a listener that missed updates receives match start and newest snapshot         (v0.6 test)
ok 26 - merge preserves existing unrelated rules and is repeatable for database         (v0.6 Firebase setup test)
ok 27 - merge preserves existing unrelated rules and is repeatable for db
ok 28 - ambiguous and locally edited rules stop cleanly
# tests 28
# pass 28
# fail 0
```

## B. Simulated CPU matches (Node, seeded, all 6/8 seats CPU)

```
node tests/match-run.cjs 6 3 normal
node tests/match-run.cjs 4 4 normal
```

| Seed | Size | Score | Time | KOs | Rooms visited | Door uses | Slams | Time stops | Longest gap without a capture |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 3v3 | 2–1 | 480 s | 43 | 11 | 405 | 0 | 5 | 171 s |
| 2 | 3v3 | 2–2 | 480 s | 41 | 13 | 416 | 1 | 4 | 245 s |
| 3 | 3v3 | 1–2 | 480 s | 41 | 11 | 376 | 0 | 11 | 243 s |
| 4 | 3v3 | 2–1 | 480 s | 35 | 14 | 386 | 0 | 9 | 224 s |
| 5 | 3v3 | 0–1 | 480 s | 47 | 11 | 360 | 0 | 11 | 385 s |
| 6 | 3v3 | 0–2 | 480 s | 45 | 12 | 372 | 0 | 4 | 261 s |
| 1 | 4v4 | 0–1 | 480 s | 61 | 12 | 446 | 1 | 13 | 343 s |
| 2 | 4v4 | 0–0 | 480 s | 63 | 14 | 508 | 0 | 7 | 480 s |
| 3 | 4v4 | 2–0 | 480 s | 61 | 12 | 504 | 3 | 12 | 391 s |
| 4 | 4v4 | 1–0 | 480 s | 58 | 12 | 477 | 1 | 13 | 353 s |

9 of 10 matches scored; one 4v4 seed ended 0–0. (Before the last CPU change — carriers using time stop to escape and passing ahead to teammates — it was 7 of 10; the earlier run also had one 3v3 match won 3–1 at 329 s.) None reached three captures in this sample. Bots use LEDs (11–43 per match), trombone (3–17), time stop, doors and ladders; they rarely land counters (0–1) or lasso latches (0–1). These numbers show the objective loop works end to end; they say nothing about human fun or balance.

## C. Real browser (Chromium, served from `tools/serve.mjs`)

- `node tests/browser-screens.cjs` — drives the real page: menu, school select, a rivalry match, campus map, practice (all four specials, full time stop, slam door, stairwell ladder to roof, Suncrest cafeteria), split-screen local versus. **No page errors.** Output: `screenshots/01…14`.
- Manual scripted checks earlier in development caught and fixed: short key taps lost inside a frame; buffered direction lost on chained moves; practice panel overflow.
- `node tests/browser-perf.cjs` (1280×720, 4v4 CPU match, 600 frames):
  `{"fighters":8,"props":61,"frameMs":{"p50":16.7,"p95":16.7,"p99":16.8},"simStepMs":{"p50":0.1,"p95":0.3},"renderMs":{"p50":0.4,"p95":0.9}}`
  Frame pacing held 60 fps. Render time is JavaScript-side command recording in headless (software) Chromium; GPU rasterization cost on a real desktop is not captured. Input-to-visible latency was not instrumented.

## D. Network

### LAN, real browsers (8 independent Chromium contexts, one machine)
```
node tools/serve.mjs --lan --port 4180
node tests/browser-lan.cjs 7
```
Host + 7 guests joined by invite code, lobby filled 4v4 (8 human seats, no CPUs), host started; each guest held "left" for 0.7 s and pressed light. On the host every guest's fighter moved (−146 px for those who reached the gym wall, −246 to −293 px otherwise); each guest's predicted position converged to within a few pixels of the host after release. **PASS, no page errors.**

This test also exposed a real bug, now fixed: in relay/LAN mode a held direction was de-duplicated by the relay writer and released by the host after 0.5 s (fighters used to stop after −186 px).

### LAN with conditioning (120 ms latency, 30 ms jitter, 5 % loss on unreliable frames, both directions)
```
node tests/browser-lan.cjs 5 120,30,5
```
All 5 guests' fighters moved on the host (−146 px at the wall, −246 to −293 px otherwise); guest and host positions agreed within 5 px after release. **PASS, no page errors.**
A per-tick trace (`hold 11923 / guest 11867`) shows the predicted local fighter leading the host by roughly the conditioned latency and converging exactly once the key is released.

### Not tested
- **Live Firebase (Enter) rooms and internet WebRTC were not exercised in this session** (no authorization to create documents in the live project). The room/relay code is the v0.6.0 code with only the profile/edition changes; it should behave as before, but it needs a real two-household test.
- Real WAN latency, NAT traversal, TURN, mobile networks.
- Disconnect/reconnect beyond the idle-on-leave rule.

## E. Not done
- Human playtests (none; balance and fun are unverified).
- Windows execution of the BAT/PowerShell launchers and uploader.
- Physical gamepads.

## 1.0.4 regression
`node --test tests/mechanics.test.cjs tests/relay.test.cjs tests/setup.test.mjs`: 37 passed, 0 failed. Added a simulation check for six upward launches, distinct measured apex heights and travel distances, descent, and both facing directions. Existing LED damage cap, friendly fire, expiry, charged stop, stacked knockback and trombone tests pass. No new browser, live Firebase or Windows runs.

## 1.0.5 — Visual pass
- Node test suite: 37 passed, 0 failed.
- Chromium: rendered a sprite sheet from the actual new renderer, including every defined normal move and all specials; menu and practice mode rendered using the actual game scripts in an inline page (local file navigation blocked by the environment). No page errors during the checked scenarios.
- Full manual playtesting, live Firebase and Windows uploader not tested.


## 1.0.6 — Compact Canary
37/37 automated tests passed (mechanics, relay, setup). The 33-pose sprite sheet rendered in Chromium with inline source and no page errors. Direct file navigation was blocked in this environment; no full gameplay or live network retest was performed.


## 1.0.7 — Smear Frames

39/39 Node tests passed (37 existing plus two frame-window tests). Chromium rendered the inline preview and 420 normal-attack pose samples across both directions and school palettes without page errors. Full browser gameplay and live multiplayer not retested. Local file navigation was blocked; preview used the actual renderer scripts in an inline page.

## 1.0.8 — Combat Choreography
49/49 Node tests: 39 baseline + 10 auto-combo tests. Six chains connect on stationary dummy in both directions; hold, whiff, manual branch, directional override, opt-out, and explicit charge tested. Chromium inline preview rendered six simulated routes with actual character renderer, 300 samples, no JS page errors. Full local page blocked by environment (ERR_BLOCKED_BY_ADMINISTRATOR); no actual full game or live network retest. New multiplayer protocol fields reviewed but not tested across clients. Balance is provisional.

## 1.0.9 — Animation & Impact

`node --test tests/*.test.cjs tests/*.test.mjs`: **52 passed, 0 failed**. Includes the 49 existing tests plus finite/distinct pose coverage, all normal move frame windows and all 54 sample assets/provenance. JS syntax checks pass. Chromium: actual game scripts loaded inline (normal navigation returned ERR_BLOCKED_BY_ADMINISTRATOR); fetched/decoded all 54 assets with intercepted local files. Scripted keyboard E hold triggered one full stop; E press manually released it; captured actual activation and resume sample playback. Verified opt-out did not start sampled audio. Two simulated strikes on a frozen chair left x=1740 unchanged and accumulated two impulses; displayed live markers. Eight fighters rendered during local 4v4 smoke. No page errors. All six routes re-rendered at 50 frames each and connected in deterministic simulation. Local server HTTP check returned `audio/mpeg` for MP3. Not a human playtest; LAN / Firebase / Windows and actual perceived mix quality not independently verified.

## 1.0.11 verification
`node --test tests/*.test.*`: 58 passed, 0 failed. Old charge tests updated for new controls; threshold cases 0/90/120/121/240 frames, cap, retained charge, movement and no passive recharge covered. Chromium: actual game scripts inline because navigation blocked, banked 101 frames using S+E, E activates, E cancels; all 54 supplied audio samples decode, two frozen chair strikes accumulate, eight fighters render, zero page errors. Live multiplayer and Windows not tested.

## 1.0.13 — Side Profile & Compact Combat
- `node --test tests/*.test.*`: 59 passed, 0 failed, including new per-frame limb-length bounds across attacks and locomotion/special poses. All six auto-combo routes pass both directions; manual launch/jump cancel remains tested.
- `python tests/render-choreography.py`: pose sheet and all six simulated combo GIFs rendered in Chromium (300 sampled frames), zero page errors; observed full 4/3/3/3/3/3 hit chains. The pose sheet was visually inspected.
- Shorter attack rectangles are a balance change; fixed forward motion added to launcher/rising palm, upward and forward motion to air snap kick, increased forward movement of aerial backfist. No tracking or forced target adjustment. Body collision and hurtboxes unchanged. Legacy sprite styles not reauthored. Windows/live multiplayer and human balance testing not performed.

## 1.0.14 validation
63/63 Node tests passed. Added same-frame counter, guard-to-counter and active window, exact three-frame activation, and interruption/charge retention tests. Existing timing tests adjusted for intentional startup. Browser/live multiplayer and Windows uploader execution not retested.

## v1.0.15
64/64 Node tests passed. New gait test checks foot travel, lift, ground height, loop closure and braking in both directions. Chromium rendered 28 two-fighter preview frames without errors. Live gameplay and Windows uploader not retested.

## v1.0.16 — Fabric, Hit Particles & Locked Watch

- Both legs render behind a pelvis-aligned skirt with knee-responsive hem and pleats. Refined anticipation/recovery, idle, jumps, dashes and defensive poses; existing gait and attack data unchanged.
- Confirmed hits emit short contact flashes, moving directional sparks and tumbling fragments. Reduced-effects setting lowers particle count; effect count and lifetime are bounded.
- Hold E with an empty watch to rev; release to lock the bank (0.5 s minimum, 5 s maximum). The next press activates the entire bank after the existing three-frame startup, even if held or combined with down. No top-ups. Hits interrupt revving and lock valid charge; startup interruption retains it. Counter still uses a bank over 2 seconds and otherwise grants 2 seconds without consuming the bank. HUD displays BANK, REV, SET or STOP. Bot and controls updated.
- 68/68 automated tests passed, including no-top-up behavior, counter thresholds, animation/skirt coverage and particle lifetime. Updated renderer pose sheet and combo GIFs included. Live multiplayer and Windows execution not retested.

## v1.0.17 — Sound Direction & Animation Timing
- Reaudited 61 supplied sound samples by original filename, source category, decoded waveform and duration; trimmed leading silence and excess tails, level-matched short sounds and preserved the time-stop/resume recordings. Source and measured processing details are in `docs/audio/sources.json`.
- Punch/kick and swing routing follows the actual move; glass LEDs, metal instruments, cans, throws and doors use appropriate contact cues. Counter and manual freeze both use supplied time-stop and resume audio. Rev pulses follow the visible watch pull cadence; quiet local footsteps track traveled distance. Existing synthesized fallback and volume controls remain available.
- Neutral arms hang closer to the torso. Normal attack windup/recovery and selected defensive/special recovery interpolation are snappier; contact frames, run gait, move data and collision rules are unchanged.
- 70 automated tests passed. All 61 files decoded using Chromium WebAudio and representative real event calls started the expected sample buffers; six real-renderer combo previews (300 frames) completed without page errors. Browser normal page navigation was blocked, so the audio smoke test used in-memory asset transport. Human listening, full browser gameplay, live multiplayer and Windows publishing were not verified. No public deployment. Supplied commercial-game audio licensing has not been verified.

## 1.1.0 — Campus Reforged
**Automated (Node):** `node --test tests/*.test.*` → 81/81 pass (70 from 1.0.17 + 11 new), also from a fresh extract of the ZIP.
- `geometry-signature.test.cjs` (3): hashes of rooms, solids, platforms, doors, breakables, ladders, lift, switches, lasso anchors, props, prop kinds, nav graph, spawns, banner stands and campus dimensions match 1.0.17 exactly; an 8-CPU 2400-tick seeded replay hash is identical (simulation untouched).
- `environment-art.test.cjs` (8): every room bake is world-aligned and exactly the room's size; facades and cut sections bake; painters use only flat colours (no gradients); every physical prop has an outlined pixel sprite; every door/breakable/ladder/lift/switch state draws; bakes are cached; particle cap (≤260) holds and particles neither move nor age inside a stopped room, then resume; real platform kinds are unchanged.

**Browser (Chromium, real game page from `tools/serve.mjs`):**
- `browser-tour.cjs`: all 17 areas captured before (1.0.17) and after, no page errors → `screenshots/before`, `screenshots/after`, contact sheets.
- `browser-interactions.cjs`: door transition, stair climb, roof run/jump, window cracked/shatter/after, prop flight/impact, frozen debris + stored force, time resumes, local split screen, 4v4 combat — no page errors → `screenshots/reforged`, `screenshots/reforged_interactions_contact.png`.

**Performance (same machine, same session, headless Chromium, software GPU, 4 vCPU):** `node tests/perf-compare.cjs <1.0.17 URL> <1.1.0 URL> 3`. Each configuration alternates baseline/new runs 3 times; each run = 600 rAF frames after a 1.2 s warm-up, seed 9; numbers are medians of per-run percentiles. Render = time inside `Renderer.frame` (all views).

| Viewport | Mode | Render p50 / p95 (1.0.17) | Render p50 / p95 (1.1.0) | Frame p50 / p95 (1.0.17) | Frame p50 / p95 (1.1.0) |
| --- | --- | --- | --- | --- | --- |
| 1280×720 | 4v4 CPU, 8 fighters | 0.9 / 2.0 ms | 2.7 / 4.7 ms | 16.7 / 16.7 | 16.7 / 16.7 |
| 1280×720 | 2P split | 0.8 / 1.8 ms | 2.8 / 4.0 ms | 16.7 / 16.8 | 16.7 / 16.7 |
| 1920×1080 | 4v4 CPU | 1.0 / 1.9 ms | 2.9 / 4.3 ms | 16.7 / 16.7 | 16.7 / 16.8 |
| 1920×1080 | 2P split | 0.9 / 2.2 ms | 3.1 / 4.5 ms | 16.7 / 16.7 | 16.7 / 33.3 |

Render cost roughly triples (pixel pipeline + upscale) but stays far below the 16.7 ms budget; every configuration holds 60 fps at the median. The one 33.3 ms p95 (1080p split) was investigated: a dedicated profile of that case measured combined two-view render time ≤ 8.3 ms worst-case and 1 frame over 20 ms out of 600 per run, so the outlier is scheduler noise on the shared machine rather than render cost. Room/facade bakes (facades 50–90 ms each) are now pre-baked one per idle tick while the menu is up, so the first trip outdoors does not hitch. Real-GPU / Windows numbers not measured.

**Not tested:** live Firebase/internet play, LAN with 1.1.0 clients, Windows launchers, the uploader (never executed; no PowerShell available), human play-feel review.

## v1.2.1 face-only regression
`node --test tests/*.test.cjs tests/*.test.mjs`: 97 passed, 0 failed.
Added grid dimension/pivot/palette and eye-count tests. Rendered 11 state cels with original renderer and compared source hashes to 1.2.0. Gameplay/animation/carry modules unchanged. Windows uploader and live multiplayer not run for this cosmetic update.

## v1.2.2 — Anime Face
97/97 existing automated tests passed. Rendered actual rasteriser state cels and compared front and side against 1.2.1. Windows and live multiplayer not tested. No deployment.

## v1.2.4 — Exact E2
Restored the selected E2 design from the original Soft Pastel lab: exact 15×14 grids, [8,13] neck pivot, palette, hair root/shape and front-view layering. 41 reference cels match the original preview byte-for-byte, including all 36 heavy-animation ticks. Added permanent cel-hash regression. Body skeleton, animation definitions, simulation, carrying, maps, networking and audio unchanged from 1.2.2. Supersedes the inaccurate 1.2.3 artwork. Windows and live online play not retested; no deployment.

## v1.2.5 — Free Specials, Physical Flags & 360° Guard
103/103 automated Node tests passed (including the existing 41-cel E2 pixel hash check, rear melee and projectile guards in both facings, repeated specials without cooldown, explicit flag pickup and release, and eight reversible ladder cels with fixed 3D bone lengths). Existing geometry signature still matches; replay is checked for repeatability rather than identical historical outcome because gameplay rules changed intentionally. Chromium in-memory lab smoke test rendered climbing and a held flag, with zero page errors. Full live match/browser navigation, live Firebase multiplayer, Windows launch and uploader were not tested. No deployment performed.

## v1.2.6 — Living Hair
- `node --test tests/*.test.cjs tests/*.test.mjs`: 109/109 passed (103 baseline + six hair tests). The original 41 static E2 reference cels retain their exact hashes; dynamic hair is intentionally different. Tests cover chain length, anchoring, independent state, acceleration/braking, freeze/duplicate layered draw, reset, high-refresh constant-motion results and actual renderer integration.
- Chromium in-memory scripts: lab loaded; run, climb, banner and hair toggle exercised without page errors. Real `Renderer.frame` ran 90 frames with eight colocated fighters and all eight hair states present; synthetic movement and freeze, no errors (rough p95 12.9 ms in this software-rendered environment, not a full-match benchmark).
- Full browser navigation, human play-feel, Windows uploader and live multiplayer not retested. No deployment. The game protocol remains unchanged.

## v1.2.7 — Gym Net & Personal Time
- Up special (W + O; A/D + W + O offsets placement) replaces wire lasso with a rectangular knotted gym rope net. One net per caster; 270 active simulation ticks including six unfolding ticks; recasting replaces the old net without a cooldown. Clear spans are selected within room bounds, nearby fixtures can receive visible support ropes, and smaller spans are tried in tight spaces. A clear span without a fixture is an emergency suspended net; placement can fail if no clear span exists.
- Owner/team hold up or down in reach to attach; WASD traverses the net, jump detaches. Opponents touching the active net are immobilized in a tied-rope pose, eight fresh input presses escape; maximum 150 personal ticks, or escape on a hit, expiration or replacement. No repeat trap by the same net after escape. Flag/prop carriers drop on entanglement. Net is a simulation entity rather than a projectile, with team ownership and synchronized snapshots. Net lifetime pauses in another player's room stop unless the owner is active.
- Watch rev requires 120 earned ticks (2 seconds); earlier release or interruption discards the charge. Five-second cap, bank locking and three-frame normal activation remain. Counter default is 60 ticks (1 second); a valid bank (at least 120 ticks) is consumed instead. Frozen players can spend a valid watch bank instantly with E. Multiple room-local stops now coexist and expire independently. First damaging hit, manual cancel, leaving the room or KO still ends only the owner's stop. Frozen players without an active stop see the last rendered viewport and HUD, including split-screen isolation.
- Existing E2 face, reactive hair, object carrying, flag pickup, 360-degree guard, maps and regular attacks preserved. The internal casting state remains named lasso for legacy art compatibility; no wire is cast by the current move. Network edition changed, so all players must update.
- 112 automated tests passed, including intentional new rules replacing old wire/charge/clash assertions and new net and overlapping-stop cases. Chromium full game page smoke (local HTML and scripts injected in-memory because ordinary navigation is blocked): net cast, enemy trapped, frozen canvas held pixel-identically across frames, E wakes into overlapping stop, no JS errors. Live internet/LAN multiplayer, Windows uploader and human play-feel not tested. No deployment.

## v1.2.8 — Tactical Bots & Frozen Sight
- Reworked CPU decisions: role-based flag recovery, escort, interception and raid, hit-confirmed attack cancels, range-aware move choice, difficulty-dependent threat response, counters, thrown prop avoidance, net use and escape, valid watch banking and escape from overlapping stops. Bots output standard input bits; simulation, move timing, carrying and art modules remain unchanged.
- Frozen local viewport captures its first rendered stopped frame, including the room-local time-stop effect and static border/message. A valid watch bank prompts the player to use their watch. The captured HUD and camera are held without live updates until movement resumes. The live map is closed during frozen sight. Each viewport maintains its own latch.
- 120/120 automated tests passed (8 new AI tests). Three normal-difficulty seeded 4v4 matches scored 11 captures versus 2 in v1.2.7, with all new matches producing captures. This is a small sample, not a guarantee of match quality. Chromium in-memory full-game smoke confirmed the stopped frame differs from the live image, the stopped canvas remains pixel-identical across subsequent frames, and E restores live sight and movement. No browser page errors. Live network, split-screen frozen sight, Windows execution and human play-feel not independently retested. No deployment. Network edition unchanged because gameplay rules and snapshot schema are unchanged.

## v1.2.9 — Shared Time
`node --test tests/*.test.cjs tests/*.test.mjs` — 128/128 passed. Added eight regressions covering both activation orders, eight simultaneous users with independent expiry, interrupted cast startup, real melee, block and prop contacts, frozen-target cancellation, final coherent freeze flags/resume events, and mini-counter overlap.
`python tests/browser-shared-time.py` — Chromium loaded actual game modules and exercised local split screen with real keyboard inputs. First player stops time, second sees held view, second spends own bank and both viewports update and fighters walk, second timer expires and their view freezes again, final stop expires and both views resume; zero page errors. The expiry portion shortened timers for the browser test; full duration and independent expiry are checked in simulation. Live internet/LAN and Windows execution not tested.

## v1.3.0 — Net, Counter & Audio
- `node --test tests/*.test.cjs tests/*.test.mjs`: 131/131 passed, including revised counter startup/active/recovery boundaries and three new net cases (no aerial refill, real landing restoration, allied immunity, deduplicated enemy damage, destruction and occupant release, and frozen-net damage applied on thaw). Existing shared-time, carrying, objective, and character-art tests also passed.
- `python tests/browser-audio.py`: 61/61 files decoded; representative combat/time-stop/resume events started the correct supplied audio; no page errors.
- `python tests/browser-audio-fallback.py`: missing-all-assets scenario, browser gesture unlock succeeds, analyser observes nonzero output for synthesized combat/time effects; no page errors. This is a signal/routing test, not a human listening test.
- `python tests/browser-shared-time.py`: both players walk during overlapping personal stops; independent expiry re-freezes only the expired player; final expiry restores both; no page errors.
- Uploader opt-in uses explicit forced staging of selected audio files. Windows BAT execution and real GitHub publication were not tested; no deployment. Live network and human play-feel not tested. Commercial sample redistribution rights not verified.

## v1.3.1 — Net Combos & LED Burst
`node --test tests/*.test.cjs tests/*.test.mjs`: 138/138 passed (131 existing + 7 new). New coverage: actual heavy launch into net, high-speed movement substeps, exit/re-entry immunity, frozen and invulnerable trapping exclusions, seeded variation/replay/mirroring, single-use world contacts, per-target damage cap, friendly-fire exclusions, guard and frozen LED behavior. `python tests/browser-net-led-contact.py`: browser build rendered heavy-launch trap and LED contact particles without page errors (held input for 100 ms to ensure a simulation input tick). `python tests/browser-audio-fallback.py`: all 61 samples missing; new LED burst and other existing fallback effects produce nonzero waveform (LED burst peak 0.168 on this run). Browser HTML loaded with inline local scripts; no live online/Windows test or human listening assessment. No deployment.

## v1.3.2 — Chain Reactions
- `node --test tests/*.test.cjs tests/*.test.mjs`: 146/146 passed (138 prior + 8 new). New checks: mass-aware normal impulse and energy loss; desk→ball→ball→fighter chain and attacker credit; vertical collision and grounded support; frozen stored impulse and deferred damage; held/LED/debris exclusions; damage versus mass and speed; high-speed substep contact and friendly-fire protection; actual heavy attack into a desk/ball chain. Existing deterministic 8-CPU replay test, carry, LED and shared-time tests pass.
- `python tests/browser-prop-chain.py`: actual game renderer and live simulation in Chromium (in-memory local HTML/scripts). Desk→ball→ball→opponent; two or more collision events, target HP 91, no page errors. Screenshot `screenshots/prop_chain_1.3.2.png`.
- `node tests/match-run.cjs 1 4`: seeded full 4v4 CPU match completed 1–3 after 405 simulated seconds, 31 KOs, 15 rooms. Not a broad balance evaluation.
- Limitations: axis-aligned collision bounds, approximate rotation, no solid collision for held props/flags or tiny debris/LED targets; initial damage curve and restitution need human playtesting. Live LAN/online, Windows BAT and human audio listening not independently tested. No deployment.

## v1.3.3 — Time Resume
- `node --test tests/*.test.cjs tests/*.test.mjs`: 149/149 passed. Three new tests cover exact reveal tick boundaries, stationary fighters and stored projectile velocity, no charge spending while held, other-room movement, full/mini overlap and hit cancellation. Eight existing tests updated to account for the new intentional delay before thaw; their original momentum/net/LED assertions still run.
- `python tests/browser-time-resume.py`: actual Chromium local split-screen game with keyboard input, shortened final timer for deterministic test; both viewports captured the changed scene, the underlying canvases remained byte-identical during reveal, fighter/projectile positions held, stored projectile moved afterward, no page errors. Screenshot `screenshots/time-resume.png`.
- `python tests/browser-shared-time.py`: passed simultaneous movement, independent expiry, final reveal and release. Guest snapshot wiring inspected, not live network tested; delayed snapshots may shorten the visible portion of the host-timed transition. Windows uploader not executed; no deployment.

## 1.5.1 — Pickup & Motion Fix
- 193/193 Node regressions passed (including original 187, six new pickup and motion regressions).
- Chromium loaded the actual game scripts in memory, pressed F to pick up the real ball and I to throw it, then stepped 15 simulation sequences through the real character renderer. Coverage recorded in screenshots/motion/verified-1.5.1/coverage.json. No browser page errors. Short/full jumps, vault exit, pivot, and land poses confirmed.
- Original three-seed simulation fingerprint remains identical for the pre-existing scripted inputs (the new F functionality is explicitly excluded from that original fingerprint scenario).
- No live Firebase sessions, Windows uploader execution, or exhaustive subjective visual review performed.


## v1.5.3 — Seamless Campus
Render-only changes: complete street houses and monuments, continuous outdoor approach pavement and soil, connected traffic signal, continuous outdoor camera, and corrected backdrop tiling. Geometry, gameplay, movement, characters, and networking unchanged. 197/197 existing Node tests passed.

Chromium pixel renderer: 39 views, all 17 rooms, 16 doorway views, 4 street join views, 2 roof joins; no page errors. Both ground seams verified matching sidewalk and subsoil sample pixels. Outdoor camera shift for 20 units of player travel: 19.9999 units at both joins (previous renderer: ~880). This is a controlled render tour, not a live online match.


## v1.5.4 — Architectural Reforging
- Four indoor/exterior return staircases use shorter opposing flights, supported landings and continuous pixel-art stair silhouettes. Both gyms have seating-bank and aisle artwork. Stair geometry, stair anchors, navigation waypoints and localized support selection changed; room bounds, door connections and non-stair geometry remain intact. Hold W while moving onto an ascending flight, S while moving onto a descending flight, and reverse horizontal direction at the landing.
- Owl Courtyard, Maple Street and Sun Court regain individual camera framing, with a blended transition near each join. Ground artwork still matches at both street seams.
- Elevator wall buttons now request the floor they are on, F works for calling/riding when no item is selected, G is the dedicated lift input. Boarding at the bottom attaches bodies to the moving lift rather than static ground. Rider requests the opposite floor; active travel is not reversed by repeated input. F keeps item pickup priority.
- 205/205 automated tests passed, including four switchbacks in both directions, both gym aisles, carrying a prop and a flag, bot traversal, camera blend at three viewport widths and elevator calls/rides. Chromium rendered 45 environment views (all 17 rooms, doorways, joins and six stair structures) without page errors. Both sidewalk/subsoil samples matched across joins. Chromium keyboard F/G call and round-trip tests passed on both lifts using in-memory local game HTML.
- No image generation. Existing weighted movement values, combat, character art/animations, audio and Firebase configuration retained. Geometry changes require all clients to update. Live online multiplayer, Windows uploader execution, extended human playtesting and every possible traversal interaction were not tested. No deployment.

## v1.8.2 — Objective Output
- Reviewed the complete flag state-to-HUD/map/render path and the environmental collision-to-effect path. Added explicit team flag markers, a marked 112-unit gym capture zone, a dynamic objective line, room names for dropped/airborne flags, and distinct take/catch/drop/return feedback. The map now draws flags above players and roof labels inside roof regions; narrow split-screen HUD no longer overlays the scoreboard with the roster/feed. Removed noninteractive flags from normal practice rendering. Corrected defender return feedback to occur at the recovery location rather than only the distant spawn. Added material contact sparks for real chain impacts, avoiding duplicate strike/prop cues.
- Combat values, physical impulse/rotation, scoring requirements, campus geometry, art and AI behavior unchanged.
- 271 existing Node regressions and 2 new targeted tests passed (273 total across runs). New normal-rivalry two-local-keyboard Chromium check exercised actual pickups at all three seeded spawn types, a directional airborne throw and catch, map, carrier walking into the gym to score, respawn at the original roof, and a free flag entering the gym without scoring. Controlled placement sets up each scene, not an uninterrupted human match. Seven separate Chromium physics checks passed (arcade spin/grab, tipping/stacking, edge/pin/falling impacts, doors/frozen LED/lift, chain, mass-based knockback, both destructible floors). Additional browser check captured actual cart riding/jump-off and a rendered chain-contact effect. Inspected rendered images and corrected map roof labels and split-screen HUD overlap; an initial catch attempt missed because screenshot capture consumed the catch window; corrected fixture and reran.
- Flag cloth pause/thaw covered by existing regression; no full visual time-stop flag-cloth match, internet multiplayer, physical controller, Windows execution or subjective human playtest. No deployment.
- Completed bot runs observed at packaging: seed 1, 3v3, 2-3; seed 2, 4v4, 3-1.

## v1.8.3 — Cloth Flag
277/277 Node regression tests passed (273 existing plus four mesh tests). Actual Chromium keyboard test: rooftop pickup, running, reversal, throw, then free flag frozen by E and resumed by E; no page errors. GIF contains 90 rendered frames cropped from the native pixel framebuffer, with a test-only camera follow after release. Visual contact sheet inspected. Authoritative simulation fingerprint unchanged. Live multiplayer and Windows execution not tested.

Normal rivalry Chromium CTF check: all three flag spawns, pickup, airborne catch, walking into gym to score, original spawn return and no scoring from uncarried throws passed.

## v1.8.5 — Motion API verification
`node --test`: 286 passed, 0 failed. Five new checks cover both uniform renders, hold/root independence, contact/release timing, stdio MCP preview image content, and actual localhost HTTP requests/error handling. Visually inspected labelled contact sheets for all four studies. GIFs are real-rig previews (not in-game recordings), with neutral stage and demonstration effects; subjective animation quality remains up to user review. Claude Code connection and Windows launcher execution not tested. No live deployment.

## v1.8.6 — Motion Workshop
- Extended the existing project-local Motion API/MCP and added a browser workshop for hand/foot IK, alternate-yaw inspection, held keys, expression controls, authored one-tick fan or adjustable tapered-ribbon smears, frame-specific active hitbox rectangles, reference timing analysis, and isolated real gameplay preview. Read `tools/animation/WORKSHOP.md`. Launch `tools/animation/START_MOTION_API.bat` then open `http://127.0.0.1:8787/workshop`.
- Added an editable kick study and seven demonstration GIFs (six feature views and a second gameplay collision view). No new example is installed in the normal game. The only changes under `docs/` are opt-in ribbon rendering and its script cache version; default move definitions, damage, physics, art assets and existing animation selection are unchanged. Existing normal attack renders and all four previous motion studies match v1.8.5 pixel-for-pixel in both uniforms.
- 292/292 Node tests passed (286 previous plus six workshop checks). Chromium UI: actual IK drag, key hold/expression, alternate yaw, smear edit/removal, rectangle drawing, GIF analysis. Separate actual in-game keyboard 5H test hit the dummy using the edited collision rectangle. Two captures show real practice combat, with and without debug boxes. Chromium local URL navigation is blocked in the environment; UI tested using exact HTML/JS with an API test bridge, practice separately through inlined actual game scripts and the same preview hook. Direct HTTP endpoints were independently tested. No assertion of full end-to-end iframe/Windows/Claude Code/live multiplayer execution. The reference analyzer is measurement and contact-sheet assistance, not automatic pose reconstruction. Free 3D pose sculpting and arbitrary locomotion gameplay overrides are not supported. No publication.

## v1.8.7 — Downhill Slide
- Use direction + Down + Dash (A/D + S + Shift on default keyboard) to deliberately slide on flat ground, stairs, fire stairs and gym bleachers; running + Down still starts the original flat slide. Hold Down to coast; release it to recover when clear, press Jump when clear to carry momentum into takeoff, or brake with the opposite direction. Downhill speed builds to 1.45× dash speed (14.5 vs 10 world units/tick on the default profile); flat ground conserves entry speed but cannot generate speed; uphill and reversing slow down. No slide damage or added invulnerability. Low-clearance desk traversal preserved. Ordinary stair walking is unchanged; switchback landings still require reversing horizontal direction. Existing carry rules remain.
- Authored ten slide key poses using the project Motion API (`tools/animation/motion-examples/slide-runtime.json`), compiled only pose data into the actual runtime selection; no studio root motion is installed. Drop, heel skid, speed-dependent held cels and recovery, support-aligned slope stance, hair follow-through and modest dust. Shared pixel renderer fills a missing neck connection without repainting facial/collar pixels. Existing 41 E2 reference cels remain unchanged. Replicated support slope ensures guests can draw the appropriate slide pose; game edition and script cache updated to 1.8.7.
- 306/306 Node regressions (292 previous, 14 new); all ten mirrored slope flights, flat friction and reverse, low desk clearance, jump momentum, chin-to-chest rendered pixel connectivity across 70 pose/uniform combinations, and slope snapshot payload. Actual Chromium keyboard downhill slide reached 14.5 px/tick; desk traversal without desk displacement and jumping after release passed. Captured real gameplay GIF and inspected downhill still, then refined downhill torso lean and arm posing and reran checks. Studio render of ten-key study completed without warnings. Browser fixtures start at selected stair and desk, with exact game scripts inlined (local browser navigation limitation); no claim of human playtest, live WAN, controller hardware or Windows uploader execution. Nothing published.

## v1.8.8 verification
313/313 Node tests in the complete suite; seven targeted VFX tests rerun after adding the Surface Lab route. Chromium editor checks through an HTTP test bridge passed timeline, parameter edits, add/delete, playback, invalid edits, JSON and PNG exports. The full lab is bundled from the user project unchanged; the route is checked, not a new independent 47-effect quality audit. Four rendered neutral-stage studies inspected. No live gameplay, subjective audio listening, Windows execution or live multiplayer test. docs/ unchanged relative to 1.8.7.

## Canary Recovery Preview (independent fallback from 1.8.8)
See `tools/animation/recovery-review/README.md` for the scope, tests and limitations. This is not the recovered Work Mode source or a complete character overhaul.

## v1.9.0 — Canary Character
320/320 Node tests (316 baseline + 4 new). Archived historical 41-cel input fixture retains the original expected pixel hashes. 696 pose/uniform chin-to-chest connectivity checks, all 39 attack timelines and original striking geometry. Actual Chromium inputs: 21 direct active cels, all seven combo routes, four specials and watch charge/activation, confirmed hitstop/manual cancel tests, downhill slide/desk/jump, teammate grab/throw, trash can spin, all CTF spawns/passing/catch/capture. One concurrent combo timeout resolved by sequential rerun. See `tools/animation/canary-review/ANIMATION_COVERAGE.md`. No real WAN, hardware controller, Windows uploader execution or human quality sign-off.


## v1.9.1 — Anime Motion

The live game now uses new idle acting, a more pronounced sprint, and a completely reauthored neutral-heavy turning kick. The user's request explicitly approves these three changes only. The eight sprint cels were compiled from `../motion-examples/anime-sprint.json` using the Motion API's fixed-bone IK targets; runtime still uses the original distance-based gait clock. The neutral-heavy timeline is exported to `neutral-heavy.json` with its original 12 startup / 4 active / 20 recovery ticks. One authored smear tick, strong diagonal contact, brief hold, turn-through and composed recovery. No simulation root displacement is added. Idle uses a wide stance, asymmetric arms, backward tilt and revised rare gestures. Loaded running and idle use conservative poses to keep object/flag grip alignment; the exaggerated sprint is for free movement. The existing jog is retained.

Verification: 320/320 Node regressions passed. The previous contact geometry regression was narrowed only for 5H, replacing exact old geometry with a requirement that the new striking foot lies inside its unchanged hit rectangle; the other 38 move geometry assertions remain. Existing carry-grip tests now use the explicit loaded running cycle. A first run revealed a chair grip reach problem, corrected by preserving the loaded gait. The neck connectivity test and foot planting tests pass. Chromium real keyboard recordings of idle, running and neutral heavy against the stationary practice dummy were made for both builds; heavy landed in both facings (two uniforms); new 5H contact lean -46 degrees and max sprint lean 46 degrees, versus previous 17 degrees for sprint. No page errors. Controlled starting positions and independently recorded browser sessions; comparison is not a frame-synchronized replay. The enlarged studio comparisons use exact pose ticks from the real pixel renderer, with static hair fallback. Actual gameplay GIF uses the live hair renderer. No image generation.

No move definitions, input rules, movement physics, net protocol, sound assets, campus geometry or other combat mechanics changed. Existing network edition retained, display/cache version updated. Only `docs/index.html`, `docs/js/util.js`, and `docs/js/canary-anim.js` differ in the playable tree. Live network, Windows uploader and subjective artistic quality not verified. This is not a complete reanimation of the rest of the moveset.

## v1.9.2 — Motion Polish
Focused revision of the three v1.9.1 benchmark animations following player feedback that the personality improved but the motion felt janky. Idle retains a wide asymmetrical stance and smug expression, with smaller breathing changes and a staged gesture return. Eight sprint cels are compiled using the existing Motion API from `tools/animation/motion-examples/anime-sprint-refined.json`; less extreme swing-leg folding, coherent arm swings, 32–36 degree forward lean, planted stance and a visual upper-body jog transition. Loaded gait and gameplay speed unchanged. Neutral heavy uses four windup poses, a more compact but distinct smear, the same striking foot geometry, and a staged pivot/recoil instead of the abrupt full turn. New pose recipe and actual rendered comparison sheets are in `tools/animation/anime-motion-review/polish/`. No simulation, timing, input, network edition or assets changed. Display and cache version bumped.
Verification: all 320 Node regressions passed, including foot planting, head connectivity, carry grip and the unchanged 5H contact window. Motion API sprint audit: zero warnings/errors; max target error 0.039 art pixels. Chromium recorded actual idle, run and 5H input sequences for 1.9.1 and 1.9.2; 5H landed in both directions and both uniforms; refined running lean reached 36 degrees. Reviewed contact sheets and actual gameplay stills. Captures use controlled starts and separate sessions; subjective smoothness, live multiplayer and Windows uploader execution not verified. No deployment.

## v1.9.3 — Combat Choreography
Reauthored the contact and recovery silhouettes for the 38 remaining attacks and retained the approved 5H contact/recovery while enlarging its smear. All 39 move IDs use bold authored startup smear cels; distinct width and curvature per move. Previously implemented special smears widened; brief movement/gesture smears added to the earlier animation set. Gameplay data unchanged. See `tools/animation/choreography-review/README.md` for verification and limitations. 320/320 Node regressions pass, all seven keyboard-driven auto-combo routes connect in Chromium, and contact/neck geometry checks pass. Live video captures partial; subjective quality and WAN multiplayer unverified. Nothing published.

## v1.9.4 — Leg Anatomy

Reauthored low attack support legs, crouch/guard/landing/braking/recovery keys to avoid knee-supported standing poses. Preserved the approved downhill slide (140 sampled rendered cels identical), all hitboxes and gameplay mechanics. Added `tests/leg-anatomy.test.cjs`; see `tools/animation/leg-review/` for actual before/after renders and browser logs. 320 existing checks plus three new anatomy checks. All 21 direct attacks, seven combo routes, four specials and watch activation were triggered in Chromium. No live WAN or Windows execution test.


## v1.9.5 — Running Anatomy
Reauthored the eight free sprint cels with the Motion API (`tools/animation/motion-examples/anatomical-sprint.json`), with a taller pelvis, naturally flexing loading leg, more extended support leg, a less folded swing leg and a clear push-off. Maximum rendered knee flexion reduced from 134 to 111.25 degrees in controlled running tests. Retains existing eight-cel distance clock, speed, foot planting, arm counter-swing, live hair, and acceleration smear. The loaded gait, jog, slide and all attacks remain unchanged. No physics, input, hitbox, network edition or balance changes; cache/display version updated.
Verification: 325/325 Node tests, including 800 distance/facing samples of live knee and foot placement, original 140 identical slide renders, and preexisting gait, carry, combo and hitbox checks. Motion API target error <0.046 art px; no compile warnings. Actual Chromium keyboard runs triggered all eight sprint cels in both directions and both uniforms, in both builds, without page errors. Browser uses the actual HTML/script content via a local test bridge, not an online deployment. Synchronized close-up comparison is rendered with the game pose and hair renderer; separate normal-scale gameplay clips are independent recordings. No live internet multiplayer, Windows uploader or subjective human sign-off.

## v1.9.6 — Athletic Run
Reduced free-running cadence from a 100- to 160-world-unit cycle (37.5% fewer steps per second at the same speed; 7.2 to 4.5 at 6 units/tick and 60 Hz). Reauthored eight held running cels via Motion API: 18–21 degree torso lean, quieter arm swing, lower swing-foot lift, peak sampled knee flexion 102.5 degrees. Free jog gets eight complementary cels and a 112-unit cycle; loaded jogging and running preserve their original poses, 76- and 100-unit cycles. Footstep timing follows the corresponding gait. Physics, controls, combat, slide, network edition and character art remain unchanged. Only canary-anim.js, util.js and index.html differ within the playable website.
Verification: 326/326 Node tests, including all prior anatomy, carry, contact and unchanged-slide tests plus cadence and loaded-gait regression. Actual Chromium keyboard runs triggered all eight running cels for both directions/uniforms in old and new builds, no page errors. Motion API target errors below 0.044 art pixels, no compile warnings. The enlarged comparison renders at equal world velocity (6 units/tick) in normal and half speed; gameplay video uses independent browser captures. Some approximate stance-foot slip remains; human animation quality, live online multiplayer and Windows uploader execution unverified. Nothing published.

1.9.7: 328 Node tests passed; Chromium keyboard running comparison passed both directions and uniforms. Live multiplayer and stair gameplay not verified.

## v1.9.8 — Momentum Motion
Presentation-only extension of the inertial gait. Ordinary jump preparation, takeoff, ascent, apex, falling, fast-fall recovery, hard-stop, direction reversal and ordinary landing now use authored poses modulated by bounded damped springs, velocity-dependent blends and fixed-bone foot IK. Landing compression persists into the ordinary standing state, allowing visible recovery without changing the two-tick landing lockout. Brake/reversal visual context continues across deceleration and turns. No gameplay physics or networking changes. Existing slide, slide recovery, attacks, guarded actions, scripted traversal and loaded poses are bypassed.
Verification: 331/331 Node tests (328 previous + three targeted checks). Actual Chromium keyboard run exercised acceleration, release, reversal, jump, fast fall and landing; 195 rendered state samples, peak normalized impact 0.803, peak brake 0.868, minimum measured grounded knee clearance 5.47 art pixels. The phone MP4 is a synchronized enlarged sprite replay from the same recorded input/state trace using the old and new game renderers, with live hair simulation; it is not a recording of two live matches. The inspection sheet selects representative frames. Steady running remains largely unchanged by design. Human subjective quality, alternate uniform/facing combinations beyond the captured recording, live internet multiplayer, slope transitions and Windows uploader execution have not been independently tested in this release. No publishing performed.

## v1.9.9 — Full Locomotion Momentum
- Presentation-only traversal context derived from actual velocity, remaining air jumps, wall lock, terrain and traversal states. Second jump uses a distinct thrust, tuck and reach; wall kick uses a forceful leg extension, tuck and release. Both have short impulse smears and bounded spring-like torso/arm follow-through. The old stepped full flip on ordinary second jump is replaced by this controlled burst.
- Ground/air dash transitions, air steering, slide-to-jump and slide recovery, vault/release, wall contact, ledge catch/mantle, climb mount/dismount and moving-prop balance use momentum-aware transitions. Climb IK retains rung/rope/net targets and wall/ledge contacts are solved after the visual overlay. Mantle uses distance to the lip to blend the pull, chest-over and rise phases. Ordinary landing absorption also receives impulses after air traversal. Defensive rolls, techs, attacks, specials, existing carrying animations and the active downhill slide retain their authored behavior.
- Only anim-core.js, canary-anim.js, util.js and index.html changed under docs; all simulation, movement speed, damage, hitbox, input and networking code is unchanged. Display and cache version bumped; network edition unchanged because this is cosmetic.
- Verification: 335/335 Node tests (331 existing + 4 new). Existing 140-frame active-slide image fingerprint still matches. Chromium using the project's actual scripts/HTML through the local test bridge: keyboard second jump and wall kick in both directions/uniforms, air dash and exit, vault and exit, rope climb/dismount, slide-to-jump, ledge catch/mantle, plus live moving-cart balance in a controlled setup. Inspected representative gameplay screenshots in screenshots/full-locomotion/. Tests are controlled practice scenarios, not a full human match. No new videos requested. Direct net climbing, stair/elevator routes in the new build, arbitrary defensive transitions, live online multiplayer, Mac/Windows execution and subjective animation quality were not separately verified. No publication.
- macOS local launch if Node.js 18+ is installed: from the extracted project folder run `node tools/serve.mjs`, then open http://127.0.0.1:4173 (or the URL printed by the server). The BAT remains for Windows publishing.

## v1.9.10 — Combat Anatomy & Momentum
- Starting point: verified 93 playable files from FightTab v1.9.9 Full Locomotion.
- Revised lower-body choreography across all 39 live normal/auto-combo attacks (1,034 attack ticks). Explicit stance targets for grounded strikes, corrected low-kick and sweep support, fixed-length leg chains, combat knee flexion bounded to 120 degrees, and retained original active-window alignment. The crouching heavy sliding *attack* is corrected separately from the untouched downhill slide movement.
- Cached authored recovery cels provide eased, articulated foot/hip transitions. A bounded spring in the presentation context responds to actual velocity/acceleration during recovery only; active poses, one-tick bold smears and hitstop/time-stop freezing are preserved. No combat mechanics, movement physics, attacks, CTF, abilities, or audio changed. Existing studio and all prior art/tooling retained.
- Reviewed contact, windup and recovery comparisons for every move, plus selected gameplay screenshots. The comparison PNG is in `tools/animation/combat-anatomy-review/`; no new comparison videos were made, per the user's preference.
- Full regression suite: 338/338. All 21 direct attacks exercised by real keyboard in Chromium (alternating facings/uniforms) and observed in contact and recovery during controlled practice whiffs. All seven auto-combo routes actually connected in Chromium, and running forward light remained 6L. All 140 downhill-slide render samples match the approved reference. Previous authoritative simulation fingerprint unchanged. Recoil only affects the renderer; live Internet multiplayer, Mac execution, long human matches and subjective animation quality remain unverified. Nothing published.

## v1.9.11 — Uniform Cloth
- Node regression suite: 342/342 passed (338 previous + 4 uniform-cloth checks). Tests verify lag, settling, bounds, freeze/idempotence, discontinuity reset, hem envelope, live raster difference and static renderer consistency.
- Chromium `tests/browser-uniform-cloth.py`: actual keyboard run/jump/slide, both facing directions and uniforms; live cloth samples verified; six screenshots visually reviewed. Controlled practice setups. Freeze is covered by deterministic solver test, not an end-to-end multiplayer time-stop test.
- No new audio/visual assets; no AI imagery. Live multiplayer, macOS hardware and full cloth collision not tested/implemented.

## v1.9.12 — Impact Trails
- 346/346 Node regressions pass (342 previous and 4 new): all 39 authored smear paths and mirror coordinates, once-per-attack emission including skipped smear ticks, freeze/elapsed-time behavior, reduced effects, material-specific particles and grounded trombone rotation with obstruction rejection. Existing trombone extension/recoil/retrieval and approved downhill slide tests pass.
- `python tests/browser-impact-trails.py`: controlled Chromium practice, actual keyboard light/medium/heavy contact, left-facing heavy whiff without false impact, grounded trombone struck with low light and producing brass sparks, special toss rotating and second press extending. Captured and inspected real rendered frames. Live Internet multiplayer, macOS hardware, and subjective feel in human matches not verified. No publication.

## v1.9.13 — Climb Motion
- Rebuilt the ladder, rope and net climbing poses and grip solver. Eight authored alternating reach/pull/step cels provide the design; the live pose is evaluated from continuous traversal distance with eased swing targets and restrained momentum-driven torso settling. Descending reverses the vertical cycle. Stopping on a net retains the last movement axis rather than snapping back to a vertical pose.
- Fixed-length three-dimensional IK bends knees toward the climbing surface and elbows downward/back instead of splaying limbs sideways. Ladder hand and opposite shoe support target the rung pitch; net/rope grip locations are approximate visual contacts, not new gameplay colliders. Retained original uniform cloth, hair, existing airborne dismount motion, and approved slide. No simulation or trombone changes.
- 349/349 Node regressions passed (346 previous + 3 climbing anatomy/contact checks). Actual Chromium keyboard practice tested indoor ladder, fire escape and rope ascent, pause, descent and dismount; net ascent, left/right traversal, pause and dismount. Inspected rendered pose sheets and gameplay screenshots. No comparison videos. Live multiplayer, physical controllers and macOS hardware not tested. No deployment.

## v1.9.14 — Aerial Scatter
- `node --test tests/*.test.cjs tests/*.test.mjs`: 353/353 (349 baseline + four new aerial scatter checks: downward mirrored spread/recoil/air resources, original ground toss, landing conversion, distinct animation phases). Authoritative baseline fingerprint unchanged.
- `python tests/browser-aerial-scatter.py`: passed actual directional-special keyboard inputs from controlled airborne setups in both directions and a grounded setup; verified six downward/upward projectiles respectively and limited recoil without new air resources. Inspected gameplay screenshot. No videos. Live multiplayer, repeated-cast human play feel, and macOS hardware not verified.

## v1.9.15 — Motion Trails
- `node --test`: 357 pass, 0 fail. Updated obsolete climbing sample spacing to the new 18-unit half-stride. Existing simulation fingerprint passed.
- `python tests/browser-climbing.py`: hatch, fire escape, rope, net (up/down, lateral, idle and dismount) PASS.
- `python tests/browser-impact-trails.py`: 5L/5M/5H impact, moving 6H ribbon root and limb tracking, left-facing whiff, trombone spin and slide extension PASS.
- `python tests/browser-aerial-scatter.py`: left and right airborne fans, ground upward throw, unchanged small recoil and spent air resources PASS. Tested sampled angle spread at least 45 degrees; the configured full cone is 74 degrees.
- Automated geometry checks cover all 39 attack ribbons and four special variants. Not a live internet multiplayer test or an exhaustive human playtest. No new video captures.

## v1.9.19 — Slide Contact
- The trombone slide now sweeps the actual rotated and mirrored U-tip across its 36-unit extension. A small 6.5-unit rounded contact radius includes the visible tip and gameplay tolerance. Only confirmed tip contact generates recoil; unrelated body obstruction denies the stroke rather than adding thrust. The bell anchor stays fixed when freely extending/retracting; real contacts retreat along the slide axis, with a swept clearance check preventing the bell from passing through a second obstacle. A maximum 3-unit extra clearance correction is allowed only after confirmed contact.
- Instrument rotation and horizontal contact use a two-piece oriented approximation instead of the full inflated rectangle; crowded props ignore empty corners. Ordinary vertical/floor support and attack hitboxes still use conservative arcade bounds, not a full rigid-body solver. No changes to toss speed, original spin direction, bounce force range, LED damage, other abilities or animations. All online players need matching versions.
- Verification: 377/377 Node regressions, including four new tests for mirrored diagonal book contact/near-miss, stationary visual bell and unchanged incoming velocity in free air, and a blocked retreat. Original deterministic simulation fingerprint unchanged. Chromium controlled practice actual keyboard O throws/settled floor bounces in both directions; O slide against a book in each direction (true contact delta velocity approximately ±6.084 horizontal, -6.084 vertical; near-miss delta zero). Representative screenshot inspected. These are controlled scenarios, not an exhaustive human playtest. Live multiplayer, macOS hardware and Windows uploader execution untested. No deployment or videos.

## v1.9.20 — Item Locators
- Reusable `FT.ItemMarkers` HUD module: `collect(world, me)` selects targets, `layout(targets, view, scale, W, H, opt)` projects world positions to viewport coordinates and separates overlapping badges, `draw(...)` draws the circular upright item icon and independent directional pointer. Add new target providers and icon painters for future abilities. No simulation changes.
- A deployed trombone is tracked only in its owner's local viewport using the fighter's persistent `tromb` ID, not the prop's last attacker. Existing guest snapshots supply that ID. Marker disappears when retrieved, destroyed, or the viewer is KO/respawning. This is HUD visibility, not additional network-level secrecy.
- Both CTF flags receive team-colored icons only in carried/thrown/dropped states; no locator while at the flag stand. Carried positions follow the carrier offsets. Returning or capturing a flag removes the locator immediately. Onscreen badges sit above their items; offscreen badges point toward their actual positions at the viewport's safe inset. Existing map and score rules unchanged. Locators follow existing frozen-view latching.
- Verification: 383/383 Node regressions (six new); actual Chromium keyboard toss/retrieve, real roof flag pickup/throw/catch/capture, both split-screen owner views, controlled offscreen left/right reposition. Actual screenshots inspected. Live Internet multiplayer, Windows uploader and macOS execution untested; no publishing.

## v1.9.21 — Personal Setup
- Selective personal-time acceleration on Canary's own live full or mini stop in her current room. Trombone toss authored clock 1.75x (14→8 startup ticks, 30→18 total); net deployment 2x (6→3 startup, 18→9 total). Integer action frames and crossed milestones retain a single release event and the pre-release smear. The host still advances physics, input buffers, invulnerability, stop/match clocks, prop arming, LED fuses and net lifetime once per real 60 Hz tick.
- Directional grab reaches a prop in 2 rather than 4 ticks, a teammate in 3 rather than 4; enemy combat grabs and objective grabs retain their old timing and priority. F pickup and teammate carry attachment are already immediate. Initial prop lift into the hands moves at 2x, with ordinary carried turns unchanged. Prop and teammate throw release remains immediate, with 1.75x / 1.5x authored recovery (grounded 13→8 / 13→9 ticks). The ordinary launch impulses, collision and no-melee-hitbox rules are preserved.
- Doors commit in 2 rather than 14 ticks. Initial and commit-stage barricade checks, door lock, end-of-traversal invulnerability and actual room-exit stop termination remain. An accelerated action that loses personal time resumes its ordinary clock after the existing reveal/freeze, rather than banking the bonus. Direct attack, watch, movement, counter, LED, damage, knockback, flag, scoring, HUD and networking behavior were otherwise left intact. Existing LED 14→5 startup / 41→15 total during personal stop preserved. No experimental whiff recovery changes.
- Slide scope decision: the existing mobile instrument stroke already executes in one physics tick, so a separate 1.5x speed multiplier is not meaningful. Earlier toss release/recovery lets the owner reach the second-press opportunity sooner; the stroke remains immediate for a live body or queued for a frozen body. No artificial delay or velocity/recoil multiplier was introduced. All item locators retained. The network edition/cache keys are bumped; all clients must update.
- Verification: 396/396 Node regressions (383 original, 13 new). Previous simulation fingerprint unchanged. Actual Chromium keyboard comparison verified normal and personal trombone and net casts, directional prop pickup/throw recovery, and fast door/room exit. Representative screenshots reviewed. Existing LED browser test (one normal volley 16 HP/4 hits; three prepared volleys 43 HP/13 hits), mirrored slide-contact browser checks, and item-marker browser checks pass; the marker test initially timed out on a flag-catch window while running concurrently, then passed on sequential rerun. No live Internet multiplayer, hardware controller, Mac or Windows BAT execution or full human-match balance testing. No deployment.

### v1.14.9 skirt clearance
See `SKIRT_CLEARANCE_QA.md` in the project root. Use Motion Intelligence `front-kick` / `front-kick-quarter` fixtures and inspect `secondary.skirt.coverage` and `volume.proximalLeaks` / `distalInFront` when editing spatial cloth; distinguish a legitimate foreground distal limb from proximal garment penetration. 479/479 regression tests passed. No gameplay changes; preserve optional volume setting.

## v1.15.0 — Spatial Garments
Latest checkpoint: `FightTab-1.15.0-Spatial-Garments.zip`. See `SPATIAL_GARMENTS_QA.md` for implementation, 481 passing regressions, browser verification and residual collision/stretch limitations. Spatial skirt now uses triangle-sampled full-leg constraints and midpoint sweep proxies, NOT exact continuous collision; fitted authored charcoal athletic shorts share the thigh and pelvis rig. Use `secondary.skirt.collision` and `coverage.visibleShorts` (relative to skirt), not the retired proximal mask leakage assertion. Preserve all approved combat recipes and the optional arm volume control. Check both forward-kick fixtures and 5H with actual native cels. Do not hide geometric residuals; improve the extreme-pose panel stretch and profile eight-player rendering next.


## 1.15.1 Stable Motion
See [STABLE_MOTION_QA.md](STABLE_MOTION_QA.md). Slide state no longer times out on flat ground while Down remains held; speed pose transitions blend. Cloth spike candidates are guarded against new deep contacts and the unsupported waist triangle is removed. Preserve approved slide keys and run the full test suite plus native comparisons. 485 tests passed; headless render performance cost and residual cloth intersections remain known limitations. Wire edition changed; use matching versions.
