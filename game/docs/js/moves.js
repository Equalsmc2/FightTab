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
      hit: [hb(4, 6, 10, -54, 48, -30, { dmg: 3, hs: 13, bs: 9, kb: [2.6, 0] })] },
    "6L": { name: "Shin Kick", s: 6, a: 3, r: 11, lvl: 1, anim: "shin", guard: "low",
      hit: [hb(6, 8, 10, -31, 46, -5, { dmg: 4, hs: 14, bs: 10, kb: [3, 0], guard: "low" })] },
    "8L": { name: "Palm Up", s: 5, a: 4, r: 10, lvl: 1, anim: "palm",
      hit: [hb(5, 8, -6, -84, 27, -48, { dmg: 3, hs: 14, bs: 9, kb: [1, -4.5] })] },
    "2L": { name: "Low Poke", s: 5, a: 3, r: 9, lvl: 1, anim: "lowpoke", crouch: true,
      hit: [hb(5, 7, 8, -19, 49, 4, { dmg: 3, hs: 12, bs: 9, kb: [2.4, 0], guard: "low" })] },
    "5M": { name: "Elbow Step", s: 8, a: 4, r: 14, lvl: 2, anim: "elbow", motion: [[0, 8, 3.2]],
      hit: [hb(8, 11, 12, -60, 47, -30, { dmg: 6, hs: 17, bs: 12, kb: [4.2, -1] })] },
    "6M": { name: "Hop Knee", s: 15, a: 5, r: 14, lvl: 2, anim: "hopknee", motion: [[2, 14, 3.4]], hop: -3.6,
      hit: [hb(15, 19, 8, -36, 36, -9, { dmg: 7, hs: 18, bs: 12, kb: [4, -2.5], guard: "high" })] },
    "8M": { name: "Rising Elbow", s: 7, a: 5, r: 16, lvl: 2, anim: "riseelbow",
      hit: [hb(7, 11, -2, -74, 25, -44, { dmg: 6, hs: 19, bs: 12, kb: [1.4, -7.5] })] },
    "2M": { name: "Trip Sweep", s: 9, a: 4, r: 16, lvl: 2, anim: "sweep", crouch: true,
      hit: [hb(9, 12, 6, -18, 53, 4, { dmg: 6, hs: 22, bs: 13, kb: [2, -4.6], guard: "low", trip: true })] },
    "5H": { name: "Turning Kick", s: 12, a: 4, r: 20, lvl: 3, anim: "roundhouse",
      hit: [hb(12, 15, 9, -48, 46, -20, { dmg: 10, hs: 22, bs: 16, kb: [8.2, -2.6], wallbounce: true })] },
    "6H": { name: "Shoulder Charge", s: 13, a: 7, r: 22, lvl: 3, anim: "charge", motion: [[8, 20, 7.4]],
      hit: [hb(13, 19, 6, -62, 43, -18, { dmg: 11, hs: 24, bs: 16, kb: [11.5, -1.4], wallbounce: true, slam: true })] },
    "8H": { name: "Launcher", s: 10, a: 5, r: 22, lvl: 3, anim: "launcher", jumpCancel: true, motion: [[1, 10, 2.2]],
      hit: [hb(10, 14, -8, -90, 28, -42, { dmg: 9, hs: 32, bs: 16, kb: [0.8, -15.5], launch: true })] },
    "2H": { name: "Floor Slide", s: 10, a: 10, r: 18, lvl: 3, anim: "slide", crouch: true, motion: [[8, 20, 8.5]],
      hit: [hb(10, 19, 4, -20, 56, 4, { dmg: 9, hs: 24, bs: 15, kb: [5, -3.6], guard: "low", knockdown: true })] },
    // ---------------- air normals ----------------
    "jL": { name: "Air Knee", s: 4, a: 6, r: 8, lvl: 1, air: true, land: 5, anim: "airknee",
      hit: [hb(4, 9, 4, -46, 37, -14, { dmg: 3, hs: 14, bs: 9, kb: [2.6, -1.6] })] },
    "j8L": { name: "Flip Tap", s: 5, a: 4, r: 10, lvl: 1, air: true, land: 5, anim: "airup",
      hit: [hb(5, 8, -6, -76, 27, -37, { dmg: 3, hs: 14, bs: 9, kb: [1, -4.6] })] },
    "j2L": { name: "Toe Stomp", s: 6, a: 4, r: 10, lvl: 1, air: true, land: 6, anim: "stomp",
      hit: [hb(6, 9, -8, -22, 25, 17, { dmg: 4, hs: 14, bs: 10, kb: [1, 3.6], guard: "high" })] },
    "jM": { name: "Air Kick", s: 7, a: 5, r: 12, lvl: 2, air: true, land: 8, anim: "airkick",
      hit: [hb(7, 11, 10, -40, 50, -13, { dmg: 6, hs: 18, bs: 12, kb: [5, -2.2] })] },
    "j8M": { name: "Scissor Flip", s: 7, a: 6, r: 14, lvl: 2, air: true, land: 8, anim: "airup",
      hit: [hb(7, 12, -6, -76, 27, -37, { dmg: 6, hs: 18, bs: 12, kb: [1.6, -8.2] })] },
    "j2M": { name: "Dive Kick", s: 8, a: 14, r: 10, lvl: 2, air: true, land: 10, anim: "divekick", dive: [5.5, 8.5],
      hit: [hb(8, 21, 2, -20, 38, 14, { dmg: 6, hs: 17, bs: 12, kb: [4, -3.2], guard: "high" })] },
    "jH": { name: "Air Roundhouse", s: 10, a: 5, r: 18, lvl: 3, air: true, land: 12, anim: "airround",
      hit: [hb(10, 14, 8, -43, 49, -15, { dmg: 9, hs: 22, bs: 15, kb: [8.4, -3], wallbounce: true, slam: true })] },
    "j8H": { name: "Overhead Flip", s: 9, a: 6, r: 18, lvl: 3, air: true, land: 12, anim: "airup",
      hit: [hb(9, 14, -6, -79, 29, -36, { dmg: 8, hs: 26, bs: 15, kb: [2, -11.5], launch: true })] },
    "j2H": { name: "Heel Drop", s: 13, a: 5, r: 20, lvl: 3, air: true, land: 14, anim: "heeldrop",
      hit: [hb(13, 17, -4, -28, 40, 13, { dmg: 10, hs: 26, bs: 16, kb: [1.6, 12.5], meteor: true, groundbounce: true, guard: "high" })] }
  };
  Object.assign(canaryMoves, {
    acL2: { name: "Cross", s: 4, a: 3, r: 9, lvl: 1, anim: "cross", autoOnly: true, hit: [hb(4, 6, 10, -54, 52, -29, { dmg: 2, hs: 15, bs: 10, kb: [1.5, 0] })] },
    acL3: { name: "Close Elbow", s: 5, a: 3, r: 10, lvl: 1, anim: "closeelbow", autoOnly: true, hit: [hb(5, 7, 8, -60, 46, -28, { dmg: 2, hs: 17, bs: 10, kb: [1.2, 0] })] },
    acL4: { name: "Snap Kick", s: 6, a: 4, r: 16, lvl: 1, anim: "snapkick", autoOnly: true, hit: [hb(6, 9, 8, -40, 49, -13, { dmg: 4, hs: 17, bs: 10, kb: [6, -2.2] })] },
    acM2: { name: "Driving Knee", s: 6, a: 4, r: 12, lvl: 2, anim: "driveknee", autoOnly: true, hit: [hb(6, 9, 8, -37, 41, -10, { dmg: 4, hs: 20, bs: 13, kb: [1.8, 0] })] },
    acM3: { name: "Rising Palm", s: 7, a: 4, r: 22, lvl: 2, anim: "risepalm", autoOnly: true, jumpCancel: true, motion: [[1, 7, 2.6]], hit: [hb(7, 10, 0, -88, 31, -40, { dmg: 6, hs: 28, bs: 13, kb: [1, -13], launch: true })] },
    acH2: { name: "Pivot Hook", s: 7, a: 4, r: 18, lvl: 3, anim: "pivothook", autoOnly: true, motion: [[1, 7, 4]], hit: [hb(7, 10, 2, -60, 58, -24, { dmg: 6, hs: 23, bs: 16, kb: [2.2, -1] })] },
    acH3: { name: "Thrust Kick", s: 9, a: 4, r: 24, lvl: 3, anim: "thrustkick", autoOnly: true, motion: [[1, 9, 4]], hit: [hb(9, 12, 6, -47, 47, -14, { dmg: 8, hs: 27, bs: 16, kb: [12, -2.6], wallbounce: true, slam: true })] },
    ajL2: { name: "Air Cross", s: 4, a: 4, r: 9, lvl: 1, anim: "aircross", autoOnly: true, air: true, land: 9, hit: [hb(4, 7, 4, -55, 53, -25, { dmg: 2, hs: 16, bs: 10, kb: [1.2, -1.4] })] },
    ajL3: { name: "Air Snap Kick", s: 5, a: 4, r: 12, lvl: 1, anim: "airsnap", autoOnly: true, air: true, land: 9, airLift: -8, motion: [[1, 5, 3.2]], hit: [hb(5, 8, 6, -68, 49, -20, { dmg: 4, hs: 18, bs: 10, kb: [5, -2] })] },
    ajM2: { name: "Air Elbow", s: 6, a: 4, r: 12, lvl: 2, anim: "airelbow", autoOnly: true, air: true, land: 9, airLift: -4.5, motion: [[1, 6, 2.8]], hit: [hb(6, 9, 4, -64, 48, -30, { dmg: 4, hs: 20, bs: 13, kb: [2, -2] })] },
    ajM3: { name: "Scissor Lift", s: 7, a: 4, r: 17, lvl: 2, anim: "scissorlift", autoOnly: true, air: true, land: 9, airLift: -4, motion: [[1, 7, 2.8]], hit: [hb(7, 10, -8, -72, 33, -23, { dmg: 5, hs: 22, bs: 13, kb: [2, -9], launch: true })] },
    ajH2: { name: "Aerial Backfist", s: 7, a: 4, r: 17, lvl: 3, anim: "airbackfist", autoOnly: true, air: true, land: 9, airLift: -6.5, motion: [[1, 7, 7.0]], hit: [hb(7, 10, 0, -56, 54, -24, { dmg: 6, hs: 23, bs: 16, kb: [2, -2] })] },
    ajH3: { name: "Axe Kick", s: 8, a: 5, r: 22, lvl: 3, anim: "axekick", autoOnly: true, air: true, land: 9, airLift: -5, motion: [[1, 8, 4]], hit: [hb(8, 12, -4, -26, 47, 16, { dmg: 7, hs: 25, bs: 16, kb: [3, 10], meteor: true, groundbounce: true })] },
  });
  const autoRoutes = { L: ["5L","acL2","acL3","acL4"], M: ["5M","acM2","acM3"], H: ["5H","acH2","acH3"], jL: ["jL","ajL2","ajL3"], jM: ["jM","ajM2","ajM3"], jH: ["jH","ajH2","ajH3"] };
  // Chain order: lower strength into higher strength on hit (or block), once each.
  const profile = {
    id: "canary", name: "Canary", hp: 100, w: 28, h: 72, crouchH: 48, mass: 15,
    run: 6.3, accel: 1.0, brake: 1.2, airMax: 5.2, airAccel: 0.46, gravity: 0.68, fall: 10.5, fastFall: 15,
    jump: -13.4, shortHop: -9.2, airJump: -12, airJumps: 1, jumpSquat: 3,
    dash: { frames: 14, speed: 9.6 }, airDash: { frames: 13, speed: 9.2 },
    dodge: { frames: 24, inv: [3, 16] },
    moves: canaryMoves, autoRoutes,
    specials: {
      // Down: counter stance. Window frames [s, s+w).
      counter: { s: 10, w: 12, r: 24, mini: 60 },
      // Side: LED scatter. Pieces spawn at frame s.
      led: { s: 9, r: 18, pieces: 6, dmg: 2, perTarget: 3, stunPieces: 2, life: [52, 60] },
      // Neutral: trombone toss with second-press slide extension.
      trombone: { s: 14, r: 16, vx: 6.4, vy: -5.8, dmg: 9, slideDmg: 11, recall: 360 },
      // Up: gym climbing net (legacy lasso pose timing retained for selectable art styles).
      net: { s: 6, r: 12, life: 270, mash: 8, trapMax: 150, hp: 2 },
      lasso: { s: 6, range: 250, speed: 24, reel: 12.5, maxReel: 44, whip: 3, r: 14 }
    },
    stop: { startup: 3, wind: 36, frames: 300, minCharge: 120, revRate: 1, revMove: 0.45, recharge: 0, minCancel: 15, refund: 0, personal: 6 }
  };

  const original = {run:6.3,accel:1,brake:1.2,airMax:5.2,airAccel:.46,gravity:.68,fall:10.5,
    fastFall:15,jump:-13.4,shortHop:-9.2,airJump:-12,jumpSquat:3,dash:{frames:14,speed:9.6},
    airDash:{frames:13,speed:9.2},legacy:true};
  const expressive = {...original,legacy:false,run:7.35,accel:.76,brake:.72,reverse:1.45,
    traction:.14,airMax:7.35,airAccel:.82,airBrake:.095,rise:.60,apex:.40,gravity:.79,
    fall:13.4,fastFall:17,jump:-13.8,shortHop:-8.7,airJump:-11.4,jumpSquat:2,
    dash:{frames:12,speed:12.4},airDash:{frames:11,speed:12.6},retention:.86,climbSpeed:3.9,
    wallSpeed:2.5,wallKick:8.4,vaultHeight:60,airJumps:1,airDashes:1,airJumpCancelLevel:2,dashCancel:true};
  // Lower cruising speed, longer acceleration and braking; keep intentional aerial redirects.
  const weighted={...expressive,run:6.0,accel:.40,brake:.34,reverse:.58,traction:.10,
    airMax:6.5,airAccel:.66,airBrake:.075,dash:{frames:12,speed:10.0},
    airDash:{frames:11,speed:11.0},retention:.90};
  FT.movementPresets={
    "Original FightTab":{...expressive,...original},
    "Refined":{...expressive,run:6.8,accel:.92,brake:1.08,airAccel:.66,retention:.76},
    "Momentum-heavy":{...expressive,run:8.2,accel:.62,brake:.42,traction:.07,airBrake:.045,retention:.94},
    "Snappy arcade":{...expressive,run:7.5,accel:1.85,brake:2.4,reverse:3,airAccel:1.4,jumpSquat:1,retention:.68},
    "Expressive Momentum (1.4.0)":expressive,
    "Expressive Momentum":weighted
  };
  Object.assign(profile,weighted);
  profile.pursuitRoute=[];
  function pursuit(id,base,name,anim,start,range,kb,dmg) {
    profile.pursuitRoute.push(id);
    canaryMoves[id]={...canaryMoves[base],autoOnly:true,name,anim,s:start,a:4,r:14,motion:undefined,airLift:undefined,
      hit:[hb(start,start+3,...range,{dmg,hs:24,bs:11,kb,launch:id==="liftPalm",meteor:id==="flightMeteor"})]};
  }
  pursuit("liftPalm","8L","Lift Palm","risepalm",5,[-6,-85,48,-27],[1.65,-12],4);
  pursuit("flightJab","jL","Pursuit Jab","aircross",4,[-2,-65,52,-21],[1.55,-6.5],3);
  pursuit("flightKnee","jM","Rising Knee","airknee",5,[-3,-69,47,-18],[1.8,-7.5],4);
  pursuit("flightSpin","jH","Spinning Kick","airround",6,[-6,-73,58,-16],[2.4,-3],5);
  pursuit("flightMeteor","j2H","Meteor Kick","axekick",7,[-2,-55,49,12],[4,14],7);
  canaryMoves.jM.stall=2; canaryMoves.jH.thrust=2.8;
  FT.fighters = { canary: profile };
  FT.moveIds = Object.keys(canaryMoves);
})(globalThis);
