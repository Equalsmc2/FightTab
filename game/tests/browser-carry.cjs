// Carry demonstrations from the real game page: every liftable kind, picked up with the real grab key.
//   node tests/browser-carry.cjs <outDir> [kinds]
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const out = path.resolve(process.argv[2] || "screenshots/carry"); fs.mkdirSync(out, { recursive: true });
const kinds = (process.argv[3] || "ball,lacrosse,can,paint,book,tray,cone,stand,easel,toolbox,trashcan,chair,robot,desk,trombone").split(",");
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(process.env.FT_BASE || "http://127.0.0.1:4173/"); await p.waitForTimeout(500);
  await p.evaluate(() => { FT.Game.startPractice({ school: 0 }); });
  await p.waitForTimeout(300);
  const key = async (k, hold = 60) => { await p.keyboard.down(k); await p.waitForTimeout(hold); await p.keyboard.up(k); };
  const crop = async (name) => {
    const box = await p.evaluate(() => { const G = FT.Game, f = G.world.fighters[0], R = G.renderers[0]; const art = R.artScale || (R.cv.height / 360); const sx = (f.x / 1.5 - R.vxp) * (R.cv.width / R.lr.width), sy = (f.y / 1.5 - R.vyp) * (R.cv.height / R.lr.height); return { x: sx, y: sy }; });
    await p.screenshot({ path: path.join(out, name + ".png"), clip: { x: Math.max(0, box.x - 150), y: Math.max(0, box.y - 190), width: 300, height: 230 } });
  };
  for (const k of kinds) {
    await p.evaluate(k => { const G = FT.Game, w = G.world, f = w.fighters[0], d = w.fighters[1]; G.practice = null;
      if (f.carry) FT.Fighter.dropCarry(w, f); w.props = w.props.filter(q => !q.demo);
      Object.assign(f, { x: 1700, y: 0, vx: 0, vy: 0, state: "stand", sf: 0, grounded: true, face: 1, room: 1 }); d.x = 2300; d.room = 1;
      const q = w.addProp(k, 1730, 0); q.demo = true; q.room = 1; q.grounded = true; G.renderers.forEach(R => R.cam.init = false); }, k);
    await p.waitForTimeout(300);
    await key("KeyI", 40); await p.waitForTimeout(110); await crop(k + "_1_pickup");
    await p.waitForTimeout(500); await crop(k + "_2_hold");
    await p.keyboard.down("KeyD"); await p.waitForTimeout(330); await crop(k + "_3_walk"); await p.keyboard.up("KeyD");
    await p.keyboard.down("KeyA"); await p.waitForTimeout(260); await crop(k + "_4_turn"); await p.keyboard.up("KeyA");
    await key("Space", 120); await p.waitForTimeout(140); await crop(k + "_5_jump"); await p.waitForTimeout(700);
    await key("KeyI", 40); await p.waitForTimeout(60); await crop(k + "_6_throw");
  }
  console.log(errs.length ? errs : "carry captured, no page errors");
  await b.close();
})();
