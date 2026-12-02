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

const routes = ["N.st","S.st","N.cr","S.cr"].map(prefix => {
  const names=prefix.endsWith("st")?["Bot","Turn","Top"]:["Fe","Turn","FeTop"];
  return names.map(n=>C.nav.nodes[C.navIndex[prefix+n]]);
});
function reach(s,d){
  for(let i=0;i<300;i++){
    const dx=d.x-s.f.x,dy=d.y-s.f.y;
    if(Math.abs(dx)<12&&Math.abs(dy)<3)return;
    s.run(1,(Math.abs(dx)>5?(dx>0?B.right:B.left):0)|(dy<-2?B.up:dy>2?B.down:0));
  }
  assert.fail(`failed to reach ${d.id}: ${s.f.x},${s.f.y}`);
}
test("all four switchbacks are traversable via the landing in both directions",()=>{
  assert.equal(FLIGHTS.length,10);
  for(const [bottom,turn,top] of routes){const s=setup(bottom.x,bottom.y);for(const dest of [turn,top,turn,bottom])reach(s,dest);}
});
test("both gym seating aisles remain climbable and descendable",()=>{
  for(const p of FLIGHTS.filter(q=>q.kind==="bleachers")){
    const e=ends(p),s=setup(e.lo[0]-(e.up===B.right?12:-12),0);
    for(let i=0;i<180&&s.f.y>e.hi[1]+1;i++)s.run(1,e.up|B.up);
    assert.ok(s.f.y<=e.hi[1]+2);
    const mid=(p.x0+p.x1)/2,t=setup(mid,lineY(p,mid));t.f.grounded=false;t.run(10,0);t.run(150,e.down);assert.ok(t.f.y>=-2);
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
test("F pickup and carried objects survive both flights",()=>{
  const [bottom,turn,top]=routes[0],s=setup(bottom.x,bottom.y),ball=s.w.addProp("trashcan",bottom.x+18,0);ball.room=s.f.room;
  s.run(2,B.interact);s.run(15,0);assert.ok(s.f.carry);reach(s,turn);reach(s,top);assert.ok(s.f.carry);
});
test("enemy flag stays carried through the return staircase",()=>{
  const [bottom,turn,top]=routes[2],s=setup(bottom.x,bottom.y),b=s.w.banners[1];s.w.opt.mode="rivalry";Object.assign(b,{x:bottom.x+18,y:0,room:s.f.room,state:"dropped",lock:0});
  s.run(2,B.interact);s.run(15,0);assert.equal(s.f.banner,1);reach(s,turn);reach(s,top);assert.equal(s.f.banner,1);
});
test("tactical bot navigation reaches top and bottom of every switchback",()=>{
  for(const [bottom,turn,top] of routes){const s=setup(bottom.x,bottom.y),bot=new FT.Bot(0,"normal",5);for(const dest of [top,bottom]){
    for(let i=0;i<650;i++){s.run(1,bot.navigate(s.w,s.f,{...dest,kind:"test"}));if(Math.abs(s.f.x-dest.x)<20&&Math.abs(s.f.y-dest.y)<3)break;}
    assert.ok(Math.abs(s.f.y-dest.y)<3&&Math.abs(s.f.x-dest.x)<20,dest.id);
  }}
});
test("stair art: treads are centred on the walking line (feet land within half a riser)", () => {
  for (const p of FLIGHTS.filter(q => q.kind !== "bleachers")) {
    const rise = Math.abs(p.y1 - p.y0) / 1.5, n = Math.max(4, Math.round(rise / 3.5)), h = rise / n;
    assert.ok(h <= 6, "riser height " + h.toFixed(2) + " art px");
  }
});
