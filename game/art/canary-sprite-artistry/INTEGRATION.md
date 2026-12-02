# Integration (1.13.1)

1. Copy `drop-in/refined-assets.json` to `tools/art/canary-e/refined-assets.json`.
2. Run `node tools/art/canary-e/export-art.cjs`, or copy `drop-in/canary-art.js` to `docs/js/canary-art.js`. Both give the same result.
3. Optional: `node tools/art/canary-e/render-review.cjs <dir>` renders turnarounds and the run, slide, kick and throw clips.
4. Tests: `node --test tests/*.test.*` gives **420 of 422** with the new art. The two failures are pixel locks on the old E artwork, so any new art fails them:
   - `performance-neck.test.cjs` "directional artwork snapshots": SHA-256 of rendered frames. Regenerate the 8 hashes from the new art.
   - `pixel-restoration.test.cjs`: replays the 1.12.4 per-pixel edit log against E. Retire it, or rebase it on the new `refined-assets.json`.
   Everything else passes unchanged: the simulation fingerprint, hair and cloth solvers, the expression-silhouette and grip test, and head seating.
5. Editing: change the grids in `source/canary_parts.json` or `canary_heads.json` (or the construction scripts in `source/construction/`),
   merge them into `refined-assets.json` (`parts.*`, `plates.<view>.<expr>`), and export again. Each expression must keep the alpha silhouette of
   its `side` plate. The construction script enforces this.

`palm` is a new part entry. The renderer already reads `parts.palm`; before this release that grid was a constant in `canary-art.js`.
