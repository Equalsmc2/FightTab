from pathlib import Path
import os,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs';out=root/'screenshots';out.mkdir(exist_ok=True)
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1100,'height':630});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.drawn=[];window.hits=[];const w=FT.Game.world,ev=w.ev.bind(w);w.ev=(t,e)=>{if(t==='hit'&&e.by===w.fighters[0].id)hits.push(e.move);ev(t,e)};const A=FT.CanaryAnim,orig=A.pose;A.pose=function(f,o){const r=orig(f,o);if(f===FT.Game.world.fighters[0]||f.id===FT.Game.world.fighters[0].id){const c=A.celFor(f,o);drawn.push({move:f.move,state:f.state,phase:c.phase,name:c.name,lean:r.lean,nl:r.nl,face:f.face,uniform:o?.uniform});if(drawn.length>1500)drawn.shift();}return r;};}''')
 def setup(air=False,dist=35,face=1):
  p.evaluate('''([air,dist,face])=>{const G=FT.Game,w=G.world,x=FT.campus.rooms[1].x0+300;G.practiceCmd('reset');w.props=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*dist*face,y:air?-250:0,face:i?-face:face,room:1,vx:0,vy:0,state:air?'air':'stand',grounded:!air,ground:null,spawnInv:0,hitstop:0,held:0,buf:{}});drawn.length=hits.length=0;}''',[air,dist,face])
 setup();p.wait_for_function('drawn.some(x=>x.name==="idle"&&x.lean===-5)');p.screenshot(path=str(out/'recovery-idle.png'));print('PASS new idle is rendered',flush=True)
 for move,key,air,direction,lean in [('6M','k',False,'d',8),('j8L','j',True,'w',-14),('j8M','k',True,'w',-30),('j8H','l',True,'w',-63)]:
  setup(air,20 if air else 75)
  p.keyboard.down(direction);p.keyboard.press(key,delay=22);p.keyboard.up(direction)
  p.wait_for_function('([m,l])=>drawn.some(x=>x.move===m&&x.phase==="contact"&&x.lean===l)',arg=[move,lean],timeout=3500)
  p.wait_for_function('(m)=>hits.includes(m)',arg=move,timeout=1600);p.screenshot(path=str(out/f'recovery-{move}.png'));print('PASS real keyboard, rendered contact and hit',move,flush=True)
 setup(False,200);p.evaluate('FT.Game.world.fighters[0].stopCharge=300');p.keyboard.press('e');p.wait_for_function('drawn.some(x=>x.name==="stopped time composure")',timeout=3500);p.screenshot(path=str(out/'recovery-stop.png'));p.keyboard.down('d');p.wait_for_function('drawn.some(x=>x.name.startsWith("run ")||x.name.startsWith("jog ")||x.name==="first step"||x.name==="push off")',timeout=2000);p.keyboard.up('d');print('PASS stopped-time pose, exits on movement',flush=True)
 assert not errors,errors;b.close()
