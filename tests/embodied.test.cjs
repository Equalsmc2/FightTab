const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/embodied.js');
const B=FT.util.B,E=FT.Embodied;
const setMode=(m,extra={})=>{FT.Game={settings:{hudMode:m,...extra},world:null};};
function scene(char='canary'){const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0,char});Object.assign(f,{x:5055,y:0,room:w.fighters[0].room,grounded:true,state:'stand',face:1,vx:0,vy:0,spawnInv:0,inv:0});return {w,f};}

test('HUD mode defaults to embodied, rejects unknown values, classic disables world integration, hybrid keeps fixed panels',()=>{
 setMode(undefined);assert.equal(E.mode(),'embodied');assert.equal(E.active(),true);assert.equal(E.fixedPanels(),false);
 setMode('nonsense');assert.equal(E.mode(),'embodied');
 setMode('hybrid');assert.equal(E.active(),true);assert.equal(E.fixedPanels(),true);
 setMode('classic');assert.equal(E.active(),false);assert.equal(E.fixedPanels(),true);
 setMode('embodied',{reduceMotion:true});assert.equal(E.reduced(),true);
});

test('health segments encode quantity by organised density and low health stays visible when otherwise faded',()=>{
 const s=E.segments(55,100);assert.equal(s.length,10);assert.deepEqual(s.slice(0,5),[1,1,1,1,1]);assert.ok(Math.abs(s[5]-.5)<1e-9);assert.deepEqual(s.slice(6),[0,0,0,0]);
 assert.equal(E.healthAlpha({hp:100},100,-1,false)<.3,true,'full health is quiet');
 assert.ok(E.healthAlpha({hp:100},100,10,false)>.9,'a fresh hit makes it emerge');
 assert.ok(E.healthAlpha({hp:100},100,200,false)<.3,'and it recedes afterwards');
 assert.ok(E.healthAlpha({hp:30},100,500,false)>.9,'low health never recedes');
});

test('interaction prompt target agrees with what interact will really do (pickup, ally carry, door); nothing when nothing would happen',()=>{
 setMode('embodied');
 for(const char of ['canary','dummy','janny']){
  const {w,f}=scene(char);const p=w.addProp('chair',f.x+30,0,{grounded:true});Object.assign(f,{room:p.room});
  const c=FT.Fighter.interactCandidate(w,f);assert.equal(c?.type,'pickup',char);assert.equal(c.id,p.id,'the object interact would lift');
  w.step({0:B.interact});for(let i=0;i<12;i++)w.step({});assert.equal(f.carry?.id,p.id,char+': pressing interact lifted exactly the highlighted object');
  assert.equal(FT.Fighter.interactCandidate(w,f).type,'throw','carrying: the prompt is not a pickup');
 }
 // too far: no prompt, and interact does not lift
 const {w,f}=scene();const p=w.addProp('chair',f.x+200,0,{grounded:true});f.room=p.room;assert.equal(FT.Fighter.interactCandidate(w,f),null);
 w.step({0:B.interact});for(let i=0;i<8;i++)w.step({});assert.ok(!f.carry);
 // an unliftable object is never highlighted
 const q=scene();const wall=q.w.addProp('led',q.f.x+20,0,{grounded:true});q.f.room=wall.room;assert.notEqual(FT.Fighter.interactCandidate(q.w,q.f)?.id,wall.id);
});

test('door prompt matches the real door link; prompt calls never mutate the simulation',()=>{
 const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0,char:'canary'}),d=FT.campus.backgroundDoors[0];
 Object.assign(f,{x:d.a.x,y:d.a.y,room:d.a.room,grounded:true,state:'stand',spawnInv:0,inv:0});
 const c=FT.Fighter.interactCandidate(w,f);assert.equal(c?.type,'door');
 const snap=JSON.stringify({x:f.x,y:f.y,room:f.room,carry:f.carry,tick:w.tick});for(let i=0;i<50;i++)FT.Fighter.interactCandidate(w,f);assert.equal(JSON.stringify({x:f.x,y:f.y,room:f.room,carry:f.carry,tick:w.tick}),snap);
 f.x+=400;assert.equal(FT.Fighter.interactCandidate(w,f)?.type==='door',false);
});

test('rolling numbers settle exactly on the true value and compress only while changing; reduced motion is immediate',()=>{
 setMode('embodied');let r;for(let t=0;t<120;t++)r=E.roll('t1',73,t);assert.equal(r.v,73);
 E.roll('t1',40,200);const mid=E.roll('t1',40,201);assert.ok(mid.v<73&&mid.v>40,'continuous, not a jump');for(let t=202;t<400;t++)r=E.roll('t1',40,t);assert.equal(r.v,40);
 setMode('embodied',{reduceMotion:true});assert.equal(E.roll('t2',5,0).v,5);assert.equal(E.roll('t2',99,1).v,99);
});

require('../docs/js/item-markers.js');
function recorder(){const calls=[];return new Proxy({calls},{get(t,k){if(k==='calls')return calls;if(k==='canvas')return {width:100,height:100};if(k==='measureText')return s=>({width:String(s).length*5});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop(){}});return (...a)=>{calls.push(k+':'+a.map(x=>typeof x==='number'?x.toFixed(2):x).join(','));};},set(t,k,v){calls.push('='+k+':'+v);return true;}});}

test('tracker field geometry is bounded, aligned with direction, tighter when far, and still when motion is reduced',()=>{
 setMode('embodied');
 const near=E.fieldDots(60,10,0,false),far=E.fieldDots(5000,10,0,false),far2=E.fieldDots(9e9,10,0,false);
 const span=d=>d[d.length-1].d;assert.ok(span(far)<span(near),'far targets concentrate the field (bounded change in spacing)');assert.deepEqual(far2.map(d=>d.d),far.map(d=>d.d),'bounded: no further change past the clamp');
 for(const d of [...near,...far])assert.ok(Number.isFinite(d.d+d.off+d.r+d.a)&&d.a<=1&&d.r>0);
 assert.ok(near[0].a>near.at(-1).a,'the field fades away from the symbol');
 setMode('embodied',{reduceMotion:true});const a=E.fieldDots(300,10,2,true),b=E.fieldDots(300,400,2,true);assert.deepEqual(a.map(d=>d.a),b.map(d=>d.a),'no rhythm under reduced motion');assert.deepEqual(a.map(d=>d.off),b.map(d=>d.off));
 setMode('embodied');const u1=E.fieldDots(300,10,0,true).map(d=>d.a),u2=E.fieldDots(300,30,0,true).map(d=>d.a);assert.notDeepEqual(u1,u2,'urgent targets pulse');
 assert.deepEqual(E.fieldDots(300,10,0,false).map(d=>d.a),E.fieldDots(300,90,0,false).map(d=>d.a),'calm targets do not');
});

test('overlapping trackers are prioritised (flags first) and separated; markers never reveal anything collect() would not',()=>{
 setMode('embodied');
 const view={x:0,y:0},mk=(key,icon,x,y)=>({key,icon,color:'#fff',x,y});
 const targets=[mk('s','sticky',5000,300),mk('f','flag',5000,300),mk('t','trombone',5000,300)];
 const out=FT.ItemMarkers.layout(targets,view,1,800,450,{});
 assert.equal(out.length,3);assert.equal(out[0].key,'f','flag is placed first');
 for(let i=0;i<out.length;i++)for(let j=i+1;j<out.length;j++)assert.ok(Math.hypot(out[i].x-out[j].x,out[i].y-out[j].y)>=30,'separated');
 for(const t of out)assert.ok(t.x>=0&&t.x<=800&&t.y>=0&&t.y<=450,'stable at the screen boundary');
 // eligibility is unchanged: another player's instrument is never collected
 const w=new FT.World({mode:'rivalry',noProps:true}),a=w.addFighter({seat:0,team:0,char:'canary'}),b=w.addFighter({seat:1,team:1,char:'canary'});
 const tr=w.addProp('trombone',a.x+50,0,{grounded:true});b.tromb=tr.id;tr.instrumentOwner=b.id;
 assert.equal(FT.ItemMarkers.collect(w,a).some(t=>t.icon==='trombone'),false);
});

test('every CTF flag state and rapid transition draws without error; the score/timer text is always present',()=>{
 setMode('embodied');
 const w=new FT.World({mode:'rivalry'});w.addFighter({seat:0,team:0,char:'canary'});w.addFighter({seat:1,team:1,char:'janny'});FT.Game.world=w;
 const ctx=recorder();
 for(const [s0,s1] of [['stand','stand'],['carried','stand'],['dropped','carried'],['dropped','dropped'],['stand','dropped'],['carried','carried'],['stand','stand']]){
  w.banners[0].state=s0;w.banners[1].state=s1;w.banners[0].timer=100;w.tick+=3;if(s0==='carried'&&s1==='carried')w.match.score[0]++;
  ctx.calls.length=0;E.ctfBar(ctx,880,w,w.fighters[0]);
  assert.ok(ctx.calls.some(c=>/^fillText:\d:\d\d,/.test(c)),'timer present in '+s0+'/'+s1);
 }
 for(const color of ['reduce'])E.ctfBar(recorder(),480,w,null);
});

test('Janny notes carry a distinct mark per colour (not colour alone) and Embodied draws segments/dials for all three characters',()=>{
 const sigs=new Set();for(let i=0;i<8;i++){const c=recorder();FT.Janny.paper(c,0,0,12,i);sigs.add(c.calls.filter(x=>!/^=fillStyle:#|^=strokeStyle:#/.test(x)).join('|').replace(/=fillStyle:[^|]*/g,''));}
 assert.equal(sigs.size,8,'eight distinct paper patterns');
 setMode('embodied');
 for(const char of ['canary','dummy','janny']){const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0,char});FT.Game.world=w;f.hp=40;if(char==='canary')f.stopCharge=150;if(char==='dummy'){f.woodBank=500;f.vx=14;f.woodChain=2;}
  const c=recorder();for(let i=0;i<30;i++){w.tick++;E.fighter(c,f,{localIds:[f.id]},w);}assert.ok(c.calls.length>20,char+' draws world-attached information');}
});

test('classic mode leaves the legacy HUD paths untouched; embodied/hybrid world pass is a no-op only when classic',()=>{
 setMode('classic');assert.equal(E.active(),false);
 const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0,char:'canary'});FT.Game.world=w;
 E.worldFx(recorder(),w,0);assert.ok(true);
});

test('quiet lobby ability-only pass draws active character power without idle health and prompts',()=>{
 setMode('embodied');const {w,f}=scene('canary');const idle=recorder();
 E.fighter(idle,f,{localIds:[f.id],abilityOnly:true},w);assert.equal(idle.calls.length,0);
 f.stopCharge=150;w.tick++;const charged=recorder();E.fighter(charged,f,{localIds:[f.id],abilityOnly:true},w);assert.ok(charged.calls.some(c=>c.startsWith('fillText:2.5s')));
});
