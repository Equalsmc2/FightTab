const {test}=require("node:test");
const assert=require("node:assert/strict");
require("../docs/js/rules.js");
const FT=require("../docs/js/engine.js"),{B}=FT;
function match(roster=["lotte","ines"],training=true){
  const s=FT.create(roster.map((_,i)=>i),training,roster);s.phase="play";s.countdown=0;return s;
}
function place(p,x,y=252,surface=0){Object.assign(p,{x,y,surface,vx:0,vy:0,coyote:0,inv:0});}
function frames(s,n,input=[]){for(let i=0;i<n;i++)FT.step(s,input);}
function tap(s,button,slot=0){const taps=[];taps[slot]=button;FT.step(s,[],taps);}
function until(s,test,limit=160,mask=[]){for(let n=0;n<limit;n++){if(test())return;FT.step(s,mask);}assert.ok(test(),"Condition did not occur within "+limit+" ticks");}
function cast(s,dir=0){tap(s,B.SPECIAL|dir);}

test("all eight specials select from a buffered direction independently of each student's ability",()=>{
  for(const fighter of ["lotte","ines"]){
    for(const [dir,id] of [[0,"neutralSpecial"],[B.LEFT,"sideSpecial"],[B.RIGHT,"sideSpecial"],[B.UP,"upSpecial"],
      [B.DOWN,"downSpecial"],[B.LEFT|B.UP,"upSpecial"],[B.RIGHT|B.DOWN,"downSpecial"],[B.LEFT|B.RIGHT,"neutralSpecial"]]){
      const s=match([fighter,"lotte"]),p=s.players[0];p.hitlag=2;cast(s,dir);assert.equal(p.attack,"");
      frames(s,2);assert.equal(p.attack,id);assert.equal(p.watch,0);assert.equal(p.wind,0);assert.equal(p.charges,2);
      if(dir===B.LEFT||dir===(B.LEFT|B.UP))assert.equal(p.face,-1);
    }
  }
  const s=match();tap(s,B.ABILITY);assert.ok(s.players[0].wind);assert.equal(s.players[0].attack,"");
  tap(s,B.ABILITY,1);assert.equal(s.players[1].charges,1);assert.equal(s.players[1].attack,"");
});
test("both recoveries save an exhausted fighter from below either edge and refresh on a real landing",()=>{
  for(const fighter of ["lotte","ines"])for(const [x,steer] of [[74,B.RIGHT],[566,B.LEFT]]){
    const s=match([fighter,"lotte"]),p=s.players[0];place(p,x,289,-1);p.jumps=0;p.vy=2;p.charges=0;p.recharge=156;p.watch=250;
    cast(s,B.UP|steer);until(s,()=>p.recoveryUsed,8,[steer]);assert.ok(p.vy<-6);assert.equal(p.jumps,0);
    until(s,()=>p.surface>=0,100,[steer]);assert.equal(p.recoveryUsed,false);assert.equal(p.stocks,3);assert.equal(p.jumps,1);
    until(s,()=>!p.attack);cast(s,B.UP);assert.equal(p.attack,"upSpecial");
  }
});
test("up specials have different recovery arcs and do not depend on holding Jump",()=>{
  function arc(fighter,jump){const s=match([fighter,"lotte"]),p=s.players[0];place(p,30,287,-1);p.jumps=0;cast(s,B.UP);
    const initial=p.x;let apex=p.y;for(let t=0;t<34;t++){FT.step(s,[jump]);apex=Math.min(apex,p.y);}return {apex,travel:p.x-initial};}
  const lotte=arc("lotte",0),ines=arc("ines",0);assert.ok(lotte.apex+15<ines.apex);assert.ok(ines.travel>lotte.travel+35);
  assert.equal(lotte.apex,arc("lotte",B.JUMP).apex);assert.equal(ines.apex,arc("ines",B.JUMP).apex);
});
test("a second recovery is blocked even after another air action, and the solid deck stops a rise",()=>{
  for(const fighter of ["lotte","ines"]){
    const s=match([fighter,"lotte"]),p=s.players[0];place(p,320,90,-1);p.face=-1;p.jumps=0;cast(s,B.UP);
    until(s,()=>p.recoveryUsed);until(s,()=>!p.attack);assert.ok(p.surface<0);const casts=s.events.filter(e=>e.move==="upSpecial").length;
    cast(s,B.UP);frames(s,7);assert.equal(s.events.filter(e=>e.move==="upSpecial").length,casts);assert.equal(p.attack,"");
    if(fighter==="ines"){tap(s,B.ABILITY|B.UP);assert.equal(p.charges,1);}else{tap(s,B.ABILITY);until(s,()=>s.stop);}
    assert.equal(p.recoveryUsed,true);cast(s,B.UP);assert.equal(p.attack,"");
    const under=match([fighter,"lotte"]),u=under.players[0];place(u,300,315,-1);u.jumps=0;cast(under,B.UP);
    for(let n=0;n<21;n++){FT.step(under);assert.ok(u.y>=FT.R.platforms[0].y+FT.R.platforms[0].depth+FT.R.physics.bodyHeight-.01);}
  }
});
test("a recovery can be interrupted before takeoff and holding special through a landing does not repeat it",()=>{
  const s=match(["lotte","ines"]);place(s.players[0],300);place(s.players[1],318);
  FT.step(s,[B.UP|B.SPECIAL,B.LIGHT]);frames(s,3);assert.ok(s.players[0].stun);assert.equal(s.players[0].recoveryUsed,false);
  const k=match(),p=k.players[0];frames(k,180,[B.UP|B.SPECIAL]);assert.equal(k.events.filter(e=>e.move==="upSpecial").length,1);assert.equal(p.recoveryUsed,false);assert.ok(p.surface>=0);
});
test("a hall pass hits on contact, ignores its owner, and clears after contact or a hard wall",()=>{
  const s=match(),[a,b]=s.players;place(a,240);place(b,301);cast(s);
  until(s,()=>s.props.length);assert.equal(b.percent,0);until(s,()=>b.percent>0);
  assert.equal(b.percent,7);assert.equal(a.percent,0);assert.equal(s.props.length,0);assert.equal(a.hitlag,0);
  const wall=match(),p=wall.players[0];place(p,90,273,-1);cast(wall);
  until(wall,()=>wall.events.some(e=>e.move==="neutralSpecial"));
  frames(wall,12);assert.ok(!wall.props.length);assert.equal(wall.players[1].percent,0);
});
test("the returning mix CD can hit once on each leg, follows its owner, and blocks a second release in flight",()=>{
  const s=match(["ines","lotte"]),[a,b]=s.players;place(a,250);place(b,281);cast(s);until(s,()=>b.percent===4);
  until(s,()=>!a.attack);assert.ok(s.props.length);cast(s);assert.equal(a.attack,"");assert.equal(s.propId,1);
  until(s,()=>s.props[0]?.returning);assert.ok(s.props.length);const disc=s.props[0];
  // Put the same target on the return path, with the owner now at a different elevation.
  place(a,245,240,-1);place(b,disc.x-16,disc.y+14,-1);b.stun=0;b.hitlag=0;
  until(s,()=>b.percent>4);assert.equal(b.percent,8);until(s,()=>!s.props.length);
  assert.ok(s.events.filter(e=>e.kind==="hit").length===2);
});
test("pop quiz drops onto one-way platforms, visibly arms, and catches several opponents in a single burst",()=>{
  const s=match(["lotte","ines","lotte","ines"]),[a,...others]=s.players;place(a,200,167,-1);a.jumps=0;
  for(const [i,p] of others.entries())place(p,213+i*4,196,1);
  cast(s,B.DOWN);until(s,()=>s.props[0]?.landed);const o=s.props[0];assert.equal(o.y+FTFighters.props.quiz.h/2,196);
  assert.ok(o.arm>0);frames(s,o.arm-1);assert.deepEqual(others.map(p=>p.percent),[0,0,0]);FT.step(s);
  assert.deepEqual(others.map(p=>p.percent),[10,10,10]);assert.equal(a.percent,0);assert.equal(s.props.length,0);
});
test("time stop suspends existing props and banks a special throw while preserving Lotte's three-seal budget",()=>{
  const s=match(["lotte","ines"]),[a,b]=s.players;place(a,160);place(b,452);b.face=-1;
  tap(s,B.SPECIAL,1);until(s,()=>s.props.some(o=>o.kind==="disc"));tap(s,B.ABILITY);until(s,()=>s.stop);
  const disc=s.props.find(o=>o.kind==="disc"),frozen=JSON.stringify(disc);cast(s);until(s,()=>s.props.some(o=>o.kind==="pass"));
  const pass=s.props.find(o=>o.kind==="pass"),oldX=pass.x;assert.equal(s.stop.placed,1);
  frames(s,s.stop.left);assert.equal(pass.age,0);assert.equal(pass.x,oldX);assert.equal(JSON.stringify(disc),frozen);
  FT.step(s);assert.equal(pass.age,1);assert.notEqual(oldX,pass.x);assert.ok(disc.age>JSON.parse(frozen).age);
});
test("the pendulum reaches farther, the slide travels farther, and each strikes once per target",()=>{
  for(const [fighter,damage] of [["lotte",10],["ines",8]]){
    const s=match([fighter,"lotte"]),[a,b]=s.players;place(a,250);place(b,282);cast(s,B.RIGHT);
    until(s,()=>b.percent>0);assert.equal(b.percent,damage);frames(s,18);assert.equal(b.percent,damage);
  }
  function side(who){const s=match([who,"lotte"]),p=s.players[0];place(p,255);cast(s,B.LEFT);until(s,()=>!p.attack);return 255-p.x;}
  assert.ok(side("ines")>side("lotte")+20);
});
test("heel drop dives, leaves a grounded pulse, and cannot hit one target in both phases",()=>{
  const s=match(["ines","lotte","ines"]),[a,b,c]=s.players;place(a,275,183,-1);place(b,280,217,-1);place(c,253,252);
  cast(s,B.DOWN);until(s,()=>b.percent>0);assert.equal(b.percent,10);
  until(s,()=>s.events.some(e=>e.kind==="stomp"));assert.equal(a.surface,0);assert.equal(c.percent,9);assert.ok(c.vx<0);
  frames(s,12);assert.equal(b.percent,10);
  const ground=match(["ines","lotte"]);place(ground.players[0],280);place(ground.players[1],259);cast(ground,B.DOWN);
  until(ground,()=>ground.players[1].percent>0);assert.equal(ground.players[1].percent,9);assert.equal(ground.players[0].attack,"stompLand");
});
test("props are bounded per owner and removed on forfeit, KO, sudden death, and rematch",()=>{
  const s=match(["lotte","lotte","ines","ines"],false),[a,b]=s.players;place(a,165);place(b,460);
  FT.step(s,[B.SPECIAL|B.DOWN,B.SPECIAL|B.DOWN]);until(s,()=>s.props.length===2);until(s,()=>!a.attack);
  cast(s,B.DOWN);frames(s,10);assert.equal(s.props.length,2);assert.equal(s.propId,3);
  FT.forfeit(s,1);assert.deepEqual(s.props.map(o=>o.owner),[0]);place(a,740,250,-1);FT.step(s);assert.deepEqual(s.props,[]);
  const k=match(["lotte","ines"],false);cast(k,B.DOWN);until(k,()=>k.props.length);k.time=1;FT.step(k);assert.equal(k.overtime,true);assert.deepEqual(k.props,[]);
  assert.deepEqual(match().props,[]);
});
test("snapshots replay with mixed moves and each offstage bot uses an available recovery",()=>{
  const s=match(["lotte","ines","lotte","ines"]),copy=JSON.parse(JSON.stringify(s));
  const sequence=[[B.DOWN|B.SPECIAL,B.SPECIAL,B.ABILITY,B.UP|B.SPECIAL],[0,0,0,0],[B.SPECIAL,0,B.LIGHT,0]];
  for(let i=0;i<520;i++){const list=i%41===0?sequence[(i/41)%3]:s.players.map(p=>FT.bot(s,p.slot));FT.step(s,list);FT.step(copy,list);}
  assert.deepEqual(s,copy);assert.ok(JSON.stringify(s).length<16000);
  for(const who of ["lotte","ines"]){
    const k=match([who,"lotte"]),p=k.players[0];place(p,78,265,-1);p.jumps=0;let used=false;
    for(let n=0;n<100;n++){FT.step(k,[FT.bot(k,0)]);used||=p.recoveryUsed;if(used&&p.surface>=0)break;}
    assert.ok(used&&p.surface>=0&&!p.recoveryUsed);
  }
});
