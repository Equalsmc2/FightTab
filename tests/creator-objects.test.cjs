// Creator Engine: object (prop) values are reachable by name and reach objects the world creates.
const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/tuning.js');const T=FT.Tuning;
test('props.<kind>.<field> maps to the sim.js KINDS row and new objects use it',()=>{
  for(const [name,i] of Object.entries(T.PROP_FIELDS))assert.equal(T.get('props.desk.'+name),FT.KINDS.desk[i]);
  assert.equal(T.exists('props.desk.w'),false,'size is not exposed (collision and art depend on it)');
  T.set('props.desk.mass',33);T.set('props.desk.bounce',.5);
  const w=new FT.World({mode:'practice'}),d=w.props.find(p=>p.kind==='desk');
  assert.ok(d,'practice room has desks');assert.equal(d.mass,33);assert.equal(d.rest,.5);
  T.reset('props.desk.mass');T.reset('props.desk.bounce');
  const w2=new FT.World({mode:'practice'});assert.equal(w2.props.find(p=>p.kind==='desk').mass,18);
});
test('place.<set>.<i>.<x|y> moves where a placed object starts the match',()=>{
  const C=FT.campus,i=C.props.findIndex(p=>p.kind==='trashcan'),x0=C.props[i].x;
  assert.ok(i>=0);assert.equal(T.get(`place.match.${i}.x`),x0);
  const w0=new FT.World({mode:'practice'}),o0=w0.props.find(p=>p.home===i);
  assert.ok(o0&&o0.kind==='trashcan'&&o0.x===x0,'world objects remember their layout index');
  T.set(`place.match.${i}.x`,x0+40);
  const w=new FT.World({mode:'practice'});assert.equal(w.props.find(p=>p.home===i).x,x0+40);
  T.reset(`place.match.${i}.x`);assert.equal(C.props[i].x,x0);
  assert.equal(T.exists(`place.match.${i}.kind`),false);
});
test('place.<set>.<i>.off removes an object; place.<set>.new.* adds one',()=>{
  const C=FT.campus,i=C.props.findIndex(p=>p.kind==='trashcan'),n0=C.props.length;
  assert.equal(T.get(`place.match.${i}.off`),0);
  T.set(`place.match.${i}.off`,1);
  assert.equal(new FT.World({mode:'practice'}).props.some(p=>p.home===i),false,'removed object is not created');
  T.reset(`place.match.${i}.off`);assert.ok(new FT.World({mode:'practice'}).props.some(p=>p.home===i));
  const px='place.match.new.cone.wet.1.x',py='place.match.new.cone.wet.1.y';
  assert.equal(T.exists(px),true);assert.equal(T.exists('place.match.new.nothing.none.1.x'),false);assert.equal(T.exists('place.match.new.debris.none.1.x'),false);
  assert.equal(T.get(px),undefined);assert.equal(T.original(px),undefined);
  T.set(px,1900);T.set(py,-10);
  let w=new FT.World({mode:'practice'}),o=w.props.find(p=>p.home===n0);
  assert.ok(o&&o.kind==='cone'&&o.variant==='wet'&&o.x===1900&&o.y===-10,'added object is created at its spot');
  assert.equal(C.props.length,n0+1);assert.ok(T.changedPaths().includes(px));
  T.reset(px);T.reset(py);
  assert.equal(new FT.World({mode:'practice'}).props.some(p=>p.home===n0),false,'reset removes it');
  assert.equal(C.props.length,n0+1,'slot kept so indices never shift');T.set(px,1950);T.set(py,0);
  assert.equal(C.props.length,n0+1,'re-adding reuses the slot');assert.equal(T.get(px),1950);
  T.reset(px);T.reset(py);
});
