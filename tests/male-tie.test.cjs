const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const f of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim'])require('../docs/js/'+f+'.js');
const R=FT.CharReforged,T=R.MaleTie,pose={...FT.AnimCore.DEFS.canary.poses.ready,yaw:45,lean:10};
function drive(s,i,extra={}){return T.update(s,{time:i/60,dt:1/60,x:0,y:0,vx:0,vy:0,yaw:45,face:1,lean:10,...extra});}
test('tie springs respond to motion, lag across links, settle, and remain bounded',()=>{
 const s=T.create(),rest=drive(s,0);let moving;for(let i=1;i<32;i++)moving=drive(s,i,{vx:10,lean:35});assert.notDeepEqual(moving,rest);assert(moving.p.some(v=>v>.2));assert(moving.s.some(v=>Math.abs(v)>.1));assert(moving.p.some((v,i)=>i&&v!==moving.p[i-1]));
 let calm;for(let i=32;i<160;i++)calm=drive(s,i,{lean:0});assert(calm.p.every(v=>v<.15));assert(calm.s.every(v=>Math.abs(v)<.08));
 for(let i=160;i<280;i++){const m=drive(s,i,{vx:14*Math.sin(i),vy:14*Math.cos(i),yaw:5*i,face:i%2?1:-1,lean:70*Math.sin(i)});assert(m.p.every(v=>v>=0&&v<=1.375));assert(m.s.every(v=>Math.abs(v)<=.8));}
});
test('tie remains frozen in hitstop / time stop and duplicate rendering cannot advance it',()=>{
 const state=FT.UniformCloth.create(),f={char:'dummy',x:0,y:0,vx:12,vy:0,face:1};const o={clothState:state,hairDt:1/60};let prev;
 for(let i=0;i<24;i++)prev=R.tieFor(f,pose,{...o,hairTime:i/60});
 const raw=JSON.stringify(state.maleTie);assert.deepEqual(R.tieFor({...f,vx:-12},pose,{...o,hairTime:23/60}),prev);assert.equal(JSON.stringify(state.maleTie),raw);
 for(let i=24;i<50;i++)assert.deepEqual(R.tieFor({...f,frozen:true,vx:-9},pose,{...o,hairTime:i/60}),prev);
 assert.deepEqual(R.tieFor({...f,hitstop:1},pose,{...o,hairTime:50/60}),prev);assert.deepEqual(R.tieFor(f,pose,{...o,hairTime:51/60,hairFrozen:true}),prev);
 assert.deepEqual(R.tieFor({...f,frozen:true},pose,{...o,hairTime:2}),prev);
 const independent=FT.UniformCloth.create();assert.notDeepEqual(R.tieFor(f,pose,{...o,clothState:independent,hairTime:2}),prev);
});
test('tie ribbon is collar anchored, fixed-length, body-front bounded and included in native cache key',()=>{
 const draw=tie=>R.celFor(pose,FT.CanaryArt.UNIFORMS[0],{char:'dummy',density:2,volume:true,tie});
 const a=draw({p:[0,0,0,0],s:[0,0,0,0]}),b=draw({p:[.65,.75,.9,1.15],s:[.2,.4,.6,.65]});assert.notDeepEqual(a.u,b.u);assert.deepEqual(a.out.joints,b.out.joints);assert.deepEqual(a.out.hands,b.out.hands);
 const p=a.out.secondary.tie,q=b.out.secondary.tie;assert.deepEqual(p[0],q[0]);for(const points of [p,q]){assert.equal(points.length,T.N+1);for(let i=1;i<points.length;i++)assert(Math.abs(Math.hypot(...points[i].map((v,j)=>v-points[i-1][j]))-T.L)<1e-8);}
 const again=draw({p:[0,0,0,0],s:[0,0,0,0]});assert.equal(a,again);
});
test('normal draw path advances the tie from the existing per-fighter cloth state',()=>{
 const f={char:'dummy',x:0,y:0,vx:14,vy:0,face:1,uniform:0};const state=FT.UniformCloth.create();const o={reforgedPose:pose,clothState:state,hairDt:1/60};const a=R.draw(null,f,{...o,hairTime:0});let b;for(let i=1;i<=30;i++)b=R.draw(null,f,{...o,hairTime:i/60});assert.notDeepEqual(a.secondary.tie,b.secondary.tie);const c=R.draw(null,{...f,frozen:true},{...o,hairTime:31/60});assert.deepEqual(c.secondary.tie,b.secondary.tie);assert.deepEqual(a.hand,b.hand);
});
test('tie centerline clears the same jacket envelope through all eight headings and motion extremes',()=>{
 const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]);
 for(const lean of [-65,-30,0,30,65])for(let yaw=-180;yaw<180;yaw+=45)for(const tie of [{p:[0,0,0,0],s:[0,0,0,0]},{p:[.1,.3,.55,.8],s:[-.7,.7,-.7,.7]},{p:[1.35,1.35,1.35,1.35],s:[.78,.78,.78,.78]}]){
  const p={...pose,lean,yaw},rig=R.skeleton(R.preparePose(p)),shape=R.maleTorsoShape(rig,p),cel=R.celFor(p,FT.CanaryArt.UNIFORMS[0],{char:'dummy',density:2,volume:true,tie}),points=cel.out.secondary.tie;
  assert(Math.abs(dot(sub(points[0],rig.hip),shape.m))<1e-8);
  for(let i=1;i<points.length;i++){assert(Math.abs(Math.hypot(...sub(points[i],points[i-1]))-T.L)<1e-8);for(let j=0;j<=20;j++){const u=j/20,q=sub(points[i-1].map((x,k)=>x+(points[i][k]-x)*u),rig.hip),h=dot(q,shape.up)/shape.len;assert(dot(q,shape.n)>=shape.front(h)+.479,`clearance ${lean} ${yaw} ${i} ${j}`);}}
 }
});
