from playwright.sync_api import sync_playwright
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]/'docs'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1100,'height':650}); errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 html=(root/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (root/'style.css').read_text()+'</style>');page.set_content(html);page.wait_for_function('!!FT.Game?.cv',timeout=5000)
 page.evaluate('''()=>{FT.Game.startLocal({size:1,seed:11,locals:[{device:'kb1',team:0},{device:'kb2',team:1}]});let w=FT.Game.world;w.props=[];let x=FT.campus.rooms[1].x0+300;w.fighters.forEach((f,i)=>Object.assign(f,{x:x+i*200,y:0,room:1,grounded:true,ground:null,stopCharge:i?120:300,state:'stand',face:i?-1:1,vx:0,vy:0,inv:0,spawnInv:0}));}''')
 page.wait_for_timeout(150)
 page.keyboard.press('e');page.wait_for_function('FT.Game.world.stops.length===1 && FT.Game.world.fighters[1].frozen');page.wait_for_timeout(120)
 snap='''i=>{const G=FT.Game,r=G.renderers[i];return {frozen:r.sightFrozen,image:r.lastSight?.toDataURL()};}'''
 one=page.evaluate(snap,1);assert one['frozen'];page.wait_for_timeout(100);assert page.evaluate(snap,1)==one
 page.keyboard.press('Backslash');page.wait_for_function('FT.Game.world.stops.length===2 && FT.Game.world.fighters.every(f=>!f.frozen)');page.wait_for_function('FT.Game.renderers.every(r=>!r.sightFrozen)');assert page.evaluate(snap,1)['image']!=one['image']
 xs=page.evaluate('FT.Game.world.fighters.map(f=>f.x)');page.keyboard.down('d');page.keyboard.down('ArrowRight');page.wait_for_timeout(220);page.keyboard.up('d');page.keyboard.up('ArrowRight');new=page.evaluate('FT.Game.world.fighters.map(f=>f.x)');assert all(a+10<c for a,c in zip(xs,new)),(xs,new)
 # Keep testing quickly without waiting for actual real-time expiry.
 page.evaluate('''()=>{const w=FT.Game.world;w.stops.find(s=>s.owner===w.fighters[1].id).t=1}''');page.wait_for_function('FT.Game.world.fighters[1].frozen && !FT.Game.world.fighters[0].frozen');page.wait_for_function('FT.Game.renderers[1].sightFrozen');one=page.evaluate(snap,1);page.wait_for_timeout(100);assert page.evaluate(snap,1)==one
 page.evaluate('FT.Game.world.stops[0].t=1');page.wait_for_function('FT.Game.world.resumeRooms[1]>0 && FT.Game.renderers.every(r=>r.resumeSight)');page.wait_for_function('FT.Game.world.stops.length===0 && FT.Game.world.fighters.every(f=>!f.frozen)');page.wait_for_function('FT.Game.renderers.every(r=>!r.sightFrozen)');assert not errs,errs
 print('Split screen: second E releases only second viewport; both players walk simultaneously; independent expiry re-freezes second; final expiry restores both; no page errors.')
 b.close()
