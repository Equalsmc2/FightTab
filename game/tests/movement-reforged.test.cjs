const test=require("node:test"),assert=require("node:assert/strict"),FT=require("./load.cjs");
const {B,NO_AUTO}=FT.util,P=FT.fighters.canary;
function scene(target=false,face=1){
  const w=new FT.World({mode:"practice",noProps:true,seed:24});
  const a=w.addFighter({team:0,seat:0});Object.assign(a,{x:1700,y:0,room:1,face});
  const d=target?w.addFighter({team:1,seat:1}):null;if(d)Object.assign(d,{x:a.x+38*face,y:0,room:1,face:-face});
  const log=[],states=new Set();
  const tick=(b=0,other=0)=>{w.step({0:b,1:other});log.push(...w.events);states.add(a.state);};
  const run=(n,b=0,other=0)=>{for(let i=0;i<n;i++)tick(b,other);};
  return {w,a,d,tick,run,log,states};
}
test("ground acceleration, coasting and deliberate reversal",()=>{
 const {a,tick,run}=scene();tick(B.right);assert.equal(a.vx,P.accel);run(Math.ceil(P.run/P.accel),B.right);assert.equal(a.vx,P.run);
 tick();assert.ok(Math.abs(a.vx-(P.run-P.brake))<.001);const v=a.vx;tick(B.left);assert.ok(v-a.vx>P.brake);run(Math.ceil(P.run/P.reverse)+2,B.left);assert.ok(a.vx<0);
});
test("early, intermediate and full jump heights are strictly ordered",()=>{
 const arc=n=>{const {a,tick}=scene();let h=0;for(let i=0;i<65;i++){tick(i<n?B.jump:0);h=Math.max(h,-a.y);}return h;};
 const heights=[1,6,12,50].map(arc);assert.ok(heights.every((h,i)=>!i||h>heights[i-1]));
});
test("dash jump carries overspeed through startup, air steering and touchdown",()=>{
 const {a,run,tick}=scene();run(12,B.right);tick(B.right|B.dash);run(3,B.right);const v=a.vx;
 tick(B.right|B.jump);run(3,B.right|B.jump);assert.ok(!a.grounded&&a.vx>v*.9);
 for(let i=0;i<60&&!a.grounded;i++)tick(B.right);assert.ok(a.grounded&&a.vx>=P.run-.1);
});
test("coyote jump retains the air jump only inside the grace window",()=>{
 function walk(n){const s=scene();s.w.staticPlats.push({id:"rim",kind:"ledge",x0:1600,x1:1704,y0:-200,y1:-200});
   Object.assign(s.a,{y:-200,vx:7});s.tick(B.right);s.run(n,B.right);s.tick(B.jump|B.right);return s;}
 const early=walk(4);assert.equal(early.a.jumps,1);assert.ok(early.a.vy<0);
 early.tick();early.tick(B.jump);early.tick();early.tick(B.jump);assert.equal(early.log.filter(e=>e.t==="jump2").length,1);
 assert.equal(walk(8).a.jumps,0);
});
test("prelanding jump and dash plus hitstop buffering",()=>{
 for(const btn of ["dash","jump"]){const s=scene();Object.assign(s.a,{y:-6,vy:8,state:"air",grounded:false,airDash:0,jumps:0});
 s.tick(B[btn]|B.right);s.run(3,B.right);assert.ok(s.states.has(btn==="jump"?"squat":"dash"));}
 const s=scene();s.a.hitstop=12;s.tick(B.jump);s.run(12);assert.equal(s.a.state,"squat");
});
test("one air dash or dodge per airtime, backdash preserves facing and exit velocity",()=>{
 const s=scene();Object.assign(s.a,{y:-220,state:"air",grounded:false});s.tick(B.left|B.dash);
 assert.equal(s.a.face,1);assert.ok(s.a.vx<0&&s.a.backDash);s.run(P.airDash.frames);assert.ok(Math.abs(s.a.vx+P.airDash.speed*P.retention)<.001);
 s.tick(B.guard|B.dash);assert.notEqual(s.a.state,"adodge");assert.equal(s.a.airDash,0);
});
for(const face of [-1,1])test("pursuit has five physical hits at three tap cadences, facing "+face,()=>{
 for(const cadence of [5,12,18]){const s=scene(true,face);for(let i=0;i<108;i++){const x=s.a.x,y=s.a.y;
 s.tick(i===0?B.up|B.light:i%cadence===0?B.light:0);assert.ok(Math.abs(x-s.a.x)<18&&Math.abs(y-s.a.y)<21);}
 const hits=s.log.filter(e=>e.t==="hit"&&e.by===s.a.id).map(e=>e.move);
 assert.deepEqual(hits.slice(0,5),P.pursuitRoute);assert.equal(hits.filter(m=>m==="flightMeteor").length,1);}
});
test("running forward light stays forward light; only up light opens pursuit",()=>{
 for(const face of [-1,1]){const s=scene(true,face);s.a.vx=P.run*face;s.tick((face===1?B.right:B.left)|B.light);assert.equal(s.a.move,"6L");assert.equal(s.a.face,face);
 const t=scene(true,face);t.a.vx=P.run*face;t.tick(B.up|B.light);assert.equal(t.a.move,P.pursuitRoute[0]);}
 const t=scene(true);t.tick(B.light);assert.equal(t.a.move,"5L");
});
test("no pursuit after whiff, hold, guard, escape, manual branch or opt-out",()=>{
 for(const mode of ["whiff","hold","block","escape","manual","optout"]){const s=scene(true);
 if(mode==="whiff")s.d.x+=220;if(mode==="block")s.run(11,0,B.guard);
 for(let i=0;i<100;i++){let b=i===0?B.up|B.light:i%8===0?B.light:0;
 if(mode==="hold")b=B.light|(i===0?B.up:0);if(mode==="optout")b|=NO_AUTO;if(mode==="manual"&&i>=8)b=i%8===0?B.medium:0;
 s.tick(b,mode==="block"?B.guard:mode==="escape"&&s.d.combo.hits>=3?B.dash:0);}
 assert.ok(!s.log.some(e=>e.t==="hit"&&e.move==="flightMeteor"),mode);
 if(mode==="escape")assert.ok(s.log.some(e=>e.t==="escape"));if(mode==="manual")assert.ok(s.log.some(e=>e.t==="swing"&&e.move==="5M"));
 if(mode==="hold")assert.equal(s.a.atkSerial,1);if(mode==="optout")assert.equal(s.log.find(e=>e.t==="swing").move,"8L");}
});
for(const mode of ["vault","slide"])test("real desk route "+mode,()=>{
 const s=scene(),p=s.w.addProp("desk",1795,0,{grounded:true});for(let i=0;i<(mode==="slide"?65:45);i++)s.tick(B.right|(mode==="vault"?B.up:i>=10?B.down:0));
 assert.ok(s.states.has(mode));assert.ok(s.a.x>p.x+p.w/2);assert.equal(p.x,1795);if(mode==="slide")assert.equal(s.a.y,0);
});
test("ledge catch, mantle and wall kick never refresh resources on contact",()=>{
 for(const ledge of [false,true]){const s=scene(),p=s.w.addProp("locker",1795,0,{grounded:true});
 Object.assign(s.a,{x:p.x-p.w/2-s.a.w/2-1,y:ledge?-75:-18,vy:1,vx:3,grounded:false,state:"air",jumps:0,airDash:0,lassoUsed:true});
 s.tick(B.right|(ledge?B.up:0));assert.equal(s.a.state,ledge?"ledge":"wallslide");assert.equal(s.a.airDash,0);assert.ok(s.a.lassoUsed);
 if(ledge){s.run(20,B.up|B.right);assert.ok(s.states.has("mantle"));assert.equal(s.a.y,-p.h);}
 else{s.tick(B.jump);assert.ok(s.a.vx<0&&s.a.vy<0&&s.a.wallSpent);assert.equal(s.a.jumps,0);}}
});
test("cart rider inherits takeoff velocity; cans cannot support fighters",()=>{
 const s=scene(),p=s.w.addProp("cart",1700,0,{grounded:true,vx:4});Object.assign(s.a,{y:-p.h,ground:p});
 s.run(5);assert.ok(Math.abs(s.a.x-p.x)<.01);s.tick(B.jump);s.run(2,B.jump);assert.ok(!s.a.grounded&&s.a.vx>2.8);
 const t=scene();t.w.addProp("can",1700,0,{grounded:true});Object.assign(t.a,{y:-30,vy:6,grounded:false,state:"air"});t.run(16);assert.equal(t.a.y,0);
});
test("fresh guard techs both floor and wall knockback",()=>{
 for(const wall of [false,true]){const s=scene();Object.assign(s.a,{y:-5,state:"tumble",grounded:false,hs:40,vy:8,vx:wall?11:2});
 if(wall)s.w.addProp("locker",s.a.x+37,0,{grounded:true});s.tick(B.guard|B.left);assert.ok(s.log.some(e=>e.t==="tech"));assert.equal(s.a.state,wall?"recover":"landroll");}
});
test("air throw requires contact and can be teched",()=>{
 for(const tech of [true,false]){const s=scene(true);for(const f of [s.a,s.d])Object.assign(f,{y:-200,state:"air",grounded:false});
 s.tick(B.grab);s.run(5);assert.equal(s.a.state,"hold");if(tech){s.tick(0,B.grab);assert.ok(s.log.some(e=>e.t==="tech"));}else{s.tick(B.heavy|B.up);assert.ok(s.d.hp<100);}}
});
test("ropes in both gyms preserve spent net, jump and dash",()=>{
 for(const rope of new FT.World({noProps:true}).climbs.filter(l=>l.kind==="rope")){const s=scene();
 Object.assign(s.a,{x:(rope.x0+rope.x1)/2,y:-100,room:s.w.roomAt(rope.x0,-120),grounded:false,state:"air",jumps:0,airDash:0,lassoUsed:true});
 s.run(20,B.up);assert.equal(s.a.state,"climb");assert.ok(s.a.y<-150);s.tick(B.jump|B.right);
 assert.ok(s.a.vx>5&&s.a.vy<0);assert.equal(s.a.jumps,0);assert.equal(s.a.airDash,0);assert.equal(s.a.lassoUsed,true);}
});
test("bot vaults a desk with ordinary inputs while carrying an enemy banner",()=>{
 const s=scene(),p=s.w.addProp("desk",1795,0,{grounded:true}),bot=new FT.Bot(0,"hard",4);
 s.w.opt.mode="rivalry";Object.assign(s.w.banners[1],{x:s.a.x+20,y:0,room:1});
 assert.ok(s.w.grabBanner(s.a,{x0:s.a.x,x1:s.a.x+60,y0:-80,y1:2}));
 for(let i=0;i<48;i++)s.tick(bot.walkTo(s.w,s.a,2120,0,"walk"));
 assert.ok(s.states.has("vault"));assert.ok(s.a.x>p.x+p.w/2);assert.equal(s.a.banner,1);
});

test("weighted release is slower but preserves more inertia than the 1.4.0 preset",()=>{
 const old=FT.movementPresets["Expressive Momentum (1.4.0)"];
 assert.ok(P.run<old.run && P.accel<old.accel && P.brake<old.brake && P.reverse<old.reverse);
 assert.ok(P.retention>old.retention && P.airDash.speed>P.run*1.5 && P.dash.speed>P.run*1.5);
 function measure(profile){const {a,tick}=scene();a.practiceProfile={...P,...profile};let n=0;while(a.vx<profile.run-.001&&n++<60)tick(B.right);const x=a.x;let t=0;while(a.vx>0&&t++<60)tick();return {n,t,coast:a.x-x};}
 const before=measure(old),after=measure(P);assert.ok(after.n>before.n && after.t>before.t && after.coast>before.coast);
});
