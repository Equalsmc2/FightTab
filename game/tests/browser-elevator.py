from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 for li in [0,1]:
  p.evaluate('''li=>{const w=FT.Game.world,f=w.fighters[0],l=FT.campus.lifts[li],s=FT.campus.switches.find(q=>q.lift===li&&q.y===l.yBot);w.props=[];w.fighters=w.fighters.filter(q=>q===f);Object.assign(w.lifts[li],{y:l.yTop,target:l.yTop,v:0});Object.assign(f,{x:s.x,y:s.y,room:s.room,vx:0,vy:0,grounded:true,ground:null,state:'stand',spawnInv:0});}''',li)
  p.keyboard.press('f',delay=80);p.wait_for_function('li=>FT.Game.world.lifts[li].target===FT.campus.lifts[li].yBot',arg=li,timeout=2000);p.wait_for_function('li=>FT.Game.world.lifts[li].y===FT.campus.lifts[li].yBot',arg=li,timeout=7000)
  p.evaluate('''li=>{const w=FT.Game.world,f=w.fighters[0],l=FT.campus.lifts[li];Object.assign(f,{x:(l.x0+l.x1)/2,y:l.yBot,grounded:true,ground:null,vx:0,vy:0,state:'stand'});}''',li)
  p.wait_for_function('li=>FT.Game.world.fighters[0].ground?.lift===li',arg=li,timeout=1500)
  p.keyboard.press('g',delay=80);p.wait_for_function('li=>FT.Game.world.fighters[0].y===FT.campus.lifts[li].yTop',arg=li,timeout=7000)
  p.keyboard.press('f',delay=80);p.wait_for_function('li=>FT.Game.world.fighters[0].y===FT.campus.lifts[li].yBot',arg=li,timeout=7000)
  print('PASS actual keyboard calls and round trip, elevator',li,flush=True)
 assert not errors,errors;b.close()
