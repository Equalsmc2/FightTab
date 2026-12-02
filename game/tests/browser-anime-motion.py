from pathlib import Path
import os,re,base64,io,sys
from playwright.sync_api import sync_playwright
from PIL import Image
root=Path(__file__).resolve().parents[1]; baseline=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
def run(browser,base,tag):
 docs=base/'docs';html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
 p=browser.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.record=false;window.capture=[];window.drawn=[];window.hits=[];const A=FT.CanaryAnim,orig=A.pose;A.pose=function(f,o){const r=orig(f,o);if(f.id===FT.Game.world?.fighters[0]?.id){const c=A.celFor(f,o);drawn.push({move:f.move,state:f.state,phase:c.phase,name:c.name,lean:r.lean,sf:f.sf,face:f.face});if(drawn.length>2400)drawn.shift();}return r;};const w=FT.Game.world,ev=w.ev.bind(w);w.ev=(t,e)=>{if(t==='hit'&&e.by===w.fighters[0].id)hits.push({...e});ev(t,e);};const tmp=document.createElement('canvas');tmp.width=768;tmp.height=432;const ctx=tmp.getContext('2d');let last=0;function step(now){if(record&&now-last>=30&&capture.length<240){last=now;ctx.imageSmoothingEnabled=false;ctx.drawImage(FT.Game.cv,0,0,768,432);const f=FT.Game.world.fighters[0];capture.push({data:tmp.toDataURL('image/png'),state:f.state,move:f.move,sf:f.sf,x:f.x,face:f.face});}requestAnimationFrame(step);}requestAnimationFrame(step);}''')
 def setup(dist=230,face=1,uniform=0):
  p.evaluate('''([dist,face,uniform])=>{const G=FT.Game,w=G.world,x=FT.campus.rooms[1].x0+400;G.practiceCmd('reset');G.settings.autoCombos=false;w.props=[];w.stops=[];w.nets=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*dist*face,y:0,face:i?-face:face,room:1,uniform:i?1-uniform:uniform,vx:0,vy:0,state:'stand',sf:0,grounded:true,ground:null,spawnInv:0,hitstop:0,held:0,buf:{},carry:null,banner:-1,tromb:0});drawn.length=0;hits.length=0;}''',[dist,face,uniform]);p.wait_for_timeout(350)
 def start():p.evaluate('()=>{capture.length=0;record=true;}')
 def end(label):
  frames=p.evaluate('()=>{record=false;return capture.slice();}');imgs=[Image.open(io.BytesIO(base64.b64decode(x['data'].split(',')[1]))).convert('RGB') for x in frames]
  assert len(imgs)>=5,(label,len(imgs));imgs[0].save(out/f'{tag}-{label}.gif',save_all=True,append_images=imgs[1:],duration=34,loop=0,disposal=2,optimize=True);print(tag,label,len(imgs),'frames',flush=True)
 setup();start();p.wait_for_timeout(1250);end('idle');assert p.evaluate('drawn.some(x=>x.name==="idle")')
 setup(500);start();p.keyboard.down('d');p.wait_for_timeout(950);p.keyboard.up('d');p.wait_for_timeout(180);end('run');assert p.evaluate('drawn.some(x=>x.name.startsWith("run "))');print(tag,'max run lean',p.evaluate('Math.max(...drawn.filter(x=>x.name.startsWith("run ")).map(x=>x.lean))'),flush=True)
 for face,uniform in [(1,0),(-1,1)]:
  setup(29,face,uniform);start();p.keyboard.press('l',delay=20);p.wait_for_function('hits.some(x=>x.move==="5H")',timeout=2500);p.wait_for_timeout(700);end('heavy' if face==1 else 'heavy-left');assert p.evaluate('drawn.some(x=>x.move==="5H"&&x.phase==="contact")');print(tag,'5H landed',face,uniform,flush=True)
  if tag=='new': assert p.evaluate('drawn.some(x=>x.move==="5H"&&x.phase==="contact"&&x.lean===-32)')
 assert not errors,errors;p.close()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);run(b,baseline,'old');run(b,root,'new');b.close()
