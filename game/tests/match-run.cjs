// Runs seeded all-CPU rivalry matches headlessly and reports captures, KOs, stalls and room coverage.
const FT = require("./load.cjs");
function run(seed, size, diff = "normal", maxTicks = 8 * 60 * 60, verbose = false) {
  const w = new FT.World({ seed });
  const bots = [];
  for (let i = 0; i < size * 2; i++) { w.addFighter({ seat: i, team: i % 2, cpu: true }); bots.push(new FT.Bot(i, diff, seed)); }
  const rooms = new Set(); let lastCap = 0, longest = 0; const t0 = Date.now(); let doors = 0, slams = 0, stops = 0, counters = 0, leds = 0, tosses = 0, lassos = 0, latches = 0;
  while (!w.match.over && w.tick < maxTicks) {
    const inputs = {};
    for (const f of w.fighters) inputs[f.seat] = bots[f.seat].think(w, f);
    w.step(inputs);
    for (const e of w.events) {
      if (e.t === "score") { longest = Math.max(longest, w.tick - lastCap); lastCap = w.tick; if (verbose) console.log("  score", e.team, (w.tick / 60).toFixed(0) + "s"); }
      if (e.t === "arrive") doors++; if (e.t === "slam") slams++; if (e.t === "stop") stops++; if (e.t === "counter") counters++;
      if (e.t === "led") leds++; if (e.t === "toss" && e.kind) tosses++; if (e.t === "lassocast") lassos++; if (e.t === "latch") latches++;
    }
    if (w.tick % 60 === 0) for (const f of w.fighters) rooms.add(f.room);
  }
  const kos = w.fighters.reduce((a, f) => a + f.stats.kos, 0);
  return { seed, size, score: w.match.score.join("-"), winner: w.match.winner, secs: Math.round(w.tick / 60), kos, rooms: rooms.size, doors, slams, stops, counters, leds, tosses, lassos, latches, ms: Date.now() - t0, longestNoCap: Math.round(Math.max(longest, w.tick - lastCap) / 60) };
}
module.exports = run;
if (require.main === module) {
  const n = +(process.argv[2] || 4), size = +(process.argv[3] || 3);
  for (let s = 1; s <= n; s++) console.log(JSON.stringify(run(s, size, process.argv[4] || "normal", undefined, process.argv.includes("-v"))));
}
