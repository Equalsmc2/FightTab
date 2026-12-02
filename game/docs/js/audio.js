/* Sample-backed physical effects with synthesized fallbacks and original WebAudio music. */
(function (g) {
  "use strict";
  const FT = g.FT;
  let ac = null, master, sfxBus, musBus, musFilter, noiseBuf, started = false;
  const S = { music: 0.55, sfx: 0.8, mute: false, samples: true };
  try { Object.assign(S, JSON.parse(localStorage.getItem("fighttab.audio") || "{}")); } catch (_) {}
  for(const k of ["music","sfx"]){const v=Number(S[k]);S[k]=Number.isFinite(v)?Math.max(0,Math.min(1,v)):(k==="sfx"?.8:.55);}
  S.mute=S.mute===true;S.samples=S.samples!==false;
  const save = () => { try { localStorage.setItem("fighttab.audio", JSON.stringify(S)); } catch (_) {} };
  function init() {
    if (ac) return ac;
    const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    // Catch overlapping impacts in an eight-player fight without turning every sound into a wall of noise.
    const limiter = ac.createDynamicsCompressor(); limiter.threshold.value = -10; limiter.knee.value = 12; limiter.ratio.value = 6; limiter.attack.value = 0.003; limiter.release.value = 0.12;
    master.connect(limiter); limiter.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.connect(master);
    musFilter = ac.createBiquadFilter(); musFilter.type = "lowpass"; musFilter.frequency.value = 16000; musFilter.connect(master);
    musBus = ac.createGain(); musBus.connect(musFilter);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); let seed = 7; for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823 - 1; }
    apply();
    return ac;
  }
  function apply() { if (!ac) return; master.gain.value = S.mute ? 0 : 1; sfxBus.gain.value = S.sfx; musBus.gain.value = S.music * 0.5; }
  function unlock() { init(); started = true; if (!ac) return Promise.resolve(false); if (S.samples) loadSamples();
    if(ac.state!=="running")return ac.resume().then(()=>{apply();return ac.state==="running";}).catch(()=>false);
    apply();return Promise.resolve(true);
  }
  ["pointerdown", "click", "keydown", "touchstart"].forEach(e => g.addEventListener(e, unlock, { passive: true, capture:true }));
  g.document?.addEventListener("visibilitychange",()=>{if(!g.document.hidden&&started)unlock();});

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
  function ok(name, gap = 0.03) { if (!ac || !started) return false; const t = ac.currentTime; if (last[name] !== undefined && t - last[name] < gap) return false; last[name] = t; return true; }

  // The browser loads only the selected, compressed assets; no network service is involved.
  const buffers = new Map(), voices = new Set(), tagged = new Map();
  let loading = null, ducked = null, listenerRoom = null, stepX = null, stepDist = 0, stepSide = 0, revPull = new Map();
  function loadSamples() {
    if (loading || !ac || !FT.sampleBank || !g.fetch) return loading;
    const files = [...new Set(Object.values(FT.sampleBank).flat())];
    loading = Promise.allSettled(files.map(async name => {
      const res = await g.fetch("audio/" + name + "?v=" + FT.version);
      if (!res.ok) throw Error("Missing SFX: " + name);
      const buf = await ac.decodeAudioData(await res.arrayBuffer()); buffers.set(name,buf);
    }));
    return loading;
  }
  function cut(tag) {
    const v = tagged.get(tag); if (!v) return;
    tagged.delete(tag);
    const t = ac.currentTime;
    try { v.gain.gain.cancelScheduledValues(t); v.gain.gain.setTargetAtTime(0,t,.012); v.source.stop(t+.055); } catch (_) {}
  }
  function playSample(key, volume = .65, opt = {}) {
    if (!S.samples || !ac || !started || ac.state !== "running") return false;
    const choices = (FT.sampleBank?.[key] || []).filter(n => buffers.has(n));
    if (!choices.length) return false;
    if (!ok("sample:"+key,opt.gap ?? .035)) return true;
    if (opt.tag) cut(opt.tag);
    if (voices.size >= 18 && !opt.tag) return true;
    const name=choices[opt.index === undefined ? Math.floor(Math.random()*choices.length) : opt.index % choices.length], source=ac.createBufferSource(), gain=ac.createGain();
    source.buffer=buffers.get(name);
    source.playbackRate.value=opt.fixed ? 1 : .965 + Math.random()*.07;
    gain.gain.value=volume;
    source.connect(gain); gain.connect(sfxBus);
    const v={source,gain}; voices.add(v); if(opt.tag) tagged.set(opt.tag,v);
    source.onended=()=>{ voices.delete(v); if(opt.tag && tagged.get(opt.tag)===v) tagged.delete(opt.tag); source.disconnect(); gain.disconnect(); };
    source.start(); return true;
  }
  function sound(key, fallback, volume, opt) { if (!playSample(key,volume,opt)) fallback?.(); }
  // One foot contact per half gait cycle (112 px in the side-profile renderer).
  function sync(world, room, listener) {
    if (!ac) return;
    if (listenerRoom !== room) { cut("charge"); cut("stop"); cut("resume"); listenerRoom=room; stepX=null;stepDist=0;revPull.clear(); }
    const stopped=world.stops.some(s=>s.room===room);
    if (!stopped) cut("stop");
    const rev=world.fighters.filter(f=>f.room===room && f.state==="stopwind" && !f.frozen);
    const active=new Set(rev.map(f=>f.id));
    for(const id of revPull.keys())if(!active.has(id))revPull.delete(id);
    for(const f of rev){
      // Same pull cycle used by the visible watch animation. Short mechanical ratchet, not a magic charge chime.
      const k=Math.max(0,Math.min(1,(f.stopCharge||0)/FT.fighters.canary.stop.frames));
      const cycle=Math.floor(f.sf*(1+k)/18);
      if(revPull.get(f.id)!==cycle){revPull.set(f.id,cycle);sound("charge",()=>SFX.charge(),.25,{gap:.06});
        tone("sawtooth",70+k*85,95+k*145,.075,.025);noise("bandpass",450+k*400,700+k*650,.055,.04,0,2);}
    }
    duck(stopped);
    // When the animation core drives footsteps (on drawn foot contacts), skip the distance counter.
    if(!FT.AnimCore?.stepsDriven && listener && listener.grounded && !listener.frozen && !listener.hitstop && (listener.state==="stand"||listener.state==="stopwind") && Math.abs(listener.vx)>1.5){
      if(stepX!==null){const d=Math.abs(listener.x-stepX);stepDist+=d<30?d:0;}
      if(stepDist>=56){stepDist%=56;sound("step",SFX.step,.095,{gap:.10,index:stepSide++%2});} stepX=listener.x;
    } else {stepX=null;if(!listener?.hitstop)stepDist=0;}
  }
  function resetEffects(){if(!ac)return;for(const tag of [...tagged.keys()])cut(tag); listenerRoom=null;stepX=null;stepDist=0;stepSide=0;revPull.clear();duck(false);}
  const legs = new Set(["shin","lowpoke","hopknee","sweep","roundhouse","slide","airknee","airup","stomp","airkick","divekick","airround","heeldrop","snapkick","driveknee","thrustkick","airsnap","scissorlift","axekick"]);
  function materialKey(mat,kind){if(kind==="led"||mat==="glass")return "ledhit";if(["can","paint"].includes(kind)||mat==="can")return "can";if(["metal","brass"].includes(mat)||["trombone","locker","vending","cart","trashcan","toolbox","robot","stand"].includes(kind))return "metalcontact";return null;}
  function hitKey(e){const lvl=Math.max(1,Math.min(3,e.lvl||1));if(e.move==="led"||e.move==="prop-led")return "ledhit";if(e.move?.startsWith("throw-"))return "ground";if(e.move?.startsWith("prop-"))return materialKey(null,e.move.slice(5))||"ground";return (legs.has(FT.fighters?.canary?.moves[e.move]?.anim)?"kick":"punch")+lvl;}
  function swingKey(e){const l=Math.max(1,Math.min(3,e.lvl||1));return legs.has(FT.fighters?.canary?.moves[e.move]?.anim)&&l>1?"kickwhoosh":"swing"+l;}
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
    charge() { if (!ok("charge", .2)) return; tone("sine",150,760,.34,.085); },
    stop() { if (!ok("stop", 0.1)) return; tone("sine", 70, 40, 0.9, 0.6); tone("sine", 1760, 1700, 1.2, 0.07, 0.05); noise("lowpass", 3000, 80, 0.6, 0.3); },
    resume() { if (!ok("resume", 0.1)) return; tone("sine", 40, 90, 0.35, 0.4); noise("lowpass", 120, 2500, 0.25, 0.2); },
    mini() { if (!ok("mini", 0.1)) return; noise("highpass", 6000, 6000, 0.03, 0.4); tone("sine", 2093, 2093, 0.25, 0.1); },
    pickup() { if (!ok("pickup", 0.1)) return; [523, 659, 784].forEach((f, i) => tone("triangle", f, f, 0.15, 0.2, i * 0.06)); },
    score(team) { if (!ok("score", 0.2)) return; const base = team ? 392 : 440; [0, 4, 7, 12, 7, 12].forEach((s, i) => tone("square", base * Math.pow(2, s / 12), base * Math.pow(2, s / 12), 0.16, 0.12, i * 0.09)); },
    drop() { if (!ok("drop", 0.1)) return; [659, 523, 392].forEach((f, i) => tone("triangle", f, f, 0.14, 0.15, i * 0.07)); },
    ui() { if (playSample("ui",.26)) return; if (!ok("ui", 0.03)) return; tone("sine", 880, 880, 0.05, 0.1); },
    deny() { if (!ok("deny", 0.12)) return; tone("square", 160, 140, 0.08, 0.06); },
    lift() { if (!ok("lift", 0.3)) return; tone("sawtooth", 60, 62, 1.2, 0.05, 0, sfxBus, 0.2); },
    ping() { if (!ok("ping", 0.2)) return; tone("sine", 1318, 1318, 0.12, 0.15); tone("sine", 1975, 1975, 0.15, 0.1, 0.08); },
    step() { if (!ok("step", 0.12)) return; noise("lowpass", 300, 150, 0.03, 0.05); },
    final(win) { if (!ok("final", 1)) return; const seq = win ? [0, 4, 7, 12, 16, 19, 24] : [7, 3, 0, -5]; seq.forEach((s, i) => tone("triangle", 392 * Math.pow(2, s / 12), 392 * Math.pow(2, s / 12), 0.22, 0.2, i * 0.12)); }
  };
  // --- event mapping (only events in the listener's room or loud global ones)
  function consume(events, room, localTeam) {
    if (!ac || !started) return;
    if(ac.state!=="running")unlock();
    // Reset stale room audio before processing new-room events.
    if (listenerRoom !== room) { cut("charge"); cut("stop"); cut("resume"); listenerRoom=room; stepX=null;stepDist=0;revPull.clear(); }
    for (const e of events) {
      const near = e.room === undefined || e.room === room;
      if (!near && !["score", "final", "pickup", "drop", "return"].includes(e.t)) continue;
      switch (e.t) {
        case "swing": sound(swingKey(e),()=>SFX.swing(e.lvl),e.lvl>=3?.28:e.lvl===2?.23:.18); break;
        case "hit": {
          const key=hitKey(e), lvl=e.lvl||1;
          if(key==="ledhit")sound(key,SFX.ledhit,.19,{gap:.075});
          else if(key.startsWith("punch")||key.startsWith("kick")){
            const sampled=playSample(key,lvl>=3?.84:lvl===2?.68:.52,{gap:.022});
            if(!sampled)SFX.hit(lvl,e.dmg);
            else if((lvl>=3||e.impact==="launcher"||e.impact==="meteor")&&ok("impact-body",.055))tone("sine",105,48,.085,.12);
          } else sound(key,()=>SFX.hit(lvl,e.dmg),lvl>=3?.75:lvl===2?.58:.43,{gap:.035});
          break;
        }
        case "block": sound("block",SFX.block,e.lvl===0?.23:.51); break;
        case "parry": sound("parry",SFX.parry,.7); break;
        case "clash": sound("clash",SFX.clash,.69); break;
        case "jump": case "jump2": sound("jump",SFX.jump,e.t==="jump2"?.33:.22,{gap:.07}); break;
        case "land": sound(e.power>10?"heavyland":"land",SFX.land,e.power>10?.42:.24); break;
        case "knockdown": case "groundbounce": sound("ground",SFX.land,.6); break;
        case "dash": case "airdash": case "dodge": sound(e.t,SFX.dash,.34); break;
        case "door": sound("door",SFX.door,.35); break;
        case "slam": sound("wall",()=>SFX.slam(false),.75); break;
        case "shatter": if(e.mat==="glass")sound("glass",SFX.glass,.65);else SFX.wood(240); break;
        case "crack": if(e.mat==="glass")SFX.crack();else SFX.wood(130); break;
        case "break": if(e.mat === "glass") sound("glass",SFX.glass,.55); else if(e.mat === "metal") sound("metal",()=>SFX.metal(200),.45); else SFX.wood(200); break;
        case "impact": {if(e.cause==="strike"&&events.some(q=>q.t==="strikeprop"&&q.room===e.room&&q.tick===e.tick&&q.id===e.propId))break;const key=materialKey(e.mat,e.kind);if(key)sound(key,()=>SFX.metal(e.power||30),Math.min(.52,.12+(e.power||0)/500));else SFX.wood(e.power||30);break;}
        case "wallbounce": case "thud": sound("wall",()=>SFX.wood(180),.6); break;
        case "grab": sound("grab",SFX.grab,.38); break;
        case "pickupprop": sound(materialKey(null,e.kind)||"cloth",SFX.grab,.22);break;
        case "lift": if(e.id!==undefined)sound("cloth",SFX.grab,.27);else SFX.lift();break;
        case "retrieve": sound("metalcontact",SFX.brass,.25);break;
        case "grabtry": sound("cloth",SFX.grab,.16);break;
        case "pass": case "throw": case "throwprop": case "toss": if(e.kind === "trombone") sound("toss",SFX.toss,.5); else sound("throw",SFX.throw,.48); break;
        case "ko": sound("ko",SFX.ko,.72); break;
        case "counter": if(!events.some(q=>(q.t==="mini"||q.t==="stop")&&q.id===e.id))sound("counter",SFX.counter,.36);break;
        case "mini": case "stop": cut("charge");cut("resume");sound("stop",SFX.stop,.85,{tag:"stop",fixed:true,gap:0});duck(true);break;
        case "ledburst": sound("ledhit",SFX.ledhit,.29,{gap:.045}); if(ok("ledblast",.065)){noise("highpass",4800,1200,.09,.10);tone("sine",145,52,.085,.09);} break;
        case "led": sound("led",SFX.led,.42); break;
        case "slide": sound("slide",SFX.slide,e.ext?.43:.29);if(e.ext&&e.contact)sound("metalcontact",SFX.brass,.38);break;
        case "netcast": sound("cloth",SFX.grab,.45); break;
        case "netdeploy": case "nettrap": case "netescape": case "rung": sound("cloth",SFX.grab,.30); break;
        case "netstrike": sound("cloth",()=>SFX.wood(70),.45);break;
        case "netbreak": noise("highpass",2600,650,.18,.28);SFX.wood(100);break;
        case "counterstance": sound("cloth",SFX.grab,.22);break;
        case "counterready": tone("triangle",650,480,.05,.12);break;
        case "stopwind": break; // pull cadence is driven by the real rev state in sync()
        case "resume": if(e.roomStillStopped)break; cut("stop");sound("resume",SFX.resume,.78,{tag:"resume",fixed:true,gap:0});duck(false);break;
        case "stopclash": sound("clash",SFX.clash,.45);break;
        case "pickup": SFX.pickup(); break; case "score": SFX.score(e.team); break; case "drop": SFX.drop(); break; case "return": SFX.pickup(); break;
        case "deny": sound("deny",SFX.deny,.23); break; case "ping": if (e.team === localTeam) SFX.ping(); break;
        case "final": SFX.final(e.winner === localTeam); break;
        case "escape": case "tech": sound("recover",SFX.dash,.48); break;
        case "strikeprop": {const key=materialKey(e.mat,e.kind),v=e.lvl>=3?.50:e.lvl===2?.38:.28;if(key)sound(key,()=>SFX.metal(80),v);else SFX.wood(40+(e.lvl||1)*30);break;}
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
    if (!ac || ducked === on) return; ducked = on; const t = ac.currentTime;
    musFilter.frequency.cancelScheduledValues(t);
    musFilter.frequency.setTargetAtTime(on ? 260 : 16000, t, on ? 0.05 : 0.2);
  }
  FT.Audio = {
    S, SFX, consume, music, duck, unlock, sync, resetEffects, loadSamples, hitKey, swingKey, materialKey,
    async testSound(){if(await unlock()) {sound("punch2",()=>SFX.hit(2,6),.65);return true;}return false;},
    status(){return {state:ac?.state||"unavailable",samples:buffers.size,expected:new Set(Object.values(FT.sampleBank||{}).flat()).size};},
    set(k, v) { S[k] = v; if(k === "samples") { if(v) loadSamples(); else resetEffects(); } apply(); save(); },
    bump(v) { intensity = Math.min(1, intensity + v); },
    // Footstep on an animation foot contact (called by the renderer for the local fighter).
    footstep() { if (!ac || !started) return; sound("step", SFX.step, .095, { gap: .10, index: stepSide++ % 2 }); }
  };
})(globalThis);
