const test=require('node:test'), assert=require('node:assert/strict'),FT=require('./load.cjs');
const B=FT.util.B,P=FT.fighters.dummy;
function scene(){const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0,char:'dummy'}),p=w.addProp('chair',5100,0,{grounded:true});Object.assign(f,{x:5055,y:0,room:p.room,grounded:true,state:'stand',face:1,vx:0,vy:0,spawnInv:0});return {w,f,p};}
const act=(w,f,bits)=>FT.Woodrow.exchange(w,f,P,B.ability|bits);
const tap=(w,key,dir=0)=>{w.step({0:key|dir});w.step({0:dir});};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`);
test('bank own motion with no target and cannot absorb the same impulse twice',()=>{const {w,f}=scene();w.props=[];f.vx=12;f.vy=-5;assert.ok(act(w,f,0));near(f.woodBank,f.mass*13);near(f.vx,0);near(f.vy,0);assert.equal(act(w,f,B.down),false);near(f.woodBank,f.mass*13);});
test('bank multiple objects and launch a stationary target in chosen direction',()=>{const {w,f,p}=scene();p.vx=-8;p.vy=6;p.grounded=false;assert.ok(act(w,f,B.up));near(f.woodBank,p.mass*10);near(p.vx,0);near(p.vy,0);f.vx=4;assert.ok(act(w,f,B.down));near(f.woodBank,p.mass*10+f.mass*4);const stored=f.woodBank;assert.ok(act(w,f,B.grab|B.up));near(p.vy,-stored/p.mass);near(p.vx,0);near(f.woodBank,0);assert.ok(p.armed>0);});
test('mass-aware direct exchange swaps momentum, preserves vector sum',()=>{const {w,f,p}=scene();f.vx=7;f.vy=-2;p.vx=-3;p.vy=4;const a=[f.mass*f.vx,f.mass*f.vy],b=[p.mass*p.vx,p.mass*p.vy];assert.ok(act(w,f,B.interact));near(f.mass*f.vx,b[0]);near(f.mass*f.vy,b[1]);near(p.mass*p.vx,a[0]);near(p.mass*p.vy,a[1]);near(f.woodBank,0);});
test('large bank is not capped; release preserves unused momentum',()=>{const {w,f}=scene();f.woodBank=1e7;const bank=f.woodBank;assert.ok(act(w,f,B.guard|B.right|B.up));near(Math.hypot(f.vx,f.vy),P.wood.safeSpeed);near(f.woodBank,bank-f.mass*P.wood.safeSpeed);assert.ok(f.vx>0&&f.vy<0);assert.equal(act(w,f,B.guard|B.right|B.up),false);near(f.woodBank,bank-f.mass*P.wood.safeSpeed);});
test('frozen Woodrow and frozen targets cannot be manipulated',()=>{const {w,f,p}=scene();f.frozen=true;f.vx=10;assert.equal(act(w,f,B.down),false);near(f.vx,10);near(f.woodBank,0);f.frozen=false;p.frozen=true;p.vx=10;assert.equal(act(w,f,B.up),false);near(p.vx,10);near(f.woodBank,0);});
test('knockback can be banked without undoing damage, stun or combo',()=>{const {w,f}=scene();f.state='hit';f.hp=63;f.hs=20;f.combo.hits=2;f.vx=11;f.vy=-4;assert.ok(act(w,f,B.down));assert.equal(f.state,'hit');assert.equal(f.hp,63);assert.equal(f.hs,20);assert.equal(f.combo.hits,2);near(f.woodBank,f.mass*Math.hypot(11,4));});
test('real Q banks own motion and E instantly releases in the chosen direction',()=>{const {w,f}=scene();w.props=[];f.vx=10;tap(w,B.taunt,B.right);assert.ok(f.woodBank>=f.mass*9);tap(w,B.ability,B.up);assert.ok(f.vy<-8);assert.ok(f.woodBank<1e-5);assert.equal(f.state,'woodexchange');});
test('rider cannot repeatedly bank motion of the platform without taking the platform momentum',()=>{const {w,f,p}=scene();f.ground=p;f.grounded=true;f.vx=0;f.vy=0;p.vx=12;assert.equal(act(w,f,B.down),false);near(f.woodBank,0);near(p.vx,12);});
test('fixed-step large release remains finite through walls and floors',()=>{const {w,f,p}=scene();f.woodBank=1e9;tap(w,B.ability,B.right);for(let i=0;i<150;i++)w.step({0:0});for(const b of [f,p])assert.ok([b.x,b.y,b.vx,b.vy].every(Number.isFinite));assert.ok(f.woodBank>0);});
test('host snapshot carries exact bank value in slot 70 and guest applies it',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),src=fs.readFileSync(require('node:path').join(__dirname,'../docs/js/main.js'),'utf8');
 const start=src.indexOf('  const STATES ='),end=src.indexOf('  function hostBroadcast',start),applyStart=src.indexOf('  function applySnap('),applyEnd=src.indexOf('  // Developer network conditioner',applyStart);
 const {w,f}=scene();f.woodBank=12345.6789;
 const guest=new FT.World({mode:'practice',noProps:true});guest.addFighter({seat:0,team:0,char:'dummy'});
 const context={FT,C:FT.campus,Game:{local:()=>null},reconcile:()=>{},afterStep:()=>{}};
 vm.createContext(context);vm.runInContext(src.slice(start,end)+src.slice(applyStart,applyEnd)+'\nthis.snapshot=snapFor;this.apply=applySnap;',context);
 const snapshot=context.snapshot(w,f,[]);assert.equal(snapshot.f[0][70],f.woodBank);context.apply(guest,snapshot);assert.equal(guest.fighters[0].woodBank,f.woodBank);
});

test('Shift sprint + tap Q stores actual release speed, visibly stops and does not repeat',()=>{
 const {w,f}=scene();w.props=[];for(let i=0;i<30;i++)w.step({0:B.right|B.dash});assert.ok(f.vx>=9);
 const bank=f.mass*f.vx,x=f.x;w.step({0:B.right|B.dash|B.taunt});near(f.woodBank,bank);near(f.vx,0);near(f.x,x);near(f.woodBankAngle,0);assert.equal(f.state,'woodexchange');assert.ok(w.events.some(e=>e.mode==='absorbSelf'&&e.captured===bank));
 for(let i=0;i<5;i++){w.step({0:B.right|B.dash});near(f.vx,0);near(f.x,x);}
 for(let i=0;i<20;i++)w.step({0:B.right|B.dash});near(f.woodBank,bank);assert.ok(f.vx>0);
});
test('tap Q banks self rather than silently exchanging with a nearby chair',()=>{
 const {w,f,p}=scene();f.vx=8;p.vx=0;const bank=f.mass*f.vx;w.step({0:B.right|B.taunt});near(f.woodBank,bank);near(f.vx,0);near(p.vx,0);assert.ok(w.events.some(e=>e.mode==='absorbSelf'));
});
test('Q adds only captured motion to existing bank and E spends it once without re-banking live motion',()=>{const {w,f}=scene();w.props=[];f.woodBank=100;f.vx=10;const captured=f.mass*f.vx;w.step({0:B.right|B.taunt});near(f.woodBank,100+captured);near(f.vx,0);w.step({0:B.up|B.ability});near(f.woodBank,0);near(f.vy,-(100+captured)/f.mass);assert.equal(FT.Woodrow.readout(f).aim,true);});
test('empty Q and E are harmless and cannot create momentum',()=>{const {w,f}=scene();w.props=[];w.step({0:B.ability});w.step({0:B.taunt});near(f.woodBank,0);near(f.vx,0);assert.ok(!w.events.some(e=>e.t==='woodexchange'||e.t==='woodbeat'));});
test('bank tab hidden when idle and empty; nonempty badge draws numeric label and direction',()=>{
 require('../docs/js/render.js');const {f}=scene();const calls=[];const ctx=new Proxy({}, {get:(o,k)=>k==='measureText'?s=>({width:s.length*8}):typeof o[k]!=='undefined'?o[k]:(...args)=>calls.push([k,...args]),set:(o,k,v)=>(o[k]=v,true)});const R=FT.Renderer.prototype,opt={localIds:[f.id]};
 R.woodIndicator(ctx,f,opt);assert.equal(calls.length,0);f.woodBank=150;f.woodBankAngle=Math.PI;R.woodIndicator(ctx,f,opt);assert.ok(calls.some(c=>c[0]==='rotate'&&c[1]===Math.PI));assert.ok(calls.some(c=>c[0]==='fillText'&&c[1]==='150'));
 calls.length=0;f.woodPreview={x:f.x,y:f.y-36,w:f.w,h:f.h,angle:-Math.PI/2,release:true,delta:10};f.woodPreviewT=8;R.woodIndicator(ctx,f,opt);assert.ok(calls.some(c=>c[0]==='rotate'&&c[1]===-Math.PI/2));assert.ok(!calls.some(c=>c[0]==='fillText'&&String(c[1]).includes('speed')));assert.ok(!calls.some(c=>c[0]==='strokeText')); 
});
test('tap Q at rest ignores nearby moving props',()=>{const {w,f,p}=scene();p.vx=7;f.vx=0;w.step({0:B.taunt});assert.equal(f.woodBank,0);assert.ok(p.vx>0);assert.ok(!w.events.some(e=>e.t==='woodexchange'));});
test('Q captures self without a target',()=>{const {w,f}=scene();w.props=[];f.vx=10;w.step({0:B.taunt|B.right});near(f.woodBank,10*f.mass);near(f.vx,0);});

test('60 rapid E presses never duplicate motion or award cadence',()=>{
 const {w,f}=scene();w.props=[];f.vx=10;let steps=0,peak=0;for(let i=0;i<120;i++){w.step({0:B.right|(i%2===0?B.ability:0)});steps+=w.events.filter(e=>e.t==='woodbeat').length;peak=Math.max(peak,Math.hypot(f.vx,f.vy)+f.woodBank/f.mass);}assert.equal(steps,0);assert.ok(peak<=10+1e-5,`peak ${peak}`);
});
test('on-beat Q followed by E builds speed; held Q and held E never repeat',()=>{const {w,f}=scene();w.props=[];f.vx=10;w.step({0:B.right|B.taunt});w.step({0:B.right|B.ability});assert.equal(f.woodChain,1);const peaks=[];for(let i=0;i<4;i++){for(let j=0;j<17;j++)w.step({0:B.right});assert.equal(f.woodBeatAge,17);w.step({0:B.right|B.taunt});assert.ok(w.events.some(e=>e.t==='woodbeat'));near(f.vx,0);assert(f.woodStored);w.step({0:B.right|B.ability});peaks.push(f.vx);near(f.woodBank,0);}assert.ok(peaks[3]>peaks[0]+3);assert.equal(f.woodChain,5);for(let i=0;i<25;i++){w.step({0:B.right|B.ability});assert.ok(!w.events.some(e=>e.t==='woodbeat'));}assert.equal(f.woodChain,5);});
test('offbeat Q preserves earned chain and stores without gain',()=>{const {w,f}=scene();w.props=[];f.woodBank=150;w.step({0:B.right|B.ability});assert.equal(f.woodChain,1);w.step({0:B.right});const v=f.vx;w.step({0:B.right|B.taunt});assert.equal(f.woodChain,1);near(f.woodBank,v*f.mass);assert.ok(!w.events.some(e=>e.t==='woodbeat'));w.step({0:B.right|B.ability});near(f.vx,v);});

test('stored cadence survives a deliberate stop and ordinary movement; E releases the bank in reverse',()=>{const {w,f}=scene();w.props=[];Object.assign(f,{vx:43,woodChain:5,woodBeatAge:3,woodBeatRoom:f.room,woodPassage:true,woodFlow:28});w.step({0:B.taunt});near(f.vx,0);near(f.woodBank,43*f.mass);assert.equal(f.woodChain,5);assert(f.woodStored);assert.equal(FT.ProjectionFX.strideTarget(f),null);for(let i=0;i<24;i++)w.step({0:i<12?0:B.left});assert(f.woodStored);assert.equal(f.woodBeatAge,0);assert.equal(f.woodChain,5);assert(f.woodPassage);near(f.woodBank,43*f.mass);w.step({0:B.left|B.ability});near(f.vx,-43);near(f.woodBank,0);assert.equal(f.woodStored,false);assert.equal(f.woodChain,5);assert(f.woodPassage);assert.equal(f.woodBeatAge,0);});
test('holding Q during storage never repeats the capture or advances the timing clock',()=>{const {w,f}=scene();w.props=[];Object.assign(f,{vx:40,woodChain:3,woodBeatAge:17,woodBeatRoom:f.room,woodPassage:true,woodFlow:28});w.step({0:B.taunt});assert.ok(w.events.some(e=>e.t==='woodbeat'&&e.perfect));const bank=f.woodBank;for(let i=0;i<30;i++){w.step({0:B.taunt});assert(!w.events.some(e=>e.t==='woodbeat'));near(f.woodBank,bank);assert.equal(f.woodBeatAge,0);}w.step({0:B.ability});near(f.vx,bank/f.mass);near(f.woodBank,0);});
