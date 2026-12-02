const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/canary-anim.js');
const {B}=FT.util;
function setup(face=1,air=true,vy=-2){const w=new FT.World({seed:7,noProps:true,mode:'practice'}),f=w.addFighter({seat:0,team:0});const x=FT.campus.rooms[1].x0+300;Object.assign(f,{x,y:air?-100:0,room:1,grounded:!air,ground:null,vx:0,vy:air?vy:0,face,state:air?'air':'stand',sf:0,inv:0,spawnInv:0,jumps:0,airDash:0});return {w,f};}
function cast(w,f,face){w.step({0:(face===1?B.right:B.left)|B.special});for(let i=0;i<FT.fighters.canary.specials.led.s+2;i++){if(w.events.some(e=>e.t==='led'))return;w.step({});}assert.fail('no LED release');}
test('aerial LED fan mirrors, releases downward and preserves spent air resources',()=>{let first;for(const face of [1,-1]){const {w,f}=setup(face);cast(w,f,face);const p=w.props.filter(p=>p.kind==='led');assert.equal(p.length,6);assert.ok(p.every(p=>p.vx*face>0&&p.vy>0));assert.ok(Math.max(...p.map(p=>p.vy))-Math.min(...p.map(p=>p.vy))>3);assert.ok(f.vx*face<0&&f.vx*face>=-2.21);assert.ok(f.vy<0&&f.vy>=-2.41);assert.equal(f.jumps,0);assert.equal(f.airDash,0);assert.ok(w.events.some(e=>e.t==='led'&&e.air));const a=p.map(p=>[p.vx*face,p.vy]);if(first)assert.deepEqual(a,first);else first=a;}});
test('ground scatter retains upward fan and no recoil',()=>{const {w,f}=setup(1,false);cast(w,f,1);const p=w.props.filter(p=>p.kind==='led');assert.equal(p.length,6);assert.ok(p.every(p=>p.vy<0));assert.ok(f.grounded);assert.ok(f.vx>=0);assert.equal(w.events.find(e=>e.t==='led').air,undefined);});
test('landing during startup uses grounded throw',()=>{const {w,f}=setup(1,true,5);f.y=-8;cast(w,f,1);assert.ok(f.grounded);assert.ok(w.props.filter(p=>p.kind==='led').every(p=>p.vy<0));assert.equal(w.events.find(e=>e.t==='led').air,undefined);});
test('aerial throw has distinct authored windup smear contact and recoil poses',()=>{const {f}=setup();f.state='led';f.ledAir=true;const s=FT.fighters.canary.specials.led.s;const names=[0,s-3,s-1,s,s+4,s+12].map(sf=>{f.sf=sf;return FT.CanaryAnim.celFor(f,{}).name;});assert.equal(new Set(names).size,6);assert.ok(names.every(n=>n.startsWith('air LEDs')));f.ledAir=false;assert.ok(!FT.CanaryAnim.celFor(f,{}).name.startsWith('air LEDs'));});

test('six airborne bulbs occupy a wide angle fan rather than clustering, even with incoming momentum',()=>{
 for(const face of [-1,1])for(const speed of [-9,0,9])for(let seed=1;seed<=20;seed++){
  const {w,f}=setup(face);w.rng=(()=>{let v=seed>>>0;return ()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296;};})();f.vx=face*speed;cast(w,f,face);
  const a=w.props.filter(p=>p.kind==='led').map(p=>Math.atan2(p.vy,p.vx*face)*180/Math.PI).sort((a,b)=>a-b);
  assert.equal(a.length,6);assert.ok(a[5]-a[0]>=45,JSON.stringify(a));assert.ok(a[0]>0&&a[5]<90);assert.ok(a.every((v,i)=>!i||v>a[i-1]));
 }
});
