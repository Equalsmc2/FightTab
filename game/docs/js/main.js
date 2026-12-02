/* Game shell: fixed-step loop, local/offline/practice play and the host-authoritative online
   protocol on top of FTNet rooms (WebRTC data channels, Firestore relay fallback, LAN). */
(function (g) {
  "use strict";
  const FT = g.FT, { B, clamp } = FT.util, C = FT.campus;
  const STEP = 1000 / 60;
  const NAMES = ["Canary", "Mo", "Jess", "Theo", "Ava", "Sam", "Riley", "Kai", "Nina", "Leo", "Priya", "Dev", "Hannah", "Marcus", "Zoe", "Eli"];
  const Game = {
    mode: "menu", world: null, renderers: [], locals: [], bots: {}, seats: [], paused: false, feed: [], acc: 0, last: 0,
    settings: loadSettings(), practice: null, net: null, mapOpen: false, mapInfo: null, mapHover: -1,
    remote: {}, results: null, lastSnap: null, toast: "", toastT: 0
  };
  function loadSettings() {
    const d = { shake: 1, flashes: 1, intense: 1, labels: true, showFPS: true, volumeRig: false, spatialCloth: true, autoCombos: true, hitboxes: false, name: "", school: 0, size: 3, diff: "normal" };
    try { Object.assign(d, JSON.parse(localStorage.getItem("fighttab.settings") || "{}")); } catch (_) {}
    // Migrate old saved style choices without disturbing controls, audio or other preferences.
    for (const key of ["style", "envStyle", "yomiStyleDefault", "reforgedStyleDefault"]) delete d[key];
    return d;
  }
  Game.saveSettings = () => { try { localStorage.setItem("fighttab.settings", JSON.stringify(Game.settings)); } catch (_) {} };

  // ---------------------------------------------------------------- setup
  function boot() {
    Game.cv = document.getElementById("game");
    Game.hudCtx = Game.cv.getContext("2d");
    Game.fpsNode = document.getElementById("fps-display");
    Game.menuWorld = new FT.World({ seed: 11, mode: "practice" });
    const a = Game.menuWorld.addFighter({ seat: 0, team: 0, label: "Canary" });
    a.x = 300; a.y = 0; Game.menuFocus = a;
    Game.renderers = [new FT.Renderer(Game.cv, Game.settings)];
    g.addEventListener("resize", () => Game.renderers.forEach(r => r.resize()));
    Game.cv.addEventListener("mousemove", e => mapMouse(e, false));
    Game.cv.addEventListener("click", e => mapMouse(e, true));
    FT.UI.init(Game);
    // invite links open the online/LAN join screen directly
    const q = new URLSearchParams(location.search);
    if (q.get("room")) FT.UI.show("online", { join: q.get("room"), lan: q.get("lan") === "1" });
    else if (q.get("lan") === "1") FT.UI.show("online", { lan: true });
    requestAnimationFrame(loop);
    setupBackgroundTimer();
  }
  // When a host tab is hidden, rAF stops; a worker timer keeps the authoritative sim running.
  function setupBackgroundTimer() {
    try {
      const src = "let t=null;onmessage=e=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(0),16)}";
      Game.bgWorker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
      Game.bgWorker.onmessage = () => { if (document.hidden && Game.net && Game.net.host && Game.mode === "match") tick(performance.now(), true); };
      document.addEventListener("visibilitychange", () => Game.bgWorker.postMessage(document.hidden ? 1 : 0));
    } catch (_) { Game.bgWorker = null; }
  }
  Game.names = NAMES;
  // seats: [{seat, team, name, ctrl: 'kb1'|'kb2'|'pad0'..|'cpu'|'remote', slot}]
  Game.startLocal = function (cfg) {
    Game.endNet();
    const size = cfg.size || 3, seats = [];
    const myTeam = cfg.school ?? 0;
    let n = 0;
    for (const team of [0, 1]) for (let i = 0; i < size; i++) seats.push({ seat: n++, team, name: NAMES[(n + 3) % NAMES.length], ctrl: "cpu" });
    const locals = cfg.locals || [{ device: "kb1+pad", team: myTeam, name: Game.settings.name || "Canary" }];
    locals.forEach((L, k) => {
      const s = seats.find(s => s.team === L.team && s.ctrl === "cpu");
      if (s) { s.ctrl = L.device; s.name = L.name || (k ? "Player 2" : "Canary"); }
    });
    begin({ seats, seed: cfg.seed || (Date.now() & 0xffff), diff: cfg.diff || "normal", mode: "rivalry", size, time: cfg.time });
  };
  Game.startPractice = function (cfg = {}) {
    Game.endNet();
    const seats = [{ seat: 0, team: cfg.school ?? 0, name: Game.settings.name || "Canary", ctrl: "kb1+pad" }, { seat: 1, team: 1 - (cfg.school ?? 0), name: "Dummy", ctrl: "dummy" }];
    begin({ seats, seed: 7, diff: "normal", mode: "practice" });
    Game.practice = { dummy: "stand", hitboxes: false, lastCombo: "", comboDmg: 0, comboHits: 0, ledHits:0, ledDmg:0, ledLastTick:-Infinity, tools: false };
    const me = Game.world.fighters[0], d = Game.world.fighters[1];
    placeTogether(me, d, C.rooms[1].x0 + 380, 0);
  };
  function placeTogether(me, d, x, y) {
    me.x = x; me.y = y; d.x = x + 120; d.y = y; d.face = -1; me.face = 1;
    for (const f of [me, d]) { f.vx = f.vy = 0; f.state = "stand"; f.grounded = true; f.ground = null; f.room = Game.world.roomAt(f.x, f.y - 30); f.hp = 100; }
  }
  function resetPracticeFighters(w, me, d, x, y) {
    for(const f of [me,d]) FT.Fighter.dropCarry(w,f);
    // A practice reset explicitly restores the starting loadout, with no orphaned instruments.
    w.props=w.props.filter(p=>p.kind!=="trombone"&&p.kind!=="led");
    for(const b of w.banners) if(b.carrier) w.dropBanner(b,w.fighter(b.carrier));
    w.stops.slice().forEach(s => w.endStop(s,"manual")); w.resumeRooms={}; w.nets=[];
    for(const f of [me,d]) {
      const fresh=w.addFighter({seat:f.seat,team:f.team,char:f.char,label:f.label,name:f.name,cpu:f.cpu,human:f.human,uniform:f.uniform,color:f.color});
      w.fighters.pop(); const id=f.id; for(const k of Object.keys(f)) delete f[k]; Object.assign(f,fresh,{id});
    }
    placeTogether(me,d,x,y); w.computeFrozen();
    FT.Input.clear();
  }
  function begin(cfg) {
    const w = new FT.World({ seed: cfg.seed, mode: cfg.mode, round: cfg.round || 0, timeLimit: cfg.time || 8 * 3600 });
    FT.Input.clear(); Game.settings.hitboxes=false;
    Game.world = w; Game.cfg = cfg; Game.seats = cfg.seats; Game.bots = {}; Game.feed = []; Game.results = null; Game.paused = false;
    for (const s of cfg.seats) {
      const f = w.addFighter({ seat: s.seat, team: s.team, label: s.name, cpu: s.ctrl === "cpu", human: s.ctrl !== "cpu" && s.ctrl !== "dummy" });
      if (s.ctrl === "cpu") Game.bots[s.seat] = new FT.Bot(s.seat, cfg.diff, cfg.seed);
    }
    Game.locals = cfg.seats.filter(s => s.ctrl && (s.ctrl.startsWith("kb") || s.ctrl.startsWith("pad")));
    if (Game.net && !Game.net.host) Game.locals = cfg.seats.filter(s => s.slot === Game.net.room.local);
    Game.renderers = Game.locals.length > 1 ? Game.locals.slice(0, 2).map(() => new FT.Renderer(Game.cv, Game.settings)) : [new FT.Renderer(Game.cv, Game.settings)];
    if (Game.renderers.length === 2) Game.renderers.forEach((r, i) => r.setViewport(i, 2));
    Game.mode = "match"; Game.practice = null; Game.mapOpen = false;
    FT.UI.show(null);
    FT.Audio.resetEffects(); FT.Audio.music("match");
    Game.acc = 0; Game.last = performance.now();
  }
  Game.toMenu = function () {
    FT.Input.clear(); Game.settings.hitboxes=false;
    Game.practice=null;Game.endNet(); Game.mode = "menu"; Game.world = null; Game.mapOpen = false;
    Game.renderers = [new FT.Renderer(Game.cv, Game.settings)];
    FT.UI.show("menu"); FT.Audio.music("menu"); FT.Audio.resetEffects();
  };
  Game.local = () => Game.world && Game.locals.length ? Game.world.fighters.find(f => f.seat === Game.locals[0].seat) : null;

  // ---------------------------------------------------------------- loop
  function loop(now) {
    tick(now, false);
    draw(now);
    updateFPS(now);
    requestAnimationFrame(loop);
  }
  // Real presented rAF cadence, not the fixed 60 Hz simulation clock.
  // Ignore hidden-tab gaps; refresh text at most twice per second.
  function updateFPS(now) {
    const node=Game.fpsNode;
    if(!node)return;
    const enabled=Game.settings.showFPS!==false;
    if(node.hidden===enabled)node.hidden=!enabled;
    if(!enabled||document.hidden){Game.fpsSample=null;return;}
    let sample=Game.fpsSample;
    if(!sample||now-sample.last>1000){Game.fpsSample={start:now,last:now,n:0};node.textContent="— FPS";return;}
    sample.last=now;sample.n++;
    const elapsed=now-sample.start;
    if(elapsed>=500){Game.fps=1000*sample.n/elapsed;node.textContent=Math.round(Game.fps)+" FPS";sample.start=now;sample.n=0;}
  }
  function tick(now, background) {
    let dt = now - Game.last; Game.last = now;
    if (dt > 250) dt = 250;
    if (Game.mode === "menu") { stepMenu(); return; }
    if (Game.mode !== "match" || !Game.world) return;
    // system keys
    if (!background) systemKeys();
    if (Game.net && !Game.net.host) { guestTick(dt); return; }
    if (Game.paused) { FT.Input.discardTaps(); for(const s of Game.locals) FT.Input.bits(s.ctrl); return; }
    Game.acc += dt;
    let n = 0;
    while (Game.acc >= STEP && n < 6) { stepWorld(); Game.acc -= STEP; n++; }
    if (n === 6) Game.acc = 0;
  }
  function systemKeys() {
    if (FT.Input.sys("pause")) {
      if (Game.mapOpen) Game.mapOpen = false;
      else if (Game.results) {}
      else if (!Game.net) { Game.paused = !Game.paused; FT.UI.show(Game.paused ? "pause" : null); }
      else FT.UI.show(FT.UI.current === "pause" ? null : "pause");
    }
    if (FT.Input.sys("map") && Game.world.opt.mode === "rivalry") Game.mapOpen = !Game.mapOpen;
    if (FT.Input.sys("tools") && Game.practice) { Game.practice.tools = !Game.practice.tools; FT.UI.show(Game.practice.tools ? "tools" : null); }
  }
  function localBits(s) {
    const bits = FT.Input.bits(s.ctrl); // sample even behind menus so taps cannot leak into play
    if (FT.UI.blocking()) return 0;
    const me=Game.world?.fighters.find(f=>f.seat===s.seat);
    if(me && Game.world.roomResuming(me.room))return 0;
    if(me?.frozen){const watch=bits&B.ability;if(watch)Game.mapOpen=false;return watch;}
    if(Game.mapOpen)return 0;
    return bits | (Game.settings.autoCombos === false ? FT.util.NO_AUTO : 0);
  }
  function stepWorld() {
    const w = Game.world, inputs = {};
    for (const s of Game.seats) {
      const f = w.fighters.find(f => f.seat === s.seat);
      if (s.ctrl === "cpu") inputs[s.seat] = Game.bots[s.seat].think(w, f);
      else if (s.ctrl === "dummy") inputs[s.seat] = dummyBits(w, f);
      else if (s.ctrl === "remote") inputs[s.seat] = remoteBits(s.slot);
      else inputs[s.seat] = localBits(s);
    }
    for (const f of w.fighters) { f.px = f.x; f.py = f.y; }
    w.step(inputs);
    // Map clicks arrive between simulation ticks; deliver their feedback after
    // World.step clears the preceding tick’s events.
    for (const e of w.shellEvents || []) w.ev(e.t,e);
    w.shellEvents=[];
    afterStep(w);
    if (Game.net && Game.net.host) hostBroadcast(w);
  }
  function afterStep(w) {
    const me = Game.local();
    for (const r of Game.renderers) r.consume(w.events);
    FT.Audio.consume(w.events, me ? me.room : -1, me ? me.team : 0);
    FT.Audio.sync(w, me ? me.room : -1, me);
    for (const e of w.events) feedEvent(w, e);
    if(Game.practice)practiceTrack(w);
    for (const it of Game.feed) it.life--;
    Game.feed = Game.feed.filter(i => i.life > 0);
    if (w.match.over && !Game.results && w.opt.mode === "rivalry") { Game.results = summary(w); const result=Game.results; setTimeout(() => { if (Game.world===w && Game.results===result) FT.UI.show("results", result); }, 1600); }
    if (Game.toastT > 0) Game.toastT--;
  }
  function who(w, id) { const f = w.fighter(id); return f ? (f.seat + 1) + " " + (f.label || f.name) : "?"; }
  function feedEvent(w, e) {
    const push = (text, team) => Game.feed.push({ text, team, life: 300 });
    switch (e.t) {
      case "score": push(who(w, e.id) + " captured the " + (e.team ? "Northfield" : "Suncrest") + " banner!", e.team); FT.Audio.bump(1); break;
      case "pickup": push(who(w, e.id) + (e.caught ? " caught the " : " took the ") + (e.team ? "Suncrest" : "Northfield") + " banner", 1 - e.team); break;
      case "return": if (e.id) push(who(w, e.id) + " returned the banner", e.team); else push((e.team ? "Suncrest" : "Northfield") + " banner returned home", e.team); break;
      case "pass": push(who(w,e.id)+" threw the "+(e.team?"Suncrest":"Northfield")+" flag",1-e.team); break;
      case "drop": push((e.team ? "Suncrest" : "Northfield") + " banner dropped", -1); break;
      case "ko": if (e.by) push(who(w, e.by) + " KO'd " + who(w, e.id), w.fighter(e.by)?.team ?? -1); FT.Audio.bump(0.4); break;
      case "hit": FT.Audio.bump(0.05); break;
      case "stop": push(who(w, e.id) + " stopped time · " + (C.rooms[e.room] || {}).short, w.fighter(e.id)?.team ?? -1); break;
    }
    if (Game.feed.length > 8) Game.feed.shift();
  }
  function summary(w) {
    return {
      score: w.match.score.slice(), winner: w.match.winner, reason: w.match.reason,
      players: w.fighters.map(f => ({ seat: f.seat, team: f.team, name: f.label || f.name, cpu: f.cpu, ...f.stats }))
    };
  }
  // ---------------------------------------------------------------- practice
  function dummyBits(w, f) {
    const P = Game.practice; if (!P || !f) return 0;
    if (P.dummy === "guard") return B.guard;
    if (P.dummy === "crouch") return B.down;
    if (P.dummy === "lowguard") return B.guard | B.down;
    if (P.dummy === "jump") return w.tick % 50 === 0 ? B.jump : 0;
    if (P.dummy === "cpu") { if (!Game.bots[f.seat]) Game.bots[f.seat] = new FT.Bot(f.seat, "normal", 3); return Game.bots[f.seat].think(w, f); }
    if(P.dummy==="escape" && FT.Fighter.inHitstun(f) && f.combo.hits>=3)return w.tick%2?B.dash|B.right:0;
    if (P.dummy === "tech" && FT.Fighter.inHitstun(f)) return w.tick % 2 ? B.jump : 0;
    return 0;
  }
  function practiceTrack(w) {
    const P = Game.practice, d = w.fighters[1], me = w.fighters[0];
    if (!d) return;
    if (d.combo.hits > 0) { P.comboHits = d.combo.hits; P.comboDmg = d.combo.dmg; P.lastCombo = P.comboHits + " hits · " + P.comboDmg + " dmg"; }
    // HP-only LED follow-ups intentionally do not enter the stun combo counter.
    // Show their actual damage independently, even after dummy auto-heal.
    for(const e of w.events) if(e.t==="hit"&&e.move==="prop-led"&&e.id===d.id&&e.dmg>0){
      if(w.tick-P.ledLastTick>=FT.fighters.canary.specials.led.damageWindow){P.ledHits=0;P.ledDmg=0;}
      P.ledHits++;P.ledDmg+=e.dmg;P.ledLastTick=w.tick;
    }
    // practice keeps everyone topped up and the clock unlimited
    if (!FT.Fighter.inHitstun(d) && d.state !== "down" && d.hp < 100 && w.tick % 90 === 0) d.hp = 100;
    if (P.infinite) { if (me.state === "stopwind") me.stopCharge = FT.fighters.canary.stop.frames; }
    if (me.state === "dead" || d.state === "dead") { me.respawn = Math.min(me.respawn, 30); d.respawn = Math.min(d.respawn, 30); }
  }
  Game.practiceCmd = function (cmd, v) {
    const w = Game.world, P = Game.practice; if (!w || !P) return;
    const me = w.fighters[0], d = w.fighters[1];
    if (!me || !d) return;
    switch (cmd) {
      case "dummy": P.dummy = v; break;
      case "hitboxes": P.hitboxes = !P.hitboxes; break;
      case "reset": resetPracticeFighters(w, me, d, me.x, me.y); P.lastCombo=""; P.comboHits=P.comboDmg=P.ledHits=P.ledDmg=0; P.ledLastTick=-Infinity; break;
      case "infinite": P.infinite = !P.infinite; break;
      case "prop": { const p = w.addProp(v, me.x + me.face * 60, me.y - 60); if (p) { p.room = me.room; } break; }
      case "room": { const r = C.rooms[v]; if (!r) break; const node = C.nav.nodes.find(n => n.room === r.id) || { x: (r.x0 + r.x1) / 2, y: r.y1 }; resetPracticeFighters(w, me, d, node.x, node.y); P.lastCombo=""; P.comboHits=P.comboDmg=P.ledHits=P.ledDmg=0; P.ledLastTick=-Infinity; break; }
      case "restore": { resetPracticeFighters(w, me, d, me.x, me.y); const nw = new FT.World({ seed: 7, mode: "practice" }); w.doors = nw.doors; w.breaks = nw.breaks; w.props = nw.props; w.lifts=nw.lifts; w.spills = []; w.nets=[]; w.nextId = Math.max(w.nextId, nw.nextId); P.lastCombo=""; P.comboHits=P.comboDmg=P.ledHits=P.ledDmg=0; P.ledLastTick=-Infinity; break; }
    }
  };
  // ---------------------------------------------------------------- drawing
  function stepMenu() {
    const w = Game.menuWorld, f = Game.menuFocus;
    // a quiet after-school vignette behind the menu
    const t = w.tick;
    const bits = t % 600 < 240 ? B.right : t % 600 < 300 ? 0 : t % 600 < 540 ? B.left : 0;
    w.step({ 0: (t % 600 === 250 ? B.jump : 0) | bits });
    if (f.x > 1100) f.x = 1100;
  }
  function draw(now) {
    const ctx = Game.hudCtx, dt = 1 / 60;
    const fxDt=Game.lastDraw===undefined?dt:clamp((now-Game.lastDraw)/1000,0,.05);Game.lastDraw=now;
    if (Game.mode === "menu") {
      const r = Game.renderers[0];
      r.frame(Game.menuWorld, Object.assign({}, Game.menuFocus, { x: Game.menuFocus.x + 260 }), dt, { localIds: [], team: 0, hairTime:now/1000, fxDt });
      return;
    }
    if (!Game.world) return;
    const w = Game.world;
    const ids = Game.locals.map(s => (w.fighters.find(f => f.seat === s.seat) || {}).id);
    // Hold the first *rendered stopped* frame, not the last live one. Each viewport owns its latch.
    const resuming = f => f ? (w.resumeRooms[f.room] || 0) : 0;
    const sameSight = (r,f) => r.sightWorld===w && r.sightId===f?.id;
    const heldReveal = (r,f) => !!(resuming(f) && sameSight(r,f) && r.resumeSight);
    const heldSight = (r,f) => !!(f?.frozen && !resuming(f) && r.sightFrozen && r.lastSight && r.sightWorld===w && r.sightId===f.id);
    const localFrozen = ids.some(id=>w.fighters.find(f=>f.id===id)?.frozen);
    if(localFrozen) Game.mapOpen=false;
    Game.renderers.forEach((r, i) => {
      const s = Game.locals[i] || Game.locals[0];
      const f = s ? w.fighters.find(f => f.seat === s.seat) : w.fighters[0];
      if(heldSight(r,f)||heldReveal(r,f))return;
      if(resuming(f)){r.cam.init=false;r.cam.shake=0;r.impact=0;}
      r.frame(w, f, dt, { localIds: ids, team: f ? f.team : 0, interp: null, hitboxes: !!Game.practice?.hitboxes, hairTime:now/1000, fxDt, hairFrozen:Game.paused||!!resuming(f) });
    });
    // HUD per viewport
    Game.renderers.forEach((r, i) => {
      const s = Game.locals[i] || Game.locals[0];
      const me = s ? w.fighters.find(f => f.seat === s.seat) : null;
      if(heldSight(r,me)||heldReveal(r,me))return;
      ctx.save();
      const vp = r.vpRect();
      ctx.beginPath(); ctx.rect(vp.x, vp.y, vp.w, vp.h); ctx.clip(); ctx.translate(vp.x, vp.y);
      FT.HUD.draw(ctx, vp.w, vp.h, w, me, {
        itemView: r.view, itemScale: r.scale, feed: i === 0 ? Game.feed : [], practice: !!Game.practice, lastCombo: Game.practice && Game.practice.lastCombo, dummy: Game.practice && Game.practice.dummy, ledSummary: Game.practice?.ledHits ? `${Game.practice.ledHits} hits · ${Game.practice.ledDmg} dmg` : "",
        hitboxes: Game.practice && Game.practice.hitboxes, toast: Game.toastT > 0 && i === 0 ? Game.toast : "", abilityKey: FT.Input.label((FT.Input.keys()[0].ability || [])[0])
      });
      ctx.restore();
    });
    if (Game.renderers.length === 2) { ctx.fillStyle = "#1d1a22"; ctx.fillRect(Game.cv.width / 2 - 2, 0, 4, Game.cv.height); }
    if (Game.mapOpen) {
      const me = Game.local();
      Game.mapInfo = FT.HUD.map(ctx, Game.cv.width, Game.cv.height, w, me, Game.mapHover);
    }
    if (Game.net && !Game.net.host && Game.netStatus) { ctx.fillStyle = "rgba(29,26,34,.7)"; ctx.fillRect(Game.cv.width - 160, Game.cv.height - 26, 156, 22); ctx.fillStyle = "#fff"; ctx.font = "700 12px Arial"; ctx.textAlign = "left"; ctx.fillText(Game.netStatus, Game.cv.width - 152, Game.cv.height - 10); }
    // Each local viewport retains its first stopped frame, including its HUD and time-stop presentation.
    // Restore after shared overlays so a frozen player cannot see live action or the live map.
    Game.renderers.forEach((r,i)=>{
      const seat=Game.locals[i]||Game.locals[0], me=seat?w.fighters.find(f=>f.seat===seat.seat):w.fighters[0];
      const vp=r.vpRect(); if(!me||!vp.w||!vp.h)return;
      if(r.sightWorld!==w||r.sightId!==me.id){r.lastSight=null;r.resumeSight=null;r.sightFrozen=false;r.sightWorld=w;r.sightId=me.id;}
      const remaining=resuming(me);
      if(remaining){
        if(!r.resumeSight){
          r.resumeSight=document.createElement("canvas");r.resumeSight.width=vp.w;r.resumeSight.height=vp.h;
          r.resumeSight.getContext("2d").drawImage(Game.cv,vp.x,vp.y,vp.w,vp.h,0,0,vp.w,vp.h);
        }
        r.sightFrozen=false;
        // Fixed post-stop scene; only the releasing shutter treatment changes.
        ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;
        ctx.drawImage(r.resumeSight,vp.x,vp.y,vp.w,vp.h);
        const k=clamp(remaining/FT.RESUME_FRAMES,0,1),x=vp.x,y=vp.y,ww=vp.w,hh=vp.h;
        ctx.beginPath();ctx.rect(x,y,ww,hh);ctx.clip();
        ctx.fillStyle=`rgba(85,102,151,${.20*k*(Game.settings.flashes?1:.35)})`;ctx.fillRect(x,y,ww,hh);
        const inset=5+(1-k)*22,len=18+18*k;
        ctx.strokeStyle=`rgba(242,226,181,${.85*k})`;ctx.lineWidth=3;
        for(const [cx,cy,dx,dy] of [[x+inset,y+inset,1,1],[x+ww-inset,y+inset,-1,1],[x+inset,y+hh-inset,1,-1],[x+ww-inset,y+hh-inset,-1,-1]]){ctx.beginPath();ctx.moveTo(cx+dx*len,cy);ctx.lineTo(cx,cy);ctx.lineTo(cx,cy+dy*len);ctx.stroke();}
        ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="700 16px Arial";
        const bw=Math.min(ww-16,224);ctx.fillStyle="rgba(22,27,42,.90)";ctx.fillRect(x+(ww-bw)/2,y+92,bw,32);
        ctx.fillStyle="#f1e5c5";ctx.fillText("TIME RESUMING",x+ww/2,y+108,bw-12);
        ctx.restore();return;
      }
      r.resumeSight=null;
      if(heldSight(r,me)){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(r.lastSight,vp.x,vp.y,vp.w,vp.h);ctx.restore();return;}
      if(me.frozen){
        // Static indication, never a live timer or information about the stopper.
        ctx.save();ctx.setTransform(1,0,0,1,0,0);
        const x=vp.x,y=vp.y,ww=vp.w,hh=vp.h;
        ctx.strokeStyle="rgba(226,235,255,.85)";ctx.lineWidth=3;ctx.strokeRect(x+5,y+5,ww-10,hh-10);
        const label="TIME STOPPED", sub=me.stopCharge>=FT.fighters[me.char].stop.minCharge ? "USE YOUR WATCH TO MOVE" : "WAITING FOR TIME TO RESUME";
        ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="700 16px Arial";
        const boxW=Math.min(ww-16,Math.max(216,ctx.measureText(label).width+28));
        ctx.fillStyle="rgba(22,27,42,.92)";ctx.fillRect(x+(ww-boxW)/2,y+hh-88,boxW,46);
        ctx.fillStyle="#e9efff";ctx.fillText(label,x+ww/2,y+hh-74);
        ctx.font="700 10px Arial";ctx.fillStyle="#d5dcee";ctx.fillText(sub,x+ww/2,y+hh-57,boxW-12);ctx.restore();
      }
      // Only the first rendered frozen frame is held. Live frames were never read.
      if(!me.frozen){r.sightFrozen=false;r.lastSight=null;return;}
      if(!r.lastSight)r.lastSight=document.createElement("canvas");
      if(r.lastSight.width!==vp.w||r.lastSight.height!==vp.h){r.lastSight.width=vp.w;r.lastSight.height=vp.h;}
      r.lastSight.getContext("2d").drawImage(Game.cv,vp.x,vp.y,vp.w,vp.h,0,0,vp.w,vp.h);
      r.sightFrozen=!!me.frozen;
    });
  }
  function mapMouse(e, click) {
    if (!Game.mapOpen || !Game.mapInfo) return;
    const rect = Game.cv.getBoundingClientRect(), k = Game.cv.width / rect.width;
    const x = (e.clientX - rect.left) * k, y = (e.clientY - rect.top) * k;
    const hit = Game.mapInfo.rooms.find(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
    Game.mapHover = hit ? hit.id : -1;
    if (click && hit) {
      const me = Game.local(); if (!me) return;
      const r = C.rooms[hit.id];
      if (Game.net && !Game.net.host) Game.net.room.send(0, { t: "ping", room: hit.id, round: Game.net.round });
      else mapPing(Game.world, me, hit.id);
      Game.mapOpen = false;
    }
  }
  function mapPing(w, f, roomId) {
    const r = C.rooms[roomId];
    const last = w.pings.find(p => p.id === f.id); if (last && w.tick - last.at < 45) return;
    w.pings = w.pings.filter(p => p.id !== f.id);
    w.pings.push({ id: f.id, team: f.team, room: roomId, x: (r.x0 + r.x1) / 2, y: r.y1 - 90, kind: "room", at: w.tick, until: w.tick + 480 });
    (w.shellEvents ||= []).push({t:"ping",team:f.team,id:f.id,room:roomId});
  }
  // ---------------------------------------------------------------- networking
  // Host: authoritative simulation; guests send inputs, receive snapshots.
  Game.hostRoom = async function (lan, profile, cb) {
    Game.endNet();
    const net = Game.net = { host: true, lan, profile, slots: {}, ready: {}, inputs: {}, cfg: { size: 3, fill: true, diff: "normal", idleOnLeave: true }, sendT: 0 };
    net.room = new FTNet.Room(lan, {
      lobby: slots => { net.slotsList = slots; cb.lobby(); },
      message: (slot, m) => hostMessage(slot, m, cb),
      error: msg => cb.error(msg), status: s => cb.status(s),
      left: slot => { delete net.slots[slot]; delete net.ready[slot]; hostLeft(slot); cb.lobby(); }
    }, profile);
    net.room.fighters[0] = profile; conditioner(net.room);
    await net.room.host();
    return net;
  };
  function hostMessage(slot, m, cb) {
    const net = Game.net; if (!net || !net.host) return;
    if (m.t === "hello") {
      if (m.edition !== FT.edition) { net.room.send(slot, { t: "reject", why: "edition" }); return; }
      const p = sanitizeProfile(m.fighter);
      net.slots[slot] = p; net.room.fighters[slot] = p; net.room.roster(); cb.lobby(); return;
    }
    if (m.t === "sel") { net.slots[slot] = sanitizeProfile(m.p); net.room.fighters[slot] = net.slots[slot]; net.room.roster(); cb.lobby(); return; }
    if (m.t === "ready") { net.ready[slot] = !!m.v; lobbyBroadcast(); cb.lobby(); return; }
    if (m.t === "i") { if (m.round === net.round && Game.world?.opt.round === net.round) acceptInput(slot, m); return; }
    if (m.t === "ping" && Game.world && m.round === net.round) { const s = Game.seats.find(s => s.slot === slot); const f = s && Game.world.fighters.find(f => f.seat === s.seat); if (f && Number.isInteger(m.room) && C.rooms[m.room]) mapPing(Game.world, f, m.room); }
  }
  function sanitizeProfile(p) {
    p = p || {};
    return { name: String(p.name || "Player").replace(/[^\w .'-]/g, "").slice(0, 14) || "Player", school: p.school === 1 ? 1 : 0 };
  }
  // Inputs arrive unordered/unreliably: each packet repeats the last few ticks so short taps survive loss.
  function acceptInput(slot, m) {
    const net = Game.net, st = net.inputs[slot] || (net.inputs[slot] = { seq:-1,held:0,changes:[],applied:0, last: 0, rate: 0, window: 0 });
    if (!m.h?.length || !Number.isSafeInteger(m.s) || !Array.isArray(m.h) || m.h.length > 8) return;
    // rate limit malformed floods
    const now = performance.now(); if (now - st.window > 1000) { st.window = now; st.rate = 0; } if (++st.rate > 240) return;
    if (m.s <= st.seq) return;
    const hist = m.h.map(v => (v >>> 0) & 0x3ffff);
    const fresh = Math.min(hist.length, m.s - st.seq);
    let prev = st.held;
    for(let i=fresh-1;i>=0;i--){if(hist[i]!==prev)st.changes.push({bits:hist[i],seq:m.s-i});prev=hist[i];}
    if(st.changes.length>16)st.changes.splice(0,st.changes.length-16);
    st.held = hist[0]; st.seq = m.s; st.last = now;
  }
  function remoteBits(slot) {
    const st = Game.net && Game.net.inputs[slot]; if (!st) return 0;
    // a stale connection is neutral input, never AI control
    const relayed = Game.net.room.peers.get(slot)?.relay;
    if (performance.now() - st.last > (relayed ? 1500 : 500)) { st.changes=[];st.held=0;st.applied=st.seq;return 0; }
    const change=st.changes.shift();st.applied=change?.seq??st.seq;return change?.bits??st.held;
  }
  function hostLeft(slot) {
    const s = Game.seats.find(s => s.slot === slot);
    if (s && Game.world) { s.left = true; const f = Game.world.fighters.find(f => f.seat === s.seat); if (f) f.label = (f.label || "").replace(/ \(left\)$/, "") + " (left)"; }
  }
  function lobbyBroadcast() {
    const net = Game.net; if (!net || !net.host) return;
    net.room.broadcast({ t: "lobby", cfg: net.cfg, ready: net.ready, slots: net.slots });
  }
  Game.lobbyBroadcast = lobbyBroadcast;
  function startHostRound(net) {
    net.round = (net.round || 0) + 1;
    net.inputs = {}; net.sendT = 0; net.eventHistory = []; net.eventSerial = 0; net.sentEnd = false;
    return net.round;
  }
  Game.hostStart = function () {
    const net = Game.net; if (!net || !net.host) return "No room.";
    const people = [{ slot: 0, ...sanitizeProfile(net.profile) }, ...Object.entries(net.slots).map(([k, p]) => ({ slot: +k, ...p }))].filter(p => net.room.slots.includes(p.slot));
    const size = net.cfg.size;
    const teams = [people.filter(p => p.school === 0), people.filter(p => p.school === 1)];
    if (teams[0].length > size || teams[1].length > size) return `Each school has room for ${size}. Ask someone to switch schools or pick ${size === 3 ? "4v4" : "a larger match"}.`;
    if (!net.cfg.fill && teams[0].length + teams[1].length < 2) return "Need at least two players, or allow CPU seats.";
    const seats = []; let n = 0;
    for (const team of [0, 1]) {
      const list = teams[team];
      const count = net.cfg.fill ? size : list.length;
      for (let i = 0; i < count; i++) {
        const p = list[i];
        seats.push(p ? { seat: n++, team, name: p.name, ctrl: p.slot === 0 ? "kb1+pad" : "remote", slot: p.slot } : { seat: n++, team, name: NAMES[(n + 5) % NAMES.length], ctrl: "cpu" });
      }
    }
    const seed = (Date.now() & 0xffffff) >>> 0;
    net.room.seal().catch(() => {});
    const round = startHostRound(net);
    net.room.broadcast({ t: "start", round, seats: seats.map(s => ({ seat: s.seat, team: s.team, name: s.name, slot: s.slot ?? -1, cpu: s.ctrl === "cpu" })), seed, size, diff: net.cfg.diff });
    begin({ seats, seed, round, diff: net.cfg.diff, mode: "rivalry", size });
    return "";
  };
  Game.hostRematch = function () {
    const net = Game.net; if (!net || !net.host || !Game.cfg) return;
    const seats = Game.cfg.seats.filter(s => !s.left || s.ctrl === "cpu");
    const seed = (Date.now() & 0xffffff) >>> 0;
    const round = startHostRound(net);
    net.room.broadcast({ t: "start", round, seats: seats.map(s => ({ seat: s.seat, team: s.team, name: s.name, slot: s.slot ?? -1, cpu: s.ctrl === "cpu" })), seed, size: Game.cfg.size, diff: Game.cfg.diff });
    begin(Object.assign({}, Game.cfg, { seed, seats, round }));
  };
  // Snapshot: compact, per guest. Fighters in rooms the guest cannot see are withheld (no hidden-enemy leaks).
  const STATES = ["stand", "crouch", "squat", "air", "land", "dash", "airdash", "dodge", "adodge", "attack", "guard", "gstun", "parried", "clash", "hit", "tumble", "down", "getup", "recover", "escape", "grab", "hold", "grabbed", "carried", "climb", "door", "counter", "led", "toss", "lasso", "stopwind", "ko", "dead","stopcast","netted","wallslide","ledge","mantle","vault","slide","landroll"];
  const SIDX = Object.fromEntries(STATES.map((s, i) => [s, i]));
  const q = v => Math.round(v * 10) / 10;
  function near(r1, r2) {
    if (r1 === r2) return true;
    const a = C.rooms[r1], b = C.rooms[r2]; if (!a || !b) return false;
    return a.x0 <= b.x1 + 60 && b.x0 <= a.x1 + 60 && a.y0 <= b.y1 + 60 && b.y0 <= a.y1 + 60;
  }
  function roomVisible(a,b) { return near(a,b) || !!(C.rooms[a]?.outdoor && C.rooms[b]?.outdoor); }
  function snapFor(w, viewer, evs, ack = 0) {
    const vis = f => !viewer || f.team === viewer.team || roomVisible(f.room, viewer.room);
    const F = w.fighters.filter(vis).map(f => [f.id, f.seat, f.team, q(f.x), q(f.y), q(f.vx), q(f.vy), f.face, SIDX[f.state] ?? 0, f.sf, f.hp, f.move, f.room,
      (f.grounded ? 1 : 0) | (f.crouch ? 2 : 0) | (f.frozen ? 4 : 0) | (f.counterLive ? 8 : 0) | (f.lassoUsed ? 16 : 0) | (f.spawnInv > 0 ? 32 : 0) | (f.inv > 0 ? 64 : 0) | (f.state === "led" && f.ledAir ? 128 : 0) | (f.state === "led" && f.ledFast ? 256 : 0),
      0, /* retired wire payload */ f.carry ? [f.carry.type === "prop" ? 1 : 2, f.carry.id] : 0, f.heldBy, f.banner,
      f.stopCharge, 0, 0, 0, f.tromb, f.respawn, f.guardT, f.label, f.combo.hits, f.stats, f.jumps, f.airDash, f.fastFall ? 1 : 0, f.hs, f.hitstop, f.chain, f.hitAny ? 1 : 0, f.blocked ? 1 : 0, f.chainRB ? 1 : 0, f.ladder, f.netClimb||0, f.netTrap||0, f.netMash||0, f.netTravel||0,
      f.backDash?1:0,f.wallLock||0,f.wallSpent||0,f.landSpeed||0,f.confirmId||0,f.coyote||0,f.jumpCut?1:0,
      f.adx||0,f.ady||0,f.lag||0,f.held||0,f.ground?.mass?f.ground.id:0, f.roll||0,f.throwDir||null,f.throwMass??null,f.combo.dmg||0,f.uniform??f.team,f.counterHit?1:0,f.hitLow?1:0,f.lastHitY??null,f.ledge||null,f.lastHitDir||0,f.state==="slide"&&f.ground&&["stairs","firestairs","bleachers"].includes(f.ground.kind)&&Number.isFinite(f.ground.y0)&&f.ground.x1>f.ground.x0?(f.ground.y1-f.ground.y0)/(f.ground.x1-f.ground.x0):0]);
    const P = w.props.filter(p => !viewer || roomVisible(p.room, viewer.room) || p.kind === "trombone").map(p => [p.id, p.kind, q(p.x), q(p.y), Math.round(p.ang * 10000) / 10000, p.room, p.carrier, p.ext ? 1 : 0, p.variant, p.personal, p.owner, p.school, p.flip || 0, p.carrier && p.cdx !== undefined ? q(p.cdx) : null, p.carrier && p.cdy !== undefined ? q(p.cdy) : null, ...(p.frozen || p.kind==="led" ? [p.frozen?1:0,p.stopImpacts?.length||0,q(p.vx),q(p.vy),p.ledFuse||0] : [])]);
    return {
      t: "state", round: w.opt.round || 0, k: w.tick, a: ack, f: F, p: P, nn: w.nets.filter(n=>!viewer||roomVisible(n.room,viewer.room)).map(n=>({id:n.id,owner:n.owner,team:n.team,room:n.room,x0:n.x0,x1:n.x1,y0:n.y0,y1:n.y1,life:n.life,age:n.age,hp:n.hp,maxHp:n.maxHp,ax:n.ax,ay:n.ay})),
      d: w.doors.map(d => [d.state[0], d.hp, d.dir]), br: w.breaks.map(b => [b.broken ? 1 : 0, b.hp]), l: w.lifts.map(l => [q(l.y), q(l.target)]),
      b: w.banners.map(b => [b.state[0], q(b.x), q(b.y), b.carrier, b.room, b.timer, b.cdx ?? null, b.cdy ?? null, b.frozen ? 1 : 0, q(b.vx||0), q(b.vy||0), b.face||1]), rr: {...w.resumeRooms}, st: w.stops.map(s => [s.owner, s.room, s.t, s.max, s.kind[0], s.start]),
      m: [w.match.score[0], w.match.score[1], w.match.time, w.match.over ? 1 : 0, w.match.winner], sp: w.spills.map(s => [s.x0, s.x1, s.y, s.room, s.kind[0], s.life]),
      pg: w.pings.filter(p => !viewer || p.team === viewer.team).map(p => [p.id, p.team, p.room, p.x, p.y, p.at, p.until]),
      e: evs.filter(e => !viewer || (e.t === "ping" ? e.team === viewer.team : e.room === undefined || roomVisible(e.room, viewer.room))).slice(-40)
    };
  }
  function hostBroadcast(w) {
    const net = Game.net;
    // Repeat a bounded recent history so a dropped unreliable snapshot does not erase effects.
    net.eventHistory = (net.eventHistory || []).concat(w.events.map(e => ({...e, _eid: ++net.eventSerial}))).filter(e=>w.tick-e.tick<=24).slice(-40);
    if (++net.sendT % 3 !== 0) return; // 20 Hz
    const evs = net.eventHistory;
    let relayViewer = null;
    for (const s of Game.seats) {
      if (s.ctrl !== "remote" || s.left) continue;
      const f = w.fighters.find(f => f.seat === s.seat);
      const peer = net.room.peers.get(s.slot);
      if (peer && peer.relay) { relayViewer = relayViewer || f; continue; }
      net.room.send(s.slot, snapFor(w, f, evs, (net.inputs[s.slot] || {}).applied || 0), true);
    }
    // the relay carries one shared state for every relayed guest (coalesced to ~4 writes/s by FTRelay)
    // Relayed guests share one snapshot (LAN server: ~20 Hz; Firestore relay: coalesced to ~4 writes/s).
    if (relayViewer && (net.lan || net.sendT % 12 === 0) && net.room.outbox) {
      const shared = snapFor(w, null, evs);
      shared.ak = {}; for (const [slot, st] of Object.entries(net.inputs)) shared.ak[slot]=st.applied;
      net.room.outbox.push(shared);
    }
    if (w.match.over && !net.sentEnd) { net.sentEnd = true; net.room.broadcast({ t: "end", round: net.round, r: summary(w) }); }
    if (!w.match.over) net.sentEnd = false;
  }
  // Guest
  Game.joinRoom = async function (lan, code, profile, cb) {
    Game.endNet();
    const net = Game.net = { host: false, lan, profile, seq: 0, hist: [], snaps: [], lastHeld: 0 };
    net.room = new FTNet.Room(lan, {
      lobby: slots => { net.slotsList = slots; cb.lobby(); },
      message: (slot, m) => guestMessage(m, cb),
      error: msg => cb.error(msg), status: s => cb.status(s), left: () => {}
    }, profile);
    conditioner(net.room);
    await net.room.join(code);
    return net;
  };
  Game.sendSel = p => { if (Game.net && !Game.net.host) Game.net.room.send(0, { t: "sel", p }); };
  Game.sendReady = v => { if (Game.net && !Game.net.host) Game.net.room.send(0, { t: "ready", v }); };
  function guestMessage(m, cb) {
    const net = Game.net; if (!net || net.host) return;
    if (m.t === "lobby") { net.lobby = m; cb.lobby(); return; }
    if (m.t === "reject") { cb.error("The host is running a different FightTab build."); return; }
    if (m.t === "start") {
      if (!Number.isSafeInteger(m.round) || m.round <= (net.round || 0)) return;
      net.round=m.round; net.seq=0; net.hist=[]; net.log=[]; net.acc=0; net.lastSent=undefined; net.lastSentSeq=0; net.lastSnapAt=0; net.seenEffects=new Set();
      const seats = (m.seats || []).slice(0, 8).map(s => ({ seat: s.seat | 0, team: s.team ? 1 : 0, name: String(s.name || "").slice(0, 14), slot: s.slot, ctrl: s.cpu ? "cpu-remote" : "remote" }));
      net.snaps = []; net.applied=null; net.mine = seats.find(s => s.slot === net.room.local);
      begin({ seats, seed: m.seed >>> 0, round:m.round, diff: m.diff, mode: "rivalry", size: m.size });
      Game.locals = net.mine ? [Object.assign({}, net.mine, { ctrl: "kb1+pad" })] : [];
      Game.bots = {};
      return;
    }
    if (m.t === "state") { if (m.round !== net.round || !net.round) return; if (net.snaps.length && m.k <= net.snaps[net.snaps.length - 1].k) return; net.snaps.push(m); if (net.snaps.length > 30) net.snaps.shift(); net.lastSnapAt = performance.now(); return; }
    if (m.t === "end") { if(m.round !== net.round || !net.round)return; Game.results = m.r; const world=Game.world; setTimeout(() => { if(Game.world===world && Game.results===m.r) FT.UI.show("results",m.r); }, 1200); return; }
  }
  function guestTick(dt) {
    const net = Game.net, w = Game.world;
    // send input every frame with a short history (unordered, lossy channel)
    net.acc = (net.acc || 0) + dt;
    while (net.acc >= STEP) {
      net.acc -= STEP;
      const s = Game.locals[0];
      const bits = s ? localBits(s) : 0;
      net.hist.unshift(bits); if (net.hist.length > 6) net.hist.pop();
      net.seq++;
      // Direct channels get every tick. Relayed/LAN links (coalesced writes that drop repeats) get
      // changes plus a 200 ms keep-alive; p marks the packet so the relay does not de-duplicate it.
      if (!net.room.relaying || bits !== net.lastSent || net.seq - (net.lastSentSeq || 0) >= 12) {
        net.room.send(0, { t: "i", round: net.round, s: net.seq, h: net.hist, d: bits, p: 1 }, true);
        net.lastSent = bits; net.lastSentSeq = net.seq;
      }
      net.log = net.log || []; net.log.push([net.seq, bits]); if (net.log.length > 90) net.log.shift();
      predict(w, bits);
    }
    // apply the newest snapshot (own fighter immediately; interpolation for others)
    const snap = net.snaps[net.snaps.length - 1];
    if (snap && snap !== net.applied) {
      // State may be coalesced, but confirmed effects in earlier received packets must survive.
      const events = freshEffects(net, snap);
      applySnap(w,{...snap,e:events}); net.applied=snap;
    }
    // display smoothing between 20 Hz snapshots (render-only; the host stays authoritative)
    const k = 1 - Math.pow(0.5, dt / 22);
    for (const o of [...w.fighters, ...w.props]) {
      if (o.tx === undefined || o.predicted) continue;
      if(o.frozen){o.x=o.tx;o.y=o.ty;continue;}
      if (Math.abs(o.tx - o.x) > 140 || Math.abs(o.ty - o.y) > 140) { o.x = o.tx; o.y = o.ty; }
      else { o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; }
    }
    const age = performance.now() - (net.lastSnapAt || performance.now());
    Game.netStatus = age > 1500 ? "Waiting for host…" : "";
  }
  function freshEffects(net, snap) {
    // IDs are per round; retain a bounded set for recently visible events
    // (visibility can change between snapshots).
    const seen = net.seenEffects || (net.seenEffects = new Set());
    const events = net.snaps.filter(s=>s.k>(net.applied?.k??-1)).flatMap(s=>s.e||[]);
    const team = Game.local()?.team;
    const fresh = events.filter(e=>{
      if(e.t==="ping" && e.team!==team)return false;
      if(!Number.isSafeInteger(e._eid))return true;
      if(seen.has(e._eid) || snap.k-e.tick>24)return false;
      seen.add(e._eid);return true;
    });
    // Bounded memory; at most 40 events in each of the last 30 snapshots.
    while(seen.size>1500)seen.delete(seen.values().next().value);
    return fresh;
  }
  // Guest-side prediction of the local fighter: movement and attack animation only. Specials,
  // grabs, doors, banners and every hit stay host-confirmed. Each snapshot resets the fighter to the
  // host state and replays the inputs the host has not processed yet.
  const PREDICT = new Set(["stand", "crouch", "squat", "air", "land", "dash","airdash"]);
  const PRED_MASK = ~(B.special | B.ability | B.grab | B.interact | B.env | B.pass | B.ping);
  function predictable(f){
    if(!f || !PREDICT.has(f.state) || f.frozen || f.heldBy || f.hitstop>0 || f.carry || f.riding)return false;
    return !Game.world.blockers(f,f.x-f.w/2-18,f.y-f.h-18,f.x+f.w/2+18,f.y+18,[])
      .some(s=>s.y0<f.y-1 || s.type!=="solid");
  }
  function predict(w, bits) {
    const me = Game.local();
    if ((bits & ~(B.left|B.right|B.jump|B.dash|FT.util.NO_AUTO)) || !predictable(me) || new URLSearchParams(location.search).has("nopredict")) { if (me) me.predicted = false; return; }
    const saved = w.events.length;
    FT.Fighter.input(w, me, bits & PRED_MASK);
    FT.Fighter.update(w, me);
    w.events.length = saved; // predicted effects are not replayed as sounds/effects
    me.predicted = true; me.tx = me.x; me.ty = me.y; me.lastPX = me.x; me.lastPY = me.y;
  }
  function reconcile(w, snap) {
    const net = Game.net, me = Game.local(); if (!me || !net.log) return;
    const ack = snap.a || (snap.ak && snap.ak[net.room.local]) || 0;
    net.log = net.log.filter(([q]) => q > ack);
    if (new URLSearchParams(location.search).has("nopredict") || !predictable(me)) { me.predicted = false; return; }
    const ox = me.lastPX ?? me.tx, oy = me.lastPY ?? me.ty;
    me.x = me.tx; me.y = me.ty; me.ground = null;
    if (me.grounded) w.follow(me);
    const saved = w.events.length;
    for (const [, b] of net.log) { if (!predictable(me) || (b & ~(B.left|B.right|B.jump|B.dash|FT.util.NO_AUTO))) break; FT.Fighter.input(w, me, b & PRED_MASK); FT.Fighter.update(w, me); }
    w.events.length = saved;
    // small corrections are blended so the local fighter does not stutter
    if (Math.abs(me.x - ox) < 24 && Math.abs(me.y - oy) < 24) { me.x = ox + (me.x - ox) * 0.5; me.y = oy + (me.y - oy) * 0.5; if (me.grounded) w.follow(me); }
    me.predicted = true; me.tx = me.x; me.ty = me.y; me.lastPX = me.x; me.lastPY = me.y;
  }
  function applySnap(w, s) {
    w.tick = s.k;
    w.resumeRooms = s.rr || {};
    const seen = new Set();
    for (const a of s.f) {
      let f = w.fighters.find(f => f.id === a[0]);
      if (!f) { f = w.fighters.find(x => x.seat === a[1]); if (f) f.id = a[0]; else f = w.addFighter({ seat: a[1], team: a[2] }); f.id = a[0]; }
      seen.add(f.id);
      if (f.predicted) { f.lastPX = f.x; f.lastPY = f.y; }
      if (f.tx === undefined || f.room !== a[12] || f.room < 0 || Game.local() === f) { f.x = a[3]; f.y = a[4]; }
      Object.assign(f, { team: a[2], tx: a[3], ty: a[4], vx: a[5], vy: a[6], face: a[7], state: STATES[a[8]] || "stand", sf: a[9], hp: a[10], move: a[11], room: a[12],
        grounded: !!(a[13] & 1), crouch: !!(a[13] & 2), frozen: !!(a[13] & 4), counterLive: !!(a[13] & 8), ledAir: !!(a[13] & 128), ledFast: !!(a[13] & 256), lassoUsed: !!(a[13] & 16), spawnInv: a[13] & 32 ? 1 : 0, inv: a[13] & 64 ? 1 : 0,
        carry: a[15] ? { type: a[15][0] === 1 ? "prop" : "fighter", id: a[15][1] } : null,
        heldBy: a[16], banner: a[17], stopCharge: a[18], tromb: a[22], respawn: a[23], guardT: a[24], label: a[25], stats: a[27] || f.stats, jumps: a[28] ?? f.jumps, airDash: a[29] ?? f.airDash, fastFall: !!a[30], hs: a[31] || 0, hitstop: a[32] || 0 });
      f.combo.hits = a[26];
      f.chain = a[33] || []; f.hitAny = !!a[34]; f.blocked = !!a[35]; f.chainRB = !!a[36]; f.ladder = a[37] ?? -1; f.netClimb=a[38]||0; f.netTrap=a[39]||0; f.netMash=a[40]||0; f.netTravel=a[41]||0;
      f.backDash=!!a[42];f.wallLock=a[43]||0;f.wallSpent=a[44]||0;f.landSpeed=a[45]||0;f.confirmId=a[46]||0;
      f.coyote=a[47]||0;f.jumpCut=!!a[48];f.adx=a[49]||0;f.ady=a[50]||0;f.lag=a[51]||0;
      f.held=a[52]||0;f.buf={};f.pdir={};f.riding=a[53]||0;f.ground=null;
      f.roll=a[54]||0;f.throwDir=a[55]||undefined;f.throwMass=a[56]??undefined;f.combo.dmg=a[57]||0;f.uniform=a[58]??f.team;f.counterHit=!!a[59];f.hitLow=!!a[60];f.lastHitY=a[61]??undefined;f.ledge=a[62]||null;f.lastHitDir=a[63]||0;f.slideSlope=a[64]||0;
      f.hidden = false;
    }
    for (const f of w.fighters) if (!seen.has(f.id)) { f.room = -99; } // not visible to this guest
    const byId = new Map(w.props.map(p => [p.id, p]));
    const live = new Set();
    for (const a of s.p) {
      let p = byId.get(a[0]);
      if (!p || p.kind !== a[1]) { p = w.addProp(a[1], a[2], a[3]); if (!p) continue; p.id = a[0]; }
      live.add(p.id);
      if (p.tx === undefined || p.room !== a[5]) { p.x = a[2]; p.y = a[3]; }
      Object.assign(p, { tx: a[2], ty: a[3], ang: a[4], room: a[5], carrier: a[6], ext: !!a[7], variant: a[8], personal: a[9], owner: a[10], school: a[11], flip: a[12] || 0, cdx: a[13] ?? undefined, cdy: a[14] ?? undefined, frozen: !!a[15], storedCount:a[16]||0, storedVX:a[17]||0, storedVY:a[18]||0, ledFuse:a[19]||0 });
      Object.assign(p,FT.propSize(p.kind,p.ang,p.ext,!!p.carrier));
    }
    // Each packet is the complete visible prop set. Never retain a stale object
    // outside it: it will be sent again when visible, or absent if destroyed.
    w.props = w.props.filter(p => live.has(p.id));
    s.d.forEach((d, i) => { const st = w.doors[i]; if (!st) return; st.state = { c: "closed", o: "open", s: "swing" }[d[0]]; st.hp = d[1]; st.dir = d[2]; });
    s.br.forEach((b, i) => { if(w.breaks[i]) { w.breaks[i].broken=!!b[0];w.breaks[i].hp=b[1]; } });
    s.l.forEach((l, i) => { if (w.lifts[i]) { w.lifts[i].y = l[0]; w.lifts[i].target = l[1]; } });
    s.b.forEach((b, i) => { Object.assign(w.banners[i], { state: { s: "stand", c: "carried", d: "dropped", t: "thrown" }[b[0]], x: b[1], y: b[2], carrier: b[3], room: b[4], timer: b[5], cdx:b[6] ?? undefined, cdy:b[7] ?? undefined, frozen:!!b[8], vx:b[9]||0, vy:b[10]||0, face:b[11]||1 }); });
    w.nets=s.nn||[];
    w.stops = s.st.map(a => ({ owner: a[0], room: a[1], t: a[2], max: a[3], kind: a[4] === "f" ? "full" : "mini", start: a[5] }));
    w.match.score = [s.m[0], s.m[1]]; w.match.time = s.m[2]; w.match.over = !!s.m[3]; w.match.winner = s.m[4];
    w.spills = s.sp.map(a => ({ x0: a[0], x1: a[1], y: a[2], room: a[3], kind: a[4] === "p" ? "paint" : "soda", life: a[5] }));
    w.pings = (s.pg || []).filter(a=>!Game.local() || a[1]===Game.local().team).map(a => ({ id: a[0], team: a[1], room: a[2], x: a[3], y: a[4], at: a[5], until: a[6] }));
    // The reveal must show the authoritative final positions, never interpolated old ones.
    for(const o of [...w.fighters,...w.props])if((o.frozen||w.roomResuming(o.room))&&o.tx!==undefined){o.x=o.tx;o.y=o.ty;o.predicted=false;o.frozen=true;}
    w.events = s.e || [];
    reconcile(w, s);
    afterStep(w);
  }
  // Developer network conditioner: ?netsim=latencyMs,jitterMs,lossPercent (applies to this client's outgoing frames)
  function conditioner(room) {
    const q = new URLSearchParams(location.search).get("netsim"); if (!q) return;
    const [lat, jit, loss] = q.split(",").map(Number);
    const orig = room.send.bind(room);
    room.send = (n, m, frames) => {
      if (frames && Math.random() * 100 < (loss || 0)) return;
      setTimeout(() => orig(n, m, frames), (lat || 0) / 2 + Math.random() * (jit || 0));
    };
  }
  Game.endNet = function () { if (Game.net) { try { Game.net.room.close(); } catch (_) {} Game.net = null; } };
  g.addEventListener("beforeunload", () => Game.endNet());
  FT.Game = Game;
  g.addEventListener("DOMContentLoaded", boot);
})(globalThis);
