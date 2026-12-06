/* FightTab Creator Engine: Quick Edit Mode (editor-only; loaded with ?creator=1 via CREATOR_ENGINE.bat).
   Play -> notice -> inspect -> experiment -> compare (A/B) -> save, inside the running game.
   - Experiments are live but temporary (amber). Save writes docs/data/tuning.js through the local creator server.
   - A = saved project values, B = saved + your experiments. Toggle with F8 while playing.
   - Undo/redo, per-value reset (to saved or to code default), tags (manual / protected / intentional ...),
     named variants ("keep this"), version history and crash recovery (browser autosave of unsaved experiments).
   Uses the real game simulation and renderer; it only changes the same values the game reads. */
(function (g) {
  const FT = g.FT, Game = FT.Game, R = FT.CreatorRegistry, T = FT.Tuning;
  if (!FT || !Game || !R || !T) { console.warn("[creator] missing game modules"); return; }
  const AUTOSAVE = "fighttab.creator.experiments.v1";
  const clone = o => JSON.parse(JSON.stringify(o));
  const S = {
    saved: clone(FT.TUNING && FT.TUNING.version === 1 ? FT.TUNING : { version: 1, values: {}, meta: {}, variants: {} }),
    exp: {}, view: "B", undo: [], redo: [], tab: "char", char: "dummy", move: null, sound: null, search: "", pmove: null, recovery: false, pkey: 2, pchar: "dummy", agroup: null, aname: null, aclip: null, lchar: "dummy", geoShow: true, tkind: "desk", tspeed: 14, vfxe: null, okind: null, sel: null, mirror: true,
    open: true, unlocked: new Set(), metaDirty: false, server: null, lastMove: "", note: "", width: 400
  };
  for (const k of ["values", "meta", "variants"]) S.saved[k] = S.saved[k] || {};
  try { const w = Number(localStorage.getItem("fighttab.creator.width")); if (w >= 300 && w <= 900) S.width = w; } catch (_) {}

  // ------------------------------------------------------------ values
  // null in S.exp = "remove this saved value" (used for deleting an added object that is already saved).
  const near = (a, b) => a === b || (a == null && b == null) || (typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 1e-9);
  const def = p => T.original(p);
  const savedVal = p => (p in S.saved.values ? S.saved.values[p] : def(p));
  // null in experiments = "remove the saved value": the code default applies.
  const liveTarget = p => { const v = S.view === "B" && p in S.exp ? S.exp[p] : savedVal(p); return v === null ? def(p) : v; };
  function applyPath(p) {
    const dm = /^door\.(\w+)\.(\d+)\.hp$/.exec(p), dd = dm && dm[1] === campusSet() ? doorOf(dm[1], dm[2]) : null, oldDoor = dd ? FT.doorRule(dd, "hp") : 0;
    const old = p.startsWith("props.") || p === "doors.hp" ? T.get(p) : undefined, v = liveTarget(p);
    if (near(v, def(p))) T.reset(p); else T.set(p, v);
    const w = Game.world;
    // Undamaged doors in the match take the new strength at once (doors using the shared value, or this one door).
    if (old !== undefined && p === "doors.hp") { for (const d of FT.campus?.doors || []) { const st = w?.doors?.[d.id]; if (st && d.rules?.hp === undefined && st.hp === old) st.hp = T.get(p); } for (const st of w?.backgroundDoors || []) if (st.hp === old) st.hp = T.get(p); }
    else if (dd) { const st = w?.doors?.[dd.id]; if (st && st.hp === oldDoor) st.hp = FT.doorRule(dd, "hp"); }
    else if (old !== undefined) syncProps(p, old);
    if (p.startsWith("place.")) syncPlace(p);
    if (GEO.test(p)) syncGeo(p);
    if (/^(door|ladder)\./.test(p)) queueOwnLists();
    if (/^anim\.\w+Time\./.test(p) || /\.(?:canaryExtra|actionExtra)\..*\.fraction$/.test(p)) queueTiming();
    if (/^anim\.(?:canary|action)(?:Extra|Original)\..*\.enabled$/.test(p)) queueStructure();
  }
  // ---- object placement (place.<set>.<i>.<x|y>): the layout spot a placed object starts each match at.
  const campusSet = () => FT.CampusSet?.current || "match";
  const layout = set => (FT.CampusSet ? FT.CampusSet[set]?.props : FT.campus?.props) || [];
  // Level objects: place.<set>.<i>.<x|y|off>. Objects added in the editor: place.<set>.new.<kind>.<variant>.<n>.<x|y>.
  function placePath(set, i, a) { const e = layout(set)[i]; return "place." + set + "." + (e?.added ? "new." + e.added : i) + "." + a; }
  const TOTALX = () => FT.CampusSet?.match?.TOTAL || FT.campus?.TOTAL;
  function entryOf(p) {
    const q = p.split("."), set = q[1], L = layout(set);
    if (q[2] === "new") { const key = q.slice(3, 6).join("."), i = L.findIndex(e => e.added === key); return i < 0 ? null : { set, i, e: L[i] }; }
    return L[+q[2]] ? { set, i: +q[2], e: L[+q[2]] } : null;
  }
  const isLive = e => e && !e.off && !e.gone;
  function putProp(o, x, y) {
    const w = Game.world; o.x = x; o.y = y; o.vx = o.vy = o.av = 0; o.grounded = false; o.ground = null;
    if (w) o.room = w.roomAt(x, y - o.h / 2);
    delete o.tx; delete o.ty;
  }
  // Brings the world in line with layout entry i (if this layout is the one being played): moves the object to its
  // spot, removes it if the entry is deleted, or creates it if it came back (undo) or was added.
  function syncPlace(p) {
    const r = entryOf(p), w = Game.world; if (!r || r.set !== campusSet() || !w) return;
    const { i, e } = r, o = w.props.find(q => q.home === i);
    if (!isLive(e)) { if (o) removeWorldProp(o); return; }
    if (!o) w.addProp(e.kind, e.x, e.y, { variant: e.variant, home: i, ...(e.kind === "courtyardtable" ? { school: e.school } : {}) });
    else if (!o.carrier) putProp(o, e.x, e.y);
  }
  function removeWorldProp(o) {
    const w = Game.world, k = w.props.indexOf(o); if (k < 0) return;
    if (o.carrier) { const f = w.fighters.find(f => f.id === o.carrier); if (f) { f.carry = null; f.held = 0; } }
    w.props.splice(k, 1);
    for (const b of [...w.props, ...w.fighters]) { if (b.ground === o) { b.ground = null; b.grounded = false; } if (b.riding === o.id) b.riding = 0; }
    if (S.sel?.type === "prop" && S.sel.id === o.id) { S.sel = null; selBar(); }
  }
  // Match campus: Suncrest is an exact mirror of Northfield (x -> TOTAL - x). Twin = same object on the other side,
  // found from the code-default layout so it survives edits.
  function twinOf(set, i) {
    if (set !== "match") return -1;
    const arr = layout(set), e = arr[i], TOTAL = TOTALX();
    if (e?.added) { const [k, v, n] = e.added.split("."), t = k + "." + v + "." + (n.endsWith("m") ? n.slice(0, -1) : n + "m"); return arr.findIndex(q => q.added === t && !q.gone); }
    if (!e || !TOTAL || e.school === undefined) return -1;
    const ox = j => T.original(placePath(set, j, "x")), oy = j => T.original(placePath(set, j, "y"));
    return arr.findIndex((q, j) => j !== i && q.kind === e.kind && (q.variant || "") === (e.variant || "") && q.school !== e.school && Math.abs(ox(j) - (TOTAL - ox(i))) < 1 && Math.abs(oy(j) - oy(i)) < 1e-6);
  }
  // Objects copy their table row when created (sim.js addProp); bring the ones already in the world up to date.
  const PROP_KEY = { mass: "mass", hp: "hp", bounce: "rest", friction: "fric" };
  function syncProps(p, old) {
    const [, kind, field] = p.split("."), now = T.get(p), key = PROP_KEY[field];
    for (const w of [Game.world]) for (const o of w?.props || []) if (o.kind === kind && key) { if (field !== "hp" || o.hp === old) o[key] = now; }
  }
  function applyAll() { const paths = new Set([...Object.keys(S.exp), ...Object.keys(S.saved.values), ...T.changedPaths()]); for (const p of T.orderPaths(paths, liveTarget)) applyPath(p); }
  const tagOf = p => S.saved.meta[p]?.tag || "";
  const directLock = p => tagOf(p) === "protected" && !S.unlocked.has(p);
  // Disabling a slot would also hide its protected pose, so structural toggles honour descendant locks.
  function originalActionLock(p,q){
    if(!p.startsWith("anim.actionOriginal."))return false;
    const [,,ch,id,key]=p.split("."),m=FT.fighters[ch]?.moves?.[id],C=FT.CanaryAnim;
    if(!m)return false;
    if(ch==="dummy"&&m.kinetic){const st=C.harrisonStyle(id,m),type=m.kinetic==="barrage"?"barrage":"single",timing={0:"load",1:"chamber",4:"recovery"}[key];return q.startsWith(`anim.harrison.${st.family}.${st.style}.${key}.`)||!!timing&&q===`anim.harrisonTime.${st.family}.${st.style}.${type}.${timing}`;}
    const spec=C.attackSpecName(id,m);return q.startsWith(`anim.attack.${spec}.${key}.`)||q===`anim.attackTime.${spec}.${key}`;
  }
  const locked = p => directLock(p) || (/^anim\.(?:canary|action)(?:Extra|Original)\..*\.enabled$/.test(p) && Object.keys(S.saved.meta).some(q=>{
    const pre=p.slice(0,-7);return directLock(q)&&(q.startsWith(pre)||originalActionLock(p,q)||p.startsWith("anim.canaryOriginal.")&&["canary","canaryTime","canaryEase"].some(kind=>q===pre.replace("canaryOriginal",kind).slice(0,-1)||q.startsWith(pre.replace("canaryOriginal",kind))));
  }));
  // v = null removes the value (used for per-door values: back to the shared rule). Linked paths (the mirrored door on
  // the other school) change in the same undo step.
  function setExp(p, v, record = true, mirror = true) {
    if (v !== null) { v = Number(v); if (!Number.isFinite(v)) return; }
    if (record && mirror && GEO.test(p)) return setGeo(p, v);
    if (locked(p)) return;
    if (v !== null && p.startsWith("vfx.")) {
      const field = R.lensGroups(p.split(".")[1])[0].items.find(item => item.path === p);
      if (field) v = Math.max(field.min, Math.min(field.max, v));
    }
    // Key times are kept in order by the game (canary-anim.js clamps them): record the value it actually uses.
    if (v !== null && p.startsWith("anim.canaryEase.")) v = Math.max(.25, Math.min(4, v));
    if (v !== null && /^anim\.(?:canary|action)Original\./.test(p)) v=v>=.5?1:0;
    if (v !== null && /^anim\.(?:canary|action)Extra\./.test(p)) {
      if(p.endsWith(".enabled"))v=v>=.5?1:0;
      if(p.endsWith(".fraction")){const min=p.startsWith("anim.actionExtra.") ? .01 : .1;v=Math.max(min,Math.min(1-min,v));}
      if(p.endsWith(".bias"))v=Math.max(.25,Math.min(4,v));
    }
    if (v !== null && /^anim\.(canary|attack)Time\./.test(p) && T.exists(p)) { const old = T.get(p); T.set(p, v); v = T.get(p); T.set(p, old); }
    if (v !== null && /^anim\.harrisonTime\./.test(p)) { const it = items.get(p); if (it) v = Math.max(it.min, Math.min(it.max, v)); }   // load stays before chamber
    const batch = [];
    for (const q of [p, ...(mirror ? linked(p) : [])].filter(q => !locked(q))) {
      const before = q in S.exp ? S.exp[q] : undefined;
      const after = v === null ? (q in S.saved.values ? null : undefined) : near(v, savedVal(q)) ? undefined : v;
      if (after === undefined) delete S.exp[q]; else S.exp[q] = after;
      if (!(near(before, after) && (before === undefined) === (after === undefined))) batch.push({ p: q, before, after });
      applyPath(q); refreshRow(q);
    }
    if (record && batch.length) { S.undo.push(batch.length === 1 ? batch[0] : { batch }); if (S.undo.length > 300) S.undo.shift(); S.redo = []; }
    autosave(); refreshHeader(); if (H.snap && /^anim\.(harrison|canary|attack|action)/.test(p)) holdInfo();
  }
  // ---- per-door values: door.<set>.<id>.<field>
  const DOOR1 = /^door\.(\w+)\.(\d+)\.(\w+)$/;
  function doorOf(set, id) { const L = FT.CampusSet ? FT.CampusSet[set]?.doors : FT.campus?.doors; return L?.find(d => d.id === +id); }
  function twinDoor(d) {
    const T0 = TOTALX(); if (!d || campusSet() !== "match" || d.school === undefined || !T0) return null;
    return FT.campus.doors.find(q => q !== d && q.label === d.label && q.school !== d.school && q.y1 === d.y1 && Math.abs((q.x0 + q.x1) / 2 - (T0 - (d.x0 + d.x1) / 2)) < 1) || null;
  }
  // ---- per-ladder / per-rope values: ladder.<set>.<i>.<field> (i = index in the world's climb list)
  const LAD1 = /^ladder\.(\w+)\.(\d+)\.(\w+)$/;
  const climbsNow = () => Game.world?.climbs || [];
  const ladderRules = l => (l && (l.rules || l.src?.rules)) || {};
  function twinLadder(i) {
    const L = climbsNow(), l = L[i], T0 = TOTALX(); if (!l || campusSet() !== "match" || !T0) return -1;
    const cx = (l.x0 + l.x1) / 2;
    return L.findIndex((q, j) => j !== +i && q.kind === l.kind && q.y1 === l.y1 && Math.abs((q.x0 + q.x1) / 2 - (T0 - cx)) < 1);
  }
  function linked(p) {
    if (!S.mirror) return [];
    const m = DOOR1.exec(p); if (m && m[1] === "match") { const t = twinDoor(doorOf(m[1], m[2])); return t ? ["door.match." + t.id + "." + m[3]] : []; }
    const l = LAD1.exec(p); if (l && l[1] === "match") { const j = twinLadder(+l[2]); return j >= 0 ? ["ladder.match." + j + "." + l[3]] : []; }
    return [];
  }
  function undoRedo(from, to) {
    const e = from.at(-1); if (!e) return;
    const list = e.batch || [e];
    if (list.some(x => locked(x.p))) { flash("Unlock the protected value before undoing or redoing this edit."); return; }
    from.pop(); to.push(e);
    for (const x of list) { const v = from === S.undo ? x.before : x.after; if (v === undefined) delete S.exp[x.p]; else S.exp[x.p] = v; }
    for (const p of T.orderPaths(list.map(x => x.p), liveTarget)) { applyPath(p); refreshRow(p); }
    autosave(); refreshHeader(); if (H.snap) holdInfo(); if (list.some(x => x.p.startsWith("place."))) refreshPlace(); flash((from === S.undo ? "Undo: " : "Redo: ") + label(list[0].p) + (list.length > 1 ? " (+" + (list.length - 1) + ")" : ""));
  }
  function autosave() { try { if (Object.keys(S.exp).length) localStorage.setItem(AUTOSAVE, JSON.stringify({ exp: S.exp, at: Date.now() })); else localStorage.removeItem(AUTOSAVE); } catch (_) {} }
  function finalValues(exp = S.exp) {
    const out = {};
    for (const p of new Set([...Object.keys(S.saved.values), ...Object.keys(exp)])) { const v = p in exp ? exp[p] : S.saved.values[p]; if (v !== null && !near(v, def(p))) out[p] = v; }
    return out;
  }
  const dirty = () => Object.keys(S.exp).length > 0 || S.metaDirty;

  // ------------------------------------------------------------ persistence
  function fileText(t) {
    return "/* FightTab project tuning: canonical values edited by the Creator Engine (Quick Edit) and by AI agents.\n   Format and rules: CREATOR_ENGINE.md and CREATOR_FOR_AGENTS.md. Values marked protected in meta must not be changed\n   without the owner's permission. */\nwindow.FT=window.FT||{};FT.TUNING=\n" + JSON.stringify(t, null, 1) + ";\n";
  }
  async function api(path, opt) {
    const r = await fetch("/_fighttab/creator/" + path, Object.assign({ headers: { "Content-Type": "application/json" } }, opt));
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(d.error || ("HTTP " + r.status)), {status:r.status}); return d;
  }
  async function checkServer() { try { await api("status"); S.server = true; } catch (_) { S.server = false; } refreshHeader(); }
  let diskBase = clone(FT.TUNING || S.saved), saving = false;
  function projectSnapshot() {
    const t = { version: 1, values: finalValues(), meta: clone(S.saved.meta), variants: clone(S.saved.variants) };
    for (const p of Object.keys(t.meta)) if (!t.meta[p] || (!t.meta[p].tag && !t.meta[p].note)) delete t.meta[p];
    // Protected values record the value they protect ("lock"). Only the owner, through Unlock in this editor, moves it;
    // tests/creator-tuning.test.cjs fails if values and lock disagree (e.g. an automated edit).
    for (const [p, m] of Object.entries(t.meta)) if (m.tag === "protected") {
      if (!(p in t.values) && def(p) !== undefined) t.values[p] = def(p);
      if (m.lock === undefined || S.unlocked.has(p)) m.lock = t.values[p];
    } else if (m.lock !== undefined) delete m.lock;
    return t;
  }
  async function save() {
    if (saving) return;
    const t = projectSnapshot();
    saving = true;
    try {
      await api("tuning", { method:"POST", body:JSON.stringify({tuning:t,base:diskBase}) });
      // Preserve edits made while the local write was in flight.
      const current = projectSnapshot();
      diskBase = t;
      S.saved = {...current, values:t.values};
      S.exp = {};
      for (const p of new Set([...Object.keys(current.values), ...Object.keys(t.values)])) {
        if (current.values[p] !== t.values[p]) S.exp[p] = current.values[p] ?? null;
      }
      S.undo = []; S.redo = [];
      S.metaDirty = JSON.stringify(current.meta) !== JSON.stringify(t.meta) || JSON.stringify(current.variants) !== JSON.stringify(t.variants);
      autosave(); applyAll(); render(); flash("Saved to docs/data/tuning.js");
    } catch (e) {
      if (e.status === 409) { flash(e.message, 8000); return; }
      S.server = false; refreshHeader();
      flash("Could not save to the project (" + e.message + "). Use Download and put the file in docs/data/.", 6000);
      offerDownload(t);
    } finally { saving = false; }
  }
  function offerDownload(t) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([fileText(t || { version: 1, values: finalValues(), meta: S.saved.meta, variants: S.saved.variants })], { type: "text/javascript" }));
    a.download = "tuning.js"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function discard() { if (!Object.keys(S.exp).length) return; const n = Object.keys(S.exp).length; for (const p of Object.keys(S.exp)) { S.undo.push({ p, before: S.exp[p], after: undefined }); delete S.exp[p]; applyPath(p); } autosave(); render(); flash("Discarded " + n + " experiment" + (n > 1 ? "s" : "") + " (Ctrl+Z brings them back)"); }
  // Turn a complete {path:value} table into experiments relative to the saved project.
  function loadAsExperiment(values, what) {
    const target = values || {}, batch = [];
    S.view = "B";
    const paths = new Set([...Object.keys(target), ...Object.keys(S.saved.values), ...Object.keys(S.exp)]);
    applyAll();
    for (const p of T.orderPaths(paths, p => target[p])) {
      if (!T.exists(p)) continue;
      const before = S.exp[p];
      setExp(p, p in target ? target[p] : null, false, false);
      const after = S.exp[p];
      if (before !== after) batch.push({p, before, after});
    }
    if (batch.length) { S.undo.push({batch}); S.redo = []; }
    applyAll(); render(); flash("Loaded " + what + " as an experiment (not saved yet). F8 compares with the saved version.");
  }
  function keepVariant() {
    const name = (g.prompt("Name this variant (it keeps the current values, saved and experimental):", "variant " + (Object.keys(S.saved.variants).length + 1)) || "").trim().slice(0, 60);
    if (!name) return;
    S.saved.variants[name] = { values: finalValues(), note: "", at: new Date().toISOString() }; S.metaDirty = true;
    render(); flash("Variant “" + name + "” kept. Save to write it to the project.");
  }

  // ------------------------------------------------------------ helpers
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hexOf = v => v == null || !Number.isFinite(+v) ? "–" : "#" + Math.max(0, Math.min(0xffffff, Math.round(v))).toString(16).padStart(6, "0");
  const fmt = v => v == null ? "–" : Math.abs(v) >= 100 || Number.isInteger(v) ? String(+(+v).toFixed(2)) : String(+(+v).toFixed(3));
  const items = new Map();   // path -> registry item currently shown
  function label(p) {
    const it = items.get(p); if (it) return it.name;
    const dm = DOOR1.exec(p); if (dm) { const d = doorOf(dm[1], dm[2]); return (d ? d.label + " door #" + d.id : "door " + dm[2]) + " · " + dm[3]; }
    const lm = LAD1.exec(p); if (lm) { const l = lm[1] === campusSet() ? climbsNow()[+lm[2]] : null; return (l ? (LADDER_NAMES[l.kind] || "Ladder") + " at x " + Math.round((l.x0 + l.x1) / 2) : "ladder " + lm[2]) + " · " + lm[3]; }
    if (p.startsWith("place.")) {
      const r = entryOf(p), a = p.split(".").pop(); if (!r) return p;
      return R.propName(r.e.kind) + (r.e.added ? " (added " + r.e.added.split(".")[2] + ")" : " #" + r.i) + (a === "off" ? " removed" : " position " + a);
    }
    return p;
  }
  let flashT = 0;
  function flash(msg, ms = 2600) { const el = $(".ce-flash"); if (!el) return; el.textContent = msg; el.hidden = false; clearTimeout(flashT); flashT = setTimeout(() => { el.hidden = true; }, ms); }
  const $ = s => dock.querySelector(s);
  const me = () => Game.world?.fighters?.find(f => f.seat === 0) || Game.world?.fighters?.[0];

  // ------------------------------------------------------------ DOM
  const dock = document.createElement("div"); dock.id = "ce-dock";
  const badge = document.createElement("div"); badge.id = "ce-ab"; badge.hidden = true;
  const opener = document.createElement("button"); opener.id = "ce-open"; opener.textContent = "✎ Creator (F2)"; opener.hidden = true;
  document.body.append(dock, badge, opener);
  dock.innerHTML = `
    <div class="ce-grip" title="Drag to resize"></div>
    <div class="ce-head"><b>FightTab Creator</b><span class="ce-mode"></span><button data-a="hide" title="Hide (F2)">✕</button></div>
    <div class="ce-bar">
      <button data-a="pause" title="Pause / resume the game (F6)">⏸ Pause</button>
      <button data-a="step" title="Advance one frame while paused (F7)">⏭ Frame</button>
      <select data-a="speed" title="Game speed"><option value="1">Speed 1×</option><option value="0.5">½×</option><option value="0.25">¼×</option><option value="0.1">0.1×</option></select>
      <button data-a="restart" title="Reset fighters and room (practice)">↺ Reset</button>
      <label title="Show hitboxes (practice)"><input type="checkbox" data-a="hitboxes"> Hitboxes</label>
      <button data-a="practice" title="Start Harrison practice">Practice</button>
    </div>
    <div class="ce-save">
      <button data-a="ab" class="ce-abbtn" title="Compare saved (A) and your experiment (B) while playing (F8)">B</button>
      <span class="ce-count"></span>
      <button data-a="save" title="Write to docs/data/tuning.js (Ctrl+S)">Save</button>
      <button data-a="discard" title="Throw away unsaved experiments">Discard</button>
      <button data-a="undo" title="Undo (Ctrl+Z)">↶</button><button data-a="redo" title="Redo (Ctrl+Y)">↷</button>
      <button data-a="variant" title="Keep the current values as a named variant">★ Keep</button>
    </div>
    <div class="ce-tabs">
      <button data-tab="char">Character</button><button data-tab="moves">Attacks</button><button data-tab="poses">Poses</button><button data-tab="actions">Actions</button><button data-tab="look">Look</button><button data-tab="run">Sprint look</button>
      <button data-tab="world">World</button><button data-tab="objects">Objects</button><button data-tab="physics">Physics</button><button data-tab="level">Doors & ladders</button><button data-tab="sounds">Audio Workshop</button><button data-tab="vfx">VFX Workshop</button><button data-tab="rules">Rules</button><button data-tab="abilities">Abilities</button><button data-tab="assets">Assets</button><button data-tab="changes">Changes</button><button data-tab="versions">Versions</button><button data-tab="help">?</button>
    </div>
    <div class="ce-selbar" hidden></div>
    <div class="ce-find"><input type="search" placeholder="Search properties (e.g. jump, damage, lean)"></div>
    <div class="ce-body"></div>
    <div class="ce-flash" hidden></div>`;
  dock.style.width = S.width + "px";

  function header() {
    const n = Object.keys(S.exp).length;
    return { n, txt: n ? n + " unsaved experiment" + (n > 1 ? "s" : "") + (S.metaDirty ? " + tags/variants" : "") : S.metaDirty ? "tags/variants not saved" : "All saved" };
  }
  function refreshHeader() {
    const h = header();
    $(".ce-count").textContent = h.txt; $(".ce-count").className = "ce-count" + (dirty() ? " ce-dirty" : "");
    $(".ce-mode").textContent = S.server === false ? " · save via Download (no creator server)" : S.server ? " · project saving on" : "";
    const ab = $(".ce-abbtn"); ab.textContent = S.view === "B" ? "B: experiment" : "A: saved"; ab.className = "ce-abbtn ce-" + S.view;
    badge.hidden = !Object.keys(S.exp).length; badge.textContent = S.view === "B" ? "B · experiment" : "A · saved"; badge.className = "ce-" + S.view;
    $('[data-a="pause"]').textContent = Game.paused ? "▶ Play" : "⏸ Pause";
    const hb = $('[data-a="hitboxes"]'); hb.checked = !!Game.practice?.hitboxes; hb.disabled = !Game.practice;
    $('[data-a="undo"]').disabled = !S.undo.length; $('[data-a="redo"]').disabled = !S.redo.length;
    for (const b of dock.querySelectorAll("[data-tab]")) b.classList.toggle("ce-on", b.dataset.tab === S.tab);
  }

  function row(it) {
    items.set(it.path, it);
    const tags = R.TAGS.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join("");
    return `<div class="ce-row" data-path="${esc(it.path)}">
      <div class="ce-l"><span class="ce-name">${esc(it.name)}</span><span class="ce-u">${esc(it.unit || "")}</span><button class="ce-i" data-a="info" title="What is this?">?</button></div>
      <div class="ce-c">${it.unit === "colour" ? `<input type="color"><input type="number" step="1" hidden>` : `<input type="range" min="${it.min}" max="${it.max}" step="${it.step}"><input type="number" step="${it.step}">`}
        <button data-a="rs" title="Back to the saved value">↺</button><button data-a="rd" title="Back to the code default">⌂</button>
        <select data-a="tag" title="Tag this value">${tags}</select><button data-a="unlock" class="ce-lock" title="Protected value: unlock to edit">🔒 Unlock</button></div>
      <div class="ce-m"></div>
      <div class="ce-help" hidden>${esc(it.help || "")}<br><code>${esc(it.path)}</code> · default comes from <code>${esc(source(it.path))}</code></div></div>`;
  }
  const SOURCES = [["anim.lib.", "docs/js/canary-anim.js POSE_LIBRARY (P, M, SP, cycles, vent)"], ["look.girl.", "docs/js/canary-art.js UNIFORMS / BODY / pigments"], ["look.harrison.", "docs/js/canary-art.js MaleArt.palettes"], ["look.janny.", "docs/js/new-girl-art.js NewGirlArt.palette"],
    ["plat.", "docs/js/campus.js / hub-world.js plats"], ["solid.", "docs/js/campus.js / hub-world.js solids"], ["physics.", "docs/js/sim.js PHYS"], ["material.", "docs/js/sim.js STRENGTH"], ["breakable.", "docs/js/sim.js BREAK_STR"],
    ["effects.", "docs/js/render.js FT.VFXTuning (presentation only)"], ["audiomix.", "docs/js/audio.js FT.AudioMix (presentation only)"], ["script.", "docs/js/script.js FT.Script rules (gameplay)"], ["sound.", "docs/js/audio.js playSample (FT.SoundTuning); files in docs/audio, sources in docs/audio/sources.json"]];
  const source = p => SOURCES.find(([k]) => p.startsWith(k))?.[1] || source0(p);
  const source0 = p => p.startsWith("anim.actionExtra.") ? "docs/js/canary-anim.js ACTION_EXTRA (per-move)" : p.startsWith("anim.actionOriginal.") ? "docs/js/canary-anim.js ACTION_ORIGINAL (per-move)" : p.startsWith("anim.canaryOriginal.") ? "docs/js/canary-anim.js CANARY_ORIGINAL" : p.startsWith("anim.recovery.") ? "docs/js/canary-anim.js RECOVERY_KEYS" : p.startsWith("anim.canaryExtra.") ? "docs/js/canary-anim.js CANARY_EXTRA" : p.startsWith("anim.canaryEase.") ? "docs/js/canary-anim.js CANARY_EASE" : p.startsWith("vfx.") ? "docs/js/supernatural.js lensTuning" : p.startsWith("fighters.") ? (p.includes(".moves.") ? "docs/js/moves.js (attack table)" : "docs/js/moves.js (FT.fighters profile)") : p.startsWith("props.") ? "docs/js/sim.js KINDS (object table)" : p.startsWith("anim.harrison.") ? "docs/js/canary-anim.js HARRISON_KEYS" : p.startsWith("anim.harrisonTime.") ? "docs/js/canary-anim.js HARRISON_TIMING" : p.startsWith("anim.canaryTime.") ? "docs/js/canary-anim.js bullyTracks key times (CANARY_TIMES)" : p.startsWith("anim.attackTime.") ? "docs/js/canary-anim.js A / PURSUIT key lengths (ATTACK_TIMES)" : p.startsWith("anim.canary.") ? "docs/js/canary-anim.js bullyTracks (CANARY_KEYS)" : p.startsWith("anim.attack.") ? "docs/js/canary-anim.js A / PURSUIT attack specs (ATTACK_KEYS)" : p.startsWith("anim.") ? "docs/js/canary-anim.js WOOD_PROFILES" : "docs/js/sample-bank.js / audio.js";
  function refreshRow(p) {
    const el = dock.querySelector(`.ce-row[data-path="${CSS.escape(p)}"]`); if (!el) return;
    const it = items.get(p), F = it?.unit === "colour" ? hexOf : fmt, inh = it && it.inherit !== undefined, inhV = inh ? (typeof it.inherit === "string" ? T.get(it.inherit) : it.inherit) : undefined;
    let v = p in S.exp ? S.exp[p] : savedVal(p); const d = def(p), sv = savedVal(p), exp = p in S.exp, isSaved = p in S.saved.values && !near(sv, d);
    const own = v != null; if (inh && !own) v = inhV;
    el.classList.toggle("ce-inh", inh && !own);
    const r = el.querySelector('input[type=range],input[type=color]'), n = el.querySelector('input[type=number]');
    if (document.activeElement !== n) n.value = fmt(v);
    if (document.activeElement !== r) r.value = r.type === "color" ? hexOf(v) : v;
    el.classList.toggle("ce-exp", exp); el.classList.toggle("ce-saved", isSaved && !exp);
    const lk = locked(p); el.classList.toggle("ce-locked", lk);
    for (const x of el.querySelectorAll('input,button[data-a="rs"],button[data-a="rd"]')) x.disabled = lk;
    el.querySelector('[data-a="unlock"]').hidden = !lk;
    el.querySelector('[data-a="tag"]').value = tagOf(p);
    el.querySelector(".ce-m").innerHTML = (inh ? (own ? `own value · shared <b>${F(inhV)}</b>` : `uses the shared value <b>${F(inhV)}</b>`) + (sv != null ? ` · saved <b>${F(sv)}</b>` : "") : `default <b>${F(d)}</b> · saved <b>${F(sv)}</b>`) + (exp ? ` · <span class="ce-x">experiment ${F(S.exp[p])}${S.view === "A" ? " (A/B showing saved)" : ""}</span>` : "") + (tagOf(p) ? ` · <i>${esc(R.TAGS.find(t => t[0] === tagOf(p))?.[1] || "")}</i>` : "");
    for (const [q, j] of items) if (j.inherit === p) refreshRow(q);   // rows that show this value as their shared value
  }
  function groupsHtml(groups) {
    const q = S.search.toLowerCase();
    let html = "";
    for (const gr of groups) {
      const its = gr.items.filter(it => !q || (it.name + " " + it.help + " " + it.path + " " + gr.group).toLowerCase().includes(q));
      if (!its.length) continue;
      html += `<details open class="ce-group"><summary>${esc(gr.group)}</summary>${gr.note ? `<p class="ce-note ce-gnote">${esc(gr.note)}</p>` : ""}${its.map(row).join("")}</details>`;
    }
    return html || `<p class="ce-empty">Nothing matches “${esc(S.search)}”.</p>`;
  }
  function render() {
    items.clear();
    const body = $(".ce-body"); let html = "";
    const chars = Object.keys(FT.fighters).filter(k => FT.fighters[k]?.moves);
    const charSel = `<label class="ce-pick">Fighter <select data-a="char">${chars.map(c => `<option value="${c}"${c === S.char ? " selected" : ""}>${esc(FT.fighters[c].name || c)}</option>`).join("")}</select></label>`;
    if (S.tab === "char") html = charSel + groupsHtml(R.charGroups(S.char));
    else if (S.tab === "moves") {
      if (S.move && FT.fighters[S.char]?.moves?.[S.move]) {
        const m = FT.fighters[S.char].moves[S.move];
        html = `<div class="ce-crumb"><button data-a="back">← All attacks</button> <b>${esc(S.move)} · ${esc(m.name)}</b> <button data-a="try" title="Make your fighter perform this attack now">▶ Try it</button></div>`
          + (m.hit.length > 1 ? `<p class="ce-note">${m.hit.length} hits/pulses. Damage, stun, knockback and hitbox changes move every pulse by the same amount.</p>` : "")
          + (m.bakedHit ? `<p class="ce-note">This attack's hitboxes come from its animation, so they are not editable here yet.</p>` : "")
          + groupsHtml(R.attackGroups(S.char, S.move));
      } else {
        const q = S.search.toLowerCase(), list = R.attackList(S.char).filter(a => !q || (a.id + " " + a.name).toLowerCase().includes(q));
        html = charSel + `<div class="ce-last">Last attack you used: <button data-a="last" ${S.lastMove ? "" : "disabled"}>${esc(S.lastMove || "none yet")}</button></div>`
          + `<div class="ce-list">${list.map(a => `<button data-move="${esc(a.id)}"${changedUnder("fighters." + S.char + ".moves." + a.id + ".") ? ' class="ce-chg"' : ""}><b>${esc(a.id)}</b> ${esc(a.name)}<small>${a.air ? "air " : ""}${a.pulses > 1 ? a.pulses + " pulses" : ""}</small></button>`).join("")}</div>`;
      }
    } else if (S.tab === "poses") html = posesHtml();
    else if (S.tab === "actions") html = actionsHtml();
    else if (S.tab === "look") html = lookHtml();
    else if (S.tab === "world") html = worldHtml();
    else if (S.tab === "physics") html = physicsHtml();
    else if (S.tab === "assets") html = assetsHtml();
    else if (S.tab === "objects") html = objectsHtml();
    else if (S.tab === "level") html = levelHtml();
    else if (S.tab === "run") html = `<p class="ce-note">Harrison's sprint is blended between four speed profiles. The everyday sprint (around 7-14 px/frame) uses the first two most.</p>` + groupsHtml(R.runProfiles());
    else if (S.tab === "vfx") html = vfxHtml();
    else if (S.tab === "rules") html = rulesHtml();
    else if (S.tab === "abilities") html = abilitiesHtml();
    else if (S.tab === "sounds") html = audioHtml();
    else if (S.tab === "changes") html = changesHtml();
    else if (S.tab === "versions") html = versionsHtml();
    else html = helpHtml();
    body.innerHTML = html;
    for (const p of items.keys()) refreshRow(p);
    refreshHeader();
    if (S.tab === "versions") loadHistory();
    if (S.tab === "poses") holdInfo();
    if (S.tab === "assets") drawThumbs();
    clearInterval(heardTimer); heardTimer = 0; heardSig = "";
    if (S.tab === "sounds") { heardTimer = setInterval(updHeard, 250); updHeard(); if (!soundSrc) loadSoundSources(); }
    if (S.tab === "rules") { heardTimer = setInterval(updRules, 200); updRules(); }
  }
  const changedUnder = pre => Object.keys(S.exp).some(p => p.startsWith(pre)) || Object.keys(S.saved.values).some(p => p.startsWith(pre));
  function changesHtml() {
    const ex = Object.keys(S.exp), sv = Object.keys(S.saved.values).filter(p => !(p in S.exp)), tagged = Object.keys(S.saved.meta).filter(p => S.saved.meta[p]?.tag);
    const line = (p, v, kind) => `<div class="ce-chline ce-${kind}"><code>${esc(p)}</code> <b>${(p.startsWith("look.") ? hexOf : fmt)(v)}</b> <small>default ${(p.startsWith("look.") ? hexOf : fmt)(def(p))}${tagOf(p) ? " · " + esc(tagOf(p)) : ""}</small> <button data-a="goto" data-p="${esc(p)}">Open</button>${kind === "exp" ? `<button data-a="dropexp" data-p="${esc(p)}">Drop</button>` : ""}</div>`;
    const vars = Object.entries(S.saved.variants);
    return `<h4>Unsaved experiments (${ex.length})</h4>${ex.map(p => line(p, S.exp[p], "exp")).join("") || "<p class=ce-empty>None.</p>"}
      <h4>Saved project values (${sv.length})</h4>${sv.map(p => line(p, S.saved.values[p], "sv")).join("") || "<p class=ce-empty>None: the game uses its code defaults.</p>"}
      <h4>Tagged values (${tagged.length})</h4>${tagged.map(p => `<div class="ce-chline"><code>${esc(p)}</code> <i>${esc(tagOf(p))}</i></div>`).join("") || "<p class=ce-empty>None.</p>"}
      <h4>Variants (${vars.length})</h4>${vars.map(([n, v]) => `<div class="ce-chline"><b>${esc(n)}</b> <small>${Object.keys(v.values || {}).length} values · ${esc((v.at || "").slice(0, 16).replace("T", " "))}</small> <button data-a="usevar" data-n="${esc(n)}">Try</button><button data-a="delvar" data-n="${esc(n)}">Delete</button></div>`).join("") || "<p class=ce-empty>Use ★ Keep to save an interesting combination.</p>"}`;
  }
  function versionsHtml() { return `<button data-a="export">Export tuning.js</button><p class="ce-note">Every Save keeps the previous file in <code>docs/data/history/</code>. Loading a version makes it an experiment: compare with F8, then Save to restore it.</p><div class="ce-hist">${S.server === false ? "<p class=ce-empty>Version history needs CREATOR_ENGINE.bat (local creator server).</p>" : "Loading…"}</div>`; }
  async function loadHistory() {
    if (S.server === false) return;
    try {
      const list = await api("history"), el = $(".ce-hist"); if (!el) return;
      el.innerHTML = list.length ? list.map(n => `<div class="ce-chline"><code>${esc(n.replace(/^tuning-|\.js$/g, "").replace(/^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(\d\d)$/, "$1-$2-$3 $4:$5:$6"))}</code> <button data-a="loadver" data-n="${esc(n)}">Load as experiment</button></div>`).join("") : "<p class=ce-empty>No earlier versions yet. They appear after your second Save.</p>";
    } catch (e) { const el = $(".ce-hist"); if (el) el.textContent = "Could not read history: " + e.message; }
  }
  function helpHtml() {
    return `<div class="ce-helpdoc">
      <h4>Five-minute loop</h4><ol><li>Play. When something feels off, press <b>F6</b> to pause (or slow the game down).</li>
      <li>Open the matching tab: <b>Character</b> (movement), <b>Attacks</b> (the last attack you used is one click away), <b>Poses</b> (attack key poses), <b>Actions</b> (run/walk/climb cycles, throws, reactions, traversal), <b>Look</b> (colours), <b>World</b> (platforms and walls), <b>Physics</b>, <b>VFX Workshop</b> (effects), <b>Sprint look</b>, <b>Objects</b>, <b>Doors & ladders</b>, <b>Rules</b> (when X happens, do Y), <b>Abilities</b> (powers and specials), <b>Audio Workshop</b> (click a sound under Just heard). Or just click the thing in the game.</li>
      <li>Drag a slider or type a value. It changes the game immediately as an <span class="ce-x">experiment</span>.</li>
      <li>Press <b>F8</b> while playing to flip between <b>A</b> (saved) and <b>B</b> (your experiment).</li>
      <li><b>Save</b> (Ctrl+S) writes it to the project. <b>Discard</b> throws it away. ★ <b>Keep</b> stores an interesting combination as a named variant.</li></ol>
      <h4>Click to select</h4><p>Click a fighter or object in the game: attacks, character values or object values open here. Click empty space to clear.</p>
      <h4>Move objects</h4><p>Press on an object and drag: it rests on the floor or desk top under the cursor and starts there every match (Save to keep). Esc cancels. Mirror keeps the two schools identical.</p>
      <h4>Doors & ladders</h4><p>Click a door or ladder in the game (or open the <b>Doors & ladders</b> tab) to tune how every door breaks, slams and stays open, and how fast fighters climb.</p>
      <h4>One door's own values</h4><p>Select a door: <b>This door only</b> lets it be locked, stronger, slower to close…; grey values follow the shared rules, ⌂ returns to them.</p>
      <h4>Add / delete objects</h4><p>Objects tab: <b>＋ Add</b> puts one in front of you. Select an object: <b>Ctrl+D</b> duplicates, <b>Delete</b> removes it (Restore it from the Objects tab). Save to keep.</p>
      <h4>Poses</h4><p>Drag the square (pelvis), diamond (chest) and circles (hands, feet) in the magnifier; onion skin shows the previous key in blue and the next in orange. Pick an attack (or the last one you used). Harrison freezes on a key pose in the real game; the magnifier shows him up close. Choose a key (load, chamber, contact, follow-through, recovery), drag the timeline or press F7 to step, ⟳ Loop to watch the motion slowly, ▶ Try it to perform it for real. Body, arm, leg and foot sliders reshape the key. Several attacks can share one set of poses (the tab tells you which). ⚠ warns when a foot can't reach its target.</p>
      <h4>Keys</h4><p>F2 show/hide · F6 pause · F7 one frame · F8 A/B · Ctrl+Z / Ctrl+Y undo/redo · Ctrl+S save</p>
      <h4>Markers</h4><p><span class="ce-x">amber</span> = unsaved experiment · <span class="ce-sv">blue</span> = saved project value different from the code default · ↺ back to saved · ⌂ back to code default · 🔒 protected.</p>
      <h4>Tags</h4><p>Tag values so you and future AI agents know their status. <b>Protected</b> values are locked here and the project tests fail if an agent changes them (see CREATOR_FOR_AGENTS.md).</p>
      <p>Saved values live in <code>docs/data/tuning.js</code>, a readable file that git tracks and the normal game loads. Full guide: <code>CREATOR_ENGINE.md</code>.</p></div>`;
  }


  // ------------------------------------------------------------ poses (Milestone 2)
  // Harrison's attack key poses (HARRISON_KEYS). "Hold" freezes your own fighter on a chosen frame of the attack while the
  // game is paused, so every edit is seen in the real in-game renderer (native rig, helmet, cloth). Leaving the tab,
  // unpausing or pressing Hold again puts the fighter back exactly as it was.
  const H = { snap: null, f: null, sf: 0, loop: 0, zoom: 3, view: null, onion: true, handles: true, ghost: null, capturing: false, ggen: 0, drag: null, hover: null };
  // Magnifier: copies the real game canvas around your fighter, pixel for pixel (no smoothing), every frame.
  // On top: onion skin (the previous key in blue, the next key in orange, captured from the real renderer) and
  // drag handles (pelvis, chest, hands, feet) for the key Harrison is frozen on.
  function magLoop() {
    const cv = dock.querySelector(".ce-mag");
    if (cv && !dock.hidden && !H.capturing) {
      const r = Game.renderers?.[0], f = me(), c = cv.getContext("2d", { willReadFrequently: true });
      c.imageSmoothingEnabled = false; c.fillStyle = "#0d1016"; c.fillRect(0, 0, cv.width, cv.height);
      if (r && f && Game.cv) {
        // Same origin the pixel renderer uses (render.js framePixel: view = vxp/vyp * PX).
        const vp = r.vpRect(), sc = r.scale, PX = FT.PixKit?.PX || 1, ox = r.vxp !== undefined ? r.vxp * PX : r.cam.x, oy = r.vyp !== undefined ? r.vyp * PX : r.cam.y, z = H.zoom;
        const cx = vp.x + (f.x - ox) * sc, cy = vp.y + (f.y - 40 - oy) * sc;
        const sw = Math.round(cv.width / z), sh = Math.round(cv.height / z), sx0 = Math.round(cx - sw / 2), sy0 = Math.round(cy - sh / 2);
        H.view = { vp, sc, ox, oy, sx0, sy0, sw, sh, kx: cv.width / sw, ky: cv.height / sh, key: [sx0, sy0, sw, sh, cv.width].join() };
        c.drawImage(Game.cv, sx0, sy0, sw, sh, 0, 0, cv.width, cv.height);
        if (H.snap && S.tab === "poses") { if (H.onion && !H.loop) drawGhosts(c, cv); if (H.handles && !H.loop) drawHandles(c); }
        else if (H.snap && S.tab === "actions" && H.handles && !H.loop) drawHandles(c);
      }
    }
    requestAnimationFrame(magLoop);
  }
  requestAnimationFrame(magLoop);
  const toMag = w => { const v = H.view; return [(v.vp.x + (w[0] - v.ox) * v.sc - v.sx0) * v.kx, (v.vp.y + (w[1] - v.oy) * v.sc - v.sy0) * v.ky]; };
  const fromMag = m => { const v = H.view; return [(m[0] / v.kx + v.sx0 - v.vp.x) / v.sc + v.ox, (m[1] / v.ky + v.sy0 - v.vp.y) / v.sc + v.oy]; };
  // World positions of the rig joints for the pose the game is drawing right now (same pipeline as the renderer:
  // CanaryAnim.pose -> CharReforged.preparePose (foot IK) -> skeleton -> projector -> toWorld).
  function joints() {
    const f = H.f, Rg = FT.CharReforged; if (!f || !Rg) return null;
    const pp = Rg.preparePose(CA().pose(f, {})), s = Rg.skeleton(pp), face = pp.faceOverride || f.face || 1, PX = Rg.PX;
    const bx = Math.round(f.x / PX), by = Math.round(f.y / PX);
    const W = v => { const q0 = Rg.OX + s.hip[0] + (v[0] - s.hip[0]) * s.cy - v[2] * s.sy, q1 = Rg.OY - v[1]; return [(bx + (q0 - Rg.OX) * face) * PX, (by + (q1 - Rg.OY)) * PX]; };
    const out = { hip: W(s.hip), chest: W(s.sh), head: W(s.headJoint) };
    for (const l of ["na", "fa"]) { out[l + "R"] = W(s[l].r); out[l + "E"] = W(s[l].e); out[l + "H"] = W(s[l].h); }
    for (const l of ["nl", "fl"]) { out[l + "R"] = W(s[l].r); out[l + "K"] = W(s[l].k); out[l + "F"] = W(s[l].f); }
    return out;
  }
  const exactKey = () => { if (S.tab === "actions") return H.snap && libPose() ? 0 : -1; const mv = pmv(); return mv ? mv.frames.findIndex(sf => sf !== null && Math.abs(sf - H.sf) < 1e-6) : -1; };
  function handleList() {
    if (S.tab === "actions") {   // library poses store limb angles; feet targets only where the pose pins its feet
      const pre = libPre(), P = a => a.map(x => pre + x), num = p => T.exists(p) && typeof T.get(p) === "number";
      const hs = [{ id: "hip", joint: "hip", label: "pelvis", shape: "sq", cands: [P(["y"])] }, { id: "chest", joint: "chest", label: "chest (lean)", shape: "di", cands: [P(["lean"])] },
        { id: "naH", joint: "naH", label: "near hand", cands: [P(["na.0", "na.1"])] }, { id: "faH", joint: "faH", label: "far hand", cands: [P(["fa.0", "fa.1"])] }];
      for (const [l, j, n] of [["nl", "nlF", "near foot"], ["fl", "flF", "far foot"]]) hs.push({ id: j, joint: j, label: n, cands: [P(num(pre + "feet." + l + ".0") ? ["feet." + l + ".0", "feet." + l + ".1"] : [l + ".0", l + ".1"])] });
      return hs.filter(h => h.cands[0].every(num));
    }
    const mv = pmv(); if (!mv) return [];
    const pre = mv.prefix(S.pkey), P = a => a.map(x => pre + x), has = a => a.every(x => T.exists(pre + x) && typeof T.get(pre + x) === "number");
    if (mv.src !== "harrison" || mv.entries?.[S.pkey]?.extra) {   // Canary / shared attack keys: one set of values per joint, only those the key has
      const hs = [{ id: "hip", joint: "hip", label: "pelvis", shape: "sq", cands: [P(has(["x", "y"]) ? ["x", "y"] : ["y"])] },
        { id: "chest", joint: "chest", label: "chest (lean)", shape: "di", cands: [P(["lean"])] },
        { id: "naH", joint: "naH", label: "near hand", cands: [P(["na.0", "na.1"])] }, { id: "faH", joint: "faH", label: "far hand", cands: [P(["fa.0", "fa.1"])] }];
      for (const [l, j, n] of [["nl", "nlF", "near foot"], ["fl", "flF", "far foot"]]) hs.push({ id: j, joint: j, label: n, cands: [P((!mv.entries?.[S.pkey]?.extra || (mv.src==="harrison"&&!mv.air)) && has(["feet." + l + ".0", "feet." + l + ".1"]) ? ["feet." + l + ".0", "feet." + l + ".1"] : [l + ".0", l + ".1"])] });
      return hs.filter(h => h.cands[0].every(p => T.exists(p)));
    }
    const hs = [
      { id: "hip", joint: "hip", label: "pelvis", shape: "sq", cands: [P(["x", "y"])] },
      { id: "chest", joint: "chest", label: "chest (lean)", shape: "di", cands: [P(["lean"])] },
      { id: "naH", joint: "naH", label: "near hand", cands: [P(["na.0", "na.1"]), P(["fa.0", "fa.1"])] },
      { id: "faH", joint: "faH", label: "far hand", cands: [P(["fa.0", "fa.1"]), P(["na.0", "na.1"])] }];
    if (!mv.air) hs.push({ id: "nlF", joint: "nlF", label: "near foot", cands: [P(["feet.0.0", "feet.0.1"]), P(["feet.1.0", "feet.1.1"])] }, { id: "flF", joint: "flF", label: "far foot", cands: [P(["feet.1.0", "feet.1.1"]), P(["feet.0.0", "feet.0.1"])] });
    else if (mv.family === "kick") hs.push({ id: "nlF", joint: "nlF", label: "near foot", cands: [P(["nl.0", "nl.1"]), P(["fl.0", "fl.1"])] }, { id: "flF", joint: "flF", label: "far foot", cands: [P(["fl.0", "fl.1"]), P(["nl.0", "nl.1"])] });
    return hs;
  }
  function drawHandles(c) {
    if (exactKey() < 0 || H.capturing) return;
    const J = joints(); if (!J) return;
    const M = k => toMag(J[k]);
    c.save(); c.lineCap = "round";
    const line = (pts, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((k, i) => { const q = M(k); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.stroke(); };
    line(["faR", "faE", "faH"], "rgba(150,200,255,.55)", 3); line(["flR", "flK", "flF"], "rgba(150,200,255,.55)", 3);
    line(["hip", "chest", "head"], "rgba(255,255,255,.8)", 3); line(["naR", "naE", "naH"], "rgba(255,255,255,.8)", 3); line(["nlR", "nlK", "nlF"], "rgba(255,255,255,.8)", 3);
    for (const h of handleList()) {
      const [x, y] = M(h.joint), on = H.drag?.h.id === h.id, hov = H.hover === h.id;
      c.fillStyle = on ? "#f0b450" : hov ? "#ffe7b0" : "rgba(255,255,255,.92)"; c.strokeStyle = "#141820"; c.lineWidth = 2.5; c.beginPath();
      if (h.shape === "sq") c.rect(x - 9, y - 9, 18, 18); else if (h.shape === "di") { c.moveTo(x, y - 11); c.lineTo(x + 11, y); c.lineTo(x, y + 11); c.lineTo(x - 11, y); c.closePath(); } else c.arc(x, y, 10, 0, 7);
      c.fill(); c.stroke();
    }
    c.restore();
  }
  // ---- onion skin: capture the neighbouring keys from the real renderer, keep only Harrison's pixels.
  const frames = n => new Promise(res => { const t = () => (--n <= 0 ? res() : requestAnimationFrame(t)); requestAnimationFrame(t); });
  function grab(v, w, h) {
    const o = document.createElement("canvas"); o.width = w; o.height = h; const c = o.getContext("2d", { willReadFrequently: true });
    c.imageSmoothingEnabled = false; c.drawImage(Game.cv, v.sx0, v.sy0, v.sw, v.sh, 0, 0, w, h);
    return new Uint32Array(c.getImageData(0, 0, w, h).data.buffer.slice(0));
  }
  async function captureGhosts() {
    const mv = pmv(), cv = dock.querySelector(".ce-mag");
    if (!H.onion || !H.snap || !mv || mv.frames.length < 2 || !cv || H.loop) return;
    const k = S.pkey, gen = ++H.ggen, n0 = mv.frames.length, shown = i => i >= 0 && i < n0 && mv.frames[i] !== null; H.ghost = null;
    await frames(2); if (gen !== H.ggen || !H.snap || !H.view) return;
    const v = H.view, w = cv.width, h = cv.height, adj = [k - 1, k + 1].filter(shown);
    const samples = adj.concat(mv.frames.map((_, i) => i).filter(i => i !== k && shown(i) && !adj.includes(i)).slice(0, Math.max(0, 3 - adj.length)));
    const imgs = {}, keep = H.sf;
    H.capturing = true;
    try {
      for (const i of samples) { H.sf = mv.frames[i]; holdApply(); await frames(3); if (gen !== H.ggen || !H.snap) return; imgs[i] = grab(v, w, h); }
      H.sf = keep; holdApply(); await frames(3); if (gen !== H.ggen || !H.snap) return;
      const C = grab(v, w, h), all = [C, ...samples.map(i => imgs[i])], n = C.length, bg = new Uint32Array(n);
      for (let p = 0; p < n; p++) { let b = 0; for (let a = 0; a < all.length && !b; a++) for (let q = a + 1; q < all.length; q++) if (all[a][p] === all[q][p]) { b = all[a][p]; break; } bg[p] = b; }
      // Tinted ghost colour per pixel (0 = none). Blue = previous key, orange = next key.
      const tint = (G, tr, tg, tb) => { if (!G) return null; const out = new Uint32Array(n); let any = 0;
        for (let p = 0; p < n; p++) { const x = G[p]; if (bg[p] && x !== bg[p]) { const r = x & 255, g = (x >> 8) & 255, b = (x >> 16) & 255; out[p] = (255 << 24 | ((b * .35 + tb * .65) | 0) << 16 | ((g * .35 + tg * .65) | 0) << 8 | ((r * .35 + tr * .65) | 0)) >>> 0; any++; } }
        return any ? out : null; };
      H.ghost = { key: v.key, bg, prev: tint(imgs[k - 1], 80, 150, 255), next: tint(imgs[k + 1], 255, 150, 60), forKey: k };
    } finally { if (gen === H.ggen) { H.capturing = false; H.sf = keep; if (H.snap) holdApply(); } }
  }
  function drawGhosts(c, cv) {
    const G = H.ghost; if (!G || G.key !== H.view.key || G.forKey !== S.pkey) return;
    const img = c.getImageData(0, 0, cv.width, cv.height), L = new Uint32Array(img.data.buffer), bg = G.bg;
    for (const layer of [G.prev, G.next]) if (layer) for (let p = 0; p < L.length; p++) {
      const t = layer[p]; if (!t || L[p] !== bg[p]) continue;      // never paint over the live (current) pose
      const x = L[p]; L[p] = (255 << 24 | ((((x >> 16) & 255) * .45 + ((t >> 16) & 255) * .55) | 0) << 16 | ((((x >> 8) & 255) * .45 + ((t >> 8) & 255) * .55) | 0) << 8 | (((x & 255) * .45 + (t & 255) * .55) | 0)) >>> 0;
    }
    c.putImageData(img, 0, 0);
  }
  const scheduleGhosts = () => { H.ghost = null; clearTimeout(H.gT); H.gT = setTimeout(() => captureGhosts(), 80); };
  // ---- drag: move a joint; a small damped Gauss-Newton solve on the key's own values (run through the real pose
  // pipeline, so barrage mirroring, contact extension and foot IK are all respected) puts the joint under the cursor.
  function ranges() { const mv = pmv(), out = {}; if (!mv) return out; for (const gr of keyGroups(mv, S.pkey)) for (const it of gr.items) out[it.path] = it; return out; }
  function linkParams(h) {
    // Alternate barrage pulses are mirrored, so find which values actually drive this joint.
    if (h.cands.length < 2) return h.cands[0];
    const J0 = joints()[h.joint]; let best = h.cands[0], bestD = -1;
    for (const c of h.cands) { const p = c[0], v0 = T.get(p); T.set(p, v0 + 8); const d = Math.hypot(...joints()[h.joint].map((x, i) => x - J0[i])); T.set(p, v0); applyPath(p); if (d > bestD) { bestD = d; best = c; } }
    return best;
  }
  function solve(params, joint, target) {
    const rg = ranges(), lim = (p, v) => { const it = rg[p]; return it ? Math.max(it.min, Math.min(it.max, v)) : v; };
    const isDeg = p => /\.(lean|yaw|shoulder|head|[nf][al]\.[01])$/.test(p) || /\.(na|fa|nl|fl)\.[01]$/.test(p);
    let v = params.map(p => T.get(p));
    const at = vals => { params.forEach((p, i) => T.set(p, vals[i])); return joints()[joint]; };
    for (let it = 0; it < 8; it++) {
      const cur = at(v), e = [target[0] - cur[0], target[1] - cur[1]];
      if (Math.hypot(...e) < .4) break;
      const cols = params.map((p, i) => { const hstep = isDeg(p) ? 1 : .2, v2 = v.slice(); v2[i] += hstep; const c2 = at(v2); return [(c2[0] - cur[0]) / hstep, (c2[1] - cur[1]) / hstep]; });
      let dv;
      if (cols.length === 1) { const a = cols[0], d = a[0] * a[0] + a[1] * a[1] + 1e-3; dv = [(a[0] * e[0] + a[1] * e[1]) / d]; }
      else { const [a, b] = cols, lam = 1e-2, A = a[0] * a[0] + a[1] * a[1] + lam, B = a[0] * b[0] + a[1] * b[1], D = b[0] * b[0] + b[1] * b[1] + lam, ga = a[0] * e[0] + a[1] * e[1], gb = b[0] * e[0] + b[1] * e[1], det = A * D - B * B || 1e-9; dv = [(D * ga - B * gb) / det, (A * gb - B * ga) / det]; }
      v = v.map((x, i) => lim(params[i], x + Math.max(-(isDeg(params[i]) ? 20 : 3), Math.min(isDeg(params[i]) ? 20 : 3, dv[i]))));
    }
    v = v.map((x, i) => isDeg(params[i]) ? Math.round(x * 2) / 2 : Math.round(x * 20) / 20);
    params.forEach((p, i) => T.set(p, v[i]));
    return v;
  }
  function magPoint(e) { const cv = e.target.closest(".ce-mag") || dock.querySelector(".ce-mag"), r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; }
  function hitHandle(pt) {
    if (!H.snap || !H.handles || H.loop || exactKey() < 0 || !H.view) return null;
    const J = joints(); if (!J) return null; let best = null, bd = 22;
    for (const h of handleList()) { const q = toMag(J[h.joint]), d = Math.hypot(q[0] - pt[0], q[1] - pt[1]); if (d < bd) { bd = d; best = h; } }
    return best;
  }
  dock.addEventListener("pointerdown", e => {
    if (!e.target.matches(".ce-mag")) return;
    const h = hitHandle(magPoint(e));
    if (!h) { if (H.snap && exactKey() < 0) flash("Jump to a key (the numbered buttons) to drag joints."); return; }
    const params = linkParams(h), lockedP = params.filter(locked);
    if (lockedP.length) { flash("That value is protected. Unlock it in the list below first."); return; }
    const J0 = joints()[h.joint], m0 = magPoint(e);
    H.drag = { h, params, before: params.map(p => (p in S.exp ? S.exp[p] : undefined)), grab: [J0[0] - fromMag(m0)[0], J0[1] - fromMag(m0)[1]] };
    e.target.setPointerCapture(e.pointerId); e.preventDefault();
  });
  dock.addEventListener("pointermove", e => {
    if (!e.target.matches(".ce-mag")) return;
    const pt = magPoint(e);
    if (!H.drag) { const h = hitHandle(pt); H.hover = h ? h.id : null; e.target.style.cursor = h ? "grab" : ""; e.target.title = h ? "Drag the " + h.label : "Live, magnified copy of the game view around your fighter"; return; }
    if (H.dragRaf) { H.dragPt = pt; return; }
    H.dragPt = pt; H.dragRaf = requestAnimationFrame(() => {
      H.dragRaf = 0; const d = H.drag; if (!d) return;
      const w = fromMag(H.dragPt), vals = solve(d.params, d.h.joint, [w[0] + d.grab[0], w[1] + d.grab[1]]);
      d.params.forEach((p, i) => setExp(p, vals[i], false));
    });
  });
  const endDrag = e => {
    const d = H.drag; if (!d) return; H.drag = null; cancelAnimationFrame(H.dragRaf); H.dragRaf = 0;
    const batch = d.params.map((p, i) => ({ p, before: d.before[i], after: p in S.exp ? S.exp[p] : undefined })).filter(x => !near(x.before, x.after));
    if (batch.length) { S.undo.push({ batch }); S.redo = []; refreshHeader(); flash("Moved the " + d.h.label + " (Ctrl+Z undoes)"); }
  };
  dock.addEventListener("pointerup", endDrag); dock.addEventListener("pointercancel", endDrag);
  const CA = () => FT.CanaryAnim;
  // Characters whose attack poses can be edited, and where each one's keys live:
  //   Harrison: kinetic attacks -> HARRISON_KEYS styles (anim.harrison.*), 5 keys each.
  //   Canary:   her own hand-authored tracks (anim.canary.<move>.<i>), in-between keys of each move.
  //   Janny:    the shared attack specs (anim.attack.<spec>.<key>), which a few Harrison moves also use.
  const PCHARS = { dummy: "Harrison", canary: "Canary", janny: "Janny" };
  const ATK_KEY_NAME = k => k === "sm" ? "Release (smear)" : k === "hit" ? "Contact" : k[0] === "a" ? "Wind-up " + (+k.slice(1) + 1) : "Follow-through " + (+k.slice(2) + 1);
  function poseMoves(ch = S.pchar) {
    const ms = FT.fighters[ch]?.moves || {}, out = [], C = CA();
    if (!C?.harrisonStyle) return out;
    for (const [id, m] of Object.entries(ms)) {
      if (!m || !m.name || !Array.isArray(m.hit)) continue;
      if (ch === "dummy" && m.kinetic) {
        const st = C.harrisonStyle(id, m), pre = "anim.harrison." + st.family + "." + st.style + ".";
        const entries=C.actionEntries(ch,id),keyIds=entries.map(e=>e.id),extraPre=`anim.actionExtra.${ch}.${id}.`;
        out.push({ id, ch, name: m.name, air: !!m.air, barrage: m.kinetic === "barrage", family: st.family, style: st.style, src: "harrison", group: pre, entries,keyIds,extraPre,keyNames: entries.map(e=>e.extra?"Added "+e.id:R.KEY_NAMES[Number(e.id)]), prefix: k => entries[k]?.extra?extraPre+keyIds[k]+".pose.":pre + keyIds[k] + ".", frames: entries.map(e=>e.t), tag: st.family + " · " + st.style });
      } else if (ch === "canary") {
        const kid = C.CANARY_SHARED?.[id] || id, keys = C.CANARY_KEYS?.[kid]; if (!keys) continue;
        const fr = C.canaryKeyFrames(id, m), pre = "anim.canary." + kid + ".";
        let w = 0, f2 = 0;
        const entries=C.canaryEntries(id), keyIds=entries.map(k=>k.id);
        const names = entries.map(({id,t}) => id.startsWith("e") ? "Added " + id + " · " + (t<1?"wind-up":"follow-through") : t < 1 ? "Wind-up " + (++w) : t === 1 ? "Contact" : "Follow-through " + (++f2));
        out.push({ id, name: m.name, air: !!m.air, src: "canary", kid, group: pre, keyIds, entries, keyNames: names, prefix: k => keyIds[k]?.startsWith("e") ? "anim.canaryExtra."+kid+"."+keyIds[k]+".pose." : pre + keyIds[k] + ".", frames: fr, shared: kid !== id ? kid : null, tag: fr.length + " keys" });
      } else {
        const spec = C.attackSpecName?.(id, m); if (!spec) continue;
        const entries=C.actionEntries(ch,id),keys=entries.map(e=>e.id),pre = "anim.attack." + spec + ".",extraPre=`anim.actionExtra.${ch}.${id}.`;
        out.push({ id, ch, name: m.name, air: !!m.air, src: "attack", spec, keyIds: keys, entries,extraPre,group: pre, keyNames: entries.map(e=>e.extra?"Added "+e.id:ATK_KEY_NAME(e.id)), prefix: k => entries[k]?.extra?extraPre+keys[k]+".pose.":pre + keys[k] + ".", frames: entries.map(e=>e.t), tag: "pose set " + spec });
      }
    }
    return out;
  }
  function selectedTrack(move) {
    const recovery = S.pchar === "canary" && move && CA().recoveryKey(move.id, pmM());
    if (!S.recovery || !recovery) return move;
    const group = "anim.recovery." + recovery.name + ".";
    return {...move, src:"recovery", group, prefix:()=>group, recovery,
      frames:[recovery.frame], keyNames:[recovery.blocked ? "Blocked recoil" : "Missed attack recoil"]};
  }
  const pmv = () => selectedTrack(poseMoves().find(x => x.id === S.pmove));
  const pmM = () => FT.fighters[S.pchar]?.moves?.[S.pmove];
  // Every attack (any character) whose poses come from the same keys as this move.
  function poseUsers(mv) {
    const out = [];
    for (const ch of Object.keys(PCHARS)) for (const x of poseMoves(ch)) if (x.group === mv.group && !(ch === S.pchar && x.id === mv.id)) out.push((ch === S.pchar ? "" : PCHARS[ch] + "'s ") + x.id);
    return out;
  }
  function keyGroups(mv, k) {
    if(mv.entries?.[k]?.extra){const groups=R.keyPoseGroups(mv.prefix(k),{air:mv.air,note:"This key belongs only to this move. Native contact, release and stance anchors remain fixed."});return groups.filter(g=>g.group!=="Foot targets"||mv.src==="harrison"&&!mv.air);}
    if (mv.src === "harrison") return R.poseGroups(mv.family, mv.style, Number(mv.keyIds[k]), { air: mv.air, users: R.styleUsers(mv.family, mv.style) });
    const spin = mv.src === "attack" && mv.spec === "roundhouse" && /^ft[012]$/.test(mv.prefix(k).split(".")[3]);
    return R.keyPoseGroups(mv.prefix(k), { air: mv.air, note: spin ? "The spinning follow-through sets its own lean, turn and leg angles (the kick keeps rotating), so those values have no effect on this key." : "" });
  }
  const total = m => m.s + m.a + m.r + (S.recovery && S.pchar === "canary" && CA().recoveryKey(S.pmove,m)?.blocked === false ? m.whiffLag || 0 : 0);
  function phaseAt(m, sf) { return sf < (m.kinetic === "barrage" ? m.hit[0].f0 : m.s) ? "anticipation" : sf <= (m.kinetic === "barrage" ? m.hit[m.hit.length - 1].f1 : m.s + m.a - 1) ? "strike" : "recovery"; }
  function holdStart() {
    const f = me();
    if (!f || Game.mode !== "match") { flash("Start a match or practice first (Practice button)."); return false; }
    if (f.char !== S.pchar) { flash("You are playing " + (PCHARS[f.char] || f.char) + ". Press “Practice as " + PCHARS[S.pchar] + "” to edit " + PCHARS[S.pchar] + "'s poses."); return false; }
    if (!H.snap) { H.f = f; H.snap = {}; for (const k of ["state", "move", "sf", "grounded", "y", "vx", "vy", "poseVX", "chain", "hitAny", "hitIds", "visualAttackContact", "blocked"]) H.snap[k] = Array.isArray(f[k]) ? f[k].slice() : f[k]; }
    Game.paused = true; refreshHeader(); return true;
  }
  function holdApply() {
    const f = H.f, m = pmM(); if (!f || !m) return;
    Object.assign(f, { state: "attack", move: S.pmove, sf: H.sf, chain: [], vx: 0, vy: 0, poseVX: 0, hitAny: false, hitIds: [], grounded: !m.air, y: m.air ? H.snap.y - 70 : H.snap.y });
    // Canary's whiffed attacks recover into a separate "missed" pose; show the authored follow-through keys instead.
    if (S.pchar === "canary") {
      const recovery = S.recovery && CA().recoveryKey(S.pmove,m);
      f.visualAttackContact = !recovery;
      f.blocked = !!recovery?.blocked;
    }
  }
  function holdFrame(sf) {
    const m = pmM(); if (!m) return;
    if (!H.snap && !holdStart()) return;
    H.sf = Math.max(0, Math.min(total(m) - 1, sf)); holdApply(); holdInfo();
  }
  function holdKey(k) { const mv = pmv(); if (!mv) return; k = Math.max(0, Math.min(mv.frames.length - 1, k)); if (mv.frames[k] === null) k = mv.frames.findIndex(x => x !== null); S.pkey = k; holdFrame(mv.frames[k]); scheduleGhosts(); }
  function holdEnd() {
    clearInterval(H.loop); H.loop = 0; H.ggen++; H.capturing = false; H.ghost = null; H.drag = null;
    if (H.snap && H.f) Object.assign(H.f, H.snap);
    H.snap = null; H.f = null; CA()?.setPreview?.(null);
  }
  function holdLoop() {
    if (H.loop) { clearInterval(H.loop); H.loop = 0; holdKey(S.pkey); return; }
    const m = pmM(); if (!m || (!H.snap && !holdStart())) return;
    const rate = Number($('[data-a="ploopspeed"]')?.value || .25);
    let t = 0; H.loop = setInterval(() => { t = (t + rate) % (total(m) + 12); H.sf = Math.min(t, total(m) - 1); if (H.snap) { holdApply(); holdInfo(); } }, 1000 / 60);
    holdInfo();
  }
  // Live readout under the timeline: frame, phase, and whether the grounded foot targets are reachable.
  function holdInfo() {
    const el = $(".ce-pinfo"), m = pmM(), mv = pmv(); if (!el || !m || !mv) return;
    const sl = $('[data-a="pscrub"]'); if (sl && document.activeElement !== sl) sl.value = H.sf;
    if (!H.snap) { el.innerHTML = `Not holding. Pick a key or drag the timeline to freeze ${esc(PCHARS[S.pchar])} on that frame (the game pauses).`; return; }
    let warn = "";
    try {
      const pose = CA().celFor(H.f, {}).pose, Rg = FT.CharReforged;
      if (pose.feet && Rg) {
        const sk = Rg.skeleton(Rg.preparePose({ ...pose })), bad = Object.entries(pose.feet).filter(([k, t]) => sk[k] && Array.isArray(t) && Math.hypot(sk[k].f[0] - t[0], sk[k].f[1] - t[1]) > .35).map(([k]) => k === "nl" ? "near" : "far");
        if (bad.length) warn = ` · <span class="ce-x">⚠ ${bad.join(" and ")} foot can't reach its target: it will slide. Move the target closer or lower the pelvis.</span>`;
      }
    } catch (_) {}
    const kf = exactKey();
    el.innerHTML = `Frame <b>${fmt(+H.sf.toFixed(2))}</b> / ${total(m) - 1} · ${phaseAt(m, H.sf)}${kf >= 0 ? ` · <b>exact key: ${esc(mv.keyNames[kf])}</b>` : " · in-between (blend of keys)"}${H.loop ? " · looping" : ""}${warn}`;
    for (const b of dock.querySelectorAll("[data-pkey]")) b.classList.toggle("ce-on", Number(b.dataset.pkey) === kf);
  }
  function posesHtml() {
    const list = poseMoves(), q = S.search.toLowerCase(), who = PCHARS[S.pchar], playing = me()?.char;
    const chars = `<div class="ce-bar ce-pchars">${Object.entries(PCHARS).map(([c, n]) => `<button data-pchar="${c}"${c === S.pchar ? ' class="ce-on"' : ""}>${esc(n)}</button>`).join("")}</div>`
      + (playing !== S.pchar || Game.mode !== "match" ? `<p class="ce-note">You are playing ${esc(PCHARS[playing] || "nobody yet")}. Poses are shown on your own fighter: <button data-a="ppractice">Practice as ${esc(who)}</button></p>` : "");
    if (!list.length) return chars + `<p class="ce-empty">Pose data not loaded.</p>`;
    const mv = selectedTrack(list.find(x => x.id === S.pmove));
    if (!mv) {
      const last = S.lastMove && list.some(x => x.id === S.lastMove);
      const intro = S.pchar === "dummy" ? "Harrison uses kinetic attack styles and shared attack pose sets."
        : S.pchar === "canary" ? "Canary's attacks are hand-authored tracks: wind-up keys, the contact pose and follow-through keys, blended smoothly between."
        : "Janny's attacks use shared pose sets (wind-up, release, contact, follow-through). Several attacks can share a set, and a few of Harrison's attacks use them too: the attack page says which.";
      return chars + `<p class="ce-note">${intro} Pick an attack, then freeze ${esc(who)} on a key and sculpt it in the real game.</p>
        <div class="ce-last">Last attack you used: <button data-a="plast" ${last ? "" : "disabled"}>${esc(last ? S.lastMove : "none yet")}</button></div>
        <div class="ce-list">${list.filter(x => !q || (x.id + " " + x.name + " " + x.tag).toLowerCase().includes(q)).map(x => `<button data-pmove="${esc(x.id)}"${(changedUnder(x.group)||x.extraPre&&changedUnder(x.extraPre)||x.ch&&changedUnder(`anim.actionOriginal.${x.ch}.${x.id}.`)) ? ' class="ce-chg"' : ""}><b>${esc(x.id)}</b> ${esc(x.name)}<small>${esc(x.tag)}${x.air ? " · air" : ""}${x.barrage ? " · barrage" : ""}</small></button>`).join("")}</div>`;
    }
    const m = pmM(), branch = S.pchar === "canary" && CA().recoveryKey(mv.id,m);
    const users = mv.src === "recovery" ? list.filter(x => x.id !== mv.id && CA().recoveryKey(x.id,FT.fighters.canary.moves[x.id])?.name === branch.name).map(x => x.id) : poseUsers(mv);
    const k = Math.min(S.pkey, mv.frames.length - 1);
    const what = mv.src === "recovery" ? "the <b>" + esc(mv.keyNames[0]) + "</b> pose" : mv.src === "harrison" ? `the <b>${esc(mv.family)} “${esc(mv.style)}”</b> poses` : mv.src === "canary" ? (mv.shared ? `the keys of <b>${esc(mv.shared)}</b> (its own entry pose differs)` : `its own keys`) : `pose set <b>${esc(mv.spec)}</b>`;
    return chars + `<div class="ce-crumb"><button data-a="pback">← All attacks</button> <b>${esc(PCHARS[S.pchar])} · ${esc(mv.id)} · ${esc(mv.name)}</b></div>
      <p class="ce-note">Uses ${what}${users.length ? `, shared with <b>${users.map(esc).join(", ")}</b>: editing a key changes all of them` : ""}.${mv.barrage ? " Barrage: pulses alternate sides (mirrored) and vary high/low automatically." : ""}${mv.frames.includes(null) ? " Greyed keys are skipped at this attack's speed (another key lands on the same frame)." : ""}</p>
      ${branch ? `<div class="ce-pbar"><button data-outcome="hit" aria-pressed="${!S.recovery}">On hit</button><button data-outcome="recoil" aria-pressed="${S.recovery}">${branch.blocked ? "On block" : "On miss"}</button></div>` : ""}
      <div class="ce-magwrap"><canvas class="ce-mag" width="720" height="540" title="Live, magnified copy of the game view around your fighter"></canvas>
        <div class="ce-magopts"><label title="Previous key in blue, next key in orange"><input type="checkbox" data-a="ponion"${H.onion ? " checked" : ""}> Onion skin</label><label title="Drag the pelvis, chest, hands and feet"><input type="checkbox" data-a="phandles"${H.handles ? " checked" : ""}> Handles</label>
        <select data-a="pzoom" title="Magnifier zoom">${[2, 3, 4, 6].map(z => `<option value="${z}"${z === H.zoom ? " selected" : ""}>${z}×</option>`).join("")}</select></div></div>
      <div class="ce-keys">${keyButtons(mv)}</div>
      ${clipboardBar(mv,k)}
      ${structureHtml(mv,k)}
      <div class="ce-tl"><button data-a="pprev" title="Previous frame">◀</button><input type="range" data-a="pscrub" min="0" max="${total(m) - 1}" step="1" value="${H.sf}"><button data-a="pnext" title="Next frame (F7)">▶</button></div>
      <div class="ce-bar ce-pbar"><button data-a="phold">${H.snap ? "■ Stop holding" : "❚❚ Hold pose"}</button><button data-a="ploop" title="Play the attack on a loop (presentation only)">⟳ Loop</button><select data-a="ploopspeed" title="Loop speed"><option value="0.25">¼×</option><option value="0.5">½×</option><option value="1">1×</option></select><button data-a="ptry" title="Perform the attack for real">▶ Try it</button></div>
      <div class="ce-pinfo ce-note"></div>
      <h4>Key ${k + 1}: ${esc(mv.keyNames[k])}</h4>` + groupsHtml(keyGroups(mv, k)) + (mv.src === "recovery" ? "" : groupsHtml(R.timingGroups(mv)) + groupsHtml(R.transitionGroups(mv, k)) + groupsHtml(actionTimingGroups(mv,k)));
  }
  // ---- VFX Workshop: every effect the renderer plays for a game event, previewed on your fighter, with multipliers.
  const VFX_CATS = [
    ["Combat", { hit: "Hit", block: "Block", parry: "Parry", clash: "Clash", counter: "Counter", ko: "KO", tech: "Tech", escape: "Break away", wallbounce: "Wall bounce", groundbounce: "Ground bounce", knockdown: "Knockdown" }],
    ["Momentum (Harrison)", { woodpunch: "Kinetic punch", woodexchange: "Momentum exchange", woodcrash: "Crash", woodgrab: "Grab", woodcatch: "Catch", woodreturn: "Return", woodbounce: "Bounce", woodlaunch: "Launch" }],
    ["Objects & level", { slam: "Door slam", shatter: "Shatter", crack: "Crack", break: "Break", impact: "Impact", strikeprop: "Strike object", thawprop: "Object released", stompfloor: "Floor stomp", netstrike: "Net strike", netbreak: "Net break", latch: "Latch" }],
    ["Specials", { cushionplant: "Cushion plant", cushionclick: "Cushion click", cushionburst: "Cushion burst", ledburst: "LED burst", ledprime: "LED prime", led: "LED", stickyThrow: "Sticky throw", stickyPlace: "Sticky place", stickyMerge: "Sticky merge", stickyRecall: "Sticky recall", stop: "Time stop", stopclash: "Stop clash" }],
    ["Movement", { land: "Landing", jump: "Jump", jump2: "Double jump", wallkick: "Wall kick", dash: "Dash", airdash: "Air dash", skid: "Skid", slide: "Slide", spawn: "Respawn" }],
    ["Flag & messages", { score: "Capture", pass: "Pass", pickup: "Flag taken", drop: "Flag dropped", return: "Flag returned", deny: "Deny", blocked: "Blocked/locked" }]];
  const vfxName = t => { for (const [, m] of VFX_CATS) if (m[t]) return m[t]; return t; };
  function vfxEvent(t) {
    const f = me(), face = f.face || 1, x = f.x + face * 34, y = f.y - f.h / 2;
    return { t, x, y, room: f.room, id: f.id, by: f.id, dir: face, face, angle: 0, mat: "glass", power: t === "impact" ? 60 : 12, dmg: 10, lvl: 2, team: f.team, vx: 6 * face, vy: -4, dx: face, dy: 0, slot: 0, kind: "desk", tx: x, ty: y, before: [0, 0], after: [16 * face, 0], hit: true, heavy: true };
  }
  function previewVfx(t) {
    const f = me(); if (!f || Game.mode !== "match") { flash("Start Practice to preview effects."); return; }
    let ok = 0;
    for (const r of Game.renderers || []) { try { r.consume([vfxEvent(t)], Game.world, f.team); ok++; } catch (err) { flash(vfxName(t) + " can't be previewed outside play (" + err.message + ")."); return; } }
    if (Game.paused) { Game.paused = false; refreshHeader(); }
    if (ok) flash("▶ " + vfxName(t));
  }
  function vfxHtml() {
    const q = S.search.toLowerCase(), sel = S.vfxe;
    let html = `<p class="ce-note">Every effect the game draws for an event: sparks, dust, rings, screen shake and text. Press ▶ to play one on your fighter (start Practice first). Multipliers are presentation only and never change the game. "All effects" scales everything; each event can be scaled on top. Some effects (momentum folds, paper seals, LED glows) are custom shapes and only follow Shake and Text.</p>`;
    html += groupsHtml(R.effectGroups("all", "All effects"));
    if (sel) html += `<div class="ce-crumb"><b>${esc(vfxName(sel))}</b> <code>${esc(sel)}</code> <button data-vfxplay="${esc(sel)}">▶ Preview</button> <button data-a="vfxclear">✕</button></div>` + groupsHtml(R.effectGroups(sel, vfxName(sel)));
    for (const [cat, m] of VFX_CATS) {
      const list = Object.entries(m).filter(([t, n]) => FT.VFXTuning?.[t] && (!q || (t + " " + n + " " + cat).toLowerCase().includes(q)));
      if (!list.length) continue;
      html += `<details class="ce-group"${q || cat === "Combat" ? " open" : ""}><summary>${esc(cat)} (${list.length})</summary><div class="ce-vfxlist">${list.map(([t, n]) => `<span class="ce-vfx${t === sel ? " ce-on" : ""}${changedUnder("effects." + t + ".") ? " ce-chg" : ""}"><button data-vfxplay="${t}" title="Preview">▶</button><button data-vfxsel="${t}">${esc(n)}</button></span>`).join("")}</div></details>`;
    }
    html += `<details class="ce-group"><summary>Supernatural lenses</summary>` + ["exchange", "resume"].map(kind => groupsHtml(R.lensGroups(kind)) + `<button data-preview-lens="${kind}">Preview ${kind === "exchange" ? "momentum exchange" : "time resume"}</button>`).join("") + `</details>`;
    return html;
  }
  // ---- Audio Workshop: project mix, what was just heard, event previews through the real audio
  // dispatcher (audio.js consume), and per-sound volume/pitch/variation with every recorded variant.
  const AUDIO_CATS = [
    ["Combat", { swing: "Swing", hit: "Hit", block: "Block", parry: "Parry", clash: "Clash", counter: "Counter", grab: "Grab", throw: "Throw", knockdown: "Knockdown", wallbounce: "Wall bounce", escape: "Escape / tech", ko: "KO" }],
    ["Movement", { jump: "Jump", jump2: "Double jump", land: "Landing", dash: "Dash", airdash: "Air dash", dodge: "Dodge", slide: "Slide", step: "Footstep", crawl: "Crawl step", ventstart: "Vent entry", ventpass: "Vent pass", ventdeny: "Vent blocked", ambush: "Vent ambush" }],
    ["Objects & level", { impact: "Object impact", strikeprop: "Strike object", shatter: "Shatter", crack: "Crack", break: "Break", slam: "Slam", door: "Door", doorclose: "Door closes", pickupprop: "Pick up object", lift: "Lift", throwprop: "Throw object", toss: "Toss" }],
    ["Specials", { stop: "Time stop", resume: "Time resume", stopclash: "Stop clash", cushionplant: "Cushion plant", cushionclick: "Cushion click", cushionburst: "Cushion burst", led: "LED", ledburst: "LED burst", stickyThrow: "Sticky throw", stickyPlace: "Sticky place", stickyRecall: "Sticky recall", stickyMerge: "Sticky merge", netcast: "Net cast", netstrike: "Net strike", netbreak: "Net break", counterstance: "Counter stance", counterready: "Counter ready" }],
    ["Momentum (Harrison)", { woodbeat: "Cadence", woodcrash: "Crash", woodexchange: "Exchange", woodbounce: "Bounce", woodpunch: "Punch", woodgrab: "Catch", woodreturn: "Return", woodcounterready: "Counter ready", woodboard: "Board", woodwind: "Wind" }],
    ["Flag & messages", { pickup: "Flag taken", score: "Capture", drop: "Flag dropped", return: "Flag returned", deny: "Deny", ping: "Ping", final: "Match end" }]];
  const audioName = t => { for (const [, m] of AUDIO_CATS) if (m[t]) return m[t]; return t; };
  let heardTimer = 0, heardSig = "", soundSrc = null;
  function loadSoundSources() {
    soundSrc = {};
    fetch("audio/sources.json?v=" + FT.version).then(r => r.ok ? r.json() : {}).then(j => { soundSrc = j || {}; if (S.tab === "sounds" && S.sound) render(); }).catch(() => {});
  }
  function updHeard() {
    const el = dock.querySelector(".ce-heard"), list = FT.Audio?.heard; if (!el || !list) return;
    const now = performance.now(), recent = list.slice(-10).reverse();
    const sig = recent.map(h => h.at).join() + "|" + Math.floor(now / 1000);
    if (sig === heardSig) return; heardSig = sig;
    el.innerHTML = recent.length ? recent.map(h => h.event ? `<button data-a="synthinfo" data-t="${esc(h.key)}" title="Built-in synthesized sound for this event">${esc(audioName(h.key))} <i>synth</i> <small>${Math.max(0, (now - h.at) / 1000).toFixed(0)}s</small></button>` : `<button data-snd="${esc(h.key)}" class="${h.key === S.sound ? "ce-on" : ""}" title="${h.synth ? "Synthesized (no recorded sample)" : esc(h.file || "")}">${esc(h.key)}${h.synth ? " <i>synth</i>" : ""} <small>${Math.max(0, (now - h.at) / 1000).toFixed(0)}s</small></button>`).join("") : `<span class="ce-empty">Nothing yet: play, or press ▶ on an event below.</span>`;
  }
  function audioEvent(t) {
    const f = me(), ev = vfxEvent(t);
    return Object.assign(ev, { move: "5M", char: f.char, power: t === "land" ? 14 : 60, ext: true, team: f.team, winner: f.team, mode: "absorb", amount: 40, force: .6, speed: 30, barrier: 0 });
  }
  function previewAudio(t) {
    const f = me(); if (!f || Game.mode !== "match") { flash("Start Practice to preview event sounds."); return; }
    if (!FT.Audio) return;
    if (t === "step" || t === "crawl") { FT.Audio.footstep(t === "crawl" ? "crawl" : "step"); flash("▶ " + audioName(t)); return; }
    const n = FT.Audio.heard.at(-1)?.seq || 0;
    FT.Audio.unlock?.();
    try { FT.Audio.consume([audioEvent(t)], f.room, f.team); } catch (err) { flash(audioName(t) + " can't be previewed here (" + err.message + ")."); return; }
    if (t === "stop") setTimeout(() => FT.Audio.consume([{ t: "resume", room: f.room }], f.room, f.team), 700);
    const fresh = FT.Audio.heard.filter(h => h.seq > n), smp = [...new Set(fresh.filter(h => !h.event).map(h => h.key + (h.synth ? " (synth)" : "")))];
    flash("▶ " + audioName(t) + (smp.length ? " → " + smp.join(", ") : fresh.length ? " (synthesized)" : " (silent: rate-limited or no sound for this event)"));
  }
  function audioHtml() {
    const q = S.search.toLowerCase(), k = S.sound, bank = FT.sampleBank || {};
    let html = `<p class="ce-note">Hear something while playing? It appears under <b>Just heard</b>: click it to edit that sound. Press ▶ on an event to play exactly what the game plays for it. Volume, pitch and variation apply everywhere the sound plays. Audio values are presentation only.</p>`;
    html += `<div class="ce-crumb"><b>Just heard</b></div><div class="ce-heard ce-vfxlist"></div>`;
    if (k) {
      const files = bank[k] || [], src = soundSrc || {};
      html += `<div class="ce-crumb"><b>${esc(k)}</b> <button data-a="play" data-k="${esc(k)}">▶ Play</button> <button data-a="sndclear">✕</button></div>`;
      html += `<div class="ce-assets">${files.map((n, i) => { const m = src[n]; return `<div class="ce-assetrow"><button data-a="playv" data-k="${esc(k)}" data-i="${i}">▶</button> <b>${esc(n)}</b>${FT.Audio?.loaded?.(n) === false ? " <small>(not loaded yet)</small>" : ""}${m ? `<br><small>${m.durationProcessed ? m.durationProcessed.toFixed(2) + " s · " : ""}placeholder from <code>${esc(String(m.source || "").split("/").slice(-2).join("/"))}</code></small>` : ""}</div>`; }).join("") || "<p class=ce-empty>No recorded files: this sound is synthesized.</p>"}</div>`;
      const s = S.search; S.search = ""; html += groupsHtml(R.soundGroups(k)); S.search = s;
    }
    html += groupsHtml(R.mixGroups());
    for (const [cat, m] of AUDIO_CATS) {
      const list = Object.entries(m).filter(([t, n]) => !q || (t + " " + n + " " + cat).toLowerCase().includes(q));
      if (!list.length) continue;
      html += `<details class="ce-group"${q || cat === "Combat" ? " open" : ""}><summary>Events: ${esc(cat)} (${list.length})</summary><div class="ce-vfxlist">${list.map(([t, n]) => `<span class="ce-vfx"><button data-sndplay="${t}" title="Play what the game plays for this event">▶ ${esc(n)}</button></span>`).join("")}</div></details>`;
    }
    const keys = Object.keys(bank).sort().filter(x => !q || x.toLowerCase().includes(q));
    html += `<details class="ce-group"${q || !k ? " open" : ""}><summary>Sound bank (${keys.length})</summary><div class="ce-list">` + keys.map(x => `<div class="ce-snd${x === k ? " ce-on" : ""}${changedUnder("sound." + x + ".") ? " ce-chg" : ""}"><button data-a="play" data-k="${esc(x)}" title="Play">▶</button><button data-snd="${esc(x)}">${esc(x)} <small>${(bank[x] || []).length}</small></button></div>`).join("") + `</div></details>`;
    return html;
  }
  // ---- Rules (visual scripting): "WHEN event IF conditions THEN action" cards. Every control writes one
  // script.<rN>.<field> number through setExp, so undo, A/B, save, variants and versions work as for any value.
  const SC = () => FT.Script;
  const RULE_RE = /^script\.(r\d+)\./;
  const ruleIds = () => {
    const ids = new Set();
    for (const p of [...Object.keys(S.exp), ...Object.keys(S.saved.values)]) { const m = RULE_RE.exec(p); if (m) ids.add(m[1]); }
    for (const [id, r] of Object.entries(SC()?.RULES || {})) if (r.on) ids.add(id);
    return [...ids].sort((a, b) => +a.slice(1) - +b.slice(1));
  };
  // Several values in one undo step.
  function setMany(pairs) {
    const batch = [];
    for (const [p, v] of pairs) { const before = S.exp[p]; setExp(p, v, false); const after = S.exp[p]; if (before !== after) batch.push({ p, before, after }); }
    if (batch.length) { S.undo.push({ batch }); if (S.undo.length > 300) S.undo.shift(); S.redo = []; }
    render();
  }
  const RECIPES = [
    ["Lifesteal", "Hitting someone heals you 3", { when: "hit", side: 1, do: "heal", amt: 3 }],
    ["Bouncy KOs", "A KO launches everyone", { when: "ko", do: "launch", amt: 14, to: 2 }],
    ["Book rain", "Every 8 s a book falls on each fighter", { when: "timer", every: 8, do: "spawn", kind: "book" }],
    ["Heavy landings", "Landing fast makes a slam effect", { when: "land", min: 12, do: "fx", fx: "slam" }],
    ["Parry praise", "Parrying shows NICE!", { when: "parry", do: "text", msg: 0 }]];
  function newRule(recipe) {
    const Sc = SC(), used = ruleIds().map(x => +x.slice(1)), id = "r" + (Math.max(0, ...used) + 1), o = recipe || { when: "hit", do: "text", msg: 0 };
    const val = (k, v) => k === "when" ? Sc.WHEN.findIndex(x => x.key === v) : k === "do" ? Sc.DO.findIndex(x => x.key === v) : k === "fx" ? Sc.FX.indexOf(v) : k === "kind" ? Object.keys(FT.KINDS).indexOf(v) : v;
    setMany([["script." + id + ".on", 1], ...Object.entries(o).map(([k, v]) => ["script." + id + "." + k, val(k, v)])]);
    flash("Rule " + id + " added" + (recipe ? "" : ": pick its WHEN and THEN") + ". It runs in matches right away; Save to keep it.");
  }
  function updRules() {
    const now = performance.now(), F = SC()?.fired || {};
    for (const el of dock.querySelectorAll(".ce-rule[data-rule]")) {
      const c = F[el.dataset.rule], b = el.querySelector(".ce-fired"); if (!b) continue;
      const txt = c ? `fired ${c.n}×` : "not fired yet";
      if (b.textContent !== txt) b.textContent = txt;
      el.classList.toggle("ce-hot", !!c && now - c.at < 450);
    }
  }
  function rulesHtml() {
    const Sc = SC(); if (!Sc) return `<p class="ce-empty">Rules engine not loaded.</p>`;
    const opt = (list, cur) => list.map((l, i) => `<option value="${i}"${i === (cur | 0) ? " selected" : ""}>${esc(l)}</option>`).join("");
    const sel = (id, k, list) => `<select data-rp="script.${id}.${k}">${opt(list, T.get("script." + id + "." + k))}</select>`;
    const num = (id, k, step, w = 4) => `<input type="number" step="${step}" style="width:${w}em" data-rp="script.${id}.${k}" value="${fmt(T.get("script." + id + "." + k))}">`;
    const kinds = Object.keys(FT.KINDS || {}), snds = Object.keys(FT.sampleBank || {});
    let html = `<p class="ce-note">Rules change what happens in a match: <b>WHEN</b> something happens, <b>IF</b> it matches, <b>THEN</b> do something. They run inside the game (so online players need the same saved rules), react only to real game events (never to each other), and are reproducible: "chance" is the same for the same match. <b>▶ Test</b> runs a rule's action on your fighter now. A card glows when its rule fires.</p>`;
    html += `<div class="ce-bar"><button data-a="rulenew">＋ New rule</button> ${RECIPES.map(([n, d], i) => `<button data-a="rulerecipe" data-i="${i}" title="${esc(d)}">＋ ${esc(n)}</button>`).join("")}</div>`;
    const ids = ruleIds();
    if (!ids.length) html += `<p class="ce-empty">No rules yet. Start with ＋ New rule or one of the examples.</p>`;
    for (const id of ids) {
      const r = Sc.RULES[id] || Sc.RULE_DEFAULTS, W = Sc.WHEN[r.when | 0] || {}, D = Sc.DO[r.do | 0] || {};
      const whenX = W.timer ? ` every ${num(id, "every", .5)} s` : "";
      let ifs = W.place ? `<span class="ce-dim">at the spot where it happened</span>` : `${sel(id, "who", ["anyone", "Harrison", "Canary", "Janny"])}${W.other ? " " + sel(id, "side", ["is the one it happened to", "caused it"]) : W.timer || W.start ? " <span class=ce-dim>(each fighter)</span>" : ""}`;
      if (W.num) ifs += ` · ${esc(W.numLabel)} ≥ ${num(id, "min", 1, 3.5)}`;
      ifs += ` · chance ${num(id, "chance", 5, 4.5)}% · wait ${num(id, "cool", 10, 4)} frames between`;
      let then = sel(id, "do", Sc.DO.map(x => x.label));
      if (D.amt) then += ` ${num(id, "amt", 1, 4)} ${esc(D.amt)}`;
      if (D.kind) then += ` ${sel(id, "kind", kinds.map(R.propName))}`;
      if (D.fx) then += ` ${sel(id, "fx", Sc.FX)}`;
      if (D.snd) then += ` ${sel(id, "snd", snds)}`;
      if (D.msg) then += ` ${sel(id, "msg", Sc.MSG)}`;
      if (D.key !== "none") then += ` → ${sel(id, "to", W.place ? ["the spot", "the spot", "everyone", "the spot"] : ["that fighter", W.other ? "the other fighter" : "the other fighter (if any)", "everyone", "that fighter's opponents"])}`;
      html += `<div class="ce-rule${r.on ? "" : " ce-off"}${changedUnder("script." + id + ".") ? " ce-chg" : ""}" data-rule="${id}">
        <div class="ce-rhead"><b>Rule ${esc(id.slice(1))}</b> <span class="ce-fired"></span>
          <label><input type="checkbox" data-rp="script.${id}.on"${r.on ? " checked" : ""}> on</label>
          <button data-a="ruletest" data-id="${id}" title="Run the action on your fighter now">▶ Test</button><button data-a="ruledel" data-id="${id}" title="Delete rule">✕</button></div>
        <div class="ce-blk ce-when"><i>WHEN</i> ${sel(id, "when", Sc.WHEN.map(x => x.label))}${whenX}</div>
        <div class="ce-blk ce-if"><i>IF</i> ${ifs}</div>
        <div class="ce-blk ce-then"><i>THEN</i> ${then}</div></div>`;
    }
    return html;
  }
  // ---- Abilities: the supernatural powers and specials in one place, a bench to try them, and custom
  // "taunt powers" (rules whose WHEN is a taunt), so a new power can be authored without code.
  function abilitiesHtml() {
    const f = me(), playing = f && Game.mode === "match" ? f.char : null, Sc = SC();
    const hooks = Sc ? ["taunt", "power", "special"].map(k => Sc.WHEN.findIndex(x => x.key === k)) : [];
    const powers = ruleIds().filter(id => hooks.includes(Sc.RULES[id]?.when | 0));
    let html = `<p class="ce-note">Supernatural powers: <b>Time stop</b> (Canary, Janny: hold Ability to charge, release to stop time), <b>Momentum</b> (Harrison), Janny's <b>sticky notes</b> (code, not yet editable here), and the <b>specials</b> every fighter shares. Changes apply in play at once. These are gameplay values: online players need the same saved file.</p>`;
    html += `<div class="ce-bar">${Object.entries(PCHARS).map(([c, n]) => `<button data-a="abpractice" data-c="${c}"${c === playing ? ' class="ce-on"' : ""}>Practice as ${esc(n)}</button>`).join("")}</div>`;
    html += `<div class="ce-bar"><button data-a="abcharge" title="Fill your time-stop charge to the maximum">⚡ Full time-stop charge</button> <button data-tab="vfx">Lens effects (VFX)</button> <button data-tab="sounds">Ability sounds</button></div>`;
    html += `<details open class="ce-group"><summary>Custom powers (${powers.length})</summary><p class="ce-note ce-gnote">Custom powers are rules that fire when a fighter uses a supernatural power (time stop, momentum exchange, sticky throw/recall), a special, or taunts (Canary). Choose who has it under IF, what it adds under THEN, and the wait between uses as its cooldown.</p>${powers.map(id => `<div class="ce-chline"><b>Rule ${esc(id.slice(1))}</b> ${esc(Sc.WHEN[Sc.RULES[id].when | 0]?.label || "")} → ${esc(Sc.DO[Sc.RULES[id].do | 0]?.label || "")} ${Sc.RULES[id].on ? "" : "<i>(off)</i>"}</div>`).join("")}<button data-a="abpower">＋ New custom power</button> <button data-tab="rules">Edit in Rules</button></details>`;
    html += groupsHtml(R.abilityGroups("canary"));
    return html;
  }
  // ---- Physics tab: loose-object motion, material strength, breakable surfaces, and a test bench.
  // Test objects are created in the running match only (not in the level layout) and are never saved.
  function physicsHtml() {
    const kinds = Object.keys(FT.KINDS || {}).filter(k => !["debris", "led", "stickyNote", "cushionBody"].includes(k)), f = me();
    const tests = (Game.world?.props || []).filter(p => p.editorTest && !p.dead).length;
    return `<p class="ce-note">How objects move and break. Each kind's own weight, durability, bounce and friction are in <button data-tab="objects">Objects</button>; fighters' gravity, jumps and air control are in <button data-tab="char">Character</button>. Physics changes affect the simulation, so online players need the same saved values.</p>
      <details open class="ce-group"><summary>Test bench</summary><p class="ce-note ce-gnote">${f && Game.mode === "match" ? "Drops or throws an object next to your fighter to try the values. Test objects are not part of the level and are never saved." : "Start Practice to use the test bench."}</p>
        <div class="ce-bar"><select data-a="tkind">${kinds.map(k => `<option value="${k}"${k === S.tkind ? " selected" : ""}>${esc(R.propName(k))}</option>`).join("")}</select>
        <button data-a="tdrop" title="Create it 300 px above your fighter">⤓ Drop</button><button data-a="tthrow" title="Throw it forward from your fighter">➚ Throw</button>
        <label title="Throw speed">speed <input type="number" data-a="tspeed" value="${S.tspeed}" min="1" max="40" step="1" style="width:56px"></label>
        <button data-a="tclear"${tests ? "" : " disabled"}>Clear test objects (${tests})</button></div></details>`
      + groupsHtml(R.physicsGroups());
  }
  function testProp(mode) {
    const f = me(), w = Game.world; if (!f || !w || Game.mode !== "match") { flash("Start Practice first."); return; }
    const face = f.face || 1, kind = S.tkind;
    const o = w.addProp(kind, f.x + face * (mode === "drop" ? 70 : 40), f.y - (mode === "drop" ? 300 : f.h + 10)); if (!o) return;
    o.editorTest = true;
    if (mode === "throw") { o.vx = face * S.tspeed; o.vy = -S.tspeed * .45; o.av = face * .15; }
    o.grounded = false; o.ground = null; o.room = w.roomAt(o.x, o.y - o.h / 2);
    if (Game.paused) { Game.paused = false; refreshHeader(); }
    render();
  }
  // ---- World tab: level geometry (platforms and walls), collision overlay, rooms.
  // plat.<set>.<i>.<x0|x1|y0|y1> and solid.<set>.<i>.<...> change the layout (campus.js plats / solids) and, for the
  // layout being played, the running match: collision, ledge anchors and the baked room art.
  const GEO = /^(plat|solid)\.(\w+)\.(\d+)\.([xy][01])$/;
  const geoList = (type, set) => (FT.CampusSet ? FT.CampusSet[set]?.[type === "plat" ? "plats" : "solids"] : FT.campus?.[type === "plat" ? "plats" : "solids"]) || [];
  const geoOrig = (type, set, i) => ["x0", "x1", "y0", "y1"].map(k => T.original(`${type}.${set}.${i}.${k}`));
  // Match campus: Suncrest is Northfield mirrored. Platforms mirror as {x0: T-x1, x1: T-x0, y0: y1, y1: y0}; walls as
  // {x0: T-x1, x1: T-x0} with the same y. The twin is found from code-default geometry so it survives edits.
  function twinGeo(type, set, i) {
    const TOTAL = TOTALX(); if (set !== "match" || !TOTAL) return -1;
    const [a0, a1, b0, b1] = geoOrig(type, set, i), L = geoList(type, set);
    for (let j = 0; j < L.length; j++) {
      if (j === +i) continue;
      const [c0, c1, d0, d1] = geoOrig(type, set, j);
      if (Math.abs(c0 - (TOTAL - a1)) < .5 && Math.abs(c1 - (TOTAL - a0)) < .5 && (type === "plat" ? d0 === b1 && d1 === b0 : d0 === b0 && d1 === b1)) return j;
    }
    return -1;
  }
  function twinGeoValue(type, field, v) {
    const TOTAL = TOTALX(), mirrorF = { x0: "x1", x1: "x0", y0: type === "plat" ? "y1" : "y0", y1: type === "plat" ? "y0" : "y1" }[field];
    return [mirrorF, field[0] === "x" ? TOTAL - v : v];
  }
  function setGeo(p, v) {
    const [, type, set, i, field] = GEO.exec(p), j = S.mirror ? twinGeo(type, set, +i) : -1, pairs = [[p, v]];
    if (j >= 0 && v !== null) { const [f2, v2] = twinGeoValue(type, field, v); pairs.push([`${type}.${set}.${j}.${f2}`, v2]); }
    else if (j >= 0) { const [f2] = twinGeoValue(type, field, 0); pairs.push([`${type}.${set}.${j}.${f2}`, null]); }
    const batch = [];
    for (const [q, val] of pairs) { if (locked(q)) continue; const before = q in S.exp ? S.exp[q] : undefined; setExp(q, val === null ? (q in S.saved.values ? def(q) : null) : val, false, false); const after = q in S.exp ? S.exp[q] : undefined; if (!near(before, after) || (before === undefined) !== (after === undefined)) batch.push({ p: q, before, after }); }
    if (batch.length) { S.undo.push(batch.length === 1 ? batch[0] : { batch }); S.redo = []; refreshHeader(); }
  }
  // Bring the running match in line with the layout after a geometry change.
  function syncGeo(p) {
    const [, type, set, i, field] = GEO.exec(p), w = Game.world, src = geoList(type, set)[+i];
    if (!src || set !== campusSet() || !w) return;
    if (type === "plat") { const sp = w.staticPlats?.[+i]; if (sp) sp[field] = src[field]; if (w.buildAnchors) w.anchors = w.buildAnchors(); }
    else if (w.buildGrid) w.grid = w.buildGrid();
    const o = geoOrig(type, set, +i), xs = [src.x0, src.x1, o[0], o[1]], ys = [src.y0, src.y1, o[2], o[3]];
    const X0 = Math.min(...xs) - 40, X1 = Math.max(...xs) + 40, Y0 = Math.min(...ys) - 40, Y1 = Math.max(...ys) + 40;
    for (const r of FT.campus?.rooms || []) if (r.x1 >= X0 && r.x0 <= X1 && r.y1 >= Y0 && r.y0 <= Y1) FT.PixCampus?.evictRoom?.(r.id);
  }
  function geoGroups(type, set, i) {
    const o = geoOrig(type, set, i), it = (k, name, help) => ({ path: `${type}.${set}.${i}.${k}`, name, help, unit: "px", min: Math.round(o[["x0", "x1", "y0", "y1"].indexOf(k)] - 800), max: Math.round(o[["x0", "x1", "y0", "y1"].indexOf(k)] + 800), step: 1 });
    return [{ group: type === "plat" ? "Platform ends" : "Block edges", note: (type === "plat" ? "A platform is a one-way surface from (x0, y0) to (x1, y1); different heights make a slope (stairs, bleachers)." : "A solid block from (x0, y0) to (x1, y1). y grows downwards; the ground floor is y = 0.") + (twinGeo(type, set, i) >= 0 && S.mirror ? " The mirrored twin on the other school moves with it." : ""),
      items: type === "plat" ? [it("x0", "Left end x", "World x of the left end."), it("x1", "Right end x", "World x of the right end."), it("y0", "Left end height (y)", "Surface y at the left end (smaller = higher)."), it("y1", "Right end height (y)", "Surface y at the right end.")]
        : [it("x0", "Left edge x", ""), it("x1", "Right edge x", ""), it("y0", "Top y", "Smaller = higher."), it("y1", "Bottom y", "")] }];
  }
  function geoName(type, set, i) { const g = geoList(type, set)[i]; return type === "plat" ? `Platform #${i}${g?.kind ? " (" + g.kind + ")" : ""}` : `Block #${i}${g?.mat || g?.kind ? " (" + [g.mat, g.kind].filter(Boolean).join(" ") + ")" : ""}`; }
  function goRoom(id) {
    const f = me(), r = FT.campus?.rooms?.[id]; if (!f || !r || Game.mode !== "match") { flash("Start Practice first."); return; }
    Object.assign(f, { x: Math.round((r.x0 + r.x1) / 2), y: r.y1 - 2, vx: 0, vy: 0, grounded: false, ground: null, room: id });
    flash("Moved to " + (r.name || "room " + id));
  }
  function worldHtml() {
    const set = campusSet(), e = S.sel && (S.sel.type === "plat" || S.sel.type === "solid") ? S.sel : null, q = S.search.toLowerCase();
    let html = `<p class="ce-note">Level geometry. With this tab open you can click platforms and walls in the game. Edits change what fighters, objects and bots stand on and collide with, at once, and are saved like any other value. Most platform art (shelves, sinks, bleachers, stairs) is part of the room decoration and stays where it is: the yellow overlay shows the real surfaces.</p>
      <div class="ce-bar"><label><input type="checkbox" data-a="geoshow"${S.geoShow ? " checked" : ""}> Show collision geometry</label></div>`;
    if (e) html += `<div class="ce-crumb"><b>${esc(geoName(e.type, set, e.id))}</b> <button data-a="geoclear">✕</button></div>` + groupsHtml(geoGroups(e.type, set, e.id));
    else html += `<p class="ce-empty">Click a platform (yellow) or a wall/floor (blue) in the game.</p>`;
    const edited = [...new Set([...Object.keys(S.exp), ...Object.keys(S.saved.values)].filter(p => GEO.test(p)).map(p => p.split(".").slice(0, 3).join(".")))];
    if (edited.length) html += `<details open class="ce-group"><summary>Edited geometry (${edited.length})</summary><div class="ce-list">${edited.map(k => { const [type, s2, i] = k.split("."); return `<button data-geosel="${type}.${i}"${s2 !== set ? " disabled" : ""}>${esc(geoName(type, s2, +i))}<small>${esc(s2)}</small></button>`; }).join("")}</div></details>`;
    const rooms = (FT.campus?.rooms || []).filter(r => !q || (r.name || "").toLowerCase().includes(q));
    html += `<details class="ce-group"${q ? " open" : ""}><summary>Rooms (${rooms.length})</summary><div class="ce-list">${rooms.map(r => `<button data-goroom="${r.id}"><b>${esc(r.name || "Room " + r.id)}</b><small>${r.outdoor ? "outdoor" : r.theme || ""} · x ${r.x0}–${r.x1}</small></button>`).join("")}</div></details>`;
    return html;
  }
  function drawGeo(c, X, Y, dpr) {
    const set = campusSet();
    c.lineWidth = 1.5 * dpr;
    c.strokeStyle = "rgba(120,180,255,.75)"; for (const s of geoList("solid", set)) c.strokeRect(X(s.x0), Y(s.y0), X(s.x1) - X(s.x0), Y(s.y1) - Y(s.y0));
    c.strokeStyle = "rgba(255,210,80,.95)"; c.lineWidth = 2.5 * dpr;
    for (const p of geoList("plat", set)) { c.beginPath(); c.moveTo(X(p.x0), Y(p.y0)); c.lineTo(X(p.x1), Y(p.y1)); c.stroke(); }
  }
  // ---- Look tab: character colours (look.* paths; a colour is stored as the number 0xRRGGBB) ----
  function lookHtml() {
    const chars = `<div class="ce-bar ce-pchars">${Object.entries(PCHARS).map(([c, n]) => `<button data-lchar="${c}"${c === S.lchar ? ' class="ce-on"' : ""}>${esc(n)}</button>`).join("")}</div>`;
    const playing = me()?.char, f = me();
    const tip = !f || Game.mode !== "match" ? `<button data-a="lpractice">Practice as ${esc(PCHARS[S.lchar])}</button> to see the colours on a fighter.` : playing !== S.lchar ? `You are playing ${esc(PCHARS[playing] || playing)}. <button data-a="lpractice">Practice as ${esc(PCHARS[S.lchar])}</button>` : "Changes show on your fighter immediately (the other school uses the second uniform).";
    const fx = lookFx[S.lchar];
    if (!fx) setTimeout(() => measureLook(S.lchar), 0);
    let groups = R.lookGroups(S.lchar), quiet = [];
    if (fx instanceof Set) { groups = groups.map(g => { quiet.push(...g.items.filter(i => !fx.has(i.path))); return { ...g, items: g.items.filter(i => fx.has(i.path)) }; }).filter(g => g.items.length); }
    const status = fx instanceof Set ? `Showing the ${groups.reduce((n, g) => n + g.items.length, 0)} colours that visibly change ${esc(PCHARS[S.lchar])}'s sprite (measured on both uniforms, standing and mid-attack).` : fx === "busy" ? "Measuring which colours show on the sprite…" : "";
    return chars + `<p class="ce-note">Character colours. Each fighter's sprite is drawn from these palettes; a change shows at once, in play and in every pose. ${tip}</p><p class="ce-note">${status}</p>` + groupsHtml(groups)
      + (quiet.length ? `<details class="ce-group ce-quiet"><summary>No visible change in the measured frames (${quiet.length})</summary><p class="ce-note ce-gnote">Unused by the current sprite art, or only seen in rare frames (other facings, expressions).</p>${quiet.map(row).join("")}</details>` : "");
  }
  // Which colours actually change a character's sprite: draw it, recolour one entry magenta, compare, put it back.
  const lookFx = {};
  function measureLook(ch) {
    const f = me(); if (lookFx[ch] || !f || !FT.drawFighter) return;
    lookFx[ch] = "busy";
    const items = R.lookGroups(ch).flatMap(g => g.items), used = new Set();
    const hash = () => { let h = 0; for (const uniform of [0, 1]) for (const st of [{ state: "stand" }, { state: "attack", move: "5M", sf: 8, chain: [] }]) {
      const c = FT.drawFighter(null, { ...f, char: ch, uniform, ...st }, { anim: {}, externalSmear: true }).sprite?.cv; if (!c) continue;
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 3) h = (h * 31 + d[i]) | 0; } return h; };
    let h0; try { h0 = hash(); } catch (_) { delete lookFx[ch]; return; }
    let i = 0;
    const step = () => {
      const t = performance.now();
      while (i < items.length && performance.now() - t < 25) {
        const p = items[i++].path, v = T.get(p), clean = v === T.original(p);
        T.set(p, v === 0xff00ff ? 0x00ff00 : 0xff00ff); const changed = hash() !== h0;
        if (clean) T.reset(p); else T.set(p, v);
        if (changed) used.add(p);
      }
      if (i < items.length) return setTimeout(step, 0);
      lookFx[ch] = used; if (S.tab === "look" && S.lchar === ch) render();
    };
    setTimeout(step, 0);
  }
  // ---- Assets tab: catalogue of the game's art and sound assets, where they live and which tool edits them ----
  const TOOLS = [["art-studio.html", "Art Studio", "pixel editor for object art (layers, palette, save to art-studio-library.json)"], ["art-studio-room.html", "Room art studio", "room scenes and their assets"],
    ["art-direction.html", "Art direction", "palettes and aesthetic checks"], ["lab.html", "Pose lab", "the character rig in isolation"], ["supernatural-lab.html", "Supernatural lab", "ability effects"], ["yomotion-lab.html", "YO-motion lab", "time effects"]];
  // Same art choice as the renderer (pixcampus.js drawProp), so the count is the number of objects drawn with this art.
  function artKeyOf(p) {
    const bank = FT.StudioAssets || {}, ik = ["can", "paint", "book"].includes(p.kind) ? `${p.kind}:${(p.id || 0) % (p.kind === "book" ? 4 : 3)}` : null;
    return bank[ik] ? ik : p.kind === "vending" ? `vending:${p.school ?? 0}` : p.variant && bank[`${p.kind}:${p.variant}`] ? `${p.kind}:${p.variant}` : bank[`${p.kind}:default`] ? `${p.kind}:default` : p.kind;
  }
  const propCount = key => (Game.world?.props || []).filter(p => !p.dead && artKeyOf(p) === key).length;
  function assetsHtml() {
    const q = S.search.toLowerCase(), SA = FT.StudioAssets || {}, A = FT.CanaryArt, NG = FT.NewGirlArt, RA = FT.RoomArtData;
    const props = Object.entries(SA).filter(([k]) => !q || k.toLowerCase().includes(q));
    const inLevel = !!Game.world;
    let html = `<p class="ce-note">Every piece of art and sound the game ships with, where it is stored, and the tool that edits it. Thumbnails are the real game data.</p>`;
    html += `<details open class="ce-group"><summary>Object art (${props.length})</summary><p class="ce-note ce-gnote">Source: <code>docs/art-studio-library.json</code> → built into <code>docs/js/art-studio-assets.js</code> by <code>node tools/art/studio.cjs build</code>. ${inLevel ? "The number is how many are in the current level." : "Start a match to see how many are in the level."}</p><div class="ce-assets">${props.map(([k, a]) => {
      const kind = k.split(":")[0], n = inLevel ? propCount(k) : null;
      return `<div class="ce-asset"><canvas data-thumb="${esc(k)}" width="${a.w}" height="${a.h}"></canvas><b>${esc(k)}</b><small>${a.w}×${a.h} · ${a.palette.length} colours${n !== null ? " · " + n + " in level" : ""}</small>${FT.KINDS?.[kind] ? `<button data-okind="${esc(kind)}" title="Weight, durability, bounce, friction and placement">Physics & placement</button>` : ""}</div>`;
    }).join("")}</div><a class="ce-link" href="art-studio.html" target="_blank" rel="noopener">Open Art Studio ↗</a></details>`;
    const chars = [["Canary", `${Object.keys(A?.HEADS || {}).length} head views, ${Object.keys(A?.parts || {}).length} body/garment parts`, "docs/js/canary-art.js"],
      ["Harrison", `${Object.keys(FT.MaleArt?.rows || {}).length} body rows, ${Object.keys(FT.MaleArt?.heads || {}).length} head sets, ${Object.keys(FT.MaleArt?.palettes || {}).length} school palettes; helmet: ${FT.WoodHelmetArt?.views?.length || 0} views`, "docs/js/canary-art.js (MaleArt, WoodHelmetArt)"],
      ["Janny", `${NG?.views?.length || 0} views × ${NG?.expressions?.length || 0} expressions`, "docs/js/new-girl-art.js"]];
    if (!q || "character canary harrison janny".includes(q)) html += `<details open class="ce-group"><summary>Character art</summary><p class="ce-note ce-gnote">Colours are editable in the <button data-tab="look">Look</button> tab; poses in <button data-tab="poses">Poses</button> and <button data-tab="actions">Actions</button>. The pixel shapes themselves are code-generated art files.</p>${chars.map(([n, what, src]) => `<div class="ce-assetrow"><b>${n}</b> ${esc(what)}<br><small><code>${esc(src)}</code></small></div>`).join("")}</details>`;
    if (RA && (!q || "room scene".includes(q))) html += `<details class="ce-group"><summary>Room art (${Object.keys(RA.scenes || {}).length} scenes, ${Object.keys(RA.assets || {}).length} assets)</summary><div class="ce-assetrow">${Object.keys(RA.scenes || {}).map(esc).join(", ")}</div><a class="ce-link" href="art-studio-room.html" target="_blank" rel="noopener">Open Room art studio ↗</a></details>`;
    const snd = Object.keys(FT.sampleBank || {});
    if (!q || "sound audio".includes(q)) html += `<details class="ce-group"><summary>Sounds (${snd.length})</summary><p class="ce-note ce-gnote">Source: <code>docs/js/sample-bank.js</code> and <code>docs/audio/</code>. Volume, pitch and variation per sound: <button data-tab="sounds">Audio Workshop</button>.</p></details>`;
    html += `<details open class="ce-group"><summary>Tools</summary>${TOOLS.map(([href, n, what]) => `<div class="ce-assetrow"><a class="ce-link" href="${href}" target="_blank" rel="noopener">${n} ↗</a> <small>${esc(what)}</small></div>`).join("")}</details>`;
    return html;
  }
  function drawThumbs() {
    for (const cv of dock.querySelectorAll("canvas[data-thumb]")) {
      const a = FT.StudioAssets?.[cv.dataset.thumb]; if (!a) continue;
      const c = cv.getContext("2d"), img = c.createImageData(a.w, a.h);
      a.rows.forEach((row, y) => row.forEach((i, x) => { if (!i) return; const h = a.palette[i - 1], o = (y * a.w + x) * 4; img.data[o] = parseInt(h.slice(1, 3), 16); img.data[o + 1] = parseInt(h.slice(3, 5), 16); img.data[o + 2] = parseInt(h.slice(5, 7), 16); img.data[o + 3] = 255; }));
      c.putImageData(img, 0, 0);
    }
  }
  // ---- Actions tab: the shared pose library (locomotion cycles, traversal, throws, stances, specials, vents) ----
  // Every pose here is read by the game when it builds a frame, so an edit shows everywhere the pose is used.
  // The fighter is frozen (game paused) and drawn with the chosen pose through CanaryAnim.setPreview.
  const LIB_GROUPS = [["P", "Stances, reactions, throws & getups"], ["M", "Movement & traversal"], ["SP", "Special moves"],
    ["RUN_CYCLE", "Run cycle"], ["JOG_CYCLE", "Jog cycle"], ["WALK_CYCLE", "Walk cycle"], ["SPRINT_DRIVE", "Sprint drive"], ["CARRY_RUN_CYCLE", "Carry run"],
    ["CLIMB_CYCLE", "Climb cycle"], ["CRAWL_CYCLE", "Crawl cycle"], ["SHUFFLE_CYCLE", "Guard shuffle"], ["REV_CYCLE", "Backpedal"], ["vent", "Vent poses"]];
  const libAll = () => CA()?.POSE_LIBRARY || {};
  const isCycle = g => Array.isArray(libAll()[g]);
  const libPre = (g = S.agroup, n = S.aname) => "anim.lib." + g + "." + n + ".";
  const libPose = () => S.agroup != null && S.aname != null ? libAll()[S.agroup]?.[S.aname] : null;
  const usage = (g, n) => FT.PoseUsage?.[g + "." + n];
  const WHO = { dummy: "H", canary: "C", janny: "J" };
  function usageBadge(g, n) {
    const u = usage(g, n); if (!u) return "";
    return u.length ? `<small class="ce-seen" title="Seen in sampled play by ${u.map(c => PCHARS[c]).join(", ")}">${u.map(c => WHO[c] || c).join("")}</small>` : `<small class="ce-unseen" title="Not seen in the sampled matches (rare state, or copied at load)">·</small>`;
  }
  function actHold() {
    const f = me();
    if (!f || Game.mode !== "match") { flash("Start a match or practice first (Practice button)."); return false; }
    if (!libPose()) return false;
    if (!H.snap) { H.f = f; H.snap = {}; }
    CA().setPreview(f, () => libPose()); Game.paused = true; refreshHeader(); return true;
  }
  function actLoop() {
    if (H.loop) { clearInterval(H.loop); H.loop = 0; render(); return; }
    if (!isCycle(S.agroup) || !actHold()) return;
    const fps = Number($('[data-a="aloopspeed"]')?.value || 10), n = libAll()[S.agroup].length;
    H.loop = setInterval(() => { S.aname = (Number(S.aname) + 1) % n; const el = $(".ce-pinfo"); if (el) el.textContent = "Looping frame " + S.aname + " / " + (n - 1); }, 1000 / fps);
    render();
  }
  function actionsHtml() {
    const L = libAll(), q = S.search.toLowerCase();
    if (!L.P) return `<p class="ce-empty">Pose library not loaded.</p>`;
    const intro = `<p class="ce-note">The shared pose library: everything that is not an attack key. Stances, hit reactions, throws, getups, rolls, traversal, climbing, crawling, specials and the locomotion cycles. All three fighters read these poses, so an edit changes every place a pose is used. Letters show who was seen using it in sampled play (H Harrison, C Canary, J Janny).</p>`;
    if (S.agroup == null) {
      const cycles = LIB_GROUPS.filter(([g, label]) => L[g] && isCycle(g) && (!q || (g + " " + label).toLowerCase().includes(q)));
      const cyc = cycles.length ? `<details open class="ce-group"><summary>Cycles: run, walk, climb, crawl (${cycles.length})</summary><div class="ce-list">${cycles.map(([g, label]) => `<button data-agroup="${g}" data-aname="0"${changedUnder("anim.lib." + g + ".") ? ' class="ce-chg"' : ""}><b>${esc(label)}</b> <small>${L[g].length} frames</small>${usageBadge(g, 0)}</button>`).join("")}</div></details>` : "";
      return intro + cyc + LIB_GROUPS.filter(([g]) => L[g] && !isCycle(g)).map(([g, label]) => {
        const names = Object.keys(L[g]);
        const hit = names.filter(n => !q || (n + " " + label).toLowerCase().includes(q));
        if (!hit.length) return "";
        return `<details class="ce-group"${q ? " open" : ""}><summary>${esc(label)} (${hit.length})</summary><div class="ce-list">${hit.map(n => `<button data-agroup="${g}" data-aname="${esc(n)}"${changedUnder(libPre(g, n)) ? ' class="ce-chg"' : ""}><b>${esc(n)}</b>${usageBadge(g, n)}</button>`).join("")}</div></details>`;
      }).join("");
    }
    const label = LIB_GROUPS.find(([g]) => g === S.agroup)?.[1] || S.agroup, cyc = isCycle(S.agroup), u = usage(S.agroup, S.aname);
    const f = me(), practice = !f || Game.mode !== "match" ? `<p class="ce-note">Start Practice to see the pose on a fighter: <button data-a="ppractice">Practice</button></p>` : "";
    return `<div class="ce-crumb"><button data-a="aback">← Pose library</button> <b>${esc(label)} · ${cyc ? "frame " + esc(S.aname) : esc(S.aname)}</b></div>${practice}
      <p class="ce-note">${u ? (u.length ? "Seen in play by <b>" + u.map(c => esc(PCHARS[c])).join(", ") + "</b>." : "Not seen in the sampled matches (rare state).") : ""} Shown on your own fighter while held; the game is paused.${libPose()?.ground === false ? " This pose is airborne/hanging, so it may float above the floor in the preview." : ""}</p>
      <div class="ce-magwrap"><canvas class="ce-mag" width="720" height="540" title="Live, magnified copy of the game view around your fighter"></canvas>
        <div class="ce-magopts"><label title="Drag the pelvis, chest, hands and feet"><input type="checkbox" data-a="phandles"${H.handles ? " checked" : ""}> Handles</label>
        <select data-a="pzoom" title="Magnifier zoom">${[2, 3, 4, 6].map(z => `<option value="${z}"${z === H.zoom ? " selected" : ""}>${z}×</option>`).join("")}</select></div></div>
      ${cyc ? `<div class="ce-keys">${libAll()[S.agroup].map((_, i) => `<button data-aframe="${i}"${String(i) === String(S.aname) ? ' class="ce-on"' : ""}${changedUnder(libPre(S.agroup, i)) ? ' style="text-decoration:underline"' : ""}>${i}</button>`).join("")}</div>` : ""}
      <div class="ce-bar ce-pbar"><button data-a="ahold">${H.snap ? "■ Stop holding" : "❚❚ Hold pose"}</button>${cyc ? `<button data-a="aloop" title="Play the cycle (presentation only)">${H.loop ? "■ Stop" : "⟳ Play cycle"}</button><select data-a="aloopspeed" title="Frames per second">${[4, 8, 10, 15].map(v => `<option${v === 10 ? " selected" : ""}>${v}</option>`).join("")}</select>` : ""}<button data-a="acopy" title="Copy this pose's values">Copy</button><button data-a="apaste" title="Paste copied values onto this pose"${S.aclip ? "" : " disabled"}>Paste</button></div>
      <div class="ce-pinfo ce-note">${H.snap ? (H.loop ? "Looping" : "Holding: drag the handles in the magnifier or use the sliders.") : "Not holding."}</div>` + groupsHtml(R.libPoseGroups(libPre()));
  }
  // Copy/paste between library poses (any numeric field both poses have).
  function libCopy() { const pre = libPre(); S.aclip = {}; for (const gr of R.libPoseGroups(pre)) for (const it of gr.items) S.aclip[it.path.slice(pre.length)] = T.get(it.path); flash("Copied " + Object.keys(S.aclip).length + " values"); render(); }
  function libPaste() {
    if (!S.aclip) return; const pre = libPre(), batch = [];
    for (const [k, v] of Object.entries(S.aclip)) { const p = pre + k; if (!T.exists(p) || typeof T.get(p) !== "number" || locked(p)) continue; batch.push({ p, before: p in S.exp ? S.exp[p] : undefined }); setExp(p, v, false); batch[batch.length - 1].after = S.exp[p]; }
    const real = batch.filter(x => !near(x.before, x.after)); if (real.length) { S.undo.push({ batch: real }); S.redo = []; }
    flash("Pasted " + real.length + " values (Ctrl+Z undoes)"); render();
  }
  const keyButtons = mv => mv.keyNames.map((n, i) => `<button data-pkey="${i}" data-key-id="${esc(mv.keyIds?.[i] ?? String(i))}" title="${mv.frames[i] === null ? "Not shown at this attack's speed (another key lands on the same frame)" : "Freeze on this key"}"${mv.frames[i] === null ? " disabled" : ""}>${markedKeys.has(String(mv.keyIds?.[i]??i)) && selectedTrackId===S.pchar+"/"+mv.id+"/"+mv.src ? "✓ " : ""}${i + 1}. ${esc(n)}<small> · ${mv.frames[i] === null ? "hidden" : "f" + fmt(+mv.frames[i].toFixed(2))}</small></button>`).join("");
  function structureHtml(mv,k){
    if(mv.src!=="canary")return actionStructureHtml(mv,k);
    const key=mv.entries[k];if(!key)return "";
    const slots=CA().CANARY_EXTRA[mv.kid],originals=CA().CANARY_ORIGINAL[mv.kid];
    const added=key.id.startsWith("e");
    const button=(gap,label)=>slots["e"+gap] ? '<button data-a="pinsert" data-gap="'+gap+'">'+label+'</button>' : "";
    const buttons=added?button(key.sourceIndex,"Add in interval"):button(key.sourceIndex-1,"Insert before")+button(key.sourceIndex,"Insert after");
    const remove=added?`<button data-a="premoveextra" data-slot="${key.id}">Remove added key</button>`:originals[key.id]?`<button data-a="phideoriginal" data-slot="${key.id}">Remove original key</button>`:"";
    const hidden=CA().canaryEntries(mv.kid,true).filter(e=>e.hidden);
    const restore=hidden.map(e=>`<button data-a="prestoreoriginal" data-slot="${e.id}">Restore original #${Number(e.id)+1}</button>`).join("");
    const removed=Object.entries(slots).filter(([name,slot])=>!slot.enabled && (slot.created || Object.keys(S.saved.values).some(p=>p.startsWith("anim.canaryExtra."+mv.kid+"."+name+"."))));
    const restores=removed.map(([id])=>'<button data-a="paddextra" data-slot="'+id+'">Restore '+id+'</button>').join("");
    return '<div class="ce-pbar">'+buttons+remove+'<button data-a="pduplicate">Duplicate key</button></div><div class="ce-pbar">'+restore+restores+'</div><p class="ce-note">Added keys follow their original interval. Contact and stance timing stay anchored.</p>';
  }
  // The native pose set is shared; these additions and omissions are per move.
  function actionGaps(mv,region){
    const [start,end]=CA().actionBounds(mv.ch,mv.id)[region];if(end-start<=1)return [];
    const frames=[start,...mv.entries.filter(e=>e.region===region&&e.t!==null).map(e=>e.t),end].sort((a,b)=>a-b);
    return frames.slice(1).map((hi,i)=>({lo:frames[i],hi})).filter(g=>g.hi-g.lo>.0002);
  }
  function actionStructureHtml(mv,k){
    if(!mv.extraPre||mv.src==='recovery')return '';
    const key=mv.entries[k],C=CA(),slots=C.ACTION_EXTRA[mv.ch]?.[mv.id]||{};
    const add=['w','r'].filter(r=>actionGaps(mv,r).length).map(r=>`<button data-a="pactionadd" data-region="${r}">Insert ${r==='w'?'wind-up':'recovery'} key</button>`).join('');
    const remove=key?.extra?`<button data-a="pactionremove" data-slot="${key.id}">Remove added key</button>`:key?.region?`<button data-a="pactionhide" data-slot="${key.id}">Remove original from move</button>`:'';
    const restores=Object.entries(slots).filter(([id,slot])=>!slot.enabled&&(slot.created||Object.keys(S.saved.values).some(p=>p.startsWith(mv.extraPre+id+'.')))).map(([id])=>`<button data-a="pactionrestore" data-slot="${id}">Restore ${id}</button>`).join('');
    const original=Object.keys(C.ACTION_ORIGINAL[mv.ch]?.[mv.id]||{}).filter(id=>C.ACTION_ORIGINAL[mv.ch][mv.id][id].enabled===0).map(id=>({id})).map(e=>`<button data-a="pactionunhide" data-slot="${e.id}">Restore original ${esc(e.id)}</button>`).join('');
    return `<div class="ce-pbar">${add}${add?'<button data-a="pactiondup">Duplicate key</button>':''}${remove}</div><div class="ce-pbar">${original}${restores}</div><p class="ce-note">Structural edits here affect only this attack. Original shared poses are kept; all strike, release and stance anchors stay native. Very short intervals may have no whole frame for another key.</p>`;
  }
  function actionTimingGroups(mv,k){
    if(!mv.extraPre||mv.src==='recovery')return [];
    const e=mv.entries[k];if(!e?.extra)return [];
    const pre=mv.extraPre+e.id+'.';return [{group:'Added key timing',items:[
      {path:pre+'fraction',name:'Position',label:'Position',help:'Fraction of the wind-up or recovery interval. Keys can cross and retain their identity.',unit:'share',min:.01,max:.99,step:.01},
      {path:pre+'bias',name:'Transition bias',label:'Transition bias',help:'Below 1 arrives sooner; above 1 holds back.',unit:'×',min:.25,max:4,step:.05}
    ]}];
  }
  function insertActionKey(region,duplicate){
    const mv=pmv();if(!mv?.extraPre||mv.src==='recovery'||S.view!=='B')return flash('Switch to experiment B and select an attack.');
    const key=mv.entries[S.pkey],C=CA();
    if(!region)region=key?.region||(key?.t<=CA().actionBounds(mv.ch,mv.id).w[1]?'w':'r');
    let gaps=actionGaps(mv,region);if(!gaps.length){region=region==='w'?'r':'w';gaps=actionGaps(mv,region);}if(!gaps.length)return flash('No usable anticipation or recovery interval.');
    const selected=key?.t;
    // When a key is selected choose the closest following usable gap; otherwise choose the largest gap.
    const gap=key?.region===region?gaps.find(g=>Math.abs(g.lo-selected)<1e-6)||gaps.find(g=>Math.abs(g.hi-selected)<1e-6)||gaps.sort((a,b)=>b.hi-b.lo-(a.hi-a.lo))[0]:gaps.sort((a,b)=>b.hi-b.lo-(a.hi-a.lo))[0];
    const midpoint=(gap.lo+gap.hi)/2,integer=Math.round(midpoint),t=integer>gap.lo&&integer<gap.hi?integer:midpoint,[lo,hi]=C.actionBounds(mv.ch,mv.id)[region];
    const fraction=Math.max(.01,Math.min(.99,(t-lo)/(hi-lo))),slots=C.ACTION_EXTRA[mv.ch]?.[mv.id]||{};
    const used=new Set([...Object.keys(S.saved.values),...Object.keys(S.saved.meta),...Object.keys(S.exp)].filter(p=>p.startsWith(mv.extraPre)).map(p=>p.slice(mv.extraPre.length).split('.')[0]));
    let n=0,id;do{id=region+n++;}while(slots[id]?.enabled||slots[id]?.created||used.has(id));
    const slot=C.ensureActionExtra(mv.ch,mv.id,id),pre=mv.extraPre+id+'.';
    if(!slot)return flash('Could not allocate a key.');
    const sample=duplicate&&key?.extra?slots[key.id].pose:C.actionSample(mv.ch,mv.id,duplicate&&Number.isFinite(selected)?selected:lo+(hi-lo)*fraction);
    if(!sample)return flash('No native pose at that position.');
    const entries=[[pre+'created',1],[pre+'enabled',1],[pre+'fraction',fraction]];
    const flatten=(obj,path)=>{for(const [k,v] of Object.entries(obj)){if(typeof v==='number'&&Number.isFinite(v))entries.push([path+k,v]);else if(v&&typeof v==='object')flatten(v,path+k+'.');}};flatten(sample,pre+'pose.');
    const batch=entries.map(([p,v])=>change(p,v)).filter(Boolean);
    if(commit(batch,duplicate?'Duplicated move key':'Inserted move key'))structureSelection=id;
  }
  function editActionKey(id,enabled,original){
    const mv=pmv();if(!mv?.extraPre||mv.src==='recovery'||S.view!=='B')return flash('Switch to experiment B before changing keys.');
    const C=CA(),slot=original?C.ensureActionOriginal(mv.ch,mv.id,id):C.ACTION_EXTRA[mv.ch]?.[mv.id]?.[id];if(!slot)return;
    const path=original?`anim.actionOriginal.${mv.ch}.${mv.id}.${id}.enabled`:mv.extraPre+id+'.enabled';
    if(locked(path))return flash('Unlock the protected key values before changing this key.');
    if(enabled)structureSelection=id;setExp(path,enabled?1:0);
  }
  function insertKey(gap, duplicate) {
    const mv=pmv();
    if(mv?.src!=="canary" || S.view!=="B") return flash("Select a Canary attack in experiment B.");
    const slots=CA().CANARY_EXTRA[mv.kid];
    if(!slots["e"+gap]) return;
    let n=0, id;
    const root="anim.canaryExtra."+mv.kid+".";
    const used=new Set([...Object.keys(S.saved.values),...Object.keys(S.saved.meta),...Object.keys(S.exp)].filter(p=>p.startsWith(root)).map(p=>p.slice(root.length).split(".")[0]));
    do { id="e"+gap+(n?"_"+n:""); n++; } while(slots[id]?.enabled || slots[id]?.created || used.has(id));
    const slot=CA().ensureCanaryExtra(mv.kid,id);
    const taken=mv.entries.filter(e=>e.sourceIndex===gap&&e.id.startsWith("e")).map(e=>slots[e.id].fraction).sort((a,b)=>a-b);
    let fraction=slot.fraction;
    if(taken.includes(fraction)){
      const bounds=[.1,...taken,.9];
      let lo=bounds[0],hi=lo;
      for(let i=1;i<bounds.length;i++)if(bounds[i]-bounds[i-1]>hi-lo){lo=bounds[i-1];hi=bounds[i];}
      fraction=(lo+hi)/2;
    }
    const prefix=root+id+".", entries=[[prefix+"created",1],[prefix+"enabled",1],[prefix+"fraction",fraction]];
    if(duplicate) for(const [field,value] of Object.entries(readPose(mv,S.pkey))) {
      if(T.exists(prefix+"pose."+field)) entries.push([prefix+"pose."+field,value]);
    }
    const batch=entries.map(([p,v])=>change(p,v)).filter(Boolean);
    if(commit(batch,duplicate?"Duplicated key":"Inserted key")) structureSelection=id;
  }
  let poseClipboard=[], selectedTrackId="", markedKeys=new Set();
  function selection(mv) {
    const identity=S.pchar+"/"+mv.id+"/"+mv.src;
    if(selectedTrackId!==identity){selectedTrackId=identity;markedKeys.clear();}
    const ids=mv.frames.map((_,i)=>String(mv.keyIds?.[i]??i));
    return ids.map((id,k)=>({id,k})).filter(e=>markedKeys.has(e.id));
  }
  function poseFields(mv,k) {
    const prefix=mv.prefix(k);
    return keyGroups(mv,k).flatMap(group=>group.items).filter(it=>it.path.startsWith(prefix));
  }
  function readPose(mv,k) {
    return Object.fromEntries(poseFields(mv,k).map(it=>[it.path.slice(mv.prefix(k).length),T.get(it.path)]));
  }
  function clipboardBar(mv,k) {
    const marks=selection(mv);
    return '<div class="ce-pbar"><button data-a="pmark">'+(marks.some(e=>e.k===k)?"Unmark key":"Mark key")+'</button>'+
      (marks.length?'<button data-a="pclear">Clear '+marks.length+' marked</button>':'')+
      '<button data-a="pcopy">Copy '+(marks.length||1)+'</button><button data-a="ppaste" '+(poseClipboard.length?'':'disabled')+'>Paste poses</button></div>';
  }
  function clipboardAction(action){
    const mv=pmv();if(!mv)return;
    const selected=selection(mv), id=String(mv.keyIds?.[S.pkey]??S.pkey);
    if(action==="pmark"){if(markedKeys.has(id))markedKeys.delete(id);else markedKeys.add(id);}
    if(action==="pclear")markedKeys.clear();
    const keys=selected.length?selected.map(e=>e.k):[S.pkey];
    if(action==="pcopy"){poseClipboard=keys.map(k=>readPose(mv,k));flash("Copied "+keys.length+" pose(s) in timeline order.");}
    if(action==="ppaste"){
      if(S.view!=="B")return flash("Switch to experiment B before pasting.");
      if(poseClipboard.length!==1 && poseClipboard.length!==keys.length)return flash("Mark one destination per copied pose, or copy one pose to fill all marked keys.");
      const batch=[];
      keys.forEach((k,i)=>{
        const fields=poseClipboard[poseClipboard.length===1?0:i];
        for(const it of poseFields(mv,k)){
          const v=fields[it.path.slice(mv.prefix(k).length)];
          if(Number.isFinite(v)){const entry=change(it.path,v);if(entry)batch.push(entry);}
        }
      });
      if(!batch.length)return flash("No matching pose channels changed.");
      if(!commit(batch,"Pasted poses"))return;
      scheduleGhosts();
    }
    render();
  }
  let structureQueued=false,structureSelection=null;
  function queueStructure(){
    if(structureQueued)return;
    structureQueued=true;
    const move=S.pmove, ch=S.pchar;
    if(structureSelection===null)structureSelection=dock.querySelector(`[data-pkey="${S.pkey}"]`)?.dataset.keyId??null;
    queueMicrotask(()=>{
      structureQueued=false;const wanted=structureSelection;structureSelection=null;
      if(S.tab!=="poses"||S.pmove!==move||S.pchar!==ch)return;
      const mv=pmv();if(!mv?.keyIds||mv.src==="recovery")return;
      const i=mv.keyIds.indexOf(wanted);S.pkey=i>=0?i:Math.max(0,Math.min(S.pkey,mv.frames.length-1));
      if(H.snap&&!H.loop)holdKey(S.pkey);render();
    });
  }
  function editExtra(slot,enable){
    const mv=pmv();if(mv?.src!=="canary"||!CA().CANARY_EXTRA[mv.kid]?.[slot])return;
    if(S.view!=="B"){flash("Switch to experiment B before changing keys.");return;}
    const pre="anim.canaryExtra."+mv.kid+"."+slot+".";
    if(locked(pre+"enabled")||(!enable&&Object.keys(S.saved.meta).some(p=>p.startsWith(pre)&&locked(p)))){flash("Unlock the protected key values before removing this key.");return;}
    if(enable)structureSelection=slot;
    setExp(pre+"enabled",enable?1:0);
  }
  function editOriginal(id,enable){
    const mv=pmv();if(mv?.src!=="canary"||!CA().CANARY_ORIGINAL[mv.kid]?.[id])return;
    if(S.view!=="B"){flash("Switch to experiment B before changing keys.");return;}
    const path="anim.canaryOriginal."+mv.kid+"."+id+".enabled";
    if(locked(path)){flash("Unlock the protected key values before changing this key.");return;}
    if(enable)structureSelection=id;
    setExp(path,enable?1:0);
  }
  // After a timing change: new frame numbers on the key buttons, the held fighter moves to the key's new frame, and
  // the neighbouring timing sliders get their new limits. Batched; the panel itself is not rebuilt.
  let timingQueued = false;
  function queueTiming() {
    if (timingQueued) return; timingQueued = true;
    queueMicrotask(() => {
      timingQueued = false; const mv = S.tab === "poses" && pmv(); if (!mv || mv.src === "recovery") return;
      const el = $(".ce-keys");
      if(el&&mv.keyIds){
        const old=Array.from(el.querySelectorAll("[data-key-id]"),b=>b.dataset.keyId), wanted=old[S.pkey];
        if(old.join("|")!==mv.keyIds.join("|")){const i=mv.keyIds.indexOf(wanted);if(i>=0)S.pkey=i;if(H.snap&&!H.loop)holdKey(S.pkey);render();return;}
      }
      if (el) el.innerHTML = keyButtons(mv);
      for (const gr of [...R.timingGroups(mv),...actionTimingGroups(mv,S.pkey)]) for (const it of gr.items) { const row = dock.querySelector(`.ce-row[data-path="${CSS.escape(it.path)}"]`); if (!row) continue; for (const inp of row.querySelectorAll("input")) { inp.min = it.min; inp.max = it.max; } }
      if (H.snap && !H.loop && mv.frames[S.pkey] !== null) { H.sf = mv.frames[S.pkey]; holdApply(); holdInfo(); scheduleGhosts(); } else if (H.snap) holdInfo();
    });
  }

  // ------------------------------------------------------------ doors & ladders tab
  const LADDER_NAMES = { hatch: "Roof hatch ladder", fire: "Fire-escape ladder", rope: "Rope" };
  function levelHtml() {
    const e = findSel(S.sel), w = Game.world;
    let info = "";
    if (e?.type === "door") {
      const d = e.ref, st = w?.doorState?.(d);
      info = `<div class="ce-place"><b>${esc(describe(e))}</b><div class="ce-pinfo"><span class="ce-door-now">${doorNow(st, d)}</span><br><small>Between ${esc(FT.campus.rooms[d.a]?.name || "?")} and ${esc(FT.campus.rooms[d.b]?.name || "?")}</small></div>
        <div class="ce-pbar"><button data-a="dopen" title="Open it as if someone walked through">Open it</button><button data-a="drepair" title="Close it with full strength and new glass">Repair</button> <small>(this match only, for testing)</small></div>
        ${twinDoor(d) ? `<label class="ce-chk"><input type="checkbox" data-a="mirror"${S.mirror ? " checked" : ""}> Mirror on the other school: this door's own values also go to the matching ${esc(d.school === 1 ? "Northfield" : "Suncrest")} door, keeps the two sides fair</label>` : ""}</div>`
        + groupsHtml(R.doorOwnGroups(campusSet(), d.id));
    } else if (e?.type === "ladder") {
      const l = e.ref;
      info = `<div class="ce-place"><b>${esc(describe(e))}</b><div class="ce-pinfo">${Math.round(l.y1 - l.y0)} px tall (${(Math.round((l.y1 - l.y0) / 42 * 10) / 10)} m) · x ${Math.round((l.x0 + l.x1) / 2)}</div>
        ${twinLadder(e.id) >= 0 ? `<label class="ce-chk"><input type="checkbox" data-a="mirror"${S.mirror ? " checked" : ""}> Mirror on the other school: this ${l.kind === "rope" ? "rope" : "ladder"}'s own values also go to the matching one on the other side, keeps the two sides fair</label>` : ""}</div>`
        + groupsHtml(R.ladderOwnGroups(campusSet(), e.id, l.kind));
    }
    return info + `<div class="ce-ownlists">${ownListsHtml()}</div>` + `<p class="ce-note">Click a door, ladder or rope in the game to select it. The rules below apply to every door / ladder; a selected door, ladder or rope can also have its own values (above). Doors and ladders are part of the walls and roof, so moving, adding or removing them is not possible here yet.</p>`
      + groupsHtml(R.doorGroups()) + groupsHtml(R.climbGroups());
  }
  // The "doors / ladders with their own values" lists, redrawn whenever a door.* or ladder.* value changes
  // (typing, ⌂, undo/redo, A/B, discard, loading a version), batched to once per change.
  let ownListsQueued = false;
  function queueOwnLists() {
    if (ownListsQueued) return; ownListsQueued = true;
    queueMicrotask(() => { ownListsQueued = false; const el = S.tab === "level" && $(".ce-ownlists"); if (el) { const h = ownListsHtml(); if (el.innerHTML !== h) el.innerHTML = h; } });
  }
  function ownListsHtml() {
    const custom = (FT.campus?.doors || []).filter(d => d.rules && Object.keys(d.rules).length);
    const list = custom.length ? `<div class="ce-place"><b>Doors with their own values (${custom.length})</b>${custom.map(d => `<div class="ce-chline">${esc(describe({ type: "door", ref: d }).replace(" · door", ""))} <small>${esc(Object.entries(d.rules).map(([k, v]) => k === "locked" ? (v ? "locked" : "unlocked") : k + " " + fmt(v)).join(", "))}</small> <button data-a="seldoor" data-i="${d.id}">Select</button></div>`).join("")}</div>` : "";
    const lcus = climbsNow().map((l, i) => ({ l, i, r: ladderRules(l) })).filter(x => Object.keys(x.r).length);
    const llist = lcus.length ? `<div class="ce-place"><b>Ladders & ropes with their own values (${lcus.length})</b>${lcus.map(x => `<div class="ce-chline">${esc((LADDER_NAMES[x.l.kind] || "Ladder") + " at x " + Math.round((x.l.x0 + x.l.x1) / 2))} <small>${esc(Object.entries(x.r).map(([k, v]) => k + " " + fmt(v)).join(", "))}</small> <button data-a="selladder" data-i="${x.i}">Select</button></div>`).join("")}</div>` : "";
    return list + llist;
  }
  const doorNow = (st, d) => st ? `Now: ${esc(st.state)} · ${st.hp} of ${FT.doorRule(d, "hp")} hits left · glass ${st.glass ? "intact" : "broken"}${FT.doorRule(d, "locked") ? " · 🔒 locked" : ""}` : "";
  function doorLive() {   // keeps the selected door's status current while you play or tune
    const el = S.tab === "level" && $(".ce-door-now"), e = el && findSel(S.sel);
    if (e?.type === "door") { const t = doorNow(Game.world?.doorState?.(e.ref), e.ref); if (el.innerHTML !== t) el.innerHTML = t; }
  }
  setInterval(doorLive, 200);
  function doorTool(a) {
    const e = findSel(S.sel), w = Game.world; if (e?.type !== "door" || !w) return;
    const d = e.ref, st = w.doorState(d);
    if (a === "dopen") { if (st.state === "closed") w.openDoor(d, me() || { face: 1, room: d.a }); flash(st.state === "closed" ? "It can't open (broken)." : "Opened. It closes by itself after “Stays open”."); }
    else { Object.assign(st, { state: "closed", hp: FT.DOOR.hp, glass: true, t: 0, cd: 0 }); flash("Repaired"); }
    render();
  }

  // ------------------------------------------------------------ objects tab
  function objectsHtml() {
    const kinds = Object.keys(FT.KINDS || {}).filter(k => !["debris", "led", "stickyNote"].includes(k)), q = S.search.toLowerCase();
    const count = {}; for (const o of Game.world?.props || []) count[o.kind] = (count[o.kind] || 0) + 1;
    let top = placementHtml() + deletedHtml();
    if (S.okind && FT.KINDS?.[S.okind]) {
      const variants = [...new Set(["match","hub"].flatMap(set => layout(set))
        .filter(e => e.kind === S.okind && e.variant).map(e => e.variant))].sort();
      const picker = variants.length ? `<label>Variant <select data-a="propvariant"><option value="">Default</option>${variants.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join("")}</select></label>` : "";
      const s0 = S.search; S.search = ""; top += `<div class="ce-pbar">${picker}<button data-a="oadd" data-k="${esc(S.okind)}">＋ Add a ${esc(R.propName(S.okind).toLowerCase())} in front of you</button></div>` + groupsHtml(R.propGroups(S.okind)); S.search = s0; }
    let html = top + `<p class="ce-note">Click an object in the game to select it, or pick a kind here.</p><div class="ce-list">${kinds.filter(k => !q || k.toLowerCase().includes(q)).map(k => `<button data-okind="${esc(k)}"${k === S.okind ? ' class="ce-on"' : changedUnder("props." + k + ".") ? ' class="ce-chg"' : ""}><b>${esc(R.propName(k))}</b><small>${count[k] ? count[k] + " in this match" : "none in this match"}</small></button>`).join("")}</div>`;
    return html;
  }

  function placementHtml() {
    const e = findSel(S.sel); if (!e || e.type !== "prop" || e.ref.kind !== S.okind) return "";
    const o = e.ref, name = R.propName(o.kind), tools = `<button data-a="odup" title="Duplicate (Ctrl+D)">⧉ Duplicate</button><button data-a="odel" title="Delete (Delete key)">🗑 Delete</button>`;
    if (o.home === undefined) return `<div class="ce-place"><b>Placement</b><p class="ce-note">This ${esc(name.toLowerCase())} was created during play (thrown, spawned or dropped). You can drag or delete it for this match, but only objects that are part of the level keep their spot. Duplicate makes a level copy.</p><div class="ce-pbar">${tools}</div></div>`;
    const set = campusSet(), i = o.home, L = layout(set)[i], px = placePath(set, i, "x"), py = placePath(set, i, "y"), cur = p => p in S.exp ? S.exp[p] : savedVal(p);
    const moved = !L?.added && (!near(cur(px), def(px)) || !near(cur(py), def(py))), tw = twinOf(set, i);
    return `<div class="ce-place${[px, py].some(p => p in S.exp) ? " ce-exp" : ""}"><b>Placement · ${esc(name)} ${L?.added ? "(added in the editor)" : "#" + i}</b>
      <p class="ce-note">Drag it in the game to move it. It slides along floors and desk tops; the spot where you let go is where it starts every ${set === "hub" ? "visit to the hub" : "match"}.</p>
      <div class="ce-pinfo">Start spot x ${fmt(cur(px))}, y ${fmt(cur(py))}${L?.added ? "" : moved ? ` · code default x ${fmt(def(px))}, y ${fmt(def(py))}` : " (code default)"}${locked(px) || locked(py) ? " · 🔒 protected" : ""}</div>
      ${set === "match" ? `<label class="ce-chk"><input type="checkbox" data-a="mirror"${S.mirror ? " checked" : ""}> Mirror on the other school${tw >= 0 ? " (#" + tw + ")" : ""}: moves, adds and deletes the twin too, keeps the two sides fair</label>` : ""}
      <div class="ce-pbar">${tools}${L?.added ? "" : `<button data-a="placereset"${moved ? "" : " disabled"}>⌂ Code default spot</button>`}</div></div>`;
  }
  // Add / duplicate / delete. Each is one undo step and an experiment like any value (Save keeps it).
  function commit(batch, note) {
    if (!batch.length) return false;
    if (batch.some(x => locked(x.p))) { flash("Unlock the protected value before changing this selection."); return false; }
    for (const x of batch) { if (x.after === undefined) delete S.exp[x.p]; else S.exp[x.p] = x.after; }
    for (const x of batch) applyPath(x.p);
    S.undo.push({ batch }); if (S.undo.length > 300) S.undo.shift(); S.redo = [];
    autosave(); refreshHeader(); if (S.tab === "objects") render(); if (note) flash(note); return true;
  }
  const change = (p, v) => {   // batch entry that makes p's live value v (undefined/null = absent)
    const before = p in S.exp ? S.exp[p] : undefined;
    let after = v;
    if (v == null) after = p in S.saved.values ? null : undefined; else if (near(v, savedVal(p))) after = undefined;
    return near(before, after) && (before === undefined) === (after === undefined) ? null : { p, before, after };
  };
  function nextName(set) {
    let n = 0; const re = new RegExp("^place\\." + set + "\\.new\\.\\w+\\.\\w+\\.(\\d+)m?\\.");
    for (const p of [...Object.keys(S.exp), ...Object.keys(S.saved.values)]) { const m = re.exec(p); if (m) n = Math.max(n, +m[1]); }
    for (const e of layout(set)) if (e.added) n = Math.max(n, parseInt(e.added.split(".")[2]) || 0);
    return n + 1;
  }
  function addObject(kind, variant, x, y, note) {
    const set = campusSet(), w = Game.world; if (!w || !FT.KINDS[kind]) return null;
    const n = nextName(set), v = variant || "none", list = [[n, x]];
    if (set === "match" && S.mirror && TOTALX()) list.push([n + "m", TOTALX() - x]);
    const batch = [];
    for (const [nm, xx] of list) for (const [a, val] of [["x", Math.round(xx)], ["y", Math.round(y * 100) / 100]]) { const c = change(`place.${set}.new.${kind}.${v}.${nm}.${a}`, val); if (c) batch.push(c); }
    commit(batch, note + (list.length > 1 ? " (and its mirror on the other school)" : "") + ". Save to keep it.");
    const i = layout(set).findIndex(e => e.added === kind + "." + v + "." + n);
    return w.props.find(q => q.home === i) || null;
  }
  function deleteObject(o) {
    const w = Game.world; if (!o || !w) return;
    if (o.home === undefined) { removeWorldProp(o); flash("Deleted for this match (it was created during play)."); return; }
    const set = campusSet(), list = [o.home], tw = S.mirror ? twinOf(set, o.home) : -1; if (tw >= 0) list.push(tw);
    const batch = [];
    for (const i of list) {
      const e = layout(set)[i], ps = e.added ? ["x", "y"].map(a => placePath(set, i, a)) : [placePath(set, i, "off")];
      if (ps.some(locked)) { flash("🔒 This object's values are protected. Unlock them first."); return; }
      for (const p of ps) { const c = change(p, e.added ? null : 1); if (c) batch.push(c); }
    }
    commit(batch, "Deleted " + R.propName(o.kind) + (tw >= 0 ? " (and its mirror on the other school)" : "") + ". Undo with Ctrl+Z, Save to keep.");
  }
  function duplicateObject(o) {
    const w = Game.world; if (!o || !w) return;
    const x = o.x + (o.w + 8) * (me()?.face || 1), y = surfaceBelow(o, x, o.y - o.h) ?? o.y;
    const q = addObject(o.kind, o.variant, x, y, "Added a copy of the " + R.propName(o.kind).toLowerCase());
    if (q) select({ type: "prop", id: q.id, ref: q });
  }
  function addInFront(kind, variant = "") {
    const f = me(), w = Game.world; if (!f || !w || Game.mode !== "match") { flash("Start Practice or a match first: objects are added in front of your fighter."); return; }
    const k = FT.KINDS[kind], probe = { w: k[0], h: k[1] }, x = f.x + (f.face || 1) * (f.w / 2 + k[0] / 2 + 24), y = surfaceBelow(probe, x, f.y - 60) ?? f.y;
    const q = addObject(kind, variant, x, y, "Added a " + R.propName(kind).toLowerCase() + " in front of you");
    if (q) select({ type: "prop", id: q.id, ref: q });
  }
  function restoreObject(i) {
    const set = campusSet(), list = [i], tw = S.mirror ? twinOf(set, i) : -1; if (tw >= 0 && layout(set)[tw]?.off) list.push(tw);
    const batch = []; for (const j of list) { const c = change(placePath(set, j, "off"), 0); if (c) batch.push(c); }
    commit(batch, "Restored " + R.propName(layout(set)[i].kind));
  }
  function deletedHtml() {
    const set = campusSet(), gone = layout(set).map((e, i) => [e, i]).filter(([e]) => e.off && !e.added);
    if (!gone.length) return "";
    return `<div class="ce-place"><b>Deleted level objects (${gone.length})</b>${gone.map(([e, i]) => `<div class="ce-chline">${esc(R.propName(e.kind))} #${i} <small>x ${fmt(e.x)}</small> <button data-a="orestore" data-i="${i}">Restore</button></div>`).join("")}</div>`;
  }
  function refreshPlace() { const el = $(".ce-place"); if (el && S.tab === "objects") { const h = placementHtml(); if (h) el.outerHTML = h; else el.remove(); } }
  // One undoable step that sets the start spot of object i (and its mirrored twin).
  function setPlace(set, i, x, y, note) {
    const list = [[i, x]], tw = S.mirror ? twinOf(set, i) : -1, TOTAL = FT.CampusSet?.match?.TOTAL || FT.campus?.TOTAL;
    if (tw >= 0) list.push([tw, TOTAL - x]);
    const batch = [];
    for (const [j, xx] of list) for (const [a, v] of [["x", Math.round(xx)], ["y", Math.round(y * 100) / 100]]) {
      const p = placePath(set, j, a); if (locked(p)) { flash("🔒 " + label(p) + " is protected. Unlock it first."); return false; }
      const before = p in S.exp ? S.exp[p] : undefined;
      if (near(v, savedVal(p))) delete S.exp[p]; else S.exp[p] = v;
      const after = p in S.exp ? S.exp[p] : undefined;
      if (!near(before, after)) batch.push({ p, before, after });
      applyPath(p);
    }
    if (batch.length) { S.undo.push({ batch }); if (S.undo.length > 300) S.undo.shift(); S.redo = []; }
    autosave(); refreshHeader(); if (S.tab === "objects") render();
    if (note) flash(note + (tw >= 0 ? " (and its mirror on the other school)" : ""));
    return true;
  }

  // ------------------------------------------------------------ click to select in the game
  // Hover outlines what is under the mouse; a click selects it and opens its values in the dock. Works while playing
  // or paused (the game itself only uses the mouse for the map). The overlay is a separate canvas: nothing is drawn
  // into the game's own frame.
  const selCv = document.createElement("canvas"); selCv.id = "ce-sel"; document.body.append(selCv);
  let hoverSel = null;
  function rendererAt(cx, cy) { return (Game.renderers || []).find(r => { const v = r.vpRect(); return cx >= v.x && cx < v.x + v.w && cy >= v.y && cy < v.y + v.h; }) || Game.renderers?.[0]; }
  const rOrigin = r => { const PX = FT.PixKit?.PX || 1; return [r.vxp !== undefined ? r.vxp * PX : r.cam.x, r.vyp !== undefined ? r.vyp * PX : r.cam.y]; };
  function entityBox(e) {
    if (e.type === "fighter") { const f = e.ref, hw = Math.max(f.w / 2, 16) + 5; return [f.x - hw, f.y - f.h - 18, f.x + hw, f.y + 3]; }
    if (e.type === "door") { const d = e.ref; return [d.x0 - 3, d.y0 - 3, d.x1 + 3, d.y1 + 1]; }
    if (e.type === "ladder") { const l = e.ref; return [l.x0 - 3, l.y0, l.x1 + 3, l.y1]; }
    if (e.type === "plat") { const g = e.ref; return [Math.min(g.x0, g.x1), Math.min(g.y0, g.y1) - 8, Math.max(g.x0, g.x1), Math.max(g.y0, g.y1) + 8]; }
    if (e.type === "solid") { const g = e.ref; return [g.x0, g.y0, g.x1, g.y1]; }
    const o = e.ref; return [o.x - o.w / 2 - 2, o.y - o.h - 2, o.x + o.w / 2 + 2, o.y + 2];
  }
  function entities() {
    const w = Game.world; if (!w) return [];
    const out = [];
    for (const f of w.fighters || []) if (f.hp > 0 || f.state !== "dead") out.push({ type: "fighter", id: f.id, ref: f });
    for (const o of w.props || []) if (FT.KINDS?.[o.kind] && !["debris", "led", "stickyNote"].includes(o.kind)) out.push({ type: "prop", id: o.id, ref: o });
    for (const d of FT.campus?.doors || []) out.push({ type: "door", id: d.id, ref: d, room: d.a });
    (w.climbs || []).forEach((l, i) => out.push({ type: "ladder", id: i, ref: l, room: w.roomAt((l.x0 + l.x1) / 2, l.y1 - 10) }));
    if (S.tab === "world") for (const type of ["plat", "solid"]) geoList(type, campusSet()).forEach((g, i) => out.push({ type, id: i, ref: g, room: w.roomAt((g.x0 + g.x1) / 2, Math.min(g.y0, g.y1) + (type === "plat" ? -4 : 4)) }));
    return out;
  }
  function toWorld(clientX, clientY) {
    const cv = Game.cv, rect = cv.getBoundingClientRect(), k = cv.width / rect.width, cx = (clientX - rect.left) * k, cy = (clientY - rect.top) * k;
    const r = rendererAt(cx, cy); if (!r || !Game.world) return null;
    const v = r.vpRect(), [ox, oy] = rOrigin(r);
    return { r, wx: (cx - v.x) / r.scale + ox, wy: (cy - v.y) / r.scale + oy };
  }
  function pickAt(clientX, clientY) {
    const q = toWorld(clientX, clientY); if (!q) return null;
    const { r, wx, wy } = q;
    let best = null, bestA = Infinity;
    for (const e of entities()) {
      if ((e.room ?? e.ref.room) !== undefined && r.cam && C_layerMismatch({ room: e.room ?? e.ref.room }, r)) continue;
      const [x0, y0, x1, y1] = entityBox(e);
      if (wx >= x0 && wx <= x1 && wy >= y0 && wy <= y1) { const a = (x1 - x0) * (y1 - y0) * (e.type === "fighter" ? .35 : 1); if (a < bestA) { bestA = a; best = e; } }
    }
    return best;
  }
  // Interiors sit on other layers at the same x (layered world); only pick things on the layer the camera shows.
  function C_layerMismatch(o, r) { const rooms = FT.campus?.rooms; if (!rooms || r.cam.room === undefined) return false; const a = rooms[o.room]?.layer || 0, b = rooms[r.cam.room]?.layer || 0; return a !== b; }
  const findSel = s => s && entities().find(e => e.type === s.type && e.id === s.id);
  function describe(e) {
    if (e.type === "prop") return R.propName(e.ref.kind) + " · object";
    if (e.type === "door") { const d = e.ref, sc = d.school === 1 ? "Suncrest" : d.school === 0 ? "Northfield" : ""; return d.label + " door" + (sc ? " (" + sc + ")" : "") + " · door"; }
    if (e.type === "plat" || e.type === "solid") return geoName(e.type, campusSet(), e.id) + " · " + (e.type === "plat" ? "platform" : "wall/floor");
    if (e.type === "ladder") return (LADDER_NAMES[e.ref.kind] || "Ladder") + " · " + (e.ref.kind === "rope" ? "rope" : "ladder");
    const f = e.ref, prof = FT.fighters[f.char], who = (prof?.name || f.char) + (f === me() ? " (you)" : "");
    const m = f.state === "attack" && prof?.moves?.[f.move];
    return who + " · " + (m ? f.move + " " + m.name : f.state);
  }
  function selBar() {
    const el = $(".ce-selbar"), e = findSel(S.sel);
    if (!e) { el.hidden = true; el.innerHTML = ""; return; }
    let links = "";
    if (e.type === "fighter") {
      const f = e.ref, mv = S.sel.move;
      links = `<button data-selgo="char">Character</button>` + (mv ? `<button data-selgo="move">Attack ${esc(mv)}</button>` : "") + (mv && PCHARS[f.char] && poseMoves(f.char).some(x => x.id === mv) ? `<button data-selgo="pose">Pose</button>` : "");
    } else if (e.type === "plat" || e.type === "solid") links = `<button data-selgo="world">Geometry</button>`;
    else if (e.type === "door" || e.type === "ladder") links = `<button data-selgo="level">${e.type === "door" ? "Door rules" : "Climbing rules"}</button>`;
    else links = `<button data-selgo="prop">Object values</button>`;
    el.hidden = false; el.innerHTML = `<span>Selected: <b>${esc(describe(e))}</b></span>${links}<button data-selgo="clear" title="Clear selection">✕</button>`;
  }
  function selGo(where) {
    const e = findSel(S.sel); if (where === "clear" || !e) { S.sel = null; selBar(); return; }
    if (where !== "pose" && S.tab === "poses") holdEnd();
    if (where === "char") { S.tab = "char"; S.char = e.ref.char; }
    else if (where === "move") { S.tab = "moves"; S.char = e.ref.char; S.move = S.sel.move; }
    else if (where === "pose") { const sf = findSel(S.sel)?.ref; S.tab = "poses"; S.recovery = false; S.pchar = PCHARS[sf?.char] ? sf.char : "dummy"; S.char = S.pchar; S.pmove = S.sel.move; S.pkey = contactKey(); }
    else if (where === "prop") { S.tab = "objects"; S.okind = e.ref.kind; }
    else if (where === "level") S.tab = "level";
    else if (where === "world") S.tab = "world";
    S.search = ""; $(".ce-find input").value = ""; render(); $(".ce-body").scrollTop = 0;
    if (where === "pose" && me() === e.ref) { holdKey(S.pkey); render(); }
  }
  function select(e) {
    if (!e) { S.sel = null; selBar(); return; }
    const f = e.type === "fighter" ? e.ref : null, m = f && f.state === "attack" && FT.fighters[f.char]?.moves?.[f.move];
    S.sel = { type: e.type, id: e.id, move: m && m.name && Array.isArray(m.hit) ? f.move : (f && f === me() && S.lastMove && FT.fighters[f.char]?.moves?.[S.lastMove] ? S.lastMove : null) };
    if (!S.open) setOpen(true);
    // Open the most useful panel: the attack it is doing, its character, or the object's values.
    // Clicking the fighter you are posing keeps the Poses tab.
    if (S.tab === "poses" && H.f && f === H.f) { selBar(); return; }
    selGo(e.type === "plat" || e.type === "solid" ? "world" : e.type === "prop" ? "prop" : e.type === "door" || e.type === "ladder" ? "level" : m && m.name ? "move" : "char"); selBar();
    flash("Selected " + describe(e));
  }
  let selBound = null;
  // ---- dragging objects. Press on an object and move: the game pauses while you hold it, the object follows the
  // cursor and rests on the highest floor, platform or object top below it. Letting go records the spot as the
  // object's start position (an experiment: Save, undo, A/B like any value) and the game resumes if it was running.
  let D = null, swallowClick = false;
  function surfaceBelow(o, x, y0) {
    const w = Game.world; let best = Infinity;
    for (const sx of [x - o.w / 2 + 2, x, x + o.w / 2 - 2]) { const f = w.cushionFloor?.(sx, y0, y0 + 3000); if (f && f.y < best) best = f.y; }
    for (const q of w.props) {
      if (q === o || q.carrier || !FT.KINDS[q.kind]?.[6] || Math.abs(q.ang || 0) > .2) continue;   // only upright blocking objects (desks, tables...)
      const top = q.y - q.h; if (top >= y0 && top < best && Math.abs(x - q.x) < (q.w + o.w) / 2 - 2) best = top;
    }
    return Number.isFinite(best) ? best : null;
  }
  function dragTo(e) {
    const q = toWorld(e.clientX, e.clientY); if (!q) return;
    const o = D.o, x = q.wx + D.dx, bottom = q.wy + D.dy, y = surfaceBelow(o, x, bottom - o.h / 2);
    putProp(o, x, y ?? bottom);
  }
  function bindSelect(cv) {
  cv.addEventListener("pointerdown", e => {
    if (e.button !== 0 || Game.mapOpen || Game.mode !== "match") return;
    const h = pickAt(e.clientX, e.clientY), q = h && h.type === "prop" && toWorld(e.clientX, e.clientY);
    if (q) D = { o: h.ref, e: h, sx: e.clientX, sy: e.clientY, dx: h.ref.x - q.wx, dy: h.ref.y - q.wy, x0: h.ref.x, y0: h.ref.y, on: false, id: e.pointerId };
  });
  cv.addEventListener("pointermove", e => {
    if (D) {
      if (!D.on && Math.hypot(e.clientX - D.sx, e.clientY - D.sy) > 5) {
        if (D.o.carrier) { flash("Someone is holding it."); D = null; return; }
        D.on = true; D.wasPaused = !!Game.paused; Game.paused = true; refreshHeader(); try { cv.setPointerCapture(D.id); } catch (_) {}
        select(D.e); cv.style.cursor = "grabbing";
      }
      if (D.on) { dragTo(e); return; }
    }
    if (Game.mapOpen || Game.mode !== "match") { hoverSel = null; return; }
    const h = pickAt(e.clientX, e.clientY); hoverSel = h ? { type: h.type, id: h.id } : null; cv.style.cursor = h ? (h.type === "prop" ? "grab" : "pointer") : "";
  });
  const drop = cancel => {
    const d = D; D = null; if (!d?.on) return;
    swallowClick = true; setTimeout(() => { swallowClick = false; }, 0);
    cv.style.cursor = "grab";
    if (cancel) putProp(d.o, d.x0, d.y0);
    else if (d.o.home !== undefined) { if (!setPlace(campusSet(), d.o.home, d.o.x, d.o.y, "Moved " + R.propName(d.o.kind) + ". Save to keep the new spot")) putProp(d.o, d.x0, d.y0); }
    else flash("Moved for this match only: this object was created during play, so it has no saved spot.");
    Game.paused = d.wasPaused; refreshHeader(); if (S.tab === "objects") render();
  };
  cv.addEventListener("pointerup", () => drop(false));
  cv.addEventListener("pointercancel", () => drop(true));
  g.addEventListener("keydown", e => { if (D?.on && e.key === "Escape") { e.preventDefault(); drop(true); flash("Move cancelled"); } }, true);
  cv.addEventListener("mouseleave", () => { hoverSel = null; if (!D) cv.style.cursor = ""; });
  // Delete removes the selected object, Ctrl+D duplicates it (not while typing in the dock).
  g.addEventListener("keydown", e => {
    if (Game.mode !== "match" || S.sel?.type !== "prop" || typing(document.activeElement) || D?.on) return;
    const o = findSel(S.sel)?.ref; if (!o) return;
    if (e.key === "Delete") { e.preventDefault(); e.stopPropagation(); deleteObject(o); }
    else if ((e.ctrlKey || e.metaKey) && (e.key === "d" || e.key === "D")) { e.preventDefault(); e.stopPropagation(); duplicateObject(o); }
  }, true);
  cv.addEventListener("click", e => { if (swallowClick || Game.mapOpen || Game.mode !== "match") return; select(pickAt(e.clientX, e.clientY)); });
  }
  function selLoop() {
    const cv = Game.cv;
    if (!cv) { requestAnimationFrame(selLoop); return; }
    if (selBound !== cv) { bindSelect(cv); selBound = cv; }
    const rect = cv.getBoundingClientRect(), dpr = Math.min(2, g.devicePixelRatio || 1);
    if (selCv.width !== Math.round(rect.width * dpr) || selCv.height !== Math.round(rect.height * dpr)) { selCv.width = Math.round(rect.width * dpr); selCv.height = Math.round(rect.height * dpr); }
    Object.assign(selCv.style, { left: rect.left + "px", top: rect.top + "px", width: rect.width + "px", height: rect.height + "px" });
    const c = selCv.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, selCv.width, selCv.height);
    if (Game.mode === "match" && !Game.mapOpen) {
      const k = selCv.width / cv.width;
      const draw = (s, sel) => {
        const e = findSel(s); if (!e) return;
        for (const r of Game.renderers || []) {
          if (C_layerMismatch({ room: e.room ?? e.ref.room }, r)) continue;
          const v = r.vpRect(), [ox, oy] = rOrigin(r), [x0, y0, x1, y1] = entityBox(e);
          const X = x => (v.x + (x - ox) * r.scale) * k, Y = y => (v.y + (y - oy) * r.scale) * k;
          c.save(); c.beginPath(); c.rect(v.x * k, v.y * k, v.w * k, v.h * k); c.clip();
          c.lineWidth = 2 * dpr; c.setLineDash(sel ? [] : [6 * dpr, 4 * dpr]); c.strokeStyle = sel ? "#f0b450" : "rgba(255,255,255,.85)";
          c.strokeRect(X(x0), Y(y0), X(x1) - X(x0), Y(y1) - Y(y0));
          const label = describe(e); c.font = `600 ${12 * dpr}px system-ui`; const tw = c.measureText(label).width + 10 * dpr;
          const ly = Y(y1) + 4 * dpr;   // below the outline: the game's own name tags sit above fighters
          c.fillStyle = sel ? "rgba(90,67,32,.92)" : "rgba(20,24,32,.85)"; c.fillRect(X(x0), ly, tw, 16 * dpr);
          c.fillStyle = sel ? "#ffe1ad" : "#e6e8ec"; c.fillText(label, X(x0) + 5 * dpr, ly + 12 * dpr); c.restore();
        }
      };
      if (S.tab === "world" && S.geoShow && !dock.hidden) for (const r of Game.renderers || []) {
        const v = r.vpRect(), [ox, oy] = rOrigin(r), X = x => (v.x + (x - ox) * r.scale) * k, Y = y => (v.y + (y - oy) * r.scale) * k;
        c.save(); c.beginPath(); c.rect(v.x * k, v.y * k, v.w * k, v.h * k); c.clip(); drawGeo(c, X, Y, dpr); c.restore();
      }
      if (hoverSel && !(S.sel && hoverSel.type === S.sel.type && hoverSel.id === S.sel.id)) draw(hoverSel, false);
      if (S.sel) draw(S.sel, true);
    }
    requestAnimationFrame(selLoop);
  }
  requestAnimationFrame(selLoop);

  // ------------------------------------------------------------ events
  // Keyboard: only text/number boxes keep keys for themselves. Enter/Escape (and releasing a slider, clicking a
  // button) hand the keyboard straight back to the game so you can keep playing without clicking the view.
  const typing = el => el && el.matches && el.matches('input[type=number],input[type=search],input[type=text]');
  dock.addEventListener("keydown", e => {
    if (e.key === "Escape" || (e.key === "Enter" && e.target.type === "number")) { e.target.blur?.(); e.preventDefault(); e.stopPropagation(); return; }
    if (typing(e.target) && !["F2", "F6", "F7", "F8"].includes(e.key) && !(e.ctrlKey && /^[zyZYsS]$/.test(e.key))) e.stopPropagation();
    else if (!typing(e.target) && document.activeElement && dock.contains(document.activeElement)) document.activeElement.blur();
  });
  dock.addEventListener("keyup", e => { if (typing(e.target)) e.stopPropagation(); });
  dock.addEventListener("pointerup", e => { if (e.target.matches('input[type=range],input[type=checkbox]')) setTimeout(() => e.target.blur(), 0); });
  dock.addEventListener("input", e => {
    const rowEl = e.target.closest(".ce-row");
    if (e.target.matches(".ce-find input")) { S.search = e.target.value; const pos = e.target.selectionStart; render(); const f = $(".ce-find input"); f.focus(); try { f.setSelectionRange(pos, pos); } catch (_) {} return; }
    if (e.target.dataset.a === "pscrub") { holdFrame(Number(e.target.value)); return; }
    if (!rowEl || !e.target.matches("input")) return;
    const p = rowEl.dataset.path, v = e.target.type === "color" ? parseInt(e.target.value.slice(1), 16) : Number(e.target.value);
    if (e.target.type === "range") { const n = rowEl.querySelector("input[type=number]"); n.value = fmt(v); }
    if (Number.isFinite(v) && e.target.value !== "") setExp(p, v);
  });
  dock.addEventListener("change", e => {
    const a = e.target.dataset.a, rowEl = e.target.closest(".ce-row");
    if (e.target.matches("select")) setTimeout(() => e.target.blur(), 0);
    if (e.target.dataset.rp) { const t = e.target, v = t.type === "checkbox" ? (t.checked ? 1 : 0) : Number(t.value); if (Number.isFinite(v) && t.value !== "") { setExp(t.dataset.rp, v); render(); } return; }
    if (a === "pzoom") { H.zoom = Number(e.target.value); scheduleGhosts(); return; }
    if (a === "ponion") { H.onion = e.target.checked; if (H.onion) scheduleGhosts(); return; }
    if (a === "phandles") { H.handles = e.target.checked; return; }
    if (a === "geoshow") { S.geoShow = e.target.checked; return; }
    if (a === "tkind") { S.tkind = e.target.value; return; }
    if (a === "tspeed") { const v = Number(e.target.value); if (v > 0) S.tspeed = Math.min(40, v); return; }
    if (a === "mirror") { S.mirror = e.target.checked; flash(S.mirror ? "Moves also move the mirrored object on the other school" : "Mirror off: only this side moves (the two schools stop being identical)"); return; }
    if (a === "speed") { Game.timeScale = Number(e.target.value); flash("Game speed " + e.target.value + "×"); }
    else if (a === "hitboxes" && Game.practice) Game.practice.hitboxes = e.target.checked;
    else if (a === "char") { S.char = e.target.value; S.move = null; render(); }
    else if (a === "tag" && rowEl) {
      const p = rowEl.dataset.path, t = e.target.value;
      if (t) S.saved.meta[p] = Object.assign({}, S.saved.meta[p], { tag: t, by: "owner", at: new Date().toISOString() }); else delete S.saved.meta[p];
      S.unlocked.delete(p); S.metaDirty = true; refreshRow(p); refreshHeader(); flash(t ? "Tagged " + label(p) + ": " + t + " (Save to keep)" : "Tag removed (Save to keep)");
    }
  });
  dock.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    setTimeout(() => { if (document.activeElement === b) b.blur(); }, 0);
    const a = b.dataset.a, rowEl = b.closest(".ce-row"), p = rowEl?.dataset.path;
    if (b.dataset.tab) { if ((S.tab === "poses" || S.tab === "actions") && b.dataset.tab !== S.tab) holdEnd(); S.tab = b.dataset.tab; if (S.tab !== "moves") S.move = null; render(); return; }
    if (b.dataset.previewLens) {
      const f = me();
      if (!f || Game.mode !== "match") { flash("Start Practice to preview in the game view."); return; }
      const x = f.x, y = f.y - f.h / 2;
      const event = b.dataset.previewLens === "exchange"
        ? {t:"woodexchange",id:f.id,room:f.room,x,y,tx:x,ty:y,before:[0,0],after:[16*f.face,0]}
        : {t:"resume",room:f.room,x,y};
      for (const renderer of Game.renderers || []) {
        const events = renderer.superEvents;
        events.push(FT.Supernatural.event(event));
        if (events.length > 16) events.shift();
      }
      return;
    }
    if (b.dataset.okind) { S.okind = b.dataset.okind; if (S.tab === "assets") S.tab = "objects"; render(); return; }
    if (b.dataset.selgo) { selGo(b.dataset.selgo); return; }
    if (b.dataset.outcome) {
      holdEnd(); S.recovery = b.dataset.outcome === "recoil"; S.pkey = contactKey();
      if (Game.mode === "match" && me()?.char === S.pchar) holdKey(S.pkey);
      render(); return;
    }
    if (b.dataset.vfxplay) { previewVfx(b.dataset.vfxplay); return; }
    if (b.dataset.vfxsel) { S.vfxe = b.dataset.vfxsel; render(); return; }
    if (b.dataset.goroom) { goRoom(+b.dataset.goroom); return; }
    if (b.dataset.geosel) { const [type, i] = b.dataset.geosel.split("."); S.sel = { type, id: +i }; selBar(); render(); return; }
    if (b.dataset.lchar) { S.lchar = b.dataset.lchar; render(); return; }
    if (b.dataset.agroup) { clearInterval(H.loop); H.loop = 0; S.agroup = b.dataset.agroup; S.aname = b.dataset.aname; if (me() && Game.mode === "match") actHold(); render(); return; }
    if (b.dataset.aframe) { clearInterval(H.loop); H.loop = 0; S.aname = b.dataset.aframe; if (me() && Game.mode === "match") actHold(); render(); return; }
    if (b.dataset.pchar) { holdEnd(); S.recovery = false; S.pchar = b.dataset.pchar; S.pmove = null; render(); return; }
    if (b.dataset.pmove) { S.recovery = false; S.pmove = b.dataset.pmove; S.pkey = contactKey(); holdEnd(); render(); if (me()?.char === S.pchar && Game.mode === "match") { holdKey(S.pkey); render(); } return; }
    if (b.dataset.pkey !== undefined) { S.pkey = Number(b.dataset.pkey); holdKey(S.pkey); render(); return; }
    if (b.dataset.move) { S.move = b.dataset.move; render(); return; }
    if (b.dataset.snd) { S.sound = b.dataset.snd; render(); FT.Audio?.previewSample?.(S.sound); return; }
    if (b.dataset.sndplay) { previewAudio(b.dataset.sndplay); return; }
    switch (a) {
      case "hide": setOpen(false); break;
      case "pause": togglePause(); break;
      case "step": step(); break;
      case "restart": if (Game.practice && Game.practiceCmd) { Game.practiceCmd("restore"); flash("Practice reset"); } else flash("Reset works in Practice. Press Practice to start one."); break;
      case "practice": startPractice(); break;
      case "ab": toggleAB(); break;
      case "save": save(); break;
      case "export": offerDownload(projectSnapshot()); break;
      case "discard": discard(); break;
      case "undo": undoRedo(S.undo, S.redo); break;
      case "redo": undoRedo(S.redo, S.undo); break;
      case "variant": keepVariant(); break;
      case "info": rowEl.querySelector(".ce-help").hidden = !rowEl.querySelector(".ce-help").hidden; break;
      case "rs": setExp(p, savedVal(p) ?? null); break;
      case "rd": setExp(p, items.get(p)?.inherit !== undefined ? null : def(p)); break;
      case "unlock": if (g.confirm("This value is tagged Protected. Unlock it for editing in this session?")) { S.unlocked.add(p); refreshRow(p); } break;
      case "back": S.move = null; render(); break;
      case "last": if (S.lastMove) { S.move = S.lastMove; render(); } break;
      case "plast": S.recovery = false; if (S.lastMove && poseMoves().some(x => x.id === S.lastMove)) { S.pmove = S.lastMove; S.pkey = contactKey(); holdEnd(); render(); holdKey(S.pkey); render(); } break;
      case "ppractice": holdEnd(); startPractice(S.pchar); render(); break;
      case "pback": holdEnd(); S.pmove = null; render(); break;
      case "pactionadd": insertActionKey(b.dataset.region,false); break;
      case "pactiondup": insertActionKey(null,true); break;
      case "pactionremove": editActionKey(b.dataset.slot,false,false); break;
      case "pactionrestore": editActionKey(b.dataset.slot,true,false); break;
      case "pactionhide": editActionKey(b.dataset.slot,false,true); break;
      case "pactionunhide": editActionKey(b.dataset.slot,true,true); break;
      case "pinsert": insertKey(Number(b.dataset.gap),false); break;
      case "pduplicate": { const mv=pmv(); if(mv?.entries)insertKey(mv.entries[S.pkey].sourceIndex,true); break; }
      case "pmark": case "pclear": case "pcopy": case "ppaste": clipboardAction(a); break;
      case "paddextra": editExtra(b.dataset.slot,true); break;
      case "premoveextra": editExtra(b.dataset.slot,false); break;
      case "phideoriginal": editOriginal(b.dataset.slot,false); break;
      case "prestoreoriginal": editOriginal(b.dataset.slot,true); break;
      case "vfxclear": S.vfxe = null; render(); break;
      case "rulenew": newRule(null); break;
      case "abpractice": startPractice(b.dataset.c); render(); break;
      case "abcharge": { const f = me(); if (!f || Game.mode !== "match") { flash("Start Practice first."); break; } if (FT.fighters[f.char]?.powers === false) { flash(PCHARS[f.char] + " has no time stop (Harrison uses Momentum)."); break; } f.stopCharge = FT.fighters[f.char].stop.frames; flash("Time-stop charge full: press Ability to stop time."); break; }
      case "abpower": newRule({ when: "power", do: "push", amt: 10, to: 3, cool: 60 }); S.tab = "rules"; render(); break;
      case "rulerecipe": newRule(RECIPES[+b.dataset.i][2]); break;
      case "ruledel": { const id = b.dataset.id, pre = "script." + id + "."; setMany([...new Set([...Object.keys(S.exp), ...Object.keys(S.saved.values)].filter(p => p.startsWith(pre)))].map(p => [p, null])); flash("Rule " + id.slice(1) + " deleted (undo brings it back)."); break; }
      case "ruletest": { const f = me(); if (!f || Game.mode !== "match") { flash("Start Practice to test rules."); break; } const w = Game.world, n0 = w.events.length, ok = FT.Script.test(w, b.dataset.id, f), extra = w.events.splice(n0);
        // The test runs between steps: hand its effect/text/sound events to the renderers and audio directly.
        for (const r of Game.renderers || []) try { r.consume(extra, w, f.team); } catch (_) {}
        try { FT.Audio?.consume(extra, f.room, f.team); } catch (_) {}
        if (ok) { if (Game.paused) { Game.paused = false; refreshHeader(); } flash("▶ Rule " + b.dataset.id.slice(1) + " fired on you."); } else flash("This rule does nothing yet: pick a THEN action."); break; }
      case "tdrop": testProp("drop"); break;
      case "tthrow": testProp("throw"); break;
      case "tclear": for (const o of (Game.world?.props || []).filter(p => p.editorTest)) removeWorldProp(o); render(); break;
      case "geoclear": S.sel = null; selBar(); render(); break;
      case "lpractice": startPractice(S.lchar); render(); break;
      case "aback": holdEnd(); S.agroup = null; S.aname = null; render(); break;
      case "ahold": if (H.snap) holdEnd(); else actHold(); render(); break;
      case "aloop": actLoop(); break;
      case "acopy": libCopy(); break;
      case "apaste": libPaste(); break;
      case "phold": if (H.snap) { holdEnd(); render(); } else holdKey(S.pkey); break;
      case "pprev": holdFrame(H.sf - 1); break;
      case "pnext": holdFrame(H.sf + 1); break;
      case "ploop": holdLoop(); break;
      case "ptry": holdEnd(); S.char = S.pchar; S.move = S.pmove; tryMove(); S.move = null; break;
      case "try": tryMove(); break;
      case "play": FT.Audio?.previewSample?.(b.dataset.k) || flash("Sound not ready yet: click into the game once so the browser allows audio."); break;
      case "playv": FT.Audio?.previewSample?.(b.dataset.k, .65, +b.dataset.i) || flash("Sound not ready yet: click into the game once so the browser allows audio."); break;
      case "sndclear": S.sound = null; render(); break;
      case "synthinfo": previewAudio(b.dataset.t); flash(audioName(b.dataset.t) + " is synthesized in code (no recorded file). Its level follows Project mix → Synthesized sounds."); break;
      case "goto": gotoPath(b.dataset.p); break;
      case "dopen": case "drepair": doorTool(a); break;
      case "seldoor": { const d = FT.campus.doors.find(q => q.id === +b.dataset.i); if (d) { S.sel = { type: "door", id: d.id }; selBar(); render(); } break; }
      case "selladder": { const i = +b.dataset.i; if (climbsNow()[i]) { S.sel = { type: "ladder", id: i }; selBar(); render(); } break; }
      case "odel": deleteObject(findSel(S.sel)?.ref); break;
      case "odup": duplicateObject(findSel(S.sel)?.ref); break;
      case "oadd": addInFront(b.dataset.k, dock.querySelector('[data-a="propvariant"]')?.value); break;
      case "orestore": restoreObject(+b.dataset.i); break;
      case "placereset": { const o = findSel(S.sel)?.ref; if (o?.home !== undefined) { const set = campusSet(); setPlace(set, o.home, def(placePath(set, o.home, "x")), def(placePath(set, o.home, "y")), "Back to its code default spot"); } break; }
      case "dropexp": {   // an added object's x and y go together
        const q = b.dataset.p, ps = /^place\.\w+\.new\./.test(q) ? [q.replace(/[xy]$/, "x"), q.replace(/[xy]$/, "y")].filter(p => p in S.exp) : [q];
        if(ps.some(locked)){flash("Unlock the protected value before dropping this edit.");break;}
        S.undo.push({ batch: ps.map(p => ({ p, before: S.exp[p], after: undefined })) }); for (const p of ps) delete S.exp[p]; for (const p of ps) applyPath(p); autosave(); render(); break; }
      case "usevar": loadAsExperiment(S.saved.variants[b.dataset.n]?.values, "variant “" + b.dataset.n + "”"); break;
      case "delvar": if (g.confirm("Delete variant “" + b.dataset.n + "”? (It is removed from the project on the next Save.)")) { delete S.saved.variants[b.dataset.n]; S.metaDirty = true; render(); } break;
      case "loadver": api("history/" + b.dataset.n).then(t => loadAsExperiment(t.values, "saved version " + b.dataset.n)).catch(err => flash("Could not load: " + err.message)); break;
    }
  });
  function gotoPath(p) {
    holdEnd(); S.recovery = false;
    const m = /^fighters\.([^.]+)\.moves\.([^.]+)\./.exec(p), c = /^fighters\.([^.]+)\./.exec(p), s = /^sound\.([^.]+)\./.exec(p);
    const q0 = p.split(".");
    const jump = { script: "rules", effects: "vfx", audiomix: "sounds", physics: "physics", material: "physics", breakable: "physics", plat: "world", solid: "world", look: "look" }[q0[0]] || (/^fighters\.\w+\.(stop|specials)\./.test(p) ? "abilities" : null);
    if (jump || p.startsWith("anim.lib.")) {
      if (q0[0] === "effects") S.vfxe = q0[1] === "all" ? null : q0[1];
      if (q0[0] === "look") S.lchar = q0[1] === "harrison" ? "dummy" : q0[1] === "janny" ? "janny" : "canary";
      if (q0[0] === "anim") { S.agroup = q0[2]; S.aname = q0[3]; }
      if ((q0[0] === "plat" || q0[0] === "solid") && q0[1] === campusSet()) { S.sel = { type: q0[0], id: +q0[2] }; selBar(); }
      S.tab = jump || "actions"; S.search = ""; $(".ce-find input").value = ""; render();
      const el = dock.querySelector(`.ce-row[data-path="${CSS.escape(p)}"]`); if (el) { el.closest("details")?.setAttribute("open", ""); el.scrollIntoView({ block: "center" }); el.classList.add("ce-blink"); setTimeout(() => el.classList.remove("ce-blink"), 1200); }
      return;
    }
    if (/^(doors|climb)\./.test(p) || /^fighters\.\w+\.climbSpeed$/.test(p)) { S.tab = "level"; render(); return; }
    const dm = DOOR1.exec(p); if (dm) { S.tab = "level"; if (dm[1] === campusSet()) S.sel = { type: "door", id: +dm[2] }; selBar(); render(); return; }
    const lm = LAD1.exec(p); if (lm) { S.tab = "level"; if (lm[1] === campusSet() && climbsNow()[+lm[2]]) S.sel = { type: "ladder", id: +lm[2] }; selBar(); render(); return; }
    if (m) { S.tab = "moves"; S.char = m[1]; S.move = m[2]; } else if (c) { S.tab = "char"; S.char = c[1]; } else if (p.startsWith("props.")) { S.tab = "objects"; S.okind = p.split(".")[1]; } else if (p.startsWith("place.")) { const r = entryOf(p); S.tab = "objects"; S.okind = r?.e.kind || S.okind; } else if (p.startsWith("anim.recovery.")) {
      const name = p.split(".")[2];
      const move = poseMoves("canary").find(x => CA().recoveryKey(x.id, FT.fighters.canary.moves[x.id])?.name === name);
      S.tab = "poses"; S.pchar = S.char = "canary"; S.recovery = true; S.pkey = 0; S.pmove = move?.id;
    } else if (/^anim\.action(?:Extra|Original)\./.test(p)) {
      const [,,ch,id,key]=p.split(".");S.tab="poses";S.pchar=S.char=ch;S.pmove=id;const mv=pmv();S.pkey=Math.max(0,mv?.keyIds.indexOf(key)??0);
    } else if (p.startsWith("anim.canaryExtra.") || p.startsWith("anim.canaryOriginal.") || p.startsWith("anim.canaryEase.")) {
      const [, , kid, key] = p.split(".");
      S.tab = "poses"; S.pchar = S.char = "canary"; S.pmove = kid; const mv=pmv(); S.pkey=Math.max(0,mv?.keyIds.indexOf(key)??0);
    } else if (/^anim\.(harrison|canary|attack)Time\./.test(p)) { const q = p.split("."), ch = q[1] === "harrisonTime" ? "dummy" : q[1] === "canaryTime" ? "canary" : "janny", mv = poseMoves(ch).find(x => x.src === "harrison" ? x.family === q[2] && x.style === q[3] && (q[4] === "barrage") === !!x.barrage : x.src === "canary" ? x.kid === q[2] : x.spec === q[2]); S.tab = "poses"; S.pchar = ch; S.char = ch; S.pmove = mv ? mv.id : null; }
    else if (/^anim\.(harrison|canary|attack)\./.test(p)) { const q = p.split("."), ch = q[1] === "harrison" ? "dummy" : q[1] === "canary" ? "canary" : "janny", mv = poseMoves(ch).find(x => p.startsWith(x.group)); S.tab = "poses"; S.pchar = ch; S.char = ch; S.pmove = mv ? mv.id : null; if (mv) { const i = mv.keyNames.findIndex((_, j) => p.startsWith(mv.prefix(j))); S.pkey = i >= 0 ? i : 0; } } else if (p.startsWith("vfx.")) S.tab = "vfx"; else if (p.startsWith("anim.")) S.tab = "run"; else if (s) { S.tab = "sounds"; S.sound = s[1]; }
    S.search = ""; $(".ce-find input").value = ""; render();
    const el = dock.querySelector(`.ce-row[data-path="${CSS.escape(p)}"]`); if (el) { el.scrollIntoView({ block: "center" }); el.classList.add("ce-blink"); setTimeout(() => el.classList.remove("ce-blink"), 1200); }
  }
  // Grip: resize the dock.
  $(".ce-grip").addEventListener("pointerdown", e => {
    const x0 = e.clientX, w0 = dock.offsetWidth; e.target.setPointerCapture(e.pointerId);
    const mv = ev => { S.width = Math.max(300, Math.min(900, w0 + (x0 - ev.clientX))); dock.style.width = S.width + "px"; };
    const up = () => { e.target.removeEventListener("pointermove", mv); try { localStorage.setItem("fighttab.creator.width", S.width); } catch (_) {} };
    e.target.addEventListener("pointermove", mv); e.target.addEventListener("pointerup", up, { once: true });
  });
  opener.addEventListener("click", () => setOpen(true));

  function setOpen(v) { S.open = v; dock.hidden = !v; opener.hidden = v; }
  function togglePause() { if (Game.mode !== "match") return; if (H.snap) { holdEnd(); render(); } Game.paused = !Game.paused; if (!Game.paused) FT.UI.show(null); refreshHeader(); flash(Game.paused ? "Paused · F7 steps one frame" : "Playing"); }
  function step() { if (H.snap) { holdFrame(H.sf + 1); return; } if (Game.mode !== "match") return; if (!Game.paused) { Game.paused = true; refreshHeader(); } Game.stepOnce?.(); }
  function toggleAB() { S.view = S.view === "B" ? "A" : "B"; applyAll(); for (const p of items.keys()) refreshRow(p); refreshHeader(); flash(S.view === "A" ? "A: saved values" : "B: your experiment"); }
  function startPractice(ch) { ch = PCHARS[ch] ? ch : "dummy"; Game.startPractice?.({ char: ch }); FT.UI.show(null); Game.paused = false; refreshHeader(); flash(PCHARS[ch] + " practice. Tab opens the practice tools."); }
  // The key a newly picked attack opens on: its contact pose.
  function contactKey() { const mv = pmv(); if (!mv) return 2; const i = mv.keyNames.findIndex(n => /^Contact/.test(n)); return i >= 0 ? i : 0; }
  function tryMove() {
    const f = me(), w = Game.world;
    if (!f || !w || !S.move || f.char !== S.char) { flash("Your fighter must be " + (FT.fighters[S.char]?.name || S.char) + " in a match or practice."); return; }
    const m = FT.fighters[S.char].moves[S.move];
    if (!!m.air !== !f.grounded) { flash(m.air ? "Jump first: this is an air attack." : "Land first: this is a ground attack."); return; }
    if (Game.paused) Game.paused = false;
    FT.Fighter.startAttack(w, f, S.move); refreshHeader();
  }
  // Global creator keys (only while the editor exists; the normal game never loads this file).
  g.addEventListener("keydown", e => {
    if (e.key === "F2") { setOpen(!S.open); e.preventDefault(); e.stopPropagation(); return; }
    if (e.key === "F6") { togglePause(); e.preventDefault(); e.stopPropagation(); return; }
    if (e.key === "F7") { step(); e.preventDefault(); e.stopPropagation(); return; }
    if (e.key === "F8") { toggleAB(); e.preventDefault(); e.stopPropagation(); return; }
    if (e.ctrlKey && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) { undoRedo(S.undo, S.redo); e.preventDefault(); e.stopPropagation(); }
      else if (k === "y" || (k === "z" && e.shiftKey)) { undoRedo(S.redo, S.undo); e.preventDefault(); e.stopPropagation(); }
      else if (k === "s") { save(); e.preventDefault(); e.stopPropagation(); }
    }
  }, true);
  g.addEventListener("beforeunload", e => { if (dirty()) { autosave(); e.preventDefault(); e.returnValue = ""; } });

  // Live: remember the last attack the player used; keep pause button honest.
  let lastPaused = null;
  setInterval(() => {
    const f = me();
    if (f && f.state === "attack" && f.move && FT.fighters[f.char]?.moves?.[f.move]?.name && f.move !== S.lastMove) {
      S.lastMove = f.move; if (S.char !== f.char) S.char = f.char;
      const b = $('[data-a="last"]'); if (b) { b.textContent = f.move + " · " + FT.fighters[f.char].moves[f.move].name; b.disabled = false; }
    }
    if (H.snap && (!Game.paused || Game.mode !== "match" || me() !== H.f)) { holdEnd(); if (S.tab === "poses" || S.tab === "actions") render(); }
    if (lastPaused !== !!Game.paused) { lastPaused = !!Game.paused; refreshHeader(); }
  }, 150);

  // Crash recovery: unsaved experiments from the last session.
  try {
    const rec = JSON.parse(localStorage.getItem(AUTOSAVE) || "null");
    if (rec && rec.exp && Object.keys(rec.exp).length) {
      const n = Object.keys(rec.exp).length, when = new Date(rec.at).toLocaleString();
      setTimeout(() => {
        if (g.confirm("FightTab Creator found " + n + " unsaved experiment" + (n > 1 ? "s" : "") + " from " + when + ".\nRestore them? (Cancel throws them away.)")) {
          for (const [p, v] of Object.entries(rec.exp)) if (T.exists(p) && !locked(p)) S.exp[p] = v;
          applyAll(); render(); flash("Restored " + n + " unsaved experiments");
        } else { try { localStorage.removeItem(AUTOSAVE); } catch (_) {} }
      }, 400);
    }
  } catch (_) {}

  FT.Creator = { addObject, deleteObject, duplicateObject, addInFront, restoreObject, entryOf, setPlace, twinOf, surfaceBelow, layout, toWorld, pickAt, select, entities, hold: H, holdKey, holdFrame, holdEnd, poseMoves, joints, toMag, captureGhosts, state: S, setExp, save, applyAll, render, toggleAB, finalValues, loadAsExperiment, gotoPath, fileText };
  render(); checkServer();
})(window);
