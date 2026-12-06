// Creator Engine Actions tab: the shared pose library (anim.lib.*) is editable through the tuning layer,
// edits reach the displayed pose, reset restores it exactly, and the editor preview only affects the chosen fighter.
const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
for(const n of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim','tuning'])require('../docs/js/'+n+'.js');
const A=FT.CanaryAnim,T=FT.Tuning,L=A.POSE_LIBRARY;
const flat=(o,path='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='number'?[[path+k,v]]:v&&typeof v==='object'?flat(v,path+k+'.'):[]);
test('every numeric field of every library pose has a tuning path',()=>{
  let n=0;
  for(const [g,grp] of Object.entries(L))for(const [name,p] of Object.entries(grp))for(const [k,v] of flat(p)){const path=`anim.lib.${g}.${name}.${k}`;assert.ok(T.exists(path),path);assert.equal(T.get(path),v,path);n++;}
  assert.ok(n>2000,'expected thousands of editable values, got '+n);
});
test('no two library poses share a nested array (an edit never leaks into another pose)',()=>{
  const seen=new Map();
  for(const [g,grp] of Object.entries(L))for(const [name,p] of Object.entries(grp))for(const [k,v] of Object.entries(p))if(v&&typeof v==='object'){const who=seen.get(v);assert.ok(!who||who===`${g}.${name}`,`${g}.${name}.${k} shares an object with ${who}`);seen.set(v,`${g}.${name}`);}
});
test('editing a library pose changes the displayed pose; reset restores it exactly',()=>{
  const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({char:'dummy',team:0,seat:0});
  for(let i=0;i<30;i++)w.step({});
  const before=JSON.stringify(A.pose(f,{world:w})),src=A.celFor(f,{}).pose;
  const hit=Object.entries(L.P).find(([,p])=>p.lean===src.lean&&p.y===src.y&&JSON.stringify(p.na)===JSON.stringify(src.na));
  assert.ok(hit,'standing fighter should show a P library pose');
  const path=`anim.lib.P.${hit[0]}.na.0`;assert.ok(T.set(path,T.get(path)+25));
  assert.notEqual(JSON.stringify(A.pose(f,{world:w})),before);
  T.reset(path);assert.equal(JSON.stringify(A.pose(f,{world:w})),before);
});
test('preview shows a library pose on one fighter (and its render copies) only',()=>{
  const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({char:'canary',team:0,seat:0}),g=w.addFighter({char:'janny',team:1,seat:1});
  const other=JSON.stringify(A.pose(g,{world:w})),mine=JSON.stringify(A.pose(f,{world:w}));
  A.setPreview(f,()=>L.RUN_CYCLE[3]);
  try{
    assert.deepEqual(A.pose(f,{world:w}),{...L.RUN_CYCLE[3]});assert.deepEqual(A.pose({...f},{world:w}),{...L.RUN_CYCLE[3]});
    assert.equal(JSON.stringify(A.pose(g,{world:w})),other);
  }finally{A.setPreview(null);}
  assert.equal(JSON.stringify(A.pose(f,{world:w})),mine);
});
