/* Reusable character animation core (presentation only).
   A character registers its data (skeleton proportions, keyframes, cycles, attack timelines,
   traversal sequences, contact points, carry profiles, hair profile) and a selector. The core
   supplies what every character needs:
     - track(): per-fighter motion context kept by the renderer (speed, acceleration, input,
       takeoff kind, braking kind, transition timers). Updated only on unfrozen, non-hitstop
       ticks, so it freezes with the fighter. It is derived from replicated fighter data only,
       so a guest computes the same context as the host.
     - helpers to choose cels: weighted holds, attack timelines pinned to active frames,
       distance-driven cycles with planted feet.
     - geometry finders (ledge lip, wall face, vault obstacle) computed from campus geometry and
       positions, never from authoritative-only state.
   Nothing here is read by the simulation; gameplay never depends on presentation state. */
(function (g) {
  "use strict";
  const FT = g.FT;
  const DEFS = Object.create(null);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const B = () => FT.util.B;

  // ------------------------------------------------------------------ registry
  function register(id, def) { DEFS[id] = def; return def; }
  const def = f => DEFS[f.char || "canary"] || DEFS.canary;

  // ------------------------------------------------------------------ motion context
  const inputX = f => { const b = f.held || 0, k = B(); return (b & k.right ? 1 : 0) - (b & k.left ? 1 : 0); };
  const inputY = f => { const b = f.held || 0, k = B(); return (b & k.down ? 1 : 0) - (b & k.up ? 1 : 0); };
  // Called per live simulation tick, not per presented frame. Standalone previews may supply dt.
  function track(a, f, dt, distance) {
    const t = dt * 60, prof = FT.fighters[f.char || "canary"] || FT.fighters.canary, run = prof.run || 6;
    const speed = Math.abs(f.vx || 0), grounded = !!f.grounded, h = inputX(f);
    if (a.state !== f.state) { a.prevState = a.state; a.prevSf = a.sfLast; a.state = f.state; a.stateT = 0; a.enter = { vx: f.vx || 0, vy: f.vy || 0, face: f.face }; }
    else a.stateT = (a.stateT || 0) + t;
    a.sfLast = f.sf;
    if(f.state==='guard'||f.state==='gstun'){
      const low=!!f.crouch;if(a.guardLowWas!==undefined&&low!==a.guardLowWas){a.guardLowFrom=a.guardLowWas;a.guardLowT=0;}
      else a.guardLowT=(a.guardLowT??5)+t;
      a.guardLowWas=low;
    }else {a.guardLowFrom=undefined;a.guardLowT=5;}

    // ground movement phases
    const moving = grounded && (f.state === "stand" || (f.char === "dummy" && (f.state === "woodexchange" && speed > 7 || f.state === "attack" && FT.YOmotion?.blitzMove(f)))) && speed > 0.6;
    if (moving && !a.moving) { a.moveT = 0; a.startDist = a.dist || 0; a.startFrac = speed / run; }
    a.moving = moving;
    if (moving) a.moveT = (a.moveT || 0) + t;
    const dir = Math.sign(f.vx || 0);
    let phase = "idle";
    if (moving) {
      if (h && h !== dir) phase = "brake";            // pressing against the motion (reversal skid)
      else if (!h) phase = "coast";                     // no input: momentum carries her
      else if ((a.moveT || 0) < 14 && speed < run * 0.7) phase = "start";
      else phase = "run";
    }
    if (phase === "brake" && a.phase !== "brake") a.brakeFrac = speed / run;
    if (phase !== a.phase) { a.phaseFrom = a.phase; a.phaseT = 0; } else a.phaseT = (a.phaseT || 0) + t;
    a.phase = phase;
    // Presentation-only inertial gait. Integrate bounded substeps so frame rate
    // changes do not turn the spring into a different animation.
    const free = moving && (!f.carry||f.carry.type==="fighter") && !(f.banner >= 0);
    // Retain the last rendered running pose only for an interruptible visual handoff.
    if(f.char==='dummy' && a.stateT===0 && a.prevState!==f.state){
      a.woodExit=(a.woodLast&&a.woodLast.face===(f.face||1))?a.woodLast:null;
      a.woodEnter=f.state==='stand'&&['slide','air','land','squat','attack'].includes(a.prevState)&&a.woodPrior?.face===(f.face||1)?a.woodPrior:null;
    }
    if (!free) { a.gaitPhysics = null; }
    else {
      const q = a.gaitPhysics || (a.gaitPhysics = {u:0, lean:0, lv:0, arm:0, av:0, speed:speed, dir});
      if (q.dir !== dir) { delete q.woodTravel; delete q.woodTouch; delete q.woodRelease; q.u=0; q.lean=0; q.lv=0; q.arm=0; q.av=0; q.dir=dir; }
      const elapsed = clamp(t,0,4), accel = clamp((speed-q.speed)/Math.max(.25,elapsed),-2,2);
      const blend = clamp((speed/run-.30)/.32,0,1);
      // Walk -> jog -> sprint, on a single distance-driven phase clock.
      // Only presentation changes; preserve the original sprint cadence.
      const walk = clamp((.55-speed/run)/.27,0,1);
      const sprint=FT.util.sprintIntent(f,prof)===dir && dir!==0;
      // Keep the same distance phase through run/sprint and release. Fade by
      // speed as well as intent, so the torso does not snap upright at release.
      const target=(sprint||q.sprint>0)?clamp((speed-run)/Math.max(.1,prof.dash.speed-run),0,1):0;
      if(q.sprint===undefined)q.sprint=sprint&&a.prevState==='dash'?target:0;
      q.sprint=FT.util.approach(q.sprint,target,elapsed*.16);
      const baseLength = ((112+48*blend)*(1-walk)+84*walk)*(1-q.sprint)+184*q.sprint;
      const raw=clamp((speed-4.5)/2.5,0,1),drive=f.char==='dummy'?raw*raw*(3-2*raw):0;
      q.woodRun=FT.util.approach(q.woodRun??drive,drive,elapsed*.095);
      // One phase clock, four speed profiles. The clock never resets on a beat.
      q.woodSpeed=f.char==='dummy'?FT.util.approach(q.woodSpeed??speed,speed,elapsed*1.05):0;
      const knots=[7,26,40,56],rates=[2.55,2.40,2.10,1.86];
      let k=0;while(k<2&&q.woodSpeed>knots[k+1])k++;
      const t0=clamp((q.woodSpeed-knots[k])/(knots[k+1]-knots[k]),0,1),t1=t0*t0*(3-2*t0);
      const cadence=rates[k]+(rates[k+1]-rates[k])*t1;
      // Replicated rhythm age is the same clock as the pressure shell. Never
      // reset the gait on a beat; additive pose envelopes live in the selector.
      const age=f.woodBeatAge;
      q.woodBeatAge=f.char==='dummy'&&f.woodChain&&Number.isFinite(age)?age:-1;
      q.woodBeatChain=f.woodChain||0;
      const overdriveLength=Math.max(120,speed*60/cadence);
      const length=baseLength+(overdriveLength-baseLength)*q.woodRun;
      const advance=Number.isFinite(distance)?Math.max(0,distance):speed*t;
      const prevU=q.u, delta=advance/length;
      q.u=(prevU+delta)%1;
      // Surface-relative distance, not the visual phase, drives planted feet.
      // Resolve the exact sub-tick touchdown for either foot when phase wraps.
      // Store distance rather than world coordinates so moving floors carry the anchor.
      if(f.char==='dummy'&&q.woodRun>.001){
        const old=q.woodTravel??0; q.woodTravel=old+advance;
        if(!q.woodTouch)q.woodTouch={};
        if(!q.woodRelease)q.woodRelease={};
        for(const [n,offset] of [['nl',0],['fl',.5]]){
          const start=prevU+offset,end=start+delta,wrap=Math.floor(end);
          if(wrap>Math.floor(start)&&delta>0){q.woodTouch[n]=old+advance*(wrap-start)/delta;delete q.woodRelease[n];}
          else if(q.woodTouch[n]===undefined)q.woodTouch[n]=q.woodTravel-((end%1+1)%1)*length;
          const release=q.woodTouch[n]+10*1.5;
          if(q.woodRelease[n]===undefined&&q.woodTravel>=release){
            q.woodRelease[n]=Math.max(0,Math.min(.26,(end%1)-(q.woodTravel-release)/length));
          }
        }
      }else{delete q.woodTravel;delete q.woodTouch;delete q.woodRelease;}
      for(let left=elapsed;left>1e-6;){const h=Math.min(.5,left);left-=h;
        q.lv += ((clamp(accel*8,-9,9)-q.lean)*.20-q.lv*.55)*h; q.lean=clamp(q.lean+q.lv*h,-10,10);
        q.av += ((q.lean*.65-q.arm)*.14-q.av*.48)*h; q.arm=clamp(q.arm+q.av*h,-8,8);
      }
      q.speed=speed; q.blend=blend; q.walk=walk; q.length=length;
    }

    // a reversal finishes with a pivot cel as the velocity crosses zero under the new facing
    if (a.lastDir && dir && dir !== a.lastDir && grounded) a.pivotT = 6;
    if (dir) a.lastDir = dir;
    if (a.pivotT > 0) a.pivotT -= t;
    // takeoff classification
    if (a.wasGrounded && !grounded) {
      a.airT = 0; a.takeoffVx = f.vx || 0;
      a.jumpKind = a.prevState === "dash" || speed > run * 1.12 ? "dash" : speed > run * 0.5 ? "run" : "stand";
      if (f.state === "vault") a.jumpKind = "vault";
      a.shortHop = a.prevState === "squat" && !f.jumpCut;
      a.jumpWasCuttable = !!f.jumpCut;
    }
    if (!grounded) {
      a.airT = (a.airT || 0) + t;
      if(a.jumpWasCuttable && !f.jumpCut && f.state === "air" && a.stateT > 0 && f.vy < 0 && !(a.lastJumps !== undefined && f.jumps < a.lastJumps)) a.shortHop = true;
      if(f.state !== "air" && f.state !== "squat") a.shortHop = false;
      a.jumpWasCuttable = !!f.jumpCut;
    }
    if (!a.wasGrounded && grounded) { a.landT = 0; a.landPower = a.wasGrounded === false ? (f.landSpeed || Math.abs(f.vy || 0)) : 0; }
    if (grounded) a.landT = (a.landT || 0) + t;
    a.wasGrounded = grounded;
    // Independent cranial inertia, in facing-local coordinates. Integrates once
    // per presentation tick (not per layered draw); freeze and hitstop retain it.
    if(!f.frozen && !(f.hitstop>0) && t>0){
      const elapsed=clamp(t,0,4),face=f.face||1,vx=f.vx||0,vy=f.vy||0;
      let q=a.headMotion;
      if(!q||Math.hypot((f.x??0)-q.x,(f.y??0)-q.y)>160)q=a.headMotion={vx,vy,face,x:f.x??0,y:f.y??0,pitch:0,pv:0,neck:0,nv:0};
      if(q.face!==face){q.pitch=-q.pitch;q.pv=-q.pv;q.neck=-q.neck;q.nv=-q.nv;}
      const ax=clamp((vx-q.vx)/Math.max(.25,elapsed)*face,-3,3),ay=clamp((vy-q.vy)/Math.max(.25,elapsed),-5,5);
      const target=clamp(-ax*5+ay*1.45,-18,18),nt=clamp(-ax*2.8,-11,11);
      for(let left=elapsed;left>1e-6;){const h=Math.min(.5,left);left-=h;
        q.pv+=((target-q.pitch)*.22-q.pv*.48)*h;q.pitch=clamp(q.pitch+q.pv*h,-18,18);
        q.nv+=((nt-q.neck)*.17-q.nv*.46)*h;q.neck=clamp(q.neck+q.nv*h,-11,11);
      }
      Object.assign(q,{vx,vy,face,x:f.x??0,y:f.y??0});
    }
    // Visual momentum across ordinary movement states. No simulation values are
    // written: the renderer already freezes this context during hitstop/time stop.
    const bodyFree = !f.carry && !(f.banner >= 0) && ["stand","squat","air","land","airdash","dash","wallslide","ledge","mantle","vault","climb","landroll"].includes(f.state);
    if (!bodyFree) a.bodyMotion = null;
    else {
      const elapsed = clamp(t, 0, 4), face = f.face || 1, vx = f.vx || 0, vy = f.vy || 0;
      const q = a.bodyMotion || (a.bodyMotion = {vx, vy, face, dir:dir || face, tilt:0, tv:0, brake:0, bv:0, impact:0, iv:0, airV:vy, av:0, turn:0});
      const ax = clamp((vx-q.vx)/Math.max(.25,elapsed), -2.8, 2.8);
      if (dir && speed > .35 && dir !== q.dir && grounded && f.state === "stand") q.turn=6;
      if (dir && speed > .35) q.dir = dir;
      const stopping = grounded && f.state === "stand" && (phase === "brake" || phase === "coast" || (ax*q.dir < -.45));
      const brakeTarget = stopping ? clamp((Math.max(speed,Math.abs(q.vx))/run)*.85 + Math.max(0,-ax*q.dir)*.30,0,1) : 0;
      if (grounded && (f.state === "land" || f.state === "stand") && a.landT <= t+.01 && a.landPower > 2 && ["air","airdash","wallslide","vault","mantle","climb"].includes(a.prevState)) {
        q.impact = Math.max(q.impact, .12); q.iv = clamp(a.landPower/13, .25, 1.35)*.36;
      }
      if (!grounded || f.state === "squat") { q.impact=0; q.iv=0; }
      if (face !== q.face && grounded && speed < 2.8 && f.state === "stand") q.turn = 6;
      if (!grounded || f.state !== "stand") q.turn=0;
      const tiltTarget = clamp(ax*(grounded?q.dir:face)*12,-24,24);
      for(let left=elapsed;left>1e-6;){const h=Math.min(.5,left);left-=h;
        q.tv += ((tiltTarget-q.tilt)*.19-q.tv*.48)*h; q.tilt=clamp(q.tilt+q.tv*h,-24,24);
        q.bv += ((brakeTarget-q.brake)*.22-q.bv*.52)*h; q.brake=clamp(q.brake+q.bv*h,0,1);
        q.iv += (-q.impact*.085-q.iv*.31)*h; q.impact=clamp(q.impact+q.iv*h,0,1.12); if(q.impact===0 && q.iv<0)q.iv=0;
        q.av += ((vy-q.airV)*.26-q.av*.62)*h; q.airV=clamp(q.airV+q.av*h,-25,25);
      }
      q.turn=Math.max(0,q.turn-elapsed); q.vx=vx; q.vy=vy; q.face=face;
    }
    // A small independent recoil spring accumulates actual acceleration during a normal.
    // It is consumed only in recovery; the authored active/smear poses never move.
    // Renderer calls track only outside hitstop and time stop. Reset on chains and exits.
    const combatFree=f.state==="attack" && !!prof.moves[f.move] && !f.carry && !(f.banner>=0)
      && !(f.chain||[]).some(k=>["throwprop","throwbanner","throwally","throw"].includes(k));
    if(!combatFree) a.combatMotion=null;
    else {
      const vx=f.vx||0,vy=f.vy||0,face=f.face||1,elapsed=clamp(t,0,4);
      let q=a.combatMotion;
      if(!q||q.move!==f.move||f.sf<q.sf||face!==q.face)q=a.combatMotion={move:f.move,sf:f.sf,face,vx,vy,tilt:0,tv:0,follow:0,fv:0};
      const ax=clamp((vx-q.vx)/Math.max(.25,elapsed),-3,3),ay=clamp((vy-q.vy)/Math.max(.25,elapsed),-4,4);
      const target=clamp(vx*face*.9+ax*face*5,-10,10),followTarget=clamp(-ay*1.8+target*.25,-6,6);
      for(let left=elapsed;left>1e-6;){const h=Math.min(.5,left);left-=h;
        q.tv+=((target-q.tilt)*.19-q.tv*.5)*h;q.tilt=clamp(q.tilt+q.tv*h,-10,10);
        q.fv+=((followTarget-q.follow)*.16-q.fv*.5)*h;q.follow=clamp(q.follow+q.fv*h,-6,6);
      }
      Object.assign(q,{sf:f.sf,face,vx,vy});
    }
    // Traversal inertia is local to presentation, just like the hair spring.
    // Detect impulses from resource/lock changes, never from a renderer-only flip timer.
    // Clear on contact, attack or carrying so a stale burst cannot override a later move.
    const traversalFree = bodyFree && !f.carry && !(f.banner >= 0);
    if (!traversalFree) { a.traverseMotion = null; a.slideJump=false; }
    else {
      const elapsed=clamp(t,0,4), vx=f.vx||0, vy=f.vy||0, face=f.face||1;
      const q=a.traverseMotion || (a.traverseMotion={state:f.state, age:0, vx,vy,face,
        jumps:f.jumps, wallLock:f.wallLock||0, wallSpent:!!f.wallSpent, tilt:0,tv:0,
        follow:0,fv:0, surface:0,sv:0, kind:null, burstAge:0, burstPower:0});
      const prior=q.state, changed=prior!==f.state;
      const ax=clamp((vx-q.vx)/Math.max(.25,elapsed),-3,3);
      const ay=clamp((vy-q.vy)/Math.max(.25,elapsed),-5,5);
      if (changed) { q.age=0; q.kind=null; }
      if (f.state==='air' && !grounded) {
        const second=Number.isFinite(q.jumps)&&Number.isFinite(f.jumps)&&f.jumps<q.jumps&&vy<0;
        const wall=!!f.wallSpent && (f.wallLock||0)>0 && (prior==='wallslide'||!q.wallSpent||(f.wallLock||0)>q.wallLock+1);
        const kind=wall?'wall':second?'second':changed&&prior==='airdash'?'dashExit':changed&&prior==='climb'?'climbExit':changed&&prior==='vault'?'vaultExit':changed&&['ledge','mantle'].includes(prior)?'ledgeExit':changed&&prior==='squat'&&a.slideJump?'slideJump':null;
        if(kind){q.kind=kind;q.burstAge=0;q.burstPower=clamp(Math.max(Math.abs(vx)/10,Math.max(0,-vy)/12),.35,1.2);}
      } else q.kind=null;
      // A slide jump first passes through the existing jump squat.
      if (f.state==='squat' && a.stateT===0) a.slideJump=a.prevState==='slide';
      else if(f.state!=='squat'&&f.state!=='air') a.slideJump=false;
      if(q.kind && q.burstAge>=18) q.kind=null;
      const tiltTarget=clamp(ax*face*14,-26,26), followTarget=clamp(-ay*5,-20,20);
      const surfaceTarget=grounded&&f.ground?.mass?clamp((f.surfaceVX||0)*face*1.7,-14,14):0;
      for(let left=elapsed;left>1e-6;){const h=Math.min(.5,left);left-=h;
        q.tv+=((tiltTarget-q.tilt)*.23-q.tv*.52)*h;q.tilt=clamp(q.tilt+q.tv*h,-26,26);
        q.fv+=((followTarget-q.follow)*.17-q.fv*.45)*h;q.follow=clamp(q.follow+q.fv*h,-20,20);
        q.sv+=((surfaceTarget-q.surface)*.18-q.sv*.5)*h;q.surface=clamp(q.surface+q.sv*h,-14,14);
      }
      q.age+=elapsed;if(q.kind)q.burstAge+=elapsed;
      Object.assign(q,{state:f.state,vx,vy,face,jumps:f.jumps,wallLock:f.wallLock||0,wallSpent:!!f.wallSpent});
    }
    // transition timers (recoveries out of traversal, mounts, escapes)
    if (a.prevState && a.stateT === 0) {
      if ((a.prevState === "slide" || a.prevState === "landroll") && f.state === "stand") a.recoverT = 9;
      if (a.prevState === "mantle" && f.state === "stand") a.recoverT = 7;
      if (f.state === "climb") a.mountT = 7;
      if (a.prevState === "climb" && f.state === "air") a.dismountT = 9;
      if (a.prevState === "vault" && f.state === "air") a.vaultExitT = 5;
      if (a.prevState === "netted") a.escapeT = 10;
      if (a.prevState === "recover" || (a.prevState === "hit" && f.state === "air")) a.recoveredT = 8;
    }
    for (const k of ["recoverT", "mountT", "dismountT", "escapeT", "recoveredT", "vaultExitT"]) if (a[k] > 0) a[k] -= t;
    a.ffT = f.fastFall ? (a.ffT || 0) + t : 0;
    // Footsteps on the drawn foot contacts: the stance switches every half cycle of the character's gait.
    const d = def(f), L = grounded && d && d.stepLength ? d.stepLength(f, a) : 0;
    a.footstep=false;
    if(L>0 && f.char==='dummy'&&a.gaitPhysics?.woodRun>.95&&f.state==='stand'){
      const half=Math.floor(a.gaitPhysics.u*2);
      if(a.woodStepHalf!==undefined&&half!==a.woodStepHalf)a.footstep=true;
      a.woodStepHalf=half;a.stepIdx=undefined;
    }else if (L > 0) { a.woodStepHalf=undefined; const idx = Math.floor((a.dist || 0) / L); if (a.stepIdx !== undefined && idx !== a.stepIdx) a.footstep = true; a.stepIdx = idx; }
    else {a.stepIdx=undefined;a.woodStepHalf=undefined;}
  }
  function motion(f, a) {
    const prof = FT.fighters[f.char || "canary"] || FT.fighters.canary, run = prof.run || 6;
    const speed = Math.abs(f.vx || 0);
    return { speed, frac: speed / run, run, dir: Math.sign(f.vx || 0), h: inputX(f), v: inputY(f), phase: (a && a.phase) || "idle",
      airborne: !f.grounded, rising: (f.vy || 0) < -1, falling: (f.vy || 0) > 1 };
  }

  // ------------------------------------------------------------------ cel helpers
  // Split `ticks` between weighted cels [pose, weight]; returns the cel for local tick t.
  function share(list, ticks, t) {
    const tot = list.reduce((s, c) => s + c[1], 0); let acc = 0;
    for (let i = 0; i < list.length; i++) { acc += list[i][1] / tot * ticks; if (t < Math.round(acc) || i === list.length - 1) return { pose: list[i][0], i }; }
    return { pose: list[list.length - 1][0], i: list.length - 1 };
  }
  // Attack timeline: anticipation cels share the startup before a one-tick smear on s-1; the contact
  // cel is shown exactly on the move's active ticks [s, s+a) and held `hold` ticks; follow-through after.
  function attackCel(spec, m, sf) {
    const smTick = m.s >= 2 ? m.s - 1 : -1;
    if (sf < m.s) {
      if (sf === smTick && spec.sm) return { pose: spec.sm, phase: "smear", name: "smear" };
      const n = smTick >= 0 ? smTick : m.s; const c = share(spec.a, Math.max(1, n), sf);
      return { pose: c.pose, phase: "anticipation", name: "anticipation " + (c.i + 1) };
    }
    if (sf < m.s + m.a) return { pose: spec.hit, phase: "contact", name: "contact" };
    const hold = Math.min(spec.hold || 0, Math.floor(m.r / 2));
    const t = sf - m.s - m.a;
    if (t < hold) return { pose: spec.hit, phase: "hold", name: "contact hold" };
    const c = share(spec.ft, Math.max(1, m.r - hold), t - hold);
    return { pose: spec.recoveryCels?.[t-hold] || c.pose, phase: "recovery", name: "recovery " + (c.i + 1) };
  }
  // Distance-driven cycle. Returns the cel index and how far the body has travelled inside that cel,
  // so the renderer can keep the stance foot fixed on the floor during the cel.
  function cycle(dist, len, n) {
    const u = ((dist / len) % 1 + 1) % 1, i = Math.floor(u * n), into = (u * n - i) * (len / n);
    return { i, into };
  }

  // ------------------------------------------------------------------ geometry finders
  // The lip a hanging fighter holds: the top edge of the solid/prop in front of her hands.
  function ledgeFor(f, world) {
    if (f.ledge && f.ledge.top !== undefined) return { x: f.ledge.edge, y: f.ledge.top, side: f.ledge.side };
    const side = f.face || 1, x = f.x + side * (f.w / 2 + 2), C = FT.campus;
    let best = null;
    const consider = (x0, x1, top) => { if (x < x0 - 3 || x > x1 + 3) return; const d = f.y - top; if (d < 6 || d > (f.h || 72)) return; if (!best || top > best.y) best = { x: side > 0 ? x0 : x1, y: top, side }; };
    for (const s of C.solids) consider(s.x0, s.x1, s.y0);
    if (world) for (const p of world.props) if (!p.carrier) consider(p.x - p.w / 2, p.x + p.w / 2, p.y - p.h);
    return best;
  }
  // The wall face during a wall slide (x of the surface she presses against).
  function wallFor(f) { const side = f.wallSide || f.face || 1; return { x: f.x + side * (f.w / 2 + 1), side }; }
  // The obstacle being vaulted: nearest grounded prop top under/ahead of her.
  function obstacleFor(f, world) {
    if (!world) return null; let best = null;
    for (const p of world.props) { if (p.carrier || !p.grounded) continue; const dx = (p.x - f.x) * (f.face || 1); if (dx < -p.w / 2 - 30 || dx > p.w / 2 + 40) continue; const top = p.y - p.h; if (top > f.y + 2 || f.y - top > 80) continue; if (!best || Math.abs(dx) < Math.abs(best.dx)) best = { x: p.x, top, w: p.w, dx }; }
    return best;
  }
  // World point -> rig-local art pixels (x forward, y up from the feet).
  const toRig = (f, q) => [(q[0] - f.x) * (f.face || 1) / 1.5, -(q[1] - f.y) / 1.5];

  function pose(f, o) { const d = def(f); return d && d.pose ? d.pose(f, o) : null; }
  FT.AnimCore = { register, def, DEFS, track, motion, inputX, inputY, share, attackCel, cycle, ledgeFor, wallFor, obstacleFor, toRig, pose, clamp };
})(globalThis);
