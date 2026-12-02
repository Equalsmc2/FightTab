import sys, threading, http.server, functools, json, re
from pathlib import Path
from playwright.sync_api import sync_playwright
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=sys.argv[1]+'/docs'); srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),h); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1280,'height':720});errs=[];p.on('pageerror',lambda e:errs.append(str(e)));docs=Path(sys.argv[1])/'docs'; html=(docs/'index.html').read_text();html=re.sub(r'<script src="(js/[^"?]+)\?v=[^"]+"></script>',lambda m:'<script>'+ (docs/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+ (docs/'style.css').read_text()+'</style>');p.set_content(html);p.wait_for_function('!!FT.Game?.cv');
 for split in [False,True]:
  p.evaluate('split=>{const G=FT.Game;G.startLocal({size:4,school:0,diff:"normal",seed:9,...(split?{locals:[{device:"kb1",team:0,name:"P1"},{device:"kb2",team:1,name:"P2"}]}:{})});const w=G.world;w.fighters.forEach((f,i)=>{f.x=1600+i*35;f.y=0;f.room=w.roomAt(f.x,-30);});}',split);p.wait_for_timeout(400)
  r=p.evaluate('''()=>new Promise(res=>{let gaps=[],draws=[],n=0,last=0;const G=FT.Game;G.renderers.forEach(R=>{const fr=R.frame.bind(R);R.frame=(...a)=>{let t=performance.now();fr(...a);draws.push(performance.now()-t);};});function tick(t){if(last)gaps.push(t-last);last=t;if(++n<120)requestAnimationFrame(tick);else{const q=(a,v)=>a.sort((x,y)=>x-y)[Math.floor((a.length-1)*v)];res({fps:1000/(gaps.reduce((a,b)=>a+b,0)/gaps.length),gap50:q(gaps,.5),gap95:q(gaps,.95),render50:q(draws,.5),render95:q(draws,.95),views:G.renderers.length});}}requestAnimationFrame(tick);})''');print(json.dumps(r),flush=True)
 print('errors',errs,flush=True);b.close()
