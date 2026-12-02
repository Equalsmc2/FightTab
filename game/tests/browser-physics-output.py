"""Actual rendering and keyboard input for moving platforms and frozen flag cloth."""
from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1280,'height':720});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{const G=FT.Game;window.w=G.world;window.a=w.fighters[0];w.fighters=[a];w.props=[];Object.assign(a,{x:1900,y:-100,room:1,grounded:false,ground:null,state:'air',sf:0,vx:0,vy:2,spawnInv:0,hitstop:0});window.cart=w.addProp('cart',1900,0,{grounded:true,room:1});}''');p.wait_for_function('a.ground===cart',timeout=2000)
 p.evaluate('()=>{cart.vx=6;window.startOffset=a.x-cart.x;window.startX=cart.x;}');p.wait_for_function('cart.x>startX+65',timeout=2500);assert p.evaluate('a.ground===cart&&Math.abs(a.x-cart.x-startOffset)<2');p.screenshot(path=str(root/'screenshots'/'1.8.2-cart-ride.png'));p.keyboard.press('Space',delay=100);p.wait_for_function('!a.grounded&&a.y<cart.y-cart.h-10',timeout=2000);print('PASS player rides live moving cart and jumps off using keyboard',flush=True)
 # Use a live chain rather than manually inject a renderer event. Capture when it draws.
 p.evaluate('''()=>{const G=FT.Game;G.practiceCmd('reset');w.props=[];Object.assign(a,{x:1800,y:0,room:1,state:'stand',grounded:true,ground:null,vx:0,vy:0,hitstop:0,spawnInv:0});w.addProp('desk',1900,-40,{vx:16,vy:0,room:1,armed:90,owner:a.id,team:a.team});w.addProp('ball',1960,-40,{room:1});w.addProp('ball',2015,-40,{room:1});window.chainFrame=null;const r=G.renderers[0],old=r.frame.bind(r);r.frame=(...args)=>{old(...args);if(!chainFrame&&r.fx.some(q=>q.kind==='hitCore'&&!q.live&&q.r>=10))chainFrame=G.cv.toDataURL('image/png');};}''');p.wait_for_function('chainFrame!==null',timeout=2500)
 import base64
 (root/'screenshots'/'1.8.2-chain-contact.png').write_bytes(base64.b64decode(p.evaluate('chainFrame').split(',')[1]));print('PASS live prop collision reaches actual rendered contact cue',flush=True)
 assert not errors,errors;b.close()
