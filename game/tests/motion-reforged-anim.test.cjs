// Motion Reforged (1.5.0) animation regressions.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const FT = require("./load.cjs");
for (const f of ["canary-art.js", "hair-physics.js", "char-reforged.js", "canary-anim.js"]) require(path.join(__dirname, "..", "docs", "js", f));
const A = FT.CanaryAnim, R = FT.CharReforged, AC = FT.AnimCore, B = FT.util.B, prof = FT.fighters.canary;
const F = o => Object.assign({ x: 300, y: 0, vx: 0, vy: 0, face: 1, char: "canary", grounded: true, sf: 0, state: "stand", w: 28, h: 72, held: 0, banner: -1 }, o);
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test("the animation core registry exposes Canary's data for reuse by future characters", () => {
  const def = AC.def({ char: "canary" });
  for (const k of ["pose", "celFor", "stepLength", "states", "moves", "pursuit", "cycles", "poses"]) assert.ok(def[k], "def." + k);
  for (const c of ["run", "jog", "walk", "rev", "shuffle", "climb"]) assert.equal(def.cycles[c].length, 8, c);
});
test("every reachable movement/traversal state has an authored cel that is not a placeholder fallback", () => {
  const cases = [
    ["stand accelerate", { vx: 2, held: B.right }, { phase: "start", moveT: 3, startDist: 0, dist: 10 }],
    ["run", { vx: 6, held: B.right }, { phase: "run", dist: 40 }], ["jog", { vx: 3, held: B.right }, { phase: "run", dist: 40 }],
    ["coast", { vx: 3 }, { phase: "coast", dist: 40 }], ["settle", { vx: 1.2 }, { phase: "coast" }],
    ["brake", { vx: 4, face: -1, held: B.left }, { phase: "brake", brakeFrac: 0.5 }], ["skid", { vx: 5, face: -1, held: B.left }, { phase: "brake", brakeFrac: 0.95 }],
    ["pivot", { vx: 0 }, { pivotT: 5 }], ["squat run", { state: "squat", vx: 5 }], ["short hop", { state: "air", grounded: false, vy: -8, jumpCut: true }, { jumpKind: "stand" }],
    ["running jump", { state: "air", grounded: false, vy: -9 }, { jumpKind: "run" }], ["dash jump", { state: "air", grounded: false, vy: -9 }, { jumpKind: "dash" }],
    ["apex", { state: "air", grounded: false, vy: 0 }], ["long fall", { state: "air", grounded: false, vy: 11 }], ["fast fall", { state: "air", grounded: false, vy: 15, fastFall: true }, { ffT: 6 }],
    ["double jump", { state: "air", grounded: false, vy: -10 }, { flipT: 13 }], ["air brake", { state: "air", grounded: false, vy: 2, vx: 4, held: B.left }],
    ["wall kick", { state: "air", grounded: false, wallLock: 11, wallSpent: 1 }], ["soft land", { state: "land", landSpeed: 5 }], ["hard land", { state: "land", landSpeed: 13, sf: 1 }],
    ["slide", { state: "slide", sf: 6, vx: 6 }], ["landroll", { state: "landroll", sf: 6 }], ["wall slide", { state: "wallslide", grounded: false }],
    ["ledge", { state: "ledge", sf: 5, grounded: false }], ["mantle", { state: "mantle", grounded: false }], ["vault", { state: "vault", sf: 5, grounded: false }],
    ["recover", { state: "recover", sf: 2, grounded: false }], ["netted", { state: "netted", netMash: 3 }], ["net cast", { state: "lasso", sf: 3 }],
    ["climb", { state: "climb", ladder: 0, grounded: false }], ["net traverse", { state: "climb", netClimb: 1, vx: 3, vy: 0, netTravel: 8, grounded: false }],
    ["launched", { state: "hit", grounded: false, vy: -10 }], ["spiked", { state: "hit", grounded: false, vy: 10 }]
  ];
  for (const [n, s, a] of cases) {
    const c = A.celFor(F(s), { anim: Object.assign({ dist: 0 }, a || {}) });
    assert.ok(c && c.pose && c.name && c.phase !== "fallback" && c.name !== "ready", n + " -> " + (c && c.name));
  }
  for (const s of ["slide", "vault", "wallslide", "ledge", "mantle", "landroll", "netted"]) assert.ok(A.STATES.includes(s));
});
test("all 96 new Motion Reforged poses keep fixed bone lengths, including leg IK and climb grips", () => {
  const poses = Object.values(A.M).concat(...Object.values(A.PURSUIT).map(s => [...s.a.map(x => x[0]), s.sm, s.hit, ...s.ft.map(x => x[0])]), A.JOG_CYCLE, A.REV_CYCLE, A.SHUFFLE_CYCLE);
  assert.ok(Object.keys(A.M).length >= 68);
  for (const p0 of poses) {
    const s = R.skeleton(R.preparePose(Object.assign({}, p0)));
    for (const l of [s.nl, s.fl]) { assert.ok(Math.abs(d(l.r, l.k) - R.BONE.thigh) < 1e-6); assert.ok(Math.abs(d(l.k, l.f) - R.BONE.shin) < 1e-6); }
    for (const a of [s.na, s.fa]) { assert.ok(Math.abs(d(a.r, a.e) - R.BONE.upper) < 1e-6); assert.ok(Math.abs(d(a.e, a.h) - R.BONE.fore) < 1e-6); }
  }
  for (const t of [[6, 2], [-6, 2], [2, 6]]) { const ab = R.ikLeg([0, 18], t), s = R.skeleton(Object.assign({}, A.P.ready, { nl: ab })); assert.ok(Math.abs(d(s.nl.r, s.nl.k) - R.BONE.thigh) < 1e-6); assert.ok(s.nl.k[0] > Math.min(0, t[0]) - 1, "knee bends forward"); }
});
test("approved E2 head art and the 41 approved cels are untouched (face, proportions, uniforms)", () => {
  const crypto = require("crypto");
  const h = crypto.createHash("sha256").update(JSON.stringify([FT.CanaryArt.HEADS, FT.CanaryArt.NECK, FT.CanaryArt.COLORS, FT.CanaryArt.UNIFORMS])).digest("hex");
  assert.equal(h, "222186f5fdf890c4a8319f4e3e5e71d85245a51f1130fe89f9832a8d6651edc7", "head grids, pivots, palette and uniforms identical to v1.4.2");
  assert.deepEqual(R.BONE, { thigh: 9.5, shin: 9.5, torso: 10, upper: 6.5, fore: 6, hipZ: 2.4, shZ: 3.6, neck: 1.5, head: 8 });
});
test("planted feet: during a held run cel the stance foot moves backwards with the ground, never forwards, and never snaps at cel changes", () => {
  for (const [name, cyc] of [["run", A.RUN_CYCLE], ["jog", A.JOG_CYCLE]]) {
    let last = null; const L = A.CYCLE_LEN[name];
    for (let dist = 0; dist < L; dist += 1) {
      const c = AC.cycle(dist, L, 8), leg = c.i < 4 ? "nl" : "fl";
      const p = A.celFor(F({ vx: name === "run" ? 6 : 3, held: B.right }), { anim: { phase: "run", dist } }).pose;
      const s = R.skeleton(R.preparePose(Object.assign({}, p)));
      const footWorld = s[leg].f[0] * 1.5 + dist;          // body moves +dist; foot in world
      // 1.4.2: the stance foot slid forward a full world unit per unit travelled; now at most 0.6 (IK is half-degree quantised).
      // Push-off cels (3, 7) are toe-off: the straight leg cannot extend further, so they are excluded.
      if (last && last.i === c.i && c.i % 4 !== 3) assert.ok(footWorld - last.w <= 0.7, `${name} cel ${c.i} foot slides forward ${(footWorld - last.w).toFixed(2)}`);
      if (last && last.i === c.i - 1 && c.i % 4 !== 0) assert.ok(Math.abs(footWorld - last.w) < 6.5, `${name} snap at cel ${c.i}: ${(footWorld - last.w).toFixed(2)}`);
      last = { i: c.i, w: footWorld };
    }
  }
});
test("braking draws her facing the travel direction (presentation only), then pivots and accelerates the other way", () => {
  const skid = A.pose(F({ vx: 5.5, face: -1, held: B.left }), { anim: { phase: "brake", brakeFrac: 0.95 } });
  assert.equal(skid.faceOverride, 1);
  assert.equal(A.celFor(F({ vx: 0.2, face: -1 }), { anim: { pivotT: 5 } }).name, "pivot");
  assert.ok(/push off|first step/.test(A.celFor(F({ vx: -1.5, face: -1, held: B.left }), { anim: { phase: "start", startDist: 0, dist: 3 } }).name));
  const carried = A.pose(F({ vx: 5, face: -1, held: B.left, carry: { type: "prop", id: 1 } }), { anim: { phase: "brake" } });
  assert.equal(carried.faceOverride, undefined, "carries keep the simulation facing so hands stay on the grips");
});
test("air dash cels follow the actual dash direction (8 ways, relative to facing)", () => {
  const n = (adx, ady, face = 1, back = false) => A.celFor(F({ state: "airdash", grounded: false, sf: 5, adx, ady, face, backDash: back }), {}).name;
  assert.equal(n(1, 0), "air dash forward"); assert.equal(n(0, -0.8), "air dash up"); assert.equal(n(0, 0.8), "air dash down");
  assert.equal(n(0.7, -0.56), "air dash up-forward"); assert.equal(n(0.7, 0.56), "air dash down-forward"); assert.equal(n(-1, 0, 1, true), "air backdash");
  assert.equal(n(-0.7, -0.56, -1), "air dash up-forward", "mirrored facing");
});
test("contact: wall-slide hands and foot touch the wall face, ledge hands sit on the real lip", () => {
  const f = F({ state: "wallslide", grounded: false, wallSide: 1, face: 1, x: 500, y: -60 });
  const p = R.preparePose(A.pose(f, { anim: {} })), s = R.skeleton(p), wallLocal = (f.w / 2 + 1) / 1.5;
  assert.ok(Math.abs(s.na.h[0] - (wallLocal - 0.5)) < 0.8, "near hand on wall " + s.na.h[0]); assert.ok(Math.abs(s.nl.f[0] - (wallLocal - 1)) < 0.8, "foot on wall " + s.nl.f[0]);
  const g = F({ state: "ledge", sf: 6, grounded: false, face: 1, x: 500, y: -40, ledge: { edge: 516, top: -80, side: 1 } });
  const q = R.preparePose(A.pose(g, { anim: { stateT: 0 } })), t = R.skeleton(q), lip = AC.toRig(g, [516, -80]);
  assert.ok(d(t.na.h, [lip[0] - 1, lip[1] + 0.5]) < 1, "near hand on lip"); assert.ok(d(t.fa.h, [lip[0] - 2.5, lip[1] + 0.5]) < 1, "far hand on lip");
});
test("climbing: rope hands stack on the line, net traverse alternates lateral reach, both keep bone lengths", () => {
  const w = { climbs: [{ kind: "rope", x0: 0, x1: 12, y0: -365, y1: 0 }] };
  const rope = A.pose(F({ state: "climb", ladder: 0, grounded: false, y: -100 }), { anim: {}, world: w });
  assert.ok(rope.climbGrip && rope.climbGrip.hz[0] < 2, "hands on the single rope");
  const a = A.pose(F({ state: "climb", netClimb: 1, vx: 3, vy: 0, netTravel: 0, grounded: false }), { anim: {} }), b = A.pose(F({ state: "climb", netClimb: 1, vx: 3, vy: 0, netTravel: 8, grounded: false }), { anim: {} });
  assert.notDeepEqual(a.climbGrip.hz, b.climbGrip.hz);
});
test("attack contact timing: the five pursuit hits show contact exactly on their active ticks", () => {
  for (const id of prof.pursuitRoute) {
    const m = prof.moves[id];
    for (let sf = 0; sf < m.s + m.a + m.r; sf++) {
      const c = A.celFor(F({ state: "attack", move: id, sf, grounded: id === "liftPalm" }), {});
      assert.equal(c.phase === "contact", sf >= m.s && sf < m.s + m.a, id + " tick " + sf);
      assert.ok(A.PURSUIT[id], "dedicated timeline " + id);
    }
  }
});
test("object throws differ by mass: a can is tossed one-handed, a desk is heaved", () => {
  const world = m => ({ props: [{ owner: 1, armed: 88, mass: m }] });
  const f = F({ id: 1, state: "attack", move: "5L", chain: ["throwprop"], sf: 3 });
  assert.equal(A.celFor(f, { anim: {}, world: world(0.8) }).name, "light toss");
  assert.equal(A.celFor(f, { anim: {}, world: world(5) }).name, "two-hand push throw");
  assert.equal(A.celFor(f, { anim: {}, world: world(18) }).name, "heavy heave");
});
test("counter phases are readable: drop, coil tell, 12-tick window, 12-tick whiff, settle", () => {
  const c = prof.specials.counter, at = sf => A.celFor(F({ state: "counter", sf }), {}).name;
  assert.equal(at(0), "counter drop"); assert.equal(at(c.s - 1), "counter coil (tell)");
  for (let t = c.s; t < c.s + c.w; t++) assert.equal(at(t), "counter window");
  assert.equal(at(c.s + c.w), "counter whiff"); assert.equal(at(c.s + c.w + c.r - 1), "counter settle");
});
test("motion context freezes with the fighter: no tracking while frozen or in hitstop leaves the cel unchanged", () => {
  const a = { dist: 30 }, f = F({ vx: 6, held: B.right });
  AC.track(a, f, 1 / 60); const before = JSON.stringify(A.pose(f, { anim: a }));
  // the renderer does not call track while f.frozen/hitstop; wall time alone never changes the cel
  assert.equal(JSON.stringify(A.pose(f, { anim: a, t: 99 })), before);
  const g = F({ state: "attack", move: "flightMeteor", sf: 7, grounded: false });
  assert.equal(A.celFor(g, { t: 0 }).pose, A.celFor(g, { t: 50 }).pose);
});
test("multiplayer consistency: a guest rebuilding the fighter from snapshot fields gets the identical pose", () => {
  const snapKeys = ["x", "y", "vx", "vy", "face", "state", "sf", "move", "grounded", "crouch", "jumps", "airDash", "fastFall", "chain", "ladder", "netClimb", "netTrap", "netMash", "netTravel", "backDash", "wallLock", "wallSpent", "landSpeed", "jumpCut", "adx", "ady", "lag", "held", "carry", "banner", "char", "w", "h"];
  const host = F({ state: "airdash", grounded: false, sf: 4, adx: 0.7, ady: -0.56, held: B.right | B.up, secretHostOnly: 5, ledge: undefined });
  const guest = Object.fromEntries(snapKeys.map(k => [k, host[k]]));
  for (const anim of [{}, { phase: "run", dist: 33 }]) assert.deepEqual(A.pose(guest, { anim }), A.pose(host, { anim }));
});
test("footsteps come from the drawn gait: two contacts per cycle, none while braking or airborne", () => {
  const def = AC.def({ char: "canary" });
  assert.equal(def.stepLength(F({ vx: 6 }), { phase: "run" }), A.CYCLE_LEN.run / 2);
  assert.equal(def.stepLength(F({ vx: 2 }), { phase: "start" }), A.CYCLE_LEN.jog / 2);
  assert.equal(def.stepLength(F({ vx: 5 }), { phase: "brake" }), 0);
  assert.equal(def.stepLength(F({ state: "air", vx: 5, grounded: false }), {}), 0);
  const a = { dist: 0 }; let steps = 0; const f = F({ vx: 6, held: B.right });
  for (let i = 0; i < 100; i++) { a.dist += 6; AC.track(a, f, 1 / 60); if (a.footstep) { steps++; a.footstep = false; } }
  assert.equal(steps, Math.floor(600 / (A.CYCLE_LEN.run / 2)));
});
