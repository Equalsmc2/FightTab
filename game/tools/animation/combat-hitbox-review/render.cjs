'use strict';
// Reproducible comparison: use shipped live pose + exact active collision data.
const fs=require('fs'),path=require('path'),H=require('../hitbox-rig.cjs'),FT=globalThis.FT,R=FT.CharReforged;
const old=require('./baseline-1.13.7.json');const result=[];const buffers=[];
for(const [id,m] of Object.entries(FT.fighters.canary.moves)){
 const f={char:'canary',state:'attack',move:id,sf:m.s,x:0,y:0,face:1,banner:-1,grounded:!m.air,vx:0,vy:0,w:28,h:72,chain:[],crouch:!!m.crouch};
 const pose=FT.CanaryAnim.pose(f,{}),deform=R.runtimeDeform(f,pose),ras=new R.Ras(R.W,R.H,2);
 R.paint(ras,pose,FT.CanaryArt.UNIFORMS[0],{deform});buffers.push(Buffer.from(ras.u.buffer));
 result.push({id,name:m.name,tick:m.s,old:old[id].filter(b=>b.f0<=m.s&&b.f1>=m.s),now:FT.Fighter.activeBoxes(f).map(b=>b.r),oldHurt:[{x0:-14,x1:14,y0:-(m.crouch?48:72),y1:0}],hurt:FT.Fighter.hurtBoxes(f)});
}
const out=process.argv[2]||__dirname;fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'review.raw'),Buffer.concat(buffers));fs.writeFileSync(path.join(out,'review.json'),JSON.stringify({w:R.W*2,h:R.H*2,ox:R.OX*2,oy:R.OY*2,px:R.PX/2,rows:result},null,2));
