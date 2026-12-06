// Real-browser test of the Non-Cannon lobby (Kinetic Materialism environment).
// Run with Node 22+ and a local Chromium:  node tools/qa/noncannon-browser.mjs   (CHROME_PATH picks the browser)
// It plays the real game in a temporary copy: real keyboard strikes for all three characters on all seven spheres,
// walk-throughs, one-transition-per-strike, release notes, local recommendations, environment start/stop when
// leaving and re-entering the lobby, and the Canvas 2D fallback (?ncgl=0). Nothing is sent online.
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
const temp=await mkdtemp(path.join(os.tmpdir(),'fighttab-noncannon-'));
const serverDir=path.join(temp,'game');
const children=[],errors=[],notes=[];
async function until(action,label,tries=200){for(let i=0;i<tries;i++){const r=await action();if(r)return r;await delay(100);}throw Error('Timed out waiting for '+label);}
function launch(cmd,args,opts={}){const p=spawn(cmd,args,{windowsHide:true,...opts});children.push(p);return p;}
let socket;
try{
  const chrome=process.env.CHROME_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(existsSync);
  assert.ok(chrome,'Set CHROME_PATH to a Chromium executable');
  await cp(root,serverDir,{recursive:true,filter:s=>!s.includes(path.sep+'.git')});
  const server=launch(process.execPath,['tools/serve.mjs','--port','0'],{cwd:serverDir});
  let output='';server.stdout.on('data',d=>output+=d);
  const address=await until(()=>output.match(/http:\/\/(?:localhost|127\.0\.0\.1):\d+/)?.[0],'game server');
  const profile=path.join(temp,'profile');
  // WebGL through SwiftShader where no GPU is present; the test reports which path actually ran.
  const browser=launch(chrome,['--headless=new','--no-first-run','--disable-extensions','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,720','about:blank'],{stdio:['ignore','ignore','pipe']});
  let launchError='';browser.stderr.on('data',p=>launchError+=p);
  const port=await until(()=>{if(browser.exitCode!==null)throw Error('Chromium exited '+launchError.slice(-800));return readFile(path.join(profile,'DevToolsActivePort'),'utf8').then(v=>v.split(/\s/)[0]).catch(()=>null);},'Chromium');
  const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await once(socket,'open');
  const pending=new Map();let n=0;
  socket.addEventListener('message',e=>{const m=JSON.parse(e.data);
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
    if(m.id&&pending.has(m.id)){const [ok,no]=pending.get(m.id);pending.delete(m.id);m.error?no(Error(m.error.message)):ok(m.result);}});
  const send=(method,params={})=>new Promise((ok,no)=>{const id=++n;pending.set(id,[ok,no]);socket.send(JSON.stringify({id,method,params}));});
  const js=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const keys={j:['KeyJ',74],d:['KeyD',68],a:['KeyA',65],Escape:['Escape',27]};
  const key=async(k,type)=>send('Input.dispatchKeyEvent',{type,key:k,code:keys[k][0],windowsVirtualKeyCode:keys[k][1]});
  const press=async(k,ms=60)=>{await key(k,'keyDown');await delay(ms);await key(k,'keyUp');};
  await send('Runtime.enable');await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  async function open(q=''){await send('Page.navigate',{url:address+'/'+q});await until(()=>js('!!(window.FT&&FT.Game&&FT.Game.hub&&FT.Game.hub.noncannon)').catch(()=>false),'Non-Cannon lobby');await delay(1200);}

  await open();
  const gl=await js('({on:FT.NonCannonGL.visible,frames:FT.NonCannonGL.stats.frames,fallback:FT.NonCannonGL.stats.fallback,reason:FT.NonCannonGL.stats.reason,w:FT.NonCannonGL.stats.w,h:FT.NonCannonGL.stats.h})');
  notes.push(gl.on?`WebGL environment running (${gl.w}x${gl.h}, ${gl.frames} frames)`:'WebGL unavailable here, fallback ran: '+gl.reason);
  if(gl.on)assert.ok(gl.frames>10,'environment renders frames');
  // Count every transition the lobby can start, to prove one strike gives exactly one.
  await js(`(()=>{const G=FT.Game;window.__nc=[];for(const k of ['startPractice','startTrack','toClassicMenu']){const o=G[k].bind(G);G[k]=(...a)=>{__nc.push(k);return o(...a);};}
    const show=FT.UI.show.bind(FT.UI);FT.UI.show=(n,o)=>{if(n)__nc.push('ui:'+n);return show(n,o);};return true;})()`);
  // Walking, back and forth across all seven spheres, never activates.
  await key('d','keyDown');await delay(1800);await key('d','keyUp');await key('a','keyDown');await delay(1800);await key('a','keyUp');
  assert.deepEqual(await js('[FT.Game.hub.pending,__nc.length]'),[null,0],'walking through spheres activates nothing');
  // Online stays in the running scene and changes attack targets.
  const expect={training:['startPractice'],track:['startTrack'],online:[],bots:['ui:setup'],updates:['ui:ncUpdates'],feedback:['ui:ncFeedback'],credits:['ui:ncCredits']};
  for(const char of ['canary','dummy','janny']){
    for(const id of Object.keys(expect)){
      await js(`(()=>{FT.Game.settings.char='${char}';FT.NonCannon.enter();window.__nc.length=0;const t=FT.NonCannon.targets.find(t=>t.id==='${id}'),f=FT.Game.local();Object.assign(f,{x:t.x-56,face:1,vx:0});return true;})()`);
      await delay(350);
      await press('j');
      if(id==='online')await until(()=>js('!!FT.Game.hub?.gateway'),char+' gateway',120);else await until(()=>js('__nc.length?__nc.slice():null'),char+' strike '+id,120);
      await delay(700);
      // The Updates panel re-renders itself in place once the newest release notes load: same screen, not a second transition.
      const all=(await js('__nc.slice()')).filter((v,i,a)=>i===0||v!==a[i-1]);
      assert.deepEqual(all,expect[id],`${char} ${id}: exactly one transition (${all.join(',')})`);
      if(id==='online'){assert.ok(await js('FT.Game.hub.noncannon&&FT.Game.hub.gateway&&FT.UI.current===null'));}
      if(['training','track'].includes(id)){
        await until(()=>js("!FT.Game.hub?.noncannon&&(!document.getElementById('nc-gl')||document.getElementById('nc-gl').style.display==='none')"),'environment stops outside the lobby');
        const f0=await js('FT.NonCannonGL.stats.frames');await delay(500);
        assert.equal(await js('FT.NonCannonGL.stats.frames'),f0,'no environment frames while '+id+' runs');
        if(id==='training')assert.equal(await js('FT.Game.local()?.char'),FT_char(char),'training keeps the chosen character');
      }
      if(id==='updates'&&char==='canary'){
        const shown=await js("(()=>{const t=FT.ReleaseNotes?.entries?.[0]?.title;return !!t&&document.getElementById('ui').innerText.includes(t);})()");
        assert.ok(shown,'release notes (Creator Engine change history) are listed');
      }
      if(id==='feedback'&&char==='canary'){
        await js(`(()=>{document.getElementById('nc-feedback').value='QA: local recommendation';document.querySelector('[data-act="ncLocal"]').click();return true;})()`);
        await until(()=>js("JSON.parse(localStorage.getItem('fighttab.noncannon.feedback.v1')||'[]').some(x=>x.text==='QA: local recommendation'&&x.local)"),'local recommendation saved');
      }
    }
  }
  // Back in the lobby the environment restarts.
  await js('FT.NonCannon.enter(),true');const f1=await js('FT.NonCannonGL.stats.frames');await delay(600);
  if(gl.on)assert.ok(await js('FT.NonCannonGL.visible')&&await js('FT.NonCannonGL.stats.frames')>f1,'environment restarts on return');
  // Fallback graphics mode.
  await open('?ncgl=0');
  assert.equal(await js("!!document.getElementById('nc-gl')"),false,'no WebGL canvas in fallback');
  assert.equal(await js('FT.Game.hub.lite===true||FT.NonCannonGL.stats.fallback'),true,'fallback path active');
  await js(`(()=>{window.__nc=[];const show=FT.UI.show.bind(FT.UI);FT.UI.show=(n,o)=>{if(n)__nc.push('ui:'+n);return show(n,o);};const t=FT.NonCannon.targets.find(t=>t.id==='updates'),f=FT.Game.local();Object.assign(f,{x:t.x-56,face:1,vx:0});return true;})()`);
  await delay(300);await press('j');await until(()=>js("__nc.includes('ui:ncUpdates')"),'fallback strike');
  notes.push('fallback (?ncgl=0) lobby strike works');
  assert.deepEqual(errors,[],'no uncaught page errors');
  console.log('PASS: Non-Cannon real browser — '+notes.join('; ')+'; walk-through never activates; 3 characters x 7 spheres by real J strikes, one transition each; environment stops outside the lobby and restarts on return; release notes listed; local recommendation saved; no page errors.');
}catch(e){console.error('FAIL:',e.message,errors.length?'\nPage errors: '+errors.join('\n'):'');process.exitCode=1;}
finally{try{socket?.close();}catch(e){}for(const c of children)try{c.kill();}catch(e){}await delay(200);await rm(temp,{recursive:true,force:true}).catch(()=>{});}
function FT_char(c){return c;}
