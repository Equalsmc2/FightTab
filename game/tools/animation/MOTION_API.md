# FightTab Motion API (v1.8.5)

Use this as the default AI animation workflow. The older Studio remains available for editing schema-1 clips and extracting current game poses. The new motion recipes are schema 2, intentionally separate from the schema-1 editor. All motion examples are drafts rendered by the real game pixel rasterizer and hair solver, not replacement gameplay animations.

## Fast workflow

From the project root, using Node.js 18+ (no npm packages):

```sh
node tools/animation/motion-server.cjs catalog
node tools/animation/motion-server.cjs preset slide > my-slide.json
node tools/animation/motion-server.cjs audit my-slide.json
node tools/animation/motion-server.cjs preview my-slide.json my-slide-sheet.png
node tools/animation/motion-server.cjs render my-slide.json my-slide
python tools/animation/motion-preview.py my-slide
node tools/animation/motion-server.cjs compile my-slide.json > my-slide-frames.json
```

Python with Pillow is needed only for animated GIFs and labelled sheets; the Node API can produce PNG contact sheets alone. `render` creates raw RGBA frame bytes and JSON metadata. `compile` provides per-tick poses, independent root motion and events. Integration remains an explicit step: map approved poses to the game's `canary-anim.js` timeline, keep gameplay velocity authoritative, preserve active frames, and verify actual in-game motion. Do not copy preview root motion or the demonstration ball into the simulation by accident.

## Authored keys first

The keyframe method is mandatory: sketch strong silhouettes for anticipation, action/contact, follow-through and recovery. Prefer `hold` on clear authored keys (the default). Set explicit `linear` or `smooth` only for an intended in-between. `rootEase` is independent (linear by default), so a character can slide through the world with a fixed pixel-art cel. Live hair can still move across a held cel. Use fixed tick positions to align contact with the attack's actual active window. A one-tick smear is optional and is not interpolated. The twelve-key slide is a working example.

Schema 2 example (all ticks at 60Hz):

```json
{"schema":2,"name":"slide study","duration":24,"floor":true,"keys":[{"tick":0,"base":"ready","ease":"hold","root":[0,0],"pose":{"y":16,"lean":12}},{"tick":5,"base":"ready","ease":"hold","root":[8,0],"pose":{"y":7,"lean":-40,"nl":[77,-12],"fl":[50,-95],"na":[-103,26],"fa":[63,35],"ground":false}},{"tick":15,"base":"ready","ease":"smooth","root":[30,0],"pose":{"y":10,"lean":-15}},{"tick":23,"base":"ready","ease":"hold","root":[32,0]}],"events":[{"tick":5,"type":"marker","label":"skid"}]}
```

- `pose`: existing named base (`ready`, etc.) plus overrides, `y` hip height, `lean` torso weight shift, `yaw` depth rotation, limbs `nl/fl/na/fa` (near/far leg/arm) as two angles in degrees. See old Studio README for remaining pose fields. Keep the skeleton's existing lengths.
- `targets`: local projected hand/foot positions in art pixels, e.g. `{"nl":[7,1.6]}`. `locks`: absolute world target intervals, e.g. `{"limb":"fl","from":0,"to":8,"at":[-4,1.6]}`. Locks override targets; do not overlap the same limb's intervals. IK cannot solve sideways yaw; use authored joint angles for those poses. The solver flags out-of-reach targets; no stretching.
- `floor:true` applies foot IK to otherwise below-floor feet. It does not simulate collision or guarantee every body part avoids clipping. Use explicit locks for planted feet. Root coordinates use X right, Y up; one art pixel is 1.5 world units. `rootVelocity` adds constant movement across frames (e.g. a looping run). `rootEase` controls root interpolation separately from pose timing.
- `events`: `marker`, `contact` (must fall within active frames if `move` is specified), `release` (requires `limb` and `velocity`). Release generates a demonstration prop, not a game physics event. `move` requires exact existing move duration. Maximum 240 ticks.
- Audit returns warnings for clipping, below-floor feet and excessive lock/target error. Always examine the contact sheet and GIF too; a numerical pass does not guarantee beautiful animation.

## Local HTTP API

`node tools/animation/motion-server.cjs serve 8787` binds only to `127.0.0.1`. No external services, tokens or external connections. Do not expose it publicly. GET `/catalog`; POST JSON to `/preset` (`{"id":"slide"}`), `/compile`, `/audit`, `/render`, `/preview` (`{"recipe":{...},"uniform":0}`). Preview also accepts `ticks` (up to 12). `/preview` returns PNG base64 and audit; `/render` returns RGBA base64 and metadata. A 1 MiB body limit applies. Browser cross-origin requests rejected. Stop with Ctrl+C.

## MCP / Claude Code

A project-scoped `.mcp.json` declares the local stdio server. Open the project root, approve it if your client requests permission, and use tools `catalog`, `preset`, `compile`, `audit`, `preview`. `preview` returns a real PNG as MCP image content plus ticks and audit. The MCP handshake and tools were tested over stdio; Claude Code itself wasn't connected in the development environment. If your AI client doesn't support local MCP, use the Node CLI above. ChatGPT's sandbox can use the CLI when the project is uploaded; the local server on your computer is not automatically accessible to ChatGPT.

## Example studies

`motion-examples/{slide,run,kick,throw}.json` and `motion-previews/` contain their editable recipes, GIFs and keyframe sheets. The slide features a drop, low skid, deceleration and recovery with held poses and live hair. Run uses stance-foot locks, kick uses a planted foot and active-frame event, throw uses a release event. These are real-rig previews on a neutral stage, not full gameplay recordings; ball, ground and skid marks are demonstration overlays. Full collision-aware scene simulation and automatic animation integration are deliberately out of scope.

## v1.8.6 — Motion Workshop
See [WORKSHOP.md](WORKSHOP.md) for the new pose, smear and hitbox editors, reference analyzer, local browser workshop, API/MCP extensions and real-game isolated practice preview. The schema-1 editor remains available; new authoring should use the schema-2 Workshop.

### Head and neck channels (v1.13.3)
Pose keys accept `headPitch` (−36 to +36 degrees relative to the existing roll orientation) and `neckPitch` (−24 to +24 degrees relative to torso lean). Both interpolate on linear/smooth keys. Native density 2 renders these rotations and follows the same hair root transforms. Density 1 retains archival head art. `inspect_pose` exposes `neck` and `head` joints. The live game adds a local acceleration spring; an authored recipe uses explicitly keyed angles or a local pose-derived default, without live input acceleration.

## v1.13.5 — Connected deformation

Open `/deformation` from the local Workshop server. The original physical rig, motion, IK, hair and cloth systems remain authoritative. Only the native presentation rig receives visual deformation. The new schema-2 pose field is `deform`:

```json
{"deform":{"bodyY":1,"limbs":{"na":{"scale1":1.15,"scale2":1.35,"turn1":5,"turn2":0,"width1":1,"width2":1,"volume":0.55}}}}
```

Each limb is optional (`na`, `fa`, `nl`, `fl`). Segment lengths scale independently (0.78–1.55), local angles are bounded to ±24 degrees, width multipliers 0.75–1.25, and volume compensation 0–1. Child joints inherit the transformed parent. BodyY is a visual height warp (0.85–1.10) above the support band. Identity is `{}`; it explicitly suppresses the benchmark default. Keyframe `ease` interpolates these controls. Do not deform a limb with an explicit IK target/lock or body-squash a locked recipe.

New CLI/MCP/HTTP actions:

- `deformation_catalog` — limits, channel names, available presets.
- `deformation_preset` (`{"id":"jab"}`; also `roundhouse`, `landing`) — editable schema-2 benchmark.
- `edit_deformation` (`{"recipe":...,"tick":4,"deform":...,"ease":"hold"}`) — returns edited draft.
- `fit_deformation` (`{"recipe":...,"tick":4}`) — suggested bounded hand/foot visual deformation and residual reach in logical art pixels; apply only after review. Does not rewrite hitboxes. Does not yet fit shoulder/knee/elbow or automatically adjust torso lean.
- `audit_deformation` (`{"recipe":...}`) — per-tick physical/visual joint coordinates, approximate ink occupancy, scale, root, displacement and residual reach checks. Review actual `preview` too; occupancy is not a guarantee of perfect connected silhouette.

CLI example: `node motion-server.cjs workshop deformation_preset request.json`, where request.json contains `{"id":"jab"}`. Pass resulting recipe in an object under `recipe` for editing/auditing. Use existing `preview` with `overlay:"both"` and `density:2` for actual artwork and physical skeleton/hitboxes. The local workshop does the same operations interactively. `deformation-review/` contains editable benchmark recipes and audits. Only three live benchmarks are opted into automatic deformation. No new art is generated.

## v1.13.6 — Hitbox Rig

`hitbox_catalog` describes joint IDs, shape parameters, binding modes and units. `hitbox_preset({id})` extracts any real attack with calibrated editable bindings. `edit_hitbox_bindings({recipe,bindings})` and `bake_hitboxes({recipe,bindings?})` return a new recipe with per-tick rectangles, never mutate source files. `audit_hitboxes({recipe})` reports coverage and edge drift. `draft_hurtboxes({recipe,bindings})` returns separate hurtbox drafts (not live gameplay). A binding is `{source,f0,f1,mode,joint,shape,size,offset,rotation,localRotation,sweep,maxDrift,keys}`; modes manual/bone/deformation/swept, shapes rectangle/circle/capsule. Set visual:true for a deformation-driven sweep. Coordinates world units X forward Y down; rotation degrees; key ticks inclusive. Omit maxDrift for unrestricted authoring. Shape bounds are baked to AABBs; sweeps include prior active local pose only. `workshop_compile` recalculates bindings after edits; `edit_hitboxes` removes bindings for independent manual rectangle editing. Use `/hitbox-rig` for GUI and isolated practice. See HITBOX_RIG_QA.md for integration and regression scope.

## v1.14.1 — Expressive Motion
Use `expressive_catalog({})` for per-attack profiles and limits. `expressive_preset({id:"5M",profile:{poseWeight:.8,timeWarp:-.3,jointDelay:.4,overshoot:5,contactLock:.5}})` returns `{profile,recipe,audit}` with a normal schema-2 editable per-tick recipe and rebaked collision draft. Partial profiles inherit defaults. `contactLock` is soft timing emphasis; existing explicit locks provide hard world-space IK locks. `overshoot` is a bounded recovery angle bias. Grounded leg support clocks remain coupled to preserve IK. `expressionProfile` records the generation settings, not an automatic recompile instruction: regenerate with the API to change the timing profile. Normal edit_key, preview, edit_hitbox_bindings, and workshop_compile work on the resulting draft. The Motion Workshop includes controls for all five channels and all 39 moves.

## v1.14.4 — Spatial strike directions
`pose.limb3` optionally overrides a single limb's two planar segment directions with four local angles in degrees: `[upperPitch, upperAzimuth, distalPitch, distalAzimuth]`. Pitch is measured from down; azimuth rotates the horizontal component about the vertical axis. Example: `{"limb3":{"na":[83,148,99,17]}}` chambers the near elbow behind the shoulder at chest height without changing bone lengths. Omitting the field uses the original planar angles. Linear/smooth authoring keys interpolate the spatial angles, including to/from their planar fallback. Explicit projected IK targets and locks take precedence for the targeted limb. `smear[2].spatialPath` may store 13 projected release samples in rig units (relative to the origin; X forward, Y down) for the existing ribbon; this suppresses the obsolete planar raster smear. Use the live hitbox preset and rebake after changing a spatial strike. Use continuous unwrapped yaw for complete turns.
