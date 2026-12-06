const test=require('node:test'),assert=require('node:assert/strict'),FT=require('./load.cjs');
const C=FT.campus;
function setup(char='dummy'){const w=new FT.World({mode:'practice',noProps:true}),f=w.addFighter({seat:0,team:0,char});Object.assign(f,{state:'stand',x:1100,y:0,room:0,grounded:true,vx:0,vy:0});return {w,f};}
test('Harrison above 26 swings a real campus door open without velocity loss, in both directions',()=>{
 for(const dir of [1,-1]){const {w,f}=setup(),d=C.doors[0];f.x=dir>0?d.x0-f.w/2-2:d.x1+f.w/2+2;f.vx=dir*28;f.woodChain=5;f.woodPassage=true;for(let i=0;i<4;i++)w.moveBody(f);assert.equal(w.doors[d.id].state,'swing');assert.equal(w.doors[d.id].hp,0);assert.equal(f.vx,dir*28);assert.equal(w.events.filter(e=>e.t==='slam'&&e.door===d.id).length,1);assert.ok(dir>0?f.x>d.x1:f.x<d.x0);assert.equal(w.props.length,0);}
});
test('ordinary speed, other characters and involuntary knockback do not gain door traversal',()=>{
 for(const [char,speed,state] of [['dummy',26,'stand'],['dummy',40,'stand'],['canary',40,'stand'],['janny',40,'stand'],['dummy',40,'hit']]){const {w,f}=setup(char),d=C.doors[0];Object.assign(f,{x:d.x0-f.w/2-2,vx:speed,state});w.moveBody(f);assert.equal(w.doors[d.id].state,'closed');assert.ok(f.x<=d.x0-f.w/2+.01);}
});
test('fast Harrison passes blocking furniture without shifting it; slow Harrison still collides',()=>{
 for(const speed of [26,28,56]){const {w,f}=setup();const p=w.addProp('vending',1000,0,{grounded:true});f.x=p.x-p.w/2-f.w/2-3;f.vx=speed;if(speed>26){f.woodChain=5;f.woodPassage=true;}const x=f.x;w.moveBody(f);if(speed>26){assert.equal(f.x,x+speed);assert.equal(f.vx,speed);assert.equal(p.x,1000);assert.equal(p.vx,0);const before=f.x;w.releasePin(f);assert.equal(f.x,before);}else assert.ok(f.x<=p.x-p.w/2-f.w/2+.01);}
});
test('deceleration inside furniture uses safe existing depinning; wall remains solid',()=>{
 const {w,f}=setup(),p=w.addProp('vending',1000,0,{grounded:true});f.x=1000;f.vx=0;for(let i=0;i<12;i++)w.releasePin(f);assert.ok(Math.abs(f.x-p.x)>=p.w/2+f.w/2);f.x=80;f.vx=-56;w.moveBody(f);assert.ok(f.x>=40+f.w/2-.01);assert.equal(f.vx,0);
});
