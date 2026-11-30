// Photographs all 17 campus areas from the real game page at gameplay zoom (1280x720),
// with Northfield and Suncrest Canaries on screen.  node tests/browser-tour.cjs <outDir> [rooms]
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const out = path.resolve(process.argv[2] || "screenshots/tour"); fs.mkdirSync(out, { recursive: true });
const only = process.argv[3] ? process.argv[3].split(",").map(Number) : null;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(process.env.FT_BASE || "http://127.0.0.1:4173/");
  await p.waitForTimeout(500);
  await p.evaluate(() => FT.Game.startPractice({ school: 0 }));
  await p.waitForTimeout(300);
  const rooms = await p.evaluate(() => FT.campus.rooms.map(r => ({ id: r.id, short: r.short, name: r.name })));
  for (const r of rooms) {
    if (only && !only.includes(r.id)) continue;
    await p.evaluate(id => {
      const G = FT.Game, w = G.world, C = FT.campus, r = C.rooms[id];
      G.practice = null; // hide the practice panel for clean shots
      while (w.fighters.length < 4) w.addFighter({ seat: w.fighters.length, team: w.fighters.length % 2, label: ["Canary", "Dummy", "Jess", "Theo"][w.fighters.length] });
      const y = id === 6 || id === 10 ? C.ROOF_Y : r.outdoor ? 0 : r.y1;
      const cx = (r.x0 + r.x1) / 2;
      w.fighters.forEach((f, i) => Object.assign(f, { x: cx - 120 + i * 80, y, vx: 0, vy: 0, grounded: true, ground: null, state: "stand", sf: 0, face: i % 2 ? -1 : 1, room: id, hp: 100 }));
      G.seats.forEach(s => { if (s.ctrl === "dummy") s.ctrl = "idle"; });
      G.renderers.forEach(R => { R.cam.init = false; });
    }, r.id);
    await p.waitForTimeout(450);
    await p.screenshot({ path: path.join(out, String(r.id).padStart(2, "0") + "_" + r.short.replace(/\s+/g, "") + ".png") });
  }
  console.log(errs.length ? errs : "tour captured, no page errors");
  await b.close();
})();
