/* Before the Bell — the hub mode. The game itself is the menu: you wake in a bedroom, run the route to
   Classroom 114 on the real FightTab engine, and every old menu function lives somewhere in the world.

   Game.mode stays "match" (the sim loop, renderer, input and net code are all reused untouched); a
   hub world is an ordinary practice-mode World built on the swapped hub campus. Game.hub is the state object. */
(function (g) {
  "use strict";
  const FT = g.FT, { B, clamp } = FT.util, K = FT.PixKit, L = FT.HubLayout;
  const G = () => FT.Game;
  const KEY = "fighttab.hub";
  const BELL_MS = 60000, FIRST_BELL_MS = 45000, EARLY_MS = 35000, START_MIN = 7 * 60 + 44, MIN_PER_S = 16 / 60;
  const HAIR = { canary: "#f7d884", dummy: "#5b3a25", janny: "#68452f" };
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} } };
  let titleSeen = false;
  let S = null;

  // Morning is a personal challenge, not the authoritative rivalry match clock.
  FT.morningClockPaused = (w,f) => !!(f?.char==="canary" && (w.stops.some(s=>s.owner===f.id&&s.t>0)||w.roomResuming(f.room)));
  FT.HubInfo = {
    history: [
      { v: "1.19.66 — Kinetic Contact", t: "Momentum through contact", items: ["Harrison: Q/P taunt; E/; self momentum", "Strikes redirect props; pickups bank motion; throws release it", "Echoes can strike props with finite reserved momentum"] },
      { v: "1.19.32 — Kinetic Paper", t: "Two-button powers and game feel", items: ["Harrison: Q target / E self; tap store, hold release", "Janny: Q copy / E recall", "Character-specific HUD and kinetic / paper feedback"] },
      { v: "1.19.36 — Track Overdrive", t: "Harrison speed now sells the madness", items: ["Cadence timings appear as a projected stride at the perfect input location", "A red / blue relativistic lens kicks in at high speed with space-tear VFX", "New layered cadence cues use the uploaded critical-hit sound and a lower-tier matched variant"] },
      { v: "1.19.31 — Momentum Clarity", t: "Store sprint momentum reliably", items: ["E stores self even with Shift held", "Guard + E releases; interact + E swaps", "Visible stop and larger vector feedback"] },
      { v: "1.19.13 — Art Direction", t: "Room art and visual composition", items: ["Editable room layout and lighting layers", "Bedroom, Main Hall and clubroom art pass", "Physics and object stats unchanged"] },
      { v: "1.19.12 — Art Studio", t: "A new pixel art workflow", items: ["Editable visual-only prop sprites", "Improved bedroom details", "Environment editor and room inspector; gameplay unchanged"] },
      { v: "1.19.11 — Paper Flick", t: "Janny copies character gear", items: ["Bounce pad, wheelboard, trombone and whoopee cushion", "Compact paper-toss animation and feedback"] },
      { v: "1.19.10 — Guided Notes", t: "Easier targeting and recall", items: ["Guided sticky notes and contact placement", "Release E to recall; neutral hold recalls newest pair", "Color-coded twin trackers"] },
      { v: "1.19.9 — Awareness", t: "See the room before it moves", items: ["Half-second awareness window with buffered responses", "Canary stops the morning clock", "Original sound behavior restored"] },
      { v: "1.19.8 — Time Skip", t: "Time resumes more quickly", items: ["0.2-second resume lock", "Frozen sound suppression and immediate live view on thaw"] },
      { v: "1.19.7 — Frozen Doorways", t: "Still Hour becomes visible from outside a frozen room", items: ["Frozen door leaves use the same Still Hour color grade", "Door openings and room timing are preserved"] },
      { v: "1.19.6 — Sticky Flight", t: "Janny throws notes; Canary’s spiral returns", items: ["Throw sticky notes at physical props", "Both recalled bodies damage fighters in their path", "Restored compact watch spiral", "Only attached colors appear in the selector", "Bot matches draft unique fighters per school"] },
      { v: "1.19.5 — Janny", t: "Janny joins FightTab", items: ["Eight sticky-note colors", "Hold E and press a direction to recall the matching pair"] },
      { v: "1.19.4 — Conservation of Motion", t: "Harrison banks and redirects motion", items: ["E swaps momentum; S/W + E bank self/object", "Shift/I + E release into self/object with directional aim", "No gameplay bank cap or cooldown"] },
      { v: "1.19.0 — Before the Bell", t: "the main menu became a place", items: ["Wake up in a bedroom, pick your fighter from the bed, run to class", "House, Linden Court, Main Street and the school grounds are real, walkable segments", "Settings, controls, credits, training and bot matches live in the world", "A segment manager warms neighbouring areas and frees distant ones", "The classic menu is still one click away from the pause screen"] },
      { v: "1.18.x — Stillwater", t: "campus, characters and motion", items: ["Reforged characters, hair and cloth", "Exact-output rendering optimizations", "Time stop, props, destruction and CTF rivalry"] }
    ],
    mechanics: {
      janny: ["<b>Q</b> to throw a guided sticky note; hold to select and aim", "<b>Tap E</b> to recall the targeted pair; hold E for the eight-color selector", "<b>W / WD / D / DS / S / SA / A / AW</b> selects a pair; release E to recall. No direction recalls the latest", "Recalled props can strike anyone, including yourself; colors free after reunion or a miss"],
      canary: ["<b>Run</b> A / D · <b>Jump</b> Space (once more in the air)", "<b>Shift</b> dash on the ground, air-dash in the air; hold Shift + a direction to sprint", "<b>S</b> while running slides under tables and over gaps", "<b>Hold E</b> revs the watch; release to bank, tap to stop time", "<b>F</b> interacts: doors, props, and the hot-spots around school", "Walls: slide, kick off, mantle ledges; ladders and rope climb"],
      dummy: ["<b>Momentum</b> — speed builds from running and feeds your attacks", "<b>Q / P</b> captures momentum; hold to absorb incoming motion. Strikes redirect objects, grabs bank motion, throws release it", "<b>E / ;</b> releases or redirects momentum; hold to steer without slowing travel", "WASD aims the release. Time Q to the bright cadence notch (16–20 frames), then tap E.", "<b>O</b> Kinetic Punch · side: gym scooter · down: grab counter · up: springboard bounce", "Springboard stays until the next successful Up Special; <b>F</b> retrieves a settled scooter", "Same run, slide, dash and wall rules as everyone"]
    }
  };

  // ------------------------------------------------------------------ interactables
  // Robotics Lab = the clubroom: the in-world front end of the existing lobby protocol (host / join / ready / start).
  const CLUB = { leave: 3258, couch: 3312, map: 3385, chalk: 3490, sheet: 3572, notice: 3640, computer: 3722, bell: 3776, floor: -540 };
  const inRoom = () => !!G().net?.room;
  function objects() {
    const f2 = L.FLOOR2, HL = 1280, CLD = 3240, EX = 4400;
    return [
      { id: "bed", x: L.BEDX, y: f2, r: 90, seg: "bedroom", label: "Bed", sub: "change character", act: () => Hub.toBed() },
      { id: "alarm", x: (L.NIGHT0 + L.NIGHT1) / 2, y: f2, r: 34, seg: "bedroom", label: "Alarm clock", sub: "silence it", when: () => S.alarm, act: () => { S.alarm = false; ping(); } },
      { id: "computer", x: L.DESK0 + 24, y: f2, r: 26, seg: "bedroom", label: "Computer", sub: "settings", act: () => Hub.screen("settings") },
      { id: "notebook", x: L.DESK0 - 4, y: f2, r: 22, seg: "bedroom", label: "Notebook", sub: "controls", act: () => Hub.screen("controls") },
      { id: "yearbook", x: HL + 420, y: 0, r: 80, label: "School yearbook", sub: "credits", act: () => Hub.screen("credits") },
      { id: "directory", x: HL + 240, y: 0, r: 64, label: "Directory", sub: "where everything is", act: () => Hub.screen("clubmap") },
      { id: "paper", x: HL + 640, y: 0, r: 80, label: "School newspaper", sub: "update history", act: () => Hub.screen("history") },
      { id: "library", x: HL + 330, y: -540, r: 90, label: "Library shelves", sub: "how everyone moves", act: () => Hub.screen("mechanics") },
      { id: "gym", x: 640, y: 0, r: 120, label: "Gym", sub: "training room", act: () => Hub.run(() => FT.UI.act("practice")) },
      { id: "roof", x: CLD + 500, y: -1080, r: 120, label: "Rooftop", sub: "free practice + tools", act: () => Hub.run(() => { FT.UI.act("practice"); const Gm = G(); if (Gm.practice) { Gm.practice.tools = true; FT.UI.show("tools"); } }) },
      { id: "court", x: EX + 500, y: 0, r: 110, label: "Courtyard", sub: "bot match", act: () => Hub.screen("setup") },
      { id: "sheet", x: CLUB.sheet, y: -540, r: 30, label: "Registration sheet", sub: () => inRoom() ? "see the room" : "host a room", act: () => inRoom() ? Hub.screen("lobby") : Hub.screen("online", { lan: false }) },
      { id: "club", x: CLUB.computer, y: -540, r: 36, label: "Club computer", sub: () => inRoom() ? "see the room" : "join with a code", act: () => inRoom() ? Hub.screen("lobby") : Hub.screen("online", { lan: false }) },
      { id: "notice", x: CLUB.notice, y: -540, r: 32, label: "Noticeboard", sub: () => inRoom() ? "who is here" : "split-screen versus", act: () => inRoom() ? Hub.screen("lobby") : Hub.run(() => G().toClassicMenu("versus")) },
      { id: "chalk", x: CLUB.chalk, y: -540, r: 46, label: "Chalkboard", sub: "match rules", act: () => Hub.screen("rules") },
      { id: "map", x: CLUB.map, y: -540, r: 36, label: "School map", sub: "where to, and shortcuts", act: () => Hub.screen("clubmap") },
      { id: "bell", x: CLUB.bell, y: -540, r: 34, label: "Club bell", sub: () => { const n = G().net; return !n ? "ring it from inside a room" : n.host ? "start the match" : n.readyMe ? "stand down" : "ready up"; }, act: () => ringClubBell() },
      { id: "couch", x: CLUB.couch, y: -540, r: 34, label: "Couch", sub: () => inRoom() ? "wait for the bell" : "no room yet", act: () => { if (inRoom()) Hub.screen("lobby"); else Hub.say("Take a seat — host or join a room first."); } },
      { id: "leave", x: CLUB.leave, y: -540, r: 22, label: "Door", sub: "leave the room", when: () => inRoom(), act: () => { G().endNet(); Hub.say("You left the room."); ping(); } },
      { id: "desk", x: L.CLASS_DESK, y: 0, r: 60, label: "Your desk", sub: "take a seat", when: () => S.phase === "morning", act: () => arrive() }
    ];
  }

  // ------------------------------------------------------------------ state helpers
  const fighter = () => G().world?.fighters.find(f => f.seat === 0);
  const seg = () => FT.Segments.active?.id;
  function ringClubBell() {
    const Gm = G(), n = Gm.net; S.bellT = 40; bellStrike(1);
    if (!n) { Hub.say("The bell starts matches — host or join a room first."); return; }
    if (n.host) { setTimeout(() => { const err = Gm.hostStart(); Hub.say(err || "Bell rung — starting!"); }, 0); return; }   // never swap worlds inside a sim step
    n.readyMe = !n.readyMe; Gm.sendReady(n.readyMe); Hub.say(n.readyMe ? "You're ready." : "Not ready.");
  }
  function ping() { FT.Audio.SFX?.ui?.(); }
  function place(x, y) {
    const w = G().world, f = fighter(); if (!f) return;
    try { FT.Fighter.dropCarry(w, f); } catch (_) {}
    f.x = f.px = x; f.y = f.py = y; f.vx = f.vy = 0; f.state = "stand"; f.grounded = true; f.ground = null; f.hp = 100; f.ladder = -1;
    f.room = w.roomAt(x, y - 30); FT.Input.clear();
    for (const r of G().renderers) { r.cam.init = false; }
  }
  function swapChar(id) {
    const Gm = G(), w = Gm.world, old = fighter(), idx = w.fighters.indexOf(old);
    const name = FT.fighters[id].name;
    const fresh = w.addFighter({ seat: 0, team: 0, label: name, name, char: id, cpu: false, human: true });
    w.fighters.pop(); w.fighters[idx] = fresh; fresh.x = fresh.px = old.x; fresh.y = fresh.py = old.y; fresh.grounded = true;
    Gm.seats[0].char = id; Gm.seats[0].name = name; Gm.settings.char = id; Gm.saveSettings();
    for (const r of Gm.renderers) r.motionWorld = null;
  }
  const charIds = () => Object.keys(FT.fighters).filter(id => FT.fighters[id]?.name);
  function cycle(d) {
    const ids = charIds(), cur = Math.max(0, ids.indexOf(FT.characterId(G().settings.char))), next = ids[(cur + d + ids.length) % ids.length];
    swapChar(next); place(L.BEDX, L.BEDTOP); S.nameT = 90; tick(660 + d * 90, 660 + d * 90, .05, .06);
  }
  const tick = (a, b, dur, pk) => FT.Audio.fx?.ready() && FT.Audio.fx.tone("triangle", a, b, dur, pk);
  function begin() {
    S.phase = "wake"; S.wake = 0; S.alarm = true; S.alarmT = 0; S.ms = 0; S.warned = S.bell = false; S.result = null; S.card = 0; S.timing = false;
    const st = store.get(); S.best = st.best || {};
  }
  function arrive() {
    if (!S.timing || S.result) return;
    const t = S.ms, tag = t <= EARLY_MS ? "early" : t <= BELL_MS ? "on time" : "late";
    const cid = FT.characterId(G().settings.char), st = store.get(); st.best = st.best || {};
    const pb = !(st.best[cid] <= t); if (pb) st.best[cid] = Math.round(t); st.done = true; store.set(st);
    S.result = { t, tag, pb, best: st.best[cid] }; S.card = 60 * 9; S.timing = false; S.phase = "free"; S.done = true; S.best = st.best;
    FT.Audio.music("menu"); FT.Audio.urgency(0);
    const ok = FT.Audio.fx?.ready();
    if (ok) { const f = FT.Audio.fx; if (tag === "late") { f.tone("sawtooth", 196, 130, .5, .06); f.tone("sawtooth", 175, 110, .6, .05, .25); } else { [523, 659, 784, tag === "early" ? 1047 : 880].forEach((n, i) => f.tone("triangle", n, n, .35, .07, i * .09)); } }
  }
  function bellStrike(n = 3) { const f = FT.Audio.fx; if (!f?.ready()) return; for (let i = 0; i < n; i++) { f.tone("sine", 523, 520, 1.9, .16, i * .55); f.tone("sine", 1046, 1040, 1.2, .07, i * .55); f.tone("triangle", 1568, 1560, .5, .03, i * .55); } }
  function alarmBeep() { const f = FT.Audio.fx; if (!f?.ready()) return; f.tone("square", 1760, 1760, .06, .045); f.tone("square", 1760, 1760, .06, .045, .11); }
  function chirp() { const f = FT.Audio.fx; if (!f?.ready()) return; const b = 2400 + Math.random() * 900; f.tone("sine", b, b + 500, .07, .018); f.tone("sine", b + 300, b - 200, .09, .016, .1); if (Math.random() < .5) f.tone("sine", b + 600, b + 100, .06, .014, .22); }

  // ------------------------------------------------------------------ public API
  const Hub = {
    enter(opts = {}) {
      const Gm = G(), saved = store.get();
      Gm.endNet();
      if (Gm.hub) Hub.leave();
      FT.CampusSet.use("hub"); FT.Segments.reset();
      const cid = FT.characterId(Gm.settings.char), name = FT.fighters[cid].name;
      const w = new FT.World({ seed: 11, mode: "practice", timeLimit: 8 * 3600 });
      const seat = { seat: 0, team: 0, name, char: cid, ctrl: "kb1+pad" };
      w.addFighter({ seat: 0, team: 0, label: name, name, char: cid, cpu: false, human: true });
      S = { phase: "sleep", t: 0, ms: 0, timing: false, alarm: false, alarmT: 0, wake: 0, nameT: 120, fade: 1, prevBits: 0, result: null, card: 0, title: null, npcs: [], npcCd: 120, best: saved.best || {}, done: !!saved.done, afterSchool: !!opts.afterSchool, objs: objects(), birdT: 90, warned: false, bell: false, seat: 0 };
      Gm.world = w; Gm.cfg = { hub: true, seats: [seat], mode: "practice" }; Gm.seats = [seat]; Gm.bots = {}; Gm.feed = []; Gm.results = null; Gm.paused = false;
      Gm.locals = [seat]; Gm.renderers = [new FT.Renderer(Gm.cv, Gm.settings)]; Gm.mode = "match"; Gm.practice = null; Gm.mapOpen = false;
      Gm.hub = S; Gm.hubOverlay = false; Gm.settings.hitboxes = false;
      FT.Input.clear(); FT.UI.clearStack?.(); FT.UI.show(null); FT.Audio.resetEffects();
      Gm.acc = 0; Gm.last = performance.now(); Gm.renderPacer.reset(); Gm.fpsSample = null;
      FT.Segments.on(onSegment);
      if (opts.afterSchool) { place(4760, 0); S.phase = "free"; S.afterSchool = true; FT.Audio.music("menu"); }
      else { place(L.BEDX, L.BEDTOP); FT.Audio.music("off"); }
      FT.Segments.update(fighter().x, fighter().y - 30);
      return S;
    },
    leave() { const Gm = G(); if (!Gm.hub) return; Gm.hub = null; Gm.hubOverlay = false; FT.Segments.listeners.length = 0; FT.Segments.reset(); FT.Audio.urgency(0); S = null; },
    screen(name, opts) { const Gm = G(); Gm.paused = true; Gm.hubOverlay = true; FT.UI.clearStack(); FT.Input.clear(); FT.UI.show(name, opts); },
    run(fn) { const Gm = G(); Gm.hubOverlay = false; Gm.paused = false; setTimeout(fn, 0); /* never swap campus/world in the middle of a sim step */ },
    canWarp() { return !!S?.done; },
    say(msg) { if (S) { S.toast = msg; S.toastT = 180; } },
    warpTo(id) {
      if (!S?.done) return;
      const at = { bedroom: [L.PART_X + 70, L.FLOOR2], house: [L.HOME0 + 300, 0], neighbourhood: [L.TITLE_X - 200, 0], mainstreet: [6300, 0], grounds: [4900, 0], school: [1500, 0] }[id];
      if (!at) return;
      fadeTo(() => { place(at[0], at[1]); S.phase = "free"; S.timing = false; S.alarm = false; S.afterSchool = true; FT.Audio.music("menu"); clearNpcs(); });
    },
    toBed() {
      fadeTo(() => { const f = fighter(); S.phase = "sleep"; S.timing = false; S.alarm = false; S.ms = 0; S.result = null; S.card = 0; S.afterSchool = false; S.warned = S.bell = false;
        S.bedMode = "asleep"; place(L.BEDX, L.BEDTOP); S.nameT = 120; FT.Audio.music("off"); FT.Audio.urgency(0); clearNpcs(); });
    },
    warp(where) { fadeTo(() => { if (where === "school") { place(4760, 0); S.phase = "free"; S.timing = false; S.alarm = false; S.afterSchool = true; FT.Audio.music("menu"); clearNpcs(); } }); },
    recover() {
      const f = fighter(), id = seg() || "house";
      const safe = { bedroom: [L.PART_X + 70, L.FLOOR2], house: [L.HOME0 + 300, 0], neighbourhood: [Math.min(Math.max(f.x, 7400), 10500), 0], mainstreet: [Math.min(Math.max(f.x, 5600), 7100), 0], grounds: [4900, 0], school: [Math.min(Math.max(f.x, 300), 4000), 0] }[id] || [4760, 0];
      if (id === "school" && f.y < -300) { safe[1] = f.y > -700 ? -540 : f.y > -900 ? 0 : -1080; }
      place(safe[0], safe[1]);
    },
    // ---- input
    filter(bits, w, f) {
      if (!S || !f) return bits;
      const edge = bits & ~S.prevBits; S.prevBits = bits;
      if (S.fade > .5) return 0;
      if (S.phase === "sleep") {
        if (edge & B.left) cycle(-1); if (edge & B.right) cycle(1);
        if (edge & (B.jump | B.light | B.interact | B.medium | B.heavy | B.special)) begin();
        return 0;
      }
      if (S.phase === "wake") { if (edge & B.jump && S.wake > 14) S.skip = true; return 0; }
      const near = nearest(f);
      if (edge & B.interact && near) { near.act(); return bits & ~B.interact; }
      if (near) bits &= ~B.interact;
      // doors swing open as you run into them, so the morning never stalls on a handle
      if (f.grounded && f.state !== "door" && !(f.doorLock > 0) && bits & (B.left | B.right)) {
        for (const d of FT.campus.doors) {
          const cx = (d.x0 + d.x1) / 2;
          if (Math.abs(f.x - cx) < 52 && f.y <= d.y1 + 8 && f.y > d.y1 - 70 && ((f.x < cx && bits & B.right) || (f.x > cx && bits & B.left)) && S.t % 2 === 0) { bits |= B.interact; break; }
        }
      }
      return bits;
    },
    npcBits(w, f, s) {
      if (!f) return 0;
      let bits = B.left;
      s.stuck = (s.stuck || 0) + (Math.abs(f.x - (s.lx ?? f.x)) < .5 ? 1 : 0); s.lx = f.x; if (!(Math.abs(f.x - (s.lx2 ?? f.x)) < .5)) s.stuck = 0; s.lx2 = f.x;
      for (const o of FT.campus.solids) if ((o.kind === "hedge" || o.kind === "planter") && f.x - 150 < o.x1 && f.x > o.x0 && f.grounded) { bits |= B.jump; break; }
      if (s.stuck > 12) bits |= B.jump;
      if (f.x < L.COURT_DOOR + 10) bits |= B.dash;
      return bits;
    },
    // ---- per tick
    afterStep(w) {
      const Gm = G(), f = fighter(); if (!S || !f) return;
      S.t++;
      const bed = FT.campus.bed;
      if (S.fade > 0) S.fade = Math.max(0, S.fade - 1 / 36);
      if (f.hp < 100 && f.state !== "dead") f.hp = 100;
      if (f.state === "dead") { f.respawn = Math.min(f.respawn, 20); }
      if (S.nameT > 0) S.nameT--;
      if (S.phase === "sleep") {
        f.x = bed.x; f.y = bed.y; f.vx = f.vy = 0; f.state = "stand"; f.grounded = true; S.bedMode = "asleep";
        if (--S.birdT <= 0) { chirp(); S.birdT = 100 + (Math.random() * 260 | 0); }
      } else if (S.phase === "wake") {
        const k = ++S.wake; S.bedMode = k < 16 ? "waking" : "tossed"; S.bedK = k / 16; S.flyK = (k - 14) / 40;
        if (k < 16) { f.x = bed.x; f.y = bed.y; f.vx = f.vy = 0; f.grounded = true; f.state = "stand"; }
        else if (k === 16) { f.face = -1; f.vx = -2.3; f.vy = -6.6; f.grounded = false; f.ground = null; f.y = bed.y - 2; }
        if ((k >= 36 && f.grounded) || S.skip) {
          if (S.skip && k < 36) { f.x = L.PART_X - 60; f.y = L.FLOOR2; f.vx = f.vy = 0; f.grounded = true; f.ground = null; f.state = "stand"; f.room = w.roomAt(f.x, f.y - 30); }
          S.skip = false; S.phase = "morning"; S.timing = true; S.ms = 0; S.warned = S.bell = false;
          FT.Audio.urgency(0);
        }
      } else if (S.phase === "free" && S.afterSchool === false && S.bedMode !== "tossed") S.bedMode = "tossed";
      if (S.timing) {
        if (!FT.morningClockPaused(w,f)) S.ms += 1000 / 60;
        FT.Audio.urgency(clamp((S.ms - 4000) / 56000, 0, 1));
        if (!S.warned && S.ms >= FIRST_BELL_MS) { S.warned = true; bellStrike(1); S.toast = "FIRST BELL"; S.toastT = 120; }
        if (!S.bell && S.ms >= BELL_MS) { S.bell = true; bellStrike(3); S.toast = "THE BELL RANG — keep going, class is still open"; S.toastT = 200; }
        if (f.room === 4 && f.x < 3900 && f.grounded) arrive();
      }
      if (S.alarm) {
        if (S.t % 34 === 0) alarmBeep();
        if (seg() !== "bedroom" && S.phase !== "sleep") S.alarm = false;
        if (S.alarm && S.phase === "morning" && S.ms > 14000) S.alarm = false;
      }
      if (S.toastT > 0) S.toastT--; if (S.card > 0) S.card--; if (S.bellT > 0) S.bellT--;
      const sg = FT.Segments.update(f.x, f.y - 30);
      if (S.t % 3 === 0) FT.Segments.pump();
      if (S.phase !== "sleep" && S.t % 2 === 0) { f.hp = 100; }
      // title sequence: once per session, at the scenic moment in the neighbourhood
      if (!titleSeen && !S.afterSchool && S.timing && sg?.id === "neighbourhood" && f.x < 9620 && f.x > 9300) { titleSeen = true; S.title = { t: 0 }; FT.Audio.music("morning"); }
      if (S.title) { S.title.t++; if (S.title.t > 60 * 8) S.title = null; }
      if (S.timing && !S.title && !titleSeen === false && FT.Audio) { /* music already running */ }
      if (!S.afterSchool && S.timing && S.ms > 3000 && titleSeen === false && sg?.id !== "bedroom" && sg?.id !== "house") { /* music begins with the title */ }
      for (const r of G().renderers) r.bias = S.title ? { x: 0, y: -46 * Math.sin(Math.min(1, S.title.t / 50) * 1.5708) * Math.min(1, Math.max(0, (60 * 8 - S.title.t) / 50)) } : null;
      npcs(w, f, sg);
      // outdoor ambience
      if (S.phase !== "sleep" && (sg?.id === "neighbourhood" || sg?.id === "mainstreet") && --S.birdT <= 0) { chirp(); S.birdT = 160 + (Math.random() * 400 | 0); }
    },
    // ---- drawing
    drawOpts(w, r) {
      FT.Segments.pump();
      const f = fighter();
      const hide = new Set(); if (f && (S.phase === "sleep" || (S.phase === "wake" && S.wake < 16))) hide.add(f.id);
      return { hiddenIds: hide, noLabels: true, bgArt: (pen, v, rr) => { bgArt(pen, v); if (v.y < -540 && v.y + v.h > -1056) clubArt(pen, v); hallArt(pen, v); courtyardArt(pen, v); }, fgArt: (pen, v) => fgArt(pen, v), worldOverlay: (c, v) => worldOverlay(c, v, r) };
    },
    hud(ctx, W, H, w, me) { hud(ctx, W, H, w, me); }
  };
  FT.Hub = Hub;
  FT.HubDebug = { get S() { return S; }, begin: () => begin() };

  function onSegment(s, prev) { if (S) { S.segName = s.name; S.segT = 150; } }
  function nearest(f) {
    let best = null, bd = 1e9;
    for (const o of S.objs) {
      if (o.when && !o.when()) continue; if (o.seg && o.seg !== seg()) continue;
      const dx = Math.abs(f.x - o.x), dy = Math.abs(f.y - o.y);
      if (dx <= o.r && dy < 110 && dx < bd) { best = o; bd = dx; }
    }
    return S.phase === "morning" || S.phase === "free" ? best : null;
  }
  function fadeTo(fn) { S.fade = 1; fn(); }

  // ---- ambient students (real fighters, scripted to hurry west into the school)
  function clearNpcs() { const w = G().world; for (const n of S.npcs.slice()) removeNpc(w, n); S.npcs.length = 0; }
  function removeNpc(w, n) { const i = w.fighters.findIndex(f => f.seat === n); if (i >= 0) w.fighters.splice(i, 1); const Gm = G(), j = Gm.seats.findIndex(s => s.seat === n); if (j >= 0) Gm.seats.splice(j, 1); const k = S.npcs.indexOf(n); if (k >= 0) S.npcs.splice(k, 1); }
  function npcs(w, f, sg) {
    for (const n of S.npcs.slice()) { const nf = w.fighters.find(o => o.seat === n); if (!nf || nf.x < 4180 || Math.abs(nf.x - f.x) > 2200 || nf.y > 40) { removeNpc(w, n); continue; } nf.hp = 100; nf.inv = Math.max(nf.inv, 2); }
    if (S.phase !== "morning" || f.x < 5000 || f.x > 10500) return;
    if (--S.npcCd > 0 || S.npcs.length >= 2) return;
    S.npcCd = 220 + (Math.random() * 200 | 0);
    const seat = 20 + (S.t % 997), ids = charIds(), char = ids[(S.t >> 3) % ids.length];
    const x = clamp(f.x - 900 - (Math.random() * 300 | 0), 4700, 10400);
    const nf = w.addFighter({ seat, team: 0, label: "Student", char, cpu: false, human: false, uniform: 0, color: seat % 8 });
    nf.x = nf.px = x; nf.y = nf.py = 0; nf.face = -1; nf.room = w.roomAt(x, -30);
    G().seats.push({ seat, team: 0, name: "Student", char, ctrl: "npc" }); S.npcs.push(seat);
  }

  // ------------------------------------------------------------------ dynamic art
  const clockMin = () => START_MIN + (S.timing || S.result ? S.ms / 1000 : S.phase === "wake" ? S.wake / 60 : 0) * MIN_PER_S;
  const pad2 = n => String(n).padStart(2, "0");
  const clockStr = () => { const m = Math.floor(clockMin()); return Math.floor(m / 60) + ":" + pad2(m % 60); };
  // the Robotics Lab clubroom dressing: all hung on free wall, sized for fighters (a fighter is 72 units, 48 art px)
  function clubArt(pen, v) {
    const X = u => u / K.PX, fy = X(CLUB.floor), HP = FT.HubArt.HP, INK = K.P.ink2, ring = (S?.bellT || 0) > 0;
    if (v.x > 4400 || v.x + v.w < 3240) return;
    // school map (framed, with the walking route)
    let x0 = X(CLUB.map - 40), yy = fy - 218;
    pen.r(x0 - 1, yy - 1, 55, 38, "#5a3b27"); pen.r(x0, yy, 53, 36, "#e8dcb8");
    for (const [a, b, c, d, col] of [[3, 24, 14, 9, "#9bbf8a"], [18, 20, 12, 12, "#c9b27a"], [32, 8, 14, 10, "#9bbf8a"], [34, 24, 14, 8, "#bcd0d8"]]) pen.r(x0 + a, yy + b, c, d, col);
    pen.line(x0 + 6, yy + 29, x0 + 22, yy + 24, "#b83a3a", 1); pen.line(x0 + 22, yy + 24, x0 + 38, yy + 14, "#b83a3a", 1); pen.line(x0 + 38, yy + 14, x0 + 47, yy + 18, "#b83a3a", 1); pen.disc(x0 + 6, yy + 29, 1.5, "#b83a3a"); pen.disc(x0 + 47, yy + 18, 1.5, INK);
    pen.text("MAP", x0 + 2, yy + 2, "#5a3b27", .75);
    // chalkboard (rules)
    x0 = X(CLUB.chalk - 50); yy = fy - 226;
    pen.r(x0 - 2, yy - 2, 71, 47, "#8a5734"); pen.h(x0 - 2, yy - 2, 71, "#cc9258"); pen.r(x0, yy, 67, 43, "#27382f"); pen.r(x0, yy, 67, 1, "#324a3d");
    pen.text("RULES", x0 + 5, yy + 4, "#e9efe4", 1); for (let i = 0; i < 4; i++) pen.r(x0 + 5, yy + 14 + i * 6, 38 + (i * 13) % 20, 1, "rgba(233,239,228,.7)");
    pen.r(x0 + 5, yy + 40, 9, 2, "#e9efe4"); pen.r(x0 - 2, yy + 44, 71, 2, "#6a4128");
    // noticeboard (cork + pinned notes)
    x0 = X(CLUB.notice - 44); yy = fy - 224;
    pen.r(x0 - 2, yy - 2, 63, 41, "#6a4128"); pen.r(x0, yy, 59, 37, "#b9885a");
    for (let i = 0; i < 40; i++) pen.p(x0 + Math.floor(K.hash(i, 3, 9) * 58), yy + Math.floor(K.hash(i, 4, 9) * 36), i % 2 ? "#a2754a" : "#cfa070");
    for (const [a, b, c, d, col] of [[4, 4, 16, 13, "#f4efe3"], [24, 6, 13, 11, "#f0d36a"], [40, 3, 15, 15, "#bcd8e8"], [8, 21, 14, 12, "#e8b0b8"], [28, 22, 20, 11, "#f4efe3"]]) { pen.r(x0 + a, yy + b, c, d, col); pen.r(x0 + a + c / 2 - 1, yy + b - 1, 2, 2, "#bd3434"); pen.r(x0 + a + 2, yy + b + 3, c - 4, 1, "rgba(0,0,0,.28)"); pen.r(x0 + a + 2, yy + b + 6, c - 7, 1, "rgba(0,0,0,.2)"); }
    pen.text("VS", x0 + 30, yy + 25, "#5a3b27", .75);
    // registration clipboard on the workbench
    x0 = X(CLUB.sheet - 11); yy = fy - 75;
    pen.r(x0, yy - 1, 15, 21, "#7c5a3d"); pen.r(x0 + 1, yy, 13, 19, "#f4efe3"); pen.r(x0 + 4, yy - 2, 7, 3, "#9aa2ad");
    for (let i = 0; i < 5; i++) pen.r(x0 + 3, yy + 4 + i * 3, 9, .5, "rgba(40,50,80,.6)"); pen.r(x0 + 3, yy + 17, 5, .5, "#3478c8"); pen.v(x0 + 14.5, yy + 4, 8, "#3a2e26");
    // club bell on a wall bracket
    x0 = X(CLUB.bell); yy = fy - 190; const sw = ring ? Math.sin(S.t * .9) * (S.bellT / 40) * 3 : 0;
    pen.r(x0 - 7, yy - 6, 14, 2, "#4a4650"); pen.r(x0 - 1, yy - 5, 2, 5, "#4a4650"); pen.r(x0 - 9 + sw, yy - 1, 18, 3, "#d6a43a");
    for (let j = 0; j < 12; j++) pen.h(x0 - 8 + sw - j * .35, yy + 1 + j, 16 + j * .7, j < 2 ? "#f1d27a" : j % 3 ? "#d6a43a" : "#b8861f"); pen.disc(x0 + sw * 1.4, yy + 15, 1.5, "#8a5a1a");
    // couch by the door
    x0 = X(CLUB.couch - 44); yy = fy;
    pen.r(x0, yy - 28, 59, 24, "#a8573a"); pen.r(x0, yy - 28, 59, 3, "#cc7a58"); pen.r(x0 - 2, yy - 20, 6, 17, "#8a4430"); pen.r(x0 + 55, yy - 20, 6, 17, "#8a4430");
    pen.r(x0 + 5, yy - 18, 24, 11, "#bd6a48"); pen.r(x0 + 31, yy - 18, 24, 11, "#bd6a48"); pen.h(x0 + 5, yy - 18, 24, "#d98a68"); pen.h(x0 + 31, yy - 18, 24, "#d98a68");
    pen.r(x0 + 1, yy - 4, 3, 4, INK); pen.r(x0 + 56, yy - 4, 3, 4, INK);
  }
  // Main Hall directory: a wall board that tells a newcomer where everything is (opens the school map)
  function hallArt(pen, v) {
    const X = u => u / K.PX, HL0 = 1280;
    if (v.x > HL0 + 1120 || v.x + v.w < HL0 || v.y > -190 || v.y + v.h < -350) return;
    const fy = X(0), x0 = Math.round(X(HL0 + 240 - 46)), yy = fy - 232, W = 92, INK = K.P.ink2;
    pen.r(x0 - 3, yy - 3, W + 6, 86, "#5a3b27"); pen.h(x0 - 3, yy - 3, W + 6, "#8a5734"); pen.r(x0, yy, W, 80, "#1f3a2e"); pen.r(x0, yy, W, 1, "#2c5240");
    pen.r(x0 + 4, yy + 4, W - 8, 9, "#e8dcb8"); pen.text("DIRECTORY", x0 + 8, yy + 6, "#3a2e26", .85);
    const rows = [["<", "GYM"], [">", "CLASS 114"], [">", "STAIRS: LIBRARY"], [">", "STAIRS: ROBOTICS"], [">", "STAIRS: ROOF"], [">", "COURTYARD"]];
    rows.forEach(([a, t], i) => {
      const ry = yy + 18 + i * 10, ax = a === "<" ? x0 + 6 : x0 + W - 12;
      pen.r(ax, ry + 1, 6, 1, "#f2d27a"); if (a === "<") { pen.p(ax + 1, ry, "#f2d27a"); pen.p(ax + 1, ry + 2, "#f2d27a"); } else { pen.p(ax + 4, ry, "#f2d27a"); pen.p(ax + 4, ry + 2, "#f2d27a"); }
      pen.text(t, a === "<" ? x0 + 15 : x0 + 6, ry - 1, "#e9efe4", .75);
    });
    pen.r(x0 - 3, yy + 83, W + 6, 2, "#6a4128");
  }
  // Courtyard A-frame board: gives the "Courtyard · bot match" marker a visible object to belong to
  function courtyardArt(pen, v) {
    const X = u => Math.round(u / K.PX);
    if (v.x > 5100 || v.x + v.w < 4700 || v.y > 0 || v.y + v.h < -120) return;
    const cx = X(4900), fy = 0, INK = K.P.ink2;
    for (const d of [-11, 9]) pen.line(cx + d, fy - 22, cx + d + (d < 0 ? -3 : 3), fy, "#5a3b27", 2);
    pen.r(cx - 12, fy - 30, 25, 25, "#5a3b27"); pen.r(cx - 10, fy - 28, 21, 21, "#27382f"); pen.h(cx - 10, fy - 28, 21, "#324a3d");
    pen.text("VS", cx - 6, fy - 26, "#f2d27a", 1.5); pen.text("BOTS", cx - 7, fy - 15, "#e9efe4", .75); pen.r(cx - 7, fy - 10, 15, 1, "rgba(233,239,228,.6)");
  }
  function bgArt(pen, v) {
    const HA = FT.HubArt, X = u => Math.round(u / K.PX);
    if (v.x < L.HOME1 + 100 && v.x + v.w > L.STAIR1) {
      const mode = S.phase === "free" || S.phase === "morning" ? "tossed" : S.bedMode || "asleep";
      const fch = FT.characterId(G().settings.char);
      HA.bedding(pen, { mode, t: S.t / 60, k: S.bedK || 0, hair: HAIR[fch] || "#7a5230" });
      // alarm clock face (digits are one canvas pixel per lit dot: it is a small clock)
      const n0 = X(L.NIGHT0), nt = X(L.FLOOR2) - 19, ax = n0 + 3.5, ring = S.alarm && (S.t % 20 < 10);
      pen.r(ax + 1, nt - 7, 10, 5, ring ? "#3a0f0f" : "#12120f"); pen.text(clockStr(), ax + 1.8, nt - 6, ring ? "#ff6a6a" : "#ff9a5a", .5);
      if (ring) { pen.r(ax - 4, nt - 14, 1, 3, "#ffe08a"); pen.r(ax + 15, nt - 14, 1, 3, "#ffe08a"); pen.h(ax - 6, nt - 11, 2, "#ffe08a"); pen.h(ax + 17, nt - 11, 2, "#ffe08a"); pen.h(ax - 5, nt - 15, 2, "#ffe08a"); pen.h(ax + 16, nt - 15, 2, "#ffe08a"); }
      HA.clockFace(pen, X(L.CLOSET0 + 28), X(L.FLOOR2) - 100, 6, clockMin());
    }
    if (v.x < L.HOME1 && v.x + v.w > L.STAIR1) HA.clockFace(pen, X(L.COUNT0 + 142), X(0) - 74, 6, clockMin());
  }
  function fgArt(pen, v) { if (S.phase === "wake" && S.flyK > 0 && S.flyK < 1 && v.x < L.HOME1 + 100 && v.x + v.w > L.STAIR1) FT.HubArt.flyingCovers(pen, { k: S.flyK }); }

  const GLYPH = K.FONT;
  function pixText(ctx, s, x, y, px, col, shadow) {
    s = String(s).toUpperCase(); let cx = x;
    for (const ch of s) { const gl = GLYPH[ch] || GLYPH["?"]; for (let i = 0; i < 15; i++) if (gl[i] === "1") { const gx = cx + (i % 3) * px, gy = y + Math.floor(i / 3) * px; if (shadow) { ctx.fillStyle = shadow; ctx.fillRect(gx + px * .5, gy + px * .6, px, px); } } cx += 4 * px; }
    cx = x;
    for (const ch of s) { const gl = GLYPH[ch] || GLYPH["?"]; ctx.fillStyle = col; for (let i = 0; i < 15; i++) if (gl[i] === "1") ctx.fillRect(cx + (i % 3) * px, y + Math.floor(i / 3) * px, px, px); cx += 4 * px; }
    return cx - x - px;
  }
  function worldOverlay(ctx, v, r) {
    const f = fighter(); if (!f) return;
    ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const tag = (txt, x, y, sub, a = 1) => {
      ctx.globalAlpha = a; ctx.font = "800 10px Arial,sans-serif";
      const w1 = ctx.measureText(txt).width, w2 = sub ? ctx.measureText(sub).width + 4 : 0, tw = Math.max(w1 + 22, w2 + 14) + 2;
      ctx.fillStyle = "rgba(24,20,30,.86)"; ctx.fillRect(x - tw / 2, y - 10, tw, sub ? 25 : 16);
      ctx.fillStyle = "#f4efe3"; ctx.fillRect(x - tw / 2 + 3, y - 6, 12, 8); ctx.fillStyle = "#1d1823"; ctx.font = "900 8px Arial"; ctx.fillText("F", x - tw / 2 + 9, y - 1.5);
      ctx.fillStyle = "#f4efe3"; ctx.font = "800 10px Arial,sans-serif"; ctx.fillText(txt, x + 7, y - 1);
      if (sub) { ctx.fillStyle = "#e4b779"; ctx.font = "700 8px Arial"; ctx.fillText(sub, x, y + 9); }
      ctx.globalAlpha = 1;
    };
    // sleeping: the name of whoever is under the covers, plus a quiet hint
    if (S.phase === "sleep") {
      const name = FT.fighters[FT.characterId(G().settings.char)].name, bx = (L.BED0 + L.BED1) / 2, by = L.FLOOR2 - 135;
      const a = clamp(.55 + Math.min(1, S.nameT / 40) * .45, 0, 1);
      ctx.globalAlpha = a; ctx.font = "800 15px Arial,sans-serif"; ctx.fillStyle = "rgba(24,20,30,.4)"; ctx.fillText("◂   " + name.toUpperCase() + "   ▸", bx + 1, by + 1);
      ctx.fillStyle = "#fbf3dc"; ctx.fillText("◂   " + name.toUpperCase() + "   ▸", bx, by);
      ctx.font = "700 9px Arial"; ctx.fillStyle = "rgba(251,243,220,.8)"; ctx.fillText("A / D  choose      Space  get up", bx, by + 17);
      ctx.globalAlpha = 1;
    }
    if (S.phase === "morning" || S.phase === "free") {
      const near = nearest(f);
      for (const o of S.objs) {
        if (o.when && !o.when()) continue; if (o.seg && o.seg !== seg()) continue;
        if (o.x < v.x - 30 || o.x > v.x + v.w + 30 || o.y < v.y - 60 || o.y > v.y + v.h + 120) continue;
        const bob = Math.sin(S.t / 18 + o.x) * 2;
        if (o === near) tag(o.label, o.x, o.y - 74 + bob, typeof o.sub === "function" ? o.sub() : o.sub);
        else if (!(S.phase === "morning" && S.timing && o.id !== "desk" && o.id !== "alarm" && o.id !== "bed")) { ctx.globalAlpha = .75; ctx.fillStyle = "#fbf3dc"; ctx.beginPath(); ctx.moveTo(o.x, o.y - 56 + bob); ctx.lineTo(o.x - 5, o.y - 64 + bob); ctx.lineTo(o.x + 5, o.y - 64 + bob); ctx.fill(); ctx.globalAlpha = 1; }
      }
    }
    if (S.title) { // the FightTab logo hangs in the scene, then fades away
      const t = S.title.t / 60, a = t < 1.4 ? t / 1.4 : t < 5.6 ? 1 : Math.max(0, 1 - (t - 5.6) / 2.2);
      const px = 7, cx = L.TITLE_X + 40, cy = -500;
      ctx.globalAlpha = a; ctx.textAlign = "left";
      const wFight = 5 * 4 * px - px, wTab = 3 * 4 * px - px, total = wFight + 12 + wTab, x0 = cx - total / 2;
      pixText(ctx, "FIGHT", x0, cy, px, "#fbf8f1", "#172446"); pixText(ctx, "TAB", x0 + wFight + 12, cy, px, "#ec8638", "#4f1f0e");
      ctx.globalAlpha = a * .8; pixText(ctx, "BEFORE THE BELL", cx - (15 * 4 * 2.6 - 2.6) / 2, cy + 5 * px + 12, 2.6, "#fbf3dc", "rgba(23,36,70,.7)");
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function hud(ctx, W, H, w, me, opt={}) {
    if (!S) return;
    ctx.save(); ctx.textBaseline = "middle";
    if (S.afterSchool && !S.card) { ctx.fillStyle = "rgba(255,160,70,.07)"; ctx.fillRect(0, 0, W, H); }
    if (S.timing) {
      const left = Math.max(0, BELL_MS - S.ms), urgent = left < 15000, late = S.ms > BELL_MS;
      const bw = 128, bx = W - bw - 14, by = 14;
      ctx.fillStyle = "rgba(24,20,30,.8)"; ctx.fillRect(bx, by, bw, 38);
      ctx.fillStyle = late ? "#c23b3b" : urgent ? "#e0762a" : "#f4efe3"; ctx.font = "800 20px 'Courier New',monospace"; ctx.textAlign = "left"; ctx.fillText(clockStr() + " AM", bx + 10, by + 15);
      ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fillRect(bx + 10, by + 28, bw - 20, 4); ctx.fillStyle = late ? "#c23b3b" : urgent ? "#e0762a" : "#8cbf5a"; ctx.fillRect(bx + 10, by + 28, (bw - 20) * clamp(1 - S.ms / BELL_MS, 0, 1), 4);
      if (late && !FT.morningClockPaused(w,fighter())) { ctx.fillStyle = "#ffb0a0"; ctx.font = "700 9px Arial"; ctx.textAlign = "right"; ctx.fillText("LATE · still counts", bx + bw - 8, by + 50); }
      // objective: always say where to go and how far (40 units = 1 m at fighter scale), never leave the player guessing
      const f = fighter();
      if (FT.morningClockPaused(w,f)) { ctx.fillStyle="#e9d39a";ctx.font="700 9px Arial";ctx.textAlign="right";ctx.fillText("CLOCK STOPPED",bx+bw-8,by+50); }
      if (f && S.phase === "morning") {
        const dx = L.CLASS_DESK - f.x, m = Math.round(Math.abs(dx) / 40), upstairsSchool = f.x < 4400 && f.y < -300, near = Math.abs(dx) < 60 && f.y > -60;
        const arrow = near || upstairsSchool ? "▾" : dx < 0 ? "◂" : "▸", txt = near ? "Sit at your desk" : upstairsSchool ? "Classroom 114 is downstairs" : "Classroom 114 · " + m + " m";
        const oy = by + (late || FT.morningClockPaused(w,f) ? 62 : 46);
        ctx.font = "800 11px Arial"; const tw = ctx.measureText(txt).width + 38; ctx.fillStyle = "rgba(24,20,30,.72)"; ctx.fillRect(W - tw - 14, oy, tw, 20);
        ctx.fillStyle = "#e4b779"; ctx.textAlign = "left"; ctx.fillText(arrow, W - tw - 6, oy + 10); ctx.fillStyle = "#fbf3dc"; ctx.fillText(txt, W - tw + 14, oy + 10);
      }
    }
    if(me&&me.char!=="canary"&&S.phase!=="sleep"&&S.phase!=="wake"){
      FT.HUD.drawPowerCard(ctx,14,14,w,me,opt);
      if(opt.itemView)FT.ItemMarkers.draw(ctx,w,me,opt.itemView,opt.itemScale,W,H,{top:105,bottom:64});
      if(me.char==="janny"){
        FT.Janny.highlight(ctx,w,me,opt.itemView,opt.itemScale,W,H);
        FT.Janny.wheel(ctx,w,me,...FT.Janny.wheelAnchor(me,opt.itemView,opt.itemScale,W,H),opt.abilityKey);
      }
    }
    if (S.phase === "morning" && S.timing && S.ms < 10000) {   // first seconds: the five controls that matter
      const a = clamp((10000 - S.ms) / 1200, 0, 1) * clamp(S.ms / 600, 0, 1), txt = "A / D run   ·   Shift sprint   ·   Space jump (again in the air)   ·   F use things";
      ctx.globalAlpha = a; ctx.font = "800 12px Arial"; ctx.textAlign = "center"; const tw = ctx.measureText(txt).width + 28;
      ctx.fillStyle = "rgba(24,20,30,.78)"; ctx.fillRect((W - tw) / 2, H - 64, tw, 24); ctx.fillStyle = "#fbf3dc"; ctx.fillText(txt, W / 2, H - 52); ctx.globalAlpha = 1;
    }
    if (S.segT > 0 && S.segName && S.phase !== "sleep") {
      S.segT--;
      const a = clamp(S.segT / 40, 0, 1) * clamp((150 - S.segT) / 20, 0, 1);
      ctx.globalAlpha = a; ctx.textAlign = "left"; ctx.font = "800 11px Arial"; ctx.fillStyle = "rgba(24,20,30,.7)"; ctx.fillText(S.segName.toUpperCase(), 19, H - 29); ctx.fillStyle = "#fbf3dc"; ctx.fillText(S.segName.toUpperCase(), 18, H - 30); ctx.globalAlpha = 1;
    }
    if (S.toastT > 0 && S.toast) { ctx.globalAlpha = clamp(S.toastT / 30, 0, 1); ctx.textAlign = "center"; ctx.font = "800 14px Arial"; const tw = ctx.measureText(S.toast).width + 28; ctx.fillStyle = "rgba(24,20,30,.82)"; ctx.fillRect(W / 2 - tw / 2, 58, tw, 28); ctx.fillStyle = "#fbf3dc"; ctx.fillText(S.toast, W / 2, 72); ctx.globalAlpha = 1; }
    if (S.result && S.card > 0) {
      const R = S.result, col = R.tag === "late" ? "#e07a6a" : R.tag === "early" ? "#8cd89a" : "#f2d27a", bw = Math.min(360, W - 30), bh = 118, bx = (W - bw) / 2, by = H * .22;
      ctx.globalAlpha = clamp(S.card / 20, 0, 1); ctx.fillStyle = "rgba(24,20,30,.9)"; ctx.fillRect(bx, by, bw, bh); ctx.fillStyle = col; ctx.fillRect(bx, by, bw, 4);
      ctx.textAlign = "center"; ctx.font = "900 26px Arial"; ctx.fillStyle = col; ctx.fillText(R.tag === "late" ? "LATE" : R.tag === "early" ? "EARLY" : "JUST IN TIME", W / 2, by + 32);
      ctx.font = "700 12px Arial"; ctx.fillStyle = "#e9e3d3"; const line = R.tag === "late" ? "The bell already rang. The teacher raises an eyebrow — and waves you in." : R.tag === "early" ? "Hardly anyone's here yet. Nice run." : "The bell is still ringing as you slide into your seat.";
      ctx.fillText(line, W / 2, by + 56, bw - 20);
      ctx.font = "800 13px 'Courier New',monospace"; ctx.fillStyle = "#fbf3dc"; ctx.fillText((R.t / 1000).toFixed(1) + "s" + (R.pb ? "   ★ NEW PERSONAL BEST" : "   best " + (R.best / 1000).toFixed(1) + "s"), W / 2, by + 80);
      ctx.font = "700 10px Arial"; ctx.fillStyle = "#b9b3a4"; ctx.fillText("Explore the school · walk back to bed to run it again · nothing is locked", W / 2, by + 102, bw - 16); ctx.globalAlpha = 1;
    }
    if (S.fade > 0) { ctx.fillStyle = `rgba(14,10,18,${S.fade})`; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }
})(globalThis);
