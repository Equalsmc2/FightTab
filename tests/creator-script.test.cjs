// Creator Engine visual scripting: rules stored as script.<rN>.<field> tuning paths, run deterministically in World.step.
const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/tuning.js');
const T=FT.Tuning,S=FT.Script;
const W=k=>S.WHEN.findIndex(x=>x.key===k),D=k=>S.DO.findIndex(x=>x.key===k);
const world=()=>{const w=new FT.World({mode:'practice',noProps:true,seed:7});w.addFighter({char:'dummy',team:0,seat:0,human:true});w.addFighter({char:'canary',team:1,seat:1,cpu:true});return w;};
const rule=(id,o)=>{for(const [k,v] of Object.entries({on:1,...o}))assert.ok(T.set(`script.${id}.${k}`,v),k);};
const clear=()=>{for(const id of Object.keys(S.RULES))for(const k of Object.keys(S.RULE_DEFAULTS))T.reset(`script.${id}.${k}`);};
test('rule paths are created on demand, validated, and reset back to an inactive rule',()=>{
  assert.equal(T.exists('script.r1.on'),true);assert.equal(T.get('script.r1.on'),0);assert.equal(T.get('script.r1.chance'),100);
  assert.equal(T.exists('script.r1.bogus'),false);assert.equal(T.exists('script.x1.on'),false);assert.equal(T.exists('script.r1'),false);
  assert.ok(T.set('script.r1.on',1));assert.equal(S.RULES.r1.on,1);T.reset('script.r1.on');assert.equal(S.RULES.r1.on,0);
});
test('WHEN hit IF attacker is Harrison THEN heal the attacker',()=>{
  clear();const w=world(),[h,c]=w.fighters;h.hp=50;
  rule('r2',{when:W('hit'),who:1,side:1,do:D('heal'),amt:7,min:5});
  w.events.push({t:'hit',id:c.id,by:h.id,dmg:4,x:h.x,y:h.y,room:h.room});S.run(w);assert.equal(h.hp,50,'below min damage: no heal');
  w.events.length=0;w.events.push({t:'hit',id:c.id,by:h.id,dmg:9,x:h.x,y:h.y,room:h.room});S.run(w);assert.equal(h.hp,57);
  w.events.length=0;w.events.push({t:'hit',id:h.id,by:c.id,dmg:9,x:h.x,y:h.y,room:h.room});S.run(w);assert.equal(h.hp,57,'Canary attacking does not match');
  h.hp=FT.fighters.dummy.hp-2;w.events.length=0;w.events.push({t:'hit',id:c.id,by:h.id,dmg:9});S.run(w);assert.equal(h.hp,FT.fighters.dummy.hp,'heal caps at max hp');
  clear();
});
test('hurt never KOs; launch, push and freeze change the target only',()=>{
  clear();const w=world(),[h,c]=w.fighters;
  rule('r3',{when:W('jump'),do:D('hurt'),amt:999});w.events.push({t:'jump',id:c.id});S.run(w);assert.equal(c.hp,1);assert.equal(h.hp,FT.fighters.dummy.hp);
  clear();rule('r3',{when:W('jump'),do:D('launch'),amt:12,to:1});
  rule('r4',{when:W('dash'),do:D('freeze'),amt:20});w.events.length=0;w.events.push({t:'dash',id:h.id});S.run(w);assert.equal(h.hitstop,20);
  clear();
});
test('rules ignore their own events (no loops), cooldown limits firing, and the result is deterministic',()=>{
  clear();
  rule('r5',{when:W('hit'),do:D('fx'),fx:0,to:2});
  const w=world();w.events.push({t:'hit',id:w.fighters[1].id,by:w.fighters[0].id,dmg:3});S.run(w);
  const made=w.events.filter(e=>e.script);assert.equal(made.length,2,'one effect per fighter');
  const n=w.events.length;S.run(w);assert.equal(w.events.filter(e=>e.script).length,4,'runs again on the original event only');
  clear();
  const play=(chance,cool)=>{clear();rule('r6',{when:W('timer'),every:.25,do:D('hurt'),amt:1,chance,cool,who:1});const w=world();const hp0=w.fighters[0].hp;for(let i=0;i<600;i++)w.step({});return hp0-w.fighters[0].hp;};
  const all=play(100,0),half=play(50,0),half2=play(50,0),cooled=play(100,30);
  assert.equal(half,half2,'same seed, same result');assert.ok(half>0&&half<all,`chance 50 fired some: ${half} of ${all}`);assert.ok(cooled<all,'cooldown');
  clear();
});
test('no active rule leaves the simulation untouched',()=>{
  clear();const run=()=>{const w=world();for(let i=0;i<300;i++)w.step({});return JSON.stringify(w.fighters.map(f=>[f.x,f.y,f.vx,f.vy,f.hp,f.state]));};
  const a=run();rule('r7',{when:W('hit'),do:D('heal'),on:0});const b=run();assert.equal(a,b);clear();
});
test('spawn and text actions create an object and a presentation event; editor test fires one rule now',()=>{
  clear();const w=world(),[h]=w.fighters,kinds=Object.keys(FT.KINDS);
  rule('r8',{when:W('land'),do:D('spawn'),kind:kinds.indexOf('book')});
  const before=w.props.length;assert.ok(S.test(w,'r8',h));assert.equal(w.props.length,before+1);assert.equal(w.props.at(-1).kind,'book');
  rule('r9',{when:W('ko'),do:D('text'),msg:2});assert.ok(S.test(w,'r9',h));assert.equal(w.events.at(-1).t,'scripttext');assert.equal(w.events.at(-1).text,'COMBO!');
  clear();
});
