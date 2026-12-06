const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/supernatural.js');
const C=FT.campus, signal=FT.Supernatural.doorStopSignal;
const indoor=C.doors.find(d=>!C.rooms[d.a].outdoor&&!C.rooms[d.b].outdoor&&C.areaId(d.a)!==C.areaId(d.b));
const exterior=C.doors.find(d=>C.rooms[d.a].outdoor!==C.rooms[d.b].outdoor);
const world=(stops=[],resumeRooms={})=>({stops,resumeRooms});
test('door warning is visible from the adjacent unfrozen side for full and mini stops',()=>{
  for(const kind of ['full','mini']){
    const w=world([{room:C.areaId(indoor.b),t:60,kind}]);
    assert.ok(signal(w,indoor,indoor.a));assert.equal(signal(w,indoor,indoor.b),false);
    assert.equal(signal(world([{room:indoor.b,t:0,kind}]),indoor,indoor.a),false);
  }
});
test('outdoor observer sees indoor stop across an exterior door',()=>{
  const inside=C.rooms[exterior.a].outdoor?exterior.b:exterior.a,outside=inside===exterior.a?exterior.b:exterior.a;
  assert.ok(signal(world([{room:C.areaId(inside),t:10,kind:'full'}]),exterior,outside));
  assert.equal(signal(world([{room:C.areaId(outside),t:10,kind:'full'}]),exterior,outside),false);
});
test('signal survives authoritative resume lock, disappears immediately when released',()=>{
  const b=C.areaId(indoor.b);
  assert.ok(signal(world([],{[b]:1}),indoor,indoor.a));
  assert.equal(signal(world([],{[b]:0}),indoor,indoor.a),false);
});
test('unrelated room and same-domain doorway do not receive a stop signal',()=>{
  const other=C.rooms.find(r=>!r.outdoor&&![C.areaId(indoor.a),C.areaId(indoor.b)].includes(C.areaId(r.id))).id;
  assert.equal(signal(world([{room:C.areaId(other),t:80}]),indoor,indoor.a),false);
  assert.equal(signal(world([{room:C.areaId(indoor.b),t:80}]),indoor,other),false);
  assert.equal(signal(world([{room:C.areaId(indoor.b),t:80}]),{a:indoor.b,b:indoor.b},indoor.a),false);
});
