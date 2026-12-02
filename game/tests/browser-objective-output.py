"""Normal rivalry mode, two local keyboard players. Controlled placement only; no forced capture or catch."""
from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1440,'height':810});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv')
 p.evaluate('''()=>{window.setup=seed=>{const G=FT.Game;G.startLocal({size:3,seed,locals:[{device:'kb1',team:0,name:'P1'},{device:'kb2',team:0,name:'P2'}]});for(const s of G.seats)if(s.ctrl==='cpu')s.ctrl='dummy';const w=G.world;window.w=w;window.a=w.fighters[0];window.c=w.fighters[1];window.flag=w.banners[1];window.place=(f,x,y,face=1)=>Object.assign(f,{x,y,room:w.roomAt(x,y-30),vx:0,vy:0,face,grounded:true,ground:null,state:'stand',sf:0,held:0,buf:{},spawnInv:0,hitstop:0,inv:0});w.props=[];window.events=[];const ev=w.ev.bind(w);w.ev=(t,e)=>{events.push({...e,t});ev(t,e)};};}''')
 for seed,label in [(3,'gym'),(2,'upper'),(1,'roof')]:
  p.evaluate('seed=>{setup(seed);place(a,flag.x-35,flag.y);place(c,flag.x-230,flag.y);for(const f of w.fighters.slice(2))place(f,6000+(f.seat*100),0);}',seed)
  p.wait_for_timeout(200);p.screenshot(path=str(root/'screenshots'/f'1.8.2-{label}.png'));p.keyboard.press('f',delay=65);p.wait_for_function('flag.carrier===a.id',timeout=2200);assert p.evaluate('w.match.score[0]===0');print('PASS normal rivalry spawn and F pickup',label,flush=True)
 # roof: throw in a clear lane to second player, no teleport of flag or direct grant.
 p.evaluate('()=>{place(a,flag.x-40,flag.y,-1);place(c,a.x-145,a.y,1);}')
 p.wait_for_timeout(100);p.keyboard.down('a');p.keyboard.press('b',delay=40);p.keyboard.up('a');p.wait_for_function('flag.state==="thrown"',timeout=1600)
 p.wait_for_function('Math.abs(flag.x-c.x)<52',timeout=1800);p.keyboard.press('Enter',delay=55);p.wait_for_function('flag.carrier===c.id',timeout=1800);assert p.evaluate('events.some(e=>e.t==="pickup"&&e.caught&&e.id===c.id)');p.screenshot(path=str(root/'screenshots'/'1.8.2-catch.png'));print('PASS actual throw, flight and teammate keyboard catch',flush=True)
 # map while carried, with separate actual capture zone icons.
 p.keyboard.press('m',delay=45);p.wait_for_function('FT.Game.mapOpen');p.wait_for_timeout(100);p.screenshot(path=str(root/'screenshots'/'1.8.2-map.png'));p.keyboard.press('m',delay=45);p.wait_for_function('!FT.Game.mapOpen');
 # Put the carrier near the own goal, not inside it; cross the scoring boundary with keyboard movement.
 p.evaluate('()=>{const st=FT.campus.stands[0];place(c,st.x+130,0,-1);place(a,st.x+380,0,-1);FT.Game.renderers.forEach(r=>r.cam.init=false);}');p.wait_for_timeout(250);assert p.evaluate('w.match.score[0]===0');p.screenshot(path=str(root/'screenshots'/'1.8.2-home-goal.png'));p.keyboard.down('ArrowLeft');p.wait_for_function('w.match.score[0]===1',timeout=2600);p.keyboard.up('ArrowLeft');p.screenshot(path=str(root/'screenshots'/'1.8.2-capture.png'));assert p.evaluate('flag.state==="stand"&&flag.y===FT.campus.ROOF_Y');print('PASS keyboard carry across gym scoring boundary; original roof respawn',flush=True)
 # no score from a free flag: throw toward own goal, wait until it arrives, score unchanged.
 p.evaluate('()=>{place(a,flag.x-24,flag.y,1);}')
 p.keyboard.press('f',delay=55);p.wait_for_function('flag.carrier===a.id');p.evaluate('()=>{place(a,FT.campus.stands[0].x+145,0,-1);place(c,700,0);}')
 p.wait_for_timeout(100);p.keyboard.down('a');p.keyboard.press('b',delay=45);p.keyboard.up('a');p.wait_for_function('flag.state==="thrown"');p.wait_for_function('Math.abs(flag.x-FT.campus.stands[0].x)<56',timeout=1800);assert p.evaluate('w.match.score[0]===1');print('PASS thrown flag enters gym goal but does not score',flush=True)
 assert not errors,errors;b.close()
