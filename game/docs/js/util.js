/* FightTab shared helpers. Loaded first; everything hangs off globalThis.FT. */
(function (g) {
  "use strict";
  const FT = g.FT || (g.FT = {});
  FT.edition = "fighttab-1.15.1-stable-motion";
  FT.version = "1.15.4-performance-reforging";
  FT.RESUME_FRAMES = 24; // 400 ms of room-local, authoritative reveal at 60 Hz.
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sign = v => (v > 0 ? 1 : v < 0 ? -1 : 0);
  const approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));
  const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const finite = (v, d = 0) => (Number.isFinite(v) ? v : d);
  // Small deterministic generator (mulberry32) so simulations replay identically.
  function rng(seed) {
    let s = seed >>> 0;
    const f = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.state = () => s;
    f.set = v => { s = v >>> 0; };
    return f;
  }
  // Input bits, shared by local input, bots and the network layer.
  const B = {
    left: 1, right: 2, up: 4, down: 8, jump: 16, dash: 32, light: 64, medium: 128, heavy: 256,
    guard: 512, grab: 1024, special: 2048, ability: 4096, interact: 8192, env: 16384, pass: 32768, ping: 65536
  };
  const BUTTONS = Object.keys(B);
  FT.util = { NO_AUTO: 131072, clamp, lerp, sign, approach, overlap, finite, rng, B, BUTTONS };
})(globalThis);
