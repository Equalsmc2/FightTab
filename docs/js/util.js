/* FightTab shared helpers. Loaded first; everything hangs off globalThis.FT. */
(function (g) {
  "use strict";
  const FT = g.FT || (g.FT = {});
  // Continuum peers use the same linear coordinates on both lobby floors.
  FT.edition = "fighttab-1.65.16-depth-order";
  FT.version = "1.65.17";
  // Authoritative authored impulse profile, sampled on Harrison's local clock.
  // Dimensionless capturable impulse (not a second bank or real-world free energy).
  const impulseSamples=Object.freeze([0,0,0,0,0,0,0,0,.01,.03,.06,.12,.22,.38,.57,.75,.89,.97,1,.96,.87,.63,.36,.12,0]);
  const peak=impulseSamples.indexOf(Math.max(...impulseSamples)),threshold=.86;
  const first=impulseSamples.findIndex(v=>v>=threshold),last=impulseSamples.findLastIndex(v=>v>=threshold);
  FT.MomentumRecursion=Object.freeze({samples:impulseSamples,peak,first,last,
    sample(age){const a=Math.max(0,Math.min(impulseSamples.length-1,age||0)),i=Math.floor(a);return impulseSamples[i]+((impulseSamples[i+1]??impulseSamples[i])-impulseSamples[i])*(a-i);},
    ready(age){return age>=first&&age<=last;}, perfect(age){return age===peak;},
    // Naturally acquired movement has a finite opportunity, independently of
    // the looping overdrive stride. Short-lived impulses use a shorter window.
    source(f){
      if(!f||f.char!=='dummy'||f.woodChain&&!f.woodStored||f.frozen||f.carry||f.heldBy||f.banner>=0||!['stand','air','dash','airdash','woodexchange','wooddrift','squat','land','slide','landroll','wallslide','recover','escape','attack','hit','tumble'].includes(f.state))return null;
      const speed=Math.hypot(f.vx||0,f.grounded?0:f.vy||0);
      if(['hit','tumble'].includes(f.state))return speed>=5.5?'impact':null;
      if(f.state==='airdash')return speed>=5.5?'dash':null;
      if(f.woodStored&&f.grounded)return null;
      if(!f.grounded&&f.vy>.001)return 'fall';
      if(!f.grounded&&f.vy<-5.5)return 'rise';
      if(f.state==='slide'||f.state==='landroll')return speed>=5.5?'slide':null;
      return speed>=5.5?'travel':null;
    },
    sourceStep(kind){return ['impact','dash','rise','slide'].includes(kind)?2:1;},
    dive(vy,P){return Math.min(Math.max(P.fastFall,vy),vy+P.gravity*3);},
    fallAllowance(q,g,extra=0){return Math.max(0,Math.sqrt(q.first*q.first+2*g*(q.distance+Math.max(0,extra)))-q.first-q.spent);},
    impulse(speed,age){return (speed>=40?4.4:speed>=26?3.6:2.6)*this.sample(age);},
    // Visual loading follows the same charge; a successful capture releases it.
    load(age){return age<12?0:Math.min(1,this.sample(age))*(age<=peak?1:Math.max(0,1-(age-peak)/3));}
  });
  // Pure direction solver shared by live movement and the timing forecast.
  // The upward component has a finite per-airborne allowance; no extra speed.
  FT.MomentumArticulation=Object.freeze({steer(vx,vy,grounded,dx,dy,budget){
    const speed=Math.hypot(vx,grounded?0:vy);if(grounded)vy=0;
    if(!dx&&!dy||speed<2)return {vx,vy,budget,turn:0,aim:0,lift:false};
    if(grounded&&dx&&dx*vx<0&&!dy){const n=Math.max(0,speed-Math.max(1.1,speed*.095));return {vx:(n>2?Math.sign(vx):dx)*n,vy:0,budget,turn:dx,aim:dx*Math.PI,lift:false};}
    const a=Math.atan2(vy,vx),target=Math.atan2(dy,dx),delta=Math.atan2(Math.sin(target-a),Math.cos(target-a)),clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
    const max=.29-.19*clamp(speed/56,0,1),turn=clamp(delta,-max,max),loss=1-Math.abs(turn)*(.035+.11*clamp(Math.abs(delta)/Math.PI,0,1));
    let nx=Math.cos(a+turn)*speed*loss,ny=Math.sin(a+turn)*speed*loss;
    if(grounded&&ny>0)ny=0;
    if(ny<vy){const b=budget??Math.min(56,speed)*.8,used=Math.min(b,vy-ny);ny=vy-used;budget=b-used;}
    const cap=Math.hypot(nx,ny);if(cap>speed){nx*=speed/cap;ny*=speed/cap;}
    return {vx:nx,vy:ny,budget,turn:turn/max,aim:delta,lift:grounded&&ny<-.2};
  }});
  // Common to simulation, camera, sound and optical grading.
  FT.ProjectionFX=Object.freeze({
    barriers:Object.freeze([26,40,56]), top:56,
    barrierTier(limit){return this.barriers.indexOf(limit)+1;},
    pitch(speed){return Math.pow(2,-.08+Math.max(0,Math.min(1,(speed-5)/51))*1.22);},
    barrierStep(speed,age,unlocked=0){const step=FT.MomentumRecursion.impulse(speed,age),perfect=FT.MomentumRecursion.perfect(age);let next=Math.min(56,speed+step),broken=0;for(const limit of [26,40])if(speed<=limit&&next>limit){if(!perfect)next=limit;else{next=Math.max(next,limit+2.4);broken=limit;}break;}if(speed<56&&next>=56){if(unlocked>=56||perfect){next=56;broken=56;}else next=Math.max(speed,55.5);}return {next,broken:broken>unlocked?broken:0};},
    // The input is sampled BEFORE movement on tick 18. At the end of tick
    // 17 the runner is already standing at the perfect-input location.
    strideTarget(f,withMotion=false){
      if(!f||f.frozen||f.hitstop>0||f.carry||f.banner>=0||f.woodAbsorbing)return null;
      const cadence=!!f.woodChain&&!f.woodStored,source=cadence?'cadence':f.woodMotionKind;
      if(cadence&&(this.speed(f)<5.5||!(['stand','air','dash','airdash','woodexchange','squat','land','slide'].includes(f.state)||f.state==='attack'&&FT.YOmotion?.blitzMove(f))))return null;
      if(!cadence&&(!source||source!==FT.MomentumRecursion.source(f)))return null;
      const age=cadence?(f.woodBeatAge||0):(f.woodMotionAge||0);if(age>FT.MomentumRecursion.last)return null;
      const step=cadence?1:FT.MomentumRecursion.sourceStep(source),ticks=Math.max(0,Math.ceil((FT.MomentumRecursion.peak-age)/step)-1),P=FT.fighters.dummy,U=FT.util,B=U.B,bits=f.held||0,h=!!(bits&B.right)-!!(bits&B.left);
      let x=f.x,y=f.y,vx=f.vx||0,vy=f.vy||0,grounded=f.grounded,budget=f.woodAirTurnBudget;const motion=[];
      // Forecast only unchanged input/free motion. Never inspect opponents or
      // simulate future collisions; a changed trajectory updates the marker.
      for(let j=0;j<ticks;j++){
        const surge=(f.woodFlow||0)>j+1;
        if(f.woodSteering&&['stand','air','land'].includes(f.state)&&Math.hypot(vx,grounded?0:vy)>2){
          if(grounded)budget=null;
          const dy=!!(bits&B.down)-!!(bits&B.up),q=FT.MomentumArticulation.steer(vx,vy,grounded,h,dy,budget);vx=q.vx;vy=q.vy;budget=q.budget;
          if(!grounded){const pull=Math.abs(vy)<1.9?P.apex:vy<0?P.rise:P.gravity;vy=Math.min(vy+pull,Math.max(P.fall,vy));}
          if(q.lift)grounded=false;
        }else if(!cadence&&['hit','tumble'].includes(f.state)){
          if(f.grounded&&f.state==='hit')vx=U.approach(vx,0,.55);else{vy=Math.min(vy+P.gravity*(f.combo?.grav||1),Math.max(P.fall+2,vy));vx*=.992;}
        }else if(!cadence&&f.state==='airdash'&&(f.sf||0)+j+1<P.airDash.frames){vx=(f.adx||0)*P.airDash.speed;vy=(f.ady||0)*P.airDash.speed;
        }else if(!cadence&&f.grounded&&['slide','landroll'].includes(f.state)){
          const dir=Math.sign(vx)||f.face||1,p=f.ground,grade=(p&&['stairs','firestairs','bleachers'].includes(p.kind)&&p.x1>p.x0?(p.y1-p.y0)/(p.x1-p.x0):f.slideSlope||0)*dir;
          if(f.state==='landroll')vx=U.approach(vx,0,.18);
          else if(Math.abs(vx)<=P.dash.speed){if(h&&h!==dir)vx=U.approach(vx,0,Math.max(.65,P.reverse));else if(grade>.025)vx=dir*Math.min(P.dash.speed*1.45,Math.abs(vx)+Math.min(.65,grade*.8));else vx=U.approach(vx,0,grade<-.025?.30+Math.min(.55,-grade*.65):.065);}
          vy=0;y+=grade*Math.abs(vx)*this.precisionTravel(f);
        }else if(f.state==='attack'&&FT.YOmotion?.blitzMove(f)&&(f.sf||0)+j+1<(P.moves[f.move].s+P.moves[f.move].a+P.moves[f.move].r)){
          if(!f.grounded){const pull=Math.abs(vy)<1.9?P.apex:vy<0?P.rise:P.gravity;vy=Math.min(vy+pull,Math.max(P.fall,vy));}else vy=0;
        }else if(f.state==='woodexchange'&&(f.sf||0)+j+1<2){
          if(!f.grounded){const pull=Math.abs(vy)<1.9?P.apex:vy<0?P.rise:P.gravity;vy=Math.min(vy+pull,Math.max(P.fall,vy));}
        }else if(f.grounded&&['stand','woodexchange','land','squat','attack'].includes(f.state)){
          let max=U.sprintIntent(f,P)?P.dash.speed:P.run;
          if(surge&&h*vx>0)max=Math.max(max,Math.abs(vx)-.08);
          if(f.woodChain&&Math.abs(vx)>P.dash.speed&&!f.crouch&&(h*vx<=0||(f.woodFlow||0)<=2||f.yoRate<1)){}else if(h&&!f.crouch){const rate=(vx*h<0?P.reverse:Math.abs(vx)>max?P.traction:P.accel)*(surge?(vx*h<0?1.7:1.28):1);vx=U.approach(vx,h*max,rate);}
          else vx=U.approach(vx,0,P.brake*(surge?.34:1)*(f.crouch?1.3:1));
          vy=0;
        }else if(!f.grounded&&['air','woodexchange','attack'].includes(f.state)){
          const max=P.airMax*(surge?1.18:1);if(h&&vx*h>max)vx=U.approach(vx,h*max,surge?.08:P.traction*.5);else if(h)vx=U.approach(vx,h*max,P.airAccel*(surge?1.45:1));else vx=U.approach(vx,0,P.airBrake*(surge?.55:1));
          const pull=Math.abs(vy)<1.9?P.apex:vy<0?P.rise:P.gravity;vy=f.fastFall&&vy>-1?FT.MomentumRecursion.dive(vy,P):Math.min(vy+pull,Math.max(P.fall,vy));
        }
        x+=vx*this.precisionTravel(f);y+=vy*this.precisionTravel(f);if(withMotion)motion.push({x,y,vx,vy,woodBeatAge:age+j+1,woodFlow:Math.max(0,(f.woodFlow||0)-j-1),sf:(f.sf||0)+j+1,state:f.state==='woodexchange'&&((f.sf||0)+j+1>=2)?(f.grounded?'stand':'air'):f.state});
      }
      if(!cadence&&source==='fall'&&Number.isFinite(f.woodMotionFloor)&&y>=f.woodMotionFloor)return null;
      let eligibleY=grounded?0:vy;
      if(eligibleY>0&&f.woodFall){const q=f.woodFall;eligibleY=Math.min(eligibleY,(q.external||0)+FT.MomentumRecursion.fallAllowance(q,P.gravity,y-(q.lastY??f.y)));}
      if((!cadence||f.woodFall)&&Math.hypot(vx,eligibleY)<5.5)return null;
      return {x,y,ticks,age,motion,source};
    },
    // The sole YOmotion slowdown scales displacement each global tick, not
    // stored velocity or attack frames. Projection uses the same factor.
    precisionTravel(f){return f?.char==='dummy'&&f.yoRate<1&&!f.frozen&&!f.hitstop&&!["hit","tumble","guard","gstun","parried","clash","ko","dead"].includes(f.state)?f.yoRate:1;},
    speed(f){return f?.char==='dummy'&&!f.frozen&&!['ko','dead','hit','tumble','down','grabbed','carried','door','climb','netted'].includes(f.state)?Math.hypot(f.vx||0,f.vy||0):0;},
    sprintLimit(){return FT.fighters?.dummy?.dash?.speed??10;},
    // A normal jump/fall is not supernatural acceleration. Only use vertical
    // velocity for an active momentum release or cadence chain.
    visualSpeed(f){const speed=this.speed(f);if(!speed)return 0;
      if(f.woodFlow>0||f.woodChain>0)return speed;
      const horizontal=Math.abs(f.vx||0),airLimit=FT.fighters?.dummy?.airDash?.speed??this.sprintLimit();
      return f.state==='airdash'&&horizontal<=airLimit+1e-6?0:horizontal;
    },
    aboveSprint(speed){return speed>this.sprintLimit()+1e-6;},
    overdriveLevel(speed,lo=10,hi=26){return this.aboveSprint(speed)?this.level(speed,Math.max(lo,this.sprintLimit()),Math.max(hi,this.sprintLimit()+1)):0;},
    level(speed,lo=10,hi=26){const t=Math.max(0,Math.min(1,(speed-lo)/(hi-lo)));return t*t*(3-2*t);},
    // Presentation-only combat clarity, independent of simulation state changes.
    combatClarity(f){if(f?.char!=='dummy'||!f.yoMate||f.frozen)return 0;const t=Math.max(0,Math.min(1,(.88-(f.yoRate??1))/.50));return t*t*(3-2*t);},
    combatOptics(f){return 1-this.combatClarity(f);},
    // stronger ease near barrier thresholds so spectacle ramps before the break
    tier(speed,lo=26,hi=40){const t=Math.max(0,Math.min(1,(speed-lo)/(hi-lo)));return t*t*(3-2*t);},
    follow(old,target,dt,rise=.42,fall=.27){return old+(target-old)*(1-Math.exp(-Math.max(0,Math.min(.1,dt))/(target>old?rise:fall)));}
  });
  FT.TAUNT_FRAMES = 90;
  // Presentation only. A deadline clock avoids 30 FPS becoming 24/20 FPS on
  // displays with fractional or non-divisible refresh rates. Never queue catch-up draws.
  FT.RenderPacer = class {
    constructor(){this.reset();}
    reset(){this.cap=null;this.next=null;this.last=null;}
    due(now,setting){
      const cap=String(setting)==="30"?30:0;
      if(this.cap!==cap||this.last===null||now<this.last||now-this.last>250){this.cap=cap;this.next=null;}
      this.last=now;
      if(!cap)return true;
      const period=1000/cap, tolerance=.75;
      if(this.next===null){this.next=now+period;return true;}
      if(now+tolerance<this.next)return false;
      this.next+=period*Math.max(1,Math.floor((now+tolerance-this.next)/period)+1);
      return true;
    }
  };
  FT.SLAM_DOOR_FRAMES = 60; // One second of local simulation time.
  // Door and ladder rules, shared by every door / ladder (Creator Engine paths doors.* and climb.*).
  FT.DOOR = { hp: 3, openFrames: 26, slamFrames: FT.SLAM_DOOR_FRAMES, cooldown: 24, slamSpeed: 8, propSlam: 70, smash: 95, glassSpeed: 14 };
  // Per-door overrides live on the door's layout entry as d.rules (Creator Engine paths door.<set>.<id>.<field>);
  // `locked` (1) = can't be opened by hand, only slammed or broken open.
  FT.doorRule = (d, k) => { const v = d && d.rules && d.rules[k]; return v !== undefined ? v : FT.DOOR[k] ?? 0; };
  FT.CLIMB = { reach: 20, jumpUp: 7.5, jumpSide: 3.4, ropeJumpSide: 6.2, ropeSpeed: .85 };
  // Per-ladder / per-rope overrides (Creator Engine paths ladder.<set>.<i>.<field>) live on the layout ladder or, for
  // ropes, on the rope anchor (world rope objects keep it as `src`). speed multiplies the fighter's climb speed.
  FT.climbRule = (l, k) => {
    const r = l && (l.rules || (l.src && l.src.rules)), v = r && r[k], rope = l && l.kind === "rope", C = FT.CLIMB;
    if (v !== undefined) return v;
    return k === "speed" ? (rope ? C.ropeSpeed : 1) : k === "jumpSide" ? (rope ? C.ropeJumpSide : C.jumpSide) : C[k];
  };
  FT.ENTRY_FRAMES = 72; // Initial full stop: room-local cinematic hold.
  FT.ENTRY_TRANSITION_FRAMES = 24; // Forward lens then stable frozen tableau.
  FT.ENTRY_STILL_MS = FT.ENTRY_FRAMES * 1000 / 60;
  FT.RESUME_FRAMES = 30; // 0.5 s room-local awareness at 60 Hz.
  FT.RESUME_TRANSITION_FRAMES = 1; // Reveal immediately; cosmetic only.
  FT.RESUME_FADE_FRAMES = 12; // Cosmetic live-frame fade only; never a lock.
  // CJspellsfish pause/resume: presentation-only clock, aligned with the edited
  // 1.2 s entry and 0.7 s release. The original simulation locks are unchanged.
  FT.TemporalCue = Object.freeze({
    entryFrames: FT.ENTRY_FRAMES, resumeFrames: FT.RESUME_FRAMES,
    tailFrames: FT.RESUME_FADE_FRAMES,
    entryProgress(age) {
      // Immediate impact, then a measured expanding front during the first 24 ticks.
      const u=Math.max(0,Math.min(1,age/FT.ENTRY_TRANSITION_FRAMES));
      return 1-Math.pow(1-u,1.65);
    },
    releaseStrength(age) {
      // The first hit restores color immediately; resonance recedes over the pose
      // and the existing live-frame tail, never extending room awareness.
      const u=Math.max(0,Math.min(1,age/(FT.RESUME_FRAMES+FT.RESUME_FADE_FRAMES)));
      return Math.pow(1-u,1.3);
    }
  });
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sign = v => (v > 0 ? 1 : v < 0 ? -1 : 0);
  const approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));
  const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const finite = (v, d = 0) => (Number.isFinite(v) ? v : d);
  // Small deterministic generator (mulberry32) so simulations replay identically.
  function rng(seed) {
    let s = seed >>> 0;
    const f = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.state = () => s;
    f.set = v => { s = v >>> 0; };
    return f;
  }
  // Dedicated cosmetic RNG: replay-stable, independent of combat/world randomness.
  FT.TimePosePair = function(seed,tick,id) {
    const random=rng((Math.imul(seed|0,0x9e3779b1)^Math.imul(tick|0,0x85ebca6b)^Math.imul(id|0,0xc2b2ae35))>>>0);
    const entry=Math.floor(random()*11),slot=Math.floor(random()*10);
    return {entry,resume:slot>=entry?slot+1:slot,cast:tick,start:-1,end:-1};
  };
  // Input bits, shared by local input, bots and the network layer.
  const B = {
    left: 1, right: 2, up: 4, down: 8, jump: 16, dash: 32, light: 64, medium: 128, heavy: 256,
    guard: 512, grab: 1024, special: 2048, ability: 4096, interact: 8192, env: 16384, pass: 32768, ping: 65536, taunt: 262144
  };
  const BUTTONS = Object.keys(B);
  // Shared simulation/presentation predicate, derived entirely from replicated input.
  // Guard, crouch, cargo and classic practice profiles retain their old controls.
  const sprintIntent = (f, P) => {
    const bits=f.held||0, dir=!!(bits&B.right)-!!(bits&B.left);
    return !P.legacy && !!f.grounded && !f.crouch && !f.carry &&
      f.banner<0 && !!dir && !!(bits&B.dash) && !(bits&(B.guard|B.down)) ? dir : 0;
  };
  FT.util = { NO_AUTO: 131072, clamp, lerp, sign, approach, overlap, finite, rng, B, BUTTONS, sprintIntent };
})(globalThis);
