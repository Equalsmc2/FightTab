// Creator Engine Milestone 2: Harrison's attack key poses are data (HARRISON_KEYS) reachable through FT.Tuning.
const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
for(const n of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim','tuning'])require('../docs/js/'+n+'.js');
const A=FT.CanaryAnim,T=FT.Tuning;
function fighter(move,grounded=true){const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0,char:'dummy'});Object.assign(f,{state:'attack',move,grounded,vx:0,chain:[],face:1,sf:0});return f;}
const pose=(f,sf)=>(f.sf=sf,A.celFor(f,{}).pose);
test('every kinetic attack maps to an authored style with five complete keys',()=>{
  for(const [id,m] of Object.entries(FT.fighters.dummy.moves)){if(!m?.kinetic)continue;const {family,style}=A.harrisonStyle(id,m),ks=A.HARRISON_KEYS[family][style];
    assert.ok(ks&&ks.length===5,id+' -> '+family+'.'+style);
    for(const k of ks){for(const f of ['y','x','lean','yaw','shoulder','head'])assert.ok(Number.isFinite(k[f]),id+' '+f);for(const l of ['nl','fl','na','fa'])assert.equal(k[l].length,2);assert.equal(k.feet.length,2);}}
});
test('editing a key through the tuning path changes the shown pose live, and reset restores it exactly',()=>{
  const f=fighter('5H'),m=FT.fighters.dummy.moves['5H'],p='anim.harrison.punch.drive.2.na.0';
  assert.equal(A.harrisonStyle('5H',m).style,'drive');
  const before=JSON.stringify(pose(f,m.s));
  assert.ok(T.set(p,140));assert.equal(pose(f,m.s).na[0],140);
  T.reset(p);assert.equal(JSON.stringify(pose(f,m.s)),before);
});
test('pose data is not mutated by playing attacks (barrage variation works on copies)',()=>{
  const snap=JSON.stringify(A.HARRISON_KEYS);
  for(const id of ['5L','2L','5M','8L','bL','acL2']){const f=fighter(id),m=FT.fighters.dummy.moves[id];for(let sf=0;sf<m.s+m.a+m.r;sf++)pose(f,sf);}
  assert.equal(JSON.stringify(A.HARRISON_KEYS),snap);
});
test('a shared style edit reaches every attack that uses it, mirrored on alternate barrage pulses',()=>{
  const p='anim.harrison.punch.straight.2.lean',f=fighter('5L'),m=FT.fighters.dummy.moves['5L'],h=m.hit;
  const a0=pose(f,h[0].f0).lean,a1=pose(f,h[1].f0).lean;T.set(p,T.get(p)+10);
  assert.equal(+(pose(f,h[0].f0).lean-a0).toFixed(6),10);assert.equal(+(pose(f,h[1].f0).lean-a1).toFixed(6),10);T.reset(p);
});
test('every pose value the editor exposes actually changes the rendered skeleton for some attack using it',()=>{
  globalThis.window=globalThis;require('../docs/js/creator/registry.js');
  const Rg=FT.CharReforged,Reg=FT.CreatorRegistry,ms=FT.fighters.dummy.moves;
  const users={};for(const [id,m] of Object.entries(ms)){if(!m?.kinetic)continue;const s=A.harrisonStyle(id,m);(users[s.family+'.'+s.style]=users[s.family+'.'+s.style]||[]).push(id);}
  const sk=(id,k)=>{const m=ms[id],f=fighter(id,!m.air);const h0=m.hit[0].f0,hl=m.hit[m.hit.length-1],fr=m.kinetic==='barrage'?[h0*.35,h0*.7,h0,Math.min(hl.f0+2,hl.f1),hl.f1+1+.55*Math.max(0,m.r-1)]:[m.s*.3,m.s*.72,m.s,m.s+Math.max(0,m.a-1),m.s+m.a+.5*Math.max(0,m.r-1)];
    f.sf=fr[k];const s=Rg.skeleton(Rg.preparePose(A.pose(f,{})));return JSON.stringify([s.hip,s.sh,s.headJoint,s.na,s.fa,s.nl,s.fl,s.cy,s.sy]);};
  const dead=[];
  for(const [fs,ids] of Object.entries(users)){const [fam,style]=fs.split('.');
    for(const k of [0,1,2,3,4]){const paths=new Set();for(const air of [false,true])for(const gr of Reg.poseGroups(fam,style,k,{air,users:Reg.styleUsers(fam,style)}))for(const it of gr.items)paths.add(it.path);
      for(const p of paths){const live=ids.some(id=>{const a=sk(id,k);T.set(p,T.get(p)+9);const b=sk(id,k);T.reset(p);return a!==b;});if(!live)dead.push(p);}}}
  assert.deepEqual(dead,[]);
});
