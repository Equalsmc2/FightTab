from pathlib import Path
import base64,json,os,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2];out=root/'review'/'shoulder-carry';out.mkdir(exist_ok=True)
html=(root/'docs/index.html').read_text().replace('<head>','<head><base href="http://ft.local/">')
html=re.sub(r'<script src="([^?"]+)[^"]*">\s*</script>',lambda m:'<script>'+ (root/'docs'/m[1]).read_text().replace('</script','<\\/script')+'</script>',html)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('FT_ART_CHROMIUM','/usr/bin/chromium'),headless=True);page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  f=root/'docs'/r.request.url.split('ft.local/')[1].split('?')[0];r.fulfill(path=str(f)) if f.is_file() else r.fulfill(status=404,body='')
 page.route('http://ft.local/**',route);page.set_content(html);page.wait_for_function('!!window.FT?.Game?.cv')
 result=page.evaluate('''()=>{const G=FT.Game;G.startTrack({char:'canary'});G.paused=true;const w=G.world,f=G.local(),r=G.renderers[0],B=FT.util.B,o=w.addFighter({seat:1,team:1,char:'janny'}),imgs={};Object.assign(o,{x:f.x+26,y:f.y,room:f.room,state:'stand',grounded:true,face:-1,spawnInv:0,inv:0});f.inv=f.spawnInv=0;const tick=(bits={})=>{w.step(bits);r.syncMotion(w);r.consume(w.events);};const capture=key=>{r.updateCamera(w,f,1/60);r.frame(w,f,1/60,{localIds:[f.id],team:f.team,fxDt:1/60});imgs[key]=r.cv.toDataURL().split(',')[1];};tick({0:B.interact});for(let i=0;i<7;i++)tick();capture('lift');for(let i=0;i<25;i++)tick();capture('held');const carried=o.state;for(let i=0;i<20;i++)tick({0:B.right});capture('run');tick({0:B.jump});for(let i=0;i<9;i++)tick();capture('jump');tick({0:B.right|B.interact});const thrown=o.state;for(let i=0;i<5;i++)tick();capture('throw');return {imgs,carried,thrown,hp:o.hp,velocity:o.vx,owner:o.bodyThrow?.owner,held:o.heldBy};}''')
 for k,v in result.pop('imgs').items():(out/(k+'.png')).write_bytes(base64.b64decode(v))
 result['errors']=errors;print(json.dumps(result));assert result['carried']=='carried' and result['thrown']=='tumble' and not errors,result;(out/'browser-check.json').write_text(json.dumps(result,indent=2));b.close()
