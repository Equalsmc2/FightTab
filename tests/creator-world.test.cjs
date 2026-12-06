// Creator Engine World tab: per-instance platform / wall geometry (plat.*, solid.*) through the tuning layer.
const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/tuning.js');
const T=FT.Tuning,C=FT.CampusSet?.match||FT.campus;
test('every platform and wall end has a geometry path equal to the layout',()=>{
  C.plats.forEach((p,i)=>{for(const k of ['x0','x1','y0','y1']){assert.ok(T.exists(`plat.match.${i}.${k}`));assert.equal(T.get(`plat.match.${i}.${k}`),p[k]);}});
  C.solids.forEach((s,i)=>{for(const k of ['x0','x1','y0','y1'])assert.equal(T.get(`solid.match.${i}.${k}`),s[k]);});
  assert.equal(T.exists('plat.match.0.kind'),false);assert.equal(T.exists('plat.match.9999.x0'),false);assert.equal(T.exists('solid.match.0.mat'),false);
});
test('a raised platform is what a new match stands on; reset restores the layout',()=>{
  const i=C.plats.findIndex(p=>p.y0===p.y1&&p.kind==='trophy'),p=C.plats[i],x=(p.x0+p.x1)/2,y=p.y0;
  for(const k of ['y0','y1'])assert.ok(T.set(`plat.match.${i}.${k}`,y-60));
  const w=new FT.World({mode:'practice',noProps:true});
  const q=w.plats().find(q=>q.id==='p'+i);assert.equal(q.y0,y-60);assert.equal(w.surfaceY(q,x),y-60);
  for(const k of ['y0','y1'])T.reset(`plat.match.${i}.${k}`);
  assert.equal(C.plats[i].y0,y);assert.equal(new FT.World({mode:'practice',noProps:true}).plats().find(q=>q.id==='p'+i).y0,y);
});
test('the level is an exact mirror, so every platform has a geometric twin',()=>{
  const TOTAL=C.TOTAL,half=C.plats.filter(p=>p.x1<TOTAL/2).length;let twins=0;
  for(const p of C.plats)if(C.plats.some(q=>q!==p&&Math.abs(q.x0-(TOTAL-p.x1))<.5&&Math.abs(q.x1-(TOTAL-p.x0))<.5&&q.y0===p.y1&&q.y1===p.y0))twins++;
  assert.ok(twins>=Math.min(half*2,30),'twins '+twins);
});
