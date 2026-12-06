from pathlib import Path
import base64, json, os, re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2];out=root/'review'/('elastic-space-gpu' if os.environ.get('FT_QA_GPU') else 'elastic-space');out.mkdir(exist_ok=True)
html=(root/'docs/index.html').read_text().replace('<head>','<head><base href="http://ft.local/">')
html=re.sub(r'<script src="([^?"]+)[^"]*">\s*</script>',lambda m:'<script>'+ (root/'docs'/m[1]).read_text().replace('</script','<\\/script')+'</script>',html)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('FT_ART_CHROMIUM','/usr/bin/chromium'),headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'] if os.environ.get('FT_QA_GPU') else [])
 page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  f=root/'docs'/r.request.url.split('ft.local/')[1].split('?')[0]
  r.fulfill(path=str(f)) if f.is_file() else r.fulfill(status=404,body='')
 page.route('http://ft.local/**',route);
 if os.environ.get('FT_QA_GPU'):
  page.evaluate('''()=>{const native=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,opts){return native.call(this,type,type==='webgl'?{...opts,failIfMajorPerformanceCaveat:false}:opts)}}''')
 page.set_content(html);page.wait_for_function('!!window.FT?.Game?.cv')
 result=page.evaluate('''()=>{const G=FT.Game;G.startTrack({char:'dummy'});G.paused=true;const w=G.world,f=G.local(),r=G.renderers[0],B=FT.util.B,run=B.right|B.dash,imgs={},records=[],times=[],frames=[];r.settings.intense=true;r.settings.supernatural=true;r.settings.flashes=true;r.settings.shake=0;
 const draw=()=>{const t=performance.now();r.frame(w,f,1/60,{localIds:[f.id],team:f.team,fxDt:1/60});times.push(performance.now()-t);};
 const capture=(key)=>{imgs[key]=r.cv.toDataURL().split(',')[1];};
 r.syncMotion(w);for(let i=0;i<30;i++){w.step({0:run});r.syncMotion(w);r.consume(w.events);if(i%4===0)draw();}w.step({0:run|B.taunt});r.syncMotion(w);r.consume(w.events);w.step({0:run|B.ability});r.syncMotion(w);r.consume(w.events);draw();let pending=null,max=0,contact=0,finalTick=null;
 for(let i=0;i<480;i++){const bits=run|(f.woodStored?B.ability:f.woodBeatAge===17?B.taunt:0);w.step({0:bits});r.syncMotion(w);r.consume(w.events);const event=w.events.find(e=>e.t==='woodbeat'&&e.barrier);if(event){pending={barrier:event.barrier,tick:w.tick};draw();const p=r.superPlan;records.push({barrier:event.barrier,tier:p?.breaks?.[0]?.tier,fields:p?.fields?.length||0,backend:FT.Supernatural.travelBackend(),pose:r.anims.get(f.id)?.gaitPhysics?.u});capture('break-'+event.barrier);}
 if(pending&&w.tick-pending.tick===3){draw();capture('break-'+pending.barrier+'-follow');pending=null;}
 if(i%4===0){draw();frames.push({speed:Math.abs(f.vx),capture:r.superPlan?.fields?.[0]?.capture||0,release:r.superPlan?.fields?.[0]?.release||0,fragments:r.superPlan?.fragments?.length||0,field:r.superPlan?.fields?.[0]?.level||0});}
 if(r.anims.get(f.id)?.spatialContact>0)contact++;max=Math.max(max,Math.abs(f.vx));if(max>=56&&finalTick===null)finalTick=w.tick;if(Math.abs(f.vx)>=55.9&&f.woodBeatAge===8&&!imgs['speed-56']){draw();capture('speed-56');}
 if(finalTick!==null&&w.tick-finalTick>22)break;}
 return {imgs,records,max,contact,frames,times};}''')
 imgs=result.pop('imgs');
 for name,data in imgs.items():(out/(name+'.png')).write_bytes(base64.b64decode(data))
 assert result['max']==56,result['max'];assert [r['tier'] for r in result['records']]==[1,2,3],result['records'];assert max(r['fragments'] for r in result['frames'])<=20;assert result['contact']>0
 # Actual school art, representative speed state; render same pose with/without travel optics.
 school=page.evaluate('''()=>{const G=FT.Game;G.startLocal({size:1,locals:[{device:'kb1',team:0,char:'dummy',name:'Harrison'}],school:0,diff:'normal',seed:5,time:99999});G.paused=true;const w=G.world,f=G.local(),r=G.renderers[0],d=FT.campus.backgroundDoors[0];r.settings.intense=true;r.settings.flashes=true;r.settings.shake=0;Object.assign(f,{x:d.a.x+120,y:d.a.y,room:d.a.room,vx:56,vy:0,grounded:true,state:'stand',woodChain:4,woodBarrierPeak:56,woodFlow:56,woodStored:false,woodBeatAge:8,woodBeatRoom:d.a.room});for(const q of w.fighters)if(q!==f){q.state='dead';q.room=-1;}r.syncMotion(w);r.updateCamera(w,f,1/60);const a=r.anim(f);a.spatialContact=1;
 const opts={localIds:[f.id],team:f.team,fxDt:0,dt:0};const draw=()=>r.frame(w,f,0,opts);r.settings.supernatural=false;draw();const off=r.cv.toDataURL().split(',')[1];r.settings.supernatural=true;
 draw();const on=r.cv.toDataURL().split(',')[1],fields=r.superPlan?.fields?.length;return {off,on,fields,backend:FT.Supernatural.travelBackend(),fragments:r.superPlan?.fragments?.length||0};}''')
 for k in ['off','on']:(out/('school-'+k+'.png')).write_bytes(base64.b64decode(school.pop(k)))
 assert school['fields']==1 and school['fragments']==0,school;
 if os.environ.get('FT_QA_GPU'):assert school['backend']=='webgl',school
 result['school']=school;result['errors']=errors;assert not errors,errors
 result['timingNote']='Synchronous JS draw-call submission timing in headless Chromium; not target hardware FPS.'
 (out/'browser-check.json').write_text(json.dumps(result,indent=2));print(json.dumps({'breaks':result['records'],'max':result['max'],'contactTicks':result['contact'],'maxFragments':max(r['fragments'] for r in result['frames']),'school':school,'errors':errors}));b.close()
