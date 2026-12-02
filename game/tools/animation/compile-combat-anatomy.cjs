// Compile presentation-only attack anatomy from the live authored move specs.
const fs=require('fs'),path=require('path');if(!process.argv[2]||!process.argv[3])throw Error('Usage: node compile-combat-anatomy.cjs /path/to/extracted-v1.9.9 output.json');const root=path.resolve(process.argv[2]);require(path.join(root,'tests/load.cjs'));for(const n of ['canary-art','hair-physics','char-reforged','canary-anim'])require(path.join(root,'docs/js/'+n+'.js'));const A=FT.CanaryAnim,R=FT.CharReforged;const rad=Math.PI/180,L=R.BONE.thigh, F=1.6;const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),round=x=>Math.round(x*1000)/1000,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);const limbs=['nl','fl'];
// Individually chosen contact hip height and stance widths. Front foot, rear foot, art units.
const stance={jab:[17.8,6.4,-7],cross:[17.1,7.8,-8.8],closeelbow:[16.7,8,-7.6],elbow:[16,8.8,-9.6],charge:[15.5,10.2,-10.6],pivothook:[16.8,7.5,-8],palm:[19,5,-5.5],riseelbow:[18.9,4.6,-5.6],risepalm:[19,5,-5.4],launcher:[19.1,4.9,-5.3],liftPalm:[19.1,4.9,-5.3]};
const kickStance={snapkick:[18.2,-6.5],shin:[18.4,-6.8],roundhouse:[16.5,-8.3],thrustkick:[17.3,-7.7],driveknee:[18,-6.7],lowpoke:[12.5,-1.5,72,-12],sweep:[11.7,2.5,81,-11],slide:[10.8,3.8,83,-7]};
function solve(y,x,fy,max=118){let dx=x,dy=y-fy;const raw=Math.hypot(dx,dy);const min=2*L*Math.cos(max*rad/2),d=clamp(raw,min,2*L-.08),ang=Math.atan2(dx,dy)/rad,b=Math.acos(clamp(d/(2*L),-1,1))/rad;return [round(ang+b),round(-2*b)];}
function plant(y,x,side,max=118){const dy=y-F,min=2*L*Math.cos(max*rad/2);const maxX=Math.sqrt(Math.max(0,(2*L-.1)**2-dy**2));const minX=Math.sqrt(Math.max(0,min**2-dy**2));let sign=Math.sign(x)||side;let desired=sign*clamp(Math.abs(x),Math.min(minX,maxX),maxX);
 const legal=v=>{const angles=solve(y,v,F,max);return Math.abs(v)>=minX-.001&&y-L*Math.cos(angles[0]*rad)>=4.8;};
 if(legal(desired))return solve(y,desired,F,max);
 // For deep crouches, keep the support shoe under the body instead of forcing the knee onto the floor.
 let best=null,cost=Infinity;for(let v=-maxX;v<=maxX+.001;v+=.1)if(legal(v)&&Math.abs(v-desired)<cost){best=v;cost=Math.abs(v-desired);}
 return solve(y,best===null?maxX:best,F,max);}

function free(p,k,max=120){let [a,b]=p[k];b=clamp(b,-max,-1); // hinge flexion always backward, never hyperextension
 // Avoid over-folded thighs; high kicks are still possible through torso lean.
 if(b < -85) a=clamp(a,-60-(p.lean||0),125-(p.lean||0));
 return [round(a),round(b)];}
function floorPose(p,xy){ // solve supported and moving ankles without changing the rig's length
 let y=clamp(p.y,9.6,20.2);let q={...p,y,ground:true};if(p.fit)q.fit=false;
 const targets=xy.map(t=>[t[0],Math.max(F,t[1])]);
 // Lower the hips if a planted foot cannot reach; moving feet are allowed to lift but never penetrate.
 for(let i=0;i<2;i++){const [x,fy]=targets[i];if(fy<=F+.02) y=Math.min(y,F+Math.sqrt(Math.max(1,(2*L-.12)**2-x*x)));}
 q.y=round(Math.max(9.6,y));
 for(let i=0;i<2;i++){const k=limbs[i],[x,fy]=targets[i];q[k]=fy<=F+.02?plant(q.y,x,i?-1:1):solve(q.y,x,fy,120);}
 // Short targets can be lifted by the flexion limit. Preserve at least one grounded shoe and clearance.
 return q;
}
function authored(name,p,phase,limb,air){let s=R.skeleton(R.preparePose(p)),q={...p};let contact=phase==='hit'||phase==='sm';let ground=(!air&&p.ground!==false)||name==='slide';
 if(!ground){q.nl=free(q,'nl');q.fl=free(q,'fl');return q;}
 let y=s.hip[1];const x=limbs.map(k=>s[k].f[0]);const fy=limbs.map(k=>s[k].f[1]);const isKick=limb==='nl'||limb==='fl';
 if(contact&&stance[name]){const [h,a,b]=stance[name];return floorPose({...q,y:h},[[a,F],[b,F]]);}
 if(contact&&kickStance[name]){const [h,back,a,b]=kickStance[name];q.y=h;q.ground=true;if(q.fit)q.fit=false;q.nl=a===undefined?free(q,'nl'): [a,b];q.fl=plant(h,back,-1);return q;}
 // Preserve the authored chamber or recoil shape, but make support foot targets explicit.
 // Non-striking leg carries weight throughout a lifted kick. Punches use a staggered stance.
 y=clamp(y,11.4,18.8);q.y=y;
 if(isKick && fy[0]>F+3.5 && (p.nl[0]>28 || phase==='recovery')){
   const back=clamp(x[1]*.72,-9,-2.6);q.fl=plant(y,back,-1);q.nl=free(q,'nl');q.ground=true;if(q.fit)q.fit=false;
   const f=R.skeleton(q).nl.f;if(f[1]<F)q.nl=plant(y,clamp(f[0],3,10),1);
   return q;
 }
 const front=clamp(x[0]*.76,3.2,9.5),back=clamp(x[1]*.76,-9.8,-3.2);
 return floorPose(q,[[front,F],[back,F]]);
}
function patchPose(p,q){const r={y:round(q.y),nl:q.nl,fl:q.fl};if(q.ground!==p.ground)r.ground=q.ground;if(q.fit!==p.fit)r.fit=q.fit;return r;}
function recovery(prev,to,u){if(u>=1)return to;let t=ease(u);const a=R.preparePose(prev),b=R.preparePose(to),q={...to,y:lerp(a.y,b.y,t)};
 // When both ends are supported, move one shoe at a time, with a short swing arc.
 if(a.ground!==false&&b.ground!==false&&!a.fit&&!b.fit){const sa=R.skeleton(a),sb=R.skeleton(b);let first=sa.nl.f[1]>sa.fl.f[1]+.4?0:sa.fl.f[1]>sa.nl.f[1]+.4?1:0;let xy=limbs.map((k,i)=>{let u2=clamp((u-(i===first?0:.5))*2,0,1),v=ease(u2);let x=lerp(sa[k].f[0],sb[k].f[0],v),y=lerp(sa[k].f[1],sb[k].f[1],v);if(u2>0&&u2<1&&Math.abs(sa[k].f[0]-sb[k].f[0])>1.8)y+=Math.sin(Math.PI*u2)*1.2;return [x,y];}); // one sole must remain at the floor during support exchange
 const low=Math.min(xy[0][1],xy[1][1]);if(low>F){xy[0][1]-=low-F;xy[1][1]-=low-F;}
 return floorPose(q,xy);
 }
 // Airborne recoil uses angle arcs, not a fictitious floor; hop-knee landing resolves only at its grounded key.
 q.ground=false;if(q.fit)q.fit=false;for(const k of limbs)q[k]=a[k].map((v,i)=>round(lerp(v,b[k][i],t)));return q;
}
const data={};for(const [id,m] of Object.entries(FT.fighters.canary.moves)){
 const name=({j8L:'flipTap',j8M:'scissorFlip',j8H:'overheadFlip'})[id]||(A.PURSUIT[id]?id:m.anim);const spec=A.PURSUIT[id]||A.A[name],limb=spec.sm.smear[0];const ap=spec.a.map(([p,w])=>[authored(name,p,'anticipation',limb,m.air),w]);const hp=authored(name,spec.hit,'hit',limb,m.air);const sm={...authored(name,spec.sm,'sm',limb,m.air)};const ft=spec.ft.map(([p,w])=>[authored(name,p,'recovery',limb,m.air),w]);
 // Same authored chamber choice as the existing smear, but use the corrected angle pair.
 let best=0,dist=Infinity;for(let i=0;i<spec.a.length;i++){let v=spec.a[i][0][limb],d=Math.hypot(v[0]-spec.sm.smear[1][0],v[1]-spec.sm.smear[1][1]);if(d<dist){dist=d;best=i;}}
 const hold=Math.min(spec.hold||0,Math.floor(m.r/2)),ticks=m.r-hold,total=ft.reduce((n,x)=>n+x[1],0);let accum=0,start=0,prev=hp,rec=[];for(let i=0;i<ft.length;i++){const [p,w]=ft[i];accum+=w/total*ticks;const end=i===ft.length-1?ticks:Math.round(accum),n=end-start;if(n>0){const span=Math.min(n,Math.max(2,Math.ceil(n*.8)));for(let j=0;j<n;j++){let r=recovery(prev,p,Math.min(1,(j+1)/span));rec.push(patchPose(p,r));}prev=p;}start=end;}
 data[name]={a:ap.map(([p],i)=>patchPose(spec.a[i][0],p)),hit:patchPose(spec.hit,hp),sm:patchPose(spec.sm,sm),from:ap[best][0][limb],ft:ft.map(([p],i)=>patchPose(spec.ft[i][0],p)),rec};
}
fs.writeFileSync(process.argv[3],JSON.stringify(data,null,0));
