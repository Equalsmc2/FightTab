from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{const w=FT.Game.world,[f,a]=w.fighters;w.props=[];for(const [o,x] of [[f,1900],[a,2400]])Object.assign(o,{x,y:0,face:1,room:w.roomAt(x,-30),state:'stand',grounded:true,ground:null,vx:0,vy:0,spawnInv:0,hitstop:0});w.addProp('trashcan',1935,0,{grounded:true});}''')
 p.keyboard.press('j',delay=25);p.wait_for_function('Math.abs(FT.Game.world.props[0].ang) > .9',timeout=2500);p.screenshot(path=str(root/'screenshots'/'1.6.2-trashcan-spin.png'));print('PASS real jab spins trash can',flush=True)
 def ally():p.evaluate('''()=>{const w=FT.Game.world,[f,a]=w.fighters;w.props=[];a.team=f.team;for(const [o,x] of [[f,1900],[a,1934]])Object.assign(o,{x,y:0,face:1,room:w.roomAt(x,-30),state:'stand',grounded:true,ground:null,vx:0,vy:0,spawnInv:0,hitstop:0,heldBy:0,carry:null,buf:{}});}''')
 ally();p.keyboard.press('f',delay=25);p.wait_for_function('FT.Game.world.fighters[1].state==="carried"',timeout=2000);p.screenshot(path=str(root/'screenshots'/'1.6.2-ally-carry.png'));p.keyboard.press('i',delay=25);p.wait_for_function('FT.Game.world.fighters[0].carry===null && FT.Game.world.fighters[1].heldBy===0',timeout=2000);print('PASS F teammate pickup and I throw',flush=True)
 p.wait_for_function('!(FT.Game.world.fighters[0].held & FT.util.B.grab)');ally();p.keyboard.press('i',delay=25);p.wait_for_function('FT.Game.world.fighters[1].state==="carried"',timeout=2000);print('PASS original I grab',flush=True)
 assert not errors,errors;b.close()
