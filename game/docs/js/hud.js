/* In-match HUD drawn in screen space. Shows only what the local team could know. */
(function (g) {
  "use strict";
  const FT = g.FT, C = FT.campus;
  const NAVY = "#253a66", ORANGE = "#e2772d", BURG = "#7a2335", INK = "#1d1a22", PAPER = "#f6f1e7";
  const F = (w, s) => `${w} ${s}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
  const FB = s => `italic 900 ${s}px "Arial Black", "Segoe UI Black", "Helvetica Neue", Arial, sans-serif`;
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function fmt(ticks) { const s = Math.max(0, Math.ceil(ticks / 60)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function crest(ctx, x, y, r, team) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = team ? ORANGE : NAVY; ctx.beginPath(); ctx.moveTo(-r, -r); ctx.lineTo(r, -r); ctx.lineTo(r, r * 0.3); ctx.quadraticCurveTo(r, r, 0, r * 1.25); ctx.quadraticCurveTo(-r, r, -r, r * 0.3); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = team ? "#f5c542" : "#bcd6ee"; ctx.stroke();
    ctx.fillStyle = team ? "#fff3dc" : "#e9eef6"; ctx.font = FB(r * 1.1); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(team ? "S" : "N", 0, r * 0.05);
    ctx.restore();
  }
  function bannerText(w, b, team) {
    if (b.state === "stand") return "at home";
    if (b.state === "carried") { const c = w.fighter(b.carrier); return c ? "taken · " + (c.seat + 1) + " " + (c.label || c.name) : "taken"; }
    return "dropped · " + Math.ceil(b.timer / 60) + "s";
  }
  function draw(ctx, W, H, w, me, opt) {
    const s = Math.max(0.75, Math.min(1.6, H / 720));
    ctx.save(); ctx.scale(s, s);
    const VW = W / s, VH = H / s;
    if (w.opt.mode === "rivalry") scoreboard(ctx, VW, w, me);
    if (me) playerCard(ctx, 16, VH - 104, w, me, opt);
    if (me && w.opt.mode === "rivalry") team(ctx, 16, 14, w, me);
    feed(ctx, VW, w, opt);
    if (me && me.state === "dead") respawnNote(ctx, VW, VH, me);
    if (opt.practice) practice(ctx, VW, VH, w, me, opt);
    if (opt.toast) toast(ctx, VW, VH, opt.toast);
    ctx.restore();
  }
  function scoreboard(ctx, VW, w, me) {
    const cx = VW / 2, y = 12, wd = 360;
    ctx.save();
    // two colour blocks meeting at the clock
    ctx.fillStyle = NAVY; rr(ctx, cx - wd / 2, y, wd / 2 + 4, 46, 10); ctx.fill();
    ctx.fillStyle = BURG; rr(ctx, cx - 4, y, wd / 2 + 4, 46, 10); ctx.fill();
    ctx.fillStyle = ORANGE; ctx.fillRect(cx + 40, y + 40, wd / 2 - 50, 6);
    ctx.fillStyle = "#bcd6ee"; ctx.fillRect(cx - wd / 2 + 10, y + 40, wd / 2 - 50, 6);
    ctx.fillStyle = PAPER; rr(ctx, cx - 44, y - 2, 88, 50, 9); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    const low = w.match.time < 60 * 60;
    ctx.fillStyle = low ? "#c0392b" : INK; ctx.font = FB(22); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(fmt(w.match.time), cx, y + 22);
    ctx.font = F(800, 9); ctx.fillStyle = "#6b6570"; ctx.fillText("FIRST TO " + w.opt.captureLimit, cx, y + 39);
    crest(ctx, cx - wd / 2 + 26, y + 20, 13, 0); crest(ctx, cx + wd / 2 - 26, y + 20, 13, 1);
    ctx.font = FB(30); ctx.fillStyle = "#fff"; ctx.fillText(w.match.score[0], cx - 70, y + 22); ctx.fillText(w.match.score[1], cx + 70, y + 22);
    ctx.font = F(800, 10); ctx.fillStyle = "#cfe0f2"; ctx.textAlign = "left"; ctx.fillText("OWLS", cx - wd / 2 + 46, y + 14);
    ctx.textAlign = "right"; ctx.fillStyle = "#ffe0c4"; ctx.fillText("WILDCATS", cx + wd / 2 - 46, y + 14);
    // banner status strips (public objective information)
    ctx.font = F(700, 11); ctx.textBaseline = "middle";
    for (const t of [0, 1]) {
      const b = w.banners[t], txt = bannerText(w, b, t);
      const bx = t ? cx + 6 : cx - wd / 2, by = y + 54, bw = wd / 2 - 6;
      ctx.fillStyle = b.state === "stand" ? "rgba(29,26,34,.72)" : t ? "rgba(226,119,45,.95)" : "rgba(84,130,200,.95)";
      rr(ctx, bx, by, bw, 20, 6); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.fillText((t ? "Suncrest banner " : "Northfield banner ") + txt, bx + bw / 2, by + 10.5);
    }
    ctx.restore();
  }
  function bar(ctx, x, y, w, h, k, col, back = "rgba(0,0,0,.35)") { ctx.fillStyle = back; rr(ctx, x, y, w, h, h / 2); ctx.fill(); if (k > 0) { ctx.fillStyle = col; rr(ctx, x, y, Math.max(h, w * k), h, h / 2); ctx.fill(); } }
  function playerCard(ctx, x, y, w, f, opt) {
    const P = FT.fighters[f.char];
    const team = f.team;
    ctx.save();
    ctx.fillStyle = "rgba(246,241,231,.94)"; rr(ctx, x, y, 300, 90, 12); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = team ? BURG : NAVY; rr(ctx, x, y, 62, 90, 12); ctx.fill(); ctx.fillRect(x + 40, y, 22, 90);
    // portrait (live rig, idle pose)
    ctx.save(); ctx.beginPath(); rr(ctx, x, y, 62, 90, 12); ctx.clip();
    ctx.translate(x + 31, y + 132); ctx.scale(1.55, 1.55);
    FT.drawFighter(ctx, { x: 0, y: 0, face: 1, state: "stand", sf: 0, vx: 0, char: "canary", uniform: f.uniform, team: f.team }, { pose: FT.Char.POSES.idle, t: 0, seat: f.seat, uniform: f.uniform, fx: false, px: 2 });
    ctx.restore();
    ctx.fillStyle = FT.Char.SEAT_COLORS[f.seat % 8]; rr(ctx, x + 6, y + 6, 22, 18, 5); ctx.fill();
    ctx.fillStyle = INK; ctx.font = FB(12); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(f.seat + 1, x + 17, y + 15.5);
    ctx.textAlign = "left"; ctx.fillStyle = INK; ctx.font = FB(15); ctx.fillText((f.label || f.name).toUpperCase(), x + 72, y + 16);
    ctx.font = F(700, 10); ctx.fillStyle = "#6b6570"; ctx.fillText(C.rooms[f.room] ? C.rooms[f.room].name : "", x + 72, y + 31);
    // health
    const hk = f.hp / P.hp;
    bar(ctx, x + 72, y + 40, 216, 13, hk, hk > 0.35 ? (team ? ORANGE : "#4f7fd0") : "#d9534f", "rgba(29,26,34,.18)");
    ctx.fillStyle = INK; ctx.font = F(800, 10); ctx.textAlign = "right"; ctx.fillText(Math.ceil(f.hp), x + 286, y + 33);
    // abilities: time stop + four specials
    const myStop = w.stops.find(s => s.owner === f.id);
    const charging = f.state === "stopwind";
    const stopK = myStop ? myStop.t / myStop.max : f.stopCharge / P.stop.frames;
    const secs = ((myStop ? myStop.t : f.stopCharge)/60).toFixed(1);
    const icons = [
      ["E", (charging ? "REV " : f.state === "stopcast" ? "SET " : myStop ? "STOP " : f.stopCharge ? "BANK " : "HOLD ") + secs + "s", stopK, !!myStop || charging || f.state === "stopcast" || f.stopCharge >= P.stop.minCharge || f.stopCharge === 0, "#f4c430"],
      ["↓", "COUNTER", null, !myStop, "#f4c430"],
      ["→", "LEDS", null, true, "#ffb347"],
      ["•", f.tromb ? "SLIDE" : "TOSS", null, true, "#e8b54a"],
      ["↑", "NET", null, true, "#c98b3a"]
    ];
    icons.forEach(([k, label, kk, ready, col], i) => {
      const ix = x + 72 + i * 44, iy = y + 60;
      ctx.fillStyle = ready ? INK : "rgba(29,26,34,.35)"; rr(ctx, ix, iy, 40, 24, 6); ctx.fill();
      if (kk !== null && kk > 0) { ctx.fillStyle = col; ctx.globalAlpha = ready ? 1 : 0.8; rr(ctx, ix, iy + 20, 40 * Math.max(0, Math.min(1, kk)), 4, 2); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.fillStyle = ready ? "#fff" : "rgba(255,255,255,.6)"; ctx.font = F(900, 8); ctx.textAlign = "center"; ctx.fillText(label, ix + 20, iy + 9);
      ctx.font = F(900, 9); ctx.fillStyle = ready ? col : "rgba(255,255,255,.5)"; ctx.fillText(k === "E" ? (opt.abilityKey || "E") : "O" + (k === "•" ? "" : k), ix + 20, iy + 17.5);
    });
    if(f.state==="netted"){ctx.fillStyle=INK;ctx.font=F(900,12);ctx.textAlign="center";ctx.fillText("MASH TO ESCAPE  "+(f.netMash||0)+"/8",x+180,y+100);}
    if (f.banner >= 0) { ctx.fillStyle = f.banner ? ORANGE : NAVY; rr(ctx, x + 200, y + 6, 92, 18, 6); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = F(900, 10); ctx.textAlign = "center"; ctx.fillText("FLAG · I/B THROW", x + 246, y + 15.5); }
    ctx.restore();
  }
  function team(ctx, x, y, w, me) {
    const mates = w.fighters.filter(o => o.team === me.team && o !== me);
    ctx.save(); ctx.font = F(800, 10); ctx.textBaseline = "middle";
    mates.forEach((o, i) => {
      const yy = y + i * 24;
      ctx.fillStyle = "rgba(29,26,34,.62)"; rr(ctx, x, yy, 196, 20, 6); ctx.fill();
      ctx.fillStyle = FT.Char.SEAT_COLORS[o.seat % 8]; rr(ctx, x + 3, yy + 3, 16, 14, 4); ctx.fill();
      ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.fillText(o.seat + 1, x + 11, yy + 10.5);
      ctx.fillStyle = "#fff"; ctx.textAlign = "left";
      const st = o.state === "dead" ? "respawning " + Math.ceil(o.respawn / 60) + "s" : (C.rooms[o.room] || {}).short || "";
      ctx.fillText((o.label || o.name).slice(0, 10), x + 24, yy + 10.5);
      ctx.fillStyle = "#cfc8d8"; ctx.textAlign = "right"; ctx.fillText(st, x + 190, yy + 10.5);
      ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(x + 24, yy + 16, 70, 2); ctx.fillStyle = o.hp > 35 ? "#7be07f" : "#ff7a5c"; ctx.fillRect(x + 24, yy + 16, 70 * o.hp / 100, 2);
      if (o.banner >= 0) { ctx.fillStyle = "#f4c430"; ctx.beginPath(); ctx.arc(x + 100, yy + 10, 4, 0, 7); ctx.fill(); }
    });
    ctx.restore();
  }
  function feed(ctx, VW, w, opt) {
    const items = opt.feed || [];
    ctx.save(); ctx.font = F(800, 11); ctx.textBaseline = "middle"; ctx.textAlign = "right";
    items.slice(-5).forEach((it, i) => {
      const a = Math.min(1, it.life / 40);
      ctx.globalAlpha = a;
      const tw = ctx.measureText(it.text).width + 20;
      ctx.fillStyle = it.team === 1 ? "rgba(122,35,53,.88)" : it.team === 0 ? "rgba(37,58,102,.88)" : "rgba(29,26,34,.8)";
      rr(ctx, VW - 16 - tw, 14 + i * 24, tw, 20, 6); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillText(it.text, VW - 26, 24.5 + i * 24);
    });
    ctx.restore();
  }
  function respawnNote(ctx, VW, VH, me) {
    ctx.save(); ctx.fillStyle = "rgba(29,26,34,.8)"; rr(ctx, VW / 2 - 120, VH / 2 - 26, 240, 52, 12); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = FB(18); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("BACK IN " + Math.ceil(me.respawn / 60), VW / 2, VH / 2 - 4);
    ctx.font = F(700, 10); ctx.fillStyle = "#cfc8d8"; ctx.fillText(me.team ? "Respawning in the Suncrest gym" : "Respawning in the Northfield gym", VW / 2, VH / 2 + 15);
    ctx.restore();
  }
  function practice(ctx, VW, VH, w, me, opt) {
    if (!me) return;
    const x = VW - 330, y = 70;
    ctx.save(); ctx.fillStyle = "rgba(29,26,34,.82)"; rr(ctx, x, y, 314, 150, 10); ctx.fill();
    ctx.fillStyle = "#f4c430"; ctx.font = FB(12); ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText("PRACTICE · Tab for tools", x + 12, y + 16);
    ctx.font = F(700, 11); ctx.fillStyle = "#fff";
    const m = me.state === "attack" ? FT.fighters.canary.moves[me.move] : null;
    const lines = [
      "State: " + me.state + "  frame " + me.sf,
      m ? `${me.move} ${m.name}: ${m.s}f start · ${m.a} active · ${m.r} recovery` : "Move: —",
      "Last combo: " + (opt.lastCombo || "—"),
      "Dummy: " + (opt.dummy || "stand") + "  · hitboxes " + (opt.hitboxes ? "on" : "off"),
      "Speed " + Math.abs(me.vx).toFixed(1) + " / " + me.vy.toFixed(1) + " px/f",
      "Room: " + (C.rooms[me.room] || {}).name
    ];
    lines.forEach((l, i) => ctx.fillText(l, x + 12, y + 38 + i * 18));
    ctx.restore();
  }
  function toast(ctx, VW, VH, t) {
    ctx.save(); ctx.font = F(800, 12); const tw = ctx.measureText(t).width + 28;
    ctx.fillStyle = "rgba(29,26,34,.85)"; rr(ctx, VW / 2 - tw / 2, VH - 150, tw, 28, 8); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(t, VW / 2, VH - 136); ctx.restore();
  }
  // Campus map: factual layout, teammates, public banner state. No enemy positions.
  function map(ctx, W, H, w, me, hoverRoom) {
    const pad = 40, sx = (W - pad * 2) / C.TOTAL, sy = sx * 1.6;
    const oy = H / 2 + 1640 * sy / 2 - 40;
    ctx.save();
    ctx.fillStyle = "rgba(20,18,26,.9)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff"; ctx.font = FB(22); ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText("CAMPUS MAP", pad, 26);
    ctx.font = F(600, 12); ctx.fillStyle = "#cfc8d8"; ctx.fillText("Click a room to ping it for your team (optional). Shows teammates and banners only.", pad, 56);
    const X = x => pad + x * sx, Y = y => oy + y * sy;
    const rooms = [];
    for (const r of C.rooms) {
      const x0 = X(r.x0), y0 = Y(r.y0), x1 = X(r.x1), y1 = Y(r.y1);
      ctx.fillStyle = r.school === 0 ? "rgba(84,130,200,.32)" : r.school === 1 ? "rgba(226,119,45,.32)" : "rgba(160,160,160,.25)";
      if (r.outdoor) ctx.fillStyle = r.school === 0 ? "rgba(84,130,200,.12)" : r.school === 1 ? "rgba(226,119,45,.12)" : "rgba(160,160,160,.12)";
      if (hoverRoom === r.id) ctx.fillStyle = "rgba(244,196,48,.45)";
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      ctx.fillStyle = "#fff"; ctx.font = F(800, 10); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(r.short, (x0 + x1) / 2, r.outdoor ? Y(-60) - 12 : (y0 + y1) / 2);
      rooms.push({ id: r.id, x0, y0, x1, y1 });
    }
    // doors (with state), ladders, lift, breakables
    for (const d of C.doors) { const st = w.doors[d.id]; ctx.fillStyle = st.state === "broken" ? "#f4c430" : "#e9e3d6"; ctx.fillRect(X(d.x0) - 1, Y(d.y0), Math.max(3, X(d.x1) - X(d.x0) + 2), Y(d.y1) - Y(d.y0)); }
    for (const l of C.ladders) { ctx.strokeStyle = "#cfc8d8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(l.x0), Y(l.y0)); ctx.lineTo(X(l.x0), Y(l.y1)); ctx.stroke(); }
    for (const p of C.plats) if (p.y0 !== p.y1) { ctx.strokeStyle = "#cfc8d8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(p.x0), Y(p.y0)); ctx.lineTo(X(p.x1), Y(p.y1)); ctx.stroke(); }
    C.breakables.forEach(k => { ctx.fillStyle = w.breaks[k.id].broken ? "#f4c430" : "#8fd1f0"; ctx.fillRect(X(k.x0), Y(k.y0), Math.max(3, X(k.x1) - X(k.x0)), Math.max(3, Y(k.y1) - Y(k.y0))); });
    // banners
    for (const b of w.banners) { ctx.fillStyle = b.team ? ORANGE : "#7fb0f0"; ctx.beginPath(); ctx.moveTo(X(b.x), Y(b.y - 60)); ctx.lineTo(X(b.x) + 10, Y(b.y - 50)); ctx.lineTo(X(b.x), Y(b.y - 40)); ctx.fill(); ctx.fillRect(X(b.x) - 1, Y(b.y - 60), 2, Y(b.y) - Y(b.y - 60)); }
    // teammates
    for (const o of w.fighters) {
      if (!me || o.team !== me.team || o.state === "dead") continue;
      ctx.fillStyle = FT.Char.SEAT_COLORS[o.seat % 8]; ctx.beginPath(); ctx.arc(X(o.x), Y(o.y - 30), o === me ? 6 : 4.5, 0, 7); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = o === me ? 2 : 1; ctx.stroke();
    }
    for (const p of w.pings) if (me && p.team === me.team) { ctx.strokeStyle = "#f4c430"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y + 60), 9, 0, 7); ctx.stroke(); }
    ctx.restore();
    return { rooms, toWorld: (px, py) => ({ x: (px - pad) / sx, y: (py - oy) / sy }) };
  }
  FT.HUD = { draw, map, fmt, crest };
})(globalThis);
