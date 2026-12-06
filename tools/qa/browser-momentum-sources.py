from pathlib import Path
import base64, json, os, re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2];out=root/'review'/'momentum-sources';out.mkdir(exist_ok=True)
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
 result=page.evaluate("""()=>{const G=FT.Game,B=FT.util.B,M=FT.MomentumRecursion,results=[],imgs={};for(const kind of ['fall','impact']){G.startTrack({char:'dummy'});G.paused=true;const w=G.world,f=G.local(),r=G.renderers[0];Object.assign(f,{y:kind==='fall'?-600:-500,vx:0,vy:0,grounded:false,ground:null,state:'air',sf:0,coyote:0,spawnInv:0,inv:0});if(kind==='impact')Object.assign(f,{state:'hit',hs:40,hp:66,combo:{hits:2,used:{},wb:false,gb:false,grav:1.06,dmg:12},vx:18,vy:-6});r.settings.intense=true;r.settings.supernatural=true;r.settings.shake=0;const draw=()=>{r.syncMotion(w);r.consume(w.events);r.frame(w,f,1/60,{localIds:[f.id],team:f.team,fxDt:1/60});};for(let i=0;i<90;i++){w.step({0:0});draw();if(f.woodMotionKind===kind&&f.woodMotionAge===M.peak-M.sourceStep(kind)){const target=FT.ProjectionFX.strideTarget(f),sprite=r.anims.get(f.id)?.stride;imgs[kind]=r.cv.toDataURL().split(',')[1];w.step({0:B.taunt});const e=w.events.find(e=>e.t==='woodbeat');draw();results.push({kind,target:!!target,rendered:sprite?.source===kind,perfect:e?.perfect,eventSource:e?.source,speed:e?.speed,hp:f.hp,state:f.state});imgs[kind+'-capture']=r.cv.toDataURL().split(',')[1];break;}}}return {results,imgs};}""")
 for name,data in result.pop('imgs').items():(out/(name+'.png')).write_bytes(base64.b64decode(data))
 result['errors']=errors
 (out/'browser-check.json').write_text(json.dumps(result,indent=2));print(json.dumps(result));assert not errors,errors;assert len(result['results'])==2;assert all(r['target'] and r['rendered'] and r['perfect'] and r['eventSource']==r['kind'] for r in result['results']),result;b.close()
