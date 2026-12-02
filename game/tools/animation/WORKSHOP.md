# Motion Workshop — v1.8.6

This is a project-local extension to the v1.8.5 Motion API, not another animation engine. The playable game uses its existing animation library. Drafts are never installed automatically. No image generation, remote API, accounts or paid services.

## Launch

Node.js 18+ is required. From the project root run `node tools/animation/motion-server.cjs serve 8787`, or double-click `tools/animation/START_MOTION_API.bat`, and open **http://127.0.0.1:8787/workshop**. Leave the server running while editing; Ctrl+C stops it. The server binds to loopback only and rejects unexpected Host and Origin headers. Optional Python 3 + Pillow (`python -m pip install Pillow`) are used for reference analysis and GIF generation. Python's executable can be set via `FT_PYTHON` if needed.

## Authoring workflow

1. Choose a motion study or import a schema-2 JSON recipe. Extract existing attacks with the original Studio if needed. The new Workshop edits schema 2 directly.
2. Scrub to a key; drag the highlighted hand/foot endpoints to set a projected IK target, or edit hip height, lean, yaw, pose holds and independent root easing. Locked limbs remain planted; edit locks in JSON to release them. Use alternate yaw to inspect the same solved pose from another angle. The current rig has fixed-length bones and a single body yaw; this is not unrestricted 3D joint sculpting. Near-sideways targets use authored angles instead of IK. Set joint-angle pairs in the JSON when needed.
3. Apply expression/head/clothing adjustments to the current key. Hair remains independent of pose holds. There is no separate arbitrary layered blending engine; these are authored key-level controls.
4. Choose a limb and its previous/current angle pairs for a one-tick smear. Classic fan retains the old sweep; tapered ribbon offers width 1–8 art px, trail fraction .2–1, curve ±90° and light/cloth palettes. The actual game rasterizer draws the new style only when explicitly authored. Smears are presentation only, not additional attack hitboxes.
5. For real move-linked recipes, edit active hitbox rectangles in world units (X forward, Y down from feet). Draw a rectangle on the stage, then Add/Replace. Each rectangle refers to its original `source` hitbox index and can occupy a subset of the original active window. Damage, guard, knockback and other source metadata are retained. Deleting all boxes is allowed for a draft but produces a warning. Hurtboxes, startup/recovery duration and balance values are not edited here. Hitboxes can affect actual balance if the draft is approved, so test hit and whiff distances in both facings.
6. Import a GIF or a sprite sheet (specify rows, columns and frame duration). The analyzer outputs exact stored frame timings, pixel-change measurements, alpha bounds where transparency is available, and a contact sheet of candidate key frames. It does not automatically recognize anatomical poses or copy source artwork. Use the extracted visual reference to author your own poses. Max ~675 KiB via API, 120 frames, 30M decoded pixels.
7. Launch the isolated practice preview with a move-linked recipe. Click the game and press its normal attack input (L for the 5H example). This is the actual FightTab world, movement, renderer, hitstop, health, hair and collision code. The preview changes only the local practice page's pose hook and the move's active rectangles in memory. Its dummy is stationary; root movement remains game-authoritative. It supports existing moves, not arbitrary new locomotion clips. Changing the draft requires launching/refreshing the preview. The preview deliberately disables online play and settings persistence. The normal playable game and its move definitions are unaffected.
8. Export the editable draft and compiled poses, inspect both uniforms and actual gameplay, then manually integrate only an approved change. Never automatically write the preview data to live game code.

## AI interface (CLI / HTTP / MCP)

`node tools/animation/motion-server.cjs catalog` describes the base rig and workshop tools. The project `.mcp.json` registers the local stdio service for Claude Code and other compatible MCP clients. Use the same existing server and tools; no separate external service. New tool calls:

- `inspect_pose({recipe,tick,viewYaw?})`: real 3D and projected joint positions.
- `edit_key({recipe,tick,pose?,targets?,root?,ease?,rootEase?,clearTargets?,remove?})`: immutable key editing.
- `edit_smear({recipe,tick,limb,from?,to?,style?,remove?})`: actual swept raster shape. Optional style `{kind:"ribbon",width:4,trail:1,curve:12,palette:"light"}`.
- `edit_hitboxes({recipe,hitboxes})`: list of `{source,f0,f1,x0,y0,x1,y1}`, or null to restore originals.
- `workshop_compile({recipe})`: all per-tick poses, rig joints and active rectangles, original combat metadata, and audit.
- `analyze_reference({imageBase64,columns?,rows?,frameMs?})`: timing/change measurements and a PNG contact sheet returned as image content by MCP. Optional Python/Pillow.
- Existing `preview({recipe,uniform?,ticks?,overlay?})` now supports `overlay:"both"`, `"joints"`, or `"hitboxes"` for actual annotated rig PNGs. Existing `render` returns raw RGBA bytes and meta. `catalog`, `preset`, `compile`, `audit` remain available.

Use POST `/inspect_pose`, etc. on the loopback server. To call any named action from CLI, save the argument object in `request.json`, then run `node tools/animation/motion-server.cjs workshop edit_smear request.json`. Example: `{"recipe":{...},"tick":11,"limb":"nl","from":[65,-104],"to":[101,-27],"style":{"kind":"ribbon","width":4,"trail":1,"curve":12,"palette":"light"}}`. It returns a new recipe; preserve the original. For large files use `python tools/animation/reference.py source.gif output` (or `--columns 4 --rows 3 --frame-ms 80` for a sheet). This produces `output.json` and `output.png`.

## Examples and output review

`workshop-examples/workshop-kick.json` is an edited turning kick study (existing 5H timing, new chamber and hold, expression/flare edits, tapered ribbon and two frame-specific collision rectangles). The included GIFs demonstrate pose sculpting, keyframes/expression, smear, hitbox editing, reference analysis and real practice gameplay. Reference analysis uses the earlier FightTab kick GIF, not a supplied external reference. The practice GIFs are actual Chromium canvas frames cropped and slowed around contact for readability. Drafts are not installed in the normal game. Reproduce the still/animation demos with `node tools/animation/workshop-examples/build.cjs`, `python tools/animation/reference.py tools/animation/motion-previews/kick.gif tools/animation/workshop-examples/reference-breakdown`, and `python tools/animation/workshop-examples/gifs.py`. The first command regenerates intermediate raw data and frame metadata. To capture in-game samples use `python tests/capture-workshop-gameplay.py` with Playwright, Chromium and Pillow available. `python tests/browser-workshop.py` exercises editor controls; the test bridge is only for environments where Chromium local navigation is blocked.

Existing moves are not silently changed. For integration follow `MOTION_API.md`, preserve original overrides for grabs/throws and unrelated moves, review contact alignment, and test real keyboard gameplay. Keep the keyframe-first approach. Do not publish without permission.

## v1.9.3 bold authored smears
Ribbon styles accept optional `bold: true`, which extends the tapered limb sweep and adds a second pixel highlight. Default and legacy recipes are unchanged. Set it in the JSON draft or send it with `edit_smear` in the existing API. Reserve large widths for strong sweeping attacks. Review the actual rendered cel and keep it on the intended tick; it does not change collision or attack power.

## Pixel Rendering Lab (v1.13.0 tool extension)
Open the Pixel Rendering Lab link in the workshop header, or `tools/animation/pixel-render-lab/Pixel-Rendering-Lab.html` directly. Compare Original, Clean, Artistic and Motion on synchronized native-density samples, with both uniforms and a difference overlay. Experimental renderer changes are isolated to the tool. See its README for algorithms and limits.
