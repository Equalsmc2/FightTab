from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1280,'height':720});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{const G=FT.Game,w=G.world;w.opt.mode='rivalry';w.flagHomes=FT.campus.flagSpawns.map(p=>p[1]);w.banners.forEach(b=>w.resetBanner(b));w.props=[];window.place=(f,x,y)=>Object.assign(f,{x,y,room:w.roomAt(x,y-30),vx:0,vy:0,grounded:true,ground:null,state:'stand',face:1,spawnInv:0,held:0,buf:{}});const a=w.fighters[0],d=w.fighters[1],b=w.banners[1];place(a,b.x-18,b.y);place(d,b.x-500,b.y);d.team=0;G.practice.dummy='stand';}''')
 p.wait_for_timeout(400);p.screenshot(path=str(root/'screenshots'/'1.8.0-roof-flag.png'));p.keyboard.press('i',delay=40);p.wait_for_function('FT.Game.world.banners[1].state==="carried"');p.wait_for_timeout(300);p.screenshot(path=str(root/'screenshots'/'1.8.0-flag-carry.png'))
 p.keyboard.down('a');p.wait_for_timeout(160);p.keyboard.press('b',delay=30);p.keyboard.up('a');p.wait_for_function('FT.Game.world.banners[1].state==="thrown"');p.screenshot(path=str(root/'screenshots'/'1.8.0-flag-throw.png'))
 # Explicitly catch the thrown flag with the second local player using real keyboard input.
 p.evaluate('''()=>{const G=FT.Game,w=G.world,b=w.banners[1],a=w.fighters[0],d=w.fighters[1];G.seats[1].ctrl='kb2';G.locals.push(G.seats[1]);place(d,b.x-38,FT.campus.ROOF_Y);place(a,b.x+200,FT.campus.ROOF_Y);d.face=1;}''');p.keyboard.press('Enter',delay=50);p.wait_for_function('FT.Game.world.banners[1].carrier===FT.Game.world.fighters[1].id',timeout=2000);
 p.evaluate('''()=>{const w=FT.Game.world,d=w.fighters[1],s=FT.campus.stands[0];place(d,s.x,0)}''');p.wait_for_function('FT.Game.world.match.score[0]===1');assert p.evaluate('FT.Game.world.banners[1].y')==-1080
 assert not errors,errors;print('PASS roof spawn, keyboard grab, throw, teammate catch, home capture, roof respawn; no page errors');b.close()
