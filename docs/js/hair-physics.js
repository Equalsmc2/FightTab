/* Reusable cosmetic secondary-motion solver. Coordinates in art pixels, y down.
   Each lock is an anchored Verlet chain; the renderer supplies head sockets and rest shape.
   No gameplay state, hitboxes, random numbers or network traffic. */
(function(g){
  'use strict';
  const FT=g.FT;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const PROFILES={
    canary:{locks:[{id:'left',damping:.90,gravity:.10,shape:.018,bend:.018},{id:'right',damping:.91,gravity:.10,shape:.016,bend:.020}]}
  };
  function create(){return {locks:Object.create(null),time:null,acc:0};}
  function reset(state){state.locks=Object.create(null);state.time=null;state.acc=0;delete state.spatialHair;}
  function init(spec){
    const pts=spec.rest.map(p=>({x:p[0],y:p[1],ox:p[0],oy:p[1]}));
    return {pts,lengths:pts.slice(1).map((p,i)=>Math.hypot(p.x-pts[i].x,p.y-pts[i].y)),root:spec.rest[0].slice(),target:spec.rest[0].slice()};
  }
  // A frozen lock keeps its shape relative to the socket, even if the fighter is carried.
  function translate(lock,x,y){for(const p of lock.pts){p.x+=x;p.y+=y;p.ox+=x;p.oy+=y;}}
  function solve(lock, spec){
    const a=lock.pts,root=spec.rest[0],cfg=spec.config||{},damp=cfg.damping??.85,gravity=cfg.gravity??.16,shape=cfg.shape??.055,bend=cfg.bend??.1;
    a[0].x=a[0].ox=root[0];a[0].y=a[0].oy=root[1];
    for(let i=1;i<a.length;i++){
      const p=a[i],vx=clamp((p.x-p.ox)*damp,-5,5),vy=clamp((p.y-p.oy)*damp,-5,5);
      p.ox=p.x;p.oy=p.y;
      p.x+=vx+(spec.rest[i][0]-p.x)*shape;
      p.y+=vy+gravity+(spec.rest[i][1]-p.y)*shape;
    }
    for(let k=0;k<6;k++){
      for(let i=1;i<a.length;i++){
        const p=a[i],q=a[i-1];
        const rx=spec.rest[i][0]-spec.rest[i-1][0],ry=spec.rest[i][1]-spec.rest[i-1][1];
        p.x+=(q.x+rx-p.x)*bend;p.y+=(q.y+ry-p.y)*bend;
        let dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);
        if(d<1e-6){dx=rx;dy=ry;d=Math.hypot(dx,dy)||1;}
        const e=(d-lock.lengths[i-1])/d,w=i===1?1:.5;
        p.x-=dx*e*w;p.y-=dy*e*w;
        if(i>1){q.x+=dx*e*.5;q.y+=dy*e*.5;}
      }
    }
    // Final root-to-tip projection gives exact, never-stretching segment lengths.
    for(let i=1;i<a.length;i++){
      const p=a[i],q=a[i-1];let dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);
      if(d<1e-6){dx=spec.rest[i][0]-spec.rest[i-1][0];dy=spec.rest[i][1]-spec.rest[i-1][1];d=Math.hypot(dx,dy)||1;}
      p.x=q.x+dx/d*lock.lengths[i-1];p.y=q.y+dy/d*lock.lengths[i-1];
    }
  }
  // Called once per presentation frame, with a shared timestamp for layered draws.
  // Substeps are 60Hz. Long visibility gaps and teleports reinitialize, not whip.
  function update(state,specs,time,dt,frozen=false,context=''){
    if(!Number.isFinite(time))return;
    const gap=state.time===null?0:time-state.time;
    if(state.time===time&&state.context===context)return;
    if(state.context!==context||gap<0||gap>.15){reset(state);}
    state.context=context;state.time=time;
    const active=new Set(specs.map(s=>s.id));
    for(const id of Object.keys(state.locks))if(!active.has(id))delete state.locks[id];
    for(const spec of specs){
      let lock=state.locks[spec.id],root=spec.rest[0];
      if(!lock||lock.pts.length!==spec.rest.length||Math.hypot(root[0]-lock.target[0],root[1]-lock.target[1])>45){state.locks[spec.id]=init(spec);continue;}
      if(frozen){translate(lock,root[0]-lock.root[0],root[1]-lock.root[1]);lock.root=root.slice();lock.target=root.slice();}
    }
    if(frozen){state.acc=0;return;}
    state.acc+=clamp(Number.isFinite(dt)?dt:gap,0,.1)*60;
    const steps=Math.min(6,Math.floor(state.acc+1e-7));state.acc-=steps;
    for(const spec of specs){
      const lock=state.locks[spec.id],target=spec.rest[0],start=lock.root.slice();
      if(steps) for(let k=1;k<=steps;k++){
        const u=k/steps,dx=(start[0]-target[0])*(1-u),dy=(start[1]-target[1])*(1-u);
        solve(lock,{...spec,rest:spec.rest.map(p=>[p[0]+dx,p[1]+dy])});
      }
      if(steps)lock.root=target.slice();
      lock.target=target.slice();
    }
  }
  function points(state,id){const l=state.locks[id];return l?l.pts.map(p=>[p.x+l.target[0]-l.root[0],p.y+l.target[1]-l.root[1]]):null;}
  function register(character,profile){PROFILES[character]=profile;}
  FT.HairPhysics={PROFILES,register,create,reset,update,points};
})(globalThis);
/* Uniform cloth: bounded 3D spring deformation of the pleated hem and sailor
   flap. Fixed-step, presentation only. Waist/neck sockets never move. The
   authored garment is the coverage/collision envelope; physics adds fabric
   motion outside it, not a free cloth that can invert through the body. */
(function(g){
  'use strict';
  const FT=g.FT, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), Q=x=>Math.round(x*2)/2;
  const modes=['sway','drop','spread','fold','flap','flapDown'];
  function create(){return {time:null,acc:0,root:null,velocity:[0,0],face:1,anchor:null,values:modes.map(()=>0),speeds:modes.map(()=>0)};}
  function reset(s){Object.assign(s,create());delete s.spatialSpin;delete s.spatialContact;}
  // World velocities are art pixels per simulation tick. A moving root and
  // changing torso yaw produce inertia; air drag biases the garment behind.
  function update(s,o){
    const {time,x,y}=o;if(![time,x,y].every(Number.isFinite))return;
    if(s.time===time)return; // same fighter drawn in multiple layers
    let gap=s.time===null?0:time-s.time;
    if(!s.root||gap<0||gap>.25||Math.hypot(x-s.root[0],y-s.root[1])>48){reset(s);gap=0;}
    const dt=clamp(Number.isFinite(o.dt)?o.dt:gap,0,.10),face=o.face===-1?-1:1;
    const anchor=Array.isArray(o.anchor)&&o.anchor.every(Number.isFinite)?o.anchor:null;
    const socketV=anchor&&s.anchor&&dt>0?anchor.map((v,i)=>clamp((v-s.anchor[i])/(dt*60),-2,2)): [0,0,0,0];
    s.anchor=anchor;
    const vx=clamp((Number.isFinite(o.vx)?o.vx:0)+socketV[0]*.45,-14,14),vy=clamp((Number.isFinite(o.vy)?o.vy:0)+socketV[1]*.45,-14,14);
    s.time=time;s.root=[x,y];
    if(o.frozen){s.acc=0;s.velocity=[vx,vy];s.face=face;return;}
    // Preserve world-space sway across a facing change; no flipping a moving hem.
    const ax=clamp(vx-s.velocity[0],-6,6),ay=clamp(vy-s.velocity[1],-6,6);
    const turn=face!==s.face?1:0;
    const speed=Math.abs(vx), outdoor=o.outdoor?1:0;
    const breeze=outdoor*.18*Math.sin(time*2.3+x*.021);
    const target=[clamp(-vx*.24-ax*.55+breeze,-2.8,2.8),clamp(.35-vy*.12-ay*.23,0,1.4),clamp(speed*.14+Math.abs(vy)*.07+turn*.45,0,1.5),clamp(ax*.30+turn*face*.7,-1.3,1.3),clamp(speed*.25+Math.abs(ax)*.22+Math.abs(vy)*.06+Math.abs(socketV[2])*.45+outdoor*.2,0,3),clamp( .2-vy*.14-ay*.16-socketV[3]*.2,-1.3,1.2)];
    s.acc+=dt*60;const steps=Math.min(6,Math.floor(s.acc+1e-8));s.acc-=steps;
    for(let k=0;k<steps;k++)for(let i=0;i<modes.length;i++){
      const stiff=i>=4?.18:.21,damp=i>=4?.72:.76;
      const v=clamp((s.speeds[i]+(target[i]-s.values[i])*stiff)*damp,-1.4,1.4);
      const lo=[-2.8,0,0,-1.3,0,-1.3][i],hi=[2.8,1.4,1.5,1.3,3,1.2][i];
      const next=s.values[i]+v;s.values[i]=clamp(next,lo,hi);s.speeds[i]=next===s.values[i]?v:0;
    }
    if(steps){s.velocity=[vx,vy];s.face=face;}
  }
  function sample(s,face=1){return {sway:Q(s.values[0]*face),drop:Q(s.values[1]),spread:Q(s.values[2]),fold:Q(s.values[3]*face),flap:Q(s.values[4]),flapDown:Q(s.values[5])};}
  // A cylindrical skirt is pinned at the waistband. Each hem vertex moves
  // along the bounded local deformation field, with a small depth fold.
  // The original hem remains the minimum coverage hull in the rasterizer.
  function hem(verts,s,p,c){return verts.map((v,i)=>{
    const theta=i/verts.length*Math.PI*2,rx=Math.cos(theta),rz=Math.sin(theta);
    // Inverse project the screen-space sway into the yawed body axes.
    const fold=c.fold*Math.sin(theta*3)*.35;
    const dx=c.sway*s.cy+rx*c.spread*.55+rx*fold;
    const dz=-c.sway*s.sy+rz*c.spread*.55+rz*fold;
    const down=Math.max(0,c.drop+Math.abs(c.sway)*.12*(1-rx));
    const floor=p.ground!==false?Math.min(v[1],2):v[1]-1.5;
    return [v[0]+dx,Math.max(floor,v[1]-down),v[2]+dz];
  });}
  FT.UniformCloth={create,reset,update,sample,hem};
})(globalThis);

/* Spatial secondary motion. All coordinates are art pixels in presentation
   world space (X right, Y up, Z toward viewer). This is not simulation state. */
(function(g){
  'use strict';
  const F=g.FT,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
  const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),len=a=>Math.hypot(...a);
  const near=(p,a,b)=>{const d=sub(b,a),u=clamp(dot(sub(p,a),d)/(dot(d,d)||1),0,1);return a.map((v,i)=>v+d[i]*u);};
  // World-space inertia survives yaw wrapping and screen-facing reversals.
  function spin(state,yaw,time,dt,frozen,face=1){
    let q=state.spatialSpin;
    if(!q||time<q.time||time-q.time>.25){q=state.spatialSpin={yaw,time,face,lag:0,speed:0,acc:0};return 0;}
    if(q.time===time)return q.lag*face;
    const gap=time-q.time,turn=Math.atan2(Math.sin(yaw-q.yaw),Math.cos(yaw-q.yaw))*face;
    q.yaw=yaw;q.time=time;q.face=face;
    if(frozen){q.acc=0;return q.lag*face;}
    const d=clamp(Number.isFinite(dt)?dt:gap,0,.1),target=clamp(-turn/Math.max(1,d*60)*2.7,-.8,.8);
    q.acc+=d*60;const steps=Math.min(6,Math.floor(q.acc+1e-8));q.acc-=steps;
    for(let i=0;i<steps;i++){q.speed=clamp((q.speed+(target-q.lag)*.24)*.70,-.28,.28);q.lag=clamp(q.lag+q.speed,-.8,.8);}
    return q.lag*face;
  }
  // Waist + three free rings. Contact is solved in body-local 3D, not by
  // the old projected thigh angle. Keep a continuous closed upper garment.
  // Exact geometry memoization: no pose quantization, skipped collision ticks,
  // or shared per-fighter inertia. Only identical solver inputs share results.
  const skirtCache=new Map(),cacheLimit=512,cacheStats={hits:0,misses:0};
  function skirtKey(s,p,c){return JSON.stringify([s.hip,s.up,s.fwd,s.cy,s.sy,
    [s.nl,s.fl].map(l=>[l.r,l.k,l.f,l.deform?.width1??1,l.deform?.width2??1]),
    p.flare||0,c.spin||0,c.spread||0,c.sway||0,c.drop||0,c.contact||null,c.sweep||null]);}
  function copyGeometry(v){return {...v,rings:v.rings.map(r=>r.map(q=>q.slice())),contacts:v.contacts.map(q=>({...q})),collision:{...v.collision}};}
  function skirt(s,p,c={},solve=true){
    if(!solve)return buildSkirt(s,p,c,false);
    const key=skirtKey(s,p,c),hit=skirtCache.get(key);
    if(hit){cacheStats.hits++;skirtCache.delete(key);skirtCache.set(key,hit);return copyGeometry(hit);}
    cacheStats.misses++;const result=buildSkirt(s,p,c,true);
    if(skirtCache.size>=cacheLimit)skirtCache.delete(skirtCache.keys().next().value);
    skirtCache.set(key,copyGeometry(result));return result;
  }
  function buildSkirt(s,p,c={},solve=true){
    const N=24,lag=clamp(c.spin||0,-.8,.8),flare=clamp(p.flare||0,0,5),rings=[],contacts=[];
    const legs=[s.nl,s.fl];
    // Hip-relative quantities are constant across the 96 vertices.
    const samples=legs.map(l=>{
      const swing=clamp((Math.hypot(l.k[0]-l.r[0],l.k[2]-l.r[2])/9.5-.35)/.60,0,1);
      const thigh=[.15,.30,.46,.63].map(u=>{const v=l.r.map((v,k)=>mix(v,l.k[k],u));return {x:(v[0]-s.hip[0])*s.fwd[0]+(v[1]-s.hip[1])*s.fwd[1],z:v[2],raised:clamp((v[1]-s.hip[1]+4.8)/6,0,1)*swing};});
      const q=l.r.map((v,k)=>mix(v,l.k[k],.54)),ox=q[0]-s.hip[0],oy=q[1]-s.hip[1],x=ox*s.fwd[0]+oy*s.fwd[1],z=q[2],axial=ox*s.up[0]+oy*s.up[1];
      const vx=(l.k[0]-l.r[0])*s.fwd[0]+(l.k[1]-l.r[1])*s.fwd[1],vz=l.k[2]-l.r[2];
      return {thigh,x,z,axial,radial:Math.hypot(x,z),swing:clamp((Math.hypot(vx,vz)/9.5-.55)/.35,0,1),raised:clamp((axial+4.2)/4.5,0,1)};
    });
    for(let j=0;j<4;j++){
      const t=j/3,ring=[];
      for(let i=0;i<N;i++){
        const a=i/N*Math.PI*2,phi=a+lag*t*t,dx=Math.cos(phi),dz=Math.sin(phi),fold=.20*Math.cos(a*12)*t;
        let radius=mix(4.5,6.2+flare*.32,t)+fold+(c.spread||0)*t*.65+Math.abs(lag)*t*1.2;
        let lift=0,push=0;
        for(const l of samples)for(const {x,z,raised} of l.thigh){
          const along=x*dx+z*dz,side=Math.abs(x*dz-z*dx),influence=clamp(1-side/3.8,0,1)*clamp((along+1)/3,0,1);
          if(influence>0){lift=Math.max(lift,raised*influence*3.9);push=Math.max(push,(along+2.7-radius)*influence);}
        }
        for(const {x,z,axial,radial,swing,raised} of samples){
          const align=clamp((x*dx+z*dz)/(radial||1),0,1),weight=swing*raised*Math.pow(align,3);
          lift=Math.max(lift,clamp(axial+1.1+6.8,0,9.3)*weight);
          push=Math.max(push,Math.max(0,radial+2.5-radius)*weight);
        }
        // Neighbouring panels have a continuous cosine influence. The upper
        // band cannot lift off the hip; a high leg raises only free fabric.
        const stored=c.contact?.[i];
        if(stored){lift=Math.max(lift,stored[0]);push=Math.max(push,stored[1]);}
        radius+=clamp(push,0,3.8)*t;const rise=Math.min(9.3,lift)*t;
        const shift=(c.sway||0)*t*.70,drop=(c.drop||0)*t*.65;
        const axial=1-t*7.8+rise-drop,tilt=dx*radius*(.84+.16*t);
        const center=[s.hip[0]+s.up[0]*axial,s.hip[1]+s.up[1]*axial,0];
        ring.push([center[0]+s.fwd[0]*tilt+shift*s.cy,center[1]+s.fwd[1]*tilt*.8,dz*radius-shift*s.sy]);
        if(j===3)contacts.push({sector:i,lift:rise,push:Math.max(0,Math.min(push,3.8)),angle:phi});
      }rings.push(ring);
    }
    const geometry={rings,contacts,spin:lag,maxLift:Math.max(...contacts.map(q=>q.lift)),maxPush:Math.max(...contacts.map(q=>q.push))};
    if(solve)geometry.collision=solveCloth(geometry,s,c.sweep);
    return geometry;
  }
  // Position-based panel constraints. The hem is open, waist fixed; free
  // fabric can bend, bunch or slide along the entire thigh/shin capsule.
  // Sample triangle interiors as well as nodes, so an edge cannot simply
  // bridge across a limb unnoticed. The swept midpoint is an additional
  // conservative constraint, not a claim of exact continuous collision.
  const topologyCache=new Map();
  function clothTopology(N){let v=topologyCache.get(N);if(v)return v;
    const tris=[],edges=[],weights=[[1,0,0],[0,1,0],[0,0,1],[.5,.5,0],[.5,0,.5],[0,.5,.5],[1/3,1/3,1/3]];
    for(let j=0;j<4;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;edges.push([a,b]);if(j<3){const c=a+N,d=b+N;tris.push([a,b,d],[a,d,c]);edges.push([a,c],[a,d]);}}
    v={edges,samples:tris.map(ids=>({ids,weights:weights.map(w=>({w,den:w.reduce((d,v,j)=>d+(ids[j]>=N?v*v:0),0)}))}))};topologyCache.set(N,v);return v;
  }
  function solveCloth(g,s,previous){
    const rings=g.rings,N=rings[0].length,points=rings.flat(),rest=points.map(v=>v.slice()),legs=[s.nl,s.fl],obs=[];
    function add(a,b,r0,r1,swept=false){obs.push({a,b,r0,r1,swept,dx:b[0]-a[0],dy:b[1]-a[1],dz:b[2]-a[2],L:Math.max(1e-6,(b[0]-a[0])**2+(b[1]-a[1])**2+(b[2]-a[2])**2)});}
    for(let i=0;i<2;i++){
      const l=legs[i],r=2.85*Math.max(1,l.deform?.width1??1),k=2.22*Math.max(1,l.deform?.width2??1);
      add(l.r,l.k,1.65,r);add(l.k,l.f,k,1.85);
      if(previous){const now=[l.r,l.k,l.f],mid=now.map((v,j)=>v.map((x,d)=>(x+previous[i][j][d]+s.hip[d])*.5));if(now.some((v,j)=>len(sub(v,mid[j]))>.25)){add(mid[0],mid[1],1.65,r,true);add(mid[1],mid[2],k,1.85,true);}}
    }
    const {edges,samples}=clothTopology(N);
    const lengths=edges.map(([a,b])=>Math.max(1.4,len(sub(rest[a],rest[b]))));
    // Conservative broad phase: a capsule is entirely inside its endpoint
    // AABB expanded by its maximum radius. Rejection cannot change contacts.
    for(const o of obs){const r=Math.max(o.r0,o.r1)+.18+1e-7;
      o.minX=Math.min(o.a[0],o.b[0])-r;o.maxX=Math.max(o.a[0],o.b[0])+r;
      o.minY=Math.min(o.a[1],o.b[1])-r;o.maxY=Math.max(o.a[1],o.b[1])+r;
      o.minZ=Math.min(o.a[2],o.b[2])-r;o.maxZ=Math.max(o.a[2],o.b[2])+r;
    }
    const liveObs=obs.filter(o=>!o.swept);let relaxD=[];
    let corrections=0;
    function evaluate(move,includeSweep,outward=false,sweptOnly=false){let hits=0,maxPen=0,pinned=0,swept=0;
      const active=sweptOnly?obs.filter(o=>o.swept):includeSweep?obs:liveObs;
      const nA=active.length;
      for(let si=0;si<samples.length;si++){const {ids,weights:ws}=samples[si],a=points[ids[0]],b=points[ids[1]],c=points[ids[2]];
        // Every barycentric sample lies in the triangle AABB. If none of
        // the capsules overlap it, none of this triangle's vertices can be
        // moved by this evaluation. Recompute bounds on each visit because
        // previous triangles can move shared vertices. The numerical margin
        // also covers rounding at triangle/capsule boundaries.
        const minX=Math.min(a[0],b[0],c[0])-1e-7,maxX=Math.max(a[0],b[0],c[0])+1e-7,
          minY=Math.min(a[1],b[1],c[1])-1e-7,maxY=Math.max(a[1],b[1],c[1])+1e-7,
          minZ=Math.min(a[2],b[2],c[2])-1e-7,maxZ=Math.max(a[2],b[2],c[2])+1e-7;
        // Retain the triangle's exact conservative candidate mask until a correction
        // moves a vertex. After that all capsules are eligible, as in the old solver.
        let mask=0;const all=(1<<nA)-1;for(let oi=0;oi<nA;oi++){const o=active[oi];if(maxX>=o.minX&&minX<=o.maxX&&maxY>=o.minY&&minY<=o.maxY&&maxZ>=o.minZ&&minZ<=o.maxZ)mask|=1<<oi;}
        if(!mask)continue;
        for(let wi=0;wi<ws.length;wi++){const {w,den}=ws[wi],x=a[0]*w[0]+b[0]*w[1]+c[0]*w[2],y=a[1]*w[0]+b[1]*w[1]+c[1]*w[2],z=a[2]*w[0]+b[2]*w[1]+c[2]*w[2];
        for(let pending=mask;pending;pending&=pending-1){const oi=31-Math.clz32(pending&-pending),o=active[oi];if(x<o.minX||x>o.maxX||y<o.minY||y>o.maxY||z<o.minZ||z>o.maxZ)continue;const ax=x-o.a[0],ay=y-o.a[1],az=z-o.a[2],t=clamp((ax*o.dx+ay*o.dy+az*o.dz)/o.L,0,1),dx=ax-t*o.dx,dy=ay-t*o.dy,dz=az-t*o.dz,r=mix(o.r0,o.r1,clamp(t*3,0,1))+.18;if(dx*dx+dy*dy+dz*dz>(r+1e-7)**2)continue;const dist=Math.hypot(dx,dy,dz),pen=r-dist;if(pen<=.015)continue;
          if(den<.001){pinned++;continue;}
          if(o.swept)swept++;else{hits++;maxPen=Math.max(maxPen,pen);}
          if(move){ // Prefer nearest capsule surface, but keep an outward radial component to prevent inversion.
            const rx=x-s.hip[0],ry=y-s.hip[1],radial=rx*s.fwd[0]+ry*s.fwd[1],radlen=Math.hypot(radial,z)||1;
            const out=[radial*s.fwd[0]/radlen,radial*s.fwd[1]/radlen,z/radlen],up=[s.up[0],s.up[1],0];
            const normal=dist>.001?[dx/dist,dy/dist,dz/dist]:out;
            let best=normal,bestCost=pen;
            if(outward){
              // Prefer a coherent radial lift over a pointy sideways fold.
              const dirs=[out,up,out.map((v,i)=>(v+up[i])*.7071)];bestCost=Infinity;
              for(const dir of dirs){let step=0;for(;step<12;step+=.5){const a=ax+dir[0]*step,b=ay+dir[1]*step,c=az+dir[2]*step,t2=clamp((a*o.dx+b*o.dy+c*o.dz)/o.L,0,1);const xx=a-t2*o.dx,yy=b-t2*o.dy,zz=c-t2*o.dz,rr=mix(o.r0,o.r1,clamp(t2*3,0,1))+.18,dd=xx*xx+yy*yy+zz*zz,rr2=rr*rr;
                // Retain the original hypot comparison at the rounding boundary.
                if(dd>rr2+1e-9||(Math.abs(dd-rr2)<=1e-9&&Math.hypot(xx,yy,zz)>=rr))break;}if(step<bestCost){bestCost=step;best=dir;}}
            }
            const [nx,ny,nz]=best;
            for(let j=0;j<3;j++)if(ids[j]>=N){const q=points[ids[j]],d=Math.min(1.35,Math.max(pen,bestCost*.6)*w[j]/den*.85);q[0]+=nx*d;q[1]+=ny*d;q[2]+=nz*d;}corrections++;mask=all;
          }
        }
      }}return {hits,maxPen,pinned,swept};}
    const before=evaluate(false,false);
    function relax(){
      // Smooth corrections across adjacent pleats rather than letting a
      // single triangle stretch into a spike. Preserve authored folds.
      const d=relaxD.length===points.length*3?relaxD:(relaxD=new Float64Array(points.length*3));
      for(let i=0;i<points.length;i++){const v=points[i],r=rest[i];d[i*3]=v[0]-r[0];d[i*3+1]=v[1]-r[1];d[i*3+2]=v[2]-r[2];}
      for(let j=1;j<4;j++)for(let i=0;i<N;i++){const k=j*N+i,n0=j*N+(i+N-1)%N,n1=j*N+(i+1)%N,n2=k-N,n3=k+N,m=j<3?4:3;
        // Former ns.reduce((t,x)=>t+d[x][n],0)/ns.length, same summation order.
        const a0=d[k*3]*.73+.27*(j<3?0+d[n0*3]+d[n1*3]+d[n2*3]+d[n3*3]:0+d[n0*3]+d[n1*3]+d[n2*3])/m,
          a1=d[k*3+1]*.73+.27*(j<3?0+d[n0*3+1]+d[n1*3+1]+d[n2*3+1]+d[n3*3+1]:0+d[n0*3+1]+d[n1*3+1]+d[n2*3+1])/m,
          a2=d[k*3+2]*.73+.27*(j<3?0+d[n0*3+2]+d[n1*3+2]+d[n2*3+2]+d[n3*3+2]:0+d[n0*3+2]+d[n1*3+2]+d[n2*3+2])/m,
          L=Math.hypot(a0,a1,a2),scale=Math.min(1,3.8/(L||1));
        points[k][0]=rest[k][0]+a0*scale;points[k][1]=rest[k][1]+a1*scale;points[k][2]=rest[k][2]+a2*scale;}
    }
    function softSolve(outward){for(let it=0;it<7;it++){
      // Soft stretch limits; compression is allowed so pleats can bunch.
      for(let i=0;i<edges.length;i++){const [a,b]=edges[i],A=points[a],B=points[b],dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],limit=lengths[i]*1.28+.25;
        if(dx*dx+dy*dy+dz*dz<(limit-1e-7)**2)continue;const d=Math.hypot(dx,dy,dz);if(d<=limit)continue;const k=(d-limit)/d*.45;for(let j=0;j<3;j++){const v=[dx,dy,dz][j]*k;if(a>=N)A[j]+=v*.5;if(b>=N)B[j]-=v*(a>=N?.5:1);}}
      evaluate(true,true,outward);relax();
    }}
    const stretch=()=>{let m=1;for(let i=0;i<edges.length;i++){const A=points[edges[i][0]],B=points[edges[i][1]];m=Math.max(m,Math.hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2])/lengths[i]);}return m;};
    const copy=()=>points.map(v=>v.slice());
    const restore=src=>points.forEach((v,i)=>{for(let j=0;j<3;j++)v[j]=src[i][j];});
    // Start from the approved collision-first solution. Only try a different
    // fold when the actual mesh has a stretched edge, and never accept a new
    // solution with substantial extra penetration. This preserves difficult
    // tucked poses rather than forcing cloth through the legs to obey a cap.
    softSolve(false);for(let it=0;it<5;it++){const n=corrections;evaluate(true,false);if(n===corrections)break;}
    const base=copy(),baseContact=evaluate(false,false),baseStretch=stretch();
    function limitEdges(){
      for(let i=0;i<edges.length;i++){
        const [a,b]=edges[i],A=points[a],B=points[b],dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],limit=lengths[i]*4.2+.25;
        if(dx*dx+dy*dy+dz*dz<(limit-1e-7)**2)continue;const d=Math.hypot(dx,dy,dz);if(d<=limit)continue;const v=[dx,dy,dz];
        const k=(d-limit)/d,wa=a>=N?1:0,wb=b>=N?1:0,total=wa+wb;
        if(!total)continue;
        for(let j=0;j<3;j++){A[j]+=v[j]*k*wa/total;B[j]-=v[j]*k*wb/total;}
      }
    }
    if(baseStretch>4.0){
      restore(rest);softSolve(true);
      for(let it=0;it<8;it++){evaluate(true,false,true);for(let k=0;k<3;k++)limitEdges();}
      for(let k=0;k<5;k++)limitEdges();
      const outwardCandidate=copy();let best=base,bestStretch=baseStretch;
      // Try the complete lift and progressively smaller corrections. Reject
      // improvements that only appear better because they clip into a limb.
      function consider(candidate){for(const weight of [1,.75,.5,.25,.125]){
        restore(base.map((v,i)=>v.map((x,j)=>mix(x,candidate[i][j],weight))));
        const c=evaluate(false,false),str=stretch();
        if(str<bestStretch && c.maxPen<=Math.max(.08,baseContact.maxPen+.015) && c.hits<=baseContact.hits+3){best=copy();bestStretch=str;}
      }}
      consider(outwardCandidate);
      if(bestStretch>4.4){
        // A tucked pose may already be draped correctly. Try relaxing only
        // its existing long edges without forcing a new radial solution.
        restore(base);for(let k=0;k<8;k++)limitEdges();consider(copy());
      }
      restore(best);
    }
    // The common, non-repaired solution is still exactly the base geometry.
    // Reuse its already-computed contacts/stretch; only swept contacts are consumed.
    const after=baseStretch>4.0?evaluate(false,false):baseContact,
      sweep=obs.length>liveObs.length?evaluate(false,true,false,true):{swept:0},
      maxStretch=baseStretch>4.0?stretch():baseStretch;
    return {beforeHits:before.hits,afterHits:after.hits,maxPenetration:after.maxPen,pinnedHits:after.pinned,sweptHits:sweep.swept,corrections,maxStretch,baseStretch,basePenetration:baseContact.maxPen,baseHits:baseContact.hits};
  }
  // Local contact releases with a short fabric follow-through, while a
  // newly intersecting leg pushes immediately. Clock deduplication prevents
  // layered/split-screen draws from advancing the cloth twice.
  function contact(state,s,p,c,time,dt,frozen){
    let q=state.spatialContact;
    if(!q||time<q.time||time-q.time>.25)q=state.spatialContact={time:null,values:null};
    if(q.time===time&&q.values)return q.values.map(v=>v.map(x=>Math.round(x*16)/16));
    const desired=skirt(s,p,c,false).contacts.map(v=>[v.lift,v.push]);
    const decay=Math.pow(.76,Math.max(0,Math.min(6,(Number.isFinite(dt)?dt:q.time===null?0:time-q.time)*60)));
    if(!q.values)q.values=desired;
    else if(!frozen)q.values=desired.map((v,i)=>v.map((x,j)=>Math.max(x,q.values[i][j]*decay)));
    // Store previous leg positions in pelvis-relative coordinates so character
    // translation never creates a spurious swept obstacle.
    const local=[s.nl,s.fl].map(l=>[l.r,l.k,l.f].map(v=>sub(v,s.hip)));
    q.sweep=!frozen&&q.lastLegs&&q.time!==null&&time-q.time<=.05?q.lastLegs:null;
    q.lastLegs=local;
    q.time=time;
    return q.values.map(v=>v.map(x=>Math.round(x*16)/16));
  }
  // Verlet chains with fixed 3D lengths, moving sockets, bounded collision
  // correction against head/torso/upper arms. Root stays exactly pinned.
  function hair(state,specs,time,dt,frozen){
    let q=state.spatialHair;
    if(!q||time<q.time||time-q.time>.15||specs.some(s=>q.locks[s.id]&&len(sub(s.rest[0],q.locks[s.id].root))>45))q=state.spatialHair={time:null,acc:0,locks:{}};
    if(q.time===time)return q.locks;
    const gap=q.time===null?0:time-q.time;q.time=time;
    q.acc+=frozen?0:clamp(Number.isFinite(dt)?dt:gap,0,.1)*60;const steps=Math.min(6,Math.floor(q.acc+1e-8));q.acc-=steps;if(frozen)q.acc=0;
    for(const sp of specs){
      const root=sp.rest[0];let l=q.locks[sp.id];
      if(!l){l=q.locks[sp.id]={pts:sp.rest.map(v=>v.slice()),prev:sp.rest.map(v=>v.slice()),root:root.slice(),lengths:sp.rest.slice(1).map((v,i)=>len(sub(v,sp.rest[i])))};}
      const shift=sub(root,l.root);
      if(frozen||!steps){l.pts=l.pts.map(p=>p.map((v,k)=>v+shift[k]));l.prev=l.prev.map(p=>p.map((v,k)=>v+shift[k]));l.root=root.slice();continue;}
      for(let st=0;st<steps;st++){
        const a=l.root.map((v,k)=>mix(v,root[k],(st+1)/steps));l.pts[0]=a.slice();l.prev[0]=a.slice();
        for(let i=1;i<l.pts.length;i++){const p=l.pts[i],old=l.prev[i],rs=sp.rest[i];l.prev[i]=p.slice();
          // Same expression as the former p.map(): v+clamp((v-old)*.86,-3,3)+(rest-v)*.045+(y?-.065:0).
          l.pts[i]=[p[0]+clamp((p[0]-old[0])*.86,-3,3)+(rs[0]-p[0])*.045+0,p[1]+clamp((p[1]-old[1])*.86,-3,3)+(rs[1]-p[1])*.045+(-.065),p[2]+clamp((p[2]-old[2])*.86,-3,3)+(rs[2]-p[2])*.045+0];}
        const obstacles=sp.obstacles||[];
        for(let it=0;it<7;it++)for(let i=1;i<l.pts.length;i++){
          let p=l.pts[i];const b=l.pts[i-1];
          // Only free nodes collide; the hair tie must remain at the scalp.
          // Allocation-free form of near()/sub()/len(); identical operation order (v1.15.4).
          if(i>=2)for(const ob of obstacles){const a=ob.a,e=ob.b,d0=e[0]-a[0],d1=e[1]-a[1],d2=e[2]-a[2],
              pd=0+(p[0]-a[0])*d0+(p[1]-a[1])*d1+(p[2]-a[2])*d2,dd=0+d0*d0+d1*d1+d2*d2,u=clamp(pd/(dd||1),0,1),
              v0=a[0]+d0*u,v1=a[1]+d1*u,v2=a[2]+d2*u,x0=p[0]-v0,x1=p[1]-v1,x2=p[2]-v2,n=Math.hypot(x0,x1,x2),r=ob.r+(i<5?1.2:.6);
            if(n<r&&n>.001)p=[v0+x0*r/n,v1+x1*r/n,v2+x2*r/n];}
          const d0=p[0]-b[0],d1=p[1]-b[1],d2=p[2]-b[2],n=Math.hypot(d0,d1,d2)||1,L=l.lengths[i-1];l.pts[i]=[b[0]+d0*L/n,b[1]+d1*L/n,b[2]+d2*L/n];
        }
      }l.root=root.slice();l.pts[0]=root.slice();l.prev[0]=root.slice();
    }return q.locks;
  }
  F.SpatialSecondary={spin,skirt,hair,contact,cacheStats:()=>({...cacheStats,size:skirtCache.size}),clearCache:()=>{skirtCache.clear();cacheStats.hits=cacheStats.misses=0;}};
})(globalThis);
