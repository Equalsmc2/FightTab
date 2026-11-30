// Motion Reforged previews from the real game page: the game loop is paused and the real World is
// stepped one 60 Hz tick at a time with scripted input bits; every tick is captured around Canary.
//   node tests/browser-motion.cjs <outDir> [clips] [face=1|-1] [school=0|1]    then  python3 tests/make-gifs.py <outDir>
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const out = path.resolve(process.argv[2] || "screenshots/motion"); fs.mkdirSync(out, { recursive: true });
const only = process.argv[3] && process.argv[3] !== "all" ? process.argv[3].split(",") : null;
const FACE = +(process.argv[4] || 1), SCHOOL = +(process.argv[5] || 0);
const R = "right", L = "left";
const fwd = FACE > 0 ? R : L, back = FACE > 0 ? L : R;
// setup: {x offset, props:[[kind, dx, extra]], dummy:{dx, team, y}, a:{...}}; script: [[ticks, p1 bits, p2 bits]]
const CLIPS = {
  accelerate_run_brake_reverse: { street: true, script: [[16, ""], [70, fwd], [24, ""], [44, back], [30, ""]] },
  emergency_stop_pivot: { street: true, script: [[10, ""], [80, fwd], [34, back], [30, ""]] },
  run_jump_airdash_land_run: { street: true, script: [[10, ""], [50, fwd], [3, fwd + "+jump"], [10, fwd], [2, fwd + "+dash"], [26, fwd], [40, fwd], [20, ""]] },
  jump_types: { street: true, script: [[8, ""], [2, "jump"], [44, ""], [14, "jump"], [52, ""], [40, fwd], [12, fwd + "+jump"], [40, fwd], [12, ""]] },
  double_jump_fast_fall: { script: [[8, ""], [12, "jump"], [10, ""], [3, "jump"], [16, ""], [2, "down"], [40, ""]] },
  dash_jump: { street: true, script: [[8, ""], [2, fwd + "+dash"], [4, fwd], [3, fwd + "+jump"], [44, fwd], [16, ""]] },
  air_dash_directions: { script: [[6, ""], [12, "jump"], [6, ""], [2, "up+dash"], [30, ""], [12, "jump"], [6, ""], [2, "down+" + fwd + "+dash"], [40, ""], [12, "jump"], [6, ""], [2, back + "+dash"], [40, ""]] },
  vault_desk: { props: [["desk", 95]], script: [[50, fwd + "+up"], [20, fwd], [12, ""]] },
  slide_under_desk: { props: [["desk", 95]], script: [[10, fwd], [56, fwd + "+down"], [24, fwd], [12, ""]] },
  wall_slide_kick: { props: [["locker", 95]], a: { dx: 95 - 20 - 14 - 1, y: -100, vy: 1, vx: 3, air: true }, script: [[16, fwd], [3, "jump"], [36, ""]] },
  ledge_grab_mantle: { props: [["locker", 95]], a: { dx: 95 - 20 - 14 - 1, y: -75, vy: 1, vx: 3, air: true }, script: [[8, fwd + "+up"], [30, "up"], [40, fwd], [10, ""]] },
  landing_roll: { a: { y: -260, vy: 8, vx: 5, air: true }, script: [[22, fwd], [3, fwd + "+guard"], [30, fwd], [12, ""]] },
  floor_tech: { a: { y: -40, vy: 8, vx: 2, state: "tumble", hs: 40, air: true }, script: [[3, back + "+guard"], [30, ""]] },
  rope_climb: { rope: true, script: [[50, "up"], [20, ""], [30, "down"], [3, "jump+" + fwd], [30, ""]] },
  net_deploy_ally_climb: { dummy: { dx: 60, team: 0 }, script: [[8, ""], [2, "up+special"], [40, ""], [0, ""], [60, "", "up"], [20, "", fwd], [3, "", "jump"], [30, ""]] },
  net_entangle_enemy: { dummy: { dx: 70, team: 1 }, script: [[8, ""], [2, "up+special"], [16, ""], [40, "", back], [30, "", "light"], [30, ""]] },
  aerial_pursuit_combo: { dummy: { dx: 34, team: 1 }, pursuit: true, ticks: 150 },
  heavy_pickup_carry_throw: { props: [["desk", 34]], script: [[8, ""], [2, "grab"], [50, ""], [50, fwd], [12, ""], [2, "grab"], [40, ""]] },
  light_pickup_throw: { props: [["can", 26]], script: [[8, ""], [2, "grab"], [24, ""], [30, fwd], [6, ""], [2, "grab"], [36, ""]] },
  counter_whiff: { script: [[8, ""], [2, "down+special"], [50, ""]] },
  time_stop_overlap_resume: { dummy: { dx: 120, team: 1 }, script: [[6, ""], [125, "ability"], [6, ""], [2, "ability"], [8, ""], [40, fwd], [20, ""], [2, "ability"], [60, ""]] }
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(process.env.FT_BASE || "http://127.0.0.1:4173/"); await p.waitForTimeout(700);
  for (const [name, c] of Object.entries(CLIPS)) {
    if (only && !only.includes(name)) continue;
    const dir = path.join(out, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    await p.evaluate(([c, FACE, SCHOOL]) => {
      const G = FT.Game; G.startPractice({ school: SCHOOL }); G.practice = null; G.paused = true;
      const w = G.world, f = w.fighters[0], d = w.fighters[1];
      let x = 1700, y = 0, room = 1;
      if (c.street) { x = 6000 - 300 * FACE; room = 8; }
      if (c.rope) { const r = w.climbs.find(l => l.kind === "rope"); x = (r.x0 + r.x1) / 2; room = w.roomAt(r.x0, -120); y = FT.campus.rooms[room].y1; }
      w.props = w.props.filter(q => Math.abs(q.x - x) > 400 || q.room !== room);
      for (const [k, dx] of c.props || []) { const q = w.addProp(k, x + dx * FACE, y, { grounded: true }); q.room = room; }
      const A = c.a || {};
      Object.assign(f, { x: x + (A.dx || 0) * FACE, y: y + (A.y || 0), vx: (A.vx || 0) * FACE, vy: A.vy || 0, state: A.state || (A.air ? "air" : "stand"), hs: A.hs || 0, sf: 0, grounded: !A.air, ground: null, face: FACE, room, hp: 100, jumps: 1, airDash: 1 });
      const D = c.dummy;
      if (D) { d.team = D.team; d.uniform = D.team === 0 ? f.uniform : 1 - f.uniform; Object.assign(d, { x: x + D.dx * FACE, y: y + (D.y || 0), vx: 0, vy: 0, state: "stand", sf: 0, grounded: true, ground: null, face: -FACE, room, hp: 100 }); }
      else Object.assign(d, { x: x + 900, room });
      f.stopCharge = 0; G.renderers.forEach(R => R.cam.init = false);
      window.__bits = s => (s || "").split("+").filter(Boolean).reduce((m, k) => m | FT.util.B[k], 0);
      window.__step = (b1, b2) => { const w = FT.Game.world; w.step({ 0: b1, 1: b2 }); for (const R of FT.Game.renderers) R.consume(w.events); };
    }, [c, FACE, SCHOOL]);
    await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    let k = 0;
    const script = c.pursuit ? [[c.ticks, "pursuit"]] : c.script;
    if (c.pursuit) await p.evaluate(() => { window.__route = { n: 0, next: true, first: true }; });
    for (const [n, a1, a2] of script) for (let i = 0; i < n; i++) {
      if (a1 === "pursuit") await p.evaluate(() => { const R = window.__route, w = FT.Game.world, f = w.fighters[0]; let b = 0;
        if (R.first) { b = window.__bits("up+light"); R.first = false; R.n = 1; } else if (R.next && R.n < 5) { b = window.__bits("light"); R.n++; }
        R.next = false; window.__step(b, 0); if (w.events.some(e => e.t === "hit" && e.by === f.id)) R.next = true; });
      else await p.evaluate(([a, d]) => window.__step(window.__bits(a), window.__bits(d)), [a1, a2]);
      await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      const box = await p.evaluate(() => { const G = FT.Game, f = G.world.fighters[0], R = G.renderers[0], s = R.cv.width / R.lr.width; return { x: (f.x / 1.5 - R.vxp) * s, y: (f.y / 1.5 - R.vyp) * s }; });
      await p.screenshot({ path: path.join(dir, String(k++).padStart(4, "0") + ".png"), clip: { x: Math.max(0, Math.min(1280 - 400, box.x - 200)), y: Math.max(0, Math.min(720 - 260, box.y - 190)), width: 400, height: 260 } });
    }
    console.log(name, k, "frames");
  }
  console.log(errs.length ? errs : "motion captured, no page errors");
  await b.close();
})();
