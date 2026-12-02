# FightTab 1.13.9 — Targeted Contact
Base: 1.13.8 Combat Hitboxes. Scope: 5M (interpreting M5), 8H (Launcher, including tick 10, listed twice), acH2 tick 7, ajM2 tick 6, liftPalm tick 5. Five distinct moves; corrected through their full active windows.

- 5M: more forward elbow and compact elbow-centered bounds; adjusted startup/retraction.
- 8H: forward/upward arm drive instead of leaning far back; smaller hand-centered launcher region.
- acH2: opened the hook, turned shoulder toward contact, removed oversized forward rectangle. Active forward edge now ~38.523 world units versus 58. Existing startup lunge speed 4 -> 7.3 world units/tick on ticks 1–6 to keep heavy auto-combo spacing; no change to general movement.
- ajM2: more forward elbow, compact bounds. Forward edge ~32.398 versus 48. Existing startup lunge 2.8 -> 4.5 on ticks 1–5 to preserve air medium chain. No vertical physics changes.
- liftPalm: distinct forward/upward palm pose and smaller contact bounds; preserve special prop knockback metadata.
- Existing fixed bone lengths, sprite art, locomotion, foot IK, head articulation and deformation renderer remain. Retained original manual hitbox data and editable binding definitions; rebuilt actual hit/hurt bake for all five moves. All other 34 moves and their compiled poses, bindings and collision data hash-identical to 1.13.8.
- No change to attack startup/active/recovery duration, damage, knockback or general physics. The two combo attack-specific lunges intentionally change actual motion during their startup.

Verification: complete 443-test suite passed; two additional targeted regressions passed separately (445 total). Six auto-combo routes passed mirrored tests. Original scripted simulation fingerprint checks passed (script does not establish total equivalence); browser inlined shipped-script harness passed actual keyboard jab, 5M, heavy, shoulder charge, whiff and trombone interactions. Visual before/after first-active pose sheet inspected. The other four revised moves were verified via deterministic authored frame rendering and automated simulation tests, not separate live keyboard captures of each. Windows deployment and online multiplayer not tested. No deployment.

Reproduce comparison: run `node tools/animation/combat-hitbox-review/render.cjs <before-dir>` from the 1.13.8 source, then `node tools/animation/target-contact-review/render.cjs <after-dir>` from this release; `python tools/animation/target-contact-review/compare.py <before-dir> <after-dir> <output.png>`. No new image generation.
