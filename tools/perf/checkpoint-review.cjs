'use strict';
const fs=require('fs'),path=require('path'),os=require('os');
const {chromium}=require('playwright');
const [mode,rootArg,outArg,scenario='golden-moving']=process.argv.slice(2),root=path.resolve(rootArg),out=path.resolve(outArg);
const harness=path.resolve(__dirname,'../../docs/js/perf-intelligence.js');
async function main(){
 const browser=await chromium.launch({args:['--enable-precise-memory-info','--js-flags=--expose-gc']});
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(({diagnostics})=>{window.realClock=performance.now.bind(performance);window.FT_PERF={mode:'virtual',diagnostics};},{diagnostics:mode==='diagnostics'});
 await page.route('http://fighttab.local/**',route=>{const rel=decodeURIComponent(new URL(route.request().url()).pathname.slice(1));const file=rel==='js/perf-intelligence.js'?harness:rel==='js/perf-diagnostics.js'?path.resolve(__dirname,'../../docs/js/perf-diagnostics.js'):path.join(root,'docs',rel);return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404,body:''});});
 await page.goto('http://fighttab.local/index.html');await page.waitForFunction('!!FT.Game?.cv');
 const environment=await page.evaluate(()=>({userAgent:navigator.userAgent,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio}));environment.cpu=os.cpus()[0].model;environment.os=os.release();
 if(mode==='temporal'){const r=await page.evaluate(()=>FT.Perf.temporalAudit());fs.writeFileSync(out,JSON.stringify({environment,...r,errors},null,2));await browser.close();return;}
 if(mode==='scenario'){
  const r=await page.evaluate(n=>FT.Perf.runVirtual(n,{keepCosts:true}),scenario);fs.writeFileSync(out,JSON.stringify({environment,...r,errors},null,2));console.log(scenario,r.stats);await browser.close();return;
 }
 await page.evaluate(({scenario,cap})=>{
  const G=FT.Game;G.settings.shake=0;G.settings.renderCap=cap;G.settings.supernaturalGPU=false;
  FT.Perf.setup(scenario.includes('split')?'split-8':'idle-8',{seed:1822});const w=G.world;
  w.props=[];w.nets=[];w.cushions=[];
  w.fighters.forEach((f,i)=>Object.assign(f,{x:1640+i*60,y:0,room:w.roomAt(1640+i*60,-30),state:'stand',sf:0,grounded:true,vx:0,vy:0,spawnInv:0,inv:0,stopCharge:0}));
  for(const bot of Object.values(G.bots))bot.think=()=>0;
  FT.Input.bits=ctrl=>ctrl==='kb1'&&scenario.includes('moving')&&w.tick>=110&&w.tick<190?FT.util.B.right:0;
  window.step=()=>{const v=FT.Perf.virtual();v.t+=1000/60+1e-6;v.queue.splice(0).forEach(cb=>cb(v.t));};
  for(let i=0;i<35;i++)step();
 },{scenario,cap:scenario.includes('cap30')?'30':'display'});
 let cdp;if(mode==='profile'){cdp=await page.context().newCDPSession(page);await cdp.send('Profiler.enable');await cdp.send('Profiler.start');}
 if(mode==='diagnostics')await page.evaluate(n=>FT.Perf2.start({scenario:n,seed:1822}),scenario);
 const r=await page.evaluate(({hash,diagnostics,scenario})=>{
  const w=FT.Game.world,f=w.fighters[0],groups={ordinary:[],entry:[],hold:[],release:[]},hashes=[],states=[],memory=[],snaps=[];
  let backgrounds=0;const bg=FT.Supernatural.background;FT.Supernatural.background=function(...args){backgrounds++;return bg.apply(this,args);};
  for(let i=0;i<350;i++){
   if(i===5)w.beginStop(f,'full',160,true);
   const phase=w.roomEntering(f.room)?'entry':w.roomResuming(f.room)?'release':w.stops.length?'hold':'ordinary';
   const t=realClock();step();groups[phase].push(realClock()-t);
   if(hash){hashes.push(FT.Perf.canvasHash());states.push([w.tick,...w.fighters.map(f=>[f.state,f.sf,f.x,f.y,f.hp,f.frozen]),w.stops.map(s=>[s.start,s.t,s.entryUntil]),w.resumeRooms]);}
   if(i%30===0)memory.push({tick:w.tick,heap:performance.memory?.usedJSHeapSize});
   if(hash&&[10,30,85,145,240,270,345].includes(i))snaps.push({at:i,phase,png:FT.Game.cv.toDataURL()});
  }
  FT.Supernatural.background=bg;
  return {stats:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,FT.Perf.stats(v)])),hashes,states,memory,backgrounds,snaps,diagnostics:diagnostics?FT.Perf2.stop():undefined};
 },{hash:mode==='parity',diagnostics:mode==='diagnostics',scenario});
 if(cdp){const {profile}=await cdp.send('Profiler.stop');fs.writeFileSync(out+'.cpuprofile',JSON.stringify(profile));}
 if(r.snaps.length){fs.mkdirSync(out+'-shots',{recursive:true});for(const s of r.snaps)fs.writeFileSync(path.join(out+'-shots',s.at+'-'+s.phase+'.png'),Buffer.from(s.png.split(',')[1],'base64'));}delete r.snaps;
 fs.writeFileSync(out,JSON.stringify({environment,scenario,...r,errors},null,2));console.log(scenario,r.stats,'backgrounds',r.backgrounds,'errors',errors);
 await browser.close();
}
main().catch(e=>{console.error(e);process.exitCode=1;});
