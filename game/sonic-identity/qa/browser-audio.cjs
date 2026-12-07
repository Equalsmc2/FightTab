// Real-Chromium audio check against the staged publishing copy: failed requests, decode of every sample, per-character combat log, music state.
const {chromium}=require('playwright');
(async()=>{const port=process.argv[2];const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const out={};const errs=[];
for(const char of ['canary','janny','dummy']){
 const p=await b.newPage({viewport:{width:1280,height:720}});const bad=[];
 p.on('pageerror',e=>errs.push(char+': '+e.message));p.on('requestfailed',r=>bad.push('FAILED '+r.url()));p.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url());});
 await p.goto(`http://localhost:${port}/`);await p.waitForTimeout(1500);
 await p.mouse.click(640,360);await p.waitForTimeout(300);
 const r=await p.evaluate(async([char])=>{FT.Game.settings.char=char;const e=FT.Game.startLocal({char,size:4,school:0,seed:5});if(e)throw Error(e);return 1;},[char]);
 await p.mouse.click(640,360);await p.waitForTimeout(2500);
 // drive the local fighter through light/medium/heavy attacks against the nearest enemy for ~20s of real time
 await p.evaluate(()=>{window.__heard={};let seq=0;setInterval(()=>{for(const x of FT.Audio.heard)if(x.seq>seq){seq=x.seq;const k=x.file||('synth:'+x.key);__heard[k]=(__heard[k]||0)+1;}},40);});
 for(let i=0;i<40;i++){await p.evaluate(()=>{const w=FT.Game.world,me=w.fighters[0],en=w.fighters.find(f=>f.id!==me.id&&(f.team!==me.team||w.fighters.length<3))||w.fighters[1];me.face=1;en.room=me.room;en.x=me.x+34;en.y=me.y;en.vx=0;en.vy=0;en.hp=Math.max(en.hp,60);});await p.keyboard.down('j');await p.waitForTimeout(90);await p.keyboard.up('j');await p.waitForTimeout(160);if(i%7===3){await p.keyboard.down('k');await p.waitForTimeout(100);await p.keyboard.up('k');}
   if(i%9===5){await p.keyboard.down('l');await p.waitForTimeout(100);await p.keyboard.up('l');}await p.waitForTimeout(220);}
 await p.waitForTimeout(800);
 out[char]=await p.evaluate(()=>{const s=FT.Audio.status(),files=window.__heard;return {state:s.state,samples:s.samples,expected:s.expected,combat:FT.Audio.combat(),distinct:Object.keys(files).length,files}});
 out[char].badRequests=bad;await p.screenshot({path:__dirname+`/audio-${char}.png`});await p.close();}
console.log(JSON.stringify(out,null,1));console.log('pageerrors',JSON.stringify(errs));await b.close();})();
