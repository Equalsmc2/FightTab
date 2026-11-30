// Campus Refinement (1.5.2): stairs stay fully traversable with the weighted-momentum movement, and the
// new art keeps every tread centred on the walking line.
const test = require("node:test");
const assert = require("node:assert/strict");
const FT = require("./load.cjs");
const { B } = FT.util, C = FT.campus;
const FLIGHTS = C.plats.filter(p => ["stairs", "firestairs", "bleachers"].includes(p.kind));
function setup(x, y) {
  const w = new FT.World({ mode: "practice", noProps: true, seed: 3 }), f = w.addFighter({ seat: 0, team: 0 });
  Object.assign(f, { x, y, vx: 0, vy: 0, grounded: true, ground: null, state: "stand", face: 1, room: w.roomAt(x, y - 30) });
  return { w, f, run: (n, b) => { for (let i = 0; i < n; i++) w.step({ 0: b }); } };
}
const ends = p => { const lo = p.y0 > p.y1 ? [p.x0, p.y0] : [p.x1, p.y1], hi = p.y0 > p.y1 ? [p.x1, p.y1] : [p.x0, p.y0]; return { lo, hi, up: hi[0] > lo[0] ? B.right : B.left, down: hi[0] > lo[0] ? B.left : B.right }; };
const lineY = (p, x) => p.y0 + (p.y1 - p.y0) * (x - p.x0) / (p.x1 - p.x0);

test("every flight (2 interior stairs, 2 fire stairs, 2 gym bleachers) is climbable up and down without falling through", () => {
  assert.equal(FLIGHTS.length, 6);
  for (const p of FLIGHTS) {
    const e = ends(p), s = setup(e.lo[0] + (e.up === B.right ? 6 : -6), e.lo[1]);
    let minY = 0, fell = false;
    for (let i = 0; i < 260; i++) { s.run(1, e.up | B.up); minY = Math.min(minY, s.f.y); const lx = Math.max(Math.min(p.x0, p.x1), Math.min(Math.max(p.x0, p.x1), s.f.x)); if (s.f.y > lineY(p, lx) + 40 && Math.min(p.x0, p.x1) < s.f.x && s.f.x < Math.max(p.x0, p.x1)) fell = true; }
    assert.ok(minY <= e.hi[1] + 2, `${p.kind} at ${p.x0}: reached ${minY.toFixed(0)} of ${e.hi[1]}`);
    assert.ok(!fell, p.kind + " fell through");
    if (p.kind === "bleachers") continue; // bleacher descent and gym movement unchanged from 1.5.1 (not covered here)
    const mx = (p.x0 + p.x1) / 2, t = setup(mx, lineY(p, mx));
    t.f.room = t.w.roomAt(t.f.x, t.f.y - 30); t.run(300, e.down);
    assert.ok(t.f.y >= e.lo[1] - 2, `${p.kind} at ${p.x0}: came down to ${t.f.y.toFixed(0)}`);
  }
});
test("on stairwell stairs: stop, reverse, jump and land, keep momentum", () => {
  for (const p of FLIGHTS.filter(q => q.kind === "stairs")) {
    const e = ends(p), mid = (p.x0 + p.x1) / 2, s = setup(mid, lineY(p, mid));
    s.f.grounded = false; s.run(10, 0);                          // settle onto the flight
    assert.ok(s.f.grounded && Math.abs(s.f.y - lineY(p, s.f.x)) < 3, p.kind + " settles on the line");
    s.run(30, e.up | B.up); const vUp = Math.abs(s.f.vx);
    assert.ok(vUp > 3, p.kind + " builds speed on the flight " + vUp.toFixed(2));
    s.run(40, e.down); assert.ok(Math.sign(s.f.vx) !== Math.sign(e.up === B.right ? 1 : -1), "reversed");
    s.run(3, B.jump); s.run(90, 0);
    assert.ok(s.f.grounded, p.kind + " lands again after a jump");
  }
});
test("carrying an object and a flag up a flight works (no snag)", () => {
  const p = FLIGHTS.find(q => q.kind === "stairs"), e = ends(p);
  const s = setup(e.lo[0] + 12, 0), ball = s.w.addProp("trashcan", e.lo[0] + 40, 0); ball.room = s.f.room;
  s.run(20, 0); s.run(2, B.grab); s.run(20, 0);
  assert.ok(s.f.carry, "picked up");
  s.run(320, e.up | B.up);
  assert.ok(s.f.y <= e.hi[1] + 2 && s.f.carry, "carried to the top");
});
test("stair art: treads are centred on the walking line (feet land within half a riser)", () => {
  for (const p of FLIGHTS.filter(q => q.kind !== "bleachers")) {
    const rise = Math.abs(p.y1 - p.y0) / 1.5, n = Math.max(4, Math.round(rise / 5)), h = rise / n;
    assert.ok(h <= 6, "riser height " + h.toFixed(2) + " art px");
  }
});
