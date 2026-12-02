"""Record keyboard-driven movement in real game; use the same state trace for a synchronized comparison."""
from pathlib import Path
import os,re,base64,io,sys,json
from playwright.sync_api import sync_playwright
from PIL import Image
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
docs=root/'docs';html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv');p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{const G=FT.Game,w=G.world;G.practiceCmd('reset');w.props=[];w.stops=[];w.nets=[];window.f=w.fighters[0];w.fighters=[f];const x=FT.campus.rooms[1].x0+400;Object.assign(f,{x,y:0,face:1,room:1,uniform:0,vx:0,vy:0,state:'stand',sf:0,grounded:true,ground:null,spawnInv:0,hitstop:0,held:0,buf:{},carry:null,banner:-1,tromb:0});window.trace=[];window.record=false;window.label='';const orig=FT.AnimCore.track;FT.AnimCore.track=function(a,ff,dt){orig(a,ff,dt);if(record&&ff.id===f.id){let info={};for(let k of ['state','char','face','vx','vy','x','y','grounded','sf','held','banner','carry','landSpeed','jumpCut','fastFall','wallLock','wallSpent','jumps','uniform','room','lag','crouch'])info[k]=ff[k];info.ground=ff.ground?{kind:ff.ground.kind,x0:ff.ground.x0,x1:ff.ground.x1,y0:ff.ground.y0,y1:ff.ground.y1}:null;const pose=FT.CharReforged.preparePose(FT.CanaryAnim.pose(ff,{anim:a,world:w}));const sk=FT.CharReforged.skeleton(pose);trace.push({f:info,dt,label,tick:w.tick,pose:{lean:pose.lean,y:pose.y,nl:pose.nl,fl:pose.fl,na:pose.na,fa:pose.fa},impact:a.bodyMotion?.impact||0,brake:a.bodyMotion?.brake||0,knee:Math.min(sk.nl.k[1],sk.fl.k[1])});}};}''')
 p.wait_for_timeout(200)
 p.evaluate("record=true;label='Accelerate'");p.keyboard.down('d');p.wait_for_function('f.vx>5.5');p.wait_for_timeout(260)
 p.evaluate("label='Hard stop'");p.keyboard.up('d');p.wait_for_timeout(450)
 p.evaluate("label='Accelerate'");p.keyboard.down('d');p.wait_for_function('f.vx>5.5');p.wait_for_timeout(180)
 p.evaluate("label='Reverse'");p.keyboard.up('d');p.keyboard.down('a');p.wait_for_function('f.vx<-5');p.wait_for_timeout(180);p.keyboard.up('a');p.wait_for_timeout(280)
 p.evaluate("label='Jump and land'");p.keyboard.down('Space');p.wait_for_function('!f.grounded');p.wait_for_timeout(180);p.keyboard.up('Space');p.wait_for_function('f.vy>0');p.keyboard.press('s',delay=30);p.wait_for_function('f.grounded');p.wait_for_timeout(430)
 p.evaluate("record=false");trace=p.evaluate('trace');assert any(x['impact']>.25 for x in trace),max(x['impact'] for x in trace);assert any(x['brake']>.25 for x in trace);assert any(x['f']['state']=='air' for x in trace);assert not errors,errors
 print('PASS actual keyboard acceleration, release, reversal, jump/fast fall and landing. Frames:',len(trace),'peak impact:',max(x['impact'] for x in trace),'peak brake:',max(x['brake'] for x in trace),flush=True);(out/'trace.json').write_text(json.dumps(trace));p.screenshot(path=str(out/'gameplay.png'));b.close()
