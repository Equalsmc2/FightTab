/* Canary — code-authored 2D rig. Poses are authored keyframes (degrees; 0 = limb pointing
   straight down, positive = rotated toward the facing direction). Every pose is tied to
   simulation frames, so what you see is the move's real timing. */
(function (g) {
  "use strict";
  const FT = g.FT, { clamp, lerp } = FT.util;
  const D2R = Math.PI / 180;
  const INK = "#221c26";
  // Provisional design (see DESIGN_DECISIONS.md): warm dark-brown hair with a low ponytail tied
  // by a canary-yellow scrunchie, small work gloves, a coil of robotics wire on her belt.
  const SKIN = "#f0c9a6", SKIN_SH = "#d9a886", HAIR = "#3a2620", HAIR_HI = "#5a3c30", SCRUNCH = "#f4c430";
  const UNIFORMS = [
    { // Northfield Academy — navy cardigan, white collar, ice-blue trim, silver piping
      top: "#253a66", topSh: "#1b2b4d", trim: "#bcd6ee", collar: "#f6f7fb", skirt: "#1e2c4f", skirtSh: "#16213d",
      sock: "#2a2a35", shoe: "#f4f4f6", shoeTrim: "#253a66", letter: "N", letterC: "#d9e4f2", sleeve: "#253a66", sleeveSh: "#1b2b4d"
    },
    { // Suncrest High — orange varsity jacket, burgundy sleeves, gold letter
      top: "#e2772d", topSh: "#c25f1c", trim: "#f5c542", collar: "#f6f3ea", skirt: "#6e2131", skirtSh: "#561826",
      sock: "#2a2a35", shoe: "#f4f4f6", shoeTrim: "#e2772d", letter: "S", letterC: "#f5c542", sleeve: "#7a2335", sleeveSh: "#5e1828"
    }
  ];
  const SEAT_COLORS = ["#f4c430", "#5ec4e8", "#f07aa0", "#7bd389", "#b28cf0", "#f59e5b", "#e8e8e8", "#62e0c7"];

  // pose: [lean, bob, headTilt, backArm[sh,el], frontArm[sh,el], backLeg[hip,knee], frontLeg[hip,knee], skirtFlare]
  const P = (lean, bob, head, ba, fa, bl, fl, flare = 0, extra = {}) => Object.assign({ lean, bob, head, ba, fa, bl, fl, flare }, extra);
  const POSES = {
    idle: P(2, 0, 0, [-12, 30], [18, 50], [-10, 6], [12, -6]),
    idle2: P(3, 1, -2, [-14, 34], [20, 56], [-10, 6], [12, -6]),
    crouch: P(14, 13, 4, [-6, 40], [28, 70], [-38, -100], [52, -110], 6),
    run1: P(14, -1, 2, [40, 60], [-40, 30], [-40, -40], [40, -10], 6),
    run2: P(14, 1, 2, [-38, 30], [42, 64], [40, -12], [-40, -40], 6),
    squat: P(16, 9, 4, [-20, 30], [-10, 40], [-30, -70], [40, -80], 4),
    rise: P(-2, -2, -6, [-30, 10], [30, 30], [-18, -30], [24, -60], 10),
    fall: P(4, 0, 4, [-60, 20], [70, 30], [-10, -20], [16, -40], 12),
    tuck: P(10, 4, 6, [-30, 70], [40, 80], [20, -120], [60, -120], 8),
    airdash: P(30, 0, 8, [-70, 10], [-60, 20], [-50, -30], [10, -60], 16),
    dash: P(26, 2, 6, [-60, 20], [-50, 30], [-60, -30], [60, -40], 14),
    land: P(14, 10, 4, [-30, 40], [30, 50], [-30, -60], [40, -70], 2),
    guard: P(-4, 3, -4, [30, 120], [50, 120], [-16, 0], [16, -8]),
    guardLow: P(10, 13, 2, [30, 120], [50, 120], [-38, -100], [52, -110], 6),
    hit: P(-22, 0, -16, [-80, 20], [-60, 30], [-20, 10], [20, -20], 10, { face: "hurt" }),
    hitHigh: P(-30, -2, -20, [-130, 20], [-110, 30], [-30, -30], [10, -50], 16, { face: "hurt" }),
    tumble: P(-70, 0, -20, [-150, 30], [-120, 40], [40, -60], [80, -40], 18, { face: "hurt", spin: 1 }),
    down: P(-86, 26, -10, [-150, 10], [-170, 20], [-80, 0], [-96, 0], 4, { face: "hurt", lying: 1 }),
    ko: P(-86, 26, -10, [-150, 10], [-170, 20], [-80, 0], [-96, 0], 4, { face: "ko", lying: 1 }),
    getup: P(20, 12, 4, [20, 40], [60, 60], [-40, -90], [50, -100], 4),
    climb1: P(0, 0, -10, [150, 30], [175, 10], [-10, -60], [30, -90], 2, { back: 1 }),
    climb2: P(0, 0, -10, [175, 10], [150, 30], [30, -90], [-10, -60], 2, { back: 1 }),
    grab: P(16, 2, 6, [50, 30], [84, 10], [-26, 0], [24, -10], 4),
    hold: P(-6, 2, -2, [70, 60], [90, 40], [-20, 0], [24, -10], 2),
    throwF: P(26, 0, 8, [-40, 20], [100, 0], [-40, -10], [40, -20], 8),
    carry: P(-4, 2, -4, [160, 40], [170, 40], [-12, 4], [14, -8], 2),
    counter: P(-6, 6, -8, [10, 140], [40, 120], [-24, -20], [30, -30], 4, { face: "focus" }),
    counterIn: P(4, 8, 0, [0, 90], [20, 100], [-26, -30], [30, -40], 4, { face: "focus" }),
    stopwind: P(-2, 2, -12, [-10, 40], [120, 120], [-14, 4], [14, -8], 4, { face: "focus", snap: 1 }),
    stopSnap: P(2, 0, -4, [-14, 30], [96, 30], [-14, 4], [14, -8], 4, { face: "focus", snap: 2 }),
    toss1: P(-18, 2, -10, [-20, 30], [-150, 40], [-20, 0], [30, -20], 4, { hold: "trombone" }),
    toss2: P(24, 2, 10, [-50, 20], [100, 0], [-34, 0], [40, -20], 8),
    led1: P(-10, 2, -4, [10, 40], [-70, 110], [-20, 0], [26, -16], 4, { hold: "leds" }),
    led2: P(20, 1, 6, [-40, 20], [92, 10], [-30, 0], [38, -18], 6),
    lasso1: P(-6, 0, -16, [-20, 40], [150, 60], [-14, 4], [14, -8], 6),
    lasso2: P(-10, -2, -24, [-40, 30], [160, 0], [-10, -20], [30, -40], 10),
    reel: P(-30, 0, -20, [150, 0], [168, 0], [-30, -40], [10, -60], 14),
    door: P(4, 0, 0, [-10, 20], [80, 30], [-10, 6], [20, -20]),
    escape: P(-10, 0, -10, [-130, 30], [130, 30], [-40, -20], [40, -30], 20, { face: "focus" }),
    clash: P(-18, 2, -12, [-60, 40], [-30, 60], [-24, 0], [10, -20], 6, { face: "hurt" })
  };
  // Attack poses: [startup, active, recovery]
  const ATK = {
    jab: [P(-4, 2, 0, [-20, 40], [10, 120], [-18, 4], [20, -10]), P(10, 2, 4, [-40, 40], [90, 0], [-24, 0], [26, -10], 2, { smear: "arm" }), P(4, 2, 2, [-20, 40], [40, 80], [-18, 4], [20, -10])],
    shin: [P(-8, 0, -4, [-20, 30], [30, 60], [-10, 0], [-20, -60]), P(-12, 0, -6, [-30, 40], [20, 50], [-16, 0], [72, 0], 10, { smear: "leg" }), P(-4, 0, 0, [-20, 30], [20, 50], [-10, 0], [20, -20])],
    palm: [P(6, 4, 2, [-20, 30], [20, 100], [-20, 0], [20, -20]), P(-12, -4, -20, [-30, 30], [160, 0], [-14, 0], [16, -10], 6, { smear: "arm" }), P(-4, 0, -6, [-20, 30], [100, 60], [-14, 0], [16, -10])],
    lowpoke: [P(16, 13, 4, [-10, 40], [20, 70], [-38, -100], [40, -100], 6), P(18, 14, 4, [-20, 40], [30, 60], [-38, -100], [86, -10], 8, { smear: "leg" }), P(16, 13, 4, [-10, 40], [20, 70], [-38, -100], [50, -100], 6)],
    elbow: [P(-10, 2, -4, [-30, 50], [-30, 140], [-20, 0], [20, -10]), P(22, 3, 8, [-50, 30], [80, 120], [-36, 0], [36, -16], 6, { smear: "arm" }), P(10, 2, 4, [-30, 40], [30, 100], [-24, 0], [26, -12])],
    hopknee: [P(-10, 6, -6, [-30, 40], [-20, 60], [-30, -50], [30, -60]), P(10, -4, 4, [-60, 40], [-40, 60], [-20, -20], [90, -130], 12, { smear: "leg" }), P(4, 2, 0, [-30, 40], [20, 60], [-20, -20], [30, -50], 6)],
    riseelbow: [P(10, 6, 4, [-20, 40], [10, 140], [-30, -30], [30, -40]), P(-16, -6, -16, [-40, 30], [150, 110], [-10, 0], [20, -20], 6, { smear: "arm" }), P(-6, 0, -6, [-20, 30], [90, 90], [-14, 0], [16, -10])],
    sweep: [P(20, 14, 6, [-20, 40], [40, 60], [-40, -100], [20, -110], 6), P(30, 16, 8, [-40, 40], [60, 40], [-50, -90], [94, 0], 10, { smear: "leg" }), P(24, 14, 6, [-20, 40], [40, 60], [-40, -100], [50, -100], 6)],
    roundhouse: [P(-14, 2, -6, [-40, 40], [30, 60], [-10, 0], [-30, -70]), P(-26, 0, -8, [-80, 20], [-20, 40], [-14, 0], [96, -6], 14, { smear: "leg" }), P(-10, 0, -4, [-40, 30], [20, 50], [-14, 0], [30, -40], 4)],
    charge: [P(-6, 4, -4, [-30, 40], [-20, 100], [-26, -10], [24, -20]), P(34, 4, 12, [-70, 20], [30, 110], [-56, -10], [40, -30], 14, { smear: "body" }), P(14, 2, 4, [-30, 30], [20, 80], [-30, 0], [30, -20])],
    launcher: [P(14, 10, 6, [-20, 40], [20, 100], [-36, -70], [40, -80], 4), P(-20, -10, -20, [-40, 30], [170, 10], [-10, 0], [40, -10], 16, { smear: "arc" }), P(-10, 0, -10, [-30, 30], [120, 40], [-12, 0], [18, -10], 6)],
    slide: [P(16, 10, 4, [-30, 40], [20, 60], [-30, -60], [30, -60], 4), P(-54, 22, -20, [-150, 20], [-110, 20], [70, -20], [92, 0], 4, { smear: "leg" }), P(10, 10, 0, [-30, 40], [20, 60], [-30, -60], [30, -60], 4)],
    airknee: [P(6, 0, 4, [-40, 40], [20, 60], [-10, -60], [40, -90], 10), P(12, 0, 6, [-60, 30], [-20, 50], [-20, -40], [96, -140], 14, { smear: "leg" }), P(6, 0, 2, [-40, 40], [20, 60], [-10, -40], [40, -80], 10)],
    airup: [P(10, 0, 6, [-30, 40], [20, 60], [20, -90], [40, -100], 10), P(-50, 0, -20, [-120, 20], [-90, 30], [-10, -30], [170, -20], 18, { smear: "arc" }), P(-10, 0, -4, [-40, 40], [20, 60], [10, -60], [30, -60], 10)],
    stomp: [P(-6, 0, -6, [-60, 40], [60, 40], [-10, -40], [40, -100], 10), P(10, 0, 10, [-80, 30], [80, 30], [-20, -40], [4, 0], 14, { smear: "leg" }), P(0, 0, 0, [-60, 40], [60, 40], [-10, -40], [20, -60], 10)],
    airkick: [P(-4, 0, -4, [-40, 40], [20, 60], [-20, -60], [40, -110], 10), P(-14, 0, -8, [-70, 20], [-40, 40], [-30, -40], [98, 0], 14, { smear: "leg" }), P(-4, 0, -2, [-40, 40], [20, 60], [-20, -50], [40, -80], 10)],
    divekick: [P(-10, 0, -10, [-40, 40], [30, 60], [-20, -80], [40, -120], 10), P(30, 0, 14, [-120, 20], [-100, 20], [-40, -60], [40, 0], 12, { smear: "leg" }), P(0, 0, 0, [-40, 40], [20, 60], [-20, -60], [30, -70], 10)],
    airround: [P(-20, 0, -8, [-50, 40], [40, 60], [-20, -40], [-30, -80], 12), P(-34, 0, -12, [-100, 20], [-30, 40], [-20, -20], [100, 0], 18, { smear: "leg" }), P(-10, 0, -4, [-50, 40], [20, 60], [-20, -40], [30, -60], 10)],
    heeldrop: [P(-30, 0, -14, [-40, 30], [40, 60], [-20, -30], [170, 0], 16), P(26, 0, 14, [-100, 20], [-60, 30], [-30, -30], [30, 0], 16, { smear: "arc" }), P(4, 0, 4, [-60, 30], [20, 60], [-20, -40], [30, -40], 10)]
  };
  const blendP = (a, b, t) => {
    const r = {};
    for (const k of ["lean", "bob", "head", "flare"]) r[k] = lerp(a[k] || 0, b[k] || 0, t);
    for (const k of ["ba", "fa", "bl", "fl"]) r[k] = [lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t)];
    for (const k in b) if (!(k in r)) r[k] = t < 0.5 && k in a ? a[k] : b[k];
    for (const k in a) if (!(k in r) && t < 0.5) r[k] = a[k];
    return r;
  };
  const ease = t => t * t * (3 - 2 * t);

  // Choose the authored pose for a fighter's current state.
  function poseFor(f, t, anim) {
    const st = f.state, sf = f.sf;
    const prof = FT.fighters[f.char];
    const spd = Math.abs(f.vx);
    if (st === "attack") {
      const m = prof.moves[f.move]; if (!m) return POSES.idle;
      const A = ATK[m.anim] || ATK.jab;
      if (sf < m.s) return blendP(A[2], A[0], ease(clamp(sf / Math.max(1, m.s - 1), 0, 1)));
      if (sf < m.s + m.a) return blendP(A[0], A[1], clamp((sf - m.s + 1) / 2, 0, 1));
      return blendP(A[1], A[2], ease(clamp((sf - m.s - m.a) / Math.max(1, m.r * 0.6), 0, 1)));
    }
    switch (st) {
      case "stand": case "land": {
        if (st === "land") return POSES.land;
        if (spd > 0.6 && f.grounded) {
          const ph = (anim.dist || 0) / 26;
          const s = (Math.sin(ph) + 1) / 2;
          const p = blendP(POSES.run1, POSES.run2, s);
          p.bob = -Math.abs(Math.cos(ph)) * 3 + 1;
          const k = clamp(spd / 4.5, 0, 1);
          return blendP(blendP(POSES.idle, POSES.idle2, 0.5), p, k);
        }
        return blendP(POSES.idle, POSES.idle2, (Math.sin(t * 2.6) + 1) / 2);
      }
      case "crouch": return POSES.crouch;
      case "squat": return POSES.squat;
      case "air": case "recover": case "adodge": {
        if (st === "recover") return Object.assign({}, POSES.tuck, { spin: 1 });
        if (f.vy < -4) return blendP(POSES.rise, POSES.tuck, clamp((f.vy + 13) / 9, 0, 1) * 0.3);
        return blendP(POSES.tuck, POSES.fall, clamp((f.vy + 2) / 8, 0, 1));
      }
      case "airdash": return POSES.airdash;
      case "dash": return POSES.dash;
      case "dodge": return f.roll ? Object.assign({}, POSES.tuck, { spin: 1 }) : POSES.crouch;
      case "guard": case "gstun": return f.crouch ? POSES.guardLow : POSES.guard;
      case "hit": return f.vy < -3 ? POSES.hitHigh : POSES.hit;
      case "tumble": return POSES.tumble;
      case "down": return POSES.down;
      case "ko": case "dead": return POSES.ko;
      case "getup": return f.roll ? Object.assign({}, POSES.tuck, { spin: 1 }) : POSES.getup;
      case "escape": return POSES.escape;
      case "grab": return sf < 4 ? POSES.idle : POSES.grab;
      case "hold": return POSES.hold;
      case "grabbed": case "parried": case "clash": return POSES.clash;
      case "carried": return POSES.fall;
      case "climb": return Math.floor((anim.climb || 0) / 14) % 2 ? POSES.climb1 : POSES.climb2;
      case "door": return POSES.door;
      case "counter": return sf < 3 ? POSES.counterIn : POSES.counter;
      case "stopwind": return sf < 7 ? POSES.stopwind : POSES.stopSnap;
      case "toss": return sf < 13 ? POSES.toss1 : POSES.toss2;
      case "led": return sf < 8 ? POSES.led1 : POSES.led2;
      case "lasso": {
        const L = f.lasso;
        if (L && L.phase === "reel") return POSES.reel;
        return sf < 5 ? POSES.lasso1 : POSES.lasso2;
      }
    }
    return POSES.idle;
  }

  // Joint helpers (local space: feet at 0,0; +x forward)
  const limb = (x, y, a, len) => [x + Math.sin(a * D2R) * len, y + Math.cos(a * D2R) * len];
  function seg(ctx, x0, y0, x1, y1, w, col, ink = true) {
    if (ink) { ctx.strokeStyle = INK; ctx.lineWidth = w + 2.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  function blob(ctx, x, y, r, col) {
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r + 1.3, 0, 7); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }

  /* Draw Canary at (x, y) feet position, facing `face`.
     opts: { uniform, seat, t, anim (per-fighter animation memory), alpha, mono } */
  function draw(ctx, f, opts) {
    const U = UNIFORMS[opts.uniform ?? f.uniform ?? f.team] || UNIFORMS[0];
    const pose = opts.pose || poseFor(f, opts.t, opts.anim || {});
    const face = f.face || 1;
    ctx.save();
    ctx.translate(Math.round(f.x * 2) / 2, Math.round(f.y * 2) / 2);
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    ctx.scale(face, 1);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    let spinA = 0;
    if (pose.spin) spinA = (opts.t * 18) % (Math.PI * 2);
    if (pose.lying) { ctx.translate(0, -6); }
    if (spinA) { ctx.translate(0, -36); ctx.rotate(spinA); ctx.translate(0, 36); }
    const sq = opts.squash || 0;
    if (sq) ctx.scale(1 + sq * 0.12, 1 - sq * 0.12);
    // shadow handled by renderer
    const hipY = -22 + (pose.bob || 0);
    const lean = (pose.lean || 0) * D2R;
    const torso = 17;
    const hip = [0, hipY];
    const neck = [hip[0] + Math.sin(lean) * torso, hip[1] - Math.cos(lean) * torso];
    const sh = [neck[0] - Math.sin(lean) * 2, neck[1] + 3];
    const legLen = 11.5, armLen = 9;
    const bk = limb(hip[0] - 2, hip[1], pose.bl[0], legLen), bf = limb(bk[0], bk[1], pose.bl[0] + pose.bl[1], legLen);
    const fk = limb(hip[0] + 2, hip[1], pose.fl[0], legLen), ff = limb(fk[0], fk[1], pose.fl[0] + pose.fl[1], legLen);
    const be = limb(sh[0] - 3, sh[1], pose.ba[0], armLen), bh = limb(be[0], be[1], pose.ba[0] + pose.ba[1], armLen);
    const fe = limb(sh[0] + 3, sh[1], pose.fa[0], armLen), fh = limb(fe[0], fe[1], pose.fa[0] + pose.fa[1], armLen);
    const anim = opts.anim || {};
    // smear arcs (follow the real limb during active frames)
    if (pose.smear && opts.fx !== false) {
      ctx.save(); ctx.globalAlpha *= 0.5;
      ctx.fillStyle = opts.smearColor || "#fff7d6";
      ctx.beginPath();
      if (pose.smear === "leg") { ctx.moveTo(hip[0], hip[1]); ctx.arc(hip[0], hip[1], 26, -Math.PI / 2 + 0.2, (90 - pose.fl[0]) * -D2R + 0.4, false); ctx.lineTo(ff[0], ff[1]); }
      else if (pose.smear === "arm") { ctx.ellipse(fh[0] - 8, fh[1], 14, 5, 0, 0, 7); }
      else if (pose.smear === "arc") { ctx.arc(0, -40, 40, -2.4, -0.4, false); ctx.arc(0, -40, 26, -0.4, -2.4, true); }
      else if (pose.smear === "body") { ctx.ellipse(-16, -36, 22, 18, 0, 0, 7); }
      ctx.fill(); ctx.restore();
    }
    // ponytail (behind) with spring lag
    const hc = [neck[0] + 1 + Math.sin((pose.head || 0) * D2R) * 2, neck[1] - 13];
    const sway = clamp(anim.hairX || 0, -1, 1), lift = clamp(anim.hairY || 0, -1, 1);
    const tailBase = [hc[0] - 11, hc[1] + 5];
    const tailTip = [tailBase[0] - 9 - Math.abs(sway) * 5 + sway * 4, tailBase[1] + 13 - lift * 10];
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse((tailBase[0] + tailTip[0]) / 2, (tailBase[1] + tailTip[1]) / 2, 6.2, 9.6, Math.atan2(tailTip[0] - tailBase[0], tailBase[1] - tailTip[1]), 0, 7); ctx.fill();
    ctx.fillStyle = HAIR; ctx.beginPath(); ctx.ellipse((tailBase[0] + tailTip[0]) / 2, (tailBase[1] + tailTip[1]) / 2, 4.8, 8.2, Math.atan2(tailTip[0] - tailBase[0], tailBase[1] - tailTip[1]), 0, 7); ctx.fill();
    // back limbs (shaded)
    seg(ctx, hip[0] - 2, hip[1], bk[0], bk[1], 5.4, U.sock);
    seg(ctx, bk[0], bk[1], bf[0], bf[1], 5, U.sock);
    shoe(ctx, bf, pose.bl[0] + pose.bl[1], U, true);
    seg(ctx, sh[0] - 3, sh[1], be[0], be[1], 5.2, U.sleeveSh);
    seg(ctx, be[0], be[1], bh[0], bh[1], 4.8, U.sleeveSh);
    blob(ctx, bh[0], bh[1], 2.3, "#5a5560");
    // skirt
    const flare = 4 + (pose.flare || 0) * 0.45 + Math.abs(anim.vx || 0) * 0.6;
    const sk0 = [hip[0] + Math.sin(lean) * 4, hip[1] - Math.cos(lean) * 4];
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(sk0[0] - 7.5, sk0[1] - 1); ctx.lineTo(sk0[0] + 7.5, sk0[1] - 1);
    ctx.lineTo(hip[0] + 7 + flare * 0.7 - sway * 2, hip[1] + 12.5); ctx.lineTo(hip[0] - 7 - flare - sway * 2, hip[1] + 12.5); ctx.closePath();
    ctx.lineWidth = 2.6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = U.skirt; ctx.fill();
    ctx.strokeStyle = U.skirtSh; ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(sk0[0] + i * 3.5, sk0[1] + 1); ctx.lineTo(hip[0] + i * (5 + flare * 0.3) - sway, hip[1] + 11.5); ctx.stroke(); }
    // front leg
    seg(ctx, hip[0] + 2, hip[1], fk[0], fk[1], 5.6, U.sock);
    seg(ctx, fk[0], fk[1], ff[0], ff[1], 5.2, U.sock);
    shoe(ctx, ff, pose.fl[0] + pose.fl[1], U, false);
    // torso (jacket / cardigan)
    ctx.save();
    ctx.translate(hip[0], hip[1] - 3); ctx.rotate(lean);
    rr(ctx, -8.5, -16, 17, 18, 5, INK, 2.6);
    ctx.fillStyle = U.top; rrPath(ctx, -8.5, -16, 17, 18, 5); ctx.fill();
    ctx.fillStyle = U.topSh; ctx.fillRect(-8.5, -3, 17, 3);
    // collar + trim
    ctx.fillStyle = U.collar; ctx.beginPath(); ctx.moveTo(-4, -16); ctx.lineTo(4.5, -16); ctx.lineTo(0.5, -10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = U.trim; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-4, -15.5); ctx.lineTo(0.5, -9.5); ctx.lineTo(0.5, 1); ctx.stroke();
    // wire coil on the belt (robotics)
    ctx.strokeStyle = "#c98b3a"; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(-6, 0, 3, 2.4, 0, 0, 7); ctx.stroke();
    // school letter
    ctx.fillStyle = U.letterC; ctx.font = "bold 6px Arial"; ctx.textAlign = "center"; ctx.fillText(U.letter, 4.6, -5);
    ctx.restore();
    // seat armband on the back arm's shoulder + front arm
    seg(ctx, sh[0] + 3, sh[1], fe[0], fe[1], 5.6, U.sleeve);
    const ab = [lerp(sh[0] + 3, fe[0], 0.55), lerp(sh[1], fe[1], 0.55)];
    if (opts.seat !== undefined) { ctx.fillStyle = SEAT_COLORS[opts.seat % 8]; ctx.beginPath(); ctx.arc(ab[0], ab[1], 2.2, 0, 7); ctx.fill(); }
    const raised = fh[1] < neck[1] - 2;
    if (raised) { seg(ctx, fe[0], fe[1], fh[0], fh[1], 5, U.sleeve); blob(ctx, fh[0], fh[1], 2.4, "#6b6672"); }
    // head
    const tilt = (pose.head || 0) * D2R;
    ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(tilt);
    // back hair mass
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-1, -1, 15.6, 0, 7); ctx.fill();
    ctx.fillStyle = HAIR; ctx.beginPath(); ctx.arc(-1, -1, 14.3, 0, 7); ctx.fill();
    // face
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.ellipse(3.4, 2.4, 10.6, 10.2, 0, 0, 7); ctx.fill();
    // fringe: side-swept, recognizable silhouette
    ctx.fillStyle = HAIR; ctx.beginPath();
    ctx.moveTo(-12, -2); ctx.quadraticCurveTo(-8, -15, 4, -14.5); ctx.quadraticCurveTo(14, -13, 14.2, -3);
    ctx.quadraticCurveTo(10, -9, 3, -6.5); ctx.quadraticCurveTo(0, -3, -4, -4); ctx.quadraticCurveTo(-7, 0, -9, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = HAIR_HI; ctx.beginPath(); ctx.ellipse(-3, -10, 5, 1.6, -0.3, 0, 7); ctx.fill();
    // scrunchie
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-11.5, 5, 3.4, 0, 7); ctx.fill();
    ctx.fillStyle = SCRUNCH; ctx.beginPath(); ctx.arc(-11.5, 5, 2.4, 0, 7); ctx.fill();
    // ear
    ctx.fillStyle = SKIN_SH; ctx.beginPath(); ctx.arc(-3.5, 3, 2.2, 0, 7); ctx.fill();
    // expression
    faceDraw(ctx, pose.face || opts.expr || "", opts);
    ctx.restore();
    // front arm (in front of the head)
    if (!raised) {
      seg(ctx, fe[0], fe[1], fh[0], fh[1], 5, U.sleeve);
      blob(ctx, fh[0], fh[1], 2.5, "#6b6672");
      ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(fh[0] + 1.2, fh[1] - 0.4, 1.2, 0, 7); ctx.fill();
    }
    // held objects
    if (pose.hold === "trombone" && opts.hasTromb) drawTrombone(ctx, fh[0], fh[1] - 2, -1.2, false, 0.8);
    if (pose.hold === "leds") { for (let i = 0; i < 4; i++) ledPiece(ctx, fh[0] + (i % 2) * 3 - 1, fh[1] - 2 - (i >> 1) * 3, i, 0.8); }
    if (pose.snap === 2 && opts.fx !== false) { ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 1.4; for (let i = 0; i < 3; i++) { const a = -1.2 + i * 0.5; ctx.beginPath(); ctx.moveTo(fh[0] + Math.cos(a) * 5, fh[1] + Math.sin(a) * 5); ctx.lineTo(fh[0] + Math.cos(a) * 10, fh[1] + Math.sin(a) * 10); ctx.stroke(); } }
    ctx.restore();
    return { hand: [f.x + fh[0] * face, f.y + fh[1]], head: [f.x + hc[0] * face, f.y + hc[1]] };
  }
  function shoe(ctx, p, ang, U, back) {
    ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-(ang) * D2R * 0.4);
    rr(ctx, -2.5, -2.2, 8.5, 4.6, 2.2, INK, 2.4);
    ctx.fillStyle = back ? "#dcdce2" : U.shoe; rrPath(ctx, -2.5, -2.2, 8.5, 4.6, 2.2); ctx.fill();
    ctx.fillStyle = U.shoeTrim; ctx.fillRect(-1, 0.6, 6, 1.2);
    ctx.restore();
  }
  function faceDraw(ctx, kind, opts) {
    const ex = 7.6, ey = 2.2;
    ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    if (kind === "hurt") {
      ctx.beginPath(); ctx.moveTo(ex - 4.6, ey - 2); ctx.lineTo(ex - 2.4, ey); ctx.lineTo(ex - 4.6, ey + 1.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex + 3.6, ey - 2); ctx.lineTo(ex + 1.4, ey); ctx.lineTo(ex + 3.6, ey + 1.6); ctx.stroke();
      ctx.beginPath(); ctx.arc(ex - 0.5, ey + 6.6, 1.3, 0, 7); ctx.fill();
      return;
    }
    if (kind === "ko") {
      for (const dx of [-3.5, 2.6]) { ctx.beginPath(); ctx.moveTo(ex + dx - 1.4, ey - 1.4); ctx.lineTo(ex + dx + 1.4, ey + 1.4); ctx.moveTo(ex + dx + 1.4, ey - 1.4); ctx.lineTo(ex + dx - 1.4, ey + 1.4); ctx.stroke(); }
      return;
    }
    const blink = opts.blink;
    if (blink) { ctx.beginPath(); ctx.moveTo(ex - 5, ey + 0.5); ctx.lineTo(ex - 2.4, ey + 0.5); ctx.moveTo(ex + 1.4, ey + 0.5); ctx.lineTo(ex + 4, ey + 0.5); ctx.stroke(); }
    else {
      ctx.beginPath(); ctx.ellipse(ex - 3.6, ey, 1.25, 1.9, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(ex + 2.8, ey, 1.25, 1.9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillRect(ex - 3.4, ey - 1.3, 0.8, 0.8); ctx.fillRect(ex + 3, ey - 1.3, 0.8, 0.8);
    }
    // brows: determined by default, level when focused
    ctx.strokeStyle = HAIR; ctx.lineWidth = 1;
    const tilt = kind === "focus" ? 0 : 0.7;
    ctx.beginPath(); ctx.moveTo(ex - 5.2, ey - 3.8 - tilt); ctx.lineTo(ex - 2.2, ey - 3.6 + tilt); ctx.moveTo(ex + 1.2, ey - 3.6 + tilt); ctx.lineTo(ex + 4.2, ey - 3.8 - tilt); ctx.stroke();
    ctx.fillStyle = "rgba(240,120,120,.38)"; ctx.beginPath(); ctx.ellipse(ex - 5, ey + 3.6, 1.7, 1, 0, 0, 7); ctx.ellipse(ex + 4.6, ey + 3.6, 1.5, 1, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(ex - 1.6, ey + 5.6); ctx.lineTo(ex + 0.6, ey + 5.4); ctx.stroke();
  }
  function rrPath(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function rr(ctx, x, y, w, h, r, col, lw) { rrPath(ctx, x, y, w, h, r); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); }

  // ---- Canary's tools (original art; scale matches gameplay hitboxes)
  function drawTrombone(ctx, x, y, ang, ext, s = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
    const brass = "#e8b54a", brassD = "#a8772a", slideL = ext ? 64 : 28;
    ctx.lineCap = "round";
    // slide (outer U)
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(slideL, -3); ctx.moveTo(-6, 3); ctx.lineTo(slideL, 3); ctx.stroke();
    ctx.strokeStyle = brass; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(slideL, -3); ctx.moveTo(-6, 3); ctx.lineTo(slideL, 3); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(slideL, 0, 3, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.strokeStyle = brass; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(slideL, 0, 3, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    // bell section
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-30, -3); ctx.arc(-30, 2, 5, -Math.PI / 2, Math.PI / 2, true); ctx.lineTo(-4, 7); ctx.stroke();
    ctx.strokeStyle = brassD; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-30, -3); ctx.arc(-30, 2, 5, -Math.PI / 2, Math.PI / 2, true); ctx.lineTo(-4, 7); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-4, 1); ctx.lineTo(10, -4); ctx.lineTo(10, 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = brass; ctx.beginPath(); ctx.moveTo(-3, 3); ctx.lineTo(8.6, -2); ctx.lineTo(8.6, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff3c4"; ctx.fillRect(2, 2, 4, 1.2);
    ctx.restore();
  }
  const LEDC = { amber: ["#ffb347", "#8a4b12"], white: ["#f4f6ff", "#6f7591"], red: ["#ff5d5d", "#7a1f1f"], green: ["#7cf29b", "#2c6b3d"] };
  function ledPiece(ctx, x, y, variant, s = 1, ang = 0, glow = 0) {
    const c = typeof variant === "number" ? Object.values(LEDC)[variant % 4] : LEDC[variant] || LEDC.amber;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
    if (glow) { ctx.fillStyle = c[0]; ctx.globalAlpha *= 0.25; ctx.beginPath(); ctx.arc(0, -1, 6, 0, 7); ctx.fill(); ctx.globalAlpha /= 0.25; }
    // broken 5mm LED: domed lens with a cracked edge and two bent legs
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-3.6, 1.5); ctx.lineTo(-3.6, -1.4); ctx.arc(0, -1.4, 3.6, Math.PI, 0); ctx.lineTo(3.6, 1.5); ctx.lineTo(1.2, 0.2); ctx.lineTo(-0.6, 1.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c[0]; ctx.beginPath(); ctx.moveTo(-2.4, 0.8); ctx.lineTo(-2.4, -1.4); ctx.arc(0, -1.4, 2.4, Math.PI, 0); ctx.lineTo(2.4, 0.8); ctx.lineTo(1, -0.2); ctx.lineTo(-0.5, 0.9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fillRect(-1.4, -3, 1, 1.6);
    ctx.strokeStyle = "#9aa0a8"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-1, 1.5); ctx.lineTo(-1.4, 4.4); ctx.moveTo(1, 1.5); ctx.lineTo(1.8, 3.6); ctx.lineTo(2.8, 4.2); ctx.stroke();
    ctx.restore();
  }
  FT.Char = { draw, poseFor, POSES, ATK, UNIFORMS, SEAT_COLORS, drawTrombone, ledPiece, INK, HAIR, SCRUNCH };
})(globalThis);
