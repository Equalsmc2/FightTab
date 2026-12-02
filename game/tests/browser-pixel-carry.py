"""Exercise actual F pickup and count the carried-prop draw calls in current pixel environment."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{const G=FT.Game,w=G.world,f=w.fighters[0],d=w.fighters[1];w.props=[];Object.assign(f,{x:1700,y:0,room:1,state:'stand',grounded:true,face:1,vx:0,vy:0,spawnInv:0});Object.assign(d,{x:2100,y:0,room:1});w.addProp('ball',1720,0,{grounded:true});}''')
 p.keyboard.press('f',delay=70);p.wait_for_function('FT.Game.world.fighters[0].carry?.type==="prop"');p.wait_for_timeout(200)
 draws=p.evaluate('''()=>{const G=FT.Game,w=G.world,f=w.fighters[0],id=f.carry.id;let count=0;const R=G.renderers[0],orig=R.drawPropPx;R.drawPropPx=function(ctx,p){if(p.id===id)count++;return orig.call(this,ctx,p)};try{G.renderers[0].frame(w,f,1/60,{localIds:[f.id],team:f.team});return count}finally{R.drawPropPx=orig}}''')
 assert draws==1,draws;p.screenshot(path=str(root/'screenshots'/'1.5.10-pixel-carry.png'));assert not errors,errors;print('PASS real F pickup; one carried prop draw per pixel frame; no browser errors');b.close()
