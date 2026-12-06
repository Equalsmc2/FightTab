const test=require("node:test"),assert=require("node:assert/strict"),FT=require("./load.cjs");
require("../docs/js/hub-world.js");
const F=FT.Fighter,B=FT.util.B;
function scene(run){
  FT.CampusSet.use("track");
  try {
    const w=new FT.World({mode:"practice",track:true,noProps:true,friendlyFire:false});
    const create=(seat,team,char,x,face)=>Object.assign(w.addFighter({seat,team,char}),{
      x,y:0,room:0,face,state:"stand",grounded:true,inv:0,spawnInv:0
    });
    run(w,create(0,0,"canary",999975,1),create(1,1,"dummy",1000000,-1),create(2,0,"canary",1000025,-1));
  } finally {FT.CampusSet.use("match");}
}
function ready(w,a,id="2H"){
  F.startAttack(w,a,id);
  a.chain=[id];a.sf=FT.fighters.canary.moves[id].s;a.hitstop=0;
}
function down(d){Object.assign(d,{state:"down",sf:11,inv:988,otgSpent:false});}
test("Stay Down uses the real down-heavy input and starts at tick zero",()=>scene((w,a,d)=>{
  d.x+=200;
  w.step({0:B.down|B.heavy});
  assert.equal(a.move,"2H");
  assert.ok(a.sf<2);
  assert.equal(F.activeBoxes(a).length,0);
}));
test("both facings hit a standing target in front once",()=>scene((w,a,d,b)=>{
  for (const attacker of [a,b]){
    d.hp=100;Object.assign(d,{y:0,vy:0,state:"stand",grounded:true,hitstop:0});
    ready(w,attacker);F.resolveHits(w);assert.equal(d.hp,91);
    attacker.hitstop=0;F.resolveHits(w);assert.equal(d.hp,91);F.stand(attacker);
  }
}));
test("two same-team Canaries consume one victim-wide opportunity without pausing or refreshing prone state",()=>scene((w,a,d,b)=>{
  down(d);
  ready(w,a);ready(w,b);F.resolveHits(w);
  assert.equal(d.hp,95);
  assert.equal(d.sf,11);assert.equal(d.state,"down");assert.equal(d.inv,988);assert.equal(d.hitstop,0);
  assert.equal(d.otgSpent,true);
  ready(w,b);F.resolveHits(w);assert.equal(d.hp,95);
}));
test("out of range, wake-up, team, different floor, and KO are ineligible",()=>scene((w,a,d)=>{
  down(d);
  for (const fields of [{x:d.x+60},{state:"getup",inv:16},{team:a.team},{y:-32},{hp:0,state:"ko"}]){
    const old={...d};Object.assign(d,fields);const hp=d.hp;
    ready(w,a);F.resolveHits(w);assert.equal(d.hp,hp);assert.equal(d.otgSpent,false);
    Object.assign(d,old);
  }
}));
test("prone hit uses time-stop contact and preserves the knocked-down timer",()=>scene((w,a,d)=>{
  down(d);
  w.beginStop(a,"full",100,true);w.tick=w.stops[0].entryUntil+1;w.computeFrozen();
  assert.equal(d.frozen,true);
  ready(w,a);F.resolveHits(w);
  assert.equal(d.hp,95);assert.equal(d.state,"down");assert.equal(d.sf,11);
  assert.equal(w.stops.some(s=>s.owner===a.id),false);
}));
test("shared roster retains original slide and baked data",()=>{
  for (const id of ["janny"]){
    const m=FT.fighters[id].moves["2H"];
    assert.equal(m.name,"Floor Slide");assert.deepEqual(m.motion,[[8,20,8.5]]);
  }
});
test("real neutral heavy presses connect the trip and land one prone stomp in both directions",()=>scene((w,a,d,b)=>{
  b.x=1000500;
  for(const face of [1,-1]){
    Object.assign(a,{face,x:1000000,y:0,vx:0,vy:0,grounded:true,state:"stand",held:0,buf:{},hitstop:0,spawnInv:0,inv:0});
    Object.assign(d,{face:-face,x:1000000+face*34,y:0,vx:0,vy:0,grounded:true,state:"stand",held:0,buf:{},hitstop:0,spawnInv:0,inv:0,hp:100});
    const hits=[];
    for(let i=0;i<90;i++){
      w.step({0:i%4===0&&i<60?B.heavy:0});
      hits.push(...w.events.filter(e=>e.t==="hit"&&e.by===a.id).map(e=>[e.move,d.state]));
    }
    assert.deepEqual(hits,[["5H","hit"],["acH2","hit"],["acH3","down"]]);
    assert.equal(d.otgSpent,true);
  }
}));
test("forward air normals use authored slots while back, neutral, and other fighters retain their inputs",()=>scene((w,a,d,b)=>{
  const buttons={L:B.light,M:B.medium,H:B.heavy};
  for(const [f,face,dir,prefix] of [[a,1,B.right,"j6"],[b,-1,B.left,"j6"],[a,1,B.left,"j"],[d,1,B.right,"j6"]]){
    for(const [key,button] of Object.entries(buttons)){
      Object.assign(f,{y:-160,face,grounded:false,state:"air",held:0,buf:{},hitstop:0});
      F.input(w,f,dir|button);
      F.update(w,f);
      assert.equal(f.move,prefix+key);
    }
  }
}));
test("Canary has playable editable rig poses for every attack ID in both facings",()=>scene((w,a)=>{
  for(const n of ["canary-art","canary-spatial-art","hair-physics","new-girl-art","char-reforged","canary-anim"])require("../docs/js/"+n);
  for(const [id,m] of Object.entries(FT.fighters.canary.moves)){
    for(const face of [1,-1]){
      const f={...a,face,state:"attack",move:id,sf:m.s,grounded:!m.air,chain:[id]};
      const pose=FT.CanaryAnim.pose(f,{world:w});
      const authored=FT.CanaryAnim.celFor(f,{world:w});
      assert.equal(authored.name,m.name,id);
      const cell=FT.CharReforged.celFor(pose,FT.CanaryArt.UNIFORMS[0],{char:"canary",density:2,volume:true});
      assert.ok(cell.u.some(Boolean),id);
      assert.ok(cell.out.hands.near.every(Number.isFinite),id);
    }
  }
}));
for(const [label,button,air,expected] of [
  ["Petty Bully",B.light,false,["5L","acL2","acL3","acL4"]],
  ["Hallway Incident",B.medium,false,["5M","acM2","acM3","acM4"]],
  ["Airborne Nuisance light",B.light,true,["jL","ajL2","ajL3","ajL4"]],
  ["Airborne Nuisance medium",B.medium,true,["jM","ajM2","ajM3","ajM4"]]
]){
  test(label+" advances by real neutral input, once per stage",()=>scene((w,a,d,b)=>{
    b.x+=600;
    for(const [f,x] of [[a,1000000],[d,1000034]])Object.assign(f,{x,y:air?-300:0,grounded:!air,state:air?"air":"stand"});
    const hits=[];
    for(let i=0;i<65;i++){
      w.step({0:i%2===0?button:0});
      hits.push(...w.events.filter(e=>e.t==="hit"&&e.by===a.id).map(e=>e.move));
    }
    assert.deepEqual(hits,expected);
  }));
}
test("a running forward press preserves the 6L slot and a running 6M selects the shoulder check",()=>scene((w,a,d,b)=>{
  d.x+=600;b.x-=600;
  F.input(w,a,B.right|B.dash|B.light);
  F.update(w,a);a.sf=3;F.update(w,a);
  assert.equal(a.move,"6L");
  Object.assign(a,{state:"dash",sf:4,held:0,buf:{},face:1});
  F.input(w,a,B.right|B.dash|B.medium);
  F.update(w,a);
  assert.equal(a.move,"run6M");
}));
test("all four throws release on existing inputs without an ordinary attack hitbox",()=>scene((w,a,d)=>{
  for(const [dir,bits] of [["forward",0],["back",B.left],["up",B.up],["down",B.down]]){
    Object.assign(a,{state:"hold",holdId:d.id,holdT:0,x:999975,face:1,held:0,buf:{},hitstop:0});
    Object.assign(d,{state:"grabbed",heldBy:a.id,hp:100,hitstop:0});
    F.input(w,a,bits|B.heavy);F.update(w,a);
    assert.equal(a.throwDir,dir);
    assert.equal(d.heldBy,0);
    assert.equal(F.activeBoxes(a).length,0);
    assert.equal(d.hp<100,true);
  }
}));
test("forward-medium into repeated heavy opens No Fair Fights with the shove",()=>scene((w,a,d,b)=>{
  b.x+=600;
  const hits=[];
  for(let i=0;i<75;i++){
    w.step({0:i===0?B.right|B.medium:(i%4===0&&i<62)?B.heavy:0});
    hits.push(...w.events.filter(e=>e.t==="hit"&&e.by===a.id).map(e=>[e.move,d.state]));
  }
  assert.deepEqual(hits,[["6M","hit"],["acH2Shove","hit"],["acH3","down"]]);
}));
test("a real new knockdown reopens one opportunity and a whiff cannot auto-advance",()=>scene((w,a,d,b)=>{
  down(d);d.otgSpent=true;
  ready(w,a);F.resolveHits(w);assert.equal(d.hp,100);
  Object.assign(d,{state:"hit",kd:true,grounded:true});F.land(w,d,3);
  assert.equal(d.state,"down");assert.equal(d.otgSpent,false);
  ready(w,a);F.resolveHits(w);assert.equal(d.hp,95);
  d.x+=600;b.x+=600;F.stand(a);a.hitstop=0;
  const stages=[];
  for(let i=0;i<55;i++){
    w.step({0:i%2===0?B.heavy:0});
    stages.push(...w.events.filter(e=>e.t==="swing"&&e.id===a.id).map(e=>e.move));
  }
  assert.ok(stages.length>0);assert.deepEqual(new Set(stages),new Set(["5H"]));
}));
test("Get Up Here keeps the five existing pursuit slots reachable on real inputs",()=>scene((w,a,d,b)=>{
  b.x+=600;d.x=1000003;
  const hits=[];
  for(let i=0;i<66;i++){
    w.step({0:i===0?B.up|B.light:(i%4===0?B.light:0)});
    hits.push(...w.events.filter(e=>e.t==="hit"&&e.by===a.id).map(e=>e.move));
  }
  assert.deepEqual(hits,["liftPalm","flightJab","flightKnee","flightSpin","flightMeteor"]);
}));
test("Backhand Check hits up close and misses at the old outer reach",()=>scene((w,a,d,b)=>{
  b.x+=700;
  for(const [gap,hp] of [[34,98],[50,100]]){
    Object.assign(d,{x:a.x+gap,y:a.y,hp:100,state:"stand",inv:0,hitstop:0});
    ready(w,a,"5L");F.resolveHits(w);assert.equal(d.hp,hp);
  }
}));
test("medium, heavy and stomp add recovery only on whiff",()=>scene((w,a,d,b)=>{
  d.x+=600;b.x+=600;
  for(const [id,extra] of [["5M",4],["5H",6],["2H",8]]){
    const m=FT.fighters.canary.moves[id],total=m.s+m.a+m.r;
    assert.equal(m.whiffLag,extra);
    for(const result of ["miss","hit","block","surface"]){
      ready(w,a,id);
      a.hitAny=result==="hit"||result==="block";
      a.blocked=result==="block";
      if(result==="surface")a.hitIds.push(-3);
      a.sf=total;F.update(w,a);
      assert.equal(a.state,result==="miss"?"attack":"stand",id+" "+result);
      if(result==="miss"){a.sf=total+extra;F.update(w,a);assert.equal(a.state,"stand");}
    }
  }
  assert.equal(FT.fighters.canary.moves["5L"].whiffLag,0);
  assert.equal(FT.fighters.janny.moves["5H"].whiffLag,undefined);
}));
test("up-air contact and release trace use the matching joint in both facings",()=>scene((w,a)=>{
  for(const n of ["canary-art","canary-spatial-art","hair-physics","new-girl-art","char-reforged","canary-anim"])require("../docs/js/"+n);
  for(const [id,limb,joint] of [["j8L","na","e"],["j8M","nl","k"],["j8H","nl",undefined]]){
    const m=FT.fighters.canary.moves[id];
    for(const face of [-1,1]){
      const f={...a,x:0,y:0,state:"attack",move:id,sf:m.s,face,grounded:false,chain:[id]};
      const trace=FT.CanaryAnim.attackRibbon(f,m);
      assert.equal(trace.limb,limb);
      assert.equal(trace.joint,joint);
      assert.ok(trace.points[0][1]-trace.points.at(-1)[1]>10);
      for(let sf=m.s;sf<m.s+m.a;sf++){
        f.sf=sf;
        const [x,y]=FT.CharReforged.attackTip(f,FT.CanaryAnim.pose(f,{}),limb,joint);
        const [{r}]=F.activeBoxes(f);
        assert.ok(x>=r.x0&&x<=r.x1&&y>=r.y0&&y<=r.y1,id+" "+face+" "+sf);
      }
    }
  }
}));

test("blocking Canary's checks ends the cancel window and slap pushes out",()=>scene((w,a,d,b)=>{
  b.x+=650;
  for(const id of ["5L","6M","2M","run6M","acH2","acH2Shove"]){
    Object.assign(d,{x:a.x+26,y:0,state:"guard",guardT:99,crouch:id==="2M",hp:100,inv:0,spawnInv:0,hitstop:0});
    Object.assign(a,{face:1,y:0,grounded:true,held:0,buf:{},vx:0});
    ready(w,a,id);F.resolveHits(w);
    assert.equal(a.blocked,true,id);
    if(id==="5L")assert.equal(d.vx,3.5);
    a.hitstop=0;F.input(w,a,B.heavy|B.special);F.update(w,a);
    assert.equal(a.state,"attack",id);
    assert.equal(a.move,id);
    assert.equal(d.hp,100);
  }
}));
test("Collar Snatch catches nearby guard and a spaced-out attempt has a visible whiff window",()=>scene((w,a,d,b)=>{
  b.x+=650;
  for(const [gap,shouldGrab] of [[52,false],[32,true]]){
    Object.assign(a,{x:1000000,face:1,state:"stand",held:0,buf:{},hitstop:0,grounded:true,vx:0});
    Object.assign(d,{x:a.x+gap,y:0,state:"guard",guardT:99,heldBy:0,inv:0,spawnInv:0});
    F.input(w,a,B.grab);F.update(w,a);a.sf=4;
    F.update(w,a);
    assert.equal(a.state,shouldGrab?"stand":"grab");if(shouldGrab){assert.equal(a.carry?.id,d.id);assert.equal(d.state,"carried");}
    if(!shouldGrab){
      a.sf=26;F.update(w,a);assert.equal(a.state,"grab");
      a.sf=31;F.update(w,a);assert.equal(a.state,"stand");
    }
  }
}));
test("Canary recovery branches differ from clean-hit poses after contact",()=>scene((w,a)=>{
  for(const n of ["canary-art","canary-spatial-art","hair-physics","new-girl-art","char-reforged","canary-anim"])require("../docs/js/"+n);
  const A=FT.CanaryAnim;
  for(const [id,result] of [["6M","block"],["2M","block"],["acH2Shove","block"],["2H","miss"],["acH3","miss"],["j8H","miss"]]){
    const m=FT.fighters.canary.moves[id];
    for(const face of [1,-1]){
      const f={...a,face,state:"attack",move:id,sf:m.s,grounded:!m.air,chain:[id],hitAny:true,blocked:false,hitIds:[]};
      const changed={...f,hitAny:result==="block",blocked:result==="block"};
      assert.deepEqual(A.celFor(f,{}).pose,A.celFor(changed,{}).pose,id+" active");
      f.sf=changed.sf=m.s+m.a+5;
      const clean=A.celFor(f,{}).pose,recovery=A.celFor(changed,{}).pose;
      if(id==="j8H")assert.notDeepEqual(recovery.nl,clean.nl);
      else assert.ok(Math.abs(recovery.lean-clean.lean)>5,id+" recovery");
      if(result==="miss"){
        assert.deepEqual(A.celFor({...changed,visualAttackContact:true},{}).pose,clean);
        assert.deepEqual(A.celFor({...changed,hitIds:[-3]},{}).pose,clean);
      }
    }
  }
}));

