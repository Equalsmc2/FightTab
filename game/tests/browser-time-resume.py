from playwright.sync_api import sync_playwright
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]/'docs'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1100,'height':650}); errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 html=(root/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (root/'style.css').read_text()+'</style>');page.set_content(html);page.wait_for_function('!!FT.Game?.cv',timeout=5000)
 page.evaluate('''()=>{FT.Game.startLocal({size:1,seed:11,locals:[{device:'kb1',team:0},{device:'kb2',team:1}]});let w=FT.Game.world;w.props=[];let x=FT.campus.rooms[1].x0+300;w.fighters.forEach((f,i)=>Object.assign(f,{x:x+i*180,y:0,room:1,grounded:true,ground:null,stopCharge:i?120:300,state:'stand',face:i?-1:1,vx:0,vy:0,inv:0,spawnInv:0}));window.resumeBall=w.addProp('ball',x+100,-80,{room:1,vx:0,vy:0});}''')
 page.wait_for_timeout(160)
 page.keyboard.press('e');page.wait_for_function('FT.Game.world.stops.length===1 && FT.Game.renderers[1].sightFrozen');old=page.evaluate('FT.Game.renderers[1].lastSight.toDataURL()')
 page.keyboard.down('d');page.wait_for_timeout(260);page.keyboard.up('d')
 page.evaluate('''()=>{const w=FT.Game.world;resumeBall.vx=12;resumeBall.vy=-3;resumeBall.grounded=false;resumeBall.ground=null;resumeBall.stopImpacts=[1];w.stops[0].t=1;}''')
 page.wait_for_function('FT.Game.world.resumeRooms[1]>0 && FT.Game.renderers.every(r=>r.resumeSight)');
 snap='''()=>({x:FT.Game.world.fighters.map(f=>f.x),ball:[resumeBall.x,resumeBall.y],images:FT.Game.renderers.map(r=>r.resumeSight?.toDataURL()),remaining:FT.Game.world.resumeRooms[1]})'''
 first=page.evaluate(snap);assert first['images'][1]!=old;assert first['remaining']>5,first['remaining'];
 page.keyboard.down('d');page.keyboard.down('ArrowRight');page.wait_for_timeout(70);second=page.evaluate(snap);assert second['remaining']>0,second['remaining'];assert first['images']==second['images'];assert first['x']==second['x'] and first['ball']==second['ball'];
 page.screenshot(path=str(root.parent/'screenshots'/'time-resume.png'))
 page.wait_for_function('!FT.Game.world.resumeRooms[1] && FT.Game.renderers.every(r=>!r.resumeSight)');page.wait_for_timeout(150);page.keyboard.up('d');page.keyboard.up('ArrowRight');assert page.evaluate('[resumeBall.x,resumeBall.y]')!=first['ball'];assert not errs,errs
 print('Real split-screen: both post-stop viewports show new, fixed scene; players and stored projectile remain stationary until reveal ends; projectile then moves; no page errors.')
 b.close()
