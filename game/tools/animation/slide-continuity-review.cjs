'use strict';
// Controlled flat-floor fixture: position pinned to the clear section so the
// slide clock is isolated from doors and walls. Real simulation and renderer.
const path=require('node:path'),fs=require('node:fs'),[tree,out]=process.argv.slice(2);
if(!tree||!out)throw Error('Usage: node slide-continuity-review.cjs BUILD_TREE OUTPUT_PREFIX');
require(path.resolve(tree,'tools/animation/motion-api.cjs'));const F=FT,R=F.CharReforged,A=F.CanaryAnim,B=F.util.B;
const w=new F.World({mode:'practice',noProps:true,seed:17}),f=w.addFighter({seat:0,team:0}),hairState=F.HairPhysics.create(),clothState=F.UniformCloth.create(),anim={};
Object.assign(f,{x:1700,y:0,vx:13,vy:0,face:1,grounded:true,ground:null,state:'slide',crouch:true,sf:0,room:1,spawnInv:0});
const frames=[],raw=[];let restarts=0;
for(let tick=0;tick<102;tick++){
 const o={anim,world:w,spatialCloth:true,hairTime:tick/60,hairDt:1/60,hairState,clothState};F.AnimCore.track(anim,f,1/60);const pose=A.pose(f,o),hair=R.hairFor(f,pose,o),cloth=R.clothFor(f,pose,o),ras=new R.Ras(R.W,R.H,2);R.paint(ras,pose,F.CanaryArt.UNIFORMS[0],{hair,cloth,volume:true,spatialCloth:true});
 frames.push({tick,state:f.state,sf:f.sf,vx:f.vx});raw.push(Buffer.from(ras.u.buffer));
 const prior=f.state;f.x=1700;f.y=0;f.ground=null;f.grounded=true;w.step({0:tick<99?B.right|B.down:0});if(prior!=='slide'&&f.state==='slide')restarts++;
}
fs.writeFileSync(out+'.raw',Buffer.concat(raw));fs.writeFileSync(out+'.json',JSON.stringify({w:R.W*2,h:R.H*2,frames,restarts}));console.log(out,restarts);
