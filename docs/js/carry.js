/* Physical carrying. One data-driven profile per liftable prop kind says where the object sits,
   how it is oriented, where each hand grips it (in the object's own space) and how the body copes.
   The simulation uses the profile to place the carried prop deterministically every tick
   (authoritative, host and guests agree through the snapshot); the renderer then bends the arms
   with two-bone IK so the hands land on those grip points of the real, single prop sprite.
   World units; facing right; y negative is up. Grip points are relative to the prop's centre. */
(function (g) {
  "use strict";
  const FT = g.FT;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const approach = (v, t, d) => v < t ? Math.min(v + d, t) : Math.max(v - d, t);

  // stance: light | chest | side | long | bulky | cradle | heavy
  const PROFILES = {
    banner:   { hold: [12, -39], grips: { n: [0, 0] }, stance: "light", note: "one hand around the upright flagpole" },
    ball:     { hold: [12, -38], grips: { n: [-1, 7] },              stance: "light", note: "relaxed one-hand cup at the waist, palm under the ball" },
    lacrosse: { hold: [12, -39], grips: { n: [-1, 6] },              stance: "light", note: "small ball cupped in one hand" },
    can:      { hold: [13, -38], grips: { n: [-3, 1] },              stance: "light", note: "one hand wrapped around the can, upright" },
    paint:    { hold: [6, -17],  grips: { n: [0, -9.5] },            stance: "side",  note: "hangs from its wire handle beside the hip" },
    book:     { hold: [9, -42],  grips: { n: [-2, 4.5], f: [2, 0] }, stance: "chest", note: "cradled against the chest" },
    tray:     { hold: [12, -38], grips: { n: [-7, 3], f: [3, 3] },   stance: "chest", note: "flat, both palms under the rim" },
    cone:     { hold: [10, -26], grips: { n: [0, -13] }, ang: 0.5,   stance: "light", note: "held by the neck, tipped forward" },
    stand:    { hold: [8, -34],  grips: { n: [0, 4], f: [0, -8] },   stance: "long",  note: "upright stem, hands spaced along it" },
    easel:    { hold: [-7, -42], grips: { n: [2, 8], f: [-2, -2] }, ang: -0.45, stance: "long", behind: true, note: "folded and shouldered behind her, board tipped back, hand on the frame" },
    toolbox:  { hold: [2, -15],  grips: { n: [0, -10.5] },           stance: "side",  note: "by its handle, hanging beside the hip; body leans away" },
    trashcan: { hold: [19, -32], grips: { n: [-3, -10], f: [-6, -15] }, stance: "bulky", note: "two hands round the rim and side, in front of the torso, leaning back" },
    chair:    { hold: [20, -30], grips: { n: [-12, -17], f: [-8, -1] }, ang: 0.3, stance: "bulky", flip: true, note: "backrest top and seat edge, legs angled away from the body" },
    robot:    { hold: [23, -31], grips: { n: [-19, 8], f: [-17, 3] }, stance: "cradle", flip: true, note: "cradled from underneath at the back corners, knees bent" },
    desk:     { hold: [38, -28], grips: { n: [-30, -18], f: [-24, -18] }, stance: "heavy", note: "both hands under the near rim, knees bent, weight back" },
    slime:    { hold: [4, -92], grips: { n: [-12, 10], f: [10, 10] }, stance: "chest", note: "lifted overhead in both palms, ready to throw" },
    trombone: { hold: [22, -44], grips: { n: [-14, 4], f: [-6, 2] }, stance: "chest", flip: true, note: "both hands on the brace and slide" }
  };
  const STANCE = {
    light:  { lean: 2,  dy: 0,  knee: 0,  gait: "run" },
    chest:  { lean: -2, dy: 0,  knee: 0,  gait: "run" },
    side:   { lean: -4, dy: 0,  knee: 0,  gait: "run" },
    long:   { lean: 0,  dy: 0,  knee: 0,  gait: "run" },
    bulky:  { lean: -8, dy: 0,  knee: 8,  gait: "walk" },
    cradle: { lean: -9, dy: -1, knee: 14, gait: "walk" },
    heavy:  { lean: -11, dy: -2, knee: 18, gait: "walk" }
  };
  const ARM = 18.4;                                 // usable reach in world units (bones 12.5 art px)
  const profile = p => PROFILES[p.kind] || { hold: [10, -36], grips: { n: [0, 0] }, stance: "light" };
  // Grip offsets from the prop centre after its held rotation (canvas rotation, y down).
  function gripWorld(p, which, face, sliding=false) {
    const pr = profile(p), gp = pr.grips[which]; if (!gp) return null;
    const a = sliding ? (p.ang||0) : (p.ang || 0) * face, c = Math.cos(a), s = Math.sin(a);
    const lx = gp[0] * face, ly = gp[1];
    return [p.x + lx * c - ly * s, p.y - p.h / 2 + lx * s + ly * c];
  }
  // ------------------------------------------------------------------ simulation side (deterministic)
  // Target offset of the prop's bottom-centre from the carrier's feet, and its held angle.
  function target(p, c) {
    const pr = profile(p), face = c.face || 1;
    if(c.state==="slide") {
      const long=p.kind==="banner"||p.kind==="stand"||p.kind==="easel";
      const angle=long?-Math.PI/2*face:p.kind==="chair"?-Math.PI/2*face:(pr.ang||0)*face;
      const half=(Math.abs(Math.sin(angle))*p.w+Math.abs(Math.cos(angle))*p.h)/2;
      const center=Math.max(p.kind==="banner"?17:13,half+2);
      const dx=(p.kind==="banner"?-3:pr.stance==="heavy"?28:pr.stance==="bulky"||pr.stance==="cradle"?21:11)*face;
      return {dx,dy:-center+p.h/2,ang:angle};
    }
    if (p.kind === "banner" && c.state === "climb") return { dx: 10.8 * face, dy: -36 + p.h / 2, ang: 0 };
    return { dx: pr.hold[0] * face, dy: pr.hold[1] + p.h / 2, ang: (pr.ang || 0) * face };
  }
  // Ticks the object takes to travel between its pick-up spot and the grip (heavier = slower).
  const rate = p => clamp(9 - p.mass * 0.35, 2.2, 8);
  function simStep(w, p, c) {
    if (p.carryFor !== c.id || p.cdx === undefined) { p.carryFor = c.id; p.cdx = p.x - c.x; p.cdy = p.y - c.y; }
    const t = target(p, c);
    // Only the initial physical lift, never flag handling or ordinary carried turns.
    const boost=p.kind!=="banner" && p.pickupLift && FT.inPersonalTime(w,c)?FT.setupRates.propPickup:1;
    const r = c.state==="slide"&&!p.pickupLift?Math.max(rate(p),8):rate(p)*boost;
    // move along the straight line to the grip, at most r per tick (no diagonal speed-up)
    const ex = t.dx - p.cdx, ey = t.dy - p.cdy, L = Math.hypot(ex, ey);
    if (L <= r) { p.cdx = t.dx; p.cdy = t.dy; delete p.pickupLift; } else { p.cdx += ex / L * r; p.cdy += ey / L * r; }
    p.ang = approach(p.ang || 0, t.ang, (c.state==="slide"&&!p.pickupLift?.28:.16)*boost);
    p.flip = profile(p).flip ? (c.face < 0 ? 1 : 0) : 0;
    p.x = c.x + p.cdx; p.y = c.y + p.cdy;
  }
  function release(p) { delete p.pickupLift; delete p.cdx; delete p.cdy; delete p.carryFor; }
  // Push a just-released prop out of walls, closed doors and other blockers, toward the carrier's centre line,
  // then upward if needed. Deterministic; never moves it further than its own width.
  function clear(w, p, cx) {
    const out = [];
    const hits = () => w.blockers(p, p.x - p.w / 2, p.y - p.h, p.x + p.w / 2, p.y, out).filter(b => b.type !== "prop").length;
    if (!hits()) return true;
    const x0 = p.x, dir = Math.sign(cx - p.x) || 1;
    for (let k = 2; k <= Math.max(4, Math.abs(cx - x0) + p.w / 2); k += 2) { p.x = x0 + dir * k; if (!hits()) return true; }
    p.x = cx;
    for (let k = 2; k <= 40; k += 2) { if (!hits()) return true; p.y -= 2; }
    return !hits();
  }
  // ------------------------------------------------------------------ presentation side
  // Rig-local art pixels (x forward, y up from the feet) for a world point, as seen by fighter f.
  const toRig = (f, q) => [(q[0] - f.x) * (f.face || 1) / 1.5, -(q[1] - f.y) / 1.5];
  function applyPose(pose, f, w, cel) {
    const out = Object.assign({}, pose);
    if (f.banner >= 0 && w.banners[f.banner]?.carrier === f.id) {
      const b = w.banners[f.banner];
      if (f.state === "climb" && out.climbGrip) { out.climbGrip = { hands: [24, out.climbGrip.hands[1]], feet: out.climbGrip.feet }; return out; }
      const grip = gripWorld(b, "n", f.face || 1);
      // Watch and hand-based special poses retain their near hand; hold the pole with the other.
      const other = ["stopwind", "stopcast", "led", "counter", "lasso", "guard", "gstun", "slide"].includes(f.state);
      out.yaw = 0; out.reach = { [other ? "fa" : "na"]: toRig(f, grip) };
      return out;
    }
    if (!f.carry) return out;
    if (f.carry.type === "fighter") {
      const r = w.fighter(f.carry.id); if (!r) return out;
      // Keep the live gait and planted feet. A weighted torso and contact IK
      // are overlays, not a replacement locomotion cycle.
      const t=liftProgress(r),load=Math.sin(Math.PI*t),moving=Math.min(1,Math.abs(f.vx||0)/5);
      if(f.state!=='slide'){
        out.lean=(out.lean||0)*.70+10+13*load;
        if(f.grounded&&moving<.15&&t<1){
          const dip=load*(1-moving);out.nl=out.nl.map((v,i)=>v+([35,-64][i]-v)*dip*.65);out.fl=out.fl.map((v,i)=>v+([-17,-50][i]-v)*dip*.65);
          // Let the native ground solver lower the pelvis with the bent knees.
          delete out.feet;delete out.plant;out.ground=true;
        }
        out.headPitch=-5+4*load;out.neckPitch=-6;
      }
      out.yaw=0;delete out.woodShoulder;delete out.heroSway;
      const pair=shoulderPair(out,r,f);
      out.reach={na:pair.near,fa:pair.far};out.carryVisual=pair;
      out.carryFighter = r.id;
      return out;
    }
    if(f.carry.type==='cushion'){out.yaw=0;out.reach={na:toRig(f,[f.x+f.face*(f.state==="slide"?12:22),f.y-(f.state==="slide"?19:43)])};return out;}
    const p = w.prop(f.carry.id); if (!p) return out;
    const pr = profile(p), st = STANCE[pr.stance] || STANCE.light;
    const attack = f.state === "attack";
    // pick-up: crouch only while the object is still travelling up into the grip from a low spot
    const gy = gripWorld(p, "n", f.face || 1, f.state==="slide");
    const low = gy ? (f.y - gy[1]) : 40;
    const tg = target(p, f), lifting = p.cdx !== undefined && (Math.abs(p.cdy - tg.dy) > 3 || Math.abs(p.cdx - tg.dx) > 6) && p.cdy > tg.dy;
    if(f.state==="slide"){ /* Keep the authored low torso and legs; only hands solve to the cargo. */ }
    else if (!attack && f.grounded && lifting && low < 30) {
      const A = FT.CanaryAnim.P; Object.assign(out, { y: low < 16 ? 11 : 14, nl: low < 16 ? A.crouch.nl : [50, -96], fl: low < 16 ? A.crouch.fl : [-14, -80], lean: 22 });
    } else if (!attack && f.state !== "air") {
      out.lean = (out.lean || 0) * 0.35 + st.lean;
      if (st.knee) { out.nl = [out.nl[0] + st.knee * 0.5, out.nl[1] - st.knee]; out.fl = [out.fl[0] + st.knee * 0.3, out.fl[1] - st.knee * 0.7]; }
    } else if (f.state === "air") { out.lean = st.lean; out.y = Math.min(out.y, 20); }
    out.yaw = 0;
    const reach = {};
    for (const k of ["n", "f"]) { const q = gripWorld(p, k, f.face || 1, f.state==="slide"); if (q) reach[k === "n" ? "na" : "fa"] = toRig(f, q); }
    if (attack) return out;            // throw cel: both arms fling forward, the prop has already left the hands
    out.reach = reach;
    out.carryProp = p.id;
    return out;
  }
  // The heavy/bulky stances use a short shuffling walk; light ones keep the normal run.
  function gaitFor(f, w) {
    if (!f.carry || !w) return "run";
    if (f.carry.type === "fighter") return "run";
    const p = w.prop(f.carry.id); if (!p) return "run";
    return (STANCE[profile(p).stance] || STANCE.light).gait;
  }
  // Over-shoulder load: hips behind the load-bearing shoulder, abdomen
  // across the shoulder cap, chest/head hanging forward, knees flexed down.
  // Angles are absolute for upper limbs and relative for knees/elbows.
  const RIDER={x:0,y:0,lean:121,yaw:0,nl:[-22,-35],fl:[-36,-25],na:[9,33],fa:[-14,30],face:"hurt",ground:false,headPitch:25,neckPitch:12};
  const clamp01=t=>Math.max(0,Math.min(1,t));
  const ease=t=>{t=clamp01(t);return t*t*(3-2*t);};
  const liftProgress=r=>r.carryLift?clamp01(r.carryLift.age/12):1;
  const mix=(a,b,t)=>a+(b-a)*t;
  function riderPose(pose,f,w){
    const t=liftProgress(f),e=ease(t),c=w?.fighter?.(f.heldBy),travel=Math.min(1,Math.abs(c?.vx??f.vx??0)/12),phase=(f.sf||0)*.24;
    const sway=Math.sin(phase)*travel*5,effort=(f.carryMash||0)/10,writhing=Math.sin((f.sf||0)*.95)*effort*10;
    const target={...RIDER,lean:121+sway*.25+writhing*.25,nl:[-22+sway+writhing,-35-sway*.5],fl:[-36-sway*.7-writhing*.4,-25+sway*.5],na:[9+sway*.7+writhing,33+Math.abs(writhing)],fa:[-14-sway*.45,30+effort*12],headPitch:25+sway*.4,neckPitch:12};
    const start={x:0,y:19,lean:-8,yaw:0,nl:[12,-25],fl:[-12,-10],na:[35,70],fa:[22,75],headPitch:0,neckPitch:0};
    const out={...target,tail:pose.tail};
    for(const k of ['y','lean','headPitch','neckPitch'])out[k]=mix(start[k],target[k],e);
    for(const k of ['nl','fl','na','fa'])out[k]=target[k].map((v,i)=>mix(start[k][i],v,e));
    return out;
  }
  function shoulderPair(carrierPose,r,c){
    const R=FT.CharReforged,base={...carrierPose};delete base.reach;delete base.carryVisual;
    const C=R.skeleton(R.preparePose(base)),p=riderPose(RIDER,r,{fighter:()=>c}),S=R.skeleton(p),e=ease(liftProgress(r));
    // The belly (roughly 55% up the spine) rests just above the shoulder.
    // Anchor follows actual pelvis bob, slide tilt and airborne body movement.
    const belly=[mix(S.hip[0],S.sh[0],.55),mix(S.hip[1],S.sh[1],.55)];
    const x=C.sh[0]-2.4-belly[0],y=C.sh[1]+2.3-belly[1];
    const dx=mix((r.carryLift?.x??0)/1.5,x,e),dy=mix(-(r.carryLift?.y??0)/1.5,y,e);
    const point=q=>[dx+q[0],dy+q[1]];
    // Near hand hooks the thigh; far hand cups the upper arm/torso.
    // Grip targets are rigid anatomy landmarks, not arbitrary world offsets.
    const near=point([mix(S.nl.r[0],S.nl.k[0],.36),mix(S.nl.r[1],S.nl.k[1],.36)-.7]);
    const far=point([mix(S.fa.r[0],S.fa.e[0],.30),mix(S.fa.r[1],S.fa.e[1],.30)]);
    return {x:c.x+dx*1.5*(c.face||1),y:c.y-dy*1.5,pose:p,near,far};
  }
  function riderGrips(r,c){const S=FT.CharReforged.skeleton(riderPose(RIDER,r)),face=r.face||1;const w=q=>[r.x+q[0]*1.5*face,r.y-q[1]*1.5];return {n:w(S.nl.k),f:w(S.sh)};}
  // ---- grabbed opponent: hands take the collar / sleeve of the held fighter
  function holdReach(pose, f, w) {
    const o = w.fighter(f.holdId); if (!o) return pose;
    const face = f.face || 1;
    if(f.char==="canary")return {...pose,reach:{na:toRig(f,[o.x-face*6,o.y-o.h*.68])}};
    return Object.assign({}, pose, { reach: { na: toRig(f, [o.x - face * 5, o.y - 46]), fa: toRig(f, [o.x - face * 7, o.y - 38]) } });
  }
  function fitsUnder(f,w,clearance){
    if(f.banner>=0)return clearance>=37; // pole held sideways, fabric folds to the upper edge
    if(!f.carry)return true;
    if(f.carry.type==="cushion")return clearance>=26;
    if(f.carry.type==="fighter")return clearance>=60;
    if(f.carry.type!=="prop")return false;
    const p=w.prop(f.carry.id);if(!p)return true;const t=target(p,{...f,state:"slide"}),half=(Math.abs(Math.sin(t.ang))*p.w+Math.abs(Math.cos(t.ang))*p.h)/2;
    return p.h/2-t.dy+half<=clearance;
  }
  FT.Carry = { fitsUnder, PROFILES, STANCE, ARM, profile, gripWorld, target, simStep, release, clear, applyPose, riderPose, riderGrips, holdReach, gaitFor, RIDER, toRig, shoulderPair };
})(globalThis);
