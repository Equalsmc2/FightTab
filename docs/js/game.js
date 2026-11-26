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
  const characters=FT.fighters, picks=["lotte","ines","lotte","ines"];
  const quotes={lotte:"I stopped the bell for everyone, obviously.",ines:"I was in homeroom. Briefly."};
  let myFighter="lotte",soloMode="quick";
  function face(id,cls=""){return '<canvas width="112" height="112" aria-hidden="true" data-portrait="'+id+'" class="portrait '+cls+'"></canvas>';}
  function colorPortraits(root){root.querySelectorAll("canvas[data-portrait]").forEach(c=>FTPortrait(c,c.dataset.portrait));}
  function cards(){
    return '<div class="character-grid" role="group" aria-label="Choose your fighter">'+Object.entries(characters).map(([id,f])=>
      '<button class="fighter-card '+id+'" aria-pressed="'+(id===myFighter)+'" data-do="pick-'+id+'">'+face(id)+
      '<span class="card-copy"><b>'+f.name+'</b><small>'+f.role+' · '+f.ability+'</small></span></button>').join("")+'</div>';
  }
  function fighterSelect(mode){
    soloMode=mode;clearNotice();const f=characters[myFighter];
    view("select",'<div class="kicker">'+(mode==="training"?"Training":"Quick match")+'</div><h2>Pick your fighter</h2>'+cards()+
      '<div class="fighter-bio"><strong>'+f.ability+'</strong><p>'+f.detail+'</p><q>'+quotes[myFighter]+'</q></div><div class="actions-row">'+
      button("launchSolo",mode==="training"?"Start training":"Start match","",true)+button("home","Back")+'</div>');
  }
  function button(activity,label,secondary="",primary=false){
    return '<button data-do="'+activity+'"'+(primary?' class="primary"':'')+'>'+label+(secondary?'<small>'+secondary+'</small>':'')+'</button>';
  }
  function view(name,html,center=true) {
    screen=name;document.body.dataset.screen=name;overlay.hidden=false;overlay.classList.toggle("center",center);panel.innerHTML=html;colorPortraits(panel);
    callout.hidden=true;$("touch").hidden=true;
  }
  function clearNotice(){$("notice").textContent="";}
  function note(s){$("notice").textContent=s;}
  function sound(f,duration=.055,delay=0,endRatio=.54,wave="triangle") {
    if(!enabledSound)return;
    try{audio||=new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=="running")return;
      const osc=audio.createOscillator(),gain=audio.createGain();const start=audio.currentTime+delay;osc.type=wave;osc.frequency.setValueAtTime(f,start);
      osc.frequency.exponentialRampToValueAtTime(f*endRatio,start+duration);
      gain.gain.setValueAtTime(.065,start);gain.gain.exponentialRampToValueAtTime(.001,start+duration);
      osc.connect(gain);gain.connect(audio.destination);osc.start(start);osc.stop(start+duration);
    }catch(_){}
  }
  function eventSound(kind,move){
    if(kind==="special"){
      if(move==="upSpecial"){sound(330,.12,0,2.25,"sine");return;}
      sound(move==="sideSpecial"?220:520,.065,0,.76);return;
    }
    if(kind==="stomp"){sound(145,.09,0,.48);return;}
    if(kind==="quizPop"){sound(870,.08,0,.5);return;}
    if(kind==="stop"){sound(740,.16,0,1);sound(554,.22,.11,1);return;}
    if(kind==="blink"){sound(1160,.045,0,.63,"sine");sound(880,.05,.045,1.3,"sine");return;}
    if(kind==="thaw"){sound(554,.12,0,1);sound(740,.18,.08,1);return;}
    sound(kind==="ko"?105:kind==="hit"?200:440,kind==="ko"?.18:.05);
  }
  function neutral(){input.clear();if(room&&room.local>0&&state){room.send(0,{t:"i",epoch:myEpoch,seq:++seq,d:0,p:0});lastSent=0;}}
  function dispose() {
    neutral();const old=room;room=null;old?.close();state=null;kind="";devices=[];
    paused=false;hostAway=false;opening=false;myEpoch=0;lastAuthTick=-1;history=[];lastHud="";accum=0;
    recentInputs.fill(0);remoteTaps.fill(0);lastSeq.fill(0);
    menuButton.hidden=true;$("trainingTools").hidden=true;$("clock").textContent="";
  }
  function home(message="") {
    dispose();clearNotice();$("modeLabel").textContent="West Gym Courtyard";$("legend").hidden=true;
    view("home",'<div class="cover"><div class="cover-pair" aria-hidden="true">'+
      '<div class="snapshot lotte">'+face("lotte")+'<span>Lotte A.</span></div><div class="snapshot ines">'+face("ines")+'<span>Inés V.</span></div></div>'+
      '<div class="mast"><p class="period">CLASS OF ’06</p><h1>Fight<span>Tab</span></h1><span class="after-school">After School!</span></div>'+
      '<div class="mode-strip">'+button("quick","Quick match","vs CPU",true)+button("local","Local versus","2–4 on one device")+
      button("online",lan?"LAN room":"Online room","2–4 devices")+button("training","Training","practice")+'</div></div>',false);
    if(message)note(message);drawHud();
  }
  const deviceList=[["off","Empty"],["k1","Keyboard 1 / touch"],["k2","Keyboard 2"],["pad0","Gamepad 1"],["pad1","Gamepad 2"],["pad2","Gamepad 3"],["pad3","Gamepad 4"],["cpu","CPU"]];
  let localPicks=["k1","k2","off","off"];
  function localSetup() {
    clearNotice();let rows="";
    localPicks.forEach((v,i)=>{rows+='<div class="row seat-row"><label for="seat'+i+'">P'+(i+1)+'</label><select aria-label="Player '+(i+1)+' controls" id="seat'+i+'">'+
      deviceList.map(([k,l])=>'<option value="'+k+'"'+(k===v?" selected":"")+'>'+l+'</option>').join("")+'</select>'+
      '<select id="fighter'+i+'" aria-label="Player '+(i+1)+' fighter"'+(v==="off"?" disabled":"")+'>'+
      Object.entries(characters).map(([id,f])=>'<option value="'+id+'"'+(picks[i]===id?" selected":"")+'>'+f.name+'</option>').join("")+'</select></div>';});
    view("local",'<h2>Local versus</h2><p class="sub">Choose a control and a fighter for each seat.</p>'+rows+'<div class="actions-row">'+button("launchLocal","Start match","",true)+button("home","Back")+'</div>');
    localPicks.forEach((_,i)=>{$("seat"+i).onchange=()=>{$("fighter"+i).disabled=$("seat"+i).value==="off";};});
  }
  function onlineSetup(message=""){
    clearNotice();view("setup",'<h2>'+(lan?"LAN room":"Online room")+'</h2>'+cards()+'<p class="sub">'+(lan?"Share the room code with players on your Wi-Fi.":"Choose a fighter, then host or join a private room on Enter.")+'</p>'+
      '<div class="room-join"><div class="menu-buttons">'+button("host","Create room","",true)+'</div><form class="joinline" id="joinForm"><input id="joinCode" placeholder="Room code" autocomplete="off" maxlength="18" spellcheck="false" aria-label="Room code"><button type="submit">Join</button></form></div>'+
      '<button class="linkbtn" data-do="home">Back</button>');$("joinCode").value=joinDefault; if(message)note(message);
    $("joinForm").addEventListener("submit",e=>{e.preventDefault();connect(false);});
  }
  function resetMotion(){
    input.clear();recentInputs.fill(0);remoteTaps.fill(0);lastSeq.fill(0);lastSent=-1;seq=0;history=[];lastAuthTick=-1;lastSound=0;lastHud="";accum=0;
  }
  function showMatch(){
    screen="match";document.body.dataset.screen="match";overlay.hidden=true;clearNotice();menuButton.hidden=false;$("touch").hidden=!touchCap;
    $("trainingTools").hidden=kind!=="training";$("legend").hidden=touchCap;
    $("modeLabel").textContent=kind==="online"?(lan?"LAN versus":"Online versus")+" · You are P"+(localSlot+1):
      kind==="training"?"Training":kind==="quick"?"Quick match":"Local versus";
  }
  let playingPicks={};
  function startLocal(mode,choices,roster=playingPicks){
    playingPicks={...roster};
    kind=mode;devices=choices;localSlot=Math.max(0,choices.indexOf("k1"));const slots=choices.flatMap((v,i)=>v!=="off"?[i]:[]);
    state=FT.create(slots,mode==="training",playingPicks);paused=false;hostAway=false;resetMotion();showMatch();drawHud();sound(480);
  }
  function lobby(slots) {
    if(!room||state||screen==="leaving")return;
    const host=room.local===0, ready=slots.every(n=>FTFighters.valid(room.fighters[n]));
    const seats=colors.map((c,n)=>'<span style="--seat:'+c+'" class="'+(slots.includes(n)?"":"empty")+'">'+(slots.includes(n)?"P"+(n+1)+" · "+(characters[room.fighters[n]]?.short||"Joining…"):"Open")+'</span>').join("");
    view("lobby",'<h2>Match room</h2><div id="roomCode"></div><div class="seats">'+seats+'</div><p class="status" id="lobbyStatus"></p><div class="actions-row">'+
      (host?button("launchOnline","Start match","",true):"")+button("copyInvite","Copy invite")+button("leaveRoom","Leave")+'</div>');
    $("roomCode").textContent=FTNet.display(room.code);
    $("lobbyStatus").textContent=host?(slots.length<2?"Waiting for another fighter.":!ready?"Waiting for fighter selections.":"You can start with "+slots.length+" fighters."):"You are P"+(room.local+1)+". Waiting for the host.";
    const start=panel.querySelector('[data-do="launchOnline"]');if(start)start.disabled=slots.length<2||!ready||opening;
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
    },myFighter);
    room=owner;
    const timeout=setTimeout(()=>{if(room===owner&&screen==="connecting"){dispose();onlineSetup("Connection timed out. Check Enter setup or use the LAN launcher.");}},45000);
    try{if(host)await owner.host();else await owner.join(code);}
    catch(e){if(room===owner){dispose();onlineSetup(FTNet.pretty(e));}}
    finally{opening=false;if(host||room!==owner)clearTimeout(timeout);if(room===owner&&screen==="lobby")lobby(owner.slots);}
  }
  function validSlots(a){return Array.isArray(a)&&a.length>=2&&a.length<=4&&new Set(a).size===a.length&&a.every(n=>Number.isInteger(n)&&n>=0&&n<4);}
  function startNet(slots,epoch,roster) {
    myEpoch=epoch;kind="online";localSlot=room.local;room.locked=true;
    state=FT.create(slots,false,roster);paused=false;hostAway=false;resetMotion();showMatch();drawHud();sound(480);
  }
  async function launchNet() {
    if(!room||room.local!==0||opening||room.slots.length<2||!room.slots.every(n=>FTFighters.valid(room.fighters[n])))return;
    const own=room;opening=true;panel.querySelectorAll("button").forEach(b=>b.disabled=true);
    try{await room.seal();if(room!==own)return;
      if(room.slots.length<2){home("The other fighter left before the match started.");return;}
      const next=myEpoch+1,slots=[...room.slots],fighters={...room.fighters};startNet(slots,next,fighters);room.broadcast({t:"start",edition:FT.edition,epoch:next,slots,fighters});}
    catch(e){if(room===own){dispose();onlineSetup(FTNet.pretty(e));}}finally{opening=false;}
  }
  function networkMessage(from,m) {
    if(!room)return;
    if(room.local===0) {
      if(m.t==="hello"){
        if(!state && m.edition===FT.edition && FTFighters.valid(m.fighter)){room.fighters[from]=m.fighter;room.roster();}
        else if(!state)note("A guest has an older build. Open the same FightTab version on every device.");
        return;
      }
      if(m.t==="i"&&state&&m.epoch===myEpoch&&Number.isSafeInteger(m.seq)&&m.seq>lastSeq[from]&&
        Number.isInteger(m.d)&&Number.isInteger(m.p)&&m.d>=0&&m.d<=FT.inputMask&&m.p>=0&&m.p<=FT.inputMask){
        lastSeq[from]=m.seq;recentInputs[from]=m.d;remoteTaps[from]|=m.p;if(m.p&FT.actionMask)remoteTaps[from]|=m.d&FT.directionMask;
      }return;
    }
    if(from!==0)return;
    if(m.t==="start"&&Number.isSafeInteger(m.epoch)&&m.epoch>myEpoch&&validSlots(m.slots)&&m.slots.includes(room.local)&&m.edition===FT.edition&&m.slots.every(i=>FTFighters.valid(m.fighters?.[i]))){startNet(m.slots,m.epoch,m.fighters);return;}
    if(!state||m.epoch!==myEpoch)return;
    if(m.t==="hold"){hostAway=!!m.on;neutral();accum=0;return;}
    const s=m.s;
    if(m.t!=="state"||!s||!Number.isInteger(s.tick)||s.tick<lastAuthTick||!["ready","play","done"].includes(s.phase)||
      !Array.isArray(s.players)||!validSlots(s.players.map(p=>p.slot))||!s.players.every(p=>FTFighters.valid(p.fighter)))return;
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
    neutral();const winner=state.winner, victor=state.players.find(p=>p.slot===winner);
    view("results",(victor?face(victor.fighter,"winner-face"):"")+'<h2>'+(winner<0?"Draw":characters[victor.fighter].short+" wins · P"+(winner+1))+'</h2><p class="sub">'+
      (state.overtime?"Sudden death":state.time<=0?"Time limit":"Last fighter standing")+(victor?' · “'+(victor.fighter==="lotte"?"I still made the bus.":"Mark me present.")+'”':"")+'</p><div class="actions-row">'+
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
    if(a.startsWith("pick-")){
      const id=a.slice(5);if(!FTFighters.valid(id))return;
      myFighter=id;if(screen==="select")fighterSelect(soloMode);
      else if(screen==="setup"){joinDefault=$("joinCode").value;onlineSetup();}
      panel.querySelector('[data-do="'+a+'"]')?.focus();return;
    }
    switch(a){
      case "home":home();break;
      case "quick":case "training":fighterSelect(a);break;
      case "launchSolo":{
        trainingCPU=false;$("dummyBtn").textContent="Dummy · Stand";
        startLocal(soloMode,["k1",soloMode==="training"?"dummy":"cpu","off","off"],[myFighter,myFighter==="lotte"?"ines":"lotte"]);break;
      }
      case "local":localSetup();break;
      case "launchLocal":{
        localPicks=[0,1,2,3].map(i=>$("seat"+i).value);const human=localPicks.filter(v=>v!=="off"&&v!=="cpu");
        if(localPicks.filter(v=>v!=="off").length<2||!human.length){note("Choose at least two fighters and one human control.");break;}
        if(new Set(human).size!==human.length){note("Give each human a different keyboard layout or gamepad.");break;}
        for(let i=0;i<4;i++)picks[i]=$("fighter"+i).value;
        startLocal("local",localPicks,picks);break;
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
    hud.hidden=!state;if(!state)return;
    const meters=state.players.map(p=>p.fighter==="ines"?p.charges+" / 2":
      state.stop?.owner===p.slot?state.stop.placed+" / 3 seals":p.wind?"Winding":p.watch?Math.ceil(p.watch/60)+"s":state.thawGuard?"Rewinding":"Ready");
    const key=state.players.map((p,i)=>[p.slot,p.fighter,p.percent,p.stocks,p.offline,p.surface<0,p.recoveryUsed,meters[i]].join(",")).join("|");
    if(key===lastHud)return;lastHud=key;
    hud.style.setProperty("--ports",String(state.players.length));
    hud.innerHTML=state.players.map((p,i)=>{
      const f=characters[p.fighter],stocks='<span class="stock" aria-label="'+p.stocks+' stocks">'+'<i></i>'.repeat(p.stocks)+'</span>';
      return '<div class="hud-entry '+p.fighter+'" style="--seat:'+colors[p.slot]+'">'+face(p.fighter,"hud-face")+
        '<div class="hud-name"><span class="port">P'+(p.slot+1)+'</span> <b>'+f.short+'</b><small>'+f.ability+' · '+meters[i]+'</small>'+(p.stocks>0&&!p.offline&&!p.respawn&&p.surface<0?'<small class="recover-hint">↑ Special · '+(p.recoveryUsed?'spent':'ready')+'</small>':'')+'</div>'+
        '<div class="hud-score"><span class="damage">'+Math.round(p.percent)+'%</span>'+(p.offline||!p.stocks?'<span class="out">'+(p.offline?"LEFT":"OUT")+'</span>':stocks)+'</div></div>';
    }).join("");colorPortraits(hud);
  }
  function frame(now){
    if(!lastFrame)lastFrame=now;accum+=Math.min(110,now-lastFrame);lastFrame=now;
    let steps=0;while(accum>=frameMs&&steps<7){accum-=frameMs;tick();steps++;}
    if(accum<0)accum=0;
    if(!state){initial.worldTick=Math.floor(now/frameMs);for(const p of initial.players)p.anim=initial.worldTick;}
    FTDraw.paint(canvas,state||initial,debug,state?localSlot:-1);drawHud();
    if(state){
      const sec=Math.ceil(state.time/60);$("clock").textContent=state.training?"":state.overtime?"Sudden death":Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");
      const banner=hostAway?"Host paused":state.phase==="ready"?(state.overtime?"Sudden death · ":"")+Math.ceil(state.countdown/60):"";
      callout.hidden=screen!=="match"||!banner;if(banner)callout.textContent=banner;
      if(kind==="training"){const p=state.players[0],m=FT.moveFor(p);$("frameData").textContent=m?(m.name||p.attack)+" · "+(p.age<m.startup?"startup":p.age<m.startup+m.active?"active":"recovery")+" · frame "+p.age:p.pose;}
      for(const e of state.events)if(e.id>lastSound){lastSound=e.id;eventSound(e.kind,e.move);}
    }
    requestAnimationFrame(frame);
  }
  function writeMoveList(){
    const moves=[["Neutral","neutralSpecial"],["Side","sideSpecial"],["Up · recovery","upSpecial"],["Down","downSpecial"]];
    $("specialList").innerHTML=moves.map(([label,id])=>'<tr><th scope="row">'+label+'</th>'+
      Object.values(characters).map(f=>'<td><b>'+f.specials[id].name+'</b><small>'+f.specials[id].tip+'</small></td>').join("")+'</tr>').join("");
  }
  async function init(){
    writeMoveList();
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
