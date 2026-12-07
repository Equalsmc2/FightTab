'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const docs=path.join(__dirname,'../docs');
test('every shipped sound is referenced by the active bank and every bank asset exists',()=>{
  require('./load.cjs');require('../docs/js/sample-bank.js');
  const mapped=[...new Set(Object.values(globalThis.FT.sampleBank).flat())].sort();
  const actual=fs.readdirSync(path.join(docs,'audio')).filter(n=>/\.(mp3|ogg|wav)$/i.test(n)).sort();
  assert.deepEqual(actual,mapped);
  const provenance=JSON.parse(fs.readFileSync(path.join(docs,'audio/audio-manifest.json'),'utf8')).files;
  for(const name of mapped)assert.ok(provenance['docs/audio/'+name]?.publishable,name);
  assert.ok(!('docs/audio/wood-ready.mp3' in provenance));
});
test('all local script references in game and authoring pages resolve after cleanup',()=>{
  for(const page of fs.readdirSync(docs).filter(n=>n.endsWith('.html'))){
    const html=fs.readFileSync(path.join(docs,page),'utf8');
    for(const m of html.matchAll(/<script\s+[^>]*src="(js\/[^?\"]+)/g))assert.ok(fs.existsSync(path.join(docs,m[1])),`${page}: ${m[1]}`);
  }
});
