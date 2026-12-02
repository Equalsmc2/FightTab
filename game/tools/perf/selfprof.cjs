const p=JSON.parse(require('fs').readFileSync(process.argv[2]));const self={};let tot=0;
for(const n of p.nodes){const k=n.callFrame.functionName+' @'+(n.callFrame.url.split('/').pop().split('?')[0])+':'+(n.callFrame.lineNumber+1);self[k]=(self[k]||0)+n.hitCount;tot+=n.hitCount;}
Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,+process.argv[3]||30).forEach(([k,v])=>console.log((v/tot*100).toFixed(1)+'%',k));
