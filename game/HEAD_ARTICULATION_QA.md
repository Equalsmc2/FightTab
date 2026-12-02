# v1.13.3 — Head Articulation

Starting point: v1.13.2 Canary Silhouette Volume. Native artwork and palettes are unchanged. No new generated imagery.

## Implementation
- Independent fixed-length neck and head segments in the rig, with local `neckPitch` and `headPitch` channels. Neck bend adjusts the existing collar-to-chin attachment; head pitch rotates the native sprite about its established chin pivot. Pose-specific head seating is retained.
- Native rotation uses inverse nearest-neighbor sampling without antialiasing, fractional native-pixel placement, and the same rotated attachment transform for ribbons and hair sockets. The existing hair solver and cloth solver are unchanged. The archived low-resolution renderer keeps its old head art behavior.
- All live poses receive a local head policy, with specific accents for locomotion, jumps, landings, dashes, slides, climbing, watch revving, defense, hits and attack phases. An independent per-fighter acceleration spring supplies bounded recoil/lag; it is held on frozen and hitstop frames. Active and smear attack frames retain their fixed head accent, without an inertial offset.
- Existing gait keys, foot planting, attack poses, gameplay timing and limb angles have not been rewritten. `headPitch` and `neckPitch` are presentation metadata. There is no new hitbox or full 3D facial pitch artwork. Front/rear pitch is foreshortened.
- Motion API and native Motion Workshop accept and interpolate both angle channels, validate limits and expose head/neck joints in inspection. The older low-resolution Studio preview stays on the legacy rendering path. Both offline art labs regenerated from the current renderer.

## Verification
- 426/426 Node tests passed (full tests/*.test.cjs and tests/*.test.mjs suite). Includes new head length, inertial response/settling/freeze, native attack neck connectivity, clipping and API tests.
- Existing neutral artwork snapshot test was stale before this update; its expected hashes are taken from the untouched v1.13.2 archive, not the modified renderer. Original static head seating remains protected.
- Actual Chromium keyboard test reached all eight live run cels in both facings and uniforms, before and after; peak knee flexion unchanged (118.5 degrees).
- Simulation fingerprint regression passed. Core sim, fighter, moves, carry, hair physics and flag cloth files byte-identical to v1.13.2, as are editable and runtime Canary artwork files.
- Visual inspection of matching static head tilt poses in profile, three-quarter and opposite yaw.
- No Windows deployment, online multiplayer or full human combat playthrough performed.

## Handoff
Version metadata and uploader updated. Temporary raw motion renders from the preceding archive omitted to keep this handoff small. The Motion API, editable art, both workshops and tests remain present.
