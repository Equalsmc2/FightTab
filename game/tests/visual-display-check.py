from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os
root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['FT_CHROMIUM'],args=['--no-sandbox'])
 for width,height,dpr in [(1280,720,2),(1920,1080,1),(600,700,1.25)]:
  p=b.new_page(viewport={'width':width,'height':height},device_scale_factor=dpr)
  p.goto((root/'docs/index.html').as_uri());p.get_by_role('button',name='Practice',exact=True).click()
  p.keyboard.down('d');p.wait_for_timeout(320);p.keyboard.up('d')
  p.screenshot(path=out/f'{width}-{height}-{dpr}.png')
  assert p.evaluate('FT.Game.cv.width===Math.round(FT.Game.cv.clientWidth*Math.min(devicePixelRatio,2))')
  print(width,height,dpr,p.evaluate('''()=>{const r=FT.Game.renderers[0],c=FT.Game.cv;return {width:c.width,height:c.height,screenScale:r.scale,view:r.view};}'''))
  p.close()
 b.close()
