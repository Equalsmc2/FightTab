/* Fighter state machine, combat resolution and Canary's kit. */
(function (g) {
  "use strict";
  const FT = g.FT, U = FT.util, { clamp, sign, approach, B } = U;
  const C = FT.campus;
  const BUF = 8;
  const NAMES = U.BUTTONS;
  const HIT_STATES = new Set(["hit", "tumble"]);
  const prof = f => f.practiceProfile || FT.fighters[f.char];
  const autoRouteFor=(P,f,L)=>P.shoveRoute && f.grounded && L==="H" && f.chain[0]===P.shoveRoute[0]
    ? P.shoveRoute : P.autoRoutes?.[(!f.grounded?"j":"")+L];

  const has = (f, n) => f.buf[n] > 0;
  // direction held when a button was pressed (so buffered inputs keep their direction)
  const dirOf = (f, btn) => (btn && f.pdir && f.pdir[btn] !== undefined && f.buf[btn] > 0 ? f.pdir[btn] : f.held & 15);
  const use = (f, n) => { f.buf[n] = 0; };
  const held = (f, n) => (f.held & B[n]) !== 0;
  const horiz = f => (held(f, "right") ? 1 : 0) - (held(f, "left") ? 1 : 0);
  const vert = f => (held(f, "down") ? 1 : 0) - (held(f, "up") ? 1 : 0);
  const inHitstun = f => HIT_STATES.has(f.state) || f.state === "grabbed";
  const alive = f => f.state !== "ko" && f.state !== "dead";
  const height = f => (["slide","landroll"].includes(f.state) ? 26 : f.state === "down" ? 26 : f.state === "crawl" ? 44 : f.crouch ? prof(f).crouchH : f.h);

  const AWARE_MASK = B.jump | B.dash | B.guard | B.ability;
  function input(w, f, bits) {
    f.rawHeld=bits>>>0;
    const aw=f.awareness;
    if(aw){
      if(!alive(f)||f.room!==aw.room){f.awareness=null;}
      else if(w.roomResuming(f.room)){
        const edge=(bits&~aw.prev)&AWARE_MASK; aw.prev=bits;
        if(edge){aw.bits|=edge;aw.dir=bits&15;}
      }else{
        f.awareness=null;
        if(!f.frozen&&aw.bits){
          // Replay a single input edge on the first legal tick; direction is
          // captured with the response, and ordinary move legality still applies.
          bits=(bits|aw.bits);if(!(bits&15))bits|=aw.dir;
          f.held&=~aw.bits;
          if(aw.bits&B.ability)f.stickyInput=(f.stickyInput||0)&~B.ability;
        }
      }
    }
    if(prof(f).sticky&&!w.stickyReplica){
      const power=B.taunt|B.ability,queue=f.yoStickyQueue??=[];
      if(f.yoRate<1){const raw=bits&(power|15);if(raw!==f.yoStickyRaw){queue.push(raw);if(queue.length>8)queue.shift();f.yoStickyRaw=raw;}}
      if(f.frozen){queue.length=0;bits=FT.Janny.input(w,f,bits);}
      else if(f.yoDue===false)bits&=~(power|(f.stickyHeld>=FT.Janny.hold?15:0));
      else if(queue.length){const raw=queue.shift(),q=(bits&~(power|15))|raw;FT.Janny.input(w,f,q);bits=(bits&~power)&(f.stickyHeld>=FT.Janny.hold?~15:~0);}
      else{f.yoStickyRaw=bits&(power|15);bits=FT.Janny.input(w,f,bits);}
    }
    if(prof(f).momentum&&!w.stickyReplica)bits=woodInput(w,f,bits);
    if(FT.fighters[f.char]?.powers===false){f.stopCharge=0; f.stopReady=0; if(!FT.fighters[f.char].momentum){bits &= ~B.ability; if(f.state!=="netted")bits &= ~B.special; delete f.buf.special; delete f.buf.ability;}}
    f.prevHeld = f.held; f.held = bits >>> 0;
    const press = f.held & ~f.prevHeld;
    if (f.frozen) {
      f.buf = {};
      if (w.roomLocked(f.room)) return;
      // A frozen fighter can spend a fully banked watch on the input edge. An already
      // requested cast interrupted only by another stop is also a valid activation.
      if (prof(f).powers!==false && ((press & B.ability) || f.state === "stopcast") && alive(f) && f.stopCharge >= prof(f).stop.minCharge && !w.stops.some(t => t.owner === f.id)) {
        const frames=f.stopCharge; f.stopCharge=0; f.stopReady=0; if(f.state==="stopwind"||f.state==="stopcast")stand(f);
        w.beginStop(f,"full",frames,true); w.computeFrozen();
      }
      return;
    }
    if (f.hitstop <= 0 && f.yoDue!==false) for (const k in f.buf) if (f.buf[k] > 0) f.buf[k]--;
    for (let i = 0; i < NAMES.length; i++) if (press & B[NAMES[i]]) {
      const btn=NAMES[i], d=f.held&15;
      const base=btn === "jump" ? 6 : btn === "dash" ? 4 : BUF;
      const extra=prof(f).momentum&&f.woodChain&&["jump","dash","light","medium","heavy","grab","interact","down"].includes(btn)?Math.round(4+12*yoIntensity(yoSpeed(f))):0;
      f.buf[btn] = base+extra; f.pdir[btn]=d;
      // A legal manual branch pressed during startup survives until confirmation.
      // Do not buffer past the active window or create a cancel from a whiff.
      if (f.state === "attack" && !f.blocked && ["light","medium","heavy"].includes(btn)) {
        const P=prof(f),m=P.moves[f.move], level={light:1,medium:2,heavy:3}[btn];
        if(m && f.sf<m.s && (level>m.lvl || (level<m.lvl && !f.chainRB) || (level===1 && m.lvl===1 && d)))
          f.buf[btn]=Math.max(f.buf[btn],m.s-f.sf+3);
      }
      // A deliberate early repeat should survive the current attack's startup, not vanish
      // before its hit-confirm window opens. Never extend directional/manual inputs or a whiff.
      if(f.state==="attack" && !(bits&U.NO_AUTO) && !f.blocked){
        const P=prof(f), m=P.moves[f.move], L={light:"L",medium:"M",heavy:"H"}[btn];
        const routes=L?[autoRouteFor(P,f,L),...(L==="L"?[P.pursuitRoute]:[])]:[];
        for(const r of routes){const pos=r?.indexOf(f.move)??-1, pursuit=r===P.pursuitRoute;
          if(m && pos>=0 && pos+1<r.length && f.chain.length===pos+1 && f.chain.every((v,j)=>v===r[j]) && (pursuit?!(d&B.down):!d) && f.sf<m.s){
            f.buf[btn]=Math.max(f.buf[btn],m.s-f.sf+BUF);break;
          }
        }
      }
    }
    f.prefV = held(f, "up") ? -1 : held(f, "down") ? 1 : 0;
    if (inHitstun(f)) f.prefV = 0;
  }

  // YOmotion: one continuous travel scale for the attacking Harrison. All
  // authoritative input, attack and defensive clocks remain at 60 Hz.
  const yoEligible=f=>alive(f)&&!f.frozen&&!f.carry&&!f.heldBy&&f.banner<0&&!['door','climb','netted','grabbed','carried','hold','down','getup','ledge','mantle'].includes(f.state);
  const yoSpeed=f=>Math.hypot(f.vx||0,f.vy||0);
  function yoDistance(a,b,rate=1){
    const x=b.x-a.x,y=(b.y-height(b)*.5)-(a.y-height(a)*.5),vx=(b.vx||0)-(a.vx||0)*rate,vy=(b.vy||0)-(a.vy||0)*rate,d=vx*vx+vy*vy;
    // Forecast entry into an approximate normal-attack envelope (not a hit prediction).
    // Relative motion, swept ellipse; anticipate several ticks of rate easing.
    const horizon=32+34*yoIntensity(yoSpeed(a)),rx=84,ry=55;
    const X=x/rx,Y=y/ry,VX=vx/rx,VY=vy/ry,A=VX*VX+VY*VY,B=2*(X*VX+Y*VY),D=X*X+Y*Y-1;
    const disc=B*B-4*A*D,entry=D<=0?0:A>1e-8&&B<0&&disc>=0?(-B-Math.sqrt(disc))/(2*A):Infinity;
    const t=d?clamp(-(x*vx+y*vy)/d,0,horizon):0;
    return {now:Math.hypot(x,y),near:Math.hypot(x+vx*t,y+vy*t),entry,horizon,approaching:entry>=0&&entry<=horizon};
  }
  // A single expressed-velocity clutch. Accumulated momentum remains in vx/vy;
  // no global slowdown, additional movement multiplier or target attraction.
  const YO_POCKET=135, YO_EXIT=220;
  // High stored speed needs more runway and finer control, not a larger
  // expressed velocity. Keep the unregulated vector unchanged.
  function yoIntensity(speed){return clamp((speed-15)/41,0,1);}
  function yoCombatSpeed(speed){return 6-2.5*yoIntensity(speed);}
  function yoCutPlan(a,b){
    const speed=yoSpeed(a),k=yoIntensity(speed),rate=a.yoRate??1;
    const d=yoDistance(a,b,rate),closing=d.now>0?((a.vx||0)*rate-(b.vx||0))*(b.x-a.x)/d.now+((a.vy||0)*rate-(b.vy||0))*(b.y-a.y)/d.now:0;
    const duration=.32+.14*k;
    const segment=Math.min(Math.max(0,d.now-84),YO_POCKET-84);
    const rivalSpeed=d.now>0?((b.vx||0)*(b.x-a.x)+(b.vy||0)*(b.y-a.y))/d.now:0;
    const capClosing=yoCombatSpeed(speed)-rivalSpeed;
    const eta=d.entry+(closing>0&&capClosing>0?Math.max(0,segment/capClosing-segment/closing):0);
    // The cinematic is independent of the much earlier predictive clutch.
    // Wait until the real expressed trajectory is on course for contact.
    return {duration,entry:eta,distance:d.now,ready:rate<=.72&&closing>0&&d.now>145&&d.now<215+115*k&&eta>=duration*60*.72&&eta<=duration*60+16};
  }
  function yoIntent(w,a,b,inputs){
    const bits=inputs?.[a.seat]??a.rawHeld??0, delta=b.x-a.x;
    const aim=echoAim(a,bits), toward=aim&&aim[0]*delta>0;
    return !!(bits&(B.light|B.medium|B.heavy|B.special|B.grab))||!!a.blitzPrepare||a.state==='attack'||!!(toward&&(bits&B.taunt))||!!a.separationPending;
  }
  function yoTarget(a,b,d,p){
    if(p.leaving)return 1;
    const speed=Math.max(1,yoSpeed(a)), cap=Math.min(1,yoCombatSpeed(speed)/speed);
    // Even without an attack, reserve a short usable response window. A
    // pass remains continuous; no automatic stop or aim correction.
    if(!p.intent){const k=yoIntensity(speed), runway=110+speed*(8+8*k), t=clamp((d.now-84)/runway,0,1), passCap=Math.min(1,(14-4*k)/speed);return Math.min(.88,passCap+(1-passCap)*t*t*(3-2*t));}
    const x=b.x-a.x,y=b.y-a.y,dist=Math.max(1,Math.hypot(x,y)),nx=x/dist,ny=y/dist;
    const closing=(a.vx||0)*nx+(a.vy||0)*ny,retreat=(b.vx||0)*nx+(b.vy||0)*ny;
    if(d.now<=YO_POCKET)return cap;
    // Aim for a comfortable arrival, but never force a stationary or receding
    // fighter to creep towards the target. The near envelope is absolute.
    const k=yoIntensity(speed), remaining=Math.max(12,29+5*k-(p.age||0));
    const approachRate=closing>0?(Math.max(0,dist-84)/remaining+retreat)/closing:1;
    const nearBlend=clamp((d.now-YO_POCKET)/(80+180*k),0,1);
    const nearCeiling=cap+(1-cap)*nearBlend;
    return clamp(approachRate,cap,Math.min(.9,nearCeiling));
  }
  // Exact segment versus expanded solid bounds: one spatial query instead
  // of scanning every eight pixels through a long approach corridor.
  function yoPathClear(w,a,b){
    const x=a.x,y=a.y-height(a)*.5,dx=b.x-x,dy=b.y-height(b)*.5-y;
    if(w.opt.track)return true;
    const box=w.blockers(null,Math.min(x,x+dx)-1,Math.min(y,y+dy)-1,Math.max(x,x+dx)+1,Math.max(y,y+dy)+1,[]);
    for(const s of box){if(s.type==='prop')continue;let lo=0,hi=1;for(const [v,d,min,max] of [[x,dx,s.x0-1,s.x1+1],[y,dy,s.y0-1,s.y1+1]]){
      if(Math.abs(d)<1e-9){if(v<min||v>max){lo=1;hi=0;break;}}else{const u=(min-v)/d,t=(max-v)/d;lo=Math.max(lo,Math.min(u,t));hi=Math.min(hi,Math.max(u,t));}}
      if(lo<=hi)return false;}
    return true;
  }
  function yoSchedule(w,inputs){
    const pairs=w.yoPairs??=[],used=new Set();
    for(const f of w.fighters){f.yoDue=true;f.yoRate=1;f.yoMate=0;f.yoThreat=false;f.yoFraction=1;}
    const valid=(a,b)=>a&&b&&a.team!==b.team&&a.room===b.room&&yoEligible(a)&&yoEligible(b)&&!w.roomPaused(a.room)&&!w.roomLocked(a.room);
    const clear=(a,b)=>yoPathClear(w,a,b);
    for(let i=pairs.length-1;i>=0;i--){const p=pairs[i],a=w.fighter(p.a),b=w.fighter(p.b);
      if(!valid(a,b)||used.has(p.a)||used.has(p.b)){pairs.splice(i,1);continue;}
      const d=yoDistance(a,b),speed=yoSpeed(a),progress=Math.abs(d.now-(p.prevDist??d.now))>1;
      if(progress)p.lastProgress=w.tick;p.prevDist=d.now;
      const intent=yoIntent(w,a,b,inputs);
      if((p.lingerUntil||0)>=w.tick){p.intent=true;p.lastIntent=w.tick;}
      if(intent){if(!p.intent)p.intentSince=w.tick;p.intent=true;p.lastIntent=w.tick;}
      p.age=w.tick-(p.intentSince??p.started??w.tick);
      if(p.intent&&d.now<=YO_POCKET)p.pocket=true;
      const interrupted=inHitstun(a)||['parried','clash','gstun'].includes(a.state)||speed<=10.5||!clear(a,b);
      const stale=w.tick-(p.lastProgress??p.started??w.tick)>84;
      const escaped=d.now>YO_EXIT&&!d.approaching&&(p.lingerUntil||0)<w.tick;
      // Near reversals retain the clutch. Leaving is sticky until the easing
      // completes; a new encounter can then be selected normally.
      if(interrupted||stale||escaped||(!p.intent&&d.now>120&&!d.approaching&&(p.lingerUntil||0)<w.tick))p.leaving=true;
      if(p.intent&&p.pocket&&w.tick-(p.lastIntent??w.tick)>24&&(p.lingerUntil||0)<w.tick)p.leaving=true;
      // Allow a deliberate turn toward another clear target to hand off the
      // clutch immediately, preserving the current eased rate.
      if(p.leaving&&!interrupted&&!stale){let next=null,eta=Infinity;for(const c of w.fighters){if(c===b||used.has(c.id)||!valid(a,c)||pairs.some(q=>q!==p&&(q.a===c.id||q.b===c.id)))continue;const f=yoDistance(a,c);if(f.approaching&&f.entry<eta&&clear(a,c)){next=c;eta=f.entry;}}if(next){p.b=next.id;p.leaving=false;p.prevDist=yoDistance(a,next).now;p.lastProgress=w.tick;p.pocket=false;p.intent=yoIntent(w,a,next,inputs);p.lastIntent=p.intent?w.tick:-999;p.intentSince=w.tick;p.age=0;used.add(a.id);used.add(next.id);p.targetRate=yoTarget(a,next,yoDistance(a,next),p);p.rate=approach(p.rate,p.targetRate,.12);continue;}}
      if(p.leaving&&!interrupted&&!stale&&d.approaching&&intent){p.leaving=false;p.intent=true;p.lastIntent=w.tick;p.intentSince=w.tick;p.age=0;}
      const target=yoTarget(a,b,d,p);p.targetRate=target;
      p.rate=approach(p.rate,target,p.leaving?.065:target<p.rate?(d.now<=YO_POCKET+speed*2?.24:.16):.045);
      if(!p.leaving&&d.approaching&&d.entry<=2){const cap=yoCombatSpeed(speed)/Math.max(1,speed);p.rate=Math.min(p.rate,p.intent?cap:Math.max(cap,(14-4*yoIntensity(speed))/Math.max(1,speed)));}
      if(p.leaving&&p.rate>=1){if(stale||interrupted)a.yoRestUntil=w.tick+18;pairs.splice(i,1);continue;}
      used.add(a.id);used.add(b.id);
    }
    for(const a of w.fighters){if(a.char!=='dummy'||used.has(a.id)||!yoEligible(a)||inHitstun(a)||['parried','clash','gstun'].includes(a.state)||yoSpeed(a)<=11||(a.yoRestUntil||0)>w.tick)continue;
      let best=null,entry=Infinity,dist=Infinity;
      for(const b of w.fighters){if(used.has(b.id)||!valid(a,b))continue;const d=yoDistance(a,b);
        if(!d.approaching||d.entry>entry||d.entry===entry&&d.now>=dist||!clear(a,b))continue;
        best=b;entry=d.entry;dist=d.now;}
      if(best){const d=yoDistance(a,best),intent=yoIntent(w,a,best,inputs),p={a:a.id,b:best.id,rate:1,targetRate:1,peak:yoSpeed(a),started:w.tick,lastProgress:w.tick,prevDist:d.now,leaving:false,intent,lastIntent:intent?w.tick:-999,intentSince:intent?w.tick:undefined,pocket:intent&&d.now<=YO_POCKET};
        p.targetRate=yoTarget(a,best,d,p);p.rate=approach(1,p.targetRate,intent&&d.now<=YO_POCKET+yoSpeed(a)*2?.24:.16);if(intent&&(d.now<=YO_POCKET||d.entry<=2))p.rate=Math.min(p.rate,yoCombatSpeed(yoSpeed(a))/Math.max(1,yoSpeed(a)));else if(d.entry<=2)p.rate=Math.min(p.rate,(14-4*yoIntensity(yoSpeed(a)))/Math.max(1,yoSpeed(a)));
        pairs.push(p);used.add(a.id);used.add(best.id);}
    }
    for(const p of pairs){const a=w.fighter(p.a),b=w.fighter(p.b);if(!a||!b)continue;
      a.yoRate=p.rate;a.yoMate=b.id;a.yoDue=true;a.yoFraction=1;b.yoMate=a.id;b.yoThreat=!p.leaving;
    }

  }
  // Recheck the very short swept path after inputs/velocity changes (E/Q
  // can redirect after the scheduling pass). Never leave a newly approached
  // clear rival unregulated for a full high-speed movement tick.
  function guardTravel(w,a){
    if(a.char!=='dummy'||!yoEligible(a)||inHitstun(a)||['parried','clash','gstun'].includes(a.state)||yoSpeed(a)<=11||w.roomPaused(a.room)||w.roomLocked(a.room))return;
    const pairs=w.yoPairs??=[],current=pairs.find(p=>p.a===a.id&&!p.leaving);
    if(current){const mate=w.fighter(current.b);if(mate&&(yoDistance(a,mate).approaching||yoDistance(a,mate).now<YO_POCKET))return;}
    let best=null,eta=5;for(const b of w.fighters){if(a===b||a.team===b.team||a.room!==b.room||!yoEligible(b)||pairs.some(p=>p.a===b.id||p.b===b.id))continue;const d=yoDistance(a,b);if(d.entry>0&&d.entry<eta&&d.approaching&&yoPathClear(w,a,b)){best=b;eta=d.entry;}}
    if(!best)return;const prior=pairs.findIndex(p=>p.a===a.id);if(prior>=0){const old=w.fighter(pairs[prior].b);if(old&&old.yoMate===a.id){old.yoMate=0;old.yoThreat=false;}pairs.splice(prior,1);}
    const d=yoDistance(a,best),intent=yoIntent(w,a,best),speed=yoSpeed(a),rate=Math.min(a.yoRate??1,intent?yoCombatSpeed(speed)/speed:Math.max((14-4*yoIntensity(speed))/speed,yoCombatSpeed(speed)/speed));
    pairs.push({a:a.id,b:best.id,rate,targetRate:rate,peak:speed,started:w.tick,lastProgress:w.tick,prevDist:d.now,leaving:false,intent,lastIntent:intent?w.tick:-999,intentSince:w.tick,pocket:d.now<=YO_POCKET});a.yoMate=best.id;a.yoRate=rate;best.yoMate=a.id;best.yoThreat=true;
  }
  function yoStep(w,f){
    const was=f.yoVisual;
    if(f.yoDue===false&&!f.frozen&&!f.hitstop&&f.buf.guard>0&&['stand','air','land'].includes(f.state)&&!f.carry){setState(f,'guard');f.guardT=0;f.yoDue=true;}
    if(f.yoDue===false&&['guard','gstun','hit','tumble','parried','clash'].includes(f.state))f.yoDue=true;
    f.blitzPrev={x:f.x,y:f.y,room:f.room,face:f.face,serial:f.atkSerial,state:f.state,sf:f.sf};
    if(f.yoDue!==false||f.frozen||!alive(f)||f.hitstop>0){
      if(f.yoRate<1&&f.buf.guard>0&&!(f.held&B.guard)){f.held|=B.guard;f.buf.guard=0;}
      update(w,f);
      f.yoVisual=null; // continuous 60 Hz movement; no delayed double interpolation
    }else if(!was)f.yoVisual={x:f.x,y:f.y,sf:f.sf,state:f.state,move:f.move,room:f.room,face:f.face};
  }
  function yoRender(f){
    const p=f.yoVisual;if(!p||f.yoRate>=1||f.frozen||f.hitstop>0||p.room!==f.room||Math.hypot(f.x-p.x,f.y-p.y)>90)return f;
    // Delayed interpolation, never extrapolate through a wall. On release the
    // residual offset shrinks to zero as the pair rate returns to 1.
    const t=clamp(f.yoFraction+(f.yoRate>.85?(f.yoRate-.85)/.15:0),0,1);
    const sf=p.state===f.state&&p.move===f.move&&p.face===f.face&&f.state==='attack'&&f.sf===p.sf+1?p.sf+t:f.sf;
    return {...f,x:U.lerp(p.x,f.x,t),y:U.lerp(p.y,f.y,t),sf};
  }
  const ECHO_SPEED=11;
  function echoAim(f,bits){const dx=!!(bits&B.right)-!!(bits&B.left),dy=!!(bits&B.down)-!!(bits&B.up),len=Math.hypot(dx,dy);return len?[dx/len,dy/len]:null;}
  // Residuals are immutable, world-space samples of real, already active attack
  // frames. No replay, AI, follow-up, movement, or independent attack serial.
  function residualTier(f){const v=yoSpeed(f);return f.char==='dummy'&&alive(f)&&!f.carry&&f.banner<0&&!f.heldBy?(v>40?2:v>26?1:0):0;}
  function echoReason(w,f){const tier=residualTier(f);return !tier?'Break speed 26':activeBoxes(f).length?'Active strike leaves a trail':tier===2?'Long residuals unlocked':'Residuals unlocked';}
  function captureResidual(w,f,boxes){
    const tier=residualTier(f),p=f.blitzPrev,m=prof(f).moves[f.move];
    if(!tier||!m?.kinetic||!boxes.length||!p||p.room!==f.room||Math.hypot(f.x-p.x,f.y-p.y)<1.5||w.roomLocked(f.room)||w.roomPaused(f.room))return;
    const list=w.residualTrails,prev=list.slice().reverse().find(e=>e.ownerId===f.id),pulses=boxes.map(b=>b.hb.pulse??-1).join(',');
    if(prev&&prev.serial===f.atkSerial&&prev.pulses===pulses&&(w.tick-prev.born<2||Math.hypot(f.x-prev.x,f.y-prev.y)<8))return;
    // Preserve one authoritative contact ledger through the entire lifetime,
    // even if the runner starts another attack or reverses. No second reserve.
    const e={ownerId:f.id,serial:f.atkSerial,atkSerial:f.atkSerial,room:f.room,x:f.x,y:f.y,face:f.face,move:f.move,sf:f.sf,grounded:f.grounded,crouch:f.crouch,uniform:f.uniform??f.team,seat:f.seat,team:f.team,char:'dummy',state:'attack',h:f.h,w:f.w,vx:f.vx,vy:f.vy,woodFlow:f.woodFlow,woodChain:f.woodChain,woodBeatAge:f.woodBeatAge,yoRate:f.yoRate,hitIds:f.hitIds,born:w.tick,life:tier===2?22:11,duration:tier===2?22:11,pulses,boxes:boxes.map(({hb,r,lvl})=>({hb:{...hb},r:{...r},lvl}))};
    // 22-tick life / 2-tick samples => at most 11 per fighter normally.
    // Bound exceptional multi-pulse changes as well.
    const owned=list.filter(q=>q.ownerId===f.id);if(owned.length>=22)list.splice(list.indexOf(owned[0]),1);
    list.push(e);
  }
  function updateResiduals(w){
    for(const e of w.residualTrails){const owner=w.fighter(e.ownerId);
      if(!owner||!alive(owner)||owner.room!==e.room){e.life=0;continue;}
      if(w.roomPaused(e.room)||w.roomLocked(e.room)||owner.frozen)continue;
      if(e.born===w.tick)continue; // the real hit resolves this tick
      if(--e.life<=0)continue;
      for(const {hb,r,lvl} of e.boxes){
        if(e.life<=0)break;
        for(const d of w.fighters){
          if(e.life<=0)break;
          if(d.id===owner.id||d.room!==e.room||!alive(d)||d.spawnInv>0||d.heldBy||d.state==='door'&&d.sf>=7||e.hitIds.includes(contactKey(d,hb))||d.team===e.team&&!w.opt.friendlyFire)continue;
          if(hb.otg&&(!e.grounded||segBlocked(w,e.x,e.y-8,d.x,d.y-8)))continue;
          if(d.state==='down'?!stompReaches(w,e,d,hb):d.inv>0)continue;
          const contact=sweptStrike(w,e,d,hb,r);if(!contact)continue;
          e.hitIds.push(contactKey(d,hb));
          if(blitzProtected(w,d))continue;
          // A parry neutralizes all remaining snapshots of this strike pulse.
          if(woodCounterLive(d)||d.state==='counter'&&d.counterLive||guards(d,e,hb)&&d.state==='guard'&&d.guardT<=6&&d.parryCd<=0&&!d.frozen){
            for(const q of w.residualTrails)if(q.ownerId===e.ownerId&&q.serial===e.serial&&q.pulses===e.pulses)q.life=0;
            if(d.state==='counter'&&d.counterLive)counterTrigger(w,d,owner);else{d.guardT=99;d.hitstop=8;}w.ev('parry',{id:d.id,x:contact.x,y:contact.y,room:e.room});break;
          }
          if(guards(d,e,hb)){setState(d,'gstun');d.hs=hb.bs||8;d.blitzRestUntil=w.tick+d.hs+8;d.vx=sign(d.x-e.x||e.face)*(hb.blockPush??(1.6+lvl*.9));d.hitstop=3+lvl;w.ev('block',{id:d.id,x:contact.x,y:contact.y,room:e.room,lvl});continue;}
          const prone=d.state==='down';if(prone)d.otgSpent=true;const proxy={...e,id:owner.id,stats:owner.stats,hitstop:0};applyHit(w,proxy,d,hb,lvl,e.move,contact,prone);
        }
        // Ordinary prop contact only. Detached snapshots never debit the live
        // runner or reserve/duplicate banked momentum. Original attack ledger
        // still prevents repeated prop contact.
        if(e.life>0)strikeProps(w,e,hb,r,lvl,owner);
      }
    }
    w.residualTrails=w.residualTrails.filter(e=>e.life>0);
  }
  function trySeparation(w,f,afterInput=false){
    const q=f.separationPending;if(!q)return false;
    if(w.tick>q.until||q.room!==f.room||!yoEligible(f)||inHitstun(f)||['parried','clash','gstun'].includes(f.state)){f.separationPending=null;return false;}
    const speed=yoSpeed(f),aim=echoAim(f,q.aim);
    if(!aim||speed<=ECHO_SPEED){f.separationPending=null;return false;}
    const dot=(f.vx*aim[0]+f.vy*aim[1])/speed;
    if(dot>.985){f.separationPending=null;return false;}
    if(q.attackEdge&&!afterInput&&f.state!=='attack'&&!f.blitzPrepare)return false;
    // Sharp redirection cancels future attack frames; only already sampled frames survive.
    if(dot<=.35)f.blitzPrepare=null;
    f.separationPending=null;f.woodPending=null;
    // Redirection is solely a movement control.
    // Keep a live attack on shallow turns; sharp turns cancel it rather than
    // dragging the original strike through an unrelated trajectory.
    if(f.state==='attack'&&dot>.35){f.vx=aim[0]*speed;f.vy=aim[1]*speed;if(Math.abs(f.vy)>1e-6){f.grounded=false;f.ground=null;}f.woodFlow=Math.max(f.woodFlow||0,2);}
    else {if(aim[0])f.face=sign(aim[0]);woodApply(w,f,f,'fighter',aim[0]*speed,aim[1]*speed);}
    f.echoFailure='';return true;
  }
  FT.YOmotion={clearPath:yoPathClear,guardTravel,blitzMove,forecast:yoDistance,combatSpeed:yoCombatSpeed,cutPlan:yoCutPlan,echoReason,schedule:yoSchedule,step:yoStep,render:yoRender};
  FT.Residual={tier:residualTier,capture:captureResidual,update:updateResiduals};

  function setState(f, s) { if ((f.state === "stopwind" && s !== "stopwind" && s !== "slide" || f.slideRev && s !== "slide" && s !== "stopwind") && f.stopCharge < prof(f).stop.minCharge) f.stopCharge = 0; if(s!=="slide") f.slideRev=0; f.state = s; f.sf = 0; f.setupRemainder = 0; }
  function stand(f) { setState(f, f.grounded ? "stand" : "air"); f.crouch = false; }

  // ---------------------------------------------------------------- update
  function update(w, f) {
    const P = prof(f);
    // A springboard or door impact can change state outside the fighter state machine.
    if(f.slideRev&&f.state!=="slide"){if(f.stopCharge<P.stop.minCharge)f.stopCharge=0;f.slideRev=0;}
    // Elimination is match time, not personal time. Do not pause the respawn clock.
    if (f.state === "dead") {
      f.respawn--; if (f.respawn <= 0) { respawn(w, f); w.computeFrozen(); }
      return;
    }
    if (f.frozen) {
      // KO is the first 54 ticks of the same elimination delay; advance the
      // clock without advancing the frozen body's physics or combat.
      if(f.state === "ko" && ++f.sf >= 54){setState(f,"dead");f.respawn=Math.max(10,w.opt.respawn-54);}
      return;
    }
    if (f.hitstop > 0) { f.hitstop--; return; }
    if(f.stickyToss&&++f.stickyToss.age>=13)f.stickyToss=null;
    // Net use is a single airborne resource: only actual supported footing restores it.
    const footing=f.grounded && f.state!=="climb" && (!f.ground?.mass || f.ground.grounded && !f.ground.armed);
    if (footing && w.supports(f,2).length) { f.lassoUsed=false; f.woodUsed=false; f.coyote=7; }
    else if(f.coyote>0) f.coyote--;
    const prevSF=f.sf;
    // Keep the ordinary simulation/physics/input/defence timers at one tick.
    // Integer authored frames keep the live rig and guest snapshots compatible.
    const setupKey=f.state==="attack"?f.chain?.[0]:f.state;
    const rate=FT.inPersonalTime(w,f) && (setupKey==="toss" || setupKey==="lasso" || setupKey==="door" || setupKey==="throwprop" || setupKey==="throwally") ? FT.setupRates[setupKey] : 1;
    const credit=rate>1?rate+(f.setupRemainder||0):1;
    f.sf+=Math.floor(credit);f.setupRemainder=credit-Math.floor(credit);
    // Keep the authored one-tick pre-release smear visible on the last real
    // windup tick, without changing the accumulated time or the release tick.
    const release=setupKey==="toss"?P.specials.trombone.s:setupKey==="lasso"?P.specials.net.s:0;
    if(rate>1 && release && f.sf<release-1 && f.sf+f.setupRemainder+rate>=release){
      f.setupRemainder-=release-1-f.sf;f.sf=release-1;
    }
    if (f.inv > 0) f.inv--;
    if (f.spawnInv > 0) f.spawnInv--;
    for (const k of ["techLock","wallLock","climbLock","netDetach", "escapeCd", "slamCd", "doorLock", "dropT", "parryCd"]) if (f[k] > 0) f[k]--;

    // A loose instrument stays out until its owner deliberately retrieves it.
    if (f.tromb && (!w.prop(f.tromb) || w.prop(f.tromb).dead)) f.tromb = 0;
    if (f.spawnInv > 0 && (f.state === "attack" || f.state === "grab")) f.spawnInv = 0;
    // Process Woodrow's power before movement can overwrite the incoming velocity.
    // Hitstun is eligible, but damage/stun are never erased by banking an impulse.
    if(P.momentum){
      // Supported bodies cannot bank the stale downward velocity of a landing.
      if(f.grounded&&f.vy>0)f.vy=0;
      woodFallTick(f);
      woodArticulationBegin(w,f);
      if((f.woodChain||f.woodFlow>0)&&!inHitstun(f)&&!['parried','clash','gstun'].includes(f.state)){
        const v=yoSpeed(f);if(v>FT.ProjectionFX.top){f.vx*=FT.ProjectionFX.top/v;f.vy*=FT.ProjectionFX.top/v;}
      }
      if(f.blitzPrepare&&(!["stand","air","land","dash","woodexchange","squat"].includes(f.state)||w.tick>f.blitzPrepare.until))f.blitzPrepare=null;
      if(f.woodFlow>0)f.woodFlow--;
      if(f.woodChain&&!f.woodStored&&yoSpeed(f)>5.5)f.woodFlow=Math.max(f.woodFlow,2);
      if(f.woodCaptureVisual&&w.tick>(f.woodCaptureTick??-100))f.woodCaptureVisual=null;
      if(f.woodStored&&(inHitstun(f)||["parried","clash","gstun"].includes(f.state)||f.carry||f.banner>=0||woodBank(f)<f.mass*5.5))woodBreakBeat(f);
      if(f.woodChain&&!f.woodStored){
        f.woodBeatAge=(f.woodBeatAge||0)+1;
        if(Math.hypot(f.vx,f.vy)<5.5||inHitstun(f)||(f.room!==f.woodBeatRoom&&!f.woodPassage)||f.carry||f.banner>=0){woodBreakBeat(f);}
        else if(f.woodBeatAge>=FT.MomentumRecursion.samples.length){f.woodBeatAge=0;f.woodFlow=2;}
        // No anticipatory success sound: only confirmed timing emits audio.
      }
      woodMotionTick(w,f);
      if(f.woodPreviewT>0)f.woodPreviewT--;
      if(trySeparation(w,f)){w.moveBody(f);if(f.y>400){f.hp=Math.max(1,f.hp-10);respawnAt(w,f);}return;}
      if(f.woodPending){
        const q=f.woodPending;f.woodPending=null;f.woodSelfApplied=false;
        let done=false;if(q.capture)done=woodCapture(w,f)||done;if(q.release)done=woodRelease(w,f,P,q.aim)||done;
        if(done&&f.woodSelfApplied){
          w.moveBody(f);
          if(f.y>400){f.hp=Math.max(1,f.hp-10);respawnAt(w,f);}return;
        }
      }
    }
    const s = f.state;
    switch (s) {
      case "stand": case "crouch": doStand(w, f, P); break;
      case "crawl": doCrawl(w, f, P); break;
      case "vent": doVent(w, f, P); break;
      case "taunt": doTaunt(w,f,P); break;
      case "squat": doSquat(w, f, P); break;
      case "air": doAir(w, f, P); break;
      case "slide": case "landroll": case "wallslide": case "ledge": case "mantle": case "vault": traverse(w,f,P); break;
      case "land": if(!P.legacy && f.lag<=2){stand(f);doStand(w,f,P);break;} if (f.sf >= f.lag) stand(f); else f.vx = approach(f.vx, 0, 0.9); if (f.sf >= 2 && f.lag <= 3) actGround(w, f, P); break;
      case "dash": doDash(w, f, P); break;
      case "airdash": doAirDash(w, f, P); break;
      case "dodge": doDodge(w, f, P); break;
      case "adodge": if (f.sf >= 24) stand(f); f.vx *= 0.94; f.vy = Math.min(f.vy + P.gravity * 0.5, P.fall); break;
      case "attack": doAttack(w, f, P); break;
      case "guard": doGuard(w, f, P); break;
      case "gstun": f.vx = approach(f.vx, 0, 0.5); if (f.sf >= f.hs) { f.state = held(f, "guard") ? "guard" : "stand"; f.sf = 0; if (!f.grounded) f.state = "air"; } if (!f.grounded) f.vy = Math.min(f.vy + P.gravity, P.fall); break;
      case "parried": case "clash": f.vx = approach(f.vx, 0, 0.6); if (!f.grounded) f.vy = Math.min(f.vy + P.gravity, P.fall); if (f.sf >= f.hs) stand(f); break;
      case "hit": case "tumble": doHit(w, f, P); break;
      case "down": doDown(w, f, P); break;
      case "getup": f.vx = approach(f.vx, 0, 0.6); if (f.roll) f.vx = f.roll * 5.4 * (f.sf < 18 ? 1 : 0); if (f.sf >= 20) { f.roll = 0; stand(f); } break;
      case "recover": f.vy = Math.min(f.vy + P.gravity, P.fall); if (f.sf >= 10) setState(f, "air"); break;
      case "escape": f.vy = Math.min(f.vy + P.gravity * 0.6, P.fall); if (f.sf >= 18) stand(f); break;
      case "grab": doGrab(w, f, P); break;
      case "hold": doHold(w, f, P); break;
      case "grabbed": doGrabbed(w, f, P); break;
      case "carried": doCarried(w, f, P); break;
      case "climb": doClimb(w, f, P); break;
      case "door": doDoor(w, f, P, prevSF); break;
      case "woodexchange": case "wooddrift": case "woodscooter": case "woodcounter": case "woodreturn": case "woodlaunch": doWood(w,f,P); break;
      case "counter": doCounter(w, f, P); break; // retired; no live input enters this state
      case "cushionplant": case "cushionpop": doCushion(w,f,P); break;
      case "led": doLed(w, f, P); break;
      case "toss": doToss(w, f, P, prevSF); break;
      case "lasso": doNetCast(w, f, P, prevSF); break;
      case "netted": doNetted(w, f, P); break;
      case "stopwind": doStopWind(w, f, P); break;
      case "stopcast": doStopCast(w, f, P); break;
      case "ko": f.vx *= 0.97; f.vy = Math.min(f.vy + P.gravity, P.fall); if (f.sf >= 54) { setState(f, "dead"); f.respawn = Math.max(10, w.opt.respawn - 54); } break;
    }
    if(P.momentum&&f.woodAbsorbing)woodAbsorb(w,f);
    // A simultaneous attack + reverse chord may enter startup during this very tick.
    if(P.momentum)trySeparation(w,f,true);
    // Manual cancellation may begin the room reveal during this very update.
    if(f.frozen && w.roomLocked(f.room))return;
    // physics
    if (!["grabbed", "carried", "door", "climb", "netted", "dead", "ledge"].includes(f.state)) {
      if (f.grounded && !["hit", "tumble", "ko"].includes(f.state)) f.vy = 0;
      w.moveBody(f);
      if (f.grounded && f.state === "air") { /* landed inside moveBody */ }
    }
    if(f.state!=="tumble")f.bodyThrow=null;
    if (f.y > 400) { // fell out of the world (should not happen); return to own gym
      f.hp = Math.max(1, f.hp - 10); respawnAt(w, f);
    }
  }

  // ---------------------------------------------------------------- grounded
  function carryMul(f) {
    let m = 1;
    if (f.banner >= 0) m *= 0.88;
    if (f.carry) m *= f.carry.type === "fighter" ? 0.7 : f.carry.mass > 10 ? 0.66 : 0.86;
    return m;
  }
  function groundMove(w, f, P) {
    if(P.momentum&&f.woodAbsorbing)return;
    if(P.momentum&&f.woodSteering&&woodSteer(f,P))return;
    const h = horiz(f), sp = w.spillAt(f), surge=P.momentum&&f.woodFlow>0;
    const sprint = U.sprintIntent(f,P);
    let max = (sprint ? P.dash.speed : P.run) * carryMul(f);
    if(surge&&h*f.vx>0)max=Math.max(max,Math.abs(f.vx)-.08);
    if(P.momentum&&f.woodChain&&!f.woodStored&&Math.abs(f.vx)>P.dash.speed&&!f.crouch&&(h*f.vx<=0||f.woodFlow<=2||f.yoRate<1)){if(h)f.face=h;return;}
    if (h && !f.crouch && !P.legacy) {
      const rateBase=f.vx*h<0?P.reverse:Math.abs(f.vx)>max?P.traction:P.accel;
      const rate=rateBase*(surge?(f.vx*h<0?1.7:1.28):1);
      f.face=h; f.vx=approach(f.vx,h*max,rate*(sp?.25:1));return;
    }
    if (h && !f.crouch) { f.face = h; f.vx = approach(f.vx, h * max, P.accel * (surge?1.22:1) * (sp ? 0.25 : 1)); }
    else f.vx = approach(f.vx, 0, P.brake * (surge?.34:1) * (sp ? 0.08 : 1) * (f.crouch ? 1.3 : 1));
  }
  // Surface gradient is positive when travel is downhill (world Y points down).
  function slideGrade(f) {
    const p=f.ground;
    return p && ["stairs","firestairs","bleachers"].includes(p.kind) && Number.isFinite(p.y0) && p.x1>p.x0 ? (p.y1-p.y0)/(p.x1-p.x0) : 0;
  }
  const slideAllowed=f=>true;
  function startSlide(w,f,P,dir,fromDash=false) {
    const rev=f.state==="stopwind"?Math.max(1,f.sf):0;
    if(P.momentum&&Math.abs(f.vx)>P.dash.speed)dir=sign(f.vx);f.face=dir; f.crouch=true; f.prefV=1;
    // A deliberate slide from a dash keeps its entry impulse. A running slide
    // never manufactures speed: only a downhill surface can accelerate it.
    if(fromDash&&!(P.momentum&&Math.abs(f.vx)>P.dash.speed)) f.vx=dir*Math.max(Math.abs(f.vx)*(sign(f.vx)===dir?1:0),P.dash.speed*.88*carryMul(f));
    setState(f,"slide");use(f,"down");
    if(rev)f.slideRev=rev;
    w.ev("skid",{id:f.id,x:f.x,y:f.y,room:f.room,dir});
  }
  function doStand(w, f, P) {
    // Direction + down on a staircase is a descent request, not a crouch/slide.
    const stairDescent = held(f,"down") && horiz(f) && (f.ground && ["stairs","firestairs","stairlanding","firelanding"].includes(f.ground.kind) || w.staticPlats.some(p=>["stairs","firestairs"].includes(p.kind) && Math.abs(f.y-Math.min(p.y0,p.y1))<3 && Math.abs(f.x-(p.y0<p.y1?p.x0:p.x1))<45));
    f.crouch = held(f, "down") && !f.carry && !stairDescent && !f.woodSteering;
    f.state = f.crouch ? "crouch" : "stand";
    if (!f.grounded) { setState(f, "air"); return; }
    // Cargo can slide, but cannot use the ordinary unladen dodge/dash.
    const h=horiz(f);
    if(!P.legacy && (f.carry||has(f,"ability")) && slideAllowed(f) && held(f,"down") && !held(f,"guard") && (h&&has(f,"dash") || !stairDescent&&Math.abs(f.vx)>P.run*.64*carryMul(f)) && !["jump","interact","pass","grab","special","light","medium","heavy"].some(n=>has(f,n)) && (!has(f,"ability") || P.powers!==false&&f.stopCharge<P.stop.minCharge)){
      const dash=!!(h&&has(f,"dash"));if(dash)use(f,"dash");startSlide(w,f,P,dash?h:sign(f.vx),dash);return;
    }
    if (actGround(w, f, P)) return;
    if(has(f,"taunt")){
      use(f,"taunt");
      if(!f.crouch&&!f.carry&&f.banner<0&&!h&&!vert(f)&&Math.abs(f.vx)<.8&&!f.ground?.armed){
        f.vx=0;setState(f,"taunt");w.ev("taunt",{id:f.id,x:f.x,y:f.y,room:f.room});return;
      }
    }
    if(!P.legacy && (f.crouch||P.momentum&&f.woodChain&&has(f,"down")&&!stairDescent&&!f.woodSteering) && !f.carry && Math.abs(f.vx)>P.run*.64){startSlide(w,f,P,sign(f.vx));return;}
    groundMove(w, f, P);
  }
  // Maintenance-duct locomotion: hands-and-knees crawl at a fixed slow speed. No jump, dash, attack or carry; F at a grate drops out.
  function doCrawl(w,f,P){
    f.crouch=false;f.crawlT=(f.crawlT||0)+1;
    if(!f.grounded){setState(f,"air");return;}
    if(has(f,"interact")){use(f,"interact");if(FT.Vents.request(w,f))return;}
    const h=horiz(f);
    if(h){f.face=h;f.vx=approach(f.vx,h*FT.CRAWL_SPEED,.9);}else f.vx=approach(f.vx,0,1.1);
  }
  // Reaching, hoisting or hanging at a grate: body is held in place while the animation plays; any hit cancels it.
  function doVent(w,f,P){f.vx=0;f.crouch=false;if(!f.ventAct)setState(f,f.room!==undefined&&FT.campus.rooms[f.room]?.theme==='vent'?'crawl':'stand');}
  // An ordinary grounded, vulnerable emote. No attacks, invulnerability, or resources.
  function doTaunt(w,f,P){
    if(!f.grounded){stand(f);doAir(w,f,P);return;}
    const cancel=f.sf>=FT.TAUNT_FRAMES||f.carry||f.banner>=0||Math.abs(f.vx)>.8||horiz(f)||vert(f)||held(f,"guard")||["jump","dash","light","medium","heavy","grab","special","ability","interact","env","pass","ping","taunt"].some(k=>has(f,k));
    if(cancel){use(f,"taunt");stand(f);doStand(w,f,P);return;}
    f.vx=approach(f.vx,0,P.brake);
  }
  function actGround(w, f, P) {
    if (actCommon(w, f, P)) return true;
    const h = horiz(f);
    if (has(f, "jump")) {
      use(f, "jump");
      if (held(f, "down") && f.ground && (typeof f.ground.id==="string" && f.ground.kind && f.ground.kind!=="lift")) { // drop through a one-way platform
        f.coyote=0; f.drop = f.ground.id; f.dropT = 14; f.grounded = false; f.ground = null; f.vy = 2; setState(f, "air"); f.crouch = false; return true;
      }
      setState(f, "squat"); f.crouch = false; return true;
    }
    if (has(f, "dash") && !f.carry) {
      use(f, "dash");
      if(!P.legacy && h && held(f,"down") && !held(f,"guard")){startSlide(w,f,P,h,true);return true;}
      // Sprint re-press must not replace an earned cadence velocity with the ordinary dash cap.
      if(P.momentum&&f.woodChain&&h*f.vx>P.dash.speed&&!held(f,"guard"))return false;
      if (held(f, "guard") || !h) { setState(f, "dodge"); f.roll = held(f, "guard") ? h : 0; w.ev("dodge", { id: f.id, char: f.char, x: f.x, y: f.y, room: f.room }); }
      else { f.face = h; setState(f, "dash"); w.ev("dash", { id: f.id, char: f.char, x: f.x, y: f.y, room: f.room, dir: h }); }
      return true;
    }
    if (held(f, "guard") && !f.carry) { setState(f, "guard"); f.guardT = 0; return true; }
    if (has(f, "env")) { use(f, "env"); trySwitch(w, f); }
    if (vert(f) && tryNet(w,f)) return true;
    if (held(f, "up") && !f.woodSteering && tryLadder(w, f, -1)) return true;
    if (held(f, "down") && tryLadder(w, f, 1)) return true;
    return false;
  }
  // Inputs valid on the ground and in the air.
  function actCommon(w, f, P) {
    if(f.blitzPrepare){const q=f.blitzPrepare;
      if(w.tick>q.until||q.room!==f.room||inHitstun(f)||held(f,"guard")||has(f,"jump")||Math.sign(f.vx)!==q.travelDir||!blitzMove(f,q.move)){f.blitzPrepare=null;}
      else if(q.travelDir*(q.x-f.x)<=Math.abs(f.vx)*FT.ProjectionFX.precisionTravel(f)*.5 || q.travelDir*(q.x-f.x)<=Math.abs(f.vx)*FT.ProjectionFX.precisionTravel(f)*1.15 && FT.MomentumRecursion.load(f.woodBeatAge)>=.7){f.blitzPrepare=null;f.face=q.face;startAttack(w,f,q.move);f.chain=[f.move];f.chainRB=false;return true;}
    }
    if (has(f, "interact")) { const pending=f.buf.interact; use(f, "interact"); if(held(f,"up")&&(f.carry||f.banner>=0)&&FT.BackgroundDoors.voluntary(w,f))return true; if(f.carry||f.banner>=0){tryGrab(w,f,P);return true;} if (tryNearbyEnemyGrab(w,f,P)) return true; if (tryPickup(w,f)) return true; if (f.grounded && FT.BackgroundDoors.request(w,f)) return true; if (f.grounded && FT.Vents.request(w,f)) return true; if (f.grounded && trySwitch(w,f)) return true; if (f.grounded && tryDoor(w,f)) return true; if(P.momentum&&f.woodChain&&yoSpeed(f)>11&&!f.carry)f.buf.interact=pending; }
    if (has(f, "pass")) { use(f, "pass"); if (f.banner >= 0) { throwBanner(w,f); return true; } }
    if (has(f, "ping")) { use(f, "ping"); w.ping(f, "here"); }
    if (has(f, "ability")) { use(f, "ability"); if (held(f, "ability") && tryAbility(w, f, P)) return true; }
    if (has(f, "special")) { f.spDir = dirOf(f, "special"); use(f, "special"); const r = trySpecial(w, f, P); f.spDir = undefined; if (r) return true; }
    if (has(f, "grab")) {
      const mate=f.yoMate&&w.fighter(f.yoMate),pending=P.momentum&&f.woodChain&&!f.carry&&mate&&mate.team!==f.team&&yoSpeed(f)>11&&yoDistance(f,mate).approaching&&Math.abs(mate.x-f.x)>enemyGrabReach(f)+Math.abs(f.vx)*FT.ProjectionFX.precisionTravel(f)*4;
      if(!pending){use(f,"grab");if(tryGrab(w,f,P))return true;}
    }
    for (const [btn, L] of [["heavy", "H"], ["medium", "M"], ["light", "L"]]) {
      if (has(f, btn)) {
        if (f.banner >= 0) { use(f, btn); throwBanner(w,f); return true; }
        if (f.carry && f.carry.type === "fighter") { use(f, btn); tossAlly(w,f); return true; }
        if (f.carry?.type === "cushion") { use(f, btn); throwCushion(w,f); return true; }
        if (f.carry && f.carry.type === "prop") { use(f, btn); throwProp(w, f); return true; }
        let mv=pickMove(f,L);
        if(f.char==="canary" && mv==="6M" && P.moves.run6M &&
          (f.state==="dash" || U.sprintIntent(f,P)===f.face && f.vx*f.face>P.run)) mv="run6M";
        if(L==="L" && f.grounded && !(f.held&U.NO_AUTO) && P.pursuitRoute && mv==="8L") mv=P.pursuitRoute[0];
        use(f,btn);
        const mate=f.yoMate&&w.fighter(f.yoMate),m=P.moves[mv],dir=Math.sign(f.vx);
        if(mate&&dir&&f.grounded&&blitzMove(f,mv)&&!f.blitzPrepare&&m&&f.face===dir&&dir*(mate.x-f.x)>120){
          const pair=(w.yoPairs||[]).find(p=>p.a===f.id),rate=pair?.targetRate??f.yoRate??1,forecast=yoDistance(f,mate,rate),entry=forecast.entry;
          if(Number.isFinite(entry)&&entry>m.s){
            // One fixed release point computed from current motion. No aiming or target tracking afterward.
            const targetX=mate.x+(mate.vx||0)*entry;
            const releaseX=targetX-dir*(Math.min(Math.abs(f.vx),yoCombatSpeed(yoSpeed(f)))*Math.max(1,m.s-1)+18);
            if(dir*(releaseX-f.x)>0){f.blitzPrepare={move:mv,face:f.face,travelDir:dir,x:releaseX,fromX:f.x,room:f.room,until:w.tick+100};return false;}
          }
        }
        f.blitzPrepare=null;startAttack(w,f,mv);f.chain=[f.move];f.chainRB=false; return true;
      }
    }
    return false;
  }
  function pickMove(f, L) {
    const btn = { L: "light", M: "medium", H: "heavy" }[L], d = dirOf(f, btn);
    const v = (d & B.down ? 1 : 0) - (d & B.up ? 1 : 0), h = (d & B.right ? 1 : 0) - (d & B.left ? 1 : 0);
    if (!f.grounded) {
      if(f.char==="dummy"&&h&&!v){f.face=h;if(L==="L"&&h*f.vx<-11)return "jbL";return "j6"+L;}
      const forward=f.char==="canary" && h===f.face && prof(f).moves["j6"+L];
      return "j" + (v < 0 ? "8" : v > 0 ? "2" : forward ? "6" : "") + L;
    }
    if (v > 0) return "2" + L;
    if (v < 0) return "8" + L;
    if (h) { f.face = h; if(f.char==='dummy'&&L==='L'&&h*f.vx<-11&&!(f.rawHeld&B.ability))return "bL"; return "6" + L; }
    return "5" + L;
  }
  function doSquat(w, f, P) {
    if(P.legacy) f.vx = approach(f.vx, 0, 0.4);
    if (has(f, "dash") && f.airDash>0 && !f.carry && f.banner<0) { // instant air dash
      use(f, "dash"); f.grounded = false; f.ground = null; f.vy = P.shortHop * 0.55; f.y -= 2; startAirDash(w, f, P, true); return;
    }
    if (f.sf >= P.jumpSquat) {
      const full = held(f, "jump");
      f.vy = full ? P.jump : P.shortHop; f.grounded = false; f.ground = null; f.y -= 1;
      f.coyote=0; f.jumpCut=full && !P.legacy;
      const h=horiz(f); if(h){f.face=h;if(P.legacy)f.vx=approach(f.vx,h*P.airMax,2.5);}
      if(!P.legacy){f.vx+=f.surfaceVX||0;f.vy+=Math.min(4,f.surfaceVY||0);}
      setState(f, "air"); f.fastFall = false; if(P.momentum){f.woodFastFallUsed=false;f.woodFall=null;}
      w.ev("jump", { id: f.id, x: f.x, y: f.y, room: f.room, short: !full });
    }
  }
  // ---------------------------------------------------------------- air
  function airDrift(f, P) {
    if(P.momentum&&f.woodAbsorbing)return;
    if(P.momentum&&f.woodSteering&&woodSteer(f,P))return;
    const h = horiz(f), m = carryMul(f), surge=P.momentum&&f.woodFlow>0, airMax=(surge?P.airMax*1.18:P.airMax)*m;
    if(!P.legacy && h && f.vx*h>airMax) f.vx=approach(f.vx,h*airMax,(surge?.08:P.traction*.5));
    else if (h) f.vx = approach(f.vx, h * airMax, P.airAccel * (surge?1.45:1));
    else f.vx = approach(f.vx, 0, (P.legacy?.05:P.airBrake) * (surge?.55:1));
  }
  function gravity(f, P) {
    if(f.jumpCut && !held(f,"jump")){if(f.vy<0)f.vy=Math.max(f.vy*Math.abs(P.shortHop/P.jump),P.shortHop);f.jumpCut=false;}
    if(f.vy>=0) f.jumpCut=false;
    const pull=P.legacy?P.gravity:Math.abs(f.vy)<1.9?P.apex:f.vy<0?P.rise:P.gravity;
    if (f.fastFall && f.vy > -1) f.vy = P.momentum?FT.MomentumRecursion.dive(f.vy,P):P.fastFall;
    else f.vy = Math.min(f.vy + pull, Math.max(P.fall,f.vy));
  }
  function doAir(w, f, P) {
    if (f.grounded) { stand(f); return; }
    if (actAir(w,f,P)) return;
    const side=horiz(f);
    if (!P.legacy && side && held(f,"up") && !f.woodSteering && !f.carry && !f.wallLock && f.vy>=-2) {
      for (const p of w.staticPlats) {
        if (p.y0===p.y1 && Math.abs((side>0?p.x0:p.x1)-f.x-side*f.w/2)<=5 && grabEdge(w,f,p,side)) return;
      }
    }
    airDrift(f, P); gravity(f, P);
  }
  function actAir(w, f, P) {
    if (actCommon(w, f, P)) return true;
    if(!P.legacy && has(f,"jump") && f.coyote>0){use(f,"jump");f.coyote=0;f.vy=P.jump;f.jumpCut=true;f.fastFall=false;if(P.momentum){f.woodFastFallUsed=false;f.woodFall=null;}w.ev("jump",{id:f.id,x:f.x,y:f.y,room:f.room});return true;}
    if (has(f, "jump") && f.jumps > 0 &&
       (P.legacy || f.vy<3 || !w.supports(f,Math.min(18,f.vy+2)).some(s=>s.y>=f.y))) {
      use(f, "jump"); f.jumps--; f.vy = P.airJump; f.fastFall = false; if(P.momentum){f.woodFastFallUsed=false;f.woodFall=null;}
      const h = horiz(f); f.jumpCut=false;f.vx=P.legacy?(h?h*3.6:f.vx*.6):h&&f.vx*h<0?h*2.8:f.vx; if (h) f.face = h;
      w.ev("jump2", { id: f.id, x: f.x, y: f.y, room: f.room }); return false;
    }
    if (has(f, "dash") && !f.carry) {
      if(f.airDash<=0 || f.banner>=0)return false;
      use(f,"dash");
      if (held(f, "guard")) { f.airDash--;setState(f, "adodge"); f.inv = 15; f.vx *= 0.5; f.vy *= 0.4; return true; }
      if (f.airDash > 0 && f.banner < 0) { startAirDash(w, f, P, false); return true; }
    }
    if(held(f,"guard") && !f.carry && !(horiz(f) && f.vy>6 && w.supports(f,24).length)){setState(f,"guard");f.guardT=0;return true;}
    if (has(f, "down") && f.vy > -2 && !f.fastFall && !f.woodSteering) { use(f, "down"); if(!P.momentum||!f.woodFastFallUsed){f.fastFall = true;if(P.momentum)f.woodFastFallUsed=true;} }
    if (vert(f) && tryNet(w,f)) return true;
    if (held(f, "up") && !f.woodSteering && tryLadder(w, f, -1)) return true;
    return false;
  }
  function startAirDash(w, f, P, instant) {
    let h = horiz(f), v = vert(f);
    if (!h && !v) h = f.face;
    if (instant && v > 0) v = 0;
    const len = Math.hypot(h, v) || 1;
    f.adx = h / len; f.ady = v / len * 0.8; f.backDash=!!h && h!==f.face;
    if(h && P.legacy) f.face=h;
    f.coyote=0;f.jumpCut=false;f.airDash--;
    if(!P.legacy){f.vx=f.adx*P.airDash.speed;f.vy=f.ady*P.airDash.speed;}
    setState(f, "airdash"); f.fastFall = false;if(P.momentum)woodNewImpulse(f,f.vy);
    w.ev("airdash", { id: f.id, char: f.char, x: f.x, y: f.y, room: f.room, dir: f.face });
  }
  function doAirDash(w, f, P) {
    const A = P.airDash;
    const k = !P.legacy || f.sf < A.frames - 3 ? 1 : .6;
    f.vx = f.adx * A.speed * k; f.vy = f.ady * A.speed * k;
    if (f.sf >= 4) {
      for (const [btn, L] of [["heavy", "H"], ["medium", "M"], ["light", "L"]]) if (has(f, btn)) {
        const mv = pickMove(f, L); use(f, btn); f.vx *= 0.8; f.vy *= 0.5; startAttack(w, f, mv); f.chain = [f.move]; f.chainRB=false; return;
      }
      if (has(f, "special")) { f.spDir = dirOf(f, "special"); use(f, "special"); const r = trySpecial(w, f, P); f.spDir = undefined; if (r) return; }
    }
    if (f.sf >= A.frames) { f.vx*=P.legacy?.7:P.retention; f.vy*=P.legacy?.4:P.retention; setState(f, f.grounded ? "land" : "air"); f.lag = 3; }
    if (f.grounded && f.sf > 2) { f.lag = 3; setState(f, "land"); }
  }
  function doDash(w, f, P) {
    const D = P.dash;
    if(!P.legacy && held(f,"down") && f.grounded && !f.carry){startSlide(w,f,P,sign(f.vx)||f.face,true);return;}
    // Hold the original dash peak during the burst; ordinary taps keep their
    // decay and existing cancel windows. On completion stand handles sustained sprint.
    const burst = D.speed - (D.speed - (P.legacy?P.run:D.speed*P.retention)) * (f.sf / D.frames);
    f.vx = f.face * (U.sprintIntent(f,P)===f.face ? D.speed : burst) * (w.spillAt(f) ? 1.1 : 1);
    if (!f.grounded) { setState(f, "air"); return; }
    if (f.sf >= 3) {
      if (has(f, "jump")) { use(f, "jump"); setState(f, "squat"); return; }
      if (actCommon(w, f, P)) return;
      if (held(f, "guard")) { setState(f, "guard"); f.guardT = 0; return; }
    }
    if (f.sf >= D.frames) stand(f);
  }
  function doDodge(w, f, P) {
    const D = P.dodge;
    if (f.sf === D.inv[0]) f.inv = D.inv[1] - D.inv[0];
    f.vx = f.roll && f.sf >= 3 && f.sf < 18 ? f.roll * 6.2 : approach(f.vx, 0, 1.2);
    if (f.sf >= D.frames) { if (f.roll) f.face = -f.roll; f.roll = 0; stand(f); }
  }
  // ---------------------------------------------------------------- guard
  function doGuard(w, f, P) {
    f.guardT++;
    f.crouch = held(f, "down") && f.grounded;
    if (f.grounded) f.vx = approach(f.vx, 0, 0.9); else { airDrift(f, P); f.vx *= 0.96; gravity(f, P); }
    // Counter directly out of guard, including the tick guard is released.
    if (has(f,"special") && (dirOf(f,"special") & B.down) && !(dirOf(f,"special") & B.up)) {
      f.spDir=dirOf(f,"special"); use(f,"special"); const r=trySpecial(w,f,P); f.spDir=undefined; if(r)return;
    }
    if (!held(f, "guard")) { f.parryCd = 16; stand(f); return; }
    if (f.banner >= 0 && has(f,"pass")) { use(f,"pass"); throwBanner(w,f); return; }
    if (has(f, "dash")) {
      use(f, "dash");
      if (f.grounded) { setState(f, "dodge"); f.roll = horiz(f); w.ev("dodge", { id: f.id, char: f.char, x: f.x, y: f.y, room: f.room }); }
      else if(f.airDash>0 && f.banner<0){f.airDash--;setState(f,"adodge");f.inv=15;}
      return;
    }
    if (f.grounded && has(f, "jump")) { use(f, "jump"); setState(f, "squat"); return; }
    if (has(f, "grab")) { use(f, "grab"); if (tryGrab(w, f, P)) return; }
    for (const [btn, L] of [["heavy", "H"], ["medium", "M"], ["light", "L"]]) if (has(f, btn)) {
      if (f.banner >= 0) { use(f, btn); throwBanner(w,f); return; }
      const mv = pickMove(f, L); use(f, btn); startAttack(w, f, mv); f.chain = [f.move]; f.chainRB=false; return;
    }
  }
  // ---------------------------------------------------------------- attacks
  function blitzMove(f,id=f.move){return f.char==='dummy'&&(prof(f).moves[id]?.kinetic||/^(?:j?[2568]?[LMH]|j?bL)$/.test(id||''))&&!f.carry&&f.banner<0&&Math.abs(f.vx||0)>11;}
  function startAttack(w, f, id) {
    const m = prof(f).moves[id]; if (!m) return;
    f.blitzPrepare=null;
    f.state = "attack"; f.move = id; f.sf = 0; f.setupRemainder = 0; f.hitIds = []; f.visualAttackContact = false; f.hitAny = false; f.blocked = false; f.atkSerial++;
    f.crouch=!!m.crouch;f.fastFall=false;f.jumpCut=false;f.coyote=0;f.confirmId=0;
    if(!blitzMove(f,id)&&!f.grounded && m.stall) f.vy=Math.min(f.vy,m.stall);
    if(!blitzMove(f,id)&&!f.grounded && m.thrust) f.vx=clamp(f.vx+f.face*m.thrust,-14,14);
    if (f.spawnInv > 0) f.spawnInv = 0;
    w.ev("swing", { id: f.id, x: f.x, y: f.y, room: f.room, lvl: m.lvl, move: id, char:f.char });
  }
  function whiffRecovery(f,m){
    if(!m.whiffLag||f.hitAny||f.hitIds?.length||f.chain?.some(id=>id.startsWith("throw")))return 0;
    return m.whiffLag;
  }
  function doAttack(w, f, P) {
    const m = P.moves[f.move];
    const throwing=f.chain?.some(x=>x.startsWith('throw'));
    const total = throwing&&f.char==='dummy'? (f.move==='5L'||f.move==='jL'?15:26) : m.s + m.a + m.r + whiffRecovery(f,m);
    // An impulse commits at its authored contact tick, consuming only available bank.
    // Preserve earned overdrive; only add the affordable vector increment, capped at 56.
    if(m.kinetic==='impulse'&&!throwing&&f.sf===m.s&&!f.hitIds.includes('impulseSpend')){
      f.hitIds.push('impulseSpend');const [ux,uy]=m.vector,dx=ux*f.face,dy=uy;
      const speed=Math.hypot(f.vx,f.vy),dot=f.vx*dx+f.vy*dy;
      const room=Math.max(0,-dot+Math.sqrt(Math.max(0,dot*dot+56*56-speed*speed)));
      const add=Math.min(m.impulse,room,woodBank(f)/f.mass);
      if(add>0){woodDebit(f,add*f.mass);f.vx+=dx*add;f.vy+=dy*add;if(dy<0){f.grounded=false;f.ground=null;}f.woodFlow=Math.max(f.woodFlow||0,8);}
      // Baseline attack lunge even with no bank, independent of enemy position.
      else if(speed<6&&dy===0&&f.grounded)f.vx=f.face*4;
    }
    if(m.hit[0]?.otg && f.grounded && f.sf===m.s+m.a && !f.hitIds.length)
      w.ev("stompfloor",{id:f.id,x:f.x+17*f.face,y:f.y,room:f.room});
    if(m.kinetic==='barrage'&&!throwing&&m.hit.some(h=>h.pulse>0&&h.f0===f.sf))w.ev("swing",{id:f.id,x:f.x,y:f.y,room:f.room,lvl:1,move:f.move,char:f.char});
    const blitz=blitzMove(f);
    if(blitz||m.kinetic==='impulse'&&!throwing&&f.sf>=m.s&&f.sf<m.s+m.a){if(!f.grounded)gravity(f,P);}
    else {
    if (m.motion) for (const [a, b, v] of m.motion) if (f.sf >= a && f.sf < b) f.vx = f.face * v;
    // Authored aerial attack motion; fixed velocity, never target tracking.
    if (m.airLift && f.sf === 1 && !f.grounded) f.vy = Math.min(f.vy, m.airLift);
    if (m.hop && f.sf === 2 && f.grounded) { f.vy = m.hop; f.grounded = false; f.ground = null; }
    if (m.dive && f.sf >= m.s && f.sf < m.s + m.a && !f.grounded) { f.vx = f.face * m.dive[0]; f.vy = m.dive[1]; }
    if (f.grounded) { if (!m.motion || !m.motion.some(([a, b]) => f.sf >= a && f.sf < b)) f.vx = approach(f.vx, 0, 0.7); }
    else if (!m.dive || f.sf < m.s || f.sf >= m.s + m.a) { airDrift(f, P); gravity(f, P); }
    }
    // cancels (hit-confirm; block allows chains but not jump/dash cancels)
    if (f.hitAny && f.sf >= m.s && !(f.blocked && m.endOnBlock)) {
      const lvl=m.lvl, route=P.pursuitRoute, step=route?.indexOf(f.move)??-1;
      if(!blitz&&step>=0 && step+1<route.length && !f.blocked && has(f,"light") && !(f.held&U.NO_AUTO) &&
         !(dirOf(f,"light")&B.down) && !["heavy","medium","dash","jump"].some(b=>has(f,b)) &&
         f.sf<=m.s+m.a+9 && f.chain.length===step+1){
        const target=w.fighter(f.confirmId);
        if(target && alive(target) && target.room===f.room && (!step || !f.grounded)){
          const next=route[step+1],ticks=P.moves[next].s+1;use(f,"light");
          // One physical impulse on confirmation; the opponent remains independently simulated.
          f.vx=clamp(target.vx+(target.x-f.x-f.face*28)/ticks,-8,8);
          f.vy=clamp(target.vy+(target.y-f.y)/ticks,-15,8);
          if(!step){f.grounded=false;f.ground=null;w.ev("jump",{id:f.id,x:f.x,y:f.y,room:f.room});}
          startAttack(w,f,next);f.chain.push(next);return;
        }
      }
      for (const [btn, L, l2] of [["heavy", "H", 3], ["medium", "M", 2], ["light", "L", 1]]) {
        if (!has(f, btn)) continue;
        const d = dirOf(f, btn);
        const route = autoRouteFor(P,f,L);
        // Only a fresh neutral press on a confirmed hit, in an uninterrupted matching chain.
        // Blocked contacts, throws and directional overrides cannot advance auto chains.
        const pos = route ? route.indexOf(f.move) : -1;
        if ((!blitz||m.kinetic) && (!m.kinetic||f.sf>=m.s+m.a) && !(f.held & U.NO_AUTO) && !d && !f.blocked && pos >= 0 && pos + 1 < route.length &&
            f.chain.length === pos + 1 && f.chain.every((v,i) => v === route[i]) && f.sf < m.s + m.a + 7) {
          use(f, btn); const keep = f.chain.slice(); startAttack(w, f, route[pos+1]); f.chain = keep.concat(f.move); return;
        }
        const prevFace=f.face, id = pickMove(f, L), nextFace=f.face, nm = P.moves[id];
        f.face=prevFace; // rejected cancel must not turn the current attack
        if (!nm || f.chain.includes(id) || f.chain.length >= 5 || !!nm.air !== !f.grounded) continue;
        const rb = l2 < lvl && !f.chainRB && !f.blocked;
        if (l2 > lvl || rb || (l2 === lvl && l2 === 1 && f.chain.length < 2 && id !== f.move)) {
          use(f, btn); f.face=nextFace; if (rb) f.chainRB = true;
          const keep = f.chain.slice(); startAttack(w, f, id); f.chain = keep.concat(id); return;
        }
      }
      if (!f.blocked) {
        if(!f.grounded && has(f,"down") && !["heavy","medium","light"].some(b=>has(f,b))){
          use(f,"down");if(!P.momentum||!f.woodFastFallUsed){f.fastFall=true;f.vy=Math.max(1,f.vy);if(P.momentum)f.woodFastFallUsed=true;}setState(f,"air");return;
        }
        if (f.grounded && (lvl >= 2 || m.jumpCancel) && has(f, "jump")) {
          use(f, "jump"); f.vy = m.jumpCancel ? P.jump * 1.08 : P.jump; f.grounded = false; f.ground = null; f.jumps = P.airJumps; f.y -= 1;
          f.coyote=0;const h=horiz(f);if(h)f.vx=approach(f.vx,h*P.run,3.4); setState(f, "air"); w.ev("jump", { id: f.id, x: f.x, y: f.y, room: f.room }); return;
        }
        if (!f.grounded && !f.carry && f.banner<0 && P.dashCancel && has(f,"dash") && f.airDash>0) { use(f, "dash"); startAirDash(w, f, P, false); return; }
        if (!f.grounded && has(f, "jump") && f.jumps > 0 && lvl >= P.airJumpCancelLevel) { use(f, "jump"); f.jumps--; f.vy = P.airJump; setState(f, "air"); w.ev("jump2", { id: f.id, x: f.x, y: f.y, room: f.room }); return; }
      }
      if (!f.blocked && has(f, "ability") && held(f, "ability")) { use(f, "ability"); if (tryAbility(w, f, P)) return; }
      if (has(f, "special")) { f.spDir = dirOf(f, "special"); use(f, "special"); const r = trySpecial(w, f, P); f.spDir = undefined; if (r) return; }
    }
    if (f.sf >= total) { f.crouch = f.grounded && held(f, "down"); stand(f); }
  }
  function land(w, f, speed) {
    if(prof(f).momentum){f.woodFall=null;f.woodFastFallUsed=false;f.woodMotionKind=null;f.woodMotionAge=0;}
    if(f.bodyThrow){bodyImpact(w,f,speed);if(!alive(f))return;const ally=f.bodyThrow.ally;f.bodyThrow=null;if(ally){f.vy=0;f.lag=2;setState(f,'land');return;}}
    const stable=!f.ground?.mass || f.ground.grounded && !f.ground.armed && !f.ground.carrier;
    if(stable){f.jumps=prof(f).airJumps;f.airDash=prof(f).airDashes;f.lassoUsed=false;f.wallSpent=0;f.woodUsed=false;}
    f.fastFall=false;f.jumpCut=false;f.landSpeed=speed;
    const P = prof(f);
    // Landing before the release converts to the original grounded toss, never a free ground jump.
    if (f.state === "led" && f.sf < FT.ledTiming(f,P).s) f.ledAir = false;
    if (f.state === "hit" || f.state === "tumble") {
      if(tech(w,f,0))return;
      if (f.gbFlag && speed > 6 && !f.combo.gb) {
        f.combo.gb = true; f.gbFlag = false; f.vy = -speed * 0.62; f.grounded = false; f.hs += 10;
        w.ev("groundbounce", { id: f.id, x: f.x, y: f.y, room: f.room }); return;
      }
      if (f.state === "tumble" || f.kd || f.trip || speed > 9) {
        setState(f, "down"); f.otgSpent = false; f.inv = 999; f.vx *= 0.4; f.kd = false; f.trip = false;
        w.ev("knockdown", { id: f.id, x: f.x, y: f.y, room: f.room, power: speed }); return;
      }
      f.vy = 0; return;
    }
    if (f.state === "attack") {
      const m = P.moves[f.move];
      if (m.air) { f.lag = (m.land || 6) + (f.sf>=m.s+m.a?whiffRecovery(f,m):0); setState(f, "land"); f.vx*=P.legacy?.5:P.retention; w.ev("land", { id: f.id, x: f.x, y: f.y, room: f.room, power: speed }); }
      return;
    }
    if (["air","airdash","adodge","recover","escape","lasso","wallslide","vault","mantle"].includes(f.state)) {
      if(f.state==="lasso")return;
      if(f.state==="air" && speed>9 && has(f,"guard") && horiz(f)){use(f,"guard");f.face=horiz(f);f.vx=f.face*Math.max(5,Math.abs(f.vx));f.crouch=true;setState(f,"landroll");return;}
      f.lag = f.state === "adodge" ? 8 : 2; setState(f, "land");
      if (speed > 4) w.ev("land", { id: f.id, x: f.x, y: f.y, room: f.room, power: speed });
    }
    if (f.state === "ko") { f.vx *= 0.5; }
  }
  function tech(w,f,side) {
    if (!has(f,"guard") || !HIT_STATES.has(f.state) || f.techLock>0) return false;
    use(f,"guard"); f.techLock=18; f.inv=9; f.hs=0; f.wbFlag=f.gbFlag=f.kd=f.trip=false;
    f.combo.hits=0; f.combo.used={}; f.combo.grav=1;
    if (side) { f.vx=-side*5.8; f.vy=-5; f.grounded=false; setState(f,"recover"); }
    else { f.vx=horiz(f)*5.5; f.vy=0; f.face=horiz(f)||f.face; f.crouch=true; setState(f,"landroll"); }
    w.ev("tech",{id:f.id,x:f.x,y:f.y,room:f.room}); return true;
  }
  function grabEdge(w,f,s,side) {
    const top=s.y0, edge=side>0?s.x0:s.x1;
    if (f.y-top<15 || f.y-top>f.h*.85 || f.vy < -2 || f.wallLock) return false;
    if (w.blockers(f,edge+side*5-f.w/2,top-f.h,edge+side*5+f.w/2,top-1,[]).length) return false;
    f.ledge={edge,top,side,prop:s.type==="prop"?s.ref.id:0};
    f.wallSide=side; f.face=side; f.vx=f.vy=0; f.fastFall=false; f.coyote=0;
    setState(f,"ledge"); return true;
  }
  function traversalContact(w,f,s,side,speed) {
    const P=prof(f);
    if (P.legacy || !side || f.carry || s.type==="door" || s.type==="break") return false;
    if (f.grounded && ["stand","dash","squat"].includes(f.state) && s.type==="prop" &&
        s.ref.grounded && !s.ref.armed && speed>2.4 && f.y-s.y0<=P.vaultHeight &&
        (held(f,"up") || f.state==="squat")) {
      if (w.blockers(f,f.x-f.w/2,s.y0-f.h-4,f.x+f.w/2,f.y-f.h,[]).length) return false;
      f.grounded=false; f.ground=null; f.coyote=0; f.face=side; f.vaultTop=s.y0;
      f.vx=side*Math.max(3,speed*.86); f.vy=-Math.sqrt(2*P.rise*(f.y-s.y0+12));
      f.jumpCut=false; setState(f,"vault"); return true;
    }
    if (f.grounded || !["air","airdash","wallslide"].includes(f.state) || f.wallLock ||
        horiz(f)!==side || (s.type==="prop" && (!s.ref.grounded || s.ref.armed))) return false;
    if (held(f,"up") && grabEdge(w,f,s,side)) return true;
    if (f.vy>=0) {
      f.wallSide=side; f.vx=0; f.fastFall=false; f.vy=Math.min(f.vy,P.wallSpeed);
      if (f.state!=="wallslide") setState(f,"wallslide");
      return true;
    }
    return false;
  }
  function traverse(w,f,P) {
    if (f.state==="slide" || f.state==="landroll") {
      if (!f.grounded) { f.crouch=false; if(f.slideRev&&held(f,"ability")){const phase=f.slideRev;setState(f,"stopwind");f.sf=phase;}else setState(f,"air"); return; }
      const roll=f.state==="landroll";
      if(has(f,"interact")&&held(f,"up")&&(f.carry||f.banner>=0)&&FT.BackgroundDoors.voluntary(w,f)){use(f,"interact");return;}
      if(f.carry?.type==="fighter"&&(has(f,"interact")||has(f,"grab"))){use(f,"interact");use(f,"grab");tossAlly(w,f);return;}
      if(!roll&&P.powers!==false){
        if(f.slideRev && !held(f,"ability")){if(f.stopCharge<P.stop.minCharge)f.stopCharge=0;f.slideRev=0;use(f,"ability");}
        if(!f.slideRev&&has(f,"ability")){use(f,"ability");if(held(f,"ability")&&f.stopCharge<P.stop.minCharge&&!w.stops.some(s=>s.owner===f.id)){f.stopCharge=0;f.slideRev=1;w.ev("stopwind",{id:f.id,x:f.x,y:f.y-24,room:f.room});}}
        if(f.slideRev){f.slideRev++;f.stopCharge=Math.min(P.stop.frames,f.stopCharge+P.stop.revRate);}
      }
      const clear=!w.blockers({...f,state:"stand"},f.x-f.w/2,f.y-f.h+1,f.x+f.w/2,f.y-2,[]).length;
      if (clear && has(f,"jump")) { use(f,"jump"); f.crouch=false; setState(f,"squat"); return; }
      if(roll){
        if(clear && (f.sf>=12 || Math.abs(f.vx)<.65)){stand(f);return;}
        f.vx=approach(f.vx,clear?0:(horiz(f)||f.face)*2.5,.18);return;
      }
      const h=horiz(f), dir=sign(f.vx)||f.face, grade=slideGrade(f)*dir;
      const downhill=grade>.025, uphill=grade<-.025;
      // Holding down continues a slide, not a drop-through. Releasing down or
      // braking against travel exits safely, and a stopped slide never boosts itself.
      // No fixed timeout: landing speed may keep a flat slide active past 48 ticks.
      f.prefV=1;
      if(clear && (!held(f,"down") || Math.abs(f.vx)<.65)){
        if(f.slideRev&&held(f,"ability")){const phase=f.slideRev;setState(f,"stopwind");f.sf=phase;f.crouch=false;}else stand(f);return;}
      if(P.momentum&&Math.abs(f.vx)>P.dash.speed){
        if(clear&&has(f,'jump')){use(f,'jump');f.crouch=false;setState(f,'squat');return;}
        // The slide expresses existing momentum; neither slope caps nor drag
        // consume it. Structural impacts still end the chain in onWall.
        if(f.sf%6===0)w.ev('skid',{id:f.id,x:f.x,y:f.y,room:f.room,dir});return;
      }
      if(h && h!==dir){f.vx=approach(f.vx,0,Math.max(.65,P.reverse));return;}
      const cap=P.dash.speed*1.45*carryMul(f);
      if(downhill){
        f.vx=dir*Math.min(cap,Math.abs(f.vx)+Math.min(.65,grade*.8));
      }else{
        const friction=(uphill?.30+Math.min(.55,-grade*.65):.065)*(w.spillAt(f)?.35:1);
        f.vx=approach(f.vx,clear?0:dir*2.5,friction);
      }
      // Sliding remains vulnerable, no damage or invulnerability; the low
      // collision profile and conserved speed are the reward.
      if(f.sf%6===0 && Math.abs(f.vx)>2)w.ev("skid",{id:f.id,x:f.x,y:f.y,room:f.room,dir});
      return;
    }
    if (f.state==="vault") {
      f.vy+=P.rise;
      if (f.y<f.vaultTop-2 || f.sf>14) setState(f,"air");
      else if (f.sf>1) f.vx=f.face*Math.max(Math.abs(f.vx),4);
      return;
    }
    if (f.state==="wallslide") {
      const side=f.wallSide,x=f.x+side*(f.w/2+1);
      if (has(f,"jump") && !f.wallSpent) {
        use(f,"jump"); f.wallSpent=1; f.wallLock=12; f.face=-side; f.vx=-side*P.wallKick; f.vy=P.airJump;
        f.jumpCut=false; setState(f,"air"); w.ev("wallkick",{id:f.id,x:f.x,y:f.y,room:f.room}); return;
      }
      if (horiz(f)!==side || !w.blockers(f,x-1,f.y-f.h+6,x+1,f.y-3,[]).length || actCommon(w,f,P)) {
        if(f.state==="wallslide") setState(f,"air"); return;
      }
      f.vx=side*.2; f.vy=Math.min(f.vy+P.gravity,P.wallSpeed); return;
    }
    const edge=f.ledge, prop=edge?.prop?w.prop(edge.prop):null;
    if (!edge || (edge.prop && (!prop || prop.carrier || !prop.grounded || prop.armed)) ||
        held(f,"down") || horiz(f)===-edge.side) {
      f.wallLock=9; f.ledge=null; setState(f,"air"); return;
    }
    if (prop) { edge.edge=prop.x-edge.side*prop.w/2; edge.top=prop.y-prop.h; }
    if (f.state==="ledge") {
      f.x=edge.edge-edge.side*f.w/2; f.vx=f.vy=0;
      if (has(f,"jump")) { use(f,"jump"); f.vy=-8; f.wallLock=10; f.ledge=null; setState(f,"air"); return; }
      if (held(f,"up") && f.sf>=3) setState(f,"mantle"); return;
    }
    if (f.sf>24) { f.wallLock=10; setState(f,"air"); return; }
    if (f.y>edge.top-1) { f.vx=0; f.vy=-Math.min(5.5,f.y-edge.top+1); }
    else { f.vx=edge.side*4; f.vy=0;
      if ((f.x-edge.edge)*edge.side>=3) { f.vy=1.5; f.ledge=null; setState(f,"air"); }
    }
  }

  function wall(w, f, s, dx, speed) {
    if(f.bodyThrow){bodyImpact(w,f,speed);if(!alive(f))return;}
    if(prof(f).momentum&&f.woodChain){woodBreakBeat(f);if(speed>13){woodEvent(w,f,'woodcrash',{power:speed,x:f.x+sign(dx)*f.w/2,y:f.y-f.h/2});f.woodFlow=0;}}
    if(inHitstun(f) && tech(w,f,sign(dx)))return;
    if (inHitstun(f) && f.wbFlag && speed > 6 && !f.combo.wb) {
      f.combo.wb = true; f.wbFlag = false; f.vx = -sign(dx) * speed * 0.5; f.vy = Math.min(f.vy, -6); f.hs += 14;
      w.ev("wallbounce", { id: f.id, x: f.x + sign(dx) * f.w / 2, y: f.y - 40, room: f.room, power: speed });
      return;
    }
    if (inHitstun(f) && speed > 8) { f.vx = -sign(dx) * speed * 0.2; w.ev("thud", { x: f.x + sign(dx) * f.w / 2, y: f.y - 40, room: f.room, mat: s.ref?.mat || "brick" }); return; }
    
    if(traversalContact(w,f,s,sign(dx),speed))return;
    f.vx=0;
  }
  // ---------------------------------------------------------------- hitstun
  function doHit(w, f, P) {
    if(f.bodyThrow){if(w.tick>f.bodyThrow.until)f.bodyThrow=null;else if(f.bodyThrow.ally&&f.sf>=f.hs&&['jump','dash','guard','light','medium','heavy','interact'].some(k=>has(f,k))){for(const k of NAMES)use(f,k);f.bodyThrow=null;f.inv=8;setState(f,'recover');f.vy=Math.min(f.vy,-2);return;}}
    if (f.grounded && f.state === "hit") f.vx = approach(f.vx, 0, 0.55);
    else { f.vy = Math.min(f.vy + P.gravity * f.combo.grav, Math.max(P.fall + 2,f.vy)); f.vx *= 0.992; }
    // Combo escape: Shift after three hits (shared cooldown).
    if (has(f, "dash") && f.combo.hits >= 3 && f.escapeCd <= 0) {
      use(f, "dash"); f.escapeCd = 600; f.inv = 22; setState(f, "escape"); f.combo.hits = 0;
      const a = w.fighter(f.lastHitBy), dir = a ? sign(f.x - a.x) || -a.face : -f.face;
      f.vx = dir * 6; f.vy = -5; f.grounded = false;
      for (const o of w.fighters) if (o.team !== f.team && alive(o) && Math.abs(o.x - f.x) < 100 && Math.abs(o.y - f.y) < 100 && !o.frozen) {
        o.vx = sign(o.x - f.x || 1) * 7; if (o.state === "attack") { setState(o, "clash"); o.hs = 12; }
      }
      w.ev("escape", { id: f.id, x: f.x, y: f.y - 40, room: f.room }); return;
    }
    if (f.sf >= f.hs) {
      if (f.state === "tumble" && !f.grounded) {
        if (["jump", "dash", "light", "medium", "heavy", "special", "guard"].some(b => has(f, b))) {
          for (const b of ["jump", "dash", "light", "medium", "heavy", "special", "guard"]) use(f, b);
          setState(f, "recover"); f.inv = 10; f.vx=horiz(f)?horiz(f)*5.8:f.vx*.7;f.vy=vert(f)>0?3:Math.min(f.vy,vert(f)<0?-6:-3); f.combo.hits = 0;
          w.ev("tech", { id: f.id, x: f.x, y: f.y, room: f.room });
        }
        return;
      }
      f.combo.hits = 0; f.combo.used = {}; f.combo.wb = false; f.combo.gb = false; f.combo.grav = 1; f.kd = false; f.trip = false; f.slamOk = false;
      stand(f);
    }
  }
  function doDown(w, f, P) {
    f.vx = approach(f.vx, 0, 0.6);
    if (!f.grounded) f.vy = Math.min(f.vy + P.gravity, P.fall);
    if (f.sf >= 34) {
      const h = horiz(f);
      setState(f, "getup"); f.roll = h; f.inv = 16; f.combo.hits = 0; f.combo.used = {}; f.combo.wb = f.combo.gb = false; f.combo.grav = 1;
    }
  }
  // ---------------------------------------------------------------- grab / carry
  function throwBanner(w,f) {
    const x=horiz(f), y=vert(f);
    if (!w.passBanner(f,{x,y})) return false;
    if (x) f.face=x;
    setState(f,"attack"); f.move=f.grounded?"5L":"jL"; f.sf=2; f.hitAny=false;
    f.chain=["throwbanner",y<0?"up":y>0?"down":"forward"];
    return true;
  }
  function tryGrab(w, f, P) {
    if(f.carry?.type==="cushion"){throwCushion(w,f);return true;}
    if (f.banner >= 0) { const b=w.banners[f.banner]; if (vert(f)>0 && !horiz(f)) w.dropBanner(b,f); else throwBanner(w,f); return true; }
    if (f.carry && f.carry.type === "prop") { throwProp(w, f); return true; }
    if (f.carry && f.carry.type === "fighter") { tossAlly(w, f); return true; }
    setState(f, "grab"); f.grabbed = false;
    w.ev("grabtry", { id: f.id, x: f.x, y: f.y, room: f.room });
    return true;
  }
  // F is the contextual interaction key. When no pickup is available, let it
  // start the same combat grab as I against a reachable nearby opponent.
  function canGrabEnemy(w,f,o) {
    return o!==f && o.room===f.room && o.team!==f.team && alive(o) && !o.heldBy &&
      !["door","climb","down","getup"].includes(o.state) && (!inHitstun(o)||!!o.bodyThrow) && (!(o.inv>0)||!!o.bodyThrow) && !o.spawnInv && (!f.grounded || o.grounded || !!o.bodyThrow) && !(o.grabLockUntil>w.tick) &&
      !segBlocked(w,f.x,f.y-36,o.x,o.y-height(o)/2);
  }
  const enemyGrabReach=f=>f.char==="canary"?26:48;
  function tryNearbyEnemyGrab(w,f,P) {
    if(f.carry||f.banner>=0||f.heldBy)return false;
    const target=w.fighters.filter(o=>canGrabEnemy(w,f,o)&&Math.abs(o.x-f.x)<=enemyGrabReach(f)+o.w/2&&o.y-height(o)<=f.y+2&&o.y>=f.y-74).sort((a,b)=>Math.abs(a.x-f.x)-Math.abs(b.x-f.x))[0];
    if(!target)return false;
    if(Math.abs(target.x-f.x)>1)f.face=sign(target.x-f.x);
    return tryGrab(w,f,P);
  }
  function canCarryAlly(w,f,o) {
    return o!==f && o.room===f.room && o.team===f.team && alive(o) && !o.heldBy && !o.netTrap &&
      !["door","climb","hold","netted"].includes(o.state) && (!inHitstun(o)||o.frozen||!!o.bodyThrow) && !(o.grabLockUntil>w.tick) &&
      !segBlocked(w,f.x,f.y-36,o.x,o.y-height(o)/2);
  }
  function carryAlly(w,f,o) {
    if(o.carry || (o.banner>=0&&o.team!==f.team)) dropCarry(w,o);
    f.carry={type:"fighter",id:o.id,mass:o.mass}; o.heldBy=f.id;
    o.carryLift={x:(o.x-f.x)*f.face,y:o.y-f.y,age:0};o.carryMash=0;o.carryInput=o.held||0;
    o.bodyThrow=null;setState(o,"carried");o.door=null;o.ground=null;o.grounded=false;o.coyote=0;o.hitstop=0;
    w.ev(o.team===f.team?"lift":"grab",{id:f.id,x:o.x,y:o.y-40,room:f.room});stand(f);
  }
  function doGrab(w, f, P) {
    if (f.grounded) f.vx = approach(f.vx, 0, 0.8); else { airDrift(f, P); gravity(f, P); }
    // Faster reach applies only to friendly/environmental targets. An enemy or
    // objective in the normal priority slot must wait for the original grab window.
    const early=FT.inPersonalTime(w,f)&&f.sf>=Math.ceil(4/FT.setupRates.propPickup)&&f.sf<4;
    if ((early || f.sf >= 4 && f.sf <= 7) && !f.grabbed) {
      const x0 = f.face > 0 ? f.x + 4 : f.x - 48, x1 = f.face > 0 ? f.x + 48 : f.x - 4, y0 = f.y - 74, y1 = f.y + 2;
      const bannerBox={x0:x0-6,x1:x1+6,y0,y1};
      if (early ? w.banners.some(b=>w.canGrabBanner(f,b,bannerBox)) : w.grabBanner(f,bannerBox)) {
        if(!early){f.grabbed=true;stand(f);}return;
      }
      let best = null, bd = 1e9;
      for (const o of w.fighters) {
        if (o === f || o.room!==f.room || !alive(o) || o.heldBy || o.state === "door" || o.state === "climb") continue;
        if (o.x + o.w / 2 < x0 || o.x - o.w / 2 > x1 || o.y - height(o) > y1 || o.y < y0) continue;
        const foe = o.team !== f.team;
        if (foe && (Math.abs(o.x-f.x)>enemyGrabReach(f)+o.w/2 || !canGrabEnemy(w,f,o))) continue;
        if (!foe && !canCarryAlly(w,f,o)) continue;
        const d = Math.abs(o.x - f.x) + (foe ? 0 : 20);
        if (d < bd) { bd = d; best = o; }
      }
      if (best) {
        if(early && (best.team!==f.team || f.sf<Math.ceil(4/FT.setupRates.allyPickup)))return;
        f.grabbed = true;
        carryAlly(w,f,best);
        return;
      }
      if (f.banner < 0) {
        let bp = null; bd = 1e9;
        for (const p of w.props) {
          if(p.kind==="stickyNote")continue;
          if (!canPickupProp(w,f,p) || !pickupReachable(w,f,p)) continue;
          if (p.x + p.w / 2 < x0 - 6 || p.x - p.w / 2 > x1 + 6 || p.y - p.h > y1 || p.y < y0) continue;
          const d = Math.abs(p.x - f.x); if (d < bd) { bd = d; bp = p; }
        }
        if (bp) {
          f.grabbed = true; pickupProp(w,f,bp);
          stand(f); return;
        }
      }
    }
    if (f.sf >= (f.char==="canary"?31:26)) stand(f);
  }
  // F resolves held items, nearby combat grabs, reachable pickups, then room entry.
  // I retains its original directional combat grab route.
  // Recover owned, settled deployables without deleting a platform under a rider.
  function canRecoverGear(w,f,p) {
    return (p.kind==="springboard"&&p.variant!=="recovery"||p.kind==="scooter")&&p.kitOwner===f.id&&!p.dead&&p.room===f.room&&!p.frozen&&!p.carrier&&p.grounded&&Math.abs(p.vx)<.5&&Math.abs(p.av)<.04&&Math.abs(p.x-f.x)<65&&Math.abs(p.y-f.y)<24&&!w.fighters.some(q=>q.ground===p)&&!w.props.some(q=>q.ground===p)&&!w.banners.some(q=>q.ground===p)&&!segBlocked(w,f.x,f.y-f.h/2,p.x,p.y-p.h/2,p);
  }
  function recoverGear(w,f,p) {if(!canRecoverGear(w,f,p))return false;p.dead=true;woodEvent(w,f,"woodretrieve",{propId:p.id});return true;}
  function canPickupProp(w,f,p) {
    if(!w||!f||!p)return false;
    if(p.kind==="springboard"||p.kind==="scooter")return canRecoverGear(w,f,p);
    return !!(p.lift && !p.carrier && !p.dead && p.kind!=="led" && p.kind!=="debris" && (p.kind!=="trombone" || (p.instrumentOwner===f.id && (f.tromb===p.id||p.note&&!p.note.recall))));
  }
  function pickupReachable(w,f,p) {
    return p.room===f.room && !segBlocked(w,f.x,f.y-36,clamp(f.x,p.x-p.w/2,p.x+p.w/2),clamp(f.y-36,p.y-p.h+1,p.y-1));
  }
  function pickupProp(w,f,p) {
    if (!canPickupProp(w,f,p) || !pickupReachable(w,f,p)) return false;
    if(p.kind==="springboard"||p.kind==="scooter")return recoverGear(w,f,p);
    if (p.kind === "trombone") {
      if(p.note){const pair=p.note;for(const id of [pair.a,pair.b]){const t=w.prop(id);if(t)t.dead=true;}}
      p.dead=true; p.slideRequest=0; f.tromb=0;
      w.ev("retrieve",{id:f.id,x:f.x,y:f.y-40,room:f.room}); return true;
    }
    if(f.char==="dummy"&&!p.frozen)woodCaptureContact(w,f,p);
    f.carry = { type: "prop", id: p.id, mass: p.mass };
    p.pickupLift = true;
    p.carrier = f.id; p.armed = 0; p.vx = p.vy = 0; p.av = 0; p.ang = 0; p.grounded = false; p.personal = 0; p.ground=null; delete p.tipTarget;
    { const size=FT.propSize(p.kind,0,p.ext,true);p.y+=(size.h-p.h)/2;Object.assign(p,size); }
    w.ev("pickupprop", { id: f.id, x: p.x, y: p.y, room: f.room, kind: p.kind }); return true;
  }
  function tryPickup(w,f) {
    if (f.carry || f.banner >= 0 || f.heldBy) return false;
    // Remove the charge before attempting to lift the person or furniture it is attached to.
    for(const c of (w.cushions||[]).slice().sort((a,b)=>Math.hypot(a.x-f.x,a.y-(f.y-36))-Math.hypot(b.x-f.x,b.y-(f.y-36))))if(w.takeCushion(f,c)){stand(f);return true;}
    const box={x0:f.x-54,x1:f.x+54,y0:f.y-74,y1:f.y+2};
    const reachable=p=>p.x+p.w/2>=box.x0 && p.x-p.w/2<=box.x1 && p.y-p.h<=box.y1 && p.y>=box.y0 && pickupReachable(w,f,p);
    const options=[];
    for(const b of w.banners) if(w.canGrabBanner(f,b,box)&&reachable(b)) options.push({p:b,banner:true});
    for(const p of w.props) if(canPickupProp(w,f,p)&&reachable(p)) options.push({p,banner:false});
    options.sort((a,b)=>Math.hypot(a.p.x-f.x,a.p.y-f.y)-Math.hypot(b.p.x-f.x,b.p.y-f.y));
    const best=options[0];
    if(!best){
      const ally=w.fighters.filter(o=>canCarryAlly(w,f,o) && o.x+o.w/2>=box.x0 && o.x-o.w/2<=box.x1 && o.y-height(o)<=box.y1 && o.y>=box.y0).sort((a,b)=>Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(b.x-f.x,b.y-f.y))[0];
      if(!ally)return false;
      if(Math.abs(ally.x-f.x)>1)f.face=sign(ally.x-f.x);
      carryAlly(w,f,ally);return true;
    }
    // Keep the usual directional carry orientation and exact object identity.
    if(Math.abs(best.p.x-f.x)>1) f.face=sign(best.p.x-f.x);
    if(best.banner) { const p=best.p; if(!w.grabBanner(f,{x0:p.x,x1:p.x,y0:p.y-p.h/2,y1:p.y-p.h/2}))return false; }
    else if(!pickupProp(w,f,best.p))return false;
    stand(f);return true;
  }
  // Read-only mirror of the interact path (carry/enemy grab/pickup/door), in the same precedence, for world-attached prompts.
  // Never mutates state. Returns {type,x,y,w,h,label} or null; the prompt must agree with what pressing interact will really do.
  function interactCandidate(w,f) {
    if(!w||!f||!alive(f)||f.frozen||f.heldBy||f.hitstop>0||f.state==="door"||f.state==="climb"||f.state==="netted") return null;
    if(f.carry||f.banner>=0) { return {type:"throw",x:f.x,y:f.y-height(f),w:20,h:20,label:"THROW"}; }
    const P=FT.fighters[f.char];
    const enemy=w.fighters.some(o=>canGrabEnemy(w,f,o)&&Math.abs(o.x-f.x)<=enemyGrabReach(f)+o.w/2&&o.y-height(o)<=f.y+2&&o.y>=f.y-74);
    if(enemy) return {type:"grab",x:f.x,y:f.y-40,w:20,h:20,label:"GRAB"};
    if((w.cushions||[]).some(c=>c.owner===f.id&&!c.spent&&!c.carrier&&Math.hypot(c.x-f.x,c.y-(f.y-36))<40)) { /* takeCushion decides; keep silent rather than guess */ }
    const box={x0:f.x-54,x1:f.x+54,y0:f.y-74,y1:f.y+2};
    const reachable=p=>p.x+p.w/2>=box.x0 && p.x-p.w/2<=box.x1 && p.y-p.h<=box.y1 && p.y>=box.y0 && pickupReachable(w,f,p);
    const options=[];
    for(const b of w.banners) if(w.canGrabBanner(f,b,box)&&reachable(b)) options.push({p:b,label:"FLAG"});
    for(const p of w.props) if(canPickupProp(w,f,p)&&reachable(p)) options.push({p,label:p.kind==="springboard"||p.kind==="scooter"?"RECOVER":p.kind==="trombone"?"RETRIEVE":"LIFT"});
    options.sort((a,b)=>Math.hypot(a.p.x-f.x,a.p.y-f.y)-Math.hypot(b.p.x-f.x,b.p.y-f.y));
    const best=options[0];
    if(best) return {type:"pickup",id:best.p.id,x:best.p.x,y:best.p.y-best.p.h/2,w:best.p.w,h:best.p.h,label:best.label};
    const ally=w.fighters.filter(o=>canCarryAlly(w,f,o) && o.x+o.w/2>=box.x0 && o.x-o.w/2<=box.x1 && o.y-height(o)<=box.y1 && o.y>=box.y0).sort((a,b)=>Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(b.x-f.x,b.y-f.y))[0];
    if(ally) return {type:"ally",id:ally.id,x:ally.x,y:ally.y-height(ally)/2,w:ally.w,h:height(ally),label:"CARRY"};
    if(f.grounded&&f.state==="stand"&&FT.BackgroundDoors&&!FT.campus.track){
      const link=FT.BackgroundDoors.near(w,f);
      if(link&&!f.bgRequest&&w.tick>=(f.bgLock||0)&&!w.roomLocked(f.room)) return {type:"door",x:link.a.x,y:link.a.y-48,w:link.d.width,h:96,label:"DOOR"};
    }
    return null;
  }
  function doHold(w, f, P) {
    if(has(f,"interact")&&held(f,"up")&&FT.BackgroundDoors.voluntary(w,f)){use(f,"interact");return;}
    const o = w.fighter(f.holdId);
    f.holdT++;
    if (!o || o.heldBy !== f.id || o.state !== "grabbed") { stand(f); return; }
    const h = horiz(f);
    f.vx = f.grounded ? approach(f.vx, h * P.run * 0.4, 0.4) : f.vx;
    if (!f.grounded) gravity(f, P);
    if (["light", "medium", "heavy", "grab", "special", "interact"].some(b => has(f, b)) || f.holdT >= 45) {
      for (const b of ["light", "medium", "heavy", "grab", "special", "interact"]) use(f, b);
      const v = vert(f);
      const dir = v < 0 ? "up" : v > 0 ? "down" : h && h !== f.face ? "back" : "forward";
      doThrow(w, f, o, dir);
    }
  }
  function doGrabbed(w, f, P) {
    const h = w.fighter(f.heldBy);
    if (!h || h.state !== "hold" || h.holdId !== f.id) { f.heldBy = 0; stand(f); return; }
    f.x = h.x + h.face * 30; f.y = h.y; f.face = -h.face; f.vx = h.vx; f.vy = 0; f.grounded = h.grounded;
    if (f.techT > 0) {
      f.techT--;
      if (has(f, "grab") || has(f,"interact")) { // throw escape
        use(f, "grab"); use(f,"interact"); f.heldBy = 0; setState(f, "clash"); f.hs = 14; f.vx = h.face * 5;
        setState(h, "clash"); h.hs = 14; h.vx = -h.face * 5;
        w.ev("tech", { id: f.id, x: (f.x + h.x) / 2, y: f.y - 40, room: f.room }); return;
      }
    }
  }
  function doThrow(w, f, o, dir) {
    o.heldBy = 0;
    const T = { forward: [9.6, -3, 8, 24, true], back: [9.2, -3.4, 8, 24, true], up: [0.8, -13.5, 7, 34, false], down: [0.5, -9, 9, 30, false] }[dir];
    if (dir === "back") f.face = -f.face;
    const fake = { dmg: T[2]-(f.char==="canary"?1:0), hs: T[3], bs: 0, kb: [T[0], T[1]], wallbounce: T[4], slam: T[4], launch: dir === "up", throwHit: true };
    o.x = f.x + f.face * 22; o.state = "hit";
    applyHit(w, f, o, fake, 2, "throw-" + dir);
    if(f.char==="dummy"&&alive(o)&&!o.frozen&&dir!=="down")woodBoostThrow(w,f,o);
    if (dir === "down") { o.vy = -9; if(f.char==="dummy"&&alive(o)&&!o.frozen)woodBoostThrow(w,f,o); o.combo.gb = true; w.ev("groundbounce", { id: o.id, x: o.x, y: o.y, room: o.room }); }
    setState(f, "attack"); f.move = "5M"; f.sf = 8 + 4; f.hitAny = true; f.blocked = false; f.chain = ["throw"]; f.throwDir=dir;
    w.ev("throw", { id: f.id, x: f.x, y: f.y - 40, room: f.room, dir, char:f.char });
  }
  const carryKeys=B.left|B.right|B.up|B.down|B.jump|B.dash|B.light|B.medium|B.heavy|B.grab|B.interact|B.guard|B.special;
  function syncCarried(w,f,advance=false) {
    const c=w.fighter(f.heldBy);if(!c||c.carry?.type!=="fighter"||c.carry.id!==f.id||!alive(c))return false;
    const lift=f.carryLift,t=lift?Math.min(1,lift.age/12):1,e=t*t*(3-2*t),x=-5,y=c.state==='slide'?-17:-45;
    f.x=c.x+c.face*(lift?lift.x*(1-e)+x*e:x);f.y=c.y+(lift?lift.y*(1-e)+y*e:y);
    f.room=c.room;f.face=c.face;f.vx=c.vx;f.vy=c.vy;f.grounded=false;f.ground=null;
    if(advance&&lift&&++lift.age>=12)f.carryLift=null;return true;
  }
  function releaseRider(w,c,o,escape=false) {
    c.carry=null;o.heldBy=0;o.carryLift=null;o.carryMash=0;o.grounded=false;o.ground=null;o.coyote=0;o.bodyThrow=null;
    o.x=c.x-c.face*(c.w+o.w)*.5;o.y=c.y;o.room=c.room;o.vx=c.vx*.4-c.face*(escape?4:0);o.vy=escape?-7:-2;
    if(FT.Carry)FT.Carry.clear(w,o,c.x);o.grabLockUntil=w.tick+24;o.inv=escape?12:5;setState(o,'air');
  }
  function doCarried(w,f,P) {
    const c=w.fighter(f.heldBy);
    if(!syncCarried(w,f,true)){f.heldBy=0;f.carryLift=null;setState(f,'air');return;}
    if(FT.inPersonalTime(w,c)&&!FT.inPersonalTime(w,f))return;
    const now=f.held||0,edges=(now&~(f.carryInput||0))&carryKeys;f.carryInput=now;
    const ally=c.team===f.team;
    if(ally&&(edges&(B.jump|B.interact|B.grab))){for(const k of ['jump','interact','grab'])use(f,k);releaseRider(w,c,f,true);w.ev('jump2',{id:f.id,x:f.x,y:f.y,room:f.room});return;}
    if(!ally&&edges){f.carryMash=Math.min(10,(f.carryMash||0)+1);for(const k of NAMES)use(f,k);if(f.carryMash>=10){releaseRider(w,c,f,true);w.ev('tech',{id:f.id,x:f.x,y:f.y-40,room:f.room});}}
  }
  function tossAlly(w,f) {
    const o=w.fighter(f.carry.id);if(!o){f.carry=null;return;}
    const v=vert(f),h=horiz(f);if(v>0&&!h){releaseRider(w,f,o);return;}
    if(h)f.face=h;
    const ally=o.team===f.team,vx=f.vx,vy=f.vy,m=Math.max(1,o.mass),sp=clamp(15/Math.sqrt(m/4),7,15);
    f.carry=null;o.heldBy=0;o.carryLift=null;o.carryMash=0;o.room=f.room;o.grounded=false;o.ground=null;o.coyote=0;o.hitstop=0;
    o.x=f.x+f.face*(f.w+o.w)*.5;o.y=f.y-(f.state==='slide'?8:23);
    if(FT.Carry)FT.Carry.clear(w,o,f.x);
    o.vx=f.face*(v<0?sp*.3:v>0?sp*.7:sp)+vx*(f.char==='dummy'?.78:.45);o.vy=(v<0?-sp*1.05:v>0?sp*.7:-5)+vy*.35;
    if(f.char==='dummy'&&!o.frozen)woodBoostThrow(w,f,o);
    const speed=Math.hypot(o.vx,o.vy);if(speed>60){o.vx*=60/speed;o.vy*=60/speed;}
    f.vx=vx*(f.char==='dummy'?.45:.8);f.vy=vy*.8;
    o.face=f.face;o.lastHitBy=f.id;o.lastHitDir=f.face;o.inv=0;o.combo={hits:0,used:{},wb:false,gb:false,grav:1,dmg:0};
    o.hs=ally?10:24;o.wbFlag=!ally;o.gbFlag=false;o.kd=!ally;o.trip=false;o.slamOk=true;o.slamCd=0;
    o.bodyThrow={owner:f.id,team:f.team,ally,until:w.tick+90,hits:[],impact:false};o.grabLockUntil=w.tick+6;
    setState(o,'tumble');if(prof(o).momentum)woodNewImpulse(o,o.vy);if(!ally&&!FT.inPersonalTime(w,f)){const dmg=Math.min(o.hp,f.char==='canary'?7:8);o.hp-=dmg;f.stats.dmg+=dmg;if(o.hp<=0)ko(w,o,f);}
    setState(f,'attack');f.move=f.grounded?'5L':'jL';f.sf=2;f.hitAny=false;f.hitIds=[];f.chain=['throwally'];f.throwMass=m;f.throwDir=v<0?'up':v>0?'down':'forward';
    w.ev('toss',{id:f.id,x:f.x,y:f.y-60,room:f.room});FT.BackgroundDoors.aimThrow(w,f,o,v);w.computeFrozen();
  }
  function thrownContact(w,o){
    const q=o.bodyThrow;if(!q||o.state!=='tumble'||o.frozen||o.heldBy||!alive(o)||w.tick>q.until)return false;
    const speed=Math.hypot(o.vx,o.vy);if(speed<5)return false;const owner=w.fighter(q.owner);if(!owner)return false;
    for(const d of w.fighters){if(d===o||d.id===q.owner||d.team===q.team||d.heldBy||d.room!==o.room||!alive(d)||d.inv>0||d.spawnInv>0||q.hits.includes(d.id))continue;
      if(Math.abs(d.x-o.x)>(d.w+o.w)*.5||d.y-height(d)>=o.y||o.y-height(o)>=d.y)continue;
      if(segBlocked(w,o.x,o.y-height(o)*.5,d.x,d.y-height(d)*.5))continue;
      q.hits.push(d.id);const dmg=impactDamage(o.mass,speed),dir=sign(o.vx)||sign(d.x-o.x)||1,src={...owner,x:o.x,face:dir,hitIds:[],hitstop:0};
      const hb={dmg,hs:12+dmg,bs:9,kb:[Math.min(14,speed*.65),-4],guard:'mid',slam:speed>10};
      if(guards(d,src,hb)){setState(d,'gstun');d.hs=9;d.vx=dir*3;w.ev('block',{id:d.id,x:d.x,y:d.y-35,room:d.room,lvl:2});}
      else applyHit(w,src,d,hb,2,'thrown-fighter',{x:d.x,y:d.y-35});
      o.vx*=.58;o.vy*=.8;return true;
    }return false;
  }
  function bodyImpact(w,f,speed){const q=f.bodyThrow;if(!q||q.ally||q.impact||speed<7||!alive(f))return;q.impact=true;const dmg=Math.min(f.hp,Math.min(18,impactDamage(f.mass,speed)));f.hp-=dmg;const owner=w.fighter(q.owner);if(owner)owner.stats.dmg+=dmg;w.ev('thud',{id:f.id,x:f.x,y:f.y-30,room:f.room,power:speed});if(f.hp<=0)ko(w,f,owner);}
  function throwProp(w, f) {
    const p = w.prop(f.carry.id); f.carry = null;
    if (!p) return;
    p.carrier = 0;
    const v = vert(f), h = horiz(f);
    if (h) f.face = h;
    const sp = clamp(15 / Math.sqrt(p.mass / 3), 5, 15);
    p.vx = f.face * (v < 0 ? sp * 0.3 : v > 0 ? sp * 0.6 : sp) + (f.char==="dummy"?0:f.vx * 0.4);
    p.vy = v < 0 ? -sp * 0.95 : v > 0 ? (f.grounded ? -2 : sp * 0.7) : -3.2;
    if(f.char==="dummy"&&!p.frozen)woodBoostThrow(w,f,p);
    p.x = f.x + f.face * (f.w / 2 + p.w / 2 - 6); p.y = f.y - 46 + p.h / 2;
    {const size=FT.propSize(p.kind,p.ang,p.ext);p.y+=(size.h-p.h)/2;Object.assign(p,size);}
    if (FT.Carry) { FT.Carry.release(p); FT.Carry.clear(w, p, f.x); }
    p.av = f.face * (0.18 + 0.4 / Math.max(1, p.mass / 3));
    p.owner = f.id; p.team = f.team; p.armed = 90; p.grounded = false; p.hitT = {};
    markPersonal(w, f, p);
    setState(f, "attack"); f.move = "5L"; f.sf = 2; f.hitAny = false; f.chain = ["throwprop"]; f.throwMass=p.mass; f.throwDir=v<0?"up":v>0?"down":"forward"; f.hitIds=[];
    w.ev("throwprop", { id: f.id, x: f.x, y: f.y - 50, room: f.room, kind: p.kind, mass: p.mass, dir:f.throwDir });
    FT.BackgroundDoors.aimThrow(w,f,p,v);
  }
  function throwCushion(w,f){
    const v=vert(f),h=horiz(f),c=w.cushions.find(q=>q.id===f.carry?.id);if(!w.releaseCushion(f,true,v,h))return;
    FT.BackgroundDoors.aimThrow(w,f,c,v);
    setState(f,"attack");f.move=f.grounded?"5L":"jL";f.sf=2;f.hitAny=false;f.chain=["throwprop"];f.throwMass=1;f.throwDir=v<0?"up":v>0?"down":"forward";f.hitIds=[];
    w.ev("throwprop",{id:f.id,x:f.x,y:f.y-43,room:f.room,kind:"cushion",mass:1,dir:f.throwDir});
  }
  function dropCarry(w, f) {
    if (f.banner >= 0) { const b=w.banners[f.banner]; if (b?.carrier===f.id) w.dropBanner(b,f); }
    if (!f.carry) return;
    if(f.carry.type==="cushion"){w.releaseCushion(f,false);f.carry=null;return;}
    if (f.carry.type === "prop") { const p = w.prop(f.carry.id); if (p) { p.carrier = 0; p.vx = f.vx * 0.5; p.vy = -2; p.grounded = false; p.ground=null; {const size=FT.propSize(p.kind,p.ang,p.ext);p.y+=(size.h-p.h)/2;Object.assign(p,size);} if (FT.Carry) { FT.Carry.release(p); FT.Carry.clear(w, p, f.x); } } }
    else { const o = w.fighter(f.carry.id); if (o) releaseRider(w,f,o); }
    f.carry = null;
  }
  // Objects Canary releases during her own stop move briefly in her personal time, then freeze.
  // They share a one-hit token with the stop so a stack of prepared objects cannot all land.
  function markPersonal(w, f, p) {
    const s = w.stops.find(s => s.owner === f.id);
    if (s) { p.personal = prof(f).stop.personal; p.token = s.token; }
  }
  // ---------------------------------------------------------------- doors / ladders / switches
  function tryDoor(w, f) {
    if (!f.grounded) return false;
    let best = null, bd = 1e9;
    for (const d of C.doors) {
      if(w.doorState(d).state==="broken")continue;
      if (f.y > d.y1 + 8 || f.y < d.y1 - 64) continue; // standing on a crate or cart against the door still reaches the opening
      const cx = (d.x0 + d.x1) / 2, dist = Math.abs(f.x - cx);
      if (dist > 66 || dist >= bd) continue;
      if (f.doorLock > 0 && f.doorLockId === d.id) continue;
      best = d; bd = dist;
    }
    if (!best) return false;
    const cx = (best.x0 + best.x1) / 2, side = f.x < cx ? 1 : -1;
    if (w.doorBlocked(best, side) || FT.doorRule(best, "locked")) { w.ev("blocked", { id: f.id, x: cx, y: best.y1 - 60, room: f.room, locked: !!FT.doorRule(best, "locked") }); return true; }
    setState(f, "door"); f.door = { id: best.id, side, from: f.x, to: side > 0 ? best.x1 + f.w / 2 + 8 : best.x0 - f.w / 2 - 8 };
    f.face = side; f.vx = 0;
    w.openDoor(best, f);
    return true;
  }
  function dropCarryIfFighter(w, f) { if (f.carry && f.carry.type === "fighter") dropCarry(w, f); }
  function doDoor(w, f, P, prevSF) {
    const d = f.door && C.doors[f.door.id];
    if (!d) { stand(f); return; }
    if (f.sf < 7) { f.x = approach(f.x, f.door.side > 0 ? d.x0 - f.w / 2 + 2 : d.x1 + f.w / 2 - 2, 2); return; }
    if (prevSF < 7 && f.sf >= 7) { if (w.doorBlocked(d, f.door.side)) { stand(f); return; } w.openDoor(d, f); f.inv = Math.max(f.inv, FT.inPersonalTime(w,f)?2:8); }
    const t = clamp((f.sf - 7) / 7, 0, 1);
    f.x = f.door.from + (f.door.to - f.door.from) * t; f.y += (d.y1 - f.y) * t;
    if (f.sf >= 14) {
      f.x = f.door.to; f.y = d.y1; f.grounded = true; f.ground = null; f.doorLock = 30; f.doorLockId = d.id; f.vx = f.door.side * 2.2; f.door = null;
      f.room = w.roomAt(f.x, f.y - 30); setState(f, "stand");
      w.ev("arrive", { id: f.id, x: f.x, y: f.y, room: f.room });
    }
  }
  function tryLadder(w, f, dir) {
    if (f.carry && f.carry.type === "fighter") return false;
    if(f.climbLock>0)return false;
    for(let i=0;i<w.climbs.length;i++){
      const l=w.climbs[i];
      const cx = (l.x0 + l.x1) / 2;
      if (Math.abs(f.x - cx) > FT.climbRule(l, "reach")) continue;
      if (dir < 0 && f.y > l.y0 + 12 && f.y <= l.y1 + 4) { start(); return true; }
      if (dir > 0 && f.grounded && Math.abs(f.y - (l.y0 + 4)) < 14) { f.y = l.y0 + 14; start(); return true; }
      function start() { setState(f, "climb"); f.ladder = i; f.x = cx; f.vx = 0; f.vy = 0; f.grounded = false; f.ground=null;f.coyote=0; }
    }
    return false;
  }
  function doClimb(w, f, P) {
    if (f.netClimb) { doNetClimb(w,f,P); return; }
    const l=w.climbs[f.ladder];
    if (!l) { stand(f); return; }
    const v = vert(f);
    f.vy=v*P.climbSpeed*FT.climbRule(l,"speed"); f.vx = 0;
    if (has(f, "jump")) { use(f, "jump"); setState(f, "air"); f.climbLock=10;f.vy=-FT.climbRule(l,"jumpUp");f.vx=horiz(f)*FT.climbRule(l,"jumpSide"); return; }
    if (f.banner >= 0 && (has(f,"pass") || has(f,"grab"))) { const drop=has(f,"grab") && v>0; use(f,"pass"); use(f,"grab"); if(drop) w.dropBanner(w.banners[f.banner],f); else w.passBanner(f,{x:horiz(f),y:v}); }
    if (actCommonAir(w, f, P)) { return; }
    const ny = f.y + f.vy;
    if (ny <= l.y0 + 4 && v < 0) {
      const cx = (l.x0 + l.x1) / 2;
      for (const dx of [0, f.face * 40, -f.face * 40, f.face * 64, -f.face * 64]) {
        const probe = { x: cx + dx, y: l.y0 + 4, w: f.w, h: f.h, prefV: 0 };
        const sup = w.supports(probe, 12);
        if (sup.length) { f.x = cx + dx; f.y = sup[0].y; f.grounded = true; f.ground=sup[0].ref;land(w,f,0);setState(f,"stand"); w.ev("arrive", { id: f.id, x: f.x, y: f.y, room: f.room }); return; }
      }
      f.y = l.y0 + 4; return;
    }
    if (ny >= l.y1 && v > 0) { f.y = l.y1; f.grounded = true; setState(f,"stand");w.follow(f);if(f.grounded)land(w,f,0);return; }
    f.y = ny;
    if (f.sf % 12 === 0 && v) w.ev("rung", { id: f.id, x: f.x, y: f.y, room: f.room });
  }
  function actCommonAir(w, f, P) {
    if (has(f, "special") && vert(f) < 0) { use(f, "special"); return trySpecial(w, f, P); }
    return false;
  }
  function trySwitch(w, f) {
    if (!f.grounded) return false;
    // A rider selects the opposite floor; a wall call requests its own floor.
    for (const l of C.lifts) {
      const st=w.lifts[l.id];
      if (f.x >= l.x0 && f.x <= l.x1 && Math.abs(f.y-st.y)<3) {
        const sw=C.switches.find(s=>s.lift===l.id && s.y=== (st.y===l.yTop?l.yTop:l.yBot));
        w.callLift(sw,true); return true;
      }
    }
    const sw=C.switches.find(s=>s.room===f.room && Math.abs(s.x-f.x)<=60 && Math.abs(s.y-f.y)<=12);
    if (!sw) return false;
    w.callLift(sw,false); return true;
  }
  // Woodrow's kit: deterministic, host-authoritative impulses; no direct damage from E.
  function woodEvent(w,f,t,extra={}){w.ev(t,{id:f.id,x:f.x,y:f.y-f.h*.5,room:f.room,dir:f.face,...extra});}
  function woodDeny(w,f){woodEvent(w,f,"deny");return false;}
  function woodPowerDeny(w,f,reason){woodEvent(w,f,"wooddeny",{reason});return false;}
  // Riders' own velocity is relative to their support. Banking platform travel
  // repeatedly without slowing the platform would duplicate momentum; target
  // the platform itself to take its motion instead.
  function woodVelocity(b){return [b.vx,b.vy];}
  const woodBank=f=>Number.isFinite(f.woodBank)&&f.woodBank>0?f.woodBank:0;
  // Contact power is finite and host-authoritative. Ordinary authored strike/throw
  // force is separate from stored momentum; redirected target motion is not copied.
  const CONTACT_BANK_LIMIT=120, CONTACT_SPEED_LIMIT=60;
  function woodDebit(f,amount){const n=Math.min(woodBank(f),Math.max(0,amount));f.woodBank=woodBank(f)-n;if(f.woodBank<1e-6)f.woodBankAngle=null;return n;}
  function woodCaptureContact(w,f,p){
    const amount=p.mass*Math.hypot(p.vx,p.vy);if(!Number.isFinite(amount)||amount<=1e-6||!Number.isFinite(woodBank(f)+amount))return 0;
    f.woodBank=woodBank(f)+amount;f.woodBankAngle=Math.atan2(p.vy,p.vx);
    woodEvent(w,f,'woodexchange',{tx:p.x,ty:p.y-p.h/2,before:[p.vx,p.vy],after:[0,0],mode:'absorbTarget',amount:0,captured:amount,bank:f.woodBank,target:p.id});return amount;
  }
  function woodBoostThrow(w,f,b){
    const speed=Math.hypot(b.vx,b.vy);if(!Number.isFinite(speed)||speed<1e-6||!(b.mass>0))return 0;
    const before=[b.vx,b.vy],amount=woodDebit(f,Math.min(CONTACT_BANK_LIMIT,Math.max(0,CONTACT_SPEED_LIMIT-speed)*b.mass));
    if(amount>0){const scale=1+amount/(b.mass*speed);b.vx*=scale;b.vy*=scale;woodEvent(w,f,'woodexchange',{tx:b.x,ty:b.y-b.h/2,before,after:[b.vx,b.vy],mode:'releaseTarget',amount,bank:f.woodBank,target:b.id});}return amount;
  }
  function woodContactVector(w,a,owner,p,vx,vy){
    const mag=Math.hypot(vx,vy),m=p.mass;if(!(mag>1e-6&&m>0)||p.frozen)return [vx,vy];
    const before=[p.vx,p.vy],old=Math.hypot(...before);if(!Number.isFinite(old))return [vx,vy];
    // A fixed authored base impulse (scaled by attack, not object mass).
    const base=Math.min(90,mag*Math.sqrt(m)*2),limit=Math.max(old,CONTACT_SPEED_LIMIT)*m;
    const existing=old*m,normal=Math.min(base,Math.max(0,limit-existing));let room=Math.max(0,limit-existing-normal),spent=0;
    if(a.ownerId!==undefined){spent=Math.min(room,a.contactReserve||0);a.contactReserve=(a.contactReserve||0)-spent;}
    else if(!a.hitIds.includes('woodContactSpend')&&room>1e-6){
      a.hitIds.push('woodContactSpend');const own=Math.hypot(a.vx,a.vy),direct=Math.min(room,30,own*a.mass*.10);
      if(direct>0&&own>1e-6){const scale=1-direct/(a.mass*own);a.vx*=scale;a.vy*=scale;}
      spent=direct+woodDebit(a,Math.min(CONTACT_BANK_LIMIT,room-direct));
    }
    const next=(existing+normal+spent)/m,after=[vx/mag*next,vy/mag*next];
    if(spent>0||old>1e-6)woodEvent(w,owner,'woodexchange',{tx:p.x,ty:p.y-p.h/2,before,after,mode:'releaseTarget',amount:spent,bank:woodBank(owner),target:p.id});
    return after;
  }
  const woodTargetId=o=>o.id??(-100-o.team);
  function woodTarget(w,f,P,mode="swap",bits=f.held,locked=null,external=false){
    const a={x0:f.x-f.w/2,x1:f.x+f.w/2,y0:f.y-height(f),y1:f.y};
    const aim=(!!(bits&B.right)-!!(bits&B.left))||f.face, v=mode==="swap"?(!!(bits&B.down)-!!(bits&B.up)):0, candidates=[];
    function consider(o,type){
      if(o===f||o.dead||o.frozen||o.carrier||o.heldBy||o.carry||w.roomLocked(o.room)||o.room!==f.room||!Number.isFinite(o.mass)||o.mass<=0)return;
      if(locked!==null&&woodTargetId(o)!==locked)return;
      if(type==="fighter"&&mode!=="swap"&&!external)return;
      if(type==="fighter"&&(!alive(o)||o.inv>0||o.spawnInv>0||["door","climb","netted","grabbed","carried","down","getup","guard","gstun","ledge","mantle"].includes(o.state)))return;
      if(type==="prop"&&(o.kind==="debris"||o.kind==="stickyNote"||o.kind==="cushionBody"||o.note?.recall))return;
      const b={x0:o.x-o.w/2,x1:o.x+o.w/2,y0:o.y-(type==="fighter"?height(o):o.h),y1:o.y};
      const gx=Math.max(0,b.x0-a.x1,a.x0-b.x1),gy=Math.max(0,b.y0-a.y1,a.y0-b.y1),gap=Math.hypot(gx,gy);
      if(gap>P.wood.exchangeReach)return;
      const x1=clamp(o.x,a.x0,a.x1),y1=clamp((b.y0+b.y1)/2,a.y0+1,a.y1-1),x2=clamp(x1,b.x0+.1,b.x1-.1),y2=clamp(y1,b.y0+.1,b.y1-.1);
      // Wall/door/solid object occlusion, including the narrow gap between surfaces.
      const rayHits=q=>{let lo=0,hi=1;for(const [start,end,min,max] of [[x1,x2,q.x0,q.x1],[y1,y2,q.y0,q.y1]]){const d=end-start;if(Math.abs(d)<1e-8){if(start<=min||start>=max)return false;}else{const a=(min-start)/d,b=(max-start)/d;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(hi<lo)return false;}}return true;};
      if(w.blockers(f,Math.min(x1,x2)-.1,Math.min(y1,y2)-.1,Math.max(x1,x2)+.1,Math.max(y1,y2)+.1,[]).some(q=>q.ref!==o&&q.ref!==f.ground&&rayHits(q)))return;
      if(w.props.some(q=>q!==o&&q!==f.ground&&!q.dead&&!q.carrier&&q.kind!=="debris"&&q.room===f.room&&rayHits({x0:q.x-q.w/2,x1:q.x+q.w/2,y0:q.y-q.h,y1:q.y})))return;
      const fv=woodVelocity(f),ov=woodVelocity(o);
      if(![...fv,...ov].every(Number.isFinite))return;
      if(mode==="absorb"&&Math.hypot(...ov)<1e-6)return;
      if(mode==="swap"&&Math.hypot(fv[0]*f.mass-ov[0]*o.mass,fv[1]*f.mass-ov[1]*o.mass)<1e-6)return;
      const score=gap+((o.x-f.x)*aim< -3?8:0)+(v&&((b.y0+b.y1)/2-(a.y0+a.y1)/2)*v<0?6:0);
      candidates.push({o,type,score});
    }
    for(const o of w.fighters)consider(o,"fighter");for(const o of w.props)consider(o,"prop");
    if(w.opt.mode==="rivalry")for(const o of w.banners)if(o.state==="thrown"||o.state==="dropped")consider(o,"banner");
    candidates.sort((a,b)=>a.score-b.score||(a.o.id??100000+a.o.team)-(b.o.id??100000+b.o.team));return candidates[0];
  }
  function woodApply(w,f,b,type,x,y){
    b.vx=x;b.vy=y;if(b===f){f.woodSelfApplied=true;if(Math.hypot(x,y)>6.5)f.woodFlow=Math.max(f.woodFlow||0,28);} 
    if(Math.abs(y)>1e-6){b.grounded=false;b.ground=null;}
    if(b.seat!==undefined){b.fastFall=false;b.jumpCut=false;b.coyote=0;
      // Never turn a hit into invulnerability or erase existing hitstun.
      if(!inHitstun(b)){setState(b,b===f?"woodexchange":"wooddrift");b.crouch=false;}
    }
    if(type==="prop"){
      b.rest0=0;
      if(Math.hypot(x,y)>1e-6){b.owner=f.id;b.team=f.team;b.armed=Math.max(b.armed||0,40);b.hitT={[f.id]:w.tick};b.token=0;}
      else b.armed=0;
    }
    if(type==="banner"&&Math.hypot(x,y)>1e-6){b.state="thrown";b.thrower=f.id;b.noCatch=f.id;b.noCatchT=12;}
  }
  function woodExchange(w,f,P,bits=f.held,explicit=null,locked=null){
    if(!P?.momentum||!alive(f)||f.frozen||f.carry||f.heldBy||w.roomPaused(f.room)||w.roomLocked(f.room)||["door","climb","netted","grabbed","carried","hold","down","getup","ledge","mantle","woodcounter","woodreturn"].includes(f.state))return woodDeny(w,f);
    const x=!!(bits&B.right)-!!(bits&B.left),y=!!(bits&B.down)-!!(bits&B.up);
    // E stores self, even while holding sprint. W+E stores a target.
    // Guard+E releases self; grab+E releases target; interact+E exchanges.
    let mode=explicit|| (bits&B.grab?"releaseTarget":bits&B.guard?"releaseSelf":bits&B.interact?"swap":y<0?"absorbTarget":"absorbSelf");
    const targetBits=mode==="releaseTarget"||mode==="absorbTarget"?(explicit?bits:(f.face>0?B.right:B.left)):bits;
    let t=mode==="swap"?woodTarget(w,f,P,"swap",bits):mode==="releaseTarget"?woodTarget(w,f,P,"release",targetBits,locked,!!explicit):mode==="absorbTarget"?woodTarget(w,f,P,"absorb",targetBits,locked,!!explicit):null;
    if(mode==="swap"&&!t)return woodPowerDeny(w,f,"NO TARGET");
    if((mode==="releaseTarget"||mode==="absorbTarget")&&!t)return woodPowerDeny(w,f,mode==="absorbTarget"?"NO MOVING TARGET":"NO TARGET");
    const bank=woodBank(f),fv=woodVelocity(f),m=f.mass;
    if(!fv.every(Number.isFinite)||!Number.isFinite(m)||m<=0)return woodDeny(w,f);
    const limit=P.wood.safeSpeed;
    if(mode==="swap"){
      const o=t.o,n=o.mass,ov=woodVelocity(o);
      // Swap momentum vectors (not velocities). No created momentum, and
      // equal masses exchange velocities exactly. Blend only if required by
      // the solver's speed envelope; no momentum is discarded.
      const jx=n*ov[0]-m*fv[0],jy=n*ov[1]-m*fv[1];
      const capF=Math.max(limit,Math.hypot(...fv)),capO=Math.max(limit,Math.hypot(...ov));
      const fits=k=>Math.hypot(fv[0]+jx*k/m,fv[1]+jy*k/m)<=capF+1e-8&&Math.hypot(ov[0]-jx*k/n,ov[1]-jy*k/n)<=capO+1e-8;
      let k=1;if(!fits(k)){let lo=0,hi=1;for(let i=0;i<32;i++){const mid=(lo+hi)/2;if(fits(mid))lo=mid;else hi=mid;}k=lo;}
      if(k*Math.hypot(jx,jy)<1e-6)return woodDeny(w,f);
      const after=[fv[0]+jx*k/m,fv[1]+jy*k/m,ov[0]-jx*k/n,ov[1]-jy*k/n];
      woodApply(w,f,o,t.type,after[2],after[3]);woodApply(w,f,f,"fighter",after[0],after[1]);
      woodEvent(w,f,"woodexchange",{tx:o.x,ty:o.y-o.h/2,before:[...fv,...ov],after,target:o.id??-1,mode,bank});return true;
    }
    const b=t?.o||f,type=t?.type||"fighter",v=woodVelocity(b),mass=b.mass;
    if(!v.every(Number.isFinite)||!Number.isFinite(mass)||mass<=0)return woodDeny(w,f);
    let after,amount;
    if(mode.startsWith("absorb")){
      amount=mass*Math.hypot(...v);if(amount<1e-6||!Number.isFinite(bank+amount))return woodPowerDeny(w,f,"NO MOTION");
      f.woodBank=bank+amount;f.woodBankAngle=Math.atan2(v[1],v[0]);after=[0,0];
    }else{
      if(bank<1e-6)return woodPowerDeny(w,f,"BANK EMPTY");
      const result=woodImpulse(b,bank,bits,f.face,limit);amount=result.amount;after=result.after;
      if(amount<1e-6)return woodPowerDeny(w,f,"SPEED LIMIT");
      f.woodBank=Math.max(0,bank-amount);if(f.woodBank<1e-6)f.woodBankAngle=null;
    }
    woodApply(w,f,b,type,...after);
    // A remote transfer does not alter Woodrow's own motion or combat state.
    woodEvent(w,f,"woodexchange",{tx:b.x,ty:b.y-b.h/2,before:v,after,mode,bank:f.woodBank,amount,target:b.id??-1});return true;
  }
  function woodSpecial(w,f,P){
    if(f.frozen||f.carry||f.heldBy||f.banner>=0)return woodDeny(w,f);
    const d=f.spDir??(f.held&15),v=!!(d&B.down)-!!(d&B.up),h=!!(d&B.right)-!!(d&B.left);
    if(v<0){if(f.woodUsed&&!f.grounded)return woodDeny(w,f);f.woodUsed=true;f.woodAim=h;setState(f,"woodlaunch");}
    else if(v>0){setState(f,"woodcounter");f.counterLive=false;if(f.spawnInv>0)f.spawnInv=0;}
    else if(h){if(!f.grounded)return woodDeny(w,f);f.face=h;setState(f,"woodscooter");}
    else {startAttack(w,f,f.grounded?"kineticPunch":"kineticPunchAir");f.chain=[f.move];return true;}
    f.crouch=false;woodEvent(w,f,"woodwind");return true;
  }
  function woodDeploy(w,f){
    const kind="scooter",spec=FT.KINDS[kind],x=f.x,y=f.y;
    const old=w.props.filter(p=>p.kind===kind&&p.kitOwner===f.id&&!p.dead&&p.variant!=="recovery");
    // An existing deployed object cannot be despawned underneath a rider, in
    // another time domain, or from someone's hands. Re-use it physically instead.
    if(old.length){const p=old[0];
      // Recover nearby settled equipment with the same special. No remote
      // deletion, no despawning an occupied platform, and no frozen recall.
      if(recoverGear(w,f,p))return true;
      return woodDeny(w,f);
    }
    if(!f.grounded||f.ground?.mass||w.roomAt(x,y-spec[1]/2)!==f.room)return woodDeny(w,f);
    const probe={kind,x,y,w:spec[0],h:spec[1],mass:spec[2],ang:0};
    if(w.blockers(probe,x-spec[0]/2+.1,y-spec[1]+.1,x+spec[0]/2-.1,y-.1,[]).length)return woodDeny(w,f);
    if(!w.supports(probe,5).some(q=>Math.abs(q.y-y)<=3&&!q.ref.mass))return woodDeny(w,f);
    if(w.fighters.some(q=>q!==f&&alive(q)&&Math.abs(q.x-x)<(q.w+spec[0])/2&&q.y>y-spec[1]&&q.y-q.h<y))return woodDeny(w,f);
    if(w.blockers(f,f.x-f.w/2+.1,y-spec[1]-f.h,f.x+f.w/2-.1,y-spec[1]-.1,[]).length)return woodDeny(w,f);
    const p=w.addProp(kind,x,y,{kitOwner:f.id,owner:f.id,team:f.team,grounded:true,life:1800});w.follow(p);
    p.vx=f.face*Math.max(10,Math.abs(f.vx));f.x=p.x;f.y=p.y-p.h;f.vx=f.vy=0;f.ground=p;f.grounded=true;
    woodEvent(w,f,"woodscooter",{x:p.x,y:p.y-p.h/2,propId:p.id});return true;
  }
  // Deploy a persistent physical springboard directly beneath Woodrow.
  // Retire the previous pad only after the new placement passes validation.
  function woodRecoveryBoard(w,f){
    const [width,h,mass]=FT.KINDS.springboard,x=f.x;
    const old=new Set(w.props.filter(p=>p.kind==="springboard"&&p.variant==="recovery"&&p.kitOwner===f.id&&!p.dead));
    const blocked=(body,x0,y0,x1,y1)=>w.blockers(body,x0,y0,x1,y1,[]).some(q=>!old.has(q.ref));
    const probe={kind:"springboard",x,y:f.y,w:width,h,mass,ang:0};
    // Grounded: board occupies the floor space and lifts the feet to its top.
    // Airborne: board starts directly below the feet and falls away after launch.
    let bottom=f.grounded&&!old.has(f.ground)?f.y:f.y+h+.5;
    if(!f.grounded||old.has(f.ground)){
      const support=w.supports({...probe,y:bottom},h).filter(q=>!old.has(q.ref)&&q.y>=f.y-.1&&q.y<=bottom).sort((a,b)=>a.y-b.y)[0];
      if(support)bottom=support.y;
    }
    const top=bottom-h;
    if(w.roomAt(x,bottom-h/2)!==f.room||blocked(probe,x-width/2+.1,top+.1,x+width/2-.1,bottom-.1))return false;
    if(top<f.y&&blocked(f,x-f.w/2+.1,top-f.h,x+f.w/2-.1,f.y-.1))return false;
    if(w.fighters.some(q=>q!==f&&alive(q)&&Math.abs(q.x-x)<(q.w+width)/2&&q.y>top&&q.y-height(q)<bottom))return false;
    probe.y=bottom;
    const support=w.supports(probe,2).find(q=>!old.has(q.ref)&&Math.abs(q.y-bottom)<.6);
    for(const q of old)q.dead=true;
    const p=w.addProp("springboard",x,bottom,{kitOwner:f.id,owner:f.id,team:f.team,variant:"recovery",life:0,grounded:!!support,ground:support?.ref||null,vy:support?0:Math.max(1,f.vy),vx:0});
    if(top<f.y)f.y=top;
    f.woodUsed=true;f.grounded=false;f.ground=null;f.coyote=0;f.jumpCut=false;f.fastFall=false;
    f.vx=f.woodAim?f.woodAim*8:f.vx*.45;
    f.vy=FT.springboardVelocity(12.8); // same rebound curve, 16 units/tick
    woodEvent(w,f,"woodboard",{x:p.x,y:p.y-p.h/2,propId:p.id});
    woodEvent(w,f,"woodbounce",{x:f.x,y:f.y,propId:p.id});return true;
  }
  function doWood(w,f,P){
    const W=FT.fighters.dummy.wood,s=f.state;
    if(s==="woodexchange"){
      // Keep the transfer visible for six ticks instead of immediately replacing
      // its velocity with sprint acceleration or guard. Gravity still acts in air.
      if(f.sf<(Math.hypot(f.vx,f.vy)>5?2:6)){if(!f.grounded)gravity(f,P);return;}
      stand(f);if(f.grounded)doStand(w,f,P);else doAir(w,f,P);return;
    }
    if(s==="wooddrift"){
      if(f.grounded)f.vx*=.96;else f.vy=Math.min(f.vy+P.gravity,Math.max(P.fastFall,f.vy));
      if(f.sf>=9)stand(f);return;
    }
    if(s==="woodcounter"){
      specialPhysics(f,P,.8);f.counterLive=woodCounterLive(f);
      if(f.sf===W.counterStartup)woodEvent(w,f,"woodcounterready");
      if(f.sf>=W.counterStartup+W.counterWindow+W.counterRecovery){f.counterLive=false;stand(f);}return;
    }
    if(s==="woodreturn"){
      specialPhysics(f,P,.8);
      if(f.sf===W.returnRelease)woodReturn(w,f);
      if(f.sf>=W.returnRecovery)stand(f);return;
    }
    if(s==="woodscooter"){
      if(f.sf===W.scooterStartup)woodDeploy(w,f);
      if(f.ground?.kind==="scooter"){
        if(has(f,"jump")){use(f,"jump");f.vx=f.ground.vx;f.vy=P.jump;f.ground=null;f.grounded=false;f.jumpCut=false;setState(f,"air");return;}
        f.vx=0;
      }else specialPhysics(f,P);
      if(f.sf>=W.scooterRecovery)stand(f);return;
    }
    if(s==="woodlaunch"){
      if(f.sf<W.launchStartup){specialPhysics(f,P,.55);return;}
      if(f.sf===W.launchStartup){if(!woodRecoveryBoard(w,f)){woodDeny(w,f);stand(f);return;}}
      else {f.vy=Math.min(f.vy+P.gravity,P.fall);if(f.sf>=W.launchRecovery)stand(f);}
    }
  }
  const WOOD_HOLD=12;
  function woodImpulse(body,bank,bits,face,limit){
    const v=woodVelocity(body),mass=body.mass,x=!!(bits&B.right)-!!(bits&B.left),y=!!(bits&B.down)-!!(bits&B.up);
    const dx=x||(!y?face||1:0),L=Math.hypot(dx,y)||1,ux=dx/L,uy=y/L;
    const cap=Math.max(limit,Math.hypot(...v)),dot=v[0]*ux+v[1]*uy;
    const maxDelta=Math.max(0,-dot+Math.sqrt(Math.max(0,dot*dot+cap*cap-v[0]*v[0]-v[1]*v[1])));
    const amount=Math.min(bank,mass*maxDelta);
    return {amount,after:[v[0]+ux*amount/mass,v[1]+uy*amount/mass],delta:amount/mass,angle:Math.atan2(uy,ux)};
  }
  // Ordinary switches replace, never add, the body's velocity. The rhythm
  // technique is a separate bounded supernatural acceleration, not duplicated bank.
  function woodBreakBeat(f){f.woodAudioPeak=0;f.woodChain=0;f.woodBarrierPeak=0;f.woodBeatAge=0;f.woodPassage=false;f.woodStored=false;f.woodCaptureTick=null;f.woodCaptureVisual=null;}
  function woodStartBeat(f){f.woodChain=1;f.woodBarrierPeak=0;f.woodBeatAge=0;f.woodBeatRoom=f.room;f.woodPassage=false;}
  function woodAutoBits(f,b,raw,targeted){
    if(targeted){const dx=sign(b.x-f.x)||f.face||1;return (dx>0?B.right:B.left)|(raw&(B.up|B.down));}
    if(raw&15)return raw;
    return f.face<0?B.left:B.right;
  }
  function woodSetPreview(f,b,release,angle,delta,external){
    f.woodPreview=b?{x:b.x,y:b.y-b.h/2,w:b.w,h:b.h,id:woodTargetId(b),external:!!external,release:!!release,angle,delta}:null;
    f.woodPreviewT=f.woodPreview?10:0;
  }
  // A separate source clock is armed by real motion, not by pressing Q. The
  // existing release cadence remains authoritative while an overdrive is live.
  function woodMotionTick(w,f){
    const kind=FT.MomentumRecursion.source(f);
    if(!kind){f.woodMotionKind=null;f.woodMotionAge=0;f.woodMotionFloor=null;return;}
    if(kind!==f.woodMotionKind||f.woodMotionRoom!==f.room){f.woodMotionKind=kind;f.woodMotionRoom=f.room;f.woodMotionAge=0;}
    f.woodMotionAge=Math.min(FT.MomentumRecursion.last+2,(f.woodMotionAge||0)+FT.MomentumRecursion.sourceStep(kind));
    // A mostly vertical fall cannot project a capture point through a floor.
    f.woodMotionFloor=null;
    if(kind==='fall'&&Math.abs(f.vx)<1.5&&f.woodMotionAge<=FT.MomentumRecursion.last){
      const floor=w.supports(f,360).reduce((y,p)=>p.y>=f.y-1?Math.min(y,p.y):y,Infinity);if(Number.isFinite(floor))f.woodMotionFloor=floor;
    }
  }
  // A first capture consumes actual downward motion. Further captures within
  // that same descent may only add the equivalent speed a continuous fall
  // over the NEW distance could have gained, plus genuine external impulses.
  // This prevents a stationary or artificially slowed fall from minting speed.
  function woodFallTick(f){
    const q=f.woodFall;if(!q)return;
    if(f.grounded||f.vy<-.001){f.woodFall=null;return;}
    if(q.room===f.room&&Number.isFinite(q.lastY))q.distance+=Math.max(0,f.y-q.lastY);
    q.lastY=f.y;q.room=f.room;q.external=Math.min(q.external||0,Math.max(0,f.vy));
  }
  function woodNewImpulse(f,vy){
    if(f.woodFall){if(vy<0)f.woodFall=null;else{f.woodFall.external=Math.max(0,vy);f.woodFall.lastY=f.y;f.woodFall.room=f.room;}}
    f.woodMotionKind=null;f.woodMotionAge=0;
  }
  function woodFallCapture(f,vy){
    if(vy<=0||f.grounded)return {vy:f.grounded&&vy>0?0:vy,natural:0,external:0};
    const q=f.woodFall;if(!q)return {vy,natural:vy,external:0,first:true};
    const external=Math.min(vy,q.external||0),g=prof(f).gravity;
    const allowance=FT.MomentumRecursion.fallAllowance(q,g);
    const natural=Math.min(vy-external,allowance);
    return {vy:external+natural,natural,external};
  }
  function woodFallDebit(f,take){
    if(take.vy<=0||f.grounded)return;
    if(take.first)f.woodFall={first:take.vy,distance:0,spent:0,external:0,lastY:f.y,room:f.room};
    else if(f.woodFall){f.woodFall.spent+=take.natural;f.woodFall.external=Math.max(0,f.woodFall.external-take.external);}
    if(f.fastFall)f.woodFastFallUsed=true;
    f.fastFall=false;f.jumpCut=false;
  }
  // Q captures, E releases. The bank only grows by removed physical motion
  // and confirmed cadence bonuses; no gain from grounded gravity or spam.
  function woodCapture(w,f){
    const raw=woodVelocity(f),take=woodFallCapture(f,raw[1]),v=[raw[0],take.vy],speed=Math.hypot(...v),mass=f.mass,bank=woodBank(f);
    if(!Number.isFinite(speed)||speed<1e-6||!Number.isFinite(bank+mass*speed))return false;
    const chain=!!f.woodChain&&!f.woodStored&&!inHitstun(f)&&f.banner<0&&speed>=5.5;
    const source=chain?'cadence':f.woodMotionKind,age=chain?(f.woodBeatAge||0):(f.woodMotionAge||0);
    const timed=!!source&&speed>=5.5&&f.banner<0&&FT.MomentumRecursion.ready(age)&&!f.woodCadenceSpam;
    const {next,broken}=timed?FT.ProjectionFX.barrierStep(speed,age,f.woodBarrierPeak||0):{next:speed,broken:0};
    const confirmed=timed&&(next>speed+1e-6||FT.MomentumRecursion.perfect(age));
    if(confirmed){
      if(!inHitstun(f)){if(!f.woodChain)woodStartBeat(f);else f.woodChain=Math.min(9,f.woodChain+1);if(broken){f.woodPassage=true;f.woodBarrierPeak=broken;}}
      woodEvent(w,f,'woodbeat',{tx:f.x,ty:f.y-f.h/2,before:v,after:v.map(n=>n*next/speed),chain:f.woodChain||0,speed:next,barrier:inHitstun(f)?0:broken,amount:0,perfect:FT.MomentumRecursion.perfect(age),impulse:(next-speed)*mass,beatAge:age,rootY:f.y,source});
    }
    const wasChain=!!f.woodChain&&!inHitstun(f)&&f.banner<0;
    f.woodBank=bank+next*mass;f.woodBankAngle=Math.atan2(v[1],v[0]);
    f.woodStored=wasChain;f.woodCaptureTick=w.tick;f.woodCaptureVisual=wasChain?{vx:v[0],vy:v[1]}:null;
    woodFallDebit(f,take);
    if(f.woodArt){f.woodArt.force=Math.min(1,speed/28);f.woodArt.x=v[0];f.woodArt.y=v[1];}
    f.woodBeatAge=0;f.woodMotionAge=0;f.woodMotionKind=null;f.woodFlow=0;f.vx=0;f.vy=f.grounded?0:raw[1]-v[1];f.woodSelfApplied=true;f.blitzPrepare=null;
    // The unharvestable part of a descent continues to move rather than
    // allowing rapid Q presses to levitate or repeatedly steal it.
    if(!inHitstun(f)&&!['stand','air','dash','slide','woodexchange','squat','land'].includes(f.state))stand(f);
    if(!wasChain&&!inHitstun(f))setState(f,'woodexchange');
    if(!wasChain&&!confirmed)woodEvent(w,f,'woodexchange',{tx:f.x,ty:f.y-f.h/2,before:v,after:[0,0],mode:'absorbSelf',bank:f.woodBank,amount:0,captured:mass*speed,target:f.id});
    woodSetPreview(f,f,false,f.woodBankAngle,next,false);
    return true;
  }
  function woodRelease(w,f,P,bits){
    const v=woodVelocity(f),speed=Math.hypot(...v),bank=woodBank(f),mass=f.mass;
    const aim=woodAutoBits(f,f,bits,false),dx=!!(aim&B.right)-!!(aim&B.left),dy=!!(aim&B.down)-!!(aim&B.up),len=Math.hypot(dx,dy)||1,ux=(dx||(!dy?f.face||1:0))/len,uy=dy/len;
    const directed=!!(bits&15),movable=['stand','air','dash','airdash','woodexchange','squat','land','slide'].includes(f.state)||f.state==='attack'&&blitzMove(f);
    // E can redirect live movement, never silently bank it or grant a cadence gain.
    if(!f.woodStored&&directed&&speed>=5.5&&(f.woodChain||speed>ECHO_SPEED)&&movable&&!inHitstun(f)&&f.banner<0){
      if((v[0]*ux+v[1]*uy)/speed<.985){
        if(dx)f.face=sign(dx);if(f.state==='attack'&&v[0]*ux+v[1]*uy<speed*.35){stand(f);f.blitzPrepare=null;}
        f.vx=ux*speed;f.vy=uy*speed;woodNewImpulse(f,f.vy);f.woodSelfApplied=true;if(uy){f.grounded=false;f.ground=null;}f.woodFlow=Math.max(f.woodFlow||0,2);
        return true;
      }
      if(speed>ECHO_SPEED)f.woodFlow=2;
      return false;
    }
    if(bank<1e-6)return false;
    const spent=Math.min(bank,mass*FT.ProjectionFX.top),after=[ux*spent/mass,uy*spent/mass];
    const resume=f.woodStored&&f.woodChain&&!inHitstun(f)&&f.banner<0,quick=resume&&w.tick-(f.woodCaptureTick??-100)<=2;
    woodDebit(f,spent);f.woodStored=false;f.woodCaptureTick=null;f.woodCaptureVisual=null;
    if(!resume)woodBreakBeat(f);
    if(dx)f.face=sign(dx);
    if(quick&&movable){if(f.state==='dash'||f.state==='airdash')stand(f);f.vx=after[0];f.vy=after[1];f.woodSelfApplied=true;f.woodFlow=28;if(uy){f.grounded=false;f.ground=null;if(f.state==='slide'||f.state==='dash')setState(f,'air');}}
    else woodApply(w,f,f,'fighter',...after);
    woodNewImpulse(f,after[1]);
    if(spent/mass>=6&&!inHitstun(f)&&f.banner<0){if(resume){f.woodBeatAge=0;f.woodBeatRoom=f.room;f.woodFlow=28;}else woodStartBeat(f);}else woodBreakBeat(f);
    // A genuinely accumulated bank can cross barriers without a perfect Q.
    // This unlocks movement/music but does not spawn timing-only glass.
    if(f.woodChain){const n=spent/mass,tier=n>=56-1e-6?56:n>40+1e-6?40:n>26+1e-6?26:0,previous=f.woodBarrierPeak||0;if(tier>previous){f.woodBarrierPeak=tier;f.woodPassage=true;woodEvent(w,f,'woodbankbreak',{barrier:tier,speed:n,source:'bank'});}}
    // Audio-only marker: the pressure front belongs to actual released velocity, not a banked projection.
    // At most one new threshold per chain; lower re-releases and held inputs cannot spam it.
    const sonicSpeed=spent/mass,sonicTier=f.woodChain?(sonicSpeed>=56-1e-6?56:sonicSpeed>40+1e-6?40:sonicSpeed>26+1e-6?26:0):0;
    const sonic=sonicTier>(f.woodAudioPeak||0);
    if(sonic){f.woodAudioPeak=sonicTier;woodEvent(w,f,'woodsonic',{barrier:sonicTier,speed:sonicSpeed,angle:Math.atan2(uy,ux)});}
    woodSetPreview(f,f,true,Math.atan2(uy,ux),spent/mass,false);
    if(!quick)woodEvent(w,f,'woodexchange',{tx:f.x,ty:f.y-f.h/2,before:v,after,mode:'releaseSelf',bank:f.woodBank,amount:spent,captured:0,target:f.id});
    return true;
  }
  // Articulation is an extension of the existing immediate press, not a
  // new charge or a second bank. Held absorption never enters the cadence solver.
  function woodArticulationBegin(w,f){
    const permitted=alive(f)&&!f.frozen&&!f.hitstop&&!f.carry&&!f.heldBy&&f.banner<0&&!w.roomPaused(f.room)&&!w.roomLocked(f.room);
    const raw=f.woodRaw||0,absorbStates=['stand','crouch','air','slide','land','landroll','dash','airdash','woodexchange','wooddrift','hit','tumble','recover','escape','squat','gstun','parried','clash'];
    f.woodAbsorbing=!!(permitted&&(raw&B.taunt)&&f.woodAbsorbSince!=null&&w.tick-f.woodAbsorbSince>=4&&absorbStates.includes(f.state));
    f.woodSteering=!!(permitted&&!f.woodAbsorbing&&!(raw&B.taunt)&&(raw&B.ability)&&f.woodHoldSince!=null&&w.tick-f.woodHoldSince>=4&&!f.woodStored&&['stand','air','land','woodexchange'].includes(f.state)&&Math.hypot(f.vx,f.grounded?0:f.vy)>2);
    const a=f.woodArt??={absorb:0,steer:0,force:0,x:0,y:0,turn:0,aim:0};
    a.absorb=approach(a.absorb,f.woodAbsorbing?1:0,f.woodAbsorbing?.24:.13);a.steer=approach(a.steer,f.woodSteering?1:0,f.woodSteering?.23:.14);
    a.force*=.79;a.turn*=.76;a.aim*=.85;
    if(f.grounded)f.woodAirTurnBudget=null;
    else if(f.woodAirTurnBudget==null)f.woodAirTurnBudget=Math.min(56,Math.hypot(f.vx,f.vy))*.8;
    if(f.woodAbsorbing&&['dash','airdash'].includes(f.state))stand(f); // authored dash velocity must not be regenerated
  }
  function woodAbsorb(w,f){
    if(!alive(f)||f.frozen||f.carry||f.heldBy||f.banner>=0||!['stand','crouch','air','slide','land','landroll','woodexchange','wooddrift','hit','tumble','recover','escape','squat','gstun','parried','clash'].includes(f.state))return;
    const raw=woodVelocity(f),take=woodFallCapture(f,raw[1]),vx=raw[0],vy=take.vy,mag=Math.hypot(vx,vy);
    if(mag<1e-6||!Number.isFinite(mag))return;
    const k=Math.min(1,Math.max(.28,3.6/mag)),removed=[vx*k,vy*k],amount=Math.hypot(...removed)*f.mass;
    if(!Number.isFinite(woodBank(f)+amount))return;
    const actual={vy:take.vy*k,natural:take.natural*k,external:take.external*k,first:take.first};
    woodFallDebit(f,actual);f.vx-=removed[0];f.vy=f.grounded?0:raw[1]-removed[1];
    f.woodBank=woodBank(f)+amount;f.woodBankAngle=Math.atan2(removed[1],removed[0]);
    f.woodMotionAge=0;f.woodMotionKind=null;f.woodBeatAge=0;f.woodFlow=0;
    if(f.woodChain&&!inHitstun(f)){f.woodStored=true;f.woodCaptureTick=w.tick;}
    const a=f.woodArt;a.x=removed[0];a.y=removed[1];a.force=Math.max(a.force,Math.min(1,Math.hypot(...removed)/12));
    if(amount/f.mass>2.5&&w.tick-(f.woodAbsorbSound??-99)>=10){f.woodAbsorbSound=w.tick;woodEvent(w,f,'woodabsorb',{force:a.force});}
  }
  function woodSteer(f,P){
    const vx=f.vx,vy=f.grounded?0:f.vy,speed=Math.hypot(vx,vy);if(speed<2)return false;
    const dx=horiz(f),dy=vert(f),q=FT.MomentumArticulation.steer(vx,vy,f.grounded,dx,dy,f.woodAirTurnBudget);
    if(q.lift){f.grounded=false;f.ground=null;f.jumpCut=false;setState(f,'air');}
    f.vx=q.vx;f.vy=q.vy;f.woodAirTurnBudget=q.budget;if(Math.abs(q.vx)>.8)f.face=sign(q.vx);
    const v=f.woodArt;v.turn=q.turn;v.aim=q.aim;if(dx||dy){v.x=q.vx-vx;v.y=q.vy-vy;}
    return true;
  }
  function woodInput(w,f,bits){
    const power=B.ability|B.taunt,prev=f.woodRaw||0,pressed=(bits&power)&~prev;
    f.woodRaw=bits&power;
    if(pressed&B.ability)f.woodHoldSince=w.tick;
    if(pressed&B.taunt)f.woodAbsorbSince=w.tick;
    if(!(bits&B.ability))f.woodHoldSince=null;
    if(!(bits&B.taunt))f.woodAbsorbSince=null;
    const legal=alive(f)&&!f.frozen&&!f.hitstop&&!f.carry&&!f.heldBy&&!w.roomPaused(f.room)&&!w.roomLocked(f.room)&&!['door','climb','netted','grabbed','carried','hold','down','getup','ledge','mantle','woodcounter','woodreturn'].includes(f.state);
    if(!legal){if(!f.hitstop||f.frozen||!alive(f)||f.carry||f.heldBy){f.woodAbsorbSince=null;f.woodHoldSince=null;}f.woodAbsorbing=false;f.woodSteering=false;if(f.carry||f.heldBy||!alive(f))woodBreakBeat(f);f.woodGesture=null;f.woodPreview=null;f.woodPending=null;f.separationPending=null;f.woodPreviewT=0;return bits&~power;}
    if(pressed&B.taunt){f.woodCadenceSpam=(w.tick-(f.woodLastPress??-100))<5;f.woodLastPress=w.tick;}
    if(pressed)f.woodPending={capture:!!(pressed&B.taunt),release:!!(pressed&B.ability),aim:bits&15};
    return bits&~power;
  }
  // Scalar bank: captured direction is historical; release direction is shown from
  // the most recent burst, so the readout stays useful without a hold-to-aim mode.
  function woodReadout(f){
    const bank=woodBank(f),p=f.woodPreview,show=!!(p&&f.woodPreviewT>0),angle=show&&p.release?p.angle:f.woodBankAngle;
    return {bank,angle:Number.isFinite(angle)?angle:null,aim:show&&p.release};
  }
  function woodAmount(n){return n>=1e9?(n/1e9).toFixed(1)+"b":n>=1e6?(n/1e6).toFixed(1)+"m":n>=1e3?(n/1e3).toFixed(1)+"k":String(Math.round(n));}
  // Active window is derived from the authored state, not a stale flag.
  function woodCounterLive(f){const W=FT.fighters.dummy.wood;return f.char==="dummy"&&f.state==="woodcounter"&&!f.frozen&&!f.carry&&!f.heldBy&&f.sf>=W.counterStartup&&f.sf<W.counterStartup+W.counterWindow;}
  function woodGrabCounter(w,f,a){
    if(!woodCounterLive(f)||a.team===f.team||a.room!==f.room||!alive(a)||a.heldBy||a.inv>0||a.spawnInv>0||a.frozen||a.state!=="attack"||Math.abs(a.x-f.x)>65||Math.abs(a.y-f.y)>48||segBlocked(w,f.x,f.y-36,a.x,a.y-height(a)/2))return false;
    f.face=sign(a.x-f.x)||f.face;f.counterLive=false;f.vx=0;carryAlly(w,f,a);f.hitstop=0;
    a.hitAny=true;a.blocked=true;w.stopContact(a.id,f.id);woodEvent(w,f,"woodgrab");return true;
  }
  function woodCatchProp(w,f,p,owner,speed){
    if(!woodCounterLive(f)||!owner||owner.id===f.id||owner.team===f.team||!p.armed||p.frozen||p.carrier||p.note?.recall||p.ledFuse>0||p.kind==="debris"||p.kind==="stickyNote"||speed<2.2)return false;
    f.face=sign(p.x-f.x)||-sign(p.vx)||f.face;f.woodReturnTo=owner.id;f.woodReturnSpeed=clamp(speed,8,24);f.throwMass=p.mass;f.counterLive=false;
    f.carry={type:"prop",id:p.id,mass:p.mass};p.carrier=f.id;p.armed=0;p.vx=p.vy=p.av=0;p.grounded=false;p.ground=null;p.personal=0;p.token=0;p.hitT={};p.pickupLift=true;delete p.tipTarget;p.slideRequest=0;
    setState(f,"woodreturn");w.stopContact(owner.id,f.id);woodEvent(w,f,"woodcatch",{kind:p.kind});return true;
  }
  // One bounded ballistic solve at release: match constant horizontal motion,
  // short-horizon target velocity, and the prop solver's discrete gravity.
  // No homing, no position correction, no future input reading.
  function woodReturnAim(p,target,face,speed){
    const g=p.kind==="led"?.42:.6, max=clamp(Math.max(speed,16-2*Math.sqrt(p.mass)),10,24),desired=max*.86;
    if(!target)return {vx:face*max*.85,vy:-3.2,t:0};
    const cx=p.x,cy=p.y-p.h/2,tx=target.x,ty=target.y-height(target)/2;
    let best=null;
    for(let t=3;t<=28;t++){
      const lead=Math.min(t,18),px=tx+(target.frozen||target.hitstop>0?0:clamp(target.vx,-11,11)*lead),py=ty+(target.grounded||target.frozen||target.hitstop>0?0:clamp(target.vy,-10,10)*Math.min(lead,10));
      const vx=(px-cx)/t,vy=(py-cy-g*t*(t+1)/2)/t,mag=Math.hypot(vx,vy);
      if(mag>max||Math.abs(vy)>14||vy+g*t>16)continue;
      const score=Math.abs(mag-desired)+t*.13+Math.abs(vy)*.07;
      if(!best||score<best.score)best={vx,vy,t,score};
    }
    if(best)return best;
    // Out of range: a bounded ordinary throw toward the last visible location.
    const dx=tx-cx,dy=ty-cy,angle=Math.atan2(dy,dx);return {vx:Math.cos(angle)*max*.9,vy:clamp(Math.sin(angle)*max*.9-2,-14,14),t:0};
  }
  function woodReturn(w,f){
    const p=f.carry?.type==="prop"?w.prop(f.carry.id):null;
    if(!p||p.dead||p.carrier!==f.id||p.frozen){if(p?.carrier===f.id)dropCarry(w,f);else f.carry=null;return false;}
    const o=w.fighter(f.woodReturnTo),target=o&&alive(o)&&o.room===f.room&&!w.roomLocked(o.room)?o:null;
    if(target)f.face=sign(target.x-f.x)||f.face;
    const size=FT.propSize(p.kind,0,p.ext), reach=f.w/2+size.w/2-3;
    let pos=null;
    // Search toward the hands, never through a closed door to the far side.
    for(const lift of [0,12,24]){for(let off=reach;off>=0;off-=4){const x=f.x+f.face*off,y=f.y-43-lift+size.h/2;if(!segBlocked(w,f.x,f.y-43,x,y-size.h/2)&&!w.blockers(p,x-size.w/2+.1,y-size.h+.1,x+size.w/2-.1,y-.1,[]).length){pos={x,y};break;}}if(pos)break;}
    if(!pos){dropCarry(w,f);p.armed=0;p.owner=0;p.team=-1;woodDeny(w,f);return false;}
    f.carry=null;p.carrier=0;p.ang=0;Object.assign(p,size,pos);if(FT.Carry)FT.Carry.release(p);
    const aim=woodReturnAim(p,target,f.face,f.woodReturnSpeed||10);
    p.vx=aim.vx;p.vy=aim.vy;p.av=f.face*.16/Math.max(1,p.mass/4);p.owner=f.id;p.team=f.team;p.armed=90;p.hitT={};p.token=0;p.grounded=false;p.ground=null;p.rest0=0;markPersonal(w,f,p);
    woodEvent(w,f,"woodreturn",{x:p.x,y:p.y-p.h/2,kind:p.kind,angle:Math.atan2(p.vy,p.vx),target:target?.id??0});return true;
  }
  FT.Woodrow={target:woodTarget,exchange:woodExchange,bank:woodBank,hold:WOOD_HOLD,impulse:woodImpulse,readout:woodReadout,amount:woodAmount,counterLive:woodCounterLive,returnAim:woodReturnAim};
  // ---------------------------------------------------------------- specials
  function trySpecial(w, f, P) {
    if(FT.fighters[f.char]?.momentum)return woodSpecial(w,f,P);
    if(FT.fighters[f.char]?.powers===false)return false;
    const d = f.spDir !== undefined ? f.spDir : f.held & 15;
    const S = P.specials, v = (d & B.down ? 1 : 0) - (d & B.up ? 1 : 0), h = (d & B.right ? 1 : 0) - (d & B.left ? 1 : 0);
    if (f.carry && f.carry.type === "fighter") return false;
    const myStop = w.stops.find(s => s.owner === f.id);
    if (v < 0) {
      if (f.lassoUsed && !f.grounded) { w.ev("deny",{id:f.id,x:f.x,y:f.y-90,room:f.room}); return false; }
      f.lassoUsed = true;
      if (h) f.face=h;
      f.netClimb=0;
      setState(f,"lasso"); f.netAim=h;
      w.ev("netcast", { id:f.id,x:f.x,y:f.y-50,room:f.room });
      return true;
    }
    if (v > 0) {
      const placed=w.cushions.find(c=>c.owner===f.id);
      if(placed?.queued){w.ev("deny",{id:f.id,x:f.x,y:f.y-60,room:f.room});return false;}
      if(!placed&&(f.carry || f.banner>=0)){w.ev("deny",{id:f.id,x:f.x,y:f.y-60,room:f.room});return false;}
      if(h)f.face=h;
      setState(f,placed?"cushionpop":"cushionplant");
      f.counterLive=false;f.crouch=false;f.fastFall=false;return true;
    }
    if (h) {
      f.face = h; f.ledAir = !f.grounded; f.ledFast = !!(myStop && myStop.room===f.room && myStop.t>0); setState(f, "led"); return true;
    }
    // Neutral: toggle the loose instrument, in flight or at rest.
    if (f.tromb) {
      if (!requestSlide(w, f)) w.ev("deny", { id: f.id, x: f.x, y: f.y - 90, room: f.room });
      return false;
    }
    if (f.banner >= 0) { w.ev("deny", { id: f.id, x: f.x, y: f.y - 90, room: f.room }); return false; }
    setState(f, "toss"); return true;
  }
  function specialPhysics(f, P, grav = 1) {
    if (f.grounded) f.vx = approach(f.vx, 0, 0.7);
    else { f.vx *= 0.97; f.vy = Math.min(f.vy + P.gravity * grav, P.fall); }
  }
  function doCushion(w,f,P){
    const S=P.specials.cushion, plant=f.state==="cushionplant";
    specialPhysics(f,P,.8);
    if(f.sf===(plant?S.plant:S.trigger)){
      if(plant)w.plantCushion(f);
      else w.triggerCushion(f);
    }
    if(f.sf>=(plant?S.plantEnd:S.triggerEnd))stand(f);
  }
  function cushionHit(w,c,d,x,y){
    const owner=w.fighter(c.owner), S=FT.fighters.canary.specials.cushion;
    if(!owner||!alive(d)||d.inv>0||d.spawnInv>0||d.frozen||w.roomLocked(d.room)||d.team===c.team&&d.id!==c.owner&&!w.opt.friendlyFire)return;
    const face=sign(d.x-c.x)||owner.face||1;
    const self=d.id===c.owner;
    const src={...owner,x:c.x-face*.01,face,hitIds:[],hitstop:0,stats:self?{dmg:0}:owner.stats};
    const hb={dmg:S.dmg,hs:22,bs:12,kb:[S.kb,-7],guard:"mid",knockdown:true};
    if(guards(d,src,hb)){setState(d,"gstun");d.hs=hb.bs;d.vx=face*3;d.hitstop=4;w.ev("block",{id:d.id,x,y,room:d.room,lvl:3});return;}
    applyHit(w,src,d,hb,3,"cushion",{x,y});
  }
  function doCounter(w, f, P) {
    const S = P.specials.counter;
    specialPhysics(f, P, 0.5);
    f.counterLive = f.sf >= S.s && f.sf < S.s + S.w;
    if (f.sf === S.s) w.ev("counterready",{id:f.id,x:f.x,y:f.y-40,room:f.room});
    if (f.sf >= S.s + S.w + S.r) { f.counterLive = false; stand(f); }
  }
  function counterTrigger(w, f, attacker) {
    const S = prof(f).specials.counter;
    f.counterLive = false; stand(f); f.inv = 3;
    if (!w.stops.some(s=>s.owner===f.id)) {
      const charged=f.stopCharge>=prof(f).stop.minCharge;
      const frames=charged?f.stopCharge:S.mini;
      f.stopCharge=0;
      w.beginStop(f,charged?"full":"mini",frames,true);
    }
    w.ev("counter", { id: f.id, x: f.x, y: f.y - 44, room: f.room, by: attacker ? attacker.id : 0 });
  }
  function doLed(w, f, P) {
    const S = P.specials.led, timing=FT.ledTiming(f,P);
    specialPhysics(f, P, 0.6);
    if (f.sf === timing.s) {
      const volley = w.nextId++;
      const air = !!f.ledAir && !f.grounded;
      const incomingVX = f.vx; // bulbs inherit pre-recoil motion, not the recoil itself.
      // Stratified random scatter: independent horizontal and vertical bands, shuffled
      // per cast. Host RNG is seeded for deterministic multiplayer/replays, not fixed arcs.
      const bands = Array.from({length:S.pieces},(_,i)=>i);
      const shuffle = a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(w.rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
      const horizontal=shuffle(bands.slice()), vertical=shuffle(bands.slice());
      const colors=["amber","white","red","green"];
      for (let i = 0; i < S.pieces; i++) {
        const r1=w.rng(),r2=w.rng(),r3=w.rng();
        // Equal angular sectors ensure the air fan actually covers a wide area,
        // rather than relying on independent speed bands that can cluster.
        const theta=(8+(vertical[i]+.2+.6*r2)*74/S.pieces)*Math.PI/180;
        const speed=8.0+(horizontal[i]+r1)*2.4/S.pieces;
        const vx=air ? Math.cos(theta)*speed : 1.8+(horizontal[i]+r1)*7.8/S.pieces;
        const vy=air ? Math.sin(theta)*speed : -(3.8+(vertical[i]+r2)*7.8/S.pieces);
        const p = w.addProp("led", f.x + f.face * ((air?17:15)+w.rng()*4), f.y - (air?32:18) + (r3 - 0.5) * 8, {
          owner: f.id, team: f.team, armed: 70, volley, life: S.life[0] + Math.floor(w.rng() * (S.life[1] - S.life[0])), variant: colors[Math.floor(w.rng()*colors.length)]
        });
        p.vx = air ? f.face * Math.max(.65, vx + Math.max(-1.2,Math.min(1.2,incomingVX * f.face * 0.3))) : f.face * vx + f.vx * 0.3; p.vy = vy; p.av = (w.rng() - 0.5) * 0.8;
        markPersonal(w, f, p);
      }
      if (air) {
        // A brief recoil, not a new jump: preserve stronger existing upward/backward motion.
        // Recovery + gravity make repeat casts lose altitude; no resource replenishment.
        const rel = f.vx * f.face;
        f.vx = f.face * Math.min(rel, Math.min(-1.15, Math.max(-2.2, rel - 1.4)));
        // The longer normal windup must not erase the little release hop.
        // Fast falls still get only the original bounded impulse.
        const lift=f.vy-4.2;
        f.vy = Math.min(f.vy, Math.max(-2.4, f.vy<=5 ? Math.min(-.65,lift) : lift));
        f.fastFall = false;
      }
      w.ev("led", { id: f.id, x: f.x + f.face * (air?19:16), y: f.y - (air?32:18), room: f.room, dir: f.face, ...(air?{air:true}: {}) });
    }
    // During personal time, reposition during the last part of the short recovery.
    // Keep the original facing/throw direction and the first recoil frames intact.
    if(f.ledFast&&f.sf>=timing.s+3&&w.stops.some(s=>s.owner===f.id&&s.room===f.room&&s.t>0)){
      const h=horiz(f);if(h)f.vx=approach(f.vx,h*(f.grounded?P.run:P.airMax)*.65,f.grounded?P.accel:P.airAccel);
    }
    if (f.sf >= timing.s + timing.r) stand(f);
  }
  function requestSlide(w, f) {
    const t = w.prop(f.tromb);
    if (!t || t.dead || t.carrier || t.slideRequest || t.instrumentOwner!==f.id) return false;
    // Queue on the physical body. A frozen instrument executes only after thaw.
    t.slideRequest = f.id;
    return true;
  }
  function doToss(w, f, P, prevSF) {
    const S = P.specials.trombone;
    specialPhysics(f, P, 0.7);
    if (prevSF < S.s && f.sf >= S.s) {
      const p = w.addProp("trombone", f.x + f.face * 26, f.y - 40, { owner: f.id, team: f.team, armed: 80, instrumentOwner: f.id });
      p.vx = f.face * S.vx + f.vx * 0.35; p.vy = f.grounded ? S.vy : -2.6; p.av = f.face * 0.21; p.ang = 0;
      // Mirror the successful leftward throw, including the actual slide end.
      // Local +X is the slide tip in the original artwork.
      p.flip = f.face > 0 ? 1 : 0;
      f.tromb = p.id;
      markPersonal(w, f, p);
      w.ev("toss", { id: f.id, x: p.x, y: p.y, room: f.room, kind: "trombone" });
    }
    if (f.sf > S.s && has(f, "special") && dirOf(f, "special") === 0 && f.tromb) {
      use(f, "special"); requestSlide(w, f);
    }
    if (f.sf >= S.s + S.r) stand(f);
  }
  function segBlocked(w, x0, y0, x1, y1, ignore=null) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8);
    const tmp = [];
    for (let i = 1; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      if (w.blockers(null, x - 1, y - 1, x + 1, y + 1, tmp).some(s => s.type !== "prop" && s.ref !== ignore)) return true;
    }
    return false;
  }
  // A net is an actual bounded climb surface, shared by all teammates.
  const netOverlaps=(n,f)=>f.x+f.w/2>n.x0 && f.x-f.w/2<n.x1 && f.y>n.y0 && f.y-height(f)<n.y1;
  function doNetCast(w,f,P,prevSF) {
    const S=P.specials.net;
    specialPhysics(f,P,0.35);
    if(prevSF<S.s&&f.sf>=S.s) {
      const r=C.areas[f.room]; if(!r)return;
      // Aim shifts the net sideways; find a clear rectangular span in this room.
      // Prefer tall/wide spans, shorten beside solid walls, and keep a compact emergency option.
      let chosen=null;
      for(const [width,len] of [[108,198],[84,162],[60,114],[48,78]]) {
        for(const shift of [f.netAim*44,0,-f.face*30,f.face*30]) {
          const cx=clamp(f.x+shift,r.x0+width/2+3,r.x1-width/2-3);
          const y1=clamp(f.y-12,r.y0+len+3,r.y1-3), y0=y1-len;
          const n={x0:cx-width/2,x1:cx+width/2,y0,y1};
          if(w.blockers(null,n.x0,n.y0,n.x1,n.y1,[]).some(b=>b.type!=="prop"))continue;
          if(segBlocked(w,f.x,f.y-45,cx,y1-20))continue;
          chosen=n; break;
        }
        if(chosen)break;
      }
      if(chosen){
        const cx=(chosen.x0+chosen.x1)/2;
        const anchors=w.anchors.filter(a=>a.y<=chosen.y0 && chosen.y0-a.y<=80 && Math.abs(a.x-cx)<=60 && !segBlocked(w,cx,chosen.y0,a.x,a.y+3)).sort((a,b)=>Math.hypot(a.x-cx,a.y-chosen.y0)-Math.hypot(b.x-cx,b.y-chosen.y0));
        if(anchors.length){chosen.ax=anchors[0].x;chosen.ay=anchors[0].y;}
        w.nets=w.nets.filter(n=>n.owner!==f.id);
        w.nets.push({...chosen,id:w.nextId++,owner:f.id,team:f.team,room:f.room,life:S.life,age:0,hp:S.hp,maxHp:S.hp,escaped:[]});
        w.ev("netdeploy",{id:f.id,x:(chosen.x0+chosen.x1)/2,y:chosen.y0,room:f.room});
      } else w.ev("deny",{id:f.id,x:f.x,y:f.y-50,room:f.room});
    }
    if(f.sf>=S.s+S.r)stand(f);
  }
  function tryNet(w,f){
    if(f.netDetach>0 || f.carry?.type==="fighter")return false;
    const n=w.nets.find(n=>n.team===f.team && n.room===f.room && n.age>=6 && netOverlaps(n,f) && !segBlocked(w,f.x,f.y-40,clamp(f.x,n.x0+8,n.x1-8),clamp(f.y-40,n.y0+5,n.y1-5)));
    if(!n)return false;
    setState(f,"climb");f.netClimb=n.id;f.netTravel=0;f.ladder=-1;f.grounded=false;f.ground=null;f.vx=f.vy=0;f.fastFall=false;f.crouch=false;
    return true; // Climbing a net restores neither net use nor aerial movement resources.
  }
  function doNetClimb(w,f,P){
    const n=w.nets.find(n=>n.id===f.netClimb && n.room===f.room);
    const leave=()=>{f.netClimb=0;f.netDetach=12;setState(f,"air");};
    if(!n){leave();f.vx=f.vy=0;return;}
    if(has(f,"jump")){use(f,"jump");leave();f.vy=-8;f.vx=horiz(f)*4;return;}
    if(has(f,"special")){f.spDir=dirOf(f,"special");use(f,"special");if(trySpecial(w,f,P)){f.netClimb=0;f.spDir=undefined;return;}f.spDir=undefined;}
    if(f.banner>=0&&(has(f,"pass")||has(f,"grab"))){const drop=has(f,"grab")&&vert(f)>0;use(f,"pass");use(f,"grab");if(drop)w.dropBanner(w.banners[f.banner],f);else w.passBanner(f,{x:horiz(f),y:vert(f)});}
    let h=horiz(f),v=vert(f),speed=3.6/(Math.hypot(h,v)||1)*carryMul(f);
    let nx=clamp(f.x+h*speed,n.x0+8,n.x1-8),ny=clamp(f.y+v*speed,n.y0+28,n.y1+38);
    if(w.blockers(f,nx-f.w/2,ny-height(f),nx+f.w/2,ny-1,[]).length){nx=f.x;ny=f.y;}
    f.vx=nx-f.x;f.vy=ny-f.y;f.netTravel=(f.netTravel||0)+(Math.abs(f.vy)>0?-f.vy:f.vx);f.x=nx;f.y=ny;
    if(h)f.face=h;
    if(f.sf%12===0&&(f.vx||f.vy))w.ev("rung",{id:f.id,x:f.x,y:f.y,room:f.room});
    if(v>0&&f.y>=n.y1+37){leave();f.vy=2;}
  }
  function doNetted(w,f,P){
    const n=w.nets.find(n=>n.id===f.netTrap);
    const free=()=>{if(n&&!n.escaped.includes(f.id))n.escaped.push(f.id);f.netTrap=0;f.netMash=0;stand(f);};
    if(!n||n.room!==f.room){free();return;}
    f.vx=f.vy=0;
    // Only fresh key presses count. A held input cannot escape automatically.
    const mask=B.left|B.right|B.up|B.down|B.jump|B.light|B.medium|B.heavy|B.grab|B.special|B.dash;
    let edges=(f.held&~f.prevHeld)&mask;while(edges){f.netMash++;edges&=edges-1;}
    if(f.netMash>=P.specials.net.mash||f.sf>=P.specials.net.trapMax){free();w.ev("netescape",{id:f.id,x:f.x,y:f.y-40,room:f.room});}
  }
  function netFrozen(w,n){return w.roomLocked(n.room)||w.stops.some(s=>s.room===n.room)&&!w.stops.some(s=>s.room===n.room&&s.owner===n.owner);}
  function damageNet(w,n,amount,x,y){
    if(n.life<=0)return;
    if(netFrozen(w,n)){n.pendingDamage=(n.pendingDamage||0)+amount;w.ev("netstrike",{id:n.id,x,y,room:n.room,frozen:true});return;}
    n.hp=(n.hp??n.maxHp??2)-amount;
    w.ev(n.hp<=0?"netbreak":"netstrike",{id:n.id,x,y,room:n.room});
    if(n.hp<=0)n.life=0;
  }
  function trapInNet(w,n,f){
    if(n.life<=0||n.age<6||netFrozen(w,n)||!alive(f)||f.frozen||f.team===n.team||f.room!==n.room||f.netTrap||f.heldBy||f.inv>0||f.spawnInv>0||n.escaped.includes(f.id)||!netOverlaps(n,f))return false;
    if(["down","getup","ko","dead"].includes(f.state))return false;
    if(segBlocked(w,f.x,f.y-height(f)/2,clamp(f.x,n.x0+2,n.x1-2),clamp(f.y-height(f)/2,n.y0+2,n.y1-2)))return false;
    const launched=HIT_STATES.has(f.state);
    if(f.carry||f.banner>=0)dropCarry(w,f);
    if(f.state==="hold"){const victim=w.fighter(f.holdId);if(victim&&victim.heldBy===f.id){victim.heldBy=0;stand(victim);}f.holdId=0;}
    f.netClimb=0;f.netTrap=n.id;f.netMash=0;f.vx=f.vy=0;f.counterLive=false;f.kd=f.trip=f.wbFlag=f.gbFlag=false;setState(f,"netted");
    w.ev("nettrap",{id:f.id,x:f.x,y:f.y-40,room:f.room,launched});return true;
  }
  // Check actual collision-resolved movement substeps so a launched fighter cannot
  // tunnel through a narrow net. Never catch via a line through a solid wall.
  function catchLaunched(w,f){return HIT_STATES.has(f.state)&&w.nets.some(n=>trapInNet(w,n,f));}
  function updateNets(w){
    for(const n of w.nets){
      const owner=w.fighter(n.owner);if(!owner||!alive(owner)){n.life=0;continue;}
      if(n.life<=0||netFrozen(w,n))continue;
      if(n.pendingDamage){const damage=n.pendingDamage;delete n.pendingDamage;damageNet(w,n,damage,(n.x0+n.x1)/2,(n.y0+n.y1)/2);if(n.life<=0)continue;}
      n.age++;n.life--;if(n.age<6||n.life<=0)continue;
      // A fighter can be caught again only after actually leaving the net.
      n.escaped=n.escaped.filter(id=>{const f=w.fighter(id);return f&&f.room===n.room&&netOverlaps(n,f);});
      for(const f of w.fighters) trapInNet(w,n,f);

    }
    w.nets=w.nets.filter(n=>n.life>0);
    for(const f of w.fighters){
      if(!f.frozen && f.netClimb && !w.nets.some(n=>n.id===f.netClimb)){f.netClimb=0;f.netDetach=12;if(f.state==="climb"){f.vx=f.vy=0;setState(f,"air");}}
      if(!f.frozen && f.netTrap && !w.nets.some(n=>n.id===f.netTrap)){f.netTrap=f.netMash=0;if(f.state==="netted"){f.vx=f.vy=0;stand(f);}}
      if(f.netTrap&&f.state!=="netted"){const n=w.nets.find(n=>n.id===f.netTrap);if(n&&!n.escaped.includes(f.id))n.escaped.push(f.id);f.netTrap=0;}
      if(f.netClimb&&f.state!=="climb")f.netClimb=0;
    }
  }
  // ---------------------------------------------------------------- time stop
  function tryAbility(w, f, P) {
    if(FT.fighters[f.char]?.momentum)return false;
    if(FT.fighters[f.char]?.powers===false)return false;
    const mine = w.stops.find(s => s.owner === f.id);
    if (mine) {
      if (w.tick - Math.max(mine.start,mine.entryUntil||0) >= P.stop.minCancel) {w.endStop(mine, "manual");if(w.roomLocked(f.room))return true;}
      return false;
    }
    if (f.stopCharge < P.stop.minCharge) {
      f.stopCharge=0;
      f.crouch=false; f.fastFall=false;
      setState(f,"stopwind");
      w.ev("stopwind", { id:f.id,x:f.x,y:f.y-50,room:f.room });
      return true;
    }
    if (f.stopCharge < P.stop.minCharge) { w.ev("deny", { id:f.id,x:f.x,y:f.y-90,room:f.room }); return false; }
    f.timePose=FT.TimePosePair(w.opt.seed,w.tick,f.id);
    f.crouch=false; f.fastFall=false; setState(f,"stopcast"); return true;
  }
  function doStopWind(w, f, P) {
    // Release locks this single rev. The next E press always spends a valid bank.
    if (!held(f,"ability")) { use(f,"ability"); stand(f); return; }
    // A held rev can transition into a deliberate momentum slide, without restarting its charge.
    if(!P.legacy&&f.grounded&&slideAllowed(f)&&held(f,"down")&&!held(f,"guard")&&horiz(f)&&has(f,"dash")){use(f,"dash");startSlide(w,f,P,horiz(f),true);return;}
    // Countering during a rev also ends the charging session.
    if (has(f,"special") && (dirOf(f,"special") & B.down) && !(dirOf(f,"special") & B.up)) {
      f.spDir=dirOf(f,"special"); use(f,"special"); const ok=trySpecial(w,f,P); f.spDir=undefined;
      if(ok){use(f,"ability");return;}
    }
    f.stopCharge = Math.min(P.stop.frames, f.stopCharge + P.stop.revRate);
    const h=horiz(f), mul=P.stop.revMove*carryMul(f);
    if(h) f.face=h;
    f.vx=approach(f.vx,h*(f.grounded?P.run:P.airMax)*mul,f.grounded?P.accel:P.airAccel);
    f.crouch=false;
    if(!f.grounded) f.vy=Math.min(f.vy+P.gravity,P.fall);
    if(f.grounded && has(f,"jump")){use(f,"jump");f.grounded=false;f.ground=null;f.vy=P.shortHop;f.y-=1;}
    // Keep the rev pose and capped walking speed while E is held, even at full charge.
  }
  function doStopCast(w,f,P) {
    // Interruptible spin startup after input; a hit during startup interrupts without spending.
    specialPhysics(f,P);
    if(f.sf>=P.stop.startup){f.stopReady=f.stopCharge;stand(f);}
  }
  // Same-tick activations resolve together. A denied attempt does not consume stored charge.
  function resolveStops(w) {
    for(const f of w.fighters.filter(f=>f.stopReady)){
      const frames=f.stopReady; f.stopReady=0;
      if(w.roomResuming(f.room)||!alive(f)||frames<prof(f).stop.minCharge||w.stops.some(s=>s.owner===f.id))continue;
      f.stopCharge=0;w.beginStop(f,"full",frames,true);
    }
  }
  // ---------------------------------------------------------------- hits
  function hurt(f) {
    const h = height(f);
    return { x0: f.x - f.w / 2, x1: f.x + f.w / 2, y0: f.y - h, y1: f.y };
  }
  // Baked only: never depend on renderer state, cosmetic physics or frame rate.
  function hurtBoxes(f) {
    const m=f.state==='attack'&&prof(f).moves[f.move];
    if(!m||!m.bakedHurt||FT.moveHitboxes(m)!==m.bakedHit||f.chain?.some(x=>['throw','throwprop','throwally','throwbanner'].includes(x))||f.carry||f.heldBy||f.banner>=0)return [hurt(f)];
    const boxes=m.bakedHurt[f.sf];return boxes?.length?boxes.map(b=>hitRect(f,b)):[hurt(f)];
  }
  function hitRect(f, hb) {
    const x0 = f.face > 0 ? f.x + hb.x0 : f.x - hb.x1, x1 = f.face > 0 ? f.x + hb.x1 : f.x - hb.x0;
    return { x0, x1, y0: f.y + hb.y0, y1: f.y + hb.y1 };
  }
  const contactKey=(d,hb)=>hb.pulse===undefined?d.id:`pulse:${hb.pulse}:${d.id}`;
  function activeBoxes(f) {
    if (f.state !== "attack" || f.frozen || f.hitstop > 0 || f.chain?.some(x=>["throwbanner","throwally","throwprop","throw"].includes(x))) return [];
    const m = prof(f).moves[f.move]; if (!m) return [];
    return (FT.moveHitboxes?FT.moveHitboxes(m):m.hit).filter(h => f.sf >= h.f0 && f.sf <= h.f1).map(h => ({ hb: h, r: hitRect(f, h), lvl: m.lvl }));
  }
  function stompReaches(w, a, d, hb) {
    if (!hb.otg || !a.grounded || a.room !== d.room || Math.abs(a.y-d.y)>8) return false;
    if (d.state === "down" && (!d.grounded || d.otgSpent || d.inv <= 16)) return false;
    if (a.ground !== d.ground && (a.ground?.mass || d.ground?.mass)) return false;
    return !segBlocked(w,a.x,a.y-8,d.x,d.y-8);
  }

  function sweptStrike(w,a,d,hb,r){
    const p=a.blitzPrev,dx=a.x-(p?.x??a.x),dy=a.y-(p?.y??a.y);
    const sweep=(blitzMove(a)||a.ownerId!==undefined)&&p?.room===a.room&&p.face===a.face&&p.serial===a.atkSerial&&p.state==='attack'&&Math.hypot(dx,dy)<=85;
    for(const b of hurtBoxes(d)){
      let t=1;
      if(!U.overlap(r,b)){
        if(!sweep)continue;
        let lo=0,hi=1;for(const [v,min,max,bl,bh] of [[dx,r.x0-dx,r.x1-dx,b.x0,b.x1],[dy,r.y0-dy,r.y1-dy,b.y0,b.y1]]){
          if(Math.abs(v)<1e-8){if(max<=bl||min>=bh){lo=2;break;}}else{const q=(bl-max)/v,z=(bh-min)/v;lo=Math.max(lo,Math.min(q,z));hi=Math.min(hi,Math.max(q,z));}}
        if(lo>hi)continue;t=clamp(lo+1e-5,0,1);
      }
      const xoff=dx*(t-1),yoff=dy*(t-1),cx=(Math.max(r.x0+xoff,b.x0)+Math.min(r.x1+xoff,b.x1))/2,cy=(Math.max(r.y0+yoff,b.y0)+Math.min(r.y1+yoff,b.y1))/2;
      if((blitzMove(a)||a.ownerId!==undefined)&&segBlocked(w,a.x+xoff,a.y+yoff-height(a)*.5,cx,cy))continue;
      return {x:cx,y:cy};
    }return null;
  }
  function propStrikeContact(w,a,p,pr,r){
    const q=a.blitzPrev,dx=a.x-(q?.x??a.x),dy=a.y-(q?.y??a.y);
    const sweep=a.char==='dummy'&&(blitzMove(a)||a.ownerId!==undefined)&&q?.room===a.room&&q.face===a.face&&q.serial===a.atkSerial&&q.state==='attack'&&Math.hypot(dx,dy)<=85;
    const broad=sweep?{x0:r.x0-Math.max(0,dx),x1:r.x1-Math.min(0,dx),y0:r.y0-Math.max(0,dy),y1:r.y1-Math.min(0,dy)}:r;
    if(!U.overlap(broad,pr))return null;
    const steps=sweep?Math.max(1,Math.ceil(Math.hypot(dx,dy)/4)):1;
    for(let i=sweep?0:1;i<=steps;i++){
      const u=sweep?i/steps-1:0,ox=dx*u,oy=dy*u,b={x0:r.x0+ox,x1:r.x1+ox,y0:r.y0+oy,y1:r.y1+oy};
      if(!U.overlap(b,pr)||!FT.propOverlaps(p,b))continue;
      const x=clamp(a.x+ox,Math.max(b.x0,pr.x0),Math.min(b.x1,pr.x1)),y=clamp(a.y+oy-height(a)/2,Math.max(b.y0,pr.y0),Math.min(b.y1,pr.y1));
      if(!segBlocked(w,a.x+ox,a.y+oy-height(a)/2,x,y))return {x,y};
    }return null;
  }
  function strikeProps(w,a,hb,r,lvl,owner){
        for (const p of w.props) {
          if(p.kind==="stickyNote")continue;
          if (p.room!==a.room || p.carrier || p.dead || a.hitIds.includes(-p.id)) continue;
          const pr = { x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: p.y - p.h, y1: p.y };
          const offset=w.recessSpan?Math.round((p.x-a.x)/w.recessSpan)*w.recessSpan:0;
          const near=offset?{...a,x:a.x+offset,blitzPrev:a.blitzPrev?{...a.blitzPrev,x:a.blitzPrev.x+offset}:null}:a;
          const rect=offset?{...r,x0:r.x0+offset,x1:r.x1+offset}:r;
          const contact=propStrikeContact(w,near,p,pr,rect);if(!contact)continue;
          const {x:px,y:py}=contact;
          a.hitIds.push(-p.id);
          // Swatting a bulb primes it; its fuse only runs in its own time domain.
          if(p.kind==="led"){w.primeLed(p,"strike");continue;}
          const k = 6 / Math.sqrt(Math.max(0.5, p.mass));
          const kb = hb.propKb || hb.kb;
          let vx = a.face * kb[0] * k + (a.char==="dummy"?0:a.vx * 0.3);
          // Blocking is a collision property, not an infinite vertical mass. Keep
          // ordinary sideways pushes grounded, but let deliberate rising attacks lift
          // solid props when their mass permits. Heavy cabinets resist weak launches.
          const rising = /^(j)?8[LMH]$/.test(a.move) || hb.launch;
          const lift = rising ? Math.max(0, -kb[1] * k - p.mass * 0.10) : 0;
          let vy = p.block ? -lift : Math.min(kb[1] * k - 2.5, -2);
          const powered=a.char==="dummy"&&!p.frozen&&p.kind!=="debris";
          if(powered)[vx,vy]=woodContactVector(w,a,owner,p,vx,vy);
          // Solid furniture uses the actual overlap point; loose items retain
          // their established throw spin, including stopped-time cancellation.
          const cx=a.char==="dummy"?px:(Math.max(r.x0,pr.x0)+Math.min(r.x1,pr.x1))/2,cy=a.char==="dummy"?py:(Math.max(r.y0,pr.y0)+Math.min(r.y1,pr.y1))/2;
          const av = p.block ? FT.propSpin(p,vx,vy,cx,cy) : a.face * 0.3 / Math.max(1, p.mass / 4);
          // Frozen objects keep their pose; every strike adds its impulse to stored velocity.
          // Cap only extreme accumulated speeds to keep collision substeps bounded.
          if (p.frozen) {
            p.vx += vx; p.vy += vy; p.av = clamp(p.av + av, -2, 2);
            const speed = Math.hypot(p.vx, p.vy);
            if (speed > 60) { p.vx *= 60 / speed; p.vy *= 60 / speed; }
          } else {
            p.vx = vx;
            // A horizontal strike against an already airborne solid prop must not
            // erase its fall or lift. A rising strike supplies the upward impulse.
            if (powered || !p.block || p.grounded || lift > 0) p.vy = vy;
            p.av = av;
          }
          if (!p.block || p.vy < 0) { p.grounded = false; p.ground = null; p.rest0 = 0; }
          p.owner = owner.id; p.team = owner.team; p.armed = 50; p.hitT = {};
          if (p.kind === "trombone") p.armed = 30;
          const impact = hb.dmg * 10 * (lvl / 2);
          if (p.frozen) {
            // No personal-time release for a strike: even destruction waits for resume.
            (p.stopImpacts ||= []).push(impact);
          } else {
            markPersonal(w, owner, p);
            w.propImpact(p, impact, "strike");
          }
          w.ev("strikeprop", { ...(w.opt.recess?{by:a.id}:{}), id:p.id, x:px, y:py, room:p.room, kind:p.kind, mat:p.mat, lvl, frozen:!!p.frozen, dir:a.face });
          if (!a.hitAny && !blitzMove(a) && a.ownerId===undefined) a.hitstop = Math.max(a.hitstop, 3);
        }
  }
  function resolveHits(w) {
    const F = w.fighters, cand = [];
    const boxes = new Map();
    for (const a of F) boxes.set(a, activeBoxes(a));
    // clashes: active boxes meeting before either has connected
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
      const a = F[i], b = F[j];
      if (a.team === b.team || a.hitAny || b.hitAny) continue;
      const A = boxes.get(a), Bx = boxes.get(b);
      if (!A.length || !Bx.length) continue;
      if (A.some(x => Bx.some(y => U.overlap(x.r, y.r)))) {
        for (const f of [a, b]) { setState(f, "clash"); f.hs = 10; f.hitstop = 8; f.vx = -f.face * 3.5; }
        boxes.set(a, []); boxes.set(b, []);
        w.ev("clash", { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 44, room: a.room });
      }
    }
    for (const a of F) {
      captureResidual(w,a,boxes.get(a));
      for (const { hb, r, lvl } of boxes.get(a)) {
        for (const d of F) {
          if (d === a || w.roomLocked(d.room) || !alive(d) || a.hitIds.includes(contactKey(d,hb))) continue;
          if (d.team === a.team && !w.opt.friendlyFire) continue;
          if (d.spawnInv > 0 || d.state === "door" && d.sf >= 7 || d.heldBy === a.id) continue;
          if (hb.otg && (!a.grounded || a.room !== d.room || segBlocked(w,a.x,a.y-8,d.x,d.y-8))) continue;
          if (d.state === "down" ? !stompReaches(w,a,d,hb) : d.inv > 0) continue;
          const offset=w.recessSpan?Math.round((d.x-a.x)/w.recessSpan)*w.recessSpan:0;
          const near=offset?{...a,x:a.x+offset,blitzPrev:a.blitzPrev?{...a.blitzPrev,x:a.blitzPrev.x+offset}:null}:a;
          const rect=offset?{...r,x0:r.x0+offset,x1:r.x1+offset}:r;
          const contact=sweptStrike(w,near,d,hb,rect);
          if(contact)cand.push({a,d,hb,lvl,move:a.move,contact});
        }
        // Enemy rope net takes one damage per attack instance, not per active frame.
        for(const n of w.nets){
          if(n.team===a.team||n.room!==a.room||n.life<=0||n.age<6||a.hitIds.includes("n"+n.id)||!U.overlap(r,n))continue;
          const x=clamp(a.x,n.x0+2,n.x1-2),y=clamp(a.y-height(a)/2,n.y0+2,n.y1-2);
          if(segBlocked(w,a.x,a.y-height(a)/2,x,y))continue;
          a.hitIds.push("n"+n.id);damageNet(w,n,lvl>=3?2:1,x,y);
          if(!a.hitAny)a.hitstop=Math.max(a.hitstop,3);
        }
        for(const sw of C.switches){
          const id="sw"+sw.id;if(a.hitIds.includes(id)||!U.overlap(r,w.switchBox(sw)))continue;
          if(segBlocked(w,a.x,a.y-height(a)/2,sw.x,sw.y-61))continue;
          a.hitIds.push(id);w.hitLift(sw);
        }
        strikeProps(w,a,hb,r,lvl,a);
        // A real hitbox must reach the material; do not strike through another wall.
        for (const k of C.breakables) {
          const st = w.breaks[k.id]; if (st.broken || a.hitIds.includes("b" + k.id) || !U.overlap(r,k)) continue;
          const x=clamp(a.x,k.x0,k.x1),y=clamp(a.y-height(a)/2,Math.max(k.y0,r.y0),Math.min(k.y1,r.y1));
          if(segBlocked(w,a.x,a.y-height(a)/2,x,y,k))continue;
          a.hitIds.push("b"+k.id);
          w.damageBreakable(k,Math.max(8,hb.dmg*4+lvl*5),a.room);
          a.hitstop=Math.max(a.hitstop,3);
        }
        for(const d of [...C.doors,...(C.backgroundDoorLeaves||[]).filter(l=>l.room===a.room)]){
          const key=(d.background?"bd":"d")+d.id;
          if(w.doorState(d).state!=="closed"||a.hitIds.includes(key)||!U.overlap(r,d))continue;
          if(w.roomLocked(d.a)||w.roomLocked(d.b))continue;
          const x=clamp(a.x,d.x0,d.x1),y=clamp(a.y-height(a)/2,Math.max(d.y0,r.y0),Math.min(d.y1,r.y1));
          if(segBlocked(w,a.x,a.y-height(a)/2,x,y,d))continue;
          a.hitIds.push(key);w.strikeDoor(d,a,lvl,r);a.hitstop=Math.max(a.hitstop,3);
        }
      }
    }
    // apply simultaneously (trades allowed)
    for (const c of cand) resolveOne(w, c.a, c.d, c.hb, c.lvl, c.move, c.contact);
  }
  function guards(d, a, hb) {
    if (d.state !== "guard" && d.state !== "gstun") return false;
    if (d.frozen && d.state !== "guard") return false;
    // Guard covers every horizontal approach, including cross-ups and projectiles.
    // Height rules and throw vulnerability are unchanged.
    const type = hb.guard || "mid";
    if (!d.grounded) return type !== "low";
    if (type === "low" && !d.crouch) return false;
    if (type === "high" && d.crouch) return false;
    return true;
  }
  function blitzProtected(w,d){return (d.blitzRestUntil||0)>w.tick;}
  function resolveOne(w, a, d, hb, lvl, moveId, contact) {
    if (w.roomLocked(d.room) || w.roomLocked(a.room)) return;
    if (a.hitIds.includes(contactKey(d,hb)) && moveId !== "throw" || a.state==="grabbed"&&a.heldBy || d.state==="grabbed"&&d.heldBy===a.id) return;
    if (hb.otg && d.state === "down") {
      if (!stompReaches(w,a,d,hb)) return;
      a.hitIds.push(contactKey(d,hb));
      d.otgSpent=true;
      applyHit(w,a,d,hb,lvl,moveId,contact,true);
      return;
    }
    if (hb.otg && (d.inv>0 || d.spawnInv>0 || !alive(d))) return;
    a.hitIds.push(contactKey(d,hb));
    // A barrage owns its victim for the whole string: later pulses of the SAME attack keep connecting; the rest window starts after the final pulse.
    const barrageKey=hb.pulse!==undefined&&a.char==='dummy'?a.id+':'+a.atkSerial:null;
    if((blitzMove(a)||hb.pulse!==undefined)&&blitzProtected(w,d)&&!(barrageKey&&d.blitzBarrage===barrageKey))return;
    if(barrageKey)d.blitzBarrage=barrageKey;
    // Woodrow's counter only catches a reachable enemy's physical strike, not a grab.
    if(!hb.throwHit&&woodGrabCounter(w,d,a)){return;}
    // Canary's counter stance consumes the attack instance without damage (throws excluded).
    if (d.state === "counter" && d.counterLive && !hb.throwHit) {
      a.hitAny = true; a.blocked = true;
      counterTrigger(w, d, a);
      return;
    }
    if (guards(d, a, hb)) {
      const parry = d.state === "guard" && d.guardT <= 6 && d.parryCd <= 0 && !d.frozen;
      w.stopContact(a.id, d.id);
      if (parry) {
        for(const e of w.residualTrails||[])if(e.ownerId===a.id&&e.serial===a.atkSerial&&e.boxes.some(b=>b.hb.pulse===hb.pulse))e.life=0;
        // A clean parry must create a real punish opportunity, not launch the
        // runner safely out of counterattack range at stored overdrive speed.
        if(blitzMove(a)){woodBreakBeat(a);a.woodFlow=0;a.vx=clamp(a.vx,-2,2);a.vy=clamp(a.vy,-2,2);a.woodPending=null;a.separationPending=null;a.blitzPrepare=null;}
        setState(a, "parried"); a.hs = 22; a.hitstop = 10; d.hitstop = 8; d.guardT = 99;
        w.ev("parry", { id: d.id, x: contact.x, y: contact.y, room: d.room });
        a.hitAny = true; a.blocked = true; return;
      }
      setState(d, "gstun"); d.hs = hb.bs || 8; if(blitzMove(a)||hb.pulse!==undefined)d.blitzRestUntil=w.tick+d.hs+8; d.vx = sign((w.recessSpan?FT.NonCannon.ringDelta(d.x,a.x,w.recessSpan):d.x-a.x)||a.face) * (hb.blockPush ?? (1.6 + lvl * 0.9));
      d.hitstop = 3 + lvl; a.hitstop = blitzMove(a)||hb.pulse!==undefined?0:d.hitstop; a.hitAny = true; a.blocked = true;
      w.ev("block", { id: d.id, x: contact.x, y: contact.y, room: d.room, lvl });
      return;
    }
    a.hitAny=true;a.confirmId=d.id;
    if((moveId==="kineticPunch"||moveId==="kineticPunchAir")&&a.char==="dummy"&&!a.hitIds.includes("kineticSpend")){
      a.hitIds.push("kineticSpend");const spend=Math.min(woodBank(a),FT.fighters.dummy.wood.punchSpend,Math.max(0,d.mass)*12);
      if(spend>0){a.woodBank=Math.max(0,woodBank(a)-spend);if(a.woodBank<1e-6)a.woodBankAngle=null;
        hb={...hb,dmg:hb.dmg+Math.round(spend/180*8),kb:[hb.kb[0]+spend/d.mass,hb.kb[1]],slam:spend>=90};
        woodEvent(w,a,"woodpunch",{x:contact.x,y:contact.y,amount:spend});}
    }
    applyHit(w, a, d, hb, lvl, moveId, contact);
  }
  function applyHit(w, a, d, hb, lvl, moveId, contact, prone=false) {
    const cx=contact?.x ?? d.x, cy=contact?.y ?? (d.y-height(d)*.55);
    d.lastHitY=cy-d.y; d.hitLow=hb.guard==="low" || d.lastHitY>-30; d.lastHitDir=sign(d.x-a.x)||a.face||1;
    if (!prone && (!inHitstun(d) || d.state === "grabbed" && !hb.throwHit)) { d.combo = { hits: 0, used: {}, wb: false, gb: false, grav: 1, dmg: 0 }; }
    const c = d.combo;
    c.hits++;
    const scale = c.hits <= 2 ? 1 : Math.max(0.35, 1 - (c.hits - 2) * 0.1);
    const rep = c.used[moveId] || 0; c.used[moveId] = rep + 1;
    const amb = !prone && a && (a.ambushT || 0) > w.tick;
    const rawDmg = Math.max(1, Math.round((prone?Math.min(hb.dmg,5):hb.dmg) * scale * (amb ? FT.AMBUSH_BONUS : 1)));
    if (amb) { a.ambushT = 0; w.ev('ambush', { id: a.id, target: d.id, x: d.x, y: d.y, room: d.room }); }
    const dmg = hb.led ? Math.min(d.hp,rawDmg) : rawDmg;
    d.hp = Math.max(0, d.hp - dmg); c.dmg += dmg;
    if(prone){
      d.lastHitBy=a.id;
      a.stats.dmg+=dmg;
      a.hitstop=Math.max(a.hitstop,8);
      w.ev("hit",{id:d.id,by:a.id,x:cx,y:cy,room:d.room,lvl,dmg,dir:d.lastHitDir,angle:Math.PI/2,move:moveId,char:a.char,combo:c.hits,residual:a.ownerId!==undefined,impact:"normal"});
      w.stopContact(a.id,d.id);
      if(d.hp<=0)ko(w,d,a);
      return;
    }
    let hs = hb.hs * Math.max(0.45, 1 - 0.055 * (c.hits - 1)) * Math.pow(0.62, rep);
    hs = Math.max(8, Math.round(hs));
    const barrage=hb.pulse!==undefined&&a.char==='dummy';
    const blitz=blitzMove(a)||a.ownerId!==undefined&&a.char==='dummy'||barrage;
    if(blitz){
      if(!inHitstun(d)||w.tick-(d.blitzComboStart??-999)>90){d.blitzComboStart=w.tick;d.blitzHits=0;}
      if(!barrage||hb.pulse===0)d.blitzHits=(d.blitzHits||0)+1;   // a string counts once, not per pulse
      if(barrage&&FT.fighters.dummy.moves[moveId]?.hit){
        // Hitstun must span the gap to the next pulse (3-5 frames) so the string never drops; rest only after the last pulse.
        const last=hb.pulse===FT.fighters.dummy.moves[moveId].hit.length-1;
        hs=Math.max(hs,last?hs:7);
        if(last||d.blitzHits>=3)d.blitzRestUntil=w.tick+hs+22;
      }else{
        hs=Math.min(hs,Math.max(4,30-(w.tick-d.blitzComboStart)));
        if(d.blitzHits>=3||w.tick-d.blitzComboStart+hs>=30)d.blitzRestUntil=w.tick+hs+22;
      }
    }
    let kx = hb.kb[0] * a.face, ky = hb.kb[1];
    // directional influence: a small steer of the launch angle
    const h = horiz(d), v = vert(d);
    if ((h || v) && !d.frozen) {
      const ang = Math.atan2(ky, kx), mag = Math.hypot(kx, ky);
      const want = Math.atan2(v, h);
      let diff = want - ang; while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI;
      const steer = clamp(diff, -0.17, 0.17) * Math.abs(Math.sin(diff));
      kx = Math.cos(ang + steer) * mag; ky = Math.sin(ang + steer) * mag;
    }
    if (d.carry || d.banner >= 0) dropCarry(w, d);
    d.bodyThrow=null;
    if (d.state === "door") { d.door = null; }
    if (d.state === "climb") d.ladder = -1;
    if (d.heldBy && d.state === "carried") { const c2 = w.fighter(d.heldBy); if (c2?.carry?.id===d.id) c2.carry = null; d.heldBy = 0;d.carryLift=null;d.carryMash=0; }
    d.jumpCut=false;d.coyote=0;d.vx = kx; d.vy = ky;if(prof(d).momentum)woodNewImpulse(d,ky);
    if (ky < -1.5 || !d.grounded) { d.grounded = false; d.ground = null; d.y -= 1; }
    const big = Math.hypot(kx, ky) > 9.5 || hb.launch || hb.meteor;
    setState(d,big ? "tumble" : "hit"); d.hs = hs; d.crouch = false;
    d.wbFlag = !!hb.wallbounce; d.gbFlag = !!hb.groundbounce; d.kd = !!hb.knockdown; d.trip = !!hb.trip;
    d.slamOk = !!hb.slam || Math.abs(kx) >= 8;
    d.combo.grav = 1 + 0.03 * c.hits;
    d.lastHitBy = a.id; d.fastFall = false; d.counterLive = false;
    // More distinct cadence: quick light contacts, weighty launchers and finishers.
    // Both fighters pause equally; authored startup/recovery and stun advantage stay intact.
    const stop = barrage ? 1 : hb.led ? 2 : hb.throwHit ? 10 : hb.launch || hb.meteor ? Math.max(7, lvl>=3?10:7) : lvl>=3 ? 10 : lvl===2 ? 7 : 5;
    a.hitstop = Math.max(a.hitstop, blitzMove(a)||barrage?0:stop); d.hitstop = Math.max(d.hitstop, blitz?Math.min(5,stop):stop);
    a.stats.dmg += dmg;
    w.ev("hit", { id: d.id, by: a.id, x: cx, y: cy, room: d.room, lvl, dmg, dir: d.lastHitDir, angle:Math.atan2(ky,kx), move: moveId, char:a.char, combo: c.hits, residual:a.ownerId!==undefined, impact:hb.led?"led":hb.meteor?"meteor":hb.launch?"launcher":hb.throwHit?"throw":"normal" });
    // Contact with a frozen target ends the attacker's stop; active users can trade blows.
    w.stopContact(a.id, d.id);
    if (d.hp <= 0) ko(w, d, a);
  }
  function impactDamage(mass,speed){return clamp(Math.round(.45*Math.sqrt(Math.max(0,mass))*Math.max(0,speed)),1,32);}
  function propHit(w, p, d, speed) {
    if(p.dead||w.roomLocked(d.room)||d.inv>0||d.spawnInv>0||!alive(d))return;
    const owner = w.fighter(p.owner);
    if(woodCatchProp(w,d,p,owner,speed))return;
    if(p.kind==="led"){w.explodeLed(p,"fighter");return;}
    p.hitT[d.id] = w.tick;
    if (d.state === "counter" && d.counterLive && owner && owner.team !== d.team) {
      p.vx *= -0.2; p.armed = 0; counterTrigger(w, d, owner); return;
    }
    // Compressed kinetic-energy curve: sqrt(2E) = speed * sqrt(mass).
    const dmg = impactDamage(p.mass,speed);
    const momentum = p.mass * speed;
    const kb = clamp(speed * p.mass / (p.mass + 4), 1.5, 14);
    const hb = { dmg, hs: 8 + dmg, bs: 6 + Math.min(8,Math.floor(dmg/3)), kb: [kb, -1.5 - dmg * 0.19], guard: "mid", slam: momentum>85 };
    const lvl = dmg >= 14 ? 3 : dmg >= 5 ? 2 : 1;
    p.vx *= -0.25; p.vy = -Math.min(5,1+kb*.3); p.grounded=false;p.ground=null;p.armed = 0;
    // Objects prepared during one stop share a single damaging contact.
    if (p.token) for (const q of w.props) if (q.token === p.token && q !== p && q.kind!=="led") q.armed = 0;
    const src = owner || { id: 0, face: sign(p.vx) || 1, x: p.x - sign(p.vx) * 10, team: -1, hitIds: [], stats: { dmg: 0 }, vx: 0, hitstop: 0 };
    const fakeA = Object.assign({}, src, { face: sign(-p.vx) || src.face, x: p.x + (sign(p.vx) || 1) * 10, hitIds: [], stats: src.stats || { dmg: 0 } });
    const nearestX=p.x+(w.recessSpan?Math.round((d.x-p.x)/w.recessSpan)*w.recessSpan:0);
    fakeA.face = d.x >= nearestX ? 1 : -1; fakeA.x = d.x - fakeA.face * 10;
    if (guards(d, fakeA, hb)) {
      setState(d, "gstun"); d.hs = hb.bs; d.vx = fakeA.face * 2; d.hitstop = 4;
      w.ev("block", { id: d.id, x: p.x, y: p.y - p.h / 2, room: d.room, lvl });
      if (owner) w.stopContact(owner.id, d.id);
      return;
    }
    applyHit(w, fakeA, d, hb, lvl, "prop-" + p.kind, {x:clamp(p.x,d.x-d.w/2,d.x+d.w/2),y:clamp(p.y-p.h/2,d.y-height(d),d.y)});
    if (owner) { owner.stats.dmg += 0; w.stopContact(owner.id, d.id); }
  }
  // Explosion contact is the only LED damage source. Recent hits reduce the
  // damage of overlapping blasts, but never cancel damage. Only the first
  // blast after a quiet period can cause a new reaction; follow-ups are HP-only.
  function ledBlastHit(w,p,d,x,y) {
    if(w.roomLocked(d.room)||!alive(d)||d.inv>0||d.spawnInv>0||d.id===p.owner||d.team===p.team&&!w.opt.friendlyFire)return;
    const owner=w.fighter(p.owner), S=prof(owner||d).specials.led;
    const src=owner||{id:p.owner,team:p.team,stats:{dmg:0},face:1};
    const face=sign(d.x-x)||sign(p.vx)||1;
    const fakeA={...src,x:x-face*.01,face,hitIds:[],hitstop:0,stats:src.stats};
    const hb={dmg:S.dmg,hs:12,bs:6,kb:[2.7,-1.2],guard:"mid",led:true};
    if(d.state==="counter"&&d.counterLive&&owner&&owner.team!==d.team){counterTrigger(w,d,owner);return;}
    if(guards(d,fakeA,hb)){
      if(d.state==="guard"){setState(d,"gstun");d.hs=hb.bs;d.vx=face*1.6;d.hitstop=2;}
      w.ev("block",{id:d.id,x,y,room:d.room,lvl:1});w.stopContact(p.owner,d.id);return;
    }
    const ledger=(d.ledDamage||[]).filter(h=>w.tick-h.tick<S.damageWindow);
    d.ledDamage=ledger;
    const damage=ledger.length===0?S.dmg:ledger.length===1?S.followDmg:S.minBlastDmg;
    const hp=d.hp;
    // Independent reaction gate: successful follow-ups do not restart hitstun,
    // hitstop or knockback, even when the defender is no longer in hitstun.
    const canReact=ledger.length===0;
    if(canReact){
      hb.dmg=damage;
      applyHit(w,fakeA,d,hb,1,"prop-led",{x:clamp(x,d.x-d.w/2,d.x+d.w/2),y:clamp(y,d.y-height(d),d.y)});
    }else{
      d.hp=Math.max(0,d.hp-damage);src.stats.dmg+=hp-d.hp;
      w.ev("hit",{id:d.id,by:p.owner,x,y,room:d.room,lvl:0,dmg:hp-d.hp,dir:face,move:"prop-led",impact:"led"});
      w.stopContact(p.owner,d.id);if(d.hp<=0)ko(w,d,owner);
    }
    if(hp>d.hp)ledger.push({tick:w.tick,dmg:hp-d.hp});
  }
  function ko(w, d, a) {
    if(w.opt.recess){d.hp=FT.fighters[d.char].hp;return;}
    if (d.state === "ko" || d.state === "dead") return;
    d.bodyThrow=null;
    dropCarry(w, d);
    if (d.heldBy) { const h = w.fighter(d.heldBy); if (h && h.carry && h.carry.id === d.id) h.carry = null; d.heldBy = 0; }
    for (const o of w.fighters) if (o.holdId === d.id && o.state === "hold") stand(o);
    setState(d, "ko"); d.inv = 999; d.crouch = false;
    d.stats.downs++;
    if (a && a.stats && a.team !== d.team) a.stats.kos++;
    const b = w.banners.find(b => b.carrier === d.id && b.state === "carried");
    if (b) w.dropBanner(b, d);
    d.banner = -1;
    w.ev("ko", { id: d.id, by: a ? a.id : 0, x: d.x, y: d.y - 40, room: d.room, team: d.team });
  }
  function respawn(w, f) {
    respawnAt(w, f);
    f.blitzRestUntil=0;f.blitzHits=0;f.blitzComboStart=-999;f.yoRestUntil=0;f.awareness=null; f.stickyToss=null; f.stickyMode=0; f.stickyHeld=0; f.stickyPreview=null; f.woodGesture=null; f.woodPreview=null; f.woodPreviewT=0; f.woodPending=null;  f.separationPending=null; f.separationHeld=false; f.blitzPrepare=null; f.echoFailure=""; f.woodFlow=0; f.woodChain=0; f.woodBarrierPeak=0; f.woodStored=false;f.woodCaptureTick=null;f.woodCaptureVisual=null;f.woodHoldSince=null; f.woodAbsorbSince=null; f.woodArt=null; f.woodAbsorbing=false; f.woodSteering=false; f.woodAirTurnBudget=null; f.woodBeatAge=0; f.woodPassage=false; f.hp = prof(f).hp; f.netTrap=0; f.netClimb=0; f.netMash=0; f.stopCharge=0; f.stopReady=0; f.slideRev=0; f.spawnInv = 90; f.inv = 0;
    w.ev("spawn", { id: f.id, x: f.x, y: f.y, room: f.room });
  }
  function respawnAt(w, f) {
    if (f.carry || f.banner >= 0) dropCarry(w,f);
    if(f.heldBy){const c=w.fighter(f.heldBy);if(c?.carry?.id===f.id)c.carry=null;f.heldBy=0;}
    const pts = C.spawns[f.team];
    let best = pts[f.seat % pts.length], bd = -1;
    for (const p of pts) {
      const foes = w.fighters.filter(o => o.team !== f.team && alive(o));
      const d = foes.length ? Math.min(...foes.map(o => Math.abs(o.x - p.x) + Math.abs(o.y - p.y))) : 9999;
      const crowd = w.fighters.filter(o => o !== f && alive(o) && Math.abs(o.x - p.x) < 30).length;
      const score = Math.min(d, 600) - crowd * 50;
      if (score > bd) { bd = score; best = p; }
    }
    Object.assign(f, { ledDamage:[], x: best.x, y: best.y, vx: 0, vy: 0, grounded: true, ground: null, state: "stand", sf: 0, hs:0,hitstop:0,coyote:0,wallSpent:0,wallLock:0,ledge:null,jumpCut:false,surfaceVX:0,surfaceVY:0,
      combo: { hits: 0, used: {}, wb: false, gb: false, grav: 1, dmg: 0 }, carry: null, heldBy: 0, bodyThrow:null, carryLift:null,carryMash:0,grabLockUntil:0, door: null, bgRequest:null,bgTransit:null,bgLock:0,banner: -1,
      hitLow:false,lastHitY:undefined,lastHitDir:0,face: f.team ? -1 : 1, jumps: prof(f).airJumps, airDash: 1, lassoUsed: false, woodUsed:false, crouch: false, buf: {} });
    f.room = w.roomAt(f.x, f.y - 30);
    f.woodFall=null;f.woodFastFallUsed=false;f.woodMotionKind=null;f.woodMotionAge=0;
  }
  FT.Fighter = { interactCandidate, setState, syncCarried, thrownContact, canPickupProp, pickupReachable, input, update, land, wall, resolveHits, resolveStops, updateNets, catchLaunched, propHit, ledBlastHit, cushionHit, impactDamage, inHitstun, height, dropCarry, ko, respawn, hitRect, activeBoxes, hurtBoxes, alive, stand, startAttack, applyHit };
})(globalThis);
