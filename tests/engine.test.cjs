const {test}=require("node:test");
const assert=require("node:assert/strict");
require("../docs/js/rules.js");
const {B,R,create,step,bot,activeBox,forfeit}=require("../docs/js/engine.js");
function match(slots=[0,1]){const s=create(slots);s.phase="play";s.countdown=0;return s;}
function frames(s,n,inputs=[]){for(let i=0;i<n;i++)step(s,inputs);}
function at(p,x,y,surface=0){Object.assign(p,{x,y,surface,vx:0,vy:0,inv:0});return p;}
test("two, three, four and sparse seat numbers have independent stocks",()=>{
  for(const ids of [[0,1],[0,2,3],[0,1,2,3],[1,3]]){
    const s=create(ids);assert.deepEqual(s.players.map(p=>p.slot),ids);assert.ok(s.players.every(p=>p.stocks===3));}
  for(const bad of [[0],[0,1,2,3,4],[0,0],[0,4]])assert.throws(()=>create(bad));
});
test("ground jump, variable height, double jump limit and landing refresh",()=>{
  const high=match(),tap=match();
  frames(high,16,[B.JUMP]);step(tap,[B.JUMP]);frames(tap,15);assert.ok(high.players[0].y<tap.players[0].y-10);
  const p=high.players[0];step(high);step(high,[B.JUMP]);assert.equal(p.jumps,0);const vy=p.vy;step(high);step(high,[B.JUMP]);assert.ok(p.vy>vy);
  frames(high,150);assert.ok(p.surface>=0);assert.equal(p.jumps,1);
});
test("floating platforms permit drop-through, solid deck catches the fighter",()=>{
  const s=match(),p=at(s.players[0],194,196,1);step(s,[B.DOWN|B.JUMP]);assert.equal(p.surface,-1);
  frames(s,90);assert.equal(p.surface,0);assert.equal(p.y,252);
  step(s,[B.DOWN|B.JUMP]);assert.ok(p.y<252);
});
test("fast fall, directional air dodge, and one rising recovery per landing",()=>{
  const s=match(),p=at(s.players[0],75,193,-1);p.vy=1;
  step(s,[B.DOWN]);assert.equal(p.fastFall,true);step(s,[B.RIGHT|B.DODGE]);assert.ok(p.inv>0);assert.equal(p.airDodge,true);
  frames(s,13);at(p,91,248,-1);step(s,[B.UP|B.SPECIAL]);frames(s,3,[B.UP]);assert.equal(p.attack,"rise");assert.ok(p.vy< -7);assert.equal(p.riseUsed,true);
  p.attack="";step(s);step(s,[B.UP|B.SPECIAL]);assert.notEqual(p.attack,"rise");
  at(p,140,250,-1);p.vy=3;step(s);assert.equal(p.riseUsed,false);assert.equal(p.surface,0);
  step(s);assert.equal(p.attack,"rise");
});
test("light startup, active box, one hit per target and capped dodge invulnerability",()=>{
  const s=match([0,1,2,3]);s.players.forEach((p,i)=>at(p,i?307+i:300,252));step(s,[B.LIGHT]);
  assert.equal(activeBox(s.players[0]),null);step(s);assert.equal(s.players[1].percent,0);step(s);
  for(const p of s.players.slice(1))assert.equal(p.percent,5);frames(s,12);
  for(const p of s.players.slice(1))assert.equal(p.percent,5);
  const d=match();at(d.players[0],300,252);at(d.players[1],316,252);step(d,[B.LIGHT,B.DODGE]);frames(d,5);assert.equal(d.players[1].percent,0);
});
test("percent raises knockback and simultaneous hits trade",()=>{
  function fire(initial){const s=match(),[a,b]=s.players;at(a,300,252);at(b,316,252);b.percent=initial;
    step(s,[B.HEAVY]);frames(s,R.moves.smash.startup-1);return b.vx;}
  assert.ok(fire(100)>fire(0)*2);
  const s=match();at(s.players[0],300,252);at(s.players[1],316,252);step(s,[B.LIGHT,B.LIGHT]);frames(s,2);
  assert.deepEqual(s.players.map(p=>p.percent),[5,5]);
});
test("input edges between simulation ticks and landing jump buffer survive",()=>{
  const s=match();step(s,[],[B.LIGHT]);assert.equal(s.players[0].attack,"jab");
  const p=at(s.players[1],405,250,-1);p.jumps=0;p.coyote=0;p.vy=3;step(s,[0,B.JUMP]);assert.equal(p.surface,0);
  step(s);assert.ok(p.vy<0);assert.equal(p.surface,-1);
});
test("direction selects up, sweep, spike and recovery",()=>{
  for(const [input,air,expect] of [[B.UP|B.LIGHT,false,"upLight"],[B.DOWN|B.HEAVY,false,"sweep"],[B.DOWN|B.HEAVY,true,"spike"],[B.UP|B.SPECIAL,true,"rise"]]){
    const s=match();if(air)at(s.players[0],60,120,-1);step(s,[input]);assert.equal(s.players[0].attack,expect);}
});
test("each blast boundary costs one stock; respawn resets damage and protects the fighter",()=>{
  for(const [x,y] of [[-90,100],[706,100],[80,-100],[80,400]]){
    const s=match(),p=at(s.players[0],x,y,-1);p.percent=95;step(s);assert.equal(p.stocks,2);frames(s,54);assert.equal(p.stocks,2);
    step(s);assert.equal(p.percent,0);assert.equal(p.inv,96);assert.equal(p.stocks,2);}
});
test("winner, a three-way timeout tie, simultaneous final KO and forfeits",()=>{
  const s=match([0,1,2,3]);s.time=1;s.players[3].stocks=2;step(s);assert.equal(s.overtime,true);
  assert.deepEqual(s.players.map(p=>p.stocks),[1,1,1,0]);assert.equal(s.players[1].percent,150);
  const d=match();d.players.forEach(p=>{p.stocks=1;p.y=410;});step(d);assert.equal(d.overtime,true);assert.equal(d.phase,"ready");
  const k=match();k.players[1].stocks=1;k.players[1].x=900;step(k);assert.equal(k.winner,0);
  const f=match([0,1,2,3]);[1,3,0].forEach(i=>forfeit(f,i));assert.equal(f.winner,2);assert.equal(f.phase,"done");
});
test("fixed-step replay is deterministic and four CPUs complete a stock match",()=>{
  const s=match([0,1,2,3]),b=structuredClone(s);let hits=false,ko=false;
  for(let t=0;t<60000&&s.phase!=="done";t++){
    const inputs=s.players.map(p=>bot(s,p.slot));step(s,inputs);step(b,inputs);
    hits||=s.events.some(e=>e.kind==="hit");ko||=s.events.some(e=>e.kind==="ko");
  }
  assert.deepEqual(s,b);assert.ok(hits&&ko);assert.equal(s.phase,"done");assert.ok(s.winner>=0);
});

test("coalesced press and release preserve sweep, recovery, and drop-through directions",()=>{
  const s=match();step(s,[0],[B.DOWN|B.HEAVY]);assert.equal(s.players[0].attack,"sweep");
  const air=match();at(air.players[0],86,240,-1);step(air,[0],[B.UP|B.SPECIAL]);assert.equal(air.players[0].attack,"rise");
  const semisolid=match();at(semisolid.players[1],410,196,2);step(semisolid,[0,0],[0,B.DOWN|B.JUMP]);assert.equal(semisolid.players[1].ignoredPlatform,2);
});
