// Full-frame comparisons: idle, a strike on a destination (punch vs kick), lite fallback, phone.
const {chromium,devices}=require('playwright');
(async()=>{const port=process.argv[2],tag=process.argv[3],dir=__dirname+'/shots/';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errs=[];
const open=async(q='',opt={viewport:{width:1280,height:720},deviceScaleFactor:1})=>{const p=await b.newPage(opt);p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://localhost:${port}/`+q);await p.waitForTimeout(2500);
  await p.evaluate(()=>{if(FT.NonCannonGL.stats.frames){FT.NonCannonGL.setTier(0);FT.NonCannonGL.setQuality(1);}FT.Game.paused=true;window.__step=(n,first=0)=>{const w=FT.Game.world;for(let i=0;i<n;i++){w.step({0:i===0?first:0});FT.NonCannon.afterStep(w);}};});return p;};
const draw=p=>p.evaluate(()=>FT.NonCannon.draw(FT.Game.world,FT.Game.renderers[0]));
let p=await open();await p.evaluate(()=>{const f=FT.Game.local();f.x=560;__step(30);});await draw(p);await p.waitForTimeout(150);await p.screenshot({path:dir+tag+'-idle.png'});
const B=await p.evaluate(()=>FT.util.B);
for(const [name,bits] of [['punch',B.light],['kick',B.right|B.medium],['sweep',B.down|B.medium]]){
  await p.evaluate(([bits])=>{const G=FT.Game,t=FT.NonCannon.targets.find(t=>t.id==='bots'),f=G.local();G.hub.pending=null;G.hub.hitTick=-1e9;G.hub.lastSerial=null;Object.assign(f,{x:t.x-56,face:1,vx:0,state:'stand',sf:0});__step(20);
    G.hub.orbs.forEach(o=>{o.dent=o.dentV=0});__step(1,bits);for(let i=0;i<30&&!G.hub.pending;i++)__step(1);G.hub.hitTick=G.hub.t+1e9;G.hub.pending=null;__step(2);},[bits]);
  await draw(p);await p.waitForTimeout(150);await p.screenshot({path:dir+tag+'-strike-'+name+'.png',clip:{x:300,y:250,width:420,height:300}});}
await p.close();
p=await open('?ncgl=0');await p.evaluate(()=>{FT.Game.local().x=560;__step(30);const s=FT.Game.world.props.find(q=>q.kind==='slime');FT.NonCannon.slimeState(s).n=3;Object.assign(s,{y:-60,grounded:false,vy:-2});__step(2);});await draw(p);await p.waitForTimeout(150);await p.screenshot({path:dir+tag+'-lite.png'});await p.close();
p=await open('',{...devices['iPhone 13'],viewport:{width:844,height:390}});await p.evaluate(()=>{__step(20);});await draw(p);await p.waitForTimeout(200);await p.screenshot({path:dir+tag+'-phone.png'});
console.log(JSON.stringify(errs));await b.close();})();
