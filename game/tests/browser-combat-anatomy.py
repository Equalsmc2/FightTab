import os,re
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs';out=root/'screenshots'/'combat-anatomy';out.mkdir(exist_ok=True,parents=True)
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.drawn=[];const A=FT.CanaryAnim,R=FT.CharReforged,orig=A.pose;A.pose=function(f,o){const r=orig(f,o);if(f.id===FT.Game.world.fighters[0].id&&f.state==='attack'){const c=A.celFor(f,o),s=R.skeleton(R.preparePose(r));drawn.push({move:f.move,phase:c.phase,sf:f.sf,legs:[r.nl,r.fl],ground:r.ground!==false,knee:Math.min(s.nl.k[1],s.fl.k[1]),shoe:Math.min(s.nl.f[1],s.fl.f[1]),face:f.face});}return r;};}''')
 def setup(air,face,uniform):
  p.evaluate('''([air,face,uniform])=>{const G=FT.Game,w=G.world,x=FT.campus.rooms[1].x0+300;G.practiceCmd('reset');G.settings.autoCombos=false;w.props=[];w.stops=[];w.nets=[];for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*210*face,y:air?-260:0,face:i?-face:face,room:1,uniform:i?1-uniform:uniform,vx:0,vy:0,state:air?'air':'stand',sf:0,grounded:!air,ground:null,spawnInv:0,hitstop:0,held:0,buf:{},carry:null,banner:-1,tromb:0,stopCharge:0,lassoUsed:false});drawn.length=0;}''',[air,face,uniform]);p.wait_for_timeout(35)
 i=0
 for air in [False,True]:
  for direction in (['5','6','8','2'] if not air else ['','8','2']):
   for strength,key in [('L','j'),('M','k'),('H','l')]:
    mid=('j'+direction if air else direction)+strength;face=-1 if i%2 else 1;setup(air,face,i%2);i+=1;d={'6':'a' if face<0 else 'd','8':'w','2':'s'}.get(direction)
    if d:p.keyboard.down(d)
    p.keyboard.press(key,delay=22)
    if d:p.keyboard.up(d)
    p.wait_for_function('(m)=>drawn.some(x=>x.move===m&&x.phase==="contact")',arg=mid,timeout=3500)
    if mid in ['2L','2M','2H','5H','jL']:p.screenshot(path=str(out/f'{mid}.png'))
    p.wait_for_function('(m)=>drawn.some(x=>x.move===m&&x.phase==="recovery")',arg=mid,timeout=3500)
    vals=p.evaluate('(m)=>drawn.filter(x=>x.move===m)',mid);assert all(-120.01<=leg[1]<=0 for row in vals for leg in row['legs']),mid;assert all(not row['ground'] or (row['knee']>=4.49 and row['shoe']<=2.01) for row in vals),mid
    print('PASS actual keyboard contact and recovery',mid, 'face',face,flush=True)
 assert not errors,errors;b.close()
