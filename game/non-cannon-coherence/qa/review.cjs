// Directional review captures: real page, real world steps, real input bits; crops follow the bubble.
const {chromium}=require('playwright');
(async()=>{const port=process.argv[2],tag=process.argv[3],dir=__dirname+'/shots/';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(`http://localhost:${port}/`+(process.argv[4]||''));await p.waitForTimeout(2500);
await p.evaluate(()=>{FT.NonCannonGL.setTier(0);FT.NonCannonGL.setQuality(1);FT.Game.paused=true;
  window.__step=(n,first=0,bits=0)=>{const G=FT.Game,w=G.world;for(let i=0;i<n;i++){w.step({0:i===0?first:bits});FT.NonCannon.afterStep(w);}};
  window.__setup=(o)=>{const G=FT.Game,w=G.world,f=G.local(),s=w.props.find(q=>q.kind==='slime');if(o.char&&f.char!==o.char){G.settings.char=o.char;FT.NonCannon.enter();G.paused=true;return __setup(o);}
    const S=G.world.props.find(q=>q.kind==='slime');Object.assign(S,{x:o.bx??650,y:o.by??0,vx:0,vy:0,grounded:(o.by??0)===0,av:0,carrier:0});Object.assign(G.local(),{x:o.fx,y:o.fy??0,vx:0,vy:0,face:o.face,grounded:(o.fy??0)===0,state:(o.fy??0)===0?'stand':'air',sf:0,carry:null});
    G.hub.hitTick=G.hub.t+1e9;G.hub.pending=null;const st=FT.NonCannon.slimeState(S);st.a.fill(0);st.b.fill(0);st.va.fill(0);st.vb.fill(0);st.n=o.n||0;st.endTick=-1e9;st.energy=0;};});
const shot=async(name,pad=95)=>{const r=await p.evaluate(()=>{FT.NonCannon.draw(FT.Game.world,FT.Game.renderers[0]);const s=FT.Game.world.props.find(q=>q.kind==='slime'),f=FT.Game.local(),cam=FT.NonCannon.layout.cameraFrame(innerWidth,innerHeight,f),X=x=>cam.cx+(x-600)*cam.S,Y=y=>cam.oy+y*cam.S;return {x:X(s.x),y:Y(s.y-18)};});
  await p.waitForTimeout(100);const x=Math.max(0,Math.min(1280-2*pad*1.5,r.x-pad*1.5)),y=Math.max(0,Math.min(720-2*pad,r.y-pad*1.1));
  await p.screenshot({path:dir+tag+'-'+name+'.png',clip:{x,y,width:pad*3,height:pad*2}});};
const B=await p.evaluate(()=>FT.util.B);
const run=async(name,o,first,offs)=>{await p.evaluate(o=>{__setup(o);__step(24);},o);
  const hit=await p.evaluate(([f])=>{const s=FT.Game.world.props.find(q=>q.kind==='slime'),st=FT.NonCannon.slimeState(s),h0=st.hits;__step(1,f);for(let i=0;i<40&&st.hits===h0;i++)__step(1);return st.hits>h0;},[first]);
  let t=0;for(const k of offs){await p.evaluate(n=>__step(n),k-t);t=k;await shot(name+'-'+k);}if(!hit)console.log('no hit',name);};
await p.evaluate(()=>{__setup({fx:560,face:1});__step(40);});await shot('rest');
await run('punchL',{fx:622,face:1,char:'canary'},B.light,[0,2,6]);
await run('punchR',{fx:678,face:-1},B.light,[0,2,6]);
await run('sweep',{fx:618,face:1},B.down|B.medium,[0,2,6]);
await run('upper',{fx:630,face:1,char:'dummy'},B.up|B.heavy,[0,3,14]);
// stomp: Canary in the air above the resting bubble, dive kick down
await run('stomp',{fx:640,fy:-70,face:1,char:'canary'},B.down|B.medium,[0,2,6]);
// carried overhead
await p.evaluate(B=>{__setup({fx:625,face:1});__step(10);__step(30,B.grab);},B);await shot('carry');
// a streak in flight, then its ended hold
await p.evaluate(()=>{__setup({fx:560,face:1,bx:700,by:-90,n:7});__step(2);});await shot('streak7');
await p.evaluate(()=>{const s=FT.Game.world.props.find(q=>q.kind==='slime');const st=FT.NonCannon.slimeState(s);__step(60);});await shot('ended');
await p.evaluate(()=>{__step(70);});await shot('zero');
console.log(JSON.stringify(errs));await b.close();})();
