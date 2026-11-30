const test=require('node:test'), assert=require('node:assert/strict'), FT=require('./load.cjs');const {B}=FT.util;
function setup(n=3){const w=new FT.World({seed:4,noProps:true,mode:'practice'}),fs=[];for(let i=0;i<n;i++){const f=w.addFighter({seat:i,team:i===0?0:1});Object.assign(f,{x:FT.campus.rooms[1].x0+350+i*250,y:0,room:1,grounded:true,ground:null,vx:0,vy:0,face:1,state:'stand',sf:0,inv:0,spawnInv:0});fs.push(f);}return {w,fs};}
const run=(w,n,b={})=>{for(let i=0;i<n;i++)w.step(b);};
const cast=(w,f)=>{w.step({[f.seat]:B.up|B.special});run(w,19);return w.nets.find(n=>n.owner===f.id);};
const air=(f,x,y)=>Object.assign(f,{state:'air',sf:0,grounded:false,ground:null,x,y,vx:0,vy:0,inv:0,spawnInv:0,hitstop:0,buf:{},held:0});
test('airborne net cannot be recast on its own grid, climbing does not refill jump/dash, actual landing restores use',()=>{
 const {w,fs:[a]}=setup(1);air(a,a.x,-110);a.jumps=a.airDash=0;const n=cast(w,a);assert.ok(n);assert.equal(a.lassoUsed,true);assert.equal(a.grounded,false);
 air(a,(n.x0+n.x1)/2,n.y1+18);a.jumps=a.airDash=0;w.step({0:B.up});assert.equal(a.state,'climb');assert.equal(a.jumps,0);assert.equal(a.airDash,0);assert.equal(a.lassoUsed,true);
 run(w,3,{0:B.up});w.step({0:B.up|B.special});assert.equal(a.state,'climb');run(w,20);assert.equal(w.nets[0].id,n.id);
 w.step({0:B.jump});run(w,4);assert.equal(a.lassoUsed,true);w.step({0:B.up|B.special});assert.notEqual(a.state,'lasso');
 run(w,130);assert.equal(a.grounded,true);assert.equal(a.lassoUsed,false);const next=cast(w,a);assert.ok(next&&next.id!==n.id);
});
function hitNet(w,a,n,move){const m=FT.fighters.canary.moves[move];Object.assign(a,{x:n.x0-23,y:n.y1+32,room:n.room,face:1,state:'stand',grounded:true,hitstop:0,inv:0,spawnInv:0,hitIds:[]});FT.Fighter.startAttack(w,a,move);a.sf=m.hit[0].f0;FT.Fighter.resolveHits(w);}
test('enemy melee damages net once per attack, allies cannot damage it, second light destroys it and releases occupants',()=>{
 const {w,fs:[a,b,c]}=setup();const n=cast(w,a);assert.equal(n.hp,2);hitNet(w,a,n,'5L');assert.equal(n.hp,2);
 // Clear the owner attack to avoid a clash with the opposing strike.
 a.state='stand';hitNet(w,b,n,'5L');assert.equal(n.hp,1);b.hitstop=0;FT.Fighter.resolveHits(w);assert.equal(n.hp,1);
 Object.assign(c,{x:(n.x0+n.x1)/2,y:n.y1+15,state:'netted',netTrap:n.id,netMash:2,grounded:false});Object.assign(a,{state:'climb',netClimb:n.id,grounded:false,x:(n.x0+n.x1)/2,y:n.y0+35,inv:1});
 hitNet(w,b,n,'5L');assert.equal(n.life,0);FT.Fighter.updateNets(w);assert.equal(w.nets.length,0);assert.equal(a.netClimb,0);assert.equal(c.netTrap,0);assert.notEqual(c.state,'netted');assert.equal(a.state,'air');
});
test('heavy melee breaks intact hostile net in one attack; frozen nets store damage until thaw',()=>{
 const {w,fs:[a,b]}=setup(2);const n=cast(w,a);w.beginStop(b,'full',120);w.computeFrozen();hitNet(w,b,n,'5H');assert.equal(n.hp,2);assert.equal(n.pendingDamage,2);FT.Fighter.updateNets(w);assert.equal(w.nets.length,1);w.endStop(w.stops[0],'manual');w.computeFrozen();FT.Fighter.updateNets(w);assert.equal(n.hp,2);for(let i=0;i<FT.RESUME_FRAMES;i++)w.step({});assert.equal(w.nets.length,0);
});
