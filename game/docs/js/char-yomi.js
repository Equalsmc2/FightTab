/* Original, pose-authored pixel combat sprites. No external art. Rendering only. */
(function(g){
  'use strict';
  const FT=g.FT, {clamp,lerp}=FT.util;
  const ink='#24232c', hair='#ffdb68', hshade='#bf8540', skin='#ffe0bc';
  const palettes=[{body:'#354d83',shade:'#202b50',light:'#a2c6f3',bow:'#83c7ff'},{body:'#e28c3c',shade:'#713445',light:'#ffe09a',bow:'#f58a95'}];
  const rad=Math.PI/180;
  const pt=(a,b,l)=>[a[0]+Math.sin(b*rad)*l,a[1]+Math.cos(b*rad)*l];
  const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
  const shift=(p,x,y)=>[p[0]+x,p[1]+y];
  const line=(c,a,b,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();};
  const poly=(c,p,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();c.fill();};
  const dot=(c,p,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(...p,r,0,Math.PI*2);c.fill();};
  const seg=(c,a,b,w,col)=>{line(c,a,b,w+2.6,ink);line(c,a,b,w,col);};
  // Hand-authored strike silhouettes: [hip, shoulder, rear knee, rear foot, near knee, near foot, rear elbow, rear hand, near elbow, near hand].
  // Coordinates are relative to the fighter's feet; only visual, no changes to attack reach.
  const key={
    jab:[[2,-34],[10,-55],[-10,-20],[-23,-2],[16,-18],[23,-2],[-4,-48],[-8,-58],[26,-49],[43,-47]],
    shin:[[-4,-32],[-10,-53],[-8,-17],[-12,-2],[15,-20],[47,-15],[-20,-45],[-13,-38],[2,-44],[8,-50]],
    palm:[[1,-36],[-2,-56],[-10,-20],[-13,-2],[13,-20],[20,-2],[-17,-45],[-22,-39],[12,-76],[18,-94]],
    lowpoke:[[0,-16],[13,-33],[-20,-11],[-28,-2],[20,-13],[44,-6],[-2,-25],[-10,-17],[24,-27],[31,-30]],
    elbow:[[4,-34],[18,-54],[-15,-17],[-25,-2],[23,-20],[32,-2],[0,-52],[-12,-56],[46,-47],[27,-54]],
    hopknee:[[0,-32],[7,-53],[-11,-17],[-14,1],[37,-39],[19,-19],[-10,-47],[-20,-39],[0,-40],[12,-35]],
    riseelbow:[[0,-37],[-7,-59],[-8,-18],[-13,-2],[15,-21],[23,-2],[-22,-48],[-25,-38],[27,-84],[9,-70]],
    sweep:[[2,-14],[15,-34],[-13,-7],[-29,-2],[26,-7],[59,-3],[-1,-26],[-12,-17],[29,-28],[37,-22]],
    roundhouse:[[-7,-35],[-17,-54],[-10,-19],[-16,-2],[22,-37],[66,-42],[-31,-49],[-40,-43],[-6,-42],[6,-37]],
    charge:[[6,-32],[30,-51],[-15,-16],[-31,-2],[23,-17],[34,-2],[13,-46],[-9,-45],[38,-36],[25,-38]],
    launcher:[[0,-40],[-9,-63],[-12,-21],[-14,-2],[21,-24],[29,-2],[-27,-50],[-35,-43],[14,-91],[25,-117]],
    slide:[[5,-11],[-15,-24],[-5,-4],[15,-3],[27,-7],[51,-4],[-31,-19],[-42,-12],[-1,-25],[10,-21]],
    airknee:[[0,-31],[8,-53],[-10,-17],[-20,-9],[30,-38],[17,-18],[-11,-49],[-23,-43],[17,-43],[24,-48]],
    airup:[[-1,-34],[-21,-44],[-12,-12],[-25,-7],[10,-69],[24,-103],[-38,-43],[-45,-30],[-11,-27],[-4,-22]],
    stomp:[[0,-28],[0,-48],[-14,-21],[-21,-18],[8,-13],[12,8],[-19,-44],[-29,-36],[15,-40],[22,-32]],
    airkick:[[-3,-32],[-15,-52],[-16,-18],[-26,-14],[21,-31],[53,-29],[-33,-47],[-40,-37],[-3,-39],[4,-32]],
    divekick:[[4,-33],[18,-51],[-13,-25],[-27,-17],[19,-11],[33,9],[0,-51],[-16,-51],[15,-34],[5,-27]],
    airround:[[-5,-35],[-23,-50],[-18,-22],[-30,-11],[23,-31],[62,-32],[-39,-49],[-49,-38],[-10,-38],[2,-34]],
    heeldrop:[[1,-33],[17,-49],[-16,-19],[-24,-8],[17,-12],[34,8],[2,-47],[-12,-40],[35,-44],[43,-34]]
  };
  key.cross=[[3,-34],[14,-54],[-14,-18],[-25,-2],[16,-20],[24,-2],[23,-47],[48,-45],[4,-45],[9,-56]];
  key.closeelbow=[[5,-33],[19,-53],[-16,-18],[-26,-2],[23,-19],[30,-2],[-5,-49],[-12,-44],[45,-47],[22,-60]];
  key.snapkick=[[-4,-33],[-10,-54],[-12,-18],[-17,-2],[30,-28],[61,-25],[-22,-46],[-31,-40],[3,-42],[11,-51]];
  key.driveknee=[[9,-33],[18,-56],[-18,-18],[-24,-2],[45,-41],[29,-24],[4,-45],[-5,-40],[16,-41],[27,-50]];
  key.risepalm=[[2,-39],[-7,-62],[-12,-20],[-16,-2],[19,-24],[27,-2],[-21,-49],[-25,-42],[18,-82],[30,-109]];
  key.pivothook=[[2,-35],[15,-55],[-16,-21],[-22,-2],[16,-19],[24,-2],[0,-43],[-7,-50],[36,-66],[55,-48]];
  key.thrustkick=[[-10,-35],[-22,-55],[-14,-18],[-20,-2],[39,-35],[76,-34],[-35,-46],[-42,-39],[-3,-43],[9,-49]];
  key.aircross=[[1,-32],[15,-53],[-15,-22],[-25,-10],[16,-23],[10,-8],[24,-49],[51,-47],[-1,-43],[7,-54]];
  key.airsnap=[[-4,-34],[-11,-55],[-16,-21],[-27,-12],[20,-47],[41,-67],[-23,-46],[-31,-34],[4,-42],[14,-48]];
  key.airelbow=[[7,-32],[20,-54],[-19,-20],[-27,-13],[17,-19],[26,-8],[4,-46],[-9,-49],[49,-48],[29,-60]];
  key.scissorlift=[[-5,-34],[-21,-49],[-20,-26],[-39,-34],[20,-67],[40,-94],[-34,-42],[-44,-30],[-8,-35],[5,-40]];
  key.airbackfist=[[1,-34],[15,-55],[-17,-19],[-28,-7],[20,-25],[32,-12],[32,-49],[66,-44],[-2,-42],[2,-55]];
  key.axekick=[[8,-32],[17,-51],[-20,-23],[-28,-11],[25,-5],[48,20],[-4,-47],[-14,-37],[30,-45],[42,-35]];
  function skeleton(p){
    let hip=[0,-34+(p.bob||0)], lean=(p.lean||0)*rad;
    let sh=[Math.sin(lean)*22,hip[1]-Math.cos(lean)*22];
    const bk=pt(shift(hip,-2,0),p.bl[0],18),bf=pt(bk,p.bl[0]+p.bl[1],18);
    const fk=pt(shift(hip,2,0),p.fl[0],18),ff=pt(fk,p.fl[0]+p.fl[1],18);
    const be=pt(shift(sh,-2,1),p.ba[0],14),bh=pt(be,p.ba[0]+p.ba[1],14);
    const fe=pt(shift(sh,2,1),p.fa[0],14),fh=pt(fe,p.fa[0]+p.fa[1],14);
    return [hip,sh,bk,bf,fk,ff,be,bh,fe,fh];
  }
  const special={
    ledWind:[[0,-27],[-6,-49],[-14,-13],[-19,-2],[16,-14],[26,-2],[-15,-37],[-10,-30],[-23,-30],[-31,-17]],
    ledRelease:[[1,-33],[9,-55],[-15,-17],[-24,-2],[18,-19],[27,-2],[-7,-44],[-20,-38],[23,-38],[39,-55]],
    ledEnd:[[0,-34],[5,-55],[-13,-18],[-17,-2],[14,-18],[20,-2],[-7,-44],[-4,-38],[16,-50],[21,-42]],
    tossWind:[[-3,-33],[-12,-53],[-13,-18],[-23,-2],[14,-19],[23,-2],[-23,-41],[-25,-30],[-24,-66],[-35,-74]],
    tossRelease:[[4,-34],[20,-53],[-15,-18],[-28,-2],[20,-18],[30,-2],[5,-45],[-10,-42],[33,-48],[48,-41]],
    counter:[[0,-29],[-7,-50],[-15,-15],[-23,-2],[16,-16],[25,-2],[-15,-38],[1,-48],[15,-43],[8,-58]],
    charge:[[0,-34],[-4,-56],[-10,-18],[-15,-2],[11,-18],[16,-2],[-16,-43],[-11,-35],[11,-64],[20,-65]],
    snap:[[0,-34],[3,-56],[-10,-18],[-15,-2],[11,-18],[16,-2],[-9,-42],[-6,-35],[17,-59],[31,-72]],
    lasso:[[0,-35],[-8,-57],[-14,-17],[-21,-2],[12,-18],[21,-2],[-23,-43],[-30,-39],[5,-76],[12,-94]]
  };
  // Individually authored locomotion and reaction cels. Same compact proportions as 1.0.8.
  // Hip, shoulder, rear knee/foot, near knee/foot, rear elbow/hand, near elbow/hand.
  const motion={
    idle:[[0,-34],[1,-55],[-10,-18],[-14,-2],[11,-18],[17,-2],[-6,-42],[-5,-29],[7,-42],[8,-29]],
    // Dash transition contact pose. The regular gait is generated below.
    runA:[[0,-32],[8,-53],[-12,-17],[-20,-2],[14,-17],[20,-2],[12,-44],[18,-35],[-5,-44],[-10,-35]],
    brake:[[-5,-31],[-17,-51],[-18,-17],[-24,-2],[23,-13],[36,-2],[-28,-42],[-35,-36],[-1,-47],[13,-52]],
    squat:[[0,-20],[10,-40],[-19,-11],[-25,-2],[19,-10],[24,-2],[-7,-29],[-17,-24],[23,-27],[16,-18]],
    rise:[[0,-36],[-4,-57],[-15,-19],[-21,-11],[19,-19],[10,-8],[-19,-46],[-23,-31],[12,-43],[22,-58]],
    fall:[[0,-33],[4,-54],[-18,-18],[-15,-5],[21,-16],[25,-6],[-18,-49],[-31,-40],[25,-49],[35,-36]],
    tuck:[[0,-28],[9,-48],[-16,-23],[-7,-12],[21,-25],[9,-13],[-6,-41],[-10,-29],[22,-36],[13,-28]],
    dash:[[1,-30],[25,-50],[-22,-17],[-38,-6],[26,-16],[39,-2],[6,-39],[-17,-40],[15,-36],[-8,-31]],
    airDash:[[3,-31],[24,-48],[-22,-24],[-45,-20],[-3,-16],[-25,-9],[2,-41],[-24,-39],[9,-30],[-12,-27]],
    land:[[1,-22],[14,-42],[-19,-10],[-23,-2],[23,-11],[30,-2],[-5,-35],[-12,-27],[24,-27],[33,-22]],
    guard:[[-2,-31],[-10,-51],[-14,-17],[-20,-2],[13,-16],[22,-2],[7,-43],[13,-62],[20,-41],[28,-55]],
    guardLow:[[0,-16],[2,-36],[-18,-9],[-26,-2],[18,-9],[25,-2],[16,-30],[17,-49],[27,-25],[29,-43]],
    guardRecoil:[[-5,-30],[-17,-50],[-18,-17],[-24,-2],[12,-15],[19,-2],[-4,-41],[4,-58],[10,-40],[20,-53]],
    parried:[[-2,-34],[-16,-53],[-18,-19],[-26,-2],[15,-18],[25,-2],[-32,-49],[-39,-45],[1,-39],[18,-29]],
    hit:[[-3,-34],[-19,-53],[-20,-17],[-23,-2],[14,-17],[21,-2],[-35,-51],[-43,-40],[-7,-38],[9,-32]],
    hitAir:[[0,-32],[-21,-49],[-12,-21],[-27,-13],[17,-20],[29,-11],[-38,-40],[-49,-27],[-8,-36],[8,-28]],
    wall:[[-7,-33],[-25,-46],[-23,-16],[-39,-6],[9,-14],[24,-3],[-45,-42],[-54,-34],[-6,-36],[9,-31]],
    down:[[1,-8],[-24,-13],[20,-6],[37,-4],[20,-10],[34,-10],[-21,-2],[-36,-2],[-9,-5],[8,-3]],
    getup:[[0,-18],[-10,-35],[-18,-8],[-25,-2],[20,-10],[25,-2],[-28,-18],[-35,-2],[4,-23],[14,-16]],
    grab:[[0,-32],[18,-53],[-16,-18],[-25,-2],[18,-17],[26,-2],[30,-49],[43,-43],[35,-40],[49,-38]],
    hold:[[-2,-33],[0,-55],[-15,-18],[-22,-2],[16,-18],[25,-2],[21,-48],[35,-48],[22,-40],[36,-41]],
    grabbed:[[0,-33],[-13,-54],[-14,-17],[-22,-2],[14,-15],[20,-2],[5,-48],[17,-46],[5,-38],[17,-41]],
    carry:[[0,-34],[-3,-55],[-11,-18],[-17,-2],[12,-18],[18,-2],[-14,-73],[-9,-84],[13,-74],[8,-85]],
    escape:[[0,-32],[-2,-53],[-20,-18],[-32,-9],[20,-18],[32,-9],[-25,-53],[-45,-60],[24,-53],[45,-60]],
    throwForward:[[3,-30],[22,-51],[-20,-15],[-33,-2],[22,-17],[31,-2],[7,-41],[-8,-34],[38,-46],[55,-42]],
    throwUp:[[0,-36],[-7,-60],[-15,-19],[-18,-2],[14,-19],[21,-2],[-15,-45],[-26,-35],[11,-81],[20,-101]],
    throwDown:[[3,-20],[19,-37],[-17,-9],[-27,-2],[20,-9],[31,-2],[5,-29],[-4,-17],[37,-20],[43,-6]],
    reel:[[0,-33],[-13,-54],[-21,-21],[-33,-12],[14,-20],[3,-7],[-12,-75],[-7,-90],[5,-76],[10,-94]]
  };
  const blendJ=(a,b,t)=>a.map((q,i)=>mix(q,b[i],t));
  const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  // Each foot has a forward airborne recovery and a backward ground sweep.
  // Distances are in local facing coordinates; mirroring the whole rig handles left.
  const RUN_CYCLE=112;
  function runGait(dist,speed){
    const phase=((dist/RUN_CYCLE)%1+1)%1;
    const stride=20, bob=1.4*Math.cos(phase*Math.PI*4);
    const hip=[0,-32+bob], sh=[8,hip[1]-21];
    function leg(t,offset){
      t=(t+1)%1;
      const planted=t<.5, u=planted?t*2:(t-.5)*2;
      const x=planted?stride*(1-2*u):stride*(2*ease(u)-1);
      const y=planted?-2:-2-15*Math.sin(Math.PI*u);
      // Forward knee bend, particularly during the lifted recovery.
      return [[(x+offset)*.5+5+(planted?0:5*Math.sin(Math.PI*u)),(hip[1]+y)*.5], [x,y]];
    }
    function arm(t,offset){
      const swing=-Math.cos(t*Math.PI*2);
      return [[sh[0]+offset+swing*8,sh[1]+11],[sh[0]+offset+swing*14+4,sh[1]+18-Math.max(0,swing)*4]];
    }
    const near=leg(phase,2),rear=leg(phase+.5,-2),na=arm(phase,2),ra=arm(phase+.5,-3);
    return blendJ(motion.idle,[hip,sh,...rear,...near,...ra,...na],clamp(speed/4.4,0,1));
  }
  function locomotion(f,p,o){
    const a=o.anim||{}, sf=f.sf||0, speed=Math.abs(f.vx||0), st=f.state;
    switch(st){
      case 'stand': {
        if(f.carry?.type==='fighter')return motion.carry;
        if(f.grounded&&speed>.6){
          // Direction changes briefly brake before the next forward step.
          if(f.vx*(f.face||1)<0)return blendJ(motion.idle,motion.brake,clamp(speed/4.4,0,1));
          return runGait(a.dist??sf*speed,speed);
        }
        const idle=motion.idle.map(q=>q.slice());const breath=Math.sin((o.t||0)*3)*.65;for(const i of [1,6,7,8,9])idle[i][1]+=breath;return idle;
      }
      case 'squat':case 'crouch': return blendJ(motion.idle,motion.squat,ease((sf+1)/3));
      case 'land':return blendJ(motion.land,motion.idle,ease(sf/Math.max(4,f.lag||6)));
      case 'dash':return blendJ(motion.dash,runGait(a.dist??sf*speed,speed),ease(sf/14)*.7);
      case 'airdash':return blendJ(motion.tuck,motion.airDash,ease((sf+1)/3));
      case 'air':{const v=f.vy||0;return v<0?blendJ(motion.rise,motion.tuck,ease((v+11)/11)):blendJ(motion.tuck,motion.fall,ease(v/9));}
      case 'dodge':return f.roll?motion.tuck:blendJ(motion.squat,motion.idle,ease((sf-5)/7));
      case 'adodge':case 'recover':return blendJ(motion.tuck,motion.fall,ease((sf-5)/8)*.65);
      case 'guard':return blendJ(motion.idle,f.crouch?motion.guardLow:motion.guard,ease((sf+1)/3));
      case 'gstun':return blendJ(motion.guardRecoil,f.crouch?motion.guardLow:motion.guard,ease(sf/7));
      case 'parried':case 'clash':return blendJ(motion.parried,motion.idle,ease(sf/Math.max(12,f.hs||12))*.45);
      case 'hit':return blendJ(f.grounded?motion.hit:motion.hitAir,f.grounded?motion.idle:motion.fall,ease(sf/Math.max(8,f.hs||18))*.42);
      case 'tumble':return motion.tuck;
      case 'down':case 'ko':case 'dead':return motion.down;
      case 'getup':return f.roll?motion.tuck:sf<7?blendJ(motion.down,motion.getup,ease(sf/7)):blendJ(motion.getup,motion.idle,ease((sf-7)/7));
      case 'escape':return blendJ(motion.escape,motion.fall,ease(sf/12));
      case 'grab':return blendJ(motion.idle,motion.grab,ease((sf+1)/4));
      case 'hold':return motion.hold;
      case 'grabbed':return motion.grabbed;
      case 'carried':return motion.tuck;
      case 'lasso':if(f.lasso?.phase==='reel')return motion.reel;break;
    }
    return null;
  }
  // A strike winds against its actual contact silhouette, then settles out of that silhouette.
  // Retain the contact pose exactly on the existing active ticks.
  function attackPose(f,p,o,m){
    const sf=f.sf||0, hit=key[m.anim], base=m.air?locomotion({...f,state:'air'},p,o):m.anim==='sweep'||m.anim==='lowpoke'||m.anim==='slide'?motion.squat:motion.idle;
    if(!hit)return base;
    const spec=smearMoves[m.anim]||['arm',0], limb=spec[0], air=!!m.air;
    const wind=base.map(q=>q.slice());
    const indices=limb==='leg'||limb==='knee'?[4,5]:['cross','aircross','airbackfist'].includes(m.anim)?[6,7]:[8,9];
    // Small counter-motion of the attacking limb on the last windup frame, heavier strikes exaggerate more.
    const n=m.lvl===3?9:m.lvl===2?6:3;
    if(sf<m.s){const u=(sf+1)/Math.max(1,m.s);for(const i of indices)wind[i][0]-=n*Math.sin(Math.PI*u);return blendJ(wind,hit,ease(u)*.90);}
    if(sf<m.s+m.a)return hit;
    const rec=sf-m.s-m.a, k=ease((rec+1)/Math.max(1,m.r*.78));
    return blendJ(hit,base,k);
  }
  // Compact articulated rig. Preserve the intended target where it is reachable,
  // but project impossible poses back onto a pair of bounded limb segments.
  // This operates after interpolation, so in-between frames cannot stretch either.
  const limitPoint=(root,target,max)=>{const dx=target[0]-root[0],dy=target[1]-root[1],d=Math.hypot(dx,dy);return d>max?[root[0]+dx*max/d,root[1]+dy*max/d]:target.slice();};
  function fitLimb(s,root,mid,end,l1,l2){
    const joint=s[mid],tip=s[end];
    if(Math.hypot(joint[0]-root[0],joint[1]-root[1])<=l1&&Math.hypot(tip[0]-joint[0],tip[1]-joint[1])<=l2)return;
    const t=limitPoint(root,tip,l1+l2-.1),dx=t[0]-root[0],dy=t[1]-root[1],d=Math.hypot(dx,dy);
    if(d<.01){s[mid]=limitPoint(root,joint,Math.min(l1,l2));s[end]=t;return;}
    const u=[dx/d,dy/d],v=[-u[1],u[0]];
    // Keep the original bend as much as possible, reducing rather than flipping it.
    const along=clamp((joint[0]-root[0])*u[0]+(joint[1]-root[1])*u[1],Math.max(-l1,d-l2),Math.min(l1,d+l2));
    const maxBend=Math.sqrt(Math.max(0,Math.min(l1*l1-along*along,l2*l2-(d-along)*(d-along))));
    const bend=clamp((joint[0]-root[0])*v[0]+(joint[1]-root[1])*v[1],-maxBend,maxBend);
    s[mid]=[root[0]+u[0]*along+v[0]*bend,root[1]+u[1]*along+v[1]*bend];s[end]=t;
  }
  function compactRig(s){
    s=s.map(q=>q.slice());
    const old=s[1],sh=limitPoint(s[0],old,24);s[1]=sh;
    for(const i of [6,7,8,9])s[i]=shift(s[i],sh[0]-old[0],sh[1]-old[1]);
    fitLimb(s,shift(s[0],-2,0),2,3,20,20);
    fitLimb(s,shift(s[0],2,0),4,5,20,20);
    fitLimb(s,shift(s[1],-3,1),6,7,16.5,17.5);
    fitLimb(s,shift(s[1],2,1),8,9,16.5,17.5);
    return s;
  }
  function joints(f,p,o){
    let s=(!o.pose&&locomotion(f,p,o))||skeleton(p), target=null,k=0;
    if(f.state==='attack'&&!o.pose){const m=FT.fighters[f.char]?.moves[f.move];if(m&&key[m.anim])s=attackPose(f,p,o,m);}
    if(o.pose){for(const [name,poses] of Object.entries(FT.Char.ATK))if(p===poses[1]&&key[name]){target=key[name];k=1;break;}}
    const S=FT.fighters.canary.specials, sf=f.sf||0;
    if(f.state==='led'){
      // Low release at the actual spawn tick; finish the rising arm swing over the next four frames.
      if(sf<S.led.s){target=special.ledWind;k=clamp((sf+1)/3,0,1);}
      else if(sf<S.led.s+5){const u=clamp((sf-S.led.s)/4,0,1);const release=special.ledRelease.map(a=>a.slice());release[8]=[10,-31];release[9]=[19,-18];target=release.map((a,i)=>mix(a,special.ledRelease[i],u));k=1;}
      else {target=special.ledEnd;k=clamp(1-(sf-S.led.s-5)/10,0,1);}
    }
    if(f.state==='toss'){target=sf<S.trombone.s?blendJ(motion.idle,special.tossWind,ease((sf+1)/7)):sf<S.trombone.s+3?blendJ(special.tossWind,special.tossRelease,ease((sf-S.trombone.s+2)/2)):blendJ(special.tossRelease,motion.idle,ease((sf-S.trombone.s-3)/7));k=1;}
    if(f.state==='counter'){target=sf<S.counter.s?blendJ(motion.idle,special.counter,ease((sf+1)/S.counter.s)):sf<S.counter.s+S.counter.w?special.counter:blendJ(special.counter,motion.idle,ease((sf-S.counter.s-S.counter.w)/S.counter.r));k=1;}
    if(f.state==='stopcast'){target=blendJ(special.charge,special.snap,ease((sf+1)/3));k=1;}
    if(f.state==='stopwind'){const wind=FT.fighters.canary.stop.wind;if(f.stopCharge!==undefined){const speed=1+f.stopCharge/FT.fighters.canary.stop.frames;const phase=(sf*speed%18)/18,pull=Math.sin(phase*Math.PI)**2;target=motion.idle.map(q=>q.slice());target[0]=[0,-33];target[1]=[3-pull*4,-55];target[6]=[-6-pull*13,-44];target[7]=[14-pull*27,-46+pull*5];target[8]=[14,-47];target[9]=[22,-43];if(Math.abs(f.vx)>0.4){const walk=locomotion({...f,state:'stand'},p,o)||motion.idle;for(const i of [2,3,4,5])target[i]=walk[i];}}else target=sf<wind-3?blendJ(motion.idle,special.charge,ease((sf+1)/12)):blendJ(special.charge,special.snap,ease((sf-wind+4)/3));k=1;}
    if(f.state==='lasso'&&f.lasso?.phase!=='reel'){target=sf<S.lasso.s?blendJ(motion.idle,special.lasso,ease((sf+1)/S.lasso.s)):f.lasso?.phase==='back'?blendJ(special.lasso,motion.idle,ease((f.lasso.t||0)/9)):special.lasso;k=1;}
    if(target)s=s.map((a,i)=>mix(a,target[i],k));
    // Short authored throw / wall reaction overrides use actual confirmed event data.
    const a=o.anim||{};
    if(!o.pose&&a.throwPose>0&&f.state==='attack'&&f.move==='5M'&&f.chain?.includes('throw')){
      const q=a.throwDir==='up'?motion.throwUp:a.throwDir==='down'?motion.throwDown:motion.throwForward;
      s=blendJ(s,q,clamp(a.throwPose/5,0,1));
    }
    if(!o.pose&&a.wallPose>0&&['hit','tumble'].includes(f.state))s=blendJ(s,motion.wall,clamp(a.wallPose/5,0,1));
    if(f.grounded&&f.state==='land'&&o.squash>0)s=blendJ(s,motion.land,clamp(o.squash,0,1)*.6);
    // Blend the first two frames of an interrupted or chained move from the preceding pose.
    // No visual interpolation on frozen frames, contact frames, or hit reactions.
    if(!o.pose&&o.anim&&Number.isFinite(f.sf)){
      const tag=f.state+':'+(f.state==='attack'?f.move:'');
      if(a.poseTag!==tag||f.sf<(a.poseFrame??0)){a.poseFrom=a.lastJoints; a.poseTag=tag;}
      const m=f.state==='attack'?FT.fighters[f.char]?.moves[f.move]:null;
      if(a.poseFrom&&sf<2&&(!m||sf<m.s)&&!['hit','tumble','down','ko','gstun','parried','clash'].includes(f.state))s=blendJ(a.poseFrom,s,ease((sf+1)/2));
      if(!f.frozen){a.lastJoints=s.map(q=>q.slice());a.poseFrame=sf;}
    }
    s=compactRig(s);
    // Anchor feet only for grounded, upright frames; keep aerial strike geometry intact.
    if(f.grounded&&!p.lying&&!p.spin){const dy=clamp(-2-Math.max(s[3][1],s[5][1]),-14,12);s=s.map(a=>shift(a,0,dy));}
    // Compact sprite anatomy: shorten the skeletal silhouette, especially legs,
    // without changing simulation coordinates, attack boxes, or collision shapes.
    return s.map(([x,y])=>[x*.94, y*.86]);
  }
  // Smear cels are tied to simulation frames, not wall-clock time. Each is a
  // filled extension of the moving limb, not a detached energy slash.
  const smearMoves={jab:['arm',0],shin:['leg',.72],palm:['arm',1.2],lowpoke:['leg',.6],
    elbow:['elbow',.55],hopknee:['knee',.95],riseelbow:['elbow',1.3],sweep:['leg',-.62],
    roundhouse:['leg',1.55],charge:['body',0],launcher:['arm',1.6],slide:['leg',.42],
    airknee:['knee',1.0],airup:['leg',1.45],stomp:['leg',-1.15],airkick:['leg',1.05],
    divekick:['leg',-1.2],airround:['leg',1.6],heeldrop:['leg',-1.65]};
  smearMoves.cross=["arm",0.38];
  smearMoves.closeelbow=["elbow",0.85];
  smearMoves.snapkick=["leg",0.8];
  smearMoves.driveknee=["knee",0.88];
  smearMoves.risepalm=["arm",1.45];
  smearMoves.pivothook=["arm",1.3];
  smearMoves.thrustkick=["leg",0.8];
  smearMoves.aircross=["arm",0.55];
  smearMoves.airsnap=["leg",0.85];
  smearMoves.airelbow=["elbow",0.7];
  smearMoves.scissorlift=["leg",1.5];
  smearMoves.airbackfist=["arm",-1.1];
  smearMoves.axekick=["leg",-1.7];
  function smearFrame(f){
    const sf=f.sf||0, profile=FT.fighters[f.char]||FT.fighters.canary, S=profile.specials;
    if(f.state==='attack'){
      const m=profile.moves[f.move], spec=m&&smearMoves[m.anim];
      if(!spec||sf<m.s||sf>=m.s+(m.lvl===1?1:2))return null;
      return {limb:spec[0],rear:["cross","aircross","airbackfist"].includes(m.anim),arc:spec[1],power:(m.lvl===3?1.15:m.lvl===2?.93:.72)*(sf===m.s?1:.65)};
    }
    if(f.state==='led'&&sf>=S.led.s+1&&sf<S.led.s+4)return {limb:'arm',arc:1.4,power:sf===S.led.s+2?1:.68};
    if(f.state==='toss'&&sf>=S.trombone.s&&sf<S.trombone.s+2)return {limb:'arm',arc:-.95,power:1};
    if(f.state==='lasso'&&f.lasso?.phase!=='reel'&&sf>=S.lasso.s&&sf<S.lasso.s+2)return {limb:'arm',arc:1.35,power:.85};
    if(f.state==='stopwind'&&sf>=profile.stop.wind-3&&sf<profile.stop.wind-1)return {limb:'arm',arc:.7,power:.55};
    if(f.state==='counter'&&sf===S.counter.s)return {limb:'arm',arc:.55,power:.48};
    return null;
  }
  function smearCel(c,root,tip,sm,P,leg){
    const dx=tip[0]-root[0],dy=tip[1]-root[1],len=Math.hypot(dx,dy);
    if(len<6)return;
    const angle=Math.atan2(dy,dx),arc=sm.arc*sm.power*.60;
    if(!arc){
      // Linear strike: offset streaks read as a fast extension rather than a curved swing.
      const ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
      for(const [offset,start,end,color] of [[-5,.18,.93,P.light],[6,.32,.86,ink],[-8,.05,.54,ink]]){
        line(c,[root[0]+dx*start+nx*offset,root[1]+dy*start+ny*offset],
          [root[0]+dx*end+nx*offset,root[1]+dy*end+ny*offset],1.5,color);
      }
    }
    // Taper from a compact anticipation silhouette into the readable contact pose.
    // A curved limb becomes one continuous wedge with fabric and contact-end bands.
    const samples=Array.from({length:9},(_,i)=>{
      const t=i/8,a=angle+arc*(1-t),r=len*(arc?(.62+.38*t):(.42+.58*t));
      return {x:root[0]+Math.cos(a)*r,y:root[1]+Math.sin(a)*r,t};
    });
    const width=leg?4.1:3.4;
    function ribbon(color,scale,offset=0,start=0){
      const top=[],bottom=[];
      for(let i=start;i<samples.length;i++){
        const q=samples[i],lo=samples[Math.max(0,i-1)],hi=samples[Math.min(8,i+1)];
        const a=Math.atan2(hi.y-lo.y,hi.x-lo.x)+Math.PI/2;
        const w=(1.1+width*Math.sin(Math.PI*(.1+.78*q.t)))*scale*sm.power;
        top.push([q.x+Math.cos(a)*(w+offset),q.y+Math.sin(a)*(w+offset)]);
        bottom.push([q.x-Math.cos(a)*(w-offset),q.y-Math.sin(a)*(w-offset)]);
      }
      poly(c,top.concat(bottom.reverse()),color);
    }
    ribbon(ink,1.25); ribbon(leg?'#e8ebed':P.body,.93); ribbon(leg?'#fff4d9':P.light,.23,-2);
    ribbon(leg?'#f4f3ea':skin,.57,0,5);
    // Tiny pixelated speed streaks only along the silhouette's trailing edge.
    for(let i=1;i<4;i++){
      const q=samples[i],prev=samples[i-1],vx=q.x-prev.x,vy=q.y-prev.y;
      line(c,[q.x-vx*1.8,q.y-vy*1.8],[q.x-vx*.5,q.y-vy*.5],1.5,i===2?P.light:ink);
    }
  }
  function tail(c,root,dir,sway,lift,back){
    const x=root[0],y=root[1],dx=-9+sway*9+dir*5,dy=21-lift*10;
    const p=[[x-4,y-3],[x+4,y],[x+dx+6,y+dy*.56],[x+dx+dir*4+1,y+dy],[x+dx-6,y+dy-3],[x+dx-8,y+dy*.5]];
    poly(c,p,ink);poly(c,p.map(([a,b])=>[lerp(a,x+dx*.48,.22),lerp(b,y+dy*.45,.13)]),back?hshade:hair);
    if(!back)line(c,[x-1,y+1],[x+dx-1,y+dy*.68],1.5,'#fff1a0');
  }
  // Fabric in pelvis space: thighs start under a continuous skirt shell, never on top of it.
  // Knee motion shifts the hem slightly, while the waist stays attached to the torso.
  function skirtShape(hip,sh,bk,fk,flare){
    const dx=hip[0]-sh[0],dy=hip[1]-sh[1],d=Math.hypot(dx,dy)||1;
    const down=[dx/d,dy/d],side=[down[1],-down[0]];
    const along=q=>(q[0]-hip[0])*side[0]+(q[1]-hip[1])*side[1];
    const spread=clamp(Math.abs(along(fk)-along(bk))*.13,0,3.2);
    const bias=clamp((along(fk)+along(bk))*.10,-3,3);
    const width=10.6+spread+clamp(flare,0,12)*.12;
    const at=(x,y)=>[hip[0]+side[0]*x+down[0]*y,hip[1]+side[1]*x+down[1]*y];
    return {outline:[at(-7.8,-3.4),at(7.8,-3.4),at(width+bias,9),at(bias+1,10.1),at(-width+bias,9)],
      fill:[at(-6,-1.6),at(6,-1.6),at(width+bias-2,7.2),at(bias+1,8.2),at(-width+bias+2,7.2)],
      pleats:[[at(-3.4,-.4),at(-width*.49+bias,7.4)],[at(3.4,-.4),at(width*.49+bias,7.4)]],
      hem:[at(-width+bias+2,6.6),at(bias+1,7.6),at(width+bias-2,6.6)]};
  }
  function raw(c,f,o){
    const P=palettes[o.uniform??f.uniform??f.team]||palettes[0], p=o.pose||FT.Char.poseFor(f,o.t||0,o.anim||{});
    const [hip,sh,bk,bf,fk,ff,be,bh,fe,fh]=joints(f,p,o),face=f.face||1;
    const hc=shift(sh,Math.sin((p.head||0)*rad)*4+1,-12);
    c.save();c.translate(f.x,f.y);c.scale(face,1);c.lineJoin='round';c.lineCap='round';
    let spin=0;if(p.spin&&!((o.anim||{}).wallPose>0)){spin=(f.sf||0)*.31;c.translate(0,-34);c.rotate(spin);c.translate(0,34);}
    const a=o.anim||{},attack= f.state==='attack'?FT.fighters[f.char]?.moves[f.move]:null, whip=attack&&f.sf>=attack.s&&f.sf<attack.s+attack.a+3?attack.lvl*.18:0,sway=clamp((a.hairX||0)*face-whip,-1.5,1.5),lift=clamp(-(a.hairY||0)+whip*.45,-1,1);
    const smear=o.fx!==false?smearFrame(f):null;
    if(smear){
      const limb=smear.limb;
      if(limb==='leg'||limb==='knee')smearCel(c,hip,limb==='knee'?fk:ff,smear,P,true);
      else if(limb==='body'){
        smearCel(c,shift(sh,-17,4),sh,smear,P,false);
        smearCel(c,shift(hip,-16,3),hip,{...smear,power:smear.power*.8},P,false);
      }else smearCel(c,sh,smear.rear?bh:limb==='elbow'?fe:fh,smear,P,false);
    }
    tail(c,shift(hc,-6,-5),-1,sway,lift,true);
    const shoe=(k,foot,col)=>{const dx=foot[0]-k[0],dy=foot[1]-k[1],a=Math.atan2(dy,dx);let to=shift(foot,5,0);if(!f.grounded||foot[1]<-7)to=shift(foot,Math.cos(a-.85)*6,Math.sin(a-.85)*6);seg(c,foot,to,6,col);};
    seg(c,shift(hip,-2,0),bk,7.2,'#bd9f90');seg(c,bk,bf,6.5,P.shade);shoe(bk,bf,'#c1c9d1');
    seg(c,shift(sh,-3,1),be,6.4,P.shade);seg(c,be,bh,5.7,P.shade);dot(c,bh,4,ink);dot(c,bh,2.8,'#d3b49f');
    // Both legs must be behind the skirt, including the near thigh during kicks.
    seg(c,shift(hip,2,0),fk,7.5,skin);seg(c,fk,ff,6.8,'#e8ebed');shoe(fk,ff,'#f4f3ea');
    // Compact athletic uniform with no tiny texture noise.
    const ang=Math.atan2(sh[1]-hip[1],sh[0]-hip[0]),n=[-Math.sin(ang),Math.cos(ang)];
    const off=(a,x)=>shift(a,n[0]*x,n[1]*x);
    poly(c,[off(sh,-8.2),off(sh,8.2),off(hip,7),off(hip,-7)],ink);
    poly(c,[off(shift(sh,0,2),-6.4),off(shift(sh,0,2),6.4),off(hip,5.3),off(hip,-5.3)],P.body);
    poly(c,[off(shift(sh,0,2),-2),off(shift(sh,0,2),3),off(shift(sh,4,9),0)],'#fdf6e2');
    const skirt=skirtShape(hip,sh,bk,fk,6+(p.flare||0)*.22);
    poly(c,skirt.outline,ink);poly(c,skirt.fill,P.shade);
    for(const [start,end] of skirt.pleats)line(c,start,end,1.2,P.body);
    for(let i=1;i<skirt.hem.length;i++)line(c,skirt.hem[i-1],skirt.hem[i],1.1,P.light);
    // Head: restrained pixel face; yellow hair and two distinct tails are the main identifiers.
    c.save();c.translate(...hc);c.rotate((p.head||0)*rad*.5);c.scale(1.29,1.24);
    poly(c,[[-9,-5],[-6,-10],[4,-11],[10,-6],[10,4],[5,9],[-5,8],[-10,2]],ink);
    poly(c,[[-7,-5],[-4,-8],[5,-8],[8,-5],[8,3],[4,7],[-4,6],[-8,1]],skin);
    poly(c,[[-9,1],[-8,-6],[-4,-10],[5,-10],[9,-6],[9,-1],[4,-5],[2,-1],[-1,-5],[-4,0],[-5,-3]],hair);
    poly(c,[[-7,-6],[-4,-8],[3,-8],[0,-6]],'#fff2a4');
    // True lateral profile: a single near eye, mirrored with facing direction.
    // No far-eye dot or detached second brow in any expression.
    const closedEye=p.face==='hurt'||p.face==='ko'||o.blink;
    const focused=attack||['counter','stopwind','stopcast','guard','gstun'].includes(f.state);
    if(closedEye){
      line(c,[3.9,1.7],[6.5,1.7],1.3,ink);
    }else{
      // One compact blue eye with a slightly sharper lid during combat.
      line(c,[5.1,focused?0.9:0.1],[5.1,3.0],2.1,'#235caa');
      if(focused)line(c,[4.2,0.7],[6.1,0.1],0.9,ink);
    }
    c.restore();tail(c,shift(hc,-10,-1),1,sway,lift,false);dot(c,shift(hc,-10,-2),2.4,P.bow);dot(c,shift(hc,-6,-7),1.8,P.bow);
    seg(c,shift(sh,2,1),fe,6.8,P.body);seg(c,fe,fh,6,P.body);dot(c,fh,4.3,ink);dot(c,fh,3.1,skin);
    if(['stopwind','stopcast'].includes(f.state)){const wrist=mix(fe,fh,.83);line(c,wrist,bh,1.1,'#cfb478');dot(c,wrist,3.5,ink);dot(c,wrist,2.5,'#e2d2a4');line(c,wrist,shift(wrist,1.5,-1.6),.9,ink);}
    if(o.seat!==undefined){const a=mix(shift(sh,2,1),fe,.55);dot(c,a,1.4,FT.Char.SEAT_COLORS[o.seat%8]);}
    if(f.state==='toss'&&f.sf<FT.fighters.canary.specials.trombone.s&&o.hasTromb)FT.Char.drawTrombone(c,fh[0],fh[1]-2,-.7,false,.65);
    // Keep the existing LED asset, including when held. Only Canary is redrawn.
    if(f.state==='led'&&f.sf<FT.fighters.canary.specials.led.s)for(let i=0;i<3;i++)FT.Char.ledPiece(c,fh[0]+(i-1)*3,fh[1]-3,i,.65);
    if(o.fx!==false&&f.state==='stopwind'&&(f.stopCharge===undefined?f.sf>=FT.fighters.canary.stop.wind-3:(f.sf%12)<2)){for(let i=0;i<3;i++){const a=-1.1+i*.55;line(c,shift(fh,Math.cos(a)*5,Math.sin(a)*5),shift(fh,Math.cos(a)*12,Math.sin(a)*12),1.6,'#fff7c7');}}
    c.restore();
    function world(q){if(spin){const x=q[0],y=q[1]+34;q=[x*Math.cos(spin)-y*Math.sin(spin),x*Math.sin(spin)+y*Math.cos(spin)-34];}return [f.x+q[0]*face,f.y+q[1]];}
    return {hand:world(fh),head:world(hc)};
  }
  // Fixed low-res canvas with nearest-neighbour scaling and hard alpha edges.
  let canvas,ctx;
  function draw(c,f,o){
    const px=1.5,W=176,H=160,OX=132,OY=174;
    if(!canvas){canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;ctx=canvas.getContext('2d',{willReadFrequently:true});}
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);ctx.setTransform(1/px,0,0,1/px,0,0);
    const result=raw(ctx,{...f,x:OX,y:OY},{...o,alpha:undefined});
    const img=ctx.getImageData(0,0,W,H),d=img.data;
    for(let i=3;i<d.length;i+=4)d[i]=d[i]>=112?255:0;
    ctx.putImageData(img,0,0);c.save();if(o.alpha!==undefined)c.globalAlpha*=o.alpha;c.imageSmoothingEnabled=false;
    c.drawImage(canvas,Math.round(f.x/px)*px-OX,Math.round(f.y/px)*px-OY,W*px,H*px);c.restore();
    return {hand:[result.hand[0]-OX+f.x,result.hand[1]-OY+f.y],head:[result.head[0]-OX+f.x,result.head[1]-OY+f.y]};
  }
  FT.CharYomi={draw,smearFrame,joints,compactRig,skirtShape};
})(globalThis);
