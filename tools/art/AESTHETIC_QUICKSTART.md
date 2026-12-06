# Aesthetic Intelligence — mandatory art workflow (1.19.17)

This is a deterministic diagnostic system, not a beauty predictor. Spend the saved context on art, not raw pixel arrays. No runtime dependencies or gameplay changes. Python 3 with `numpy`, `pillow`, `playwright`, Chromium; `node` 18+. Install once: `python -m pip install numpy pillow playwright` and `python -m playwright install chromium`. Set FT_ART_PYTHON and FT_ART_CHROMIUM if needed.

## Every artwork change (from root)

```sh
node tools/art/agent.cjs aesthetic-check
node tools/art/agent.cjs room bedroom
node tools/art/agent.cjs plan job.json
node tools/art/agent.cjs review-job job.json review/bedroom-v1
# Open full BEFORE and AFTER PNGs and inspect maps. Iterate job until good.
node tools/art/agent.cjs approve review/bedroom-v1/review.json "Explain actual artistic intent, composition and why each warning is addressed or intentional."
node tools/art/agent.cjs apply job.json --receipt review/bedroom-v1/review.json
node tools/art/agent.cjs aesthetic-check
node --test tests/*.test.cjs
```

`review-job` captures all affected room compositions and changed assets, including shared asset uses. Native resolution, actual cached room/dynamic/foreground renderer. Captures do not include live fighters or props in rooms, full gameplay, full lighting compositor or all camera positions. The existing preview command handles different ticks, crops and native sprites. Review full scenes before approving; compare multiple gameplay camera positions and full live combat when possible. Do not invent evidence or claim a visual check from a metric. A receipt is bound to source/result hashes, exact job bytes, style profiles and image bytes. Changes require fresh review. Publishing rejects invalid geometry, moving existing fixed window anchors, and invalid fixtures. Use a separate renderer change and tests if actual architecture needs to move. This restriction is not a physics change. Warnings are advisory and must receive a substantive review explanation, never blindly maximize scores. The agent cannot prove that someone visually inspected an image; the approval is an explicit attestation. This is a cooperative workflow guard, not a security sandbox. Direct editor exports/raw file edits remain possible but `aesthetic-check` flags source/output changes not published by the gate. For now restore the reviewed baseline and express edits as agent jobs before release; do not manually rebaseline or bypass. Publish one agent at a time. Keep review folders as project QA records. No arbitrary approval of unchanged dull artwork as beautiful.

## Color / shape authoring

```sh
node tools/art/agent.cjs ramp '{"hue":65,"chroma":0.14,"shadow":0.25,"highlight":0.94,"shift":55,"steps":6}'
node tools/art/agent.cjs relationships '["#30384f","#536b88","#e2edf0"]'
node tools/art/agent.cjs grade '["#947b5d","#bba184"]' '{"contrast":1.15,"chroma":1.25,"hueMix":0.15}'
node tools/art/agent.cjs guides 534 292
node tools/art/agent.cjs branches '{"x":16,"y":30,"length":12,"depth":4,"seed":5}'
```

JSON syntax shown is POSIX; on Windows put JSON in PowerShell single-quoted arguments or escape quotes appropriately. OKLab/OKLCH use gamut-mapped chroma, perceptual L, hue shifts, and explicit palette relationships. `palette.map` applies a map simultaneously to the specified layer (no accidental sequential replacement); `palette.grade` changes authored pixel colors only; `branches` draws seeded recursive branch segments using native pixel lines. All three are normal job ops with `library`, `key`, `layer`; `palette.map` takes `colors`, `palette.grade` takes `params`, `branches` takes `params` and `color`. Work on intentional material layers, not global indiscriminate saturation. Golden ratio and thirds are optional composition tools, never a beauty requirement. Branch geometry is a starting silhouette; refine into authored clusters.

## Inspect and calibrate

```sh
node tools/art/agent.cjs aesthetic room.png maps/
python tools/art/aesthetic.py room.png --against prior.png --maps maps/
python tools/art/aesthetic.py room.png --sprite transparent-fighter.png --at 100 130 --composite check.png
node tools/art/agent.cjs profile rcg-hall main-hall "River City Girls; publisher screenshots, cropped gameplay region" ref1.png ref2.png
node tools/art/agent.cjs profiles
node tools/art/agent.cjs prefer bedroom approved.png rejected.png "Actual user preference and reason"
```

Profiles contain measurements, provenance, image hashes and sample counts, not the source artwork. Import real local screenshots, ideally several comparable scenes, cropped to exclude HUD and letterboxing; keep equal native pixel scale, scene category and lighting where feasible. Reference metrics are descriptive ranges, not hard targets. Current-bedroom/hall/clubroom are baseline snapshots, excluded from target range comparisons. Reference candidates listed in style-profiles.json are not measured samples: external screenshot retrieval was unavailable during development. Preference calibration stores genuine preferred/rejected pairs and mean metric deltas, not trained models; do not infer preferences from artificial tests. Keep same framing/size for preference pairs. A one-sample range is weak evidence. No third-party artwork is embedded in game.

Diagnostics: robust lightness span (P90-P10), value standard deviation, perceptual chroma, 12-bin hue distribution, lightness entropy, edge density and local contrast, visual center proxy, 4x4 detail distribution, multiscale occupied edges, approximate box-counting slope, horizontal autocorrelation and isolated visible texel ratio. Maps are lossless grayscale, detail heatmap and optional proportion guides. Scale-sensitive metrics need comparable native scale; autocorrelation can also capture legitimate architecture, box dimension is not an objective fractal beauty rating, visual center is not eye tracking. Silhouette boundary contrast measures chosen sprite placement against underlying background, not actual moving fighter readability or full occlusion. Lighting geometry guards existing fixed anchors, not semantic recognition of every light source. Perspective/overlap checks remain existing geometry heuristics. Warnings use provisional thresholds, not calibrated quality scores. Evaluate lighting at multiple times with editor; review art in gameplay.

## Scope and priorities

Room authoring covers bedroom, main-hall, clubroom; prop authoring remains full existing catalog. Use compact reports during iteration, full images for composition. No art degradation to reduce token cost. No image generation. Do not modify prop stats, collision or gameplay for an art task. Additional standalone authoring commands and GUI remain available; this release integrates the gate into agent publication, not all browser exports. No actual model token savings or artistic improvement claimed by this tooling-only release.
