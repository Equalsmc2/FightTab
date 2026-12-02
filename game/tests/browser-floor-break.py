from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()

 p.evaluate("""()=>{const w=FT.Game.world,f=w.fighters[0];w.props=[];w.fighters=[f];window.shatters=[];const ev=w.ev.bind(w);w.ev=(t,e)=>{if(t==='shatter')shatters.push({...e});ev(t,e)}}""")
 ids=p.evaluate('FT.campus.breakables.filter(k=>k.kind==="floor").map(k=>k.id)')
 for i in ids:
  def place():
   p.evaluate("""i=>{const w=FT.Game.world,f=w.fighters[0],k=FT.campus.breakables[i];Object.assign(f,{x:(k.x0+k.x1)/2,y:k.y0,room:k.a,vx:0,vy:0,face:1,grounded:true,ground:null,state:'stand',sf:0,spawnInv:0,hitstop:0});}""",i)
  place()
  p.keyboard.down('s');p.keyboard.press('l',delay=70);p.keyboard.up('s');p.wait_for_function('i=>FT.Game.world.breaks[i].hp<FT.campus.breakables[i].hp',arg=i,timeout=2500)
  p.wait_for_timeout(800);place()
  p.keyboard.down('s');p.keyboard.press('l',delay=70);p.keyboard.up('s');p.wait_for_function('i=>FT.Game.world.breaks[i].broken',arg=i,timeout=2500)
  assert p.evaluate('FT.Game.world.props.length===0')
  p.wait_for_function('i=>FT.Game.world.fighters[0].y>FT.campus.breakables[i].y1+20',arg=i,timeout=2500)
  p.screenshot(path=str(root/'screenshots'/f'1.5.11-floor-{i}.png'))
  print('PASS actual keyboard floor break, zero props, fall through',i,flush=True)
 assert p.evaluate('shatters.length===2 && shatters.every(e=>e.mat==="wood"&&e.kind==="floor")')
 assert not errors,errors;b.close()
