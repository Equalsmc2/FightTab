const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
test('side light launches a grounded trash can with visible rotation instead of cancelling spin at the floor',()=>{
 const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0}),x=1900;
 Object.assign(f,{x,y:0,face:1,room:w.roomAt(x,-30),state:'stand',grounded:true});
 const p=w.addProp('trashcan',x+35,0,{grounded:true});FT.Fighter.startAttack(w,f,'5L');f.sf=FT.fighters.canary.moves['5L'].hit[0].f0;FT.Fighter.resolveHits(w);
 assert.ok(f.hitIds.includes(-p.id));assert.ok(p.av>0&&p.vy<0);
 for(let i=0;i<5;i++)w.updateProp(p);
 assert.ok(p.ang>.9,`angle ${p.ang}`);assert.ok(p.y<=0);assert.ok(p.x>x+35);
});
test('loose prop rotation still rejects an obstructed footprint',()=>{
 const w=new FT.World({mode:'practice',noProps:true}),p=w.addProp('trashcan',1900,0,{vy:-2,av:.24});
 w.instrumentFits=()=>false;w.updateProp(p);assert.equal(p.ang,0);assert.equal(p.av,0);
});
const B=FT.util.B;
function teamScene(){const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0}),a=w.addFighter({seat:1,team:0});for(const [o,x] of [[f,1900],[a,1934]])Object.assign(o,{x,y:0,face:1,room:w.roomAt(x,-30),state:'stand',grounded:true,spawnInv:0});return {w,f,a};}
test('F picks up teammate, I throws them, rider can still jump off',()=>{const {w,f,a}=teamScene();w.step({0:B.interact});assert.equal(f.carry?.id,a.id);assert.equal(a.state,'carried');w.step({});w.step({0:B.grab|B.up});assert.equal(f.carry,null);assert.equal(a.heldBy,0);assert.ok(a.vy<0);assert.equal(a.hp,100);});
test('CPU teammate remains carried long enough to use; human hop-off is unchanged',()=>{const {w,f,a}=teamScene(),bot=new FT.Bot(1,'normal',3);w.step({0:B.interact});for(let i=0;i<30;i++)w.step({1:bot.think(w,a)});assert.equal(a.heldBy,f.id);w.step({1:B.jump});assert.equal(a.heldBy,0);});
test('F prefers a prop and cannot pick up an opponent',()=>{const {w,f,a}=teamScene();const p=w.addProp('chair',1925,0,{grounded:true});w.step({0:B.interact});assert.equal(f.carry?.type,'prop');assert.equal(p.carrier,f.id);const e=teamScene();e.a.team=1;e.w.step({0:B.interact});assert.equal(e.f.carry,null);assert.equal(e.a.heldBy,0);});
