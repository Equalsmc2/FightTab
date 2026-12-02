from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
url=sys.argv[3] if len(sys.argv)>3 else (root/'docs/index.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['FT_CHROMIUM'],args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1280,'height':720})
 errs=[]; failed=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.on('requestfailed',lambda r:failed.append(r.url))
 p.goto(url); p.get_by_role('button',name='Practice',exact=True).click()
 p.wait_for_timeout(550)
 p.screenshot(path=out/'practice.png')
 p.keyboard.down('d'); p.wait_for_timeout(450); p.keyboard.up('d')
 p.keyboard.press('o',delay=75);p.wait_for_timeout(290);p.screenshot(path=out/'toss.png')
 p.keyboard.press('o',delay=70);p.keyboard.press('w',delay=95);p.keyboard.press('j',delay=75)
 p.evaluate('FT.Game.world.fighters[0].stopCharge=300')
 p.keyboard.press('e',delay=90);p.wait_for_timeout(310);p.screenshot(path=out/'stop.png')
 p.keyboard.down('w');p.keyboard.press('o',delay=70);p.keyboard.up('w')
 p.wait_for_timeout(300)
 rooms=p.evaluate('FT.campus.rooms.map(r=>[r.id,r.theme])')
 for rid, theme in rooms:
  p.evaluate('''id=>{const G=FT.Game;G.practiceCmd("reset");const r=FT.campus.rooms[id];G.world.stops=[];G.world.resumeRooms={};for(const [i,f] of G.world.fighters.entries())Object.assign(f,{x:(r.x0+r.x1)/2+i*70,y:r.y1-1,vx:0,vy:0,room:id,uniform:(id+i)%2,face:i?-1:1});}''',rid)
  p.wait_for_timeout(360)
  p.screenshot(path=out/f'{rid:02}-{theme}.png')
 print('rooms',rooms,'page errors',errs,'failed requests',failed)
 assert not errs and not failed
 p.close(); b.close()
