'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const docs=path.join(__dirname,'../docs');
test('every shipped sound is referenced by the active bank and every bank asset exists',()=>{
  require('./load.cjs');require('../docs/js/sample-bank.js');
  const mapped=[...new Set(Object.values(globalThis.FT.sampleBank).flat())].sort();
  const actual=fs.readdirSync(path.join(docs,'audio')).filter(n=>/\.(mp3|ogg|wav)$/i.test(n)).sort();
  assert.deepEqual(actual,mapped);
  const provenance=JSON.parse(fs.readFileSync(path.join(docs,'audio/sources.json'),'utf8'));
  for(const name of ['wood-beat-1.mp3','wood-beat-2.mp3','wood-ready.mp3'])assert.ok(!(name in provenance));
});
test('all local script references in game and authoring pages resolve after cleanup',()=>{
  for(const page of fs.readdirSync(docs).filter(n=>n.endsWith('.html'))){
    const html=fs.readFileSync(path.join(docs,page),'utf8');
    for(const m of html.matchAll(/<script\s+[^>]*src="(js\/[^?\"]+)/g))assert.ok(fs.existsSync(path.join(docs,m[1])),`${page}: ${m[1]}`);
  }
});
