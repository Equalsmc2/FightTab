"""Real keyboard and canvas verification for v1.8.7. Capture actual game frames."""
from pathlib import Path
import os,re,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1];docs=root/'docs';out=root/'screenshots';out.mkdir(exist_ok=True)
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1120,'height':630});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.w=FT.Game.world;window.a=w.fighters[0];w.fighters=[a];w.props=[];window.slope=w.staticPlats.find(p=>p.kind==='stairs'&&p.y0===0);const x=slope.x1-15,y=w.surfaceY(slope,x);Object.assign(a,{x,y,vx:0,vy:0,face:-1,room:w.roomAt(x,y-30),grounded:true,ground:slope,state:'stand',sf:0,hitstop:0,spawnInv:0});}''')
 p.wait_for_timeout(260)
 p.evaluate('''()=>{window.capture=[];window.states=[];window.startY=a.y;let n=0;const cv=FT.Game.cv,tmp=document.createElement('canvas');tmp.width=896;tmp.height=504;const ctx=tmp.getContext('2d');function step(){if(n++%2===0){ctx.imageSmoothingEnabled=false;ctx.drawImage(cv,0,0,896,504);capture.push({data:tmp.toDataURL('image/png'),state:a.state,tick:a.sf,vx:a.vx,y:a.y,ground:a.ground?.kind});}if(n<74)requestAnimationFrame(step);}requestAnimationFrame(step);}''')
 p.keyboard.down('a');p.keyboard.down('s');p.keyboard.press('ShiftLeft',delay=20);p.wait_for_function('a.state==="slide"&&Math.abs(a.vx)>12',timeout=4000);p.wait_for_function('a.y>startY+140',timeout=4000);p.keyboard.up('s');p.wait_for_function('a.state!=="slide"',timeout=4000);p.keyboard.up('a');p.wait_for_function('capture.length>=37',timeout=12000);frames=p.evaluate('capture');assert any(x['ground']=='stairs' and x['state']=='slide' and abs(x['vx'])>12 for x in frames);assert any(x['state']=='slide' and x['tick']>=6 for x in frames);assert not errors,errors
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
 imgs=[]
 for x in frames:
  raw=Image.open(io.BytesIO(base64.b64decode(x['data'].split(',')[1]))).convert('RGB');im=Image.new('RGB',(896,534),'#202a34');im.paste(raw,(0,30));ImageDraw.Draw(im).text((10,6),f"ACTUAL GAMEPLAY  |  Down + Shift  |  {x['state']}  |  {abs(x['vx']):.1f} px/frame",font=font,fill='#f3e7ce');imgs.append(im)
 imgs[0].save(out/'1.8.7-downhill-slide.gif',save_all=True,append_images=imgs[1:],duration=33,loop=0,disposal=2,optimize=True);i=max(range(len(frames)),key=lambda i:abs(frames[i]['vx']) if frames[i]['state']=='slide' and frames[i]['ground']=='stairs' else -1);imgs[i].save(out/'1.8.7-downhill-slide.png');print('PASS real keyboard downhill slide, peak',max(abs(x['vx']) for x in frames),flush=True)
 # Actual desk passage with a deliberate slide from a dash, without touching the desk.
 p.evaluate('''()=>{w.props=[];Object.assign(a,{x:1700,y:0,vx:0,vy:0,face:1,room:1,grounded:true,ground:null,state:'stand',sf:0,hitstop:0,spawnInv:0});window.desk=w.addProp('desk',1795,0,{grounded:true});}''');p.wait_for_timeout(120);p.keyboard.down('d');p.keyboard.down('s');p.keyboard.press('ShiftLeft',delay=20);p.wait_for_function('a.state==="slide"&&a.x>desk.x+desk.w/2',timeout=4000);assert p.evaluate('desk.x===1795');p.keyboard.up('s');p.keyboard.press('Space',delay=50);p.wait_for_function('!a.grounded',timeout=2000);p.keyboard.up('d');print('PASS real keyboard slide under desk, no push, momentum jump',flush=True);assert not errors,errors;b.close()
