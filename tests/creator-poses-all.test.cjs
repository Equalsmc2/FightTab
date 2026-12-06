// Creator Engine: Canary's tracks (anim.canary.*) and the shared attack specs Janny uses (anim.attack.*) are editable data.
const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
for(const n of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim','tuning'])require('../docs/js/'+n+'.js');
globalThis.window=globalThis;require('../docs/js/creator/registry.js');
const A=FT.CanaryAnim,T=FT.Tuning,R=FT.CreatorRegistry;
function fighter(ch,move){const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0,char:ch}),m=FT.fighters[ch].moves[move];Object.assign(f,{state:'attack',move,grounded:!m.air,vx:0,chain:[],face:1,sf:0,visualAttackContact:true});return f;}
const pose=(f,sf)=>(f.sf=sf,A.celFor(f,{}).pose);
test('every Canary attack has its own keys (or shares one move\'s on purpose) and each key shows exactly on its frame',()=>{
  let n=0;
  for(const [id,m] of Object.entries(FT.fighters.canary.moves)){if(!Array.isArray(m?.hit))continue;
    const kid=A.CANARY_SHARED[id]||id,keys=A.CANARY_KEYS[kid];assert.ok(keys&&keys.length>=3,id);
    const fr=A.canaryKeyFrames(id,m);assert.equal(fr.length,keys.length);
    if(kid!==id)continue;const f=fighter('canary',id);
    keys.forEach((k,i)=>{const q=pose(f,fr[i]),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,id+' key '+i+' '+a+' vs '+b);near(q.lean,k.lean);near(q.na[0],k.na[0]);near(q.na[1],k.na[1]);n++;});}
  assert.ok(n>=200);
});
test('editing one Canary key changes that move only, live, and reset restores it exactly',()=>{
  const f=fighter('canary','5M'),g=fighter('canary','5L'),m=FT.fighters.canary.moves['5M'],fr=A.canaryKeyFrames('5M',m),i=A.canaryKeyTimes('5M').indexOf(1);
  const before=JSON.stringify(pose(f,fr[i])),other=JSON.stringify(pose(g,FT.fighters.canary.moves['5L'].s));
  assert.ok(T.set(`anim.canary.5M.${i}.na.0`,150));assert.equal(pose(f,fr[i]).na[0],150);
  assert.equal(JSON.stringify(pose(g,FT.fighters.canary.moves['5L'].s)),other,'5L unchanged');
  T.reset(`anim.canary.5M.${i}.na.0`);assert.equal(JSON.stringify(pose(f,fr[i])),before);
});
test('Catch the Stumble still enters from 5H\'s contact pose, and its shove variant shares its keys',()=>{
  const p5h=`anim.canary.5H.${A.canaryKeyTimes('5H').indexOf(1)}.lean`,v=T.get(p5h);T.set(p5h,v+7);
  const f=fighter('canary','acH2');assert.equal(pose(f,0).lean,v+7);T.reset(p5h);
  assert.equal(A.CANARY_SHARED.acH2Shove,'acH2');
});
test('a shared attack-spec edit reaches Janny (cached frames are refreshed) and reset restores it exactly',()=>{
  const m=FT.fighters.janny.moves['5L'],spec=A.attackSpecName('5L',m),fr=A.attackKeyFrames(spec,m),f=fighter('janny','5L');
  assert.ok(spec&&fr.hit===m.s);
  const before=JSON.stringify(pose(f,m.s));
  T.set(`anim.attack.${spec}.hit.lean`,T.get(`anim.attack.${spec}.hit.lean`)+12);
  assert.notEqual(JSON.stringify(pose(f,m.s)),before);
  T.reset(`anim.attack.${spec}.hit.lean`);assert.equal(JSON.stringify(pose(f,m.s)),before);
});
test('keys never share data: editing a contact arm leaves the release (smear) arm alone',()=>{
  const s=A.ATTACK_KEYS.jab;assert.notEqual(s.hit.na,s.sm.na);
  const b=s.sm.na[0];T.set('anim.attack.jab.hit.na.0',10);assert.equal(s.sm.na[0],b);T.reset('anim.attack.jab.hit.na.0');
});
test('every value the editor shows for Canary and Janny keys exists and is a number',()=>{
  const paths=[];
  for(const [id,keys] of Object.entries(A.CANARY_KEYS))keys.forEach((_,i)=>R.keyPoseGroups(`anim.canary.${id}.${i}.`).forEach(g=>g.items.forEach(it=>paths.push(it.path))));
  for(const [n,v] of Object.entries(A.ATTACK_KEYS))for(const k of Object.keys(v))R.keyPoseGroups(`anim.attack.${n}.${k}.`).forEach(g=>g.items.forEach(it=>paths.push(it.path)));
  assert.ok(paths.length>4000,String(paths.length));
  for(const p of paths)assert.equal(typeof T.get(p),'number',p);
});
test('Harrison key timing: moving the load key changes which frame shows it; reset is exact',()=>{
  const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0,char:'dummy'}),m=FT.fighters.dummy.moves['5H'];
  Object.assign(f,{state:'attack',move:'5H',grounded:true,vx:0,chain:[],face:1});const st=A.harrisonStyle('5H',m),p=`anim.harrisonTime.${st.family}.${st.style}.single.load`;
  assert.equal(T.get(p),.3);const at=sf=>(f.sf=sf,JSON.stringify(A.celFor(f,{}).pose));
  const before=[...Array(m.s).keys()].map(at);
  T.set(p,.5);const after=[...Array(m.s).keys()].map(at);assert.notDeepEqual(after,before);
  T.reset(p);assert.deepEqual([...Array(m.s).keys()].map(at),before);
});
test('Canary key times stay ordered and on their side of contact, move the key, and shared tracks follow',()=>{
  const m=FT.fighters.canary.moves['5M'],times=A.canaryKeyTimes('5M'),i=times.findIndex(t=>t<1&&t>0),p=`anim.canaryTime.5M.${i}`,c=times.indexOf(1);
  assert.equal(T.exists(`anim.canaryTime.5M.${c}`),false,'contact has no time of its own');
  const f0=A.canaryKeyFrames('5M',m)[i];T.set(p,times[i]+.1);assert.ok(A.canaryKeyFrames('5M',m)[i]>f0);
  T.set(p,5);assert.ok(T.get(p)<times[i+1]&&T.get(p)<1,'clamped below the next key and contact');
  T.reset(p);assert.equal(T.get(p),times[i]);
  const a=A.canaryKeyTimes('acH2'),j=a.findIndex(t=>t>1);T.set(`anim.canaryTime.acH2.${j}`,a[j]+.05);
  assert.equal(A.canaryKeyTimes('acH2Shove')[j],T.get(`anim.canaryTime.acH2.${j}`));T.reset(`anim.canaryTime.acH2.${j}`);
});
test('attack-spec key lengths move later keys and change Janny\'s frames; reset is exact',()=>{
  const m=FT.fighters.janny.moves['5L'],spec=A.attackSpecName('5L',m),before=A.attackKeyFrames(spec,m),keys=Object.keys(A.ATTACK_TIMES[spec]).filter(k=>k.startsWith('ft'));
  assert.ok(keys.length>=2);T.set(`anim.attackTime.${spec}.${keys[0]}`,T.get(`anim.attackTime.${spec}.${keys[0]}`)*4);
  assert.ok(A.attackKeyFrames(spec,m)[keys[0]]>before[keys[0]]);T.reset(`anim.attackTime.${spec}.${keys[0]}`);assert.deepEqual(A.attackKeyFrames(spec,m),before);
});
test('every timing value the editor shows exists',()=>{
  let n=0;const C=A;
  for(const [fam,sts] of Object.entries(A.HARRISON_TIMING))for(const st of Object.keys(sts))for(const b of [false,true])for(const g of R.timingGroups({src:'harrison',family:fam,style:st,barrage:b}))for(const it of g.items){assert.ok(T.exists(it.path),it.path);n++;}
  for(const id of Object.keys(A.CANARY_TIMES))for(const g of R.timingGroups({src:'canary',kid:id,keyNames:A.canaryKeyTimes(id).map(String)}))for(const it of g.items){assert.ok(T.exists(it.path),it.path);assert.ok(it.min<it.max,it.path);n++;}
  for(const s of Object.keys(A.ATTACK_TIMES)){const ids=Object.keys(A.ATTACK_KEYS[s]);for(const g of R.timingGroups({src:'attack',spec:s,keyIds:ids,keyNames:ids}))for(const it of g.items){assert.ok(T.exists(it.path),it.path);n++;}}
  assert.ok(n>300,String(n));
});

test('Canary transition bias changes only the interval entering its key and reset restores every sampled pose',()=>{
  const move='5M', f=fighter('canary',move), m=FT.fighters.canary.moves[move];
  const frames=A.canaryKeyFrames(move,m), mid=(frames[0]+frames[1])/2;
  const sample=t=>JSON.stringify(pose(f,t));
  const before=[frames[0],mid,frames[1],frames[1]+.25].map(sample);
  const path=R.transitionGroups({src:'canary',kid:move},1)[0].items[0].path;
  assert.equal(T.original(path),1);
  T.set(path,2);
  assert.notEqual(sample(mid),before[1]);
  assert.equal(sample(mid),sampleReference());
  function sampleReference(){
    T.reset(path);
    const value=sample(frames[0]+(frames[1]-frames[0])*.25);
    T.set(path,2);
    return value;
  }
  for(const i of [0,2,3])assert.equal([frames[0],mid,frames[1],frames[1]+.25].map(sample)[i],before[i]);
  T.reset(path);
  assert.deepEqual([frames[0],mid,frames[1],frames[1]+.25].map(sample),before);
});

test('all eight Canary recovery branches use the editable recoil only on the matching outcome',()=>{
  const moves=FT.fighters.canary.moves;
  let count=0;
  for(const [id,m] of Object.entries(moves)){
    const key=A.recoveryKey(id,m);
    if(!key)continue;
    const f=fighter('canary',id),path='anim.recovery.'+key.name+'.lean';
    const hit=JSON.stringify(pose(f,key.frame)),base=T.get(path);
    f.blocked=key.blocked;f.visualAttackContact=false;
    const before=JSON.stringify(pose(f,key.frame));
    assert.equal(pose(f,key.frame).lean,base,id);
    T.set(path,base+6);
    assert.equal(pose(f,key.frame).lean,base+6,id);
    f.blocked=false;f.visualAttackContact=true;
    assert.equal(JSON.stringify(pose(f,key.frame)),hit,id);
    T.reset(path);f.blocked=key.blocked;f.visualAttackContact=false;
    assert.equal(JSON.stringify(pose(f,key.frame)),before,id);
    count++;
  }
  assert.equal(count,8);
});

test('loading neighbouring key times restores a complete track in either property order',()=>{
  const first='anim.canaryTime.5M.0',second='anim.canaryTime.5M.1';
  const a=T.original(first), b=T.original(second);
  assert.ok(b<.89 && a<b);
  try{
    T.apply({[first]:.9,[second]:.95});
    assert.deepEqual([T.get(first),T.get(second)],[.9,.95]);
    T.apply({[second]:b,[first]:a});
    assert.deepEqual([T.get(first),T.get(second)],[a,b]);
  }finally{T.reset(first);T.reset(second);}
});

test('optional Canary keys have stable IDs, real poses, bounded timing and reversible removal',()=>{
  const id='5M',m=FT.fighters.canary.moves[id],f=fighter('canary',id),base=A.canaryKeyIds(id),baseFrames=A.canaryKeyFrames(id,m),contact=base[A.canaryKeyTimes(id).indexOf(1)];
  const pre=`anim.canaryExtra.${id}.e1.`,old=`anim.canary.${id}.${contact}.lean`;
  const original=T.get(old),snap=Array.from({length:m.s+m.a+m.r},(_,i)=>JSON.stringify(pose(f,i)));
  try{
    assert.equal(T.get(pre+'enabled'),0);assert.equal(T.get(pre+'fraction'),.5);
    T.set(old,original+3);T.set(pre+'enabled',1);
    const ids=A.canaryKeyIds(id);assert.equal(ids.length,base.length+1);assert.deepEqual(ids.filter(k=>!k.startsWith('e')),base);
    const i=ids.indexOf('e1'),fr=A.canaryKeyFrames(id,m);
    assert.ok(fr[i]>fr[i-1]&&fr[i]<fr[i+1]);
    assert.equal(fr[ids.indexOf(contact)],baseFrames[base.indexOf(contact)]);
    assert.equal(T.get(old),original+3);
    T.set(pre+'pose.lean',42);assert.ok(Math.abs(pose(f,fr[i]).lean-42)<1e-8);
    T.set(pre+'fraction',100);assert.equal(T.get(pre+'fraction'),.9);
    const later=A.canaryKeyFrames(id,m)[i];assert.ok(later>fr[i]&&later<fr[i+1]);
    T.set(pre+'bias',10);assert.equal(T.get(pre+'bias'),4);
    T.set(pre+'enabled',0);assert.deepEqual(A.canaryKeyIds(id),base);assert.equal(T.get(pre+'pose.lean'),42);
    T.set(pre+'enabled',1);assert.equal(T.get(pre+'pose.lean'),42);
    assert.deepEqual(A.canaryKeyIds(id).filter(k=>!k.startsWith('e')),base);
  } finally {for(const field of ['enabled','fraction','bias','pose.lean'])T.reset(pre+field);T.reset(old);}
  assert.deepEqual(Array.from({length:m.s+m.a+m.r},(_,i)=>JSON.stringify(pose(f,i))),snap);
});

test('optional key paths persist across tuning apply, shared tracks and original key retiming',()=>{
  const id='acH2',pre=`anim.canaryExtra.${id}.e1.`,a=A.canaryKeyIds(id),entry=A.canaryEntries(id).find(k=>k.sourceIndex===1),time=`anim.canaryTime.${id}.${entry.id}`;
  try{
    assert.deepEqual(T.apply({[pre+'enabled']:1,[pre+'pose.lean']:31,[pre+'fraction']:.65}),[]);
    assert.deepEqual(A.canaryKeyIds(id),A.canaryKeyIds('acH2Shove'));assert.deepEqual(A.canaryKeyTimes(id),A.canaryKeyTimes('acH2Shove'));
    const index=A.canaryKeyIds(id).indexOf('e1'),before=A.canaryKeyTimes(id)[index];
    if(T.exists(time)){T.set(time,T.get(time)+.03);assert.ok(A.canaryKeyTimes(id)[index]>=before);}
    const move={src:'canary',kid:id,keyIds:A.canaryKeyIds(id),keyNames:A.canaryKeyIds(id)};
    const p=R.transitionGroups(move,index)[0].items[0].path;assert.equal(p,pre+'bias');
    assert.ok(R.timingGroups(move)[0].items.some(i=>i.path===pre+'fraction'));
    for(const variant of [id,'acH2Shove']){const m=FT.fighters.canary.moves[variant],f=fighter('canary',variant);assert.ok(Math.abs(pose(f,A.canaryKeyFrames(variant,m)[index]).lean-31)<1e-8);}
  }finally{for(const field of ['enabled','fraction','pose.lean'])T.reset(pre+field);T.reset(time);}
  assert.deepEqual(A.canaryKeyIds(id),a);
});

test('multiple stable slots per Canary gap support crossing, equal times and order-independent reload',()=>{
  const id='5M',m=FT.fighters.canary.moves[id],f=fighter('canary',id),root=`anim.canaryExtra.${id}.`,ids=['e1','e1_1','e1_2'];
  const before=A.canaryKeyIds(id),values={};
  ids.forEach((slot,i)=>{values[root+slot+'.enabled']=1;values[root+slot+'.fraction']=.5;values[root+slot+'.pose.lean']=11+i*9;});
  try{
    assert.deepEqual(T.apply(values),[]);
    const entries=A.canaryEntries(id),group=entries.filter(e=>ids.includes(e.id));assert.equal(group.length,3);
    assert.ok(entries.every((e,i)=>!i||e.t>entries[i-1].t));
    for(const slot of ids){const i=A.canaryKeyIds(id).indexOf(slot);assert.ok(Math.abs(pose(f,A.canaryKeyFrames(id,m)[i]).lean-values[root+slot+'.pose.lean'])<1e-5,slot);}
    const times=A.canaryKeyTimes(id);for(const p of Object.keys(values))T.reset(p);
    assert.deepEqual(T.apply(Object.fromEntries(Object.entries(values).reverse())),[]);assert.deepEqual(A.canaryKeyTimes(id),times);
    T.set(root+'e1_2.fraction',.15);assert.equal(A.canaryEntries(id).filter(e=>ids.includes(e.id))[0].id,'e1_2');
    assert.equal(T.get(root+'e1_2.pose.lean'),29);
    T.set(root+'e1.enabled',0);assert.ok(!A.canaryKeyIds(id).includes('e1'));assert.equal(T.get(root+'e1.pose.lean'),11);
    T.set(root+'e1.enabled',1);assert.ok(A.canaryKeyIds(id).includes('e1'));
    assert.deepEqual(A.canaryKeyIds(id).filter(x=>!x.startsWith('e')),before);
  }finally{for(const p of Object.keys(values))T.reset(p);}
  assert.deepEqual(A.canaryKeyIds(id),before);
});

test('original Canary non-contact keys are removable without shifting paths; shared moves and restores preserve edits',()=>{
  const id='acH2',m=FT.fighters.canary.moves[id],f=fighter('canary',id),entries=A.canaryEntries(id),contact=entries.find(e=>e.t===1).id;
  const path=`anim.canaryOriginal.${id}.`,hidden=entries.filter(e=>e.t!==1).map(e=>e.id),original=hidden[0],p=`anim.canary.${id}.${original}.lean`,before=JSON.stringify(pose(f,A.canaryKeyFrames(id,m)[0]));
  assert.equal(T.exists(path+contact+'.enabled'),false);
  try{
    T.set(p,37);
    for(const k of hidden)assert.equal(T.set(path+k+'.enabled',0),true);
    assert.deepEqual(A.canaryKeyIds(id),[contact]);assert.deepEqual(A.canaryKeyIds('acH2Shove'),[contact]);
    assert.equal(A.canaryEntries(id,true).filter(e=>e.hidden).length,hidden.length);
    for(let i=0;i<m.s+m.a+m.r;i++){const q=pose(f,i);assert.ok(Number.isFinite(q.lean)&&q.na.every(Number.isFinite));}
    assert.equal(T.get(p),37);T.set(path+original+'.enabled',1);
    assert.ok(Math.abs(pose(f,A.canaryKeyFrames(id,m)[A.canaryKeyIds(id).indexOf(original)]).lean-37)<1e-8);
  }finally{T.reset(p);for(const k of hidden)T.reset(path+k+'.enabled');}
  assert.deepEqual(A.canaryKeyIds(id),entries.map(e=>e.id));assert.equal(JSON.stringify(pose(f,A.canaryKeyFrames(id,m)[0])),before);
});

test('on-demand keys load in any order, survive dense ties and sample real poses',()=>{
  const values={}, keys=Array.from({length:20},(_,i)=>'e1_'+(i+3));
  for(const [i,id] of keys.entries()){
    const p='anim.canaryExtra.5M.'+id+'.';
    values[p+'pose.lean']=i+4; values[p+'created']=1; values[p+'fraction']=.9; values[p+'enabled']=1;
  }
  const f=fighter('canary','5M'),m=FT.fighters.canary.moves['5M'];
  try{
    assert.deepEqual(T.apply(values),[]);
    const ids=A.canaryKeyIds('5M'),frames=A.canaryKeyFrames('5M',m);
    assert.ok(frames.every((v,i)=>i===0||v>frames[i-1]));
    for(const [i,id] of keys.entries())assert.ok(Math.abs(pose(f,frames[ids.indexOf(id)]).lean-i-4)<1e-6);
    for(const p of Object.keys(values))T.reset(p);
    assert.deepEqual(T.apply(Object.fromEntries(Object.entries(values).reverse())),[]);
    assert.deepEqual(A.canaryKeyFrames('5M',m),frames);
    assert.equal(T.exists('anim.canaryExtra.5M.e999_3.enabled'),false);
  }finally{for(const p of Object.keys(values))T.reset(p);}
});
