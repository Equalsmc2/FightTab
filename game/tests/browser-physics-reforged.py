"""Actual keyboard-driven heavy attack at different heights, plus live stacked props and rolling."""
from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1200,'height':675});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{const w=FT.Game.world,ev=w.ev.bind(w);window.strikes=[];w.ev=(t,e)=>{if(t==='strikeprop'){const q=w.prop(e.id);strikes.push([q.kind,w.fighters[0].move,q.vx,q.av,w.fighters[0].y]);}ev(t,e)}}''')
 def setup(y):
  p.evaluate('''y=>{const G=FT.Game,w=G.world,f=w.fighters[0],x=FT.campus.rooms[1].x0+300;G.practiceCmd('reset');w.props=[];w.fighters=w.fighters.filter(q=>q===f);Object.assign(f,{x,y,room:1,face:1,vx:0,vy:0,grounded:false,ground:null,state:'air',sf:0,spawnInv:0,hitstop:0});w.addProp('vending',x+40,0,{grounded:true});strikes.length=0;}''',y)
 setup(-72);p.keyboard.press('l',delay=25);p.wait_for_function('strikes.length>0',timeout=2000);low=p.evaluate('strikes[0]');p.wait_for_timeout(650);print('LOW',low,p.evaluate('FT.Game.world.props[0].ang'),flush=True);assert abs(p.evaluate('FT.Game.world.props[0].ang'))<.12
 setup(-100);p.keyboard.press('l',delay=25);p.wait_for_function('strikes.length>0',timeout=2000);high=p.evaluate('strikes[0]');print('HIGH',high,flush=True);assert high[3]>low[3];p.wait_for_function('FT.Game.world.props[0].ang>.3',timeout=2000);p.screenshot(path=str(root/'screenshots'/'1.6.0-vending-tipping.png'));p.wait_for_function('Math.abs(FT.Game.world.props[0].ang-Math.PI/2)<.02',timeout=2000);p.screenshot(path=str(root/'screenshots'/'1.6.0-vending-fallen.png'));print('PASS real aerial heavy tips cabinet, low strike does not',flush=True)
 p.evaluate('''()=>{const w=FT.Game.world,f=w.fighters[0];w.props=[];Object.assign(f,{x:1700,y:0,room:1,state:'stand',grounded:true,ground:null,vx:0,vy:0,hitstop:0});const top=w.addProp('book',1900,-50,{grounded:true}),q=w.addProp('cart',1900,0,{grounded:true,vx:5});top.ground=q;}''');p.wait_for_function('FT.Game.world.props[1].x>1950',timeout=2000);assert p.evaluate('Math.abs(FT.Game.world.props[0].x-FT.Game.world.props[1].x)<.05 && FT.Game.world.props[0].ground===FT.Game.world.props[1]');p.screenshot(path=str(root/'screenshots'/'1.6.0-moving-stack.png'));print('PASS live moving cart supports book',flush=True)
 assert not errors,errors;b.close()
