const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');require('../docs/js/render.js');
const C=FT.campus;
function target(room,x,vw){
 const r=Object.create(FT.Renderer.prototype);r.cam={room,init:false,shake:0};r.vw=vw;r.vh=540;
 r.updateCamera({fighter:()=>null},{room,x,y:0,vx:0,vy:0,face:0},1/60);return r.cam.x;
}
test('exterior camera frames each room separately and smoothly blends at both boundaries',()=>{
 for(const vw of [500,960,1400]){
  for(const id of [7,8,9]){
   const r=C.rooms[id];for(const x of [r.x0+260,r.x1-260]){
    const expected=r.x1-r.x0+80<=vw?(r.x0+r.x1-vw)/2:Math.max(r.x0-40,Math.min(r.x1+40-vw,x-vw/2));
    assert.ok(Math.abs(target(id,x,vw)-expected)<.001);
   }
  }
  for(const id of [7,8]){
   const edge=C.rooms[id].x1;
   assert.ok(Math.abs(target(id,edge,vw)-target(id+1,edge,vw))<.001);
   assert.ok(Math.abs(target(id,edge-.01,vw)-target(id+1,edge+.01,vw))<.2);
   let prev=target(id,edge-250,vw);
   for(let x=edge-249;x<=edge+250;x++){
    const v=target(x<edge?id:id+1,x,vw);assert.ok(v>=prev-.001 && v-prev<5,`${vw}/${id}/${x}: ${v-prev}`);prev=v;
   }
  }
 }
});
test('outdoor gameplay rooms and time stop domains remain distinct',()=>{
 const w=new FT.World({mode:'practice',noProps:true,seed:5});
 const fs=[7,8,9,7].map((id,i)=>{const r=C.rooms[id],x=(r.x0+r.x1)/2,f=w.addFighter({seat:i,team:i%2});Object.assign(f,{x,y:0,room:w.roomAt(x,-30)});assert.equal(f.room,id);return f;});
 w.beginStop(fs[0],'full',120);w.computeFrozen();assert.deepEqual(fs.map(f=>f.frozen),[false,false,false,true]);
});
