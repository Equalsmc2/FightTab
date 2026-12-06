/* FightTab tuning layer (Creator Engine, runtime part).
   Canonical human/AI-editable values live in docs/data/tuning.js as FT.TUNING = { version, values, meta, variants }.
   This file only applies `values` on top of the defaults written in the game code; it has no editor UI and costs
   one pass over a small table at startup. Editor: docs/js/creator/*.js (loaded only with ?creator=1).

   Path grammar (dot separated):
     fighters.<char>.<prop>[.<sub>]                 profile values, e.g. fighters.dummy.run, fighters.dummy.dash.speed
     fighters.<char>.moves.<move>.<s|a|r|lvl>       frame data of one attack
     fighters.<char>.moves.<move>.hit.<i|*>.<field>[.<j>]  hitbox data; "*" = every hit/pulse of the move, applied as the
                                                    same change (offset) relative to the first hit's code default
     anim.harrisonRun.<i>.<field>                   Harrison's sprint profiles (canary-anim.js WOOD_PROFILES)
     anim.harrison.<punch|kick>.<style>.<key>.<field>[.<j>]  Harrison attack key poses (canary-anim.js HARRISON_KEYS)
     anim.canary.<move>.<i>.<field>[.<j>]           Canary's in-between attack keys (canary-anim.js CANARY_KEYS)
     anim.attack.<spec>.<a0..|sm|hit|ft0..>.<field>[.<j>]  shared attack specs used by Janny (and a few Harrison
                                                    moves): canary-anim.js ATTACK_KEYS (A + PURSUIT)
     anim.harrisonTime.<punch|kick>.<style>.<single|barrage>.<load|chamber|recovery>  when Harrison's keys happen
     anim.canaryTime.<move>.<i>                     time of Canary's key i (0-1 wind-up, 1-2 follow-through)
     anim.attackTime.<spec>.<a0..|ft0..>            relative length of a shared attack-spec key
     sound.<key>.<gain|pitch|vary>                  per-sound multipliers (audio.js playSample); vary = random pitch spread
     script.<r1..r999>.<field>                      rules "WHEN event IF ... THEN action" (script.js FT.Script; fields in
                                                    RULE_DEFAULTS). Gameplay: online players need the same file
     audiomix.<sfx|music|synth>                     project mix multipliers (audio.js FT.AudioMix) on top of player volume
     props.<kind>.<mass|hp|bounce|friction>         physical object table (sim.js KINDS); applies to objects created after
                                                    the change (the editor also updates objects already in the room)
     place.<match|hub>.<i>.<x|y>                    where placed object i of a layout (campus.js / hub-world.js props list)
                                                    starts each match; y is the floor/surface it stands on
     doors.<field>                                  rules shared by every door (util.js FT.DOOR)
     door.<match|hub>.<id>.<field>                  one door's own value for a doors.* field, or `locked` (1 = can't be
                                                    opened by hand). No value = the door uses the shared doors.* value
     ladder.<match|hub>.<i>.<speed|reach|jumpUp|jumpSide>  one ladder's / rope's own value (i = index in world.climbs:
                                                    layout ladders, then rope anchors). No value = shared climb.*
     climb.<field>                                  ladder/rope rules (util.js FT.CLIMB); climb speed is fighters.<char>.climbSpeed
     look.girl.<uniform.<0|1>|body|head>.<key>      character colours as 0xRRGGBB numbers (canary-art.js UNIFORMS / BODY /
     look.harrison.<northfield|suncrest>.<key>      pigments, MaleArt.palettes, NewGirlArt.palette). Girls = Canary and Janny's
     look.janny.head.<key>                          body and uniform; Janny's head has its own palette
     plat.<match|hub>.<i>.<x0|x1|y0|y1>             one platform's ends (campus.js plats; y0/y1 = surface height at x0/x1,
                                                    so a slope has y0 != y1). Applies when a match starts; the editor also
                                                    updates the running match
     solid.<match|hub>.<i>.<x0|x1|y0|y1>            one wall/floor block (campus.js solids)
     physics.<gravity|ledGravity|maxFall|slide|slideBase|spillGrip>  loose-object motion (sim.js PHYS)
     material.<glass|wood|plastic|metal|paper|can|...>  impact (mass x speed) that damages an object of that material
     breakable.<window|skylight|floor>              impact that breaks a window / skylight / breakable floor
     effects.<all|eventType>.<amount|speed|size|shake|text>  VFX multipliers (render.js FT.VFXTuning, presentation only)
     place.<match|hub>.<i>.off                      1 = object i is removed from the level (default 0)
     place.<match|hub>.new.<kind>.<variant|none>.<n>.<x|y>  an object added in the editor (appended to the layout
                                                    list; n is a name like 3, its mirrored twin is 3m). Resetting
                                                    either value removes it */
(function (g) {
  const FT = g.FT = g.FT || {};
  FT.SoundTuning = FT.SoundTuning || {};
  const base = new Map();          // path -> code default (captured before the first change)
  // Named view of sim.js KINDS rows: [w, h, mass, material, hp, liftable, blocks, restitution, friction].
  const PROP_FIELDS = { mass: 2, hp: 4, bounce: 7, friction: 8 };
  let propCache = null;
  function propView() {
    if (!FT.KINDS) return null;
    if (propCache) return propCache;
    propCache = {};
    for (const [kind, row] of Object.entries(FT.KINDS)) {
      const o = {};
      for (const [name, i] of Object.entries(PROP_FIELDS)) Object.defineProperty(o, name, { enumerable: true, get: () => row[i], set: v => { row[i] = v; } });
      propCache[kind] = o;
    }
    return propCache;
  }

  // Character colours (look.*): the art palettes hold "#rrggbb" strings; the tuning file stays numeric, so a colour
  // is the number 0xRRGGBB. Views are rebuilt on every lookup because a colour change replaces palette objects
  // (the renderer caches by object identity, see lookChanged).
  const hexNum = h => typeof h === "string" && /^#[0-9a-f]{6}$/i.test(h) ? parseInt(h.slice(1), 16) : undefined;
  const numHex = v => "#" + (Math.max(0, Math.min(0xffffff, Math.round(v)))).toString(16).padStart(6, "0");
  function colourView(src) {
    if (!src) return undefined;
    const o = {};
    for (const k of Object.keys(src)) if (hexNum(src[k]) !== undefined) Object.defineProperty(o, k, { enumerable: true, get: () => hexNum(src[k]), set: v => { src[k] = numHex(v); } });
    return o;
  }
  function lookView() {
    const A = FT.CanaryArt; if (!A) return null;
    return { girl: { uniform: (A.UNIFORMS || []).map(colourView), body: colourView(A.BODY), head: colourView(A.pigments) },
      harrison: { northfield: colourView(FT.MaleArt?.palettes?.northfield), suncrest: colourView(FT.MaleArt?.palettes?.suncrest) },
      janny: { head: colourView(FT.NewGirlArt?.palette) } };
  }
  // New palette object identities so every identity-keyed renderer cache (inks, male palettes, colour tables) misses,
  // then drop the cached character cels.
  function lookChanged() {
    const A = FT.CanaryArt;
    if (A?.UNIFORMS) for (let i = 0; i < A.UNIFORMS.length; i++) A.UNIFORMS[i] = { ...A.UNIFORMS[i] };
    FT.CharReforged?.clearCache?.();
  }
  function root(head) {
    if (head === "look") return lookView();
    if (head === "physics") return FT.PHYS;
    if (head === "effects") { const V = FT.VFXTuning; if (!V) return null; const o = {}; for (const k of Object.keys(V)) if (k !== "EVENTS") o[k] = V[k]; return o; }
    if (head === "material") return FT.STRENGTH;
    if (head === "breakable") return FT.BREAK_STR;
    if (head === "fighters") return FT.fighters;
    if (head === "anim") { const C = FT.CanaryAnim; return { lib: C?.POSE_LIBRARY, harrisonRun: C?.WOOD_PROFILES, harrison: C?.HARRISON_KEYS, canary: C?.CANARY_KEYS, attack: C?.ATTACK_KEYS, harrisonTime: C?.HARRISON_TIMING, recovery: C?.RECOVERY_KEYS, canaryEase: C?.CANARY_EASE, actionExtra: C?.ACTION_EXTRA, actionOriginal: C?.ACTION_ORIGINAL, canaryExtra: C?.CANARY_EXTRA, canaryOriginal: C?.CANARY_ORIGINAL, canaryTime: C?.CANARY_TIMES, attackTime: C?.ATTACK_TIMES }; }
    if (head === "vfx") return FT.Supernatural?.lensTuning;
    if (head === "sound") return FT.SoundTuning;
    if (head === "audiomix") return FT.AudioMix;
    if (head === "script") return FT.Script?.RULES;
    if (head === "props") return propView();
    if (head === "doors") return FT.DOOR;
    if (head === "climb") return FT.CLIMB;
    if (head === "plat" || head === "solid") { const S = FT.CampusSet, k = head === "plat" ? "plats" : "solids"; return S ? { match: S.match?.[k], hub: S.hub?.[k] } : { match: FT.campus?.[k] }; }
    if (head === "place") { const S = FT.CampusSet; return S ? { match: S.match?.props, hub: S.hub?.props } : { match: FT.campus?.props }; }
    return null;
  }
  // Returns [{obj,key}] leaf slots for a path (several for "*"); null if the path does not exist.
  function slots(path, create) {
    const parts = String(path).split("."), head = parts.shift();
    if (head === "place" && (parts.length !== 3 || !/^([xy]|off)$/.test(parts[2]))) return null;   // only positions / removal
    if ((head === "plat" || head === "solid") && (parts.length !== 3 || !/^[xy][01]$/.test(parts[2]))) return null;   // geometry only
    if (parts.some(k => ["__proto__", "constructor", "prototype"].includes(k))) return null;
    if (head === "script" && (parts.length !== 2 || !FT.Script?.ensure(parts[0]) || !(parts[1] in FT.Script.RULE_DEFAULTS))) return null;
    if (head === "anim" && parts[0] === "canaryExtra" && !FT.CanaryAnim?.ensureCanaryExtra(parts[1], parts[2])) return null;
    if (head === "anim" && parts[0] === "actionExtra" && !FT.CanaryAnim?.ensureActionExtra(parts[1], parts[2], parts[3])) return null;
    if (head === "anim" && parts[0] === "actionOriginal" && !FT.CanaryAnim?.ensureActionOriginal(parts[1], parts[2], parts[3])) return null;
    let level = [root(head)];
    if (!level[0]) return null;
    for (let i = 0; i < parts.length; i++) {
      const k = parts[i], last = i === parts.length - 1, next = [];
      for (const o of level) {
        if (o == null || typeof o !== "object") return null;
        if (k === "*") { if (!Array.isArray(o)) return null; for (let j = 0; j < o.length; j++) next.push(last ? { obj: o, key: j } : o[j]); continue; }
        if (last && head === "place" && k === "off" && !(k in o) && !Array.isArray(o)) o.off = 0;
        if (last) { if (!(k in o) && !(create && head === "sound")) return null; next.push({ obj: o, key: Array.isArray(o) ? Number(k) : k }); continue; }
        if (!(k in o) && create && head === "sound") o[k] = {};
        next.push(o[k]);
      }
      level = next;
    }
    return level.length ? level : null;
  }
  const head0 = p => String(p).split(".", 1)[0];
  const soundDefault = path => /\.pitch$|\.gain$|\.vary$/.test(path) ? 1 : undefined;
  // ---- objects added in the editor: extra entries appended to a layout's props list, marked `added`. They have no
  // code default (original = undefined); reset hides them (`gone`) instead of splicing so indices never shift.
  const NEW = /^place\.(\w+)\.new\.(\w+)\.(\w+)\.(\w+)\.([xy])$/;
  const added = new Set();
  // ---- per-door overrides (d.rules on the layout's door entry); original = undefined = "use the shared value".
  const DOOR1 = /^door\.(\w+)\.(\d+)\.(\w+)$/;
  const LAD1 = /^ladder\.(\w+)\.(\d+)\.(speed|reach|jumpUp|jumpSide)$/;
  function climbList(set) { const S = FT.CampusSet, D = S ? S[set] : set === "match" ? FT.campus : null; return D && D.ladders ? D.ladders.concat((D.anchors || []).filter(a => a.kind === "rope")) : null; }
  function ladderEntry(path) { const m = LAD1.exec(path); if (!m) return null; const l = climbList(m[1])?.[+m[2]]; return l ? { d: l, field: m[3] } : null; }
  function doorEntry(path) {
    const m = DOOR1.exec(path); if (!m) return null;
    const [, set, id, field] = m, S = FT.CampusSet, list = S ? S[set]?.doors : set === "match" ? FT.campus?.doors : null;
    const d = Array.isArray(list) && list.find(q => q.id === +id);
    return d && FT.DOOR && (field in FT.DOOR || field === "locked") ? { d, field } : null;
  }
  function newEntry(path, create) {
    const m = NEW.exec(path); if (!m) return null;
    const [, set, kind, variant, n, field] = m, L = root("place")?.[set];
    if (!Array.isArray(L) || !FT.KINDS?.[kind] || ["debris", "led", "stickyNote"].includes(kind)) return null;
    const key = kind + "." + variant + "." + n;
    let e = L.find(q => q.added === key);
    if (!e && create) { e = { kind, x: 0, y: 0, variant: variant === "none" ? "" : variant, added: key, gone: true }; L.push(e); }
    return { e, field, set };
  }
  function setNew(path, v) {
    const r = newEntry(path, true); if (!r) return false;
    const { e, field, set } = r, TOTAL = FT.CampusSet?.match?.TOTAL || FT.campus?.TOTAL;
    e[field] = v; e.gone = false; added.add(path);
    if (field === "x") e.school = set === "match" && TOTAL ? (v < TOTAL / 2 ? 0 : 1) : 0;
    return true;
  }
  function capture(path, s) {
    if (base.has(path)) return;
    base.set(path, s.map(({ obj, key }) => obj[key] !== undefined ? obj[key] : soundDefault(path)));
  }
  function get(path) {
    if (NEW.test(path)) { const r = newEntry(path); return r?.e && !r.e.gone ? r.e[r.field] : undefined; }
    if (DOOR1.test(path) || LAD1.test(path)) { const r = DOOR1.test(path) ? doorEntry(path) : ladderEntry(path); return r?.d.rules?.[r.field]; }
    const s = slots(path, path.startsWith("sound.")); if (!s) return undefined;
    const v = s[0].obj[s[0].key];
    return v === undefined ? soundDefault(path) : v;
  }
  function original(path) {
    if (NEW.test(path) || DOOR1.test(path) || LAD1.test(path)) return undefined;
    if (base.has(path)) return base.get(path)[0];
    return get(path);
  }
  function set(path, value) {
    const v = Number(value);
    if (!Number.isFinite(v)) return false;
    if (NEW.test(path)) return setNew(path, v);
    if (DOOR1.test(path) || LAD1.test(path)) { const r = DOOR1.test(path) ? doorEntry(path) : ladderEntry(path); if (!r) return false; (r.d.rules = r.d.rules || {})[r.field] = v; added.add(path); return true; }
    const s = slots(path, path.startsWith("sound.")); if (!s) return false;
    capture(path, s);
    const b = base.get(path);
    if (/^anim\.((canary|attack)(Time|Ease|Extra|Original)?|lib)\./.test(path)) FT.CanaryAnim?.flushPoseCaches?.();   // cached attack frames
    if (head0(path) === "look") { s[0].obj[s[0].key] = v; lookChanged(); return true; }
    if (head0(path) === "audiomix") { s[0].obj[s[0].key] = v; FT.Audio?.mix?.(); return true; }
    if (s.length === 1) { s[0].obj[s[0].key] = v; return true; }
    const delta = v - b[0];                 // "*": keep each pulse's own difference from the first pulse
    s.forEach(({ obj, key }, i) => { obj[key] = Number.isInteger(b[i]) && Number.isInteger(v) ? b[i] + delta : +(b[i] + delta).toFixed(4); });
    return true;
  }
  function reset(path) {
    if (NEW.test(path)) { const r = newEntry(path); if (r?.e) r.e.gone = true; added.delete(path); return; }
    if (DOOR1.test(path) || LAD1.test(path)) { const r = DOOR1.test(path) ? doorEntry(path) : ladderEntry(path); if (r?.d.rules) delete r.d.rules[r.field]; added.delete(path); return; }
    if (!base.has(path)) return;
    const s = slots(path, path.startsWith("sound.")), b = base.get(path);
    if (s) s.forEach(({ obj, key }, i) => { obj[key] = b[i]; });
    if (head0(path) === "look") lookChanged();
    if (head0(path) === "audiomix") FT.Audio?.mix?.();
    if (/^anim\.((canary|attack)(Time|Ease|Extra|Original)?|lib)\./.test(path)) FT.CanaryAnim?.flushPoseCaches?.();
  }
  // Move neighbouring keys out of the way first. A whole-track restore can move two
  // keys past their old positions while still preserving their final order.
  function orderPaths(paths, target) {
    const ordered = Array.from(paths), timings = [];
    for (const p of ordered) if (p.startsWith("anim.canaryTime.")) {
      const index = Number(p.split(".").at(-1));
      const value = target(p) ?? original(p);
      timings.push({p, order:value > get(p) ? -index-1 : index});
    }
    timings.sort((a,b) => a.order-b.order);
    let next = 0;
    return ordered.map(p => p.startsWith("anim.canaryTime.") ? timings[next++].p : p);
  }
  // Apply a {path:value} table; unknown paths are reported, never thrown.
  function apply(values) {
    const missing = [];
    for (const p of orderPaths(Object.keys(values || {}), p => values[p])) if (!set(p, values[p])) missing.push(p);
    if (missing.length && g.console) console.warn("[tuning] unknown or invalid paths ignored:", missing);
    return missing;
  }
  FT.Tuning = { orderPaths, PROP_FIELDS, get, set, reset, original, apply, exists: p => LAD1.test(p) ? !!ladderEntry(p) : DOOR1.test(p) ? !!doorEntry(p) : NEW.test(p) ? !!newEntry(p) : !!slots(p, p.startsWith("sound.")), changedPaths: () => [...base.keys(), ...added] };
  // Saved project values. Applied once all game modules exist (this script loads after them).
  if (FT.TUNING && FT.TUNING.values) FT.Tuning.applied = apply(FT.TUNING.values);
})(typeof window !== "undefined" ? window : globalThis);
