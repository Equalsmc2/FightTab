const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/hub-world.js');
const noop=()=>{};FT.PixKit={};require('../docs/js/hub.js');require('../docs/js/noncannon.js');
const B=FT.util.B,L=FT.NonCannon.left;
function setup(char='canary'){
 const G=FT.Game={endNet:noop,settings:{char,school:0},cv:{},renderPacer:{reset:noop},local(){return this.world.fighters[0]}};
 FT.Renderer=class{};FT.Input={clear:noop};FT.UI={clearStack:noop,show:noop};FT.Audio={resetEffects:noop,music:noop,urgency:noop,fx:{ready:()=>false}};
 FT.NonCannon.enter();return G;
}
function close(){FT.Hub.leave();FT.CampusSet.use('match');}
test('Non-Cannon is isolated and player settles in real world',()=>{
 const G=setup(),w=G.world,f=G.local();try{
 assert.equal(FT.CampusSet.current,'noncannon');assert.equal(w.banners.length,0);assert.equal(w.fighters.length,1);assert.equal(f.x,600);
 for(let i=0;i<420&&f.char==="canary";i++){w.step({0:B.right});FT.NonCannon.afterStep(w);}
 assert.ok(f.x>=L&&f.x<=FT.NonCannon.playRight);assert.equal(f.char,FT.NonCannon.rosterNext("canary",1),"walking through the gallery edge advances the roster");assert.equal(f.y,0);assert.equal(G.hub.pending,null,'walking never activates a target');
 }finally{close()}
 assert.equal(FT.campus,FT.campus);assert.equal(FT.CampusSet.current,'match');
});
test('each fighter can select every target using real attack hitboxes, not proximity',()=>{
 for(const char of ['canary','dummy','janny'])for(const t of FT.NonCannon.targets){
  const G=setup(char),w=G.world,f=G.local();try{
   Object.assign(f,{x:t.x-56,y:0,face:1,grounded:true});
   for(let i=0;i<70&&!G.hub.pending;i++){w.step({0:i===0?B.light:0});FT.NonCannon.afterStep(w);}
   assert.equal(G.hub.pending,t.id,char+' strike '+t.id);assert.ok(f.atkSerial>0);
  }finally{close()}
 }
});
test('Non-Cannon hit debounce and activation route preserve character selection',async()=>{
 const G=setup('janny'),w=G.world,f=G.local();try{
 const t=FT.NonCannon.targets.find(x=>x.id==='training');Object.assign(f,{x:t.x-56,y:0,face:1});let calls=0;
 G.startPractice=cfg=>{calls++;assert.deepEqual(cfg,{char:'janny',school:0,dummyChar:'dummy'});};
 for(let i=0;i<45;i++){w.step({0:i===0?B.light:0});FT.NonCannon.afterStep(w);}
 await new Promise(r=>setTimeout(r,10));assert.equal(calls,1);assert.equal(G.paused,true);
 }finally{close()}
});
test('committed change note categories omit raw values and unpublished metadata',async()=>{
 process.env.FIGHTTAB_NO_LISTEN='1';const {summarizeEditorChanges}=await import('../tools/serve.mjs');
 const a={values:{'fighters.canary.hp':100,'anim.foo.bar':2},meta:{secret:1}},b={values:{'fighters.canary.hp':103,'vfx.x':1},meta:{secret:2}};
 const notes=summarizeEditorChanges(a,b);assert.deepEqual(notes,['Animation: 1 saved property change.','Character and combat: 1 saved property change.','Visual effects: 1 saved property change.']);
 assert.deepEqual(summarizeEditorChanges(a,{...a,meta:{secret:3}}),[]);
});
test('local feedback validation, persistence, and bounds',()=>{
 const storage=new Map();global.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};require('../docs/js/feedback.js');
 assert.throws(()=>FT.Feedback.saveLocal('   '));assert.throws(()=>FT.Feedback.saveLocal('x'.repeat(2001)));FT.Feedback.saveLocal('  test <b>  ');assert.equal(FT.Feedback.local()[0].text,'test <b>');assert.equal(FT.Feedback.local()[0].local,true);
});
test('Kinetic Materialism layout: spheres are spread in height and depth and stay in reach',()=>{
 const T=FT.NonCannon.targets,{pf}=FT.NonCannon.layout;
 assert.equal(T.length,7);assert.deepEqual(T.map(t=>t.id),['updates','training','bots','track','online','feedback','credits']);
 assert.ok(new Set(T.map(t=>t.y)).size>=5,'not a single row of equal heights');assert.ok(new Set(T.map(t=>t.z)).size===7,'every sphere at its own depth');
 for(const t of T){assert.ok(Math.abs(t.r-t.r/pf(t.z)*pf(t.z))<1e-9);assert.ok(t.x-56>=L+12,'approach space inside the room walls: '+t.id);assert.ok(t.x0===t.x-t.r&&t.y1===t.y+t.r);}
 for(let i=1;i<T.length;i++)assert.ok(T[i].x-T[i-1].x>T[i].r+T[i-1].r+40,'spheres never overlap');
});
test('hit geometry is the visible circle, not its bounding box',()=>{
 const G=setup('canary');try{
  const t=FT.NonCannon.targets.find(x=>x.id==='track'),p=FT.NonCannon.orbAt(t,G.hub),d=p.r*Math.SQRT1_2;
  const corner={r:{x0:p.x+d+1,x1:p.x+p.r,y0:p.y+d+1,y1:p.y+p.r}};   // inside the square, outside the circle
  const edge={r:{x0:p.x+p.r-2,x1:p.x+p.r+10,y0:p.y-1,y1:p.y+1}};      // touches the circle's rim
  assert.equal(FT.NonCannon.hitTarget(G.local(),[corner]),null);
  assert.equal(FT.NonCannon.hitTarget(G.local(),[edge])?.id,'track');
 }finally{close()}
});
test('walking, running and jumping through every sphere never activates one',()=>{
 for(const char of ['canary','dummy','janny']){const G=setup(char),w=G.world,f=G.local();try{
  for(let i=0;i<900;i++){const dir=Math.floor(i/150)%2?B.left:B.right;w.step({0:dir|(i%90===0?B.jump:0)});FT.NonCannon.afterStep(w);
   assert.equal(G.hub.pending,null,char+' tick '+i);}
  assert.ok(f.x>=L&&f.x<=FT.NonCannon.playRight,'the player stays inside the finite room');
 }finally{close()}}
});
test('one strike, one transition: attacks during the hand-off are ignored',async()=>{
 const G=setup('dummy'),w=G.world,f=G.local();try{
  const t=FT.NonCannon.targets.find(x=>x.id==='training');Object.assign(f,{x:t.x-56,y:0,face:1});let calls=0;G.startPractice=()=>{calls++;};
  for(let i=0;i<80;i++){w.step({0:i%6===0?B.light:0});FT.NonCannon.afterStep(w);}
  await new Promise(r=>setTimeout(r,10));assert.equal(calls,1);
 }finally{close()}
});
test('ripples are bounded and come from real events',()=>{
 const G=setup('janny'),w=G.world,f=G.local();try{
  assert.equal(G.hub.waves.length,16);
  for(let i=0;i<12&&!G.hub.waves.some(x=>x.amp>0);i++){w.step({0:B.jump});FT.NonCannon.afterStep(w);}
  assert.ok(G.hub.waves.some(x=>x.amp>0),'a jump disturbs the floor');
  for(let i=0;i<400;i++){w.step({0:i%25===0?B.jump:B.right});FT.NonCannon.afterStep(w);}
  assert.equal(G.hub.waves.length,16,'ring buffer never grows');
  for(let i=0;i<60;i++){w.step({0:0});FT.NonCannon.afterStep(w);}
  const t=FT.NonCannon.targets.find(x=>x.id==='online');Object.assign(f,{x:t.x-56,y:0,face:1,vx:0,vy:0});
  for(let i=0;i<40&&!G.hub.pending;i++){w.step({0:i===1?B.light:0});FT.NonCannon.afterStep(w);}
  assert.equal(G.hub.pending,'online');const strike=G.hub.waves[G.hub.wi];assert.ok(strike.amp>=1&&strike.z===t.z,'strike wave starts at the sphere depth');
  assert.ok(G.hub.orbs[t.i].glow>0.5&&Math.abs(G.hub.orbs[t.i].sv)>0,'the struck sphere lights and compresses');
 }finally{close()}
});
test('environment renderer is optional: no DOM means no WebGL and the lobby still runs',()=>{
 require('../docs/js/noncannon-gl.js');assert.equal(FT.NonCannonGL.available(),false);
 const G=setup('canary');try{for(let i=0;i<30;i++){G.world.step({0:0});FT.NonCannon.afterStep(G.world);}assert.equal(G.hub.pending,null);}finally{close()}
});
test('lobby camera protects fighter crop and both floor anchors through high jumps and depth transitions',()=>{
 const {fighterRect,cameraFrame}=FT.NonCannon.layout;
 for(const [W,H] of [[1280,720],[1536,864],[800,600],[480,800],[2560,1080]])for(const depth of [0,.25,.5,.75,1])for(const y of [0,-40,-190,-225,-300,-380]){
   const f={x:600,y}, {S,cx,oy,hy}=cameraFrame(W,H,f,depth),a=FT.NonCannon.sceneProjection(f.x,0,depth,600,S,cx,oy,hy),b=FT.NonCannon.sceneProjection(f.x,1,depth,600,S,cx,oy,hy),scale=a.scale+(b.scale-a.scale)*depth,fy=a.fy+(b.fy-a.fy)*depth,r=fighterRect(f,scale,cx,fy);
   const feet=fy+Math.round(y/1.5)*1.5*scale,top=feet-105*scale,bottom=feet+33*scale;
   assert.ok(top>=r.y&&bottom<=r.y+r.h,`crop ${W}x${H} y=${y} d=${depth}`);
   assert.ok(top>=0&&feet<H,`viewport ${W}x${H} y=${y} d=${depth}`);
   assert.ok(a.fy<H&&b.fy<H,`both floors visible ${W}x${H} y=${y} d=${depth}`);
 }
});

test('ripple packing retains latest live events for reduced-quality shader tier',()=>{
 require('../docs/js/noncannon-gl.js');
 const src=Array.from({length:16},(_,i)=>({x:i,z:0,age:(15-i)/10,amp:1}));
 src[2].amp=0;src[4].age=9;src[6].age=-1;
 const dst=new Float32Array(64);dst.fill(99);
 assert.equal(FT.NonCannonGL.packWaves(src,dst),13);
 assert.deepEqual(Array.from({length:8},(_,i)=>dst[i*4]),[15,14,13,12,11,10,9,8]);
 assert.ok(dst.slice(52).every(x=>x===0),'expired entries are cleared');
});
test('loose props rebound at both ends and retain identity and rotation',()=>{
 const G=setup(),w=G.world,s=G.hub,cues=[];FT.Audio.interfaceSound=(...a)=>cues.push(a);
 try{const chair=w.addProp('chair',(FT.NonCannon.playRight+8),-20,{vx:19,vy:-2,ang:.7,av:.11,owner:17});const ball=w.addProp('ball',L-4,-10,{vx:-8,vy:4});
 assert.equal(FT.NonCannon.wrapProps(w,s),2);assert.equal(chair.x,(FT.NonCannon.playRight));assert.equal(ball.x,L);assert.equal(chair.vx,-6.08);assert.equal(chair.vy,-2);assert.equal(chair.ang,.7);assert.equal(chair.av,.11);assert.equal(chair.owner,17);assert.equal(w.props[0],chair);assert.deepEqual(cues,[]);
 assert.equal(FT.NonCannon.wrapProps(w,s),0);assert.equal(cues.length,0);
 }finally{close();}
});
test('actual world step contains a thrown chair and keeps it across character changes',()=>{
 const G=setup(),w=G.world,f=G.local();try{const p=w.addProp('chair',(FT.NonCannon.playRight-4),-40,{vx:17,vy:0,armed:10});w.step({0:0});FT.NonCannon.afterStep(w);assert.ok(p.x===(FT.NonCannon.playRight));assert.ok(p.vx<0);const old=f.char;f.x=(FT.NonCannon.playRight+3);FT.NonCannon.afterStep(w);assert.equal(f.char,FT.NonCannon.rosterNext(old,1));assert.equal(f.x,L+3);assert.equal(w.props[0],p);assert.equal(w.props.length,1);}finally{close();}
});
test('attached cushions follow their prop and loose cushions rebound',()=>{
 const G=setup(),w=G.world,s=G.hub;try{const p=w.addProp('chair',(FT.NonCannon.playRight+4),-20);const c={x:(FT.NonCannon.playRight+7),y:-22,prop:p.id,safeX:(FT.NonCannon.playRight+7)},free={x:L-6,y:-22,vx:-11,fall:true,safeX:L-6};w.cushions.push(c,free);FT.NonCannon.wrapProps(w,s);assert.equal(c.x,(FT.NonCannon.playRight+3));assert.equal(free.x,L);assert.equal(free.vx,3.52);assert.equal(free.safeX,L);}finally{close();}
});
test('boundary contact is silent, does not select or remove equipment; explicit selection preserves ordinary furniture',()=>{
 const G=setup(),w=G.world,f=G.local(),s=G.hub,cues=[];FT.Audio.interfaceSound=(...a)=>cues.push(a);try{const chair=w.addProp('chair',700,0),kit=w.addProp('springboard',800,0,{kitOwner:f.id});const char=f.char;f.x=(FT.NonCannon.playRight+1);assert.ok(FT.NonCannon.containFighter(w,f));assert.deepEqual(w.props,[chair,kit]);assert.equal(f.char,char);assert.deepEqual(cues,[]);assert.equal(f.x,(FT.NonCannon.playRight));assert.ok(FT.NonCannon.selectFighter(FT.NonCannon.rosterNext(char,1)));assert.deepEqual(w.props,[chair]);assert.equal(f.x,(FT.NonCannon.playRight));s.gateway=true;s.connecting=true;assert.equal(FT.NonCannon.selectFighter(char),false);f.x=L-1;FT.NonCannon.containFighter(w,f);assert.equal(f.x,L);assert.equal(cues.length,0);}finally{close();}
});
test('held ordinary chair stays attached at the finite boundary',()=>{
 const G=setup(),w=G.world,f=G.local(),s=G.hub;try{f.x=(FT.NonCannon.playRight+3);const p=w.addProp('chair',(FT.NonCannon.playRight+23),-12,{carrier:f.id,cdx:20,cdy:-12,carryFor:f.id});f.carry={type:'prop',id:p.id,mass:p.mass};FT.NonCannon.containFighter(w,f);assert.equal(f.x,(FT.NonCannon.playRight));assert.equal(p.x,(FT.NonCannon.playRight+20));assert.equal(p.carrier,f.id);assert.equal(f.carry.id,p.id);assert.equal(w.props[0],p);assert.equal(FT.NonCannon.wrapProps(w,s),0);}finally{close();}
});
test('Credits sphere opens the native credits screen without exiting the lobby',async()=>{const G=setup('canary'),f=G.local(),w=G.world,t=FT.NonCannon.targets.find(t=>t.id==='credits');let seen;FT.UI.show=n=>{seen=n;};try{Object.assign(f,{x:t.x-56,y:0,face:1,grounded:true});for(let i=0;i<80;i++){w.step({0:i===0?B.light:0});FT.NonCannon.afterStep(w);}await new Promise(r=>setTimeout(r,10));assert.equal(seen,'ncCredits');assert.equal(G.hub.noncannon,true);assert.equal(G.hubOverlay,true);}finally{close();}});

test('all Non-Cannon room rows are independently centered with symmetric seam approach and current hit circles',()=>{
 for(const ts of [FT.NonCannon.targets,FT.NonCannon.gatewayTargets,FT.NonCannon.onlineTargets]){
  assert.ok(Math.abs((ts[0].x-L)-(FT.NonCannon.playRight-ts.at(-1).x))<1e-8);
  const pitch=ts[1].x-ts[0].x;
  for(let i=0;i<ts.length;i++){
   const t=ts[i];assert.equal(t.x0,t.x-t.r);assert.equal(t.x1,t.x+t.r);
   if(i)assert.ok(Math.abs(t.x-ts[i-1].x-pitch)<1e-8);
   assert.ok(t.x-56>=L&&t.x+56<=FT.NonCannon.playRight);
  }
 }
});

test('gallery seam preserves momentum, carried props and camera anchor, with a single swipe and no flash',()=>{
 const G=setup(),w=G.world,f=G.local(),s=G.hub,cues=[];FT.Audio.interfaceSound=(...a)=>cues.push(a);try{
 const p=w.addProp('chair',(FT.NonCannon.playRight+23),-12,{carrier:f.id,cdx:20,cdy:-12,carryFor:f.id});f.carry={type:'prop',id:p.id,mass:p.mass};Object.assign(f,{x:(FT.NonCannon.playRight+3),vx:6,vy:-2,face:1});s.travelCamera={x:(FT.NonCannon.playRight-16)};const shock={...s.shock},old=f.char;
 assert.ok(FT.NonCannon.cycleGalleryEdge(w,s,f));assert.equal(f.char,FT.NonCannon.rosterNext(old,1));assert.equal(f.x,L+3);assert.equal(f.vx,6);assert.equal(f.vy,-2);assert.equal(p.x,L+23);assert.equal(f.carry.id,p.id);assert.equal(s.travelCamera.x,FT.NonCannon.center);assert.deepEqual(s.shock,shock);assert.deepEqual(cues,[['swipe']]);assert.equal(FT.NonCannon.cycleGalleryEdge(w,s,f),false);
 s.gateway=true;s.connecting=true;f.x=L-1;assert.ok(FT.NonCannon.cycleGalleryEdge(w,s,f));assert.equal(f.x,L);assert.equal(cues.length,1);
 }finally{close();}
});
