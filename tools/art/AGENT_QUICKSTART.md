# FightTab art agent · fast path
**Required:** read `AESTHETIC_QUICKSTART.md`. Art changes must use `review-job`, visual inspection, `approve`, then `apply --receipt`. Run `aesthetic-check` before release.
Read this first; consult `README.md` in this directory only for deeper API details. Do not read entire packed or editable art libraries into model context. Node 18+ for edits. Preview uses Python 3 + Pillow + Playwright Chromium (install once: `python -m pip install pillow playwright`, `python -m playwright install chromium`). Set FT_ART_PYTHON or FT_ART_CHROMIUM if needed. No external service or API key.

## Fast workflow (run from project root)
```sh
node tools/art/agent.cjs catalog
node tools/art/agent.cjs room bedroom
node tools/art/agent.cjs review bedroom
node tools/art/agent.cjs preview bedroom before.png
node tools/art/agent.cjs plan job.json
node tools/art/agent.cjs preview bedroom after.png --job job.json --before before.png
node tools/art/agent.cjs review-job job.json review/bedroom-v1
# Inspect all full before/after renders, maps and warnings before approving.
node tools/art/agent.cjs approve review/bedroom-v1/review.json "Explain visual review and any intentional exceptions"
node tools/art/agent.cjs apply job.json --receipt review/bedroom-v1/review.json
node tools/art/agent.cjs aesthetic-check
node --test tests/*.test.cjs
```
1. Plan from the concise room manifest; no renderer exploration needed for routine artwork. Inspect the actual image. Build one coherent batch of changes, preview it **before** applying, inspect the comparison crop and the full room at native scale, refine as necessary. Keep context previews for composition/lighting; never replace artistic judgment with metrics. For shared asset edits, inspect all affected rooms listed by `plan`. Use different `--tick` samples when reviewing motion. This captures the actual cached room and dynamic/foreground passes, not fighters, physical props, full gameplay or the final supernatural compositor. Use normal game tests for those.
2. `plan` and `preview --job` are read-only on the project. Copy `sourceHash` from `plan` into the job's optional `expect` field to reject a stale edit. `apply` validates the whole batch, writes source, rebuilds changed libraries, rolls back files if a build throws. Work with one publishing agent at a time; not a concurrent editing server. Keep version-control checkpoints.
3. All pixel layers and native resolutions stay intact. Cropping only changes review output, never runtime art. No AI-generated images, no quality downgrades, no changes to gameplay geometry/props/stats. No new game runtime dependencies.

## Commands (one-line JSON output)
- `catalog`: room IDs, asset IDs and dimensions.
- `room KEY`: full scene layout as compact tuples, light/volume settings, revision. Coordinates match existing room data, including nonzero bounds origin. 2 native texels per art unit.
- `review KEY`: light anchors and bounding-box overlap candidates (heuristic, not errors or art scores).
- `asset room|prop KEY`: size, layer indices, exact palette, pixel metrics, shared room uses, prop stats (read only).
- `pixels room|prop KEY X Y W H`: cropped composite pixel indices (base36, space-separated, 0 transparent, palette index +1 otherwise). No whole-source dump; original APIs remain available for arbitrary layer operations.
- `preview ROOM OUT.png [--job JOB.json] [--before PNG] [--crop X Y W H] [--tick T] [--scale N]`: full or targeted lossless renderer capture. Crop is in native texels relative to the full preview. Integer nearest-neighbor scale 1–8. Comparison needs same crop, scale and tick. `--before` writes exact diff bounds and side-by-side before/after change crop with context; full after file remains intact.
- `preview KEY OUT.png --asset room|prop [--scale 4] [--job JOB.json]`: actual packed sprite preview.
- `check`: validate all source assets/scenes, get source revision.

## Batch JSON
`{"expect":"optional sourceHash", "ops":[ ... ]}` (omit `expect` until planning). Room operations use `room` plus `op`:
```json
{"ops":[{"op":"item.set","room":"bedroom","id":"calendar","set":{"x":803}},{"op":"volume.set","room":"bedroom","set":{"windowDepth":8}},{"op":"pixel","library":"prop","key":"trashcan","args":[10,8],"color":"#9aa7a9","layer":0}]}
```
Room ops: `item.set` or `item.add` with `id,set`; fields asset,x,y,w,h,layer,alpha,tile,depth,topColor,sideColor. `item.remove` with id. `scene.set` light. `spatial.set` sunAngle,windows,occluders (real floor locked). `volume.set` floorDepth,windowDepth,furnitureDepth,columns. Existing room identity, bounds and trophy case footprint remain locked. Anchor coordinates must match actual visible windows/fixtures: use render inspection, not guessed positions.

Asset operations use `library` (room or prop), `key`, optional integer `layer` (default 0). `asset.create` w,h and `asset.clone` source create only room assets. Existing prop frame sizes locked. Drawing ops: `pixel`/`fill` args `[x,y]`; `rect` `[x,y,w,h]`; `line` `[x,y,X,Y]`; `polygon`/`curve` points `[[x,y],...]` (curve exactly four points); each uses color hex or null. `layer` name adds a layer; `visibility` visible; `replaceColor` from,to; `outline` color,edge (all/lower); `cluster` x,y,pattern (string rows),colors (symbol→hex); `stamp` x,y,source,optional sourceLibrary; `mask` source,optional sourceLibrary. Use native pixel clusters, silhouette, material-aware shading and coherent scale; no arbitrary noisy detail. For specialized edits, the full shared drawing APIs remain available.

## Quality gate
Original quality direction: River City Girls / Touhou Luna Nights-inspired original pixel art, ordinary American school life, real visual depth, aligned lighting, readable characters. Spend saved context on composition, native-size image inspection, camera framing, and art iteration. Inspect full scene again before delivery. Do not claim better visual quality just from a compact command or automated tests. No need to generate a lengthy new design document for every room. For non-art tasks follow the applicable historical gameplay or performance instructions in root AGENTS.md and latest QA.
