/* FightTab Performance Intelligence (v1.15.4).
   Optional diagnostics only. Nothing here runs unless the page is opened with `?perf`
   (real-hardware benchmark) or a harness sets `window.FT_PERF` before the scripts load
   (deterministic virtual clock used by tools/perf). Ordinary gameplay never enters this file's code paths.

   Scenarios use the real game: Game.startLocal, real bots/inputs, real sim, real Renderer.
   Inputs are scripted per seat and per simulation tick, Math.random is seeded, so the same
   scenario produces the same frames on every build (used for exact pixel parity). */
(function (g) {
  'use strict';
  const query = (g.location && g.location.search) || '';
  const cfg = g.FT_PERF || (/[?&]perf\b/.test(query) ? { mode: 'real' } : null);
  if (!cfg) return;
  const FT = g.FT = g.FT || {};
  const realNow = g.performance.now.bind(g.performance);
  const B = { left: 1, right: 2, up: 4, down: 8, jump: 16, dash: 32, light: 64, medium: 128, heavy: 256, guard: 512, grab: 1024, special: 2048, ability: 4096 };

  // ---------------------------------------------------------------- deterministic environment
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const realRandom = Math.random;
  function seedRandom(seed) { Math.random = mulberry(seed >>> 0); }
  let virtual = null;
  if (cfg.mode === 'virtual') {
    // Capture the game's rAF loop; the harness advances time explicitly in 1/60 s steps.
    virtual = { t: 1000, queue: [] };
    g.requestAnimationFrame = cb => { virtual.queue.push(cb); return virtual.queue.length; };
    g.cancelAnimationFrame = () => {};
    g.performance.now = () => virtual.t;
    seedRandom(cfg.seed || 1234);
  }

  // ---------------------------------------------------------------- scripted inputs
  const tap = (tick, every, offset, len = 2) => ((tick + offset) % every) < len;
  const ATTACKS = [B.light, B.medium, B.heavy, B.special, B.right | B.heavy, B.down | B.heavy, B.up | B.light, B.left | B.medium, B.down | B.medium, B.up | B.heavy];
  function moveBits(i, t) {
    const p = (t + i * 37) % 260;
    if (p < 50) return B.right;
    if (p < 54) return B.right | B.jump;
    if (p < 95) return B.right;
    if (p < 140) return B.right | B.down;          // sustained slide at speed
    if (p < 180) return B.left;
    if (p < 184) return B.left | B.jump;
    if (p < 190) return B.left | B.jump;          // second jump
    if (p < 230) return B.left | B.down;
    return 0;
  }
  function attackBits(i, t) {
    const k = Math.floor((t + i * 7) / 24), a = ATTACKS[(k + i) % ATTACKS.length];
    return tap(t, 24, i * 7, 3) ? a : ((k + i) % 5 === 0 ? (i % 2 ? B.left : B.right) : 0);
  }
  function spinBits(i, t) {
    // Consecutive heavy / directional heavy strikes on the ground and in the air, both facings.
    const p = (t + i * 11) % 120, dir = (Math.floor((t + i * 11) / 120) + i) % 2 ? B.left : B.right;
    if (p < 3) return B.heavy | dir;
    if (p >= 30 && p < 33) return B.heavy;
    if (p >= 60 && p < 64) return B.jump | dir;
    if (p >= 68 && p < 71) return B.heavy | dir;
    if (p >= 90 && p < 93) return B.down | B.heavy;
    return 0;
  }
  const SCENARIOS = {
    'idle-1': { desc: 'One idle fighter on screen', frames: 360, alone: true, input: () => 0 },
    'idle-8': { desc: 'Eight idle fighters on screen', frames: 360, input: () => 0 },
    'locomotion-8': { desc: 'Eight fighters running, jumping and sliding', frames: 600, input: moveBits },
    'attacks-8': { desc: 'Eight fighters performing different attacks', frames: 600, input: attackBits },
    'spins-8': { desc: 'Consecutive heavy/roundhouse strikes, aerial and grounded, both facings', frames: 600, input: spinBits },
    'props-8': { desc: 'Eight fighters among 40 physics objects', frames: 600, props: 40, input: (i, t) => (i % 2 ? attackBits(i, t) : moveBits(i, t)) },
    'destruction-8': { desc: 'Strikes, debris, impacts and effects around breakables', frames: 600, props: 24, input: attackBits, near: 'breakable' },
    'timestop-8': { desc: 'Time stop with eight active fighters', frames: 600, timestop: [[40, 0], [330, 4]], input: (i, t) => (i % 2 ? attackBits(i, t) : moveBits(i, t)) },
    'split-8': { desc: 'Split screen, eight fighters', frames: 600, split: true, input: (i, t) => (i % 2 ? attackBits(i, t) : moveBits(i, t)) },
    'match': { desc: 'Representative 4v4 capture-the-flag match (bots)', frames: 900, bots: true, spread: true }
  };

  // ---------------------------------------------------------------- scenario setup
  function setup(name, opt = {}) {
    const S = SCENARIOS[name]; if (!S) throw Error('unknown scenario ' + name);
    const G = FT.Game;
    seedRandom(opt.seed || 1234);
    const locals = S.split ? [{ device: 'kb1', team: 0, name: 'P1' }, { device: 'kb2', team: 1, name: 'P2' }] : [{ device: 'kb1', team: 0, name: 'P1' }];
    G.startLocal({ size: 4, school: 0, diff: 'normal', seed: opt.seed || 9, locals, time: 99999 });
    const w = G.world;
    if (!S.spread) {
      let x0 = 1600;
      if (S.near === 'breakable' && w.breakables && w.breakables.length) { const b = w.breakables.find(b => !b.broken && Math.abs(b.y || 0) < 5) || w.breakables[0]; x0 = (b.x ?? b.x0 ?? 1600) - 140; }
      w.fighters.forEach((f, i) => { f.x = S.alone && i ? 900 + i * 300 + 4000 : x0 + i * 35; f.y = 0; f.vx = f.vy = 0; f.grounded = false; f.room = w.roomAt(f.x, -30); });
      for (let k = 0; k < (S.props || 0); k++) { const p = w.addProp(['trashcan', 'cone', 'ball', 'can'][k % 4], x0 - 120 + (k * 23) % 420, -20 - (k % 3) * 30); if (p) p.room = w.roomAt(p.x, -30); }
    }
    const script = (seat, f) => {
      const t = w.tick, i = seat;
      if (S.timestop) for (const [at, who] of S.timestop) if (who === i) { if (t === at - 20) f.stopCharge = 1e6; if (t >= at && t < at + 3) return B.ability; }
      return S.input(i, t, f, w);
    };
    if (!S.bots) {
      for (const seat of Object.keys(G.bots)) G.bots[seat].think = (ww, f) => script(+seat, f);
      const Input = FT.Input;
      if (!Input.__perfBits) Input.__perfBits = Input.bits;
      Input.bits = ctrl => {
        const s = G.seats.find(s => s.ctrl === ctrl); if (!s) return 0;
        const f = w.fighters.find(f => f.seat === s.seat); return f ? script(s.seat, f) : 0;
      };
    } else if (FT.Input.__perfBits) FT.Input.bits = FT.Input.__perfBits;
    return { S, w };
  }

  // ---------------------------------------------------------------- optional instrumentation
  const timers = {};
  function wrap(obj, key, label) {
    const fn = obj && obj[key]; if (typeof fn !== 'function' || fn.__perf) return;
    const t = timers[label] = timers[label] || { ms: 0, calls: 0 };
    const w = function (...a) { const s = realNow(); try { return fn.apply(this, a); } finally { t.ms += realNow() - s; t.calls++; } };
    w.__perf = fn; obj[key] = w;
  }
  function instrument() {
    wrap(FT.World && FT.World.prototype, 'step', 'simulation');
    wrap(FT.Renderer && FT.Renderer.prototype, 'frame', 'renderer.frame');
    wrap(FT.Renderer && FT.Renderer.prototype, 'fighter', 'fighters (incl. secondary)');
    wrap(FT, 'drawFighter', 'drawFighter (cel paint+blit)');
    wrap(FT.SpatialSecondary, 'skirt', 'skirt solve');
    wrap(FT.SpatialSecondary, 'hair', 'hair solve');
    wrap(FT.SpatialSecondary, 'contact', 'skirt contact');
    wrap(FT.UniformCloth, 'update', 'uniform cloth');
    wrap(FT.HUD, 'draw', 'hud');
  }
  function resetTimers() { for (const k in timers) { timers[k].ms = 0; timers[k].calls = 0; } }
  const q = (a, v) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor((s.length - 1) * v))] : 0; };
  function stats(costs) { const n = costs.length, mean = costs.reduce((a, b) => a + b, 0) / Math.max(1, n); return { n, mean, p50: q(costs, .5), p95: q(costs, .95), p99: q(costs, .99), max: n ? Math.max(...costs) : 0, over16_7: costs.filter(c => c > 1000 / 60).length, over33: costs.filter(c => c > 1000 / 30).length }; }
  function memory() { const m = g.performance.memory; return m ? { usedMB: m.usedJSHeapSize / 1048576, totalMB: m.totalJSHeapSize / 1048576 } : null; }
  function caches() { const out = {}; try { if (FT.SpatialSecondary && FT.SpatialSecondary.cacheStats) out.skirt = FT.SpatialSecondary.cacheStats(); } catch (e) {} try { if (FT.CharReforged && FT.CharReforged.cacheStats) out.cels = FT.CharReforged.cacheStats(); } catch (e) {} return out; }
  function fnv(data) { let h = 0x811c9dc5; const u = new Uint32Array(data.buffer, data.byteOffset, data.byteLength >> 2); for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); }
  function canvasHash() { const cv = FT.Game.cv, c = cv.getContext('2d'); return fnv(c.getImageData(0, 0, cv.width, cv.height).data); }

  // ---------------------------------------------------------------- virtual-clock run (headless harness, deterministic)
  function runVirtual(name, opt = {}) {
    if (!virtual) throw Error('virtual mode not enabled');
    const { S } = setup(name, opt);
    const frames = opt.frames || S.frames, warm = opt.warmup ?? 60, out = { scenario: name, desc: S.desc, frames, warmup: warm, costs: [], hashes: [], ticks: [] };
    if (opt.instrument) instrument();
    const mem0 = memory();
    for (let i = 0; i < warm + frames; i++) {
      if (i === warm) { resetTimers(); }
      virtual.t += 1000 / 60;
      const cbs = virtual.queue.splice(0); const s = realNow();
      for (const cb of cbs) cb(virtual.t);
      const cost = realNow() - s;
      if (i >= warm) { out.costs.push(cost); out.ticks.push(FT.Game.world.tick); if (opt.hash) out.hashes.push(canvasHash()); }
    }
    out.stats = stats(out.costs); out.timers = JSON.parse(JSON.stringify(timers)); out.memory = { before: mem0, after: memory() }; out.caches = caches();
    if (!opt.keepCosts) delete out.costs;
    out.state = FT.Game.world.fighters.map(f => [f.state, Math.round(f.x * 100) / 100, Math.round(f.y * 100) / 100, f.hp]);
    return out;
  }

  // ---------------------------------------------------------------- real-hardware run (actual rAF cadence and GPU)
  function runReal(name, opt = {}) {
    return new Promise(res => {
      const { S } = setup(name, opt);
      const frames = opt.frames || S.frames, warm = opt.warmup ?? 90, gaps = [], cpu = [];
      if (opt.instrument) instrument();
      // Measure cadence between presented frames and the CPU cost of the game's own rAF callback.
      const G = FT.Game; let n = 0, last = 0;
      const origRender = FT.Renderer.prototype.frame;
      let frameCpu = 0; FT.Renderer.prototype.frame = function (...a) { const s = realNow(); try { return origRender.apply(this, a); } finally { frameCpu += realNow() - s; } };
      const mem0 = memory();
      function step(t) {
        if (n === warm) resetTimers();
        if (n > warm) { gaps.push(t - last); cpu.push(frameCpu); }
        last = t; frameCpu = 0;
        if (++n < warm + frames) g.requestAnimationFrame(step);
        else { FT.Renderer.prototype.frame = origRender; res({ scenario: name, desc: S.desc, frames, presented: stats(gaps), fps: 1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length), renderCpu: stats(cpu), timers: JSON.parse(JSON.stringify(timers)), memory: { before: mem0, after: memory() }, caches: caches(), userAgent: g.navigator.userAgent, viewport: [g.innerWidth, g.innerHeight], dpr: g.devicePixelRatio }); }
      }
      g.requestAnimationFrame(step);
    });
  }

  // ---------------------------------------------------------------- in-page report for ?perf (real hardware)
  async function realSuite() {
    const names = (query.match(/scenarios=([\w,-]+)/) || [])[1]?.split(',') || Object.keys(SCENARIOS);
    const box = g.document.createElement('pre'); box.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99;max-width:46vw;max-height:90vh;overflow:auto;background:rgba(10,12,20,.86);color:#e8f0ff;font:12px monospace;padding:10px;border-radius:6px;pointer-events:auto';
    g.document.body.appendChild(box); const results = [];
    const say = s => { box.textContent += s + '\n'; };
    say('FightTab Performance Intelligence — real hardware run. Keep this tab focused; do not resize.');
    for (const name of names) {
      say(`running ${name} (${SCENARIOS[name].desc}) ...`);
      const r = await runReal(name, { instrument: /instrument/.test(query) }); results.push(r);
      say(`  ${r.fps.toFixed(1)} FPS · frame p50 ${r.presented.p50.toFixed(1)} p95 ${r.presented.p95.toFixed(1)} p99 ${r.presented.p99.toFixed(1)} max ${r.presented.max.toFixed(1)} ms · render CPU p50 ${r.renderCpu.p50.toFixed(1)} p95 ${r.renderCpu.p95.toFixed(1)} ms · frames over 16.7 ms: ${r.presented.over16_7}`);
    }
    const blob = new Blob([JSON.stringify({ build: FT.version || "", when: new Date().toISOString(), results }, null, 1)], { type: 'application/json' });
    const a = g.document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'fighttab-perf-report.json'; a.textContent = 'Download JSON report'; a.style.cssText = 'color:#ffd27a;display:block;margin-top:8px';
    box.appendChild(a); say('done.'); g.FT_PERF_RESULTS = results;
  }

  FT.Perf = { SCENARIOS, setup, runVirtual, runReal, instrument, timers, stats, canvasHash, virtual: () => virtual, seedRandom, realRandom };
  if (cfg.mode === 'real' && g.addEventListener) g.addEventListener('load', () => { const go = () => (FT.Game && FT.Game.cv ? realSuite() : setTimeout(go, 200)); setTimeout(go, 800); });
})(globalThis);
