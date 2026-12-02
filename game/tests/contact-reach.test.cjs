const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const n of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+n+'.js');
const R=FT.CharReforged,A=FT.CanaryAnim,U=FT.CanaryArt.UNIFORMS;
const fighter=(move,sf,m,face=1)=>({char:'canary',state:'attack',move,sf,face,grounded:!m.air,banner:-1,x:137.24,y:-32.31,vx:0,vy:0});
test('every move, each active tick, both faces: measurement endpoint reaches actual box edge, but rejected dagger layer is no longer painted',()=>{
 let n=0;for(const [id,m] of Object.entries(FT.fighters.canary.moves))for(let sf=0;sf<m.s+m.a+m.r;sf++)for(const face of [1,-1]){
  const f=fighter(id,sf,m,face),p=A.pose(f,{}),reach=R.contactReach(f,p);const live=m.hit.filter(h=>h.f0<=sf&&h.f1>=sf);
  if(!live.length){assert.equal(reach.length,0,id+'/'+sf);continue;}
  assert.ok(reach.length>0,id+'/'+sf);const bx=Math.round(f.x/R.PX)*R.PX,by=Math.round(f.y/R.PX)*R.PX;
  for(const r of reach){const x=bx+(r.target[0]-R.OX)*R.PX*face+(face<0?R.PX:0),y=by+(r.target[1]-R.OY)*R.PX;assert.ok(live.some(b=>{const q=(x-f.x)*face,z=y-f.y;return q>=b.x0&&q<=b.x1&&z>=b.y0&&z<=b.y1&&Math.min(Math.abs(q-b.x0),Math.abs(q-b.x1),Math.abs(z-b.y0),Math.abs(z-b.y1))<=R.PX;}),id+' endpoint');assert.ok(r.width>0&&r.width<=4.2);}
  for(const u of U){const ras=new R.Ras(R.W,R.H,2);R.paint(ras,p,u,{contactReach:reach});const clean=new R.Ras(R.W,R.H,2);R.paint(clean,p,u,{});assert.deepEqual(ras.u,clean.u,id+' old dagger disabled');assert.ok(!ras.u.some((v,i)=>v&&(i<ras.w||i>=ras.w*(ras.h-1)||i%ras.w===0||i%ras.w===ras.w-1)),id+' clipped');}n++;
 }assert.ok(n>300);
});
test('short reach does not add a smear; throw flags, props and allies never add a false melee hit; width tapers',()=>{
 const m=FT.fighters.canary.moves['5L'],f=fighter('5L',m.s,m),p=A.pose(f,{});const near={...m.hit[0],x0:12,x1:25};assert.equal(R.contactReach(f,p,[near]).length,0);for(const tag of ['throw','throwprop','throwally','throwbanner'])assert.equal(R.contactReach({...f,chain:[tag]},p).length,0);const a=R.contactReach(f,p)[0],b=R.contactReach({...f,sf:m.s+m.a-1},p)[0];assert.ok(b.width<a.width);assert.deepEqual(a.target,b.target);assert.equal(R.contactReach({...f,state:'stand'},p).length,0);
});
test('correct anatomical joints are selected for elbow, knee and shoulder attacks',()=>{for(const [move,joint] of [['5M','elbow'],['6M','knee'],['6H','shoulder'],['5H','foot'],['5L','hand']]){const m=FT.fighters.canary.moves[move],f=fighter(move,m.s,m),p=A.pose(f,{});assert.equal(R.contactReach(f,p)[0].joint,joint);}});
test('edited boxes remain independent of visual deformation and legacy art',()=>{const M=require('../tools/animation/motion-api.cjs'),r=M.preset('kick');assert.deepEqual(M.render(r,0,2).raw,M.render({...r,hitboxes:[]},0,2).raw);assert.deepEqual(M.render(r,0,1).raw,M.render({...r,hitboxes:[]},0,1).raw);});
