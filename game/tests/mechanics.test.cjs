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
  run(w, 82, { 0: B.right | B.up });
  assert.ok(Math.abs(a.y+270)<3, "holding up reaches the switchback landing, y="+a.y.toFixed(0));
  // stand on the walkway, drop through
  place(w, a, st.x0 + 650, -540); w.step({}); w.step({});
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
  run(w, 5); w.step({ 1: B.medium }); run(w, 10);
  assert.equal(c.hp, 100, "hit negated");
  const s = w.stops.find(s => s.kind === "mini");
  assert.ok(s, "mini stop running"); assert.equal(s.max,60); assert.ok(s.t <= 60 && s.t > 40);
  assert.ok(a.frozen, "attacker frozen");
  const ax = a.x; run(w, 5, { 0: B.left }); assert.equal(a.x, ax, "attacker does not move during mini stop");
  run(w, 120); assert.equal(w.stops.length, 0, "mini stop ends by itself");
  assert.equal(c.cdCounter, undefined, "no counter timer exists");
  // whiff
  const t = setup(1); place(t.w, t.fs[0], hall());
  t.w.step({ 0: B.down | B.special }); run(t.w, 20);
  assert.equal(t.fs[0].state, "counter", "still recovering on whiff");
  // grab beats counter
  const u = setup(2); place(u.w, u.fs[0], hall(), 0, 1); place(u.w, u.fs[1], hall() + 34, 0, -1);
  u.w.step({ 0: B.down | B.special }); run(u.w, 3); u.w.step({ 1: B.grab }); run(u.w, 6);
  assert.equal(u.fs[0].state, "grabbed");
});

test("LED scatter: six explosive pieces, diminishing overlapping damage, finite lifetime, no friendly fire", () => {
  const { w, fs: [c, d, ally] } = setup(3, { teams: [0, 1, 0] });
  place(w, c, hall(), 0, 1); place(w, d, hall() + 70, 0, -1); place(w, ally, hall() + 120);
  w.step({ 0: B.right | B.special }); run(w, FT.fighters.canary.specials.led.s);
  assert.equal(w.props.filter(p => p.kind === "led").length, 6);
  run(w, 80);
  assert.equal(d.hp, 78, "all six overlapping blasts deal damage");
  assert.equal(ally.hp, 100, "teammate untouched");
  assert.equal(w.props.filter(p => p.kind === "led").length, 0, "pieces expire");
});

test("trombone: short heavy toss, second press extends the slide, manual retrieval", () => {
  const { w, fs: [c, d] } = setup(2);
  place(w, c, hall(), 0, 1); place(w, d, hall() + 400, 0, -1);
  w.step({ 0: B.special }); run(w, 16);
  const t = w.prop(c.tromb); assert.ok(t, "trombone thrown");
  w.step({ 0: B.special }); run(w, 1);
  assert.ok(t.ext, "slide extended");
  run(w, 80);
  assert.ok(t.grounded, "lands");
  const dist = t.x - c.x; assert.ok(dist > 60 && dist < 340, "short range, " + dist.toFixed(0));
  // Standing directly over it is not a pickup.
  place(w,c,t.x,t.y); run(w,12); assert.equal(c.tromb,t.id);
  w.step({0:B.interact}); assert.equal(c.tromb,0,"manual F retrieval");
});

test("gym net deploys, allows allied 2D climbing, traps foes, and can be replaced without cooldown",()=>{
 const {w,fs:[c,a,e]}=setup(3,{teams:[0,0,1]});place(w,c,hall());place(w,a,hall()+250);place(w,e,hall()+350);
 w.step({0:B.up|B.special});run(w,20);assert.equal(w.nets.length,1);const n=w.nets[0];assert.ok(n.x1-n.x0>=48&&n.y1-n.y0>=78);assert.equal(n.owner,c.id);assert.equal(c.lasso,undefined);
 place(w,a,(n.x0+n.x1)/2,0);run(w,2,{1:B.up});assert.equal(a.state,"climb");let x=a.x,y=a.y;run(w,5,{1:B.up|B.right});assert.ok(a.y<y&&a.x>x);w.step({1:B.jump});assert.equal(a.state,"air");
 place(w,e,(n.x0+n.x1)/2,0);w.step({});assert.equal(e.state,"netted");let ex=e.x,ey=e.y;run(w,10,{2:B.right});assert.equal(e.state,"netted");assert.equal(e.x,ex);assert.equal(e.y,ey);assert.equal(e.netMash,1);for(let i=0;i<7;i++){w.step({});w.step({2:B.light});}assert.notEqual(e.state,"netted");assert.ok(n.escaped.includes(e.id));
 place(w,c,hall()+130);w.step({0:B.up|B.special});run(w,20);assert.equal(w.nets.length,1);assert.notEqual(w.nets[0].id,n.id);
});

test("time stop: room-local freeze, first damaging hit resumes exactly once, global clock runs", () => {
  const { w, fs: [c, d, far] } = setup(3);
  place(w, c, hall(), 0, 1); place(w, d, hall() + 200, 0, -1); place(w, far, C.rooms[15].x0 + 300, 0, -1);
  const t0 = w.match.time;
  c.stopCharge=150; w.step({0:B.ability}); run(w, 3);
  assert.equal(w.stops.length, 1);
  const dx = d.x; run(w, 20, { 1: B.left, 2: B.right, 0: B.right });
  assert.equal(d.x, dx, "opponent frozen");
  assert.ok(Math.abs(far.x - (C.rooms[15].x0 + 300)) > 20, "other room keeps running");
  assert.ok(w.match.time <= t0 - 20, "match clock keeps running");
  // walk up and hit
  for (let i = 0; i < 60 && Math.abs(d.x - c.x) > 45; i++) w.step({ 0: B.right });
  w.step({ 0: B.light }); run(w, 6);
  assert.equal(w.stops.length, 0, "first hit resumes time");
  assert.equal(d.hp, 97, "applied once");
  assert.equal(c.stopCharge,0);
});

test("time stop: manual end, leaving the room, expiry, simultaneous users coexist", () => {
  const { w, fs: [c] } = setup(1);
  place(w, c, hall());
  c.stopCharge=150; w.step({0:B.ability}); run(w, 30); w.step({ 0: B.ability }); run(w, 1);
  assert.equal(w.stops.length, 0, "manual cancel");
  const s = setup(1); place(s.w, s.fs[0], hall()); s.fs[0].stopCharge=150; s.w.step({0:B.ability}); run(s.w, 200);
  assert.equal(s.w.stops.length, 0, "expires");
  const two = setup(2, { teams: [0, 1] });
  place(two.w, two.fs[0], hall()); place(two.w, two.fs[1], hall() + 300, 0, -1);
  two.fs.forEach(f=>f.stopCharge=150); two.w.step({0:B.ability,1:B.ability}); run(two.w, 12);
  assert.equal(two.w.stops.length, 2); assert.ok(two.fs.every(f=>!f.frozen));
});

test("time stop: thrown object freezes after a few personal frames and resumes with its momentum", () => {
  const { w, fs: [c] } = setup(1, {});
  place(w, c, hall());
  const ch = w.addProp("chair", hall() + 30, 0); ch.room = 1;
  run(w, 5);
  c.stopCharge=150; w.step({0:B.ability}); run(w, 3);
  w.step({ 0: B.grab }); run(w, 8);
  assert.equal(c.carry && c.carry.type, "prop");
  w.step({ 0: B.grab }); run(w, 12);
  const x1 = ch.x; run(w, 10);
  assert.equal(ch.x, x1, "frozen after its personal frames");
  const v = ch.vx; assert.ok(Math.abs(v) > 3, "keeps velocity while frozen");
  w.step({ 0: B.ability }); run(w, FT.RESUME_FRAMES-1); assert.equal(ch.x,x1); run(w, 3);
  assert.ok(Math.abs(ch.x - x1) > 5, "resumes");
});

test("single E rev banks once; next held E spends exact bank, never tops up",()=>{
 const {w,fs:[c,d]}=setup(2);place(w,c,hall());place(w,d,hall()+500);
 const x=c.x;run(w,121,{0:B.ability|B.right});assert.equal(c.state,"stopwind");assert.equal(c.stopCharge,120);assert.ok(c.x>x+30);assert.ok(c.vx>0&&c.vx<FT.fighters.canary.run*.5);
 w.step({});assert.equal(c.state,"stand");assert.equal(c.stopCharge,120);run(w,120);assert.equal(c.stopCharge,120);assert.equal(w.stops.length,0);
 w.step({0:B.down|B.ability});assert.equal(c.state,"stopcast");run(w,2,{0:B.ability});assert.equal(c.stopCharge,120);assert.equal(w.stops.length,0);run(w,1,{0:B.ability});assert.equal(w.stops[0].max,120);assert.equal(c.stopCharge,0);run(w,150,{0:B.ability});assert.equal(c.stopCharge,0);assert.equal(w.stops.length,0);
});
test("rev caps at five seconds; no passive recharge, short taps fizzle",()=>{
 const {w,fs:[c]}=setup(1);place(w,c,hall());run(w,420,{0:B.ability});assert.equal(c.stopCharge,300);assert.equal(w.stops.length,0);w.step({});run(w,50);assert.equal(c.stopCharge,300);assert.equal(w.stops.length,0);w.step({0:B.ability});run(w,3);assert.equal(w.stops[0].max,300);run(w,310);assert.equal(w.stops.length,0);run(w,800);assert.equal(c.stopCharge,0);run(w,10,{0:B.ability});run(w,8);assert.equal(c.stopCharge,0);
});
test("interrupted rev locks earned charge, held E cannot restart",()=>{
 const {w,fs:[c,a]}=setup(2);place(w,c,hall());place(w,a,hall()+35,0,-1);run(w,140,{0:B.ability});run(w,10,{0:B.ability,1:B.light});assert.ok(c.hp<100);assert.notEqual(c.state,'stopwind');const bank=c.stopCharge;assert.ok(bank>=120);run(w,60,{0:B.ability});assert.notEqual(c.state,'stopwind');assert.equal(c.stopCharge,bank);w.step({});w.step({0:B.ability});run(w,3);assert.equal(w.stops[0].max,bank);
});
test("counter during rev locks the charge even on whiff",()=>{
 const {w,fs:[c]}=setup(1);place(w,c,hall());run(w,151,{0:B.ability});w.step({0:B.ability|B.down|B.special});assert.equal(c.state,'counter');run(w,50);assert.equal(c.stopCharge,150);assert.equal(w.stops.length,0);w.step({0:B.ability});assert.equal(c.state,'stopcast');run(w,3);assert.equal(w.stops[0].max,150);
});
for(const charge of [0,90,120,121,240]) test(`counter with ${charge} stored frames: one-second default, spend valid bank`,()=>{
 const {w,fs:[c,a]}=setup(2);place(w,c,hall());place(w,a,hall()+42,0,-1);c.stopCharge=charge;
 w.step({0:B.down|B.special});run(w,5);w.step({1:B.medium});run(w,10);
 assert.equal(c.hp,100);assert.equal(w.stops.length,1);assert.equal(w.stops[0].max,charge>=120?charge:60);assert.equal(c.stopCharge,0);assert.equal(w.stops[0].kind,charge>=120?"full":"mini");
});

test("frozen prop strikes add knockback and spin without moving until resume", () => {
  const { w, fs: [c] } = setup(1);
  place(w, c, hall());
  const p = w.addProp("chair", hall() + 40, 0); run(w, 3);
  c.stopCharge=150; w.step({0:B.ability}); run(w, 3);
  const x = p.x, y = p.y, angle = p.ang;
  run(w, 25, { 0: B.down | B.light });
  const v1 = p.vx, vy1 = p.vy, av1 = p.av;
  assert.ok(v1 > 0); assert.ok(vy1 < 0); assert.ok(av1 > 0);
  w.step({}); run(w, 25, { 0: B.down | B.light });
  assert.ok(Math.abs(p.vx - v1 * 2) < 0.001);
  assert.ok(Math.abs(p.vy - vy1 * 2) < 0.001);
  assert.ok(Math.abs(p.av - av1 * 2) < 0.001);
  assert.equal(p.x, x); assert.equal(p.y, y); assert.equal(p.ang, angle);
  assert.equal(p.personal, 0); assert.equal(w.stops.length, 1);
  w.step({}); w.step({ 0: B.ability }); run(w, FT.RESUME_FRAMES-1); assert.equal(p.x,x); run(w, 3);
  assert.equal(w.stops.length, 0); assert.ok(p.x > x + v1 * 2); assert.ok(p.y < y);
});

test("frozen prop opposite-direction strikes cancel horizontal knockback", () => {
  const { w, fs: [c] } = setup(1);
  place(w, c, hall()); const p = w.addProp("chair", hall() + 40, 0); run(w, 3);
  c.stopCharge=150; w.step({0:B.ability}); run(w, 3);
  run(w, 25, { 0: B.down | B.light }); assert.ok(p.vx > 0);
  place(w, c, p.x + 40, 0, -1); w.step({});
  run(w, 25, { 0: B.down | B.light });
  assert.ok(Math.abs(p.vx) < 0.001); assert.ok(Math.abs(p.av) < 0.001);
  assert.equal(w.stops.length, 1);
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
  run(w, 8, i=>i===0?{0:B.grab,1:B.grab}:{});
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
  place(w, a, st[1].x, 0, -1); place(w, b, st[0].x, 0, 1); run(w, 8, i=>i===0?{0:B.grab,1:B.grab}:{});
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

test("1.0.2 LED underhand: all six rise, then fall along ballistic paths", () => {
  const { w, fs: [c] } = setup(1); place(w,c,hall());
  w.step({0:B.right|B.special}); run(w,FT.fighters.canary.specials.led.s);
  const pieces=w.props.filter(p=>p.kind==='led'); assert.equal(pieces.length,6);
  assert.ok(pieces.every(p=>p.vy < -2.5 && p.vx>0 && p.y > -48));
  const first=pieces[0], y=first.y; run(w,8); assert.ok(first.y<y-25);
  run(w,22); assert.ok(first.vy>0 || first.grounded);
});
function looseInstrument(w,c,x,y,ang=0,grounded=false) {
  const p=w.addProp('trombone',x,y,{owner:c.id,instrumentOwner:c.id,team:c.team,ang,grounded});
  Object.assign(p,FT.tromboneSize(ang,false)); c.tromb=p.id; return p;
}
test("1.0.2 trombone: grounded neutral special toggles repeatedly beyond former 42-frame window",()=>{
  const {w,fs:[c]}=setup(1); place(w,c,hall()); const p=looseInstrument(w,c,hall()+180,0,0,true);
  run(w,70); w.step({0:B.special}); assert.ok(p.ext); assert.equal(p.w,106); assert.equal(p.vx,0);
  run(w,25); assert.ok(p.ext,'stays extended at rest'); w.step({0:B.special}); assert.equal(p.ext,false); assert.equal(p.w,70);
  run(w,25); w.step({0:B.special}); assert.ok(p.ext);
});
test("1.0.2 trombone: down-facing slide pushes off floor, up-facing slide does not",()=>{
  for(const ang of [Math.PI/2,-Math.PI/2]) {
    const {w,fs:[c]}=setup(1);place(w,c,hall()); const p=looseInstrument(w,c,hall()+220,0,ang,true);
    w.step({0:B.special}); assert.ok(p.ext); assert.equal(Math.round(p.h),106);
    if(ang>0){assert.ok(p.vy<-5 && p.y<0 && !p.grounded);}else{assert.ok(p.vy>=0 && p.y<=0.1);}
  }
});
test("1.0.2 trombone: wall-facing extension recoils, free-air extension adds no thrust",()=>{
  const {w,fs:[c]}=setup(1);place(w,c,hall());const p=looseInstrument(w,c,2365,-170);
  w.step({0:B.special}); assert.ok(p.ext && p.vx<-5);assert.ok(p.x+p.w/2<=2400.1);
  const t=setup(1);place(t.w,t.fs[0],hall());const q=looseInstrument(t.w,t.fs[0],hall()+200,-170);
  q.vx=3; q.vy=-2;t.w.step({0:B.special});assert.ok(q.ext);assert.equal(q.vx,3);assert.ok(Math.abs(q.vy+1.4)<1e-8);
});
test("1.0.2 trombone: frozen stroke waits for thaw and does not end time stop",()=>{
  const {w,fs:[c]}=setup(1);place(w,c,hall());const p=looseInstrument(w,c,hall()+220,0,Math.PI/2,true);
  const s=w.beginStop(c,'full',100);w.step({0:B.special});assert.equal(p.ext,false);assert.equal(p.y,0);assert.equal(w.stops.length,1);assert.equal(p.slideRequest,c.id);
  w.endStop(s,'manual');run(w,FT.RESUME_FRAMES-1);assert.equal(p.ext,false);w.step({});assert.ok(p.ext && p.vy<0);assert.equal(p.slideRequest,0);
});

test('1.0.4 LED fan: six distinct arcs rise and fall, mirrored in both directions', () => {
  for (const face of [-1, 1]) {
    const {w,fs:[c]}=setup(1); place(w,c,hall(),0,face);
    w.step({0:(face===1?B.right:B.left)|B.special}); run(w,FT.fighters.canary.specials.led.s);
    const pieces=w.props.filter(p=>p.kind==='led'); assert.equal(pieces.length,6);
    assert.ok(pieces.every(p=>p.vx*face>0 && p.vy<0));
    const initial=pieces.map(p=>({x:p.x,y:p.y}));
    const apex=pieces.map(p=>p.y), desc=pieces.map(()=>false);
    for(let t=0;t<50;t++) { run(w,1); pieces.forEach((p,i)=>{apex[i]=Math.min(apex[i],p.y); if(p.vy>0 || p.grounded) desc[i]=true;}); }
    const heights=apex.map((y,i)=>initial[i].y-y);
    assert.ok(heights.every(h=>h>8), JSON.stringify(heights));
    assert.ok(Math.max(...heights)-Math.min(...heights)>65, JSON.stringify(heights));
    assert.ok(desc.every(Boolean),'every bulb descends or lands');
    const ranges=pieces.map((p,i)=>(p.x-initial[i].x)*face);
    assert.ok(Math.max(...ranges)-Math.min(...ranges)>60, JSON.stringify(ranges));
  }
});

test('counter is vulnerable on the input frame against a same-frame incoming strike',()=>{
  const {w,fs:[c,a]}=setup(2);place(w,c,hall(),0,1);place(w,a,hall()+35,0,-1);
  const m=FT.fighters.canary.moves['5L'];w.step({1:B.light});run(w,m.s-1);
  assert.equal(a.sf,m.s-1);w.step({0:B.down|B.special});
  assert.ok(c.hp<100);assert.equal(w.stops.length,0);assert.equal(w.events.filter(e=>e.t==='counter').length,0);
});
test('counter starts directly from guard but has 10 vulnerable, 12 active, and 24 recovery frames',()=>{
  const {w,fs:[c]}=setup(1);place(w,c,hall());w.step({0:B.guard});assert.equal(c.state,'guard');
  w.step({0:B.guard|B.down|B.special});assert.equal(c.state,'counter');assert.equal(c.counterLive,false);assert.equal(c.cdCounter,undefined);
  run(w,9);assert.equal(c.counterLive,false);run(w,1);assert.equal(c.counterLive,true);run(w,11);assert.equal(c.counterLive,true);run(w,1);assert.equal(c.counterLive,false);run(w,24);assert.equal(c.state,'stand');
});
test('1.0.14 manual watch activation has exactly three startup frames, spends only at activation',()=>{
  const {w,fs:[c,d]}=setup(2);place(w,c,hall());place(w,d,hall()+250);c.stopCharge=180;
  w.step({0:B.ability});assert.equal(c.state,'stopcast');assert.equal(w.stops.length,0);assert.equal(c.stopCharge,180);
  run(w,2);assert.equal(w.stops.length,0);assert.equal(c.stopCharge,180);assert.equal(d.frozen,false);
  run(w,1);assert.equal(w.stops[0]?.max,180);assert.equal(c.stopCharge,0);assert.equal(d.frozen,true);
});
test('1.0.14 strike during manual startup interrupts it and preserves watch charge',()=>{
  const {w,fs:[c,a]}=setup(2);place(w,c,hall(),0,1);place(w,a,hall()+35,0,-1);c.stopCharge=180;
  const m=FT.fighters.canary.moves['5L'];w.step({1:B.light});run(w,m.s-2);w.step({0:B.ability});
  assert.equal(c.state,'stopcast');run(w,1);assert.ok(c.hp<100);run(w,40);assert.equal(c.stopCharge,180);assert.equal(w.stops.length,0);
});

test('360 guard blocks attacks from behind on either side without turning',()=>{
  for(const facing of [-1,1]) {
    const {w,fs:[a,d]}=setup(2);
    place(w,d,hall(),0,facing);place(w,a,hall()-40*facing,0,facing);
    run(w,10,{1:B.guard});w.step({0:B.light,1:B.guard});run(w,8,{1:B.guard});
    assert.equal(d.hp,100);assert.equal(a.blocked,true);assert.equal(d.face,facing);
  }
});
test('rear projectiles block and push away from the actual contact side',()=>{
  for(const facing of [-1,1]){
    const {w,fs:[a,d]}=setup(2);place(w,d,hall(),0,facing);place(w,a,hall()-100*facing,0,facing);
    run(w,10,{1:B.guard});const p=w.addProp('ball',d.x-12*facing,d.y-25,{owner:a.id,team:a.team,armed:40});p.vx=9*facing;
    FT.Fighter.propHit(w,p,d,9);assert.equal(d.hp,100);assert.equal(d.state,'gstun');assert.equal(Math.sign(d.vx),facing);
  }
});
test('LED and counter can be repeated immediately after their normal recovery',()=>{
  for(const dir of [B.right,B.down]){
    const {w,fs:[f]}=setup(1);place(w,f,hall());w.step({0:dir|B.special});const state=dir===B.right?'led':'counter';assert.equal(f.state,state);
    for(let i=0;i<150&&f.state===state;i++)w.step({});assert.equal(f.state,'stand');w.step({0:dir|B.special});assert.equal(f.state,state);
  }
});
test('banner requires a grab, follows carry offsets, and throws from its held position',()=>{
  const {w,fs:[f]}=setup(1,{mode:'rivalry'}),b=w.banners[1];place(w,f,b.x-22,0,1);run(w,12);assert.equal(b.state,'stand');
  w.step({0:B.grab});run(w,16);assert.equal(b.carrier,f.id);assert.equal(f.banner,1);assert.ok(Number.isFinite(b.cdx));assert.ok(Number.isFinite(b.cdy));
  w.step({0:B.right|B.grab});assert.equal(b.state,'thrown');assert.equal(f.banner,-1);assert.ok(b.vx>0);assert.ok(b.y<0);
});

test("rev under 120 ticks is discarded, exactly 120 banks",()=>{const {w,fs:[f]}=setup(1);place(w,f,hall());run(w,120,{0:B.ability});assert.equal(f.stopCharge,119);w.step({});assert.equal(f.stopCharge,0);run(w,121,{0:B.ability});w.step({});assert.equal(f.stopCharge,120);});
test("frozen fighters spend a valid bank instantly; independent stops expire independently",()=>{const {w,fs:[a,b,c]}=setup(3);place(w,a,hall());place(w,b,hall()+150);place(w,c,hall()+300);b.stopCharge=120;w.beginStop(a,"full",180);w.step({});assert.ok(b.frozen&&c.frozen);let x=b.x;w.step({1:B.ability|B.right});assert.equal(b.stopCharge,0);assert.equal(w.stops.length,2);assert.ok(!b.frozen&&!a.frozen&&c.frozen);run(w,10,{1:B.right});assert.ok(b.x>x);run(w,120);w.step({});assert.ok(b.frozen&&c.frozen);assert.equal(w.stops.length,1);run(w,70);w.step({});assert.ok(!b.frozen&&!c.frozen);});
test("net freezes with ordinary room time, expires, and releases an occupant",()=>{const {w,fs:[a,b]}=setup(2);place(w,a,hall());place(w,b,hall()+250);w.step({0:B.up|B.special});run(w,20);const n=w.nets[0];const l=n.life;w.beginStop(b,"full",30);run(w,10);assert.equal(n.life,l);run(w,30+FT.RESUME_FRAMES);place(w,b,(n.x0+n.x1)/2);w.step({});assert.equal(b.state,"netted");n.life=1;w.step({});w.step({});assert.notEqual(b.state,"netted");assert.equal(w.nets.length,0);});
