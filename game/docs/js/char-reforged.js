/* Canary Reforged renderer.
   A compact 3D skeleton (fixed bone lengths, yaw, lean) keeps anatomy and depth order consistent;
   everything is then painted as flat pixel art by an integer rasteriser at the campus art scale
   (1 art pixel = 1.5 world units). No anti-aliasing, no blur, no pixelation filter.
   Pose selection lives in canary-anim.js; this file only turns a pose into pixels. */
(function (g) {
  "use strict";
  const FT = g.FT, D = Math.PI / 180;
  const PX = 1.5;
  // Bone lengths in art pixels. They never change, so limbs cannot stretch.
  const BONE = { thigh: 9.5, shin: 9.5, torso: 10, upper: 6.5, fore: 6, hipZ: 2.4, shZ: 3.6, neck: 1.5 };
  const W = 104, H = 92, OX = 52, OY = 70;   // cel buffer; feet at (OX, OY)

  // ------------------------------------------------------------------ colour helpers
  const cache32 = new Map();
  function c32(hex) {
    let v = cache32.get(hex); if (v !== undefined) return v;
    const h = hex.replace("#", ""), n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
    v = (255 << 24 | (n & 255) << 16 | ((n >> 8) & 255) << 8 | (n >> 16) & 255) >>> 0;
    cache32.set(hex, v); return v;
  }

  // ------------------------------------------------------------------ integer rasteriser
  class Ras {
    constructor(w, h) { this.w = w; this.h = h; this.u = new Uint32Array(w * h); }
    clear() { this.u.fill(0); }
    px(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.u[y * this.w + x] = c; }
    // Pixels whose centres lie within r of segment ab.
    cap(a, b, r, c) {
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - r - 1)), x1 = Math.min(this.w - 1, Math.ceil(Math.max(a[0], b[0]) + r + 1));
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - r - 1)), y1 = Math.min(this.h - 1, Math.ceil(Math.max(a[1], b[1]) + r + 1));
      const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, r2 = r * r;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5 - a[0], py = y + 0.5 - a[1];
        const t = L ? Math.max(0, Math.min(1, (px * dx + py * dy) / L)) : 0;
        const ex = px - dx * t, ey = py - dy * t;
        if (ex * ex + ey * ey <= r2) this.u[y * this.w + x] = c;
      }
    }
    disc(p, r, c) { this.cap(p, p, r, c); }
    poly(pts, c) {
      if (pts.length < 3) return;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(this.w - 1, Math.ceil(x1)); y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(this.h - 1, Math.ceil(y1));
      const n = pts.length;
      for (let y = y0; y <= y1; y++) {
        const cy = y + 0.5, xs = [];
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const a = pts[i], b = pts[j];
          if ((a[1] > cy) !== (b[1] > cy)) xs.push(a[0] + (cy - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        }
        xs.sort((p, q) => p - q);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const s = Math.max(x0, Math.ceil(xs[k] - 0.5)), e = Math.min(x1, Math.floor(xs[k + 1] - 0.5));
          for (let x = s; x <= e; x++) this.u[y * this.w + x] = c;
        }
      }
    }
    // Filled polygon with a one-pixel ink rim (rim drawn by dilating the fill).
    inkPoly(pts, c, ink) {
      const tmp = new Ras(this.w, this.h); tmp.poly(pts, 1);
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        if (tmp.u[i]) { this.u[i] = c; continue; }
        if ((x > 0 && tmp.u[i - 1]) || (x < this.w - 1 && tmp.u[i + 1]) || (y > 0 && tmp.u[i - this.w]) || (y < this.h - 1 && tmp.u[i + this.w])) this.u[i] = ink;
      }
    }
    line(a, b, c) {
      let x0 = Math.floor(a[0]), y0 = Math.floor(a[1]); const x1 = Math.floor(b[0]), y1 = Math.floor(b[1]);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (let k = 0; k < 400; k++) { this.px(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    }
    // Hand-drawn grid sprite. flip mirrors horizontally; rot is a quarter-turn count (lossless).
    sprite(grid, colors, x, y, flip, rot, pivot) {
      const gh = grid.length, gw = grid[0].length;
      for (let r = 0; r < gh; r++) for (let q = 0; q < gw; q++) {
        const ch = grid[r][q]; if (ch === ".") continue;
        const col = colors[ch]; if (col === undefined) continue;
        let lx = (flip ? gw - 1 - q : q) - (flip ? gw - 1 - pivot[0] : pivot[0]), ly = r - pivot[1];
        for (let k = 0; k < (rot & 3); k++) { const t = lx; lx = -ly; ly = t; }
        this.px(x + lx, y + ly, col);
      }
    }
  }

  // ------------------------------------------------------------------ skeleton
  // Angles in degrees: 0 points straight down, positive swings toward the facing direction.
  // Knee/elbow values are relative bends added to the parent angle.
  function skeleton(p) {
    const lean = p.lean || 0, yaw = (p.yaw || 0) * D, cy = Math.cos(yaw), sy = Math.sin(yaw);
    const hip = [p.x || 0, p.y, 0];
    const up = [Math.sin(lean * D), Math.cos(lean * D)], fwd = [Math.cos(lean * D), -Math.sin(lean * D)];
    const sh = [hip[0] + up[0] * BONE.torso, hip[1] + up[1] * BONE.torso, 0];
    const L = (z, ab) => {
      const r = [hip[0], hip[1], z * BONE.hipZ];
      const k = [r[0] + Math.sin(ab[0] * D) * BONE.thigh, r[1] - Math.cos(ab[0] * D) * BONE.thigh, r[2]];
      const f = [k[0] + Math.sin((ab[0] + ab[1]) * D) * BONE.shin, k[1] - Math.cos((ab[0] + ab[1]) * D) * BONE.shin, r[2]];
      return { r, k, f, a: ab[0], b: ab[1] };
    };
    const A = (z, ab) => {
      const r = [sh[0] - up[0] * 1.2, sh[1] - up[1] * 1.2, z * BONE.shZ];
      const e = [r[0] + Math.sin(ab[0] * D) * BONE.upper, r[1] - Math.cos(ab[0] * D) * BONE.upper, r[2]];
      const h = [e[0] + Math.sin((ab[0] + ab[1]) * D) * BONE.fore, e[1] - Math.cos((ab[0] + ab[1]) * D) * BONE.fore, r[2]];
      return { r, e, h, a: ab[0], b: ab[1] };
    };
    const neck = [sh[0] + up[0] * BONE.neck, sh[1] + up[1] * BONE.neck, 0];
    const result = { hip, sh, neck, up, fwd, cy, sy, nl: L(1, p.nl), fl: L(-1, p.fl), na: A(1, p.na), fa: A(-1, p.fa) };
    if (p.climbGrip) {
      // Solve the limb in the ladder plane (vertical and lateral), preserving both bone lengths.
      function ladderLimb(root, y, z, a, b, side) {
        let dy=y-root[1], dz=z-root[2], raw=Math.hypot(dy,dz)||1;
        const d=Math.max(Math.abs(a-b)+0.001, Math.min(a+b-0.001,raw));
        const uy=dy/raw, uz=dz/raw, along=(a*a+d*d-b*b)/(2*d), bend=Math.sqrt(Math.max(0,a*a-along*along));
        return {mid:[root[0],root[1]+uy*along-uz*bend*side,root[2]+uz*along+uy*bend*side],tip:[root[0],root[1]+uy*d,root[2]+uz*d]};
      }
      for (const [i,side,leg,arm] of [[0,1,result.nl,result.na],[1,-1,result.fl,result.fa]]) {
        const g=p.climbGrip, hz=g.hz?g.hz[i]:7.2, fz=g.fz?g.fz[i]:3.5;
        const h=ladderLimb(arm.r,g.hands[i],side*hz,BONE.upper,BONE.fore,side);
        arm.e=h.mid;arm.h=h.tip;
        const k=ladderLimb(leg.r,g.feet[i],side*fz,BONE.thigh,BONE.shin,-side);
        leg.k=k.mid;leg.f=k.tip;leg.a=0;leg.b=0;
      }
    }
    return result;
  }
  // Two-bone IK with the fixed arm lengths: elbows bend down/back like a real arm. If a target is
  // out of reach the arm points straight at it (never stretches); tests keep every grip in reach.
  function ikArm(r, t) {
    const u = BONE.upper, f = BONE.fore, dx = t[0] - r[0], dy = t[1] - r[1];
    const d = Math.max(Math.abs(u - f) + 0.2, Math.min(u + f - 0.01, Math.hypot(dx, dy)));
    const aT = Math.atan2(dx, -dy) / D;
    const alpha = Math.acos(Math.max(-1, Math.min(1, (u * u + d * d - f * f) / (2 * u * d)))) / D;
    const au = aT - alpha, e = [r[0] + Math.sin(au * D) * u, r[1] - Math.cos(au * D) * u];
    const af = Math.atan2(t[0] - e[0], -(t[1] - e[1])) / D;
    return [Math.round(au * 2) / 2, Math.round((af - au) * 2) / 2];
  }
  // Leg IK with fixed thigh/shin lengths; the knee bends forward like a real knee.
  function ikLeg(r, t) {
    const u = BONE.thigh, f = BONE.shin, dx = t[0] - r[0], dy = t[1] - r[1];
    const d = Math.max(Math.abs(u - f) + 0.2, Math.min(u + f - 0.01, Math.hypot(dx, dy)));
    const aT = Math.atan2(dx, -dy) / D;
    const alpha = Math.acos(Math.max(-1, Math.min(1, (u * u + d * d - f * f) / (2 * u * d)))) / D;
    const au = aT + alpha, k = [r[0] + Math.sin(au * D) * u, r[1] - Math.cos(au * D) * u];
    const af = Math.atan2(t[0] - k[0], -(t[1] - k[1])) / D;
    return [Math.round(au * 4) / 4, Math.round((af - au) * 4) / 4];
  }
  // Contact targets in rig space: `plant` keeps a stance foot fixed on the floor while a stepped cel is
  // held (the body keeps moving smoothly); `feet` puts feet on walls, ledges and obstacles.
  function solveFeet(pose) {
    const out = Object.assign({}, pose), s0 = skeleton(out);
    if (pose.plant) { const k = pose.plant.leg, f0 = s0[k].f; out[k] = ikLeg(s0[k].r, [f0[0] + pose.plant.dx, f0[1]]); }
    if (pose.feet) for (const k of ["nl", "fl"]) if (pose.feet[k]) out[k] = ikLeg(s0[k].r, pose.feet[k]);
    delete out.plant; delete out.feet;
    return out;
  }
  function solveReach(pose) {
    const out = Object.assign({}, pose), s0 = skeleton(out);
    for (const k of ["na", "fa"]) { const t = pose.reach[k]; if (t) out[k] = ikArm(s0[k].r, t); }
    delete out.reach;
    return out;
  }
  // 3D -> cel pixels (y down). Yaw rotates around the vertical axis through the hip.
  function projector(s, p) {
    const hx = s.hip[0];
    return v => [OX + hx + (v[0] - hx) * s.cy - v[2] * s.sy, OY - v[1]];
  }
  const depth = (s, v) => (v[0] - s.hip[0]) * s.sy + v[2] * s.cy;
  function hull(pts) {
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }

  function preparePose(pose) {
    if (pose.ground !== false && !pose.flat) {
      // Plant the lowest foot (or a kneeling knee) on the floor line, so poses never sink or hover.
      const s0 = skeleton(pose);
      const need = Math.max(1.6 - Math.min(s0.nl.f[1], s0.fl.f[1]), 2.4 - Math.min(s0.nl.k[1], s0.fl.k[1]));
      pose = Object.assign({}, pose, { y: pose.y + need });
    }
    if (pose.fit) {
      // Rolls: rest the lowest point of the curled body (head included) on the floor.
      const s0 = skeleton(pose), head = [s0.neck[0] + s0.up[0] * 7, s0.neck[1] + s0.up[1] * 7];
      const low = Math.min(s0.nl.f[1], s0.fl.f[1], s0.nl.k[1], s0.fl.k[1], s0.na.h[1], s0.fa.h[1], s0.hip[1] - 2, head[1] - 8);
      pose = Object.assign({}, pose, { y: pose.y + (1 - low) });
    }
    if (pose.plant || pose.feet) pose = solveFeet(pose);
    if (pose.reach) pose = solveReach(pose);
    return pose;
  }
  function headLayout(pose,s,P) {
    const A=FT.CanaryArt;
    // head placement (needed early for tails)
    const yawDeg = ((pose.yaw || 0) % 360 + 360) % 360;
    const sideOn = Math.abs(s.cy) > 0.36;
    let headKind = sideOn ? (pose.face || "side") : (s.sy > 0 ? "front" : "back");
    const grid = A.HEADS[headKind] || A.HEADS.side, pivot = A.NECK[headKind] || [9, 15];
    const flipHead = sideOn ? s.cy < 0 : false;
    const rot = Math.abs(pose.lean || 0) > 50 ? ((Math.round((pose.lean || 0) / 90) % 4) + 4) % 4 : 0;
    const neckP = P(s.neck);
    const hx = Math.round(neckP[0] + (pose.hd ? pose.hd[0] * (flipHead ? -1 : 1) : 0)), hy = Math.round(neckP[1] + 1 + (pose.hd ? pose.hd[1] : 0));
    // tail roots: high at the back of the head, either side of the crown
    const backX = flipHead ? 1 : -1;
    const rotV = v => { let [x, y] = v; for (let k = 0; k < rot; k++) { const t = x; x = -y; y = t; } return [x, y]; };
    const rootOff = rotV([backX * 5.6, -7]);
    const tailRoot = side => { const z = side * 6.6, zx = -z * s.sy; return [hx + (sideOn ? rootOff[0] : zx), hy + (sideOn ? rootOff[1] : -9) + (sideOn && side < 0 ? -1 : 0)]; };

    return {sideOn, headKind, grid, pivot, flipHead, rot, hx, hy, rotV, tailRoot};
  }
  const TAIL_RAD = [1.4, 2.1, 2.5, 2.8, 2.5, 1.9, 1.2, 0.4];
  function tailRest(root, side, s, layout, pose, physical=false) {
    const t=physical?[0,0]:(pose.tail||[0,0]), sway=t[0], lift=t[1], swing=physical?0:(pose.tailSwing||0);
    const dirx=layout.sideOn?(s.cy>=0?-1:1):-side*Math.sign(s.sy||1);
    const o1=layout.rotV([dirx*(3.5-sway*2)+side*0.6,7-lift*3]), o2=layout.rotV([dirx*(3.5-sway*6+swing*8)+side*1.2,18-lift*7-Math.abs(swing)*4]);
    const c1=[root[0]+o1[0],root[1]+o1[1]], tip=[root[0]+o2[0],root[1]+o2[1]], pts=[];
    for(let i=0;i<TAIL_RAD.length;i++){const u=i/(TAIL_RAD.length-1);pts.push([(1-u)*(1-u)*root[0]+2*u*(1-u)*c1[0]+u*u*tip[0],(1-u)*(1-u)*root[1]+2*u*(1-u)*c1[1]+u*u*tip[1]]);}
    return {pts,dirx};
  }
  // Convert the existing head sockets to world art pixels, solve once, then project back.
  function hairFor(f,pose,o) {
    const HP=FT.HairPhysics, state=o.hairState;
    if(!HP||!state||o.hairPhysics===false)return null;
    const profile=HP.PROFILES[f.char||"canary"]; if(!profile)return null;
    const p=preparePose(pose), s=skeleton(p), layout=headLayout(p,s,projector(s,p));
    const face=f.face||1, bx=f.x/PX, by=f.y/PX;
    const toWorld=q=>[bx+(q[0]-OX)*face,by+q[1]-OY];
    const specs=profile.locks.map((config,i)=>{const side=i===0?-1:1;return {id:config.id,config,rest:tailRest(layout.tailRoot(side),side,s,layout,p,true).pts.map(toWorld)};});
    HP.update(state,specs,o.hairTime??o.t??0,o.hairDt,!!(f.frozen||f.hitstop>0||o.hairFrozen),String(f.char||"canary"));
    const result={};
    for(let i=0;i<specs.length;i++){
      const side=i===0?-1:1,root=layout.tailRoot(side),pts=HP.points(state,specs[i].id);if(!pts)continue;
      const anchor=pts[0];
      result[side]=pts.map(q=>[root[0]+Math.round((q[0]-anchor[0])*face*2)/2,root[1]+Math.round((q[1]-anchor[1])*2)/2]);
    }
    return result;
  }

  // ------------------------------------------------------------------ painting
  function paint(ras, pose, U, opt) {
    const A = FT.CanaryArt, B = A.BODY, ink = c32(B.ink);
    pose = preparePose(pose);
    const s = skeleton(pose), P = projector(s, pose);
    const front = s.cy >= 0;                       // which body side faces the viewer
    const near = front ? { l: s.nl, a: s.na } : { l: s.fl, a: s.fa };
    const far = front ? { l: s.fl, a: s.fa } : { l: s.nl, a: s.na };
    if (pose.ik) for (const k of ["na", "fa"]) if (pose.ik[k]) Object.assign(s[k], pose.ik[k]);
    const out = { hands: {}, joints: {} };
    const layer = opt.layer || "all";
    const back = layer !== "front", fore = layer !== "back";

    // --- legs: thigh (skin), knee-high sock, loafer.  Far side uses the shade ramp.
    function legPaint(l, isFar) {
      const r = P(l.r), k = P(l.k), f = P(l.f);
      const skin = c32(isFar ? B.skinD : B.skin), sock = c32(isFar ? B.sockD : B.sock);
      const sockTop = [k[0] + (f[0] - k[0]) * 0.12, k[1] + (f[1] - k[1]) * 0.12];
      ras.cap(r, k, 2.9, ink); ras.cap(k, f, 2.6, ink);
      ras.cap(r, k, 1.9, skin); ras.cap(k, sockTop, 1.7, skin); ras.cap(sockTop, f, 1.65, sock);
      // shoe: points along the foot. Flat on the floor when planted.
      let dir = l.a + l.b + 90; if (pose.point && pose.point.includes(l === s.nl ? "n" : "f")) dir = l.a + l.b;
      if (l.f[1] < 2.2 && !pose.flat) dir = 90;
      const fx = Math.sin(dir * D) * s.cy, fy = Math.cos(dir * D);
      const heel = [f[0] - fx * 1.2, f[1] + fy * 1.2], toe = [f[0] + fx * 3.6, f[1] + fy * 3.6];
      ras.cap(heel, toe, 2.4, ink); ras.cap(heel, toe, 1.45, c32(isFar ? B.shoeD : B.shoe));
      ras.px(toe[0] - fx * 0.6, toe[1] - 1 + fy * 0.4, c32(isFar ? B.shoe : B.shoeL));
      return { knee: k, foot: f };
    }
    // --- one-tick smear: the limb's swept arc from its previous key to this cel, as one solid shape.
    function smearPaint(limbKey, from) {
      const isArm = limbKey[1] === "a", z = limbKey[0] === "n" ? 1 : -1;
      const cur = pose[limbKey];
      const chain = ab => isArm ? skeleton(Object.assign({}, pose, { [limbKey]: ab }))[limbKey] : skeleton(Object.assign({}, pose, { [limbKey]: ab }))[limbKey];
      const tips = [], mids = [];
      for (let i = 0; i <= 6; i++) { const t = i / 6, ab = [from[0] + (cur[0] - from[0]) * t, from[1] + (cur[1] - from[1]) * t], c = chain(ab); tips.push(P(isArm ? c.h : c.f)); mids.push(P(isArm ? c.e : c.k)); }
      const root = P(isArm ? s[limbKey].r : s[limbKey].r);
      const shape = [root].concat(mids.slice(0, 2), tips, mids.slice(-1));
      ras.inkPoly(hull(shape), c32(isArm ? U.top : B.sock), ink);
      // a lighter streak along the leading edge, and a darker trailing band near the root
      for (let i = 1; i < tips.length - 1; i++) ras.line(tips[i], tips[i + 1], c32(isArm ? U.topL : "#ffffff"));
      ras.line(mids[0], mids[2], c32(isArm ? U.topD : B.sockD));
    }
    // --- arms: sleeve to the wrist, then a small hand.
    function armPaint(a, isFar) {
      const r = P(a.r), e = P(a.e), h = P(a.h);
      const sleeve = c32(isFar ? U.topD : U.top), skin = c32(isFar ? B.skinD : B.skin);
      const cuff = [e[0] + (h[0] - e[0]) * 0.78, e[1] + (h[1] - e[1]) * 0.78];
      ras.cap(r, e, 2.75, ink); ras.cap(e, h, 2.5, ink); ras.disc(h, 2.6, ink);
      ras.cap(r, e, 1.75, sleeve); ras.cap(e, cuff, 1.55, sleeve);
      if (!isFar) { const o = [0, -0.9]; ras.line([r[0] + o[0], r[1] + o[1]], [e[0] + o[0], e[1] + o[1]], c32(U.topL)); }
      ras.px(cuff[0], cuff[1], c32(isFar ? U.collarD : U.collar));
      ras.disc(h, 1.6, skin);
      if (!isFar) ras.px(h[0] - 0.5, h[1] - 1, c32(B.skin));
      return h;
    }
    // --- hair tails: capsule chains with a light strand and a shaded underside.
    function tailPaint(root, isFar, side) {
      const rest=tailRest(root,side,s,{sideOn,rotV},pose), dirx=rest.dirx;
      const pts=(opt.hair && opt.hair[side])||rest.pts, rad=TAIL_RAD;
      for (let i = 1; i < pts.length; i++) ras.cap(pts[i - 1], pts[i], rad[i] + 1, ink);
      const fill = c32(isFar ? B.hairD : B.hair), light = c32(B.hairL), shade = c32(B.hairD);
      for (let i = 1; i < pts.length; i++) ras.cap(pts[i - 1], pts[i], rad[i], fill);
      if (!isFar) {
        // one shaded strand on the inner edge, one highlight strand near the root
        for (let i = 2; i < pts.length - 2; i++) ras.cap([pts[i][0] - dirx * 1.4, pts[i][1]], [pts[i + 1][0] - dirx * 1.2, pts[i + 1][1]], 0.5, shade);
        ras.line([pts[1][0] + dirx * 1, pts[1][1] + 1], [pts[3][0] + dirx * 1.2, pts[3][1]], light);
      }
      // ribbon tie at the root: two small loops and a knot
      const bow = c32(U.bow), bowD = c32(U.bowD);
      const r0 = [root[0], root[1] + 1];
      ras.cap([r0[0] - 2, r0[1] - 1], [r0[0] + 2, r0[1] + 1], 1.9, ink);
      ras.px(r0[0] - 1.5, r0[1] - 1, isFar ? bowD : bow); ras.px(r0[0] + 1.5, r0[1] + 1, isFar ? bowD : bow); ras.px(r0[0] - 1.5, r0[1], bowD); ras.px(r0[0], r0[1], bowD);
    }

    const {sideOn, headKind, grid, pivot, flipHead, rot, hx, hy, rotV, tailRoot} = headLayout(pose,s,P);

    const headColors = {}; for (const k in A.COLORS) headColors[k] = c32(A.COLORS[k]);

    const sm = pose.smear;
    const smNear = sm && ((sm[0][0] === "n") === front);
    if (back) {
      tailPaint(tailRoot(-1), sideOn || s.sy < 0, -1); if (!sideOn && s.sy > 0) tailPaint(tailRoot(1), false, 1);
      if (sm && !smNear) smearPaint(sm[0], sm[1]);
      out.joints.farFoot = legPaint(far.l, true).foot;
      if (!opt.skipFarArm) out.hands.far = armPaint(far.a, true);
      out.joints.nearFoot = legPaint(near.l, false).foot;
      // --- torso: projected box between waist and chest, hull-filled, with a shaded back strip.
      const box = (c, d, w) => { const o = []; for (const sd of [-1, 1]) for (const sz of [-1, 1]) o.push(P([c[0] + s.fwd[0] * d * sd, c[1] + s.fwd[1] * d * sd, sz * w])); return o; };
      const waist = [s.hip[0] + s.up[0] * 1.5, s.hip[1] + s.up[1] * 1.5, 0];
      const chest = [s.sh[0] - s.up[0] * 0.6, s.sh[1] - s.up[1] * 0.6, 0];
      const torso = hull(box(waist, 2.8, 3).concat(box(chest, 3.2, 3.7)));
      ras.inkPoly(torso, c32(U.top), ink);
      // back shading strip and sailor collar on the shoulders
      const backStrip = hull([P([chest[0] - s.fwd[0] * 3.2, chest[1] - s.fwd[1] * 3.2, 3.7]), P([chest[0] - s.fwd[0] * 1.8, chest[1] - s.fwd[1] * 1.8, 3.7]), P([waist[0] - s.fwd[0] * 1.6, waist[1] - s.fwd[1] * 1.6, 3]), P([waist[0] - s.fwd[0] * 2.8, waist[1] - s.fwd[1] * 2.8, 3])]);
      if (sideOn) ras.poly(backStrip, c32(U.topD));
      const sc = P(chest), nk = P(s.neck);
      if (sideOn) {
        const bx = -1 * (s.cy >= 0 ? 1 : -1);
        ras.poly([[nk[0] + bx * 4.6, nk[1] + 0.5], [nk[0] + bx * 0.5, nk[1]], [sc[0] + bx * 1.5, sc[1] + 3.5], [sc[0] + bx * 4.8, sc[1] + 4.5]], c32(U.collar));
        ras.line([sc[0] + bx * 4, sc[1] + 3.5], [sc[0] + bx * 2, sc[1] + 2.5], c32(U.trim));
        // neck ribbon at the front of the chest
        const fx = s.cy >= 0 ? 1 : -1;
        ras.px(sc[0] + fx * 2.2, sc[1] + 2, c32(U.tie)); ras.px(sc[0] + fx * 2.2, sc[1] + 3, c32(U.tie)); ras.px(sc[0] + fx * 1.2, sc[1] + 2, c32(U.tie));
      } else {
        ras.poly([[nk[0] - 3.5, nk[1]], [nk[0] + 3.5, nk[1]], [sc[0], sc[1] + 4.5]], c32(s.sy > 0 ? U.collar : U.collarD));
        if (s.sy > 0) { ras.px(sc[0], sc[1] + 3, c32(U.tie)); ras.px(sc[0] - 1, sc[1] + 2, c32(U.tie)); ras.px(sc[0] + 1, sc[1] + 2, c32(U.tie)); }
      }
      // --- skirt: a cone from the waist to the hem, lifted locally by a raised thigh.
      const ring = (c, r, n) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; o.push([c[0] + Math.cos(t) * r, c[1], Math.sin(t) * r]); } return o; };
      const flare = pose.flare || 0;
      const wc = [s.hip[0] + s.up[0] * 1.2, s.hip[1] + s.up[1] * 1.2, 0];
      const hemDrop = 6, hemR = 6 + flare * 0.5;
      const lift = l => Math.max(0, Math.min(1, (Math.abs(l.a) - 25) / 55));
      const hem = ring([s.hip[0] - s.up[0] * hemDrop * 0.55 - s.fwd[0] * 0.2, s.hip[1] - hemDrop * Math.max(0.35, s.up[1]), 0], hemR, 12).map(v => {
        for (const l of [s.nl, s.fl]) { const k = lift(l); if (!k) continue; const dir = Math.sign(Math.sin(l.a * D)); if (Math.sign(v[0] - s.hip[0]) === dir || Math.abs(v[0] - s.hip[0]) < 1) { v[1] += k * 3.2; v[0] += dir * k * 1.4; } }
        return v;
      });
      const skirtPts = hull(ring(wc, 3.3, 10).map(P).concat(hem.map(P)));
      ras.inkPoly(skirtPts, c32(U.skirt), ink);
      // pleats on the visible side and a trim line near the hem
      for (let i = 0; i < hem.length; i += 2) { const v = hem[i]; if (depth(s, v) < -0.5) continue; const a = P([wc[0] + (v[0] - wc[0]) * 0.35, wc[1] + (v[1] - wc[1]) * 0.35, v[2] * 0.35]), b = P(v); ras.line([a[0], a[1] + 1], [b[0], b[1] - 2], c32(U.skirtD)); }
      // a lighter fold catching light on the upper front of the skirt
      const fr = P([wc[0] + s.fwd[0] * 2.4, wc[1] - 1.2, 1.5]); ras.px(fr[0], fr[1], c32(U.pleat)); ras.px(fr[0], fr[1] + 1, c32(U.pleat));
      // --- head (hand-drawn sprite), then the near tail on top
      ras.sprite(grid, headColors, hx, hy, flipHead, rot, pivot);
      if (sideOn || s.sy < 0) tailPaint(tailRoot(1), false, 1);
      if (opt.hair && sideOn) {
        // A swinging near lock may pass in front of the crown, but not obscure the readable face.
        const faceColors={}; for(const k of "SsEeQr mBDP".replace(/ /g,"")) faceColors[k]=headColors[k];
        ras.sprite(grid,faceColors,hx,hy,flipHead,rot,pivot);
      }
      // seat marker on the near sleeve (keeps player identification)
      out.head = [hx, hy - 8];
    }
    if (fore && sm && smNear && sm[0][1] === "a") smearPaint(sm[0], sm[1]);
    if (back && sm && smNear && sm[0][1] === "l") { smearPaint(sm[0], sm[1]); legPaint(near.l, false); }
    if (fore && !opt.skipNearArm) {
      out.hands.near = armPaint(near.a, false);
      if (pose.watch) {
        const e = P(near.a.e), h = P(near.a.h), w = [e[0] + (h[0] - e[0]) * 0.7, e[1] + (h[1] - e[1]) * 0.7];
        ras.disc(w, 2.2, ink); ras.disc(w, 1.3, c32(B.watch)); ras.px(w[0], w[1], c32(B.watchD));
        if (pose.cord) ras.line(w, P(far.a.h), c32(B.cord));
      }
      if (pose.bundle) {
        // folded gym net: a knotted rope bundle in the hand (or held up in both hands)
        const hn = P(near.a.h), hf = P(far.a.h), c = pose.bundle === "high" ? [(hn[0] + hf[0]) / 2, (hn[1] + hf[1]) / 2 - 1] : [hn[0] - 1, hn[1] - 1];
        const rope = c32("#d8c39a"), knot = c32("#9c7f52");
        ras.disc(c, 3.6, ink); ras.disc(c, 2.7, rope);
        for (const [dx, dy] of [[-1, -1], [1, 0], [0, 2], [-2, 1], [2, -2]]) ras.px(c[0] + dx, c[1] + dy, knot);
        ras.disc(hn, 1.6, c32(B.skin));
      }
      if (pose.ropes) {
        // entangling net ropes wrapped over arms and body
        const rope = c32("#cdb489"), shR = P(s.sh), hp = P(s.hip), nh = P(near.a.h), fk = P(far.l.k), nk = P(near.l.k);
        for (const [a, b] of [[[shR[0] - 6, shR[1] - 2], [hp[0] + 6, hp[1] + 3]], [[shR[0] + 6, shR[1]], [hp[0] - 6, hp[1] + 2]], [[nh[0] - 3, nh[1]], [fk[0] + 3, fk[1]]], [[nk[0] - 4, nk[1] - 2], [nk[0] + 4, nk[1] + 3]]]) { ras.line([a[0], a[1] + 1], [b[0], b[1] + 1], ink); ras.line(a, b, rope); }
      }
      if (opt.seatCol) { const e = P(near.a.r), q = P(near.a.e); ras.px((e[0] + q[0]) / 2, (e[1] + q[1]) / 2, c32(opt.seatCol)); }
    }
    if (!out.hands.near) out.hands.near = P(near.a.h);
    if (!out.hands.far) out.hands.far = P(far.a.h);
    return { out, s, P };
  }

  // ------------------------------------------------------------------ cel cache + blit
  const cels = new Map(), hairCels = new Map();
  let scratch = null;
  function celFor(pose, U, opt) {
    const cache=opt.hair?hairCels:cels;
    const key = JSON.stringify([pose, U.top, opt.layer || "", opt.seatCol || "", opt.skipNearArm ? 1 : 0,opt.skipFarArm?1:0,opt.hair||null]);
    let c = cache.get(key);
    if (c) return c;
    if (!scratch) scratch = new Ras(W, H);
    scratch.clear();
    const r = paint(scratch, pose, U, opt);
    let cv = null;
    if (g.document) {
      cv = g.document.createElement("canvas"); cv.width = W; cv.height = H;
      const cx = cv.getContext("2d"), img = cx.createImageData(W, H);
      new Uint32Array(img.data.buffer).set(scratch.u); cx.putImageData(img, 0, 0);
    }
    c = { cv, out: r.out, u: g.document ? null : scratch.u.slice() };
    if (cache.size >= (opt.hair?96:600)) cache.delete(cache.keys().next().value);
    cache.set(key, c);
    return c;
  }
  // Cel pixels -> world coordinates for a fighter at (fx, fy) facing `face`.
  function toWorld(f, q) {
    const bx = Math.round(f.x / PX), by = Math.round(f.y / PX), face = f.face || 1;
    const lx = q[0] - OX, ly = q[1] - OY;
    return [(bx + lx * face + (face < 0 ? 0 : 0)) * PX, (by + ly) * PX];
  }
  function draw(ctx, f, o = {}) {
    const A = FT.Anim || FT.CanaryAnim;
    const pose = o.reforgedPose || A.pose(f, o);
    // Presentation-only facing (e.g. a skid drawn toward the travel direction while the simulation
    // already faces the new input). Hitboxes and gameplay always use f.face.
    if (pose.faceOverride && pose.faceOverride !== f.face) f = Object.assign({}, f, { face: pose.faceOverride });
    const U = FT.CanaryArt.UNIFORMS[o.uniform ?? f.uniform ?? f.team ?? 0] || FT.CanaryArt.UNIFORMS[0];
    const seatCol = o.seat !== undefined && FT.Char ? FT.Char.SEAT_COLORS[o.seat % 8] : "";
    const hair=o.hairOverride!==undefined?o.hairOverride:hairFor(f,pose,o);
    const cel = celFor(pose, U, { layer: o.layer, seatCol, skipNearArm: o.skipNearArm, hair });
    const bx = Math.round(f.x / PX), by = Math.round(f.y / PX), face = f.face || 1;
    if (cel.cv && ctx) {
      ctx.save(); if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha; ctx.imageSmoothingEnabled = false;
      if (face > 0) ctx.drawImage(cel.cv, (bx - OX) * PX, (by - OY) * PX, W * PX, H * PX);
      else { ctx.translate((bx + OX + 1) * PX, 0); ctx.scale(-1, 1); ctx.drawImage(cel.cv, 0, (by - OY) * PX, W * PX, H * PX); }
      ctx.restore();
    }
    const w = q => { const lx = q[0] + 0.5 - OX, ly = q[1] + 0.5 - OY; return [(bx + lx * face) * PX, (by + ly) * PX]; };
    const hand = w(cel.out.hands.near || [OX, OY - 30]);
    return { hand, farHand: w(cel.out.hands.far || [OX, OY - 30]), head: w(cel.out.head || [OX, OY - 40]), pose };
  }
  FT.CharReforged = { draw, paint, skeleton, ikArm, ikLeg, solveFeet, solveReach, preparePose, Ras, BONE, W, H, OX, OY, PX, celFor, c32, hairFor, headLayout, clearCache: () => { cels.clear(); hairCels.clear(); } };
})(globalThis);
