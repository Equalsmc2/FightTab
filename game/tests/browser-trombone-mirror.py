from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs';out=root/'screenshots'/'trombone-mirror';out.mkdir(exist_ok=True,parents=True)
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.setup=(dist=24,face=1)=>{const G=FT.Game,w=G.world,x=1900;G.practiceCmd('reset');G.settings.autoCombos=false;G.settings.intense=true;w.props=[];w.stops=[];w.nets=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*dist*face,y:0,face:i?-face:face,room:w.roomAt(x+i*dist*face,-30),uniform:i,vx:0,vy:0,state:'stand',sf:0,grounded:true,ground:null,spawnInv:0,hitstop:0,held:0,buf:{},carry:null,banner:-1,tromb:0});G.renderers[0].fx=[];G.renderers[0].anims.clear();window.w=w;window.f=w.fighters[0];window.d=w.fighters[1];window.r=G.renderers[0];};}''')
 for face in [-1,1]:
  p.evaluate('(face)=>setup(440,face)',face);p.wait_for_timeout(100);p.keyboard.press('o',delay=30);p.wait_for_function('f.tromb && w.prop(f.tromb)?.grounded && Math.abs(w.prop(f.tromb).av)<.001 && Math.abs(w.prop(f.tromb).vx)<.01',timeout=4000);p.evaluate('window.t=w.prop(f.tromb)');assert p.evaluate('Math.sin(t.ang)*(t.flip?-1:1)>.99');p.keyboard.press('o',delay=30);p.wait_for_function('t.ext && t.vy<-5 && !t.grounded',timeout=1500);p.screenshot(path=str(out/f'bounce-{face}.png'));print('PASS keyboard throw and slide floor bounce',face,flush=True)
 assert not errors,errors;b.close()
