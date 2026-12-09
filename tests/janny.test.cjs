const test = require("node:test");
const assert = require("node:assert/strict");
const FT = require("./load.cjs");
const { B } = FT.util;
const J = FT.Janny;

function scene(kind="chair") {
  const w = new FT.World({mode:"practice",noProps:true});
  const f = w.addFighter({seat:0,team:0,char:"janny"});
  const p = w.addProp(kind,5100,0,{grounded:true});
  Object.assign(f,{x:5055,y:0,room:p.room,grounded:true,face:1});
  return {w,f,p};
}
const grip = (w,bits) => w.step({0:bits});
const tap = w => {grip(w,B.taunt);grip(w,0);for(let i=0;i<12&&w.props.some(p=>p.kind==="stickyNote");i++)grip(w,0);};
const hold = w => {for(let i=0;i<J.hold;i++)grip(w,B.ability);};

test("tap creates one physical twin and neither twin can be copied recursively",()=>{
  const {w,f,p}=scene("desk");
  const flags=w.banners.length;
  tap(w);
  assert.equal(w.props.length,2);
  const q=w.props[1];
  assert.deepEqual([q.kind,q.hp,q.mass,q.w,q.h],[p.kind,p.hp,p.mass,p.w,p.h]);
  assert.equal(p.note,q.note);
  assert.equal(w.banners.length,flags);
  assert.equal(J.target(w,f),null);
  tap(w);
  assert.equal(w.props.length,2);
});

test("one color per direction, ninth pair rejected and chord cannot fire its cardinal first",()=>{
  const {w,f,p}=scene();
  for(let i=0;i<9;i++){
    const x=4580+i*105;
    f.x=x-40;f.room=w.roomAt(x,-25);f.y=0;f.vx=f.vy=0;
    const q=i===0?p:w.addProp("chair",x,0,{grounded:true});
    Object.assign(q,{x,room:f.room});
    assert.equal(J.place(w,f),i<8);
  }
  assert.equal(new Set(J.colors).size,8);
  assert.equal(J.display(w,f),255);
  hold(w);
  assert.equal(J.display(w,f),255);
  grip(w,B.ability|B.up);
  grip(w,B.ability|B.up);
  for(let i=0;i<6;i++)grip(w,B.ability|B.up|B.right);
  assert.equal(w.stickyPairs.find(p=>p.slot===0)?.recall,false);
  assert.equal(w.stickyPairs.find(p=>p.slot===1)?.recall,false);
  grip(w,0);
  assert.ok(w.stickyPairs.find(p=>p.slot===1)?.recall || !w.stickyPairs.some(p=>p.slot===1));
});

test("rolling recall crosses a long gap, hits through normal prop combat, and reunites",()=>{
  const {w,f,p}=scene("chair");
  tap(w);
  const pair=w.stickyPairs[0], q=w.prop(pair.b);
  f.x=4600;
  q.x=5435;
  p.x=4950;
  const enemy=w.addFighter({seat:1,team:1,char:"dummy"});
  Object.assign(enemy,{x:5020,y:0,room:p.room,grounded:true,state:"stand",spawnInv:0});
  assert.ok(J.choose(w,f,B.up));
  assert.ok(!J.place(w,f));
  let merged=false;
  for(let i=0;i<180&&w.stickyPairs.length;i++){
    grip(w,0);
    merged ||= w.events.some(e=>e.t==="stickyMerge");
  }
  assert.ok(enemy.hp<100);
  assert.ok(merged);
  assert.equal(w.stickyPairs.length,0);
  assert.equal(w.props.filter(o=>o.kind==="chair").length,1);
  assert.equal(p.owner,0);
});

test("frozen rooms pause pull, merge, and obstruction progress",()=>{
  const {w,f,p}=scene();
  tap(w);
  const pair=w.stickyPairs[0], q=w.prop(pair.b);
  q.x+=100;
  w.resumeRooms[p.room]=23;
  J.choose(w,f,B.up);
  const before=[p.x,q.x,pair.stall];
  for(let i=0;i<12;i++)grip(w,0);
  assert.deepEqual([p.x,q.x,pair.stall],before);
  for(let i=0;i<150&&w.stickyPairs.length;i++)grip(w,0);
  assert.equal(w.stickyPairs.length,0);
});

test("a destroyed twin releases its color and preserves the surviving prop",()=>{
  const {w,p}=scene();
  tap(w);
  const copy=w.props[1];
  copy.dead=true;
  grip(w,0);
  assert.equal(p.note,undefined);
  assert.equal(w.stickyPairs.length,0);
  assert.equal(w.props[0],p);
});

test("actual host snapshot and guest apply synchronize wheel, notes, and recall",()=>{
  const fs=require("node:fs"), vm=require("node:vm");
  const src=fs.readFileSync(require("node:path").join(__dirname,"../docs/js/main.js"),"utf8");
  const start=src.indexOf("  const STATES ="),end=src.indexOf("  function hostBroadcast",start);
  const applyStart=src.indexOf("  function applySnap("),applyEnd=src.indexOf("  // Developer network conditioner",applyStart);
  const context={FT,C:FT.campus,Game:{local:()=>null},reconcile:()=>{},afterStep:()=>{}};
  vm.createContext(context);
  vm.runInContext(src.slice(start,end)+src.slice(applyStart,applyEnd)+"\nthis.snapshot=snapFor;this.apply=applySnap;",context);
  const {w,f}=scene();
  const guest=new FT.World({mode:"practice",noProps:true});
  tap(w);hold(w);
  const sync=()=>context.apply(guest,JSON.parse(JSON.stringify(context.snapshot(w,f,[]))));
  sync();
  assert.equal(guest.fighters[0].char,"janny");
  assert.equal(guest.fighters[0].stickyHeld,J.hold);
  assert.equal(J.display(guest,guest.fighters[0]),1);
  assert.equal(guest.props.filter(p=>p.note?.slot===0).length,2);
  assert.equal(J.tracks(guest,guest.fighters[0]).length,2);
  assert.equal(J.selectedSlot(guest,guest.fighters[0]),0);
  const opponent=w.addFighter({seat:1,team:1,char:'janny'});
  assert.equal(context.snapshot(w,opponent,[]).jt.length,0);
  assert.equal(context.snapshot(w,null,[]).jt.length,2);
  J.choose(w,f,B.up);sync();
  assert.equal(J.display(guest,guest.fighters[0]),256);
  assert.equal(guest.props.filter(p=>p.note).length,0);
  assert.equal(J.tracks(guest,guest.fighters[0]).length,0);
});

test("repeat runs reach byte-equivalent pair and prop state",()=>{
  function run(){
    const {w,f}=scene();
    tap(w);w.props[1].x+=250;
    hold(w);
    for(let i=0;i<25;i++)grip(w,B.ability|B.up);
    return JSON.stringify([w.stickyPairs,w.props.map(p=>[p.id,p.x,p.y,p.vx,p.vy,p.hp]),f.stickyHeld]);
  }
  assert.equal(run(),run());
});

test("a recalled heavy prop breaks glass and physical contact still governs the merge",()=>{
  const original=FT.campus.breakables;
  FT.campus.breakables=[...original,{id:original.length,x0:5210,x1:5216,y0:-60,y1:0,mat:"glass",kind:"window",a:8,b:8,hp:45}];
  try{
    const {w,f,p}=scene("desk");
    tap(w);
    const q=w.prop(w.stickyPairs[0].b);
    q.x=5390;f.x=4800;
    J.choose(w,f,B.up);
    for(let i=0;i<120&&w.stickyPairs.length;i++)grip(w,0);
    assert.equal(w.breaks[original.length].broken,true);
    assert.equal(w.stickyPairs.length,0);
    assert.equal(w.props.filter(o=>o.kind===p.kind).length,1);
  } finally {FT.campus.breakables=original;}
});

test("pairs survive player respawn, while permanently obstructed pulls release their slot",()=>{
  const original=FT.campus.solids;
  FT.campus.solids=[...original,{x0:5198,x1:5215,y0:-2000,y1:60}];
  try{
    const {w,f,p}=scene();
    tap(w);
    const pair=w.stickyPairs[0], q=w.prop(pair.b);
    q.x=5360;
    f.state="dead";f.respawn=1;
    grip(w,0);
    assert.equal(w.stickyPairs[0],pair);
    assert.notEqual(f.state,"dead");
    J.choose(w,f,B.up);
    let merged=false;
    for(let i=0;i<900&&w.stickyPairs.length;i++){
      grip(w,0);merged ||= w.events.some(e=>e.t==="stickyMerge");
    }
    assert.equal(merged,false);
    assert.equal(w.stickyPairs.length,0);
    assert.equal(w.props.filter(o=>o.kind==="chair").length,1);
    assert.equal(p.note,undefined);
  } finally {FT.campus.solids=original;}
});


test('a thrown note reserves its color, flies across open space, then copies the first object hit',()=>{
  const {w,f,p}=scene('chair');p.x=5270;
  grip(w,B.taunt);grip(w,0);
  const note=w.props.find(q=>q.kind==='stickyNote');assert.ok(note);assert.equal(w.stickyPairs.length,0);assert.equal(J.display(w,f),256);
  assert.ok(J.throwNote(w,f));assert.equal(w.props.filter(q=>q.kind==='stickyNote').map(q=>q.variant).join(','),'0,1');
  for(let i=0;i<30&&!w.stickyPairs.length;i++)grip(w,0);
  assert.equal(w.stickyPairs[0]?.a,p.id);assert.equal(w.stickyPairs[0]?.slot,0);
});
test('thrown notes cannot pass through walls and a missed note frees its color',()=>{
  const original=FT.campus.solids;
  FT.campus.solids=[...original,{x0:5110,x1:5115,y0:-180,y1:10}];
  try{const {w,f,p}=scene();p.x=5220;grip(w,B.taunt);grip(w,0);for(let i=0;i<20;i++)grip(w,0);assert.equal(w.stickyPairs.length,0);assert.equal(J.display(w,f),0);assert.equal(w.props.filter(q=>q.kind==='stickyNote').length,0);assert.ok(J.throwNote(w,f));assert.equal(w.props.find(q=>q.kind==='stickyNote').variant,'0');}finally{FT.campus.solids=original;}
});
test('a note in flight pauses in stopped time and keeps the same color',()=>{
 const {w,f,p}=scene();p.x=5300;grip(w,B.taunt);grip(w,0);const note=w.props.find(q=>q.kind==='stickyNote');assert.ok(note);w.resumeRooms[note.room]=12;const old=[note.x,note.y,note.life];for(let i=0;i<8;i++)grip(w,0);assert.deepEqual([note.x,note.y,note.life],old);assert.equal(J.display(w,f),256);for(let i=0;i<50&&!w.stickyPairs.length;i++)grip(w,0);assert.equal(w.stickyPairs[0]?.a,p.id);
});
test('both recalled bodies damage multiple people on the way, including allies and the owner',()=>{
 const {w,f,p}=scene('chair');assert.ok(J.place(w,f));const q=w.prop(w.stickyPairs[0].b);p.x=4720;q.x=5490;f.x=4790;f.spawnInv=0;f.inv=0;
 const people=[f];for(const [seat,team,x] of [[1,1,4860],[2,0,4930],[3,1,5400],[4,1,5330]]){const d=w.addFighter({seat,team,char:'dummy'});Object.assign(d,{x,y:0,room:w.roomAt(x,-25),state:'stand',grounded:true,spawnInv:0,inv:0});people.push(d);}
 const initial=people.map(d=>d.hp);assert.ok(J.choose(w,f,B.up));
 for(let i=0;i<120&&w.stickyPairs.length;i++)grip(w,0);
 for(let i=0;i<people.length;i++)assert.ok(people[i].hp<initial[i],`seat ${people[i].seat} should be hit`);
 assert.equal(w.stickyPairs.length,0);
});

test('selector draws only attached colors, preserves directional positions and hides pending and recalled notes',()=>{
 const f={char:'janny',stickyHeld:J.hold,stickyDisplay:(1<<0)|(1<<5)|(1<<(2+8))};
 const w={stickyReplica:true};const labels=[];let saves=0;
 const stack=[];let x=0,y=0;
 const ctx=new Proxy({save(){stack.push([x,y]);saves++},restore(){[x,y]=stack.pop();saves--},translate(a,b){x+=a;y+=b},fillText(t,a,b){labels.push([t,a+x,b+y])}},{get(o,k){return o[k]??(()=>{})}});
 J.wheel(ctx,w,f,100,100);
 const keys=labels.filter(l=>J.labels.includes(l[0]));assert.deepEqual(keys.map(l=>l[0]),['W','SA']);assert.equal(keys[0][1],100);assert.equal(keys[0][2],49);assert.ok(keys[1][1]<100&&keys[1][2]>100);assert.equal(saves,0);
 labels.length=0;f.stickyDisplay=1<<8;J.wheel(ctx,w,f,100,100);assert.deepEqual(labels,[]);
 f.stickyDisplay=255;f.stickyHeld=0;J.wheel(ctx,w,f,100,100);assert.deepEqual(labels,[]);
});

test('soft targeting favors facing and supports explicit up and left overrides',()=>{
  const {w,f,p}=scene();p.x=f.x+120;
  const behind=w.addProp('book',f.x-30,-24),above=w.addProp('ball',f.x+8,-120);
  assert.equal(J.target(w,f),p);assert.equal(J.target(w,f,B.left),behind);assert.equal(J.target(w,f,B.up),above);
  assert.ok(J.throwNote(w,f,B.up));const n=w.props.find(p=>p.kind==='stickyNote');assert.equal(n.guide,above.id);assert.ok(n.vy<0);
});
test('contact placement skips flight and keeps velocity',()=>{
  const {w,f,p}=scene();p.x=f.x+25;f.vx=5;const v=f.vx;
  assert.ok(J.throwNote(w,f));assert.equal(w.stickyPairs.length,1);assert.equal(w.props.filter(q=>q.kind==='stickyNote').length,0);assert.equal(f.vx,v);
});
test('guide follows moving target and preserves original color',()=>{
  const {w,f,p}=scene('ball');p.x=f.x+145;p.y=-50;
  assert.ok(J.throwNote(w,f));const n=w.props.find(p=>p.kind==='stickyNote');assert.equal(n.guide,p.id);
  p.y=-95;const before=n.vy;J.flight(w,n);assert.ok(n.vy<before);
  assert.equal(n.variant,'0');
});
test('release confirms selection, diagonal survives key release, neutral hold recalls latest',()=>{
 const {w,f,p}=scene();assert.ok(J.place(w,f));const p2=w.addProp('chair',5250,0);assert.ok(J.place(w,f,p2));const q=w.stickyPairs[1];
 for(let i=0;i<J.hold;i++)J.input(w,f,B.ability);
 J.input(w,f,B.ability|B.up);J.input(w,f,B.ability|B.up|B.right);J.input(w,f,B.ability|B.up);
 assert.equal(q.recall,false);assert.equal(J.selectedSlot(w,f),1);J.input(w,f,0);assert.equal(q.recall,true);
 const p3=w.addProp('chair',5400,0);assert.ok(J.place(w,f,p3));const newest=w.stickyPairs.at(-1);for(let i=0;i<J.hold;i++)J.input(w,f,B.ability);
 assert.equal(J.selectedSlot(w,f),newest.slot);J.input(w,f,0);assert.equal(newest.recall,true);assert.equal(w.stickyPairs[0].recall,false);
});
test('tracker collects both twins with same color, removes on recall, excludes other owners',()=>{
 require('../docs/js/item-markers.js');const {w,f,p}=scene();assert.ok(J.place(w,f));const d=w.addFighter({seat:1,team:1,char:'janny'});
 const items=FT.ItemMarkers.collect(w,f).filter(t=>t.icon==='sticky');assert.equal(items.length,2);assert.ok(items.every(t=>t.color===J.colors[0]&&t.kind==='chair'));assert.equal(new Set(items.map(t=>t.key)).size,2);
 assert.equal(J.tracks(w,d).length,0);assert.equal(FT.ItemMarkers.collect(w,d).filter(t=>t.icon==='sticky').length,0);
 assert.equal(FT.ItemMarkers.layout(items,{x:0,y:-250},1,800,450).length,2);
 J.choose(w,f,B.up);assert.equal(J.tracks(w,f).length,0);
});


test('Q copy and E tap recall choose the marked target, not latest pair',()=>{
 const {w,f,p}=scene('chair');tap(w);const a=w.stickyPairs[0];const p2=w.addProp('chair',5400,0);assert.ok(J.place(w,f,p2));const b=w.stickyPairs[1];
 f.x=p.x-45;f.face=1;w.prop(a.b).x+=110;w.prop(b.b).x+=110;
 grip(w,B.ability);assert.equal(f.stickyPreview?.slot,a.slot);grip(w,0);
 assert.ok(a.recall);assert.equal(b.recall,false);assert.equal(w.events.filter(e=>e.t==='stickyRecall').length,2);
});
test('empty E never copies, holding Q previews without opening the recall wheel',()=>{
 const {w,f}=scene();grip(w,B.ability);grip(w,0);assert.equal(w.stickyPairs.length,0);assert.equal(w.props.length,1);
 for(let i=0;i<J.hold+3;i++)grip(w,B.taunt);assert.equal(f.stickyMode,1);assert.ok(f.stickyPreview);assert.equal(w.stickyPairs.length,0);grip(w,0);assert.equal(w.stickyPairs.length,1);
});

test('embodied note fan reaches directional positions even when hold counter saturates, and reopens after release',()=>{
 const prior=FT.Embodied;FT.Embodied={active:()=>true,reduced:()=>false};
 try{
 const f={char:'janny',stickyHeld:J.hold,stickyDisplay:1|32,stickyMode:2};
 const w={stickyReplica:true,tick:100};let x=0,y=0,labels=[],stack=[];
 const ctx=new Proxy({save(){stack.push([x,y]);},restore(){[x,y]=stack.pop();},translate(a,b){x+=a;y+=b},fillText(t,a,b){labels.push([t,a+x,b+y])}},{get(o,k){return o[k]??(()=>{})}});
 const top=()=>{labels=[];J.wheel(ctx,w,f,100,100);return labels.find(l=>l[0]==='W')?.[2];};
 const first=top();w.tick=112;const last=top();assert.ok(first>last+20);assert.equal(last,49);assert.equal(f.stickyHeld,J.hold);
 f.stickyHeld=0;w.tick++;assert.equal(top(),undefined);f.stickyHeld=J.hold;w.tick++;assert.equal(top(),first);
 assert.equal(stack.length,0);
 }finally{FT.Embodied=prior;}
});


test('sticky paper remains airborne beyond its former 100-tick lifetime and frees the slot on landing',()=>{
  const {w,f,p}=scene();p.dead=true;
  // Isolate a long unobstructed ballistic throw, without campus walls/ceilings.
  w.blockers=()=>[];w.plats=()=>[{x0:0,x1:FT.campus.TOTAL,y0:0,y1:0}];w.surfaceY=()=>0;
  assert.ok(J.throwNote(w,f,B.up|B.right));const note=w.props.find(q=>q.kind==='stickyNote');
  assert.equal(note.life,0);assert.equal(note.guide,0);
  const initialX=note.x;
  for(let i=0;i<105;i++){J.flight(w,note);assert.ok(!note.dead,`note expired at ${i}`);}
  assert.ok(note.x>initialX+1200);assert.ok(note.y<0);assert.equal(J.display(w,f),256);
  for(let i=0;i<100&&!note.dead;i++)J.flight(w,note);
  assert.ok(note.dead);assert.equal(J.display(w,f),0);
});
test('untimed notes still clean up after leaving the world or losing their owner',()=>{
  const {w,f,p}=scene();p.dead=true;
  assert.ok(J.throwNote(w,f,B.up));let note=w.props.find(q=>q.kind==='stickyNote');
  note.x=FT.campus.TOTAL+61;J.flight(w,note);assert.ok(note.dead);assert.equal(J.display(w,f),0);
  assert.ok(J.throwNote(w,f,B.up));note=w.props.find(q=>q.kind==='stickyNote'&&!q.dead);
  w.fighters=[];J.flight(w,note);assert.ok(note.dead);
});
