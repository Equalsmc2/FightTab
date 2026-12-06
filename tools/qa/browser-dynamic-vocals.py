from pathlib import Path
import base64, json, os, re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
# The sandbox blocks ordinary browser navigation; run the actual game shell
# and substitute only the delivery URL with the exact packaged MP3 bytes.
html=(root/'docs/index.html').read_text().replace('<head>','<head><base href="http://ft.local/">')
html=re.sub(r'<script src="([^?"]+)[^"]*"></script>',lambda m:'<script>'+ (root/'docs'/m[1]).read_text().replace('</script','<\\/script')+'</script>',html)
data={name:'data:audio/mpeg;base64,'+base64.b64encode((root/'docs/music'/name).read_bytes()).decode() for name in ['harrison-yomotion.mp3','harrison-instrumental.mp3']}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('FT_ART_CHROMIUM','/usr/bin/chromium'),headless=True)
 page=b.new_page(viewport={'width':1000,'height':650}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.evaluate('''data=>{const native=window.Audio;window.Audio=function(){const a=new native();const d=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'src');Object.defineProperty(a,'src',{get(){return this.__testSrc||d.get.call(this)},set(v){this.__testSrc=v;d.set.call(this,data[v.split('?')[0].split('/').pop()]||v)}});return a;}}''',data)
 def assets(r):
  name=r.request.url.split('?')[0].split('/')[-1]
  f=root/'docs/audio'/name
  if '/audio/' in r.request.url and f.is_file():r.fulfill(status=200,body=f.read_bytes(),headers={'access-control-allow-origin':'*','content-type':'audio/mpeg'})
  else:r.fulfill(status=404,body='')
 page.route('http://ft.local/**',assets)
 page.evaluate('''()=>{const dataNames=new WeakMap(),bufferNames=new WeakMap(),ra=Response.prototype.arrayBuffer,dec=AudioContext.prototype.decodeAudioData,start=AudioBufferSourceNode.prototype.start;window.sampleStarts=[];Response.prototype.arrayBuffer=async function(){const bytes=await ra.call(this);dataNames.set(bytes,this.url.split('?')[0].split('/').pop());return bytes;};AudioContext.prototype.decodeAudioData=function(bytes,...args){const name=dataNames.get(bytes);return dec.call(this,bytes,...args).then(buf=>{bufferNames.set(buf,name);return buf;});};AudioBufferSourceNode.prototype.start=function(...args){const name=bufferNames.get(this.buffer);if(name)sampleStarts.push(name);return start.apply(this,args);};}''')
 page.set_content(html);page.wait_for_function('!!window.FT?.Game?.cv')
 page.evaluate('FT.Game.startTrack({char:"dummy"})')
 page.keyboard.press('d');page.wait_for_function('FT.Audio.status().yoTrack?.primed',timeout=10000)
 def status():
  return page.evaluate('''()=>{const {src,...s}=FT.Audio.status().yoTrack;return s}''')
 print('prime',status(),flush=True)
 page.evaluate('''()=>{const f=FT.Game.local();Object.assign(f,{woodChain:1,woodFlow:30,woodStored:false,woodBeatRoom:f.room,vx:30,vy:0,grounded:true,state:'stand'});}''')
 page.keyboard.down('d');page.wait_for_function('FT.Audio.status().yoTrack?.time>.25 && FT.Audio.status().yoTrack.volume>.3',timeout=10000)
 run=status(); print('run',run,flush=True);assert run['level']>=.55 and run['playing'] and run['scoreGain']==0 and not run['scoreConnected']
 assert run['vocalMix']==0 and run['fullVolume']==0,run
 page.evaluate('''()=>{const f=FT.Game.local();Object.assign(f,{woodChain:4,woodBarrierPeak:40,woodFlow:45,woodStored:false,woodBeatRoom:f.room,vx:45,vy:0,grounded:true,state:'stand'});}''')
 page.wait_for_function('FT.Audio.status().yoTrack?.vocalMix>.98',timeout=15000)
 full=status(); print('vocals',full,flush=True);assert full['fullVolume']>.3 and full['volume']<.02 and full['time']>run['time'] and full['time']-run['time']<3 and abs(full['time']-full['fullTime'])<.14 and full['scoreGain']==0 and not full['scoreConnected']
 # Inspect the actual banked-state cue synchronously (the simulation may spend or reset a synthetic bank).
 bank=page.evaluate('''()=>{const f=FT.Game.local(),r={...f,woodStored:true,vx:0,vy:0,woodChain:4,woodBarrierPeak:40};FT.Audio.sync({fighters:[r],stops:[],fighter:()=>null},r.room,r,true);return FT.Audio.status().yoTrack.vocalGate;}''');assert bank
 page.evaluate('''()=>{const f=FT.Game.local();Object.assign(f,{woodChain:4,woodBarrierPeak:40,woodFlow:45,woodStored:false,woodBeatRoom:f.room,vx:45,vy:0,grounded:true,state:'stand'});}''')
 page.wait_for_function('FT.Audio.status().samples===FT.Audio.status().expected',timeout=10000)
 print('samples',page.evaluate('FT.Audio.status().samples'),flush=True)
 samples=page.evaluate('''()=>{const f=FT.Game.local(),start=sampleStarts.length,r=Math.random;try{for(const [i,barrier] of [0,0,0,26,40,56].entries()){Math.random=()=>[0,.5,.999,0,0,0][i];FT.Audio.consume([{t:'woodbeat',id:f.id,room:f.room,speed:barrier||20,barrier,perfect:true}],f.room,f.team);}}finally{Math.random=r;}return sampleStarts.slice(start);}''')
 assert samples==['parry-1-limbus.mp3','parry-2-limbus.mp3','parry-3-limbus.mp3','parry-win-limbus.mp3','parry-win-limbus.mp3','stagger-limbus-company.mp3'],samples
 print('sound events',samples,flush=True)
 page.keyboard.up('d');page.evaluate('''()=>{const f=FT.Game.local();Object.assign(f,{woodChain:0,woodFlow:0,woodStored:true,vx:0,vy:0});}''')
 page.wait_for_timeout(150);assert status()['scoreGain']==0 and not status()['scoreConnected']
 page.wait_for_function('FT.Audio.status().yoTrack?.paused && FT.Audio.status().yoTrack.level===0',timeout=10000);page.wait_for_timeout(350)
 stopped=status();print('stop',stopped,flush=True);assert stopped['scoreGain']>.8 and stopped['scoreConnected']; assert 'wood-projection-loop.ogg' not in page.evaluate('sampleStarts')
 # Test same production audio code with representative network fighter state.
 page.evaluate('''()=>{FT.Game.paused=true;window.audioTest=()=>{const a={id:1,char:'dummy',hp:100,room:0,x:0,y:0,h:70,yoMate:2,woodChain:1,vx:30},v={id:2,char:'canary',hp:100,room:0,x:100,y:0,h:70,yoMate:1,yoThreat:true},w={fighters:[a,v],stops:[],fighter:id=>[a,v].find(f=>f.id===id)};return {a,v,w}}; const {a,w}=audioTest();FT.Audio.sync(w,0,a,false);}''')
 onlineAttacker=status();assert onlineAttacker['level']==0
 # Pause tick fades the cue, so inspect target level synchronously.
 onlineVictim=page.evaluate('''()=>{const {v,w}=audioTest();FT.Audio.sync(w,0,v,false);return FT.Audio.status().yoTrack.level}''');assert onlineVictim>.9
 assert not errors,errors
 out=root/'review'/'dynamic-vocals';out.mkdir(exist_ok=True);(out/'browser-check.json').write_text(json.dumps({'prime':True,'running':run,'fullMix':full,'bankedVocalGate':bank,'stopped':stopped,'onlineAttackerLevel':onlineAttacker['level'],'onlineVictimLevel':onlineVictim,'errors':errors,'sampleEvents':samples,'shortGapScoreGain':0},indent=2))
 b.close()
