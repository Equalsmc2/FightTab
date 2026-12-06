const path=require('node:path'),{createHash}=require('node:crypto');
const root=path.resolve(process.argv[2]),FT=require(path.join(root,'tests/load.cjs'));
for(const n of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim','tuning'])
 require(path.join(root,'docs/js/'+n+'.js'));
const hash=createHash('sha256');let count=0;
for(const char of ['dummy','canary','janny']){
 const w=new FT.World({mode:'practice',noProps:true,seed:19}),f=w.addFighter({char,seat:0,team:0});
 for(const [id,m] of Object.entries(FT.fighters[char].moves)){
  if(!Array.isArray(m?.hit))continue;
  for(const outcome of ['hit','miss','block']){
   Object.assign(f,{state:'attack',move:id,chain:[],face:1,vx:0,grounded:!m.air,blocked:outcome==='block',
    visualAttackContact:outcome==='hit',hitAny:outcome==='hit',hitIds:[]});
   for(let frame=0;frame<m.s+m.a+m.r+(outcome==='miss'?(m.whiffLag||0):0);frame++){
    f.sf=frame;hash.update(JSON.stringify(FT.CanaryAnim.celFor(f,{}).pose));count++;
   }
  }
 }
}
console.log(count,hash.digest('hex'));
