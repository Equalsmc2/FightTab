const root='/tmp/m159/FightTab/';const FT=require(root+'tests/load.cjs');
require(root+'docs/js/hub-world.js');const noop=()=>{};FT.PixKit={};require(root+'docs/js/hub.js');require(root+'docs/js/slime.js');require(root+'docs/js/noncannon.js');
const B=FT.util.B,S=FT.Slime;
for(const char of ['canary','dummy','janny']){
 const G=FT.Game={endNet:noop,settings:{char,school:0},cv:{},renderPacer:{reset:noop},local(){return this.world.fighters[0]}};
 FT.Renderer=class{};FT.Input={clear:noop};FT.UI={clearStack:noop,show:noop};FT.Audio={resetEffects:noop,music:noop,urgency:noop,fx:{ready:()=>false},interfaceSound:noop};
 FT.NonCannon.enter();const w=G.world,f=G.local(),p=w.props.find(q=>q.kind==='slime');G.hub.hitTick=G.hub.t+1e9;
 let seed=11,hiMax=0,loMin=9,maxN=0,abil=0,frozen=0,maxV=0;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const pool=[B.light,B.medium,B.heavy,B.special,B.ability,B.grab,B.jump,B.dash,B.down|B.medium,B.up|B.heavy,B.special|B.down,B.ability|B.up];
 let hold=0,bits=0;
 for(let t=0;t<6000;t++){
  if(hold--<=0){hold=2+(rnd()*10|0);const dx=p.x-f.x;bits=(Math.abs(dx)>30?(dx>0?B.right:B.left):0)|(rnd()<.5?pool[rnd()*pool.length|0]:0);}
  w.step({0:bits});FT.NonCannon.afterStep(w);
  if(f.state&&/abil|special|super/i.test(f.state))abil++;if(p.frozen)frozen++;
  const s=FT.NonCannon.slimeState(p);if(!s)continue;
  for(let i=0;i<36;i++){const r=S.radius(s,i/36*Math.PI*2);if(!Number.isFinite(r))throw Error(char+' non-finite');hiMax=Math.max(hiMax,r);loMin=Math.min(loMin,r);}
  if(!Number.isFinite(p.x+p.y+p.vx+p.vy))throw Error(char+' prop nan');maxV=Math.max(maxV,Math.hypot(p.vx,p.vy));maxN=Math.max(maxN,s.n);
 }
 const s=FT.NonCannon.slimeState(p);
 console.log(char,'ok: radius',loMin.toFixed(2),'-',hiMax.toFixed(2),'area',(S.area(s)/Math.PI).toFixed(3),'max speed',maxV.toFixed(1),'max streak',maxN,'hits',s.hits,'ability/special ticks',abil,'frozen ticks',frozen,'pending',G.hub.pending,'props',w.props.length);
 FT.Hub.leave();FT.CampusSet.use('match');}
