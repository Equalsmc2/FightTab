const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const n of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+n+'.js');
const A=FT.CanaryAnim,R=FT.CharReforged,w=new FT.World({noProps:true});
const sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=v=>Math.hypot(...v),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b)/norm(a)/norm(b))))*180/Math.PI;
function fighter(l,i){return {char:'canary',state:'climb',ladder:i,face:1,grounded:false,x:(l.x0+l.x1)/2,y:l.y1-6,vx:0,vy:-3.9,banner:-1};}
test('climb IK preserves segment lengths and folds knees toward the climbing plane, not sideways',()=>{for(let i=0;i<w.climbs.length;i++){const f=fighter(w.climbs[i],i);for(let j=0;j<96;j++){f.y=w.climbs[i].y1-6-j*.25;const p=A.pose(f,{world:w,anim:{}}),s=R.skeleton(p);for(const k of ['nl','fl']){const a=sub(s[k].k,s[k].r),b=sub(s[k].f,s[k].k);assert.ok(Math.abs(norm(a)-R.BONE.thigh)<1e-6);assert.ok(Math.abs(norm(b)-R.BONE.shin)<1e-6);assert.ok(angle(a,b)<125);assert.ok(s[k].k[0]>s[k].r[0]);assert.ok(Math.abs(s[k].k[2]-s[k].r[2])<2.5);}for(const k of ['na','fa']){const a=sub(s[k].e,s[k].r),b=sub(s[k].h,s[k].e);assert.ok(Math.abs(norm(a)-R.BONE.upper)<1e-6);assert.ok(Math.abs(norm(b)-R.BONE.fore)<1e-6);assert.ok(angle(a,b)<145);}}}});
test('ladder planted hand and opposite shoe retain world rung height through the first half stride',()=>{const l=w.climbs[0],f=fighter(l,0);let h,foot;for(let j=0;j<24;j++){f.y=l.y1-6-j*.49;const s=R.skeleton(A.pose(f,{world:w,anim:{}})),hy=f.y-1.5*s.na.h[1],fy=f.y-1.5*s.fl.f[1];if(j===0){h=hy;foot=fy;}else {assert.ok(Math.abs(hy-h)<.7);assert.ok(Math.abs(fy-foot)<.7);}}});
test('stopping a lateral net traversal preserves the last reach, and descent reverses ladder choreography',()=>{const l=w.climbs[0],f=fighter(l,0),a={};const before=A.pose({...f,netClimb:1,netTravel:5,vx:3.6,vy:0},{anim:a});const idle=A.pose({...f,netClimb:1,netTravel:5,vx:0,vy:0},{anim:a});assert.deepEqual(before.climbGrip,idle.climbGrip);const up=A.pose(f,{world:w,anim:{}}),down=A.pose({...f,vy:3.9},{world:w,anim:{}});assert.deepEqual(up.climbGrip,down.climbGrip);});
test('net reaches along horizontal, vertical and diagonal travel with fixed-length limbs',()=>{
 const l=w.climbs[0],f={...fighter(l,0),netClimb:1,netTravel:0};
 const samples=[];
 for(const [vx,vy] of [[3.6,0],[-3.6,0],[0,-3.6],[0,3.6],[2.55,-2.55],[2.55,2.55]]){
  const a={},face=vx<0?-1:1,grips=[];
  for(let i=0;i<40;i++){
   const q={...f,face,vx,vy,sf:i,x:f.x+vx*i,y:f.y+vy*i};const p=A.pose(q,{anim:a}),s=R.skeleton(p);grips.push(p.climbGrip);
   for(const k of ['nl','fl']){assert.ok(Math.abs(norm(sub(s[k].k,s[k].r))-R.BONE.thigh)<1e-6);assert.ok(Math.abs(norm(sub(s[k].f,s[k].k))-R.BONE.shin)<1e-6);}
   for(const k of ['na','fa']){assert.ok(Math.abs(norm(sub(s[k].e,s[k].r))-R.BONE.upper)<1e-6);assert.ok(Math.abs(norm(sub(s[k].h,s[k].e))-R.BONE.fore)<1e-6);}
  }
  samples.push(grips[3]);
  assert.ok(new Set(grips.map(g=>JSON.stringify(g))).size>8);
 }
 assert.notDeepEqual(samples[0],samples[2]);assert.notDeepEqual(samples[2],samples[3]);assert.notDeepEqual(samples[4],samples[5]);
});
