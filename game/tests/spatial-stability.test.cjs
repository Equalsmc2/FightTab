'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),S=require('../tools/animation/spatial-stability-audit.cjs'),baseline=require('../tools/animation/spatial-stability-baseline.json');
// Pixel and collision parity, not merely an assertion that the renderer ran.
// All other moves can be checked with the audit command in SPATIAL_STABILITY_QA.
for(const ids of [['5H','jH','front-kick-quarter','run'],Object.keys(S.stress)])test('v1.15.1 native pixels and collision parity: '+ids.join(', '),()=>{
 for(const a of S.audit(ids)){const b=baseline.find(x=>x.id===a.id&&x.uniform===a.uniform);assert.ok(b);assert.equal(a.hash,b.hash,a.id+' pixels');assert.equal(a.frames.length,b.frames);assert.equal(crypto.createHash('sha256').update(JSON.stringify(a.frames)).digest('hex'),b.diagnostics,a.id+' collision');assert.deepEqual(a.errors,b.errors);assert.deepEqual(a.warnings,b.warnings);}
});
