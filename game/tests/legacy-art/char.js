/* Canary — code-authored 2D rig. Poses are authored keyframes (degrees; 0 = limb pointing
   straight down, positive = rotated toward the facing direction). Every pose is tied to
   simulation frames, so what you see is the move's real timing. */
(function (g) {
  "use strict";
  const FT = g.FT, { clamp, lerp } = FT.util;
  const D2R = Math.PI / 180;
  const INK = "#221c26";
  // Canary (creator direction): blonde twin tails with ribbon bows, big blue eyes, a playful grin.
  const LINE = "#4a2f3a"; // soft plum-brown line for the character (environment keeps its own ink)
  const SKIN = "#ffe0cc", SKIN_SH = "#f2bfa5", HAIR = "#ffd766", HAIR_SH = "#e8a93e", HAIR_HI = "#fff6cc", SCRUNCH = "#f4c430";
  const EYE = "#3d8ff0", EYE_D = "#1f4fae", EYE_L = "#8fdcff";
  const UNIFORMS = [
    { // Northfield Academy — navy cardigan, white shirt, ice-blue bow, navy pleated skirt
      cardigan: true, top: "#2c4478", topSh: "#22375f", trim: "#bcd6ee", skirt: "#27406e", skirtSh: "#1c2f55", stripe: "#bcd6ee",
      shoeTrim: "#2c4478", letter: "N", letterC: "#d9e4f2", sleeve: "#2c4478", sleeveSh: "#22375f", ribbon: "#6cc8ff", ribbonSh: "#3f97cf"
    },
    { // Suncrest High — orange varsity jacket, burgundy sleeves, gold letter, burgundy skirt
      cardigan: false, top: "#f08a3c", topSh: "#d26f24", trim: "#ffd36b", skirt: "#86283c", skirtSh: "#6a1d2f", stripe: "#ffc94a",
      shoeTrim: "#e2772d", letter: "S", letterC: "#ffd36b", sleeve: "#8e2a40", sleeveSh: "#6e1f31", ribbon: "#ff5f7e", ribbonSh: "#c93e5b"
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
    led1: P(-10, 5, -4, [10, 40], [-42, 12], [-24, -8], [26, -24], 4, { hold: "leds" }),
    led2: P(12, 0, -8, [-38, 20], [132, 12], [-30, 0], [38, -18], 6),
    lasso1: P(-6, 0, -16, [-20, 40], [150, 60], [-14, 4], [14, -8], 6),
    lasso2: P(-10, -2, -24, [-40, 30], [160, 0], [-10, -20], [30, -40], 10),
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
  ATK.cross=ATK.jab;
  ATK.closeelbow=ATK.elbow;
  ATK.snapkick=ATK.shin;
  ATK.driveknee=ATK.hopknee;
  ATK.risepalm=ATK.launcher;
  ATK.pivothook=ATK.elbow;
  ATK.thrustkick=ATK.roundhouse;
  ATK.aircross=ATK.jab;
  ATK.airsnap=ATK.airkick;
  ATK.airelbow=ATK.elbow;
  ATK.scissorlift=ATK.airup;
  ATK.airbackfist=ATK.jab;
  ATK.axekick=ATK.heeldrop;
  const blendP = (a, b, t) => {
    const r = {};
    for (const k of ["lean", "bob", "head", "flare"]) r[k] = lerp(a[k] || 0, b[k] || 0, t);
    for (const k of ["ba", "fa", "bl", "fl"]) r[k] = [lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t)];
    for (const k in b) if (!(k in r)) r[k] = t < 0.5 && k in a ? a[k] : b[k];
    for (const k in a) if (!(k in r) && t < 0.5) r[k] = a[k];
    return r;
  };
  const ease = t => t * t * (3 - 2 * t);

  function modernPose(f, t, anim) {
    const m=FT.fighters[f.char]?.moves[f.move];
    const use=f.state==="attack"&&(m?.autoOnly||f.chain?.some(x=>x.startsWith("throw"))) || ["netted","slide","wallslide","ledge","mantle","vault","landroll"].includes(f.state);
    if(!use||!FT.CanaryAnim)return null;
    const sample=m?.autoOnly&&f.state==="attack"&&f.sf>=m.s&&f.sf<m.s+m.a?{...f,sf:m.s}:f;
    const c=FT.CanaryAnim.celFor(sample,{t,anim}), k=c.pose;
    return P(k.lean||0,30-(k.y||19)*1.5,k.head||0,k.fa,k.na,k.fl,k.nl,k.flare||0,{face:k.face,smear:typeof k.smear==="string"?k.smear:undefined});
  }
  // Choose the authored pose for a fighter's current state.
  function poseFor(f, t, anim) {
    const st = f.state, sf = f.sf;
    const prof = FT.fighters[f.char];
    const spd = Math.abs(f.vx);
    const modern=modernPose(f,t,anim); if(modern)return modern;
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
      case "counter": return POSES.counter;
      case "stopcast": return sf < 1 ? POSES.stopwind : POSES.stopSnap;
      case "stopwind": return sf < FT.fighters.canary.stop.wind - 3 ? POSES.stopwind : POSES.stopSnap;
      case "toss": return sf < 13 ? POSES.toss1 : POSES.toss2;
      case "led": return sf < 8 ? POSES.led1 : POSES.led2;
      case "lasso": {
        return sf < FT.fighters.canary.specials.net.s ? POSES.lasso1 : POSES.lasso2;
      }
    }
    return POSES.idle;
  }

  // Joint helpers (local space: feet at 0,0; +x forward)
  const limb = (x, y, a, len) => [x + Math.sin(a * D2R) * len, y + Math.cos(a * D2R) * len];
  // Soft outlined limb: a warm line under a coloured line.
  function seg(ctx, x0, y0, x1, y1, w, col) {
    ctx.strokeStyle = LINE; ctx.lineWidth = w + 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  function dot(ctx, x, y, r, col) {
    ctx.fillStyle = LINE; ctx.beginPath(); ctx.arc(x, y, r + 1, 0, 7); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  function hand(ctx, p) { dot(ctx, p[0], p[1], 2.5, SKIN); ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.arc(p[0] + 0.7, p[1] - 0.8, 0.8, 0, 7); ctx.fill(); }
  function fillLine(ctx, col, lw = 1.8) { ctx.lineWidth = lw; ctx.strokeStyle = LINE; ctx.stroke(); ctx.fillStyle = col; ctx.fill(); }

  /* Draw Canary at (x, y) feet position, facing `face`.
     opts: { uniform, seat, t, anim (per-fighter animation memory), alpha, fx } */
  function draw(ctx, f, opts) {
    const U = UNIFORMS[opts.uniform ?? f.uniform ?? f.team] || UNIFORMS[0];
    const pose = opts.pose || poseFor(f, opts.t, opts.anim || {});
    const face = f.face || 1;
    let spinA = 0;
    if (pose.spin) spinA = (opts.t * 18) % (Math.PI * 2);
    const sq = opts.squash || 0;
    const hipY = -21 + (pose.bob || 0) * 0.95;
    const lean = (pose.lean || 0) * D2R;
    const torso = 15;
    const hip = [0, hipY];
    const neck = [hip[0] + Math.sin(lean) * torso, hip[1] - Math.cos(lean) * torso];
    const sh = [neck[0] - Math.sin(lean) * 2, neck[1] + 3];
    const legLen = 10.5, armLen = 8.5;
    const bk = limb(hip[0] - 2, hip[1], pose.bl[0], legLen), bf = limb(bk[0], bk[1], pose.bl[0] + pose.bl[1], legLen);
    const fk = limb(hip[0] + 2, hip[1], pose.fl[0], legLen), ff = limb(fk[0], fk[1], pose.fl[0] + pose.fl[1], legLen);
    const be = limb(sh[0] - 2.5, sh[1], pose.ba[0], armLen), bh = limb(be[0], be[1], pose.ba[0] + pose.ba[1], armLen);
    const fe = limb(sh[0] + 2.5, sh[1], pose.fa[0], armLen), fh = limb(fe[0], fe[1], pose.fa[0] + pose.fa[1], armLen);
    const anim = opts.anim || {};
    // motion trail: the striking hand/foot leaves a tapered ribbon (drawn in world space)
    if (opts.fx !== false && opts.anim) {
      const A = opts.anim; A.trail = A.trail || [];
      let tip = null;
      if (pose.smear === "leg") tip = ff; else if (pose.smear === "arm" || pose.smear === "arc") tip = pose.smear === "arc" && pose.fl[0] > 120 ? ff : fh; else if (pose.smear === "body") tip = sh;
      if (tip && !f.frozen) A.trail.push({ x: f.x + tip[0] * face, y: f.y + tip[1], k: 1 });
      for (const p of A.trail) if (!f.frozen) p.k -= tip ? 0.16 : 0.34;
      A.trail = A.trail.filter(p => p.k > 0).slice(-7);
      if (A.trail.length > 1) drawTrail(ctx, A.trail, opts.smearColor || "#fff1c2", opts.alpha);
    }
    ctx.save();
    ctx.translate(Math.round(f.x * 2) / 2, Math.round(f.y * 2) / 2);
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    ctx.scale(face, 1);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (pose.lying) ctx.translate(0, -6);
    if (spinA) { ctx.translate(0, -34); ctx.rotate(spinA); ctx.translate(0, 34); }
    if (sq) ctx.scale(1 + sq * 0.12, 1 - sq * 0.12);
    // head frame + twin tails (spring-lagged by the renderer)
    const tilt = (pose.head || 0) * D2R;
    const hc = [neck[0] + 1.5 + Math.sin(tilt) * 2, neck[1] - 14];
    const toHead = (dx, dy) => [hc[0] + Math.cos(tilt) * dx - Math.sin(tilt) * dy, hc[1] + Math.sin(tilt) * dx + Math.cos(tilt) * dy];
    const sway = clamp(anim.hairX || 0, -1.3, 1.3), lift = clamp(anim.hairY || 0, -1, 1), wob = Math.sin((opts.t || 0) * 2.6) * 0.35;
    twinTail(ctx, toHead(-6, -14), sway + 1.6, lift + 0.1, wob + 0.4, 0.95, U, true);
    // back arm
    seg(ctx, sh[0] - 2.5, sh[1], be[0], be[1], 4.8, U.sleeveSh);
    seg(ctx, be[0], be[1], bh[0], bh[1], 4.4, U.sleeveSh);
    dot(ctx, bh[0], bh[1], 2.3, SKIN_SH);
    // legs: short skin thigh under the skirt, white knee socks, rounded sneakers
    const leg = (k, f2, a, back) => {
      seg(ctx, hip[0] + (back ? -2 : 2), hip[1], k[0], k[1], 4.6, back ? SKIN_SH : SKIN);
      seg(ctx, k[0], k[1], f2[0], f2[1], 4.4, back ? "#dcdde6" : "#ffffff");
      ctx.strokeStyle = back ? U.skirtSh : U.trim; ctx.lineWidth = 1.2; const sx = lerp(k[0], f2[0], 0.12), sy = lerp(k[1], f2[1], 0.12);
      const ang = Math.atan2(f2[1] - k[1], f2[0] - k[0]) + Math.PI / 2; ctx.beginPath(); ctx.moveTo(sx - Math.cos(ang) * 2.3, sy - Math.sin(ang) * 2.3); ctx.lineTo(sx + Math.cos(ang) * 2.3, sy + Math.sin(ang) * 2.3); ctx.stroke();
      shoe(ctx, f2, a, U, back);
    };
    leg(bk, bf, pose.bl[0] + pose.bl[1], true);
    const highKick = pose.fl[0] > 45;
    if (!highKick) leg(fk, ff, pose.fl[0] + pose.fl[1], false);
    // skirt: a soft bell with pleats and a stripe near the hem
    const flare = 3.5 + (pose.flare || 0) * 0.4 + Math.abs(anim.vx || 0) * 0.5;
    const sk0 = [hip[0] + Math.sin(lean) * 4, hip[1] - Math.cos(lean) * 4];
    const hemY = hip[1] + 9.5, swy = sway * 1.6;
    const L = [hip[0] - 7.5 - flare - swy, hemY], R = [hip[0] + 7 + flare * 0.7 - swy, hemY];
    ctx.beginPath();
    ctx.moveTo(sk0[0] - 7, sk0[1]);
    ctx.quadraticCurveTo(L[0] + 1, (sk0[1] + hemY) / 2, L[0], L[1]);
    const n = 5;
    for (let i = 1; i <= n; i++) { const x0 = lerp(L[0], R[0], (i - 1) / n), x1 = lerp(L[0], R[0], i / n); ctx.quadraticCurveTo((x0 + x1) / 2, hemY + 2.2, x1, hemY); }
    ctx.quadraticCurveTo(R[0] - 1, (sk0[1] + hemY) / 2, sk0[0] + 7, sk0[1]);
    ctx.closePath(); fillLine(ctx, U.skirt);
    ctx.save(); ctx.clip();
    ctx.strokeStyle = U.skirtSh; ctx.lineWidth = 1;
    for (let i = 1; i < n; i++) { const x = lerp(L[0], R[0], i / n); ctx.beginPath(); ctx.moveTo(lerp(sk0[0] - 6, sk0[0] + 6, i / n), sk0[1] + 1); ctx.lineTo(x, hemY + 2); ctx.stroke(); }
    ctx.strokeStyle = U.stripe; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(L[0] - 2, hemY - 2.2); ctx.lineTo(R[0] + 2, hemY - 2.2); ctx.stroke();
    ctx.restore();
    if (highKick) leg(fk, ff, pose.fl[0] + pose.fl[1], false);
    // torso
    ctx.save();
    ctx.translate(hip[0], hip[1] - 3); ctx.rotate(lean);
    ctx.beginPath(); ctx.moveTo(-6.5, -13.5); ctx.quadraticCurveTo(0, -15.5, 6.5, -13.5); ctx.quadraticCurveTo(8.2, -5, 7.4, 1.8); ctx.quadraticCurveTo(0, 3.2, -7.4, 1.8); ctx.quadraticCurveTo(-8.2, -5, -6.5, -13.5); ctx.closePath();
    fillLine(ctx, U.top);
    ctx.save(); ctx.clip(); ctx.fillStyle = U.topSh; ctx.fillRect(-9, -1.2, 18, 5); ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(-6, -13, 3, 12); ctx.restore();
    if (U.cardigan) {
      // cardigan front, white shirt, little ribbon tie
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(-2.6, -14); ctx.lineTo(3.4, -14); ctx.lineTo(0.4, -5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = U.trim; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-2.6, -13.6); ctx.lineTo(0.4, -5); ctx.lineTo(0.4, 1.6); ctx.stroke();
      ctx.fillStyle = "#e9eef6"; for (const by of [-2.5, 0.5]) { ctx.beginPath(); ctx.arc(1.8, by, 0.7, 0, 7); ctx.fill(); }
    } else {
      // varsity jacket: knit collar stripes, snaps, chenille letter
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(-2.2, -14); ctx.lineTo(3, -14); ctx.lineTo(0.4, -8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = U.sleeve; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-3.2, -13.8); ctx.lineTo(0.4, -7); ctx.lineTo(4, -13.8); ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 0.6; ctx.stroke();
      ctx.fillStyle = "#f6f1e7"; for (const by of [-5, -1.5]) { ctx.beginPath(); ctx.arc(0.6, by, 0.6, 0, 7); ctx.fill(); }
      ctx.fillStyle = U.letterC; ctx.font = "900 6.5px Arial Black, Arial"; ctx.textAlign = "center"; ctx.fillText(U.letter, 4.4, -4.4);
    }
    // bow at the collar (both schools; colour matches the hair ribbons)
    ctx.fillStyle = LINE; ctx.beginPath(); ctx.ellipse(-1.2, -13.6, 2.6, 1.8, 0.35, 0, 7); ctx.ellipse(2.6, -13.6, 2.6, 1.8, -0.35, 0, 7); ctx.fill();
    ctx.fillStyle = U.ribbon; ctx.beginPath(); ctx.ellipse(-1.2, -13.6, 1.8, 1.1, 0.35, 0, 7); ctx.ellipse(2.6, -13.6, 1.8, 1.1, -0.35, 0, 7); ctx.fill();
    // a little copper wire loop clipped at the hip (robotics club)
    ctx.strokeStyle = "#d39545"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(-5.6, 1.2, 1.4, 1.2, 0, 0, 7); ctx.stroke();
    ctx.restore();
    // front upper arm (seat armband dot)
    seg(ctx, sh[0] + 2.5, sh[1], fe[0], fe[1], 5, U.sleeve);
    if (opts.seat !== undefined) { // seat colour as a thin armband across the sleeve
      const a0 = [lerp(sh[0] + 2.5, fe[0], 0.62), lerp(sh[1], fe[1], 0.62)], an = Math.atan2(fe[1] - sh[1], fe[0] - sh[0] - 2.5) + Math.PI / 2;
      ctx.strokeStyle = SEAT_COLORS[opts.seat % 8]; ctx.lineWidth = 1.5; ctx.lineCap = "butt"; ctx.beginPath(); ctx.moveTo(a0[0] - Math.cos(an) * 2.5, a0[1] - Math.sin(an) * 2.5); ctx.lineTo(a0[0] + Math.cos(an) * 2.5, a0[1] + Math.sin(an) * 2.5); ctx.stroke(); ctx.lineCap = "round";
    }
    const raised = fh[1] < neck[1] - 2;
    if (raised) { seg(ctx, fe[0], fe[1], fh[0], fh[1], 4.6, U.sleeve); hand(ctx, fh); }
    // head
    ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(tilt);
    drawHead(ctx, pose.face || opts.expr || "", opts, U);
    ctx.restore();
    twinTail(ctx, toHead(-13.5, -8), sway + 0.35, lift, wob, 1, U, false);
    // front forearm and hand
    if (!raised) { seg(ctx, fe[0], fe[1], fh[0], fh[1], 4.6, U.sleeve); ctx.strokeStyle = U.trim; ctx.lineWidth = 1.1; const cx = lerp(fe[0], fh[0], 0.78), cy = lerp(fe[1], fh[1], 0.78); ctx.beginPath(); ctx.arc(cx, cy, 2.3, 0, 7); ctx.stroke(); hand(ctx, fh); }
    // held objects
    if (pose.hold === "trombone" && opts.hasTromb) drawTrombone(ctx, fh[0], fh[1] - 2, -1.2, false, 0.8);
    if (pose.hold === "leds") { for (let i = 0; i < 4; i++) ledPiece(ctx, fh[0] + (i % 2) * 3 - 1, fh[1] - 2 - (i >> 1) * 3, i, 0.8); }
    if (pose.snap === 2 && opts.fx !== false) { ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 1.4; for (let i = 0; i < 3; i++) { const a = -1.2 + i * 0.5; ctx.beginPath(); ctx.moveTo(fh[0] + Math.cos(a) * 5, fh[1] + Math.sin(a) * 5); ctx.lineTo(fh[0] + Math.cos(a) * 10, fh[1] + Math.sin(a) * 10); ctx.stroke(); } }
    ctx.restore();
    return { hand: [f.x + fh[0] * face, f.y + fh[1]], head: [f.x + hc[0] * face, f.y + hc[1]] };
  }
  // Head in head-local space (facing right, centre 0,0): big round face, fluffy blonde hair, ahoge.
  function drawHead(ctx, kind, opts, U) {
    // back hair volume
    ctx.beginPath(); ctx.ellipse(-1.5, -1, 16.6, 16, 0, 0, 7); fillLine(ctx, HAIR_SH, 2);
    ctx.fillStyle = HAIR; ctx.beginPath(); ctx.ellipse(-2, -2.6, 15, 14, 0, 0, 7); ctx.fill();
    // face
    ctx.beginPath(); ctx.moveTo(-6.5, -3); ctx.bezierCurveTo(-7.5, 9, -1, 15, 5, 14.6); ctx.bezierCurveTo(12, 14.2, 16.6, 8.5, 16.2, 1); ctx.bezierCurveTo(16, -6, 10, -10, 4, -10); ctx.bezierCurveTo(-2, -10, -6, -7, -6.5, -3); ctx.closePath();
    fillLine(ctx, SKIN, 1.6);
    faceDraw(ctx, kind, opts);
    // bangs: soft rounded locks, a side lock framing the cheek, and an ahoge on top
    ctx.beginPath();
    ctx.moveTo(-9, 2); ctx.bezierCurveTo(-10, -12, 0, -18, 8, -16); ctx.bezierCurveTo(14, -14.5, 17.5, -9, 17, -1.5);
    ctx.quadraticCurveTo(15.6, -4.6, 14.4, -2.8); ctx.quadraticCurveTo(13.6, -7.4, 10.6, -4); ctx.quadraticCurveTo(9.4, -9, 6.6, -4.6);
    ctx.quadraticCurveTo(5.2, -9.4, 2.4, -5.2); ctx.quadraticCurveTo(1, -8.6, -1.8, -4.8); ctx.quadraticCurveTo(-3.6, 0, -5.2, 7.5);
    ctx.quadraticCurveTo(-7.4, 5.4, -9, 2); ctx.closePath();
    fillLine(ctx, HAIR, 1.6);
    // side lock in front of the cheek
    ctx.beginPath(); ctx.moveTo(15.4, -5); ctx.quadraticCurveTo(18.4, 3, 15.2, 11.5); ctx.quadraticCurveTo(14.2, 12.6, 13.6, 11); ctx.quadraticCurveTo(15, 4, 13.2, -2.6); ctx.closePath(); fillLine(ctx, HAIR, 1.4);
    // shine band
    ctx.strokeStyle = HAIR_HI; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(2, 2, 14, -2.55, -1.75); ctx.stroke();
    ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(2, 2, 14, -1.6, -1.25); ctx.stroke();
    // strand lines
    ctx.strokeStyle = HAIR_SH; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(4, -14); ctx.quadraticCurveTo(3, -9, 2.4, -5.6); ctx.moveTo(10, -13); ctx.quadraticCurveTo(10.8, -8, 10.6, -4.4); ctx.stroke();
    // ahoge: one mischievous strand that never stays down
    const w = Math.sin((opts.t || 0) * 4) * 0.8;
    ctx.beginPath(); ctx.moveTo(2, -16.4); ctx.quadraticCurveTo(-1 + w, -24, 5 + w, -25); ctx.quadraticCurveTo(2 + w, -22, 4.6, -16.6); ctx.closePath(); fillLine(ctx, HAIR, 1.3);
  }
  // A fluffy blonde twin tail: centreline curve with a width profile, curled tip, big ribbon bow.
  function twinTail(ctx, root, sway, lift, wob, s, U, far) {
    const [x, y] = root, len = 32 * s;
    const c1 = [x - 8 - sway * 5, y + len * 0.4 - lift * 5];
    const tip = [x - 5 - sway * 10 + wob * 2, y + len - lift * 10];
    const P = t => { const u = 1 - t; return [u * u * x + 2 * u * t * c1[0] + t * t * tip[0], u * u * y + 2 * u * t * c1[1] + t * t * tip[1]]; };
    const W = t => (2 + 3.8 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.1)) * (1 - t * 0.3)) * s;
    const left = [], right = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, p = P(t), q = P(Math.min(1, t + 0.02)), r = P(Math.max(0, t - 0.02));
      let dx = q[0] - r[0], dy = q[1] - r[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const wv = W(t); left.push([p[0] - dy * wv, p[1] + dx * wv]); right.push([p[0] + dy * wv, p[1] - dx * wv]);
    }
    // the tip curls back toward the body
    const end = P(1), curl = [end[0] + 4.5 * s, end[1] - 1.5 * s];
    ctx.beginPath(); ctx.moveTo(left[0][0], left[0][1]);
    for (const p of left) ctx.lineTo(p[0], p[1]);
    ctx.quadraticCurveTo(end[0] - 1, end[1] + 4 * s, curl[0], curl[1]);
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath(); fillLine(ctx, far ? HAIR_SH : HAIR, 1.8);
    if (!far) {
      ctx.strokeStyle = HAIR_HI; ctx.lineWidth = 1.3; ctx.beginPath(); const a = P(0.15), b = P(0.45), c = P(0.75); ctx.moveTo(a[0] - 1.5, a[1]); ctx.quadraticCurveTo(b[0] - 2.4, b[1], c[0] - 1.6, c[1]); ctx.stroke();
      ctx.strokeStyle = HAIR_SH; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(a[0] + 1.6, a[1] + 2); ctx.quadraticCurveTo(b[0] + 2, b[1], c[0] + 1.4, c[1] + 1); ctx.stroke();
    }
    // ribbon bow: two loops and two tails
    const col = far ? U.ribbonSh : U.ribbon;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.25);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-2.5, 6); ctx.lineTo(-0.6, 5.2); ctx.lineTo(0.6, 7); ctx.lineTo(1.4, 0.5); fillLine(ctx, col, 1.3);
    for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(sgn * 4, -5, sgn * 7.5, -2, sgn * 6.4, 2); ctx.bezierCurveTo(sgn * 5.2, 4, sgn * 2, 2.5, 0, 0); ctx.closePath(); fillLine(ctx, col, 1.4); }
    ctx.beginPath(); ctx.arc(0, 0.2, 1.7, 0, 7); fillLine(ctx, col, 1.2);
    ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.ellipse(-4.4, -1.6, 1.3, 0.7, -0.5, 0, 7); ctx.fill();
    ctx.restore();
  }
  // tapered ribbon through recent tip positions, bright core over a coloured edge
  function drawTrail(ctx, pts, col, alpha = 1) {
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], k = b.k;
      ctx.globalAlpha = alpha * Math.max(0, k) * 0.75; ctx.strokeStyle = col; ctx.lineWidth = 2 + 9 * k * (i / pts.length);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.globalAlpha = alpha * Math.max(0, k); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1 + 3.5 * k * (i / pts.length);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();
  }
  function shoe(ctx, p, ang, U, back) {
    ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-(ang) * D2R * 0.4);
    ctx.beginPath(); ctx.moveTo(-2.6, 1.8); ctx.lineTo(-2.6, -1); ctx.quadraticCurveTo(-2.4, -2.8, 0.5, -2.6); ctx.quadraticCurveTo(5.6, -2, 6.4, 0.6); ctx.quadraticCurveTo(6.4, 2.2, 4.6, 2.2); ctx.closePath();
    fillLine(ctx, back ? "#dcdce4" : "#ffffff", 1.6);
    ctx.fillStyle = U.shoeTrim; ctx.fillRect(-2.4, 1, 8.6, 1.3);
    ctx.restore();
  }
  // Face: big sparkly blue eyes, cat smile with a tiny fang, one cocked brow (playful, not smug).
  function faceDraw(ctx, kind, opts) {
    const E = [[11.2, 3.4, 2.7, 3.7], [4.4, 3.2, 2.2, 3.5]]; // near eye, far eye: cx, cy, rx, ry
    ctx.lineCap = "round";
    // blush with tiny hatch marks
    ctx.fillStyle = "rgba(255,120,140,.32)";
    ctx.beginPath(); ctx.ellipse(13.4, 8.6, 2.6, 1.4, 0, 0, 7); ctx.ellipse(2, 8.4, 2.2, 1.3, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(230,90,110,.45)"; ctx.lineWidth = 0.55;
    for (const bx of [12.4, 13.6, 14.8]) { ctx.beginPath(); ctx.moveTo(bx, 8); ctx.lineTo(bx - 0.6, 9.2); ctx.stroke(); }
    if (kind === "hurt") {
      ctx.strokeStyle = LINE; ctx.lineWidth = 1.2;
      for (const [cx, cy] of E) { ctx.beginPath(); ctx.moveTo(cx - 2.2, cy - 2); ctx.lineTo(cx + 1.4, cy); ctx.lineTo(cx - 2.2, cy + 2); ctx.stroke(); }
      ctx.fillStyle = LINE; ctx.beginPath(); ctx.ellipse(8.4, 10.6, 1.4, 1.7, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#ff8fa0"; ctx.beginPath(); ctx.ellipse(8.4, 11.3, 0.9, 0.7, 0, 0, 7); ctx.fill();
      return;
    }
    if (kind === "ko") {
      ctx.strokeStyle = LINE; ctx.lineWidth = 1.1;
      for (const [cx, cy] of E) { ctx.beginPath(); ctx.moveTo(cx - 1.8, cy - 1.8); ctx.lineTo(cx + 1.8, cy + 1.8); ctx.moveTo(cx + 1.8, cy - 1.8); ctx.lineTo(cx - 1.8, cy + 1.8); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(6.8, 11); ctx.quadraticCurveTo(8.4, 9.8, 10, 11); ctx.stroke();
      return;
    }
    const closed = opts.blink ? (opts.wink ? [true, false] : [true, true]) : [false, false];
    E.forEach(([cx, cy, rx, ry], i) => {
      if (closed[i]) {
        ctx.strokeStyle = LINE; ctx.lineWidth = 1.3; ctx.beginPath();
        if (opts.wink) { ctx.moveTo(cx - rx, cy + 1); ctx.quadraticCurveTo(cx, cy - 2.2, cx + rx, cy + 1); } // happy ^ wink
        else { ctx.moveTo(cx - rx, cy + 0.5); ctx.quadraticCurveTo(cx, cy + 2.2, cx + rx, cy + 0.5); }
        ctx.stroke(); return;
      }
      {
        ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(cx, cy, rx + 0.4, ry + 0.2, 0, 0, 7); ctx.fill();
        const gr = ctx.createLinearGradient(0, cy - ry, 0, cy + ry); gr.addColorStop(0, EYE_D); gr.addColorStop(0.55, EYE); gr.addColorStop(1, EYE_L);
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx + 0.3, cy + 0.2, rx, ry, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#16305e"; ctx.beginPath(); ctx.ellipse(cx + 0.4, cy + 0.2, rx * 0.46, ry * 0.52, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(cx + 1, cy - 1.4, rx * 0.42, ry * 0.3, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(cx - 0.9, cy + 1.8, 0.55, 0, 7); ctx.fill();
        // upper lash line with a small flick at the outer corner
        ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - rx - 0.6, cy - ry + 1.2); ctx.quadraticCurveTo(cx, cy - ry - 1.4, cx + rx + 0.6, cy - ry + 0.6); ctx.lineTo(cx + rx + 1.8, cy - ry - 0.6); ctx.stroke();
      }
    });
    // brows: the near one cocked up for mischief; level when focused
    ctx.strokeStyle = HAIR_SH; ctx.lineWidth = 0.95;
    if (kind === "focus") { ctx.beginPath(); ctx.moveTo(9, -2.6); ctx.lineTo(13.4, -2.4); ctx.moveTo(2.6, -2.4); ctx.lineTo(5.8, -2.5); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(9, -2.4); ctx.quadraticCurveTo(11.4, -4.6, 13.8, -3.4); ctx.moveTo(2.6, -1.8); ctx.lineTo(5.8, -2); ctx.stroke(); }
    // mouth
    ctx.strokeStyle = LINE; ctx.lineWidth = 0.95;
    if (kind === "focus") { ctx.beginPath(); ctx.moveTo(7.2, 10.2); ctx.lineTo(9.6, 10); ctx.stroke(); return; }
    // cat smile ":3" tilted into a grin, little fang on the near side
    ctx.beginPath(); ctx.moveTo(5.6, 9.4); ctx.quadraticCurveTo(6.6, 11, 7.9, 9.9); ctx.quadraticCurveTo(9.2, 11.2, 10.6, 9.2); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(8.8, 10.3); ctx.lineTo(9.9, 10); ctx.lineTo(9.5, 11.6); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 0.5; ctx.stroke();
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
  FT.Char = { draw, poseFor, POSES, ATK, UNIFORMS, SEAT_COLORS, drawTrombone, ledPiece, INK, HAIR, SCRUNCH, EYE };
})(globalThis);
