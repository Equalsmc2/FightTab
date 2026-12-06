/* Campus Reforged — pixel-art kit. Everything here paints whole art pixels (1 art px = 1.5 world
   units, the same grid as Canary's sprite) with flat palette colours: no anti-aliased paths, no
   smooth gradients. Deterministic: texture variation comes from a coordinate hash, never Math.random. */
(function (g) {
  "use strict";
  const FT = g.FT;
  const PX = 1.5; // Established campus and rig coordinates
  const DENSITY = 2;
  const TEXEL = PX / DENSITY;
  // ---- palette ramps (dark -> light)
  const P = {
    ink: "#1d1823", ink2: "#2b2431", void: "#15121a",
    wood: ["#2e1b13", "#4a2c1c", "#6a4128", "#8a5734", "#ab7142", "#cc9258", "#e4b779"],
    maple: ["#7a4b25", "#9b6532", "#b8803f", "#cf9a51", "#e0b46a", "#ecca86"],
    brickN: ["#3a201d", "#552d27", "#6c3a30", "#7f4636", "#91553f", "#a5684f"], mortarN: ["#7e6d5f", "#a3907b", "#bfae95"],
    plasterN: ["#797e7d", "#939896", "#adafa6", "#c1beb1", "#d9d2bf"],
    navy: ["#0f1830", "#172446", "#21335e", "#2d457c", "#41609e", "#6e8fc4", "#a9c3e6", "#d7e5f5"],
    steel: ["#2c303a", "#3f4553", "#596172", "#7a8394", "#9ea6b4", "#c3c9d2", "#e4e8ec"],
    stucco: ["#9c8d86", "#b6a59a", "#c8b9a9", "#dfd1bf", "#efe1ce"],
    orange: ["#4f1f0e", "#7b3214", "#a9481b", "#d26626", "#ec8638", "#f8a95a", "#ffd194"],
    burg: ["#250b12", "#40121f", "#5e1a2c", "#7e263a", "#9e3a4f", "#c05a6c"],
    gold: ["#5a3f0d", "#8c6318", "#bf8b22", "#e4b333", "#f8d660", "#fff0a8"],
    concrete: ["#3c3a3d", "#545256", "#6e6b6d", "#8b8783", "#a9a49c", "#c8c2b6"],
    asphalt: ["#25242a", "#302f36", "#3b3a42", "#47454e", "#57555e"],
    leaf: ["#16301f", "#22472a", "#2f6234", "#457f3c", "#63a046", "#8cbf5a", "#b7db7a"],
    sky: ["#496c9a", "#6687af", "#829fc1", "#a6b5cb", "#c6c5d0", "#ddc8cb", "#efd0b9", "#f6c48d"],
    glass: ["#5d8fa8", "#8bbcd0", "#b9dfeb", "#e8f6fb"],
    skin: "#ffe0bc", paper: ["#bfb6a2", "#dcd4c1", "#f2ecdd"], red: ["#5a1414", "#8c2222", "#bd3434", "#e25454"], green: ["#1e4a33", "#2c6b47", "#3f8c5e"],
    cream: "#f3ead6", white: "#fbf8f1", yellow: ["#8c6a12", "#d4a81f", "#f5d040"], blue: ["#1f4f8c", "#3478c8", "#68aee8"], pink: ["#8e3355", "#d05c86", "#f39bbb"], purple: ["#3d2a63", "#5d43a0", "#8f73d6"], teal: ["#1d5256", "#2f8085", "#5fb7b4"]
  };
  // ---- deterministic hash
  const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // ---- tiny 3x5 pixel font for real signage
  const FONT = {
    A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111", F: "111100110100100", G: "011100101101011",
    H: "101101111101101", I: "111010010010111", J: "001001001101010", K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "101111111111101",
    O: "010101101101010", P: "110101110100100", Q: "010101101111011", R: "110101110101101", S: "011100010001110", T: "111010010010010", U: "101101101101111",
    V: "101101101101010", W: "101101111111101", X: "101101010101101", Y: "101101010010010", Z: "111001010100111", "0": "111101101101111", "1": "010110010010111",
    "2": "110001010100111", "3": "110001010001110", "4": "101101111001001", "5": "111100110001110", "6": "011100111101111", "7": "111001010010010", "8": "111101111101111",
    "9": "111101111001110", " ": "000000000000000", "-": "000000111000000", "'": "010010000000000", "!": "010010010000010", ".": "000000000000010", ":": "000010000010000",
    "/": "001001010100100", "&": "010101010101011", "#": "101111101111101", "+": "000010111010000", "<": "001010100010001", ">": "100010001010100", "?": "110001010000010"
  };
  class Pen {
    constructor(ctx, ox = 0, oy = 0, density = DENSITY) {
      this.c = ctx; this.ox = ox; this.oy = oy; this.density = density;
    }
    r(x, y, w, h, col) {
      if (w <= 0 || h <= 0 || !col) return;
      const d=this.density;
      const left=Math.round((x-this.ox)*d), top=Math.round((y-this.oy)*d);
      this.c.fillStyle=col;
      this.c.fillRect(left,top,Math.round((x+w-this.ox)*d)-left,Math.round((y+h-this.oy)*d)-top);
    }
    clear(x,y,w,h) {
      const d=this.density;
      const left=Math.round((x-this.ox)*d),top=Math.round((y-this.oy)*d);
      this.c.clearRect(left,top,Math.round((x+w-this.ox)*d)-left,Math.round((y+h-this.oy)*d)-top);
    }
    p(x, y, col) { this.r(x,y,1,1,col); }
    h(x, y, w, col) { this.r(x,y,w,1,col); }
    v(x, y, h, col) { this.r(x,y,1,h,col); }
    box(x, y, w, h, fill, edge) { this.r(x,y,w,h,edge); this.r(x+.5,y+.5,w-1,h-1,fill); }
    dither(x,y,w,h,col,level=2) {
      this.r(x,y,w,Math.min(h,level*.5),col);
    }
    text(s, x, y, col, scale = 1) {
      s = String(s).toUpperCase(); let cx = x;
      for (const ch of s) { const gl = FONT[ch] || FONT["?"]; for (let i = 0; i < 15; i++) if (gl[i] === "1") this.r(cx + (i % 3) * scale, y + Math.floor(i / 3) * scale, scale, scale, col); cx += 4 * scale; }
      return cx - x;
    }
    textW(s, scale = 1) { return String(s).length * 4 * scale - scale; }
    textC(s, cx, y, col, scale = 1) { return this.text(s, Math.round(cx - this.textW(s, scale) / 2), y, col, scale); }
    // slanted line of pixels (Bresenham)
    line(x0, y0, x1, y1, col, w = 1) {
      const d=this.density;
      x0=Math.round(x0*d); y0=Math.round(y0*d); x1=Math.round(x1*d); y1=Math.round(y1*d);
      const dx=Math.abs(x1-x0), dy=-Math.abs(y1-y0), sx=x0<x1?1:-1, sy=y0<y1?1:-1;
      let error=dx+dy;
      for (;;) {
        this.r(x0/d,y0/d,Math.max(.5,w-.5),Math.max(.5,w-.5),col);
        if(x0===x1&&y0===y1) break;
        const next=2*error;
        if(next>=dy){error+=dy;x0+=sx;}
        if(next<=dx){error+=dx;y0+=sy;}
      }
    }
    disc(cx,cy,r,col) {
      if(r<0)return;
      const d=this.density;
      for(let j=-Math.floor(r*d);j<=Math.floor(r*d);j++){
        const w=Math.floor(Math.sqrt(r*r-(j/d)**2)*d)/d;
        this.r(cx-w,cy+j/d,w*2+1/d,1/d,col);
      }
    }
  }
  // ---- materials
  const M = {
    brick(pen, x, y, w, h, ramp, mortar, seed = 0, bw = 8, bh = 4) {
      pen.r(x, y, w, h, mortar[0]);
      for (let row = 0; row * bh < h; row++) {
        const off = row % 2 ? bw / 2 : 0;
        for (let bx = -bw; bx < w; bx += bw) {
          const X = x + bx + off, Y = y + row * bh, k = hash(Math.floor((X + 1000) / bw), row, seed);
          const c = ramp[k < .14 ? 2 : k > .86 ? 4 : 3];
          const x0 = Math.max(x, X), x1 = Math.min(x + w, X + bw - 1); if (x1 <= x0) continue;
          pen.r(x0, Y, x1 - x0, Math.min(bh - 1, y + h - Y), c);
          if (k > 0.82) pen.h(x0+.5, Y+.5, Math.min(3, x1 - x0), ramp[4]);
          if (k < 0.12) pen.r(x0 + 2, Y + bh - 2, 2, 1, ramp[1]);
        }
      }
    },
    plaster(pen, x, y, w, h, ramp, seed = 0) {
      pen.r(x, y, w, h, ramp[3]);
      for (let j = 0; j < h; j += 2) for (let i = (j / 2) % 2 ? 1 : 0; i < w; i += 7) if (hash(x + i, y + j, seed) > 0.93) pen.h(x + i, y + j, 2.5, ramp[2]);
    },
    cinder(pen, x, y, w, h, base, line, seed = 0) {
      pen.r(x, y, w, h, base);
      for (let j = 0; j < h; j += 8) { pen.h(x, y + j, w, line); const off = (j / 8) % 2 ? 8 : 0; for (let i = off; i < w; i += 16) pen.v(x + i, y + j, Math.min(8, h - j), line); }
    },
    maple(pen, x, y, w, h, ramp, seed = 0) {
      pen.r(x, y, w, h, ramp[3]);
      for (let j = 0; j < h; j += 2) {
        pen.h(x, y + j + 1, w, ramp[2]);
        for (let i = (j * 7) % 23; i < w; i += 23 + Math.floor(hash(i, j, seed) * 9)) pen.v(x + i, y + j, 1, ramp[1]);
        for (let i = 0; i < w; i += 3) if (hash(x + i, y + j, seed + 3) > 0.9) pen.p(x + i, y + j, ramp[4]);
      }
    },
    speckle(pen, x, y, w, h, base, flecks, density = 0.12, seed = 0) {
      pen.r(x, y, w, h, base);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = hash(x + i, y + j, seed); if (k < density) pen.p(x + i, y + j, flecks[Math.floor(k / density * flecks.length) % flecks.length]); }
    },
    planks(pen, x, y, w, h, ramp, seed = 0, pw = 12) {
      for (let i = 0; i < w; i += pw) { const k = hash(i + x, seed, 7); pen.r(x + i, y, Math.min(pw, w - i), h, ramp[2 + Math.floor(k * 2)]); pen.v(x + i, y, h, ramp[1]); }
      for (let j = 3; j < h; j += 5) for (let i = 0; i < w; i += 4) if (hash(x + i, y + j, seed) > 0.75) pen.h(x + i, y + j, 2, ramp[2]);
    },
    grass(pen, x, y, w, h, ramp, seed = 0) {
      pen.r(x, y, w, h, ramp[3]);
      for (let i = 0; i < w; i++) { const k = hash(x + i, seed, 2); const tall = 1 + Math.floor(k * 3); pen.v(x + i, y - tall + 1, tall, k > 0.5 ? ramp[4] : ramp[3]); if (k > 0.93) pen.p(x + i, y - tall, ramp[5]); }
      for (let j = 2; j < h; j += 2) for (let i = (j % 4); i < w; i += 5) if (hash(x + i, y + j, seed) > 0.6) pen.p(x + i, y + j, ramp[2]);
    }
  };
  // ---- foliage cluster (used for trees, hedges, planters)
  function foliage(pen, cx, cy, r, ramp, seed = 0) {
    const blobs = [];
    for (let n = 0; n < 7; n++) { const a = n / 7 * 6.283 + hash(n, seed) * 0.8, d = r * (0.35 + hash(n, seed, 3) * 0.45); blobs.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, r * (0.45 + hash(n, seed, 5) * 0.25)]); }
    blobs.push([cx, cy, r * 0.62]);
    for (const [x, y, rr] of blobs) pen.disc(Math.round(x), Math.round(y + 1), Math.round(rr), ramp[1]);
    for (const [x, y, rr] of blobs) pen.disc(Math.round(x), Math.round(y), Math.round(rr - 1), ramp[3]);
    for (const [x, y, rr] of blobs) pen.disc(Math.round(x - rr * 0.25), Math.round(y - rr * 0.3), Math.round(rr * 0.55), ramp[4]);
    for (const [x, y, rr] of blobs) if (rr > 4) pen.disc(Math.round(x - rr * 0.35), Math.round(y - rr * 0.45), Math.round(rr * 0.22), ramp[5]);
    for (let i = 0; i < r * 3; i++) { const a = hash(i, seed, 9) * 6.283, d = hash(i, seed, 11) * r; pen.p(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.7), hash(i, seed, 13) > 0.5 ? ramp[2] : ramp[5]); }
  }
  // ---- canvas helpers
  function canvas(w, h) { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); const x = c.getContext("2d"); x.imageSmoothingEnabled = false; return c; }
  const toPx = v => Math.round(v / PX);
  FT.PixKit = { PX, TEXEL, DENSITY, P, hash, FONT, Pen, M, foliage, canvas, toPx };
})(globalThis);
