'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),V=require('../tools/animation/volume.cjs'),M=require('../tools/animation/motion-api.cjs'),F=FT,R=F.CharReforged,B=F.util.B;
for(const dir of [-1,1])test('held slide on level floor does not reset at 48 ticks; release exits, direction '+dir,()=>{
 const w=new F.World({mode:'practice',noProps:true,seed:17}),f=w.addFighter({seat:0,team:0});
 Object.assign(f,{x:1700,y:0,vx:dir*13,vy:0,face:dir,grounded:true,ground:null,state:'slide',crouch:true,sf:0,room:1,spawnInv:0});
 const bits=B.down|(dir>0?B.right:B.left);for(let t=1;t<=100;t++){f.x=1700;f.y=0;f.ground=null;f.grounded=true;const before=Math.abs(f.vx);w.step({0:bits});assert.equal(f.state,'slide');assert.equal(f.sf,t);assert.ok(Math.abs(f.vx)<=before+.001);}
 w.step({0:0});assert.equal(f.state,'stand');
});
test('settled slide pose is continuous at old speed thresholds and new blend boundaries',()=>{
 const pose=v=>F.CanaryAnim.celFor({state:'slide',sf:55,char:'canary',grounded:true,face:1,vx:v,slideSlope:0},{}).pose;
 for(const v of [3.3,5,8,10]){const a=pose(v-.0001),b=pose(v+.0001);for(const j of ['nl','fl','na','fa'])assert.ok(Math.max(...a[j].map((x,i)=>Math.abs(x-b[j][i])))<.1,`${v} ${j}`);}
});
test('spatial garment proposals reduce or retain stretch without introducing deep intersections across both uniforms',()=>{
 for(const id of ['5H','jH','front-kick','front-kick-quarter','run','5L'])for(const uniform of [0,1]){const r=M.render(V.preset({id}),uniform,2,{volume:true,spatialCloth:true});let before=0,after=0;
 for(const f of r.meta.frames){const c=f.secondary.skirt.collision;assert.ok(c.maxStretch<=c.baseStretch+1e-7,`${id} frame ${f.tick}: ${c.maxStretch}`);assert.ok(c.maxPenetration<=Math.max(.08,c.basePenetration+.015)+1e-7);if(id==='5H'||id.startsWith('front-kick'))assert.ok(c.maxStretch<4.4,`${id} frame ${f.tick}: ${c.maxStretch}`);before+=c.beforeHits;after+=c.afterHits;assert.equal(f.secondary.skirt.coverage.mode,'geometry-only');}
 assert.ok(after<before*.03,`${id}: ${after}/${before}`);assert.equal(r.meta.audit.errors.length,0,id);}
});
