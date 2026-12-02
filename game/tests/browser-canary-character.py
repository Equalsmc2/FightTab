from pathlib import Path
import os,re,base64,io,json
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1];docs=root/'docs';out=root/'tools/animation/canary-review';out.mkdir(exist_ok=True)
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1100,'height':630});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.drawn=[];const A=FT.CanaryAnim,orig=A.pose;A.pose=function(f,o){const r=orig(f,o);if(f.id===FT.Game.world.fighters[0].id){const c=A.celFor(f,o);drawn.push({move:f.move,state:f.state,phase:c.phase,name:c.name,lean:r.lean,face:f.face,uniform:o?.uniform});if(drawn.length>2400)drawn.shift();}return r;};window.capture=[];window.record=false;const tmp=document.createElement('canvas');tmp.width=768;tmp.height=432;const ctx=tmp.getContext('2d');let i=0;function step(){if(record&&i++%2===0&&capture.length<180){ctx.imageSmoothingEnabled=false;ctx.drawImage(FT.Game.cv,0,0,768,432);const f=FT.Game.world.fighters[0];capture.push({data:tmp.toDataURL('image/png'),state:f.state,move:f.move,sf:f.sf});}requestAnimationFrame(step);}requestAnimationFrame(step);}''')
 def setup(air=False,dist=210,face=1,uniform=0):
  p.evaluate('''([air,dist,face,uniform])=>{const G=FT.Game,w=G.world,x=FT.campus.rooms[1].x0+300;G.practiceCmd('reset');G.settings.autoCombos=false;w.props=[];w.stops=[];w.nets=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*dist*face,y:air?-260:0,face:i?-face:face,room:1,uniform:i?1-uniform:uniform,vx:0,vy:0,state:air?'air':'stand',sf:0,grounded:!air,ground:null,spawnInv:0,hitstop:0,held:0,buf:{},carry:null,banner:-1,tromb:0,stopCharge:0,lassoUsed:false});drawn.length=0;}''',[air,dist,face,uniform]);p.wait_for_timeout(35)
 def press(key,d=None):
  if d:p.keyboard.down(d)
  p.keyboard.press(key,delay=22)
  if d:p.keyboard.up(d)
 def startrec():p.evaluate('()=>{capture.length=0;record=true;}')
 def endrec(label):
  frames=p.evaluate('()=>{record=false;return capture.slice();}');return [(label,x) for x in frames]
 def gif(name,frames):
  imgs=[]
  for label,x in frames:
   raw=Image.open(io.BytesIO(base64.b64decode(x['data'].split(',')[1]))).convert('RGB');im=Image.new('RGB',(768,460),'#172330');im.paste(raw,(0,28));ImageDraw.Draw(im).text((8,5),f'{label}   /   {x["state"]} {x.get("move") or ""} {x["sf"]}',font=font,fill='#f5e4b9');imgs.append(im)
  if imgs:imgs[0].save(out/name,save_all=True,append_images=imgs[1:],duration=33,loop=0,disposal=2,optimize=True)
 normal=[];shots=[];captures=[]
 # All 21 direct normal moves, including 3 aerial neutrals, using actual keyboard. Alternate directions/uniforms.
 for air in [False,True]:
  for direction in (['5','6','8','2'] if not air else ['','8','2']):
   for strength,key in [('L','j'),('M','k'),('H','l')]:
    mid=('j'+direction if air else direction)+strength
    face=-1 if len(normal)%2 else 1;setup(air,210,face,len(normal)%2)
    d={'6':'a' if face<0 else 'd','8':'w','2':'s'}.get(direction)
    demo=mid in ['5H','8H','2M','j8H'];
    if demo:startrec()
    press(key,d)
    p.wait_for_function('(m)=>drawn.some(x=>x.move===m&&x.phase==="contact")',arg=mid,timeout=3500)
    normal.append(mid);print('PASS actual keyboard and rendered active cel',mid,'face',face,flush=True)
    if demo:p.wait_for_timeout(420);captures+=endrec(mid)
    if mid in ['5H','8H','j8H']:p.screenshot(path=str(out/f'game-{mid}.png'))
 gif('Canary_Gameplay_Attacks.gif',captures)
 # Each special and the charged watch, rendered from actual keyboard commands; no forced state transitions.
 captures=[]
 for label,key,dir,state in [('LED scatter','o','d','led'),('Trombone','o',None,'toss'),('Counter','o','s','counter'),('Gym net','o','w','lasso')]:
  setup(False,240,1,0);startrec();press(key,dir);p.wait_for_function('(s)=>drawn.some(x=>x.state===s)',arg=state,timeout=2500);p.wait_for_timeout(550);captures+=endrec(label);print('PASS actual keyboard and rendered special',state,flush=True)
 setup(False,240,1,0);startrec();p.keyboard.down('e');p.wait_for_function('drawn.some(x=>x.state==="stopwind")');p.wait_for_function('FT.Game.world.fighters[0].stopCharge>=FT.fighters.canary.stop.minCharge',timeout=5000);p.keyboard.up('e');p.wait_for_timeout(140);p.keyboard.press('e',delay=50);p.wait_for_function('drawn.some(x=>x.name==="stopped time composure")',timeout=3500);p.wait_for_timeout(260);captures+=endrec('Watch charge / time stop');gif('Canary_Gameplay_Abilities.gif',captures);print('PASS real watch charging and activation',flush=True)
 assert not errors,errors;b.close()
