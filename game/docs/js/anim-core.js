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
  // Called by the renderer once per drawn frame while the fighter is neither frozen nor in hitstop.
  function track(a, f, dt) {
    const t = dt * 60, prof = FT.fighters[f.char || "canary"] || FT.fighters.canary, run = prof.run || 6;
    const speed = Math.abs(f.vx || 0), grounded = !!f.grounded, h = inputX(f);
    if (a.state !== f.state) { a.prevState = a.state; a.prevSf = a.sfLast; a.state = f.state; a.stateT = 0; a.enter = { vx: f.vx || 0, vy: f.vy || 0, face: f.face }; }
    else a.stateT = (a.stateT || 0) + t;
    a.sfLast = f.sf;
    // ground movement phases
    const moving = grounded && f.state === "stand" && speed > 0.6;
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
    if (L > 0) { const idx = Math.floor((a.dist || 0) / L); if (a.stepIdx !== undefined && idx !== a.stepIdx) a.footstep = true; a.stepIdx = idx; }
    else a.stepIdx = undefined;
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
    return { pose: c.pose, phase: "recovery", name: "recovery " + (c.i + 1) };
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
