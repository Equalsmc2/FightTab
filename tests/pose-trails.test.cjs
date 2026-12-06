const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/render.js');require('../docs/js/supernatural.js');
const R=FT.Renderer.prototype;
// A tiny canvas double records bitmap copies, tint operations and drawing state.
function canvas(){const cv={width:3,height:2,pixels:[]};const c={globalAlpha:1,globalCompositeOperation:'source-over',setTransform(){},clearRect(){cv.pixels=[];},drawImage(src){cv.pixels=src.pixels.slice();},fillRect(){throw Error('ordinary trails must not tint the saved pose');}};cv.getContext=()=>c;return cv;}
for(const char of ['canary','janny','dummy'])test(`${char}: speed trail keeps original pixels, position and facing after source reuse`,()=>{
 const prior=global.document;global.document={createElement:()=>canvas()};
 try{
 const r=Object.create(R);r.settings={intense:true};r.anims=new Map();
 const f={id:1,char,face:-1,room:0,x:400,y:80,vx:-56,vy:0,state:'airdash',woodFlow:char==='dummy'?30:0};
 const a={};r.anims.set(f.id,a);const src=canvas();src.pixels=['uniform','hair','leg','arm'];
 const spr={cv:src,x:475,y:-10,w:150,h:100,face:-1};r.speedEcho(f,a,{sprite:spr},1/60);
 assert.equal(a.echoes.length,1);const snap=a.echoes[0];assert.notEqual(snap.cv,src);assert.deepEqual(snap.cv.pixels,src.pixels);
 src.pixels=['new pose'];f.x=340;f.face=1;assert.deepEqual(snap.cv.pixels,['uniform','hair','leg','arm']);
 assert.equal(snap.face,-1);assert.equal(snap.x,475);assert.equal(snap.y,-10);assert.deepEqual(snap.root,[400,80]);
 const calls=[];const ctx={save(){},restore(){},translate(...v){calls.push(['translate',...v])},scale(...v){calls.push(['scale',...v])},drawImage(...v){calls.push(['draw',...v]);}};
 a.echoClock=snap.born+2;r.drawSpeedEchoes(ctx,[f],()=>true,{x:0,w:960});assert.deepEqual(calls[0],['translate',475,0]);assert.deepEqual(calls[1],['scale',-1,1]);assert.equal(calls[2][1],snap.cv);assert.equal(ctx.imageSmoothingEnabled,false);const alpha=ctx.globalAlpha;
 a.echoClock=snap.born+5;r.drawSpeedEchoes(ctx,[f],()=>true,{x:0,w:960});assert(ctx.globalAlpha<alpha);assert.deepEqual(snap.cv.pixels,['uniform','hair','leg','arm']);
 }finally{global.document=prior;}
});
