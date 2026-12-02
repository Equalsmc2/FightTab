#!/usr/bin/env node
// Portable, dependency-free Node interface. Images are actual game rasterizer output.
const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'../..');
const FT=require(path.join(root,'tests/load.cjs'));for(const f of ['canary-art','hair-physics','char-reforged','canary-anim'])require(path.join(root,'docs/js',f+'.js'));const S=require('./studio-core.js'),R=FT.CharReforged;
const [cmd,arg,out,...rest]=process.argv.slice(2);const write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n');
try{if(cmd==='catalog'){console.log(JSON.stringify({poses:Object.keys(S.library),fields:S.fields,moves:Object.fromEntries(Object.entries(FT.fighters.canary.moves).map(([id,m])=>[id,{name:m.name,startup:m.s,active:m.a,recovery:m.r,hit:m.hit}])),bones:R.BONE,faces:Object.keys(FT.CanaryArt.HEADS)},null,2));}
else if(cmd==='pose'){if(!Object.hasOwn(S.library,arg))throw Error('Unknown pose '+arg);console.log(JSON.stringify(S.library[arg],null,2));}
else if(cmd==='extract'){const m=FT.fighters.canary.moves[arg];if(!m||!out)throw Error('extract MOVE output.json');let keys=[],prev='';for(let t=0;t<m.s+m.a+m.r;t++){const p=FT.CanaryAnim.celFor({state:'attack',move:arg,sf:t,char:'canary',face:1},{}).pose;const j=JSON.stringify(p);if(j!==prev){keys.push({tick:t,ease:'hold',pose:p});prev=j;}}write(out,{schema:1,name:m.name,move:arg,duration:m.s+m.a+m.r,loop:false,keys});console.log(out);}
else if(['validate','render','export','sample'].includes(cmd)){const c=JSON.parse(fs.readFileSync(arg,'utf8'));const errors=S.validate(c);if(errors.length)throw Error(errors.join('\n'));if(cmd==='validate'){const a=S.audit(c);console.log(JSON.stringify(a,null,2));if(a.errors.length)process.exitCode=1;}
else if(cmd==='sample'){const tick=Number(out);if(!Number.isFinite(tick))throw Error('sample requires tick');console.log(JSON.stringify(S.sample(c,tick),null,2));}
else if(cmd==='export'){if(!out)throw Error('output path required');write(out,S.exportData(c));console.log(out);}
else {if(!out)throw Error('render requires output basename');const uniform=Number(rest[0]||0);if(![0,1].includes(uniform))throw Error('uniform 0 or 1');const frames=[];for(let t=0;t<c.duration;t++){const {ras}=S.render(c,t,uniform);frames.push(Buffer.from(ras.u.buffer));}fs.writeFileSync(out+'.raw',Buffer.concat(frames));write(out+'.json',{name:c.name,w:R.W,h:R.H,ox:R.OX,oy:R.OY,rate:60,n:frames.length,keys:c.keys.map(k=>k.tick),loop:!!c.loop});console.log(out+'.raw + .json');}}
else {console.log('Commands: catalog | pose NAME | extract MOVE clip.json | validate clip.json | sample clip.json TICK | render clip.json BASENAME [uniform] | export clip.json frames.json');if(cmd)process.exitCode=1;}}
catch(e){console.error(e.message);process.exitCode=1;}
