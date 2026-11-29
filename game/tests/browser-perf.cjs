// Measures frame-to-frame time and simulation/render cost in Chromium during a 4v4 CPU match.
//   node tools/serve.mjs  (port 4173)  then  node tests/browser-perf.cjs
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(process.env.FT_BASE || "http://127.0.0.1:4173/");
  await p.evaluate(() => { FT.Game.settings.size = 4; FT.Game.startLocal({ size: 4, school: 0, diff: "normal" }); });
  await p.waitForTimeout(1000);
  const r = await p.evaluate(() => new Promise(res => {
    const W = FT.Game.world, R = FT.Game.renderers[0];
    const st = W.step.bind(W), fr = R.frame.bind(R), sims = [], draws = [], gaps = [];
    W.step = (i) => { const t = performance.now(); st(i); sims.push(performance.now() - t); };
    R.frame = (...a) => { const t = performance.now(); fr(...a); draws.push(performance.now() - t); };
    let last = performance.now(), n = 0;
    const tick = t => { gaps.push(t - last); last = t; if (++n < 600) requestAnimationFrame(tick); else res({ sims, draws, gaps, fighters: W.fighters.length, props: W.props.length }); };
    requestAnimationFrame(tick);
  }));
  const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return +s[Math.floor(q * (s.length - 1))].toFixed(2); };
  console.log(JSON.stringify({ fighters: r.fighters, props: r.props, frames: r.gaps.length,
    frameMs: { p50: pct(r.gaps, 0.5), p95: pct(r.gaps, 0.95), p99: pct(r.gaps, 0.99) },
    simStepMs: { p50: pct(r.sims, 0.5), p95: pct(r.sims, 0.95) }, renderMs: { p50: pct(r.draws, 0.5), p95: pct(r.draws, 0.95) }, errors: errs }));
  await b.close();
})();
