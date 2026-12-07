/* Slime bubble: the Non-Cannon throwable soft body and its internal streak counter.
   The bubble is an ordinary simulation prop (kind "slime", sim.js KINDS) so carrying, throwing, striking,
   supernatural powers and the periodic room all use the native rules. This module only owns what the
   prop's rigid rectangle cannot express:
   - the boundary: a viscoelastic closed surface described by low-order radial modes k = 2..6
     (r(θ) = R0·(1 + a0 + Σ a_k cos kθ + b_k sin kθ)). Modes 0 and 1 are excluded on purpose: mode 1 is
     translation (owned by the simulation) and a0 is solved from the others so the enclosed area — the
     bubble's volume — is preserved to second order. Each mode is a damped oscillator with drop-like
     dispersion (higher modes ring faster and die sooner), so a local dent spreads as surface waves.
   - contact: an impact at boundary angle φ projects a dent kernel onto the modes; a glancing impact adds a
     travelling component and spin; velocity stretches mode 2 along the direction of travel; the floor and
     the ceiling add contact compression; resting adds a gentle sag.
   - the streak: consecutive valid attack contacts while airborne; meaningful ground contact ends it.
   Everything is stepped on the fixed 60 Hz simulation clock with bounded inputs, so it is deterministic,
   cannot accumulate energy and stays stable under supernatural velocities. Rendering is in noncannon-gl.js
   (WebGL) with draw2d() below as the Canvas fallback. */
(function (g) {
  "use strict";
  const FT = g.FT = g.FT || {};
  const K0 = 2, K1 = 6, NM = K1 - K0 + 1;
  const W2 = 13.5;                         // rad/s of the lowest shape mode (a calm, heavy liquid)
  const omega = k => W2 * Math.pow(k / 2, 1.15);
  const gamma = k => 2.9 + 1.25 * (k - 2);   // viscous damping grows with the mode number
  const LIMIT = 0.42;                      // bound on the summed shape amplitude (fraction of R0)
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sat = (x, s) => s * (1 - Math.exp(-Math.max(0, x) / s)); // smooth saturation for any input size

  function create() {
    return { a: new Float64Array(NM), b: new Float64Array(NM), va: new Float64Array(NM), vb: new Float64Array(NM),
      ta: new Float64Array(NM), tb: new Float64Array(NM), a0: 0, spin: 0, spinV: 0, energy: 0, swirl: 0,
      lastVx: 0, lastVy: 0, lastY: 0, grounded: true, restTicks: 0, airTicks: 0, contact: null,
      // streak
      n: 0, final: 0, endTick: -1e9, hitTick: -1e9, lastBy: null, hits: 0, impactSeq: 0, impact: null };
  }
  // Fourier weight of a smooth dent of angular half-width sigma (radians) for mode k.
  const kernel = (k, sigma) => Math.exp(-0.5 * k * k * sigma * sigma);

  /* Impact on the boundary.
     phi: boundary angle of the contact, screen convention (x right, y down).
     amount: dent depth as a fraction of R0 (already bounded by the caller via sat()).
     sigma: kernel width (sharp punch .42, broad kick .75, sweep .62, splash .9).
     travel: signed tangential share in [-1, 1] for glancing contact. */
  function impact(st, phi, amount, sigma, travel = 0) {
    amount = clamp(amount, 0, 0.5);
    for (let i = 0; i < NM; i++) {
      const k = i + K0, w = omega(k), kk = kernel(k, sigma) * amount, c = kk * w * 0.95, ck = Math.cos(k * phi), sk = Math.sin(k * phi);
      // Standing dent: the struck side is compressed at the moment of contact, then keeps moving inward
      // briefly before the surface rebounds (half displacement, half inward velocity).
      st.a[i] -= kk * 0.85 * ck; st.b[i] -= kk * 0.85 * sk;
      st.va[i] -= c * ck; st.vb[i] -= c * sk;
      // Travelling component: the same dent rotating around the surface in the glancing direction.
      if (travel) { const t = c * travel * 0.9; st.va[i] -= t * sk; st.vb[i] += t * ck; }
    }
    st.energy = Math.min(1.6, st.energy + amount * 2.4);
    st.spinV = clamp(st.spinV + travel * amount * 0.9, -0.6, 0.6);
    st.swirl += amount * 3;
  }
  // Total shape amplitude bound: scale the state down rather than letting any input diverge.
  function bound(st) {
    let s = 0;
    for (let i = 0; i < NM; i++) s += Math.hypot(st.a[i], st.b[i]);
    if (s > LIMIT) { const f = LIMIT / s; for (let i = 0; i < NM; i++) { st.a[i] *= f; st.b[i] *= f; st.va[i] *= f; st.vb[i] *= f; } }
    for (let i = 0; i < NM; i++) { st.va[i] = clamp(st.va[i], -9, 9); st.vb[i] = clamp(st.vb[i], -9, 9); }
  }
  /* One 60 Hz tick. p: the simulation prop (or a replicated ghost with x,y,vx,vy,grounded,carrier).
     Returns a floor/ceiling contact {speed, top} when one began this tick (used for ripples, sound and the streak). */
  function step(st, p, tick) {
    const vx = Number.isFinite(p.vx) ? p.vx : 0, vy = Number.isFinite(p.vy) ? p.vy : 0, speed = Math.hypot(vx, vy);
    st.ta.fill(0); st.tb.fill(0);
    let contact = null;
    // Floor contact: downward travel stopped or reversed at the floor. Ceiling: upward travel reversed.
    const onFloor = p.grounded || (p.y >= -0.5 && st.lastVy > 0.6 && vy <= 0);
    if (!p.carrier && onFloor && st.lastVy > 0.6 && st.hitTick !== tick) contact = { speed: st.lastVy, top: false };
    // Gravity alone cannot turn -2 into >= 0 in one tick, so this is a collision overhead (the ceiling).
    if (!p.carrier && st.lastVy < -2 && vy >= 0 && p.y - (p.h || 36) < -330) contact = { speed: -st.lastVy, top: true };
    if (contact) {
      const a = sat(contact.speed * 0.045, 0.34);
      impact(st, contact.top ? -Math.PI / 2 : Math.PI / 2, a, 0.8, clamp(vx * 0.05, -0.6, 0.6));
    }
    // Quasi-static shape targets (the oscillators relax toward these, so the body never snaps).
    if (p.carrier) { st.ta[0] = -0.05; }                                      // squeezed between two hands
    else if (p.grounded) {
      st.ta[0] = 0.075;                                                       // resting sag: wider, lower
      st.tb[1] = 0.035;                                                       // flatter underside, fuller top (sin 3θ)
    }
    if (!p.grounded && speed > 1) {                                           // drag elongation along travel
      const s = sat(speed * 0.0085, 0.2), psi = Math.atan2(vy, vx);
      st.ta[0] += s * Math.cos(2 * psi); st.tb[0] += s * Math.sin(2 * psi);
    }
    // Breathing: a slow, tiny asymmetric drift of the low modes so the body is never perfectly still.
    const t = tick / 60;
    st.ta[0] += 0.012 * Math.sin(t * 1.7); st.tb[1] += 0.008 * Math.sin(t * 1.1 + 1.3); st.ta[2] += 0.006 * Math.sin(t * 0.83 + 2.1);
    // Integrate: two semi-implicit substeps per tick keep the stiffest mode well inside the stable range.
    const h = 1 / 120;
    for (let sub = 0; sub < 2; sub++) for (let i = 0; i < NM; i++) {
      const k = i + K0, w = omega(k), w2 = w * w, gm = gamma(k);
      st.va[i] += (-w2 * (st.a[i] - st.ta[i]) - 2 * gm * st.va[i]) * h; st.a[i] += st.va[i] * h;
      st.vb[i] += (-w2 * (st.b[i] - st.tb[i]) - 2 * gm * st.vb[i]) * h; st.b[i] += st.vb[i] * h;
    }
    bound(st);
    let q = 0; for (let i = 0; i < NM; i++) q += st.a[i] * st.a[i] + st.b[i] * st.b[i];
    st.a0 = -q / 4;                                                           // enclosed area preserved
    // Internal colour flow: rolls with the body, keeps a little of every glancing hit, settles slowly.
    st.spinV *= 0.965; st.spin += st.spinV + (p.grounded && !p.carrier ? vx / 18 : 0) * 0.5;
    st.energy *= 0.972; st.swirl += 0.004 + st.energy * 0.05;
    st.lastVx = vx; st.lastVy = vy; st.lastY = p.y;
    st.airTicks = p.grounded ? 0 : st.airTicks + 1;
    st.restTicks = p.grounded && !p.carrier ? st.restTicks + 1 : 0;
    return contact;
  }
  // Boundary radius (fraction of R0) at screen angle θ; used by tests, the fallback painter and hit checks.
  function radius(st, th) {
    let r = 1 + st.a0;
    for (let i = 0; i < NM; i++) { const k = i + K0; r += st.a[i] * Math.cos(k * th) + st.b[i] * Math.sin(k * th); }
    return r;
  }
  function area(st, n = 256) { let s = 0; for (let i = 0; i < n; i++) { const r = radius(st, i / n * 2 * Math.PI); s += r * r; } return s * Math.PI / n; }

  /* Attack contact → boundary response. The response is directional (contact angle), sized by the velocity
     the native strike actually gave the prop, and shaped by the attack family:
     punch — sharp local dent, quick high ring; kick — broad dent and deeper compression;
     sweep — low contact, shearing travel; throw — wide splash. */
  const family = (move, state) => state === "slide" || /^2|sweep|slide/i.test(move || "") ? "sweep" : /kick|knee|meteor|axe|stomp/i.test(move || "") ? "kick" : "punch";
  const SIG = { punch: 0.42, kick: 0.72, sweep: 0.6, throw: 0.9 };
  function strike(st, p, cx, cy, kind, tick) {
    const bx = p.x, by = p.y - p.h / 2;
    let phi = Math.atan2(cy - by, cx - bx);
    if (!Number.isFinite(phi)) phi = Math.PI;
    const vx = p.vx || 0, vy = p.vy || 0, sp = Math.hypot(vx, vy);
    // The push direction is opposite the inward normal at φ; the cross term measures how glancing it was.
    const nx = -Math.cos(phi), ny = -Math.sin(phi), ux = sp > 0.01 ? vx / sp : nx, uy = sp > 0.01 ? vy / sp : ny;
    const along = clamp(nx * ux + ny * uy, -1, 1), travel = clamp((nx * uy - ny * ux), -1, 1) * (1 - Math.max(0, along) * 0.55);
    const base = kind === "kick" ? 0.4 : kind === "sweep" ? 0.32 : kind === "throw" ? 0.3 : 0.27;
    const amount = sat(base * (0.45 + sp * 0.06), kind === "kick" ? 0.48 : 0.4);
    impact(st, phi, amount, SIG[kind] || 0.5, travel);
    st.impactSeq++; st.impact = { phi, amount, kind, travel, tick };
    return st.impact;
  }
  // Replicated impact (guests): same response from the host's description.
  function applyImpact(st, m) { if (!m || !Number.isFinite(m.phi) || !Number.isFinite(m.amount)) return; impact(st, m.phi, clamp(m.amount, 0, 0.5), SIG[m.kind] || 0.5, clamp(m.travel || 0, -1, 1)); }

  /* Streak. One count per native attack contact (the simulation already de-duplicates persistent hitboxes per
     attack via hitIds, and legitimate multi-hit moves reset them per hit). Counts survive the seam, carrying
     and throws. Meaningful ground contact ends the streak: a landing faster than 1.2 units/tick, or settling
     on the floor for 8 ticks. A bubble already at rest with no streak never re-triggers an ending. */
  const HOLD = 54, FADE = 22;
  function count(st, tick, by) { st.n++; st.hits++; st.hitTick = tick; st.lastBy = by; st.endTick = -1e9; return st.n; }
  function groundContact(st, speed, tick) {
    if (st.n <= 0) return false;
    if (speed > 1.2 || st.restTicks >= 8) { st.final = st.n; st.n = 0; st.endTick = tick; return true; }
    return false;
  }
  // What the material shows: {text, alpha, ended (0..1), pulse (0..1)}. Deterministic from the tick.
  function display(st, tick) {
    const since = Math.max(0,tick - st.endTick), hit = clamp(1 - (tick - st.hitTick) / 14,0,1);
    if (st.n > 0) return { text: String(st.n), alpha: 0.9, ended: 0, pulse: hit, prev: null, mix: 1 };
    if (since < HOLD) return { text: String(st.final), alpha: 0.9, ended: Math.min(1, since / 10), pulse: 0, prev: null, mix: 1 };
    if (since < HOLD + FADE) { const u = (since - HOLD) / FADE, e = u * u * (3 - 2 * u); return { text: "0", alpha: 0.42 + 0.48 * (1 - e), ended: 1, pulse: 0, prev: String(st.final), mix: e }; }
    return { text: "0", alpha: 0.42, ended: 0, pulse: 0, prev: null, mix: 1 };
  }
  // Number layer: drawn once per change into a small canvas (also the WebGL texture). Soft-edged light, no outline.
  let numCv = null, numCx = null, numKey = "";
  function numberCanvas(d) {
    if (!g.document) return null;
    if (!numCv) { numCv = g.document.createElement("canvas"); numCv.width = numCv.height = 128; numCx = numCv.getContext("2d"); }
    const key = d.text + "|" + (d.prev || "") + "|" + d.mix.toFixed(2);
    if (key === numKey) return numCv;
    numKey = key;
    const c = numCx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 128, 128);
    const put = (txt, a, scale) => {
      if (a <= 0.004) return;
      const size = Math.min(txt.length >= 3 ? 50 : txt.length === 2 ? 62 : 72, 155/Math.max(1,txt.length)) * scale;
      c.font = `600 ${size.toFixed(1)}px "Segoe UI",system-ui,sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
      c.globalAlpha = a; c.shadowColor = "rgba(255,255,255,.9)"; c.shadowBlur = 7; c.fillStyle = "#fff"; c.fillText(txt, 64, 68);
      c.shadowBlur = 0; c.fillText(txt, 64, 68);
    };
    if (d.prev) { put(d.prev, 1 - d.mix, 1 - 0.12 * d.mix); put(d.text, d.mix, 0.9 + 0.1 * d.mix); } else put(d.text, 1, 1);
    c.globalAlpha = 1;
    return numCv;
  }
  numberCanvas.version = () => numKey;

  /* Canvas fallback painter (also used for the bubble outside the WebGL lobby). World units, origin at the
     prop's bottom-centre convention used by drawPropPx. */
  const PALETTE = { a: [0.62, 0.93, 0.90], b: [0.30, 0.20, 0.62], c: [1.0, 0.74, 0.66] };
  const css = (v, k = 1, a = 1) => `rgba(${Math.round(v[0] * 255 * k)},${Math.round(v[1] * 255 * k)},${Math.round(v[2] * 255 * k)},${a})`;
  function path(ctx, st, cx, cy, R, flipY = 1) {
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) { const th = i / 48 * Math.PI * 2, r = R * (st ? radius(st, th) : 1); const x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r * flipY; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.closePath();
  }
  function draw2d(ctx, p, st, tick = 0, reflect = false) {
    const R = (p.w || 36) / 2, cx = p.x, cy = p.y - p.h / 2;
    ctx.save();
    if (!reflect) {               // contact shadow, sized by height above the floor
      const hgt = Math.max(0, -p.y), a = 0.38 * Math.exp(-hgt / 90);
      const sh = ctx.createRadialGradient(cx, 0, 0, cx, 0, R * 1.3);
      sh.addColorStop(0, `rgba(4,2,12,${a})`); sh.addColorStop(1, "rgba(4,2,12,0)");
      ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(cx, 0, R * 1.3, R * 0.28, 0, 0, Math.PI * 2); ctx.fill();
    }
    path(ctx, st, cx, cy, R);
    const spin = st ? st.spin : 0, ox = Math.cos(spin) * R * 0.25, oy = Math.sin(spin) * R * 0.25;
    const gr = ctx.createRadialGradient(cx - R * 0.35 + ox * 0.3, cy - R * 0.4 + oy * 0.3, R * 0.08, cx, cy, R * 1.05);
    gr.addColorStop(0, css(PALETTE.a, 1.08, 0.97)); gr.addColorStop(0.5, css(PALETTE.a, 0.78, 0.95)); gr.addColorStop(1, css(PALETTE.b, 0.9, 0.95));
    ctx.fillStyle = gr; ctx.fill();
    ctx.save(); ctx.clip();
    const lob = ctx.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, R * 0.8);
    lob.addColorStop(0, css(PALETTE.c, 1, 0.32)); lob.addColorStop(1, css(PALETTE.c, 1, 0));
    ctx.fillStyle = lob; ctx.fillRect(cx - R * 2, cy - R * 2, R * 4, R * 4);
    if (st && !reflect) {
      const d = display(st, tick), cv = numberCanvas(d);
      if (cv) {                   // the number lives inside the body and stretches with its outline
        const sx = radius(st, 0) + radius(st, Math.PI), sy = radius(st, Math.PI / 2) + radius(st, -Math.PI / 2);
        ctx.globalAlpha = d.alpha * 0.75; ctx.globalCompositeOperation = "screen";
        ctx.drawImage(cv, cx - R * 0.8 * sx / 2, cy - R * 0.8 * sy / 2, R * 0.8 * sx, R * 0.8 * sy);
        ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
    // broad soft sheen, no hard specular dot
    const sh2 = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.45, 0, cx - R * 0.3, cy - R * 0.45, R * 0.55);
    sh2.addColorStop(0, "rgba(255,255,255,.28)"); sh2.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sh2; path(ctx, st, cx, cy, R); ctx.fill();
    ctx.restore();
  }

  FT.Slime = { create, step, impact, strike, applyImpact, family, count, groundContact, display, numberCanvas, radius, area, draw2d, PALETTE, NM, K0, LIMIT, HOLD, FADE, omega };
})(globalThis);
