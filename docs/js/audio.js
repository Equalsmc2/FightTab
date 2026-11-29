/* Code-synthesized sound effects and music (WebAudio). No samples, no external assets. */
(function (g) {
  "use strict";
  const FT = g.FT;
  let ac = null, master, sfxBus, musBus, musFilter, noiseBuf, started = false;
  const S = { music: 0.55, sfx: 0.8, mute: false };
  try { Object.assign(S, JSON.parse(localStorage.getItem("fighttab.audio") || "{}")); } catch (_) {}
  const save = () => { try { localStorage.setItem("fighttab.audio", JSON.stringify(S)); } catch (_) {} };
  function init() {
    if (ac) return ac;
    const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return null;
    ac = new AC();
    master = ac.createGain(); master.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.connect(master);
    musFilter = ac.createBiquadFilter(); musFilter.type = "lowpass"; musFilter.frequency.value = 16000; musFilter.connect(master);
    musBus = ac.createGain(); musBus.connect(musFilter);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); let seed = 7; for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823 - 1; }
    apply();
    return ac;
  }
  function apply() { if (!ac) return; master.gain.value = S.mute ? 0 : 1; sfxBus.gain.value = S.sfx; musBus.gain.value = S.music * 0.5; }
  function unlock() { init(); if (ac && ac.state === "suspended") ac.resume(); started = true; }
  ["pointerdown", "keydown", "touchstart"].forEach(e => g.addEventListener(e, unlock, { passive: true }));

  // --- primitives
  function env(gain, t, a, d, peak) { gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(peak, t + a); gain.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(type, f0, f1, dur, peak, when = 0, bus = sfxBus, a = 0.005) {
    if (!ac) return; const t = ac.currentTime + when;
    const o = ac.createOscillator(), gn = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    env(gn, t, a, dur, peak); o.connect(gn); gn.connect(bus); o.start(t); o.stop(t + a + dur + 0.05);
  }
  function noise(fType, f0, f1, dur, peak, when = 0, q = 1, bus = sfxBus) {
    if (!ac) return; const t = ac.currentTime + when;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = fType; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); if (f1 !== f0) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const gn = ac.createGain(); env(gn, t, 0.004, dur, peak);
    s.connect(fl); fl.connect(gn); gn.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.06);
  }
  // rate limiting per sound name so overlapping events don't spam
  const last = {};
  function ok(name, gap = 0.03) { if (!ac || !started) return false; const t = ac.currentTime; if (last[name] && t - last[name] < gap) return false; last[name] = t; return true; }

  const SFX = {
    swing(l) { if (!ok("swing", 0.04)) return; noise("bandpass", 900 + l * 300, 3000 + l * 500, 0.06 + l * 0.03, 0.12 + l * 0.04, 0, 1.2); },
    hit(l, dmg) {
      if (!ok("hit", 0.025)) return;
      tone("sine", 180 - l * 25, 50, 0.12 + l * 0.04, 0.5 + l * 0.12);
      noise("lowpass", 2600 + l * 400, 500, 0.08 + l * 0.03, 0.4 + l * 0.08);
      if (l >= 3 || dmg >= 9) tone("square", 90, 40, 0.18, 0.18);
    },
    block() { if (!ok("block")) return; tone("triangle", 600, 420, 0.08, 0.25); noise("highpass", 3000, 2000, 0.05, 0.15); },
    parry() { if (!ok("parry")) return; tone("sine", 1320, 1320, 0.35, 0.3); tone("sine", 1980, 1980, 0.25, 0.15, 0.02); },
    clash() { if (!ok("clash")) return; tone("square", 880, 300, 0.2, 0.2); noise("bandpass", 4000, 1200, 0.25, 0.3, 0, 4); },
    jump() { if (!ok("jump", 0.05)) return; tone("sine", 300, 520, 0.08, 0.12); },
    land() { if (!ok("land", 0.05)) return; noise("lowpass", 500, 120, 0.08, 0.25); },
    dash() { if (!ok("dash", 0.05)) return; noise("bandpass", 600, 2400, 0.14, 0.2, 0, 0.8); },
    door() { if (!ok("door", 0.1)) return; tone("triangle", 220, 180, 0.06, 0.2); noise("bandpass", 400, 300, 0.25, 0.08, 0.05, 3); tone("square", 140, 140, 0.03, 0.12, 0.3); },
    slam(broken) { if (!ok("slam", 0.08)) return; noise("lowpass", 1800, 200, 0.4, 0.8); tone("sine", 90, 35, 0.4, 0.7); if (broken) { for (let i = 0; i < 4; i++) noise("bandpass", 600 + i * 300, 400, 0.12, 0.3, 0.05 + i * 0.05, 3); } },
    glass() { if (!ok("glass", 0.08)) return; noise("highpass", 5000, 3000, 0.4, 0.5); for (let i = 0; i < 6; i++) tone("sine", 2500 + Math.random() * 3000, 2000, 0.08, 0.08, 0.03 + i * 0.04); },
    crack() { if (!ok("crack", 0.06)) return; noise("highpass", 4000, 2500, 0.08, 0.25); },
    wood(p) { if (!ok("wood", 0.05)) return; tone("triangle", 160 + Math.random() * 60, 100, 0.12, Math.min(0.5, 0.15 + p / 600)); noise("bandpass", 900, 400, 0.08, 0.2, 0, 2); },
    metal(p) { if (!ok("metal", 0.05)) return; tone("square", 420 + Math.random() * 120, 380, 0.2, Math.min(0.25, 0.08 + p / 1200)); tone("sine", 1250, 1200, 0.3, 0.06); },
    grab() { if (!ok("grab")) return; noise("bandpass", 800, 600, 0.06, 0.25, 0, 2); },
    throw() { if (!ok("throw")) return; noise("bandpass", 500, 2000, 0.2, 0.25, 0, 1); },
    ko() { if (!ok("ko", 0.1)) return; tone("sine", 220, 55, 0.6, 0.5); noise("lowpass", 1200, 100, 0.5, 0.4); },
    counter() { if (!ok("counter")) return; tone("sine", 1568, 1568, 0.5, 0.25); tone("triangle", 784, 784, 0.4, 0.15); noise("bandpass", 3000, 300, 0.3, 0.15, 0, 2); },
    led() { if (!ok("led", 0.06)) return; for (let i = 0; i < 6; i++) tone("sine", 3200 + Math.random() * 1800, 2600, 0.05, 0.07, i * 0.025); noise("highpass", 6000, 4000, 0.08, 0.08); },
    ledhit() { if (!ok("ledhit", 0.04)) return; tone("sine", 4200, 3000, 0.04, 0.08); },
    toss() { if (!ok("toss")) return; noise("bandpass", 400, 1400, 0.25, 0.2, 0, 1); tone("sawtooth", 233, 220, 0.18, 0.06); },
    slide() { if (!ok("slide")) return; tone("sawtooth", 174, 117, 0.35, 0.18, 0, sfxBus, 0.02); tone("sawtooth", 175.5, 118, 0.35, 0.1, 0, sfxBus, 0.02); },
    brass() { if (!ok("brass", 0.06)) return; tone("triangle", 330, 300, 0.2, 0.3); tone("sine", 990, 900, 0.3, 0.08); },
    wire() { if (!ok("wire")) return; noise("bandpass", 2000, 5000, 0.15, 0.15, 0, 6); },
    latch() { if (!ok("latch")) return; tone("square", 1800, 1500, 0.04, 0.12); tone("sine", 900, 900, 0.1, 0.1, 0.02); },
    stop() { if (!ok("stop", 0.1)) return; tone("sine", 70, 40, 0.9, 0.6); tone("sine", 1760, 1700, 1.2, 0.07, 0.05); noise("lowpass", 3000, 80, 0.6, 0.3); },
    resume() { if (!ok("resume", 0.1)) return; tone("sine", 40, 90, 0.35, 0.4); noise("lowpass", 120, 2500, 0.25, 0.2); },
    mini() { if (!ok("mini", 0.1)) return; noise("highpass", 6000, 6000, 0.03, 0.4); tone("sine", 2093, 2093, 0.25, 0.1); },
    pickup() { if (!ok("pickup", 0.1)) return; [523, 659, 784].forEach((f, i) => tone("triangle", f, f, 0.15, 0.2, i * 0.06)); },
    score(team) { if (!ok("score", 0.2)) return; const base = team ? 392 : 440; [0, 4, 7, 12, 7, 12].forEach((s, i) => tone("square", base * Math.pow(2, s / 12), base * Math.pow(2, s / 12), 0.16, 0.12, i * 0.09)); },
    drop() { if (!ok("drop", 0.1)) return; [659, 523, 392].forEach((f, i) => tone("triangle", f, f, 0.14, 0.15, i * 0.07)); },
    ui() { if (!ok("ui", 0.03)) return; tone("sine", 880, 880, 0.05, 0.1); },
    deny() { if (!ok("deny", 0.12)) return; tone("square", 160, 140, 0.08, 0.06); },
    lift() { if (!ok("lift", 0.3)) return; tone("sawtooth", 60, 62, 1.2, 0.05, 0, sfxBus, 0.2); },
    ping() { if (!ok("ping", 0.2)) return; tone("sine", 1318, 1318, 0.12, 0.15); tone("sine", 1975, 1975, 0.15, 0.1, 0.08); },
    step() { if (!ok("step", 0.12)) return; noise("lowpass", 300, 150, 0.03, 0.05); },
    final(win) { if (!ok("final", 1)) return; const seq = win ? [0, 4, 7, 12, 16, 19, 24] : [7, 3, 0, -5]; seq.forEach((s, i) => tone("triangle", 392 * Math.pow(2, s / 12), 392 * Math.pow(2, s / 12), 0.22, 0.2, i * 0.12)); }
  };
  // --- event mapping (only events in the listener's room or loud global ones)
  function consume(events, room, localTeam) {
    if (!ac) return;
    for (const e of events) {
      const near = e.room === undefined || e.room === room;
      if (!near && !["score", "final", "pickup", "drop", "return"].includes(e.t)) continue;
      switch (e.t) {
        case "swing": SFX.swing(e.lvl); break;
        case "hit": e.move === "led" || e.lvl === 0 ? SFX.ledhit() : SFX.hit(e.lvl, e.dmg); break;
        case "block": SFX.block(); break; case "parry": SFX.parry(); break; case "clash": SFX.clash(); break;
        case "jump": case "jump2": SFX.jump(); break; case "land": SFX.land(); break; case "knockdown": SFX.land(); break;
        case "dash": case "airdash": case "dodge": SFX.dash(); break;
        case "door": case "arrive": if (e.t === "door") SFX.door(); break;
        case "slam": SFX.slam(e.broken); break; case "shatter": SFX.glass(); break; case "crack": SFX.crack(); break;
        case "break": e.mat === "glass" ? SFX.glass() : e.mat === "metal" ? SFX.metal(200) : SFX.wood(200); break;
        case "impact": e.mat === "metal" || e.mat === "can" ? SFX.metal(e.power) : e.mat === "brass" ? SFX.brass() : SFX.wood(e.power); break;
        case "wallbounce": case "thud": SFX.wood(180); break;
        case "grab": case "pickupprop": case "lift": SFX.grab(); break;
        case "throw": case "throwprop": case "toss": e.kind === "trombone" ? SFX.toss() : SFX.throw(); break;
        case "ko": SFX.ko(); break;
        case "counter": SFX.counter(); break; case "mini": SFX.mini(); break;
        case "led": SFX.led(); break; case "slide": SFX.slide(); break;
        case "lassocast": SFX.wire(); break; case "latch": case "snag": SFX.latch(); break;
        case "stop": SFX.stop(); duck(true); break; case "resume": SFX.resume(); duck(false); break;
        case "pickup": SFX.pickup(); break; case "score": SFX.score(e.team); break; case "drop": SFX.drop(); break; case "return": SFX.pickup(); break;
        case "deny": SFX.deny(); break; case "ping": if (e.team === localTeam) SFX.ping(); break;
        case "final": SFX.final(e.winner === localTeam); break;
        case "strikeprop": SFX.wood(80); break;
      }
    }
  }
  // --- music: a small generative groove. Menu: relaxed; match: adds drums and bass.
  let musTimer = 0, step = 0, nextT = 0, mode = "off", intensity = 0;
  const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]]; // Am7 Fmaj7 G7sus Em7 (as MIDI)
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function schedule() {
    if (!ac || mode === "off") return;
    while (nextT < ac.currentTime + 0.25) {
      const bar = Math.floor(step / 16) % 4, s16 = step % 16, chord = CH[bar], t = nextT - ac.currentTime;
      const spb = 60 / (mode === "match" ? 112 : 88) / 4;
      if (s16 === 0 || s16 === 10) chord.forEach((n, i) => tone("triangle", mtof(n), mtof(n), spb * 7, 0.035, t + i * 0.012, musBus, 0.02));
      if (mode === "match" || s16 % 4 === 0) {
        if (s16 % 4 === 2 || (s16 === 7 && bar % 2)) tone("sine", mtof(chord[0] - 12 + (s16 === 7 ? 7 : 0)), mtof(chord[0] - 12), spb * 1.6, mode === "match" ? 0.12 : 0.06, t, musBus);
      }
      if (mode === "match") {
        if (s16 % 8 === 0) { tone("sine", 120, 45, 0.18, 0.22 * (0.6 + intensity * 0.4), t, musBus); }
        if (s16 % 8 === 4) noise("bandpass", 1800, 1200, 0.1, 0.07 + intensity * 0.05, t, 0.8, musBus);
        if (s16 % 2 === 1 || intensity > 0.5) noise("highpass", 8000, 8000, 0.025, 0.02 + intensity * 0.02, t, 1, musBus);
        if (s16 === 14 && bar === 3) [0, 2, 4].forEach(i => tone("square", mtof(chord[3] + 12), mtof(chord[3] + 12), spb * 0.8, 0.02, t + i * spb, musBus));
      } else if (s16 % 4 === 0 && Math.random() < 0.3) {
        tone("sine", mtof(chord[1 + (step % 3)] + 12), mtof(chord[1 + (step % 3)] + 12), spb * 3, 0.03, t, musBus);
      }
      intensity *= 0.995;
      nextT += spb; step++;
    }
  }
  function music(m) {
    if (!init()) return;
    if (m === mode) return; mode = m; step = 0; nextT = ac.currentTime + 0.05;
    clearInterval(musTimer); if (m !== "off") musTimer = setInterval(schedule, 60);
  }
  function duck(on) {
    if (!ac) return; const t = ac.currentTime;
    musFilter.frequency.cancelScheduledValues(t);
    musFilter.frequency.setTargetAtTime(on ? 260 : 16000, t, on ? 0.05 : 0.2);
  }
  FT.Audio = {
    S, SFX, consume, music, duck, unlock,
    set(k, v) { S[k] = v; apply(); save(); },
    bump(v) { intensity = Math.min(1, intensity + v); }
  };
})(globalThis);
