// Hash the full physical state (fighters + objects) of seeded bot matches.
// Usage: node tools/qa/creator-sim-hash.cjs <FightTab root>. Proves editor/engine changes leave the simulation identical.
const path=require('path'),crypto=require('crypto'),root=process.argv[2];
const FT=require(path.join(root,'tests/load.cjs'));
const h=crypto.createHash('sha256');let n=0,breaks=0;
for(const seed of [1,2,3]){
  const w=new FT.World({mode:'rivalry',seed});const bots=[];const chars=['dummy','canary','janny','canary'];
  for(let s=0;s<4;s++){w.addFighter({seat:s,team:s%2,char:chars[s],label:'b'+s});bots.push(new FT.Bot(s,'hard',seed+s));}
  for(let t=0;t<4000;t++){const inp={};w.fighters.forEach((f,i)=>inp[f.seat]=bots[i].think(w,f));w.step(inp);
    if(t%5)continue;
    h.update(JSON.stringify(w.fighters.map(f=>[f.x,f.y,f.vx,f.vy,f.hp,f.state])));
    h.update(JSON.stringify(w.props.map(p=>[p.kind,p.x,p.y,p.vx,p.vy,p.ang,p.hp,p.dead?1:0])));n++;}
  breaks+=Object.values(w.breaks||{}).filter(b=>b.broken).length;
}
console.log(h.digest('hex'),'samples',n,'broken',breaks);
