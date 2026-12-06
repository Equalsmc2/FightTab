// Creator Engine VFX Workshop: presentation-only multipliers on renderer effects, exposed as effects.* tuning paths.
const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/render.js');require('../docs/js/tuning.js');
const T=FT.Tuning,R=FT.Renderer.prototype,V=FT.VFXTuning;
const mk=()=>{const r=Object.create(R);Object.assign(r,{fx:[],pops:[],stopFx:[],impact:0,anims:new Map(),superEvents:[],superAnchors:new Map(),flagCloth:new WeakMap(),t:0,cam:{room:0,shake:0,x:0,y:0,zoom:1},settings:{flashes:true,intense:true,shake:1}});return r;};
const run=(t,extra={})=>{const r=mk();const seed=Math.random;let s=1;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;
  try{r.consume([{t,x:300,y:200,room:0,mat:'glass',power:60,...extra}],{fighters:[],props:[],tick:0},0);}finally{Math.random=seed;}return r;};
const snap=r=>JSON.stringify({fx:r.fx,pops:r.pops,shake:r.cam.shake});
test('effects paths cover every listed event and every multiplier key, defaulting to 1',()=>{
  for(const t of ['all',...V.EVENTS])for(const k of ['amount','speed','size','shake','text']){assert.ok(T.exists(`effects.${t}.${k}`),t+'.'+k);assert.equal(T.get(`effects.${t}.${k}`),1);}
  assert.equal(T.exists('effects.EVENTS.0'),false);assert.equal(T.exists('effects.hit.colour'),false);
});
test('multipliers at 1 leave effect output identical; changing them changes only the targeted event',()=>{
  const base=snap(run('shatter')),slamBase=snap(run('slam'));
  assert.ok(T.set('effects.shatter.amount',2));
  assert.ok(run('shatter').fx.length>JSON.parse(base).fx.length,'shatter amount x2 adds particles');
  assert.equal(snap(run('slam')),slamBase,'other events unchanged');
  T.reset('effects.shatter.amount');assert.equal(snap(run('shatter')),base,'reset restores exact output');
});
test('all-effects amount 0 removes particles; shake and text multipliers scale camera shake and popups',()=>{
  const n=run('slam').fx.length,shake=run('slam').cam.shake;assert.ok(n>0&&shake>0);
  T.set('effects.all.amount',0);assert.equal(run('slam').fx.filter(p=>p.kind!=='ring').length,0);T.reset('effects.all.amount');
  T.set('effects.slam.shake',2);assert.ok(run('slam').cam.shake>shake);T.reset('effects.slam.shake');
  T.set('effects.slam.text',0);assert.equal(run('slam').pops.length,0);T.reset('effects.slam.text');
  assert.equal(run('slam').cam.shake,shake);
});
