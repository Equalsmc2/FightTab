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
    root.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b && !b.disabled) { const a=b.dataset.act;if (!["ncSend","ncLocal","ready","hostStart","testAudio","copy","host","join"].includes(a)) FT.Audio.interfaceSound(a==="back"||a==="resume"||a==="leave"||a==="quit"?"back":a==="school"?"select":a.startsWith("go")?"enter":"button"); act(a, b); } });
    root.addEventListener("change", e => { const b = e.target.closest("[data-set]"); if (b) { setting(b);if(b.type!=="range"&&b.dataset.set!=="audio.mute"&&b.dataset.set!=="audio.samples")FT.Audio.interfaceSound(b.type==="checkbox"?(b.checked?"on":"off"):"select"); } });
    root.addEventListener("input", e => { const b = e.target.closest("[data-set]"); if (b && b.type === "range") setting(b);else if(["nc-feedback","nc-code","nc-name"].includes(e.target.id)&&e.inputType==="insertText")FT.Audio.interfaceSound("type"); });
    root.addEventListener('keydown',e=>{if(!['ncJoin','ncIdentity'].includes(UI.current))return;if(e.key==='Escape'){e.preventDefault();back();}else if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox'){e.preventDefault();act(UI.current,{dataset:{}});}});
    UI.show("menu");
    FT.Audio.music("menu");
  };
  UI.blocking = () => !!UI.current && UI.current !== "tools";
  UI.show = function (name, opts = {}) {
    UI.current = name; UI.opts = opts;
    FT.Input.active = !name || name === "tools";
    FT.Mobile?.sync();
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
    FT.drawFighter(ctx, { x: 0, y: 0, face: 1, state: "stand", sf: 0, vx: 0, char: FT.characterId(cv.dataset.char||G.settings.char), uniform: u, team: u }, { t: 0, seat: 0, uniform: u, fx: false, hasTromb: true, px: 1.4 });
    ctx.restore();
  }
  const wordmark = () => `<div class="wordmark"><span class="w1">FIGHT</span><span class="w2">TAB</span><i></i></div>`;
  const school = s => SCHOOLS[s] || SCHOOLS[0];
  const chars=(selected)=>Object.keys(FT.fighters).map(id=>`<option value="${id}" ${FT.characterId(selected)===id?"selected":""}>${FT.fighters[id].name}${id==="dummy"?" (momentum brawler)":""}</option>`).join("");
  const localSizes=(selected=3)=>Array.from({length:Math.min(4,Object.keys(FT.fighters).length)},(_,i)=>i+1).filter(n=>n>=3).map(n=>`<option value="${n}" ${Number(selected)===n?"selected":""}>${n} v ${n}</option>`).join("");
  const SCREENS = {
    ncJoin: () => `<div class="panel nc-panel nc-entry"><div class="nc-eyebrow">NON-CANNON / JOIN</div><label for="nc-code">Room invitation code</label><input autofocus id="nc-code" maxlength="40" autocomplete="off" placeholder="XXXX-XXXX-XXXX"><div class="row"><button class="btn go" data-act="ncJoin">Join room</button><button class="btn ghost" data-act="back">Cancel</button></div><p class="sub" id="ostatus" role="status"></p></div>`,
    ncInvite: () => {const n=G.net;if(!n)return '';const code=FTNet.display(n.room.code||'');return `<div class="panel nc-panel nc-entry"><div class="nc-eyebrow">NON-CANNON / INVITE</div><label>${n.mass?"Mass Lobby":"Room code"}</label><div class="nc-room-code">${n.mass?`${n.room.slots.length} connected`:esc(code)}</div><p class="sub">${n.room.locked?'This room is sealed for the current group.':'Share this code or copy the invitation link.'}</p><div class="row"><button class="btn go" data-act="copy" ${n.room.locked?'disabled':''}>Copy invite link</button><button class="btn ghost" data-act="back">Return</button></div><p id="ostatus" class="sub" role="status"></p><div class="nc-invite-roster">${(n.room.slots||[]).map(k=>{const p=G.ncProfile(k);return `<div>${esc(p?.name||'Connecting…')} <small>${G.ncIsReady(k)?'Ready':'Not ready'}</small></div>`;}).join('')}</div></div>`;},
    ncIdentity: () => `<div class="panel nc-panel nc-entry"><div class="nc-eyebrow">NON-CANNON / IDENTITY</div><label for="nc-name">Player name</label><input autofocus id="nc-name" maxlength="14" autocomplete="nickname" value="${esc(G.settings.name||'Player')}"><label class="nc-network"><input type="checkbox" id="nc-lan" ${G.hub?.lan?'checked':''}> Use LAN instead of online</label><div class="row"><button class="btn go" data-act="ncIdentity">Keep</button><button class="btn ghost" data-act="back">Cancel</button></div></div>`,
    ncCredits: () => `<div class="panel nc-panel nc-credits"><div class="nc-eyebrow">NON-CANNON / ACKNOWLEDGEMENTS</div><h1>Credits</h1><div class="nc-note-list"><section><h3>Clair de Lune (Chill-Hop)</h3><p>FSM Team, &lt; e s c p &gt; &amp; Claude Debussy</p><p class="sub">Lobby music · original MP3, looped in game; playback volume adjusted.</p><p><a href="https://www.free-stock-music.com/fsm-team-escp-debussy-clair-de-lune-chill-hop.html" target="_blank" rel="noopener noreferrer">Track source</a> · <a href="https://www.escp.space" target="_blank" rel="noopener noreferrer">Artist</a> · <a href="https://escp-music.bandcamp.com" target="_blank" rel="noopener noreferrer">Bandcamp</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p></section><section><h3>Combat audio</h3><p>Foley · Kinoton · <a href="https://freesound.org/people/Kinoton/packs/20685/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p>Fighting Sounds · Studio Bonk (studiobonk) · <a href="https://freesound.org/people/studiobonk/packs/36052/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p><p>Footsteps, Tile, Male Sneakers · SpliceSound · <a href="https://freesound.org/people/SpliceSound/packs/10627/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p>Impact Sounds · Kenney · <a href="https://kenney.nl/assets/impact-sounds" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p>Fantozzi’s Footsteps · Fantozzi (submitted by qubodup) · <a href="https://opengameart.org/content/fantozzis-footsteps-grasssand-stone" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p>37 hits/punches · Independent.nu (submitted by qubodup) · <a href="https://opengameart.org/content/37-hitspunches" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p class="sub">Kinetic Foley: individual events trimmed, pitch-adjusted, filtered, layered and encoded for FightTab. See audio/audio-manifest.json for per-file source and edit details.</p><p>75 CC0 Breaking / Falling / Hit SFX · rubberduck · <a href="https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a></p><p>Glass Break · Till Behrend (submitted by TinyWorlds) · <a href="https://opengameart.org/content/glass-break" target="_blank" rel="noopener noreferrer">source</a> · CC0</p><p>Atmospheric Interaction Sound Pack · legoluft (submitted by qubodup) · <a href="https://opengameart.org/content/atmospheric-interaction-sound-pack" target="_blank" rel="noopener noreferrer">source</a> · CC0</p><p class="sub">Clockwork, adhesive and cushion sounds include original synthesis made for FightTab. Full per-file record: docs/audio/audio-manifest.json.</p></section><section><h3>Harrison — recorded pressure and timing</h3><p>Sonic Boom · qubodup · <a href="https://freesound.org/people/qubodup/sounds/182050/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p>G08-18-Aircraft-Sonic Boom.wav · craigsmith · <a href="https://freesound.org/people/craigsmith/sounds/437881/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p>Whip Crack 01.wav · CGEffex · <a href="https://freesound.org/people/CGEffex/sounds/93100/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p><p>Jet Plane Flyby.flac · qubodup · <a href="https://freesound.org/people/qubodup/sounds/189446/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p>Whoosh - 70cm metal pipe - OS ST 1 · Sadiquecat · <a href="https://freesound.org/people/Sadiquecat/sounds/855833/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p>whip_crack.flac · chadwellAK · <a href="https://freesound.org/people/chadwellAK/sounds/160887/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">CC BY 3.0</a></p><p>Crack_glass.wav · 13FPanska_Cerny_Jan · <a href="https://freesound.org/people/13FPanska_Cerny_Jan/sounds/379008/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p>Mixed Whip Crack 1.wav · peterbullmusic · <a href="https://freesound.org/people/peterbullmusic/sounds/351267/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p>glass-explosion_01.ogg · C_Rogers · <a href="https://freesound.org/people/C_Rogers/sounds/203371/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p>Metal Click.wav · Sheyvan; recorded by Jonas Becher, edited by Philipp Grzemba · <a href="https://freesound.org/people/Sheyvan/sounds/475195/" target="_blank" rel="noopener noreferrer">source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p class="sub">Edited excerpts, pitch, filtering, layering and loop preparation; per-file details in audio/audio-manifest.json.</p></section><section><h3>Pause / Resume</h3><p>CJspellsfish · <a href="https://freesound.org/people/CJspellsfish/sounds/609579/" target="_blank" rel="noopener noreferrer">Freesound</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a></p><p class="sub">Canary time stop and resume · split, tempo-adjusted, level-adjusted and faded to fit the existing cinematic poses.</p></section><section><h3>"Boogie Party"</h3><p>Kevin MacLeod (incompetech.com)</p><p class="sub">Combat music · Licensed under Creative Commons: By Attribution 4.0 License</p><p><a href="https://incompetech.com/music/royalty-free/index.html?Search=Search&amp;isrc=USUAN2200002" target="_blank" rel="noopener noreferrer">Track source</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p></section><section><h3>Heavy Battle 1</h3><p>MintoDog</p><p class="sub">Harrison speed music · CC0 · re-encoded at -1.5 dB, loop length unchanged.</p><p><a href="https://opengameart.org/content/heavy-battle-1" target="_blank" rel="noopener noreferrer">Track source</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a></p></section><section><h3>SND01 — sine</h3><p>Yasuhiro Tsuchiya / SND</p><p class="sub">Interaction sound design · selected original samples integrated into the game.</p><a href="https://snd.dev/" target="_blank" rel="noopener noreferrer">SND · source and terms</a></section></div><button class="btn" data-act="back">Return to lobby</button></div>`,
    ncUpdates: () => `<div class="panel nc-panel"><div class="nc-eyebrow">NON-CANNON / RELEASE NOTES</div><h1>What's new</h1><p class="sub">${esc(FT.ReleaseNotes?.version||FT.edition)}</p><div class="nc-note-list">${(FT.ReleaseNotes?.entries||[]).map(e=>`<section><h3>${esc(e.title)}</h3>${e.date?`<small>${esc(e.date.slice(0,10))}</small>`:''}<ul>${(e.items||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>`).join('')||'<p>No published changes yet.</p>'}</div><p class="sub">Interface sound design: SND01 “sine” — Yasuhiro Tsuchiya / <a href="https://snd.dev/" target="_blank" rel="noopener noreferrer">SND</a>.</p><button class="btn" data-act="back">Return to lobby</button></div>`,
    ncFeedback: () => `<div class="panel nc-panel"><div class="nc-eyebrow">NON-CANNON / IDEAS</div><h1>Help shape FightTab</h1><p class="sub">Suggestions, bugs, or things you'd like to see. Please don't include personal information.</p><label for="nc-feedback">Your recommendation</label><textarea id="nc-feedback" maxlength="2000" rows="5" placeholder="Tell me what you're thinking…"></textarea><p class="sub" id="nc-feedback-status" role="status">Online sends to the developer's inbox once the project owner has configured it.</p><div class="row"><button class="btn go" data-act="ncSend">Send online</button><button class="btn sm" data-act="ncLocal">Save on this browser only</button></div><button class="btn ghost" data-act="back">Return to lobby</button></div>`,
    menu: () => `
      <div class="menu-l">
        ${wordmark()}
        <p class="tag">Maple Junction. Two schools, one street, one banner each.</p>
        <p class="asset-note">ALL AI ASSETS ARE JUST PLACEHOLDERS AND WILL BE REPLACED ONCE ABLE</p>
        <label class="character-select">Fighter <select data-set="char">${chars(G.settings.char)}</select></label>
        <nav class="stack">
          <button class="btn big" data-act="goSetup">School Rivalry <small>vs CPUs · unique fighters</small></button>
          <button class="btn big alt" data-act="goOnline">Play Online <small>private room with friends</small></button>
          <button class="btn" data-act="goLan">LAN Room</button>
          <button class="btn" data-act="practice">Practice</button>
          <button class="btn" data-act="track">Endless track <small>Harrison speed lab</small></button>
          <button class="btn" data-act="goVersus">Local Versus <small>split screen</small></button>
          <div class="row"><button class="btn sm" data-act="goControls">Controls</button><button class="btn sm" data-act="goSettings">Settings</button></div>
          ${FT.Hub ? '<button class="btn sm" data-act="goHub">Enter Non-Cannon</button>' : ""}
        </nav>
      </div>
      <aside class="card fighter">
        <div class="ports"><canvas data-portrait="0"></canvas><canvas data-portrait="1"></canvas></div>
        <h2>${FT.fighters[FT.characterId(G.settings.char)].name}</h2>
        ${G.settings.char==="janny"?`<p class="role">Sticky notes</p><p class="note">Tap E to throw a note that copies a movable prop on contact. Hold E and press W, WD, D, DS, S, SA, A or AW to recall a matching color.</p>`:G.settings.char==="dummy"?`<p class="role">Momentum brawler</p><p class="note">Q/P captures your momentum; tap Q on the glass projection beat to compound it. E/; releases in the held direction (or facing), and redirects live momentum without banking it. Hold Q to absorb incoming motion without a timing bonus. Hold E to curve your trajectory at full simulation speed. Alternate Q then E to build speed. Strikes redirect objects, grabs bank moving props, throws release momentum. O: Kinetic Punch · Side: Gym scooter · Down: Grab Counter · Up: Springboard bounce. Retrieve settled scooter with F; the bounce pad persists. <b>YOmotion:</b> slow-frame close combat above sprint speed. <b>Residual Momentum:</b> above 26, redshifted active strike poses briefly retain their original hitboxes; above 40 they last longer. No reversal needed.</p>`:`<p class="role">Opportunist · close to mid range</p>
        <ul class="kit">
          <li><b>Hold E</b> Rev watch · <b>Release</b> Bank · <b>E</b> Stop time</li>
          <li><b>O↓</b> Whoopee cushion (again: pop) · <b>O→</b> Pop-it scatter</li>
          <li><b>O</b> Trombone toss (again: slide) · <b>O↑</b> Climbing net (once per airtime; enemies can break it)</li>
        </ul>
        `}
      </aside>
      <footer class="foot">v${FT.version} · development build · <button class="link" data-act="goCredits">about</button></footer>`,
    setup: () => {
      const s = G.settings;
      return `<div class="panel wide">
        <h1>School Rivalry</h1>
        <p class="sub">Find the enemy banner (rear gym, back roof or upper library/arts wing), then carry it back to your gym to score. First to three, eight minutes. Each school drafts one of each fighter; currently 3v3.</p>
        <div class="schools">${[0, 1].map(i => `<button class="school ${school(i).cls} ${s.school === i ? "sel" : ""}" data-act="school" data-v="${i}">
          <canvas data-portrait="${i}"></canvas><div><b>${school(i).name}</b><span>${school(i).team}</span></div></button>`).join("")}</div>
        <div class="opts">
          <label>Fighter <select data-set="char">${chars(s.char)}</select></label>
          <label>Match <select data-set="size">${localSizes(s.size)}</select></label>
          <label>CPU level <select data-set="diff">${["easy", "normal", "hard"].map(d => `<option ${s.diff === d ? "selected" : ""}>${d}</option>`).join("")}</select></label>
          <label>Your name <input data-set="name" maxlength="14" value="${esc(s.name || "")}" placeholder="Canary"></label>
        </div>
        <div class="row end"><button class="btn ghost" data-act="back">Back</button><button class="btn big go" data-act="startLocal">Ring the bell</button></div>
      </div>`;
    },
    versus: () => `<div class="panel wide">
        <h1>Local Versus</h1>
        <p class="sub">Two players on one computer, split screen. Empty seats are filled by different CPUs. No duplicate fighters on the same school.</p>
        <div class="opts">
          <label>Player 1 fighter <select id="v1c">${chars(G.settings.char)}</select></label>
          <label>Player 2 fighter <select id="v2c">${chars("dummy")}</select></label>
          <label>Player 1 school <select id="v1s"><option value="0">Northfield</option><option value="1">Suncrest</option></select></label>
          <label>Player 1 controls <select id="v1d"><option value="kb1">Keyboard (WASD)</option><option value="pad0">Gamepad 1</option></select></label>
          <label>Player 2 school <select id="v2s"><option value="1">Suncrest</option><option value="0">Northfield</option></select></label>
          <label>Player 2 controls <select id="v2d"><option value="kb2">Keyboard (arrows + numpad)</option><option value="pad1">Gamepad 2</option><option value="pad0">Gamepad 1</option></select></label>
          <label>Match <select id="vsize">${localSizes()}</select></label>
        </div>
        <p class="status" id="ostatus"></p><div class="row end"><button class="btn ghost" data-act="back">Back</button><button class="btn big go" data-act="startVersus">Start</button></div>
      </div>`,
    online: o => `<div class="panel">
        <h1>${o.lan ? "LAN Room" : "Play Online"}</h1>
        <p class="sub">${o.lan ? "Everyone on the same Wi-Fi opens the address printed by PLAY_FIGHTTAB.bat --lan." : "Private rooms through the existing FightTab website. Share the invite with friends; no download needed."}</p>
        <div class="opts">
          <label>Your name <input id="oname" maxlength="14" value="${esc(G.settings.name || "")}" placeholder="Canary"></label>
          <label>Fighter <select id="ochar">${chars(G.settings.char)}</select></label>
          <label>School <select id="oschool"><option value="0" ${G.settings.school === 0 ? "selected" : ""}>Northfield Owls</option><option value="1" ${G.settings.school === 1 ? "selected" : ""}>Suncrest Wildcats</option></select></label>
        </div>
        <div class="split">
          <div><h3>Host</h3><button class="btn go" data-act="host" data-lan="${o.lan ? 1 : 0}">Create room</button></div>
          <div><h3>Join</h3><input id="ocode" class="code" maxlength="14" placeholder="XXXX-XXXX-XXXX" value="${esc(o.join || "")}"><button class="btn" data-act="join" data-lan="${o.lan ? 1 : 0}">Join room</button></div>
        </div>
        <p class="status" id="ostatus">${o.lan ? "" : "Online rooms use the Enter Firebase project for matchmaking and WebRTC for play."}</p>
        <div class="row"><button class="btn ghost" data-act="back">Back</button><button class="btn sm ghost" data-act="${o.lan ? "goOnline" : "goLan"}">${o.lan ? "Use online rooms instead" : "Use a LAN room instead"}</button></div>
      </div>`,
    lobby: () => {
      const net = G.net; if (!net) return "";
      const room = net.room, host = net.host;
      const code = FTNet.display(room.code || "");
      const people = (room.slots || []).map(slot => {
        const p = slot === room.local ? net.profile : (host ? net.slots[slot] : (room.fighters || {})[slot]) || {};
        const ready = G.hub?.online?G.ncIsReady(slot):slot === 0 ? true : host ? net.ready[slot] : net.lobby && net.lobby.ready && net.lobby.ready[slot];
        return { slot, name: p.name || "…", school: p.school ?? 0, char:FT.characterId(p.char), ready };
      });
      const cfg = host ? net.cfg : (net.lobby && net.lobby.cfg) || {};
      const count = [0, 1].map(t => people.filter(p => p.school === t).length);
      return `<div class="panel wide ${G.hub?.online?'nc-panel nc-room':''}">
        <h1>${net.mass?"Gathering · Mass Lobby":`Room <span class="codebig">${esc(code)}</span>`}</h1>
        <div class="row"><button class="btn sm" data-act="copy">Copy invite link</button><span class="status" id="ostatus">${net.mass?`${people.length} connected · ready players join the next match`:host ? "Share the link. Invitations stay open about ten minutes." : "Waiting for the host to start."}</span></div>
        <div class="teams">${[0, 1].map(t => `<div class="team ${school(t).cls}"><h3>${school(t).name} <small>${net.mass?count[t]:`${count[t]}/${cfg.size || 3}`}</small></h3>
          ${people.filter(p => p.school === t).map(p => `<div class="seatrow"><span class="chip">${net.mass?people.indexOf(p)+1:p.slot + 1}</span>${esc(p.name)} · ${FT.fighters[FT.characterId(p.char)].name}${p.slot === 0 ? ' <em>host</em>' : ""}${p.slot === room.local ? " <em>you</em>" : ""}<span class="rd ${p.ready ? "y" : ""}">${p.ready ? "ready" : "not ready"}</span>${net.mass&&host&&p.slot!==0?`<button class="btn sm ghost" data-act="massKick" data-v="${p.slot}">Kick</button>`:""}</div>`).join("") || '<p class="empty">No players yet</p>'}
          </div>`).join("")}</div>
        ${host&&net.mass?`<div class="opts"><button class="btn" data-act="massBalance">Balance ready players</button><p class="sub">Host must be ready. Up to 16 active fighters; others remain in Gathering. Uneven teams and duplicate characters are allowed.</p></div>`:host ? `<div class="opts">
          <label>Match <select data-set="net.size"><option value="3" ${cfg.size == 3 ? "selected" : ""}>3 v 3</option><option value="4" ${cfg.size == 4 ? "selected" : ""}>4 v 4</option></select></label>
          <label>Empty seats <select data-set="net.fill"><option value="1" ${cfg.fill ? "selected" : ""}>Independent CPUs</option><option value="0" ${!cfg.fill ? "selected" : ""}>Leave empty</option></select></label>
          <label>CPU level <select data-set="net.diff">${["easy", "normal", "hard"].map(d => `<option ${cfg.diff === d ? "selected" : ""}>${d}</option>`).join("")}</select></label>
        </div><p class="sub">Lobby rule: if someone disconnects mid-match, their fighter stands idle — it is never handed to a CPU.</p>` : G.hub?.online?'<p class="sub">Strike Team or Ready in Non-Cannon to change your selection.</p>':`<div class="opts">
          <label>Your school <select data-set="net.school"><option value="0" ${net.profile.school === 0 ? "selected" : ""}>Northfield</option><option value="1" ${net.profile.school === 1 ? "selected" : ""}>Suncrest</option></select></label>
          <button class="btn ${net.readyMe ? "go" : ""}" data-act="ready">${net.readyMe ? "Ready ✓" : "Ready up"}</button></div>`}
        <div class="row end">${G.hub?.online?'<button class="btn go" data-act="back">Back to Non-Cannon</button>':`<button class="btn ghost" data-act="leave">Leave</button>${host ? '<button class="btn big go" data-act="hostStart">Start match</button>' : ""}`}</div>
      </div>`;
    },
    settings: () => {
      const a = FT.Audio.S, s = G.settings;
      return `<div class="panel">
        <h1>Settings</h1>
        <div class="opts col">
          <label>Music <input type="range" min="0" max="1" step="0.05" value="${a.music}" data-set="audio.music"></label>
          <label>Music credits <select data-set="musicCredits"><option value="full" ${!s.musicCredits||s.musicCredits==="full"?"selected":""}>Resonant visualizer</option><option value="minimal" ${s.musicCredits==="minimal"?"selected":""}>Track name only</option><option value="off" ${s.musicCredits==="off"?"selected":""}>Off</option></select></label>
          <label>Sound effects <input type="range" min="0" max="1" step="0.05" value="${a.sfx}" data-set="audio.sfx"></label>
          <label class="chk"><input type="checkbox" data-set="audio.samples" ${a.samples !== false ? "checked" : ""}> Use supplied combat and SND01 interface sounds</label>
          <label class="chk"><input type="checkbox" data-set="audio.mute" ${a.mute ? "checked" : ""}> Mute all audio</label>
          <button class="btn" data-act="testAudio">Test sound effects</button>
          <label>Screen shake <input type="range" min="0" max="1" step="0.25" value="${s.shake}" data-set="shake"></label>
          <label class="chk"><input type="checkbox" data-set="flashes" ${s.flashes ? "checked" : ""}> Impact flashes</label>
          <label class="chk"><input type="checkbox" data-set="intense" ${s.intense ? "checked" : ""}> Intense effects (impact frames)</label>
          <label class="chk"><input type="checkbox" data-set="supernatural" ${s.supernatural !== false ? "checked" : ""}> Supernatural scene distortion</label>
          <label class="chk"><input type="checkbox" data-set="touch.enabled" ${FT.Mobile?.settings.enabled ? "checked" : ""}> Touch controls</label>
          <label>Frame rate <select data-set="renderCap"><option value="display" ${s.renderCap!=="30" ? "selected" : ""}>Display refresh (default)</option><option value="30" ${s.renderCap==="30" ? "selected" : ""}>30 FPS · battery / performance</option></select></label>
          <p class="note">30 FPS limits drawing only. Combat and controls remain at the same 60 Hz simulation rate.</p>
          <label class="chk"><input type="checkbox" data-set="showFPS" ${s.showFPS !== false ? "checked" : ""}> Show frame rate (FPS)</label>
          <label>HUD <select data-set="hudMode"><option value="embodied" ${(s.hudMode||"embodied")==="embodied" ? "selected" : ""}>Embodied (world-integrated)</option><option value="hybrid" ${s.hudMode==="hybrid" ? "selected" : ""}>Hybrid (world + fixed panels)</option><option value="classic" ${s.hudMode==="classic" ? "selected" : ""}>Classic (conventional HUD)</option></select></label>
          <p class="note">Embodied shows character-bound power cues; Hybrid adds the fixed HUD. Classic hides embodied cues. Janny’s paper fan opens when you hold the ability key with an active pair.</p>
          <label>HUD scale <input type="range" min="0.8" max="1.4" step="0.1" value="${s.hudScale || 1}" data-set="hudScale"></label>
          <label class="chk"><input type="checkbox" data-set="reduceMotion" ${s.reduceMotion ? "checked" : ""}> Reduce interface motion</label>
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
        <p class="sub">Click a key to rebind it. Player 1 can use E or ; and Q or P for every character. Team ping is H; Player 2 heavy is Numpad 3. Directions choose the version of every attack and special: neutral, forward, up, down.</p>
        <table class="keys"><tr><th>Action</th><th>Player 1</th><th>Player 2</th><th>Gamepad</th></tr>${FT.Input.ACTIONS.map(([a, l]) => row(a, l)).join("")}
        <tr><td>Campus map · pause · practice tools</td><td>M · Esc · Tab</td><td>—</td><td>Back · Start</td></tr></table>
        <p class="sub">Stairs: hold up + movement to climb. At the turn landing reverse direction and keep holding up. Hold down + movement at the top of a return staircase to descend; reverse again at the landing. Walking without up at ground level passes underneath.</p>
        <h3>Harrison</h3>
        <div class="movelist"><div><b>O</b> Kinetic Punch spends up to 180 banked momentum on a clean hit. <b>W + O</b> deploys a springboard beneath your feet and rebounds upward (once per airborne cycle). It stays until your next successful Up Special. Side + O deploys the scooter; S + O catches close strikes or returns thrown props with a predicted arc. Misses and blocks do not spend punch momentum.</div><div><b>Q / P:</b> capture your current momentum and stop. Tap at the glass projection's apex (16–20 ticks; perfect at 18) to compound it and break speed barriers. Missed captures store without extra speed. You can walk, jump and fight while banked; the earned cadence is preserved. <b>E / ;:</b> release the bank in the held direction or facing. Tap Q then E rapidly for continuous cadence. During live travel, direction + E / ; redirects without changing speed or earning a beat. Hit objects to redirect their momentum; successful F/I pickups bank motion, throws release it. Hold Q / P to absorb new movement into the bank without a timing bonus. Hold E / ; and steer with WASD: straight travel retains its speed, turns curve naturally, and air redirection has a finite upward budget. No manual travel slowdown. Hold down while running to slide without surrendering earned speed. Breaking 26 unlocks door passage and furniture phasing during live travel until the chain ends. <b>O</b> spends bank on a clean punch.</div><div><b>YOmotion (passive):</b> approaching an enemy above sprint speed slows Harrison and warns the targeted opponent, who can react at normal speed. <b>Residual Momentum:</b> above 26, redshifted active-attack snapshots retain their original hitboxes for 11 ticks; above 40, 22 ticks. No reversal or extra input needed. Each strike can hit each target only once.</div><div><a href="yomotion-lab.html" target="_blank" rel="noopener">Open YOmotion / Echo practice laboratory</a></div></div>
        <h3>Janny</h3><div class="movelist"><div><b>Q</b> copy: tap or hold to aim, release to throw a note. <b>E</b> recall: tap a marked object or hold to choose a color, then release. An untargeted recall selects the newest pair.</div></div><h3>Canary</h3>
        <div class="movelist">
          <div><b>Light / Medium / Heavy</b> with no direction, forward, up or down — on the ground and in the air. Chain light → medium → heavy on hit. Up-heavy launches; jump-cancel it and follow up in the air. Down-heavy in the air is a heel drop that spikes.</div>
          <div><b>Auto-combos:</b> tap the same neutral attack after a hit (J: 4, K/L: 3, air J/K/L: 3). Only Up + J begins a five-hit aerial pursuit; release direction and tap J after each hit. Holding the button does not repeat. Guarded hits and whiffs cannot advance the auto route. Directional attacks and other buttons branch manually. Toggle assistance in Settings.</div>
          <div><b>Shift</b> dashes on the ground. Hold Shift + a direction to sustain a full-speed sprint (without a carried object or banner); release Shift to ease back into a run. In the air, Shift air-dashes (attack out of it), and with guard held rolls or dodges. After three hits, Shift breaks away from a combo (10 s cooldown). <b>Down + direction + Shift</b> slides; hold down to preserve momentum, accelerate downhill and pass under desks and courtyard tables. Release down to stand, or jump when clear. Slides work with held items and flags; only cargo that fits can pass beneath furniture. Canary can hold E during a slide to rev, then keep holding E to continue after standing or release to bank.</div>
          <div><b>U</b> guards in all directions; tapping it just before a hit parries. Crouch-guard lows, stand-guard overheads. <b>I</b> grabs (beats guard); <b>F</b> also grabs nearby opponents if no item or teammate can be picked up. Shoulder-carry either team indefinitely. F or I again throws; down + F puts down; enemies mash fresh inputs to escape and allies can press F or jump to dismount.</div>
          <div><b>O + down</b> plants a sticky whoopee cushion on nearby surfaces, objects or fighters. Press again to pop it remotely. Anyone can remove it from a person or object with F, then press F again to throw it. Only the owner can pop or track it. One per fighter, no expiration; stopped-time blasts wait until the room resumes. Its blast can hit Canary too. <b>O + side</b> scatters paper-wrapped pop-its. Long windup and recovery in normal time; much faster during your own time stop. Nearby pop-its trigger delayed chain bursts, and cover or guard can protect against them. In midair, she throws them diagonally downward and recoils slightly backward and upward. <b>O</b> tosses her trombone — press O again to extend or retract the slide, even on the ground. Retrieve your own trombone using F or I; walking over it does not collect it. <b>O + up</b> unfolds a gym climbing net. Allies hold up/down to grab it, move in all directions and jump off. Enemies are tangled and must mash fresh inputs to escape. One net per player, 4.5 s lifetime.</div>
          <div><b>Hold E</b> to rev the watch (up to 5 s). Move at reduced speed. <b>Release E</b> to lock in the charge (2 s minimum; shorter revs are lost). Press E again to spend the entire bank after an interruptible 18-frame spin. No topping up: once banked, the next E press activates. Getting hit interrupts revving and locks any valid charge. Striking frozen objects stacks knockback until time resumes. A frozen player sees the first stopped frame and can press E to spend a valid bank. Everyone with a running personal timer can move and fight each other without ending their stops. Contact with a frozen target or pressing E ends only your own stop. When your timer runs out, you freeze again if another stop remains. Leaving the room ends your stop.</div>
          <div><b>F</b> picks up nearby objects or banners, then teammates; otherwise grabs a reachable opponent or uses a nearby lift button or door. Hit someone hard into a closed door and they burst through to the next room. <b>G</b> calls the freight lift to your floor; stand on the platform and press <b>F</b> or <b>G</b> to ride. <b>I</b> grabs an enemy banner or returns a dropped friendly banner. While carrying, <b>I</b>, an attack or <b>B</b> chucks it in the held direction; teammates can grab it in flight. Bring it to your gym to score; <b>↓ + I</b> drops it. <b>Q / P</b> taunts (except characters with a Q power); <b>H</b> pings your spot; <b>M</b> opens the map.</div>
        </div>
        <div class="row end"><button class="btn ghost" data-act="resetKeys">Reset keys</button><button class="btn" data-act="back">Done</button></div>
      </div>`;
    },
    history: () => `<div class="panel">
        <h1>School newspaper</h1><p class="sub">The Maple Junction Courier · update history</p>
        <div class="paper">${(FT.HubInfo?.history || []).map(h => `<h3>${esc(h.v)} <small>${esc(h.t)}</small></h3><ul class="kit">${h.items.map(i => `<li>${esc(i)}</li>`).join("")}</ul>`).join("")}</div>
        <div class="row end"><button class="btn" data-act="back">Done</button></div></div>`,
    mechanics: () => `<div class="panel wide">
        <h1>Library · how everyone moves</h1><p class="sub">Practice anything you read here in the gym, on the roof, or on the way to class.</p>
        <div class="split">${Object.keys(FT.fighters).map(id => `<div><h3>${esc(FT.fighters[id].name)}</h3><ul class="kit">${(FT.HubInfo?.mechanics?.[id] || []).map(i => `<li>${i}</li>`).join("")}</ul></div>`).join("")}</div>
        <div class="row end"><button class="btn" data-act="back">Done</button></div></div>`,
    rules: () => `<div class="panel">
        <h1>Club chalkboard · the rules</h1><p class="sub">Robotics Lab clubroom. Everything on this board is how matches work.</p>
        <div class="paper"><ul class="kit">
          <li><b>Capture the flag.</b> Steal the other school's flag and bring it home; first team to the score limit wins.</li>
          <li><b>3v3 or 4v4.</b> The host picks the size; empty seats are independent CPUs or left empty.</li>
          <li><b>Disconnects:</b> a fighter whose player leaves stands idle. It is never handed to a CPU.</li>
          <li><b>Time stop</b> is personal and never freezes the clock or anyone's match timer.</li>
          <li><b>The bell:</b> the host rings the club bell to start; everyone else rings it to ready up.</li>
          <li>Everyone in a room must run the same FightTab build.</li>
        </ul></div>
        <div class="row end"><button class="btn" data-act="back">Done</button></div></div>`,
    clubmap: () => {
      const cur = FT.Segments?.active?.id, can = FT.Hub?.canWarp();
      return `<div class="panel">
        <h1>School map</h1><p class="sub">The walk from bed to Classroom 114, and what lives where. ${can ? "You have made the bell once, so any stop is a short hop away." : "Make it to class once and the map opens up as a shortcut board."}</p>
        <div class="paper"><div class="seatrow"><b>Around the school</b></div>
          <div class="seatrow"><span class="chip">·</span>Main Hall: yearbook (credits), newspaper (update history)</div>
          <div class="seatrow"><span class="chip">·</span>Gym: training room · Rooftop: free practice + tools</div>
          <div class="seatrow"><span class="chip">·</span>Library: how everyone moves · Courtyard: bot match</div>
          <div class="seatrow"><span class="chip">·</span>Robotics Club (upstairs): online rooms and versus</div></div>
        <div class="paper"><div class="seatrow"><b>The route, school to bed</b> <span class="sub">(▶ = you are here)</span></div>${(FT.Segments?.list || []).slice().reverse().map(sg => `<div class="seatrow"><span class="chip">${cur === sg.id ? "▶" : "·"}</span>${esc(sg.name)}${can ? ` <button class="btn sm" data-act="hubWarp" data-to="${sg.id}">Go</button>` : ""}</div>`).join("")}</div>
        <div class="row end"><button class="btn" data-act="back">Done</button></div></div>`;
    },
    pause: () => G.hub?.noncannon ? `<div class="panel narrow nc-panel"><div class="nc-eyebrow">NON-CANNON</div><h1>Paused</h1><nav class="stack"><button class="btn big" data-act="resume">Resume</button><label>Character <select data-set="char" ${G.hub.recess&&(G.hub.recess.depth||G.hub.recess.target||G.hub.recess.exitPending)||G.hub.connecting||G.hub.pending?"disabled":""}>${chars(G.local()?.char||G.settings.char)}</select></label><p class="sub">Choose a fighter in the gallery. Return from the playground first.</p><button class="btn" data-act="goControls">Controls</button><button class="btn" data-act="goSettings">Settings</button><button class="btn" data-act="hubRecover">Reset position</button></nav></div>` : G.hub ? `<div class="panel narrow">
        <h1>Paused</h1>
        <nav class="stack"><button class="btn big" data-act="resume">Resume</button>
        <div class="row"><button class="btn sm" data-act="goControls">Controls</button><button class="btn sm" data-act="goSettings">Settings</button></div>
        ${FT.Hub.canWarp() ? '<button class="btn" data-act="hubSchool">Go straight to school</button>' : ""}
        <button class="btn" data-act="hubBed">Back to bed · change character</button>
        <button class="btn" data-act="hubRecover">I'm stuck · reset my position</button>
        <button class="btn" data-act="track">Endless track</button><button class="btn ghost" data-act="classic">Classic menu</button></nav>
      </div>` : `<div class="panel narrow">
        <h1>${G.net ? "Menu" : "Paused"}</h1>
        ${G.net ? '<p class="sub">Online play keeps running.</p>' : ""}
        <nav class="stack"><button class="btn big" data-act="resume">Resume</button><button class="btn" data-act="goControls">Controls</button><button class="btn" data-act="goSettings">Settings</button>
        ${G.practice ? '<button class="btn" data-act="tools">Practice tools</button>' : ""}${G.net?.mass&&G.net.host&&!G.hub?'<button class="btn" data-act="massEnd">End match · Gathering</button>':""}<button class="btn ghost" data-act="quit">Quit to menu</button></nav>
      </div>`,
    results: r => {
      const win = r.winner;
      const title = win < 0 ? "Draw" : (win ? "Suncrest" : "Northfield") + " wins";
      const rows = t => r.players.filter(p => p.team === t).map(p => `<tr><td><span class="chip">${p.seat + 1}</span>${esc(p.name)}${p.cpu ? " <em>CPU</em>" : ""}</td><td>${p.caps}</td><td>${p.returns}</td><td>${p.kos}</td><td>${p.downs}</td><td>${p.dmg}</td></tr>`).join("");
      return `<div class="panel wide results ${win === 1 ? "south" : win === 0 ? "north" : ""}">
        <div class="final"><span class="n">${r.score[0]}</span><h1>${title}</h1><span class="s">${r.score[1]}</span></div>
        <p class="sub">${r.reason === "time" ? "Time ran out." : "Three captures."}</p>
        <div class="teams">${[0, 1].map(t => `<div class="team ${school(t).cls}"><h3>${school(t).name}</h3><table class="stats"><tr><th></th><th>Caps</th><th>Returns</th><th>KOs</th><th>Downs</th><th>Dmg</th></tr>${rows(t)}</table></div>`).join("")}</div>
        <div class="row end">${G.net?.host&&useNC()?'<button class="btn big go" data-act="ncReturn">Return to waiting room</button>':!G.net || G.net.host ? '<button class="btn big go" data-act="rematch">Rematch</button>' : '<span class="status">Waiting for the host…</span>'}<button class="btn ghost" data-act="quit">Menu</button></div>
      </div>`;
    },
    tools: () => {
      const P = G.practice || {};
      if(P.track)return `<div class="tools"><h3>Endless track <small>Tab closes</small></h3><label>Fighter <select data-set="track.char">${chars(G.world.fighters[0].char)}</select></label><div class="row"><button class="btn sm" data-act="trackReset">Restart run</button><button class="btn sm" data-act="p.hitboxes">${P.hitboxes?"Hide":"Show"} hitboxes</button></div><h3>Track opponents · ${G.world.fighters.length-1}/7</h3><label>Enemy <select data-set="p.enemyChar">${chars(P.enemyChar)}</select></label><label>Behavior <select data-set="p.enemyMode">${[['stand','Stand'],['guard','Guard'],['spar','Spar'],['echo','Harrison · YOmotion + Residual drill']].map(([v,n])=>`<option value="${v}" ${P.enemyMode===v?'selected':''}>${n}</option>`).join('')}</select></label><label>Distance <select data-set="p.enemyDistance">${[240,480,720,1200].map(v=>`<option value="${v}" ${P.enemyDistance===v?'selected':''}>${v} px</option>`).join('')}</select></label><div class="row"><button class="btn sm" data-act="p.spawnEnemy" data-v="ahead">Spawn ahead</button><button class="btn sm" data-act="p.spawnEnemy" data-v="behind">Spawn behind</button></div><button class="btn sm" data-act="p.clearEnemies">Clear opponents</button>${G.world.fighters[0].char==='dummy'?'<button class="btn sm" data-act="p.blitzDrill">Two-opponent Blitz drill</button>':''}${G.world.fighters[0].char==='dummy'?`<button class="btn sm" data-act="p.blitzDiagnostics">${P.blitzDiagnostics?'Hide':'Show'} Blitz diagnostics</button>`:''}<button class="btn sm" data-act="practice">Back to campus practice</button><p class="note">Residual drill always spawns Harrison at overdrive speed; he uses real reversal and attack inputs.</p></div>`;
      return `<div class="tools">
        <h3>Practice tools <small>Tab closes</small></h3>
        <button class="btn sm" data-act="track">Endless track · speed lab</button>
        <label>Dummy <select data-set="p.dummy">${["stand", "crouch", "guard", "lowguard", "jump", "tech", "cpu"].map(d => `<option ${P.dummy === d ? "selected" : ""}>${d}</option>`).join("")}</select></label>
        <div class="row"><button class="btn sm" data-act="p.hitboxes">${P.hitboxes ? "Hide" : "Show"} hitboxes</button><button class="btn sm" data-act="p.reset">Reset</button></div>
        <div class="row">${G.world?.fighters[0]?.char!=="dummy"?`<button class="btn sm" data-act="p.infinite">${P.infinite ? "Normal" : "Instant"} watch charge</button>`:""}<button class="btn sm" data-act="p.restore">Restore room</button></div>
        <button class="btn sm" data-act="p.controls">${P.hideControls ? "Show" : "Hide"} controls reference</button>
        <label>Spawn <span class="row">${["chair", "desk", "courtyardtable", "ball", "cart", "can", "trashcan"].map(k => `<button class="btn xs" data-act="p.prop" data-v="${k}">${k==="courtyardtable"?"lunch table":k}</button>`).join("")}</span></label>
        <label>Go to <select data-set="p.room">${C.rooms.map(r => `<option value="${r.id}">${r.name}</option>`).join("")}</select></label>
      </div>`;
    },
    credits: () => `<div class="panel">
        <h1>About FightTab</h1>
        <p>The male uniform uses AI-generated placeholder artwork, converted to indexed pixel slices. All AI assets are placeholders and will be replaced once able.</p>
        <p>Northfield Academy, Suncrest High and Maple Junction are fictional. Online rooms use the existing FightTab website and Firebase project.</p>
        <div class="row end"><button class="btn" data-act="back">Back</button></div></div>`
  };
  // Reuse exactly the existing credits and release-note templates, without modal navigation.
  UI.intentContent = id => {const host=document.createElement('div');host.innerHTML=(id==='credits'?SCREENS.ncCredits:id==='feedback'?SCREENS.ncFeedback:id==='settings'?SCREENS.lobby:SCREENS.ncUpdates)({});host.querySelectorAll('[data-act="back"]').forEach(el=>el.remove());if(id==='settings'){host.querySelector('.panel')?.classList.add('nc-room-compact');}if(id==='feedback'){host.querySelector('.panel').classList.add('nc-idea-compact');host.querySelector('.nc-eyebrow').remove();host.querySelector('h1').textContent='Ideas';host.querySelector('p.sub').textContent='Suggestions or bugs. No personal info.';host.querySelector('[data-act="ncLocal"]').textContent='Save locally';const status=host.querySelector('[role=status]');host.querySelector('.row').after(status);}return host.innerHTML;};
  function padLabel(a) {
    const n = { 0: "A", 1: "B", 2: "X", 3: "Y", 4: "LB", 5: "RB", 6: "LT", 7: "RT", 11: "R3 / right stick", 12: "D-pad ↑", 13: "D-pad ↓", 14: "D-pad ←", 15: "D-pad →" };
    if (["left", "right", "up", "down"].includes(a)) return "Left stick";
    return (FT.Input.PAD[a] || []).map(i => n[i] || i).join(" / ");
  }
  let stack = [];
  function go(name, o) { stack.push([UI.current, UI.opts]); UI.show(name, o); }
  function back() {
    const p = stack.pop(); if (p) { UI.show(p[0], p[1]); return; }
    if(G.ncOnlineReturn && G.mode==="menu"){G.ncOnlineReturn=false;G.toMenu();return;}
    if (G.hub && G.hubOverlay) { G.hubOverlay = false; G.paused = false; FT.Input.clear(); UI.show(null); return; }
    UI.show(G.mode === "match" ? "pause" : "menu");
  }
  function status(t) { const el = document.getElementById("ostatus"); if (el) el.textContent = t; }
  function profileFromForm() {
    const name = (document.getElementById("oname")?.value || G.settings.name || "Player").trim().slice(0, 14) || "Player";
    const school = +(document.getElementById("oschool")?.value || 0);
    G.settings.name = name; G.settings.school = school; G.saveSettings();
    const char=FT.characterId(document.getElementById("ochar")?.value||G.settings.char); G.settings.char=char;G.saveSettings();
    return { name, school, char };
  }
  const useNC=()=>!new URLSearchParams(location.search).has('classic')&&!new URLSearchParams(location.search).has('schoolhub');
  const netCb = { lobby: () => {const n=G.net;if(!n)return;if(useNC()&&G.mode!=="match"&&(n.host&&n.room.code||!n.host&&n.room.local>0&&n.room.fighters[n.room.local])){stack=[];G.ncEnter();return;}if(G.mode!=="match"&&!useNC())UI.show("lobby");else if(G.hub?.online&&['lobby','ncInvite'].includes(UI.current))UI.show(UI.current); }, error: m => { if(G.hub?.online){G.toMenu();G.hub.notice=m;G.hub.noticeUntil=performance.now()/1000+8;return;}status(m); if (UI.current !== "online" && G.mode !== "match") UI.show("online", { lan: G.net && G.net.lan }); setTimeout(() => status(m), 0); if (G.mode === "match") { G.toast = m; G.toastT = 600; } }, status: s => status(s) };
  // An attempt owns its callbacks. A cancelled or superseded attempt cannot reopen a room.
  UI.connectGateway = async function(kind, code='') {
    const s=G.hub;if(!s?.gateway||s.connecting)return false;
    if(kind==='join'&&!FTNet.valid(FTNet.normalize(code))){s.notice='Enter the twelve characters from your invitation.';s.noticeUntil=performance.now()/1000+8;return false;}
    const f=G.local(),profile={name:(G.settings.name||'Player').replace(/[^\w .'-]/g,'').slice(0,14)||'Player',school:f.team===1?1:0,char:f.char};
    const token={kind};s.connectToken=token;s.connecting=true;s.notice=kind==='host'?'Creating room…':'Joining room…';s.noticeUntil=Infinity;
    G.paused=false;G.hubOverlay=false;FT.Input.clear();UI.clearStack();UI.show(null);
    const active=()=>G.hub===s&&s.connectToken===token;
    const fail=m=>{if(!active())return;clearTimeout(token.timer);G.endNet();s.connecting=false;s.connectToken=null;s.notice=String(m);s.noticeUntil=performance.now()/1000+9;FT.Audio.interfaceSound('caution');};
    const cb={lobby:()=>{if(!active()){if(G.hub?.online&&G.net===token.net)netCb.lobby();return;}const n=G.net;if(n&&(n.host&&n.room.code||!n.host&&n.room.local>0&&n.room.fighters[n.room.local]&&(!n.mass||n.lobby?.slots?.[n.room.local]))){clearTimeout(token.timer);s.connecting=false;s.connectToken=null;G.ncEnter();}},error:m=>{if(active())fail(m);else if(G.net===token.net){if(G.net?.mass){G.toMenu();if(G.hub){G.hub.notice=m;G.hub.noticeUntil=performance.now()/1000+8;}}else netCb.error(m);}},status:m=>{if(active())s.notice=String(m);else if(G.hub?.online&&G.net===token.net)netCb.status(m);}};
    token.timer=setTimeout(()=>fail('Connection timed out. Strike Host or Join to try again.'),35000);
    try{let n;if(kind==='mass'){let found=await FTNet.findGathering(s.lan);if(!active())return false;let promise=found?G.joinRoom(s.lan,found.code,profile,cb,true):G.hostRoom(s.lan,profile,cb,true);token.net=G.net;try{n=await promise;}catch(e){if(!e.gatheringRace||!active())throw e;found=await FTNet.findGathering(s.lan);if(!found||!active())throw e;promise=G.joinRoom(s.lan,found.code,profile,cb,true);token.net=G.net;n=await promise;}}else{const promise=kind==='host'?G.hostRoom(s.lan,profile,cb):G.joinRoom(s.lan,code,profile,cb);token.net=G.net;n=await promise;}if(active()&&G.net===n&&n.host&&n.room.code){clearTimeout(token.timer);s.connecting=false;s.connectToken=null;G.ncEnter();}return active()||G.net===n&&!!G.hub?.online;}catch(e){fail(FTNet.pretty(e));return false;}
  };
  async function act(a, el) {
    switch (a) {
      case 'ncJoin': {const code=document.getElementById('nc-code')?.value||'';if(!FTNet.valid(FTNet.normalize(code))){status('Enter the twelve characters from your invitation.');FT.Audio.interfaceSound('caution');break;}await UI.connectGateway('join',code);break;}
      case 'ncIdentity': {const s=G.hub;if(!s?.gateway)break;G.settings.name=(document.getElementById('nc-name')?.value||'Player').replace(/[^\w .'-]/g,'').slice(0,14)||'Player';const autoMass=UI.opts?.autoMass;s.lan=!!document.getElementById('nc-lan')?.checked;s.massCount=null;s.massPollAt=0;G.saveSettings();back();if(autoMass)await UI.connectGateway('mass');break;}
      case "ncSend": case "ncLocal": {
        const input=document.getElementById("nc-feedback"),status=document.getElementById("nc-feedback-status");if(!input||!status)return;
        const msg=input.value.trim();if(!msg||msg.length>2000){status.textContent="Enter a message of 1–2000 characters.";FT.Audio.interfaceSound("caution");return;}
        const buttons=Array.from(root.querySelectorAll('[data-act="ncSend"], [data-act="ncLocal"]'));buttons.forEach(b=>b.disabled=true);
        status.textContent=a==="ncSend"?"Sending…":"Saving locally…";
        try{if(a==="ncSend")await FT.Feedback.send(msg);else FT.Feedback.saveLocal(msg);input.value="";status.textContent=a==="ncSend"?"Sent to the developer. Thank you!":"Saved in this browser only. Not sent online.";FT.Audio.interfaceSound(a==="ncSend"?"success":"select");}
        catch(e){FT.Audio.interfaceSound("caution");status.textContent=a==="ncSend"?"Not sent: "+(e.message||"service unavailable")+". Try again or save on this browser only.":"Could not save locally: "+e.message;}
        finally{buttons.forEach(b=>b.disabled=false);}break;
      }
      case "goHub": FT.Hub.enter({}); break;
      case "classic": stack = []; G.toClassicMenu(); break;
      case "hubBed": stack = []; G.paused = false; UI.show(null); FT.Hub.toBed(); break;
      case "hubSchool": stack = []; G.paused = false; UI.show(null); FT.Hub.warp("school"); break;
      case "hubRecover": stack = []; G.paused = false; UI.show(null); FT.Hub.recover(); break;
      case "hubWarp": stack = []; G.paused = false; G.hubOverlay = false; UI.show(null); FT.Hub.warpTo(el.dataset.to); break;
      case "hubOnline": stack = []; G.toClassicMenu("online"); break;
      case "goSetup": go("setup"); break;
      case "goOnline": go("online", { lan: false }); break;
      case "goLan": go("online", { lan: true }); break;
      case "goVersus": go("versus"); break;
      case "goSettings": go("settings"); break;
      case "goControls": go("controls"); break;
      case "goCredits": go("credits"); break;
      case "back": back(); break;
      case "school": G.settings.school = +el.dataset.v; G.saveSettings(); UI.show("setup"); break;
      case "startLocal": stack = []; G.startLocal({ size: +G.settings.size, school: G.settings.school, diff: G.settings.diff, char: G.settings.char }); break;
      case "track": stack=[]; G.startTrack(G.practice&&G.local()?{char:G.local().char,school:G.local().team}:{}); break;
      case "trackReset": stack=[]; G.startTrack({char:G.world.fighters[0].char,school:G.world.fighters[0].team});break;
      case "practice": stack = []; G.startPractice({ school: G.practice&&G.local()?G.local().team:G.settings.school,char:G.practice&&G.local()?G.local().char:G.settings.char,dummyChar:(G.practice&&G.local()?G.local().char:G.settings.char)==="dummy"?"canary":"dummy" }); break;
      case "startVersus": {
        const v = id => document.getElementById(id).value;
        const err=G.startLocal({ size: +v("vsize"), diff: "normal", locals: [{ device: v("v1d"), team: +v("v1s"), char:v("v1c"), name: "Player 1" }, { device: v("v2d"), team: +v("v2s"), char:v("v2c"), name: "Player 2" }] });
        if(err)status(err);else stack=[];
        break;
      }
      case "host": {
        const prof = profileFromForm(); status("Creating room…");FT.Audio.interfaceSound("button");
        try { await G.hostRoom(el.dataset.lan === "1", prof, netCb); if(useNC()){stack=[];G.ncEnter();}else UI.show("lobby"); } catch (e) { status(FTNet.pretty(e));FT.Audio.interfaceSound("caution"); }
        break;
      }
      case "join": {
        const prof = profileFromForm(); const code = document.getElementById("ocode").value;
        status("Joining…");FT.Audio.interfaceSound("button");
        try { await G.joinRoom(el.dataset.lan === "1", code, prof, netCb); } catch (e) { status(FTNet.pretty(e));FT.Audio.interfaceSound("caution"); }
        break;
      }
      case "copy": {
        const net = G.net; if (!net) break;
        let base = location.origin + location.pathname;
        if (net.lan) { try { const info = await (await fetch("/_fighttab/info")).json(); if (info.inviteBase) base = info.inviteBase.replace(/\?lan=1$/, ""); } catch (_) {} }
        // Public Pages invites use the warm animated share card; LAN and other hosts retain the original route.
        if (!net.lan && location.origin === "https://equalsmc2.github.io" && /^\/FightTab\/(?:index\.html)?$/.test(location.pathname)) base = new URL("share/room-orb-v3.html", base).href;
        const url = net.mass?(net.lan?base:location.href.split(/[?#]/)[0])+"?mass=1"+(net.lan?"&lan=1":""):base + "?room=" + net.room.code + (net.lan ? "&lan=1" : "");
        try { await navigator.clipboard.writeText(url); status("Invite link copied.");FT.Audio.interfaceSound("select"); } catch (_) { status(url);FT.Audio.interfaceSound("notice"); }
        break;
      }
      case "ready": G.net.readyMe = !G.net.readyMe; G.sendReady(G.net.readyMe); FT.Audio.interfaceSound(G.net.readyMe?"on":"off"); UI.show("lobby"); break;
      case "hostStart": { const err = G.hostStart(); if (err) {status(err);FT.Audio.interfaceSound("disabled");} else FT.Audio.interfaceSound("enter"); break; }
      case "leave": G.endNet(); stack = []; if (G.hub) { G.paused = false; G.hubOverlay = false; UI.show(null); FT.Hub.say("You left the room."); } else if(G.ncOnlineReturn){G.ncOnlineReturn=false;G.toMenu();}else UI.show("menu"); break;
      case "resume": if(G.hub?.online){G.paused=false;G.hubOverlay=false;UI.show(null);break;}  if (!G.net) G.paused = false; UI.show(null); break;
      case "quit": stack = []; G.toMenu(); break;
      case "ncReturn": G.ncReturn();break;
      case "massBalance": G.massBalance();UI.show("lobby");break;
      case "massKick": if(G.massKick(+el.dataset.v))UI.show("lobby");break;
      case "massEnd": if(G.net?.host&&G.net.mass&&confirm("End this match and return everyone to Gathering?"))G.ncReturn(true);break;
      case "rematch": if (G.net) G.hostRematch(); else G.startLocal({ size: G.cfg.size, school: G.settings.school, diff: G.cfg.diff, locals: G.cfg.seats.filter(s => s.ctrl !== "cpu").map(s => ({ device: s.ctrl, team: s.team, name: s.name, char:s.char })) }); break;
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
    if(k.startsWith("touch.")){FT.Mobile?.set(k.slice(6),v);return;}
    if(k==="track.char"){G.startTrack({char:v,school:G.world.fighters[0].team});return;}
    if (k.startsWith("audio.")) { FT.Audio.set(k.slice(6), el.type === "range" ? +v : v); return; }
    if (k.startsWith("net.")) {
      const net = G.net; if (!net) return; const key = k.slice(4);
      if (key === "school") { net.profile.school = +v; G.sendSel(net.profile); return; }
      if(!net.host)return;net.cfg[key] = key === "size" ? +v : key === "fill" ? v === "1" : v; G.lobbyBroadcast(); UI.show("lobby"); return;
    }
    if (k.startsWith("p.")) { G.practiceCmd(k.slice(2), k === "p.room" ? +v : v); if(G.practice?.track)el.blur(); return; }
    if(k==="char"&&G.hub?.noncannon){FT.NonCannon.selectFighter(v);UI.show(UI.current,UI.opts);return;}
    G.settings[k] = el.type === "range" ? +v : el.type === "checkbox" ? v : k === "size" ? +v : v;
    G.saveSettings();
    if(k==="char"){if(G.hub?.online){G.settings.char=G.local().char;G.saveSettings();return;}if(G.hub?.noncannon&&UI.current==="pause"){const gateway=G.hub.gateway,lan=G.hub.lan;if(G.hub.connecting){G.settings.char=G.local().char;G.saveSettings();return;}FT.NonCannon.enter();if(gateway)FT.NonCannon.setGateway(true,{lan});return;}UI.show(UI.current,UI.opts);}
    G.renderers.forEach(r => Object.assign(r.settings, G.settings));
  }
  UI.bindIntentRoom=n=>{n.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled||!G.net)return;const a=b.dataset.act;if(a==='copy'){await act(a,b);return;}if(!G.net.host)return;if(a==='massBalance'){G.massBalance();UI.refreshIntentRoom(n,true);}else if(a==='massKick'){G.massKick(+b.dataset.v);UI.refreshIntentRoom(n,true);}});n.addEventListener('change',e=>{const b=e.target.closest('[data-set]'),net=G.net;if(!b||!net?.host)return;const key=b.dataset.set.replace('net.','');if(!['size','fill','diff'].includes(key))return;net.cfg[key]=key==='size'?+b.value:key==='fill'?b.value==='1':b.value;G.lobbyBroadcast();UI.refreshIntentRoom(n,true);});};
  UI.refreshIntentRoom=(n,force=false)=>{if(!G.net)return;const now=performance.now();if(!force&&(now-(n.roomRefresh||0)<500||n.contains(document.activeElement)))return;n.roomRefresh=now;const html=UI.intentContent('settings');if(html===n.roomMarkup)return;n.roomMarkup=html;const scroll=n.scrollTop;const old=n.querySelector('.panel');if(old){const prior=old.querySelector('#ostatus')?.textContent;old.outerHTML=html;const status=n.querySelector('#ostatus');if(status&&prior?.startsWith('Invite link copied'))status.textContent=prior;}n.scrollTop=scroll;};
  UI.bindIntentFeedback=(n,onSuccess)=>{
    const input=n.querySelector('textarea'),status=n.querySelector('[role=status]'),buttons=[...n.querySelectorAll('[data-act=ncSend],[data-act=ncLocal]')];
    input.value=FT.Feedback.draft();input.rows=3;input.setAttribute('aria-label','Your idea');status.textContent='';
    const count=document.createElement('small');count.className='nc-idea-count';input.after(count);
    const refresh=()=>{count.textContent=input.value.length+' / 2000';buttons.forEach(b=>b.disabled=!input.value.trim()||FT.Feedback.busy());};
    input.addEventListener('input',()=>{FT.Feedback.setDraft(input.value);refresh();});n.feedbackCleanup=FT.Feedback.subscribe(()=>{input.readOnly=FT.Feedback.busy();if(!FT.Feedback.busy())input.value=FT.Feedback.draft();refresh();});input.readOnly=FT.Feedback.busy();refresh();
    for(const b of buttons)b.addEventListener('click',async()=>{
      if(FT.Feedback.busy()||!input.value.trim())return;
      const local=b.dataset.act==='ncLocal',msg=input.value;FT.Feedback.setDraft(msg);n.dataset.sending='true';input.readOnly=true;buttons.forEach(x=>x.disabled=true);status.textContent=local?'Saving locally…':'Sending…';
      try{await FT.Feedback.submitDraft(local?'local':'online',msg);input.value=FT.Feedback.draft();status.textContent=local?'Saved on this browser only.':'Idea received. Thank you!';FT.Audio.interfaceSound(local?'select':'success');if(n.isConnected){n.classList.remove('nc-idea-delivered');void n.offsetWidth;n.classList.add('nc-idea-delivered');if(!FT.Game?.settings.reduceMotion&&!g.matchMedia?.('(prefers-reduced-motion: reduce)').matches){const drop=document.createElement('span');drop.className='nc-idea-droplet';drop.setAttribute('aria-hidden','true');input.after(drop);drop.addEventListener('animationend',()=>drop.remove(),{once:true});}onSuccess?.();}}
      catch(e){status.textContent=(local?'Could not save: ':'Not sent: ')+(e.message||'Service unavailable')+'. Your draft is kept; you can retry.';FT.Audio.interfaceSound('caution');}
      finally{n.dataset.sending='false';input.readOnly=false;refresh();}
    });
  };
  UI.act = (a, el) => act(a, el || { dataset: {} });
  UI.clearStack = () => { stack = []; };
  FT.UI = UI;
})(globalThis);
