// v1.15.4 Performance Reforging: the optional harness is inert in play, and the exact render caches
// never serve stale pixels when an editor replaces texture rows in place.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const FT=require('./load.cjs');for(const f of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+f+'.js');
const R=FT.CharReforged,A=FT.CanaryAnim,P=FT.CanaryArt.parts,U=FT.CanaryArt.UNIFORMS[0];
const hash=ras=>crypto.createHash('sha256').update(Buffer.from(ras.u.buffer)).digest('hex');
function render(yaw){const ras=new R.Ras(R.W,R.H,2),pose=R.preparePose({...A.P.ready,yaw});R.paint(ras,pose,U,{density:2,spatialCloth:true,cloth:{sway:1.2,spread:.8}});return hash(ras);}
test('performance harness does nothing unless ?perf or FT_PERF is set',()=>{
  const before=globalThis.FT.Perf;require('../docs/js/perf-intelligence.js');assert.equal(globalThis.FT.Perf,before);assert.equal(before,undefined);
  const html=fs.readFileSync(path.join(__dirname,'../docs/index.html'),'utf8');
  assert.ok(html.indexOf('js/perf-intelligence.js')>0&&html.indexOf('js/perf-intelligence.js')<html.indexOf('js/config.js'));
});
test('texture lookup caches are invalidated by in-place row edits and restored exactly',()=>{
  for(const yaw of [0,48,180]){
    const original=render(yaw);assert.equal(render(yaw),original,'repeat render is identical');
    // The spatial skirt reaches the cel only through the cached row/colour tables.
    const saved={profileSkirt:P.profileSkirt.slice()};for(let r=0;r<P.profileSkirt.length;r++)P.profileSkirt[r]=P.profileSkirt[r].replace(/[TL]/g,'D');
    try{assert.notEqual(render(yaw),original,'edited texture rows must change the native cel (no stale table)');}
    finally{for(const k in saved)for(let r=0;r<saved[k].length;r++)P[k][r]=saved[k][r];}
    assert.equal(render(yaw),original,'restoring the rows restores the exact cel');
  }
});
test('real-hardware benchmark launcher and CLI are present',()=>{
  const bat=fs.readFileSync(path.join(__dirname,'../RUN_PERF_BENCHMARK.bat'),'utf8');assert.match(bat,/serve\.mjs" --open --perf/);
  assert.match(fs.readFileSync(path.join(__dirname,'../tools/serve.mjs'),'utf8'),/--perf/);
  const cli=fs.readFileSync(path.join(__dirname,'../tools/perf/perf-cli.cjs'),'utf8');for(const c of ['bench','timers','parity','profile','compare','shots'])assert.ok(cli.includes(`'${c}'`)||cli.includes(`"${c}"`),c);
});
