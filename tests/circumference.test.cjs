const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');FT.PixKit={};for(const m of ['hub-world','hub','noncannon'])require('../docs/js/'+m+'.js');
const N=FT.NonCannon, near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7);
const project=(x,layer,d,cam)=>N.sceneProjection(x,layer,d,cam,1,640,470,412);
test('both layers use the same world x, including both ends',()=>{
 for(let x=N.left;x<=N.playRight;x+=1)near(N.toMenu(N.toPlay(x)),x);
 assert.equal(N.boundX(N.left-1),N.left);assert.equal(N.boundX(N.playRight+1),N.playRight);
});
test('non-cannon camera stays fixed while fighters travel or depth changes',()=>{
 const camera={x:NaN};near(N.advanceCamera(camera,600,null,0,1/60),N.center);
 for(const x of [1200,450,N.playRight,200])for(let i=0;i<120;i++)near(N.advanceCamera(camera,x,x,1,1/60),N.center);
 near(camera.x,N.center);
});
test('both planes have a constant horizontal scale without periodic images',()=>{
 for(const depth of [0,.25,.5,.75,1])for(const layer of [0,1]){
 const left=project(400,layer,depth,600),right=project(500,layer,depth,600);
 near(right.x-left.x,100*left.scale);near(left.fy,right.fy);
 assert.equal(project(600+N.playSpan*2,layer,depth,600).visible,false);
 }
});
test('the back floor stays behind the gallery throughout the depth step',()=>{
 for(let i=0;i<=100;i++){const d=i/100,front=project(600,0,d,600),back=project(600,1,d,600);
 assert.ok(back.fy<front.fy&&back.scale<=front.scale);assert.ok(front.visible&&back.visible);}
});
test('projection preserves world distances for any explicit camera origin',()=>{
 for(const layer of [0,1]){const a=project(790,layer,1,620),b=project(790,layer,1,621);
 near(a.x-b.x,a.scale);near(a.fy,b.fy);}
});
test('world anchored destination bodies and labels retain clearance for every row',()=>{
 for(const row of [N.targets,N.onlineTargets,N.gatewayTargets])for(const depth of [0,.25,.5,.75,1])for(const cam of [200,700,N.playRight]){
 const v=row.map(t=>{const p=project(t.x,0,depth,cam);return {x:p.x,extent:Math.max(t.r*1.42,t.upper.length*4)*p.scale};});
 for(let i=1;i<v.length;i++)assert.ok(v[i].x-v[i-1].x>v[i].extent+v[i-1].extent+8);
 }
});
test('both real contact points invert to the ripple plane, within one wave lifetime',()=>{
 for(const d of [0,.5,1]){const contacts=[0,1].map(l=>{const p=project(700,l,d,650),q=N.screenFloorPoint(p.x,p.fy,640,470,412,1),k=N.layout.pf(q.z);
 near(640+(q.x-600)*k,p.x);near(412+58*k,p.fy);return q;});
 const [a,b]=contacts,seconds=Math.hypot(a.x-b.x,a.z-b.z)/380;assert.ok(seconds>0&&seconds<8);}
});

test('all destination bodies and labels fit every supported viewport; active floor edges coincide with screen edges',()=>{
 for(const [W,H] of [[1280,720],[1536,864],[800,600],[480,800],[2560,1080],[3440,1440],[320,568],[5120,1440]])for(const depth of [0,.25,.5,.75,1])for(const room of [{},{gateway:true},{online:true}]){
   const f=N.layout.cameraFrame(W,H,null,depth),d=N.stageDiagnostics(W,H,depth,room),S=f.S;
   assert.equal(d.orbs.length,N.roomTargets(room).length);
   assert.ok(d.front<H&&d.back<d.front&&d.horizon>0);
   for(const o of d.orbs){const t=N.roomTargets(room).find(t=>t.id===o.id),ext=Math.max(o.r*1.42,t.upper.length*4*S,13*S);assert.ok(o.x-ext>=0&&o.x+ext<=W,`${W}x${H} ${o.id} ${depth}`);assert.ok(o.y-o.r>d.back,`separation ${o.id} at ${W}x${H}`);}
   for(let i=1;i<d.orbs.length;i++)near(d.orbs[i].x-d.orbs[i-1].x,d.orbs[1].x-d.orbs[0].x);
   const layer=depth===1?1:0,a=N.sceneProjection(N.left,layer,depth,N.center,S,f.cx,f.oy,f.hy),b=N.sceneProjection(N.playRight,layer,depth,N.center,S,f.cx,f.oy,f.hy);
   near(a.x,f.left);near(b.x,f.right);near(d.left,room.online?f.left:0);near(d.right,room.online?f.right:W);if(W/N.span<=H/720){near(a.x,0);near(b.x,W);}
   for(const y of [0,-100,-225,-380])assert.deepEqual(N.layout.cameraFrame(W,H,{x:200,y},depth),f);
 }
});

test('all four studies are local art presets and preserve the same physical stage',()=>{
 const state={},row=N.targets.map(t=>[t.id,t.x,t.y,t.r]);
 assert.deepEqual(N.studies.map(x=>x.id),['chamber','vastness','continuity','original']);
 for(let i=0;i<4;i++){assert.equal(N.studyIndex(N.studies[i].id),i);assert.ok(N.chooseStudy(state,i));assert.equal(state.study,i);assert.deepEqual(N.targets.map(t=>[t.id,t.x,t.y,t.r]),row);assert.equal(N.span,1070);}
 assert.equal(N.chooseStudy(state,4),false);assert.equal(state.study,3);assert.equal(N.studyIndex('invalid'),3);assert.equal(N.studyIndex(null),3);
});

test('spatial reference preserves requested width, lane separation and original orb radii',()=>{
 assert.equal(N.span,1070);assert.equal(N.layout.BACK_Z,350);
 const base=[38,37,38,37,39,35,34];
 for(let i=0;i<N.targets.length;i++){const t=N.targets[i];near(t.r,base[i]);assert.ok(t.y+t.r<=-5+1e-9);}
});
test('classic fallback keeps a stable horizontal scale and fits both lanes',()=>{
 const a=N.layout.cameraFrame(1280,720,null,0),b=N.layout.cameraFrame(1280,720,null,1);near(a.S,b.S);
 for(const d of [0,.25,.5,.75,1]){const f=N.layout.cameraFrame(1280,720,null,d);for(const layer of [0,1]){const p=N.sceneProjection(N.left,layer,d,N.center,f.S,f.cx,f.oy,f.hy),q=N.sceneProjection(N.playRight,layer,d,N.center,f.S,f.cx,f.oy,f.hy);near(q.x-p.x,N.span*f.S);near(p.scale,f.S);assert(p.fy<720);}}
});
 test('ripple crest follows exact ground contact and preserves visible width and strength across both planes',()=>{
 for(const d of [0,.5,1]){const f=N.layout.cameraFrame(1280,720,null,d);for(const layer of [0,1]){const p=N.sceneProjection(800,layer,d,N.center,f.S,f.cx,f.oy,f.hy),q=N.screenFloorPoint(p.x,p.fy,f.cx,f.oy,f.hy,f.S);const c=N.rippleCrest({...q,amp:.24,age:.35},f);near(c.x,p.x);near(c.y,p.fy);assert.ok(c.width>=1.5&&c.alpha>.2&&c.radius>40);assert.equal(N.rippleCrest({...q,amp:.24,age:8},f),null);}}
 });

test('perspective lab shares an exact pinhole ground projection and shader inverse',()=>{
 for(const [W,H] of [[1280,720],[800,600],[480,800],[2560,1080]])for(const d of [0,.25,.5,.75,1]){
   const f=N.layout.virtualCameraFrame(W,H,d);
   for(const layer of [0,.25,.5,.75,1])for(const x of [N.left,800,N.center,N.playRight]){
     const a=N.layout.virtualPlane(f,x,layer),p=N.layout.virtualPoint(f,x,0,N.layout.BACK_Z*layer);
     near(a.x,p.x);near(a.fy,p.y);near(a.scale,p.scale);
     const q=N.screenFloorPoint(a.x,a.fy,f.cx,f.oy,f.hy,f.S,f.F);
     near(q.x,600+x-N.center);near(q.z,N.layout.BACK_Z*layer);
     near(a.scale,f.S*f.F/(f.F+q.z));
   }
   const a=N.layout.virtualPlane(f,N.center,0),b=N.layout.virtualPlane(f,N.center,1);
   near(b.scale,a.scale*f.F/(f.F+N.layout.BACK_Z));assert(b.fy<a.fy&&a.fy<H);
   for(const room of [{virtualCamera:true},{virtualCamera:true,online:true},{virtualCamera:true,gateway:true}]){
     const diag=N.stageDiagnostics(W,H,d,room);assert.equal(diag.orbs.length,N.roomTargets(room).length);
     for(const o of diag.orbs){assert(o.x-o.r>0&&o.x+o.r<W);assert(o.y-o.r>0&&o.y+o.r<H);}
   }
 }
 const a=N.layout.virtualCameraFrame(1280,720,0),b=N.layout.virtualCameraFrame(1280,720,1);
 near(a.pitch,22*Math.PI/180);near(b.pitch,-9*Math.PI/180);near(a.height,45);near(b.height,360);near(a.distance,550);near(b.distance,550);near(a.fov,28*Math.PI/180);near(b.fov,45*Math.PI/180);
});

test('reactive grid vertices stay grounded at rest and move under a real wave',()=>{
 const f=N.layout.virtualCameraFrame(1280,720,0);
 for(const layer of [0,1]){
   const z=N.layout.BACK_Z*layer,x=600+120;
   const p=N.layout.virtualPoint(f,N.center+120,0,z),a=N.layout.gridVertex(f,[],x,z);
   near(a.x,p.x);near(a.y,p.y);near(a.energy,0);
   const wave={x:x-124,z,amp:.75,age:.3},b=N.layout.gridVertex(f,[wave],x,z);
   assert(b.energy>.1);assert(Math.abs(b.y-a.y)>.3);
 }
});

test('offline portal bounds are the actual projected screen edges at every depth and viewport',()=>{
 for(const [W,H] of [[1280,720],[480,800],[2560,1080]])for(const d of [0,.25,.5,.75,1])for(const l of [0,1]){
  const f=N.layout.virtualCameraFrame(W,H,d),b=N.layout.boundsForFrame(f,W,l,d,true);
  near(N.layout.virtualPlane(f,b.left,l).x,0);near(N.layout.virtualPlane(f,b.right,l).x,W);
  assert(b.right>b.left);
 }
});

test('cached grid wave parameters preserve the exact original vertex values',()=>{
 for(const d of [0,.3,1]){
  const f=N.layout.virtualCameraFrame(1280,720,d);
  for(const waves of [[],[{x:600,z:0,amp:.2,age:.1}],[{x:400,z:350,amp:.85,age:.32},{x:820,z:0,amp:1.9,age:.8},{x:600,z:200,amp:.6,age:2.3}]]){
   const prepared=N.layout.prepareGridWaves(waves);
   for(let x=100;x<=1100;x+=17)for(let z=-120;z<=1400;z+=23){
    const a=N.layout.gridVertex(f,waves,x,z),b=N.layout.gridVertex(f,waves,x,z,prepared);
    assert.equal(a.x,b.x);assert.equal(a.y,b.y);assert.equal(a.energy,b.energy);
   }
  }
 }
});
