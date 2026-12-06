from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
out=root/'review'/'door-polish'; out.mkdir(exist_ok=True); errors=[]
import re
inline=(root/'docs/index.html').read_text().replace('<head>','<head><base href="http://ft.local/">')
inline=re.sub(r'<script src="([^?"]+)[^"]*"></script>',lambda m:'<script>'+ (root/'docs'/m[1]).read_text().replace('</script','<\\/script')+'</script>',inline)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('FT_ART_CHROMIUM'),headless=True)
 page=b.new_page(viewport={'width':1280,'height':720})
 page.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  f=root/'docs'/r.request.url.split('ft.local/')[1].split('?')[0]
  r.fulfill(path=str(f)) if f.is_file() else r.fulfill(status=404,body='')
 page.route('http://ft.local/**',route)
 page.set_content(inline);page.wait_for_function('!!window.FT?.Game?.cv')
 page.evaluate("FT.Game.startLocal({size:1,school:0,diff:'normal',seed:5,time:99999})")
 page.wait_for_timeout(500)
 page.evaluate("""()=>{const g=FT.Game,w=g.world,f=w.fighters[0],d=FT.campus.backgroundDoors[0];Object.assign(f,{x:d.a.x,y:d.a.y,room:d.a.room,vx:0,vy:0,state:'stand',grounded:true,spawnInv:0});} """)
 page.wait_for_timeout(400);page.screenshot(path=str(out/'stairwell-live.png'))
 page.keyboard.down('f');page.wait_for_timeout(100);page.keyboard.up('f');page.wait_for_timeout(650)
 entry=page.evaluate('({room:FT.Game.world.fighters[0].room,state:FT.Game.world.fighters[0].state,cam:FT.Game.renderers[0].cam})')
 page.screenshot(path=str(out/'bathroom-live.png'))
 page.keyboard.down('f');page.wait_for_timeout(100);page.keyboard.up('f');page.wait_for_timeout(650)
 exit=page.evaluate('FT.Game.world.fighters[0].room')
 forced=page.evaluate("""()=>{const w=FT.Game.world,f=w.fighters[0],d=FT.campus.backgroundDoors[0];Object.assign(f,{x:d.a.x-40,y:0,room:d.a.room,vx:18,vy:-2,state:'tumble',hs:35,hitstop:0,grounded:false,bgLock:0});w.step({});return {room:f.room,vx:f.vx,hs:f.hs};}""")
 page.evaluate("FT.Game.startLocal({size:1,locals:[{device:'kb1',team:0,char:'canary',name:'One'},{device:'kb2',team:1,char:'janny',name:'Two'}],seed:5,time:99999})")
 page.evaluate("""()=>{const w=FT.Game.world,d=FT.campus.backgroundDoors[0];for(const f of w.fighters)Object.assign(f,{x:d.a.x+(f.seat?150:0),y:0,room:d.a.room,vx:0,vy:0,state:'stand',grounded:true});FT.BackgroundDoors.voluntary(w,w.fighters[0]);}""")
 page.wait_for_timeout(800)
 split=page.evaluate('FT.Game.renderers.map(r=>r.cam.room)')
 page.screenshot(path=str(out/'split-screen-live.png'))
 # Inspect the mirrored school and the shared door recovery in the real renderer.
 page.evaluate("FT.Game.startLocal({size:1,school:1,diff:'normal',seed:5,time:99999})")
 page.wait_for_timeout(300)
 page.evaluate("""()=>{const w=FT.Game.world,f=w.fighters.find(f=>f.team===1),d=FT.campus.backgroundDoors[1];Object.assign(f,{x:d.a.x,y:d.a.y,room:d.a.room,vx:0,vy:0,state:'stand',grounded:true,spawnInv:0});}""")
 page.wait_for_timeout(400);page.screenshot(path=str(out/'south-stairwell-live.png'))
 page.keyboard.down('f');page.wait_for_timeout(100);page.keyboard.up('f');page.wait_for_timeout(600)
 southEntry=page.evaluate('FT.Game.world.fighters.find(f=>f.team===1).room')
 southExpected=page.evaluate('FT.campus.backgroundDoors[1].b.room')
 assert southEntry==southExpected,(southEntry,southExpected)
 recovery=page.evaluate("""()=>{const w=FT.Game.world,f=w.fighters.find(f=>f.team===1),d=FT.campus.backgroundDoors[1],a=FT.campus.backgroundDoorLeaves.find(l=>l.id===d.id&&l.room===d.a.room),st=w.doorState(a);Object.assign(f,{x:d.b.x+90,y:d.b.y,room:d.b.room});st.state='closed';st.hp=3;w.strikeDoor(a,f,3);w.strikeDoor(a,f,3);for(let i=0;i<FT.SLAM_DOOR_FRAMES;i++)w.updateDoors();return {state:st.state,hp:st.hp,glass:st.glass,t:st.t};}""")
 assert recovery['state']=='closed' and recovery['hp']==3 and recovery['glass'],recovery
 # Capture native composition through the actual room cache.
 raw=page.evaluate("FT.PixCampus.bakeRoom(FT.campus.backgroundDoors[0].b.room).cv.toDataURL().split(',')[1]")
 import base64
 (out/'bathroom-native.png').write_bytes(base64.b64decode(raw))
 (out/'browser-check.json').write_text(json.dumps({'entry':entry,'exitRoom':exit,'forced':forced,'splitRooms':split,'errors':errors,'southEntry':southEntry,'recovery':recovery},indent=2))
 print(json.dumps({'entryRoom':entry['room'],'exitRoom':exit,'forced':forced,'splitRooms':split,'errors':errors,'southEntry':southEntry,'recovery':recovery}))
 assert entry['room']!=exit and forced['room']==entry['room'] and len(set(split))==2 and not errors
 b.close()

