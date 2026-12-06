const path=require('path');const FT=require(path.resolve(process.argv[2],'tests/load.cjs'));
const trials=[];let fingerprint;
for(let t=0;t<6;t++){
 const w=new FT.World({mode:'practice',seed:19,noProps:true});
 const bots=[];for(let i=0;i<8;i++){const f=w.addFighter({seat:i,team:i%2,char:i%3===0?'dummy':i%3===1?'janny':'canary'});Object.assign(f,{x:100+i*110,y:0,room:0,spawnInv:0});bots.push(new FT.Bot(i,'hard',19));}
 const start=performance.now();for(let tick=0;tick<1200;tick++){const inputs={};for(let i=0;i<8;i++)inputs[i]=bots[i].think(w,w.fighters[i]);w.step(inputs);}
 trials.push(performance.now()-start);fingerprint=w.fighters.map(f=>[f.x,f.y,f.vx,f.vy,f.hp,f.state,f.woodBank]);
}
const warm=trials.slice(1).sort((a,b)=>a-b);console.log(JSON.stringify({trials,median: warm[2],fingerprint}));
