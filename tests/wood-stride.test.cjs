const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
for(const f of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim'])require('../docs/js/'+f+'.js');
const R=FT.CharReforged,A=FT.CanaryAnim,C=FT.AnimCore;
const make=(char='dummy',vx=56)=>({char,vx,vy:0,face:1,grounded:true,state:'stand',held:FT.util.B.right,woodChain:6,woodFlow:28,banner:-1,sf:0});
test('Wood overdrive is speed-driven and maintains fixed bone lengths through a full cycle',()=>{
 const f=make(),a={};let air=false,contact=false,extent=0;for(let i=0;i<100;i++){C.track(a,f,1/60,56);const p=A.pose(f,{anim:a});assert(p.lean>63&&p.lean<71);assert(p.uprightHead);const s=R.skeleton(R.preparePose(p));for(const n of ['nl','fl']){const l=s[n];assert(Math.abs(Math.hypot(...l.k.map((v,j)=>v-l.r[j]))-R.BONE.thigh)<1e-6);assert(Math.abs(Math.hypot(...l.f.map((v,j)=>v-l.k[j]))-R.BONE.shin)<1e-6);assert(l.f[1]>1.5);}air||=Math.min(s.nl.f[1],s.fl.f[1])>2;contact||=Math.min(s.nl.f[1],s.fl.f[1])<1.8;extent=Math.max(extent,Math.abs(s.nl.f[0]-s.fl.f[0]));}assert(air&&contact);assert(extent>22);
});
test('cadence persists across a projection beat; other characters and carrying remain outside the overdrive gait',()=>{const f=make(),a={};C.track(a,f,1/60,56);const q=a.gaitPhysics,u=q.u;f.state='woodexchange';C.track(a,f,1/60,56);assert.equal(a.gaitPhysics,q);assert(q.u>u);assert.match(A.celFor(f,{anim:a}).name,/wood overdrive/);f.state='stand';f.carry={type:'prop'};C.track(a,f,1/60,56);assert.equal(a.gaitPhysics,null);for(const char of ['canary','janny']){const g=make(char),b={};C.track(b,g,1/60,56);assert.equal(b.gaitPhysics.woodRun,0);assert(!A.pose(g,{anim:b}).uprightHead);}});
test('maximum-speed cadence and ankle articulation are continuous',()=>{
 const f=make(),a={};let prior=null,maxJump=0,minToe=0,maxToe=0,contact=0,flight=0;
 for(let i=0;i<120;i++){
   C.track(a,f,1/60,56);const p=A.pose(f,{anim:a}),s=R.skeleton(R.preparePose(p));
   assert(Math.abs(56*60/a.gaitPhysics.length-1.86)<.01);
   const near=p.woodAnkle.nl[0];minToe=Math.min(minToe,near);maxToe=Math.max(maxToe,near);
   const low=Math.min(s.nl.f[1],s.fl.f[1]);if(low<1.8)contact++;if(low>2.2)flight++;
   if(prior){for(const [limb,joint] of [['nl','f'],['fl','f'],['na','h'],['fa','h']])maxJump=Math.max(maxJump,Math.hypot(...s[limb][joint].map((v,j)=>v-prior[limb][joint][j])));}
   prior=s;
 }
 assert(maxJump<12,`joint displacement ${maxJump}`);assert(minToe<-30&&maxToe>8);assert(contact>0&&flight>35);
});
test('four speed profiles have distinct lean, stride extension and flight fractions',()=>{
 const results=[7,26,40,56].map(v=>{const f=make('dummy',v),a={};let lean=0,flight=0,extension=0,twist=0;for(let i=0;i<120;i++){C.track(a,f,1/60,v);const p=A.pose(f,{anim:a}),s=R.skeleton(R.preparePose(p));lean+=p.lean/120;flight+=Math.min(s.nl.f[1],s.fl.f[1])>2.3?1:0;extension=Math.max(extension,Math.abs(s.nl.f[0]-s.fl.f[0]));twist=Math.max(twist,Math.abs(p.woodShoulder));for(const n of ['na','fa']){const l=s[n];assert(Math.abs(Math.hypot(...l.e.map((x,j)=>x-l.r[j]))-R.BONE.upper)<1e-6);assert(Math.abs(Math.hypot(...l.h.map((x,j)=>x-l.e[j]))-R.BONE.fore)<1e-6);}}return {lean,flight,extension,twist};});
 for(let i=1;i<4;i++){assert(results[i].lean>results[i-1].lean+10);assert(results[i].extension>results[i-1].extension);assert(results[i].twist>results[i-1].twist);}
 assert(results[3].flight>results[0].flight);
});
test('speed ramp retains phase and smoothly advances profile, jump and slide preserve fixed bones',()=>{
 const f=make('dummy',7),a={};let prior;
 for(let i=0;i<120;i++){f.vx=7+49*i/119;C.track(a,f,1/60,f.vx);const p=A.pose(f,{anim:a});if(prior){assert(Math.abs(p.lean-prior.lean)<4);assert(Math.abs(p.headPitch-prior.headPitch)<4);}prior=p;}
 f.state='air';f.grounded=false;f.vy=-8;f.sf=0;C.track(a,f,1/60,f.vx);const jump=A.pose(f,{anim:a});assert(jump.lean>35);assert(!jump.woodAnkle);
 f.state='stand';f.grounded=true;f.vy=0;C.track(a,f,1/60,f.vx);A.pose(f,{anim:a});for(let i=0;i<8;i++){C.track(a,f,1/60,f.vx);A.pose(f,{anim:a});}
 f.state='slide';f.sf=0;C.track(a,f,1/60,f.vx);const slide=A.pose(f,{anim:a});assert(!slide.woodAnkle);assert(Number.isFinite(slide.y));
});

test('rhythm clock produces anticipation and thrust without changing movement or restarting gait',()=>{
 const f=make('dummy',42),a={};f.woodChain=2;let first;for(let i=0;i<60;i++){f.woodBeatAge=-1;C.track(a,f,1/60,f.vx);A.pose(f,{anim:a});}const q=a.gaitPhysics;f.woodBeatAge=17;C.track(a,f,1/60,f.vx);const load=A.pose(f,{anim:a});const u=q.u;f.woodBeatAge=0;C.track(a,f,1/60,f.vx);const thrust=A.pose(f,{anim:a});assert.equal(a.gaitPhysics,q);assert.ok((q.u-u+1)%1<.1);assert.ok(thrust.x>load.x);assert.ok(thrust.lean>load.lean);assert.equal(f.vx,42);assert.equal(f.woodBeatAge,0);assert.ok(A.woodBeatEnvelope(17,2).load>.9);assert.equal(A.woodBeatEnvelope(17,2).thrust,0);assert.equal(A.woodBeatEnvelope(0,1).thrust,0);assert.equal(A.woodBeatEnvelope(0,0).thrust,0);assert.equal(A.woodBeatEnvelope(10,2).thrust,0);
});
test('contact guides and beat smear are animation-only; fixed lengths at all beat ages and directions',()=>{
 for(const face of [-1,1]){const f=make('dummy',56*face),a={};f.face=face;f.held=face>0?FT.util.B.right:FT.util.B.left;f.woodChain=9;let smear=false,contact=false,flight=false;for(let i=0;i<120;i++){f.woodBeatAge=i%18;C.track(a,f,1/60,56);const p=A.pose(f,{anim:a}),s=R.skeleton(R.preparePose(p));assert(p.woodContacts);assert(!p.smear);smear||=!!p.woodSmear;contact||=Object.values(p.woodContacts).some(Boolean);flight||=Object.values(p.woodContacts).every(x=>!x);for(const n of ['nl','fl']){const l=s[n];assert.ok(Math.abs(Math.hypot(...l.k.map((v,j)=>v-l.r[j]))-R.BONE.thigh)<1e-6);assert.ok(Math.abs(Math.hypot(...l.f.map((v,j)=>v-l.k[j]))-R.BONE.shin)<1e-6);assert.ok(l.f[1]>1.45);}}assert(smear&&contact&&flight);}
});

// Sub-tick sampling verifies the actual world anchor, not just the ankle height.
test('Wood locks the projected stance ankle to one surface-relative world anchor at every speed and facing',()=>{
 for(const speed of [7,26,40,56])for(const face of [-1,1]){
   const f=make('dummy',speed*face),a={};f.face=face;f.held=face>0?FT.util.B.right:FT.util.B.left;let last={},count=0,maxDrift=0;
   for(let i=0;i<1800;i++){
     C.track(a,f,1/600,speed/10);const p=A.pose(f,{anim:a}),s=R.skeleton(R.preparePose(p)),q=a.gaitPhysics;
     for(const n of ['nl','fl'])if(p.woodContacts[n]){
       const [x,y,z]=s[n].f,h=s.hip[0],projected=h+(x-h)*s.cy-z*s.sy;
       const world=face*(q.woodTravel+projected*R.PX);
       assert.ok(Math.abs(y-1.6)<.11,`stance height ${y}`);
       assert.ok(Math.abs(world-face*(q.woodTouch[n]+5*R.PX))<.16,`anchor error ${world}`);
       if(last[n]?.touch===q.woodTouch[n]){maxDrift=Math.max(maxDrift,Math.abs(world-last[n].world));count++;}
       last[n]={touch:q.woodTouch[n],world};
     }else delete last[n];
   }
   assert(count>5,`${speed}: insufficient consecutive contact samples`);assert(maxDrift<.16,`${speed}: drift ${maxDrift}`);
 }
});
test('stance anchor survives variable travel and releases instead of stretching',()=>{
 const f=make(),a={};let locked=0,air=0;
 for(let i=0;i<1200;i++){
   f.vx=26+30*(.5+.5*Math.sin(i/90));const distance=f.vx/10*(.85+.15*Math.cos(i/11));
   C.track(a,f,1/600,distance);const p=A.pose(f,{anim:a}),s=R.skeleton(R.preparePose(p)),q=a.gaitPhysics;
   for(const n of ['nl','fl']){const l=s[n];assert(Math.abs(Math.hypot(...l.f.map((x,j)=>x-l.k[j]))-R.BONE.shin)<1e-6);
     if(p.woodContacts?.[n]){locked++;assert(p.woodContactInfo[n].travel<10);const x=s.hip[0]+(l.f[0]-s.hip[0])*s.cy-l.f[2]*s.sy;assert(Math.abs(q.woodTravel+x*R.PX-q.woodTouch[n]-5*R.PX)<.16);}else air++;}
 }
 assert(locked>10&&air>100);
});

test('Harrison footfalls require active ground gait; momentum, braking and slides do not emit steps',()=>{
 const f=make('dummy',42),a={dist:0};
 function sample(n){let steps=0;for(let i=0;i<n;i++){a.dist+=Math.abs(f.vx);C.track(a,f,1/60,Math.abs(f.vx));if(a.footstep)steps++;}return steps;}
 assert.ok(sample(120)>0,'running emits contacts');
 f.held=0;assert.equal(sample(120),0,'coasting');
 f.held=FT.util.B.left;assert.equal(sample(120),0,'braking');
 f.held=FT.util.B.right;f.state='slide';assert.equal(sample(120),0,'slide');
 f.state='air';f.grounded=false;assert.equal(sample(120),0,'air');
 f.state='stand';f.grounded=true;assert.ok(sample(120)>0,'running resumes');
});
