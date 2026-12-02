const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
const B=FT.util.B;
function strike(kind,move,{frozen=false,air=false,vy=0}={}){
 const w=new FT.World({seed:1,mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0});
 const x=FT.campus.rooms[1].x0+300;Object.assign(f,{x,y:0,face:1,room:1,state:'stand',grounded:true,vx:0,vy:0});
 const m=FT.fighters.canary.moves[move],hb=m.hit[0];
 const p=w.addProp(kind,x+(hb.x0+hb.x1)/2,0,{grounded:!air,vy,frozen});
 // Use the exact active hitbox with the prop's center intersecting it, rather than relying on room fixtures.
 p.y=Math.min(0,(hb.y0+hb.y1)/2+p.h/2);if(!air&&p.y!==0)p.grounded=false;
 FT.Fighter.startAttack(w,f,move);f.sf=hb.f0;FT.Fighter.resolveHits(w);assert.ok(f.hitIds.includes(-p.id),`${kind}/${move} hit`);return {p,w,f};
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('assisted up light uses normal palm impulse on every physical prop, but fighter launch stays unchanged',()=>{
 for(const kind of ['book','ball','chair','desk','cart','bookcart','vending','locker','trombone']){
  const a=strike(kind,'8L').p,b=strike(kind,'liftPalm').p;close(a.vx,b.vx);close(a.vy,b.vy);
 }
 assert.deepEqual(FT.fighters.canary.moves.liftPalm.hit[0].kb,[1.65,-12]);
});
test('solid desks and carts can be lifted; mass resists light hits and strong launchers lift heavy fixtures',()=>{
 for(const k of ['desk','cart','bookcart']){const p=strike(k,'liftPalm').p;assert.ok(p.vy<0,k);assert.equal(p.grounded,false);}
 for(const k of ['vending','locker']){assert.equal(Math.abs(strike(k,'liftPalm').p.vy),0,k);assert.ok(strike(k,'8H').p.vy<0,k);}
 assert.ok(strike('desk','8L').p.vy<strike('cart','8L').p.vy);
});
test('side attacks retain ground sliding and do not reset airborne vertical velocity',()=>{
 for(const k of ['desk','cart','vending','locker']){
  const p=strike(k,'5L').p;assert.equal(Math.abs(p.vy),0);assert.ok(p.vx>0);
  close(strike(k,'5L',{air:true,vy:5}).p.vy,5);
 }
});
test('frozen solid props accumulate normal up-light impulse without moving',()=>{
 const {p,w,f}=strike('cart','liftPalm',{frozen:true});const {x,y,vx,vy}=p;assert.ok(vy<0);assert.ok(p.stopImpacts.length);
 f.hitIds=[];f.hitstop=0;FT.Fighter.resolveHits(w);close(p.vx,vx*2);close(p.vy,vy*2);close(p.x,x);close(p.y,y);
});
