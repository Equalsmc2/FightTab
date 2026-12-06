# Agent fast path (1.19.16)
Read [AGENT_QUICKSTART.md](AGENT_QUICKSTART.md) for compact manifests, batched edits, native previews, exact diff crops and publish validation. The older APIs documented below remain available for advanced work.

# Environment Art Studio — local authoring API

Run `PLAY_FIGHTTAB.bat --art` (Node 18+ recommended) or open `art-studio.html` on the existing FightTab server. The linked Room Inspector renders actual hub/campus baked art, with a crop control, collision overlay and cache memory metrics. The editor works on native texels with multiple editable layers, pencil/eraser/fill/pick, undo/redo, palette, tile preview, composition sandbox and lighting preview. The mockup lighting and scene composition are authoring previews only, not a replacement for in-game lighting or a complete level editor.

## AI / developer workflow

Use local Node, no external API key or image generation. Read the editable library, export an asset, modify its pixels using the shared API, preview and inspect, import, then build. `tools/art/prop-library.json` is the canonical source; `docs/art-studio-library.json` and `docs/js/art-studio-assets.js` are generated. Do not edit `sim.js` or geometry to fit art. Prop sprites must preserve their native frame: round(w/1.5)*2 + 8 by round(h/1.5)*2 + 8. The 4-texel padding is retained from the existing renderer. `inspect` reports read-only gameplay dimensions, mass, material, health, liftability, blocking, restitution and friction. 

```
node tools/art/studio.cjs list
node tools/art/studio.cjs inspect trashcan
node tools/art/studio.cjs export trashcan trashcan.json
node tools/art/studio.cjs preview trashcan trashcan.svg
node tools/art/studio.cjs import trashcan trashcan.json
node tools/art/studio.cjs build
node --test tests/*.test.cjs
```

Example programmatic edit (from project root):

```js
const A = require('./tools/art/studio.cjs');
const fs = require('fs');
const a = A.load().trashcan;
const i = A.layer(a, 'Highlight adjustment');
A.line(a, 12, 22, 12, 48, '#b2bfc1', i);
fs.writeFileSync('trashcan.json', JSON.stringify(a));
fs.writeFileSync('trashcan.svg', A.svg(a));
```

API: create, validate, layer, pixel, rect, line, polygon, fill, flatten, stamp, pack, paint, copy, inspect, compose, svg. All coordinates in integer native texels. `null` erases pixels on the chosen layer. Each layer is a width*height array of hex RGB or null; visibility is optional. Composite preview JSON: `{ "w":320,"h":136,"background":"#c6bca8","items":[{"asset":"trashcan","x":12,"y":50}] }`. CLI `compose SCENE.json FILE.svg` writes an editable review image, not a runtime level. Runtime assets are baked once into the existing bounded cache. The author-props script is the original procedural authoring source; rerunning it overwrites the authored library, so do not rerun after custom edits unless intended.

## Scope

27 prop sprites (12 kinds including color/variant options) and two bedroom decorations. Special weapons, effects, physical layout and mechanics not changed. Room Inspector is read-only; scene composition does not automatically alter game geometry. Future work: full room authoring/export placement, perspective guide, parallax layers and art passes for the rest of the campus and town.

## Studio II — Art Direction
Open `art-direction.html` from the original editor. The three benchmark scenes use the real room renderer as a base, with editable visual overlays. Drag placements, select assets and layers, set integer coordinates/size/opacity, repeat materials, compare original, toggle scale grid and collision, export a room JSON or PNG. The trophy-case platform footprint is locked. Dynamic interaction signs and characters are not part of this baked-room editor preview.

```
node tools/art/art-direction.cjs list
node tools/art/art-direction.cjs export bedroom bedroom.json
node tools/art/art-direction.cjs asset-export wood wood.json
node tools/art/art-direction.cjs asset-import wood wood.json
node tools/art/art-direction.cjs import bedroom bedroom.json
node tools/art/art-direction.cjs audit
node tools/art/art-direction.cjs build
```
Canonical editable source: `tools/art/room-library.json`. Runtime packed output: `docs/js/room-art-assets.js`. Original source generator `author-rooms.cjs` is reproducible but overwrites custom edits. The shared API (`art-direction-core.js`) provides color ramps, Bézier raster strokes, selective outlines, pixel clusters, material masking, oblique projection and pixel diagnostics; room JSON stores decorative placements, lighting preset, separate background/detail/light/foreground layers and opacity. Scene coordinates are room-relative art pixels (1.5 world units; two native texels per art pixel). Use `asset-import` with an editable canvas exported by the sprite studio. Lighting is static baked decoration/tint, not a dynamic shadow engine. Foreground opacity is limited; existing gameplay geometry and props are never edited. The current room editor supports the three benchmark scenes, not arbitrary room topology. Parallax authoring, true occlusion/lighting simulation, automated full-campus capture and semantic art review are future work.

## Spatial Reforging (III)
`require('../../docs/js/spatial-art-core.js')` exposes `anchors(scene)`, `beam(anchor,y,slope)`, `spans(lo,hi,blocks)`, `prism(x,y,w,h,depth)`, `normalMap(heights,w,h)`, `shade(normal,light)`, `shadow(...)`, `validate(scene)`, and `clock(state,tick,frozen)`. Coordinates are room-local art units; 1 art unit = 1.5 gameplay units, 2 native texels. Scene `spatial` contains `floor`, `sunAngle`, `windows` (id, x,y,w,h,cols), `occluders` (x,y,w,h). Fixture sources derive directly from `light-fixture` detail placements. Set `depth` (0..16) only on solid `wall-print`, `calendar`, `notice` artwork; never physical trophy case or foreground. Export/import using the existing room CLI. Relief JSON is a normalized height array plus generated normals; preview authoring only. No changes to gameplay geometry, lighting renderer is a screen-space approximation. Use inspector and actual game screenshots before expanding; do not infer beauty or performance from test counts.

## 1.19.15 Spatial Construction
Each room can have a `volume` object with `floorDepth` (0..120), `windowDepth` (0..18), `furnitureDepth` (0..34), and up to six `columns` (`{x,y,w,h,depth}` in room-local art units, within bounds). Keep `spatial` source anchors intact. The projection helper returns distinct faces, and the runtime uses the same data as the room editor. Use the Spatial Architecture panel to change these properties or edit column JSON; Undo works for these edits. The camera test proxy is visualization only. Export/import and rebuild as before. No change to collision coordinates. See QA for scope and limits.
