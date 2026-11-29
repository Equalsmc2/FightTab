// End-to-end LAN test with real Chromium clients (requires Playwright + the LAN server):
//   node tools/serve.mjs --lan --port 4180   (in another terminal)
//   node tests/browser-lan.cjs [guests=7] [netsim=latency,jitter,loss]
const { chromium } = require("playwright");
const N = +(process.argv[2] || 7), sim = process.argv[3] || "", base = process.env.FT_BASE || "http://127.0.0.1:4180/";
(async () => {
  const b = await chromium.launch(), errs = [];
  const mk = async i => { const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on("pageerror", e => errs.push(i + " " + e.message)); return p; };
  const qs = sim ? "&netsim=" + sim : "";
  const host = await mk("H"); await host.goto(base + "?lan=1" + qs); await host.fill("#oname", "Host"); await host.click("[data-act=host]");
  await host.waitForFunction(() => FT.Game.net && FT.Game.net.room.code);
  const code = await host.evaluate(() => FT.Game.net.room.code);
  const guests = [];
  for (let i = 0; i < N; i++) { const g = await mk("G" + i); await g.goto(base + "?lan=1&room=" + code + qs); await g.fill("#oname", "G" + i); await g.selectOption("#oschool", String(i % 2 ? 0 : 1)); await g.click("[data-act=join]"); guests.push(g); }
  await host.waitForFunction(n => FT.Game.net.room.slots.length === n + 1, N, { timeout: 20000 });
  if (N + 1 > 6) await host.selectOption("[data-set='net.size']", "4");
  await host.waitForTimeout(300);
  const err = await host.evaluate(() => FT.Game.hostStart());
  if (err) throw Error("start failed: " + err);
  await host.waitForTimeout(1500);
  const results = [];
  for (let i = 0; i < guests.length; i++) {
    const g = guests[i];
    const slot = await g.evaluate(() => FT.Game.net.room.local);
    const x0 = await host.evaluate(s => FT.Game.world.fighters.find(f => f.seat === FT.Game.seats.find(q => q.slot === s).seat).x, slot);
    await g.keyboard.down("KeyA"); await g.waitForTimeout(700); await g.keyboard.up("KeyA");
    await g.keyboard.press("KeyJ"); await g.waitForTimeout(300);
    const x1 = await host.evaluate(s => FT.Game.world.fighters.find(f => f.seat === FT.Game.seats.find(q => q.slot === s).seat).x, slot);
    const view = await g.evaluate(() => { const f = FT.Game.local(); return { x: f.x, tick: FT.Game.world.tick }; });
    const ht = await host.evaluate(() => FT.Game.world.tick);
    results.push({ slot, moved: Math.round(x1 - x0), guestX: Math.round(view.x), hostX: Math.round(x1), lagTicks: ht - view.tick });
  }
  const seats = await host.evaluate(() => FT.Game.seats.map(s => s.ctrl));
  console.log(JSON.stringify({ players: N + 1, seats, results }, null, 1));
  const ok = results.every(r => Math.abs(r.moved) > 50) && seats.length === (N + 1 > 6 ? 8 : 6);
  console.log(ok ? "PASS" : "FAIL", errs.length ? errs.slice(0, 5) : "no page errors");
  await b.close(); process.exit(ok && !errs.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
