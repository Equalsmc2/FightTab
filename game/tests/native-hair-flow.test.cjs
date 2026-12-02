const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const f of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+f+'.js');
const R=FT.CharReforged,A=FT.CanaryAnim,U=FT.CanaryArt.UNIFORMS;
const radii=[1.4,2.1,2.5,2.8,2.5,1.9,1.2,.4];
test('native lock follows physical nodes directly, with OG taper and native outline, at any orientation',()=>{
 for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const far of [false,true])for(const dir of [-1,1]){
  const pts=Array.from({length:8},(_,i)=>{const x=i*2.4,y=Math.sin(i*.7)*2;return [52+x*Math.cos(angle)-y*Math.sin(angle),30+x*Math.sin(angle)+y*Math.cos(angle)];});
  const calls=[];R.paintNativeLock({cap:(...args)=>calls.push(args)},pts,far,dir,U[0]);
  for(let i=1;i<pts.length;i++){
   assert.deepEqual(calls[i-1].slice(0,3),[pts[i-1],pts[i],radii[i]+.5]);
   assert.deepEqual(calls[i+6].slice(0,3),[pts[i-1],pts[i],radii[i]]);
  }
  assert.ok(calls.flat(2).every(Number.isFinite));
 }
});
test('native hair follows reversal and frozen pose without altering grip or feet',()=>{
 const state=FT.HairPhysics.create(),p=A.P.ready,f={x:0,y:0,face:1,char:'canary'};let h,old;
 const raster=(hair)=>{const r=new R.Ras(R.W,R.H,2);return {pixels:r.u,info:R.paint(r,p,U[0],{hair}).out};};
 for(let i=0;i<80;i++){
   f.x+=(i<25?5:i<45?0:-5);h=R.hairFor(f,p,{hairState:state,hairTime:i/60,hairDt:1/60});
   const a=raster(h),b=raster(null);assert.deepEqual(a.info.hands,b.info.hands);assert.deepEqual(a.info.joints,b.info.joints);
   if(i===24)old=a.pixels.slice();if(i===44)assert.notDeepEqual(a.pixels,old);
 }
 f.frozen=true;const a=R.hairFor(f,p,{hairState:state,hairTime:80/60,hairDt:1/60});const b=R.hairFor(f,p,{hairState:state,hairTime:81/60,hairDt:1/60});assert.deepEqual(a,b);
});
