'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
require('../tools/animation/volume.cjs');
const R=FT.CharReforged,C=FT.SpatialSecondary,p=FT.CanaryAnim.P.ready,s=R.skeleton(R.preparePose(p));
test('exact cloth cache shares only identical geometry, returns independent copies and preserves swept contacts',()=>{
 C.clearCache();const a=C.skirt(s,p,{}),b=C.skirt(s,p,{});assert.deepEqual(a,b);assert.deepEqual(C.cacheStats(),{hits:1,misses:1,size:1});
 const expected=structuredClone(b);a.rings[1][0][0]=999;a.contacts[0].lift=999;a.collision.afterHits=999;
 assert.deepEqual(C.skirt(s,p,{}),expected);
 const altered=structuredClone(s);altered.nl.k[2]+=.0001;C.skirt(altered,p,{});assert.equal(C.cacheStats().misses,2);
 const sweep=[s.nl,s.fl].map(l=>[l.r,l.k,l.f].map(v=>v.map((x,i)=>x-s.hip[i]+(i===2?1:0))));
 const swept=C.skirt(s,p,{sweep});assert.equal(C.cacheStats().misses,3);assert.deepEqual(C.skirt(s,p,{sweep}),swept);
 C.skirt(s,p,{},false);assert.equal(C.cacheStats().misses,3);
 C.clearCache();assert.deepEqual(C.skirt(s,p,{sweep}),swept);
});
