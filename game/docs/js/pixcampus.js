/* Campus Reforged — pixel-art environment for all 17 areas.
   Static room art is painted once into world-aligned caches (art-pixel grid, PX = 1.5 world units).
   Physical objects (platform surfaces, doors, glass, ladders, lift, anchors, props) are painted from the
   real simulation data and keep an outlined "interactive" look; wall-plane decoration is flat,
   un-outlined and lower contrast so it never reads as something you can use. Render-only. */
(function (g) {
  "use strict";
  const FT = g.FT, C = FT.campus, K = FT.PixKit, { P, hash, Pen, M, foliage } = K;
  const X = v => Math.round(v / K.PX);
  const roomOf = (x, y) => C.rooms.findIndex(r => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1);
  const N = 0, S = 1;
  // School looks: same geometry, different architecture.
  const LOOK = [
    { name: "north", wall: P.plasterN, trim: P.wood, accent: P.navy, accent2: P.steel, floorHall: "terrazzo", metal: P.steel, crest: "owl" },
    { name: "south", wall: P.stucco, trim: P.orange, accent: P.orange, accent2: P.burg, floorHall: "concrete", metal: P.steel, crest: "cat" }
  ];
  // ------------------------------------------------------------------ shared pieces
  function windowPane(pen, x, y, w, h, school, opts = {}) {
    const c = pen.c, L = LOOK[school];
    if (school === N) {
      pen.r(x - 3, y - 3, w + 6, h + 6, P.wood[1]); pen.r(x - 2, y - 2, w + 4, h + 4, P.wood[3]); pen.h(x - 2, y - 2, w + 4, P.wood[5]);
      c.clearRect(x - pen.ox, y - pen.oy, w, h);
      // double-hung sashes: cream muntins
      const mid = y + Math.floor(h * 0.48);
      pen.r(x, mid - 1, w, 3, P.cream); pen.h(x, mid + 2, w, P.plasterN[1]);
      const cols = opts.cols || Math.max(2, Math.round(w / 18));
      for (let i = 1; i < cols; i++) pen.v(x + Math.round(w * i / cols), y, h, P.cream);
      pen.h(x, y + Math.floor(h * 0.24), w, P.cream); pen.h(x, y + Math.floor(h * 0.74), w, P.cream);
      if (opts.arch) for (let i = 0; i <= w; i++) { const t = (i / w) * 2 - 1, a = Math.round(Math.sqrt(1 - t * t) * 8); pen.v(x + i, y - 3 - a, a, P.wood[3]); if (i % 4 === 0) pen.p(x + i, y - 4 - a, P.wood[5]); }
      pen.r(x - 4, y + h + 3, w + 8, 3, P.cream); pen.h(x - 4, y + h + 6, w + 8, P.plasterN[0]);
    } else {
      pen.r(x - 2, y - 2, w + 4, h + 4, P.steel[1]);
      c.clearRect(x - pen.ox, y - pen.oy, w, h);
      const cols = opts.cols || Math.max(1, Math.round(w / 34));
      for (let i = 1; i < cols; i++) { pen.r(x + Math.round(w * i / cols) - 1, y, 2, h, P.steel[1]); pen.h(x + Math.round(w * i / cols) - 1, y, 2, P.orange[4]); }
      if (h > 40) pen.r(x, y + Math.floor(h * 0.62), w, 2, P.steel[1]);
      pen.r(x - 2, y + h + 2, w + 4, 2, P.steel[3]);
    }
    if (opts.opaque) { pen.r(x, y, w, h, P.glass[0]); pen.dither(x, y, w, Math.floor(h * 0.5), P.glass[1], 2); pen.r(x, y + h - 4, w, 4, "#3d5f74"); }
    // glare: two thin diagonal streaks, deliberately sparse
    c.fillStyle = "rgba(255,255,255,0.42)";
    for (let i = 0; i < h; i++) { const sx = x + 4 + Math.floor(i * 0.6); if (sx + 2 < x + w) c.fillRect(sx - pen.ox, y + i - pen.oy, 2, 1); const sx2 = sx + 9; if (sx2 < x + w && i % 3) c.fillRect(sx2 - pen.ox, y + i - pen.oy, 1, 1); }
    c.fillStyle = school === N ? "rgba(255,226,170,0.10)" : "rgba(255,210,160,0.08)"; c.fillRect(x - pen.ox, y - pen.oy, w, h);
  }
  // warm late-afternoon light falling from a window onto the wall and floor (dithered, not gradients)
  // warm late-afternoon light falling from a window: flat translucent parallelogram, brighter lip
  function sunShaft(pen, x, y, w, h, floorY, col = "rgba(255,232,180,0.11)") {
    const drop = floorY - (y + h), c = pen.c; c.fillStyle = col;
    for (let j = 0; j < drop; j++) c.fillRect(x + Math.round(j * 0.55) - pen.ox, y + h + j - pen.oy, w, 1);
    c.fillStyle = "rgba(255,240,205,0.16)"; c.fillRect(x + Math.round(drop * 0.55) - pen.ox, floorY - 8 - pen.oy, w, 8);
  }

  function aoBands(pen, x, y, w, h) {
    const c = pen.c; [0.22, 0.16, 0.11, 0.07, 0.04].forEach((a, i) => { c.fillStyle = `rgba(20,14,26,${a})`; c.fillRect(x - pen.ox, y + 10 + i - pen.oy, w, 1); });
    [0.05, 0.09, 0.14].forEach((a, i) => { c.fillStyle = `rgba(20,14,26,${a})`; c.fillRect(x - pen.ox, y + h - 15 + i - pen.oy, w, 1); });
  }

  function crest(pen, cx, cy, school, s = 1) {
    if (school === N) { // owl: navy shield, ice owl face
      pen.r(cx - 9 * s, cy - 10 * s, 18 * s, 16 * s, P.navy[2]); for (let i = 0; i < 6 * s; i++) pen.h(cx - 9 * s + i, cy + 6 * s + i, 18 * s - 2 * i, P.navy[2]);
      pen.r(cx - 8 * s, cy - 9 * s, 16 * s, 1 * s, P.navy[6]);
      pen.disc(cx - 4 * s, cy - 2 * s, 3 * s, P.navy[7]); pen.disc(cx + 4 * s, cy - 2 * s, 3 * s, P.navy[7]);
      pen.r(cx - 5 * s, cy - 3 * s, 2 * s, 2 * s, P.gold[3]); pen.r(cx + 3 * s, cy - 3 * s, 2 * s, 2 * s, P.gold[3]);
      pen.r(cx - 1 * s, cy + 1 * s, 2 * s, 3 * s, P.gold[4]);
      pen.r(cx - 9 * s, cy - 13 * s, 3 * s, 3 * s, P.navy[2]); pen.r(cx + 6 * s, cy - 13 * s, 3 * s, 3 * s, P.navy[2]);
    } else { // wildcat: orange sunburst disc, burgundy cat head
      for (let a = 0; a < 12; a++) { const ang = a / 12 * 6.283; pen.line(cx, cy, cx + Math.cos(ang) * 13 * s, cy + Math.sin(ang) * 13 * s, P.gold[3], s); }
      pen.disc(cx, cy, 9 * s, P.orange[3]); pen.disc(cx, cy + 1 * s, 6 * s, P.burg[3]);
      pen.r(cx - 6 * s, cy - 7 * s, 3 * s, 4 * s, P.burg[3]); pen.r(cx + 3 * s, cy - 7 * s, 3 * s, 4 * s, P.burg[3]);
      pen.r(cx - 3 * s, cy, 2 * s, 1 * s, P.gold[4]); pen.r(cx + 1 * s, cy, 2 * s, 1 * s, P.gold[4]); pen.r(cx - 1 * s, cy + 2 * s, 2 * s, 1 * s, P.orange[6]);
    }
  }
  function banner(pen, x, y, w, h, bg, fg, label, s = 1) {
    pen.r(x - 1, y - 2, w + 2, 2, P.steel[2]);
    pen.r(x, y, w, h, bg); pen.v(x, y, h, fg); pen.v(x + w - 1, y, h, fg);
    for (let i = 0; i < 4; i++) pen.h(x + i, y + h + i, w - 2 * i, bg);
    if (label) { const lines = label.split("|"); lines.forEach((t, i) => pen.textC(t, x + w / 2, y + 4 + i * 7 * s, fg, s)); }
  }
  function poster(pen, x, y, w, h, bg, fg, label) {
    pen.r(x, y, w, h, bg); pen.h(x, y, w, fg); pen.r(x + 2, y + 3, w - 4, Math.floor(h * 0.45), fg);
    pen.r(x + 3, y + 4, w - 6, Math.floor(h * 0.45) - 2, bg); if (label) pen.textC(label, x + w / 2, y + h - 7, fg);
    pen.p(x + Math.floor(w / 2), y - 1, P.steel[4]);
  }
  function corkboard(pen, x, y, w, h, frame, seed) {
    pen.r(x - 2, y - 2, w + 4, h + 4, frame[1]); pen.r(x - 1, y - 1, w + 2, h + 2, frame[3]);
    M.speckle(pen, x, y, w, h, "#b88a57", ["#a3784a", "#c99a62"], 0.3, seed);
    const notes = ["#f6efa0", "#bfe2f7", "#f7c6d6", "#d3f0bc", "#fbfbf6", "#ffd8a0"];
    for (let i = 0; i < Math.floor(w * h / 120); i++) {
      const nx = x + 2 + Math.floor(hash(i, seed) * (w - 12)), ny = y + 2 + Math.floor(hash(i, seed, 5) * (h - 12)), c = notes[i % notes.length];
      const nw = 7 + Math.floor(hash(i, seed, 2) * 4), nh = 8 + Math.floor(hash(i, seed, 3) * 4);
      pen.r(nx + 1, ny + 1, nw, nh, "rgba(0,0,0,0.25)"); pen.r(nx, ny, nw, nh, c); pen.h(nx + 1, ny + 3, nw - 3, "#8d8572"); pen.h(nx + 1, ny + 5, nw - 4, "#8d8572");
      pen.p(nx + Math.floor(nw / 2), ny, P.red[2]);
    }
  }
  function lockerBank(pen, x, floorY, w, h, ramp, school, seed) {
    const lw = 9; const y = floorY - h;
    pen.r(x - 1, y - 3, w + 2, 3, ramp[1]);
    for (let i = 0; i * lw < w; i++) {
      const lx = x + i * lw, c = ramp[3 + (i % 2 === 0 ? 0 : 0)];
      pen.r(lx, y, lw - 1, h, c); pen.v(lx + lw - 1, y, h, ramp[1]); pen.v(lx, y, h, ramp[4]);
      for (let k = 0; k < 3; k++) pen.h(lx + 2, y + 3 + k * 2, lw - 4, ramp[1]);
      pen.r(lx + lw - 3, y + Math.floor(h * 0.45), 1, 4, P.steel[5]);
      pen.h(lx + 2, y + Math.floor(h * 0.5) + 6, 3, ramp[2]);
      if (hash(i, seed) > 0.86) pen.r(lx + 2, y + 14, 4, 5, ["#f6efa0", "#f39bbb", "#bfe2f7"][i % 3]);
    }
    pen.h(x, floorY - 1, w, P.ink2);
  }
  function plant(pen, cx, floorY, ramp, potC) {
    pen.r(cx - 5, floorY - 9, 10, 9, potC[2]); pen.h(cx - 6, floorY - 10, 12, potC[3]); pen.h(cx - 5, floorY - 1, 10, potC[1]);
    foliage(pen, cx, floorY - 17, 8, ramp, cx);
  }
  function exitSign(pen, x, y) { pen.r(x, y, 19, 8, P.ink); pen.r(x + 1, y + 1, 17, 6, "#b5262b"); pen.text("EXIT", x + 2, y + 2, "#ffe3e3"); }
  // ------------------------------------------------------------------ gameplay-layer art (from physics data)
  function slopeY(p, x) { if (p.x1 === p.x0) return p.y0; return p.y0 + (p.y1 - p.y0) * (x - p.x0) / (p.x1 - p.x0); }
  // standable surfaces always get a bright lip so players can read where they can land
  function lip(pen, x, y, w, col) { pen.h(x, y, w, col); }
  // ------------------------------------------------------------------ staircases (1.5.2)
  // One renderer for every flight. The walking line (collision) is never moved: each tread is centred on
  // it, so feet always land on a tread within half a riser. A style says what the flight is made of and
  // what holds it up: a closed under-stair wall (interior), a masonry base (traditional exterior) or open
  // steel on footed columns (modern exterior / fire stair).
  const STAIR_STYLES = {
    nInterior: { rise: 5, tread: P.wood[4], treadHi: P.wood[6], nosing: P.navy[4], riser: "#d9ccb2", riserLo: "#c4b597", support: "wall", infill: P.plasterN[2], infillLine: P.plasterN[1], panel: P.wood[2], stringer: P.wood[1], rail: P.wood[3], railHi: P.wood[5], baluster: "#efe7d6", newel: P.wood[2], guard: "balusters" },
    sInterior: { rise: 5, tread: P.concrete[4], treadHi: P.concrete[5], nosing: P.yellow[2], riser: P.concrete[3], riserLo: P.concrete[2], support: "wall", infill: "#a39b8f", infillLine: "#8c8479", block: true, stringer: P.steel[2], rail: P.orange[3], railHi: P.orange[5], baluster: P.steel[3], newel: P.steel[1], guard: "mesh" },
    nExterior: { rise: 5, tread: P.concrete[5], treadHi: "#ddd6c8", nosing: P.concrete[3], riser: P.concrete[4], riserLo: P.concrete[3], support: "masonry", stringer: P.concrete[4], rail: "#2a2a33", railHi: "#4a4a55", baluster: "#2a2a33", newel: "#2a2a33", guard: "balusters" },
    sExterior: { rise: 5, tread: P.steel[4], treadHi: P.steel[5], nosing: P.steel[2], riser: null, riserLo: null, support: "columns", stringer: P.orange[3], stringerLo: P.orange[2], rail: P.orange[3], railHi: P.orange[5], baluster: P.steel[3], newel: P.steel[2], column: P.steel[2], columnHi: P.steel[4], guard: "mesh" }
  };
  function stairFlight(pen, p, style, floorY) {
    const xa = X(p.x0), xb = X(p.x1), ya = X(p.y0), yb = X(p.y1);
    const lo = ya > yb ? [xa, ya] : [xb, yb], hi = ya > yb ? [xb, yb] : [xa, ya];
    const run = Math.abs(hi[0] - lo[0]), rise = lo[1] - hi[1], dir = Math.sign(hi[0] - lo[0]);
    const n = Math.max(4, Math.round(rise / style.rise)), h = rise / n, r = run / n;
    const lineY = x => lo[1] - (x - lo[0]) * dir * (rise / run);
    const S = style, x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
    // support under the flight
    for (let x = x0; x <= x1; x++) {
      const top = Math.round(lineY(x)) + Math.ceil(h / 2) + 5;
      if (S.support === "wall" && top < floorY) {
        pen.r(x, top, 1, floorY - top, S.infill);
        if (S.block) for (let y = top; y < floorY; y++) { const c = Math.floor((floorY - y) / 5); if ((floorY - y) % 5 === 0 || (x + (c & 1) * 8) % 16 === 0) pen.p(x, y, S.infillLine); }
        else if ((x - x0) % 30 === 0) pen.v(x, top, floorY - top, S.infillLine);
      } else if (S.support === "masonry" && top < floorY) {
        // brick base pierced by an arcade, so the stair reads as a built structure rather than a wall
        const span = floorY - top, bay = 46, cxA = x0 + Math.floor((x - x0) / bay) * bay + bay / 2, archH = Math.min(span - 14, 74), halfW = 15;
        for (let y = top; y < floorY; y++) {
          if (archH > 26 && Math.abs(x - cxA) < halfW) { const ay = floorY - archH + halfW, inside = y > ay || Math.hypot(x - cxA, y - ay) < halfW; if (inside) { if (y === floorY - 1) pen.p(x, y, P.concrete[2]); continue; } if (Math.hypot(x - cxA, y - ay) < halfW + 3 && y <= ay) { pen.p(x, y, P.concrete[4]); continue; } }
          const course = Math.floor((y - floorY) / 4), joint = (x + (course & 1) * 6) % 12 === 0; pen.p(x, y, y % 4 === 0 || joint ? P.mortarN[1] : P.brickN[(x * 7 + course * 3) % 5 === 0 ? 2 : 3]); }
      }
    }
    // oak wainscot panels on the closed under-stair wall (low band only, where there is room)
    if (S.support === "wall" && S.panel) for (let x = x0 + 8; x < x1 - 30; x += 30) { const top = Math.round(lineY(x + 24)) + Math.ceil(h / 2) + 10, pt = Math.max(top, floorY - 34); if (floorY - pt > 12) { pen.r(x, pt, 24, floorY - pt - 4, S.panel); pen.h(x, pt, 24, P.wood[4]); pen.r(x + 2, pt + 2, 20, floorY - pt - 8, P.wood[3]); } }
    if (S.support === "wall") for (let x = x0; x <= x1; x++) { const top = Math.round(lineY(x)) + Math.ceil(h / 2) + 5; if (top < floorY) pen.r(x, floorY - 4, 1, 4, S.panel ? P.wood[1] : P.steel[1]); }
    if (S.support === "masonry") for (let x = x0; x <= x1; x++) { const top = Math.round(lineY(x)) + Math.ceil(h / 2) + 5; pen.r(x, top, 1, 2, P.concrete[5]); pen.p(x, top + 2, P.concrete[2]); }
    if (S.support === "columns") {
      for (let k = 1; k <= 3; k++) {
        const cx = Math.round(lo[0] + (hi[0] - lo[0]) * k / 3.4), top = Math.round(lineY(cx)) + Math.ceil(h / 2) + 6;
        pen.r(cx - 3, top + 3, 6, floorY - top - 3, S.column); pen.v(cx - 2, top + 3, floorY - top - 3, S.columnHi); pen.v(cx + 2, top + 3, floorY - top - 3, P.steel[0]); pen.r(cx - 4, floorY - 3, 8, 3, P.concrete[3]); pen.h(cx - 4, floorY - 3, 8, P.concrete[5]);
        if (k > 1) { const px = Math.round(lo[0] + (hi[0] - lo[0]) * (k - 1) / 3.4), pt = Math.round(lineY(px)) + Math.ceil(h / 2) + 6, ty = Math.max(top, pt) + 10; if (ty < floorY - 10) { pen.r(Math.min(px, cx), ty, Math.abs(cx - px), 2, S.column); pen.h(Math.min(px, cx), ty, Math.abs(cx - px), S.columnHi); } }
      }
    }
    // stringer band following the slope
    const sth = S.support === "columns" ? 8 : 5;
    for (let x = x0; x <= x1; x++) { const y = Math.round(lineY(x)) + Math.ceil(h / 2); pen.r(x, y, 1, sth, S.stringer); pen.p(x, y + sth, P.ink); if (S.stringerLo) { pen.p(x, y + sth - 1, S.stringerLo); pen.p(x, y + 1, P.orange[5]); } }
    // treads and risers, each centred on the walking line
    for (let i = 0; i < n; i++) {
      const cx = lo[0] + dir * (i + 0.5) * r, top = Math.round(lineY(cx));
      const ta = Math.round(lo[0] + dir * i * r), tb = Math.round(lo[0] + dir * (i + 1) * r), tx = Math.min(ta, tb), tw = Math.abs(tb - ta) + 1;
      if (S.riser) { pen.r(tx, top, tw, Math.ceil(h) + 1, S.riser); pen.h(tx, top + Math.ceil(h), tw, S.riserLo); }
      pen.r(tx, top - 1, tw, 2, S.tread); pen.h(tx, top - 1, tw, S.treadHi);
      const nx = dir > 0 ? tx : tx + tw - 1; pen.v(nx, top - 1, 2, S.nosing);
      if (!S.riser) { pen.h(tx, top + 1, tw, P.ink2); for (let g = tx + 1; g < tx + tw; g += 2) pen.p(g, top, S.stringer === P.orange[3] ? P.steel[2] : S.tread); }
    }
    // guard: top rail 20px above the line, balusters or mesh, newel posts at both ends
    const railY = x => Math.round(lineY(x)) - 20;
    if (S.guard === "mesh") for (let x = x0; x <= x1; x++) { const ry = railY(x); for (let y = ry + 2; y < ry + 18; y++) if ((x + y) % 3 === 0) pen.p(x, y, S.baluster); }
    else for (let x = x0 + 2; x <= x1 - 2; x += 4) { const ry = railY(x); pen.v(x, ry + 1, 19, S.baluster); }
    for (let x = x0; x <= x1; x++) { const ry = railY(x); pen.p(x, ry, S.railHi); pen.p(x, ry + 1, S.rail); pen.p(x, ry + 2, P.ink2); }
    for (const [nx, ny] of [lo, hi]) { pen.r(nx - 2, ny - 23, 4, 23, S.newel); pen.r(nx - 3, ny - 25, 6, 3, S.railHi); }
  }
  // Decks, walkways and landings: a real slab or deck with a fascia, a guard and something holding it up.
  function deck(pen, p, school, floorY, kind) {
    const x0 = X(p.x0), x1 = X(p.x1), w = x1 - x0, y = X(p.y0);
    const steel = kind === "fire" || school === S, face = kind === "loft" ? P.wood : steel ? P.steel : P.wood;
    // slab edge / deck fascia
    pen.r(x0, y, w, 7, face[2]); pen.h(x0, y, w, face[5]); pen.h(x0, y + 1, w, face[4]); pen.h(x0, y + 7, w, P.ink);
    if (kind !== "loft") for (let i = 0; i < w; i += 4) pen.p(x0 + i, y + 4, face[1]);
    // supports: columns with footings down to the floor below (or brackets on short drops)
    if (floorY !== undefined && floorY - y > 12) {
      const col = kind === "fire" ? (school === N ? "#2a2a33" : P.steel[2]) : school === N ? P.wood[1] : P.steel[2];
      for (const cx of [x0 + 3, x1 - 4].concat(w > 160 ? [Math.round((x0 + x1) / 2)] : [])) {
        pen.r(cx - 1, y + 8, 3, floorY - y - 8, col); pen.v(cx, y + 8, floorY - y - 8, P.steel[4]);
        pen.r(cx - 3, floorY - 3, 7, 3, P.concrete[3]); pen.h(cx - 3, floorY - 3, 7, P.concrete[5]);
      }
      if (kind === "fire") { pen.line(x0 + 3, y + 26, x0 + 22, y + 8, school === N ? "#2a2a33" : P.steel[1]); pen.line(x1 - 4, y + 26, x1 - 23, y + 8, school === N ? "#2a2a33" : P.steel[1]); }
    }
    // guard rail
    const rc = kind === "loft" ? P.wood[3] : kind === "fire" && school === N ? "#2a2a33" : school === S ? P.orange[3] : P.wood[3];
    pen.h(x0, y - 21, w, rc); pen.h(x0, y - 20, w, P.ink2);
    if (school === S && kind !== "loft") { for (let x = x0; x < x1; x++) for (let yy = y - 18; yy < y - 1; yy++) if ((x + yy) % 3 === 0) pen.p(x, yy, P.steel[3]); }
    else for (let x = x0 + 1; x < x1; x += 4) pen.v(x, y - 19, 19, kind === "fire" ? "#2a2a33" : "#efe7d6");
    pen.r(x0, y - 23, 3, 23, rc); pen.r(x1 - 3, y - 23, 3, 23, rc);
  }
  // Gym bleachers: telescoping seat rows on a steel frame, with an aisle stair (half-height steps on the
  // walking line) and an aisle handrail. Short X-braces per bay instead of long diagonals.
  function bleachers(pen, p, school, floorY) {
    const xa = X(p.x0), xb = X(p.x1), ya = X(p.y0), yb = X(p.y1);
    const lo = ya > yb ? [xa, ya] : [xb, yb], hi = ya > yb ? [xb, yb] : [xa, ya];
    const run = Math.abs(hi[0] - lo[0]), rise = lo[1] - hi[1], dir = Math.sign(hi[0] - lo[0]), rows = 16, rr = run / rows, rh = rise / rows;
    const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), lineY = x => lo[1] - (x - lo[0]) * dir * (rise / run);
    const seat = school === N ? P.wood : P.steel, frame = school === N ? P.navy[1] : P.steel[1], accent = school === N ? P.navy[4] : P.orange[3];
    // understructure: translucent shadow, posts every second row, short X-bracing per bay
    for (let x = x0; x <= x1; x++) { const yy = Math.round(lineY(x)); pen.c.fillStyle = "rgba(24,18,28,0.30)"; pen.c.fillRect(x - pen.ox, yy - pen.oy, 1, floorY - yy); }
    for (let k = 0; k <= rows; k += 2) {
      const px = Math.round(lo[0] + dir * k * rr), py = Math.round(lineY(px)) + 2;
      if (floorY - py > 2) { pen.r(px - 1, py, 2, floorY - py, frame); pen.r(px - 3, floorY - 2, 6, 2, P.concrete[3]); }
      // horizontal girts tie each pair of posts (no long diagonals)
      if (k + 2 <= rows) { const qx = Math.round(lo[0] + dir * (k + 2) * rr), qy = Math.round(lineY(qx)) + 2, low = Math.max(py, qy);
        for (let gy = floorY - 14; gy > low + 4; gy -= 30) pen.h(Math.min(px, qx), gy, Math.abs(qx - px), frame); }
    }
    // seat rows: plank seat with a footboard below, school accent on alternate rows
    for (let k = 0; k < rows; k++) {
      const sx = Math.round(lo[0] + dir * k * rr), ex = Math.round(lo[0] + dir * (k + 1) * rr), tx = Math.min(sx, ex), tw = Math.abs(ex - sx) + 1;
      const top = Math.round(lo[1] - (k + 1) * rh);
      pen.r(tx, top, tw, 3, seat[4]); pen.h(tx, top, tw, seat[6] || seat[5]); pen.h(tx, top + 3, tw, seat[1]);
      pen.r(tx, top + 3, tw, Math.round(rh) - 3, "rgba(30,24,34,0.45)"); pen.r(tx, top + Math.round(rh * 0.55), tw, 2, seat[3]);
      if (k % 2 === 0) pen.h(tx, top + 1, tw, accent);
    }
    // aisle stair on the walking line: two half-height steps per row, yellow nosing, centre handrail
    const n = rows * 2, h = rise / n, r = run / n; // aisle
    for (let i = 0; i < n; i++) {
      const cx = lo[0] + dir * (i + 0.5) * r, top = Math.round(lineY(cx));
      const ta = Math.round(lo[0] + dir * i * r), tb = Math.round(lo[0] + dir * (i + 1) * r), tx = Math.min(ta, tb), tw = Math.abs(tb - ta) + 1;
      pen.r(tx, top, tw, Math.ceil(h) + 1, school === N ? P.wood[3] : P.steel[3]); pen.r(tx, top - 1, tw, 2, school === N ? P.wood[5] : P.steel[5]);
      pen.p(dir > 0 ? tx : tx + tw - 1, top - 1, P.yellow[2]);
    }
    for (let x = x0; x <= x1; x++) { const ry = Math.round(lineY(x)) - 16; pen.p(x, ry, P.steel[5]); pen.p(x, ry + 1, P.steel[2]); }
    for (let k = 0; k <= rows; k += 3) { const px = Math.round(lo[0] + dir * k * rr), py = Math.round(lineY(px)); pen.v(px, py - 16, 16, P.steel[2]); }
  }
  function paintPlat(pen, p, school, floorY) {
    if (floorY === undefined) floorY = X(0);
    const x0 = X(p.x0), x1 = X(p.x1), w = x1 - x0, y = X(p.y0), Lk = LOOK[school];
    switch (p.kind) {
      case "bleachers": bleachers(pen, p, school, floorY); break;
      case "stairs": stairFlight(pen, p, STAIR_STYLES[school === N ? "nInterior" : "sInterior"], floorY); break;
      case "firestairs": {
        // upper switchback flights are carried by the landing and deck, so they are drawn open (no base or columns)
        const st = STAIR_STYLES[school === N ? "nExterior" : "sExterior"], upper = Math.max(p.y0, p.y1) < -10;
        stairFlight(pen, p, upper ? Object.assign({}, st, { support: "none" }) : st, floorY); break;
      }
      case "balcony": case "walkway": case "fire": case "loft": deck(pen, p, school, p.kind === "loft" ? undefined : floorY, p.kind); break;
      case "trophy": break; // drawn as the trophy case in the room art
      case "lift": break;
      default: {
        // generic furniture tops (shelf, counter, bench, hoop ledge, tank, tree branch, street furniture) get a lip
        if (["shelf", "counter", "bench", "hoop", "tank"].includes(p.kind)) { pen.r(x0, y, w, 2, P.ink); lip(pen, x0, y, w, "#f2e6c9"); }
      }
    }
  }
  // Fixtures at real lasso anchors; brass ring marks the catch point. Nothing decorative uses this look.
  function paintAnchor(pen, a, school) {
    const x = X(a.x), y = X(a.y);
    switch (a.kind) {
      case "light": {
        pen.v(x, y - 30, 30, P.steel[1]);
        if (school === N) { pen.r(x - 9, y + 2, 18, 3, P.navy[2]); pen.r(x - 7, y + 1, 14, 1, P.navy[3]); for (let i = 0; i < 4; i++) pen.h(x - 9 - i, y + 5 + i, 18 + i * 2, i < 2 ? P.navy[2] : P.navy[3]); pen.h(x - 11, y + 9, 22, "#ffe9b3"); }
        else { pen.r(x - 12, y + 2, 24, 4, P.steel[2]); pen.h(x - 12, y + 6, 24, "#fff4d6"); pen.h(x - 12, y + 2, 24, P.orange[4]); }
        // pool of light under the fixture (dither, baked)
        for (let j = 0; j < 40; j += 2) pen.dither(x - 12 - j / 2, y + 12 + j, 24 + j, 1, "#fff2cf", 1);
        break;
      }
      case "chandelier": pen.v(x, y - 34, 34, P.gold[1]); pen.h(x - 16, y + 6, 33, P.gold[2]); for (const d of [-16, -8, 0, 8, 16]) { pen.v(x + d, y + 2, 4, P.gold[2]); pen.r(x + d - 1, y + 7, 3, 3, "#fff0c4"); } break;
      case "projector": pen.v(x, y - 22, 22, P.steel[1]); pen.r(x - 10, y + 2, 20, 8, P.steel[5]); pen.h(x - 10, y + 2, 20, P.steel[6]); pen.r(x + 5, y + 4, 4, 4, P.ink); break;
      case "pipe": pen.r(x - 50, y - 2, 100, 5, P.steel[3]); pen.h(x - 50, y - 2, 100, P.steel[5]); pen.h(x - 50, y + 3, 100, P.steel[1]); pen.r(x - 2, y - 26, 5, 24, P.steel[2]); for (const d of [-40, 40]) pen.r(x + d, y - 3, 3, 7, P.steel[1]); break;
      case "rope": { const end=X(-26)-y; for (let j=-290;j<end;j++) pen.r(x - 1, y + j, 3, 1, j % 4 < 2 ? "#c9a15c" : "#a88143"); pen.r(x - 2, y+end,5,4, "#a88143"); break; }
      case "crane": pen.v(x, y - 6, 18, P.steel[1]); pen.r(x - 2, y + 12, 6, 2, P.steel[3]); pen.r(x + 2, y + 14, 2, 5, P.steel[3]); pen.r(x - 1, y + 18, 3, 2, P.steel[3]); break;
      case "rail": pen.r(x - 1, y - 2, 3, 26, P.steel[2]); break;
      case "hoop": break; // the real hoop sprite is part of the gym art
      case "antenna": case "flag": case "branch": case "lamp": case "signal": break; // drawn with their host objects
      case "edge": case "ladder": return; // ledge ends and ladder tops: their own geometry is the cue
    }
    pen.r(x - 2, y - 2, 5, 5, P.ink); pen.r(x - 1, y - 1, 3, 3, P.gold[3]); pen.p(x, y, P.ink2); pen.p(x - 1, y - 1, P.gold[5]);
  }
  // ------------------------------------------------------------------ room painters
  function ctxRoom(r) {
    const L = X(r.x0), T = X(r.y0), R = X(r.x1), F = X(r.y1);
    return { L, T, R, F, W: R - L, H: F - T, school: r.school === 1 ? S : N, theme: r.theme, id: r.id };
  }
  // back wall + floor + ceiling, themed per school
  function shell(pen, Q, opts) {
    const { L, T, W, F, school } = Q, H = F - T;
    const floorH = 12;
    if (school === N) {
      M.plaster(pen, L, T, W, H, opts.wall || P.plasterN, Q.id);
      // crown molding + ceiling soffit
      pen.r(L, T, W, 7, P.plasterN[1]); pen.h(L, T + 7, W, P.wood[4]); pen.h(L, T + 8, W, P.wood[2]); pen.dither(L, T + 9, W, 3, P.plasterN[1], 2);
      // oak wainscot with raised panels
      const wy = F - floorH - (opts.wainscot ?? 40);
      if (opts.wainscot !== 0) {
        pen.r(L, wy, W, F - wy, P.wood[2]); pen.h(L, wy, W, P.wood[5]); pen.h(L, wy + 1, W, P.wood[4]); pen.r(L, wy + 2, W, 2, P.wood[3]);
        for (let x = L + 3; x < L + W - 10; x += 26) { pen.r(x, wy + 7, 22, F - floorH - wy - 13, P.wood[1]); pen.r(x + 1, wy + 8, 20, F - floorH - wy - 15, P.wood[3]); pen.h(x + 1, wy + 8, 20, P.wood[4]); pen.v(x + 1, wy + 8, F - floorH - wy - 15, P.wood[4]); }
      }
    } else {
      M.cinder(pen, L, T, W, H, opts.wall ? opts.wall[3] : P.stucco[3], P.stucco[2], Q.id);
      pen.r(L, T, W, 8, P.steel[5]); for (let x = L + 6; x < L + W; x += 40) pen.r(x, T + 2, 24, 3, "#fffbe8"); pen.h(L, T + 8, W, P.steel[3]);
      // supergraphic stripes at shoulder height (school colours)
      if (opts.stripe !== false) { const sy = F - floorH - (opts.stripeY || 46); pen.r(L, sy, W, 4, P.orange[3]); pen.r(L, sy + 4, W, 2, P.burg[3]); pen.r(L, sy + 7, W, 1, P.gold[3]); }
      pen.r(L, F - floorH - 5, W, 5, P.steel[2]); pen.h(L, F - floorH - 5, W, P.steel[4]);
    }
    // ceiling structure and wall rhythm (school-specific architecture)
    if (opts.ceiling !== false) {
      if (school === N) {
        for (let x = L + 30; x < L + W - 10; x += 120) { const top = T + 12, bot = F - floorH - (opts.wainscot ?? 40); pen.r(x, top, 5, bot - top, P.plasterN[4]); pen.v(x + 5, top, bot - top, P.plasterN[1]); pen.r(x - 2, top, 9, 5, P.plasterN[4]); pen.h(x - 2, top + 5, 9, P.plasterN[1]); pen.r(x - 2, bot - 4, 9, 4, P.plasterN[4]); }
        for (let x = L + 10; x < L + W; x += 60) { pen.r(x, T, 7, 15, P.wood[2]); pen.v(x, T, 15, P.wood[4]); pen.h(x, T + 15, 7, P.wood[0]); }
      } else {
        pen.r(L, T, W, 16, "#5f646d"); for (let x = L; x < L + W; x += 10) { pen.line(x, T + 2, x + 5, T + 13, P.steel[2]); pen.line(x + 5, T + 13, x + 10, T + 2, P.steel[2]); } pen.h(L, T + 2, W, P.steel[3]); pen.h(L, T + 13, W, P.steel[3]);
        pen.r(L, T + 17, W, 9, P.steel[4]); pen.h(L, T + 17, W, P.steel[5]); pen.h(L, T + 25, W, P.steel[2]); for (let x = L + 40; x < L + W; x += 90) pen.r(x, T + 17, 3, 9, P.steel[3]);
        for (let x = L + 20; x < L + W - 30; x += 110) { pen.r(x, T + 28, 30, 2, P.steel[2]); pen.h(x, T + 30, 30, "#fffbe8"); }
        for (let x = L + 80; x < L + W - 10; x += 220) { pen.r(x, T + 26, 8, F - floorH - T - 26, P.orange[3]); pen.v(x, T + 26, F - floorH - T - 26, P.orange[4]); pen.v(x + 7, T + 26, F - floorH - T - 26, P.orange[2]); }
      }
    }
    // floor surface (visible depth band)
    const fy = F - floorH;
    switch (opts.floor) {
      case "maple": M.maple(pen, L, fy, W, floorH, school === N ? P.maple : ["#8a5a2c", "#ad7a40", "#c99a5a", "#ddb576", "#ecca90", "#f6dba8"], Q.id); break;
      case "terrazzo": M.speckle(pen, L, fy, W, floorH, "#cdbfa3", ["#9e9078", "#e8dcc4", P.navy[4]], 0.2, Q.id); pen.h(L, fy + 3, W, P.navy[3]); break;
      case "carpet": M.speckle(pen, L, fy, W, floorH, P.navy[2], [P.navy[3], P.navy[1]], 0.25, Q.id); break;
      case "vct": for (let x = L; x < L + W; x += 8) for (const [ry, rh] of [[fy, 6], [fy + 6, floorH - 6]]) { const k = Math.floor((x - L) / 8) + (ry > fy ? 1 : 0); pen.r(x, ry, 8, rh, k % 2 ? "#d8d0bd" : "#bfb6a1"); pen.v(x, ry, rh, "#ada48f"); } if (true) for (let x = L + 40; x < L + W; x += 136) pen.r(x, fy + 7, 6, 2, "#c4bba6"); break;
      case "shop": M.speckle(pen, L, fy, W, floorH, P.concrete[3], [P.concrete[2], P.concrete[4]], 0.15, Q.id); pen.h(L, fy + 2, W, P.yellow[1]); break;
      case "concrete": M.speckle(pen, L, fy, W, floorH, "#a69f95", ["#8f887f", "#bcb5aa"], 0.14, Q.id); for (let x = L; x < L + W; x += 60) pen.v(x, fy, floorH, "#8a8379"); pen.h(L, fy + 1, W, "#d2ccc1"); break;
      case "tile": for (let x = L; x < L + W; x += 10) for (const [ry, rh] of [[fy, 6], [fy + 6, floorH - 6]]) { const k = Math.floor((x - L) / 10) + (ry > fy ? 1 : 0); pen.r(x, ry, 10, rh, k % 2 ? P.orange[5] : "#efe6d4"); pen.v(x, ry, rh, "#cfc4b0"); } break;
      // 1.5.2 materials: hallway VCT with school accent tiles, stair landings, sealed art-room concrete, band-room oak
      case "vctS": for (let x = L; x < L + W; x += 8) for (const [ry, rh] of [[fy, 6], [fy + 6, floorH - 6]]) { const k = Math.floor((x - L) / 8) + (ry > fy ? 1 : 0); pen.r(x, ry, 8, rh, k % 7 === 0 ? P.orange[4] : k % 7 === 3 ? P.burg[4] : k % 2 ? "#d9d3c7" : "#c8c1b3"); } pen.h(L, fy + 6, W, "#b3ab9c"); break;
      case "landingN": M.speckle(pen, L, fy, W, floorH, "#c9bba0", ["#a99a80", "#e4d8bf", P.navy[4]], 0.18, Q.id); for (let x = L; x < L + W; x += 48) pen.v(x, fy, floorH, "#b79a58"); pen.h(L, fy + floorH - 2, W, P.navy[3]); break;
      case "landingS": M.speckle(pen, L, fy, W, floorH, "#9d978e", ["#86807a", "#b5afa6"], 0.12, Q.id); pen.r(L, fy + floorH - 3, W, 2, P.yellow[2]); for (let x = L; x < L + W; x += 40) pen.v(x, fy, floorH - 3, "#837d74"); break;
      case "sealed": M.speckle(pen, L, fy, W, floorH, "#b4ada2", ["#9e978c", "#cac4b9"], 0.1, Q.id); for (let i = 0; i < W / 18; i++) { const x = L + Math.floor(hash(i, Q.id + 7) * W), y = fy + 2 + Math.floor(hash(i, Q.id + 9) * (floorH - 4)); pen.r(x, y, 2, 1, [P.orange[4], P.blue[1], P.pink ? P.pink[1] : P.burg[4], P.yellow[2]][i % 4]); } break;
      case "stage": for (let y = fy; y < fy + floorH; y += 3) pen.r(L, y, W, 3, (y - fy) % 6 ? P.wood[4] : P.wood[3]); for (let x = L; x < L + W; x += 31) pen.v(x + ((x / 31) % 2) * 9, fy, floorH, P.wood[2]); break;
      default: M.speckle(pen, L, fy, W, floorH, P.concrete[3], [P.concrete[2]], 0.1, Q.id);
    }
    // tile rows read as a receding plane; a baseboard / cove base seats the wall on the floor
    if (["vct", "tile", "terrazzo"].includes(opts.floor)) pen.h(L, fy + 6, W, "rgba(20,14,26,0.18)");
    if (opts.floor !== "maple") { pen.r(L, fy - 3, W, 3, school === N ? P.wood[1] : "#3b3540"); pen.h(L, fy - 3, W, school === N ? P.wood[3] : "#5a5262"); }
    // floor depth: seams converge slightly, a soft reflection under the baseboard, crisp front edge
    for (let x = L; x < L + W; x += 24) pen.line(x, fy + 1, x - 3, fy + floorH - 1, "rgba(0,0,0,0.12)");
    pen.r(L, fy, W, 2, "rgba(20,14,26,0.28)"); pen.r(L, fy + 2, W, 1, "rgba(255,255,255,0.10)");
    pen.r(L, F - 1, W, 1, "rgba(20,14,26,0.35)");
    return fy;
  }
  function decorateGym(pen, Q, plats) {
    const { L, T, R, F, W, school } = Q;
    const fy = shell(pen, Q, { floor: "maple", wainscot: 0, stripe: false });
    const north = school === N, ramp = north ? P.navy : P.orange, dark = north ? P.navy[1] : P.burg[2];
    // upper wall: muted brick (N) / insulated metal panels (S); lower: painted block with a school stripe
    const blockTop = fy - 130;
    if (north) M.brick(pen, L, T + 10, W, blockTop - T - 10, P.brickN, P.mortarN, Q.id);
    else { pen.r(L, T + 10, W, blockTop - T - 10, P.stucco[2]); for (let x = L; x < R; x += 6) pen.v(x, T + 10, blockTop - T - 10, x % 12 ? P.stucco[3] : P.stucco[1]); }
    M.cinder(pen, L, blockTop, W, fy - blockTop, north ? "#cfc4ab" : "#e2ddd2", north ? "#b9ad92" : "#cbc5b9", 4);
    pen.r(L, blockTop, W, 5, ramp[3]); pen.h(L, blockTop + 5, W, north ? P.steel[4] : P.gold[3]);
    // padded wall protection at floor level
    pen.r(L, fy - 30, W, 30, ramp[2]); pen.h(L, fy - 30, W, ramp[4]); for (let x = L + 10; x < R; x += 24) pen.v(x, fy - 29, 29, ramp[1]);
    // free wall areas left/right of the real bleachers decide where decoration goes (works mirrored)
    const bl = plats.find(p => p.kind === "bleachers"), bx0 = bl ? X(Math.min(bl.x0, bl.x1)) : L, bx1 = bl ? X(Math.max(bl.x0, bl.x1)) : L;
    const big = bx0 - L > R - bx1 ? [L, bx0] : [bx1, R], small = big[0] === L ? [bx1, R] : [L, bx0];
    const gx = Math.round((big[0] + big[1]) / 2);
    pen.textC(north ? "NORTHFIELD" : "SUNCREST", gx, blockTop + 18, ramp[3], 3);
    pen.textC(north ? "OWLS" : "WILDCATS", gx, blockTop + 38, dark, north ? 6 : 4);
    crest(pen, gx, blockTop - 150, school, 2);
    // clerestory windows high up + light falling across the court
    const wy = T + 22;
    for (let x = L + 40; x + 90 < R - 10; x += 140) { windowPane(pen, x, wy, 90, 46, school, { cols: 3, arch: north }); sunShaft(pen, x + 10, wy, 70, 46, fy, "rgba(255,232,180,0.07)"); }
    // championship banners hang just above the block line
    const bc = north ? [P.navy[2], P.navy[7]] : [P.burg[3], P.gold[4]];
    const labels = north ? ["STATE|CHAMPS|2016", "LAX|REGION|2018", "GIRLS|BBALL|2017", "SWIM|LEAGUE|2015", "TRACK|DISTRICT|2019"] : ["STATE|FINAL|2017", "TRACK|CHAMPS|2018", "VOLLEY|BALL|2016", "WRESTL|ING|2019", "SOCCER|DISTRICT|2018"];
    const bw = Math.min(5, Math.floor((big[1] - big[0] - 30) / 40));
    labels.slice(0, bw).forEach((t, i) => banner(pen, gx - bw * 20 + i * 40 + 4, blockTop - 72, 32, 40, bc[0], bc[1], t));
    // scoreboard (wall-plane, flat) in the other free area, above the hoop clearance
    const sbx = Math.round((small[0] + small[1]) / 2) - 48, sby = blockTop - 190;
    pen.r(sbx, sby, 96, 48, P.ink); pen.r(sbx + 2, sby + 2, 92, 44, "#22252d"); pen.textC("HOME", sbx + 22, sby + 6, P.gold[4]); pen.textC("GUEST", sbx + 72, sby + 6, P.gold[4]);
    pen.textC("00", sbx + 22, sby + 17, "#ff5a3c", 2); pen.textC("00", sbx + 72, sby + 17, "#ff5a3c", 2); pen.textC("PER 4", sbx + 47, sby + 36, "#7cf2ff");
    pen.r(sbx, sby - 8, 96, 6, ramp[3]); pen.textC(north ? "GO OWLS" : "GO CATS", sbx + 48, sby - 7, "#fbf8f1");
    // court markings in the floor band and a centre circle hint
    pen.h(L, fy + 8, W, ramp[3]); const mid = L + Math.round(W * 0.5); pen.v(mid, fy + 2, 10, ramp[3]); pen.h(mid - 30, fy + 4, 60, ramp[3]);
    // the real mat-rack ledge (platform) with stacked mats, and the backboard/rim above it
    for (const p of plats) if (p.kind === "hoop") {
      const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0);
      for (const d of [4, x1 - x0 - 6]) pen.r(x0 + d, y + 4, 2, fy - y - 4, P.steel[1]);
      pen.r(x0, y, x1 - x0, 4, P.steel[2]); pen.h(x0, y, x1 - x0, "#f2e6c9"); pen.h(x0, y + 4, x1 - x0, P.ink);
      for (let i = 0; i < 3; i++) { const c = [ramp, P.steel, ramp][i]; pen.r(x0 + 4, y - 9 - i * 9, x1 - x0 - 8, 9, c[2]); pen.h(x0 + 4, y - 9 - i * 9, x1 - x0 - 8, c[4]); for (let k = x0 + 10; k < x1 - 6; k += 14) pen.v(k, y - 9 - i * 9, 9, c[1]); }
      const bx = x0 - 4, by = y - 92;
      pen.r(bx - 7, by - 10, 3, 66, P.steel[2]); pen.r(bx - 7, by - 10, 14, 3, P.steel[2]);
      pen.r(bx, by, 44, 28, "#efece4"); pen.r(bx, by + 26, 44, 2, P.steel[3]); for (const [a, b2, c2, d2] of [[13, 10, 18, 1], [13, 21, 18, 1], [13, 10, 1, 12], [30, 10, 1, 12]]) pen.r(bx + a, by + b2, c2, d2, "#d2412b");
      pen.r(bx + 44, by + 23, 20, 2, "#e2602d"); pen.h(bx + 44, by + 25, 20, "#9c3a1a");
      for (let i = 0; i < 6; i++) pen.line(bx + 45 + i * 4, by + 26, bx + 47 + i * 3, by + 38, "#e9ecef");
    }
  }

  function decorateHall(pen, Q) {
    const { L, T, R, F, W, school } = Q;
    const fy = shell(pen, Q, { floor: school === N ? "terrazzo" : "vctS", wainscot: 0 });
    if (school === N) {
      // high windows over oak-trimmed lockers, notice boards between
      for (let x = L + 30; x + 70 < R; x += 180) { windowPane(pen, x, T + 26, 70, 52, N, { arch: true }); sunShaft(pen, x + 6, T + 26, 50, 52, fy - 60); }
      lockerBank(pen, L + 20, fy, 230, 68, P.navy, N, 3); lockerBank(pen, R - 250, fy, 230, 68, P.navy, N, 4);
      corkboard(pen, L + 360, T + 140, 90, 52, P.wood, 11);
      pen.textC("CLUBS & ACTIVITIES", L + 405, T + 131, P.wood[1]);
      // water fountain (wall-plane, no outline)
      const fx = L + 285; pen.r(fx, fy - 40, 22, 8, P.steel[4]); pen.h(fx, fy - 40, 22, P.steel[6]); pen.r(fx + 8, fy - 32, 6, 20, P.steel[3]); pen.r(fx + 2, fy - 46, 18, 6, P.steel[3]);
      // portrait honor roll
      for (let i = 0; i < 4; i++) { const px = R - 290 + i * 22; pen.r(px, T + 150, 16, 20, P.gold[2]); pen.r(px + 2, T + 152, 12, 16, P.plasterN[1]); pen.disc(px + 8, T + 158, 3, P.wood[3]); pen.r(px + 4, T + 162, 8, 6, P.navy[3]); }
      pen.textC("HONOR ROLL", R - 247, T + 142, P.wood[1]);
      banner(pen, R - 380, T + 92, 120, 14, P.navy[2], P.navy[7], "GO OWLS");
      exitSign(pen, L + 6, fy - 100); exitSign(pen, R - 26, fy - 100);
    } else {
      // full-height glass wall to the courtyard side: real sky/parallax shows through
      for (let x = L + 20; x + 100 < L + 520; x += 110) { windowPane(pen, x, T + 40, 100, fy - T - 90, S, { cols: 2 }); sunShaft(pen, x + 10, T + 40, 60, fy - T - 90, fy); }
      // student mural on the solid wall
      const mx = L + 540, my = T + 70, mw = 260, mh = 110;
      pen.r(mx, my, mw, mh, "#f6eddc");
      const cols = [P.orange[4], P.gold[4], P.burg[3], P.teal[1], P.pink[1], P.blue[1]];
      for (let i = 0; i < 9; i++) pen.disc(mx + 20 + i * 28, my + 60 + Math.round(Math.sin(i) * 18), 14 + Math.round(hash(i, 3) * 8), cols[i % cols.length]);
      for (let i = 0; i < mw; i += 2) pen.v(mx + i, my + mh - 14 + Math.round(Math.sin(i * 0.2) * 3), 14, P.orange[2]);
      pen.r(mx + 10, my + 8, 120, 14, "#f6eddc"); pen.text("SUNCREST SPIRIT", mx + 14, my + 12, P.burg[3]);
      lockerBank(pen, R - 270, fy, 250, 68, P.orange, S, 6);
      corkboard(pen, mx + 30, T + 205, 80, 40, P.steel, 13);
      plant(pen, L + 530, fy, P.leaf, P.burg); plant(pen, mx + mw + 20, fy, P.leaf, P.burg);
      exitSign(pen, L + 6, fy - 100); exitSign(pen, R - 26, fy - 100);
    }
  }
  function decorateLibrary(pen, Q, plats) {
    const { L, T, R, F, W, school } = Q;
    const fy = shell(pen, Q, { floor: school === N ? "carpet" : "sealed", wainscot: school === N ? 26 : 0 });
    const spines = school === N ? [P.burg[3], P.navy[3], P.green[1], P.gold[2], P.wood[3], "#5b6d8a", P.red[1]] : [P.orange[4], P.teal[1], P.gold[3], P.burg[3], P.blue[1], P.pink[1]];
    const shelf = (x, w, h, seed) => {
      const y = fy - h; pen.r(x - 2, y - 3, w + 4, h + 3, P.wood[1]); pen.r(x, y, w, h, P.wood[0]);
      const rows = Math.max(2, Math.floor(h / 22));
      for (let r = 0; r < rows; r++) {
        const sy = y + Math.round(r * h / rows), sh = Math.round(h / rows);
        let bx = x + 1;
        while (bx < x + w - 2) { const bw = 2 + Math.floor(hash(bx, r, seed) * 3), bh = sh - 4 - Math.floor(hash(bx, r, seed + 1) * 6); if (hash(bx, r, seed + 2) > 0.92) { bx += 3; continue; } pen.r(bx, sy + sh - 2 - bh, bw, bh, spines[Math.floor(hash(bx, r, seed + 3) * spines.length)]); pen.p(bx, sy + sh - bh, "rgba(255,255,255,0.25)"); bx += bw; }
        pen.r(x, sy + sh - 2, w, 2, P.wood[3]); pen.h(x, sy + sh - 2, w, P.wood[5]);
      }
    };
    if (school === N) {
      shelf(L + 20, 140, 104, 1); shelf(L + 175, 120, 116, 2); shelf(R - 190, 170, 116, 3);
      windowPane(pen, L + 320, T + 34, 140, 130, N, { arch: true, cols: 4 }); sunShaft(pen, L + 330, T + 34, 110, 130, fy);
      // reading table with green banker's lamps (background furniture, flat)
      const tx = L + 330; pen.r(tx, fy - 22, 130, 4, P.wood[4]); pen.h(tx, fy - 22, 130, P.wood[5]); pen.r(tx + 6, fy - 18, 4, 18, P.wood[2]); pen.r(tx + 120, fy - 18, 4, 18, P.wood[2]);
      for (const lx of [tx + 30, tx + 90]) { pen.r(lx - 7, fy - 31, 15, 5, P.green[2]); pen.h(lx - 7, fy - 31, 15, P.green[2]); pen.h(lx - 6, fy - 26, 13, "#fff3c4"); pen.v(lx, fy - 26, 4, P.gold[2]); pen.r(lx - 3, fy - 23, 7, 1, P.gold[2]); for (let j = 0; j < 8; j++) pen.dither(lx - 8 - j, fy - 25 + j, 16 + j * 2, 1, "#fff0c0", 1); }
      pen.textC("QUIET PLEASE", L + 390, T + 20, P.wood[1]);
      // card catalogue
      const cx = R - 330; pen.r(cx, fy - 36, 40, 36, P.wood[2]); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { pen.r(cx + 2 + i * 9, fy - 34 + j * 8, 8, 7, P.wood[3]); pen.p(cx + 6 + i * 9, fy - 30 + j * 8, P.gold[4]); }
    } else {
      // Arts Wing: drying racks, framed student work, flat files, kiln
      for (let i = 0; i < 6; i++) { const ax = L + 40 + i * 52, ay = T + 70 + (i % 2) * 12; const cols = [[P.orange[4], P.teal[1]], [P.pink[1], P.gold[3]], [P.blue[1], P.burg[3]]][i % 3]; pen.r(ax, ay, 40, 48, P.steel[1]); pen.r(ax + 2, ay + 2, 36, 44, "#f6eddc"); pen.disc(ax + 14, ay + 18, 8, cols[0]); pen.r(ax + 20, ay + 24, 14, 16, cols[1]); pen.line(ax + 4, ay + 40, ax + 34, ay + 30, P.ink2); }
      pen.r(L + 30, T + 130, 320, 10, "#f6eddc"); pen.text("SPRING SHOWCASE - STUDENT WORK", L + 36, T + 133, P.burg[3]);
      windowPane(pen, R - 230, T + 40, 180, 110, S, { cols: 3 }); sunShaft(pen, R - 220, T + 40, 150, 110, fy);
      const fx = L + 360; pen.r(fx, fy - 30, 90, 30, P.steel[3]); for (let j = 0; j < 4; j++) { pen.h(fx + 2, fy - 28 + j * 7, 86, P.steel[5]); pen.r(fx + 40, fy - 25 + j * 7, 10, 1, P.steel[1]); }
      const kx = R - 300; pen.r(kx, fy - 34, 30, 34, P.steel[2]); pen.r(kx + 4, fy - 30, 22, 18, P.steel[1]); pen.textC("KILN", kx + 15, fy - 40, P.burg[3]); pen.r(kx + 8, fy - 10, 14, 2, P.red[2]);
      plant(pen, L + 470, fy, P.leaf, P.orange);
    }
    // the reading loft and shelf-top platforms come from the physics data
    for (const p of plats) if (p.kind === "shelf") shelf(X(p.x0), X(p.x1) - X(p.x0), fy - X(p.y0), 7);
    for (const p of plats) if (p.kind === "loft") { const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0); for (const d of [6, x1 - x0 - 10]) pen.r(x0 + d, y + 6, 4, fy - y - 6, P.wood[1]); shelf(x0 + 14, x1 - x0 - 28, fy - y - 10, 9); }
  }
  function decorateStair(pen, Q) {
    const { L, T, R, F, W, school } = Q;
    const fy = shell(pen, Q, { floor: school === N ? "landingN" : "landingS", wainscot: 0, stripe: false, wall: school === N ? P.plasterN : P.stucco });
    if (school === N) {
      // painted block lower, cream plaster upper, navy level numbers
      M.cinder(pen, L, fy - 60, W, 60, "#c9c0a8", "#b2a88e", 3);
      pen.textC("1", L + 60, fy - 92, P.navy[3], 4); pen.textC("2", L + 60, X(C.UP_Y) - 92, P.navy[3], 4);
      windowPane(pen, L + 170, X(-760), 110, 150, N, { arch: true, cols: 3 }); sunShaft(pen, L + 175, X(-760), 90, 150, fy);
    } else {
      // bold supergraphic numerals and a vertical slot window
      for (const [lvl, y] of [["1", fy], ["2", X(C.UP_Y)]]) { pen.r(L + 30, y - 120, 60, 80, P.orange[3]); pen.textC(lvl, L + 60, y - 106, "#fffaf0", 10); }
      windowPane(pen, R - 150, X(-1000), 50, 380, S, { cols: 1 }); sunShaft(pen, R - 150, X(-1000), 40, 380, fy);
      pen.r(L, X(C.UP_Y) - 2, W, 2, P.orange[3]);
    }
    exitSign(pen, L + 10, fy - 110); exitSign(pen, R - 30, X(C.UP_Y) - 110);
    // sprinkler main + conduit along the ceiling, fire extinguisher cabinets, stair rules notice
    pen.r(L, T + 30, W, 4, P.red[1]); pen.h(L, T + 30, W, P.red[3]); for (let x = L + 30; x < R; x += 90) { pen.v(x, T + 34, 6, P.red[1]); pen.r(x - 2, T + 40, 5, 2, P.steel[4]); }
    pen.r(L, T + 40, W, 2, P.steel[3]);
    for (const [x, y] of [[R - 70, fy - 80], [L + 120, X(C.UP_Y) - 80]]) { pen.r(x, y, 20, 30, P.ink); pen.r(x + 1, y + 1, 18, 28, school === N ? P.wood[2] : P.steel[5]); pen.r(x + 4, y + 4, 12, 22, P.glass[2]); pen.r(x + 7, y + 9, 6, 15, P.red[2]); pen.r(x + 8, y + 6, 3, 3, P.ink2); }
    pen.r(L + 140, fy - 120, 50, 34, "#f4efe2"); pen.r(L + 140, fy - 120, 50, 6, school === N ? P.navy[3] : P.orange[3]); pen.text("WALK", L + 146, fy - 110, P.ink); pen.text("KEEP", L + 146, fy - 102, P.ink); pen.text("RIGHT", L + 146, fy - 94, P.ink);
    // upper-floor slab edge is a real walkway (painted by the platform pass)
  }
  function decorateClassroom(pen, Q, plats) {
    const { L, T, R, F, W, school } = Q;
    const fy = shell(pen, Q, { floor: school === N ? "vct" : "tile", wainscot: school === N ? 30 : 0 });
    if (school === N) {
      // whiteboard with a half-erased lesson, flag, clock-free wall, student work
      const bx = L + 150, by = T + 120; pen.r(bx - 3, by - 3, 236, 86, P.steel[3]); pen.r(bx, by, 230, 80, "#f4f6f5"); pen.h(bx - 6, by + 83, 242, P.steel[2]);
      pen.text("AP US HISTORY", bx + 8, by + 6, P.blue[0]); pen.text("UNIT 6: RECONSTRUCTION", bx + 8, by + 16, P.red[1]); for (let i = 0; i < 4; i++) pen.h(bx + 8, by + 30 + i * 9, 80 + (i * 37) % 90, "#5b6d8a");
      pen.dither(bx + 140, by + 20, 70, 40, "#c9d1d6", 1);
      for (let i = 0; i < 5; i++) { const px = bx + i * 46, py = T + 60; pen.r(px, py, 32, 24, ["#f6efa0", "#bfe2f7", "#f7c6d6", "#d3f0bc", "#ffd8a0"][i]); pen.h(px + 3, py + 6, 26, P.ink2); pen.h(px + 3, py + 10, 20, P.ink2); }
      for (let x = R - 300; x + 60 < R - 60; x += 90) { windowPane(pen, x, T + 40, 60, 90, N); sunShaft(pen, x + 6, T + 40, 46, 90, fy); }
      // flag on a wall staff, pull-down map, teacher's bookcase
      const fx0 = L + 40, fy0 = T + 70; pen.line(fx0, fy0 + 60, fx0 + 34, fy0, P.wood[3], 2); for (let j = 0; j < 7; j++) pen.r(fx0 + 34, fy0 + 2 + j * 3, 34, 3, j % 2 ? "#f4f1ea" : P.red[2]); pen.r(fx0 + 34, fy0 + 2, 15, 11, P.navy[3]); for (let i = 0; i < 6; i++) pen.p(fx0 + 36 + (i % 3) * 4, fy0 + 4 + Math.floor(i / 3) * 4, "#f4f1ea");
      pen.r(L + 400, T + 40, 120, 3, P.wood[1]); pen.r(L + 402, T + 43, 116, 64, "#e8dfc3"); for (let i = 0; i < 6; i++) pen.disc(L + 420 + i * 16, T + 70 + Math.round(Math.sin(i) * 8), 6 + (i % 3) * 2, i % 2 ? "#a9c48a" : "#d8c18f"); pen.r(L + 402, T + 43, 116, 64, "rgba(80,120,170,0.15)"); pen.text("UNITED STATES 1877", L + 406, T + 46, P.navy[2]);
      // background desk row (flat, behind the real desks)
      for (let i = 0; i < 5; i++) { const dx = L + 80 + i * 70; pen.r(dx, fy - 24, 36, 3, P.wood[3]); pen.v(dx + 2, fy - 21, 13, P.steel[2]); pen.v(dx + 33, fy - 21, 13, P.steel[2]); }
    } else {
      // cafeteria: serving line, menu board, tray return, big windows
      const sx = L + 70; pen.r(sx, fy - 46, 210, 46, P.steel[4]); pen.r(sx, fy - 48, 210, 3, P.steel[6]); pen.r(sx + 4, fy - 44, 202, 10, "#cfe6ee");
      for (let i = 0; i < 7; i++) { pen.r(sx + 8 + i * 28, fy - 40, 22, 6, [P.orange[4], P.gold[3], P.green[2], P.red[2]][i % 4]); }
      pen.r(sx, fy - 120, 210, 40, P.steel[1]); pen.r(sx + 2, fy - 118, 206, 36, "#2b2f36"); pen.text("TODAY: TACO TUESDAY", sx + 10, fy - 112, P.gold[4]); pen.text("FRUIT CUP . MILK . SALAD BAR", sx + 10, fy - 102, "#e9eef2"); pen.text("$2.75", sx + 170, fy - 92, P.orange[5]);
      for (let x = R - 320; x + 80 < R - 40; x += 100) { windowPane(pen, x, T + 40, 80, 110, S, { cols: 2 }); sunShaft(pen, x + 8, T + 40, 60, 110, fy); }
      banner(pen, L + 300, T + 40, 150, 14, P.burg[3], P.gold[4], "LUNCH - PERIOD 4");
    }
    // lift shaft frame around the real freight lift
    const lift = C.lifts.find(l => l.rooms && l.rooms[0] === Q.id);
    if (lift) { const x0 = X(lift.x0), x1 = X(lift.x1); pen.r(x0 - 4, T, 4, F - T, P.steel[2]); pen.r(x1, T, 4, F - T, P.steel[2]); pen.r(x0, T, x1 - x0, F - T, "rgba(20,16,26,0.5)"); for (let y = T + 6; y < F; y += 18) pen.h(x0, y, x1 - x0, P.steel[1]); pen.text("FREIGHT", x0 + 4, T + 14, P.yellow[1]); }
  }
  function decorateRobotics(pen, Q, plats) {
    const { L, T, R, F, W, school } = Q;
    const fy = shell(pen, Q, { floor: school === N ? "shop" : "stage", wainscot: 0, stripe: school === S, stripeY: 70 });
    { const gy2 = X(-1012); pen.r(L, gy2, W, 7, school === N ? P.yellow[2] : P.steel[3]); for (let x = L; x < R; x += 10) pen.r(x, gy2, 5, 7, school === N ? P.ink : P.steel[2]); pen.h(L, gy2, W, school === N ? "#fff3b0" : P.steel[5]); pen.h(L, gy2 + 7, W, P.ink); }
    if (school === N) {
      // pegboard of tools, component bins, trophy shelf, competition banner
      const px = L + 50, py = fy - 130; pen.r(px, py, 200, 80, "#c69b62"); for (let j = 3; j < 80; j += 6) for (let i = 3; i < 200; i += 6) pen.p(px + i, py + j, "#9c7342");
      const tools = [P.red[2], P.blue[1], P.steel[4], P.yellow[2], P.green[2], P.orange[4]]; for (let i = 0; i < 12; i++) { const tx = px + 10 + i * 15, th = 18 + (i % 3) * 8; pen.r(tx, py + 10, 3, th, tools[i % 6]); pen.r(tx - 2, py + 10 + th, 7, 3, tools[(i + 2) % 6]); }
      for (let i = 0; i < 3; i++) { pen.disc(px + 172 - i * 3, py + 40 + i * 2, 12 - i * 3, "#b8762c"); pen.disc(px + 172 - i * 3, py + 40 + i * 2, 9 - i * 3, "#c6a062"); }
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const bx = R - 280 + i * 18, by = fy - 120 + j * 14; pen.r(bx, by, 16, 12, [P.blue[1], P.red[2], P.yellow[2]][j]); pen.r(bx + 2, by + 2, 12, 4, "#f3efe4"); }
      pen.r(R - 280, fy - 128, 108, 4, P.steel[2]);
      for (let i = 0; i < 4; i++) { const tx = R - 150 + i * 26; pen.r(tx, fy - 150, 10, 2, P.gold[4]); pen.r(tx + 2, fy - 158, 6, 8, P.gold[3]); pen.r(tx + 4, fy - 166, 2, 8, P.gold[4]); pen.r(tx - 2, fy - 148, 14, 4, P.wood[2]); }
      banner(pen, L + 300, fy - 260, 140, 30, P.navy[2], P.gold[4], "OWLBOTICS|TEAM 6328");
      // whiteboard with a drivetrain sketch, parts shelf, cable trays, safety glasses station
      const wbx = L + 410, wby = fy - 210; pen.r(wbx - 2, wby - 2, 164, 84, P.steel[3]); pen.r(wbx, wby, 160, 80, "#f4f6f5"); pen.text("SWERVE V3", wbx + 6, wby + 5, P.blue[0]);
      pen.r(wbx + 20, wby + 22, 70, 40, "rgba(0,0,0,0)"); for (const [a, b2, c2, d2] of [[20, 22, 70, 1], [20, 61, 70, 1], [20, 22, 1, 40], [89, 22, 1, 40]]) pen.r(wbx + a, wby + b2, c2, d2, P.blue[1]); for (const [cx2, cy2] of [[28, 30], [80, 30], [28, 54], [80, 54]]) pen.disc(wbx + cx2, wby + cy2, 4, P.red[2]); pen.line(wbx + 100, wby + 30, wbx + 150, wby + 60, P.ink2); pen.text("6:1", wbx + 110, wby + 50, P.red[1]);
      pen.r(L + 40, T + 60, W - 80, 3, P.steel[2]); for (let x = L + 40; x < R - 40; x += 30) pen.v(x, T + 63, 5, P.steel[2]);
      pen.r(R - 70, fy - 110, 34, 26, P.steel[5]); pen.text("EYES", R - 66, fy - 106, P.red[1]); for (let i = 0; i < 3; i++) pen.r(R - 66 + i * 10, fy - 96, 8, 4, P.ink2);
      // half-built robot on the wall cart (background)
      const rx = L + 330; pen.r(rx, fy - 40, 60, 20, P.steel[3]); pen.r(rx + 6, fy - 58, 30, 18, P.navy[3]); pen.r(rx + 10, fy - 54, 8, 6, P.yellow[2]); for (const d of [6, 50]) pen.disc(rx + d, fy - 18, 6, P.ink);
      for (let x = L + 420; x + 80 < R - 300; x += 100) { windowPane(pen, x, T + 40, 70, 70, N); sunShaft(pen, x + 6, T + 40, 56, 70, fy); }
    } else {
      // Band Room: acoustic panels, risers, instrument lockers, stacked chairs, music stands silhouettes
      for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const ax = L + 30 + i * 46, ay = T + 30 + j * 50; pen.r(ax, ay, 40, 44, [P.burg[3], P.orange[3], P.burg[2]][(i + j) % 3]); pen.r(ax + 2, ay + 2, 36, 40, "rgba(0,0,0,0.12)"); pen.r(ax, ay, 40, 1, "rgba(255,255,255,0.22)"); pen.v(ax, ay, 44, "rgba(255,255,255,0.12)"); }
      for (let i = 0; i < 3; i++) pen.r(L + 30 + i * 40, fy - 10 * (i + 1), W - 60 - i * 80, 10 * (i + 1), [P.wood[3], P.wood[2], P.wood[3]][i]);
      for (let i = 0; i < 4; i++) { const lx = R - 200 + i * 36; pen.r(lx, fy - 100, 32, 100, P.wood[1]); pen.r(lx + 2, fy - 98, 28, 46, P.wood[2]); pen.r(lx + 2, fy - 48, 28, 46, P.wood[2]); pen.p(lx + 26, fy - 75, P.gold[4]); pen.p(lx + 26, fy - 25, P.gold[4]); }
      // cello and tuba silhouettes in the lockers' open bays
      pen.disc(R - 182, fy - 70, 8, "#a05a2c"); pen.r(R - 183, fy - 92, 2, 16, P.ink); pen.disc(R - 110, fy - 74, 10, P.gold[3]); pen.r(R - 118, fy - 92, 6, 14, P.gold[2]);
      for (let i = 0; i < 6; i++) { const cx = L + 70 + i * 10; pen.r(cx, fy - 40 - i * 3, 14, 3, P.burg[2]); }
      pen.r(L + 30, T + 140, 180, 12, "#f6eddc"); pen.text("WINTER CONCERT DEC 12", L + 36, T + 144, P.burg[3]);
      pen.r(R - 300, T + 150, 70, 44, P.ink2); for (let j = 0; j < 5; j++) pen.h(R - 296, T + 158 + j * 6, 62, "#e9eef2"); pen.r(R - 280, T + 157, 3, 4, "#e9eef2"); pen.r(R - 262, T + 163, 3, 4, "#e9eef2");
    }
    for (const p of plats) if (p.kind === "bench") { const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0); pen.r(x0, y, x1 - x0, 5, school === N ? P.steel[3] : P.wood[3]); pen.h(x0, y, x1 - x0, "#f2e6c9"); pen.h(x0, y + 5, x1 - x0, P.ink); for (const d of [4, x1 - x0 - 8]) pen.r(x0 + d, y + 5, 4, fy - y - 5, school === N ? P.steel[1] : P.wood[1]); if (school === N) { pen.r(x0 + 20, y - 10, 30, 10, P.navy[3]); pen.r(x0 + 24, y - 8, 6, 5, P.yellow[2]); pen.r(x0 + 80, y - 18, 24, 16, P.ink2); pen.r(x0 + 82, y - 16, 20, 11, P.blue[2]); } else { for (let i = 0; i < 3; i++) pen.r(x0 + 16 + i * 30, y - 8, 20, 8, P.ink2); } }
    const lift = C.lifts.find(l => l.rooms && l.rooms[1] === Q.id);
    if (lift) { const x0 = X(lift.x0), x1 = X(lift.x1); pen.r(x0 - 4, T, 4, F - T, P.steel[2]); pen.r(x1, T, 4, F - T, P.steel[2]); pen.r(x0, T, x1 - x0, F - T, "rgba(20,16,26,0.5)"); for (let y = T + 6; y < F; y += 18) pen.h(x0, y, x1 - x0, P.steel[1]); }
    if (school === N) for (const p of plats) if (p.kind === "counter") {}
  }
  function decorateCounter(pen, Q, plats) {
    for (const p of plats) if (p.kind === "counter") {
      const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0), fy = Q.F - 12, school = Q.school;
      pen.r(x0, y, x1 - x0, 5, school === N ? P.ink2 : P.steel[5]); pen.h(x0, y, x1 - x0, "#f2e6c9"); pen.h(x0, y + 5, x1 - x0, P.ink);
      pen.r(x0 + 2, y + 6, x1 - x0 - 4, fy - y - 6, school === N ? P.wood[2] : P.steel[3]);
      for (let i = x0 + 6; i < x1 - 10; i += 24) { pen.r(i, y + 12, 18, fy - y - 18, school === N ? P.wood[3] : P.steel[4]); pen.r(i + 8, y + 20, 3, 2, P.steel[6]); }
      if (school === N) { pen.r(x0 + 10, y - 12, 6, 12, P.steel[4]); pen.r(x0 + 30, y - 6, 14, 6, P.glass[2]); }
      else { pen.r(x0 + 10, y - 8, 30, 8, P.orange[4]); pen.r(x0 + 50, y - 10, 10, 10, P.red[2]); }
    }
  }
  function decorateTrophy(pen, Q, plats) {
    for (const p of plats) if (p.kind === "trophy") {
      const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0), fy = Q.F - 12, school = Q.school;
      pen.r(x0, y, x1 - x0, fy - y, P.wood[1]); pen.r(x0 + 3, y + 4, x1 - x0 - 6, fy - y - 22, school === N ? "#cfe0e6" : "#e7eef1");
      pen.r(x0, y, x1 - x0, 3, P.wood[3]); pen.h(x0, y, x1 - x0, "#f2e6c9"); pen.h(x0, y + 3, x1 - x0, P.ink);
      for (let i = 0; i < 5; i++) { const tx = x0 + 10 + i * 20, ty = fy - 40; pen.r(tx, ty, 10, 2, P.gold[4]); pen.r(tx + 1, ty - 10, 8, 10, P.gold[3]); pen.v(tx + 2, ty - 9, 8, P.gold[5]); pen.r(tx + 3, ty + 2, 4, 6, P.gold[2]); pen.r(tx - 1, ty + 8, 12, 3, P.wood[3]); }
      pen.r(x0 + 3, fy - 22, x1 - x0 - 6, 2, P.wood[3]); pen.r(x0 + 3, y + 30, x1 - x0 - 6, 2, P.wood[3]);
      for (let i = 0; i < 3; i++) pen.r(x0 + 12 + i * 32, y + 10, 18, 14, school === N ? P.navy[3] : P.orange[3]);
      pen.r(x0 + 5, y + 6, 3, fy - y - 28, "rgba(255,255,255,0.5)");
      pen.r(x0, fy - 20, x1 - x0, 20, P.wood[2]); pen.h(x0, fy - 20, x1 - x0, P.wood[4]);
    }
  }
  function decorateRoof(pen, Q, plats) {
    const { L, T, R, F, W, school } = Q;
    // nothing on the sky part (parallax shows through); deck + parapet + rooftop gear
    const deckY = F - 10;
    // far parapet along the back edge of the roof, then the deck surface
    if (school === N) { M.brick(pen, L, deckY - 16, W, 16, P.brickN, P.mortarN, 21, 8, 4); pen.r(L, deckY - 19, W, 3, P.concrete[4]); pen.h(L, deckY - 19, W, P.concrete[5]); }
    else { pen.r(L, deckY - 14, W, 14, P.stucco[2]); pen.r(L, deckY - 17, W, 3, P.steel[4]); pen.r(L, deckY - 6, W, 2, P.orange[3]); }
    if (school === N) { M.speckle(pen, L, deckY, W, 10, P.concrete[2], [P.concrete[1], P.concrete[3], "#5d5047"], 0.35, 4); }
    else { pen.r(L, deckY, W, 10, "#d9d6cf"); for (let x = L; x < R; x += 40) pen.v(x, deckY, 10, "#bdb8ae"); pen.h(L, deckY, W, "#f2efe8"); }
    // rooftop sign frame (wall-plane, behind play) and roof drains
    const sx = Math.round(L + W * 0.55); for (const d of [0, 120]) pen.r(sx + d, deckY - 90, 3, 74, P.steel[1]); pen.r(sx - 6, deckY - 96, 132, 4, P.steel[2]); for (let i = 0; i < 132; i += 12) pen.line(sx - 6 + i, deckY - 92, sx + 6 + i, deckY - 18, P.steel[1]);
    pen.textC(school === N ? "NORTHFIELD" : "SUNCREST", sx + 60, deckY - 88, school === N ? P.navy[5] : P.orange[4], 2);
    for (let x = L + 300; x < R; x += 520) { pen.r(x, deckY - 3, 8, 3, P.ink2); pen.h(x + 1, deckY - 3, 6, P.steel[3]); }
    for (const v of [L + 200, L + 1240, L + 2300]) if (v < R - 40) { pen.r(v, deckY - 22, 18, 22, P.steel[3]); pen.r(v - 3, deckY - 26, 24, 4, P.steel[4]); pen.h(v - 3, deckY - 26, 24, P.steel[5]); }
    if (school === S) for (let x = L + 2850; x + 60 < Math.min(R, L + 3300); x += 70) { pen.v(x + 8, deckY - 16, 16, P.ink2); pen.v(x + 48, deckY - 26, 26, P.ink2); pen.line(x, deckY - 16, x + 60, deckY - 32, P.blue[0], 2); for (let i = 0; i < 60; i += 6) pen.line(x + i, deckY - 16 - i * 0.27, x + i, deckY - 14 - i * 0.27, P.ink2); }
    // satellite dish and a few lost tennis balls
    const dx = L + 1700; pen.v(dx, deckY - 20, 20, P.steel[2]); pen.disc(dx - 2, deckY - 26, 9, "#e6e9ec"); pen.disc(dx - 3, deckY - 27, 6, "#cfd4da");
    for (const tx of [L + 600, L + 1950]) { pen.r(tx, deckY - 3, 3, 3, "#d8f36a"); pen.p(tx + 1, deckY - 2, "#9eb83c"); }
    // the HVAC block is a real solid; the water tank top is a real platform; antennas host real anchors
    for (const p of plats) if (p.kind === "tank") { const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0); pen.r(x0 + 6, y, x1 - x0 - 12, deckY - y - 26, school === N ? P.wood[2] : P.steel[4]); for (let j = y + 4; j < deckY - 26; j += 6) pen.h(x0 + 6, j, x1 - x0 - 12, school === N ? P.wood[1] : P.steel[3]); pen.r(x0, y, x1 - x0, 3, P.ink2); pen.h(x0, y, x1 - x0, "#f2e6c9"); for (let i = 0; i < 4; i++) pen.r(x0 + 8 + i * Math.floor((x1 - x0 - 20) / 3), deckY - 26, 3, 26, P.steel[1]); }
    for (const a of FT.World.prototype ? C.anchors.filter(a => a.kind === "antenna" && roomOf(a.x, a.y + 5) === Q.id) : []) { const x = X(a.x), y = X(a.y); pen.v(x, y, deckY - y, P.steel[2]); for (let i = 1; i < 4; i++) pen.h(x - 8 + i * 2, y + i * 26, 17 - i * 4, P.steel[2]); pen.p(x, y - 1, P.red[3]); }
  }
  function decorateOutdoor(pen, Q, plats) {
    const { L, T, R, F, W, school, theme } = Q;
    if (theme === "street") return decorateStreet(pen, Q, plats);
    // ground: brick pavers (N) or concrete plaza with planting strips (S)
    const gy = F - 10;
    if (school === N) { M.grass(pen, L, gy, W, 10, P.leaf, 5); for (let x = L + 60; x < R - 40; x += 1) if (x < L + 380 || x > L + 560) { /* lawn */ } M.brick(pen, L + 380, gy + 1, 180, 9, ["#5a2a24", "#77382c", "#934732", "#a65640", "#b86a50", "#c88468"], P.mortarN, 9, 6, 3); }
    else { M.speckle(pen, L, gy, W, 10, "#cfc8bb", ["#b7af9f", "#e2dbcf"], 0.15, 8); for (let x = L; x < R; x += 48) pen.v(x, gy, 10, "#a9a193"); M.grass(pen, L + 520, gy + 2, 120, 8, P.leaf, 6); }
    // crest monument
    const mx = L + 620;
    if (school === N) { M.brick(pen, mx, gy - 40, 80, 40, P.brickN, P.mortarN, 12); pen.r(mx - 3, gy - 44, 86, 4, P.concrete[4]); pen.r(mx + 10, gy - 34, 60, 24, P.navy[2]); pen.textC("NORTHFIELD", mx + 40, gy - 31, P.navy[7]); pen.textC("EST. 1923", mx + 40, gy - 23, P.gold[4]); pen.textC("ACADEMY", mx + 40, gy - 15, P.navy[7]); }
    else { pen.r(mx, gy - 46, 90, 46, P.stucco[3]); pen.r(mx, gy - 46, 90, 4, P.orange[3]); crest(pen, mx + 22, gy - 24, S, 1); pen.text("SUNCREST", mx + 40, gy - 30, P.burg[3]); pen.text("HIGH", mx + 40, gy - 22, P.burg[3]); }
    // lacrosse goal / shade structure
    if (school === N) { const gx = L + 260; pen.r(gx, gy - 40, 2, 40, "#e9ecef"); pen.r(gx + 50, gy - 40, 2, 40, "#e9ecef"); pen.r(gx, gy - 40, 52, 2, "#e9ecef"); for (let i = 3; i < 50; i += 4) pen.line(gx + i, gy - 38, gx + i - 6, gy, "rgba(255,255,255,0.45)"); }
    else { const sx = L + 250; pen.v(sx, gy - 90, 90, P.steel[2]); pen.v(sx + 140, gy - 70, 70, P.steel[2]); for (let i = 0; i < 140; i++) pen.v(sx + i, gy - 90 + Math.round(i * 0.14), 3, i % 20 < 10 ? P.orange[4] : P.orange[5]); }
    // planters / hedges along the facade
    for (let x = L + 40; x < L + 200; x += 26) foliage(pen, x, gy - 6, 9, P.leaf, x);
    // trees: real branch platform hosts the canopy
    for (const p of plats) if (p.kind === "tree") {
      const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0), cx = Math.round((x0 + x1) / 2);
      pen.r(cx - 4, y, 9, gy - y, P.wood[1]); pen.v(cx - 4, y, gy - y, P.wood[2]); pen.v(cx + 3, y, gy - y, P.wood[0]);
      pen.r(x0, y, x1 - x0, 4, P.wood[2]); pen.h(x0, y, x1 - x0, P.wood[4]);
      foliage(pen, cx, y - 40, 40, P.leaf, 77 + school); foliage(pen, cx - 36, y - 14, 22, P.leaf, 79); foliage(pen, cx + 40, y - 18, 24, P.leaf, 81);
    }
    // the real bench platform
    for (const p of plats) if (p.kind === "bench") { const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0); pen.r(x0, y, x1 - x0, 3, P.wood[3]); pen.h(x0, y, x1 - x0, "#f2e6c9"); pen.r(x0, y - 12, x1 - x0, 3, P.wood[3]); for (const d of [4, x1 - x0 - 6]) { pen.r(x0 + d, y + 3, 3, gy - y - 3, P.ink2); pen.r(x0 + d, y - 12, 2, 12, P.ink2); } }
  }
  function decorateStreet(pen, Q, plats) {
    const { L, T, R, F, W } = Q, gy = F - 15;
    const sidings = [["#8fa6b5", "#7c93a3", "#5d7383"], ["#c9b490", "#b39d78", "#8f7a58"], ["#a9b98f", "#93a479", "#6f805a"], ["#d8c9c0", "#c2b2a8", "#9c8b80"], ["#b58f84", "#9e7a70", "#7a5a52"]];
    for (let i = 0, hx = L + 30; hx < R - 60; i++, hx += 190) {
      const sd = sidings[i % sidings.length], hw = 150, hh = 74, base = gy - 14, roofH = 36;
      for (let y = base - hh; y < base; y += 3) pen.r(hx, y, hw, 3, (y / 3) % 2 ? sd[0] : sd[1]);
      for (let k = 0; k < roofH; k++) pen.h(hx - 8 + Math.round(k * (hw / 2 + 8) / roofH), base - hh - k, hw + 16 - 2 * Math.round(k * (hw / 2 + 8) / roofH), k % 3 ? "#4b4a52" : "#5a5962");
      pen.r(hx + 18, base - hh + 14, 26, 22, "#e9e3d0"); pen.r(hx + 20, base - hh + 16, 22, 18, "#3f5a6e"); pen.r(hx + 20, base - hh + 16, 22, 5, "#f3d2a0");
      pen.r(hx + hw - 44, base - hh + 14, 26, 22, "#e9e3d0"); pen.r(hx + hw - 42, base - hh + 16, 22, 18, "#3f5a6e");
      pen.r(hx + hw / 2 - 9, base - 34, 18, 34, ["#7a2335", "#2d3f66", "#2f6b47"][i % 3]); pen.r(hx + hw / 2 - 26, base - 40, 52, 4, sd[2]); for (const d of [-24, 22]) pen.r(hx + hw / 2 + d, base - 36, 3, 36, "#e9e3d0");
      foliage(pen, hx + 10, base - 10, 12, P.leaf, i * 5); foliage(pen, hx + hw - 6, base - 8, 10, P.leaf, i * 5 + 1);
      for (let x = hx - 10; x < hx + hw + 30; x += 5) { pen.r(x, base - 10, 3, 10, "#efe9dc"); pen.p(x + 1, base - 11, "#efe9dc"); } pen.h(hx - 10, base - 7, hw + 40, "#efe9dc");
      pen.r(hx - 20, base, hw + 60, 8, "#6c9a52");
    }
    // sidewalk, curb, road (road runs into the depth band behind the sidewalk)
    pen.r(L, gy - 6, W, 6, P.asphalt[2]); for (let x = L; x < R; x += 40) pen.r(x + 10, gy - 4, 18, 1, "#e8e2cc");
    pen.r(L, gy, W, 2, P.concrete[4]); M.speckle(pen, L, gy + 2, W, 13, P.concrete[3], [P.concrete[2], P.concrete[4]], 0.12, 3); for (let x = L; x < R; x += 32) pen.v(x, gy + 2, 13, P.concrete[2]);
    const mid = Math.round((L + R) / 2);
    for (let i = -6; i <= 6; i++) pen.r(mid + i * 14 - 5, gy - 6, 9, 6, "#e9e5d8");
    // utility poles + sagging wires (above the playfield), hydrant, mailbox, school signs
    for (const px of [L + 120, R - 120]) { pen.r(px, gy - 220, 5, 220, P.wood[1]); pen.v(px, gy - 220, 220, P.wood[2]); pen.r(px - 16, gy - 210, 37, 3, P.wood[1]); pen.r(px - 14, gy - 214, 3, 4, P.glass[2]); pen.r(px + 15, gy - 214, 3, 4, P.glass[2]); }
    for (let i = 0; i <= R - L - 240; i++) { const t = i / (R - L - 240), sag = Math.round(Math.sin(t * Math.PI) * 18); pen.p(L + 120 + i, gy - 212 + sag, P.ink); pen.p(L + 120 + i, gy - 205 + sag, P.ink2); }
    const hx = mid + 300; pen.r(hx, gy - 14, 8, 14, P.red[2]); pen.r(hx - 2, gy - 10, 12, 3, P.red[2]); pen.r(hx + 1, gy - 17, 6, 3, P.red[3]);
    const bx = mid - 330; pen.r(bx, gy - 22, 3, 22, P.steel[2]); pen.r(bx - 6, gy - 34, 15, 12, P.blue[0]); pen.r(bx - 6, gy - 34, 15, 3, P.blue[1]); pen.text("US", bx - 4, gy - 29, "#e8eef6");
    for (const [sx, t, sc] of [[L + 20, "NORTHFIELD ACADEMY <", N], [R - 120, "> SUNCREST HIGH", S]]) { const ramp = sc === N ? P.navy : P.orange; pen.v(sx + 48, gy - 70, 70, P.steel[2]); pen.r(sx, gy - 86, 98, 16, ramp[2]); pen.h(sx, gy - 86, 98, ramp[5]); pen.text(t, sx + 4, gy - 81, "#fbf8f1"); }
    // real street furniture platforms: parked car, bus shelter roof, billboard
    for (const p of plats) {
      const x0 = X(p.x0), x1 = X(p.x1), y = X(p.y0), w = x1 - x0;
      if (p.kind === "car") {
        const cy = gy; pen.r(x0 - 12, y + 2, w + 24, cy - y - 12, "#3f6a9a"); pen.r(x0 + 6, y - 16, w - 30, 18, "#3f6a9a"); pen.r(x0 + 10, y - 13, (w - 40) / 2, 13, P.glass[2]); pen.r(x0 + 14 + (w - 40) / 2, y - 13, (w - 40) / 2, 13, P.glass[1]);
        pen.h(x0 - 12, y + 2, w + 24, "#5e8dc0"); pen.h(x0 + 6, y - 16, w - 30, "#f2e6c9"); pen.r(x0 - 12, cy - 16, w + 24, 4, P.steel[2]);
        for (const d of [x0, x1 - 6]) { pen.disc(d, cy - 8, 7, P.ink); pen.disc(d, cy - 8, 3, P.steel[4]); }
        pen.r(x1 + 8, y + 6, 4, 3, "#ffe9a0"); pen.r(x0 - 12, y + 6, 3, 3, P.red[2]);
      } else if (p.kind === "shelter") {
        pen.r(x0, y, w, 5, P.steel[2]); pen.h(x0, y, w, "#f2e6c9"); pen.h(x0, y + 5, w, P.ink);
        for (const d of [3, w - 6]) pen.r(x0 + d, y + 5, 3, gy - y - 5, P.steel[1]);
        pen.r(x0 + 10, y + 10, w - 20, gy - y - 40, "rgba(190,220,235,0.35)"); pen.r(x0 + 16, y + 14, 34, 46, P.purple[1]); pen.textC("BUS", x0 + 33, y + 20, "#efe9ff"); pen.textC("12", x0 + 33, y + 28, "#efe9ff", 2);
        pen.r(x0 + 12, gy - 24, w - 24, 3, P.wood[3]); pen.r(x0 + 14, gy - 21, 2, 21, P.ink2); pen.r(x1 - 16, gy - 21, 2, 21, P.ink2);
      } else if (p.kind === "billboard") {
        pen.r(x0 - 14, y - 70, w + 28, 70, P.ink); pen.r(x0 - 12, y - 68, w + 24, 66, "#f7efdc");
        pen.r(x0 - 12, y - 68, w + 24, 14, P.navy[3]); pen.textC("MAPLE JUNCTION", (x0 + x1) / 2, y - 64, "#fbf8f1");
        pen.textC("FALL FESTIVAL", (x0 + x1) / 2, y - 46, P.burg[3], 2); pen.textC("OCT 19 . MAIN ST", (x0 + x1) / 2, y - 28, P.orange[2]);
        foliage(pen, x0 + 6, y - 14, 6, P.leaf, 3);
        pen.r(x0, y, w, 4, P.steel[2]); pen.h(x0, y, w, "#f2e6c9"); pen.h(x0, y + 4, w, P.ink);
        for (const d of [Math.round(w * 0.3), Math.round(w * 0.7)]) pen.r(x0 + d, y + 4, 4, gy - y - 4, P.steel[1]);
      }
    }
    // street lamps and the traffic signal host real anchors
    for (const a of C.anchors) if ((a.kind === "lamp" || a.kind === "signal") && roomOf(a.x, a.y) === Q.id) {
      const x = X(a.x), y = X(a.y);
      if (a.kind === "lamp") { pen.r(x - 30, y - 2, 3, gy - y + 2, P.ink2); pen.r(x - 30, y - 4, 32, 3, P.ink2); pen.r(x - 4, y - 2, 10, 4, P.ink2); pen.h(x - 3, y + 2, 8, "#fff2c0"); }
      else { pen.r(x - 2, y + 2, 4, gy - y - 2, P.ink2); pen.r(x - 6, y - 50, 13, 40, P.ink); ["#e25454", "#f5d040", "#7cf29b"].forEach((c, i) => pen.disc(x, y - 43 + i * 12, 4, i === 2 ? c : P.ink2)); }
    }
  }
  // ------------------------------------------------------------------ public: bake a room layer
  const cache = new Map();
  function bakeRoom(id) {
    if (cache.has(id)) return cache.get(id);
    const r = C.rooms[id], Q = ctxRoom(r);
    const cv = K.canvas(Q.W, Q.H), pen = new Pen(cv.getContext("2d"), Q.L, Q.T);
    const plats = C.plats.filter(p => { const cx = (p.x0 + p.x1) / 2, cy = Math.min(p.y0, p.y1) - 2; return roomOf(cx, cy) === id || roomOf(cx, (p.y0 + p.y1) / 2 - 2) === id; });
    if (!r.outdoor) {
      switch (r.theme) {
        case "gym": decorateGym(pen, Q, plats); break;
        case "hall": decorateHall(pen, Q); decorateTrophy(pen, Q, plats); break;
        case "library": decorateLibrary(pen, Q, plats); break;
        case "stair": decorateStair(pen, Q); break;
        case "classroom": decorateClassroom(pen, Q, plats); decorateCounter(pen, Q, plats); break;
        case "robotics": decorateRobotics(pen, Q, plats); break;
      }
      aoBands(pen, Q.L, Q.T, Q.W, Q.H);
    } else if (r.theme === "roof") decorateRoof(pen, Q, plats);
    else decorateOutdoor(pen, Q, plats);
    for (const p of plats) paintPlat(pen, p, Q.school, Q.F);
    for (const a of C.anchors) if (roomOf(a.x, a.y) === id || roomOf(a.x, a.y + 30) === id) paintAnchor(pen, a, Q.school);
    // banner stands (objective markers) are painted as part of the gym floor
    C.stands.forEach((st, team) => { if (roomOf(st.x, -30) !== id) return; const x = X(st.x), fy = Q.F - 12; const ramp = team ? P.orange : P.navy; pen.r(x - 27, fy - 4, 54, 4, P.ink2); pen.r(x - 26, fy - 3, 52, 2, ramp[3]); pen.h(x - 26, fy - 3, 52, ramp[5]); for (let i = -36; i <= 36; i += 6) pen.r(x + i, fy + 2, 3, 1, ramp[4]); pen.textC("HOME", x, fy - 12, ramp[3]); });
    const out = { cv, ox: Q.L, oy: Q.T };
    cache.set(id, out);
    return out;
  }
  // ------------------------------------------------------------------ facades seen from outdoors
  const facades = new Map();
  // Ground section under each ground-floor room: interior floor slab and foundation, courtyard lawn,
  // Maple Street curb, Sun Court plaza paving. Baked once per room, drawn under the walking line.
  const grounds = new Map();
  const GROUND = { 7: "lawn", 8: "street", 9: "plaza" };
  function groundSection(rid) {
    if (grounds.has(rid)) return grounds.get(rid);
    const r = C.rooms[rid], L = X(r.x0), R = X(r.x1), W = R - L, Hh = 120, school = r.x0 > C.TOTAL / 2 ? S : N;
    const cv = K.canvas(W, Hh), pen = new Pen(cv.getContext("2d"), L, 0), kind = GROUND[rid] || "interior";
    if (kind === "interior") {
      const edge = school === N ? P.wood[2] : "#5a5262";
      pen.r(L, 0, W, 2, edge); pen.r(L, 2, W, 5, P.concrete[4]); pen.h(L, 2, W, P.concrete[5]); pen.h(L, 7, W, P.concrete[2]);
      pen.r(L, 8, W, 9, P.concrete[1]); for (let x = L + 6; x < R; x += 24) pen.p(x, 12, P.concrete[0]); for (let x = L; x < R; x += 96) pen.v(x, 8, 9, P.concrete[0]);
      pen.r(L, 17, W, Hh - 17, "#2b2421"); for (let i = 0; i < W / 9; i++) pen.p(L + Math.floor(hash(i, rid) * W), 38 + Math.floor(hash(i, rid + 3) * 70), "#3a302b");
    } else if (kind === "street") {
      pen.r(L, 0, W, 2, P.concrete[5]); pen.r(L, 2, W, 6, P.concrete[4]); pen.h(L, 8, W, P.concrete[2]); for (let x = L; x < R; x += 40) pen.v(x, 0, 8, P.concrete[3]);
      pen.r(L, 9, W, 8, "#55504a"); for (let x = L; x < R; x += 3) pen.p(x, 10 + (x % 5), "#6e6862");
      pen.r(L, 17, W, Hh - 17, "#3a2e26"); for (let i = 0; i < W / 7; i++) pen.p(L + Math.floor(hash(i, 88) * W), 20 + Math.floor(hash(i, 89) * 90), "#4b3d31");
    } else if (kind === "lawn") {
      pen.r(L, 0, W, 3, P.leaf[3]); for (let x = L; x < R; x += 2) pen.p(x, (x % 3) ? 0 : 1, P.leaf[4]); pen.h(L, 3, W, P.leaf[1]);
      pen.r(L, 4, W, 14, "#5a4030"); for (let i = 0; i < W / 5; i++) pen.p(L + Math.floor(hash(i, 71) * W), 6 + Math.floor(hash(i, 72) * 11), i % 3 ? "#6e5240" : "#8b8274");
      pen.r(L, 18, W, Hh - 18, "#3a2b22");
    } else {
      pen.r(L, 0, W, 4, P.stucco[4] || "#e3d2b8"); for (let x = L; x < R; x += 12) pen.v(x, 0, 4, P.stucco[2] || "#b9a68a"); pen.h(L, 4, W, P.burg[3]);
      pen.r(L, 5, W, 5, "#c9b48f"); pen.r(L, 10, W, Hh - 10, "#3d3028"); for (let i = 0; i < W / 8; i++) pen.p(L + Math.floor(hash(i, 61) * W), 14 + Math.floor(hash(i, 62) * 90), "#4c3d32");
    }
    const out = { cv, ox: L, oy: 0 }; grounds.set(rid, out); return out;
  }
  function bakeFacade(school) {
    if (facades.has(school)) return facades.get(school);
    const x0w = school ? C.TOTAL - 4400 : 0, x1w = school ? C.TOTAL : 4400;
    const L = X(x0w), R = X(x1w), T = X(C.ROOF_Y), F = 0, W = R - L;
    const cv = K.canvas(W, F - T), pen = new Pen(cv.getContext("2d"), L, T);
    if (school === N) {
      M.brick(pen, L, T, W, F - T, P.brickN, P.mortarN, 31);
      // limestone base, string courses, cornice with dentils
      pen.r(L, F - 26, W, 26, P.concrete[4]); for (let x = L; x < R; x += 22) pen.v(x, F - 26, 26, P.concrete[3]); pen.h(L, F - 26, W, P.concrete[5]);
      pen.r(L, T, W, 9, P.concrete[4]); pen.h(L, T + 9, W, P.concrete[2]); for (let x = L; x < R; x += 6) pen.r(x, T + 10, 3, 3, P.concrete[4]);
      pen.r(L, X(C.UP_Y) - 4, W, 5, P.concrete[4]); pen.h(L, X(C.UP_Y) + 1, W, P.concrete[2]);
      for (const fy of [X(C.UP_Y) - 6, F - 28]) for (let x = L + 30; x + 50 < R - 40; x += 110) {
        windowPane(pen, x, fy - 150, 50, 120, N, { arch: true, opaque: true });
        pen.r(x + 21, fy - 165, 8, 7, P.concrete[5]); pen.r(x - 6, fy - 26, 62, 4, P.concrete[4]);
      }
      // ivy climbing the brick, downspouts at the bays
      for (let i = 0; i < 18; i++) { const ix = L + 20 + Math.floor(hash(i, 41) * (W - 40)), iy = F - 30 - Math.floor(hash(i, 42) * 200); for (let k = 0; k < 6; k++) foliage(pen, ix + Math.round(Math.sin(k) * 6), iy - k * 14, 5 + (k % 3), P.leaf, i * 9 + k); }
      for (let x = L + 140; x < R; x += 660) { pen.r(x, T + 12, 4, F - T - 38, P.steel[2]); pen.v(x, T + 12, F - T - 38, P.steel[4]); }
      const cx = R - 520; pen.r(cx - 122, T + 28, 244, 38, P.concrete[5]); pen.r(cx - 118, T + 32, 236, 30, P.navy[2]); pen.textC("NORTHFIELD ACADEMY", cx, T + 38, P.navy[7], 2); pen.textC("FOUNDED 1923", cx, T + 52, P.gold[4]);
      crest(pen, cx - 150, T + 48, N, 1); crest(pen, cx + 150, T + 48, N, 1);
    } else {
      pen.r(L, T, W, F - T, P.stucco[3]); for (let y = T + 20; y < F; y += 60) pen.h(L, y, W, P.stucco[2]); for (let x = L; x < R; x += 120) pen.v(x, T, F - T, P.stucco[2]);
      pen.r(L, T, W, 12, P.orange[3]); pen.h(L, T + 12, W, P.burg[3]); pen.r(L, F - 24, W, 24, P.burg[3]); pen.h(L, F - 24, W, P.burg[5]);
      for (const fy of [X(C.UP_Y), F - 24]) {
        for (let x = L + 40; x + 140 < R - 40; x += 200) {
          windowPane(pen, x, fy - 170, 140, 120, S, { cols: 4, opaque: true });
          pen.r(x - 8, fy - 180, 156, 5, P.steel[3]); pen.h(x - 8, fy - 180, 156, P.steel[5]); for (let i = 0; i < 156; i += 8) pen.v(x - 8 + i, fy - 175, 4, P.steel[2]);
          for (const d of [-10, 144]) { pen.r(x + d, fy - 176, 5, 132, P.orange[3]); pen.v(x + d, fy - 176, 132, P.orange[5]); }
        }
      }
      const cx = L + 520; pen.r(cx - 124, T + 26, 248, 44, P.burg[3]); pen.h(cx - 124, T + 26, 248, P.burg[5]); pen.textC("SUNCREST HIGH SCHOOL", cx, T + 34, P.gold[4], 2); pen.textC("HOME OF THE WILDCATS", cx, T + 52, "#fbf8f1"); crest(pen, cx - 154, T + 48, S, 1); crest(pen, cx + 154, T + 48, S, 1);
    }
    const out = { cv, ox: L, oy: T };
    facades.set(school, out);
    return out;
  }
  // ------------------------------------------------------------------ parallax backdrop (sky, clouds, town)
  let strips = null;
  function makeStrips() {
    const town = K.canvas(1400, 120), tp = new Pen(town.getContext("2d"));
    // far layer: cool hills, water tower with "MAPLE JCT", church steeple, rooftops
    for (let x = 0; x < 1400; x++) { const h = 40 + Math.round(Math.sin(x * 0.006) * 10 + Math.sin(x * 0.017) * 5); tp.v(x, 120 - h, h, "#9fb1bf"); }
    for (let i = 0; i < 40; i++) { const x = Math.floor(hash(i, 1) * 1380), w = 18 + Math.floor(hash(i, 2) * 30), h = 14 + Math.floor(hash(i, 3) * 22); tp.r(x, 120 - h - 20, w, h + 20, "#8ea2b3"); for (let k = 0; k < w / 2; k++) tp.h(x + k, 120 - h - 20 - Math.floor(k * 0.6), w - 2 * k, "#8ea2b3"); }
    const wx = 520; tp.r(wx - 2, 30, 4, 70, "#7d91a3"); tp.r(wx - 14, 30, 4, 70, "#7d91a3"); tp.r(wx + 10, 30, 4, 70, "#7d91a3"); tp.r(wx - 20, 14, 40, 18, "#8ea2b3"); tp.r(wx - 18, 10, 36, 4, "#7d91a3"); tp.textC("MAPLE JCT", wx, 20, "#d9e3ea");
    const sx = 1050; tp.r(sx - 6, 40, 12, 60, "#8ea2b3"); for (let k = 0; k < 6; k++) tp.h(sx - 6 + k, 40 - k * 3, 12 - k * 2, "#8ea2b3"); tp.v(sx, 18, 6, "#8ea2b3");
    const near = K.canvas(1200, 110), np = new Pen(near.getContext("2d"));
    for (let i = 0; i < 26; i++) { const x = i * 46 + Math.floor(hash(i, 7) * 20); if (hash(i, 8) > 0.42) { const w = 38 + Math.floor(hash(i, 9) * 20), h = 24 + Math.floor(hash(i, 10) * 16); np.r(x, 110 - h, w, h, "#6f8f7d"); for (let k = 0; k < w / 2 + 4; k++) np.h(x - 4 + k, 110 - h - Math.floor(k * 0.55), w + 8 - 2 * k, "#5f7f6d"); np.r(x + 6, 110 - h + 6, 6, 6, "#a9c2b3"); np.r(x + w - 14, 110 - h + 6, 6, 6, "#a9c2b3"); } else foliage(np, x + 20, 110 - 26 - Math.floor(hash(i, 11) * 12), 16 + Math.floor(hash(i, 12) * 8), ["#2f4a3a", "#3c5c47", "#4a6e55", "#58806a", "#6a957c", "#7fa88f"], i); }
    np.r(0, 104, 1200, 6, "#5f7f6d");
    const clouds = K.canvas(1600, 140), cp = new Pen(clouds.getContext("2d"));
    for (let i = 0; i < 9; i++) { const x = Math.floor(hash(i, 21) * 1500), y = 10 + Math.floor(hash(i, 22) * 100), w = 40 + Math.floor(hash(i, 23) * 60); cp.r(x, y, w, 6, "#f4ecdf"); cp.r(x + 8, y - 4, w - 20, 4, "#fbf6ec"); cp.r(x + 18, y - 8, w / 3, 4, "#fbf6ec"); cp.h(x, y + 6, w, "#d9d3cf"); }
    strips = { town, near, clouds };
  }
  // sky bands (each art pixel row picks a colour; dithered seams) — drawn in screen art space
  function drawBackdrop(ctx, vx, vy, w, h, t) {
    if (!strips) makeStrips();
    const S0 = P.sky;
    const horizon = Math.round(h * 0.7 + (vy + 360) * 0.02);
    for (let y = 0; y < h; y++) {
      const k = Math.max(0, Math.min(1, y / horizon)), idx = Math.min(S0.length - 1, Math.floor(k * k * (S0.length - 1) + 0.0001));
      ctx.fillStyle = S0[idx]; ctx.fillRect(0, y, w, 1);
      const next = S0[Math.min(S0.length - 1, idx + 1)], frac = k * k * (S0.length - 1) - idx;
      if (frac > 0.85) { ctx.fillStyle = next; for (let x = (y * 3) % 4; x < w; x += 4) ctx.fillRect(x, y, 1, 1); }
    }
    // low warm sun (pixel disc with ring dither)
    const sunX = Math.round(w * 0.18 - (vx * 0.02) % 50), sunY = horizon - 50;
    const pen = new Pen(ctx); pen.disc(sunX, sunY, 16, "#fff1cf"); pen.disc(sunX, sunY, 12, "#fff8e6");
    const cx = -Math.round((vx * 0.08 + t * 3) % 1600);
    ctx.drawImage(strips.clouds, cx, Math.round(horizon * 0.15)); ctx.drawImage(strips.clouds, cx + 1600, Math.round(horizon * 0.15));
    const tx = -Math.round((vx * 0.2) % 1400); for (let o = 0; o < 3; o++) ctx.drawImage(strips.town, tx + o * 1400, horizon - 100);
    const nx = -Math.round((vx * 0.4) % 1200); for (let o = 0; o < 3; o++) ctx.drawImage(strips.near, nx + o * 1200, horizon - 70);
    ctx.fillStyle = "#4f6f5d"; ctx.fillRect(0, horizon + 40, w, h);
  }
  // ------------------------------------------------------------------ cut sections (walls, slabs, ground)
  const solidCache = new Map();
  function solidArt(i) {
    if (solidCache.has(i)) return solidCache.get(i);
    const s = C.solids[i]; if (s.mat === "air" || s.kind === "ground") { solidCache.set(i, null); return null; }
    const L = X(s.x0), T = X(s.y0), R = X(s.x1), B = X(s.y1), w = Math.min(R - L, 4000), h = Math.min(B - T, 2000);
    const cv = K.canvas(w, h), pen = new Pen(cv.getContext("2d"), L, T);
    const north = s.x0 < C.TOTAL / 2;
    if (s.kind === "hvac") { pen.r(L, T, w, h, P.steel[3]); for (let x = L + 4; x < L + w - 30; x += 5) pen.v(x, T + 6, h - 12, P.steel[1]); pen.disc(L + w - 18, T + h / 2, 12, P.steel[1]); pen.disc(L + w - 18, T + h / 2, 9, P.steel[2]); pen.h(L, T, w, P.steel[5]); pen.r(L, T, w, 1, "#f2e6c9"); }
    else if (s.kind === "parapet") { pen.r(L, T, w, h, north ? P.brickN[3] : P.stucco[2]); pen.r(L, T, w, 3, north ? P.concrete[4] : P.orange[3]); }
    else if (s.kind === "edge") { M.brick(pen, L, T, w, h, north ? P.brickN : ["#8a7a63", "#a6957a", "#bba98b", "#ccbb9c", "#dbcbad", "#e6d8bc"], north ? P.mortarN : ["#9d917e", "#b5a993", "#cbbfa8"], i); }
    else {
      // cross-section: poché fill with a crisp edge; slabs show their floor build-up
      const base = s.kind === "slab" ? P.concrete[1] : north ? "#3e2a2a" : "#4a4340";
      pen.r(L, T, w, h, base);
      for (let k = 0; k < w + h; k += 6) for (let j = 0; j < h; j++) { const x = L + k - j; if (x >= L && x < L + w && (j + k) % 6 === 0) pen.p(x, T + j, s.kind === "slab" ? P.concrete[2] : north ? "#4b3434" : "#57504c"); }
      pen.r(L, T, w, 1, P.ink); pen.r(L, T + h - 1, w, 1, P.ink); pen.v(L, T, h, P.ink); pen.v(L + w - 1, T, h, P.ink);
      if (s.kind === "slab") { pen.h(L, T, w, P.concrete[4]); pen.h(L, T + 1, w, P.concrete[3]); }
    }
    const out = { cv, ox: L, oy: T }; solidCache.set(i, out); return out;
  }
  // ------------------------------------------------------------------ dynamic gameplay sprites
  function drawDoor(pen, d, st) {
    const x = X(d.x0), w = X(d.x1) - x, y = X(d.y0), h = X(d.y1) - y, north = d.school !== 1;
    const wood = north ? P.wood : null;
    pen.r(x - 2, y - 5, w + 4, h + 5, P.ink); pen.r(x - 1, y - 4, w + 2, 3, north ? P.wood[4] : P.steel[4]);
    pen.r(x, y - 1, w, h + 1, P.void);
    if (st.state === "broken") { pen.r(x - 6, X(d.y1) - 5, w + 12, 4, north ? P.wood[2] : P.burg[3]); pen.h(x - 6, X(d.y1) - 5, w + 12, north ? P.wood[4] : P.burg[4]); for (let i = 0; i < 4; i++) pen.r(x + 2 + i * 6, X(d.y1) - 8 + (i % 2) * 2, 3, 2, north ? P.wood[3] : P.steel[3]); pen.v(x, y + 10, 10, P.steel[2]); return; }
    const open = st.state === "open" || st.state === "swing" ? (st.state === "swing" ? 1 : 0.85) : 0;
    const dw = Math.max(3, Math.round(w * (1 - open * 0.78)));
    const dx = st.dir < 0 ? x + w - dw : x;
    const body = north ? P.wood[3] : P.burg[3], hi = north ? P.wood[5] : P.burg[5], lo = north ? P.wood[1] : P.burg[1];
    pen.r(dx, y, dw, h, body); pen.v(dx, y, h, hi); pen.v(dx + dw - 1, y, h, lo);
    if (dw > 10) { pen.r(dx + 3, y + 8, dw - 6, 20, P.glass[1]); pen.r(dx + 4, y + 9, 2, 18, P.glass[3]); pen.r(dx + dw - 5, y + Math.floor(h * 0.55), 2, 5, P.gold[4]); pen.r(dx + 3, y + h - 22, dw - 6, 1, lo); pen.r(dx + 3, y + h - 12, dw - 6, 8, north ? P.wood[2] : P.steel[3]); }
    for (let i = st.hp; i < 3; i++) { pen.line(dx + 2, y + 34 + i * 10, dx + dw - 3, y + 38 + i * 10, P.ink2); pen.p(dx + Math.floor(dw / 2), y + 36 + i * 10, hi); }
  }
  function drawDoorSign(pen, d, side) {
    const other = C.rooms[side === "a" ? d.b : d.a], label = other.short.toUpperCase();
    const w = pen.textW(label) + 8, y = X(d.y0) - 18;
    const x = side === "a" ? X(d.x0) - 4 - w : X(d.x1) + 4;
    pen.r(x, y, w, 11, P.ink); pen.r(x + 1, y + 1, w - 2, 9, "#1f6b45"); pen.text(label, x + 4, y + 3, "#e8fff2");
    const ax = side === "a" ? x + w : x - 4; pen.r(ax, y + 4, 4, 3, "#1f6b45"); pen.p(side === "a" ? ax + 3 : ax, y + 5, "#e8fff2");
  }
  function drawBreakable(pen, k, st) {
    const x = X(k.x0), y = X(k.y0), w = X(k.x1) - x, h = X(k.y1) - y;
    if (st.broken) {
      if (k.mat === "glass") { for (let i = 0; i < w; i += 3) pen.r(x + i, y + (i % 2), 2, 3 + (i % 3), P.glass[2]); for (let i = 0; i < w; i += 4) pen.r(x + i, y + h - 3 - (i % 2), 2, 3, P.glass[1]); }
      else { for (let i = 0; i < w; i += 5) { pen.r(x + i, y, 3, 2 + (i % 3), P.wood[2]); pen.r(x + i, y + h - 2 - (i % 2), 4, 2, P.wood[1]); } }
      return;
    }
    const dmg = 1 - st.hp / C.breakables[k.id].hp;
    if (k.mat === "glass") {
      pen.r(x, y, w, h, P.glass[1]); pen.r(x, y, w, 1, P.ink); pen.r(x, y + h - 1, w, 1, P.ink);
      for (let i = 0; i < h; i++) pen.r(x + 2 + Math.floor(i * 0.5) % Math.max(1, w - 4), y + i, 2, 1, P.glass[3]);
      if (k.kind === "skylight") for (let i = 0; i < w; i += 18) pen.v(x + i, y, h, P.steel[2]);
      pen.r(x, y, w, 1, P.glass[3]);
    } else {
      M.planks(pen, x, y, w, h, P.wood, k.id, 9); pen.h(x, y, w, P.wood[5]); pen.r(x + 6, y + 2, 2, 2, P.wood[0]); pen.r(x + w - 10, y + 3, 2, 2, P.wood[0]);
    }
    if (dmg > 0.04) {
      const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2), n = 3 + Math.floor(dmg * 6), col = k.mat === "glass" ? "#ffffff" : P.wood[0];
      for (let i = 0; i < n; i++) { const a = i * 2.1; pen.line(cx, cy, cx + Math.cos(a) * w * 0.5 * Math.min(1, dmg + 0.3), cy + Math.sin(a) * h * 0.7, col); }
    }
  }
  function drawLadder(pen, l) {
    const x0 = X(l.x0), x1 = X(l.x1), y0 = X(l.y0) - 20, y1 = X(l.y1);
    pen.r(x0 - 1, y0, 3, y1 - y0, P.steel[2]); pen.r(x1 - 1, y0, 3, y1 - y0, P.steel[2]); pen.v(x0 - 1, y0, y1 - y0, P.steel[4]); pen.v(x1 - 1, y0, y1 - y0, P.steel[4]);
    for (let y = y1 - 6; y > y0 + 2; y -= 8) { pen.r(x0, y, x1 - x0, 2, P.steel[3]); pen.h(x0, y, x1 - x0, P.steel[5]); }
    for (let i = 0; i <= x1 - x0; i++) { const t = (i / (x1 - x0)) * 2 - 1; pen.p(x0 + i, y0 - Math.round(Math.sqrt(1 - t * t) * 6), P.steel[3]); }
  }
  function drawLift(pen, l, y) {
    const x0 = X(l.x0), x1 = X(l.x1), yy = X(y), w = x1 - x0;
    for (let i = 0; i < w; i += 6) { pen.r(x0 + i, yy, 3, 6, P.yellow[2]); pen.r(x0 + i + 3, yy, 3, 6, P.ink); }
    pen.h(x0, yy, w, "#fff3b0"); pen.h(x0, yy + 6, w, P.ink);
    pen.v(x0 + 6, yy - 90, 90, P.steel[1]); pen.v(x1 - 7, yy - 90, 90, P.steel[1]); pen.h(x0 + 6, yy - 90, w - 12, P.steel[2]);
    for (let i = 0; i < 3; i++) pen.h(x0 + 6, yy - 30 - i * 28, w - 12, P.steel[1]);
  }
  function drawSwitch(pen, sw, moving) {
    const x = X(sw.x), y = X(sw.y);
    pen.r(x - 6, y - 50, 12, 18, P.ink); pen.r(x - 5, y - 49, 10, 16, P.steel[5]); pen.r(x - 3, y - 46, 6, 9, moving ? P.yellow[2] : P.red[2]); pen.p(x - 2, y - 45, "#ffffff");
    pen.text("LIFT", x - 7, y - 57, P.ink);
  }
  function drawSpill(pen, s) {
    const x0 = X(s.x0), x1 = X(s.x1), y = X(s.y), col = s.kind === "paint" ? P.orange[3] : "#6a3218";
    pen.r(x0 + 4, y - 2, x1 - x0 - 8, 2, col); pen.r(x0 + 10, y - 3, x1 - x0 - 24, 1, col); pen.h(x0 + 12, y - 3, 6, "rgba(255,255,255,0.6)");
  }
  function drawBannerFlag(pen, b, t, carried) {
    const x = X(b.x), y = X(b.y), ramp = b.team ? P.orange : P.navy, dir = carried ? (b.face || 1) : 1;
    pen.r(x - 1, y - 48, 3, 48, P.ink); pen.v(x, y - 48, 47, "#e9e3d6"); pen.r(x - 1, y - 50, 3, 3, P.gold[4]);
    for (let i = 0; i < 20; i++) { const wave = Math.round(Math.sin(t * 6 + i * 0.5) * 1.5); pen.v(x + dir * (i + 1), y - 46 + wave, 18 - (i > 16 ? (i - 16) * 2 : 0), i % 7 === 0 ? ramp[2] : ramp[3]); pen.p(x + dir * (i + 1), y - 46 + wave, ramp[5]); }
    pen.text(b.team ? "S" : "N", x + dir * 8 - 1, y - 40, b.team ? P.gold[5] : P.navy[7]);
  }
  // ------------------------------------------------------------------ prop sprites (outlined: physical, usable)
  const spriteCache = new Map();
  function propSprite(p) {
    const key = p.kind + "|" + (p.variant || "") + "|" + (p.school ?? 0) + "|" + (p.ext ? 1 : 0) + "|" + (p.kind === "led" ? 0 : (p.id % 4));
    if (spriteCache.has(key)) return spriteCache.get(key);
    const KD = FT.KINDS[p.kind]; if (!KD) return null;
    const w = Math.max(3, Math.round(KD[0] / K.PX)), h = Math.max(3, Math.round(KD[1] / K.PX)), pad = 2;
    const cv = K.canvas(w + pad * 2, h + pad * 2), pen = new Pen(cv.getContext("2d"), -pad, -pad);
    const o = P.ink;
    const box = (x, y, ww, hh, fill, hi, lo) => { pen.r(x - 1, y - 1, ww + 2, hh + 2, o); pen.r(x, y, ww, hh, fill); if (hi) pen.h(x, y, ww, hi); if (lo) pen.h(x, y + hh - 1, ww, lo); };
    switch (p.kind) {
      case "chair": { const c = p.variant === "lawn" ? P.green : P.blue; box(1, Math.floor(h * 0.45), w - 2, 3, c[1], c[2]); box(1, 0, 3, Math.floor(h * 0.48), c[1], c[2]); pen.r(1, Math.floor(h * 0.45) + 4, 1, h - Math.floor(h * 0.45) - 4, o); pen.r(w - 2, Math.floor(h * 0.45) + 4, 1, h - Math.floor(h * 0.45) - 4, o); pen.v(2, Math.floor(h * 0.45) + 4, h - Math.floor(h * 0.45) - 4, P.steel[4]); pen.v(w - 3, Math.floor(h * 0.45) + 4, h - Math.floor(h * 0.45) - 4, P.steel[4]); break; }
      case "desk": { const top = p.variant === "lunch" ? ["#dfe6ea", "#f6f9fb"] : p.variant === "table" ? [P.wood[3], P.wood[5]] : [P.wood[4], P.wood[6]]; box(0, 0, w, 4, top[0], top[1], P.wood[2]); if (p.variant !== "lunch" && p.variant !== "table") box(3, 5, w - 6, 5, P.steel[3], P.steel[5]); for (const d of [2, w - 4]) { pen.r(d - 1, 4, 3, h - 4, o); pen.v(d, 4, h - 4, P.steel[4]); } break; }
      case "book": box(0, 0, w, h, [P.red[2], P.navy[3], P.green[1], P.gold[2]][p.id % 4], "rgba(255,255,255,.3)"); pen.h(1, Math.floor(h / 2), w - 2, P.cream); break;
      case "can": box(0, 0, w, h, [P.red[2], P.blue[1], P.green[2]][p.id % 3], P.steel[6]); pen.h(0, 0, w, P.steel[5]); pen.v(1, 2, h - 3, "rgba(255,255,255,.45)"); break;
      case "paint": box(0, 0, w, h, P.steel[5], P.steel[6]); pen.r(0, Math.floor(h / 2), w, 3, [P.orange[3], P.blue[1], P.burg[3]][p.id % 3]); break;
      case "tray": box(0, 0, w, h, P.orange[3], P.orange[5]); break;
      case "trashcan": box(0, 0, w, h, P.steel[2], P.steel[3], P.steel[1]); pen.r(-1, 0, w + 2, 3, P.steel[4]); for (let i = 3; i < w - 2; i += 4) pen.v(i, 4, h - 6, P.steel[1]); break;
      case "cone": { const c = p.variant === "wet" ? P.yellow : P.orange; for (let j = 0; j < h; j++) { const ww = Math.max(2, Math.round(2 + (w - 4) * j / h)); pen.r(Math.round((w - ww) / 2) - 1, j, ww + 2, 1, o); pen.r(Math.round((w - ww) / 2), j, ww, 1, c[2] || c[1]); } pen.r(2, Math.floor(h * 0.5), w - 4, 2, "#ffffff"); pen.r(0, h - 2, w, 2, c[1]); break; }
      case "ball": pen.disc(Math.floor(w / 2), Math.floor(h / 2), Math.floor(w / 2), o); pen.disc(Math.floor(w / 2), Math.floor(h / 2), Math.floor(w / 2) - 1, "#e2702d"); pen.h(1, Math.floor(h / 2), w - 2, o); pen.p(Math.floor(w / 2) - 2, 2, "#ffb07a"); break;
      case "lacrosse": pen.disc(Math.floor(w / 2), Math.floor(h / 2), Math.floor(w / 2), o); pen.disc(Math.floor(w / 2), Math.floor(h / 2), Math.floor(w / 2) - 1, "#f4f4f6"); pen.p(Math.floor(w / 2) - 1, 2, "#ffffff"); break;
      case "vending": { const c = (p.school ?? 0) ? P.orange : P.red; box(0, 0, w, h, c[2], c[3], c[1]); pen.r(3, 4, Math.floor(w * 0.6), Math.floor(h * 0.62), P.ink2); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) pen.r(5 + i * 6, 6 + j * 8, 4, 6, [P.teal[2], P.gold[4], P.green[2], P.pink[1]][(i + j) % 4]); pen.r(w - 10, 8, 6, 16, P.steel[5]); pen.r(4, h - 12, Math.floor(w * 0.6), 6, P.ink); pen.h(1, 1, w - 2, "rgba(255,255,255,.35)"); break; }
      case "locker": box(0, 0, w, h, P.navy[3], P.navy[4], P.navy[1]); for (let k = 0; k < 4; k++) pen.h(4, 6 + k * 3, w - 8, P.navy[1]); pen.r(w - 6, Math.floor(h / 2), 2, 6, P.steel[5]); break;
      case "cart": { const food = p.variant === "food"; box(0, 0, w, h - 6, food ? P.steel[4] : P.steel[3], P.steel[5], P.steel[1]); if (!food) for (let i = 0; i < 3; i++) { pen.disc(8 + i * 14, -1, 5, o); pen.disc(8 + i * 14, -1, 4, "#e2702d"); } else pen.r(3, 3, w - 6, 3, P.steel[6]); for (const d of [5, w - 6]) { pen.disc(d, h - 3, 3, o); pen.p(d, h - 3, P.steel[4]); } break; }
      case "bookcart": { box(0, 0, w, h - 6, p.variant === "supply" ? P.green[1] : P.wood[2], p.variant === "supply" ? P.green[2] : P.wood[4]); for (let i = 0; i < 7; i++) pen.r(3 + i * 5, 3, 4, 12, [P.red[2], P.navy[3], P.gold[2], P.green[1]][i % 4]); for (const d of [5, w - 6]) { pen.disc(d, h - 3, 3, o); pen.p(d, h - 3, P.steel[4]); } break; }
      case "toolbox": box(0, 2, w, h - 2, p.variant === "case" ? P.ink2 : P.red[2], p.variant === "case" ? P.steel[2] : P.red[3]); pen.r(Math.floor(w / 2) - 4, 0, 8, 2, P.steel[4]); break;
      case "robot": box(0, 0, w, h - 5, P.navy[3], P.navy[5]); pen.r(3, 3, 6, 5, P.yellow[2]); pen.r(w - 4, -3, 2, 4, P.steel[3]); for (const d of [5, w - 6]) { pen.disc(d, h - 3, 3, o); pen.p(d, h - 3, P.steel[4]); } break;
      case "stand": pen.r(Math.floor(w / 2) - 1, 8, 2, h - 8, o); pen.r(1, h - 1, w - 2, 1, o); box(1, 0, w - 2, 8, P.ink2, P.steel[3]); pen.r(3, 2, w - 6, 4, "#f2ecdd"); break;
      case "easel": pen.line(1, h - 1, Math.floor(w / 2), 0, P.wood[2]); pen.line(w - 2, h - 1, Math.floor(w / 2), 0, P.wood[2]); box(2, 4, w - 4, Math.floor(h * 0.45), "#fbd9c4", "#ffffff"); pen.disc(Math.floor(w / 2), 6 + Math.floor(h * 0.2), 3, P.orange[3]); break;
      case "debris": pen.r(0, 0, w, h, p.variant === "glass" ? P.glass[2] : p.variant === "metal" ? P.steel[3] : P.wood[3]); pen.p(0, 0, "#ffffff"); break;
      default: return null; // trombone / LED keep Canary's own art
    }
    const out = { cv, w, h, pad }; spriteCache.set(key, out); return out;
  }
  FT.PixCampus = { groundSection, STAIR_STYLES, bakeRoom, bakeFacade, drawBackdrop, solidArt, drawDoor, drawDoorSign, drawBreakable, drawLadder, drawLift, drawSwitch, drawSpill, drawBannerFlag, propSprite, LOOK, X };
})(globalThis);
