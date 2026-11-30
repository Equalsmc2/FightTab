from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse
import mimetypes,re
root=Path(__file__).resolve().parents[1]/'docs'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1100,'height':650}); errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 def route(r):
  u=urlparse(r.request.url)
  if u.hostname!='fighttab.test': return r.abort()
  f=root/(u.path.lstrip('/') or 'index.html')
  if f.is_file(): return r.fulfill(status=200,body=f.read_bytes(),content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
  r.fulfill(status=404,body='')
 html=(root/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (root/'style.css').read_text()+'</style>');page.set_content(html);page.wait_for_function('!!FT.Game?.cv',timeout=5000);page.evaluate('FT.Game.startPractice()');page.wait_for_timeout(200)
 page.evaluate('''()=>{let w=FT.Game.world;w.props=[];const f=w.fighters[0],d=w.fighters[1];f.x=FT.campus.rooms[1].x0+300;f.y=0;f.room=1;d.x=f.x+300;d.y=0;d.room=1;}''')
 page.keyboard.down('KeyW');page.keyboard.down('KeyO');page.wait_for_timeout(90);page.keyboard.up('KeyO');page.keyboard.up('KeyW');page.wait_for_timeout(450)
 print('nets',page.evaluate('FT.Game.world.nets.length'));assert page.evaluate('FT.Game.world.nets.length')==1
 page.evaluate('''()=>{const w=FT.Game.world,n=w.nets[0],d=w.fighters[1];d.x=(n.x0+n.x1)/2+20;d.y=0;d.grounded=true;d.room=n.room;d.inv=0;d.spawnInv=0;w.fighters[0].x=n.x0-35;}''');page.wait_for_timeout(120)
 assert page.evaluate('FT.Game.world.fighters[1].state')=='netted';page.screenshot(path=str(root.parent/'screenshots'/'gym_net_1.2.7.png'))
 # New practice session clears net. Capture last visible viewport and confirm canvas freezes during opponent stop.
 page.evaluate('FT.Game.startPractice()');page.wait_for_timeout(250)
 page.evaluate('''()=>{const w=FT.Game.world,[a,d]=w.fighters;a.stopCharge=120;d.x=a.x+220;d.room=a.room;w.beginStop(d,"full",240);}''');page.wait_for_timeout(150)
 assert page.evaluate('FT.Game.world.fighters[0].frozen');first=page.evaluate('FT.Game.cv.toDataURL()');page.wait_for_timeout(250);second=page.evaluate('FT.Game.cv.toDataURL()');assert first==second,'frozen viewport changed'
 page.keyboard.down('KeyE');page.wait_for_timeout(100);page.keyboard.up('KeyE');page.wait_for_timeout(80);assert page.evaluate('!FT.Game.world.fighters[0].frozen && FT.Game.world.stops.length===2');assert page.evaluate('FT.Game.cv.toDataURL()')!=second
 print('frozen screen identical, E wakes, errors',errs);assert not errs
 b.close()
