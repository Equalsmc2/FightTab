/* Non-Cannon's playground floor. Only the room host advances its combat World.
   The menu world keeps its own clock, fighter, props and room-local abilities. */
(function(g){
  "use strict";
  const FT=g.FT, B=FT.util.B, duration=18, game=()=>FT.Game;
  const slot=()=>game().net?.room.local??0;
  const actor=(r,id=slot())=>r.world.fighters.find(f=>f.seat===id);
  const unladen=f=>f&&!f.carry&&!f.heldBy&&!f.riding;
  // hs is the duration of the last stun, not a live countdown; stand() does not clear it.
  const idle=f=>unladen(f)&&f.grounded&&f.state==='stand'&&!f.frozen&&!f.hitstop&&!f.stickyHeld&&!f.woodGesture;
  // Borrow the layered-door shoulder turn for the two steps through depth.
  function walkingPose(f,w,d,target){
    if(!(d>0&&d<1))return f;
    const progress=target?d:1-d;
    const phase=Math.sin(progress*Math.PI);
    return {...f,vx:f.face*phase*2.5,bgTransit:{depth:true,tick:w.tick-(1-phase)*duration,duration}};
  }
  function init(s,menu){
    const w=new FT.World({seed:11,mode:'practice',noncannon:true,recess:true,noProps:true,friendlyFire:true});
    
    w.banners=[];w.props=menu.props;menu.props=[];for(const p of w.props)p.x=FT.NonCannon.toPlay(p.x);
    // Distinct IDs also keep the renderer's cloth and gait caches independent.
    w.nextId=Math.max(10000,...w.props.map(p=>p.id+1));
    s.recess={world:w,depth:0,target:0,key:false,history:[],serial:0,streams:new Map(),events:[],seen:0,incoming:[],steps:new Map(),displayTick:0};
  }
  function input(s,bits,f){
    const r=s.recess, pressed=!!(bits&B.pass),a=actor(r);
    if(pressed&&!r.key&&r.depth===r.target&&!s.connecting&&!s.pending&&
       !(bits&~(B.pass|FT.util.NO_AUTO))&&(r.target?unladen(a)&&!a.frozen:idle(f))&&
       !(r.target?r.world:game().world).roomLocked(0)){
      r.target=1-r.target;r.exitPending=!r.target&&!!a;r.exitTicks=0;r.history.length=0;
    }
    r.key=pressed;
    const active=r.target&&r.depth===1;
    const b=active?(bits&~B.pass):0;
    r.bits=b;r.history.push([++r.serial,b]);if(r.history.length>24)r.history.shift();
    return r.depth||r.target||r.exitPending?0:bits&~B.pass;
  }
  function clean(v){
    if(!v)return null;
    const history=Array.isArray(v.h)?v.h.slice(-24).filter(a=>Array.isArray(a)&&Number.isSafeInteger(a[0])&&a[0]>=0&&Number.isInteger(a[1])).map(a=>[a[0],a[1]&~B.pass]):[];
    return {d:Math.min(1,Math.max(0,Number(v.d)||0)),t:v.t===1?1:0,h:history};
  }
  const pose=r=>({d:r.depth,t:r.target,h:r.target&&game().net&&!game().net.host?r.history.slice():[]});
  function remove(w,f){
    FT.Fighter.dropCarry(w,f);
    if(f.heldBy){const owner=w.fighter(f.heldBy);if(owner)FT.Fighter.dropCarry(w,owner);}
    for(const stop of w.stops.slice())if(stop.owner===f.id)w.endStop(stop,'manual');
    w.fighters=w.fighters.filter(a=>a!==f);
    const copies=new Set(w.stickyPairs.filter(a=>a.owner===f.id).map(a=>a.b));
    w.stickyPairs=w.stickyPairs.filter(a=>a.owner!==f.id);
    for(const other of w.fighters){
      const held=other.carry?.type==='prop'&&w.prop(other.carry.id);
      if(held&&(copies.has(held.id)||held.kitOwner===f.id||held.instrumentOwner===f.id))FT.Fighter.dropCarry(w,other);
    }
    w.props=w.props.filter(p=>!copies.has(p.id)&&p.kitOwner!==f.id&&p.instrumentOwner!==f.id);
    for(const p of w.props)if(p.note?.owner===f.id)delete p.note;
    for(const fighter of w.fighters)if(copies.has(fighter.carry?.id))FT.Fighter.dropCarry(w,fighter);
    w.cushions=w.cushions.filter(c=>!copies.has(c.id));
    for(const c of w.cushions)if(c.note?.owner===f.id)delete c.note;
    w.nets=w.nets.filter(n=>n.owner!==f.id&&!copies.has(n.id));for(const n of w.nets)if(n.note?.owner===f.id)delete n.note;w.cushions=w.cushions.filter(n=>n.owner!==f.id);
  }
  function remoteBits(r,id,v){
    let stream=r.streams.get(id);if(!stream){stream={last:-1,q:[],held:0,age:0};r.streams.set(id,stream);}
    for(const [n,b] of v.h)if(n>stream.last){stream.q.push(b);stream.last=n;stream.age=0;}
    if(stream.q.length>24)stream.q.splice(0,stream.q.length-24);
    if(stream.q.length)stream.held=stream.q.shift();else if(++stream.age>18)stream.held=0;
    return stream.held;
  }
  function tick(s,f){
    const r=s.recess,w=r.world,G=game(),net=G.net, mine=slot(),host=!s.online||net.host||s.soloWaiting;
    const slots=s.online&&!s.soloWaiting?(net.mass?G.ncLobbySlots():net.room.slots):[mine],inputs={};
    for(const a of w.fighters.slice())if(!slots.includes(a.seat)){remove(w,a);r.streams.delete(a.seat);}
    for(const id of r.streams.keys())if(!slots.includes(id))r.streams.delete(id);
    for(const id of slots){
      const me=id===mine, snap=net?.ncPoses?.[id]?.pose;
      const v=me?{t:r.target,d:r.depth}:snap?.recess;
      let a=actor(r,id);
      if(!v){if(host&&!me&&a){remove(w,a);r.streams.delete(id);}continue;}
      const profile=me?f:G.ncProfile(id);
      if(host&&a&&profile&&a.char!==profile.char){remove(w,a);r.streams.delete(id);a=null;}
      if(host&&a&&!v.t&&idle(a)&&!w.roomLocked(0)){if(me){f.x=FT.NonCannon.toMenu(a.x);f.face=a.face;}remove(w,a);r.streams.delete(id);a=null;}
      // Local depth advances below. Spawn on the arriving tick so its first
      // playground frame already has the fighter, sound listener and native effects.
      const arrived=me?v.d+1/duration>=1-1e-9:v.d>=.95;
      if(host&&!a&&v.t&&arrived){
        if(!profile)continue;
        a=w.addFighter({seat:id,team:profile.team??profile.school,char:profile.char,name:profile.name,label:profile.name,human:true});
        Object.assign(a,{x:FT.NonCannon.toPlay(me?f.x:snap.x),y:0,room:0,face:me?f.face:snap.face});
      }
      if(host&&a)inputs[id]=!v.t?0:me?r.bits||0:remoteBits(r,id,v);
    }
    const a=actor(r);
    if(a){f.x=FT.NonCannon.toMenu(a.x);f.face=a.face;}
    if(r.exitPending&&a){
      f.face=a.face;
      // A late hit or pickup may win the race with a guest's departure request.
      // Wait through hit recovery, but cancel a departure if a late pickup/grab requires player input.
      if(++r.exitTicks>30&&(a.carry||a.heldBy||a.riding)){r.target=1;r.exitPending=false;}
    }else r.exitPending=false;
    if(!r.exitPending){
      const before=r.depth;
      const delta=r.target-r.depth;r.depth=Math.abs(delta)<=1/duration?r.target:r.depth+Math.sign(delta)/duration;
      if(before!==r.depth&&r.depth===r.target)FT.NonCannon.floorPulse(s,r.depth?FT.NonCannon.toPlay(f.x):f.x,r.depth,.32);
    }
    if(host){
      for(const p of w.fighters)p.hp=FT.fighters[p.char].hp;
      w.step(inputs);
      for(const p of w.fighters){
        FT.NonCannon.containFighter(w,p);
        p.hp=FT.fighters[p.char].hp;
      }
      FT.NonCannon.containProps(w,s);FT.NonCannon.stepPlaySlime(w,s,a);
      if(s.online)r.events.push(...w.events.map(e=>({...e,_eid:++r.seen})));
      while(r.events.length&&w.tick-r.events[0].tick>30)r.events.shift();
      if(r.events.length>40)r.events.splice(0,r.events.length-40);
    }else{
      for(const p of [...w.fighters,...w.props])if(Number.isFinite(p.tx)){
        p.x+=(p.tx-p.x)*.42;p.y+=(p.ty-p.y)*.42;
      }
    }
    if(a)f.x=FT.NonCannon.toMenu(a.x);
    if(w.fighters.length&&!r.fx&&G.cv?.getContext)r.fx=new FT.Renderer(G.cv,G.settings);
    if(!host){w.events=r.incoming.splice(0);r.displayTick=Math.min(w.tick+6,Math.max(w.tick,r.displayTick)+1);}else r.displayTick=w.tick;
    // Synchronize the actual active combat world, rather than the parked menu avatar.
    // Scope the listener for off-floor events without resetting continuous audio state.
    if(a)FT.Audio.sync?.(w,0,a,false);
    const listener=a?.x??FT.NonCannon.toPlay(f.x);
    const scoped=fn=>FT.Audio.withWorldListener?FT.Audio.withWorldListener(w,a||{x:listener,id:-1,char:''},fn):fn();
    scoped(()=>{
      if(r.fx){r.fx.syncMotion(w,a?.id,!host,a);r.fx.consume(w.events,w,a?.team??f.team);for(const id of r.fx.anims.keys())if(!w.fighter(id))r.fx.anims.delete(id);
        for(const p of w.fighters){const n=r.fx.anims.get(p.id)?.stepCount|0,old=r.steps.get(p.id);if(old!==undefined&&old!==n&&p.grounded)FT.NonCannon.floorPulse(s,p.x,1,.19);r.steps.set(p.id,n);}
        for(const id of r.steps.keys())if(!w.fighter(id))r.steps.delete(id);
      }
      FT.NonCannon.playEvents(s,w,w.events);
      if(FT.Audio.withRingSound){for(const e of w.events){if(e.t==='recessSlime')continue;const source=Number.isFinite(e.x)?e.x:w.fighter(e.id)?.x??listener;
        FT.Audio.withRingSound(source-listener,1-r.depth,()=>FT.Audio.consume?.([e],0,a?.team??f.team,w.events));}}
      else{const hear=()=>FT.Audio.consume?.(w.events,0,a?.team??f.team);if(FT.Audio.withRecessDepth)FT.Audio.withRecessDepth(1-r.depth,hear);else if(r.target&&a)hear();}
    });
    if(a){FT.Embodied?.events(w,a);FT.Mobile?.feedback(w.events);}
    for(const id of s.slimes.keys())if(!w.prop(id))s.slimes.delete(id);
    if(!host)w.events=[];
  }
  function snapshot(s){
    const r=s.recess;
    const balls=r.world.props.filter(p=>p.kind==='slime');
    const shapes=balls.map(p=>{
      const st=FT.NonCannon.slimeState(p);
      return {id:p.id,n:st.n,final:st.final,end:st.endTick,hit:st.hitTick,spin:st.spin,
        energy:st.energy,a0:st.a0,a:Array.from(st.a),b:Array.from(st.b)};
    });
    return {world:game().ncWorldSnapshot(r.world,r.events),shapes};
  }
  function receive(s,p){
    if(!p?.world||!s?.recess)return;
    const r=s.recess,w=r.world,packet=p.world;
    if(!Number.isSafeInteger(packet.k)||packet.k<=w.tick)return;
    game().ncApplyWorld(w,packet);r.displayTick=Math.max(w.tick,Math.min(r.displayTick,w.tick+6));
    w.fighters=w.fighters.filter(f=>f.room!==-99);
    const fresh=w.events.filter(e=>e._eid>r.seen);
    for(const e of fresh)r.seen=Math.max(r.seen,e._eid);
    r.incoming.push(...fresh);if(r.incoming.length>80)r.incoming.splice(0,r.incoming.length-80);w.events=[];
    for(const v of p.shapes||[]){
      const body=w.prop(v.id);if(body?.kind!=='slime'||v.a?.length!==5||v.b?.length!==5||![...v.a,...v.b,v.n,v.final,v.end,v.hit,v.spin,v.energy,v.a0].every(Number.isFinite))continue;
      const st=FT.NonCannon.slimeState(body);st.a.set(v.a);st.b.set(v.b);
      Object.assign(st,{n:v.n,final:v.final,endTick:v.end,hitTick:v.hit,spin:v.spin,energy:v.energy,a0:v.a0});
    }
  }
  FT.Recess={init,input,tick,clean,pose,snapshot,receive,actor,walkingPose};
})(globalThis);
