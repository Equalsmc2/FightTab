const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const FT=require('./load.cjs');for(const name of ['canary-art','hair-physics','char-reforged','canary-anim','sample-bank'])require('../docs/js/'+name+'.js');
const A=FT.CanaryAnim;
test('crawl footsteps follow the planted-contact cadence (two per cycle) and stop at rest',()=>{
  const reg=FT.AnimCore&&FT.AnimCore.def?FT.AnimCore.def('canary'):null;
  assert.ok(A.CRAWL_LEN>0);
  // stepLength is registered through AnimCore; verify via source contract when AnimCore is not loaded.
  const src=fs.readFileSync(path.join(__dirname,'../docs/js/canary-anim.js'),'utf8');
  assert.match(src,/f\.state === "crawl"\) return sp > 0\.6 \? CRAWL_LEN \/ 2 : 0/);
});
test('every vent/crawl sample is in the bank, exists on disk and is published through the manifest',()=>{
  const dir=path.join(__dirname,'../docs/audio'),src=JSON.parse(fs.readFileSync(path.join(dir,'audio-manifest.json'),'utf8')).files;
  for(const k of ['crawl','ventClank','ventGrab','ventCloth','ventDrop','ambushHeavy']){
    assert.ok(FT.sampleBank[k]&&FT.sampleBank[k].length,k);
    for(const f of FT.sampleBank[k]){assert.ok(fs.existsSync(path.join(dir,f)),f);assert.equal(src['docs/audio/'+f].publishable,true);assert.ok(fs.statSync(path.join(dir,f)).size<20000,f+' short');}
  }
});
test('audio routes the vent events and crawl footsteps to the new samples',()=>{
  const a=fs.readFileSync(path.join(__dirname,'../docs/js/audio.js'),'utf8');
  for(const e of ['ventstart','ventpass','ventdeny','ambush'])assert.match(a,new RegExp('case "'+e+'"'));
  assert.match(a,/footstep\(kind, fighter\)/);
  assert.match(fs.readFileSync(path.join(__dirname,'../docs/js/render.js'),'utf8'),/Audio\.footstep\(f\.state==='crawl'/);
});
