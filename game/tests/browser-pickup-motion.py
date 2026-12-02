from pathlib import Path
import re, json, base64, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];docs=root/'docs'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1280,'height':720});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>');p.set_content(html);p.wait_for_function('!!FT.Game?.cv',timeout=5000)
 p.get_by_role('button',name='Practice',exact=True).click()
 p.evaluate('''()=>{const w=FT.Game.world,f=w.fighters[0];w.props=w.props.filter(p=>Math.abs(p.x-f.x)>180);const q=w.addProp('ball',f.x+32,f.y,{grounded:true});window.pickId=q.id;}''')
 p.keyboard.press('f',delay=70);p.wait_for_function('FT.Game.world.fighters[0].carry?.id===pickId',timeout=2500)
 p.keyboard.press('i',delay=50);p.wait_for_function('!FT.Game.world.fighters[0].carry',timeout=2500)
 print('PASS physical keyboard F pickup and I throw')
 result=p.evaluate('''()=>{const FT=window.FT,B=FT.util.B,A=FT.CanaryAnim;const out={},images={},cv=document.createElement('canvas');cv.width=200;cv.height=180;const ctx=cv.getContext('2d');
 const orig=FT.CanaryAnim.pose;let names=[],lastName='';FT.CanaryAnim.pose=function(f,o){const c=A.celFor(f,o);lastName=c.name;names.push(c.name);return orig(f,o)};
 function scene(name,setup,inputs,face=1,team=0){const w=new FT.World({seed:24,mode:'practice',noProps:true});const f=w.addFighter({team,seat:0});Object.assign(f,{x:1700,y:0,room:1,face,spawnInv:0});const r=new FT.Renderer(FT.Game.cv,{...FT.Game.settings,style:'reforged'});names=[];setup?.(w,f);for(let i=0;i<inputs.length;i++){w.step({0:inputs[i]});r.consume(w.events,w,team);r.t+=1/60;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#a4b2c1';ctx.fillRect(0,0,200,180);ctx.translate(100-f.x,140-f.y);r.fighter(ctx,w,f,1/60,{localIds:[]});if(!images[lastName] && /push off|emergency stop|pivot|short hop|stand jump rise|air dash up|double jump kick|wall kick push|ledge reach|vault over|floor slide|rope climb|prepare throw|heavy heave|hard landing|counter whiff|contact/.test(lastName))images[lastName]=cv.toDataURL();}out[name]=[...new Set(names)];}
 const N=(n,b=0)=>Array(n).fill(b), seq=(...xs)=>xs.flat();const wall=(w,f,ledge)=>{const p=w.addProp('locker',1795,0,{grounded:true});Object.assign(f,{x:p.x-p.w/2-f.w/2-1,y:ledge?-75:-18,vy:1,vx:3,grounded:false,state:'air',jumps:0,airDash:0});};
 scene('run',null,seq(N(30,B.right),N(20,B.left),N(35)));
 scene('short hop',null,seq(N(3),N(1,B.jump),N(55)));
 scene('full jump',null,seq(N(3),N(35,B.jump),N(40)));
 scene('air dash',null,seq(N(3),N(10,B.jump),N(1),N(10,B.up|B.dash),N(65)));
 scene('double jump',null,seq(N(3),N(10,B.jump),N(3),N(12,B.jump),N(50)));
 scene('vault',(w)=>w.addProp('desk',1795,0,{grounded:true}),N(45,B.right|B.up));
 scene('slide',(w)=>w.addProp('desk',1795,0,{grounded:true}),seq(N(10,B.right),N(55,B.right|B.down)));
 scene('wall kick',(w,f)=>wall(w,f,false),seq(N(4,B.right),N(1,B.jump),N(30)));
 scene('mantle',(w,f)=>wall(w,f,true),N(24,B.up|B.right));
 scene('rope',(w,f)=>{const a=w.climbs.find(l=>l.kind==='rope');Object.assign(f,{x:(a.x0+a.x1)/2,y:-100,room:w.roomAt(a.x0,-120),grounded:false,state:'air'});},seq(N(30,B.up),N(8),N(12,B.down),N(1,B.jump)));
 scene('net',null,seq(N(2,B.up|B.special),N(22),N(50,B.up),N(18,B.right)));
 scene('counter',null,seq(N(2,B.down|B.special),N(50)));
 scene('heavy throw',(w,f)=>w.addProp('desk',f.x+35,0,{grounded:true}),seq(N(1,B.interact),N(10),N(1,B.grab),N(22)));
 scene('combo',(w,f)=>{const d=w.addFighter({team:1,seat:1});Object.assign(d,{x:f.x+38,y:0,room:1,face:-1,spawnInv:0});},Array.from({length:110},(_,i)=>i===0?B.up|B.light:i%12===0?B.light:0));
 scene('mirrored run',null,seq(N(30,B.left),N(20,B.right),N(25)), -1,1);
 FT.CanaryAnim.pose=orig;return {out,images};}''')
 for name,vals in result['out'].items(): print(name,':',', '.join(vals))
 assert all(any(s in x for x in result['out'][k]) for k,s in [('run','pivot'),('short hop','short hop'),('full jump','stand jump rise'),('air dash','air dash up'),('double jump','double jump'),('vault','vault'),('slide','floor slide'),('wall kick','wall kick'),('mantle','mantle'),('rope','rope climb'),('net','prepare throw'),('counter','counter whiff'),('heavy throw','heavy heave'),('combo','contact')])
 assert not errors,errors
 out=root/'screenshots'/'motion'/'verified-1.5.1';out.mkdir(exist_ok=True,parents=True)
 for i,(name,data) in enumerate(result['images'].items()): (out/(str(i).zfill(2)+'-'+name.replace(' ','-')+'.png')).write_bytes(base64.b64decode(data.split(',')[1]))
 (out/'coverage.json').write_text(json.dumps(result['out'],indent=2));b.close()
 print('PASS live renderer dispatch, canvas draws and actual simulation input sequences')
