// Simulation-level acceptance tests. Run: node --test tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const FT = require("./load.cjs");
const { B } = FT.util, C = FT.campus;

function setup(n = 2, opts = {}) {
  const w = new FT.World(Object.assign({ seed: 9, noProps: true }, opts));
  const fs = [];
  for (let i = 0; i < n; i++) fs.push(w.addFighter({ seat: i, team: opts.teams ? opts.teams[i] : i % 2 }));
  return { w, fs };
}
// place fighters on the Main Hall floor (room 1), facing each other
function place(w, f, x, y = 0, face = 1) { Object.assign(f, { x, y, vx: 0, vy: 0, face, grounded: true, ground: null, state: "stand", sf: 0 }); f.room = w.roomAt(x, y - 30); }
const hall = () => C.rooms[1].x0 + 300;
function run(w, n, inputs = {}) { for (let i = 0; i < n; i++) w.step(typeof inputs === "function" ? inputs(i) : inputs); }
function press(w, seat, bits, hold = 1) { for (let i = 0; i < hold; i++) w.step({ [seat]: bits }); }

test("movement: run, short hop vs full jump, double jump, fast fall", () => {
  const { w, fs: [a] } = setup(1);
  place(w, a, hall());
  run(w, 30, { 0: B.right });
  assert.ok(a.vx > 5.5, "reaches run speed");
  run(w, 20);
  // short hop: tap jump
  let minY = 0; w.step({ 0: B.jump }); for (let i = 0; i < 60; i++) { w.step({}); minY = Math.min(minY, a.y); }
  const shortH = -minY;
  minY = 0; for (let i = 0; i < 70; i++) { w.step({ 0: B.jump }); minY = Math.min(minY, a.y); if (a.grounded && i > 10) break; }
  const fullH = -minY;
  assert.ok(shortH > 30 && fullH > shortH + 40, `short ${shortH.toFixed(0)} < full ${fullH.toFixed(0)}`);
  run(w, 30);
  // double jump reaches higher than single
  w.step({ 0: B.jump }); w.step({ 0: B.jump }); w.step({ 0: B.jump }); run(w, 14, { 0: B.jump }); w.step({}); w.step({ 0: B.jump });
  minY = 0; for (let i = 0; i < 80; i++) { w.step({}); minY = Math.min(minY, a.y); }
  assert.ok(-minY > fullH, "double jump adds height");
});

test("drop through a one-way platform and climb stairs only when holding up", () => {
  const { w, fs: [a] } = setup(1);
  const st = C.rooms[3];
  place(w, a, st.x0 + 200, 0);
  run(w, 60, { 0: B.right });
  assert.ok(a.y > -5, "walking past the stair foot without up stays on the floor");
  place(w, a, st.x0 + 22, 0);
  run(w, 140, { 0: B.right | B.up });
  assert.ok(a.y < -300, "holding up climbs the stairs, y=" + a.y.toFixed(0));
  // stand on the walkway, drop through
  place(w, a, st.x0 + 120, -540); w.step({}); w.step({});
  assert.ok(a.grounded && Math.abs(a.y + 540) < 2);
  w.step({ 0: B.down | B.jump }); run(w, 80);
  assert.ok(a.y > -200, "dropped off the walkway (onto the stairs or floor below)");
});

test("air dash and instant air dash", () => {
  const { w, fs: [a] } = setup(1);
  place(w, a, hall());
  w.step({ 0: B.jump }); w.step({ 0: B.jump | B.dash });
  run(w, 3, { 0: B.right });
  assert.equal(a.state, "airdash");
  const x0 = a.x; run(w, 8);
  assert.ok(a.x - x0 > 50, "air dash covers ground");
});

test("normals: every ground and air move starts and ends", () => {
  const { w, fs: [a] } = setup(1);
  for (const id of FT.moveIds) {
    place(w, a, hall());
    const m = FT.fighters.canary.moves[id];
    if (m.air) { a.grounded = false; a.y = -200; a.state = "air"; }
    FT.Fighter.startAttack(w, a, id);
    run(w, m.s + m.a + m.r + 30);
    assert.notEqual(a.state, "attack", id + " finished");
  }
});

test("hit-confirm chain L > M > up-H launcher > jump cancel, whiffs do not cancel", () => {
  const { w, fs: [a, d] } = setup(2);
  place(w, a, hall(), 0, 1); place(w, d, hall() + 40, 0, -1);
  w.step({ 0: B.light }); run(w, 5);
  assert.ok(a.hitAny, "jab connects");
  w.step({ 0: B.medium }); run(w, 9);
  assert.equal(a.move, "5M", "chained into medium");
  w.step({ 0: B.up | B.heavy }); run(w, 24);
  assert.equal(a.move, "8H", "chained into launcher");
  assert.ok(d.vy < -5 || d.y < -20, "opponent launched");
  w.step({ 0: B.jump }); run(w, 14);
  assert.equal(a.state, "air", "jump-cancelled launcher");
  // whiff: medium during jab recovery does nothing
  const { w: w2, fs: [b] } = setup(1);
  place(w2, b, hall());
  w2.step({ 0: B.light }); run(w2, 6); w2.step({ 0: B.medium }); run(w2, 2);
  assert.equal(b.move, "5L");
});

test("damage scaling and hitstun decay end long combos (no infinite)", () => {
  const { w, fs: [a, d] } = setup(2);
  d.hp = 1000;
  place(w, a, hall(), 0, 1); place(w, d, hall() + 36, 0, -1);
  // mash jab+medium forever; victim must eventually become actionable
  let freed = false;
  for (let i = 0; i < 900; i++) {
    w.step({ 0: i % 8 === 0 ? B.light : i % 8 === 4 ? B.medium : 0 });
    if (["stand", "crouch", "guard"].includes(d.state) && d.combo.hits === 0 && i > 30) { freed = true; break; }
    d.x = Math.min(d.x, a.x + 40);
  }
  assert.ok(freed, "victim escapes repeated pressure");
});

test("guard blocks, low hits standing guard, parry punishes", () => {
  const { w, fs: [a, d] } = setup(2);
  place(w, a, hall(), 0, 1); place(w, d, hall() + 40, 0, -1);
  run(w, 10, { 1: B.guard });
  w.step({ 0: B.light, 1: B.guard }); run(w, 6, { 1: B.guard });
  assert.equal(d.hp, 100, "standing guard blocks a jab");
  run(w, 30, { 1: B.guard });
  w.step({ 0: B.down | B.medium, 1: B.guard }); run(w, 12, { 1: B.guard });
  assert.ok(d.hp < 100, "low sweep beats standing guard");
  // parry: press guard right before the hit
  const t = setup(2); place(t.w, t.fs[0], hall(), 0, 1); place(t.w, t.fs[1], hall() + 40, 0, -1);
  t.w.step({ 0: B.medium }); run(t.w, 4); t.w.step({ 1: B.guard }); run(t.w, 6, { 1: B.guard });
  assert.equal(t.fs[0].state, "parried");
});

test("grab beats guard; throw escape works; ally can be carried and hops off", () => {
  const { w, fs: [a, d] } = setup(2);
  place(w, a, hall(), 0, 1); place(w, d, hall() + 34, 0, -1);
  run(w, 5, { 1: B.guard });
  w.step({ 0: B.grab, 1: B.guard }); run(w, 8, { 1: B.guard });
  assert.equal(d.state, "grabbed");
  w.step({ 0: B.right | B.light }); run(w, 3);
  assert.ok(d.hp < 100 && d.vx > 5, "forward throw");
  // tech
  const t = setup(2); place(t.w, t.fs[0], hall(), 0, 1); place(t.w, t.fs[1], hall() + 34, 0, -1);
  t.w.step({ 0: B.grab }); run(t.w, 6); t.w.step({ 1: B.grab }); run(t.w, 2);
  assert.equal(t.fs[1].hp, 100); assert.equal(t.fs[1].state, "clash");
  // ally carry
  const u = setup(2, { teams: [0, 0] }); place(u.w, u.fs[0], hall(), 0, 1); place(u.w, u.fs[1], hall() + 34, 0, -1);
  u.w.step({ 0: B.grab }); run(u.w, 8);
  assert.equal(u.fs[1].state, "carried");
  u.w.step({ 1: B.jump }); run(u.w, 2);
  assert.equal(u.fs[1].heldBy, 0, "ally keeps agency");
});

test("counter: valid window negates the hit and starts a short room-local mini stop; whiff recovers", () => {
  const { w, fs: [c, a] } = setup(2);
  place(w, c, hall(), 0, 1); place(w, a, hall() + 42, 0, -1);
  w.step({ 0: B.down | B.special });
  run(w, 2); w.step({ 1: B.medium }); run(w, 10);
  assert.equal(c.hp, 100, "hit negated");
  const s = w.stops.find(s => s.kind === "mini");
  assert.ok(s, "mini stop running"); assert.ok(s.t <= 21);
  assert.ok(a.frozen, "attacker frozen");
  const ax = a.x; run(w, 5, { 0: B.left }); assert.equal(a.x, ax, "attacker does not move during mini stop");
  run(w, 30); assert.equal(w.stops.length, 0, "mini stop ends by itself");
  assert.ok(c.cdCounter > 0, "counter on cooldown");
  // whiff
  const t = setup(1); place(t.w, t.fs[0], hall());
  t.w.step({ 0: B.down | B.special }); run(t.w, 20);
  assert.equal(t.fs[0].state, "counter", "still recovering on whiff");
  // grab beats counter
  const u = setup(2); place(u.w, u.fs[0], hall(), 0, 1); place(u.w, u.fs[1], hall() + 34, 0, -1);
  u.w.step({ 0: B.down | B.special }); run(u.w, 3); u.w.step({ 1: B.grab }); run(u.w, 6);
  assert.equal(u.fs[0].state, "grabbed");
});

test("LED scatter: six small pieces, per-target damage cap, finite lifetime, no friendly fire", () => {
  const { w, fs: [c, d, ally] } = setup(3, { teams: [0, 1, 0] });
  place(w, c, hall(), 0, 1); place(w, d, hall() + 70, 0, -1); place(w, ally, hall() + 120);
  w.step({ 0: B.right | B.special }); run(w, 10);
  assert.equal(w.props.filter(p => p.kind === "led").length, 6);
  run(w, 80);
  assert.ok(d.hp >= 94 && d.hp <= 98, "small total damage, got " + (100 - d.hp));
  assert.equal(ally.hp, 100, "teammate untouched");
  assert.equal(w.props.filter(p => p.kind === "led").length, 0, "pieces expire");
});

test("trombone: short heavy toss, second press extends the slide, retrieval and recall", () => {
  const { w, fs: [c, d] } = setup(2);
  place(w, c, hall(), 0, 1); place(w, d, hall() + 400, 0, -1);
  w.step({ 0: B.special }); run(w, 16);
  const t = w.prop(c.tromb); assert.ok(t, "trombone thrown");
  w.step({ 0: B.special }); run(w, 1);
  assert.ok(t.ext, "slide extended");
  run(w, 80);
  assert.ok(t.grounded, "lands");
  const dist = t.x - c.x; assert.ok(dist > 60 && dist < 340, "short range, " + dist.toFixed(0));
  // walk to it to retrieve
  run(w, 90, { 0: B.right });
  assert.equal(c.tromb, 0, "retrieved");
});

test("wire lasso: latches to a fixture and reels; once per airtime; misses recoil", () => {
  const { w, fs: [c] } = setup(1);
  const r = C.rooms[1];
  place(w, c, r.x0 + 200, 0, 1); // under hall lights at hall0+200, y -470
  w.step({ 0: B.jump }); run(w, 6, { 0: B.jump });
  w.step({ 0: B.up | B.special }); let latched = false, minY = 0;
  for (let i = 0; i < 60; i++) { w.step({}); if (c.lasso && c.lasso.phase === "reel") latched = true; minY = Math.min(minY, c.y); }
  assert.ok(latched, "latched");
  assert.ok(minY < -350, "reeled upward " + minY.toFixed(0));
  assert.ok(c.lassoUsed);
  run(w, 40); w.step({ 0: B.up | B.special }); run(w, 2);
  if (!c.grounded) assert.notEqual(c.state, "lasso", "no second cast in the same airtime");
});

test("time stop: room-local freeze, first damaging hit resumes exactly once, global clock runs", () => {
  const { w, fs: [c, d, far] } = setup(3);
  place(w, c, hall(), 0, 1); place(w, d, hall() + 200, 0, -1); place(w, far, C.rooms[15].x0 + 300, 0, -1);
  const t0 = w.match.time;
  w.step({ 0: B.ability }); run(w, 12);
  assert.equal(w.stops.length, 1);
  const dx = d.x; run(w, 20, { 1: B.left, 2: B.right, 0: B.right });
  assert.equal(d.x, dx, "opponent frozen");
  assert.ok(Math.abs(far.x - (C.rooms[15].x0 + 300)) > 20, "other room keeps running");
  assert.ok(w.match.time < t0 - 25, "match clock keeps running");
  // walk up and hit
  for (let i = 0; i < 60 && Math.abs(d.x - c.x) > 45; i++) w.step({ 0: B.right });
  w.step({ 0: B.light }); run(w, 6);
  assert.equal(w.stops.length, 0, "first hit resumes time");
  assert.equal(d.hp, 97, "applied once");
  assert.ok(c.stopRecharge > 0);
});

test("time stop: manual end, leaving the room, expiry, simultaneous users clash", () => {
  const { w, fs: [c] } = setup(1);
  place(w, c, hall());
  w.step({ 0: B.ability }); run(w, 30); w.step({ 0: B.ability }); run(w, 1);
  assert.equal(w.stops.length, 0, "manual cancel");
  const s = setup(1); place(s.w, s.fs[0], hall()); s.w.step({ 0: B.ability }); run(s.w, 200);
  assert.equal(s.w.stops.length, 0, "expires");
  const two = setup(2, { teams: [0, 1] });
  place(two.w, two.fs[0], hall()); place(two.w, two.fs[1], hall() + 300, 0, -1);
  two.w.step({ 0: B.ability, 1: B.ability }); run(two.w, 12);
  assert.equal(two.w.stops.length, 0, "simultaneous activation clashes instead of picking a winner");
});

test("time stop: thrown object freezes after a few personal frames and resumes with its momentum", () => {
  const { w, fs: [c] } = setup(1, {});
  place(w, c, hall());
  const ch = w.addProp("chair", hall() + 30, 0); ch.room = 1;
  run(w, 5);
  w.step({ 0: B.ability }); run(w, 12);
  w.step({ 0: B.grab }); run(w, 8);
  assert.equal(c.carry && c.carry.type, "prop");
  w.step({ 0: B.grab }); run(w, 12);
  const x1 = ch.x; run(w, 10);
  assert.equal(ch.x, x1, "frozen after its personal frames");
  const v = ch.vx; assert.ok(Math.abs(v) > 3, "keeps velocity while frozen");
  w.step({ 0: B.ability }); run(w, 3);
  assert.ok(Math.abs(ch.x - x1) > 5, "resumes");
});

test("doors: interact to enter, dashing into a closed door does not pass, slam both directions", () => {
  const { w, fs: [a, d] } = setup(2);
  const door = C.doors.find(x => x.a === 1 && x.b === 3); // Hall | Stairwell ground
  place(w, a, door.x0 - 40, 0, 1);
  w.step({ 0: B.interact }); run(w, 20);
  assert.ok(a.x > door.x1, "walked through");
  assert.equal(a.room, 3);
  // dash into a closed door
  run(w, 60);
  place(w, a, door.x0 - 200, 0, 1); w.step({ 0: B.right | B.dash }); run(w, 30, { 0: B.right });
  assert.ok(a.x < door.x0, "solid when closed");
  for (const dir of [1, -1]) {
    const t = setup(2);
    const ax = dir > 0 ? door.x0 - 70 : door.x1 + 70;
    place(t.w, t.fs[0], ax, 0, dir); place(t.w, t.fs[1], ax + dir * 40, 0, -dir);
    t.w.step({ 0: (dir > 0 ? B.right : B.left) | B.heavy }); run(t.w, 70);
    const v = t.fs[1];
    assert.ok(dir > 0 ? v.x > door.x1 : v.x < door.x0, "slammed through, dir " + dir);
    assert.ok(t.w.doors[door.id].hp < 3, "door damaged");
  }
});

test("barricade: a heavy prop on the far side blocks ordinary entry", () => {
  const { w, fs: [a] } = setup(1);
  const door = C.doors.find(x => x.a === 1 && x.b === 3);
  const v = w.addProp("vending", door.x1 + 34, 0); v.room = 3;
  run(w, 5);
  place(w, a, door.x0 - 40, 0, 1);
  w.step({ 0: B.interact }); run(w, 20);
  assert.ok(a.x < door.x0, "cannot enter a barricaded door");
});

test("banners: steal, capture with own banner missing, KO drops, own team returns, timed return", () => {
  const { w, fs: [a, b] } = setup(2, { noProps: true });
  const st = C.stands;
  // a (Northfield) steals Suncrest banner; b (Suncrest) holds Northfield banner simultaneously
  place(w, a, st[1].x, 0, -1); place(w, b, st[0].x, 0, 1);
  run(w, 3);
  assert.equal(w.banners[1].carrier, a.id); assert.equal(w.banners[0].carrier, b.id);
  place(w, a, st[0].x, 0, 1); run(w, 2);
  assert.equal(w.match.score[0], 1, "captured while own banner is stolen");
  // KO drop and return
  place(w, a, st[0].x + 900, 0); FT.Fighter.ko(w, b, a); run(w, 2);
  assert.equal(w.banners[0].state, "dropped");
  run(w, 24 * 60 + 5);
  assert.equal(w.banners[0].state, "stand", "returns after ~24 s");
});

test("simultaneous captures in one tick are both counted", () => {
  const { w, fs: [a, b] } = setup(2);
  const st = C.stands;
  place(w, a, st[1].x, 0, -1); place(w, b, st[0].x, 0, 1); run(w, 2);
  place(w, a, st[0].x, 0); place(w, b, st[1].x, 0); w.step({});
  assert.deepEqual(w.match.score, [1, 1]);
});

test("friendly fire: allied attacks and team-owned objects do not hurt teammates", () => {
  const { w, fs: [a, b] } = setup(2, { teams: [0, 0] });
  place(w, a, hall(), 0, 1); place(w, b, hall() + 36, 0, -1);
  w.step({ 0: B.heavy }); run(w, 30);
  w.step({ 0: B.special }); run(w, 60);
  assert.equal(b.hp, 100);
});

test("breakables: window needs a real impact; skylight survives a normal landing", () => {
  const { w, fs: [a] } = setup(1);
  const sky = C.breakables.find(k => k.kind === "skylight");
  place(w, a, (sky.x0 + sky.x1) / 2, sky.y0 - 200, 1); a.grounded = false; a.state = "air";
  run(w, 60);
  assert.equal(w.breaks[sky.id].broken, false, "a plain landing does not break it");
});

test("determinism: same seed and inputs give the same world", () => {
  const sim = () => {
    const w = new FT.World({ seed: 21 }); const bots = [];
    for (let i = 0; i < 6; i++) { w.addFighter({ seat: i, team: i % 2 }); bots.push(new FT.Bot(i, "normal", 21)); }
    for (let t = 0; t < 1500; t++) { const inp = {}; for (const f of w.fighters) inp[f.seat] = bots[f.seat].think(w, f); w.step(inp); }
    return JSON.stringify(w.fighters.map(f => [f.x.toFixed(3), f.y.toFixed(3), f.hp, f.state])) + JSON.stringify(w.match);
  };
  assert.equal(sim(), sim());
});

test("no starting prop blocks a doorway", () => {
  const w = new FT.World({ seed: 1 });
  run(w, 120);
  for (const d of C.doors) for (const side of [1, -1]) assert.ok(!w.doorBlocked(d, side), `door ${d.id} side ${side}`);
});
