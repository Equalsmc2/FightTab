# Latest checkpoint — v1.14.7 Motion Intelligence 2.0
The previous two inspection tools are now integrated. Read `tools/animation/MOTION_INTELLIGENCE_2.md` and `MOTION_INTELLIGENCE_2_QA.md`. For every new animation candidate, call `review_motion_complete` or `node tools/animation/intelligence-cli.cjs complete MOVE_OR_RECIPE OUTPUT_DIR`; review both actual native render paths and both palettes, compare the original move and inspect flagged ticks/full playback before integration. Existing `inspect_motion`, `review_motion` and `volume_review` remain compatible. All 470 tests passed. 39 attacks audited, 0 errors / 19 existing warnings / 45 advisory hints (including palette duplicates). Keep the original renderer default. No gameplay, collision, recipe, art or network changes; wire edition stays 1.14.6. No publishing. Do not automatically modify a move to silence a geometric heuristic. Next: actual artistic choreography review, not infrastructure for its own sake.

# Current release — v1.14.6 Volumetric Rig (experimental)

Open docs/index.html or PLAY_FIGHTTAB.bat. Original renderer is still default; enable Experimental spatial limb volumes in Settings to test. Open `tools/animation/START_VOLUME_WORKSHOP.bat` for native A/B inspection and editable recipes. Read VOLUMETRIC_RIG_QA.md.

## v1.14.4 — Spatial Strikes
Pre-contact ground roundhouse turn; depth-driven punch chambers and aerial spins. Motion API now accepts independent spatial segment directions. See SPATIAL_STRIKES_QA.md.

# Current release: v1.14.2 — Expressive Acting

Stronger individually authored attack poses using the existing Motion API. See EXPRESSIVE_ACTING_QA.md.

## Current release — v1.14.1 Expressive Motion
See [EXPRESSIVE_MOTION_QA.md](EXPRESSIVE_MOTION_QA.md) for the new attack timing profiles, editable Motion Workshop controls, collision bake and verification.

# Latest update — 1.14.0 Attack Flow

Continuous attack animation, full turning kick, and per-frame collision rebake. See `ATTACK_FLOW_QA.md`.

# FightTab v1.13.8 — Combat Hitbox Reforging
See COMBAT_HITBOX_REFORGE_QA.md for the current collision changes and limitations. Start with PLAY_FIGHTTAB.bat; Tab → Show hitboxes in Practice.

## v1.13.3 — Head Articulation

Independent neck/head pitch, local motion and inertial response, with preserved athletic run and native artwork. See `HEAD_ARTICULATION_QA.md`.

# v1.13.1 — Directional Asset Cleanup

Four directional skirt plates, separated head and bow artwork, and repaired jacket cloth overlay. Original motion and gameplay retained. See `DIRECTIONAL_ASSET_CLEANUP_QA.md`.

## v1.9.21 — Personal Setup
- Selective personal-time acceleration on Canary's own live full or mini stop in her current room. Trombone toss authored clock 1.75x (14→8 startup ticks, 30→18 total); net deployment 2x (6→3 startup, 18→9 total). Integer action frames and crossed milestones retain a single release event and the pre-release smear. The host still advances physics, input buffers, invulnerability, stop/match clocks, prop arming, LED fuses and net lifetime once per real 60 Hz tick.
- Directional grab reaches a prop in 2 rather than 4 ticks, a teammate in 3 rather than 4; enemy combat grabs and objective grabs retain their old timing and priority. F pickup and teammate carry attachment are already immediate. Initial prop lift into the hands moves at 2x, with ordinary carried turns unchanged. Prop and teammate throw release remains immediate, with 1.75x / 1.5x authored recovery (grounded 13→8 / 13→9 ticks). The ordinary launch impulses, collision and no-melee-hitbox rules are preserved.
- Doors commit in 2 rather than 14 ticks. Initial and commit-stage barricade checks, door lock, end-of-traversal invulnerability and actual room-exit stop termination remain. An accelerated action that loses personal time resumes its ordinary clock after the existing reveal/freeze, rather than banking the bonus. Direct attack, watch, movement, counter, LED, damage, knockback, flag, scoring, HUD and networking behavior were otherwise left intact. Existing LED 14→5 startup / 41→15 total during personal stop preserved. No experimental whiff recovery changes.
- Slide scope decision: the existing mobile instrument stroke already executes in one physics tick, so a separate 1.5x speed multiplier is not meaningful. Earlier toss release/recovery lets the owner reach the second-press opportunity sooner; the stroke remains immediate for a live body or queued for a frozen body. No artificial delay or velocity/recoil multiplier was introduced. All item locators retained. The network edition/cache keys are bumped; all clients must update.
- Verification: 396/396 Node regressions (383 original, 13 new). Previous simulation fingerprint unchanged. Actual Chromium keyboard comparison verified normal and personal trombone and net casts, directional prop pickup/throw recovery, and fast door/room exit. Representative screenshots reviewed. Existing LED browser test (one normal volley 16 HP/4 hits; three prepared volleys 43 HP/13 hits), mirrored slide-contact browser checks, and item-marker browser checks pass; the marker test initially timed out on a flag-catch window while running concurrently, then passed on sequential rerun. No live Internet multiplayer, hardware controller, Mac or Windows BAT execution or full human-match balance testing. No deployment.

## v1.9.20 — Item Locators
- Reusable `FT.ItemMarkers` HUD module: `collect(world, me)` selects targets, `layout(targets, view, scale, W, H, opt)` projects world positions to viewport coordinates and separates overlapping badges, `draw(...)` draws the circular upright item icon and independent directional pointer. Add new target providers and icon painters for future abilities. No simulation changes.
- A deployed trombone is tracked only in its owner's local viewport using the fighter's persistent `tromb` ID, not the prop's last attacker. Existing guest snapshots supply that ID. Marker disappears when retrieved, destroyed, or the viewer is KO/respawning. This is HUD visibility, not additional network-level secrecy.
- Both CTF flags receive team-colored icons only in carried/thrown/dropped states; no locator while at the flag stand. Carried positions follow the carrier offsets. Returning or capturing a flag removes the locator immediately. Onscreen badges sit above their items; offscreen badges point toward their actual positions at the viewport's safe inset. Existing map and score rules unchanged. Locators follow existing frozen-view latching.
- Verification: 383/383 Node regressions (six new); actual Chromium keyboard toss/retrieve, real roof flag pickup/throw/catch/capture, both split-screen owner views, controlled offscreen left/right reposition. Actual screenshots inspected. Live Internet multiplayer, Windows uploader and macOS execution untested; no publishing.

## v1.9.19 — Slide Contact
- The trombone slide now sweeps the actual rotated and mirrored U-tip across its 36-unit extension. A small 6.5-unit rounded contact radius includes the visible tip and gameplay tolerance. Only confirmed tip contact generates recoil; unrelated body obstruction denies the stroke rather than adding thrust. The bell anchor stays fixed when freely extending/retracting; real contacts retreat along the slide axis, with a swept clearance check preventing the bell from passing through a second obstacle. A maximum 3-unit extra clearance correction is allowed only after confirmed contact.
- Instrument rotation and horizontal contact use a two-piece oriented approximation instead of the full inflated rectangle; crowded props ignore empty corners. Ordinary vertical/floor support and attack hitboxes still use conservative arcade bounds, not a full rigid-body solver. No changes to toss speed, original spin direction, bounce force range, LED damage, other abilities or animations. All online players need matching versions.
- Verification: 377/377 Node regressions, including four new tests for mirrored diagonal book contact/near-miss, stationary visual bell and unchanged incoming velocity in free air, and a blocked retreat. Original deterministic simulation fingerprint unchanged. Chromium controlled practice actual keyboard O throws/settled floor bounces in both directions; O slide against a book in each direction (true contact delta velocity approximately ±6.084 horizontal, -6.084 vertical; near-miss delta zero). Representative screenshot inspected. These are controlled scenarios, not an exhaustive human playtest. Live multiplayer, macOS hardware and Windows uploader execution untested. No deployment or videos.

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

# FightTab v1.9.1 — Anime Motion

Three-animation benchmark: exaggerated idle, sprint and neutral heavy. Actual live renderer integration; no combat or movement balance changes. See `tools/animation/anime-motion-review/README.md`.

# FightTab v1.9.0 — Canary Character

Original Diego-inspired acting pass integrated into the actual game, based on the Canary Recovery Preview. All 39 moves revised, along with movement, abilities, defense and interaction posing. No gameplay balance or physics changes. See `tools/animation/canary-review/ANIMATION_COVERAGE.md` for GIFs and verification. The original Work Mode tree remains unavailable; this is our independent implementation. The previous release notes follow below.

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

# FightTab 1.5.2 — Campus Refinement

The default movement now has lower top speed, more gradual acceleration and braking, and stronger dash momentum retention. The dedicated movement laboratory has been removed from the release; ordinary Practice remains available.

Extract the ZIP and run **PLAY_FIGHTTAB.bat**. Choose **Practice** to train with a dummy. For the aerial route, press **W + J** near the dummy, release W, then tap **J** four more times.

See [movement controls, final configuration, architecture and changelog](MOVEMENT_REFORGED.md) and [release validation](TEST_RESULTS.md).


A supernatural school-rivalry fighting game for the browser. Two fictional American high schools —
**Northfield Academy (Owls)** and **Suncrest High (Wildcats)** — share Maple Street in Maple Junction,
around 2019. Steal the other school's banner and bring it home. One fighter, **Canary**, with a
simple power (time stop) and a lot of ways to use it.

*Simple powers. Complex interactions. Extraordinary situations in ordinary places.*

Everything here — art, animation, sound, music — is authored directly in code (hand-placed pixel art
and Canvas drawing, WebAudio synthesis). No generated images. Version 1.0.9 adds selected user-supplied sound samples; the original synthesized audio remains available.

## Play

| What you want | How |
| --- | --- |
| Play right now, offline | Open `docs/index.html`, or double-click `PLAY_FIGHTTAB.bat` (uses Node.js if present) |
| Play with friends over the internet | The FightTab website (GitHub Pages) → **Play Online** → Create room → share the invite |
| Play on the same Wi-Fi | `PLAY_LAN.bat` on one computer; everyone opens the address it prints → **LAN Room** |
| Two players on one computer | **Local Versus** (split screen; keyboard + keyboard or gamepads) |
| Learn and lab | **Practice** (dummy behaviours, hitboxes, frame data, prop spawning, room teleport) |

### School Rivalry rules (defaults)
- 3v3 or 4v4 (6–8 seats). Spawn in your own gym. Flags begin at matched rear gym, back roof or upper library/arts wing locations selected by the match seed.
- Grab the enemy banner with F or I; bring it to your gym's **HOME** stand. You can capture even while your own banner is missing.
- First to **3** captures wins; after **8 minutes** the higher score wins; a tie is a draw.
- **100 HP**. At 0 you are KO'd, drop any banner, and respawn in your gym after **5 s** (1.5 s spawn protection that ends when you attack).
- **B** chucks a carried banner directionally (I or an attack also throws it). Teammates can grab it in flight or after landing. Grab a dropped friendly banner to return it; an untouched dropped banner returns to its original spawn after **24 s**. A thrown flag alone never scores.
- Friendly fire is off for attacks and for objects your team threw or knocked (including Canary's LEDs and trombone). Neutral objects (nobody touched them) hurt anyone.
- No roles, plans, routes or tutorials are assigned. The map (M) is factual: rooms, doors, your teammates, banners. It never shows enemies.

## Controls (remappable in Controls)

| Action | Keyboard P1 | Keyboard P2 | Gamepad |
| --- | --- | --- | --- |
| Move / aim | A D W S | Arrows | Left stick |
| Jump (tap = short hop) | Space | Num0 or / | A |
| Dash · air dash · (with guard) dodge/roll · combo break-away | Left Shift | Right Shift | LT |
| Light / Medium / Heavy | J / K / L | Num1-3 or , . ; | X / Y / B |
| Guard (tap just before a hit = parry) | U | Num4 or ' | LB |
| Grab · throw · pick up objects or a teammate | I | Num5 or [ | RB |
| Directional special | O | Num6 or ] | RT |
| Watch (hold to rev, release to bank, press to stop) | E | Num7 or \ | Right stick (hold click or tilt) |
| Pick up nearby object / banner, otherwise use door | F | Num8 or Enter | D-pad ↑ |
| Switch (freight lift) | G | Num9 or - | D-pad ↓ |
| Pass banner · Ping team | B · Q | Num+ · Num- | D-pad ← · → |
| Map · Pause/menu · Practice tools | M · Esc · Tab | | Back · Start |

Online, Esc opens the menu without pausing anyone.

### Canary's kit
- **Normals:** Light, Medium and Heavy, each neutral/forward/up/down, on the ground and in the air (24 moves). Chain L → M → H on hit; up-heavy launches and can be jump-cancelled; air normals can be air-dash-cancelled on hit; air down-heavy is a spiking heel drop.
- **Down special — Counter:** an instant stance (frames 0–29, including direct from guard). A strike during it is cancelled and time stops in the room for 120 frames (2 s), or the stored watch duration if above 2 s (consumes that charge). You get the moment; you choose what to do with it. Throws beat it. 1.5 s cooldown; 16-frame whiff recovery.
- **Side special — LED scatter:** an underhand upward arc of six broken LED bulbs. 2 damage each, at most 3 pieces per target per throw, only the first 2 add hitstun. Short-lived, no traps.
- **Neutral special — Trombone toss:** a short, weighty arc. Press neutral special again to extend or retract the slide in flight or on the ground, until manual retrieval. Extension against a floor or wall pushes the instrument away from that surface; free-air extension adds no propulsion. Frozen instruments queue the stroke until time resumes. Only its original owner can retrieve it with F or I. Walking over it and waiting do not collect it; other players can still knock it around.
- **Up special — Wire lasso:** casts a wire straight up (or 45° with a direction). It latches onto real fixtures (lamps, pipes, ropes, rails, ledges, ladders) and reels her in; misses recoil with a small hop. Once per airtime.
- **Watch rev (hold E with an empty watch):** Bank one second of time stop per second of revving, up to five seconds. Walk at 45% speed; you can jump while revving. Release E or get hit to lock in the charge (minimum 0.5 seconds; shorter attempts fizzle). You cannot add to the bank afterward. Press E alone to spend at least 0.5 seconds of banked time after a three-frame interruptible startup. The first fighter contact (including a block or parry, as before), manual E after the minimum cancel window, room exit, KO or timeout ends time stop. Frozen-object impulse stacking remains unchanged. No passive recharge; a new match or KO respawn starts empty. The existing room anti-chain cooldown prevents overlapping freezes.

### The campus
17 rooms in one continuous side-view world: Northfield gym, Main Hall, Library, stairwell, Classroom 114, Robotics Lab, roof and Owl Courtyard; Maple Street; and Suncrest's mirrored-but-different Sun Court, roof, Band Room, Cafeteria, stairwell, Arts Wing, Commons and gym. Each gym is reachable by the ground floor, the upper floor (through the bleacher balcony) and from the roof through a skylight you have to break. Stairs are real stairs (hold up to climb, down to descend); roofs are reached by ladders through a stairwell hatch or a fire escape. Doors open with F; **hit someone hard into a closed door and they burst through into the next room** (both directions; three slams break it off its hinges). Furniture can be pushed, thrown, broken and used as barricades. Windows, skylights and a worn library floor break under enough force. The freight lift has real switches.

## Windows launchers

| File | Does |
| --- | --- |
| `PLAY_FIGHTTAB.bat` | Starts a local server (Node.js ≥ 18) and opens the game, or opens `docs/index.html` directly |
| `PLAY_LAN.bat` | LAN server for same-Wi-Fi play (Node.js ≥ 20, offers to install Node LTS via winget) |
| `SETUP_ENTER_ONLINE.bat` | One-time Firebase setup for the existing **Enter** project (`enter-f1c88`); only needed if online rooms were never configured |
| `UPLOAD_FIGHTTAB.bat` | Publishes this folder to `Equalsmc2/FightTab` `main` and GitHub Pages `/docs`. **This replaces the live website**; it asks you to type PUBLISH first |

## Online play: how it works
- Hosting: the existing GitHub Pages site serves `docs/` (static files only).
- Rooms: the existing Firestore collection `fighttab_rooms_v2` in the **Enter** project, anonymous sign-in, the same document shapes and security rules as v0.6.0 — **no rules change is required**. Builds are kept apart by an edition string in the roster handshake, so v0.6 players and 1.0 players cannot end up in the same match.
- Play: WebRTC data channels between each guest and the host (inputs up, 20 Hz per-guest snapshots down). The host's browser runs the authoritative simulation (health, hits, doors, banners, time stop, scoring). If a direct connection fails, the guest falls back to the Firestore relay (about 4 updates/s — playable for testing, not for serious fights).
- Invites last ~10 minutes; starting the match locks the roster. If a guest disconnects, their fighter stands idle (never AI-controlled). If the host leaves, the room closes.

See `DEVELOPMENT_PROGRESS.md` for limitations and the deployment checklist.

## Develop and test

```
node --test                          # 28 simulation, relay and Firebase-setup tests
node tests/match-run.cjs 6 3         # seeded all-CPU 3v3 matches (captures, KOs, rooms)
node tools/serve.mjs                 # local server on :4173
node tools/serve.mjs --lan --port 4180
node tests/browser-lan.cjs 7         # 8 real Chromium clients over LAN (needs Playwright)
node tests/browser-lan.cjs 5 120,30,5   # with 120 ms latency, 30 ms jitter, 5 % loss
node tests/browser-perf.cjs          # frame time in Chromium, 4v4
node tests/browser-screens.cjs       # regenerates screenshots/
node --test tests/*.test.*           # full suite (95 tests in 1.2.0)
node tests/browser-tour.cjs screenshots/after          # all 17 areas at gameplay zoom
node tests/browser-interactions.cjs screenshots/reforged  # doors, stairs, roof, window, props, freeze, split, 4v4
node tests/perf-compare.cjs <baselineURL> <newURL> 3  # same-machine A/B frame cost
python3 tests/contact-sheet.py screenshots/after screenshots/after_contact.png 4
```

| File | What it holds |
| --- | --- |
| `docs/js/campus.js` | The whole campus: rooms, walls, doors, stairs, ladders, breakables, lift, props, decor, nav graph |
| `docs/js/moves.js` | Canary's data: movement constants, 24 normals (frames, boxes, damage, knockback), specials, time stop |
| `docs/js/sim.js` | Fixed-step world: physics, props/materials, doors/slams, time domains, banners, match rules |
| `docs/js/fighter.js` | Fighter state machine, cancels, guard/parry, grabs, hit resolution, specials, time stop |
| `docs/js/bot.js` | Independent CPU players (navigation, objectives, fighting) |
| `docs/js/char-reforged.js` · `canary-anim.js` · `pixcampus.js` · `render.js` · `hud.js` | Single pixel-art character and campus renderer, poses, HUD |
| `docs/js/pixkit.js` · `pixcampus.js` | 1.1.0 pixel-art toolkit and every campus painter/sprite |
| `docs/js/canary-art.js` · `char-reforged.js` · `canary-anim.js` · `carry.js` | 1.2.0 head pixels, rig and rasteriser, keyframes and timelines, carry profiles |
| `docs/js/audio.js` | Synthesized sound effects and music |
| `docs/js/net.js` · `relay.js` · `config.js` | Rooms (Firebase/WebRTC/relay/LAN), ported from v0.6.0 |
| `docs/js/main.js` · `ui.js` · `input.js` | Game shell, online protocol, menus, input |


### 1.0.6 — Compact Canary
Visual-only refinement of the YOMI-style renderer: shorter skeleton, larger head, wider torso, thicker limbs and shoes, fuller twin tails. Prior styles remain available. Combat, physics, LED art and networking are unchanged.


## 1.0.7 — Smear Frames

Compact Canary now has original pixel smear cels during attack contact and special releases. Visual only; mechanics and alternate styles unchanged. See screenshots/23_canary_smear_cels.png.

## 1.0.8 — Combat Choreography
Repeat J/K/L after a successful hit (neutral directions) for ground or aerial auto-combos. Every step requires a new press. Settings > Repeated-press auto-combos disables them. Normal directions and existing manual cancel routes remain available. Hold E with an empty watch to rev; release to lock the bank, then press E to spend it; never automatic. Ground light is four hits; others are three. The new moves feature fixed authored attack motion, not tracking. Preview GIFs in screenshots/. The default compact pixel renderer has distinct contact poses and smears; alternate styles reuse compatible base pose families.

## 1.0.9 — Animation & Impact

- Compact YOMI-inspired sprite style retained. Authored movement and defensive/reaction cels, frame-tied attack transitions, throw reactions, special-move anticipation and recovery, hair follow-through and landing poses.
- Directional contact silhouettes and restrained impact effects; screen shake is room-local. Reduced flashing remains selectable.
- Charge cue, full time-stop activation and resume sounds, room-local still-frame brackets, and directional markers indicating net stored force on struck frozen objects. Markers are presentation only; two opposing hits still cancel horizontal momentum.
- 54 compressed sound samples selected from the user-supplied archive and two MP3s. Different punch/kick, guard, movement, surface and special effects; volume and mute settings retained. Settings → Use supplied combat sounds switches to original synth sounds. Samples are loaded after interaction; missing or unavailable audio falls back to synthesis. The full time-stop activation clip is faded out when time resumes, and the short counter uses separate short cues. Music filter resets on room changes and match exit.
- Source filenames are documented in `docs/audio/sources.json`. These samples include commercial-game sound effects supplied by the creator; their redistribution licenses have not been verified. Obtain appropriate permission or replace/remove those assets before public deployment. The synth toggle changes playback only; it does not remove files from hosting.
- No changes to attack damage, hitboxes, frame data, combo routes, time-stop timing, LED trajectories, trombone mechanics, match rules, or Firebase settings. Cache/online edition advanced to 1.0.9; all clients must update.
- New visual references: `screenshots/26…31` and regenerated six `combo_*.gif` previews. Earlier screenshots are historical.

## 1.0.11 — Watch Rev
- Persistent banked time, physical watch pull pose, pitch-rising rev sound and seconds display.
- Counter defaults to two seconds and spends a longer stored duration only when strictly above two seconds. At or below two seconds the bank is preserved.
- Manual activation spends the full bank; early release does not refund time. Existing room cooldown and hit rules remain.
- Cache and multiplayer edition updated, including v1.0.10 eye fix.

## 1.0.13 — Side Profile & Compact Combat

YOMI combat sprites show exactly one visible eye, including focused and closed-eye poses. The run-cycle revision from 1.0.12 is preserved. Cache version and room build identifier updated. Alternative legacy sprite styles are unchanged.

The primary YOMI renderer now limits torso, upper/lower arm and leg length after pose blending; smear cels are narrower and less exaggerated. All 34 normal/follow-up attack rectangles have been retuned around the compact poses. The launcher and selected auto-combo follow-ups use fixed, authored steps or aerial motion to maintain combo routes. Body collision and hurtboxes, damage, attack timing, and the four specials are unchanged. Legacy optional render styles retain their old artwork and share the retuned combat boxes.

## v1.0.15 — Forward Gait
Replaced the YOMI locomotion cycle with a direction-correct planted-foot and lifted-swing gait. Movement speed, audio, combat and watch mechanics unchanged.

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
All 17 campus areas rebuilt as hand-authored pixel art at a fixed 360-line internal resolution
(1 art pixel = 1.5 world units, the same pixel as Canary's sprite), nearest-neighbour upscaled, with a
pixel-snapped camera, layered parallax town backdrop and outlined sprites for everything interactive.
Northfield (1920s brick, oak, navy) and Suncrest (stucco, glass, orange) now look like different schools
on identical geometry. Combat, map layout, multiplayer and audio are unchanged. Details, area list,
files changed and limitations: `CAMPUS_REFORGED.md`. Before/after shots: `screenshots/before`,
`screenshots/after`, `screenshots/before_contact.png`, `screenshots/after_contact.png`,
interaction captures in `screenshots/reforged`.

Sound note: the supplied commercial sound samples in `docs/audio` are kept in the private build ZIP only.
Their redistribution rights are not verified, so they are excluded from git, and the uploaders leave them
out of a public upload unless you type `INCLUDE-AUDIO` (the game then uses its synthesized sounds).

## 1.2.0 — Character Reforged
Canary is redrawn and re-animated as hand-authored pixel art. A compact 3D-angle skeleton with fixed bone
lengths is painted by an original integer rasteriser at the campus art scale, with hand-placed head sprites
(one eye in profile, back and front views for spins and turns). Every move and state has authored
keyframes; cels are held deliberately, smears last one tick, and contact shows exactly on each move's
active frames. Characters now physically carry objects: each liftable kind has its own grip, stance and
gait (ball cupped, toolbox by the handle, trash can hugged, desk lifted at the rim, ally piggyback), placed
deterministically by the simulation, with IK hands on the real object. Gameplay data, hitboxes, watch and
counter rules, sounds and map geometry are unchanged. The exterior fire escapes, ladders and doors that
were hidden behind the school walls are fixed.

Details: `CHARACTER_REFORGED.md`. Animation lab: serve the game and open `/lab.html`. Previews:
`screenshots/gifs`, `screenshots/character`, `screenshots/beforeafter_contact.png`.

## 1.2.1 — Canary Face
A face-only artwork pass: all seven original 19×16 head cels have cleaner bangs, a rounder profile,
more readable blue eyes, and revised expression pixels. Original head pivot, hair-tail animation,
body rig, carry system, combat timing and map are unchanged. Network edition intentionally remains
compatible with 1.2.0. New previews: `screenshots/character/face_comparison_1.2.1.png` and
`face_poses_1.2.1.png`; earlier screenshots and GIFs are historical. 97/97 automated tests pass.

## 1.2.2 — Anime Face
Preserves the approved 1.2.1 head proportions and hair silhouette, with hand-edited bangs, iris colors, lashes, catchlights and expression pixels. No animation, physics or carrying changes. New comparison and pose sheets in screenshots/character.

## v1.2.4 — Exact E2
Restored the selected E2 design from the original Soft Pastel lab: exact 15×14 grids, [8,13] neck pivot, palette, hair root/shape and front-view layering. 41 reference cels match the original preview byte-for-byte, including all 36 heavy-animation ticks. Added permanent cel-hash regression. Body skeleton, animation definitions, simulation, carrying, maps, networking and audio unchanged from 1.2.2. Supersedes the inaccurate 1.2.3 artwork. Windows and live online play not retested; no deployment.

## v1.2.5 — Free Specials, Physical Flags & 360° Guard
- Removed LED Scatter, counter, trombone slide and post-resume room timer gates. Normal startup/recovery, watch charge/bank, one active room stop, instrument state, and one lasso per airborne sequence remain. The HUD shows special commands and actual physical state, with only the watch using a charge meter.
- In rivalry, I (grab) picks up an enemy flag in reach, or returns a dropped friendly flag. No proximity auto-pickup. I, B or attack throws a held enemy flag; down+I drops it. The same objective object eases into a one-handed pole grip, uses physical gravity/collisions on release, drops on hit/KO and retains scoring/return rules. Flag holding still reduces run speed as before; ordinary prop damage is not assigned to flag throws. CPU pickup uses grab input. Network edition bumped because simulation and snapshot schema changed.
- U guards strikes and projectiles from either side without requiring a facing change. Full surrounding guard indicator. Low/high and throw rules, parry timing and combo escape are preserved.
- Eight distance-driven ladder cels with alternating hands and feet, fixed-length limb IK, correct reverse playback when descending, and a held pose when stationary. Lab includes up/down and flag previews. Existing ladder movement physics unchanged. E2 artwork and all 41 approved non-climbing reference cels exactly preserved.

## v1.2.6 — Living Hair
Canary's E2 twin tails now use reusable anchored hair physics in the default Reforged renderer. Each lock responds independently to inertia, gravity, braking, jumps, rotation and knockback while her body keeps its authored stepped poses. Hair is cosmetic, freezes with the fighter, and does not affect combat or the network protocol. The lab includes a Hair physics toggle. See `HAIR_PHYSICS.md` for future-character integration. Existing legacy styles keep their old artwork.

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

## 1.2.9 — Shared Time
Every player with a running personal stop can move and fight other active stop users. The old first-contact cancellation remains for attacks on frozen targets only. Timers expire independently, including mini-counters; earlier activations are never replaced by later ones. A pending watch cast interrupted only by a freeze completes without a second button press. A player who loses their personal timer freezes again while any other stop remains. The first stopped frame remains locked for frozen players; room resume effects and sound only play when the last stop ends. Updated controls help and multiplayer edition.

## 1.3.0 — Net, Counter & Audio
- Climbing net is available once between real landings. Hanging from any net does not refill the net cast, air jump or air dash; ordinary grounded use remains unrestricted. Enemy melee attacks damage a deployed net: two light/medium attacks or one heavy attack destroy it. Allies cannot damage their own nets. A damaged rope shows a split strand; destruction releases climbers and trapped fighters. Damage against a frozen net is stored until it thaws.
- Counter has 10 vulnerable startup frames, 12 active frames and 24 recovery frames on a miss at 60 Hz. The stance has a distinct anticipation cel and a readiness cue. Successful counters retain the 1-second mini-stop or consume a valid watch bank, with no timed cooldown. CPU counter timing and net tactics respect the same rules.
- Audio retains all 61 supplied effects in the private ZIP. Browser audio unlock/recovery is more reliable and Settings has a sound test. Missing files fall back to synthesized effects. The upload scripts now force-stage the supplied sounds only after explicit `INCLUDE-AUDIO` confirmation (normal Git staging could previously skip ignored files). Only publish those samples if you have redistribution rights; otherwise the synthesized effects remain available. Nothing was published by this update.
- Network edition changed; all online players need this version. See `TEST_RESULTS.md` for checks and limitations.

## 1.3.1 — Net Combos & LED Burst
Enemies launched into a hostile climbing net can become entangled even during hitstun or tumble. Movement substeps catch fast launches without passing through solid walls. Escape prevents re-entanglement until the fighter leaves the net; the net can then catch them on re-entry. Existing mash, duration, destruction and aerial-use limits remain. Side special scatters six independently randomized LED trajectories and colors using the authoritative seeded RNG, with short and tall arcs in every volley. Bulbs burst once on contact with an eligible enemy or solid surface/prop, with colored sparks and an audible pop; no extra splash damage. Existing damage cap, friendly-fire rule, and time-stop behavior remain. Update all multiplayer clients.

## 1.3.2 — Chain Reactions
Loose physical props now collide horizontally and vertically, transfer impulses according to mass and restitution, and pass attack attribution along a collision chain. Ordinary object impact damage is `clamp(round(0.45 * sqrt(mass) * speed), 1, 32)` before combo scaling; actual speed at contact determines damage, and momentum influences knockback. Fast falls and sufficiently energetic unowned collisions can create neutral hazards. LED scatter uses diminishing overlapping blast damage without a hard cap (v1.9.18). Held props, banners and tiny LED/debris collision targets are not part of the solid-prop solver. Frozen props store impulses and material damage until thaw. Collision shapes remain axis-aligned approximations, not a full rotational rigid-body solver. See TEST_RESULTS.md. Everyone must update for online play.

## v1.3.3 — Time Resume
After the final personal time stop in a room ends, the affected room enters a 24-tick (400 ms at 60 Hz) reveal. Both sides see the updated scene, held still while a fading cool tint, shutter brackets and TIME RESUMING label indicate the transition. Fighters, props (including stored impulses), banners, nets and room machinery wait; the existing resume audio plays at the reveal. The global clock and other rooms continue. Personal stop overlaps retain independent timers; there is no reveal while another personal stop is active. The host publishes the room reveal countdown with snapshots and guests snap to the authoritative final positions before capturing the still. Update all clients together.

## 1.5.0 — Motion Reforged
Animation overhaul for weighted momentum. Run start-up, speed-banded running with planted feet, coasting,
braking, emergency skids and pivot reversals. Distinct standing, short-hop, running and dash jumps, a
kick-off double jump, a committed fast fall and eight-way air dashes. Contact-aware wall slides, wall
kicks, ledge hangs, mantles and vaults, a feet-first floor slide and landing rolls. Rope and net climbing,
a new gym-net throw and entanglement struggle. A dedicated five-hit aerial pursuit with launched and
spiked reactions, and mass-specific object throws. Footsteps follow the drawn feet. Gameplay is
byte-for-byte unchanged (simulation fingerprint test), and the E2 face and approved cels are untouched.
A reusable animation core (`docs/js/anim-core.js`) is documented for future characters. Details:
`MOTION_REFORGED.md`. Previews: `screenshots/motion`.

## 1.5.2 — Campus Refinement
Structural staircases, gym bleachers, fire stairs and decks, per-room flooring and ground sections. Gameplay and collision are unchanged. Details: `CAMPUS_REFINEMENT.md`.


## v1.5.3 — Seamless Campus
Render-only changes: complete street houses and monuments, continuous outdoor approach pavement and soil, connected traffic signal, continuous outdoor camera, and corrected backdrop tiling. Geometry, gameplay, movement, characters, and networking unchanged. 197/197 existing Node tests passed.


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
Flag art now uses a 48-point 3D Verlet cloth mesh, projected and rasterized into the existing pixel art. Gravity, damped motion through air, ambient gusts, structural/shear/bend constraints and depth occlusion create folds and slack. The rigid pole, CTF collision, controls, throws, score and networking schema are unchanged. Visual-only mesh; no full self-collision or cloth-to-world collisions. See `screenshots/1.8.3-flag-cloth.gif` for actual rooftop gameplay (camera follows free flag in demo only).

## v1.8.5 — Motion API
AI-facing authoring is now embedded in `tools/animation/`. Read `tools/animation/MOTION_API.md` for local HTTP, MCP and CLI access. The twelve-key slide and run/kick/throw examples use actual game rasterization and hair simulation. No runtime gameplay files changed.

## v1.8.6 — Motion Workshop
- Extended the existing project-local Motion API/MCP and added a browser workshop for hand/foot IK, alternate-yaw inspection, held keys, expression controls, authored one-tick fan or adjustable tapered-ribbon smears, frame-specific active hitbox rectangles, reference timing analysis, and isolated real gameplay preview. Read `tools/animation/WORKSHOP.md`. Launch `tools/animation/START_MOTION_API.bat` then open `http://127.0.0.1:8787/workshop`.
- Added an editable kick study and seven demonstration GIFs (six feature views and a second gameplay collision view). No new example is installed in the normal game. The only changes under `docs/` are opt-in ribbon rendering and its script cache version; default move definitions, damage, physics, art assets and existing animation selection are unchanged. Existing normal attack renders and all four previous motion studies match v1.8.5 pixel-for-pixel in both uniforms.
- 292/292 Node tests passed (286 previous plus six workshop checks). Chromium UI: actual IK drag, key hold/expression, alternate yaw, smear edit/removal, rectangle drawing, GIF analysis. Separate actual in-game keyboard 5H test hit the dummy using the edited collision rectangle. Two captures show real practice combat, with and without debug boxes. Chromium local URL navigation is blocked in the environment; UI tested using exact HTML/JS with an API test bridge, practice separately through inlined actual game scripts and the same preview hook. Direct HTTP endpoints were independently tested. No assertion of full end-to-end iframe/Windows/Claude Code/live multiplayer execution. The reference analyzer is measurement and contact-sheet assistance, not automatic pose reconstruction. Free 3D pose sculpting and arbitrary locomotion gameplay overrides are not supported. No publication.

## v1.8.8 — VFX Workshop
Open the Motion API and visit /vfx for the shared VFX timeline. Surface Lab VIII is also bundled at /surface-lab; import an exported animation frame to study its 47 effects. See tools/animation/VFX_API.md. This is a development-only update, not an online edition change.

## Canary Recovery Preview (independent fallback from 1.8.8)
See `tools/animation/recovery-review/README.md` for the scope, tests and limitations. This is not the recovered Work Mode source or a complete character overhaul.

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

### v1.9.11 — Uniform Cloth
The skirt and white sailor back collar now have independent, bounded spring-driven secondary motion in gameplay. Waist and neck attachments stay fixed; the original coverage envelope is preserved. The fabric is cosmetic and does not affect attacks, speed, collisions or multiplayer. Open `docs/index.html` to try it.

## v1.9.12 — Impact Trails
- Actual live renderer: short tapered ribbons trace each move's authored smear limb sweep using the existing rig projection. All 39 attacks have traces; the renderer can reconstruct a missed one-tick smear from its authored pose. Selected LED, toss and net casting animations share the same trigger. No attack cels, hitboxes, damage, sound or movement parameters changed. Trails are distinct from confirmed-hit effects; they appear on whiffs, once per attack, and hold on hitstop/freeze. Reduced-effects mode retains thinner trails and fewer particles.
- Light, medium and heavy hit cores have distinct silhouettes, directional streaks and tumbling chips; heavy impacts add brief angular prongs. Metal/brass sparks, wood splinters, glass shards and other material chips have their own palette and motion. Confirmed impacts remain event-driven. All effects are local presentation and capped to the existing 260-effect budget.
- Trombone: remove the accidental instrument exception from the existing loose-prop upward rotation clearance rule. Grounded strikes can spin it without bypassing the swept footprint or changing the extension/recoil/retrieval rules. Network edition bumped because this is an authoritative collision change; all online players need the same release. Existing simulation fingerprint remains unchanged in its scripted baseline.
- No edits to the downhill slide, body poses, uniform/hair/flag cloth, character art or gameplay rules other than the stated trombone rotation correction. No publication. No video requested.

## v1.9.13 — Climb Motion
- Rebuilt the ladder, rope and net climbing poses and grip solver. Eight authored alternating reach/pull/step cels provide the design; the live pose is evaluated from continuous traversal distance with eased swing targets and restrained momentum-driven torso settling. Descending reverses the vertical cycle. Stopping on a net retains the last movement axis rather than snapping back to a vertical pose.
- Fixed-length three-dimensional IK bends knees toward the climbing surface and elbows downward/back instead of splaying limbs sideways. Ladder hand and opposite shoe support target the rung pitch; net/rope grip locations are approximate visual contacts, not new gameplay colliders. Retained original uniform cloth, hair, existing airborne dismount motion, and approved slide. No simulation or trombone changes.
- 349/349 Node regressions passed (346 previous + 3 climbing anatomy/contact checks). Actual Chromium keyboard practice tested indoor ladder, fire escape and rope ascent, pause, descent and dismount; net ascent, left/right traversal, pause and dismount. Inspected rendered pose sheets and gameplay screenshots. No comparison videos. Live multiplayer, physical controllers and macOS hardware not tested. No deployment.

## v1.9.14 — Aerial Scatter
Airborne directional special uses a new overhead-to-downward throw sequence, authored smear and recoil recovery. Six LEDs fan forward/down with the same damage, lifetime and target limits as before. A small backward/upward nudge on release adds feel, without refreshing air jumps or air dashes. Grounded directional special retains the original upward underhand scatter. Landing before release uses the grounded toss. The aerial pose flag is included in multiplayer snapshots; online players need matching builds.

## v1.9.15 — Motion Trails
Slower climbing poses and directional net reaches, corrected climbing arm/head draw order, live limb-anchored attack trails, and a wider aerial LED fan. Climbing movement speed, grounded LED throw, subtle aerial recoil, trombone mechanics and the downhill slide are unchanged. Matching clients are required for multiplayer.

## 1.12.2 — Upright Flow
See UPRIGHT_FLOW_QA.md for visual changes and checks.

## 1.12.4 — Pixel Restoration
Conservative art corrections on 1.12.2; new standalone Pixel Restoration Workshop in tools/art/canary-e. See PIXEL_RESTORATION_QA.md.

## 1.12.5 — Performance
Toggle the live FPS indicator under Settings. Reduced rendering allocation and frozen-view copies, repaired native neck gaps; see PERFORMANCE_QA.md. Gameplay and motion unchanged.

## 1.12.6 — Neck Seam
Correct visible neck/collar overlap and indexed head seam; retain all gameplay and performance settings. See NECK_SEAM_QA.md.

## 1.12.7 — Low Neck Anchor
The native E head is seated four native texels closer to the shoulders along the projected spine, with its hair sockets. A small neck bridge is retained only when needed for offset poses. No gameplay or locomotion changes.

## 1.12.8 — Pose Specific Anchor
Restore v1.12.6 head height for ready, breathe and standing guard; keep v1.12.7 acting-ready head seating. See POSE_SPECIFIC_ANCHOR_QA.md.

## 1.12.9 — Track Run

See TRACK_RUN_QA.md for upright athletic free gait and validation.

### Motion Intelligence (1.14.5)
Run `tools/animation/START_INTELLIGENCE_WORKSHOP.bat` or use the existing Motion Workshop link. Both ChatGPT and Claude can use the eight new tools through CLI or MCP. See `tools/animation/MOTION_INTELLIGENCE.md` and `MOTION_INTELLIGENCE_QA.md`. The double-punch recovery bug is fixed on six moves.

### Spatial Secondary Motion (1.14.8)
Settings → Spatial skirt and hair motion (visual only) is on by default; disable to compare the previous cloth system. Experimental spatial limb volumes are independent. The Motion Intelligence workshop now offers a Spatial skirt & hair comparison, with both sides using the same volumetric limb mode. See SPATIAL_SECONDARY_QA.md for details.

### v1.14.9 skirt clearance
See `SKIRT_CLEARANCE_QA.md` in the project root. Use Motion Intelligence `front-kick` / `front-kick-quarter` fixtures and inspect `secondary.skirt.coverage` and `volume.proximalLeaks` / `distalInFront` when editing spatial cloth; distinguish a legitimate foreground distal limb from proximal garment penetration. 479/479 regression tests passed. No gameplay changes; preserve optional volume setting.

## v1.15.0 — Spatial Garments
Latest checkpoint: `FightTab-1.15.0-Spatial-Garments.zip`. See `SPATIAL_GARMENTS_QA.md` for implementation, 481 passing regressions, browser verification and residual collision/stretch limitations. Spatial skirt now uses triangle-sampled full-leg constraints and midpoint sweep proxies, NOT exact continuous collision; fitted authored charcoal athletic shorts share the thigh and pelvis rig. Use `secondary.skirt.collision` and `coverage.visibleShorts` (relative to skirt), not the retired proximal mask leakage assertion. Preserve all approved combat recipes and the optional arm volume control. Check both forward-kick fixtures and 5H with actual native cels. Do not hide geometric residuals; improve the extreme-pose panel stretch and profile eight-player rendering next.


## 1.15.1 Stable Motion
See [STABLE_MOTION_QA.md](STABLE_MOTION_QA.md). Slide state no longer times out on flat ground while Down remains held; speed pose transitions blend. Cloth spike candidates are guarded against new deep contacts and the unsupported waist triangle is removed. Preserve approved slide keys and run the full test suite plus native comparisons. 485 tests passed; headless render performance cost and residual cloth intersections remain known limitations. Wire edition changed; use matching versions.


## v1.15.2 — Spatial Stability
See `SPATIAL_STABILITY_QA.md`. Exact-output collision broad-phase optimization; existing authored art, poses, simulation, and slide behavior retained. New stress fixtures and v1.15.1 pixel/diagnostic parity gate. 487 tests passed; further fold-compression experiment rejected rather than risk clipping. Do not silently replace baseline hashes or claim cloth is intersection-free. Wire edition unchanged.

## v1.15.3 — Rendering Optimization
Exact cloth cache, invariant geometry/topology and conservative broad phase; no changes to art, poses, collision accuracy, simulation or wire edition. 488 regression tests and full native pixel/collision parity passed. Eight-fighter FPS improved but remains below 60 in local smoke samples. See `RENDERING_OPTIMIZATION_QA.md`. Preserve per-fighter inertia and swept inputs in all future optimizations.
