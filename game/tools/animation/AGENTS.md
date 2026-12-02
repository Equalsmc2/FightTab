## Motion Intelligence 2.0 (v1.14.7)
Read `MOTION_INTELLIGENCE_2.md`. Prefer `review_motion_complete` after drafting or solving any motion. Inspect real paired native images, both palettes, combined findings and actual playback; the geometric review hints are not artistic ground truth. Keep legacy tools, approved gameplay, artwork and default renderer unchanged.

## Volumetric Rig (1.14.6)
Use `VOLUMETRIC_RIG.md`, compare both renders and inspect GIFs; keep the original path default. The geometry is presentation only. Do not treat approximate occlusion or silhouette tests as an artistic guarantee.

# Animation instructions for coding agents

Use this studio for FightTab animation authoring instead of guessing angles in the game source. Read `README.md` here for the JSON contract, commands, and integration instructions. Run `node tools/animation/studio.cjs catalog` for the current rig, pose and move data. Draft → validate → render both uniforms → visually inspect GIF and contact sheet → revise → integrate only approved clips → test actual gameplay. Never mistake a passing render check for good animation. Do not use AI-generated imagery. Keep the existing pixel art, bone lengths, hitbox timings, damage, and movement intact unless explicitly asked. Do not publish. The editor and examples are offline development assets, not a new game mode. Explicitly distinguish rendered pose previews from in-game tests.

The v1.8.5 Motion API is the preferred authoring path. Read `MOTION_API.md`; the original schema-1 editor is still useful for extraction and legacy editing. Keyframe holds are the default, root motion is separate, and hair is simulated independently. Inspect the actual PNG/GIF before proposing integration.

The v1.8.6 Motion Workshop extends the same API. Read `WORKSHOP.md` first. Use `inspect_pose`, `edit_key`, `edit_smear`, `edit_hitboxes`, `workshop_compile`, `analyze_reference` and `preview` overlays. Verify move-linked drafts in real isolated practice; avoid live changes before approval.

## v1.8.8 VFX workflow
Read `tools/animation/VFX_API.md`. Use the shared 60 Hz effect timeline and actual VFX preview images for authored particles, impacts, trails, camera, screen and sound cues. Reuse the bundled Surface Lab VIII source (`tools/animation/surface-lab/Surface-Lab-VIII.html`) for future screen effects; do not recreate its algorithms needlessly. Preview first, port only requested effects, preserve accessibility and gameplay, and never claim a studio preview proves live gameplay.

## Motion Intelligence (v1.14.5)
Read `MOTION_INTELLIGENCE.md` before authoring attacks. For ChatGPT and Claude, use `choreography_preset`/`author_choreography` or `solve_spatial_targets`, then `inspect_motion` and `review_motion`. Always compare against the existing clip, review full-speed GIF and exact flagged ticks, inspect both palettes, and use the isolated practice preview before integrating. `node tools/animation/intelligence-cli.cjs audit-all report.json` inspects the entire melee library. Do not treat a heuristic warning as a proven defect, or waive technical errors. Use known rejected punch fixtures as negative controls. Never silently publish or change the established run, IK or local physics.

### v1.14.9 skirt clearance
See `SKIRT_CLEARANCE_QA.md` in the project root. Use Motion Intelligence `front-kick` / `front-kick-quarter` fixtures and inspect `secondary.skirt.coverage` and `volume.proximalLeaks` / `distalInFront` when editing spatial cloth; distinguish a legitimate foreground distal limb from proximal garment penetration. 479/479 regression tests passed. No gameplay changes; preserve optional volume setting.

## v1.15.0 — Spatial Garments
Latest checkpoint: `FightTab-1.15.0-Spatial-Garments.zip`. See `SPATIAL_GARMENTS_QA.md` for implementation, 481 passing regressions, browser verification and residual collision/stretch limitations. Spatial skirt now uses triangle-sampled full-leg constraints and midpoint sweep proxies, NOT exact continuous collision; fitted authored charcoal athletic shorts share the thigh and pelvis rig. Use `secondary.skirt.collision` and `coverage.visibleShorts` (relative to skirt), not the retired proximal mask leakage assertion. Preserve all approved combat recipes and the optional arm volume control. Check both forward-kick fixtures and 5H with actual native cels. Do not hide geometric residuals; improve the extreme-pose panel stretch and profile eight-player rendering next.
