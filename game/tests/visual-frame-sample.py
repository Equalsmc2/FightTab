from playwright.sync_api import sync_playwright
import os, sys, json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['FT_CHROMIUM'],args=['--no-sandbox'])
 for url in sys.argv[1:]:
  for split in [False,True]:
   p=b.new_page(viewport={'width':1280,'height':720})
   p.goto(url)
   if split:
    p.get_by_role('button',name='Local Versus',exact=False).click();p.select_option('#vsize','4');p.get_by_role('button',name='Start',exact=True).click()
   else:
    p.evaluate('FT.Game.startLocal({size:4,school:0,diff:"normal"})')
   p.wait_for_timeout(1000)
   res=p.evaluate('''split=>new Promise(done=>{
     const G=FT.Game,w=G.world,renderers=G.renderers;
     const base=w.fighters[0], room=FT.campus.rooms[base.room];w.fighters.forEach((f,i)=>{f.x=base.x+i*34;f.y=base.y;f.room=base.room});
     w.beginStop(base,"full",55);
     const totals=[], gaps=[];let end,n=0,last,draw=0;
     for(const r of renderers){ const original=r.frame.bind(r);r.frame=(...a)=>{const t=performance.now();original(...a);draw+=performance.now()-t;};}
     const pct=(a,p)=>+a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*p)].toFixed(2);
     function tick(t){
       if(last!==undefined){gaps.push(t-last);totals.push(draw);}
       last=t;draw=0;
       if(++n<210)requestAnimationFrame(tick);
       else done({split,players:w.fighters.length,props:w.props.length,frameP50:pct(gaps,.5),frameP95:pct(gaps,.95),renderP50:pct(totals,.5),renderP95:pct(totals,.95),jsHeapMiB:+((performance.memory?.usedJSHeapSize||0)/1048576).toFixed(1)});
     }
     requestAnimationFrame(tick);
   })''',split)
   print(url,json.dumps(res),flush=True)
   p.close()
 b.close()
