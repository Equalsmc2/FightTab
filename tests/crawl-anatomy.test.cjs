const test=require('node:test'),assert=require('node:assert/strict');
const FT=require('./load.cjs');for(const name of ['canary-art','hair-physics','char-reforged','canary-anim'])require('../docs/js/'+name+'.js');
const A=FT.CanaryAnim,R=FT.CharReforged;
const SK=p=>R.skeleton(R.preparePose(p));
function lengths(p,label){
  const s=SK(p);
  for(const l of [s.nl,s.fl]){
    assert.ok(Math.abs(Math.hypot(...l.r.map((v,i)=>v-l.k[i]))-R.BONE.thigh)<1e-6,label+' thigh');
    assert.ok(Math.abs(Math.hypot(...l.k.map((v,i)=>v-l.f[i]))-R.BONE.shin)<1e-6,label+' shin');
  }
  for(const l of [p.nl,p.fl])assert.ok(l[1]>=-150&&l[1]<=0,label+' knee hinges backward, bounded');
  return s;
}
test('crawl, vent reach, hoist and hang poses keep fixed bone lengths and a backward-hinged knee',()=>{
  A.CRAWL_CYCLE.forEach((p,i)=>lengths(p,'crawl '+i));
  for(const k of ['CRAWL_REST','VENT_REACH_POSE','VENT_HOIST_POSE','VENT_HANG_POSE'])lengths(A[k],k);
});
function box(p){const r=new R.Ras(R.W,R.H);R.paint(r,p,FT.CanaryArt.UNIFORMS[0],{});const u=r.u;let top=1e9,bot=-1;
  for(let y=0;y<R.H;y++)for(let x=0;x<R.W;x++)if(u[y*R.W+x]>>>24){top=Math.min(top,y);bot=Math.max(bot,y);}return bot-top+1;}
test('crawl is a low scramble: rendered body stays well under standing height and inside the duct',()=>{
  const stand=box(A.P.ready);
  for(const [i,p] of [...A.CRAWL_CYCLE,A.CRAWL_REST].entries()){
    assert.ok(p.lean>=55,'torso near horizontal '+i);
    assert.ok(box(p)<=stand*.78,'low silhouette '+i);
  }
  // 72px standing height maps to the standing sprite; the visible crawler must fit the 60px duct with a few pixels to spare.
  const crawlWorld=box(A.CRAWL_REST)/stand*72;
  assert.ok(crawlWorld<=56,'visible crawl height fits the 60px duct '+crawlWorld);assert.ok(crawlWorld>=40,'duct is not oversized for the crawler '+crawlWorld);
});
test('crawl cycle alternates diagonal limb pairs: opposite hands and feet are half a cycle apart',()=>{
  for(let i=0;i<4;i++){
    const a=SK(A.CRAWL_CYCLE[i]),b=SK(A.CRAWL_CYCLE[i+4]);
    for(const [x,y] of [[a.nl.f,b.fl.f],[a.fl.f,b.nl.f],[a.na.h,b.fa.h],[a.fa.h,b.na.h]])for(let k=0;k<2;k++)assert.ok(Math.abs(x[k]-y[k])<1e-6,'second half mirrors first half');
  }
  // near hand and the opposite (far) foot step together
  const s=SK(A.crawlPose(0));assert.ok(Math.abs((s.na.h[1]<2.6)-(s.fl.f[1]<2.6))===0,'diagonal pair shares stance');
});
test('crawl contacts: planted hands and feet lie on the floor, are pinned while the body travels, and lift to swing',()=>{
  const FLOOR=1.5,N=64;let handStance=0,footStance=0,handLift=0;const pin={na:[],fa:[],nl:[],fl:[]};
  for(let i=0;i<2*N;i++){
    const u=i/N,p=A.crawlPose(u),s=SK(p),dist=u*A.CRAWL_LEN/1.5;
    for(const n of ['na','fa']){const h=s[n].h;assert.ok(h[1]>=FLOOR-.2,'hand never below floor');if(h[1]<FLOOR+.3){handStance++;pin[n].push(h[0]+dist);}else handLift++;}
    for(const n of ['nl','fl']){const f=s[n].f;assert.ok(f[1]>=FLOOR-.2,'foot never below floor');if(f[1]<FLOOR+.3){footStance++;pin[n].push(f[0]+dist);}}
    assert.ok(p.reach&&p.feet,'hands and feet are IK targets so palms and soles go flat on contact');
  }
  assert.ok(handStance>=N*1.2&&footStance>=N*1.2,'each limb spends roughly half the cycle planted: '+handStance+' '+footStance);
  assert.ok(handLift>0,'hands lift to swing forward');
  // ground-relative position of a planted limb is constant within a stance, to under a pixel
  for(const [n,xs] of Object.entries(pin)){const runs=[];let cur=[];for(const x of xs){if(cur.length&&Math.abs(x-cur[cur.length-1])>3){runs.push(cur);cur=[];}cur.push(x);}runs.push(cur);
    for(const r of runs)assert.ok(Math.max(...r)-Math.min(...r)<1.2,n+' slides by '+(Math.max(...r)-Math.min(...r)).toFixed(2));}
});
test('crawl pose is selected by the animation state, driven by travelled distance and rests when still',()=>{
  const f={state:'crawl',char:'canary',face:1,grounded:true,vx:2.3,sf:0};
  const names=new Set();for(let d=0;d<A.CRAWL_LEN+2;d+=2)names.add(A.celFor(f,{anim:{dist:d}}).name);
  assert.equal(names.size,8,'all eight cycle cels reached over one stride length');
  assert.equal(A.celFor({...f,vx:0},{anim:{dist:10}}).name,'crawl rest');
});
test('vent hoist track rises from reach into crawl and never fires for non-vent states',()=>{
  const up={state:'vent',char:'canary',face:1,grounded:true,ventAct:{dir:'up'},sf:0};
  const nm=[0,3,7,11,14,18].map(sf=>A.celFor({...up,sf},{}).name);
  assert.ok(nm[0].startsWith('vent')&&nm[nm.length-1].startsWith('vent'));
  const down={...up,ventAct:{dir:'down'},sf:4};assert.equal(A.celFor(down,{}).name,'vent hang');
});

test('the crawl gait is continuous: neighbouring phases differ by small joint steps and the cycle repeats with distance',()=>{
  const N=96;let worst=0;
  for(let i=0;i<N;i++){const a=A.crawlPose(i/N),b=A.crawlPose((i+1)/N);for(const k of ['nl','fl','na','fa'])for(let h=0;h<2;h++)worst=Math.max(worst,Math.abs(a[k][h]-b[k][h]));worst=Math.max(worst,Math.abs(a.y-b.y)*4,Math.abs(a.lean-b.lean)*4);const sa=SK(a),sb=SK(b);for(const [x,y] of [[sa.na.h,sb.na.h],[sa.fa.h,sb.fa.h],[sa.nl.f,sb.nl.f],[sa.fl.f,sb.fl.f]])worst=Math.max(worst,Math.abs(x[0]-y[0])*2,Math.abs(x[1]-y[1])*2);}
  assert.ok(worst<4.5,'largest per-step joint change '+worst);
  const f={state:'crawl',char:'canary',face:1,grounded:true,vx:FT.CRAWL_SPEED,sf:0};
  const p0=A.celFor(f,{anim:{dist:10}}).pose,p1=A.celFor(f,{anim:{dist:10+A.CRAWL_LEN}}).pose;
  for(const k of ['nl','fl','na','fa'])for(let h=0;h<2;h++)assert.ok(Math.abs(p0[k][h]-p1[k][h])<1e-9,'one stride length later is the same pose');
});
test('crawl blends smoothly out of the rest pose as speed builds (no pop on start)',()=>{
  let last=null,worst=0;for(let v=0;v<=FT.CRAWL_SPEED;v+=.25){const p=A.celFor({state:'crawl',char:'canary',face:1,grounded:true,vx:v,sf:0},{anim:{dist:5}}).pose;if(last)worst=Math.max(worst,Math.abs(p.nl[0]-last.nl[0]),Math.abs(p.na[0]-last.na[0]));last=p;}
  assert.ok(worst<12,'largest blend step '+worst);
});
test('rig rule: a hand whose wrist reaches floor height lies flat (palm down), a raised hand and opted-out poses keep their normal art',()=>{
  const paint=p=>{const r=new R.Ras(R.W,R.H,2);R.paint(r,p,FT.CanaryArt.UNIFORMS[0],{});return Buffer.from(r.u.buffer).toString('base64');};
  const base=A.crawlPose(.1),raised={...base,reach:{na:[base.reach.na[0],9],fa:[base.reach.fa[0],9]}};
  assert.notEqual(paint(base),paint({...base,noHandPlant:true}),'planting changes the hand art on the floor');
  assert.equal(paint(raised),paint({...raised,noHandPlant:true}),'a raised hand is untouched by the planting rule');
  assert.ok(SK(base).na.h[1]<2.4||SK(base).fa.h[1]<2.4,'at least one hand is on the floor in the test pose');
});
