const test=require('node:test');
const assert=require('node:assert/strict');
const FT=require('./load.cjs');
const {B}=FT.util;
function setup(n=3,spacing=100){
 const w=new FT.World({seed:19,mode:'practice',noProps:true});
 const fs=Array.from({length:n},(_,i)=>{const f=w.addFighter({seat:i,team:i%2});Object.assign(f,{x:FT.campus.rooms[1].x0+100+i*spacing,y:0,vx:0,vy:0,face:i%2?-1:1,state:'stand',grounded:true,room:1,inv:0,spawnInv:0,hitstop:0});return f;});
 return {w,fs};
}
const run=(w,n,bits={})=>{for(let i=0;i<n;i++)w.step(bits);};
const own=(w,f)=>w.stops.find(s=>s.owner===f.id);
test('late watch activation does not replace the first stopper, and both can walk',()=>{
 for(const first of [0,1]){
  const {w,fs}=setup(3,180),a=fs[first],b=fs[1-first];a.stopCharge=300;b.stopCharge=120;
  w.step({[a.seat]:B.ability});run(w,FT.fighters.canary.stop.startup);const old=own(w,a);assert.ok(old);assert.ok(b.frozen&&fs[2].frozen);
  run(w,10+FT.ENTRY_FRAMES);w.step({[b.seat]:B.ability});assert.ok(own(w,b));assert.equal(own(w,a),old);assert.ok(!a.frozen&&!b.frozen&&fs[2].frozen);
  const ax=a.x,bx=b.x;run(w,8,{[a.seat]:B.right,[b.seat]:B.right});assert.ok(a.x>ax+10&&b.x>bx+10);
  run(w,130);assert.ok(!a.frozen&&b.frozen&&fs[2].frozen);assert.equal(w.stops.length,1);
  run(w,200+FT.RESUME_FRAMES);assert.ok(fs.every(f=>!f.frozen));
 }
});
test('all eight participants may activate; each timer expires independently',()=>{
 const {w,fs}=setup(8,115);fs.forEach((f,i)=>f.stopCharge=120+i*20);
 w.step({0:B.ability});run(w,FT.fighters.canary.stop.startup+FT.ENTRY_FRAMES);
 for(let i=1;i<8;i++){w.step({[i]:B.ability});assert.equal(w.stops.length,i+1);assert.ok(fs.slice(0,i+1).every(f=>!f.frozen));assert.ok(fs.slice(i+1).every(f=>f.frozen));}
 const xs=fs.map(f=>f.x);run(w,8,Object.fromEntries(fs.map(f=>[f.seat,B.right])));assert.ok(fs.every((f,i)=>f.x>xs[i]+10));
 run(w,125);assert.ok(fs[0].frozen&&fs[7].frozen===false);assert.ok(own(w,fs[7]));run(w,150+FT.RESUME_FRAMES);assert.ok(fs.every(f=>!f.frozen));
});
test('staggered startup already requested before another stop can finish without a second E press',()=>{
 const {w,fs:[a,b]}=setup();a.stopCharge=b.stopCharge=180;
 w.step({0:B.ability});w.step({1:B.ability});run(w,FT.fighters.canary.stop.startup-1);assert.ok(own(w,a));assert.equal(b.state,'stopcast');run(w,FT.ENTRY_FRAMES);assert.ok(own(w,b));assert.ok(!a.frozen&&!b.frozen);
});
test('actual melee hits between active stoppers preserve both timers',()=>{
 const {w,fs:[a,b,c]}=setup(3,40);c.x+=400;w.beginStop(a,'full',300);b.stopCharge=180;w.step({1:B.ability});w.step({0:B.light});run(w,6);assert.ok(b.hp<100);assert.ok(own(w,a)&&own(w,b));assert.ok(!a.frozen&&!b.frozen&&c.frozen);
});
test('guard contacts and projectile hits between active stoppers preserve both timers',()=>{
 const {w,fs:[a,b]}=setup(2,40);w.beginStop(a,'full',300);w.beginStop(b,'mini',60);w.computeFrozen();b.state='guard';b.guardT=99;
 w.step({0:B.light,1:B.guard});run(w,6,{1:B.guard});assert.ok(a.blocked);assert.ok(own(w,a)&&own(w,b));
 b.state='stand';b.inv=0;b.spawnInv=0;const p=w.addProp('ball',b.x-10,b.y-30);Object.assign(p,{owner:a.id,vx:12,vy:0,armed:20,room:1,hitT:{}});FT.Fighter.propHit(w,p,b,12);assert.ok(b.hp<100);assert.ok(own(w,a)&&own(w,b));
});
test('hitting a frozen third party ends only the attacker timer; the other user remains live',()=>{
 const {w,fs:[a,b,c]}=setup(3,40);b.x+=400;c.x=a.x+40;c.team=1;w.beginStop(a,'full',300);const other=w.beginStop(b,'full',180);w.step({0:B.light});run(w,6);assert.ok(c.hp<100);assert.equal(own(w,a),undefined);assert.equal(own(w,b),other);assert.ok(a.frozen&&c.frozen&&!b.frozen);
});
test('manual cancel and timer expiry publish coherent frozen flags and only final resume lifts room effect',()=>{
 const {w,fs:[a,b,c]}=setup();w.beginStop(a,'full',300);w.beginStop(b,'full',180);run(w,20);w.step({0:B.ability});assert.ok(a.frozen&&!b.frozen&&c.frozen);assert.ok(w.events.some(e=>e.t==='resume'&&e.id===a.id&&e.roomStillStopped));
 own(w,b).t=1;w.step({});assert.ok([a,b,c].every(f=>f.frozen));assert.ok(w.events.some(e=>e.t==='resume'&&e.id===b.id&&!e.roomStillStopped));run(w,FT.RESUME_FRAMES);assert.ok(fsAllLive([a,b,c]));
});
function fsAllLive(fs){return fs.every(f=>!f.frozen);}
test('a mini-counter can overlap a full stop without freezing its original owner',()=>{
 const {w,fs:[a,b,c]}=setup(3,40);c.x+=400;
 // Counter stance was established before time stopped; the incoming strike triggers it.
 b.state='counter';b.counterLive=true;b.sf=FT.fighters.canary.specials.counter.s;w.beginStop(a,'full',180);w.step({0:B.light});run(w,6);
 assert.equal(b.hp,100);assert.equal(own(w,b)?.kind,'mini');assert.equal(own(w,b)?.max,60);assert.ok(own(w,a));assert.ok(!a.frozen&&!b.frozen&&c.frozen);
 run(w,65);assert.ok(b.frozen&&!a.frozen);
});
