// Inclusive (total) time per function from a .cpuprofile
const fs=require('fs');const prof=JSON.parse(fs.readFileSync(process.argv[2]));const nodes=new Map(prof.nodes.map(n=>[n.id,n]));const parent=new Map();
for(const n of prof.nodes)for(const c of n.children||[])parent.set(c,n.id);
const selfT=new Map();prof.samples.forEach((s,i)=>selfT.set(s,(selfT.get(s)||0)+prof.timeDeltas[i]));let tot=0;for(const v of selfT.values())tot+=v;
const incl=new Map();
for(const [id,t] of selfT){const seen=new Set();let c=id;while(c!==undefined){const cf=nodes.get(c).callFrame;const k=`${cf.functionName||'(anon)'} @${cf.url.split('/').pop().split('?')[0]}:${cf.lineNumber+1}`;if(!seen.has(k)){seen.add(k);incl.set(k,(incl.get(k)||0)+t);}c=parent.get(c);}}
[...incl].sort((a,b)=>b[1]-a[1]).slice(0,+process.argv[3]||45).forEach(([k,v])=>console.log((v/tot*100).toFixed(1).padStart(5)+'% '+k));
