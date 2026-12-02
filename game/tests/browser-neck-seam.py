"""Real game render of the reported face-to-face idle stance, guard and attack."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,os,sys
root=Path(__file__).resolve().parents[1];docs=root/'docs';out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click();p.wait_for_function('FT.Game.world?.fighters?.length===2');
 p.evaluate('''()=>{const G=FT.Game,w=G.world,x=FT.campus.rooms[1].x0+360;G.practiceCmd('reset');w.props=[];w.stops=[];w.nets=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*55,y:0,face:i?-1:1,room:1,uniform:i,vx:0,vy:0,state:'stand',sf:0,grounded:true,ground:null,spawnInv:0,hitstop:0,held:0,buf:{},carry:null,banner:-1});}''');p.wait_for_timeout(300);p.screenshot(path=str(out/'idle.png'));
 p.keyboard.down('u');p.wait_for_timeout(180);p.screenshot(path=str(out/'guard.png'));p.keyboard.up('u');p.keyboard.press('j',delay=30);p.wait_for_timeout(90);p.screenshot(path=str(out/'attack.png'));p.wait_for_timeout(400);p.keyboard.down('d');p.wait_for_timeout(300);p.keyboard.up('d');p.screenshot(path=str(out/'movement.png'));assert not errors,errors;print('PASS live face-to-face stance, guard, attack and movement captures; no page errors');b.close()
