const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');FT.PixKit={};for(const m of ['hub-world','hub','noncannon'])require('../docs/js/'+m+'.js');
const N=FT.NonCannon, near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7);
const project=(x,layer,d,cam)=>N.sceneProjection(x,layer,d,cam,1,640,470,412);
test('both layers use the same world x, including both ends',()=>{
 for(let x=200;x<=N.playRight;x+=1)near(N.toMenu(N.toPlay(x)),x);
 assert.equal(N.boundX(199),200);assert.equal(N.boundX(N.playRight+1),N.playRight);
});
test('camera converges monotonically after walking, reversing or stepping through depth',()=>{
 const camera={x:NaN};near(N.advanceCamera(camera,600,null,0,1/60),600);
 for(const x of [1200,450,N.playRight,200])for(let i=0;i<120;i++){const prev=camera.x;N.advanceCamera(camera,x,x,1,1/60);assert.ok(Math.abs(camera.x-x)<=Math.abs(prev-x));}
 assert.ok(Math.abs(camera.x-200)<.001);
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
 assert.ok(back.fy<front.fy&&back.scale<front.scale);assert.ok(front.visible&&back.visible);}
});
test('the camera passes world anchors continuously when the player changes direction',()=>{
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

test('an intermediate foot, its mirror pivot and the inverse floor recover fixed world coordinates',()=>{
 for(const cameraX of [203,700,1850])for(const cameraDepth of [0,.2,.6,1])for(const actorDepth of [0,.24,.72,1]){
 const p=project(895,actorDepth,cameraDepth,cameraX),q=N.screenFloorPoint(p.x,p.fy,640,470,412,1);
 near(q.x-600+cameraX,895);near(q.z+cameraDepth*N.layout.DOLLY,actorDepth*N.layout.PLAY_Z);
 near((p.fy-412)/58,p.scale);
 }
});
