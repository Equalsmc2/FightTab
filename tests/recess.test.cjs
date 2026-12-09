const test=require('node:test');
const assert=require('node:assert/strict');
const FT=require('./load.cjs');
const noop=()=>{};
FT.PixKit={};
for(const file of ['hub-world','hub','slime','recess','noncannon'])require('../docs/js/'+file+'.js');
const B=FT.util.B;
function room(char='canary'){
  FT.Renderer=class{};
  FT.Input={clear:noop};FT.UI={clearStack:noop,show:noop};
  FT.Audio={resetEffects:noop,music:noop,urgency:noop,fx:{ready:()=>false}};
  const g=FT.Game={endNet:noop,settings:{char,school:0},cv:{},renderPacer:{reset:noop},local(){return this.world.fighters[0];}};
  FT.NonCannon.enter();
  const r=g.hub.recess,w=r.world;
  function step(bits=0){g.world.step({0:FT.Hub.filter(bits,g.world,g.local())});FT.NonCannon.afterStep(g.world);}
  function enter(){step(B.pass);for(let i=0;i<20;i++)step();return FT.Recess.actor(r);}
  return {g,r,w,step,enter};
}
test('depth uses a deliberate idle edge and crosses continuously without arming a sphere',()=>{
  const {g,r,w,step}=room();
  assert.equal(g.world.props.length,0);assert.equal(w.props.length,1);
  step(B.pass|B.guard);assert.equal(r.target,0);
  for(let i=0;i<50;i++)step();
  step(B.pass);assert.ok(r.depth>0&&r.depth<1);
  for(let i=0;i<24;i++)step(B.pass);
  assert.equal(r.depth,1);const a=FT.Recess.actor(r);
  a.x=FT.NonCannon.targets[2].x-54;
  step(B.light);for(let i=0;i<40;i++)step();
  assert.equal(g.hub.pending,null);
  step(B.pass);for(let i=0;i<24;i++)step();assert.equal(r.depth,0);assert.equal(w.fighters.length,0);
});
test('a strike cannot hit a blob at the other end of the playground',()=>{
  const {w,g,step,enter}=room(),a=enter(),p=w.props[0];
  Object.assign(a,{x:FT.NonCannon.playRight-14,face:1});Object.assign(p,{x:210,y:-15,grounded:false});
  step(B.light);for(let i=0;i<22;i++)step();
  assert.equal(FT.NonCannon.slimeState(p).hits,0);assert.equal(g.hub.pending,null);
});
test('Harrison wraps through the playground seam without cycling fighter or dropping his bank',()=>{
  const {w,step,enter,g}=room('dummy'),a=enter();a.x=FT.NonCannon.playRight+2;a.vx=24;a.woodBank=21;step(B.right);
  assert.equal(w.fighters[0],a);assert.ok(a.x>=FT.NonCannon.wrapX(FT.NonCannon.playRight+2));assert.ok(a.x<260);assert.ok(a.vx>20);assert.ok(a.woodBank>0);assert.equal(g.local().char,'dummy');
});
test('playground freeze and the shared blob stay out of menu physics and duplication',()=>{
  const {g,w,enter,step}=room(),a=enter(),j=w.addFighter({seat:1,team:1,char:'janny'}),p=w.props[0];
  assert.equal(FT.Janny.place(w,j,p),true);const chair=w.addProp('chair',j.x,0);
  assert.equal(FT.Janny.place(w,j,chair),true);
  w.beginStop(a,'full',60);w.step({});g.world.step({});
  assert.ok(j.frozen);assert.equal(g.local().frozen,false);assert.equal(g.world.stops.length,0);assert.equal(g.world.stickyPairs.length,0);
  FT.Fighter.ko(w,a,j);assert.notEqual(a.state,'ko');assert.equal(j.stats.kos,0);
});
test('thrown blob only contacts a fighter when physically close and spends its hit once',()=>{
  const {w,enter}=room(),a=enter(),p=w.props[0];Object.assign(a,{x:203,y:0});Object.assign(p,{x:FT.NonCannon.playRight-5,y:-12,vx:12,vy:0,owner:0,team:-1,armed:20});
  assert.equal(w.propContact(p),false);p.x=a.x;assert.equal(w.propContact(p),true);assert.equal(w.propContact(p),false);
});
test('ball twins have independent counts and native recall leaves one original',()=>{
  const {w,g,enter}=room('janny'),j=enter(),p=w.props[0];j.x=p.x-24;
  assert.ok(FT.Janny.place(w,j,p));const pair=w.stickyPairs[0],copy=w.prop(pair.b);
  assert.equal(p.note,copy.note);assert.equal(copy.kind,'slime');assert.notEqual(copy.id,p.id);
  const original=FT.NonCannon.slimeState(p),twin=FT.NonCannon.slimeState(copy);
  FT.Slime.count(twin,12,0);assert.equal(original.n,0);assert.equal(twin.n,1);
  assert.ok(FT.Janny.choose(w,j,B.up));
  for(let i=0;i<100&&w.stickyPairs.length;i++){w.step({});FT.NonCannon.stepPlaySlime(w,g.hub,j);}
  assert.equal(w.stickyPairs.length,0);assert.deepEqual(w.props.filter(p=>p.kind==='slime').map(p=>p.id),[p.id]);
});
test('Janny can pair a live bulb in Recess and retains its current fuse',()=>{
  const {w,enter}=room('janny'),j=enter();
  const bulb=w.addProp('led',750,0,{life:70,ledFuse:21,ledFuseTick:12});
  assert.ok(FT.Janny.place(w,j,bulb));const twin=w.prop(w.stickyPairs[0].b);
  assert.equal(twin.ledFuse,21);assert.equal(twin.life,70);
});
test('a copied climbing net is a native climb surface and recalls to one net',()=>{
  const {w,enter}=room('janny'),j=enter();
  const n={id:w.nextId++,owner:j.id,team:0,room:0,life:800,hp:3,maxHp:3,age:10,escaped:[],x0:710,x1:760,y0:-120,y1:-20};
  w.nets.push(n);j.x=680;
  const target=FT.Janny.target(w,j,B.right);
  assert.equal(target.kind,'net');assert.ok(FT.Janny.place(w,j,target));assert.equal(w.nets.length,2);
  assert.ok(FT.Janny.choose(w,j,B.up));for(let i=0;i<200&&w.stickyPairs.length;i++)w.step({});
  assert.equal(w.stickyPairs.length,0);assert.equal(w.nets.length,1);assert.equal(w.nets[0].id,n.id);
});

test('a recovered fighter with stale hitstun can return, repeatedly, without leaking foreground actors',()=>{
  const {g,r,w,step,enter}=room();
  for(let i=0;i<35;i++){
    const a=enter();assert.ok(a);a.hs=19; // stand() intentionally retains the last hit duration
    step(B.pass);for(let j=0;j<24;j++)step();
    assert.equal(r.depth,0);assert.equal(r.target,0);assert.equal(w.fighters.length,0);assert.equal(g.hub.pending,null);
  }
  assert.equal(r.history.length,24);assert.equal(r.steps.size,0);assert.equal(g.hub.waves.length,16);
});
test('foreground jump, land and slime contact map exactly to the authored near floor',()=>{
  const {g,r,w,step,enter}=room(),a=enter(),s=g.hub;
  const {FOCAL,EYE,pf}=FT.NonCannon.layout;
  const p=FT.NonCannon.floorPoint(800,1),k=pf(p.z);
  assert.ok(Math.abs((p.x-600)*k-200)<1e-8);
  assert.ok(Math.abs(EYE*k-(EYE*.35))<1e-8);
  step(B.jump);assert.ok(s.waves.some(v=>v.amp>0&&v.z>0));
  for(const v of s.waves)v.amp=0;
  FT.NonCannon.playEvents(s,w,[{t:'land',id:a.id,x:800,power:8},{t:'recessSlime',x:800,amp:.8}]);
  assert.equal(s.waves.filter(v=>v.amp>0&&Math.abs(v.z-p.z)<1e-8).length,2);
});
test('ceiling collision never ends the juggling streak, and counter phases stay bounded',()=>{
  const {w,g,enter}=room(),a=enter(),p=w.props[0],st=FT.NonCannon.slimeState(p);
  Object.assign(p,{y:-310,vy:1,grounded:false});st.lastVy=-9;st.n=4;
  FT.NonCannon.stepPlaySlime(w,g.hub,a);assert.equal(st.n,4);
  st.hitTick=100;assert.equal(FT.Slime.display(st,98).pulse,1);
  st.n=0;st.final=4;st.endTick=100;assert.equal(FT.Slime.display(st,98).ended,0);
});
test('guest snapshot event queue retains fresh events across coalesced snapshots once',()=>{
  const {g,r,w}=room();g.ncApplyWorld=(world,packet)=>{world.tick=packet.k;world.events=packet.e;};
  FT.Recess.receive(g.hub,{world:{k:10,e:[{_eid:1,t:'jump'}]},shapes:[]});
  FT.Recess.receive(g.hub,{world:{k:16,e:[{_eid:1,t:'jump'},{_eid:2,t:'land'}]},shapes:[]});
  assert.deepEqual(r.incoming.map(e=>e._eid),[1,2]);assert.equal(r.seen,2);
});

test('native host snapshot carries independent streaks, authoritative hitstun, and current body IDs to a guest',()=>{
  global.addEventListener=()=>{};global.location={search:''};global.localStorage={getItem:()=>null,setItem:()=>{}};
  require('../docs/js/main.js');const native=FT.Game;
  const {g,w,enter}=room('janny'),j=enter(),p=w.props[0];g.ncWorldSnapshot=native.ncWorldSnapshot;g.ncApplyWorld=native.ncApplyWorld;
  j.x=p.x-24;assert.ok(FT.Janny.place(w,j,p));const copy=w.prop(w.stickyPairs[0].b);
  FT.NonCannon.slimeState(p).n=7;FT.NonCannon.slimeState(copy).n=12;j.hs=19;
  const first=JSON.parse(JSON.stringify(FT.Recess.snapshot(g.hub)));
  const guest=room('janny');guest.g.ncApplyWorld=native.ncApplyWorld;
  // applySnap refers to the original Game singleton; its local fighter is not a Recess actor.
  native.world=guest.g.world;native.locals=[{seat:0}];
  FT.Recess.receive(guest.g.hub,first);
  assert.equal(FT.Recess.actor(guest.r).hs,19);
  assert.deepEqual(guest.w.props.filter(p=>p.kind==='slime').map(p=>FT.NonCannon.slimeState(p).n),[7,12]);
  assert.equal(guest.w.tick,first.world.k);
  const st=FT.NonCannon.slimeState(guest.w.prop(copy.id));assert.equal(FT.Slime.display(st,guest.w.tick).text,'12');
});

test('a newly launched ball does not falsely land on the same native strike tick',()=>{
 const st=FT.Slime.create();st.lastVy=8;FT.Slime.count(st,20,0);
 const p={x:600,y:0,w:36,h:36,grounded:false,vx:0,vy:-8};assert.equal(FT.Slime.step(st,p,20),null);assert.equal(st.n,1);
});

test('B during an airborne recovery queues a safe return rather than losing the input',()=>{
 const {r,w,enter,step}=room(),a=enter();step(B.jump);for(let i=0;i<12&&a.grounded;i++)step();assert.equal(a.grounded,false);
 step();step(B.pass);assert.equal(r.target,0);assert.equal(r.exitPending,true);assert.equal(r.depth,1);
 for(let i=0;i<180;i++)step();assert.equal(r.depth,0);assert.equal(w.fighters.length,0);
});

test('counter bitmap changes only when glyph or crossfade changes, not when shading changes',()=>{
 const prior=global.document,draws=[];global.document={createElement(){const ctx={setTransform(){},clearRect(){},fillText(t){draws.push(t)}};return {width:0,height:0,getContext:()=>ctx};}};
 try{const st=FT.Slime.create();st.n=12;st.hitTick=10;
  const a=FT.Slime.display(st,10);FT.Slime.numberCanvas(a);const n=draws.length;
  FT.Slime.numberCanvas({...a,pulse:0,ended:.8});assert.equal(draws.length,n);
  FT.Slime.numberCanvas({...a,text:'7'});assert.ok(draws.length>n);
 }finally{global.document=prior;}
});
test('the far end of the playground supports native movement and falling props',()=>{
 const {w,step,enter}=room('dummy'),a=enter();a.x=FT.NonCannon.playRight-500;a.y=0;a.grounded=true;
 const start=a.x;for(let i=0;i<25;i++)step(B.right);
 assert.ok(a.x>start&&a.x<FT.NonCannon.playRight);assert.ok(a.grounded);assert.equal(a.y,0);
 const p=w.props[0];Object.assign(p,{x:start+150,y:-20,vy:0,grounded:false});for(let i=0;i<60;i++)step();assert.ok(p.x>start&&p.x<FT.NonCannon.playRight);assert.ok(p.y<1);
});

test('playground portals retain carried bodies and prop momentum on both sides',()=>{
 const {w,enter,g}=room('dummy'),a=enter(),N=FT.NonCannon;
 const p=w.addProp('chair',N.playRight+10,-40,{vx:12,vy:-2}),q=w.addProp('ball',N.left-7,-10,{vx:-13,vy:-4});
 Object.assign(a,{x:N.playRight+5,vx:11,vy:-2});const b=w.addFighter({seat:1,team:1,char:'janny'});b.x=a.x+16;b.heldBy=a.id;a.carry={type:'fighter',id:b.id};
 assert.ok(N.containFighter(w,a));assert.equal(a.x,N.left+5);assert.equal(b.x,a.x+16);assert.equal(a.vx,11);assert.equal(a.char,'dummy');
 assert.equal(N.containProps(w,g.hub),2);assert.equal(p.x,N.left+10);assert.equal(q.x,N.playRight-7);assert.equal(p.vx,12);assert.equal(q.vx,-13);
 a.x=N.playRight;assert.equal(N.containFighter(w,a),false);assert.equal(a.x,N.playRight);
});
