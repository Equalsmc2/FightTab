/* Fighter state machine, combat resolution and Canary's kit. */
(function (g) {
  "use strict";
  const FT = g.FT, U = FT.util, { clamp, sign, approach, B } = U;
  const C = FT.campus;
  const BUF = 8;
  const NAMES = U.BUTTONS;
  const HIT_STATES = new Set(["hit", "tumble"]);
  const prof = f => f.practiceProfile || FT.fighters[f.char];

  const has = (f, n) => f.buf[n] > 0;
  // direction held when a button was pressed (so buffered inputs keep their direction)
  const dirOf = (f, btn) => (btn && f.pdir && f.pdir[btn] !== undefined && f.buf[btn] > 0 ? f.pdir[btn] : f.held & 15);
  const use = (f, n) => { f.buf[n] = 0; };
  const held = (f, n) => (f.held & B[n]) !== 0;
  const horiz = f => (held(f, "right") ? 1 : 0) - (held(f, "left") ? 1 : 0);
  const vert = f => (held(f, "down") ? 1 : 0) - (held(f, "up") ? 1 : 0);
  const inHitstun = f => HIT_STATES.has(f.state) || f.state === "grabbed";
  const alive = f => f.state !== "ko" && f.state !== "dead";
  const height = f => (["slide","landroll"].includes(f.state) ? 26 : f.state === "down" ? 26 : f.crouch ? prof(f).crouchH : f.h);

  function input(w, f, bits) {
    f.prevHeld = f.held; f.held = bits >>> 0;
    const press = f.held & ~f.prevHeld;
    if (f.frozen) {
      f.buf = {};
      if (w.roomResuming(f.room)) return;
      // A frozen fighter can spend a fully banked watch on the input edge. An already
      // requested cast interrupted only by another stop is also a valid activation.
      if (((press & B.ability) || f.state === "stopcast") && alive(f) && f.stopCharge >= prof(f).stop.minCharge && !w.stops.some(t => t.owner === f.id)) {
        const frames=f.stopCharge; f.stopCharge=0; f.stopReady=0; if(f.state==="stopwind"||f.state==="stopcast")stand(f);
        w.beginStop(f,"full",frames); w.computeFrozen();
      }
      return;
    }
    if (f.hitstop <= 0) for (const k in f.buf) if (f.buf[k] > 0) f.buf[k]--;
    for (let i = 0; i < NAMES.length; i++) if (press & B[NAMES[i]]) {
      const btn=NAMES[i], d=f.held&15;
      f.buf[btn] = btn === "jump" ? 6 : btn === "dash" ? 4 : BUF; f.pdir[btn]=d;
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
        const routes=L?[P.autoRoutes?.[(!f.grounded?"j":"")+L],...(L==="L"?[P.pursuitRoute]:[])]:[];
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

  function setState(f, s) { if (f.state === "stopwind" && s !== "stopwind" && f.stopCharge < prof(f).stop.minCharge) f.stopCharge = 0; f.state = s; f.sf = 0; f.setupRemainder = 0; }
  function stand(f) { setState(f, f.grounded ? "stand" : "air"); f.crouch = false; }

  // ---------------------------------------------------------------- update
  function update(w, f) {
    const P = prof(f);
    if (f.frozen) return;
    if (f.state === "dead") {
      f.respawn--; if (f.respawn <= 0) respawn(w, f);
      return;
    }
    if (f.hitstop > 0) { f.hitstop--; return; }
    // Net use is a single airborne resource: only actual supported footing restores it.
    const footing=f.grounded && f.state!=="climb" && (!f.ground?.mass || f.ground.grounded && !f.ground.armed);
    if (footing && w.supports(f,2).length) { f.lassoUsed=false; f.coyote=7; }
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
    const s = f.state;
    switch (s) {
      case "stand": case "crouch": doStand(w, f, P); break;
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
      case "counter": doCounter(w, f, P); break;
      case "led": doLed(w, f, P); break;
      case "toss": doToss(w, f, P, prevSF); break;
      case "lasso": doNetCast(w, f, P, prevSF); break;
      case "netted": doNetted(w, f, P); break;
      case "stopwind": doStopWind(w, f, P); break;
      case "stopcast": doStopCast(w, f, P); break;
      case "ko": f.vx *= 0.97; f.vy = Math.min(f.vy + P.gravity, P.fall); if (f.sf >= 54) { setState(f, "dead"); f.respawn = Math.max(10, w.opt.respawn - 54); } break;
    }
    // Manual cancellation may begin the room reveal during this very update.
    if(f.frozen && w.roomResuming(f.room))return;
    // physics
    if (!["grabbed", "carried", "door", "climb", "netted", "dead", "ledge"].includes(f.state)) {
      if (f.grounded && !["hit", "tumble", "ko"].includes(f.state)) f.vy = 0;
      w.moveBody(f);
      if (f.grounded && f.state === "air") { /* landed inside moveBody */ }
    }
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
    const h = horiz(f), sp = w.spillAt(f);
    const max = P.run * carryMul(f);
    if (h && !f.crouch && !P.legacy) {
      const rate=f.vx*h<0?P.reverse:Math.abs(f.vx)>max?P.traction:P.accel;
      f.face=h; f.vx=approach(f.vx,h*max,rate*(sp?.25:1));return;
    }
    if (h && !f.crouch) { f.face = h; f.vx = approach(f.vx, h * max, P.accel * (sp ? 0.25 : 1)); }
    else f.vx = approach(f.vx, 0, P.brake * (sp ? 0.08 : 1) * (f.crouch ? 1.3 : 1));
  }
  // Surface gradient is positive when travel is downhill (world Y points down).
  function slideGrade(f) {
    const p=f.ground;
    return p && ["stairs","firestairs","bleachers"].includes(p.kind) && Number.isFinite(p.y0) && p.x1>p.x0 ? (p.y1-p.y0)/(p.x1-p.x0) : 0;
  }
  function startSlide(w,f,P,dir,fromDash=false) {
    f.face=dir; f.crouch=true; f.prefV=1;
    // A deliberate slide from a dash keeps its entry impulse. A running slide
    // never manufactures speed: only a downhill surface can accelerate it.
    if(fromDash) f.vx=dir*Math.max(Math.abs(f.vx)*(sign(f.vx)===dir?1:0),P.dash.speed*.88*carryMul(f));
    setState(f,"slide");
    w.ev("skid",{id:f.id,x:f.x,y:f.y,room:f.room,dir});
  }
  function doStand(w, f, P) {
    // Direction + down on a staircase is a descent request, not a crouch/slide.
    const stairDescent = held(f,"down") && horiz(f) && (f.ground && ["stairs","firestairs","stairlanding","firelanding"].includes(f.ground.kind) || w.staticPlats.some(p=>["stairs","firestairs"].includes(p.kind) && Math.abs(f.y-Math.min(p.y0,p.y1))<3 && Math.abs(f.x-(p.y0<p.y1?p.x0:p.x1))<45));
    f.crouch = held(f, "down") && !f.carry && !stairDescent;
    f.state = f.crouch ? "crouch" : "stand";
    if (!f.grounded) { setState(f, "air"); return; }
    if (actGround(w, f, P)) return;
    if(!P.legacy && f.crouch && !f.carry && Math.abs(f.vx)>P.run*.64){startSlide(w,f,P,sign(f.vx));return;}
    groundMove(w, f, P);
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
      if (held(f, "guard") || !h) { setState(f, "dodge"); f.roll = held(f, "guard") ? h : 0; w.ev("dodge", { id: f.id, x: f.x, y: f.y, room: f.room }); }
      else { f.face = h; setState(f, "dash"); w.ev("dash", { id: f.id, x: f.x, y: f.y, room: f.room, dir: h }); }
      return true;
    }
    if (held(f, "guard") && !f.carry) { setState(f, "guard"); f.guardT = 0; return true; }
    if (has(f, "env")) { use(f, "env"); trySwitch(w, f); }
    if (vert(f) && tryNet(w,f)) return true;
    if (held(f, "up") && tryLadder(w, f, -1)) return true;
    if (held(f, "down") && tryLadder(w, f, 1)) return true;
    return false;
  }
  // Inputs valid on the ground and in the air.
  function actCommon(w, f, P) {
    if (has(f, "interact")) { use(f, "interact"); if (tryPickup(w,f)) return true; if (f.grounded && trySwitch(w,f)) return true; if (f.grounded && tryDoor(w,f)) return true; }
    if (has(f, "pass")) { use(f, "pass"); if (f.banner >= 0) { throwBanner(w,f); return true; } }
    if (has(f, "ping")) { use(f, "ping"); w.ping(f, "here"); }
    if (has(f, "ability")) { use(f, "ability"); if (held(f, "ability") && tryAbility(w, f, P)) return true; }
    if (has(f, "special")) { f.spDir = dirOf(f, "special"); use(f, "special"); const r = trySpecial(w, f, P); f.spDir = undefined; if (r) return true; }
    if (has(f, "grab")) { use(f, "grab"); if (tryGrab(w, f, P)) return true; }
    for (const [btn, L] of [["heavy", "H"], ["medium", "M"], ["light", "L"]]) {
      if (has(f, btn)) {
        if (f.banner >= 0) { use(f, btn); throwBanner(w,f); return true; }
        if (f.carry && f.carry.type === "fighter") { use(f, btn); tossAlly(w,f); return true; }
        if (f.carry && f.carry.type === "prop") { use(f, btn); throwProp(w, f); return true; }
        let mv=pickMove(f,L);
        if(L==="L" && f.grounded && !(f.held&U.NO_AUTO) && P.pursuitRoute && mv==="8L") mv=P.pursuitRoute[0];
        use(f,btn);startAttack(w,f,mv);f.chain=[f.move];f.chainRB=false; return true;
      }
    }
    return false;
  }
  function pickMove(f, L) {
    const btn = { L: "light", M: "medium", H: "heavy" }[L], d = dirOf(f, btn);
    const v = (d & B.down ? 1 : 0) - (d & B.up ? 1 : 0), h = (d & B.right ? 1 : 0) - (d & B.left ? 1 : 0);
    if (!f.grounded) return "j" + (v < 0 ? "8" : v > 0 ? "2" : "") + L;
    if (v > 0) return "2" + L;
    if (v < 0) return "8" + L;
    if (h) { f.face = h; return "6" + L; }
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
      setState(f, "air"); f.fastFall = false;
      w.ev("jump", { id: f.id, x: f.x, y: f.y, room: f.room, short: !full });
    }
  }
  // ---------------------------------------------------------------- air
  function airDrift(f, P) {
    const h = horiz(f), m = carryMul(f);
    if(!P.legacy && h && f.vx*h>P.airMax*m) f.vx=approach(f.vx,h*P.airMax*m,P.traction*.5);
    else if (h) f.vx = approach(f.vx, h * P.airMax * m, P.airAccel);
    else f.vx = approach(f.vx, 0, P.legacy?.05:P.airBrake);
  }
  function gravity(f, P) {
    if(f.jumpCut && !held(f,"jump")){if(f.vy<0)f.vy=Math.max(f.vy*Math.abs(P.shortHop/P.jump),P.shortHop);f.jumpCut=false;}
    if(f.vy>=0) f.jumpCut=false;
    const pull=P.legacy?P.gravity:Math.abs(f.vy)<1.9?P.apex:f.vy<0?P.rise:P.gravity;
    if (f.fastFall && f.vy > -1) f.vy = P.fastFall;
    else f.vy = Math.min(f.vy + pull, P.fall);
  }
  function doAir(w, f, P) {
    if (f.grounded) { stand(f); return; }
    if (actAir(w,f,P)) return;
    const side=horiz(f);
    if (!P.legacy && side && held(f,"up") && !f.carry && !f.wallLock && f.vy>=-2) {
      for (const p of w.staticPlats) {
        if (p.y0===p.y1 && Math.abs((side>0?p.x0:p.x1)-f.x-side*f.w/2)<=5 && grabEdge(w,f,p,side)) return;
      }
    }
    airDrift(f, P); gravity(f, P);
  }
  function actAir(w, f, P) {
    if (actCommon(w, f, P)) return true;
    if(!P.legacy && has(f,"jump") && f.coyote>0){use(f,"jump");f.coyote=0;f.vy=P.jump;f.jumpCut=true;f.fastFall=false;w.ev("jump",{id:f.id,x:f.x,y:f.y,room:f.room});return true;}
    if (has(f, "jump") && f.jumps > 0 && f.carry?.type !== "fighter" &&
       (P.legacy || f.vy<3 || !w.supports(f,Math.min(18,f.vy+2)).some(s=>s.y>=f.y))) {
      use(f, "jump"); f.jumps--; f.vy = P.airJump; f.fastFall = false;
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
    if (has(f, "down") && f.vy > -2 && !f.fastFall) { use(f, "down"); f.fastFall = true; }
    if (vert(f) && tryNet(w,f)) return true;
    if (held(f, "up") && tryLadder(w, f, -1)) return true;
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
    setState(f, "airdash"); f.fastFall = false;
    w.ev("airdash", { id: f.id, x: f.x, y: f.y, room: f.room, dir: f.face });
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
    f.vx = f.face * (D.speed - (D.speed - (P.legacy?P.run:D.speed*P.retention)) * (f.sf / D.frames)) * (w.spillAt(f) ? 1.1 : 1);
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
      if (f.grounded) { setState(f, "dodge"); f.roll = horiz(f); w.ev("dodge", { id: f.id, x: f.x, y: f.y, room: f.room }); }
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
  function startAttack(w, f, id) {
    const m = prof(f).moves[id]; if (!m) return;
    f.state = "attack"; f.move = id; f.sf = 0; f.setupRemainder = 0; f.hitIds = []; f.hitAny = false; f.blocked = false; f.atkSerial++;
    f.crouch=!!m.crouch;f.fastFall=false;f.jumpCut=false;f.coyote=0;f.confirmId=0;
    if(!f.grounded && m.stall) f.vy=Math.min(f.vy,m.stall);
    if(!f.grounded && m.thrust) f.vx=clamp(f.vx+f.face*m.thrust,-14,14);
    if (f.spawnInv > 0) f.spawnInv = 0;
    w.ev("swing", { id: f.id, x: f.x, y: f.y, room: f.room, lvl: m.lvl, move: id });
  }
  function doAttack(w, f, P) {
    const m = P.moves[f.move];
    const total = m.s + m.a + m.r;
    if (m.motion) for (const [a, b, v] of m.motion) if (f.sf >= a && f.sf < b) f.vx = f.face * v;
    // Authored aerial attack motion; fixed velocity, never target tracking.
    if (m.airLift && f.sf === 1 && !f.grounded) f.vy = Math.min(f.vy, m.airLift);
    if (m.hop && f.sf === 2 && f.grounded) { f.vy = m.hop; f.grounded = false; f.ground = null; }
    if (m.dive && f.sf >= m.s && f.sf < m.s + m.a && !f.grounded) { f.vx = f.face * m.dive[0]; f.vy = m.dive[1]; }
    if (f.grounded) { if (!m.motion || !m.motion.some(([a, b]) => f.sf >= a && f.sf < b)) f.vx = approach(f.vx, 0, 0.7); }
    else if (!m.dive || f.sf < m.s || f.sf >= m.s + m.a) { airDrift(f, P); gravity(f, P); }
    // cancels (hit-confirm; block allows chains but not jump/dash cancels)
    if (f.hitAny && f.sf >= m.s) {
      const lvl=m.lvl, route=P.pursuitRoute, step=route?.indexOf(f.move)??-1;
      if(step>=0 && step+1<route.length && !f.blocked && has(f,"light") && !(f.held&U.NO_AUTO) &&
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
        const route = P.autoRoutes?.[(!f.grounded ? "j" : "") + L];
        // Only a fresh neutral press on a confirmed hit, in an uninterrupted matching chain.
        // Blocked contacts, throws and directional overrides cannot advance auto chains.
        const pos = route ? route.indexOf(f.move) : -1;
        if (!(f.held & U.NO_AUTO) && !d && !f.blocked && pos >= 0 && pos + 1 < route.length &&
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
          use(f,"down");f.fastFall=true;f.vy=Math.max(1,f.vy);setState(f,"air");return;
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
    const stable=!f.ground?.mass || f.ground.grounded && !f.ground.armed && !f.ground.carrier;
    if(stable){f.jumps=prof(f).airJumps;f.airDash=prof(f).airDashes;f.lassoUsed=false;f.wallSpent=0;}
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
        setState(f, "down"); f.inv = 999; f.vx *= 0.4; f.kd = false; f.trip = false;
        w.ev("knockdown", { id: f.id, x: f.x, y: f.y, room: f.room, power: speed }); return;
      }
      f.vy = 0; return;
    }
    if (f.state === "attack") {
      const m = P.moves[f.move];
      if (m.air) { f.lag = m.land || 6; setState(f, "land"); f.vx*=P.legacy?.5:P.retention; w.ev("land", { id: f.id, x: f.x, y: f.y, room: f.room }); }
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
      if (!f.grounded) { f.crouch=false; setState(f,"air"); return; }
      const roll=f.state==="landroll";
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
      if(clear && (!held(f,"down") || Math.abs(f.vx)<.65)){stand(f);return;}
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
    if (f.grounded && f.state === "hit") f.vx = approach(f.vx, 0, 0.55);
    else { f.vy = Math.min(f.vy + P.gravity * f.combo.grav, P.fall + 2); f.vx *= 0.992; }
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
    if (f.banner >= 0) { const b=w.banners[f.banner]; if (vert(f)>0 && !horiz(f)) w.dropBanner(b,f); else throwBanner(w,f); return true; }
    if (f.carry && f.carry.type === "prop") { throwProp(w, f); return true; }
    if (f.carry && f.carry.type === "fighter") { tossAlly(w, f); return true; }
    setState(f, "grab"); f.grabbed = false;
    w.ev("grabtry", { id: f.id, x: f.x, y: f.y, room: f.room });
    return true;
  }
  function canCarryAlly(w,f,o) {
    return o!==f && o.team===f.team && alive(o) && !o.heldBy && !o.netTrap &&
      !["door","climb","hold","netted"].includes(o.state) && (!inHitstun(o)||o.frozen) &&
      !segBlocked(w,f.x,f.y-36,o.x,o.y-height(o)/2);
  }
  function carryAlly(w,f,o) {
    if(o.carry || o.banner>=0) dropCarry(w,o);
    f.carry={type:"fighter",id:o.id}; o.heldBy=f.id; setState(o,"carried");
    o.door=null; o.ground=null; o.grounded=false; o.coyote=0;
    w.ev("lift",{id:f.id,x:o.x,y:o.y-40,room:f.room}); stand(f);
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
        if (o === f || !alive(o) || o.heldBy || o.state === "door" || o.state === "climb") continue;
        if (o.x + o.w / 2 < x0 || o.x - o.w / 2 > x1 || o.y - height(o) > y1 || o.y < y0) continue;
        const foe = o.team !== f.team;
        if (foe && (o.inv > 0 || o.spawnInv > 0 || inHitstun(o) || o.state === "down" || o.state === "getup" )) continue;
        if(foe && !o.grounded && f.grounded)continue;
        if (!foe && !canCarryAlly(w,f,o)) continue;
        const d = Math.abs(o.x - f.x) + (foe ? 0 : 20);
        if (d < bd) { bd = d; best = o; }
      }
      if (best) {
        if(early && (best.team!==f.team || f.sf<Math.ceil(4/FT.setupRates.allyPickup)))return;
        f.grabbed = true;
        if (best.team !== f.team) {
          // A throw is damaging offensive contact; the grab itself is not.
          setState(f, "hold"); f.holdT = 0; f.holdId = best.id;
          best.heldBy = f.id; setState(best,"grabbed"); best.techT = best.frozen ? 0 : 8; if (best.carry || best.banner >= 0) dropCarry(w, best);
          best.door = null;
          w.ev("grab", { id: f.id, x: f.x + f.face * 24, y: f.y - 40, room: f.room });
        } else {
          carryAlly(w,f,best);
        }
        return;
      }
      if (f.banner < 0) {
        let bp = null; bd = 1e9;
        for (const p of w.props) {
          if (!canPickupProp(f,p) || !pickupReachable(w,f,p)) continue;
          if (p.x + p.w / 2 < x0 - 6 || p.x - p.w / 2 > x1 + 6 || p.y - p.h > y1 || p.y < y0) continue;
          const d = Math.abs(p.x - f.x); if (d < bd) { bd = d; bp = p; }
        }
        if (bp) {
          f.grabbed = true; pickupProp(w,f,bp);
          stand(f); return;
        }
      }
    }
    if (f.sf >= 26) stand(f);
  }
  // F picks up reachable items first, then a willing-side teammate; never an enemy.
  // I retains its original directional combat grab route.
  function canPickupProp(f,p) {
    return !!(p.lift && !p.carrier && !p.dead && p.kind!=="led" && p.kind!=="debris" && (p.kind!=="trombone" || (p.instrumentOwner===f.id && f.tromb===p.id)));
  }
  function pickupReachable(w,f,p) {
    return p.room===f.room && !segBlocked(w,f.x,f.y-36,clamp(f.x,p.x-p.w/2,p.x+p.w/2),clamp(f.y-36,p.y-p.h+1,p.y-1));
  }
  function pickupProp(w,f,p) {
    if (!canPickupProp(f,p) || !pickupReachable(w,f,p)) return false;
    if (p.kind === "trombone") {
      p.dead=true; p.slideRequest=0; f.tromb=0;
      w.ev("retrieve",{id:f.id,x:f.x,y:f.y-40,room:f.room}); return true;
    }
    f.carry = { type: "prop", id: p.id, mass: p.mass };
    p.pickupLift = true;
    p.carrier = f.id; p.armed = 0; p.vx = p.vy = 0; p.av = 0; p.ang = 0; p.grounded = false; p.personal = 0; p.ground=null; delete p.tipTarget;
    { const size=FT.propSize(p.kind,0,p.ext,true);p.y+=(size.h-p.h)/2;Object.assign(p,size); }
    w.ev("pickupprop", { id: f.id, x: p.x, y: p.y, room: f.room, kind: p.kind }); return true;
  }
  function tryPickup(w,f) {
    if (f.carry || f.banner >= 0 || f.heldBy) return false;
    const box={x0:f.x-54,x1:f.x+54,y0:f.y-74,y1:f.y+2};
    const reachable=p=>p.x+p.w/2>=box.x0 && p.x-p.w/2<=box.x1 && p.y-p.h<=box.y1 && p.y>=box.y0 && pickupReachable(w,f,p);
    const options=[];
    for(const b of w.banners) if(w.canGrabBanner(f,b,box)&&reachable(b)) options.push({p:b,banner:true});
    for(const p of w.props) if(canPickupProp(f,p)&&reachable(p)) options.push({p,banner:false});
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
  function doHold(w, f, P) {
    const o = w.fighter(f.holdId);
    f.holdT++;
    if (!o || o.heldBy !== f.id || o.state !== "grabbed") { stand(f); return; }
    const h = horiz(f);
    f.vx = f.grounded ? approach(f.vx, h * P.run * 0.4, 0.4) : f.vx;
    if (!f.grounded) gravity(f, P);
    if (["light", "medium", "heavy", "grab", "special"].some(b => has(f, b)) || f.holdT >= 45) {
      for (const b of ["light", "medium", "heavy", "grab", "special"]) use(f, b);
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
      if (has(f, "grab")) { // throw escape
        use(f, "grab"); f.heldBy = 0; setState(f, "clash"); f.hs = 14; f.vx = h.face * 5;
        setState(h, "clash"); h.hs = 14; h.vx = -h.face * 5;
        w.ev("tech", { id: f.id, x: (f.x + h.x) / 2, y: f.y - 40, room: f.room }); return;
      }
    }
  }
  function doThrow(w, f, o, dir) {
    o.heldBy = 0;
    const T = { forward: [9.6, -3, 8, 24, true], back: [9.2, -3.4, 8, 24, true], up: [0.8, -13.5, 7, 34, false], down: [0.5, -9, 9, 30, false] }[dir];
    if (dir === "back") f.face = -f.face;
    const fake = { dmg: T[2], hs: T[3], bs: 0, kb: [T[0], T[1]], wallbounce: T[4], slam: T[4], launch: dir === "up", throwHit: true };
    o.x = f.x + f.face * 22; o.state = "hit";
    applyHit(w, f, o, fake, 2, "throw-" + dir);
    if (dir === "down") { o.vy = -9; o.combo.gb = true; w.ev("groundbounce", { id: o.id, x: o.x, y: o.y, room: o.room }); }
    setState(f, "attack"); f.move = "5M"; f.sf = 8 + 4; f.hitAny = true; f.blocked = false; f.chain = ["throw"]; f.throwDir=dir;
    w.ev("throw", { id: f.id, x: f.x, y: f.y - 40, room: f.room, dir });
  }
  function doCarried(w, f, P) {
    const c = w.fighter(f.heldBy);
    if (!c || !c.carry || c.carry.id !== f.id || !alive(c)) { f.heldBy = 0; setState(f, "air"); f.grounded = false; return; }
    f.x = c.x - c.face * 6; f.y = c.y - c.h + 18; f.vx = c.vx; f.vy = c.vy; f.face = c.face; f.grounded = false;
    if (has(f, "jump")) { // allies always keep agency: hop off
      use(f, "jump"); c.carry = null; f.heldBy = 0; f.vy = -9; f.vx = horiz(f) * 4; setState(f, "air");
      w.ev("jump2", { id: f.id, x: f.x, y: f.y, room: f.room });
    }
  }
  function tossAlly(w, f) {
    const o = w.fighter(f.carry.id); f.carry = null;
    if (!o) return;
    o.heldBy = 0; setState(o, "air"); o.grounded = false; o.inv = 8;
    const v=vert(f),h=horiz(f);if(h)f.face=h;
    o.ground=null;o.coyote=0;o.vx=f.face*(v<0?4:v>0?7:12)+f.vx*.4;o.vy=v<0?-15:v>0&&!f.grounded?8:-7;
    o.face=f.face;
    setState(f,"attack");f.move=f.grounded?"5L":"jL";f.sf=2;f.hitAny=false;f.hitIds=[];f.chain=["throwally"];f.throwDir=v<0?"up":v>0?"down":"forward";
    // Throw gesture is presentation only; don't produce a free melee hitbox.
    f.hitAny=false;
    w.ev("toss", { id: f.id, x: f.x, y: f.y - 60, room: f.room });
  }
  function throwProp(w, f) {
    const p = w.prop(f.carry.id); f.carry = null;
    if (!p) return;
    p.carrier = 0;
    const v = vert(f), h = horiz(f);
    if (h) f.face = h;
    const sp = clamp(15 / Math.sqrt(p.mass / 3), 5, 15);
    p.vx = f.face * (v < 0 ? sp * 0.3 : v > 0 ? sp * 0.6 : sp) + f.vx * 0.4;
    p.vy = v < 0 ? -sp * 0.95 : v > 0 ? (f.grounded ? -2 : sp * 0.7) : -3.2;
    p.x = f.x + f.face * (f.w / 2 + p.w / 2 - 6); p.y = f.y - 46 + p.h / 2;
    {const size=FT.propSize(p.kind,p.ang,p.ext);p.y+=(size.h-p.h)/2;Object.assign(p,size);}
    if (FT.Carry) { FT.Carry.release(p); FT.Carry.clear(w, p, f.x); }
    p.av = f.face * (0.18 + 0.4 / Math.max(1, p.mass / 3));
    p.owner = f.id; p.team = f.team; p.armed = 90; p.grounded = false; p.hitT = {};
    markPersonal(w, f, p);
    setState(f, "attack"); f.move = "5L"; f.sf = 2; f.hitAny = false; f.chain = ["throwprop"]; f.throwMass=p.mass; f.throwDir=v<0?"up":v>0?"down":"forward"; f.hitIds=[];
    w.ev("throwprop", { id: f.id, x: f.x, y: f.y - 50, room: f.room, kind: p.kind, mass: p.mass, dir:f.throwDir });
  }
  function dropCarry(w, f) {
    if (f.banner >= 0) { const b=w.banners[f.banner]; if (b?.carrier===f.id) w.dropBanner(b,f); }
    if (!f.carry) return;
    if (f.carry.type === "prop") { const p = w.prop(f.carry.id); if (p) { p.carrier = 0; p.vx = f.vx * 0.5; p.vy = -2; p.grounded = false; p.ground=null; {const size=FT.propSize(p.kind,p.ang,p.ext);p.y+=(size.h-p.h)/2;Object.assign(p,size);} if (FT.Carry) { FT.Carry.release(p); FT.Carry.clear(w, p, f.x); } } }
    else { const o = w.fighter(f.carry.id); if (o) { o.heldBy = 0; setState(o, "air"); o.grounded = false; } }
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
      if (f.y > d.y1 + 8 || f.y < d.y1 - 64) continue; // standing on a crate or cart against the door still reaches the opening
      const cx = (d.x0 + d.x1) / 2, dist = Math.abs(f.x - cx);
      if (dist > 66 || dist >= bd) continue;
      if (f.doorLock > 0 && f.doorLockId === d.id) continue;
      best = d; bd = dist;
    }
    if (!best) return false;
    const cx = (best.x0 + best.x1) / 2, side = f.x < cx ? 1 : -1;
    if (w.doorBlocked(best, side)) { w.ev("blocked", { id: f.id, x: cx, y: best.y1 - 60, room: f.room }); return true; }
    setState(f, "door"); f.door = { id: best.id, side, from: f.x, to: side > 0 ? best.x1 + f.w / 2 + 8 : best.x0 - f.w / 2 - 8 };
    f.face = side; f.vx = 0; dropCarryIfFighter(w, f);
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
      if (Math.abs(f.x - cx) > 20) continue;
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
    f.vy=v*P.climbSpeed*(l.kind==="rope"?.85:1); f.vx = 0;
    if (has(f, "jump")) { use(f, "jump"); setState(f, "air"); f.climbLock=10;f.vy=-7.5;f.vx=horiz(f)*(l.kind==="rope"?6.2:3.4); return; }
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
  // ---------------------------------------------------------------- specials
  function trySpecial(w, f, P) {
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
      if (myStop) { w.ev("deny", { id: f.id, x: f.x, y: f.y - 90, room: f.room }); return false; }
      setState(f, "counter");
      f.counterLive = false; f.crouch = false; f.fastFall = false;
      w.ev("counterstance", { id: f.id, x: f.x, y: f.y - 40, room: f.room });
      return true;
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
      w.beginStop(f,charged?"full":"mini",frames);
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
      const r=C.rooms[f.room]; if(!r)return;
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
  function netFrozen(w,n){return w.roomResuming(n.room)||w.stops.some(s=>s.room===n.room)&&!w.stops.some(s=>s.room===n.room&&s.owner===n.owner);}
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
    const mine = w.stops.find(s => s.owner === f.id);
    if (mine) {
      if (w.tick - mine.start >= P.stop.minCancel) {w.endStop(mine, "manual");if(w.roomResuming(f.room))return true;}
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
    f.crouch=false; f.fastFall=false; setState(f,"stopcast"); return true;
  }
  function doStopWind(w, f, P) {
    // Release locks this single rev. The next E press always spends a valid bank.
    if (!held(f,"ability")) { use(f,"ability"); stand(f); return; }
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
    // Three simulation frames after input; a hit during startup interrupts without spending.
    specialPhysics(f,P);
    if(f.sf>=P.stop.startup){f.stopReady=f.stopCharge;stand(f);}
  }
  // Same-tick activations resolve together. A denied attempt does not consume stored charge.
  function resolveStops(w) {
    for(const f of w.fighters.filter(f=>f.stopReady)){
      const frames=f.stopReady; f.stopReady=0;
      if(w.roomResuming(f.room)||!alive(f)||frames<prof(f).stop.minCharge||w.stops.some(s=>s.owner===f.id))continue;
      f.stopCharge=0;w.beginStop(f,"full",frames);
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
  function activeBoxes(f) {
    if (f.state !== "attack" || f.frozen || f.hitstop > 0 || f.chain?.some(x=>["throwbanner","throwally","throwprop","throw"].includes(x))) return [];
    const m = prof(f).moves[f.move]; if (!m) return [];
    return (FT.moveHitboxes?FT.moveHitboxes(m):m.hit).filter(h => f.sf >= h.f0 && f.sf <= h.f1).map(h => ({ hb: h, r: hitRect(f, h), lvl: m.lvl }));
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
      for (const { hb, r, lvl } of boxes.get(a)) {
        for (const d of F) {
          if (d === a || w.roomResuming(d.room) || !alive(d) || a.hitIds.includes(d.id)) continue;
          if (d.team === a.team && !w.opt.friendlyFire) continue;
          if (d.inv > 0 || d.spawnInv > 0 || d.state === "door" && d.sf >= 7 || d.state === "down" || d.heldBy === a.id) continue;
          const dr=hurtBoxes(d).find(b=>U.overlap(r,b));
          if (dr) cand.push({ a, d, hb, lvl, move:a.move, contact:{x:(Math.max(r.x0,dr.x0)+Math.min(r.x1,dr.x1))/2,y:(Math.max(r.y0,dr.y0)+Math.min(r.y1,dr.y1))/2} });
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
        // props and breakables struck by attacks
        for (const p of w.props) {
          if (p.carrier || p.dead || a.hitIds.includes(-p.id)) continue;
          const pr = { x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: p.y - p.h, y1: p.y };
          if (!U.overlap(r, pr) || !FT.propOverlaps(p,r)) continue;
          const px=clamp(a.x,Math.max(r.x0,pr.x0),Math.min(r.x1,pr.x1)),py=clamp(a.y-height(a)/2,Math.max(r.y0,pr.y0),Math.min(r.y1,pr.y1));
          if(segBlocked(w,a.x,a.y-height(a)/2,px,py))continue;
          a.hitIds.push(-p.id);
          // Swatting a bulb primes it; its fuse only runs in its own time domain.
          if(p.kind==="led"){w.primeLed(p,"strike");continue;}
          const k = 6 / Math.sqrt(Math.max(0.5, p.mass));
          const kb = hb.propKb || hb.kb;
          const vx = a.face * kb[0] * k + a.vx * 0.3;
          // Blocking is a collision property, not an infinite vertical mass. Keep
          // ordinary sideways pushes grounded, but let deliberate rising attacks lift
          // solid props when their mass permits. Heavy cabinets resist weak launches.
          const rising = /^(j)?8[LMH]$/.test(a.move) || hb.launch;
          const lift = rising ? Math.max(0, -kb[1] * k - p.mass * 0.10) : 0;
          const vy = p.block ? -lift : Math.min(kb[1] * k - 2.5, -2);
          // Solid furniture uses the actual overlap point; loose items retain
          // their established throw spin, including stopped-time cancellation.
          const cx=(Math.max(r.x0,pr.x0)+Math.min(r.x1,pr.x1))/2;
          const cy=(Math.max(r.y0,pr.y0)+Math.min(r.y1,pr.y1))/2;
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
            if (!p.block || p.grounded || lift > 0) p.vy = vy;
            p.av = av;
          }
          if (!p.block || p.vy < 0) { p.grounded = false; p.ground = null; p.rest0 = 0; }
          p.owner = a.id; p.team = a.team; p.armed = 50; p.hitT = {};
          if (p.kind === "trombone") p.armed = 30;
          const impact = hb.dmg * 10 * (lvl / 2);
          if (p.frozen) {
            // No personal-time release for a strike: even destruction waits for resume.
            (p.stopImpacts ||= []).push(impact);
          } else {
            markPersonal(w, a, p);
            w.propImpact(p, impact, "strike");
          }
          w.ev("strikeprop", { id:p.id, x:px, y:py, room:p.room, kind:p.kind, mat:p.mat, lvl, frozen:!!p.frozen, dir:a.face });
          if (!a.hitAny) a.hitstop = Math.max(a.hitstop, 3);
        }
        // A real hitbox must reach the material; do not strike through another wall.
        for (const k of C.breakables) {
          const st = w.breaks[k.id]; if (st.broken || a.hitIds.includes("b" + k.id) || !U.overlap(r,k)) continue;
          const x=clamp(a.x,k.x0,k.x1),y=clamp(a.y-height(a)/2,Math.max(k.y0,r.y0),Math.min(k.y1,r.y1));
          if(segBlocked(w,a.x,a.y-height(a)/2,x,y,k))continue;
          a.hitIds.push("b"+k.id);
          w.damageBreakable(k,Math.max(8,hb.dmg*4+lvl*5),a.room);
          a.hitstop=Math.max(a.hitstop,3);
        }
        for(const d of C.doors){
          if(w.doors[d.id].state!=="closed"||a.hitIds.includes("d"+d.id)||!U.overlap(r,d))continue;
          if(w.roomResuming(d.a)||w.roomResuming(d.b))continue;
          const x=clamp(a.x,d.x0,d.x1),y=clamp(a.y-height(a)/2,Math.max(d.y0,r.y0),Math.min(d.y1,r.y1));
          if(segBlocked(w,a.x,a.y-height(a)/2,x,y,d))continue;
          a.hitIds.push("d"+d.id);w.strikeDoor(d,a,lvl);a.hitstop=Math.max(a.hitstop,3);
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
  function resolveOne(w, a, d, hb, lvl, moveId, contact) {
    if (w.roomResuming(d.room) || w.roomResuming(a.room)) return;
    if (a.hitIds.includes(d.id) && moveId !== "throw") return;
    a.hitIds.push(d.id);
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
        setState(a, "parried"); a.hs = 22; a.hitstop = 10; d.hitstop = 8; d.guardT = 99;
        w.ev("parry", { id: d.id, x: contact.x, y: contact.y, room: d.room });
        a.hitAny = true; a.blocked = true; return;
      }
      setState(d, "gstun"); d.hs = hb.bs || 8; d.vx = sign(d.x - a.x || a.face) * (1.6 + lvl * 0.9);
      a.hitstop = d.hitstop = 3 + lvl; a.hitAny = true; a.blocked = true;
      w.ev("block", { id: d.id, x: contact.x, y: contact.y, room: d.room, lvl });
      return;
    }
    a.hitAny=true;a.confirmId=d.id;
    applyHit(w, a, d, hb, lvl, moveId, contact);
  }
  function applyHit(w, a, d, hb, lvl, moveId, contact) {
    const cx=contact?.x ?? d.x, cy=contact?.y ?? (d.y-height(d)*.55);
    d.lastHitY=cy-d.y; d.hitLow=hb.guard==="low" || d.lastHitY>-30; d.lastHitDir=sign(d.x-a.x)||a.face||1;
    if (!inHitstun(d) || d.state === "grabbed" && !hb.throwHit) { d.combo = { hits: 0, used: {}, wb: false, gb: false, grav: 1, dmg: 0 }; }
    const c = d.combo;
    c.hits++;
    const scale = c.hits <= 2 ? 1 : Math.max(0.35, 1 - (c.hits - 2) * 0.1);
    const rep = c.used[moveId] || 0; c.used[moveId] = rep + 1;
    const rawDmg = Math.max(1, Math.round(hb.dmg * scale));
    const dmg = hb.led ? Math.min(d.hp,rawDmg) : rawDmg;
    d.hp = Math.max(0, d.hp - dmg); c.dmg += dmg;
    let hs = hb.hs * Math.max(0.45, 1 - 0.055 * (c.hits - 1)) * Math.pow(0.62, rep);
    hs = Math.max(8, Math.round(hs));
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
    if (d.state === "door") { d.door = null; }
    if (d.state === "climb") d.ladder = -1;
    if (d.heldBy && d.state === "carried") { const c2 = w.fighter(d.heldBy); if (c2) c2.carry = null; d.heldBy = 0; }
    d.jumpCut=false;d.coyote=0;d.vx = kx; d.vy = ky;
    if (ky < -1.5 || !d.grounded) { d.grounded = false; d.ground = null; d.y -= 1; }
    const big = Math.hypot(kx, ky) > 9.5 || hb.launch || hb.meteor;
    setState(d,big ? "tumble" : "hit"); d.hs = hs; d.crouch = false;
    d.wbFlag = !!hb.wallbounce; d.gbFlag = !!hb.groundbounce; d.kd = !!hb.knockdown; d.trip = !!hb.trip;
    d.slamOk = !!hb.slam || Math.abs(kx) >= 8;
    d.combo.grav = 1 + 0.03 * c.hits;
    d.lastHitBy = a.id; d.fastFall = false; d.counterLive = false;
    // More distinct cadence: quick light contacts, weighty launchers and finishers.
    // Both fighters pause equally; authored startup/recovery and stun advantage stay intact.
    const stop = hb.led ? 2 : hb.throwHit ? 10 : hb.launch || hb.meteor ? Math.max(7, lvl>=3?10:7) : lvl>=3 ? 10 : lvl===2 ? 7 : 5;
    a.hitstop = Math.max(a.hitstop, stop); d.hitstop = Math.max(d.hitstop, stop);
    a.stats.dmg += dmg;
    w.ev("hit", { id: d.id, by: a.id, x: cx, y: cy, room: d.room, lvl, dmg, dir: d.lastHitDir, angle:Math.atan2(ky,kx), move: moveId, combo: c.hits, impact:hb.led?"led":hb.meteor?"meteor":hb.launch?"launcher":hb.throwHit?"throw":"normal" });
    // Contact with a frozen target ends the attacker's stop; active users can trade blows.
    w.stopContact(a.id, d.id);
    if (d.hp <= 0) ko(w, d, a);
  }
  function impactDamage(mass,speed){return clamp(Math.round(.45*Math.sqrt(Math.max(0,mass))*Math.max(0,speed)),1,32);}
  function propHit(w, p, d, speed) {
    if(p.dead||w.roomResuming(d.room)||d.inv>0||d.spawnInv>0||!alive(d))return;
    if(p.kind==="led"){w.explodeLed(p,"fighter");return;}
    p.hitT[d.id] = w.tick;
    const owner = w.fighter(p.owner);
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
    fakeA.face = d.x >= p.x ? 1 : -1; fakeA.x = d.x - fakeA.face * 10;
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
    if(w.roomResuming(d.room)||!alive(d)||d.inv>0||d.spawnInv>0||d.id===p.owner||d.team===p.team&&!w.opt.friendlyFire)return;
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
    if (d.state === "ko" || d.state === "dead") return;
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
    f.hp = prof(f).hp; f.netTrap=0; f.netClimb=0; f.netMash=0; f.stopCharge=0; f.stopReady=0; f.spawnInv = 90; f.inv = 0;
    w.ev("spawn", { id: f.id, x: f.x, y: f.y, room: f.room });
  }
  function respawnAt(w, f) {
    if (f.carry || f.banner >= 0) dropCarry(w,f);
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
      combo: { hits: 0, used: {}, wb: false, gb: false, grav: 1, dmg: 0 }, carry: null, heldBy: 0, door: null, banner: -1,
      hitLow:false,lastHitY:undefined,lastHitDir:0,face: f.team ? -1 : 1, jumps: prof(f).airJumps, airDash: 1, lassoUsed: false, crouch: false, buf: {} });
    f.room = w.roomAt(f.x, f.y - 30);
  }
  FT.Fighter = { canPickupProp, input, update, land, wall, resolveHits, resolveStops, updateNets, catchLaunched, propHit, ledBlastHit, impactDamage, inHitstun, height, dropCarry, ko, respawn, hitRect, activeBoxes, hurtBoxes, alive, stand, startAttack, applyHit };
})(globalThis);
