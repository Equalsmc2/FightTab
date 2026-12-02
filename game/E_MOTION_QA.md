# FightTab v1.12.0 — E Motion Candidate
Base: v1.11.0 After Practice, plus approved E modular sprite prototype. This is an incremental playable character candidate, not a complete campus/VFX overhaul.

## Changes
- Installed E-derived indexed art at the existing 0.75-world-unit native grid; legacy 1.5-unit renderer and its historical sprites retained.
- Four head orientations, small expression cels, two team palettes, jacket, skirt, sleeves, hands, legs, shoes, ribbon and dynamic lock artwork. Existing open palm retained. No new image generation; approved generated source is used as converted editable art.
- Refined visual hair rail curvature and tips only. Existing two independent eight-node hair chains, root anchors, solver, damping, freeze and update clock unchanged. No gameplay collider added or modified. Uniform cloth samples drive skirt sway, drop, spread and existing collar flap; cloth solver unchanged. Motion API previews now use the cloth solver as well as hair.
- No motion key, locomotion, simulation, hitbox, camera, moves, networking or Firebase change. No invented music/rhythm mechanics. Visual proportions remain those of the E prototype, constrained to original bone lengths; narrow stance remains a possible artwork improvement.

## Verification
- 401/401 Node tests passed: previous 398 plus three native-art tests (all 39 moves, contact/startup/smear/recovery samples, both palettes and facing inputs; expression alpha and grip parity; live hair and cloth rendering).
- Deterministic simulation fingerprint unchanged: db6a3c92-d543308a-425c9621.
- Chromium full-locomotion keyboard checks passed (second jump both facings, wall kick both facings, air-dash exit, vault, climb exit, slide jump, mantle, cart balance). Live uniform cloth browser check passed run/jump/slide for both facings/uniforms, finite solver output and no page errors. These browser tests inline the shipped scripts; separate clean-package smoke below.
- Actual Motion API run, slide-runtime, kick and throw sequences rendered with no audit errors/warnings. Artwork preview sheets visually inspected. No exhaustive visual inspection of every transitional frame, live internet multiplayer, Windows BAT execution or performance profiling.
- Environments, props, VFX/UI beyond character art, exhaustive visual refinement and hardware performance acceptance remain open. Preserve this checkpoint for continuation.
- Clean archive extraction and CRC verification passed. Direct file:// and loopback HTTP smoke attempts were blocked by Chromium's environment policy (ERR_BLOCKED_BY_ADMINISTRATOR); installed-script keyboard tests passed, but direct/Pages player launch remains unverified in this run.
