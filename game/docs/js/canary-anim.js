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
    actingReady: K(17, -13, [34, -48], [-25, -12], [-48, 100], [54, 112], { face: "smirk", yaw: -16, hd: [0, -1] }),
    actingBreathe: K(17, -11, [34, -48], [-25, -12], [-45, 102], [51, 115], { face: "smirk", yaw: -16, hd: [0, -1] }),
    breathe: K(18.6, 4, [12, -19], [-12, -3], [7, 42], [-7, 36]),
    look: K(19, 1, [12, -18], [-12, -2], [10, 34], [-6, 30], { face: "smirk" }),
    actingLook: K(17, -15, [34, -48], [-25, -12], [-48, 102], [78, 92], { face: "smirk", yaw: -14 }),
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
  // Eight authored reach/pull/step silhouettes. Distances, not elapsed time,
  // drive the cycle, so pausing or reversing does not restart the animation.
  // Relative grip height falls by one rung as the body rises; the free pair
  // travels in a shallow arc toward the next rung. Knee direction is solved in 3D.
  // Longer, relaxed reach cycle. Half-stride covers 18 world units (12 art
  // pixels), instead of 12 world units. Travel speed is NOT changed.
  const CLIMB_STEP=18, NET_STEP=24;
  function climbKey(phase, swap, rope=false) {
    const u=Math.max(0,Math.min(1,phase)), ease=u*u*(3-2*u), arc=Math.sin(Math.PI*u);
    const pair=(x,y)=>swap?[y,x]:[x,y];
    const handLow=27.8, handHigh=39.8, footLow=2.5, footHigh=14.5;
    const hands=pair(handHigh-12*u,handLow+12*ease), feet=pair(footLow+12*ease,footHigh-12*u);
    // Keep hands outside the crown on a ladder and point the knee towards the
    // surface. High feet reach further into the plane to avoid a folded shin.
    const hz=pair(rope?1.1:6.9,rope?1.1:6.9), fz=pair(rope?1.35:3.4,rope?1.35:3.4);
    const hx=pair(6.0,6.0-1.3*arc), fx=feet.map((y,i)=>3.8+Math.max(0,y-5)*.34+(i===(swap?1:0)?-.45*arc:0));
    return K(20.4+.25*arc,4+1.5*arc,[12,-28],[12,-28],[150,20],[150,20],{
      yaw:-86,ground:false,climbGrip:{hands,feet,hz,fz,hx,fx},tail:[0,0]
    });
  }
  const CLIMB_CYCLE = Array.from({length:8},(_,i)=>climbKey((i%4)/4,i>=4));
  // The net is a plane, not a ladder. Reach along the actual travel vector
  // (including diagonals); opposite hand/foot pairs take turns carrying weight.
  // Targets are in local screen coordinates, projected from the depth axis.
  function netClimbKey(u, swap, dx, dy) {
    const phase=Math.max(0,Math.min(1,u)), e=phase*phase*(3-2*phase), arc=Math.sin(Math.PI*phase);
    const pair=(x,y)=>swap?[y,x]:[x,y];
    const support=3.0-6*phase, reach=-3.0+6*e;
    const handDelta=pair(support,reach), footDelta=pair(reach,support);
    const hands=handDelta.map(d=>35.1+dy*(2.6+d));
    const feet=footDelta.map((d,i)=>5.5+dy*(1.8+d)+(i===(swap?1:0)?1.8*arc:0));
    const hz=handDelta.map((d,i)=>6.7+(i===0?1:-1)*dx*(2.2+d));
    const fz=footDelta.map((d,i)=>4.7+(i===0?1:-1)*dx*(1.7+d*.8));
    const hx=pair(5.7,5.7-1.3*arc),fx=pair(4.4-.7*arc,4.4);
    return K(20.5+.2*arc,3.5,[12,-28],[12,-28],[150,20],[150,20],{
      yaw:-90+dx*11,ground:false,climbGrip:{hands,feet,hz,fz,hx,fx},tail:[0,0]
    });
  }
  function climbIndex(f,a,world) {
    if(f.netClimb)return ((Math.floor((f.netTravel||0)/(NET_STEP/4))%8)+8)%8;
    const ladders=world && world.climbs ? world.climbs : FT.campus.ladders;
    const l=ladders[f.ladder] || ladders.find(l=>Math.abs(f.x-(l.x0+l.x1)/2)<22 && f.y>=l.y0-4 && f.y<=l.y1+5);
    const distance=l ? l.y1-f.y : (a.climb ?? f.sf ?? 0)*3.6;
    return ((Math.floor((distance-6)/(CLIMB_STEP/4))%8)+8)%8;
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
    sm: K(19.5, 5, [75, -125], [-12, -40], [-32, 65], [40, 96], Object.assign(smear("nl", [60, -90]), F, AIR)),
    hit: K(19, 8, [78, -135], [-14, -38], [-42, 60], [36, 103], Object.assign({}, F, AIR)), hold: 3,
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


  // Presentation-only directional variants. Move frame data and hitboxes stay untouched.
  atk("flipTap", {
    a: [[K(21, 18, [72,-128], [14,-70], [40,70], [-18,42], AF),1]],
    sm: K(22,-10,[130,-70],[18,-76],[-24,60],[40,88],Object.assign(smear("nl",[72,-128]),AF,{point:"n"})),
    hit: K(22,-14,[145,-22],[8,-66],[-36,44],[46,98],Object.assign({point:"n"},AF)),hold:1,
    ft: [[K(22,5,[76,-118],[20,-88],[16,64],[-26,54],AF),1],[P.apex,1]]
  });
  atk("scissorFlip", {
    a: [[K(21,24,[88,-132],[75,-126],[65,50],[42,66],AF),2]],
    sm: K(22,-20,[132,-36],[-12,-50],[-60,30],[54,50],Object.assign(smear("nl",[88,-132]),AF,{point:"n"})),
    hit: K(22,-30,[155,-8],[-38,-10],[-72,26],[63,48],Object.assign({point:"n",tail:[0,1]},AF)),hold:2,
    ft: [[K(22,-12,[86,-90],[112,-105],[52,64],[-30,46],AF),2],[P.apex,1]]
  });
  atk("overheadFlip", {
    a: [[K(20,34,[110,-145],[94,-132],[68,88],[58,96],AF),2],[K(22,-65,[110,-118],[44,-76],[-50,70],[30,90],AF),2]],
    sm: K(22,-55,[147,-25],[50,-90],[-65,50],[48,68],Object.assign(smear("nl",[110,-118]),AF,{point:"n"})),
    hit: K(22,-63,[164,-8],[57,-108],[-75,42],[64,50],Object.assign({point:"n",tail:[0,1]},AF)),hold:3,
    ft: [[K(22,-125,[108,-126],[91,-128],[120,68],[97,76],AF),2],[K(22,-230,[105,-135],[84,-121],[90,84],[65,80],AF),2],[P.apex,1]]
  });
  const DIRECTIONAL_ACTING = {j8L:"flipTap",j8M:"scissorFlip",j8H:"overheadFlip"};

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
    stopLift: K(18.8, -7, [17,-24], [-10,-4], [40,116], [-10,32], { face: "focus", yaw: -6 }),
    stopSnap: K(18.8, -9, [17,-24], [-10,-4], [112,20], [-8,20], { face: "smirk", yaw: -6 }),
    stopHold: K(18.8, -7, [17,-24], [-10,-4], [12,35], [30,98], { face: "smirk", yaw: -8 }),
    revGrip: K(18.5, 0, [14, -22], [-12, -4], [60, 90], [44, 90], { face: "focus" }),
    revPull: K(18.5, -4, [14, -22], [-12, -4], [62, 88], [-30, 60], { face: "focus" }),
    revReset: K(18.5, -1, [14, -22], [-12, -4], [60, 90], [20, 80], { face: "focus" }),
  };

  // ================================================================== Motion Reforged (1.5.0)
  // New authored sets. Everything above this line (approved E2-era keyframes, the run cycle and the
  // attack library) is kept byte-identical; these sets add weight, contact and transitions.
  const AC = () => FT.AnimCore;
  const scaleCycle = (p, k) => Object.assign({}, p, { y: p.y + k.y, lean: p.lean + k.lean,
    nl: [p.nl[0] * k.hip, p.nl[1] * k.knee], fl: [p.fl[0] * k.hip, p.fl[1] * k.knee], na: [p.na[0] * k.arm, p.na[1]], fa: [p.fa[0] * k.arm, p.fa[1]] });
  // Jog band: the approved run cycle with a shorter stride, a less committed lean and lower arms.
  const JOG_CYCLE = RUN_CYCLE.map(p => scaleCycle(p, { hip: 0.62, knee: 0.72, arm: 0.55, lean: -5, y: 0.6 }));
  // Careful rev walk: short, flat steps with the arms kept on the watch.
  const REV_CYCLE = WALK_CYCLE.map(p => scaleCycle(p, { hip: 0.7, knee: 0.8, arm: 0, lean: -3, y: 0 }));
  // Heavy shuffle (bulky/heavy carries): bent knees, short steps.
  const SHUFFLE_CYCLE = WALK_CYCLE.map(p => scaleCycle(p, { hip: 0.75, knee: 1.25, arm: 1, lean: 0, y: -1.5 }));
  // Stride length that keeps the stance foot planted: the near foot travels back between the contact
  // cel (0) and the push-off cel (3); one cel of travel is a third of that, eight cels per cycle.
  function strideOf(cycle) {
    const sk = FT.CharReforged && FT.CharReforged.skeleton;
    if (!sk) return 112;
    const x0 = sk(cycle[0]).nl.f[0], x3 = sk(cycle[3]).nl.f[0];
    return Math.max(40, 1.5 * 8 * (x0 - x3) / 3);
  }
  const STRIDE = {};
  const strideFor = (name, cyc) => STRIDE[name] || (STRIDE[name] = strideOf(cyc));
  // Cycle lengths (world units per two steps). A fully planted foot would need 81 (run), which reads
  // as frantic at this rig's scale, so the cycle is a little longer and the stance foot is pinned in
  // proportion: no snap at cel changes, and stance slip falls from 100% (1.4.2) to under half (measured ~45%).
  const CYCLE_LEN = { run: 160, carryrun: 100, jog: 112, carryjog: 76, shuffle: 62, rev: 58 };
  function gaitCel(name, cyc, dist) {
    const L = CYCLE_LEN[name] || strideFor(name, cyc), c = AC().cycle(dist, L, 8);
    const k = Math.min(1, strideFor(name, cyc) / L), leg = c.i < 4 ? "nl" : "fl";
    return { pose: Object.assign({}, cyc[c.i], { plant: { leg, dx: -c.into / 1.5 * k } }), i: c.i, stride: L };
  }
  const M = {
    // acceleration: shift weight forward, drive off the back foot, short first steps
    push: K(16.5, 24, [-24, -14], [40, -72], [44, 70], [-44, 60], { face: "focus" }),
    firstStep: K(17, 20, [34, -36], [-30, -28], [-36, 70], [46, 70], { face: "focus" }),
    // coasting: upright, arms dropping, stride relaxes; settle brings the feet under her
    settle: K(18, -6, [16, -18], [-6, -14], [-10, 30], [12, 34]),
    // braking: drawn facing the travel direction; heel planted ahead, weight dragged back
    brake: K(16, -18, [48, -10], [-28, -40], [-30, 60], [40, 70]),
    skid: K(13.5, -28, [62, -8], [-24, -70], [-50, 80], [70, 50], { face: "focus", tail: [1, 0] }),
    pivot: K(17, 6, [22, -30], [-18, -20], [30, 50], [-20, 50], { yaw: 70 }),
    pivot2: K(17, 14, [-18, -20], [26, -40], [40, 60], [-30, 60], { yaw: 140 }),
    // jumps
    squatRun: K(14, 22, [50, -90], [-30, -60], [-40, 50], [40, 60]),
    hop: K(21, 4, [46, -84], [12, -64], [40, 70], [-24, 70], AIR),
    riseRun: K(22, 12, [72, -64], [-34, -46], [-52, 60], [84, 40], AIR),
    riseDash: K(22, 28, [62, -34], [-52, -22], [-74, 20], [-62, 30], Object.assign({ face: "focus" }, AIR)),
    apexRun: K(22, 8, [44, -92], [6, -34], [-24, 60], [44, 60], AIR),
    fallBrace: K(22, 2, [30, -52], [8, -40], [126, 30], [98, 40], AIR),
    kickoff: K(22, 0, [-6, -4], [92, -122], [158, 12], [138, 30], Object.assign({ face: "focus" }, AIR)),
    stompSnap: K(22, 10, [10, -12], [-8, -18], [-44, 20], [-64, 30], Object.assign({ face: "focus" }, AIR)),
    airBrake: K(22, -16, [62, -62], [30, -82], [42, 60], [-42, 60], AIR),
    // air dashes by direction (relative to facing)
    dashBurst: K(22, 20, [70, -110], [40, -100], [40, 80], [20, 90], Object.assign({ face: "focus" }, AIR)),
    dashUp: K(22, -6, [22, -32], [-12, -62], [168, 8], [148, 20], Object.assign({ face: "focus" }, AIR)),
    dashUpFwd: K(22, 28, [22, -42], [-30, -32], [128, 10], [100, 30], Object.assign({ face: "focus" }, AIR)),
    dashDown: K(22, 34, [82, -122], [62, -112], [60, 40], [32, 60], Object.assign({ face: "focus" }, AIR)),
    dashDownFwd: K(22, 42, [72, -92], [32, -82], [22, 40], [-22, 40], Object.assign({ face: "focus" }, AIR)),
    dashUpBack: K(22, -34, [70, -70], [36, -40], [120, 20], [80, 40], Object.assign({ face: "focus" }, AIR)),
    dashDownBack: K(22, -18, [86, -100], [50, -96], [30, 70], [10, 80], Object.assign({ face: "focus" }, AIR)),
    dashEnd: K(22, 10, [60, -90], [20, -70], [40, 70], [-20, 70], AIR),
    // landings
    landSoft: K(16, 8, [40, -70], [-12, -50], [20, 40], [-10, 40]),
    landHard: K(11, 26, [64, -118], [-18, -100], [44, 10], [-24, 20], { face: "focus" }),
    // wall slide: facing the wall, near hand and foot on it
    wallSlide: K(20, -10, [52, -74], [8, -30], [96, 30], [70, 50], Object.assign({ face: "focus", tail: [0, -1] }, AIR)),
    wallKick: K(22, 28, [-36, -8], [-24, -18], [120, 20], [90, 40], Object.assign({ face: "focus", tail: [1, 0] }, AIR)),
    wallKickTuck: K(22, 12, [80, -110], [60, -110], [60, 70], [40, 80], AIR),
    // ledge
    ledgeReach: K(18, -4, [14, -20], [-8, -30], [170, 4], [160, 10], AIR),
    ledgeHang: K(18, -6, [8, -16], [-10, -24], [160, 10], [150, 20], AIR),
    ledgeSway: K(18, -2, [16, -26], [-4, -16], [160, 10], [150, 20], AIR),
    mantlePull: K(18, 10, [22, -40], [-8, -60], [150, 60], [140, 70], { face: "focus", ground: false }),
    mantleChest: K(16, 36, [64, -104], [-10, -40], [90, 90], [80, 100], { face: "focus", ground: false }),
    mantleKnee: K(14, 40, [96, -130], [-20, -60], [40, 80], [30, 90], { face: "focus", ground: false }),
    mantleRise: K(13, 26, [64, -118], [-16, -96], [30, 50], [-10, 50]),
    // vault: plant, swing over, release
    vaultPlant: K(18, 46, [40, -90], [-30, -40], [70, 10], [60, 20], Object.assign({ face: "focus" }, AIR)),
    vaultOver: K(22, 22, [104, -138], [92, -128], [40, 20], [30, 30], Object.assign({ face: "focus" }, AIR)),
    vaultRelease: K(22, 0, [52, -40], [30, -62], [120, 30], [90, 40], AIR),
    // floor slide (feet first), not the 2H combat slide kick
    slideDrop: K(12.5, 23, [62,-109.25], [-18,-82], [-50,60], [58,65], {"face":"focus","ground":false}),
    slideSink: K(8.5, 7, [104,-118.75], [22,-123.75], [-55,43], [74,43], {"face":"focus","ground":false}),
    slideExtend: K(6.5, -21, [105,-65.75], [93.25,-148.25], [-95,36], [63,54], {"face":"focus","ground":false}),
    slideRun: K(5.9, -39, [86.5,-19.75], [109,-161], [-82,54], [67,57], {"face":"focus","ground":false}),
    slideFast: K(5.9, -42, [85.5,-17.5], [105,-156], [-85,56], [62,65], {"face":"focus","ground":false}),
    slideGlide: K(6.2, -35, [90.5,-30.25], [98,-153], [-78,43], [54,66], {"face":"focus","ground":false}),
    slideSlow: K(8, -16, [108,-96.5], [46.75,-137.5], [-60,56], [39,68], {"face":"focus","ground":false}),
    slideRise1: K(11, 19, [71,-119.5], [-17,-88], [-34,66], [37,59], {"face":"focus","ground":false}),
    slideRise2: K(14.5, 18, [58,-92.25], [-28,-40], [-21,58], [25,50], {"face":"focus","ground":false}),
    slideRise3: K(18, 6, [33,-60.5], [5.75,-48.75], [10,38], [-8,32], {"face":"focus","ground":false}),
    slideRecover: K(13, 22, [60, -110], [-22, -80], [22, 40], [-12, 40]),
    // landing roll: absorb, shoulder contact, roll, rise
    rollAbsorb: K(11, 34, [70, -124], [-10, -110], [70, 30], [50, 40], { face: "focus" }),
    rollRise: K(12, 24, [66, -120], [-20, -96], [30, 50], [-14, 50]),
    // recoveries
    wallTech: K(22, -30, [-40, -20], [-20, -40], [120, 30], [90, 40], Object.assign({ face: "focus" }, AIR)),
    airReady: K(22, -6, [60, -100], [20, -92], [62, 110], [42, 118], Object.assign({ face: "focus" }, AIR)),
    // climbing transitions
    climbCatch: K(19, -4, [50, -80], [30, -90], [170, 10], [160, 20], { yaw: -90, ground: false }),
    climbPush: K(22, 10, [-20, -30], [40, -90], [120, 30], [100, 40], AIR),
    // reactions
    launched: K(22, -46, [26, -30], [-12, -54], [-128, 20], [152, 14], Object.assign({ face: "hurt", tail: [0, -1] }, AIR)),
    spiked: K(22, 150, [18, -26], [4, -44], [64, 24], [34, 24], Object.assign({ face: "hurt" }, AIR)),
    // object throws by mass (the object has already left the hands on the throw tick)
    tossLight: K(18.5, 12, [22, -28], [-16, -6], [108, 8], [-12, 40], { face: "smirk" }),
    tossFollow: K(18.5, 6, [18, -24], [-14, -6], [130, 30], [-8, 40]),
    pushThrow: K(18, 20, [30, -34], [-26, -6], [86, -6], [96, -4], { face: "focus" }),
    pushFollow: K(18, 12, [26, -30], [-22, -6], [70, 20], [80, 20]),
    heave: K(16.5, 26, [46, -52], [-38, -10], [112, 10], [122, 10], { face: "focus" }),
    heaveFollow: K(16, 30, [52, -60], [-40, -6], [70, 10], [80, 10], { face: "focus" }),
    // counter
    counterDrop: K(17.5, 4, [16, -28], [-16, -10], [30, 70], [-10, 80], { face: "focus" }),
    counterWhiff: K(17, 16, [24, -36], [-22, -10], [100, 12], [64, 50], { face: "hurt" }),
    // gym net special
    netReach: K(18, -8, [14, -24], [-12, -8], [-150, 40], [20, 70], { face: "focus", bundle: "near" }),
    netLoad: K(16.5, -14, [22, -40], [-18, -24], [160, 30], [150, 40], { face: "focus", bundle: "high" }),
    netSmear: K(18, 4, [18, -30], [-18, -14], [110, 20], [100, 30], { face: "focus", smear: ["na", [160, 30]] }),
    netRelease: K(19, 12, [20, -30], [-20, -10], [128, 4], [116, 10], { face: "smirk" }),
    netFollow: K(18.5, 8, [16, -26], [-16, -8], [80, 20], [60, 30]),
    // entanglement
    tangle1: K(16, -6, [30, -64], [-22, -30], [20, 100], [14, 110], { face: "hurt", ropes: true }),
    tangle2: K(16.5, 8, [20, -50], [-26, -40], [36, 90], [6, 120], { face: "hurt", ropes: true }),
    tangle3: K(17, -12, [26, -40], [-16, -50], [60, 70], [44, 80], { face: "focus", ropes: true }),
    netBurst: K(21, -8, [40, -60], [-30, -40], [140, 10], [-120, 20], Object.assign({ face: "focus" }, AIR))
  };
  // Five-hit aerial pursuit showcase: dedicated timelines keyed by move id (frame data unchanged).
  const PURSUIT = {
    liftPalm: {
      a: [[K(12, 20, [64, -118], [-14, -90], [-34, 60], [22, 90], F), 2], [K(15.5, 10, [40, -72], [-16, -42], [36, 92], [2, 80], F), 2]],
      sm: K(20, -4, [14, -20], [-18, -14], [110, 40], [-10, 70], Object.assign(smear("na", [-34, 60]), F)),
      hit: K(23, -20, [2, -4], [-26, -10], [124, 4], [-36, 50], Object.assign({ tail: [0, 1], point: "nf" }, F)), hold: 3,
      ft: [[K(22, -14, [6, -8], [-22, -12], [112, 30], [-30, 60], F), 2], [K(19, -6, [20, -40], [-14, -20], [60, 60], [-10, 50], { face: "smirk" }), 1]]
    },
    flightJab: {
      a: [[K(22, 38, [40, -84], [-30, -44], [-34, 100], [32, 110], AF), 1]],
      sm: K(22, 34, [34, -70], [-36, -36], [60, 30], [20, 112], Object.assign(smear("na", [-34, 100]), AF)),
      hit: K(22, 30, [28, -60], [-42, -28], [92, 0], [12, 112], AF), hold: 2,
      ft: [[K(22, 20, [50, -92], [-22, -60], [62, 40], [2, 100], AF), 2], [K(22, 10, [70, -110], [10, -80], [40, 70], [-10, 80], AF), 1]]
    },
    flightKnee: {
      a: [[K(22, 12, [20, -44], [-22, -30], [62, 60], [42, 70], AF), 2]],
      sm: K(22, 0, [80, -120], [-20, -26], [50, 40], [30, 50], Object.assign(smear("nl", [20, -44]), AF)),
      hit: K(22, -12, [120, -142], [-26, -18], [36, 16], [18, 26], Object.assign({ tail: [0, 1] }, AF)), hold: 3,
      ft: [[K(22, -4, [92, -122], [-10, -40], [30, 50], [10, 60], AF), 2]]
    },
    flightSpin: {
      a: [[K(22, -4, [90, -120], [20, -90], [-30, 70], [50, 70], Object.assign({ yaw: -84 }, AF)), 3], [K(22, -12, [96, -70], [12, -90], [-50, 60], [50, 60], Object.assign({ yaw: -46 }, AF)), 2]],
      sm: K(22, -16, [98, -24], [12, -90], [-60, 50], [46, 60], Object.assign({ yaw: -20, tailSwing: 0.8 }, smear("nl", [96, -70]), AF, { point: "n" })),
      hit: K(22, -18, [100, -3], [14, -90], [-66, 46], [44, 56], Object.assign({ yaw: -6, point: "n", tailSwing: 1 }, AF)), hold: 3,
      ft: [[K(22, -8, [84, -40], [12, -80], [-40, 60], [40, 60], Object.assign({ yaw: 110, tailSwing: 1 }, AF)), 2], [K(22, 4, [96, -126], [70, -120], [50, 80], [30, 80], Object.assign({ yaw: 250 }, AF)), 2], [K(22, 8, [96, -128], [76, -122], [56, 80], [36, 82], Object.assign({ yaw: 360 }, AF)), 1]]
    },
    flightMeteor: {
      a: [[K(23, 10, [100, -132], [62, -122], [62, 80], [42, 80], AF), 2], [K(23, -26, [158, -12], [22, -82], [-30, 60], [50, 60], Object.assign({ point: "n", tail: [0, 1] }, AF)), 4]],
      sm: K(23, 8, [96, -6], [36, -92], [20, 50], [40, 50], Object.assign(smear("nl", [158, -12]), AF, { point: "n" })),
      hit: K(23, 34, [30, -6], [52, -112], [72, 28], [42, 48], Object.assign({ point: "n", tail: [1, -1] }, AF)), hold: 3,
      ft: [[K(22, 22, [40, -40], [40, -102], [62, 50], [32, 60], AF), 2], [K(22, 8, [42, -82], [20, -90], [42, 62], [-20, 62], AF), 1]]
    }
  };

  // Canary acting pass: individually authored anticipation and recovery cels.
  // Source study: restrained idle / compressed windup / sudden contact / composure.
  // Strike geometry, frame data, IK and active-frame selection are intentionally preserved.
  const ACTING_KEYS = {
    jab: [[18.8,-8,[17,-24],[-12,-4],[-18,102],[12,70]], [19,-5,[17,-24],[-10,-4],[12,35],[26,88]]],
    cross: [[18,-5,[24,-32],[-18,-8],[48,105],[-38,100]], [18.8,-3,[20,-25],[-12,-5],[10,44],[36,83]]],
    closeelbow: [[17,-13,[27,-38],[-22,-8],[-42,142],[34,92]], [18,2,[21,-29],[-16,-5],[22,85],[6,62]]],
    snapkick: [[18.5,-11,[89,-140],[-7,-3],[-25,33],[45,104]], [19,-7,[22,-30],[-11,-4],[-10,30],[32,90]]],
    shin: [[18.8,-8,[45,-82],[-8,-3],[-32,30],[40,93]], [19,-5,[20,-28],[-12,-4],[-9,22],[25,85]]],
    palm: [[14,21,[43,-86],[-22,-48],[-12,128],[26,75]], [19,-6,[17,-24],[-12,-4],[42,62],[-8,38]]],
    lowpoke: [[11,8,[66,-119],[-8,-113],[35,75],[-27,38]], [10,10,[70,-121],[-8,-117],[22,46],[16,63]]],
    elbow: [[17,-9,[28,-42],[-22,-10],[-48,142],[32,103]], [18.5,-3,[20,-26],[-17,-6],[23,56],[13,78]]],
    hopknee: [[12,23,[62,-118],[-20,-81],[-45,38],[-20,80]], [16,13,[45,-77],[-15,-37],[22,45],[-15,42]]],
    riseelbow: [[12,24,[52,-105],[-21,-67],[-32,147],[28,88]], [19,-7,[17,-23],[-12,-4],[44,87],[-10,36]]],
    sweep: [[9,25,[76,-133],[-12,-121],[45,14],[-58,30]], [11,14,[68,-122],[-10,-112],[24,58],[-12,45]]],
    driveknee: [[17,-8,[-24,-40],[16,-19],[62,73],[40,87]], [19,-5,[43,-76],[-9,-5],[28,35],[18,65]]],
    risepalm: [[10.5,26,[66,-122],[-18,-96],[-42,85],[33,91]], [19,-8,[18,-25],[-12,-5],[55,68],[-15,30]]],
    roundhouse: [[18,-12,[30,-42],[-18,-7],[-45,67],[52,112]], [19,-6,[18,-26],[-12,-4],[-12,25],[31,89]]],
    pivothook: [[16,-18,[38,-50],[-30,-12],[-80,105],[52,116]], [18.5,-4,[22,-31],[-15,-5],[17,74],[-3,48]]],
    thrustkick: [[18,-12,[105,-149],[-5,-3],[-37,53],[62,96]], [19,-6,[21,-32],[-12,-4],[-12,34],[35,83]]],
    charge: [[13,-11,[56,-100],[-25,-64],[-45,130],[20,120]], [18.5,-2,[26,-37],[-17,-9],[20,53],[-13,36]]],
    launcher: [[10,30,[72,-132],[-20,-104],[-53,72],[34,110]], [19,-9,[18,-25],[-12,-4],[58,61],[-15,28]]],
    slide: [[11,31,[64,-110],[-35,-72],[-52,34],[48,65]], [11,12,[69,-121],[-9,-116],[24,52],[-8,47]]],
    airknee: [[22,-5,[67,-121],[12,-83],[38,83],[-35,45]], [22,-3,[74,-119],[24,-83],[12,53],[-28,64]]],
    airup: [[21,24,[66,-118],[25,-110],[62,83],[20,95]], [22,0,[82,-115],[26,-91],[32,45],[-27,50]]],
    stomp: [[22,-8,[93,-127],[58,-110],[54,62],[-20,83]], [22,10,[35,-55],[58,-105],[40,52],[-26,46]]],
    airkick: [[22,3,[92,-140],[16,-90],[-35,50],[48,98]], [22,-4,[71,-116],[32,-84],[-10,45],[28,64]]],
    divekick: [[21,-9,[106,-140],[60,-105],[-18,52],[57,82]], [22,15,[55,-72],[60,-112],[33,48],[-38,39]]],
    airround: [[22,-15,[104,-140],[26,-108],[-52,50],[64,82]], [22,0,[87,-126],[32,-99],[26,61],[-30,55]]],
    heeldrop: [[21,12,[94,-137],[38,-112],[58,77],[-29,48]], [22,19,[40,-50],[44,-94],[58,50],[-23,55]]],
    aircross: [[22,-8,[71,-120],[16,-91],[57,103],[-44,108]], [22,3,[64,-108],[20,-80],[38,75],[-6,60]]],
    airsnap: [[22,-13,[96,-140],[16,-91],[-42,53],[48,89]], [22,-5,[85,-120],[22,-89],[-14,46],[20,72]]],
    airelbow: [[22,-14,[73,-118],[27,-93],[-47,148],[37,91]], [22,5,[76,-119],[17,-83],[37,84],[-10,71]]],
    scissorlift: [[21,24,[80,-130],[60,-124],[51,83],[35,81]], [22,-5,[105,-100],[67,-108],[28,66],[-25,55]]],
    airbackfist: [[22,-10,[80,-120],[30,-96],[-56,137],[46,110]], [22,4,[77,-120],[16,-83],[55,62],[-12,64]]],
    axekick: [[23,-25,[167,-12],[32,-105],[-48,58],[66,83]], [22,21,[36,-48],[48,-100],[50,58],[-16,50]]],
    flipTap: [[21,25,[86,-142],[22,-91],[50,84],[-35,45]], [22,-4,[74,-112],[30,-91],[22,45],[-27,58]]],
    scissorFlip: [[21,34,[99,-143],[88,-135],[76,84],[44,90]], [22,4,[84,-123],[53,-108],[37,66],[-25,53]]],
    overheadFlip: [[20,41,[118,-150],[105,-146],[78,96],[63,99]], [22,6,[85,-120],[28,-98],[45,64],[-34,47]]],
    liftPalm: [[10,29,[72,-132],[-20,-108],[-49,75],[38,103]], [19,-9,[20,-30],[-12,-4],[52,61],[-13,28]]],
    flightJab: [[22,32,[55,-102],[-25,-59],[-43,109],[44,113]], [22,4,[76,-116],[26,-89],[39,68],[-20,63]]],
    flightKnee: [[22,17,[29,-60],[-30,-46],[71,65],[36,81]], [22,-9,[91,-124],[-8,-55],[28,45],[6,53]]],
    flightSpin: [[22,-13,[107,-140],[36,-112],[-42,60],[65,80]], [22,5,[101,-135],[80,-130],[65,84],[28,72]]],
    flightMeteor: [[23,20,[112,-145],[76,-131],[73,84],[50,89]], [22,13,[50,-87],[27,-95],[46,69],[-27,54]]],
  };
  const actingKey = (old, v, expression) => ({...old,y:v[0],lean:v[1],nl:v[2],fl:v[3],na:v[4],fa:v[5],...(expression?{face:expression}:{})});
  const RIBBONS = {snapkick:[2.4,8],sweep:[3.6,-12],roundhouse:[5.2,15],pivothook:[3.4,10],thrustkick:[3.2,4],launcher:[4.1,12],slide:[3.4,5],airround:[4.8,13],heeldrop:[4.5,-13],airbackfist:[3.6,10],axekick:[4.5,-12],scissorFlip:[3.6,12],overheadFlip:[4.6,16],liftPalm:[3.2,8],flightSpin:[4.6,12],flightMeteor:[4.8,-14]};
  const LIGHT_SETTLES = new Set(["jab","shin","palm","snapkick","roundhouse","thrustkick","risepalm","launcher","liftPalm"]);
  for (const [name,keys] of Object.entries(ACTING_KEYS)) {
    const spec=A[name]||PURSUIT[name];
    if (!spec) throw Error("Missing authored attack "+name);
    spec.a[0]=[actingKey(spec.a[0][0],keys[0],"focus"),spec.a[0][1]];
    const last=spec.ft.length-1;
    spec.ft[last]=[actingKey(spec.ft[last][0],keys[1],LIGHT_SETTLES.has(name)?"smirk":"focus"),spec.ft[last][1]];
    if(spec.sm?.smear) { const limb=spec.sm.smear[0],from=spec.a[spec.a.length-1][0][limb];
      const ribbon=RIBBONS[name]; spec.sm={...spec.sm,smear:ribbon?[limb,from,{kind:"ribbon",width:ribbon[0],trail:1,curve:ribbon[1],palette:"cloth"}]:[limb,from]};
    }
  }

  // Deliberate non-striking-limb counterposes on active frames; the striking limb,
  // root, body lean, yaw and leg geometry remain unchanged.
  const CONTACT_ACTING = {
    jab:{"fa":[9,79]},
    cross:{"na":[24,91]},
    closeelbow:{"fa":[-10,97]},
    snapkick:{"na":[-56,36],"fa":[52,102]},
    shin:{"na":[-47,27],"fa":[48,101]},
    palm:{"fa":[-48,23]},
    lowpoke:{"na":[28,79],"fa":[-46,33]},
    elbow:{"fa":[-30,86]},
    hopknee:{"na":[-65,37],"fa":[49,105]},
    riseelbow:{"fa":[-47,27]},
    sweep:{"na":[64,9],"fa":[-70,36]},
    driveknee:{"na":[25,30],"fa":[-25,74]},
    risepalm:{"fa":[-53,26]},
    roundhouse:{"na":[-83,28],"fa":[58,79]},
    pivothook:{"fa":[-10,105]},
    thrustkick:{"na":[-70,34],"fa":[63,92]},
    charge:{"fa":[-45,60]},
    launcher:{"fa":[-53,27]},
    slide:{"na":[-111,17],"fa":[58,81]},
    airknee:{"na":[56,62],"fa":[-62,31]},
    airup:{"na":[-37,39],"fa":[-63,35]},
    stomp:{"na":[49,79],"fa":[-52,45]},
    airkick:{"na":[-59,36],"fa":[73,65]},
    divekick:{"na":[-41,29],"fa":[-63,36]},
    airround:{"na":[-85,29],"fa":[60,78]},
    heeldrop:{"na":[76,29],"fa":[-14,66]},
    aircross:{"na":[7,92]},
    airsnap:{"na":[-59,38],"fa":[56,87]},
    airelbow:{"fa":[-24,88]},
    scissorlift:{"na":[-51,20],"fa":[-77,33]},
    airbackfist:{"fa":[-16,86]},
    axekick:{"na":[78,26],"fa":[-18,67]},
    flipTap:{"na":[-55,26],"fa":[61,108]},
    scissorFlip:{"na":[-91,24],"fa":[84,35]},
    overheadFlip:{"na":[-96,23],"fa":[84,41]},
    liftPalm:{"fa":[-56,24]},
    flightJab:{"fa":[-14,100]},
    flightKnee:{"na":[47,25],"fa":[-39,51]},
    flightSpin:{"na":[-88,25],"fa":[65,77]},
    flightMeteor:{"na":[86,20],"fa":[-11,58]},
  };
  for(const [name,delta] of Object.entries(CONTACT_ACTING)){
    const spec=A[name]||PURSUIT[name], limb=spec.sm?.smear?.[0];
    const safe=Object.fromEntries(Object.entries(delta).filter(([k])=>k!==limb));
    spec.hit={...spec.hit,...safe};
  }

  // 1.9.2: held, deliberately staged anime kick. Wind-up follows the idle stance;
  // the support leg stays beneath the body; a compact pivot follows the strike instead
  // of snapping through three unrelated full-turn silhouettes. Keep the active pose's foot.
  const H0 = K(16,-3,[45,-70],[-27,-20],[-27,91],[62,92],{yaw:-19,face:"focus"});
  const H1 = K(13,18,[70,-110],[-28,-40],[60,58],[-24,69],{yaw:-32,face:"focus"});
  const H2 = K(14,10,[110,-137],[-33,-29],[-38,67],[66,58],{yaw:-43,face:"focus",flare:2});
  const H3 = K(15,-14,[135,-121],[-40,-15],[-84,44],[105,38],{yaw:-13,face:"focus",flare:3});
  const H4 = K(15,-32,[109,-9],[-42,-10],[-115,31],[118,32],{yaw:0,face:"focus",point:"n",flare:4,smear:["nl",[135,-121],{kind:"ribbon",width:5.4,trail:1,curve:19,palette:"cloth"}]});
  const H5 = K(15,-32,[110,-3],[-42,-10],[-110,34],[120,32],{yaw:0,face:"focus",point:"n",flare:4,tailSwing:1});
  const H6 = K(15,-25,[100,-35],[-39,-14],[-93,44],[106,42],{yaw:22,face:"focus",flare:3});
  const H7 = K(14,-6,[77,-82],[-33,-27],[-58,63],[80,61],{yaw:48,face:"focus",flare:2});
  const H8 = K(14,13,[47,-76],[-29,-34],[-18,70],[53,70],{yaw:30,face:"focus"});
  const H9 = K(16,-3,[36,-53],[-26,-20],[-39,91],[53,100],{yaw:0,face:"smirk"});
  A.roundhouse = {a:[[H0,3],[H1,3],[H2,3],[H3,2]],sm:H4,hit:H5,hold:1,ft:[[H6,3],[H7,4],[H8,4],[H9,4],[P.actingReady,4]]};

  // 1.9.3: full-body choreography. Each contact is a deliberately authored cel,
  // not a procedural modifier applied to the old attack. All active windows are unchanged.
  const CHOREO = {
    jab: K(18,24,[32,-40],[-34,-5],[97,0],[-32,115],{yaw:0,face:"focus"}),
    cross: K(17,27,[43,-49],[-40,-8],[-62,125],[94,4],{yaw:16,face:"focus"}),
    closeelbow: K(16,31,[48,-60],[-35,-13],[103,132],[-52,88],{yaw:12,face:"focus"}),
    snapkick: K(18,-26,[103,-7],[-29,-7],[-94,32],[71,112],{point:"n",face:"focus",flare:2}),
    shin: K(18,-24,[68,-9],[-22,-8],[-84,30],[61,112],{point:"n",face:"focus"}),
    palm: K(19,-27,[27,-34],[-32,-9],[133,5],[-82,38],{face:"focus"}),
    lowpoke: K(8,34,[91,-9],[66,-130],[-53,35],[69,106],{point:"n",face:"focus"}),
    elbow: K(15,36,[62,-70],[-47,-10],[100,126],[-74,45],{yaw:12,face:"focus"}),
    hopknee: K(19,-13,[78,-135],[-14,-38],[-104,30],[81,72],{face:"focus",flare:2}),
    riseelbow: K(19,-25,[19,-22],[-29,-11],[146,128],[-74,31],{face:"focus"}),
    sweep: K(8,-18,[94,-9],[64,-129],[-107,21],[103,45],{point:"n",face:"focus",flare:2}),
    driveknee: K(18,25,[104,-139],[-20,-10],[-73,42],[105,58],{face:"focus"}),
    risepalm: K(20,-30,[22,-26],[-29,-8],[139,4],[-83,22],{face:"focus"}),
    pivothook: K(17,32,[48,-57],[-41,-8],[103,64],[-78,114],{yaw:24,face:"focus"}),
    thrustkick: K(18,-39,[99,-4],[-37,-8],[-114,25],[111,33],{point:"n",face:"focus",flare:3}),
    charge: K(15,43,[67,-78],[-64,-7],[75,137],[-108,20],{yaw:12,face:"focus"}),
    launcher: K(21,-31,[19,-24],[-35,-8],[144,1],[-89,27],{face:"focus",flare:2}),
    slide: K(6,-48,[87,-5],[56,-90],[-128,24],[76,62],{ground:false,fit:true,point:"n",face:"focus"}),
    airknee: K(20,29,[103,-142],[-48,-38],[-75,51],[115,37],{ground:false,face:"focus"}),
    stomp: K(23,-22,[13,-8],[74,-136],[-108,38],[91,85],{ground:false,point:"n",face:"focus"}),
    airkick: K(22,-32,[98,-6],[-34,-24],[-115,29],[102,34],{ground:false,point:"n",face:"focus",flare:2}),
    divekick: K(23,42,[36,-5],[111,-136],[-103,16],[-71,24],{ground:false,point:"n",face:"focus"}),
    airround: K(21,-37,[104,-4],[-35,-32],[-125,22],[121,21],{ground:false,point:"n",yaw:-7,face:"focus",flare:4}),
    heeldrop: K(23,39,[38,-6],[98,-142],[-109,38],[106,32],{ground:false,point:"n",face:"focus",flare:2}),
    aircross: K(22,29,[68,-111],[-32,-34],[-72,108],[100,0],{ground:false,yaw:15,face:"focus"}),
    airsnap: K(20,-36,[128,-5],[-36,-30],[-100,25],[109,45],{ground:false,point:"n",face:"focus",flare:2}),
    airelbow: K(22,33,[88,-127],[-40,-43],[98,126],[-80,37],{ground:false,yaw:12,face:"focus"}),
    scissorlift: K(22,-39,[155,-7],[71,-116],[-105,26],[100,32],{ground:false,point:"n",face:"focus",flare:2}),
    airbackfist: K(21,25,[90,-130],[-46,-34],[102,8],[-111,38],{ground:false,yaw:-15,face:"focus"}),
    axekick: K(23,38,[40,-5],[93,-135],[-112,27],[109,30],{ground:false,point:"n",face:"focus",flare:3}),
    flipTap: K(22,-29,[145,-22],[-32,-22],[-108,27],[109,30],{ground:false,point:"n",face:"focus"}),
    scissorFlip: K(22,-43,[155,-8],[92,-120],[-114,23],[114,30],{ground:false,point:"n",face:"focus",flare:3}),
    overheadFlip: K(22,-64,[164,-8],[-28,-35],[-105,24],[116,30],{ground:false,point:"n",face:"focus",flare:4}),
    liftPalm: K(20,-33,[17,-21],[-35,-8],[147,1],[-89,24],{face:"focus",flare:3}),
    flightJab: K(22,38,[77,-121],[-51,-17],[100,0],[-87,107],{ground:false,face:"focus"}),
    flightKnee: K(22,21,[120,-142],[-44,-19],[-88,36],[112,30],{ground:false,face:"focus",flare:2}),
    flightSpin: K(21,-36,[104,-4],[-32,-32],[-126,19],[122,24],{ground:false,point:"n",yaw:-6,face:"focus",flare:4}),
    flightMeteor: K(23,42,[33,-6],[106,-145],[-118,22],[109,28],{ground:false,point:"n",face:"focus",flare:4})
  };
  // Individual width and sweep directions, with small punches intentionally much narrower
  // than the crescent kicks. Even the pre-existing light attacks get a ribbon cel.
  const BOLD = {
    jab:[3.3,6],cross:[3.8,13],closeelbow:[4.2,22],snapkick:[6.2,22],shin:[4.6,-12],palm:[4.5,20],lowpoke:[4.2,-12],elbow:[5,20],hopknee:[4.8,16],riseelbow:[5.2,25],sweep:[7,-25],driveknee:[4.9,20],risepalm:[6,24],roundhouse:[7.5,28],pivothook:[6.7,35],thrustkick:[6.2,12],charge:[5.5,12],launcher:[7,28],slide:[6.3,-15],airknee:[4.2,15],stomp:[4.8,-20],airkick:[6.2,18],divekick:[6.3,-16],airround:[7.5,28],heeldrop:[7.3,-32],aircross:[3.8,13],airsnap:[5.7,24],airelbow:[5,23],scissorlift:[6.3,24],airbackfist:[6.2,34],axekick:[7.4,-35],flipTap:[4.8,19],scissorFlip:[6.4,27],overheadFlip:[7.5,38],liftPalm:[6.5,28],flightJab:[3.9,12],flightKnee:[5.2,18],flightSpin:[7.8,32],flightMeteor:[7.8,-38]
  };
  // Contact positions are compared to original collision rectangles in the review tests.
  // Use the contact silhouette itself for the final startup smear, extending from a
  // genuine chamber key, so it doesn't flicker through unrelated mid-air poses.
  function tweenPose(a,b,t){const p={...b}; for(const k of ["y","lean","yaw"]){const x=a[k]||0,z=b[k]||0;p[k]=x+(k==="yaw"?((z-x+540)%360)-180:z-x)*t;}for(const k of ["nl","fl","na","fa"])p[k]=a[k].map((x,i)=>x+(b[k][i]-x)*t);return p;}
  for (const [name,style] of Object.entries(BOLD)) {
    const spec=A[name]||PURSUIT[name], limb=spec.sm.smear[0];
    if (name!=="roundhouse") {
      const old=spec.hit, contact=CHOREO[name]||old;
      // Keep deliberate flat/air properties, but replace the complete body pose.
      spec.hit={...old,...contact};
      const chamber=spec.a[0][0];
      const last=spec.a[spec.a.length-1][0];
      // One purposeful intermediate chamber in longer attacks; short lights keep a single tell.
      if(spec.a.length>1)spec.a[spec.a.length-1]=[tweenPose(last,spec.hit,.34),spec.a[spec.a.length-1][1]];
      const settle=spec.ft[spec.ft.length-1][0];
      // Follow the direction of the strike, then retract into the next ready position.
      // No large discontinuous 110/250-degree yaw snaps from the previous spin keys.
      spec.ft=[[tweenPose(spec.hit,settle,.27),2],[tweenPose(spec.hit,settle,.64),2],[settle,2]];
      spec.sm={...spec.hit,flare:Math.max(1,spec.hit.flare||0)};
    }
    const from=spec.a[style[0]>=5.5?0:spec.a.length-1][0][limb];
    spec.sm={...spec.sm,smear:[limb,from,{kind:"ribbon",width:style[0],trail:1,curve:style[1],palette:"cloth",bold:true}]};
  }

  // Locomotion: retain distance-driven foot placement; vary shoulders and arms by stride.
  const RUN_ARMS=[ [[-48,57],[52,88]], [[-24,72],[32,90]], [[16,76],[-4,69]], [[54,88],[-42,55]] ];
  const WALK_ARMS=[ [[-23,22],[16,63]], [[-12,24],[7,72]], [[6,27],[-8,66]], [[22,33],[-20,57]] ];
  for(let i=0;i<8;i++){const k=i%4, r=RUN_ARMS[k], w=WALK_ARMS[k];
    Object.assign(RUN_CYCLE[i],{na:r[i>=4?1:0],fa:r[i>=4?0:1],face:"focus",lean:RUN_CYCLE[i].lean+3});
    Object.assign(WALK_CYCLE[i],{na:w[i>=4?1:0],fa:w[i>=4?0:1],face:"smirk",lean:WALK_CYCLE[i].lean-3});
    Object.assign(JOG_CYCLE[i],{na:r[i>=4?1:0].map((x,j)=>j?x*.8:x*.65),fa:r[i>=4?0:1].map((x,j)=>j?x*.8:x*.65),face:"side"});
  }
  // Athletic running cels compiled from motion-examples/athletic-run.json (v1.9.6).
  // Moderate lean, restrained arm swing, natural heel contact, loading, passing and toe-off.
  // Retain authored holds, the distance clock, existing planted-foot IK and loaded gait.
  const CARRY_RUN_CYCLE = RUN_CYCLE.map(p=>({...p}));
  const SPRINT = [{"y":17.2,"lean":18,"nl":[42.25,-16.5],"fl":[-9.75,-52.5],"na":[-34,82],"fa":[29,88],"yaw":0,"face":"focus","flare":0},{"y":16.9,"lean":21,"nl":[47.25,-68.5],"fl":[19.5,-94.5],"na":[-17,87],"fa":[16,90],"yaw":0,"face":"focus","flare":0},{"y":17.4,"lean":21,"nl":[19,-63.25],"fl":[73.5,-102.5],"na":[10,87],"fa":[-13,84],"yaw":0,"face":"focus","flare":0},{"y":17.2,"lean":18,"nl":[-25.75,-16.5],"fl":[61.5,-51.25],"na":[30,89],"fa":[-33,82],"yaw":0,"face":"focus","flare":0},{"y":17.2,"lean":18,"nl":[-9.75,-52.5],"fl":[42.25,-16.5],"na":[29,88],"fa":[-34,82],"yaw":0,"face":"focus","flare":0},{"y":16.9,"lean":21,"nl":[19.5,-94.5],"fl":[47.25,-68.5],"na":[16,90],"fa":[-17,87],"yaw":0,"face":"focus","flare":0},{"y":17.4,"lean":21,"nl":[73.5,-102.5],"fl":[19,-63.25],"na":[-13,84],"fa":[10,87],"yaw":0,"face":"focus","flare":0},{"y":17.2,"lean":18,"nl":[61.5,-51.25],"fl":[-25.75,-16.5],"na":[-33,82],"fa":[30,89],"yaw":0,"face":"focus","flare":0}];
  const CARRY_JOG_CYCLE = JOG_CYCLE.map(p=>({...p}));
  const ATHLETIC_JOG = [{"y":17.3,"lean":11,"nl":[48.75,-42.5],"fl":[2.5,-62.5],"na":[-24.48,75],"fa":[20.88,81],"yaw":0,"face":"focus","flare":0},{"y":17,"lean":14,"nl":[44.75,-69.25],"fl":[26,-94.25],"na":[-12.24,80],"fa":[11.52,83],"yaw":0,"face":"focus","flare":0},{"y":17.5,"lean":14,"nl":[22.25,-63.75],"fl":[66.5,-99.75],"na":[7.199999999999999,80],"fa":[-9.36,77],"yaw":0,"face":"focus","flare":0},{"y":17.3,"lean":11,"nl":[-6.25,-42.5],"fl":[59.5,-61.75],"na":[21.599999999999998,82],"fa":[-23.759999999999998,75],"yaw":0,"face":"focus","flare":0},{"y":17.3,"lean":11,"nl":[2.5,-62.5],"fl":[48.75,-42.5],"na":[20.88,81],"fa":[-24.48,75],"yaw":0,"face":"focus","flare":0},{"y":17,"lean":14,"nl":[26,-94.25],"fl":[44.75,-69.25],"na":[11.52,83],"fa":[-12.24,80],"yaw":0,"face":"focus","flare":0},{"y":17.5,"lean":14,"nl":[66.5,-99.75],"fl":[22.25,-63.75],"na":[-9.36,77],"fa":[7.199999999999999,80],"yaw":0,"face":"focus","flare":0},{"y":17.3,"lean":11,"nl":[59.5,-61.75],"fl":[-6.25,-42.5],"na":[-23.759999999999998,75],"fa":[21.599999999999998,82],"yaw":0,"face":"focus","flare":0}];
  // Track-style free running. Preserve the support targets and distance clock;
  // the torso stays tall, shoulders relaxed, and opposite arms drive the stride.
  // The running collar uses a higher visual seat than the compressed combat stance.
  const trackRunLean=[2,3,4,3], trackJogLean=[1,2,3,2];
  // Contact, loading, tall passing and toe-off. The supporting shoe keeps
  // its former contact target; the free knee recovers higher beneath the hip.
  const trackLegs=[ [17.2,[42,-16],[-8.5,-56.75]], [16.9,[47.25,-68.5],[22,-108]], [17.4,[19,-63.25],[88,-110.75]], [17.2,[-26,-16],[65,-56.75]] ];
  const trackArms=[ [[-35,60],[35,100]], [[-22,68],[22,102]], [[12,90],[-12,88]], [[35,100],[-35,60]] ];
  for(let i=0;i<8;i++) {
    const k=i%4, j=ATHLETIC_JOG[i], r=SPRINT[i];
    const [na,fa]=i<4?trackArms[k]:[trackArms[k][1],trackArms[k][0]];
    const [y,stance,swing]=trackLegs[k];
    Object.assign(r,{y,lean:trackRunLean[k],nl:[...(i<4?stance:swing)],fl:[...(i<4?swing:stance)],na:[...na],fa:[...fa],headSeat:.5});
    Object.assign(j,{lean:trackJogLean[k],na:[na[0]*.70,na[1]],fa:[fa[0]*.70,fa[1]],headSeat:1});
    Object.assign(JOG_CYCLE[i],j);
    Object.assign(RUN_CYCLE[i],r);
  }

  // Personality poses remain grounded in the existing rig; no independent head offsets.
  Object.assign(P, {
    impatient:K(17,-12,[34,-48],[-25,-12],[-48,100],[81,83],{face:"focus",yaw:-16}),
    brushHair:K(17,-11,[34,-48],[-25,-12],[-45,102],[108,83],{face:"smirk",yaw:-12}),
    crouch:K(11,12,[72,-125],[-6,-118],[23,86],[-17,72],{face:"focus"}),
    squat:K(12,20,[60,-112],[-16,-90],[-35,43],[26,82],{face:"focus"}),
    rise:K(22,-8,[43,-85],[-23,-42],[140,19],[-34,52],AF),
    apex:K(22,-3,[83,-120],[22,-93],[53,80],[-36,57],AIR),
    fall:K(22,8,[35,-54],[-21,-71],[106,24],[-70,31],AIR),
    dash:K(16,38,[62,-40],[-50,-30],[-57,26],[68,83],F),
    dash2:K(17,32,[20,-80],[-40,-10],[55,68],[-43,50],F),
    airdash:K(22,55,[35,-70],[-45,-40],[-63,28],[-85,16],AF),
    guard:K(17,-3,[18,-30],[-14,-8],[49,126],[24,105],F),
    guardLow:K(10,12,[70,-126],[-8,-116],[55,111],[22,104],F),
    guardHit:K(16,-17,[25,-38],[-20,-14],[43,135],[28,125],{face:"hurt"}),
    parried:K(17,-27,[30,-43],[-25,-15],[141,14],[-73,38],{face:"hurt"}),
    hitHigh:K(18,-31,[24,-33],[-26,-14],[-72,42],[99,34],{face:"hurt",tail:[1,.5]}),
    hitHold:K(16,-10,[27,-44],[-19,-20],[13,77],[-32,54],{face:"hurt"}),
    hitLow:K(15,39,[42,-65],[-16,-33],[18,73],[-9,51],{face:"hurt"}),
    hitAir:K(22,-39,[56,-80],[-21,-45],[-96,19],[126,27],{...AIR,face:"hurt",tail:[1,1]}),
    wall:K(22,-48,[68,-58],[9,-72],[-123,15],[153,7],{...AIR,face:"hurt"}),
    dodgeBack:K(14,-23,[47,-48],[-35,-41],[12,117],[-56,49],F),
    grabWind:K(18,-7,[17,-25],[-15,-6],[28,78],[-12,83],F),
    grabReach:K(17,25,[35,-45],[-24,-9],[88,10],[69,32],F),
    grabWhiff:K(17,17,[28,-38],[-20,-12],[69,39],[24,85],{face:"hurt"}),
    hold:K(18,-3,[21,-31],[-18,-9],[70,40],[60,50],{face:"smirk"}),
    grabbed:K(17,-27,[29,-39],[-21,-19],[87,85],[43,102],{face:"hurt"}),
    throwF:K(17,24,[39,-45],[-31,-10],[84,3],[106,12],F),
    throwUp:K(20,-20,[13,-20],[-23,-10],[168,8],[148,23],F),
    throwDown:K(12,40,[66,-110],[-27,-65],[41,4],[25,15],F),
    throwSettle:K(18,-6,[20,-28],[-13,-4],[30,65],[-13,34],{face:"smirk"}),
    escape:K(22,-19,[48,-53],[-39,-62],[143,27],[-109,21],AIR),
    tumble1:K(20,60,[115,-142],[88,-126],[158,52],[98,80],{...AIR,face:"hurt"}),
    tumble2:K(20,150,[119,-145],[92,-134],[160,46],[113,78],{...AIR,face:"hurt"}),
    tumble3:K(20,240,[107,-135],[80,-124],[143,50],[92,75],{...AIR,face:"hurt"}),
    tumble4:K(20,330,[103,-135],[78,-125],[140,53],[90,75],{...AIR,face:"hurt"}),
    down:K(3.5,-88,[80,-6],[72,-30],[-150,30],[-120,60],{face:"hurt",ground:false,flat:true}),
    sitUp:K(5,-44,[76,-96],[64,-112],[-76,22],[-24,62],{face:"hurt",ground:false,flat:true}),
    getup:K(11,28,[73,-124],[-22,-112],[30,48],[-30,39],F)
  });
  Object.assign(M,{
    push:K(16,32,[-24,-14],[40,-72],[54,81],[-58,44],F),
    firstStep:K(17,28,[34,-36],[-30,-28],[-51,58],[54,85],F),
    settle:K(18.5,-9,[16,-18],[-6,-14],[-16,25],[28,77],{face:"smirk"}),
    skid:K(13.5,-32,[62,-8],[-24,-70],[-63,53],[81,67],{face:"focus",tail:[1,0]}),
    riseRun:K(22,20,[78,-74],[-38,-48],[-66,48],[98,47],AIR),
    riseDash:K(22,36,[62,-34],[-52,-22],[-91,18],[-70,24],AF),
    apexRun:K(22,4,[62,-108],[8,-45],[-28,44],[57,75],AIR),
    fallBrace:K(22,9,[40,-65],[12,-48],[140,22],[101,54],AIR),
    wallKick:K(22,35,[-36,-8],[-24,-18],[129,14],[83,46],AF),
    wallKickTuck:K(22,15,[88,-126],[61,-113],[76,84],[35,89],AIR),
    vaultOver:K(22,31,[110,-142],[95,-133],[40,20],[30,30],AF),
    vaultRelease:K(22,-5,[55,-56],[33,-78],[127,34],[77,60],AIR),
    slideRun:K(5.9,-39,[86.5,-19.75],[109,-161],[-93,47],[76,65],{face:"focus",ground:false}),
    slideFast:K(5.9,-42,[85.5,-17.5],[105,-156],[-96,45],[74,69],{face:"focus",ground:false}),
    slideGlide:K(6.2,-35,[90.5,-30.25],[98,-153],[-86,38],[64,72],{face:"smirk",ground:false}),
    slideSlow:K(8,-16,[108,-96.5],[46.75,-137.5],[-68,49],[50,72],{face:"focus",ground:false}),
    launched:K(22,-48,[38,-53],[-17,-66],[-143,11],[160,20],{...AIR,face:"hurt",tail:[0,-1]}),
    spiked:K(22,147,[32,-52],[9,-55],[77,31],[30,48],{...AIR,face:"hurt"}),
    tangle1:K(16,-10,[30,-64],[-22,-30],[30,120],[2,92],{face:"hurt",ropes:true}),
    tangle2:K(16.5,12,[20,-50],[-26,-40],[45,90],[-14,122],{face:"hurt",ropes:true}),
    tangle3:K(17,-15,[26,-40],[-16,-50],[75,52],[32,94],{face:"focus",ropes:true}),
    netBurst:K(21,-12,[50,-70],[-33,-47],[155,10],[-130,25],AF),
    landHard:K(11,34,[64,-118],[-18,-100],[37,19],[-39,38],F),
    landSoft:K(16,4,[40,-70],[-12,-50],[10,35],[-20,51]),
    tossLight:K(18.8,-6,[22,-28],[-16,-6],[108,8],[-16,25],{face:"smirk"}),
    tossFollow:K(19,-8,[18,-24],[-14,-6],[128,49],[-12,27],{face:"smirk"}),
    pushThrow:K(17,28,[39,-48],[-29,-10],[86,-6],[96,-4],F),
    heave:K(15,34,[53,-68],[-43,-18],[112,10],[122,10],F),
    heaveFollow:K(15,36,[58,-76],[-45,-10],[70,10],[80,10],F),
    counterDrop:K(17,-4,[18,-29],[-16,-10],[24,88],[-12,68],F),
    counterWhiff:K(17,9,[24,-36],[-22,-10],[82,35],[28,92],{face:"hurt"}),
    netFollow:K(18.5,-4,[18,-26],[-16,-8],[75,38],[18,46],{face:"smirk"})
  });
  Object.assign(SP,{
    ledGather:K(17,-3,[24,-40],[-18,-20],[-42,-16],[45,122],F),
    ledWind:K(14,-4,[34,-60],[-22,-40],[-82,3],[37,110],F),
    ledFollow:K(19,-9,[16,-24],[-14,-4],[145,23],[-10,29],{face:"smirk"}),
    tossWind:K(17,-16,[24,-40],[-23,-15],[-72,112],[47,90],F),
    tossLift:K(19,-23,[14,-24],[-22,-12],[-101,55],[68,87],F),
    counter:K(18,-12,[14,-26],[-16,-8],[51,119],[37,88],F),
    counterSnap:K(19,-14,[14,-24],[-16,-8],[116,40],[14,50],{face:"smirk"}),
    revGrip:K(18.5,-4,[14,-22],[-12,-4],[60,90],[44,90],F),
    revPull:K(17.7,-12,[20,-32],[-14,-7],[62,88],[-42,52],F),
    revReset:K(18.5,-5,[14,-22],[-12,-4],[60,90],[20,80],{face:"smirk"})
  });
  SP.ledSmear={...SP.ledSmear,smear:["na",SP.ledWind.na,{kind:"ribbon",width:4.7,trail:1,curve:-18,palette:"light",bold:true}]};
  // Aerial scatter: lift the hand, snap diagonally downward, recoil with separated legs,
  // then unwind into the falling silhouette. Fixed-length limbs; one held smear cel.
  SP.airLedGather=K(22,-8,[35,-65],[-24,-42],[105,90],[-20,65],{...AIR,face:"focus",yaw:-10});
  SP.airLedWind=K(22,-15,[48,-78],[-30,-30],[157,42],[-50,48],{...AIR,face:"focus",yaw:-12});
  SP.airLedRelease=K(22,12,[40,-58],[-24,-35],[43,8],[-72,38],{...AIR,face:"focus",yaw:8});
  SP.airLedSmear={...SP.airLedRelease,smear:["na",SP.airLedWind.na,{kind:"ribbon",width:5.2,trail:1,curve:15,palette:"light",bold:true}]};
  SP.airLedRecoil=K(22,-19,[58,-76],[-38,-26],[23,23],[-65,50],{...AIR,face:"smirk",yaw:-9});
  SP.airLedSettle=K(22,-5,[28,-44],[-18,-35],[13,48],[-37,55],{...AIR,face:"smirk"});

  SP.tossSmear={...SP.tossSmear,smear:["na",SP.tossLift.na,{kind:"ribbon",width:6.1,trail:1,curve:20,palette:"cloth",bold:true}]};
  M.netSmear={...M.netSmear,smear:["na",M.netLoad.na,{kind:"ribbon",width:5.5,trail:1,curve:19,palette:"cloth",bold:true}]};

  // 1.9.4: reauthor unsupported folded legs into actual foot-supported crouches.
  // The support knee must sit above the ankle; a backward folded shin is not a standing pose.
  // These are authored leg keys, not a gameplay collider or a general animation smoothing pass.
  const LEG_KEYS = {
    crouch: [[66,-119],[46,-114]], squat: [[57,-104],[32,-89]],
    guardLow: [[66,-119],[44,-112]], getup: [[65,-116],[38,-103]],
    throwDown: [[58,-97],[14,-66]], skid: [[62,-8],[16,-54]],
    landHard: [[61,-110],[37,-103]], mantleRise: [[60,-108],[35,-97]],
    slideRecover: [[56,-99],[29,-85]], rollAbsorb: [[65,-118],[42,-110]],
    rollRise: [[59,-109],[36,-99]]
  };
  for(const [name,legs] of Object.entries(LEG_KEYS))for(const lib of [P,M])if(lib[name]){
    lib[name]={...lib[name],nl:legs[0],fl:legs[1]};
  }
  // Correct the other low attack cels in their final authored timeline, after choreography.
  // Keep the actual contact limb (especially the knee strike) and change the supporting leg.
  function legsAt(spec,part,index,nl,fl){
    const p=part==='hit'||part==='sm'?spec[part]:spec[part][index][0];
    const q={...p,nl:nl||p.nl,fl:fl||p.fl};
    if(part==='hit'||part==='sm')spec[part]=q;else spec[part][index]=[q,spec[part][index][1]];
  }
  for(const name of ['lowpoke','sweep']){
    const sp=A[name];
    legsAt(sp,'a',0,[67,-118],[49,-113]);
    legsAt(sp,'ft',0,null,[64,-127]);
    legsAt(sp,'ft',1,[65,-109],[49,-113]);
    legsAt(sp,'ft',2,[65,-116],[45,-110]);
    // Start the leg smear from the corrected chamber, rather than the old kneeling key.
    sp.sm={...sp.sm,smear:[sp.sm.smear[0],sp.a[0][0].nl,sp.sm.smear[2]]};
  }
  legsAt(A.hopknee,'a',0,[62,-105],[26,-77]);
  legsAt(A.riseelbow,'a',0,[52,-96],[25,-71]);
  legsAt(A.launcher,'a',0,[66,-117],[44,-109]);
  legsAt(PURSUIT.liftPalm,'a',0,[66,-117],[44,-109]);
  legsAt(A.risepalm,'a',0,[61,-110],[35,-95]);
  legsAt(A.slide,'ft',1,[63,-99],[38,-102]);
  legsAt(A.slide,'ft',2,[66,-115],[43,-110]);

  // v1.9.10 — move-specific anatomical support keys and timed lower-body recoil.
  // Compiled from the existing rig and authored stance targets. Active and smear ticks remain held.
  const COMBAT_LEGS = {
    jab: {"a":[{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047],"ground":true}],"hit":{"y":17.8,"nl":[45.101,-47.087],"fl":[-1.621,-43.495],"ground":true},"sm":{"y":17.8,"nl":[45.101,-47.087],"fl":[-1.621,-43.495],"ground":true},"from":[-18,102],"ft":[{"y":18.8,"nl":[33.496,-45.914],"fl":[-11.54,-22.285],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[2.548,-38.304],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[12.418,-45.914],"ground":true}],"rec":[{"y":18.3,"nl":[37.347,-52.999],"fl":[-5.112,-35.259]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-11.54,-22.285]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-11.54,-22.285]},{"y":18.8,"nl":[33.496,-45.914],"fl":[2.548,-38.304]},{"y":18.8,"nl":[33.496,-45.914],"fl":[2.548,-38.304]},{"y":18.8,"nl":[33.496,-45.914],"fl":[12.418,-45.914]}]},
    shin: {"a":[{"y":18.8,"nl":[45,-82],"fl":[15.12,-47.433],"ground":true}],"hit":{"y":18.4,"nl":[68,-9],"fl":[-4.57,-34.932],"ground":true},"sm":{"y":18.4,"nl":[68,-9],"fl":[-4.57,-34.932],"ground":true},"from":[45,-82],"ft":[{"y":18.8,"nl":[55.04,-14.13],"fl":[1.664,-37.475],"ground":true},{"y":18.8,"nl":[35.44,-30.19],"fl":[5.813,-41.16],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047],"ground":true}],"rec":[{"y":18.504,"nl":[73.635,-37.102],"fl":[-5.444,-32.939]},{"y":18.696,"nl":[56.813,-17.205],"fl":[-4.467,-32.153]},{"y":18.8,"nl":[55.04,-14.13],"fl":[1.664,-37.475]},{"y":18.8,"nl":[54.672,-51.02],"fl":[1.664,-37.476]},{"y":18.8,"nl":[35.44,-30.19],"fl":[2.776,-38.514]},{"y":18.8,"nl":[35.44,-30.19],"fl":[5.813,-41.16]},{"y":18.8,"nl":[42.754,-57.545],"fl":[5.813,-41.159]},{"y":18.8,"nl":[33.496,-45.914],"fl":[7.225,-42.293]},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047]}]},
    palm: {"a":[{"y":15.496,"nl":[54.334,-82.731],"fl":[-6.657,-55.343],"ground":true}],"hit":{"y":19,"nl":[33.697,-35.329],"fl":[-1.374,-32.335],"ground":true},"sm":{"y":19,"nl":[33.697,-35.329],"fl":[-1.374,-32.335],"ground":true},"from":[-12,128],"ft":[{"y":18.8,"nl":[33.496,-45.914],"fl":[-12.515,-20.943],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[0.827,-36.669],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047],"ground":true}],"rec":[{"y":18.948,"nl":[41.055,-56.768],"fl":[-0.895,-33.392]},{"y":18.852,"nl":[33.067,-45.117],"fl":[-2.97,-32.21]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-12.515,-20.943]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-12.515,-20.944]},{"y":18.8,"nl":[33.496,-45.914],"fl":[0.827,-36.669]},{"y":18.8,"nl":[33.496,-45.914],"fl":[0.827,-36.67]},{"y":18.8,"nl":[33.496,-45.914],"fl":[10.285,-54.461]},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047]}]},
    lowpoke: {"a":[{"y":11.997,"nl":[72.18,-110.145],"fl":[41.117,-111.176],"ground":true}],"hit":{"y":12.5,"nl":[72,-12],"fl":[46.778,-109.227],"ground":true},"sm":{"y":12.5,"nl":[72,-12],"fl":[46.778,-109.227],"ground":true},"from":[72.18,-110.145],"ft":[{"y":11.4,"nl":[88.19,-88.162],"fl":[46.317,-116.385],"ground":true},{"y":12.449,"nl":[69.898,-106.929],"fl":[37.031,-106.929],"ground":true},{"y":12.332,"nl":[70.488,-107.769],"fl":[38.131,-108.066],"ground":true}],"rec":[{"y":11.95,"nl":[84.866,-84.637],"fl":[48.357,-113.207]},{"y":11.4,"nl":[88.19,-88.162],"fl":[46.317,-116.385]},{"y":11.672,"nl":[85.521,-114.742],"fl":[45.679,-114.485]},{"y":12.177,"nl":[71.269,-108.873],"fl":[42.669,-110.454]},{"y":12.449,"nl":[69.898,-106.929],"fl":[37.031,-106.929]},{"y":12.391,"nl":[70.191,-107.346],"fl":[37.156,-107.346]},{"y":12.332,"nl":[70.488,-107.769],"fl":[38.131,-108.066]}]},
    elbow: {"a":[{"y":18.8,"nl":[33.496,-45.914],"fl":[-6.331,-28.921],"ground":true}],"hit":{"y":16,"nl":[58.78,-54.701],"fl":[-9.317,-48.747],"ground":true},"sm":{"y":16,"nl":[58.78,-54.701],"fl":[-9.317,-48.747],"ground":true},"from":[-48,142],"ft":[{"y":17.042,"nl":[48.673,-63.852],"fl":[-16.679,-31.443],"ground":true},{"y":18.8,"nl":[33.689,-45.601],"fl":[-14.873,-17.559],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[3.653,-39.307],"ground":true}],"rec":[{"y":16.163,"nl":[64.772,-76.128],"fl":[-10.033,-46.721]},{"y":16.521,"nl":[51.96,-69.325],"fl":[-11.795,-41.924]},{"y":16.879,"nl":[49.72,-65.609],"fl":[-14.685,-35.45]},{"y":17.042,"nl":[48.673,-63.852],"fl":[-16.679,-31.443]},{"y":17.498,"nl":[43.793,-61.687],"fl":[-21.052,-21.199]},{"y":18.344,"nl":[37.242,-52.128],"fl":[-13.787,-33.217]},{"y":18.8,"nl":[33.689,-45.601],"fl":[-14.873,-17.559]},{"y":18.8,"nl":[33.593,-45.759],"fl":[-14.873,-17.559]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-14.873,-17.559]},{"y":18.8,"nl":[33.496,-45.914],"fl":[4.063,-50.692]},{"y":18.8,"nl":[33.496,-45.914],"fl":[3.653,-39.307]}]},
    hopknee: {"a":[{"y":16.117,"nl":[50.951,-77.039],"fl":[26.089,-77.039],"ground":true},{"y":19.66,"nl":[66.12,-105.3],"fl":[-16.64,-32.72]}],"hit":{"y":19,"nl":[78,-120],"fl":[-14,-38]},"sm":{"y":19,"nl":[78,-120],"fl":[-14,-38]},"from":[66.12,-105.3],"ft":[{"y":16.656,"nl":[69.09,-119.34],"fl":[3.716,-57.778],"ground":true},{"y":16.64,"nl":[47.984,-71.945],"fl":[1.216,-55.527],"ground":true},{"y":16.625,"nl":[48.071,-72.096],"fl":[1.019,-55.446],"ground":true}],"rec":[{"y":18.634,"nl":[76.608,-119.897],"fl":[-11.232,-41.09],"ground":false},{"y":17.828,"nl":[73.545,-119.67],"fl":[-5.142,-47.889],"ground":false},{"y":17.022,"nl":[70.482,-119.443],"fl":[0.948,-54.688],"ground":false},{"y":16.656,"nl":[69.09,-119.34],"fl":[3.716,-57.778]},{"y":16.652,"nl":[54.595,-86.11],"fl":[3.731,-57.819]},{"y":16.644,"nl":[47.961,-71.905],"fl":[3.107,-57.3]},{"y":16.64,"nl":[47.984,-71.945],"fl":[1.216,-55.527]},{"y":16.638,"nl":[47.996,-71.965],"fl":[1.225,-55.55]},{"y":16.633,"nl":[48.025,-72.016],"fl":[1.246,-55.608]},{"y":16.627,"nl":[48.059,-72.076],"fl":[1.141,-55.551]},{"y":16.625,"nl":[48.071,-72.096],"fl":[1.019,-55.446]}]},
    riseelbow: {"a":[{"y":16.809,"nl":[46.997,-70.23],"fl":[23.233,-70.23],"ground":true}],"hit":{"y":18.9,"nl":[34.472,-39.164],"fl":[-1.082,-33.71],"ground":true},"sm":{"y":18.9,"nl":[34.472,-39.164],"fl":[-1.082,-33.71],"ground":true},"from":[-32,147],"ft":[{"y":18.8,"nl":[33.496,-45.914],"fl":[-9.692,-24.74],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[1.821,-37.624],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047],"ground":true}],"rec":[{"y":18.884,"nl":[33.879,-42.327],"fl":[-0.94,-34.025]},{"y":18.85,"nl":[33.083,-45.148],"fl":[-0.643,-34.685]},{"y":18.816,"nl":[33.365,-45.671],"fl":[-4.768,-30.579]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-9.692,-24.74]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-9.692,-24.74]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-9.692,-24.74]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-3.459,-32.215]},{"y":18.8,"nl":[33.496,-45.914],"fl":[1.821,-37.624]},{"y":18.8,"nl":[33.496,-45.914],"fl":[1.821,-37.624]},{"y":18.8,"nl":[33.496,-45.914],"fl":[1.821,-37.624]},{"y":18.8,"nl":[33.496,-45.914],"fl":[1.821,-37.624]},{"y":18.8,"nl":[33.496,-45.914],"fl":[6.655,-41.843]},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047]}]},
    sweep: {"a":[{"y":11.997,"nl":[72.18,-110.145],"fl":[41.117,-111.176],"ground":true}],"hit":{"y":11.7,"nl":[81,-11],"fl":[70.699,-113.592],"ground":true},"sm":{"y":11.7,"nl":[81,-11],"fl":[70.699,-113.592],"ground":true},"from":[72.18,-110.145],"ft":[{"y":11.4,"nl":[88.19,-88.162],"fl":[46.317,-116.385],"ground":true},{"y":12.449,"nl":[69.898,-106.929],"fl":[37.031,-106.929],"ground":true},{"y":12.332,"nl":[70.488,-107.769],"fl":[38.131,-108.066],"ground":true}],"rec":[{"y":11.653,"nl":[102.876,-73.612],"fl":[70.926,-113.92]},{"y":11.55,"nl":[87.285,-87.221],"fl":[71.423,-114.638]},{"y":11.447,"nl":[87.907,-87.869],"fl":[61.455,-120]},{"y":11.4,"nl":[88.19,-88.162],"fl":[46.317,-116.385]},{"y":11.564,"nl":[91.201,-110.553],"fl":[45.935,-115.242]},{"y":11.925,"nl":[72.544,-110.65],"fl":[45.061,-112.697]},{"y":12.285,"nl":[70.724,-108.105],"fl":[40.779,-109.217]},{"y":12.449,"nl":[69.898,-106.929],"fl":[37.031,-106.929]},{"y":12.449,"nl":[69.898,-106.929],"fl":[37.031,-106.929]},{"y":12.431,"nl":[69.989,-107.059],"fl":[37.07,-107.059]},{"y":12.391,"nl":[70.191,-107.346],"fl":[37.156,-107.346]},{"y":12.35,"nl":[70.397,-107.64],"fl":[37.668,-107.79]},{"y":12.332,"nl":[70.488,-107.769],"fl":[38.131,-108.066]}]},
    roundhouse: {"a":[{"y":16.927,"nl":[46.298,-69.01],"fl":[-6.684,-44.988],"ground":true},{"y":13.547,"nl":[64.381,-98.773],"fl":[-23.693,-46.316],"ground":true},{"y":14.027,"nl":[110,-120],"fl":[-14.001,-56.253],"ground":true},{"y":14.326,"nl":[135,-120],"fl":[-0.39,-69.754],"ground":true}],"hit":{"y":16.5,"nl":[110,-3],"fl":[-2.974,-52.292],"ground":true},"sm":{"y":16.5,"nl":[109,-9],"fl":[-2.974,-52.292],"ground":true},"from":[46.298,-69.01],"ft":[{"y":14.7,"nl":[100,-35],"fl":[-1.264,-66.452],"ground":true},{"y":14.317,"nl":[68.194,-82.918],"fl":[-5.29,-64.656],"ground":true},{"y":16.388,"nl":[49.429,-74.438],"fl":[-12.553,-41.959],"ground":true},{"y":18.371,"nl":[36.827,-52.049],"fl":[-16.976,-19.031],"ground":true},{"y":18.694,"nl":[34.353,-47.5],"fl":[-12.004,-22.787],"ground":true}],"rec":[{"y":16.033,"nl":[105.229,-37.181],"fl":[-1.099,-57.605]},{"y":15.167,"nl":[97.858,-33.634],"fl":[0.625,-65.274]},{"y":14.7,"nl":[100,-35],"fl":[-1.264,-66.452]},{"y":14.64,"nl":[105.455,-86.861],"fl":[-1.116,-66.995]},{"y":14.509,"nl":[67.062,-81.341],"fl":[-0.803,-68.162]},{"y":14.377,"nl":[67.841,-82.428],"fl":[-2.943,-66.798]},{"y":14.317,"nl":[68.194,-82.918],"fl":[-5.29,-64.656]},{"y":14.641,"nl":[69.816,-95.476],"fl":[-6.08,-61.688]},{"y":15.353,"nl":[55.095,-83.994],"fl":[-8.196,-54.552]},{"y":16.064,"nl":[51.245,-77.539],"fl":[-10.978,-46.282]},{"y":16.388,"nl":[49.429,-74.438],"fl":[-12.553,-41.959]},{"y":16.698,"nl":[47.647,-71.361],"fl":[-14.313,-37.349]},{"y":17.38,"nl":[43.53,-64.133],"fl":[-19.707,-24.269]},{"y":18.061,"nl":[39.045,-56.088],"fl":[-20.536,-16.687]},{"y":18.371,"nl":[36.827,-52.049],"fl":[-16.976,-19.031]},{"y":18.422,"nl":[36.448,-51.356],"fl":[-17.779,-17.287]},{"y":18.529,"nl":[35.64,-49.872],"fl":[-19.837,-12.881]},{"y":18.644,"nl":[34.749,-48.23],"fl":[-16.007,-17.598]},{"y":18.694,"nl":[34.353,-47.5],"fl":[-12.004,-22.787]}]},
    charge: {"a":[{"y":13.746,"nl":[63.378,-97.236],"fl":[-19.95,-50.262],"ground":true},{"y":16.678,"nl":[49.43,-69.912],"fl":[-14.19,-37.664],"ground":true}],"hit":{"y":15.5,"nl":[61.121,-49.698],"fl":[-14.259,-46.139],"ground":true},"sm":{"y":15.5,"nl":[61.121,-49.698],"fl":[-14.259,-46.139],"ground":true},"from":[-45,130],"ft":[{"y":16.247,"nl":[53.539,-72.185],"fl":[-11.839,-43.893],"ground":true},{"y":18.121,"nl":[38.908,-54.983],"fl":[-19.057,-18.395],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[1.703,-37.513],"ground":true}],"rec":[{"y":15.578,"nl":[69.291,-73.253],"fl":[-14.587,-45.175]},{"y":15.763,"nl":[61.691,-81.239],"fl":[-15.415,-42.795]},{"y":15.984,"nl":[55.102,-74.713],"fl":[-15.861,-40.623]},{"y":16.169,"nl":[54.006,-72.943],"fl":[-13.507,-42.352]},{"y":16.247,"nl":[53.539,-72.185],"fl":[-11.839,-43.893]},{"y":16.247,"nl":[53.539,-72.185],"fl":[-11.839,-43.893]},{"y":16.386,"nl":[52.021,-71.793],"fl":[-12.542,-41.987]},{"y":16.733,"nl":[48.579,-69.932],"fl":[-14.531,-36.792]},{"y":17.184,"nl":[45.07,-65.974],"fl":[-17.839,-28.65]},{"y":17.635,"nl":[42.209,-60.912],"fl":[-20.098,-21.417]},{"y":17.982,"nl":[39.88,-56.737],"fl":[-19.763,-18.671]},{"y":18.121,"nl":[38.908,-54.983],"fl":[-19.057,-18.395]},{"y":18.121,"nl":[38.908,-54.983],"fl":[-19.057,-18.395]},{"y":18.192,"nl":[38.305,-54.191],"fl":[-20.221,-15.862]},{"y":18.262,"nl":[37.651,-53.466],"fl":[-21.609,-12.886]},{"y":18.561,"nl":[35.394,-49.421],"fl":[-12.536,-30.16]},{"y":18.729,"nl":[34.073,-46.982],"fl":[2.341,-49.204]},{"y":18.8,"nl":[33.496,-45.914],"fl":[1.703,-37.513]},{"y":18.8,"nl":[33.496,-45.914],"fl":[1.703,-37.513]}]},
    launcher: {"a":[{"y":12.449,"nl":[69.898,-106.929],"fl":[37.031,-106.929],"ground":true},{"y":17.96,"nl":[39.741,-57.347],"fl":[-19.613,-19.115],"ground":true}],"hit":{"y":19.1,"nl":[32.609,-33.933],"fl":[-1.081,-31.537],"ground":true},"sm":{"y":19.1,"nl":[32.609,-33.933],"fl":[-1.081,-31.537],"ground":true},"from":[-53,72],"ft":[{"y":18.8,"nl":[33.496,-45.914],"fl":[-16.684,-14.818],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[-0.434,-35.416],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047],"ground":true}],"rec":[{"y":19.069,"nl":[32.591,-37.516],"fl":[-0.783,-32.189]},{"y":18.994,"nl":[32.148,-42.323],"fl":[-0.089,-33.715]},{"y":18.906,"nl":[32.613,-44.275],"fl":[4.411,-45.786]},{"y":18.831,"nl":[33.241,-45.441],"fl":[-0.041,-46.039]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-16.684,-14.818]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-16.684,-14.818]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-16.684,-14.817]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-16.684,-14.817]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-6.784,-35.204]},{"y":18.8,"nl":[33.496,-45.914],"fl":[3.021,-49.25]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-0.434,-35.416]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-0.434,-35.416]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-0.434,-35.416]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-0.434,-35.416]},{"y":18.8,"nl":[33.496,-45.914],"fl":[5.813,-47.961]},{"y":18.8,"nl":[33.496,-45.914],"fl":[14.234,-58.09]},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047]},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047]}]},
    slide: {"a":[{"y":12.364,"nl":[70.326,-107.54],"fl":[-37.68,-32.345],"ground":true}],"hit":{"y":10.8,"nl":[83,-7],"fl":[80.849,-116.813],"ground":true,"fit":false},"sm":{"y":10.8,"nl":[83,-7],"fl":[80.849,-116.813],"ground":true,"fit":false},"from":[70.326,-107.54],"ft":[{"y":13.994,"nl":[82.14,-36.32],"fl":[36.354,-96.405],"ground":true},{"y":13.599,"nl":[64.119,-98.373],"fl":[34.254,-98.373],"ground":true},{"y":12.26,"nl":[70.851,-108.283],"fl":[38.59,-108.684],"ground":true}],"rec":[{"y":11.299,"nl":[99.795,-41.597],"fl":[78.147,-113.505]},{"y":12.397,"nl":[92.296,-47.178],"fl":[72.345,-105.912]},{"y":13.495,"nl":[76.785,-29.543],"fl":[54.069,-102.364]},{"y":13.994,"nl":[82.14,-36.32],"fl":[36.354,-96.405]},{"y":13.994,"nl":[82.14,-36.32],"fl":[36.354,-96.405]},{"y":13.932,"nl":[93.634,-92.241],"fl":[36.54,-96.892]},{"y":13.796,"nl":[63.125,-96.847],"fl":[36.945,-97.96]},{"y":13.661,"nl":[63.807,-97.895],"fl":[35.721,-98.482]},{"y":13.599,"nl":[64.119,-98.373],"fl":[34.254,-98.373]},{"y":13.599,"nl":[64.119,-98.373],"fl":[34.254,-98.373]},{"y":13.39,"nl":[65.171,-99.972],"fl":[34.801,-99.972]},{"y":12.93,"nl":[67.482,-103.42],"fl":[35.938,-103.42]},{"y":12.469,"nl":[69.798,-106.785],"fl":[37.558,-106.987]},{"y":12.26,"nl":[70.851,-108.283],"fl":[38.59,-108.684]},{"y":12.26,"nl":[70.851,-108.283],"fl":[38.59,-108.684]}]},
    airknee: {"a":[{"y":22,"nl":[67,-120],"fl":[12,-83]}],"hit":{"y":20,"nl":[96,-120],"fl":[-48,-38]},"sm":{"y":20,"nl":[96,-120],"fl":[-48,-38]},"from":[67,-120],"ft":[{"y":20.54,"nl":[95.17,-120],"fl":[-28.56,-50.15]},{"y":21.28,"nl":[84.44,-120],"fl":[-1.92,-66.8]},{"y":22,"nl":[74,-119],"fl":[24,-83]}],"rec":[{"y":20.27,"nl":[95.585,-120],"fl":[-38.28,-44.075]},{"y":20.54,"nl":[95.17,-120],"fl":[-28.56,-50.15]},{"y":20.91,"nl":[89.805,-120],"fl":[-15.24,-58.475]},{"y":21.28,"nl":[84.44,-120],"fl":[-1.92,-66.8]},{"y":21.64,"nl":[79.22,-119.5],"fl":[11.04,-74.9]},{"y":22,"nl":[74,-119],"fl":[24,-83]}]},
    flipTap: {"a":[{"y":21,"nl":[86,-120],"fl":[22,-91]}],"hit":{"y":22,"nl":[145,-22],"fl":[-32,-22]},"sm":{"y":22,"nl":[145,-22],"fl":[-32,-22]},"from":[86,-120],"ft":[{"y":22,"nl":[125.83,-46.3],"fl":[-15.26,-40.63]},{"y":22,"nl":[99.56,-79.6],"fl":[7.68,-66.16]},{"y":22,"nl":[74,-112],"fl":[30,-91]}],"rec":[{"y":22,"nl":[140.03,-28.3],"fl":[-27.66,-26.83]},{"y":22,"nl":[130.8,-40],"fl":[-19.6,-35.8]},{"y":22,"nl":[125.83,-46.3],"fl":[-15.26,-40.63]},{"y":22,"nl":[119.019,-54.933],"fl":[-9.313,-47.249]},{"y":22,"nl":[106.371,-70.967],"fl":[1.733,-59.541]},{"y":22,"nl":[99.56,-79.6],"fl":[7.68,-66.16]},{"y":22,"nl":[92.933,-88],"fl":[13.467,-72.6]},{"y":22,"nl":[80.627,-103.6],"fl":[24.213,-84.56]},{"y":22,"nl":[74,-112],"fl":[30,-91]}]},
    stomp: {"a":[{"y":22,"nl":[93,-120],"fl":[58,-110]}],"hit":{"y":23,"nl":[13,-8],"fl":[74,-120]},"sm":{"y":23,"nl":[13,-8],"fl":[74,-120]},"from":[93,-120],"ft":[{"y":22.73,"nl":[18.94,-20.69],"fl":[69.68,-120]},{"y":22.36,"nl":[27.08,-38.08],"fl":[63.76,-116.16]},{"y":22,"nl":[35,-55],"fl":[58,-105]}],"rec":[{"y":22.93,"nl":[14.54,-11.29],"fl":[72.88,-120]},{"y":22.8,"nl":[17.4,-17.4],"fl":[70.8,-120]},{"y":22.73,"nl":[18.94,-20.69],"fl":[69.68,-120]},{"y":22.545,"nl":[23.01,-29.385],"fl":[66.72,-118.08]},{"y":22.36,"nl":[27.08,-38.08],"fl":[63.76,-116.16]},{"y":22.267,"nl":[29.133,-42.467],"fl":[62.267,-113.267]},{"y":22.093,"nl":[32.947,-50.613],"fl":[59.493,-107.893]},{"y":22,"nl":[35,-55],"fl":[58,-105]}]},
    airkick: {"a":[{"y":22,"nl":[92,-120],"fl":[16,-90]}],"hit":{"y":22,"nl":[98,-6],"fl":[-34,-24]},"sm":{"y":22,"nl":[98,-6],"fl":[-34,-24]},"from":[92,-120],"ft":[{"y":22,"nl":[90.71,-35.7],"fl":[-16.18,-40.2]},{"y":22,"nl":[80.72,-76.4],"fl":[8.24,-62.4]},{"y":22,"nl":[71,-116],"fl":[32,-84]}],"rec":[{"y":22,"nl":[96.11,-13.7],"fl":[-29.38,-28.2]},{"y":22,"nl":[92.6,-28],"fl":[-20.8,-36]},{"y":22,"nl":[90.71,-35.7],"fl":[-16.18,-40.2]},{"y":22,"nl":[89.149,-42.059],"fl":[-12.364,-43.669]},{"y":22,"nl":[85.715,-56.05],"fl":[-3.97,-51.3]},{"y":22,"nl":[82.281,-70.041],"fl":[4.424,-58.931]},{"y":22,"nl":[80.72,-76.4],"fl":[8.24,-62.4]},{"y":22,"nl":[78.2,-86.667],"fl":[14.4,-68]},{"y":22,"nl":[73.52,-105.733],"fl":[25.84,-78.4]},{"y":22,"nl":[71,-116],"fl":[32,-84]}]},
    scissorFlip: {"a":[{"y":21,"nl":[91,-120],"fl":[88,-120]}],"hit":{"y":22,"nl":[155,-8],"fl":[92,-120]},"sm":{"y":22,"nl":[155,-8],"fl":[92,-120]},"from":[91,-120],"ft":[{"y":22,"nl":[135.83,-39.05],"fl":[81.47,-116.76]},{"y":22,"nl":[109.56,-81.6],"fl":[67.04,-112.32]},{"y":22,"nl":[84,-120],"fl":[53,-108]}],"rec":[{"y":22,"nl":[152.005,-12.852],"fl":[90.355,-119.494]},{"y":22,"nl":[145.415,-23.525],"fl":[86.735,-118.38]},{"y":22,"nl":[138.825,-34.198],"fl":[83.115,-117.266]},{"y":22,"nl":[135.83,-39.05],"fl":[81.47,-116.76]},{"y":22,"nl":[131.725,-45.698],"fl":[79.215,-116.066]},{"y":22,"nl":[122.695,-60.325],"fl":[74.255,-114.54]},{"y":22,"nl":[113.665,-74.952],"fl":[69.295,-113.014]},{"y":22,"nl":[109.56,-81.6],"fl":[67.04,-112.32]},{"y":22,"nl":[105.566,-87.6],"fl":[64.846,-111.645]},{"y":22,"nl":[96.78,-100.8],"fl":[60.02,-110.16]},{"y":22,"nl":[87.994,-114],"fl":[55.194,-108.675]},{"y":22,"nl":[84,-120],"fl":[53,-108]}]},
    divekick: {"a":[{"y":21,"nl":[106,-120],"fl":[60,-105]}],"hit":{"y":23,"nl":[36,-5],"fl":[83,-120]},"sm":{"y":23,"nl":[36,-5],"fl":[83,-120]},"from":[106,-120],"ft":[{"y":22.73,"nl":[41.13,-23.09],"fl":[90.29,-120]},{"y":22.36,"nl":[48.16,-47.88],"fl":[78.36,-120]},{"y":22,"nl":[55,-72],"fl":[60,-112]}],"rec":[{"y":22.93,"nl":[37.33,-9.69],"fl":[84.89,-120]},{"y":22.8,"nl":[39.8,-18.4],"fl":[88.4,-120]},{"y":22.73,"nl":[41.13,-23.09],"fl":[90.29,-120]},{"y":22.672,"nl":[42.228,-26.963],"fl":[88.426,-120]},{"y":22.545,"nl":[44.645,-35.485],"fl":[84.325,-120]},{"y":22.418,"nl":[47.062,-44.007],"fl":[80.224,-120]},{"y":22.36,"nl":[48.16,-47.88],"fl":[78.36,-120]},{"y":22.267,"nl":[49.933,-54.133],"fl":[73.6,-117.926]},{"y":22.093,"nl":[53.227,-65.747],"fl":[64.76,-114.074]},{"y":22,"nl":[55,-72],"fl":[60,-112]}]},
    airround: {"a":[{"y":22,"nl":[104,-120],"fl":[26,-108]},{"y":21.66,"nl":[98.72,-47.56],"fl":[-5.3,-70.28]}],"hit":{"y":21,"nl":[104,-4],"fl":[-35,-32]},"sm":{"y":21,"nl":[104,-4],"fl":[-35,-32]},"from":[104,-120],"ft":[{"y":21.27,"nl":[99.41,-36.94],"fl":[-16.91,-50.09]},{"y":21.64,"nl":[93.12,-82.08],"fl":[7.88,-74.88]},{"y":22,"nl":[87,-120],"fl":[32,-99]}],"rec":[{"y":21.042,"nl":[103.283,-9.147],"fl":[-32.173,-34.827]},{"y":21.135,"nl":[101.705,-20.47],"fl":[-25.955,-41.045]},{"y":21.228,"nl":[100.127,-31.793],"fl":[-19.737,-47.263]},{"y":21.27,"nl":[99.41,-36.94],"fl":[-16.91,-50.09]},{"y":21.27,"nl":[99.41,-36.94],"fl":[-16.91,-50.09]},{"y":21.328,"nl":[98.427,-43.993],"fl":[-13.037,-53.963]},{"y":21.455,"nl":[96.265,-59.51],"fl":[-4.515,-62.485]},{"y":21.582,"nl":[94.103,-75.027],"fl":[4.007,-71.007]},{"y":21.64,"nl":[93.12,-82.08],"fl":[7.88,-74.88]},{"y":21.64,"nl":[93.12,-82.08],"fl":[7.88,-74.88]},{"y":21.696,"nl":[92.164,-88.005],"fl":[11.649,-78.649]},{"y":21.82,"nl":[90.06,-101.04],"fl":[19.94,-86.94]},{"y":21.944,"nl":[87.956,-114.075],"fl":[28.231,-95.231]},{"y":22,"nl":[87,-120],"fl":[32,-99]},{"y":22,"nl":[87,-120],"fl":[32,-99]}]},
    overheadFlip: {"a":[{"y":20,"nl":[84,-120],"fl":[84,-120]},{"y":22,"nl":[128.36,-80.6],"fl":[19.52,-62.06]}],"hit":{"y":22,"nl":[164,-8],"fl":[-28,-35]},"sm":{"y":22,"nl":[164,-8],"fl":[-28,-35]},"from":[84,-120],"ft":[{"y":22,"nl":[142.67,-38.24],"fl":[-12.88,-52.01]},{"y":22,"nl":[113.44,-79.68],"fl":[7.84,-75.32]},{"y":22,"nl":[85,-120],"fl":[28,-98]}],"rec":[{"y":22,"nl":[160.667,-12.725],"fl":[-25.637,-37.658]},{"y":22,"nl":[153.335,-23.12],"fl":[-20.44,-43.505]},{"y":22,"nl":[146.003,-33.515],"fl":[-15.243,-49.352]},{"y":22,"nl":[142.67,-38.24],"fl":[-12.88,-52.01]},{"y":22,"nl":[142.67,-38.24],"fl":[-12.88,-52.01]},{"y":22,"nl":[138.103,-44.715],"fl":[-9.643,-55.652]},{"y":22,"nl":[128.055,-58.96],"fl":[-2.52,-63.665]},{"y":22,"nl":[118.007,-73.205],"fl":[4.602,-71.678]},{"y":22,"nl":[113.44,-79.68],"fl":[7.84,-75.32]},{"y":22,"nl":[113.44,-79.68],"fl":[7.84,-75.32]},{"y":22,"nl":[108.996,-85.98],"fl":[10.99,-78.864]},{"y":22,"nl":[99.22,-99.84],"fl":[17.92,-86.66]},{"y":22,"nl":[89.444,-113.7],"fl":[24.85,-94.456]},{"y":22,"nl":[85,-120],"fl":[28,-98]},{"y":22,"nl":[85,-120],"fl":[28,-98]}]},
    heeldrop: {"a":[{"y":21,"nl":[94,-120],"fl":[38,-112]},{"y":23,"nl":[111.92,-12.6],"fl":[46.52,-101.08]}],"hit":{"y":23,"nl":[38,-6],"fl":[86,-120]},"sm":{"y":23,"nl":[38,-6],"fl":[86,-120]},"from":[94,-120],"ft":[{"y":22.73,"nl":[38.54,-17.88],"fl":[83.42,-120]},{"y":22.36,"nl":[39.28,-34.16],"fl":[63.44,-111.28]},{"y":22,"nl":[40,-50],"fl":[44,-94]}],"rec":[{"y":22.972,"nl":[38.056,-7.236],"fl":[85.732,-120]},{"y":22.905,"nl":[38.19,-10.182],"fl":[85.092,-120]},{"y":22.825,"nl":[38.35,-13.698],"fl":[84.328,-120]},{"y":22.758,"nl":[38.484,-16.644],"fl":[83.688,-120]},{"y":22.73,"nl":[38.54,-17.88],"fl":[83.42,-120]},{"y":22.73,"nl":[38.54,-17.88],"fl":[83.42,-120]},{"y":22.672,"nl":[38.656,-20.424],"fl":[80.298,-118.637]},{"y":22.545,"nl":[38.91,-26.02],"fl":[73.43,-115.64]},{"y":22.418,"nl":[39.164,-31.616],"fl":[66.562,-112.642]},{"y":22.36,"nl":[39.28,-34.16],"fl":[63.44,-111.28]},{"y":22.36,"nl":[39.28,-34.16],"fl":[63.44,-111.28]},{"y":22.323,"nl":[39.355,-35.807],"fl":[61.418,-109.483]},{"y":22.233,"nl":[39.533,-39.736],"fl":[56.597,-105.197]},{"y":22.127,"nl":[39.747,-44.424],"fl":[50.843,-100.083]},{"y":22.037,"nl":[39.925,-48.353],"fl":[46.022,-95.797]},{"y":22,"nl":[40,-50],"fl":[44,-94]},{"y":22,"nl":[40,-50],"fl":[44,-94]}]},
    cross: {"a":[{"y":18.8,"nl":[33.496,-45.914],"fl":[1.001,-36.839],"ground":true}],"hit":{"y":17.1,"nl":[50.753,-48.08],"fl":[-9.32,-40.531],"ground":true},"sm":{"y":17.1,"nl":[50.753,-48.08],"fl":[-9.32,-40.531],"ground":true},"from":[-38,100],"ft":[{"y":18.469,"nl":[36.844,-49.575],"fl":[-20.23,-12.906],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[-3.512,-32.156],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[10.47,-44.66],"ground":true}],"rec":[{"y":17.785,"nl":[41.777,-58.453],"fl":[-14.373,-28.321]},{"y":18.469,"nl":[36.844,-49.575],"fl":[-20.23,-12.906]},{"y":18.469,"nl":[36.298,-50.43],"fl":[-20.229,-12.908]},{"y":18.714,"nl":[34.193,-47.205],"fl":[-6.455,-39.245]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-3.512,-32.156]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-3.512,-32.157]},{"y":18.8,"nl":[33.496,-45.914],"fl":[10.47,-44.66]}]},
    closeelbow: {"a":[{"y":18.8,"nl":[33.496,-45.914],"fl":[-4.813,-30.693],"ground":true}],"hit":{"y":16.7,"nl":[53.837,-51.846],"fl":[0.445,-54.323],"ground":true},"sm":{"y":16.7,"nl":[53.837,-51.846],"fl":[0.445,-54.323],"ground":true},"from":[-42,142],"ft":[{"y":18.129,"nl":[38.862,-54.867],"fl":[-13.478,-26.398],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[-6.045,-29.26],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[5.58,-40.967],"ground":true}],"rec":[{"y":17.071,"nl":[54.707,-74.423],"fl":[-1.284,-49.756]},{"y":17.759,"nl":[41.402,-59.438],"fl":[-6.448,-38.539]},{"y":18.129,"nl":[38.862,-54.867],"fl":[-13.478,-26.398]},{"y":18.465,"nl":[36.126,-50.765],"fl":[-17.874,-16.686]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-6.045,-29.26]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-6.045,-29.26]},{"y":18.8,"nl":[33.496,-45.914],"fl":[4.527,-49.758]},{"y":18.8,"nl":[33.496,-45.914],"fl":[5.58,-40.967]}]},
    snapkick: {"a":[{"y":18.8,"nl":[89,-120],"fl":[15.12,-47.433],"ground":true}],"hit":{"y":18.2,"nl":[103,-7],"fl":[-1.148,-40.472],"ground":true},"sm":{"y":18.2,"nl":[103,-7],"fl":[-1.148,-40.472],"ground":true},"from":[89,-120],"ft":[{"y":18.469,"nl":[81.13,-13.21],"fl":[-1.569,-37.53],"ground":true},{"y":18.8,"nl":[51.16,-21.72],"fl":[5.038,-40.511],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[12.203,-45.782],"ground":true}],"rec":[{"y":18.242,"nl":[100.931,-27.204],"fl":[-1.443,-39.784]},{"y":18.334,"nl":[82.4,-14.96],"fl":[-2.11,-38.235]},{"y":18.427,"nl":[81.539,-13.783],"fl":[-2.027,-37.449]},{"y":18.469,"nl":[81.13,-13.21],"fl":[-1.569,-37.53]},{"y":18.469,"nl":[81.13,-13.21],"fl":[-1.569,-37.53]},{"y":18.521,"nl":[85.86,-49.336],"fl":[-1.974,-36.604]},{"y":18.634,"nl":[53.356,-25.447],"fl":[-2.898,-34.51]},{"y":18.748,"nl":[51.88,-22.954],"fl":[1.015,-37.385]},{"y":18.8,"nl":[51.16,-21.72],"fl":[5.038,-40.511]},{"y":18.8,"nl":[58.064,-60.644],"fl":[5.038,-40.511]},{"y":18.8,"nl":[33.496,-45.914],"fl":[5.038,-40.511]},{"y":18.8,"nl":[33.496,-45.914],"fl":[8.751,-43.449]},{"y":18.8,"nl":[33.496,-45.914],"fl":[12.203,-45.782]},{"y":18.8,"nl":[33.496,-45.914],"fl":[12.203,-45.782]}]},
    driveknee: {"a":[{"y":18.8,"nl":[33.496,-45.914],"fl":[12.418,-45.914],"ground":true}],"hit":{"y":18,"nl":[100,-120],"fl":[-1.036,-42.372],"ground":true},"sm":{"y":18,"nl":[100,-120],"fl":[-1.036,-42.372],"ground":true},"from":[33.496,-45.914],"ft":[{"y":18.8,"nl":[87.53,-120],"fl":[3.457,-39.131],"ground":true},{"y":18.8,"nl":[64.96,-98.68],"fl":[9.327,-43.865],"ground":true},{"y":18.8,"nl":[43,-76],"fl":[14.571,-47.146],"ground":true}],"rec":[{"y":18.207,"nl":[91.992,-120],"fl":[-2.448,-39.046]},{"y":18.593,"nl":[88.118,-120],"fl":[-2.552,-35.288]},{"y":18.8,"nl":[87.53,-120],"fl":[3.457,-39.131]},{"y":18.8,"nl":[70.539,-104.811],"fl":[3.457,-39.131]},{"y":18.8,"nl":[64.96,-98.68],"fl":[5.049,-40.52]},{"y":18.8,"nl":[64.96,-98.68],"fl":[9.327,-43.865]},{"y":18.8,"nl":[53.834,-91.757],"fl":[9.327,-43.866]},{"y":18.8,"nl":[43,-76],"fl":[10.742,-44.843]},{"y":18.8,"nl":[43,-76],"fl":[14.571,-47.146]}]},
    risepalm: {"a":[{"y":14.132,"nl":[61.423,-94.197],"fl":[32.774,-94.197],"ground":true}],"hit":{"y":19,"nl":[33.697,-35.329],"fl":[-0.753,-32.977],"ground":true},"sm":{"y":19,"nl":[33.697,-35.329],"fl":[-0.753,-32.977],"ground":true},"from":[-42,85],"ft":[{"y":18.8,"nl":[33.496,-45.914],"fl":[-8.083,-26.786],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[2.112,-37.898],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[10.47,-44.66],"ground":true}],"rec":[{"y":18.979,"nl":[42.802,-55.503],"fl":[-0.561,-33.4]},{"y":18.93,"nl":[38.269,-53.505],"fl":[-0.123,-34.369]},{"y":18.87,"nl":[32.916,-44.838],"fl":[-0.462,-34.66]},{"y":18.821,"nl":[33.324,-45.594],"fl":[-4.818,-30.469]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-8.083,-26.786]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-8.083,-26.786]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-8.083,-26.786]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-8.083,-26.786]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-8.083,-26.786]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-5.14,-30.317]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-0.278,-35.574]},{"y":18.8,"nl":[33.496,-45.914],"fl":[2.112,-37.898]},{"y":18.8,"nl":[33.496,-45.914],"fl":[2.112,-37.898]},{"y":18.8,"nl":[33.496,-45.914],"fl":[2.112,-37.898]},{"y":18.8,"nl":[33.496,-45.914],"fl":[2.112,-37.898]},{"y":18.8,"nl":[33.496,-45.914],"fl":[3.053,-38.767]},{"y":18.8,"nl":[33.496,-45.914],"fl":[7.69,-42.653]},{"y":18.8,"nl":[33.496,-45.914],"fl":[10.47,-44.66]},{"y":18.8,"nl":[33.496,-45.914],"fl":[10.47,-44.66]}]},
    pivothook: {"a":[{"y":18.379,"nl":[36.768,-51.94],"fl":[-18.031,-17.35],"ground":true}],"hit":{"y":16.8,"nl":[53.126,-53.727],"fl":[-2.453,-50.612],"ground":true},"sm":{"y":16.8,"nl":[53.126,-53.727],"fl":[-2.453,-50.612],"ground":true},"from":[-80,105],"ft":[{"y":18.155,"nl":[39.194,-53.815],"fl":[-18.527,-18.869],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[-7.098,-27.998],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[6.839,-41.99],"ground":true}],"rec":[{"y":17.012,"nl":[57.917,-73.152],"fl":[-3.487,-47.892]},{"y":17.478,"nl":[43.817,-62.046],"fl":[-6.094,-41.295]},{"y":17.943,"nl":[40.697,-56.512],"fl":[-12.422,-29.528]},{"y":18.155,"nl":[39.194,-53.815],"fl":[-18.527,-18.869]},{"y":18.155,"nl":[39.194,-53.815],"fl":[-18.527,-18.869]},{"y":18.256,"nl":[38.071,-53.05],"fl":[-20.199,-15.237]},{"y":18.31,"nl":[37.274,-52.866],"fl":[-21.299,-12.883]},{"y":18.699,"nl":[34.313,-47.426],"fl":[-4.317,-43.119]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-7.098,-27.998]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-7.098,-27.998]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-7.098,-27.998]},{"y":18.8,"nl":[33.496,-45.914],"fl":[8.167,-54.192]},{"y":18.8,"nl":[33.496,-45.914],"fl":[6.839,-41.99]},{"y":18.8,"nl":[33.496,-45.914],"fl":[6.839,-41.99]}]},
    thrustkick: {"a":[{"y":18.8,"nl":[105,-120],"fl":[15.12,-47.433],"ground":true}],"hit":{"y":17.3,"nl":[99,-4],"fl":[-3.102,-46.047],"ground":true},"sm":{"y":17.3,"nl":[99,-4],"fl":[-3.102,-46.047],"ground":true},"from":[105,-120],"ft":[{"y":17.376,"nl":[77.94,-11.56],"fl":[-2.756,-45.804],"ground":true},{"y":18.329,"nl":[34.064,-12.898],"fl":[2.134,-42.525],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047],"ground":true}],"rec":[{"y":17.306,"nl":[102.065,-22.736],"fl":[-3.135,-45.964]},{"y":17.32,"nl":[90.755,-24.191],"fl":[-3.212,-45.769]},{"y":17.338,"nl":[78.393,-12.243],"fl":[-3.312,-45.518]},{"y":17.357,"nl":[78.172,-11.911],"fl":[-3.218,-45.467]},{"y":17.371,"nl":[78.005,-11.659],"fl":[-2.925,-45.668]},{"y":17.376,"nl":[77.94,-11.56],"fl":[-2.756,-45.804]},{"y":17.376,"nl":[77.94,-11.56],"fl":[-2.756,-45.804]},{"y":17.476,"nl":[87.92,-54.393],"fl":[-3.322,-44.392]},{"y":17.712,"nl":[58.164,-48.213],"fl":[-4.764,-40.852]},{"y":17.994,"nl":[40.112,-24.036],"fl":[-5.455,-37.64]},{"y":18.23,"nl":[36.239,-16.968],"fl":[-0.91,-40.443]},{"y":18.329,"nl":[34.064,-12.898],"fl":[2.134,-42.525]},{"y":18.329,"nl":[34.064,-12.898],"fl":[2.134,-42.525]},{"y":18.364,"nl":[49.054,-48.231],"fl":[1.894,-41.971]},{"y":18.451,"nl":[46.208,-59.712],"fl":[1.282,-40.564]},{"y":18.565,"nl":[35.364,-49.364],"fl":[0.441,-38.644]},{"y":18.678,"nl":[34.48,-47.735],"fl":[9.472,-54.89]},{"y":18.765,"nl":[33.782,-46.444],"fl":[14.65,-57.768]},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047]},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047]}]},
    aircross: {"a":[{"y":22,"nl":[71,-120],"fl":[16,-91]}],"hit":{"y":22,"nl":[68,-111],"fl":[-32,-34]},"sm":{"y":22,"nl":[68,-111],"fl":[-32,-34]},"from":[-44,108],"ft":[{"y":22,"nl":[66.92,-110.19],"fl":[-17.96,-46.42]},{"y":22,"nl":[65.44,-109.08],"fl":[1.28,-63.44]},{"y":22,"nl":[64,-108],"fl":[20,-80]}],"rec":[{"y":22,"nl":[67.46,-110.595],"fl":[-24.98,-40.21]},{"y":22,"nl":[66.92,-110.19],"fl":[-17.96,-46.42]},{"y":22,"nl":[66.536,-109.902],"fl":[-12.972,-50.833]},{"y":22,"nl":[65.824,-109.368],"fl":[-3.708,-59.027]},{"y":22,"nl":[65.44,-109.08],"fl":[1.28,-63.44]},{"y":22,"nl":[64.72,-108.54],"fl":[10.64,-71.72]},{"y":22,"nl":[64,-108],"fl":[20,-80]}]},
    airsnap: {"a":[{"y":22,"nl":[96,-120],"fl":[16,-91]}],"hit":{"y":20,"nl":[128,-5],"fl":[-36,-30]},"sm":{"y":20,"nl":[128,-5],"fl":[-36,-30]},"from":[96,-120],"ft":[{"y":20.54,"nl":[116.39,-36.05],"fl":[-20.34,-45.93]},{"y":21.28,"nl":[100.48,-78.6],"fl":[1.12,-67.76]},{"y":22,"nl":[85,-120],"fl":[22,-89]}],"rec":[{"y":20.14,"nl":[124.99,-13.05],"fl":[-31.94,-34.13]},{"y":20.4,"nl":[119.4,-28],"fl":[-24.4,-41.8]},{"y":20.54,"nl":[116.39,-36.05],"fl":[-20.34,-45.93]},{"y":20.656,"nl":[113.904,-42.698],"fl":[-16.987,-49.341]},{"y":20.91,"nl":[108.435,-57.325],"fl":[-9.61,-56.845]},{"y":21.164,"nl":[102.966,-71.952],"fl":[-2.233,-64.349]},{"y":21.28,"nl":[100.48,-78.6],"fl":[1.12,-67.76]},{"y":21.467,"nl":[96.467,-89.333],"fl":[6.533,-73.267]},{"y":21.813,"nl":[89.013,-109.267],"fl":[16.587,-83.493]},{"y":22,"nl":[85,-120],"fl":[22,-89]}]},
    airelbow: {"a":[{"y":22,"nl":[73,-118],"fl":[27,-93]}],"hit":{"y":22,"nl":[88,-120],"fl":[-40,-43]},"sm":{"y":22,"nl":[88,-120],"fl":[-40,-43]},"from":[-47,148],"ft":[{"y":22,"nl":[84.76,-120],"fl":[-24.61,-53.8]},{"y":22,"nl":[80.32,-120],"fl":[-3.52,-68.6]},{"y":22,"nl":[76,-119],"fl":[17,-83]}],"rec":[{"y":22,"nl":[87.16,-120],"fl":[-36.01,-45.8]},{"y":22,"nl":[85.6,-120],"fl":[-28.6,-51]},{"y":22,"nl":[84.76,-120],"fl":[-24.61,-53.8]},{"y":22,"nl":[84.066,-120],"fl":[-21.315,-56.112]},{"y":22,"nl":[82.54,-120],"fl":[-14.065,-61.2]},{"y":22,"nl":[81.014,-120],"fl":[-6.815,-66.287]},{"y":22,"nl":[80.32,-120],"fl":[-3.52,-68.6]},{"y":22,"nl":[79.2,-119.741],"fl":[1.8,-72.333]},{"y":22,"nl":[77.12,-119.259],"fl":[11.68,-79.267]},{"y":22,"nl":[76,-119],"fl":[17,-83]}]},
    scissorlift: {"a":[{"y":21,"nl":[80,-120],"fl":[60,-120]}],"hit":{"y":22,"nl":[155,-7],"fl":[71,-116]},"sm":{"y":22,"nl":[155,-7],"fl":[71,-116]},"from":[80,-120],"ft":[{"y":22,"nl":[141.5,-32.11],"fl":[69.92,-113.84]},{"y":22,"nl":[123,-66.52],"fl":[68.44,-110.88]},{"y":22,"nl":[105,-100],"fl":[67,-108]}],"rec":[{"y":22,"nl":[152.891,-10.923],"fl":[70.831,-115.662]},{"y":22,"nl":[148.25,-19.555],"fl":[70.46,-114.92]},{"y":22,"nl":[143.609,-28.187],"fl":[70.089,-114.178]},{"y":22,"nl":[141.5,-32.11],"fl":[69.92,-113.84]},{"y":22,"nl":[141.5,-32.11],"fl":[69.92,-113.84]},{"y":22,"nl":[138.609,-37.487],"fl":[69.689,-113.377]},{"y":22,"nl":[132.25,-49.315],"fl":[69.18,-112.36]},{"y":22,"nl":[125.891,-61.143],"fl":[68.671,-111.342]},{"y":22,"nl":[123,-66.52],"fl":[68.44,-110.88]},{"y":22,"nl":[120.188,-71.751],"fl":[68.215,-110.43]},{"y":22,"nl":[114,-83.26],"fl":[67.72,-109.44]},{"y":22,"nl":[107.813,-94.769],"fl":[67.225,-108.45]},{"y":22,"nl":[105,-100],"fl":[67,-108]},{"y":22,"nl":[105,-100],"fl":[67,-108]}]},
    airbackfist: {"a":[{"y":22,"nl":[80,-120],"fl":[30,-96]}],"hit":{"y":21,"nl":[90,-120],"fl":[-46,-34]},"sm":{"y":21,"nl":[90,-120],"fl":[-46,-34]},"from":[-56,137],"ft":[{"y":21.27,"nl":[86.49,-120],"fl":[-29.26,-47.23]},{"y":21.64,"nl":[81.68,-120],"fl":[-6.32,-65.36]},{"y":22,"nl":[77,-120],"fl":[16,-83]}],"rec":[{"y":21.042,"nl":[89.452,-120],"fl":[-43.384,-36.067]},{"y":21.135,"nl":[88.245,-120],"fl":[-37.63,-40.615]},{"y":21.228,"nl":[87.038,-120],"fl":[-31.876,-45.163]},{"y":21.27,"nl":[86.49,-120],"fl":[-29.26,-47.23]},{"y":21.27,"nl":[86.49,-120],"fl":[-29.26,-47.23]},{"y":21.328,"nl":[85.738,-120],"fl":[-25.676,-50.063]},{"y":21.455,"nl":[84.085,-120],"fl":[-17.79,-56.295]},{"y":21.582,"nl":[82.432,-120],"fl":[-9.904,-62.527]},{"y":21.64,"nl":[81.68,-120],"fl":[-6.32,-65.36]},{"y":21.696,"nl":[80.949,-120],"fl":[-2.833,-68.116]},{"y":21.82,"nl":[79.34,-120],"fl":[4.84,-74.18]},{"y":21.944,"nl":[77.731,-120],"fl":[12.513,-80.244]},{"y":22,"nl":[77,-120],"fl":[16,-83]},{"y":22,"nl":[77,-120],"fl":[16,-83]}]},
    axekick: {"a":[{"y":23,"nl":[167,-12],"fl":[32,-105]}],"hit":{"y":23,"nl":[40,-5],"fl":[87,-120]},"sm":{"y":23,"nl":[40,-5],"fl":[87,-120]},"from":[167,-12],"ft":[{"y":22.73,"nl":[38.92,-16.61],"fl":[80.85,-120]},{"y":22.36,"nl":[37.44,-32.52],"fl":[64.2,-112.6]},{"y":22,"nl":[36,-48],"fl":[48,-100]}],"rec":[{"y":22.972,"nl":[39.888,-6.207],"fl":[86.36,-120]},{"y":22.905,"nl":[39.62,-9.087],"fl":[84.835,-120]},{"y":22.825,"nl":[39.3,-12.523],"fl":[83.015,-120]},{"y":22.758,"nl":[39.032,-15.403],"fl":[81.49,-120]},{"y":22.73,"nl":[38.92,-16.61],"fl":[80.85,-120]},{"y":22.73,"nl":[38.92,-16.61],"fl":[80.85,-120]},{"y":22.703,"nl":[38.81,-17.789],"fl":[79.617,-119.452]},{"y":22.634,"nl":[38.536,-20.735],"fl":[76.533,-118.081]},{"y":22.545,"nl":[38.18,-24.565],"fl":[72.525,-116.3]},{"y":22.456,"nl":[37.824,-28.395],"fl":[68.517,-114.519]},{"y":22.387,"nl":[37.55,-31.341],"fl":[65.433,-113.148]},{"y":22.36,"nl":[37.44,-32.52],"fl":[64.2,-112.6]},{"y":22.36,"nl":[37.44,-32.52],"fl":[64.2,-112.6]},{"y":22.323,"nl":[37.29,-34.13],"fl":[62.515,-111.29]},{"y":22.233,"nl":[36.933,-37.969],"fl":[58.498,-108.165]},{"y":22.127,"nl":[36.507,-42.551],"fl":[53.702,-104.435]},{"y":22.037,"nl":[36.15,-46.39],"fl":[49.685,-101.31]},{"y":22,"nl":[36,-48],"fl":[48,-100]},{"y":22,"nl":[36,-48],"fl":[48,-100]}]},
    liftPalm: {"a":[{"y":12.449,"nl":[69.898,-106.929],"fl":[37.031,-106.929],"ground":true},{"y":18.419,"nl":[36.471,-51.397],"fl":[-19.712,-14.289],"ground":true}],"hit":{"y":19.1,"nl":[32.609,-33.933],"fl":[-1.081,-31.537],"ground":true},"sm":{"y":19.1,"nl":[32.609,-33.933],"fl":[-1.081,-31.537],"ground":true},"from":[-49,75],"ft":[{"y":18.8,"nl":[33.496,-45.914],"fl":[-16.684,-14.818],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[-0.434,-35.416],"ground":true},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047],"ground":true}],"rec":[{"y":19.053,"nl":[32.505,-38.881],"fl":[-0.632,-32.52]},{"y":18.95,"nl":[32.239,-43.577],"fl":[0.303,-34.579]},{"y":18.847,"nl":[33.108,-45.195],"fl":[2.297,-48.671]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-16.684,-14.818]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-16.684,-14.817]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-2.369,-43.045]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-0.434,-35.416]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-0.434,-35.416]},{"y":18.8,"nl":[33.496,-45.914],"fl":[-0.434,-35.416]},{"y":18.8,"nl":[33.496,-45.914],"fl":[12.954,-57.747]},{"y":18.8,"nl":[33.496,-45.914],"fl":[11.049,-45.047]}]},
    flightJab: {"a":[{"y":22,"nl":[55,-102],"fl":[-25,-59]}],"hit":{"y":22,"nl":[77,-120],"fl":[-51,-17]},"sm":{"y":22,"nl":[77,-120],"fl":[-51,-17]},"from":[-43,109],"ft":[{"y":22,"nl":[76.73,-119.65],"fl":[-30.21,-36.44]},{"y":22,"nl":[76.36,-117.8],"fl":[-1.72,-63.08]},{"y":22,"nl":[76,-116],"fl":[26,-89]}],"rec":[{"y":22,"nl":[76.958,-119.945],"fl":[-47.752,-20.037]},{"y":22,"nl":[76.865,-119.825],"fl":[-40.605,-26.72]},{"y":22,"nl":[76.772,-119.705],"fl":[-33.458,-33.402]},{"y":22,"nl":[76.73,-119.65],"fl":[-30.21,-36.44]},{"y":22,"nl":[76.672,-119.361],"fl":[-25.758,-40.602]},{"y":22,"nl":[76.545,-118.725],"fl":[-15.965,-49.76]},{"y":22,"nl":[76.418,-118.089],"fl":[-6.172,-58.917]},{"y":22,"nl":[76.36,-117.8],"fl":[-1.72,-63.08]},{"y":22,"nl":[76.304,-117.519],"fl":[2.611,-67.13]},{"y":22,"nl":[76.18,-116.9],"fl":[12.14,-76.04]},{"y":22,"nl":[76.056,-116.281],"fl":[21.669,-84.95]},{"y":22,"nl":[76,-116],"fl":[26,-89]}]},
    flightKnee: {"a":[{"y":22,"nl":[29,-60],"fl":[-30,-46]}],"hit":{"y":22,"nl":[104,-120],"fl":[-44,-19]},"sm":{"y":22,"nl":[104,-120],"fl":[-44,-19]},"from":[29,-60],"ft":[{"y":22,"nl":[112.1,-120],"fl":[-34.28,-28.72]},{"y":22,"nl":[101.44,-120],"fl":[-20.96,-42.04]},{"y":22,"nl":[91,-120],"fl":[-8,-55]}],"rec":[{"y":22,"nl":[105.266,-120],"fl":[-42.481,-20.519]},{"y":22,"nl":[108.05,-120],"fl":[-39.14,-23.86]},{"y":22,"nl":[110.834,-120],"fl":[-35.799,-27.201]},{"y":22,"nl":[112.1,-120],"fl":[-34.28,-28.72]},{"y":22,"nl":[109.336,-120],"fl":[-30.827,-32.173]},{"y":22,"nl":[104.204,-120],"fl":[-24.413,-38.587]},{"y":22,"nl":[101.44,-120],"fl":[-20.96,-42.04]},{"y":22,"nl":[99.809,-120],"fl":[-18.935,-44.065]},{"y":22,"nl":[96.22,-120],"fl":[-14.48,-48.52]},{"y":22,"nl":[92.631,-120],"fl":[-10.025,-52.975]},{"y":22,"nl":[91,-120],"fl":[-8,-55]}]},
    flightSpin: {"a":[{"y":22,"nl":[107,-120],"fl":[36,-112]},{"y":21.66,"nl":[98.72,-47.56],"fl":[-2.96,-70.28]}],"hit":{"y":21,"nl":[104,-4],"fl":[-32,-32]},"sm":{"y":21,"nl":[104,-4],"fl":[-32,-32]},"from":[107,-120],"ft":[{"y":21.27,"nl":[103.19,-39.37],"fl":[-1.76,-58.46]},{"y":21.64,"nl":[102.08,-87.84],"fl":[39.68,-94.72]},{"y":22,"nl":[101,-120],"fl":[80,-120]}],"rec":[{"y":21.042,"nl":[103.873,-9.527],"fl":[-27.275,-36.134]},{"y":21.135,"nl":[103.595,-21.685],"fl":[-16.88,-45.23]},{"y":21.228,"nl":[103.317,-33.843],"fl":[-6.485,-54.326]},{"y":21.27,"nl":[103.19,-39.37],"fl":[-1.76,-58.46]},{"y":21.366,"nl":[102.902,-51.936],"fl":[8.984,-67.861]},{"y":21.544,"nl":[102.368,-75.274],"fl":[28.936,-85.319]},{"y":21.64,"nl":[102.08,-87.84],"fl":[39.68,-94.72]},{"y":21.696,"nl":[101.911,-92.865],"fl":[45.98,-98.67]},{"y":21.82,"nl":[101.54,-103.92],"fl":[59.84,-107.36]},{"y":21.944,"nl":[101.169,-114.975],"fl":[73.7,-116.05]},{"y":22,"nl":[101,-120],"fl":[80,-120]}]},
    flightMeteor: {"a":[{"y":23,"nl":[105,-120],"fl":[76,-120]},{"y":23,"nl":[115.5,-9.96],"fl":[50.56,-103.42]}],"hit":{"y":23,"nl":[33,-6],"fl":[83,-120]},"sm":{"y":23,"nl":[33,-6],"fl":[83,-120]},"from":[105,-120],"ft":[{"y":22.73,"nl":[37.59,-27.87],"fl":[84.67,-120]},{"y":22.36,"nl":[43.88,-57.84],"fl":[55.44,-113]},{"y":22,"nl":[50,-87],"fl":[27,-95]}],"rec":[{"y":22.958,"nl":[33.717,-9.417],"fl":[83.261,-120]},{"y":22.865,"nl":[35.295,-16.935],"fl":[83.835,-120]},{"y":22.772,"nl":[36.873,-24.453],"fl":[84.409,-120]},{"y":22.73,"nl":[37.59,-27.87],"fl":[84.67,-120]},{"y":22.634,"nl":[39.221,-35.64],"fl":[77.092,-118.185]},{"y":22.456,"nl":[42.249,-50.07],"fl":[63.018,-114.815]},{"y":22.36,"nl":[43.88,-57.84],"fl":[55.44,-113]},{"y":22.304,"nl":[44.836,-62.396],"fl":[50.996,-110.187]},{"y":22.18,"nl":[46.94,-72.42],"fl":[41.22,-104]},{"y":22.056,"nl":[49.044,-82.444],"fl":[31.444,-97.812]},{"y":22,"nl":[50,-87],"fl":[27,-95]}]},
  };
  for(const [name,keys] of Object.entries(COMBAT_LEGS)){
    const spec=PURSUIT[name]||A[name];
    spec.a=spec.a.map(([p,w],i)=>[{...p,...keys.a[i]},w]);
    spec.hit={...spec.hit,...keys.hit};
    spec.sm={...spec.sm,...keys.sm,smear:[spec.sm.smear[0],keys.from,spec.sm.smear[2]]};
    spec.ft=spec.ft.map(([p,w],i)=>[{...p,...keys.ft[i]},w]);
    spec.recoveryCels=keys.rec.map((key,i)=>({...share(spec.ft,keys.rec.length,i).pose,...key}));
  }

  // 1.13.9: targeted contact choreography. Fixed bone lengths and leg
  // contact targets retained. The chamber and recovery follow the new strike.
  const CONTACT_FIT = {
    elbow:{lean:47,yaw:0,na:[91,138],fa:[-65,66]},
    launcher:{lean:5,yaw:0,na:[150,4],fa:[-55,82]},
    pivothook:{lean:40,yaw:5,na:[87,32],fa:[-65,100]},
    airelbow:{lean:47,yaw:0,na:[92,138],fa:[-65,65]},
    liftPalm:{lean:14,yaw:0,na:[132,12],fa:[-54,80]}
  };
  for(const [name,fit] of Object.entries(CONTACT_FIT)){
    const spec=PURSUIT[name]||A[name],old=spec.hit;
    const adjust=(p,w)=>({...p,lean:p.lean+(fit.lean-old.lean)*w,yaw:(p.yaw||0)+(fit.yaw-(old.yaw||0))*w,
      ...Object.fromEntries(['na','fa'].map(k=>[k,p[k].map((v,i)=>v+(fit[k][i]-old[k][i])*w)]))});
    spec.hit={...old,...fit};
    spec.sm={...spec.sm,...fit,smear:[spec.sm.smear[0],spec.sm.smear[1],{...spec.sm.smear[2],width:name==='launcher'?4.8:name==='liftPalm'?4.2:4.1,curve:name==='pivothook'?15:12}]};
    if(spec.a.length>1){const i=spec.a.length-1;spec.a[i]=[adjust(spec.a[i][0],.28),spec.a[i][1]];}
    spec.ft=spec.ft.map(([p,w],i)=>[adjust(p,i===0?.58:i===1?.22:0),w]);
    spec.recoveryCels=spec.recoveryCels.map((p,i,a)=>adjust(p,Math.max(0,1-(i+1)/Math.max(3,a.length*.65))));
  }

  // ------------------------------------------------------------------ selection (1.5.0)
  function thrownMass(f, world) {
    if (Number.isFinite(f.throwMass)) return f.throwMass;
    if (!world) return 3;
    let best = null; for (const p of world.props) if (p.owner === f.id && p.armed > 0 && (!best || p.armed > best.armed)) best = p;
    return best ? best.mass : 3;
  }
  // Continuous foot targets between authored gait keys; the attack library
  // remains stepped. Solve the two-bone chain instead of blending knee angles.
  function inertialGait(f,a) {
    const q=a.gaitPhysics,R=FT.CharReforged;
    const z=q.u*8,i=Math.floor(z)%8,j=(i+1)%8,t=z-Math.floor(z);
    const lerp=(x,y,w)=>x+(y-x)*w;
    const blend=(x,y)=>lerp(x,y,q.blend);
    const walk=q.walk||0;
    const keys=[i,j].map(k=>{
      const p={...RUN_CYCLE[k]},w=WALK_CYCLE[k];
      for(const n of ['y','lean'])p[n]=lerp(blend(JOG_CYCLE[k][n],p[n]),w[n],walk);
      p.headSeat=lerp(blend(JOG_CYCLE[k].headSeat,p.headSeat),w.headSeat??2,walk);
      for(const n of ['nl','fl','na','fa'])p[n]=p[n].map((v,h)=>lerp(blend(JOG_CYCLE[k][n][h],v),w[n][h],walk));
      if(walk>=.5)p.face=w.face;
      return R.preparePose(p);
    });
    const [p0,p1]=keys, s0=R.skeleton(p0),s1=R.skeleton(p1), p={...p0};
    p.y=lerp(p0.y,p1.y,t)+.85*q.blend*(1-walk)*lerp(i%4===2?1:0,j%4===2?1:0,t);p.lean=lerp(p0.lean,p1.lean,t)+q.lean*(.28+.72*walk);
    p.headSeat=lerp(p0.headSeat,p1.headSeat,t);
    for(const n of ['na','fa'])p[n]=p0[n].map((v,h)=>lerp(v,p1[n][h],t)+(h===0?q.arm:0));
    const g=f.ground,grade=g&&['stairs','firestairs','bleachers'].includes(g.kind)&&g.x1>g.x0&&Number.isFinite(g.y0)&&Number.isFinite(g.y1)?(g.y1-g.y0)/(g.x1-g.x0)*(f.face||1):0;
    const feet={};for(const n of ['nl','fl']){const x=lerp(s0[n].f[0],s1[n].f[0],t),y=lerp(s0[n].f[1],s1[n].f[1],t);feet[n]=[x,Math.max(1.6,y)-Math.max(-3,Math.min(3,grade*x))];}
    // Keep targets reachable by lowering the pelvis a little if needed.
    const reach=R.BONE.thigh+R.BONE.shin-.15;
    for(const n of ['nl','fl']){const [x,y]=feet[n];p.y=Math.min(p.y,y+Math.sqrt(Math.max(1,reach*reach-(x-(p.x||0))**2)));}
    p.ground=false;p.feet=feet;delete p.plant;
    p.flare=Math.round(Math.min(2,Math.abs(q.lean)*.2));
    return {pose:p,name:(walk>=.5?'walk ':q.blend>.7?'run ':'jog ')+i,step:i%4===0};
  }
  function locomotion(f, o, a, prof) {
    const mo = AC().motion(f, a), dist = a.dist ?? (f.sf || 0) * mo.speed;
    const carryGait = FT.Carry && o.world && (f.carry || f.banner >= 0) ? FT.Carry.gaitFor(f, o.world) : "run";
    const travel = mo.dir, faceRev = travel && travel !== (f.face || 1);
    if (a.pivotT > 0 && mo.speed < 2.4 && !f.carry && f.banner < 0) return { pose: a.pivotT > 3 ? M.pivot : M.pivot2, name: "pivot" };
    if (a.landPower > 4 && a.landT < (a.landPower > 10 ? 5 : 3) && !f.carry && f.banner < 0) return {pose:a.landPower>10?M.landHard:M.landSoft,name:a.landPower>10?"hard landing":"soft landing"};
    if (mo.speed <= 0.6) {
      if (a.recoverT > 0) return { pose: a.prevState==="slide"?(a.recoverT>6?M.slideRise1:a.recoverT>3?M.slideRise2:M.slideRise3):M.slideRecover, name: "recover to stand" };
      return null;
    }
    // Braking against motion (sim faces the input already): drawn facing the travel direction until the pivot.
    if (faceRev || mo.phase === "brake") {
      const hard = (a.brakeFrac || 0) > 0.8;
      return { pose: Object.assign({}, hard && mo.frac > 0.35 ? M.skid : M.brake, { faceOverride: travel }), name: hard ? "emergency stop" : "brake", skid: hard };
    }
    if (carryGait === "walk") { const c = gaitCel("shuffle", SHUFFLE_CYCLE, dist); return { pose: c.pose, name: "carry shuffle " + c.i, step: c.i % 4 === 0 }; }
    if (a.recoverT > 0) return { pose: a.prevState==="slide"?(a.recoverT>6?M.slideRise1:a.recoverT>3?M.slideRise2:M.slideRise3):M.slideRecover, name: "recover into run" };
    if (mo.phase === "start") {
      const d = dist - (a.startDist || 0);
      if (d < 7) return { pose: M.push, name: "push off" };
      if (d < 20 && !(a.gaitPhysics?.walk >= .35)) return { pose: (!f.carry && !(f.banner>=0) && d<12) ? {...M.firstStep,smear:["nl",M.push.nl,{kind:"ribbon",width:3.4,trail:1,curve:5,palette:"cloth"}]} : M.firstStep, name: "first step" };
    }
    if (mo.phase === "coast" && mo.speed < 1.6) return { pose: M.settle, name: "settle" };
    if(a.gaitPhysics && !f.carry && !(f.banner>=0) && FT.CharReforged) return inertialGait(f,a);
    let c, band;
    if (mo.frac < 0.62) { const loaded = !!f.carry || f.banner >= 0; c = gaitCel(loaded?"carryjog":"jog", loaded?CARRY_JOG_CYCLE:JOG_CYCLE, dist); band = "jog"; }
    else { const loaded = !!f.carry || f.banner >= 0; c = gaitCel(loaded?"carryrun":"run", loaded?CARRY_RUN_CYCLE:RUN_CYCLE, dist); band = "run"; }
    let p = c.pose;
    // Free jogging blends its torso/arms toward the full sprint as speed increases;
    // no interpolation between the held leg cels or change to carrying poses.
    if (!f.carry && !(f.banner >= 0) && band === "jog") {
      const mix = Math.max(0, Math.min(1, (mo.frac - .30) / .32)), q = SPRINT[c.i];
      p = {...p, headSeat:p.headSeat+(q.headSeat-p.headSeat)*mix, lean:p.lean+(q.lean-p.lean)*mix, na:p.na.map((v,j)=>v+(q.na[j]-v)*mix), fa:p.fa.map((v,j)=>v+(q.fa[j]-v)*mix)};
    }
    if (mo.phase === "start") p = Object.assign({}, p, { lean: p.lean + (f.carry || f.banner >= 0 ? 8 : 4) });
    if (mo.phase === "coast") p = Object.assign({}, p, { lean: p.lean - 8, na: [p.na[0] * 0.5, p.na[1]], fa: [p.fa[0] * 0.5, p.fa[1]] });
    return { pose: p, name: (mo.phase === "coast" ? "coast " : mo.phase === "start" ? "accelerate " : "") + band + " " + c.i, step: c.i % 4 === 0 };
  }
  function airCel(f, o, a) {
    if (a.dismountT > 0) return { pose: M.climbPush, name: "jump off climb" };
    if (a.vaultExitT > 0) return { pose: M.vaultRelease, name: "vault release" };
    if (a.recoveredT > 0) return { pose: M.airReady, name: "air recovery" };
    if (a.escapeT > 0) return { pose: M.netBurst, name: "net escape" };
    if (f.wallLock > 7 && f.wallSpent) return { pose: M.wallKick, name: "wall kick push" };
    if (f.wallLock > 3 && f.wallSpent) return { pose: M.wallKickTuck, name: "wall kick turn" };
    if (f.fastFall) return (a.ffT || 0) < 3 ? { pose: M.stompSnap, name: "fast fall snap" } : { pose: P.plummet, name: "fast fall" };
    if (a.flipT > 0) { const k = a.flipT > 10 ? -1 : Math.min(2, Math.floor((10 - a.flipT) / 3.4)); return { pose: k < 0 ? M.kickoff : [P.flip1, P.flip2, P.flip3][k], name: k < 0 ? "double jump kick-off" : "double jump flip" }; }
    const v = f.vy || 0, h = AC().inputX(f), vx = f.vx || 0;
    if (h && Math.abs(vx) > 2 && h !== Math.sign(vx) && v > -6) return { pose: M.airBrake, name: "air brake" };
    const kind = a.jumpKind || "stand";
    if (v < -6) {
      if (a.shortHop && kind === "stand") return { pose: M.hop, name: "short hop" };
      return { pose: kind === "dash" ? M.riseDash : kind === "run" ? M.riseRun : P.rise, name: kind + " jump rise" };
    }
    if (v < 2.5) return { pose: kind === "run" || kind === "dash" ? M.apexRun : P.apex, name: "apex" };
    return { pose: v > 9 ? M.fallBrace : P.fall, name: v > 9 ? "long fall" : "fall" };
  }
  function airDashCel(f, a, prof) {
    const fx = (f.adx || 0) * (f.face || 1), fy = f.ady || 0, A = prof.airDash || { frames: 11 };
    if ((f.sf || 0) < 2) return { pose: M.dashBurst, name: "air dash burst" };
    if ((f.sf || 0) >= A.frames - 2) return { pose: M.dashEnd, name: "air dash exit" };
    const up = fy < -0.25, down = fy > 0.25, fwd = fx > 0.25, back = fx < -0.25 || f.backDash;
    let pose = P.airdash, name = "air dash forward";
    if (up && !fwd && !back) { pose = M.dashUp; name = "air dash up"; }
    else if (down && !fwd && !back) { pose = M.dashDown; name = "air dash down"; }
    else if (up && fwd) { pose = M.dashUpFwd; name = "air dash up-forward"; }
    else if (down && fwd) { pose = M.dashDownFwd; name = "air dash down-forward"; }
    else if (up && back) { pose = M.dashUpBack; name = "air dash up-back"; }
    else if (down && back) { pose = M.dashDownBack; name = "air dash down-back"; }
    else if (back) { pose = P.backDash; name = "air backdash"; }
    return { pose, name };
  }
  function climbCel(f, o, a) {
    const w=o.world, cl=w&&w.climbs?w.climbs[f.ladder]:FT.campus.ladders[f.ladder];
    const rope=cl?.kind==='rope', i=climbIndex(f,a,w);
    if(f.netClimb){const len=Math.hypot(f.vx||0,f.vy||0)||1;return {pose:netClimbKey((i%4)/4,i>=4,(f.vx||0)*(f.face||1)/len,-(f.vy||0)/len),name:'net reach '+(i+1)};}
    return {pose:rope?climbKey((i%4)/4,i>=4,true):CLIMB_CYCLE[i],name:(rope?'rope climb ':'climb ')+(i+1)};
  }
  function climbMotion(f,o,a){
    const w=o.world, l=w?.climbs?.[f.ladder]||FT.campus.ladders[f.ladder];
    const rope=!f.netClimb&&l?.kind==='rope', moving=Math.hypot(f.vx||0,f.vy||0)>.15;
    let p;
    if(f.netClimb){
      const len=Math.hypot(f.vx||0,f.vy||0)||1, face=f.face||1;
      const prev=a.climbNet;
      let state=prev&&prev.id===f.netClimb&&Math.hypot(f.x-prev.x,f.y-prev.y)<90&&(!Number.isFinite(f.sf)||!Number.isFinite(prev.sf)||f.sf>=prev.sf)?prev:null;
      if(!state)state=a.climbNet={id:f.netClimb,x:f.x,y:f.y,sf:f.sf,d:Math.abs(f.netTravel||0),dx:moving?(f.vx||0)*face/len:0,dy:moving?-(f.vy||0)/len:1};
      else {
        const travelled=Math.hypot(f.x-state.x,f.y-state.y);
        // Position delta is idempotent across repeated draws (including freeze).
        // Retain the last reach when input stops; diagonal travel counts once.
        if(moving&&!f.frozen&&!(f.hitstop>0)){
          state.d+=travelled; if(travelled>.001){state.dx=(f.vx||0)*face/len;state.dy=-(f.vy||0)/len;}
        }
        Object.assign(state,{x:f.x,y:f.y,sf:f.sf});
      }
      const half=Math.floor(state.d/NET_STEP),u=(state.d%NET_STEP)/NET_STEP;
      p=netClimbKey(u,half%2===1,state.dx,state.dy);
    }else{
      a.climbNet=null;
      const distance=l?l.y1-f.y:(a.climb||0),d=distance-6,half=Math.floor(d/CLIMB_STEP),u=((d%CLIMB_STEP)+CLIMB_STEP)%CLIMB_STEP/CLIMB_STEP;
      p=climbKey(u,((half%2)+2)%2===1,rope);
    }
    const q=a.traverseMotion,mount=clamp((a.mountT||0)/7,0,1),follow=clamp((q?.follow||0)*.026,-.45,.45);
    p.y+=follow-mount*.35;p.lean=clamp(p.lean+(q?.tilt||0)*.09,1,8);
    return p;
  }
  function netCast(f, sf, S) {
    const n = S.net || { s: 6, r: 12 };
    if (sf < 2) return { pose: M.netReach, name: "retrieve net bundle", phase: "anticipation" };
    if (sf < n.s - 1) return { pose: M.netLoad, name: "prepare throw", phase: "anticipation" };
    if (sf === n.s - 1) return { pose: M.netSmear, name: "unfold smear", phase: "smear" };
    if (sf < n.s + 4) return { pose: M.netRelease, name: "release net", phase: "contact" };
    if (sf < n.s + 9) return { pose: M.netFollow, name: "follow-through", phase: "recovery" };
    return { pose: P.ready, name: "return to stance", phase: "recovery" };
  }
  // 1.5.0 overrides, consulted before the original selector. Returns null to fall through.
  function reforgedCel(f, o) {
    const a = o.anim || {}, sf = f.sf || 0, prof = FT.fighters[f.char || "canary"] || FT.fighters.canary, S = prof.specials;
    switch (f.state) {
      case "stand": {
        if (!f.grounded) return null;
        const c = locomotion(f, o, a, prof); if (c) return c;
        if (a.turnT > 0) return null;
        return null;
      }
      case "squat": return Math.abs(f.vx || 0) > 2 ? { pose: M.squatRun, name: "running jump squat" } : null;
      case "land": {
        const pw = f.landSpeed || a.landPower || 0;
        if (pw < 7) return { pose: M.landSoft, name: "soft landing" };
        if (pw > 10 && sf < 4) return { pose: M.landHard, name: "hard landing" };
        return null;
      }
      case "air": return airCel(f, o, a);
      case "airdash": return airDashCel(f, a, prof);
      case "slide": {
        const speed=Math.abs(f.vx||0);
        const smooth=(v)=>{v=clamp(v,0,1);return v*v*(3-2*v);};
        const blend=(a,b,t)=>t<=0?a:t>=1?b:motionMix(a,b,smooth(t),false);
        // Preserve the approved low, middle and fast key silhouettes; only
        // blend through the old discontinuities instead of snapping at them.
        const hold=speed<5?blend(M.slideSlow,M.slideGlide,(speed-2.6)/1.4):blend(M.slideGlide,M.slideFast,(speed-7.2)/1.6);
        const p=sf<2?M.slideDrop:sf<4?M.slideSink:sf<6?M.slideExtend:sf<10?blend(M.slideRun,hold,(sf-6)/4):hold;
        // Rotate the authored low stance onto the support line. The head stays
        // readable rather than snapping 90 degrees as the torso tilts downhill.
        const g=f.ground, grade=g&&["stairs","firestairs","bleachers"].includes(g.kind)&&Number.isFinite(g.y0)&&g.x1>g.x0?(g.y1-g.y0)/(g.x1-g.x0):(f.slideSlope||0);
        const dir=Math.sign(f.vx)||f.face||1, angle=Math.round(Math.atan(grade*dir)*180/Math.PI);
        const theta=Math.max(-45,Math.min(45,angle)), rad=theta*Math.PI/180;
        const pose={...p,faceOverride:dir,slideGround:true};
        if(sf===4)pose.smear=["nl",M.slideSink.nl,{kind:"ribbon",width:4.6,trail:1,curve:-8,palette:"cloth"}];
        if(theta){pose.x=p.y*Math.sin(rad);pose.y=p.y*Math.cos(rad);pose.lean=p.lean+theta-(sf>=4?Math.max(0,theta)*.4:0);
          for(const j of ["nl","fl","na","fa"])pose[j]=[p[j][0]-theta,p[j][1]];}
        return {pose,name:sf<6?"slide drop":grade*dir>.025?"downhill slide":speed<3.3?"slide stabilise":"floor slide"};
      }
      case "landroll": {
        const r = sf < 3 ? M.rollAbsorb : sf < 6 ? spin(TUCK, 80) : sf < 9 ? spin(TUCK, 200) : M.rollRise;
        return { pose: r, name: ["impact absorb", "shoulder contact", "roll", "rise"][sf < 3 ? 0 : sf < 6 ? 1 : sf < 9 ? 2 : 3] };
      }
      case "recover": {
        const fromWall = Math.sign(f.vx || 0) === -(f.face || 1) && Math.abs(f.vx || 0) > 3;
        if (sf < 4) return { pose: fromWall ? M.wallTech : M.airReady, name: fromWall ? "wall tech" : "air tech" };
        if (sf < 10) return { pose: [P.flip1, P.flip2][Math.floor((sf - 4) / 3) % 2], name: "tech flip" };
        return { pose: M.airReady, name: "recovered" };
      }
      case "vault": return { pose: sf < 3 ? M.vaultPlant : sf < 9 ? M.vaultOver : M.vaultRelease, name: sf < 3 ? "vault plant" : sf < 9 ? "vault over" : "vault release", vault: sf < 9 };
      case "wallslide": return { pose: M.wallSlide, name: "wall slide", wall: true };
      case "ledge": return { pose: sf < 3 ? M.ledgeReach : Math.floor((a.stateT || 0) / 20) % 2 ? M.ledgeSway : M.ledgeHang, name: sf < 3 ? "ledge reach" : "ledge hang", ledge: true };
      case "mantle": return { pose: M.mantlePull, name: "mantle", mantle: true };
      case "climb": return climbCel(f, o, a);
      case "lasso": return netCast(f, sf, S);
      case "netted": {
        const rate = Math.max(3, 8 - Math.min(5, f.netMash || 0));
        return { pose: [M.tangle1, M.tangle2, M.tangle3][Math.floor((a.stateT || sf) / rate) % 3], name: "tangled struggle" };
      }
      case "hit": {
        if (!f.grounded && (a.wallPose || 0) <= 0) {
          if ((f.vy || 0) > 7) return { pose: M.spiked, name: "spiked" };
          if ((f.vy || 0) < -7) return { pose: M.launched, name: "launched" };
        }
        return null;
      }
      case "counter": {
        const c = S.counter;
        if (f.counterHit || a.counterFlash > 0) return null;
        if (sf < 5) return { pose: M.counterDrop, name: "counter drop", phase: "anticipation" };
        if (sf < c.s) return { pose: SP.counterWind, name: "counter coil (tell)", phase: "anticipation" };
        if (sf < c.s + c.w) return { pose: SP.counter, name: "counter window", phase: "contact" };
        if (sf < c.s + c.w + 12) return { pose: M.counterWhiff, name: "counter whiff", phase: "recovery" };
        return { pose: P.ready, name: "counter settle", phase: "recovery" };
      }
      case "attack": {
        if (f.move === "5L" && f.chain && f.chain.includes("throwprop")) {
          const mass = thrownMass(f, o.world), d = f.throwDir || a.throwDir || "forward";
          if (d === "up") return { pose: P.throwUp, name: "throw up", phase: "throw" };
          if (d === "down") return { pose: P.throwDown, name: "throw down", phase: "throw" };
          const rel = mass <= 2 ? M.tossLight : mass < 8 ? M.pushThrow : M.heave, fol = mass <= 2 ? M.tossFollow : mass < 8 ? M.pushFollow : M.heaveFollow;
          return { pose: sf < 7 ? rel : fol, name: (mass <= 2 ? "light toss" : mass < 8 ? "two-hand push throw" : "heavy heave") + (sf < 7 ? "" : " follow"), phase: "throw" };
        }
        const spec = PURSUIT[f.move];
        if (spec) { const m = prof.moves[f.move]; return Object.assign({ move: f.move }, flowAttackCel(spec, m, sf)); }
        return null;
      }
    }
    return null;
  }
  // Contact targets for the traversal states, computed from geometry and replicated positions.
  function contacts(p, f, o, cel) {
    const core = AC(), toRig = q => core.toRig(f, q);
    if (cel.wall) {
      const wl = core.wallFor(f), wx = toRig([wl.x, f.y])[0];
      p.faceOverride = wl.side;
      const lx = Math.abs(wx);
      p.reach = { na: [lx - 0.5, 30], fa: [lx - 0.5, 24] };
      p.feet = { nl: [lx - 1, 8] };
    }
    if (cel.ledge || cel.mantle) {
      const L = core.ledgeFor(f, o.world);
      if (L) {
        const q = toRig([L.x, L.y]), d = (f.y - L.y) / 1.5;
        if (cel.ledge) {
          // hang the body under the grip: shoulders a little below the lip
          p.y = q[1] - 16; p.x = Math.max(0, q[0] - 7); p.reach = { na: [q[0] - 1, q[1] + 0.5], fa: [q[0] - 2.5, q[1] + 0.5] };
        } else {
          // Blend between pull, chest-over and rise using actual distance to
          // the lip. Keep grips fixed until the weight transfers to the foot.
          if(o.anim?.traverseMotion?.state==='mantle' && d>1){
            const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
            const u=d>12?ease((24-d)/12):d>5?ease((12-d)/7):ease((5-d)/4);
            const base=d>12?motionMix(M.mantlePull,M.mantleChest,u,false):d>5?motionMix(M.mantleChest,M.mantleKnee,u,false):motionMix(M.mantleKnee,M.mantleRise,u,false);
            const offset=d>12?18-9*u:d>5?9-7*u:2-14*u;
            Object.assign(p,base,{y:q[1]-offset,ground:false});
            if(d>3.5)p.reach={na:[q[0]+1,q[1]+.5],fa:[q[0],q[1]+.5]};
            if(d<=7)p.feet={nl:[q[0]+2,q[1]+1.6]};
            return p;
          }
          let base = d > 20 ? M.mantlePull : d > 8 ? M.mantleChest : d > 1 ? M.mantleKnee : M.mantleRise;
          Object.assign(p, base, { ground: d <= 1 ? undefined : false });
          if (d > 20) p.y = q[1] - 18;
          else if (d > 8) p.y = q[1] - 9;
          else if (d > 1) { p.y = q[1] - 2; p.feet = { nl: [q[0] + 3, q[1] + 1.6] }; }
          if (d > 1) p.reach = { na: [q[0] + 1, q[1] + 0.5], fa: [q[0], q[1] + 0.5] };
          p._mantle = d > 20 ? "pull" : d > 8 ? "chest over" : d > 1 ? "knee up" : "stand";
        }
      }
    }
    if (cel.vault && o.world) {
      const ob = core.obstacleFor(f, o.world);
      if (ob) { const q = toRig([ob.x - (f.face || 1) * ob.w * 0.25, ob.top]); if (q[1] > 6) p.reach = { na: [q[0], q[1] + 0.5], fa: [q[0] - 1.5, q[1] + 0.5] }; }
    }
    return p;
  }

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
    return { pose: spec.recoveryCels?.[t-hold] || c.pose, phase: "recovery", name: "recovery " + (c.i + 1) };
  }
  // Continuous attack motion uses the same fixed-bone foot-target solver as locomotion.
  // Precompute deterministic per-simulation-tick cels; no wall clock or renderer state
  // can move an attacking joint or its baked collision. The first contact stays exact.
  const attackFlowCache=new WeakMap();
  // Explicit art direction for every attack: original fixed bones, new full-body
  // chamber and follow-through silhouettes. Each row is [lean,yaw,near arm,far arm,near leg,far leg].
  // These are authored key poses, not a post-process filter or changes to locomotion.
  const dramaticKeys=Object.freeze({
    "5L":[[-23,-12,[-65,125],[65,115],[22,-42],[-22,-32]],[30,5,[110,28],[-72,85],[48,-53],[-20,-28]]],
    "6L":[[8,-15,[45,100],[-55,65],[76,-117],[-8,-20]],[-39,0,[-114,24],[94,65],[88,-107],[-8,-24]]],
    "8L":[[39,8,[-64,105],[46,123],[69,-103],[20,-104]],[-34,0,[161,38],[-106,50],[22,-30],[-17,-20]]],
    "2L":[[37,-12,[72,125],[-63,50],[66,-117],[39,-118]],[-9,4,[-85,54],[104,75],[78,-110],[36,-113]]],
    "5M":[[-34,-47,[-87,147],[76,128],[25,-50],[-25,-28]],[43,24,[105,115],[-111,34],[66,-76],[-12,-35]]],
    "6M":[[43,-18,[-86,70],[49,107],[67,-110],[37,-109]],[-24,0,[-128,36],[108,58],[99,-120],[-25,-47]]],
    "8M":[[40,-20,[-71,151],[56,117],[73,-111],[35,-112]],[-42,10,[167,114],[-119,36],[20,-30],[-19,-18]]],
    "2M":[[39,-58,[103,30],[-95,65],[74,-118],[47,-117]],[-36,32,[-137,22],[125,52],[94,-98],[56,-116]]],
    "5H":[[-25,-70,[-84,98],[87,113],[63,-99],[-8,-34]],null],
    "6H":[[-37,-55,[-106,143],[66,132],[66,-107],[-29,-30]],[48,28,[108,104],[-132,18],[67,-84],[-29,-30]]],
    "8H":[[42,-18,[-83,91],[67,123],[75,-116],[38,-116]],[-26,6,[172,34],[-106,36],[27,-40],[-23,-12]]],
    "2H":[[45,-10,[-101,27],[91,64],[75,-116],[-24,-43]],[-39,0,[-148,30],[112,63],[98,-65],[32,-108]]],
    "jL":[[-26,-20,[79,117],[-64,73],[91,-120],[53,-109]],[36,0,[-112,38],[144,32],[116,-120],[-72,-46]]],
    "j8L":[[37,-12,[88,105],[-70,75],[115,-120],[62,-118]],[-40,0,[-139,22],[144,30],[150,-68],[-34,-46]]],
    "j2L":[[-29,0,[91,115],[-67,87],[112,-120],[87,-120]],[-34,0,[-139,30],[123,71],[8,-32],[103,-120]]],
    "jM":[[24,-25,[-70,80],[86,128],[118,-120],[54,-116]],[-42,0,[-143,36],[135,23],[115,-60],[-41,-46]]],
    "j8M":[[45,-12,[117,105],[85,112],[114,-120],[112,-120]],[-47,10,[-143,28],[142,36],[164,-66],[105,-120]]],
    "j2M":[[-33,-15,[-55,88],[103,110],[132,-120],[95,-120]],[45,0,[-144,20],[-105,33],[32,-25],[106,-120]]],
    "jH":[[-36,-110,[-89,95],[96,103],[129,-120],[66,-120]],[-30,65,[-143,33],[137,45],[95,-103],[27,-95]]],
    "j8H":[[48,0,[121,116],[100,113],[111,-120],[105,-120]],[-47,0,[-145,25],[145,35],[167,-65],[-46,-57]]],
    "j2H":[[-24,0,[108,104],[-63,86],[132,-120],[76,-120]],[45,0,[-142,31],[138,41],[33,-30],[112,-120]]],
    "acL2":[[-26,-49,[84,125],[-88,123],[21,-39],[-22,-30]],[34,35,[-100,96],[118,25],[54,-60],[-20,-27]]],
    "acL3":[[-31,-39,[-78,150],[80,123],[22,-44],[-22,-27]],[40,23,[121,119],[-93,65],[56,-66],[-15,-31]]],
    "acL4":[[9,-22,[39,90],[-45,74],[112,-120],[-9,-29]],[-40,0,[-127,31],[106,62],[111,-105],[-8,-22]]],
    "acM2":[[-30,-17,[108,95],[76,116],[44,-61],[-26,-36]],[33,5,[-111,48],[141,37],[117,-120],[-9,-29]]],
    "acM3":[[43,-13,[-86,100],[68,123],[75,-116],[40,-116]],[-43,5,[168,39],[-122,30],[23,-33],[-20,-22]]],
    "acH2":[[-39,-88,[-112,133],[83,132],[35,-65],[-28,-25]],[44,41,[121,49],[-115,67],[52,-67],[-19,-30]]],
    "acH3":[[12,-22,[26,103],[-35,94],[125,-120],[-7,-27]],[-47,0,[-145,33],[138,39],[112,-105],[-9,-27]]],
    "ajL2":[[-30,-47,[95,132],[-86,128],[100,-120],[52,-119]],[37,35,[-113,96],[127,28],[82,-120],[-55,-49]]],
    "ajL3":[[8,-20,[-75,93],[87,115],[131,-120],[61,-115]],[-44,0,[-136,37],[140,32],[134,-90],[-40,-45]]],
    "ajM2":[[-36,-50,[-92,152],[78,125],[102,-120],[68,-120]],[44,24,[125,119],[-113,43],[104,-120],[-61,-49]]],
    "ajM3":[[42,-12,[102,103],[83,108],[108,-120],[105,-120]],[-45,8,[-143,32],[143,40],[163,-58],[96,-120]]],
    "ajH2":[[-35,-142,[-104,145],[80,132],[107,-120],[65,-120]],[38,49,[136,26],[-142,32],[102,-120],[-66,-44]]],
    "ajH3":[[-40,-16,[-90,87],[109,109],[174,-8],[67,-119]],[45,0,[-146,32],[140,37],[40,-35],[114,-120]]],
    "liftPalm":[[45,-18,[-91,98],[76,132],[78,-118],[42,-118]],[-19,12,[164,45],[-105,50],[21,-35],[-19,-23]]],
    "flightJab":[[-14,-18,[-85,132],[91,128],[88,-120],[31,-105]],[44,6,[127,24],[-123,79],[98,-120],[-69,-37]]],
    "flightKnee":[[-18,-18,[110,104],[77,112],[64,-105],[21,-93]],[34,10,[-126,38],[145,24],[132,-120],[-61,-36]]],
    "flightSpin":[[-36,-125,[-91,101],[106,115],[137,-120],[72,-120]],[-26,70,[-146,29],[148,38],[100,-100],[33,-99]]],
    "flightMeteor":[[43,-14,[118,105],[94,104],[133,-120],[104,-120]],[46,0,[-148,25],[144,35],[26,-34],[117,-120]]]
  });
  // A broad acting accent rides on top of the proven Attack Flow trajectory.
  // Zero value AND zero slope at the phase boundaries. A short jab has less
  // time for an accent than a heavy windup; never insert a one-tick chamber.
  function actingAccent(p,key,at,span,grounded){
    if(!key||span<4||at<=0||at>=span)return p;
    const u=at/span, w=Math.sin(Math.PI*u)**2;
    const [lean,yaw,na,fa,nl,fl]=key;
    const q={...p};
    const shortest=(a,b)=>((b-a+540)%360+360)%360-180;
    // Limit the extra excursion by the available time. A sin² pulse has
    // max derivative pi/span. This bounds extra motion per simulation tick.
    const delta=(from,to,cap,rate,angular=true)=>clamp(angular?shortest(from,to):to-from,-Math.min(cap,rate*span/Math.PI),Math.min(cap,rate*span/Math.PI));
    const adjust=(from,to,cap,rate,angular=true)=>from+w*delta(from,to,cap,rate,angular);
    q.lean=adjust(p.lean||0,lean,19,3.8);
    q.yaw=adjust(p.yaw||0,yaw,22,4.5);
    for(const [k,goal] of [['na',na],['fa',fa],...(!grounded?[['nl',nl],['fl',fl]]:[])]){
      q[k]=[adjust(p[k][0],goal[0],32,6),adjust(p[k][1],goal[1],23,4.5,false)];
      q[k][1]=clamp(q[k][1],k.endsWith('l')?-120:0,k.endsWith('l')?0:155);
    }
    // Grounded leg angles, pelvis and foot targets stay on the original
    // solved trajectory. The new torso motion cannot switch IK branches.
    return q;
  }

  // Motion emphasis is a time remap, not a frame hold. Endpoints remain exact;
  // a strictly positive minimum slope keeps motion alive between authored keys.
  const expressiveProfiles=Object.freeze({
    light:Object.freeze({poseWeight:.68,timeWarp:-.32,jointDelay:.24,overshoot:3,contactLock:.52}),
    drive:Object.freeze({poseWeight:.77,timeWarp:-.38,jointDelay:.36,overshoot:5,contactLock:.58}),
    sweep:Object.freeze({poseWeight:.62,timeWarp:-.22,jointDelay:.40,overshoot:6,contactLock:.38}),
    rise:Object.freeze({poseWeight:.76,timeWarp:-.32,jointDelay:.32,overshoot:4,contactLock:.50}),
    slide:Object.freeze({poseWeight:.48,timeWarp:-.16,jointDelay:.20,overshoot:2,contactLock:.25}),
    aerial:Object.freeze({poseWeight:.60,timeWarp:-.24,jointDelay:.32,overshoot:4,contactLock:.42})
  });
  function expressiveProfile(m,override){
    const name=m.anim||'',family=/slide/.test(name)?'slide':/round|sweep|hook|backfist|axe|heel|flip/.test(name)?'sweep':/rise|launch|palm|airup/.test(name)?'rise':m.air?'aerial':m.lvl===1?'light':'drive';
    const p={...expressiveProfiles[family]};
    for(const [k,v] of Object.entries(override||{})){
      const lim={poseWeight:[0,.85],timeWarp:[-.55,.55],jointDelay:[0,.55],overshoot:[0,8],contactLock:[0,.8]}[k];
      if(!lim||!Number.isFinite(v)||v<lim[0]||v>lim[1])throw Error('invalid expressive channel '+k);
      p[k]=v;
    }
    return p;
  }
  function expressiveTime(t,p,phase,delay=0){
    t=clamp(t,0,1);const w=p.poseWeight;
    // Bias the windup toward compression, and the active segment toward the
    // contact key. Recovery leads with the torso and lets the distal joints lag.
    const bias=phase==='anticipation'?p.timeWarp:phase==='contact'?-p.contactLock*.48:-p.timeWarp*.45;
    const v=t+clamp(bias-delay,-.85,.85)*t*(1-t);
    return (1-w)*v+w*v*v*(3-2*v);
  }
  function flowBlend(a,b,t,grounded,expression=null,phase='recovery',strike='na'){
    if(t<=0)return {...a}; if(t>=1)return {...b};
    const R=FT.CharReforged, u=expression?expressiveTime(t,expression,phase):.55*t+.45*t*t*(3-2*t),mix=(x,y)=>x+(y-x)*u;
    const p=motionMix(a,b,u,grounded);
    // Keep authored limb angles in deep crouches where IK would exceed the hinge.
    if(grounded){
      const solved=R.solveFeet(p);
      if(['nl','fl'].every(k=>solved[k][1]>=-120&&solved[k][1]<=0)){
        p.nl=solved.nl.map(v=>v||0);p.fl=solved.fl.map(v=>v||0);p.y=solved.y;
      }
      else {for(const k of ['nl','fl'])p[k]=a[k].map((v,i)=>mix(v,b[k][i]));p.y=mix(a.y,b.y);}
      delete p.feet;p.ground=true;
      const sk=R.skeleton(R.preparePose(p));
      if(Math.min(sk.nl.k[1],sk.fl.k[1])<4.5){
        for(const k of ['nl','fl'])p[k]=a[k].map((v,i)=>mix(v,b[k][i]));p.y=mix(a.y,b.y);
      }
    }
    if(expression){
      const e=expression,d=e.jointDelay,phaseSign=phase==='contact'?1:phase==='anticipation'?-0.5:1;
      // Keep pelvis and both support targets on the same clock. Arm joints have
      // independent clocks; airborne legs can overlap as well. Exact keys and
      // grounded hinge checks remain unchanged.
      for(const k of ['na','fa',...(!grounded?['nl','fl']:[])]){
        const active=k===strike,lag=d*phaseSign*(active?1:.45);
        const proximal=expressiveTime(t,e,phase,lag*.45);
        const distal=expressiveTime(t,e,phase,lag+(phase==='contact'&&active?e.contactLock*.25:0));
        p[k]=[a[k][0]+(b[k][0]-a[k][0])*proximal,a[k][1]+(b[k][1]-a[k][1])*distal];
        if(phase==='recovery'&&k.endsWith('a')){
          const delta=b[k][0]-a[k][0],arc=Math.sin(Math.PI*t)**2;
          p[k][0]+=Math.sign(delta)*Math.min(Math.abs(delta)*.18,e.overshoot)*(active?1:.5)*arc;
        }
        if(k.endsWith('l'))p[k][1]=clamp(p[k][1],-120,0);
      }
      // Upper-body recoil follows the contact rather than reaching its next
      // silhouette at precisely the same time as the striking arm.
      const torso=expressiveTime(t,e,phase,-d*.35);
      p.lean=(a.lean||0)+((b.lean||0)-(a.lean||0))*torso;
      // Grounded lean changes do not alter the existing leg/foot solver.
    }
    delete p.x; // authored attacks have no cosmetic root translation
    for(const k of ['flare','tailSwing'])if(a[k]!==undefined||b[k]!==undefined)p[k]=mix(a[k]||0,b[k]||0);
    if(b.point&&t>.65)p.point=b.point;else if(!b.point&&t>.35)delete p.point;
    if(t>.55)p.face=b.face||a.face;
    return p;
  }
  // Spatial choreography layered only onto the selected strikes. Angles are
  // segment directions (pitch, azimuth), not a stretch or an added weapon.
  const SPATIAL_PUNCHES=new Set(['5L','acL2','acH2','ajL2','ajH2','flightJab']);
  const SPATIAL_KICKS=new Set(['5H','jH','flightSpin']);
  const planarAxes=ab=>[ab[0],0,ab[0]+ab[1],0];
  const axesMix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
  const smoothSpatial=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
  function spatialChoreography(frames,id,m,strike){
    if(!SPATIAL_PUNCHES.has(id)&&!SPATIAL_KICKS.has(id))return;
    const R=FT.CharReforged,release=m.s-1,first=frames[m.s].pose,last=m.s+m.a-1,end=frames.length-1;
    const final=planarAxes(first[strike]),side=strike[0]==='n'?1:-1;
    if(SPATIAL_PUNCHES.has(id)){
      // Chamber horizontally: elbow retracts behind the shoulder while fist
      // stays near chest height. Rotate the upper arm out in depth first;
      // the forearm then unfolds toward the existing exact contact pose.
      const chamber=[83,side*148,99,side*17];
      const cock=[84,side*100,100,side*12];
      const pre=[final[0],side*13,final[2],side*4];
      for(let t=0;t<=release;t++){
        const p=frames[t].pose,u=t/Math.max(1,release);
        const a=u<.32?axesMix(cock,chamber,smoothSpatial(u/.32)):axesMix(chamber,pre,smoothSpatial((u-.32)/.68));
        p.limb3={[strike]:a};
      }
      // One recovery path all the way to the final guard. The old code
      // released the spatial override halfway through recovery, re-exposing
      // the old extended follow-through key and producing a second punch.
      const start=R.skeleton(R.preparePose(frames[last].pose));
      const finish=R.skeleton(R.preparePose(frames[end].pose));
      const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
      const norm=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);};
      const world=(s,q)=>[s.hip[0]+(q[0]-s.hip[0])*s.cy-q[2]*s.sy,q[1],(q[0]-s.hip[0])*s.sy+q[2]*s.cy];
      const local=(s,q)=>[s.hip[0]+(q[0]-s.hip[0])*s.cy+q[2]*s.sy,q[1],-(q[0]-s.hip[0])*s.sy+q[2]*s.cy];
      const angle=v=>[Math.acos(clamp(-v[1]/(Math.hypot(...v)||1),-1,1))/Math.PI*180,Math.atan2(v[2],v[0])/Math.PI*180];
      const pole=(s)=>{const l=s[strike],d=norm(sub(l.h,l.r)),e=sub(l.e,l.r);return norm(sub(e,d.map(v=>v*dot(e,d))));};
      const a=start[strike],b=finish[strike],h0=world(start,a.h),h1=world(finish,b.h),p0=pole(start),p1=pole(finish);
      for(let t=last+1;t<end;t++){
        const p=frames[t].pose,u=smoothSpatial((t-last)/(end-last)),s=R.skeleton(R.preparePose(p)),r=s[strike].r;
        const target=local(s,axesMix(h0,h1,u)),delta=sub(target,r),dir=norm(delta),d=clamp(Math.hypot(...delta),Math.abs(R.BONE.upper-R.BONE.fore)+.001,R.BONE.upper+R.BONE.fore-.001);
        let bend=axesMix(p0,p1,u);bend=sub(bend,dir.map(v=>v*dot(bend,dir)));
        if(Math.hypot(...bend)<.001){bend=sub([0,-1,0],dir.map(v=>-v*dir[1]));}
        bend=norm(bend);const along=(R.BONE.upper**2+d*d-R.BONE.fore**2)/(2*d),height=Math.sqrt(Math.max(0,R.BONE.upper**2-along**2));
        const upper=dir.map((v,i)=>v*along+bend[i]*height),fore=dir.map((v,i)=>v*d-upper[i]);
        p.limb3={[strike]:[...angle(upper),...angle(fore)]};
      }

    }else{
      // Spin the body BEFORE contact. Lift the knee behind the pelvis, then
      // swing it around the lateral plane and extend the shin at strike height.
      // A full ground spin finishes at the existing contact yaw (0 degrees).
      // Short aerial routes retain a shorter turn within their existing startup.
      const ground=id==='5H',turn=ground?360:id==='jH'?255:155,contactYaw=first.yaw||0;
      const keys=[[0,[45,side*165,-32,side*165]],[.30,[83,side*148,5,side*140]],[.58,[105,side*100,35,side*100]],[.80,[109,side*52,82,side*45]],[1,[final[0],side*8,final[2],side*8]]];
      for(let t=0;t<=release;t++){
        const p=frames[t].pose,u=t/Math.max(1,m.s),v=t/Math.max(1,release);
        // Monotonic revolution with a gentle initial acceleration. It is
        // unwrapped until contact, so no +/-180 degree interpolation snap.
        p.yaw=contactYaw-turn*(1-(.88*u+.12*smoothSpatial(u)));
        let j=0;while(j+1<keys.length-1&&keys[j+1][0]<v)j++;
        const [a,x]=keys[j],[b,y]=keys[j+1];p.limb3={[strike]:axesMix(x,y,smoothSpatial((v-a)/(b-a)))};
        p.point=strike[0];
        if(ground){
          // Keep the support foot beneath the hip for the pre-contact pivot.
          // Contact pose itself is intentionally unchanged for balance.
          p.fl=axesMix(first.fl,[26,-52],Math.sin(Math.PI*u)**2);
          const sk=R.skeleton(R.preparePose(p)),ref=R.skeleton(R.preparePose(first));
          const footX=s=>s.hip[0]+(s.fl.f[0]-s.hip[0])*s.cy-s.fl.f[2]*s.sy;
          p.x=footX(ref)-footX(sk);
        }
      }
      if(ground){
        // The revolution has already happened. Carry a small side follow-
        // through into recovery instead of spinning for a second full turn.
        for(let t=m.s+1;t<=end;t++){
          const p=frames[t].pose,u=(t-m.s)/(end-m.s);
          p.yaw=contactYaw+44*Math.sin(Math.PI*u);
          if(t<end){delete p.x;const sk=R.skeleton(R.preparePose(p)),ref=R.skeleton(R.preparePose(first));const footX=s=>s.hip[0]+(s.fl.f[0]-s.hip[0])*s.cy-s.fl.f[2]*s.sy;p.x=(footX(ref)-footX(sk))*Math.min(1,(end-t)/5);}
        }
      }
    }
    // Trace the actual projected release trajectory instead of the old
    // sagittal arc. Retain the authored smear event/timing for VFX and bindings.
    const p=frames[release].pose,points=[];
    const from=Math.max(0,release-(SPATIAL_KICKS.has(id)?4:2));
    for(let i=0;i<=12;i++){
      const tick=from+(release-from)*i/12,a=Math.floor(tick),b=Math.min(release,a+1),u=tick-a;
      const tip=k=>R.attackTip({x:0,y:0,face:1},frames[k].pose,strike).map(v=>v/R.PX);
      points.push(axesMix(tip(a),tip(b),u));
    }
    p.smear=[...p.smear.slice(0,2),{...p.smear[2],spatialPath:points}];
  }
  function flowAttackCel(spec,m,sf,override){
    // Tools loading only the animation library retain the original key selector.
    if(!FT.CharReforged)return attackCel(spec,m,sf);
    let frames=override?null:attackFlowCache.get(m);
    if(!frames){
      frames=[];const end=m.s+m.a+m.r, release=m.s-1, round=spec===A.roundhouse;
      const grounded=!m.air&&spec.hit.ground!==false, expression=expressiveProfile(m,override),strike=spec.sm.smear[0];
      const id=Object.keys(FT.fighters.canary.moves).find(id=>FT.fighters.canary.moves[id]===m),drama=dramaticKeys[id];
      const anchors=[];const push=(t,p)=>{if(anchors.length&&anchors.at(-1).t===t)anchors.pop();anchors.push({t,p});};
      // Wind-up passes through authored chambers, not a series of held poses.
      const total=spec.a.reduce((n,k)=>n+k[1],0);let acc=0;
      for(const [p,w] of spec.a){push(Math.min(Math.max(0,release-1),Math.round(acc/total*Math.max(0,release))),p);acc+=w;}
      push(release,spec.sm);push(m.s,spec.hit);
      // Follow through the active window while protecting the exact first hit.
      // Most strikes have modest body/limb movement; the turning kick continues its yaw.
      const last=m.s+m.a-1, first=spec.ft[0][0];
      if(last>m.s){const contact=flowBlend(spec.hit,first,.28,grounded);if(round){contact.yaw=22;contact.point='n';}push(last,contact);}
      // Recovery travels through the actual authored follow-through keys with no
      // extra held-contact pause. Keep weight distribution and settle into stance.
      const rt=spec.ft.reduce((n,k)=>n+k[1],0);let elapsed=0;
      for(let i=0;i<spec.ft.length;i++){
        const [p,w]=spec.ft[i];elapsed+=w;
        let q={...p};
        if(round){
          // Complete the rotation after the strike; retract the kicking leg while
          // the far/support foot pivots beneath the body. Never reverse yaw.
          q.yaw=[82,172,258,326,360][i]??360;
          if(i<3){q.fl=[-8,-18];q.nl=i===0?[87,-75]:i===1?[62,-105]:[30,-64];q.lean=i===0?-20:i===1?-6:5;q.flare=Math.max(1,3-i);}
        }
        const tick=Math.min(end-1,Math.max(last+1,Math.round(last+(end-1-last)*elapsed/rt)));
        push(tick,q);
      }
      for(let t=0,j=0;t<end;t++){
        while(j+1<anchors.length&&anchors[j+1].t<=t)j++;
        const a=anchors[j],b=anchors[j+1]||a,u=b.t===a.t?0:(t-a.t)/(b.t-a.t);
        const phase=t<release?'anticipation':t===release?'smear':t<=last?'contact':'recovery';
        let p=flowBlend(a.p,b.p,u,grounded,expression,phase,strike);
        if(drama&&t<release)p=actingAccent(p,drama[0],t,release,grounded);
        if(drama&&!round&&t>last)p=actingAccent(p,drama[1],t-last,end-1-last,grounded);
        // Rotate about the planted far foot, not the pelvis. The visual
        // offset is baked with the pose/hurtboxes and does not move the fighter.
        if(round&&t>m.s&&t<end-1){
          const R=FT.CharReforged,sk=R.skeleton(R.preparePose(p)),ref=R.skeleton(R.preparePose(spec.hit));
          const footX=s=>s.hip[0]+(s.fl.f[0]-s.hip[0])*s.cy-s.fl.f[2]*s.sy;
          const w=Math.min(1,(t-m.s)/3,(end-1-t)/5);
          p.x=(footX(ref)-footX(sk))*w;
        }
        if(t!==release)delete p.smear;
        else {p.smear=[spec.sm.smear[0],spec.sm.smear[1],spec.sm.smear[2]];}
        // Zero-frame starts and recovery use exact authored endpoints. Keep
        // ordinary ground support correction in the original renderer.
        frames.push({pose:p,phase,name:phase==='contact'?'contact':phase==='smear'?'smear':phase+' '+t});
      }
      spatialChoreography(frames,id,m,strike);
      if(!override)attackFlowCache.set(m,frames);
    }
    return frames[Math.max(0,Math.min(frames.length-1,sf|0))];
  }
  function expressiveCel(id,t,profile){
    const m=FT.fighters.canary.moves[id],spec=m&&(PURSUIT[id]||A[DIRECTIONAL_ACTING[id]||m.anim]);
    if(!spec)throw Error('unknown attack '+id);
    return flowAttackCel(spec,m,t,profile);
  }
  const anyHeld = (list, t, hold) => list[Math.floor(t / hold) % list.length];

  function celFor(f, o) {
    o = o || {};
    const rc = reforgedCel(f, o); if (rc) return rc;
    const a = o.anim || {}, sf = f.sf || 0, prof = FT.fighters[f.char || "canary"] || FT.fighters.canary, S = prof.specials;
    const tick = Math.floor((o.t || 0) * 60);
    const speed = Math.abs(f.vx || 0);
    switch (f.state) {
      case "attack": {
        const m = prof.moves[f.move];
        if (f.chain?.includes("throwbanner") || f.chain?.includes("throwally")) { const d=f.chain[0]==="throwbanner"?f.chain[1]:f.throwDir; return {pose:sf<7?(d==="up"?P.throwUp:d==="down"?P.throwDown:P.throwF):P.throwSettle,name:f.chain[0]==="throwally"?"throw ally":"throw banner",phase:"throw"}; }
        // grab throws share 5M's frame with a chain tag
        if (f.move === "5M" && f.chain && f.chain.includes("throw")) {
          const dir = f.throwDir || a.throwDir || "forward";
          return { pose: sf<8?(dir === "up" ? P.throwUp : dir === "down" ? P.throwDown : P.throwF):P.throwSettle, phase: "throw", name: "throw " + dir };
        }
        if (f.move === "5L" && f.chain && f.chain.includes("throwprop")) return { pose: P.throwF, phase: "throw", name: "throw object" };
        const spec = m && A[DIRECTIONAL_ACTING[f.move] || m.anim];
        if (spec) { const c = flowAttackCel(spec, m, sf); return Object.assign({ move: f.move }, c); }
        return { pose: P.ready, phase: "fallback", name: "ready" };
      }
      case "stand": {
        if (f.grounded && speed > 0.6) {
          if((f.vx*(f.face||1)<0 || (a.accel||0)*Math.sign(f.vx)<-.4) && speed>2) return { pose: P.brake, name: "brake" };
          const dist = a.dist ?? sf * speed;
          if (FT.Carry && o.world && FT.Carry.gaitFor(f, o.world) === "walk") { const i = Math.floor(((dist / 70) % 1 + 1) % 1 * 8); return { pose: WALK_CYCLE[i], name: "carry walk " + i }; }
          if (speed < 3.2) { const i = Math.floor(((dist / 84) % 1 + 1) % 1 * 8); return { pose: WALK_CYCLE[i], name: "walk " + i }; }
          const i = Math.floor(((dist / (f.carry || f.banner >= 0 ? 112 : CYCLE_LEN.run)) % 1 + 1) % 1 * 8);
          const pose=(f.carry || f.banner >= 0?CARRY_RUN_CYCLE:RUN_CYCLE)[i];
          if((a.accel||0)*Math.sign(f.vx)>.3)return {pose:{...pose,lean:pose.lean+(f.carry || f.banner>=0 ? 7 : 4)},name:"accelerate "+i};
          return {pose,name:"run "+i};
        }
        if (a.turnT > 0) return { pose: P.turn, name: "turn" };
        if (f.grounded && !f.carry && !(f.banner >= 0) && o.world && Array.isArray(o.world.stops) && o.world.stops.some(stop => stop.owner === f.id && stop.kind === "full" && stop.t > 0 && stop.room === f.room)) return {pose: SP.stopHold, name: "stopped time composure"};
        // A rare, interruptible gesture rather than a constantly fidgeting stance.
        const idleTick = Math.floor(a.phaseT ?? a.stateT ?? tick), cycle = ((idleTick % 480)+480)%480;
        const i = Math.floor(idleTick / 40) % 4;
        const free = !f.carry && !(f.banner >= 0) && !(f.held & ~FT.util.NO_AUTO);
        const gesture = free && cycle >= 396 && cycle < 432;
        if(f.carry || f.banner>=0) return {pose:i%2?P.breathe:P.ready,name:"idle"};
        return { pose: gesture ? (cycle < 402 ? P.impatient : cycle === 402 ? {...P.brushHair,smear:["fa",P.impatient.fa,{kind:"ribbon",width:2.5,trail:1,curve:6,palette:"cloth"}]} : cycle < 418 ? P.brushHair : cycle < 426 ? P.actingLook : P.actingBreathe) : i % 2 ? P.actingBreathe : P.actingReady, name: gesture ? "idle gesture" : "idle" };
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
      case "dash": return { pose: sf === 1 && !f.carry && !(f.banner>=0) ? {...P.dash,smear:["nl",P.actingReady.nl,{kind:"ribbon",width:4.8,trail:1,curve:10,palette:"cloth"}]} : sf < 3 ? P.dash : (Math.floor(sf / 4) % 2 ? P.dash2 : P.dash), name: "dash" };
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
      case "climb": { const i=climbIndex(f,a,o.world); return { pose:CLIMB_CYCLE[i], name:"climb " + (i+1) }; }
      case "door": return { pose: P.door, name: "door" };
      case "led": {
        const {s}=FT.ledTiming(f,prof);
        if (f.ledAir && !f.grounded) {
          if (sf < s - 3) return {pose:SP.airLedGather,name:"air LEDs gather",phase:"anticipation"};
          if (sf < s - 1) return {pose:SP.airLedWind,name:"air LEDs overhead windup",phase:"anticipation"};
          if (sf === s - 1) return {pose:SP.airLedSmear,name:"air LEDs downward smear",phase:"smear"};
          if (sf < s + 3) return {pose:SP.airLedRelease,name:"air LEDs downward release",phase:"contact"};
          if (sf < s + 10) return {pose:SP.airLedRecoil,name:"air LEDs recoil",phase:"recovery"};
          return {pose:SP.airLedSettle,name:"air LEDs settle",phase:"recovery"};
        }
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
        return { pose: P.throwSettle, name: "settle", phase: "recovery" };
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
        if (f.grounded && speed > 0.4) { const c = gaitCel("rev", REV_CYCLE, a.dist ?? sf), w = c.pose; pose = Object.assign({}, pose, { nl: w.nl, fl: w.fl, y: w.y, lean: (pose.lean || 0) - 2, plant: w.plant }); }
        return { pose, name: ph < 7 ? "rev grip" : ph < 11 ? "rev pull" : "rev reset", watch: true, cord: ph >= 7 && ph < 11 };
      }
      case "netted": return {pose:K(16, -5, [30,-65], [-22,-30], [24,85], [22,90], {face:"hurt",ground:f.grounded}),name:"tangled"};
      case "lasso": return netCast(f, sf, S);
    }
    return { pose: P.ready, name: "ready" };
  }

  // Final pose: cel + secondary hair motion + expression + carry/IK hooks.
  // Authored poses supply the shapes. Interpolate *foot targets* rather than
  // knee angles on the ground, and solve a fixed-length leg chain every time.
  function motionMix(from,to,t,grounded) {
    const R=FT.CharReforged, mix=(x,y)=>x+(y-x)*t;
    const p0=R.preparePose(from),p1=R.preparePose(to),p={...p0};
    for(const n of ["x","y","lean","yaw"])p[n]=mix(p0[n]||0,p1[n]||0);
    if(p0.headSeat!==undefined||p1.headSeat!==undefined)p.headSeat=mix(p0.headSeat??2,p1.headSeat??2);
    for(const n of ["na","fa","nl","fl"])p[n]=p0[n].map((v,i)=>mix(v,p1[n][i]));
    delete p.plant; delete p.smear; delete p.tail; delete p.feet; delete p.faceOverride;
    p.ground=false;
    if(grounded){
      const s0=R.skeleton(p0),s1=R.skeleton(p1),feet={};
      for(const n of ["nl","fl"])feet[n]=[mix(s0[n].f[0],s1[n].f[0]),Math.max(1.6,mix(s0[n].f[1],s1[n].f[1]))];
      const low=Math.min(feet.nl[1],feet.fl[1]); for(const n of ["nl","fl"])feet[n][1]-=low-1.6;
      const reach=R.BONE.thigh+R.BONE.shin-.25;
      for(const n of ["nl","fl"]){const [x,y]=feet[n];p.y=Math.min(p.y,y+Math.sqrt(Math.max(1,reach*reach-(x-p.x)**2)));}
      // Keep a reasonable knee bend even when both feet come close together.
      p.y=Math.max(p.y,10.6); p.feet=feet;
    }
    return p;
  }
  function bodyMomentum(p,f,o,cel,a){
    const q=a.bodyMotion;if(!q||!FT.CharReforged||f.carry||f.banner>=0)return p;
    const speed=Math.abs(f.vx||0),face=f.face||1;
    const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
    if(f.state==='air' && /jump rise|short hop|^apex$|^fall$|long fall|^air brake$/.test(cel.name)){
      const v=q.airV, run=clamp(speed/6,0,1),kind=a.jumpKind||'stand';
      const rise=kind==='dash'?M.riseDash:kind==='run'?M.riseRun:a.shortHop?M.hop:P.rise;
      const apex=motionMix(P.apex,M.apexRun,run,false);
      const fall=motionMix(P.fall,M.fallBrace,ease((v-4)/9),false);
      // The initial extension is decisive; the tuck and fall evolve with vertical velocity.
      const extension=K(22,run*22-6,[13,-16],[-26,-12],[142,22],[-40,46],AIR);
      const lift=motionMix(extension,rise,ease((a.airT||0)/7),false);
      const out=v<-1?motionMix(lift,apex,ease((v+9)/8),false):motionMix(apex,fall,ease((v+1)/9),false);
      out.lean=clamp(out.lean+q.tilt*.8,-42,45);out.na=[out.na[0]+q.tilt*.65,out.na[1]];out.fa=[out.fa[0]+q.tilt*.45,out.fa[1]];
      if(cel.name==='air brake')return motionMix(out,M.airBrake,.65,false);
      return out;
    }
    if(f.state==='air' && cel.name==='fast fall') {
      const out=motionMix(M.stompSnap,P.plummet,ease(((a.ffT||0)-2)/6),false);out.lean=clamp(out.lean+q.tilt*.55,-36,38);return out;
    }
    if(f.state==='squat' && f.grounded){
      const t=ease(((f.sf||0)+1)/3);return motionMix(speed>2?M.firstStep:P.actingReady,speed>2?M.squatRun:P.squat,t,true);
    }
    if(!f.grounded || !['stand','land'].includes(f.state)||a.recoverT>0||cel.name==='stopped time composure'||cel.name==='idle gesture'||p.smear)return p;
    if(f.state==='land'||q.impact>.035){
      const power=clamp((a.landPower||0)/12,0,1),weight=clamp(q.impact*(.55+.65*power),0,1);
      const base=(f.state==='land'||/landing/.test(cel.name)) ? (speed>1.5?M.settle:P.actingReady) : p;
      const out=motionMix(base,M.landHard,weight,true);out.face=weight>.35?'focus':base.face;
      return out;
    }
    if(q.brake>.045 || q.turn>0 || cel.name==='pivot'||cel.name==='turn'){
      const weight=clamp(q.brake,0,1),base=motionMix(P.actingReady,M.settle,ease(speed/3),true);
      const out=motionMix(base,M.skid,weight,true);out.lean=clamp(out.lean+q.tilt*.35,-40,23);
      if(speed>.7 && q.brake>.12)out.faceOverride=q.dir;
      if(q.turn>0 && speed<3.2){delete out.faceOverride;out.yaw=100*ease(q.turn/6);}
      return out;
    }
    // Push-off poses keep their authored silhouettes and the existing one-tick smear.
    if(cel.name==='push off'||cel.name==='first step'){
      const out={...p,lean:clamp(p.lean+q.tilt*.45,-25,40)};return out;
    }
    return p;
  }
  // Authored locomotion keys for the impulses. Keep legs articulated in the
  // normal human hinge direction. Unlike combat, the keys are blended with
  // real momentum; the rig and existing independent hair simulation do the rest.
  const TRAVEL_KEYS={
    secondThrust:K(22,-17,[12,-12],[-34,-18],[154,24],[-58,26],{...AIR,face:"focus"}),
    secondTuck:K(22,24,[78,-105],[32,-83],[-45,64],[85,65],{...AIR,face:"focus"}),
    secondReach:K(22,8,[53,-71],[-21,-42],[90,37],[-48,55],AIR),
    wallThrust:K(22,42,[-64,-12],[-15,-50],[104,26],[-64,34],{...AIR,face:"focus"}),
    wallTuck:K(22,28,[72,-85],[-35,-55],[-48,57],[92,51],{...AIR,face:"focus"}),
    wallRelease:K(22,13,[45,-58],[-26,-28],[-26,58],[76,37],AIR),
    slideLaunch:K(22,25,[14,-32],[-50,-24],[-54,24],[79,44],{...AIR,face:"focus"}),
    vaultSwing:K(22,37,[80,-104],[36,-82],[64,38],[45,50],{...AIR,face:"focus"}),
    climbRelease:K(22,16,[46,-63],[-32,-35],[128,24],[-43,62],AIR),
    rideBrace:K(15,-8,[40,-58],[-30,-42],[62,31],[-52,34],{face:"focus"})
  };
  function traversalMomentum(p,f,o,cel,a){
    const q=a.traverseMotion;if(!q||q.state!==f.state||!FT.CharReforged||f.carry||f.banner>=0)return p;
    const t=q.age||0,sf=f.sf||0,speed=Math.abs(f.vx||0),ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
    const mix=(x,y,w,g=false)=>motionMix(x,y,ease(w),g);
    const react=(out,amount=1)=>{out={...out};out.lean=clamp(out.lean+q.tilt*.48*amount,-48,48);out.na=[out.na[0]+q.follow*.48*amount,out.na[1]];out.fa=[out.fa[0]+q.follow*.30*amount,out.fa[1]];return out;};
    if(f.state==='air'&&!f.fastFall){
      let base=bodyMomentum(P.apex,f,o,{name:'apex'},a);
      if(!a.bodyMotion)base=p;
      if(q.kind){
        const k=q.burstAge, power=q.burstPower;
        const routes={second:[TRAVEL_KEYS.secondThrust,TRAVEL_KEYS.secondTuck,TRAVEL_KEYS.secondReach],wall:[TRAVEL_KEYS.wallThrust,TRAVEL_KEYS.wallTuck,TRAVEL_KEYS.wallRelease],slideJump:[TRAVEL_KEYS.slideLaunch,M.riseDash,TRAVEL_KEYS.wallRelease],climbExit:[M.climbPush,TRAVEL_KEYS.climbRelease,M.apexRun],vaultExit:[M.vaultRelease,TRAVEL_KEYS.vaultSwing,M.apexRun],ledgeExit:[M.climbPush,TRAVEL_KEYS.climbRelease,P.fall],dashExit:[M.dashEnd,M.apexRun,P.fall]};
        const keys=routes[q.kind];if(keys){
          const out=k<5?mix(keys[0],keys[1],(k-1)/4):k<10?mix(keys[1],keys[2],(k-5)/5):mix(keys[2],base,(k-10)/8);
          out.lean=clamp(out.lean+q.tilt*.22*power,-48,48);
          // Hair is still independently integrated. No flip through the floor or
          // sudden 90-degree head rotations on ordinary jumps.
          if((q.kind==='second'||q.kind==='wall')&&k<2.1&&k>=1){out.smear=['nl',q.kind==='wall'?M.wallKickTuck.nl:M.kickoff.fl,{kind:'ribbon',width:3.0,trail:1,curve:q.kind==='wall'?9:-6,palette:'cloth'}];}
          return react(out,.75);
        }
      }
      // Air reversal: lag the arms/torso against the steering impulse, without
      // changing facing, hitboxes or air control. Existing fast fall stays sharp.
      if(/jump rise|short hop|^apex$|^fall$|long fall|^air brake$/.test(cel.name))return react(p,.55);
      return p;
    }
    if(f.state==='airdash'){
      const duration=(FT.fighters[f.char||'canary']||FT.fighters.canary).airDash.frames||11;
      const direction=airDashCel({...f,sf:Math.min(3,duration-3)},a,FT.fighters[f.char||'canary']||FT.fighters.canary).pose;
      const out=sf<3?mix(M.dashBurst,direction,sf/3):mix(direction,M.dashEnd,(sf-(duration-5))/5);
      return react(out,.85);
    }
    if(f.state==='wallslide'){
      // The wall side is attached later by contacts(); only adjust the torso and
      // unplanted leg here. No face flip or free-floating hand targets.
      const out={...p,lean:-18+8*ease(t/8),fl:[12+18*ease(Math.abs(f.vy||0)/4),-36-26*ease(t/9)]};
      return out;
    }
    if(f.state==='vault'){
      return sf<5?mix(M.vaultPlant,TRAVEL_KEYS.vaultSwing,sf/5):mix(TRAVEL_KEYS.vaultSwing,M.vaultRelease,(sf-5)/9);
    }
    if(f.state==='ledge'){
      const out=mix(M.ledgeReach,M.ledgeHang,t/6);out.lean=-5+Math.max(-3,Math.min(3,q.tilt*.15));return out;
    }
    if(f.state==='mantle')return p; // contacts() blends the climb using the actual lip distance.
    if(f.state==='climb')return p; // resolved with 3D contact IK after motion overlays
    if(f.state==='dash'&&!p.smear){
      const out=mix(P.dash,P.dash2,ease((sf-2)/8),true);out.lean=clamp(out.lean+q.tilt*.35,10,42);return out;
    }
    if(f.state==='stand'&&f.grounded&&f.ground?.mass&&speed<.8&&cel.name!=='stopped time composure'&&cel.name!=='idle gesture'){
      const weight=clamp(Math.abs(q.surface)/14+Math.abs(q.tilt)/30,0,.85);
      if(weight>.04){const out=mix(p,TRAVEL_KEYS.rideBrace,weight,true);out.lean=clamp(out.lean+q.surface*.45,-26,24);return out;}
    }
    if(f.state==='squat'&&a.slideJump){return mix(M.slideRise2,M.squatRun,(sf+1)/3,true);}
    if(f.state==='stand'&&a.prevState==='slide'&&a.recoverT>0){
      const u=clamp((9-a.recoverT)/9,0,1);return u<.45?mix(M.slideRise1,M.slideRise2,u/.45,true):mix(M.slideRise2,M.slideRise3,(u-.45)/.55,true);
    }
    return p;
  }
  // Momentum assists the recoil only; the authored leg supports and active hit poses stay fixed.
  // A brief envelope brings the torso back to its final key before the next input.
  function combatMomentum(p,f,cel,a){
    const q=a.combatMotion,m=FT.fighters[f.char||"canary"]?.moves[f.move];
    if(f.state!=="attack"||cel.phase!=="recovery"||!q||q.move!==f.move||!m||p.smear||f.carry||f.banner>=0)return p;
    const r=(f.sf||0)-m.s-m.a,weight=clamp(Math.min((r+1)/4,(m.r-r-1)/5),0,1);
    const offset=Math.round(q.tilt*weight*.7*2)/2,follow=Math.round(q.follow*weight*.55*2)/2;
    return {...p,lean:(p.lean||0)+offset,na:[p.na[0]-follow,p.na[1]],fa:[p.fa[0]-follow*.65,p.fa[1]]};
  }
  // Local head/neck pose for every live animation. The body keys, feet, hands,
  // authored attacks and hitboxes remain exactly as before. Head pitch is
  // relative to the renderer's existing roll quarter-turn; neck bends locally.
  function articulateHead(p,f,cel,a){
    const lean=p.lean||0,quarter=!p.slideGround&&Math.abs(lean)>50?Math.round(lean/90)*90:0;
    const residual=lean-quarter, q=a.headMotion||{}, sf=f.sf||0;
    let pitch=clamp(residual*.30,-22,22),neck=clamp(-residual*.15,-12,12),weight=1;
    switch(f.state){
      case 'stand': pitch=Math.abs(f.vx||0)>.6?clamp(lean*.15+2,-8,8):lean*.16; neck=-lean*.25;break;
      case 'air': pitch+=clamp((f.vy||0)*1.15,-12,15);break;
      case 'squat':case 'crouch': pitch+=8;neck+=3;break;
      case 'land':pitch+=12*Math.max(0,1-sf/9);neck+=5;break;
      case 'dash':case 'airdash':pitch+=4;neck-=4;break;
      case 'slide':pitch-=8;neck-=4;break;
      case 'wallslide':case 'ledge':case 'mantle':case 'climb':case 'vault':pitch-=8;neck-=3;break;
      case 'stopwind':pitch+=12;neck+=4;break;
      case 'stopcast':pitch-=5;break;
      case 'guard':case 'gstun':case 'counter':pitch+=5;break;
      case 'hit':case 'tumble':case 'parried':case 'clash':pitch-=10;neck-=5;break;
      case 'attack':pitch+=cel.phase==='anticipation'?-5:cel.phase==='contact'?7:cel.phase==='recovery'?2:0;weight=(cel.phase==='contact'||p.smear)? 0 : 1;break;
      case 'down':case 'ko':case 'dead':case 'landroll':case 'adodge':case 'dodge':weight=.25;break;
    }
    if(p.flat||p.fit||Math.abs(lean)>60)weight=Math.min(weight,.35);
    if(f.carry||f.banner>=0)weight*=.65;
    const quant=v=>Math.round(v*2)/2;
    return {...p,headPitch:p.headPitch??quant(clamp(pitch+(q.pitch||0)*weight,-32,32)),neckPitch:p.neckPitch??quant(clamp(neck+(q.neck||0)*weight,-20,20))};
  }
  function pose(f, o) {
    o = o || {};
    const a = o.anim || {};
    const cel = celFor(f, o);
    let p = Object.assign({}, cel.pose);
    p = bodyMomentum(p,f,o,cel,a);
    p = traversalMomentum(p,f,o,cel,a);
    p = combatMomentum(p,f,cel,a);
    if(f.state === "climb") p = climbMotion(f,o,a);
    else if(a.climbNet) a.climbNet=null;
    // Resolve environmental grips last, after visual inertia has adjusted the pose.
    p = contacts(p, f, o, cel);
    if (["hit","tumble"].includes(f.state) && f.lastHitDir) p.faceOverride=-f.lastHitDir;
    // restrained secondary motion: the skirt flares a little while falling or dashing, never while frozen
    if (!f.grounded && !p.flare) p.flare = Math.round(Math.max(0, Math.min(4, (f.vy || 0) * 0.3)));
    if (cel.skid) p.flare = 2;
    if (f.carry || f.banner >= 0) delete p.faceOverride;
    if (["stopwind", "stopcast"].includes(f.state) || cel.watch) p.watch = true;
    if (cel.cord) p.cord = true;
    if (o.blink && !p.face) p.face = "hurt";
    // hair: velocity spring from the renderer, quantised so the tails also step.
    const q = v => Math.round(v * 2) / 2;
    if (!p.tail) p.tail = [q(Math.max(-1, Math.min(1, (a.hairX || 0) * (f.face || 1) * 0.35))), q(Math.max(-1, Math.min(1, -(a.hairY || 0))))];
    if (FT.Carry && (f.carry || f.banner >= 0) && o.world) p = FT.Carry.applyPose(p, f, o.world, cel);
    if (FT.Carry && f.state === "carried" && o.world) p = FT.Carry.riderPose(p, f, o.world);
    if (FT.Carry && f.state === "hold" && o.world) p = FT.Carry.holdReach(p, f, o.world);
    return articulateHead(p,f,cel,a);
  }
  // Pose-specific visual seating: retain the approved pre-1.12.7 ready/guard
  // silhouette. Acting-ready and acting-breathe retain the lowered anchor.
  // These are presentation metadata only, not bone lengths or collision data.
  for (const name of ["ready","breathe","guard"]) P[name].headSeat=0;
  // Coverage manifest: every fighter state and move id that has authored cels.
  const STATES = ["stand", "squat", "crouch", "land", "air", "dash", "airdash", "dodge", "adodge", "recover", "guard", "gstun", "parried", "clash", "hit", "tumble", "down", "ko", "dead", "getup", "escape", "grab", "hold", "grabbed", "carried", "climb", "door", "led", "toss", "counter", "stopcast", "stopwind", "lasso", "netted","attack","slide","vault","wallslide","ledge","mantle","landroll"];
  FT.CanaryAnim = { expressiveCel, expressiveProfile, expressiveTime, expressiveProfiles, articulateHead, pose, celFor, attackCel:flowAttackCel, P, SP, A, M, PURSUIT, RUN_CYCLE, CARRY_RUN_CYCLE, WALK_CYCLE, CLIMB_CYCLE, JOG_CYCLE, REV_CYCLE, SHUFFLE_CYCLE, strideFor, CYCLE_LEN, STATES, K };
  // World distance between foot contacts for the gait currently drawn (0 when no gait plays).
  function stepLength(f, a) {
    const sp = Math.abs(f.vx || 0), run = (FT.fighters.canary.run || 6);
    if (f.state === "stopwind") return sp > 0.4 ? CYCLE_LEN.rev / 2 : 0;
    if (f.state !== "stand" || sp <= 0.6 || a.phase === "brake") return 0;
    if (f.carry && FT.Carry && FT.Carry.STANCE && f.carry.type === "fighter") return CYCLE_LEN.shuffle / 2;
    const loaded = !!f.carry || f.banner >= 0;
    if (!loaded && a.gaitPhysics?.walk > 0) return a.gaitPhysics.length / 2;
    return sp / run < 0.62 ? CYCLE_LEN[loaded?"carryjog":"jog"] / 2 : CYCLE_LEN[loaded?"carryrun":"run"] / 2;
  }
  if (FT.AnimCore) FT.AnimCore.register("canary", { pose, celFor, stepLength, states: STATES, moves: A, pursuit: PURSUIT, cycles: { run: RUN_CYCLE, jog: JOG_CYCLE, walk: WALK_CYCLE, rev: REV_CYCLE, shuffle: SHUFFLE_CYCLE, climb: CLIMB_CYCLE }, poses: Object.assign({}, P, SP, M) });
})(globalThis);
