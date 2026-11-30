// Campus Reforged interaction captures from the real game page (tools/serve.mjs on 4173).
//   node tests/browser-interactions.cjs <outDir>
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const out = path.resolve(process.argv[2] || "screenshots/reforged"); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  const shot = async (n, wait = 120) => { await p.waitForTimeout(wait); await p.screenshot({ path: path.join(out, n + ".png") }); };
  const key = async (keys, hold = 50) => { for (const k of keys) await p.keyboard.down(k); await p.waitForTimeout(hold); for (const k of keys.slice().reverse()) await p.keyboard.up(k); };
  const place = (o) => p.evaluate(o => { const w = FT.Game.world, me = w.fighters[0], d = w.fighters[1]; FT.Game.practice && (FT.Game.practice.dummy = "stand");
    Object.assign(me, { x: o.x, y: o.y, vx: 0, vy: 0, grounded: true, ground: null, state: "stand", room: o.room, face: o.face || 1, hp: 100 });
    Object.assign(d, { x: o.dx ?? o.x + 900, y: o.dy ?? o.y, vx: 0, vy: 0, grounded: true, ground: null, state: "stand", room: o.droom ?? o.room, face: -1, hp: 100 });
    FT.Game.renderers.forEach(R => R.cam.init = false); }, o);
  await p.goto(process.env.FT_BASE || "http://127.0.0.1:4173/"); await p.waitForTimeout(600);
  await p.evaluate(() => { FT.Game.startPractice({ school: 0 }); FT.Game.practiceCmd("infinite"); });
  await p.waitForTimeout(400);
  await p.evaluate(() => { FT.Game.practice.tools = false; });
  // 1 door transition: walk from the Main Hall through the Classroom door
  await place({ x: 2250, y: 0, room: 1 });
  await shot("01_door_approach", 300);
  await p.evaluate(() => { const w = FT.Game.world, d = FT.campus.doors.find(x => x.a === 1 && x.b === 3); w.openDoor(d, w.fighters[0]); w.doors[d.id].t = 400; });
  await p.keyboard.down("KeyD"); await shot("02_door_through", 650); await shot("03_door_next_room", 600); await p.keyboard.up("KeyD");
  // 2 stair climb in the Northfield stairwell
  await place({ x: 2560, y: 0, room: 3 });
  await p.keyboard.down("KeyD"); await p.keyboard.down("KeyW"); await shot("04_stair_climb", 700); await shot("05_stair_landing", 700); await p.keyboard.up("KeyW"); await p.keyboard.up("KeyD");
  // 3 rooftop traversal: run and jump along the Northfield roof
  await p.evaluate(() => { const C = FT.campus; FT.Game.world.fighters[0].x = 2000; });
  await place({ x: 1800, y: -1080, room: 6 });
  await p.keyboard.down("KeyD"); await shot("06_roof_run", 500); await key(["Space"], 120); await shot("07_roof_jump", 160); await p.keyboard.up("KeyD"); await p.waitForTimeout(400);
  // 4 window break: Classroom window to the courtyard, damaged then shattered
  await place({ x: 4250, y: 0, room: 4 });
  await p.evaluate(() => { const w = FT.Game.world; w.breaks[1].hp = 15; });
  await shot("08_window_cracked", 300);
  await p.evaluate(() => { const w = FT.Game.world; w.breakBreakable(FT.campus.breakables[1]); });
  await shot("09_window_shatter", 60); await shot("10_window_after", 700);
  // 5 prop impacts: throw chairs, a can and a book stack into the Hall wall
  await place({ x: 1500, y: 0, room: 1 });
  await p.evaluate(() => { const w = FT.Game.world; for (const [k, dx, vx] of [["chair", 80, 22], ["can", 140, 26], ["chair", 200, 30]]) { const q = w.addProp(k, 1500 + dx, -70); if (q) { q.room = 1; q.vx = -vx; q.vy = -4; q.owner = w.fighters[1].id; } } });
  await shot("11_prop_flight", 120); await shot("12_prop_impact", 260);
  // 6 frozen debris & stored force: full time stop, strike a chair inside the freeze
  await p.evaluate(() => { FT.Game.practiceCmd("restore"); });
  await place({ x: 1700, y: 0, room: 1, dx: 2100 });
  await p.evaluate(() => { const w = FT.Game.world; const q = w.addProp("chair", 1760, -40); if (q) q.room = 1; });
  await p.waitForTimeout(400);
  await key(["KeyE"], 700); await p.waitForTimeout(120); await key(["KeyE"], 60); await p.waitForTimeout(250);
  await key(["KeyJ"]); await p.waitForTimeout(250); await key(["KeyJ"]); await p.waitForTimeout(250); await key(["KeyK"]);
  await p.evaluate(() => { const w = FT.Game.world; w.breakBreakable(FT.campus.breakables[1]); });
  await shot("13_frozen_debris_stored_force", 300);
  await p.evaluate(() => { const w = FT.Game.world; w.stops.slice().forEach(s => w.endStop(s, "manual")); });
  await shot("14_time_resumes", 140);
  // 7 local split screen
  await p.evaluate(() => FT.Game.startLocal({ size: 2, seed: 5, locals: [{ device: "kb1", team: 0, name: "Player 1" }, { device: "kb2", team: 1, name: "Player 2" }] }));
  await shot("15_local_split_screen", 2500);
  // 8 4v4 combat on Maple Street
  await p.evaluate(() => FT.Game.startLocal({ size: 4, seed: 11, school: 0 }));
  await p.waitForTimeout(400);
  await p.evaluate(() => { const w = FT.Game.world; w.fighters.forEach((f, i) => Object.assign(f, { x: 6100 + (i % 4) * 70 + (f.team ? 160 : 0), y: 0, room: 8, grounded: true, vx: 0, vy: 0, face: f.team ? -1 : 1 })); FT.Game.renderers.forEach(R => R.cam.init = false); });
  await shot("16_4v4_combat", 1400); await shot("17_4v4_combat_b", 900);
  console.log(errs.length ? errs : "interactions captured, no page errors");
  await b.close();
})();
