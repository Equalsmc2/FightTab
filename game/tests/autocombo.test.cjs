const test=require('node:test'), assert=require('node:assert/strict'), FT=require('./load.cjs'), {B,NO_AUTO}=FT.util;
const P=FT.fighters.canary;
function setup(air=false,dist=35,face=1){const w=new FT.World({seed:9,noProps:true,mode:'practice'}),a=w.addFighter({seat:0,team:0}),d=w.addFighter({seat:1,team:1}),x=FT.campus.rooms[1].x0+300,y=air?-220:0;for(const [f,dx,facing] of [[a,0,face],[d,dist*face,-face]])Object.assign(f,{x:x+dx,y,vx:0,vy:0,face:facing,grounded:!air,ground:null,state:air?'air':'stand',room:w.roomAt(x,y-30)});return {w,a,d};}
function play(r,face=1){const {w,a,d}=setup(r.startsWith('j'),35,face), route=P.autoRoutes[r],b=B[{L:'light',M:'medium',H:'heavy'}[r.slice(-1)]];let moves=[],hits=[],last='',next=false;for(let i=0;i<135;i++){w.step({0:i===0||next?b:0});next=false;if(a.move!==last&&a.state==='attack'){last=a.move;moves.push(last);}if(w.events.some(e=>e.t==='hit'&&e.by===a.id)){hits.push(a.move);if(moves.length<route.length)next=true;}}return {moves,hits,a,d};}
for(const [r,route] of Object.entries(P.autoRoutes))test(`${r}: deliberate repeat presses complete bounded chain on both facing sides`,()=>{for(const face of [-1,1]){const {moves,hits,d}=play(r,face);assert.deepEqual(moves,route);assert.deepEqual(hits,route);assert.ok(d.hp<100);}});
function run(w,n,b=0){for(let i=0;i<n;i++)w.step({0:b});}
function firstHit(w,a,d,b=B.light,extra=0){w.step({0:b|extra});for(let i=0;i<60;i++){w.step({0:extra});if(a.hitAny)return;}assert.fail('first hit missing');}
test('hold does not repeat and whiff cannot cancel into followup',()=>{let {w,a}=setup();run(w,55,B.light);assert.equal(a.atkSerial,1);({w,a}=setup(false,450));w.step({0:B.light});run(w,5);w.step({0:B.light});run(w,30);assert.equal(a.atkSerial,1);});
test('manual direction overrides chain; opt-out flag prevents repeat cancel',()=>{let {w,a,d}=setup();firstHit(w,a,d);w.step({0:B.light|B.right});run(w,9,B.right);assert.equal(a.move,'6L');({w,a,d}=setup());firstHit(w,a,d,B.light,NO_AUTO);w.step({0:B.light|NO_AUTO});run(w,10,NO_AUTO);assert.equal(a.move,'5L');assert.equal(a.atkSerial,1);});
test('manual medium branch remains available, no auto followup after branch',()=>{const {w,a,d}=setup();firstHit(w,a,d);w.step({0:B.medium});run(w,9);assert.equal(a.move,'5M');assert.deepEqual(a.chain,['5L','5M']);});
test('ability rev only starts on explicit E input during hit-confirm',()=>{const {w,a,d}=setup();firstHit(w,a,d);w.step({0:B.ability});run(w,145,B.ability);assert.equal(a.state,'stopwind');assert.ok(a.stopCharge>=120);assert.equal(w.stops.length,0);run(w,1);const n=a.stopCharge;w.step({0:B.ability});run(w,3);assert.equal(w.stops[0].max,n);assert.equal(a.stopCharge,0);});

test('early heavy re-press survives startup, but cannot create a repeat on whiff',()=>{
 const {w,a}=setup();w.step({0:B.heavy});w.step({0:0});w.step({0:B.heavy});run(w,25);assert.ok(a.chain.includes('acH2'));
 const miss=setup(false,450);miss.w.step({0:B.heavy});miss.w.step({0:0});miss.w.step({0:B.heavy});run(miss.w,65);assert.equal(miss.a.atkSerial,1);
});
test('prop and ally release poses do not generate phantom normal hitboxes',()=>{
 const {a}=setup();for(const tag of ['throwprop','throwally','throwbanner','throw']){Object.assign(a,{state:'attack',move:'5L',sf:P.moves['5L'].s,chain:[tag],hitstop:0,frozen:false});assert.equal(FT.Fighter.activeBoxes(a).length,0,tag);}
});
