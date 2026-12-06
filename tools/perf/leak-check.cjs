// Usage: node tools/perf/leak-check.cjs <buildRoot> [scenario] <out.json>   (harness from this checkout)
// Long-session memory check: heap after forced GC at intervals during a long run.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const root = path.resolve(process.argv[2]), docs = path.join(root, 'docs'), scen = process.argv[3] || 'match';
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { window.FT_PERF = { mode: 'virtual', seed: 1234 }; });
  await p.route('http://fighttab.local/**', r => { const rel = decodeURIComponent(r.request().url().split('fighttab.local/')[1].split('?')[0]); const f = rel === 'js/perf-intelligence.js' ? path.join(__dirname,'..','..','docs','js','perf-intelligence.js') : path.join(docs, rel); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  const html = () => { let h = fs.readFileSync(path.join(docs, 'index.html'), 'utf8'); if (!h.includes('perf-intelligence.js')) h = h.replace('<script src="js/config.js', '<script src="js/perf-intelligence.js"></script>\n<script src="js/config.js'); return h; };
  await p.route('http://fighttab.local/index.html', r => r.fulfill({ contentType: 'text/html', body: html() }));
  await p.goto('http://fighttab.local/index.html'); await p.waitForFunction('!!(window.FT&&FT.Game&&FT.Game.cv&&FT.Perf)');
  await p.evaluate(s => { FT.Perf.setup(s, {}); }, scen);
  const rows = [];
  for (let k = 0; k <= 8; k++) {
    if (k) await p.evaluate(() => { const v = FT.Perf.virtual(); for (let i = 0; i < 1200; i++) { v.t += 1000 / 60; v.queue.splice(0).forEach(cb => cb(v.t)); } });
    const m = await p.evaluate(() => { gc(); gc(); return { heapMB: performance.memory.usedJSHeapSize / 1048576, tick: FT.Game.world.tick, skirt: FT.SpatialSecondary.cacheStats ? FT.SpatialSecondary.cacheStats() : null, canvases: document.querySelectorAll('canvas').length }; });
    rows.push({ frames: k * 1200, ...m }); console.log(JSON.stringify(rows.at(-1)));
  }
  fs.writeFileSync(process.argv[4], JSON.stringify({ scenario: scen, rows, errs }, null, 1)); await b.close();
})();
