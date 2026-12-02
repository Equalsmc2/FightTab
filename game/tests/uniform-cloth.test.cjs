const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const n of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+n+'.js');
const C=FT.UniformCloth,R=FT.CharReforged,A=FT.CanaryAnim;
const tick=(s,i,vx=0,vy=0,extra={})=>C.update(s,{time:i/60,dt:1/60,x:i*.1,y:0,vx,vy,...extra});
test('cloth lags and settles; springs stay finite and bounded during acceleration and reversal',()=>{
 const s=C.create();tick(s,0);for(let i=1;i<40;i++)tick(s,i,8);assert.ok(C.sample(s).sway< -1);assert.ok(C.sample(s).flap>1);
 for(let i=40;i<80;i++)tick(s,i,-8,-7);assert.ok(C.sample(s).sway>1);assert.ok(C.sample(s).drop>0);for(let i=80;i<250;i++)tick(s,i);assert.equal(C.sample(s).sway,0);assert.equal(C.sample(s).flap,0);assert.ok(s.values.every(Number.isFinite));
});
test('freeze and layered draws do not integrate; reset on a large jump',()=>{
 const s=C.create();for(let i=0;i<20;i++)tick(s,i,6);const before=C.sample(s);for(let i=20;i<45;i++)tick(s,i,-9,9,{frozen:true});assert.deepEqual(C.sample(s),before);const snapshot=JSON.stringify(s);tick(s,44,10);assert.equal(JSON.stringify(s),snapshot);tick(s,45,0,0,{x:1000});assert.ok(Math.abs(C.sample(s).sway)<1);
});
test('skirt deformations remain finite, bounded and never lift above authored hem',()=>{
 const verts=Array.from({length:12},(_,i)=>[6*Math.cos(i*Math.PI/6),5,6*Math.sin(i*Math.PI/6)]),p=A.P.ready,s=R.skeleton(p);
 const v=C.hem(verts,s,p,{sway:2.8,drop:1.4,spread:1.5,fold:1.3});v.forEach((q,i)=>{assert.ok(q.every(Number.isFinite));assert.ok(q[1]<=verts[i][1]&&q[1]>=2);assert.ok(Math.hypot(q[0]-verts[i][0],q[2]-verts[i][2])<5);});
});
test('actual renderer uses live cloth, pins across layered draws, and preserves unmodified static art',()=>{
 const state=C.create(), f={char:'canary',face:1,x:0,y:0,vx:9,vy:0,grounded:true,state:'stand'},pose=A.P.ready,U=FT.CanaryArt.UNIFORMS[0];
 const old=R.celFor(pose,U,{}).u;let cloth;for(let i=0;i<35;i++){f.x=i*9;cloth=R.clothFor(f,pose,{clothState:state,hairTime:i/60,hairDt:1/60});}
 const live=R.celFor(pose,U,{cloth}).u;assert.ok(live.some((x,i)=>x!==old[i]));const snapshot=JSON.stringify(state);for(const layer of ['back','front'])R.draw(null,f,{reforgedPose:pose,clothState:state,hairTime:34/60,hairDt:1/60,layer});assert.equal(JSON.stringify(state),snapshot);assert.deepEqual(R.celFor(pose,U,{}).u,old);
});
