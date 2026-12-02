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
  function gripWorld(p, which, face) {
    const pr = profile(p), gp = pr.grips[which]; if (!gp) return null;
    const a = (p.ang || 0) * face, c = Math.cos(a), s = Math.sin(a);
    const lx = gp[0] * face, ly = gp[1];
    return [p.x + lx * c - ly * s, p.y - p.h / 2 + lx * s + ly * c];
  }
  // ------------------------------------------------------------------ simulation side (deterministic)
  // Target offset of the prop's bottom-centre from the carrier's feet, and its held angle.
  function target(p, c) {
    const pr = profile(p), face = c.face || 1;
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
    const r = rate(p)*boost;
    // move along the straight line to the grip, at most r per tick (no diagonal speed-up)
    const ex = t.dx - p.cdx, ey = t.dy - p.cdy, L = Math.hypot(ex, ey);
    if (L <= r) { p.cdx = t.dx; p.cdy = t.dy; delete p.pickupLift; } else { p.cdx += ex / L * r; p.cdy += ey / L * r; }
    p.ang = approach(p.ang || 0, t.ang, 0.16*boost);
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
      const other = ["stopwind", "stopcast", "led", "counter", "lasso", "guard", "gstun"].includes(f.state);
      out.yaw = 0; out.reach = { [other ? "fa" : "na"]: toRig(f, grip) };
      return out;
    }
    if (!f.carry) return out;
    if (f.carry.type === "fighter") {
      const r = w.fighter(f.carry.id); if (!r) return out;
      const st = STANCE.cradle;
      out.lean = (out.lean || 0) * 0.3 - 3;
      const grips = riderGrips(r, f);
      out.reach = { na: toRig(f, grips.n), fa: toRig(f, grips.f) };
      out.carryFighter = r.id;
      return out;
    }
    const p = w.prop(f.carry.id); if (!p) return out;
    const pr = profile(p), st = STANCE[pr.stance] || STANCE.light;
    const attack = f.state === "attack";
    // pick-up: crouch only while the object is still travelling up into the grip from a low spot
    const gy = gripWorld(p, "n", f.face || 1);
    const low = gy ? (f.y - gy[1]) : 40;
    const tg = target(p, f), lifting = p.cdx !== undefined && (Math.abs(p.cdy - tg.dy) > 3 || Math.abs(p.cdx - tg.dx) > 6) && p.cdy > tg.dy;
    if (!attack && f.grounded && lifting && low < 30) {
      const A = FT.CanaryAnim.P; Object.assign(out, { y: low < 16 ? 11 : 14, nl: low < 16 ? A.crouch.nl : [50, -96], fl: low < 16 ? A.crouch.fl : [-14, -80], lean: 22 });
    } else if (!attack && f.state !== "air") {
      out.lean = (out.lean || 0) * 0.35 + st.lean;
      if (st.knee) { out.nl = [out.nl[0] + st.knee * 0.5, out.nl[1] - st.knee]; out.fl = [out.fl[0] + st.knee * 0.3, out.fl[1] - st.knee * 0.7]; }
    } else if (f.state === "air") { out.lean = st.lean; out.y = Math.min(out.y, 20); }
    out.yaw = 0;
    const reach = {};
    for (const k of ["n", "f"]) { const q = gripWorld(p, k, f.face || 1); if (q) reach[k === "n" ? "na" : "fa"] = toRig(f, q); }
    if (attack) return out;            // throw cel: both arms fling forward, the prop has already left the hands
    out.reach = reach;
    out.carryProp = p.id;
    return out;
  }
  // The heavy/bulky stances use a short shuffling walk; light ones keep the normal run.
  function gaitFor(f, w) {
    if (!f.carry || !w) return "run";
    if (f.carry.type === "fighter") return "walk";
    const p = w.prop(f.carry.id); if (!p) return "run";
    return (STANCE[profile(p).stance] || STANCE.light).gait;
  }
  // ---- ally carry: a piggyback. The simulation keeps the ally's own position (6 behind, 54 up);
  // the ally's hips sit against the carrier's back, legs round the waist, an arm over the near shoulder,
  // and the carrier's hands hook under the ally's knees.
  const RIDER = { x: -3, y: -10, lean: 12, nl: [84, -112], fl: [78, -106], na: [86, 46], fa: [70, 66], face: "smirk", ground: false };
  function riderPose(pose, f) { return Object.assign({}, pose, RIDER, { tail: pose.tail }); }
  function riderGrips(r, c) {
    const S = FT.CharReforged.skeleton(RIDER), face = r.face || 1;
    const mid = l => [(l.r[0] * 0.15 + l.k[0] * 0.85), (l.r[1] * 0.15 + l.k[1] * 0.85) - 1.5];
    const w = q => [r.x + q[0] * 1.5 * face, r.y - q[1] * 1.5];
    return { n: w(mid(S.nl)), f: w(mid(S.fl)) };
  }
  // ---- grabbed opponent: hands take the collar / sleeve of the held fighter
  function holdReach(pose, f, w) {
    const o = w.fighter(f.holdId); if (!o) return pose;
    const face = f.face || 1;
    return Object.assign({}, pose, { reach: { na: toRig(f, [o.x - face * 5, o.y - 46]), fa: toRig(f, [o.x - face * 7, o.y - 38]) } });
  }
  FT.Carry = { PROFILES, STANCE, ARM, profile, gripWorld, target, simStep, release, clear, applyPose, riderPose, riderGrips, holdReach, gaitFor, RIDER, toRig };
})(globalThis);
