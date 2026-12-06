// Creator Engine: tuning layer (docs/js/tuning.js), the canonical project file (docs/data/tuning.js) and the
// protection rule. These are technical checks; they say nothing about whether a value feels good.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const FT=require('./load.cjs');
for(const f of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim'])require('../docs/js/'+f+'.js');
require('../docs/js/tuning.js');
const T=FT.Tuning,ROOT=path.join(__dirname,'..');
function readProject(){const text=fs.readFileSync(path.join(ROOT,'docs/data/tuning.js'),'utf8');const box={};box.window=box;vm.runInNewContext(text,box);return box.FT.TUNING;}

test('set / reset / original round-trip on a profile value, a move value and a sprint profile',()=>{
  for(const p of ['fighters.dummy.run','fighters.dummy.dash.speed','fighters.dummy.moves.5H.s','anim.harrisonRun.0.lean']){
    const d=T.get(p);assert(Number.isFinite(d),p);assert(T.set(p,d+1));assert.equal(T.get(p),d+1);assert.equal(T.original(p),d);T.reset(p);assert.equal(T.get(p),d);}
});
test('"*" paths move every pulse by the same amount and reset exactly',()=>{
  const m=FT.fighters.dummy.moves['5L'],before=m.hit.map(h=>h.kb[0]);
  T.set('fighters.dummy.moves.5L.hit.*.kb.0',before[0]+1);
  m.hit.forEach((h,i)=>assert.ok(Math.abs(h.kb[0]-(before[i]+1))<1e-9));
  T.reset('fighters.dummy.moves.5L.hit.*.kb.0');assert.deepEqual(m.hit.map(h=>h.kb[0]),before);
});
test('sound multipliers default to 1 and unknown paths are rejected',()=>{
  assert.equal(T.get('sound.punch1.gain'),1);T.set('sound.punch1.gain',1.5);assert.equal(FT.SoundTuning.punch1.gain,1.5);T.reset('sound.punch1.gain');
  assert.equal(T.set('fighters.dummy.noSuchThing',3),false);assert.equal(T.set('fighters.dummy.run','abc'),false);
  assert.deepEqual(T.apply({'fighters.dummy.nope':1}),['fighters.dummy.nope']);
});
test('project tuning file is valid: schema, known paths, finite numbers, valid tags',()=>{
  const t=readProject();assert.equal(t.version,1);
  for(const [p,v] of Object.entries(t.values||{})){assert.ok(T.exists(p),'unknown path in docs/data/tuning.js: '+p);assert.ok(Number.isFinite(v),p);}
  const tags=new Set(['manual','ai','experimental','intentional','protected','investigate','bug']);
  for(const [p,m] of Object.entries(t.meta||{}))if(m.tag)assert.ok(tags.has(m.tag),'bad tag at '+p);
  for(const [n,vr] of Object.entries(t.variants||{}))for(const p of Object.keys(vr.values||{}))assert.ok(T.exists(p),'variant '+n+' has unknown path '+p);
});
test('protected values: the saved value is what the game ends up using (code changes cannot silently override it)',()=>{
  const t=readProject(),prot=Object.entries(t.meta||{}).filter(([,m])=>m.tag==='protected').map(([p])=>p);
  for(const p of prot){
    // A protected value must be pinned in values (otherwise a code edit would change it), and that value must apply.
    assert.ok(p in (t.values||{}),'protected value is not pinned in values: '+p+' (pin it, or remove the tag with the owner)');
    assert.equal(t.values[p],t.meta[p].lock,'protected value '+p+' was changed without the owner unlocking it in the Creator Engine');
    const d=T.get(p);T.set(p,t.values[p]);assert.equal(T.get(p),t.values[p]);T.set(p,d);T.reset(p);
  }
});
test('creator server validates what it writes and round-trips the file format',async()=>{
  process.env.FIGHTTAB_NO_LISTEN='1';
  const S=await import('../tools/serve.mjs');
  assert.equal(S.validTuning({version:1,values:{'fighters.dummy.run':7}}),'');
  // Every root the tuning layer can apply must also be accepted by Save (1.26.0 shipped props.* without it).
  const roots=[...require('fs').readFileSync(require('path').join(__dirname,'../docs/js/tuning.js'),'utf8').matchAll(/head === "(\w+)"/g)].map(m=>m[1]);
  for(const p of ['props.desk.mass','place.match.4.x','place.match.4.off','door.match.3.locked','ladder.match.5.speed','door.hub.0.hp','place.match.new.cone.wet.5m.x','place.hub.12.y','anim.harrison.punch.drive.2.na.0','sound.punch.gain',...roots.map(h=>h+'.a.b')])
    assert.equal(S.validTuning({version:1,values:{[p]:1}}),'',p);
  assert.match(S.validTuning({version:1,values:{'../../x':1}}),/Bad value/);
  assert.match(S.validTuning({version:1,values:{'fighters.dummy.run':'7'}}),/Bad value/);
  assert.match(S.validTuning({version:2}),/version/);
  const t={version:1,values:{'fighters.dummy.run':7},meta:{},variants:{}};
  assert.deepEqual(S.parseTuning(S.serializeTuning(t)),t);
  S.server.close?.();
});
test('the normal game never loads the editor; the editor is opt-in with ?creator=1',()=>{
  const html=fs.readFileSync(path.join(ROOT,'docs/index.html'),'utf8');
  for(const line of html.split('\n'))if(line.includes('js/creator/'))assert.match(line,/creator=1/,'editor scripts must only load behind the ?creator=1 check');
  assert.match(html,/creator=1/);assert.match(html,/data\/tuning\.js/);
});

test('resume lens reads canonical tuning and preserves the reduced-intensity setting',()=>{
  require('../docs/js/supernatural.js');
  const fx=FT.Supernatural, world={fighters:[],stops:[]}, view={x:0,y:0,w:160,h:120};
  const event=()=>fx.event({t:'resume',x:40,y:40,room:0});
  const sample=()=>fx.collect(world,view,0,new Map(),[event()],{intense:false}).effects[0];
  const original=sample();
  for(const [field,value] of Object.entries({radius:.5,strength:.5,duration:2}))T.set('vfx.resume.'+field,value);
  assert.equal(sample().r,original.r*.5);
  assert.equal(sample().a,original.a*.5);
  assert.equal(event().duration,.84);
  for(const field of ['radius','strength','duration'])T.reset('vfx.resume.'+field);
  assert.deepEqual(sample(),original);
});
