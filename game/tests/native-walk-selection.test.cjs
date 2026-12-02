const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const n of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+n+'.js');
const A=FT.CanaryAnim,C=FT.AnimCore,R=FT.CharReforged,B=FT.util.B;
const base={state:'stand',char:'canary',grounded:true,face:1,vx:0,vy:0,held:0,banner:-1,sf:0};
function step(a,f){a.dist=(a.dist||0)+Math.abs(f.vx);C.track(a,f,1/60);return A.celFor(f,{anim:a});}
test('real acceleration path reaches authored walking blend before sprint in both directions',()=>{
 for(const dir of [-1,1]){const a={},held=dir===1?B.right:B.left;let names=[];for(let i=0;i<40;i++){const f={...base,face:dir,held,vx:dir*Math.min(6,(i+1)*.4),sf:i};const c=step(a,f);names.push(c.name);const p=R.preparePose(A.pose(f,{anim:a}));for(const n of ['nl','fl'])assert.ok(p[n].every(Number.isFinite));}assert.ok(names.some(n=>n.startsWith('walk ')),names);assert.ok(names.slice(-8).every(n=>n.startsWith('run ')),names);}
});
test('slow gait uses authored walking arm and leg keys, not a renamed jog',()=>{
 const f={...base,vx:1.5,held:B.right};const a={phase:'run',gaitPhysics:{u:0,blend:0,walk:1,length:84,lean:0,arm:0}};
 const c=A.celFor(f,{anim:a});assert.match(c.name,/^walk /);const walk=R.preparePose(A.WALK_CYCLE[0]);assert.deepEqual(c.pose.na,walk.na);assert.deepEqual(c.pose.fa,walk.fa);assert.equal(C.def(f).stepLength(f,a),42);
 const j=A.celFor(f,{anim:{...a,gaitPhysics:{...a.gaitPhysics,walk:0}}});assert.notDeepEqual(c.pose.feet,j.pose.feet);
});
