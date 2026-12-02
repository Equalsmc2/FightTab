# FightTab v1.13.1 — Directional Asset Cleanup
Baseline: v1.13.0 with Pixel Rendering Lab. Production renderer remains native indexed pixel art.

## Changes
- Four independently editable skirt fabric maps: front (original), profile, three-quarter and rear (new). They are chosen by the same native directional view as the torso/head and sampled within the existing leg-contact envelope. The silhouette continues to respond to simulated cloth and raised thighs; no replacement of the cloth solver.
- Reconstructed the hair crown behind the sampled bow pixels in the profile, quarter and rear head plates, including expression variants. Front head remains unchanged. Hair ribbon sprites are no longer drawn redundantly by the locks and by the head layer: visible ties are composited once at the original physics roots. Original head seat, face features, hair-chain coordinates and simulation retained.
- Removed the pale triangle from the native varsity-jacket cloth overlay. Replaced it with a short dark jacket-colored fold that responds to the original flap and drop values.
- Updated editable indexed JSON, native PNGs, asset change ledger and both restoration/rendering workshops. Retained older snapshots for comparison. The experimental filters remain workshop-only.
- Version and asset cache revision: 1.13.1-directional-assets. Uploader updated to validate the new archive. No publishing performed. All online clients should use matching versions.

## Validation
- 422/422 Node tests passed. New coverage: direction selection, ribbon draw counts/anchors and removal of the pale wedge; historical restoration changes replayed before the new asset ledger. Stance pixel snapshots intentionally updated for new art; separate head seat and continuous neck assertions retained. Pixel lab original mode again matches the production renderer; clean filter may legitimately be a no-op for clean artwork, with a synthetic speck-removal test added.
- Simulation fingerprint unchanged: db6a3c92-d543308a-425c9621. Locomotion, combat, animation and hair/cloth solver source files are unchanged from baseline.
- Actual Chromium keyboard running, jumping and sliding passed for both uniform/facing combinations. Browser harness uses in-memory HTML with real game scripts. Native renders reviewed for all four directions and representative motion. Existing 39-attack clipping coverage passes.
- Raw high-resolution concept image and historical no-filter experimental preview are not updated; the corrected assets are the live indexed sprites. The new skirt maps still warp inside the contact envelope rather than using a newly simulated fabric mesh.
- Live Internet multiplayer, Windows BAT execution and direct player-side file launch not tested.
