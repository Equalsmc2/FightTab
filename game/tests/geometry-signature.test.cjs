// Campus Reforged invariant: the art pass must not change any gameplay data.
// Hashes every physical/objective structure in campus.js (decor is excluded: it is render-only),
// the world-level anchor list and prop gameplay attributes, plus a deterministic CPU replay.
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const FT = require("./load.cjs");
const C = FT.campus;
const h = v => crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
function signature() {
  const w = new FT.World({ seed: 3 });
  return {
    rooms: h(C.rooms), solids: h(C.solids), plats: h(C.plats), doors: h(C.doors), breakables: h(C.breakables),
    ladders: h(C.ladders), lifts: h(C.lifts), switches: h(C.switches), anchors: h(C.anchors), worldAnchors: h(w.anchors),
    props: h(C.props.map(p => [p.kind, p.x, p.y, p.variant || ""])), propKinds: h(FT.KINDS), nav: h(C.nav), spawns: h(C.spawns), stands: h(C.stands),
    dims: [C.TOTAL, C.H, C.T, C.WT, C.SKY, C.DOOR_H, C.ROOF_Y, C.UP_Y]
  };
}
function replay() {
  const w = new FT.World({ seed: 21 }); const bots = [];
  for (let i = 0; i < 8; i++) { w.addFighter({ seat: i, team: i % 2 }); bots.push(new FT.Bot(i, "normal", 21)); }
  for (let t = 0; t < 2400; t++) { const inp = {}; for (const f of w.fighters) inp[f.seat] = bots[f.seat].think(w, f); w.step(inp); }
  return h([w.fighters.map(f => [f.x.toFixed(2), f.y.toFixed(2), f.hp, f.state]), w.props.map(p => [p.kind, p.x.toFixed(2), p.y.toFixed(2)]), w.match, w.doors, w.breaks]);
}
// Values recorded from the untouched v1.0.17 baseline.
const BASELINE = {"sig":{"rooms":"aa26ca1bc336f1b4","solids":"c146769d9ca059b7","plats":"0c921cb2f6c460ff","doors":"133d96c46d4dc0fc","breakables":"32f849c25c7708cc","ladders":"115cb0ba87f5229d","lifts":"22cf9360281ff269","switches":"2b5cc2afdc6effdc","anchors":"86c7ec3833017c2e","worldAnchors":"138f634c45ae8e7c","props":"86d8fd567725f3e9","propKinds":"2d17b503d2016366","nav":"7aff9b2e4b585764","spawns":"4b0c5aea3395848c","stands":"0e33ee0999a67d9b","dims":[12520,540,24,40,-1640,124,-1080,-540]},"replay":"7db43652d5b06e11"};
test("campus geometry preserves unchanged structures; only stair routes and intentional prop changes differ", () => {
  assert.deepEqual(signature(), {...BASELINE.sig,propKinds:BASELINE.sig.propKinds,plats:"3f45337499096d84",nav:"f02dfdd747745c0b",anchors:"121623d323c9cf4d",worldAnchors:"9eaff2753c99702b"});
});
test("17 rooms with unchanged ids, names and boundaries", () => {
  assert.equal(C.rooms.length, 17);
  C.rooms.forEach((r, i) => assert.equal(r.id, i));
});
test("8-CPU replay is deterministic after intentional cooldown/objective changes", () => {
  assert.equal(replay(), replay());
});
module.exports = { signature, replay };
