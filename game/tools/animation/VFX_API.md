# VFX API — development only

Start `START_MOTION_API.bat`, then open `http://127.0.0.1:8787/vfx`. The existing Motion Workshop has a link to the VFX editor. No changes are made to the live game.

The same schema-2 motion recipe accepts a `vfx` array, with each event containing `id`, `kind`, `tick`, `duration`, `anchor`, optional `[x,y]` offset and `params`. The shared timeline runs at 60 Hz; X points right, Y up, in rig art pixels. Pose keys, smears, hitboxes, particles, impact bursts, trails, screen effects, camera and sound are displayed together. The contact anchor uses the authored active hitbox center, not a confirmed gameplay hit. All effect tracks are deterministic, bounded and validated.

- `vfx_catalog`: exact parameters, defaults, ranges and anchors.
- `vfx_preset`: kick, slide, throw, time.
- `vfx_compile`: validate recipe, return tracks and audit.
- `vfx_render`: raw RGBA frames, PCM WAV and metadata.
- `vfx_preview`: actual PNG at a selected tick (MCP image response).

Use these via the existing local MCP or POST JSON to the corresponding loopback endpoint. CLI: `node tools/animation/vfx.cjs catalog`, `node tools/animation/vfx.cjs preset kick`, `node tools/animation/vfx.cjs render tools/animation/vfx-examples/kick.json out`; then `python tools/animation/vfx-preview.py out` (Pillow). The four example recipes, GIFs and WAVs are bundled. All sound cues are synthesized; no new commercial samples. Inspect the visual output, keep held cels intentional, and tune effects in context before explicitly implementing approved ones in the runtime. GIFs are silent.

## Surface Lab VIII — user's screen-effect research

The exact standalone source from the user's separate visual effects project is preserved at `surface-lab/Surface-Lab-VIII.html` and served at `/surface-lab`. It has 47 effects across eight categories, with interactive parameters. It is our reference library for screen effects, not a second game renderer. The VFX Workshop links to it: export the selected actual rig frame as PNG, open Surface Lab, and load the PNG using Image. Compare with the original and explore the desired effect. The lab's source is available to coding agents for porting individual algorithms.

The timeline compositor currently implements localized ripple, inversion and RGB split. The other Surface Lab effects are available in the standalone lab, not yet ported to the timeline or game. Stateful effects such as temporal and emergent simulations need explicit adaptation to match clocks, freeze, render scale, accessibility, and multiplayer performance; do not blindly load all effects into the game. Retain reduced-flash/effects/shake preferences. The compositor is a neutral review stage, not a live collision simulation. No automatic runtime integration or publication.
