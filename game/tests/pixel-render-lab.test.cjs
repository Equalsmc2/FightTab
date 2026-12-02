const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const f of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+f+'.js');
const baseline=FT.CharReforged;require('../tools/animation/pixel-render-lab/experimental-renderer.js');require('../tools/animation/pixel-render-lab/lab-core.js');const L=global.PixelRenderLab;
test('original lab output exactly matches shipped renderer across same poses and secondary motion',()=>{
 for(const kind of ['idle','run','slide','attack'])for(const f of L.sequence(kind))for(let u=0;u<2;u++){
  const r=new baseline.Ras(baseline.W,baseline.H,2);baseline.paint(r,f.pose,FT.CanaryArt.UNIFORMS[u],{hair:f.hair,cloth:f.cloth});
  const a=L.render(f,u,'original');assert.equal(L.stats(r,a).changed,0,kind);
 }
});
test('clean/artistic preserve shape; all filters keep palette, native dimensions and deterministic output',()=>{
 const overall={clean:0,artistic:0,motion:0};
 for(const kind of ['idle','run','slide','attack']){
  const frames=L.sequence(kind);let total={clean:0,artistic:0,motion:0};
  for(let u=0;u<2;u++){
   // Palette includes all actual renderer pixels over the clip, plus defined
   // far-side and near-side indexed fabric colors used in other poses.
   const palette=new Set([0]);for(const f of frames)for(const c of L.render(f,u,'original').u)palette.add(c);
   for(const f of frames){const a=L.render(f,u,'original');for(const mode of L.modes.slice(1)){
    const b=L.render(f,u,mode),s=L.stats(a,b);assert.equal(b.w,208);assert.equal(b.h,184);assert.ok(s.changed<70);assert.ok(s.shape<20);
    if(mode!=='motion')assert.equal(s.shape,0);assert.equal(L.stats(b,L.render(f,u,mode)).changed,0);for(const c of b.u)assert.ok(palette.has(c),`${kind} ${mode} unexpected palette ${c}`);total[mode]+=s.changed;
   }}
  }for(const m of L.modes.slice(1))overall[m]+=total[m];
 }
 // Clean is allowed to be a no-op when the source contains no isolated specks.
 for(const m of ['artistic','motion'])assert.ok(overall[m]>0,m+' has no effect across the full suite');
});

test("clean filter removes an isolated same-material speck without changing edges",()=>{
 const rows=[".....",".TTT.",".TDT.",".TTT.","....."];
 assert.deepEqual(FT.CharReforged.cleanFabric(rows),[".....",".TTT.",".TTT.",".TTT.","....."]);
 assert.deepEqual(FT.CharReforged.cleanFabric(["..T..",".TDT.","..T.."]),["..T..",".TTT.","..T.."]);
});
