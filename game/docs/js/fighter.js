/* Fighter state machine, combat resolution and Canary's kit. */
(function (g) {
  "use strict";
  const FT = g.FT, U = FT.util, { clamp, sign, approach, B } = U;
  const C = FT.campus;
  const BUF = 8;
  const NAMES = U.BUTTONS;
  const HIT_STATES = new Set(["hit", "tumble"]);
  const prof = f => FT.fighters[f.char];

  const has = (f, n) => f.buf[n] > 0;
  // direction held when a button was pressed (so buffered inputs keep their direction)
  const dirOf = (f, btn) => (btn && f.pdir && f.pdir[btn] !== undefined && f.buf[btn] > 0 ? f.pdir[btn] : f.held & 15);
  const use = (f, n) => { f.buf[n] = 0; };
  const held = (f, n) => (f.held & B[n]) !== 0;
  const horiz = f => (held(f, "right") ? 1 : 0) - (held(f, "left") ? 1 : 0);
  const vert = f => (held(f, "down") ? 1 : 0) - (held(f, "up") ? 1 : 0);
  const inHitstun = f => HIT_STATES.has(f.state) || f.state === "grabbed";
  const alive = f => f.state !== "ko" && f.state !== "dead";
  const height = f => (f.state === "down" ? 26 : f.crouch ? prof(f).crouchH : f.h);

  function input(w, f, bits) {
    f.prevHeld = f.held; f.held = bits >>> 0;
    const press = f.held & ~f.prevHeld;
    if (f.frozen) { f.buf = {}; return; }
    if (f.hitstop <= 0) for (const k in f.buf) if (f.buf[k] > 0) f.buf[k]--;
    for (let i = 0; i < NAMES.length; i++) if (press & B[NAMES[i]]) { f.buf[NAMES[i]] = BUF; f.pdir[NAMES[i]] = f.held & 15; }
    f.prefV = held(f, "up") ? -1 : held(f, "down") ? 1 : 0;
    if (inHitstun(f)) f.prefV = 0;
  }

  function setState(f, s) { if (f.state === "stopwind" && s !== "stopwind" && f.stopCharge < prof(f).stop.minCharge) f.stopCharge = 0; f.state = s; f.sf = 0; }
  function stand(f) { setState(f, f.grounded ? "stand" : "air"); f.crouch = false; }

  // ---------------------------------------------------------------- update
  function update(w, f) {
    const P = prof(f);
    if (f.state === "dead") {
      f.respawn--; if (f.respawn <= 0) respawn(w, f);
      return;
    }
    if (f.frozen) return;
    if (f.hitstop > 0) { f.hitstop--; return; }
    f.sf++;
    if (f.inv > 0) f.inv--;
    if (f.spawnInv > 0) f.spawnInv--;
    for (const k of ["escapeCd", "slamCd", "cdCounter", "cdLed", "doorLock", "dropT", "parryCd"]) if (f[k] > 0) f[k]--;

    if (f.tromb && !w.prop(f.tromb)) { f.tromb = 0; }
    if (f.tromb) {
      const t = w.prop(f.tromb);
      if (t && !t.carrier && t.grounded && Math.abs(t.vx) < 1 && Math.abs(t.x - f.x) < 34 && Math.abs(t.y - f.y) < 40 && alive(f) && !f.carry) {
        t.dead = true; f.tromb = 0; w.ev("retrieve", { id: f.id, x: f.x, y: f.y - 40, room: f.room });
      }
    }
    if (f.spawnInv > 0 && (f.state === "attack" || f.state === "grab")) f.spawnInv = 0;
    const s = f.state;
    switch (s) {
      case "stand": case "crouch": doStand(w, f, P); break;
      case "squat": doSquat(w, f, P); break;
      case "air": doAir(w, f, P); break;
      case "land": if (f.sf >= f.lag) stand(f); else f.vx = approach(f.vx, 0, 0.9); if (f.sf >= 2 && f.lag <= 3) actGround(w, f, P); break;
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
      case "door": doDoor(w, f, P); break;
      case "counter": doCounter(w, f, P); break;
      case "led": doLed(w, f, P); break;
      case "toss": doToss(w, f, P); break;
      case "lasso": doLasso(w, f, P); break;
      case "stopwind": doStopWind(w, f, P); break;
      case "stopcast": doStopCast(w, f, P); break;
      case "ko": f.vx *= 0.97; f.vy = Math.min(f.vy + P.gravity, P.fall); if (f.sf >= 54) { setState(f, "dead"); f.respawn = Math.max(10, w.opt.respawn - 54); } break;
    }
    // physics
    if (!["grabbed", "carried", "door", "climb", "dead"].includes(f.state)) {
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
    if (h && !f.crouch) { f.face = h; f.vx = approach(f.vx, h * max, P.accel * (sp ? 0.25 : 1)); }
    else f.vx = approach(f.vx, 0, P.brake * (sp ? 0.08 : 1) * (f.crouch ? 1.3 : 1));
  }
  function doStand(w, f, P) {
    f.crouch = held(f, "down") && !f.carry;
    f.state = f.crouch ? "crouch" : "stand";
    if (!f.grounded) { setState(f, "air"); return; }
    if (actGround(w, f, P)) return;
    groundMove(w, f, P);
  }
  function actGround(w, f, P) {
    if (actCommon(w, f, P)) return true;
    const h = horiz(f);
    if (has(f, "jump")) {
      use(f, "jump");
      if (held(f, "down") && f.ground && (f.ground.kind && f.ground.id)) { // drop through a one-way platform
        f.drop = f.ground.id; f.dropT = 14; f.grounded = false; f.ground = null; f.vy = 2; setState(f, "air"); f.crouch = false; return true;
      }
      setState(f, "squat"); f.crouch = false; return true;
    }
    if (has(f, "dash") && !f.carry) {
      use(f, "dash");
      if (held(f, "guard") || !h) { setState(f, "dodge"); f.roll = held(f, "guard") ? h : 0; w.ev("dodge", { id: f.id, x: f.x, y: f.y, room: f.room }); }
      else { f.face = h; setState(f, "dash"); w.ev("dash", { id: f.id, x: f.x, y: f.y, room: f.room, dir: h }); }
      return true;
    }
    if (held(f, "guard") && !f.carry) { setState(f, "guard"); f.guardT = 0; return true; }
    if (has(f, "interact")) { use(f, "interact"); if (tryDoor(w, f)) return true; }
    if (has(f, "env")) { use(f, "env"); trySwitch(w, f); }
    if (held(f, "up") && tryLadder(w, f, -1)) return true;
    if (held(f, "down") && tryLadder(w, f, 1)) return true;
    return false;
  }
  // Inputs valid on the ground and in the air.
  function actCommon(w, f, P) {
    if (has(f, "pass")) { use(f, "pass"); if (f.banner >= 0) w.passBanner(f, { x: horiz(f), y: vert(f) }); }
    if (has(f, "ping")) { use(f, "ping"); w.ping(f, "here"); }
    if (has(f, "ability")) { use(f, "ability"); if (held(f, "ability") && tryAbility(w, f, P)) return true; }
    if (has(f, "special")) { f.spDir = dirOf(f, "special"); use(f, "special"); const r = trySpecial(w, f, P); f.spDir = undefined; if (r) return true; }
    if (has(f, "grab")) { use(f, "grab"); if (tryGrab(w, f, P)) return true; }
    for (const [btn, L] of [["heavy", "H"], ["medium", "M"], ["light", "L"]]) {
      if (has(f, btn)) {
        if (f.carry && f.carry.type === "fighter") { use(f, btn); return false; }
        if (f.carry && f.carry.type === "prop") { use(f, btn); throwProp(w, f); return true; }
        const mv = pickMove(f, L); use(f, btn); startAttack(w, f, mv); f.chain = [f.move]; f.chainRB = false; return true;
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
    f.vx = approach(f.vx, 0, 0.4);
    if (has(f, "dash")) { // instant air dash
      use(f, "dash"); f.grounded = false; f.ground = null; f.vy = P.shortHop * 0.55; f.y -= 2; startAirDash(w, f, P, true); return;
    }
    if (f.sf >= P.jumpSquat) {
      const full = held(f, "jump");
      f.vy = full ? P.jump : P.shortHop; f.grounded = false; f.ground = null; f.y -= 1;
      const h = horiz(f); if (h) { f.face = h; f.vx = approach(f.vx, h * P.airMax, 2.5); }
      setState(f, "air"); f.fastFall = false;
      w.ev("jump", { id: f.id, x: f.x, y: f.y, room: f.room, short: !full });
    }
  }
  // ---------------------------------------------------------------- air
  function airDrift(f, P) {
    const h = horiz(f), m = carryMul(f);
    if (h) f.vx = approach(f.vx, h * P.airMax * m, P.airAccel);
    else f.vx = approach(f.vx, 0, 0.05);
  }
  function gravity(f, P) {
    if (f.fastFall && f.vy > -1) f.vy = P.fastFall;
    else f.vy = Math.min(f.vy + P.gravity, P.fall);
  }
  function doAir(w, f, P) {
    if (f.grounded) { stand(f); return; }
    if (actAir(w, f, P)) return;
    airDrift(f, P); gravity(f, P);
  }
  function actAir(w, f, P) {
    if (actCommon(w, f, P)) return true;
    if (has(f, "jump") && f.jumps > 0 && f.carry?.type !== "fighter") {
      use(f, "jump"); f.jumps--; f.vy = P.airJump; f.fastFall = false;
      const h = horiz(f); f.vx = h ? h * 3.6 : f.vx * 0.6; if (h) f.face = h;
      w.ev("jump2", { id: f.id, x: f.x, y: f.y, room: f.room }); return false;
    }
    if (has(f, "dash") && !f.carry) {
      use(f, "dash");
      if (held(f, "guard")) { setState(f, "adodge"); f.inv = 15; f.vx *= 0.5; f.vy *= 0.4; return true; }
      if (f.airDash > 0 && f.banner < 0) { startAirDash(w, f, P, false); return true; }
    }
    if (held(f, "guard") && !f.carry) { setState(f, "guard"); f.guardT = 0; return true; }
    if (has(f, "down") && f.vy > -2 && !f.fastFall) { use(f, "down"); f.fastFall = true; }
    if (held(f, "up") && tryLadder(w, f, -1)) return true;
    return false;
  }
  function startAirDash(w, f, P, instant) {
    let h = horiz(f), v = vert(f);
    if (!h && !v) h = f.face;
    if (instant && v > 0) v = 0;
    const len = Math.hypot(h, v) || 1;
    f.adx = h / len; f.ady = v / len * 0.8; if (h) f.face = h;
    f.airDash = 0; setState(f, "airdash"); f.fastFall = false;
    w.ev("airdash", { id: f.id, x: f.x, y: f.y, room: f.room, dir: f.face });
  }
  function doAirDash(w, f, P) {
    const A = P.airDash;
    const k = f.sf < A.frames - 3 ? 1 : 0.6;
    f.vx = f.adx * A.speed * k; f.vy = f.ady * A.speed * k;
    if (f.sf >= 4) {
      for (const [btn, L] of [["heavy", "H"], ["medium", "M"], ["light", "L"]]) if (has(f, btn)) {
        const mv = pickMove(f, L); use(f, btn); f.vx *= 0.8; f.vy *= 0.5; startAttack(w, f, mv); f.chain = [f.move]; return;
      }
      if (has(f, "special")) { f.spDir = dirOf(f, "special"); use(f, "special"); const r = trySpecial(w, f, P); f.spDir = undefined; if (r) return; }
    }
    if (f.sf >= A.frames) { f.vx *= 0.7; f.vy *= 0.4; setState(f, f.grounded ? "land" : "air"); f.lag = 3; }
    if (f.grounded && f.sf > 2) { f.lag = 3; setState(f, "land"); }
  }
  function doDash(w, f, P) {
    const D = P.dash;
    f.vx = f.face * (D.speed - (D.speed - P.run) * (f.sf / D.frames)) * (w.spillAt(f) ? 1.1 : 1);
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
    if (has(f, "dash")) {
      use(f, "dash");
      if (f.grounded) { setState(f, "dodge"); f.roll = horiz(f); w.ev("dodge", { id: f.id, x: f.x, y: f.y, room: f.room }); }
      else { setState(f, "adodge"); f.inv = 15; }
      return;
    }
    if (f.grounded && has(f, "jump")) { use(f, "jump"); setState(f, "squat"); return; }
    if (has(f, "grab")) { use(f, "grab"); if (tryGrab(w, f, P)) return; }
    for (const [btn, L] of [["heavy", "H"], ["medium", "M"], ["light", "L"]]) if (has(f, btn)) {
      const mv = pickMove(f, L); use(f, btn); startAttack(w, f, mv); f.chain = [f.move]; return;
    }
  }
  // ---------------------------------------------------------------- attacks
  function startAttack(w, f, id) {
    const m = prof(f).moves[id]; if (!m) return;
    f.state = "attack"; f.move = id; f.sf = 0; f.hitIds = []; f.hitAny = false; f.blocked = false; f.atkSerial++;
    f.crouch = !!m.crouch; f.fastFall = false;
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
      const lvl = m.lvl;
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
        const id = pickMove(f, L), nm = P.moves[id];
        if (!nm || f.chain.includes(id) || f.chain.length >= 5 || !!nm.air !== !f.grounded) continue;
        const rb = l2 < lvl && !f.chainRB && !f.blocked;
        if (l2 > lvl || rb || (l2 === lvl && l2 === 1 && f.chain.length < 2 && id !== f.move)) {
          use(f, btn); if (rb) f.chainRB = true;
          const keep = f.chain.slice(); startAttack(w, f, id); f.chain = keep.concat(id); return;
        }
      }
      if (!f.blocked) {
        if (f.grounded && (lvl >= 2 || m.jumpCancel) && has(f, "jump")) {
          use(f, "jump"); f.vy = m.jumpCancel ? P.jump * 1.08 : P.jump; f.grounded = false; f.ground = null; f.jumps = P.airJumps; f.y -= 1;
          const h = horiz(f); f.vx = h * 3.4; setState(f, "air"); w.ev("jump", { id: f.id, x: f.x, y: f.y, room: f.room }); return;
        }
        if (!f.grounded && has(f, "dash") && f.airDash > 0) { use(f, "dash"); startAirDash(w, f, P, false); return; }
        if (!f.grounded && has(f, "jump") && f.jumps > 0 && lvl >= 2) { use(f, "jump"); f.jumps--; f.vy = P.airJump; setState(f, "air"); w.ev("jump2", { id: f.id, x: f.x, y: f.y, room: f.room }); return; }
      }
      if (!f.blocked && has(f, "ability") && held(f, "ability")) { use(f, "ability"); if (tryAbility(w, f, P)) return; }
      if (has(f, "special")) { f.spDir = dirOf(f, "special"); use(f, "special"); const r = trySpecial(w, f, P); f.spDir = undefined; if (r) return; }
    }
    if (f.sf >= total) { f.crouch = f.grounded && held(f, "down"); stand(f); }
  }
  function land(w, f, speed) {
    f.jumps = prof(f).airJumps; f.airDash = 1; f.lassoUsed = false; f.fastFall = false;
    const P = prof(f);
    if (f.state === "hit" || f.state === "tumble") {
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
      if (m.air) { f.lag = m.land || 6; setState(f, "land"); f.vx *= 0.5; w.ev("land", { id: f.id, x: f.x, y: f.y, room: f.room }); }
      return;
    }
    if (["air", "airdash", "adodge", "recover", "escape", "lasso"].includes(f.state)) {
      if (f.state === "lasso" && f.lasso && f.lasso.phase === "reel") return;
      f.lag = f.state === "adodge" ? 8 : 2; setState(f, "land");
      if (speed > 4) w.ev("land", { id: f.id, x: f.x, y: f.y, room: f.room, power: speed });
    }
    if (f.state === "ko") { f.vx *= 0.5; }
  }
  function wall(w, f, s, dx, speed) {
    if (inHitstun(f) && f.wbFlag && speed > 6 && !f.combo.wb) {
      f.combo.wb = true; f.wbFlag = false; f.vx = -sign(dx) * speed * 0.5; f.vy = Math.min(f.vy, -6); f.hs += 14;
      w.ev("wallbounce", { id: f.id, x: f.x + sign(dx) * f.w / 2, y: f.y - 40, room: f.room, power: speed });
      return;
    }
    if (inHitstun(f) && speed > 8) { f.vx = -sign(dx) * speed * 0.2; w.ev("thud", { x: f.x + sign(dx) * f.w / 2, y: f.y - 40, room: f.room, mat: s.ref?.mat || "brick" }); return; }
    if (f.state === "lasso" && f.lasso && f.lasso.phase === "reel") f.lasso.stuck = (f.lasso.stuck || 0) + 1;
    f.vx = 0;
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
          setState(f, "recover"); f.inv = 10; f.vy = Math.min(f.vy, -3); f.combo.hits = 0;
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
  function tryGrab(w, f, P) {
    if (f.carry && f.carry.type === "prop") { throwProp(w, f); return true; }
    if (f.carry && f.carry.type === "fighter") { tossAlly(w, f); return true; }
    setState(f, "grab"); f.grabbed = false;
    w.ev("grabtry", { id: f.id, x: f.x, y: f.y, room: f.room });
    return true;
  }
  function doGrab(w, f, P) {
    if (f.grounded) f.vx = approach(f.vx, 0, 0.8); else { airDrift(f, P); gravity(f, P); }
    if (f.sf >= 4 && f.sf <= 7 && !f.grabbed) {
      const x0 = f.face > 0 ? f.x + 4 : f.x - 48, x1 = f.face > 0 ? f.x + 48 : f.x - 4, y0 = f.y - 74, y1 = f.y + 2;
      let best = null, bd = 1e9;
      for (const o of w.fighters) {
        if (o === f || !alive(o) || o.heldBy || o.state === "door" || o.state === "climb") continue;
        if (o.x + o.w / 2 < x0 || o.x - o.w / 2 > x1 || o.y - height(o) > y1 || o.y < y0) continue;
        const foe = o.team !== f.team;
        if (foe && (o.inv > 0 || o.spawnInv > 0 || inHitstun(o) || o.state === "down" || o.state === "getup" || !o.grounded && !f.grounded === false && !o.grounded)) continue;
        if (foe && !o.grounded) continue;
        if (!foe && (inHitstun(o) && !o.frozen)) continue;
        const d = Math.abs(o.x - f.x) + (foe ? 0 : 20);
        if (d < bd) { bd = d; best = o; }
      }
      if (best) {
        f.grabbed = true;
        if (best.team !== f.team) {
          // A throw is damaging offensive contact; the grab itself is not.
          setState(f, "hold"); f.holdT = 0; f.holdId = best.id;
          best.heldBy = f.id; setState(best,"grabbed"); best.techT = best.frozen ? 0 : 8; best.carry && dropCarry(w, best);
          best.lasso = null; best.door = null;
          w.ev("grab", { id: f.id, x: f.x + f.face * 24, y: f.y - 40, room: f.room });
        } else {
          f.carry = { type: "fighter", id: best.id }; best.heldBy = f.id; setState(best,"carried");
          best.lasso = null; best.door = null;
          w.ev("lift", { id: f.id, x: best.x, y: best.y - 40, room: f.room }); stand(f);
        }
        return;
      }
      if (f.banner < 0) {
        let bp = null; bd = 1e9;
        for (const p of w.props) {
          if (!p.lift || p.carrier || p.dead || p.kind === "led" || p.kind === "debris") continue;
          if (p.x + p.w / 2 < x0 - 6 || p.x - p.w / 2 > x1 + 6 || p.y - p.h > y1 || p.y < y0) continue;
          const d = Math.abs(p.x - f.x); if (d < bd) { bd = d; bp = p; }
        }
        if (bp) {
          f.grabbed = true; f.carry = { type: "prop", id: bp.id, mass: bp.mass };
          bp.carrier = f.id; bp.armed = 0; bp.vx = bp.vy = 0; bp.av = 0; bp.ang = 0; bp.grounded = false; bp.personal = 0;
          if (bp.kind === "trombone" && (bp.instrumentOwner || bp.owner) === f.id) { bp.dead = true; f.carry = null; f.tromb = 0; w.ev("retrieve", { id: f.id, x: f.x, y: f.y - 40, room: f.room }); }
          else w.ev("pickupprop", { id: f.id, x: bp.x, y: bp.y, room: f.room, kind: bp.kind });
          stand(f); return;
        }
      }
    }
    if (f.sf >= 26) stand(f);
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
    setState(f, "attack"); f.move = "5M"; f.sf = 8 + 4; f.hitAny = true; f.blocked = false; f.chain = ["throw"];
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
    const v = vert(f);
    o.vx = f.face * (v < 0 ? 2.5 : 7); o.vy = v < 0 ? -12 : v > 0 ? 2 : -7;
    if (w.stops.some(s => s.owner === f.id)) { o.personal = 6; }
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
    if (FT.Carry) { FT.Carry.release(p); FT.Carry.clear(w, p, f.x); }
    p.av = f.face * (0.18 + 0.4 / Math.max(1, p.mass / 3));
    p.owner = f.id; p.team = f.team; p.armed = 90; p.grounded = false; p.hitT = {};
    markPersonal(w, f, p);
    setState(f, "attack"); f.move = "5L"; f.sf = 2; f.hitAny = false; f.chain = ["throwprop"];
    w.ev("throwprop", { id: f.id, x: f.x, y: f.y - 50, room: f.room, kind: p.kind, mass: p.mass });
  }
  function dropCarry(w, f) {
    if (!f.carry) return;
    if (f.carry.type === "prop") { const p = w.prop(f.carry.id); if (p) { p.carrier = 0; p.vx = f.vx * 0.5; p.vy = -2; p.grounded = false; if (FT.Carry) { FT.Carry.release(p); FT.Carry.clear(w, p, f.x); } } }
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
    const st = w.doors[best.id];
    const cx = (best.x0 + best.x1) / 2, side = f.x < cx ? 1 : -1;
    if (st.state === "broken") return false;
    if (w.doorBlocked(best, side)) { w.ev("blocked", { id: f.id, x: cx, y: best.y1 - 60, room: f.room }); return true; }
    setState(f, "door"); f.door = { id: best.id, side, from: f.x, to: side > 0 ? best.x1 + f.w / 2 + 8 : best.x0 - f.w / 2 - 8 };
    f.face = side; f.vx = 0; dropCarryIfFighter(w, f);
    w.openDoor(best, f);
    return true;
  }
  function dropCarryIfFighter(w, f) { if (f.carry && f.carry.type === "fighter") dropCarry(w, f); }
  function doDoor(w, f, P) {
    const d = f.door && C.doors[f.door.id];
    if (!d) { stand(f); return; }
    if (f.sf < 7) { f.x = approach(f.x, f.door.side > 0 ? d.x0 - f.w / 2 + 2 : d.x1 + f.w / 2 - 2, 2); return; }
    if (f.sf === 7) { if (w.doorBlocked(d, f.door.side)) { stand(f); return; } w.openDoor(d, f); f.inv = Math.max(f.inv, 8); }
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
    for (let i = 0; i < C.ladders.length; i++) {
      const l = C.ladders[i];
      const cx = (l.x0 + l.x1) / 2;
      if (Math.abs(f.x - cx) > 20) continue;
      if (dir < 0 && f.y > l.y0 + 12 && f.y <= l.y1 + 4) { start(); return true; }
      if (dir > 0 && f.grounded && Math.abs(f.y - (l.y0 + 4)) < 14) { f.y = l.y0 + 14; start(); return true; }
      function start() { setState(f, "climb"); f.ladder = i; f.x = cx; f.vx = 0; f.vy = 0; f.grounded = false; f.ground = null; f.lassoUsed = false; f.airDash = 1; f.jumps = prof(f).airJumps; }
    }
    return false;
  }
  function doClimb(w, f, P) {
    const l = C.ladders[f.ladder];
    if (!l) { stand(f); return; }
    const v = vert(f);
    f.vy = v * 3.6; f.vx = 0;
    if (has(f, "jump")) { use(f, "jump"); setState(f, "air"); f.vy = -7.5; f.vx = horiz(f) * 3.4; return; }
    if (actCommonAir(w, f, P)) { return; }
    const ny = f.y + f.vy;
    if (ny <= l.y0 + 4 && v < 0) {
      const cx = (l.x0 + l.x1) / 2;
      for (const dx of [0, f.face * 40, -f.face * 40, f.face * 64, -f.face * 64]) {
        const probe = { x: cx + dx, y: l.y0 + 4, w: f.w, h: f.h, prefV: 0 };
        const sup = w.supports(probe, 12);
        if (sup.length) { f.x = cx + dx; f.y = sup[0].y; f.grounded = true; f.ground = sup[0].ref; setState(f, "stand"); w.ev("arrive", { id: f.id, x: f.x, y: f.y, room: f.room }); return; }
      }
      f.y = l.y0 + 4; return;
    }
    if (ny >= l.y1 && v > 0) { f.y = l.y1; f.grounded = true; setState(f, "stand"); w.follow(f); return; }
    f.y = ny;
    if (f.sf % 12 === 0 && v) w.ev("rung", { id: f.id, x: f.x, y: f.y, room: f.room });
  }
  function actCommonAir(w, f, P) {
    if (has(f, "special") && vert(f) < 0) { use(f, "special"); setState(f, "air"); return trySpecial(w, f, P); }
    return false;
  }
  function trySwitch(w, f) {
    for (const sw of C.switches) {
      if (Math.abs(sw.x - f.x) < 46 && Math.abs(sw.y - f.y) < 10) { w.callLift(sw); return true; }
    }
    C.lifts.forEach((l, i) => {
      if (f.ground && f.ground.lift === i) w.callLift(C.switches.find(s => s.lift === i));
    });
    return false;
  }
  // ---------------------------------------------------------------- specials
  function trySpecial(w, f, P) {
    const d = f.spDir !== undefined ? f.spDir : f.held & 15;
    const S = P.specials, v = (d & B.down ? 1 : 0) - (d & B.up ? 1 : 0), h = (d & B.right ? 1 : 0) - (d & B.left ? 1 : 0);
    if (f.carry && f.carry.type === "fighter") return false;
    const myStop = w.stops.find(s => s.owner === f.id);
    if (v < 0) {
      if (f.lassoUsed) { w.ev("deny", { id: f.id, x: f.x, y: f.y - 90, room: f.room }); return false; }
      f.lassoUsed = true;
      // up = nearly straight up; up + side = 45 degrees
      let ay = -1, ax = h ? h * 0.95 : f.face * 0.05;
      if (h) f.face = h;
      const len = Math.hypot(ax, ay); ax /= len; ay /= len;
      setState(f, "lasso"); f.lasso = { phase: "wind", dx: ax, dy: ay, len: 0, tx: f.x, ty: f.y - 50, t: 0 };
      w.ev("lassocast", { id: f.id, x: f.x, y: f.y - 50, room: f.room });
      return true;
    }
    if (v > 0) {
      if (myStop || f.cdCounter > 0 || !f.grounded && false) { w.ev("deny", { id: f.id, x: f.x, y: f.y - 90, room: f.room }); return false; }
      f.cdCounter = S.counter.cd; setState(f, "counter");
      f.counterLive = true; f.crouch = false; f.fastFall = false;
      w.ev("counterstance", { id: f.id, x: f.x, y: f.y - 40, room: f.room });
      return true;
    }
    if (h) {
      if (f.cdLed > 0) { w.ev("deny", { id: f.id, x: f.x, y: f.y - 90, room: f.room }); return false; }
      f.face = h; f.cdLed = S.led.cd; setState(f, "led"); return true;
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
    if (f.sf >= S.s + S.w + S.r) { f.counterLive = false; stand(f); }
  }
  function counterTrigger(w, f, attacker) {
    const S = prof(f).specials.counter;
    f.counterLive = false; stand(f); f.inv = 3;
    // Never stack two freezes in one room. A counter still negates its triggering hit.
    if (!w.stops.some(s=>s.room===f.room) && (w.roomCool[f.room]||0)<=w.tick) {
      const charged = f.stopCharge > S.mini;
      const frames = charged ? f.stopCharge : S.mini;
      if (charged) f.stopCharge = 0;
      w.beginStop(f, charged ? "full" : "mini", frames);
    }
    w.ev("counter", { id: f.id, x: f.x, y: f.y - 44, room: f.room, by: attacker ? attacker.id : 0 });
  }
  function doLed(w, f, P) {
    const S = P.specials.led;
    specialPhysics(f, P, 0.6);
    if (f.sf === S.s) {
      const volley = w.nextId++;
      for (let i = 0; i < S.pieces; i++) {
        const r1 = w.rng(), r2 = w.rng(), r3 = w.rng();
        // One underhand fan, with distinct ballistic trajectories (positive y is down).
        // Each slot has its own horizontal speed AND vertical launch speed.
        const arcs = [[1.9, 9.6], [4.0, 8.2], [6.0, 6.8], [8.2, 7.6], [7.8, 5.0], [5.0, 3.9]];
        const [horizontal, rise] = arcs[i % arcs.length];
        const vx = horizontal + (r1 - 0.5) * 0.5;
        const vy = -(rise + (r2 - 0.5) * 0.45);
        const p = w.addProp("led", f.x + f.face * 16, f.y - 18 + (r3 - 0.5) * 8, {
          owner: f.id, team: f.team, armed: 70, volley, life: S.life[0] + Math.floor(r3 * (S.life[1] - S.life[0])), variant: ["amber", "white", "red", "green"][i % 4]
        });
        p.vx = f.face * vx + f.vx * 0.3; p.vy = vy; p.av = (r1 - 0.5) * 0.8;
        markPersonal(w, f, p);
      }
      w.ev("led", { id: f.id, x: f.x + f.face * 16, y: f.y - 18, room: f.room, dir: f.face });
    }
    if (f.sf >= S.s + S.r) stand(f);
  }
  function requestSlide(w, f) {
    const t = w.prop(f.tromb);
    if (!t || t.dead || t.carrier || t.slideCd > 0 || t.slideRequest) return false;
    // Queue on the physical body. A frozen instrument executes only after thaw.
    t.slideRequest = f.id;
    return true;
  }
  function doToss(w, f, P) {
    const S = P.specials.trombone;
    specialPhysics(f, P, 0.7);
    if (f.sf === S.s) {
      const p = w.addProp("trombone", f.x + f.face * 26, f.y - 40, { owner: f.id, team: f.team, armed: 80, instrumentOwner: f.id });
      p.vx = f.face * S.vx + f.vx * 0.35; p.vy = f.grounded ? S.vy : -2.6; p.av = f.face * 0.21; p.ang = 0;
      f.tromb = p.id; f.trombT = 0;
      markPersonal(w, f, p);
      w.ev("toss", { id: f.id, x: p.x, y: p.y, room: f.room, kind: "trombone" });
    }
    if (f.sf > S.s && has(f, "special") && dirOf(f, "special") === 0 && f.tromb) {
      use(f, "special"); requestSlide(w, f);
    }
    if (f.sf >= S.s + S.r) stand(f);
  }
  function segBlocked(w, x0, y0, x1, y1) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8);
    const tmp = [];
    for (let i = 1; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      if (w.blockers(null, x - 1, y - 1, x + 1, y + 1, tmp).some(s => s.type !== "prop")) return true;
    }
    return false;
  }
  function doLasso(w, f, P) {
    const S = P.specials.lasso, L = f.lasso;
    if (!L) { stand(f); return; }
    const hx = f.x + f.face * 10, hy = f.y - 52;
    if (L.phase === "wind") {
      specialPhysics(f, P, 0.35);
      if (f.sf >= S.s) { L.phase = "cast"; L.len = 0; }
    } else if (L.phase === "cast") {
      specialPhysics(f, P, 0.35);
      const prev = L.len; L.len = Math.min(S.range, L.len + S.speed);
      const px = hx + L.dx * prev, py = hy + L.dy * prev;
      L.tx = hx + L.dx * L.len; L.ty = hy + L.dy * L.len;
      // anchors near the wire tip latch first
      let anchor = null, ad = 40;
      for (const a of w.anchors) {
        const d = distToSeg(a.x, a.y, px, py, L.tx, L.ty);
        if (d < ad && !segBlocked(w, hx, hy, a.x, a.y)) { ad = d; anchor = a; }
      }
      if (anchor) {
        L.phase = "reel"; L.ax = anchor.x; L.ay = anchor.y; L.t = 0; L.tx = anchor.x; L.ty = anchor.y;
        f.grounded = false; f.ground = null; f.y -= 1;
        w.ev("latch", { id: f.id, x: anchor.x, y: anchor.y, room: f.room }); return;
      }
      if (segBlocked(w, px, py, L.tx, L.ty)) { L.phase = "back"; L.t = 0; w.ev("wiremiss", { id: f.id, x: L.tx, y: L.ty, room: f.room }); return; }
      // wire whip: snag an opponent or a light prop
      for (const o of w.fighters) {
        if (o.team === f.team || !alive(o) || o.inv > 0 || o.spawnInv > 0 || o.state === "down") continue;
        if (Math.abs(o.x - L.tx) < o.w / 2 + 6 && L.ty > o.y - height(o) - 6 && L.ty < o.y + 6) {
          const hb = { dmg: S.whip, hs: 16, bs: 8, kb: [-3.8, -2.5], guard: "mid", wire: true };
          resolveOne(w, f, o, hb, 1, "lasso");
          L.phase = "back"; L.t = 0; return;
        }
      }
      for (const p of w.props) {
        if (!p.lift || p.carrier || p.kind === "led") continue;
        if (Math.abs(p.x - L.tx) < p.w / 2 + 6 && L.ty > p.y - p.h - 6 && L.ty < p.y + 6) {
          p.vx = -f.face * clamp(18 / Math.sqrt(p.mass), 3, 10); p.vy = -4; p.grounded = false; p.owner = f.id; p.team = f.team; p.armed = 30; p.hitT = {};
          markPersonal(w, f, p);
          w.ev("snag", { id: f.id, x: p.x, y: p.y - 10, room: f.room });
          L.phase = "back"; L.t = 0; return;
        }
      }
      if (L.len >= S.range) { L.phase = "back"; L.t = 0; w.ev("wiremiss", { id: f.id, x: L.tx, y: L.ty, room: f.room }); }
    } else if (L.phase === "reel") {
      L.t++;
      const dx = L.ax - f.x, dy = L.ay - (f.y - 40), d = Math.hypot(dx, dy) || 1;
      const sp = Math.min(S.reel, 4 + L.t * 1.6);
      f.vx = dx / d * sp; f.vy = dy / d * sp;
      L.tx = L.ax; L.ty = L.ay;
      const release = has(f, "jump") || ["light", "medium", "heavy"].some(b => has(f, b));
      if (d < 30 || L.t > S.maxReel || release || (L.stuck || 0) > 6 || (L.t % 4 === 0 && segBlocked(w, f.x, f.y - 50, L.ax, L.ay))) {
        if (has(f, "jump")) { use(f, "jump"); f.vy = Math.min(f.vy * 0.8, -6.5); f.vx *= 0.9; }
        else { f.vx *= 0.6; f.vy = Math.min(f.vy * 0.35, -3); }
        f.lasso = null; setState(f, "air");
        w.ev("unlatch", { id: f.id, x: f.x, y: f.y - 40, room: f.room });
        if (!f.grounded) actAir(w, f, P);
        return;
      }
    } else if (L.phase === "back") {
      specialPhysics(f, P, 0.6);
      L.t++; L.len = Math.max(0, L.len - S.speed * 1.4);
      L.tx = hx + L.dx * L.len; L.ty = hy + L.dy * L.len;
      if (L.t === 1 && !f.grounded && !L.recoil) { L.recoil = true; f.vy = Math.min(f.vy, -5.5); }
      if (L.t >= S.r) { f.lasso = null; stand(f); }
    }
  }
  function distToSeg(px, py, x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1;
    const t = clamp(((px - x0) * dx + (py - y0) * dy) / l2, 0, 1);
    return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t));
  }
  // ---------------------------------------------------------------- time stop
  function tryAbility(w, f, P) {
    const mine = w.stops.find(s => s.owner === f.id);
    if (mine) {
      if (w.tick - mine.start >= P.stop.minCancel) w.endStop(mine, "manual");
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
    const ready=w.fighters.filter(f=>f.stopReady);
    const byRoom=new Map();
    for(const f of ready){const frames=f.stopReady;f.stopReady=0;if(!alive(f))continue;if(!byRoom.has(f.room))byRoom.set(f.room,[]);byRoom.get(f.room).push({f,frames});}
    for(const [room,list] of byRoom){
      const blocked=w.stops.some(s=>s.room===room)||(w.roomCool[room]||0)>w.tick;
      if(list.length>1||blocked){if(!blocked)w.roomCool[room]=w.tick+prof(list[0].f).stop.roomCooldown;w.ev("stopclash",{room,x:list[0].f.x,y:list[0].f.y-60,ids:list.map(x=>x.f.id),blocked});continue;}
      const {f,frames}=list[0];f.stopCharge=0;w.beginStop(f,"full",frames);
    }
  }
  // ---------------------------------------------------------------- hits
  function hurt(f) {
    const h = height(f);
    return { x0: f.x - f.w / 2, x1: f.x + f.w / 2, y0: f.y - h, y1: f.y };
  }
  function hitRect(f, hb) {
    const x0 = f.face > 0 ? f.x + hb.x0 : f.x - hb.x1, x1 = f.face > 0 ? f.x + hb.x1 : f.x - hb.x0;
    return { x0, x1, y0: f.y + hb.y0, y1: f.y + hb.y1 };
  }
  function activeBoxes(f) {
    if (f.state !== "attack" || f.frozen || f.hitstop > 0) return [];
    const m = prof(f).moves[f.move]; if (!m) return [];
    return m.hit.filter(h => f.sf >= h.f0 && f.sf <= h.f1).map(h => ({ hb: h, r: hitRect(f, h), lvl: m.lvl }));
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
          if (d === a || !alive(d) || a.hitIds.includes(d.id)) continue;
          if (d.team === a.team && !w.opt.friendlyFire) continue;
          if (d.inv > 0 || d.spawnInv > 0 || d.state === "door" && d.sf >= 7 || d.state === "down" || d.heldBy === a.id) continue;
          if (U.overlap(r, hurt(d))) cand.push({ a, d, hb, lvl });
        }
        // props and breakables struck by attacks
        for (const p of w.props) {
          if (p.carrier || p.kind === "led" || p.dead || a.hitIds.includes(-p.id)) continue;
          const pr = { x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: p.y - p.h, y1: p.y };
          if (!U.overlap(r, pr)) continue;
          a.hitIds.push(-p.id);
          const k = 6 / Math.sqrt(Math.max(0.5, p.mass));
          const vx = a.face * hb.kb[0] * k + a.vx * 0.3;
          const vy = p.block ? 0 : Math.min(hb.kb[1] * k - 2.5, -2);
          const av = a.face * 0.3 / Math.max(1, p.mass / 4);
          // Frozen objects keep their pose; every strike adds its impulse to stored velocity.
          // Cap only extreme accumulated speeds to keep collision substeps bounded.
          if (p.frozen) {
            p.vx += vx; p.vy += vy; p.av = clamp(p.av + av, -2, 2);
            const speed = Math.hypot(p.vx, p.vy);
            if (speed > 60) { p.vx *= 60 / speed; p.vy *= 60 / speed; }
          } else { p.vx = vx; p.vy = vy; p.av = av; }
          if (!p.block || p.vy < 0) { p.grounded = false; p.ground = null; }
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
          w.ev("strikeprop", { id:p.id, x:p.x, y:p.y-p.h/2, room:p.room, kind:p.kind, lvl, frozen:!!p.frozen, dir:a.face });
          if (!a.hitAny) a.hitstop = Math.max(a.hitstop, 3);
        }
        for (const k of C.breakables) {
          const st = w.breaks[k.id]; if (st.broken || a.hitIds.includes("b" + k.id)) continue;
          if (!U.overlap(r, k)) continue;
          a.hitIds.push("b" + k.id);
          w.impactBreakable(k, { mass: 1, x: a.x, y: a.y, h: 40, room: a.room }, hb.dmg * 14);
        }
      }
    }
    // apply simultaneously (trades allowed)
    for (const c of cand) resolveOne(w, c.a, c.d, c.hb, c.lvl, c.a.move);
  }
  function guards(d, a, hb) {
    if (d.state !== "guard" && d.state !== "gstun") return false;
    if (d.frozen && d.state !== "guard") return false;
    const facing = sign(a.x - d.x) === d.face || Math.abs(a.x - d.x) < 4;
    if (!facing) return false;
    const type = hb.guard || "mid";
    if (!d.grounded) return type !== "low";
    if (type === "low" && !d.crouch) return false;
    if (type === "high" && d.crouch) return false;
    return true;
  }
  function resolveOne(w, a, d, hb, lvl, moveId) {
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
      w.stopContact(a.id);
      if (parry) {
        setState(a, "parried"); a.hs = 22; a.hitstop = 10; d.hitstop = 8; d.guardT = 99;
        w.ev("parry", { id: d.id, x: (a.x + d.x) / 2, y: d.y - 46, room: d.room });
        a.hitAny = true; a.blocked = true; return;
      }
      setState(d, "gstun"); d.hs = hb.bs || 8; d.vx = sign(d.x - a.x || a.face) * (1.6 + lvl * 0.9);
      a.hitstop = d.hitstop = 3 + lvl; a.hitAny = true; a.blocked = true;
      w.ev("block", { id: d.id, x: (a.x + d.x) / 2, y: d.y - 46, room: d.room, lvl });
      return;
    }
    a.hitAny = true;
    applyHit(w, a, d, hb, lvl, moveId);
  }
  function applyHit(w, a, d, hb, lvl, moveId) {
    if (!inHitstun(d) || d.state === "grabbed" && !hb.throwHit) { d.combo = { hits: 0, used: {}, wb: false, gb: false, grav: 1, dmg: 0 }; }
    const c = d.combo;
    c.hits++;
    const scale = c.hits <= 2 ? 1 : Math.max(0.35, 1 - (c.hits - 2) * 0.1);
    const rep = c.used[moveId] || 0; c.used[moveId] = rep + 1;
    const dmg = Math.max(1, Math.round(hb.dmg * scale));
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
    if (d.carry) dropCarry(w, d);
    if (d.state === "lasso") d.lasso = null;
    if (d.state === "door") { d.door = null; }
    if (d.state === "climb") d.ladder = -1;
    if (d.heldBy && d.state === "carried") { const c2 = w.fighter(d.heldBy); if (c2) c2.carry = null; d.heldBy = 0; }
    d.vx = kx; d.vy = ky;
    if (ky < -1.5 || !d.grounded) { d.grounded = false; d.ground = null; d.y -= 1; }
    const big = Math.hypot(kx, ky) > 9.5 || hb.launch || hb.meteor;
    setState(d,big ? "tumble" : "hit"); d.hs = hs; d.crouch = false;
    d.wbFlag = !!hb.wallbounce; d.gbFlag = !!hb.groundbounce; d.kd = !!hb.knockdown; d.trip = !!hb.trip;
    d.slamOk = !!hb.slam || Math.abs(kx) >= 8;
    d.combo.grav = 1 + 0.03 * c.hits;
    d.lastHitBy = a.id; d.fastFall = false; d.counterLive = false;
    const stop = hb.throwHit ? 10 : 4 + lvl * 2 + (dmg >= 9 ? 2 : 0);
    a.hitstop = Math.max(a.hitstop, stop); d.hitstop = stop;
    a.stats.dmg += dmg;
    w.ev("hit", { id: d.id, by: a.id, x: (a.x + d.x) / 2 + a.face * 8, y: d.y - 44, room: d.room, lvl, dmg, dir: a.face, move: moveId, combo: c.hits });
    // the first damaging contact by a stopper ends her stop
    w.stopContact(a.id);
    if (d.hp <= 0) ko(w, d, a);
  }
  function propHit(w, p, d, speed) {
    p.hitT[d.id] = w.tick;
    const owner = w.fighter(p.owner);
    if (d.state === "counter" && d.counterLive && owner && owner.team !== d.team) {
      p.vx *= -0.2; p.armed = 0; counterTrigger(w, d, owner); return;
    }
    let hb, lvl = 1;
    if (p.kind === "led") {
      const key = p.volley + ":" + d.id;
      w.ledHits = w.ledHits || {};
      const n = (w.ledHits[key] || 0) + 1; w.ledHits[key] = n;
      if (n > prof(owner || d).specials.led.perTarget) return;
      p.armed = 0; p.vx *= -0.3; p.vy = -2;
      const stun = n <= prof(owner || d).specials.led.stunPieces;
      hb = { dmg: 2, hs: stun ? 10 : 0, bs: 5, kb: [sign(p.vx || 1) * -1.4, -1.2], guard: "mid", led: true };
      if (!stun) {
        if (guards(d, owner || d, hb)) { w.ev("block", { id: d.id, x: p.x, y: p.y, room: d.room, lvl: 0 }); return; }
        d.hp = Math.max(0, d.hp - 2); if (owner) owner.stats.dmg += 2;
        w.ev("hit", { id: d.id, by: p.owner, x: p.x, y: p.y, room: d.room, lvl: 0, dmg: 2, dir: sign(p.vx), move: "led" });
        if (owner) w.stopContact(owner.id);
        if (d.hp <= 0) ko(w, d, owner);
        return;
      }
    } else if (p.kind === "trombone") {
      const ext = p.ext;
      hb = { dmg: ext ? 11 : 9, hs: ext ? 24 : 20, bs: 12, kb: [ext ? 9 : 6.5, ext ? -5 : -4], guard: "mid", slam: ext };
      lvl = 2; p.vx *= -0.3; p.vy = -3; p.armed = 0;
    } else {
      const dmg = clamp(Math.round(p.mass * speed * 0.085), 2, 16);
      hb = { dmg, hs: 10 + dmg, bs: 8, kb: [clamp(Math.abs(p.vx) * Math.min(1, p.mass / 6), 2, 10), -3 - dmg * 0.2], guard: "mid", slam: p.mass > 10 };
      lvl = dmg >= 10 ? 3 : 2; p.vx *= -0.25; p.armed = 0;
    }
    // Objects prepared during one stop share a single damaging contact.
    if (p.token) for (const q of w.props) if (q.token === p.token && q !== p) q.armed = 0;
    const src = owner || { id: 0, face: sign(p.vx) || 1, x: p.x - sign(p.vx) * 10, team: -1, hitIds: [], stats: { dmg: 0 }, vx: 0, hitstop: 0 };
    const fakeA = Object.assign({}, src, { face: sign(-p.vx) || src.face, x: p.x + (sign(p.vx) || 1) * 10, hitIds: [], stats: src.stats || { dmg: 0 } });
    fakeA.face = d.x >= p.x ? 1 : -1; fakeA.x = d.x - fakeA.face * 10;
    if (guards(d, fakeA, hb)) {
      setState(d, "gstun"); d.hs = hb.bs; d.vx = fakeA.face * 2; d.hitstop = 4;
      w.ev("block", { id: d.id, x: p.x, y: p.y - p.h / 2, room: d.room, lvl });
      if (owner) w.stopContact(owner.id);
      return;
    }
    applyHit(w, fakeA, d, hb, lvl, "prop-" + p.kind);
    if (owner) { owner.stats.dmg += 0; w.stopContact(owner.id); }
  }
  function ko(w, d, a) {
    if (d.state === "ko" || d.state === "dead") return;
    dropCarry(w, d);
    if (d.heldBy) { const h = w.fighter(d.heldBy); if (h && h.carry && h.carry.id === d.id) h.carry = null; d.heldBy = 0; }
    for (const o of w.fighters) if (o.holdId === d.id && o.state === "hold") stand(o);
    setState(d, "ko"); d.inv = 999; d.lasso = null; d.crouch = false;
    d.stats.downs++;
    if (a && a.stats && a.team !== d.team) a.stats.kos++;
    const b = w.banners.find(b => b.carrier === d.id && b.state === "carried");
    if (b) w.dropBanner(b, d);
    d.banner = -1;
    w.ev("ko", { id: d.id, by: a ? a.id : 0, x: d.x, y: d.y - 40, room: d.room, team: d.team });
  }
  function respawn(w, f) {
    respawnAt(w, f);
    f.hp = prof(f).hp; f.stopCharge=0; f.stopReady=0; f.spawnInv = 90; f.inv = 0;
    w.ev("spawn", { id: f.id, x: f.x, y: f.y, room: f.room });
  }
  function respawnAt(w, f) {
    const pts = C.spawns[f.team];
    let best = pts[f.seat % pts.length], bd = -1;
    for (const p of pts) {
      const foes = w.fighters.filter(o => o.team !== f.team && alive(o));
      const d = foes.length ? Math.min(...foes.map(o => Math.abs(o.x - p.x) + Math.abs(o.y - p.y))) : 9999;
      const crowd = w.fighters.filter(o => o !== f && alive(o) && Math.abs(o.x - p.x) < 30).length;
      const score = Math.min(d, 600) - crowd * 50;
      if (score > bd) { bd = score; best = p; }
    }
    Object.assign(f, { x: best.x, y: best.y, vx: 0, vy: 0, grounded: true, ground: null, state: "stand", sf: 0, hs: 0, hitstop: 0,
      combo: { hits: 0, used: {}, wb: false, gb: false, grav: 1, dmg: 0 }, carry: null, heldBy: 0, lasso: null, door: null, banner: -1,
      face: f.team ? -1 : 1, jumps: prof(f).airJumps, airDash: 1, lassoUsed: false, crouch: false, buf: {} });
    f.room = w.roomAt(f.x, f.y - 30);
  }
  FT.Fighter = { input, update, land, wall, resolveHits, resolveStops, propHit, inHitstun, height, dropCarry, ko, respawn, hitRect, activeBoxes, alive, stand, startAttack, applyHit };
})(globalThis);
