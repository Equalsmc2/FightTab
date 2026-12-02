# v1.14.3 — Acting Continuity
Base v1.14.2. User rejected the janky motion. The preceding pass added extreme anticipation poses at release-1 and recovery accents on new anchors; the one-tick transition into the original smear forced large angular discontinuities. Grounded legs could also change solved trajectory when the inserted keys changed support targets.

Replace the abrupt inserted anchors with phase-wide sin-squared accents on the v1.14.1 base flow. Accent amplitude scales with available ticks; limit extra torso, yaw and limb angular excursion. Preserve existing first and last phase poses, all active frames, authored release smears, original grounded leg trajectories, and full roundhouse rotation. Short windups under four ticks receive no additional anticipation accent. Articulation and local locomotion unchanged. Rebake hurtboxes for the revised anticipation/recovery. No new source art.

## Objective continuity measurements
Actual projected physical skeleton (12 joints, all adjacent ticks within each of the 39 attacks; static root). Average of each move's maximum per-tick displacement: 32.90 world units before, 13.65 after. Worst displacement across all attacks: 51.90 before, 24.43 after. Angular changes over 90 degrees: 43 before, one after (the earlier baseline also had one). This is not a perceptual quality score; authored direction plates and smear transitions can still show discrete changes.

## Verification
451/451 Node tests passed including new projected-joint continuity regression. Chromium installed-script practice toggle, mirrored jab/collision overlay and full roundhouse tests passed. Rendered nine comparison GIFs with existing native hair, cloth and deformation systems; six representative consecutive windup strips visually inspected. GIFs are synthetic-root rig previews at slowed timing, not live gameplay recordings. Full subjective motion review across all attacks, multiplayer, Windows uploader execution and hardware testing not performed.

## Reproduce
`node tools/animation/bake-live-hitboxes.cjs`
`node --test tests/*.test.cjs tests/*.test.mjs`
`python tests/browser-practice-hitboxes.py`
`python tests/browser-attack-flow.py`
