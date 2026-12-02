# FightTab 1.14.6 — Volumetric Rig (experimental)
Base: recovered FightTab 1.14.5 Motion Intelligence archive, not an older build. User requested the previously proposed 2.5D volume experiments, benchmarks, quality safeguards and native before/after GIFs.

## Implementation
- Retain original rendering by default. In game Settings enable **Experimental spatial limb volumes (visual only)**. This is local, persisted presentation state and does not change hitboxes, movement, input, networking state, hair/cloth physics or attack recipes. Native full-character poses with explicit `limb3` channels can use the new path; planar locomotion, first contact cels and split carry layers use original rendering exactly.
- Native integer-raster depth buffer for textured closed cross-sections built from the painted sleeve, forearm, thigh, sock and shoe plates. Existing pigment ramps and actual art rows provide material. Physical segment orientation determines a material-space basis; depth-facing end caps retain a cross-section rather than flattening into a strip. The visual deformation hierarchy can change segment length/width downstream of physical joints. Hand art is still an indexed sprite with depth placement, not a fully articulated hand mesh.
- Compare volumes against approximate body/head/ordinary limb and skirt depth proxies. Existing silhouette and live skirt envelope retained. This is not a fully depth-rasterized body/hair mesh, not a perspective camera, not exact self-collision; complex occlusion can still need artist review. Shoe placement can differ slightly in chamber frames; preserve original renderer while reviewing. No new artwork or AI-generated imagery. Directional hand/boot art may still improve future iterations; no claim that all visual jank is solved.
- Volumetric Rig Workshop `/volume`, editable recipe JSON, move/technical benchmark selection, per-tick A/B native image, two orthographic joint views, alternate yaw, both uniforms, physical and projected lengths, visibility counts, JSON report. New read-only MCP/HTTP/CLI operations `volume_catalog`, `volume_preset`, `volume_review`. Existing Motion Intelligence tools remain available and remain the choreography authority.

## Verification
- 465/465 Node tests passed, including five new tests. All nine existing spatial attacks, 360-degree arm-orbit benchmark, both team palettes, camera alternate yaw, end-on closed cross-section, bounded silhouette area, exact contact/planar/split-layer parity, grip metadata and 3D physical bone parity. Runtime run/carry sample recipes 32/32 unchanged each. These are pose samples, not a full game scene recording.
- Chromium test with shipped scripts inlined: real Settings checkbox, keyboard jab in both facings with experimental mode active, no page errors. Local HTTP workshop selected roundhouse, scrubbed to tick eight, returned actual PNG and depth diagnostics. No Windows BAT execution or live multiplayer test. No sustained eight-fighter performance measurement; experimental mode remains opt-in. Browser used inline harness, not a direct deployed website test.
- Simulation fingerprint 44269cd6-2314a415-ddcb3b3b. Existing simulation, fighter, moves, collision bake, animation, physics, hair, cloth, art and input files byte-identical to 1.14.5. Version/edition bump follows existing multiplayer compatibility practice; all players need same release. No publication.
- Normal/4x slow-motion comparison GIFs generated from the actual native Motion API renderer using identical pose and secondary-motion timelines (not game recordings). Jab, roundhouse, aerial turning kick, flight spin, 360-degree technical orbit, athletic run and carry pose sample. Normal moves unchanged by construction; comparisons show a subtle visual improvement in depth-facing chambers, not a wholesale animation makeover. Contact sheets reviewed; there is no claim of exhaustive visual acceptance or guaranteed texture continuity for every pose.

## Reproduce
`node --test tests/*.test.cjs tests/*.test.mjs`
`python tests/browser-volume.py`
`node tools/animation/motion-server.cjs serve 8787` then http://127.0.0.1:8787/volume
`node tools/animation/volume-review.cjs REVIEW_DIR`
`python tools/animation/volume-review.py REVIEW_DIR GIF_DIR` (Pillow)
See tools/animation/VOLUMETRIC_RIG.md. Keep v1.14.5 art and motion unchanged as fallback.
