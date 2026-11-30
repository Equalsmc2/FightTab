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
  function reset(state){state.locks=Object.create(null);state.time=null;state.acc=0;}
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
