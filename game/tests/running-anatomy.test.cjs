const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const name of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+name+'.js');
const A=FT.CanaryAnim,R=FT.CharReforged,AC=FT.AnimCore;
const f={state:'stand',char:'canary',grounded:true,face:1,vx:6,held:FT.util.B.right,banner:-1};
test('authored sprint keys have a more extended support leg and moderate swing flexion',()=>{
 for(let i=0;i<8;i++){
   const p=A.RUN_CYCLE[i],s=R.skeleton(R.preparePose(p)),stance=i<4?'nl':'fl',swing=i<4?'fl':'nl';
   assert.ok(p[swing][1]>=-120 && p[swing][1]<=0,`swing flexion ${i}`);
   assert.ok(s.hip[1]>=16.5,`pelvis ${i}`);
   assert.ok(s[stance].k[1]>=7,`support knee ${i}`);
   assert.ok(Math.abs(s[stance].f[1]-1.6)<.06,`authored foot contact ${i}`);
   if(i%4===0||i%4===3)assert.ok(p[stance][1]>-35,`extended heel contact / toe off ${i}`);
 }
});
test('live sprint contact solver keeps knees clear throughout both mirrored half strides',()=>{
 for(const face of [-1,1])for(let d=0;d<A.CYCLE_LEN.run;d+=.25){
   const c=AC.cycle(d,A.CYCLE_LEN.run,8),stance=c.i<4?'nl':'fl',swing=c.i<4?'fl':'nl';
   const p=R.preparePose(A.pose({...f,face,vx:6*face,held:face===1?FT.util.B.right:FT.util.B.left},{anim:{phase:'run',dist:d}})),s=R.skeleton(p);
   for(const l of ['nl','fl']){assert.ok(p[l][1]<=0&&p[l][1]>=-120,`hinge ${d} ${l}`);assert.ok(s[l].k[1]>=7,`knee floor clearance ${d} ${l}`);assert.ok(Math.abs(Math.hypot(...s[l].r.map((v,i)=>v-s[l].k[i]))-R.BONE.thigh)<1e-6);assert.ok(Math.abs(Math.hypot(...s[l].k.map((v,i)=>v-s[l].f[i]))-R.BONE.shin)<1e-6);}
   assert.ok(s[swing].f[1]>=3,`swing clearance ${d}`);
   if(c.i%4!==3)assert.ok(Math.abs(s[stance].f[1]-1.6)<.15,`stance contact ${d}`);
 }
});
test('athletic gait slows free footstep cadence without slowing loaded gaits or movement',()=>{
 assert.equal(A.CYCLE_LEN.run,160);assert.equal(A.CYCLE_LEN.jog,112);
 assert.equal(A.CYCLE_LEN.carryrun,100);assert.equal(A.CYCLE_LEN.carryjog,76);
 const d=AC.def(f);assert.equal(d.stepLength(f,{phase:'run'}),80);
 assert.equal(d.stepLength({...f,carry:{type:'prop',id:1}},{phase:'run'}),50);
 assert.equal(d.stepLength({...f,vx:3,carry:{type:'prop',id:1}},{phase:'run'}),38);
 assert.ok(A.RUN_CYCLE.every(p=>p.lean<=22&&Math.abs(p.na[0])<=35&&Math.abs(p.fa[0])<=35));
});
