// Canary Reforged: animation coverage/timing and physical carrying.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const FT = require("./load.cjs");
for (const f of ["canary-art.js", "char-reforged.js", "canary-anim.js"]) require(path.join(__dirname, "..", "docs", "js", f));
const R = FT.CharReforged, A = FT.CanaryAnim, Cy = FT.Carry, prof = FT.fighters.canary, M = prof.moves;
const fighter = o => Object.assign({ x: 300, y: 0, vx: 0, vy: 0, face: 1, char: "canary", grounded: true, sf: 0, state: "stand" }, o);

// ------------------------------------------------------------------ animation
test("coverage: every move id and every fighter state has authored cels (no fallback pose)", () => {
  for (const id of Object.keys(M)) {
    assert.ok(A.A[M[id].anim], "authored timeline for " + id + " (" + M[id].anim + ")");
    for (let sf = 0; sf < M[id].s + M[id].a + M[id].r; sf++) assert.notEqual(A.celFor(fighter({ state: "attack", move: id, sf })).phase, "fallback", id + " sf " + sf);
  }
  const fs = require("fs"), src = ["fighter.js", "sim.js"].map(f => fs.readFileSync(path.join(__dirname, "..", "docs", "js", f), "utf8")).join("\n");
  const states = new Set([...src.matchAll(/setState\(\w+(?:\.\w+)?,\s*"(\w+)"/g)].map(m => m[1]));
  for (const s of states) assert.ok(A.STATES.includes(s), "state " + s + " is in the coverage manifest");
  for (const s of A.STATES) { if (s === "attack") continue; const c = A.celFor(fighter({ state: s, lasso: { phase: "fly" } }), {}); assert.ok(c && c.pose && c.name, "cel for " + s); }
});
test("contact cel is pinned to the real active window, smear is one tick on s-1, never early", () => {
  for (const id of Object.keys(M)) {
    const m = M[id];
    for (let sf = 0; sf < m.s + m.a + m.r; sf++) {
      const c = A.celFor(fighter({ state: "attack", move: id, sf }));
      if (sf >= m.s && sf < m.s + m.a) assert.equal(c.phase, "contact", id + " active tick " + sf);
      if (sf < m.s) assert.notEqual(c.phase, "contact", id + " contact shown early at " + sf);
      if (c.phase === "smear") assert.equal(sf, m.s - 1, id + " smear tick");
    }
  }
});
test("cel choice depends on simulation ticks only (hitstop/time stop freeze it; wall time does not)", () => {
  for (const id of ["5L", "5H", "jH", "8H"]) for (const sf of [0, 3, M[id].s, M[id].s + M[id].a + 2]) {
    const a = A.celFor(fighter({ state: "attack", move: id, sf }), { t: 0.1 }), b = A.celFor(fighter({ state: "attack", move: id, sf }), { t: 7.3 });
    assert.equal(a.pose, b.pose, id + " sf " + sf);
  }
});
test("bones never stretch: every authored pose and every IK solve keeps fixed segment lengths", () => {
  const all = [...Object.values(A.P), ...Object.values(A.SP), ...A.RUN_CYCLE, ...A.WALK_CYCLE];
  for (const s of Object.values(A.A)) { all.push(...s.a.map(x => x[0]), s.hit, ...s.ft.map(x => x[0])); if (s.sm) all.push(s.sm); }
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const p of all) {
    const s = R.skeleton(p);
    for (const l of [s.nl, s.fl]) { assert.ok(Math.abs(d(l.r, l.k) - R.BONE.thigh) < 1e-6); assert.ok(Math.abs(d(l.k, l.f) - R.BONE.shin) < 1e-6); }
    for (const a of [s.na, s.fa]) { assert.ok(Math.abs(d(a.r, a.e) - R.BONE.upper) < 1e-6); assert.ok(Math.abs(d(a.e, a.h) - R.BONE.fore) < 1e-6); }
  }
  assert.ok(all.length > 150, "authored pose count " + all.length);
  for (const t of [[8, 20], [3, 10], [-4, 25], [10, 31]]) { const ab = R.ikArm([0, 28], t), s = R.skeleton(Object.assign({}, A.P.ready, { na: ab })); assert.ok(Math.abs(d(s.na.r, s.na.e) - R.BONE.upper) < 1e-6); }
});
test("mirroring: facing left is the exact pixel mirror of facing right", () => {
  for (const id of ["5L", "5H", "2M"]) {
    const m = M[id], f = sf => fighter({ x: 300, state: "attack", move: id, sf: m.s });
    const r = R.draw(null, Object.assign(f(), { face: 1 }), {}), l = R.draw(null, Object.assign(f(), { face: -1 }), {});
    assert.ok(Math.abs((r.hand[0] - 300) + (l.hand[0] - 300)) <= 1.5, id + " hand mirrored");
    assert.equal(r.hand[1], l.hand[1]);
  }
});

// ------------------------------------------------------------------ carrying
const liftable = Object.keys(FT.KINDS).filter(k => FT.KINDS[k][5] && k !== "led" && k !== "debris");
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function held(kind, face, base, opts = {}) {
  const K = FT.KINDS[kind], p = { id: 9, kind, w: K[0], h: K[1], mass: K[2], ang: 0, x: 0, y: 0, carrier: 1 };
  const f = fighter(Object.assign({ id: 1, x: 300, face, carry: { type: "prop", id: 9, mass: p.mass } }, opts));
  const t = Cy.target(p, f); p.cdx = t.dx; p.cdy = t.dy; p.ang = t.ang; p.x = f.x + t.dx; p.y = f.y + t.dy;
  const w = { prop: id => id === 9 ? p : null, fighter: () => null };
  const pose = Cy.applyPose(Object.assign({}, base), f, w, {});
  return { p, f, pose, w };
}
test("carry profiles: every liftable kind has its own grip profile, a valid stance and differs from the ball", () => {
  assert.equal(liftable.length, 15);
  for (const k of liftable) {
    const pr = Cy.PROFILES[k]; assert.ok(pr && pr.grips.n, "profile for " + k); assert.ok(Cy.STANCE[pr.stance], k + " stance");
    assert.ok(pr.note && pr.note.length > 10, k + " documents its grip");
  }
  const ball = Cy.PROFILES.ball, can = Cy.PROFILES.trashcan;
  assert.ok(!ball.grips.f && can.grips.f, "ball is one-handed, trash can two-handed");
  assert.notEqual(ball.stance, can.stance); assert.equal(Cy.PROFILES.desk.stance, "heavy");
});
test("grips: hands land on the object's grip points in both facings, idle, walking and airborne (<= 2.5 world units)", () => {
  const bases = [A.P.ready, ...A.WALK_CYCLE, ...A.CARRY_RUN_CYCLE.slice(0, 4), A.P.apex];
  for (const k of liftable) for (const face of [1, -1]) for (const [bi, base] of bases.entries()) {
    const h = held(k, face, base, base === A.P.apex ? { state: "air", grounded: false } : {});
    const out = R.draw(null, h.f, { reforgedPose: h.pose, layer: "back" }), out2 = R.draw(null, h.f, { reforgedPose: h.pose, layer: "front" });
    const gn = Cy.gripWorld(h.p, "n", face); assert.ok(dist(out2.hand, gn) <= 2.5, `${k} near hand face ${face} pose ${bi}: ${dist(out2.hand, gn).toFixed(2)}`);
    const gf = Cy.gripWorld(h.p, "f", face); if (gf) assert.ok(dist(out.farHand, gf) <= 2.5, `${k} far hand face ${face} pose ${bi}: ${dist(out.farHand, gf).toFixed(2)}`);
  }
});
function world() { const w = new FT.World({ seed: 5, mode: "practice", noProps: true }); w.addFighter({ seat: 0, team: 0 }); w.addFighter({ seat: 1, team: 0 }); w.props.length = 0; return w; }
function place(w, f, x, room = 1) { Object.assign(f, { x, y: 0, vx: 0, vy: 0, grounded: true, state: "stand", sf: 0, room, face: 1 }); }
const idle = () => ({});
const bits = o => Object.entries(o || {}).reduce((b, [k, v]) => v ? b | FT.util.B[k] : b, 0);
function stepN(w, n, inp = idle) { for (let i = 0; i < n; i++) w.step(Object.fromEntries(w.fighters.map((f, k) => [f.seat, bits(inp(k, i))]))); }
function pickUp(w, f, kind, dx = 30) {
  const p = w.addProp(kind, f.x + dx, 0); p.room = f.room; stepN(w, 20);
  stepN(w, 2, k => k === 0 ? { grab: true } : {}); stepN(w, 10);
  return p;
}
test("pick-up eases the real object from where it lay into the grip (no teleport, same identity, one object)", () => {
  const w = world(), f = w.fighters[0]; place(w, f, 1600); w.fighters[1].x = 2200;
  const p = w.addProp("trashcan", 1630, 0); p.room = 1; stepN(w, 20);
  const count = w.props.length, id = p.id; let last = [p.x, p.y], maxJump = 0;
  for (let i = 0; i < 30; i++) { stepN(w, 1, k => k === 0 && i < 2 ? { grab: true } : {}); maxJump = Math.max(maxJump, dist([p.x, p.y], last)); last = [p.x, p.y]; }
  assert.equal(f.carry && f.carry.id, id, "carrying the same object"); assert.equal(w.props.length, count, "no duplicate prop");
  assert.ok(maxJump <= 9, "largest per-tick move " + maxJump.toFixed(2));
  const t = Cy.target(p, f); assert.ok(Math.abs(p.cdx - t.dx) < 0.01 && Math.abs(p.cdy - t.dy) < 0.01, "settled in the grip");
});
test("weight still governs movement exactly as before: ball 0.86, desk 0.66, ally 0.7 of run speed", () => {
  for (const [kind, mul] of [["ball", 0.86], ["desk", 0.66], ["ally", 0.7]]) {
    const w = world(), f = w.fighters[0], o = w.fighters[1]; place(w, f, 1500); place(w, o, 1530);
    if (kind === "ally") { f.carry = { type: "fighter", id: o.id }; o.heldBy = f.id; o.state = "carried"; }
    else { const p = w.addProp(kind, 1530, 0); p.room = 1; f.carry = { type: "prop", id: p.id, mass: p.mass }; p.carrier = f.id; }
    stepN(w, 40, k => k === 0 ? { right: true } : {});
    assert.ok(Math.abs(Math.abs(f.vx) - prof.run * mul) < 0.05, kind + " speed " + f.vx.toFixed(2));
  }
});
test("turning swings the object across the body over several ticks", () => {
  const w = world(), f = w.fighters[0]; place(w, f, 1700); w.fighters[1].x = 2200;
  const p = pickUp(w, f, "trashcan"); stepN(w, 20);
  const before = p.cdx; let mid = null;
  for (let i = 0; i < 6 && mid === null; i++) { stepN(w, 1, k => k === 0 ? { left: true } : {}); if (f.face === -1) mid = p.cdx; }
  assert.ok(mid !== null && mid > -before + 1, "not flipped instantly (" + before + " -> " + mid + ")"); stepN(w, 20, k => k === 0 ? { left: true } : {});
  assert.ok(Math.abs(p.cdx + before) < 0.5, "settles on the new side");
});
test("drop and throw release from the hands, clear of walls, and physics resumes once", () => {
  const w = world(), f = w.fighters[0]; place(w, f, 2340); w.fighters[1].x = 1700;   // facing the Hall/Stairwell wall door frame at 2400
  const p = pickUp(w, f, "desk", -30); stepN(w, 30);
  f.face = 1; stepN(w, 30, k => k === 0 ? { right: true } : {});
  FT.Fighter.dropCarry(w, f);
  assert.equal(p.carrier, 0); assert.equal(p.cdx, undefined);
  const out = []; assert.equal(w.blockers(p, p.x - p.w / 2, p.y - p.h, p.x + p.w / 2, p.y, out).filter(b => b.type !== "prop").length, 0, "released clear of the wall");
  stepN(w, 80); assert.ok(p.grounded, "falls and lands under normal physics");
  // throw
  w.fighters[1].x = 2250; place(w, f, 1700); const q = pickUp(w, f, "ball", 20); assert.equal(q.carrier, f.id, "picked the ball up (state " + f.state + ", carry " + JSON.stringify(f.carry) + ")"); stepN(w, 10); stepN(w, 1, k => k === 0 ? { grab: true } : {});
  assert.equal(q.carrier, 0); assert.ok(Math.abs(q.vx) > 3, "thrown with the existing mass-based speed");
});
test("ally piggyback: rider keeps agency (jump hops off), carrier KO drops what it carries", () => {
  const w = world(), f = w.fighters[0], o = w.fighters[1]; place(w, f, 1600); place(w, o, 1625);
  stepN(w, 2, k => k === 0 ? { grab: true } : {}); stepN(w, 10);
  assert.equal(f.carry && f.carry.type, "fighter"); assert.equal(o.state, "carried");
  const g = Cy.riderGrips(o, f); assert.ok(dist(g.n, [f.x, f.y - 30]) < 30, "carrier's hands reach the rider's knees");
  stepN(w, 2, k => k === 1 ? { jump: true } : {}); assert.equal(o.heldBy, 0); assert.equal(f.carry, null);
  o.x = 2300; stepN(w, 30); const p = pickUp(w, f, "chair"); assert.equal(p.carrier, f.id);
  FT.Fighter.ko(w, f, null); assert.equal(p.carrier, 0, "KO drops the object");
});
test("carried objects follow their carrier through doors into the next room", () => {
  const w = world(), f = w.fighters[0]; place(w, f, 2330); w.fighters[1].x = 1500;
  const p = pickUp(w, f, "can", 20); w.openDoor(FT.campus.doors.find(d => d.a === 1 && d.b === 3), f); w.doors.forEach(d => d.t = 400);
  stepN(w, 60, k => k === 0 ? { right: true } : {});
  assert.equal(f.room, 3); assert.equal(p.room, f.room);
});
test("carry placement is deterministic: two identical runs give identical object positions", () => {
  const run = () => { const w = world(), f = w.fighters[0]; place(w, f, 1600); w.fighters[1].x = 2200; const p = pickUp(w, f, "robot"); stepN(w, 50, (k, i) => k === 0 ? { right: i % 20 < 12, left: i % 20 >= 14, jump: i === 30 } : {}); return [p.x, p.y, p.ang, p.cdx, p.cdy].join(","); };
  assert.equal(run(), run());
});

test('climbing has eight distinct stepped cels, fixed 3D bone lengths, and reversible distance timing',()=>{
 const l=FT.campus.ladders[0],f=fighter({state:'climb',ladder:0,x:(l.x0+l.x1)/2,grounded:false});
 const seq=Array.from({length:8},(_,i)=>A.celFor({...f,y:l.y1-6-i*4.5-0.01},{}).pose);
 assert.equal(new Set(seq).size,8);
 const d=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(const p of seq){const s=R.skeleton(p);for(const k of ['nl','fl']){assert.ok(Math.abs(d(s[k].r,s[k].k)-R.BONE.thigh)<1e-6);assert.ok(Math.abs(d(s[k].k,s[k].f)-R.BONE.shin)<1e-6)}for(const k of ['na','fa']){assert.ok(Math.abs(d(s[k].r,s[k].e)-R.BONE.upper)<1e-6);assert.ok(Math.abs(d(s[k].e,s[k].h)-R.BONE.fore)<1e-6)}}
 for(let i=7;i>=0;i--)assert.equal(A.celFor({...f,y:l.y1-6-i*4.5-0.01,vy:3.6},{}).pose,seq[i]);
});
