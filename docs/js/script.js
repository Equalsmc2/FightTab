/* FightTab rules (Creator Engine visual scripting).
   A rule is "WHEN <event> IF <conditions> THEN <action>", stored as numbers in data/tuning.js:
     script.<r1..r999>.<field>   fields and meanings below (RULE_DEFAULTS).
   Rules run inside the simulation at the end of every World.step, after all of that tick's events, and react
   only to events the game itself produced on that tick (never to their own), so they cannot loop.
   They are deterministic: no Math.random and no World.rng (chance uses a hash of seed, tick, rule and event),
   so online peers with the same tuning file stay in sync. With no rule switched on, nothing here runs. */
(function (g) {
  const FT = g.FT = g.FT || {};
  const RULES = {};
  const RULE_DEFAULTS = {
    on: 0,      // 1 = rule active
    when: 0,    // index into WHEN
    who: 0,     // 0 anyone, 1 Harrison, 2 Canary, 3 Janny (the fighter the rule is about)
    side: 0,    // 0 = the fighter it happened to, 1 = the fighter who caused it (hits, KOs)
    min: 0,     // the event's number (damage, landing speed, combo...) must be at least this
    chance: 100,// percent
    every: 10,  // seconds, for the "Every N seconds" trigger
    cool: 0,    // frames before the rule may fire again (0 = no limit)
    do: 0,      // index into DO
    amt: 10,    // the action's amount (hp, speed, frames...)
    to: 0,      // 0 that fighter, 1 the other fighter, 2 everyone, 3 that fighter's opponents
    kind: 0,    // object kind index (Object.keys(FT.KINDS)) for "Spawn object"
    fx: 0,      // index into FX for "Play effect"
    snd: 0,     // index into Object.keys(FT.sampleBank) for "Play sound"
    msg: 0      // index into MSG for "Show text"
  };
  const CHARS = [null, "dummy", "canary", "janny"];
  // Each trigger: label, event types, number field, subject/other id fields.
  const WHEN = [
    { key: "hit", label: "A fighter is hit", t: ["hit"], num: "dmg", id: "id", other: "by", numLabel: "damage" },
    { key: "ko", label: "A fighter is KO'd", t: ["ko"], id: "id", other: "by" },
    { key: "block", label: "A fighter blocks", t: ["block"], id: "id" },
    { key: "parry", label: "A fighter parries", t: ["parry"], id: "id" },
    { key: "land", label: "A fighter lands", t: ["land"], num: "power", id: "id", numLabel: "landing speed" },
    { key: "jump", label: "A fighter jumps", t: ["jump", "jump2"], id: "id" },
    { key: "dash", label: "A fighter dashes", t: ["dash", "airdash"], id: "id" },
    { key: "wallbounce", label: "A fighter hits a wall", t: ["wallbounce"], num: "power", id: "id", numLabel: "speed" },
    { key: "knockdown", label: "A fighter is knocked down", t: ["knockdown"], num: "power", id: "id", numLabel: "speed" },
    { key: "tech", label: "A fighter techs / escapes", t: ["tech", "escape"], id: "id" },
    { key: "throw", label: "A fighter throws", t: ["throw"], id: "id" },
    { key: "pickup", label: "The flag is taken", t: ["pickup"], id: "id" },
    { key: "score", label: "A flag is captured", t: ["score"], id: "id" },
    { key: "spawn", label: "A fighter respawns", t: ["spawn"], id: "id" },
    { key: "shatter", label: "Glass or wood shatters", t: ["shatter", "break"], place: true },
    { key: "clash", label: "Attacks clash", t: ["clash"], place: true },
    { key: "timer", label: "Every N seconds", timer: true },
    { key: "start", label: "The match starts", start: true },
    // Append only: saved rules store these positions.
    { key: "taunt", label: "A fighter taunts (Canary: Janny's and Harrison's taunt input drives their powers)", t: ["taunt"], id: "id" },
    { key: "power", label: "A fighter uses a supernatural power", t: ["stop", "woodexchange", "stickyThrow", "stickyRecall"], id: "id" },
    { key: "special", label: "A fighter uses a special", t: ["cushionplant", "led", "netcast", "toss"], id: "id" }
  ];
  const DO = [
    { key: "none", label: "Do nothing" },
    { key: "heal", label: "Heal", amt: "hp" },
    { key: "hurt", label: "Hurt (never KOs)", amt: "hp" },
    { key: "launch", label: "Launch upward", amt: "speed" },
    { key: "push", label: "Push away", amt: "speed" },
    { key: "freeze", label: "Freeze in place", amt: "frames" },
    { key: "spawn", label: "Spawn an object above", kind: true },
    { key: "fx", label: "Play effect", fx: true },
    { key: "sound", label: "Play sound", snd: true },
    { key: "text", label: "Show text", msg: true }
  ];
  const FX = ["hit", "parry", "clash", "slam", "shatter", "wallbounce", "ko", "spawn"];
  const MSG = ["NICE!", "OUCH!", "COMBO!", "BONUS!", "!!!", "TOO SLOW", "LUCKY!", "RULE!"];
  const ID = /^r\d{1,3}$/;
  function ensure(id) {
    if (!ID.test(id)) return false;
    if (!RULES[id]) RULES[id] = { ...RULE_DEFAULTS };
    return true;
  }
  // Counters for the editor (how often each rule fired, and when last). Never read by the simulation.
  const fired = {};
  const hash = (a, b, c, d) => { let h = 2166136261 >>> 0; for (const v of [a, b, c, d]) { h ^= (v | 0) & 0xffff; h = Math.imul(h, 16777619) >>> 0; h ^= (v | 0) >>> 16; h = Math.imul(h, 16777619) >>> 0; } return h % 100; };
  const ruleNum = id => +id.slice(1);
  const fighterOf = (w, id) => id === undefined ? null : w.fighters.find(f => f.id === id) || null;
  function targets(w, r, subj, other, e) {
    if (r.to === 2) return w.fighters.slice();
    if (r.to === 3) return subj ? w.fighters.filter(f => f.team !== subj.team) : [];
    const f = r.to === 1 ? other : subj;
    return f ? [f] : [];
  }
  function act(w, r, d, list, e, at) {
    const P = FT.fighters;
    if (d.key === "spawn" || d.key === "fx" || d.key === "text") {
      const spots = list.length ? list.map(f => ({ x: f.x, y: f.y - (f.h || 80), room: f.room })) : at ? [at] : [];
      for (const s of spots) {
        if (d.key === "spawn") { const kinds = Object.keys(FT.KINDS || {}), kind = kinds[Math.max(0, Math.min(kinds.length - 1, r.kind | 0))]; if (kind) { const p = w.addProp(kind, s.x, s.y - 60); if (p) { p.grounded = false; p.scripted = true; } } }
        else if (d.key === "fx") w.ev(FX[Math.max(0, Math.min(FX.length - 1, r.fx | 0))], { x: s.x, y: s.y, room: s.room, lvl: 2, dmg: 8, power: 30, mat: "glass", script: true });
        else w.ev("scripttext", { x: s.x, y: s.y - 20, room: s.room, text: MSG[Math.max(0, Math.min(MSG.length - 1, r.msg | 0))], script: true });
      }
      return;
    }
    if (d.key === "sound") { const keys = Object.keys(FT.sampleBank || {}), s = list[0] || at; if (s) w.ev("scriptsound", { key: keys[Math.max(0, Math.min(keys.length - 1, r.snd | 0))], x: s.x, y: s.y, room: s.room, script: true }); return; }
    for (const f of list) {
      if (d.key === "heal") f.hp = Math.min(P[f.char]?.hp ?? f.hp, f.hp + Math.max(0, r.amt));
      else if (d.key === "hurt") f.hp = Math.max(1, f.hp - Math.max(0, r.amt));
      else if (d.key === "launch") { f.vy = -Math.abs(r.amt); f.grounded = false; f.ground = null; }
      else if (d.key === "push") { const ox = at ? at.x : e && e.x !== undefined ? e.x : f.x - (f.face || 1); f.vx += (f.x >= ox ? 1 : -1) * Math.abs(r.amt); }
      else if (d.key === "freeze") f.hitstop = Math.max(f.hitstop || 0, Math.max(0, Math.round(r.amt)));
    }
  }
  function fire(w, id, r, subj, other, e, at, i = 0) {
    const d = DO[r.do | 0]; if (!d || d.key === "none") return false;
    const last = w.scriptLast || (w.scriptLast = {});   // cooldowns live on the World (per match)
    if (r.cool > 0 && last[id] !== undefined && w.tick - last[id] < r.cool) return false;
    if ((r.chance ?? 100) < 100 && hash(w.opt.seed || 0, w.tick, ruleNum(id), i) >= r.chance) return false;
    last[id] = w.tick;
    act(w, r, d, targets(w, r, subj, other, e), e, at);
    const c = fired[id] || (fired[id] = { n: 0, tick: 0 }); c.n++; c.tick = w.tick; c.at = g.performance?.now?.() ?? 0;
    return true;
  }
  function run(w) {
    let any = false;
    for (const id in RULES) if (RULES[id].on) { any = true; break; }
    if (!any) return;
    const n = w.events.length;
    for (const id of Object.keys(RULES).sort((a, b) => ruleNum(a) - ruleNum(b))) {
      const r = RULES[id]; if (!r.on) continue;
      const W = WHEN[r.when | 0]; if (!W) continue;
      if (W.timer) { const p = Math.max(1, Math.round((r.every || 10) * 60)); if (w.tick % p === 0) fireAll(w, id, r); continue; }
      if (W.start) { if (w.tick === 1) fireAll(w, id, r); continue; }
      for (let i = 0; i < n; i++) {
        const e = w.events[i]; if (e.script || !W.t.includes(e.t)) continue;
        if (W.num && r.min > 0 && !((e[W.num] || 0) >= r.min)) continue;
        if (W.place) { if (r.who) continue; fire(w, id, r, null, null, e, { x: e.x, y: e.y, room: e.room }, i); continue; }
        const victim = fighterOf(w, e[W.id]), cause = W.other ? fighterOf(w, e[W.other]) : null;
        const subj = r.side === 1 && W.other ? cause : victim, other = r.side === 1 && W.other ? victim : cause;
        if (!subj) continue;
        if (r.who && subj.char !== CHARS[r.who]) continue;
        fire(w, id, r, subj, other, e, null, i);
      }
    }
  }
  // Timer/start triggers have no event: the rule applies to each matching fighter ("that fighter").
  function fireAll(w, id, r) {
    const list = w.fighters.filter(f => !r.who || f.char === CHARS[r.who]);
    if (r.to === 2 || !list.length) { fire(w, id, r, list[0] || null, null, null, null); return; }
    for (const f of list) fire(w, id, r, f, null, null, null);
  }
  // Editor test: run one rule's action now, as if its trigger had happened to `f`.
  function test(w, id, f) {
    const r = RULES[id]; if (!r || !f) return false;
    const W = WHEN[r.when | 0], other = w.fighters.find(o => o.team !== f.team) || null;
    return fire(w, id, { ...r, chance: 100, cool: 0 }, f, other, { x: f.x + (f.face || 1) * 30, y: f.y - 40, room: f.room }, W?.place ? { x: f.x, y: f.y - 60, room: f.room } : null);
  }
  FT.Script = { RULES, RULE_DEFAULTS, WHEN, DO, FX, MSG, CHARS, ensure, run, test, fired };
})(globalThis);
