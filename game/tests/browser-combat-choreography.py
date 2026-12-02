"""Actual keyboard inputs in the practice game and canvas renderer, with local scripts inlined for sandbox Chromium."""
import os,re,base64,io,json
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540}); errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 docs=root/'docs';html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>');p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{const w=FT.Game.world,ev=w.ev.bind(w);window.hits=[];window.swings=[];w.ev=(t,e)=>{if(t==='hit'&&e.by===w.fighters[0].id)hits.push(e.move);if(t==='swing'&&e.id===w.fighters[0].id)swings.push(e.move);ev(t,e)}}''')
 p.evaluate("""()=>{window.capture=[];window.drawn=[];window.record=false;let t=0;const A=FT.CanaryAnim,orig=A.pose;A.pose=function(f,o){const pose=orig(f,o);if(f.id===FT.Game.world?.fighters[0]?.id&&f.state==='attack'){drawn.push({move:f.move,sf:f.sf,smear:!!pose.smear,bold:!!pose.smear?.[2]?.bold});}return pose;};const cv=document.createElement('canvas');cv.width=576;cv.height=324;const c=cv.getContext('2d');function step(now){if(record&&now-t>=16&&capture.length<220){t=now;const f=FT.Game.world.fighters[0];c.imageSmoothingEnabled=false;c.drawImage(FT.Game.cv,0,0,576,324);capture.push({img:cv.toDataURL('image/jpeg',.82),move:f.move,sf:f.sf});}requestAnimationFrame(step);}requestAnimationFrame(step);}""")
 out=root/'tools/animation/choreography-review';out.mkdir(exist_ok=True)
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
 def save(label,frames):
  ims=[]
  for x in frames:
   im=Image.new('RGB',(576,348),'#172330');im.paste(Image.open(io.BytesIO(base64.b64decode(x['img'].split(',')[1]))).convert('RGB'),(0,24));ImageDraw.Draw(im).text((8,4),f'{label}    {x.get("move") or ""}  {x.get("sf") or 0}',font=font,fill='#f5e4b9');ims.append(im.quantize(colors=96,method=Image.Quantize.FASTOCTREE))
  if ims:ims[0].save(out/f'combo-{label}.gif',save_all=True,append_images=ims[1:],duration=23,loop=0,disposal=2,optimize=False)
 def setup(air=False,dist=35):
  p.evaluate('''([air,dist])=>{const G=FT.Game,w=G.world,x=FT.campus.rooms[1].x0+300;G.practiceCmd('reset');G.settings.autoCombos=true;w.props=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*dist,y:air?-220:0,face:i?-1:1,room:1,vx:0,vy:0,state:air?'air':'stand',grounded:!air,ground:null,spawnInv:0});hits.length=swings.length=0;}''',[air,dist])
 routes=p.evaluate('''()=>({...FT.fighters.canary.autoRoutes,P:FT.fighters.canary.pursuitRoute})''')
 for label,route in routes.items():
  setup(label.startswith('j'))
  p.evaluate('()=>{drawn.length=0;capture.length=0;record=true;}')
  key={'L':'j','M':'k','H':'l','P':'j'}[label[-1]]
  if label=='P':p.keyboard.down('w')
  p.keyboard.press(key,delay=22)
  if label=='P':p.keyboard.up('w')
  for i,move in enumerate(route):
   p.wait_for_function('(m)=>hits.includes(m)',arg=move,timeout=1800)
   if i+1<len(route):p.keyboard.press(key,delay=25)
  assert p.evaluate('hits.slice()')==route,(label,p.evaluate('hits'))
  p.wait_for_timeout(260)
  observed=p.evaluate('()=>{record=false;return {frames:capture.slice(),drawn:drawn.slice()};}')
  print('RENDERED BOLD SMEARS',label,sorted(set(x['move'] for x in observed['drawn'] if x['bold'])),flush=True)
  save(label,observed['frames'])
  print('PASS keyboard/render:',label,route,flush=True)
 setup(False,dist=350);p.keyboard.down('d');p.wait_for_function('FT.Game.world.fighters[0].vx>=5',timeout=1500);p.keyboard.press('j',delay=30);p.keyboard.up('d');p.wait_for_function('swings.length>0',timeout=1500);assert p.evaluate('swings[0]')=='6L';print('PASS running forward J uses 6L',flush=True)
 assert not errors,errors;b.close()
