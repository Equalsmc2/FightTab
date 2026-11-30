const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const FT=require('./load.cjs'),{B}=FT.util;
function protocol(){
 const F={...FT,Audio:{consume(){},sync(){},bump(){}}};
 const context={FT:F,performance,URLSearchParams,location:{search:''},addEventListener(){}};
 const shell=fs.readFileSync(path.join(__dirname,'../docs/js/main.js'),'utf8');
 vm.runInNewContext(shell.replace('  g.addEventListener("DOMContentLoaded", boot);','  g.fixture={snapFor,applySnap,acceptInput,remoteBits};'),context);
 return {api:context.fixture,G:F.Game};
}
test('snapshot transmits new movement states and freezes authoritative positions during reveal',()=>{
 const {api,G}=protocol(),w=new FT.World({noProps:true}),guest=new FT.World({noProps:true});
 const a=w.addFighter({seat:0,team:0});guest.addFighter({seat:0,team:0});G.world=guest;G.net={room:{local:0}};G.locals=[];G.renderers=[];
 for(const state of ['slide','landroll','vault','wallslide','ledge','mantle','airdash','attack']){
 Object.assign(a,{state,sf:5,grounded:false,airDash:0,jumps:0,x:1700,y:-90,room:1,backDash:true,adx:-1,ady:0,wallLock:8,wallSpent:1,confirmId:11,jumpCut:true,coyote:0,hitstop:2});
 w.resumeRooms={1:16};a.frozen=true;api.applySnap(guest,JSON.parse(JSON.stringify(api.snapFor(w,a,[]))));const f=guest.fighters[0];
 assert.equal(f.state,state);assert.equal(f.airDash,0);assert.equal(f.jumps,0);assert.equal(f.frozen,true);assert.equal(f.wallLock,8);assert.equal(f.backDash,true);assert.equal(f.x,a.x);assert.equal(f.y,a.y);assert.equal(guest.resumeRooms[1],16);}
});
test('coalesced remote press/release/repress retains both presses and directions',()=>{
 const {api,G}=protocol();G.net={inputs:{},room:{peers:new Map()}};api.acceptInput(1,{s:3,h:[B.light,0,B.up|B.light]});api.acceptInput(1,{s:2,h:[0,B.light|B.up]});
 assert.equal(api.remoteBits(1),B.up|B.light);assert.equal(api.remoteBits(1),0);assert.equal(api.remoteBits(1),B.light);assert.equal(api.remoteBits(1),B.light);
});
test('two simultaneous pursuits retain independent hit targets and snapshots',()=>{
 const {api}=protocol(),w=new FT.World({noProps:true,mode:'practice'}),hits=new Map();
 for(let i=0;i<4;i++){const f=w.addFighter({seat:i,team:i%2});Object.assign(f,{x:(i<2?1700:3700)+38*(i%2),room:i<2?1:4,y:0,face:i%2?-1:1});}
 for(let i=0;i<120;i++){const b=i===0?B.up|B.light:i%12===0?B.light:0;w.step({0:b,2:b});for(const e of w.events)if(e.t==='hit'&&e.move==='flightMeteor')hits.set(e.by,e.id);assert.equal(api.snapFor(w,null,w.events).f.length,4);}
 assert.equal(hits.get(w.fighters[0].id),w.fighters[1].id);assert.equal(hits.get(w.fighters[2].id),w.fighters[3].id);
});
