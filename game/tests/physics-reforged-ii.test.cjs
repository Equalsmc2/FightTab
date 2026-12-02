const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
const X=1900, W=()=>new FT.World({seed:15,mode:'practice',noProps:true});
const run=(w,n,b=0)=>{for(let i=0;i<n;i++)w.step({0:b});};
const fighter=(w,x=X,y=0)=>Object.assign(w.addFighter({seat:0,team:0}),{x,y,room:1,grounded:y===0,ground:null,state:y===0?'stand':'air',vx:0,vy:0,inv:0,spawnInv:0});
const box=(w,x,y)=>w.addProp('locker',x,y,{grounded:y===0});
test('off-centre cargo slides off a cart rather than hovering; centered cargo remains supported',()=>{
 const w=W(),q=w.addProp('cart',X,0,{grounded:true}),a=w.addProp('book',X+39,-50,{grounded:true,ground:q}),b=w.addProp('book',X-8,-50,{grounded:true,ground:q});run(w,35);assert.ok(a.x>X+42&&a.y>-40,JSON.stringify([a.x,a.y]));assert.equal(b.ground,q);assert.equal(b.y,-50);
});
test('crowded overlapping drops separate without new velocity or damage; frozen body stays fixed',()=>{
 const w=W(),a=box(w,X,0),b=w.addProp('desk',X+39,0,{grounded:true});a.frozen=true;const hp=[a.hp,b.hp];for(let i=0;i<5;i++)w.settleCrowd();assert.equal(a.x,X);assert.ok(b.x>=X+52-.15);assert.deepEqual([a.hp,b.hp],hp);assert.equal(b.vx,0);
});
test('crowd correction does not shift a base after its cargo is transported',()=>{
 const w=W(),a=w.addProp('cart',X,0,{grounded:true}),b=box(w,X+50,0),top=w.addProp('book',X,-50,{grounded:true,ground:a});w.settleCrowd();assert.equal(a.x,X);assert.equal(top.x,X);assert.ok(b.x>=X+55-.15);
});
test('pin release eases to a free side without damage or changing furniture',()=>{
 const w=W(),f=fighter(w),p=box(w,X,0);for(let i=0;i<10;i++){const x=f.x;w.releasePin(f);assert.ok(Math.abs(f.x-x)<=8);}assert.ok(Math.abs(f.x-p.x)>=(f.w+p.w)/2-.15);assert.equal(f.hp,100);assert.equal(p.x,X);
});
test('pin escape chooses clear side, cannot cross a new wall, and never moves frozen fighters',()=>{
 const w=W(),f=fighter(w),p=box(w,X,0),old=w.blockers.bind(w);w.blockers=(b,x0,y0,x1,y1,out)=>{old(b,x0,y0,x1,y1,out);if(x0<X-23&&x1>X-26&&y0<0&&y1>-150)out.push({x0:X-26,x1:X-23,y0:-150,y1:0,type:'solid',ref:{}});return out;};f.frozen=true;w.releasePin(f);assert.equal(f.x,X);f.frozen=false;for(let i=0;i<10;i++)w.releasePin(f);assert.ok(f.x>X+20);assert.equal(f.hp,100);
});
test('pin release uses vertical escape only with headroom and no new blocker',()=>{
 const w=W(),f=fighter(w),p=box(w,X,0);box(w,X-40,0);box(w,X+40,0);f.vy=10;for(let i=0;i<15;i++)w.releasePin(f);assert.ok(f.y<=-109);assert.equal(f.vy,0);assert.equal(f.hp,100);assert.equal(p.x,X);
});
test('fighter already overlapping a cabinet can walk away but not through a separate obstacle',()=>{
 const w=W(),f=fighter(w,X+10),p=box(w,X,0);box(w,X+60,0);w.stepX(f,5);assert.equal(f.x,X+15);for(let i=0;i<15;i++)w.stepX(f,5);assert.ok(f.x<=X+40-f.w/2+.1);assert.equal(p.x,X);
});
test('rearmed chain preserves recent per-target contact history while still transferring ownership',()=>{
 const w=W(),f=fighter(w),a=w.addProp('desk',X-80,-100,{vx:14,armed:90,owner:f.id,team:0}),b=w.addProp('cart',X-10,-100,{armed:0,hitT:{[f.id]:7}});w.collideProps(a,b,'vx',1);assert.equal(b.owner,f.id);assert.equal(b.hitT[f.id],7);
});
test('swept rider transport stops at a thin obstacle even if destination is clear',()=>{
 const w=W(),f=fighter(w,X,-50),q=w.addProp('cart',X,0),old=w.blockers.bind(w);w.blockers=(b,x0,y0,x1,y1,out)=>{old(b,x0,y0,x1,y1,out);if(x0<X+31&&x1>X+28&&y0<-60&&y1>-150)out.push({x0:X+28,x1:X+31,y0:-150,y1:-60,type:'solid',ref:{}});return out;};assert.equal(w.transportStack(f,q,X+75,-50),false);assert.ok(f.x+f.w/2<=X+28+.1);
});
test('angular sweep refuses an intermediate obstruction even when the target angle would fit',()=>{
 const w=W(),p=w.addProp('locker',X,-180,{ang:.35,av:.6});let attempts=0;w.instrumentFits=(_p,x,y,width,height)=>{attempts++;return width<91||width>103;};const oldCenter=p.y-p.h/2;w.updateProp(p);assert.ok(attempts>1);assert.ok(p.ang<.95);assert.equal(p.av,0);assert.ok(Math.abs(p.y-p.h/2-oldCenter-.6)<1e-6);assert.ok(Math.abs(p.w-FT.propSize(p.kind,p.ang).w)<1e-6);
});
test('sleeping cargo drops immediately when a wooden floor is broken',()=>{
 const w=W(),floor=FT.campus.breakables.find(b=>b.kind==='floor'),p=w.addProp('book',(floor.x0+floor.x1)/2,floor.y0,{grounded:true,ground:floor,rest0:100});w.breaks[floor.id].broken=true;w.tick=1;w.updateProp(p);assert.ok(!p.grounded&&p.y>floor.y0);
});
