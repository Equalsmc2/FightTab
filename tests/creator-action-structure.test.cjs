const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
for(const n of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim','tuning'])require('../docs/js/'+n+'.js');
const A=FT.CanaryAnim,T=FT.Tuning;
const actor=(ch,id)=>{const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({char:ch,team:0,seat:0}),m=FT.fighters[ch].moves[id];Object.assign(f,{state:'attack',move:id,grounded:!m.air,face:1,vx:0,chain:[],visualAttackContact:true,hitAny:true,hitIds:[]});return f;};
const pose=(f,t)=>(f.sf=t,A.celFor(f,{}).pose);
const fingerprint=(f,t)=>JSON.stringify(pose(f,t));
const flat=(o,path='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='number'?[[path+k,v]]:flat(v,path+k+'.'));
const set=(p,v)=>assert.ok(T.set(p,v),p);
function newKey(ch,id,key,fraction,delta=0){
 const region=key[0],[lo,hi]=A.actionBounds(ch,id)[region],sample=A.actionSample(ch,id,lo+(hi-lo)*fraction),pre=`anim.actionExtra.${ch}.${id}.${key}.`;
 sample.lean+=delta;const pairs=[...flat(sample,pre+'pose.'),[pre+'created',1],[pre+'fraction',fraction],[pre+'enabled',1]];
 for(const [p,v] of pairs)set(p,v);return {pre,pairs,lean:sample.lean};
}
function reset(pairs){for(const [p] of pairs)T.reset(p);}
for(const [ch,id,region] of [['janny','5L','r'],['dummy','5H','w'],['dummy','acL4','r']])test(`${ch} ${id}: per-move insertion, protected strike, omission and full reset`,()=>{
 const f=actor(ch,id),m=FT.fighters[ch].moves[id],frames=Array.from({length:m.s+m.a+m.r},(_,i)=>i),before=frames.map(t=>fingerprint(f,t)),[lo,hi]=A.actionBounds(ch,id)[region];
 const k=newKey(ch,id,region+'0',.45,15),entry=A.actionEntries(ch,id).find(e=>e.id===region+'0');
 assert.equal(pose(f,entry.t).lean,k.lean);assert.equal(fingerprint(f,lo),before[lo]);assert.equal(fingerprint(f,hi),before[hi]);
 for(let t=m.s;t<m.s+m.a;t++)assert.equal(fingerprint(f,t),before[t]);
 set(k.pre+'enabled',0);assert.deepEqual(frames.map(t=>fingerprint(f,t)),before);set(k.pre+'enabled',1);assert.equal(pose(f,entry.t).lean,k.lean);
 reset(k.pairs);assert.deepEqual(frames.map(t=>fingerprint(f,t)),before);
 const original=A.actionNativeKeys(ch,id).find(e=>e.region===region),p=`anim.actionOriginal.${ch}.${id}.${original.id}.enabled`;
 const native=fingerprint(f,original.t);set(p,0);assert.ok(!A.actionEntries(ch,id).some(e=>e.id===original.id));assert.ok(A.actionEntries(ch,id,true).find(e=>e.id===original.id).hidden);assert.notEqual(fingerprint(f,original.t),native);assert.notDeepEqual(frames.map(t=>fingerprint(f,t)),before);T.reset(p);assert.deepEqual(frames.map(t=>fingerprint(f,t)),before);
 const protectedId=ch==='dummy'&&m.kinetic?'2':'hit';assert.equal(T.exists(`anim.actionOriginal.${ch}.${id}.${protectedId}.enabled`),false);
});
test('added key IDs survive crossing, exact poses and equal positions; reset then unordered restore reproduces original keys',()=>{
 const ch='janny',id='5L',f=actor(ch,id),a=newKey(ch,id,'r30',.3,5),b=newKey(ch,id,'r31',.75,-8);
 set(a.pre+'fraction',.85);let list=A.actionEntries(ch,id).filter(e=>e.extra);assert.deepEqual(list.map(e=>e.id),['r31','r30']);assert.equal(pose(f,list[1].t).lean,a.lean);
 set(b.pre+'fraction',.85);list=A.actionEntries(ch,id).filter(e=>e.extra);assert.notEqual(list[0].t,list[1].t);assert.equal(pose(f,list.find(e=>e.id==='r30').t).lean,a.lean);
 const saved=[...a.pairs,...b.pairs].map(([p])=>[p,T.get(p)]),expected=list.map(e=>[e.id,e.t,fingerprint(f,e.t)]);
 reset(saved);assert.equal(A.actionEntries(ch,id).filter(e=>e.extra).length,0);T.apply(Object.fromEntries(saved.reverse()));assert.deepEqual(A.actionEntries(ch,id).filter(e=>e.extra).map(e=>[e.id,e.t,fingerprint(f,e.t)]),expected);reset(saved);
});
test('shared pose source and other move remain unchanged by per-move edits',()=>{
 const f=actor('dummy','acL4'),g=actor('janny','5L'),m=FT.fighters.janny.moves['5L'],before=Array.from({length:m.s+m.a+m.r},(_,t)=>fingerprint(g,t)),source=JSON.stringify(A.ATTACK_KEYS);
 const k=newKey('dummy','acL4','r99',.5,25);assert.deepEqual(before,Array.from({length:m.s+m.a+m.r},(_,t)=>fingerprint(g,t)));assert.equal(JSON.stringify(A.ATTACK_KEYS),source);reset(k.pairs);
});
test('native key omission paths survive retiming; invalid IDs cannot create tuning entries',()=>{
 const p='anim.actionOriginal.dummy.5H.1.enabled',st=A.harrisonStyle('5H',FT.fighters.dummy.moves['5H']),time=`anim.harrisonTime.${st.family}.${st.style}.single.chamber`;
 set(p,0);set(time,.99);assert.ok(T.exists(p));assert.equal(T.get(p),0);T.reset(time);T.reset(p);
 for(const path of ['anim.actionExtra.canary.5M.r0.enabled','anim.actionExtra.janny.5L.invalid.enabled','anim.actionExtra.janny.5L.r01.enabled','anim.actionOriginal.janny.5L.sm.enabled','anim.actionOriginal.janny.5L.ft2.enabled'])assert.equal(T.exists(path),false,path);
});
