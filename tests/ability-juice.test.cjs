const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/render.js');require('../docs/js/hud.js');
const {B}=FT.util, R=FT.Renderer.prototype;
function context(){const log=[];let depth=0;const ctx=new Proxy({save(){depth++},restore(){depth--},fillText(s){log.push(s)},measureText(s){return {width:String(s).length*6}}},{get(o,k){return o[k]??(()=>{})}});return {ctx,log,depth:()=>depth};}
test('new ability event effects render, respect time pause and clean up with bounded lifetime',()=>{
 const r=Object.create(R);Object.assign(r,{cam:{room:1,shake:0},settings:{shake:0,intense:0,flashes:0},fx:[],pops:[],stopFx:[],impact:0,superEvents:[]});
 r.consume([{t:'woodexchange',x:50,y:-30,tx:80,ty:-20,room:1,before:[4,2],after:[0,0],amount:75,mode:'absorbTarget'},{t:'woodexchange',x:50,y:-30,tx:50,ty:-30,room:1,before:[0,0],after:[0,-5],amount:75,mode:'releaseSelf'},{t:'stickyThrow',x:50,y:-30,room:1,slot:2,dx:1,dy:0},{t:'stickyRecall',x:80,y:-20,room:1,slot:2},{t:'stickyMerge',x:100,y:-20,room:1,slot:2}]);
 assert.ok(r.fx.some(p=>p.kind==='kineticFold'&&p.reverse));assert.ok(r.fx.some(p=>p.kind==='kineticFold'&&!p.reverse));assert.ok(r.fx.some(p=>p.kind==='kineticLink'));assert.ok(r.fx.some(p=>p.kind==='paperFlick'));assert.ok(r.fx.some(p=>p.kind==='paperSeal'));assert.ok(r.fx.some(p=>p.kind==='stickyPaper'));assert.equal(r.cam.shake,0);
 const {ctx,depth}=context(),w={stops:[],roomLocked:()=>false,tick:1};r.drawFx(ctx,w,1/60,()=>true);assert.equal(depth(),0);const before=r.fx.map(p=>p.life);r.advanceEffects({...w,roomLocked:()=>true},5);assert.deepEqual(r.fx.map(p=>p.life),before);r.advanceEffects(w,60);assert.equal(r.fx.length,0);
});
test('paper power card and momentum power card use mapped keys and leave canvas state balanced',()=>{
 const w=new FT.World({mode:'practice',noProps:true}),wood=w.addFighter({seat:0,team:0,char:'dummy'}),janny=w.addFighter({seat:1,team:1,char:'janny'});wood.woodBank=150;wood.woodPreview={id:wood.id,x:wood.x,y:wood.y-30,w:wood.w,h:wood.h,angle:-Math.PI/2,delta:10,release:true,external:false};wood.woodPreviewT=8;const {ctx,log,depth}=context();
 FT.HUD.drawPowerCard(ctx,14,14,w,wood,{tauntKey:'X',abilityKey:'C'});assert.ok(log.includes('CAPTURE')&&log.includes('RELEASE')&&log.includes('150 P')&&log.includes('X')&&log.includes('C')&&log.includes('Tap on the beat')&&log.includes('O PUNCH'));assert.equal(depth(),0);
 log.length=0;FT.HUD.drawPowerCard(ctx,14,14,w,janny,{tauntKey:'Q',abilityKey:'E'});assert.ok(log.includes('COPY')&&log.includes('RECALL')&&log.includes('0/8'));assert.equal(depth(),0);
});
test('host sends the current Q/E previews only to their controlling viewer',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),src=fs.readFileSync(require('node:path').join(__dirname,'../docs/js/main.js'),'utf8');const w=new FT.World({mode:'practice',noProps:true}),wood=w.addFighter({seat:0,team:0,char:'dummy'}),janny=w.addFighter({seat:1,team:1,char:'janny'});wood.woodPreview={id:wood.id,x:wood.x,y:wood.y-30,angle:-Math.PI/2,delta:10,release:true,w:wood.w,h:wood.h};wood.woodPreviewT=8;janny.stickyMode=1;janny.stickyPreview={id:99,x:janny.x,y:janny.y,slot:0};
 const c={FT,C:FT.campus,Game:{local:()=>null},reconcile:()=>{},afterStep:()=>{}};vm.createContext(c);vm.runInContext(src.slice(src.indexOf('  const STATES ='),src.indexOf('  function hostBroadcast'))+src.slice(src.indexOf('  function applySnap('),src.indexOf('  // Developer network conditioner'))+'\nthis.snapshot=snapFor;this.apply=applySnap;',c);
 let snap=c.snapshot(w,wood,[]);assert.equal(snap.f.find(f=>f[0]===wood.id)[82].delta,10);assert.ok(snap.f.every(f=>!f[83]));snap=c.snapshot(w,janny,[]);assert.ok(snap.f.every(f=>!f[82]));assert.equal(snap.f.find(f=>f[0]===janny.id)[83].slot,0);const guest=new FT.World({mode:'practice',noProps:true});c.apply(guest,snap);assert.equal(guest.fighter(janny.id).stickyPreview.slot,0);
});
