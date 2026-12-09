const test=require('node:test');
const assert=require('node:assert/strict');
globalThis.FT={};require('../docs/js/noncannon-projection.js');
const projection=FT.NonCannonProjection;

function fixture(){
  projection.set(null);
  const stats={uploads:0,deleted:0,unit:0};
  const gl={TEXTURE0:0,TEXTURE3:3,createTexture:()=>({}),bindTexture(){},texParameteri(){},
    getParameter:()=>1024,deleteTexture(){stats.deleted++;},activeTexture(n){stats.unit=n;},texImage2D(){stats.uploads++;}};
  return {gl,stats,canvas:{width:128,height:64}};
}
test('dormant panorama requests no uploads or provider frames',()=>{
  const {gl,stats}=fixture();assert.equal(projection.bind(gl,30),0);assert.equal(stats.uploads,0);
});
test('static panoramas cache while a generative surface uploads once per revision',()=>{
  const {gl,stats,canvas}=fixture();let revision=0;
  projection.set(()=>({source:canvas,revision,opacity:.4}));
  for(let i=0;i<6;i++)assert.equal(projection.bind(gl,i),.4);
  revision++;projection.bind(gl,7);assert.equal(stats.uploads,2);
  projection.set(null);assert.equal(stats.deleted,1);assert.equal(stats.unit,0);
});
test('shared clock reaches a video provider and repeated video timestamps reuse the texture',()=>{
  const {gl,stats}=fixture(),video={videoWidth:256,videoHeight:128,readyState:1,currentTime:4},times=[];
  projection.set(t=>{times.push(t);return {source:video};},()=>401);
  assert.equal(projection.bind(gl,9),0);video.readyState=3;
  projection.bind(gl,10);projection.bind(gl,11);video.currentTime=4.04;projection.bind(gl,12);
  assert.deepEqual(times,[401,401,401,401]);assert.equal(stats.uploads,2);
});
test('unavailable and refused frames leave the original sky usable',()=>{
  const {gl,stats,canvas}=fixture();let usable=true;
  projection.set(()=>usable?{source:canvas}:null);projection.bind(gl,0);usable=false;
  assert.equal(projection.bind(gl,1),0);assert.equal(projection.state.active,false);
  gl.texImage2D=()=>{throw Error('origin-clean source required');};
  projection.set(()=>({source:canvas}));assert.equal(projection.bind(gl,2),0);
  assert.match(projection.state.error,/origin-clean/);assert.equal(stats.unit,0);
  assert.equal(projection.bind(gl,3),0);
});
test('after a WebGL context reset the current media frame uploads again',()=>{
  const {gl,stats,canvas}=fixture();projection.set(()=>({source:canvas}));
  projection.bind(gl,0);projection.reset();projection.bind(gl,1);
  assert.equal(stats.uploads,2);projection.set(null);
});
