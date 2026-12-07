/* Sample-backed physical effects with synthesized fallbacks and original WebAudio music. */
(function (g) {
  "use strict";
  const FT = g.FT;
  let ac = null, master, sfxBus, musBus, musFilter, yoMusicBus, scoreBus, noiseBuf, started = false;
  const S = { music: 0.55, sfx: 0.8, mute: false, samples: true };
  /* Creator Engine project mix (data/tuning.js audiomix.<sfx|music|synth>): multipliers on the player's own
     volume settings; synth scales the synthesized fallback tones/noise. All 1 = unchanged. */
  const MIX = FT.AudioMix = { sfx: 1, music: 1, synth: 1 };
  // Recently played sounds (newest last) so the Creator Engine can show what was just heard.
  const heard = [];
  let synthUsed = false;
  let heardSeq = 0;
  const hear = (key, file, synth, event) => { heard.push({ seq: ++heardSeq, key, file, synth: !!synth, event: !!event, at: g.performance?.now?.() ?? Date.now() }); if (heard.length > 40) heard.shift(); };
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
    yoMusicBus = ac.createGain(); yoMusicBus.gain.value = 0; yoMusicBus.connect(musBus);
    scoreBus = ac.createGain(); scoreBus.connect(musBus);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); let seed = 7; for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823 - 1; }
    apply();
    return ac;
  }
  function apply() { applyLobbyVolume(); if (!ac) return; master.gain.value = S.mute ? 0 : 1; sfxBus.gain.value = S.sfx * MIX.sfx; musBus.gain.value = S.music * 0.5 * MIX.music; if(yoTrack && !yoRouted) applyDirectTrack(); }
  function unlock(event) { init(); started = true; if(mode==='noncannon')startLobby(); if (!ac) return Promise.resolve(false); if (S.samples) loadSamples(); prepareYOmotionTrack(); if(event?.isTrusted) { yoRetryAt=0; if(!yoPrimed || !yoFullPrimed || yoLevel>0) playYOmotionTrack(true); } else if(yoLevel>0) playYOmotionTrack();
    if(ac.state!=="running")return ac.resume().then(()=>{apply();return ac.state==="running";}).catch(()=>false);
    apply();return Promise.resolve(true);
  }
  ["pointerdown", "click", "keydown", "touchstart", "touchend"].forEach(e => g.addEventListener(e, unlock, { passive: true, capture:true }));
  g.document?.addEventListener("visibilitychange",()=>{if(!g.document.hidden&&started)unlock();else { stopLobby(); fadeYOmotion(); stopArticulation(); }});

  // --- primitives
  function env(gain, t, a, d, peak) { gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(peak, t + a); gain.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(type, f0, f1, dur, peak, when = 0, bus = sfxBus, a = 0.005) {
    if (!ac) return; const t = ac.currentTime + when;
    synthUsed = true; if (MIX.synth !== 1 && bus === sfxBus) peak = Math.max(0.0001, peak * MIX.synth);
    const o = ac.createOscillator(), gn = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    env(gn, t, a, dur, peak); o.connect(gn); gn.connect(bus); o.onended=()=>{o.disconnect();gn.disconnect();}; o.start(t); o.stop(t + a + dur + 0.05);
  }
  function noise(fType, f0, f1, dur, peak, when = 0, q = 1, bus = sfxBus) {
    if (!ac) return; const t = ac.currentTime + when;
    synthUsed = true; if (MIX.synth !== 1 && bus === sfxBus) peak = Math.max(0.0001, peak * MIX.synth);
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = fType; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); if (f1 !== f0) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const gn = ac.createGain(); env(gn, t, 0.004, dur, peak);
    s.connect(fl); fl.connect(gn); gn.connect(bus); s.onended=()=>{s.disconnect();fl.disconnect();gn.disconnect();}; s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.06);
  }
  // rate limiting per sound name so overlapping events don't spam
  const last = {};
  function ok(name, gap = 0.03) { if (!ac || !started) return false; const t = ac.currentTime; if (last[name] !== undefined && t - last[name] < gap) return false; last[name] = t; return true; }

  // The browser loads only the selected, compressed assets; no network service is involved.
  const buffers = new Map(), voices = new Set(), tagged = new Map();
  let loading = null, ducked = null, listenerRoom = null, stepX = null, stepDist = 0, stepSide = 0, revPull = new Map(), fullSpin = new Set();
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
    /* Creator Engine sound tuning (data/tuning.js: sound.<key>.gain / .pitch); absent entries change nothing */
    const tune=FT.SoundTuning?.[key];
    const vary=tune?.vary??1;
    source.playbackRate.value=(opt.rate??(opt.fixed ? 1 : vary===1 ? .965 + Math.random()*.07 : 1 + (Math.random()-.5)*.07*vary))*(tune?.pitch??1);
    gain.gain.value=volume*(tune?.gain??1);
    source.connect(gain); gain.connect(sfxBus);
    const v={source,gain}; voices.add(v); if(opt.tag) tagged.set(opt.tag,v);
    source.onended=()=>{ voices.delete(v); if(opt.tag && tagged.get(opt.tag)===v) tagged.delete(opt.tag); source.disconnect(); gain.disconnect(); };
    source.start(); hear(key, name); return true;
  }
  // SND01: event semantics, original playback pitch, and conservative gain on the existing SFX bus.
  const interfaceCues=Object.freeze({tap:['sndTap',.18,.055],button:['ui',.28,.075],select:['sndSelect',.27,.09],swipe:['sndSwipe',.33,.14],type:['sndType',.10,.055],on:['sndOn',.28,.12],off:['sndOff',.28,.12],enter:['sndEnter',.19,.14],back:['sndBack',.19,.14],disabled:['sndDisabled',.30,.25],caution:['sndCaution',.22,.30],success:['sndSuccess',.27,.5],notice:['sndNotice',.23,.35]});
  // rate (optional): a bounded physical pitch variation for object contacts (slime bubble); interface cues keep 1.
  function interfaceSound(action, scale=1, rate) {
    const cue=interfaceCues[action];if(!cue||S.mute||S.sfx<=0||!S.samples)return false;
    const r=Number.isFinite(rate)?Math.max(.7,Math.min(1.35,rate)):undefined;
    return playSample(cue[0],cue[1]*Math.max(0,Math.min(1.2,Number(scale)||0)),{fixed:true,gap:cue[2],rate:r});
  }
  function sound(key, fallback, volume, opt) { if (!playSample(key,volume,opt) && fallback) { fallback(); hear(key, null, true); } }
  // One continuous voice, smoothed in the WebAudio graph. No per-frame
  // source restarts; the ordinary music graph is completely independent.
  let articulationVoice=null,articulationMode='',articulationSharp=false;
  function stopArticulation(){if(!articulationVoice)return;const v=articulationVoice;articulationVoice=null;articulationMode='';articulationSharp=false;const t=ac.currentTime;v.g.gain.setTargetAtTime(0,t,.055);try{v.s.stop(t+.23);}catch(_){} }
  function articulationSound(listener,room){
    const f=listener,a=f?.woodArt,mode=f?.char==='dummy'&&f.room===room&&!f.frozen&&!f.hitstop&&f.hp>0?(f.woodAbsorbing?'absorb':f.woodSteering?'steer':''):'';
    if(!mode||ac.state!=='running'||!started){stopArticulation();return;}
    const t=ac.currentTime,speed=Math.min(1,Math.hypot(f.vx||0,f.vy||0)/56),force=a?.force||0,turn=Math.abs(a?.turn||0),isAbsorb=mode==='absorb';
    if(!articulationVoice){const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;s.loop=true;fl.type='bandpass';fl.Q.value=.8;g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(sfxBus);s.onended=()=>{s.disconnect();fl.disconnect();g.disconnect();};s.start();articulationVoice={s,fl,g};}
    const v=articulationVoice;v.fl.frequency.setTargetAtTime(isAbsorb?180+force*240:450+speed*1700+turn*320,t,.09);v.s.playbackRate.setTargetAtTime(isAbsorb?.62+force*.35:.8+speed*.65,t,.10);v.g.gain.setTargetAtTime(isAbsorb?.014+force*.075:.012+speed*.045+turn*.018,t,.075);
    if(mode!==articulationMode&&mode==='steer'&&speed>.25)sound('woodSteerAccent',()=>noise('bandpass',540,1500,.15,.045),.13,{gap:.25});
    if(mode==='steer'&&turn>.85&&Math.abs(a?.aim||0)>.85&&!articulationSharp)sound('woodSteerAccent',()=>noise('bandpass',950,480,.16,.055),.19,{gap:.35,rate:.85+speed*.3});
    articulationSharp=mode==='steer'&&turn>.6&&Math.abs(a?.aim||0)>.6;articulationMode=mode;
  }
  // One foot contact per half gait cycle (112 px in the side-profile renderer).
  function sync(world, room, listener, monitorSolo = false) {
    if (!ac) return;
    articulationSound(listener,room);
    const cue = yoMusicLevel(world, listener, monitorSolo);
    updateVocalGate(world, listener, monitorSolo, cue);
    setYOmotionLevel(cue);
    if (listenerRoom !== room) { cut("charge"); cut("stop"); cut("resume"); listenerRoom=room; stepX=null;stepDist=0;revPull.clear(); }
    const stopped=world.stops.some(s=>s.room===room);
    if (!stopped) cut("stop");
    const rev=world.fighters.filter(f=>f.room===room && (f.state==="stopwind"||f.slideRev) && !f.frozen);
    const active=new Set(rev.map(f=>f.id));
    // A single rising metallic accent and a low mechanical lock at max charge.
    // Keep the latch through banking, so entering another state cannot retrigger it.
    const cap=FT.fighters.canary.stop.frames;
    const charged=new Set(world.fighters.filter(f=>f.char!=="dummy"&&f.stopCharge>=cap).map(f=>f.id));
    for(const id of fullSpin)if(!charged.has(id))fullSpin.delete(id);
    for(const f of world.fighters)if(charged.has(f.id)&&!fullSpin.has(f.id)){
      fullSpin.add(f.id);
      if(f.room===room&&!f.frozen&&(f.state==='stopwind'||f.slideRev)&&ok('spin-full',.18)){
        tone('triangle',380,980,.13,.12);tone('sine',125,48,.24,.15,.045);
        tone('triangle',980,1585,.22,.07,.095);noise('bandpass',2700,720,.18,.075,.04,2);
      }
    }
    for(const id of revPull.keys())if(!active.has(id))revPull.delete(id);
    for(const f of rev){
      // Same pull cycle used by the visible watch animation. Short mechanical ratchet, not a magic charge chime.
      const k=Math.max(0,Math.min(1,(f.stopCharge||0)/FT.fighters.canary.stop.frames));
      const ph=FT.watchRevPhase?.(f);
      if(ph&&ph.phase<8)continue;
      const cycle=ph?ph.cycle:Math.floor(f.sf*(1+k)/18);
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
  function resetEffects(){if(!ac)return;stopArticulation();fadeYOmotion();stopYOmotionTrack();for(const tag of [...tagged.keys()])cut(tag); listenerRoom=null;stepX=null;stepDist=0;stepSide=0;revPull.clear();duck(false);}
  const legs = new Set(["shin","lowpoke","hopknee","sweep","roundhouse","slide","airknee","airup","stomp","airkick","divekick","airround","heeldrop","snapkick","driveknee","thrustkick","airsnap","scissorlift","axekick"]);
  function materialKey(mat,kind){if(kind==="led")return "ledhit";if(mat==="glass")return "glasscontact";if(["can","paint"].includes(kind)||mat==="can")return "can";if(["metal","brass"].includes(mat)||["trombone","locker","vending","cart","trashcan","toolbox","robot","stand"].includes(kind))return "metalcontact";return null;}
  const canarySlaps=new Set(["5L","5M","8L","jL","acL3","ajL2","flightJab"]);
  const canaryCoats=new Set(["5H","6M","run6M","jH","ajL4","ajM4"]);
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
    led() { if (!ok("led", 0.06)) return; noise("bandpass", 1800, 3200, .065, .12); noise("highpass", 2400, 1800, .035, .09, .028); },
    ledhit() { if (!ok("ledhit", 0.04)) return; noise("highpass", 1400, 650, .035, .34); tone("triangle", 510, 105, .025, .10); },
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
    ui() { interfaceSound("button"); },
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
      const near = e.room === undefined || e.room === room || (e.t==="doorclose"&&e.other===room);
      if (!near && !["score", "final", "pickup", "drop", "return"].includes(e.t)) continue;
      const heard0 = heardSeq; synthUsed = false;
      switch (e.t) {
        case "swing": {
          if(e.char==="canary"&&canaryCoats.has(e.move)&&playSample("canaryCoat",.25,{gap:.055}))break;
          sound(swingKey(e),()=>SFX.swing(e.lvl),e.lvl>=3?.28:e.lvl===2?.23:.18);
          break;
        }
        case "hit": {
          if(e.move==="cushion")break; // the burst already has its own sound
          const key=hitKey(e), lvl=e.lvl||1;
          if(e.char==="canary"){
            if((e.move==="2H"||e.move==="acH3")&&playSample("canaryStomp",.71,{gap:.035}))break;
            if(canarySlaps.has(e.move)&&playSample("canarySlap",lvl>=2?.58:.46,{gap:.028}))break;
          }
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
        case "stompfloor": if(!playSample("canaryStomp",.50))sound("heavyland",SFX.land,.33); break;
        case "land": sound(e.power>10?"heavyland":"land",SFX.land,e.power>10?.42:.24); break;
        case "knockdown": case "groundbounce": sound("ground",SFX.land,.6); break;
        case "dash": case "airdash": case "dodge": sound(e.t,SFX.dash,.34); break;
        case "door": sound("door",SFX.door,.35); break;
        case "doorclose": sound("latch",null,.18,{gap:.1}); break;
        case "slam": sound("wall",()=>SFX.slam(false),.75); break;
        case "shatter": if(e.mat==="glass")sound("glass",SFX.glass,.65);else SFX.wood(240); break;
        case "crack": if(e.mat==="glass")SFX.crack();else SFX.wood(130); break;
        case "break": if(e.mat === "glass") sound("glass",SFX.glass,.55); else if(e.mat === "metal") sound("metal",()=>SFX.metal(200),.45); else SFX.wood(200); break;
        case "impact": {if(e.cause==="strike"&&events.some(q=>q.t==="strikeprop"&&q.room===e.room&&q.tick===e.tick&&q.id===e.propId))break;const key=materialKey(e.mat,e.kind);if(key)sound(key,()=>SFX.metal(e.power||30),Math.min(.52,.12+(e.power||0)/500));else SFX.wood(e.power||30);break;}
        case "wallbounce": case "thud": sound("wall",()=>SFX.wood(180),.6); break;
        case "grab": sound("grab",SFX.grab,.38); break;
        // Vent / crawl placeholders (external packs, see audio/sources.json). Hoist cloth lands after the reach.
        case "ventstart": sound("ventGrab",SFX.grab,.34); if (e.dir==="up") setTimeout(()=>sound("ventCloth",SFX.cloth||SFX.grab,.22),Math.round(((FT.VENT_REACH||14)*1000/60))); else setTimeout(()=>sound("ventClank",SFX.metal||SFX.grab,.2),Math.round(((FT.VENT_HANG||14)*1000/60)*.5)); break;
        case "ventpass": sound(e.dir==="up"?"ventClank":"ventDrop",SFX.land,e.dir==="up"?.3:.34); break;
        case "ventdeny": sound("deny",SFX.deny,.23); sound("ventClank",SFX.metal||SFX.deny,.12); break;
        case "ambush": sound("ambushHeavy",SFX.land,.4); break;
        case "pickupprop": sound(materialKey(null,e.kind)||"cloth",SFX.grab,.22);break;
        case "lift": if(e.id!==undefined)sound("cloth",SFX.grab,.27);else SFX.lift();break;
        case "retrieve": sound("metalcontact",SFX.brass,.25);break;
        case "grabtry": sound("cloth",SFX.grab,.16);break;
        case "throw":
          if(e.char==="canary"&&playSample("canaryRelease",.44))break;
          // Shared fallback for throws and carried items.
        case "pass": case "throwprop": case "toss": if(e.kind === "trombone") sound("toss",SFX.toss,.5); else sound("throw",SFX.throw,.48); break;
        case "ko": sound("ko",SFX.ko,.72); break;
        case "counter": if(!events.some(q=>(q.t==="mini"||q.t==="stop")&&q.id===e.id))sound("counter",SFX.counter,.36);break;
        case "mini": case "stop": cut("charge");cut("resume");sound("stop",SFX.stop,.85,{tag:"stop",fixed:true,gap:0});duck(true);break;
        case "stickyThrow": if(ok("stickyThrow",.045))noise("bandpass",2200,3400,.065,.11,0,1.6);break;
        case "stickyPlace": if(ok("stickyPlace",.045)){noise("highpass",4100,1800,.035,.13);tone("triangle",880,560,.045,.06);}break;
        case "stickyRecall": if(ok("stickyRecall",.09)){noise("highpass",3200,1200,.06,.095);tone("triangle",680,390,.075,.08);}break;
        case "stickyMerge": if(ok("stickyMerge",.045)){noise("bandpass",2600,850,.075,.16);tone("triangle",530,170,.09,.12);tone("sine",155,75,.10,.09);}break;
        case "cushionplant": sound("cloth",SFX.grab,.26);break;
        case "cushionclick": tone("square",620,380,.025,.10);break;
        case "cushionburst": {
          sound("cushionburst",()=>noise("lowpass",1200,180,.22,.42),.58,{gap:.04});
          // Short descending comical rubber rasp; not a realistic explosive report.
          for(let i=0;i<6;i++)tone("sawtooth",160-i*11,102-i*8,.047,.12*(1-i/8),i*.031);
          break;}
        case "ledburst": sound("ledhit",SFX.ledhit,.29,{gap:.045}); break;
        case "led": sound("led",SFX.led,.42); break;
        case "slide": sound("slide",SFX.slide,e.ext?.43:.29);if(e.ext&&e.contact)sound("metalcontact",SFX.brass,.38);break;
        case "netcast": sound("cloth",SFX.grab,.45); break;
        case "netdeploy": case "nettrap": case "netescape": case "rung": sound("cloth",SFX.grab,.30); break;
        case "netstrike": sound("cloth",()=>SFX.wood(70),.45);break;
        case "netbreak": noise("highpass",2600,650,.18,.28);SFX.wood(100);break;
        
        case "woodbeatready": break; // only a confirmed cadence plays sound
        case "woodbankbreak": case "woodbeat": {
          const tier=FT.ProjectionFX.barrierTier(e.barrier),pitch=1+Math.max(0,Math.min(1,((e.speed||0)-5)/51))*.35;
          const key=tier===3?'woodFinalBarrier':tier?'woodBarrier':'woodPerfect';
          // A breakthrough replaces the ordinary timing accent, never stacks on it.
          if(tier)cut('wood-timing:'+e.id);
          sound(key,()=>{if(ok('cadence-fallback',.04)){noise('highpass',5800,1800,.055,.11);tone('sine',155*pitch,58*pitch,.12,.12);}},tier?.85:.68,{rate:tier?1:pitch,gap:0,tag:(tier?'wood-break:':'wood-timing:')+e.id});break;}
        case "woodcrash": sound('woodCrash',()=>SFX.wood(180),.60,{gap:.16});break;
        case "wooddeny": if(ok('wooddeny',.21))tone('sine',180,110,.055,.035);break;
        case "woodabsorb": sound("woodAbsorbAccent",()=>noise("bandpass",520,140,.18,.07),.12+.18*(e.force||0),{gap:.16,rate:1.1-.2*(e.force||0)});break;
        case "woodexchange": {const absorb=e.mode?.startsWith('absorb'),weight=Math.min(1,Math.sqrt(Math.max(e.amount||0,e.captured||0))/25),volume=.32+.22*weight;
          sound(absorb?'woodCapture':'woodRelease',()=>{noise('bandpass',absorb?2300:400,absorb?250:2800,.13,.14);tone('sine',absorb?130:90,absorb?48:145,.12,.12);},volume,{gap:.09,rate:absorb?1.04-.12*weight:1.08-.14*weight});break;}
        case "woodboard": case "woodscooter": sound('woodCounter',()=>SFX.wood(65),.27,{gap:.10});break;
        case "woodbounce": case "woodlaunch": sound('woodBounce',()=>tone('sine',130,310,.12,.12),.49,{gap:.12});break;
        case "woodwind": sound('cloth',()=>SFX.wood(25),.18);break;
        case "woodcounterready": sound('woodCounter',()=>tone('triangle',430,620,.06,.08),.32,{gap:.12});break;
        case "woodgrab": case "woodcatch": sound('woodCapture',SFX.grab,.42,{gap:.09});break;
        case "woodreturn": sound('woodRelease',SFX.throw,.46,{gap:.10});break;
        case "woodpunch": sound('woodPunch',()=>tone('sine',115,47,.12,.15),.52,{gap:.10});break;
        case "counterstance": sound("cloth",SFX.grab,.22);break;
        case "counterready": tone("triangle",650,480,.05,.12);break;
        case "stopwind": break; // pull cadence is driven by the real rev state in sync()
        case "resume": if(e.roomStillStopped)break; cut("stop");sound("resume",SFX.resume,.78,{tag:"resume",fixed:true,gap:0});duck(false);break;
        case "stopclash": sound("clash",SFX.clash,.45);break;
        case "pickup": SFX.pickup(); break; case "score": SFX.score(e.team); break; case "drop": SFX.drop(); break; case "return": SFX.pickup(); break;
        case "deny": sound("deny",SFX.deny,.23); break;
        case "scriptsound": if (e.key) sound(e.key, null, .6, { gap: .03 }); break; case "ping": if (e.team === localTeam) SFX.ping(); break;
        case "final": SFX.final(e.winner === localTeam); break;
        case "escape": case "tech": sound("recover",SFX.dash,.48); break;
        case "strikeprop": {const key=materialKey(e.mat,e.kind),v=e.lvl>=3?.50:e.lvl===2?.38:.28;if(key)sound(key,()=>SFX.metal(80),v);else SFX.wood(40+(e.lvl||1)*30);break;}
      }
      if (synthUsed && heardSeq === heard0) hear(e.t, null, true, true);
    }
  }
  // --- music: a small generative groove. Menu: relaxed; match: adds drums and bass.
  let musTimer = 0, step = 0, nextT = 0, mode = "off", intensity = 0, urgency = 0;
  let yoFull = null, yoFullPlaying = false, yoFullPending = false, yoFullPrimed = false, yoFullRetryAt = 0, yoVocalMix = 0, yoVocalGate = false, yoFullError = null, yoFullAttempt = 0;
  let scoreSuppressed = false, yoLevel = 0, yoReleaseUntil = 0, yoTrack = null, yoRouted = false, yoPending = false, yoRetryAt = 0, yoDirectGain = 0, yoPrimed = false, yoPlayError = null, yoPlaying = false, yoAttempt = 0;
  // Stream the supplied song; never allocate a decoded four-minute AudioBuffer.
  function prepareYOmotionTrack() {
    if (yoTrack || !ac || typeof g.Audio !== "function") return;
    yoTrack = new g.Audio();
    yoTrack.preload = "auto"; yoTrack.loop = true;
    const url = new URL("music/harrison-instrumental.mp3", g.document.baseURI);
    if (url.protocol !== "file:") url.searchParams.set("v", FT.version);
    yoTrack.src = url.href;
    // Native media playback avoids silent MediaElementSource routing on local
    // files and keeps the song independent of the synthesized score filter.
    // The music/mute controls still apply to the media element.
    yoTrack.volume = 0; applyDirectTrack();
    yoTrack.addEventListener("error", () => { yoPlaying=false; yoPlayError=yoTrack.error?.message || "Media load failed"; });
    yoTrack.addEventListener("playing", () => { yoPlaying=true; if(yoLevel>0) suppressScore(true); });
    for (const event of ["pause","waiting","ended","emptied"]) yoTrack.addEventListener(event,()=>{yoPlaying=false;});
    yoFull = new g.Audio(); yoFull.preservesPitch=true; yoFull.preload = "auto"; yoFull.loop = true; yoFull.volume = 0;
    const fullURL = new URL("music/harrison-yomotion.mp3", g.document.baseURI);
    if (fullURL.protocol !== "file:") fullURL.searchParams.set("v", FT.version);
    yoFull.src = fullURL.href;
    yoFull.addEventListener("playing",()=>{yoFullPlaying=true;});
    for(const event of ["pause","waiting","ended","emptied","seeking"]) yoFull.addEventListener(event,()=>{yoFullPlaying=false;});
    yoFull.addEventListener("seeked",()=>{yoFullPlaying=!yoFull.paused && yoFull.readyState>=2;});
    yoFull.addEventListener("error",()=>{yoFullPlaying=false;yoFullError=yoFull.error?.message||"Media load failed";});
    applyDirectTrack();
  }
  function applyDirectTrack() {
    if (!yoTrack || yoRouted) return;
    const gain = Math.max(0, Math.min(1, yoDirectGain * S.music * MIX.music * .95));
    // The supplied instrumental is approximately 1 dB quieter in non-vocal sections.
    // Complementary weights prevent doubling the shared instrumental during the blend.
    yoTrack.muted = S.mute || yoVocalMix >= 1; yoTrack.volume = Math.min(1,gain * (1-yoVocalMix) * 1.12);
    if(yoFull){yoFull.muted=S.mute || yoVocalMix <= 0;yoFull.volume=gain * yoVocalMix;}
  }
  function playYOmotionTrack(gesture = false) {
    prepareYOmotionTrack();
    if(yoFull && (gesture || yoLevel>0)) playFullTrack(gesture);
    if (!yoTrack || !yoTrack.paused || yoPending || !started || (!gesture && ac.currentTime < yoRetryAt)) return;
    const attempt=++yoAttempt;
    yoPending = true;
    // Prime the same native element directly inside the first trusted input.
    // A silent preflight grants media activation without playing music in menus.
    try {
      if (yoTrack.error) yoTrack.load();
      Promise.resolve(yoTrack.play()).then(()=>{
        if(attempt!==yoAttempt)return;
        yoPending=false;yoPrimed=true;yoPlayError=null;yoPlaying=!yoTrack.paused;
        if(!yoLevel && ac.currentTime>=yoReleaseUntil) stopYOmotionTrack();
      },e=>{
        if(attempt!==yoAttempt)return;
        yoPending=false;yoPlaying=false;yoPlayError=e?.name || "Playback rejected";yoRetryAt=ac.currentTime+1;
      });
    } catch(e) {yoPending=false;yoPlaying=false;yoPlayError=e?.name || "Playback failed";yoRetryAt=ac.currentTime+1;}
  }
  function playFullTrack(gesture=false) {
    if(!yoFull || !yoFull.paused || yoFullPending || !started || (!gesture && ac.currentTime<yoFullRetryAt))return;
    const attempt=++yoFullAttempt;yoFullPending=true;
    try {
      if(yoFull.error)yoFull.load();
      if(yoTrack.readyState && yoFull.readyState)yoFull.currentTime=yoTrack.currentTime;
      Promise.resolve(yoFull.play()).then(()=>{
        if(attempt!==yoFullAttempt)return;
        yoFullPending=false;yoFullPrimed=true;yoFullError=null;
        if(!yoLevel && ac.currentTime>=yoReleaseUntil && yoTrack.paused){yoFull.pause();return;}
        yoFullPlaying=!yoFull.paused;
      },e=>{if(attempt!==yoFullAttempt)return;yoFullPending=false;yoFullPlaying=false;yoFullError=e?.name||"Playback rejected";yoFullRetryAt=ac.currentTime+1;});
    }catch(e){yoFullPending=false;yoFullPlaying=false;yoFullError=e?.name||"Playback failed";yoFullRetryAt=ac.currentTime+1;}
  }
  function updateVocalGate(world,listener,monitorSolo,cue){
    if(mode!=="match" || world.match?.over || !listener || listener.hp<=0){yoVocalGate=false;return;}
    const runner=monitorSolo && listener.char==="dummy" ? listener : world.fighter(listener.yoMate);
    if(runner?.char==="dummy" && (cue>0 || monitorSolo && runner===listener)){
      // Use earned barrier progress rather than temporary YOmotion slowdown or Q banking.
      yoVocalGate=!!runner.woodChain && ((runner.woodBarrierPeak||0)>=40 || FT.ProjectionFX.speed(runner)>=40);
    }else if(!cue && ac.currentTime>=yoReleaseUntil)yoVocalGate=false;
  }
  function serviceVocalMix(own){
    if(!yoFull || !yoTrack)return;
    if(own)playFullTrack();
    let aligned=false;
    if(own && yoPlaying && yoFullPlaying && !yoFull.paused && !yoFull.seeking && yoFull.readyState>=2){
      const delta=yoTrack.currentTime-yoFull.currentTime;
      if(Math.abs(delta)>.14){
        // Silence the companion while seeking; the instrumental remains audible.
        yoVocalMix=0;applyDirectTrack();
        try{yoFull.currentTime=yoTrack.currentTime;}catch(_){}
      }else{
        // Correct small native decoder clock drift gently; preserve pitch.
        yoFull.playbackRate=Math.max(.98,Math.min(1.02,1+delta*.6));
        aligned=Math.abs(delta)<.12 || yoVocalMix>.05;
      }
    }
    const target=own && yoVocalGate && aligned ? 1:0;
    if(!own || !aligned)yoVocalMix=0;
    else {yoVocalMix+=(target-yoVocalMix)*.48;if(Math.abs(target-yoVocalMix)<.008)yoVocalMix=target;}
  }
  function suppressScore(on) {
    if(!ac || scoreSuppressed===on)return;
    scoreSuppressed=on;const t=ac.currentTime;
    scoreBus.gain.cancelScheduledValues(t);scoreBus.gain.value=on?0:1;scoreBus.gain.setValueAtTime(on?0:1,t);
    if(on) scoreBus.disconnect(); else scoreBus.connect(musBus);
    nextT=t+.05;
  }
  function stopYOmotionTrack() {
    ++yoAttempt; yoPending=false; yoPlaying=false;
    if (yoTrack) { yoTrack.pause(); try { yoTrack.currentTime = 0; } catch (_) {} }
    ++yoFullAttempt;yoFullPending=false;
    if(yoFull){yoFull.pause();try{yoFull.currentTime=0;yoFull.playbackRate=1;}catch(_){} }
    yoFullPlaying=false;yoVocalGate=false;yoVocalMix=0;
    yoDirectGain = 0; applyDirectTrack(); suppressScore(false);
  }
  function serviceYOmotionTrack() {
    if (yoLevel > 0) playYOmotionTrack();
    else if (yoTrack && !yoPending && ac.currentTime >= yoReleaseUntil && !yoTrack.paused) stopYOmotionTrack();
    // Exclusive music ownership: no synthesized notes or residual gain while
    // the MP3 is audible, including its short capture/release grace period.
    const live=!!(yoTrack && !yoTrack.paused && (yoPlaying || scoreSuppressed));
    const own=live && (yoLevel>0 || ac.currentTime<yoReleaseUntil);
    if(own)suppressScore(true);
    serviceVocalMix(own);
    const target=yoLevel>0?yoLevel:(own && ac.currentTime<yoReleaseUntil-1.0?yoDirectGain:0);
    if (yoTrack && !yoRouted) { yoDirectGain += ((own?target:0) - yoDirectGain) * (target > yoDirectGain ? .65 : .28); applyDirectTrack(); }
    if(!own){yoDirectGain=0;applyDirectTrack();suppressScore(false);}
  }
  function yoMusicLevel(world, listener, monitorSolo = false) {
    if (mode !== "match" || g.document?.hidden || world.match?.over || !listener || listener.frozen || listener.hp <= 0) return 0;
    // For offline single-player only, monitor the victim's cue when controlling
    // Harrison. Network games still play it exclusively for the threatened player.
    // Offline practice/CPU matches also serve as a speed-music preview.
    // Actual released speed, not banked momentum, controls this local-only cue.
    const speed=monitorSolo && listener.char === "dummy" && listener.woodChain && !listener.woodStored
      ? FT.ProjectionFX.speed(listener) : 0;
    const solo=speed>11 ? .55+.45*Math.min(1,(speed-11)/15) : 0;
    const other = world.fighter(listener.yoMate);
    const harrison = monitorSolo && listener.char === "dummy" && other?.yoThreat ? listener : other;
    const victim = harrison === listener ? other : listener;
    if (!victim?.yoThreat || harrison?.char !== "dummy" || harrison.yoMate !== victim.id ||
        victim.yoMate !== harrison.id || harrison.room !== victim.room || harrison.hp <= 0 || victim.hp <= 0 || harrison.frozen || victim.frozen) return solo;
    const x = (victim.tx ?? victim.x) - (harrison.tx ?? harrison.x);
    const y = (victim.ty ?? victim.y) - (harrison.ty ?? harrison.y) + (harrison.h - victim.h) / 2;
    // The authoritative encounter already validates approach and path. Do not
    // silence the song when the fighter brakes, attacks, or briefly crosses the victim.
    const range = Math.max(0, Math.min(1, (900 - Math.hypot(x,y)) / (900 - 84)));
    return Math.max(solo,range * range * (3 - 2 * range));
  }
  function setYOmotionLevel(level) {
    if (!ac || level === yoLevel) return;
    const t = ac.currentTime;
    yoMusicBus.gain.setTargetAtTime(level, t, level > yoLevel ? 0.055 : 0.18);
    if (level === 0) yoReleaseUntil = t + 1.25;
    yoLevel = level;
    // The service loop ducks the score only once the media is playable.
    if (level > 0) playYOmotionTrack();
  }
  function fadeYOmotion() { setYOmotionLevel(0); }
  const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]]; // Am7 Fmaj7 G7sus Em7 (as MIDI)
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  // Non-Cannon owns its own licensed HTML media track; no generative score or speed music overlaps.
  let lobbyTrack=null,lobbyPending=false,lobbyToken=0,lobbyFade=0;
  function applyLobbyVolume(){if(lobbyTrack){lobbyTrack.muted=S.mute;lobbyTrack.volume=Math.max(0,Math.min(1,S.music*MIX.music*.65*lobbyFade));}}
  function startLobby(){if(mode!=='noncannon'||!started||g.document?.hidden||typeof g.Audio!=='function')return;
    if(!lobbyTrack){lobbyTrack=new g.Audio(new URL('music/noncannon-clair-de-lune.mp3',g.document.baseURI).href);lobbyTrack.loop=true;lobbyTrack.preload='auto';lobbyTrack.volume=0;}
    if(lobbyPending||!lobbyTrack.paused)return;
    const token=++lobbyToken;lobbyPending=true;lobbyFade=0;applyLobbyVolume();
    Promise.resolve(lobbyTrack.play()).then(()=>{if(token!==lobbyToken||mode!=='noncannon'){if(mode!=='noncannon'||g.document?.hidden)lobbyTrack.pause();return;}lobbyPending=false;}).catch(()=>{if(token===lobbyToken)lobbyPending=false;});
  }
  function stopLobby(){++lobbyToken;lobbyPending=false;lobbyFade=0;if(lobbyTrack){lobbyTrack.pause();applyLobbyVolume();}}
  function schedule() {
    if (!ac || ac.state!=="running" || mode === "off") return;
    if(mode==='noncannon'){if(lobbyTrack&&!lobbyTrack.paused){lobbyFade=Math.min(1,lobbyFade+.065);applyLobbyVolume();}return;}
    serviceYOmotionTrack();
    if(scoreSuppressed){nextT=ac.currentTime+.05;return;}
    // Never try to synthesize every missed note after a stalled or sleeping tab.
    if(nextT<ac.currentTime-.25)nextT=ac.currentTime+.05;
    let scheduled=0;
    while (nextT < ac.currentTime + 0.25 && scheduled++<8) {
      const bar = Math.floor(step / 16) % 4, s16 = step % 16, chord = CH[bar], t = nextT - ac.currentTime;
      const morning = mode === "morning", drive = mode === "match" || (morning && urgency > .45), spb = 60 / (mode === "match" ? 112 : morning ? 84 + urgency * 46 : 88) / 4;
      if (s16 === 0 || s16 === 10) chord.forEach((n, i) => tone("triangle", mtof(n), mtof(n), spb * 7, 0.035, t + i * 0.012, scoreBus, 0.02));
      if (drive || s16 % 4 === 0) {
        if (s16 % 4 === 2 || (s16 === 7 && bar % 2)) tone("sine", mtof(chord[0] - 12 + (s16 === 7 ? 7 : 0)), mtof(chord[0] - 12), spb * 1.6, drive ? 0.12 : 0.06, t, scoreBus);
      }
      // The morning melody stays in the ordinary score. YOmotion uses its own track.
      if (s16 % 2 === 0 && morning && urgency > .2) {
        const note = mtof(chord[(s16 / 2 + bar) % 4] + 12);
        tone("triangle", note, note, spb * 1.4, .02 + urgency * .035, t, scoreBus);
      }
      if (drive) {
        if (s16 % 8 === 0) { tone("sine", 120, 45, 0.18, 0.22 * (0.6 + intensity * 0.4), t, scoreBus); }
        if (s16 % 8 === 4) noise("bandpass", 1800, 1200, 0.1, 0.07 + intensity * 0.05, t, 0.8, scoreBus);
        if (s16 % 2 === 1 || intensity > 0.5) noise("highpass", 8000, 8000, 0.025, 0.02 + intensity * 0.02, t, 1, scoreBus);
        if (s16 === 14 && bar === 3) [0, 2, 4].forEach(i => tone("square", mtof(chord[3] + 12), mtof(chord[3] + 12), spb * 0.8, 0.02, t + i * spb, scoreBus));
      } else if (s16 % 4 === 0 && Math.random() < 0.3) {
        tone("sine", mtof(chord[1 + (step % 3)] + 12), mtof(chord[1 + (step % 3)] + 12), spb * 3, 0.03, t, scoreBus);
      }
      intensity *= 0.995;
      nextT += spb; step++;
    }
  }
  function music(m) {
    if (!init()) return;
    if (m === mode) return; stopLobby(); fadeYOmotion(); stopYOmotionTrack(); mode = m; step = 0; nextT = ac.currentTime + 0.05;
    suppressScore(m==='noncannon');if(m==='noncannon')startLobby();
    clearInterval(musTimer); if (m !== "off") musTimer = setInterval(schedule, 60);
  }
  function duck(on) {
    if (!ac || ducked === on) return; ducked = on; const t = ac.currentTime;
    musFilter.frequency.cancelScheduledValues(t);
    musFilter.frequency.setTargetAtTime(on ? 260 : 16000, t, on ? 0.05 : 0.2);
  }
  FT.Audio = {
    previewSample:(key,volume=.65,index)=>{if(ac&&ac.state!=='running')ac.resume?.();return playSample(key,volume,{gap:0,index});},
    interfaceSound, heard, mix: apply, loaded: name => buffers.has(name),
    S, SFX, consume, music, duck, fx: { tone: (...a) => tone(...a), noise: (...a) => noise(...a), ready: () => !!(ac && started) },
    urgency(v) { urgency = Math.max(0, Math.min(1, v)); },
 unlock, sync, fadeYOmotion, resetEffects, loadSamples, hitKey, swingKey, materialKey,
    async testSound(){if(await unlock()) {sound("punch2",()=>SFX.hit(2,6),.65);return true;}return false;},
    status(){return {articulation:articulationMode,state:ac?.state||"unavailable",samples:buffers.size,expected:new Set(Object.values(FT.sampleBank||{}).flat()).size,yoTrack:yoTrack?{paused:yoTrack.paused,time:yoTrack.currentTime,level:yoLevel,routed:yoRouted,volume:yoTrack.volume,readyState:yoTrack.readyState,error:yoTrack.error?.code??null,playError:yoPlayError,primed:yoPrimed,playing:yoPlaying,scoreGain:scoreBus.gain.value,scoreConnected:!scoreSuppressed,vocalGate:yoVocalGate,vocalMix:yoVocalMix,fullVolume:yoFull?.volume??0,fullTime:yoFull?.currentTime??0,fullPlaying:yoFullPlaying,fullPrimed:yoFullPrimed,fullPaused:yoFull?.paused??true,fullError:yoFullError,src:yoTrack.currentSrc}:null};},
    set(k, v) { S[k] = v; if(k === "samples") { if(v) loadSamples(); else resetEffects(); } apply(); save(); },
    bump(v) { intensity = Math.min(1, intensity + v); },
    // Footstep on an animation foot contact (called by the renderer for the local fighter).
    footstep(kind) { if (!ac || !started) return; if (kind === "crawl") { sound("crawl", SFX.step, .12, { gap: .12, index: stepSide++ % 3 }); return; } sound("step", SFX.step, .095, { gap: .10, index: stepSide++ % 2 }); }
  };
})(globalThis);
