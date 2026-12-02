# Motion Intelligence API — v1.14.5

Reusable authoring and verification for ChatGPT, Claude Code, and other coding agents. This is a draft-first extension of the existing Motion API, not a replacement for the live locomotion or physics engine. Tools cannot guarantee beautiful animation. Treat quantitative checks as feedback and examine native renders, not just pass counts.

## Quick start

- Requires Node.js (same version as the existing Motion API; Node 22 recommended).
- Run `tools/animation/START_INTELLIGENCE_WORKSHOP.bat`, then open http://127.0.0.1:8787/intelligence. The original Workshop links to it. The server only binds to localhost and refuses cross-origin requests.
- Claude Code: the project `.mcp.json` already registers `fighttab-motion`. Approve that local server when prompted. Both coding agents can instead use the following CLI. No AI API key or external inference service is needed for authoring and audit.
- GIF and orthographic trajectory export needs Python + Pillow (`python -m pip install Pillow`). Native PNG previews and JSON work with Node alone.

```sh
node tools/animation/intelligence-cli.cjs audit-all all-attacks.json
node tools/animation/intelligence-cli.cjs review 5L jab-review tools/animation/intelligence-examples/rejected-5L.json
node tools/animation/intelligence-cli.cjs action choreography_preset request.json
node tools/animation/motion-server.cjs catalog
```

`request.json` for the third command: `{"id":"5L"}`. `review` accepts either a move ID or a schema-2 recipe path, outputs two actual native-art GIFs, flagged-frame contact sheets, 3-view joint trajectories, source recipe and structured report. An optional baseline recipe plots its forward reach alongside the candidate. The source files are never overwritten. For a general recipe, inspect its intended motion and use explicit `intent` rather than assuming it is a punch.

## Eight new tools

All are exposed through the existing MCP server, `POST /<tool-name>` on localhost and CLI `action`. Existing deformation, hitbox, VFX, Motion API and isolated practice tools remain available.

| Tool | Input / behavior |
|---|---|
| `intelligence_catalog` | Empty object; schemas, motion families, units, thresholds. |
| `choreography_preset` | `{"id":"5L"}`; named phases and editable live recipe with bindings. All 39 melee moves supported. |
| `author_choreography` | `{"id":"5L","controls":{"chamber":8,"weightTransfer":4},"stageEdits":[{"stage":"guard","pose":{"lean":3},"radius":3}]}`; smooth bounded changes, rebaked draft collision and audit. |
| `solve_spatial_targets` | Recipe + targets (`limb`, inclusive `from`/`to`, absolute `at:[x,y,z]`, optional `pole:[x,y,z]`). Solve actual two-bone chain, report residual when unreachable. Optional `pelvisShift` in art pixels, ±6. |
| `inspect_motion` | Recipe + optional thresholds, intent, render flag, baseline, transitionIn/Out recipes. Structured reports with exact ticks, trajectories, joint velocity-change metrics, support and hitbox alignment. |
| `review_motion` | Recipe + optional uniform, ticks and intent. Actual native contact sheet with skeleton and collision overlay, both-uniform raster checks, summary of trajectory and flags. MCP returns PNG as image content. |
| `analyze_landmarks` | `{"reference":{...}}`; timestamped speed, bend angles and representative keyframes from 2D/3D annotations. |
| `retarget_reference` | Reference + optional move ID, duration and rootMotion; fixed-length draft with retargeted spatial segment directions, rebaked collision when move linked, and audit. |

### Choreography and biomechanics

The semantic controls layer onto actual authored poses; the new 3D IK tool is available for precise movement design. Use the appropriate family: punch, elbow/knee drive, kick, spin, rise, slide, landing (landing is also an existing deformation preset). A strike is an entire action, not a list of legal joint angles. For punches, review retraction of the elbow, extension of the fist, transfer of the body, and a single return to guard. For kicks, examine knee chamber, rotation, extension, re-chamber and support. Use pole targets to choose the elbow/knee side, and separate world foot targets for planting. Target solver respects fixed-length bones and bounded bend, reports unresolved reach, and is a geometric solver, not physical muscle simulation. It does not autonomously derive force, torque, gait or realistic balance. Existing 2D locks/targets must be removed or resolved before applying explicit spatial targets. Preserve ordinary locomotion and intentional artistic exaggeration.

### Inspect, review, revise

1. Extract a live draft or import a reference. Declare intent (`type`, `limb`, optional `singleStrike`, `contactTick`, `waive` array of advisory issue codes). Never use waivers to hide a regression.
2. Author stages, inspect physical and visual chains, solve targets and optionally use existing deformation tools. Compare with baseline. Inspect `frames[].world` and `.visual` in world units, X forward/Y up/Z depth. Joint positions are root-inclusive, `trajectory.forward` is root-relative.
3. Check repeat-strike flags, displacement, acceleration and jerk, bone lengths, hinge limits, overlap heuristics, support-slip, depth crossing, collision alignment and transition continuity against provided neighbor clips. Render both uniforms, watch native GIF at full speed and inspect flagged ticks and orthographic trajectories. The balance metric is a weighted center proxy, not force analysis; root motion in studio is not a live game recording. Depth and intersection checks are heuristics, not exact mesh occlusion validation. Raster occupancy can be occluded and therefore is advisory.
4. Fit/rebake attack/hurtboxes with the existing Hitbox Rig. Use isolated practice, inspect gameplay, and only integrate intentionally approved edits. Repeat. Keep all baseline regression fixtures; no global changes to rig or gameplay to silence a metric.

Default thresholds are visible in catalog. Repeated extension after an initial retreat of >=3 world units triggers a punch warning; non-punch reversals are review hints. Multi-hit attacks can declare different intent. Exact bone-length and detached-root errors cannot be waived. The six rejected v1.14.4 punch recipes are included as negative regression fixtures. `jab-landmarks.json` is a synthetic fixture derived from the actual rig, **not captured human motion**.

## Reference motion

Landmark JSON schema:

```json
{"schema":1,"fps":30,"frames":[{"joints":{"hip":[0,0,0],"shoulder":[0,10,0],"na.root":[0,9,3],"na.mid":[-4,9,5],"na.tip":[1,9,5],"fa.root":[0,9,-3],"fa.mid":[-3,5,-3],"fa.tip":[1,7,-3],"nl.root":[0,0,2],"nl.mid":[2,-8,2],"nl.tip":[0,-17,2],"fl.root":[0,0,-2],"fl.mid":[-2,-8,-2],"fl.tip":[-3,-17,-2]}}, {"joints":"repeat all joint names with next frame coordinates"}]}
```

The second frame above is illustrative shorthand, not valid input; use the provided complete `intelligence-examples/jab-landmarks.json` fixture. All vectors must have the same dimension (2 or 3); X forward, Y up, Z depth. A 2D reference does not invent depth. Pose model depth is an estimate, and hip-centered references cannot supply global root displacement. Retargeting keeps target segment lengths, uses direction, resamples timing, and requires human/AI inspection for contact and floor placement. Do not automatically publish retargeted animations.

### Optional real video pose extraction

Install `opencv-python` and `mediapipe` into a Python environment supported by those packages. Obtain a compatible Pose Landmarker `.task` model file from the official MediaPipe model distribution separately. The project does not download models or send video to an external service.

```sh
python tools/animation/reference-motion.py reference.mp4 reference.json --model pose_landmarker_full.task --seconds 3 --rate 30 --near right --facing 1
```

Use footage with clear whole-body framing. `--near` identifies the physical arm/leg on the near side, `--facing -1` reverses forward X, `--dimension 2` omits depth. Short interior low-confidence gaps interpolate; long and edge gaps fail with an explanation. The existing `analyze_reference` tool can also break down GIFs or grid sheets without estimating skeletons. The video extraction path is included but not end-to-end verified in the release environment (MediaPipe/model not installed). Manual JSON import, analysis, retargeting and synthetic fixture conversion were tested. A single camera cannot recover true 3D dynamics, weight or forces.

## Release scope

The live changes fix the six spatial punch recoveries: one continuous fixed-length return trajectory instead of re-exposing the legacy extended recovery key. Original active strike poses and gameplay attack rectangles remain identical. Baked attack hurtboxes follow the changed recovery. The new toolkit leaves the other attacks alone; batch inspector findings identify future candidates, not automatic changes.
