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
