const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
for(const file of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim'])require('../docs/js/'+file+'.js');
test('watch-local spiral renders through a full rotation and is absent without charge or on Janny',()=>{
 const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0,char:'canary'});f.state='stopwind';f.sf=100;f.stopCharge=100;
 for(let i=0;i<10;i++){const o=FT.drawFighter(null,f,{anim:{watchOrbit:i/10,watchPhase:i/10},world:w});assert.ok(o.spinWatch.envelopePixels>0);assert.equal(o.spinWatch.diagramTiles,0);}
 f.state='stand';f.stopCharge=0;assert.equal(FT.drawFighter(null,f,{world:w}).spinWatch.envelopePixels,0);
 const j=w.addFighter({seat:1,team:0,char:'janny'});const o=FT.drawFighter(null,j,{world:w});assert.ok(o.headSocket);assert.equal(o.spinWatch,null);
});
test('watch orbit advances when charged, freezes in stopped time, and resumes',()=>{
 const f={char:'canary',state:'stopwind',stopCharge:200},a={};FT.WatchSpin.track(a,f,.05);const first=a.watchOrbit;assert.ok(first>0);f.frozen=true;FT.WatchSpin.track(a,f,.05);assert.equal(a.watchOrbit,first);f.frozen=false;FT.WatchSpin.track(a,f,.05);assert.notEqual(a.watchOrbit,first);
});
