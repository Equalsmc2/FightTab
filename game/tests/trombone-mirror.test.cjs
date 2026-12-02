const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
const B=FT.util.B, origin=1900, eps=1e-7;
function toss(face,delay=0){const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0});Object.assign(f,{x:origin,y:0,face,room:1,state:'stand',grounded:true});w.step({0:B.special});for(let i=0;!f.tromb&&i<60;i++)w.step({});const p=w.prop(f.tromb);assert.ok(p);for(let i=0;i<delay;i++)w.step({});return {w,f,p};}
function near(a,b){assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);}
function mirror(a,b){near(a.x-origin,origin-b.x);near(a.y,b.y);near(a.vx,-b.vx);near(a.vy,b.vy);near(a.ang,-b.ang);near(a.av,-b.av);near(a.w,b.w);near(a.h,b.h);assert.equal(a.ext,b.ext);assert.equal(a.grounded,b.grounded);assert.equal(a.flip,0);assert.equal(b.flip,1);}
test('left and right actual special throws have mirrored slide ends and equivalent bounce windows',()=>{
 for(let delay=0;delay<40;delay++) {const a=toss(-1,delay),b=toss(1,delay);mirror(a.p,b.p);a.w.step({0:B.special});b.w.step({0:B.special});mirror(a.p,b.p);if(delay>=24&&delay<36)assert.ok(a.p.ext&&a.p.vy<-8&&!a.p.grounded,`bounce at ${delay}`);}
});
test('settled throws can bounce off the floor in either direction; retract and owner retrieval remain available',()=>{
 for(const face of [-1,1]){const {w,f,p}=toss(face,60);assert.ok(p.grounded);w.step({0:B.special});assert.ok(p.ext&&p.vy<-8&&p.y<0);for(let i=0;i<60;i++)w.step({});w.step({0:B.special});assert.equal(p.ext,false);for(let i=0;i<70;i++)w.step({});Object.assign(f,{x:p.x,y:p.y,room:p.room,grounded:true,state:'stand',sf:0});w.step({0:B.interact});assert.equal(f.tromb,0);}
});
test('mirrored slide axis recoils off furniture but never adds thrust in free air',()=>{
 for(const face of [-1,1]){for(const contact of [false,true]){const {w,f,p}=toss(face);Object.assign(p,{x:origin,y:-170,ang:Math.PI,grounded:false,vx:0,vy:0,av:0});Object.assign(p,FT.tromboneSize(p.ang,false));if(contact)w.addProp('locker',origin+face*58,-120,{grounded:true});w.strokeInstrument(p,f);assert.equal(p.ext,true);if(contact)assert.ok(p.vx*face<-5);else near(p.vx,0);near(p.vy,0);}}
});
