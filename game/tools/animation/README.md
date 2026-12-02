# FightTab Animation Studio

An offline, project-local authoring interface for humans and coding agents (ChatGPT, Claude Code, etc.). It uses **the actual** `docs/js/canary-anim.js` pose library, `char-reforged.js` 3D fixed-bone rig and integer pixel rasterizer, and `moves.js` frame data. No AI image generation, remote APIs, credentials, account, or paid service. This is not a separate sprite generator or gameplay engine.

## Start here

- Double-click `tools/animation/editor.html` from the extracted project. No web server is necessary in a normal browser that permits local scripts. If local file scripts are blocked, serve the project root with `python -m http.server 8765` and open `http://localhost:8765/tools/animation/editor.html`.
- For coding agents: use Node 18+ from the project root. The CLI has no npm dependencies. Python 3 + Pillow (`python -m pip install Pillow`) are optional, only for making GIFs/contact sheets.
- The editor has frame scrubbing, playback speed, existing attack extraction, startup/active/recovery display, optional active hitboxes, previous-frame onion skin, both uniforms, a numeric pose editor, key insertion/deletion, interpolation, JSON editing/import/export, and a frame audit.
- Changing the JSON text requires Apply JSON before playback/export. Save clip exports the current applied draft; Export frames exports sampled full poses, not a runtime patch. The editor never writes to `docs/`.

## Agent commands

Run these from the root:

```sh
node tools/animation/studio.cjs catalog
node tools/animation/studio.cjs pose ready
node tools/animation/studio.cjs extract 5H draft.json
node tools/animation/studio.cjs validate draft.json
node tools/animation/studio.cjs sample draft.json 12
node tools/animation/studio.cjs render draft.json review 0
python tools/animation/preview.py review --scale 4 --step 1
node tools/animation/studio.cjs export draft.json frames.json
```

`catalog` gives machine-readable live pose names, bone dimensions, face names, attack timing and hitboxes. `extract` reads the existing attack selection, including anticipation, smear, contact and recovery cels, into a clip. `validate` checks ordered ticks, known fields and timing, then actually renders each tick, reporting errors and canvas-edge warnings. `render` writes full-resolution RGBA frames + metadata; uniform `0` = Northfield, `1` = Suncrest. Preview creates a GIF and keyframe contact sheet. The GIF uses a rounded millisecond frame delay and loops for review. `export` writes full pose objects at 60 Hz, independent of base references. These drafts do not install themselves.

## Clip format (schema 1)

```json
{
  "schema": 1,
  "name": "Guard transition",
  "duration": 24,
  "loop": false,
  "keys": [
    {"tick": 0, "base": "ready", "ease": "smooth"},
    {"tick": 8, "base": "guard", "ease": "hold", "pose": {"lean": 5}},
    {"tick": 16, "base": "ready", "ease": "hold"}
  ]
}
```

- Ticks are 0-based at 60 Hz; duration 2–600 ticks; first key 0 and subsequent keys strictly increasing. Optional `move` must name an existing move and duration must equal its real startup+active+recovery. No damage/hitbox/timing changes are made by the studio.
- `base` is a pose from the live catalog; if omitted it starts from `ready`. `pose` overrides that base, not the previous key. `ease` governs the segment **leaving** the key. `hold` makes authored animation cels, `linear` and `smooth` interpolate numeric pose fields; discrete fields switch only at the next key. To turn through a full circle explicitly author yaw 0→360; angle interpolation is literal, not shortest-path. Loop interpolates from last key to first if the last key is not held.
- `y` is pelvis height, `lean` is torso pitch, `yaw` is body turn; angles in degrees. `nl`/`fl` are near/far leg `[hip angle, knee bend]`; `na`/`fa` are near/far arm `[shoulder angle, elbow bend]`. Zero points down; positive swings forward, knees generally negative, elbows positive. Fixed bone lengths; `ground:false` for airborne cels. `face`, `hd`, `tail`, `tailSwing`, `flare`, `point`, `flat`, `fit`, and smear fields are drawn by the actual renderer. `smear:["nl",[78,-65]]` describes the previous limb angle pair. Optional IK `reach`/`feet` targets use native rig coordinates (art pixels, positive Y up). Advanced flags are available via JSON; see `char-reforged.js` and live catalog. Use held cels for changes in IK/face/prop states.
- The preview is fixed origin, not a simulated trajectory. It uses the authored hair fallback rather than live dynamic hair and excludes gameplay camera, movement, particles, equipment attachments and time-stop. The hitbox overlay is a static local attack rectangle, not an actual collision test. Ground snapping is the same rig function as gameplay.

## Required workflow for AI-assisted animations

1. Read `AGENTS.md` in this directory and inspect `catalog`. Extract the current move or start from existing poses. Write a new draft under `tools/animation/drafts/` (create if needed).
2. Author distinct silhouettes, anticipation, contact, follow-through and recovery. Prefer stepped 2D animation over indiscriminate tweening; use smooth changes when helpful. Align the contact with actual active frames. Keep near/far limbs and facing correct.
3. Validate; render **both uniforms**; inspect the GIF and contact sheet, including the smear and contact frame. Fix art problems before integration. No image generation. Automated validation does not judge appeal, hit readability or performance.
4. Export full poses or copy the final authored key cels into `docs/js/canary-anim.js`'s move-specific spec. Preserve `celFor`'s special throw, pursuit, carry and traversal logic. Prefer using the current `attackCel` spec (`a`, `sm`, `hit`, `hold`, `ft`), not a new runtime engine. For a literal per-tick exported timeline, an explicitly reviewed move-specific branch in `celFor` may select the corresponding full pose by `f.sf` and return the normal phase/name. Never insert it ahead of throw overrides. Retain `pose()`'s normal carry and facial overlays. Do not edit move frame data unless separately requested. Example drafts are **not** installed in the game.
5. Test actual keyboard gameplay, both facing directions, hits, whiffs, hitstop, time stop and online snapshots as applicable. Review actual output; package only after acceptance. Do not publish without permission.

## Included examples

`guard-flourish.json`: smooth guard/idle loop; `air-feint.json`: stepped aerial feint with recovery; `turning-kick-study.json`: a new 36-tick attack draft with contact aligned to the 5H active window (12–15) and a one-tick smear at 11. `original-5H.json` is the extracted original for comparison. Preview GIFs and labelled contact sheets in `previews/` are rendered by FightTab itself. These are studies, not approved new combat moves. The base playable game is unchanged.

## v1.8.5 Motion API
See [MOTION_API.md](MOTION_API.md) for the newer AI-first schema-2 interface, local HTTP server, MCP server, CLI and keyframed slide/run/kick/throw examples. The browser editor above remains schema 1; use the new API for schema 2.

## v1.8.6 — Motion Workshop
See [WORKSHOP.md](WORKSHOP.md) for the new pose, smear and hitbox editors, reference analyzer, local browser workshop, API/MCP extensions and real-game isolated practice preview. The schema-1 editor remains available; new authoring should use the schema-2 Workshop.
