const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const FT=require('./load.cjs');require('./legacy-art/char.js');require('./legacy-art/char-yomi.js');require('../docs/js/canary-anim.js');require('../docs/js/sample-bank.js');
const base={char:'canary',x:0,y:0,face:1,grounded:true,vx:0,vy:0,sf:0,hs:18,state:'stand',team:0};
const joints=(f,anim={})=>FT.CharYomi.joints(f,FT.Char.poseFor(f,0,anim),{anim});
test('new locomotion and defense poses remain finite, compact and distinct',()=>{
 const states=['stand','squat','land','dash','airdash','air','dodge','adodge','recover','guard','gstun','parried','clash','hit','tumble','down','ko','getup','escape','grab','hold','grabbed','carried','lasso','led','toss','counter','stopwind','stopcast','door','climb'];
 for(const state of states)for(let sf=0;sf<48;sf++){
  const f={...base,state,sf,vx:state==='stand'?5:0,grounded:!['air','airdash','adodge','tumble','recover','carried'].includes(state),lasso:state==='lasso'?{phase:'reel'}:null};
  const j=joints(f,{dist:sf*5});assert.equal(j.length,10);for(const p of j){assert.ok(p.every(Number.isFinite),`${state}/${sf}`);assert.ok(Math.max(...p.map(Math.abs))<155);}
 }
 assert.notDeepEqual(joints({...base,state:'guard',sf:8}),joints({...base,state:'gstun',sf:0}));
 assert.notDeepEqual(joints({...base,state:'stand',vx:6},{dist:0}),joints({...base,state:'stand',vx:6},{dist:44}));
 assert.notDeepEqual(joints({...base,state:'down'}),joints({...base,state:'getup',sf:10}));
});
test('every attack retains a finite distinct contact silhouette over its entire frame window',()=>{
 for(const [id,m] of Object.entries(FT.fighters.canary.moves))for(let sf=0;sf<m.s+m.a+m.r;sf++){
  const j=joints({...base,state:'attack',move:id,sf,grounded:!m.air});assert.ok(j.flat().every(Number.isFinite),`${id}/${sf}`);
 }
});
test('all selected SFX files exist with provenance and small deploy size',()=>{
 const dir=path.join(__dirname,'../docs/audio'),source=JSON.parse(fs.readFileSync(path.join(dir,'sources.json'))),files=Object.values(FT.sampleBank).flat();
 assert.equal(new Set(files).size,61);let size=0;for(const f of files){assert.ok(source[f]?.source);const b=fs.readFileSync(path.join(dir,f));assert.ok(b.length>500);size+=b.length;}
 assert.ok(size<1024*1024);assert.match(source['stop-1.mp3'].source,/eyes-of-heaven/);assert.match(source['resume-1.mp3'].source,/time-resume/);
});
test('compact rig bounds arm, leg and torso length in every authored attack and transition',()=>{
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const offset=(a,x,y)=>[a[0]+x*.94,a[1]+y*.86];
 function check(j,tag){
  assert.ok(dist(j[0],j[1])<=24*.94+.001,tag+' torso');
  for(const [r,mid,end,x,y,l1,l2] of [[0,2,3,-2,0,20,20],[0,4,5,2,0,20,20],[1,6,7,-3,1,16.5,17.5],[1,8,9,2,1,16.5,17.5]]){
   assert.ok(dist(offset(j[r],x,y),j[mid])<=l1*.94+.001,tag+' upper '+mid);
   assert.ok(dist(j[mid],j[end])<=l2*.94+.001,tag+' lower '+end);
  }
 }
 for(const [move,m] of Object.entries(FT.fighters.canary.moves)){
  const anim={};for(let sf=0;sf<m.s+m.a+m.r;sf++)check(joints({...base,state:'attack',move,sf,grounded:!m.air},anim),move+'/'+sf);
 }
 for(const state of ['stand','dash','airdash','air','land','guard','gstun','hit','tumble','down','getup','led','toss','counter','lasso','stopwind','stopcast']){
  const anim={};for(let sf=0;sf<50;sf++){anim.dist=sf*6;check(joints({...base,state,sf,vx:6,grounded:!['air','airdash','tumble'].includes(state),stopCharge:sf},anim),state+'/'+sf);}
 }
});
test('forward gait plants the retreating foot and lifts the advancing foot, mirrored in both directions',()=>{
 for(const face of [1,-1]){
  const f={...base,face,vx:face*6.3};
  const pose=d=>joints(f,{dist:d});
  for(const [start,plant,swing] of [[0,5,3],[56,3,5]]){
   const a=pose(start+8),b=pose(start+28),c=pose(start+48);
   assert.ok(a[plant][0]>b[plant][0]&&b[plant][0]>c[plant][0],'planted foot moves rearward');
   assert.ok(a[swing][0]<b[swing][0]&&b[swing][0]<c[swing][0],'airborne foot moves forward');
   assert.ok(b[swing][1]<b[plant][1]-7,'swing foot is lifted');
   assert.ok(Math.abs(a[plant][1]-c[plant][1])<.001,'ground contact remains level');
  }
  assert.deepEqual(pose(0),pose(112));
  assert.deepEqual(joints({...f,vx:-f.vx},{dist:0}),joints({...f,vx:-f.vx},{dist:28}),'braking has no backwards gait');
 }
});
test('skirt follows pelvis, covers both hip roots and stays finite through all attacks',()=>{
 const inside=(q,poly)=>{let v=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])v=!v;}return v;};
 for(const [move,m] of Object.entries(FT.fighters.canary.moves))for(let sf=0;sf<m.s+m.a+m.r;sf++){
  const j=joints({...base,state:'attack',move,sf,grounded:!m.air});const s=FT.CharYomi.skirtShape(j[0],j[1],j[2],j[4],6);
  assert.ok(s.outline.flat().every(Number.isFinite));for(const dx of [-2,2])assert.ok(inside([j[0][0]+dx,j[0][1]],s.outline),move+'/'+sf);
 }
});
require('../docs/js/render.js');
test('confirmed hits emit bounded moving particles with intensity settings and independent lifetimes',()=>{
 const mk=intense=>Object.assign(Object.create(FT.Renderer.prototype),{settings:{intense},fx:[]});
 const event={x:100,y:50,room:2,lvl:3,dmg:10,dir:-1};const full=mk(true),low=mk(false);full.hitParticles(event);low.hitParticles(event);
 assert.ok(full.fx.length>low.fx.length);assert.ok(full.fx.some(p=>p.kind==='hitChip'&&p.vx!==0));assert.ok(full.fx.every(p=>p.room===2&&p.x===100&&p.y===50&&p.live));
 const p=full.fx.find(p=>p.kind==='hitRay'),x=p.x,y=p.y;full.drawFx({}, {stops:[{room:2}]},1/60,()=>false);assert.ok(p.x!==x||p.y!==y);assert.ok(p.life<p.max);
 for(let i=0;i<30;i++)full.hitParticles(event);assert.ok(full.fx.length<=260);for(let i=0;i<25;i++)full.drawFx({}, {stops:[]},1/60,()=>false);assert.equal(full.fx.length,0);
});
test('resting near arm hangs nearly vertically and attack contact poses remain stable',()=>{
 const j=joints(base); assert.ok(Math.abs(j[9][0]-j[8][0])<2);assert.ok(j[9][1]-j[8][1]>9); assert.ok(Math.abs(j[8][0]-j[1][0])<7);
 for(const [move,m] of Object.entries(FT.fighters.canary.moves)){const f={...base,state:'attack',move,grounded:!m.air};if(m.a>1)assert.deepEqual(joints({...f,sf:m.s}),joints({...f,sf:m.s+1}),move);}
});
test('sound routing distinguishes limb, prop material, and throw contacts',()=>{
 const orig=globalThis.addEventListener;globalThis.addEventListener=()=>{};try{require('../docs/js/audio.js');}finally{globalThis.addEventListener=orig;}
 const A=FT.Audio;for(const [id,m] of Object.entries(FT.fighters.canary.moves)){const hit=A.hitKey({move:id,lvl:m.lvl});assert.ok(FT.sampleBank[hit],id);assert.ok(FT.sampleBank[A.swingKey({move:id,lvl:m.lvl})],id);}
 assert.equal(A.hitKey({move:'5L',lvl:1}),'punch1');assert.equal(A.hitKey({move:'prop-trombone',lvl:2}),'metalcontact');assert.equal(A.hitKey({move:'led',lvl:0}),'ledhit');assert.equal(A.hitKey({move:'throw-down',lvl:2}),'ground');assert.equal(A.materialKey('can','can'),'can');
 const kick=Object.entries(FT.fighters.canary.moves).find(([id,m])=>m.anim==='roundhouse');assert.equal(A.hitKey({move:kick[0],lvl:kick[1].lvl}),'kick'+kick[1].lvl);assert.equal(A.swingKey({move:kick[0],lvl:kick[1].lvl}),'kickwhoosh');
});
