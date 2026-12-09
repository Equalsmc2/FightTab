/* Non-Cannon: a small actual FightTab simulation with hitbox-driven menu targets. */
(function(g){
  "use strict";
  const FT=g.FT, old=FT.Hub, G=()=>FT.Game;
  /* Kinetic Materialism layout. The destinations are soft gradient spheres placed through the room at
     different heights and depths (z: units behind the fighter's plane). x/y are where each sphere projects onto
     the fighter's plane, so the drawn disc and the attack hit circle are the same shape (r is the projected
     radius). Every sphere stays inside the reach of each character's standing light attack. */
  const FOCAL=500,EYE=58,pf=z=>FOCAL/(FOCAL+z);
  const STAGE_WIDTH=1070,LAYER_GAP=350,ORB_SCALE=1;
  const FRONT_VIEW=Object.freeze({height:45,pitch:22,distance:550,fov:28});
  const BACK_VIEW=Object.freeze({height:360,pitch:-9,distance:550,fov:45});
  function floorPoint(x,d=0){const p=sceneProjection(x,d,0,600,1,600,EYE,0);return screenFloorPoint(p.x,p.fy,600,EYE,0,1);}
  function floorPulse(s,x,d,amp){if(!Number.isFinite(x))return;const p=floorPoint(x,d);ripple(s,p.x,p.z,amp,{x,d});}
  function playEvents(s,w,events){for(const e of events){const f=w.fighter(e.id);
    if(e.t==='recessSlime'){if(e.amp)floorPulse(s,e.x,1,e.amp);if(e.cue){const hear=()=>e.cue==='tap'&&FT.Audio.slimeImpact?FT.Audio.slimeImpact(e.volume*.6,e.rate):FT.Audio.interfaceSound?.(e.cue,e.volume,e.rate);if(FT.Audio.withRingSound){const listener=FT.Recess.actor(s.recess)?.x??toPlay(G().local()?.x??600);FT.Audio.withRingSound(e.x-listener,1-s.recess.depth,hear);}else if(FT.Audio.withRecessDepth)FT.Audio.withRecessDepth(1-s.recess.depth,hear);else hear();}continue;}
    if(e.t==='land')floorPulse(s,e.x,1,.38+Math.min(.52,(e.power||0)*.045));
    else if(e.t==='jump'||e.t==='jump2')floorPulse(s,e.x,1,e.t==='jump'?.16:.09);
    else if(['dash','skid','stompfloor','groundbounce'].includes(e.t))floorPulse(s,e.x,1,e.t==='stompfloor'?.55:.18);
    else if(e.t==='swing'&&f?.grounded)floorPulse(s,f.x+f.face*16,1,.07+.035*(e.lvl||1));
  }}
  const definitions=[
    {id:'updates',label:'Updates',detail:'Release notes',x:268,y:-64,z:120,r:38,a:'#c9c3ff',b:'#3d3391',note:329.63,symbol:'+'},
    {id:'training',label:'Training',detail:'Practice your moves',x:381,y:-44,z:20,r:37,a:'#a4eedb',b:'#1b6673',note:293.66,symbol:'◎'},
    {id:'bots',label:'Bot Match',detail:'Offline rivalry',x:494,y:-58,z:90,r:38,a:'#ffb9d3',b:'#72235b',note:369.99,symbol:'×'},
    {id:'track',label:'Track',detail:'Find your limit',x:607,y:-42,z:0,r:37,a:'#aec7ff',b:'#26409b',note:440,symbol:'≋'},
    {id:'online',label:'Online',detail:'Host or join',x:720,y:-62,z:150,r:39,a:'#a3e3ff',b:'#1b5886',note:493.88,symbol:'◉'},
    {id:'feedback',label:'Ideas',detail:'Send a suggestion',x:833,y:-48,z:50,r:35,a:'#ffd5b6',b:'#844459',note:587.33,symbol:'◇'},
    {id:'credits',label:'Credits',detail:'Music and sound design',x:946,y:-57,z:75,r:34,a:'#f2dfb0',b:'#77628e',note:392,symbol:'✧'}
  ];
  const CENTER=600,SPAN=STAGE_WIDTH,LEFT=CENTER-SPAN/2,RIGHT=CENTER+SPAN/2,PLAY_SPAN=SPAN,PLAY_RIGHT=LEFT+PLAY_SPAN;
  // Art-only studies. Shared physical stage, no per-client hitbox or gameplay differences.
  const studies=Object.freeze([
    Object.freeze({name:'Chamber',id:'chamber',sky:['#141622','#39313f','#746478'],floor:['#393341','#151720'],arch:1,grid:.035}),
    Object.freeze({name:'Vastness',id:'vastness',sky:['#090b1c','#333451','#79718f'],floor:['#38334f','#111323'],arch:1,grid:.10}),
    Object.freeze({name:'Continuity',id:'continuity',sky:['#101a25','#3b515d','#768e91'],floor:['#3b5159','#13222a'],arch:.12,grid:.035}),
    Object.freeze({name:'Original Purple',id:'original',sky:['#04040b','#120b25','#1c1236'],floor:['#1a1030','#05040c'],arch:0,grid:.10})
  ]);
  function studyIndex(v){const i=studies.findIndex(p=>p.id===v);return i<0?3:i;}
  function chooseStudy(s,i){if(!s||!Number.isInteger(i)||i<0||i>=studies.length)return false;s.study=i;return true;}
  // Fit each room independently. Symmetric edge approach space, even center pitch,
  // and shared projected hit geometry. Preserve depth, height and attack reach.
  const balancedRow=items=>items.map((d,i)=>{
    const margin=92*SPAN/1400,x=items.length===1?(LEFT+RIGHT)/2:LEFT+margin+i*(SPAN-2*margin)/(items.length-1);
    return {...d,x,x0:x-d.r,x1:x+d.r,y0:d.y-d.r,y1:d.y+d.r};
  });
  const targets=balancedRow(definitions.map((d,i)=>{const r=d.r*ORB_SCALE;return {...d,y:Math.min(d.y,-r-5),i,upper:d.label.toUpperCase(),color:d.a,r};}));
  const onlineTargets=balancedRow(targets.slice(0,6).map((t,i)=>({...t,...[
    {id:'exit',label:'Exit',detail:'Return to main lobby'}, {id:'team',label:'Team',detail:'Switch schools'},
    {id:'ready',label:'Ready',detail:'Toggle readiness'}, {id:'start',label:'Start',detail:'Host only'},
    {id:'settings',label:'Room',detail:'Invite and match settings'}, {id:'invite',label:'Invite',detail:'Room code and roster'}][i]})).map(t=>({...t,upper:t.label.toUpperCase()})));
  // The gateway reuses the proven hit circles and material renderer; its row is independently balanced.
  const gatewayTargets=balancedRow(targets.slice(0,7).map((t,i)=>({...t,...[
    {id:'gatewayBack',label:'Back',detail:'Return to main lobby'},
    {id:'north',label:'Northfield',detail:'Owls · choose school',a:'#b8d1ff',b:'#314c98'},
    {id:'host',label:'Host',detail:'Create a room'},
    {id:'join',label:'Join',detail:'Enter invitation code'},
    {id:'south',label:'Suncrest',detail:'Wildcats · choose school',a:'#ffcf91',b:'#89582e'},
    {id:'identity',label:'Name',detail:'Edit name or choose LAN'},
    {id:'mass',label:'Mass Lobby',detail:'Join the shared Gathering',a:'#dcbcff',b:'#594096'}][i]})).map(t=>({...t,upper:t.label.toUpperCase()})));
  const roomTargets=s=>s?.online?onlineTargets:s?.gateway?gatewayTargets:targets;
  const depthTargets=s=>s?.online?onlineDepth:s?.gateway?gatewayDepth:byDepth;
  const byDepth=targets.slice().sort((a,b)=>b.z-a.z),onlineDepth=onlineTargets.slice().sort((a,b)=>b.z-a.z),gatewayDepth=gatewayTargets.slice().sort((a,b)=>b.z-a.z);
  const rosterNext=(char,dir)=>{const ids=Object.keys(FT.fighters),i=ids.indexOf(FT.characterId(char));return ids[(i+(dir>0?1:-1)+ids.length)%ids.length];};
  const wrapX=(x,span=SPAN)=>LEFT+((x-LEFT)%span+span)%span;
  // Both simulation worlds share a horizontal coordinate. Only the projection changes with depth.
  const boundX=x=>Math.min(RIGHT,Math.max(LEFT,x));
  // Compatibility for older callers that explicitly construct periodic practice worlds.
  const ringDelta=(x,origin,span=SPAN)=>((x-origin+span/2)%span+span)%span-span/2;
  const toPlay=x=>edgeClamp(x,portalBounds(G()?.hub,null,1,true)),toMenu=x=>{const s=G()?.hub;return s&&!s.online&&s.recess&&(s.recess.depth||s.recess.target)?x:edgeClamp(x,portalBounds(s,null,0,true));};
  function advanceCamera(camera,menuX,playX,depth,dt){
    // Non-Cannon is a single-screen exhibition, not a travelling side-scroll room.
    // Keep the stage composition locked and let actors wrap across the screen.
    camera.x=CENTER;
    return CENTER;
  }
  function sceneProjection(x,layer,depth,camX,S,cx,oy,hy){
    // Both floors keep their full stage width at every viewing depth.
    // Both are uniform-scale projections; no actor-specific offsets or camera following.
    const scale=S;
    // Fixed-size physical planes. Change the camera framing, not the stage width,
    // when entering the playground. Both planes retain their screen-edge portals.
    const fy=layer ? hy+(oy-hy)*.35 : oy;
    const offset=(x-camX)*scale;
    return {x:cx+offset,fy,scale,far:layer*(1-depth)*.55,visible:Math.abs(offset)<cx+240*S};
  }
  const BACK_Z=LAYER_GAP;
  function virtualCameraFrame(W,H,depth=0){
    const d=clamp(depth,0,1),mix=(a,b)=>a+(b-a)*d;
    const pitch=(mix(FRONT_VIEW.pitch,BACK_VIEW.pitch))*Math.PI/180;
    const height=mix(FRONT_VIEW.height,BACK_VIEW.height);
    const distance=mix(FRONT_VIEW.distance,BACK_VIEW.distance);
    const fov=mix(FRONT_VIEW.fov,BACK_VIEW.fov)*Math.PI/180;
    const cos=Math.cos(pitch),sin=Math.sin(pitch);
    let focal=H/(2*Math.tan(fov/2));
    // Preserve the requested composition while still guaranteeing that all seven
    // destinations remain visible. This is the graybox "keep all orbs" behavior.
    const D=distance*cos-height*sin, ground=(-height*cos-distance*sin)/D;
    let maxX=0,maxY=Math.abs(ground);
    for(const t of [...targets,...gatewayTargets,...onlineTargets]){
      const extent=Math.max(t.r*1.5+10,t.upper.length*4+8);
      maxX=Math.max(maxX,(Math.abs(t.x-CENTER)+extent)/D);
      maxY=Math.max(maxY,Math.abs(ground+(-t.y+t.r*1.5+22)/D));
    }
    focal=Math.min(focal,Math.max(1,W/2-18)/Math.max(.001,maxX),Math.max(1,H/2-35)/Math.max(.001,maxY));
    const center=virtualPoint({cx:W/2,cy:H/2,height,cos,sin,distance,focal},CENTER,0,0);
    const horizon=H/2+focal*Math.tan(pitch);
    return {S:center.scale,F:distance-height*Math.tan(pitch),hy:horizon,oy:center.y,cx:W/2,cy:H/2,center:CENTER,left:0,right:W,pitch,height,cos,sin,distance,focal,fov};
  }
  function virtualPoint(frame,x,y,z){
    // y is height above the floor; camera looks along positive world z.
    const dz=frame.distance+z,dy=y-frame.height;
    const D=dz*frame.cos+dy*frame.sin;
    if(D<=1)return null;
    return {x:frame.cx+frame.focal*(x-CENTER)/D,y:frame.cy-frame.focal*(dy*frame.cos-dz*frame.sin)/D,scale:frame.focal/D};
  }
  function virtualPlane(frame,x,d){
    const z=BACK_Z*clamp(d,0,1),p=virtualPoint(frame,x,0,z);
    return {x:p.x,fy:p.y,scale:p.scale,far:.55*clamp(d,0,1),visible:Math.abs(p.x-frame.cx)<frame.cx+240*frame.S,z};
  }
  function screenFloorPoint(x,y,cx,oy,hy,S,F=FOCAL){const k=Math.max(.0001,(y-hy)/(oy-hy));return{x:600+(x-cx)/(S*k),z:F*(1/k-1)};}

  function boundsForFrame(frame,W,layer,depth,virtual){
    const pr=virtual?virtualPlane(frame,CENTER,layer):sceneProjection(CENTER,layer,depth,CENTER,frame.S,frame.cx,frame.oy,frame.hy);
    const half=W/(2*pr.scale);return {left:CENTER-half,right:CENTER+half};
  }
  function portalBounds(s,w,layer=w?.opt?.recess?1:0,settled=false){
    const cv=G()?.cv;
    if(!s||s.online||!cv?.width||!cv?.height)return {left:LEFT,right:RIGHT};
    const d=settled?layer:s.recess?.depth||0,e=d*d*(3-2*d),frame=s.virtualCamera?virtualCameraFrame(cv.width,cv.height,e):cameraFrame(cv.width,cv.height,null,e);
    return boundsForFrame(frame,cv.width,layer,e,!!s.virtualCamera);
  }
  function edgeWrap(x,b){const span=b.right-b.left;return b.left+((x-b.left)%span+span)%span;}
  function edgeClamp(x,b){return Math.max(b.left,Math.min(b.right,x));}
  /* The slime bubble replaces the waiting-room chair and is the one physical toy in the main lobby. It is a
     real simulation prop (sim.js kind "slime"); slime.js owns its soft boundary and its streak. Online, the host
     simulates the only bubble; guests see it through the relayed pose stream and send their strikes to the host. */
  const SLIME_HOME=658; // on the playground, within reach of the arrival point
  function seedLobbyProps(w,f,slot,host=true){if(host)w.addProp('slime',wrapX(f.x+90+(slot%2)*20),0,{grounded:true});}
  const slimeProp=w=>w?.props?.find(p=>p.kind==='slime'&&!p.dead)||null;
  function slimeState(s,id){let st=s.slimes.get(id);if(!st){st=FT.Slime.create();s.slimes.set(id,st);}return st;}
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
  function ripple(s,x,z,amp,ring=null){if(!s?.waves)return;const w=s.waves[s.wi=(s.wi+1)%16];w.x=x;w.z=z;w.ring=ring;w.amp=amp*1.28*(s.calm?.72:1);w.t0=now();}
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
    game.hub={noncannon:true,online,peers:new Map(),pending:null,hitTick:-Infinity,lastSerial:null,land:null,t:0,orbs:newOrbs(),waves:newWaves(),wi:0,shock:{x:0,y:0,t0:-1e9,amp:0},flood:null,steps:null,slimes:new Map(),ghost:null,slimeSerial:null,slimeOut:[],slimeIn:[],bubbleView:false,calm:!!g.matchMedia?.('(prefers-reduced-motion: reduce)').matches};game.hubOverlay=false;game.settings.hitboxes=false;game.hub.study=studyIndex(new URLSearchParams(g.location?.search||'').get('ncstudy'));const camParam=new URLSearchParams(g.location?.search||'').get('nccamera');game.hub.virtualCamera=camParam===null?true:camParam==='1';
    FT.Recess?.init(game.hub,w);
    FT.Input.clear();FT.UI.clearStack();FT.UI.show(null);FT.Audio.resetEffects();FT.Audio.music('noncannon');
    game.acc=0;game.last=performance.now();game.renderPacer.reset();game.fpsSample=null;
    return game.hub;
  }
  function setGateway(on=true,opts={}){
    const game=G(),s=game.hub;if(!s?.noncannon||s.online)return false;
    if(!on&&s.connecting){clearTimeout(s.connectToken?.timer);s.connecting=false;s.connectToken=null;game.endNet();}
    s.gateway=on;s.lan=!!opts.lan;s.massCount=null;s.massPollAt=0;s.connecting=false;s.notice='';s.noticeUntil=0;s.pending=null;s.orbs=newOrbs();for(const o of s.orbs){o.sq=.24;o.glow=.65;}s.flood=null;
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
        case 'mass':cue('enter');FT.UI.connectGateway('mass');break;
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

  function containProps(w,s){
    const b=portalBounds(s,w),outside=x=>Number.isFinite(x)&&(x<b.left||x>b.right);
    const moved=new Map();let first=null;
    for(const p of w.props){
      if(p.dead||p.carrier||!outside(p.x))continue;
      const old=p.x,newX=w.opt.recess?edgeWrap(old,b):edgeClamp(old,b);
      p.x=newX;if(!w.opt.recess)p.vx=(old>b.right?-1:1)*Math.abs(p.vx||0)*.32;moved.set(p.id,newX-old);
      first??=p.x;
    }
    for(const c of w.cushions){
      if(c.spent||c.carrier||c.target)continue;
      const delta=moved.get(c.recallBody?c.id:c.prop);
      if(delta!==undefined){c.x+=delta;if(Number.isFinite(c.safeX))c.safeX=w.opt.recess?edgeWrap(c.safeX,b):edgeClamp(c.safeX,b);continue;}
      if(c.prop||c.recallBody||!outside(c.x))continue;
      const old=c.x,newX=w.opt.recess?edgeWrap(old,b):edgeClamp(old,b);
      c.x=newX;if(!w.opt.recess)c.vx=(old>b.right?-1:1)*Math.abs(c.vx||0)*.32;if(Number.isFinite(c.safeX))c.safeX=w.opt.recess?edgeWrap(c.safeX,b):edgeClamp(c.safeX,b);
      first??=c.x;
    }
    // A support that crossed without its rider cannot remain a valid support.
    for(const p of [...w.props,...w.fighters])if(p.ground?.mass&&Math.abs(p.x-p.ground.x)>(p.w+p.ground.w)/2){p.ground=null;p.grounded=false;}
    if(first!==null)floorPulse(s,first,w.opt.recess?1:0,.18);
    return moved.size;
  }
  // Gallery uses roster-cycling wrap; the playground wraps like a portal without
  // changing character or dragging the camera.
  function containFighter(w,f){
    if(!Number.isFinite(f.x))return false;
    const b=portalBounds(G()?.hub,w);if(f.x>=b.left&&f.x<=b.right)return false;
    if(w.opt.recess&&f.heldBy&&w.fighter(f.heldBy))return false;
    const x=(w.opt.recess?edgeWrap(f.x,b):edgeClamp(f.x,b)),dx=x-f.x;if(!dx)return false;
    f.x=x;if(!w.opt.recess)f.vx=0;if(f.blitzPrev)f.blitzPrev.x+=dx;
    const ids=new Set([f.id]);
    // A carried fighter is part of the carrier's seam crossing, not a second crossing.
    for(const rider of w.fighters)if(rider.heldBy===f.id){rider.x+=dx;ids.add(rider.id);if(rider.blitzPrev)rider.blitzPrev.x+=dx;}
    for(const p of w.props)if(ids.has(p.carrier))p.x+=dx;
    for(const c of w.cushions)if(ids.has(c.carrier)||ids.has(c.target))c.x+=dx;
    return true;
  }
  // Explicit character selection, in the gallery only. Do not rebuild the room,
  // leave the network, reset the playground ball or move the camera.
  function selectFighter(char,wrap=null){
    const game=G(),s=game?.hub,w=game?.world,f=game?.local();
    if(!s?.noncannon||!f||s.connecting||s.pending||s.recess&&(s.recess.depth||s.recess.target||s.recess.exitPending))return false;
    if(!Object.hasOwn(FT.fighters,char)||char===f.char)return false;
    const p=FT.fighters[char],x=wrap?wrap.x:edgeClamp(f.x,portalBounds(s,w));
    const vx=wrap?f.vx||0:0,vy=f.vy||0,y=f.y,face=f.face,grounded=f.grounded,held=f.held||0,id=f.id;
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
    s.lastSerial=null;s.steps=null;s.grounded=grounded;
    game.renderers[0]?.anims?.delete(id);return true;
  }
  // Gallery-only 2D wrap. Reuse roster selection without the former gate flash,
  // ring projection or wall-triggered ripple. Preserve velocity and carried furniture.
  function cycleGalleryEdge(w,s,f){
    const b=portalBounds(s,w);if(!Number.isFinite(f.x)||f.x>=b.left&&f.x<=b.right)return false;
    if(w.opt.recess||s.connecting||s.pending||G().paused||s.recess&&(s.recess.depth||s.recess.target||s.recess.exitPending))return containFighter(w,f);
    const dir=f.x>b.right?1:-1,x=edgeWrap(f.x,b),char=rosterNext(f.char,dir);
    if(!selectFighter(char,{x}))return containFighter(w,f);
    // Screen wrapping changes the actor, never the camera or dome.
    if(s.travelCamera)s.travelCamera.x=CENTER;
    FT.Audio.interfaceSound?.('swipe');
    if(s.online)G().ncSendPose(packPose(f,w));
    return true;
  }
  // Remote avatars are presentation-only, not members of the locally simulated World.
  // A separate host-relayed packet stream is bounded and never enters match simulation.
  function packPose(f,w){const s=G()?.hub;if(s?.soloWaiting){const a=FT.Recess.actor(s.recess);if(a)f={...a,x:toMenu(a.x)};}const slime=s?.online&&G().net?.host?packSlime(w,s):null;return {slime,recess:s?.recess?FT.Recess.pose(s.recess):null,x:f.x,y:f.y,vx:f.vx,vy:f.vy,face:f.face,state:f.state,sf:f.sf,move:f.move,grounded:f.grounded,crouch:!!f.crouch,tromb:!!f.tromb,
    props:w.props.filter(p=>!p.dead&&['led','trombone','springboard','scooter','stickyNote','chair'].includes(p.kind)).slice(0,8).map(p=>({kind:p.kind,x:p.x,y:p.y,ang:p.ang,variant:p.kind==='stickyNote'?Number(p.variant)||0:''}))};}
  const poseStates=new Set(['stand','crouch','squat','air','land','dash','airdash','dodge','adodge','attack','guard','slide','landroll','stopwind','stopcast','led','toss','lasso','cushionplant','cushionpop','taunt','woodexchange','wooddrift','woodboard','woodscooter','woodbrace','woodlaunch','woodcounter','woodreturn','counter','wallslide','climb','recover']);
  function cleanPose(raw,profile){
    if(!raw||!profile||![raw.x,raw.y,raw.vx,raw.vy].every(Number.isFinite))return null;
    const char=FT.characterId(profile.char),state=poseStates.has(raw.state)?raw.state:'stand',move=typeof raw.move==='string'&&Object.hasOwn(FT.fighters[char].moves,raw.move)?raw.move:'';
    const props=Array.isArray(raw.props)?raw.props.slice(0,8).filter(p=>p&&['led','trombone','springboard','scooter','stickyNote','chair'].includes(p.kind)&&FT.KINDS[p.kind]&&[p.x,p.y,p.ang].every(Number.isFinite)).map(p=>({kind:p.kind,x:clamp(p.x,0,RIGHT+100),y:clamp(p.y,-400,80),ang:clamp(p.ang,-100,100),variant:p.kind==='stickyNote'?clamp(Number(p.variant)||0,0,7):'',w:FT.KINDS[p.kind][0],h:FT.KINDS[p.kind][1],room:0})):[];
    return {recess:FT.Recess?.clean(raw.recess),slime:cleanSlime(raw.slime),x:clamp(raw.x,LEFT,RIGHT),y:clamp(raw.y,-380,20),vx:clamp(raw.vx,-64,64),vy:clamp(raw.vy,-64,64),face:raw.face===-1?-1:1,state:state==='attack'&&!move?'stand':state,sf:clamp(Number(raw.sf)||0,0,600),move,grounded:!!raw.grounded,crouch:!!raw.crouch,tromb:raw.tromb?1:0,props};
  }
  function syncPeers(w,s){
    const game=G(),net=game.net;if(!s.online||!net)return;
    const slots=net.mass?game.ncLobbySlots():net.room.slots||[],mine=net.room.local;
    for(const [id] of s.peers)if(!slots.includes(id)||id===mine){s.peers.delete(id);game.renderers[0]?.anims?.delete(-100-id);}
    for(const slot of slots){if(slot===mine)continue;const profile=game.ncProfile(slot),snap=net.ncPoses?.[slot];if(!profile)continue;
      let p=s.peers.get(slot);if(!p||p.char!==profile.char){const f=w.addFighter({seat:slot,team:profile.school,char:profile.char,label:profile.name,name:profile.name,human:true});w.fighters.pop();f.id=-100-slot;f.x=wrapX(600+slot*66);p=f;p.netSeq=-1;p.targetX=p.x;p.targetY=0;s.peers.set(slot,p);game.renderers[0]?.anims?.delete(p.id);}
      p.team=p.uniform=p.school=profile.school;p.label=profile.name;
      if(snap&&snap.seq!==p.netSeq){const v=cleanPose(snap.pose,profile);if(v){const crossed=Math.abs(v.x-p.x)>SPAN*.65;if(crossed){p.x=v.x;p.y=v.y;}if(v.grounded&&!p.grounded&&!v.recess?.t&&!v.recess?.d)floorPulse(s,v.x,0,.35);if(!v.recess?.t&&!v.recess?.d){if(!v.grounded&&p.grounded)floorPulse(s,v.x,0,.16);if(v.state==='dash'&&p.state!=='dash')floorPulse(s,v.x,0,.18);if(v.state==='attack'&&(p.state!=='attack'||v.move!==p.move||v.sf<p.sf)&&v.grounded)floorPulse(s,v.x+v.face*16,0,.18);}p.netSeq=snap.seq;p.targetX=v.x;p.targetY=v.y;p.netProps=v.props;delete v.props;if(!s.recess&&slot===0&&!net.host)ghostSnap(s,v.slime,w.tick);delete v.slime;delete v.x;delete v.y;Object.assign(p,v);}}
      if(p.recess){const dest=p.recess.d,prior=p.drawDepth??dest;p.drawDepth=prior+Math.max(-1/18,Math.min(1/18,dest-prior));}
      const old=p.x;p.x+=(p.targetX-p.x)*.35;p.y+=(p.targetY-p.y)*.35;
      const r=game.renderers[0];if(r?.advanceMotion){const a=r.anim(p);r.advanceMotion(a,p,1/60,w,null,Math.abs(p.x-old));if(!p.recess?.t&&!p.recess?.d&&p.grounded&&Math.abs(p.vx)>1&&s.t%18===slot%18)floorPulse(s,p.x,0,.12);}
    }
    if(s.t%6===0)game.ncSendPose(packPose(game.local(),w));
  }

  // ------------------------------------------------------------------ slime bubble
  const SND_RATE={punch:1.07,kick:.9,sweep:.97,throw:.86};
  // One native attack contact (sim "strikeprop", already de-duplicated per attack by hitIds) = one count.
  function slimeCue(s,w,x,amp,cue,volume,rate){if(w.opt.recess)w.ev('recessSlime',{x,amp,cue,volume,rate,room:0});else{if(amp)ripple(s,x,0,amp);if(cue==='tap'&&FT.Audio.slimeImpact)FT.Audio.slimeImpact(volume*.6,rate);else if(cue)FT.Audio.interfaceSound?.(cue,volume,rate);}}
  function slimeHit(s,p,st,cx,cy,kind,tick,by,w){
    const im=FT.Slime.strike(st,p,cx,cy,kind,tick),n=FT.Slime.count(st,tick,by);
    slimeCue(s,w,p.x,0,'tap',.5+im.amount*1.4,(SND_RATE[kind]||1)*(1-im.amount*.22)+Math.min(.06,n*.004));
    return n;
  }
  function slimeLanding(s,x,st,c,tick,w){
    const amp=Math.min(1.25,.16+c.speed*.075);
    slimeCue(s,w,x,c.top?0:amp,c.speed>1.6?'tap':null,Math.min(.75,.18+c.speed*.045),.8-Math.min(.12,c.speed*.008));
    if(!c.top&&FT.Slime.groundContact(st,c.speed,tick)&&st.final>1)slimeCue(s,w,x,0,'off',.62,.9);
  }
  // Soft contact with the liquid destinations: both bodies dent, the bubble is deflected a little, nothing activates.
  function slimeSpheres(s,x,y,vx,vy,st,p){
    if(s.recess)return;
    // True 3D contact: the bubble is in the fighter's plane (z=0), each destination at its own depth with its
    // world radius, so only the near spheres can actually be touched (projected overlap is not contact).
    for(const t of roomTargets(s)){const q=orbAt(t,s,scratch[t.i]),o=s.orbs[t.i],k=pf(t.z),wx=600+(q.x-600)/k,wy=q.y/k,dx=x-wx,dy=y-wy,d2=Math.hypot(dx,dy)||1,d=Math.hypot(d2,t.z),R=q.r/k+18;
      if(d>=R){o.touch=false;continue;}if(o.touch)continue;o.touch=true;
      const ux=dx/d2,uy=dy/d2,rel=Math.max(0,-(vx*ux+vy*uy))*d2/d,force=clamp(.35+rel*.08,.35,1.2);
      denter(o,-ux,-uy,'throw',force);o.glow=Math.max(o.glow,.35);
      FT.Slime.impact(st,Math.atan2(-uy,-ux),Math.min(.3,.06+rel*.02),.9,0);
      if(p&&rel>0){p.vx+=ux*rel*.45;p.vy+=uy*rel*.45;}
      FT.Audio.slimeImpact?.(.15+force*.25,.9);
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
      for(const e of w.events)if(e.t==='strikeprop'&&e.id===p.id){const hitter=e.by?w.fighter(e.by):f,kind=hitter?familyOf(hitter):'punch';
        if(!e.frozen)slimeLaunch(p,hitter,e);
        slimeHit(s,p,st,e.x,e.y,kind,tick,hitter?.seat??(s.online?game.net?.room?.local:0),w);
        // An attack spent on the bubble in flight is play, not navigation: it cannot also activate a destination.
        // A bubble resting on the floor never blocks a strike at the sphere above it.
        if(!s.recess&&f&&!s.pending&&(st.airTicks>0||st.restTicks===0))s.lastSerial=f.atkSerial;}
      // Strikes relayed by guests (host only): validated, rate-limited, and given the same native-like impulse.
      for(const m of s.slimeIn.splice(0)){const peer=s.peers.get(m.slot);if(!peer||Math.abs(peer.x-p.x)>140||Math.abs(peer.y-p.y)>140)continue;
        const lvl=clamp(m.lvl|0,1,3),face=m.face===-1?-1:1,rise=!!m.rise,kind=['punch','kick','sweep'].includes(m.kind)?m.kind:'punch';
        p.vx=face*(rise?1.6:3+2.6*lvl);p.vy=rise?-(8+2.2*lvl):-(5+1.2*lvl);p.grounded=false;p.ground=null;p.rest0=0;
        slimeHit(s,p,st,p.x-face*16,p.y-18+(rise?14:0),kind,tick,m.slot,w);}
      // Stopped time freezes the body's shape too; strikes made meanwhile wait in its mode velocities.
      if(p.frozen)continue;
      if(!p.grounded&&!p.carrier){p.vy-=.22;p.vx*=.978;}   // buoyant gel: net gravity .38, air drag
      const c=FT.Slime.step(st,p,tick);
      if(c)slimeLanding(s,p.x,st,c,tick,w);
      else if(p.grounded&&!p.carrier&&FT.Slime.groundContact(st,0,tick)&&st.final>1)slimeCue(s,w,p.x,0,'off',.62,.9);
      // rolling across the floor is genuine contact too
      if(p.grounded&&Math.abs(p.vx)>1.4){st.roll=(st.roll||0)+Math.abs(p.vx);if(st.roll>42){st.roll=0;slimeCue(s,w,p.x,.07+Math.min(.12,Math.abs(p.vx)*.012));}}
      slimeSpheres(s,p.x,p.y-p.h/2,p.vx,p.vy,st,p);
    }
    if(!s.recess&&s.ghost)stepGhost(w,s,f);
  }
  // Guests: the host's bubble, extrapolated between relayed snapshots and corrected smoothly.
  function stepGhost(w,s,f){
    const gh=s.ghost,st=gh.st,tick=w.tick,game=G();
    if(gh.carrier){gh.x+=(gh.tx-gh.x)*.4;gh.y+=(gh.ty-gh.y)*.4;}
    else{gh.vy=gh.grounded?0:Math.min(16,gh.vy+.38);gh.vx*=gh.grounded?.9:.978;gh.x+=gh.vx+gh.ex*.25;gh.y=Math.min(0,gh.y+gh.vy+gh.ey*.25);gh.ex*=.75;gh.ey*=.75;if(gh.y>=0&&gh.vy>0){gh.vy=0;}}
    gh.x=boundX(gh.x);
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
        FT.Audio.slimeImpact?.(.3+im.amount*.8,SND_RATE[kind]||1);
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
  function remoteSlime(slot,m){const s=current()&&G().hub;if(s?.recess||!s?.online||!G().net?.host||!Number.isInteger(slot))return false;
    const t=s.t;s.slimeAt||={};if(t-(s.slimeAt[slot]??-1e9)<8)return false;s.slimeAt[slot]=t;
    if(s.slimeIn.length<8)s.slimeIn.push({slot,face:m?.face,lvl:m?.lvl,rise:m?.rise,kind:m?.kind});return true;}
  function afterStep(w){const game=G(),s=game.hub,f=game.local();if(!f)return;s.t++;
    if(s.gateway&&!s.connecting&&!s.massPollBusy&&g.FTNet?.findGathering&&Date.now()>=(s.massPollAt||0)){s.massPollBusy=true;s.massPollAt=Date.now()+15000;const lan=s.lan;FTNet.findGathering(lan).then(v=>{if(game.hub===s&&s.lan===lan)s.massCount=v?.count??0;},()=>{if(game.hub===s&&s.lan===lan)s.massCount=null;}).finally(()=>s.massPollBusy=false);}
    if(s.online&&game.net?.mass&&!game.net.host&&game.net.activeSlots?.size&&!s.soloWaiting){s.soloWaiting=true;const r=s.recess;if(r){r.world.fighters=[];r.world.props=[];r.world.stickyPairs=[];r.world.cushions=[];r.world.nets=[];r.world.stops=[];r.world.resumeRooms={};r.world.addProp('slime',toPlay(SLIME_HOME),0,{grounded:true});r.target=r.depth=0;r.exitPending=false;}}
    if(f.grounded&&!s.grounded&&s.t>2)s.land={x:f.x,t:s.t};s.grounded=f.grounded;
    f.hp=FT.fighters[f.char].hp;
    if(f.state==='ko'||f.state==='dead'){f.state=f.grounded?'stand':'air';f.sf=0;f.respawn=0;f.hs=0;f.hitstop=0;}
    if(s.recess)FT.Recess.tick(s,f);
    const away=s.recess&&(s.recess.depth||s.recess.target||s.recess.exitPending);
    if(!away){if(s.wasAway){f.x=edgeClamp(f.x,portalBounds(s,w));}else cycleGalleryEdge(w,s,f);}s.wasAway=!!away;containProps(w,s);syncPeers(w,s);
    if(f.y>60||!Number.isFinite(f.x)||!Number.isFinite(f.y)){Object.assign(f,{x:600,y:0,vx:0,vy:0,state:'stand',sf:0,grounded:true,room:0});}
    // The room listens to the fighter's real simulation events.
    for(const e of w.events){if(e.id!==f.id)continue;
      if(away)continue;
      if(e.t==='land')floorPulse(s,e.x,0,.38+Math.min(.52,(e.power||0)*.045));
      else if(e.t==='jump'||e.t==='jump2')floorPulse(s,e.x,0,e.t==='jump'?.16:.09);
      else if(e.t==='dash')floorPulse(s,e.x,0,.13);
      else if(e.t==='swing'&&f.grounded)floorPulse(s,f.x+f.face*16,0,.07+.035*(e.lvl||1));
    }
    stepOrbs(s,away?null:f);
    if(!s.recess&&FT.Slime)stepSlime(w,s,f);
    if(s.pending){if(s.t-s.hitTick>=(s.online&&s.pending==='start'&&game.net?.host?30:16)){const id=s.pending;s.pending=null;s.hitTick=s.t;game.paused=true;setTimeout(()=>{if(game.hub===s){activate(id);}},0);}return;}
    if(away||game.paused)return;
    if(!s.recess&&s.online&&f.atkSerial!==s.sparSerial){const boxes=FT.Fighter.activeBoxes(f);for(const [slot,p] of s.peers){if(boxes.some(b=>b.r.x1>=p.x-p.w/2&&b.r.x0<=p.x+p.w/2&&b.r.y1>=p.y-p.h&&b.r.y0<=p.y)){s.sparSerial=f.atkSerial;game.ncSpar(slot);ripple(s,p.x,0,.55);break;}}}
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
  function waveHeight(s,x,z,waves=s.waves){let h=0;for(const w of waves){if(!(w.amp>0))continue;const lam=20+36*Math.min(w.amp,1.6),r=Math.hypot(x-w.x,z-w.z)+.001,q=(r-w.age*380)/lam;if(Math.abs(q)>3)continue;h+=w.amp*Math.sin(6.2831853*q)*Math.exp(-1.7*q*q)*Math.exp(-w.age*.42)/(1+r/(6*lam));}return h;}
  // The fighter is drawn once, at full resolution, into its own layer: shown crisp on the 2D canvas and
  // handed (downsampled) to the environment for its rippling floor reflection.
  // One viewport fit for all layers. Leave room for the highest legal jump and
  // a dedicated foreground button band. Extreme ultrawide displays use side gutters.
  function fighterRect(f,S,cx,oy){return {x:Math.floor(cx+(f.x-110-600)*S),y:Math.floor(oy+(f.y-160)*S),w:Math.ceil(220*S)+2,h:Math.ceil(216*S)+2};}
  function cameraFrame(W,H,f,depth=0){
    const margin=Math.min(W/1280,H/720)*10;
    const S=Math.min(W/SPAN,H/720),back=Math.max(H*.53,490*S+margin);
    const baseY=Math.max(H*.76,back+150*S),baseH=(back-.35*baseY)/.65;
    // Lower eye level in the gallery: the horizon descends, showing more of the
    // dome and less floor. The playground returns to the higher view. The only
    // moving camera parameter is vertical framing; the physical scale is fixed.
    const gallery=1-clamp(depth,0,1),oy=Math.min(H-margin-34*S,baseY+H*.055*gallery);
    const orbTop=Math.max(...targets.map(t=>t.r-t.y));
    const hy=Math.min(baseH+H*.095*gallery,oy-(orbTop+10)*S/.65);
    return {S,hy,oy,cx:W/2,center:CENTER,left:W/2-SPAN*S/2,right:W/2+SPAN*S/2};
  }
  function fighterLayer(f,w,r,anim,S,cx,oy){
    const {x:x0,y:y0,w:cw,h:ch}=fighterRect(f,S,cx,oy);
    if(!charCv){charCv=g.document.createElement('canvas');refCv=g.document.createElement('canvas');refCv.width=refCv.height=160;refCx=refCv.getContext('2d');}
    if(charCv.width!==cw||charCv.height!==ch){charCv.width=cw;charCv.height=ch;charCx=null;}
    const k=charCx||(charCx=charCv.getContext('2d'));k.setTransform(1,0,0,1,0,0);k.clearRect(0,0,cw,ch);k.setTransform(S,0,0,S,cx-600*S-x0,oy-y0);
    const info=FT.drawFighter(k,f,{anim,world:w,t:w.tick/60,hairState:anim.hairState,clothState:anim.clothState,hairTime:w.tick/60,hairFrozen:G().paused,uniform:f.uniform,seat:f.seat,hasTromb:!f.tromb,volume:true,spatialCloth:true,spatialHair:true,spriteArt:FT.CanarySpatial?.mask(r.settings)||0});
    // Native motion snapshots and projected stride are sampled from the actual cel.
    const renderer=w.opt.recess?G().hub.recess.fx:r;
    if(renderer&&info){const ticks=anim.visualTicks||0,dt=Math.max(0,(ticks-(anim.ncPaintTicks??ticks-1))/60);anim.ncPaintTicks=ticks;
      renderer.speedEcho(f,anim,info,dt,{motionSynced:true,hairFrozen:!!G().paused});
      if(f.char==='dummy')renderer.captureStride(f,anim,info,w);
      if(f.state==='taunt')renderer.menaceLettering(k,f);
    }
    refCx.clearRect(0,0,160,160);refCx.drawImage(charCv,0,0,cw,ch,0,0,160,160);
    const cr=view.charRect;cr.x=x0;cr.y=y0;cr.w=cw;cr.h=ch;
  }
  // Canvas 2D fallback (no WebGL, lost context, or ?ncgl=0): the same room, layout and hit geometry, flat-lit.
  // The bubble's shader description: live outline modes, seam copy, contact geometry and its number.
  const makeBubble=()=>({on:0,x:0,y:0,r:1,copyDx:0,copyOn:0,floorY:0,height:0,m:new Float32Array(12),energy:0,numA:0,ended:0,pulse:0,canvas:null,key:''});
  const primary=makeBubble(),twin=makeBubble();
  function bubbleView(w,s,X,Y,S,oy,hy,p=slimeProp(w),bub=primary,project=null){
    const gh=s.ghost,src=p||gh;bub.on=0;if(!src||!FT.Slime)return bub;
    const st=p?slimeState(s,p.id):gh.st,cx=src.x,cy=src.y-18,tick=w.opt.recess?Math.max(w.tick,s.recess.displayTick||0):w.tick;
    bub.x=X(cx);bub.y=Y(cy);bub.r=18*S;bub.floorY=oy;bub.height=Math.max(0,-src.y)/18;
    bub.on=1;bub.copyOn=0;bub.copyDx=0;
    if(project){const pr=project(cx);bub.x=pr.x;bub.y=pr.fy+cy*pr.scale;bub.r=18*pr.scale;bub.floorY=pr.fy;bub.on=pr.visible?1:0;bub.copyOn=0;bub.copyDx=0;}
    for(let i=0;i<5;i++){bub.m[i*2]=st.a[i];bub.m[i*2+1]=st.b[i];}bub.m[10]=st.a0;bub.m[11]=st.spin;
    const d=FT.Slime.display(st,tick);bub.energy=Math.min(1.5,st.energy);bub.numA=d.alpha;bub.ended=d.ended;bub.pulse=d.pulse;
    const key=[d.text,d.prev,d.mix.toFixed(2)].join('|');
    if(!bub.canvas||bub.key!==key){const cv=FT.Slime.numberCanvas(d);if(cv){bub.canvas||=g.document.createElement('canvas');if(bub.canvas.width!==cv.width||bub.canvas.height!==cv.height){bub.canvas.width=cv.width;bub.canvas.height=cv.height;}const ctx=bub.canvas.getContext('2d');ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(cv,0,0);}bub.key=key;}s.bubbleView=true;return bub;
  }
  // Same projected crest profile as the WebGL floor. Unlike the fine physical
  // wave, it has a minimum readable width and is not extinguished by distance fog.
  function rippleCrest(w,cam){
    if(!(w.amp>0&&w.age>=0&&w.age<8))return null;
    const k=(cam.F||FOCAL)/((cam.F||FOCAL)+w.z),S=cam.S;
    return {x:cam.cx+(w.x-600)*S*k,y:cam.hy+(cam.oy-cam.hy)*k,
      radius:Math.max(.1,w.age*260*S),width:Math.max(1.5,S*(5+Math.min(w.amp,1.6)*3)),
      alpha:Math.min(.70,.18+w.amp*.58)*Math.exp(-w.age*.65)};
  }
  // Wave age and wavelength are constant during one grid pass. Compute them once,
  // retaining the exact original packet equation and operation order at each vertex.
  function prepareGridWaves(waves){return waves.map(w=>({x:w.x,z:w.z,amp:w.amp,lam:20+36*Math.min(w.amp,1.6),travel:w.age*380,decay:Math.exp(-w.age*.42)}));}
  function gridWaveHeight(waves,x,z){let h=0;for(const w of waves){const r=Math.hypot(x-w.x,z-w.z)+.001,q=(r-w.travel)/w.lam;if(Math.abs(q)>3)continue;h+=w.amp*Math.sin(6.2831853*q)*Math.exp(-1.7*q*q)*w.decay/(1+r/(6*w.lam));}return h;}
  function gridVertex(cam,waves,x,z,prepared=null){
    const k=(cam.F||FOCAL)/((cam.F||FOCAL)+z),height=prepared?gridWaveHeight(prepared,x,z):waveHeight(null,x,z,waves),y=cam.hy+(cam.oy-cam.hy)*k;
    return {x:cam.cx+(x-600)*cam.S*k,y:y-height*10*cam.S*k,energy:Math.min(1,Math.abs(height)*2.5)};
  }
  function drawReactiveGrid(c,W,H,cam,waves){
    c.save();c.beginPath();c.rect(0,cam.hy,W,H-cam.hy);c.clip();
    const live=waves.filter(w=>w.amp>0&&w.age>=0&&w.age<8),prepared=prepareGridWaves(live),base=[[],[],[],[]],bright=[[],[],[],[]];
    const segments=points=>{for(let j=1;j<points.length;j++){
      const a=points[j-1],b=points[j];if(Math.max(a.x,b.x)<-2||Math.min(a.x,b.x)>W+2||Math.max(a.y,b.y)<cam.hy||Math.min(a.y,b.y)>H+2)continue;
      const k=Math.max(0,Math.min(1,((a.y+b.y)*.5-cam.hy)/(cam.oy-cam.hy))),fog=Math.min(3,Math.floor(k*5));base[fog].push([a,b]);
      const e=Math.max(a.energy,b.energy);if(e>.018)bright[Math.min(3,Math.floor(e*4))].push([a,b]);}};
    const F=cam.F||FOCAL,kAt=z=>F/(F+z),z0=Math.max(-280,-F*.85),z1=2800,step=56;
    const half=Math.min(4200,Math.ceil((W/2/cam.S)/kAt(z1)/step)*step);
    const xStep=Math.max(step,Math.ceil(half/1800)*step),sample=live.length?7:56;
    for(let x=600-half;x<=600+half;x+=xStep){const points=[];for(let z=z0;z<=z1;z+=sample){const k=kAt(z),px=cam.cx+(x-600)*cam.S*k;if(px< -4||px>W+4)continue;points.push(gridVertex(cam,live,x,z,prepared));}segments(points);}
    for(let z=z0;z<=z1;z+=step){const k=kAt(z),range=Math.min(half,W/(2*cam.S*k)+56),points=[];for(let x=600-Math.ceil(range/sample)*sample;x<=600+range+sample;x+=sample)points.push(gridVertex(cam,live,x,z,prepared));segments(points);}
    c.lineJoin='round';c.lineCap='round';
    const paint=(list,alpha,width)=>{if(!list.length)return;c.strokeStyle=`rgba(219,201,250,${alpha})`;c.lineWidth=width;c.beginPath();for(const [a,b] of list){c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);}c.stroke();};
    base.forEach((v,i)=>paint(v,[.015,.06,.10,.15][i],Math.max(.6,cam.S*.85)));
    bright.forEach((v,i)=>{paint(v,[.045,.08,.13,.20][i],Math.max(2,cam.S*3));paint(v,[.13,.24,.39,.53][i],Math.max(.85,cam.S*1.4));});c.restore();
  }
  function drawLite(c,W,H,cam,s,X,Y,T,mapped=s.waves,orbViews=null,behindOrbs=null){
    const {hy,oy,S}=cam;
    const profile=studies[s.study]||studies[0],i=s.study||0, a=profile.sky;
    if(i===3){
      // Exact pre-Spatial-Studies fallback palette; retain current floor geometry.
      let gr=c.createLinearGradient(0,0,0,hy);gr.addColorStop(0,'#04040b');gr.addColorStop(1,'#1c1236');c.fillStyle=gr;c.fillRect(0,0,W,hy);
      gr=c.createLinearGradient(0,hy,0,H);gr.addColorStop(0,'#1a1030');gr.addColorStop(1,'#05040c');c.fillStyle=gr;c.fillRect(0,hy,W,H-hy);
      gr=c.createRadialGradient(cam.cx,hy,0,cam.cx,hy,W*.65);gr.addColorStop(0,'rgba(178,92,170,'+(.34+.025*cam.light)+')');gr.addColorStop(.45,'rgba(110,60,150,.12)');gr.addColorStop(1,'rgba(60,30,110,0)');c.fillStyle=gr;c.fillRect(0,0,W,H);
    }else{
    // Broad architectural light, not an outline of a room or a new collision wall.
    let gr=c.createLinearGradient(0,0,0,hy);gr.addColorStop(0,a[0]);gr.addColorStop(.60,a[1]);gr.addColorStop(1,a[2]);c.fillStyle=gr;c.fillRect(0,0,W,hy);
    c.save();c.beginPath();c.rect(0,0,W,hy);c.clip();
    const domeX=W*.5,domeY=hy*(i===1?1.35:1.02),rx=W*(i===1?.90:.58),ry=hy*(i===1?1.38:.83);
    c.translate(domeX,domeY);c.scale(rx,ry);
    const shell=c.createRadialGradient(0,0,.48,0,0,1.16);shell.addColorStop(0,'rgba(220,217,236,0)');shell.addColorStop(.70,'rgba(210,215,233,.025)');shell.addColorStop(.88,`rgba(222,220,239,${.23*profile.arch})`);shell.addColorStop(.98,`rgba(18,20,36,${.17*profile.arch})`);shell.addColorStop(1,`rgba(12,14,24,${.29*profile.arch})`);c.fillStyle=shell;c.fillRect(-2,-2,4,4);
    if(i===0){
      // Architectural light falls across the shell itself; a soft, finite edge defines the enclosure.
      const boundary=c.createRadialGradient(0,0,.76,0,0,1.02);boundary.addColorStop(0,'rgba(204,180,210,0)');boundary.addColorStop(.62,'rgba(204,180,210,.035)');boundary.addColorStop(.79,'rgba(235,213,225,.19)');boundary.addColorStop(.86,'rgba(235,213,225,.25)');boundary.addColorStop(.95,'rgba(125,113,145,.09)');boundary.addColorStop(1,'rgba(125,113,145,0)');c.fillStyle=boundary;c.fillRect(-2,-2,4,4);
      const light=c.createRadialGradient(-.40,-.50,0,-.40,-.50,1.13);light.addColorStop(0,'rgba(239,208,190,.15)');light.addColorStop(.55,'rgba(228,201,203,.055)');light.addColorStop(1,'rgba(228,201,203,0)');c.fillStyle=light;c.fillRect(-2,-2,4,4);
    }c.restore();
    gr=c.createLinearGradient(0,hy,0,H);gr.addColorStop(0,a[2]);gr.addColorStop(i===2?.30:i===0?.16:.10,profile.floor[0]);gr.addColorStop(1,profile.floor[1]);c.fillStyle=gr;c.fillRect(0,hy,W,H-hy);
    gr=c.createRadialGradient(W*.52,hy,0,W*.52,hy,Math.max(W,H)*.64);gr.addColorStop(0,`rgba(230,215,242,${(i===0?.075:.12)+.025*cam.light})`);gr.addColorStop(1,'rgba(230,215,242,0)');c.fillStyle=gr;c.fillRect(0,0,W,H);
    c.save();c.beginPath();c.rect(0,hy,W,H-hy);c.clip();c.translate(W*.5,hy+(oy-hy)*.55);c.scale(W*.64,Math.max(1,(H-hy)*.56));
    const surface=c.createRadialGradient(0,0,0,0,0,1);surface.addColorStop(0,i===2?'rgba(183,222,224,.13)':'rgba(208,190,231,.10)');surface.addColorStop(1,'rgba(200,200,220,0)');c.fillStyle=surface;c.fillRect(-1,-1,2,2);c.restore();
    }
    // The floor is a real grid in the common ground coordinate system. Sample
    // its displaced vertices; impacts brighten the cells they actually cross.
    drawReactiveGrid(c,W,H,cam,mapped);
    if(behindOrbs)behindOrbs();
    for(const [j,t] of depthTargets(s).entries()){const p=orbAt(t,s,scratch[t.i]),o=s.orbs[t.i],v=orbViews?.[j],x=v?.sx??X(p.x),y=v?.sy??Y(p.y),R=v?.r??p.r*S,fy=v?.fy??hy+(oy-hy)*pf(t.z),gl=Math.min(1,o.glow+o.mag*.2);
      const pool=c.createRadialGradient(x,fy,0,x,fy,R*1.8);pool.addColorStop(0,t.a+(gl>.5?'30':'10'));pool.addColorStop(1,t.a+'00');c.fillStyle=pool;c.beginPath();c.ellipse(x,fy,R*1.8,R*.45,0,0,Math.PI*2);c.fill();
      for(const m of [-1,1]){const cy=m>0?y:2*fy-y;c.globalAlpha=m>0?1:.1;const sp=c.createRadialGradient(x-R*.3,cy-R*.35*m,R*.1,x,cy,R);sp.addColorStop(0,gl>.5?'#ffffff':t.a);sp.addColorStop(.55,t.a);sp.addColorStop(1,t.b);c.fillStyle=sp;c.beginPath();c.ellipse(x,cy,R*(1-o.sq*.5),R*(1+o.sq*.3),0,0,Math.PI*2);c.fill();}
      c.globalAlpha=1;}
    if(s.land){const a=s.t-s.land.t;if(a<30){c.strokeStyle='rgba(212,220,255,'+(.46*(1-a/32))+')';c.lineWidth=.9*S;c.beginPath();c.ellipse(X(s.land.x),cam.menuFloor,(8+a*4)*S,(1.5+a*.3)*S,0,0,Math.PI*2);c.stroke();}}
  }
  function roomLight(s,time,calm){
    const light=s.light||(s.light={value:0,music:0,last:time,next:0});
    if(time>=light.next){
      const rows=FT.Audio.musicSnapshot?.()||[];
      light.music=FT.MusicCredits?.combined(rows,'noncannon-clair-de-lune')?.energy||0;
      light.next=time+.25;
    }
    const dt=Math.min(.3,Math.max(0,time-light.last));light.last=time;
    const activity=s.waves.reduce((v,w)=>Math.max(v,w.amp*Math.exp(-Math.max(0,time-w.t0)*.75)),0);
    const target=calm?0:Math.min(1,light.music*.8+activity*.22);
    light.value+=(target-light.value)*(1-Math.exp(-dt*.42));
    return light.value;
  }
  function draw(w,r){
    const cv=r.cv,c=r.ctx,W=cv.width,H=cv.height,game=G(),s=game.hub,T=now(),rec=s.recess,play=rec?.world,menu=game.local();
    const active=rec&&FT.Recess.actor(rec), f=active||menu, fw=active?play:w;
    const eased=d=>d*d*(3-2*d), depth=eased(rec?.depth||0);
    const experimental=!!s.virtualCamera,frame=experimental?virtualCameraFrame(W,H,depth):cameraFrame(W,H,f,depth);
    const {S,hy,oy,cx}=frame,cam=view.cam;
    const ccamera=s.travelCamera||(s.travelCamera={x:NaN,t:T});
    const camX=advanceCamera(ccamera,menu?.x??600,active?.x,depth,Math.min(.1,Math.max(1/120,T-ccamera.t)));ccamera.t=T;
    const menuPr=x=>experimental?virtualPlane(frame,x,0):sceneProjection(x,0,depth,camX,S,cx,oy,hy), playPr=x=>experimental?virtualPlane(frame,x,1):sceneProjection(x,1,depth,camX,S,cx,oy,hy);
    const mix=(a,b,d)=>a+(b-a)*d;
    function actorPr(p,layer,d){if(experimental)return virtualPlane(frame,p.x,d);const mx=layer?toMenu(p.x):p.x,px=layer?p.x:toPlay(p.x),a=menuPr(mx),b=playPr(px);return {x:mix(a.x,b.x,d),fy:mix(a.fy,b.fy,d),scale:mix(a.scale,b.scale,d),far:mix(a.far,b.far,d),visible:a.visible||b.visible};}
    const localPr=f?actorPr(f,active?1:0,depth):menuPr(600);
    const X=x=>menuPr(x).x,Y=y=>oy+y*S;
    cam.worldX=camX;cam.menuFloor=menuPr(camX).fy;cam.cx=cx;cam.oy=oy;cam.hy=hy;cam.S=S;cam.F=frame.F||FOCAL;
    const rv=r.view||(r.view={});rv.x=camX-cx/localPr.scale;rv.y=-localPr.fy/localPr.scale;rv.w=W/localPr.scale;rv.h=H/localPr.scale;r.scale=localPr.scale;r.cam.x=rv.x;r.cam.y=rv.y;r.cam.room=0;r.cam.init=true;
    let anim=null;
    if(f){anim=(active&&rec.fx||r).anim(f);if(FT.HairPhysics&&!anim.hairState)anim.hairState=FT.HairPhysics.create();if(FT.UniformCloth&&!anim.clothState)anim.clothState=FT.UniformCloth.create();
      const n=anim.stepCount|0;if(!active&&s.steps!==null&&n!==s.steps&&f.grounded&&s.stepActor===f.id)floorPulse(s,f.x,0,.19);s.steps=n;s.stepActor=f.id;}
    // Map the physical source to exactly the same screen-space floor point as its actor.
    const mapped=s.projectedWaves||(s.projectedWaves=s.waves.map(()=>({})));for(let i=0;i<s.waves.length;i++){
      const v=s.waves[i];v.age=T-v.t0;if(v.age>8)v.amp=0;const o=mapped[i];Object.assign(o,v);
      if(v.amp>0){if(experimental){o.x=v.ring?v.ring.x:600+(v.x-600)*pf(v.z);o.z=v.ring?v.ring.d*BACK_Z:0;continue;}let pr,fy;
        if(v.ring){pr=v.ring.d>0?playPr(v.ring.x):menuPr(v.ring.x);fy=pr.fy;}
        else{const x=600+(v.x-600)*pf(v.z);pr=menuPr(x);fy=experimental?pr.fy:hy+(pr.fy-hy)*pf(v.z);}
        Object.assign(o,screenFloorPoint(pr.x,fy,cx,oy,hy,S,cam.F));
      }
    }
    // Keep the original native cel and its reflection texture in exact agreement.
    if(f)fighterLayer(FT.Recess?.walkingPose(f,fw,rec?.depth,rec?.target)||f,fw,r,anim,localPr.scale,localPr.x-(f.x-600)*localPr.scale,localPr.fy);
    const GL=FT.NonCannonGL;let gl=false;
    const row=depthTargets(s),palette=s.gateway?gatewayCols:cols;
    for(let j=0;j<row.length;j++){
      const t=row[j],p=orbAt(t,s,scratch[t.i]),o=s.orbs[t.i],v=view.orbs[j],sq=clamp(o.sq,-.3,.35),pr=menuPr(p.x),fy=hy+(pr.fy-hy)*pf(t.z),q=screenFloorPoint(pr.x,fy,cx,oy,hy,S,cam.F),bob=clamp(waveHeight(s,q.x,q.z,mapped),-2.5,2.5);
      const sy=pr.fy+p.y*pr.scale,rad=p.r*pr.scale,floorY=experimental?pr.fy:Math.max(fy,sy+rad*(1+Math.max(0,sq)*.6)+2*S);
      Object.assign(q,screenFloorPoint(pr.x,floorY,cx,oy,hy,S,cam.F));
      Object.assign(v,{sx:pr.x,sy,r:rad,far:pr.far,labelHalf:Math.max(rad,t.upper.length*3.3*S*(1-.35*depth)),labelHeight:30*S*(1-.3*depth),z:q.z,sqx:1-sq,sqy:1+sq*.6,glow:clamp(o.glow*.95+o.mag*.16,0,1.2),wob:clamp(o.wob+bob*.01,-.12,.12),wx:q.x,fy:floorY,id:t.i,ca:palette[t.i][0],cb:palette[t.i][1],kx:o.kx,ky:o.ky,dent:o.dent,sharp:o.sharp});
    }
    for(let j=0;j<row.length;j++){const v=view.orbs[j];if(depth){const q=screenFloorPoint(v.sx,v.fy,cx,oy,hy,S,cam.F);v.wx=q.x;v.z=q.z;}}
    const orbDisplay=new Map(row.map((t,j)=>[t.i,view.orbs[j]]));
    for(let j=row.length;j<view.orbs.length;j++)Object.assign(view.orbs[j],{sx:-100000,sy:-100000,r:1,z:0,sqx:1,sqy:1,glow:0,wob:0,wx:-100000,fy:-100000,id:j,ca:[0,0,0],cb:[0,0,0],dent:0});
    cam.light=roomLight(s,T,s.calm||game.settings.reduceMotion);
    if(GL&&!s.lite){
      view.W=W;view.H=H;view.time=T%3600;view.motion=s.calm?.35:1;view.waves=mapped;
      view.light=cam.light;view.study=s.study??3;
      view.parallax=0;view.cameraX=600; // shader-local optical coordinate, not a world camera
      const sh=view.shock,age=T-s.shock.t0,sp=menuPr(s.shock.x);sh.x=sp.x;sh.y=sp.fy+s.shock.y*sp.scale;sh.age=age;sh.amp=age<1.4?s.shock.amp*(s.calm?.4:1):0;
      const fl=s.flood,fd=view.flood;let fa=0;
      if(fl){if(fl.remote&&!fl.done&&T-fl.t0>.65){fl.done=true;fl.t0=T;}const a=T-fl.t0,p=orbAt(fl.t,s,scratch[fl.t.i]);fa=fl.done?Math.max(0,.24*(1-a/.8)):Math.min(1,a/.27)*.24;if(fl.done&&fa<=0)s.flood=null;const col=palette[fl.t.i][0];fd[0]=col[0]*.42;fd[1]=col[1]*.38;fd[2]=col[2]*.52;const pr=menuPr(p.x);view.floodAt[0]=pr.x;view.floodAt[1]=pr.fy+p.y*pr.scale;view.floodAt[2]=(fl.done?1:Math.min(1,a/.27))*W*.35;}
      fd[3]=fa;
      view.fighter.x=f?localPr.x:0;view.fighter.y=localPr.fy;view.fighter.on=f?clamp(1+f.y/140,0,1):0;view.fighter.scale=localPr.scale/S;
      view.charCanvas=f?refCv:null;
      view.ballBack=!!play;
      const first=slimeProp(play||w),copy=play?.props.find(p=>p.kind==='slime'&&!p.dead&&p!==first);
      view.bub=play?bubbleView(play,s,X,Y,S,oy,hy,first,primary,playPr):bubbleView(w,s,X,Y,S,oy,hy,first,primary,menuPr);
      view.twin=copy?bubbleView(play,s,X,Y,S,oy,hy,copy,twin,playPr):null;
      s.glSlimeIds=[first?.id,copy?.id];view.idle=!!game.paused&&!s.online&&!s.flood&&!mapped.some(x=>x.amp>0);
      gl=GL.frame(view);if(!gl&&!GL.available())s.lite=true;
    }
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
    s.glBubble=gl;
    const withPr=(p,pr,fn)=>{if(!pr.visible)return;c.save();c.translate(pr.x-p.x*pr.scale,pr.fy);c.scale(pr.scale,pr.scale);fn(p);c.restore();};
    const renderProp=(p,project,world)=>{const pr=project(p.x);withPr(p,pr,o=>{
      if(o.kind==='slime'&&!drawsSlime(o))FT.Slime.draw2d(c,o,slimeState(s,o.id),Math.max(world.tick,rec?.displayTick||0));else r.drawPropPx(c,o);
      if(o.kind==='slime'&&o.note&&!o.note.recall)FT.Janny.paper(c,o.x+6,o.y-29,7,o.note.slot);
    });};
    // The fallback renders all playground slime bodies beneath the gallery orbs.
    // In WebGL the first two are composited in the shader. Any extra Canvas2D
    // bodies and paper markers must not paint over the opaque orb cores either.
    function backgroundSlimes(){
      if(!play)return;
      for(const p of play.props)if(!p.dead&&p.kind==='slime')renderProp(p,playPr,play);
    }
    if(gl){
      c.clearRect(0,0,W,H);
      if(play&&play.props.some(p=>!p.dead&&p.kind==='slime'&&(!drawsSlime(p)||(p.note&&!p.note.recall)))){c.save();
        // Intersect inverse silhouettes separately so overlapping orb masks never cancel.
        for(let j=0;j<row.length;j++){const v=view.orbs[j];c.beginPath();c.rect(0,0,W,H);
          c.ellipse(v.sx,v.sy,Math.max(0,v.r*v.sqx*.94),Math.max(0,v.r*v.sqy*.94),0,0,Math.PI*2);c.clip('evenodd');}
        backgroundSlimes();c.restore();}
    }else{GL?.hide();drawLite(c,W,H,cam,s,X,Y,T,mapped,view.orbs,backgroundSlimes);}
    function props(world,project){if(!world)return;for(const p of world.props)if(!p.dead&&!(world===play&&p.kind==='slime'))renderProp(p,project,world);
      for(const p of world.cushions)withPr(p,project(p.x),o=>r.drawCushion(c,o));
      for(const n of world.nets){const x=(n.x0+n.x1)/2;withPr({x},project(x),()=>{r.drawNets(c,{...world,nets:[n]},()=>true);if(n.note&&!n.note.recall)FT.Janny.paper(c,n.x1-13,n.y0+5,7,n.note.slot);});}
    }
    
    if(!rec&&s.ghost&&!gl&&FT.Slime){const gh=s.ghost;withPr(gh,menuPr(gh.x),o=>FT.Slime.draw2d(c,o,gh.st,w.tick));}
    const entries=[];
    if(s.online)for(const [id,peer] of s.peers){const a=play?.fighters.find(p=>p.seat===id),d=eased(peer.drawDepth??peer.recess?.d??0),p=a||peer,world=a?play:w;
      const pr=experimental?actorPr(p,a?1:0,d):world===w?menuPr(p.x):actorPr(p,1,d);
      entries.push({p,world,d,id,peer,pr});}
    if(f)entries.push({p:f,world:fw,d:depth,local:true,pr:localPr});
    entries.sort((a,b)=>a.pr.fy-b.pr.fy||a.pr.x-b.pr.x);
    props(play,playPr);
    let drewGalleryProps=false;
    for(const entry of entries){
      const {p,world,d,local,peer,id,pr}=entry;
      if(!drewGalleryProps&&d<.05){props(w,menuPr);drewGalleryProps=true;}
      if(!pr.visible)continue;
      if(local){const cr=view.charRect;if(!gl){c.save();c.globalAlpha=.13;c.translate(0,pr.fy*1.65);c.scale(1,-.65);c.drawImage(charCv,cr.x,cr.y);c.restore();}c.save();c.globalAlpha=1;c.drawImage(charCv,cr.x,cr.y);c.restore();}
      else{
        if(world===w)for(const obj of peer.netProps||[])renderProp(obj,menuPr,w);
        const a=(world===play&&rec?.fx||r).anim(p);if(FT.HairPhysics&&!a.hairState)a.hairState=FT.HairPhysics.create();if(FT.UniformCloth&&!a.clothState)a.clothState=FT.UniformCloth.create();
        const cel=peer.recessCel||(peer.recessCel=g.document.createElement('canvas'));if(cel.width!==220){cel.width=220;cel.height=216;}
        const cc=cel.getContext('2d');cc.setTransform(1,0,0,1,0,0);cc.clearRect(0,0,220,216);cc.translate(110-p.x,160-p.y);
        FT.drawFighter(cc,FT.Recess?.walkingPose(p,world,peer.recess?.d,peer.recess?.t)||p,{anim:a,world,t:world.tick/60,hairState:a.hairState,clothState:a.clothState,hairTime:T,uniform:p.uniform,seat:p.seat,hasTromb:!p.tromb,volume:true,spatialCloth:true,spatialHair:true,spriteArt:FT.CanarySpatial?.mask(r.settings)||0});
        withPr(p,pr,()=>{const gy=0;c.save();c.globalAlpha=.14;c.scale(1,-.65);c.drawImage(cel,p.x-110,p.y-160+gy);c.restore();c.fillStyle='rgba(23,13,36,.32)';c.beginPath();c.ellipse(p.x,0,18,3.2,0,0,Math.PI*2);c.fill();c.globalAlpha=(world===w?.96:(.88+.12*d))*(1-.40*pr.far*(d>0?1:depth));c.drawImage(cel,p.x-110,p.y-160+gy);c.globalAlpha=1;c.font='9px system-ui';c.textAlign='center';c.fillStyle=game.ncIsReady(id)?'#a8e5cb':'#e0d8ea';if(world===w||pr.far<.78||!depth)c.fillText(peer.label+(game.ncIsReady(id)?' ✓':''),p.x,p.y-p.h-15+gy);});
      }
      withPr(p,pr,()=>{if(FT.Embodied?.active()){if(world===play)FT.Embodied.fighter(c,p,{localIds:local?[p.id]:[]},world);else if(local)FT.Embodied.fighter(c,p,{localIds:[p.id],abilityOnly:true},world);}if(s.online&&game.net?.mass)FT.GatheringChat?.bubble(c,p.x,p.y-p.h-29,local?game.net.room.local:id);});
    }
    
    if(!drewGalleryProps)props(w,menuPr);
    // Both simulation worlds emit native effects. No camera-depth threshold drops
    // particles when the spectator stands on the other floor.
    function drawWorldFx(world,renderer,project,local){
      if(!world||!renderer)return;
      const pr=project(camX),v={x:camX-cx/pr.scale,y:-pr.fy/pr.scale,w:W/pr.scale,h:H/pr.scale};
      const visible=(room,x,y)=>room===0&&Number.isFinite(x)&&x>=v.x-160&&x<=v.x+v.w+160&&(!Number.isFinite(y)||y>=v.y-160&&y<=v.y+v.h+160);
      c.save();c.translate(cx-camX*pr.scale,pr.fy);c.scale(pr.scale,pr.scale);
      renderer.drawSpeedEchoes(c,world.fighters,visible,v);renderer.drawResidualTrails(c,world,visible);renderer.drawStoredForce(c,world,visible);
      renderer.drawFx(c,world,0,visible,!!game.paused);
      if(local&&(!rec||rec.depth===rec.target)){renderer.drawProjectedStrides(c,[local],{localIds:[local.id],hairFrozen:!!game.paused},v,world);if(FT.Embodied?.active())FT.Embodied.worldFx(c,world,0);}
      // Native stop timer and mini-stop waves; the full optical palette is
      // composed below for the listener's own plane only.
      for(const stop of world.stops){const owner=world.fighter(stop.owner);if(!owner||!visible(owner.room,owner.x,owner.y))continue;c.save();c.strokeStyle='#f4c430';c.lineWidth=2;c.beginPath();c.arc(owner.x,owner.y-104,6,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp(stop.t/Math.max(1,stop.max),0,1));c.stroke();c.restore();}
      for(const e of renderer.stopFx||[])if(e.kind==='mini'&&e.t<24&&visible(e.room,e.x,e.y)){c.save();c.strokeStyle='#f4e1ae';c.globalAlpha=.65*(1-e.t/24);c.lineWidth=1.5;c.beginPath();c.arc(e.x,e.y,12+e.t*3,0,Math.PI*2);c.stroke();c.restore();}
      c.restore();
      return v;
    }
    const backView=drawWorldFx(play,rec?.fx,playPr,active);
    const frontView=drawWorldFx(w,r,menuPr,!active?menu:null);
    // Native optical compositor needs the actual scene, not a transparent
    // overlay. Sample the existing GL background only while an ability is active.
    const optical=active?rec?.fx:r,ov=active?backView:frontView,ow=active?play:w;
    const SN=FT.Supernatural;
    if(optical&&ov&&SN&&(!rec||rec.depth===rec.target)&&game.settings.supernatural!==false){
      const plan=SN.collect(ow,ov,0,optical.superAnchors,optical.superEvents||[],game.settings,ow.tick/60,!!f?.frozen,{id:f?.id,elastic:optical.woodElastic});
      if(plan){const scene=s.opticalCanvas||(s.opticalCanvas=g.document.createElement('canvas'));if(scene.width!==W||scene.height!==H){scene.width=W;scene.height=H;}const sc=scene.getContext('2d');sc.setTransform(1,0,0,1,0,0);sc.clearRect(0,0,W,H);if(gl&&GL.canvas)sc.drawImage(GL.canvas,0,0,W,H);sc.drawImage(cv,0,0);let image=SN.travel(scene,plan,ov);if(plan.time||plan.effects.length)image=SN.apply(image,plan,ov,game.settings.supernaturalGPU===true);c.clearRect(0,0,W,H);c.drawImage(image,0,0,W,H);}
    }
    if(f?.char==='janny')FT.Janny.wheel(c,fw,f,clamp(localPr.x,82,W-82),clamp(localPr.fy+(f.y-f.h)*localPr.scale-70,85,H-90));
    if(s.gateway)for(const t of gatewayTargets){if(t.id!=='north'&&t.id!=='south')continue;const team=t.id==='south'?1:0,cv=schoolCrest(team);if(!cv)continue;const v=orbDisplay.get(t.i),size=v.r*.91;c.globalAlpha=f?.team===team?.86:.55;c.imageSmoothingEnabled=false;c.drawImage(cv,v.sx-size/2,v.sy-size/2,size,size);c.imageSmoothingEnabled=true;c.globalAlpha=1;}
    // Labels: quiet at rest, clearer as the fighter approaches.
    const fs=Math.round(Math.max(8,Math.min(16,15*S))),u=Math.min(W/1280,H/720),F=fonts(fs,u);
    c.textAlign='center';c.textBaseline='alphabetic';
    const labelRow=roomTargets(s),labelPitch=(labelRow[1].x-labelRow[0].x)*S;
    for(const t of labelRow){const o=s.orbs[t.i],hot=s.pending===t.id,v=orbDisplay.get(t.i),x=v.sx,y=v.sy-v.r*1.24-7*S,near=Math.min(1,o.mag*1.2);
      const width=Math.max(1,Math.min(labelPitch-10,2*x-8,2*(W-x)-8));
      c.font=F.label;c.letterSpacing=F.labelSp;c.fillStyle='#ece9fa';c.globalAlpha=Math.min(1,.62+.36*near+(hot?.1:0));c.fillText(s.online&&t.id==='ready'?(game.net.readyMe?'READY ✓':'READY'):s.gateway&&((t.id==='north'&&f?.team===0)||(t.id==='south'&&f?.team===1))?t.upper+' ✓':t.upper,x,y,width);
      if(t.id==='mass'){c.font=F.label;c.letterSpacing='0px';c.globalAlpha=.95;c.fillStyle='#e8d8ff';c.fillText(s.massCount===null?'—':String(s.massCount),x,y-fs*1.6);}
      else if(near>.04){c.font=F.detail;c.letterSpacing='0px';c.fillStyle='#c4c8e4';c.globalAlpha=.78*near;c.fillText(t.detail,x,y-fs*1.5,width);}
    }
    c.globalAlpha=1;
    c.letterSpacing='0px';
    if(f&&game.settings.hitboxes&&depth){withPr(f,localPr,()=>{c.strokeStyle='#e8afbd';c.lineWidth=2/localPr.scale;for(const b of FT.Fighter.activeBoxes(f))c.strokeRect(b.r.x0,b.r.y0,b.r.x1-b.r.x0,b.r.y1-b.r.y0);});}
    if(f&&game.settings.hitboxes&&!depth){c.save();c.translate(menuPr(0).x,menuPr(0).fy);c.scale(S,S);c.strokeStyle='#e8afbd';c.lineWidth=1/S*2;for(const b of FT.Fighter.activeBoxes(f))c.strokeRect(b.r.x0,b.r.y0,b.r.x1-b.r.x0,b.r.y1-b.r.y0);
      c.strokeStyle='#9fe3ff';for(const t of roomTargets(s)){const p=orbAt(t,s);c.beginPath();c.arc(p.x,p.y,p.r,0,Math.PI*2);c.stroke();}c.restore();}
    // Quiet typographic frame.
    c.textAlign='left';c.font=F.title;c.letterSpacing=F.titleSp;c.fillStyle='rgba(228,224,246,.62)';c.fillText(s.online?(game.net?.mass?'NON-CANNON / GATHERING':'NON-CANNON / ROOM'):s.gateway?'NON-CANNON / ONLINE':'NON-CANNON',30*u,40*u);
    c.letterSpacing='0px';c.font=F.small;c.fillStyle='rgba(200,196,226,.36)';c.fillText(depth?'Playground · Spar and juggle.':s.online?'Strike Ready or Team. Cross an edge to change fighter.':s.gateway?'Strike Host or Join. Cross an edge to change fighter.':'Cross an edge to change fighter. Strike a sphere to begin.',30*u,58*u);

    if(s.online){const net=game.net,slots=net.room.slots||[];c.textAlign='right';c.fillStyle='#d4d9e6';c.fillText((net.mass?'GATHERING · '+slots.length+' CONNECTED':'ROOM '+(net.room.code||''))+'  ·  '+slots.filter(k=>game.ncIsReady(k)).length+'/'+slots.length+' READY',W-30*u,115*u);c.fillText((net.profile.school?'Suncrest':'Northfield')+'  ·  '+(net.host?'HOST':'GUEST')+(s.soloWaiting?' · MATCH LIVE / LOCAL PRACTICE':''),W-30*u,133*u);}
    else if(s.gateway){c.textAlign='right';c.fillStyle='#d4d9e6';c.fillText((game.settings.name||'Player')+' · '+(f?.team?'Suncrest Wildcats':'Northfield Owls'),W-30*u,115*u);c.fillText(s.lan?'LAN · local network':'Online · private room',W-30*u,133*u);}
    if(s.gateway&&f){c.textAlign='center';c.font=F.small;c.fillStyle='#deddea';c.fillText(game.settings.name||'Player',localPr.x,localPr.fy+(f.y-f.h-12)*localPr.scale);}
    if(s.notice&&T<s.noticeUntil){c.textAlign='center';c.font=F.small;c.fillStyle='#e7d8c7';c.fillText(s.notice,W/2,82*u,W*.8);}
    c.textAlign='center';c.font=F.small;c.fillStyle='rgba(214,210,236,.34)';c.fillText(rec?(rec.exitPending?'Returning to menu after recovery…':depth?'Playground    ·    '+passLabel()+'  return to the gallery':hints()+'    '+passLabel()+'  step back into the playground'):hints(),W/2,H-28*u,W*.9);
    c.textAlign='left';c.fillStyle='rgba(200,196,226,.28)';c.fillText(FT.version+" · "+(studies[s.study]||studies[0]).name,30*u,H-28*u);
    c.textAlign='right';c.fillText(f?FT.fighters[f.char].name:'',W-30*u,H-28*u);
    c.textAlign='left';c.fillStyle='rgba(220,219,233,.62)';c.fillText('F9  ·  '+(studies[s.study]||studies[3]).name+'  /  '+((s.study??3)+1)+' of '+studies.length,30*u,78*u);
    c.fillText('F10 · '+(experimental?'Perspective lab':'Classic framing'),30*u,94*u);
    if(s.inspect)drawInspector(c,stageDiagnostics(W,H,depth,s,r,rec?.fx));
  }
  function stageDiagnostics(W,H,depth=0,s=G()?.hub,frontRenderer=G()?.renderers?.[0],backRenderer=s?.recess?.fx){
    const frame=s?.virtualCamera?virtualCameraFrame(W,H,depth):cameraFrame(W,H,null,depth),{S,cx,oy,hy}=frame;
    const project=(x,l)=>s?.virtualCamera?virtualPlane(frame,x,l):sceneProjection(x,l,depth,CENTER,S,cx,oy,hy);
    const frontBounds=s?.online?{left:LEFT,right:RIGHT}:boundsForFrame(frame,W,0,depth,!!s?.virtualCamera),backBounds=s?.online?{left:LEFT,right:RIGHT}:boundsForFrame(frame,W,1,depth,!!s?.virtualCamera);
    const describe=renderer=>({particles:renderer?.fx?.length||0,echoes:[...(renderer?.anims?.values?.()||[])].reduce((n,a)=>n+(a.echoes?.length||0)+(a.strikeEchoes?.length||0),0),optics:(renderer?.superEvents||[]).map(e=>({type:e.t,remaining:Math.max(0,e.duration-e.age)}))});
    return {version:FT.version,fps:G()?.fpsNode?.textContent||"FPS unavailable",width:W,height:H,center:CENTER,scale:S,depth,virtual:!!s?.virtualCamera,pitch:frame.pitch,backLeft:project(backBounds.left,1).x,backRight:project(backBounds.right,1).x,left:project(frontBounds.left,0).x,right:project(frontBounds.right,0).x,frontBounds,backBounds,front:project(CENTER,0).fy,back:project(CENTER,1).fy,horizon:hy,orbs:roomTargets(s).map(t=>{const p=orbAt(t,s),q=project(p.x,0);return {id:t.id,x:q.x,y:q.fy+p.y*q.scale,r:p.r*q.scale,worldX:p.x};}),effects:{gallery:describe(frontRenderer),playground:describe(backRenderer)}};
  }
  function drawInspector(c,d){
    c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.lineWidth=1;c.setLineDash([5,4]);
    c.strokeStyle='#9de8e3';for(const x of [d.left+.5,d.right-.5]){c.beginPath();c.moveTo(x,0);c.lineTo(x,d.height);c.stroke();}
    c.strokeStyle='#e4b9ff';for(const y of [d.front,d.back,d.horizon]){c.beginPath();c.moveTo(d.left,y);c.lineTo(d.right,y);c.stroke();}
    if(d.virtual){c.strokeStyle='#82c3ef';for(const x of [d.backLeft,d.backRight]){c.beginPath();c.moveTo(x,d.horizon);c.lineTo(x,d.back);c.stroke();}}
    c.setLineDash([]);c.strokeStyle='#f6d58c';for(const o of d.orbs){c.beginPath();c.arc(o.x,o.y,o.r,0,Math.PI*2);c.stroke();}
    const rows=[`SPATIAL STUDIES ${d.version} · F8 hide`,`Viewport ${d.width} × ${d.height} | ${d.fps}`,`Gallery [${Math.round(d.frontBounds.left)}, ${Math.round(d.frontBounds.right)}] · Playground [${Math.round(d.backBounds.left)}, ${Math.round(d.backBounds.right)}]`,`Center ${d.center} | scale ${d.scale.toFixed(3)} | depth ${d.depth.toFixed(2)}`,d.virtual?`Spatial reference camera · pitch ${(d.pitch*180/Math.PI).toFixed(1)}° · blue: back portals`:'Classic screen fit · F10 perspective',`Gallery: ${d.effects.gallery.particles} particles, ${d.effects.gallery.echoes} echoes`,`Playground: ${d.effects.playground.particles} particles, ${d.effects.playground.echoes} echoes`,...Object.entries(d.effects).flatMap(([name,e])=>e.optics.map(v=>`${name}: ${v.type} ${v.remaining.toFixed(2)}s`)).slice(0,8)];
    const width=Math.min(410,d.width-16);c.fillStyle='rgba(16,12,29,.90)';c.fillRect(8,74,width,rows.length*16+14);c.font='12px monospace';c.textAlign='left';c.textBaseline='top';c.fillStyle='#e7deff';rows.forEach((t,i)=>c.fillText(t,15,81+16*i,width-12));c.restore();
  }
  g.addEventListener?.('keydown',e=>{if(!['F8','F9','F10'].includes(e.code)||e.repeat||!current()||G().hubOverlay||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName))return;e.preventDefault();const s=G().hub;if(e.code==='F8')s.inspect=!s.inspect;else if(e.code==='F10')s.virtualCamera=!s.virtualCamera;else chooseStudy(s,((s.study||0)+1)%studies.length);});
  // Text styles are rebuilt only when the canvas size changes; the key hint only when bindings change.
  const fontCache={fs:0,u:0};
  function fonts(fs,u){const F=fontCache;if(F.fs===fs&&F.u===u)return F;const fam='"Segoe UI",system-ui,sans-serif';
    F.fs=fs;F.u=u;F.label=`500 ${fs}px ${fam}`;F.labelSp=(fs*.2).toFixed(1)+'px';F.detail=`400 ${Math.round(fs*.92)}px ${fam}`;
    F.title=`500 ${Math.round(11*u)}px ${fam}`;F.titleSp=(3.4*u).toFixed(1)+'px';F.small=`400 ${Math.round(11*u)}px ${fam}`;F.tiny=`500 ${Math.round(10*u)}px ${fam}`;F.tinySp=(1.6*u).toFixed(1)+'px';return F;}
  let hintN=0,hintText='';
  function passLabel(){return FT.Mobile?.settings.enabled?(G().hub.recess.target?'Menu':'Recess'):(FT.Input.keys?.()[0]?.pass||['KeyB']).map(FT.Input.label).join('/');}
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
    filter(bits,w,f){return current()?(G().hub.recess?FT.Recess.input(G().hub,bits,f):bits):methods.filter(bits,w,f);},
    afterStep(w){return current()?afterStep(w):methods.afterStep(w);},
    screen(n,o){return current()?screen(n,o):methods.screen(n,o);},
    canWarp(){return current()?false:methods.canWarp();},
    recover(){if(!current())return methods.recover();const game=G(),rec=game.hub.recess,a=rec&&FT.Recess.actor(rec);if(a&&game.hub.online&&!game.net?.host&&!game.hub.soloWaiting)return;const f=a||game.local();if(f){FT.Fighter.dropCarry(a?rec.world:game.world,f);Object.assign(f,{x:600,y:0,vx:0,vy:0,room:0,state:'stand',sf:0});}},
    toBed(){if(!current())return methods.toBed();return enter();},
    say(m){if(!current())return methods.say(m);}
  });
  // render.js asks whether the environment shader is drawing a bubble (then the 2D prop pass skips it).
  const drawsSlime=(p)=>{const s=current()&&G().hub;return !!(s&&s.glBubble&&!s.lite&&(!s.recess||s.glSlimeIds?.includes(p.id)));};
  const slimeStateOf=p=>{const s=current()&&G().hub;return s?slimeState(s,p.id):null;};
  FT.NonCannon={studies,studyIndex,chooseStudy,boundX,left:LEFT,center:CENTER,stageDiagnostics,span:SPAN,playSpan:PLAY_SPAN,playRight:PLAY_RIGHT,toPlay,toMenu,ringDelta,advanceCamera,sceneProjection,screenFloorPoint,floorPoint,floorPulse,rippleCrest,playEvents,stepPlaySlime:stepSlime,drawsSlime,slimeState:slimeStateOf,remoteSlime,ghostSnap,packSlime,cleanSlime,SLIME_HOME,targets,onlineTargets,gatewayTargets,roomTargets,setGateway,selectSchool,rosterNext,wrapX,containProps,wrapProps:containProps,containFighter,cycleGalleryEdge,selectFighter,cleanPose,packPose,startWave,hitTarget,orbAt,pulse:(x,z=0,amp=.5)=>ripple(G()?.hub,x,z,amp),enter,draw,afterStep,active:current,screen,hide,portalBounds,layout:{FOCAL,EYE,BACK_Z,pf,fighterRect,cameraFrame,virtualCameraFrame,virtualPoint,virtualPlane,gridVertex,prepareGridWaves,boundsForFrame}};
})(globalThis);
