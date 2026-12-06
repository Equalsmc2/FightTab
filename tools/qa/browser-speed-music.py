from pathlib import Path
import base64, json, os, re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
# The sandbox blocks ordinary browser navigation; run the actual game shell
# and substitute only the delivery URL with the exact packaged MP3 bytes.
html=(root/'docs/index.html').read_text().replace('<head>','<head><base href="http://ft.local/">')
html=re.sub(r'<script src="([^?"]+)[^"]*"></script>',lambda m:'<script>'+ (root/'docs'/m[1]).read_text().replace('</script','<\\/script')+'</script>',html)
data='data:audio/mpeg;base64,'+base64.b64encode((root/'docs/music/harrison-yomotion.mp3').read_bytes()).decode()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('FT_ART_CHROMIUM','/usr/bin/chromium'),headless=True)
 page=b.new_page(viewport={'width':1000,'height':650}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.evaluate('''data=>{const native=window.Audio;window.Audio=function(){const a=new native();const d=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'src');Object.defineProperty(a,'src',{get(){return this.__testSrc||d.get.call(this)},set(v){this.__testSrc=v;d.set.call(this,v.includes('harrison-yomotion')?data:v)}});return a;}}''',data)
 page.route('http://ft.local/**',lambda r:r.fulfill(status=404,body=''))
 page.set_content(html);page.wait_for_function('!!window.FT?.Game?.cv')
 page.evaluate('FT.Game.startTrack({char:"dummy"})')
 page.keyboard.press('d');page.wait_for_function('FT.Audio.status().yoTrack?.primed',timeout=10000)
 def status():
  return page.evaluate('''()=>{const {src,...s}=FT.Audio.status().yoTrack;return s}''')
 print('prime',status(),flush=True)
 page.evaluate('''()=>{const f=FT.Game.local();Object.assign(f,{woodChain:1,woodFlow:30,woodStored:false,woodBeatRoom:f.room,vx:30,vy:0,grounded:true,state:'stand'});}''')
 page.keyboard.down('d');page.wait_for_function('FT.Audio.status().yoTrack?.time>.25 && FT.Audio.status().yoTrack.volume>.3',timeout=10000)
 run=status(); print('run',run,flush=True);assert run['level']>=.55 and run['playing'] and run['scoreGain']<.3
 page.keyboard.up('d');page.evaluate('''()=>{const f=FT.Game.local();Object.assign(f,{woodChain:0,woodFlow:0,woodStored:true,vx:0,vy:0});}''')
 page.wait_for_function('FT.Audio.status().yoTrack?.paused && FT.Audio.status().yoTrack.level===0',timeout=10000);page.wait_for_timeout(350)
 stopped=status();print('stop',stopped,flush=True);assert stopped['scoreGain']>.8
 # Test same production audio code with representative network fighter state.
 page.evaluate('''()=>{FT.Game.paused=true;window.audioTest=()=>{const a={id:1,char:'dummy',hp:100,room:0,x:0,y:0,h:70,yoMate:2,woodChain:1,vx:30},v={id:2,char:'canary',hp:100,room:0,x:100,y:0,h:70,yoMate:1,yoThreat:true},w={fighters:[a,v],stops:[],fighter:id=>[a,v].find(f=>f.id===id)};return {a,v,w}}; const {a,w}=audioTest();FT.Audio.sync(w,0,a,false);}''')
 onlineAttacker=status();assert onlineAttacker['level']==0
 # Pause tick fades the cue, so inspect target level synchronously.
 onlineVictim=page.evaluate('''()=>{const {v,w}=audioTest();FT.Audio.sync(w,0,v,false);return FT.Audio.status().yoTrack.level}''');assert onlineVictim>.9
 assert not errors,errors
 out=root/'review'/'speed-music';out.mkdir(exist_ok=True);(out/'browser-check.json').write_text(json.dumps({'prime':True,'running':run,'stopped':stopped,'onlineAttackerLevel':onlineAttacker['level'],'onlineVictimLevel':onlineVictim,'errors':errors},indent=2))
 b.close()
