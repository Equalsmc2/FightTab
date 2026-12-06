/* Creator Engine property registry (editor-only; loaded with ?creator=1).
   Describes the editable values: readable names, short explanations, units and slider ranges.
   Adding an entry here is all it takes to expose another value that FT.Tuning can reach (see js/tuning.js for paths).
   Ranges are only slider ranges; the number box accepts any value. */
(function (g) {
  const FT = g.FT;
  const U = { speed: "px per frame (60 frames = 1 s)", frames: "frames (60 = 1 s)", accel: "px per frame, each frame", px: "px", mult: "× multiplier", count: "count", deg: "degrees", rig: "rig units" };
  const P = (key, name, help, unit, min, max, step) => ({ key, name, help, unit, min, max, step });

  // Movement profile: any fighter. Paths are relative to fighters.<char>.
  const movement = [
    { group: "Ground movement", items: [
      P("run", "Run speed", "Top speed of the normal run (before sprint). Higher = covers ground faster; also changes how far momentum carries attacks.", U.speed, 0, 16, .1),
      P("accel", "Acceleration", "Speed gained per frame while holding a direction. Low values feel heavy and slow to start.", U.accel, 0, 2, .01),
      P("brake", "Braking", "Speed lost per frame when you let go or reverse. Low values slide; high values stop on a dime.", U.accel, 0, 2, .01),
      P("traction", "Traction", "Ground friction applied on top of braking.", U.accel, 0, 1, .01),
      P("reverse", "Turn-around grip", "How quickly a reversal bites (pivot/skid).", U.mult, 0, 2, .01) ] },
    { group: "Jumping & air", items: [
      P("jump", "Jump strength", "Upward speed of a full jump. More negative = higher jump.", U.speed, -30, 0, .1),
      P("shortHop", "Short hop strength", "Upward speed of a tapped jump. More negative = higher.", U.speed, -30, 0, .1),
      P("airJump", "Air jump strength", "Upward speed of the double jump. More negative = higher.", U.speed, -30, 0, .1),
      P("airJumps", "Air jumps", "How many double jumps before landing.", U.count, 0, 4, 1),
      P("gravity", "Gravity", "Downward speed added every frame in the air. Lower feels floaty, higher feels snappy.", U.accel, 0, 2, .01),
      P("rise", "Rising gravity factor", "Gravity multiplier while moving up. Lower = longer, floatier rise.", U.mult, 0, 2, .01),
      P("apex", "Apex gravity factor", "Gravity multiplier near the top of a jump (hang time).", U.mult, 0, 2, .01),
      P("fall", "Max fall speed", "Terminal falling speed.", U.speed, 0, 40, .1),
      P("fastFall", "Fast-fall speed", "Falling speed when you press down in the air.", U.speed, 0, 40, .1),
      P("airMax", "Air speed limit", "Top horizontal speed you can steer to in the air.", U.speed, 0, 16, .1),
      P("airAccel", "Air control", "Horizontal speed gained per frame while steering in the air.", U.accel, 0, 2, .01),
      P("airBrake", "Air drag", "Horizontal speed lost per frame in the air when not steering.", U.accel, 0, 1, .005),
      P("jumpSquat", "Jump startup", "Frames on the ground before a jump leaves the floor.", U.frames, 0, 8, 1) ] },
    { group: "Dashes & dodge", items: [
      P("dash.speed", "Dash speed", "Speed of the ground dash.", U.speed, 0, 30, .1),
      P("dash.frames", "Dash length", "How long the ground dash lasts.", U.frames, 1, 40, 1),
      P("airDash.speed", "Air dash speed", "Speed of the air dash.", U.speed, 0, 30, .1),
      P("airDash.frames", "Air dash length", "How long the air dash lasts.", U.frames, 1, 40, 1),
      P("airDashes", "Air dashes", "Air dashes before landing.", U.count, 0, 4, 1),
      P("dodge.frames", "Dodge length", "Total frames of a dodge.", U.frames, 1, 60, 1) ] },
    { group: "Body", items: [
      P("mass", "Mass", "How heavy the fighter is when thrown, carried or hit by objects.", "", 1, 40, .5),
      P("hp", "Health", "Starting health.", "", 1, 400, 1),
      P("wallKick", "Wall kick strength", "Speed of a wall kick.", U.speed, 0, 20, .1),
      P("vaultHeight", "Vault height", "Tallest obstacle that can be vaulted.", U.px, 0, 160, 1) ] }
  ];
  // Harrison's momentum ("wood") system: fighters.dummy.wood.*
  const momentum = { group: "Momentum system", items: [
    P("wood.exchangeReach", "Exchange reach", "How close an opponent must be for a momentum exchange.", U.px, 0, 200, 1),
    P("wood.safeSpeed", "Safe speed", "Speed limit treated as safe for the momentum system.", U.speed, 0, 120, 1),
    P("wood.punchSpend", "Punch momentum cost", "Momentum spent by a kinetic punch.", "", 0, 400, 1),
    P("wood.counterStartup", "Counter startup", "Frames before the counter becomes active.", U.frames, 0, 30, 1),
    P("wood.counterWindow", "Counter window", "Frames the counter can catch an attack.", U.frames, 0, 60, 1),
    P("wood.counterRecovery", "Counter recovery", "Frames after a counter whiffs.", U.frames, 0, 60, 1),
    P("wood.returnRelease", "Return release", "Frames before a returned momentum releases.", U.frames, 0, 30, 1),
    P("wood.returnRecovery", "Return recovery", "Recovery after a return.", U.frames, 0, 60, 1),
    P("wood.launchStartup", "Launch startup", "Frames before a momentum launch.", U.frames, 0, 30, 1),
    P("wood.launchRecovery", "Launch recovery", "Recovery after a momentum launch.", U.frames, 0, 60, 1) ] };
  // Harrison's sprint look (canary-anim.js WOOD_PROFILES). Four speed profiles blended by speed.
  const runFields = [
    P("lean", "Body lean", "Forward lean of the torso.", U.deg, 0, 90, 1),
    P("hip", "Hip height", "Lower = crouched, driving run.", U.rig, 12, 19, .1),
    P("reach", "Stride reach", "How far the swinging foot reaches forward.", U.rig, 8, 20, .1),
    P("lift", "Knee/heel lift", "How high the swinging foot travels.", U.rig, 4, 16, .1),
    P("arm", "Arm swing", "Size of the arm pump.", U.deg, 0, 100, 1),
    P("back", "Arm carry", "Where the arm swing is centred (negative = further back).", U.deg, -60, 30, 1),
    P("bob", "Vertical bounce", "Up/down bounce per step.", U.rig, 0, 4, .05),
    P("twist", "Shoulder twist", "Shoulder rotation per stride.", U.deg, 0, 20, .5),
    P("head", "Head pitch", "Head tilt into the run.", U.deg, -10, 40, 1),
    P("hipTravel", "Hip drive", "Forward hip shift through each push-off.", U.rig, 0, 3, .05) ];
  const runProfiles = () => (FT.CanaryAnim?.WOOD_PROFILES || []).map((pr, i) => ({
    group: "Sprint look @ speed " + pr.speed + (i === 0 ? " (everyday sprint)" : i === 3 ? " (top speed)" : ""),
    items: runFields.map(f => ({ ...f, path: "anim.harrisonRun." + i + "." + f.key }))
  }));
  // Attacks: fighters.<char>.moves.<id>.*
  const attackFields = [
    { group: "Timing", items: [
      P("s", "Startup", "Frames before the first hit can land. Lower = faster.", U.frames, 0, 40, 1),
      P("a", "Active", "Frames the attack is out (for rapid strings: the whole barrage).", U.frames, 1, 80, 1),
      P("r", "Recovery", "Frames after the attack before you can act. Lower = safer.", U.frames, 0, 60, 1),
      P("lvl", "Level", "Attack weight 1-3. Also sets hitstop (3 + level frames of freeze on hit).", U.count, 1, 3, 1) ] },
    { group: "On hit (all hits/pulses move together)", items: [
      P("hit.*.dmg", "Damage", "Damage per hit. For barrages every pulse changes by the same amount.", "hp", 0, 40, 1),
      P("hit.*.hs", "Hitstun", "Frames the opponent is stuck after being hit.", U.frames, 0, 60, 1),
      P("hit.*.bs", "Blockstun", "Frames the opponent is stuck after blocking.", U.frames, 0, 60, 1),
      P("hit.*.kb.0", "Knockback (forward)", "Horizontal push on hit.", U.speed, -20, 30, .1),
      P("hit.*.kb.1", "Knockback (up)", "Vertical push on hit; negative = upward.", U.speed, -30, 20, .1) ] },
    { group: "Hitbox (relative to the fighter, facing right)", items: [
      P("hit.*.x1", "Reach (front edge)", "How far in front the hitbox reaches.", U.px, 0, 140, 1),
      P("hit.*.x0", "Back edge", "Where the hitbox starts.", U.px, -60, 100, 1),
      P("hit.*.y0", "Top", "Top edge (negative = above the feet).", U.px, -160, 40, 1),
      P("hit.*.y1", "Bottom", "Bottom edge.", U.px, -160, 40, 1) ] }
  ];
  const soundFields = [
    P("gain", "Volume", "Multiplier on this sound everywhere it plays.", U.mult, 0, 3, .05),
    P("pitch", "Pitch / speed", "Playback rate multiplier. Above 1 = higher and shorter.", U.mult, .25, 3, .01),
    P("vary", "Pitch variation", "How much each play randomly differs in pitch (1 = the usual ±3.5%, 0 = identical every time). Sounds played at a fixed rate ignore it.", U.mult, 0, 6, .05) ];
  const mixFields = [
    P("sfx", "Sound effects", "Project level for every sound effect, on top of the player's own SFX volume setting.", U.mult, 0, 2, .05),
    P("music", "Music", "Project level for the music, on top of the player's own music volume setting.", U.mult, 0, 2, .05),
    P("synth", "Synthesized sounds", "Level of the built-in synthesized tones and noises (fallbacks and effects without a recorded sample).", U.mult, 0, 3, .05) ];
  // Supernatural abilities and specials. stop and specials are one table shared by every fighter (moves.js profile).
  const F = (key, name, help, unit, min, max, step) => P(key, name, help, unit, min, max, step);
  const ABILITY = [
    { group: "Time stop (Canary, Janny)", base: "stop.", note: "One table shared by every fighter that has the power. Charge by revving (hold the ability button), release to stop time.", items: [
      F("startup", "Cast delay", "Frames between releasing and time stopping.", U.frames, 0, 60, 1),
      F("frames", "Maximum stop", "Longest stop (the charge cap).", U.frames, 30, 900, 5),
      F("minCharge", "Minimum charge", "Charge needed before the stop can be cast.", U.frames, 0, 600, 5),
      F("revRate", "Charge per frame", "Charge gained each frame while revving.", "", 0, 5, .05),
      F("revMove", "Move speed while charging", "Movement speed multiplier while revving.", U.mult, 0, 1.5, .05),
      F("minCancel", "Earliest manual end", "Frames into a stop before it can be ended by hand.", U.frames, 0, 120, 1),
      F("personal", "Personal time", "Personal-time frames in the stop resolution (fighter.js).", U.frames, 0, 60, 1)] },
    { group: "Counter (special)", base: "specials.counter.", items: [
      F("s", "Startup", "Frames before the counter stance is active.", U.frames, 0, 40, 1), F("w", "Active window", "Frames the counter catches attacks.", U.frames, 1, 60, 1),
      F("r", "Recovery", "Frames after the window.", U.frames, 0, 60, 1), F("mini", "Mini time stop", "Length of the short stop a successful counter causes.", U.frames, 0, 240, 5)] },
    { group: "Cushion (special)", base: "specials.cushion.", items: [
      F("plant", "Plant time", "Frame the cushion is planted.", U.frames, 1, 60, 1), F("plantEnd", "Plant end", "Frame the plant animation ends.", U.frames, 1, 90, 1),
      F("trigger", "Trigger time", "Frame the burst triggers.", U.frames, 1, 60, 1), F("triggerEnd", "Trigger end", "Frame the trigger animation ends.", U.frames, 1, 90, 1),
      F("reach", "Plant reach", "How far ahead it is planted.", U.px, 0, 200, 1), F("radius", "Burst radius", "Reach of the burst.", U.px, 10, 300, 1),
      F("dmg", "Damage", "Burst damage.", "", 0, 60, 1), F("kb", "Knockback", "Burst knockback speed.", U.speed, 0, 30, .5)] },
    { group: "LED (special)", base: "specials.led.", items: [
      F("s", "Startup", "Frames before the LED is thrown.", U.frames, 0, 40, 1), F("r", "Recovery", "Frames after the throw.", U.frames, 0, 60, 1),
      F("pieces", "Pieces", "Pieces the LED breaks into.", U.count, 1, 16, 1), F("dmg", "Piece damage", "Damage of a piece.", "", 0, 30, 1),
      F("followDmg", "Follow-up damage", "Damage of the follow-up.", "", 0, 30, 1), F("minBlastDmg", "Minimum blast damage", "Damage floor of the blast.", "", 0, 30, 1),
      F("damageWindow", "Damage window", "Frames the pieces can still hurt.", U.frames, 1, 120, 1), F("radius", "Blast radius", "Reach of the blast.", U.px, 5, 200, 1),
      F("chainRadius", "Chain radius", "Distance that chains to the next LED.", U.px, 0, 200, 1), F("chainDelay", "Chain delay", "Frames between chained blasts.", U.frames, 0, 30, 1),
      F("strikeDelay", "Strike delay", "Frames from contact to strike.", U.frames, 0, 30, 1), F("life.0", "Lifetime (min)", "Shortest LED lifetime.", U.frames, 1, 300, 1), F("life.1", "Lifetime (max)", "Longest LED lifetime.", U.frames, 1, 300, 1)] },
    { group: "Trombone toss (special)", base: "specials.trombone.", items: [
      F("s", "Startup", "Frames before release.", U.frames, 0, 40, 1), F("r", "Recovery", "Frames after release.", U.frames, 0, 60, 1),
      F("vx", "Throw speed", "Horizontal release speed.", U.speed, 0, 20, .1), F("vy", "Throw lift", "Vertical release speed (negative = up).", U.speed, -20, 5, .1), F("dmg", "Damage", "Hit damage.", "", 0, 40, 1)] },
    { group: "Net / lasso (special)", base: "specials.net.", items: [
      F("s", "Startup", "Frames before the net is cast.", U.frames, 0, 40, 1), F("r", "Recovery", "Frames after casting.", U.frames, 0, 60, 1),
      F("life", "Net lifetime", "Frames a net stays.", U.frames, 30, 900, 5), F("mash", "Mash to escape", "Presses needed to escape.", U.count, 1, 40, 1),
      F("trapMax", "Longest trap", "Frames before a trapped fighter is freed anyway.", U.frames, 10, 600, 5), F("hp", "Net strength", "Hits to break the net.", U.count, 1, 10, 1)] }];
  function abilityGroups(char = "canary") {
    const gs = ABILITY.map(a => ({ group: a.group, note: a.note, items: a.items.map(it => ({ ...it, path: "fighters." + char + "." + a.base + it.key })) }));
    gs.splice(1, 0, { group: "Momentum (Harrison)", note: "Harrison's kinetic system. Also in Character → Harrison.", items: momentum.items.map(it => ({ ...it, path: "fighters.dummy." + it.key })) });
    return gs.map(gr => ({ ...gr, items: gr.items.filter(it => FT.Tuning.exists(it.path)) })).filter(gr => gr.items.length);
  }
  function mixGroups() { return [{ group: "Project mix", items: mixFields.map(it => ({ ...it, path: "audiomix." + it.key })) }]; }

  // Harrison's attack key poses (canary-anim.js HARRISON_KEYS): anim.harrison.<punch|kick>.<style>.<key>.<field>.
  // Limb angles: 0 = hanging straight down, 90 = pointing forward, 180 = straight up, negative = behind the body.
  const KEY_NAMES = ["Load (wind-up)", "Chamber", "Contact", "Follow-through", "Recovery"];
  const ang = "Limb angle: 0 hangs straight down, 90 points forward, 180 points up, negative goes behind the body.";
  function poseGroups(fam, style, k, opt) {
    opt = opt || {};
    const pre = "anim.harrison." + fam + "." + style + "." + k + ".", punch = fam === "punch";
    const users = opt.users || { ground: true, air: true, single: true };
    const lockedElbow = punch && (k === 2 || k === 3) && !users.single;
    const it = (key, name, help, unit, min, max, step) => ({ ...P(key, name, help, unit, min, max, step), path: pre + key });
    const arm = (s, who) => [
      it(s + ".0", who + ": shoulder", "Upper arm direction. " + ang, U.deg, -180, 200, 1),
      it(s + ".1", who + ": elbow bend", "0 = arm straight; larger = forearm folds forward/up toward the shoulder.", U.deg, -20, 175, 1)];
    const leg = (s, who) => [
      it(s + ".0", who + ": hip", "Thigh direction. " + ang, U.deg, -90, 180, 1),
      it(s + ".1", who + ": knee bend", "0 = leg straight; more negative = shin folds back under the thigh.", U.deg, -165, 10, 1)];
    const groups = [
      { group: "Body", items: [
        it("y", "Pelvis height", "How high the hips sit. Lower = deeper, more loaded stance (grounded feet stay planted through IK).", U.rig, 8, 20, .1),
        it("x", "Pelvis shift", "Moves the hips forward (+) or back (-) over the feet: weight transfer.", U.rig, -10, 12, .1),
        it("lean", "Spine lean", "Torso lean. Positive leans into the attack, negative leans away.", U.deg, -60, 80, 1),
        it("yaw", "Body turn", "Hip/torso rotation toward (+) or away from (-) the camera; drives the twist of the strike.", U.deg, -90, 90, 1),
        it("shoulder", "Shoulder turn", "Extra shoulder rotation on top of the body turn (the kinetic chain into the arm).", U.deg, -60, 60, 1),
        it("head", "Head pitch", "Chin down (+) or up (-).", U.deg, -20, 20, 1)] },
      // Barrage strikes force the striking arm straight on the contact and follow-through keys (canary-anim.js vary()),
      // so a punch style used only by barrages has no editable striking elbow there.
      { group: punch ? "Arms (near arm strikes)" : "Arms (counterbalance)", note: lockedElbow ? "Barrage strikes lock the striking arm straight on this key, so its elbow is not editable here." : "",
        items: [...arm("na", punch ? "Striking arm" : "Near arm").filter(i => !(lockedElbow && i.key === "na.1")), ...arm("fa", punch ? "Rear arm" : "Far arm")] },
      // Leg angles: on the ground the legs are solved from the foot targets (IK, char-reforged.js solveFeet), and air punches
      // use a fixed tucked pose (canary-anim.js punchTrack), so leg angles only exist for kicks in the air.
      ...(punch || !users.air ? [] : [{ group: "Legs in the air (near leg strikes)", note: (opt.air ? "" : "Only used by air versions of this pose: on the ground the legs follow the foot targets below. ") + "Drag the feet in the magnifier, or use these.",
        items: [...leg("nl", "Striking leg"), ...leg("fl", "Support leg")] }])];
    if (users.ground) groups.push({ group: "Foot targets (ground, IK)", note: (opt.air ? (punch ? "Not used in the air (air punches tuck the legs); they shape the ground attacks that share this pose. " : "Not used in the air (the legs above place the feet there); they shape the ground attacks that share this pose. ") : "On the ground these place the legs (IK): drag the feet in the magnifier or use these. ") + "Where each foot is pinned on the ground, relative to the pelvis start. The leg is 18.85 rig units long: a target out of reach makes the foot slide off its mark.", items: [
      it("feet.0.0", (punch ? "Near" : "Striking") + " foot: forward", "Forward (+) / back (-) position of the foot target.", U.rig, -25, 30, .1),
      it("feet.0.1", (punch ? "Near" : "Striking") + " foot: height", "1.6 = on the floor; higher lifts the foot (kicks).", U.rig, 0, 36, .1),
      it("feet.1.0", (punch ? "Far" : "Support") + " foot: forward", "Forward (+) / back (-) position of the foot target.", U.rig, -25, 30, .1),
      it("feet.1.1", (punch ? "Far" : "Support") + " foot: height", "1.6 = on the floor.", U.rig, 0, 36, .1)] });
    return groups.map(gr => ({ ...gr, items: gr.items.filter(i => FT.Tuning.exists(i.path)) })).filter(gr => gr.items.length);
  }
  // One key pose of Canary's tracks (anim.canary.<move>.<i>.) or of a shared attack spec (anim.attack.<spec>.<key>.).
  // Lists only the values that key actually has (some keys have no pelvis shift, foot targets or head pitch).
  function keyPoseGroups(pre, opt) {
    opt = opt || {};
    const it = (key, name, help, unit, min, max, step) => ({ ...P(key, name, help, unit, min, max, step), path: pre + key });
    const arm = (s, who) => [it(s + ".0", who + ": shoulder", "Upper arm direction. " + ang, U.deg, -180, 200, 1), it(s + ".1", who + ": elbow bend", "0 = arm straight; larger = forearm folds forward/up toward the shoulder.", U.deg, -20, 175, 1)];
    const leg = (s, who) => [it(s + ".0", who + ": hip", "Thigh direction. " + ang, U.deg, -90, 180, 1), it(s + ".1", who + ": knee bend", "0 = leg straight; more negative = shin folds back under the thigh.", U.deg, -165, 10, 1)];
    const foot = (s, who) => [it("feet." + s + ".0", who + " foot target: forward", "Forward (+) / back (-) of the pelvis.", U.rig, -25, 30, .1), it("feet." + s + ".1", who + " foot target: height", "1.6 = on the floor; higher lifts the foot.", U.rig, 0, 36, .1)];
    const groups = [
      { group: "Body", items: [
        it("y", "Pelvis height", "How high the hips sit. Lower = deeper, more loaded stance.", U.rig, 6, 26, .1),
        it("x", "Pelvis shift", "Moves the hips forward (+) or back (-).", U.rig, -10, 12, .1),
        it("lean", "Spine lean", "Torso lean. Positive leans into the attack, negative leans away.", U.deg, -60, 80, 1),
        it("yaw", "Body turn", "Hip/torso rotation toward (+) or away from (-) the camera.", U.deg, -180, 360, 1),
        it("headPitch", "Head pitch", "Chin down (+) or up (-).", U.deg, -30, 30, 1)] },
      { group: "Arms", items: [...arm("na", "Near arm"), ...arm("fa", "Far arm")] },
      { group: "Legs", note: opt.air ? "" : "On the ground the game keeps the standing foot on the floor; very large changes to the support leg may slide.", items: [...leg("nl", "Near leg"), ...leg("fl", "Far leg")] },
      { group: "Foot targets", note: "This key pins these feet (IK). The leg is 18.85 rig units long: a target out of reach makes the foot slide.", items: [...foot("nl", "Near"), ...foot("fl", "Far")] }];
    if (opt.note) groups[0].note = opt.note;
    return groups.map(gr => ({ ...gr, items: gr.items.filter(i => FT.Tuning.exists(i.path) && typeof FT.Tuning.get(i.path) === "number") })).filter(gr => gr.items.length);
  }
  // Shared library poses (Actions tab): the attack-key groups plus the extra fields library poses carry.
  function libPoseGroups(pre) {
    const it = (key, name, help, unit, min, max, step) => ({ ...P(key, name, help, unit, min, max, step), path: pre + key });
    const base = keyPoseGroups(pre, { air: true });
    const extra = [it("headSeat", "Head seat", "How far the head settles into the shoulders (0 = upright).", U.rig, 0, 2, .05),
      it("flare", "Hair/cloth flare", "Extra secondary flare on this pose.", U.rig, 0, 2, .05),
      it("hd.0", "Head offset: forward", "Head position relative to the neck.", U.rig, -10, 10, .1), it("hd.1", "Head offset: height", "Head position relative to the neck.", U.rig, -10, 10, .1)];
    for (const h of ["na", "fa"]) extra.push(it("reach." + h + ".0", (h === "na" ? "Near" : "Far") + " hand target: forward", "Crawl/vent hand target (IK).", U.rig, -30, 40, .1), it("reach." + h + ".1", (h === "na" ? "Near" : "Far") + " hand target: height", "Crawl/vent hand target (IK).", U.rig, -10, 40, .1));
    const ok = i => FT.Tuning.exists(i.path) && typeof FT.Tuning.get(i.path) === "number";
    return [...base, { group: "Details", items: extra.filter(ok) }].filter(g => g.items.length);
  }
  // Character colours (Look tab). Palette keys are single letters in the art files; only names that are certain are given.
  const LOOK_NAMES = {
    uniform: { top: "Jacket/top", topD: "Top shade", topL: "Top light", skirt: "Skirt", skirtD: "Skirt shade", pleat: "Skirt pleat", trim: "Trim", collar: "Collar", collarD: "Collar shade", tie: "Tie", bow: "Bow", bowD: "Bow shade" },
    body: { ink: "Outline", skin: "Skin", skinD: "Skin shade", sock: "Socks", sockD: "Sock shade", shoe: "Shoes", shoeD: "Shoe shade", shoeL: "Shoe light", hair: "Hair", hairD: "Hair shade", hairL: "Hair light", watch: "Watch", watchD: "Watch shade", cord: "Watch cord" },
    girlHead: { K: "Outline", S: "Skin", s: "Skin shade", t: "Skin deep shade" },
    male: { k: "Outline", T: "Blazer", D: "Blazer shade", L: "Blazer light", W: "Shirt", w: "Shirt shade", S: "Skin", s: "Skin shade", t: "Skin deep shade" },
    jannyHead: { a: "Outline", g: "Skin", h: "Skin shade", i: "Skin deep shade" } };
  function lookGroups(ch) {
    const T = FT.Tuning, out = [];
    const grp = (group, pre, names, note, skip = []) => {
      const keys = []; for (const k of ["top","topD","topL","skirt","skirtD","pleat","trim","collar","collarD","tie","bow","bowD"].concat(Object.keys(names), "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz".split(""), ["ink","skin","skinD","sock","sockD","shoe","shoeD","shoeL","hair","hairD","hairL","watch","watchD","cord"])) if (!keys.includes(k) && !skip.includes(k) && T.exists(pre + k)) keys.push(k);
      if (keys.length) out.push({ group, note, items: keys.map(k => ({ ...P(k, names[k] || "Pigment " + k, (names[k] ? names[k] + ". " : "Palette entry " + k + " of the art file. ") + "Applies wherever this palette is drawn.", "colour", 0, 16777215, 1), path: pre + k })) });
    };
    if (ch === "dummy") {
      grp("Northfield uniform (blue school)", "look.harrison.northfield.", LOOK_NAMES.male, "Harrison's whole sprite palette when he plays for Northfield. The tie colour is set by the school and is not here.", ["v", "V"]);
      grp("Suncrest uniform (orange school)", "look.harrison.suncrest.", LOOK_NAMES.male, "", ["v", "V"]);
    } else {
      const shared = "Shared by Canary and Janny.";
      if (ch === "janny") grp("Janny's head", "look.janny.head.", LOOK_NAMES.jannyHead, "Janny's own head and hair palette.");
      else grp("Canary's head & skin pigments", "look.girl.head.", LOOK_NAMES.girlHead, "Canary's head/hair palette; its skin entries also colour the girls' arms and legs.");
      grp("Body (girls)", "look.girl.body.", LOOK_NAMES.body, shared);
      grp("Northfield uniform (girls, blue school)", "look.girl.uniform.0.", LOOK_NAMES.uniform, shared);
      grp("Suncrest uniform (girls, orange school)", "look.girl.uniform.1.", LOOK_NAMES.uniform, shared);
    }
    return out;
  }
  // Physics tab: loose-object motion, material strength, breakable surfaces.
  function physicsGroups() {
    const T = FT.Tuning, ok = i => T.exists(i.path) && typeof T.get(i.path) === "number";
    const it = (path, name, help, unit, min, max, step) => ({ ...P(path.split(".").pop(), name, help, unit, min, max, step), path });
    const mats = Object.keys(FT.STRENGTH || {});
    return [
      { group: "Object motion", note: "Every loose object (desks, chairs, balls, cans…). Fighters have their own gravity in the Character tab.", items: [
        it("physics.gravity", "Gravity", "Added to an airborne object's fall speed every frame.", "px/frame²", 0, 2, .01),
        it("physics.ledGravity", "LED gravity", "Gravity for thrown LED lights (they float a little).", "px/frame²", 0, 2, .01),
        it("physics.maxFall", "Maximum fall speed", "Terminal speed of a falling object (a faster throw keeps its speed).", "px/frame", 4, 40, .5),
        it("physics.slide", "Ground friction scale", "How strongly the floor slows a sliding object (times the object's own friction).", "×", 0, 2, .01),
        it("physics.slideBase", "Ground friction base", "Slowing every sliding object gets regardless of its friction.", "px/frame", 0, .5, .005),
        it("physics.spillGrip", "Grip on spills", "Friction left on a wet spill (0 = ice, 1 = dry floor).", "×", 0, 1, .01)].filter(ok) },
      { group: "Material strength", note: "Impact (mass × speed) below which an object of this material takes no damage. 9999 = unbreakable.", items: mats.map(m => it("material." + m, m[0].toUpperCase() + m.slice(1), "Damage threshold for " + m + " objects.", "impact", 0, 9999, 1)).filter(ok) },
      { group: "Breakable surfaces", note: "Impact needed to break windows, skylights and breakable floors.", items: [
        it("breakable.window", "Windows", "", "impact", 0, 1000, 1), it("breakable.skylight", "Skylights", "", "impact", 0, 1000, 1), it("breakable.floor", "Breakable floors", "", "impact", 0, 1000, 1)].filter(ok) }
    ].filter(g => g.items.length);
  }
  // VFX Workshop multipliers (effects.<all|eventType>.<k>).
  function effectGroups(t, title) {
    const pre = "effects." + t + ".", it = (k, name, help, min, max, step) => ({ ...P(k, name, help, "×", min, max, step), path: pre + k });
    const items = [it("amount", "Particle amount", "How many sparks, shards and dust puffs.", 0, 4, .05), it("speed", "Particle speed", "How far particles fly.", 0, 4, .05),
      it("size", "Ring size", "Size of shock rings.", 0, 4, .05), it("shake", "Screen shake", "Camera shake strength (also scaled by the player's shake setting).", 0, 4, .05), it("text", "Text size", "Size of pop-up words (PARRY, CLASH, SLAM!). 0 hides them.", 0, 3, .05)];
    return [{ group: title, items: items.filter(i => FT.Tuning.exists(i.path)) }].filter(g => g.items.length);
  }
  // Key timing for one attack's key set. d = { src, family, style, barrage, kid, spec, keyNames, keyIds }.
  function transitionGroups(move, key) {
    if (move.src !== "canary") return [];
    const id = move.keyIds?.[key] ?? String(key);
    const path = id.startsWith("e") ? "anim.canaryExtra." + move.kid + "." + id + ".bias" : "anim.canaryEase." + move.kid + "." + id;
    return [{group: "Transition into this key", items: [{
      ...P("bias", "Timing bias", "Scrub between the previous key and this key. Below 1 moves sooner; above 1 holds back. 1 uses the authored curve.", "×", .25, 4, .05), path
    }]}];
  }
  function timingGroups(d) {
    const T = FT.Tuning, items = [], num = p => T.exists(p) && typeof T.get(p) === "number";
    if (d.src === "harrison") {
      const pre = "anim.harrisonTime." + d.family + "." + d.style + "." + (d.barrage ? "barrage" : "single") + ".", v = k => T.get(pre + k);
      items.push({ ...P("load", "Load key at", "When the wind-up (load) key is reached, as a share of the startup: 0.3 = 30% of the way to the hit.", "share", .05, +(v("chamber") - .05).toFixed(2), .01), path: pre + "load" },
        { ...P("chamber", "Chamber key at", "When the chamber key is reached, as a share of the startup. After it the strike snaps to contact.", "share", +(v("load") + .05).toFixed(2), .95, .01), path: pre + "chamber" },
        { ...P("recovery", "Recovery key at", "When the recovery key is reached, as a share of the recovery frames (after it the fighter settles back to stance).", "share", .1, .9, .01), path: pre + "recovery" });
      return [{ group: "Key timing (" + (d.barrage ? "strings" : "single hits") + " using these poses)", note: "Contact and follow-through sit on the attack's frame data (Attacks tab: startup and active frames). These shares apply to every " + (d.barrage ? "string" : "single-hit attack") + " that uses the " + d.family + " “" + d.style + "” poses.", items: items.filter(i => num(i.path)) }];
    }
    if (d.src === "canary") {
      const pre = "anim.canaryTime." + d.kid + ".";
      d.keyNames.forEach((n, i) => { const id = d.keyIds?.[i] ?? String(i);
        if(id.startsWith("e")){const path="anim.canaryExtra."+d.kid+"."+id+".fraction";items.push({...P(id,n+" position","Fraction between the two original surrounding keys. Keys can cross; equal fractions receive a tiny deterministic separation.","share",.1,.9,.01),path});return;}
        const p = pre + id; if (!num(p)) return; const t = T.get(p), index=Number(id), prev = num(pre + (index - 1)) ? T.get(pre + (index - 1)) : (t < 1 ? 0 : 1), next = num(pre + (index + 1)) ? T.get(pre + (index + 1)) : (t < 1 ? 1 : 2);
        items.push({ ...P(id, n + " time", t < 1 ? "0 = start of the attack, 1 = the hit (contact). Share of the startup frames." : "1 = the hit (contact), 2 = back in stance. Share of the active + recovery frames.", "0–2", +(prev + .01).toFixed(2), +(next - .01).toFixed(2), .01), path: p }); });
      return [{ group: "Key timing", note: "Where each key sits on the attack's timeline. Contact is always at 1 (the first active frame). A key stays between its neighbours." + (d.shared ? " Shared with " + d.shared + "." : ""), items }];
    }
    const pre = "anim.attackTime." + d.spec + ".";
    const count = c => d.keyIds.filter(k => k[0] === c).length;   // a lone wind-up / follow-through key has nothing to share
    d.keyIds.forEach((k, i) => { const p = pre + k; if (num(p) && count(k[0]) > 1) items.push({ ...P(k, d.keyNames[i] + " length", k[0] === "a" ? "Relative length of this wind-up key: the wind-up keys share the startup frames in proportion (the first one always starts the attack)." : "Relative length of this follow-through key: the follow-through keys share the frames after the hit in proportion (the last one always ends the attack).", "share", .05, 10, .05), path: p }); });
    if (!items.length) return [];
    return [{ group: "Key timing", note: "Release (smear) is always the frame before the hit and Contact the first active frame. Lengths are relative: making one key longer moves the keys after it later.", items }];
  }
  // Which kinds of attack share a style (decides which pose values can have an effect).
  function styleUsers(fam, style) {
    const u = { ground: false, air: false, single: false, ids: [] };
    for (const [id, m] of Object.entries(FT.fighters.dummy?.moves || {})) {
      if (!m?.kinetic || !FT.CanaryAnim?.harrisonStyle) continue; const s = FT.CanaryAnim.harrisonStyle(id, m);
      if (s.family !== fam || s.style !== style) continue; u.ids.push(id); if (m.air) u.air = true; else u.ground = true; if (m.kinetic !== "barrage") u.single = true;
    }
    return u;
  }
  // Physical objects (sim.js KINDS): props.<kind>.<field>.
  const propName = k => k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^courtyardtable$/, "courtyard table").replace(/^./, c => c.toUpperCase());
  function propGroups(kind) {
    const pre = "props." + kind + ".";
    return [{ group: propName(kind) + " (every " + propName(kind).toLowerCase() + ")", note: "Changes every object of this kind. Objects already in the room update now; durability applies to undamaged ones.", items: [
      { ...P("mass", "Weight", "How heavy it is: heavier objects are harder to knock away, hit harder when thrown and are slower to carry.", "", .1, 60, .1), path: pre + "mass" },
      { ...P("hp", "Durability", "Damage it takes before breaking.", "hp", 1, 400, 1), path: pre + "hp" },
      { ...P("bounce", "Bounciness", "0 = dead stop on impact, 1 = bounces back with full speed.", "", 0, 1, .01), path: pre + "bounce" },
      { ...P("friction", "Friction", "How quickly it stops sliding along the floor. Higher = grippier.", "", 0, 1.5, .01), path: pre + "friction" }].filter(i => FT.Tuning.exists(i.path)) }];
  }
  // Doors and ladders are part of the walls and roof; their rules (not their positions) are editable.
  function doorGroups() {
    return [{ group: "Doors (every door)", note: "Rules shared by every door in the game. 60 frames = 1 second.", items: [
      { ...P("hp", "Hits to break", "How many hits a closed door takes before it bursts open (a strong level-3 hit counts twice).", "hits", 1, 12, 1), path: "doors.hp" },
      { ...P("openFrames", "Stays open", "How long a door stays open after someone walks through it.", "frames", 6, 240, 1), path: "doors.openFrames" },
      { ...P("slamFrames", "Slammed open for", "How long a door knocked open by a body or object stays open before it swings shut (and a broken door is rebuilt).", "frames", 10, 600, 1), path: "doors.slamFrames" },
      { ...P("cooldown", "Slam cooldown", "After a slam, how long before the same door can be slammed again.", "frames", 0, 120, 1), path: "doors.cooldown" },
      { ...P("slamSpeed", "Body slam speed", "How fast a fighter must be knocked into a door (while in hitstun) to slam it open.", "px/frame", 2, 30, .1), path: "doors.slamSpeed" },
      { ...P("propSlam", "Object slam force", "Weight × speed a thrown or knocked object needs to slam a door open.", "", 10, 400, 1), path: "doors.propSlam" },
      { ...P("smash", "Object smash force", "Weight × speed a heavy object (weight 10+) needs to smash straight through (breaks the door and its glass).", "", 20, 600, 1), path: "doors.smash" },
      { ...P("glassSpeed", "Glass-breaking speed", "Impact speed that also shatters the door's window.", "px/frame", 2, 40, .1), path: "doors.glassSpeed" }].filter(i => FT.Tuning.exists(i.path)) }];
  }
  // One door's own values. inherit = the shared value it uses while it has none of its own.
  function doorOwnGroups(set, id) {
    const pre = "door." + set + "." + id + ".";
    const items = doorGroups()[0].items.map(it => ({ ...it, path: pre + it.key, inherit: it.path }));
    items.unshift({ ...P("locked", "Locked", "1 = nobody can open it by hand (it says LOCKED). It can still be slammed or broken open, and bots break through it. 0 = a normal door.", "0/1", 0, 1, 1), path: pre + "locked", inherit: 0 });
    return [{ group: "This door only", note: "Grey values follow the shared door rules below. Change one to give this door its own value; ⌂ goes back to the shared value.", items: items.filter(i => FT.Tuning.exists(i.path)) }];
  }
  // One ladder's / rope's own values; grey = follows the shared climbing rule (for ropes, the rope rules).
  function ladderOwnGroups(set, i, kind) {
    const pre = "ladder." + set + "." + i + ".", rope = kind === "rope";
    const items = [
      { ...P("speed", "Climb speed", "Multiplies every fighter's climb speed on this " + (rope ? "rope" : "ladder") + " (1 = normal).", "×", .2, 3, .01), path: pre + "speed", inherit: rope ? "climb.ropeSpeed" : 1 },
      { ...P("reach", "Grab distance", "How far from its centre you can be and still grab it. Bots line up within 12 px, so it can't go below 12.", "px", 12, 60, 1), path: pre + "reach", inherit: "climb.reach" },
      { ...P("jumpUp", "Jump-off height", "Upward speed when you jump off it.", "px/frame", 0, 20, .1), path: pre + "jumpUp", inherit: "climb.jumpUp" },
      { ...P("jumpSide", "Jump-off push", "Sideways speed when you jump off it holding a direction.", "px/frame", 0, 20, .1), path: pre + "jumpSide", inherit: rope ? "climb.ropeJumpSide" : "climb.jumpSide" }];
    return [{ group: rope ? "This rope only" : "This ladder only", note: "Grey values follow the shared climbing rules below. Change one to give just this " + (rope ? "rope" : "ladder") + " its own value; ⌂ goes back to the shared value.", items: items.filter(it => FT.Tuning.exists(it.path)) }];
  }
  function climbGroups() {
    const chars = Object.keys(FT.fighters || {}).filter(c => FT.fighters[c]?.moves && FT.Tuning.exists("fighters." + c + ".climbSpeed"));
    return [{ group: "Ladders and ropes", note: "Roof hatch and fire-escape ladders, and ropes. 60 frames = 1 second.", items: [
      ...chars.map(c => ({ ...P("climbSpeed", "Climb speed · " + (FT.fighters[c].name || c), "How fast " + (FT.fighters[c].name || c) + " climbs up and down.", "px/frame", .5, 12, .1), path: "fighters." + c + ".climbSpeed" })),
      { ...P("reach", "Grab distance", "How far from the ladder's centre you can be and still grab it. Bots line up within 12 px, so it can't go below 12.", "px", 12, 60, 1), path: "climb.reach" },
      { ...P("ropeSpeed", "Rope speed", "Climbing speed on ropes compared with ladders (1 = same).", "×", .2, 2, .01), path: "climb.ropeSpeed" },
      { ...P("jumpUp", "Jump-off height", "Upward speed when you jump off a ladder or rope.", "px/frame", 0, 20, .1), path: "climb.jumpUp" },
      { ...P("jumpSide", "Jump-off push (ladder)", "Sideways speed when you jump off a ladder holding a direction.", "px/frame", 0, 20, .1), path: "climb.jumpSide" },
      { ...P("ropeJumpSide", "Jump-off push (rope)", "Sideways speed when you jump off a rope holding a direction.", "px/frame", 0, 20, .1), path: "climb.ropeJumpSide" }].filter(i => FT.Tuning.exists(i.path)) }];
  }
  function charGroups(char) {
    const gs = movement.map(gr => ({ group: gr.group, items: gr.items.map(it => ({ ...it, path: "fighters." + char + "." + it.key })) }));
    if (FT.fighters[char]?.wood) gs.push({ group: momentum.group, items: momentum.items.map(it => ({ ...it, path: "fighters." + char + "." + it.key })) });
    return gs.map(gr => ({ ...gr, items: gr.items.filter(it => FT.Tuning.exists(it.path)) })).filter(gr => gr.items.length);
  }
  function attackList(char) {
    const ms = FT.fighters[char]?.moves || {};
    return Object.entries(ms).filter(([, m]) => m && m.name && Array.isArray(m.hit) && m.hit.length).map(([id, m]) => ({ id, name: m.name, air: !!m.air, pulses: m.hit.length, kind: m.kinetic || "" }));
  }
  function attackGroups(char, id) {
    const m = FT.fighters[char]?.moves?.[id]; if (!m) return [];
    // Canary's hand-authored hitboxes are baked from her animation; editing m.hit would not change them.
    const baked = !!m.bakedHit;
    return attackFields.filter(gr => !(baked && /Hitbox/.test(gr.group))).map(gr => ({ group: gr.group, items: gr.items.map(it => ({ ...it, path: "fighters." + char + ".moves." + id + "." + it.key })).filter(it => FT.Tuning.exists(it.path)) })).filter(gr => gr.items.length);
  }
  function lensGroups(kind) {
    const fields = [
      P("radius", "Radius", "Scales the lens around the event.", U.mult, .25, 2, .05),
      P("strength", "Strength", "Scales distortion. Zero hides this lens.", U.mult, 0, 1, .05),
      P("duration", "Duration", "Scales the lifetime of newly triggered lenses.", U.mult, .25, 3, .05)
    ];
    return [{group:kind === "exchange" ? "Momentum exchange" : "Time resume",
      items:fields.map(it => ({...it,path:"vfx."+kind+"."+it.key}))}];
  }
  function soundGroups(key) { return [{ group: "Sound: " + key, items: soundFields.map(it => ({ ...it, path: "sound." + key + "." + it.key })) }]; }
  FT.CreatorRegistry = { U, charGroups, attackList, attackGroups, runProfiles, soundGroups, mixGroups, abilityGroups, poseGroups, keyPoseGroups, libPoseGroups, lookGroups, physicsGroups, effectGroups, timingGroups, transitionGroups, lensGroups, styleUsers, propGroups, propName, doorGroups, doorOwnGroups, ladderOwnGroups, climbGroups, KEY_NAMES, TAGS: [
    ["", "no tag"], ["manual", "Manually authored"], ["ai", "AI-assisted"], ["experimental", "Experimental"], ["intentional", "Intentional (keep, even if odd)"],
    ["protected", "Protected (do not change without me)"], ["investigate", "Under investigation"], ["bug", "Known destructive bug"]] };
})(window);
