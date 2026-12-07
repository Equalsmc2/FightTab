/* Non-Cannon: a small actual FightTab simulation with hitbox-driven menu targets. */
(function(g){
  "use strict";
  const FT=g.FT, old=FT.Hub, G=()=>FT.Game;
  /* Kinetic Materialism layout. The destinations are soft gradient spheres placed through the room at
     different heights and depths (z: units behind the fighter's plane). x/y are where each sphere projects onto
     the fighter's plane, so the drawn disc and the attack hit circle are the same shape (r is the projected
     radius). Every sphere stays inside the reach of each character's standing light attack. */
  const FOCAL=500,EYE=58,pf=z=>FOCAL/(FOCAL+z);
  const definitions=[
    {id:'updates',label:'Updates',detail:'Release notes',x:268,y:-64,z:120,r:38,a:'#c9c3ff',b:'#3d3391',note:329.63,symbol:'+'},
    {id:'training',label:'Training',detail:'Practice your moves',x:381,y:-44,z:20,r:37,a:'#a4eedb',b:'#1b6673',note:293.66,symbol:'◎'},
    {id:'bots',label:'Bot Match',detail:'Offline rivalry',x:494,y:-58,z:90,r:38,a:'#ffb9d3',b:'#72235b',note:369.99,symbol:'×'},
    {id:'track',label:'Track',detail:'Find your limit',x:607,y:-42,z:0,r:37,a:'#aec7ff',b:'#26409b',note:440,symbol:'≋'},
    {id:'online',label:'Online',detail:'Host or join',x:720,y:-62,z:150,r:39,a:'#a3e3ff',b:'#1b5886',note:493.88,symbol:'◉'},
    {id:'feedback',label:'Ideas',detail:'Send a suggestion',x:833,y:-48,z:50,r:35,a:'#ffd5b6',b:'#844459',note:587.33,symbol:'◇'},
    {id:'credits',label:'Credits',detail:'Music and sound design',x:946,y:-57,z:75,r:34,a:'#f2dfb0',b:'#77628e',note:392,symbol:'✧'}
  ];
  const LEFT=200,RIGHT=1004,SPAN=RIGHT-LEFT;
  // Fit each room independently. Symmetric edge approach space, even center pitch,
  // and shared projected hit geometry. Preserve depth, height and attack reach.
  const balancedRow=items=>items.map((d,i)=>{
    const margin=68,x=items.length===1?(LEFT+RIGHT)/2:LEFT+margin+i*(SPAN-2*margin)/(items.length-1);
    return {...d,x,x0:x-d.r,x1:x+d.r,y0:d.y-d.r,y1:d.y+d.r};
  });
  const targets=balancedRow(definitions.map((d,i)=>{const r=d.r*pf(d.z);return {...d,i,upper:d.label.toUpperCase(),color:d.a,r};}));
  const onlineTargets=balancedRow(targets.slice(0,6).map((t,i)=>({...t,...[
    {id:'exit',label:'Exit',detail:'Return to main lobby'}, {id:'team',label:'Team',detail:'Switch schools'},
    {id:'ready',label:'Ready',detail:'Toggle readiness'}, {id:'start',label:'Start',detail:'Host only'},
    {id:'settings',label:'Room',detail:'Invite and match settings'}, {id:'invite',label:'Invite',detail:'Room code and roster'}][i]})).map(t=>({...t,upper:t.label.toUpperCase()})));
  // The gateway reuses the proven hit circles and material renderer; its row is independently balanced.
  const gatewayTargets=balancedRow(targets.slice(0,6).map((t,i)=>({...t,...[
    {id:'gatewayBack',label:'Back',detail:'Return to main lobby'},
    {id:'north',label:'Northfield',detail:'Owls · choose school',a:'#b8d1ff',b:'#314c98'},
    {id:'host',label:'Host',detail:'Create a room'},
    {id:'join',label:'Join',detail:'Enter invitation code'},
    {id:'south',label:'Suncrest',detail:'Wildcats · choose school',a:'#ffcf91',b:'#89582e'},
    {id:'identity',label:'Name',detail:'Edit name or choose LAN'}][i]})).map(t=>({...t,upper:t.label.toUpperCase()})));
  const roomTargets=s=>s?.online?onlineTargets:s?.gateway?gatewayTargets:targets;
  const depthTargets=s=>s?.online?onlineDepth:s?.gateway?gatewayDepth:byDepth;
  const byDepth=targets.slice().sort((a,b)=>b.z-a.z),onlineDepth=onlineTargets.slice().sort((a,b)=>b.z-a.z),gatewayDepth=gatewayTargets.slice().sort((a,b)=>b.z-a.z);
  const rosterNext=(char,dir)=>{const ids=Object.keys(FT.fighters),i=ids.indexOf(FT.characterId(char));return ids[(i+(dir>0?1:-1)+ids.length)%ids.length];};
  const wrapX=x=>LEFT+((x-LEFT)%SPAN+SPAN)%SPAN;
  const seamAlpha=x=>.18+.82*Math.min(1,Math.max(0,Math.min(x-LEFT,RIGHT-x))/32);
  /* The slime bubble replaces the waiting-room chair and is the one physical toy in the main lobby. It is a
     real simulation prop (sim.js kind "slime"); slime.js owns its soft boundary and its streak. Online, the host
     simulates the only bubble; guests see it through the relayed pose stream and send their strikes to the host. */
  const SLIME_HOME=658; // the gap between Track and Online, clear of the spawn point
  function seedLobbyProps(w,f,slot,host=true){if(host)w.addProp('slime',wrapX(f.x+90+(slot%2)*20),0,{grounded:true});}
  const slimeProp=w=>w?.props?.find(p=>p.kind==='slime'&&!p.dead)||null;
  function slimeState(s,id){let st=s.slimes.get(id);if(!st){st=FT.Slime.create();s.slimes.set(id,st);}return st;}
  function seamPreview(f,w,r,s){
    const dir=f.vx>0&&f.x>RIGHT-38?1:f.vx<0&&f.x<LEFT+38?-1:0;if(!dir||s.connecting)return null;
    const char=rosterNext(f.char,dir),dist=dir>0?RIGHT-f.x:f.x-LEFT,alpha=.75*Math.max(0,1-dist/38);
    if(alpha<=0)return null;let p=s.seamPreview;
    if(!p||p.char!==char){const nextId=w.nextId;p=w.addFighter({seat:f.seat,team:f.team,char,human:true,uniform:f.uniform,color:f.color});w.fighters.pop();w.nextId=nextId;p.id=-1000;s.seamPreview=p;r.anims?.delete(p.id);}
    Object.assign(p,{x:dir>0?LEFT+Math.max(0,12-dist*.28):RIGHT-Math.max(0,12-dist*.28),y:f.y,vx:f.vx,vy:f.vy,face:f.face,grounded:f.grounded,state:f.grounded?'stand':'air'});
    return {p,alpha};
  }
  const current=()=>G()?.hub?.noncannon;
  const now=()=>(g.performance?.now?.()??Date.now())/1000;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  // Live sphere position (magnetic lean, strike recoil, slow float) — shared by drawing and hit detection.
  const scratch=targets.map(()=>({x:0,y:0,r:0}));
  function orbAt(t,s,out={x:0,y:0,r:0}){const o=s?.orbs?.[t.i];if(!o){out.x=t.x;out.y=t.y;out.r=t.r;return out;}out.x=t.x+o.dx;out.y=t.y+o.dy+Math.sin((s.t||0)*.019+t.i*1.9)*1.6;out.r=t.r*(1+.035*o.mag);return out;}
  // Circle (the visible sphere) against an attack's hit rectangle; returns the contact point.
  function contact(t,s,r){const p=orbAt(t,s),nx=clamp(p.x,r.x0,r.x1),ny=clamp(p.y,r.y0,r.y1);return (nx-p.x)**2+(ny-p.y)**2<=p.r*p.r?{x:nx,y:ny}:null;}
  let lastContact=null;
  const hitTarget=(f,boxes)=>{const s=G()?.hub;for(const t of roomTargets(s))for(const b of boxes){const c=contact(t,s,b.r);if(c){lastContact=c;return t;}}return null;};
  function newOrbs(){return targets.map(()=>({dx:0,dy:0,vx:0,vy:0,sq:0,sv:0,wob:0,wv:0,glow:0,mag:0,dent:0,dentV:0,kx:-1,ky:0,sharp:4,stiff:.2,damp:.85,touch:false}));}
  /* Attack families on the liquid destinations: a punch is a sharp, quick local dent with a fast high ring;
     a kick a broad, deep compression with a slower recovery; a sweep strikes the underside and shears it;
     a thrown bubble splashes wide without activating anything. */
  const ORB_HIT={punch:{dent:.2,sharp:7,stiff:.34,damp:.74,push:2.2,sq:.05,wob:.07},kick:{dent:.3,sharp:2.6,stiff:.15,damp:.86,push:3.1,sq:.12,wob:.03},
    sweep:{dent:.24,sharp:3.6,stiff:.2,damp:.82,push:1.8,sq:-.07,wob:.09},throw:{dent:.22,sharp:2.2,stiff:.18,damp:.8,push:1.6,sq:.08,wob:.06}};
  // The attack's family is read from what the move is (its key, animation and name), not from its button.
  const moveTag=f=>{const m=f&&FT.fighters[f.char]?.moves?.[f.move];return (f?.move||'')+' '+(m?.anim||'')+' '+(m?.name||'');};
  const familyOf=f=>FT.Slime?FT.Slime.family(moveTag(f),f?.state):'punch';
  function denter(o,ux,uy,kind,force){const h=ORB_HIT[kind]||ORB_HIT.punch,l=Math.hypot(ux,uy)||1;o.kx=-ux/l;o.ky=-uy/l;o.sharp=h.sharp;o.stiff=h.stiff;o.damp=h.damp;o.dentV+=h.dent*force*Math.sqrt(h.stiff/.2)*.9;
    o.vx+=ux/l*h.push*force;o.vy+=uy/l*h.push*.6*force;o.sv+=h.sq*force;o.wv+=h.wob*force*(kind==='sweep'?Math.sign(ux||1):1);}
  function newWaves(){return Array.from({length:16},()=>({x:0,z:0,t0:-1e9,amp:0,age:0}));}
  // Ripple sources write into a fixed ring of 16 packets (no allocation, bounded shader cost).
  function ripple(s,x,z,amp){if(!s?.waves)return;const w=s.waves[s.wi=(s.wi+1)%16];w.x=x;w.z=z;w.amp=amp*(s.calm?.55:1);w.t0=now();}
  function enter(opts={}){
    const game=G(),online=!!opts.online&&!!game.net;
    if(!online)game.endNet();if(game.hub)FT.Hub.leave();
    FT.CampusSet.use('noncannon');
    const profile=online?game.net.profile:game.settings;
    const char=FT.characterId(profile.char),team=Number(online?profile.school:game.settings.school)||0,name=online?profile.name:FT.fighters[char].name;
    const seat={seat:0,team,name,char,ctrl:'kb1+pad'},w=new FT.World({seed:11,mode:'practice',noProps:true,noncannon:true});
    w.banners=[]; // the lobby is not a flag objective
    const f=w.addFighter({...seat,label:name,human:true});
    if(online){f.x=wrapX(600+game.net.room.local*66);f.room=0;seedLobbyProps(w,f,game.net.room.local,!!game.net.host);}
    else if(FT.Slime)w.addProp('slime',SLIME_HOME,0,{grounded:true});
    game.ncOnlineReturn=false;game.world=w;game.cfg={hub:true,noncannon:true,seats:[seat],mode:'practice'};game.seats=[seat];game.locals=[seat];game.bots={};game.feed=[];game.results=null;game.paused=false;
    game.renderers=[new FT.Renderer(game.cv,game.settings)];game.mode='match';game.practice=null;game.mapOpen=false;
    game.hub={noncannon:true,online,peers:new Map(),pending:null,hitTick:-Infinity,lastSerial:null,land:null,t:0,orbs:newOrbs(),waves:newWaves(),wi:0,shock:{x:0,y:0,t0:-1e9,amp:0},flood:null,steps:null,slimes:new Map(),ghost:null,slimeSerial:null,slimeOut:[],slimeIn:[],bubbleView:false,calm:!!g.matchMedia?.('(prefers-reduced-motion: reduce)').matches};game.hubOverlay=false;game.settings.hitboxes=false;
    FT.Input.clear();FT.UI.clearStack();FT.UI.show(null);FT.Audio.resetEffects();FT.Audio.music('noncannon');
    game.acc=0;game.last=performance.now();game.renderPacer.reset();game.fpsSample=null;
    return game.hub;
  }
  function setGateway(on=true,opts={}){
    const game=G(),s=game.hub;if(!s?.noncannon||s.online)return false;
    if(!on&&s.connecting){clearTimeout(s.connectToken?.timer);s.connecting=false;s.connectToken=null;game.endNet();}
    s.gateway=on;s.lan=!!opts.lan;s.connecting=false;s.notice='';s.noticeUntil=0;s.pending=null;s.orbs=newOrbs();for(const o of s.orbs){o.sq=.24;o.glow=.65;}s.flood=null;
    game.paused=false;game.hubOverlay=false;FT.Input.clear();FT.UI.clearStack();FT.UI.show(null);
    ripple(s,game.local().x,0,.85);return true;
  }
  function selectSchool(team){const game=G(),f=game.local();if(!f||!game.hub?.gateway)return;f.team=f.uniform=f.school=team;game.seats[0].team=team;game.settings.school=team;game.saveSettings?.();}
  function screen(name,opts={}){const game=G();game.paused=true;game.hubOverlay=true;FT.Input.clear();FT.UI.clearStack();FT.UI.show(name,opts);}
  function activate(id){const game=G(),f=game.local();if(!current())return;
    const t=roomTargets(game.hub).find(t=>t.id===id);if(t)game.hub.flood={t,t0:now(),done:true};
    const cue=(name)=>FT.Audio.interfaceSound?.(name);
    if(game.hub.online){
      const net=game.net;if(!net){game.toMenu();return;}
      game.paused=false;
      switch(id){
        case 'exit':cue('back');game.toMenu();break;
        case 'ready':game.ncReady(!net.readyMe);cue(net.readyMe?'on':'off');break;
        case 'team':cue('select');game.ncSelect(f.char,1-f.team);f.team=f.uniform=f.school=1-f.team;game.seats[0].team=f.team;break;
        case 'start':{const err=game.hostStart();if(err){cue('disabled');game.hub.notice=err;game.hub.noticeUntil=now()+4;}else cue('enter');break;}
        case 'settings':if(!net.host){cue('disabled');game.hub.notice='Only the host can configure the match.';game.hub.noticeUntil=now()+4;}else{cue('enter');screen('lobby');}break;
        case 'invite':cue('enter');screen('ncInvite');break;
      }return;
    }
    if(game.hub.gateway){
      const s=game.hub;game.paused=false;
      if(id==='gatewayBack'){cue('back');setGateway(false);return;}
      if(s.connecting){cue('disabled');return;}
      switch(id){
        case 'north':case 'south':selectSchool(id==='south'?1:0);cue('select');break;
        case 'host':cue('enter');FT.UI.connectGateway('host');break;
        case 'join':cue('enter');screen('ncJoin');break;
        case 'identity':cue('enter');screen('ncIdentity');break;
      }return;
    }
    cue('enter');
    switch(id){
      case 'training':game.startPractice({char:f.char,school:f.team,dummyChar:f.char==='dummy'?'canary':'dummy'});break;
      case 'bots':screen('setup');break;
      case 'track':game.startTrack({char:f.char,school:f.team});break;
      case 'online':setGateway(true);break;
      case 'updates':screen('ncUpdates');if(location.protocol!=='file:'){const old=document.querySelector('script[data-nc-notes]');old?.remove();const script=document.createElement('script');script.dataset.ncNotes='1';script.src='data/release-notes.js?t='+Date.now();script.onload=()=>{if(current()&&FT.UI.current==='ncUpdates')FT.UI.show('ncUpdates');};document.head.append(script);}break;
      case 'feedback':screen('ncFeedback');break;
      case 'credits':screen('ncCredits');break;
    }
  }
  // Springs for every sphere: magnetic lean toward a nearby fighter, elastic recoil and squash after a strike.
  function stepOrbs(s,f){
    for(const t of roomTargets(s)){
      const o=s.orbs[t.i],d=f?f.x-t.x:1e3,near=Math.max(0,1-Math.abs(d)/130),lean=Math.sign(d)*Math.min(4.5,Math.abs(d)*.06)*near;
      o.vx=(o.vx+(lean-o.dx)*.08)*.86;o.dx+=o.vx;o.vy=(o.vy+(-1.5*near-o.dy)*.08)*.86;o.dy+=o.vy;
      o.sv=(o.sv-o.sq*.2)*.82;o.sq+=o.sv;o.wv=(o.wv-o.wob*.28)*.88;o.wob+=o.wv;
      o.dentV=(o.dentV-o.dent*o.stiff)*o.damp;o.dent=clamp(o.dent+o.dentV,-.08,.34);
      o.mag+=(near-o.mag)*.07;const hot=s.pending===t.id||s.connecting&&s.connectToken?.kind===t.id;o.glow+=((hot?1:0)-o.glow)*(hot?.3:.035);
    }
  }
  function strikeSound(t,force){
    // A short tactile acknowledgement, followed by the semantic cue only on activation.
    FT.Audio.interfaceSound?.('tap',Math.min(1.2,force));
  }

  // The room seam is a coordinate change, not an impact. Keep physical state
  // and use the existing SND01 swipe (rate-limited by the sample bank).
  function seamEvent(s,x,direction,scale=1){
    s.wrap={at:now(),direction};ripple(s,x,0,.85*scale);ripple(s,direction>0?RIGHT:LEFT,0,.6*scale);
    FT.Audio.interfaceSound?.('swipe',scale);
  }
  const crosses=x=>Number.isFinite(x)&&(x<LEFT||x>=RIGHT);
  function wrapProps(w,s){
    const moved=new Map();let first=null;
    for(const p of w.props){
      if(p.dead||p.carrier||!crosses(p.x))continue;
      const old=p.x;p.x=wrapX(old);moved.set(p.id,p.x-old);
      first??={x:p.x,dir:old>=RIGHT?1:-1};
    }
    for(const c of w.cushions){
      if(c.spent||c.carrier||c.target)continue;
      const delta=moved.get(c.recallBody?c.id:c.prop);
      if(delta!==undefined){c.x+=delta;if(Number.isFinite(c.safeX))c.safeX=wrapX(c.safeX);continue;}
      if(c.prop||c.recallBody||!crosses(c.x))continue;
      const old=c.x;c.x=wrapX(old);if(Number.isFinite(c.safeX))c.safeX=wrapX(c.safeX);
      first??={x:c.x,dir:old>=RIGHT?1:-1};
    }
    // A support that crossed without its rider cannot remain a valid support.
    for(const p of [...w.props,...w.fighters])if(p.ground?.mass&&Math.abs(p.x-p.ground.x)>(p.w+p.ground.w)/2){p.ground=null;p.grounded=false;}
    if(first)seamEvent(s,first.x,first.dir,.58);
    return moved.size;
  }
  function cycleAtEdge(w,s,f){
    if(!Number.isFinite(f.x)||f.x>=LEFT&&f.x<RIGHT)return false;
    const direction=f.x>=RIGHT?1:-1,char=rosterNext(f.char,direction),x=wrapX(f.x),game=G(),p=FT.fighters[char];
    if(s.gateway&&s.connecting){const delta=x-f.x;f.x=x;for(const p of w.props)if(p.carrier===f.id)p.x+=delta;for(const c of w.cushions)if(c.carrier===f.id||c.target===f.id)c.x+=delta;seamEvent(s,x,direction);return true;}
    const vx=clamp(f.vx||0,-(p.dash?.speed||10),p.dash?.speed||10),vy=f.vy||0,y=f.y,face=f.face,grounded=f.grounded,held=f.held||0,id=f.id;
    // Clear transient loadouts on character change. Nothing from a waiting room is saved into a match.
    const copies=new Set(w.stickyPairs.map(pair=>pair.b));
    const keep=p=>p&&!p.dead&&!p.kitOwner&&!p.instrumentOwner&&!copies.has(p.id)&&!['led','trombone','springboard','scooter','stickyNote','cushionBody','debris'].includes(p.kind);
    const heldProp=f.carry?.type==='prop'?w.prop(f.carry.id):null,carry=keep(heldProp)?f.carry:null;
    if(carry){heldProp.x+=x-f.x;}else FT.Fighter.dropCarry(w,f);
    for(const stop of w.stops.slice())w.endStop(stop,'manual');
    w.props=w.props.filter(keep);
    for(const p of w.props){delete p.note;if(p.ground?.mass&&!w.props.includes(p.ground)){p.ground=null;p.grounded=false;}}
    w.cushions=[];w.nets=[];w.stickyPairs=[];w.residualTrails=[];w.yoPairs=[];w.resumeRooms={};
    const name=s.online?game.net.profile.name:p.name,fresh=w.addFighter({seat:f.seat,team:f.team,char,label:name,name,human:true,uniform:f.uniform,color:f.color});w.fighters.pop();
    for(const k of Object.keys(f))delete f[k];Object.assign(f,fresh,{id,x,y,vx,vy,face,grounded,ground:null,room:0,carry,held,prevHeld:held,state:grounded?'stand':'air'});
    game.seats[0].char=char;game.seats[0].name=name;game.settings.char=char;game.saveSettings?.();
    if(s.online){game.ncSelect(char,f.team);}
    s.lastSerial=null;s.steps=null;s.grounded=grounded;seamEvent(s,x,direction);
    game.renderers[0]?.anims?.delete(id);return true;
  }
  // Remote avatars are presentation-only, not members of the locally simulated World.
  // A separate host-relayed packet stream is bounded and never enters match simulation.
  function packPose(f,w){const s=G()?.hub,slime=s?.online&&G().net?.host?packSlime(w,s):null;return {slime,x:f.x,y:f.y,vx:f.vx,vy:f.vy,face:f.face,state:f.state,sf:f.sf,move:f.move,grounded:f.grounded,crouch:!!f.crouch,tromb:!!f.tromb,
    props:w.props.filter(p=>!p.dead&&['led','trombone','springboard','scooter','stickyNote','chair'].includes(p.kind)).slice(0,8).map(p=>({kind:p.kind,x:p.x,y:p.y,ang:p.ang,variant:p.kind==='stickyNote'?Number(p.variant)||0:''}))};}
  const poseStates=new Set(['stand','crouch','squat','air','land','dash','airdash','dodge','adodge','attack','guard','slide','landroll','stopwind','stopcast','led','toss','lasso','cushionplant','cushionpop','taunt','woodexchange','wooddrift','woodboard','woodscooter','woodbrace','woodlaunch','woodcounter','woodreturn','counter','wallslide','climb','recover']);
  function cleanPose(raw,profile){
    if(!raw||!profile||![raw.x,raw.y,raw.vx,raw.vy].every(Number.isFinite))return null;
    const char=FT.characterId(profile.char),state=poseStates.has(raw.state)?raw.state:'stand',move=typeof raw.move==='string'&&Object.hasOwn(FT.fighters[char].moves,raw.move)?raw.move:'';
    const props=Array.isArray(raw.props)?raw.props.slice(0,8).filter(p=>p&&['led','trombone','springboard','scooter','stickyNote','chair'].includes(p.kind)&&FT.KINDS[p.kind]&&[p.x,p.y,p.ang].every(Number.isFinite)).map(p=>({kind:p.kind,x:clamp(p.x,0,1200),y:clamp(p.y,-400,80),ang:clamp(p.ang,-100,100),variant:p.kind==='stickyNote'?clamp(Number(p.variant)||0,0,7):'',w:FT.KINDS[p.kind][0],h:FT.KINDS[p.kind][1],room:0})):[];
    return {slime:cleanSlime(raw.slime),x:clamp(raw.x,LEFT,RIGHT),y:clamp(raw.y,-380,20),vx:clamp(raw.vx,-64,64),vy:clamp(raw.vy,-64,64),face:raw.face===-1?-1:1,state:state==='attack'&&!move?'stand':state,sf:clamp(Number(raw.sf)||0,0,600),move,grounded:!!raw.grounded,crouch:!!raw.crouch,tromb:raw.tromb?1:0,props};
  }
  function syncPeers(w,s){
    const game=G(),net=game.net;if(!s.online||!net)return;
    const slots=net.room.slots||[],mine=net.room.local;
    for(const [id] of s.peers)if(!slots.includes(id)||id===mine){s.peers.delete(id);game.renderers[0]?.anims?.delete(-100-id);}
    for(const slot of slots){if(slot===mine)continue;const profile=game.ncProfile(slot),snap=net.ncPoses?.[slot];if(!profile)continue;
      let p=s.peers.get(slot);if(!p||p.char!==profile.char){const f=w.addFighter({seat:slot,team:profile.school,char:profile.char,label:profile.name,name:profile.name,human:true});w.fighters.pop();f.id=-100-slot;f.x=wrapX(600+slot*66);p=f;p.netSeq=-1;p.targetX=p.x;p.targetY=0;s.peers.set(slot,p);game.renderers[0]?.anims?.delete(p.id);}
      p.team=p.uniform=p.school=profile.school;p.label=profile.name;
      if(snap&&snap.seq!==p.netSeq){const v=cleanPose(snap.pose,profile);if(v){const crossed=Math.abs(v.x-p.x)>SPAN*.65;if(crossed){p.x=v.x;p.y=v.y;ripple(s,p.x,0,.45);}if(v.grounded&&!p.grounded)ripple(s,v.x,0,.35);p.netSeq=snap.seq;p.targetX=v.x;p.targetY=v.y;p.netProps=v.props;delete v.props;if(slot===0&&!net.host)ghostSnap(s,v.slime,w.tick);delete v.slime;delete v.x;delete v.y;Object.assign(p,v);}}
      const old=p.x;p.x+=(p.targetX-p.x)*.35;p.y+=(p.targetY-p.y)*.35;
      const r=game.renderers[0];if(r?.advanceMotion){const a=r.anim(p);r.advanceMotion(a,p,1/60,w,null,Math.abs(p.x-old));if(p.grounded&&Math.abs(p.vx)>1&&s.t%18===slot%18)ripple(s,p.x,0,.12);}
    }
    if(s.t%6===0)game.ncSendPose(packPose(game.local(),w));
  }

  // ------------------------------------------------------------------ slime bubble
  const SND_RATE={punch:1.07,kick:.9,sweep:.97,throw:.86};
  // One native attack contact (sim "strikeprop", already de-duplicated per attack by hitIds) = one count.
  function slimeHit(s,p,st,cx,cy,kind,tick,by){
    const im=FT.Slime.strike(st,p,cx,cy,kind,tick),n=FT.Slime.count(st,tick,by);
    FT.Audio.interfaceSound?.('tap',.5+im.amount*1.4,(SND_RATE[kind]||1)*(1-im.amount*.22)+Math.min(.06,n*.004));
    return n;
  }
  function slimeLanding(s,x,st,c,tick){
    const amp=Math.min(1.25,.16+c.speed*.075);ripple(s,x,0,amp);
    if(c.speed>1.6)FT.Audio.interfaceSound?.('tap',Math.min(.75,.18+c.speed*.045),.8-Math.min(.12,c.speed*.008));
    if(FT.Slime.groundContact(st,c.speed,tick)&&st.final>1)FT.Audio.interfaceSound?.('off',.62,.9);
  }
  // Soft contact with the liquid destinations: both bodies dent, the bubble is deflected a little, nothing activates.
  function slimeSpheres(s,x,y,vx,vy,st,p){
    // True 3D contact: the bubble is in the fighter's plane (z=0), each destination at its own depth with its
    // world radius, so only the near spheres can actually be touched (projected overlap is not contact).
    for(const t of roomTargets(s)){const q=orbAt(t,s,scratch[t.i]),o=s.orbs[t.i],k=pf(t.z),wx=600+(q.x-600)/k,wy=q.y/k,dx=x-wx,dy=y-wy,d2=Math.hypot(dx,dy)||1,d=Math.hypot(d2,t.z),R=q.r/k+18;
      if(d>=R){o.touch=false;continue;}if(o.touch)continue;o.touch=true;
      const ux=dx/d2,uy=dy/d2,rel=Math.max(0,-(vx*ux+vy*uy))*d2/d,force=clamp(.35+rel*.08,.35,1.2);
      denter(o,-ux,-uy,'throw',force);o.glow=Math.max(o.glow,.35);
      FT.Slime.impact(st,Math.atan2(-uy,-ux),Math.min(.3,.06+rel*.02),.9,0);
      if(p&&rel>0){p.vx+=ux*rel*.45;p.vy+=uy*rel*.45;}
      FT.Audio.interfaceSound?.('tap',.25+force*.2,.84);
    }
  }
  /* The bubble is a buoyant gel, so in the lobby the native strike velocity is reshaped for play (this prop exists
     only here; match objects and balance are untouched): rising attacks launch it nearly straight up, downward
     aerials spike it, everything else keeps its direction but pops it up and sheds some sideways speed so a
     streak can be continued. The magnitude still comes from the native strike, so stronger attacks go further. */
  function slimeLaunch(p,f,e){
    const move=f?.move||'',sp=Math.min(40,Math.hypot(p.vx||0,p.vy||0)),dir=Math.sign(p.vx)||e.dir||f?.face||1;
    if(/^(j)?8|launch|lift|Rise|Ascension/i.test(move)){p.vx=dir*Math.min(3.2,1+sp*.12);p.vy=-(7.5+Math.min(9,sp*.32));}
    else if(/^j2/.test(move)){p.vx=dir*Math.min(4,sp*.15);p.vy=Math.max(6,sp*.5);}
    else{const fwd=/^(j)?6|run|Rail|Return/.test(move)?1.7:1;p.vx=dir*Math.min(12,(1.3+sp*.22)*fwd);p.vy=Math.min(-(5.2+sp*.17),p.vy*.6);}
    p.grounded=false;p.ground=null;p.rest0=0;
  }
  function stepSlime(w,s,f){
    const game=G(),tick=w.tick;
    for(const p of w.props){if(p.kind!=='slime'||p.dead)continue;const st=slimeState(s,p.id);
      for(const e of w.events)if(e.t==='strikeprop'&&e.id===p.id){const kind=f&&f.carry?.id!==p.id?familyOf(f):'punch';
        if(!e.frozen)slimeLaunch(p,f,e);
        slimeHit(s,p,st,e.x,e.y,kind,tick,s.online?game.net?.room?.local:0);
        // An attack spent on the bubble in flight is play, not navigation: it cannot also activate a destination.
        // A bubble resting on the floor never blocks a strike at the sphere above it.
        if(f&&!s.pending&&(st.airTicks>0||st.restTicks===0))s.lastSerial=f.atkSerial;}
      // Strikes relayed by guests (host only): validated, rate-limited, and given the same native-like impulse.
      for(const m of s.slimeIn.splice(0)){const peer=s.peers.get(m.slot);if(!peer||Math.abs(peer.x-p.x)>140||Math.abs(peer.y-p.y)>140)continue;
        const lvl=clamp(m.lvl|0,1,3),face=m.face===-1?-1:1,rise=!!m.rise,kind=['punch','kick','sweep'].includes(m.kind)?m.kind:'punch';
        p.vx=face*(rise?1.6:3+2.6*lvl);p.vy=rise?-(8+2.2*lvl):-(5+1.2*lvl);p.grounded=false;p.ground=null;p.rest0=0;
        slimeHit(s,p,st,p.x-face*16,p.y-18+(rise?14:0),kind,tick,m.slot);}
      // Stopped time freezes the body's shape too; strikes made meanwhile wait in its mode velocities.
      if(p.frozen)continue;
      if(!p.grounded&&!p.carrier){p.vy-=.22;p.vx*=.978;}   // buoyant gel: net gravity .38, air drag
      const c=FT.Slime.step(st,p,tick);
      if(c)slimeLanding(s,p.x,st,c,tick);
      else if(p.grounded&&FT.Slime.groundContact(st,0,tick)&&st.final>1)FT.Audio.interfaceSound?.('off',.62,.9);
      // rolling across the floor is genuine contact too
      if(p.grounded&&Math.abs(p.vx)>1.4){st.roll=(st.roll||0)+Math.abs(p.vx);if(st.roll>42){st.roll=0;ripple(s,p.x,0,.07+Math.min(.12,Math.abs(p.vx)*.012));}}
      slimeSpheres(s,p.x,p.y-p.h/2,p.vx,p.vy,st,p);
    }
    if(s.ghost)stepGhost(w,s,f);
  }
  // Guests: the host's bubble, extrapolated between relayed snapshots and corrected smoothly.
  function stepGhost(w,s,f){
    const gh=s.ghost,st=gh.st,tick=w.tick,game=G();
    if(gh.carrier){gh.x+=(gh.tx-gh.x)*.4;gh.y+=(gh.ty-gh.y)*.4;}
    else{gh.vy=gh.grounded?0:Math.min(16,gh.vy+.38);gh.vx*=gh.grounded?.9:.978;gh.x+=gh.vx+gh.ex*.25;gh.y=Math.min(0,gh.y+gh.vy+gh.ey*.25);gh.ex*=.75;gh.ey*=.75;if(gh.y>=0&&gh.vy>0){gh.vy=0;}}
    gh.x=wrapX(gh.x);
    const c=FT.Slime.step(st,gh,tick);
    if(c){const amp=Math.min(1.25,.16+c.speed*.075);ripple(s,gh.x,0,amp);}
    // the streak is the host's; a guest's own strike shows immediately and is confirmed by the next snapshot
    if(gh.pred&&tick-gh.pred.tick>40)gh.pred=null;
    slimeSpheres(s,gh.x,gh.y-18,gh.vx,gh.vy,st,null);
    if(f&&f.atkSerial!==s.slimeSerial){const boxes=FT.Fighter.activeBoxes(f),r={x0:gh.x-18,x1:gh.x+18,y0:gh.y-36,y1:gh.y};
      const hit=boxes.find(b=>b.r.x1>=r.x0&&b.r.x0<=r.x1&&b.r.y1>=r.y0&&b.r.y0<=r.y1);
      if(hit){s.slimeSerial=f.atkSerial;const flying=!gh.grounded,kind=familyOf(f),lvl=FT.fighters[f.char]?.moves?.[f.move]?.lvl||1,rise=/^(j)?8|launch/.test(f.move||'');
        const cx=clamp(f.x+f.face*20,r.x0,r.x1),cy=clamp((hit.r.y0+hit.r.y1)/2,r.y0,r.y1);
        gh.vx=f.face*(rise?1.6:3+2.6*lvl);gh.vy=rise?-(8+2.2*lvl):-(5+1.2*lvl);gh.grounded=false;
        const im=FT.Slime.strike(st,gh,cx,cy,kind,tick);gh.pred={tick,n:(gh.hostN||0)+1};st.hitTick=tick;st.n=Math.max(st.n,gh.pred.n);
        FT.Audio.interfaceSound?.('tap',.5+im.amount*1.4,SND_RATE[kind]||1);
        game.ncBubble?.({face:f.face,lvl,rise,kind});if(!s.pending&&flying)s.lastSerial=f.atkSerial;}}
  }
  // Host snapshot → ghost (guests only). Bounded values; the host is the only source.
  function ghostSnap(s,v,tick){
    if(!v){s.ghost=null;return;}
    let gh=s.ghost;if(!gh){gh=s.ghost={x:v.x,y:v.y,vx:0,vy:0,ex:0,ey:0,tx:v.x,ty:v.y,w:36,h:36,grounded:true,carrier:0,st:FT.Slime.create(),seq:v.seq,hostN:0,pred:null};}
    const jump=Math.abs(v.x-gh.x)>SPAN*.5;if(jump){gh.x=v.x;gh.y=v.y;}
    gh.ex=v.x-gh.x;gh.ey=v.y-gh.y;gh.vx=v.vx;gh.vy=v.vy;gh.tx=v.x;gh.ty=v.y;gh.grounded=!!v.g;gh.carrier=v.c?1:0;
    const st=gh.st;
    if(v.seq!==gh.seq){gh.seq=v.seq;if(!(gh.pred&&tick-gh.pred.tick<20))FT.Slime.applyImpact(st,v.im);}
    const prev=gh.hostN;gh.hostN=v.n;
    if(v.n>0){st.n=Math.max(v.n,gh.pred?gh.pred.n:0);if(v.n>=(gh.pred?.n||0))gh.pred=null;}
    else if(prev>0||st.n>0){st.final=Math.max(prev,st.n);st.n=0;st.endTick=tick;gh.pred=null;}
  }
  function packSlime(w,s){const p=slimeProp(w);if(!p)return null;const st=slimeState(s,p.id);
    return {x:p.x,y:p.y,vx:p.vx,vy:p.vy,g:p.grounded?1:0,c:p.carrier?1:0,n:st.n,seq:st.impactSeq,im:st.impact?{phi:st.impact.phi,amount:st.impact.amount,kind:st.impact.kind,travel:st.impact.travel}:null};}
  function cleanSlime(v){
    if(!v||![v.x,v.y,v.vx,v.vy].every(Number.isFinite))return null;
    const im=v.im&&[v.im.phi,v.im.amount].every(Number.isFinite)?{phi:clamp(v.im.phi,-7,7),amount:clamp(v.im.amount,0,.5),kind:['punch','kick','sweep','throw'].includes(v.im.kind)?v.im.kind:'punch',travel:clamp(Number(v.im.travel)||0,-1,1)}:null;
    return {x:clamp(v.x,LEFT,RIGHT),y:clamp(v.y,-400,0),vx:clamp(v.vx,-60,60),vy:clamp(v.vy,-60,60),g:v.g?1:0,c:v.c?1:0,n:clamp(Math.floor(Number(v.n)||0),0,9999),seq:Number.isSafeInteger(v.seq)?v.seq:0,im};}
  // Host: a guest's strike request (from main.js). Applied on the next simulation tick.
  function remoteSlime(slot,m){const s=current()&&G().hub;if(!s?.online||!G().net?.host||!Number.isInteger(slot))return false;
    const t=s.t;s.slimeAt||={};if(t-(s.slimeAt[slot]??-1e9)<8)return false;s.slimeAt[slot]=t;
    if(s.slimeIn.length<8)s.slimeIn.push({slot,face:m?.face,lvl:m?.lvl,rise:m?.rise,kind:m?.kind});return true;}
  function afterStep(w){const game=G(),s=game.hub,f=game.local();if(!f)return;s.t++;
    if(f.grounded&&!s.grounded&&s.t>2)s.land={x:f.x,t:s.t};s.grounded=f.grounded;
    f.hp=FT.fighters[f.char].hp;
    if(f.state==='ko'||f.state==='dead'){f.state=f.grounded?'stand':'air';f.sf=0;f.respawn=0;f.hs=0;f.hitstop=0;}
    cycleAtEdge(w,s,f);wrapProps(w,s);syncPeers(w,s);
    if(f.y>60||f.x<0||f.x>1200||!Number.isFinite(f.x)||!Number.isFinite(f.y)){Object.assign(f,{x:600,y:0,vx:0,vy:0,state:'stand',sf:0,grounded:true,room:0});}
    // The room listens to the fighter's real simulation events.
    for(const e of w.events){if(e.id!==f.id)continue;
      if(e.t==='land')ripple(s,e.x,0,.38+Math.min(.52,(e.power||0)*.045));
      else if(e.t==='jump'||e.t==='jump2')ripple(s,e.x,0,e.t==='jump'?.16:.09);
      else if(e.t==='dash')ripple(s,e.x,0,.13);
      else if(e.t==='swing'&&f.grounded)ripple(s,f.x+f.face*16,0,.07+.035*(e.lvl||1));
    }
    stepOrbs(s,f);
    if(FT.Slime)stepSlime(w,s,f);
    if(s.pending){if(s.t-s.hitTick>=(s.online&&s.pending==='start'&&game.net?.host?30:16)){const id=s.pending;s.pending=null;s.hitTick=s.t;game.paused=true;setTimeout(()=>{if(game.hub===s){activate(id);}},0);}return;}
    if(s.online&&f.atkSerial!==s.sparSerial){const boxes=FT.Fighter.activeBoxes(f);for(const [slot,p] of s.peers){if(boxes.some(b=>b.r.x1>=p.x-p.w/2&&b.r.x0<=p.x+p.w/2&&b.r.y1>=p.y-p.h&&b.r.y0<=p.y)){s.sparSerial=f.atkSerial;game.ncSpar(slot);ripple(s,p.x,0,.55);break;}}}
    if(s.t-s.hitTick<24||f.atkSerial===s.lastSerial)return;
    const t=hitTarget(f,FT.Fighter.activeBoxes(f));if(!t)return;
    const c=lastContact,p=orbAt(t,s),o=s.orbs[t.i],lvl=FT.fighters[f.char]?.moves?.[f.move]?.lvl||1,force=clamp(.8+.2*lvl,.8,1.4);
    s.pending=t.id;s.lastSerial=f.atkSerial;s.hitTick=s.t;s.hitX=t.x;
    const dx=p.x-c.x,dy=p.y-c.y,dl=Math.hypot(dx,dy)||1,ux=dl>1?dx/dl:f.face,uy=dl>1?dy/dl:0;
    denter(o,ux,uy,familyOf(f),force);o.glow=1;
    ripple(s,600+(c.x-600)/pf(t.z),t.z,force*1.40);
    Object.assign(s.shock,{x:c.x,y:c.y,t0:now(),amp:force});
    s.flood={t,t0:now(),done:false};
    if(s.online&&t.id==='start'&&game.net?.host)game.ncPrepareStart();
    strikeSound(t,force);
  }

  // ------------------------------------------------------------------ drawing
  const rgb=h=>{const n=parseInt(h.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
  const cols=targets.map(t=>[rgb(t.a),rgb(t.b)]),gatewayCols=gatewayTargets.map(t=>[rgb(t.a),rgb(t.b)]);
  const view={W:0,H:0,cam:{cx:0,oy:0,hy:0,S:1,F:FOCAL},parallax:0,time:0,motion:1,
    orbs:targets.map(()=>({sx:0,sy:0,r:1,z:0,sqx:1,sqy:1,glow:0,wob:0,wx:0,fy:0,id:0,ca:null,cb:null})),
    waves:null,shock:{x:0,y:0,age:0,amp:0},flood:[0,0,0,0],floodAt:[0,0,0],
    charCanvas:null,charRect:{x:0,y:0,w:1,h:1},fighter:{x:0,y:0,on:0},idle:false};
  let charCv=null,charCx=null,refCv=null,refCx=null;
  const crests=[];
  function schoolCrest(team){if(!FT.PixCampus?.crest||!FT.PixKit?.Pen)return null;if(!crests[team]){const cv=g.document.createElement('canvas');cv.width=cv.height=32;FT.PixCampus.crest(new FT.PixKit.Pen(cv.getContext('2d'),0,0,1),16,16,team,1);crests[team]=cv;}return crests[team];}
  // Same packet formula as the shader, used only to let the spheres ride passing waves.
  function waveHeight(s,x,z){let h=0;for(const w of s.waves){if(!(w.amp>0))continue;const lam=16+30*Math.min(w.amp,1.6),r=Math.hypot(x-w.x,z-w.z)+.001,q=(r-w.age*165)/lam;h+=w.amp*Math.sin(6.2831853*q)*Math.exp(-1.7*q*q)*Math.exp(-w.age*.75)/(1+r/(6*lam));}return h;}
  // The fighter is drawn once, at full resolution, into its own layer: shown crisp on the 2D canvas and
  // handed (downsampled) to the environment for its rippling floor reflection.
  // Follow the fighter vertically, including at the apex of a double jump.
  // Keep a fixed-size crop at a given scale; the shader receives its actual screen rectangle.
  function fighterRect(f,S,cx,oy){return {x:Math.floor(cx+(f.x-110-600)*S),y:Math.floor(oy+(f.y-160)*S),w:Math.ceil(220*S)+2,h:Math.ceil(216*S)+2};}
  // Keep the normal composition; reframe only when a high jump would leave the viewport.
  function cameraFrame(W,H,f){const y=Number.isFinite(f?.y)?f.y:0,margin=Math.min(W/1280,H/720)*10;
    const S=Math.min(W/880,H/490,(H-2*margin)/(Math.max(0,-y)+152));
    const hy=Math.max(Math.round(H*.585),Math.ceil(margin+(112-y-EYE)*S));
    return {S,hy,oy:hy+EYE*S,cx:W/2};}
  function fighterLayer(f,w,r,anim,S,cx,oy){
    const {x:x0,y:y0,w:cw,h:ch}=fighterRect(f,S,cx,oy);
    if(!charCv){charCv=g.document.createElement('canvas');refCv=g.document.createElement('canvas');refCv.width=refCv.height=160;refCx=refCv.getContext('2d');}
    if(charCv.width!==cw||charCv.height!==ch){charCv.width=cw;charCv.height=ch;charCx=null;}
    const k=charCx||(charCx=charCv.getContext('2d'));k.setTransform(1,0,0,1,0,0);k.clearRect(0,0,cw,ch);k.setTransform(S,0,0,S,cx-600*S-x0,oy-y0);
    FT.drawFighter(k,f,{anim,world:w,t:w.tick/60,hairState:anim.hairState,clothState:anim.clothState,hairTime:w.tick/60,hairFrozen:G().paused,uniform:f.uniform,seat:f.seat,hasTromb:!f.tromb,volume:true,spatialCloth:true,spatialHair:true,spriteArt:FT.CanarySpatial?.mask(r.settings)||0});
    refCx.clearRect(0,0,160,160);refCx.drawImage(charCv,0,0,cw,ch,0,0,160,160);
    const cr=view.charRect;cr.x=x0;cr.y=y0;cr.w=cw;cr.h=ch;
  }
  // Canvas 2D fallback (no WebGL, lost context, or ?ncgl=0): the same room, layout and hit geometry, flat-lit.
  // The bubble's shader description: live outline modes, seam copy, contact geometry and its number.
  const bub={on:0,x:0,y:0,r:1,copyDx:0,copyOn:0,floorY:0,height:0,m:new Float32Array(12),energy:0,numA:0,ended:0,pulse:0,canvas:null,key:''};
  function bubbleView(w,s,X,Y,S,oy,hy){
    const p=slimeProp(w),gh=s.ghost,src=p||gh;bub.on=0;s.bubbleView=false;if(!src||!FT.Slime)return bub;
    const st=p?slimeState(s,p.id):gh.st,cx=wrapX(src.x),cy=src.y-18,tick=w.tick;
    bub.x=X(cx);bub.y=Y(cy);bub.r=18*S;bub.floorY=oy;bub.height=Math.max(0,-src.y)/18;
    const a=seamAlpha(cx),near=cx-LEFT<30?1:RIGHT-cx<30?-1:0;bub.on=a;bub.copyOn=near?1-a:0;bub.copyDx=near*SPAN*S;
    for(let i=0;i<5;i++){bub.m[i*2]=st.a[i];bub.m[i*2+1]=st.b[i];}bub.m[10]=st.a0;bub.m[11]=st.spin;
    const d=FT.Slime.display(st,tick);bub.energy=Math.min(1.5,st.energy);bub.numA=d.alpha;bub.ended=d.ended;bub.pulse=d.pulse;
    bub.canvas=FT.Slime.numberCanvas(d);bub.key=FT.Slime.numberCanvas.version();s.bubbleView=true;return bub;
  }
  function drawLite(c,W,H,cam,s,X,Y,T){
    const {hy,oy,S}=cam;
    // The same purple key light and violet floor as the WebGL environment, in a few gradients.
    let gr=c.createLinearGradient(0,0,0,hy);gr.addColorStop(0,'#04040b');gr.addColorStop(1,'#1c1236');c.fillStyle=gr;c.fillRect(0,0,W,hy);
    gr=c.createLinearGradient(0,hy,0,H);gr.addColorStop(0,'#1a1030');gr.addColorStop(1,'#05040c');c.fillStyle=gr;c.fillRect(0,hy,W,H-hy);
    gr=c.createRadialGradient(X(600),hy,0,X(600),hy,W*.5);gr.addColorStop(0,'rgba(178,92,170,.34)');gr.addColorStop(.45,'rgba(110,60,150,.12)');gr.addColorStop(1,'rgba(60,30,110,0)');c.fillStyle=gr;c.fillRect(0,0,W,H);
    c.lineWidth=Math.max(1,S*.6);
    // A square world grid (56 units) from just in front of the camera plane to the far floor, fading with distance.
    for(let z=-224;z<=980;z+=56){const k=pf(z),y=hy+(oy-hy)*k;if(y>H)continue;c.strokeStyle='rgba(190,170,235,'+(.12*Math.min(1,k*1.25)).toFixed(3)+')';c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
    const kf=pf(980),yf=hy+(oy-hy)*kf,ext=(H-yf)/(oy-yf),span=W/S/kf,g0=Math.floor((600-span)/56)*56;c.strokeStyle='rgba(190,170,235,.09)';c.beginPath();
    for(let wx=g0;wx<600+span;wx+=56){const xn=X(wx),xf=X(600)+(wx-600)*S*kf;c.moveTo(xf+(xn-xf)*ext,H);c.lineTo(xf,yf);}c.stroke();
    for(const t of depthTargets(s)){const p=orbAt(t,s,scratch[t.i]),o=s.orbs[t.i],x=X(p.x),y=Y(p.y),R=p.r*S,fy=hy+(oy-hy)*pf(t.z),gl=Math.min(1,o.glow+o.mag*.2);
      const pool=c.createRadialGradient(x,fy,0,x,fy,R*1.8);pool.addColorStop(0,t.a+(gl>.5?'30':'10'));pool.addColorStop(1,t.a+'00');c.fillStyle=pool;c.beginPath();c.ellipse(x,fy,R*1.8,R*.45,0,0,Math.PI*2);c.fill();
      for(const m of [1,-1]){const cy=m>0?y:2*fy-y;c.globalAlpha=m>0?1:.1;const sp=c.createRadialGradient(x-R*.3,cy-R*.35*m,R*.1,x,cy,R);sp.addColorStop(0,gl>.5?'#ffffff':t.a);sp.addColorStop(.55,t.a);sp.addColorStop(1,t.b);c.fillStyle=sp;c.beginPath();c.ellipse(x,cy,R*(1-o.sq*.5),R*(1+o.sq*.3),0,0,Math.PI*2);c.fill();}
      c.globalAlpha=1;}
    if(s.land){const a=s.t-s.land.t;if(a<30){c.strokeStyle='rgba(190,200,240,'+(.3*(1-a/30))+')';c.lineWidth=1.2*S/2;c.beginPath();c.ellipse(X(s.land.x),oy,(8+a*4)*S,(1.5+a*.3)*S,0,0,Math.PI*2);c.stroke();}}
  }
  function draw(w,r){
    const cv=r.cv,c=r.ctx,W=cv.width,H=cv.height,game=G(),s=game.hub,f=game.local(),T=now();
    const {S,hy,oy,cx}=cameraFrame(W,H,f),X=x=>cx+(x-600)*S,Y=y=>oy+y*S,cam=view.cam;
    cam.cx=cx;cam.oy=oy;cam.hy=hy;cam.S=S;
    const rv=r.view||(r.view={});rv.x=600-cx/S;rv.y=-oy/S;rv.w=W/S;rv.h=H/S;r.scale=S;r.cam.x=r.view.x;r.cam.y=r.view.y;r.cam.room=0;r.cam.init=true;
    let anim=null;
    if(f){anim=r.anim(f);if(FT.HairPhysics&&!anim.hairState)anim.hairState=FT.HairPhysics.create();if(FT.UniformCloth&&!anim.clothState)anim.clothState=FT.UniformCloth.create();
      const n=anim.stepCount|0;if(s.steps!==null&&n!==s.steps&&f.grounded)ripple(s,f.x,0,.19);s.steps=n;}
    for(const wv of s.waves){wv.age=T-wv.t0;if(wv.age>7)wv.amp=0;}
    if(f)fighterLayer(f,w,r,anim,S,cx,oy);
    const GL=FT.NonCannonGL;let gl=false;
    if(GL&&!s.lite){
      view.W=W;view.H=H;view.time=T%3600;view.motion=s.calm?.35:1;view.waves=s.waves;
      const depth=depthTargets(s),palette=s.gateway?gatewayCols:cols;for(let j=0;j<depth.length;j++){const t=depth[j],p=orbAt(t,s,scratch[t.i]),o=s.orbs[t.i],v=view.orbs[j],sq=clamp(o.sq,-.3,.35),wx=600+(p.x-600)/pf(t.z),bob=clamp(waveHeight(s,wx,t.z),-2.5,2.5);
        v.sx=X(p.x);v.sy=Y(p.y-bob);v.r=p.r*S;v.z=t.z;v.sqx=1-sq;v.sqy=1+sq*.6;v.glow=clamp(o.glow*.95+o.mag*.16,0,1.2);v.wob=clamp(o.wob+bob*.01,-.12,.12);
        v.wx=wx;v.fy=hy+(oy-hy)*pf(t.z);v.id=t.i;v.ca=palette[t.i][0];v.cb=palette[t.i][1];}
      for(let j=depth.length;j<view.orbs.length;j++){const v=view.orbs[j];Object.assign(v,{sx:-100000,sy:-100000,r:1,z:0,sqx:1,sqy:1,glow:0,wob:0,wx:-100000,fy:-100000,id:j,ca:[0,0,0],cb:[0,0,0]});}
      const sh=view.shock,age=T-s.shock.t0;sh.x=X(s.shock.x);sh.y=Y(s.shock.y);sh.age=age;sh.amp=age<1.4?s.shock.amp*(s.calm?.4:1):0;
      const fl=s.flood,fd=view.flood;let fa=0;
      if(fl){if(fl.remote&&!fl.done&&T-fl.t0>.65){fl.done=true;fl.t0=T;}const a=T-fl.t0,p=orbAt(fl.t,s,scratch[fl.t.i]);fa=fl.done?Math.max(0,.24*(1-a/.8)):Math.min(1,a/.27)*.24;if(fl.done&&fa<=0)s.flood=null;const col=palette[fl.t.i][0];fd[0]=col[0]*.42;fd[1]=col[1]*.38;fd[2]=col[2]*.52;
        view.floodAt[0]=X(p.x);view.floodAt[1]=Y(p.y);view.floodAt[2]=(fl.done?1:Math.min(1,a/.27))*W*.35;}
      fd[3]=fa;
      view.fighter.x=f?X(f.x):0;view.fighter.y=oy;view.fighter.on=f?clamp(1+f.y/140,0,1):0;
      view.charCanvas=f?refCv:null;
      view.bub=bubbleView(w,s,X,Y,S,oy,hy);
      let calm=true;for(const x of s.waves)if(x.amp>0){calm=false;break;}view.idle=!!game.paused&&!s.flood&&calm;
      gl=GL.frame(view);
      if(!gl&&!GL.available())s.lite=true;
    }
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
    if(gl)c.clearRect(0,0,W,H);else{GL?.hide();drawLite(c,W,H,cam,s,X,Y,T);}
    s.glBubble=gl;
    // Reuse native deployable and fighter art, with no second environment renderer.
    c.save();c.translate(cx-600*S,oy);c.scale(S,S);
    // A sprite straddling a seam is drawn on both sides, clipped to the
    // periodic room. These are presentation copies, never extra bodies.
    function drawPeriodic(p,draw){
      const x=wrapX(p.x),half=Math.max(p.w||24,p.h||24)/2+4;
      c.save();c.beginPath();c.rect(LEFT,-2000,SPAN,4000);c.clip();
      draw(x===p.x?p:{...p,x});
      if(x-half<LEFT)draw({...p,x:x+SPAN});
      if(x+half>RIGHT)draw({...p,x:x-SPAN});
      c.restore();
    }
    for(const p of w.props)if(!p.dead)drawPeriodic(p,o=>r.drawPropPx(c,o));
    for(const p of w.cushions)drawPeriodic(p,o=>r.drawCushion(c,o));r.drawNets(c,w,()=>true);
    if(s.ghost&&!gl&&FT.Slime){const gh=s.ghost;drawPeriodic({x:gh.x,y:gh.y,w:36,h:36},o=>FT.Slime.draw2d(c,o,gh.st,w.tick));}
    if(s.online)for(const p of s.peers.values()){
      for(const obj of p.netProps||[])drawPeriodic(obj,o=>r.drawPropPx(c,o));
      const a=r.anim(p);if(FT.HairPhysics&&!a.hairState)a.hairState=FT.HairPhysics.create();if(FT.UniformCloth&&!a.clothState)a.clothState=FT.UniformCloth.create();
      c.globalAlpha=seamAlpha(p.x);FT.drawFighter(c,p,{anim:a,world:w,t:w.tick/60,hairState:a.hairState,clothState:a.clothState,hairTime:w.tick/60,uniform:p.uniform,seat:p.seat,hasTromb:!p.tromb,volume:true,spatialCloth:true,spatialHair:true,spriteArt:FT.CanarySpatial?.mask(r.settings)||0});
      c.globalAlpha=1;c.font='9px system-ui';c.textAlign='center';c.fillStyle=game.ncIsReady(p.seat)?'#a8e5cb':'#e0d8ea';c.fillText(p.label+(game.ncIsReady(p.seat)?' ✓':''),p.x,p.y-p.h-15);
    }
    const preview=f&&seamPreview(f,w,r,s);if(preview){const p=preview.p,a=r.anim(p);if(FT.HairPhysics&&!a.hairState)a.hairState=FT.HairPhysics.create();if(FT.UniformCloth&&!a.clothState)a.clothState=FT.UniformCloth.create();c.globalAlpha=preview.alpha;FT.drawFighter(c,p,{anim:a,world:w,t:w.tick/60,hairState:a.hairState,clothState:a.clothState,hairTime:w.tick/60,uniform:p.uniform,seat:p.seat,volume:true,spatialCloth:true,spatialHair:true,spriteArt:FT.CanarySpatial?.mask(r.settings)||0});c.globalAlpha=1;}
    c.restore();
    if(f){c.globalAlpha=seamAlpha(f.x);c.drawImage(charCv,0,0,view.charRect.w,view.charRect.h,view.charRect.x,view.charRect.y,view.charRect.w,view.charRect.h);c.globalAlpha=1;}
    if(s.wrap&&T-s.wrap.at<.32){const a=1-(T-s.wrap.at)/.32;for(const x of [LEFT,RIGHT]){const sx=X(x),g=c.createLinearGradient(sx-30*S,0,sx+30*S,0);g.addColorStop(0,'rgba(185,209,232,0)');g.addColorStop(.5,'rgba(185,209,232,'+a*.18+')');g.addColorStop(1,'rgba(185,209,232,0)');c.fillStyle=g;c.fillRect(sx-30*S,0,60*S,H);}}
    if(s.gateway)for(const t of gatewayTargets){if(t.id!=='north'&&t.id!=='south')continue;const team=t.id==='south'?1:0,cv=schoolCrest(team);if(!cv)continue;const p=orbAt(t,s,scratch[t.i]),size=p.r*S*.91;c.globalAlpha=f?.team===team?.86:.55;c.imageSmoothingEnabled=false;c.drawImage(cv,X(p.x)-size/2,Y(p.y)-size/2,size,size);c.imageSmoothingEnabled=true;c.globalAlpha=1;}
    // Labels: quiet at rest, clearer as the fighter approaches.
    const fs=Math.round(Math.max(10,8.2*S)),u=Math.min(W/1280,H/720),F=fonts(fs,u);
    c.textAlign='center';c.textBaseline='alphabetic';
    for(const t of roomTargets(s)){const p=orbAt(t,s,scratch[t.i]),o=s.orbs[t.i],hot=s.pending===t.id,x=X(p.x),y=Y(p.y-p.r)-11*S,near=Math.min(1,o.mag*1.2);
      c.font=F.label;c.letterSpacing=F.labelSp;c.fillStyle='#ece9fa';c.globalAlpha=Math.min(1,.62+.36*near+(hot?.1:0));c.fillText(s.online&&t.id==='ready'?(game.net.readyMe?'READY ✓':'READY'):s.gateway&&((t.id==='north'&&f?.team===0)||(t.id==='south'&&f?.team===1))?t.upper+' ✓':t.upper,x+fs*.1,y);
      if(near>.04){c.font=F.detail;c.letterSpacing='0px';c.fillStyle='#c4c8e4';c.globalAlpha=.78*near;c.fillText(t.detail,x,y-fs*1.5);}
    }
    c.globalAlpha=1;
    c.letterSpacing='0px';
    if(f&&game.settings.hitboxes){c.save();c.translate(cx-600*S,oy);c.scale(S,S);c.strokeStyle='#e8afbd';c.lineWidth=1/S*2;for(const b of FT.Fighter.activeBoxes(f))c.strokeRect(b.r.x0,b.r.y0,b.r.x1-b.r.x0,b.r.y1-b.r.y0);
      c.strokeStyle='#9fe3ff';for(const t of roomTargets(s)){const p=orbAt(t,s);c.beginPath();c.arc(p.x,p.y,p.r,0,Math.PI*2);c.stroke();}c.restore();}
    // Quiet typographic frame.
    c.textAlign='left';c.font=F.title;c.letterSpacing=F.titleSp;c.fillStyle='rgba(228,224,246,.62)';c.fillText(s.online?'NON-CANNON / ROOM':s.gateway?'NON-CANNON / ONLINE':'NON-CANNON',30*u,40*u);
    c.letterSpacing='0px';c.font=F.small;c.fillStyle='rgba(200,196,226,.36)';c.fillText(s.online?'Strike Ready or Team. Walk through either edge to change fighter.':s.gateway?'Strike Host or Join. Walk through either edge to change fighter.':'Walk through either edge to change fighter. Strike a sphere to begin.',30*u,58*u);
    const latest=FT.ReleaseNotes?.entries?.[0];
    if(s.online){const net=game.net,slots=net.room.slots||[];c.textAlign='right';c.fillStyle='#d4d9e6';c.fillText('ROOM '+(net.room.code||'')+'  ·  '+slots.filter(k=>game.ncIsReady(k)).length+'/'+slots.length+' READY',W-30*u,40*u);c.fillText((net.profile.school?'Suncrest':'Northfield')+'  ·  '+(net.host?'HOST':'GUEST'),W-30*u,58*u);}
    else if(s.gateway){c.textAlign='right';c.fillStyle='#d4d9e6';c.fillText((game.settings.name||'Player')+' · '+(f?.team?'Suncrest Wildcats':'Northfield Owls'),W-30*u,40*u);c.fillText(s.lan?'LAN · local network':'Online · private room',W-30*u,58*u);}
    else if(latest){if(F.latestFor!==latest){F.latestFor=latest;F.latest=('LATEST  ·  '+latest.title).toUpperCase();F.latestLine=(latest.items?.[0]||'').slice(0,86);}
      c.textAlign='right';c.font=F.tiny;c.letterSpacing=F.tinySp;c.fillStyle='rgba(228,224,246,.42)';c.fillText(F.latest,W-30*u,40*u,W*.45);
      c.letterSpacing='0px';c.font=F.small;c.fillStyle='rgba(200,196,226,.3)';c.fillText(F.latestLine,W-30*u,58*u,W*.45);}
    if(s.gateway&&f){c.textAlign='center';c.font=F.small;c.fillStyle='#deddea';c.fillText(game.settings.name||'Player',X(f.x),Y(f.y-f.h)-12*S);}
    if(s.notice&&T<s.noticeUntil){c.textAlign='center';c.font=F.small;c.fillStyle='#e7d8c7';c.fillText(s.notice,W/2,82*u,W*.8);}
    c.textAlign='center';c.font=F.small;c.fillStyle='rgba(214,210,236,.34)';c.fillText(hints(),W/2,H-28*u,W*.9);
    c.textAlign='left';c.fillStyle='rgba(200,196,226,.28)';c.fillText(FT.ReleaseNotes?.version||FT.version,30*u,H-28*u);
    c.textAlign='right';c.fillText(f?FT.fighters[f.char].name:'',W-30*u,H-28*u);
  }
  // Text styles are rebuilt only when the canvas size changes; the key hint only when bindings change.
  const fontCache={fs:0,u:0};
  function fonts(fs,u){const F=fontCache;if(F.fs===fs&&F.u===u)return F;const fam='"Segoe UI",system-ui,sans-serif';
    F.fs=fs;F.u=u;F.label=`500 ${fs}px ${fam}`;F.labelSp=(fs*.2).toFixed(1)+'px';F.detail=`400 ${Math.round(fs*.92)}px ${fam}`;
    F.title=`500 ${Math.round(11*u)}px ${fam}`;F.titleSp=(3.4*u).toFixed(1)+'px';F.small=`400 ${Math.round(11*u)}px ${fam}`;F.tiny=`500 ${Math.round(10*u)}px ${fam}`;F.tinySp=(1.6*u).toFixed(1)+'px';return F;}
  let hintN=0,hintText='';
  function hints(){if(hintText&&++hintN%90)return hintText;const keys=FT.Input.keys?.()[0]||{},key=k=>(keys[k]||[]).map(FT.Input.label).join('/')||k;
    {hintText=`${key('left')} ${key('right')}  move     ${key('jump')}  jump     ${key('light')} ${key('medium')} ${key('heavy')}  strike a sphere     Esc  options`;}return hintText;}
  function startWave(){const s=G()?.hub;if(!s?.online)return;const t=onlineTargets.find(t=>t.id==='start');ripple(s,t.x,t.z,1.6);s.flood={t,t0:now(),done:false,remote:true};Object.assign(s.shock,{x:t.x,y:t.y,t0:now(),amp:1});}
  function hide(){FT.NonCannonGL?.hide();}
  // Retain the old school hub as an explicit ?schoolhub=1 compatibility route.
  const legacy=()=>new URLSearchParams(g.location.search).has('schoolhub');
  const methods={...old};
  Object.assign(old,{
    enter(o){return legacy()&&!o?.online?methods.enter(o):enter(o);},
    leave(){if(!current())return methods.leave();clearTimeout(G().hub.connectToken?.timer);hide();G().hub=null;G().hubOverlay=false;FT.Audio.urgency(0);},
    filter(bits,w,f){return current()?bits:methods.filter(bits,w,f);},
    afterStep(w){return current()?afterStep(w):methods.afterStep(w);},
    screen(n,o){return current()?screen(n,o):methods.screen(n,o);},
    canWarp(){return current()?false:methods.canWarp();},
    recover(){if(!current())return methods.recover();const f=G().local();if(f)Object.assign(f,{x:600,y:0,vx:0,vy:0,room:0,state:'stand',sf:0});},
    toBed(){if(!current())return methods.toBed();return enter();},
    say(m){if(!current())return methods.say(m);}
  });
  // render.js asks whether the environment shader is drawing a bubble (then the 2D prop pass skips it).
  const drawsSlime=()=>{const s=current()&&G().hub;return !!(s&&s.glBubble&&!s.lite);};
  const slimeStateOf=p=>{const s=current()&&G().hub;return s?slimeState(s,p.id):null;};
  FT.NonCannon={drawsSlime,slimeState:slimeStateOf,remoteSlime,ghostSnap,packSlime,cleanSlime,SLIME_HOME,targets,onlineTargets,gatewayTargets,roomTargets,setGateway,selectSchool,rosterNext,wrapX,wrapProps,cycleAtEdge,cleanPose,packPose,startWave,hitTarget,orbAt,pulse:(x,z=0,amp=.5)=>ripple(G()?.hub,x,z,amp),enter,draw,afterStep,active:current,screen,hide,layout:{FOCAL,EYE,pf,fighterRect,cameraFrame}};
})(globalThis);
