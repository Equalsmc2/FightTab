const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/hub-world.js');const noop=()=>{};FT.PixKit={};require('../docs/js/hub.js');require('../docs/js/slime.js');require('../docs/js/noncannon.js');
const B=FT.util.B,S=FT.Slime;
function setup(char='canary'){
 const G=FT.Game={endNet:noop,settings:{char,school:0},cv:{},renderPacer:{reset:noop},local(){return this.world.fighters[0]}};
 FT.Renderer=class{};FT.Input={clear:noop};FT.UI={clearStack:noop,show:noop};G.cues=[];
 FT.Audio={resetEffects:noop,music:noop,urgency:noop,fx:{ready:()=>false},interfaceSound:(...a)=>G.cues.push(a)};
 FT.NonCannon.enter();const w=G.world,p=w.props.find(q=>q.kind==='slime');
 return {G,w,f:G.local(),p,st:()=>FT.NonCannon.slimeState(p),step:(b=0)=>{w.step({0:b});FT.NonCannon.afterStep(w);}};
}
function close(){FT.Hub.leave();FT.CampusSet.use('match');}
const span=st=>{let lo=9,hi=0;for(let i=0;i<72;i++){const r=S.radius(st,i/72*Math.PI*2);lo=Math.min(lo,r);hi=Math.max(hi,r);}return [lo,hi];};

test('the lobby holds one slime bubble and no chair; it is a native liftable, round, non-blocking, unbreakable prop',()=>{
 const {w,p}=setup();try{assert.equal(w.props.filter(q=>q.kind==='slime').length,1);assert.equal(w.props.some(q=>q.kind==='chair'),false);
  const k=FT.KINDS.slime;assert.equal(k[5],1);assert.equal(k[6],0);assert.ok(k[4]>=9999);assert.equal(Object.keys(FT.KINDS).at(-1),'slime','appended: script kind indices unchanged');
  assert.equal(p.w,36);assert.equal(FT.propSize('slime',1.3).w,36,'round: rolling never changes its footprint');}finally{close();}
});

test('soft body preserves its area and stays bounded and finite under extreme, repeated and absurd impacts',()=>{
 const st=S.create(),p={x:600,y:-80,w:36,h:36,vx:0,vy:0,grounded:false};let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let t=0;t<4000;t++){
  if(t%3===0){p.vx=(rnd()-.5)*1e6;p.vy=(rnd()-.5)*1e6;S.strike(st,p,p.x+(rnd()-.5)*40,p.y-18+(rnd()-.5)*40,['punch','kick','sweep','throw'][t%4],t);}
  if(t%7===0)S.impact(st,rnd()*7,1e9,rnd(),rnd()*2-1);
  S.step(st,p,t);
  const [lo,hi]=span(st);assert.ok(Number.isFinite(lo)&&Number.isFinite(hi));assert.ok(lo>.45&&hi<1.55,'bounded outline '+lo+' '+hi);
 }
 assert.ok(Math.abs(S.area(st)/Math.PI-1)<.03,'area preserved within 3% at maximum deformation: '+S.area(st)/Math.PI);
 p.vx=p.vy=0;p.grounded=true;p.y=0;for(let t=0;t<600;t++)S.step(st,p,4000+t);
 const [lo,hi]=span(st);assert.ok(hi-lo<.2,'recovers to a calm resting shape');assert.ok(Math.abs(S.area(st)/Math.PI-1)<.005);
});

test('deformation is directional: the struck side compresses first; uppercut, stomp and glancing contact differ',()=>{
 const at=(phi,travel=0)=>{const st=S.create();S.impact(st,phi,.3,.6,travel);const p={x:0,y:-100,vx:0,vy:0,w:36,h:36};S.step(st,p,0);S.step(st,p,1);return st;};
 const left=at(Math.PI);assert.ok(S.radius(left,Math.PI)<S.radius(left,0)-.05,'punch from the left compresses the left side');
 const under=at(Math.PI/2);assert.ok(S.radius(under,Math.PI/2)<S.radius(under,-Math.PI/2)-.05,'uppercut compresses the underside');
 const top=at(-Math.PI/2);assert.ok(S.radius(top,-Math.PI/2)<S.radius(top,Math.PI/2)-.05,'stomp flattens the top');
 const glance=at(Math.PI,1);assert.ok(Math.abs(glance.spinV)>.01,'glancing contact spins the internal colour');
 const asym=st=>Math.abs(S.radius(st,Math.PI-.6)-S.radius(st,Math.PI+.6));
 assert.ok(asym(glance)>asym(left)*3+.01,'glancing contact is asymmetric; a square hit is (nearly) symmetric about its axis');
 // speed stretches along the direction of travel; resting sags; an attack's family changes the dent width
 const fly=S.create(),q={x:0,y:-120,vx:14,vy:0,w:36,h:36};for(let t=0;t<40;t++)S.step(fly,q,t);assert.ok(S.radius(fly,0)>S.radius(fly,Math.PI/2)+.05);
 const rest=S.create(),r={x:0,y:0,vx:0,vy:0,w:36,h:36,grounded:true};for(let t=0;t<120;t++)S.step(rest,r,t);assert.ok(S.radius(rest,Math.PI/2)<S.radius(rest,-Math.PI/2));
 assert.equal(S.family('5L','stand'),'punch');assert.equal(S.family('jM','air'),'punch');assert.equal(S.family('acL4','stand'),'punch');
 const kick=FT.fighters.canary.moves.acL4.anim;assert.equal(S.family(kick,'stand'),'kick');assert.equal(S.family('5L','slide'),'sweep');assert.equal(S.family('2M','crouch'),'sweep');
});

test('each real attack contact counts once (persistent hitboxes do not duplicate) and the streak survives the air',()=>{
 for(const char of ['canary','dummy','janny']){const {f,p,st,step}=setup(char);try{
  f.x=p.x-28;f.face=1;for(let i=0;i<20;i++)step();
  for(let i=0;i<30;i++)step(i===0?B.light:0);assert.equal(st().n,1,char+': one attack, one count across all its active frames');
  assert.equal(p.grounded,false,char+': launched into the air');
  // a second real strike while it is still airborne continues the streak
  p.x=f.x+26;p.y=-30;p.vy=-1;p.vx=0;f.state='stand';f.sf=0;f.vx=0;
  for(let i=0;i<14&&st().n<2;i++)step(i===0?B.light:0);assert.equal(st().n,2,char+': airborne streak continues');
  assert.ok(st().hits>=2);
 }finally{close();}}
});

test('meaningful ground contact ends a streak once; resting contact never re-triggers; the final number holds then returns to 0',()=>{
 const {G,p,st,step}=setup();try{
  const s=st();s.n=5;p.y=-120;p.vy=0;p.vx=0;p.grounded=false;
  let ends=0,lastEnd=s.endTick;for(let i=0;i<400;i++){step();if(s.endTick!==lastEnd){ends++;lastEnd=s.endTick;}}
  assert.equal(ends,1,'one ending');assert.equal(s.n,0);assert.equal(s.final,5);
  const t=s.endTick,d0=S.display(s,t+5),d1=S.display(s,t+S.HOLD+S.FADE+2);
  assert.equal(d0.text,'5');assert.ok(d0.ended>0,'the hold shows that the streak ended');assert.equal(d1.text,'0');
  const mid=S.display(s,t+S.HOLD+S.FADE/2);assert.equal(mid.prev,'5');assert.ok(mid.mix>0&&mid.mix<1,'a smooth return to zero');
  assert.ok(G.cues.some(c=>c[0]==='off'),'a quiet SND01 cue marks the end of a streak');
  // bounces: a falling bubble that rebounds produces a single ending, not one per bounce
  s.n=0;s.endTick=-1e9;for(let i=0;i<300;i++)step();assert.equal(s.endTick,-1e9,'no ending without a streak');
 }finally{close();}
});

test('the seam carries the bubble and its streak; carrying keeps it; a throw that lands ends it',()=>{
 const {f,p,st,step}=setup();try{
  const s=st();s.n=3;Object.assign(p,{x:(FT.NonCannon.playRight-4),y:-80,vx:9,vy:-2,grounded:false});for(let i=0;i<3;i++)step();
  assert.ok(p.x>(FT.NonCannon.playRight-36)&&p.x<=(FT.NonCannon.playRight),'stayed at the right end');assert.equal(s.n,3,'streak preserved through the seam');assert.equal(st(),s,'same body state');
  Object.assign(p,{x:600,y:0,vx:0,vy:0,grounded:true});s.n=2;s.restTicks=0;f.x=574;f.face=1;f.vx=0;f.state='stand';
  // picking up from the floor is not an ending (the bubble was already resting with an active streak only in this synthetic setup)
  for(let i=0;i<20;i++)step(i===0?B.grab:0);assert.equal(f.carry?.id,p.id,'native pickup');s.n=2;
  for(let i=0;i<30;i++)step();assert.equal(s.n,2,'carried: still airborne for the streak');
  let thrown=false;for(let i=0;i<40&&!thrown;i++){step(i===0?B.light:0);thrown=!p.carrier;}assert.ok(thrown,'native throw');
  for(let i=0;i<200;i++)step();assert.equal(s.n,0);assert.equal(s.final,2,'landing ended the thrown streak');
 }finally{close();}
});

test('an attack spent on the bubble in flight cannot activate a destination; a resting bubble never blocks navigation',()=>{
 const {G,f,p,st,step}=setup();try{
  const t=FT.NonCannon.targets.find(t=>t.id==='online');
  Object.assign(f,{x:t.x-56,face:1,vx:0});Object.assign(p,{x:t.x-20,y:-10,vx:0,vy:-.5,grounded:false});
  for(let i=0;i<5;i++)step();Object.assign(p,{x:t.x-24,y:-6,vy:-.2});
  for(let i=0;i<40;i++)step(i===0?B.light:0);assert.equal(st().hits,1,'the bubble was struck');assert.equal(G.hub.pending,null,'no navigation from play');
 }finally{close();}
 const {G:G2,f:f2,p:p2,step:step2}=setup();try{
  const t=FT.NonCannon.targets.find(t=>t.id==='online');Object.assign(f2,{x:t.x-56,face:1});p2.x=t.x-28;
  for(let i=0;i<30;i++)step2();for(let i=0;i<60&&!G2.hub.pending;i++)step2(i===0?B.light:0);assert.equal(G2.hub.pending,'online','resting bubble does not block');
 }finally{close();}
});

test('stopped time freezes the body shape and stores impacts; the bubble keeps its streak and spheres only splash on true 3D contact',()=>{
 const {G,w,p,st,step}=setup();try{
  const s=st();Object.assign(p,{y:-100,grounded:false});step();p.frozen=true;const before=[...s.a];S.impact(s,0,.3,.5);const stored=[...s.va];
  w.step({0:0});p.frozen=true;FT.NonCannon.afterStep(w);assert.ok(s.va.some((v,i)=>v===stored[i]),'mode velocities wait while frozen');
  assert.ok(s.a.some((v,i)=>v!==before[i]),'the contact itself is visible');
  // depth: a sphere far behind the plane is not touched by a bubble crossing its projected disc
  p.frozen=false;const far=FT.NonCannon.targets.find(t=>t.z>=120);const o=G.hub.orbs[far.i];o.dent=o.dentV=0;
  Object.assign(p,{x:far.x,y:far.y+18,vx:0,vy:-1});step();assert.equal(o.dentV,0,'no contact through depth');
  const near=FT.NonCannon.targets.find(t=>t.z===0),on=G.hub.orbs[near.i];Object.assign(p,{x:near.x-10,y:near.y+18+20,vx:6,vy:-3});step();assert.ok(on.dent>0||on.dentV>0,'near-plane sphere splashes');assert.equal(G.hub.pending,null,'a splash never activates');
 }finally{close();}
});
