const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/render.js');require('../docs/js/supernatural.js');
const P=FT.ProjectionFX,R=FT.Renderer.prototype,cap=P.sprintLimit();
const fighter=(vx,vy=0)=>({id:1,char:'dummy',x:500,y:0,h:72,room:0,vx,vy,face:Math.sign(vx)||1,state:'stand',banner:-1});
const view={x:0,y:-540,w:960,h:540};
test('normal movement, both sprint directions and unpowered falls do not generate speed optics',()=>{
 for(const f of [fighter(0),fighter(6),fighter(cap),fighter(-cap),{...fighter(6,17),state:'air'}, {...fighter(11),state:'airdash'}]){
  assert.equal(P.overdriveLevel(P.visualSpeed(f),8,24),0);
  assert.equal(FT.Supernatural.collect({fighters:[f],stops:[]},view,0,new Map(),[],{},0),null);
 }
 assert.equal(P.overdriveLevel(cap,8,24),0);assert(P.overdriveLevel(cap+1,8,24)>0);assert.equal(P.overdriveLevel(56,8,24),1);
});
test('braking to sprint clears lingering optical grade, pressure wobble and afterimages; full speed remains active',()=>{
 const r=Object.create(R);Object.assign(r,{vw:960,vh:540,cam:{x:0,y:0,room:0,init:false,shake:0},settings:{shake:1,intense:true},anims:new Map()});
 const w={opt:{track:true}},f=fighter(56);for(let i=0;i<120;i++)r.updateCamera(w,f,1/60);
 assert(r.cam.projection>.95);assert(r.cam.spectral>.95);assert(r.cam.fracture>.95);
 f.vx=cap;r.updateCamera(w,f,1/60);for(const key of ['projection','spectral','fracture','bowFrame','sx','sy'])assert.ok(r.cam[key]===0,key);
 const a={echoes:[{cv:{}}],echoPool:[]};r.anims.set(f.id,a);r.drawSpeedEchoes(null,[f],()=>true,view);r.speedEcho(f,a,null,1/60);assert.equal(a.echoes.length,0);assert.equal(a.echoPool.length,1);
});
test('low-speed beat pressure suppressed without changing unrelated supernatural exchange effects',()=>{
 const f=fighter(cap),w={fighters:[f],stops:[]},e=FT.Supernatural.event({t:'woodbeat',id:f.id,room:0,x:500,y:-36,tx:500,ty:-36,before:[6,0],after:[cap,0]});
 assert.equal(FT.Supernatural.collect(w,view,0,new Map(),[e],{},0),null);
 const exchange={...e,t:'woodexchange'};assert.equal(FT.Supernatural.collect(w,view,0,new Map(),[exchange],{},0).effects.length,1);
});
