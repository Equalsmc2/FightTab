const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const f of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+f+'.js');
const R=FT.CharReforged,A=FT.CanaryAnim,Art=FT.CanaryArt;
test('all four native skirt plates are independently editable and selected by view',()=>{
 const seen=new Set();for(const [yaw,name] of [[0,'profile'],[48,'quarter'],[90,'front'],[270,'rear'],[180,'profile'],[132,'quarter']]){
 const view=R.nativeView(R.skeleton({...A.P.ready,yaw}));assert.equal(view,name);const p=R.skirtPlate(view,Art.parts);assert.equal(p,Art.parts[name+'Skirt']);assert.equal(p.length,15);seen.add(p);
 }assert.equal(seen.size,4);assert.equal(new Set([...seen].map(p=>JSON.stringify(p))).size,4);
});
test('head crown contains no ribbon ink; only visible physical roots draw ribbon sprites once',()=>{
 for(const [name,expressions] of Object.entries(Art.plates))for(const rows of Object.values(expressions))for(const [y,r] of rows.entries())if(y<17||name==='rear')assert.ok(!r.includes('B'),`${name} crown ${y}`);
 for(const yaw of [0,48,90,180,270])for(const u of Art.UNIFORMS){const r=new R.Ras(R.W,R.H,2);let ribbons=[];const orig=r.sprite.bind(r);r.sprite=(rows,...args)=>{if(rows===Art.parts.ribbon)ribbons.push(args.slice(1,3));return orig(rows,...args)};const p={...A.P.ready,yaw};const {s,P}=R.paint(r,p,u,{});const h=R.headLayout(R.preparePose(p),s,P,true);assert.equal(ribbons.length,h.sideOn?1:2);assert.deepEqual(ribbons.at(-1),h.tailRoot(1));if(!h.sideOn)assert.deepEqual(ribbons[0],h.tailRoot(-1));}
});
test('cloth flap uses jacket pigment rather than a detached pale collar wedge',()=>{
 const p=A.RUN_CYCLE[1],u=Art.UNIFORMS[0],r=new R.Ras(R.W,R.H,2);const calls=[];const orig=r.poly.bind(r);r.poly=(pts,color)=>{calls.push({pts,color});return orig(pts,color)};R.paint(r,p,u,{cloth:{flap:4,flapDown:2,sway:-2,drop:1,spread:1,fold:.5}});assert.ok(calls.some(c=>c.color===R.c32(u.topD)));assert.ok(!calls.some(c=>c.color===R.c32('#b9a8ab')&&c.pts.length===3));
});
