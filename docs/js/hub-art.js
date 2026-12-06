/* Before the Bell — original pixel art for the hub world (bedroom, house, neighbourhood, Main Street).
   Everything is authored with the existing pixel kit (Pen, M materials, palette ramps): flat colours on the
   same 1.5-unit art grid as the characters, hash-driven texture, no images, no smoothing, no AI art.
   Painters receive art-pixel coordinates; the shared layout (FT.HubLayout) keeps geometry and art aligned. */
(function (g) {
  "use strict";
  const FT = g.FT, K = FT.PixKit, { P, hash, M, foliage } = K;
  const L = FT.HubLayout;
  const X = v => Math.round(v / K.PX);
  const INK = P.ink2;
  // house palette: warm, ordinary, character-neutral
  const HP = {
    wallLiving: ["#bfae92", "#cdbd9f", "#dccdae", "#e9dcbf"], wainscot: ["#8ea3b2", "#a3b7c4", "#b9cbd6"],
    wallBed: ["#94ac9d", "#a8bfaf", "#bdd1c0", "#cfe0d0"], wallKit: ["#cdb56a", "#dcc67f", "#eadb9c", "#f3e8b6"],
    wallHall: ["#b3a695", "#c3b6a6", "#d2c6b6", "#e0d6c6"], trim: ["#b9b4aa", "#d9d5cb", "#f1eee6"],
    shingle: ["#2c2730", "#3c3541", "#4e4659", "#655c70"], cloth: ["#36506b", "#46698a", "#5c86ab", "#86aed0"],
    quilt: ["#7a3e4a", "#93505c", "#ad6672", "#c98590"], sheet: ["#c9c4b6", "#e0dccf", "#f2efe6"], skin: "#f1c9a5",
    rug: ["#7b4f3c", "#a2694d", "#d09a6b", "#e8c28f"], metalSil: ["#6d7380", "#98a0ad", "#c4cad3"]
  };
  const sidings = [
    ["#6f8aa0", "#829db3", "#9ab4c7", "#b3c9d8"], ["#8aa07a", "#9db58c", "#b3c9a1", "#c8dbb8"],
    ["#c4ac7c", "#d6c093", "#e5d3a8", "#f1e4c0"], ["#a56a58", "#bb7f6b", "#cf967f", "#e0ae98"],
    ["#b9b3c9", "#cbc6d8", "#dcd8e6", "#ebe8f2"]
  ];
  const roofs = [["#2c2730", "#3c3541", "#4e4659", "#655c70"], ["#4a2d28", "#613a33", "#7a4a40", "#946052"], ["#2b3a3a", "#3b4f4f", "#4e6767", "#648080"]];
  const hx = (a, b, c) => hash(a, b, c);

  // ------------------------------------------------------------------ small shared parts
  function box(pen, x, y, w, h, fill, edge = INK) { pen.r(x, y, w, h, edge); pen.r(x + 1, y + 1, w - 2, h - 2, fill); }
  function glass(pen, x, y, w, h, seed = 0) {
    for (let j = 0; j < h; j++) pen.h(x, y + j, w, P.glass[Math.min(3, Math.floor(j / h * 2.6) + 0)]);
    for (let i = -h; i < w; i += 9) for (let j = 0; j < h; j++) { const px = x + i + j; if (px >= x && px < x + w - 1 && (i / 9 + seed) % 2 === 0) pen.h(px, y + j, 2, "rgba(255,255,255,.28)"); }
  }
  function win(pen, x, y, w, h, o = {}) {
    pen.r(x - 2, y - 2, w + 4, h + 4, o.trim || HP.trim[2]); pen.h(x - 2, y - 2, w + 4, "#fff"); pen.r(x - 2, y + h + 2, w + 4, 2, HP.trim[0]);
    pen.r(x - 1, y - 1, w + 2, h + 2, INK); glass(pen, x, y, w, h, o.seed || 0);
    if (o.leaf) { pen.r(x, y + h - 9, w, 9, "rgba(40,80,50,.55)"); for (let i = 0; i < w; i += 6) pen.disc(x + i + 2, y + h - 8, 3 + (i % 5 === 0), P.leaf[2]); }
    pen.r(x + Math.floor(w / 2), y, 1, h, HP.trim[1]); if (h > 40) pen.r(x, y + Math.floor(h * .46), w, 1, HP.trim[1]);
    if (o.shutter) { for (const sx of [x - 9, x + w + 2]) { pen.r(sx, y - 1, 7, h + 2, o.shutter); for (let j = 3; j < h; j += 4) pen.h(sx + 1, y + j, 5, "rgba(0,0,0,.25)"); } }
    if (o.curtain) { pen.r(x - 1, y - 1, 9, h + 2, o.curtain); pen.r(x + w - 8, y - 1, 9, h + 2, o.curtain); for (let j = 0; j < h; j += 3) { pen.v(x + 3, y + j, 2, "rgba(255,255,255,.18)"); pen.v(x + w - 4, y + j, 2, "rgba(255,255,255,.18)"); } pen.r(x - 4, y - 4, w + 8, 2, HP.trim[0]); }
  }
  // soft slanted light falling from a window to the floor (translucent bands, no gradients)
  function shaft(pen, x, y, w, floorY, slant = .45, a = .13) {
    for (let j = y; j < floorY; j++) { const off = Math.round((j - y) * slant); pen.h(x + off, j, w, `rgba(255,236,190,${a})`); if ((j - y) % 3 === 0) pen.h(x + off + 3, j, Math.max(1, w - 6), `rgba(255,244,214,${a * .8})`); }
  }
  function plant(pen, cx, fy, h = 30, pot = "#a8573a") {
    pen.r(cx - 6, fy - 12, 12, 12, pot); pen.h(cx - 7, fy - 13, 14, "#c87558"); pen.h(cx - 6, fy - 1, 12, "#6b3a29");
    for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4, lx = cx + Math.round(Math.sin(a) * h * .55), ly = fy - 13 - Math.round(Math.cos(a) * h * .75); pen.line(cx, fy - 13, lx, ly, P.leaf[2], 1); pen.disc(lx, ly, 3, P.leaf[3]); pen.p(lx - 1, ly - 1, P.leaf[5]); }
  }
  function frame(pen, x, y, w, h, art) {
    pen.r(x - 1, y - 1, w + 2, h + 2, "#5a3b27"); pen.r(x, y, w, h, "#f4efe3");
    const ix = x + 2, iy = y + 2, iw = w - 4, ih = h - 4;
    if (art === 0) { pen.r(ix, iy, iw, ih, "#9cc3d6"); pen.r(ix, iy + Math.round(ih * .6), iw, Math.ceil(ih * .4), "#5f8f5a"); pen.disc(ix + iw * .7, iy + ih * .3, Math.max(2, ih * .16), "#f6d570"); for (let i = 0; i < iw; i++) pen.v(ix + i, iy + Math.round(ih * .55 - Math.abs(Math.sin(i / 5)) * ih * .18), 2, "#486f48"); }
    else if (art === 1) { pen.r(ix, iy, iw, ih, "#2b3258"); for (let i = 0; i < 8; i++) pen.p(ix + 2 + Math.floor(hx(i, x, 3) * (iw - 4)), iy + 1 + Math.floor(hx(i, y, 4) * (ih - 3)), "#fff4c4"); pen.disc(ix + iw * .35, iy + ih * .55, Math.max(3, ih * .24), "#d98a4e"); pen.r(ix + iw * .1, iy + ih * .56, iw * .5, 1, "#f1c27d"); }
    else { pen.r(ix, iy, iw, ih, "#e8d5b0"); for (let i = 0; i < 4; i++) { pen.r(ix + 3 + i * Math.floor(iw / 4), iy + 3, Math.floor(iw / 4) - 3, ih - 6, ["#c46a4a", "#e1a64a", "#6a9a7a", "#5b7fa6"][i]); } }
  }
  function clockFace(pen, cx, cy, r, minutes, accent = "#c23b3b") {
    pen.disc(cx, cy, r + 1, INK); pen.disc(cx, cy, r, "#f4efe3");
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, c = Math.sin(a), s = -Math.cos(a); pen.p(Math.round(cx + c * (r - 2)), Math.round(cy + s * (r - 2)), INK); }
    const ha = (minutes / 720) * 6.283, ma = (minutes / 60) * 6.283;
    pen.line(cx, cy, Math.round(cx + Math.sin(ha) * (r * .5)), Math.round(cy - Math.cos(ha) * (r * .5)), INK, 1);
    pen.line(cx, cy, Math.round(cx + Math.sin(ma) * (r * .78)), Math.round(cy - Math.cos(ma) * (r * .78)), accent, 1);
    pen.p(cx, cy, INK);
  }

  // ------------------------------------------------------------------ the bed (static frame; bedding is dynamic)
  // Sized against the fighters: ~110 units long (73 art px), mattress 28 units off the floor, headboard 48 units.
  const BED = { top: 19, mat: 7, head: 32, foot: 14 };                 // art px
  function bedFrame(pen, x0, x1, floorY) {
    const w = x1 - x0, top = floorY - BED.top;
    pen.r(x0 + 2, floorY - 5, 3, 5, "#4a2c1c"); pen.r(x1 - 5, floorY - 5, 3, 5, "#4a2c1c");
    pen.r(x0, floorY - 9, w, 4, "#6a4128"); pen.h(x0, floorY - 9, w, "#8a5734"); pen.h(x0, floorY - 5, w, "#3a2216");
    // headboard (east end) and low footboard (west end)
    pen.r(x1 - 5, floorY - BED.head, 5, BED.head - 5, "#6a4128"); pen.v(x1 - 5, floorY - BED.head, BED.head - 5, "#8a5734"); pen.h(x1 - 5, floorY - BED.head, 5, "#ab7142");
    for (let j = floorY - BED.head + 5; j < floorY - 8; j += 5) pen.h(x1 - 4.5, j, 4, "#4a2c1c");
    pen.r(x0, floorY - BED.foot, 3, BED.foot - 5, "#6a4128"); pen.h(x0, floorY - BED.foot, 3, "#ab7142");
    // mattress and fitted sheet
    pen.r(x0 + 3, top, w - 8, BED.mat, HP.sheet[1]); pen.h(x0 + 3, top, w - 8, HP.sheet[2]); pen.h(x0 + 3, top + BED.mat - 1, w - 8, HP.sheet[0]);
    // pillow against the headboard
    pen.r(x1 - 22, top - 4, 16, 5, "#f2efe6"); pen.h(x1 - 22, top - 4, 16, "#fffdf6"); pen.h(x1 - 22, top + .5, 16, "#cfc9b9"); pen.v(x1 - 22, top - 3.5, 4, "#d6d1c2"); pen.v(x1 - 6.5, top - 3.5, 4, "#cfc9b9");
    for (let i = 0; i < 3; i++) pen.p(x1 - 18 + i * 4, top - 2, "#e1ddd0");
  }
  // dynamic bedding: state 'asleep' (mound), 'waking', 'tossed' (pile at the foot) and flight frames
  function bedding(pen, st) {
    const x0 = X(L.BED0), x1 = X(L.BED1), floorY = X(L.FLOOR2), top = floorY - BED.top;
    const mound = (lift, shift, hair) => {
      // the comforter: a long soft mound with folds, a lump for the sleeper and a tuft of hair on the pillow
      const left = x0 + 4 + shift, right = x1 - 8 + shift * .3, len = right - left;
      for (let i = 0; i < len; i += .5) {
        const t = i / len, hgt = (4 + Math.sin(t * 3.14) * 6 + (t > .5 && t < .92 ? 3 * Math.sin((t - .5) / .42 * 3.14) : 0)) * (1 + lift);
        const yy = top - hgt + 1;
        pen.r(left + i, yy, .5, hgt, HP.quilt[1]); pen.r(left + i, yy, .5, .5, HP.quilt[3]); pen.r(left + i, yy + .5, .5, .5, HP.quilt[2]);
        if (Math.round(i * 2) % 9 === 4) pen.r(left + i, yy + 1.5, .5, hgt - 2, HP.quilt[0]);
      }
      pen.h(left, top + .5, len, HP.quilt[0]);
      for (let k = 0; k < 3; k++) { const fx = left + 8 + k * 18; pen.line(fx, top - 2, fx + 4, top - 8 * (1 + lift), HP.quilt[0], 1); }
      if (hair) { pen.disc(x1 - 15 + shift * .2, top - 4 - lift * 3, 4, hair); pen.disc(x1 - 16 + shift * .2, top - 5 - lift * 3, 3, shade(hair, .25)); pen.r(x1 - 21, top - 1, 12, 2, HP.quilt[3]); }
    };
    if (st.mode === "asleep") { const br = Math.sin(st.t * 1.7) * .04; mound(br, 0, st.hair); }
    else if (st.mode === "waking") { const k = Math.min(1, st.k); mound(k * .5, -k * 22, null); }
    else if (st.mode === "tossed") {
      // crumpled pile at the foot, a corner dragging down
      const left = x0 + 3;
      for (let i = 0; i < 30; i += .5) { const t = i / 30, hgt = 2.5 + Math.sin(t * 3.14) * 5; pen.r(left + i, top - hgt + 1, .5, hgt, HP.quilt[1]); pen.r(left + i, top - hgt + 1, .5, .5, HP.quilt[3]); }
      pen.h(left, top + .5, 30, HP.quilt[0]); pen.r(left - 1, top + .5, 5, 7, HP.quilt[1]); pen.v(left - 1, top + 1, 6, HP.quilt[0]);
    }
  }
  function flyingCovers(pen, st) {
    // thrown comforter: a folded rectangle spinning up and away from the bed
    const k = st.k; if (k <= 0 || k >= 1) return;
    const bx = X(L.BED0) + 34, by = X(L.FLOOR2) - 26;
    const x = bx - k * 40, y = by - Math.sin(k * 3.14) * 40 + k * 24, w = Math.round(28 - k * 6), h = 6 + Math.sin(k * 9) * 3;
    pen.r(x, y, w, h, HP.quilt[1]); pen.h(x, y, w, HP.quilt[3]); pen.h(x, y + h - 1, w, HP.quilt[0]); pen.r(x + w - 3, y + .5, 3, h - 1, HP.quilt[2]);
  }
  function shade(hex, f) { const n = parseInt(hex.slice(1), 16), r = n >> 16, gc = (n >> 8) & 255, b = n & 255, m = c => Math.max(0, Math.min(255, Math.round(c * (1 - f)))); return "#" + [m(r), m(gc), m(b)].map(c => c.toString(16).padStart(2, "0")).join(""); }

  // ------------------------------------------------------------------ Home (bedroom upstairs, living/kitchen below)
  // Everything below is drawn at fighter scale: 1 art px = 1.5 units, a fighter is 48 art px tall.
  function paintHome(pen, Q) {
    const { L: l0, T: t0 } = Q, F = Q.F, x = v => X(v), fl2 = X(L.FLOOR2), W = Q.W;
    const roofB = t0 + 14;                                                             // underside of the roof slab
    const hallL = x(L.STAIR1), hallR = x(L.PART_X), eastIn = x(L.HOME1 - 30), westIn = x(L.HOME0 + 30), slab = fl2 + 14;
    // --- back walls
    M.plaster(pen, l0, t0, x(L.STAIR0) - l0, F - t0, HP.wallLiving, 5);                  // living room (double height)
    const wh = 16;                                                                       // wainscot
    pen.r(l0, F - wh, x(L.STAIR0) - l0, wh, HP.wainscot[1]); for (let i = l0; i < x(L.STAIR0); i += 9) pen.v(i, F - wh, wh, HP.wainscot[0]); pen.h(l0, F - wh, x(L.STAIR0) - l0, HP.trim[2]); pen.h(l0, F - wh + 1, x(L.STAIR0) - l0, HP.wainscot[2]);
    pen.r(l0, t0, x(L.STAIR0) - l0, 4, HP.trim[1]); pen.h(l0, t0 + 4, x(L.STAIR0) - l0, HP.trim[0]);
    M.plaster(pen, x(L.STAIR0), t0, eastIn + 20 - x(L.STAIR0), F - t0, HP.wallHall, 9);   // stairwell wall
    // kitchen / dining below the upstairs floor
    M.plaster(pen, hallL, slab, eastIn - hallL, F - slab, HP.wallKit, 3);
    for (let i = hallL; i < eastIn; i += 10) pen.v(i, slab + 12, F - slab - 12, "rgba(0,0,0,.05)");
    pen.r(hallL, F - 28, eastIn - hallL, 28, HP.wallKit[1]); pen.h(hallL, F - 28, eastIn - hallL, HP.trim[2]);
    // upstairs: hallway and bedroom
    const bx0 = x(L.PART_X + 30);
    M.plaster(pen, bx0, roofB, eastIn - bx0, fl2 - roofB, HP.wallBed, 12);
    // Restrained wall planes and crown molding, not high-frequency wallpaper noise.
    pen.r(bx0,roofB,eastIn-bx0,3,'#9eafa0'); pen.h(bx0,roofB+3,eastIn-bx0,'#e0e4d5');
    pen.r(bx0,fl2-4,eastIn-bx0,3,'#8a907e'); pen.h(bx0,fl2-4,eastIn-bx0,'#d6d9c5');
    pen.r(bx0, fl2 - 18, eastIn - bx0, 18, HP.wallBed[1]); pen.h(bx0, fl2 - 18, eastIn - bx0, HP.trim[2]);                 // chair rail panel
    M.plaster(pen, hallL, roofB, bx0 - hallL, fl2 - roofB, HP.wallHall, 7);
    pen.r(hallL, fl2 - 15, bx0 - hallL, 15, HP.wallHall[1]); pen.h(hallL, fl2 - 15, bx0 - hallL, HP.trim[2]);
    // --- floors: ground floor planks and baseboards
    M.planks(pen, l0, F - 6, W, 6, P.wood, 4, 14); pen.h(l0, F - 6, W, P.wood[5]); pen.r(l0, F - 8, W, 2, HP.trim[1]); pen.h(l0, F - 8, W, HP.trim[2]);

    // ---------------- living room
    const wx = x(L.HOME0 + 150), wy = F - 66;                                            // window: 50 x 55 units
    win(pen, wx, wy, 33, 37, { curtain: "#a8695a", seed: 1, leaf: true });
    shaft(pen, wx + 3, wy + 37, 26, F - 6, .55, .12);
    plant(pen, wx - 14, F - 6, 22); plant(pen, wx + 50, F - 6, 15, "#6c7a8a");
    // framed prints on the tall wall
    frame(pen, x(L.HOME0 + 60), t0 + 70, 18, 14, 0); frame(pen, x(L.HOME0 + 100), t0 + 90, 12, 16, 2); frame(pen, wx + 6, t0 + 52, 28, 18, 1);
    const fx = x(L.HOME0 + 260), fy = t0 + 9; pen.v(fx, fy - 6, 8, "#5a4a3a"); pen.r(fx - 3, fy + 2, 6, 3, "#6a5a4a"); pen.r(fx - 20, fy + 5, 40, 2, "#8a6a4a"); pen.h(fx - 20, fy + 5, 40, "#b08a5a");   // ceiling fan
    // sofa (104 units wide) + floor lamp
    const sx = x(L.SOFA0), sw = x(L.SOFA1) - sx;
    pen.r(sx, F - 24, sw, 17, "#4d6a5a"); pen.r(sx, F - 24, sw, 3, "#648a74"); pen.r(sx + 5, F - 18, sw - 10, 12, "#5f7f6c"); pen.h(sx + 5, F - 18, sw - 10, "#7da088");
    pen.r(sx - 1, F - 19, 6, 13, "#4d6a5a"); pen.r(sx + sw - 5, F - 19, 6, 13, "#4d6a5a"); pen.r(sx + 2, F - 7, 3, 2, INK); pen.r(sx + sw - 5, F - 7, 3, 2, INK);
    pen.r(sx + 8, F - 24, 11, 8, "#d9a441"); pen.h(sx + 8, F - 24, 11, "#f0c76a"); pen.r(sx + sw - 20, F - 24, 10, 8, "#b9515d");
    const lx = sx + sw + 8; pen.r(lx, F - 54, 1.5, 48, "#3a2e26"); pen.r(lx - 4, F - 62, 9, 8, "#f1e2a8"); pen.h(lx - 4, F - 62, 9, "#fff6cf"); pen.r(lx - 3, F - 7, 7, 2, "#3a2e26");
    // coffee table
    const ctx = sx + sw + 34; pen.r(ctx - 12, F - 14, 24, 2, "#8a5734"); pen.h(ctx - 12, F - 14, 24, "#ab7142"); pen.v(ctx - 10, F - 12, 6, "#4a2c1c"); pen.v(ctx + 9, F - 12, 6, "#4a2c1c");
    // television on a low cabinet
    const cx0 = x(L.TV0 - 6), cx1 = x(L.TV1 + 6), tvx = cx0 + 3;
    pen.r(cx0, F - 16, cx1 - cx0, 12, "#6a4128"); pen.h(cx0, F - 16, cx1 - cx0, "#ab7142"); pen.r(cx0 + 2, F - 14, 18, 9, "#4a2c1c"); pen.r(cx0 + 22, F - 14, 18, 9, "#4a2c1c");
    pen.r(tvx, F - 33, 34, 17, "#9ca1a8"); pen.h(tvx, F - 33, 34, "#c9cdd2"); pen.r(tvx + 2, F - 31, 22, 13, INK); pen.r(tvx + 2.5, F - 30.5, 21, 12, "#26413a"); pen.line(tvx + 4, F - 30, tvx + 11, F - 22, "rgba(255,255,255,.13)", 2);
    pen.r(tvx + 26, F - 30, 5, 9, "#7d838c"); for (let j = 0; j < 3; j++) pen.h(tvx + 26.5, F - 29 + j * 2, 4, "#565c66"); pen.p(tvx + 28, F - 20, "#e25454");
    pen.line(tvx + 12, F - 33, tvx + 7, F - 40, INK, 1); pen.line(tvx + 22, F - 33, tvx + 27, F - 40, INK, 1);
    // bookcase: 38 units wide, 90 tall (a little over a head taller than a fighter)
    const bk = x(L.SHELF0), bw = x(L.SHELF1) - bk; pen.r(bk, F - 60, bw, 54, "#6a4128"); pen.r(bk + 1, F - 59, bw - 2, 52, "#3a2216");
    for (let s = 0; s < 4; s++) { pen.r(bk + 1, F - 59 + s * 13 + 11, bw - 2, 1, "#8a5734"); for (let i = 0; i < 6; i++) pen.r(bk + 2 + i * 3.5, F - 58 + s * 13 + 3 + (i % 3) * .5, 2.5, 8 - (i % 3), ["#bd3434", "#3478c8", "#e4b333", "#3f8c5e", "#ab7142", "#d05c86"][(i + s) % 6]); }
    // high shelf on the tall wall (a platform for the curious)
    const hs0 = x(L.HOME0 + 56), hs1 = x(L.HOME0 + 120); pen.r(hs0, F - 100, hs1 - hs0, 2, "#8a5734"); pen.h(hs0, F - 100, hs1 - hs0, "#cc9258"); for (let i = 0; i < 5; i++) pen.r(hs0 + 4 + i * 3.5, F - 108 + (i % 2), 3, 8 - (i % 2), ["#3478c8", "#e4b333", "#bd3434", "#3f8c5e", "#8f73d6"][i]);
    // ---------------- stairs wall: coat hooks, umbrella stand, landing window
    const sw0 = x(L.STAIR0) + 6; pen.r(sw0, F - 56, 18, 2, "#6a4128"); for (let i = 0; i < 3; i++) { pen.p(sw0 + 2 + i * 6, F - 54, "#cc9258"); pen.r(sw0 + 1.5 + i * 6, F - 52, 2.5, 13 - i * 2, ["#46698a", "#a8695a", "#6c7a5a"][i]); }
    pen.r(sw0 + 20, F - 16, 7, 14, "#46508a"); pen.h(sw0 + 20, F - 16, 7, "#7e88c8"); pen.v(sw0 + 22, F - 26, 10, "#3a2e26"); pen.v(sw0 + 25, F - 24, 8, "#7a3a3a");
    win(pen, x(L.STAIR0 + 150), F - 150, 22, 30, { seed: 2, curtain: "#cdb27a" }); shaft(pen, x(L.STAIR0 + 153), F - 120, 16, F - 6, .5, .1);
    // ---------------- kitchen / dining
    const kc0 = x(L.COUNT0), kc1 = x(L.COUNT1);
    pen.r(kc0, F - 27, kc1 - kc0, 27, "#e8e2d2"); for (let i = kc0; i < kc1; i += 17) { pen.v(i, F - 26, 24, "#bdb5a2"); pen.r(i + 5, F - 17, 5, 1, "#8a8f98"); }
    pen.r(kc0 - 1, F - 29, kc1 - kc0 + 2, 3, "#d2c6a8"); pen.h(kc0 - 1, F - 29, kc1 - kc0 + 2, "#f1e8d0");
    pen.r(kc0 + 28, F - 30.5, 26, 2, "#9aa2ad"); pen.r(kc0 + 30, F - 30, 22, 1, "#5f6772");                  // sink basin
    pen.v(kc0 + 41, F - 40, 9, "#c3c9d2"); pen.r(kc0 + 41, F - 41, 6, 2, "#c3c9d2");
    pen.r(kc0 + 72, F - 30, 22, 2, "#2b2431"); for (const bx of [77, 83, 89]) pen.p(kc0 + bx, F - 30.5, "#7a8394");      // hob
    win(pen, kc0 + 6, F - 78, 33, 22, { seed: 3, curtain: "#e8d9a0" }); shaft(pen, kc0 + 8, F - 56, 22, F - 6, .5, .1);
    for (let i = 0; i < 2; i++) { pen.r(kc0 + 66 + i * 28, F - 62, 25, 20, "#d9cfb2"); pen.h(kc0 + 66 + i * 28, F - 62, 25, "#f1e8d0"); pen.v(kc0 + 66 + i * 28 + 12, F - 62, 20, "#a89c80"); } // wall cabinets
    const fr = x(L.FRIDGE0), fw = x(L.FRIDGE1) - fr;
    pen.r(fr, F - 52, fw, 52, "#dfe3e6"); pen.h(fr, F - 52, fw, "#fff"); pen.v(fr + fw - 1, F - 52, 52, "#9aa2ad"); pen.r(fr, F - 32, fw, 1, "#9aa2ad"); pen.r(fr + fw - 5, F - 47, 1.5, 10, "#8a8f98"); pen.r(fr + fw - 5, F - 29, 1.5, 12, "#8a8f98");
    for (let i = 0; i < 4; i++) pen.r(fr + 2 + i * 4.5, F - 46, 3, 3, ["#e25454", "#3478c8", "#f5d040", "#3f8c5e"][i]);
    // dining table (solid is real), chairs, fruit bowl
    const tx0 = x(L.TABLE0), tx1 = x(L.TABLE1), ty = X(L.TABLE_Y);
    for (const lx of [tx0 + 3, tx1 - 5]) { pen.r(lx, ty + 4, 2.5, -ty - 4, "#4a2c1c"); pen.v(lx, ty + 4, -ty - 4, "#6a4128"); }
    pen.r(tx0 + 6, ty + 8, 40, 1, "#4a2c1c"); pen.disc(tx0 + 27, ty - 2, 3, "#a85a3a"); pen.disc(tx0 + 30, ty - 2.5, 2.5, "#d9a441");
    for (const [cxp, d] of [[tx0 - 18, 1], [tx1 + 2, -1]]) { pen.r(cxp, F - 24, 2, 24, "#6a4128"); pen.r(cxp, F - 17, 14, 2, "#8a5734"); pen.r(cxp + (d > 0 ? 0 : 12), F - 24, 2, 24, "#6a4128"); pen.h(cxp, F - 17, 14, "#ab7142"); pen.r(cxp + 1, F - 8, 12, 1, "#4a2c1c"); }
    const pcx = (tx0 + tx1) / 2; pen.v(pcx, slab, F - 76 - slab, "#3a2e26"); pen.r(pcx - 6, F - 76, 12, 5, "#e0b45a"); pen.h(pcx - 6, F - 76, 12, "#f6d680");
    plant(pen, x(L.STAIR1 + 40), F - 6, 22);
    // ---------------- upstairs hallway
    pen.r(hallL + 50, fl2 - 56, 22, 56, "#7c5a3d"); pen.r(hallL + 51.5, fl2 - 54.5, 19, 53, "#8e6c4c"); pen.p(hallL + 68, fl2 - 28, "#e4b333"); pen.r(hallL + 57, fl2 - 64, 8, 4, "#f1eee6");   // bathroom door (decor)
    frame(pen, hallL + 12, fl2 - 80, 18, 14, 0);
    // ---------------- bedroom
    FT.RoomArt?.volumeBase?.(pen,Q,FT.campus.rooms[Q.id]);
    const bxe = eastIn;
    const rcx = Math.round((x(L.DESK1) + x(L.NIGHT0)) / 2) + 6;                           // rug
    pen.r(rcx - 24, fl2 - 3, 48, 3, HP.rug[1]); pen.h(rcx - 22, fl2 - 3, 44, HP.rug[3]); pen.h(rcx - 22, fl2 - 1, 44, HP.rug[0]); for (let i = 0; i < 6; i++) pen.r(rcx - 20 + i * 7, fl2 - 2.5, 3.5, 1.5, HP.rug[2]);
    const wx1 = x(L.DESK0) + 8, wy1 = fl2 - 64;                                           // window over the desk, morning sun
    FT.RoomArt?.volumeRecess?.(pen,Q,FT.campus.rooms[Q.id],wx1-2,wy1-2,37,41);
    win(pen, wx1, wy1, 33, 37, { curtain: "#e8e0c8", seed: 4, leaf: true });
    if(!FT.RoomArt?.scene(FT.campus.rooms[Q.id])?.spatial) shaft(pen, wx1 + 3, wy1 + 37, 26, fl2 - 3, .62, .15);
    // Quiet character-neutral architectural details: wall vent, curtain rail and the soft window cast.
    pen.r(wx1-5,wy1-7,43,2,'#7c8176');pen.h(wx1-4,wy1-7,41,'#c4c7b6');
    pen.r(wx1-5,wy1-6,3,3,'#8f9385');pen.r(wx1+35,wy1-6,3,3,'#8f9385');
    if(!FT.RoomArt?.scene(FT.campus.rooms[Q.id])?.spatial) for(let j=0;j<27;j++){const xx=wx1+6+Math.round(j*.65);pen.h(xx,wy1+37+j,25,'rgba(255,244,205,.07)');}
    const ventX=x(L.CLOSET1)+5;pen.r(ventX,roofB+9,18,7,'#a0afa1');pen.r(ventX+1,roofB+10,16,5,'#c4cec0');for(let j=0;j<3;j++)pen.h(ventX+3,roofB+11+j,12,'#8b9b8e');
    // wardrobe: 56 units wide, 96 tall
    const c0 = x(L.CLOSET0), c1 = x(L.CLOSET1), cw = c1 - c0;
    if(!FT.RoomArt?.volumeBox?.(pen,FT.campus.rooms[Q.id],c0,fl2-64,cw,64,["#bd9c73","#6c5847","#967a58"],1)&&FT.RoomArt?.scene(FT.campus.rooms[Q.id])?.spatial){
      for(let j=0;j<5;j++){pen.r(c0+j,fl2-65-j,cw,1,['#aa8962','#b99770','#bd9c73','#b0926a','#8f775c'][j]);pen.r(c1+j,fl2-64-j,1,63,'#6c5847');}pen.r(c0+4,fl2-69,cw-1,1,'#d0b28a');
    }pen.r(c0, fl2 - 64, cw, 64, "#7c5a3d"); pen.r(c0 + 1.5, fl2 - 62.5, cw - 3, 61, "#9a7650"); pen.v(c0 + Math.floor(cw / 2), fl2 - 62.5, 61, "#5a3f2a");
    for(const sx of [c0+3,c0+cw/2+2]){const pw=cw/2-5;for(const yy of [fl2-58,fl2-30]){pen.r(sx,yy,pw,24,'#79563e');pen.r(sx+1,yy+1,pw-2,22,'#ac875e');pen.h(sx+1,yy+1,pw-2,'#c7a575');pen.v(sx+pw-2,yy+2,20,'#8b664a');}}
    pen.h(c0+1,fl2-4,cw-2,'#593d2c');
    pen.r(c0 + cw / 2 - 3, fl2 - 32, 1.5, 5, "#e4b333"); pen.r(c0 + cw / 2 + 1.5, fl2 - 32, 1.5, 5, "#e4b333"); pen.h(c0, fl2 - 64, cw, "#b88a5a");
    pen.r(c0 + 3, fl2 - 70, 9, 6, "#d0d4da");                                                // a box on top
    // desk (70 units wide, 34 tall), chair, CRT, notebook, lamp
    const d0 = x(L.DESK0), d1 = x(L.DESK1), dt = fl2 - 23;
    if(!FT.RoomArt?.volumeBox?.(pen,FT.campus.rooms[Q.id],d0,dt,d1-d0,3,["#caa477","#7d5b40","#a4835e"],.8)&&FT.RoomArt?.scene(FT.campus.rooms[Q.id])?.spatial){for(let j=1;j<=5;j++)pen.r(d0+j,dt-j,d1-d0,1,j===5?'#d1aa79':'#b38b60');pen.r(d1,dt-4,3,4,'#7d5b40');}pen.r(d0, dt, d1 - d0, 2, "#8a5734"); pen.h(d0, dt, d1 - d0, "#cc9258"); pen.h(d0, dt + 2, d1 - d0, "#4a2c1c");
    pen.r(d0 + 1.5, dt + 2, 2, 21, "#6a4128"); pen.r(d1 - 17, dt + 2, 16, 21, "#6a4128"); pen.r(d1 - 16, dt + 4, 14, 7, "#8a5734"); pen.r(d1 - 16, dt + 13, 14, 7, "#8a5734"); pen.r(d1 - 10, dt + 7, 2, 1, "#e4b333"); pen.r(d1 - 10, dt + 16, 2, 1, "#e4b333");
    pen.r(d0 + 6, dt + 8, 12, 15, "#c8c4b8"); pen.h(d0 + 6, dt + 8, 12, "#e9e5d9"); pen.r(d0 + 7.5, dt + 10, 9, 1.5, "#8e8a80"); pen.p(d0 + 16, dt + 19, "#4fd06a");        // tower PC
    const mx = d0 + 14;
    const crt=FT.StudioAssets?.['decor:crt'];
    if(crt&&FT.ArtStudio) FT.ArtStudio.paint(pen.c,crt,Math.round((mx-pen.ox)*pen.density),Math.round((dt-14-pen.oy)*pen.density),pen.density/2);
    else { pen.r(mx, dt - 14, 19, 13, "#d6d1c2"); pen.h(mx, dt - 14, 19, "#efeade"); pen.r(mx + 2, dt - 12, 13, 9, INK); pen.r(mx + 2.5, dt - 11.5, 12, 8, "#25507a"); pen.r(mx + 4, dt - 9, 6, 1, "#9cc3e8"); pen.r(mx + 4, dt - 7, 8, 1, "#9cc3e8");
    pen.r(mx + 16, dt - 11, 1.5, 1.5, "#4fd06a"); pen.r(mx + 5, dt - 1.5, 9, 1.5, "#bdb8aa");
    }
    pen.r(mx - 1, dt - .5, 21, 2, "#c8c4b8"); for (let i = 0; i < 10; i++) pen.p(mx + i * 2, dt + .5, i % 2 ? "#8e8a80" : "#e9e5d9");
    pen.r(d0 + 1, dt - 3, 9, 3, "#d9c27a"); pen.h(d0 + 1, dt - 3, 9, "#f2e1a6"); pen.r(d0 + 2, dt - 4, 6, 1, "#c46a4a");                      // notebook + pen
    pen.r(d1 - 9, dt - 10, 1, 10, "#3a2e26"); pen.r(d1 - 13, dt - 14, 9, 4, "#5a7a9a"); pen.h(d1 - 13, dt - 14, 9, "#86aed0"); pen.r(d1 - 10, dt - 2, 5, 2, "#3a2e26");  // desk lamp
    pen.r(d0 - 8, fl2 - 13, 11, 2, "#46698a"); pen.r(d0 - 7, fl2 - 11, 1.5, 11, INK); pen.r(d0 + 0, fl2 - 11, 1.5, 11, INK); pen.r(d0 - 8, fl2 - 24, 2, 11, "#46698a"); pen.h(d0 - 8, fl2 - 13, 11, "#5c86ab");   // chair
    // nightstand (28 units) + alarm clock body (the digits are dynamic)
    const n0 = x(L.NIGHT0), n1 = x(L.NIGHT1), nt = fl2 - 19;
    FT.RoomArt?.volumeBox?.(pen,FT.campus.rooms[Q.id],n0,nt,n1-n0,19,["#bb9768","#694a34","#96724c"],.55);
    pen.r(n0, nt, n1 - n0, 19, "#6a4128"); pen.h(n0, nt, n1 - n0, "#cc9258"); pen.r(n0 + 1, nt + 2, n1 - n0 - 2, 7, "#8a5734"); pen.r(n0 + 1, nt + 10.5, n1 - n0 - 2, 7, "#8a5734"); pen.r(n0 + 7, nt + 4.5, 3, 1, "#e4b333"); pen.r(n0 + 7, nt + 13, 3, 1, "#e4b333");
    const ax = n0 + 3.5; pen.r(ax, nt - 8, 12, 8, "#bd3434"); pen.h(ax, nt - 8, 12, "#e25454"); pen.r(ax + 1, nt - 7, 10, 5, INK); pen.r(ax + 1, nt - 1.5, 2, 1.5, INK); pen.r(ax + 9, nt - 1.5, 2, 1.5, INK); pen.r(ax - 1, nt - 10, 3, 2.5, "#d6a43a"); pen.r(ax + 10, nt - 10, 3, 2.5, "#d6a43a");
    // bed
    FT.RoomArt?.volumeBox?.(pen,FT.campus.rooms[Q.id],x(L.BED0)+3,fl2-BED.top,x(L.BED1)-x(L.BED0)-8,BED.mat,["#e3ded1","#bcb4a4","#d1c9b9"],.8);
    bedFrame(pen, x(L.BED0), x(L.BED1), fl2);
    const bl=x(L.BED0),br=x(L.BED1);pen.h(bl+5,fl2-8,br-bl-12,'#ad7950');pen.h(bl+7,fl2-7,br-bl-14,'#503a30');
    pen.p(bl+3,fl2-11,'#d5ad7f');pen.p(br-4,fl2-11,'#d5ad7f');
    // posters, a wall shelf with books and a plant
    const print=FT.StudioAssets?.['decor:mountain-print'];
    if(print&&FT.ArtStudio)FT.ArtStudio.paint(pen.c,print,Math.round((x(L.BED0)+14-pen.ox)*pen.density),Math.round((fl2-97-pen.oy)*pen.density),pen.density/2);
    else frame(pen, x(L.BED0) + 14, fl2 - 97, 20, 14, 1);
    frame(pen, x(L.BED0) + 44, fl2 - 95, 12, 16, 0);
    const sh0 = x(L.BED0 + 20), sh1 = x(L.BED1 - 8), sy = fl2 - 80;
    pen.r(sh0, sy, sh1 - sh0, 2, "#8a5734"); pen.h(sh0, sy, sh1 - sh0, "#cc9258"); pen.r(sh0 + 2, sy + 2, 2, 3, "#4a2c1c"); pen.r(sh1 - 4, sy + 2, 2, 3, "#4a2c1c");
    for (let i = 0; i < 6; i++) pen.r(sh0 + 4 + i * 2.7, sy - 7 + (i % 3) * .5, 2, 7 - (i % 3) * .5, ["#3478c8", "#e4b333", "#bd3434", "#3f8c5e", "#8f73d6", "#ec8638"][i]);
    pen.r(sh1 - 22, sy - 6, 6, 6, "#a8573a"); for (let i = 0; i < 3; i++) pen.disc(sh1 - 19 + (i - 1) * 2, sy - 8 + (i % 2), 2, P.leaf[3]);
    pen.disc(sh1 - 9, sy - 4, 3.5, "#5d8fa8"); pen.disc(sh1 - 9.5, sy - 4.5, 2.5, "#8bbcd0");
    // door frame of the bedroom (the partition solid is the wall; this is the trim of the opening, 100 units tall)
    const dpx = x(L.PART_X), dh = 67; pen.r(dpx - 1, fl2 - dh, 22, 2, HP.trim[2]); pen.v(dpx - 1, fl2 - dh, dh, HP.trim[2]); pen.v(dpx + 19.5, fl2 - dh, dh, HP.trim[2]);
    // wall clock above the wardrobe (dynamic hands are drawn by hub.js, this is the screw)
    pen.p(x(L.CLOSET0 + 28), fl2 - 112, "#5a4a3a");
    // under-slab shadow for the ground floor, ceiling light pools
    for (let j = 0; j < 6; j++) pen.h(hallL, slab + j, eastIn - hallL, `rgba(30,20,10,${.18 - j * .025})`);
    for (let j = 0; j < 5; j++) { pen.v(l0 + j, t0, F - t0, `rgba(30,20,10,${.12 - j * .02})`); pen.v(Q.R - 1 - j, t0, F - t0, `rgba(30,20,10,${.12 - j * .02})`); }
  }

  // ------------------------------------------------------------------ exterior pieces
  function siding(pen, x, y, w, h, ramp, seed) {
    pen.r(x, y, w, h, ramp[2]);
    for (let j = 0; j < h; j += 5) { pen.h(x, y + j, w, ramp[1]); pen.h(x, y + j + 1, w, ramp[3]); }
    for (let j = 0; j < h; j += 5) for (let i = Math.floor(hx(j, seed, 1) * 40); i < w; i += 40 + Math.floor(hx(i, j, seed) * 30)) pen.v(x + i, y + j, 5, ramp[1]);
  }
  function gableRoof(pen, x0, x1, eaveY, ridge0, ridge1, ridgeY, ramp) {
    // truncated roof: eave line overhangs the walls, flat ridge where the real ledge sits
    const oh = 8, a = x0 - oh, b = x1 + oh, rh = eaveY - ridgeY;
    for (let j = 0; j <= rh; j++) {
      const t = j / rh, lx = Math.round(a + (ridge0 - a) * t), rx = Math.round(b + (ridge1 - b) * t), y = eaveY - j;
      pen.h(lx, y, rx - lx, ramp[1 + (j % 6 < 3 ? 1 : 0)]);
      if (j % 6 === 0) pen.h(lx, y, rx - lx, ramp[0]);
      for (let i = lx + (j % 12 < 6 ? 0 : 5); i < rx; i += 10) pen.v(i, y, 1, ramp[0]);
    }
    pen.r(a - 1, eaveY, b - a + 2, 4, ramp[3]); pen.h(a - 1, eaveY, b - a + 2, ramp[3]); pen.r(a - 1, eaveY + 4, b - a + 2, 1, INK);
    pen.r(ridge0 - 3, ridgeY, ridge1 - ridge0 + 6, 3, ramp[3]); pen.h(ridge0 - 3, ridgeY, ridge1 - ridge0 + 6, "rgba(255,255,255,.35)"); pen.h(ridge0 - 3, ridgeY + 3, ridge1 - ridge0 + 6, INK);   // ridge cap: its top face is the standable ledge
  }
  function door(pen, x, fy, col, w = 24, h = 57) {
    pen.r(x - 3, fy - h - 3, w + 6, h + 3, HP.trim[2]); pen.r(x, fy - h, w, h, col); pen.r(x + 3, fy - h + 4, w - 6, 15, "rgba(255,255,255,.2)"); pen.r(x + 3, fy - h + 23, w - 6, 26, "rgba(0,0,0,.16)"); pen.r(x + w - 5, fy - 28, 2, 3, "#e4b333"); pen.h(x - 3, fy - h - 3, w + 6, "#fff");
    pen.r(x - 6, fy - 2, w + 12, 2, HP.trim[0]); pen.r(x - 4, fy - 4, w + 8, 2, HP.trim[1]);
  }
  function suburbHouse(pen, o) {
    const x0 = X(o.x0), x1 = X(o.x1), fy = 0, top = X(o.eave), s = sidings[o.c % sidings.length], rf = roofs[o.r % roofs.length];
    // foundation + body
    siding(pen, x0, top, x1 - x0, fy - top - 5, s, o.c * 7);
    pen.r(x0, fy - 6, x1 - x0, 6, "#8c8780"); pen.h(x0, fy - 6, x1 - x0, "#b5b0a6"); for (let i = x0; i < x1; i += 12) pen.v(i, fy - 6, 6, "#6f6a64");
    pen.r(x0 - 1, top, 3, fy - top, HP.trim[2]); pen.r(x1 - 2, top, 3, fy - top, HP.trim[2]);
    gableRoof(pen, x0, x1, top, X(o.ridge[0]), X(o.ridge[1]), X(o.ridgeY), rf);
    if (o.chimney) { const cx = X(o.chimney); M.brick(pen, cx, X(o.ridgeY) - 18, 14, X(o.eave) - X(o.ridgeY) + 6, ["#3a201d", "#552d27", "#6c3a30", "#7f4636", "#91553f", "#a5684f"], P.mortarN, cx, 6, 3); pen.r(cx - 2, X(o.ridgeY) - 20, 18, 3, "#a9a49c"); }
    // windows, door, garage
    for (const wx of o.windows || []) win(pen, X(wx), fy - 84, 22, 36, { shutter: o.shutter, seed: wx, curtain: o.curtain });
    if (o.door) { door(pen, X(o.door), fy - 6, o.doorCol || "#7e263a"); }
    if (o.garage) { const gx = X(o.garage); pen.r(gx - 3, fy - 50, 70, 50, HP.trim[2]); pen.r(gx, fy - 47, 64, 47, "#e4e1da"); for (let j = 0; j < 47; j += 12) { pen.h(gx, fy - 47 + j, 64, "#bfbab0"); for (let i = 4; i < 64; i += 16) pen.r(gx + i, fy - 44 + j, 10, 7, "#c9c5ba"); } pen.r(gx + 28, fy - 16, 8, 2, "#8a8f98"); }
    if (o.hoop) {   // wall-mounted over the garage door: bracket, backboard, rim and net
      const gx = X(o.garage) + 32; pen.r(gx - 3, fy - 62, 6, 4, "#7a8394"); pen.r(gx - 11, fy - 80, 22, 17, "#f1eee6"); pen.r(gx - 11, fy - 80, 22, 1, "#fff"); pen.r(gx - 11, fy - 64, 22, 1, "#bdb8aa"); pen.r(gx - 5, fy - 74, 10, 7, "#bd3434"); pen.r(gx - 3, fy - 72, 6, 3, "#f1eee6");
      pen.r(gx - 6, fy - 63, 12, 2, "#e8741a"); for (let j = 0; j < 7; j++) { pen.r(gx - 5 + j * .6, fy - 61, .5, 7 - Math.abs(3 - j) * .4, "rgba(255,255,255,.65)"); } pen.h(gx - 5, fy - 55, 10, "rgba(255,255,255,.4)");
    }
    if (o.flag) { const fx = X(o.flag); pen.line(fx, fy - 100, fx + 14, fy - 112, "#6a4128", 1); for (let j = 0; j < 8; j++) pen.h(fx + 14, fy - 118 + j, 18, j % 2 ? "#f4efe3" : "#bd3434"); pen.r(fx + 14, fy - 118, 8, 5, "#2d457c"); }
    // porch roof (matches the real awning ledge)
    // address numerals + lamp
    if (o.door) { const nx = X(o.door) + 12 - 8; pen.r(nx, fy - 80, 17, 8, "#2b2431"); pen.text(String(o.num || ""), nx + 2, fy - 78, "#f6f3ec"); }
  }
  function tree(pen, wx0, wx1, wy, seed, trunkTop) {
    const x0 = X(wx0), x1 = X(wx1), y = X(wy), cx = Math.round((x0 + x1) / 2);
    pen.r(cx - 4, y, 9, -y, P.wood[1]); pen.v(cx - 4, y, -y, P.wood[2]); pen.v(cx + 3, y, -y, P.wood[0]); for (let j = y + 6; j < 0; j += 7) pen.h(cx - 3, j + (j % 3), 3, P.wood[0]);
    pen.r(cx - 8, -6, 17, 6, P.wood[1]); pen.r(x0, y - 1, x1 - x0, 4, P.wood[2]); pen.h(x0, y - 1, x1 - x0, P.wood[4]);
    for (const [ox, dy, rad, sd] of [[0, -42, 44, seed], [-44, -16, 28, seed + 1], [46, -20, 30, seed + 2], [-16, -62, 28, seed + 3], [26, -56, 26, seed + 4]]) foliage(pen, cx + ox, y + dy, rad, P.leaf, sd);
  }
  function car(pen, wx0, wx1, topY, col, seed) {
    const x0 = X(wx0), x1 = X(wx1), w = x1 - x0, y = X(topY), fy = -5;
    // cabin + body, windows, wheels
    pen.r(x0 + 6, fy - 22, w - 12, 18, col[1]); pen.r(x0 + 22, y, w - 50, fy - 22 - y + 2, col[1]); pen.h(x0 + 22, y, w - 50, col[2]);
    pen.r(x0 + 26, y + 3, (w - 58) / 2 - 2, 12, "#7aa6c0"); pen.r(x0 + 26 + (w - 58) / 2 + 2, y + 3, (w - 58) / 2 - 2, 12, "#7aa6c0"); pen.line(x0 + 28, y + 14, x0 + 34, y + 4, "rgba(255,255,255,.4)", 1);
    pen.r(x0, fy - 20, w, 17, col[1]); pen.h(x0, fy - 20, w, col[2]); pen.r(x0, fy - 8, w, 4, col[0]); pen.r(x0 + 2, fy - 2, w - 4, 2, INK);
    pen.r(x0 - 1, fy - 18, 3, 6, "#f4e7a8"); pen.r(x1 - 2, fy - 16, 3, 5, "#c23b3b"); pen.h(x0 + 30, fy - 18, 14, col[0]);
    for (const wxp of [x0 + 16, x1 - 22]) { pen.disc(wxp + 5, fy - 4, 8, INK); pen.disc(wxp + 5, fy - 4, 5, "#4a4a52"); pen.disc(wxp + 5, fy - 4, 2, "#c3c9d2"); }
  }
  function fence(pen, wx0, wx1, topY, col = "#f1eee6") {
    const x0 = X(wx0), x1 = X(wx1), y = X(topY);
    pen.r(x0, y + 8, x1 - x0, 2, col); pen.r(x0, -10, x1 - x0, 2, col); pen.h(x0, y + 8, x1 - x0, "#fff");
    for (let i = x0; i < x1; i += 6) { pen.r(i, y, 4, -y - 1, col); pen.h(i, y, 4, "#fff"); pen.p(i + 1, y - 1, col); pen.p(i + 2, y - 1, col); pen.v(i + 3, y + 1, -y - 2, "#bdb8aa"); }
  }
  function pole(pen, wx, topY = -430) {
    const x = X(wx), ty = X(topY);
    pen.r(x - 2, ty, 5, -ty, P.wood[1]); pen.v(x - 2, ty, -ty, P.wood[2]); pen.v(x + 2, ty, -ty, P.wood[0]); pen.r(x - 14, ty + 8, 29, 3, P.wood[2]); pen.h(x - 14, ty + 8, 29, P.wood[4]);
    for (const dx of [-12, -4, 4, 12]) pen.r(x + dx, ty + 4, 2, 4, "#7ea39a"); pen.r(x - 5, ty + 30, 10, 12, "#6f737b"); pen.h(x - 5, ty + 30, 10, "#98a0ad");
  }
  function wires(pen, xs, topY = -430) {
    const ty = X(topY) + 6;
    for (let i = 0; i < xs.length - 1; i++) for (const dx of [-12, -4, 4, 12]) {
      const a = X(xs[i]) + dx, b = X(xs[i + 1]) + dx, n = Math.ceil((b - a) / 4);
      let px = a, py = ty;
      for (let k = 1; k <= n; k++) { const t = k / n, nx = Math.round(a + (b - a) * t), ny = Math.round(ty + Math.sin(t * 3.14159) * 9); pen.line(px, py, nx, ny, "#2b2431", 1); px = nx; py = ny; }
    }
  }
  function mailbox(pen, wx, flag) { const x = X(wx); pen.r(x, -34, 3, 34, P.wood[2]); pen.r(x - 6, -44, 16, 11, "#5a7aa8"); pen.h(x - 6, -44, 16, "#86aed0"); pen.r(x - 6, -35, 16, 2, "#2c4a7a"); pen.r(x + 9, -48, 2, 9, flag ? "#e25454" : "#9aa2ad"); }
  function hydrant(pen, wx) { const x = X(wx); pen.r(x - 5, -26, 10, 26, "#c23b3b"); pen.disc(x, -27, 5, "#d94a4a"); pen.r(x - 8, -17, 16, 4, "#c23b3b"); pen.r(x - 6, -4, 12, 4, "#8c2222"); pen.h(x - 5, -26, 10, "#ee7a7a"); }
  function bush(pen, wx, r = 12) { foliage(pen, X(wx), -r + 4, r, P.leaf, X(wx)); }
  function flowers(pen, x0, x1, y) { for (let i = X(x0); i < X(x1); i += 5) { pen.v(i, y - 4, 4, P.leaf[2]); pen.p(i, y - 5, ["#e25454", "#f5d040", "#f39bbb", "#8f73d6"][Math.abs(i) % 4]); } }
  function trashbins(pen, wx) { const x = X(wx); for (let i = 0; i < 2; i++) { pen.r(x + i * 16, -30, 13, 30, i ? "#3478c8" : "#3a7a52"); pen.h(x + i * 16 - 1, -31, 15, i ? "#68aee8" : "#63a046"); pen.v(x + i * 16 + 2, -28, 26, "rgba(255,255,255,.15)"); } }

  // ------------------------------------------------------------------ Linden Court (neighbourhood)
  const HOUSES = [
    { x0: 7700, x1: 8180, eave: -200, ridge: [7800, 8060], ridgeY: -310, c: 0, r: 0, windows: [7750, 7940], door: 8040, doorCol: "#7e263a", garage: null, chimney: 8090, shutter: "#27456a", num: 214, flag: 7740 },
    { x0: 8440, x1: 8920, eave: -190, ridge: [8520, 8820], ridgeY: -320, c: 2, r: 1, windows: [8480, 8780], door: 8640, doorCol: "#2d6a4a", garage: null, chimney: 8470, curtain: "#e8d9a0", num: 218 },
    { x0: 9240, x1: 9700, eave: -190, ridge: [9300, 9560], ridgeY: -330, c: 1, r: 2, windows: [9560], door: 9620, doorCol: "#8a5734", garage: 9290, hoop: 9540, shutter: "#f1eee6", num: 222 },
    { x0: 10040, x1: 10500, eave: -200, ridge: [10120, 10340], ridgeY: -300, c: 3, r: 0, windows: [10100, 10300], door: 10420, doorCol: "#2d457c", chimney: 10360, curtain: "#cdb27a", num: 226, flag: 10070 }
  ];
  function paintSuburb(pen, Q, plats, r) {
    const { L: l0, T: t0, R: r0 } = Q, F = Q.F, wx0 = r.x0 - 200, wx1 = r.x1 + 200;
    // lawn strip behind the sidewalk, hedge line far back
    for (let x = l0; x < r0; x++) { const h = 6 + Math.round(Math.sin(x / 11 + 3) * 2 + hx(x, 1, 5) * 2); pen.v(x, F - 18 - h, h, P.leaf[1]); }
    for (const h of HOUSES) if (h.x1 > wx0 && h.x0 < wx1) suburbHouse(pen, h);
    // fences, trees, cars, mailboxes, bins
    for (const p of plats) {
      if (p.kind === "fence") fence(pen, p.x0, p.x1, p.y0);
    }
    for (const p of plats) if (p.kind === "tree") tree(pen, p.x0, p.x1, p.y0, X(p.x0));
    for (const p of plats) if (p.kind === "car") car(pen, p.x0, p.x1, p.y0, p.x0 > 8000 ? ["#245b73", "#2f7791", "#5aa3bd"] : ["#6e2530", "#8c3340", "#b45a68"], p.x0);
    const poleXs = [7330, 8180, 9060, 9900, 10640];
    for (const px of poleXs) if (px > wx0 && px < wx1) pole(pen, px);
    wires(pen, [7330 - 900, ...poleXs, 10640 + 900].filter(v => v > wx0 - 1000 && v < wx1 + 1000));
    for (const mx of [7680, 8420, 9220, 10020]) if (mx > wx0 && mx < wx1) { mailbox(pen, mx, mx % 3 === 0); }
    for (const [bx, w] of [[7790, 18], [8590, 14], [9400, 16], [10470, 14]]) if (bx > wx0 && bx < wx1) { /* front-garden shrubs */ bush(pen, bx, w); bush(pen, bx + 190, w - 3); }
    for (const [fx0, fx1] of [[7760, 7840], [8500, 8600], [9640, 9700], [10100, 10180]]) if (fx0 > wx0 && fx1 < wx1) flowers(pen, fx0, fx1, -5);
    if (9980 > wx0 && 9980 < wx1) trashbins(pen, 9990);
    if (8700 > wx0 && 8700 < wx1) hydrant(pen, 8710);
    if (7300 > wx0 && 7300 < wx1) { // street sign at the corner
      const sx = X(7300); pen.r(sx, -88, 2, 88, "#7a8394"); pen.r(sx - 18, -96, 38, 8, "#2f6e4a"); pen.text("LINDEN", sx - 14, -95, "#f6f3ec"); pen.r(sx - 18, -86, 38, 8, "#2f6e4a"); pen.text("MAIN ST", sx - 16, -85, "#f6f3ec");
    }
    if (10760 > wx0 && 10500 < wx1) { // the porch in front of the home door: flagstone landing, mat, pots, a bench (the roof is plat art)
      const px = X(10596), pe = X(10720);
      pen.r(px - 4, -3, pe - px + 4, 3, "#c8c2b6"); pen.h(px - 4, -3, pe - px + 4, "#e8e4da"); for (let i = px - 2; i < pe; i += 11) pen.v(i, -3, 3, "#a9a49c");
      pen.r(pe - 30, -4, 22, 2, "#8a2e2e"); pen.h(pe - 30, -4, 22, "#b84c4c"); pen.r(pe - 27, -3, 16, .5, "#e8c27a");
      pen.r(px + 6, -17, 38, 2, "#8a5734"); pen.h(px + 6, -17, 38, "#cc9258"); pen.r(px + 8, -15, 2, 12, "#4a2c1c"); pen.r(px + 40, -15, 2, 12, "#4a2c1c"); pen.r(px + 6, -30, 38, 2, "#8a5734"); pen.r(px + 8, -30, 2, 13, "#4a2c1c"); pen.r(px + 40, -30, 2, 13, "#4a2c1c");   // bench
      pen.r(px + 14, -25, 9, 8, "#d9a441"); pen.r(px + 25, -24, 8, 7, "#46698a");                                                                                                        // cushions
      for (const cx of [pe - 36, px - 2]) { pen.r(cx - 5, -17, 11, 14, "#a8573a"); pen.h(cx - 6, -18, 13, "#c87558"); for (let i = 0; i < 6; i++) pen.disc(cx - 4 + i * 1.7, -23 - (i % 2) * 3, 3, P.leaf[3]); pen.p(cx, -28, "#f39bbb"); pen.p(cx - 3, -26, "#f5d040"); pen.p(cx + 3, -25, "#e25454"); }
    }
    // home's front garden planter box + porch light (right edge)
    for (const p of plats) if (p.kind === "planterbox") { const x0p = X(p.x0), x1p = X(p.x1), ph = -X(p.y0); M.brick(pen, x0p, -ph, x1p - x0p, ph, ["#5a2a24", "#77382c", "#934732", "#a65640", "#b86a50", "#c88468"], P.mortarN, 3, 8, 4); pen.h(x0p - 1, -ph - 1, x1p - x0p + 2, "#d9d2bf"); flowers(pen, p.x0, p.x1, -ph - 1); }
  }
  // awnings, rooftop ledge caps, porch roofs are 'plat' art
  function plat(pen, p, floorY) {
    const x0 = X(p.x0), x1 = X(p.x1), w = x1 - x0, y = X(p.y0);
    switch (p.kind) {
      case "stairs": {
        // straight home stair: wooden treads, white risers, a banister with turned balusters
        const run = x1 - x0, rise = X(p.y0) - X(p.y1), steps = Math.round(rise / 7);
        const lineY = x => X(p.y0) - (x - x0) * (X(p.y0) - X(p.y1)) / run;
        for (let i = 0; i < steps; i++) {
          const sx = Math.round(x0 + i * run / steps), ex = Math.round(x0 + (i + 1) * run / steps), sy = Math.round(X(p.y0) - (i + 1) * rise / steps);
          pen.r(sx, sy, ex - sx, 3, "#a87444"); pen.h(sx, sy, ex - sx, "#d29a60"); pen.r(sx, sy + 3, ex - sx, Math.round(rise / steps) - 3 + 2, "#efe9dc"); pen.h(sx, sy + 3, ex - sx, "#cfc8b8");
          pen.r(sx, sy + Math.round(rise / steps) + 1, ex - sx, 0, "#8a6a4a");
        }
        // underside stringer and dark under-stair void
        for (let x = x0; x < x1; x++) { const yy = Math.round(lineY(x)); pen.v(x, yy + 8, 0 - (yy + 8) - 9, ((x - x0) % 40 < 2 || (yy + 8) % 36 < 2) ? "#6f5f4e" : "#85735f"); pen.v(x, yy + 3, 6, "#8a5a38"); }
        for (let x = x0; x < x1; x++) { const yy = Math.round(lineY(x)) - 24; pen.p(x, yy, "#b88a5a"); pen.p(x, yy + 1, "#5a3f2a"); if ((x - x0) % 7 === 3) pen.v(x, yy + 2, 24, "#efe9dc"); }
        pen.r(x0 - 2, -26, 5, 28, "#8a5a38"); pen.r(x0 - 3, -30, 7, 5, "#b88a5a"); pen.disc(x0 + 0, -33, 3, "#ab7142");
        return true;
      }
      case "bed": case "night": case "desk": case "closet": case "sofa": case "counter": case "shelf": case "dumpster":
        if (p.kind === "dumpster") { pen.r(x0, y, w, -y - 5, "#2f6e4a"); pen.h(x0, y, w, "#63a046"); pen.r(x0 - 1, y - 3, w + 2, 4, "#245a3a"); for (let i = x0 + 6; i < x1; i += 12) pen.v(i, y + 4, -y - 12, "#245a3a"); pen.r(x0 + 4, -5, 5, 5, INK); pen.r(x1 - 9, -5, 5, 5, INK); }
        return true;           // painted with their rooms
      case "rooftop": { if (p.house) return true; pen.r(x0 - 2, y - 3, w + 4, 4, "#d9d2bf"); pen.h(x0 - 2, y - 3, w + 4, "#f6f3ec"); pen.h(x0 - 2, y + 1, w + 4, "#8a857c"); return true; }
      case "awning": case "porchroof": {
        if (p.house) {   // a small shingled porch roof carried on two posts, centred over the door
          const rf = roofs[(Math.abs(Math.round(p.x0)) >> 4) % roofs.length];
          for (let j = 0; j < 7; j++) pen.h(x0 - 3 + j * .6, y + j, w + 6 - j * 1.2, rf[1 + (j % 2)]);
          pen.r(x0 - 3, y + 7, w + 6, 2.5, rf[3]); pen.h(x0 - 3, y, w + 6, "rgba(255,255,255,.3)"); pen.h(x0 - 3, y + 9.5, w + 6, INK);
          for (const px of [x0 + 1, x1 - 4]) { pen.r(px, y + 10, 3, -y - 16, HP.trim[2]); pen.v(px, y + 10, -y - 16, "#fff"); pen.v(px + 2, y + 10, -y - 16, HP.trim[0]); pen.r(px - 1, -6, 5, 2, HP.trim[1]); }
          pen.r(x0 + 4, y + 10, w - 10, 1, "rgba(0,0,0,.18)");
          const lx = x0 + w / 2 - 1; pen.v(lx, y + 10, 4, "#2b2431"); pen.r(lx - 2, y + 14, 5, 5, "#f1e2a8"); pen.h(lx - 2, y + 14, 5, "#fff6cf");   // porch light
          for (let k = 0; k < 28; k += .5) pen.r(lx - 2 - k * .5, y + 19 + k, 5 + k, .5, "rgba(255,236,190,.045)");
          return true;
        }
        const stripe = ((p.x0 / 7) | 0) % 2 === 0 ? ["#bd3434", "#f4efe3"] : ["#2d6a4a", "#f4efe3"];
        pen.r(x0 - 2, y, w + 4, 8, stripe[0]); for (let i = x0 - 2; i < x1 + 2; i += 10) pen.r(i, y, 5, 8, stripe[1]);
        pen.h(x0 - 2, y, w + 4, "rgba(255,255,255,.4)");
        for (let i = x0 - 2; i < x1 + 2; i += 5) { pen.r(i, y + 8, 5, 2, (i - x0) % 10 < 5 ? stripe[0] : stripe[1]); pen.p(i + 2, y + 10, (i - x0) % 10 < 5 ? stripe[0] : stripe[1]); }
        pen.v(x0, y + 10, 3, "rgba(0,0,0,.2)");
        if (p.x0 > 7600 && p.x0 < 10700) { pen.r(x0 + 2, y + 10, 3, -y - 16, HP.trim[2]); pen.r(x1 - 5, y + 10, 3, -y - 16, HP.trim[2]); }
        return true;
      }
      case "fence": case "tree": case "car": case "planterbox": return true;   // painted by the block
      case "shelter": {
        pen.r(x0, y, w, 4, "#3f4553"); pen.h(x0, y, w, "#9ea6b4"); pen.r(x0 + 2, y + 4, 3, -y - 4, "#596172"); pen.r(x1 - 5, y + 4, 3, -y - 4, "#596172");
        pen.r(x0 + 5, y + 6, w - 10, -y - 22, "rgba(140,200,220,.35)"); pen.line(x0 + 9, y + 10, x0 + 18, y + 4, "rgba(255,255,255,.5)", 1);
        pen.r(x0 + 8, -18, w - 16, 3, "#8a5734"); pen.h(x0 + 8, -18, w - 16, "#cc9258"); pen.r(x0 + 10, -15, 2, 15, "#4a2c1c"); pen.r(x1 - 12, -15, 2, 15, "#4a2c1c");
        pen.r(x0 + 8, -52, 22, 11, "#2d6a4a"); pen.text("BUS", x0 + 10, -50, "#f6f3ec"); pen.v(x0 + 18, -41, 24, "#7a8394");
        return true;
      }
    }
    return false;
  }

  // ------------------------------------------------------------------ Main Street
  const SHOPS = [
    { x0: 5470, x1: 5900, name: "DINER", c: ["#8c2222", "#bd3434", "#d05c5c", "#e88a8a"], sign: "#f5d040", ink: "#4a1010", kind: "diner" },
    { x0: 5940, x1: 6300, name: "RECORDS", c: ["#2d457c", "#41609e", "#6e8fc4", "#a9c3e6"], sign: "#f39bbb", ink: "#0f1830", kind: "records" },
    { x0: 6430, x1: 6830, name: "PIZZA", c: ["#a9481b", "#d26626", "#ec8638", "#f8a95a"], sign: "#f6f3ec", ink: "#4f1f0e", kind: "pizza" },
    { x0: 6870, x1: 7090, name: "LAUNDRY", c: ["#2c6b47", "#3f8c5e", "#63a07a", "#9cc9a8"], sign: "#f6f3ec", ink: "#1e4a33", kind: "laundry" }
  ];
  function paintMain(pen, Q, plats, r) {
    const { L: l0, R: r0 } = Q, F = Q.F;
    for (const s of SHOPS) {
      if (s.x1 < r.x0 - 20 || s.x0 > r.x1 + 20) continue;
      const x0 = X(s.x0), x1 = X(s.x1), w = x1 - x0, top = X(-262);
      M.brick(pen, x0, top, w, -top - 6, s.c.slice().concat([s.c[3], s.c[3]]).slice(0, 6), ["#7e6d5f", "#a3907b", "#bfae95"], x0, 9, 5);
      pen.r(x0 - 1, top - 3, w + 2, 6, "#d9d2bf"); pen.h(x0 - 1, top - 3, w + 2, "#f6f3ec"); pen.h(x0 - 1, top + 3, w + 2, "#8a857c");
      for (let i = x0; i < x1; i += 6) pen.r(i, top + 4, 3, 3, "#c8c2b6");
      pen.r(x0, -6, w, 6, "#4a4650"); pen.h(x0, -6, w, "#6e6b6d");
      // sign band
      const sx = x0 + 10, sw = w - 20; pen.r(sx - 1, top + 12, sw + 2, 20, INK); pen.r(sx, top + 13, sw, 18, s.c[0]); pen.textC(s.name, x0 + w / 2, top + 17, s.sign, 2);
      for (let i = 0; i < sw; i += 8) pen.p(sx + i, top + 13, s.sign);
      // storefront window + door
      const wx = x0 + 14, ww = w - 80, wy = -90;
      pen.r(wx - 2, wy - 2, ww + 4, 84, "#3a3640"); glass(pen, wx, wy, ww, 80, x0); pen.v(wx + Math.floor(ww / 2), wy, 80, "#3a3640"); pen.r(wx - 2, wy + 80, ww + 4, 3, "#6e6b6d");
      const dx = x0 + w - 56; pen.r(dx - 2, -78, 34, 72, "#3a3640"); glass(pen, dx, -74, 30, 54, x0 + 3); pen.r(dx, -20, 30, 14, s.c[1]); pen.r(dx + 24, -44, 2, 6, "#e4b333");
      // interior hint per shop kind
      if (s.kind === "diner") { for (let i = 0; i < 4; i++) { pen.r(wx + 10 + i * 24, wy + 46, 3, 30, "#2b2431"); pen.disc(wx + 11 + i * 24, wy + 46, 5, "#bd3434"); } pen.r(wx + 4, wy + 40, 100, 3, "#c3c9d2"); pen.r(wx + ww - 50, wy + 20, 40, 12, "#f5d040"); pen.text("OPEN", wx + ww - 44, wy + 24, "#4a1010"); }
      if (s.kind === "records") { for (let i = 0; i < 9; i++) pen.r(wx + 8 + i * 12, wy + 54, 9, 22, ["#bd3434", "#3478c8", "#e4b333", "#3f8c5e", "#8f73d6"][i % 5]); pen.disc(wx + ww - 24, wy + 38, 14, INK); pen.disc(wx + ww - 24, wy + 38, 4, "#bd3434"); }
      if (s.kind === "pizza") { pen.disc(wx + ww / 2, wy + 40, 20, "#d9a441"); pen.disc(wx + ww / 2, wy + 40, 17, "#d05a2a"); for (const [a, b] of [[-8, -6], [6, -4], [-2, 8], [9, 7]]) pen.disc(wx + ww / 2 + a, wy + 40 + b, 3, "#8c2222"); }
      if (s.kind === "laundry") { for (let i = 0; i < 3; i++) { pen.r(wx + 8 + i * 40, wy + 40, 32, 38, "#dfe3e6"); pen.disc(wx + 24 + i * 40, wy + 58, 11, "#596172"); pen.disc(wx + 24 + i * 40, wy + 58, 8, "#8bbcd0"); } }
    }
    // alley between shop 2 and 3: dark wall, fire escape, wet floor
    const ax0 = X(6300), ax1 = X(6430);
    if (6430 > r.x0 && 6300 < r.x1) { pen.r(ax0, X(-262), ax1 - ax0, -X(-262), "#2e2a33"); for (let j = X(-262); j < 0; j += 6) pen.h(ax0, j, ax1 - ax0, "#3a353f"); for (let k = 0; k < 3; k++) { const fy = -60 - k * 52; pen.r(ax0 + 6, fy, ax1 - ax0 - 12, 3, "#4a4650"); for (let i = ax0 + 8; i < ax1 - 8; i += 5) pen.v(i, fy - 16, 16, "#3f3b45"); } pen.line(ax0 + 6, -60, ax1 - 6, -112, "#4a4650", 1); }
    // bus stop pole + lamp posts + hydrant
    const lamps = [5420, 6300, 7098];
    for (const lx of lamps) if (lx > r.x0 - 40 && lx < r.x1 + 40) { const x = X(lx); pen.r(x, -200, 3, 200, "#2f3a3a"); pen.r(x - 14, -204, 18, 5, "#2f3a3a"); pen.r(x - 14, -199, 12, 3, "#f1e2a8"); pen.r(x - 4, -8, 11, 8, "#2f3a3a"); for (let j = 0; j < 36; j++) pen.h(x - 12 - j * .4, -197 + j, 10 + j * .8, "rgba(255,236,190,.05)"); }
    if (6800 > r.x0 && 6800 < r.x1) hydrant(pen, 6862);
    for (const p of plats) { if (p.kind === "dumpster" || p.kind === "shelter") plat(pen, p); }
    // planters / street trees in the gaps
    for (const tx of [5920, 6860]) if (tx > r.x0 && tx < r.x1) { const x = X(tx); pen.r(x - 2, -52, 5, 46, P.wood[1]); foliage(pen, x, -62, 18, P.leaf, x); pen.r(x - 9, -10, 19, 10, "#7a5a3a"); }
    const b = X(6180); pen.r(b, -26, 46, 26, "#8a5734"); pen.h(b, -26, 46, "#cc9258"); flowers(pen, 6180, 6250, -26);
    // traffic light at the crossing
    const tl = X(6392);
    pen.r(tl - 4, -8, 11, 8, "#59656b"); pen.r(tl, -228, 3, 220, "#8d99a0"); pen.h(tl, -228, 1, "#c4ced3");
    pen.r(tl - 6, -240, 15, 32, "#e0b400"); pen.r(tl - 5, -239, 13, 30, "#1b1d22");                       // housing + hazard backplate
    pen.disc(tl + 1, -233, 3, "#e25454"); pen.disc(tl + 1, -224, 3, "#5a4d1e"); pen.disc(tl + 1, -215, 3, "#7cf29b");
    pen.r(tl + 3, -236, 12, 2, "#8d99a0"); pen.r(tl + 13, -240, 5, 10, "#1b1d22"); pen.disc(tl + 15, -236, 2, "#e25454"); // walk-signal arm
  }

  // ------------------------------------------------------------------ ground sections
  function ground(kind, pen, l, r, W, Hh, rid) {
    if (kind === "hubstreet") {
      pen.r(l, 0, W, 2, P.concrete[5]); pen.r(l, 2, W, 6, P.concrete[4]); pen.h(l, 8, W, P.concrete[2]);
      for (let x = l; x < r; x += 32) pen.v(x, 0, 8, P.concrete[3]);
      for (let x = l; x < r; x++) if (hx(x, 77, 2) < .12) pen.p(x, 3 + Math.floor(hx(x, 78, 2) * 4), P.concrete[3]);
      pen.r(l, 9, W, 3, "#6e6b6d"); pen.h(l, 9, W, "#8b8783");                                          // curb face
      pen.r(l, 12, W, 8, "#3b3a42"); for (let x = l; x < r; x += 3) if (hx(x, 5, 6) < .5) pen.p(x, 13 + (x % 5), "#47454e");
      for (let x = l; x < r; x += 44) pen.r(x + 6, 15, 24, 2, "#e8d98a");                                  // road dashes
      const cw = [6300, 7130]; for (const c of cw) { const a = X(c); if (a > l - 10 && a < r) for (let i = 0; i < 12; i++) pen.r(a + i * 7, 12, 4, 8, "#e9e5da"); }
      pen.r(l, 20, W, Hh - 20, "#3a2e26"); for (let i = 0; i < W / 7; i++) pen.p(l + Math.floor(hx(i, 88, 1) * W), 22 + Math.floor(hx(i, 89, 1) * 90), "#4b3d31");
    } else if (kind === "hubyard") {
      pen.r(l, 0, W, 2, P.concrete[5]); pen.r(l, 2, W, 6, P.concrete[4]); pen.h(l, 8, W, P.concrete[2]);
      for (let x = l; x < r; x += 32) pen.v(x, 0, 8, P.concrete[3]);
      pen.r(l, 9, W, 3, "#6e6b6d"); pen.r(l, 12, W, 9, "#3b3a42"); for (let x = l; x < r; x += 3) if (hx(x, 5, 7) < .5) pen.p(x, 13 + (x % 5), "#47454e");
      for (let x = l; x < r; x += 50) pen.r(x + 8, 16, 22, 2, "#e8d98a");
      pen.r(l, 21, W, Hh - 21, "#3a2e26"); for (let i = 0; i < W / 6; i++) pen.p(l + Math.floor(hx(i, 91, 3) * W), 24 + Math.floor(hx(i, 92, 3) * 90), "#4b3d31");
      // driveway aprons dropping to the road
      for (const d of [[9000, 9200], [7470, 7660], [9270, 9400]]) { const a = X(d[0]), b = X(d[1]); if (b > l && a < r) { pen.r(a, 0, b - a, 12, "#a9a49c"); for (let x = a; x < b; x += 14) pen.v(x, 0, 12, "#8b8783"); pen.h(a, 0, b - a, "#c8c2b6"); } }
    } else if (kind === "hubhome") {
      pen.r(l, 0, W, 5, "#4a2c1c"); pen.h(l, 0, W, P.wood[5]); pen.r(l, 5, W, 9, P.concrete[1]); for (let x = l; x < r; x += 24) pen.v(x, 5, 9, P.concrete[0]);
      pen.r(l, 14, W, Hh - 14, "#2b2421"); for (let i = 0; i < W / 9; i++) pen.p(l + Math.floor(hx(i, 41, 8) * W), 22 + Math.floor(hx(i, 42, 8) * 90), "#3a302b");
    }
  }

  // the school grounds meet the sidewalk of Main Street: a short paved apron over the lawn's east end
  function groundOverlay(pen, rid, l, r) {
    if (rid !== 7) return;
    const a = r - 110;
    pen.r(a, 0, 110, 2, P.concrete[5]); pen.r(a, 2, 110, 6, P.concrete[4]); pen.h(a, 8, 110, P.concrete[2]); for (let x = a; x < r; x += 32) pen.v(x, 0, 8, P.concrete[3]);
    pen.r(a, 9, 110, 3, "#6e6b6d"); pen.r(a, 12, 110, 8, "#3b3a42");
    for (let x = a; x < r; x++) if (hx(x, 5, 6) < .5) pen.p(x, 13 + (x % 5), "#47454e");
    for (let i = 0; i < 6; i++) pen.h(a - 6 + i, 0, 1, P.leaf[3]);
  }
  // ------------------------------------------------------------------ cut sections
  function solid(pen, s, l, t, w, h) {
    switch (s.kind) {
      case "wall": case "partition": {
        M.plaster(pen, l, t, w, h, HP.wallHall, l);
        pen.v(l, t, h, "#5a5048"); pen.v(l + w - 1, t, h, "#5a5048");
        if (s.kind === "partition") { pen.h(l, t + h - 1, w, HP.trim[2]); pen.r(l, t + h - 3, w, 3, HP.trim[1]); }
        return true;
      }
      case "roof": { // underside seen from inside: beam + plaster ceiling
        pen.r(l, t, w, h, "#4a3f36"); pen.h(l, t + h - 1, w, "#8a7a68"); pen.h(l, t + h - 2, w, "#6a5a4a");
        for (let i = l; i < l + w; i += 60) pen.r(i, t, 4, h, "#3a3028"); return true;
      }
      case "floor": { // upstairs slab: floor boards on top, joists below
        pen.r(l, t, w, h, "#6a4128"); M.planks(pen, l, t, w, 4, P.wood, 6, 16); pen.h(l, t, w, P.wood[5]); pen.r(l, t + 4, w, h - 4, "#d6cfbe"); pen.h(l, t + h - 1, w, "#a89c80");
        for (let i = l + 8; i < l + w; i += 28) pen.r(i, t + 5, 3, h - 6, "#bfb7a4"); return true;
      }
      case "table": { pen.r(l, t, w, h, "#8a5734"); pen.h(l, t, w, "#e4b779"); pen.h(l, t + 1, w, "#cc9258"); pen.h(l, t + h - 1, w, "#4a2c1c"); for (let i = l + 10; i < l + w; i += 18) pen.p(i, t + 3, "#6a4128"); return true; }
      case "hedge": { pen.r(l, t + 3, w, h - 3, P.leaf[1]); for (let i = 0; i < w; i += 3) pen.disc(l + i, t + 4 + (i % 2) * 2, 4, i % 3 ? P.leaf[2] : P.leaf[3]); for (let i = 1; i < w; i += 5) pen.p(l + i, t + 2, P.leaf[5]); return true; }
      case "planter": { pen.r(l, t, w, h, "#8a5734"); pen.h(l, t, w, "#cc9258"); pen.r(l, t + h - 3, w, 3, "#4a2c1c"); for (let i = l + 3; i < l + w - 2; i += 7) { pen.v(i, t - 7, 7, P.leaf[3]); pen.p(i, t - 8, ["#e25454", "#f5d040", "#f39bbb"][(i >> 2) % 3]); } return true; }
    }
    return false;
  }

  // ------------------------------------------------------------------ home facade (seen from outdoors)
  function facade(key, layerCanvas, Pen) {
    const x0w = L.HOME0, x1w = L.HOME1, topW = L.HTOP - 200;
    const l0 = X(x0w), r0 = X(x1w), t0 = X(topW), F = 0, W = r0 - l0;
    const cv = layerCanvas(W, F - t0), pen = new Pen(cv.getContext("2d"), l0, t0);
    const s = sidings[2], rf = roofs[0], fl2 = X(L.FLOOR2), top = X(L.HTOP), trim = HP.trim[2];
    const brick = ["#5a2a24", "#77382c", "#934732", "#a65640", "#b86a50", "#c88468"];
    // ---- walls: clapboard over a brick foundation, with a soldier course and little vents
    siding(pen, l0, top, W, F - top - 4, s, 4);
    for (let j = top; j < F - 4; j += 5) for (let i = l0 + (j % 10 ? 5 : 0); i < r0; i += 37) pen.v(i, j, 4, s[1]);
    M.brick(pen, l0, F - 20, W, 20, brick, P.mortarN, 3, 8, 4); pen.r(l0, F - 21, W, 2, "#d9d2bf"); pen.h(l0, F - 21, W, "#f6f3ec"); pen.h(l0, F - 19, W, "#8a857c");
    for (let i = l0 + 70; i < r0 - 40; i += 150) { pen.r(i, F - 12, 12, 6, INK); for (let k = 0; k < 5; k++) pen.v(i + 1 + k * 2.4, F - 11.5, 5, "#8a8f98"); }
    pen.r(l0 + 12, top, 2, F - top, trim); pen.r(r0 - 14, top, 2, F - top, trim);                       // corner boards
    pen.r(l0, fl2 - 2, W, 4, trim); pen.h(l0, fl2 - 2, W, "#fff"); pen.h(l0, fl2 + 2, W, "#8a857c");     // belt course between the floors
    // ---- roof: hip roof with overhanging eave, a cross-gable over the living room, a dormer over the bedroom, a chimney
    const ridgeY = top - X(100), eaveY = top;
    for (let j = 0; j < eaveY - ridgeY; j++) {
      const y = eaveY - j, inset = Math.round(j * .9);
      pen.h(l0 - 6 + inset, y, W + 12 - inset * 2, rf[1 + ((j >> 2) % 2)]);
      if (j % 4 === 0) pen.h(l0 - 6 + inset, y, W + 12 - inset * 2, rf[0]);
      for (let i = l0 - 6 + inset + (j % 8 < 4 ? 0 : 5); i < r0 + 6 - inset; i += 10) pen.v(i, y, 1, rf[0]);
    }
    pen.r(l0 - 8, eaveY, W + 16, 3, rf[3]); pen.h(l0 - 8, eaveY, W + 16, "rgba(255,255,255,.25)"); pen.h(l0 - 8, eaveY + 3, W + 16, INK);
    pen.r(l0 - 6, ridgeY - 2, W + 12 - 2 * Math.round((eaveY - ridgeY) * .9), 3, rf[3]);
    const cx = X(L.HOME0 + 880); M.brick(pen, cx, ridgeY - 18, 16, 40, ["#3a201d", "#552d27", "#6c3a30", "#7f4636", "#91553f", "#a5684f"], P.mortarN, 5, 5, 3); pen.r(cx - 2, ridgeY - 21, 20, 3, "#a9a49c"); pen.r(cx - 1, ridgeY - 20, 18, 1, "#d9d2bf");
    const gx0 = X(L.HOME0 + 60), gx1 = X(L.HOME0 + 520), gh = 50, gmid = Math.round((gx0 + gx1) / 2);
    pen.r(gx0 - 2, eaveY - 2, gx1 - gx0 + 4, 6, s[2]);                                                    // gable wall rises out of the main wall
    for (let j = 0; j < gh; j++) { const half = Math.round((gx1 - gx0) / 2 * (1 - j / gh)); siding(pen, gmid - half, eaveY - j - 1, half * 2, 1.5, s, 11); }
    for (let j = 0; j < gh; j += 5) pen.h(gmid - Math.round((gx1 - gx0) / 2 * (1 - j / gh)), eaveY - j, Math.round((gx1 - gx0) * (1 - j / gh)), s[3]);
    for (let j = 0; j < gh + 3; j++) { const half = Math.round(((gx1 - gx0) / 2 + 6) * (1 - j / (gh + 3))); pen.r(gmid - half - 2, eaveY - j - 1, 3, 1.5, rf[3]); pen.r(gmid + half, eaveY - j - 1, 3, 1.5, rf[3]); pen.r(gmid - half, eaveY - j - 1, 2, 1.5, trim); pen.r(gmid + half - 1, eaveY - j - 1, 2, 1.5, trim); }
    pen.disc(gmid, eaveY - 20, 8, trim); pen.disc(gmid, eaveY - 20, 6.5, "#3a4a5a"); pen.disc(gmid, eaveY - 20, 6, "#8bbcd0"); pen.r(gmid - 6, eaveY - 20.5, 12, 1, trim); pen.r(gmid - .5, eaveY - 26, 1, 12, trim);   // round attic window
    pen.r(gx0 - 3, eaveY + 2, gx1 - gx0 + 6, 2, trim);
    const dx = X(L.PART_X + 80); pen.r(dx, eaveY - 30, 54, 30, s[2]); siding(pen, dx, eaveY - 30, 54, 30, s, 9); win(pen, dx + 12, eaveY - 26, 28, 20, { seed: 3, curtain: "#e8e0c8", shutter: "#46698a" });
    for (let j = 0; j < 17; j++) pen.h(dx - 4 + Math.round(j * .0), eaveY - 30 - j, 62 - Math.round(j * 1.8), rf[1 + (j % 2)]); pen.r(dx - 5, eaveY - 31, 64, 2, rf[3]);
    // ---- windows, aligned with the rooms behind them, each properly dressed
    const box = (wx, wy, ww) => { pen.r(wx - 2, wy, ww + 4, 6, "#6a4128"); pen.h(wx - 2, wy, ww + 4, "#8a5734"); pen.r(wx - 2, wy + 4.5, ww + 4, 1.5, "#4a2c1c"); for (let i = 0; i < ww; i += 3) { pen.disc(wx + i + 1, wy - 2 - (i % 2), 2, P.leaf[3]); pen.p(wx + i + 1, wy - 3 - (i % 2), ["#e25454", "#f5d040", "#f39bbb", "#fff"][(i / 3 | 0) % 4]); } };
    const sill = (wx, wy, ww) => { pen.r(wx - 3, wy, ww + 6, 2, "#d9d2bf"); pen.h(wx - 3, wy, ww + 6, "#fff"); };
    const W1 = [[X(L.DESK0) + 8, fl2 - 64, 33, 37, 4, "#e8e0c8", true], [X(L.STAIR1 + 20), fl2 - 56, 18, 28, 5, null, false], [X(L.HOME0 + 150), F - 66, 33, 37, 1, "#a8695a", true], [X(L.STAIR0 + 150), F - 150, 22, 30, 2, "#cdb27a", false], [X(L.COUNT0) + 6, F - 78, 33, 22, 3, "#e8d9a0", false]];
    for (const [wx, wy, ww, wh, sd, cur, bx] of W1) { win(pen, wx, wy, ww, wh, { seed: sd, curtain: cur, shutter: "#46698a" }); sill(wx, wy + wh + 2, ww); if (bx) box(wx, wy + wh + 3, ww); }
    // ---- little things that make a wall feel lived in
    const lan = (wx, wy) => { pen.v(wx, wy - 4, 4, "#2b2431"); pen.r(wx - 2, wy, 5, 7, "#2b2431"); pen.r(wx - 1, wy + 1, 3, 5, "#f1e2a8"); for (let k = 0; k < 24; k += .5) pen.r(wx - 6 - k * .45, wy + 7 + k, 13 + k * .9, .5, "rgba(255,236,190,.05)"); };
    lan(X(L.HOME0 + 36), F - 84); lan(X(L.FRIDGE0 + 14), F - 92);
    for (const dpx of [X(L.HOME0 + 620), r0 - 20]) { pen.r(dpx, eaveY + 3, 3, F - eaveY - 6, "#9aa2ad"); pen.v(dpx, eaveY + 3, F - eaveY - 6, "#d9dde2"); for (let j = eaveY + 20; j < F - 10; j += 42) pen.r(dpx - 1, j, 5, 2, "#7a8394"); }
    pen.r(X(L.HOME0 + 360), F - 52, 20, 8, "#2b2431"); pen.text("A", X(L.HOME0 + 360) + 4, F - 50, "#f6f3ec");   // unit letter plate
    for (const [bxw, r] of [[L.HOME0 + 110, 15], [L.HOME0 + 470, 12], [L.STAIR0 + 40, 13], [L.TABLE0 + 50, 14], [L.COUNT1 + 8, 12], [L.HOME1 - 60, 15]]) foliage(pen, X(bxw), -r + 4, r, P.leaf, X(bxw));   // foundation shrubs
    // shadows under the eave and floors
    for (let j = 0; j < 5; j++) { pen.h(l0, top + 4 + j, W, `rgba(20,20,30,${.2 - j * .035})`); pen.h(l0, fl2 + 3 + j, W, `rgba(20,20,30,${.14 - j * .025})`); }
    return { cv, ox: l0, oy: t0 };
  }

  // ------------------------------------------------------------------ public
  const themes = { home: paintHome, suburb: paintSuburb, mainstreet: paintMain, roofhome() {} };
  FT.HubArt = { themes, ground, groundOverlay, solid, plat, facade, bedding, flyingCovers, clockFace, shade, SHOPS, HOUSES, HP };
})(globalThis);
