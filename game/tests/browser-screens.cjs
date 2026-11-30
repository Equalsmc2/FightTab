// Captures the deliverable screenshots from the real game page (served by tools/serve.mjs on 4173).
const { chromium } = require("playwright");
const path = require("path");
const out = path.join(__dirname, "..", "screenshots") + path.sep;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  const base = process.env.FT_BASE || "http://127.0.0.1:4173/";
  const shot = async (n, wait = 120) => { await p.waitForTimeout(wait); await p.screenshot({ path: out + n + ".png" }); };
  const key = async (keys, hold = 50) => { for (const k of keys) await p.keyboard.down(k); await p.waitForTimeout(hold); for (const k of keys.slice().reverse()) await p.keyboard.up(k); };
  await p.goto(base); await shot("01_menu", 900);
  await p.click("[data-act=goSetup]"); await shot("02_school_select_uniforms");
  await p.click("[data-act=startLocal]"); await p.waitForTimeout(400);
  // stage: move everyone to Maple Street so the match HUD shows a team fight
  await p.evaluate(() => { const w = FT.Game.world; w.fighters.forEach((f, i) => { f.x = 6560 + i * 60; f.y = 0; f.room = 8; f.grounded = true; f.face = f.team ? -1 : 1; }); FT.Game.bots = Object.fromEntries(Object.entries(FT.Game.bots).map(([k, b]) => { b.mode = "defend"; b.modeT = 9999; return [k, b]; })); });
  await p.waitForTimeout(200);
  await p.evaluate(() => { const w = FT.Game.world; for (const f of w.fighters) if (f.cpu) { f.x = 6620 + f.seat * 55; f.y = 0; f.room = 8; } });
  await shot("03_rivalry_match_street", 700);
  await p.keyboard.press("KeyM"); await shot("04_campus_map", 300); await p.keyboard.press("KeyM");
  // practice scenes
  await p.evaluate(() => FT.Game.toMenu()); await p.waitForTimeout(200);
  await p.click("[data-act=practice]"); await p.waitForTimeout(400);
  await p.evaluate(() => FT.Game.practiceCmd("dummy", "jump"));
  await p.waitForTimeout(500);
  await key(["KeyD", "KeyO"]); await shot("05_special_side_led_scatter", 190);
  await p.waitForTimeout(900);
  await key(["KeyO"]); await p.waitForTimeout(300); await key(["KeyO"], 30); await shot("06_special_neutral_trombone_slide", 90);
  await p.waitForTimeout(1600);
  await p.evaluate(() => { FT.Game.practiceCmd("dummy", "stand"); const w = FT.Game.world, me = w.fighters[0], d = w.fighters[1]; d.x = me.x + 55; d.face = -1; });
  await p.waitForTimeout(300);
  await p.evaluate(() => FT.Game.practiceCmd("dummy", "cpu"));
  await key(["KeyS", "KeyO"]); await p.waitForTimeout(60);
  await p.evaluate(() => { const w = FT.Game.world, d = w.fighters[1], me = w.fighters[0]; d.x = me.x + 50; d.face = -1; FT.Fighter.startAttack(w, d, "5M"); });
  await shot("07_special_down_counter_minifreeze", 220);
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const w = FT.Game.world, me = w.fighters[0]; FT.Game.practiceCmd("room", 1); });
  await p.waitForTimeout(400);
  await key(["Space"], 90); await p.waitForTimeout(60); await key(["KeyW", "KeyO"], 60); await shot("08_special_up_wire_lasso", 260);
  await p.waitForTimeout(1500);
  // full time stop: dummy mid-jump, LEDs in the air, then stop
  await p.evaluate(() => { const me = FT.Game.world.fighters[0]; me.x = FT.campus.rooms[1].x0 + 420; FT.Game.practiceCmd("reset"); FT.Game.practiceCmd("dummy", "jump"); FT.Game.practiceCmd("infinite"); });
  await p.waitForTimeout(700);
  await key(["KeyE"], 700); await p.waitForTimeout(260);
  await key(["KeyD", "KeyO"]); await p.waitForTimeout(300); await key(["KeyO"]); await p.waitForTimeout(400);
  await key(["KeyA"], 250); await shot("09_full_time_stop", 30);
  await p.waitForTimeout(2500);
  // slam door: put the dummy against the Hall/Stairwell door and shoulder-charge
  await p.evaluate(() => { FT.Game.practiceCmd("dummy", "stand"); const w = FT.Game.world, me = w.fighters[0], d = w.fighters[1], door = FT.campus.doors.find(x => x.a === 1 && x.b === 3); me.x = door.x0 - 90; me.y = 0; me.face = 1; d.x = door.x0 - 40; d.y = 0; d.face = -1; me.room = d.room = 1; d.hp = 100; me.state = d.state = "stand"; });
  await p.waitForTimeout(200);
  await key(["KeyD", "KeyL"]); await shot("10_slam_door", 420);
  await p.waitForTimeout(900);
  // roof access via the stairwell hatch ladder
  await p.evaluate(() => { const w = FT.Game.world, me = w.fighters[0], C = FT.campus, l = C.ladders[0]; me.x = (l.x0 + l.x1) / 2; me.y = -700; me.state = "climb"; me.ladder = 0; me.grounded = false; me.room = 3; w.fighters[1].x = me.x + 900; });
  await key(["KeyW"], 500); await shot("11_stairwell_hatch_ladder_to_roof", 50);
  await key(["KeyW"], 1200); await shot("12_northfield_roof", 300);
  await p.evaluate(() => { const w = FT.Game.world, me = w.fighters[0], C = FT.campus; const r = C.rooms[12]; me.x = r.x0 + 500; me.y = 0; me.room = 12; me.state = "stand"; me.grounded = true; w.fighters[1].x = me.x + 120; w.fighters[1].y = 0; w.fighters[1].room = 12; });
  await shot("13_suncrest_cafeteria", 600);
  // split-screen local versus
  await p.evaluate(() => FT.Game.startLocal({ size: 3, locals: [{ device: "kb1", team: 0, name: "Player 1" }, { device: "kb2", team: 1, name: "Player 2" }] }));
  await shot("14_local_versus_split", 1500);
  console.log(errs.length ? errs : "screens captured, no page errors");
  await b.close();
})();
