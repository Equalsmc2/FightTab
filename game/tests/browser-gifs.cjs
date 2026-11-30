// Animated previews from the real game page. The game loop is paused and the real World is stepped one
// 60 Hz tick at a time with scripted input bits, so every tick (including one-tick smears) is captured.
//   node tests/browser-gifs.cjs <outDir> [clipNames]     then   python3 tests/make-gifs.py <outDir>
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const out = path.resolve(process.argv[2] || "screenshots/gifs"); fs.mkdirSync(out, { recursive: true });
const only = process.argv[3] ? process.argv[3].split(",") : null;
// Each clip: setup (in-page function source), then a script of [ticks, p1 bits, p2 bits] segments.
const CLIPS = {
  combo_L:  { room: 1, dummy: 35, route: "L", ticks: 100 },
  combo_M:  { room: 1, dummy: 35, route: "M", ticks: 100 },
  combo_H:  { room: 1, dummy: 35, route: "H", ticks: 120 },
  combo_jL: { room: 1, dummy: 35, route: "jL", air: true, ticks: 80 },
  combo_jM: { room: 1, dummy: 35, route: "jM", air: true, ticks: 90 },
  combo_jH: { room: 1, dummy: 35, route: "jH", air: true, ticks: 100 },
  run_turn_brake: { room: 1, script: [[20, ""], [60, "right"], [36, "left"], [30, ""]] },
  jump_land: { room: 1, script: [[10, ""], [3, "jump"], [42, ""], [10, ""], [3, "jump"], [16, ""], [3, "jump"], [44, ""]] },
  dash_airdash: { room: 1, script: [[10, ""], [2, "right+dash"], [30, ""], [3, "jump"], [8, ""], [2, "right+dash"], [40, ""]] },
  special_led: { room: 1, dummy: 120, script: [[8, ""], [2, "right+special"], [70, ""]] },
  special_trombone: { room: 1, dummy: 140, script: [[8, ""], [2, "special"], [60, ""]] },
  special_counter: { room: 1, dummy: 40, script: [[6, ""], [2, "down+special"], [3, "", "light"], [80, ""]] },
  special_lasso: { room: 2, script: [[8, ""], [3, "jump"], [8, ""], [2, "up+special"], [60, ""]] },
  watch_rev_timestop: { room: 1, dummy: 120, script: [[8, ""], [70, "ability"], [12, ""], [2, "ability"], [10, ""], [60, "right"], [20, ""], [2, "ability"], [30, ""]] },
  defense_guard_parry_hit: { room: 1, dummy: 40, script: [[6, ""], [30, "guard", "light"], [10, "guard"], [20, "", "medium"], [30, ""], [16, "down+guard", "down+light"], [30, ""]] },
  defense_dodge_knockdown: { room: 1, dummy: 40, script: [[6, ""], [3, "guard+dash"], [30, ""], [3, "", "down+heavy"], [90, ""]] },
  carry_ball: { room: 1, prop: "ball", script: [[10, ""], [2, "grab"], [30, ""], [40, "right"], [3, "right+jump"], [30, "right"], [24, "left"], [10, ""], [2, "grab"], [40, ""]] },
  carry_trashcan: { room: 1, prop: "trashcan", script: [[10, ""], [2, "grab"], [34, ""], [40, "right"], [3, "right+jump"], [30, "right"], [28, "left"], [10, ""], [2, "grab"], [40, ""]] },
  carry_toolbox: { room: 1, prop: "toolbox", script: [[10, ""], [2, "grab"], [30, ""], [40, "right"], [3, "right+jump"], [30, "right"], [24, "left"], [10, ""], [2, "grab"], [40, ""]] },
  carry_chair: { room: 1, prop: "chair", script: [[10, ""], [2, "grab"], [34, ""], [40, "right"], [3, "right+jump"], [30, "right"], [28, "left"], [10, ""], [2, "grab"], [40, ""]] },
  carry_desk: { room: 4, prop: "desk", script: [[10, ""], [2, "grab"], [50, ""], [50, "right"], [3, "right+jump"], [34, "right"], [36, "left"], [14, ""], [2, "grab"], [44, ""]] },
  carry_robot: { room: 5, prop: "robot", script: [[10, ""], [2, "grab"], [40, ""], [44, "right"], [3, "right+jump"], [30, "right"], [30, "left"], [12, ""], [2, "grab"], [40, ""]] },
  carry_ally: { room: 1, ally: true, script: [[10, ""], [2, "grab"], [24, ""], [50, "right"], [30, "left"], [10, ""], [3, "", "jump"], [40, ""]] }
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(process.env.FT_BASE || "http://127.0.0.1:4173/"); await p.waitForTimeout(600);
  for (const [name, c] of Object.entries(CLIPS)) {
    if (only && !only.includes(name)) continue;
    const dir = path.join(out, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    await p.evaluate(c => {
      const G = FT.Game; G.startPractice({ school: c.school || 0 }); G.practice = null; G.paused = true;
      const w = G.world, f = w.fighters[0], d = w.fighters[1], C = FT.campus, r = C.rooms[c.room];
      const x = r.x0 + 300, y = r.y1 - (c.air ? 150 : 0);
      Object.assign(f, { x, y, vx: 0, vy: 0, state: c.air ? "air" : "stand", sf: 0, grounded: !c.air, ground: null, face: 1, room: c.room, hp: 100 });
      w.props = w.props.filter(q => Math.abs(q.x - x) > 260 || q.room !== c.room);
      if (c.ally) { d.team = f.team; d.uniform = f.uniform; }
      Object.assign(d, { x: c.ally ? x + 28 : x + (c.dummy || 400), y, vx: 0, vy: 0, state: c.air ? "air" : "stand", sf: 0, grounded: !c.air, ground: null, face: -1, room: c.room, hp: 100 });
      if (c.prop) { const q = w.addProp(c.prop, x + 30, y); q.room = c.room; q.grounded = true; }
      f.stopCharge = 0; G.renderers.forEach(R => R.cam.init = false);
      window.__bits = s => s.split("+").filter(Boolean).reduce((m, k) => m | FT.util.B[k], 0);
      window.__step = (b1, b2) => { const w = FT.Game.world; w.step({ 0: b1, 1: b2 }); for (const R of FT.Game.renderers) R.consume(w.events); };
    }, c);
    // let the camera settle on the scene (combo clips start immediately, mid-air ones must not fall first)
    if (!c.route) for (let i = 0; i < 20; i++) { await p.evaluate(() => window.__step(0, 0)); }
    if (c.route) { await p.evaluate(() => { FT.Game.renderers.forEach(R => R.cam.init = false); }); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); }
    await p.waitForTimeout(250);
    let k = 0;
    // combo routes: press once, then again on the tick after each confirmed hit (deliberate repeat presses)
    const script = c.route ? [[c.ticks, "route"]] : c.script;
    if (c.route) await p.evaluate(r => { window.__route = { key: { L: "light", M: "medium", H: "heavy" }[r.slice(-1)], len: FT.fighters.canary.autoRoutes[r].length, presses: 0, next: true }; }, c.route);
    for (const [n, a, d] of script) for (let i = 0; i < n; i++) {
      if (a === "route") await p.evaluate(() => { const R = window.__route, w = FT.Game.world, f = w.fighters[0]; const b = R.next && R.presses < R.len ? window.__bits(R.key) : 0; if (b) R.presses++; R.next = false; window.__step(b, 0); if (w.events.some(e => e.t === "hit" && e.by === f.id)) R.next = true; });
      else await p.evaluate(([a, d]) => window.__step(window.__bits(a), window.__bits(d || "")), [a, d]);
      await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      const box = await p.evaluate(() => { const G = FT.Game, f = G.world.fighters[0], R = G.renderers[0], s = R.cv.width / R.lr.width; return { x: (f.x / 1.5 - R.vxp) * s, y: (f.y / 1.5 - R.vyp) * s }; });
      await p.screenshot({ path: path.join(dir, String(k++).padStart(4, "0") + ".png"), clip: { x: Math.max(0, Math.min(1280 - 400, box.x - 200)), y: Math.max(0, Math.min(720 - 260, box.y - 200)), width: 400, height: 260 } });
    }
    console.log(name, k, "frames");
  }
  console.log(errs.length ? errs : "gifs captured, no page errors");
  await b.close();
})();
