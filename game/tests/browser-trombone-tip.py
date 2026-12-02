from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs';out=root/'screenshots'/'trombone-tip';out.mkdir(exist_ok=True,parents=True)
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.setup=(dist=24,face=1)=>{const G=FT.Game,w=G.world,x=1900;G.practiceCmd('reset');G.settings.autoCombos=false;G.settings.intense=true;w.props=[];w.stops=[];w.nets=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*dist*face,y:0,face:i?-face:face,room:w.roomAt(x+i*dist*face,-30),uniform:i,vx:0,vy:0,state:'stand',sf:0,grounded:true,ground:null,spawnInv:0,hitstop:0,held:0,buf:{},carry:null,banner:-1,tromb:0});G.renderers[0].fx=[];G.renderers[0].anims.clear();window.w=w;window.f=w.fighters[0];window.d=w.fighters[1];window.r=G.renderers[0];};}''')
 for face in [-1,1]:
  for contact in [False,True]:
   p.evaluate("""([face,contact])=>{setup(440,face);const a=face*Math.PI/4;window.t=w.addProp('trombone',1900,-180,{ang:a,flip:face<0?1:0,owner:f.id,instrumentOwner:f.id,team:f.team});f.tromb=t.id;w.addProp('book',t.x+(contact?45:-5)*face,t.y-t.h/2+(contact?35:60)+4);window.strokeResult=null;const orig=w.strokeInstrument;w.strokeInstrument=function(p,f){const before={vx:p.vx,vy:p.vy};orig.call(this,p,f);window.strokeResult={ext:p.ext,dvx:p.vx-before.vx,dvy:p.vy-before.vy,contact:this.events.at(-1)?.contact};};}""",[face,contact]);p.keyboard.press('o',delay=30);p.wait_for_function('strokeResult!==null',timeout=2500);result=p.evaluate('strokeResult');assert result['ext'],result
   if contact: assert result['contact'] and result['dvx']*face<-3 and result['dvy']<-3,result
   else: assert not result['contact'] and abs(result['dvx'])<.001 and abs(result['dvy'])<.001,result
   p.screenshot(path=str(out/f'tip-{face}-{contact}.png'));print('PASS keyboard slide',face,'direct contact' if contact else 'near miss',result,flush=True)
 assert not errors,errors;b.close()
