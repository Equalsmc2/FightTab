const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/hub-world.js');
test('campus swap hub<->match keeps the shared FT.campus object and restores match rooms',()=>{
  const C=FT.campus,n0=C.rooms.length;FT.CampusSet.use('hub');assert.equal(FT.campus,C);assert.ok(C.hub);assert.equal(C.rooms.length,17);assert.equal(C.rooms[11].theme,'home');
  FT.CampusSet.use('match');assert.equal(C.rooms.length,n0);assert.ok(!C.hub);
});
test('hub world: exterior rooms share one area and the bed spawn is inside the home',()=>{
  FT.CampusSet.use('hub');const C=FT.campus,L=FT.HubLayout;
  for(const i of [7,8,9,10,12])assert.equal(C.areaId(i),8);
  const w=new FT.World({mode:'practice',noProps:true});const f=w.addFighter({seat:0,team:0,human:true});
  f.x=f.px=(L.BED0+L.BED1)/2;f.y=f.py=L.BEDTOP;f.room=w.roomAt(f.x,f.y-30);assert.equal(f.room,11);
  for(let i=0;i<120;i++)w.step({});
  assert.ok(Math.abs(f.y-L.BEDTOP)<2,'fighter rests on the bed');assert.ok(f.x>=L.BED0-40&&f.x<=L.BED1+40);
  FT.CampusSet.use('match');
});
test('Main Street, Linden Court and the Home rooms abut east-to-west',()=>{
  FT.CampusSet.use('hub');const C=FT.campus;
  const spans=[8,9,10,11].map(i=>C.rooms[i]);for(let i=1;i<spans.length;i++)assert.equal(spans[i].x0,spans[i-1].x1,'street/court/home rooms abut');
  assert.ok(C.rooms.some(r=>r.theme==='mainstreet')&&C.rooms.some(r=>r.theme==='suburb'));
  FT.CampusSet.use('match');
});
test('house is scaled to the fighters (72 units): furniture, doors and floors stay in human proportion',()=>{
  FT.CampusSet.use('hub');const L=FT.HubLayout,C=FT.campus,h=72;
  assert.ok(L.BED1-L.BED0<=1.7*h,'bed no longer than ~1.7 fighter heights');
  assert.ok(L.DESK1-L.DESK0<=1.3*h&&L.CLOSET1-L.CLOSET0<=1.0*h&&L.NIGHT1-L.NIGHT0<=.5*h);
  assert.ok(L.HDOOR>=1.2*h&&L.HDOOR<=1.6*h,'home doors 1.2-1.6x a fighter');
  assert.ok(-L.FLOOR2>=3.0*h&&-L.FLOOR2<=3.6*h,'floor-to-floor leaves a full jump of headroom without a cavern');
  const top=p=>-p.y0;for(const p of C.plats.filter(p=>p.hub&&['bed','desk','night','sofa','counter'].includes(p.kind)))assert.ok(Math.abs(p.y0)-(p.kind==='bed'||p.kind==='desk'||p.kind==='night'?-L.FLOOR2:0)<=45,p.kind+' top is below hip height of a fighter');
  FT.CampusSet.use('match');
});
test('the actual morning clock and bell pause during Canary stop and awareness, then advance; other characters do not pause the clock',()=>{
  FT.PixKit={FONT:{}};require('../docs/js/hub.js');
  const noop=()=>{};FT.Game={endNet:noop,settings:{char:'canary'},cv:{},renderPacer:{reset:noop}};
  FT.Renderer=class{constructor(){this.cam={};}};FT.Input={clear:noop};FT.UI={show:noop};FT.Audio={resetEffects:noop,music:noop,urgency:noop,fx:{ready:()=>false}};
  try {const S=FT.Hub.enter(),w=FT.Game.world,f=w.fighters[0];S.phase='morning';S.timing=true;S.ms=59990;S.warned=true;S.alarm=false;
    w.beginStop(f,'full',5);for(let i=0;i<5;i++){w.step({});FT.Hub.afterStep(w);}assert.equal(S.ms,59990);assert.equal(S.bell,false);
    const labels=[];const ctx={save:noop,restore:noop,fillRect:noop,fillText:t=>labels.push(t),measureText:t=>({width:t.length*7})};FT.Hub.hud(ctx,800,600,w,f);assert.ok(labels.includes("CLOCK STOPPED"));
    for(let i=0;i<FT.RESUME_FRAMES-1;i++){w.step({});FT.Hub.afterStep(w);}assert.equal(S.ms,59990);assert.equal(S.bell,false);
    w.step({});FT.Hub.afterStep(w);assert.ok(S.ms>60000);assert.equal(S.bell,true);
    assert.equal(FT.morningClockPaused(w,{id:f.id,char:'janny',room:f.room}),false);
  }finally{FT.Hub.leave();FT.CampusSet.use('match');}
});
