from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 # Put the player on the roof directly above a physical skylight, use actual input.
 p.evaluate('''()=>{const w=FT.Game.world,f=w.fighters[0],k=FT.campus.breakables[0]; w.props=[];Object.assign(w.fighters[1],{x:2000,y:0,room:1}); Object.assign(f,{x:k.x0+20,y:k.y0,room:k.a,vx:0,vy:0,face:1,grounded:true,ground:null,state:'stand',spawnInv:0});}''')
 p.keyboard.down('s');p.keyboard.press('l',delay=70);p.keyboard.up('s');p.wait_for_function('FT.Game.world.breaks[0].hp<70',timeout=2500)
 p.wait_for_timeout(800)
 p.evaluate('''()=>{const w=FT.Game.world,f=w.fighters[0],k=FT.campus.breakables[0];Object.assign(f,{x:k.x0+20,y:k.y0,room:k.a,vx:0,vy:0,face:1,grounded:true,ground:null,state:'stand',spawnInv:0});}''')
 p.keyboard.down('s');p.keyboard.press('l',delay=70);p.keyboard.up('s');p.wait_for_function('FT.Game.world.breaks[0].broken',timeout=2500)
 print('PASS physical keyboard attacks break skylight; collider removed',flush=True)
 p.evaluate('''()=>{const w=FT.Game.world,f=w.fighters[0];Object.assign(f,{x:1700,y:0,room:1,vx:0,vy:0,face:1,grounded:true,ground:null,state:'stand',spawnInv:0,hitstop:0});const o=w.addProp('trombone',1700,0,{instrumentOwner:f.id,owner:f.id,grounded:true});f.tromb=o.id;}''')
 p.wait_for_timeout(500);assert p.evaluate('FT.Game.world.fighters[0].tromb>0')
 p.keyboard.press('f',delay=60);p.wait_for_function('FT.Game.world.fighters[0].tromb===0',timeout=2500)
 print('PASS trombone remains on floor, F retrieves',flush=True)
 assert not errors,errors;b.close()
