const {test}=require("node:test");
const assert=require("node:assert/strict");
require("../docs/js/rules.js");
const FT=require("../docs/js/engine.js"),{B,tempo:C}=FT;
const make=(roster=["lotte","ines"],training=false)=>{
  const s=FT.create(roster.map((_,i)=>i),training,roster);s.phase="play";return s;
};
function time(s,n,inputs=[]){for(let i=0;i<n;i++)FT.step(s,inputs);}
function tap(s,slot,mask){const taps=[];taps[slot]=mask;FT.step(s,[],taps);}
function stop(s,slot=0){tap(s,slot,B.ABILITY);time(s,C.wind);assert.equal(s.stop?.owner,slot);}
function place(p,x,y=252,surface=0){Object.assign(p,{x,y,surface,vx:0,vy:0});}
test("fighter choices support mirror picks, sparse seats, stock changes and sudden death",()=>{
  const s=FT.create([1,3],false,{1:"lotte",3:"lotte"});s.phase="play";
  assert.deepEqual(s.players.map(p=>p.fighter),["lotte","lotte"]);
  s.players[0].x=-90;time(s,56);assert.equal(s.players[0].fighter,"lotte");
  s.players[1].stocks=2;s.time=1;FT.step(s);assert.equal(s.overtime,true);
  assert.deepEqual(s.players.map(p=>p.fighter),["lotte","lotte"]);
});
test("time stop freezes actors, hitstun, respawns, stage and round clock for exactly one second",()=>{
  const s=make(["ines","lotte","ines","lotte"]),[a,owner,b,waiting]=s.players;
  place(a,140,190,-1);a.vx=1;a.vy=2;a.stun=26;a.charges=1;a.recharge=60;
  waiting.respawn=40;stop(s,1);const frozen=[a,b,waiting].map(p=>[p.x,p.y,p.vx,p.vy,p.anim,p.respawn,p.stun,p.recharge]);
  const clock=s.time,world=s.worldTick,origin=owner.x;
  time(s,C.stop-1,[B.LIGHT,B.LEFT,B.HEAVY,B.JUMP]);
  assert.equal(s.stop,null);assert.equal(s.time,clock);assert.equal(s.worldTick,world);assert.ok(owner.x<origin-25);
  assert.deepEqual([a,b,waiting].map(p=>[p.x,p.y,p.vx,p.vy,p.anim,p.respawn,p.stun,p.recharge]),frozen);
  FT.step(s,[B.LIGHT,0,B.HEAVY]);assert.equal(b.attack,"");assert.equal(s.time,clock-1);
});
test("Lotte can bank three delayed seals, with distinct arming beats and no hits during stopped time",()=>{
  const s=make(["lotte","ines","ines","ines"]),[a,...targets]=s.players;
  place(a,255);targets.forEach(p=>place(p,282));stop(s);assert.equal(s.marks.length,1);
  tap(s,0,B.LIGHT);time(s,14);tap(s,0,B.LIGHT);time(s,14);tap(s,0,B.LIGHT);time(s,14);
  assert.equal(s.marks.length,3);assert.ok(targets.every(p=>!p.percent));
  time(s,s.stop.left);assert.deepEqual(s.marks.map(m=>m.delay),[C.arm,C.arm+C.beat,C.arm+2*C.beat]);
  time(s,C.arm);assert.ok(targets.every(p=>!p.percent));FT.step(s);assert.ok(targets.every(p=>p.percent===8));
  assert.equal(s.marks.length,2);assert.equal(s.events.filter(e=>e.kind==="seal").length,1);
});
test("a seal is avoidable by dodging and expires if nobody enters it",()=>{
  const s=make(),[a,b]=s.players;place(a,210);place(b,238);stop(s);time(s,s.stop.left+C.arm);
  tap(s,1,B.DODGE);assert.equal(b.percent,0);assert.equal(s.marks.length,1);
  place(b,475);time(s,C.markLife+4);assert.equal(s.marks.length,0);assert.equal(b.percent,0);
});
test("the windup can be interrupted and a stopped-time swing cannot also land as an ordinary hit",()=>{
  let s=make(),[a,b]=s.players;place(a,300);place(b,318);
  FT.step(s,[B.ABILITY,B.LIGHT]);time(s,8);assert.equal(s.stop,null);assert.ok(a.percent>0);assert.ok(a.watch);
  s=make();[a,b]=s.players;place(a,300);place(b,318);stop(s);time(s,s.stop.left-3);tap(s,0,B.LIGHT);time(s,2);
  assert.equal(s.stop,null);FT.step(s);assert.equal(b.percent,0);
});
test("mirror casts choose one owner, enforce thaw protection and clean traps on KO or disconnect",()=>{
  const s=make(["lotte","lotte","ines"]);FT.step(s,[B.ABILITY,B.ABILITY]);time(s,C.wind);assert.ok(s.stop);
  const slot=s.stop.owner,other=slot===0?1:0;assert.equal(s.marks.length,1);
  FT.forfeit(s,slot);assert.equal(s.stop,null);assert.equal(s.marks.length,0);assert.equal(s.phase,"play");
  time(s,47);tap(s,other,B.ABILITY);time(s,8);assert.equal(s.stop,null);
  time(s,C.thawGuard);stop(s,other);s.players[other].x=740;FT.step(s);assert.equal(s.stop,null);assert.equal(s.marks.length,0);
});
test("the watch recharges in live time and a held ability button cannot recast",()=>{
  const s=make();FT.step(s,[B.ABILITY]);time(s,C.wind+C.stop+C.watchCharge+3,[B.ABILITY]);
  assert.equal(s.players[0].watch,0);assert.equal(s.events.filter(e=>e.kind==="stop").length,1);
  FT.step(s);stop(s);assert.ok(s.stop);
});
test("neutral blink crosses the nearest fighter, faces them and offers a two-frame jab",()=>{
  const s=make(["ines","lotte","ines"]),[a,b,c]=s.players;place(a,256);place(b,279);place(c,309);
  tap(s,0,B.ABILITY);assert.equal(a.x,b.x+C.crossGap);assert.equal(a.face,-1);assert.equal(a.charges,1);assert.equal(b.percent,0);
  tap(s,0,B.LIGHT);assert.equal(a.attack,"blinkJab");FT.step(s);assert.equal(b.percent,5);
});
test("directional blink handles quick taps, air recovery and solid deck collision",()=>{
  const s=make(["ines","lotte"]),[a]=s.players;place(a,270,210,-1);tap(s,0,B.ABILITY|B.UP);
  assert.ok(Math.abs(a.x-270)<.01 && a.y<155);assert.equal(a.charges,1);
  time(s,C.blinkLock);place(a,270,238,-1);tap(s,0,B.ABILITY|B.DOWN);assert.ok(a.y<=252.01);
  assert.equal(a.charges,0);
  const other=make(["ines","lotte"]);place(other.players[0],88,264,-1);tap(other,0,B.ABILITY|B.RIGHT);
  assert.ok(other.players[0].x<=FT.R.platforms[0].x-FT.R.physics.halfWidth+1);
});
test("only a confirmed normal can cancel into blink; both charges refill in sequence",()=>{
  const whiff=make(["ines","lotte"]),a=whiff.players[0];tap(whiff,0,B.LIGHT);tap(whiff,0,B.ABILITY);assert.equal(a.charges,2);assert.ok(a.attack);
  const s=make(["ines","lotte"]),[q,b]=s.players;place(q,258);place(b,273);tap(s,0,B.LIGHT);time(s,2);
  assert.ok(q.hits);tap(s,0,B.ABILITY);time(s,3);assert.equal(q.charges,1);assert.equal(q.attack,"");assert.ok(q.x>b.x);
  time(s,C.blinkLock);tap(s,0,B.ABILITY|B.UP);assert.equal(q.charges,0);
  const remaining=q.recharge;time(s,remaining-1);assert.equal(q.charges,0);FT.step(s);assert.equal(q.charges,1);
  time(s,C.blinkCharge);assert.equal(q.charges,2);assert.equal(q.recharge,0);
});
test("four-bot replays use both abilities and match an independent JSON snapshot",()=>{
  const s=make(["lotte","ines","ines","lotte"],true),seen=new Set();
  for(let t=0;t<1200;t++){
    const values=s.players.map(p=>FT.bot(s,p.slot));FT.step(s,values);s.events.forEach(e=>seen.add(e.kind));
  }
  assert.ok(seen.has("stop")&&seen.has("blink")&&seen.has("seal"));
  const clone=JSON.parse(JSON.stringify(s));
  for(let t=0;t<500;t++){const mask=s.players.map(p=>FT.bot(s,p.slot));FT.step(s,mask);FT.step(clone,mask);}
  assert.deepEqual(clone,s);assert.ok(JSON.stringify(s).length<16000);
});
