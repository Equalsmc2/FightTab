const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'../tools/art/canary-e');
const read=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'));
const base=read('restoration-baseline.json'),edited=read('refined-assets.json');
const FT=require('./load.cjs');require('../docs/js/canary-art.js');

test('editable Canary art keeps stable grids after the silhouette-volume pass',()=>{
  assert.deepEqual(base.pigments,edited.pigments);
  for(const [name,rows] of Object.entries(edited.parts)){
    assert.ok(Array.isArray(rows) && rows.length>0, name);
    const baseRows=base.parts[name];
    if(baseRows){
      assert.equal(rows.length,baseRows.length,`${name} height`);
      assert.equal(rows[0].length,baseRows[0].length,`${name} width`);
    }
    const w=rows[0].length;
    for(const row of rows)assert.equal(row.length,w,`${name} row width`);
  }
  for(const [plateName,plateSet] of Object.entries(edited.plates)){
    for(const [expr,rows] of Object.entries(plateSet)){
      const baseRows=base.plates[plateName]?.[expr];
      if(baseRows){
        assert.equal(rows.length,baseRows.length,`${plateName}/${expr} height`);
        assert.equal(rows[0].length,baseRows[0].length,`${plateName}/${expr} width`);
      }
      const w=rows[0].length;
      for(const row of rows)assert.equal(row.length,w,`${plateName}/${expr} row width`);
    }
  }
});

test('exported runtime art matches editable source',()=>{
 const A=FT.CanaryArt;
 for(const [k,v] of Object.entries(edited.parts))assert.deepEqual(A.parts[k],v,k);
 assert.deepEqual(A.plates,edited.plates);
 for(const [k,v] of Object.entries(edited.pigments))assert.equal(A.pigments[k],v);
});
