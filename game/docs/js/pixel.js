/* Pixel-art rendering experiments for Canary.
   - pixelate(): renders any vector rig at low resolution, snaps alpha, limits colours to a palette
     and adds a 1-pixel outline, so animated rig poses become crisp pixel sprites.
   - SPRITE: a hand-placed pixel sprite (idle) with per-school palette swaps. */
(function (g) {
  "use strict";
  const FT = g.FT;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const PALETTES = {
    chibi0: ["#3a2430", "#ffd766", "#e8a93e", "#fff6cc", "#ffe0cc", "#f2bfa5", "#3d8ff0", "#1f4fae", "#ffffff", "#dcdde6", "#2c4478", "#22375f", "#bcd6ee", "#6cc8ff", "#ff9fb0"],
    chibi1: ["#3a2430", "#ffd766", "#e8a93e", "#fff6cc", "#ffe0cc", "#f2bfa5", "#3d8ff0", "#1f4fae", "#ffffff", "#dcdde6", "#f08a3c", "#d26f24", "#86283c", "#8e2a40", "#ffd36b", "#ff5f7e", "#ff9fb0"],
    min: ["#24202b", "#ffd54a", "#e6a92e", "#ffe3cf", "#2f8cff", "#ffffff", "#d6d6de", "#2b4377", "#1c2d52", "#22386a", "#7fd0ff", "#d8692a", "#8a2a3e", "#86283c", "#ffc94a", "#ff5f7e", "#d9b9a6"]
  };
  const palCache = {};
  function pal(name) { return palCache[name] || (palCache[name] = PALETTES[name].map(hex)); }
  const cans = {};
  function canvas(k, w, h) { const c = cans[k] || (cans[k] = document.createElement("canvas")); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; }
  function pixelate(ctx, drawFn, f, opts, px, palName, outline = "#3a2430") {
    const S = 110, W = Math.ceil(S * 2 / px), H = Math.ceil(S * 1.3 / px);
    const c = canvas("p" + px, W, H), x = c.getContext("2d", { willReadFrequently: true });
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.setTransform(1 / px, 0, 0, 1 / px, 0, 0);
    const info = drawFn(x, Object.assign({}, f, { x: S, y: S }), Object.assign({}, opts, { alpha: undefined, fx: opts.fx }));
    const img = x.getImageData(0, 0, W, H), d = img.data, P = pal(palName), O = hex(outline);
    const solid = new Uint8Array(W * H);
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      if (d[i + 3] < 120) { d[i + 3] = 0; continue; }
      solid[p] = 1; d[i + 3] = 255;
      let best = 0, bd = 1e9;
      for (let k = 0; k < P.length; k++) { const dr = d[i] - P[k][0], dg = d[i + 1] - P[k][1], db = d[i + 2] - P[k][2]; const dd = dr * dr * 2 + dg * dg * 3 + db * db; if (dd < bd) { bd = dd; best = k; } }
      d[i] = P[best][0]; d[i + 1] = P[best][1]; d[i + 2] = P[best][2];
    }
    if (outline) for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const p = y * W + xx; if (solid[p]) continue;
      if ((xx > 0 && solid[p - 1]) || (xx < W - 1 && solid[p + 1]) || (y > 0 && solid[p - W]) || (y < H - 1 && solid[p + W])) {
        const i = p * 4; d[i] = O[0]; d[i + 1] = O[1]; d[i + 2] = O[2]; d[i + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    ctx.save(); ctx.imageSmoothingEnabled = false; if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
    ctx.drawImage(c, Math.round(f.x / px) * px - S, Math.round(f.y / px) * px - S, W * px, H * px);
    ctx.restore();
    return info ? { hand: [info.hand[0] - S + f.x, info.hand[1] - S + f.y], head: [info.head[0] - S + f.x, info.head[1] - S + f.y] } : null;
  }
  // ---- Hand-placed sprite (idle, facing right). One character = one pixel.
  const SPRITE_IDLE = [
    "..............KK..............",
    ".............KYYK.............",
    "..............KYK.............",
    "..........KKKKKYKKKK..........",
    "....KKK.KKYYYYYYYYYYKK........",
    "...KRRRKYYYWWWYYYYYYYYK.......",
    "...KRRRKYYWWYYYYYYYYYYYK......",
    "....KRKYYYYYYYYYYYYYYYYYK.....",
    "...KYYKYYYYYYYYYYYYYYYYYK.....",
    "..KYYYKYYYYYYKYYYYKYYYYYK.....",
    "..KYYYKYYYYYKSKYYKSSKYYYYK....",
    "..KYYYKYyyYKSSSKKSSSSSKYYK....",
    "..KYYyKyyyKSSSSSSSSSSSSKYK....",
    "..KYYyKyyKSSKKSSSSSKKKSSKYK...",
    "..KYYyKyyKSKbbKSSSKbbbKSKYK...",
    "..KYYyKyKSSKBwKSSSKBBwKSKYK...",
    "..KYYyKyKSSKBBKSSSKBBBKSKK....",
    "..KYYyKyKSHHKKSSSSSKKKHHSK....",
    "..KYYyKKKSSSSSSSMSMSSSSSK.....",
    "..KYYyK..KSSSSSSSMSSSSSK......",
    "..KYYyK...KKSSSSSSSSKK........",
    "..KYYyK....KKKCRCKKK..........",
    "...KYYK...KNNNCRCNNNK.........",
    "...KYYK..KNNNNNNNNNNNK........",
    "...KYYyK.KNnNNNNNNNNNKK.......",
    "....KYYK.KNnNNNNNNNNSSK.......",
    "....KYYK.KNnNNNNNNNNKKK.......",
    ".....KYYKKPPPPPPPPPPPK........",
    ".....KYYKPPpPPpPPpPPPPK.......",
    "......KKKPpPPpPPpPPpPPK.......",
    "........KKKKKKKKKKKKKK........",
    "..........KSK...KSSK..........",
    "..........KSK...KSSK..........",
    "..........KTK...KTTK..........",
    "..........KTK...KTTK..........",
    "..........KtK...KTTK..........",
    ".........KOOOK..KOOOOK........",
    ".........KGGGK..KGGGGK........",
    "..........KKK....KKKK........."
  ];
  const SPRITE_PAL = [
    { K: "#3a2430", Y: "#ffd766", y: "#e8a93e", W: "#fff6cc", S: "#ffe0cc", H: "#ff9fb0", M: "#8a3d4a", B: "#3d8ff0", b: "#1f4fae", w: "#ffffff",
      R: "#6cc8ff", C: "#ffffff", N: "#2c4478", n: "#1f3158", P: "#27406e", p: "#1b2d52", T: "#ffffff", t: "#d5d6e0", O: "#ffffff", G: "#2c4478" },
    { K: "#3a2430", Y: "#ffd766", y: "#e8a93e", W: "#fff6cc", S: "#ffe0cc", H: "#ff9fb0", M: "#8a3d4a", B: "#3d8ff0", b: "#1f4fae", w: "#ffffff",
      R: "#ff5f7e", C: "#ffffff", N: "#f08a3c", n: "#8e2a40", P: "#86283c", p: "#6a1d2f", T: "#ffffff", t: "#d5d6e0", O: "#ffffff", G: "#e2772d" }
  ];
  // Hand-placed jab frame: same head, arm snapped out, wide stance.
  const SPRITE_JAB = SPRITE_IDLE.slice(0, 21).map(r => r + "......").concat([
    "..KYYyK....KKKCRCKKK................",
    "...KYYK...KNNNCRCNNNKKKKKKK.........",
    "...KYYK..KNNNNNNNNNNNNNNNNNKKK......",
    "...KYYyK.KNnNNNNNNNNNNNNNNNKSSK.....",
    "....KYYK.KNnNNNNNNNNKKKKKKKKSSK.....",
    "....KYYK.KNnNNNNNNNNK......KKK......",
    ".....KYYKKPPPPPPPPPPPK..............",
    "....KYYKPPpPPpPPpPPPPPK.............",
    "....KKKPpPPpPPpPPpPPPPPK............",
    "......KKKKKKKKKKKKKKKKK.............",
    ".......KSK.........KSSK.............",
    "......KSK...........KSSK............",
    ".....KTK.............KTTK...........",
    "....KTK...............KTTK..........",
    "...KtK.................KTTK.........",
    "..KOOOK................KOOOOK.......",
    "..KGGGK................KGGGGK.......",
    "...KKK..................KKKK........"]);
  function drawSprite(ctx, x, y, scale, uniform, face = 1, rows = SPRITE_IDLE) {
    const P = SPRITE_PAL[uniform] || SPRITE_PAL[0], w = 30, h = rows.length;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(face, 1);
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const ch = rows[r][c]; if (ch === "." || !P[ch]) continue;
      ctx.fillStyle = P[ch]; ctx.fillRect((c - w / 2) * scale, (r - h) * scale, scale, scale);
    }
    ctx.restore();
  }
  // Draw Canary in the chosen art style. Default "pixel16": chunky 16-bit pixel render of the rig.
  function drawFighter(ctx, f, opts, style) {
    style = style ?? (FT.Game && FT.Game.settings && FT.Game.settings.style) ?? "reforged";
    if (style === "reforged" && FT.CharReforged && FT.CanaryAnim) return FT.CharReforged.draw(ctx, f, opts);
    if (style === "yomi" && FT.CharYomi) return FT.CharYomi.draw(ctx, f, opts);
    if (style === "cute" || style === "") return FT.Char.draw(ctx, f, opts);
    if (style === "min" && FT.CharMin) return FT.CharMin.drawOutlined(ctx, f, opts);
    if (style === "pixel" && FT.CharMin) return FT.CharMin.drawPixel(ctx, f, opts, 2);
    return pixelate(ctx, FT.Char.draw, f, opts, opts.px || 3, "chibi" + (opts.uniform ?? f.uniform ?? f.team ?? 0));
  }
  FT.drawFighter = drawFighter;
  FT.Pixel = { pixelate, drawSprite, SPRITE_IDLE, SPRITE_JAB, PALETTES };
})(globalThis);
