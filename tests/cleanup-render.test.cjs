const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/render.js');
const R=FT.Renderer.prototype;
test('particle compaction retains newest 260 live effects in stable order and preserves frozen effects',()=>{
 const r=Object.create(R);r.fx=Array.from({length:340},(_,i)=>({id:i,kind:i%3?'dust':'glass',life:i%7===0?0:3,room:i%2,vx:1,vy:0,x:0,y:0,live:false}));r.pops=[{room:0,life:1},{room:1,life:1},{room:0,life:3}];r.stopFx=[{t:22},{t:23},{t:1}];r.impact=4;
 const before=JSON.parse(JSON.stringify(r.fx)),world={stops:[{room:1}],roomLocked:room=>room===1};
 const expected=before.map(p=>{if(p.room===0)for(let i=0;i<2&&p.life>0;i++)R.advanceEffect(p,1);return p;}).filter(p=>p.life>0).slice(-260);
 r.advanceEffects(world,2);assert.deepEqual(r.fx,expected);assert.deepEqual(r.pops,[{room:1,life:1},{room:0,life:1}]);assert.deepEqual(r.stopFx,[{t:3}]);assert.equal(r.impact,2);
});
test('draw-only cleanup prunes expired offscreen particles without changing live ordering',()=>{
 const r=Object.create(R),world={tick:4,stops:[]};r.motionWorld=world;r.motionTick=4;r.fx=[{id:1,life:1},{id:2,life:0},{id:3,life:2}];r.drawFx({},world,1/60,()=>false);assert.deepEqual(r.fx.map(p=>p.id),[1,3]);
});
