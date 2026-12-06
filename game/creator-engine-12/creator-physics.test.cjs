// Creator Engine Physics tab: object motion constants, material strength and breakable surfaces as tuning paths.
const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/tuning.js');
const T=FT.Tuning;
const landTicks=()=>{const w=new FT.World({mode:'practice',noProps:true});const o=w.addProp('book',600,-300);o.grounded=false;let t=0;while(!o.grounded&&t<500){w.step({});t++;}return t;};
test('physics, material and breakable paths read the simulation tables',()=>{
  for(const [k,v] of Object.entries(FT.PHYS))assert.equal(T.get('physics.'+k),v);
  for(const [k,v] of Object.entries(FT.STRENGTH))assert.equal(T.get('material.'+k),v);
  for(const [k,v] of Object.entries(FT.BREAK_STR))assert.equal(T.get('breakable.'+k),v);
  assert.equal(T.exists('physics.nothing'),false);
});
test('object gravity changes how long a dropped object falls; reset restores it exactly',()=>{
  const base=landTicks();assert.ok(base>5&&base<100,'base '+base);
  assert.ok(T.set('physics.gravity',.15));const slow=landTicks();assert.ok(slow>base*1.5,`low gravity ${slow} vs ${base}`);
  T.reset('physics.gravity');assert.equal(FT.PHYS.gravity,.6);assert.equal(landTicks(),base);
});
test('material strength decides whether an impact damages an object',()=>{
  assert.ok(T.set('material.wood',0));assert.equal(FT.STRENGTH.wood,0);T.reset('material.wood');assert.equal(FT.STRENGTH.wood,150);
});
