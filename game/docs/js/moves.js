/* Fighter data. Frames are 60 fps simulation ticks.
   Hitbox x is measured forward from the body centre (mirrored by facing);
   y is measured from the feet (negative = up). kb = [forward, vertical] px/frame.
   guard: "mid" (any guard), "low" (crouch guard), "high" (standing/air guard). */
(function (g) {
  "use strict";
  const FT = g.FT;
  const hb = (f0, f1, x0, y0, x1, y1, o) => Object.assign({ f0, f1, x0, y0, x1, y1 }, o);
  const canaryMoves = {
    // ---------------- ground normals ----------------
    "5L": { name: "Jab", s: 4, a: 3, r: 8, lvl: 1, anim: "jab",
      hit: [hb(4, 6, 10, -54, 48, -36, { dmg: 3, hs: 13, bs: 9, kb: [2.6, 0] })] },
    "6L": { name: "Shin Kick", s: 6, a: 3, r: 11, lvl: 1, anim: "shin", guard: "low",
      hit: [hb(6, 8, 10, -26, 56, -6, { dmg: 4, hs: 14, bs: 10, kb: [3, 0], guard: "low" })] },
    "8L": { name: "Palm Up", s: 5, a: 4, r: 10, lvl: 1, anim: "palm",
      hit: [hb(5, 8, -6, -100, 36, -56, { dmg: 3, hs: 14, bs: 9, kb: [1, -4.5] })] },
    "2L": { name: "Low Poke", s: 5, a: 3, r: 9, lvl: 1, anim: "lowpoke", crouch: true,
      hit: [hb(5, 7, 8, -18, 50, 0, { dmg: 3, hs: 12, bs: 9, kb: [2.4, 0], guard: "low" })] },
    "5M": { name: "Elbow Step", s: 8, a: 4, r: 14, lvl: 2, anim: "elbow", motion: [[0, 8, 3.2]],
      hit: [hb(8, 11, 12, -60, 58, -32, { dmg: 6, hs: 17, bs: 12, kb: [4.2, -1] })] },
    "6M": { name: "Hop Knee", s: 15, a: 5, r: 14, lvl: 2, anim: "hopknee", motion: [[2, 14, 3.4]], hop: -3.6,
      hit: [hb(15, 19, 8, -62, 50, -28, { dmg: 7, hs: 18, bs: 12, kb: [4, -2.5], guard: "high" })] },
    "8M": { name: "Rising Elbow", s: 7, a: 5, r: 16, lvl: 2, anim: "riseelbow",
      hit: [hb(7, 11, 2, -108, 44, -50, { dmg: 6, hs: 19, bs: 12, kb: [1.4, -7.5] })] },
    "2M": { name: "Trip Sweep", s: 9, a: 4, r: 16, lvl: 2, anim: "sweep", crouch: true,
      hit: [hb(9, 12, 6, -16, 66, 0, { dmg: 6, hs: 22, bs: 13, kb: [2, -4.6], guard: "low", trip: true })] },
    "5H": { name: "Turning Kick", s: 12, a: 4, r: 20, lvl: 3, anim: "roundhouse",
      hit: [hb(12, 15, 16, -64, 74, -30, { dmg: 10, hs: 22, bs: 16, kb: [8.2, -2.6], wallbounce: true })] },
    "6H": { name: "Shoulder Charge", s: 13, a: 7, r: 22, lvl: 3, anim: "charge", motion: [[8, 20, 7.4]],
      hit: [hb(13, 19, 6, -68, 48, -18, { dmg: 11, hs: 24, bs: 16, kb: [11.5, -1.4], wallbounce: true, slam: true })] },
    "8H": { name: "Launcher", s: 10, a: 5, r: 22, lvl: 3, anim: "launcher", jumpCancel: true,
      hit: [hb(10, 14, -2, -126, 44, -40, { dmg: 9, hs: 32, bs: 16, kb: [0.8, -15.5], launch: true })] },
    "2H": { name: "Floor Slide", s: 10, a: 10, r: 18, lvl: 3, anim: "slide", crouch: true, motion: [[8, 20, 8.5]],
      hit: [hb(10, 19, 4, -20, 58, 0, { dmg: 9, hs: 24, bs: 15, kb: [5, -3.6], guard: "low", knockdown: true })] },
    // ---------------- air normals ----------------
    "jL": { name: "Air Knee", s: 4, a: 6, r: 8, lvl: 1, air: true, land: 5, anim: "airknee",
      hit: [hb(4, 9, 4, -56, 40, -24, { dmg: 3, hs: 14, bs: 9, kb: [2.6, -1.6] })] },
    "j8L": { name: "Flip Tap", s: 5, a: 4, r: 10, lvl: 1, air: true, land: 5, anim: "airup",
      hit: [hb(5, 8, -14, -108, 32, -62, { dmg: 3, hs: 14, bs: 9, kb: [1, -4.6] })] },
    "j2L": { name: "Toe Stomp", s: 6, a: 4, r: 10, lvl: 1, air: true, land: 6, anim: "stomp",
      hit: [hb(6, 9, -12, -14, 22, 14, { dmg: 4, hs: 14, bs: 10, kb: [1, 3.6], guard: "high" })] },
    "jM": { name: "Air Kick", s: 7, a: 5, r: 12, lvl: 2, air: true, land: 8, anim: "airkick",
      hit: [hb(7, 11, 10, -50, 62, -22, { dmg: 6, hs: 18, bs: 12, kb: [5, -2.2] })] },
    "j8M": { name: "Scissor Flip", s: 7, a: 6, r: 14, lvl: 2, air: true, land: 8, anim: "airup",
      hit: [hb(7, 12, -16, -114, 42, -58, { dmg: 6, hs: 18, bs: 12, kb: [1.6, -8.2] })] },
    "j2M": { name: "Dive Kick", s: 8, a: 14, r: 10, lvl: 2, air: true, land: 10, anim: "divekick", dive: [5.5, 8.5],
      hit: [hb(8, 21, 2, -18, 38, 14, { dmg: 6, hs: 17, bs: 12, kb: [4, -3.2], guard: "high" })] },
    "jH": { name: "Air Roundhouse", s: 10, a: 5, r: 18, lvl: 3, air: true, land: 12, anim: "airround",
      hit: [hb(10, 14, 8, -58, 72, -18, { dmg: 9, hs: 22, bs: 15, kb: [8.4, -3], wallbounce: true, slam: true })] },
    "j8H": { name: "Overhead Flip", s: 9, a: 6, r: 18, lvl: 3, air: true, land: 12, anim: "airup",
      hit: [hb(9, 14, -18, -124, 44, -60, { dmg: 8, hs: 26, bs: 15, kb: [2, -11.5], launch: true })] },
    "j2H": { name: "Heel Drop", s: 13, a: 5, r: 20, lvl: 3, air: true, land: 14, anim: "heeldrop",
      hit: [hb(13, 17, -4, -26, 46, 18, { dmg: 10, hs: 26, bs: 16, kb: [1.6, 12.5], meteor: true, groundbounce: true, guard: "high" })] }
  };
  // Chain order: lower strength into higher strength on hit (or block), once each.
  const profile = {
    id: "canary", name: "Canary", hp: 100, w: 28, h: 72, crouchH: 48, mass: 15,
    run: 6.3, accel: 1.0, brake: 1.2, airMax: 5.2, airAccel: 0.46, gravity: 0.68, fall: 10.5, fastFall: 15,
    jump: -13.4, shortHop: -9.2, airJump: -12, airJumps: 1, jumpSquat: 3,
    dash: { frames: 14, speed: 9.6 }, airDash: { frames: 13, speed: 9.2 },
    dodge: { frames: 24, inv: [3, 16] },
    moves: canaryMoves,
    specials: {
      // Down: counter stance. Window frames [s, s+w).
      counter: { s: 3, w: 15, r: 24, cd: 150, mini: 21 },
      // Side: LED scatter. Pieces spawn at frame s.
      led: { s: 9, r: 18, cd: 66, pieces: 6, dmg: 2, perTarget: 3, stunPieces: 2, life: [38, 52] },
      // Neutral: trombone toss with second-press slide extension.
      trombone: { s: 14, r: 16, vx: 7.2, vy: -6.2, dmg: 9, slideDmg: 11, slideWindow: 42, recall: 360 },
      // Up: wire lasso.
      lasso: { s: 6, range: 250, speed: 24, reel: 12.5, maxReel: 44, whip: 3, r: 14 }
    },
    stop: { wind: 10, frames: 150, recharge: 720, minCancel: 15, refund: 0.5, personal: 6, roomCooldown: 45 }
  };
  FT.fighters = { canary: profile };
  FT.moveIds = Object.keys(canaryMoves);
})(globalThis);
