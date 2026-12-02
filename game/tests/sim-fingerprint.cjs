// Authoritative-simulation fingerprint from identical scripted inputs.
// Presentation work (animation, hair, rendering) must never change it.
//   node tests/sim-fingerprint.cjs          -> prints the fingerprint of the current build
const FT = require("./load.cjs");
const { B } = FT.util;
function hash(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); }
const r = v => Math.round(v * 100) / 100;
function state(w) {
  return JSON.stringify([w.tick, w.fighters.map(f => [f.id, r(f.x), r(f.y), r(f.vx), r(f.vy), f.state, f.sf, f.hp, f.move, f.face, f.room, f.carry && f.carry.id, f.jumps, f.airDash]),
    w.props.map(p => [p.id, r(p.x), r(p.y), r(p.ang || 0), p.carrier, p.dead ? 1 : 0]), w.nets.map(n => [n.id, n.x0, n.y0, n.x1, n.y1, n.life]), w.stops.map(s => [s.owner, s.t])]);
}
// Scripted scenario: two fighters in the Main Hall plus a props course. Movement, jumps, dashes,
// attacks and auto-combos, grabs and carries, a net, a watch rev and time stop.
function scenario(seed) {
  const w = new FT.World({ seed, mode: "practice" });
  const a = w.addFighter({ seat: 0, team: 0 }), d = w.addFighter({ seat: 1, team: 1 });
  const x = FT.campus.rooms[1].x0 + 300;
  Object.assign(a, { x, y: 0, room: 1, face: 1 }); Object.assign(d, { x: x + 220, y: 0, room: 1, face: -1 });
  const ball = w.addProp("ball", x + 60, 0); ball.room = 1; const can = w.addProp("trashcan", x - 80, 0); can.room = 1;
  const plan = [
    [30, B.right], [20, 0], [25, B.left], [8, B.right], [6, B.jump], [30, 0], [4, B.jump | B.right], [6, 0], [3, B.jump], [20, B.dash | B.right], [30, 0],
    [2, B.light], [6, 0], [2, B.light], [6, 0], [2, B.light], [6, 0], [2, B.light], [30, 0],
    [2, B.up | B.light], [5, 0], [2, B.light], [6, 0], [2, B.light], [6, 0], [2, B.light], [6, 0], [2, B.light], [60, 0],
    [40, B.left], [2, B.grab], [30, 0], [40, B.right], [3, B.jump], [30, 0], [2, B.grab], [40, 0],
    [2, B.up | B.special], [60, 0], [140, B.ability], [20, 0], [2, B.ability], [60, B.right], [2, B.heavy], [40, 0], [2, B.down | B.special], [60, 0], [2, B.right | B.special], [80, 0]
  ];
  const fp = [];
  let t = 0;
  for (const [n, bits] of plan) for (let i = 0; i < n; i++, t++) {
    const dbits = t % 90 < 6 ? B.light : t % 150 < 20 ? B.left : 0;
    w.step({ 0: bits, 1: dbits });
    if (t % 25 === 0) fp.push(hash(state(w)));
  }
  return hash(fp.join("") + state(w));
}
const result = [1, 7, 42].map(scenario).join("-");
function manualFingerprint(){const previous=FT.moveHitboxes;try{FT.moveHitboxes=m=>m.hit;return [1,7,42].map(scenario).join("-");}finally{FT.moveHitboxes=previous;}}
if (require.main === module) console.log(result);
module.exports = { scenario, fingerprint: () => result, manualFingerprint };
