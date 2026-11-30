// Same scenes, same ticks, in two builds (e.g. 1.1.0 and 1.2.0): idle, run, heavy contact, guard,
// carrying a ball, a trash can and a desk.   node tests/browser-beforeafter.cjs <outDir> <beforeURL> <afterURL>
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const SCENES = [
  ["idle", { steps: [[30, 0]] }], ["run", { steps: [[40, "right"]] }], ["heavy_contact", { dummy: 35, steps: [[1, "heavy"], [12, 0]] }],
  ["guard", { dummy: 60, steps: [[20, "guard"]] }], ["carry_ball", { prop: "ball", steps: [[2, "grab"], [40, 0]] }],
  ["carry_trashcan", { prop: "trashcan", steps: [[2, "grab"], [40, 0]] }], ["carry_desk", { prop: "desk", steps: [[2, "grab"], [60, 0]] }], ["carry_walk_desk", { prop: "desk", steps: [[2, "grab"], [60, 0], [20, "right"]] }]
];
(async () => {
  const b = await chromium.launch();
  for (const [tag, url] of [["before", process.argv[3]], ["after", process.argv[4]]]) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(700);
    for (const [name, sc] of SCENES) {
      await p.evaluate(sc => {
        const G = FT.Game; G.startPractice({ school: 0 }); G.practice = null; G.paused = true;
        const w = G.world, f = w.fighters[0], d = w.fighters[1], r = FT.campus.rooms[1], x = r.x0 + 300;
        Object.assign(f, { x, y: 0, vx: 0, vy: 0, state: "stand", sf: 0, grounded: true, face: 1, room: 1 });
        Object.assign(d, { x: x + (sc.dummy || 500), y: 0, vx: 0, vy: 0, state: "stand", sf: 0, grounded: true, face: -1, room: 1 });
        w.props = w.props.filter(q => Math.abs(q.x - x) > 260);
        if (sc.prop) { const q = w.addProp(sc.prop, x + 30, 0); q.room = 1; q.grounded = true; }
        G.renderers.forEach(R => R.cam.init = false);
        const bits = s => !s ? 0 : s.split("+").reduce((m, k) => m | FT.util.B[k], 0);
        for (let i = 0; i < 10; i++) w.step({});
        for (const [n, s] of sc.steps) for (let i = 0; i < n; i++) { w.step({ 0: bits(s) }); G.renderers.forEach(R => R.consume(w.events)); }
      }, sc);
      await p.waitForTimeout(350);
      const box = await p.evaluate(() => { const G = FT.Game, f = G.world.fighters[0], R = G.renderers[0], s = R.cv.width / R.lr.width; return { x: (f.x / 1.5 - R.vxp) * s, y: (f.y / 1.5 - R.vyp) * s }; });
      await p.screenshot({ path: path.join(out, `${name}_${tag}.png`), clip: { x: Math.max(0, box.x - 130), y: Math.max(0, box.y - 170), width: 260, height: 200 } });
    }
    console.log(tag, errs.length ? errs : "no page errors"); await p.close();
  }
  await b.close();
})();
