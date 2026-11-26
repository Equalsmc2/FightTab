(function (global) {
  "use strict";
  const rules = {
    tickRate: 60, width: 640, height: 360, stocks: 3, matchTicks: 60 * 300,
    blast: { left: -38, right: 678, top: -76, bottom: 374 },
    platforms: [
      { x: 110, y: 252, w: 420, depth: 18, solid: true },
      { x: 162, y: 196, w: 104, depth: 5 },
      { x: 374, y: 196, w: 104, depth: 5 },
      { x: 272, y: 145, w: 96, depth: 5 }
    ],
    starts: [204, 436, 272, 368],
    physics: { run: 2.8, air: 2.48, accel: 0.56, airAccel: 0.19, friction: 0.65,
      gravity: 0.25, fall: 5.9, fastFall: 8.2, jump: -6.45, doubleJump: -5.85,
      coyote: 5, buffer: 6, halfWidth: 7, bodyHeight: 27 },
    // Local attack rectangles are relative to the fighter's feet, facing right.
    // Launch vectors are mirrored with facing. Negative Y launches upward.
    moves: {
      jab:       { startup: 3, active: 3, recovery: 8,  damage: 5,  base: 2.1, growth: .033, vector: [.95,-.32], box: [4,-23,21,12], hitlag: 3 },
      upLight:   { startup: 4, active: 4, recovery: 10, damage: 6,  base: 2.5, growth: .041, vector: [.28,-.97], box: [-8,-41,25,23], hitlag: 3 },
      downLight: { startup: 4, active: 4, recovery: 9,  damage: 6,  base: 2.5, growth: .041, vector: [.78,-.64], box: [1,-10,28,10], hitlag: 3 },
      aerial:    { startup: 4, active: 5, recovery: 10, damage: 7,  base: 2.7, growth: .045, vector: [.82,-.60], box: [-3,-24,29,18], hitlag: 3 },
      smash:     { startup: 11,active: 4, recovery: 19, damage: 14, base: 3.8, growth: .075, vector: [.90,-.45], box: [1,-29,34,26], hitlag: 6 },
      upSmash:   { startup: 9, active: 6, recovery: 20, damage: 12, base: 3.8, growth: .075, vector: [.18,-.99], box: [-13,-49,33,38], hitlag: 5 },
      sweep:     { startup: 9, active: 5, recovery: 17, damage: 10, base: 3.3, growth: .062, vector: [.96,-.32], box: [-13,-12,46,13], hitlag: 4 },
      spike:     { startup: 8, active: 7, recovery: 17, damage: 12, base: 3.4, growth: .064, vector: [.25,.98], box: [-11,-7,24,26], hitlag: 5 },
      burst:     { startup: 8, active: 7, recovery: 22, damage: 10, base: 3.6, growth: .060, vector: [.89,-.48], box: [0,-25,30,22], hitlag: 4 },
      rise:      { startup: 4, active: 9, recovery: 20, damage: 8,  base: 3.4, growth: .054, vector: [.37,-.93], box: [-10,-43,28,32], hitlag: 4 }
    }
  };
  global.FT_RULES = rules;
  if (typeof module !== "undefined") module.exports = rules;
})(globalThis);
