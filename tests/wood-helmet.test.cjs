const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const f of ['canary-art','canary-spatial-art','hair-physics','new-girl-art','char-reforged','canary-anim'])require('../docs/js/'+f+'.js');
const art=FT.WoodHelmetArt,R=FT.CharReforged,def=FT.AnimCore.DEFS.canary;
const color=hex=>{let n=parseInt(hex.slice(1),16);return (0xff000000|((n&255)<<16)|(n&0xff00)|(n>>>16))>>>0;};
test('helmet has eight opaque indexed native-size views with consistent mirrored neck pivots',()=>{
 assert.equal(art.views.length,8);assert.equal(new Set(art.views).size,8);
 for(const v of art.views){const a=art.assets[v];assert.equal(a.rows.length,40);assert(a.rows.every(r=>r.length===40));assert(a.rows.every(r=>[...r].every(c=>c==='.'||/^#[0-9a-f]{6}$/i.test(art.palette[c]||''))));assert.equal(a.pivot[1],34);assert.equal(a.pivot[0],v.endsWith('left')?20:19);assert(a.rows.join('').includes('R'));if(v!=='rear')assert(a.rows.join('').includes('v'));}
 for(const v of ['quarter','profile','rear-quarter'])assert.deepEqual(art.assets[v+'-left'].rows,art.assets[v+'-right'].rows.map(r=>[...r].reverse().join('')));
});
test('helmet is rendered at all eight yaws and both uniform colors; head socket stays finite',()=>{
 const fire=color(art.palette.R),glass=color(art.palette.v);const seen=new Set();
 for(let i=0;i<8;i++)for(let t=0;t<2;t++){const p={...def.poses.ready,yaw:90-i*45};const c=R.celFor(p,FT.CanaryArt.UNIFORMS[t],{char:'dummy',density:2,volume:true});assert(c.u.includes(fire));if(i!==4)assert(c.u.includes(glass));assert(c.out.headSocket.every(Number.isFinite));seen.add(c.u.reduce((a,v)=>a+Number(v===fire),0));}assert(seen.size>2);
});
test('helmet survives pitch, slide, aerial, guard, attacks and KO without clipping the cel boundary',()=>{
 const fire=color(art.palette.R);for(const k of ['ready','slip','dash','apex','guard','counter','throwF','hitAir','ko','roll1']){const p={...def.poses[k],headPitch:17};const c=R.celFor(p,FT.CanaryArt.UNIFORMS[0],{char:'dummy',density:2,volume:true,spriteArt:10});assert(c.u.includes(fire),k);for(let x=0;x<208;x++){assert.equal(c.u[x],0,k);assert.equal(c.u[183*208+x],0,k);}for(let y=0;y<184;y++){assert.equal(c.u[y*208],0,k);assert.equal(c.u[y*208+207],0,k);}}
});
test('shared curved optics foreshorten toward profile; intake grille self-occludes',()=>{
 const count=(v,y0,y1,ink)=>art.assets[v].rows.slice(y0,y1).reduce((n,r)=>n+[...r].filter(c=>ink.includes(c)).length,0);
 const glass=['front','quarter-right','profile-right'].map(v=>count(v,13,26,'vwsg'));
 const intake=['front','quarter-right','profile-right'].map(v=>count(v,26,33,'v'));
 assert(glass[0]>glass[1]&&glass[1]>glass[2]&&glass[2]>0);
 assert(glass[2]<glass[0]*.4);
 assert(intake[0]>intake[1]&&intake[1]>intake[2]&&intake[2]>0&&intake[2]<=2);
});
