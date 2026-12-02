'use strict';
// Read-only volumetric rig review. Uses the shipped native renderer and the
// same compiled pose/secondary-motion timeline in both A/B variants.
const M=require('./motion-api.cjs'),I=require('./intelligence.cjs'),F=globalThis.FT,R=F.CharReforged;
const ids=['5L','acL2','acH2','ajL2','ajH2','flightJab','5H','jH','flightSpin'];
const clone=x=>JSON.parse(JSON.stringify(x));
function catalog(){return {moves:ids,benchmarks:['arm-orbit','run','carry','front-kick','front-kick-quarter'],scope:'Opt-in native spatial limbs only; split carry layers and planar poses remain original.',units:'rig units, degrees, 60 ticks per second',controls:['uniform','viewYaw','tick','limb3 (four absolute pitch/azimuth angles)','volume/deformation'],art:'Original indexed sprite plates; no new imagery.'};}
function preset({id}){
 if(ids.includes(id)||Object.hasOwn(F.fighters.canary.moves,id))return I.stages({id}).recipe;
 if(id==='front-kick'||id==='front-kick-quarter'){
  // An ordinary editable recipe, not a new combat move. Keep the supporting
  // foot planted, chamber the knee, extend toward body-forward (+X), hold,
  // retract through the same arc, then settle. The camera view differs only.
  const angle=id==='front-kick'?80:40;
  const frames=[
   [0,19.8,0,12,-6,0,8,38], [7,19.3,3,28,-28,0,16,55],
   [15,19.8,-8,84,-35,0,30,80], [21,20.1,-12,102,90,0,35,75],
   [29,20.1,-12,102,96,0,35,75], [36,19.8,-8,83,-34,0,28,80],
   [45,19.3,2,28,-28,0,16,55], [53,19.8,0,12,-6,0,8,38]
  ];
  return {schema:2,name:id==='front-kick'?'Forward kick • near end-on depth test':'Forward kick • three-quarter depth test',duration:54,intention:{type:'kick',limb:'nl',contactTick:24},keys:frames.map(([tick,y,lean,thigh,shin,az,arm,bend])=>({tick,base:'ready',ease:'smooth',pose:{y:19.8,lean,yaw:angle,ground:false,nl:[thigh,shin-thigh],fl:[-10,10],na:[arm,bend],fa:[-18,70],limb3:{nl:[thigh,az,shin,az]},point:'n',face:'focus'}}))};
 }
 if(id==='arm-orbit')return {schema:2,name:'360-degree arm orbit • technical fixture',duration:60,loop:true,keys:Array.from({length:60},(_,tick)=>({tick,base:'ready',ease:'hold',pose:{limb3:{na:[90,tick*6,90,tick*6+25]},yaw:0}}))};
 if(id==='run'||id==='carry'){
  const a=F.CanaryAnim,anim={},duration=32,keys=[],world=id==='carry'?new F.World({seed:1,mode:'practice',noProps:true}):null;
  const f=world?world.addFighter({seat:0,team:0}):{id:1,char:'canary',banner:-1};
  Object.assign(f,{state:'stand',grounded:true,face:1,x:300,y:0,vx:id==='carry'?3.8:6,vy:0,held:F.util.B.right,sf:0,banner:-1});
  if(world){const p=world.addProp('trashcan',330,0);f.carry={type:'prop',id:p.id,mass:p.mass};const t=F.Carry.target(p,f);p.cdx=t.dx;p.cdy=t.dy;p.ang=t.ang;p.x=f.x+t.dx;p.y=f.y+t.dy;p.carrier=f.id;}
  for(let tick=0;tick<duration;tick++){f.sf=tick;anim.dist=(anim.dist||0)+Math.abs(f.vx);F.AnimCore.track(anim,f,1/60);const pose=a.pose(f,{anim,world});keys.push({tick,base:'ready',ease:'hold',pose:clone(pose)});}
  // API validation only allows supported pose fields. The runtime carry/IK
  // benchmark is also covered directly in tests, including actual split layers.
  for(const k of keys){k.pose={...R.preparePose(k.pose),ground:false};for(const key of ["ik","faceOverride","carryProp"])delete k.pose[key];}
  return {schema:2,name:id==='run'?'Athletic run • runtime pose sample':'Object handling • runtime carry pose sample',duration,keys};
 }
 throw Error('Unknown volume benchmark or move');
}
function pair({recipe,uniform=0,viewYaw=0,spatialCloth=false}){
 if(![0,1].includes(uniform)||!Number.isFinite(viewYaw)||Math.abs(viewYaw)>360)throw Error('Invalid view or uniform');
 const r=clone(recipe);
 if(viewYaw){const compiled=M.compile(r);r.keys=compiled.frames.map(f=>({tick:f.tick,base:'ready',ease:'hold',root:f.root,pose:{...f.pose,yaw:(f.pose.yaw||0)+viewYaw}}));delete r.locks;delete r.rootVelocity;r.floor=false;}
 const before=M.render(r,uniform,2,{volume:spatialCloth}),after=M.render(r,uniform,2,{volume:true,spatialCloth});
 const n=before.meta.n,w=before.meta.w,h=before.meta.h,size=w*h*4,frames=[];
 for(let t=0;t<n;t++){
  const b=before.raw.subarray(t*size,(t+1)*size),a=after.raw.subarray(t*size,(t+1)*size),f=after.meta.frames[t],p=R.preparePose(f.pose),s=R.skeleton(p),limbs={};let changed=0,areaBefore=0,areaAfter=0,added=0,removed=0;
  for(let i=0;i<size;i+=4){const ba=b[i+3]>0,aa=a[i+3]>0;areaBefore+=ba;areaAfter+=aa;added+=aa&&!ba;removed+=ba&&!aa;if(b.readUInt32LE(i)!==a.readUInt32LE(i))changed++;}
  for(const key of ['na','fa','nl','fl']){const l=s[key],arm=key.endsWith('a'),mid=l[arm?'e':'k'],tip=l[arm?'h':'f'],world=v=>[(v[0]-s.hip[0])*s.cy-v[2]*s.sy+s.hip[0],v[1],(v[0]-s.hip[0])*s.sy+v[2]*s.cy];const pts=[l.r,mid,tip].map(world);const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),ratios=[0,1].map(i=>Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1])/length(pts[i],pts[i+1]));limbs[key]={points:pts,projectedRatios:ratios,spatial:!!p.limb3?.[key],boneLengths:[length(pts[0],pts[1]),length(pts[1],pts[2])]};}
  frames.push({tick:t,changed,areaBefore,areaAfter,added,removed,volume:f.volume||null,secondary:f.secondary||null,limbs});
 }
 return {before,after,report:{name:r.name,uniform,viewYaw,spatialCloth,w,h,duration:n,frames,unchanged:frames.filter(f=>!f.changed).length,beforeAudit:before.meta.audit,afterAudit:after.meta.audit}};
}
function review(args,png){const x=pair(args),{w,h,duration}=x.report,t=args.tick??0;if(!Number.isInteger(t)||t<0||t>=duration)throw Error('Tick outside recipe');const size=w*h*4,rgba=Buffer.alloc(w*2*h*4);for(let y=0;y<h;y++){for(const [i,src] of [x.before.raw,x.after.raw].entries()){const at=t*size+y*w*4;src.copy(rgba,(y*w*2+i*w)*4,at,at+w*4);}}return {report:x.report,frame:x.report.frames[t],pngBase64:png(w*2,h,rgba).toString('base64')};}
module.exports={catalog,preset,pair,review};
