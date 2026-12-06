// Creator Engine Look tab: character palette colours as numeric tuning paths (look.*, 0xRRGGBB).
const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
for(const n of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim','tuning'])require('../docs/js/'+n+'.js');
const T=FT.Tuning,A=FT.CanaryArt;
const paths=()=>{const out=[];const walk=(o,pre)=>{for(const [k,v] of Object.entries(o))if(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))out.push([pre+k,v]);};
  A.UNIFORMS.forEach((u,i)=>walk(u,`look.girl.uniform.${i}.`));walk(A.BODY,'look.girl.body.');walk(A.pigments,'look.girl.head.');
  for(const s of Object.keys(FT.MaleArt.palettes))walk(FT.MaleArt.palettes[s],`look.harrison.${s}.`);walk(FT.NewGirlArt.palette,'look.janny.head.');return out;};
test('every palette colour has a numeric look path equal to its hex value',()=>{
  const ps=paths();assert.ok(ps.length>100,'got '+ps.length);
  for(const [p,hex] of ps){assert.ok(T.exists(p),p);assert.equal(T.get(p),parseInt(hex.slice(1),16),p);}
});
test('setting a colour writes the palette string and refreshes identity-keyed caches; reset restores',()=>{
  const before=A.UNIFORMS[0],top=before.top;
  assert.ok(T.set('look.girl.uniform.0.top',0x2e8b57));
  assert.equal(A.UNIFORMS[0].top,'#2e8b57');assert.notEqual(A.UNIFORMS[0],before,'new identity so renderer caches miss');
  assert.equal(T.get('look.girl.uniform.0.top'),0x2e8b57);
  T.reset('look.girl.uniform.0.top');assert.equal(A.UNIFORMS[0].top,top);
  assert.ok(T.set('look.harrison.northfield.T',0xffffff));assert.equal(FT.MaleArt.palettes.northfield.T,'#ffffff');T.reset('look.harrison.northfield.T');
  assert.ok(T.set('look.janny.head.g',0));assert.equal(FT.NewGirlArt.palette.g,'#000000');T.reset('look.janny.head.g');
});
test('out-of-range values clamp to a valid colour; non-colour keys do not exist',()=>{
  assert.ok(T.set('look.girl.body.skin',-5));assert.equal(A.BODY.skin,'#000000');
  assert.ok(T.set('look.girl.body.skin',1e9));assert.equal(A.BODY.skin,'#ffffff');T.reset('look.girl.body.skin');
  assert.equal(T.exists('look.girl.body.nothing'),false);assert.equal(T.exists('look.harrison.nowhere.T'),false);
});
test('saved look values apply from a tuning table',()=>{
  const missing=T.apply({'look.girl.uniform.1.skirt':0x112233});assert.deepEqual(missing,[]);
  assert.equal(A.UNIFORMS[1].skirt,'#112233');T.reset('look.girl.uniform.1.skirt');
});
