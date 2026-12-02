const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const f of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+f+'.js');
const R=FT.CharReforged,A=FT.CanaryAnim,U=FT.CanaryArt.UNIFORMS;
test('Native neck has a continuous pixel connection from collar to head in directional and authored poses',()=>{
 const poses=Object.values(A.P).filter(p=>p&&Array.isArray(p.nl));
 for(const yaw of [0,48,90,180,270])for(const lean of [-90,0,30,90,180,270])for(const hd of [[0,0],[0,-3],[2,-2]])poses.push({...A.P.ready,yaw,lean,hd});
 for(const [move,m] of Object.entries(FT.fighters.canary.moves))for(const sf of [0,m.s-1,m.s,m.s+m.a+m.r-1])poses.push(A.celFor({state:'attack',char:'canary',move,sf,face:1,grounded:!move.startsWith('j')},{}).pose);
 for(const u of U)for(const p of poses){const ras=new R.Ras(R.W,R.H,2),{s,P}=R.paint(ras,p,u,{}),l=R.headLayout(R.preparePose(p),s,P,true);const a=P([s.sh[0]-s.up[0]*1.8,s.sh[1]-s.up[1]*1.8,0]),v=l.rotV([0,-3]),b=[l.hx+v[0],l.hy+v[1]];for(let i=0;i<=24;i++){const t=i/24,x=(a[0]+(b[0]-a[0])*t)*2,y=(a[1]+(b[1]-a[1])*t)*2;assert.ok(ras.u[Math.floor(y)*ras.w+Math.floor(x)],`neck gap ${JSON.stringify(p)} at ${x},${y}`);}}
});

test('Native head sits lower at the collar with hair roots following the same offset',()=>{
 for(const yaw of [0,48,90,180,270])for(const lean of [-90,0,13,90,180,270]){
  const p={...A.P.ready,headSeat:2,yaw,lean},r=new R.Ras(R.W,R.H,2),{s,P}=R.paint(r,p,U[0],{});
  const old=R.headLayout(R.preparePose(p),s,P,false),now=R.headLayout(R.preparePose(p),s,P,true);
  const dx=now.hx-old.hx,dy=now.hy-old.hy;
  assert.ok(Math.abs(dx+2*s.up[0]*s.cy)<=1);assert.ok(Math.abs(dy-2*s.up[1])<=1);
  for(const side of [-1,1])assert.deepEqual(now.tailRoot(side).map((v,i)=>Math.round((v-old.tailRoot(side)[i])*1000)/1000),[dx,dy]);
 }
 for(const u of U)for(const name of ['actingReady','actingBreathe','ready','guard']){
  const p=A.P[name],r=new R.Ras(R.W,R.H,2),{s,P}=R.paint(r,p,u,{skipNearArm:true,skipFarArm:true});
  const l=R.headLayout(R.preparePose(p),s,P,true),sh=P(s.sh);
  assert.equal(l.seat,["ready","guard"].includes(name)?0:2,`${name} wrong visual seat`);
  const a=P([s.sh[0]-s.up[0]*1.8,s.sh[1]-s.up[1]*1.8,0]),v=l.rotV([0,-3]),b=[l.hx+v[0],l.hy+v[1]];
  for(let i=0;i<=16;i++){const t=i/16,x=Math.floor((a[0]+(b[0]-a[0])*t)*2),y=Math.floor((a[1]+(b[1]-a[1])*t)*2);assert.ok(r.u[y*r.w+x],`${name} detached at ${x},${y}`);}
 }
});

test('Approved head seating remains protected; directional artwork snapshots in both uniforms',()=>{
 const crypto=require('node:crypto');
 const expected={
  "guard": [
    "92b8393b06504e3191b82e4ba0e61ee211fb6dcb999d58e26da609cdc09df441",
    "c91d5502a801ce2309babb32343179e8b0fc9862d9f88d47b2e7564e34cd3d9d"
  ],
  "ready": [
    "ba5ab90bff11e8e2405a5c89ea3118b649771123bae9c0dff8e980a633e0e8e6",
    "d8f8113c16996fad1141a50921e4d0ca419bf8d9d1aaecc9af45bdabaac895d8"
  ],
  "actingReady": [
    "8a4f34387dcd16f0cc9724a00eaedbaa35a7a5d6da6db61f118f804df94cb0ff",
    "6e8a3c5b9bc9c8f31b2f8a9aa8088a4600ffe0ce41ed84737cef22a7fe078bfc"
  ],
  "actingBreathe": [
    "0962869258f32ce3e24a9548ffa19a3ad149546af77ee75e8ad8fc2304994547",
    "c156c6a37a6088c862fb164cb50e3f2e2d1e7662a2eaebe749f0d8df7c6330c1"
  ]
};
 for(const [name,hashes] of Object.entries(expected))for(let i=0;i<2;i++){
  const r=new R.Ras(R.W,R.H,2);R.paint(r,A.P[name],U[i],{});
  assert.equal(crypto.createHash('sha256').update(Buffer.from(r.u.buffer)).digest('hex'),hashes[i],`${name} team ${i}`);
 }
});
