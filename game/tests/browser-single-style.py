"""Verify legacy preferences cannot restore retired art, with actual Chromium DOM/canvas.
Optional argument: baseline root, for exact rendered canvas comparison against v1.5.9."""
from pathlib import Path
import re,sys,hashlib,json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
def inline(root):
 docs=root/'docs';html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);return html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);errors=[]
 def page(r,old=False):
  p=b.new_page(viewport={'width':960,'height':540});p.on('pageerror',lambda e:errors.append(str(e)))
  # Mock only the persistent storage API on the otherwise opaque about:blank origin.
  seed={'style':'cute','envStyle':'vector','yomiStyleDefault':True,'reforgedStyleDefault':True,'shake':0.25,'autoCombos':False,'name':'Tester'} if old else {}
  init='<script>const mem=new Map([["fighttab.settings",'+json.dumps(json.dumps(seed))+']]);Object.defineProperty(window,"localStorage",{value:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)}});</script>'
  p.set_content(inline(r).replace('<head>','<head>'+init));p.wait_for_function('!!FT.Game?.cv');return p
 p=page(root,True)
 assert p.evaluate('''()=>{const s=FT.Game.settings;return s.shake===.25&&s.autoCombos===false&&s.name==='Tester'&& !('style'in s)&& !('envStyle'in s)&& !('yomiStyleDefault'in s)&& !('reforgedStyleDefault'in s)}''')
 p.click('[data-act=goSettings]');assert p.locator('[data-set=style], [data-set=envStyle]').count()==0
 assert p.get_by_text('Ground and aerial auto-combo assistance').count()==1
 p.evaluate('FT.Game.saveSettings()');assert p.evaluate('''()=>!('style'in JSON.parse(localStorage.getItem('fighttab.settings')))''')
 assert p.evaluate('''()=>FT.drawFighter===FT.CharReforged.draw && !FT.CharMin && !FT.CharYomi && !FT.Pixel && !FT.Renderer.prototype.frameVector''')
 p.screenshot(path=str(root/'screenshots'/'1.5.10-settings.png'));print('PASS saved style migration, settings UI and single live renderer',flush=True)
 def render(p):
  return p.evaluate('''()=>{const W=new FT.World({seed:42,mode:'practice'}),f=W.addFighter({seat:0,team:0,label:'Canary'}), cv=document.createElement('canvas');cv.width=960;cv.height=540;const R=new FT.Renderer(cv,{shake:0,labels:false,flashes:0,intense:0});Math.random=()=>0.5;const shots=[];for(const room of [1,4,7,8,11,16]){const r=FT.campus.rooms[room];Object.assign(f,{x:(r.x0+r.x1)/2,y:r.y1,room,grounded:true,state:'stand',vx:0,vy:0,spawnInv:0});R.cam.init=false;R.frame(W,f,0,{localIds:[]});shots.push(cv.toDataURL());}return shots}''')
 a=render(p)
 if len(sys.argv)>1:
  q=page(Path(sys.argv[1]));base=render(q);assert a==base,'default rendered scenes changed';q.close();print('PASS six default campus frames pixel-identical to v1.5.9',flush=True)
 # Even a stale script setting the retired options cannot change the actual rendering path.
 assert p.evaluate('''()=>{const R=FT.Game.renderers[0];R.settings.style='cute';R.settings.envStyle='vector';let called=0;const orig=R.framePixel;R.framePixel=function(...a){called++;return orig.apply(this,a)};try{R.frame(FT.Game.menuWorld,FT.Game.menuFocus,0);return called===1}finally{R.framePixel=orig}}''')
 assert not errors,errors;b.close()
