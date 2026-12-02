'use strict';
// Actual native renderer, with live hair, cloth and connected visual deformation.
const fs=require('fs'),path=require('path'),root=process.argv[2]||path.resolve(__dirname,'../../..'),out=process.argv[3]||__dirname;
require(path.join(root,'tools/animation/motion-api.cjs'));const F=globalThis.FT,R=F.CharReforged;
const meta={w:R.W*2,h:R.H*2,ox:R.OX*2,oy:R.OY*2,px:R.PX/2,rows:[]},raw=[];
for(const id of ['5L','acL2','acH2','ajL2','ajH2','flightJab','5H','jH','flightSpin'])for(const uniform of [0,1]){
 const m=F.fighters.canary.moves[id],anim={};
 for(let t=0;t<m.s+m.a+m.r;t++){
  const f={id:1,char:'canary',state:'attack',move:id,sf:t,face:1,banner:-1,grounded:!m.air,x:0,y:0,vx:0,vy:0,uniform,team:uniform};
  F.AnimCore.track(anim,f,1/60);const o={anim,t:t/60,hairTime:t/60,hairDt:1/60},pose=F.CanaryAnim.pose(f,o),ras=new R.Ras(R.W,R.H,2);
  R.paint(ras,pose,F.CanaryArt.UNIFORMS[uniform],{hair:R.hairFor(f,pose,o),cloth:R.clothFor(f,pose,o),deform:R.runtimeDeform(f,pose)});
  raw.push(Buffer.from(ras.u.buffer));meta.rows.push({id,name:m.name,uniform,t,s:m.s,a:m.a,yaw:pose.yaw||0,boxes:F.moveHitboxes(m).filter(h=>t>=h.f0&&t<=h.f1)});
 }
}
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'flow.raw'),Buffer.concat(raw));fs.writeFileSync(path.join(out,'flow.json'),JSON.stringify(meta));
