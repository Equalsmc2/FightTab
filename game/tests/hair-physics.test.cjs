const test=require('node:test'), assert=require('node:assert/strict');
const FT=require('./load.cjs');
for(const f of ['canary-art','hair-physics','char-reforged','canary-anim']) require('../docs/js/'+f+'.js');
const H=FT.HairPhysics,R=FT.CharReforged,A=FT.CanaryAnim;
const spec=(x,y)=>[{id:'a',rest:[[x,y],[x-1,y+3],[x-2,y+6],[x-2,y+9]],config:{damping:.90,gravity:.10,shape:.018,bend:.018}}];
const tick=(s,i,x=0,y=0,frozen=false)=>H.update(s,spec(x,y),i/60,1/60,frozen,'test');
const rel=p=>p.map(q=>[q[0]-p[0][0],q[1]-p[0][1]]);
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('anchored locks are independent and preserve every segment length through acceleration, reversal and vertical motion',()=>{
 const s=H.create(),other=H.create();tick(s,0);tick(other,0);const rest=H.points(s,'a');
 for(let i=1;i<240;i++){const x=Math.sin(i/15)*25,y=Math.cos(i/19)*15;tick(s,i,x,y);const p=H.points(s,'a');approx(p[0][0],x);approx(p[0][1],y);for(let j=1;j<p.length;j++)approx(Math.hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1]),Math.hypot(rest[j][0]-rest[j-1][0],rest[j][1]-rest[j-1][1]));}assert.deepEqual(H.points(other,'a'),rest);
});
test('hair trails on acceleration and swings after braking, with damping to rest',()=>{
 const s=H.create();tick(s,0);for(let i=1;i<=18;i++)tick(s,i,i*3);const moving=rel(H.points(s,'a'));assert.ok(moving.at(-1)[0]<-3,JSON.stringify(moving));let forward=-Infinity;for(let i=19;i<35;i++){tick(s,i,54);forward=Math.max(forward,rel(H.points(s,'a')).at(-1)[0]);}assert.ok(forward>moving.at(-1)[0]+1);for(let i=35;i<300;i++)tick(s,i,54);const settled=rel(H.points(s,'a'));assert.ok(Math.abs(settled.at(-1)[0])<3);
});
test('frozen locks do not integrate; movement of the carrier translates them rigidly; duplicate frame draws are idempotent',()=>{
 const s=H.create();for(let i=0;i<10;i++)tick(s,i,i*2);const before=rel(H.points(s,'a'));for(let i=10;i<30;i++)tick(s,i,18+i,0,true);const p=H.points(s,'a');rel(p).forEach((q,i)=>{approx(q[0],before[i][0]);approx(q[1],before[i][1]);});tick(s,29,47,0,true);assert.deepEqual(H.points(s,'a'),p);tick(s,30,47,0);assert.notDeepEqual(H.points(s,'a'),p);
});
test('teleport and long visibility gaps reset hair rather than introduce stretched chains',()=>{const s=H.create();tick(s,0);tick(s,1,400);assert.deepEqual(H.points(s,'a')[0],[400,0]);tick(s,100,405);const p=H.points(s,'a');assert.ok(p.every(q=>Math.abs(q[0]-405)<10));});
test('high refresh rates do not change fixed-step results on constant motion',()=>{const a=H.create(),b=H.create();tick(a,0);tick(b,0);for(let i=1;i<=60;i++)tick(a,i,i*.8);for(let i=1;i<=120;i++)H.update(b,spec(i*.4,0),i/120,1/120,false,'test');const p=H.points(a,'a'),q=H.points(b,'a');for(let i=0;i<p.length;i++){approx(p[i][0],q[i][0]);approx(p[i][1],q[i][1]);}});
test('actual E2 renderer uses both locks on live movement, layered draws reuse one sample and frozen pose holds',()=>{
 const s=H.create(),f={char:'canary',face:1,x:0,y:0,state:'stand',grounded:true,vx:6,sf:0};let hair;
 for(let i=0;i<20;i++){f.x=i*6;const p=A.RUN_CYCLE[i%8];hair=R.hairFor(f,p,{hairState:s,hairTime:i/60,hairDt:1/60});assert.equal(Object.keys(hair).length,2);assert.ok(hair[1].flat().every(Number.isFinite));const before=JSON.stringify(s);R.draw(null,f,{reforgedPose:p,hairState:s,hairTime:i/60,hairDt:1/60,layer:'back'});R.draw(null,f,{reforgedPose:p,hairState:s,hairTime:i/60,hairDt:1/60,layer:'front'});assert.equal(JSON.stringify(s),before);}
 const p=A.P.ready;f.frozen=true;const h1=R.hairFor(f,p,{hairState:s,hairTime:20/60,hairDt:1/60});const h2=R.hairFor(f,p,{hairState:s,hairTime:21/60,hairDt:1/60});assert.deepEqual(h1,h2);
 const front={...A.P.ready,yaw:90},ras=new R.Ras(R.W,R.H);R.paint(ras,front,FT.CanaryArt.UNIFORMS[0],{hair:{[-1]:[[45,30],[50,31],[52,32],[54,33],[56,34],[58,35],[60,36],[62,37]],1:[[59,30],[56,31],[54,32],[52,33],[50,34],[48,35],[46,36],[44,37]]}});assert.ok(ras.u.some(x=>x!==0));
});
