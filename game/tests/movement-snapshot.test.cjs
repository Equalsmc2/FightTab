const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const FT=require('./load.cjs'),{B}=FT.util;
function protocol(){
 const F={...FT,Audio:{consume(){},sync(){},bump(){}}};
 const context={FT:F,performance,URLSearchParams,location:{search:''},addEventListener(){}};
 const shell=fs.readFileSync(path.join(__dirname,'../docs/js/main.js'),'utf8');
 vm.runInNewContext(shell.replace('  g.addEventListener("DOMContentLoaded", boot);','  g.fixture={snapFor,applySnap,acceptInput,remoteBits,startHostRound,hostMessage,guestMessage,freshEffects};'),context);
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

test('guest receives throw direction and mass, uniform, dodge direction, ledge and hit feedback',()=>{
 const {api,G}=protocol(),w=new FT.World({noProps:true}),guest=new FT.World({noProps:true});
 const a=w.addFighter({seat:0,team:0});guest.addFighter({seat:0,team:0});G.world=guest;G.net={room:{local:0}};G.locals=[];G.renderers=[];
 Object.assign(a,{state:'attack',move:'5L',chain:['throwprop'],throwDir:'up',throwMass:12,roll:-1,uniform:1,counterHit:true,hitLow:true,lastHitY:33,ledge:{edge:100,top:-20,side:1,prop:0}});a.combo.dmg=24;
 api.applySnap(guest,JSON.parse(JSON.stringify(api.snapFor(w,null,[]))));const f=guest.fighters[0];
 for(const key of ['throwDir','throwMass','roll','uniform','counterHit','hitLow','lastHitY'])assert.equal(f[key],a[key],key);assert.equal(f.combo.dmg,24);assert.equal(f.ledge.edge,100);
});

test('rematch resets input and effect buffers; late previous-round state/input/end cannot enter new round',()=>{
 const {api,G}=protocol(); G.net={host:true,round:1,inputs:{1:{seq:900,held:B.light}},eventHistory:[{t:'hit'}],eventSerial:33,sentEnd:true,room:{peers:new Map()}};
 assert.equal(api.startHostRound(G.net),2);assert.equal(Object.keys(G.net.inputs).length,0);assert.equal(G.net.eventHistory.length,0);assert.equal(G.net.eventSerial,0);assert.equal(G.net.sentEnd,false);
 G.world=new FT.World({round:2});api.hostMessage(1,{t:'i',round:1,s:900,h:[B.light]},{});assert.equal(Object.keys(G.net.inputs).length,0);
 api.hostMessage(1,{t:'i',round:2,s:1,h:[B.right]},{});assert.equal(api.remoteBits(1),B.right);
 G.net={host:false,round:2,snaps:[]};api.guestMessage({t:'state',round:1,k:9999},{});api.guestMessage({t:'end',round:1,r:{winner:1}},{});api.guestMessage({t:'start',round:1},{});assert.equal(G.net.snaps.length,0);assert.equal(G.results,null);
 api.guestMessage({t:'state',round:2,k:3},{});assert.equal(G.net.snaps.length,1);
});

test('recent effect history recovers a missed frame but plays each effect exactly once',()=>{
 const {api,G}=protocol(),w=new FT.World({noProps:true});const me=w.addFighter({seat:0,team:0});G.world=w;G.locals=[{seat:0}];
 const e1={t:'hit',tick:3,_eid:1},e2={t:'jump',tick:6,_eid:2},other={t:'ping',team:1,tick:6,_eid:3},own={t:'ping',team:0,tick:6,_eid:4};
 const net={snaps:[{k:6,e:[e1,e2,other,own]}]};assert.deepEqual(Array.from(api.freshEffects(net,net.snaps[0]),e=>e._eid),[1,2,4]);
 net.applied=net.snaps[0];net.snaps.push({k:9,e:[e1,e2,own,{t:'hit',tick:8,_eid:5}]});assert.deepEqual(Array.from(api.freshEffects(net,net.snaps[1]),e=>e._eid),[5]);
});

test('shared relay pings reach their own team, direct snapshots keep opponent pings private',()=>{
 const {api,G}=protocol(),w=new FT.World({noProps:true}),guest=new FT.World({noProps:true});const a=w.addFighter({seat:0,team:0}),b=w.addFighter({seat:1,team:1});guest.addFighter({seat:0,team:0});guest.addFighter({seat:1,team:1});G.world=guest;G.locals=[{seat:0}];G.net={room:{local:1}};G.renderers=[];
 w.pings=[{id:a.id,team:0,room:1,x:1700,y:0,at:1,until:400},{id:b.id,team:1,room:4,x:3700,y:0,at:1,until:400}];
 assert.equal(api.snapFor(w,a,[]).pg.length,1);assert.equal(api.snapFor(w,null,[]).pg.length,2);api.applySnap(guest,api.snapFor(w,null,[]));assert.equal(guest.pings.length,1);assert.equal(guest.pings[0].team,0);
});

test('guest drops unseen stale props and snaps room transitions to the real host position',()=>{
 const {api,G}=protocol(),w=new FT.World({noProps:true}),guest=new FT.World({noProps:true});const a=w.addFighter({seat:0,team:0});const f=guest.addFighter({seat:0,team:0});G.world=guest;G.locals=[{seat:0}];G.net={room:{local:1}};G.renderers=[];
 Object.assign(a,{room:1,x:1700,y:0});const p=w.addProp('ball',1700,-50,{room:1});api.applySnap(guest,api.snapFor(w,a,[]));assert.ok(guest.prop(p.id));
 Object.assign(a,{room:4,x:3700,y:-100});w.props=[];api.applySnap(guest,api.snapFor(w,a,[]));assert.equal(f.x,a.x);assert.equal(f.y,a.y);assert.equal(guest.props.length,0);
});

test('rotating prop snapshots reconstruct matching continuous collision envelopes, carried props keep grip dimensions',()=>{
 const {api,G}=protocol(),w=new FT.World({noProps:true}),guest=new FT.World({noProps:true});const a=w.addFighter({seat:0,team:0});guest.addFighter({seat:0,team:0});G.world=guest;G.locals=[];G.net={room:{local:0}};G.renderers=[];
 const p=w.addProp('locker',1900,-60,{ang:.64321,room:1});const held=w.addProp('chair',1900,-40,{ang:.3,room:1,carrier:a.id});
 api.applySnap(guest,JSON.parse(JSON.stringify(api.snapFor(w,null,[]))));
 for(const src of [p,held]){const dst=guest.prop(src.id);assert.ok(Math.abs(src.w-dst.w)<.02);assert.ok(Math.abs(src.h-dst.h)<.02);}
});

test('guest receives actual downhill support grade for the same slide silhouette',()=>{
 const {api,G}=protocol(),w=new FT.World({noProps:true}),guest=new FT.World({noProps:true});const a=w.addFighter({seat:0,team:0});const f=guest.addFighter({seat:0,team:0});G.world=guest;G.locals=[];G.net={room:{local:0}};G.renderers=[];
 const p=w.staticPlats.find(p=>p.kind==='stairs');Object.assign(a,{state:'slide',grounded:true,ground:p,x:(p.x0+p.x1)/2,y:(p.y0+p.y1)/2,face:-1,vx:-12});api.applySnap(guest,api.snapFor(w,null,[]));assert.equal(f.slideSlope,(p.y1-p.y0)/(p.x1-p.x0));assert.equal(f.state,'slide');
});

test('LED trap fast-cast timing, armed fuse indicator and burst radius reach guest renderer',()=>{
 const {api,G}=protocol(),w=new FT.World({noProps:true}),guest=new FT.World({noProps:true});
 const a=w.addFighter({seat:0,team:0});guest.addFighter({seat:0,team:0});G.world=guest;G.locals=[];G.net={room:{local:0}};G.renderers=[];
 Object.assign(a,{room:1,x:1900,y:0,state:'led',ledFast:true,ledAir:true,sf:4});
 const p=w.addProp('led',1930,-50,{room:1,owner:a.id,armed:70,frozen:true,ledFuse:3,vx:2,vy:-4});
 const e={t:'ledburst',room:1,id:999,x:1900,y:-20,radius:42};
 const snap=JSON.parse(JSON.stringify(api.snapFor(w,null,[e])));api.applySnap(guest,snap);
 assert.equal(guest.fighters[0].ledFast,true);assert.equal(guest.fighters[0].ledAir,true);
 assert.deepEqual(FT.ledTiming(guest.fighters[0]),{s:5,r:10});assert.equal(guest.prop(p.id).ledFuse,3);assert.equal(guest.prop(p.id).frozen,true);assert.equal(snap.e[0].radius,42);
 a.state='stand';p.frozen=false;p.ledFuse=0;api.applySnap(guest,JSON.parse(JSON.stringify(api.snapFor(w,null,[]))));assert.equal(guest.fighters[0].ledFast,false);assert.equal(guest.prop(p.id).ledFuse,0);assert.equal(guest.prop(p.id).frozen,false);
});
