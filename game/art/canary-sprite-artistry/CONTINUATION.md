# CONTINUATION — Canary Sprite Artistry

## Done
- All four head views with six expressions each: black exterior contour, brown internal lines where hair tips meet skin, flat-banded hair
  clumps (lit edge, body, shadow edge, no scallops, no dither), and E's large side-swept fringe, ahoge, blue eyes and blush.
  The bows are not drawn on the head. They are the separate ribbon sprite at each twin-tail root.
- Jackets in all four views: open blazer, cream vest, red bow tie (kept from E), gold buttons, pockets, centre back seam.
- Sleeve with an elbow crease, forearm with a shirt cuff, fist, open palm.
- Thigh, shin with a knee-high sock and a uniform-colour band, high-top with laces and a white midsole.
- Skirts in all four views: pleats that crowd toward the sides so they read as wrapping, a waistband, and a hem stripe. They keep working with the
  leg-contact envelope and cloth hem.
- Ribbon (navy for Northfield, burgundy for Suncrest) and a smooth tapered lock grid.
- Reviewed in the real rig: 4 views × 2 uniforms on mid, dark and light backgrounds, plus run, slide, kick and throw. Compared with E at every step.
  I rejected and redrew: two front-head attempts (a bowl cut; a flat blunt fringe), two eye designs (heavy frames, then dark side bars),
  noisy rear clump lines, jackets without the vest and bow, knee and elbow cap bars, and dotted sleeve creases.

## Open / next
- **In-game twin tails** are drawn by `paintNativeLock` (char-reforged.js) along the hair-solver chain, not from the `lock` grid. They still use the old
  brown edge. Suggested art-only change (the solver is untouched): use the `K` ink for the edge and a full-length `L`/`Y` lit strand, so the tails
  match the black-outlined head. Not applied, because the renderer was out of scope.
- Profile face: the eye is small next to E's. A larger 5-px profile eye and a clearer chin are worth another pass.
- Three-quarter far-cheek shading is one flat block. Two tones would model it better.
- No dedicated gripping-hand sprite. Climbing still uses `palm` (the rig has only fist and palm states). A watch was not part of the E rig,
  so none was added.
- Not reviewed frame by frame: wall slide, ledge, ladder, net and KO poses. The parts follow the same joints, but those poses were not checked visually.
- The two snapshot tests need new hashes (see INTEGRATION.md).

## Art decisions
- Native grid unchanged at 0.75 world units per art pixel. No mixed pixel sizes.
- Outline `K` (#27212b) on the exterior. `k` for fabric folds and seams. Brown `a` only where hair meets skin, which softens the face.
- Light comes from the upper left. Hair ramp L → Y → H → h, used in flat bands. Skin S, s, t.
- Body parts are open-ended at the joints so overlapping limbs show no black bars.
