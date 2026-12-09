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
  // Duct crawl (1.21.2): a planted hands-and-feet gait. Every contact is an IK target pinned to the floor for its whole
  // stance (palms and soles lie flat there, the rig switches to the open-palm hand and flat foot on its own), then swings
  // forward with a small lift. Stance sweep S art units at duty D means the body travels S while a limb is planted, so the
  // cycle length is S*1.5/D world px and a planted hand never slides on the floor; the whole cycle is driven by distance.
  const CRAWL_STRIDE=16, CRAWL_DUTY=.44, CRAWL_FLOOR=1.5, CRAWL_SHX=8.8;
  const CRAWL_LEN=CRAWL_STRIDE*1.5/CRAWL_DUTY;
  const crawlSched=(q,x0,lift)=>{q=((q%1)+1)%1;const S=CRAWL_STRIDE,D=CRAWL_DUTY;if(q<D)return [x0+S/2-S*q/D,0];const t=(q-D)/(1-D);return [x0-S/2+S*t*t*(3-2*t),lift*Math.sin(Math.PI*t)];};
  const crawlRest={na:[CRAWL_SHX+1,0],fa:[CRAWL_SHX-5.5,0],nl:[-9,0],fl:[-15,0]};
  const crawlPose=(u,w=1)=>{const f=u*Math.PI*2,c=Math.cos,s=Math.sin,mix=(a,b)=>a+(b-a)*w,H=CRAWL_SHX+1,F=-10;
    const g={na:crawlSched(u,H,6),fa:crawlSched(u+.5,H,6),nl:crawlSched(u+.5,F,6),fl:crawlSched(u,F,6)},T={};
    for(const n of ["na","fa","nl","fl"])T[n]=[mix(crawlRest[n][0],g[n][0]),CRAWL_FLOOR+mix(0,g[n][1])];
    return {...K(6-.7*w*c(2*f),62+2*w*c(2*f),[0,-90],[0,-90],[10,10],[10,10],{ground:false,yaw:7+2*w*s(f),hd:[2,-4]}),reach:{na:T.na,fa:T.fa},feet:{nl:T.nl,fl:T.fl}};};
  const CRAWL_CYCLE = Array.from({length:8},(_,i)=>crawlPose(i/8));
  const CRAWL_REST = crawlPose(0,0);
  // FK twin of the rest pose: lets the hoist track and other mixers blend into it (their mixers do not carry IK targets).
  const CRAWL_REST_FK = FT.CharReforged ? FT.CharReforged.preparePose({...CRAWL_REST}) : CRAWL_REST;
  const VENT_REACH_POSE = K(16, -4, [4, -10], [-6, -16], [158, 150], [166, 156], {ground:true});
  const VENT_HOIST_POSE = K(26, 18, [70, -118], [64, -112], [150, 110], [152, 112], {ground:false});
  const VENT_HANG_POSE = K(23, -8, [10, -30], [-4, -36], [168, 40], [166, 44], {ground:false});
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
    revBrace: K(17.6, -9, [18, -34], [-18, -10], [20, 116], [82, 58], { face: "focus", yaw: -14 }),
    revGrip: K(18.0, -10, [23, -34], [-18, -9], [34, 108], [60, 74], { face: "focus", yaw: -14 }),
    revPull: K(16.6, -21, [35, -46], [-28, -15], [60, 110], [-88, 22], { face: "grit", yaw: -15 }),
    revReturn: K(17.1, -14, [30, -40], [-20, -12], [100, 68], [-28, 18], { face: "grit", yaw: -10 }),
    revReset: K(18.2, -7, [18, -28], [-14, -8], [44, 94], [24, 82], { face: "smirk", yaw: -8 }),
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

  // Full-speed sprint, authored independently of the ordinary run. Four phases
  // per foot: reach, absorption, knee drive, toe-off. Opposing arm pumps,
  // lowered center and forward spine; mirror without changing anatomy.
  const SPRINT_DRIVE_HALF=[
    K(17.7,26,[48,-18],[-23,-65],[-49,64],[52,91],{face:"focus",headSeat:.5}),
    K(16.2,30,[36,-64],[30,-119],[-28,77],[33,105],{face:"focus",headSeat:.5}),
    K(17.3,32,[3,-44],[85,-111],[16,92],[-18,80],{face:"focus",headSeat:.5}),
    K(18.5,29,[-42,-12],[72,-65],[54,90],[-46,64],{face:"focus",headSeat:.5})
  ];
  const SPRINT_DRIVE=SPRINT_DRIVE_HALF.concat(SPRINT_DRIVE_HALF.map(swapLR));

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
    revBrace:K(17.5,-12,[20,-38],[-20,-12],[18,121],[84,54],F),
    revGrip:K(17.8,-11,[24,-35],[-20,-10],[32,110],[62,72],F),
    revPull:K(16.4,-25,[38,-50],[-30,-18],[63,112],[-94,16],{face:"grit",yaw:-15}),
    revReturn:K(16.9,-16,[32,-42],[-22,-14],[106,64],[-32,14],{face:"grit",yaw:-10}),
    revReset:K(18.0,-8,[19,-29],[-15,-8],[46,98],[20,80],{face:"smirk"})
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
  // Woodrow: a continuous sprint with loaded contact, toe-off, long flight,
  // heel recovery and a reaching landing. Each row is ankle x/y and toe pitch.
  // The opposite leg uses the same cycle exactly half a revolution later.
  // Four independently directed gait profiles, in rig units. Each profile
  // shares contact events, not poses: touchdown, load, extension, flight,
  // recovery and preparation. A continuous phase prevents beat resets.
  const WOOD_PROFILES=[
    /* 1.22.9 run pass (owner reference: Umamusume): lower, more forward lean at everyday sprint speeds, longer reach, higher knee drive, bigger bent-elbow arm pump, a little more vertical bound. Top profile unchanged. */
    {speed:7,lean:27,hip:16.5,bob:1.9,head:13,neck:-6,twist:7.5,arm:64,back:-12,reach:13.2,lift:13.2,contact:-.30,hipTravel:.85},
    {speed:26,lean:45,hip:15.7,bob:2,head:21,neck:-9,twist:9.5,arm:70,back:-20,reach:15.8,lift:13.4,contact:.02,hipTravel:1.2},
    {speed:40,lean:56,hip:15.5,bob:1.3,head:25,neck:-10,twist:10.5,arm:74,back:-25,reach:16.3,lift:12.4,contact:.38,hipTravel:1.4},
    {speed:56,lean:67,hip:15.4,bob:.85,head:28,neck:-12,twist:11,arm:58,back:-28,reach:17.2,lift:10.7,contact:.76,hipTravel:1.5}
  ];
  // Contact -> load -> toe-off -> extended flight -> heel recovery -> reach.
  // Preserve a long silhouette for several keys instead of immediately tucking.
  // Airborne arc after a short, physically locked stance. The forward
  // leg reaches down before landing; the rear leg trails before folding.
  // x is in rig units, y is ankle height, pitch is shoe rotation.
  const WOOD_SWING=[
    [-5,1.6,0],[-11,5.0,-27],[-15,7.2,-34],[-14,9.1,-30],
    [-10,10.2,-19],[-4,10.0,-7],[2,8.5,4],[8,6.5,10],
    [12,5.1,9],[13,3.8,6],[9,2.8,2],[5,1.6,0]
  ];
  const woodEase=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  function woodBeatEnvelope(age,chain){
    if(!chain||age<0||!Number.isFinite(age))return {load:0,thrust:0,follow:0};
    // A late/missed timing never produces a new thrust. Age resets on actual
    // success, including a barrier cap. Shape the return over several ticks.
    const load=FT.MomentumRecursion.load(age);
    const thrust=chain>=2?(1-woodEase((age-2)/5))*(.65+.35*woodEase(age/2)):0;
    const follow=chain>=2?woodEase(age/3)*(1-woodEase((age-4)/6)):0;
    return {load,thrust,follow};
  }
  function woodStride(f,p,q,grade){
    const w=q.woodRun||0;if(f.char!=='dummy'||w<.001)return p;
    const R=FT.CharReforged,u=((q.u%1)+1)%1,phase=u*Math.PI*2,mix=(a,b,k)=>a+(b-a)*k;
    const speed=q.woodSpeed??Math.abs(f.vx||0);let i=0;while(i<2&&speed>WOOD_PROFILES[i+1].speed)i++;
    const A=WOOD_PROFILES[i],B=WOOD_PROFILES[i+1],t=woodEase((speed-A.speed)/(B.speed-A.speed));
    const v=k=>mix(A[k],B[k],t),superRun=woodEase((speed-40)/16);
    const beatAge=q.woodBeatAge??f.woodBeatAge??-1;
    const beat=woodBeatEnvelope(beatAge,q.woodBeatChain??f.woodChain??0);
    // The impulse peak is visible as an authored forward drive, even without VFX.
    const peakDrive=(q.woodBeatChain||0)?FT.MomentumRecursion.sample(beatAge)*woodEase((beatAge-15)/3):0;
    const sample=(u,k)=>{const z=clamp(u,0,1)*(WOOD_SWING.length-1),i=Math.min(WOOD_SWING.length-2,Math.floor(z)),t=z-i;
      const a=WOOD_SWING[Math.max(0,i-1)][k],b=WOOD_SWING[i][k],c=WOOD_SWING[i+1][k],d=WOOD_SWING[Math.min(WOOD_SWING.length-1,i+2)][k];
      const tangent=(l,r)=>l*r>0?2*l*r/(l+r):0;
      const m=tangent(b-a,c-b),n=tangent(c-b,d-c);
      return b+t*(m+t*(3*(c-b)-2*m-n+t*(2*(b-c)+m+n)));};
    const base=R.skeleton(R.preparePose(p));
    // Root is authored first: hip shifts forward through each drive and sinks
    // during weight acceptance. Stable high-speed torso; delayed upper body.
    const step=(u*2)%1,load=woodEase(step/.16)*(1-woodEase((step-.16)/.25)),
      release=woodEase((step-.19)/.22)*(1-woodEase((step-.42)/.44));
    p.x=mix(p.x||0,v('hipTravel')*(release-load*.6)+beat.thrust*1.8-beat.load*.9+peakDrive*.7,w);
    p.lean=mix(p.lean,v('lean')+(2.7-1.8*superRun)*(load-release)+.7*Math.sin(phase)+beat.thrust*5-beat.load*2+peakDrive*1.1,w);
    p.yaw=mix(p.yaw||0,(3.7-1.3*superRun)*Math.sin(phase-.27),w);
    p.y=mix(p.y,v('hip')+v('bob')*(release-load)-beat.load*1.25+beat.thrust*.55,w);
    p.headSeat=mix(p.headSeat??.5,.72,w);p.uprightHead=true;
    p.headPitch=mix(p.headPitch??2,v('head')+(.85-.50*superRun)*Math.cos(phase*2-.7)+beat.follow*(1.8-.6*superRun)-beat.thrust*1.8,w);
    p.neckPitch=mix(p.neckPitch??0,v('neck')+1.1*Math.sin(phase*2-.6)-beat.thrust*2,w);
    p.woodShoulder=w*v('twist')*Math.sin(phase+.22);
    p.woodSpine=w*(1.6*Math.sin(phase*2-.9)+beat.load*.9-beat.thrust*1.1);
    p.woodHem=w*(.24+.20*Math.sin(phase-1.05)+beat.follow*.92+beat.thrust*.30);
    p.woodAnkle={};p.woodContacts={};p.woodContactInfo={};
    // A real world-space stance spans 10 rig units, irrespective of speed.
    // At 56 world px/tick the whole contact is shorter than a 60 Hz tick.
    // Do not hold the leg on the floor after its anatomical release point.
    const stance=10, length=q.length||Math.max(120,speed*60/2.2), fraction=Math.min(.22,stance*R.PX/length);
    const reach=R.BONE.thigh+R.BONE.shin-.25;
    for(const [n,offset] of [['nl',0],['fl',.5]]){
      const cycle=(u+offset)%1;
      const travel=Number.isFinite(q.woodTravel)&&Number.isFinite(q.woodTouch?.[n])?(q.woodTravel-q.woodTouch[n])/R.PX:cycle*length/R.PX;
      const planted=travel>=0&&travel<stance&&cycle<.26;
      const release=q.woodRelease?.[n]??fraction;
      const swing=clamp((cycle-release)/(1-release),0,1);
      // At touchdown and release the target is identical to the swing endpoint.
      let x=planted?5-travel:sample(swing,0),pitch=planted?0:sample(swing,2),y=planted?1.6:sample(swing,1);
      if(!planted){const mid=Math.sin(Math.PI*swing)**2;x+=Math.sign(x)*mid*(v('reach')-13)*.35;y=1.6+(y-1.6)*v('lift')/10.4;}
      // Account for the actual yaw projection so the planted ankle stays at
      // its surface-relative X, even while the torso counter-rotates.
      const projectedX=x, z=(n==='nl'?1:-1)*R.BONE.hipZ, yaw=(p.yaw||0)*Math.PI/180, hx=p.x||0;
      x=hx+(projectedX-hx+z*Math.sin(yaw))/Math.cos(yaw);
      const slope=Math.max(-5,Math.min(5,grade*projectedX));
      // Shoe geometry extends 4.55 units forward of ankle. Clearance follows
      // the sole when the toe points down; no underground toe during push-off.
      const slopePitch=-Math.atan(grade)*180/Math.PI;
      pitch+=slopePitch;
      if(!planted){const angle=(pitch-slopePitch)*Math.PI/180;y=Math.max(y,1.6+Math.max(4.55*-Math.sin(angle),1.85*Math.sin(angle),0));}
      y-=slope;
      // Preserve the planted target, adjust root slightly when needed, and
      // constrain only the free leg to anatomical reach (no hip collapse).
      if(planted)p.y=Math.min(p.y,y+Math.sqrt(Math.max(1,reach*reach-(x-hx)**2)));
      else {const limit=Math.sqrt(Math.max(1,reach*reach-(y-p.y)**2));x=hx+clamp(x-hx,-limit,limit);}
      const foot=base[n].f;
      p.feet[n]=[mix(foot[0],x,w),mix(foot[1],y,w)];
      p.woodAnkle[n]=[pitch,w];p.woodContacts[n]=planted&&w>.995;
      p.woodContactInfo[n]={travel,projectedX,phase:cycle,planted:p.woodContacts[n]};
    }
    // Shoulder leads the hand; elbow opens during the backward drive and
    // folds later in the return. At the final tier, the arms become economical.
    for(const [n,offset] of [['na',0],['fa',Math.PI]]){
      const a=phase+offset,drive=-Math.cos(a-.16)+.12*Math.sin(2*a-.35),bend=(1-Math.cos(a-.48))*.5;
      p[n]=[mix(p[n][0],v('back')+v('arm')*drive+4*Math.sin(2*a)+(n==='fa'?2:0)-beat.thrust*5* Math.max(0,-drive),w),mix(p[n][1],54+66*bend-beat.thrust*7*Math.max(0,-drive),w)];
    }
    // Separate, narrow cloth smear: no attack trace/hitbox/attack VFX side effects.
    if(speed>40&&beat.thrust>.82&&w>.95){const n=Math.cos(phase-.16)>0?'na':'fa';p.woodSmear=[n,[p[n][0]+12,p[n][1]+4],{kind:'ribbon',width:1.25,trail:.7,curve:2,palette:'cloth'}];}
    for(const [x,y] of Object.values(p.feet))p.y=Math.min(p.y,y+Math.sqrt(Math.max(1,reach*reach-(x-(p.x||0))**2)));
    p.face='focus';return p;
  }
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
      const sprint=q.sprint||0;
      if(sprint>0){const d=SPRINT_DRIVE[k];for(const n of ['y','lean','headSeat'])p[n]=lerp(p[n],d[n],sprint);for(const n of ['nl','fl','na','fa'])p[n]=p[n].map((v,h)=>lerp(v,d[n][h],sprint));if(sprint>.5)p.face=d.face;}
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
    if(f.char==='dummy'&&q.woodRun>.001){woodStride(f,p,q,grade);return {pose:p,name:'wood overdrive stride '+i,step:i%4===0};}
    return {pose:p,name:((q.sprint||0)>.15?'sprint ':walk>=.5?'walk ':q.blend>.7?'run ':'jog ')+i,step:i%4===0};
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
    if(a.gaitPhysics && (!f.carry||f.carry.type==="fighter") && !(f.banner>=0) && FT.CharReforged) return inertialGait(f,a);
    if(f.char==='dummy'&&!f.carry&&!(f.banner>=0)&&mo.speed>4.5&&FT.CharReforged){const x=clamp((mo.speed-4.5)/2.5,0,1),woodRun=x*x*(3-2*x),len=160+(Math.max(120,mo.speed*60/2.3)-160)*woodRun;return inertialGait(f,{gaitPhysics:{u:((dist/len)%1+1)%1,blend:1,walk:0,sprint:0,lean:0,arm:0,woodRun,woodSpeed:mo.speed}});}
    if(FT.util.sprintIntent(f,prof)&&mo.speed>prof.run&&FT.CharReforged){const sprint=clamp((mo.speed-prof.run)/Math.max(.1,prof.dash.speed-prof.run),0,1);return inertialGait(f,{gaitPhysics:{u:((dist/184)%1+1)%1,blend:1,walk:0,sprint,lean:0,arm:0}});}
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
  // Authored performance tracks: load weight, accelerate the working hand,
  // overshoot, then recover. Simulation release ticks are not changed.
  const PRANK_READY=K(17,-10,[30,-44],[-25,-12],[-35,92],[39,99],{face:"smirk",yaw:-12});
  const PRANK_AIR=K(20,2,[34,-57],[-20,-35],[23,56],[-12,75],{...AIR,face:"smirk",yaw:-9});
  const POP_GROUND=[
    [0,PRANK_READY],
    [.27,K(16,13,[40,-69],[-22,-35],[12,104],[35,81],{face:"smirk",yaw:-16})],
    [.65,K(15,-8,[34,-61],[-31,-30],[-63,35],[35,78],{face:"smirk",yaw:-24})],
    [1,K(13,20,[48,-85],[-26,-51],[37,6],[34,82],{face:"smirk",yaw:-18})],
    [1.18,K(18,22,[26,-39],[-32,-10],[112,17],[26,93],{face:"smirk",yaw:-9})],
    [1.46,K(18,-7,[23,-32],[-22,-10],[92,54],[31,80],{face:"smirk",yaw:-14})],
    [1.84,K(17,-5,[30,-44],[-25,-12],[-20,81],[-12,39],{face:"smirk",yaw:-12})],
    [2,PRANK_READY]
  ];
  const POP_AIR=[
    [0,PRANK_AIR],
    [.28,K(20,2,[43,-76],[-22,-44],[55,91],[33,84],{...AIR,face:"smirk",yaw:-12})],
    [.65,K(21,-14,[50,-79],[-27,-47],[135,45],[32,76],{...AIR,face:"focus",yaw:-19})],
    [1,K(20,17,[20,-43],[-25,-35],[50,10],[31,81],{...AIR,face:"smirk",yaw:-12})],
    [1.24,K(21,5,[14,-38],[-32,-25],[12,27],[20,91],{...AIR,face:"smirk",yaw:-8})],
    [1.53,K(21,-13,[42,-66],[-18,-44],[8,82],[32,75],{...AIR,face:"smirk",yaw:-11})],
    [1.84,K(20,0,[34,-57],[-20,-35],[20,58],[-12,29],{...AIR,face:"smirk",yaw:-9})],
    [2,PRANK_AIR]
  ];
  // Two-handed heavy toss. Canary first draws the trombone from behind her back,
  // then lets the hips and shoulders sling it sideways into a weighted heave,
  // rather than reading like a light forward pitch.
  const TROMBONE_TRACK=[
    [0,PRANK_READY],
    [.18,K(16,-11,[18,-34],[-20,-16],[-36,122],[46,92],{face:"focus",yaw:-36,x:-1.4})],
    [.38,K(14,-22,[8,-22],[-24,-18],[-108,132],[54,84],{face:"focus",yaw:-58,x:-3.2})],
    [.58,K(13,-30,[-6,-14],[-28,-20],[-158,118],[36,82],{face:"grit",yaw:-72,x:-4.9})],
    [.74,K(12,-24,[12,-28],[-31,-23],[-82,84],[86,68],{face:"grit",yaw:-44,x:-3.8})],
    [.88,K(14,3,[34,-58],[-35,-22],[22,44],[136,40],{face:"focus",yaw:-12,x:-1.4})],
    [1,K(18,25,[46,-76],[-34,-16],[105,20],[164,18],{face:"focus",yaw:12,x:1.8})],
    [1.20,K(17,39,[56,-82],[-31,-14],[54,10],[102,8],{face:"smirk",yaw:22,x:4.0})],
    [1.46,K(17,18,[40,-56],[-28,-14],[10,48],[32,40],{face:"smirk",yaw:7,x:2.5})],
    [1.76,K(17,-4,[30,-45],[-24,-12],[-18,80],[24,92],{face:"smirk",yaw:-10,x:.8})],
    [2,PRANK_READY]
  ];
  // Screen-space grip-midpoint path relative to shoulder (art pixels, Y up).
  // Angle controls a single rigid instrument. Both wrists solve to its braces.
  // Early keys sit behind Canary's shoulder to read as a draw from her back.
  const TROMBONE_GRIP=[
    [0,[-1,-8,176,4.1]],[.18,[-7,-5,164,4.2]],[.38,[-16,-2,146,4.4]],
    [.58,[-21,1,136,4.7]],[.74,[-14,5,102,4.7]],[.88,[-3,10,36,4.5]],
    [1,[9,8,6,4.1]],[1.20,[11,2,176,1.8]],[1.46,[6,-4,180,1.6]],
    [1.76,[2,-6,180,1.6]],[2,[0,-6,180,1.6]]
  ];
  function tromboneGripAt(t){let i=0;while(i+1<TROMBONE_GRIP.length&&t>=TROMBONE_GRIP[i+1][0])i++;const a=TROMBONE_GRIP[i],b=TROMBONE_GRIP[i+1];if(!b)return a[1].slice();const h=b[0]-a[0],u=clamp((t-a[0])/h,0,1);return a[1].map((v,j)=>{const slope=(k)=>{if(k===0||k===TROMBONE_GRIP.length-1)return 0;const l=(TROMBONE_GRIP[k][1][j]-TROMBONE_GRIP[k-1][1][j])/(TROMBONE_GRIP[k][0]-TROMBONE_GRIP[k-1][0]),r=(TROMBONE_GRIP[k+1][1][j]-TROMBONE_GRIP[k][1][j])/(TROMBONE_GRIP[k+1][0]-TROMBONE_GRIP[k][0]);return l*r>0?2*l*r/(l+r):0;};return (2*u**3-3*u*u+1)*v+(u**3-2*u*u+u)*h*slope(i)+(-2*u**3+3*u*u)*b[1][j]+(u**3-u*u)*h*slope(i+1);});}
  const NET_TRACK=[
    [0,K(16,-8,[34,-53],[-23,-17],[-30,80],[23,84],{face:"smirk",yaw:-12})],
    [.45,K(14,9,[38,-70],[-25,-43],[-25,106],[32,94],{face:"focus",yaw:-18})],
    [.72,K(17,-14,[25,-40],[-27,-20],[103,48],[86,46],{face:"focus",yaw:-8})],
    [1,K(19,10,[18,-30],[-22,-10],[155,10],[111,28],{face:"smirk",yaw:10})],
    [1.25,K(18,16,[26,-38],[-26,-16],[118,32],[-16,58],{face:"smirk",yaw:8})],
    [1.62,K(17,-2,[25,-42],[-22,-17],[45,69],[-10,65],{face:"smirk",yaw:-6})],
    [2,PRANK_READY]
  ];
  // A shape-preserving cubic on the torso and arm channels gives a continuous
  // velocity through intermediate acting keys (no stop/start at every key).
  // The established foot-target solver still controls ground support.
  function fluidTrack(keys,t,ground){
    let i=0;while(i+1<keys.length&&t>=keys[i+1][0])i++;
    // Warp time inside the incoming segment before sampling all pose channels together.
    const next=keys[i+1], bias=next?.[2];
    if(bias && bias!==1 && t>keys[i][0]){
      const start=keys[i][0], span=next[0]-start;
      t=start+span*Math.pow((t-start)/span,bias);
    }
    const p=actionTrack(keys,t,ground);
    if(i+1>=keys.length||t<=keys[0][0])return p;
    const a=keys[i][0],b=keys[i+1][0],h=b-a,u=clamp((t-a)/h,0,1);
    const cubic=get=>{const y0=get(keys[i][1]),y1=get(keys[i+1][1]),d=(y1-y0)/h;
      const tangent=(j)=>{if(j===0||j===keys.length-1)return 0;const l=(get(keys[j][1])-get(keys[j-1][1]))/(keys[j][0]-keys[j-1][0]),r=(get(keys[j+1][1])-get(keys[j][1]))/(keys[j+1][0]-keys[j][0]);return l*r<=0?0:2*l*r/(l+r);};
      const m0=tangent(i),m1=tangent(i+1);return (2*u*u*u-3*u*u+1)*y0+(u*u*u-2*u*u+u)*h*m0+(-2*u*u*u+3*u*u)*y1+(u*u*u-u*u)*h*m1;};
    p.lean=cubic(q=>q.lean||0);p.yaw=cubic(q=>q.yaw||0);
    for(const k of ['na','fa'])p[k]=[0,1].map(j=>cubic(q=>q[k][j]));
    return p;
  }
  // The throwing hand dips into the off-hand box, using the same fixed-bone
  // spatial construction as the watch grip. The arm never stretches.
  function gatherSnaps(p,phase){
    const R=FT.CharReforged;if(!R)return;
    const weight=phase<.28?easeAction(phase/.28):1-easeAction((phase-.28)/.22);if(weight<=0)return;
    const s=R.skeleton(R.preparePose(p)),root=s.na.r,tip=s.na.h,box=s.fa.h;
    const target=tip.map((v,i)=>v+([box[0]+1.7,box[1]+3.3,box[2]+1.4][i]-v)*weight);
    const delta=target.map((v,i)=>v-root[i]),mag=Math.hypot(...delta)||1,dir=delta.map(v=>v/mag),A=R.BONE.upper,B=R.BONE.fore,d=clamp(mag,Math.abs(A-B)+.01,A+B-.02),pole=[0,-1,.5],dot=dir.reduce((n,v,i)=>n+v*pole[i],0),bend=pole.map((v,i)=>v-dir[i]*dot),bl=Math.hypot(...bend)||1,along=(A*A+d*d-B*B)/(2*d),height=Math.sqrt(Math.max(0,A*A-along*along)),v=dir.map((q,i)=>q*along+bend[i]/bl*height),v2=dir.map((q,i)=>q*d-v[i]);
    const angle=q=>[Math.atan2(Math.hypot(q[0],q[2]),-q[1])*180/Math.PI,Math.atan2(q[2],q[0])*180/Math.PI];p.limb3={na:[...angle(v),...angle(v2)]};
  }
  // Preserve the pre-release one-tick smear contract. It trails the actual
  // previous working-arm pose rather than drawing a second stationary fist.
  function specialTrack(f, keys, s, r, labels, prop){
    const sf=f.sf||0,g=!!f.grounded,clock=t=>t<=s?t/Math.max(1,s):1+(t-s)/Math.max(1,r-1);
    const p=fluidTrack(keys,clock(sf),g);if(!g){p.ground=false;delete p.feet;delete p.plant;}
    if(sf===s-1){const prev=fluidTrack(keys,clock(Math.max(0,sf-1)),g);p.smear=["na",prev.na,{kind:"ribbon",width:3.5,trail:1,curve:-9,palette:"cloth"}];}else delete p.smear;
    if(prop)p.specialProp=prop;
    const i=sf<s-3?0:sf<s-1?1:sf===s-1?2:sf<s+4?3:sf<s+10?4:5;
    return {pose:p,name:labels[i],phase:sf===s-1?"smear":sf<s?"anticipation":sf<s+4?"contact":"recovery"};
  }
  function netCast(f,sf,S){const n=S.net||{s:6,r:12};return specialTrack(f,NET_TRACK,n.s,n.r,["snag net","lift bundle","net whip","net release","net overshoot","net settle"],sf<n.s?"net":null);}
  function popItCel(f,prof){const {s,r}=FT.ledTiming(f,prof),air=f.ledAir&&!f.grounded,sf=f.sf||0;const c=specialTrack(f,air?POP_AIR:POP_GROUND,s,r,["gather","windup","flick","release","recoil","settle"].map(x=>(air?"air LEDs ":"pop-its ")+x),!f.carry&&!(f.banner>=0)&&sf<s+r-2?"popbox":null);if(c.pose.specialProp&&sf<s*.5)gatherSnaps(c.pose,sf/s);return c;}
  function tromboneCel(f,prof){const {s,r}=prof.specials.trombone,sf=f.sf||0,t=sf<=s?sf/s:1+(sf-s)/(r-1);const c=specialTrack(f,TROMBONE_TRACK,s,r,["two-handed gather","over-shoulder load","overhead heave","two-handed release","heavy follow-through","settle"],sf<s&&!f.tromb?"trombone":null);
    if(f.carry||f.banner>=0){delete c.pose.specialProp;return c;}
    c.pose.tromboneGrip={path:tromboneGripAt(t),weight:t<=1?1:1-easeAction((t-1)/.75),release:t>=1};
    // Trace the actual two-handed sweep. Keep the existing attack-ribbon
    // contract, but don't rasterize an obsolete 2D ghost arm.
    if(c.pose.smear&&FT.CharReforged){const R=FT.CharReforged,points=[];for(let i=0;i<=12;i++){
      const u=(s-3+2*i/12)/s,p=fluidTrack(TROMBONE_TRACK,u,!!f.grounded);if(!f.grounded){p.ground=false;delete p.feet;delete p.plant;}
      p.tromboneGrip={path:tromboneGripAt(u),weight:1,release:false};const sk=R.skeleton(R.preparePose(p)),v=sk.na.h;points.push([(v[0]-sk.hip[0])*sk.cy-v[2]*sk.sy+sk.hip[0],-v[1]]);
    }c.pose.smear=["na",c.pose.na,{kind:"ribbon",width:2.3,trail:1,curve:0,palette:"cloth",spatialPath:points}];}
    return c;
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
        if(f.slideRev&&f.char!=="dummy"&&!f.carry&&!(f.banner>=0))return revCel(f,a,prof,pose);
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
        const m=prof.moves[f.move];
        if((!f.char||f.char==="canary")&&f.chain?.includes("throw"))
          return collarThrow(f,sf);
        if((!f.char||f.char==="canary")&&bullyTracks[f.move]&&!f.chain?.some(x=>x.startsWith("throw")))return bullyCel(f.move,m,sf,f.chain?.at(-2),attackRecovery(f,m,sf));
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
  let attackFlowCache=new WeakMap();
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
  const SPATIAL_PUNCHES=new Set(['5L','acL2','acH2','ajL2','ajH2','flightJab','kineticPunch','kineticPunchAir']);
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
      const id=Object.keys(FT.fighters.dummy.moves).find(id=>FT.fighters.dummy.moves[id]===m),drama=dramaticKeys[id]||(id==="kineticPunch"?dramaticKeys.acL2:id==="kineticPunchAir"?dramaticKeys.ajL2:undefined);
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
    if(bullyTracks[id])return bullyCel(id,m,t);
    if(!spec)throw Error('unknown attack '+id);
    return flowAttackCel(spec,m,t,profile);
  }
  const anyHeld = (list, t, hold) => list[Math.floor(t / hold) % list.length];

  // Deadpan pose: weight on far leg, near ankle crosses, shoulders lean as if against a wall.
  const MENACE_KEYS=[[0,{"y":19,"lean":3,"yaw":0,"nl":[12,-18],"fl":[-12,-2],"na":[8,38],"fa":[-6,32],"face":"focus"}],[3,{"y":19,"lean":-0.6400000000000006,"yaw":20.72,"nl":[8,-12],"fl":[-6,-3],"na":[0,12],"fa":[0,12],"face":"focus","headPitch":-2.5200000000000005,"neckPitch":1.6800000000000002,"heroSway":5.6000000000000005,"limb3":{"nl":[7.840000000000001,-78,5.6000000000000005,-108],"fl":[1.12,-78,1.12,80],"na":[3.3600000000000003,78,1.9600000000000002,-100],"fa":[2.5200000000000005,-85,1.4000000000000001,10]},"ground":true}],[6,{"y":19,"lean":-5.0600000000000005,"yaw":45.88,"nl":[8,-12],"fl":[-6,-3],"na":[0,12],"fa":[0,12],"face":"focus","headPitch":-5.58,"neckPitch":3.7199999999999998,"heroSway":12.4,"limb3":{"nl":[17.36,-78,12.4,-108],"fl":[2.48,-78,2.48,80],"na":[7.4399999999999995,78,4.34,-100],"fa":[5.58,-85,3.1,10]},"ground":true}],[9,{"y":19,"lean":-8.44,"yaw":65.12,"nl":[8,-12],"fl":[-6,-3],"na":[0,12],"fa":[0,12],"face":"focus","headPitch":-7.92,"neckPitch":5.28,"heroSway":17.6,"limb3":{"nl":[24.64,-78,17.6,-108],"fl":[3.52,-78,3.52,80],"na":[10.56,78,6.16,-100],"fa":[7.92,-85,4.4,10]},"ground":true}],[12,{"y":19,"lean":-10,"yaw":74,"nl":[8,-12],"fl":[-6,-3],"na":[0,12],"fa":[0,12],"face":"focus","headPitch":-9,"neckPitch":6,"heroSway":20.0,"limb3":{"nl":[28.0,-78,20.0,-108],"fl":[4.0,-78,4.0,80],"na":[12.0,78,7.0,-100],"fa":[9.0,-85,5.0,10]},"ground":true}],[74,{"y":19,"lean":-10,"yaw":74,"nl":[8,-12],"fl":[-6,-3],"na":[0,12],"fa":[0,12],"face":"focus","headPitch":-9,"neckPitch":6,"heroSway":20.0,"limb3":{"nl":[28.0,-78,20.0,-108],"fl":[4.0,-78,4.0,80],"na":[12.0,78,7.0,-100],"fa":[9.0,-85,5.0,10]},"ground":true}],[78,{"y":19,"lean":-8.18,"yaw":63.64,"nl":[8,-12],"fl":[-6,-3],"na":[0,12],"fa":[0,12],"face":"focus","headPitch":-7.74,"neckPitch":5.16,"heroSway":17.2,"limb3":{"nl":[24.08,-78,17.2,-108],"fl":[3.44,-78,3.44,80],"na":[10.32,78,6.02,-100],"fa":[7.74,-85,4.3,10]},"ground":true}],[82,{"y":19,"lean":-4.15,"yaw":40.7,"nl":[8,-12],"fl":[-6,-3],"na":[0,12],"fa":[0,12],"face":"focus","headPitch":-4.95,"neckPitch":3.3000000000000003,"heroSway":11.0,"limb3":{"nl":[15.400000000000002,-78,11.0,-108],"fl":[2.2,-78,2.2,80],"na":[6.6000000000000005,78,3.8500000000000005,-100],"fa":[4.95,-85,2.75,10]},"ground":true}],[86,{"y":19,"lean":0.14000000000000012,"yaw":16.28,"nl":[8,-12],"fl":[-6,-3],"na":[0,12],"fa":[0,12],"face":"focus","headPitch":-1.98,"neckPitch":1.32,"heroSway":4.4,"limb3":{"nl":[6.16,-78,4.4,-108],"fl":[0.88,-78,0.88,80],"na":[2.64,78,1.54,-100],"fa":[1.98,-85,1.1,10]},"ground":true}],[89,{"y":19,"lean":3,"yaw":0,"nl":[12,-18],"fl":[-12,-2],"na":[8,38],"fa":[-6,32],"face":"focus"}]];
  function menaceCel(f){
    const sf=f.sf||0;let i=0;while(i+1<MENACE_KEYS.length&&sf>=MENACE_KEYS[i+1][0])i++;
    const p={...MENACE_KEYS[i][1]};
    if(f.char==='dummy'){p.heroSway=(p.heroSway||0)*.7;p.headPitch=-5;}
    return {pose:p,name:'deadpan menace'};
  }
  // Harrison's drive-by poses are independent of Canary's normal attack tracks.
  const blitzTracks={
    '5L':[K(19,27,[25,-35],[-30,-36],[-28,112],[42,94],{yaw:-18}),K(19,36,[35,-42],[-34,-38],[112,9],[-38,76],{yaw:19}),K(19,28,[25,-35],[-30,-36],[24,96],[-30,74],{yaw:0})],
    '6L':[K(18,30,[55,-105],[-30,-30],[-42,85],[56,90],{yaw:-8}),K(19,12,[52,-16],[-24,-20],[-58,45],[82,80],{yaw:9}),K(19,29,[22,-48],[-34,-40],[24,96],[-30,80],{yaw:0})],
    'bL':[K(19,-20,[20,-32],[-24,-35],[58,134],[-38,70],{yaw:28}),K(19,-12,[22,-35],[-28,-38],[99,5],[-45,80],{yaw:-22}),K(19,-24,[25,-35],[-30,-36],[12,104],[40,82],{yaw:0})],
    '5M':[K(18,25,[25,-35],[-30,-36],[-48,146],[42,90],{yaw:-28}),K(19,34,[25,-35],[-30,-36],[104,126],[-55,60],{yaw:26}),K(19,27,[25,-35],[-30,-36],[55,105],[-22,68],{yaw:6})],
    '6H':[K(18,29,[25,-35],[-30,-36],[-25,135],[42,110],{yaw:-26}),K(18,49,[25,-35],[-30,-36],[84,125],[-58,50],{yaw:22}),K(19,29,[25,-35],[-30,-36],[12,99],[-28,70],{yaw:0})],
    'jM':[K(22,36,[90,-116],[-44,-30],[-38,65],[50,80],{ground:false,yaw:-15}),K(23,16,[82,-7],[-52,-40],[-76,32],[82,68],{ground:false,yaw:13}),K(22,32,[40,-88],[-50,-30],[30,95],[-34,65],{ground:false,yaw:0})]
  };
  // Kinetic choreography: fixed bone tracks, staggered limb clocks and a planted
  // support stance. Strike keys are sampled on actual hit pulses (also for echoes).
  // All coordinates are local to the native male rig; no simulation data is changed.
  const kinHand=(p,b,z=0,w=z)=>[p,z,p+b,w];
  const kinSupport=p=>{
    if(!p.feet)return p;const reach=18.85;
    for(const [x,y] of Object.values(p.feet))p.y=Math.min(p.y,y+Math.sqrt(Math.max(1,reach*reach-(x-(p.x||0))**2)));
    p.ground=false;return p;
  };
  const kinMix=(a,b,u)=>{
    u=clamp(u,0,1);const q={...a},mix=(x,y)=>x+(y-x)*u;
    for(const key of ['x','y','lean','yaw','woodShoulder','headPitch','neckPitch','heroSway'])q[key]=mix(a[key]||0,b[key]||0);
    for(const key of ['nl','fl','na','fa'])q[key]=a[key].map((v,i)=>mix(v,b[key][i]));
    q.limb3={};for(const key of ['na','fa']){const l=a.limb3?.[key]||kinHand(...a[key]),r=b.limb3?.[key]||kinHand(...b[key]);q.limb3[key]=l.map((v,i)=>mix(v,r[i]));}
    if(a.feet&&b.feet){q.feet=Object.fromEntries(['nl','fl'].map(k=>[k,a.feet[k].map((v,i)=>mix(v,b.feet[k][i]))]));q.ground=false;}
    else {delete q.feet;q.ground=u<.5?a.ground:b.ground;}
    delete q.smear;return kinSupport(q);
  };
  /* Harrison's hand-authored attack key poses, shared by every kinetic attack that uses the style (Creator Engine Poses tab;
     tuning path anim.harrison.<punch|kick>.<style>.<key>.<field>). Keys: 0 load (wind-up), 1 chamber, 2 contact, 3 follow-through, 4 recovery.
     Fields: y pelvis height, x pelvis shift, lean spine lean, yaw body turn, nl/fl near/far leg [thigh, knee], na/fa near/far arm [upper arm, elbow],
     feet grounded IK targets [[near x,y],[far x,y]] (must stay within leg reach 18.85 of the pelvis), shoulder shoulder rotation, head head pitch.
     Alternate pulses of a barrage mirror these (near<->far) and vary() adds the high/low pattern and contact extension. */
  const HARRISON_KEYS={
    punch:{
      straight:[
        {y:15.5,x:-1,lean:10,yaw:-30,nl:[32,-50],fl:[-28,-14],na:[-60,140],fa:[44,104],feet:[[7,1.6],[-9,1.6]],shoulder:-22,head:-2},
        {y:15,x:0,lean:6,yaw:-40,nl:[28,-45],fl:[-28,-14],na:[-72,145],fa:[50,100],feet:[[8,1.6],[-9,1.6]],shoulder:-30,head:-3},
        {y:13.5,x:5,lean:28,yaw:38,nl:[40,-40],fl:[-46,-12],na:[91,2],fa:[-95,60],feet:[[14,1.6],[-8,1.6]],shoulder:34,head:2},
        {y:14,x:6,lean:24,yaw:30,nl:[36,-40],fl:[-44,-12],na:[96,4],fa:[-80,70],feet:[[13,1.6],[-8,1.6]],shoulder:30,head:2},
        {y:15,x:2,lean:14,yaw:12,nl:[34,-45],fl:[-30,-14],na:[-10,125],fa:[30,104],feet:[[8,1.6],[-8,1.6]],shoulder:8,head:0}
      ],
      upper:[
        {y:10.5,x:-1,lean:38,yaw:-28,nl:[64,-80],fl:[-30,-14],na:[-36,128],fa:[44,102],feet:[[8,1.6],[-8,1.6]],shoulder:-22,head:-4},
        {y:11,x:0,lean:34,yaw:-30,nl:[60,-75],fl:[-30,-14],na:[-30,130],fa:[50,100],feet:[[9,1.6],[-8,1.6]],shoulder:-24,head:-4},
        {y:16.5,x:4,lean:-8,yaw:6,nl:[48,-30],fl:[-34,-8],na:[146,6],fa:[-72,75],feet:[[9,1.6],[-6,1.6]],shoulder:20,head:-8},
        {y:16.5,x:5,lean:-14,yaw:4,nl:[46,-26],fl:[-30,-8],na:[140,4],fa:[-62,80],feet:[[9,1.6],[-6,1.6]],shoulder:16,head:-10},
        {y:16,x:2,lean:-4,yaw:4,nl:[46,-40],fl:[-28,-10],na:[110,60],fa:[-60,80],feet:[[8,1.6],[-7,1.6]],shoulder:8,head:-4}
      ],
      hook:[
        {y:15,x:-1,lean:8,yaw:-62,nl:[28,-50],fl:[-28,-14],na:[-66,138],fa:[38,112],feet:[[7,1.6],[-9,1.6]],shoulder:-38,head:-3},
        {y:15,x:0,lean:8,yaw:-60,nl:[26,-45],fl:[-28,-14],na:[-60,140],fa:[40,110],feet:[[8,1.6],[-9,1.6]],shoulder:-36,head:-3},
        {y:15,x:4,lean:14,yaw:40,nl:[32,-42],fl:[-36,-12],na:[104,30],fa:[-70,55],feet:[[11,1.6],[-8,1.6]],shoulder:36,head:4},
        {y:15,x:4,lean:10,yaw:46,nl:[30,-40],fl:[-34,-12],na:[110,34],fa:[-64,60],feet:[[11,1.6],[-8,1.6]],shoulder:40,head:4},
        {y:15,x:2,lean:10,yaw:24,nl:[30,-44],fl:[-32,-12],na:[60,60],fa:[-50,70],feet:[[9,1.6],[-8,1.6]],shoulder:20,head:2}
      ],
      drive:[
        {y:14.5,x:-2,lean:26,yaw:-42,nl:[40,-55],fl:[-34,-14],na:[-74,146],fa:[52,100],feet:[[8,1.6],[-10,1.6]],shoulder:-30,head:-3},
        {y:15,x:0,lean:24,yaw:-40,nl:[36,-50],fl:[-34,-14],na:[-72,145],fa:[50,100],feet:[[10,1.6],[-9,1.6]],shoulder:-30,head:-3},
        {y:12,x:7,lean:46,yaw:42,nl:[50,-52],fl:[-52,-6],na:[91,0],fa:[-104,50],feet:[[13,1.6],[-7,1.6]],shoulder:38,head:4},
        {y:12.5,x:8,lean:42,yaw:36,nl:[46,-50],fl:[-48,-6],na:[96,2],fa:[-92,55],feet:[[13,1.6],[-7,1.6]],shoulder:34,head:4},
        {y:13.5,x:6,lean:34,yaw:26,nl:[48,-50],fl:[-44,-8],na:[80,20],fa:[-80,60],feet:[[12,1.6],[-8,1.6]],shoulder:24,head:2}
      ],
      back:[
        {y:15.5,x:-1,lean:8,yaw:44,nl:[30,-50],fl:[-30,-14],na:[72,118],fa:[-44,108],feet:[[7,1.6],[-9,1.6]],shoulder:28,head:-3},
        {y:15,x:0,lean:6,yaw:40,nl:[28,-45],fl:[-28,-14],na:[70,120],fa:[-40,110],feet:[[8,1.6],[-9,1.6]],shoulder:26,head:-3},
        {y:14.5,x:2,lean:14,yaw:-58,nl:[34,-40],fl:[-34,-12],na:[96,12],fa:[-86,60],feet:[[10,1.6],[-8,1.6]],shoulder:-42,head:2},
        {y:14.5,x:2,lean:10,yaw:-66,nl:[32,-40],fl:[-32,-12],na:[100,14],fa:[-80,66],feet:[[10,1.6],[-8,1.6]],shoulder:-48,head:2},
        {y:15,x:1,lean:10,yaw:-30,nl:[34,-44],fl:[-32,-12],na:[70,70],fa:[-60,84],feet:[[9,1.6],[-8,1.6]],shoulder:-18,head:2}
      ]
    },
    kick:{
      thrust:[
        {y:15.5,x:-2,lean:14,yaw:-34,nl:[56,-80],fl:[-30,-12],na:[36,118],fa:[-56,98],feet:[[5,9],[-8,1.6]],shoulder:-22,head:0},
        {y:16,x:0,lean:8,yaw:-30,nl:[125,-125],fl:[-22,-10],na:[40,115],fa:[-45,100],feet:[[9,22],[-7,1.6]],shoulder:-18,head:0},
        {y:13,x:5,lean:-34,yaw:28,nl:[98,-3],fl:[-30,-8],na:[128,6],fa:[-80,45],feet:[[22.5,19],[-10,1.6]],shoulder:30,head:5},
        {y:13.5,x:6,lean:-28,yaw:22,nl:[96,-3],fl:[-26,-8],na:[112,6],fa:[-70,50],feet:[[22,17.5],[-10,1.6]],shoulder:24,head:3},
        {y:15,x:1,lean:10,yaw:-10,nl:[40,-70],fl:[-28,-12],na:[28,110],fa:[-34,100],feet:[[7,3],[-9,1.6]],shoulder:-10,head:0}
      ],
      rise:[
        {y:12.5,x:-1,lean:26,yaw:-32,nl:[44,-95],fl:[-30,-14],na:[22,128],fa:[-48,108],feet:[[3,6],[-9,1.6]],shoulder:-26,head:-3},
        {y:15.5,x:0,lean:6,yaw:-24,nl:[140,-125],fl:[-18,-10],na:[30,110],fa:[-40,100],feet:[[6,22],[-5,1.6]],shoulder:-16,head:0},
        {y:13,x:7,lean:-30,yaw:16,nl:[118,-3],fl:[-26,-10],na:[124,8],fa:[-86,42],feet:[[20,24.5],[-3,1.6]],shoulder:24,head:6},
        {y:13.5,x:6,lean:-24,yaw:12,nl:[114,-3],fl:[-22,-10],na:[112,8],fa:[-74,50],feet:[[19.5,23],[-4,1.6]],shoulder:18,head:4},
        {y:15,x:0,lean:4,yaw:-10,nl:[60,-95],fl:[-18,-14],na:[30,112],fa:[-40,100],feet:[[5,8],[-7,1.6]],shoulder:-8,head:0}
      ],
      round:[
        {y:15.5,x:-3,lean:14,yaw:-72,nl:[34,-95],fl:[-24,-14],na:[30,122],fa:[-62,102],feet:[[-4,12],[-7,1.6]],shoulder:-34,head:0},
        {y:16,x:-1,lean:12,yaw:-50,nl:[30,-100],fl:[-20,-12],na:[30,120],fa:[-60,100],feet:[[-6,18],[-6,1.6]],shoulder:-30,head:0},
        {y:14,x:7,lean:-42,yaw:20,nl:[106,-3],fl:[-28,-10],na:[120,16],fa:[-118,30],feet:[[21,22],[-5,1.6]],shoulder:36,head:8},
        {y:14,x:7,lean:-34,yaw:26,nl:[102,-3],fl:[-24,-10],na:[106,16],fa:[-104,36],feet:[[21,20],[-5,1.6]],shoulder:40,head:6},
        {y:15.5,x:0,lean:8,yaw:-30,nl:[30,-80],fl:[-22,-12],na:[30,115],fa:[-46,100],feet:[[1,6],[-6,1.6]],shoulder:-18,head:0}
      ],
      sweep:[
        {y:10.5,x:-2,lean:38,yaw:-38,nl:[56,-100],fl:[-34,-10],na:[0,125],fa:[-52,95],feet:[[1,10],[-9,1.6]],shoulder:-26,head:-2},
        {y:11,x:-1,lean:34,yaw:-34,nl:[60,-110],fl:[-34,-8],na:[10,110],fa:[-50,90],feet:[[3,12],[-8,1.6]],shoulder:-24,head:0},
        {y:9.5,x:3,lean:38,yaw:34,nl:[80,-3],fl:[-30,-6],na:[58,6],fa:[-105,35],feet:[[20.5,3.5],[-8,1.6]],shoulder:34,head:-4},
        {y:10,x:4,lean:34,yaw:30,nl:[76,-3],fl:[-28,-6],na:[52,6],fa:[-92,40],feet:[[20,3],[-8,1.6]],shoulder:28,head:-2},
        {y:12,x:2,lean:28,yaw:10,nl:[44,-70],fl:[-34,-12],na:[40,100],fa:[-60,80],feet:[[10,2],[-9,1.6]],shoulder:14,head:-2}
      ],
      axe:[
        {y:17.5,x:0,lean:-6,yaw:-26,nl:[150,-120],fl:[-16,-12],na:[70,110],fa:[-50,100],feet:[[2,28],[-5,1.6]],shoulder:-18,head:0},
        {y:17,x:0,lean:10,yaw:-30,nl:[170,-125],fl:[-15,-10],na:[60,115],fa:[-50,100],feet:[[1,32],[-5,1.6]],shoulder:-20,head:0},
        {y:11.5,x:4,lean:32,yaw:22,nl:[65,-4],fl:[-30,-8],na:[-60,40],fa:[-110,25],feet:[[20,5],[-8,1.6]],shoulder:26,head:-4},
        {y:10.5,x:5,lean:36,yaw:16,nl:[60,-4],fl:[-28,-8],na:[-70,40],fa:[-100,30],feet:[[20,3],[-8,1.6]],shoulder:20,head:-6},
        {y:11,x:3,lean:30,yaw:12,nl:[58,-50],fl:[-30,-10],na:[-30,90],fa:[-84,60],feet:[[14,1.6],[-8,1.6]],shoulder:14,head:-4}
      ]
    }
  };
  const hkPose=(k,key)=>key(k.y,k.x,k.lean,k.yaw,k.nl.slice(),k.fl.slice(),k.na.slice(),k.fa.slice(),k.feet&&k.feet.map(v=>v.slice()),k.shoulder,k.head);
  /* Creator Engine (key timing): when Harrison's load, chamber and recovery keys happen, per style, as a fraction of
     the startup (load, chamber) or recovery (recovery). Contact and follow-through sit on the attack's frame data.
     `single` = one-hit attacks, `barrage` = strings. anim.harrisonTime.<punch|kick>.<style>.<single|barrage>.<field> */
  const HARRISON_TIMING={};
  for(const fam of Object.keys(HARRISON_KEYS)){HARRISON_TIMING[fam]={};for(const st of Object.keys(HARRISON_KEYS[fam]))HARRISON_TIMING[fam][st]={single:{load:.3,chamber:.72,recovery:.5},barrage:{load:.35,chamber:.7,recovery:.55}};}
  // 1-v, but the exact literal the original code used at the default (keeps output bit-identical).
  const rest=(v,d,lit)=>v===d?lit:1-v;
  /* Which authored style (HARRISON_KEYS) a Harrison kinetic attack uses. Barrages use one style for the whole string. */
  function harrisonStyle(id,m){
    const forward=/^(j?6|acH3)/.test(id),back=/^(j?b)/.test(id)||m.kind==='back',rise=m.kind==='rise'||m.kind==='upkick'||m.kind==='upper',low=m.kind==='low'||m.kind==='stomp';
    const kickFamily=m.lvl===2||m.kind==='kick'||m.kind==='upkick'||m.kind==='stomp'||m.kind==='low';
    let style;
    if(m.kinetic==='barrage')style=kickFamily?(low?'sweep':rise?'rise':'thrust'):rise?'upper':back?'hook':forward?'drive':'straight';
    else style=kickFamily?(low?(m.lvl===2&&!id.startsWith('j')?'sweep':'axe'):rise?'rise':id==='5M'||id==='jM'?'round':m.kind==='kick'&&id.includes('2')?'axe':'thrust'):(forward?'drive':back?'hook':rise?'upper':'drive');
    return {family:kickFamily?'kick':'punch',style};
  }
  // Harrison clean-sheet athletic combat. Attack poses below are authored locally;
  // only the native skeleton, interpolation and renderer are shared with other fighters.
  function kineticCel(f,m,sf){
    const ground=!!f.grounded,id=f.move,run=ground&&Math.abs(f.vx||f.poseVX||0)>11;
    const forward=/^(j?6|acH3)/.test(id),back=/^(j?b)/.test(id)||m.kind==='back',rise=m.kind==='rise'||m.kind==='upkick'||m.kind==='upper',low=m.kind==='low'||m.kind==='stomp';
    const kickFamily=m.lvl===2||m.kind==='kick'||m.kind==='upkick'||m.kind==='stomp'||m.kind==='low';
    // pose row: pelvis height, displacement, spine lean, yaw, near/far thighs & knees,
    // near/far upper arms & elbows; optional fixed feet in rig coordinates.
    function key(y,x,lean,yaw,nl,fl,na,fa,feet,shoulder=0,head=0){
      const p=K(y,lean,nl,fl,na,fa,{x,yaw,ground:false,face:'focus',uprightHead:true,neckPitch:-lean*.25,headPitch:head,woodShoulder:shoulder});
      p.limb3={na:kinHand(...na,-12,3),fa:kinHand(...fa,12,-3)};
      if(ground&&feet)p.feet={nl:feet[0].slice(),fl:feet[1].slice()};
      else if(ground)p.ground=true;
      if(!ground)p.y+=4;
      return kinSupport(p);
    }
    const mix=(a,b,t)=>kinMix(a,b,clamp(t,0,1)),smooth=(a,b,t)=>{t=clamp(t,0,1);return mix(a,b,t*t*(3-2*t));};
    const stance=run?key(16.8,0,34,-9,[57,-104],[-41,-19],[-32,110],[57,93],[[8,5],[-10,1.6]],-14,2):key(17.2,0,10,-15,[22,-45],[-25,-19],[20,133],[49,101],[[6,1.6],[-9,1.6]],-10,0);
    const airborne=key(18,0,forward?37:12,-12,[51,-100],[-32,-36],[39,109],[-26,109],null,-12,0);
    const base=ground?stance:airborne;
    // Authored kick vocabulary. The support foot is anchored during the whip,
    // torso rolls away from the striking leg and the arms act as counterweights.
    function kickTrack(style,swap=false){
      const a=(HARRISON_KEYS.kick[style]||HARRISON_KEYS.kick.thrust).map(k=>hkPose(k,key));
      if(swap)for(const p of a){[p.nl,p.fl]=[p.fl,p.nl];[p.na,p.fa]=[p.fa,p.na];[p.limb3.na,p.limb3.fa]=[p.limb3.fa,p.limb3.na];if(p.feet)[p.feet.nl,p.feet.fl]=[p.feet.fl,p.feet.nl];p.yaw=-p.yaw;p.woodShoulder=-p.woodShoulder;}
      if(!ground)for(const p of a){p.ground=false;delete p.feet;}
      return a;
    }
    function punchTrack(style,swap=false){
      const a=(HARRISON_KEYS.punch[style]||HARRISON_KEYS.punch.straight).map(k=>hkPose(k,key));
      if(swap)for(const p of a){[p.nl,p.fl]=[p.fl,p.nl];[p.na,p.fa]=[p.fa,p.na];[p.limb3.na,p.limb3.fa]=[p.limb3.fa,p.limb3.na];if(p.feet)[p.feet.nl,p.feet.fl]=[p.feet.fl,p.feet.nl];p.yaw=-p.yaw;p.woodShoulder=-p.woodShoulder;}
      if(!ground)for(const [i,p] of a.entries()){p.ground=false;delete p.feet;p.nl=i<2?[72,-118]:[-29,-25];p.fl=i<2?[-43,-29]:[-65,-19];if(swap)[p.nl,p.fl]=[p.fl,p.nl];}
      return a;
    }
    /* Up/down variance inside a string: each pulse targets high / mid / low (pattern LV, +1 high, -1 low). Punches raise or drop the striking arm and
       lean the torso; kicks lift or sink the striking foot (grounded: IK foot height, airborne: thigh angle). Hitboxes use the same pattern (moves.js). */
    const LV=[0,1,-1,1,0,-1,1,-1];
    function vary(tr,lv,swap){
      const st=kickFamily?(swap?'fl':'nl'):(swap?'fa':'na');
      // Full-body extension on the contact frames: the whole body drives into the strike (pelvis forward, striking limb fully straight, torso committed).
      for(const k of [2,3]){const q=tr[k],arm=q[st],l3=q.limb3&&q.limb3[st],x0=q.x||0;
        if(!kickFamily&&arm&&l3){arm[1]=Math.min(arm[1],2);l3[2]=l3[0]+arm[1];q.lean+=5;}
        else if(kickFamily&&arm){arm[1]=Math.max(arm[1],-4);if(l3)l3[2]=l3[0]+arm[1];}
        // pelvis drive: as much as the planted feet can still reach (their IK pin must hold exactly)
        let g=kickFamily?5:4;const R=FT.CharReforged;
        for(let n=0;n<5;n++){q.x=x0+g;if(!q.feet||!R)break;const sk=R.skeleton(R.preparePose({...q}));let ok=true;for(const [fk,t] of Object.entries(q.feet))if(Math.hypot(sk[fk].f[0]-t[0],sk[fk].f[1]-t[1])>.35)ok=false;if(ok)break;g*=.5;if(n===4)q.x=x0;}}
      if(!lv)return tr;
      for(const k of [2,3]){const q=tr[k],arm=q[st],l3=q.limb3&&q.limb3[st];
        if(!kickFamily&&arm&&l3){const d=lv>0?42:-38;arm[0]+=d;l3[0]+=d;l3[2]+=d;q.lean+=lv>0?-7:11;q.y+=lv>0?.6:-1.6;}
        else if(kickFamily){const d=lv>0?30:-26;q.lean+=lv>0?-12:9;
          if(q.feet&&q.feet[st]){const R=FT.CharReforged,y0=q.feet[st][1];let dy=lv>0?15:-13;
            // back the lift off until the foot target is reachable by the leg (the IK pin must hold exactly)
            for(let n=0;n<4;n++){q.feet[st][1]=Math.max(1.6,y0+dy);if(!R)break;const sk=R.skeleton(R.preparePose({...q})),t=q.feet[st];if(Math.hypot(sk[st].f[0]-t[0],sk[st].f[1]-t[1])<.9)break;dy*=.5;if(n===3)q.feet[st][1]=y0;}}
          else if(arm)arm[0]+=d;}
      }
      return tr;
    }
    let p,phase,smearFrom,limb;
    if(m.kinetic==='barrage'){
      const hits=m.hit,last=hits.length-1,first=hits[0].f0;
      const pulse=i=>{const swap=i%2===1,styles=[harrisonStyle(id,m).style];/* ONE strike style per string, alternated left/right: a flurry is a rhythm, not a style change every 3-5 frames */return vary(kickFamily?kickTrack(styles[i%styles.length],swap):punchTrack(styles[i%styles.length],swap),LV[i%8],swap);};
      const TM=HARRISON_TIMING[kickFamily?'kick':'punch']?.[harrisonStyle(id,m).style]?.barrage||{load:.35,chamber:.7,recovery:.55},L=TM.load,C=TM.chamber;
      if(sf<first){const [load,chamber,hit]=pulse(0),u=sf/Math.max(1,first);p=u<L?smooth(base,load,u/L):u<C?smooth(load,chamber,(u-L)/(C-L)):mix(chamber,hit,Math.pow((u-C)/rest(C,.7,.3),1.7));phase='anticipation';}
      else if(sf<=hits[last].f1){let i=0;while(i<last&&sf>=hits[i+1].f0)i++;const tr=pulse(i),h=hits[i];if(sf===h.f0){p=tr[2];phase='contact';smearFrom=tr[1];limb=kickFamily?(i%2?'fl':'nl'):(i%2?'fa':'na');}else if(i===last){p=mix(tr[2],tr[3],clamp((sf-h.f0)/2,0,1));phase='contact';}else{const u=(sf-h.f0)/(hits[i+1].f0-h.f0),next=pulse(i+1);/* Projection-Sorcery stepping: no tween. Hold the strike key, SNAP to one crossing key (arms swapping, body shifted), SNAP to the next strike; afterimage trails fill the gaps. */p=u<.5?tr[2]:mix(mix(tr[2],next[2],.5),mix(tr[3],next[1],.5),.3);phase=sf<=h.f1?'contact':'anticipation';}}
      else{const tr=pulse(last),u=clamp((sf-hits[last].f1-1)/Math.max(1,m.r-1),0,1),Rc=TM.recovery;p=u<Rc?smooth(tr[3],tr[4],u/Rc):smooth(tr[4],base,(u-Rc)/rest(Rc,.55,.45));phase='recovery';}
    }else{
      const style=harrisonStyle(id,m).style;
      const tr=kickFamily?kickTrack(style):punchTrack(style),TM=HARRISON_TIMING[kickFamily?'kick':'punch']?.[style]?.single||{load:.3,chamber:.72,recovery:.5},L=TM.load,C=TM.chamber,Rc=TM.recovery;
      if(sf<m.s){const u=sf/Math.max(1,m.s);p=u<L?smooth(base,tr[0],u/L):u<C?smooth(tr[0],tr[1],(u-L)/(C-L)):mix(tr[1],tr[2],Math.pow((u-C)/(1-C),2));phase='anticipation';}
      else if(sf<m.s+m.a){p=mix(tr[2],tr[3],Math.pow(clamp((sf-m.s)/Math.max(1,m.a-1),0,1),.8));phase='contact';if(sf===m.s){smearFrom=tr[1];limb=kickFamily?'nl':'na';}}
      else{const u=clamp((sf-m.s-m.a)/Math.max(1,m.r-1),0,1);p=u<Rc?smooth(tr[3],tr[4],u/Rc):smooth(tr[4],base,(u-Rc)/(1-Rc));phase='recovery';}
    }
    if(!ground){p.ground=false;delete p.feet;delete p.plant;}
    if(limb){const R=FT.CharReforged,points=[];if(R)for(let i=0;i<=12;i++){const q=R.preparePose(mix(smearFrom,p,i/12)),s=R.skeleton(q),v=s[limb][limb.endsWith('a')?'h':'f'];points.push([s.hip[0]+(v[0]-s.hip[0])*s.cy-v[2]*s.sy,-v[1]]);}p.smear=[limb,smearFrom[limb],{kind:'ribbon',width:kickFamily?3.2:2.6,trail:.95,curve:.15,palette:'cloth',spatialPath:points}];}
    return {pose:p,name:m.name,phase,move:id};
  }
  function blitzCel(f,m,sf){
    const track=blitzTracks[f.move];if(!track||!m)return null;
    const [wind,contact,follow]=track,ground=f.grounded&&f.move!=='jM';
    const gait=ground?P.dash:P.airdash;
    const blend=(a,b,t)=>{t=Math.max(0,Math.min(1,t));return actionMix(a,b,t*t*(3-2*t),ground);};
    let pose,phase;
    if(sf<m.s){const u=sf/Math.max(1,m.s);pose=u<.56?blend(gait,wind,u/.56):blend(wind,contact,(u-.56)/.44);phase='anticipation';}
    else if(sf<m.s+m.a){pose=blend(contact,follow,(sf-m.s)/Math.max(1,m.a)*.72);phase='contact';}
    else{const u=(sf-m.s-m.a)/Math.max(1,m.r);pose=u<.45?blend(contact,follow,u/.45):blend(follow,gait,(u-.45)/.55);phase='recovery';}
    return {pose,name:'blitz '+f.move,phase,move:f.move};
  }
  function nativeCelFor(f, o) {
    o = o || {};
    if(f.state==="taunt")return menaceCel(f);
    if(f.state==='attack'&&f.char==='dummy'&&FT.fighters.dummy.moves[f.move]?.kinetic&&!f.chain?.some(k=>k.startsWith('throw')))return kineticCel(f,FT.fighters.dummy.moves[f.move],f.sf||0);
    if(f.state==='attack'&&f.char==='dummy'&&(f.ownerId!==undefined||FT.YOmotion?.blitzMove(f))&&!f.chain?.some(k=>k.startsWith('throw'))){const bc=blitzCel(f,FT.fighters.dummy.moves[f.move],f.sf||0);if(bc)return bc;}
    const rc = reforgedCel(f, o); if (rc) return rc;
    const a = o.anim || {}, sf = f.sf || 0, prof = FT.fighters[f.char || "canary"] || FT.fighters.canary, S = prof.specials;
    const tick = Math.floor((o.t || 0) * 60);
    const speed = Math.abs(f.vx || 0);
    switch (f.state) {
      case "cushionplant": case "cushionpop": return cushionCel(f);
      case "woodexchange":
        if(f.char==='dummy'&&f.grounded&&speed>7&&f.woodChain>0&&!f.carry&&!(f.banner>=0)&&FT.CharReforged){const c=locomotion(f,o,a,prof);if(c)return c;}
        return woodCel(f);
      case "wooddrift": case "woodscooter": case "woodcounter": case "woodreturn": case "woodlaunch": return woodCel(f);
      case "attack": {
        const m = prof.moves[f.move];
        if(f.chain?.includes("throwally")){
          const d=f.throwDir,contact=d==="up"?P.throwUp:d==="down"?P.throwDown:P.throwF;
          const load=K(17,15,[24,-37],[-18,-16],[-48,105],[38,106],{face:"focus",yaw:0});
          const follow={...contact,lean:(contact.lean||0)+(d==="up"?-8:10),na:[contact.na[0]+(d==="up"?-12:9),12],fa:[contact.fa[0]+(d==="up"?-12:6),16],face:"focus"};
          const pose=actionTrack([[0,load],[2,contact],[5,follow],[11,P.throwSettle],[16,P.ready]],sf,!!f.grounded);
          if(!f.grounded)pose.ground=false;
          return {pose,name:"shoulder heave",phase:"throw"};
        }
        if(f.chain?.includes("throwbanner")){const d=f.chain[1];return {pose:sf<7?(d==="up"?P.throwUp:d==="down"?P.throwDown:P.throwF):P.throwSettle,name:"throw banner",phase:"throw"};}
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
        if(f.char==="dummy"&&free){const tie=K(18,-2,[12,-22],[-13,-6],[41,126],[25,42],{yaw:-6});return {pose:gesture?actionTrack([[396,P.ready],[405,tie],[422,tie],[431,P.ready]],cycle,true):P.ready,name:gesture?"idle gesture":"woodrow stillness"};}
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
      case "dash": return {pose:dashMotion(sf,prof.dash.frames),name:"dash"};
      case "airdash": return {pose:f.backDash?P.backDash:P.airdash,name:f.backDash?"air backdash":"air dash"};
      case "slide": return {pose:P.slip,name:"floor slide"};
      case "crawl": {
        const dist = a.dist ?? sf * speed, w = Math.max(0, Math.min(1, speed / ((FT.CRAWL_SPEED || 4) * .55))), u = ((dist / CRAWL_LEN) % 1 + 1) % 1;
        if (w <= 0.02) return { pose: CRAWL_REST, name: "crawl rest" };
        return { pose: crawlPose(u, w * w * (3 - 2 * w)), name: "crawl " + Math.floor(u * 8), step: Math.floor(u * 8) % 4 === 0 };
      }
      case "vent": {
        const q = f.ventAct, up = !q || q.dir === "up", t = Math.max(0, sf);
        if (!up) return { pose: actionMix(P.ready, VENT_HANG_POSE, Math.min(1, t / 3), false), name: "vent hang" };
        const R = FT.VENT_REACH || 6;
        if (t < R) return { pose: actionMix(P.ready, VENT_REACH_POSE, Math.min(1, (t + 1) / R), true), name: "vent reach" };
        return { pose: actionTrack([[R, VENT_REACH_POSE], [R + 5, VENT_HOIST_POSE], [R + 10, CRAWL_REST_FK]], t, false), name: "vent hoist" };
      }
      case "vault": return {pose:sf<5?P.vault:P.apex,name:"vault"};
      case "ledge": return {pose:P.ledgeHang,name:"ledge hang"};
      case "mantle": return {pose:sf<5?P.ledgeHang:P.mantle,name:"ledge climb"};
      case "wallslide": return {pose:P.wallSlide,name:"wall slide"};
      case "landroll": return {pose:[P.land,P.roll1,P.roll2,P.roll3][Math.min(3,Math.floor(sf/3))],name:"landing roll"};
      case "dodge": return {pose:dodgeMotion(f,prof),name:f.roll?"roll":"dodge"};
      case "adodge": return {pose:airDodgeMotion(f),name:"air dodge"};
      case "recover": return { pose: [P.flip1, P.flip2, P.flip3, P.apex][Math.floor(sf / 4) % 4], name: "air dodge" };
      case "guard": return {pose:guardMotion(f,a),name:f.crouch?"guard low":"guard high"};
      case "gstun": return {pose:guardMotion(f,a,true),name:"block stun"};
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
      case "grab": return (!f.char||f.char==="canary")
        ? {pose:fluidTrack(COLLAR_REACH,sf,f.grounded),name:"Collar Snatch"}
        : {pose:sf<4?P.grabWind:sf<=7?P.grabReach:P.grabWhiff,name:"grab"};
      case "hold": return (!f.char||f.char==="canary")
        ? {pose:COLLAR_HOLD,name:"Collar Snatch hold"}
        : {pose:P.hold,name:"hold"};
      case "grabbed": return { pose: P.grabbed, name: "grabbed" };
      case "carried": return { pose: P.apex, name: "carried", rider: true };
      case "climb": { const i=climbIndex(f,a,o.world); return { pose:CLIMB_CYCLE[i], name:"climb " + (i+1) }; }
      case "door": return { pose: P.door, name: "door" };
      case "led": return popItCel(f, prof);
      case "toss": return tromboneCel(f, prof);
      case "counter": {
        const c = S.counter;
        if (f.counterHit || a.counterFlash > 0) return { pose: SP.counterSnap, name: "counter success" };
        if (sf < c.s) return { pose: SP.counterWind, name: "counter anticipation", phase: "anticipation" };
        if (sf < c.s + c.w) return { pose: SP.counter, name: "counter window", phase: "contact" };
        return { pose: sf < c.s + c.w + 8 ? SP.counter : P.ready, name: "counter recovery", phase: "recovery" };
      }
      case "stopcast": return stopCastCel(f, prof);
      case "stopwind": {
        if (f.stopCharge === undefined) return { pose: sf < prof.stop.wind - 3 ? SP.stopLift : SP.stopSnap, name: "watch" };
        return revCel(f,a,prof);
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
  // 1.15.8: purpose-authored action tracks. Only presentation is changed.
  const easeAction=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  function actionMix(a,b,t,ground=true){
    if(t<=0)return {...a};if(t>=1)return {...b};
    const u=easeAction(t);
    const p=FT.CharReforged?motionMix(a,b,u,ground):{...a,...Object.fromEntries(["x","y","lean","yaw"].map(k=>[k,(a[k]||0)+((b[k]||0)-(a[k]||0))*u])),...Object.fromEntries(["na","fa","nl","fl"].map(k=>[k,a[k].map((v,i)=>v+(b[k][i]-v)*u)]))};p.face=t<.5?a.face:b.face;
    return p;
  }
  function actionTrack(keys,t,ground=true){let i=0;while(i+1<keys.length&&t>=keys[i+1][0])i++;const [k,a]=keys[i],next=keys[i+1];return next?actionMix(a,next[1],(t-k)/(next[0]-k),ground):{...a};}
  // FightTab Canary: editable keys in the native fixed-bone rig coordinates.
  // Each track has its own windup, contact, overshoot and return.
  const bullyPose=(y,lean,yaw,nl,fl,na,fa,extras={})=>
    K(y,lean,nl,fl,na,fa,{yaw,face:"smirk",...extras});
  const backhandEnd=bullyPose(18,5,-22,[12,-20],[-13,-4],[72,13],[1,54]);
  const shoveEnd=bullyPose(16,31,-13,[25,-32],[-23,-7],[80,12],[75,19]);
  const tripEnd=bullyPose(12,-14,16,[58,-45],[-23,-58],[-30,50],[47,38]);
  const stompLift=bullyPose(20,-13,-27,[103,-126],[-10,-13],[53,66],[-55,49],{feet:{nl:[12,17],fl:[-6,1.6]}});
  const stompLand=bullyPose(13,24,-9,[50,-70],[-13,-35],[21,52],[-35,55],{feet:{nl:[11,1.6],fl:[-6,1.6]},face:"focus"});
  const stompTrack=entry=>[
    [0,entry],
    [0.40,stompLift],
    [0.81,{...stompLift,yaw:-15,lean:-6,na:[57,61]}],
    [1,stompLand],
    [1.12,{...stompLand,y:11.2,lean:35,na:[14,51],fa:[-43,53]}],
    [1.42,{...stompLand,y:14,lean:23}],
    [1.69,{...stompLand,y:16,lean:9}],
    [2,P.ready]
  ];
  const bullyTracks={
    "5L":[[0,P.ready],
      [.44,bullyPose(18,-10,41,[12,-20],[-13,-4],[-25,119],[-16,57])],
      [.73,bullyPose(18,-7,32,[12,-20],[-13,-4],[-18,117],[-12,55])],
      [1,bullyPose(19,8,-9,[12,-20],[-13,-4],[73,19],[-18,51])],
      [1.16,{...backhandEnd,yaw:-38,lean:11,na:[83,25]}],[1.55,backhandEnd],[2,P.ready]],
    "6M":[[0,P.ready],
      [.48,bullyPose(14,11,26,[30,-52],[-26,-16],[23,126],[49,113])],
      [.76,bullyPose(15,14,21,[30,-52],[-26,-16],[30,119],[51,107])],
      [1,bullyPose(17,25,-6,[25,-36],[-24,-12],[75,18],[71,24])],
      [1.15,{...shoveEnd,lean:38,yaw:-19}],[1.42,shoveEnd],[1.71,bullyPose(17,12,-12,[12,-37],[-16,-17],[40,55],[9,65])],[2,P.ready]],
    "2M":[[0,P.ready],
      [.48,bullyPose(12,-25,-26,[66,-124],[-19,-53],[12,63],[-67,21])],
      [.76,bullyPose(12,-21,-20,[61,-119],[-19,-53],[9,62],[-62,20])],
      [1,bullyPose(13,-25,6,[70,-38],[-28,-51],[-49,26],[36,29],{feet:{nl:[19,4],fl:[-5,1.6]}})],
      [1.19,{...tripEnd,lean:-23,yaw:23}],[1.49,tripEnd],[2,P.ready]],
    "2H":stompTrack(P.ready),
    "acH2":[[0,shoveEnd],
      [.54,bullyPose(13,1,22,[64,-125],[-25,-55],[15,54],[-35,25])],
      [1,bullyPose(12,-17,16,[73,-39],[-27,-56],[-44,40],[43,28],{feet:{nl:[18,4],fl:[-6,1.6]}})],
      [1.28,tripEnd],[2,P.ready]],
    "acH3":stompTrack(tripEnd)
  };
  // Short clauses are expressed in native pelvis, lean, yaw, then near/far
  // thigh/shin and upper-arm/forearm coordinates. Each clause owns all three beats.
  function phrase(entry,wind,hit,follow,settle){
    const load=bullyPose(...wind), strike=bullyPose(...hit), release=bullyPose(...follow);
    // Hold the silhouette long enough to read it, then drive through contact.
    // At the active frame the original strike pose is still exact.
    const loaded={...load,lean:clamp(load.lean+(load.lean-strike.lean)*.16,-45,45),
      yaw:clamp(load.yaw+(load.yaw-strike.yaw)*.18,-68,68)};
    return [[0,entry],[.49,loaded],[.74,load],[1,strike],
      [1.20,release],[1.58,{...release,lean:release.lean*.63,yaw:release.yaw*.64}],[2,settle]];
  }
  const groundPhrase=(wind,hit,follow,entry=P.ready)=>phrase(entry,wind,hit,follow,P.ready);
  const air=(wind,hit,follow,entry=P.apex)=>phrase(entry,wind,hit,follow,P.fall);
  Object.assign(bullyTracks,{
    run6M:groundPhrase([15,29,16,[33,-44],[-32,-25],[34,104],[-53,42]],
      [17,42,-17,[20,-31],[-32,-14],[61,95],[-61,44]],
      [15,35,-28,[31,-48],[-21,-17],[64,68],[-47,35]],M.dash||P.dash),
    "6L":groundPhrase([16,11,21,[32,-43],[-24,-12],[27,111],[-15,43]],
      [17,21,-12,[23,-34],[-22,-16],[75,40],[-30,40]],
      [17,26,-17,[24,-38],[-18,-22],[73,36],[-45,42]]),
    "8L":groundPhrase([16,7,-16,[25,-44],[-15,-25],[22,78],[-17,42]],
      [19,-3,13,[13,-19],[-10,-5],[143,19],[-32,30]],
      [20,-8,20,[12,-17],[-10,-3],[155,16],[-38,33]]),
    "2L":groundPhrase([15,-10,-12,[62,-113],[-15,-50],[27,42],[-40,46]],
      [16,-14,4,[58,-21],[-17,-32],[21,50],[-35,33],{feet:{nl:[18,4],fl:[-5,1.6]}}],
      [16,-7,10,[51,-99],[-14,-30],[33,45],[-29,49]]),
    "5M":groundPhrase([18,-9,55,[15,-25],[-17,-13],[-30,42],[35,95]],
      [17,18,-19,[26,-38],[-20,-20],[86,17],[-15,61]],
      [16,23,-43,[25,-41],[-16,-23],[94,42],[-37,58]]),
    "8M":groundPhrase([13,20,-26,[37,-63],[-17,-44],[32,126],[-30,57]],
      [19,3,18,[14,-17],[-12,-9],[133,111],[-39,48]],
      [20,-6,24,[12,-16],[-11,-7],[140,91],[-36,40]]),
    "5H":groundPhrase([14,-24,63,[31,-58],[-29,-24],[-66,28],[70,110]],
      [17,21,-26,[21,-30],[-25,-11],[91,27],[-45,58]],
      [14,40,-51,[35,-49],[-24,-13],[64,87],[-59,24]]),
    "6H":groundPhrase([18,-17,-17,[88,-129],[-13,-23],[46,82],[-38,41]],
      [18,-15,12,[77,-11],[-16,-21],[26,51],[-49,30]],
      [16,-22,23,[74,-24],[-17,-29],[43,62],[-52,34]]),
    "8H":groundPhrase([12,19,-27,[47,-75],[-23,-51],[-11,31],[47,83]],
      [20,-4,15,[14,-16],[-9,-4],[154,18],[-23,19]],
      [20,-16,22,[12,-12],[-13,-7],[165,17],[-44,44]]),
    "jL":air([20,9,24,[49,-95],[-15,-66],[23,109],[-19,63]],
      [21,13,-18,[38,-79],[-26,-39],[83,14],[-34,46]],
      [20,17,-34,[29,-65],[-32,-25],[89,46],[-31,53]]),
    "j6L":air([22,-14,-18,[85,-123],[26,-92],[56,44],[-37,51]],
      [22,-19,8,[68,-23],[14,-91],[60,47],[-45,38]],
      [21,-8,14,[70,-103],[17,-60],[37,48],[-38,48]]),
    // Elbow first, close to the head; the opposite knee kicks back to balance.
    "j8L":air([20,20,-25,[48,-95],[-10,-72],[61,111],[-26,55]],
      [23,12,4,[62,-108],[-34,-28],[146,101],[-51,42]],
      [22,6,23,[37,-81],[-37,-21],[158,92],[-58,46]]),
    "j2L":air([22,-4,-15,[73,-121],[16,-80],[39,52],[-46,30]],
      [22,12,13,[26,-31],[51,-105],[50,40],[-44,40]],
      [22,-1,23,[46,-83],[42,-101],[37,43],[-53,32]]),
    "jM":air([20,-8,46,[48,-105],[-38,-39],[-31,60],[36,101]],
      [20,16,-24,[62,-88],[-32,-45],[90,33],[-36,53]],
      [19,19,-51,[52,-100],[-40,-28],[96,68],[-50,57]]),
    "j6M":air([20,-24,-18,[93,-141],[69,-130],[39,62],[-50,45]],
      [23,-34,19,[83,-16],[69,-32],[41,49],[-60,29]],
      [22,-20,25,[78,-100],[64,-115],[47,65],[-43,57]]),
    // Knee projects high and forward, shoe stays tucked against the thigh.
    "j8M":air([21,26,-24,[57,-111],[20,-77],[59,68],[-32,76]],
      [24,4,-4,[132,-126],[-34,-66],[24,49],[-61,45]],
      [22,-12,17,[122,-137],[-46,-41],[36,40],[-66,33]]),
    "j2M":air([22,-15,-11,[107,-141],[43,-108],[53,63],[-25,66]],
      [22,21,21,[36,-12],[32,-101],[40,29],[-45,51]],
      [22,31,28,[27,-9],[20,-92],[56,15],[-49,34]]),
    "jH":air([21,-27,36,[80,-126],[49,-109],[172,31],[143,55]],
      [19,30,-19,[76,-101],[22,-84],[71,18],[61,16]],
      [18,46,-32,[75,-94],[44,-91],[16,24],[42,37]]),
    "j6H":air([21,-24,-18,[96,-127],[-29,-56],[61,46],[-46,42]],
      [23,-28,14,[81,-10],[-30,-35],[43,49],[-58,28]],
      [21,-21,32,[74,-19],[-20,-46],[32,56],[-62,43]]),
    // Coiled hips open into a heel strike, then the knee folds across the body.
    "j8H":air([23,-10,-42,[101,-145],[30,-92],[67,47],[-62,29]],
      [25,-29,-7,[145,-9],[-12,-94],[63,24],[-75,32]],
      [23,-36,20,[148,-55],[21,-107],[37,49],[-60,51]]),
    "j2H":air([22,-8,-17,[100,-129],[24,-101],[121,48],[-45,60]],
      [22,19,9,[13,-17],[56,-115],[42,50],[-34,54]],
      [22,30,18,[10,-14],[36,-93],[26,51],[-28,41]]),
    acL2:groundPhrase([16,-4,11,[63,-113],[-18,-43],[50,81],[-25,52]],
      [16,-12,-4,[57,-21],[-16,-35],[67,73],[-17,62],{feet:{nl:[17,4],fl:[-5,1.6]}}],
      [16,-9,-12,[46,-81],[-17,-36],[72,51],[-20,69]],backhandEnd),
    acL3:groundPhrase([17,-5,-35,[32,-43],[-14,-20],[52,64],[-41,68]],
      [17,13,19,[21,-32],[-16,-12],[-24,43],[91,23]],
      [16,19,34,[24,-40],[-14,-19],[-31,48],[92,46]],
      bullyPose(16,-12,-4,[57,-21],[-16,-35],[67,73],[-17,62])),
    acL4:groundPhrase([15,17,18,[29,-51],[-23,-22],[45,99],[57,73]],
      [16,25,-8,[24,-38],[-20,-18],[79,13],[72,24]],
      [15,30,-15,[30,-45],[-19,-12],[83,12],[72,19]],
      bullyPose(17,13,19,[21,-32],[-16,-12],[-24,43],[91,23])),
    acM2:groundPhrase([13,19,-19,[37,-64],[-15,-41],[30,123],[-43,52]],
      [18,9,17,[21,-28],[-11,-14],[121,120],[-37,36]],
      [19,-4,23,[14,-21],[-10,-11],[142,106],[-47,41]],
      bullyPose(17,18,-19,[26,-38],[-20,-20],[86,17],[-15,61])),
    acM3:groundPhrase([17,-6,44,[28,-45],[-22,-15],[-35,76],[101,96]],
      [19,7,-17,[15,-20],[-16,-9],[126,30],[-15,56]],
      [18,14,-29,[24,-38],[-14,-17],[137,55],[-43,34]],
      bullyPose(18,9,17,[21,-28],[-11,-14],[121,120],[-37,36])),
    acM4:groundPhrase([18,-8,-19,[89,-123],[-15,-24],[57,65],[-31,43]],
      [18,-17,13,[75,-14],[-17,-23],[38,38],[-47,39]],
      [16,-23,21,[61,-56],[-15,-31],[40,53],[-47,38]],
      bullyPose(19,7,-17,[15,-20],[-16,-9],[126,30],[-15,56])),
    ajL2:air([20,1,-32,[31,-68],[-24,-57],[72,60],[-44,56]],
      [21,13,21,[58,-97],[-38,-36],[-42,42],[93,26]],
      [20,18,39,[54,-93],[-46,-27],[-31,50],[95,51]],
      bullyPose(21,13,-18,[38,-79],[-26,-39],[83,14],[-34,46])),
    ajL3:air([21,7,27,[61,-119],[20,-76],[-35,62],[79,73]],
      [22,-12,-10,[106,-125],[-27,-45],[59,43],[-43,36]],
      [22,-19,-27,[92,-119],[-22,-55],[73,39],[-53,37]],
      bullyPose(21,13,21,[58,-97],[-38,-36],[-42,42],[93,26])),
    ajL4:air([20,-25,38,[83,-125],[43,-105],[170,31],[144,55]],
      [19,33,-24,[71,-97],[51,-84],[50,20],[44,39]],
      [18,46,-36,[79,-105],[46,-92],[15,33],[35,35]],
      bullyPose(22,-12,-10,[106,-125],[-27,-45],[59,43],[-43,36])),
    ajM4:air([22,-28,-27,[84,-128],[47,-96],[175,24],[139,59]],
      [22,17,16,[64,-96],[-23,-68],[93,11],[84,28]],
      [20,28,26,[57,-98],[30,-91],[52,31],[37,40]],
      bullyPose(23,-17,-16,[118,-127],[-31,-46],[52,44],[-49,35])),
    ajM2:air([19,23,-28,[63,-113],[8,-61],[36,122],[51,65]],
      [21,5,19,[73,-103],[-28,-36],[128,115],[-40,38]],
      [22,-5,35,[61,-100],[-30,-39],[144,99],[-48,46]],
      bullyPose(20,16,-24,[62,-88],[-32,-45],[90,33],[-36,53])),
    ajM3:air([20,17,33,[58,-114],[48,-99],[76,95],[-32,55]],
      [23,-17,-16,[118,-127],[-31,-46],[52,44],[-49,35]],
      [22,-25,-23,[97,-119],[-31,-47],[63,33],[-63,47]],
      bullyPose(21,5,19,[73,-103],[-28,-36],[128,115],[-40,38])),
    ajH2:air([21,-8,-42,[38,-103],[29,-79],[54,91],[-40,67]],
      [22,10,21,[35,-95],[-16,-49],[-39,55],[103,15]],
      [21,16,43,[34,-83],[-33,-43],[-37,54],[114,42]],
      bullyPose(19,30,-19,[76,-101],[22,-84],[71,18],[61,16])),
    ajH3:air([22,-18,33,[69,-113],[32,-106],[148,61],[161,43]],
      [19,39,-24,[89,-103],[52,-106],[50,21],[42,22]],
      [19,42,-33,[83,-101],[59,-95],[28,28],[19,30]],
      bullyPose(22,10,21,[35,-95],[-16,-49],[-39,55],[103,15])),
    liftPalm:groundPhrase([15,16,-20,[33,-53],[-19,-32],[14,87],[40,49]],
      [20,-6,19,[11,-14],[-13,-9],[150,18],[-38,40]],
      [20,-17,28,[11,-13],[-9,-6],[162,19],[-41,35]]),
    flightJab:air([22,3,30,[49,-97],[0,-53],[70,110],[-29,51]],
      [21,16,-16,[67,-91],[-38,-28],[101,22],[-53,35]],
      [21,20,-31,[49,-88],[-39,-26],[108,43],[-45,31]],P.rise),
    flightKnee:air([21,-2,-18,[77,-123],[11,-84],[55,66],[-37,55]],
      [23,-11,13,[115,-133],[-33,-44],[66,43],[-49,29]],
      [22,-21,31,[94,-118],[-19,-59],[75,34],[-57,29]],
      bullyPose(21,16,-16,[67,-91],[-38,-28],[101,22],[-53,35])),
    flightSpin:air([21,-14,42,[51,-106],[37,-98],[154,41],[146,38]],
      [20,26,-18,[65,-97],[37,-88],[74,23],[69,28]],
      [19,34,-32,[65,-92],[55,-86],[46,25],[37,34]],
      bullyPose(23,-11,13,[115,-133],[-33,-44],[66,43],[-49,29])),
    flightMeteor:air([22,-9,-20,[113,-139],[40,-113],[113,60],[-48,64]],
      [22,29,15,[22,-17],[47,-122],[48,28],[-48,33]],
      [22,34,32,[14,-14],[45,-111],[31,43],[-38,42]],
      bullyPose(23,-11,13,[115,-133],[-33,-44],[66,43],[-49,29]))
  });
  // The early heavy confirm enters the trip from the actual windmill impact.
  bullyTracks.acH2Shove=bullyTracks.acH2.map(([t,p],i)=>[t,i===0?bullyTracks["6M"].find(([t])=>t===1)[1]:p]);
  bullyTracks.acH2[0][1]=bullyTracks["5H"].find(([t])=>t===1)[1];
  /* Creator Engine (editable poses). Every in-between key (0<t<2) of every Canary track becomes its own copy, so
     anim.canary.<move>.<i>.<field> changes exactly one move. Values are unchanged (same output); the deliberate links
     are kept: Catch the Stumble (acH2) enters from 5H's contact pose and its shove variant (acH2Shove) from 6M's and
     shares acH2's other keys. Entry (t=0) and settle (t=2) poses stay the shared stance. */
  const CANARY_KEYS={},CANARY_SHARED={acH2Shove:"acH2"},seenTracks=new Map();
  for(const [id,track] of Object.entries(bullyTracks)){
    if(id in CANARY_SHARED)continue;
    if(seenTracks.has(track)){CANARY_SHARED[id]=seenTracks.get(track);continue;}seenTracks.set(track,id);
    for(const k of track)if(k[0]>0&&k[0]<2)k[1]=structuredClone(k[1]);
    CANARY_KEYS[id]=track.filter(([t])=>t>0&&t<2).map(k=>k[1]);
  }
  bullyTracks.acH2[0][1]=bullyTracks["5H"].find(([t])=>t===1)[1];
  bullyTracks.acH2Shove=bullyTracks.acH2.map(([t,p],i)=>[t,i===0?bullyTracks["6M"].find(([t])=>t===1)[1]:p]);
  // Stable identities for original keys and three independently editable slots per original interval.
  // Legacy eN IDs remain the original midpoint slot; eN_1/eN_2 are additional slots.
  const CANARY_EXTRA=Object.create(null), CANARY_ORIGINAL=Object.create(null), activeTrackCache=new Map();
  const initialExtraPose = Object.create(null);
  function makeExtra(slots, name, pose, initial) {
    let enabled = 0, fraction = initial, bias = 1;
    const slot = slots[name] = {pose, created: 0};
    Object.defineProperties(slot, {
      enabled: {enumerable:true, get:()=>enabled, set:v=>{ enabled=v>=.5?1:0; activeTrackCache.clear(); }},
      fraction: {enumerable:true, get:()=>fraction, set:v=>{ fraction=clamp(v,.1,.9); activeTrackCache.clear(); }},
      bias: {enumerable:true, get:()=>bias, set:v=>{ bias=clamp(v,.25,4); activeTrackCache.clear(); }}
    });
    return slot;
  }
  function ensureCanaryExtra(kid, name) {
    const slots = CANARY_EXTRA[kid];
    if (!slots) return null;
    if (slots[name]) return slots[name];
    const match = /^e(0|[1-9]\d*)_([1-9]\d*)$/.exec(name);
    const seed = match && initialExtraPose[kid][match[1]];
    if (!seed || !Number.isSafeInteger(Number(match[2]))) return null;
    return makeExtra(slots, name, structuredClone(seed), .5);
  }
  for(const id of Object.keys(CANARY_KEYS)){
    const tr=bullyTracks[id], slots=CANARY_EXTRA[id]=Object.create(null), originals=CANARY_ORIGINAL[id]=Object.create(null);
    let k=0;
    for(const key of tr){if(key[0]<=0||key[0]>=2)continue;const keyId=String(k++);if(key[0]===1)continue;
      let enabled=1;const item=originals[keyId]={};Object.defineProperty(item,'enabled',{enumerable:true,get:()=>enabled,set:v=>{enabled=v>=.5?1:0;activeTrackCache.clear();}});
    }
    initialExtraPose[id] = [];
    for(let j=0;j<tr.length-1;j++) [.5,.25,.75].forEach((initial,n)=>{
      const t=tr[j][0]+(tr[j+1][0]-tr[j][0])*initial;
      const pose=structuredClone(fluidTrack(tr,t,!FT.fighters?.canary?.moves?.[id]?.air));
      if(n===0) initialExtraPose[id][j]=structuredClone(pose);
      makeExtra(slots, 'e'+j+(n?'_'+n:''), pose, initial);
    });
  }
  // Fractions can cross freely. Equal fractions are resolved deterministically, independent of save/load order;
  // keep a tiny separation so cubic interpolation never divides by zero.
  function gapEntries(tr,slots,j){
    const start=tr[j][0],span=tr[j+1][0]-start;
    const list=Object.keys(slots).filter(id=>(id==='e'+j||id.startsWith('e'+j+'_'))&&slots[id].enabled).map(id=>({id,f:slots[id].fraction})).sort((a,b)=>a.f-b.f||a.id.localeCompare(b.id));
    const spacing=Math.min(.0001,.05/(list.length+1));
    let prev=0;return list.map(({id,f})=>{f=Math.max(f,prev+spacing);prev=f;return {id,t:start+span*f,sourceIndex:j};});
  }
  function canaryEntries(id,includeHidden=false){
    const kid=CANARY_SHARED[id]||id,tr=bullyTracks[kid]||[],slots=CANARY_EXTRA[kid]||{}, originals=CANARY_ORIGINAL[kid]||{};
    const entries=[];let k=0;
    for(let j=0;j<tr.length;j++){
      const t=tr[j][0];
      if(t>0&&t<2){const id=String(k++),hidden=originals[id]?.enabled===0;if(includeHidden||!hidden)entries.push({id,t,sourceIndex:j,hidden});}
      if(j+1<tr.length)entries.push(...gapEntries(tr,slots,j));
    }
    return entries;
  }
  const canaryKeyIds=id=>canaryEntries(id).map(k=>k.id);
  const canaryKeyTimes=id=>canaryEntries(id).map(k=>k.t);
  function activeCanaryTrack(id){
    if(activeTrackCache.has(id))return activeTrackCache.get(id);
    const tr=bullyTracks[id],kid=CANARY_SHARED[id]||id,slots=CANARY_EXTRA[kid],originals=CANARY_ORIGINAL[kid];
    if(!slots||(!Object.values(slots).some(s=>s.enabled)&&!Object.values(originals).some(s=>!s.enabled))){activeTrackCache.set(id,tr);return tr;}
    const out=[tr[0]];
    for(const entry of canaryEntries(id)){
      const slot=slots[entry.id];out.push(slot?[entry.t,slot.pose,slot.bias]:tr[entry.sourceIndex]);
    }
    out.push(tr[tr.length-1]);activeTrackCache.set(id,out);return out;
  }
  /* The frame on which Canary key i of a move is shown exactly (inverse of bullyCel's time mapping). */
  /* Key timing: anim.canaryTime.<move>.<i> = time of in-between key i (wind-up keys 0..1 of the startup, follow-through
     keys 1..2 over active + recovery; contact stays at 1). Kept strictly between its neighbours and on its side of
     contact; acH2Shove follows acH2. */
  const CANARY_TIMES={}, CANARY_EASE={};
  for(const id of Object.keys(CANARY_KEYS)){
    const tr=bullyTracks[id],idx=tr.map((k,j)=>j).filter(j=>tr[j][0]>0&&tr[j][0]<2&&tr[j][0]!==1),o={};
    const twins=Object.entries(CANARY_SHARED).filter(([,v])=>v===id).map(([k])=>bullyTracks[k]);
    const ease=CANARY_EASE[id]={};
    CANARY_KEYS[id].forEach((p,i)=>{const j=tr.findIndex(k=>k[1]===p);
      Object.defineProperty(ease,i,{enumerable:true,get:()=>tr[j][2]??1,set:value=>{
        const bias=clamp(value,.25,4);
        tr[j][2]=bias;
        for(const twin of twins)twin[j][2]=bias;
      }});
      if(tr[j][0]===1)return;
      Object.defineProperty(o,i,{enumerable:true,get:()=>tr[j][0],set:v=>{const lo=Math.max(tr[j-1][0],tr[j][0]<1?0:1)+.01,hi=Math.min(tr[j+1]?.[0]??2,tr[j][0]<1?1:2)-.01;
        const t=Math.round(Math.max(lo,Math.min(hi,v))*1e4)/1e4;tr[j][0]=t;for(const w of twins)if(w[j])w[j][0]=t;}});});
    CANARY_TIMES[id]=o;
  }
  function canaryKeyFrames(id,m){
    const rising=risingAirIds.has(id);
    return canaryKeyTimes(id).map(t=>t<1?t*m.s:rising?m.s+m.a-1+(t-1)*m.r:m.s+(t-1)*(m.a+m.r-1));
  }
  const COLLAR_HOLD=bullyPose(17,14,-17,[21,-31],[-17,-14],[63,68],[-17,50]);
  const COLLAR_REACH=[
    [0,P.ready],
    [3,bullyPose(17,5,31,[26,-38],[-16,-18],[26,109],[-27,42])],
    [5,bullyPose(17,23,-4,[24,-40],[-19,-18],[71,20],[-34,51])],
    [7,COLLAR_HOLD],
    [9,bullyPose(15,34,-19,[37,-59],[-29,-15],[79,43],[-57,37],{face:"focus"})],
    [16,bullyPose(15,25,-31,[32,-52],[-22,-21],[31,89],[-49,56])],
    [23,bullyPose(16,-10,-17,[23,-31],[-19,-15],[17,71],[-23,55])],
    [30,P.ready]
  ];
  // Throws in this engine release on the input tick. These tracks start there
  // and animate the existing fourteen ticks of post-release recovery.
  const COLLAR_THROWS={
    forward:["Snatch and Sling",
      bullyPose(17,25,-27,[27,-36],[-18,-16],[87,15],[60,48]),
      bullyPose(16,29,-38,[35,-47],[-21,-22],[80,39],[51,63])],
    back:["Turn-and-Dump",
      bullyPose(16,10,60,[20,-30],[-30,-24],[56,64],[90,20]),
      bullyPose(17,16,22,[21,-33],[-17,-15],[34,65],[93,40])],
    up:["Pop-Up",
      bullyPose(20,-7,-13,[16,-22],[-12,-12],[144,20],[130,36]),
      bullyPose(19,-12,16,[15,-22],[-14,-17],[158,24],[116,37])],
    down:["You're Staying Here",
      bullyPose(12,35,-16,[39,-56],[-23,-36],[35,30],[48,40]),
      bullyPose(13,28,2,[38,-55],[-18,-35],[26,36],[52,38])]
  };
  function collarThrow(f,sf){
    const [name,release,follow]=COLLAR_THROWS[f.throwDir]||COLLAR_THROWS.forward;
    return {pose:fluidTrack([[0,release],[4,follow],[13,P.ready]],Math.max(0,sf-12),f.grounded),name,phase:"throw"};
  }
  const airFinisherIds=new Set(["jH","j6H","j2H"]);
  const risingAirIds=new Set(["j8L","j8M","j8H"]);
  const shoveRecoil=bullyPose(15,-13,24,[36,-58],[-27,-18],[31,113],[37,105],{face:"focus"});
  const tripRecoil=bullyPose(12,-31,-20,[68,-117],[-21,-57],[18,65],[-66,34],{face:"focus",feet:{nl:[11,6],fl:[-5,1.6]}});
  const stompMiss=bullyPose(11.4,38,-11,[59,-80],[-17,-39],[10,55],[-52,46],
    {face:"focus",feet:{nl:[11,1.6],fl:[-6,1.6]}});
  const heelMiss=bullyPose(23,-34,15,[129,-54],[-17,-90],[20,51],[-64,42],{ground:false,face:"focus"});
  const RECOVERY_KEYS={shoveRecoil,tripRecoil,stompMiss,heelMiss};
  const blockedRecovery={"6M":"shoveRecoil",run6M:"shoveRecoil","2M":"tripRecoil",acH2:"tripRecoil",acH2Shove:"tripRecoil"};
  const missedRecovery={"2H":"stompMiss",acH3:"stompMiss",j8H:"heelMiss"};
  const recoveryPeak=pose=>pose===heelMiss?5:3;
  function recoveryKey(id,m){
    const name=blockedRecovery[id]||missedRecovery[id];
    if(!name)return null;
    return {name,blocked:!!blockedRecovery[id],frame:m.s+m.a-1+recoveryPeak(RECOVERY_KEYS[name])};
  }
  function attackRecovery(f,m,sf){
    if(sf<m.s+m.a)return null;
    if(f.blocked)return RECOVERY_KEYS[blockedRecovery[f.move]]||null;
    return !f.hitAny&&!f.hitIds?.length&&!f.visualAttackContact?RECOVERY_KEYS[missedRecovery[f.move]]||null:null;
  }
  let bullyFrameCache=new WeakMap();
  function bullyCel(id,m,sf,prior,recovery){

    const rising=risingAirIds.has(id);
    const t=sf<m.s?sf/m.s:rising?1+Math.max(0,sf-m.s-m.a+1)/m.r:1+(sf-m.s)/(m.a+m.r-1);
    const branch=airFinisherIds.has(id)&&(prior==="ajL3"||prior==="ajM3");
    const track=activeCanaryTrack(id);
    const keys=branch?[[0,bullyTracks[prior].find(([t])=>t===1)[1]],...track.slice(1)]:track;
    if(recovery){
      const last=m.s+m.a-1;
      const start=bullyCel(id,m,last,prior).pose;
      const miss=recovery===stompMiss||recovery===heelMiss;
      const span=m.r+(miss?m.whiffLag||0:0);
      const peak=recoveryPeak(recovery);
      const hold=miss?(recovery===heelMiss?.53:.46):.35;
      const end=m.air?P.fall:P.ready;
      const poses=[[0,start],[peak,recovery],[Math.max(peak+1,span*hold),recovery],[span,end]];
      const pose=actionTrack(poses,sf-last,!m.air);
      if(m.air)pose.ground=false;
      return {pose,move:id,name:m.name,phase:"recovery"};
    }
    // Native ticks repeat during hitstop and across identical fighters.
    // Fractional YOmotion samples still evaluate the exact curve.
    let frames;
    if(!branch&&Number.isInteger(sf)&&sf>=0&&sf<m.s+m.a+m.r){
      frames=bullyFrameCache.get(m);
      if(!frames){frames=[];bullyFrameCache.set(m,frames);}
    }
    let pose=frames?.[sf];
    if(!pose){
      pose=rising&&t===1?{...(track===bullyTracks[id]?keys[3]:keys.find(k=>k[0]===1))[1]}:fluidTrack(keys,t,!m.air);
      if(m.air)pose.ground=false;
      if(frames)frames[sf]=pose;
    }
    return {pose,move:id,name:m.name,phase:sf<m.s?"anticipation":sf<m.s+m.a?"active":"recovery"};
  }
  const footTrails=new Set(["2L","2M","2H","6H","j2L","j2M","j2H","j6L","j6M","j6H","j8M","j8H",
    "acL2","acM4","acH2","acH2Shove","acH3","ajL3","ajM3","flightKnee","flightMeteor"]);
  const farTrails=new Set(["acL3","ajL2","ajH2"]);
  let ribbonCache={1:Object.create(null),"-1":Object.create(null)};
  function attackRibbon(f,m){
    if(f.char!=="canary"||!bullyTracks[f.move])return null;
    // The trace uses only authored poses in local space. The renderer applies
    // actual root history and the live hand or shoe after this bounded lookup.
    const cache=ribbonCache[f.face===-1?-1:1];
    const cached=cache[f.move];
    if(cached?.move===m)return cached.trace;
    const limb=footTrails.has(f.move)?"nl":farTrails.has(f.move)?"fa":"na",points=[];
    const elbow=f.move==="j8L"||f.move==="8M"||f.move==="acM2"||f.move==="ajM2";
    const knee=f.move==="j8M"||f.move==="ajL3"||f.move==="ajM3"||f.move==="flightKnee";
    const joint=elbow?"e":knee?"k":undefined;
    const shove=f.move==="6M"||f.move==="run6M"||f.move==="acL4";
    const style=elbow?"elbow":knee?"knee":shove?"shove":f.move==="j8H"?"heel":
      m.hit[0]?.otg?"stomp":limb.endsWith("l")?"shoe":"hand";
    const sweep=Math.min(m.s,style==="stomp"?3:5);
    for(let i=0;i<=8;i++){
      const sf=m.s-sweep+i*sweep/8;
      const {pose}=bullyCel(f.move,m,sf);
      const tip=FT.CharReforged.attackTip({...f,x:0,y:0},pose,limb,joint);
      if(!tip)return null;
      points.push(tip);
    }
    const trace={limb,joint,style,points,sweep};
    cache[f.move]={move:m,trace};
    return trace;
  }
  // Distinct authored key poses on the existing fixed-length body rig.
  const CUSHION_PLANT=[
    [0,PRANK_READY],[3,K(16,-3,[28,-43],[-22,-15],[8,100],[18,69],{face:"smirk",yaw:-14})],
    [7,K(12,21,[51,-98],[-18,-70],[3,66],[-30,73],{face:"focus",yaw:-13})],
    [10,K(11,34,[56,-105],[-27,-76],[26,8],[-41,64],{face:"smirk",yaw:-6})],
    [13,K(12,25,[48,-91],[-24,-64],[34,30],[-20,72],{face:"smirk",yaw:-7})],
    [18,K(17,-13,[30,-46],[-25,-11],[-40,102],[42,85],{face:"smirk",yaw:-16})],[22,PRANK_READY]
  ];
  const CUSHION_CLICK=[
    [0,PRANK_READY],[3,K(18,-13,[24,-33],[-20,-11],[30,84],[-18,65],{face:"smirk",yaw:-17})],
    [5,K(17,-9,[28,-38],[-23,-14],[47,79],[-26,62],{face:"smirk",yaw:-10})],
    [8,K(16,-21,[35,-52],[-25,-19],[19,108],[-17,85],{face:"smirk",yaw:-16})],
    [13,PRANK_READY]
  ];
  const STOPCAST_SPIN=[
    [0,K(18.6,-9,[18,-26],[-12,-6],[30,86],[8,56],{face:"focus",yaw:-28})],
    [3,K(18.4,4,[26,-34],[-18,-10],[60,68],[-14,78],{face:"focus",yaw:68})],
    [6,K(18.2,10,[24,-32],[-22,-12],[96,54],[18,96],{face:"focus",yaw:154})],
    [9,K(18.1,6,[22,-28],[-24,-14],[116,46],[34,114],{face:"focus",yaw:244})],
    [12,K(18.3,-3,[20,-24],[-18,-8],[80,72],[-8,88],{face:"smirk",yaw:332})],
    [15,{...SP.stopLift,yaw:354}],[17,{...SP.stopSnap,yaw:354}]
  ];
  function stopCastCel(f, prof){
    const startup=Math.max(6,prof.stop.startup||18), t=Math.min(startup-1, f.sf||0);
    const base=actionTrack(STOPCAST_SPIN, t * 17 / Math.max(1,startup-1), !!f.grounded);
    const pose={...base};
    if(!f.grounded){pose.ground=false;delete pose.feet;pose.y=Math.max(pose.y||0,21.5);}
    const pre=Math.max(0,startup-4);
    const phase=t<pre?"spin":"pose";
    const name=t<pre?"time-stop spin":"time-stop pose";
    return {pose,name,phase};
  }
  function cushionCel(f){const plant=f.state==="cushionplant",t=f.sf||0,g=!!f.grounded,p=fluidTrack(plant?CUSHION_PLANT:CUSHION_CLICK,t,g);if(!g){p.ground=false;delete p.feet;delete p.plant;}if(plant&&t<10)p.specialProp="cushion";if(!plant&&t<11&&!f.carry&&!(f.banner>=0))p.specialProp="clicker";return {pose:p,name:plant?"sneak a cushion":"remote pop",phase:t<(plant?10:5)?"anticipation":"action"};}
  function woodCel(f){
    const sf=f.sf||0,g=!!f.grounded,ready=P.ready;
    const reach=K(17,19,[22,-36],[-23,-17],[85,15],[30,94],{yaw:10});
    const recoil=K(17,-15,[26,-44],[-30,-22],[-30,88],[42,80],{yaw:-8});
    const fold=K(10,29,[72,-128],[-12,-95],[38,92],[-38,50],{yaw:5});
    const push=K(16,33,[42,-66],[-48,-24],[-54,38],[59,82],{yaw:12});
    const launch=K(20,-12,[3,-12],[-26,-24],[-22,32],[25,65],{yaw:-8});
    const ride=K(15,18,[35,-61],[-18,-42],[-35,55],[65,65],{yaw:12});
    const tracks={woodexchange:[[0,reach],[3,recoil],[8,recoil],[14,ready]],wooddrift:[[0,recoil],[5,recoil],[9,ready]],woodscooter:[[0,ready],[4,fold],[7,push],[12,ride],[19,ride]],woodcounter:[[0,ready],[4,recoil],[5,SP.counter],[16,SP.counter],[23,M.counterWhiff],[39,ready]],woodreturn:[[0,reach],[3,recoil],[6,SP.counterWind],[7,(f.throwMass||1)>8?M.heave:(f.throwMass||1)>2?M.pushThrow:M.tossLight],[12,(f.throwMass||1)>8?M.heaveFollow:(f.throwMass||1)>2?M.pushFollow:M.tossFollow],[23,ready]],woodlaunch:[[0,ready],[5,fold],[7,launch],[12,launch],[22,ready]]};
    return {pose:actionTrack(tracks[f.state],sf,g),name:f.state,phase:sf<6?"anticipation":"action"};
  }
  const DASH_START=K(17,19,[24,-35],[-27,-23],[-30,68],[43,77],{face:"focus"});
  const DASH_DRIVE=K(15,36,[58,-82],[-35,-20],[-54,50],[56,82],{face:"focus"});
  const DASH_PASS=K(17,27,[10,-38],[42,-88],[16,82],[-36,64],{face:"focus"});
  const DASH_CONTACT=K(18,17,[-24,-39],[37,-28],[37,74],[-26,74],{face:"focus"});
  function dashMotion(sf,frames=12){return actionTrack([[0,DASH_START],[3,DASH_DRIVE],[7,DASH_PASS],[frames-1,DASH_CONTACT]],sf);}
  const GUARD_HIGH=K(17,-5,[23,-32],[-24,-14],[42,115],[53,91],{face:"focus",yaw:-12,headSeat:0});
  const GUARD_LOW=K(11,10,[68,-117],[12,-105],[49,105],[44,101],{face:"focus",yaw:-10});
  const GUARD_HIGH_HIT=K(15.7,-20,[35,-51],[-27,-19],[26,139],[42,119],{face:"hurt",yaw:-16,headSeat:0});
  const GUARD_LOW_HIT=K(10,0,[72,-129],[15,-114],[35,126],[36,119],{face:"hurt",yaw:-12});
  function guardMotion(f,a,hit=false){
    const base=f.crouch?GUARD_LOW:GUARD_HIGH,sf=Math.max(0,f.sf||0);
    if(hit){const recoil=f.crouch?GUARD_LOW_HIT:GUARD_HIGH_HIT;return actionTrack([[0,base],[2,recoil],[Math.max(5,(f.hs||8)/2+3),base]],sf,!!f.grounded);}
    const lowChanged=a.guardLowFrom!==undefined&&a.guardLowFrom!==!!f.crouch&&a.guardLowT<5;
    if(lowChanged)return actionMix(a.guardLowFrom?GUARD_LOW:GUARD_HIGH,base,a.guardLowT/5,!!f.grounded);
    return actionMix(a.prevState==="dash"?DASH_CONTACT:f.crouch?P.crouch:P.actingReady,base,(a.prevState==="gstun"||a.prevState==="guard")?1:sf/5,!!f.grounded);
  }
  const EVADE_LOAD=K(14,-5,[42,-72],[-24,-48],[39,103],[30,99],{face:"focus"});
  const EVADE_FOLD=K(12,-22,[54,-89],[-24,-62],[6,108],[-36,87],{face:"focus"});
  const EVADE_PASS=K(15,-15,[34,-56],[-32,-32],[22,75],[-31,63],{face:"focus"});
  const ROLL_LOAD=K(11,30,[69,-120],[17,-106],[55,75],[45,80],{face:"focus"});
  const ROLL_TUCK=K(10,0,[111,-145],[100,-133],[90,62],[77,75],{face:"focus",ground:false,fit:true});
  function dodgeMotion(f,prof){const t=f.sf||0,end=prof.dodge.frames;
    if(!f.roll)return actionTrack([[0,GUARD_HIGH],[3,EVADE_LOAD],[8,EVADE_FOLD],[14,EVADE_PASS],[end-1,GUARD_HIGH]],t);
    // One complete roll, direction relative to the actual facing. Uncurl at the exit.
    const d=f.roll===(f.face||1)?1:-1;
    if(t<5)return actionMix(GUARD_HIGH,ROLL_LOAD,t/5);
    if(t<19){const u=(t-5)/13;const rolled=spin(ROLL_TUCK,d*(35+290*easeAction(u)));return t<7?{...actionMix(ROLL_LOAD,rolled,(t-5)/2,false),fit:true}:rolled;}
    // Near 360 degrees use equivalent unwrapped angles, then settle upright.
    const start=spin(ROLL_TUCK,-d*35);const p=actionMix(start,GUARD_HIGH,(t-19)/Math.max(1,end-20),false);if(t<end-1)p.fit=true;else delete p.fit;return p;
  }
  const AIR_EVADE=K(22,-21,[68,-105],[42,-83],[34,117],[-19,101],{...AIR,face:"focus"});
  const AIR_CLEAR=K(22,10,[32,-66],[-28,-46],[75,45],[-55,60],{...AIR,face:"focus"});
  function airDodgeMotion(f,end=24){return actionTrack([[0,P.apex],[3,AIR_EVADE],[Math.max(4,end*.52),AIR_CLEAR],[end-1,P.fall]],f.sf||0,false);}
  // The watch-bearing arm stays braced, the other hand grips near the reel
  // and rips forward, with a visible return rather than teleporting between cels.
  // Stylized contrapposto: load into the forward knee, twist against the
  // pull, then open the chest with a proud, asymmetric silhouette. Closed
  // cycle, fixed feet targets and the original timing remain intact.
  const REV_KEYS=[
    [0,K(18,-8,[24,-32],[-22,-14],[3,105],[64,89],{face:"smirk",yaw:12})],
    [5,K(16.8,5,[33,-48],[-25,-23],[6,108],[46,105],{face:"focus",yaw:16})],
    [8,K(16,11,[39,-60],[-27,-25],[9,106],[62,90],{face:"focus",yaw:19})],
    [11,K(17.8,-15,[22,-30],[-30,-12],[-12,112],[116,4],{face:"focus",yaw:-17})],
    [15,K(18,-17,[18,-29],[-28,-11],[-14,110],[100,12],{face:"smirk",yaw:-21})],
    [20,K(17.5,-7,[25,-36],[-23,-15],[0,104],[70,73],{face:"smirk",yaw:3})],
    [24,K(18,-8,[24,-32],[-22,-14],[3,105],[64,89],{face:"smirk",yaw:12})]
  ];
  function watchRevPhase(f){const sf=Math.max(0,f.slideRev||f.sf||0),cap=(FT.fighters[f.char||'canary']||FT.fighters.canary).stop.frames,charging=Math.min(sf,cap);const clock=sf+(charging*charging/2+Math.max(0,sf-cap)*cap)/cap;return {cycle:Math.floor(clock/24),phase:clock%24};}
  FT.watchRevPhase=watchRevPhase;
  function revCel(f,a,prof,slidePose=null){const {phase:ph}=watchRevPhase(f),p=slidePose?{...slidePose,na:[12,105],fa:[62,85],face:"focus"}:fluidTrack(REV_KEYS,ph,!!f.grounded);
    // Grip and return use spatial inverse kinematics so the pull hand starts
    // on the reel, then travels toward an extended point in its reachable sphere.
    if(!slidePose&&f.grounded&&Math.abs(f.vx||0)>.4){const w=gaitCel("rev",REV_CYCLE,a.dist??f.sf).pose;p.nl=w.nl;p.fl=w.fl;p.y=w.y;p.plant=w.plant;delete p.feet;p.ground=w.ground;p.lean-=2;}
    const completion=a.watchFullAge??-1;
    if(!slidePose&&f.grounded&&Math.abs(f.vx||0)<.4&&completion>=0&&completion<.95){
      const weight=easeAction(completion/.22)*(1-easeAction((completion-.48)/.47));
      p.lean-=6*weight;p.yaw+=9*weight;p.na=[p.na[0]+12*weight,p.na[1]+3*weight];
    }
    const R=FT.CharReforged;if(R){const s=R.skeleton(p),w=FT.WatchSpin.mount(s).socket;const extension=ph<8?0:ph<12?easeAction((ph-8)/4):ph<16?1:1-easeAction((ph-16)/8);
      const rip=[s.fa.r[0]+11.1,s.fa.r[1]-1.8,s.fa.r[2]+1.5];
      const target=w.map((v,i)=>v+(rip[i]-v)*extension);
      const root=s.fa.r,delta=target.map((v,i)=>v-root[i]),mag=Math.hypot(...delta)||1,dir=delta.map(v=>v/mag),A=R.BONE.upper,B=R.BONE.fore,d=clamp(mag,Math.abs(A-B)+.01,A+B-.02),pole=[0,-1,-.3],dot=dir.reduce((n,v,i)=>n+v*pole[i],0),bend=pole.map((v,i)=>v-dir[i]*dot),bl=Math.hypot(...bend)||1,along=(A*A+d*d-B*B)/(2*d),h=Math.sqrt(Math.max(0,A*A-along*along)),v=dir.map((q,i)=>q*along+bend[i]/bl*h),v2=dir.map((q,i)=>q*d-v[i]);
      const angle=q=>[Math.atan2(Math.hypot(q[0],q[2]),-q[1])*180/Math.PI,Math.atan2(q[2],q[0])*180/Math.PI];p.limb3={fa:[...angle(v),...angle(v2)]};p.revCord=true;
    }return {pose:p,name:ph<5?"rev brace":ph<8?"rev grip":ph<12?"rev rip":ph<16?"rev follow":"rev return",watch:true,cord:ph>=5};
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
    // Helmet acting: retain local head articulation, but use a slight chin tuck
    // during braking and a quiet, bounded idle tilt. No body or socket changes.
    if(f.char==='dummy'&&f.state==='stand'&&!p.woodAnkle&&!p.smear&&!f.carry&&!(f.banner>=0)){
      if(cel.skid||cel.name==='brake')pitch+=3;
      else if(Math.abs(f.vx||0)<.25)pitch+=1.2*Math.sin(sf/24);
    }
    if(p.flat||p.fit||Math.abs(lean)>60)weight=Math.min(weight,.35);
    if(f.carry||f.banner>=0)weight*=.65;
    const quant=v=>Math.round(v*2)/2;
    return {...p,headPitch:p.headPitch??quant(clamp(pitch+(q.pitch||0)*weight,-32,32)),neckPitch:p.neckPitch??quant(clamp(neck+(q.neck||0)*weight,-20,20))};
  }
  function pose(f, o) {
    o = o || {};
    if (previewPose && f && (previewPose.f === f || previewPose.id === f.id)) { const q = previewPose.get(); if (q) return Object.assign({}, q); }   // Creator Engine Actions tab
    const a = o.anim || {};
    const cel = celFor(f, o);
    let p = Object.assign({}, cel.pose);
    if(f.state==="taunt")return p;
    // Harrison's independent attack track joins the live stride at both ends.
    // Never substitute running legs during a kick: the striking leg is the action.
    if(f.char==='dummy'&&f.state==='attack'&&f.grounded&&a.gaitPhysics&&FT.CharReforged&&!f.chain?.some(k=>k.startsWith('throw'))){
      const m=FT.fighters.dummy.moves[f.move],speed=Math.abs(f.vx||0),sf=f.sf||0;
      if(m?.kinetic&&speed>.6&&Math.sign(f.vx)===(f.face||1)){
        const gait=inertialGait(f,a).pose;
        const enter=clamp(sf/Math.max(1,Math.min(4,m.s-1)),0,1);
        const exit=clamp((sf-(m.s+m.a+m.r-6))/5,0,1);
        const weight=easeAction(enter)*(1-easeAction(exit));
        const smear=p.smear;
        if(weight<.999){p=kinMix(gait,p,weight);if(smear)p.smear=smear;}
        // Arm barrages can carry live footwork between strikes. Kicks and
        // full-body impulse launches retain their authored leg choreography.
        if(m.kinetic==='barrage'&&m.lvl!==2&&m.kind!=='low'&&gait.feet&&p.feet){
          const follow=.75*clamp((speed-2)/9,0,1)*weight;
          p.feet=Object.fromEntries(['nl','fl'].map(k=>[k,p.feet[k].map((v,i)=>v+(gait.feet[k][i]-v)*follow)]));
          p=kinSupport(p);
        }
      }
    }
    // A committed early strike visibly chambers while the legs keep running.
    if(f.char==='dummy'&&f.blitzPrepare&&f.state==='stand'&&FT.fighters.dummy.moves[f.blitzPrepare.move]?.kinetic){
      const m=FT.fighters.dummy.moves[f.blitzPrepare.move],q=f.blitzPrepare,wind=kineticCel({...f,move:q.move},m,Math.max(0,m.s-2)).pose;
      const travel=Math.max(1,Math.abs(f.vx||0)*FT.ProjectionFX.precisionTravel(f)),eta=Math.max(0,q.travelDir*(q.x-f.x)/travel),u=.28+.44*easeAction(1-clamp(eta/9,0,1));
      p={...p,na:p.na.map((v,i)=>v+(wind.na[i]-v)*u),fa:p.fa.map((v,i)=>v+(wind.fa[i]-v)*u),yaw:(p.yaw||0)+((wind.yaw||0)-(p.yaw||0))*u,lean:(p.lean||0)+((wind.lean||0)-(p.lean||0))*u*.35};
    }
    const transit=f.bgTransit,age=transit&&o.world?o.world.tick-transit.tick:99;
    const pending=f.bgRequest,prep=pending&&o.world?o.world.tick-pending.tick:-1;
    const walkN=pending&&prep>FT.DEPTH_REACH?(prep-FT.DEPTH_REACH)/Math.max(1,pending.until-pending.tick-FT.DEPTH_REACH):-1;
    if(f.state==='stand'&&(prep>=0&&prep<=FT.DEPTH_REACH||walkN>0||transit?.depth&&age>=0&&age<transit.duration)){
      // Reach: shoulders turn side-on to the door. Depth walk: the body keeps turning until the back is to the
      // camera as it steps into the aperture. Emerge: the same back-to-camera pose unwinds into the new room.
      let u,yaw;
      if(prep>=0&&prep<=FT.DEPTH_REACH){u=easeAction((prep+1)/FT.DEPTH_REACH);yaw=82;}
      else if(walkN>0){u=1;yaw=82-160*easeAction(walkN);}
      else{u=1-easeAction(age/transit.duration);yaw=-78;}
      // Preserve foot IK and the high-speed stride; only the upper body turns.
      const fast=Math.abs(f.vx||0)>12,weight=u*(fast?.22:1);
      const turn={...p,yaw,lean:7,na:f.carry||f.banner>=0?p.na:[22,54],fa:f.carry||f.banner>=0?p.fa:[-21,35],face:'focus'};
      p=kinMix(p,turn,weight*.85);
    }
    p = bodyMomentum(p,f,o,cel,a);
    p = traversalMomentum(p,f,o,cel,a);
    p = combatMomentum(p,f,cel,a);
    // Blend the outgoing action into the live locomotion pose, not a second
    // dash loop. Ground support is solved at each intermediate frame.
    if(f.state==='stand'&&f.grounded&&!f.carry&&!(f.banner>=0)&&!p.smear){
      const t=a.stateT??99,from=a.prevState;
      if(t<7&&from==='dash')p=actionMix(DASH_CONTACT,p,t/7,true);
      else if(t<5&&(from==='guard'||from==='gstun'||from==='dodge'))p=actionMix(a.guardLowWas?GUARD_LOW:GUARD_HIGH,p,t/5,true);
    }

    // Interruptible charge-completion acting. Preserve the feet and combat
    // state; the pull-hand IK remains untouched during the actual rip.
    const completion=a.watchFullAge??-1;
    if(f.char!=='dummy'&&f.grounded&&!f.carry&&!(f.banner>=0)&&Math.abs(f.vx||0)<.4&&completion>=0&&completion<1.05){
      const weight=easeAction(completion/.18)*(1-easeAction((completion-.54)/.51));
      if(f.state==='stand'&&(f.stopCharge||0)>=FT.fighters.canary.stop.frames){
        const q=v=>Math.round(v*2)/2;
        p.lean=q((p.lean||0)-9*weight);p.yaw=q((p.yaw||0)+12*weight);
        p.na=p.na.map((v,i)=>q(v+([23,115][i]-v)*weight*.72));
        p.fa=p.fa.map((v,i)=>q(v+([-28,65][i]-v)*weight*.58));
        p.headPitch=q(-11*weight);if(weight>.24)p.face='smirk';
      }else if(f.state==='stopwind'&&weight>.15){p.headPitch=-Math.round(7*weight);if(weight>.55)p.face='smirk';}
    }
    if(f.state === "climb") p = climbMotion(f,o,a);
    else if(a.climbNet) a.climbNet=null;
    if(f.char==='dummy'&&f.woodArt&&(f.woodArt.absorb>.001||f.woodArt.steer>.001||f.woodArt.force>.001)&&!f.carry&&f.banner<0&&!p.smear&&['stand','crouch','air','slide','land','woodexchange','hit','tumble','squat','recover'].includes(f.state)){
      const z=f.woodArt,impact=clamp(z.force||0,0,1),absorb=clamp((z.absorb||0)*.52+impact*.7,0,1),steer=clamp(z.steer||0,0,1),dir=f.face||1;
      const horizForce=clamp((z.x||0)*dir/16,-1,1),vertical=clamp((z.y||0)/16,-1,1),turn=clamp(z.turn||0,-1,1),lead=clamp((z.aim||0)/1.4,-1,1);
      const hit=['hit','tumble'].includes(f.state),weight=hit?.38:1;
      p={...p,lean:(p.lean||0)+weight*(-horizForce*22*absorb+turn*12*steer),yaw:(p.yaw||0)+lead*17*steer,headPitch:(p.headPitch||0)+vertical*14*absorb+lead*9*steer,neckPitch:(p.neckPitch||0)-lead*5*steer,woodShoulder:(p.woodShoulder||0)+turn*9*steer-horizForce*7*absorb,woodSpine:(p.woodSpine||0)-horizForce*3*absorb,woodHem:(p.woodHem||0)+turn*steer};
      if(p.na&&p.fa){const mix=weight*absorb*.60;
        if(p.limb3){p.limb3={...p.limb3};for(const [key,target] of [['na',[48+horizForce*18,85]],['fa',[-35,30]]]){const src=p.limb3[key];if(src){const dst=kinHand(...target);p.limb3[key]=src.map((v,i)=>v+(dst[i]-v)*mix);}}}
        p.na=p.na.map((v,i)=>v+([48+horizForce*18,85][i]-v)*mix);p.fa=p.fa.map((v,i)=>v+([-35,30][i]-v)*mix);
      }
      // Keep authored contacts; the rig's final contact solver resolves the small pelvis compression.
      if(f.grounded&&!hit&&p.feet){p.y=(p.y||0)-absorb*(.65+Math.max(0,vertical)*1.8+Math.abs(horizForce)*.6);p=kinSupport(p);}
    }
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
    // Janny's quiet wrist-flick: an upper-body overlay leaves the authored
    // running, jumping and sliding feet in motion. No combat state change.
    if(f.char==="janny"&&!f.carry&&!(f.banner>=0)&&["stand","air","dash","airdash","slide","land","crouch","squat"].includes(f.state)){
      const t=f.stickyToss,age=t?.age??99,pre=!t&&f.stickyMode===1&&f.stickyHeld>0;
      if(age<13||pre){
        const side=t?Math.sign(t.dx*(f.face||1))||1:1;
        const angle=t?Math.atan2(-t.dy,t.dx*(f.face||1))*180/Math.PI:0;
        const flick=[side>0?72+angle:-76,side>0?24:10],extended=[side>0?91+angle:-92,12],settle=[side>0?54+angle*.6:-35,65];
        const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*easeAction(clamp(t,0,1)));
        const keys=pre?[[-18,110],[18,112],.65]:age<=4?[blend(flick,extended,age/4),blend([12,112],[10,105],age/4),1]:[blend(extended,settle,(age-4)/8),blend([10,105],[5,93],(age-4)/8),Math.max(0,(13-age)/9)];
        const weight=keys[2],mixArm=(base,dest)=>base.map((v,i)=>Math.round((v+(clamp(dest[i],i?0:-175,i?145:175)-v)*weight)*2)/2);
        p.na=mixArm(p.na,keys[0]);p.fa=mixArm(p.fa,keys[1]);
        p.lean=(p.lean||0)-3*weight;p.headPitch=(p.headPitch||0)+3*weight;
      }
    }
    p=articulateHead(p,f,cel,a);
    if(f.char==='dummy'&&!f.carry&&!(f.banner>=0)){
      const run=!!p.woodAnkle,age=a.stateT??99,exit=a.woodExit;
      const enter=a.woodEnter;
      if(run&&enter&&age<5&&f.state==='stand'&&!p.smear&&enter.face===(f.face||1)){
        const old=enter.pose,dest=p,t=easeAction((age+1)/5),R=FT.CharReforged;
        const s0=R.skeleton(R.preparePose(old)),s1=R.skeleton(R.preparePose(dest)),mix=(x,y)=>x+(y-x)*t;
        p=motionMix(old,dest,t,false);p.ground=false;p.feet={};
        const reach=R.BONE.thigh+R.BONE.shin-.2;
        for(const n of ['nl','fl']){const x=mix(s0[n].f[0],s1[n].f[0]),y=Math.max(1.6,mix(s0[n].f[1],s1[n].f[1]));p.feet[n]=[x,y];p.y=Math.min(p.y,y+Math.sqrt(Math.max(1,reach*reach-(x-(p.x||0))**2)));}
        for(const k of ['headPitch','neckPitch','woodShoulder','woodSpine','woodHem'])p[k]=mix(old[k]||0,dest[k]||0);
        delete p.woodContacts;delete p.woodContactInfo;p.woodAnkle=Object.fromEntries(Object.entries(dest.woodAnkle).map(([k,v])=>[k,[v[0],v[1]*t]]));p.uprightHead=true;p.face=dest.face;
        delete p.slideGround;delete p.flat;delete p.fit;delete p.limb3;delete p.reach;
      }
      // Only blend presentation before contact; preserve hit/throw poses and
      // slide floor clearance. Run-to-slide blends torso/arms lightly, not feet.
      const limit=f.state==='air'?5:f.state==='squat'?3:f.state==='slide'?3:f.state==='attack'&&cel.phase==='anticipation'&&FT.fighters.dummy.moves[f.move]?Math.min(3,FT.fighters.dummy.moves[f.move].s):0;
      if(!run&&exit&&limit>0&&age<limit&&!p.smear&&exit.face===(f.face||1)){
        const t=easeAction((age+1)/limit),old=exit.pose,mix=(x,y)=>x+(y-x)*t;
        if(f.state==='slide'){
          // The slide already has a floor-constrained pose; only soften its
          // arm arrival, preserving the clearance silhouette from frame one.
          p.na=p.na.map((v,i)=>mix(old.na[i],v));p.fa=p.fa.map((v,i)=>mix(old.fa[i],v));
        }else{
          const dest=p; p=motionMix(old,dest,t,!!f.grounded);
          for(const k of ['headPitch','neckPitch','woodShoulder','woodSpine','woodHem'])p[k]=mix(old[k]||0,dest[k]||0);
          delete p.woodAnkle;delete p.woodContacts;delete p.woodContactInfo;p.uprightHead=true;p.face=dest.face;
        }
      }
      if(run&&a.gaitPhysics)a.woodLast={pose:p,face:f.face||1};
      else if(!limit||age>=limit)a.woodLast=null;
      if(!run&&!p.smear&&!p.fit&&!p.flat&&['slide','air','land','squat','attack'].includes(f.state))a.woodPrior={pose:p,face:f.face||1};
      else if(f.state!=='stand')a.woodPrior=null;
    }
    return p;
  }
  // Pose-specific visual seating: retain the approved pre-1.12.7 ready/guard
  // silhouette. Acting-ready and acting-breathe retain the lowered anchor.
  // These are presentation metadata only, not bone lengths or collision data.
  for (const name of ["ready","breathe","guard"]) P[name].headSeat=0;
  // Coverage manifest: every fighter state and move id that has authored cels.
  const STATES = ["stand", "squat", "crouch", "land", "air", "dash", "airdash", "dodge", "adodge", "recover", "guard", "gstun", "parried", "clash", "hit", "tumble", "down", "ko", "dead", "getup", "escape", "grab", "hold", "grabbed", "carried", "climb", "door", "led", "toss", "counter", "stopcast", "stopwind", "lasso", "netted","attack","slide","vault","wallslide","ledge","mantle","landroll","woodexchange","wooddrift","woodboard","woodscooter","woodbrace","woodlaunch","woodcounter","woodreturn","cushionplant","cushionpop","taunt"];
  // Approved pose library. All eleven poses are eligible at either boundary.
  const timePoses = [{"y":18.4,"lean":-16,"yaw":73,"nl":[10,-18],"fl":[-8,-12],"na":[65,65],"fa":[-30,110],"face":"smirk","headPitch":-12,"neckPitch":7,"name":"A · The Usurper","source":"Diego","desc":"Watch beside the temple, weight on the planted leg, free hand on hip.","limb3":{"nl":[34.298363857765544,30.492933337388138,19.557389332749285,152.1917377825766],"na":[125.96970407419504,58.99951467162638,130.068607318838,-66.70079879074937],"fl":[24.307457796703154,-63.81864270344504,31.010672705688307,-154.71234644352919],"fa":[52.494202241483684,-92.09174093564296,53.24240116406221,46.4200426376088]},"tail":[-0.45,0.35],"heroHead":"head/smile/front","heroHands":{"na":"open/quarter-right","fa":"fist/front"},"heroBaseYaw":73,"heroSway":11,"ground":false},{"y":16.3,"lean":23,"yaw":108,"nl":[10,-18],"fl":[-8,-12],"na":[65,65],"fa":[-30,110],"face":"smirk","headPitch":-8,"neckPitch":-9,"name":"B · Your Move","source":"Diego","desc":"Deep forward lunge with a straight, foreshortened accusation and a guarded watch.","limb3":{"nl":[55.036752176214556,18.976218662110284,13.013370241407268,66.94696907718695],"na":[35.121694172381964,148.07247021805279,128.46356455891316,15.119964078851543],"fl":[18.74157939433092,-78.83446600481778,53.10208955782238,-177.69597743655868],"fa":[68.50560990006149,-3.438877778816736,136.3558111962515,25.91964025759814]},"heroHead":"head/determined/front","heroHands":{"na":"fist/front","fa":"point/front"},"heroBaseYaw":108,"heroSway":-9,"ground":false},{"y":17,"lean":-12,"yaw":90,"nl":[10,-18],"fl":[-8,-12],"na":[65,65],"fa":[-30,110],"face":"smirk","headPitch":-10,"neckPitch":3,"name":"C · The World Is Mine","source":"DIO","desc":"Open chest, staggered arm heights, grounded broad stance.","limb3":{"nl":[41.89293682728438,46.40721533729873,28.758098241015084,121.29340146926548],"na":[97.09652529898833,75.06252790340932,125.00191538742476,72.63344483735091],"fl":[36.67546196249207,-57.499523165647936,35.01307655430179,-141.21333012428036],"fa":[68.6108401199456,-75.45593101237505,134.2588102214353,-57.48621121218642]},"tail":[-0.55,0.45],"heroHead":"head/smile/front","heroHands":{"na":"open/quarter-right","fa":"open/quarter-left"},"heroBaseYaw":90,"heroSway":-6,"ground":false},{"y":16.1,"lean":18,"yaw":61,"nl":[10,-18],"fl":[-8,-12],"na":[65,65],"fa":[-30,110],"face":"focus","headPitch":13,"neckPitch":-9,"name":"D · Not Even Close","source":"Jotaro","desc":"Braced forward wrist, brow gesture and staggered fighting stance.","limb3":{"nl":[55.73093788405514,22.199687485911515,15.584370356102417,107.5326882674854],"na":[55.35151673116232,51.71457339684044,113.48058409742849,-16.825024868944144],"fl":[17.292425669904496,-62.754594180699996,55.144013065527865,178.45220862136642],"fa":[137.81738037940355,-80.83779897199881,116.66084596944576,86.9462103539844]},"heroHead":"head/determined/front","heroHands":{"na":"point/front","fa":"grip/quarter-left"},"heroBaseYaw":61,"heroSway":-12,"ground":false},{"y":18,"lean":-12,"yaw":117,"nl":[10,-18],"fl":[-8,-12],"na":[65,65],"fa":[-30,110],"face":"smirk","headPitch":8,"neckPitch":4,"name":"E · Checkmate","source":"Giorno","desc":"Collar-framing wrist, quiet extended fingers and a counterbalanced hip line.","limb3":{"nl":[38.75904106053952,18.06757491509763,18.821176800288953,175.21857917814384],"na":[73.00560560684768,-1.7238141953913808,122.34601767604453,-96.61268731490074],"fl":[23.18382657373817,-42.039266136939325,36.18942699339473,-173.90526558709294],"fa":[52.15655502574961,-90.93242312491003,31.62580172163444,-30.41806255144623]},"heroHead":"head/soft/front","heroHands":{"na":"open/quarter-right","fa":"open/quarter-left"},"heroBaseYaw":117,"heroSway":15,"ground":false},{"y":16.4,"lean":-10,"yaw":71,"nl":[10,-18],"fl":[-8,-12],"na":[65,65],"fa":[-30,110],"face":"smirk","headPitch":8,"neckPitch":4,"name":"F · You Fell for It","source":"Joseph","desc":"Hand swept above her head, opposite arm thrown wide, uneven lunging base.","limb3":{"nl":[49.90394325254462,33.257379350652386,23.960767247073175,98.60012945866302],"na":[165.7214529338649,23.702683076515466,132.78815153659903,-76.06747976510978],"fl":[27.58747036083374,-76.52749956133404,47.81010986138211,-165.84254994680825],"fa":[56.82359582030173,-76.9625819079872,71.2384605182184,-62.30404021388482]},"tail":[-0.45,0.4],"heroHead":"head/smile/front","heroHands":{"na":"open/quarter-right","fa":"open/quarter-left"},"heroBaseYaw":71,"heroSway":15,"ground":false},{"y":12.4,"lean":24,"yaw":100,"nl":[10,-18],"fl":[-8,-12],"na":[65,65],"fa":[-30,110],"face":"smirk","headPitch":6,"neckPitch":-5,"name":"G · The Last Second","source":"Diego","desc":"Coiled low stance with knees tracking forward and clear, separated arm shapes.","limb3":{"nl":[70.42065795998572,26.35866098797752,36.70435513504923,113.01680717060421],"na":[65.24021804272503,65.50657418215162,131.0465933836605,-19.189749781711317],"fl":[51.52800298993351,-52.56710432054199,59.021924487269594,-161.4290028190239],"fa":[125.08648070815298,-79.11382225123378,131.7070258644721,74.24558265828125]},"heroHead":"head/determined/front","heroHands":{"na":"brace/front","fa":"open/quarter-left"},"heroBaseYaw":100,"heroSway":-7,"ground":false},{"y":17.6,"lean":-11,"yaw":83,"nl":[10,-18],"fl":[-8,-12],"na":[65,65],"fa":[-30,110],"face":"smirk","headPitch":-13,"neckPitch":7,"name":"H · Curtain Call","source":"JoJo ensemble","desc":"High watch salute, low open hand, crossed feet staggered in depth.","limb3":{"nl":[41.602781861476025,-3.568000570077688,20.53719073267268,-131.20395771542488],"na":[119.34259595169662,79.2266867184546,157.80441507846675,11.641183507759008],"fl":[13.511980853364088,50.628335593934175,44.61114581637399,156.2775576455064],"fa":[41.99471518019949,-108.97727792800514,111.6635754642668,-42.77088206558975]},"tail":[-0.35,0.55],"heroHead":"head/smile/front","heroHands":{"na":"open/front","fa":"open/quarter-left"},"heroBaseYaw":83,"heroSway":-12,"ground":false},{"y":18.3,"lean":-10,"yaw":93,"nl":[10,-18],"fl":[-8,-12],"na":[65,65],"fa":[-30,110],"face":"smirk","headPitch":-9,"neckPitch":5,"name":"I · Time Moves Again","source":"Giorno","desc":"A relaxed, imperious release: watch held across her chest and an open hand dismissing the world.","limb3":{"nl":[35.449538995486044,29.07697323591215,19.39215948154731,153.19820936461142],"na":[61.3175356914991,7.567298305537165,135.34023288421784,-91.69353788672439],"fl":[22.921254066416118,-57.53567965250449,33.19064128143897,-163.4857267378018],"fa":[58.59089958503844,-101.06016720957403,88.50786566849575,-53.206918762614315]},"heroHead":"head/smile/front","heroHands":{"na":"fist/quarter-right","fa":"open/front"},"heroBaseYaw":93,"heroSway":8,"ground":false},{"y":16.6,"lean":17,"yaw":110,"nl":[10,-18],"fl":[-8,-12],"na":[65,65],"fa":[-30,110],"face":"smirk","headPitch":3,"neckPitch":-6,"name":"II · Too Late","source":"Diego","desc":"A sharp dismissive point toward the viewer, with the watch drawn close.","limb3":{"nl":[53.093326140308555,20.348705211753018,11.920817583864185,93.5726537225021],"na":[26.93091179896431,167.58046427549914,141.7305004481675,27.3020158510704],"fl":[20.605768024303856,-67.87982925574332,49.989853545441626,-176.03848941744752],"fa":[75.51268794908106,-4.200208303805694,138.5068596335649,37.571267846856955]},"heroHead":"head/smile/front","heroHands":{"na":"grip/front","fa":"point/front"},"heroBaseYaw":110,"heroSway":-7,"ground":false},{"y":17.8,"lean":-8,"yaw":79,"nl":[10,-18],"fl":[-8,-12],"na":[65,65],"fa":[-30,110],"face":"smirk","headPitch":-8,"neckPitch":5,"name":"III · Curtain Down","source":"JoJo ensemble","desc":"A theatrical lowering of the watch, with a broad, open-handed flourish.","limb3":{"nl":[40.86458784882121,15.321891893297646,18.37654200465969,-179.1884601516362],"na":[60.885854690338896,108.37529818066433,61.56874596925072,18.11222878936033],"fl":[21.16017169307257,-54.78662265093028,39.404095227921935,-172.39349185384913],"fa":[95.36028644081303,-80.90805290230519,158.04077812734414,11.049054824753558]},"tail":[-0.35,0.55],"heroHead":"head/soft/front","heroHands":{"na":"open/quarter-right","fa":"open/quarter-left"},"heroBaseYaw":79,"heroSway":-10,"ground":false}];
  function timePoseFrame(f,o={}){
    const w=o.world,p=f.timePose;if(f.char!=='canary'||!w||!p||f.state==='ko'||f.state==='dead')return null;
    let i=-1,phase='';
    if(p.end>=0&&p.room===f.room&&w.tick-p.end<FT.TemporalCue.resumeFrames&&(w.roomResuming(f.room)||f.frozen)){
      // Hit-ended time stops preserve the real contact cel (including guard/projectile contacts).
      if(p.endReason==='hit'||p.endReason==='ko'||p.endReason==='left')return null;
      i=p.resume;phase='resume';
    }
    else if(f.state==='stopcast'&&p.start<0&&(f.sf||0)>=FT.fighters.canary.stop.startup-2){i=p.entry;phase='entry';}
    else if(p.start>=0&&p.end<0&&w.stops.some(s=>s.owner===f.id&&s.kind==='full'&&s.start===p.start)&&(o.heroFreezeIds?.includes(f.id)||w.roomEntering?.(f.room)||w.tick-p.start<=1)){i=p.entry;phase='entry';}
    if(!timePoses[i])return null;
    const pose={...timePoses[i],limb3:{...timePoses[i].limb3},watch:true,faceOverride:1};
    if(!f.grounded){pose.ground=false;pose.y=22;pose.limb3.nl=[56,55,20,135];pose.limb3.fl=[28,-65,38,-100];}
    return {pose,index:i,phase};
  }
  FT.TimePoses={library:timePoses,frame:timePoseFrame};
  /* Creator Engine (editable poses): the shared attack specs (A + PURSUIT) that Janny uses for every attack and
     Harrison for a few, as named keys: anim.attack.<spec>.<a0..|sm|hit|ft0..>.<field>. Each key becomes its own copy
     (some keys shared limb arrays); the smear keeps pointing at the last wind-up key's limb, as authored. Same output. */
  const ATTACK_KEYS={};
  for(const [name,spec] of [...Object.entries(A),...Object.entries(PURSUIT)]){
    const last=spec.a.length-1,limb=spec.sm?.smear?.[0],linked=limb&&spec.sm.smear[1]===spec.a[last][0][limb];
    const v={};
    spec.a.forEach((k,i)=>{k[0]=structuredClone(k[0]);v["a"+i]=k[0];});
    spec.sm=structuredClone(spec.sm);if(linked)spec.sm.smear[1]=spec.a[last][0][limb];v.sm=spec.sm;
    spec.hit=structuredClone(spec.hit);v.hit=spec.hit;
    spec.ft.forEach((k,i)=>{k[0]=structuredClone(k[0]);v["ft"+i]=k[0];});
    ATTACK_KEYS[name]=v;
  }
  /* Key timing: anim.attackTime.<spec>.<a0..|ft0..> = relative length of a wind-up / follow-through key. The wind-up
     keys share the startup frames in proportion (a key starts after the lengths of the keys before it); the
     follow-through keys share the frames after the active window the same way. */
  const ATTACK_TIMES={};
  for(const [name,spec] of [...Object.entries(A),...Object.entries(PURSUIT)]){const o={};
    spec.a.forEach((k,i)=>Object.defineProperty(o,"a"+i,{enumerable:true,get:()=>k[1],set:v=>{k[1]=Math.max(.05,v);}}));
    spec.ft.forEach((k,i)=>Object.defineProperty(o,"ft"+i,{enumerable:true,get:()=>k[1],set:v=>{k[1]=Math.max(.05,v);}}));
    ATTACK_TIMES[name]=o;}
  const attackSpecName=(id,m)=>PURSUIT[id]?id:m&&A[DIRECTIONAL_ACTING[id]||m.anim]?DIRECTIONAL_ACTING[id]||m.anim:null;
  /* Exact frame of each attack-spec key (mirrors flowAttackCel's anchors); null = hidden by a later key on the same frame. */
  function attackKeyFrames(name,m){
    const spec=A[name]||PURSUIT[name];if(!spec||!m)return {};
    const end=m.s+m.a+m.r,release=m.s-1,last=m.s+m.a-1,at=[];const push=(t,k)=>{if(at.length&&at.at(-1).t===t)at.pop();at.push({t,k});};
    const total=spec.a.reduce((n,k)=>n+k[1],0);let acc=0;
    spec.a.forEach(([,w],i)=>{push(Math.min(Math.max(0,release-1),Math.round(acc/total*Math.max(0,release))),"a"+i);acc+=w;});
    push(release,"sm");push(m.s,"hit");if(last>m.s)push(last,"");
    const rt=spec.ft.reduce((n,k)=>n+k[1],0);let el=0;
    spec.ft.forEach(([,w],i)=>{el+=w;push(Math.min(end-1,Math.max(last+1,Math.round(last+(end-1-last)*el/rt))),"ft"+i);});
    const out={};for(const k of Object.keys(ATTACK_KEYS[name]))out[k]=null;for(const a of at)if(a.k)out[a.k]=a.t;return out;
  }
  // Per-move structural layer for native shared and kinetic attacks. It keeps the shared pose
  // sets intact: an insertion or omission is local to this character/move, not all users of a style.
  // Contact, release and stance endpoints stay native. Only altered anticipation/recovery intervals
  // are interpolated; default attacks follow precisely the original renderer path.
  const ACTION_EXTRA=Object.create(null),ACTION_ORIGINAL=Object.create(null);
  const actionSupported=(ch,id)=>{const m=FT.fighters[ch]?.moves?.[id];return (ch==='dummy'||ch==='janny')&&Array.isArray(m?.hit)&&!!(ch==='dummy'&&m.kinetic||attackSpecName(id,m));};
  function actionBounds(ch,id,m=FT.fighters[ch]?.moves?.[id]){
    if(!m)return {};
    const barrage=ch==='dummy'&&m.kinetic==='barrage',hit=barrage?m.hit[0].f0:m.s,last=barrage?m.hit.at(-1).f1:m.s+m.a-1;
    return {w:[0,Math.max(0,hit-1)],r:[last,m.s+m.a+m.r-1]};
  }
  function actionNativeKeys(ch,id,m=FT.fighters[ch]?.moves?.[id]){
    if(!actionSupported(ch,id))return [];
    let frames;
    if(ch==='dummy'&&m.kinetic){
      const st=harrisonStyle(id,m),b=m.kinetic==='barrage',TM=HARRISON_TIMING[st.family][st.style][b?'barrage':'single'];
      if(b){const h=m.hit,last=h.at(-1);frames=[h[0].f0*TM.load,h[0].f0*TM.chamber,h[0].f0,Math.min(last.f0+2,last.f1),last.f1+1+TM.recovery*Math.max(0,m.r-1)];}
      else frames=[m.s*TM.load,m.s*TM.chamber,m.s,m.s+Math.max(0,m.a-1),m.s+m.a+TM.recovery*Math.max(0,m.r-1)];
    }else frames=attackKeyFrames(attackSpecName(id,m),m);
    const bounds=actionBounds(ch,id,m);
    return Object.entries(frames).map(([id,t])=>({id,t,region:t===null?null:Object.keys(bounds).find(k=>t>bounds[k][0]+1e-6&&t<bounds[k][1]-1e-6)||null}));
  }
  function actionMap(root,ch,id,create=false){
    if(create){if(!root[ch])root[ch]=Object.create(null);if(!root[ch][id])root[ch][id]=Object.create(null);}
    return root[ch]?.[id];
  }
  function ensureActionExtra(ch,id,key){
    if(!actionSupported(ch,id)||!/^([wr])(0|[1-9]\d*)$/.test(key)||!Number.isSafeInteger(Number(key.slice(1))))return null;
    const slots=actionMap(ACTION_EXTRA,ch,id,true);if(slots[key])return slots[key];
    let fraction=.5,enabled=0,bias=1;
    const p={y:18,x:0,lean:0,yaw:0,headPitch:0,na:[0,0],fa:[0,0],nl:[0,0],fl:[0,0],feet:{nl:[0,1.6],fl:[0,1.6]}};
    const slot=slots[key]={created:0,pose:p};
    Object.defineProperties(slot,{enabled:{enumerable:true,get:()=>enabled,set:v=>enabled=v>=.5?1:0},fraction:{enumerable:true,get:()=>fraction,set:v=>fraction=clamp(v,.01,.99)},bias:{enumerable:true,get:()=>bias,set:v=>bias=clamp(v,.25,4)}});return slot;
  }
  function ensureActionOriginal(ch,id,key){
    if(!actionSupported(ch,id))return null;
    const m=FT.fighters[ch].moves[id];
    // Validate by authored identity rather than current position, so a retime or collapsed
    // interval cannot make a previously saved omission path disappear.
    const spec=ch==='dummy'&&m.kinetic?null:attackSpecName(id,m);
    const keys=spec?Object.keys(ATTACK_KEYS[spec]):[];
    if(spec?(!keys.includes(key)||key==='a0'||key==='sm'||key==='hit'||key===keys.at(-1)):!['0','1','4'].includes(key))return null;
    const slots=actionMap(ACTION_ORIGINAL,ch,id,true);if(slots[key])return slots[key];
    let enabled=1;const slot=slots[key]={};Object.defineProperty(slot,'enabled',{enumerable:true,get:()=>enabled,set:v=>enabled=v>=.5?1:0});return slot;
  }
  function actionEntries(ch,id,includeHidden=false){
    const original=actionNativeKeys(ch,id),slots=actionMap(ACTION_EXTRA,ch,id)||{},hidden=actionMap(ACTION_ORIGINAL,ch,id)||{},bounds=actionBounds(ch,id);
    const entries=original.map(e=>({...e,hidden:!!(e.region&&hidden[e.id]?.enabled===0)}));
    for(const region of ['w','r']){
      const [start,end]=bounds[region];if(end-start<=.001)continue;
      const added=Object.entries(slots).filter(([key,s])=>key[0]===region&&s.enabled).sort((a,b)=>a[1].fraction-b[1].fraction||a[0].localeCompare(b[0]));
      // Allocate distinct fractions without moving protected anchors. Prefer the requested position.
      const reserved=entries.filter(e=>e.region===region&&!e.hidden&&e.t!==null).map(e=>e.t);
      const epsilon=Math.min(.0001,(end-start)*.005/(added.length+1));
      for(const [key,slot] of added){let t=start+(end-start)*slot.fraction;while(reserved.some(v=>Math.abs(v-t)<epsilon/2))t+=epsilon; if(t>=end)t=end-epsilon;reserved.push(t);entries.push({id:key,t,region,extra:true});}
    }
    const out=entries.filter(e=>includeHidden||!e.hidden);
    if(out.some(e=>e.extra))out.sort((a,b)=>(a.t??Infinity)-(b.t??Infinity));
    return out;
  }
  function actionValues(p,needFeet=true){
    const out={};for(const k of ['y','x','lean','yaw','headPitch'])out[k]=Number.isFinite(p[k])?p[k]:0;
    for(const k of ['na','fa','nl','fl'])out[k]=(p[k]||[0,0]).slice(0,2);
    out.feet={};if(!needFeet)return out;let sk;
    for(const k of ['nl','fl']){if(p.feet?.[k])out.feet[k]=p.feet[k].slice(0,2);else{if(!sk&&FT.CharReforged)sk=FT.CharReforged.skeleton(FT.CharReforged.preparePose(p));out.feet[k]=sk?sk[k].f.slice(0,2):[0,1.6];}}
    return out;
  }
  function actionSample(ch,id,t){
    const m=FT.fighters[ch]?.moves?.[id];if(!actionSupported(ch,id))return null;
    return actionValues(nativeCelFor({char:ch,move:id,state:'attack',sf:t,grounded:!m.air,face:1,vx:0,vy:0,poseVX:0,chain:[],visualAttackContact:true,hitAny:true,hitIds:[]},{}).pose);
  }
  function applyActionStructure(f,o,cel){
    const ch=f.char,id=f.move,slots=actionMap(ACTION_EXTRA,ch,id),hidden=actionMap(ACTION_ORIGINAL,ch,id);
    if(!slots&&!hidden||f.chain?.some(k=>k.startsWith('throw'))||cel.phase==='throw'||cel.name?.startsWith('blitz '))return cel;
    if(!Object.values(slots||{}).some(s=>s.enabled)&&!Object.values(hidden||{}).some(s=>!s.enabled))return cel;
    const t=f.sf||0,bounds=actionBounds(ch,id),region=Object.keys(bounds).find(k=>t>bounds[k][0]&&t<bounds[k][1]);
    if(!region)return cel;
    const entries=actionEntries(ch,id,true).filter(e=>e.region===region),[lo,hi]=bounds[region],keys=[{t:lo},...entries.filter(e=>!e.hidden),{t:hi}].sort((a,b)=>a.t-b.t);
    let i=0;while(i+1<keys.length-1&&keys[i+1].t<=t)i++;
    const a=keys[i],b=keys[i+1];if(!a.extra&&!b.extra&&!entries.some(e=>e.hidden&&e.t>a.t&&e.t<b.t))return cel;
    const sample=e=>e.extra?slots[e.id].pose:actionValues(nativeCelFor({...f,sf:e.t},o).pose,!!cel.pose.feet);
    const A=sample(a),B=sample(b),u=clamp((t-a.t)/Math.max(.000001,b.t-a.t),0,1),bias=b.extra?slots[b.id].bias:1;
    const v=Math.pow(u*u*(3-2*u),bias),mix=(x,y)=>x+(y-x)*v;
    const p={...cel.pose};for(const k of ['y','x','lean','yaw','headPitch'])p[k]=mix(A[k],B[k]);
    if(p.limb3)p.limb3={...p.limb3};
    for(const k of ['na','fa','nl','fl']){const old=p[k]||[0,0];p[k]=A[k].map((x,j)=>mix(x,B[k][j]));if(p.limb3?.[k]){const a=p.limb3[k].slice(),d0=p[k][0]-old[0],d1=p[k][1]-old[1];a[0]+=d0;a[2]+=d0+d1;p.limb3[k]=a;}}
    // Only replace IK targets that the native pose actually pins, so air/ground semantics stay intact.
    if(p.feet){p.feet={...p.feet};for(const k of Object.keys(p.feet))if(A.feet[k]&&B.feet[k])p.feet[k]=A.feet[k].map((x,j)=>mix(x,B.feet[k][j]));}
    return {...cel,pose:p};
  }
  function celFor(f,o){const cel=nativeCelFor(f,o);return f.state==='attack'&&(f.char==='dummy'||f.char==='janny')&&cel?applyActionStructure(f,o||{},cel):cel;}
  /* Drop cached attack frames after a pose edit (the editor calls this through FT.Tuning). */
  /* Creator Engine (Actions tab): the shared pose library every fighter's non-attack animation is built from —
     stances, reactions, throws and grabs (P), special-move poses (SP), movement and traversal (M), the eight-frame
     locomotion cycles and the crawl / vent poses. Editable as anim.lib.<group>.<name|frame>.<field>[.<j>]. Pose objects
     keep their identity (every place that uses one by reference follows an edit); limb arrays that two different library
     poses happened to share are split so an edit changes one pose. Same values, same output. */
  const POSE_LIBRARY={P,SP,M,RUN_CYCLE,WALK_CYCLE,JOG_CYCLE,SPRINT_DRIVE,CARRY_RUN_CYCLE,CLIMB_CYCLE,CRAWL_CYCLE,SHUFFLE_CYCLE,REV_CYCLE,
    vent:{CRAWL_REST,VENT_REACH_POSE,VENT_HOIST_POSE,VENT_HANG_POSE}};
  {const seen=new Set(),owners=new Set();
    for(const grp of Object.values(POSE_LIBRARY))for(const p of Object.values(grp)){if(!p||typeof p!=="object"||owners.has(p))continue;owners.add(p);
      for(const [k,v] of Object.entries(p))if(v&&typeof v==="object"){if(seen.has(v))p[k]=structuredClone(v);else seen.add(v);}}}
  let previewPose=null;
  const setPreview=(f,get)=>{previewPose=f&&get?{f,id:f.id,get}:null;};   // renderers may draw a copy of the fighter, so match by id too
  function flushPoseCaches(){activeTrackCache.clear();attackFlowCache=new WeakMap();bullyFrameCache=new WeakMap();ribbonCache={1:Object.create(null),"-1":Object.create(null)};}
  FT.CanaryAnim = { POSE_LIBRARY, setPreview, ACTION_EXTRA, ACTION_ORIGINAL, ensureActionExtra, ensureActionOriginal, actionBounds, actionEntries, actionNativeKeys, actionSample, recoveryKey, RECOVERY_KEYS, CANARY_EASE, CANARY_EXTRA, CANARY_ORIGINAL, ensureCanaryExtra, canaryKeyIds, canaryEntries, HARRISON_TIMING, CANARY_TIMES, ATTACK_TIMES, CANARY_KEYS, CANARY_SHARED, canaryKeyFrames, canaryKeyTimes, ATTACK_KEYS, attackSpecName, attackKeyFrames, flushPoseCaches, WOOD_PROFILES, HARRISON_KEYS, harrisonStyle, attackRibbon, woodBeatEnvelope, expressiveCel, expressiveProfile, expressiveTime, expressiveProfiles, articulateHead, pose, celFor, attackCel:flowAttackCel, P, SP, A, M, PURSUIT, RUN_CYCLE, CARRY_RUN_CYCLE, SPRINT_DRIVE, WALK_CYCLE, CLIMB_CYCLE, JOG_CYCLE, REV_CYCLE, SHUFFLE_CYCLE, CRAWL_CYCLE, CRAWL_REST, crawlPose, CRAWL_LEN, VENT_REACH_POSE, VENT_HOIST_POSE, VENT_HANG_POSE, strideFor, CYCLE_LEN, STATES, K };
  // World distance between foot contacts for the gait currently drawn (0 when no gait plays).
  function stepLength(f, a) {
    const sp = Math.abs(f.vx || 0), run = (FT.fighters.canary.run || 6);
    if (f.state === "crawl") return sp > 0.6 ? CRAWL_LEN / 2 : 0;   // diagonal-pair contacts twice per cycle
    if (f.state === "stopwind") return sp > 0.4 ? CYCLE_LEN.rev / 2 : 0;
    if (f.state !== "stand" || sp <= 0.6 || a.phase === "brake" || sp>0 && f.face && Math.sign(f.vx)!==f.face || a.recoverT>0) return 0;
    // Harrison's retained momentum is not a new running footfall. Brake,
    // coast, drift and settle must not emit the high-speed contact sample.
    if (f.char==='dummy' && a.phase==='coast') return 0;
    if (a.phase==='coast' && sp<1.6 || a.landPower>4 && a.landT<(a.landPower>10?5:3)) return 0;
    if (f.carry && FT.Carry && FT.Carry.STANCE && f.carry.type === "fighter") return CYCLE_LEN.shuffle / 2;
    const loaded = !!f.carry || f.banner >= 0;
    if (!loaded && (a.gaitPhysics?.walk > 0 || a.gaitPhysics?.sprint > 0 || a.gaitPhysics?.woodRun > 0)) return a.gaitPhysics.length / 2;
    return sp / run < 0.62 ? CYCLE_LEN[loaded?"carryjog":"jog"] / 2 : CYCLE_LEN[loaded?"carryrun":"run"] / 2;
  }
  if (FT.AnimCore) FT.AnimCore.register("canary", { pose, celFor, stepLength, states: STATES, moves: A, pursuit: PURSUIT, cycles: { run: RUN_CYCLE, sprint: SPRINT_DRIVE, jog: JOG_CYCLE, walk: WALK_CYCLE, rev: REV_CYCLE, shuffle: SHUFFLE_CYCLE, climb: CLIMB_CYCLE }, poses: Object.assign({}, P, SP, M) });
})(globalThis);
