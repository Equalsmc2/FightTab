const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const out={};
for(const mode of ['classic','embodied','classic','embodied']){
 const p=await b.newPage({viewport:{width:1280,height:720}});await p.goto('http://localhost:4198/');await p.waitForTimeout(1200);
 await p.evaluate(m=>{const G=FT.Game;G.settings.hudMode=m;G.startLocal({char:'janny',size:4,school:0,seed:5});},mode);await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>new Promise(res=>{const t=[];let last=performance.now(),n=0;const h0=performance.memory?.usedJSHeapSize||0;const f=()=>{const now=performance.now();t.push(now-last);last=now;if(++n<240)requestAnimationFrame(f);else{t.sort((a,b)=>a-b);res({avg:t.reduce((a,b)=>a+b)/t.length,p95:t[Math.floor(t.length*.95)]});}};requestAnimationFrame(f);}));
 (out[mode]=out[mode]||[]).push({avg:+r.avg.toFixed(2),p95:+r.p95.toFixed(1)});await p.close();}
console.log(JSON.stringify(out));await b.close();})();
