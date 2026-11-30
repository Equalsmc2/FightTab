from playwright.sync_api import sync_playwright
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]/'docs'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1100,'height':650});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 html=(root/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (root/'style.css').read_text()+'</style>');page.set_content(html);page.wait_for_function('!!FT.Game?.cv',timeout=5000)
 page.evaluate('''()=>{FT.Game.startPractice();const w=FT.Game.world;w.props=[];let x=1900;w.fighters.forEach((f,i)=>Object.assign(f,{x:x+(i?165:-100),y:0,room:1,grounded:true,ground:null,state:'stand',face:i?-1:1,vx:0,vy:0,inv:0,spawnInv:0}));const [a,d]=w.fighters;const first=w.addProp('desk',x-40,-38,{vx:17,vy:0,owner:a.id,team:a.team,armed:90,room:1}),second=w.addProp('ball',x+15,-38,{room:1}),third=w.addProp('ball',x+75,-38,{room:1});window.chainResult={first:first.id,second:second.id,third:third.id,owner:a.id,target:d.id,events:[]};const ev=w.ev.bind(w);w.ev=(t,o={})=>{chainResult.events.push({...o,t});ev(t,o)};}''')
 page.wait_for_function('''()=>chainResult.events.some(e=>e.t==='hit'&&e.id===chainResult.target&&e.by===chainResult.owner&&e.move==='prop-ball')''',timeout=5000)
 data=page.evaluate('''()=>({events:chainResult.events.filter(e=>e.chain||e.t==='hit'),hp:FT.Game.world.fighter(chainResult.target).hp})''');assert data['hp']<100,data;assert len([e for e in data['events'] if e.get('chain')])>=2,data
 page.screenshot(path=str(root.parent/'screenshots'/'prop_chain_1.3.2.png'))
 assert not errs,errs;print('Actual browser: desk → ball → ball → fighter; target HP',data['hp'],'; two or more collision events; no page errors.');b.close()
