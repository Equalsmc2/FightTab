from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, sys
root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve();out.mkdir(exist_ok=True,parents=True)
urls=sys.argv[3:] or [(root/'docs/index.html').as_uri()]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ['FT_CHROMIUM'],args=['--no-sandbox'])
 for j,url in enumerate(urls):
  p=browser.new_page(viewport={'width':1280,'height':720},record_video_dir=out,record_video_size={'width':1280,'height':720})
  errors=[]; missing=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('response',lambda r:missing.append(r.url) if r.status>=400 else None)
  p.goto(url)
  p.get_by_role('button',name='Practice',exact=True).click()
  p.wait_for_function('FT.Game.world?.fighters?.length===2')
  p.wait_for_timeout(220)
  x=p.evaluate('FT.Game.local().x')
  p.keyboard.down('d');p.wait_for_timeout(380);p.keyboard.up('d')
  assert p.evaluate('FT.Game.local().x')>x+45
  p.keyboard.press('o',delay=90)
  p.wait_for_function('FT.Game.local().tromb!==0')
  p.screenshot(path=out/f'action-{j}.png')
  p.keyboard.press('o',delay=70)
  p.keyboard.press('w',delay=105)
  p.keyboard.press('j',delay=80)
  p.evaluate('FT.Game.local().stopCharge=220')
  p.keyboard.press('e',delay=85)
  p.wait_for_function('FT.Game.world.stops.some(s=>s.kind==="full")')
  p.screenshot(path=out/f'stop-{j}.png')
  p.wait_for_timeout(250)
  p.keyboard.down('w');p.keyboard.press('o',delay=78);p.keyboard.up('w')
  p.wait_for_timeout(600)
  for w,h in [(1920,1080),(801,640),(530,800),(1280,720)]:
   p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(155)
   assert p.evaluate('FT.Game.cv.width>0 && FT.Game.cv.height>0')
  if len(urls)>1:
   p.goto(url);p.get_by_role('button',name='Local Versus',exact=False).click();p.select_option('#vsize','4')
   p.get_by_role('button',name='Start',exact=True).click()
   p.wait_for_function('FT.Game.renderers.length===2 && FT.Game.world.fighters.length===8')
   p.set_viewport_size({'width':1279,'height':720});p.wait_for_timeout(360)
   assert p.evaluate('''()=>{const [a,b]=FT.Game.renderers.map(r=>r.vpRect());return a.x+a.w===b.x && a.w+b.w===FT.Game.cv.width}''')
   p.screenshot(path=out/f'split-{j}.png')
   p.evaluate("FT.Game.world.match.time=65")
   p.wait_for_function("FT.Game.world.match.over && FT.Game.world.match.reason==='time'")
   p.wait_for_function("!!FT.Game.results")
  ver=p.evaluate('FT.version'); print(url,ver,errors,missing,flush=True)
  assert not errors and not missing
  filename=out/f'keyboard-{j}.webm'
  p.close();p.video.save_as(filename);p.video.delete()
