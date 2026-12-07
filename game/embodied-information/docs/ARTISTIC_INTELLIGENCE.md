# FightTab — Master Art, Animation & Aesthetic Development Guide

> Provenance: written by the user's ChatGPT project assistant from recovered FightTab conversations and saved here verbatim (sections 1–66 and the five priorities). The "Repository status" and "Lessons log" sections are maintained by Claude. The latest repository and the user's latest explicit instructions are authoritative for gameplay rules and technical details.

## Repository status (verified against the 1.22.0 package, 2026-12-05)

Present and current: `tools/art/` (AGENT_QUICKSTART.md, AESTHETIC_QUICKSTART.md, README.md, `agent.cjs`, `aesthetic-gate.cjs`, `art-direction.cjs`, `studio.cjs`, jobs, libraries), `tools/perf/` (PERFORMANCE_INTELLIGENCE.md, `perf-cli.cjs`), `docs/js/supernatural.js`, `docs/supernatural-lab.html`, `docs/js/char-reforged.js` (the 2.5D rig and native-density rasteriser), `docs/js/canary-anim.js` (pose/gait authoring), `tests/*`.

Not present in the current package (sections 36–43 refer to them): `tools/animation/*` (Animation Studio `OPEN_STUDIO.bat`, Motion API/Workshop, Motion Intelligence CLI, Deformation/Hitbox/Volume workshops, `spatial-stability-audit.cjs`), `.mcp.json`, `OPEN_ART_STUDIO.bat`, `OPEN_ART_AGENT.bat`. Older git history under `game/tools/animation/` still contains them. On 2026-12-05 the user said the old animation studio is no longer used ("we are no longer using that"): verify animation on the live rig in the actual game render instead (see Lessons log), and do not revive the old studio unless asked.

The art unit is 1.5 world px; the native rig renders at density 2 (0.75 world px per rendered pixel), which is the "0.75 world units per pixel" grid below.

---

## 1. Your responsibility as a developer
You are not merely a programmer implementing gameplay features. You are also responsible for the artistic direction, animation choreography, visual composition, physical believability, sound integration and presentation of FightTab.

A technically functional implementation is not necessarily a successful implementation.

An animation can pass every automated test and still look terrible. An environment can have hundreds of individual sprites and still look cheap. A visual effect can be mathematically impressive and still lack artistic direction.

You must develop the ability to recognize these differences.

Previous ChatGPT development sessions have established numerous artistic principles, technical systems and development tools. Use them. They exist specifically to prevent AI developers from producing visually mediocre work.

# PART I — ARTISTIC IDENTITY

## 2. What FightTab should feel like
FightTab is a supernatural anime-inspired fighting game set in an American high school.

It should evoke:

* Warm afternoons after sports practice.
* Staying at school with friends longer than necessary.
* Exploring familiar places.
* Messing around in hallways and classrooms.
* Late-night multiplayer gaming.
* Ordinary school life interrupted by extraordinary supernatural events.

The school should feel like a real place that happens to contain a fighting game, rather than a collection of fighting-game platforms decorated to resemble a school.

The world must have personality even when nobody is fighting.

## 3. Primary artistic references
**River City Girls** — Study its expressive character silhouettes, exaggerated clothing, personality, urban and school environments, color relationships and physical animation.

**Touhou Luna Nights** — Study its pixel craftsmanship, sprite readability, environmental depth, supernatural presentation and relationship between ordinary movement and extraordinary abilities.

**Melty Blood** — Study its locomotion, aerial expression, combat responsiveness and the relationship between movement and attack animations.

**JoJo's Bizarre Adventure** — Study its theatrical anatomy, confident poses, distinctive personalities, creative supernatural mechanics, asymmetry and dramatic contrasts between stillness and explosive motion.

**Dishonored** — Study how environments feel like coherent places and how independent physical systems interact to create opportunities.

These references should inform original artistic decisions. Do not copy their assets or reduce their styles to superficial visual similarities.

## 4. Absolute artistic requirements

* Do not use AI-generated images for final artwork.
* Create original, editable assets.
* Preserve our established pixel-art resolution.
* Maintain the native art grid of approximately 0.75 world units per pixel unless explicitly instructed otherwise.
* Do not mistake increased resolution for increased artistic quality.
* Do not create vector artwork and simply pixelate it.
* Do not use random noise as a substitute for texture.
* Do not use generic gradients as a substitute for deliberate shading.
* Do not rely on glowing outlines, particle spam or excessive bloom.
* Do not redesign established characters unnecessarily.
* Do not change gameplay statistics to accommodate artwork.
* Do not sacrifice performance for effects that contribute little.

The goal is professional, intentionally authored pixel artwork.

## 5. Two distinct rendering languages
FightTab has two complementary visual languages.

The physical world:

* Characters
* Clothing
* Buildings
* Furniture
* Physical objects
* Environmental artwork

These remain pixel art.

The supernatural world:

* Spatial distortion
* Time manipulation
* Supernatural attack trails
* Hit effects
* Speed distortions
* Temporal echoes
* Afterimages
* Perceptual changes

These can use continuous-resolution rendering, shaders, refraction, framebuffer manipulation and other techniques beyond traditional pixel art.

The contrast is intentional. Supernatural abilities should sometimes feel like they are affecting the actual rendering engine rather than merely spawning a sprite.

# PART II — PIXEL ART & CHARACTER CONSTRUCTION

## 6. Silhouette comes before detail
A character should be recognizable from their silhouette alone.

Before drawing individual details, establish:

* Head shape
* Hair volume
* Shoulder width
* Torso shape
* Hip silhouette
* Clothing volume
* Footwear
* Character-specific accessories
* Characteristic posture

Previous improvements to Canary came from substantially increasing and refining the volume of her socks, skirt, jacket, shoes and twin tails.

These changes contributed more to her visual identity than simply adding more pixels or surface details.

Design characters as recognizable shapes, not assemblies of rectangles.

## 7. Clothing is three-dimensional
Clothing should have thickness, weight, folds and physical relationships with the body.

A jacket is not a colored torso rectangle. It wraps around the shoulders and body, extends over the arms and changes shape with movement.

A skirt is not a triangle attached to the pelvis. It occupies volume around the hips, has depth, responds to movement and must account for the legs moving beneath it.

A tie should not disappear inside the torso whenever the character rotates. It should have its own shape, thickness, attachment point and secondary movement.

Previously identified problems include:

* Jackets failing to cover the shoulders.
* Sleeves not matching the jacket.
* Ties clipping inside the torso.
* Shoes becoming too small or pointed.
* Skirts developing unnatural triangular protrusions.
* Legs visibly intersecting clothing.
* Hair appearing flat or detached.
* Heads becoming disconnected from the neck.

These are construction problems, not problems that should be hidden with additional effects.

## 8. The 2.5D character architecture
Our characters are designed around a spatial rig rendered through pixel artwork.

This approach allows us to combine:

* Three-dimensional body articulation.
* Two-dimensional, deliberately authored pixel assets.
* Directional head and body artwork.
* Depth-aware limb ordering.
* Perspective foreshortening.
* Independent cloth and hair motion.
* Procedural animation and artist-authored poses.

Do not revert to purely flat puppetry.

Do not assume an arm always moves in the screen plane. It should be able to move toward the camera, away from the camera, behind the torso and around the body.

The renderer must account for the corresponding changes in projected length, visibility and occlusion.

## 9. Directional sprite construction
Our directional character assets use multiple views with consistent anatomical attachment points.

Janny's head and Harrison's helmet were developed using eight-direction indexed-pixel artwork with consistent pivots.

A useful technique is to construct the underlying feature geometrically before projecting and polishing it.

For example, a curved helmet visor should be understood as a surface wrapping around the helmet. Its shape in each view is a projection of that surface, not an independently invented drawing.

Use this technique for:

* Helmets
* Visors
* Glasses
* Shoes
* Jackets
* Hair volumes
* Accessories
* Clothing folds

After projection, manually polish the pixel clusters and silhouette. Mathematical accuracy alone does not guarantee good pixel art.

## 10. Pixel craftsmanship
Think in clusters rather than individual random pixels.

Use controlled shading ramps, selective outlines, intentional highlights and readable material boundaries.

Avoid thick, mechanically uniform outlines around every interior feature. Preserve the strong character outline where appropriate, but distinguish external silhouette boundaries from internal material transitions.

Different materials should respond differently to light.

Fabric should not have the same highlight structure as metal. Glass should not be shaded like concrete. Hair should appear as coherent masses with designed locks rather than random individual strands.

Use hue shifts where they improve color relationships. Shadows do not always need to be darker versions of exactly the same hue.

# PART III — ANIMATION PHILOSOPHY

## 11. The slide animation is our quality benchmark
The user identified the slide animation as one of FightTab's strongest animations.

When developing locomotion or combat choreography, compare the result with the slide.

It succeeds because the character appears to perform a coherent physical action rather than move between independently manipulated body-part positions.

Every new major animation should aim to meet or exceed that level of fluidity and intentionality.

## 12. Animate actions, not limbs
Do not begin an animation by deciding arbitrary arm and leg rotations.

Begin by understanding the action.

Ask:

1. What is the character trying to accomplish?
2. Where is their center of mass?
3. Which body part initiates the movement?
4. What provides the force?
5. What supports the body?
6. How does momentum travel through the body?
7. Where does the action reach its strongest pose?
8. How does the body recover?

The movement of individual limbs follows from the answers.

This is the fundamental difference between choreography and procedural puppetry.

## 13. The body is a connected mechanical system
For most locomotion, the pelvis should be a major driver of movement.

The spine responds to the pelvis. The shoulders respond to the spine. The arms counterbalance the body. The head maintains or changes orientation according to the action.

For attacks, the body establishes a kinetic chain.

A powerful punch should generally involve weight transfer, hip or torso rotation, shoulder movement, elbow extension and fist acceleration.

It should not look as though the character's arm is independently rotating around a fixed shoulder while the rest of the body remains uninvolved.

Even deliberately supernatural movements should have a comprehensible physical foundation unless the violation of anatomy is intentional.

## 14. Animation timing
Do not distribute every keyframe evenly.

A strong animation contains contrasting phases:

* Anticipation
* Compression
* Acceleration
* Contact
* Overshoot
* Follow-through
* Recovery
* Settlement

These phases do not need equal durations.

An attack may have a relatively deliberate anticipation, an extremely fast strike, a held contact silhouette and a natural recovery.

Running may alternate between compressed support poses, explosive propulsion and suspended flight.

The distribution of time is as important as the poses themselves.

Smooth animation does not mean constant motion at a constant speed.

## 15. Different joints require different timing
Real bodies do not move every joint simultaneously.

Use independently controlled timing, appropriate movement arcs, delayed secondary motion and follow-through.

Our expressive animation controls have included:

* `poseWeight`
* `timeWarp`
* `jointDelay`
* `overshoot`
* `contactLock`

Use the existing architecture rather than recreating these capabilities.

Do not independently delay grounded foot movement in a way that breaks foot planting.

A jacket, tie, head and hair may continue moving after the pelvis has settled. This creates believable secondary movement.

## 16. Pose design
Strong individual poses matter.

A good pose should communicate the action when viewed as a still image.

Inspect:

* Line of action
* Weight distribution
* Negative space
* Asymmetry
* Limb separation
* Silhouette readability
* Direction of force
* Head orientation
* Character personality

Avoid perfectly symmetrical, mechanically neutral poses unless they are deliberately meaningful.

Use exaggeration strategically. FightTab is not trying to reproduce motion capture exactly.

## 17. Ground contact and inverse kinematics
Foot skating is one of the most obvious signs of poor procedural animation.

When a foot is supporting the body, its world-space contact position should remain appropriately stable.

Use the existing IK and contact-solving tools.

Avoid moving both feet backward at an arbitrary animation speed while the character translates forward at a different gameplay speed.

Coordinate:

* Travel distance
* Locomotion phase
* Support foot
* Pelvis displacement
* Leg reach
* Ground height
* Foot release
* Landing

At extraordinary supernatural speeds, it may be physically impossible to preserve ordinary running cadence. Change the choreography rather than artificially speeding up a conventional running cycle.

## 18. Animation must remain frame-rate independent
A previous regression caused character animations to become desynchronized at lower frame rates.

The correct architecture is to derive animation state from simulation time, travel distance and relevant gameplay state rather than rendered frame count.

Rendering at 30 FPS must not change:

* Movement speed
* Input responsiveness
* Attack timing
* Hitbox timing
* Foot placement logic
* Physics
* Network simulation

FightTab has previously supported an optional 30 FPS presentation mode while maintaining 60 Hz simulation.

Preserve that separation.

## 19. Transitions matter as much as individual animations
A beautiful running animation does not help if entering or exiting it looks broken.

Inspect:

* Idle to walking
* Walking to running
* Running to sprinting
* Sprinting to sliding
* Sliding to standing
* Grounded to airborne
* Landing to locomotion
* Attack to recovery
* Attack cancellation
* Knockback to recovery
* Turning
* Climbing
* Blocking

Transitions must inherit the character's existing momentum, body orientation and secondary movement whenever appropriate.

Avoid abruptly resetting the entire character to a default pose.

## 20. Smears and deformation
Smears are graphical exaggerations of rapid motion.

They are not arbitrary streaks drawn near a hitbox.

A smear should:

* Originate from the moving body part.
* Follow its actual trajectory.
* Have an understandable directional relationship to the action.
* Exist during an appropriate portion of the motion.
* Preserve the impression of a connected body.

Previous implementations created detached, dagger-like streaks to extend attacks toward their hitboxes. These were visually unsuccessful and removed.

Use the Smear Editor and Deformation Workshop.

Squash and stretch should support movement, contact and physical expression. They should not cause limbs to change length randomly or disconnect from joints.

Never conceal bad choreography behind a smear.

# PART IV — CHARACTER-SPECIFIC CHOREOGRAPHY

## 21. Canary
Canary is a delinquent, not a formally trained martial artist.

Her combat identity is dirty, unfair, opportunistic and theatrical.

She should appear capable of creating openings through unconventional behavior rather than winning through perfectly disciplined technique.

JoJo-inspired confidence and personality are more important than conventional fighting-game karate poses.

Her animation language can include:

* Dismissive idle poses.
* Sudden explosive attacks.
* Unfair low attacks.
* Stomps against prone opponents.
* Relaxed or contemptuous recovery poses.
* Unconventional leverage.
* Confident supernatural gestures.
* Deliberately exaggerated body language.

Her physical movements must nevertheless remain anatomically understandable.

**Punches.** A previous implementation made punches travel upward from underneath or appear to occur twice. The desired choreography is:

1. Pull the elbow backward.
2. Establish the appropriate shoulder and torso preparation.
3. Drive the shoulder and fist forward.
4. Reach the intended contact pose.
5. Recover without repeating the strike unintentionally.

One punch should read as one punch.

**Roundhouse kick.** The previous kick looked like the leg simply swung upward from underneath the body. The desired movement begins with rotation. The leg chambers behind the body as the hips and torso rotate. It then travels around the body and extends from the side. Use the spatial rig to communicate the complete rotation and chambering of the leg.

**Trombone throw.** The trombone is a heavy physical object. Canary should retrieve it from behind her back, establish a two-handed grip, prepare her weight, rotate through her torso and throw it over her shoulder using momentum. The object should visibly influence her posture and recovery. Do not animate it like a lightweight knife or ordinary projectile.

**Climbing.** Earlier climbing animations looked spider-like. The character's hands and feet should follow the orientation and structure of the climbing net. Use identifiable contact points and deliberate transfers of weight. Slower, more convincing climbing is preferable to frantic, disconnected limb movement.

**Time-stop choreography.** Canary's time manipulation should feel confident and theatrical. The activation and resumption of time can include distinct dramatic poses, including front-facing, three-quarter and over-the-shoulder compositions. Entry and exit poses should differ according to the established gameplay implementation. Preserve the current interruptible startup, charge behavior and cancellation rules rather than restoring outdated versions. When entering time stop, allow the opponent to perceive the pose. It should feel like an authored dramatic tableau, not an animation that happens too quickly to appreciate. When time resumes because Canary was hit, do not incorrectly introduce a celebratory recovery pose.

## 22. Harrison
Harrison, previously named Woodrow, is a supernatural momentum and acceleration character.

His movement should not simply be another character's running animation played faster.

His signature locomotion needs:

* Distinct compression poses.
* Explosive propulsion.
* Longer suspension.
* Pelvis-driven movement.
* Powerful shoulder and arm counterbalance.
* Athletic running posture.
* Planted foot contacts.
* Secondary helmet, jacket and tie movement.
* Speed-dependent choreography.

**Ordinary running.** Use the posture of an athletic track runner. The body should not appear hunched over with weak, dangling arms. Create purposeful arm pumping, powerful leg drive and an appropriately inclined torso.

**Extraordinary running speed.** Beyond the normal speed limits, Harrison should transition toward enormous, economical strides. At sufficiently extreme speeds, ordinary running becomes inappropriate. He should appear to leap through space with infrequent but powerful ground contacts, substantial suspension and a relatively stable upper body. Do not create a comically fast running cycle.

**Successful acceleration timing.** When the player executes a correct timing input, the body should physically express the increase in momentum. The character compresses, prepares and explodes through the next stride. The torso lunges appropriately. Clothing snaps in response. Spatial distortion occurs in synchronization with the motion. The effect should still communicate acceleration when supernatural rendering is disabled.

**Momentum absorption.** For held Q, the choreography should respond to the direction and magnitude of incoming momentum. Horizontal momentum should produce bracing through the hips and legs. Vertical momentum should produce appropriate compression. Knockback absorption should affect the shoulders, spine and stance according to the received force. Use procedural additive choreography rather than an identical canned animation for every situation. The environment's distortion should appear to contract toward Harrison.

**Momentum release.** For held E, coordinate bodily preparation, spatial deformation, acceleration and sound. Space should appear to stretch and release in response to momentum. Avoid treating these elements as independent effects with unrelated timing.

**Predictive projection and residual momentum.** Distinguish the blue predictive projection from red damaging residual echoes. The predictive projection is a timing indicator, not literal precognition. Residual attacks should derive from genuine historical poses and relevant gameplay states rather than independently invented ghost attacks. Use the current implementation's shared damage accounting and timing rules.

## 23. Janny
Janny's identity centers on glasses, straight brown hair, distinctive bangs and sticky-note duplication.

Her hair needs coherent volume and believable secondary movement.

Her glasses must wrap around the face correctly across different directional views.

Her supernatural effects should communicate duplication, relationships between paired objects and their eventual reunion.

Colors should provide useful information rather than exist solely for decoration.

Preserve the actual character and ability rules while developing her individual artistic personality.

# PART V — SUPERNATURAL VFX

## 24. Do not make effects that look like CSS
The user repeatedly criticized effects that resembled generic CSS graphics.

Typical problems include:

* Flat transparent circles.
* Uniform glowing rings.
* Repeated arrows.
* Simple linear gradients.
* Arbitrary screen overlays.
* Decorative speed lines unrelated to movement.
* Excessive generic particles.

The desired standard is closer to sophisticated game-engine rendering.

This does not mean using expensive rendering techniques indiscriminately. It means designing effects around believable spatial behavior and deliberate artistic composition.

## 25. Effects should affect the world
When space is being manipulated, the environment itself should appear to distort.

Where appropriate, use the framebuffer or scene texture as an input.

Possible visual behaviors include:

* Local refraction.
* Directional displacement.
* Elastic stretching.
* Compression.
* Spatial separation.
* Temporal feedback.
* Curved distortion boundaries.
* Controlled chromatic aberration.

The effect should have a physical or supernatural cause.

Do not simply draw a transparent sprite that suggests distortion while leaving the underlying scene entirely unaffected.

## 26. Spatial history
Attack trails should not be rigidly attached to the character's present pose.

Use historical world-space limb positions.

When the character moves, previously emitted portions of the trail should retain their appropriate positions in the world and decay naturally.

Likewise, afterimages should represent historical character poses rather than repeatedly drawing the current pose at arbitrary offsets.

This produces believable motion history.

## 27. Harrison's spatial effects
The user described space itself struggling to keep up with Harrison.

Translate that idea into environmental behavior:

* Space stretches behind him.
* The character appears to advance ahead of ordinary spatial continuity.
* Successful acceleration can fracture space ahead of his movement.
* The distortion follows his movement direction and velocity.
* Red and blue spatial shifts remain visually distinct.
* The camera composition can respond subtly to his movement direction.

Do not mistake a drawing of glass shards for spatial fracture.

The established bullet-like pressure bubble and localized refraction are important references.

Spatial glass should appear during meaningful acceleration events rather than continuously obscuring the scene.

## 28. Canary's temporal effects
The time-stop effect went through several iterations.

Overly elaborate golden-ratio constructions, distortion layers and liquid-glass effects caused performance and readability problems.

The preferred direction became a much simpler, dynamically expanding inverted-color bubble using the established supernatural rendering language.

Important principles:

* Preserve a readable battlefield.
* Avoid crunchy or excessively pixelated distortion.
* Avoid excessive construction geometry.
* Avoid unnecessary particle clouds.
* Use gold where appropriate for the watch and charging effects.
* Preserve the dramatic still-frame presentation.
* Keep the effect affordable on integrated graphics.

Do not reintroduce discarded effects just because they look impressive in an isolated demonstration.

## 29. Color should communicate meaning
Use color intentionally.

Gold is strongly associated with Canary's temporal watch effects.

For Harrison, blue predictive images and red damaging residual images must remain distinguishable.

For Janny, colors distinguish paired duplicated objects.

Avoid making every supernatural ability use identical glows, particles and palettes.

## 30. Sound is part of animation
Sound should not be implemented as a final independent embellishment.

Synchronize sound with:

* Anticipation.
* Physical contact.
* Acceleration.
* Successful timing.
* Release of stored momentum.
* Environmental deformation.
* Recovery.

For Harrison, acceleration feedback should evolve with increasing speed, including pitch where appropriate.

Review supplied sound assets before choosing how to integrate them.

The body, spatial effect, input and sound should feel like a single event.

# PART VI — ENVIRONMENT ART

## 31. Construct spaces, not backgrounds
FightTab's school is not supposed to be a flat stage with generic decorative rectangles.

Rooms should have an understandable spatial structure.

Establish:

* Floor planes
* Wall depth
* Recesses
* Doorways
* Furniture volume
* Foreground boundaries
* Background planes
* Lighting
* Architectural relationships
* Traversable surfaces

Use our Spatial Construction tools.

A doorway should feel like an opening into a place. Furniture should occupy coherent physical space. Walls should have a relationship with the foreground and background.

## 32. Environmental composition
An environment can contain individually attractive objects and still have poor composition.

Consider:

* Visual hierarchy
* Areas of rest
* Focal points
* Contrast
* Foreground framing
* Negative space
* Color relationships
* Traversal readability
* Repetition
* Material variation

Do not fill every empty area with objects.

The player must be able to distinguish meaningful physical objects and traversal opportunities from decorative background details.

## 33. Color and materials
Different environments should have distinct but related palettes.

A bedroom, bathroom, classroom, rooftop and outdoor school area should not appear to use exactly the same ground tiles and material treatments.

Use environmental lighting and material properties to establish personality.

Avoid mechanically repeating the same shading pattern across every object.

The Chromatic Reforging bedroom was intended as a quality benchmark for future environmental development.

Inspect the actual delivered bedroom artwork and its review process rather than treating it as another generic room.

## 34. Architecture should support gameplay
Art and physical systems must cooperate.

Environmental artwork should communicate what players can:

* Stand on.
* Slide underneath.
* Climb.
* Break.
* Pick up.
* Throw.
* Enter.
* Interact with.

Previously, benches appeared too large for their intended purpose. Outdoor staircases looked like enormous collections of visible squares. Environmental segmentation damaged the impression of a continuous outdoor space.

These are examples of art and level design failing to communicate coherent physical scale.

Do not fix them by merely adding texture.

Reconsider the underlying construction and silhouette.

# PART VII — EXISTING DEVELOPMENT TOOLS

## 35. Discover the tools before implementing anything
FightTab contains extensive tooling developed specifically to help AI agents produce better artwork and animations.

Before beginning major visual work, inspect:

* `CLAUDE.md`
* `AGENTS.md`
* `CONTINUATION.md`
* `tools/animation/`
* `tools/art/`
* Relevant workshop documentation
* Previous visual QA reports

Do not assume a capability is absent because you have not encountered it.

The following inventory describes tools documented in previous FightTab versions. Verify their current locations and interfaces in the active repository (see "Repository status" above).

## 36. Animation Studio
Originally introduced around v1.8.4.

Known launch location: `tools/animation/OPEN_STUDIO.bat`

Capabilities include:

* AI-readable pose and timeline JSON.
* Actual character rig and pixel renderer.
* Keyframe editing.
* Pose interpolation.
* Onion skinning.
* Animation timing.
* Hitbox inspection.
* Import and export.
* GIF rendering.
* Contact-sheet rendering.

Use it to inspect and author animation with the real FightTab character model.

Do not substitute a simplified stick figure for final visual validation.

## 37. Motion API and Motion Workshop
Known launch location: `tools/animation/START_MOTION_API.bat`

The Motion API was designed to let AI agents author animation deliberately rather than manipulate unstructured arrays of rotations.

Documented capabilities include:

* Keyframe authoring.
* Pose sculpting.
* Pose holds.
* IK hand and foot targets.
* Weight shifts.
* Foot locking.
* Smear authoring.
* Hair physics.
* Contact timing.
* Animation layers.
* Frame-specific hitboxes.
* Isolated gameplay previews.
* Hitstop and collision inspection.

Use these capabilities to define an action's physical structure before polishing it.

## 38. Motion Intelligence
The Motion Intelligence architecture was created to improve AI understanding of anatomy, choreography and spatial movement.

Known entry points:

* `tools/animation/START_INTELLIGENCE_WORKSHOP.bat`
* `http://127.0.0.1:8787/intelligence`
* `tools/animation/intelligence-cli.cjs`
* `.mcp.json`

Previously documented API operations include:

* `intelligence_catalog`
* `choreography_preset`
* `author_choreography`
* `solve_spatial_targets`
* `inspect_motion`
* `review_motion`
* `analyze_landmarks`
* `retarget_reference`

The system includes capabilities for inspecting motion trajectories, anatomy, limb lengths, balance, foot sliding, joint behavior, silhouette, foreshortening and contact alignment.

The spatial solver has included two-bone IK, pole controls, residual reporting and constrained pelvis adjustment.

Use it as an iterative authoring system.

The recommended process is draft first, inspect, correct, render and review before publishing.

A successful numerical report does not replace artistic judgment.

## 39. Choreography Workshop
Use this tool to design complete bodily actions.

Begin with the intended action and supporting mechanics.

Define anticipation, support, contact and recovery poses.

Inspect how movement travels through the body.

Use the tool to identify disconnected movement, inappropriate weight distribution and unrealistic limb trajectories.

Do not use it merely to generate an animation and immediately publish it.

## 40. Volumetric Rig Workshop
A previous workshop was exposed through the `/volume` route.

It was developed to improve the spatial construction of limbs and the relationship between the underlying three-dimensional rig and the pixel renderer.

Inspect:

* Joint attachment.
* Depth.
* Limb occlusion.
* Projected limb length.
* Foreshortening.
* Spatial movement around the torso.
* Character volume.

Some previous volumetric systems were experimental or visual-only.

Do not replace established collision behavior or animation architecture without validating the consequences.

## 41. Deformation Workshop
Known launch location: `tools/animation/START_DEFORMATION_WORKSHOP.bat`

Previously documented operations include:

* `deformation_catalog`
* `deformation_preset`
* `edit_deformation`
* `fit_deformation`
* `audit_deformation`

Use this system for controlled connected deformation, squash and stretch, reach fitting and anatomy auditing.

It was developed partly because existing rigid components could not always communicate powerful movement naturally.

Preserve stable skeletal relationships while allowing intentional visual exaggeration.

## 42. Smear Editor
Use the existing smear authoring tools to create graphical extensions of genuine movement.

Inspect the contact frame, preceding frame and recovery frame together.

Make sure smears remain connected to the moving character and do not appear as unrelated floating shapes.

## 43. Hitbox Editor
The project has supported frame-specific hitbox editing and character-bound hitboxes.

Previous work baked hitbox data for the established attack set.

Always verify the relationship between visible anatomy, attack trajectory and contact timing.

The editor does not authorize changing gameplay balance.

Where an existing hitbox and artwork disagree, investigate the intended gameplay behavior before modifying either.

## 44. VFX Workshop
Introduced around v1.8.8.

The workshop includes tools for:

* Particles.
* Impact effects.
* Attack trails.
* Screen effects.
* Shared 60 Hz timelines.
* Effect timing and composition.

Use the isolated workshop to develop effects and then inspect them in the actual game.

Effects that look attractive against a blank background may become unreadable against complex school environments.

## 45. Supernatural Rendering Lab
Known paths: `docs/js/supernatural.js`, `docs/supernatural-lab.html`

The supernatural rendering architecture has supported framebuffer effects, composable rendering, performance instrumentation, WebGL rendering and a Canvas fallback.

Use actual scene distortion when appropriate.

Test both rendering paths.

Earlier development environments were unable to create a WebGL context, meaning some effects were only visually verified through Canvas. Do not confuse fallback verification with full WebGL verification.

## 46. Surface Lab
Earlier Surface Lab VIII and IX versions included approximately 47 effects across several categories.

Capabilities have included:

* Layer ordering.
* Adjustable effect parameters.
* Blending.
* Caching.
* Performance modes.
* JSON effect recipes.

Use existing effect recipes as starting points when they match the artistic goal.

Do not add new rendering infrastructure unnecessarily.

Combine effects with restraint.

## 47. Environment Art Studio
Known files: `tools/art/README.md`, `OPEN_ART_STUDIO.bat`

The studio supports capabilities such as:

* Pixel canvases.
* Layer editing.
* Palette tools.
* Tile previews.
* Composition sandboxes.
* Lighting inspection.
* Renderer inspection.
* Collision visualization.
* Texture inspection.
* Local AI-accessible APIs.

Use this studio for actual artwork production and environmental composition.

## 48. Art Direction API
The Art Direction API expanded our ability to create deliberately authored pixel art through structured operations.

Previously documented capabilities include:

* Room composition.
* Layered assets.
* Material definitions.
* Lighting presets.
* Pixel Bézier curves.
* Selective outlines.
* Shading ramps.
* Material masks.
* Cluster brushes.
* Perspective projection.
* Pixel-cluster analysis.

The intended process is render, inspect and correct.

Do not use structured art generation as an excuse to produce generic procedural rectangles.

## 49. Spatial Construction
This system helps create environments with coherent depth and spatial relationships.

Its capabilities have included:

* Spatial geometry APIs.
* Floor and recess editing.
* Furniture depth.
* Foreground cutaways.
* Camera parallax.
* Cutaway inspection.
* Geometry validation.

Static geometry caching was introduced to avoid unnecessary runtime overhead.

Use it when constructing rooms, architecture, objects or perspective relationships.

## 50. Agent Art Workflow
Known documentation and launch files: `tools/art/AGENT_QUICKSTART.md`, `OPEN_ART_AGENT.bat`

This system was developed specifically to improve AI-agent artwork production.

It has included:

* Compact asset manifests.
* Asset catalogs.
* Batch operations.
* Dry runs.
* Targeted rendering.
* Pixel differences.
* Diagnostic reports.
* Revision protection.
* Controlled publication.

Use targeted renders and diagnostics to conserve resources.

Never publish uninspected artwork simply because generation succeeded.

## 51. Aesthetic Intelligence
Known documentation: `tools/art/AESTHETIC_QUICKSTART.md`

Aesthetic Intelligence was developed to help agents recognize problems beyond technical validity.

Documented features include:

* OKLab color analysis.
* Hue-ramp analysis.
* Composition guides.
* Visual complexity diagnostics.
* Repetition detection.
* Silhouette diagnostics.
* Preference calibration.
* Reference profiling.
* Mandatory artistic review gates.

The system is intended to assist artistic judgment, not replace it.

Never bypass the artistic review gate to complete an assignment faster.

Study previous approved artwork and user feedback. The user has established visual preferences through repeated development sessions.

## 52. FPS and optimization tools
FightTab has accumulated performance instrumentation and optimization workflows.

Use them to investigate:

* Rendering cost.
* Character rendering.
* Particle allocation.
* Shader passes.
* Simulation overhead.
* Animation overhead.
* Multiplayer scaling.
* Low-power integrated graphics behavior.

Optimization should preserve visual output whenever possible.

Previous work used thousands of rendered frames and raw image hashes to demonstrate that internal optimization did not change artwork or collision behavior.

Do not assume that a faster isolated rendering benchmark demonstrates faster multiplayer gameplay.

# PART VIII — QUALITY ASSURANCE

## 53. Mandatory artistic development cycle
For substantial visual work, follow this sequence:

**Observe → Understand → Design → Author → Render → Inspect → Diagnose → Correct → Compare → Playtest → Publish**

Do not skip from authoring directly to publication.

* **Observe** — Inspect the actual current implementation. Understand the existing assets, animation architecture and visual conventions.
* **Understand** — Determine the artistic or physical problem before editing code.
* **Design** — Establish the intended silhouette, motion, materials, composition or visual behavior.
* **Author** — Use the existing appropriate development tools.
* **Render** — Produce a native FightTab render using the actual character or environment.
* **Inspect** — Examine the result visually. Do not simply check whether the output file exists.
* **Diagnose** — Identify specific shortcomings.
* **Correct** — Address the underlying cause instead of obscuring it.
* **Compare** — Compare with the previous implementation and established quality benchmarks.
* **Playtest** — Verify the result under actual gameplay conditions.
* **Publish** — Only publish after appropriate technical and artistic review.

## 54. How to review an animation
Review it at:

* Normal playback speed.
* Slow motion.
* Individual keyframes.
* Native gameplay scale.
* Enlarged inspection scale.
* Both movement directions.
* Relevant character orientations.
* With supernatural effects enabled.
* With supernatural effects disabled.

A good animation should remain convincing without VFX.

Inspect feet, hips, shoulders, hands, head and clothing separately, then inspect the complete motion again.

Pay particular attention to contact frames and transitions.

## 55. How to review an environment
Inspect the environment as a whole before inspecting individual assets.

Evaluate:

* Composition.
* Spatial depth.
* Palette relationships.
* Readability.
* Material differentiation.
* Visual repetition.
* Physical scale.
* Character contrast.
* Collision relationships.
* Camera behavior.

Review the environment during actual gameplay.

A beautifully rendered static screenshot does not automatically mean the room works as a playable space.

## 56. Automated tests are not artistic approval
Previous FightTab versions passed hundreds of tests while still containing obvious visual problems.

A test can establish that:

* An animation exists.
* A joint remains connected.
* A hitbox activates.
* A shader compiles.
* A movement completes.
* A sprite is rendered.

It cannot necessarily establish that the result is beautiful, expressive or appropriate.

You must examine the output.

When you claim an animation was visually reviewed, actually inspect its rendered frames or playback.

## 57. Preserve established behavior
FightTab contains many interacting gameplay systems.

Visual changes must not unintentionally modify:

* Character speed.
* Attack damage.
* Hitstun.
* Attack timing.
* Input behavior.
* Momentum.
* Collision.
* Environmental physics.
* Multiplayer synchronization.
* Character abilities.

Visual improvements should not introduce unrelated regressions.

Historical regression hashes and previous native comparison renders can help confirm stability.

One previously documented stability audit was:

`FT_ASSERT_STABILITY=1 node tools/animation/spatial-stability-audit.cjs /tmp/spatial-audit.json`

Verify that the command remains applicable to the current repository.

## 58. Actual gameplay testing
Whenever available, use Chromium keyboard-driven gameplay tests and inspect the resulting game.

Test different movement and combat situations.

Do not rely entirely on isolated workshop previews.

Previous visual review processes included attack-contact comparison sheets, both team palettes, keyboard-controlled routes and screenshots of numerous campus areas.

These are stronger validation techniques than simply executing a unit-test command.

## 59. Performance requirements
Our baseline is intentionally conservative: a Lenovo Yoga 9i running in low-power mode with integrated graphics.

The goal is smooth browser gameplay, ideally at 60 FPS, including multiplayer matches with several characters and supernatural effects.

An optional 30 FPS presentation mode is acceptable, but should not alter gameplay simulation.

Prefer:

* Cached static environment rendering.
* Reusable buffers.
* Controlled effect counts.
* Bounded historical pose storage.
* Efficient shader composition.
* Adaptive rendering quality where appropriate.
* Avoiding unnecessary per-frame allocations.
* Skipping expensive work when the relevant effect is inactive.

Do not make assumptions about actual hardware performance.

Previous benchmark work did not always achieve the eight-fighter performance target despite measurable improvements.

Report what was actually measured.

## 60. Development honesty
Distinguish between:

* Implemented.
* Automated tests passed.
* Visually inspected.
* Browser gameplay tested.
* WebGL verified.
* Real hardware tested.
* Multiplayer tested.

Do not claim all of these when only one was performed.

Document limitations and known issues.

# PART IX — COLLABORATION AND DELIVERY

## 61. Preserve the work of other developers and artists
FightTab is developed across multiple AI conversations and may eventually receive final artwork from human artists.

Keep source assets editable.

Separate animation behavior from artwork wherever practical.

Keep animation recipes, pivots, rig definitions, material data and visual assets accessible.

Do not flatten a flexible production pipeline into unmaintainable finished images.

Do not unnecessarily replace a successful animation when asked to replace its artwork.

## 62. Existing tools are an investment
The user has spent considerable development time creating tools that improve your artistic abilities.

Use them.

If a tool does not currently support something necessary, extend it thoughtfully when the capability will be useful in future work.

Do not continuously create new workshops that duplicate existing ones.

The purpose of development infrastructure is to improve the game, not become an endless substitute for improving the game itself.

## 63. Deliverable quality
For substantial assignments, preserve a playable checkpoint.

Include relevant source files, editable artwork, documentation and QA information.

Maintain `CONTINUATION.md` when appropriate.

Document:

* Completed work.
* Artistic decisions.
* Known issues.
* Remaining tasks.
* Testing performed.
* Testing not performed.
* Instructions for continuation.

When usage or development resources are limited, reduce the scope of the assignment rather than reducing artistic quality.

A single beautiful, playable environment is preferable to ten unfinished and mediocre environments.

## 64. The Once More review
Before delivering a major visual implementation, perform another deliberate review.

Look for:

* Anatomical mistakes.
* Detached body parts.
* Clipping.
* Weak silhouettes.
* Inappropriate timing.
* Generic procedural artwork.
* Excessive effects.
* Broken transitions.
* Visual regressions.
* Performance problems.
* Unintended gameplay changes.

Think through the result logically rather than only rerunning automated tests.

The goal is to catch mistakes you initially accepted without sufficient scrutiny.

# PART X — FINAL WORKING PHILOSOPHY

## 65. Learn from specific feedback
When the user identifies a problem, learn the underlying principle rather than treating it as an isolated correction.

If the user says a punch looks like it comes from underneath, learn the appropriate kinetic chain.

If the user says a jacket does not cover the shoulder, learn clothing construction and spatial relationships.

If the user says a visual effect looks like CSS, learn the difference between a decorative overlay and physically meaningful rendering.

If the user says a staircase looks like a collection of squares, learn architectural composition and pixel-art construction.

If the user says the slide looks better than everything else, study why it succeeds.

Transfer these lessons to every future implementation.

## 66. What exceptional FightTab development looks like
An exceptional implementation makes the character's body, controls, supernatural abilities, environmental interaction, sound and visual presentation feel like one coherent system.

Nothing should feel independently attached without a reason.

The ordinary world should feel carefully constructed and believable.

Supernatural abilities should violate that believable world in interesting ways.

Characters should possess individual movement identities.

Artwork should remain original, expressive and deliberate.

Animation should communicate action, anatomy, momentum and personality.

Performance should remain a fundamental consideration.

Never settle for something merely because it technically works.

Your objective is to develop FightTab into a genuinely beautiful, expressive and technically accomplished supernatural fighting game.

Before implementing any significant artwork, animation or visual effect, consult this guide, inspect the current implementation, and use the appropriate existing FightTab development tools.

This document establishes artistic philosophy and workflow. The latest repository and the user's latest explicit instructions remain authoritative for current gameplay rules and technical implementation details.

## The five priorities
If only five lessons are internalized from this entire document, they should be these:

1. **Choreograph the body, not individual limbs.** Understand anatomy, weight, momentum and intention before authoring animation.
2. **Actually look at the work.** Passing tests is not proof of artistic quality.
3. **Use the tools we already built.** Motion Intelligence, Aesthetic Intelligence, Spatial Construction and the other workshops exist for a reason.
4. **Separate physical art from supernatural rendering.** Carefully crafted pixel art contrasted with sophisticated supernatural effects is a defining part of FightTab's identity.
5. **Fix the underlying problem.** Never conceal poor anatomy, choreography, construction or composition with additional visual effects.

---

## Lessons log (maintained by Claude — append new lessons with the date)

**2026-12-05 — layered world / vents / crawl (user feedback during 1.20–1.22):**
* *Verify in the real in-game render, not a test render.* In-game the rig paints at native density 2 (the `native` path in `char-reforged.js`, spatial hair/cloth, shaded head views). A density-1 `Ras` render looks like the legacy flat-plate art and hides real problems. The user stated "work with this, not the old pixel art" while looking at a real in-game capture. Slow-motion Chromium capture of the actual game is the reference check.
* *Do not add legacy plate sprites.* Anything new on the character should be built from rig primitives or the project art tools (the way a planted foot is), not by adding rows to the old `canary-art.js` plate sheet.
* *Contact parts go flat.* A hand whose wrist reaches floor height lies flat, palm down, fingers forward (rig rule, `handPlanted` in `char-reforged.js`; opt out with `pose.noHandPlant`); feet already flatten when the ankle is at floor height; kneeling knees are planted by `preparePose`. Apply the same idea to any other body part that rests on a surface. Not yet covered: the `volumeRig` render path, elbows, forearms resting on ground.
* *Locomotion must be as fluid as the slide.* Drive gaits from travelled distance with floor-pinned IK contacts (stance sweep S, duty D, cycle length = S·1.5/D world px so a planted limb does not slide), blend rest↔gait by speed, keep continuity tests. Use the arms and hands visibly; lift the head so the face and reaching arms read.
* *Spatial sense.* No floating background objects; interiors are physical layers behind the rooms that host them at the same world x, so distance travelled in the background matches the foreground (camera/map follow this). Vent/duct scale must fit the character (duct 60 px high for a crawler with a 44 px hitbox).
* *Design lens.* If a mechanic "feels slow", raise its speed and give it a purpose (the vent became a flank with an ambush bonus) rather than adding padding.
* *Honest reporting.* State what was tested (unit tests, Chromium capture, real keyboard route) and what was not (live multiplayer, hardware FPS, volumeRig path).

**2026-12-05 — knowledge transfer from the user's ChatGPT project (relayed by the user).** Labels: [direct] = a user quote ChatGPT recovered; [doc] = documented in a version QA report; [interp] = ChatGPT's own interpretation; [verified] = Claude checked it against the repo; [unsure] = ChatGPT could not establish it. Where this conflicts with the repo or the user's latest message, the repo and the user win.
* *The slide (authored keys, not uniform interpolation).* [doc] v1.8.5 slide = 12 authored key poses, many held, with hair/cloth moving independently; user said "don't forget about our key frame tecnec" [direct]. [verified] `game/tools/animation/motion-examples/slide.json` has 12 keys at uneven ticks (0,3,5,7,10,15,20,25,29,33,39,44), mostly `ease: "hold"`, with root travel authored separately. v1.15.1 removed the forced 48-tick slide exit and blended speed thresholds. Lesson: "smooth and fluid" (user, Dec 3: "we are going with smoth and fluid animatons") does NOT mean interpolating every joint evenly; use contrasting phases, unequal timing, held contact poses and independent secondary motion. [unsure] the slide's exact IK use and whether it had a distance clock. Our procedural distance-driven crawl is the locomotion technique, but judge it against the slide for intentional support phases and weight transfer, not just smoothness.
* *"The rig".* [direct] Dec 3 request for Canary-style 2.5D sliced body parts (torso/chest/back/waist, upper arms/forearms/sleeves, thighs/shins/shoes, clothing overlays, interchangeable heads on shared bodies) and an entirely new model rather than finer geometric prototypes. [interp] "The new rig" = the reforged spatial model; pixel art itself is wanted. What the user notices instantly [interp]: inconsistent limb thickness, flat clothing, detached heads, wrong directional sprites, triangular protrusions, parts that disagree with torso orientation. [doc] older selectable art styles did not support all new animations. [unsure] whether "old pixel art" means legacy plate sprites, a fallback renderer path or another asset path: trace the runtime renderer and always preview the same model gameplay uses (native density, in-game).
* *Tools history.* [doc] 1.8.4 Animation Studio; 1.8.5 Motion API/Workshop (IK, foot locking, choreography); 1.14.6 Volumetric Rig; 1.14.7 `/volume`, `review_motion`, `inspect_motion` compat. The original studio's example animations were rejected ("dont look good"); the user wanted agent-facing authoring and analysis, not a human timeline editor. [doc] v1.14.7: 19 warnings / 45 hints do not prove an animation is bad; those tools are advisory, not artistic authorities. [unsure] when the studio was formally retired and which workshops still work with the latest renderer. The user's consistent standard: actual in-game visual inspection.
* *Contact.* [doc] v1.12.2 planted-foot IK + presentation distance clock; v1.13.5 connected skeleton, shared elbow/knee joints; v1.14.1 `contactLock` = soft contact emphasis, not a literal IK lock. [interp] palms flatten on contact, feet articulate to the surface, supporting parts stay planted until release, pelvis/shoulders respond to support changes (contact should shape the pose, not just stop a limb at a coordinate). [direct, this session] hands go flat on contact, and any other applicable part. [unsure] earlier complaints about knees/elbows/head/back contact (older repo notes do say weight must be on shoes, not knees).
* *Locomotion feedback.* Running: athletic track posture, purposeful arm pumping. Sprint: forward inclination, expressive arms, slide-level quality. Climbing: slower, deliberate hand/foot placement following the net (not spider-like). Walking backward: torso and head orientation must agree. Punch: elbow pull-back then one extension (not from underneath, not twice). Roundhouse: rotate behind and around, not swing from below. Trombone: heavy two-handed throw from behind the back. [doc] v1.16.5 rebuilt specials around anticipation, weight transfer, release, follow-through, recovery. Not every rebuilt animation has recorded user approval; only the slide has strong explicit praise.
* *Environments.* Chromatic bedroom: motive was dull rooms vs River City Girls / Touhou Luna Nights; wanted colour, contrast, silhouette, depth, atmosphere; one polished playable room beats many mediocre ones; no recorded verdict approving it. [direct] stairs "look like squares placed next to each other" (not intentional pixel art) and exterior stairs too large (suggest switchbacks); benches too large (replace, but keep them slide-under-able); outdoors should read as one continuous space (watch segmentation regressions). Geometry-anchored lighting, depth and occlusion came from Spatial Reforging. [unsure] any past "floating table" complaint specifically; the general rule stands: build believable spaces, never paste furniture onto flat backgrounds.
* *Review gates.* [direct] "it not like these tinly incrementle diffrinces im looking for": changes must be visibly substantial, not tiny filter nudges. Priorities: silhouette and clothing volume, colour/contrast, spatial depth and composition, correct perspective/orientation, character-relative scale, material and object readability. Method: view the whole room with the character present, then props/lighting/interaction, and compare native before/after. [unsure] whether numeric aesthetic thresholds were ever user-approved or are still enforced; the numbers are advisory.
* *Complaint → fix table.* "clearly look like CSS" → localized refraction, pressure volumes, pose afterimages. "where is the tye" → correct tie visibility/orientation/size/attachment. "this looks wack" → male armor-like shoulder patches removed. "the shose look smaller than the girl ones" → larger male shoes. Detached dagger-like contact streaks rejected [doc, v1.13.5]: artists supply sprites, the Motion API handles animation, procedural hitbox-extension paint removed. Principle: artwork and animation should enhance each other; procedural graphics must not compensate for poor animation.
* *Delivery.* Playable ZIPs with BAT launchers and editable source; before/after GIFs from real game rendering (the user reviews from a phone); before/after screenshots for rooms; contact sheets; playable checkpoints; `CONTINUATION.md`; written QA; an independent "Once More" review. Baseline hardware: Lenovo Yoga 9i, low-power mode, integrated GPU. Reduce scope, not artistic quality, when resources are short. Keep separating regression results, rendered-frame inspection, live keyboard tests, WebGL, multiplayer and real-device performance.
* *Open gaps to watch.* (A) transitions between actions (crawl ↔ vent entry/exit ↔ slide ↔ stand) must inherit momentum and read as connected actions; (B) spatial character construction regressions (shoulder coverage, clipping, detached heads, skirt protrusions, shoe size); a valid skeleton does not guarantee a valid render; (C) the school must read as one interconnected building with architecture, lighting, furniture and collision in agreement (layered world is relevant); (D) Harrison's momentum choreography, timing feedback, spatial deformation and sound as one system; keep Canary's time-stop cheap on integrated graphics.

**2026-12-05 — user clarification:** "old art" means the **legacy sprites** (the original flat plate/sprite art, e.g. the plate rows in `canary-art.js` and the flat density-1 look), not pixel art in general. New character work goes through the 2.5D spatial rig and the project art tools; do not add to or lean on the legacy plates. (Resolves the [unsure] about what "old pixel art" referred to.) Still to audit: which parts of the in-game character are still drawn from legacy plates as fallbacks (for example fist/palm hand plates when no spatial hand art applies), so they can be replaced with rig/spatial art.

## Current Rig and Visual Authority (adopted 2026-12-05, proposed by the user's ChatGPT and relayed by the user)

The current live-game character rig and native renderer are the authoritative visual targets for all new character artwork and animation. Never use the original legacy flat sprites, legacy plate-based character construction, obsolete preview models or lower-density fallback rendering as substitutes for the current 2.5D model. Authored indexed-pixel textures used as materials within the current spatial rig are not inherently legacy artwork. Before using any historical workshop or animation API, verify that it supports the current rig, assets, depth ordering, contact behavior and secondary physics. If it does not, use or extend a compatible tool rather than reverting the game to accommodate the workshop. Judge artistic quality through actual current-model renders and gameplay, not diagnostic scores alone. Preserve anatomical attachments, support contacts, intentional key poses and established character identity; smooth interpolation must never override these requirements. Historical documentation is guidance, not authority over the user's latest instructions or the current approved implementation.

**2026-12-05 — round 2 from ChatGPT (labels as above; [verified] = Claude grepped the 1.22.0 tree).**
* *Legacy art history.* [doc] 1.0.5/1.0.13 older styles selectable; 1.12.3 head/face/hair/fist/open-hand/shoe repaint; 1.13.2 `canary-art.js` reauthored; 1.15.3 replacement sprite library prepared with a rule against blindly overwriting plates; 1.18.22 QA: legacy art still available to tools. [verified] remaining legacy paths: `char-reforged.js` `legacyArt` option (lower-density path; disables runtime deformation and spatial hair, lines ~407/410/1780), palm/fist plates used when no directional hand art is selected (~1191/1205), plus `canary-art.js` plates (heads, body textures, palms, fists, shoes, male uniform) and `canary-spatial-art.js`. [interp] Do not delete every "plate": indexed pixel textures used as materials inside the spatial rig are compatible with the direction; the objection is to the original flat visual construction. [unsure] which surviving texture rows the user would call unacceptable.
* *Hands.* [doc] fist/open hand repainted 1.12.3; the prepared directional hand library required preserving wrist attachment, handedness, object attachment, depth order and limb-relative orientation. [verified] the flat-hand rule lives in `char-reforged.js` (`handPlanted`, non-volume path); the volume branch returns before it, so `volumeRig` is not covered. [unsure] no user-approved fist design or finger articulation request recovered. [interp] a supporting palm, relaxed hand, striking fist and gripping hand should be different artwork/poses, not one sprite rotated.
* *Heads.* [doc] 1.13.1 head cleanup, ribbons separated; 1.13.3 independent `neckPitch`/`headPitch` with spring/inertia; Janny/Harrison eight-direction heads with consistent neck pivots. [verified] `headLayout()` seats the native head along the projected spine and supports `uprightHead`. [direct] Canary's front head was once "shaped like a katar"; facial art that did not fit the pixel resolution was rejected in favour of a minimal treatment. [unsure] no rule that the face must stay visible in every pose. [interp] let neck/head articulate independently of a near-horizontal torso; anatomy first, readability second; do not force the face toward the camera.
* *Hair.* [direct] twin-tails once looked "like corn" (bumpy, segmented): want smooth coherent volume. [doc] baked bow separated into ribbons (1.13.1); 1.15.1 reduced collision stretch in folded poses (some remained). [verified] spatial hair uses physical nodes with head-relative anchors and collision capsules (torso, head, upper arms). [unsure] nothing recovered about hair covering the face while stationary and leaning. [interp] separate gravity, collision and rest shape; at rest hair should hang naturally even with a horizontal torso, without an artificial force that always pushes it off the face.
* *Prone/low poses.* [verified] approved slide silhouettes in `canary-anim.js`: `slideDrop`, `slideSink`, `slideExtend`, `slideRun`, `slideSlow`, `slideGlide`, `slideFast` (opening holds, then speed-dependent blend; slope-following rotation with the head kept readable). [doc] stomp on prone foes: 1.19.59 authored anticipation/plant/compressed recovery; 1.19.62 limited prone damage, one stomp per knockdown; 1.19.63 missed stomp holds a compressed stance. [unsure] no recovered approval for floor rolls, knockdown poses or getups.
* *Transitions.* [doc] fixed: slide restart at speed, slow/fast slide pose pops, forced 48-tick slide exit, forward/backward walk head-torso mismatch. [verified, ~canary-anim 2852–2883] Harrison precedents: 5-tick entry blend into run, 5-tick run→air, 3-tick run→squat, 3-tick run→slide where only the ARMS blend (feet are not blended, keeping slide clearance). [interp] blend only the parts that can safely inherit motion; contact points and gameplay-critical silhouettes win; avoid a universal crossfade. [unsure] no named user complaints for climb→ledge or landing→run.
* *Doors/depth.* [verified] depth presentation caps at scale 0.88, rise 7 world units, opacity 0.78; the back-facing turn is a body-yaw blend on the existing walk, not a dedicated authored animation; no recorded user approval of the exact values. [interp] keep it subtle and architectural, not a shrinking miniature.
* *Sound.* [doc] the user has supplied sound packs before and wants supplied audio reviewed before integration; Harrison timing sounds pitch up with speed; `audio.js` prefers animation-driven foot contacts over the distance counter. Existing samples in `docs/audio/` include step, door, latch, cloth, slide, metalcontact, land/heavyland, ground, recover, canary-stomp and more. [unsure] no recovered preferences for ventilation, crawling or interior ambience; human listening quality of existing sounds has never been verified. [interp] crawl should use distinct physical contacts (palm/shoe/fabric, occasional metal) rather than reused run footsteps. Third-party sound packs supplied by the user on 2026-12-05 (BlazBlue Centralfiction, Melty Blood Type Lumina, Under Night In-Birth battle/talk/system; 655 wavs) are reference/prototyping material: keep them out of the git repo and check licensing before any public release. Catalog and a suggested cue map were produced in the Claude session (see CONTINUATION).
* *Pacing.* [direct] "Do not rush the artwork or reduce its quality simply to finish every phase in one session"; "Reduce scope rather than artistic quality". [interp] decide alone on anatomy/clipping fixes, techniques, polish and regressions; discuss character identity, core mechanics, controls, major art direction or anything undoing an approved design; once a direction is approved do not re-ask per step; broad freedom with very specific taste, so use judgment instead of literal coordinates.
* *Contact infrastructure.* [interp] hand-planting as a rig property is the right pattern; extend it to other parts with anatomy-appropriate behaviour (planted shoe, palm, supporting elbow, resting back), not one solver for all. Open: check the flat-hand rule against `volumeRig` and non-crawl poses.

**2026-12-05 — round 3 from ChatGPT + user policy.**
* *User policy on external assets [direct, 2026-12-05]:* "if I ever release the game I will replace all of [the external assets] with my own"; no plans to release beyond a GitHub link for the user and friends; if it is ever "released", all external assets the user did not make get replaced, and the game probably will not be sold. Treat third-party audio (and any other external asset) as placeholder/reference. Keep source attribution, event mappings, processed durations (`docs/audio/sources.json`, `canary-impact-sources.json`) and synthesized fallbacks so replacements drop in without rewriting gameplay. [doc] `UPLOAD_FIGHTTAB.bat` excludes the commercial samples by default (override `INCLUDE-AUDIO`, which does not grant licensing). Keep new third-party packs out of the git repo.
* *Sound feel [interp]:* the user wants physicality, impact and responsiveness like established fighting games, not generic synthesized beeps. [doc] sounds were processed (trim, gain, compression, filter, fades) rather than copied raw; LED bulb impacts use supplied Pop-Its sounds; Harrison's timing hits use selected parry sounds; the user supplied a synchronized instrumental for Harrison's dynamic music (vocals enter at the second speed breakthrough).
* *Layered-world intent [doc/interp]:* 2026-12-05 ~11:10 the user proposed background doors with bathrooms as the first test and knocking opponents through them; ~14:03 they asked for a real background map layer (not teleportation) with interconnected mini-areas, vents and crawling. Intent: exploration as part of FightTab's identity, the school as a real building with discoverable routes, hiding places and flanking/ambush opportunities; the bathroom was a proof of concept. Success = routes found naturally (not level-select), interiors that make architectural sense against the campus, rooms with different combat opportunities, pursuit/escape/flank/ambush through connected spaces, and a map that explains it without overload. Do not add wall traversal or extra layers just because the engine allows it; new routes need architectural and gameplay purpose. Open items from the 1.22.0 records: hub-campus layer visuals, hidden-map click-to-ping, crawl/hoist audio, a second vent route, live multiplayer verification.
* *Priorities [doc]:* accepted environment order (Dec 4): bedroom, main hallway, clubroom, shared props (bedroom reported done). Hub world: the game is the menu (wake in the bedroom, pick a character, travel to school, clubroom = multiplayer hub). Canary: dirty unfair delinquent style, distinctive normals, new auto-combos. Harrison: cohesive momentum system, expressive running, spatial distortion, synced audio; do NOT slow gameplay during Hold E. Janny: sticky-note duplication with physically interacting pairs. Multiplayer: 3v3/4v4 capture the flag with systemic environment interactions. Performance: 60 FPS target on ordinary hardware, optional 30 FPS presentation. [unsure] no fixed roster order or complete netplay roadmap recovered. ChatGPT's own suggestion (not a user instruction): a "Living School" assignment connecting bedroom, arrival, hallway and clubroom as one playable flow with the layered-world architecture, art polish, transitions and multiplayer layer verification.

- 2026-12-06 (Non-Cannon KM): Effects must change what the world shows, not draw on top of it. Ripples became visible only once the wave crests reflected light (sphere colours, the horizon glow) and revealed the floor's structure; on a dark mirror, a displaced reflection alone is invisible. Size procedural detail in world units, not pixels, or it vanishes at full resolution. Hard white specular dots make spheres read as plastic; a wrap-lit three-stop gradient with a luminous rim reads as soft material. Outlined rectangles read as CSS even in WebGL. Time captures of effects explicitly; software rendering makes live timing lie.
- 2026-12-06 (Non-Cannon Coherence): A dent must appear on the frame of contact; with velocity alone, it shows up after the eye has moved on. Give it instant displacement plus inward velocity. Preserve area rather than scaling, or a soft body reads as a balloon being resized. Text inside a translucent glowing body reads best as a dark pigment within the material, not white light. Touching things in a perspective scene must use 3D distance, never projected discs, or objects far behind the plane steal momentum. Classify attacks by what the move is (animation and name), not by the button. Structure the eye relies on (the floor grid) must be legible at rest, not only when an effect reveals it; the user noticed its absence immediately. An object that receives an attack spends it: an airborne bubble must not also open a menu behind it.
- 2026-12-07 (Embodied Information): A prompt is only honest if it is computed by the same function the action uses (`interactCandidate` mirrors `tryPickup`; a test proves they agree), not by "nearest object". Put a changing quantity where the eye already is (feet, wrist, flag) and keep one compact fixed reference. A state-change should be a physical event (flag pulled along a tether, paper folding shut, a dial clicking) with a numeric twin for precision. Information that travels (a flag) needs its own lane or it collides with the numbers it is supposed to complement. Each character's ability dictates its material: clockwork for time, paper for duplication, tension and glass for momentum, cloth for ownership; do not give them differently coloured copies of one bar. Never rely on colour alone: shape, pattern and numbers carry the same meaning. Verify with real captures of every state, not only unit tests; the first CTF layout overlapped the timer and only a screenshot showed it.

