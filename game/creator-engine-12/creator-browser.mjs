// Run with Node 22+ and a local Chromium executable. The test saves only in a temporary project.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {cp, mkdtemp, readFile, rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
const root=fileURLToPath(new URL('../../',import.meta.url));
const temp=await mkdtemp(path.join(os.tmpdir(),'fighttab-creator-'));
const serverDir=path.join(temp,'game');
const children=[];
const errors=[];
async function until(action,label){
  for(let i=0;i<150;i++){const result=await action();if(result)return result;await delay(100);}
  throw Error('Timed out waiting for '+label);
}
function launch(cmd,args,opts={}){const p=spawn(cmd,args,{windowsHide:true,...opts});children.push(p);return p;}
let socket;
try {
  const chrome=process.env.CHROME_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(existsSync);
  assert.ok(chrome,'Set CHROME_PATH to a Chromium executable');
  await cp(root,serverDir,{recursive:true});
  const server=launch(process.execPath,['tools/serve.mjs','--creator','--port','0'],{cwd:serverDir});
  let output='';server.stdout.on('data',d=>output+=d);
  const address=await until(()=>output.match(/http:\/\/(?:localhost|127\.0\.0\.1):\d+/)?.[0],'creator server');
  const profile=path.join(temp,'profile');
  const browser=launch(chrome,['--headless=new','--disable-gpu','--no-first-run','--disable-extensions','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
  let launchError='';browser.stderr.on('data',part=>launchError+=part);
  const port=await until(()=>{if(browser.exitCode!==null)throw Error('Chromium exited '+browser.exitCode+' '+launchError.slice(-1000));return readFile(path.join(profile,'DevToolsActivePort'),'utf8').then(v=>v.split(/\s/)[0]).catch(()=>null)},'Chromium');
  const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl); await once(socket,'open');
  const pending=new Map();let n=0,loads=0;
  socket.addEventListener('message',e=>{
    const m=JSON.parse(e.data);
    if(m.method==='Page.loadEventFired')loads++;
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
    if(m.id&&pending.has(m.id)){const [ok,no]=pending.get(m.id);pending.delete(m.id);m.error?no(Error(m.error.message)):ok(m.result);}
  });
  const cmd=(method,params={})=>new Promise((ok,no)=>{pending.set(++n,[ok,no]);socket.send(JSON.stringify({id:n,method,params}));});
  const js=async expression=>{const r=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value;};
  const click=async selector=>{await until(()=>js('!!document.querySelector('+JSON.stringify(selector)+')'),selector);await js('document.querySelector('+JSON.stringify(selector)+').click()');};
  const button=a=>click('[data-a="'+a+'"]');
  await cmd('Runtime.enable');await cmd('Page.enable');await cmd('Page.bringToFront');await cmd('Emulation.setDeviceMetricsOverride',{width:1400,height:800,deviceScaleFactor:1,mobile:false});
  await cmd('Page.navigate',{url:address+'/?creator=1'});
  await click('[data-tab="poses"]');await click('[data-pchar="canary"]');if(await js('!!document.querySelector(\'[data-a=\"ppractice\"]\')'))await button('ppractice');await click('[data-pmove="5M"]');
  await click('[data-key-id="0"]');await click('[data-a="pinsert"][data-gap="1"]');
  for(let i=0;i<4;i++)await button('pduplicate');
  const p='anim.canaryExtra.5M.e1_4.pose.lean';
  const inp='.ce-row[data-path="'+p+'"] input[type=number]';
  assert.ok(await js('!!document.querySelector('+JSON.stringify(inp)+')'));
  await js('(()=>{const x=document.querySelector('+JSON.stringify(inp)+');x.value=37;x.dispatchEvent(new Event("input",{bubbles:true}));x.dispatchEvent(new Event("change",{bubbles:true}));})()');
  const get=()=>js('FT.Tuning.get('+JSON.stringify(p)+')');
  assert.equal(await get(),37);
  await button('pcopy');await click('[data-key-id="e1"]');await button('pmark');await click('[data-key-id="e1_1"]');await button('pmark');await button('ppaste');
  const group=()=>js('["e1","e1_1"].map(k=>FT.Tuning.get("anim.canaryExtra.5M."+k+".pose.lean"))');
  assert.deepEqual(await group(),[37,37]);await button('undo');assert.notDeepEqual(await group(),[37,37]);await button('redo');assert.deepEqual(await group(),[37,37]);
  await button('ab');assert.notEqual(await get(),37);await button('ab');assert.equal(await get(),37);
  await button('ptry');assert.equal(await js('FT.Game.world.fighters[0].move'),'5M');
  // New per-move structure controls, on both native shared and kinetic tracks.
  for(const [ch,id,region,value] of [['janny','5L','r',41],['dummy','5H','w',43]]){
    await click('[data-pchar="'+ch+'"]');if(await js('!!document.querySelector(\'[data-a="ppractice"]\')'))await button('ppractice');await click('[data-pmove="'+id+'"]');
    await click('[data-a="pactionadd"][data-region="'+region+'"]');
    const path='anim.actionExtra.'+ch+'.'+id+'.'+region+'0.pose.lean',selector='.ce-row[data-path="'+path+'"] input[type=number]';
    await until(()=>js('!!document.querySelector('+JSON.stringify(selector)+')'),selector);
    await js('(()=>{const x=document.querySelector('+JSON.stringify(selector)+');x.value='+value+';x.dispatchEvent(new Event("input",{bubbles:true}));x.dispatchEvent(new Event("change",{bubbles:true}));})()');
    const get=()=>js('FT.Tuning.get('+JSON.stringify(path)+')');assert.equal(await get(),value);
    await button('pactiondup');await until(()=>js('!!document.querySelector(\'[data-key-id="'+region+'1"]\')'),'duplicated key');
    assert.equal(await js('FT.Tuning.get("anim.actionExtra.'+ch+'.'+id+'.'+region+'1.pose.lean")'),value);
    await button('pactionremove');await until(()=>js('!document.querySelector(\'[data-key-id="'+region+'1"]\')'),'removed key');await button('undo');await until(()=>js('!!document.querySelector(\'[data-key-id="'+region+'1"]\')'),'restored key');
    await button('ab');await until(()=>js('!document.querySelector(\'[data-key-id="'+region+'0"]\')'),'A original structure');await button('ab');await until(()=>js('!!document.querySelector(\'[data-key-id="'+region+'0"]\')'),'B edited structure');
  }
  // Actions tab: shared pose library on the real renderer (cycle frame, slider, copy/paste, leave clears preview).
  await click('[data-tab="actions"]');await click('[data-agroup="RUN_CYCLE"]');await click('[data-aframe="3"]');
  const lp='anim.lib.RUN_CYCLE.3.lean',lsel='.ce-row[data-path="'+lp+'"] input[type=number]';
  await until(()=>js('!!document.querySelector('+JSON.stringify(lsel)+')'),lsel);
  const shot=()=>js('(()=>{const c=FT.drawFighter(null,FT.Game.world.fighters[0],{anim:{},externalSmear:true}).sprite.cv,d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i++)h=(h*31+d[i])|0;return h;})()');
  await delay(300);const before=await shot();
  assert.equal(await js('FT.CanaryAnim.pose(FT.Game.world.fighters[0],{}).y'),await js('FT.CanaryAnim.POSE_LIBRARY.RUN_CYCLE[3].y'));
  await js('(()=>{const x=document.querySelector('+JSON.stringify(lsel)+');x.value=48;x.dispatchEvent(new Event("input",{bubbles:true}));x.dispatchEvent(new Event("change",{bubbles:true}));})()');
  assert.equal(await js('FT.CanaryAnim.pose(FT.Game.world.fighters[0],{}).lean'),48);
  await delay(300);assert.notEqual(await shot(),before,'edited library pose must change the rendered frame');
  await button('acopy');await click('[data-aframe="4"]');await button('apaste');assert.equal(await js('FT.Tuning.get("anim.lib.RUN_CYCLE.4.lean")'),48);
  await button('undo');assert.notEqual(await js('FT.Tuning.get("anim.lib.RUN_CYCLE.4.lean")'),48);
  await button('aback');await click('[data-agroup="vent"][data-aname="CRAWL_REST"]');
  await until(()=>js('!!document.querySelector(\'.ce-row[data-path="anim.lib.vent.CRAWL_REST.reach.na.0"]\')'),'vent reach row');
  await click('[data-tab="poses"]');assert.notEqual(await js('FT.CanaryAnim.pose(FT.Game.world.fighters[0],{}).lean'),48);
  // Look tab: a palette colour edit reaches the sprite; Assets tab renders thumbnails.
  await click('[data-tab="look"]');await click('[data-lchar="dummy"]');
  const lookPath='look.harrison.northfield.T',csel='.ce-row[data-path="'+lookPath+'"] input[type=color]';
  await until(()=>js('!!document.querySelector('+JSON.stringify(csel)+')'),'look colour row');
  const before2=await shot();
  await js('(()=>{const x=document.querySelector('+JSON.stringify(csel)+');x.value="#2e8b57";x.dispatchEvent(new Event("input",{bubbles:true}));})()');
  assert.equal(await js('FT.MaleArt.palettes.northfield.T'),'#2e8b57');
  if(await js('FT.Game.world.fighters[0].char==="dummy"&&(FT.Game.world.fighters[0].uniform??0)===0'))assert.notEqual(await shot(),before2,'colour edit must change the sprite');
  await click('[data-tab="assets"]');await until(()=>js('!!document.querySelector("canvas[data-thumb=trashcan]")'),'asset thumbnails');
  assert.ok(await js('(()=>{const c=document.querySelector("canvas[data-thumb=trashcan]"),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;return d.some((v,i)=>i%4===3&&v>0);})()'),'thumbnail drawn');
  // World tab: select a platform, raise it; the mirrored twin and the running match follow.
  await click('[data-tab="world"]');
  const pi=await js('FT.CampusSet.match.plats.findIndex(q=>q.kind==="trophy")'),py=await js('FT.CampusSet.match.plats['+pi+'].y0');
  await js('FT.Creator.select({type:"plat",id:'+pi+',ref:FT.CampusSet.match.plats['+pi+']})');
  const gsel='.ce-row[data-path="plat.match.'+pi+'.y0"] input[type=number]';
  await until(()=>js('!!document.querySelector('+JSON.stringify(gsel)+')'),'platform row');
  await js('(()=>{const x=document.querySelector('+JSON.stringify(gsel)+');x.value='+(py-60)+';x.dispatchEvent(new Event("input",{bubbles:true}));})()');
  assert.equal(await js('FT.Game.world.staticPlats['+pi+'].y0'),py-60);
  assert.ok(await js('Object.keys(FT.Creator.state.exp).filter(p=>p.startsWith("plat.match.")).length===2'),'twin platform edited');
  // Physics tab: object gravity edit and the drop test bench.
  await click('[data-tab="physics"]');
  const gsel2='.ce-row[data-path="physics.gravity"] input[type=number]';
  await until(()=>js('!!document.querySelector('+JSON.stringify(gsel2)+')'),'physics row');
  await js('(()=>{const x=document.querySelector('+JSON.stringify(gsel2)+');x.value=0.45;x.dispatchEvent(new Event("input",{bubbles:true}));})()');
  assert.equal(await js('FT.PHYS.gravity'),0.45);
  await button('tdrop');assert.equal(await js('FT.Game.world.props.filter(p=>p.editorTest).length'),1);
  await button('tclear');assert.equal(await js('FT.Game.world.props.filter(p=>p.editorTest).length'),0);
  // VFX Workshop: select an event, preview it on the live renderer, scale its particles.
  await click('[data-tab="vfx"]');
  await js('document.querySelectorAll(".ce-body details").forEach(d=>d.open=true)');
  await click('[data-vfxsel="shatter"]');
  const vsel='.ce-row[data-path="effects.shatter.amount"] input[type=number]';
  await until(()=>js('!!document.querySelector('+JSON.stringify(vsel)+')'),'vfx row');
  await js('FT.Game.renderers[0].fx.length=0');await click('[data-vfxplay="shatter"]');
  const vfx1=await js('FT.Game.renderers[0].fx.length');assert.ok(vfx1>0,'preview drew particles');
  await js('(()=>{const x=document.querySelector('+JSON.stringify(vsel)+');x.value=3;x.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await js('FT.Game.renderers[0].fx.length=0');await click('[data-vfxplay="shatter"]');
  assert.ok(await js('FT.Game.renderers[0].fx.length')>vfx1*2,'amount x3 multiplies particles');
  // Audio Workshop: event preview through the real dispatcher, sound selection, variation and project mix.
  await click('[data-tab="sounds"]');
  await js('document.querySelectorAll(".ce-body details").forEach(d=>d.open=true)');
  await click('[data-sndplay="block"]');
  const audioState=await js('FT.Audio.status().state');
  if(audioState==='running')await until(()=>js('FT.Audio.heard.some(h=>h.key==="block")'),'block heard');
  await click('[data-snd="block"]');
  const vsel2='.ce-row[data-path="sound.block.vary"] input[type=number]';
  await until(()=>js('!!document.querySelector('+JSON.stringify(vsel2)+')'),'sound vary row');
  await js('(()=>{const x=document.querySelector('+JSON.stringify(vsel2)+');x.value=0;x.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await js('(()=>{const x=document.querySelector(\'.ce-row[data-path="audiomix.sfx"] input[type=number]\');x.value=0.8;x.dispatchEvent(new Event("input",{bubbles:true}));})()');
  assert.equal(await js('FT.SoundTuning.block.vary'),0);assert.equal(await js('FT.AudioMix.sfx'),0.8);
  // Rules (visual scripting): add the Lifesteal example, test it on the live fighter, change its amount.
  await click('[data-tab="rules"]');
  await click('[data-a="rulerecipe"][data-i="0"]');
  await until(()=>js('!!document.querySelector(\'.ce-rule[data-rule="r1"]\')'),'rule card');
  assert.equal(await js('FT.Script.RULES.r1.on'),1);
  await js('(()=>{const x=document.querySelector(\'[data-rp="script.r1.amt"]\');x.value=4;x.dispatchEvent(new Event("change",{bubbles:true}));})()');
  assert.equal(await js('FT.Script.RULES.r1.amt'),4);
  await js('(()=>{const f=FT.Game.world.fighters.find(q=>q.id===FT.Game.me?.()?.id)||FT.Game.world.fighters[0];f.hp=40;})()');
  await click('[data-a="ruletest"][data-id="r1"]');
  assert.ok(await js('FT.Script.fired.r1?.n>=1'),'rule fired');
  // Abilities: shared special table edit and the custom-power shortcut.
  await click('[data-tab="abilities"]');
  const asel='.ce-row[data-path="fighters.canary.specials.counter.w"] input[type=number]';
  await until(()=>js('!!document.querySelector('+JSON.stringify(asel)+')'),'ability row');
  await js('(()=>{const x=document.querySelector('+JSON.stringify(asel)+');x.value=15;x.dispatchEvent(new Event("input",{bubbles:true}));})()');
  assert.equal(await js('FT.fighters.dummy.specials.counter.w'),15);
  // Integration sweep: every tab renders without page errors, and one value per tuning root goes through
  // set, A/B, Changes, undo and redo exactly; everything is undone again before saving.
  for(const t of await js('[...new Set([...document.querySelectorAll("[data-tab]")].map(b=>b.dataset.tab))]')){
    const before=errors.length;await click('[data-tab="'+t+'"]');
    assert.ok(await js('document.querySelector(".ce-body").textContent.trim().length>0'),'tab '+t+' empty');assert.equal(errors.length,before,'errors on tab '+t);
  }
  const roots=['fighters.dummy.jump','anim.lib.RUN_CYCLE.2.lean','look.harrison.suncrest.T','plat.match.3.y0','physics.slide','material.glass','breakable.floor','effects.hit.amount','sound.parry.gain','audiomix.music','script.r9.on','fighters.canary.specials.led.dmg','props.book.mass','doors.hp'];
  const sweep=await js(`(()=>{const C=FT.Creator,T=FT.Tuning,ps=${JSON.stringify(roots)},d=ps.map(q=>T.get(q)),v=ps.map((q,i)=>q.startsWith('look.')?0x123456:q.startsWith('script.')?1:+(d[i]*1.1+1).toFixed(3));
    const now=()=>ps.map(q=>T.get(q)),same=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-6),n0=C.state.undo.length;
    ps.forEach((q,i)=>C.setExp(q,v[i]));const r={set:same(now(),v)};
    return {...r,d,v,n:C.state.undo.length-n0};})()`);
  assert.ok(sweep.set,'all roots set');assert.equal(sweep.n,roots.length,'one undo step per root');
  await button('ab');assert.ok(await js(`(${JSON.stringify(roots)}).every(q=>{const C=FT.Creator.state,want=q in C.saved.values?C.saved.values[q]:FT.Tuning.original(q);return Math.abs(FT.Tuning.get(q)-want)<1e-6;})`),'view A = saved or code values');
  await button('ab');
  await click('[data-tab="changes"]');assert.ok(await js(`(${JSON.stringify(roots)}).every(q=>document.querySelector('[data-a="goto"][data-p="'+q+'"]'))`),'Changes lists every root');
  for(const q of roots){await click('[data-tab="changes"]');await click('[data-a="goto"][data-p="'+q+'"]');assert.ok(await js(`!!document.querySelector('.ce-row[data-path="${q}"], [data-rp="${q}"]')`),'Open '+q);}
  for(const _ of roots)await button('undo');
  assert.ok(await js(`(${JSON.stringify(roots)}).every((q,i)=>Math.abs(FT.Tuning.get(q)-${JSON.stringify(sweep.d)}[i])<1e-6)`),'undo restores every root');
  for(const _ of roots)await button('redo');
  assert.ok(await js(`(${JSON.stringify(roots)}).every((q,i)=>Math.abs(FT.Tuning.get(q)-${JSON.stringify(sweep.v)}[i])<1e-6)`),'redo reapplies every root');
  for(const _ of roots)await button('undo');
  await button('save');const file=path.join(serverDir,'docs','data','tuning.js');
  await until(async()=>(await readFile(file,'utf8')).includes(p),'persisted tuning');
  const oldLoads=loads;await cmd('Page.reload',{ignoreCache:true});await until(()=>loads>oldLoads,'new document');await until(()=>js('globalThis.FT?.Tuning?.get('+JSON.stringify(p)+')===37'),'fresh runtime');
  assert.deepEqual(await group(),[37,37]);assert.equal(await js('FT.Tuning.get("anim.actionExtra.janny.5L.r0.pose.lean")'),41);assert.equal(await js('FT.Tuning.get("anim.actionExtra.dummy.5H.w0.pose.lean")'),43);assert.equal(await js('FT.Tuning.get("anim.lib.RUN_CYCLE.3.lean")'),48);assert.equal(await js('FT.CampusSet.match.plats[FT.CampusSet.match.plats.findIndex(q=>q.kind==="trophy")].y0'),-210);assert.equal(await js('FT.PHYS.gravity'),0.45);assert.equal(await js('FT.VFXTuning.shatter.amount'),3);assert.equal(await js('FT.AudioMix.sfx'),0.8);assert.equal(await js('FT.Script.RULES.r1.on'),1);assert.equal(await js('FT.Script.RULES.r1.amt'),4);assert.equal(await js('FT.fighters.canary.specials.counter.w'),15);assert.equal(await js('FT.SoundTuning.block.vary'),0);assert.equal(await js('FT.MaleArt.palettes.northfield.T'),'#2e8b57');assert.deepEqual(errors,[]);
  console.log('PASS: real Chromium practice, five added keys, duplicate, copy, multi-paste, undo/redo, A/B, attack, Actions tab library pose edit on the live renderer, Look colour edit, Assets thumbnails, World platform edit with mirrored twin, Physics gravity + drop test bench, VFX Workshop preview + particle multiplier, Audio Workshop event preview + variation + project mix, Rules example rule added, edited and test-fired, Abilities shared special edit, integration sweep (every tab, 14 roots through set/A-B/Changes/Open/undo/redo), disk save, fresh reload. No uncaught page errors.');
}catch(error){console.error('Page errors:',errors);throw error;}finally{
  socket?.close();
  for(const child of children.reverse())if(child.exitCode===null){const exited=once(child,'exit');child.kill();await Promise.race([exited,delay(3000)]);}
  await rm(temp,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
