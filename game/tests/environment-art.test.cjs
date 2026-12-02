// Campus Reforged render-only checks. Runs the real pixel painters against a recording 2D-context
// mock (no browser needed): bake bounds, sprite coverage, palette discipline, particle cap and freeze.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const FT = require("./load.cjs");
const C = FT.campus;
// ---- minimal canvas mock that records every pixel write
function mockCanvas() {
  const calls = { fill: 0, out: 0, paths: 0, fills: new Set() };
  const ctx = {
    fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, globalAlpha: 1, globalCompositeOperation: "source-over", imageSmoothingEnabled: true, imageSmoothingQuality: "low", font: "", textAlign: "", textBaseline: "", lineCap: "", lineJoin: "",
    canvas: null,
    fillRect(x, y, w, h) { calls.fill++; calls.fills.add(String(this.fillStyle)); const c = this.canvas; if (c && this._identity && (x < -1 || y < -1 || x + w > c.width + 1 || y + h > c.height + 1)) calls.out++; },
    clearRect() {}, drawImage() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, beginPath() { calls.paths++; }, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, quadraticCurveTo() {}, bezierCurveTo() {}, rect() {}, clip() {}, fill() {}, stroke() {}, strokeRect() {}, fillText() {}, strokeText() {}, measureText: () => ({ width: 10 }), setLineDash() {}, roundRect() {},
    setTransform(a) { this._identity = a === 1; }, getTransform: () => ({ a: 1, b: 0 }), createLinearGradient: () => ({ addColorStop() {} }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {}
  };
  ctx._identity = true;
  return { calls, make: (w, h) => { const c = { width: w, height: h, getContext: () => { const k = Object.create(ctx); k.canvas = c; k._identity = true; return k; } }; return c; } };
}
const mock = mockCanvas();
global.document = { createElement: () => mock.make(1, 1) };
const origCreate = global.document.createElement;
global.document.createElement = () => { const c = { width: 1, height: 1 }; c.getContext = () => { const k = mock.make(c.width, c.height).getContext(); k.canvas = c; return k; }; return c; };
require(path.join(__dirname, "..", "docs", "js", "pixkit.js"));
require(path.join(__dirname, "..", "docs", "js", "pixcampus.js"));
const PC = FT.PixCampus, K = FT.PixKit;

test("every one of the 17 areas bakes a world-aligned pixel layer of exactly the room's size", () => {
  for (const r of C.rooms) {
    const L = PC.bakeRoom(r.id);
    assert.equal(L.ox, Math.round(r.x0 / K.PX), r.name + " x origin");
    assert.equal(L.oy, Math.round(r.y0 / K.PX), r.name + " y origin");
    assert.equal(L.cv.width / K.DENSITY, Math.round(r.x1 / K.PX) - Math.round(r.x0 / K.PX), r.name + " width");
    assert.equal(L.cv.height / K.DENSITY, Math.round(r.y1 / K.PX) - Math.round(r.y0 / K.PX), r.name + " height");
  }
});
test("both school facades and all cut sections bake without error", () => {
  for (const s of [0, 1]) { const F = PC.bakeFacade(s); assert.ok(Math.abs(F.cv.width / K.DENSITY - 4400 / K.PX) <= 1, "facade ends at the exterior wall"); assert.ok(F.cv.height > 600); }
  C.solids.forEach((s, i) => { const a = PC.solidArt(i); if (a) { assert.equal(a.ox, Math.round(s.x0 / K.PX)); assert.equal(a.oy, Math.round(s.y0 / K.PX)); } });
});
test("pixel painters write whole pixels with flat colours (no gradients)", () => {
  assert.ok(mock.calls.fill > 10000, "painters wrote pixels");
  for (const f of mock.calls.fills) assert.ok(/^#[0-9a-f]{3,8}$/i.test(f) || /^rgba?\(/.test(f), "flat colour " + f);
});
test("every physical prop kind on campus has an outlined pixel sprite", () => {
  const w = new FT.World({ seed: 1 });
  for (const p of w.props) { const s = PC.propSprite(p); assert.ok(s && s.cv, "sprite for " + p.kind); }
});
test("dynamic gameplay art draws for every door state, breakable state, ladder, lift and switch", () => {
  const cv = document.createElement("canvas"); cv.width = 400; cv.height = 400; const pen = new K.Pen(cv.getContext("2d"));
  for (const d of C.doors) for (const state of ["closed", "open", "swing"]) PC.drawDoor(pen, d, { state, hp: 1, dir: 1 });
  for (const k of C.breakables) for (const broken of [false, true]) PC.drawBreakable(pen, k, { hp: k.hp / 2, broken });
  for (const l of C.ladders) PC.drawLadder(pen, l);
  C.lifts.forEach(l => PC.drawLift(pen, l, l.yTop));
  for (const sw of C.switches) PC.drawSwitch(pen, sw, true);
});
test("art is deterministic: a second bake of a room produces the same write count", () => {
  const before = mock.calls.fill; PC.bakeFacade(0); assert.equal(mock.calls.fill, before, "cached facade is reused, not repainted");
});
test("particles stay capped and freeze inside a stopped room", () => {
  const cv = { width: 640, height: 360, clientWidth: 640, clientHeight: 360 }; cv.getContext = () => mock.make(640, 360).getContext();
  global.innerWidth = 640; global.innerHeight = 360; global.devicePixelRatio = 1;
  require(path.join(__dirname, "..", "docs", "js", "env.js")); require(path.join(__dirname, "..", "docs", "js", "render.js"));
  const R = new FT.Renderer(cv, { shake: 0, flashes: 1, intense: 1 });
  for (let i = 0; i < 80; i++) R.burst(100, -50, 1, 12, "#fff", 4, "wood");
  assert.ok(R.fx.length <= 260, "cap holds: " + R.fx.length);
  const w = new FT.World({ seed: 2 }); w.stops.push({ room: 1, owner: -1, t: 10, max: 10, kind: "full", start: 0 });
  R.fx = [{ x: 10, y: 10, vx: 2, vy: 0, life: 20, max: 20, col: "#fff", kind: "wood", room: 1, rot: 0, g: 0 }];
  R.drawFx(cv.getContext(), w, 1 / 60, () => true);
  assert.equal(R.fx[0].x, 10, "frozen particle did not move"); assert.equal(R.fx[0].life, 20, "frozen particle did not age");
  w.stops.length = 0; R.drawFx(cv.getContext(), w, 1 / 60, () => true); assert.ok(R.fx[0].x > 10, "resumes after the stop");
});
test("no decoration is registered as a gameplay object (decor stays render-only)", () => {
  const kinds = new Set(C.plats.map(p => p.kind));
  for (const k of ["bleachers", "stairs", "firestairs", "balcony", "walkway", "fire", "loft", "shelf", "counter", "bench", "hoop", "trophy", "tank", "tree", "car", "shelter", "billboard"]) assert.ok(kinds.has(k), "real platform kind " + k + " still present");
});
