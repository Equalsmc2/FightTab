from pathlib import Path
import base64,json,os,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2];out=root/'review'/'momentum-articulation';out.mkdir(exist_ok=True)
html=(root/'docs/index.html').read_text().replace('<head>','<head><base href="http://ft.local/">')
html=re.sub(r'<script src="([^?"]+)[^"]*">\s*</script>',lambda m:'<script>'+ (root/'docs'/m[1]).read_text().replace('</script','<\\/script')+'</script>',html)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('FT_ART_CHROMIUM','/usr/bin/chromium'),headless=True,args=['--autoplay-policy=no-user-gesture-required'])
 page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  f=root/'docs'/r.request.url.split('ft.local/')[1].split('?')[0]
  r.fulfill(path=str(f),headers={'access-control-allow-origin':'*'}) if f.is_file() else r.fulfill(status=404,body='')
 page.route('http://ft.local/**',route)
 page.evaluate('''()=>{const old=AudioBufferSourceNode.prototype.start;window.loopStarts=0;AudioBufferSourceNode.prototype.start=function(...a){if(this.loop)loopStarts++;return old.apply(this,a)}}''')
 page.set_content(html);page.wait_for_function('!!window.FT?.Game?.cv');page.evaluate('FT.Game.startTrack({char:"dummy"}); FT.Game.paused=true');page.keyboard.press('d');page.evaluate('FT.Audio.unlock()');page.wait_for_function('FT.Audio.status().samples===FT.Audio.status().expected && FT.Audio.status().expected>0',timeout=15000)
 result=page.evaluate('''()=>{const G=FT.Game,B=FT.util.B,imgs={},w=G.world,f=G.local(),r=G.renderers[0],results={};
 const place=(vx,vy,grounded=true)=>Object.assign(f,{x:1e6,y:grounded?0:-500,vx,vy,grounded,ground:null,state:grounded?'stand':'air',sf:0,woodChain:3,woodStored:false,woodFlow:28,woodBeatRoom:0,woodPassage:true,woodBarrierPeak:56,woodBank:0,spawnInv:0,inv:0,woodRaw:0,woodPending:null,woodArt:null,woodHoldSince:null,woodAbsorbSince:null});
 const draw=(name)=>{r.syncMotion(w);r.consume(w.events);r.frame(w,f,1/60,{localIds:[f.id],team:f.team,fxDt:1/60});if(name)imgs[name]=r.cv.toDataURL().split(',')[1];};
 const step=(bits,name)=>{w.step({0:bits});draw(name);};
 place(56,0);for(let i=0;i<8;i++)step(B.ability|B.right);results.straight={vx:f.vx,yoRate:f.yoRate,steering:f.woodSteering};draw('straight');
 for(let i=0;i<7;i++)step(B.ability|B.right|B.up);draw('steer');results.turn={vx:f.vx,vy:f.vy,steering:f.woodSteering,art:f.woodArt,airBudget:f.woodAirTurnBudget};
 const start=loopStarts;for(let i=0;i<30;i++)FT.Audio.sync(w,f.room,f,true);results.steeringAudio={mode:FT.Audio.status().articulation,loopStarts:loopStarts-start};
 place(0,0);for(let i=0;i<8;i++)step(B.taunt);f.vx=29;for(let i=0;i<3;i++)step(B.taunt);draw('absorb');results.absorb={vx:f.vx,bank:f.woodBank,art:f.woodArt,absorbing:f.woodAbsorbing};FT.Audio.sync(w,f.room,f,true);results.absorbAudio=FT.Audio.status().articulation;
 r.settings.supernatural=false;draw('absorb-no-vfx');r.settings.supernatural=true;
 step(0);FT.Audio.sync(w,f.room,f,true);results.releasedAudio=FT.Audio.status().articulation;
 place(44,0);FT.Fighter.startAttack(w,f,'5L');f.sf=FT.fighters.dummy.moves['5L'].hit[0].f0;f.blitzPrev={x:f.x-10,y:f.y,room:f.room,face:f.face,serial:f.atkSerial,state:'attack',sf:f.sf-1};FT.Fighter.resolveHits(w);const e=w.residualTrails.at(-1);f.x+=130;w.tick++;draw('redshift');const cache=r.residualCache.get(e.ownerId+':'+e.serial+':'+e.born);const px=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;const a=px(cache.cv),red=px(cache.red);let sameAlpha=true,changed=0,redder=0;for(let i=0;i<a.length;i+=4){if(a[i+3]!==red[i+3])sameAlpha=false;if(a[i+3]&&(a[i]!==red[i]||a[i+1]!==red[i+1]||a[i+2]!==red[i+2])){changed++;if(red[i]-red[i+2]>a[i]-a[i+2])redder++;}}results.redshift={sameAlpha,changed,redder,boxes:e.boxes.length,life:e.life};
 results.audio=FT.Audio.status().samples;results.expected=FT.Audio.status().expected;return {results,imgs};}''')
 for name,data in result.pop('imgs').items():(out/(name+'.png')).write_bytes(base64.b64decode(data))
 result['errors']=errors;(out/'browser-check.json').write_text(json.dumps(result,indent=2));print(json.dumps(result));r=result['results'];assert not errors,errors;assert r['straight']['vx']==56 and r['straight']['yoRate']==1 and r['straight']['steering'];assert r['turn']['vy']<0 and r['turn']['steering'];assert r['absorb']['absorbing'] and r['absorb']['bank']>0;assert r['steeringAudio']['mode']=='steer' and r['steeringAudio']['loopStarts']<=1;assert r['absorbAudio']=='absorb' and r['releasedAudio']=='';assert r['redshift']['sameAlpha'] and r['redshift']['changed']>0 and r['redshift']['redder']>r['redshift']['changed']*.6;b.close()
