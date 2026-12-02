'use strict';
// Offline authoring. All positions are local world units, X forward, Y down.
const A=require('./motion-api.cjs'),FT=globalThis.FT,R=FT.CharReforged,S=require('./studio-core.js');
const clone=x=>JSON.parse(JSON.stringify(x)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),round=x=>Math.round(x*1000)/1000||0;
const joints=['hip','shoulder','neck','head',...['na','fa','nl','fl'].flatMap(j=>['root','mid','tip'].map(k=>j+'.'+k))];
const profiles={'5M':'mid','8M':'mid','acL3':'mid','ajM2':'mid','6M':'mid','acM2':'mid','jL':'mid','flightKnee':'mid','6H':'root'};
function move(id){const m=FT.fighters.canary.moves[id];if(!m)throw Error('unknown move');return m;}
function poseRecipe(id){const m=move(id),keys=[];for(let t=0;t<m.s+m.a+m.r;t++){const f={char:'canary',state:'attack',move:id,sf:t,face:1,banner:-1,grounded:!m.air,x:0,y:0,vx:0,vy:0},p=FT.CanaryAnim.pose(f,{});const d=R.runtimeDeform(f,p);keys.push({tick:t,base:'ready',ease:'hold',pose:{...Object.fromEntries(Object.entries(p).filter(([k])=>S.fields.includes(k))),...(d?{deform:d}:{})}});}return {schema:2,name:m.name+' / live attack',move:id,duration:keys.length,keys};}
function jointFrame(raw,j,visual){const p=R.preparePose(raw),physical=R.skeleton(p),s=visual?R.visualSkeleton(physical,p.deform):physical;let v,w;if(j.includes('.')){const [l,k]=j.split('.'),q=s[l],arm=l.endsWith('a'),mid=q[arm?'e':'k'],tip=q[arm?'h':'f'];v=k==='root'?q.r:k==='mid'?mid:tip;w=k==='root'?mid:k==='mid'?tip:mid;}else{v={hip:s.hip,shoulder:s.sh,neck:s.neckJoint,head:s.headJoint}[j];w=j==='hip'?s.sh:j==='shoulder'?s.neckJoint:j==='neck'?s.headJoint:s.neckJoint;}
const project=q=>{let y=-q[1];if(visual&&p.deform?.bodyY&&y< -3.5)y=-3.5+(y+3.5)*p.deform.bodyY;return [(s.hip[0]+(q[0]-s.hip[0])*s.cy-q[2]*s.sy)*R.PX,y*R.PX];};const a=project(v),b=project(w);return {at:a,angle:Math.atan2(b[1]-a[1],b[0]-a[0])};}
// Fit a generous distal impact envelope, rather than translating the old box.
// Each key is relative to its striking joint, so authored pose edits rebake it.
const upward=new Set(['8L','8M','8H','acM3','liftPalm','j8L','j8M','j8H','ajM3','flightKnee']);
const downward=new Set(['j2L','j2M','j2H','ajH3','flightMeteor']);
const sweeping=new Set(['5H','jH','flightSpin','2M','acH2','ajH2','ajH3','j2H','j8M','j8H']);
function defaults(id,frames){
 const m=move(id),limb=FT.CanaryAnim.celFor({char:'canary',state:'attack',move:id,sf:m.s-1,face:1,banner:-1,grounded:!m.air},{}).pose.smear?.[0];if(!limb)throw Error('no striking limb '+id);
 const part=profiles[id]||'tip',joint=limb+'.'+part,visual=['5L','5H'].includes(id),mode=visual?'deformation':'bone',leg=limb.endsWith('l'),up=upward.has(id),down=downward.has(id),sweep=sweeping.has(id);
 return m.hit.map((h,source)=>{
  const keys=[];
  for(let t=h.f0;t<=h.f1;t++){
   const p=frames[t].pose,a=jointFrame(p,joint,visual).at,mid=jointFrame(p,limb+'.mid',visual).at,tip=jointFrame(p,limb+'.tip',visual).at;
   // A strike includes the contacting surface and part of the preceding segment,
   // with hand-tuned generous leading padding. No separate visual blade.
   let left=leg?9:7,right=leg?12:10,top=leg?10:9,bottom=leg?9:9;
   if(part==='mid'){left=7;right=13;top=10;bottom=10;}
   if(part==='root'){left=6;right=24;top=16;bottom=12;}
   if(m.lvl===3){right+=3;top+=2;bottom+=2;}
   if(up){left=11;right=14;top=m.lvl===3?21:17;bottom=7;}
   if(down){left=11;right=13;top=10;bottom=m.lvl===3?19:14;}
   if(id==='2L'||id==='2M'||id==='2H'){top=10;bottom=7;right=id==='2H'?18:14;}
   if(id==='jH'){top=Math.max(top,a[1]-h.y0);bottom=Math.max(bottom,h.y1-a[1]);}
   // A modest proximal sweep covers contact along the shin/forearm, not the entire torso.
   const proximal=part==='tip'?mid.map((v,i)=>a[i]+(v-a[i])*.40):a;
   let x0=Math.min(a[0]-left,proximal[0]-5),x1=Math.max(a[0]+right,proximal[0]+5),y0=Math.min(a[1]-top,proximal[1]-5),y1=Math.max(a[1]+bottom,proximal[1]+5);
   // Keep low strikes low; cap grounded penetration at the original floor allowance.
   if(!m.air)y1=Math.min(y1,h.y1>0?h.y1:0);
   if(id==='2H')y1=h.y1;
   if(id==='jH'){y0=h.y0;y1=h.y1;}
   if(['acM2','acH2','ajM2','ajM3'].includes(id))x1=Math.max(x1,h.x1);
   if(id==='ajM3')y1=Math.max(y1,h.y1);
   // Shoulder charge and pursuit attacks retain forgiving forward contact for chain routing.
   if(id==='6H')x1=Math.max(x1,34);
   if(id.startsWith('flight')||id==='liftPalm')x1=Math.max(x1,Math.min(h.x1,Math.max(a[0]+right,29)));
   // Individually fitted contact pads for the five reviewed moves. Keep
   // the actual attacking joint and a short anatomical follow-through only.
   const targeted={
     '5M':[7,10,9,8], '8H':[8,9,12,8],
     'acH2':[9,13,10,9], 'ajM2':[7,13,9,9],
     'liftPalm':[8,11,10,10]
   }[id];
   if(targeted){const [l,r,u,d]=targeted;x0=a[0]-l;x1=a[0]+r;y0=a[1]-u;y1=a[1]+d;}
   keys.push({tick:t,offset:[round((x0+x1)/2-a[0]),round((y0+y1)/2-a[1])],size:[round(x1-x0),round(y1-y0)]});
  }
  return {source,f0:h.f0,f1:h.f1,mode,joint,shape:'rectangle',size:keys[0].size,offset:keys[0].offset,rotation:0,localRotation:false,sweep:sweep&&id!=='acH2',keys,reforged:true};
 });
}
const modes=['manual','bone','deformation','swept'];const shapes=['rectangle','circle','capsule'];
function valid(b,m){if(!b||!Number.isInteger(b.source)||!m.hit[b.source]||!modes.includes(b.mode)||!shapes.includes(b.shape)||!Number.isInteger(b.f0)||!Number.isInteger(b.f1)||b.f0<m.s||b.f1>=m.s+m.a||b.f1<b.f0)throw Error('invalid binding or active window');if(b.mode!=='manual'&&!joints.includes(b.joint))throw Error('unknown joint');const pair=(v,lim,positive=false)=>Array.isArray(v)&&v.length===2&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=lim&&(!positive||x>0));if(!pair(b.size,180,true)||!pair(b.offset,180)||!Number.isFinite(b.rotation??0)||Math.abs(b.rotation??0)>360)throw Error('invalid shape dimensions or transform');if(b.maxDrift!==undefined&&(!Number.isFinite(b.maxDrift)||b.maxDrift<0||b.maxDrift>100))throw Error('invalid drift limit');if(b.keys!==undefined&&(!Array.isArray(b.keys)||b.keys.length>64||b.keys.some((k,i)=>!Number.isInteger(k.tick)||k.tick<b.f0||k.tick>b.f1||(i&&k.tick<=b.keys[i-1].tick)||k.offset!==undefined&&!pair(k.offset,180)||k.size!==undefined&&!pair(k.size,180,true)||k.rotation!==undefined&&(!Number.isFinite(k.rotation)||Math.abs(k.rotation)>360))))throw Error('invalid binding keys');}
function sample(b,t){let current={tick:b.f0,offset:b.offset,size:b.size,rotation:b.rotation??0};const keys=[current];for(const k of b.keys||[]){current={...current,...k};if(k.tick===keys.at(-1).tick)keys[keys.length-1]=current;else keys.push(current);}let i=0;while(i+1<keys.length&&keys[i+1].tick<=t)i++;const a=keys[i],z=keys[i+1]||a,u=z.tick===a.tick?0:(t-a.tick)/(z.tick-a.tick),get=k=>Array.isArray(a[k])?a[k].map((x,j)=>x+(z[k][j]-x)*u):a[k]+(z[k]-a[k])*u;return {offset:get('offset'),size:get('size'),rotation:get('rotation')};}
function geometry(b,p,t){const k=sample(b,t),j=b.mode==='manual'?{at:[0,0],angle:0}:jointFrame(p,b.joint,b.mode==='deformation'||b.visual===true),local=b.localRotation?j.angle:0,c=Math.cos(local),s=Math.sin(local),center=[j.at[0]+k.offset[0]*c-k.offset[1]*s,j.at[1]+k.offset[0]*s+k.offset[1]*c],angle=k.rotation*Math.PI/180+local;let w=k.size[0]/2,h=k.size[1]/2,ex,ey;if(b.shape==='circle'){ex=ey=w;}else if(b.shape==='capsule'){const radius=Math.min(w,h),len=Math.max(0,w-radius);ex=Math.abs(Math.cos(angle))*len+radius;ey=Math.abs(Math.sin(angle))*len+radius;}else{ex=Math.abs(Math.cos(angle))*w+Math.abs(Math.sin(angle))*h;ey=Math.abs(Math.sin(angle))*w+Math.abs(Math.cos(angle))*h;}return {x0:center[0]-ex,y0:center[1]-ey,x1:center[0]+ex,y1:center[1]+ey};}
function bakeFrames(recipe,frames,bindings){const m=move(recipe.move);if(frames.length!==m.s+m.a+m.r)throw Error('recipe duration must match real attack');if(!Array.isArray(bindings)||bindings.length>32)throw Error('max 32 bindings');const hitboxes=[],report=[];for(const b of bindings){valid(b,m);const old=m.hit[b.source];let previous;for(let t=b.f0;t<=b.f1;t++){let r=geometry(b,frames[t].pose,t),raw={...r};if(previous&&(b.sweep||b.mode==='swept')){r={x0:Math.min(r.x0,previous.x0),y0:Math.min(r.y0,previous.y0),x1:Math.max(r.x1,previous.x1),y1:Math.max(r.y1,previous.y1)};}previous=raw;for(const k of ['x0','y0','x1','y1']){if(b.maxDrift!==undefined)r[k]=clamp(r[k],old[k]-b.maxDrift,old[k]+b.maxDrift);r[k]=round(r[k]);}if(r.x1<=r.x0||r.y1<=r.y0||Object.values(r).some(x=>!Number.isFinite(x)||Math.abs(x)>200))throw Error('invalid baked rectangle');hitboxes.push({source:b.source,f0:t,f1:t,...r});report.push({tick:t,joint:b.joint,mode:b.mode,shape:b.shape,delta:Math.max(...Object.keys(r).map(k=>Math.abs(r[k]-old[k])))});}}
if(hitboxes.length>64)throw Error('bake exceeds 64 rectangles; split the draft');return {hitboxes,report};}
function preset({id}){const recipe=poseRecipe(id);const saved=require('./hitbox-bindings.json');recipe.bindings=process.argv.includes('--reset')?defaults(id,A.compile(recipe).frames):clone(saved[id]||defaults(id,A.compile(recipe).frames));return recipe;}
function bake({recipe,bindings}){const r=clone(recipe),c=A.compile(r),result=bakeFrames(r,c.frames,bindings??r.bindings??defaults(r.move,c.frames));r.bindings=clone(bindings??r.bindings??defaults(r.move,c.frames));r.hitboxes=result.hitboxes;return {recipe:r,...result};}
// Collision-only articulated hurt regions for authored attacks. The static
// body rectangle remains the fallback for locomotion and non-melee systems.
function hurtFrames(recipe){const c=A.compile(recipe);return c.frames.map(f=>{
 const p=f.pose,at=j=>jointFrame(p,j,true).at,region=(a,b,r)=>({x0:round(Math.min(a[0],b[0])-r),y0:round(Math.min(a[1],b[1])-r),x1:round(Math.max(a[0],b[0])+r),y1:round(Math.max(a[1],b[1])+r)});
 const shoulder=at('shoulder'),hip=at('hip');
 // Derive head bounds from the actual native head plate around its articulated
 // chin pivot. Hair chains are cosmetic, not vulnerable extensions.
 const prepared=R.preparePose(p),sk=R.visualSkeleton(R.skeleton(prepared),prepared.deform),project=v=>[R.OX+sk.hip[0]+(v[0]-sk.hip[0])*sk.cy-v[2]*sk.sy,R.OY-v[1]],layout=R.headLayout(prepared,sk,project,true),faces=FT.CanaryArt.plates[R.nativeView(sk)],grid=faces[(prepared.face||'side').replace(/^front_/, '')]||faces.side;
 const pts=[];for(let y=0;y<grid.length;y++)for(let x=0;x<grid[y].length;x++){if(grid[y][x]==='.')continue;const v=layout.rotV([(x-16)*(layout.flipHead?-1:1)/2,(y-31)/2]);pts.push([(layout.hx+v[0]-R.OX)*R.PX,(layout.hy+v[1]-R.OY)*R.PX]);}
 const headBox=pts.length?region([Math.min(...pts.map(q=>q[0])),Math.min(...pts.map(q=>q[1]))],[Math.max(...pts.map(q=>q[0])),Math.max(...pts.map(q=>q[1]))],1.5):region(at('head'),at('head'),9);
 const boxes=[region(shoulder,hip,10),headBox];
 for(const j of ['na','fa','nl','fl']){const a=at(j+'.root'),b=at(j+'.mid'),c=at(j+'.tip'),leg=j.endsWith('l');boxes.push(region(a,b,leg?5:4.5),region(b,c,leg?5.5:4.5));}
 if(!move(recipe.move).air)for(const box of boxes)box.y1=Math.min(box.y1,0);
 return boxes.filter(b=>b.x1>b.x0&&b.y1>b.y0);
});}
function catalog(){return {modes,shapes,joints,moves:Object.keys(FT.fighters.canary.moves),units:'world units; X forward, Y down; angles degrees; tick ranges inclusive',runtime:'Baked axis-aligned rectangles; circles/capsules and rotated rectangles are conservative bounds, not exact collision tests. Sweeps cover adjacent active local poses only.',fields:{source:'original damage source',f0:'first active tick',f1:'last active tick',offset:'center relative to joint (manual: root)',size:'width,height; circle uses width; capsule horizontal axis',rotation:'degrees',localRotation:'inherit bone direction',visual:'use deformation for swept mode',sweep:'include previous active pose',maxDrift:'optional per-edge bound relative to original',keys:'ordered tick/offset/size/rotation keys'}};}
function edit({recipe,bindings}){return bake({recipe,bindings});}
function audit({recipe}){const r=bake({recipe});return {frames:r.report,rectangles:r.hitboxes.length,maxDelta:Math.max(0,...r.report.map(x=>x.delta)),activeTicks:[...new Set(r.hitboxes.map(x=>x.f0))],approximation:catalog().runtime};}
// Explicit, independent hurtbox authoring: draft only, no attack metadata.
function hurt({recipe,bindings}){const c=A.compile(recipe);if(!Array.isArray(bindings)||bindings.length>16)throw Error('max 16 hurt bindings');return {frames:c.frames.map(f=>({tick:f.tick,boxes:bindings.filter(b=>f.tick>=b.f0&&f.tick<=b.f1).map(b=>{valid({...b,source:0},{s:0,a:c.duration,hit:[{}]});return geometry(b,f.pose,f.tick);})})),runtime:false};}
module.exports={actions:{hitbox_catalog:catalog,hitbox_preset:preset,edit_hitbox_bindings:edit,bake_hitboxes:bake,audit_hitboxes:audit,draft_hurtboxes:hurt},preset,bake,bakeFrames,defaults,jointFrame,hurtFrames};
