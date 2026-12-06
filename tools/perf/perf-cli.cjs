#!/usr/bin/env node
// FightTab Performance Intelligence CLI (headless Chromium, deterministic virtual clock).
//   node tools/perf/perf-cli.cjs bench   <buildRoot> [scenario,...] [--trials 3] [--out report.json]
//   node tools/perf/perf-cli.cjs timers  <buildRoot> [scenario,...]           (instrumented sub-system costs)
//   node tools/perf/perf-cli.cjs parity  <referenceRoot> <candidateRoot> [scenario,...] [--frames N]
//   node tools/perf/perf-cli.cjs profile <buildRoot> <scenario> [--out x.cpuprofile]
//   node tools/perf/perf-cli.cjs temporal <buildRoot> [--out report.json]
//   node tools/perf/perf-cli.cjs compare <before.json> <after.json>
//   node tools/perf/perf-cli.cjs shots   <buildRoot> <scenario> <frame,frame,...> <outDir>
// The harness script (docs/js/perf-intelligence.js from THIS checkout) is injected into any build, so an
// older reference build is measured with identical scenarios. Headless results are relative CPU costs on
// this machine (software canvas); they are not a substitute for the ?perf run in a real hardware browser.
'use strict';
const fs = require('fs'), path = require('path');
const HARNESS = path.join(__dirname, '..', '..', 'docs', 'js', 'perf-intelligence.js');
const args = process.argv.slice(2), cmd = args[0];
const flag = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const ALL = ['idle-1', 'idle-8', 'locomotion-8', 'attacks-8', 'spins-8', 'props-8', 'destruction-8', 'timestop-8', 'split-8', 'match'];

async function openBuild(root, seed = 1234) {
  const { chromium } = require('playwright');
  const docs = path.join(path.resolve(root), 'docs');
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(s => { window.FT_PERF = { mode: 'virtual', seed: s }; }, seed);
  await page.route('http://fighttab.local/**', route => {
    const rel = decodeURIComponent(route.request().url().split('fighttab.local/')[1].split('?')[0]);
    if (rel === 'js/perf-intelligence.js') return route.fulfill({ path: HARNESS, contentType: 'text/javascript' });
    if (rel === 'index.html') {
      let html = fs.readFileSync(path.join(docs, 'index.html'), 'utf8');
      if (!html.includes('perf-intelligence.js')) html = html.replace('<script src="js/config.js', '<script src="js/perf-intelligence.js"></script>\n<script src="js/config.js');
      return route.fulfill({ body: html, contentType: 'text/html' });
    }
    const file = path.join(docs, rel);
    if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ path: file });
  });
  await page.goto('http://fighttab.local/index.html');
  await page.waitForFunction('!!(window.FT && FT.Game && FT.Game.cv && FT.Perf)');
  await page.evaluate(() => { for (let i = 0; i < 5; i++) { FT.Perf.virtual().t += 1000 / 60; FT.Perf.virtual().queue.splice(0).forEach(cb => cb(FT.Perf.virtual().t)); } });
  return { browser, page, errors };
}
async function run(root, scenario, opt) {
  const b = await openBuild(root, opt.seed);
  try { const r = await b.page.evaluate(([n, o]) => FT.Perf.runVirtual(n, o), [scenario, opt]); r.errors = b.errors; return r; } finally { await b.browser.close(); }
}
const fmt = s => `mean ${s.mean.toFixed(2)}  p50 ${s.p50.toFixed(2)}  p95 ${s.p95.toFixed(2)}  p99 ${s.p99.toFixed(2)}  max ${s.max.toFixed(2)} ms  >16.7ms ${s.over16_7}/${s.n}`;
const median = a => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) / 2)];

(async () => {
  if (cmd === 'bench' || cmd === 'timers') {
    const root = positional[1], list = (positional[2] || ALL.join(',')).split(','), trials = +flag('trials', cmd === 'timers' ? 1 : 3), out = flag('out');
    const report = { tool: 'perf-cli', cmd, root: path.resolve(root), when: new Date().toISOString(), trials, results: {} };
    for (const sc of list) {
      const runs = [];
      for (let t = 0; t < trials; t++) runs.push(await run(root, sc, { instrument: cmd === 'timers', keepCosts: true, frames: flag('frames') ? +flag('frames') : undefined }));
      const pick = k => median(runs.map(r => r.stats[k]));
      const agg = { mean: pick('mean'), p50: pick('p50'), p95: pick('p95'), p99: pick('p99'), max: pick('max'), over16_7: pick('over16_7'), n: runs[0].stats.n };
      report.results[sc] = { desc: runs[0].desc, frameCpu: agg, trials: runs.map(r => r.stats), timers: runs[0].timers, memory: runs[0].memory, caches: runs[0].caches, errors: runs.flatMap(r => r.errors) };
      console.log(`${sc.padEnd(14)} ${fmt(agg)}${runs.some(r => r.errors.length) ? '  ERRORS ' + runs[0].errors : ''}`);
      if (cmd === 'timers') for (const [k, v] of Object.entries(runs[0].timers)) console.log(`   ${k.padEnd(30)} ${(v.ms / agg.n).toFixed(2)} ms/frame  (${v.calls} calls)`);
    }
    if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1));
  } else if (cmd === 'parity') {
    const [, A, Bd] = positional, list = (positional[3] || ALL.join(',')).split(','), frames = flag('frames') ? +flag('frames') : undefined;
    let ok = true; const report = { reference: path.resolve(A), candidate: path.resolve(Bd), results: {} };
    for (const sc of list) {
      const a = await run(A, sc, { hash: true, frames }), b = await run(Bd, sc, { hash: true, frames });
      const diff = a.hashes.map((h, i) => h === b.hashes[i] ? -1 : i).filter(i => i >= 0);
      const same = !diff.length && JSON.stringify(a.state) === JSON.stringify(b.state) && JSON.stringify(a.ticks) === JSON.stringify(b.ticks);
      ok = ok && same && !a.errors.length && !b.errors.length;
      report.results[sc] = { frames: a.hashes.length, identicalFrames: a.hashes.length - diff.length, firstDiff: diff[0] ?? null, stateEqual: JSON.stringify(a.state) === JSON.stringify(b.state), errors: [...a.errors, ...b.errors] };
      console.log(`${sc.padEnd(14)} ${same ? 'IDENTICAL' : 'DIFFERENT'} ${a.hashes.length - diff.length}/${a.hashes.length} frames${diff.length ? ' first diff at frame ' + diff[0] : ''}${a.errors.length + b.errors.length ? ' errors ' + [...a.errors, ...b.errors] : ''}`);
    }
    if (flag('out')) fs.writeFileSync(flag('out'), JSON.stringify(report, null, 1));
    process.exitCode = ok ? 0 : 1;
  } else if (cmd === 'profile') {
    const root = positional[1], sc = positional[2] || 'attacks-8', b = await openBuild(root);
    try {
      await b.page.evaluate(n => FT.Perf.setup(n), sc);
      const cdp = await b.page.context().newCDPSession(b.page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 100 }); await cdp.send('Profiler.start');
      await b.page.evaluate(() => { const v = FT.Perf.virtual(); for (let i = 0; i < 300; i++) { v.t += 1000 / 60; v.queue.splice(0).forEach(cb => cb(v.t)); } });
      const { profile } = await cdp.send('Profiler.stop'); if (flag('out')) fs.writeFileSync(flag('out'), JSON.stringify(profile));
      const nodes = new Map(profile.nodes.map(x => [x.id, x])), parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
      const self = new Map(); profile.samples.forEach((s, i) => self.set(s, (self.get(s) || 0) + profile.timeDeltas[i])); let tot = 0; for (const v of self.values()) tot += v;
      const incl = new Map(), selfBy = new Map();
      for (const [id, t] of self) { const seen = new Set(); let c = id, first = true; while (c !== undefined) { const cf = nodes.get(c).callFrame, k = `${cf.functionName || '(anon)'} ${cf.url.split('/').pop().split('?')[0]}:${cf.lineNumber + 1}`; if (first) { selfBy.set(k, (selfBy.get(k) || 0) + t); first = false; } if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + t); } c = parent.get(c); } }
      const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${(v / tot * 100).toFixed(1).padStart(5)}%  ${k}`).join('\n');
      console.log('--- inclusive\n' + top(incl, 40) + '\n--- self\n' + top(selfBy, 30));
    } finally { await b.browser.close(); }
  } else if (cmd === 'shots') {
    // node tools/perf/perf-cli.cjs shots <buildRoot> <scenario> <frame,frame,...> <outDir>
    const root = positional[1], sc = positional[2], at = positional[3].split(',').map(Number), dir = positional[4]; fs.mkdirSync(dir, { recursive: true });
    const b = await openBuild(root);
    try {
      await b.page.evaluate(n => FT.Perf.setup(n), sc); let done = 0;
      for (const f of at) { await b.page.evaluate(k => { const v = FT.Perf.virtual(); for (let i = 0; i < k; i++) { v.t += 1000 / 60; v.queue.splice(0).forEach(cb => cb(v.t)); } }, f - done); done = f;
        await b.page.screenshot({ path: path.join(dir, `${sc}-${String(f).padStart(4, '0')}.png`) }); }
      console.log('errors', b.errors);
    } finally { await b.browser.close(); }
  } else if (cmd === 'temporal') {
    const b=await openBuild(positional[1]);try{const r=await b.page.evaluate(()=>FT.Perf.temporalAudit());r.errors=b.errors;console.log(JSON.stringify(r.comparisons,null,2));if(flag('out'))fs.writeFileSync(flag('out'),JSON.stringify(r,null,2));process.exitCode=b.errors.length||Object.values(r.comparisons).some(v=>v.shared<25||v.positionMismatch||v.motionMismatch||v.trailMismatch)?1:0;}finally{await b.browser.close();}
  } else if (cmd === 'compare') {
    const a = JSON.parse(fs.readFileSync(positional[1])), b = JSON.parse(fs.readFileSync(positional[2]));
    console.log('scenario        frame CPU mean / p95 / p99 ms (before -> after)            change');
    for (const k of Object.keys(a.results)) if (b.results[k]) { const x = a.results[k].frameCpu, y = b.results[k].frameCpu; console.log(`${k.padEnd(14)} ${x.mean.toFixed(2)}/${x.p95.toFixed(2)}/${x.p99.toFixed(2)} -> ${y.mean.toFixed(2)}/${y.p95.toFixed(2)}/${y.p99.toFixed(2)}   ${((y.mean / x.mean - 1) * 100).toFixed(1)}%`); }
  } else console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 9).join('\n'));
})().catch(e => { console.error(e); process.exit(2); });
