/* Renderer: reads world state, never writes it. */
(function (g) {
  "use strict";
  const FT = g.FT, C = FT.campus, E = () => FT.Env, { clamp, lerp } = FT.util;
  const VIEW_H = 540;
  const BUILD = [{ school: 0, x0: 0, x1: 5120 }, { school: 1, x0: C.TOTAL - 5120, x1: C.TOTAL }];

  class Renderer {
    constructor(canvas, settings) {
      this.cv = canvas; this.ctx = canvas.getContext("2d");
      this.settings = settings || { shake: 1, flashes: 1, intense: 1, hitboxes: false, labels: true };
      this.cam = { x: 0, y: -540, room: 0, init: false, shake: 0, sx: 0, sy: 0 };
      this.anims = new Map(); this.fx = []; this.pops = []; this.impact = 0; this.stopFx = []; this.t = 0;
      this.resize();
    }
    setViewport(i, n) { this.vpI = i; this.vpN = n; this.resize(); }
    vpRect() {
      const n = this.vpN || 1, i = this.vpI || 0, W = this.cv.width / n;
      return { x: Math.round(W * i), y: 0, w: Math.round(W), h: this.cv.height };
    }
    resize() {
      const dpr = Math.min(2, g.devicePixelRatio || 1);
      const W = this.cv.clientWidth || g.innerWidth, H = this.cv.clientHeight || g.innerHeight;
      if (this.cv.width !== Math.round(W * dpr) || this.cv.height !== Math.round(H * dpr)) { this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr); }
      const vp = this.vpRect();
      this.scale = (vp.h / VIEW_H) * (this.vpN > 1 ? 0.8 : 1);
      this.vw = vp.w / this.scale;
      if (this.vw > 1400) { this.scale = vp.w / 1400; this.vw = 1400; }
      this.vh = vp.h / this.scale;
    }
    anim(f) {
      let a = this.anims.get(f.id);
      if (!a) { a = { dist: 0, hairX: 0, hairY: 0, hvx: 0, hvy: 0, climb: 0, blinkT: 2 + Math.random() * 3, blink: 0, vx: 0, sq: 0, lastG: true }; this.anims.set(f.id, a); }
      return a;
    }
    // ---------------------------------------------------------------- events -> fx
    consume(events, world, localTeam) {
      for (const e of events) {
        const R = e.room;
        switch (e.t) {
          case "hit": {
            const big = e.lvl >= 3 || e.dmg >= 9;
            this.burst(e.x, e.y, R, big ? 10 : 6, big ? "#fff3b0" : "#ffffff", big ? 5 : 3.5, "spark");
            this.fx.push({ x: e.x, y: e.y, life: big ? 11 : 8, max: big ? 11 : 8, kind: "star", room: R, r: big ? 30 : 18, rot: Math.random(), col: big ? "#ffd84a" : "#fff4c4" });
            for (let i = 0; i < (big ? 5 : 3); i++) this.fx.push({ x: e.x - (e.dir || 1) * 6, y: e.y + (Math.random() - 0.5) * 26, life: 9, max: 9, kind: "streak", room: R, dir: e.dir || 1, len: 26 + Math.random() * (big ? 40 : 20) });
            if (big) { this.shake(5); if (e.dmg >= 10) this.impact = Math.max(this.impact, 3); }
            else this.shake(2);
            break;
          }
          case "block": this.ring(e.x, e.y, R, 18, "#9fd3ff"); this.burst(e.x, e.y, R, 4, "#9fd3ff", 2.5, "spark"); break;
          case "parry": this.ring(e.x, e.y, R, 34, "#7cf2ff"); this.pop("PARRY", e.x, e.y - 30, R, "#7cf2ff"); this.impact = Math.max(this.impact, 2); break;
          case "clash": this.ring(e.x, e.y, R, 40, "#ffe08a"); this.burst(e.x, e.y, R, 12, "#ffe08a", 5, "spark"); this.pop("CLASH", e.x, e.y - 30, R, "#ffe08a"); this.shake(6); this.impact = 3; break;
          case "counter": this.pop("COUNTER", e.x, e.y - 40, R, "#f4c430"); this.stopFx.push({ kind: "mini", x: e.x, y: e.y, room: R, t: 0 }); break;
          case "stop": this.stopFx.push({ kind: "full", x: e.x, y: e.y, room: R, t: 0 }); break;
          case "resume": this.stopFx.push({ kind: "resume", room: R, t: 0, k: e.kind }); break;
          case "stopclash": this.pop("NO STOP", e.x, e.y, R, "#ddd"); break;
          case "slam": this.burst(e.x, e.y, R, 14, "#e8c58a", 5, "wood"); this.ring(e.x, e.y, R, 44, "#fff"); this.pop(e.broken ? "BREAK!" : "SLAM!", e.x, e.y - 50, R, "#ffd27a"); this.shake(8); this.impact = 4; break;
          case "shatter": this.burst(e.x, e.y, R, 18, "#d6eefc", 6, "glass"); this.shake(6); break;
          case "crack": this.burst(e.x, e.y, R, 4, "#d6eefc", 3, "glass"); break;
          case "break": this.burst(e.x, e.y, R, 10, e.mat === "glass" ? "#d6eefc" : e.mat === "metal" ? "#b9c2cc" : "#c49a6c", 4, e.mat === "glass" ? "glass" : "wood"); break;
          case "impact": if (e.power > 60) this.dust(e.x, e.y, R, 4); break;
          case "wallbounce": this.ring(e.x, e.y, R, 30, "#fff"); this.dust(e.x, e.y, R, 6); this.shake(5); this.impact = Math.max(this.impact, 2); break;
          case "groundbounce": this.dust(e.x, e.y, R, 8); this.shake(4); break;
          case "knockdown": this.dust(e.x, e.y, R, 7); break;
          case "land": if ((e.power || 0) > 6) this.dust(e.x, e.y, R, 3); { const a = this.anims.get(e.id); if (a) a.sq = 1; } break;
          case "jump": case "jump2": this.dust(e.x, e.y, R, 3); break;
          case "dash": case "airdash": this.dust(e.x, e.y, R, 3); break;
          case "escape": this.ring(e.x, e.y, R, 50, "#ffffff"); this.pop("BREAK AWAY", e.x, e.y - 30, R, "#fff"); break;
          case "tech": this.ring(e.x, e.y - 30, R, 20, "#fff"); break;
          case "ko": this.burst(e.x, e.y, R, 16, "#ffffff", 6, "spark"); this.ring(e.x, e.y, R, 60, "#fff"); this.shake(8); this.impact = Math.max(this.impact, 4); break;
          case "spawn": this.ring(e.x, e.y - 36, R, 36, "#ffffff"); break;
          case "led": this.burst(e.x, e.y, R, 5, "#ffcf7a", 2.5, "spark"); break;
          case "slide": this.pop("SLIDE", e.x, e.y - 20, R, "#ffd36b", 0.6); break;
          case "latch": this.ring(e.x, e.y, R, 12, "#f0b35a"); break;
          case "score": this.pop("CAPTURE!", e.x, e.y - 20, R, e.team ? "#ffb15c" : "#a9cdf5", 1.4); this.shake(4); break;
          case "pickup": this.pop("BANNER", e.x, e.y - 20, R, "#ffffff", 0.8); break;
          case "return": this.ring(e.x, e.y, R, 40, "#fff"); break;
          case "deny": this.pop("·", e.x, e.y, R, "#bbb", 0.6); break;
          case "blocked": this.pop("BLOCKED", e.x, e.y - 20, R, "#ff9a7a", 0.8); break;
        }
      }
    }
    shake(a) { this.cam.shake = Math.max(this.cam.shake, a * this.settings.shake); }
    burst(x, y, room, n, col, sp, kind) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = sp * (0.4 + Math.random());
        this.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === "spark" ? 0 : 1.5), life: 18 + Math.random() * 14, max: 30, col, kind, room, rot: Math.random() * 6, g: kind === "spark" ? 0 : 0.25 });
      }
      if (this.fx.length > 260) this.fx.splice(0, this.fx.length - 260);
    }
    dust(x, y, room, n) { for (let i = 0; i < n; i++) this.fx.push({ x: x + (Math.random() - 0.5) * 20, y: y - 2, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.2, life: 22, max: 22, col: "rgba(230,220,200,.8)", kind: "dust", room, r: 4 + Math.random() * 4, g: -0.02 }); }
    ring(x, y, room, r, col) { this.fx.push({ x, y, life: 12, max: 12, col, kind: "ring", room, r }); }
    pop(s, x, y, room, col, scale = 1) { this.pops.push({ s, x, y, room, col, life: 50, max: 50, scale }); if (this.pops.length > 12) this.pops.shift(); }
    // ---------------------------------------------------------------- camera
    updateCamera(world, focus, dt) {
      const cam = this.cam;
      let fx = 0, fy = -200, room = cam.room;
      if (focus) { fx = focus.rx ?? focus.x; fy = focus.ry ?? focus.y; room = focus.room >= 0 ? focus.room : cam.room; }
      const R = C.rooms[room] || C.rooms[0];
      const vw = this.vw, vh = this.vh;
      const look = focus ? clamp((focus.vx || 0) * 10, -80, 80) + (focus.face || 0) * 30 : 0;
      let tx = fx - vw / 2 + look, ty = fy - vh * 0.6;
      const pad = 40;
      if (R.x1 - R.x0 + pad * 2 <= vw) tx = (R.x0 + R.x1) / 2 - vw / 2; else tx = clamp(tx, R.x0 - pad, R.x1 + pad - vw);
      const bottom = R.y1 + 34, top = R.outdoor ? R.y0 : R.y0 - 30;
      if (bottom - top <= vh) ty = bottom - vh; else ty = clamp(ty, top, bottom - vh);
      if (!cam.init) { cam.x = tx; cam.y = ty; cam.init = true; }
      const changed = room !== cam.room; cam.room = room;
      if (changed) cam.blend = 1;
      const k = 1 - Math.exp(-dt * (cam.blend > 0 ? 16 : 9));
      cam.blend = Math.max(0, (cam.blend || 0) - dt * 3);
      cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
      cam.shake *= Math.pow(0.0015, dt); if (cam.shake < 0.2) cam.shake = 0;
      cam.sx = (Math.random() - 0.5) * cam.shake; cam.sy = (Math.random() - 0.5) * cam.shake;
    }
    // ---------------------------------------------------------------- frame
    frame(world, focus, dt, opt = {}) {
      this.t += dt; E().setTime(this.t);
      const ctx = this.ctx, cam = this.cam;
      this.updateCamera(world, focus, dt);
      const view = { x: cam.x + cam.sx, y: cam.y + cam.sy, w: this.vw, h: this.vh };
      const vp = this.vpRect();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save(); ctx.beginPath(); ctx.rect(vp.x, vp.y, vp.w, vp.h); ctx.clip();
      ctx.fillStyle = "#15131a"; ctx.fillRect(vp.x, vp.y, vp.w, vp.h);
      ctx.setTransform(this.scale, 0, 0, this.scale, vp.x - view.x * this.scale, vp.y - view.y * this.scale);
      const cur = cam.room, curR = C.rooms[cur];
      const visRooms = C.rooms.filter(r => r.x1 > view.x && r.x0 < view.x + view.w && r.y1 > view.y && r.y0 < view.y + view.h);
      const outdoorCur = curR.outdoor;
      const anyOutdoor = visRooms.some(r => r.outdoor);
      const Env = E();
      if (anyOutdoor) { Env.sky(ctx, view); Env.skyline(ctx, view); }
      for (const r of visRooms) {
        const P = Env.PAL[r.school === 1 ? 1 : 0];
        if (r.outdoor) { Env.outdoorGround(ctx, r, view); for (const d of C.decor) if (d.room === r.id) Env.decor(ctx, d, P, view); continue; }
        if (outdoorCur) continue;
        Env.interior(ctx, r, P, view);
        for (const d of C.decor) if (d.room === r.id) Env.decor(ctx, d, P, view);
      }
      if (outdoorCur) for (const b of BUILD) if (b.x1 > view.x && b.x0 < view.x + view.w && view.y + view.h > C.ROOF_Y) Env.facade(ctx, b.school, b.x0, b.x1, view);
      const hidden = (x0, y0, x1, y1) => outdoorCur && BUILD.some(b => x0 >= b.x0 - 1 && x1 <= b.x1 + 1 && y0 >= C.ROOF_Y + 1 && y1 <= 1);
      // structure
      for (const s of C.solids) {
        if (s.x1 < view.x - 30 || s.x0 > view.x + view.w + 30 || s.y1 < view.y - 30 || s.y0 > view.y + view.h + 30) continue;
        if (hidden(s.x0, s.y0, s.x1, s.y1)) continue;
        Env.cutSection(ctx, s, view);
      }
      // roof cap over facades
      if (outdoorCur) for (const b of BUILD) { Env.rect(ctx, b.x0, C.ROOF_Y, b.x1 - b.x0, 24, "#6b6570"); Env.rect(ctx, b.x0, C.ROOF_Y, b.x1 - b.x0, 4, "#9a948a"); }
      for (const p of world.plats()) {
        if (p.x1 < view.x || p.x0 > view.x + view.w) continue;
        if (hidden(p.x0, Math.min(p.y0, p.y1), p.x1, Math.max(p.y0, p.y1))) continue;
        Env.platform(ctx, p, Env.PAL[0]);
      }
      C.breakables.forEach(k => { if (k.x1 > view.x && k.x0 < view.x + view.w && !(hidden(k.x0, k.y0, k.x1, k.y1) && k.kind !== "window")) Env.breakable(ctx, k, world.breaks[k.id], view); });
      C.doors.forEach(d => {
        if (d.x1 < view.x - 60 || d.x0 > view.x + view.w + 60) return;
        if (hidden(d.x0, d.y0, d.x1, d.y1)) return;
        Env.door(ctx, d, world.doors[d.id], Env.PAL[d.school || 0]);
        const ra = C.rooms[d.a], rb = C.rooms[d.b];
        if (cur === d.a || (outdoorCur && rb.outdoor && !ra.outdoor && false)) Env.doorLabel(ctx, d, "a");
        if (cur === d.b) Env.doorLabel(ctx, d, "b");
      });
      for (const l of C.ladders) if (l.x1 > view.x && l.x0 < view.x + view.w) Env.ladder(ctx, l);
      for (const sw of C.switches) if (sw.x > view.x && sw.x < view.x + view.w && !hidden(sw.x, sw.y - 80, sw.x + 1, sw.y)) Env.lightSwitch(ctx, sw, world.lifts[sw.lift].y !== world.lifts[sw.lift].target);
      for (const a of world.anchors) if (a.kind !== "edge" && a.kind !== "ladder" && a.x > view.x && a.x < view.x + view.w && !hidden(a.x, a.y, a.x + 1, a.y + 1)) Env.anchorMark(ctx, a);
      for (const s of world.spills) if (!hidden(s.x0, s.y - 5, s.x1, s.y)) Env.spill(ctx, s);
      C.stands.forEach((st, i) => { if (st.x > view.x - 100 && st.x < view.x + view.w + 100 && !hidden(st.x, -10, st.x + 1, 0)) Env.bannerStand(ctx, st, i); });
      // entities
      const visible = (room, x, y) => {
        if (room === cur) return true;
        const r = C.rooms[room]; if (!r) return false;
        if (outdoorCur && r.outdoor) return true;
        return x > curR.x0 - 50 && x < curR.x1 + 50 && y > curR.y0 - 40 && y < curR.y1 + 40;
      };
      for (const p of world.props) if (visible(p.room, p.x, p.y) && p.x > view.x - 80 && p.x < view.x + view.w + 80) Env.prop(ctx, opt.interp ? Object.assign({}, p, opt.interp(p)) : p);
      for (const b of world.banners) if (b.state !== "carried" && visible(b.room, b.x, b.y)) Env.bannerFlag(ctx, b, this.t);
      const fighters = world.fighters.filter(f => f.state !== "dead" && visible(f.room, f.x, f.y));
      for (const f of fighters) this.shadow(ctx, world, f);
      for (const f of fighters) this.fighter(ctx, world, f, dt, opt);
      // wires
      for (const f of fighters) if (f.lasso && f.lasso.phase !== "wind") this.wire(ctx, f);
      this.drawFx(ctx, world, dt, visible);
      // fog over other rooms when indoors
      if (!outdoorCur) {
        ctx.fillStyle = "rgba(20,18,26,.86)";
        for (const r of visRooms) if (r.id !== cur) ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
      }
      // time-stop presentation (room-local)
      this.drawStops(ctx, world, view, visRooms, visible, opt);
      if (this.settings.hitboxes) this.debugBoxes(ctx, world);
      // labels: stagger tags that would overlap in a crowd
      const tags = fighters.filter(f => f.state !== "ko").sort((a, b) => a.x - b.x);
      const placed = [];
      for (const f of tags) {
        let lift = 0;
        for (const q of placed) if (Math.abs(q.x - f.x) < 62 && Math.abs(q.y - (f.y - lift)) < 15) lift += 16;
        f.tagLift = lift; placed.push({ x: f.x, y: f.y - lift });
      }
      for (const f of fighters) this.label(ctx, f, opt);
      this.drawPings(ctx, world, opt.team, view);
      this.drawPops(ctx, visible);
      // impact frame
      if (this.impact > 0 && this.settings.intense) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = `rgba(255,248,230,${0.05 * this.impact * (this.settings.flashes ? 1 : 0)})`; ctx.fillRect(vp.x, vp.y, vp.w, vp.h);
        this.impact--;
      }
      ctx.restore();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.view = view;
    }
    groundBelow(world, x, y) {
      let best = y + 400;
      for (const s of C.solids) if (x > s.x0 && x < s.x1 && s.y0 >= y - 1 && s.y0 < best) best = s.y0;
      for (const p of world.plats()) if (x >= p.x0 && x <= p.x1) { const py = world.surfaceY(p, x); if (py >= y - 1 && py < best) best = py; }
      return best;
    }
    shadow(ctx, world, f) {
      const gy = f.grounded ? f.y : this.groundBelow(world, f.x, f.y);
      const d = gy - f.y; if (d > 300) return;
      const k = 1 - d / 300;
      ctx.fillStyle = `rgba(20,14,26,${0.28 * k})`; ctx.beginPath(); ctx.ellipse(f.x, gy - 1, 16 * (0.6 + 0.4 * k), 3.5, 0, 0, 7); ctx.fill();
    }
    fighter(ctx, world, f, dt, opt) {
      const a = this.anim(f);
      const frozen = f.frozen;
      if (!frozen) {
        if (f.grounded && Math.abs(f.vx) > 0.3) a.dist += Math.abs(f.vx) * dt * 60;
        // hair spring follows velocity
        a.hvx += ((-f.vx * 0.18) - a.hairX) * 0.3; a.hvx *= 0.7; a.hairX += a.hvx;
        a.hvy += ((f.grounded ? 0 : clamp(f.vy * 0.08, -1, 1)) - a.hairY) * 0.25; a.hvy *= 0.72; a.hairY += a.hvy;
        a.vx = f.vx;
        if (f.state === "climb" && Math.abs(f.vy) > 0.1) a.climb += 1;
        a.blinkT -= dt; if (a.blinkT < 0) { a.wink = Math.random() < 0.25 && f.state === "stand"; a.blink = a.wink ? 0.45 : 0.12; a.blinkT = 2.5 + Math.random() * 3; }
        if (a.blink > 0) a.blink -= dt;
        a.sq *= 0.8;
      }
      const flash = f.spawnInv > 0 && Math.floor(this.t * 12) % 2 === 0;
      const tromb = !f.tromb;
      const alpha = f.state === "ko" ? Math.max(0.2, 1 - f.sf / 60) : flash ? 0.55 : 1;
      // carried banner on the back
      const b = world.banners.find(b => b.state === "carried" && b.carrier === f.id);
      if (b) { const fb = Object.assign({}, b, { x: f.x - f.face * 12, y: f.y - 10, face: f.face }); E().bannerFlag(ctx, fb, this.t); }
      const drawFn = this.settings.style === "min" && FT.CharMin ? FT.CharMin.drawOutlined : this.settings.style === "pixel" && FT.CharMin ? ((c, ff, o) => FT.CharMin.drawPixel(c, ff, o, 2)) : FT.Char.draw;
      const info = drawFn(ctx, f, { t: frozen ? 0 : this.t, anim: a, seat: f.seat, uniform: f.uniform, alpha, hasTromb: tromb, squash: a.sq, blink: a.blink > 0, wink: a.wink, smearColor: f.team ? "#ffe2bf" : "#dceaff" });
      a.hand = info.hand;
      // held prop
      if (f.carry && f.carry.type === "prop") { const p = world.prop(f.carry.id); if (p) E().prop(ctx, p); }
      if (f.state === "counter" && f.counterLive) {
        ctx.save(); ctx.strokeStyle = "rgba(244,196,48,.85)"; ctx.lineWidth = 2; ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.ellipse(f.x, f.y - 38, 26, 42, 0, 0, 7); ctx.stroke(); ctx.restore();
      }
      if (f.state === "guard" || f.state === "gstun") {
        ctx.save(); ctx.strokeStyle = f.guardT <= 6 ? "rgba(124,242,255,.9)" : "rgba(160,210,255,.55)"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(f.x + f.face * 6, f.y - 36, 30, -1.2 * f.face + (f.face < 0 ? Math.PI : 0) - 0.3, 1.2 * f.face + (f.face < 0 ? Math.PI : 0) + 0.3); ctx.stroke(); ctx.restore();
      }
      if (f.state === "stopwind") {
        ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = "#f4c430"; ctx.lineWidth = 1.5;
        const k = f.sf / 10; ctx.beginPath(); ctx.arc(f.x, f.y - 40, 70 * (1 - k) + 6, 0, 7); ctx.stroke(); ctx.restore();
      }
    }
    wire(ctx, f) {
      const L = f.lasso, a = this.anim(f);
      const hx = a.hand ? a.hand[0] : f.x + f.face * 10, hy = a.hand ? a.hand[1] : f.y - 50;
      ctx.save(); ctx.lineCap = "round";
      const reel = L.phase === "reel";
      const mx = (hx + L.tx) / 2, my = (hy + L.ty) / 2 + (reel ? 0 : 14);
      ctx.strokeStyle = "#221c26"; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(mx, my, L.tx, L.ty); ctx.stroke();
      ctx.strokeStyle = reel ? "#f0b35a" : "#c98b3a"; ctx.lineWidth = 1.6; ctx.stroke();
      // hook / clip at the tip
      ctx.strokeStyle = "#9aa3ad"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(L.tx, L.ty, 3.5, 0, Math.PI * 1.5); ctx.stroke();
      if (reel) { ctx.strokeStyle = "rgba(255,230,170,.6)"; ctx.lineWidth = 1; for (let i = 1; i < 4; i++) { const t = (i / 4 + this.t * 2) % 1; ctx.beginPath(); ctx.arc(lerp(hx, L.tx, t), lerp(hy, L.ty, t), 1.4, 0, 7); ctx.stroke(); } }
      ctx.restore();
    }
    label(ctx, f, opt) {
      if (!this.settings.labels || f.state === "ko") return;
      const local = opt.localIds && opt.localIds.includes(f.id);
      const col = FT.Char.SEAT_COLORS[f.seat % 8];
      const y = f.y - 92 - (f.tagLift || 0);
      ctx.save();
      ctx.font = '800 9px "Archivo", Arial, sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const tag = (f.seat + 1) + " " + (f.label || f.name);
      const w = ctx.measureText(tag).width + 12;
      ctx.fillStyle = f.team ? "rgba(122,35,53,.9)" : "rgba(37,58,102,.9)";
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(f.x - w / 2, y - 7, w, 14, 4) : ctx.rect(f.x - w / 2, y - 7, w, 14); ctx.fill();
      ctx.fillStyle = col; ctx.fillRect(f.x - w / 2 + 3, y - 4, 3, 8);
      ctx.fillStyle = "#fff"; ctx.fillText(tag, f.x + 2, y + 0.5);
      if (local) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(f.x - 5, y + 9); ctx.lineTo(f.x + 5, y + 9); ctx.lineTo(f.x, y + 14); ctx.closePath(); ctx.fill(); }
      // tiny health pip line for everyone (readable in team fights)
      ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(f.x - 14, y + 16, 28, 3);
      ctx.fillStyle = f.hp > 35 ? "#7be07f" : "#ff7a5c"; ctx.fillRect(f.x - 14, y + 16, 28 * f.hp / 100, 3);
      ctx.restore();
    }
    drawFx(ctx, world, dt, visible) {
      const stopped = new Set(world.stops.map(s => s.room));
      for (const p of this.fx) {
        const fr = stopped.has(p.room);
        if (!fr) { p.life -= 1; if (p.vx !== undefined) { p.x += p.vx; p.y += p.vy; p.vy += p.g || 0; p.vx *= 0.92; } }
        if (!visible(p.room, p.x, p.y)) continue;
        const k = Math.max(0, p.life / p.max);
        ctx.save(); ctx.globalAlpha = k;
        if (p.kind === "star") {
          const r = p.r * (0.7 + (1 - k) * 0.5);
          ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? r * 0.38 : r * (i % 4 ? 0.8 : 1); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath();
          ctx.fillStyle = p.col; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = "#221c26"; ctx.stroke();
          ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, 7); ctx.fill();
        } else if (p.kind === "streak") { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.4 * k; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.dir * p.len * (1.4 - k), p.y); ctx.stroke(); }
        else if (p.kind === "ring") { ctx.strokeStyle = p.col; ctx.lineWidth = 2.5 * k; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.3 - k * 0.6), 0, 7); ctx.stroke(); }
        else if (p.kind === "spark") { ctx.strokeStyle = p.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5); ctx.stroke(); }
        else if (p.kind === "dust") { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.4 - k * 0.6), 0, 7); ctx.fill(); }
        else { ctx.translate(p.x, p.y); ctx.rotate(p.rot += fr ? 0 : 0.2); ctx.fillStyle = p.col; ctx.fillRect(-3, -1.5, 6, 3); }
        ctx.restore();
      }
      this.fx = this.fx.filter(p => p.life > 0);
    }
    drawPops(ctx, visible) {
      for (const p of this.pops) {
        p.life--; if (!visible(p.room, p.x, p.y)) continue;
        const k = p.life / p.max, s = (1 + (1 - k) * 0.15) * p.scale;
        ctx.save(); ctx.globalAlpha = Math.min(1, k * 2.5); ctx.translate(p.x, p.y - (1 - k) * 18); ctx.scale(s, s); ctx.rotate(-0.06);
        ctx.font = '900 15px "Archivo Black", "Arial Black", sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.lineWidth = 4; ctx.strokeStyle = "#221c26"; ctx.strokeText(p.s, 0, 0); ctx.fillStyle = p.col; ctx.fillText(p.s, 0, 0);
        ctx.restore();
      }
      this.pops = this.pops.filter(p => p.life > 0);
    }
    drawPings(ctx, world, team, view) {
      for (const p of world.pings) {
        if (p.team !== team || p.room !== this.cam.room) continue;
        const k = (p.until - world.tick) / 480;
        ctx.save(); ctx.globalAlpha = Math.min(1, k * 3);
        ctx.strokeStyle = FT.Char.SEAT_COLORS[(world.fighter(p.id) || {}).seat % 8 || 0]; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, 10 + Math.sin(this.t * 6) * 2, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x, p.y + 12); ctx.lineTo(p.x, p.y + 40); ctx.stroke();
        ctx.restore();
      }
    }
    drawStops(ctx, world, view, visRooms, visible, opt) {
      const fl = this.settings.flashes;
      for (const s of world.stops) {
        const r = C.rooms[s.room]; if (!visRooms.includes(r)) continue;
        if (s.room !== this.cam.room && !(r.outdoor && C.rooms[this.cam.room].outdoor)) continue;
        const full = s.kind === "full";
        const age = world.tick - s.start;
        ctx.save();
        ctx.beginPath(); ctx.rect(r.x0, r.y0 - 40, r.x1 - r.x0, r.y1 - r.y0 + 80); ctx.clip();
        ctx.globalCompositeOperation = "saturation"; ctx.fillStyle = "hsl(0,0%,50%)"; ctx.globalAlpha = full ? 0.92 : 0.78;
        ctx.fillRect(view.x, view.y, view.w, view.h);
        ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 1; ctx.fillStyle = full ? "#b9c6ea" : "#efd8b8";
        ctx.fillRect(view.x, view.y, view.w, view.h);
        ctx.globalCompositeOperation = "source-over";
        // still air: fine horizontal hairlines (full) or a camera-shutter frame (mini)
        if (full) {
          ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 1;
          for (let y = Math.floor(view.y / 6) * 6; y < view.y + view.h; y += 6) { ctx.beginPath(); ctx.moveTo(view.x, y); ctx.lineTo(view.x + view.w, y); ctx.stroke(); }
        } else {
          ctx.strokeStyle = "rgba(255,250,235,.9)"; ctx.lineWidth = 6; ctx.strokeRect(view.x + 10, view.y + 10, view.w - 20, view.h - 20);
        }
        ctx.restore();
        // the stopper keeps her colour; everything she holds lives in her time
        const f = world.fighter(s.owner);
        if (f && visible(f.room, f.x, f.y)) {
          this.fighter(ctx, world, f, 0, opt);
          if (f.lasso && f.lasso.phase !== "wind") this.wire(ctx, f);
          if (f.carry && f.carry.type === "fighter") { const o = world.fighter(f.carry.id); if (o) this.fighter(ctx, world, o, 0, opt); }
        }
        for (const p of world.props) if (p.personal > 0 && p.room === s.room) E().prop(ctx, p);
        // remaining-time arc at the stopper (small, not a clock face)
        if (f && full) {
          ctx.save(); ctx.strokeStyle = "#f4c430"; ctx.lineWidth = 3; ctx.globalAlpha = 0.9;
          ctx.beginPath(); ctx.arc(f.x, f.y - 104, 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (s.t / s.max)); ctx.stroke(); ctx.restore();
        }
      }
      // expanding wave at the moment time stops / resumes
      for (const w of this.stopFx) {
        w.t++;
        if (w.room !== this.cam.room) continue;
        const r = C.rooms[w.room];
        if (w.kind === "full" || w.kind === "mini") {
          const k = w.t / (w.kind === "full" ? 22 : 12);
          ctx.save(); ctx.globalAlpha = (1 - k) * 0.8 * fl; ctx.strokeStyle = w.kind === "full" ? "#e9f0ff" : "#fff3dc"; ctx.lineWidth = 3 + (1 - k) * 6;
          ctx.beginPath(); ctx.arc(w.x, w.y, k * (w.kind === "full" ? 900 : 260), 0, 7); ctx.stroke(); ctx.restore();
        }
      }
      this.stopFx = this.stopFx.filter(w => w.t < 24);
    }
    debugBoxes(ctx, world) {
      ctx.save(); ctx.lineWidth = 1;
      for (const f of world.fighters) {
        if (f.state === "dead") continue;
        const h = FT.Fighter.height(f);
        ctx.strokeStyle = f.inv > 0 || f.spawnInv > 0 ? "#7cf29b" : "#5ec4e8"; ctx.strokeRect(f.x - f.w / 2, f.y - h, f.w, h);
        for (const b of FT.Fighter.activeBoxes(f)) { ctx.fillStyle = "rgba(255,60,60,.35)"; ctx.fillRect(b.r.x0, b.r.y0, b.r.x1 - b.r.x0, b.r.y1 - b.r.y0); ctx.strokeStyle = "#ff3c3c"; ctx.strokeRect(b.r.x0, b.r.y0, b.r.x1 - b.r.x0, b.r.y1 - b.r.y0); }
      }
      for (const p of world.props) { ctx.strokeStyle = p.armed ? "#ff9a3c" : "rgba(255,255,255,.4)"; ctx.strokeRect(p.x - p.w / 2, p.y - p.h, p.w, p.h); }
      ctx.fillStyle = "#f4c430"; for (const a of world.anchors) { ctx.fillRect(a.x - 2, a.y - 2, 4, 4); }
      ctx.restore();
    }
  }
  FT.Renderer = Renderer;
})(globalThis);
