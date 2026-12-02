from pathlib import Path
import re, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs';out=root/'screenshots'/'led-traps';out.mkdir(exist_ok=True,parents=True)
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1100,'height':650});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{window.setup=(distance=320,guard=false)=>{const G=FT.Game;G.practiceCmd('reset');const w=G.world;w.props=[];w.rng=FT.util.rng(11);w.stops=[];w.resumeRooms={};w.nets=[];G.practice.dummy=guard?'guard':'stand';const x=FT.campus.rooms[1].x0+300;for(const [i,f] of w.fighters.entries())Object.assign(f,{x:x+i*distance,y:0,face:i?-1:1,room:1,vx:0,vy:0,state:'stand',sf:0,grounded:true,ground:null,spawnInv:0,inv:0,hitstop:0,held:0,buf:{},hp:100});window.w=w;window.a=w.fighters[0];window.d=w.fighters[1];window.releases=[];window.evLog=[];window.timeline=[];G.renderers[0].fx=[];G.renderers[0].anims.clear();const ev=FT.World.prototype.ev.bind(w);w.ev=(t,o)=>{if(t==='led')releases.push({sf:a.sf,tick:w.tick,fast:a.ledFast,count:w.props.filter(p=>p.kind==='led').length});if(['ledburst','ledprime','hit','block','stop','resume'].includes(t))evLog.push({...o,t,tick:w.tick});ev(t,o)};};}''')
 def cast(direction='d',count=1):
  p.keyboard.down(direction);p.keyboard.press('o',delay=22);p.keyboard.up(direction)
  p.wait_for_function('(n)=>releases.length>=n',arg=count,timeout=3000)
  p.wait_for_function('a.state!=="led"',timeout=3000)
 p.evaluate('setup()');cast();r=p.evaluate('releases[0]');assert r['sf']==14 and not r['fast'],r;print('PASS keyboard normal throw release at tick 14',r,flush=True)
 p.evaluate('setup(400);a.stopCharge=300');p.keyboard.press('e',delay=25);p.wait_for_function('w.stops.length===1 && d.frozen');cast('d',1);cast('a',2);cast('d',3);p.wait_for_function('w.props.filter(p=>p.kind==="led").length===18 && w.props.filter(p=>p.kind==="led").every(p=>p.frozen)');assert len(p.evaluate('releases'))==3 and all(x['sf']==5 and x['fast'] for x in p.evaluate('releases'));assert p.evaluate('new Set(w.props.filter(p=>p.kind==="led").map(p=>p.volley)).size===3');p.screenshot(path=str(out/'stopped-volley.png'));print('PASS three actual keyboard throws during time stop: 18 frozen bulbs',p.evaluate('releases'),flush=True)
 p.keyboard.press('e',delay=30);p.wait_for_function('w.stops.length===0 && !w.roomResuming(a.room)');p.wait_for_function('evLog.some(e=>e.t==="ledburst")');print('PASS manual resume releases frozen volleys',flush=True)
 # Real throw at a nearby standing opponent. A blast, not just a decorative effect, must deal damage.
 p.evaluate('setup(65)');p.keyboard.down('d');p.keyboard.press('o',delay=25);p.keyboard.up('d');p.wait_for_function('evLog.some(e=>e.t==="hit"&&e.move==="prop-led")&&evLog.some(e=>e.t==="ledburst")');p.wait_for_function('FT.Game.renderers[0].fx.some(f=>f.kind==="ring"&&f.r>28)');p.screenshot(path=str(out/'burst.png'));print('PASS actual hit, visible blast ring and chain events',p.evaluate('evLog.filter(e=>e.t==="hit"||e.t==="ledprime").map(e=>[e.t,e.dmg,e.cause])'),flush=True)
 p.evaluate('setup(65,true)');p.wait_for_function('d.state==="guard"');cast();p.wait_for_function('evLog.some(e=>e.t==="block")');assert p.evaluate('d.hp===100 && !evLog.some(e=>e.t==="hit"&&e.move==="prop-led")');print('PASS guarded normal throw does no damage',flush=True)
 # Compare real casts at the same initial range and seeded scatter. Read damage events, not HP after practice regeneration.
 results=[]
 for count in (1,3):
  p.evaluate('setup(120)')
  if count==3:
   p.evaluate('a.stopCharge=300');p.keyboard.press('e',delay=25);p.wait_for_function('w.stops.length===1 && d.frozen')
  for k in range(count):cast('d',k+1)
  if count==3:
   p.wait_for_function('w.props.filter(p=>p.kind==="led"&&p.frozen).length===18');p.keyboard.press('e',delay=25);p.wait_for_function('w.stops.length===0 && !w.roomResuming(a.room)')
  p.wait_for_function('!w.props.some(p=>p.kind==="led")',timeout=5000)
  r=p.evaluate('''()=>{const h=evLog.filter(e=>e.t==='hit'&&e.move==='prop-led');return {damage:h.reduce((s,e)=>s+e.dmg,0),hits:h.length,hud:FT.Game.practice.ledDmg,hudHits:FT.Game.practice.ledHits}}''');assert r['damage']==r['hud'] and r['hits']==r['hudHits'],r;results.append(r)
  p.screenshot(path=str(out/f'chain-{count}-volley.png'))
 assert results[1]['damage']>results[0]['damage'],results;print('PASS comparable real throws, damage and HUD',results,flush=True)
 assert not errors,errors;b.close()
