/* Environment painter: directly authored vector art for the two campuses and Maple Street.
   Flat, warm late-afternoon palette; interactables and exits stay legible. */
(function (g) {
  "use strict";
  const FT = g.FT, C = FT.campus;
  const INK = "#221c26";
  const PAL = [
    { wall: "#e9e0c9", wallSh: "#d9cfb5", wains: "#2d3f66", wainsHi: "#3d5285", trim: "#f3eee1", floor: "#b8875a", floorHi: "#c99b6c", tile: "#d2c8b3",
      brick: "#97503c", brickD: "#7b3f2f", mortar: "#b8775f", accent: "#2d3f66", accent2: "#bcd6ee", metal: "#8f9aa8", door: "#6a4a33", doorHi: "#83603f", gymFloor: "#d9a865", crest: "#2d3f66", crestT: "#e9eef6" },
    { wall: "#f3efe6", wallSh: "#e4ddd0", wains: "#e2772d", wainsHi: "#f08f45", trim: "#ffffff", floor: "#bdb4a6", floorHi: "#cbc3b6", tile: "#d8d1c4",
      brick: "#d9b48a", brickD: "#c49b70", mortar: "#e8cfae", accent: "#7a2335", accent2: "#f5c542", metal: "#9aa3ad", door: "#7a2335", doorHi: "#943047", gymFloor: "#e6bd85", crest: "#e2772d", crestT: "#fff3dc" }
  ];
  const pal = r => PAL[r.school === 1 ? 1 : 0];
  let T = 0;
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function ink(ctx, x, y, w, h, lw = 2) { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); }
  function text(ctx, s, x, y, size, col, align = "center", weight = "800") {
    ctx.fillStyle = col; ctx.font = `${weight} ${size}px "Archivo Black", "Arial Black", Arial, sans-serif`; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
  }
  // A window showing warm afternoon sky; light spills into the room.
  function windowPane(ctx, x, y, w, h, P, opts = {}) {
    const gr = ctx.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, opts.night ? "#5a6c8f" : "#a9cbe2"); gr.addColorStop(1, "#f7dcae");
    rect(ctx, x, y, w, h, gr);
    // distant trees through the glass
    ctx.fillStyle = "rgba(96,128,92,.55)";
    for (let i = 0; i < w; i += 26) { ctx.beginPath(); ctx.arc(x + i + 10, y + h - 6, 14 + rnd(i + x) * 8, Math.PI, 0); ctx.fill(); }
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.moveTo(x + w * 0.15, y); ctx.lineTo(x + w * 0.35, y); ctx.lineTo(x + w * 0.1, y + h); ctx.lineTo(x - w * 0.1 + 2, y + h); ctx.closePath(); ctx.fill();
    const mul = opts.mullions ?? Math.max(1, Math.round(w / 70));
    ctx.fillStyle = P.trim;
    for (let i = 1; i < mul; i++) ctx.fillRect(x + (w / mul) * i - 2, y, 4, h);
    if (h > 90) ctx.fillRect(x, y + h * 0.55, w, 4);
    ink(ctx, x, y, w, h, 3);
    rect(ctx, x - 6, y + h, w + 12, 7, P.trim); ink(ctx, x - 6, y + h, w + 12, 7, 1.5);
  }
  function lightShaft(ctx, x, y, w, h, drop, alpha = 0.16) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = "#ffe0a0";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w + drop * 0.6, y + h + drop); ctx.lineTo(x + drop * 0.6, y + h + drop); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function poster(ctx, x, y, w, h, hue, label) {
    const cols = [["#2d3f66", "#f3c64a"], ["#e2772d", "#fff3dc"], ["#3b8f6a", "#f7f1e1"], ["#c0392b", "#fdf2e3"], ["#6c4ab6", "#f3e9ff"]][hue % 5];
    rect(ctx, x, y, w, h, cols[0]); ink(ctx, x, y, w, h, 1.6);
    ctx.fillStyle = cols[1]; ctx.beginPath(); ctx.arc(x + w / 2, y + h * 0.42, Math.min(w, h) * 0.22, 0, 7); ctx.fill();
    if (label) text(ctx, label, x + w / 2, y + h * 0.82, Math.min(12, w / Math.max(3, label.length) * 1.5), cols[1]);
    rect(ctx, x + w / 2 - 3, y - 3, 6, 5, "#d9d2c3");
  }
  function lockers(ctx, x, y, w, h, P) {
    const n = Math.floor(w / 30);
    for (let i = 0; i < n; i++) {
      const lx = x + i * 30;
      rect(ctx, lx, y - h, 30, h, i % 2 ? P.accent : shade(P.accent, 0.08));
      ink(ctx, lx, y - h, 30, h, 1.5);
      ctx.fillStyle = "rgba(0,0,0,.25)"; for (let k = 0; k < 4; k++) ctx.fillRect(lx + 7, y - h + 10 + k * 5, 16, 2);
      rect(ctx, lx + 22, y - h * 0.55, 3, 10, "#d7dbe0");
    }
  }
  function shade(hex, a) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    r = Math.round(r * (1 - a)); g = Math.round(g * (1 - a)); b = Math.round(b * (1 - a));
    return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  function shelves(ctx, x, y, w, h, art) {
    rect(ctx, x, y - h, w, h, "#6b4a32"); ink(ctx, x, y - h, w, h, 2);
    const rows = Math.max(2, Math.floor(h / 38));
    for (let r = 0; r < rows; r++) {
      const sy = y - h + 6 + r * ((h - 6) / rows);
      rect(ctx, x + 4, sy + (h / rows) - 10, w - 8, 4, "#4f3524");
      let bx = x + 6, i = 0;
      while (bx < x + w - 10) {
        const bw = 5 + rnd(bx * 3 + r) * 6, bh = 16 + rnd(bx + r * 7) * 10;
        const cols = art ? ["#e2772d", "#3b8f6a", "#f5c542", "#7a2335", "#5ec4e8"] : ["#7a2335", "#2d3f66", "#3b6e4f", "#c9a24a", "#8a5a3c", "#5b6d8a"];
        rect(ctx, bx, sy + (h / rows) - 10 - bh, bw, bh, cols[(i++ + r) % cols.length]);
        bx += bw + 1;
      }
    }
  }
  // ---------------------------------------------------------------- room interiors
  function interior(ctx, r, P, view) {
    const x0 = r.x0, x1 = r.x1, y0 = r.y0, y1 = r.y1, h = y1 - y0;
    const wainsH = r.theme === "gym" ? 120 : 70;
    rect(ctx, x0, y0, x1 - x0, h, P.wall);
    // subtle vertical wall panels
    ctx.fillStyle = P.wallSh;
    for (let x = x0 + 120; x < x1; x += 240) ctx.fillRect(x, y0, 3, h - wainsH);
    // crown molding
    rect(ctx, x0, y0, x1 - x0, 10, P.trim); rect(ctx, x0, y0 + 10, x1 - x0, 3, "rgba(0,0,0,.12)");
    // wainscot
    if (r.theme !== "stair") {
      rect(ctx, x0, y1 - wainsH, x1 - x0, wainsH, P.wains);
      rect(ctx, x0, y1 - wainsH, x1 - x0, 5, P.wainsHi);
      ctx.fillStyle = "rgba(0,0,0,.1)"; for (let x = x0 + 40; x < x1; x += 80) ctx.fillRect(x, y1 - wainsH + 12, 2, wainsH - 20);
    } else {
      // stairwell: painted cinder block
      ctx.fillStyle = "rgba(0,0,0,.06)";
      for (let y = y0 + 20; y < y1; y += 24) for (let x = x0 + ((y / 24) % 2 ? 0 : 24); x < x1; x += 48) ctx.fillRect(x, y, 46, 2);
      rect(ctx, x0, y1 - 40, x1 - x0, 40, P.wains);
    }
    // floor surface strip (the visible top of the slab)
    const fl = r.theme === "gym" ? P.gymFloor : r.theme === "hall" || r.theme === "stair" ? P.tile : P.floor;
    rect(ctx, x0, y1 - 6, x1 - x0, 6, shade(fl, 0.15));
  }
  function outdoorGround(ctx, r, view) {
    const x0 = r.x0, x1 = r.x1;
    if (r.theme === "street") {
      rect(ctx, x0, -22, x1 - x0, 22, "#8f8a84");
      rect(ctx, x0, -24, x1 - x0, 4, "#b8b2a8");
      ctx.fillStyle = "#c9c3b8"; for (let x = x0; x < x1; x += 60) ctx.fillRect(x, -22, 2, 22);
    } else if (r.theme === "courtyard") {
      rect(ctx, x0, -14, x1 - x0, 14, "#6f9a5a");
      ctx.fillStyle = "#86b06d"; for (let x = x0; x < x1; x += 9) ctx.fillRect(x, -16 - rnd(x) * 4, 2, 4);
      rect(ctx, x0, -14, x1 - x0, 3, "#5d874b");
    }
  }
  function sky(ctx, view) {
    const gr = ctx.createLinearGradient(0, view.y, 0, view.y + view.h);
    const top = -1640, k0 = (view.y - top) / 1640, k1 = (view.y + view.h - top) / 1640;
    const c = t => { // afternoon sky: blue high, warm gold near the horizon
      t = Math.max(0, Math.min(1, t));
      const a = [128, 178, 222], b = [250, 214, 160];
      return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t * t)).join(",")})`;
    };
    gr.addColorStop(0, c(k0)); gr.addColorStop(1, c(k1));
    rect(ctx, view.x, view.y, view.w, view.h, gr);
    // soft sun disc low in the west
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = "#fff1c9";
    ctx.beginPath(); ctx.arc(view.x + view.w * 0.2, -260, 90, 0, 7); ctx.fill(); ctx.restore();
    // clouds (slow drift)
    ctx.fillStyle = "rgba(255,255,255,.55)";
    for (let i = 0; i < 18; i++) {
      const cx = ((i * 913 + T * 4) % 15600) - 400, cy = -1500 + rnd(i) * 700;
      if (cx < view.x - 200 || cx > view.x + view.w + 200) continue;
      ctx.beginPath(); ctx.ellipse(cx, cy, 70, 16, 0, 0, 7); ctx.ellipse(cx + 40, cy - 10, 40, 16, 0, 0, 7); ctx.fill();
    }
  }
  function skyline(ctx, view) {
    // distant suburb: parallax rooftops and trees (drawn in screen-relative world space)
    const par = 0.35, base = view.y < -900 ? view.y + view.h * 0.8 : -10;
    ctx.save();
    for (let layer = 0; layer < 2; layer++) {
      const k = layer ? 0.55 : par, col = layer ? "#a7b59a" : "#c3c7b3";
      const off = view.x * (1 - k);
      ctx.fillStyle = col;
      for (let i = Math.floor((view.x - off) / 140) - 1; i < (view.x + view.w - off) / 140 + 1; i++) {
        const x = i * 140 + off, hh = 50 + rnd(i * 3 + layer) * 70;
        if (rnd(i + layer * 50) > 0.45) { ctx.fillRect(x, base - hh, 110, hh); ctx.beginPath(); ctx.moveTo(x - 8, base - hh); ctx.lineTo(x + 55, base - hh - 34); ctx.lineTo(x + 118, base - hh); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(x + 60, base - hh * 0.8, 40 + rnd(i) * 20, 0, 7); ctx.fill(); ctx.fillRect(x + 56, base - hh * 0.8, 8, hh * 0.8); }
      }
    }
    ctx.restore();
  }
  // Exterior face of a school building, seen from outdoors.
  function facade(ctx, school, x0, x1, view) {
    const P = PAL[school];
    const y0 = C.ROOF_Y, y1 = 0;
    rect(ctx, x0, y0, x1 - x0, y1 - y0, P.brick);
    if (school === 0) {
      ctx.fillStyle = P.brickD;
      for (let y = y0 + 8; y < y1; y += 16) for (let x = x0 + ((y / 16) % 2 ? 0 : 20); x < x1; x += 40) {
        if (x < view.x - 40 || x > view.x + view.w + 40 || y < view.y - 20 || y > view.y + view.h + 20) continue;
        ctx.fillRect(x, y, 38, 2); ctx.fillRect(x + 38, y - 14, 2, 14);
      }
    } else {
      ctx.fillStyle = P.brickD; for (let y = y0 + 60; y < y1; y += 120) ctx.fillRect(x0, y, x1 - x0, 3);
      rect(ctx, x0, y0, x1 - x0, 18, P.accent);
    }
    // window grid per floor
    for (const fy of [-540, 0]) {
      for (let x = x0 + 60; x < x1 - 120; x += 220) {
        if (x < view.x - 200 || x > view.x + view.w + 50) continue;
        windowPane(ctx, x, fy - 360, school ? 150 : 110, 170, P);
      }
      rect(ctx, x0, fy - 24, x1 - x0, 10, school ? P.accent : "#c8bba4");
    }
    // cornice and crest
    rect(ctx, x0 - 6, y0 - 4, x1 - x0 + 12, 14, school ? P.accent2 : "#d9cdb5"); ink(ctx, x0 - 6, y0 - 4, x1 - x0 + 12, 14, 2);
    const cx = school ? x0 + 260 : x1 - 260;
    if (cx > view.x - 300 && cx < view.x + view.w + 300) {
      rect(ctx, cx - 150, y0 + 40, 300, 46, P.crest); ink(ctx, cx - 150, y0 + 40, 300, 46, 2);
      text(ctx, school ? "SUNCREST HIGH SCHOOL" : "NORTHFIELD ACADEMY", cx, y0 + 64, 18, P.crestT);
    }
  }
  // ---------------------------------------------------------------- decor
  function decor(ctx, d, P, view) {
    const { x, y, w, h } = d;
    if (x > view.x + view.w + 40 || x + w < view.x - 40) return;
    const t = T;
    switch (d.kind) {
      case "gymfloor": {
        rect(ctx, x, y - 8, w, 8, P.gymFloor);
        ctx.strokeStyle = d.school ? "#7a2335" : "#2d3f66"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + w / 2, y - 8); ctx.lineTo(x + w / 2, y); ctx.stroke();
        break;
      }
      case "bleachers": {
        const steps = 18;
        for (let i = 0; i < steps; i++) {
          const sx = x + (i / steps) * w, sy = y - (i / steps) * h;
          rect(ctx, sx, sy - h / steps, w - (sx - x), h / steps, i % 2 ? "#8a6a4a" : "#9b7a56");
          rect(ctx, sx, sy - h / steps, w / steps + 2, 4, "#c7a57b");
        }
        ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y - h); ctx.stroke();
        // seated crowd silhouettes as painted banners would distract; keep the stands empty after school
        break;
      }
      case "banner_wall": {
        rect(ctx, x, y, w, h, P.crest); ink(ctx, x, y, w, h, 2.5);
        ctx.fillStyle = P.crestT;
        // emblem: owl or wildcat, built from simple shapes
        const cx = x + 60, cy = y + h / 2;
        if (!d.school) { ctx.beginPath(); ctx.ellipse(cx, cy + 6, 30, 36, 0, 0, 7); ctx.fill(); ctx.fillStyle = P.crest; ctx.beginPath(); ctx.arc(cx - 12, cy - 6, 9, 0, 7); ctx.arc(cx + 12, cy - 6, 9, 0, 7); ctx.fill(); ctx.fillStyle = "#f3c64a"; ctx.beginPath(); ctx.arc(cx - 12, cy - 6, 4, 0, 7); ctx.arc(cx + 12, cy - 6, 4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(cx - 4, cy + 4); ctx.lineTo(cx + 4, cy + 4); ctx.lineTo(cx, cy + 12); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(cx, cy + 4, 32, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(cx - 30, cy - 10); ctx.lineTo(cx - 22, cy - 40); ctx.lineTo(cx - 8, cy - 22); ctx.moveTo(cx + 30, cy - 10); ctx.lineTo(cx + 22, cy - 40); ctx.lineTo(cx + 8, cy - 22); ctx.fill(); ctx.fillStyle = P.crest; ctx.beginPath(); ctx.moveTo(cx - 16, cy); ctx.lineTo(cx - 4, cy + 2); ctx.lineTo(cx - 14, cy + 6); ctx.moveTo(cx + 16, cy); ctx.lineTo(cx + 4, cy + 2); ctx.lineTo(cx + 14, cy + 6); ctx.fill(); }
        text(ctx, d.text, x + 190, cy, 34, P.crestT);
        break;
      }
      case "hoop": {
        rect(ctx, x, y - h, 8, h, "#7d8792");
        rect(ctx, x + 6, y - h, 60, 44, "#f6f6f6"); ink(ctx, x + 6, y - h, 60, 44, 2); ink(ctx, x + 22, y - h + 16, 28, 20, 2);
        ctx.strokeStyle = "#e2602d"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x + 82, y - h + 40, 16, 4, 0, 0, 7); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 1; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + 82 + i * 6, y - h + 42); ctx.lineTo(x + 82 + i * 4, y - h + 64); ctx.stroke(); }
        break;
      }
      case "scoreboard": {
        rect(ctx, x, y, w, h, "#1d222b"); ink(ctx, x, y, w, h, 3);
        text(ctx, "HOME", x + 50, y + 22, 13, "#f3c64a"); text(ctx, "GUEST", x + w - 50, y + 22, 13, "#f3c64a");
        text(ctx, "00", x + 50, y + 62, 30, "#ff6a4a"); text(ctx, "00", x + w - 50, y + 62, 30, "#ff6a4a");
        text(ctx, "PERIOD 4", x + w / 2, y + 90, 10, "#9aa3ad");
        break;
      }
      case "pennants": {
        for (let i = 0; i < 6; i++) {
          const px = x + i * 60; ctx.fillStyle = i % 2 ? P.crest : P.accent2;
          ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px + 50, y); ctx.lineTo(px + 25, y + h); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
        }
        break;
      }
      case "windowsHigh": {
        for (let i = 0; i < 5; i++) { windowPane(ctx, x + i * 250, y, 200, h, P, { mullions: 4 }); lightShaft(ctx, x + i * 250, y + h, 200, 40, 700, 0.09); }
        break;
      }
      case "windowsTall": windowPane(ctx, x, y - h, w, h, P); lightShaft(ctx, x, y, w, 20, 200, 0.12); break;
      case "clerestory": for (let i = 0; i * 230 < w; i++) { windowPane(ctx, x + i * 230, y, 170, h, P, { mullions: 3 }); lightShaft(ctx, x + i * 230, y + h, 170, 10, 360, 0.08); } break;
      case "spiritband": { const cols = d.school ? ["#e2772d", "#7a2335", "#f5c542"] : ["#253a66", "#bcd6ee", "#f3eee1"]; for (let i = 0; i < w; i += 60) { ctx.fillStyle = cols[(i / 60) % 3]; ctx.beginPath(); ctx.moveTo(x + i, y); ctx.lineTo(x + i + 60, y); ctx.lineTo(x + i + 30, y + h); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); } text(ctx, d.text, x + w / 2, y + h + 26, 22, d.school ? "#7a2335" : "#2d3f66"); break; }
      case "windowsRow": windowPane(ctx, x, y, w, h, P); lightShaft(ctx, x, y + h, w, 10, 300, 0.12); break;
      case "lockers": lockers(ctx, x, y, w, h, P); break;
      case "trophy": {
        rect(ctx, x, y - h, w, h, "#5d4330"); ink(ctx, x, y - h, w, h, 2);
        rect(ctx, x + 8, y - h + 8, w - 16, h - 30, "rgba(190,220,235,.55)");
        for (let i = 0; i < 4; i++) { const tx = x + 24 + i * 34; ctx.fillStyle = "#e8b54a"; ctx.fillRect(tx, y - 52, 10, 4); ctx.beginPath(); ctx.moveTo(tx - 6, y - 80); ctx.lineTo(tx + 16, y - 80); ctx.lineTo(tx + 8, y - 56); ctx.lineTo(tx + 2, y - 56); ctx.fill(); }
        ctx.fillStyle = "#c8a46a"; for (let i = 0; i < 3; i++) ctx.fillRect(x + 20 + i * 44, y - 120, 26, 18);
        break;
      }
      case "board": {
        rect(ctx, x, y, w, h, "#b98d5c"); ink(ctx, x, y, w, h, 2.5); rect(ctx, x + 8, y + 8, w - 16, h - 16, "#c9a274");
        text(ctx, d.text, x + w / 2, y + 22, 14, INK);
        const cols = ["#fff6a8", "#bfe3ff", "#ffc7d6", "#d5f5c6", "#ffffff"];
        for (let i = 0; i < 7; i++) { const nx = x + 16 + (i % 4) * 50, ny = y + 40 + Math.floor(i / 4) * 34; ctx.save(); ctx.translate(nx + 18, ny + 12); ctx.rotate((rnd(i + x) - 0.5) * 0.2); rect(ctx, -18, -12, 36, 26, cols[i % 5]); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(-12, -4, 24, 2); ctx.fillRect(-12, 2, 18, 2); ctx.restore(); }
        break;
      }
      case "poster": poster(ctx, x, y, w, h, d.hue || 0, d.text); break;
      case "glasswall": {
        for (let i = 0; i < 4; i++) windowPane(ctx, x + i * 150, y - h, 140, h - 80, P, { mullions: 2 });
        lightShaft(ctx, x, y - 80, w, 10, 160, 0.12);
        break;
      }
      case "planter": rect(ctx, x, y - h, w, h, "#8a8f96"); ink(ctx, x, y - h, w, h, 2); ctx.fillStyle = "#5f8f4e"; for (let i = 0; i < w; i += 16) { ctx.beginPath(); ctx.arc(x + i + 8, y - h, 12, Math.PI, 0); ctx.fill(); } break;
      case "shelves": shelves(ctx, x, y, w, h, d.art); break;
      case "loft": {
        ctx.strokeStyle = "#6b4a32"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y - h + 6); ctx.lineTo(x + w, y - h + 6); ctx.stroke();
        for (let i = 0; i <= w; i += 24) { ctx.beginPath(); ctx.moveTo(x + i, y - h + 6); ctx.lineTo(x + i, y - h + 30); ctx.stroke(); }
        rect(ctx, x + 10, y - h + 40, 8, h - 40, "#6b4a32"); rect(ctx, x + w - 18, y - h + 40, 8, h - 40, "#6b4a32");
        // reading lamp
        rect(ctx, x + w / 2 - 2, y - h - 40, 4, 40, "#555"); ctx.fillStyle = "#3b8f6a"; ctx.beginPath(); ctx.moveTo(x + w / 2 - 16, y - h - 40); ctx.lineTo(x + w / 2 + 16, y - h - 40); ctx.lineTo(x + w / 2 + 8, y - h - 54); ctx.lineTo(x + w / 2 - 8, y - h - 54); ctx.fill();
        break;
      }
      case "easels": for (let i = 0; i < 3; i++) { const ex = x + i * 100; ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ex + 10, y); ctx.lineTo(ex + 40, y - h); ctx.lineTo(ex + 70, y); ctx.stroke(); rect(ctx, ex + 18, y - h + 10, 44, 50, ["#f6e7c8", "#cfe6f2", "#fbd9c4"][i]); ink(ctx, ex + 18, y - h + 10, 44, 50, 1.5); ctx.fillStyle = ["#e2772d", "#3b8f6a", "#6c4ab6"][i]; ctx.beginPath(); ctx.arc(ex + 40, y - h + 34, 12, 0, 7); ctx.fill(); } break;
      case "mural": {
        rect(ctx, x, y - h, w, h, "#fff3dc"); ink(ctx, x, y - h, w, h, 2.5);
        const cols = ["#e2772d", "#f5c542", "#7a2335", "#3b8f6a", "#5ec4e8"];
        for (let i = 0; i < 9; i++) { ctx.fillStyle = cols[i % 5]; ctx.beginPath(); ctx.arc(x + 40 + i * 48, y - h / 2 + Math.sin(i) * 40, 28 + rnd(i) * 18, 0, 7); ctx.fill(); }
        ctx.fillStyle = "#fff3dc"; ctx.fillRect(x + 20, y - h + 20, 260, 34); text(ctx, "SUNCREST ARTS", x + 150, y - h + 38, 20, "#7a2335");
        break;
      }
      case "stairs": {
        // stringer and steps follow the walkable slope exactly
        const sx0 = x, sx1 = x + w, n = 27;
        ctx.fillStyle = "#c8c1b3";
        ctx.beginPath(); ctx.moveTo(sx0, 0); ctx.lineTo(sx1, -540); ctx.lineTo(sx1, -500); ctx.lineTo(sx0 + 40, 0); ctx.closePath(); ctx.fill();
        for (let i = 0; i < n; i++) {
          const ax = sx0 + (i / n) * w, ay = -(i / n) * 540, bx = sx0 + ((i + 1) / n) * w, by = -((i + 1) / n) * 540;
          rect(ctx, ax, by, bx - ax + 1, ay - by, "#ddd6c8"); rect(ctx, ax, by, bx - ax + 1, 3, "#f2ede3");
          ctx.fillStyle = "#3a3a42"; ctx.fillRect(ax, by - 1, bx - ax, 1.5);
        }
        // handrail
        ctx.strokeStyle = "#7d8792"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx0 + 10, -46); ctx.lineTo(sx1, -580); ctx.stroke();
        ctx.lineWidth = 2; for (let i = 0; i <= 10; i++) { const px = sx0 + 10 + i * (w - 10) / 10, py = -46 - i * 534 / 10; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + 44); ctx.stroke(); }
        break;
      }
      case "walkway": {
        rect(ctx, x, y, w, 10, "#7d8792"); ctx.fillStyle = "#5d6570"; for (let i = 0; i < w; i += 10) ctx.fillRect(x + i, y + 2, 2, 6);
        ctx.strokeStyle = "#7d8792"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 44); ctx.lineTo(x + w, y - 44); ctx.stroke();
        ctx.lineWidth = 2; for (let i = 0; i <= w; i += 40) { ctx.beginPath(); ctx.moveTo(x + i, y - 44); ctx.lineTo(x + i, y); ctx.stroke(); }
        break;
      }
      case "exitsign": rect(ctx, x, y, w, h, "#b02a2a"); ink(ctx, x, y, w, h, 1.5); text(ctx, "EXIT", x + w / 2, y + h / 2 + 1, 11, "#fff"); break;
      case "chalkboard": {
        rect(ctx, x - 8, y - 8, w + 16, h + 16, "#8a6a4a"); rect(ctx, x, y, w, h, "#2f5144"); ink(ctx, x - 8, y - 8, w + 16, h + 16, 2.5);
        text(ctx, d.text, x + 20, y + 26, 16, "rgba(240,240,230,.85)", "left", "700");
        ctx.strokeStyle = "rgba(240,240,230,.7)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 24, y + 60); ctx.lineTo(x + 200, y + 60); ctx.moveTo(x + 24, y + 84); ctx.lineTo(x + 160, y + 84); ctx.moveTo(x + 24, y + 108); ctx.lineTo(x + 230, y + 108); ctx.stroke();
        text(ctx, "Unit 6: Reconstruction", x + 260, y + 120, 11, "rgba(240,240,230,.7)", "left", "600");
        rect(ctx, x, y + h, w, 6, "#8a6a4a");
        break;
      }
      case "counter": rect(ctx, x, y - h, w, h, d.food ? "#c9cfd6" : "#55606e"); rect(ctx, x - 4, y - h, w + 8, 8, d.food ? "#e8ecf0" : "#2f3640"); ink(ctx, x - 4, y - h, w + 8, h, 2); break;
      case "servery": {
        rect(ctx, x, y - h, w, h, "#c9cfd6"); ink(ctx, x, y - h, w, h, 2); rect(ctx, x, y - h, w, 10, "#e8ecf0");
        rect(ctx, x + 10, y - h - 110, w - 20, 90, "#9aa3ad"); rect(ctx, x + 14, y - h - 106, w - 28, 82, "#2c2f36");
        ctx.fillStyle = "#f5c542"; for (let i = 0; i < 4; i++) ctx.fillRect(x + 30 + i * 60, y - h + 14, 40, 10);
        break;
      }
      case "menu": rect(ctx, x, y, w, h, "#2c2f36"); ink(ctx, x, y, w, h, 2); text(ctx, "TODAY: TACO TUESDAY", x + w / 2, y + 22, 14, "#f5c542"); text(ctx, "fruit cup · milk · salad bar", x + w / 2, y + 52, 11, "#e8ecf0", "center", "600"); break;
      case "liftshaft": {
        ctx.fillStyle = "rgba(40,40,48,.18)"; ctx.fillRect(x, y - h, w, h);
        ctx.strokeStyle = "#5d6570"; ctx.lineWidth = 3; ctx.strokeRect(x, y - h, w, h);
        ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 12, y - h); ctx.lineTo(x + 12, y); ctx.moveTo(x + w - 12, y - h); ctx.lineTo(x + w - 12, y); ctx.stroke();
        break;
      }
      case "pegboard": {
        rect(ctx, x, y, w, h, "#c8a46a"); ink(ctx, x, y, w, h, 2);
        ctx.fillStyle = "rgba(0,0,0,.25)"; for (let i = 10; i < w; i += 14) for (let j = 10; j < h; j += 14) ctx.fillRect(x + i, y + j, 2, 2);
        const tools = ["#c0392b", "#2d3f66", "#7d8792", "#f5c542", "#3b8f6a"];
        for (let i = 0; i < 8; i++) { ctx.fillStyle = tools[i % 5]; ctx.fillRect(x + 16 + i * 34, y + 20 + (i % 3) * 10, 6, 46 - (i % 3) * 10); }
        ctx.strokeStyle = "#c98b3a"; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(x + w - 40, y + 40, 18 - i * 3, 14 - i * 3, 0, 0, 7); ctx.stroke(); }
        break;
      }
      case "bench": {
        if (d.band) { rect(ctx, x, y - h, w, 10, "#6b4a32"); for (let i = 0; i < 3; i++) rect(ctx, x + 20 + i * 70, y - h + 10, 8, h - 10, "#4f3524"); break; }
        rect(ctx, x, y - h, w, 12, "#7d8792"); ink(ctx, x, y - h, w, 12, 2); rect(ctx, x + 10, y - h + 12, 10, h - 12, "#5d6570"); rect(ctx, x + w - 20, y - h + 12, 10, h - 12, "#5d6570");
        // a half-built robot and a laptop on the bench
        rect(ctx, x + 40, y - h - 20, 44, 20, "#2d3f66"); ctx.fillStyle = "#f5c542"; ctx.fillRect(x + 46, y - h - 16, 8, 8); ctx.fillStyle = "#333"; ctx.beginPath(); ctx.arc(x + 48, y - h, 6, 0, 7); ctx.arc(x + 76, y - h, 6, 0, 7); ctx.fill();
        rect(ctx, x + 130, y - h - 4, 50, 4, "#9aa3ad"); rect(ctx, x + 134, y - h - 34, 42, 30, "#2c2f36"); rect(ctx, x + 137, y - h - 31, 36, 24, "#5ec4e8");
        break;
      }
      case "parkbench": rect(ctx, x, y - h + 18, w, 8, "#8a6a4a"); rect(ctx, x, y - h, w, 6, "#8a6a4a"); ink(ctx, x, y - h + 18, w, 8, 1.5); ctx.fillStyle = "#3b3f48"; ctx.fillRect(x + 10, y - h + 26, 6, h - 26); ctx.fillRect(x + w - 16, y - h + 26, 6, h - 26); ctx.fillRect(x + 8, y - h, 4, 20); ctx.fillRect(x + w - 12, y - h, 4, 20); break;
      case "crane": rect(ctx, x, y, w, 12, "#f5c542"); ctx.fillStyle = INK; for (let i = 0; i < w; i += 30) ctx.fillRect(x + i, y, 14, 12); ink(ctx, x, y, w, 12, 2); break;
      case "arena": rect(ctx, x, y - h, w, h, "#3b3f48"); ctx.strokeStyle = "#f5c542"; ctx.lineWidth = 3; ctx.strokeRect(x + 4, y - h + 4, w - 8, h - 8); break;
      case "risers": for (let i = 0; i < 3; i++) rect(ctx, x + i * 40, y - (i + 1) * 20, w - i * 80, 20, i % 2 ? "#8a6a4a" : "#9b7a56"); break;
      case "instruments": {
        for (let i = 0; i < 4; i++) { const ix = x + i * 64; rect(ctx, ix, y, 54, h, "#3a2a22"); ink(ctx, ix, y, 54, h, 2); }
        ctx.fillStyle = "#e8b54a"; ctx.beginPath(); ctx.arc(x + 28, y + 60, 16, 0, 7); ctx.fill(); ctx.fillRect(x + 90, y + 20, 8, 80); ctx.beginPath(); ctx.arc(x + 160, y + 70, 22, 0, 7); ctx.fill();
        break;
      }
      case "hvac": rect(ctx, x, y - h, w, h, "#a7afb8"); ink(ctx, x, y - h, w, h, 2.5); ctx.fillStyle = "#7d8792"; for (let i = 14; i < w - 10; i += 12) ctx.fillRect(x + i, y - h + 14, 6, h - 28); ctx.fillStyle = "#5d6570"; ctx.beginPath(); ctx.arc(x + w - 50, y - h / 2, 26, 0, 7); ctx.fill(); ctx.save(); ctx.translate(x + w - 50, y - h / 2); ctx.rotate(T * 6); ctx.fillStyle = "#a7afb8"; for (let k = 0; k < 3; k++) { ctx.rotate(2.09); ctx.fillRect(-3, 0, 6, 22); } ctx.restore(); break;
      case "tank": rect(ctx, x + 10, y - h, w - 20, h - 40, "#8f9aa8"); ink(ctx, x + 10, y - h, w - 20, h - 40, 2.5); for (let i = 0; i < 4; i++) rect(ctx, x + 16 + i * 40, y - 40, 6, 40, "#5d6570"); break;
      case "antenna": rect(ctx, x, y - h, w, h, "#7d8792"); ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.arc(x + w / 2, y - h, 5 + Math.sin(T * 4) * 1, 0, 7); ctx.fill(); ctx.strokeStyle = "#7d8792"; ctx.lineWidth = 2; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - 14 + i * 2, y - h + i * 40); ctx.lineTo(x + w + 14 - i * 2, y - h + i * 40); ctx.stroke(); } break;
      case "skylight": case "hatch": break; // drawn by the structure pass
      case "roofdeck": {
        rect(ctx, x, y - 6, w, 6, "#8d857c");
        ctx.fillStyle = "#a39a8e"; for (let i = 0; i < w; i += 7) { if (x + i < view.x - 10 || x + i > view.x + view.w + 10) continue; ctx.fillRect(x + i, y - 6 + (rnd(i) * 4 | 0), 3, 2); }
        // flashing along the edges
        rect(ctx, x, y - 30, 14, 30, "#9a948a"); ink(ctx, x, y - 30, 14, 30, 1.5);
        break;
      }
      case "vent": rect(ctx, x, y - h, w, h, "#a7afb8"); ink(ctx, x, y - h, w, h, 2); rect(ctx, x - 6, y - h - 10, w + 12, 10, "#8f9aa8"); ink(ctx, x - 6, y - h - 10, w + 12, 10, 2); break;
      case "dish": ctx.strokeStyle = "#7d8792"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y - h * 0.5); ctx.stroke(); ctx.fillStyle = "#e8ecf0"; ctx.beginPath(); ctx.ellipse(x + w / 2, y - h * 0.65, w / 2, h * 0.35, -0.5, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); break;
      case "solar": for (let i = 0; i < w; i += 70) { ctx.save(); ctx.translate(x + i, y); ctx.fillStyle = "#3b3f48"; ctx.fillRect(10, -26, 4, 26); ctx.fillRect(50, -40, 4, 40); ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(64, -46); ctx.lineTo(64, -40); ctx.lineTo(0, -18); ctx.closePath(); ctx.fillStyle = "#2d5f9e"; ctx.fill(); ctx.strokeStyle = "#bcd6ee"; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); } break;
      case "tennisball": ctx.fillStyle = "#d9f26a"; ctx.beginPath(); ctx.arc(x, y - 5, 5, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke(); break;
      case "fireescape": {
        // landing grating, rail, and a steel stair that follows the walkable slope exactly
        ctx.strokeStyle = "#3b3f48"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x, -586); ctx.lineTo(x + 240, -586); ctx.stroke();
        ctx.lineWidth = 2; for (let i = 0; i <= 240; i += 30) { ctx.beginPath(); ctx.moveTo(x + i, -586); ctx.lineTo(x + i, -540); ctx.stroke(); }
        const n = 22;
        for (let i = 0; i < n; i++) {
          const ax = x + 240 + (i / n) * 500, ay = -540 + (i / n) * 540, bx = x + 240 + ((i + 1) / n) * 500;
          rect(ctx, ax, ay - 2, bx - ax + 1, 5, "#4d525c");
        }
        ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 240, -540); ctx.lineTo(x + 740, 0); ctx.moveTo(x + 240, -586); ctx.lineTo(x + 740, -46); ctx.stroke();
        ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 30, -540); ctx.lineTo(x + 30, 0); ctx.moveTo(x + 230, -540); ctx.lineTo(x + 230, 0); ctx.stroke();
        break;
      }
      case "tree": {
        rect(ctx, x + w / 2 - 12, y - h * 0.7, 24, h * 0.7, "#6b4a32"); ink(ctx, x + w / 2 - 12, y - h * 0.7, 24, h * 0.7, 2);
        ctx.strokeStyle = "#6b4a32"; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x + w / 2, y - 220); ctx.lineTo(x + w / 2 - 70, y - 300); ctx.stroke();
        const sway = Math.sin(T * 0.8) * 3;
        for (const [ox, oy, r, c] of [[-60, -330, 70, "#5d874b"], [40, -360, 80, "#6f9a5a"], [-10, -410, 70, "#7cab64"], [70, -300, 50, "#5d874b"]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + w / 2 + ox + sway, y + oy, r, 0, 7); ctx.fill(); }
        break;
      }
      case "goal": {
        ctx.strokeStyle = "#e8eef4"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w, y - h); ctx.lineTo(x + w, y); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 1; for (let i = 6; i < w; i += 10) { ctx.beginPath(); ctx.moveTo(x + i, y - h); ctx.lineTo(x + i - 10, y); ctx.stroke(); }
        break;
      }
      case "flag": {
        rect(ctx, x, y - h, w, h, "#9aa3ad");
        const P2 = PAL[d.school]; const wv = T * 3;
        ctx.fillStyle = P2.crest; ctx.beginPath(); ctx.moveTo(x + w, y - h + 10);
        for (let i = 0; i <= 10; i++) ctx.lineTo(x + w + i * 9, y - h + 10 + Math.sin(wv + i * 0.6) * 4);
        for (let i = 10; i >= 0; i--) ctx.lineTo(x + w + i * 9, y - h + 60 + Math.sin(wv + i * 0.6) * 4);
        ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
        break;
      }
      case "mural_ext": rect(ctx, x, y, w, h, "#fff3dc"); ink(ctx, x, y, w, h, 2); ctx.fillStyle = "#e2772d"; ctx.beginPath(); ctx.arc(x + w / 2, y + h, 90, Math.PI, 0); ctx.fill(); text(ctx, "GO CATS", x + w / 2, y + 40, 26, "#7a2335"); break;
      case "house": {
        const c = d.hue ? ["#d9c7a6", "#8a5a3c"] : ["#b8c7d6", "#5b6d8a"];
        rect(ctx, x, y - h + 80, w, h - 80, c[0]); ink(ctx, x, y - h + 80, w, h - 80, 2);
        ctx.fillStyle = c[1]; ctx.beginPath(); ctx.moveTo(x - 20, y - h + 82); ctx.lineTo(x + w / 2, y - h); ctx.lineTo(x + w + 20, y - h + 82); ctx.closePath(); ctx.fill(); ctx.stroke();
        windowPane(ctx, x + 40, y - h + 110, 80, 70, PAL[0], { mullions: 2 }); windowPane(ctx, x + w - 120, y - h + 110, 80, 70, PAL[0], { mullions: 2 });
        rect(ctx, x + w / 2 - 26, y - 100, 52, 100, "#7a2335"); ink(ctx, x + w / 2 - 26, y - 100, 52, 100, 2);
        rect(ctx, x + 20, y - 30, 60, 30, "#5d874b"); // hedge
        break;
      }
      case "lamp": { rect(ctx, x, y - h, w, h, "#3b3f48"); ctx.strokeStyle = "#3b3f48"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + w / 2, y - h); ctx.quadraticCurveTo(x + w / 2 + 40, y - h - 20, x + w / 2 + 60, y - h + 4); ctx.stroke(); ctx.fillStyle = "#fff1c9"; ctx.beginPath(); ctx.ellipse(x + w / 2 + 60, y - h + 10, 14, 6, 0, 0, 7); ctx.fill(); break; }
      case "car": {
        ctx.fillStyle = "#5b7fa6"; ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x + 10, y - 46); ctx.lineTo(x + 50, y - 50); ctx.lineTo(x + 80, y - 76); ctx.lineTo(x + 190, y - 76); ctx.lineTo(x + 220, y - 50); ctx.lineTo(x + w, y - 44); ctx.lineTo(x + w, y - 20); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = "#cfe6f2"; ctx.beginPath(); ctx.moveTo(x + 88, y - 70); ctx.lineTo(x + 140, y - 70); ctx.lineTo(x + 140, y - 52); ctx.lineTo(x + 70, y - 52); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 148, y - 70); ctx.lineTo(x + 186, y - 70); ctx.lineTo(x + 206, y - 52); ctx.lineTo(x + 148, y - 52); ctx.closePath(); ctx.fill();
        for (const wx of [x + 50, x + 200]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(wx, y - 16, 16, 0, 7); ctx.fill(); ctx.fillStyle = "#9aa3ad"; ctx.beginPath(); ctx.arc(wx, y - 16, 7, 0, 7); ctx.fill(); }
        break;
      }
      case "shelter": rect(ctx, x, y - h, w, 10, "#3b3f48"); rect(ctx, x + 6, y - h + 10, 6, h - 10, "#3b3f48"); rect(ctx, x + w - 12, y - h + 10, 6, h - 10, "#3b3f48"); rect(ctx, x + 20, y - h + 20, w - 40, h - 70, "rgba(200,225,240,.45)"); ink(ctx, x + 20, y - h + 20, w - 40, h - 70, 1.5); rect(ctx, x + 30, y - 46, w - 60, 8, "#6b4a32"); poster(ctx, x + 40, y - h + 30, 60, 80, 4, "BUS 12"); break;
      case "billboard": rect(ctx, x + w / 2 - 6, y - h + 40, 12, h - 40, "#3b3f48"); rect(ctx, x - 20, y - h - 70, w + 40, 110, "#fff3dc"); ink(ctx, x - 20, y - h - 70, w + 40, 110, 2.5); text(ctx, "MAPLE JUNCTION", x + w / 2, y - h - 36, 18, "#2d3f66"); text(ctx, "Fall Festival · Oct 19", x + w / 2, y - h - 8, 12, "#7a2335", "center", "700"); break;
      case "signal": rect(ctx, x, y - h, w, h, "#3b3f48"); rect(ctx, x - 10, y - h, 32, 80, "#2c2f36"); ink(ctx, x - 10, y - h, 32, 80, 2); { const ph = Math.floor(T / 4) % 3; ["#ff5d5d", "#f5c542", "#7cf29b"].forEach((c, i) => { ctx.fillStyle = ph === i ? c : "#444"; ctx.beginPath(); ctx.arc(x + 6, y - h + 16 + i * 24, 8, 0, 7); ctx.fill(); }); } break;
      case "crosswalk": ctx.fillStyle = "rgba(255,255,255,.75)"; for (let i = 0; i < w; i += 40) ctx.fillRect(x + i, y - 20, 22, 18); break;
      case "hydrant": ctx.fillStyle = "#c0392b"; ctx.fillRect(x, y - h, w, h); ctx.beginPath(); ctx.arc(x + w / 2, y - h, w / 2, Math.PI, 0); ctx.fill(); ink(ctx, x, y - h, w, h, 1.5); break;
      case "sign": { const P2 = PAL[d.school]; rect(ctx, x + w / 2 - 4, y - h + 60, 8, h - 60, "#7d8792"); rect(ctx, x - 30, y - h, w + 60, 64, P2.crest); ink(ctx, x - 30, y - h, w + 60, 64, 2.5); text(ctx, d.text, x + w / 2, y - h + 22, 12, P2.crestT); text(ctx, d.school ? "→ Wildcats" : "Owls ←", x + w / 2, y - h + 44, 12, P2.crestT, "center", "700"); break; }
    }
  }
  // ---------------------------------------------------------------- structure (walls, slabs, platforms, doors)
  function cutSection(ctx, s, view) {
    if (s.mat === "air") return;
    const x0 = Math.max(s.x0, view.x - 20), x1 = Math.min(s.x1, view.x + view.w + 20), y0 = Math.max(s.y0, view.y - 20), y1 = Math.min(s.y1, view.y + view.h + 20);
    if (x1 <= x0 || y1 <= y0) return;
    if (s.kind === "ground") { rect(ctx, x0, y0, x1 - x0, y1 - y0, "#3b3530"); rect(ctx, x0, y0, x1 - x0, 6, "#4d4640"); return; }
    if (s.kind === "hvac") return;
    const col = s.mat === "concrete" ? "#5a5560" : s.mat === "metal" ? "#6b7280" : "#4d3d3a";
    rect(ctx, x0, y0, x1 - x0, y1 - y0, col);
    // section hatching
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = 2;
    for (let k = Math.floor((x0 + y0) / 14) * 14; k < x1 + (y1 - y0) + 14; k += 14) { ctx.beginPath(); ctx.moveTo(k - (y0), y0); ctx.lineTo(k - y1, y1); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0);
    if (s.kind === "slab") rect(ctx, x0, s.y0, x1 - x0, 4, "#8d857c");
    if (s.kind === "parapet") rect(ctx, x0, s.y0, x1 - x0, 5, "#9a948a");
  }
  function platform(ctx, p, P) {
    const x0 = p.x0, x1 = p.x1;
    switch (p.kind) {
      case "bleachers": case "stairs": case "firestairs": return; // painted as decor along the slope
      case "balcony": case "fire": case "walkway": {
        rect(ctx, x0, p.y0, x1 - x0, 10, p.kind === "balcony" ? "#8a6a4a" : "#5d6570"); ink(ctx, x0, p.y0, x1 - x0, 10, 1.5);
        if (p.kind === "balcony") { ctx.strokeStyle = "#7d8792"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, p.y0 - 40); ctx.lineTo(x1, p.y0 - 40); ctx.stroke(); ctx.lineWidth = 1.5; for (let x = x0; x <= x1; x += 20) { ctx.beginPath(); ctx.moveTo(x, p.y0 - 40); ctx.lineTo(x, p.y0); ctx.stroke(); } }
        return;
      }
      case "hoop": rect(ctx, x0, p.y0, x1 - x0, 10, "#7d8792"); ink(ctx, x0, p.y0, x1 - x0, 10, 1.5); for (let i = 0; i < 3; i++) rect(ctx, x0 + 10, p.y0 - 14 - i * 14, x1 - x0 - 20, 14, i % 2 ? "#2d6fb0" : "#c0392b"); return;
      case "trophy": rect(ctx, x0, p.y0, x1 - x0, 6, "#3e2c20"); return;
      case "shelf": rect(ctx, x0, p.y0, x1 - x0, 8, "#4f3524"); return;
      case "loft": rect(ctx, x0, p.y0, x1 - x0, 12, "#6b4a32"); ink(ctx, x0, p.y0, x1 - x0, 12, 1.5); return;
      case "counter": return;
      case "bench": return;
      case "tree": return;
      case "tank": rect(ctx, x0, p.y0, x1 - x0, 6, "#5d6570"); return;
      case "car": case "shelter": case "billboard": return;
      case "lift": {
        rect(ctx, x0, p.y0, x1 - x0, 12, "#f5c542"); ctx.fillStyle = INK; for (let i = 0; i < x1 - x0; i += 16) ctx.fillRect(x0 + i, p.y0 + 2, 8, 8); ink(ctx, x0, p.y0, x1 - x0, 12, 2);
        ctx.strokeStyle = "#3b3f48"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + 12, p.y0); ctx.lineTo(x0 + 12, p.y0 - 140); ctx.moveTo(x1 - 12, p.y0); ctx.lineTo(x1 - 12, p.y0 - 140); ctx.moveTo(x0 + 12, p.y0 - 140); ctx.lineTo(x1 - 12, p.y0 - 140); ctx.stroke();
        return;
      }
      default: rect(ctx, x0, p.y0, x1 - x0, 8, "#7d8792"); ink(ctx, x0, p.y0, x1 - x0, 8, 1.5);
    }
  }
  function door(ctx, d, st, P, labels) {
    const x = d.x0, w = d.x1 - d.x0, y = d.y0, h = d.y1 - d.y0;
    // frame
    rect(ctx, x - 4, y - 8, w + 8, h + 8, "#3e3a40");
    rect(ctx, x, y, w, h, "#1f1b22");
    if (st.state === "broken") {
      ctx.save(); ctx.translate(x + w / 2, d.y1 - 4); ctx.rotate(1.4 * (st.dir || 1)); rect(ctx, -w / 2, -10, w, 10, P.door); ctx.restore();
      ctx.fillStyle = "#3e3a40"; ctx.fillRect(x, y + 10, 4, 18); return;
    }
    const open = st.state === "open" || st.state === "swing" ? Math.min(1, (st.state === "swing" ? 1 : 0.85)) : 0;
    const dw = w * (1 - open * 0.8);
    const dx = st.dir < 0 ? x + w - dw : x;
    rect(ctx, dx, y, dw, h, P.door); rect(ctx, dx + 3, y + 3, Math.max(1, dw - 6), 4, P.doorHi);
    if (dw > 18) { rect(ctx, dx + 8, y + 16, dw - 16, 30, "rgba(200,225,240,.7)"); ink(ctx, dx + 8, y + 16, dw - 16, 30, 1.2); ctx.fillStyle = "#d9d2c3"; ctx.fillRect(dx + dw - 9, y + h * 0.55, 4, 8); }
    ink(ctx, x - 4, y - 8, w + 8, h + 8, 2);
    // hp dents
    if (st.hp < 3) { ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.lineWidth = 1.2; for (let i = st.hp; i < 3; i++) { ctx.beginPath(); ctx.moveTo(dx + 6, y + 60 + i * 14); ctx.lineTo(dx + dw - 6, y + 66 + i * 14); ctx.stroke(); } }
  }
  function doorLabel(ctx, d, side, room) {
    // exit signage on the wall above each doorway: where it leads (factual, not a route hint)
    const other = C.rooms[side === "a" ? d.b : d.a];
    const x = side === "a" ? d.x0 - 8 : d.x1 + 8;
    const y = d.y0 - 30;
    ctx.font = '700 11px "Archivo", Arial, sans-serif';
    const w = ctx.measureText(other.short).width + 18;
    const bx = side === "a" ? x - w : x;
    rect(ctx, bx, y - 9, w, 18, "#24252c"); ctx.fillStyle = "#f4f1ea"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(other.short + (side === "a" ? " ›" : ""), bx + w / 2 + (side === "a" ? -2 : 2), y + 0.5);
    if (side !== "a") { ctx.fillText("‹", bx + 6, y + 0.5); }
  }
  function breakable(ctx, k, st, view) {
    const w = k.x1 - k.x0, h = k.y1 - k.y0;
    if (st.broken) {
      ctx.strokeStyle = "rgba(220,235,245,.6)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(k.x0, k.y0); ctx.lineTo(k.x0 + 8, k.y0 + 10); ctx.moveTo(k.x1, k.y0); ctx.lineTo(k.x1 - 10, k.y0 + 6); ctx.stroke();
      return;
    }
    const dmg = 1 - st.hp / C.breakables[k.id].hp;
    if (k.mat === "glass") {
      rect(ctx, k.x0, k.y0, w, h, "rgba(190,222,240,.85)"); ink(ctx, k.x0, k.y0, w, h, 2);
      ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillRect(k.x0 + 4, k.y0 + 4, Math.max(2, w * 0.2), Math.max(2, h * 0.3));
      if (k.kind === "skylight") { ctx.fillStyle = "#7d8792"; for (let i = 0; i <= w; i += 40) ctx.fillRect(k.x0 + i - 2, k.y0, 4, h); }
    } else {
      rect(ctx, k.x0, k.y0, w, h, "#8a6a4a"); ctx.fillStyle = "#6b4a32"; for (let i = 0; i < w; i += 20) ctx.fillRect(k.x0 + i, k.y0, 2, h); ink(ctx, k.x0, k.y0, w, h, 2);
    }
    if (dmg > 0.05) {
      ctx.strokeStyle = k.mat === "glass" ? "rgba(255,255,255,.9)" : "rgba(40,20,10,.7)"; ctx.lineWidth = 1.3;
      const cx = (k.x0 + k.x1) / 2, cy = (k.y0 + k.y1) / 2;
      for (let i = 0; i < 3 + dmg * 6; i++) { const a = i * 1.7; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * w * 0.5 * Math.min(1, dmg + 0.3), cy + Math.sin(a) * h * 0.6); ctx.stroke(); }
    }
  }
  function ladder(ctx, l) {
    ctx.strokeStyle = "#5d6570"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(l.x0, l.y0 - 30); ctx.lineTo(l.x0, l.y1); ctx.moveTo(l.x1, l.y0 - 30); ctx.lineTo(l.x1, l.y1); ctx.stroke();
    ctx.lineWidth = 2; for (let y = l.y1 - 12; y > l.y0 - 26; y -= 16) { ctx.beginPath(); ctx.moveTo(l.x0, y); ctx.lineTo(l.x1, y); ctx.stroke(); }
    // grab hoops above the top
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc((l.x0 + l.x1) / 2, l.y0 - 30, (l.x1 - l.x0) / 2, Math.PI, 0); ctx.stroke();
  }
  function lightSwitch(ctx, sw, active) {
    rect(ctx, sw.x - 9, sw.y - 74, 18, 26, "#e8e3d6"); ink(ctx, sw.x - 9, sw.y - 74, 18, 26, 1.5);
    rect(ctx, sw.x - 4, sw.y - 68, 8, 14, active ? "#f5c542" : "#c0392b");
    ctx.fillStyle = "#24252c"; ctx.font = '700 9px Arial'; ctx.textAlign = "center"; ctx.fillText("LIFT", sw.x, sw.y - 80);
  }
  // Anchors are real fixtures (lamps, pipes, ropes, hooks); the brass ring is where a wire can catch.
  function anchorMark(ctx, a) {
    const x = a.x, y = a.y;
    ctx.save(); ctx.lineCap = "round";
    switch (a.kind) {
      case "light": case "projector": {
        ctx.strokeStyle = "#3b3f48"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 60); ctx.lineTo(x, y); ctx.stroke();
        if (a.kind === "projector") { rect(ctx, x - 22, y + 2, 44, 18, "#e8e3d6"); ink(ctx, x - 22, y + 2, 44, 18, 2); ctx.fillStyle = "#3b3f48"; ctx.beginPath(); ctx.arc(x + 14, y + 11, 5, 0, 7); ctx.fill(); break; }
        ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x - 26, y + 22); ctx.lineTo(x + 26, y + 22); ctx.lineTo(x + 12, y + 4); ctx.lineTo(x - 12, y + 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#2d3f66"; ctx.beginPath(); ctx.moveTo(x - 23, y + 20); ctx.lineTo(x + 23, y + 20); ctx.lineTo(x + 10, y + 6); ctx.lineTo(x - 10, y + 6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,236,180,.95)"; ctx.fillRect(x - 18, y + 20, 36, 3);
        ctx.globalAlpha = 0.1; ctx.fillStyle = "#ffe6a8"; ctx.beginPath(); ctx.moveTo(x - 18, y + 22); ctx.lineTo(x + 18, y + 22); ctx.lineTo(x + 90, y + 260); ctx.lineTo(x - 90, y + 260); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        break;
      }
      case "chandelier": {
        ctx.strokeStyle = "#5d4330"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 50); ctx.lineTo(x, y + 8); ctx.moveTo(x - 40, y + 20); ctx.quadraticCurveTo(x, y + 4, x + 40, y + 20); ctx.stroke();
        for (const dx of [-40, -14, 14, 40]) { ctx.fillStyle = "#fff1c9"; ctx.beginPath(); ctx.arc(x + dx, y + 24, 5, 0, 7); ctx.fill(); }
        break;
      }
      case "pipe": rect(ctx, x - 70, y - 4, 140, 9, "#8f9aa8"); ink(ctx, x - 70, y - 4, 140, 9, 1.5); rect(ctx, x - 4, y - 40, 8, 36, "#7d8792"); break;
      case "rope": {
        ctx.strokeStyle = "#c8a46a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y - 440); ctx.lineTo(x, y + 160); ctx.stroke();
        ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = 1; for (let k = y - 430; k < y + 160; k += 9) { ctx.beginPath(); ctx.moveTo(x - 2.5, k); ctx.lineTo(x + 2.5, k + 5); ctx.stroke(); }
        ctx.fillStyle = "#c8a46a"; ctx.beginPath(); ctx.arc(x, y + 162, 6, 0, 7); ctx.fill();
        break;
      }
      case "crane": ctx.strokeStyle = "#3b3f48"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, y + 26); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 5, y + 32, 6, Math.PI, Math.PI * 0.2, true); ctx.stroke(); break;
      case "rail": rect(ctx, x - 3, y - 4, 6, 40, "#5d6570"); break;
    }
    ctx.strokeStyle = "#a8772a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.stroke();
    ctx.restore();
  }
  // ---------------------------------------------------------------- props
  function prop(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y - p.h / 2);
    ctx.rotate(p.ang || 0);
    const K = FT.KINDS[p.kind], w = K[0], h = K[1];
    ctx.lineJoin = "round";
    const box = (c, x = -w / 2, y = -h / 2, ww = w, hh = h) => { rect(ctx, x, y, ww, hh, c); ink(ctx, x, y, ww, hh, 2); };
    switch (p.kind) {
      case "chair": {
        const c = p.variant === "lawn" ? "#3b8f6a" : "#2d6fb0";
        ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-10, 18); ctx.lineTo(-10, 0); ctx.lineTo(12, 0); ctx.lineTo(12, 18); ctx.moveTo(-10, 0); ctx.lineTo(-12, -18); ctx.stroke();
        ctx.strokeStyle = "#7d8792"; ctx.lineWidth = 2.5; ctx.stroke();
        box(c, -13, -2, 28, 5); box(c, -15, -19, 7, 18);
        break;
      }
      case "desk": {
        const lunch = p.variant === "lunch", table = p.variant === "table";
        ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-26, -14); ctx.lineTo(-26, 20); ctx.moveTo(26, -14); ctx.lineTo(26, 20); ctx.stroke();
        ctx.strokeStyle = "#7d8792"; ctx.lineWidth = 3; ctx.stroke();
        box(lunch ? "#e8ecf0" : table ? "#8a6a4a" : "#c49a6c", -32, -20, 64, 8);
        if (!lunch && !table) box("#9aa3ad", -24, -10, 48, 10);
        break;
      }
      case "book": box(["#7a2335", "#2d3f66", "#3b6e4f", "#c9a24a"][p.id % 4]); rect(ctx, -w / 2 + 2, -1, w - 4, 2, "#f3eee1"); break;
      case "can": box(p.variant === "paint" ? "#e2772d" : ["#c0392b", "#2d6fb0", "#3b8f6a"][p.id % 3]); rect(ctx, -w / 2, -h / 2, w, 3, "#cfd4da"); break;
      case "paint": box("#d9d2c3"); rect(ctx, -w / 2, -2, w, 6, ["#e2772d", "#5ec4e8", "#7a2335"][p.id % 3]); break;
      case "tray": box("#e2772d"); break;
      case "trashcan": box("#5d6570"); rect(ctx, -w / 2 - 2, -h / 2, w + 4, 5, "#7d8792"); ctx.fillStyle = "rgba(0,0,0,.25)"; for (let i = -9; i <= 9; i += 6) ctx.fillRect(i - 1, -h / 2 + 8, 2, h - 12); break;
      case "cone": ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-13, 15); ctx.lineTo(13, 15); ctx.lineTo(3, -16); ctx.lineTo(-3, -16); ctx.closePath(); ctx.fill(); ctx.fillStyle = p.variant === "wet" ? "#f5c542" : "#f08a2c"; ctx.beginPath(); ctx.moveTo(-11, 13.5); ctx.lineTo(11, 13.5); ctx.lineTo(2, -14.5); ctx.lineTo(-2, -14.5); ctx.closePath(); ctx.fill(); rect(ctx, -6, -2, 12, 4, "#fff"); break;
      case "ball": ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill(); ctx.fillStyle = "#e2702d"; ctx.beginPath(); ctx.arc(0, 0, 6.6, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6.6, 0); ctx.lineTo(6.6, 0); ctx.moveTo(0, -6.6); ctx.lineTo(0, 6.6); ctx.stroke(); break;
      case "lacrosse": ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill(); ctx.fillStyle = "#f4f4f6"; ctx.beginPath(); ctx.arc(0, 0, 5.6, 0, 7); ctx.fill(); break;
      case "vending": {
        box(p.school ? "#e2772d" : "#c0392b");
        rect(ctx, -w / 2 + 6, -h / 2 + 8, 36, 64, "#2c2f36");
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) rect(ctx, -w / 2 + 9 + c * 11, -h / 2 + 12 + r * 15, 8, 11, ["#5ec4e8", "#f5c542", "#7cf29b", "#f07aa0"][(r + c) % 4]);
        rect(ctx, w / 2 - 18, -h / 2 + 14, 10, 30, "#d9d2c3"); rect(ctx, -w / 2 + 6, h / 2 - 22, 40, 12, "#1d1b20");
        break;
      }
      case "locker": box("#2d3f66"); ctx.fillStyle = "rgba(0,0,0,.25)"; for (let k = 0; k < 4; k++) ctx.fillRect(-12, -h / 2 + 10 + k * 5, 24, 2); break;
      case "cart": {
        const food = p.variant === "food";
        box(food ? "#c9cfd6" : "#7d8792", -w / 2, -h / 2, w, h - 10);
        if (food) { rect(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, 6, "#e8ecf0"); } else { for (let i = 0; i < 3; i++) { ctx.fillStyle = "#e2702d"; ctx.beginPath(); ctx.arc(-20 + i * 20, -h / 2 - 6, 8, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); } }
        for (const wx of [-w / 2 + 10, w / 2 - 10]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(wx, h / 2 - 5, 5, 0, 7); ctx.fill(); }
        break;
      }
      case "bookcart": {
        box(p.variant === "supply" ? "#3b8f6a" : "#8a6a4a", -w / 2, -h / 2, w, h - 10);
        for (let i = 0; i < 6; i++) rect(ctx, -w / 2 + 6 + i * 8, -h / 2 + 4, 6, 18, ["#7a2335", "#2d3f66", "#c9a24a", "#3b6e4f"][i % 4]);
        for (const wx of [-w / 2 + 10, w / 2 - 10]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(wx, h / 2 - 5, 5, 0, 7); ctx.fill(); }
        break;
      }
      case "toolbox": box(p.variant === "case" ? "#2c2f36" : "#c0392b"); rect(ctx, -8, -h / 2 - 4, 16, 4, "#7d8792"); break;
      case "robot": box("#2d3f66", -w / 2, -h / 2, w, h - 8); rect(ctx, -w / 2 + 6, -h / 2 + 6, 10, 8, "#f5c542"); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-w / 2 + 10, h / 2 - 5, 6, 0, 7); ctx.arc(w / 2 - 10, h / 2 - 5, 6, 0, 7); ctx.fill(); rect(ctx, w / 2 - 8, -h / 2 - 10, 4, 10, "#7d8792"); break;
      case "stand": ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -h / 2 + 12); ctx.lineTo(0, h / 2); ctx.moveTo(-10, h / 2); ctx.lineTo(10, h / 2); ctx.stroke(); box("#3b3f48", -13, -h / 2, 26, 14); rect(ctx, -10, -h / 2 + 3, 20, 7, "#f3eee1"); break;
      case "easel": ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, h / 2); ctx.lineTo(0, -h / 2); ctx.lineTo(14, h / 2); ctx.stroke(); box("#fbd9c4", -14, -h / 2 + 6, 28, 26); break;
      case "trombone": FT.Char.drawTrombone(ctx, p.ext ? -15 : 3, -5, 0, p.ext, 1); break;
      case "led": FT.Char.ledPiece(ctx, 0, 0, p.variant, 1.1, 0, 1); break;
      case "debris": rect(ctx, -w / 2, -h / 2, w, h, p.variant === "glass" ? "rgba(200,230,245,.9)" : p.variant === "metal" ? "#7d8792" : "#8a6a4a"); break;
    }
    ctx.restore();
  }
  function spill(ctx, s) {
    ctx.save(); ctx.globalAlpha = Math.min(1, s.life / 120) * 0.7;
    ctx.fillStyle = s.kind === "paint" ? "#e2772d" : "#7a3b1f";
    ctx.beginPath(); ctx.ellipse((s.x0 + s.x1) / 2, s.y - 1, (s.x1 - s.x0) / 2, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.beginPath(); ctx.ellipse((s.x0 + s.x1) / 2 - 12, s.y - 2, 10, 1.2, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  function bannerStand(ctx, st, team, hasBanner) {
    const P = PAL[team];
    rect(ctx, st.x - 40, -10, 80, 10, "#3b3f48"); ink(ctx, st.x - 40, -10, 80, 10, 1.5);
    ctx.strokeStyle = P.crest; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(st.x - 56, -2); ctx.lineTo(st.x + 56, -2); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, "HOME", st.x, -16, 9, P.crest);
  }
  function bannerFlag(ctx, b, t) {
    const P = PAL[b.team];
    const x = b.x, y = b.y;
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 70); ctx.stroke();
    ctx.strokeStyle = "#d9d2c3"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 70); ctx.stroke();
    const dir = b.state === "carried" ? -(b.face || 1) : 1, wave = t * 6;
    ctx.fillStyle = P.crest; ctx.beginPath(); ctx.moveTo(x, y - 68);
    for (let i = 0; i <= 6; i++) ctx.lineTo(x + dir * i * 6, y - 68 + Math.sin(wave + i * 0.8) * 2.5);
    for (let i = 6; i >= 0; i--) ctx.lineTo(x + dir * i * 6, y - 40 + Math.sin(wave + i * 0.8) * 2.5 + (i === 6 ? -6 : 0));
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = P.crestT; ctx.font = '900 13px "Archivo Black", Arial'; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(b.team ? "S" : "N", x + dir * 17, y - 54);
    ctx.fillStyle = "#f3c64a"; ctx.beginPath(); ctx.arc(x, y - 72, 3.5, 0, 7); ctx.fill();
    ctx.restore();
  }
  FT.Env = {
    setTime(t) { T = t; }, PAL, sky, skyline, interior, outdoorGround, facade, decor, cutSection, platform, door, doorLabel, breakable, ladder, lightSwitch, anchorMark, prop, spill, bannerStand, bannerFlag, text, rect, ink, windowPane, shade
  };
})(globalThis);
