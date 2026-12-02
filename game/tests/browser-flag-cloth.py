"""Capture real in-game flag cloth at native pixel resolution and verify a keyboard throw.
Controlled rooftop setup, real game loop; GIF follows the flag, not a mock animation."""
from pathlib import Path
import re,os,base64,io
from PIL import Image
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1280,'height':720});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv')
 p.evaluate('''()=>{const G=FT.Game;G.startLocal({size:3,seed:1,locals:[{device:'kb1',team:0,name:'Player'}]});for(const s of G.seats)if(s.ctrl==='cpu')s.ctrl='dummy';window.w=G.world;window.a=w.fighters.find(f=>f.seat===G.locals[0].seat);window.flag=w.banners[1];const place=(f,x,y)=>Object.assign(f,{x,y,room:w.roomAt(x,y-30),vx:0,vy:0,face:1,grounded:true,ground:null,state:'stand',sf:0,held:0,buf:{},spawnInv:0,hitstop:0,inv:0});place(a,flag.x-30,flag.y);for(const f of w.fighters)if(f!==a)place(f,6500+f.seat*100,0);w.props=[];G.renderers[0].cam.init=false;const r=G.renderers[0],original=r.updateCamera.bind(r);r.updateCamera=(world,focus,dt)=>original(world,(flag.state==='thrown'||flag.state==='dropped')?flag:focus,dt);}''')
 p.wait_for_timeout(550)
 p.evaluate('''()=>{window.frames=[];window.cap=true;const cv=document.createElement('canvas');const d=FT.PixKit.DENSITY||1;cv.width=128*d;cv.height=100*d;const ctx=cv.getContext('2d');let last=0;function loop(t){if(!cap)return;const r=FT.Game.renderers[0];if(r.lr&&t-last>=49){last=t;const x=Math.round((flag.x-r.view.x)/FT.PixKit.PX*d),y=Math.round((flag.y-r.view.y)/FT.PixKit.PX*d);const sx=Math.max(0,Math.min(r.lr.width-cv.width,x-64*d)),sy=Math.max(0,Math.min(r.lr.height-cv.height,y-78*d));ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(r.lr,sx,sy,cv.width,cv.height,0,0,cv.width,cv.height);frames.push(cv.toDataURL('image/png'));}requestAnimationFrame(loop);}requestAnimationFrame(loop);}''')
 p.wait_for_timeout(550);p.keyboard.press('f',delay=70);p.wait_for_function('flag.carrier===a.id',timeout=2000);p.wait_for_timeout(250)
 p.keyboard.down('a');p.wait_for_timeout(1050);p.keyboard.up('a');p.keyboard.down('d');p.wait_for_timeout(700);p.keyboard.up('d');p.wait_for_timeout(450)
 p.keyboard.down('a');p.wait_for_timeout(250);p.keyboard.press('b',delay=55);p.keyboard.up('a');p.wait_for_function('flag.state==="thrown"',timeout=1600);p.wait_for_timeout(1000)
 frames=p.evaluate('()=>{cap=false;return frames;}');assert len(frames)>50,len(frames)
 # Actual stop activation by the local player with the free flag in the same room.
 p.evaluate('''()=>{Object.assign(a,{x:flag.x-45,y:FT.campus.ROOF_Y,room:flag.room,state:'stand',sf:0,grounded:true,ground:null,vx:0,vy:0,stopCharge:300,stopBank:300,held:0,buf:{}});}''')
 p.wait_for_timeout(200);p.keyboard.press('e',delay=80);p.wait_for_function('flag.frozen && w.stops.length>0',timeout=2600)
 snapshot='()=>JSON.stringify(FT.FlagCloth.points(FT.Game.renderers[0].flagCloth.get(flag)))'
 p.wait_for_timeout(100);frozen=p.evaluate(snapshot);p.wait_for_timeout(220);assert p.evaluate(snapshot)==frozen,'cloth moved during stop'
 p.keyboard.press('e',delay=80);p.wait_for_function('!flag.frozen && !w.stops.length',timeout=3500);p.wait_for_timeout(250);assert p.evaluate(snapshot)!=frozen,'cloth did not resume';assert not errors,errors
 print('PASS actual keyboard time stop holds the cloth mesh, then resumes it')
 imgs=[Image.open(io.BytesIO(base64.b64decode(f.split(',')[1]))).convert('RGB').resize((640,500),Image.Resampling.NEAREST) for f in frames]
 out=root/'screenshots'/'1.8.3-flag-cloth.gif';imgs[0].save(out,save_all=True,append_images=imgs[1:],duration=55,loop=0,disposal=2,optimize=False)
 # Contact sheet of sampled actual gameplay frames for visual review.
 sample=Image.new('RGB',(640*3,500*2));
 for i,k in enumerate([0,len(imgs)//5,2*len(imgs)//5,3*len(imgs)//5,4*len(imgs)//5,len(imgs)-1]):sample.paste(imgs[k],((i%3)*640,(i//3)*500))
 sample.resize((1200,625),Image.Resampling.LANCZOS).save(root/'screenshots'/'1.8.3-cloth-review.jpg',quality=92)
 print(f'PASS actual roof pickup, run, reversal, throw; {len(frames)} rendered frames; no page errors');b.close()
