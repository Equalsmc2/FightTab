const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
for(const x of ['canary-art','hair-physics','char-reforged','canary-anim','flag-cloth','render'])require('../docs/js/'+x+'.js');
const renderer=(intense=true)=>Object.assign(Object.create(FT.Renderer.prototype),{fx:[],settings:{intense,shake:1},cam:{room:1,shake:0},impact:0});
test('all authored attack arcs trace the correct limb and mirror, even if the smear tick is skipped',()=>{
 for(const [move,m] of Object.entries(FT.fighters.canary.moves)){
  const a={},r=renderer(),f={id:1,x:1900,y:0,face:1,room:1,state:'attack',move,sf:m.s,grounded:!m.air};
  r.attackTrail(f,a,{pose:FT.CanaryAnim.celFor(f,{}).pose},1/60);assert.equal(r.fx.length,1,move);const p=r.fx[0];assert.equal(p.kind,'attackRibbon');assert.ok(p.points.every(x=>x.every(Number.isFinite)));assert.equal(p.points.length,13);
  r.attackTrail(f,a,{pose:FT.CanaryAnim.celFor(f,{}).pose},1/60);assert.equal(r.fx.length,1,move+' no duplicate');
  const ff={...f,face:-1},rr=renderer();rr.attackTrail(ff,{}, {pose:FT.CanaryAnim.celFor(ff,{}).pose},1/60);const mir=rr.fx[0];assert.equal(mir.limb,p.limb);for(let i=0;i<13;i++){assert.ok(Math.abs(mir.points[i][0]+p.points[i][0]-2*Math.round(f.x/1.5)*1.5)<1e-6);assert.equal(mir.points[i][1],p.points[i][1]);}
 }
});
test('trails freeze with owner, age with elapsed time, and respect low effects',()=>{
 const f={id:1,x:1900,y:0,face:1,room:1,state:'attack',move:'5H',sf:12},a={},r=renderer(false);r.attackTrail(f,a,{pose:{}},1/60);const p=r.fx[0];assert.equal(p.r,2.4);assert.equal(p.life,5);const w={stops:[],fighter:()=>f};f.hitstop=3;r.drawFx({},w,.05,()=>false);assert.equal(p.life,5);f.hitstop=0;f.frozen=true;r.drawFx({},w,.05,()=>false);assert.equal(p.life,5);f.frozen=false;r.drawFx({},w,.05,()=>false,true);assert.equal(p.life,5);r.drawFx({},w,1/60,()=>false);r.drawFx({},w,1/60,()=>false);assert.equal(p.life,4);
});
test('impact tiers and materials have distinct particles; reduced effects keeps impact readability',()=>{
 for(const [mat,kind] of [['metal','metalSpark'],['brass','metalSpark'],['wood','splinter'],['glass','glassShard'],['plastic','materialChip']]){const r=renderer();r.consume([{t:'strikeprop',x:0,y:0,room:1,mat,lvl:2,dir:1}]);assert.ok(r.fx.some(p=>p.kind===kind),mat);}
 const hi=renderer(),lo=renderer(false),e={t:'hit',x:0,y:0,room:1,lvl:3,dmg:10,angle:-1};hi.consume([e]);lo.consume([e]);assert.ok(hi.fx.some(p=>p.kind==='impactProngs'));assert.ok(!lo.fx.some(p=>p.kind==='impactProngs'));assert.ok(lo.fx.some(p=>p.kind==='hitCore'));assert.ok(hi.fx.length>lo.fx.length);
});
test('grounded trombone spins on low attacks; collision rejection and owner retrieval stay intact',()=>{
 const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0}),x=1900;Object.assign(f,{x,y:0,face:1,room:w.roomAt(x,-30),state:'stand',grounded:true});const p=w.addProp('trombone',x+45,0,{grounded:true,instrumentOwner:f.id});f.tromb=p.id;FT.Fighter.startAttack(w,f,'6L');f.sf=FT.fighters.canary.moves['6L'].hit[0].f0;FT.Fighter.resolveHits(w);assert.ok(f.hitIds.includes(-p.id));for(let i=0;i<4;i++)w.updateProp(p);assert.ok(p.ang>.7);assert.ok(p.y<=0);const q=w.addProp('trombone',2200,0,{vy:-2,av:.24});w.instrumentFits=()=>false;w.updateProp(q);assert.equal(q.ang,0);assert.equal(q.av,0);
});

test('all 39 moving attack ribbons track interpolated root and live limb, then detach and fade on recovery',()=>{
 const A=FT.CanaryAnim,R=FT.CharReforged;
 for(const [move,m] of Object.entries(FT.fighters.canary.moves))for(const face of [1,-1]){
   const r=renderer(),a={},f={id:1,x:1900,y:m.air?-180:0,face,room:1,state:'attack',move,sf:m.s-1,grounded:!m.air,vx:face*6,vy:m.air?-3:0};
   let prev;
   for(let sf=m.s-1;sf<=m.s+m.a;sf++){
     f.sf=sf;f.x+=6*face;if(m.air)f.y-=3;
     const pose=A.pose(f,{});r.attackTrail(f,a,{pose},1/60);
     assert.equal(r.fx.length,1,move);const ribbon=r.fx[0],tip=R.attackTip(f,pose,ribbon.limb);
     assert.equal(ribbon.x,f.x,move+' root');assert.equal(ribbon.y,f.y-40);assert.ok(Math.hypot(ribbon.points.at(-1)[0]-tip[0],ribbon.points.at(-1)[1]-tip[1])<.0001,move+' tip');
     if(prev)assert.equal(ribbon,prev);prev=ribbon;
   }
   const ended=prev.points.map(p=>p.slice());f.sf++;f.x+=20*face;r.attackTrail(f,a,{pose:A.pose(f,{})},1/60);assert.deepEqual(prev.points,ended,move+' no recovery drag');
   f.state='air';r.attackTrail(f,a,{pose:A.pose(f,{})},1/60);assert.equal(a.trailAttack,null);
 }
});
test('special trails follow the live hand; crossing rooms does not relocate the old ribbon',()=>{
 const A=FT.CanaryAnim,R=FT.CharReforged;
 for(const [state,special,air] of [['led','led',false],['led','led',true],['toss','trombone',false],['lasso','net',false]]){
  const r=renderer(),a={},f={id:1,x:1900,y:air?-180:0,face:1,room:1,state,grounded:!air,ledAir:air,sf:FT.fighters.canary.specials[special].s-1};
  let pose=A.pose(f,{});r.attackTrail(f,a,{pose},1/60);assert.equal(r.fx.length,1,state);const p=r.fx[0];f.x+=18;f.y-=6;f.sf++;pose=A.pose(f,{});r.attackTrail(f,a,{pose},1/60);assert.equal(p.x,f.x);assert.deepEqual(p.points.at(-1),R.attackTip(f,pose,p.limb));
  const old=p.points.map(q=>q.slice());f.room=2;f.x+=120;r.attackTrail(f,a,{pose},1/60);assert.equal(r.fx.length,2);assert.deepEqual(p.points,old);assert.equal(r.fx[1].room,2);
 }
});
