from pathlib import Path
from playwright.sync_api import sync_playwright
import mimetypes,re,json,base64
from PIL import Image,ImageDraw
from io import BytesIO
root=Path(__file__).resolve().parents[1]; docs=root/'docs'; shots=root/'screenshots';shots.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 page=b.new_page(viewport={'width':1280,'height':720}); errors=[]; fetched=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  path=r.request.url.split('fighttab.test/',1)[-1].split('?',1)[0]; p=docs/(path or 'index.html');
  if p.is_file():
   if path.startswith('audio/'):fetched.append(path)
   r.fulfill(status=200,body=p.read_bytes(),content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream',headers={'Access-Control-Allow-Origin':'*'})
  else:r.fulfill(status=404,body='Not found',headers={'Access-Control-Allow-Origin':'*'})
 page.route('https://fighttab.test/**',route)
 page.add_init_script('''window.sfxTrace=[];window.__sfxInstrumented=true;const orig=AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer&&!this.loop)window.sfxTrace.push(this.buffer.duration);return orig.apply(this,a)};''')
 try:
  page.goto('https://fighttab.test/',wait_until='load',timeout=8000)
  print('intercepted website loaded',flush=True)
 except Exception as e:
  print('navigation blocked; inline document fallback',str(e)[:200],flush=True)
  html=(docs/'index.html').read_text();html=html.replace('<head>','<head><base href="https://fighttab.test/">').replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>');html=re.sub(r'<script src="([^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text()+'</script>',html)
  page.set_content(html,wait_until='load',timeout=12000)
  page.evaluate('''()=>{window.sfxTrace=[];if(!window.__sfxInstrumented){const orig=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer&&!this.loop)window.sfxTrace.push(this.buffer.duration);return orig.apply(this,a)};window.__sfxInstrumented=true;}}''')
 page.wait_for_function('window.FT && FT.Game && FT.Game.cv',timeout=8000)
 page.click('[data-act=practice]',timeout=5000)
 page.evaluate('FT.Audio.unlock()'); res=page.evaluate('async()=>{const results=await FT.Audio.loadSamples();return results?.map(x=>x.status)}'); print('audio decode',len(res or []),(res or []).count('fulfilled'),flush=True)
 page.wait_for_timeout(250); page.screenshot(path=str(shots/'26_impact_practice.png'))
 # Run actual key input and observe the ability. Practice dummy is placed at range to avoid unintended collision.
 page.evaluate('''()=>{const w=FT.Game.world,a=w.fighters[0],d=w.fighters[1];a.x=FT.campus.rooms[1].x0+350;a.y=0;a.room=1;a.face=1;d.x=a.x+180;d.y=0;d.room=1;d.face=-1;FT.Game.practiceCmd('dummy','stand');}''')
 page.keyboard.down('KeyE');page.wait_for_function('FT.Game.local().stopCharge >= 150');page.keyboard.up('KeyE');page.wait_for_timeout(140)
 bank=page.evaluate('FT.Game.world.fighters[0].stopCharge');print('banked frames',bank,flush=True);assert bank>=150;assert page.evaluate('FT.Game.world.stops.length')==0
 page.keyboard.press('KeyE');page.wait_for_timeout(120);assert page.evaluate('FT.Game.world.stops.length')==1;assert page.evaluate('FT.Game.world.fighters[0].stopCharge')==0
 print('time stop active',page.evaluate('FT.Game.world.stops.length'),flush=True);page.screenshot(path=str(shots/'27_time_stop_presentation.png'))
 page.wait_for_timeout(230);page.keyboard.press('KeyE');page.wait_for_timeout(150);print('after cancel',page.evaluate('FT.Game.world.stops.length'),flush=True);assert page.evaluate('FT.Game.world.stops.length')==0
 # Exercise several real animations, attack auto combo manually with button presses.
 page.evaluate('''()=>{const w=FT.Game.world,a=w.fighters[0],d=w.fighters[1];d.x=a.x+35;d.y=a.y;d.hp=100;d.state='stand';d.inv=0;d.spawnInv=0;a.state='stand';a.face=1;}''')
 for _ in range(4):page.keyboard.press('KeyJ');page.wait_for_timeout(145)
 page.screenshot(path=str(shots/'28_combat_impact.png'))
 print('hp after input',page.evaluate('FT.Game.world.fighters[1].hp'),'sound plays',page.evaluate('sfxTrace'),flush=True)
 # Check supplied-sound opt-out; fallback synthesis does not start non-looping sample buffers.
 page.evaluate('FT.Audio.set("samples",false)');before=page.evaluate('sfxTrace.length');page.evaluate('FT.Audio.consume([{t:"hit",lvl:3,dmg:10,move:"5H"}],1,0)');assert page.evaluate('sfxTrace.length')==before
 page.evaluate('FT.Audio.set("samples",true)')
 # Deterministic real simulation in the running page: two strikes on a stopped chair.
 result=page.evaluate('''()=>{const G=FT.Game;G.startPractice();G.paused=true;const w=G.world,a=w.fighters[0],d=w.fighters[1],B=FT.util.B;const x=FT.campus.rooms[1].x0+420;Object.assign(a,{x,y:0,room:1,face:1,grounded:true,ground:null,inv:0,spawnInv:0});Object.assign(d,{x:x+250,y:0,room:1,grounded:true,inv:0,spawnInv:0});w.props=[];const p=w.addProp('chair',x+40,0);function tick(n,b){for(let i=0;i<n;i++){w.step({0:b||0});for(const r of G.renderers)r.consume(w.events);FT.Audio.consume(w.events,a.room,a.team);FT.Audio.sync(w,a.room,a);}}tick(3);a.stopCharge=150;tick(1,B.ability);tick(3);const old=p.x;tick(25,B.down|B.light);tick(1);tick(25,B.down|B.light);return {count:p.stopImpacts?.length,x:p.x,old,vx:p.vx,frozen:p.frozen,stops:w.stops.length};}''');print('frozen chair',result,flush=True);assert result['count']==2 and result['x']==result['old'] and result['frozen']
 page.wait_for_timeout(150);page.screenshot(path=str(shots/'30_stored_force.png'))
 page.evaluate('''()=>{const G=FT.Game,w=G.world;const a=w.fighters[0];w.step({});w.step({0:FT.util.B.ability});for(let i=0;i<5;i++)w.step({});FT.Audio.sync(w,a.room,a);G.paused=false;G.startLocal({size:4,seed:42});G.world.fighters.forEach((f,i)=>{f.x=6560+i*58;f.y=0;f.room=8;f.grounded=true;f.face=f.team?-1:1;});}''')
 page.wait_for_timeout(650);page.screenshot(path=str(shots/'31_eight_fighter_smoke.png'));print('4v4 fighters',page.evaluate('FT.Game.world.fighters.length'),flush=True)
 # Full renderer preview: deterministic real state and event snapshots, not images drawn in isolation.
 print('page errors',errors,flush=True);print('sample requests',len(fetched),flush=True)
 b.close()
