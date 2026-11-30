from playwright.sync_api import sync_playwright
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]/'docs'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1100,'height':650});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 html=(root/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (root/'style.css').read_text()+'</style>');page.set_content(html);page.wait_for_function('!!FT.Game?.cv',timeout=5000)
 page.evaluate('''()=>{FT.Game.startPractice();const w=FT.Game.world;w.props=[];let x=FT.campus.rooms[1].x0+300;w.fighters.forEach((f,i)=>Object.assign(f,{x:x+i*40,y:0,room:1,grounded:true,ground:null,state:'stand',face:1,vx:0,vy:0,inv:0,spawnInv:0}));const [a,d]=w.fighters;w.nets=[{id:w.nextId++,owner:a.id,team:a.team,room:1,x0:x+120,x1:x+168,y0:-180,y1:-12,life:270,age:8,hp:2,maxHp:2,escaped:[]}];FT.Fighter.applyHit(w,a,d,FT.fighters.canary.moves['5H'].hit[0],3,'5H');window.testEvents=[];const ev=w.ev.bind(w);w.ev=(t,o)=>{testEvents.push(t);ev(t,o)};}''')
 page.wait_for_function('testEvents.includes("nettrap")',timeout=4000);page.screenshot(path=str(root.parent/'screenshots'/'net_combo_1.3.1.png'))
 page.evaluate('''()=>{const w=FT.Game.world;const [a,d]=w.fighters;w.nets=[];w.props=[];const x=FT.campus.rooms[1].x0+300;Object.assign(a,{x,y:0,room:1,state:'stand',sf:0,grounded:true,face:1,vx:0,vy:0,hitstop:0,buf:{}});Object.assign(d,{x:x+380,y:0,room:1,state:'stand',sf:0,grounded:true,inv:0,spawnInv:0,netTrap:0,vx:0,vy:0,hitstop:0});testEvents.length=0;}''')
 page.keyboard.down('KeyD');page.keyboard.down('KeyO');page.wait_for_timeout(100);page.keyboard.up('KeyO');page.keyboard.up('KeyD');page.wait_for_function('testEvents.includes("ledburst")',timeout=4000);page.wait_for_function('FT.Game.renderers.some(r=>r.fx.some(f=>f.kind==="hitCore"||f.kind==="spark"))',timeout=2000);page.screenshot(path=str(root.parent/'screenshots'/'led_burst_1.3.1.png'))
 assert not errs,errs;print('Actual browser game: heavy launch enters net, side special contact emits rendered particles, no page errors.');b.close()
