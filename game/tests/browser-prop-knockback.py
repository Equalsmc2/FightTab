"""Keyboard-driven checks of actual prop launch and the preserved fighter pursuit."""
from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{const w=FT.Game.world,ev=w.ev.bind(w);window.strikes=[];w.ev=(t,e)=>{if(t==='strikeprop'){const q=w.prop(e.id);strikes.push([q.kind,w.fighters[0].move,q.vx,q.vy,q.y]);}ev(t,e)}}''')
 def setup(kind,auto,y,xoff):
  p.evaluate('''([kind,auto,y,off])=>{const G=FT.Game,w=G.world,f=w.fighters[0],x=FT.campus.rooms[1].x0+300;G.practiceCmd('reset');G.settings.autoCombos=auto;w.props=[];w.fighters=w.fighters.filter(q=>q===f);Object.assign(f,{x,y:0,room:1,face:1,vx:0,vy:0,grounded:true,ground:null,state:'stand',sf:0,spawnInv:0,hitstop:0});w.addProp(kind,x+off,y,{grounded:y===0});strikes.length=0;}''',[kind,auto,y,xoff])
 def strike(kind,auto,key='j',up=True,y=0,xoff=40):
  setup(kind,auto,y,xoff)
  if up:p.keyboard.down('w')
  p.keyboard.press(key,delay=25)
  if up:p.keyboard.up('w')
  p.wait_for_function('strikes.length>0',timeout=2500)
  r=p.evaluate('strikes[0]');print(r,flush=True);return r
 a=strike('chair',False,y=-40,xoff=20);c=strike('chair',True,y=-40,xoff=20);assert a[1]=='8L' and c[1]=='liftPalm' and abs(a[3]-c[3])<1e-8
 for k in ['desk','cart']:
  a=strike(k,True,xoff=40);assert a[3]<0
  p.wait_for_function('FT.Game.world.props[0].y<-1',timeout=1200)
  if k=='cart':p.screenshot(path=str(root/'screenshots'/'1.5.11-cart-lift.png'))
 for k in ['vending','locker']:
  a=strike(k,True,xoff=42);assert a[3]==0
  c=strike(k,True,key='l',xoff=42);assert c[3]<0
  p.wait_for_function('FT.Game.world.props[0].y<-1',timeout=1200)
 a=strike('cart',True,up=False,xoff=40);assert a[3]==0 and a[2]>0
 assert not errors,errors;b.close()
