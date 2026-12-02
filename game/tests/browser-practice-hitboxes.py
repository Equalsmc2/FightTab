"""Real Practice / Tab / Show-Hide buttons and keyboard attacks, using shipped scripts."""
import os,re,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1280,'height':720});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.overlayFrames=[];const proto=FT.Renderer.prototype,orig=proto.debugBoxes;proto.debugBoxes=function(ctx,w){const rows=[],fill=ctx.fillRect,stroke=ctx.strokeRect;ctx.fillRect=function(...a){rows.push({type:'fill',rect:a,col:this.fillStyle});return fill.apply(this,a)};ctx.strokeRect=function(...a){rows.push({type:'stroke',rect:a,col:this.strokeStyle});return stroke.apply(this,a)};try{orig.call(this,ctx,w)}finally{ctx.fillRect=fill;ctx.strokeRect=stroke}const f=w.fighters[0],expected=FT.Fighter.activeBoxes(f).map(b=>[b.r.x0,b.r.y0,b.r.x1-b.r.x0,b.r.y1-b.r.y0]);overlayFrames.push({face:f.face,state:f.state,expected,rows});if(expected.length&&window.wantCapture){window.actualCapture=FT.Game.cv.toDataURL('image/png');window.wantCapture=false}}}''')
 p.wait_for_timeout(180);assert p.evaluate('overlayFrames.length')==0
 p.keyboard.press('Tab');p.get_by_role('button',name='Show hitboxes',exact=True).click();p.wait_for_function('overlayFrames.some(f=>f.rows.some(r=>r.type==="stroke"&&["#5ec4e8","#7cf29b"].includes(r.col)))');p.keyboard.press('Tab');p.wait_for_function('FT.UI.current!=="tools"')
 for face in [1,-1]:
  p.evaluate('''face=>{const G=FT.Game,w=G.world,x=FT.campus.rooms[1].x0+380;G.practiceCmd('reset');w.props=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*120*face,y:0,face:i?-face:face,room:1,vx:0,vy:0,state:'stand',sf:0,grounded:true,ground:null,spawnInv:0,hitstop:0,held:0,buf:{}});overlayFrames.length=0;window.wantCapture=true}''',face)
  p.wait_for_timeout(150);p.keyboard.press('j');p.wait_for_function('overlayFrames.some(f=>f.expected.length>0)',timeout=5000)
  data=p.evaluate('overlayFrames.filter(f=>f.expected.length>0)');assert all(f['face']==face and all(any(r['type']=='fill' and r['rect']==box for r in f['rows']) for box in f['expected']) for f in data),data
  print('PASS keyboard jab, live collision rectangle drawn, face',face,flush=True)
  if face==1 and len(sys.argv)>1:
   import base64;Path(sys.argv[1]).write_bytes(base64.b64decode(p.evaluate('actualCapture').split(',')[1]))
  p.wait_for_timeout(400)
 p.keyboard.press('Tab');p.get_by_role('button',name='Hide hitboxes',exact=True).click();p.evaluate('overlayFrames.length=0');p.wait_for_timeout(250);assert p.evaluate('overlayFrames.length')==0;assert not errors,errors;print('PASS actual practice toggle on/off, hurtbox and attack overlay',flush=True);b.close()
