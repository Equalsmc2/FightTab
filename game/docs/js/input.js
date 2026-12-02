/* Keyboard + gamepad input with remapping. Produces one bitmask per local player per tick. */
(function (g) {
  "use strict";
  const FT = g.FT, { B } = FT.util;
  const ACTIONS = [
    ["left", "Move left"], ["right", "Move right"], ["up", "Up / aim / climb"], ["down", "Down / crouch / drop"],
    ["jump", "Jump"], ["dash", "Dash · air dash · dodge"], ["light", "Light attack"], ["medium", "Medium attack"], ["heavy", "Heavy attack"],
    ["guard", "Guard · parry"], ["grab", "Grab · throw · pick up"], ["special", "Directional special"], ["ability", "Watch: hold to rev / release to bank / press to stop"],
    ["interact", "Pick up item / teammate / use door / lift"], ["env", "Lift / environment switch"], ["pass", "Throw / pass banner"], ["ping", "Ping (team)"]
  ];
  const DEFAULTS = [
    { left: ["KeyA"], right: ["KeyD"], up: ["KeyW"], down: ["KeyS"], jump: ["Space"], dash: ["ShiftLeft"], light: ["KeyJ"], medium: ["KeyK"], heavy: ["KeyL"],
      guard: ["KeyU"], grab: ["KeyI"], special: ["KeyO"], ability: ["KeyE"], interact: ["KeyF"], env: ["KeyG"], pass: ["KeyB"], ping: ["KeyQ"] },
    { left: ["ArrowLeft"], right: ["ArrowRight"], up: ["ArrowUp"], down: ["ArrowDown"], jump: ["Numpad0", "Slash"], dash: ["ShiftRight"], light: ["Numpad1", "Comma"], medium: ["Numpad2", "Period"], heavy: ["Numpad3", "Semicolon"],
      guard: ["Numpad4", "Quote"], grab: ["Numpad5", "BracketLeft"], special: ["Numpad6", "BracketRight"], ability: ["Numpad7", "Backslash"], interact: ["Numpad8", "Enter"], env: ["Numpad9", "Minus"], pass: ["NumpadAdd", "Equal"], ping: ["NumpadSubtract", "Backspace"] }
  ];
  // Standard gamepad mapping (remappable).
  const PAD = { jump: [0], heavy: [1], light: [2], medium: [3], guard: [4], grab: [5], dash: [6], special: [7], ability: [11], interact: [12], env: [13], pass: [14], ping: [15] };
  const SYS = { map: ["KeyM"], tools: ["Tab"], pause: ["Escape"] };
  let maps = load();
  function load() {
    try { const s = JSON.parse(localStorage.getItem("fighttab.keys") || "null"); if (Array.isArray(s) && s.length === 2) return s; } catch (_) {}
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
  function save() { try { localStorage.setItem("fighttab.keys", JSON.stringify(maps)); } catch (_) {} }
  const down = new Set();
  const tapped = new Set(); // keys pressed since the last sample, so sub-frame taps still register
  const sysPressed = new Set();
  let capture = null;
  function gameKey(code) {
    if (Object.values(SYS).some(v => v.includes(code))) return true;
    return maps.some(m => Object.values(m).some(v => v.includes(code)));
  }
  g.addEventListener("keydown", e => {
    if (capture) { e.preventDefault(); const c = capture; capture = null; c(e.code); return; }
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
    if (gameKey(e.code) && FT.Input.active) e.preventDefault();
    if (!down.has(e.code) && !e.repeat) {
      for (const k in SYS) if (SYS[k].includes(e.code)) sysPressed.add(k);
      tapped.add(e.code);
    }
    if (!e.repeat) down.add(e.code);
  });
  g.addEventListener("keyup", e => { down.delete(e.code); });
  function clear() { down.clear(); tapped.clear(); sysPressed.clear(); }
  g.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", () => { if (document.hidden) clear(); });

  function keyboardBits(player) {
    const m = maps[player]; let bits = 0;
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
    bits(device) {
      if (device === "kb1") return keyboardBits(0);
      if (device === "kb2") return keyboardBits(1);
      if (device && device.startsWith("pad")) return padBits(+device.slice(3));
      if (device === "kb1+pad") return keyboardBits(0) | padBits(0);
      return 0;
    },
    sys(name) { const v = sysPressed.has(name); sysPressed.delete(name); return v; },
    clear,
    discardTaps() { tapped.clear(); },
    keys: () => maps,
    rebind(player, action, cb) { capture = code => { if (code !== "Escape") { maps[player][action] = [code]; save(); } cb(maps[player][action]); }; },
    reset() { maps = JSON.parse(JSON.stringify(DEFAULTS)); save(); },
    label(code) { return (code || "").replace(/^Key/, "").replace(/^Digit/, "").replace("ShiftLeft", "L-Shift").replace("ShiftRight", "R-Shift").replace("Space", "Space").replace(/^Numpad/, "Num ").replace("Arrow", "") },
    pads() { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean).map(p => p.index); },
    PAD
  };
})(globalThis);
