"""Actual browser controls through the existing inlined-page bridge; separate real keyboard test."""
from pathlib import Path
import os, subprocess,time,urllib.request,urllib.error,re,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];tools=root/'tools/animation';port=18793;url=f'http://127.0.0.1:{port}'
server=subprocess.Popen(['node',str(tools/'motion-server.cjs'),'serve',str(port)],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def local_fetch(name,method='GET',body=None):
 try:
  with urllib.request.urlopen(urllib.request.Request(url+name,data=body.encode() if body else None,headers={'Content-Type':'application/json'},method=method),timeout=30) as r:return {'status':r.status,'body':r.read().decode()}
 except urllib.error.HTTPError as e:return {'status':e.code,'body':e.read().decode()}
try:
 for _ in range(60):
  try:urllib.request.urlopen(url+'/catalog',timeout=1).close();break
  except Exception:time.sleep(.1)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1320,'height':980});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.expose_function('localFetch',local_fetch);html=(tools/'hitbox-rig.html').read_text().replace('<script>','<script>window.fetch=async (name,opt={})=>{const v=await localFetch(name,opt.method||"GET",opt.body||null);return {ok:v.status<400,status:v.status,json:async()=>JSON.parse(v.body)}};</script><script>',1);p.set_content(html);p.wait_for_function('!busy&&!!recipe&&!!document.querySelector("#preview").src');p.screenshot(path=sys.argv[1]);print('PASS workshop loads actual baked overlay',flush=True)
  p.select_option('#move','5H');p.click('#load');p.wait_for_function('!busy&&recipe.move==="5H"');p.click('#manual');p.wait_for_function('!busy&&recipe.bindings[0].mode==="manual"');p.select_option('#shape','capsule');p.fill('#rotation','90');p.fill('#drift','');p.click('#apply');p.wait_for_function('!busy&&recipe.bindings[0].shape==="capsule"');p.click('#key');p.wait_for_function('!busy&&recipe.bindings[0].keys.length===1');p.click('#add');p.wait_for_function('!busy&&recipe.bindings.length===2');p.click('#remove');p.wait_for_function('!busy&&recipe.bindings.length===1');print('PASS unbind, shape editing, keyframes, multiple bindings',flush=True)
  clip=p.evaluate('compiled');docs=root/'docs';html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>').replace('</body>','<script>'+(tools/'game-preview.js').read_text()+'</script></body>');g=b.new_page(viewport={'width':960,'height':540});g.on('pageerror',lambda e:errors.append(str(e)));g.set_content(html);g.wait_for_function('!!FT.Game.world&&!!FTWorkshopPreview');g.evaluate('c=>FTWorkshopPreview.install(c,{distance:25,hitboxes:true})',clip);g.evaluate('()=>{window.hitEvents=[];const w=FT.Game.world,e=w.ev.bind(w);w.ev=(t,d)=>{if(t=== "hit")hitEvents.push(d);e(t,d)}}');g.keyboard.press('l',delay=20);g.wait_for_function('hitEvents.some(e=>e.move==="5H")',timeout=5000);assert g.evaluate('FT.fighters.canary.moves["5H"].hit===FTWorkshopPreview.draft.hitboxes');print('PASS edited baked boxes in real keyboard practice',flush=True);assert not errors,errors;b.close()
finally:
 server.terminate();server.wait(timeout=5)
