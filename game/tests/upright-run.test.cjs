const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const n of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+n+'.js');
const A=FT.CanaryAnim,C=FT.AnimCore,R=FT.CharReforged,B=FT.util.B;
test('free run and jog have upright cyclic posture; loaded cadence and posture are retained',()=>{
 assert.deepEqual(A.RUN_CYCLE.map(p=>p.lean),[2,3,4,3,2,3,4,3]);
 assert.deepEqual(A.JOG_CYCLE.map(p=>p.lean),[1,2,3,2,1,2,3,2]);
 assert.equal(A.CYCLE_LEN.run,160);assert.equal(A.CYCLE_LEN.jog,112);
 assert.equal(A.CYCLE_LEN.carryrun,100);assert.equal(A.CYCLE_LEN.carryjog,76);
 assert.ok(A.CARRY_RUN_CYCLE.some(p=>p.lean>15));
});
test('sustained free running in both directions remains upright with live inertia and planted-foot IK',()=>{
 for(const dir of [-1,1]){const a={};let count=0;for(let i=0;i<100;i++){
  const f={state:'stand',char:'canary',grounded:true,face:dir,vx:dir*Math.min(6,(i+1)*.4),vy:0,held:dir===1?B.right:B.left,banner:-1,sf:i};
  a.dist=(a.dist||0)+Math.abs(f.vx);C.track(a,f,1/60);
  const cel=A.celFor(f,{anim:a}),raw=A.pose(f,{anim:a}),p=R.preparePose(raw),s=R.skeleton(p);
  if(cel.name.startsWith('run ')){count++;assert.ok(p.lean>=-2&&p.lean<=8,`lean ${p.lean}`);assert.ok(Math.abs(s.sh[0]-s.hip[0])<=2.3);assert.ok(raw.feet);for(const n of ['nl','fl'])assert.ok(s[n].f[1]>=1.45);}
 }assert.ok(count>50);}
});
test('track stride has alternating knee recovery and independent run seating without changing walk seating',()=>{
 for(let i=0;i<4;i++){
  const p=A.RUN_CYCLE[i],q=A.RUN_CYCLE[i+4];assert.deepEqual(p.nl,q.fl);assert.deepEqual(p.fl,q.nl);assert.deepEqual(p.na,q.fa);assert.deepEqual(p.fa,q.na);assert.equal(p.headSeat,.5);
 }
 const pass=R.skeleton(R.preparePose(A.RUN_CYCLE[2]));assert.ok(pass.fl.f[1]>8);assert.ok(pass.fl.k[1]>15);
 for(const walk of [0,.5,1]){const f={state:'stand',char:'canary',grounded:true,face:1,vx:6,held:B.right,banner:-1};const a={phase:'run',gaitPhysics:{u:.25,blend:1,walk,length:160,lean:0,arm:0}};const p=A.celFor(f,{anim:a}).pose;assert.equal(p.headSeat,.5+1.5*walk);}
});
