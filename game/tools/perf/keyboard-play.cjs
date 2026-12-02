// Usage: node tools/perf/keyboard-play.cjs <buildRoot> <outDir>   (real-time keyboard smoke test, no harness)
// Real-time keyboard play check (no harness): 8-fighter local match, player 1 on keyboard.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const docs = path.resolve(process.argv[2], 'docs'), out = process.argv[3];
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.route('http://ft.local/**', r => { const rel = r.request().url().split('ft.local/')[1].split('?')[0]; const f = path.join(docs, decodeURIComponent(rel)); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  await p.goto('http://ft.local/index.html'); await p.waitForFunction('!!(window.FT&&FT.Game&&FT.Game.cv)');
  const ver = await p.evaluate(() => [FT.version, !!FT.Perf]);
  await p.evaluate(() => FT.Game.startLocal({ size: 4, school: 0, diff: 'normal', seed: 5, time: 99999 }));
  await p.waitForTimeout(1500); await p.click('canvas').catch(() => {});
  const shot = async n => p.screenshot({ path: path.join(out, n + '.png') });
  const hold = async (keys, ms) => { for (const k of keys) await p.keyboard.down(k); await p.waitForTimeout(ms); for (const k of keys.slice().reverse()) await p.keyboard.up(k); };
  const tap = async (k, wait = 250) => { await p.keyboard.press(k); await p.waitForTimeout(wait); };
  const st = () => p.evaluate(() => { const f = FT.Game.world.fighters[0]; return [f.state, Math.round(f.x), Math.round(f.y), f.face]; });
  const log = [];
  await shot('00-start'); log.push(['start', await st()]);
  await hold(['KeyD'], 900); log.push(['run right', await st()]); await shot('01-run');
  await hold(['KeyD', 'KeyS'], 700); log.push(['slide', await st()]); await shot('02-slide');
  await tap('Space', 120); await tap('Space', 400); log.push(['double jump', await st()]);
  await p.waitForTimeout(600);
  for (const k of ['KeyJ', 'KeyK', 'KeyL']) { await tap(k, 450); log.push([k, await st()]); }
  await shot('03-attacks');
  await hold(['KeyA'], 500); await tap('KeyL', 300); log.push(['turn + heavy (roundhouse)', await st()]); await shot('04-roundhouse-left');
  await tap('KeyE', 500); log.push(['ability (time stop)', await st()]); await shot('05-ability');
  await p.waitForTimeout(3000); await shot('06-after');
  const fps = await p.evaluate(() => document.getElementById('fps-display')?.textContent);
  const world = await p.evaluate(() => ({ tick: FT.Game.world.tick, fighters: FT.Game.world.fighters.length }));
  fs.writeFileSync(path.join(out, 'play.json'), JSON.stringify({ ver, log, fps, world, errs }, null, 1));
  console.log(JSON.stringify({ ver, log, fps, world, errs }));
  await b.close();
})();
