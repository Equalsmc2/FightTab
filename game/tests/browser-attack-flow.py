from pathlib import Path
import os,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs';html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.spin=[];const A=FT.CanaryAnim,orig=A.pose;A.pose=function(f,o){const q=orig(f,o);if(f.id===FT.Game.world?.fighters[0]?.id&&f.state==='attack'&&f.move==='5H')spin.push({tick:f.sf,yaw:q.yaw||0,face:f.face});return q;}}''')
 for face in [1,-1]:
  p.evaluate('''face=>{const G=FT.Game,w=G.world,x=FT.campus.rooms[1].x0+380;G.practiceCmd('reset');G.settings.autoCombos=false;w.props=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*200*face,y:0,face:i?-face:face,room:1,vx:0,vy:0,state:'stand',sf:0,grounded:true,ground:null,spawnInv:0,hitstop:0,held:0,buf:{},carry:null,banner:-1});spin.length=0}''',face);p.wait_for_timeout(120);p.keyboard.press('l',delay=25);p.wait_for_function('spin.some(x=>x.tick>=12)',timeout=5000);q=p.evaluate('spin.slice()');assert all(x['face']==face for x in q);assert any(-290<x['yaw']<-235 and x['tick']<12 for x in q) and any(-220<x['yaw']<-150 and x['tick']<12 for x in q) and any(-130<x['yaw']<-70 and x['tick']<12 for x in q),q;print('PASS live keyboard full roundhouse',face,'rendered yaw',min(x['yaw'] for x in q),max(x['yaw'] for x in q),flush=True)
 assert not errs,errs;b.close()
