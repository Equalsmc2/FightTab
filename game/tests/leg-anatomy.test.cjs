const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const FT=require('./load.cjs');for(const name of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+name+'.js');
const A=FT.CanaryAnim,R=FT.CharReforged;
function check(p,label){
 const s=R.skeleton(R.preparePose(p));
 for(const l of [s.nl,s.fl]){
   assert.ok(Math.abs(Math.hypot(...l.r.map((v,i)=>v-l.k[i]))-R.BONE.thigh)<1e-6,label+' thigh');
   assert.ok(Math.abs(Math.hypot(...l.k.map((v,i)=>v-l.f[i]))-R.BONE.shin)<1e-6,label+' shin');
 }
 if(!p.climbGrip && !p.slideGround && !p.fit && !p.flat){
   for(const l of [p.nl,p.fl])assert.ok(l[1]>=-150&&l[1]<=0,label+' knee flexion');
 }
 if(p.ground===false||p.fit||p.flat||p.climbGrip||p.slideGround||p.feet||p.plant)return;
 assert.ok(Math.min(s.nl.k[1],s.fl.k[1])>=4.5,label+' knee must clear floor');
 assert.ok(Math.min(s.nl.f[1],s.fl.f[1])<=2.0,label+' shoe, not knee, is supporting the pose');
}
test('every live attack tick has coherent leg lengths and ordinary grounded poses stand on their feet',()=>{
 for(const [id,m] of Object.entries(FT.fighters.canary.moves))for(let sf=0;sf<m.s+m.a+m.r;sf++)check(A.celFor({state:'attack',char:'canary',move:id,sf,face:1,grounded:!m.air},{}).pose,id+'/'+sf);
});
test('stance, low guard, braking, landing, getting up and ordinary movement library support anatomy',()=>{
 for(const [lib,poses] of Object.entries({P:A.P,M:A.M,SP:A.SP,run:A.RUN_CYCLE,walk:A.WALK_CYCLE,jog:A.JOG_CYCLE}))for(const [id,p] of Object.entries(poses)){
   // The specifically approved deep downhill-slide keys intentionally use exaggerated folds and slope positioning.
   if(lib==='M'&&['slideDrop','slideSink','slideExtend','slideRun','slideFast','slideGlide','slideSlow'].includes(id))continue;
   check(p,lib+'/'+id);
 }
});
test('approved downhill slide cels unchanged across slopes, facing and uniforms',()=>{
 const samples=[];for(const grade of [-1,-.3,0,.3,1])for(const face of [-1,1])for(const sf of [0,2,4,6,10,26,34])for(const uniform of [0,1]){
 const p=A.celFor({state:'slide',sf,char:'canary',grounded:true,face,vx:face*(sf===34?2:9),slideSlope:grade},{}).pose;const ras=new R.Ras(R.W,R.H);R.paint(ras,p,FT.CanaryArt.UNIFORMS[uniform],{});samples.push(Buffer.from(ras.u.buffer));}
 assert.equal(crypto.createHash('sha256').update(Buffer.concat(samples)).digest('hex'),require('./legacy-art/approved-slide-193.json').sha256);
});
