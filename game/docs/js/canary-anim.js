/* Canary Reforged animation: hand-authored keyframes, held cels and one-tick smears.
   Simulation stays at 60 Hz; only the visual pose is stepped. Every cel is chosen from simulation
   counters (state frame, move frame data, distance travelled), so hitstop and time stop freeze it
   for free and every client shows the same cel. The contact cel of an attack is pinned to the
   move's real active window [s, s+a) and never shown early.

   Pose fields (art pixels / degrees): y pelvis height, lean torso tilt (+forward), yaw body turn,
   nl/fl near/far leg [hip, knee bend], na/fa near/far arm [shoulder, elbow bend].
   0 deg points straight down; + swings toward the facing direction. Knees bend negative, elbows positive. */
(function (g) {
  "use strict";
  const FT = g.FT;
  const K = (y, lean, nl, fl, na, fa, ex) => Object.assign({ y, lean, nl, fl, na, fa }, ex || {});
  const AIR = { ground: false };
  const swapLR = p => Object.assign({}, p, { nl: p.fl, fl: p.nl, na: p.fa, fa: p.na });
  const withX = (p, ex) => Object.assign({}, p, ex);

  // ------------------------------------------------------------------ keyframe library
  const P = {
    ready: K(19, 3, [12, -18], [-12, -2], [8, 38], [-6, 32]),
    breathe: K(18.6, 4, [12, -19], [-12, -3], [7, 42], [-7, 36]),
    look: K(19, 1, [12, -18], [-12, -2], [10, 34], [-6, 30], { face: "smirk" }),
    crouch: K(11, 16, [72, -125], [-6, -118], [30, 70], [10, 80], { face: "focus" }),
    land: K(13, 14, [52, -100], [-22, -70], [40, 40], [-30, 50]),
    squat: K(12, 12, [60, -112], [-16, -90], [-20, 40], [-30, 50]),
    rise: K(22, -4, [30, -70], [-24, -40], [150, 20], [-20, 60], AIR),
    apex: K(22, 6, [80, -110], [20, -95], [40, 70], [-25, 75], AIR),
    fall: K(22, 2, [24, -30], [-10, -55], [100, 10], [-60, 40], AIR),
    flip1: K(22, 90, [110, -130], [90, -120], [60, 90], [40, 90], AIR),
    flip2: K(22, 180, [110, -130], [90, -120], [60, 90], [40, 90], AIR),
    flip3: K(22, 270, [110, -130], [90, -120], [60, 90], [40, 90], AIR),
    dash: K(16, 30, [62, -40], [-50, -30], [-40, 40], [60, 70], { face: "focus" }),
    dash2: K(17, 26, [20, -80], [-40, -10], [40, 50], [-30, 60], { face: "focus" }),
    airdash: K(22, 48, [30, -60], [-40, -40], [-50, 30], [-70, 20], Object.assign({ face: "focus" }, AIR)),
    slip: K(6,-48,[76,-16],[38,-90],[52,35],[-40,30],{ground:false,fit:true}),
    ledgeHang: K(23,-12,[18,-52],[54,-92],[163,16],[148,26],AIR),
    mantle: K(17,34,[89,-116],[-34,-48],[74,72],[51,91],AIR),
    wallSlide: K(22,-18,[45,-71],[5,-33],[109,29],[71,44],AIR),
    vault: K(18,43,[108,-107],[-39,-45],[24,57],[-28,14],AIR),
    backDash: K(21,-35,[80,-86],[33,-28],[93,17],[61,33],AIR),
    plummet: K(21,17,[8,-10],[-12,-15],[-31,22],[-52,21],AIR),
    brake: K(16, -18, [48, -10], [-28, -40], [-30, 60], [40, 70]),
    turn: K(18.5, 2, [10, -16], [-10, -4], [10, 30], [-8, 30], { yaw: 90 }),
    guard: K(17, 4, [18, -30], [-14, -8], [40, 112], [30, 118], { face: "focus" }),
    guardLow: K(10, 18, [70, -126], [-8, -116], [50, 100], [40, 110], { face: "focus" }),
    guardHit: K(17, -10, [22, -26], [-20, -10], [30, 122], [24, 126], { face: "hurt" }),
    parried: K(18, -16, [24, -20], [-22, -14], [130, 30], [-60, 40], { face: "hurt" }),
    hitHigh: K(18, -20, [20, -24], [-22, -10], [-50, 60], [70, 40], { face: "hurt", tail: [1, 0.5] }),
    hitHold: K(17, -12, [16, -28], [-18, -12], [-30, 50], [40, 50], { face: "hurt" }),
    hitLow: K(16, 30, [30, -40], [-12, -20], [40, 20], [20, 30], { face: "hurt" }),
    hitAir: K(22, -30, [40, -60], [-10, -40], [-80, 30], [110, 20], Object.assign({ face: "hurt", tail: [1, 1] }, AIR)),
    wall: K(22, -40, [50, -40], [10, -60], [-110, 20], [140, 10], Object.assign({ face: "hurt" }, AIR)),
    tumble1: K(20, 60, [100, -120], [70, -110], [140, 40], [90, 60], Object.assign({ face: "hurt" }, AIR)),
    tumble2: K(20, 150, [110, -120], [80, -110], [150, 40], [100, 60], Object.assign({ face: "hurt" }, AIR)),
    tumble3: K(20, 240, [100, -120], [70, -110], [140, 40], [90, 60], Object.assign({ face: "hurt" }, AIR)),
    tumble4: K(20, 330, [100, -120], [70, -110], [140, 40], [90, 60], Object.assign({ face: "hurt" }, AIR)),
    down: K(3.5, -88, [80, -6], [72, -30], [-150, 30], [-120, 60], { face: "hurt", ground: false, flat: true }),
    ko: K(3.5, -90, [84, -4], [76, -10], [-160, 10], [-130, 40], { face: "ko", ground: false, flat: true }),
    sitUp: K(5, -40, [70, -90], [60, -110], [-60, 30], [-40, 40], { face: "hurt", ground: false, flat: true }),
    getup: K(11, 20, [70, -120], [-20, -110], [20, 40], [-20, 40]),
    // tucked ball (knees to chest, arms round the shins), rotated as one shape for rolls
    roll1: null, roll2: null, roll3: null,
    dodgeBack: K(15, -16, [40, -40], [-34, -30], [20, 100], [-40, 80], { face: "focus" }),
    escape: K(22, -10, [30, -20], [-30, -40], [130, 20], [-90, 30], AIR),
    grabReach: K(18, 18, [24, -30], [-20, -6], [82, 8], [74, 18], { face: "focus" }),
    grabWind: K(18.5, -2, [14, -22], [-14, -4], [20, 70], [10, 80], { face: "focus" }),
    grabWhiff: K(18, 10, [20, -26], [-18, -6], [60, 30], [50, 40], { face: "hurt" }),
    hold: K(18, 6, [20, -30], [-18, -8], [70, 40], [60, 50], { face: "smirk" }),
    grabbed: K(18, -18, [16, -20], [-18, -10], [70, 70], [60, 80], { face: "hurt" }),
    climb1: K(19, 0, [60, -100], [-6, -4], [170, 10], [130, 30], { yaw: -90, ground: false }),
    climb2: K(19, 0, [-6, -4], [60, -100], [130, 30], [170, 10], { yaw: -90, ground: false }),
    door: K(18, 14, [24, -30], [-18, -6], [86, 10], [20, 50], { face: "focus" }),
    throwF: K(18, 20, [30, -34], [-26, -6], [80, -10], [96, -6], { face: "focus" }),
    throwUp: K(20, -14, [10, -14], [-16, -10], [168, 4], [150, 20], { face: "focus" }),
    throwDown: K(13, 30, [60, -90], [-20, -60], [40, -4], [30, 10], { face: "focus" })
  };
  const TUCK = K(10, 20, [118, -150], [108, -146], [96, 70], [84, 76], { ground: false, fit: true, face: "focus" });
  const spin = (p, d) => Object.assign({}, p, { lean: p.lean + d, nl: [p.nl[0] + d, p.nl[1]], fl: [p.fl[0] + d, p.fl[1]], na: [p.na[0] + d, p.na[1]], fa: [p.fa[0] + d, p.fa[1]] });
  P.roll1 = spin(TUCK, 60); P.roll2 = spin(TUCK, 140); P.roll3 = spin(TUCK, 235);
  // Running: four authored contacts per half stride, mirrored for the other leg (v1.0.15 forward gait:
  // the planted foot travels backward under the body, the swing foot lifts and reaches forward, arms oppose).
  const RUN = [
    K(18, 12, [34, -14], [-30, -70], [-34, 70], [40, 70]),   // contact: near heel reaches forward
    K(16.5, 14, [14, -24], [-6, -110], [-14, 70], [24, 70]),  // down: weight drops, far knee folds
    K(18, 14, [-6, -18], [42, -96], [10, 70], [0, 70]),       // passing: far knee drives through
    K(19.5, 13, [-30, -16], [56, -60], [36, 70], [-30, 70])  // push-off: near foot behind
  ];
  const RUN_CYCLE = RUN.concat(RUN.map(swapLR));
  const WALK = [
    K(19, 4, [20, -8], [-16, -24], [-14, 30], [14, 30]),
    K(18.5, 4, [8, -16], [-4, -40], [-6, 30], [8, 30]),
    K(19, 4, [-4, -10], [18, -40], [4, 30], [-2, 30]),
    K(19.5, 4, [-16, -10], [22, -14], [14, 30], [-12, 30])
  ];
  const WALK_CYCLE = WALK.concat(WALK.map(swapLR));
  // Back-facing climbing cels. The planted hand and opposite foot descend relative
  // to the torso while the other pair reaches for the next rung. Each cel covers
  // two art pixels of actual ladder travel; descending reads the sequence backwards.
  const CLIMB_CYCLE = Array.from({length:8}, (_, i) => {
    const k=i%4, swap=i>=4;
    const high=38-2*k, reach=30+2*k;
    const footHigh=6-2*k, footReach=-2+2*k;
    return K(17, 0, [0,0], [0,0], [180,0], [180,0], {
      yaw:-90, ground:false, climbGrip: { hands: swap?[reach,high]:[high,reach], feet: swap?[footHigh,footReach]:[footReach,footHigh] },
      tail:[0,0]
    });
  });
  function climbIndex(f,a) {
    if(f.netClimb)return ((Math.floor((f.netTravel||0)/3)%8)+8)%8;
    const ladders=FT.campus.ladders;
    const l=ladders[f.ladder] || ladders.find(l=>Math.abs(f.x-(l.x0+l.x1)/2)<22 && f.y>=l.y0-4 && f.y<=l.y1+5);
    const distance=l ? l.y1-f.y : (a.climb ?? f.sf ?? 0)*3.6;
    return ((Math.floor(distance/3)%8)+8)%8;
  }

  // ------------------------------------------------------------------ attacks
  // a: anticipation cels [pose, weight] sharing the startup ticks before the smear tick.
  // sm: one-tick smear cel (shown on the last startup tick, s-1) with the limb's swept arc.
  // hit: contact cel, exactly on active ticks [s, s+a) and held `hold` extra ticks.
  // ft: follow-through / recovery cels [pose, weight] sharing the remaining recovery ticks.
  const F = { face: "focus" };
  const smear = (limb, from) => ({ smear: [limb, from] });
  const A = {};
  const atk = (name, spec) => { A[name] = spec; };
  // ---- ground lights
  atk("jab", {
    a: [[K(18.5, -3, [16, -22], [-14, -4], [-22, 98], [22, 112], F), 1]],
    sm: K(18.5, 7, [18, -22], [-16, -4], [66, 30], [24, 114], Object.assign(smear("na", [-22, 98]), F)),
    hit: K(18.5, 10, [20, -22], [-18, -4], [92, 0], [26, 116], F), hold: 2,
    ft: [[K(18.5, 6, [18, -22], [-16, -4], [70, 40], [20, 108], F), 1], [K(19, 4, [14, -20], [-13, -3], [30, 60], [6, 60]), 1]]
  });
  atk("cross", {
    a: [[K(18.5, 2, [18, -24], [-16, -6], [40, 100], [-20, 90], Object.assign({ yaw: -10 }, F)), 1]],
    sm: K(18.5, 10, [20, -24], [-20, -6], [30, 110], [60, 40], Object.assign({ yaw: 15 }, smear("fa", [-20, 90]), F)),
    hit: K(18.5, 14, [22, -24], [-24, -4], [20, 118], [92, 0], Object.assign({ yaw: 25 }, F)), hold: 2,
    ft: [[K(18.5, 8, [18, -22], [-18, -4], [30, 100], [60, 50], Object.assign({ yaw: 10 }, F)), 1]]
  });
  atk("closeelbow", {
    a: [[K(18, -2, [20, -26], [-16, -6], [-30, 140], [24, 110], Object.assign({ yaw: -15 }, F)), 1]],
    sm: K(18, 10, [22, -28], [-18, -6], [50, 150], [20, 112], Object.assign({ yaw: 5 }, smear("na", [-30, 140]), F)),
    hit: K(18, 14, [24, -28], [-20, -6], [84, 152], [18, 114], Object.assign({ yaw: 15 }, F)), hold: 2,
    ft: [[K(18.5, 6, [18, -24], [-16, -4], [50, 110], [10, 90], F), 1]]
  });
  atk("snapkick", {
    a: [[K(19, -6, [80, -118], [-6, -2], [-20, 70], [30, 90], F), 1]],
    sm: K(19, -10, [86, -50], [-6, -2], [-26, 70], [36, 88], Object.assign(smear("nl", [80, -118]), F, { point: "n" })),
    hit: K(19.5, -13, [88, -6], [-6, -2], [-30, 70], [40, 86], Object.assign({ point: "n" }, F)), hold: 2,
    ft: [[K(19, -6, [70, -100], [-6, -2], [-10, 60], [20, 70], F), 1], [K(18.5, 2, [24, -30], [-12, -4], [8, 40], [-6, 36]), 1]]
  });
  atk("shin", {
    a: [[K(19, -4, [40, -70], [-10, -4], [-24, 60], [30, 80], F), 1]],
    sm: K(19, -8, [52, -26], [-8, -2], [-26, 60], [34, 80], Object.assign(smear("nl", [40, -70]), F, { point: "n" })),
    hit: K(19, -10, [60, -4], [-8, -2], [-28, 60], [36, 80], Object.assign({ point: "n" }, F)), hold: 2,
    ft: [[K(18.5, -2, [34, -40], [-10, -4], [-6, 50], [16, 60], F), 1]]
  });
  atk("palm", {
    a: [[K(16, 10, [26, -50], [-16, -20], [-10, 120], [10, 80], F), 1]],
    sm: K(18, 2, [16, -30], [-14, -10], [100, 70], [0, 70], Object.assign(smear("na", [-10, 120]), F)),
    hit: K(20, -20, [10, -14], [-20, -8], [112, 6], [-30, 50], F), hold: 2,
    ft: [[K(19, -8, [12, -20], [-14, -6], [96, 30], [-14, 50], F), 1]]
  });
  atk("lowpoke", {
    a: [[K(10, 14, [70, -125], [-10, -118], [40, 60], [10, 70], F), 1]],
    sm: K(9, 12, [78, -50], [-14, -116], [40, 50], [-10, 60], Object.assign(smear("nl", [70, -125]), F, { point: "n" })),
    hit: K(8.5, 10, [84, -4], [-16, -114], [44, 40], [-24, 60], Object.assign({ point: "n" }, F)), hold: 2,
    ft: [[K(10, 14, [74, -110], [-10, -118], [36, 60], [6, 70], F), 1]]
  });
  // ---- ground mediums
  atk("elbow", {
    a: [[K(18.5, -4, [14, -22], [-14, -4], [-30, 140], [20, 100], Object.assign({ yaw: -20 }, F)), 2]],
    sm: K(17, 16, [38, -40], [-30, -6], [40, 150], [10, 104], Object.assign({ yaw: 0 }, smear("na", [-30, 140]), F)),
    hit: K(16.5, 24, [44, -44], [-36, -4], [88, 150], [0, 110], Object.assign({ yaw: 18 }, F)), hold: 3,
    ft: [[K(18, 10, [24, -28], [-22, -6], [70, 120], [10, 90], F), 2], [K(18.5, 4, [16, -22], [-14, -4], [20, 60], [-4, 50]), 1]]
  });
  atk("hopknee", {
    a: [[K(14, 14, [46, -96], [-20, -60], [-30, 50], [-40, 60], F), 2], [K(20, 2, [60, -90], [-18, -30], [10, 60], [-20, 70], Object.assign({}, F, AIR)), 2]],
    sm: K(21, 6, [96, -110], [-10, -40], [40, 40], [-30, 60], Object.assign(smear("nl", [60, -90]), F, AIR)),
    hit: K(21, 12, [122, -142], [-12, -36], [60, 20], [-50, 60], Object.assign({}, F, AIR)), hold: 3,
    ft: [[K(20, 4, [70, -100], [-10, -30], [20, 50], [-20, 60], Object.assign({}, F, AIR)), 1], [K(16, 10, [30, -50], [-16, -20], [10, 40], [-10, 40]), 1]]
  });
  atk("riseelbow", {
    a: [[K(14, 14, [40, -80], [-18, -50], [-20, 150], [10, 90], F), 2]],
    sm: K(18, 4, [20, -36], [-16, -20], [90, 150], [0, 90], Object.assign(smear("na", [-20, 150]), F)),
    hit: K(20.5, -18, [10, -14], [-20, -10], [112, 150], [-24, 70], F), hold: 3,
    ft: [[K(19.5, -6, [10, -16], [-14, -8], [104, 130], [-10, 70], F), 2], [K(19, 2, [12, -18], [-12, -4], [30, 60], [-6, 40]), 1]]
  });
  atk("sweep", {
    a: [[K(10, 20, [70, -125], [-10, -118], [60, 20], [-30, 60], Object.assign({ yaw: -25 }, F)), 2]],
    sm: K(8, 26, [86, -40], [-14, -118], [56, 10], [-40, 60], Object.assign({ yaw: -10 }, smear("nl", [40, -110]), F, { point: "n" })),
    hit: K(7.5, 28, [88, -2], [-16, -118], [54, 6], [-44, 60], Object.assign({ point: "n" }, F)), hold: 3,
    ft: [[K(9, 20, [70, -90], [-14, -118], [50, 20], [-30, 60], F), 2], [K(11, 16, [70, -125], [-8, -118], [30, 60], [10, 70]), 1]]
  });
  atk("driveknee", {
    a: [[K(18, 6, [-20, -40], [8, -10], [70, 40], [60, 50], F), 2]],
    sm: K(19, 4, [70, -110], [-6, -4], [50, 20], [44, 30], Object.assign(smear("nl", [-20, -40]), F)),
    hit: K(19.5, 8, [104, -128], [-6, -2], [40, 10], [34, 20], F), hold: 3,
    ft: [[K(19, 6, [60, -90], [-8, -4], [40, 40], [30, 50], F), 1]]
  });
  atk("risepalm", {
    a: [[K(12, 18, [50, -100], [-16, -70], [-30, 70], [20, 90], F), 2]],
    sm: K(18, 2, [20, -30], [-16, -20], [110, 50], [0, 80], Object.assign(smear("na", [-30, 70]), F)),
    hit: K(22, -20, [6, -8], [-24, -12], [116, 6], [-30, 50], F), hold: 3,
    ft: [[K(21, -10, [6, -10], [-18, -10], [104, 30], [-18, 60], F), 2], [K(19, 0, [12, -18], [-12, -4], [40, 50], [-6, 40]), 1]]
  });
  // ---- heavies: the turning kick is a real hip-driven roundhouse on a planted pivot foot
  atk("roundhouse", {
    a: [[K(18.5, -2, [22, -36], [-14, -4], [-24, 80], [36, 96], Object.assign({ yaw: -30 }, F)), 3],
        [K(20, -10, [96, -124], [-4, -2], [-36, 70], [52, 70], Object.assign({ yaw: -72 }, F)), 4],
        [K(20, -16, [100, -70], [-2, -2], [-56, 60], [50, 60], Object.assign({ yaw: -40 }, F)), 2]],
    sm: K(20, -20, [100, -24], [-2, -2], [-62, 50], [46, 60], Object.assign({ yaw: -18, tailSwing: 0.6 }, smear("nl", [96, -124]), F, { point: "n" })),
    hit: K(20, -22, [100, -3], [-2, -2], [-66, 46], [44, 56], Object.assign({ yaw: -8, point: "n", tailSwing: 0.8 }, F)), hold: 4,
    ft: [[K(19.5, -12, [92, -30], [-2, -4], [-60, 60], [40, 60], Object.assign({ yaw: 70, tailSwing: 1 }, F)), 3],
         [K(18, 0, [40, -90], [-10, -14], [-30, 90], [40, 100], Object.assign({ yaw: 200, tailSwing: 0.6 }, F)), 3],
         [K(18.5, 4, [14, -22], [-14, -4], [10, 40], [-6, 36], Object.assign({ yaw: 360 })), 3]]
  });
  atk("pivothook", {
    a: [[K(17, -10, [30, -40], [-24, -8], [-64, 96], [44, 112], Object.assign({ yaw: -55 }, F)), 3]],
    sm: K(17, 12, [40, -44], [-32, -6], [50, 96], [26, 112], Object.assign({ yaw: 0 }, smear("na", [-64, 96]), F)),
    hit: K(16.5, 22, [44, -46], [-36, -4], [96, 86], [16, 118], Object.assign({ yaw: 40 }, F)), hold: 4,
    ft: [[K(18, 10, [30, -34], [-24, -6], [100, 100], [20, 110], Object.assign({ yaw: 45 }, F)), 2], [K(18.5, 4, [16, -22], [-14, -4], [20, 60], [-4, 50], { yaw: 10 }), 1]]
  });
  atk("thrustkick", {
    a: [[K(19, -6, [94, -130], [-6, -4], [-20, 80], [40, 90], F), 3]],
    sm: K(19.5, -12, [90, -60], [-4, -2], [-30, 70], [50, 80], Object.assign(smear("nl", [94, -130]), F)),
    hit: K(20, -18, [92, -4], [-4, -2], [-36, 60], [56, 70], F), hold: 4,
    ft: [[K(19, -8, [80, -110], [-6, -4], [-20, 70], [36, 80], F), 2], [K(18.5, 4, [24, -30], [-14, -4], [10, 50], [-6, 40]), 1]]
  });
  atk("charge", {
    a: [[K(15, -8, [40, -70], [-20, -50], [-30, 120], [10, 110], Object.assign({ yaw: -30 }, F)), 2], [K(16, 20, [44, -60], [-34, -30], [20, 130], [-10, 110], Object.assign({ yaw: 20 }, F)), 1]],
    sm: K(15, 36, [64, -70], [-48, -8], [50, 120], [-20, 100], Object.assign({ yaw: 10 }, smear("na", [-30, 120]), F)),
    hit: K(14, 44, [70, -72], [-56, -4], [62, 118], [-30, 96], Object.assign({ yaw: 0, tail: [1, 0] }, F)), hold: 3,
    ft: [[K(15, 26, [56, -70], [-40, -14], [40, 100], [-16, 90], F), 2], [K(18, 6, [20, -30], [-16, -6], [10, 50], [-6, 40]), 1]]
  });
  atk("launcher", {
    a: [[K(11, 22, [62, -118], [-20, -84], [-36, 60], [24, 96], F), 3], [K(15, 8, [40, -80], [-18, -50], [40, 80], [10, 90], F), 1]],
    sm: K(19, -4, [16, -24], [-18, -20], [120, 40], [-10, 80], Object.assign(smear("na", [-36, 60]), F)),
    hit: K(22, -22, [6, -6], [-26, -14], [120, 4], [-34, 50], Object.assign({}, F, { tail: [0, 1] })), hold: 4,
    ft: [[K(21, -12, [8, -10], [-20, -14], [108, 30], [-24, 60], F), 2], [K(19, 2, [14, -22], [-12, -4], [40, 50], [-6, 40]), 2]]
  });
  atk("slide", {
    a: [[K(12, 24, [60, -100], [-30, -60], [-30, 40], [40, 60], F), 2]],
    sm: K(7, -30, [80, -20], [50, -90], [-110, 30], [40, 60], Object.assign(smear("nl", [60, -100]), F, { point: "n" })),
    hit: K(6, -50, [86, -4], [56, -90], [-130, 30], [40, 60], Object.assign({ point: "n" }, F)), hold: 3,
    ft: [[K(8, -30, [70, -70], [50, -100], [-100, 40], [30, 60], F), 2], [K(11, 16, [70, -125], [-8, -118], [30, 60], [10, 70]), 1]]
  });
  // ---- air normals
  const AF = Object.assign({}, F, AIR);
  atk("airknee", {
    a: [[K(22, 4, [60, -110], [10, -80], [20, 60], [-20, 70], AF), 1]],
    sm: K(22, 8, [92, -120], [0, -70], [30, 50], [-30, 70], Object.assign(smear("nl", [60, -110]), AF)),
    hit: K(22, 12, [106, -132], [-4, -60], [36, 40], [-36, 70], AF), hold: 2,
    ft: [[K(22, 6, [80, -110], [10, -80], [30, 60], [-20, 70], AF), 1]]
  });
  atk("airup", {
    a: [[K(22, 16, [50, -100], [20, -100], [60, 60], [20, 80], AF), 2]],
    sm: K(22, -14, [130, -40], [40, -100], [20, 40], [-20, 60], Object.assign(smear("nl", [50, -100]), AF, { point: "n", tailSwing: 0.5 })),
    hit: K(22, -30, [166, -6], [40, -100], [-10, 40], [-40, 60], Object.assign({ point: "n", tail: [0, 1] }, AF)), hold: 2,
    ft: [[K(22, -10, [120, -60], [30, -100], [10, 50], [-20, 60], AF), 2], [K(22, 6, [70, -110], [20, -95], [40, 70], [-25, 75], AIR), 1]]
  });
  atk("stomp", {
    a: [[K(23, 4, [80, -120], [30, -100], [60, 40], [20, 60], AF), 1]],
    sm: K(23, 2, [40, -50], [30, -100], [70, 30], [30, 50], Object.assign(smear("nl", [80, -120]), AF, { point: "n" })),
    hit: K(23, 0, [6, -2], [40, -110], [80, 20], [40, 40], Object.assign({ point: "n" }, AF)), hold: 2,
    ft: [[K(22, 4, [40, -60], [30, -100], [50, 40], [10, 60], AF), 1]]
  });
  atk("airkick", {
    a: [[K(22, -2, [84, -124], [20, -90], [-20, 70], [30, 80], AF), 2]],
    sm: K(22, -10, [88, -60], [20, -90], [-26, 60], [36, 80], Object.assign(smear("nl", [84, -124]), AF, { point: "n" })),
    hit: K(22, -14, [90, -4], [24, -96], [-30, 60], [40, 80], Object.assign({ point: "n" }, AF)), hold: 2,
    ft: [[K(22, -6, [80, -100], [20, -90], [-10, 60], [20, 70], AF), 2]]
  });
  atk("divekick", {
    a: [[K(23, -10, [90, -130], [40, -110], [60, 60], [40, 70], AF), 2]],
    sm: K(23, 14, [50, -40], [70, -120], [-20, 40], [-40, 40], Object.assign(smear("nl", [90, -130]), AF, { point: "n" })),
    hit: K(23, 24, [34, -4], [80, -126], [-50, 30], [-60, 30], Object.assign({ point: "n", tail: [1, 1] }, AF)), hold: 0,
    ft: [[K(22, 10, [50, -60], [50, -110], [10, 50], [-20, 60], AF), 1]]
  });
  atk("airround", {
    a: [[K(22, -6, [90, -120], [10, -90], [-30, 70], [50, 70], Object.assign({ yaw: -65 }, AF)), 3], [K(22, -14, [96, -70], [10, -90], [-50, 60], [50, 60], Object.assign({ yaw: -40 }, AF)), 2]],
    sm: K(22, -18, [98, -24], [10, -90], [-60, 50], [46, 60], Object.assign({ yaw: -18, tailSwing: 0.6 }, smear("nl", [90, -120]), AF, { point: "n" })),
    hit: K(22, -20, [100, -3], [12, -90], [-66, 46], [44, 56], Object.assign({ yaw: -8, point: "n", tailSwing: 0.8 }, AF)), hold: 3,
    ft: [[K(22, -8, [80, -40], [10, -80], [-40, 60], [40, 60], Object.assign({ yaw: 80, tailSwing: 1 }, AF)), 2], [K(22, 4, [70, -110], [20, -95], [40, 70], [-25, 75], Object.assign({ yaw: 220 }, AIR)), 2], [K(22, 6, [80, -110], [20, -95], [40, 70], [-25, 75], Object.assign({ yaw: 360 }, AIR)), 1]]
  });
  atk("heeldrop", {
    a: [[K(22, 6, [80, -120], [20, -90], [40, 70], [-20, 70], AF), 3], [K(23, -24, [150, -16], [20, -80], [-30, 60], [50, 60], Object.assign({ point: "n", tail: [0, 1] }, AF)), 4]],
    sm: K(23, 4, [100, -6], [30, -90], [10, 50], [40, 50], Object.assign(smear("nl", [150, -16]), AF, { point: "n" })),
    hit: K(23, 22, [40, -8], [40, -100], [60, 40], [30, 50], Object.assign({ point: "n", tail: [1, -1] }, AF)), hold: 3,
    ft: [[K(22, 12, [30, -40], [30, -90], [40, 60], [10, 60], AF), 2]]
  });
  atk("aircross", {
    a: [[K(22, 4, [50, -90], [10, -80], [40, 100], [-20, 90], Object.assign({ yaw: -10 }, AF)), 1]],
    sm: K(22, 10, [50, -90], [14, -80], [30, 110], [60, 40], Object.assign({ yaw: 15 }, smear("fa", [-20, 90]), AF)),
    hit: K(22, 14, [50, -90], [16, -80], [20, 118], [92, 0], Object.assign({ yaw: 25 }, AF)), hold: 2,
    ft: [[K(22, 8, [60, -100], [14, -84], [30, 90], [50, 50], AF), 1]]
  });
  atk("airsnap", {
    a: [[K(22, -4, [80, -120], [10, -80], [-20, 70], [30, 80], AF), 1]],
    sm: K(22, -14, [110, -50], [10, -80], [-26, 60], [36, 80], Object.assign(smear("nl", [80, -120]), AF, { point: "n" })),
    hit: K(22, -20, [124, -6], [14, -84], [-30, 60], [40, 80], Object.assign({ point: "n" }, AF)), hold: 2,
    ft: [[K(22, -8, [90, -100], [14, -84], [-10, 60], [20, 70], AF), 1]]
  });
  atk("airelbow", {
    a: [[K(22, -4, [60, -100], [10, -80], [-30, 140], [20, 100], Object.assign({ yaw: -20 }, AF)), 2]],
    sm: K(22, 10, [60, -100], [14, -84], [40, 150], [16, 104], Object.assign({ yaw: 0 }, smear("na", [-30, 140]), AF)),
    hit: K(22, 16, [60, -100], [16, -84], [86, 152], [10, 110], Object.assign({ yaw: 12 }, AF)), hold: 2,
    ft: [[K(22, 8, [70, -110], [14, -84], [60, 110], [10, 90], AF), 2]]
  });
  atk("scissorlift", {
    a: [[K(22, 14, [60, -110], [40, -110], [40, 60], [20, 70], AF), 2]],
    sm: K(22, -14, [120, -50], [90, -60], [0, 50], [-20, 60], Object.assign(smear("nl", [60, -110]), AF, { point: "n" })),
    hit: K(22, -28, [154, -6], [110, -20], [-20, 40], [-40, 50], Object.assign({ point: "nf", tail: [0, 1] }, AF)), hold: 3,
    ft: [[K(22, -10, [110, -60], [80, -80], [10, 50], [-20, 60], AF), 2]]
  });
  atk("airbackfist", {
    a: [[K(22, 0, [60, -100], [10, -80], [-40, 120], [30, 100], Object.assign({ yaw: -110 }, AF)), 3]],
    sm: K(22, 6, [60, -100], [14, -84], [60, 60], [20, 100], Object.assign({ yaw: -40, tailSwing: 0.7 }, smear("na", [-40, 120]), AF)),
    hit: K(22, 10, [60, -100], [14, -84], [94, 8], [16, 104], Object.assign({ yaw: -10, tailSwing: 0.9 }, AF)), hold: 3,
    ft: [[K(22, 4, [70, -110], [14, -84], [70, 50], [10, 90], Object.assign({ yaw: 0 }, AF)), 2]]
  });
  atk("axekick", {
    a: [[K(23, -18, [164, -10], [20, -80], [-30, 60], [50, 60], Object.assign({ point: "n", tail: [0, 1] }, AF)), 3]],
    sm: K(23, 6, [96, -6], [30, -90], [10, 50], [40, 50], Object.assign(smear("nl", [164, -10]), AF, { point: "n" })),
    hit: K(23, 24, [36, -8], [40, -100], [60, 40], [30, 50], Object.assign({ point: "n", tail: [1, -1] }, AF)), hold: 3,
    ft: [[K(22, 12, [30, -40], [30, -90], [40, 60], [10, 60], AF), 2]]
  });

  // ------------------------------------------------------------------ specials
  const SP = {
    ledGather: K(17, 10, [24, -40], [-18, -20], [-40, -20], [40, 100], { face: "focus" }),
    ledWind: K(14, 6, [34, -60], [-22, -40], [-70, -6], [30, 100], { face: "focus" }),
    ledSmear: K(17, 6, [22, -36], [-18, -16], [30, -10], [20, 104], Object.assign({ face: "focus" }, { smear: ["na", [-70, -6]] })),
    ledRelease: K(19, 8, [16, -24], [-18, -10], [110, -6], [20, 104], { face: "smirk" }),
    ledFollow: K(19, 6, [14, -22], [-16, -6], [150, 14], [10, 80], { face: "smirk" }),
    tossWind: K(18, -10, [20, -30], [-20, -10], [-60, 100], [30, 90], { face: "focus" }),
    tossLift: K(19, -16, [14, -24], [-22, -12], [-90, 60], [60, 80], { face: "focus" }),
    tossSmear: K(19, 6, [24, -30], [-24, -8], [80, 30], [30, 80], Object.assign({ face: "focus" }, { smear: ["na", [-90, 60]] })),
    tossRelease: K(19, 12, [26, -32], [-26, -6], [118, 10], [20, 70], { face: "smirk" }),
    counterWind: K(17, 8, [18,-30], [-18,-12], [15,85], [-20,105], { face:"focus" }),
    counter: K(18, -6, [14, -26], [-16, -8], [60, 120], [70, 110], { face: "focus" }),
    counterSnap: K(18, -8, [14, -26], [-16, -8], [110, 70], [70, 110], { face: "smirk" }),
    stopLift: K(19, -2, [12, -18], [-12, -4], [80, 80], [30, 70], { face: "focus" }),
    stopSnap: K(19, -4, [12, -18], [-12, -4], [126, 30], [20, 60], { face: "smirk" }),
    stopHold: K(19, -2, [12, -18], [-12, -4], [100, 60], [-4, 40], { face: "smirk" }),
    revGrip: K(18.5, 0, [14, -22], [-12, -4], [60, 90], [44, 90], { face: "focus" }),
    revPull: K(18.5, -4, [14, -22], [-12, -4], [62, 88], [-30, 60], { face: "focus" }),
    revReset: K(18.5, -1, [14, -22], [-12, -4], [60, 90], [20, 80], { face: "focus" }),
    lassoWind: K(18, -8, [18, -26], [-16, -8], [-40, 150], [20, 80], { face: "focus" }),
    lassoThrow: K(19, 4, [14, -20], [-16, -8], [140, 10], [10, 70], { face: "focus" }),
    lassoHold: K(19, 0, [14, -20], [-16, -8], [150, 6], [10, 70], { face: "focus" }),
    reel: K(20, -4, [40, -70], [-10, -50], [170, 20], [150, 30], Object.assign({ face: "focus" }, AIR))
  };

  // ------------------------------------------------------------------ cel selection
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Split `ticks` between weighted cels; returns the cel for local tick t.
  function share(list, ticks, t) {
    const tot = list.reduce((s, c) => s + c[1], 0); let acc = 0;
    for (let i = 0; i < list.length; i++) { acc += list[i][1] / tot * ticks; if (t < Math.round(acc) || i === list.length - 1) return { pose: list[i][0], i }; }
    return { pose: list[list.length - 1][0], i: list.length - 1 };
  }
  // The cel of an attack at state frame sf. Contact shows exactly on active ticks [s, s+a).
  function attackCel(spec, m, sf) {
    const smTick = m.s >= 2 ? m.s - 1 : -1;
    if (sf < m.s) {
      if (sf === smTick && spec.sm) return { pose: spec.sm, phase: "smear", name: "smear" };
      const n = smTick >= 0 ? smTick : m.s; const c = share(spec.a, Math.max(1, n), sf);
      return { pose: c.pose, phase: "anticipation", name: "anticipation " + (c.i + 1) };
    }
    if (sf < m.s + m.a) return { pose: spec.hit, phase: "contact", name: "contact" };
    const hold = Math.min(spec.hold || 0, Math.floor(m.r / 2));
    const t = sf - m.s - m.a;
    if (t < hold) return { pose: spec.hit, phase: "hold", name: "contact hold" };
    const c = share(spec.ft, Math.max(1, m.r - hold), t - hold);
    return { pose: c.pose, phase: "recovery", name: "recovery " + (c.i + 1) };
  }
  const anyHeld = (list, t, hold) => list[Math.floor(t / hold) % list.length];

  function celFor(f, o) {
    o = o || {};
    const a = o.anim || {}, sf = f.sf || 0, prof = FT.fighters[f.char || "canary"] || FT.fighters.canary, S = prof.specials;
    const tick = Math.floor((o.t || 0) * 60);
    const speed = Math.abs(f.vx || 0);
    switch (f.state) {
      case "attack": {
        const m = prof.moves[f.move];
        if (f.chain?.includes("throwbanner")) return {pose:f.chain[1]==="up"?P.throwUp:f.chain[1]==="down"?P.throwDown:P.throwF,name:"throw banner",phase:"throw"};
        // grab throws share 5M's frame with a chain tag
        if (f.move === "5M" && f.chain && f.chain.includes("throw")) {
          const dir = a.throwDir || "forward";
          return { pose: dir === "up" ? P.throwUp : dir === "down" ? P.throwDown : P.throwF, phase: "throw", name: "throw " + dir };
        }
        if (f.move === "5L" && f.chain && f.chain.includes("throwprop")) return { pose: P.throwF, phase: "throw", name: "throw object" };
        const spec = m && A[m.anim];
        if (spec) { const c = attackCel(spec, m, sf); return Object.assign({ move: f.move }, c); }
        return { pose: P.ready, phase: "fallback", name: "ready" };
      }
      case "stand": {
        if (f.grounded && speed > 0.6) {
          if((f.vx*(f.face||1)<0 || (a.accel||0)*Math.sign(f.vx)<-.4) && speed>2) return { pose: P.brake, name: "brake" };
          const dist = a.dist ?? sf * speed;
          if (FT.Carry && o.world && FT.Carry.gaitFor(f, o.world) === "walk") { const i = Math.floor(((dist / 70) % 1 + 1) % 1 * 8); return { pose: WALK_CYCLE[i], name: "carry walk " + i }; }
          if (speed < 3.2) { const i = Math.floor(((dist / 84) % 1 + 1) % 1 * 8); return { pose: WALK_CYCLE[i], name: "walk " + i }; }
          const i = Math.floor(((dist / 112) % 1 + 1) % 1 * 8);
          const pose=RUN_CYCLE[i];
          if((a.accel||0)*Math.sign(f.vx)>.3)return {pose:{...pose,lean:pose.lean+7},name:"accelerate "+i};
          return {pose,name:"run "+i};
        }
        if (a.turnT > 0) return { pose: P.turn, name: "turn" };
        const i = Math.floor(tick / 40) % 4;
        return { pose: i === 3 && (Math.floor(tick / 160) % 3 === 2) ? P.look : i % 2 ? P.breathe : P.ready, name: "idle" };
      }
      case "squat": return { pose: P.squat, name: "jump squat" };
      case "crouch": return { pose: P.crouch, name: "crouch" };
      case "land": return { pose: f.landSpeed<8?P.squat:sf < Math.max(2, (f.lag || 4) - 2) ? P.land : P.crouch, name: "land" };
      case "air": {
        if(f.wallLock>7 && f.wallSpent)return {pose:P.vault,name:"wall kick"};
        if(f.fastFall)return {pose:P.plummet,name:"fast fall"};
        if (a.flipT > 0) { const k = Math.min(3, Math.floor((14 - a.flipT) / 3.5)); return { pose: [P.flip1, P.flip2, P.flip3, P.apex][k], name: "air jump flip" }; }
        const v = f.vy || 0;
        return { pose: v < -6 ? P.rise : v < 2.5 ? P.apex : P.fall, name: v < -6 ? "rise" : v < 2.5 ? "apex" : "fall" };
      }
      case "dash": return { pose: sf < 3 ? P.dash : (Math.floor(sf / 4) % 2 ? P.dash2 : P.dash), name: "dash" };
      case "airdash": return {pose:f.backDash?P.backDash:P.airdash,name:f.backDash?"air backdash":"air dash"};
      case "slide": return {pose:P.slip,name:"floor slide"};
      case "vault": return {pose:sf<5?P.vault:P.apex,name:"vault"};
      case "ledge": return {pose:P.ledgeHang,name:"ledge hang"};
      case "mantle": return {pose:sf<5?P.ledgeHang:P.mantle,name:"ledge climb"};
      case "wallslide": return {pose:P.wallSlide,name:"wall slide"};
      case "landroll": return {pose:[P.land,P.roll1,P.roll2,P.roll3][Math.min(3,Math.floor(sf/3))],name:"landing roll"};
      case "dodge": return f.roll ? { pose: [P.roll1, P.roll2, P.roll3, P.crouch][clamp(Math.floor(sf / 5), 0, 3)], name: "roll" } : { pose: sf < 18 ? P.dodgeBack : P.crouch, name: "dodge" };
      case "adodge": case "recover": return { pose: [P.flip1, P.flip2, P.flip3, P.apex][Math.floor(sf / 4) % 4], name: "air dodge" };
      case "guard": return { pose: f.crouch ? P.guardLow : P.guard, name: f.crouch ? "guard low" : "guard high" };
      case "gstun": return { pose: sf < Math.max(3, (f.hs || 8) / 2) ? (f.crouch ? P.guardLow : P.guardHit) : (f.crouch ? P.guardLow : P.guard), name: "block stun" };
      case "parried": case "clash": return { pose: P.parried, name: "stagger" };
      case "hit": {
        if (a.wallPose > 0) return { pose: P.wall, name: "wall splat" };
        if (!f.grounded) return { pose: P.hitAir, name: "air hit" };
        const low = f.hitLow || (f.lastHitY !== undefined && f.lastHitY > -30);
        return { pose: sf < Math.max(4, (f.hs || 14) * 0.45) ? (low ? P.hitLow : P.hitHigh) : P.hitHold, name: "hit" };
      }
      case "tumble": return a.wallPose > 0 ? { pose: P.wall, name: "wall bounce" } : { pose: [P.tumble1, P.tumble2, P.tumble3, P.tumble4][Math.floor(sf / 4) % 4], name: "tumble" };
      case "down": return { pose: P.down, name: "down" };
      case "ko": case "dead": return { pose: P.ko, name: "KO" };
      case "getup": return f.roll ? { pose: [P.roll1, P.roll2, P.roll3, P.crouch][clamp(Math.floor(sf / 5), 0, 3)], name: "getup roll" } : { pose: sf < 8 ? P.sitUp : sf < 14 ? P.getup : P.crouch, name: "getup" };
      case "escape": return { pose: P.escape, name: "escape" };
      case "grab": return { pose: sf < 4 ? P.grabWind : sf <= 7 ? P.grabReach : P.grabWhiff, name: "grab" };
      case "hold": return { pose: P.hold, name: "hold" };
      case "grabbed": return { pose: P.grabbed, name: "grabbed" };
      case "carried": return { pose: P.apex, name: "carried", rider: true };
      case "climb": { const i=climbIndex(f,a); return { pose:CLIMB_CYCLE[i], name:"climb " + (i+1) }; }
      case "door": return { pose: P.door, name: "door" };
      case "led": {
        const s = S.led.s;
        if (sf < s - 3) return { pose: SP.ledGather, name: "gather LEDs", phase: "anticipation" };
        if (sf < s - 1) return { pose: SP.ledWind, name: "underhand windup", phase: "anticipation" };
        if (sf === s - 1) return { pose: SP.ledSmear, name: "smear", phase: "smear" };
        if (sf < s + 5) return { pose: SP.ledRelease, name: "release", phase: "contact" };
        return { pose: SP.ledFollow, name: "follow-through", phase: "recovery" };
      }
      case "toss": {
        const s = S.trombone.s;
        if (sf < s - 6) return { pose: SP.tossWind, name: "trombone windup", phase: "anticipation" };
        if (sf < s - 1) return { pose: SP.tossLift, name: "trombone lift", phase: "anticipation" };
        if (sf === s - 1) return { pose: SP.tossSmear, name: "smear", phase: "smear" };
        if (sf < s + 6) return { pose: SP.tossRelease, name: "release", phase: "contact" };
        return { pose: P.ready, name: "settle", phase: "recovery" };
      }
      case "counter": {
        const c = S.counter;
        if (f.counterHit || a.counterFlash > 0) return { pose: SP.counterSnap, name: "counter success" };
        if (sf < c.s) return { pose: SP.counterWind, name: "counter anticipation", phase: "anticipation" };
        if (sf < c.s + c.w) return { pose: SP.counter, name: "counter window", phase: "contact" };
        return { pose: sf < c.s + c.w + 8 ? SP.counter : P.ready, name: "counter recovery", phase: "recovery" };
      }
      case "stopcast": return { pose: sf < 2 ? SP.stopLift : SP.stopSnap, name: sf < 2 ? "watch raise" : "snap", phase: sf < 2 ? "anticipation" : "contact" };
      case "stopwind": {
        if (f.stopCharge === undefined) return { pose: sf < prof.stop.wind - 3 ? SP.stopLift : SP.stopSnap, name: "watch" };
        const speedK = 1 + f.stopCharge / prof.stop.frames, ph = Math.floor((sf * speedK) % 18);
        let pose = ph < 7 ? SP.revGrip : ph < 11 ? SP.revPull : SP.revReset;
        if (f.grounded && speed > 0.4) { const i = Math.floor((((a.dist ?? sf) / 84) % 1 + 1) % 1 * 8), w = WALK_CYCLE[i]; pose = Object.assign({}, pose, { nl: w.nl, fl: w.fl, y: w.y }); }
        return { pose, name: ph < 7 ? "rev grip" : ph < 11 ? "rev pull" : "rev reset", watch: true, cord: ph >= 7 && ph < 11 };
      }
      case "netted": return {pose:K(16, -5, [30,-65], [-22,-30], [24,85], [22,90], {face:"hurt",ground:f.grounded}),name:"tangled"};
      case "lasso": {
        const L = f.lasso;
        if(!L) { const n=S.net; return {pose:sf<n.s?K(17, -8, [15,-28], [-12,-10], [55,105], [35,115], {face:"focus"}):sf<n.s+4?K(19,-9,[12,-22],[-14,-8],[145,15],[138,24],{face:"focus"}):P.ready,name:sf<n.s?"net bundle":sf<n.s+4?"net unfold":"net recovery"}; }
        if (L && L.phase === "reel") return { pose: SP.reel, name: "reel" };
        if (sf < S.lasso.s - 1) return { pose: SP.lassoWind, name: "lasso windup", phase: "anticipation" };
        if (sf < S.lasso.s + 2) return { pose: SP.lassoThrow, name: "lasso throw", phase: "contact" };
        return { pose: SP.lassoHold, name: "lasso line" };
      }
    }
    return { pose: P.ready, name: "ready" };
  }

  // Final pose: cel + secondary hair motion + expression + carry/IK hooks.
  function pose(f, o) {
    o = o || {};
    const a = o.anim || {};
    const cel = celFor(f, o);
    let p = Object.assign({}, cel.pose);
    if (["stopwind", "stopcast"].includes(f.state) || cel.watch) p.watch = true;
    if (cel.cord) p.cord = true;
    if (o.blink && !p.face) p.face = "hurt";
    // hair: velocity spring from the renderer, quantised so the tails also step.
    const q = v => Math.round(v * 2) / 2;
    if (!p.tail) p.tail = [q(Math.max(-1, Math.min(1, (a.hairX || 0) * (f.face || 1) * 0.35))), q(Math.max(-1, Math.min(1, -(a.hairY || 0))))];
    if (FT.Carry && (f.carry || f.banner >= 0) && o.world) p = FT.Carry.applyPose(p, f, o.world, cel);
    if (FT.Carry && f.state === "carried" && o.world) p = FT.Carry.riderPose(p, f, o.world);
    if (FT.Carry && f.state === "hold" && o.world) p = FT.Carry.holdReach(p, f, o.world);
    return p;
  }
  // Coverage manifest: every fighter state and move id that has authored cels.
  const STATES = ["stand", "squat", "crouch", "land", "air", "dash", "airdash", "dodge", "adodge", "recover", "guard", "gstun", "parried", "clash", "hit", "tumble", "down", "ko", "dead", "getup", "escape", "grab", "hold", "grabbed", "carried", "climb", "door", "led", "toss", "counter", "stopcast", "stopwind", "lasso", "netted","attack","slide","vault","wallslide","ledge","mantle","landroll"];
  FT.CanaryAnim = { pose, celFor, attackCel, P, SP, A, RUN_CYCLE, WALK_CYCLE, CLIMB_CYCLE, STATES, K };
})(globalThis);
