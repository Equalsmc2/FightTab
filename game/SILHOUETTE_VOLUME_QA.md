# Canary Silhouette Volume QA — v1.13.2

## Scope
Sprite-only Canary art replacement using the approved fuller-volume direction. No move logic, authored motion timings, or run recipes were changed.

## Edited assets
- `tools/art/canary-e/refined-assets.json`
  - `frontSkirt`
  - `profileSkirt`
  - `quarterSkirt`
  - `rearSkirt`
  - `lock`
  - `shin`
  - `highTop`
  - `profileJacket`
  - `quarterJacket`
  - `backJacket`
- Re-exported runtime output: `docs/js/canary-art.js`

## Visual goals achieved
- Fuller skirt mass and cleaner flare in all directions
- More present twin-tail volume
- Slightly thicker socks / calves for a less spindly read
- Broader shoes for better grounding
- More jacket body in side views
- Run animation preserved; only the sprite artwork changed

## Test command
```bash
node --test \
  tests/canary-character.test.cjs \
  tests/canary-face.test.cjs \
  tests/directional-assets.test.cjs \
  tests/canary-direction-skirt.test.cjs \
  tests/native-art.test.cjs \
  tests/native-walk-selection.test.cjs \
  tests/upright-run.test.cjs \
  tests/full-locomotion.test.cjs \
  tests/combat-anatomy.test.cjs \
  tests/leg-anatomy.test.cjs \
  tests/climbing-anatomy.test.cjs \
  tests/uniform-cloth.test.cjs \
  tests/pixel-restoration.test.cjs
```

## Result
All 40 focused subtests passed.

## Review artifact
- `Canary_Silhouette_Volume_Compare.png` — before/after static poses plus run samples showing that the updated silhouette keeps the new run animation.
