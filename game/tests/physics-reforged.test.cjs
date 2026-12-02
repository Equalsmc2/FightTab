const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
const X=1900,close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
const world=()=>new FT.World({seed:15,mode:'practice',noProps:true});
function run(w,n){for(let i=0;i<n;i++)w.step({});}
function strike(y,kind='vending',move='jH'){
 const w=world(),f=w.addFighter({seat:0,team:0}),x=FT.campus.rooms[1].x0+300;
 Object.assign(f,{x,y,room:1,face:1,grounded:false,state:'air',vx:0,vy:0});
 const p=w.addProp(kind,x+40,0,{grounded:true});FT.Fighter.startAttack(w,f,move);f.sf=FT.fighters.canary.moves[move].hit[0].f0;FT.Fighter.resolveHits(w);
 assert.ok(f.hitIds.includes(-p.id));return {w,f,p};
}
test('same heavy attack at different heights overturns a cabinet only when torque exceeds stability barrier',()=>{
 const low=strike(-45),high=strike(-85);close(low.p.vx,high.p.vx);assert.ok(high.p.av>low.p.av*2);
 for(let i=0;i<35;i++){low.w.updateProp(low.p);high.w.updateProp(high.p);}
 close(low.p.ang,0);close(high.p.ang,Math.PI/2);close(high.p.w,110);close(high.p.h,64);close(high.p.y,0);
});
test('continuous rotation preserves airborne center, actual dimensions and removes empty-corner combat contacts',()=>{
 const w=world(),p=w.addProp('locker',X,-180,{ang:Math.PI/4,av:.1});const sz=FT.propSize('locker',p.ang);close(p.w,sz.w);close(p.h,sz.h);
 const cy=p.y-p.h/2;w.updateProp(p);close(p.y-p.h/2,cy+.6);assert.ok(p.ang>Math.PI/4);
 const q=w.addProp('locker',X+300,-180,{ang:Math.PI/4});const corner={x0:q.x-q.w/2+.1,x1:q.x-q.w/2+1,y0:q.y-q.h+.1,y1:q.y-q.h+1};
 assert.equal(FT.propOverlaps(q,corner),false);assert.equal(FT.propOverlaps(q,{x0:q.x-3,x1:q.x+3,y0:q.y-q.h/2-3,y1:q.y-q.h/2+3}),true);
});
test('solid rotation never enlarges into an adjacent prop, and held props regain base dimensions',()=>{
 const w=world(),a=w.addProp('locker',X,0,{grounded:true,av:.25}),b=w.addProp('locker',X+40,0,{grounded:true});
 w.updateProp(a);close(a.ang,0);close(a.w,40);assert.equal(a.tipTarget,undefined);assert.ok(a.x+a.w/2<=b.x-b.w/2);
 const c=w.addProp('chair',X+200,-80,{ang:1.3,carrier:123});const k=FT.KINDS.chair;close(c.w,k[0]);close(c.h,k[1]);
});
test('stack transport is bottom-up even when top was created first; breaking support releases top',()=>{
 const w=world(),top=w.addProp('book',X,-50,{grounded:true}),bottom=w.addProp('cart',X,0,{grounded:true,vx:5});top.ground=bottom;
 run(w,12);assert.ok(bottom.x>X+45);close(top.x,bottom.x);close(top.y,bottom.y-bottom.h);assert.equal(top.ground,bottom);
 w.breakProp(bottom);run(w,3);assert.equal(top.grounded,false);assert.ok(top.y>-50);
});
test('stopped rotating prop and stack remain fixed; thaw resumes angular motion',()=>{
 const {w,f,p}=strike(-85);w.beginStop(f,'full',120);w.computeFrozen();assert.ok(p.frozen);const old=[p.x,p.y,p.ang,p.av,p.w,p.h];
 for(let i=0;i<10;i++)w.updateProp(p);assert.deepEqual([p.x,p.y,p.ang,p.av,p.w,p.h],old);
 w.endStop(w.stops[0],'manual');run(w,FT.RESUME_FRAMES+8);assert.ok(p.ang>0);
});
test('wheeled object rolls longer upright than on its side, and round props spin without changing dimensions',()=>{
 const w=world(),a=w.addProp('cart',X,0,{grounded:true,vx:5}),b=w.addProp('cart',X+300,0,{grounded:true,vx:5,ang:Math.PI/2});
 for(let i=0;i<10;i++){w.updateProp(a);w.updateProp(b);}assert.ok(a.vx>b.vx+2);
 const ball=w.addProp('ball',X+600,0,{grounded:true,vx:5});w.updateProp(ball);assert.ok(ball.ang>0);close(ball.w,14);close(ball.h,14);
});
test('collisions impart torque based on contact height, centered contacts impart no spin',()=>{
 const w=world(),a=w.addProp('ball',X,-55,{vx:15}),b=w.addProp('locker',X+28,0);w.collideProps(a,b,'vx',1);assert.ok(Math.abs(b.av)<.02);
 const c=w.addProp('ball',X+100,-100,{vx:15}),d=w.addProp('locker',X+128,0);w.collideProps(c,d,'vx',1);assert.ok(d.av>0);assert.ok(Math.abs(d.av)>Math.abs(b.av));
});

test('fast stack displacement is swept and cannot skip a thin blocker',()=>{
 const w=world(),p=w.addProp('book',X,-50),q=w.addProp('cart',X,0);
 const blockers=w.blockers.bind(w);w.blockers=(b,x0,y0,x1,y1,out)=>{
  blockers(b,x0,y0,x1,y1,out);if(x0<X+30&&x1>X+27)out.push({x0:X+27,x1:X+30,y0:-100,y1:0,type:'solid',ref:{}});return out;
 };
 assert.equal(w.transportStack(p,q,X+60,-50),false);assert.ok(p.x+p.w/2<=X+27);
});
test('a nonfrozen prop stays supported on a frozen airborne surface despite stored spin',()=>{
 const w=world(),f=w.addFighter({seat:0,team:0});Object.assign(f,{room:1,x:X-100,y:0});
 const q=w.addProp('cart',X,-50,{room:1,av:.3}),p=w.addProp('book',X,-100,{room:1,grounded:true,ground:q,personal:30});
 w.beginStop(f,'full',100);run(w,4);assert.ok(q.frozen&&!p.frozen);assert.equal(p.ground,q);close(p.y,-100);close(q.ang,0);
});
