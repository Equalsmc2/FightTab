"""Keyboard-driven running in two actual game builds; local HTML bridge for Chromium."""
from pathlib import Path
import os,re,base64,io,sys,json
from playwright.sync_api import sync_playwright
from PIL import Image
root=Path(__file__).resolve().parents[1]; baseline=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
def run(browser,base,tag):
 docs=base/'docs';html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
 p=browser.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{const A=FT.CanaryAnim,orig=A.pose;window.drawn=[];window.capture=[];window.record=false;A.pose=function(f,o){const r=orig(f,o);if(f.id===FT.Game.world?.fighters[0]?.id){const c=A.celFor(f,o),q=FT.CharReforged.preparePose(r);drawn.push({name:c.name,lean:q.lean,nl:q.nl,fl:q.fl,vx:f.vx});if(drawn.length>2000)drawn.shift();}return r;};const tmp=document.createElement('canvas');tmp.width=768;tmp.height=432;const ctx=tmp.getContext('2d');let last=0;function step(now){if(record&&now-last>=28&&capture.length<150){last=now;ctx.imageSmoothingEnabled=false;ctx.drawImage(FT.Game.cv,0,0,768,432);capture.push(tmp.toDataURL('image/png'));}requestAnimationFrame(step);}requestAnimationFrame(step);}''')
 for face,uniform in [(1,0),(-1,1)]:
  p.evaluate('''([face,uniform])=>{const G=FT.Game,w=G.world,x=FT.campus.rooms[1].x0+400;G.practiceCmd('reset');w.props=[];w.stops=[];w.nets=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*500*face,y:0,face:i?-face:face,room:1,uniform:i?1-uniform:uniform,vx:0,vy:0,state:'stand',sf:0,grounded:true,ground:null,spawnInv:0,hitstop:0,held:0,buf:{},carry:null,banner:-1,tromb:0});drawn.length=0;capture.length=0;}''',[face,uniform]);p.wait_for_timeout(250)
  p.evaluate('record=true');key='d' if face==1 else 'a';p.keyboard.down(key);p.wait_for_timeout(1050);p.keyboard.up(key);p.wait_for_timeout(150);p.evaluate('record=false');data=p.evaluate('({frames:capture,drawn:drawn.filter(x=>x.name.startsWith("run "))})');assert len(data['frames'])>=8,(tag,face,len(data['frames']));names=set(x['name'] for x in data['drawn']);assert len(names)>=4,(tag,face,names);flex=max(abs(x[l][1]) for x in data['drawn'] for l in ['nl','fl']);print(tag,face,'actual run poses',sorted(names),'max flex',flex,flush=True)
  if tag=='new':assert flex<=120,(face,flex)
  imgs=[Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGB') for x in data['frames']];imgs[0].save(out/f'{tag}-{face}.gif',save_all=True,append_images=imgs[1:],duration=33,loop=0,disposal=2,optimize=True)
 assert not errors,errors;p.close()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);run(b,baseline,'old');run(b,root,'new');b.close()
