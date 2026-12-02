'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),V=require('../tools/animation/volume.cjs'),S=require('../tools/animation/motion-server.cjs');const F=FT,R=F.CharReforged;
const paint=(pose,volume,uniform=0,opt={})=>{const ras=new R.Ras(R.W,R.H,2),r=R.paint(ras,pose,F.CanaryArt.UNIFORMS[uniform],{volume,...opt});return {pixels:ras.u,out:r.out,physical:r.s};};
const equal=(a,b)=>assert.deepEqual(a,b);
test('explicit experimental opt-in: legacy, planar, contact and split layers remain exact',()=>{
 for(const p of [F.CanaryAnim.P.ready,...F.CanaryAnim.RUN_CYCLE,...F.CanaryAnim.CARRY_RUN_CYCLE])for(const u of [0,1])equal(paint(p,false,u).pixels,paint(p,true,u).pixels);
 for(const id of V.catalog().moves){const m=F.fighters.canary.moves[id],p=F.CanaryAnim.expressiveCel(id,m.s).pose;assert.ok(!p.limb3);equal(paint(p,false).pixels,paint(p,true).pixels);const q=F.CanaryAnim.expressiveCel(id,0).pose;for(const layer of ['back','front'])equal(paint(q,false,0,{layer}).pixels,paint(q,true,0,{layer}).pixels);}
});
test('closed cross-section stays visible when an arm points exactly along camera depth; no zero-length or detached joints',()=>{
 const ras=new R.Ras(R.W,R.H,2),p={...F.CanaryAnim.P.ready,yaw:0,limb3:{na:[90,90,90,90]}},s=R.skeleton(R.preparePose(p)),v=new R.LimbVolume(ras,s),rows=F.CanaryArt.parts.sleeve,col={};for(const ch of new Set(rows.join('')))if(ch!=='.')col[ch]=0xff332244;
 v.tube(s.na.r,s.na.e,rows,col,3,12,1.03,1,v.axis(90,90));assert.ok(v.u.filter(Boolean).length>=15,'end-on surface must have finite cross-section');assert.ok(v.z.filter(Number.isFinite).length>=15);assert.ok(Math.abs(Math.hypot(...s.na.e.map((x,i)=>x-s.na.r[i]))-R.BONE.upper)<1e-8);
});
test('360-degree orbit, all nine spatial moves and alternate yaw render finite volumes in both palettes without changing geometry',()=>{
 for(const id of ['arm-orbit',...V.catalog().moves])for(const uniform of [0,1]){const q=V.pair({recipe:V.preset({id}),uniform});assert.equal(q.report.afterAudit.errors.length,0,id);assert.ok(q.report.frames.some(f=>f.changed>0),id);for(const f of q.report.frames){assert.ok(f.areaAfter>0&&f.areaAfter/f.areaBefore>.75&&f.areaAfter/f.areaBefore<1.25,id+' silhouette');for(const l of Object.values(f.limbs))assert.ok(l.projectedRatios.every(v=>Number.isFinite(v)&&v>=0&&v<=1.00001));if(f.volume)assert.ok(f.volume.visible+f.volume.occluded>0);}}
 const p=V.pair({recipe:V.preset({id:'arm-orbit'}),viewYaw:90});assert.equal(p.report.afterAudit.errors.length,0);
});
test('runtime run/carry pose benchmark is raster identical; mirror grip metadata and physical bones unchanged even when opt-in',()=>{
 for(const id of ['run','carry']){const q=V.pair({recipe:V.preset({id})});assert.equal(q.report.unchanged,q.report.duration);}
 const pose=F.CanaryAnim.expressiveCel('5L',1).pose;for(const face of [-1,1]){const f={x:300,y:0,char:'canary',face,uniform:0};const a=R.draw(null,f,{reforgedPose:pose,volume:false}),b=R.draw(null,f,{reforgedPose:pose,volume:true});equal(a.hand,b.hand);equal(a.farHand,b.farHand);equal(a.head,b.head);}equal(paint(pose,false).physical,paint(pose,true).physical);
});
test('read-only MCP workshop exposes real PNG and exact per-frame 3D diagnostic reports',()=>{for(const name of ['volume_catalog','volume_preset','volume_review'])assert.ok(S.definitions.some(x=>x.name===name));const v=S.action('volume_review',{recipe:V.preset({id:'5H'}),tick:8,uniform:1});assert.equal(Buffer.from(v.pngBase64,'base64').subarray(1,4).toString(),'PNG');assert.equal(v.frame.tick,8);assert.ok(v.frame.volume.segments>=2);assert.throws(()=>S.action('volume_review',{recipe:V.preset({id:'5H'}),tick:999}));});
