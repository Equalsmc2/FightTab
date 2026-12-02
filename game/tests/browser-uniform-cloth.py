"""Actual keyboard movement; inspect the samples supplied to live layered rasterization."""
from pathlib import Path
import os,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs';out=root/'screenshots'/'uniform-cloth';out.mkdir(exist_ok=True,parents=True)
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.trace=[];window.w=FT.Game.world;window.f=w.fighters[0];w.fighters=[f];const orig=FT.drawFighter;FT.drawFighter=(ctx,g,o)=>{const r=orig(ctx,g,o);if(g.id===f.id&&o.clothState){const c=FT.UniformCloth.sample(o.clothState,r.pose.faceOverride||g.face);trace.push({state:g.state,vx:g.vx,vy:g.vy,face:g.face,cloth:c,raw:o.clothState.values.slice()});if(trace.length>2000)trace.shift();}return r;};window.setup=(extra={})=>{w.props=[];w.nets=[];w.stops=[];Object.assign(f,{x:1700,y:0,vx:0,vy:0,face:1,room:1,grounded:true,ground:null,state:'stand',sf:0,hitstop:0,spawnInv:0,held:0,buf:{},carry:null,banner:-1,jumps:1,airDash:1,...extra});trace.length=0;};}''')
 for face in [1,-1]:
  p.evaluate('(face)=>setup({face,uniform:face===1?0:1})',face);p.wait_for_timeout(180);k='d' if face==1 else 'a';p.keyboard.down(k);p.wait_for_function('(face)=>trace.some(x=>x.vx*face>3&&x.cloth.flap>=1&&x.cloth.sway<=-.5)',arg=face,timeout=6000);p.screenshot(path=str(out/f'run-{face}.png'));p.keyboard.up(k);p.wait_for_timeout(400)
  p.keyboard.press('Space',delay=55);p.wait_for_function('trace.some(x=>x.vy< -3&&x.cloth.drop>=.5)');p.screenshot(path=str(out/f'jump-{face}.png'));p.wait_for_timeout(800)
  p.keyboard.down(k);p.keyboard.down('s');p.keyboard.press('ShiftLeft',delay=35);p.wait_for_function('trace.some(x=>x.state==="slide"&&x.cloth.flap>=1)');p.screenshot(path=str(out/f'slide-{face}.png'));p.keyboard.up(k);p.keyboard.up('s');p.wait_for_timeout(150)
  print('PASS run, jump and slide, uniform/facing',face,flush=True)
 # Actual renderer's frozen path: hold live simulation in the practice setup.
 p.evaluate('''()=>{setup();f.frozen=true;}''');p.wait_for_timeout(100);p.evaluate('window.saved=trace.at(-1)?.raw');p.wait_for_timeout(80)
 assert p.evaluate('trace.every(x=>x.raw.every(Number.isFinite))');assert not errors,errors
 b.close()
