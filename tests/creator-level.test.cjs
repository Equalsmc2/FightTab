// Creator Engine: door and ladder rules are named data (FT.DOOR / FT.CLIMB) that the simulation reads live.
const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/tuning.js');const T=FT.Tuning;globalThis.window=globalThis;require('../docs/js/creator/registry.js');const R=FT.CreatorRegistry;
test('every door / climbing value shown in the editor exists',()=>{
  const items=[...R.doorGroups(),...R.climbGroups()].flatMap(g=>g.items);
  assert.ok(items.length>=13);for(const it of items)assert.ok(T.exists(it.path),it.path);
  assert.equal(T.get('doors.hp'),3);assert.equal(T.get('climb.jumpUp'),7.5);
});
test('doors.hp and doors.openFrames change how doors behave',()=>{
  const C=FT.campus,d=C.doors[0];
  T.set('doors.hp',5);let w=new FT.World({mode:'practice'}),f=w.addFighter({seat:0,team:0,char:'dummy'});const st=w.doorState(d);
  assert.equal(st.hp,5);for(let i=0;i<4;i++)w.strikeDoor(d,f,1);assert.equal(st.state,'closed');w.strikeDoor(d,f,1);assert.equal(st.state,'swing');
  T.reset('doors.hp');
  T.set('doors.openFrames',90);w=new FT.World({mode:'practice'});const f2=w.addFighter({seat:0,team:0,char:'dummy'}),s2=w.doorState(d);w.openDoor(d,f2);assert.equal(s2.t,90);T.reset('doors.openFrames');
  w=new FT.World({mode:'practice'});const f3=w.addFighter({seat:0,team:0,char:'dummy'}),s3=w.doorState(d);w.openDoor(d,f3);assert.equal(s3.t,26);
});
test('climb.reach decides how close you must be to grab a ladder',()=>{
  const l=FT.campus.ladders[0],cx=(l.x0+l.x1)/2;
  const tryAt=(dx)=>{const w=new FT.World({mode:'practice'}),f=w.addFighter({seat:0,team:0,char:'dummy'});Object.assign(f,{x:cx+dx,y:l.y1,grounded:true,room:w.roomAt(cx,l.y1-30),state:'stand'});
    for(let i=0;i<4;i++)w.step({0:FT.util.B.up});return f.state==='climb';};
  assert.equal(tryAt(30),false);T.set('climb.reach',40);assert.equal(tryAt(30),true);T.reset('climb.reach');assert.equal(tryAt(10),true);
});
test('per-door values override the shared door rules for that door only',()=>{
  const C=FT.campus,d=C.doors[0],e=C.doors[1];
  assert.equal(T.get('door.match.0.hp'),undefined,'no override = shared value');assert.equal(T.original('door.match.0.hp'),undefined);
  assert.equal(T.exists('door.match.0.hp'),true);assert.equal(T.exists('door.match.0.locked'),true);assert.equal(T.exists('door.match.0.x0'),false);assert.equal(T.exists('door.match.999.hp'),false);
  T.set('door.match.0.hp',6);
  const w=new FT.World({mode:'practice'});w.addFighter({seat:0,team:0,char:'dummy'});
  assert.equal(w.doorState(d).hp,6);assert.equal(w.doorState(e).hp,3,'other doors keep the shared value');
  T.set('doors.hp',4);assert.equal(new FT.World({mode:'practice'}).doorState(d).hp,6,'override beats shared');assert.equal(new FT.World({mode:'practice'}).doorState(e).hp,4);
  T.reset('doors.hp');T.reset('door.match.0.hp');assert.equal(new FT.World({mode:'practice'}).doorState(d).hp,3);assert.equal(d.rules.hp,undefined);
});
test('a locked door cannot be opened by hand but can still be broken open',()=>{
  const C=FT.campus,d=C.doors[0];T.set('door.match.0.locked',1);
  const w=new FT.World({mode:'practice'}),f=w.addFighter({seat:0,team:0,char:'dummy'});
  Object.assign(f,{x:d.x0-30,y:d.y1,grounded:true,room:d.a,state:'stand',face:1,spawnInv:0});
  w.step({0:FT.util.B.interact});for(let i=0;i<5;i++)w.step({});
  assert.equal(w.doorState(d).state,'closed');assert.notEqual(f.state,'door');assert.ok(f.x<d.x0,'still on the near side');
  for(let i=0;i<3;i++)w.strikeDoor(d,f,1);assert.equal(w.doorState(d).state,'swing','breaks open after its hits');
  T.reset('door.match.0.locked');
  const w2=new FT.World({mode:'practice'}),f2=w2.addFighter({seat:0,team:0,char:'dummy'});Object.assign(f2,{x:d.x0-30,y:d.y1,grounded:true,room:d.a,state:'stand',face:1,spawnInv:0});
  w2.step({0:FT.util.B.interact});assert.equal(w2.doorState(d).state,'open','unlocked opens as before');
});
test('a bot breaks through a locked door on its route',()=>{
  const C=FT.campus,d=C.doors[0];T.set('door.match.0.locked',1);
  const w=new FT.World({mode:'rivalry',seed:1}),f=w.addFighter({seat:0,team:0,char:'dummy'}),o=w.addFighter({seat:1,team:1,char:'dummy'});let broke=false;
  Object.assign(f,{x:d.x0-200,y:d.y1,grounded:true,room:d.a,spawnInv:0});Object.assign(o,{x:d.x1+250,y:d.y1,grounded:true,room:d.b,spawnInv:0});
  const bot=new FT.Bot(0,'normal',5);let crossed=false;
  for(let i=0;i<1800&&!crossed;i++){w.step({0:bot.think(w,f),1:0});if(w.doorState(d).state==='swing')broke=true;if(f.x>d.x1+20)crossed=true;}
  T.reset('door.match.0.locked');assert.ok(broke,'it broke the door');assert.ok(crossed,'bot got past the locked door (state '+w.doorState(d).state+', x '+Math.round(f.x)+')');
});
test('per-ladder / per-rope values override the shared climbing rules for that ladder only',()=>{
  const w0=new FT.World({mode:'practice'}),n=w0.climbs.length,rope=w0.climbs.findIndex(l=>l.kind==='rope');
  assert.ok(n>=6&&rope>0);
  for(let i=0;i<n;i++)for(const k of ['speed','reach','jumpUp','jumpSide']){assert.equal(T.exists(`ladder.match.${i}.${k}`),true);assert.equal(T.get(`ladder.match.${i}.${k}`),undefined);}
  assert.equal(T.exists(`ladder.match.${n}.speed`),false);assert.equal(T.exists('ladder.match.0.x0'),false);
  assert.equal(FT.climbRule(w0.climbs[0],'speed'),1);assert.equal(FT.climbRule(w0.climbs[rope],'speed'),.85);assert.equal(FT.climbRule(w0.climbs[rope],'jumpSide'),6.2);
  const climbRate=(i)=>{const w=new FT.World({mode:'practice'}),l=w.climbs[i],f=w.addFighter({seat:0,team:0,char:'dummy'}),cx=(l.x0+l.x1)/2;
    Object.assign(f,{x:cx,y:l.y1,grounded:true,room:w.roomAt(cx,l.y1-30),state:'stand',spawnInv:0});for(let k=0;k<3;k++)w.step({0:FT.util.B.up});const y=f.y;w.step({0:FT.util.B.up});return +(y-f.y).toFixed(3);};
  assert.equal(climbRate(0),3.9);
  T.set('ladder.match.0.speed',2);assert.equal(climbRate(0),7.8,'this ladder twice as fast');assert.equal(climbRate(1),3.9,'other ladders unchanged');
  T.set(`ladder.match.${rope}.speed`,1);assert.equal(FT.climbRule(new FT.World({mode:'practice'}).climbs[rope],'speed'),1,'rope override reaches the world rope (via its anchor)');
  T.reset('ladder.match.0.speed');T.reset(`ladder.match.${rope}.speed`);assert.equal(climbRate(0),3.9);assert.equal(FT.campus.ladders[0].rules.speed,undefined);
});
test('every per-ladder value shown in the editor exists and bots can still reach the ladder',()=>{
  const g=R.ladderOwnGroups('match',0,'hatch')[0];assert.equal(g.items.length,4);
  for(const it of g.items)assert.ok(T.exists(it.path),it.path);
  assert.ok(g.items.find(i=>i.key==='reach').min>=12,'bots line up within 12 px, so grab distance stays at least 12');
});
