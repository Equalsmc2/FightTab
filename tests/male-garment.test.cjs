const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path');
const FT=require('./load.cjs');for(const f of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim'])require('../docs/js/'+f+'.js');
const ref=require('./male-garment-baseline.json'),R=FT.CharReforged,def=FT.AnimCore.DEFS.canary,poses=def.poses,cycles=def.cycles;
const idle={...poses.ready,lean:0,na:[-12,12],fa:[12,12],nl:[6,-9],fl:[-6,-2]};
const cases=[{...idle,yaw:90},{...idle,yaw:45},{...idle,yaw:0},{...idle,yaw:-90},{...idle,yaw:-45},cycles.run[2],cycles.sprint[2],poses.crouch,poses.slip,poses.apex,poses.dash,poses.wallSlide,{...idle,yaw:68,limb3:{na:[75,50,105,65],fa:[10,-10,20,-10]}}];
const hash=u=>crypto.createHash('sha256').update(Buffer.from(u.buffer)).digest('hex');
function draw(p,team,char,extra={}){return R.celFor(p,FT.CanaryArt.UNIFORMS[team],{char,density:2,spatialCloth:char!=='dummy',spatialHair:false,volume:true,...extra});}
test('sewn male garments change actual rendered pixels without changing sockets, in both school palettes',()=>{
 for(let i=0;i<cases.length;i++)for(let t=0;t<2;t++){const c=draw(cases[i],t,'dummy'),r=ref[`${i}-${t}-dummy`];assert.notEqual(hash(c.u),r.hash);for(const k of Object.keys(r.sockets))assert.deepEqual(c.out[k],r.sockets[k]);assert(c.u.some(x=>x!==0));}
});
test('female uniforms remain pixel-identical in every benchmark pose and team',()=>{for(let i=0;i<cases.length;i++)for(let t=0;t<2;t++)for(const char of ['canary','newgirl'])assert.equal(hash(draw(cases[i],t,char).u),ref[`${i}-${t}-${char}`].hash);});
test('closed male garments remain bounded across rotating and bent poses',()=>{for(let i=0;i<72;i++){const p={...idle,yaw:i*5-180,lean:Math.sin(i*.3)*35,nl:[Math.sin(i*.2)*95,-Math.abs(Math.cos(i*.3))*120],fl:[Math.cos(i*.2)*95,-Math.abs(Math.sin(i*.3))*120],na:[Math.cos(i*.2)*95,Math.sin(i*.2)*130],fa:[Math.sin(i*.2)*95,Math.cos(i*.2)*130]};const c=draw(p,i%2,'dummy'),u=c.u,W=208,H=184;assert(u.some(Boolean));for(let x=0;x<W;x++){assert.equal(u[x],0);assert.equal(u[(H-1)*W+x],0);}for(let y=0;y<H;y++){assert.equal(u[y*W],0);assert.equal(u[y*W+W-1],0);}}});
test('split male render paths respect original hand sockets',()=>{for(const layer of ['front','back','all']){const c=draw(cases[12],0,'dummy',{layer,skipNearArm:true});if(layer==='front')assert(!c.u.some(Boolean));else assert(c.u.some(Boolean));assert.deepEqual(c.out.hands,ref['12-0-dummy'].sockets.hands);}});
