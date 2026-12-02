"""Render every room and the outdoor joins using the actual game renderer."""
from pathlib import Path
import re, base64, os, json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; docs=root/'docs';out=root/'screenshots'/'architecture154';out.mkdir(parents=True,exist_ok=True)
html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('FT_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':960,'height':540});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html);p.wait_for_function('!!FT.Game?.cv',timeout=8000)
 result=p.evaluate('''()=>{const C=FT.campus,W=new FT.World({seed:7,mode:'practice'}),f=W.addFighter({seat:0,team:0,label:'Player'}),cv=document.createElement('canvas');cv.width=960;cv.height=540;const R=new FT.Renderer(cv,{style:'reforged',shake:0,labels:false,flashes:0,intense:0});const images={};
 function shot(name,x,y,room,camX=x-R.vw/2,camY=y-R.vh+34){Object.assign(f,{x,y,room,grounded:true,state:'stand',vx:0,vy:0,spawnInv:0});Object.assign(R.cam,{x:camX,y:camY,room,init:true,sx:0,sy:0});const orig=R.updateCamera;R.updateCamera=()=>{};R.frame(W,f,0,{localIds:[]});R.updateCamera=orig;images[name]=cv.toDataURL();}
 for(const r of C.rooms){const y=r.theme==='roof'?C.ROOF_Y:r.y1;shot('room-'+r.id,(r.x0+r.x1)/2,y,r.id);}
 for(const [a,b] of [[7,8],[8,9]]){let x=C.rooms[a].x1;shot('join-'+a+'-'+b+'-left',x-20,0,a,x-R.vw/2);shot('join-'+a+'-'+b+'-right',x+20,0,b,x-R.vw/2);}
 for(const [a,b] of [[6,7],[9,10]]){let x=C.rooms[a].x1;shot('roof-join-'+a+'-'+b,x-20,C.ROOF_Y,a,x-R.vw/2,C.ROOF_Y-R.vh/2);}
 for(const d of C.doors){let x=(d.x0+d.x1)/2;shot('door-'+d.id,x,d.y1,d.a,x-R.vw/2);}
 for(const id of [0,3,7,9,13,16]){const r=C.rooms[id];R.scale=.77;R.vw=960/R.scale;R.vh=540/R.scale;shot('architecture-'+id,(r.x0+r.x1)/2,0,id,(r.x0+r.x1)/2-R.vw/2,-600);}
 const camera=[],seams=[];R.resize();for(const [a,b] of [[7,8],[8,9]]){const edge=C.rooms[a].x1;Object.assign(f,{x:edge-10,y:0,room:a,vx:0});R.cam.init=false;R.updateCamera(W,f,1);let x=R.cam.x;Object.assign(f,{x:edge+10,room:b});R.updateCamera(W,f,1);camera.push({a,b,delta:R.cam.x-x});const A=FT.PixCampus.bakeRoom(a),B=FT.PixCampus.bakeRoom(b),GA=FT.PixCampus.groundSection(a),GB=FT.PixCampus.groundSection(b);const pix=(o,x,y)=>Array.from(o.cv.getContext('2d').getImageData(x,y,1,1).data);seams.push({a,b,sidewalk:[pix(A,A.cv.width-1,A.cv.height-1),pix(B,0,B.cv.height-1)],subsoil:[pix(GA,GA.cv.width-1,65),pix(GB,0,65)]});}
 return {images,camera,seams};}''')
 for name,data in result['images'].items(): (out/(name+'.png')).write_bytes(base64.b64decode(data.split(',')[1]))
 print('Rendered',len(result['images']),'views; camera:',result['camera'],'seams:',result['seams'],'errors:',errors)
 assert not errors,errors;assert all(0<q['delta']<100 for q in result['camera']),result['camera'];assert all(q['sidewalk'][0]==q['sidewalk'][1] and q['subsoil'][0]==q['subsoil'][1] for q in result['seams']),result['seams'];b.close()
