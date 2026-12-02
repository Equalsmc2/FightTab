from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{const w=FT.Game.world,f=w.fighters[0],sw=FT.campus.switches[0],l=FT.campus.lifts[0];w.props=[];w.fighters=w.fighters.filter(q=>q===f);Object.assign(w.lifts[0],{y:l.yTop,target:l.yTop});Object.assign(f,{x:sw.x-25,y:sw.y,room:sw.room,face:1,vx:0,vy:0,grounded:true,ground:null,state:'stand',spawnInv:0,hitstop:0});}''')
 p.keyboard.press('j',delay=70);p.wait_for_function('FT.Game.world.lifts[0].target===0',timeout=2000);print('PASS physical jab calls lift',flush=True)
 p.evaluate('''()=>{const w=FT.Game.world,f=w.fighters[0];w.props=[];w.stops=[];w.resumeRooms={};Object.assign(f,{x:1900,y:-150,room:1,state:'air',sf:0,grounded:false,ground:null,vx:0,vy:5,hitstop:0});w.addProp('led',1900,-120,{vx:8,vy:-2,av:.5,life:90,owner:f.id,room:1});w.beginStop(f,'full',240);}''')
 p.wait_for_function('FT.Game.world.fighters[0].ground?.kind==="led"',timeout=2000);p.keyboard.press('Space',delay=100);p.wait_for_function('!FT.Game.world.fighters[0].grounded && FT.Game.world.fighters[0].y < -126',timeout=2000);print('PASS actual jump off frozen LED',flush=True)
 p.evaluate('''()=>{const w=FT.Game.world,f=w.fighters[0],d=FT.campus.doors[0];w.stops=[];w.resumeRooms={};w.props=[];Object.assign(f,{x:d.x0-190,y:0,room:0,state:'stand',sf:0,grounded:true,ground:null,vx:0,vy:0,hitstop:0,face:1,frozen:false});w.addProp('cart',d.x0-39,d.y1,{grounded:true,vx:12,armed:80,owner:f.id});}''')
 p.wait_for_function('FT.Game.world.doors[0].state === "swing" && FT.Game.world.props[0].x-35 > FT.campus.doors[0].x1',timeout=3000)
 assert p.evaluate('FT.Game.world.props.length === 1 && FT.Game.world.props[0].vx > 0 && !FT.campus.breakables.some(k=>k.kind==="wall")');p.screenshot(path=str(root/'screenshots'/'fixed-doors-1.5.7.png'));print('PASS cart clears hinged door; no loose panel or breakable header',flush=True)
 p.wait_for_function('FT.Game.world.doors[0].state === "closed"',timeout=3000);print('PASS door closes after cart clears',flush=True)
 assert not errors,errors;b.close()
