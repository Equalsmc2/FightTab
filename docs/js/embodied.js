/* FT.Embodied — "Embodied Information" (a branch of Kinetic Materialism).
   Don't tell the player what is happening if you can make them perceive it.
   Hierarchy: the game itself > world-attached information > contextual screen information > permanent HUD.
   Presentation only: nothing here mutates the simulation. Modes (persisted in settings.hudMode):
     embodied  world-integrated information, compact personal readout, living CTF bar
     hybrid    world-integrated information PLUS the conventional fixed panels
     classic   the previous conventional HUD, untouched
   Materials: clockwork (Canary), paper (Janny), tension + glass (Harrison), cloth (flags), fields (trackers), light (prompts).
   All original drawing code from observable interaction principles; no third-party source. */
(function (g) {
  'use strict';
  const FT = g.FT, {clamp} = FT.util;
  const S = () => FT.Game?.settings || {};
  const MODES = ['embodied', 'hybrid', 'classic'];
  const mode = () => { const m = S().hudMode; return MODES.includes(m) ? m : 'embodied'; };
  const active = () => mode() !== 'classic';
  const fixedPanels = () => mode() !== 'embodied';
  const reduced = () => !!S().reduceMotion || !!g.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const tickNow = () => FT.Game?.world?.tick || 0;
  const TEAM = ['#7aa7f0', '#f09a55'], INK = '#1d1a22', PAPER = '#f6f1e7', BRASS = '#d9b45a';
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const spring = (age, dur = 40, amp = 1) => age < 0 || age > dur ? 0 : amp * Math.exp(-age / (dur * .22)) * Math.cos(age * .55);

  // ---------- per-object memory (small, keyed by id; pruned) ----------
  const mem = new Map();
  function remember(key, make) { let m = mem.get(key); if (!m) { m = make(); mem.set(key, m); if (mem.size > 96) mem.delete(mem.keys().next().value); } return m; }

  // ---------- physical typography: values that move continuously ----------
  const rolls = new Map();
  function roll(key, target, tick) {
    let r = rolls.get(key); if (!r) { r = {v: target, vel: 0, t: -1}; rolls.set(key, r); }
    if (r.t !== tick) {
      if (reduced()) { r.v = target; r.vel = 0; }
      else { const d = target - r.v; r.vel = r.vel * .62 + d * .17; r.v += r.vel; if (Math.abs(d) < .05 && Math.abs(r.vel) < .05) { r.v = target; r.vel = 0; } }
      r.t = tick;
    }
    return r;
  }
  // Compresses slightly along the axis of change and recovers; never below readability (immediate value is shown once settled).
  function num(ctx, key, target, x, y, tick, digits = 0) {
    const r = roll(key, target, tick), sq = 1 - Math.min(.16, Math.abs(r.vel) * .018);
    ctx.save(); ctx.translate(x, y + r.vel * .25); ctx.scale(1 + (1 - sq) * .5, sq);
    ctx.fillText(digits ? r.v.toFixed(digits) : String(Math.round(r.v)), 0, 0); ctx.restore();
    return r;
  }

  // ---------- input mapping ----------
  function seatDevice(f) { const l = FT.Game?.locals?.find(q => q.seat === f.seat); return l?.ctrl || 'kb1'; }
  function touchPlayer() { return !!(FT.Mobile?.settings?.enabled && g.matchMedia?.('(pointer: coarse)').matches); }
  function keyLabel(f, action) {
    const dev = seatDevice(f);
    if (dev.startsWith('pad')) return '●';
    const m = FT.Input?.keys?.()[dev === 'kb2' ? 1 : 0]?.[action];
    return m?.[0] ? FT.Input.label(m[0]) : '?';
  }

  // ---------- character-bound health (segments; Context-Meter-like quantity by organised density) ----------
  function segments(hp, max, n = 10) { const out = []; for (let i = 0; i < n; i++) out.push(clamp((hp - i * max / n) / (max / n), 0, 1)); return out; }
  function healthAlpha(f, max, sinceHit, local) {
    if (f.hp <= max * .35) return .95;
    const recent = sinceHit >= 0 && sinceHit < 150 ? 1 - sinceHit / 150 : 0;
    return Math.max(f.hp < max ? (local ? .6 : .5) : (local ? .3 : .2), recent);
  }
  function drawHealth(ctx, f, w, local) {
    const P = FT.fighters[f.char], max = P.hp || 100, tick = w.tick;
    const m = remember('hp' + f.id, () => ({hp: f.hp, ghost: f.hp, hit: -1e9, t: -1}));
    if (m.t !== tick) {
      if (f.hp < m.hp - .01) { m.hit = tick; m.ghost = Math.max(m.ghost, m.hp); }
      m.hp = f.hp; m.ghost = Math.max(f.hp, m.ghost - (reduced() ? 99 : .8)); m.t = tick;
    }
    const a = healthAlpha(f, max, tick - m.hit, local); if (a < .04) return;
    const seg = segments(f.hp, max), gseg = segments(m.ghost, max), low = f.hp <= max * .35, team = f.team ? 1 : 0;
    const age = tick - m.hit, press = reduced() ? 0 : spring(age, 22, .14), n = seg.length, sw = 5.2, gap = 1.6, tw = n * (sw + gap) - gap;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(f.x, f.y + 8); ctx.scale(1 - Math.abs(press) * .5, 1 + press);
    for (let i = 0; i < n; i++) {
      const x = -tw / 2 + i * (sw + gap), sk = team ? 1.4 : 0;
      const quad = (fx, w2) => { ctx.beginPath(); ctx.moveTo(x + sk, 0); ctx.lineTo(x + sk + w2, 0); ctx.lineTo(x + w2, 3.4); ctx.lineTo(x, 3.4); ctx.closePath(); ctx.fill(); };
      ctx.fillStyle = 'rgba(20,18,26,.55)'; quad(0, sw);
      if (gseg[i] > seg[i]) { ctx.fillStyle = '#f5e6c8'; quad(0, sw * gseg[i]); }
      if (seg[i] > 0) { ctx.fillStyle = low ? '#ff6b57' : TEAM[team]; quad(0, sw * seg[i]); }
    }
    if (low) { ctx.fillStyle = '#ff6b57'; ctx.beginPath(); ctx.moveTo(-3, 6.5); ctx.lineTo(3, 6.5); ctx.lineTo(0, 4.4); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }

  // ---------- contextual, world-attached interaction prompt (warm tooltip + morphing popover) ----------
  const prompt = {key: '', x: 0, y: 0, a: 0, born: 0, lastSeen: -1e9, owner: 0};
  function promptTarget(w, f) {
    const c = FT.Fighter.interactCandidate(w, f);
    return c && (c.type === 'pickup' || c.type === 'ally' || c.type === 'door') ? c : null;
  }
  function drawPrompt(ctx, f, w) {
    const c = promptTarget(w, f), tick = w.tick;
    if (!c) { if (tick - prompt.lastSeen > 14) prompt.a = 0; else prompt.a = Math.max(0, prompt.a - .12); if (prompt.a <= .02) return; }
    else {
      const key = c.type + (c.id || 'd') + ':' + f.id, nx = c.x, ny = c.y - c.h / 2 - 16;
      if (tick - prompt.lastSeen > 14 || prompt.owner !== f.id) { prompt.x = c.x; prompt.y = c.y; prompt.born = tick; prompt.a = 0; }  // grows out of the object
      // moving between related targets keeps the existing tooltip warm: glide, don't restart
      const k = reduced() ? 1 : .32; prompt.x += (nx - prompt.x) * k; prompt.y += (ny - prompt.y) * k;
      prompt.a = Math.min(1, prompt.a + (reduced() ? 1 : .16)); prompt.key = key; prompt.label = c.label; prompt.type = c.type; prompt.ox = c.x; prompt.oy = c.y; prompt.lastSeen = tick; prompt.owner = f.id;
    }
    const grow = ease(reduced() ? 1 : (tick - prompt.born) / 9) * prompt.a, touch = touchPlayer() && f.seat === 0;
    const kl = prompt.type === 'door' ? (touch ? '↑ USE' : '↑ ' + keyLabel(f, 'interact')) : (touch ? 'USE' : keyLabel(f, 'interact'));
    ctx.save(); ctx.font = '900 8px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const kw = Math.max(15, ctx.measureText(kl).width + 8), lw = ctx.measureText(prompt.label).width, W = (kw + lw + 12) * grow, H = 15 * (.4 + .6 * grow);
    const x = prompt.x - (kw + lw + 12) / 2, y = prompt.y;
    ctx.globalAlpha = grow;
    // tether to its object (light, not decoration: it says WHICH object)
    ctx.strokeStyle = 'rgba(245,230,200,.55)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(prompt.x, y + H / 2); ctx.lineTo(prompt.ox ?? prompt.x, (prompt.oy ?? y) - 2); ctx.stroke();
    ctx.fillStyle = 'rgba(29,26,34,.9)'; ctx.beginPath(); ctx.roundRect(x + ((kw + lw + 12) - W) / 2, y - H / 2, W, H, 4); ctx.fill();
    if (grow > .6) {
      ctx.fillStyle = PAPER; ctx.beginPath(); ctx.roundRect(x + 3, y - 5.5, kw, 11, touch ? 5.5 : 3); ctx.fill();
      ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.fillText(kl, x + 3 + kw / 2, y + .5);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(prompt.label, x + kw + 7, y + .5);
    }
    ctx.restore();
  }

  // ---------- Canary: clockwork, time and light ----------
  function canaryDial(ctx, f, w, local) {
    const P = FT.fighters.canary, st = P.stop, myStop = w.stops.find(s => s.owner === f.id), tick = w.tick;
    const winding = f.state === 'stopwind' || !!f.slideRev, setting = f.state === 'stopcast';
    const charge = local ? f.stopCharge || 0 : 0;
    if (!myStop && !winding && !setting && charge <= 0) { remember('cd' + f.id, () => ({})).ready = false; return; }
    const m = remember('cd' + f.id, () => ({ready: false, click: -1e9}));
    const isReady = charge >= st.minCharge;
    if (local && isReady && !m.ready) m.click = tick;
    m.ready = isReady;
    const k = myStop ? myStop.t / myStop.max : clamp(charge / st.frames, 0, 1), R = 11;
    const ax = f.x - f.face * 21, ay = f.y - 64 - (f.tagLift || 0) * .5;
    const frozenWorld = w.stops.length > 0, amb = frozenWorld || reduced() ? 0 : Math.sin(tick * .09);   // ambient motion halts during time stop
    const age = tick - m.click, over = reduced() ? 0 : spring(age, 26, .5);
    ctx.save(); ctx.translate(ax, ay + amb * .6);
    ctx.fillStyle = 'rgba(29,26,34,.82)'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 1.4; ctx.stroke();
    if (age >= 0 && age < 16 && !reduced()) { ctx.globalAlpha = 1 - age / 16; ctx.strokeStyle = '#fff2c4'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, R + 2 + age * .5, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    // segments wind up, one stroke per twelfth; the stored amount is also readable without colour (count of lit ticks)
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 6, lit = i / 12 < k - .001;
      ctx.strokeStyle = lit ? '#ffe08a' : 'rgba(255,255,255,.28)'; ctx.lineWidth = lit ? 1.6 : 1;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * (R - 4), Math.sin(a) * (R - 4)); ctx.lineTo(Math.cos(a) * (R - 1.6), Math.sin(a) * (R - 1.6)); ctx.stroke();
    }
    // restrained temporal arc + comet trail behind the hand
    const ha = -Math.PI / 2 + k * Math.PI * 2 + over;
    if (k > 0) { ctx.strokeStyle = 'rgba(255,224,138,.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R + 3.2, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke(); }
    if (!reduced()) for (let i = 1; i <= 6; i++) { ctx.globalAlpha = .5 - i * .075; ctx.fillStyle = '#ffe08a'; const a = ha - i * .1; ctx.beginPath(); ctx.arc(Math.cos(a) * (R - 5), Math.sin(a) * (R - 5), 1.7 - i * .18, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.strokeStyle = isReady || myStop ? '#fff2c4' : '#ffe08a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ha) * (R - 3), Math.sin(ha) * (R - 3)); ctx.stroke();
    ctx.fillStyle = BRASS; ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, 7); ctx.fill();
    if (local || myStop) {   // precise reading, where it is needed
      const secs = (myStop ? myStop.t : charge) / 60;
      ctx.font = '900 8px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(29,26,34,.8)'; ctx.beginPath(); ctx.roundRect(-13, R + 4, 26, 11, 3); ctx.fill();
      ctx.fillStyle = myStop ? '#fff2c4' : isReady ? '#ffe08a' : '#cfc8d8';
      ctx.fillText((myStop ? '' : isReady ? '' : '') + secs.toFixed(1) + 's', 0, R + 9.5);
    }
    ctx.restore();
  }

  // ---------- Harrison: spatial tension + glass ----------
  function harrisonTension(ctx, f, w, local) {
    const bank = FT.Woodrow ? FT.Woodrow.bank(f) : 0, v = Math.hypot(f.vx, f.vy), tick = w.tick;
    const ro = FT.Woodrow.readout(f), cx = f.x, cy = f.y - 36;
    const m = remember('ht' + f.id, () => ({wake: 0, t: -1}));
    if (m.t !== tick) {
      const target = !f.frozen ? clamp(Math.max((v - 7.2) / 11.5, (f.woodFlow || 0) / 30, f.woodChain ? .22 : 0), 0, 1) : 0;
      m.wake += (target - m.wake) * (reduced() ? 1 : target > m.wake ? .28 : .14);
      m.t = tick;
    }
    if (m.wake > .03 && v > .1 && !f.frozen) {   // space strains and sheds pressure only when speed is meaningful
      const dx = f.vx / v, dy = f.vy / v, px = -dy, py = dx, a = Math.atan2(dy, dx), wake = m.wake;
      const L = 12 + wake * 34 + Math.min(12, (f.woodFlow || 0) * .35), tail = 8 + wake * 8;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.lineCap = 'round';
      for (const lane of [-1, 0, 1]) {
        const off = lane * (5.5 + wake * 3), bend = lane * (4.8 + wake * 6.5), alpha = lane === 0 ? .30 + wake * .22 : .18 + wake * .18;
        ctx.strokeStyle = `rgba(185,235,224,${alpha})`; ctx.lineWidth = lane === 0 ? 1.7 : 1.15;
        ctx.beginPath(); ctx.moveTo(-6, off); ctx.quadraticCurveTo(-L * .34, off + bend * .35, -L, off + bend); ctx.stroke();
      }
      if (!reduced()) {
        const dots = fieldDots(L * 6, tick, 0, false, 5);
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i], u = i / Math.max(1, dots.length - 1), off = (Math.sin(tick * .12 + i * .8) * (1 - u) * 2.2);
          ctx.fillStyle = `rgba(238,248,243,${(.22 + wake * .22) * (1 - u * .55)})`;
          ctx.beginPath(); ctx.arc(-tail - d.d * .62, off, Math.max(.75, d.r * .55), 0, 7); ctx.fill();
        }
      }
      ctx.restore();
    }
    if (bank > 0) {   // stored force: brackets compress around the body, aimed at the stored direction
      const kk = clamp(Math.sqrt(bank) / 25, 0, 1), a = Number.isFinite(ro.angle) ? ro.angle : (f.face > 0 ? 0 : Math.PI), r = 30 - kk * 9, sh = reduced() ? 0 : Math.sin(tick * .5) * kk * .6;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.lineCap = 'round'; ctx.strokeStyle = `rgba(160,235,215,${.35 + kk * .5})`; ctx.lineWidth = 1.4;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(0, 0, r + sh, s * .35, s * 1.05 + (s > 0 ? 0 : 0)); ctx.stroke(); }
      for (let i = 0; i < 3; i++) { const x = r + 5 + i * 4 * (1 + kk); ctx.globalAlpha = .75 - i * .2; ctx.beginPath(); ctx.moveTo(x, -3 + i); ctx.lineTo(x + 4, 0); ctx.lineTo(x, 3 - i); ctx.stroke(); }
      ctx.globalAlpha = 1;
      if (!reduced()) {
        ctx.strokeStyle = `rgba(245,255,250,${.18 + kk * .22})`; ctx.lineWidth = 1;
        for (const y of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(r - 7, y); ctx.lineTo(r - 1, y * .55); ctx.stroke(); }
      }
      ctx.restore();
    }
    if (local && v > 8 && f.woodChain) {   // precise speed only when it matters
      ctx.save(); ctx.font = '900 8px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(190,235,225,.85)'; num(ctx, 'sp' + f.id, v, f.x, f.y + 22, tick, 1); ctx.restore();
    }
  }
  // restrained glass fracture on a beat, dispersive release streak (world-space FX list; also used by Janny folds)
  const fx = [];
  function pushFx(e) { fx.push(e); if (fx.length > 24) fx.shift(); }
  function worldFx(ctx, w, room) {
    const tick = w.tick;
    for (let i = fx.length - 1; i >= 0; i--) {
      const e = fx[i], age = tick - e.t, life = e.life || 20;
      if (age > life || age < 0) { if (age > life) fx.splice(i, 1); continue; }
      if (e.room !== undefined && room !== undefined && e.room !== room) continue;
      const u = age / life; ctx.save(); ctx.translate(e.x, e.y);
      if (e.kind === 'release') {   // chromatic dispersion along the direction of release
        const a = e.a, L = 46 * ease(u * 2.2) + 8; ctx.rotate(a); ctx.lineCap = 'round';
        [['rgba(120,230,255,', -1.6], ['rgba(255,255,255,', 0], ['rgba(255,120,200,', 1.6]].forEach(([c, off]) => { ctx.strokeStyle = c + (.55 * (1 - u)) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(10, off); ctx.lineTo(10 + L, off * (1 + u)); ctx.stroke(); });
      } else if (e.kind === 'crack') {   // thresholds crossed: a small glass fracture, not a screen effect
        ctx.strokeStyle = `rgba(230,250,255,${.8 * (1 - u)})`; ctx.lineWidth = 1; ctx.beginPath();
        for (let k = 0; k < 5; k++) { const a = k * 1.26 + e.seed, l = 9 + (k % 2) * 7 + u * 4; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * l * .5, Math.sin(a) * l * .5); ctx.lineTo(Math.cos(a + .25) * l, Math.sin(a + .25) * l); }
        ctx.stroke();
      } else if (e.kind === 'fold') {   // paired notes reunite: the paper folds shut
        const fold = ease(u * 1.4); ctx.fillStyle = FT.Janny.colors[e.slot]; ctx.strokeStyle = '#322532'; ctx.lineWidth = 1; ctx.globalAlpha = 1 - u * u;
        ctx.scale(1 - fold * .9, 1 + fold * .15); ctx.rotate(fold * .6); ctx.fillRect(-7, -7, 14, 14); ctx.strokeRect(-7, -7, 14, 14);
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(7, 7); ctx.lineTo(7 - 7 * fold, 7); ctx.lineTo(7, 7 - 7 * fold); ctx.fill();
      }
      ctx.restore();
    }
  }
  // Tension thread between a note and its twin (Janny): taut and travelling bead, only the owner's pair.
  function thread(ctx, ax, ay, bx, by, color, tick) {
    const mx = (ax + bx) / 2, my = (ay + by) / 2 + Math.min(26, Math.hypot(bx - ax, by - ay) * .12), u = reduced() ? .5 : (tick % 50) / 50;
    ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha = .8; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
    const px = (1 - u) * (1 - u) * ax + 2 * u * (1 - u) * mx + u * u * bx, py = (1 - u) * (1 - u) * ay + 2 * u * (1 - u) * my + u * u * by;
    ctx.fillStyle = '#fff8e7'; ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(px, py, 2.4, 0, 7); ctx.fill(); ctx.restore();
  }

  // ---------- per-fighter world pass (called from Renderer.label, world space) ----------
  function fighter(ctx, f, opt, world) {
    const w = world || FT.Game?.world; if (!w || f.state === 'ko') return;
    const local = !!(opt && opt.localIds && opt.localIds.includes(f.id));
    if (!opt?.abilityOnly) drawHealth(ctx, f, w, local);
    if (f.char === 'canary') canaryDial(ctx, f, w, local);
    else if (f.char === 'dummy' && FT.Woodrow) harrisonTension(ctx, f, w, local);
    if (local && !opt?.abilityOnly) drawPrompt(ctx, f, w);
  }

  // ---------- compact personal readout (replaces the large card in embodied mode) ----------
  function personal(ctx, x, y, w, f, opt) {
    const P = FT.fighters[f.char], tick = w.tick, max = P.hp || 100, touch = touchPlayer();
    if (touch) { x = 16; y = 14 + (w.opt.mode === 'rivalry' ? 62 : 0); }
    ctx.save(); ctx.textBaseline = 'middle';
    const col = FT.Char.SEAT_COLORS[f.seat % 8], team = f.team ? 1 : 0;
    ctx.fillStyle = 'rgba(29,26,34,.78)'; ctx.beginPath(); ctx.roundRect(x, y, 168, 26, 8); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x + 5, y + 5, 16, 16, 4); ctx.fill();
    ctx.fillStyle = INK; ctx.font = '900 11px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(f.seat + 1, x + 13, y + 13.5);
    const seg = segments(f.hp, max), low = f.hp <= max * .35;
    for (let i = 0; i < seg.length; i++) {
      const sx = x + 28 + i * 9.2; ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(sx, y + 9, 7.6, 8);
      if (seg[i] > 0) { ctx.fillStyle = low ? '#ff6b57' : TEAM[team]; ctx.fillRect(sx, y + 9, 7.6 * seg[i], 8); }
    }
    ctx.fillStyle = '#fff'; ctx.font = '900 12px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'right'; num(ctx, 'php', f.hp, x + 162, y + 13.5, tick);
    // character readout: one short line, only when meaningful
    let line = '';
    if (f.char === 'canary') { const st = w.stops.find(s => s.owner === f.id); const c = st ? st.t : f.stopCharge || 0; if (c > 0) line = (st ? 'STOP ' : c >= P.stop.minCharge ? 'TIME READY ' : 'WINDING ') + (c / 60).toFixed(1) + 's'; }
    else if (f.char === 'dummy' && FT.Woodrow) { const b = FT.Woodrow.bank(f); if (b > 0 || f.woodChain) line = (b > 0 ? 'STORED ' + FT.Woodrow.amount(b) + ' P' : '') + (f.woodChain ? (b > 0 ? ' · ' : '') + 'CADENCE ×' + f.woodChain : ''); }
    else if (f.char === 'janny' && FT.Janny) { const m = FT.Janny.display(w, f) & 255; const n = (m.toString(2).match(/1/g) || []).length; if (n) line = 'PAIRS ' + n + '/8'; }
    if (line) { ctx.font = '800 9px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'left'; const lw = ctx.measureText(line).width + 14; ctx.fillStyle = 'rgba(29,26,34,.72)'; ctx.beginPath(); ctx.roundRect(x + 174, y + 5, lw, 16, 6); ctx.fill(); ctx.fillStyle = '#ffe9b3'; ctx.fillText(line, x + 181, y + 13.5); }
    // essential, contextual state (never hidden)
    const msg = f.state === 'carried' && f.heldBy ? (w.fighter(f.heldBy)?.team === f.team ? keyLabel(f, 'interact') + ' / JUMP TO DISMOUNT' : 'MASH TO ESCAPE ' + (f.carryMash || 0) + '/10') : f.state === 'netted' ? 'MASH TO ESCAPE ' + (f.netMash || 0) + '/8' : f.banner >= 0 ? 'FLAG · ' + keyLabel(f, 'pass') + ' THROW' : '';
    if (msg) { ctx.font = '900 11px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText(msg, x + 2, y - 9); }
    ctx.restore();
  }

  // ---------- living CTF bar: cloth, tension, connection ----------
  function pennant(ctx, x, y, team, st, tick, ripple, settle) {
    const w = 20, h = 13, amp = st === 'stand' ? .9 : st === 'dropped' ? 2.8 : 1.8, jit = st === 'dropped' && !reduced() ? Math.sin(tick * .9) * .22 : 0;
    const wave = u => reduced() ? 0 : Math.sin(u * 5 - tick * .18) * amp * u + (ripple ? Math.sin(u * 7 - tick * .5) * 3.2 * u * ripple : 0);
    ctx.save(); ctx.translate(x, y); ctx.rotate(jit + (settle ? spring(settle, 36, .35) : 0));
    ctx.strokeStyle = '#ede5d1'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -h - 3); ctx.lineTo(0, 7); ctx.stroke();
    ctx.fillStyle = TEAM[team]; ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -h);
    for (let i = 1; i <= 8; i++) { const u = i / 8; ctx.lineTo(u * w, -h + wave(u)); }
    if (team) ctx.lineTo(w - 6, -h / 2 + wave(.7) * .6);          // swallowtail (Wildcats); straight edge (Owls): shape, not only colour
    for (let i = 8; i >= 0; i--) { const u = i / 8; ctx.lineTo(u * w, -3 + wave(u)); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = '900 8px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(team ? 'S' : 'N', w * .36, -h / 2 + 1);
    ctx.restore();
  }
  function ctfBar(ctx, VW, w, me) {
    const cx = VW / 2, y = 14, tick = w.tick, sep = 124, homes = w.flagHomes || [];
    ctx.save(); ctx.textBaseline = 'middle';
    const gr = ctx.createLinearGradient(cx - 190, 0, cx + 190, 0); gr.addColorStop(0, 'rgba(29,26,34,0)'); gr.addColorStop(.2, 'rgba(29,26,34,.62)'); gr.addColorStop(.8, 'rgba(29,26,34,.62)'); gr.addColorStop(1, 'rgba(29,26,34,0)');
    ctx.fillStyle = gr; ctx.fillRect(cx - 190, y - 2, 380, 44);
    if (w.banners.some(b => b.state !== 'stand')) { ctx.fillStyle = gr; ctx.fillRect(cx - 190, y + 40, 380, 18); ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - sep, y + 44); ctx.lineTo(cx + sep, y + 44); ctx.stroke(); }   // the lane exists only while a flag is away
    // timer (compact, fixed)
    const t = Math.max(0, Math.ceil(w.match.time / 60)), low = w.match.time < 3600;
    ctx.font = '900 17px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = low ? '#ff8a72' : '#fff'; ctx.fillText(Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'), cx, y + 14);
    ctx.font = '800 8px "Segoe UI", Arial, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText('FIRST TO ' + w.opt.captureLimit, cx, y + 28);
    for (const team of [0, 1]) {
      const ax = cx + (team ? sep : -sep), b = w.banners[team], st = b.state === 'stand' ? 'stand' : b.state === 'carried' ? 'carried' : 'dropped';
      const m = remember('flag' + team, () => ({st: 'stand', t0: -1e9, score: w.match.score[team], cap: -1e9, prog: 0}));
      if (m.st !== st) { if (st === 'stand') m.settle = tick; m.st = st; m.t0 = tick; }
      if (w.match.score[team] > m.score) m.cap = tick; m.score = w.match.score[team];
      // progress away from home: 0 at base, 1 at the far base
      const home = homes[team] || b, far = homes[1 - team] || home, dd = Math.hypot(far.x - home.x, far.y - home.y) || 1;
      const target = st === 'stand' ? 0 : clamp(Math.hypot(b.x - home.x, b.y - home.y) / dd, .1, 1);
      m.prog += (target - m.prog) * (reduced() ? 1 : .08);
      const dir = team ? -1 : 1, lane = y + 44, blend = ease(m.prog * 5), restX = ax + dir * 24, restY = y + 21;
      const fxp = restX + (ax + dir * (24 + m.prog * (sep * 2 - 48)) - restX) * blend, fy = restY + (lane - restY) * blend;
      // anchor: circle (Owls) / diamond (Wildcats)
      ctx.fillStyle = TEAM[team]; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath();
      if (team) { ctx.moveTo(ax, y + 8); ctx.lineTo(ax + 9, y + 20); ctx.lineTo(ax, y + 32); ctx.lineTo(ax - 9, y + 20); ctx.closePath(); } else ctx.arc(ax, y + 20, 9, 0, 7);
      ctx.fill(); ctx.stroke();
      const glow = tick - m.cap; if (glow >= 0 && glow < 40 && !reduced()) { ctx.strokeStyle = `rgba(255,240,200,${1 - glow / 40})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(ax, y + 20, 11 + glow * .3, 0, 7); ctx.stroke(); }
      // tether between anchor and flag: taut when carried, dotted + slack when dropped, absent at rest
      if (st !== 'stand') {
        ctx.strokeStyle = TEAM[team]; ctx.lineWidth = 1.2; ctx.globalAlpha = .85; if (st === 'dropped') ctx.setLineDash([2, 3]);
        const sag = st === 'dropped' ? 6 : 0; ctx.beginPath(); ctx.moveTo(ax, y + 29); ctx.quadraticCurveTo((ax + fxp) / 2, (y + 29 + fy) / 2 + sag, fxp, fy - 2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
      const ripple = glow >= 0 && glow < 40 && !reduced() ? 1 - glow / 40 : 0;
      pennant(ctx, fxp, fy, team, st, tick, ripple, m.settle != null ? tick - m.settle : 0);
      if (st === 'dropped' && w.opt.bannerReturn) { const k = clamp(b.timer / w.opt.bannerReturn, 0, 1); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(fxp + 9, fy - 8, 10, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke(); }
    }
    // score numerals sit between the anchors and the timer
    ctx.font = '900 24px "Segoe UI", Arial, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    num(ctx, 'sc0', w.match.score[0], cx - 58, y + 21, tick); num(ctx, 'sc1', w.match.score[1], cx + 58, y + 21, tick);
    ctx.restore();
  }

  // ---------- directional-force trackers (fields bending toward targets) ----------
  const PRIORITY = {flag: 0, trombone: 1, cushion: 1, sticky: 2, springboard: 3, scooter: 3};
  const priority = t => PRIORITY[t.icon] ?? 4;
  // Pure geometry (tested). dist = screen px from the badge to its target. Bounded: concentration rises with distance, never past clamp.
  function fieldDots(dist, tick, motion, urgent, n = 9) {
    const far = clamp(dist / 700, 0, 1), spacing = 7.2 - 3.6 * far, bend = reduced() ? 0 : (2.6 - 1.8 * far), out = [];
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), along = (spacing * i) * (1 - .035 * i * (.4 + far)), pull = Math.sin(i * .55 + tick * .09) * bend * (1 - u);
      const pulse = urgent && !reduced() ? .75 + .25 * Math.sin(tick * .14 - i * .5) : 1;
      out.push({d: along, off: pull + motion * u * .5, r: 1.9 * (1 - u * .62), a: (.92 - u * .72) * pulse});
    }
    return out;
  }
  const trk = new Map();
  function trackerMotion(t, tick) {
    const m = remember('trk' + t.key, () => ({x: t.tx, y: t.ty, vx: 0, vy: 0, t: -1}));
    if (m.t !== tick) { m.vx = m.vx * .7 + (t.tx - m.x) * .3; m.vy = m.vy * .7 + (t.ty - m.y) * .3; m.x = t.tx; m.y = t.ty; m.t = tick; }
    return m;
  }

  // ---------- sound as information (SND01 cues; pitch carries meaning; never the only channel) ----------
  function cue(action, scale, rate) { try { FT.Audio?.interfaceSound?.(action, scale, rate); } catch (_) {} }
  const lastEvents = new WeakMap();
  function events(w, me) {
    if (!active() || !w || w.tick === lastEvents.get(w)) return; lastEvents.set(w,w.tick);
    for (const e of w.events || []) {
      const mine = me && e.id === me.id;
      if (e.t === 'woodexchange' && e.mode?.startsWith('release') && e.x !== undefined) { pushFx({kind: 'release', x: e.x, y: e.y - 30, a: e.angle ?? 0, t: w.tick, life: 16, room: e.room}); if (mine) cue('select', .8, 1.3); }
      else if (e.t === 'woodbeat' && e.x !== undefined) { pushFx({kind: 'crack', x: e.x, y: e.y - 34, t: w.tick, life: 20, seed: (e.x * 13) % 6, room: e.room}); }
      else if (e.t === 'stickyRecall') { pushFx({kind: 'fold', x: e.x, y: e.y, slot: e.slot, t: w.tick, life: 22, room: e.room}); if (mine) cue('back', .7, 1.22); }
      else if (e.t === 'score') cue('success', .55, 1);
      else if (e.t === 'drop') cue('caution', .35, .9);
    }
    if (me?.char === 'canary') { const m = remember('cd' + me.id, () => ({ready: false})); const st = FT.fighters.canary.stop; const r = (me.stopCharge || 0) >= st.minCharge; if (r && !m.sound) cue('on', .6, 1.5); m.sound = r; }
    for (const b of w.banners || []) {
      const m = remember('fs' + b.team, () => ({st: b.state})); if (m.st !== b.state) {
        if (b.state === 'carried' && m.st === 'stand') cue('caution', .45, 1.1); else if (b.state === 'stand' && m.st !== 'stand') cue('enter', .45, 1); m.st = b.state;
      }
    }
  }

  FT.Embodied = {mode, active, fixedPanels, reduced, MODES, fighter, personal, ctfBar, fieldDots, trackerMotion, priority, worldFx, thread, events, keyLabel, segments, healthAlpha, num, roll, spring, promptTarget, touchPlayer, _mem: mem, _fx: fx};
})(globalThis);
