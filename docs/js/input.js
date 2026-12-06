/* Keyboard + gamepad input with remapping. Produces one bitmask per local player per tick. */
(function (g) {
  "use strict";
  const FT = g.FT, { B } = FT.util;
  const ACTIONS = [
    ["left", "Move left"], ["right", "Move right"], ["up", "Up / aim / climb"], ["down", "Down / crouch / drop"],
    ["jump", "Jump"], ["dash", "Dash · hold to sprint · air dash · dodge"], ["light", "Light attack"], ["medium", "Medium attack"], ["heavy", "Heavy attack"],
    ["guard", "Guard · parry"], ["grab", "Grab · throw · pick up"], ["special", "Directional special"], ["ability", "Ability E / ; · self / recall / time"],
    ["interact", "Pick up / contextual grab / door / lift"], ["env", "Lift / environment switch"], ["pass", "Throw / pass banner"], ["ping", "Ping (team)"], ["taunt", "Ability Q / P · capture / copy / taunt"]
  ];
  const DEFAULTS = [
    { left: ["KeyA"], right: ["KeyD"], up: ["KeyW"], down: ["KeyS"], jump: ["Space"], dash: ["ShiftLeft"], light: ["KeyJ"], medium: ["KeyK"], heavy: ["KeyL"],
      guard: ["KeyU"], grab: ["KeyI"], special: ["KeyO"], ability: ["KeyE", "Semicolon"], interact: ["KeyF"], env: ["KeyG"], pass: ["KeyB"], ping: ["KeyH"], taunt: ["KeyQ", "KeyP"] },
    { left: ["ArrowLeft"], right: ["ArrowRight"], up: ["ArrowUp"], down: ["ArrowDown"], jump: ["Numpad0", "Slash"], dash: ["ShiftRight"], light: ["Numpad1", "Comma"], medium: ["Numpad2", "Period"], heavy: ["Numpad3"],
      guard: ["Numpad4", "Quote"], grab: ["Numpad5", "BracketLeft"], special: ["Numpad6", "BracketRight"], ability: ["Numpad7", "Backslash"], interact: ["Numpad8", "Enter"], env: ["Numpad9", "Minus"], pass: ["NumpadAdd", "Equal"], ping: ["NumpadSubtract", "Backspace"], taunt: ["NumpadMultiply"] }
  ];
  // Standard gamepad mapping (remappable).
  const PAD = { jump: [0], heavy: [1], light: [2], medium: [3], guard: [4], grab: [5], dash: [6], special: [7], ability: [11], interact: [12], env: [13], pass: [14], ping: [15], taunt: [10] };
  const SYS = { map: ["KeyM"], tools: ["Tab"], pause: ["Escape"] };
  const aliases={ability:'Semicolon',taunt:'KeyP'};
  function enforceAliases(m){
    for(let i=0;i<2;i++)for(const [action] of ACTIONS)if(!Array.isArray(m[i][action]))m[i][action]=[...DEFAULTS[i][action]];
    for(const [action,code] of Object.entries(aliases)){
      for(let i=0;i<2;i++)for(const [a] of ACTIONS)if(i!==0||a!==action){
        if(m[i][a].includes(code)){
          m[i][a]=m[i][a].filter(k=>k!==code);
          if(!m[i][a].length)m[i][a]=DEFAULTS[i][a].filter(k=>k!==code&&!Object.values(aliases).includes(k));
        }
      }
      m[0][action]=[...new Set([...m[0][action],code])];
    }
    return m;
  }
  let maps = enforceAliases(load());
  save();
  function load() {
    try { const s = JSON.parse(localStorage.getItem("fighttab.keys") || "null"); if (Array.isArray(s) && s.length === 2) {
      // Preserve old custom bindings; migrate the former default Q ping.
      for(let i=0;i<2;i++)if(!Array.isArray(s[i].taunt)){
        if(i===0&&s[i].ping?.includes("KeyQ"))s[i].ping=s[i].ping.map(k=>k==="KeyQ"?"KeyH":k);
        s[i].taunt=DEFAULTS[i].taunt.filter(k=>!Object.values(s[i]).some(v=>Array.isArray(v)&&v.includes(k)));
      }
      // Move only the old defaults; preserve custom mappings where possible.
      // The two requested aliases belong to keyboard player 1, not both seats.
      if(s[0].ping?.includes("KeyP"))s[0].ping=[...new Set(s[0].ping.map(k=>k==="KeyP"?"KeyH":k))];
      s[1].heavy=s[1].heavy?.filter(k=>k!=="Semicolon")||["Numpad3"];
      if(!s[1].heavy.length)s[1].heavy=["Numpad3"];
      for(const [action,code,old] of [["ability","Semicolon","KeyE"],["taunt","KeyP","KeyQ"]]){
        const assigned=Object.entries(s[0]).some(([a,v])=>a!==action&&Array.isArray(v)&&v.includes(code));
        if(!assigned&&s[0][action]?.includes(old)&&!s[0][action].includes(code))s[0][action].push(code);
      }
      return s;
    } } catch (_) {}
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
  function save() { try { localStorage.setItem("fighttab.keys", JSON.stringify(maps)); } catch (_) {} }
  const down = new Set();
  const keyQueues=[[],[]],sampled=[new Set(),new Set()];
  function queueKey(e,code,on){const now=g.performance?.now?.()??0;const time=Number.isFinite(e.timeStamp)&&Math.abs(e.timeStamp-now)<60000?e.timeStamp:now;for(let i=0;i<2;i++)if(Object.values(maps[i]).some(v=>v.includes(code))){const q=keyQueues[i];q.push({code,on,time});if(q.length>256)q.shift();}}
  const tapped = new Set(); // keys pressed since the last sample, so sub-frame taps still register
  const sysPressed = new Set();
  let capture = null;
  function gameKey(code) {
    if (Object.values(SYS).some(v => v.includes(code))) return true;
    return maps.some(m => Object.values(m).some(v => v.includes(code)));
  }
  const eventCode=e=>e.key===';'||e.key===':'||e.code==='Semicolon'?'Semicolon':e.key?.toLowerCase()==='p'||e.code==='KeyP'?'KeyP':e.code&&e.code!=="Unidentified"?e.code:/^[a-z]$/i.test(e.key||"")?"Key"+e.key.toUpperCase():e.key;
  g.addEventListener("keydown", e => {
    const code=eventCode(e);
    if (capture) { e.preventDefault(); const c = capture; capture = null; c(code); return; }
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
    if (gameKey(code) && FT.Input.active) e.preventDefault();
    if (!down.has(code) && !e.repeat) {
      for (const k in SYS) if (SYS[k].includes(code)) sysPressed.add(k);
      tapped.add(code);queueKey(e,code,true);
    }
    if (!e.repeat) down.add(code);
  });
  g.addEventListener("keyup", e => { const code=eventCode(e);if(down.has(code))queueKey(e,code,false);down.delete(code); });
  function clear() { FT.Mobile?.clear(); down.clear(); tapped.clear(); sysPressed.clear();for(let i=0;i<2;i++){keyQueues[i].length=0;sampled[i].clear();} }
  g.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", () => { if (document.hidden) clear(); });

  function keyboardBits(player,at) {
    const m = maps[player]; let bits = 0;
    if(Number.isFinite(at)){
      const q=keyQueues[player],active=sampled[player],edges=new Set();while(q.length&&q[0].time<=at+.001){const e=q.shift();if(e.on){active.add(e.code);edges.add(e.code);}else active.delete(e.code);tapped.delete(e.code);}
      for(const a in m)if(m[a].some(c=>active.has(c)||edges.has(c)))bits|=B[a];if((bits&B.left)&&(bits&B.right))bits&=~(B.left|B.right);return bits;
    }
    keyQueues[player].length=0;sampled[player]=new Set(down);
    for (const a in m) if (m[a].some(c => down.has(c) || tapped.has(c))) bits |= B[a];
    for (const a in m) for (const c of m[a]) tapped.delete(c);
    if ((bits & B.left) && (bits & B.right)) bits &= ~(B.left | B.right);
    return bits;
  }
  const padPrev = {};
  function padBits(index) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = pads && pads[index]; if (!p || !p.connected) { delete padPrev[index]; return 0; }
    let bits = 0;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    if (ax < -0.4) bits |= B.left; if (ax > 0.4) bits |= B.right;
    if (ay < -0.55) bits |= B.up; if (ay > 0.55) bits |= B.down;
    const b = i => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5);
    for (const a in PAD) if (PAD[a].some(b)) bits |= B[a];
    // right stick flick also triggers the ability
    const rx = p.axes[2] || 0, ry = p.axes[3] || 0;
    if (Math.hypot(rx, ry) > 0.75) bits |= B.ability;
    const prev = padPrev[index] || 0, next = (b(9) ? 1 : 0) | (b(8) ? 2 : 0);
    if ((next & 1) && !(prev & 1)) sysPressed.add("pause");
    if ((next & 2) && !(prev & 2)) sysPressed.add("map");
    padPrev[index] = next;
    return bits;
  }
  FT.Input = {
    ACTIONS, DEFAULTS, active: true,
    // device: "kb1", "kb2", "pad0".."pad3"
    bits(device,at) {
      if (device === "kb1") return keyboardBits(0,at) | (FT.Mobile?.bits()||0);
      if (device === "kb2") return keyboardBits(1,at);
      if (device && device.startsWith("pad")) return padBits(+device.slice(3));
      if (device === "kb1+pad") return keyboardBits(0,at) | padBits(0) | (FT.Mobile?.bits()||0);
      return 0;
    },
    sys(name) { const v = sysPressed.has(name) || !!FT.Mobile?.sys(name); sysPressed.delete(name); return v; },
    clear,
    discardTaps() { tapped.clear();for(let i=0;i<2;i++){keyQueues[i].length=0;sampled[i]=new Set(down);} },
    keys: () => maps,
    rebind(player, action, cb) { capture = code => { if (code !== "Escape") { maps[player][action] = [code]; enforceAliases(maps); save(); } cb(maps[player][action]); }; },
    reset() { maps = JSON.parse(JSON.stringify(DEFAULTS)); save(); },
    label(code) { return (code || "").replace(/^Key/, "").replace(/^Digit/, "").replace("ShiftLeft", "L-Shift").replace("ShiftRight", "R-Shift").replace("Space", "Space").replace("Semicolon", ";").replace(/^Numpad/, "Num ").replace("Arrow", "") },
    pads() { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean).map(p => p.index); },
    PAD
  };
})(globalThis);
