(function() {
  "use strict";
  const $=id=>document.getElementById(id), canvas=$("stage"),panel=$("panel"),overlay=$("overlay"),
    callout=$("callout"),hud=$("hud"),menuButton=$("matchMenu"),help=$("help");
  const colors=FTDraw.colors, input=FTInput;
  const initial=FT.create([0,1],true);
  initial.players[0].x=385;initial.players[1].x=463;
  let state=null,screen="home",kind="",devices=[],room=null,joinDefault="",paused=false,hostAway=false,
    trainingCPU=false,debug=false,enabledSound=false,audio=null,lan=false,lanBase="",opening=false,
    myEpoch=0,seq=0,localSlot=0,lastSent=-1,lastSentAt=0,lastHud="",lastSound=0,lastFrame=0,
    accum=0,lastAuthTick=-1,history=[],recentInputs=[0,0,0,0],remoteTaps=[0,0,0,0],lastSeq=[0,0,0,0];
  const touchCap=matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0;
  const frameMs=1000/FT.R.tickRate;
  const visibleMatch=()=>state&&screen==="match"&&!paused&&!hostAway&&!help.open&&state.phase!=="done";
  input.enable(visibleMatch);
  function button(activity,label,secondary="",primary=false){
    return '<button data-do="'+activity+'"'+(primary?' class="primary"':'')+'>'+label+(secondary?'<small>'+secondary+'</small>':'')+'</button>';
  }
  function view(name,html,center=true) {
    screen=name;overlay.hidden=false;overlay.classList.toggle("center",center);panel.innerHTML=html;
    callout.hidden=true;$("touch").hidden=true;
  }
  function clearNotice(){$("notice").textContent="";}
  function note(s){$("notice").textContent=s;}
  function sound(f,duration=.055) {
    if(!enabledSound)return;
    try{audio||=new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=="running")return;
      const osc=audio.createOscillator(),gain=audio.createGain();osc.type="triangle";osc.frequency.setValueAtTime(f,audio.currentTime);
      osc.frequency.exponentialRampToValueAtTime(f*.54,audio.currentTime+duration);
      gain.gain.setValueAtTime(.07,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);
      osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration);
    }catch(_){}
  }
  function neutral(){input.clear();if(room&&room.local>0&&state){room.send(0,{t:"i",epoch:myEpoch,seq:++seq,d:0,p:0});lastSent=0;}}
  function dispose() {
    neutral();const old=room;room=null;old?.close();state=null;kind="";devices=[];
    paused=false;hostAway=false;opening=false;myEpoch=0;lastAuthTick=-1;history=[];lastHud="";accum=0;
    recentInputs.fill(0);remoteTaps.fill(0);lastSeq.fill(0);
    menuButton.hidden=true;$("trainingTools").hidden=true;$("clock").textContent="";
  }
  function home(message="") {
    dispose();clearNotice();$("modeLabel").textContent="Platform fighter";$("legend").hidden=false;
    view("home",'<h1>Choose a match</h1><div class="menu-buttons">'+button("quick","Quick match","vs CPU",true)+
      button("local","Local versus","2–4 players")+button("online",lan?"LAN room":"Online room","2–4 players")+
      button("training","Training","practice")+'</div>',false);if(message)note(message);drawHud();
  }
  const deviceList=[["off","Empty"],["k1","Keyboard 1 / touch"],["k2","Keyboard 2"],["pad0","Gamepad 1"],["pad1","Gamepad 2"],["pad2","Gamepad 3"],["pad3","Gamepad 4"],["cpu","CPU"]];
  let localPicks=["k1","k2","off","off"];
  function localSetup() {
    clearNotice();let rows="";
    localPicks.forEach((v,i)=>{rows+='<div class="row"><label for="seat'+i+'" style="color:'+colors[i]+'">P'+(i+1)+'</label><select id="seat'+i+'">'+
      deviceList.map(([k,l])=>'<option value="'+k+'"'+(k===v?" selected":"")+'>'+l+'</option>').join("")+'</select></div>';});
    view("local",'<h2>Local versus</h2><p class="sub">Choose a control or CPU for each seat.</p>'+rows+'<div class="actions-row">'+button("launchLocal","Start match","",true)+button("home","Back")+'</div>');
  }
  function onlineSetup(message=""){
    clearNotice();view("setup",'<h2>'+(lan?"LAN room":"Online room")+'</h2><p class="sub">'+(lan?"Share this LAN server and room code with players on the same network.":"Host a private room on Enter or join a friend’s invitation.")+'</p>'+
      '<div class="menu-buttons">'+button("host","Create room","",true)+'</div><label class="form-label" for="joinCode">Room code</label><form class="joinline" id="joinForm"><input id="joinCode" placeholder="XXXX-XXXX-XXXX" autocomplete="off" maxlength="18" spellcheck="false" aria-label="Room code"><button type="submit">Join</button></form>'+
      '<button class="linkbtn" data-do="home">Back</button>');$("joinCode").value=joinDefault; if(message)note(message);
    $("joinForm").addEventListener("submit",e=>{e.preventDefault();connect(false);});
  }
  function resetMotion(){
    input.clear();recentInputs.fill(0);remoteTaps.fill(0);lastSeq.fill(0);lastSent=-1;seq=0;history=[];lastAuthTick=-1;lastSound=0;lastHud="";accum=0;
  }
  function showMatch(){
    screen="match";overlay.hidden=true;clearNotice();menuButton.hidden=false;$("touch").hidden=!touchCap;
    $("trainingTools").hidden=kind!=="training";$("legend").hidden=touchCap;
    $("modeLabel").textContent=kind==="online"?(lan?"LAN versus":"Online versus")+" · You are P"+(localSlot+1):
      kind==="training"?"Training":kind==="quick"?"Quick match":"Local versus";
  }
  function startLocal(mode,choices){
    kind=mode;devices=choices;localSlot=Math.max(0,choices.indexOf("k1"));const slots=choices.flatMap((v,i)=>v!=="off"?[i]:[]);
    state=FT.create(slots,mode==="training");paused=false;hostAway=false;resetMotion();showMatch();drawHud();sound(480);
  }
  function lobby(slots) {
    if(!room||state||screen==="leaving")return;
    const host=room.local===0;
    const seats=colors.map((c,n)=>'<span style="--seat:'+c+'" class="'+(slots.includes(n)?"":"empty")+'">'+(slots.includes(n)?"P"+(n+1):"Open")+'</span>').join("");
    view("lobby",'<h2>Match room</h2><div id="roomCode"></div><div class="seats">'+seats+'</div><p class="status" id="lobbyStatus"></p><div class="actions-row">'+
      (host?button("launchOnline","Start match","",true):"")+button("copyInvite","Copy invite")+button("leaveRoom","Leave")+'</div>');
    $("roomCode").textContent=FTNet.display(room.code);
    $("lobbyStatus").textContent=host?(slots.length<2?"Waiting for another fighter.":"You can start with "+slots.length+" fighters."):"You are P"+(room.local+1)+". Waiting for the host.";
    const start=panel.querySelector('[data-do="launchOnline"]');if(start)start.disabled=slots.length<2||opening;
  }
  async function connect(host) {
    if(opening)return;const code=host?"":FTNet.normalize($("joinCode").value);
    if(!host&&!FTNet.valid(code)){note("Enter the twelve characters from your room invitation.");return;}
    clearNotice();opening=true;joinDefault=host?"":FTNet.display(code);
    view("connecting",'<h2>'+(host?"Opening room":"Joining room")+'</h2><p class="status" id="lobbyStatus">Connecting to '+(lan?"the LAN host":"Enter")+'…</p>'+button("leaveRoom","Cancel"));
    const owner=new FTNet.Room(lan,{
      lobby:slots=>{if(room===owner)lobby(slots);},
      status:s=>{if(room===owner&&$("lobbyStatus"))$("lobbyStatus").textContent=s;},
      message:(slot,m)=>{if(room===owner)networkMessage(slot,m);},
      left:n=>{if(room===owner&&state&&owner.local===0){
        FT.forfeit(state,n);owner.broadcast({t:"state",epoch:myEpoch,s:state});
        if(state.phase==="done"){
          results();const b=panel.querySelector('[data-do="rematch"]');if(b)b.disabled=owner.slots.length<2;
        }
      }},
      error:m=>{if(room!==owner)return;dispose();onlineSetup(m);}
    });
    room=owner;
    const timeout=setTimeout(()=>{if(room===owner&&screen==="connecting"){dispose();onlineSetup("Connection timed out. Check Enter setup or use the LAN launcher.");}},45000);
    try{if(host)await owner.host();else await owner.join(code);}
    catch(e){if(room===owner){dispose();onlineSetup(FTNet.pretty(e));}}
    finally{opening=false;if(host||room!==owner)clearTimeout(timeout);if(room===owner&&screen==="lobby")lobby(owner.slots);}
  }
  function validSlots(a){return Array.isArray(a)&&a.length>=2&&a.length<=4&&new Set(a).size===a.length&&a.every(n=>Number.isInteger(n)&&n>=0&&n<4);}
  function startNet(slots,epoch) {
    myEpoch=epoch;kind="online";localSlot=room.local;room.locked=true;
    state=FT.create(slots);paused=false;hostAway=false;resetMotion();showMatch();drawHud();sound(480);
  }
  async function launchNet() {
    if(!room||room.local!==0||opening||room.slots.length<2)return;
    const own=room;opening=true;panel.querySelectorAll("button").forEach(b=>b.disabled=true);
    try{await room.seal();if(room!==own)return;
      if(room.slots.length<2){home("The other fighter left before the match started.");return;}
      const next=myEpoch+1,slots=[...room.slots];startNet(slots,next);room.broadcast({t:"start",epoch:next,slots});}
    catch(e){if(room===own){dispose();onlineSetup(FTNet.pretty(e));}}finally{opening=false;}
  }
  function networkMessage(from,m) {
    if(!room)return;
    if(room.local===0) {
      if(m.t==="hello"){room.roster();return;}
      if(m.t==="i"&&state&&m.epoch===myEpoch&&Number.isSafeInteger(m.seq)&&m.seq>lastSeq[from]&&
        Number.isInteger(m.d)&&Number.isInteger(m.p)&&m.d>=0&&m.d<=511&&m.p>=0&&m.p<=511){
        lastSeq[from]=m.seq;recentInputs[from]=m.d;remoteTaps[from]|=m.p;if(m.p&496)remoteTaps[from]|=m.d&15;
      }return;
    }
    if(from!==0)return;
    if(m.t==="start"&&Number.isSafeInteger(m.epoch)&&m.epoch>myEpoch&&validSlots(m.slots)&&m.slots.includes(room.local)){startNet(m.slots,m.epoch);return;}
    if(!state||m.epoch!==myEpoch)return;
    if(m.t==="hold"){hostAway=!!m.on;neutral();accum=0;return;}
    const s=m.s;
    if(m.t!=="state"||!s||!Number.isInteger(s.tick)||s.tick<lastAuthTick||!["ready","play","done"].includes(s.phase)||
      !Array.isArray(s.players)||!validSlots(s.players.map(p=>p.slot)))return;
    if(screen==="results"&&s.phase!=="done")return;
    const authoritativeEnd=s.phase==="done",prev=state.tick;lastAuthTick=s.tick;state=s;
    // Re-run the local fighter's inputs over the latest confirmed world. Limit speculation to six frames.
    history=history.filter(h=>h.tick>s.tick);
    const replayUntil=s.tick+(room.relaying?30:6);
    for(const h of history){if(state.tick>=prev||state.tick>=replayUntil||state.phase==="done")break;
      const values=[];for(const p of state.players)values[p.slot]=p.input||0;
      values[localSlot]=h.d;const tap=[];tap[localSlot]=h.p;FT.step(state,values,tap);}
    if(authoritativeEnd)results();
  }
  function results() {
    if(screen==="results" || !state)return;
    neutral();const winner=state.winner;
    view("results",'<h2>'+(winner<0?"Draw":"P"+(winner+1)+" wins")+'</h2><p class="sub">'+
      (state.overtime?"Sudden death":state.time<=0?"Time limit":"Last fighter standing")+'</p><div class="actions-row">'+
      (kind!=="online"||room?.local===0?button("rematch","Rematch","",true):'<span class="sub">Waiting for host rematch</span>')+
      button("home","Main menu")+'</div>');menuButton.hidden=true;
    if(kind==="online"&&room?.local===0&&room.slots.length<2){const b=panel.querySelector('[data-do="rematch"]');if(b)b.disabled=true;}
    sound(660,.15);
  }
  function inviteURL(){
    const fallback="https://equalsmc2.github.io/FightTab/";
    const external=location.protocol==="file:"||["127.0.0.1","localhost","::1","[::1]"].includes(location.hostname);
    const raw=lan?(lanBase||location.href):external?fallback:location.href;const url=new URL(raw);
    url.hash="room="+room.code;if(lan)url.searchParams.set("lan","1");return url.href;
  }
  async function copyInvite(){
    if(!room)return;const value=inviteURL();try{if(!navigator.clipboard)throw Error();await navigator.clipboard.writeText(value);note("Invitation copied.");}
    catch{let el=$("inviteFallback");if(!el){el=document.createElement("input");el.id="inviteFallback";el.readOnly=true;el.setAttribute("aria-label","Invitation link");panel.append(el);}
      el.value=value;el.select();note("Copy the selected invitation link.");}
  }
  function matchMenu(){
    if(!state)return;if(state.phase==="done"){results();return;}
    neutral();paused=kind!=="online";
    view("pause",'<h2>'+(paused?"Paused":"Match menu")+'</h2>'+(!paused?'<p class="sub">The online match is still running.</p>':'')+
      '<div class="actions-row">'+button("resume","Resume","",true)+button("home","Leave match")+'</div>');
  }
  function resume(){if(!state)return;paused=false;accum=0;showMatch();}
  function action(a) {
    switch(a){
      case "home":home();break;
      case "quick":startLocal("quick",["k1","cpu","off","off"]);break;
      case "training":trainingCPU=false;$("dummyBtn").textContent="Dummy · Stand";startLocal("training",["k1","dummy","off","off"]);break;
      case "local":localSetup();break;
      case "launchLocal":{
        localPicks=[0,1,2,3].map(i=>$("seat"+i).value);const human=localPicks.filter(v=>v!=="off"&&v!=="cpu");
        if(localPicks.filter(v=>v!=="off").length<2||!human.length){note("Choose at least two fighters and one human control.");break;}
        if(new Set(human).size!==human.length){note("Give each human a different keyboard layout or gamepad.");break;}
        startLocal("local",localPicks);break;
      }
      case "online":onlineSetup();break;
      case "host":connect(true);break;
      case "leaveRoom":dispose();onlineSetup();break;
      case "copyInvite":copyInvite();break;
      case "launchOnline":launchNet();break;
      case "resume":resume();break;
      case "rematch":if(kind==="online")launchNet();else startLocal(kind,devices);break;
    }
  }
  panel.addEventListener("click",e=>{const b=e.target.closest("button[data-do]");if(b&&!b.disabled)action(b.dataset.do);});
  menuButton.onclick=()=>{if(screen==="pause")resume();else matchMenu();};
  $("brand").onclick=e=>{e.preventDefault();if(state&&state.phase!=="done")matchMenu();else home();};
  $("helpBtn").onclick=()=>{neutral();help.showModal();};$("dismiss").onclick=()=>help.close();
  help.addEventListener("close",()=>{accum=0;input.clear();});
  $("boxesBtn").onclick=()=>{debug=!debug;$("boxesBtn").setAttribute("aria-pressed",String(debug));};
  $("soundBtn").onclick=async()=>{enabledSound=!enabledSound;$("soundBtn").textContent=enabledSound?"Sound on":"Sound off";
    $("soundBtn").setAttribute("aria-pressed",String(enabledSound));if(enabledSound){try{audio||=new (window.AudioContext||window.webkitAudioContext)();await audio.resume();sound(520);}catch(_){}}};
  $("dummyBtn").onclick=()=>{trainingCPU=!trainingCPU;devices[1]=trainingCPU?"cpu":"dummy";$("dummyBtn").textContent="Dummy · "+(trainingCPU?"Fight":"Stand");};
  $("resetBtn").onclick=()=>{if(kind==="training")startLocal(kind,devices);};
  addEventListener("keydown",e=>{if(e.key==="Escape"&&!help.open&&state){e.preventDefault();if(screen==="pause")resume();else if(screen==="match")matchMenu();}});
  addEventListener("blur",neutral);
  document.addEventListener("visibilitychange",()=>{neutral();if(!state)return;
    if(kind==="online"&&room?.local===0){hostAway=document.hidden;room.broadcast({t:"hold",epoch:myEpoch,on:hostAway});accum=0;}
    else if(document.hidden&&kind!=="online"&&screen==="match"&&state.phase!=="done")matchMenu();
  });
  addEventListener("pagehide",()=>{neutral();room?.close();});
  function tick(){
    if(!state||paused||hostAway||state.phase==="done"||(help.open&&kind!=="online"))return;
    const allowed=screen==="match"&&!help.open;
    const taps=[0,0,0,0],values=[0,0,0,0];input.pads();
    if(kind==="online"){
      const [d,p]=allowed?input.sample("k1",true):[0,0];recentInputs[localSlot]=d;remoteTaps[localSlot]|=p;
      if(room.local>0){
        if(lastSent!==d||p||performance.now()-lastSentAt>200){
          room.send(0,{t:"i",epoch:myEpoch,seq:++seq,d,p});lastSent=d;lastSentAt=performance.now();
        }
        if(lastAuthTick>=0&&state.tick>=lastAuthTick+(room.relaying?42:8))return;
        for(const f of state.players)values[f.slot]=f.input||0;
        values[localSlot]=d;taps[localSlot]=remoteTaps[localSlot];remoteTaps[localSlot]=0;
        history.push({tick:state.tick+1,d,p:taps[localSlot]});if(history.length>64)history.shift();
        FT.step(state,values,taps);return;
      }
      FT.step(state,recentInputs,remoteTaps);remoteTaps.fill(0);
      if(state.tick%3===0||state.phase==="done")room.broadcast({t:"state",epoch:myEpoch,s:state},state.phase!=="done");
    }else{
      const includePad=!devices.some(d=>d.startsWith("pad"));
      for(const f of state.players){
        const device=devices[f.slot];if(device==="cpu")values[f.slot]=FT.bot(state,f.slot);
        else if(allowed)[values[f.slot],taps[f.slot]]=input.sample(device,includePad&&device==="k1");
      }
      FT.step(state,values,taps);
    }
    if(state.phase==="done")results();
  }
  function drawHud(){
    const s=state||initial;const key=s.players.map(p=>[p.slot,p.percent,p.stocks,p.offline,p.respawn>0].join(",")).join("|")+"/"+(state?"game":"demo");
    if(key===lastHud)return;lastHud=key;hud.innerHTML="";
    for(let i=0;i<4;i++){
      const p=s.players.find(x=>x.slot===i);const cell=document.createElement("div");cell.className="hud-entry";cell.style.setProperty("--seat",colors[i]);
      cell.innerHTML='<span class="port">P'+(i+1)+'</span>'+(p?'<span class="damage">'+Math.round(p.percent)+'%</span>'+
        (p.offline||!p.stocks?'<span class="out">'+(p.offline?"LEFT":"OUT")+'</span>':'<span class="stock" aria-label="'+p.stocks+' stocks">'+
        '<i></i>'.repeat(p.stocks)+'</span>'):'<span class="blank">—</span>');hud.append(cell);
    }
  }
  function frame(now){
    if(!lastFrame)lastFrame=now;accum+=Math.min(110,now-lastFrame);lastFrame=now;
    let steps=0;while(accum>=frameMs&&steps<7){accum-=frameMs;tick();steps++;}
    if(accum<0)accum=0;
    FTDraw.paint(canvas,state||initial,debug,state?localSlot:-1);drawHud();
    if(state){
      const sec=Math.ceil(state.time/60);$("clock").textContent=state.training?"":state.overtime?"Sudden death":Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");
      const banner=hostAway?"Host paused":state.phase==="ready"?(state.overtime?"Sudden death · ":"")+Math.ceil(state.countdown/60):"";
      callout.hidden=screen!=="match"||!banner;if(banner)callout.textContent=banner;
      if(kind==="training"){const p=state.players[0],m=FT.R.moves[p.attack];$("frameData").textContent=m?p.attack+" · "+(p.age<m.startup?"startup":p.age<m.startup+m.active?"active":"recovery")+" · frame "+p.age:p.pose;}
      for(const e of state.events)if(e.id>lastSound){lastSound=e.id;sound(e.kind==="ko"?105:e.kind==="hit"?200:440,e.kind==="ko"?.18:.05);}
    }
    requestAnimationFrame(frame);
  }
  async function init(){
    if(location.protocol==="http:"&&new URLSearchParams(location.search).get("lan")==="1"){
      try{const r=await fetch("/_fighttab/info",{signal:AbortSignal.timeout(2500)});const info=await r.json();lan=info.lan===true;
        if(lan&&["127.0.0.1","localhost"].includes(location.hostname))lanBase=info.inviteBase||"";}catch(_){}
    }
    home();const q=new URLSearchParams(location.hash.slice(1)),code=FTNet.normalize(q.get("room")||"");
    if(FTNet.valid(code)){joinDefault=FTNet.display(code);onlineSetup();}
    requestAnimationFrame(frame);
  }
  init();
})();
