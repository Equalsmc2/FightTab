// Same-machine A/B frame-cost comparison: baseline 1.0.17 vs current build.
//   node tests/perf-compare.cjs <baseURL> <newURL> [runs]
// For each viewport (720p, 1080p) and mode (4v4 CPU match, 2-player local split screen) it alternates
// baseline/new runs, measures 600 rAF frames, and reports medians of the per-run p50/p95 render cost.
const { chromium } = require("playwright");
const [A, B] = [process.argv[2], process.argv[3]], RUNS = +(process.argv[4] || 3);
async function run(url, vw, vh, split) {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: vw, height: vh } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(400);
  await p.evaluate(split => { const G = FT.Game; G.settings.size = 4; G.startLocal(split ? { size: 4, school: 0, diff: "normal", seed: 9, locals: [{ device: "kb1", team: 0, name: "P1" }, { device: "kb2", team: 1, name: "P2" }] } : { size: 4, school: 0, diff: "normal", seed: 9 }); }, split);
  await p.waitForTimeout(1200);
  const r = await p.evaluate(() => new Promise(res => {
    const G = FT.Game, W = G.world, draws = [], gaps = [];
    G.renderers.forEach(R => { const fr = R.frame.bind(R); R.frame = (...a) => { const t = performance.now(); fr(...a); draws.push(performance.now() - t); }; });
    let last = performance.now(), n = 0;
    const tick = t => { gaps.push(t - last); last = t; if (++n < 600) requestAnimationFrame(tick); else res({ draws, gaps, views: G.renderers.length }); };
    requestAnimationFrame(tick);
  }));
  await b.close();
  const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(q * (s.length - 1))]; };
  return { r50: pct(r.draws, 0.5), r95: pct(r.draws, 0.95), f50: pct(r.gaps, 0.5), f95: pct(r.gaps, 0.95), views: r.views, errs };
}
(async () => {
  const med = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const rows = [];
  for (const [vw, vh] of [[1280, 720], [1920, 1080]]) for (const split of [false, true]) {
    const res = { base: [], cur: [] };
    for (let i = 0; i < RUNS; i++) { res.base.push(await run(A, vw, vh, split)); res.cur.push(await run(B, vw, vh, split)); }
    const s = k => Object.fromEntries(["r50", "r95", "f50", "f95"].map(m => [m, +med(res[k].map(x => x[m])).toFixed(2)]));
    rows.push({ viewport: vw + "x" + vh, mode: split ? "2P split (4 fighters)" : "4v4 CPU (8 fighters)", views: res.cur[0].views, baseline: s("base"), reforged: s("cur"), errors: [...res.base, ...res.cur].flatMap(x => x.errs) });
  }
  console.log(JSON.stringify(rows, null, 1));
})();
