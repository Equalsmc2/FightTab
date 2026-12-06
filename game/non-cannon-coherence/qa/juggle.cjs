const root='/tmp/m159/FightTab/';const FT=require(root+'tests/load.cjs');
require(root+'docs/js/hub-world.js');const noop=()=>{};FT.PixKit={};require(root+'docs/js/hub.js');require(root+'docs/js/slime.js');require(root+'docs/js/noncannon.js');
const B=FT.util.B;
function setup(char){const G=FT.Game={endNet:noop,settings:{char,school:0},cv:{},renderPacer:{reset:noop},local(){return this.world.fighters[0]}};
 FT.Renderer=class{};FT.Input={clear:noop};FT.UI={clearStack:noop,show:noop};const cues=[];FT.Audio={resetEffects:noop,music:noop,urgency:noop,fx:{ready:()=>false},interfaceSound:(...a)=>cues.push(a)};
 FT.NonCannon.enter();G.cues=cues;return G;}
const step=(G,bits)=>{G.world.step({0:bits});FT.NonCannon.afterStep(G.world);};
for(const char of ['canary','dummy','janny']){
  const G=setup(char),w=G.world,f=G.local(),p=w.props.find(q=>q.kind==='slime'),st=()=>G.hub.slimes.get(p.id);
  f.x=p.x-30;f.face=1;for(let i=0;i<20;i++)step(G,0);
  let best=0,ends=0,log=[];let prevN=0;
  for(let t=0;t<1500;t++){
    const dx=p.x-f.x,by=p.y-18;let bits=0;
    const busy=f.state==='attack',reach=Math.abs(dx)<40&&Math.sign(dx)===f.face;
    if(!reach||busy)bits|=Math.abs(dx)>14?(dx>0?B.right:B.left):0;
    if(!busy&&reach){
      if(f.grounded&&by>-75&&by<0)bits|=B.light;
      else if(f.grounded&&by<=-75&&by>-220&&p.vy>-1)bits|=B.jump;
      else if(!f.grounded&&Math.abs(by-(f.y-40))<45)bits|=B.light;
    }
    step(G,bits);const s=st();if(s){best=Math.max(best,s.n);if(s.n===0&&prevN>0){ends++;log.push(prevN);}prevN=s.n;}
    if(!Number.isFinite(p.x)||!Number.isFinite(p.y))throw Error('nan');
  }
  const s=st();let lim=0;for(let i=0;i<5;i++)lim+=Math.hypot(s.a[i],s.b[i]);
  console.log(char,'best streak',best,'streaks',ends,'lengths',log.slice(0,14).join(','),'hits',s.hits,'pending',G.hub.pending,'shape',lim.toFixed(3));
  FT.Hub.leave();FT.CampusSet.use('match');
}
