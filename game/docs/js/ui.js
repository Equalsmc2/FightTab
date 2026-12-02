/* DOM screens: menu, setup, online lobby, settings, controls, pause, results, practice tools. */
(function (g) {
  "use strict";
  const FT = g.FT, C = FT.campus;
  let G = null, root = null;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const UI = { current: "menu", opts: {} };
  const SCHOOLS = [{ name: "Northfield Academy", team: "Owls", cls: "north" }, { name: "Suncrest High", team: "Wildcats", cls: "south" }];

  UI.init = function (game) {
    G = game; root = document.getElementById("ui");
    root.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b) { FT.Audio.SFX.ui(); act(b.dataset.act, b); } });
    root.addEventListener("change", e => { const b = e.target.closest("[data-set]"); if (b) setting(b); });
    root.addEventListener("input", e => { const b = e.target.closest("[data-set]"); if (b && b.type === "range") setting(b); });
    UI.show("menu");
    FT.Audio.music("menu");
  };
  UI.blocking = () => !!UI.current && UI.current !== "tools";
  UI.show = function (name, opts = {}) {
    UI.current = name; UI.opts = opts;
    FT.Input.active = !name || name === "tools";
    if (!name) { root.innerHTML = ""; root.className = ""; return; }
    root.className = "on screen-" + name;
    root.innerHTML = (SCREENS[name] || (() => ""))(opts);
    root.querySelectorAll("canvas[data-portrait]").forEach(drawPortrait);
    const first = root.querySelector("[autofocus], .btn");
    if (first && first.focus) first.focus({ preventScroll: true });
  };
  function drawPortrait(cv) {
    const u = +cv.dataset.portrait, ctx = cv.getContext("2d"), dpr = Math.min(2, g.devicePixelRatio || 1);
    const w = cv.clientWidth || +cv.width, h = cv.clientHeight || +cv.height;
    cv.width = w * dpr; cv.height = h * dpr; ctx.scale(dpr, dpr);
    const sc = h / 84;
    ctx.save(); ctx.translate(w * 0.47, h * 1.04); ctx.scale(sc, sc);
    FT.drawFighter(ctx, { x: 0, y: 0, face: 1, state: "stand", sf: 0, vx: 0, char: "canary", uniform: u, team: u }, { t: 0, seat: 0, uniform: u, fx: false, hasTromb: true, px: 1.4 });
    ctx.restore();
  }
  const wordmark = () => `<div class="wordmark"><span class="w1">FIGHT</span><span class="w2">TAB</span><i></i></div>`;
  const school = s => SCHOOLS[s] || SCHOOLS[0];
  const SCREENS = {
    menu: () => `
      <div class="menu-l">
        ${wordmark()}
        <p class="tag">Maple Junction. Two schools, one street, one banner each.</p>
        <nav class="stack">
          <button class="btn big" data-act="goSetup">School Rivalry <small>vs CPUs · 3v3 or 4v4</small></button>
          <button class="btn big alt" data-act="goOnline">Play Online <small>private room with friends</small></button>
          <button class="btn" data-act="goLan">LAN Room</button>
          <button class="btn" data-act="practice">Practice</button>
          <button class="btn" data-act="goVersus">Local Versus <small>split screen</small></button>
          <div class="row"><button class="btn sm" data-act="goControls">Controls</button><button class="btn sm" data-act="goSettings">Settings</button></div>
        </nav>
      </div>
      <aside class="card fighter">
        <div class="ports"><canvas data-portrait="0"></canvas><canvas data-portrait="1"></canvas></div>
        <h2>Canary</h2>
        <p class="role">Opportunist · close to mid range</p>
        <ul class="kit">
          <li><b>Hold E</b> Rev watch · <b>Release</b> Bank · <b>E</b> Stop time</li>
          <li><b>O↓</b> Counter stance · <b>O→</b> LED scatter</li>
          <li><b>O</b> Trombone toss (again: slide) · <b>O↑</b> Climbing net (once per airtime; enemies can break it)</li>
        </ul>
        <p class="note">Robotics club. Trombone for credit. Represents either school.</p>
      </aside>
      <footer class="foot">v${FT.version} · original art, code and sound · <button class="link" data-act="goCredits">about</button></footer>`,
    setup: () => {
      const s = G.settings;
      return `<div class="panel wide">
        <h1>School Rivalry</h1>
        <p class="sub">Find the enemy banner (rear gym, back roof or upper library/arts wing), then carry it back to your gym to score. First to three, eight minutes.</p>
        <div class="schools">${[0, 1].map(i => `<button class="school ${school(i).cls} ${s.school === i ? "sel" : ""}" data-act="school" data-v="${i}">
          <canvas data-portrait="${i}"></canvas><div><b>${school(i).name}</b><span>${school(i).team}</span></div></button>`).join("")}</div>
        <div class="opts">
          <label>Match <select data-set="size"><option value="3" ${s.size == 3 ? "selected" : ""}>3 v 3</option><option value="4" ${s.size == 4 ? "selected" : ""}>4 v 4</option></select></label>
          <label>CPU level <select data-set="diff">${["easy", "normal", "hard"].map(d => `<option ${s.diff === d ? "selected" : ""}>${d}</option>`).join("")}</select></label>
          <label>Your name <input data-set="name" maxlength="14" value="${esc(s.name || "")}" placeholder="Canary"></label>
        </div>
        <div class="row end"><button class="btn ghost" data-act="back">Back</button><button class="btn big go" data-act="startLocal">Ring the bell</button></div>
      </div>`;
    },
    versus: () => `<div class="panel wide">
        <h1>Local Versus</h1>
        <p class="sub">Two players on one computer, split screen. Empty seats are filled by CPUs.</p>
        <div class="opts">
          <label>Player 1 school <select id="v1s"><option value="0">Northfield</option><option value="1">Suncrest</option></select></label>
          <label>Player 1 controls <select id="v1d"><option value="kb1">Keyboard (WASD)</option><option value="pad0">Gamepad 1</option></select></label>
          <label>Player 2 school <select id="v2s"><option value="1">Suncrest</option><option value="0">Northfield</option></select></label>
          <label>Player 2 controls <select id="v2d"><option value="kb2">Keyboard (arrows + numpad)</option><option value="pad1">Gamepad 2</option><option value="pad0">Gamepad 1</option></select></label>
          <label>Match <select id="vsize"><option value="3">3 v 3</option><option value="4">4 v 4</option></select></label>
        </div>
        <div class="row end"><button class="btn ghost" data-act="back">Back</button><button class="btn big go" data-act="startVersus">Start</button></div>
      </div>`,
    online: o => `<div class="panel">
        <h1>${o.lan ? "LAN Room" : "Play Online"}</h1>
        <p class="sub">${o.lan ? "Everyone on the same Wi-Fi opens the address printed by PLAY_LAN.bat." : "Private rooms through the existing FightTab website. Share the invite with friends; no download needed."}</p>
        <div class="opts">
          <label>Your name <input id="oname" maxlength="14" value="${esc(G.settings.name || "")}" placeholder="Canary"></label>
          <label>School <select id="oschool"><option value="0" ${G.settings.school === 0 ? "selected" : ""}>Northfield Owls</option><option value="1" ${G.settings.school === 1 ? "selected" : ""}>Suncrest Wildcats</option></select></label>
        </div>
        <div class="split">
          <div><h3>Host</h3><button class="btn go" data-act="host" data-lan="${o.lan ? 1 : 0}">Create room</button></div>
          <div><h3>Join</h3><input id="ocode" class="code" maxlength="14" placeholder="XXXX-XXXX-XXXX" value="${esc(o.join || "")}"><button class="btn" data-act="join" data-lan="${o.lan ? 1 : 0}">Join room</button></div>
        </div>
        <p class="status" id="ostatus">${o.lan ? "" : "Online rooms use the Enter Firebase project for matchmaking and WebRTC for play."}</p>
        <div class="row"><button class="btn ghost" data-act="back">Back</button></div>
      </div>`,
    lobby: () => {
      const net = G.net; if (!net) return "";
      const room = net.room, host = net.host;
      const code = FTNet.display(room.code || "");
      const people = (room.slots || []).map(slot => {
        const p = slot === room.local ? net.profile : (host ? net.slots[slot] : (room.fighters || {})[slot]) || {};
        const ready = slot === 0 ? true : host ? net.ready[slot] : net.lobby && net.lobby.ready && net.lobby.ready[slot];
        return { slot, name: p.name || "…", school: p.school ?? 0, ready };
      });
      const cfg = host ? net.cfg : (net.lobby && net.lobby.cfg) || {};
      const count = [0, 1].map(t => people.filter(p => p.school === t).length);
      return `<div class="panel wide">
        <h1>Room <span class="codebig">${esc(code)}</span></h1>
        <div class="row"><button class="btn sm" data-act="copy">Copy invite link</button><span class="status" id="ostatus">${host ? "Share the link. Invitations stay open about ten minutes." : "Waiting for the host to start."}</span></div>
        <div class="teams">${[0, 1].map(t => `<div class="team ${school(t).cls}"><h3>${school(t).name} <small>${count[t]}/${cfg.size || 3}</small></h3>
          ${people.filter(p => p.school === t).map(p => `<div class="seatrow"><span class="chip">${p.slot + 1}</span>${esc(p.name)}${p.slot === 0 ? ' <em>host</em>' : ""}${p.slot === room.local ? " <em>you</em>" : ""}<span class="rd ${p.ready ? "y" : ""}">${p.ready ? "ready" : "not ready"}</span></div>`).join("") || '<p class="empty">No players yet</p>'}
          </div>`).join("")}</div>
        ${host ? `<div class="opts">
          <label>Match <select data-set="net.size"><option value="3" ${cfg.size == 3 ? "selected" : ""}>3 v 3</option><option value="4" ${cfg.size == 4 ? "selected" : ""}>4 v 4</option></select></label>
          <label>Empty seats <select data-set="net.fill"><option value="1" ${cfg.fill ? "selected" : ""}>Independent CPUs</option><option value="0" ${!cfg.fill ? "selected" : ""}>Leave empty</option></select></label>
          <label>CPU level <select data-set="net.diff">${["easy", "normal", "hard"].map(d => `<option ${cfg.diff === d ? "selected" : ""}>${d}</option>`).join("")}</select></label>
        </div><p class="sub">Lobby rule: if someone disconnects mid-match, their fighter stands idle — it is never handed to a CPU.</p>` : `<div class="opts">
          <label>Your school <select data-set="net.school"><option value="0" ${net.profile.school === 0 ? "selected" : ""}>Northfield</option><option value="1" ${net.profile.school === 1 ? "selected" : ""}>Suncrest</option></select></label>
          <button class="btn ${net.readyMe ? "go" : ""}" data-act="ready">${net.readyMe ? "Ready ✓" : "Ready up"}</button></div>`}
        <div class="row end"><button class="btn ghost" data-act="leave">Leave</button>${host ? '<button class="btn big go" data-act="hostStart">Start match</button>' : ""}</div>
      </div>`;
    },
    settings: () => {
      const a = FT.Audio.S, s = G.settings;
      return `<div class="panel">
        <h1>Settings</h1>
        <div class="opts col">
          <label>Music <input type="range" min="0" max="1" step="0.05" value="${a.music}" data-set="audio.music"></label>
          <label>Sound effects <input type="range" min="0" max="1" step="0.05" value="${a.sfx}" data-set="audio.sfx"></label>
          <label class="chk"><input type="checkbox" data-set="audio.samples" ${a.samples !== false ? "checked" : ""}> Use supplied combat sounds</label>
          <label class="chk"><input type="checkbox" data-set="audio.mute" ${a.mute ? "checked" : ""}> Mute all audio</label>
          <button class="btn" data-act="testAudio">Test sound effects</button>
          <label>Screen shake <input type="range" min="0" max="1" step="0.25" value="${s.shake}" data-set="shake"></label>
          <label class="chk"><input type="checkbox" data-set="flashes" ${s.flashes ? "checked" : ""}> Impact flashes</label>
          <label class="chk"><input type="checkbox" data-set="intense" ${s.intense ? "checked" : ""}> Intense effects (impact frames)</label>
          <label class="chk"><input type="checkbox" data-set="showFPS" ${s.showFPS !== false ? "checked" : ""}> Show frame rate (FPS)</label>
          <label class="chk"><input type="checkbox" data-set="spatialCloth" ${s.spatialCloth !== false ? "checked" : ""}> Spatial skirt and hair motion (visual only)</label>
          <label class="chk"><input type="checkbox" data-set="volumeRig" ${s.volumeRig === true ? "checked" : ""}> Experimental spatial limb volumes (visual only)</label>
          <label class="chk"><input type="checkbox" data-set="labels" ${s.labels ? "checked" : ""}> Name tags over fighters</label>
          <label class="chk"><input type="checkbox" data-set="autoCombos" ${s.autoCombos !== false ? "checked" : ""}> Ground and aerial auto-combo assistance</label>
        </div>
        <div class="row end"><button class="btn" data-act="back">Done</button></div>
      </div>`;
    },
    controls: () => {
      const k = FT.Input.keys();
      const row = (a, label) => `<tr><td>${label}</td>${[0, 1].map(p => `<td><button class="key" data-act="rebind" data-p="${p}" data-a="${a}">${esc((k[p][a] || []).map(FT.Input.label).join(" / "))}</button></td>`).join("")}<td class="pad">${padLabel(a)}</td></tr>`;
      return `<div class="panel wide scroll">
        <h1>Controls</h1>
        <p class="sub">Click a key to rebind it. Directions choose the version of every attack and special: neutral, forward, up, down.</p>
        <table class="keys"><tr><th>Action</th><th>Player 1</th><th>Player 2</th><th>Gamepad</th></tr>${FT.Input.ACTIONS.map(([a, l]) => row(a, l)).join("")}
        <tr><td>Campus map · pause · practice tools</td><td>M · Esc · Tab</td><td>—</td><td>Back · Start</td></tr></table>
        <p class="sub">Stairs: hold up + movement to climb. At the turn landing reverse direction and keep holding up. Hold down + movement at the top of a return staircase to descend; reverse again at the landing. Walking without up at ground level passes underneath.</p>
        <h3>Canary</h3>
        <div class="movelist">
          <div><b>Light / Medium / Heavy</b> with no direction, forward, up or down — on the ground and in the air. Chain light → medium → heavy on hit. Up-heavy launches; jump-cancel it and follow up in the air. Down-heavy in the air is a heel drop that spikes.</div>
          <div><b>Auto-combos:</b> tap the same neutral attack after a hit (J: 4, K/L: 3, air J/K/L: 3). Only Up + J begins a five-hit aerial pursuit; release direction and tap J after each hit. Holding the button does not repeat. Guarded hits and whiffs cannot advance the auto route. Directional attacks and other buttons branch manually. Toggle assistance in Settings.</div>
          <div><b>Shift</b> dashes on the ground, air-dashes in the air (attack out of it), and with guard held rolls or dodges. After three hits, Shift breaks away from a combo (10 s cooldown). <b>Down + direction + Shift</b> slides; hold down to preserve momentum, accelerate downhill and pass under desks. Release down to stand, or jump when clear.</div>
          <div><b>U</b> guards in all directions; tapping it just before a hit parries. Crouch-guard lows, stand-guard overheads. <b>I</b> grabs (beats guard) — then a direction throws. Grab chairs, desks or a teammate to carry them.</div>
          <div><b>O + down</b> counter stance: vulnerable windup, then a short active window; a hit during the window is cancelled and time stops for 1 s, or spends a valid bank of 2 s or more. <b>O + side</b> scatters explosive LED bulbs. Long windup and recovery in normal time; much faster during your own time stop. Nearby bulbs trigger delayed chain bursts, and cover or guard can protect against them. In midair, she throws them diagonally downward and recoils slightly backward and upward. <b>O</b> tosses her trombone — press O again to extend or retract the slide, even on the ground. Retrieve your own trombone using F or I; walking over it does not collect it. <b>O + up</b> unfolds a gym climbing net. Allies hold up/down to grab it, move in all directions and jump off. Enemies are tangled and must mash fresh inputs to escape. One net per player, 4.5 s lifetime.</div>
          <div><b>Hold E</b> to rev the watch (up to 5 s). Move at reduced speed. <b>Release E</b> to lock in the charge (2 s minimum; shorter revs are lost). Press E again to spend the entire bank after 3 startup frames. No topping up: once banked, the next E press activates. Getting hit interrupts revving and locks any valid charge. Striking frozen objects stacks knockback until time resumes. A frozen player sees the first stopped frame and can press E to spend a valid bank. Everyone with a running personal timer can move and fight each other without ending their stops. Contact with a frozen target or pressing E ends only your own stop. When your timer runs out, you freeze again if another stop remains. Leaving the room ends your stop.</div>
          <div><b>F</b> picks up nearby objects or banners, then teammates; otherwise uses a nearby lift button or door. Hit someone hard into a closed door and they burst through to the next room. <b>G</b> calls the freight lift to your floor; stand on the platform and press <b>F</b> or <b>G</b> to ride. <b>I</b> grabs an enemy banner or returns a dropped friendly banner. While carrying, <b>I</b>, an attack or <b>B</b> chucks it in the held direction; teammates can grab it in flight. Bring it to your gym to score; <b>↓ + I</b> drops it. <b>Q</b> pings your spot; <b>M</b> opens the map.</div>
        </div>
        <div class="row end"><button class="btn ghost" data-act="resetKeys">Reset keys</button><button class="btn" data-act="back">Done</button></div>
      </div>`;
    },
    pause: () => `<div class="panel narrow">
        <h1>${G.net ? "Menu" : "Paused"}</h1>
        ${G.net ? '<p class="sub">Online play keeps running.</p>' : ""}
        <nav class="stack"><button class="btn big" data-act="resume">Resume</button><button class="btn" data-act="goControls">Controls</button><button class="btn" data-act="goSettings">Settings</button>
        ${G.practice ? '<button class="btn" data-act="tools">Practice tools</button>' : ""}<button class="btn ghost" data-act="quit">Quit to menu</button></nav>
      </div>`,
    results: r => {
      const win = r.winner;
      const title = win < 0 ? "Draw" : (win ? "Suncrest" : "Northfield") + " wins";
      const rows = t => r.players.filter(p => p.team === t).map(p => `<tr><td><span class="chip">${p.seat + 1}</span>${esc(p.name)}${p.cpu ? " <em>CPU</em>" : ""}</td><td>${p.caps}</td><td>${p.returns}</td><td>${p.kos}</td><td>${p.downs}</td><td>${p.dmg}</td></tr>`).join("");
      return `<div class="panel wide results ${win === 1 ? "south" : win === 0 ? "north" : ""}">
        <div class="final"><span class="n">${r.score[0]}</span><h1>${title}</h1><span class="s">${r.score[1]}</span></div>
        <p class="sub">${r.reason === "time" ? "Time ran out." : "Three captures."}</p>
        <div class="teams">${[0, 1].map(t => `<div class="team ${school(t).cls}"><h3>${school(t).name}</h3><table class="stats"><tr><th></th><th>Caps</th><th>Returns</th><th>KOs</th><th>Downs</th><th>Dmg</th></tr>${rows(t)}</table></div>`).join("")}</div>
        <div class="row end">${!G.net || G.net.host ? '<button class="btn big go" data-act="rematch">Rematch</button>' : '<span class="status">Waiting for the host…</span>'}<button class="btn ghost" data-act="quit">Menu</button></div>
      </div>`;
    },
    tools: () => {
      const P = G.practice || {};
      return `<div class="tools">
        <h3>Practice tools <small>Tab closes</small></h3>
        <label>Dummy <select data-set="p.dummy">${["stand", "crouch", "guard", "lowguard", "jump", "tech", "cpu"].map(d => `<option ${P.dummy === d ? "selected" : ""}>${d}</option>`).join("")}</select></label>
        <div class="row"><button class="btn sm" data-act="p.hitboxes">${P.hitboxes ? "Hide" : "Show"} hitboxes</button><button class="btn sm" data-act="p.reset">Reset</button></div>
        <div class="row"><button class="btn sm" data-act="p.infinite">${P.infinite ? "Normal" : "Instant"} watch charge</button><button class="btn sm" data-act="p.restore">Restore room</button></div>
        <label>Spawn <span class="row">${["chair", "desk", "ball", "cart", "can", "trashcan"].map(k => `<button class="btn xs" data-act="p.prop" data-v="${k}">${k}</button>`).join("")}</span></label>
        <label>Go to <select data-set="p.room">${C.rooms.map(r => `<option value="${r.id}">${r.name}</option>`).join("")}</select></label>
      </div>`;
    },
    credits: () => `<div class="panel">
        <h1>About FightTab</h1>
        <p>Every image, animation, sound and line of music in this build is authored directly in code (Canvas vector drawing and WebAudio synthesis). No generated images, samples or third-party art.</p>
        <p>Northfield Academy, Suncrest High and Maple Junction are fictional. Online rooms use the existing FightTab website and Firebase project.</p>
        <div class="row end"><button class="btn" data-act="back">Back</button></div></div>`
  };
  function padLabel(a) {
    const n = { 0: "A", 1: "B", 2: "X", 3: "Y", 4: "LB", 5: "RB", 6: "LT", 7: "RT", 11: "R3 / right stick", 12: "D-pad ↑", 13: "D-pad ↓", 14: "D-pad ←", 15: "D-pad →" };
    if (["left", "right", "up", "down"].includes(a)) return "Left stick";
    return (FT.Input.PAD[a] || []).map(i => n[i] || i).join(" / ");
  }
  let stack = [];
  function go(name, o) { stack.push([UI.current, UI.opts]); UI.show(name, o); }
  function back() { const p = stack.pop(); if (p) UI.show(p[0], p[1]); else UI.show(G.mode === "match" ? "pause" : "menu"); }
  function status(t) { const el = document.getElementById("ostatus"); if (el) el.textContent = t; }
  function profileFromForm() {
    const name = (document.getElementById("oname")?.value || G.settings.name || "Player").trim().slice(0, 14) || "Player";
    const school = +(document.getElementById("oschool")?.value || 0);
    G.settings.name = name; G.settings.school = school; G.saveSettings();
    return { name, school };
  }
  const netCb = { lobby: () => { if (G.mode !== "match") UI.show("lobby"); }, error: m => { status(m); if (UI.current !== "online" && G.mode !== "match") UI.show("online", { lan: G.net && G.net.lan }); setTimeout(() => status(m), 0); if (G.mode === "match") { G.toast = m; G.toastT = 600; } }, status: s => status(s) };
  async function act(a, el) {
    switch (a) {
      case "goSetup": go("setup"); break;
      case "goOnline": go("online", { lan: false }); break;
      case "goLan": go("online", { lan: true }); break;
      case "goVersus": go("versus"); break;
      case "goSettings": go("settings"); break;
      case "goControls": go("controls"); break;
      case "goCredits": go("credits"); break;
      case "back": back(); break;
      case "school": G.settings.school = +el.dataset.v; G.saveSettings(); UI.show("setup"); break;
      case "startLocal": stack = []; G.startLocal({ size: +G.settings.size, school: G.settings.school, diff: G.settings.diff }); break;
      case "practice": stack = []; G.startPractice({ school: G.settings.school }); break;
      case "startVersus": {
        const v = id => document.getElementById(id).value;
        stack = [];
        G.startLocal({ size: +v("vsize"), diff: "normal", locals: [{ device: v("v1d"), team: +v("v1s"), name: "Player 1" }, { device: v("v2d"), team: +v("v2s"), name: "Player 2" }] });
        break;
      }
      case "host": {
        const prof = profileFromForm(); status("Creating room…");
        try { await G.hostRoom(el.dataset.lan === "1", prof, netCb); UI.show("lobby"); } catch (e) { status(FTNet.pretty(e)); }
        break;
      }
      case "join": {
        const prof = profileFromForm(); const code = document.getElementById("ocode").value;
        status("Joining…");
        try { await G.joinRoom(el.dataset.lan === "1", code, prof, netCb); } catch (e) { status(FTNet.pretty(e)); }
        break;
      }
      case "copy": {
        const net = G.net; if (!net) break;
        let base = location.origin + location.pathname;
        if (net.lan) { try { const info = await (await fetch("/_fighttab/info")).json(); if (info.inviteBase) base = info.inviteBase.replace(/\?lan=1$/, ""); } catch (_) {} }
        const url = base + "?room=" + net.room.code + (net.lan ? "&lan=1" : "");
        try { await navigator.clipboard.writeText(url); status("Invite link copied."); } catch (_) { status(url); }
        break;
      }
      case "ready": G.net.readyMe = !G.net.readyMe; G.sendReady(G.net.readyMe); UI.show("lobby"); break;
      case "hostStart": { const err = G.hostStart(); if (err) status(err); break; }
      case "leave": G.endNet(); stack = []; UI.show("menu"); break;
      case "resume": if (!G.net) G.paused = false; UI.show(null); break;
      case "quit": stack = []; G.toMenu(); break;
      case "rematch": if (G.net) G.hostRematch(); else G.startLocal({ size: G.cfg.size, school: G.settings.school, diff: G.cfg.diff, locals: G.cfg.seats.filter(s => s.ctrl !== "cpu").map(s => ({ device: s.ctrl, team: s.team, name: s.name })) }); break;
      case "rebind": el.textContent = "press a key…"; FT.Input.rebind(+el.dataset.p, el.dataset.a, () => UI.show("controls")); break;
      case "testAudio": {const ok=await FT.Audio.testSound();const s=FT.Audio.status();el.textContent=ok?(FT.Audio.S.mute||FT.Audio.S.sfx===0?"Audio muted / volume zero":`Sound test • ${s.samples}/${s.expected} samples loaded`):"Audio blocked — click again";break;}
      case "resetKeys": FT.Input.reset(); UI.show("controls"); break;
      case "tools": G.practice.tools = true; UI.show("tools"); break;
      default:
        if (a.startsWith("p.")) { G.practiceCmd(a.slice(2), el.dataset.v); if (a !== "p.prop") UI.show("tools"); }
    }
  }
  function setting(el) {
    const k = el.dataset.set, v = el.type === "checkbox" ? el.checked : el.value;
    if (k.startsWith("audio.")) { FT.Audio.set(k.slice(6), el.type === "range" ? +v : v); return; }
    if (k.startsWith("net.")) {
      const net = G.net; if (!net) return; const key = k.slice(4);
      if (key === "school") { net.profile.school = +v; G.sendSel(net.profile); return; }
      net.cfg[key] = key === "size" ? +v : key === "fill" ? v === "1" : v; G.lobbyBroadcast(); UI.show("lobby"); return;
    }
    if (k.startsWith("p.")) { G.practiceCmd(k.slice(2), k === "p.room" ? +v : v); return; }
    G.settings[k] = el.type === "range" ? +v : el.type === "checkbox" ? v : k === "size" ? +v : v;
    G.saveSettings();
    G.renderers.forEach(r => Object.assign(r.settings, G.settings));
  }
  FT.UI = UI;
})(globalThis);
