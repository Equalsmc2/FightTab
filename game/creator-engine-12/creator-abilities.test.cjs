// Creator Engine Abilities tab: ability/special tables as tuning paths, the taunt event and taunt-triggered custom powers.
const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/tuning.js');globalThis.window=globalThis;require('../docs/js/creator/registry.js');
const T=FT.Tuning,S=FT.Script,B=FT.util.B;
const world=()=>{const w=new FT.World({mode:'practice',noProps:true,seed:3});w.addFighter({char:'janny',team:0,seat:0,human:true});w.addFighter({char:'canary',team:1,seat:1,cpu:true});return w;};
test('every Abilities row is a real path with the value the game uses',()=>{
  const gs=FT.CreatorRegistry.abilityGroups('canary');assert.ok(gs.length>=7,'groups '+gs.length);
  for(const g of gs)for(const it of g.items){assert.ok(T.exists(it.path),it.path);const v=T.get(it.path);assert.ok(Number.isFinite(v),it.path);assert.ok(v>=it.min&&v<=it.max,`${it.path}=${v} outside ${it.min}..${it.max}`);}
  assert.equal(T.get('fighters.canary.specials.led.life.1'),FT.fighters.canary.specials.led.life[1]);
});
test('specials and time stop are shared by every fighter; reset restores them',()=>{
  T.set('fighters.canary.stop.minCharge',60);assert.equal(FT.fighters.janny.stop.minCharge,60);T.reset('fighters.canary.stop.minCharge');assert.equal(FT.fighters.janny.stop.minCharge,120);
});
test('Canary taunting emits a taunt event, and a taunt rule fires on it',()=>{
  const W=S.WHEN.findIndex(x=>x.key==='taunt'),D=S.DO.findIndex(x=>x.key==='launch');assert.ok(W>=0);
  for(const [k,v] of Object.entries({on:1,when:W,who:2,do:D,amt:9,to:3,cool:120}))T.set('script.r40.'+k,v);
  const w=new FT.World({mode:'practice',noProps:true,seed:3});w.addFighter({char:'canary',team:0,seat:0,human:true});w.addFighter({char:'janny',team:1,seat:1,cpu:true});
  const [a,o]=w.fighters;for(let i=0;i<90;i++)w.step({});
  let seen=0,launched=0;for(let i=0;i<12;i++){w.step({0:i<2?B.taunt:0});seen+=w.events.filter(e=>e.t==='taunt'&&e.id===a.id).length;if(o.vy<0)launched=1;}
  assert.equal(seen,1,'one taunt event');assert.equal(launched,1,'opponent launched by the taunt rule');
  for(const k of Object.keys(S.RULE_DEFAULTS))T.reset('script.r40.'+k);
});
test('a custom power rule fires when Canary casts her time stop',()=>{
  const W=S.WHEN.findIndex(x=>x.key==='power'),D=S.DO.findIndex(x=>x.key==='text');
  for(const [k,v] of Object.entries({on:1,when:W,who:2,do:D,msg:6}))T.set('script.r41.'+k,v);
  const w=new FT.World({mode:'practice',noProps:true,seed:3});w.addFighter({char:'canary',team:0,seat:0,human:true});w.addFighter({char:'janny',team:1,seat:1,cpu:true});
  const [a]=w.fighters;for(let i=0;i<90;i++)w.step({});a.stopCharge=FT.fighters.canary.stop.frames;
  let stop=0,text=0;for(let i=0;i<60;i++){w.step({0:i<2?B.ability:0});stop+=w.events.filter(e=>e.t==='stop').length;text+=w.events.filter(e=>e.t==='scripttext'&&e.text==='LUCKY!').length;}
  assert.equal(stop,1,'time stop cast');assert.equal(text,1,'power rule fired once');
  for(const k of Object.keys(S.RULE_DEFAULTS))T.reset('script.r41.'+k);
});
test('WHEN list keeps its saved positions (new triggers are appended)',()=>{
  assert.deepEqual(S.WHEN.map(x=>x.key).slice(0,18),["hit","ko","block","parry","land","jump","dash","wallbounce","knockdown","tech","throw","pickup","score","spawn","shatter","clash","timer","start"]);
});
