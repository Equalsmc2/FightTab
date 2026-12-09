const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
require('../docs/js/supernatural.js');const B=FT.util.B;
test('six outdoor benches replaced by compact heavy tables; no bench runtime props',()=>{const p=FT.campus.props.filter(p=>p.kind==='courtyardtable');assert.equal(p.length,6);assert.ok(p.every(p=>FT.campus.areas[FT.campus.areaId(FT.campus.rooms.find(r=>p.x>=r.x0&&p.x<r.x1&&r.y1===0)?.id??8)].outdoor));assert.equal(FT.KINDS.bench,undefined);assert.equal(FT.KINDS.courtyardtable[0],84);assert.equal(FT.KINDS.courtyardtable[5],0);});
function scene(){const w=new FT.World({noProps:true,mode:'practice'}),f=w.addFighter({seat:0,team:0}),p=w.addProp('courtyardtable',5090,0,{grounded:true});Object.assign(f,{x:p.x-96,y:0,room:8,state:'stand',sf:0,grounded:true,vx:0,vy:0,spawnInv:0,face:1});return {w,f,p};}
test('full input-driven slide traverses the table while it stays in place',()=>{const {w,f,p}=scene();for(let i=0;i<24;i++)w.step({0:B.right|B.down|(i===0?B.dash:0)});assert.ok(f.x>p.x+p.w/2+f.w/2);assert.equal(f.state,'slide');assert.equal(p.x,5090);});
test('standing fighters collide; tilted, moving or armed tables are not underpasses',()=>{const {w,f,p}=scene();const blockers=()=>w.blockers(f,p.x-10,-25,p.x+10,-1,[]).some(b=>b.ref===p);assert.ok(FT.underpass(p));assert.ok(blockers());f.state='slide';assert.equal(blockers(),false);for(const v of [{ang:.3},{av:.2},{vx:2},{armed:1}]){Object.assign(p,v);assert.equal(FT.underpass(p),false);assert.ok(blockers());Object.assign(p,{ang:0,av:0,vx:0,armed:0});}});
test('bubble expands to cover every corner, irrespective of caster location',()=>{const view={x:0,y:0,w:1200,h:650};for(const [x,y] of [[0,0],[600,325],[1199,649]]){let prior=-1;for(let i=0;i<=24;i++){const b=FT.Supernatural.bubbleMetrics(view,1280,720,x,y,i/24);assert.ok(b.radius>=prior);prior=b.radius;if(i===24)for(const [xx,yy] of [[0,0],[0,720],[1280,0],[1280,720]])assert.ok(b.radius>Math.hypot(xx-b.cx,yy-b.cy));}}});
test('watch charging and banked charge produce no local supernatural lens',()=>{const {w,f}=scene(),view={x:4500,y:-600,w:1200,h:650};for(const state of ['stopwind','stand','stopcast']){f.state=state;f.stopCharge=300;assert.equal(FT.Supernatural.collect(w,view,f.room,new Map(),[],{},0),null);}w.beginStop(f,'full',120);assert.ok(FT.Supernatural.collect(w,view,f.room,new Map(),[],{},0)?.time);});
test('gallery temporal front matches existing bubble geometry and rejects mixed optics',()=>{
 const SN=FT.Supernatural,view={x:0,y:-650,w:1200,h:650},time={x:600,y:-40,progress:.52};
 const plan={time,effects:[],fields:[],breaks:[],fragments:[]};
 const m=SN.galleryStop(plan,view,960,540),b=SN.bubbleMetrics(view,960,540,time.x,time.y,time.progress);
 assert.deepEqual(m,{cx:b.cx,cy:b.cy,radius:b.radius,progress:.52});
 assert.equal(SN.galleryStop(null,view,960,540),null);
 for(const key of ['effects','fields','breaks','fragments'])assert.equal(SN.galleryStop({...plan,[key]:[{}]},view,960,540),null);
 assert.equal(SN.galleryStop({...plan,time:{...time,progress:1}},view,960,540).progress,1);
});
test('gallery full-stop opening animates even while the caster is frozen in the entry tableau',()=>{
 const {w,f}=scene(),view={x:4500,y:-600,w:1200,h:650};const s=w.beginStop(f,'full',120,true);w.computeFrozen();assert.equal(f.frozen,true);
 let last=-1;for(const age of [0,3,6,12,18,24]){w.tick=s.start+age;const plan=FT.Supernatural.collect(w,view,f.room,new Map(),[],{},w.tick/60,true,{galleryEntry:true});assert.equal(plan.time.progress,FT.TemporalCue.entryProgress(age));assert.ok(plan.time.progress>last);last=plan.time.progress;}
 assert.equal(FT.Supernatural.collect(w,view,f.room,new Map(),[],{},0,true).time.progress,1);
});
