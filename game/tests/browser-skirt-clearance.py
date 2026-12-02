"""Actual settings toggle, keyboard spatial attack, and workshop HTTP UI."""
import os,re,subprocess,time,json,urllib.request,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
url='http://127.0.0.1:8798';server=subprocess.Popen(['node','tools/animation/motion-server.cjs','serve','8798'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def api(name,data=None):
 req=urllib.request.Request(url+name,data=None if data is None else data.encode(),headers={'Content-Type':'application/json'} if data is not None else {})
 with urllib.request.urlopen(req,timeout=25) as x:return x.read().decode()
try:
 for i in range(40):
  try:workshop=api('/intelligence');break
  except Exception:time.sleep(.1)
 else:raise RuntimeError('server unavailable')
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1360,'height':920});errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');assert p.evaluate('FT.Game.settings.volumeRig===false && FT.Game.settings.spatialCloth===true')
  p.get_by_role('button',name='Settings',exact=True).click();p.get_by_text('Spatial skirt and hair motion (visual only)',exact=True).click();assert p.evaluate('FT.Game.settings.spatialCloth===false');p.get_by_text('Spatial skirt and hair motion (visual only)',exact=True).click();assert p.evaluate('FT.Game.settings.spatialCloth===true');p.get_by_text('Experimental spatial limb volumes (visual only)',exact=True).click();assert p.evaluate('FT.Game.settings.volumeRig===true');p.get_by_role('button',name='Done',exact=True).click();p.get_by_role('button',name='Practice',exact=True).click()
  p.evaluate('''()=>{window.calls=[];const draw=FT.drawFighter;FT.drawFighter=(ctx,f,o)=>{const r=draw(ctx,f,o);if(f.state==='attack'&&r.pose.limb3)calls.push({face:f.face,on:o.volume,move:f.move,secondary:r.secondary?.skirt?.maxLift??-1});return r}}''')
  for face in [1,-1]:
   p.evaluate('''face=>{const G=FT.Game,w=G.world,x=FT.campus.rooms[1].x0+380;G.practiceCmd('reset');w.props=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*120*face,y:0,face:i?-face:face,room:1,vx:0,vy:0,state:'stand',sf:0,grounded:true,ground:null,spawnInv:0,hitstop:0,held:0,buf:{}});calls.length=0}''',face)
   p.wait_for_timeout(140);p.keyboard.press('l');p.wait_for_function(f'calls.some(x=>x.face==={face}&&x.on&&x.move==="5H"&&x.secondary>=0)',timeout=5000);p.wait_for_timeout(350)
  assert not errs,errs;print('PASS real Settings checkbox and keyboard 5H with secondary motion in both facings with volume enabled')
  q=b.new_page(viewport={'width':1360,'height':920});q.on('pageerror',lambda e:errs.append(str(e)));q.expose_function('ftLocalHTTP',lambda name,data:api(name,data));q.set_content(workshop.replace('<script>','<script>window.fetch=async (url,opts)=>({ok:true,json:async()=>JSON.parse(await window.ftLocalHTTP(url,opts?.body??null))});</script><script>',1));ready="document.querySelector('#status').textContent.includes('Review ready')";q.wait_for_function(ready,timeout=20000);q.locator('#move').select_option('5H');q.locator('#load').click();q.wait_for_function(ready,timeout=20000);q.locator('#secondaryMode').select_option('cloth');q.wait_for_function(ready,timeout=20000);q.locator('#tick').evaluate('(el)=>{el.value=8;el.dispatchEvent(new Event("input"))}');assert '8'==q.locator('#tickOut').inner_text();assert 'hem lift' in q.locator('#frameSummary').inner_text();assert q.locator('#afterLabel').inner_text()=='Spatial secondary motion';assert not errs,errs
  q.locator('#move').select_option('front-kick');q.locator('#load').click();q.wait_for_function(ready,timeout=20000);q.locator('#tick').evaluate('(el)=>{el.value=19;el.dispatchEvent(new Event("input"))}');assert q.locator('#tickOut').inner_text()=='19';assert 'shorts texels' in q.locator('#frameSummary').inner_text();assert 'residual sampled contacts' in q.locator('#frameSummary').inner_text();assert q.locator('#author').is_disabled();assert not errs,errs
  if len(sys.argv)>1:q.screenshot(path=sys.argv[1],full_page=True)
  print('PASS local HTTP workshop: load, select, scrub, actual PNG and depth diagnostics');b.close()
finally:server.terminate();server.wait(timeout=5)
