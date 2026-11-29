/* Canary — "minimal" style experiment: slim pose-driven figure, flat colours, streaming blonde
   twin tails, dot eyes, sharp crescent smears. Same rig and authored poses as char.js. */
(function (g) {
  "use strict";
  const FT = g.FT, { clamp, lerp } = FT.util;
  const D2R = Math.PI / 180;
  const SKIN = "#ffe3cf", HAIR = "#ffd54a", HAIR_D = "#e6a92e", EYE = "#2f8cff", DARK = "#24202b";
  const PAL = [
    { body: "#2b4377", bodyD: "#1c2d52", skirt: "#22386a", accent: "#7fd0ff", bow: "#7fd0ff" },
    { body: "#d8692a", bodyD: "#8a2a3e", skirt: "#86283c", accent: "#ffc94a", bow: "#ff5f7e" }
  ];
  const limb = (x, y, a, len) => [x + Math.sin(a * D2R) * len, y + Math.cos(a * D2R) * len];
  function line(ctx, a, b, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  function poly(ctx, pts, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); ctx.closePath(); ctx.fill(); }

  // A streaming twin tail: a tapered ribbon whose tail trails behind and swings with motion.
  function tail(ctx, root, sway, lift, wob, len, col) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      pts.push([root[0] - t * (4 + sway * 9 + Math.max(0, sway) * 6) - Math.sin(t * 3 + wob) * 1.5 * t,
                root[1] + t * len * (1 - Math.max(0, -lift) * 0.3) - lift * 9 * t * t]);
    }
    const L = [], R = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], r = pts[Math.max(i - 1, 0)];
      let dx = q[0] - r[0], dy = q[1] - r[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const w = 2.6 * (1 - i / pts.length) + 0.3;
      L.push([p[0] - dy * w, p[1] + dx * w]); R.push([p[0] + dy * w, p[1] - dx * w]);
    }
    poly(ctx, L.concat(R.reverse()), col);
  }
  function crescent(ctx, cx, cy, r, a0, a1, col, face) {
    // sharp white swoosh with a coloured rim, from angle a0 to a1 (radians, local space)
    const mid = (a0 + a1) / 2;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r + 3, a0, a1, a1 < a0); ctx.quadraticCurveTo(cx + Math.cos(mid) * r * 0.4, cy + Math.sin(mid) * r * 0.4, cx + Math.cos(a0) * (r + 3), cy + Math.sin(a0) * (r + 3)); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1, a1 < a0); ctx.quadraticCurveTo(cx + Math.cos(mid) * r * 0.55, cy + Math.sin(mid) * r * 0.55, cx + Math.cos(a0) * r, cy + Math.sin(a0) * r); ctx.fill();
  }

  function draw(ctx, f, opts) {
    const P = PAL[opts.uniform ?? f.uniform ?? f.team] || PAL[0];
    const pose = opts.pose || FT.Char.poseFor(f, opts.t, opts.anim || {});
    const face = f.face || 1, anim = opts.anim || {};
    // taller, slimmer proportions than the chibi rig
    const hipY = -30 + (pose.bob || 0) * 1.1, lean = (pose.lean || 0) * D2R;
    const hip = [0, hipY], neck = [Math.sin(lean) * 17, hipY - Math.cos(lean) * 17];
    const sh = [neck[0] - Math.sin(lean) * 2, neck[1] + 2];
    const LL = 15.5, AL = 11.5;
    const bk = limb(-1.5, hipY, pose.bl[0], LL), bf = limb(bk[0], bk[1], pose.bl[0] + pose.bl[1], LL);
    const fk = limb(1.5, hipY, pose.fl[0], LL), ff = limb(fk[0], fk[1], pose.fl[0] + pose.fl[1], LL);
    const be = limb(sh[0] - 1, sh[1], pose.ba[0], AL), bh = limb(be[0], be[1], pose.ba[0] + pose.ba[1], AL);
    const fe = limb(sh[0] + 1, sh[1], pose.fa[0], AL), fh = limb(fe[0], fe[1], pose.fa[0] + pose.fa[1], AL);
    const tilt = (pose.head || 0) * D2R;
    const hc = [neck[0] + 1 + Math.sin(tilt) * 2, neck[1] - 8];
    ctx.save();
    ctx.translate(f.x, f.y); if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    ctx.scale(face, 1); ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (pose.lying) ctx.translate(0, -4);
    if (pose.spin) { ctx.translate(0, -36); ctx.rotate((opts.t * 18) % (Math.PI * 2)); ctx.translate(0, 36); }
    // attack swoosh (behind the body), sweeping through the striking limb
    if (pose.smear && opts.fx !== false) {
      const leg = pose.smear === "leg" || (pose.smear === "arc" && pose.fl[0] > 120);
      const base = leg ? hip : sh, tip = leg ? ff : fh;
      const ang = Math.atan2(tip[1] - base[1], tip[0] - base[0]), r = Math.hypot(tip[0] - base[0], tip[1] - base[1]) + 2;
      crescent(ctx, base[0], base[1], r, ang - 1.5, ang, P.accent, face);
    }
    const sway = clamp(anim.hairX || 0, -1.3, 1.3), lift = clamp(anim.hairY || 0, -1, 1), wob = (opts.t || 0) * 5;
    const rot = (x, y) => [hc[0] + Math.cos(tilt) * x - Math.sin(tilt) * y, hc[1] + Math.sin(tilt) * x + Math.cos(tilt) * y];
    tail(ctx, rot(-4, -5), sway + 0.5, lift, wob + 1, 26, HAIR_D);
    // back limbs: darker shade
    line(ctx, sh, be, 3, P.bodyD); line(ctx, be, bh, 2.6, P.bodyD);
    line(ctx, [-1.5, hipY], bk, 3, "#d9b9a6"); line(ctx, bk, bf, 2.8, "#d6d6de");
    line(ctx, bf, [bf[0] + 3, bf[1]], 3, DARK);
    // skirt: a sharp flared triangle that flicks with motion
    const flare = 5 + (pose.flare || 0) * 0.35 + Math.abs(anim.vx || 0) * 0.4;
    poly(ctx, [[hip[0] - 3.5, hipY - 4], [hip[0] + 4, hipY - 4], [hip[0] + 6 + flare * 0.4, hipY + 7], [hip[0] - 6 - flare - sway * 2, hipY + 7.5]], P.skirt);
    // front leg
    line(ctx, [1.5, hipY], fk, 3.2, SKIN); line(ctx, fk, ff, 3, "#ffffff");
    line(ctx, ff, [ff[0] + 3.4, ff[1]], 3.2, DARK);
    // torso: slim tapered block
    const nx = -Math.cos(lean), ny = -Math.sin(lean);
    poly(ctx, [[neck[0] + nx * 3.4, neck[1] + 1 + ny * 3.4], [neck[0] - nx * 3.4, neck[1] + 1 - ny * 3.4], [hip[0] - nx * 3, hipY - ny * 3 - 2], [hip[0] + nx * 3, hipY + ny * 3 - 2]], P.body);
    ctx.fillStyle = P.bow; ctx.beginPath(); ctx.arc(neck[0] + 1.6, neck[1] + 2.4, 1.3, 0, 7); ctx.fill();
    // head
    ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(tilt);
    ctx.scale(1.12, 1.12);
    ctx.fillStyle = HAIR; ctx.beginPath(); ctx.arc(-0.6, -0.8, 7.6, 0, 7); ctx.fill();
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.ellipse(1.8, 1.2, 5.6, 5.8, 0, 0, 7); ctx.fill();
    // fringe: three sharp points
    poly(ctx, [[-5, -2], [-2, -8.2], [6, -7.6], [7.6, -2], [5.6, -3.4], [4.4, -0.6], [2.8, -3.6], [1, 0.4], [-0.6, -3]], HAIR);
    ctx.fillStyle = HAIR; ctx.beginPath(); ctx.moveTo(1, -7.6); ctx.quadraticCurveTo(-1, -12, 3, -12.6); ctx.quadraticCurveTo(1, -10, 2.6, -7.6); ctx.fill(); // ahoge
    const kind = pose.face || "";
    if (kind === "hurt" || kind === "ko") { ctx.strokeStyle = DARK; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(3.4, -0.2); ctx.lineTo(5, 1); ctx.lineTo(3.4, 2.2); ctx.stroke(); }
    else if (opts.blink) { ctx.strokeStyle = DARK; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(3.4, 1.4); ctx.lineTo(5.4, 1.4); ctx.stroke(); }
    else { ctx.fillStyle = EYE; ctx.fillRect(4.2, -0.1, 1.5, 2.6); ctx.fillRect(1.1, 0, 1.1, 2.4); ctx.fillStyle = "#fff"; ctx.fillRect(4.6, 0.1, 0.6, 0.6); }
    if (!kind) { ctx.strokeStyle = DARK; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(3, 4.2); ctx.lineTo(4.4, 4.6); ctx.lineTo(5.4, 3.8); ctx.stroke(); } // smirk
    ctx.restore();
    // near twin tail + bow
    const r0 = rot(-6.6, -3.4);
    tail(ctx, r0, sway, lift, wob, 28, HAIR);
    ctx.fillStyle = P.bow; ctx.beginPath(); ctx.moveTo(r0[0], r0[1]); ctx.lineTo(r0[0] - 3.2, r0[1] - 2.4); ctx.lineTo(r0[0] - 3.2, r0[1] + 1.6); ctx.closePath(); ctx.moveTo(r0[0], r0[1]); ctx.lineTo(r0[0] + 2.6, r0[1] - 2.6); ctx.lineTo(r0[0] + 2.8, r0[1] + 1.4); ctx.closePath(); ctx.fill();
    // front arm
    line(ctx, sh, fe, 3.2, P.body); line(ctx, fe, fh, 2.8, P.body);
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(fh[0], fh[1], 1.9, 0, 7); ctx.fill();
    ctx.restore();
    return { hand: [f.x + fh[0] * face, f.y + fh[1]], head: [f.x + hc[0] * face, f.y + hc[1]] };
  }
  // Offscreen render with a 1-px dark silhouette edge (keeps slim figures readable on busy
  // backgrounds). px > 1 renders at low resolution and snaps alpha for a crisp pixel look.
  const cans = {};
  function canvas(k, w, h) { const c = cans[k] || (cans[k] = document.createElement("canvas")); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; }
  function drawOutlined(ctx, f, opts, px = 1) {
    if (typeof document === "undefined") return draw(ctx, f, opts);
    const m = ctx.getTransform(), zoom = Math.hypot(m.a, m.b) || 1;
    const res = px > 1 ? 1 / px : Math.min(3, zoom); // working pixels per world unit
    const S = 110, W = Math.ceil(S * 2 * res), H = Math.ceil(S * 1.25 * res);
    const c1 = canvas("a", W, H), c2 = canvas("b", W, H), x1 = c1.getContext("2d"), x2 = c2.getContext("2d");
    x1.setTransform(1, 0, 0, 1, 0, 0); x1.clearRect(0, 0, W, H); x1.setTransform(res, 0, 0, res, 0, 0);
    const info = draw(x1, Object.assign({}, f, { x: S, y: S }), Object.assign({}, opts, { alpha: undefined }));
    if (px > 1) { const img = x1.getImageData(0, 0, W, H), d = img.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0; x1.putImageData(img, 0, 0); }
    x2.setTransform(1, 0, 0, 1, 0, 0); x2.clearRect(0, 0, W, H);
    const o = Math.max(1, Math.round(res * 0.9));
    for (const [dx, dy] of [[o, 0], [-o, 0], [0, o], [0, -o], [o, o], [-o, o], [o, -o], [-o, -o]]) x2.drawImage(c1, dx, dy);
    x2.globalCompositeOperation = "source-in"; x2.fillStyle = DARK; x2.fillRect(0, 0, W, H); x2.globalCompositeOperation = "source-over";
    x2.drawImage(c1, 0, 0);
    ctx.save(); if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha; ctx.imageSmoothingEnabled = px <= 1;
    ctx.drawImage(c2, f.x - S, f.y - S, W / res, H / res);
    ctx.restore();
    return { hand: [info.hand[0] - S + f.x, info.hand[1] - S + f.y], head: [info.head[0] - S + f.x, info.head[1] - S + f.y] };
  }
  const drawPixel = (ctx, f, opts, px = 2) => drawOutlined(ctx, f, opts, px);
  FT.CharMin = { draw, drawPixel, drawOutlined };
})(globalThis);
