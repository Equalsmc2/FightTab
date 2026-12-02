const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
function scene(face=1,ang=Math.PI/4){const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0});const p=w.addProp('trombone',1900,-180,{ang:ang*face,flip:face<0?1:0,owner:f.id,instrumentOwner:f.id,team:f.team});f.tromb=p.id;return {w,f,p};}
function bell(p){const a=p.flip?-1:1,c=Math.cos(p.ang),s=Math.sin(p.ang),offset=(p.ext?-15:3)*a;return [p.x+offset*c+5*s,p.y-p.h/2+offset*s-5*c];}
function book(w,p,face,x,y){return w.addProp('book',p.x+x*face,p.y-p.h/2+y+4);}
test('diagonal extension near a book in an empty AABB corner produces no phantom kick or crowd displacement',()=>{
 for(const face of [-1,1]){const {w,f,p}=scene(face),q=book(w,p,face,-5,60),before=bell(p);assert.equal(w.instrumentTipContact(p),null);w.strokeInstrument(p,f);assert.ok(p.ext);near(p.vx,0);near(p.vy,0);const after=bell(p);near(before[0],after[0]);near(before[1],after[1]);const xy=[p.x,p.y,q.x,q.y];w.settleCrowd();assert.deepEqual([p.x,p.y,q.x,q.y],xy);assert.equal(w.events.at(-1).contact,false);}
});
test('the actual diagonal tip contacts a book with mirrored backward and upward recoil',()=>{
 const results=[];for(const face of [-1,1]){const {w,f,p}=scene(face);book(w,p,face,45,35);const contact=w.instrumentTipContact(p);assert.ok(contact>0&&contact<36);w.strokeInstrument(p,f);assert.ok(p.ext);assert.ok(p.vx*face<-3&&p.vy<-3);assert.equal(w.events.at(-1).contact,true);results.push([contact,p.vx*face,p.vy,(p.x-1900)*face,p.y]);}results[0].forEach((v,i)=>near(v,results[1][i]));
});
test('free-air opening and closing preserves the drawn bell and incoming velocity at all angles',()=>{
 for(const face of [-1,1])for(const a of [0,.4,1.2,2.4,Math.PI,-1.7]){const {w,f,p}=scene(face,a);p.vx=2.1*face;p.vy=-3.4;const start=[p.x,p.y],before=bell(p);w.strokeInstrument(p,f);assert.ok(p.ext);bell(p).forEach((v,i)=>near(v,before[i]));near(p.vx,2.1*face);near(p.vy,-3.4);w.strokeInstrument(p,f);assert.equal(p.ext,false);near(p.x,start[0]);near(p.y,start[1]);near(p.vx,2.1*face);near(p.vy,-3.4);}
});
test('a real tip contact cannot shove the bell through a second blocker behind it',()=>{
 for(const face of [-1,1]){const {w,f,p}=scene(face,0);book(w,p,face,60,-5);book(w,p,face,-47,0);assert.ok(w.instrumentTipContact(p)!==null);const before=[p.x,p.y,p.vx,p.vy];w.strokeInstrument(p,f);assert.equal(p.ext,false);assert.deepEqual([p.x,p.y,p.vx,p.vy],before);assert.equal(w.events.at(-1).t,'deny');}
});
