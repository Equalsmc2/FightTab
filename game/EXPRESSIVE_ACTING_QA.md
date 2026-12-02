# FightTab v1.14.2 — Expressive Acting
Base: v1.14.1 Expressive Motion. Resumed interrupted work from its modified source, verified and packaged.

- All 39 melee attacks have individually specified full-body chamber keys. 38 have new follow-through accents; the turning kick retains the previous complete planted-foot spin and gains a new chamber. Stronger torso lean, yaw, arm opposition and leg compression distinguish light strikes, heavy drives, rising attacks, sweeps and aerial moves.
- Restored the original entry pose and interpolate into the exaggerated chamber rather than holding identical keys. Existing expressive timing and staggered joint motion remain active. Grounded pose changes retain support checks with fallback to original leg geometry when necessary.
- Original first-contact keys, active attack bounds, attack timing, damage and knockback unchanged. Rebaked articulated hurtboxes against revised pose timelines. No changes to fixed skeleton, locomotion, IK, hair or cloth solvers, rendering, or carry system. Special moves and throws not reauthored.
- Motion API uses the new live attack timelines. No new authoring infrastructure required.

## Verification
- Fresh complete Node regression suite: 450/450 passed. Existing anatomy, collision bake, combo, expressive timing and locomotion tests included.
- Chromium installed-script harness: actual Practice hitbox toggle, mirrored keyboard jab and exact overlay rectangle checks passed; full keyboard roundhouse in both directions passed (yaw -70 to 326 degrees in sampled frames), no page errors.
- Native renderer comparisons of nine moves, both uniforms; three preliminary comparison sheets visually reviewed. Final comparison GIFs generated after the anticipation-entry correction. GIFs use slowed timing (35 ms per simulation tick) and synthetic stationary root states, not a live gameplay recording. Not every attack was individually visually or keyboard-reviewed; subjective feel, online multiplayer and Windows uploader execution remain unverified.

## Reproduce
`node tools/animation/bake-live-hitboxes.cjs`
`node --test tests/*.test.cjs tests/*.test.mjs`
`python tests/browser-practice-hitboxes.py`
`python tests/browser-attack-flow.py`
`node tools/animation/attack-flow-review/render.cjs <root> <output>`
`python tools/animation/attack-flow-review/compare-acting.py <before> <after> <output>`
