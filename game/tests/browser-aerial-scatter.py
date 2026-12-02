from pathlib import Path
import re,os,math
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs';out=root/'screenshots'/'aerial-scatter';out.mkdir(exist_ok=True,parents=True)
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.setup=(face,air)=>{const G=FT.Game;G.practiceCmd('reset');const w=G.world;w.props=[];w.stops=[];w.nets=[];const x=FT.campus.rooms[1].x0+300;for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*250,y:!i&&air?-145:0,face:i?-face:face,room:1,uniform:face===1?0:1,vx:0,vy:!i&&air?-5:0,state:!i&&air?'air':'stand',sf:0,grounded:i>0||!air,ground:null,spawnInv:0,hitstop:0,held:0,buf:{},carry:null,banner:-1,tromb:0,jumps:0,airDash:0});window.w=w;window.f=w.fighters[0];window.release=null;window.names=[];const ev=w.ev.bind(w);w.ev=(t,o)=>{if(t==='led'){release={air:!!o.air,vx:f.vx,vy:f.vy,bulbs:w.props.filter(p=>p.kind==='led').map(p=>[p.vx,p.vy]),jumps:f.jumps,airDash:f.airDash};}ev(t,o)};};}''')
 for face,air in [(1,True),(-1,True),(1,False)]:
  p.evaluate('([face,air])=>setup(face,air)',[face,air]);direction='d' if face==1 else 'a';p.keyboard.down(direction);p.keyboard.press('o',delay=35);p.keyboard.up(direction);p.wait_for_function('release!==null',timeout=3000);r=p.evaluate('release');assert r['air']==air,r;assert len(r['bulbs'])==6,r;assert all(y>0 if air else y<0 for x,y in r['bulbs']),r
  if air:
   assert -2.21<=r['vx']*face<0 and -2.41<=r['vy']<0 and r['jumps']==0 and r['airDash']==0,r
   angles=[math.degrees(math.atan2(y,x*face)) for x,y in r['bulbs']];assert max(angles)-min(angles)>=45,angles
  p.screenshot(path=str(out/f'{face}-{air}.png'));print('PASS actual keyboard',face,air,r,flush=True)
 assert not errors,errors;b.close()
