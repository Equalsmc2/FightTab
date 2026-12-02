# FightTab v1.14.4 — Spatial Strikes

Base: v1.14.3 Acting Continuity. User requested a pre-contact spinning roundhouse with the kicking leg chambering behind the pelvis and moving around the side, plus punches that retract the elbow before driving the fist forward instead of scooping underneath.

## Implementation
- Added optional `limb3` to the fixed-length skeleton. Each selected limb has `[upper pitch, upper azimuth, distal pitch, distal azimuth]` in degrees, relative to the body. Pitch uses the original down=0 convention; azimuth rotates the horizontal component about the vertical axis. Ordinary planar poses and existing local kinematics remain untouched. Explicit 2D IK target/lock takes precedence over that limb's spatial override. The two connected sprite segments retain the original artwork and lengths.
- Ground roundhouse (`5H`) now completes a full unwrapped -360° to 0° yaw rotation before first contact, with a raised rear/side chamber, progressive shin extension and visually planted far foot. Recovery follows through a smaller turn instead of repeating the full spin. Air Roundhouse (`jH`) and Pursuit Spin (`flightSpin`) use shorter depth turns because their existing startups are shorter.
- Jab (`5L`), Cross (`acL2`), Pivot Hook (`acH2`), Air Cross (`ajL2`), Aerial Backfist (`ajH2`) and Pursuit Jab (`flightJab`) now retract the elbow around a chest-height 3D chamber, then extend forward. Recovery draws the elbow back before settling. Rising palms and elbow strikes were not treated as punches.
- Replaced the obsolete underhand/sagittal smear painting on these nine strikes with the actual projected release trajectory for the existing attack ribbon. No added dagger shapes. The smear event timing remains available to the hitbox authoring system.
- All first-contact authored poses and attack metadata are unchanged. Rebuilt baked hurtboxes for nine attacks; the ground roundhouse's later active bounds were also rebaked to track its revised follow-through. The remaining 30 attacks' baked collision data are unchanged. No movement, carry, hair, uniform-cloth, game simulation or sprite art source changes.
- Both Studio schema 1 and Motion API schema 2 accept/interpolate spatial channels. Rebuilt embedded Pixel Rendering Lab and Pixel Restoration Workshop. Fixed stale uploader version validation; no publishing performed.

## Verification
- 454/454 Node tests passed (451 existing plus three spatial tests). Updated the old roundhouse test to assert the new pre-contact turn rather than the rejected post-contact turn. Existing continuity test passes unchanged, including projected joint displacement limits. Existing exact-contact and attack metadata tests pass. Existing attack-ribbon mirroring, hitbox bake, combo, locomotion and local IK tests pass. The spatial tests verify depth motion, fixed segment lengths, Motion API round-trip, rear elbow chamber, raised fist, behind-body kick and lateral extension.
- Chromium installed-script keyboard tests: full pre-contact spin in both directions, actual jab and active hitbox overlay in both directions, practice toggle on/off. Live tests were on local practice, not an Internet multiplayer session.
- Actual native-rig before/after GIFs rendered for all nine revised strikes with both uniforms sampled. Visually inspected the ground kick, jab and pivot hook consecutive-frame sheets. GIFs show a neutral root and slowed playback, not gameplay capture. Full individual real-input and subjective review of all nine attacks, Windows BAT execution and multiplayer remain untested.

## Reproduce
`node tools/animation/bake-live-hitboxes.cjs`
`node --test tests/*.test.cjs tests/*.test.mjs`
`python tests/browser-attack-flow.py`
`python tests/browser-practice-hitboxes.py`
`node tools/animation/attack-flow-review/render-spatial.cjs <project-root> <raw-output-directory>`
`python tools/animation/attack-flow-review/compare-spatial.py <before-raw> <after-raw> <comparison-directory>`
