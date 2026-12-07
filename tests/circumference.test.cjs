const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');FT.PixKit={};for(const m of ['hub-world','hub','noncannon'])require('../docs/js/'+m+'.js');
const N=FT.NonCannon,{FOCAL,pf}=N.layout,eps=1e-7;
const close=(a,b,t=eps)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
const project=(x,layer,depth,cam)=>N.sceneProjection(x,layer,depth,cam,1,640,470,412);
test('the outer circumference is six times the menu circumference with reversible radial transitions',()=>{
 assert.equal(N.playSpan,N.span*6);for(let x=200;x<200+N.span;x+=7)close(N.toMenu(N.toPlay(x)),x);
 for(let x=200;x<N.playRight;x+=13)close(N.toPlay(N.toMenu(x)),x);
});
test('camera follows a complete lap without a coordinate teleport',()=>{
 const c={x:NaN};N.advanceCamera(c,600,600,1,1/60);let previous=c.x;
 for(let i=0;i<1400;i++){const target=N.wrapX(600+i*8,N.playSpan);N.advanceCamera(c,600,target,1,1/60);assert.ok(Math.abs(c.x-previous)<12);previous=c.x;}
 assert.ok(c.x>600+2*N.playSpan);const before=c.x;N.advanceCamera(c,600,600,0,1/60);assert.ok(Math.abs(c.x-before)<=N.playSpan/2);
});
test('projection is periodic and the far side is visible, small and deep',()=>{
 const cam=N.toPlay(600),near=project(cam,1,1,cam),far=project(cam+N.playSpan/2,1,1,cam);
 assert.equal(near.x,640);assert.equal(near.scale,1.12);assert.ok(far.visible);assert.ok(far.scale<near.scale*.4);assert.ok(far.fy<near.fy-100);close(far.x,640);
 for(let d of [-600,-100,0,100,600]){const a=project(cam+d,1,1,cam),b=project(cam+d+N.playSpan,1,1,cam);close(a.x,b.x);close(a.fy,b.fy);close(a.scale,b.scale);}
});
test('tangent motion preserves the local horizontal fighting scale',()=>{
 const cam=N.toPlay(600),a=project(cam,1,1,cam),b=project(cam+40,1,1,cam);close(b.x-a.x,40*1.12);assert.ok(a.scale-b.scale<.01);
});
test('opposite point passes smoothly across the rear without a screen jump',()=>{
 const cam=N.toPlay(600),a=project(cam+N.playSpan/2-.01,1,1,cam),b=project(cam+N.playSpan/2+.01,1,1,cam);assert.ok(Math.abs(a.x-b.x)<.1);assert.ok(Math.abs(a.fy-b.fy)<.01);
});
test('the menu retains original target positions while foreground projection can reveal the opposite arc',()=>{
 const cam=N.toPlay(600);for(const t of N.targets){const p=project(t.x,0,0,cam);close(p.x,640+t.x-600);close(p.fy,470);close(p.scale,1);}
 const far=project(cam+N.playSpan/2,1,0,cam);assert.ok(far.visible&&far.scale<.5);
});
test('ripple coordinates invert the authored floor projection at near and rear contacts',()=>{
 const cam=N.toPlay(600);for(const x of [cam,cam+80,cam+N.playSpan/4,cam+N.playSpan/2]){
  const p=project(x,1,1,cam),q=N.screenFloorPoint(p.x,p.fy,640,470,412,1),k=pf(q.z);close(640+(q.x-600)*k,p.x);close(412+58*k,p.fy);assert.ok(q.z>-FOCAL);
 }
});
test('shortest ring distances agree at the seam in both directions',()=>{
 close(N.ringDelta(207,N.playRight-3,N.playSpan),10);close(N.ringDelta(N.playRight-3,207,N.playSpan),-10);
});

test('remote orb bodies and label footprints remain separated through every viewing angle, all menu rows',()=>{
 for(const row of [N.targets,N.onlineTargets,N.gatewayTargets])for(let angle=0;angle<360;angle+=2){
  const cam=200+N.playSpan*angle/360,S=1.5,hy=450,oy=hy+58*S,cx=768;
  const views=row.map(t=>{const p=N.sceneProjection(t.x,0,1,cam,S,cx,oy,hy);return {id:t.i,sx:p.x,sy:p.fy+t.y*p.scale,r:t.r*p.scale,far:p.far,labelHalf:Math.max(t.r*p.scale,t.upper.length*3.3*S*.65),labelHeight:21*S};});
  N.separateOrbViews(views,S,1);
  for(let i=0;i<views.length;i++)for(let j=0;j<i;j++){
   const a=views[i],b=views[j],ar=a.r*1.42,br=b.r*1.42,aw=Math.max(ar,a.labelHalf),bw=Math.max(br,b.labelHalf);
   assert.ok(Math.abs(a.sx-b.sx)>=aw+bw+6*S-1e-6||a.sy+ar+6*S<=b.sy-br-b.labelHeight+1e-6||b.sy+br+6*S<=a.sy-ar-a.labelHeight+1e-6,`overlap at ${angle}: ${a.id}/${b.id}`);
   assert.ok(Number.isFinite(a.sy));
  }
 }
});
test('orb layout does not move native hit geometry on the interactive inner ring',()=>{
 const views=[{id:0,sx:100,sy:100,r:40,far:.5,labelHalf:55,labelHeight:25},{id:1,sx:100,sy:100,r:40,far:0,labelHalf:55,labelHeight:25}],copy=structuredClone(views);
 N.separateOrbViews(views,1,0);assert.deepEqual(views,copy);
});
test('both viewing directions expose the other ring and the shared wave can reach its floor contact',()=>{
 const cam=N.toPlay(600),inner=project(600,0,1,cam),outer=project(cam,1,1,cam),back=project(cam+N.playSpan/2,1,0,cam),menu=project(600,0,0,cam);
 assert.ok(inner.visible&&back.visible);assert.ok(inner.fy<outer.fy-70);assert.ok(back.fy<menu.fy-25);
 assert.ok(outer.scale>inner.scale*1.7&&back.scale<menu.scale*.35);
 for(const [a,b] of [[inner,outer],[outer,inner],[back,menu],[menu,back]]){
  const q=N.screenFloorPoint(a.x,a.fy,640,470,412,1),r=N.screenFloorPoint(b.x,b.fy,640,470,412,1);
  const t=Math.hypot(q.x-r.x,q.z-r.z)/380;assert.ok(t>0&&t<8,`travel time ${t}`);
 }
});

test('background sphere center, radius and reflection anchor are invariant through a full camera lap and a jump',()=>{
 const frame=N.layout.cameraFrame(1280,720,null);
 for(const row of [N.targets,N.onlineTargets,N.gatewayTargets])for(const t of row){
  const expected=N.remoteOrbAnchor(t,frame);
  for(let angle=0;angle<360;angle+=3){
   const jump=N.layout.cameraFrame(1280,720,{y:-angle});
   const q=N.sceneProjection(t.x,0,1,200+N.playSpan*angle/360,jump.S,640,jump.oy,jump.hy);
   const anchor=N.remoteOrbAnchor(t,frame);assert.deepEqual(anchor,expected);assert.ok(anchor.fy>anchor.sy&&anchor.r>0);assert.ok(Number.isFinite(q.fy));
  }
 }
});
