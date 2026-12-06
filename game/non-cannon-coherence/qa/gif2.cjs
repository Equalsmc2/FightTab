const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:4194/');await p.waitForTimeout(2500);
await p.evaluate(()=>{FT.NonCannonGL.setTier(0);FT.NonCannonGL.setQuality(1);FT.Game.paused=true;const G=FT.Game,w=G.world,f=G.local(),B=FT.util.B;G.hub.hitTick=G.hub.t+1e9;
 const pr=w.props.find(q=>q.kind==='slime');Object.assign(pr,{x:600});f.x=560;f.face=1;
 const st=()=>FT.NonCannon.slimeState(pr);let strikes=0,cool=0,press=0,bits=0;
 const moves=[B.light,B.light,B.light,B.light,B.light,B.light];
 window.__tick=()=>{bits=0;const s=st();
  if(cool>0)cool--;
  else if(strikes<moves.length&&(strikes===0||(!pr.grounded&&pr.vy>0&&pr.y>-70&&pr.y<-20))){f.face=pr.x>600?-1:1;f.x=pr.x-f.face*27;f.vx=0;f.state='stand';f.sf=0;bits=moves[strikes];strikes++;cool=12;}
  w.step({0:bits});FT.NonCannon.afterStep(w);return [st().n,strikes,pr.grounded,st().final];};
 for(let i=0;i<20;i++){w.step({0:0});FT.NonCannon.afterStep(w);}});
let frame=0,done=-1,log=[];
for(let t=0;t<900;t++){const [n,k,g,fin]=await p.evaluate(()=>__tick());log.push(n);
 if(done<0&&n===0&&t>30)done=t;
 if(done>=0&&t>done+100)break;
 if(t%2===0){await p.evaluate(()=>FT.NonCannon.draw(FT.Game.world,FT.Game.renderers[0]));await p.screenshot({path:__dirname+'/gif/f'+String(frame++).padStart(4,'0')+'.png',clip:{x:200,y:140,width:560,height:330}});}}
console.log('frames',frame,'max',Math.max(...log),'done',done,errs);await b.close();})();
