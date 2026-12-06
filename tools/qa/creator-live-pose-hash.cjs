// Hash every fighter's displayed pose (CanaryAnim.pose) every 3rd frame across seeded bot matches, all three characters.
// Usage: node tools/qa/creator-live-pose-hash.cjs <FightTab root>. Proves presentation changes leave live poses identical.
const path=require('path'),crypto=require('crypto'),root=process.argv[2];
const FT=require(path.join(root,'tests/load.cjs'));
for(const n of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim'])require(path.join(root,'docs/js',n+'.js'));
const h=crypto.createHash('sha256');let n=0;const states={};
for(const seed of [1,2,3]){
  const w=new FT.World({mode:'rivalry',seed});const bots=[];const chars=['dummy','canary','janny','canary'];
  for(let s=0;s<4;s++){w.addFighter({seat:s,team:s%2,char:chars[s],label:'b'+s});bots.push(new FT.Bot(s,'hard',seed+s));}
  for(let t=0;t<4000;t++){const inp={};w.fighters.forEach((f,i)=>inp[f.seat]=bots[i].think(w,f));w.step(inp);
    if(t%3)continue;for(const f of w.fighters){let p;try{p=FT.CanaryAnim.pose(f,{world:w});}catch(e){p='ERR '+e.message;}h.update(f.char+f.state+JSON.stringify(p));n++;states[f.state]=(states[f.state]||0)+1;}}
}
console.log(h.digest('hex'),'samples',n,'states',Object.keys(states).length,JSON.stringify(states).slice(0,300));
