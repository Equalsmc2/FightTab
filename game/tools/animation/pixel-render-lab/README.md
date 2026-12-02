# Pixel Rendering Lab

Open `Pixel-Rendering-Lab.html` directly (all scripts are embedded), or launch the existing Motion Workshop and follow its **Pixel Rendering Lab** link. No external assets, libraries, account or image generation. In the local Motion API server it is available at `/pixel-render-lab`.

Choose Idle, Run, Slide or Heavy kick (5H), a team uniform, zoom, playback speed and facing. Pause/scrub for the same sample in all four modes. Face left mirrors the preview. Highlight differences marks changed opaque pixels magenta and removed pixels amber. Export saves the current four-panel comparison as PNG. The render-time readout is a local sample, not gameplay FPS.

## Modes
- **Original:** the actual native game rasterizer. The generated experimental copy reproduces the shipped output when this mode is chosen.
- **Clean:** source-symbol cleanup in fabric plates; three agreeing orthogonal neighbors from the same material are required. No alpha or face changes, no wholesale palette reduction.
- **Artistic:** Clean plus selective upper/left fabric outline changes using the existing local material palette, and upper skirt rim shading. Does not recolor the head or hair.
- **Motion:** four subpixel samples of the rotated fabric source; a 3-of-4 agreement is needed to override its center sample. No interpolation of palette colors, no temporal smoothing. This is an experimental spatial coverage rule, not a proven anti-flicker solution.

The lab calls the shipped pose library, distance-based animation tracker, and live hair and uniform cloth solvers for a controlled sequence, then passes the exact same sampled pose/physics data to each mode. It does not simulate a complete game or modify the normal renderer, hitboxes or movement. The source image conversion tool is not changed. The three experimental modes only operate on native fabric rasterization, not the environment, VFX or face plates.

## Rebuild and inspect
From the project root:
```
node tools/animation/pixel-render-lab/build.cjs
node tools/animation/pixel-render-lab/review.cjs review.raw
node --test tests/pixel-render-lab.test.cjs
```
`build.cjs` creates an experimental copy of the real renderer and a standalone HTML. If a later source update changes the patched code, it fails rather than silently applying a stale patch. The source remains in `build.cjs`, `lab-core.js` and `template.html`. Nothing is installed into `docs/`.

## Review outcome
The changes are subtle. Clean and Artistic keep the same alpha silhouette in the sampled sequences. Motion changes a few edge pixels, is more expensive, and has not demonstrated a consistent temporal stability improvement. Keep Original in the playable game pending further art and motion review.
