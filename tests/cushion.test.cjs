const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');const {B}=FT.util;
const x0=FT.campus.rooms[1].x0+300;
function place(w,f,x,y=0){Object.assign(f,{x,y,room:w.roomAt(x,y-30),grounded:y===0,ground:null,vx:0,vy:0,face:1,state:y===0?'stand':'air',sf:0,hitstop:0,inv:0,spawnInv:0,held:0,prevHeld:0,buf:{},pdir:{}});}
function scene(n=2){const w=new FT.World({noProps:true,mode:'practice'}),fs=[];for(let i=0;i<n;i++){let f=w.addFighter({seat:i,team:i===1?1:0});place(w,f,x0+300*i);fs.push(f);}return {w,a:fs[0],d:fs[1],fs};}
const run=(w,n,inputs={})=>{for(let i=0;i<n;i++)w.step(inputs);};
const press=(w,a)=>w.step({[a.seat]:B.down|B.special});
function plant(w,a){press(w,a);assert.equal(a.state,'cushionplant');run(w,25);assert.equal(w.cushions.filter(c=>c.owner===a.id).length,1);return w.cushions.find(c=>c.owner===a.id);}
function pop(w,a){press(w,a);assert.equal(a.state,'cushionpop');run(w,5);}
test('down special plants a single persistent cushion and detonates it only on the next input',()=>{const {w,a}=scene(1),c=plant(w,a);assert.ok(!c.fall);assert.equal(c.prop,0);assert.equal(c.queued,false);run(w,3601);assert.equal(w.cushions[0],c);assert.equal(w.plantCushion(a),false);place(w,a,x0-180);pop(w,a);assert.equal(w.cushions.length,0);assert.equal(w.events.filter(e=>e.t==='cushionburst').length,1);run(w,18);plant(w,a);});
test('local attachment follows an actual prop translation and rotation; destruction drops rather than erases charge',()=>{const {w,a}=scene(1);const p=w.addProp('chair',x0+32,0,{room:1,grounded:true});const c=plant(w,a);assert.equal(c.prop,p.id);Object.assign(p,{x:p.x+140,y:-110,ang:Math.PI/3,...FT.propSize(p.kind,Math.PI/3)});w.updateCushions();assert.ok(Math.abs(c.x-(p.x+Math.cos(p.ang)*c.u-Math.sin(p.ang)*c.v))<1e-8);assert.ok(Math.abs(c.y-(p.y-p.h/2+Math.sin(p.ang)*c.u+Math.cos(p.ang)*c.v))<1e-8);assert.ok(Math.abs(c.ang-(p.ang+c.localAng))<1e-8);p.dead=true;w.updateCushions();assert.equal(c.prop,0);assert.ok(c.fall);run(w,80);assert.equal(w.cushions[0],c);assert.equal(c.fall,false);});
test('cushion can be dropped in midair, settles, and has no ordinary attack collision or lifetime',()=>{const {w,a}=scene(1);place(w,a,x0,-180);const c=plant(w,a);assert.ok(c.fall||c.y<0);run(w,100);assert.equal(c.fall,false);assert.ok(c.y<=0);assert.ok(!w.props.some(p=>p.id===c.id));});
test('own time stop permits planting and queues detonation; reveal completes before blast',()=>{const {w,a,d}=scene();w.beginStop(a,'full',200);w.computeFrozen();const c=plant(w,a);place(w,a,x0-160);d.x=c.x+20;d.y=0;d.room=1;const hp=d.hp;pop(w,a);assert.ok(c.queued);assert.equal(d.hp,hp);assert.equal(w.cushions.length,1);w.endStop(w.stops[0],'manual');run(w,FT.RESUME_FRAMES-1);assert.equal(w.cushions.length,1);assert.equal(d.hp,hp);run(w,1);assert.equal(w.cushions.length,0);assert.ok(d.hp<hp);});
test('remote blast harms opponents and owner, not allies with friendly fire disabled; no extra stop',()=>{const {w,a,d,fs}=scene(3);const c=plant(w,a);place(w,a,c.x-10);place(w,d,c.x+30);place(w,fs[2],c.x-50);a.stopCharge=180;pop(w,a);assert.ok(a.hp<100&&d.hp<100);assert.equal(fs[2].hp,100);assert.equal(a.stopCharge,180);assert.equal(w.stops.length,0);assert.equal(w.cushions.length,0);});
test('guard can block cushion damage and blast launches ordinary props',()=>{const {w,a,d}=scene();const c=plant(w,a);place(w,a,x0-180);place(w,d,c.x+25);const p=w.addProp('book',c.x+25,-20,{room:1});press(w,a);run(w,5,{1:B.guard});assert.equal(d.hp,100);assert.equal(d.state,'gstun');assert.ok(Math.hypot(p.vx,p.vy)>2);assert.equal(p.owner,a.id);});
test('cover blocks the blast and remote control works across room boundaries',()=>{const {w,a,d}=scene();const c=plant(w,a);place(w,d,c.x+60);const blocker=w.addProp('vending',c.x+32,0,{room:1});assert.ok(!w.cushionClear(c.x,c.y,d.x,d.y-30));place(w,a,FT.campus.rooms[4].x0+200);assert.notEqual(a.room,c.room);pop(w,a);assert.equal(d.hp,100);assert.equal(w.cushions.length,0);});
test('a hit during placement does not create a charge or counter-trigger a mini stop',()=>{const {w,a,d}=scene();place(w,d,a.x+35);d.face=-1;const m=FT.fighters.canary.moves['5L'];w.step({1:B.light});run(w,m.s-1);press(w,a);run(w,30);assert.ok(a.hp<100);assert.equal(w.cushions.length,0);assert.equal(w.stops.length,0);});
test('any player can remove cushion from teammate with F, throw with F, and owner still detonates',()=>{
 const {w,a,d,fs}=scene(3);place(w,d,a.x+34);const c=w.plantCushion(a)&&w.cushions[0];assert.equal(c.target,d.id);
 d.x+=100;w.updateCushions();assert.ok(c.x>d.x-40&&c.x<d.x+40);
 const ally=fs[2];ally.team=d.team;place(w,ally,d.x-35);w.step({[ally.seat]:B.interact});assert.equal(c.carrier,ally.id);assert.equal(c.target,0);assert.equal(ally.carry.type,'cushion');assert.equal(c.owner,a.id);
 run(w,1);w.step({[ally.seat]:B.interact|B.left});assert.equal(c.carrier,0);assert.equal(ally.carry,null);assert.ok(c.vx<0);assert.equal(c.owner,a.id);assert.equal(w.triggerCushion(ally),false);
 assert.equal(w.triggerCushion(a),true);w.updateCushions();assert.equal(w.cushions.length,0);
});
test('carried charge can be triggered by its owner; carrier reference clears after burst',()=>{
 const {w,a,d}=scene();const c=w.plantCushion(a)&&w.cushions[0];place(w,d,c.x-15);assert.ok(w.takeCushion(d,c));assert.equal(c.owner,a.id);assert.ok(w.triggerCushion(a));w.updateCushions();assert.equal(d.carry,null);assert.equal(w.cushions.length,0);
});
test('a thrown cushion attaches without detonating or changing owner; can be removed again',()=>{
 const {w,a,d}=scene();const c=w.plantCushion(a)&&w.cushions[0];assert.ok(w.takeCushion(a,c));place(w,d,a.x+95);assert.ok(w.releaseCushion(a,true,0,1));for(let i=0;i<12&&!c.target;i++)w.updateCushions();assert.equal(c.target,d.id);assert.equal(c.owner,a.id);assert.equal(c.queued,false);assert.equal(d.hp,100);assert.ok(w.takeCushion(d,c));assert.equal(c.carrier,d.id);
});
test('a thrown cushion can adhere to a solid prop rather than pass through it',()=>{
 const {w,a}=scene(1);const c=w.plantCushion(a)&&w.cushions[0];assert.ok(w.takeCushion(a,c));const p=w.addProp('vending',a.x+100,0,{room:a.room,grounded:true});assert.ok(w.releaseCushion(a,true,0,1));for(let i=0;i<15&&!c.prop;i++)w.updateCushions();assert.equal(c.prop,p.id);assert.equal(c.queued,false);
});
test('unsupported placement in open background falls all the way to a physical floor',()=>{
 const {w,a}=scene(1);place(w,a,x0,-220);assert.ok(w.plantCushion(a));const c=w.cushions[0];assert.equal(c.fall,true);assert.equal(c.surface,null);
 for(let i=0;i<10;i++){w.updateCushions();assert.ok(c.fall);assert.equal(c.surface,null);}
 for(let i=0;i<100&&c.fall;i++)w.updateCushions();assert.equal(c.fall,false);assert.ok(c.surface||c.lift>=0);assert.ok(w.cushionFloor(c.x,c.y+5.8,c.y+6.2));
});
test('thrown cushion contacts real solid wall and stores its physical collider',()=>{
 const {w,a}=scene(1);const wall=FT.campus.solids.find(s=>s.x0===1240&&s.y0<-150&&s.y1>-150)||FT.campus.solids.find(s=>s.x1-s.x0>=20&&s.x1-s.x0<=45&&s.y1-s.y0>100&&s.y0<-150&&s.y1>-150);assert.ok(wall);
 const c={id:999,owner:a.id,team:a.team,x:wall.x0-22,y:-150,room:w.roomAt(wall.x0-22,-150),ang:0,fall:true,vx:12,vy:0,flight:60,carrier:0,target:0,prop:0,lift:-1,surface:null};w.cushions.push(c);
 for(let i=0;i<5&&c.fall;i++)w.updateCushions();assert.equal(c.fall,false);assert.equal(c.surface.type,'solid');assert.equal(FT.campus.solids[c.surface.id],wall);assert.ok(Math.abs(c.x-wall.x0+5.5)<.001);
});
