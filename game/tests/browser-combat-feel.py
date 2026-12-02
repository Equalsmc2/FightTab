from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{const w=FT.Game.world,ev=w.ev.bind(w);window.hits=[];window.swings=[];w.ev=(t,e)=>{if(t==='hit'&&e.by===w.fighters[0].id)hits.push({...e,stop:w.fighters[1].hitstop,low:w.fighters[1].hitLow});if(t==='swing'&&e.id===w.fighters[0].id)swings.push(e.move);ev(t,e)}}''')
 def setup(dist=24):
  p.evaluate('''dist=>{const G=FT.Game,w=G.world,x=FT.campus.rooms[1].x0+300;G.practiceCmd('reset');G.settings.autoCombos=true;w.props=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*dist,y:0,face:i?-1:1,room:1,vx:0,vy:0,state:'stand',grounded:true,ground:null,spawnInv:0,hitstop:0,held:0,buf:{}});hits.length=swings.length=0;}''',dist)
 for key,move,stop,low in [('j','5L',5,False),('k','5M',7,False),('l','5H',10,False),('j','6L',5,True)]:
  setup()
  if low:p.keyboard.down('d')
  p.keyboard.press(key,delay=20)
  if low:p.keyboard.up('d')
  p.wait_for_function('hits.length>0',timeout=2000);e=p.evaluate('hits[0]');assert e['move']==move and e['stop']==stop and e['low']==low,e
  p.screenshot(path=str(root/'screenshots'/f'1.7.0-{move}.png'));print('PASS',move,'hitstop',stop,'contact y',round(e['y'],1),'low',low,flush=True)
 setup();p.keyboard.press('l',delay=20);p.keyboard.press('k',delay=20);p.wait_for_function('swings.includes("5M")',timeout=1800);print('PASS early manual heavy to medium',flush=True)
 setup(400);p.keyboard.press('l',delay=20);p.keyboard.press('k',delay=20);p.wait_for_timeout(850);assert p.evaluate('swings')==['5H'];print('PASS no manual cancel on whiff',flush=True)
 assert not errors,errors;b.close()
