/* Janny's sticky-note pairs. The host advances them through the normal prop solver. */
(function (g) {
  "use strict";
  const FT = g.FT, { B } = FT.util;
  const colors = ["#ffdf63", "#ff9d54", "#ff738d", "#da96ff", "#819cff", "#61dff4", "#74e6a0", "#d5ef81"];
  const labels = ["W", "WD", "D", "DS", "S", "SA", "A", "AW"];
  const directions = [B.up, B.up|B.right, B.right, B.down|B.right, B.down, B.down|B.left, B.left, B.up|B.left];
  const hold = 12, range = 300;
  const excluded = new Set(["led", "debris", "stickyNote", "cushionBody"]);
  const disabled = new Set(["door", "climb", "netted", "grabbed", "carried", "hold", "down", "getup", "ledge", "mantle", "ko", "dead"]);
  const available = (w,f) => !f.frozen && !f.hitstop && !f.heldBy && !f.carry && !disabled.has(f.state) && !w.roomPaused(f.room);
  const cy = p => p.y-p.h/2;
  const offMap = p => !Number.isFinite(p.x+p.y) || p.x<-60 || p.x>FT.campus.TOTAL+60 || p.y>600;
  const dxRing=(w,x,origin)=>w?.recessSpan?FT.NonCannon.ringDelta(x,origin,w.recessSpan):x-origin;
  const touches = (a,b,gap=0,w=null) => Math.abs(dxRing(w,a.x,b.x))<=(a.w+b.w)/2+gap && Math.abs(cy(a)-cy(b))<=(a.h+b.h)/2+gap;
  const owns = (w,f) => w.stickyPairs.filter(pair=>pair.owner===f.id);

  function clear(w,x,y,tx,ty,ignore) {
    const n=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/3)), scratch=[];
    for(let i=1;i<=n;i++){
      const px=x+(tx-x)*i/n,py=y+(ty-y)*i/n;
      const box={x0:px-.15,y0:py-.15,x1:px+.15,y1:py+.15};
      if(w.blockers(null,box.x0,box.y0,box.x1,box.y1,scratch).some(b=>!ignore.includes(b.ref)&&(b.type!=="prop"||FT.propOverlaps(b.ref,box))))return false;
    }
    return true;
  }

  function aimVector(f,mask=0){
    let x=(mask&B.right?1:0)-(mask&B.left?1:0),y=(mask&B.down?1:0)-(mask&B.up?1:0);
    if(!x&&!y)x=f.face||1;const n=Math.hypot(x,y);return [x/n,y/n];
  }
  function touching(f,p,w){return touches({x:f.x,y:f.y,w:f.w||24,h:FT.Fighter.height(f)},p,4,w);}
  function target(w,f,mask=0,recall=false) {
    if(!available(w,f))return null;
    const y=f.y-FT.Fighter.height(f)*.46-1,[ax,ay]=aimVector(f,mask),candidates=[];
    for(const p of candidatesFor(w)){
      if(p.room!==f.room||(recall?(!p.note||p.note.owner!==f.id||p.note.recall||p.dead):!eligible(p,w)))continue;
      const dx=dxRing(w,p.x,f.x),dy=cy(p)-y,d=Math.hypot(dx,dy),dot=(dx*ax+dy*ay)/(d||1),close=touching(f,p,w);
      if(d>range||(!close&&dot<.38))continue;
      if(close&&dot<-.25&&mask)continue;
      candidates.push({p,score:d+(1-dot)*110-(close?100:0)});
    }
    candidates.sort((a,b)=>a.score-b.score||a.p.id-b.p.id);
    for(const {p} of candidates)if(clear(w,f.x,y,f.x+dxRing(w,p.x,f.x),cy(p),[p,p.cushion&&w.prop(p.cushion.prop)]))return p;
    return null;
  }

  const eligible=(p,w)=>p&&!p.dead&&!p.note&&!p.frozen&&!p.carrier&&(w.opt.recess
    ? p.kind!=="stickyNote"&&p.kind!=="cushionBody"
    : !excluded.has(p.kind)&&(!p.life||p.kitOwner||p.kind==="trombone")&&(!p.personal||p.kind==="trombone"||p.kitOwner));
  const cushionView=(w,c)=>({id:c.id,kind:"cushion",x:c.x,y:c.y+6,w:24,h:12,room:c.room,ang:c.ang||0,note:c.note,carrier:c.carrier,dead:c.spent||c.queued||c.recallBody,frozen:w.roomPaused(c.room),cushion:c});
  function netView(w,n){
    return {id:n.id,kind:'net',x:(n.x0+n.x1)/2,y:n.y1,w:n.x1-n.x0,h:n.y1-n.y0,
      room:n.room,net:n,note:n.note,dead:n.life<=0,frozen:w.roomPaused(n.room)};
  }
  const candidatesFor=w=>[...w.props,...(w.cushions||[]).map(c=>cushionView(w,c)),...(w.opt.recess?w.nets.map(n=>netView(w,n)):[])];
  const findTarget=(w,id)=>w.prop(id)||candidatesFor(w).find(p=>p.id===id);
  function placeNet(w,f,p,slot){
    const n=p.net;
    for(const offset of [f.face*(p.w+6),-f.face*(p.w+6)]){
      const x=p.x+offset,dx=offset;
      if(FT.NonCannon.boundX(x-p.w/2)!==x-p.w/2||FT.NonCannon.boundX(x+p.w/2)!==x+p.w/2)continue;
      if(w.blockers(null,x-p.w/2,n.y0,x+p.w/2,n.y1,[]).length)continue;
      const twin={...n,id:w.nextId++,x0:n.x0+dx,x1:n.x1+dx,escaped:[]};
      delete twin.ax;delete twin.ay;
      const pair={owner:f.id,team:f.team,slot,a:n.id,b:twin.id,kind:'net',recall:false,stall:0};
      n.note=twin.note=pair;w.nets.push(twin);w.stickyPairs.push(pair);
      w.ev('stickyPlace',{x,y:cy(p),room:n.room,slot});return true;
    }
    return false;
  }
  function netPair(w,pair,after){
    const nets=[pair.a,pair.b].map(id=>w.nets.find(n=>n.id===id&&n.life>0));
    if(nets.some(n=>!n)){
      for(const n of nets)if(n)delete n.note;
      for(const id of [pair.a,pair.b]){const body=w.prop(id);if(body)body.dead=true;}
      pair.done=true;return false;
    }
    if(!pair.recall||w.roomPaused(nets[0].room))return false;
    for(const n of nets){
      const p=netView(w,n);let body=w.prop(n.id);
      if(!body){body=w.addProp('cushionBody',p.x,cy(p),{owner:n.owner,team:n.team});body.id=n.id;body.note=pair;}
      const dx=body.x-p.x,dy=body.y-cy(p);
      n.x0+=dx;n.x1+=dx;n.y0+=dy;n.y1+=dy;delete n.ax;delete n.ay;
    }
    return true;
  }
  function animate(w,f,slot,dx,dy,contact=false){
    f.stickyToss={age:0,slot,dx,dy,contact};
  }
  function placeCushion(w,f,p,slot){
    const a=p.cushion;
    for(const [dx,dy] of [[f.face*27,0],[-f.face*27,0],[0,-24]]){
      const x=a.x+dx,y=a.y+dy;
      if(w.roomAt(x,y)!==a.room||!clear(w,a.x,a.y,x,y,[w.prop(a.prop)])||!clear(w,x,y,x,y,[]))continue;
      if(w.fighters.some(q=>FT.Fighter.alive(q)&&touches({x,y:y+6,w:24,h:12},q)))continue;
      const b={id:w.nextId++,owner:a.owner,team:a.team,x,y,room:a.room,ang:0,queued:false,carrier:0,target:0,prop:0,lift:-1,surface:null,fall:true,vx:0,vy:0,safeX:x,safeY:y,safeRoom:a.room};
      const pair={owner:f.id,team:f.team,slot,a:a.id,b:b.id,kind:"cushion",recall:false,stall:0};
      a.note=b.note=pair;w.cushions.push(b);w.stickyPairs.push(pair);
      w.ev("stickyPlace",{x,y,room:a.room,slot});return true;
    }return false;
  }
  function cushionPair(w,pair,after){
    const a=w.cushions.find(c=>c.id===pair.a&&!c.spent),b=w.cushions.find(c=>c.id===pair.b&&!c.spent);
    if(!a||!b){for(const c of [a,b])if(c){delete c.note;if(c.recallBody){delete c.recallBody;c.fall=true;c.vx=c.vy=0;}}for(const id of [pair.a,pair.b]){const p=w.prop(id);if(p&&p.kind==="cushionBody")p.dead=true;}pair.done=true;return false;}
    if(!pair.recall||w.roomPaused(a.room)||w.roomPaused(b.room))return false;
    if(after)return !!a.recallBody&&!!b.recallBody;
    for(const c of [a,b])if(!c.recallBody){
      if(c.carrier){const f=w.fighter(c.carrier);if(f?.carry?.id===c.id)f.carry=null;}
      Object.assign(c,{carrier:0,target:0,prop:0,lift:-1,surface:null,resting:false,fall:false,recallBody:true});
      const p=w.addProp("cushionBody",c.x,c.y+6,{owner:c.owner,team:c.team,ang:c.ang||0,vx:c.vx||0,vy:c.vy||0});p.id=c.id;p.note=pair;p.frozen=false;
    }return true;
  }
  function freeSlot(w,f) {
    return colors.findIndex((_,i)=>!owns(w,f).some(pair=>pair.slot===i)&&!w.props.some(p=>!p.dead&&p.kind==="stickyNote"&&p.owner===f.id&&Number(p.variant)===i));
  }
  function place(w,f,p=target(w,f),slot=freeSlot(w,f)) {
    if(slot<0||!eligible(p,w)||owns(w,f).some(pair=>pair.slot===slot))return false;
    if(p.net)return placeNet(w,f,p,slot);
    if(p.cushion)return placeCushion(w,f,p,slot);
    const dx=p.w+3, dy=p.h+3;
    for(const [x,y] of [[p.x+f.face*dx,p.y],[p.x-f.face*dx,p.y],[p.x,p.y-dy]]){
      if(w.roomAt(x,y-p.h/2)!==p.room || !clear(w,p.x,cy(p),x,y-p.h/2,[p]))continue;
      const ghost={...p,x,y};
      if(w.fighters.some(q=>FT.Fighter.alive(q)&&touches(ghost,q)))continue;
      if(w.blockers(ghost,x-p.w/2+.1,y-p.h+.1,x+p.w/2-.1,y-.1,[]).length)continue;
      const copy=w.addProp(p.kind,x,y,{ang:p.ang,av:p.av,vx:p.vx,vy:p.vy,hp:p.hp,variant:p.variant,school:p.school,flip:p.flip,owner:p.owner,team:p.team,kitOwner:p.kitOwner,life:p.life,instrumentOwner:p.instrumentOwner,ext:p.ext,armed:p.armed});
      if(w.opt.recess&&p.kind==="led")Object.assign(copy,{ledFuse:p.ledFuse,ledCause:p.ledCause,ledFuseTick:p.ledFuseTick});
      const pair={owner:f.id,team:f.team,slot,a:p.id,b:copy.id,recall:false,stall:0};
      w.stickyPairs.push(pair);
      p.note=copy.note=pair;
      w.ev("stickyPlace",{x,y:cy(copy),room:p.room,slot});
      return true;
    }
    return false;
  }

  function throwNote(w,f,mask=0) {
    if(!available(w,f))return false;
    const slot=freeSlot(w,f);if(slot<0)return false;
    const selected=target(w,f,mask);
    if(selected&&touching(f,selected,w)&&place(w,f,selected,slot)){const [dx,dy]=aimVector(f,mask);animate(w,f,slot,dx,dy,true);return true;}
    let [dx,dy]=aimVector(f,mask);
    if(selected){const tx=dxRing(w,selected.x,f.x),ty=cy(selected)-(f.y-FT.Fighter.height(f)*.46-1),n=Math.hypot(tx,ty)||1;dx=tx/n;dy=ty/n;}
    // Start inside the thrower's footprint; do not spawn beyond a wall.
    const sy=f.y-FT.Fighter.height(f)*.46-1,tx=f.x+dx*12,ty=sy+dy*12;
    const handClear=clear(w,f.x,sy,tx,ty,[]);
    const p=w.addProp("stickyNote",handClear?tx:f.x,(handClear?ty:sy)+4,{owner:f.id,team:f.team,variant:String(slot),vx:dx*17,vy:dy*17,ang:Math.atan2(dy,dx)});
    p.guide=selected?.id||0;
    animate(w,f,slot,dx,dy);
    w.ev("stickyThrow",{id:f.id,x:p.x,y:cy(p),room:p.room,slot,dx,dy});return true;
  }
  function flight(w,p) {
    if(p.frozen||w.roomPaused(p.room))return;
    // Paper survives for its entire physical flight. A missed note releases its
    // color only on contact, when it leaves the world, or when its owner is gone.
    const f=w.fighter(p.owner);if(!f||offMap(p)||!Number.isFinite(p.vx)||!Number.isFinite(p.vy)){p.dead=true;return;}
    const q=p.guide&&findTarget(w,p.guide);
    if(q&&eligible(q,w)){
      const dx=dxRing(w,q.x,p.x),dy=cy(q)-cy(p),n=Math.hypot(dx,dy)||1;
      const vx=p.vx*.65+dx/n*17*.35,vy=p.vy*.65+dy/n*17*.35,mag=Math.hypot(vx,vy)||1;
      p.vx=vx/mag*17;p.vy=vy/mag*17;
    }else p.guide=0;
    const n=Math.max(1,Math.ceil(Math.hypot(p.vx,p.vy)/2));
    for(let i=0;i<n;i++){
      const x=p.x+p.vx/n,y=p.y+p.vy/n,room=w.roomAt(x,y-p.h/2);
      if(room>=0&&w.roomPaused(room))return;
      const box={x0:x-p.w/2,y0:y-p.h,x1:x+p.w/2,y1:y};
      if(w.blockers(p,box.x0,box.y0,box.x1,box.y1,[]).some(b=>b.type!=="prop")){p.dead=true;return;}
      if(p.vy>0&&w.plats().some(q=>x>=q.x0&&x<=q.x1&&p.y<=w.surfaceY(q,x)&&y>=w.surfaceY(q,x))){p.dead=true;return;}
      // Small nonblocking charges take precedence over their host only when
      // the swept paper actually intersects the charge itself.
      const overlaps=q=>q!==p&&!q.dead&&q.kind!=="stickyNote"&&(w.opt.recess||q.kind!=="debris")&&(q.cushion||FT.propOverlaps(q,box))&&q.x+q.w/2>box.x0&&q.x-q.w/2<box.x1&&q.y>box.y0&&q.y-q.h<box.y1;
      let hit=null;
      for(const c of w.cushions||[]){const q=cushionView(w,c);if(overlaps(q)&&(!hit||q.id<hit.id))hit=q;}
      if(!hit)hit=w.props.find(overlaps);
      if(!hit&&w.opt.recess)hit=w.nets.map(n=>netView(w,n)).find(q=>x>=q.net.x0&&x<=q.net.x1&&y>=q.net.y0&&y<=q.net.y1);
      p.x=x;p.y=y;if(room>=0)p.room=room;
      if(hit){place(w,f,hit,Number(p.variant));p.dead=true;return;}
    }
    if(!p.guide)p.vy+=.22;p.ang+=.19;
  }
  function choose(w,f,dir) {
    const pair=owns(w,f).find(p=>!p.recall&&p.slot===directions.indexOf(dir));
    if(pair)return recall(w,f,pair);
    return false;
  }

  function recent(w,f){return owns(w,f).filter(p=>!p.recall).at(-1)||null;}
  function recall(w,f,pair){
    if(!pair||pair.recall)return false;
    pair.recall=true;
    for(const id of [pair.a,pair.b]){const p=findTarget(w,id);if(p&&!p.dead)w.ev("stickyRecall",{id:f.id,x:p.x,y:cy(p),room:p.room,slot:pair.slot});}
    return true;
  }
  function input(w,f,bits) {
    const previous=f.stickyInput||0,mask=bits&15,power=B.taunt|B.ability;
    f.stickyInput=bits;
    if(!available(w,f)){f.stickyHeld=0;f.stickyDir=0;f.stickyAim=0;f.stickyMode=0;f.stickyPreview=null;return bits&~power;}
    const mode=f.stickyMode||0,key=mode===1?B.taunt:mode===2?B.ability:0;
    if(key&&!(bits&key)){
      if(mode===1)throwNote(w,f,f.stickyAim||mask);
      else if(f.stickyHeld<hold){const p=target(w,f,f.stickyAim||mask,true);recall(w,f,p?.note||recent(w,f));}
      else if(f.stickyDir)choose(w,f,f.stickyDir);
      else recall(w,f,recent(w,f));
      f.stickyHeld=0;f.stickyDir=0;f.stickyAim=0;f.stickyMode=0;f.stickyPreview=null;
      return bits&~power;
    }
    if(!mode&&(bits&power&~previous)){
      f.stickyMode=bits&B.taunt?1:2;f.stickyHeld=0;f.stickyDir=0;f.stickyAim=mask;
    }
    if(f.stickyMode){
      f.stickyHeld=Math.min(hold,f.stickyHeld+1);
      if(mask&&directions.includes(mask)){
        if(f.stickyMode===2&&(mask&~previous))f.stickyDir=mask;
        if(f.stickyMode===1||f.stickyHeld<hold)f.stickyAim=mask;
      }
      const copy=f.stickyMode===1,slot=copy?freeSlot(w,f):-1;
      const p=copy?(slot>=0?target(w,f,f.stickyAim):null):f.stickyHeld<hold?target(w,f,f.stickyAim,true):null;
      f.stickyPreview=p?{id:p.id,x:p.x,y:cy(p),w:p.w,h:p.h,slot:copy?slot:p.note.slot}:null;
      return bits&~(power|(f.stickyHeld>=hold?15:0));
    }
    return bits&~power;
  }

  function botInput(w,f) {
    if(!available(w,f)){f.stickyBot=null;return null;}
    const plan=f.stickyBot;
    if(plan){
      const age=w.tick-plan.tick;
      if(plan.slot===-1||age>=hold+4){f.stickyBot=null;return 0;}
      return B.ability|(age>=hold?directions[plan.slot]:0);
    }
    if(w.tick%55!==f.seat%55||!["stand","air"].includes(f.state))return null;
    const enemy=w.fighters.find(o=>o.team!==f.team&&o.room===f.room&&FT.Fighter.alive(o)&&Math.abs(o.x-f.x)<180);
    if(!enemy)return null;
    const pair=owns(w,f).find(p=>!p.recall&&[w.prop(p.a),w.prop(p.b)].some(q=>q&&Math.abs(q.x-enemy.x)<120));
    if(!pair&&(freeSlot(w,f)<0||!target(w,f)))return null;
    if(!pair)f.face=Math.sign(target(w,f).x-f.x)||f.face;
    f.stickyBot={tick:w.tick,slot:pair?pair.slot:-1};
    return pair?B.ability:B.taunt;
  }

  function finish(w,pair,a,b,contact) {
    for(const p of [a,b]){
      if(!p)continue;
      delete p.note;
      if(p.stickyOwner){
        if(p.owner===pair.owner&&p.team===pair.team){
          p.owner=p.stickyOwner.owner;p.team=p.stickyOwner.team;p.armed=Math.max(0,p.stickyOwner.armed-(w.tick-p.stickyOwner.tick));
        }
        delete p.stickyOwner;
      }
    }
    if((!a||a.dead)&&b?.kind==="trombone"&&!b.dead){const owner=w.fighter(b.instrumentOwner);if(owner&&(!owner.tromb||owner.tromb===pair.a))owner.tromb=b.id;}
    if(a&&!a.dead&&b&&!b.dead){
      if(contact){
        a.hp=Math.min(a.hp,b.hp);
        a.vx=(a.vx+b.vx)/2;a.vy=(a.vy+b.vy)/2;
        for(const [id,tick] of Object.entries(b.hitT))a.hitT[id]=Math.max(tick,a.hitT[id]??-Infinity);
        w.ev("stickyMerge",{x:(a.x+b.x)/2,y:(cy(a)+cy(b))/2,room:a.room,slot:pair.slot});
      }
      if(b.carrier){const f=w.fighter(b.carrier);if(f?.carry?.id===b.id)FT.Fighter.dropCarry(w,f);}
      b.dead=true;
    }
    if(pair.kind==='net'){
      const original=w.nets.find(n=>n.id===pair.a);if(original)delete original.note;
      w.nets=w.nets.filter(n=>n.id!==pair.b);
      if(a)a.dead=true;if(b)b.dead=true;
    }
    if(pair.kind==="cushion"){
      const ca=w.cushions.find(c=>c.id===pair.a),cb=w.cushions.find(c=>c.id===pair.b);
      const live=a&&!a.dead?ca:b&&!b.dead?cb:null;
      for(const c of [ca,cb])if(c){delete c.note;delete c.recallBody;if(c!==live)c.spent=true;}
      if(live){const p=live===ca?a:b;Object.assign(live,{x:p.x,y:cy(p),room:p.room,ang:p.ang,fall:true,vx:p.vx,vy:p.vy,flight:0});}
      for(const p of [a,b])if(p)p.dead=true;
    }
    pair.done=true;
  }

  function drive(w,p,q,pair) {
    if(p.carrier){const f=w.fighter(p.carrier);if(f?.carry?.id===p.id)FT.Fighter.dropCarry(w,f);}
    const dx=dxRing(w,q.x,p.x);
    let dy=cy(q)-cy(p);
    // Try lifting over a low obstacle after direct pursuit stops closing the gap.
    if(pair.stall>36 && pair.stall%96<24 && Math.abs(dy)<45)dy-=65;
    const length=Math.hypot(dx,dy)||1;
    const desired=Math.min(25,Math.max(5,length*.35));
    const vx=dx/length*desired,vy=dy/length*desired;
    const delta=Math.hypot(vx-p.vx,vy-p.vy)||1, gain=Math.min(1,2.4/delta);
    p.vx+=(vx-p.vx)*gain;p.vy+=(vy-p.vy)*gain;
    const speed=Math.hypot(p.vx,p.vy);
    if(speed>25){p.vx*=25/speed;p.vy*=25/speed;}
    if(dy<-2){p.ground=null;p.grounded=false;}
    if(!p.stickyOwner || p.owner!==pair.owner || p.team!==pair.team)p.stickyOwner={owner:p.owner,team:p.team,armed:p.armed,tick:w.tick};
    p.rest0=0;p.armed=Math.max(p.armed,2);p.owner=pair.owner;p.team=pair.team;p.token=0;
  }

  function update(w,after) {
    for(const pair of w.stickyPairs){
      if(pair.kind==="net"&&!netPair(w,pair,after))continue;
      if(pair.kind==="cushion"&&!cushionPair(w,pair,after))continue;
      const a=w.prop(pair.a), b=w.prop(pair.b);
      if(!a || !b || a.dead || b.dead){finish(w,pair,a,b,false);continue;}
      if(a.frozen||b.frozen||w.roomPaused(a.room)||w.roomPaused(b.room))continue;
      if(!w.fighter(pair.owner)||offMap(a)||offMap(b)){finish(w,pair,a,b,false);continue;}
      if(!pair.recall)continue;
      if(touches(a,b,.65,w)&&clear(w,a.x,cy(a),a.x+dxRing(w,b.x,a.x),cy(b),[a,b])){finish(w,pair,a,b,true);continue;}
      if(after){
        const progress=Math.hypot(dxRing(w,a.x,pair.ax),cy(a)-pair.ay)+Math.hypot(dxRing(w,b.x,pair.bx),cy(b)-pair.by);
        const gap=Math.hypot(dxRing(w,a.x,b.x),cy(a)-cy(b));
        if(gap<(pair.best??Infinity)-2){pair.best=gap;pair.stall=0;}
        else pair.stall+=progress>.8?1:2;
        // A solid enclosure has no physical reunion path. Release its slot and clean up the copy.
        if(pair.stall>=720)finish(w,pair,a,b,false);
      }else{
        pair.ax=a.x;pair.ay=cy(a);pair.bx=b.x;pair.by=cy(b);
        drive(w,a,b,pair);drive(w,b,a,pair);
      }
    }
    w.stickyPairs=w.stickyPairs.filter(pair=>!pair.done);
  }

  function display(w,f) {
    return w.stickyReplica?(f.stickyDisplay||0):w.props.reduce((mask,p)=>p.kind==="stickyNote"&&!p.dead&&p.owner===f.id?mask|(1<<(Number(p.variant)+8)):mask,owns(w,f).reduce((mask,p)=>mask|(1<<(p.slot+(p.recall?8:0))),0));
  }
  // Eight distinct ink marks, one per colour, so the eight-colour system never depends on colour alone.
  function pattern(ctx,slot,cx,cy,s) {
    const h=s/2,u=Math.max(1,s*.14);ctx.save();ctx.translate(cx,cy);ctx.fillStyle=ctx.strokeStyle="#322532";ctx.lineWidth=u;ctx.lineCap="round";ctx.beginPath();
    switch(slot%8){
      case 0:ctx.arc(0,0,h*.42,0,7);ctx.fill();break;                                              // dot
      case 1:for(const k of [-.6,0,.6]){ctx.moveTo(-h,k*h);ctx.lineTo(h,k*h);}ctx.stroke();break;   // bars
      case 2:ctx.moveTo(-h,h);ctx.lineTo(h,-h);ctx.stroke();break;                                 // slash
      case 3:ctx.moveTo(-h,0);ctx.lineTo(h,0);ctx.moveTo(0,-h);ctx.lineTo(0,h);ctx.stroke();break;  // cross
      case 4:ctx.arc(0,0,h*.75,0,7);ctx.stroke();break;                                            // ring
      case 5:ctx.moveTo(0,-h);ctx.lineTo(h,h*.8);ctx.lineTo(-h,h*.8);ctx.closePath();ctx.fill();break; // triangle
      case 6:ctx.moveTo(0,-h);ctx.lineTo(h,0);ctx.lineTo(0,h);ctx.lineTo(-h,0);ctx.closePath();ctx.fill();break; // diamond
      default:ctx.moveTo(-h,h*.4);ctx.lineTo(-h*.5,-h*.4);ctx.lineTo(0,h*.4);ctx.lineTo(h*.5,-h*.4);ctx.lineTo(h,h*.4);ctx.stroke();  // zigzag
    }ctx.restore();
  }
  function notePath(ctx,w,h,fold) {
    const hw=w/2, hh=h/2, curl=Math.max(2,Math.min(fold,Math.min(hw,hh)-1));
    ctx.beginPath();
    ctx.moveTo(-hw,-hh);ctx.lineTo(hw,-hh);ctx.lineTo(hw,hh-curl);ctx.lineTo(hw-curl,hh);ctx.lineTo(-hw,hh);ctx.closePath();
  }
  function paper(ctx,x,y,size,slot) {
    const s=size, cx=x+s/2, cy=y+s/2, fold=Math.max(2,s*.24);
    ctx.save();ctx.translate(cx,cy);
    ctx.fillStyle='rgba(23,17,27,.30)';notePath(ctx,s+2,s+2,fold+1);ctx.translate(.9,1.3);ctx.fill();ctx.translate(-.9,-1.3);
    ctx.fillStyle=colors[slot];ctx.strokeStyle='#322532';ctx.lineWidth=1;notePath(ctx,s,s,fold);ctx.fill();ctx.stroke();
    pattern(ctx,slot,0,-s*.02,s*.62);
    ctx.fillStyle='rgba(255,255,255,.45)';ctx.beginPath();ctx.moveTo(s/2-fold,s/2);ctx.lineTo(s/2,s/2-fold);ctx.lineTo(s/2,s/2);ctx.closePath();ctx.fill();
    ctx.restore();
  }
  // Owner-only tracker metadata. No hidden fighters or unrelated props are sent.
  function tracks(w,f){
    if(!f||f.char!=="janny")return [];
    if(w.stickyReplica)return f.stickyTracks||[];
    return owns(w,f).filter(p=>!p.recall).flatMap(pair=>[pair.a,pair.b].map(id=>{
      const p=findTarget(w,id);if(!p||p.dead)return null;
      const carrier=p.carrier&&w.fighter(p.carrier),x=carrier&&Number.isFinite(p.cdx)?carrier.x+p.cdx:p.x,y=carrier&&Number.isFinite(p.cdy)?carrier.y+p.cdy:p.y;
      return {id,slot:pair.slot,kind:p.kind,variant:p.variant,school:p.school,x,y:y-p.h/2};
    }).filter(Boolean));
  }
  function selectedSlot(w,f){
    if(f.stickyDir)return directions.indexOf(f.stickyDir);
    return w.stickyReplica?(f.stickyRecent??-1):(recent(w,f)?.slot??-1);
  }
  function icon(ctx,t,x,y,size){
    if(t?.kind==="cushion"||t?.kind==="cushionBody"){
      const art=FT.CushionArt;if(!art)return false;const rows=art.inflated,k=size/Math.max(rows.length,rows[0].length);
      for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){const ink=art.palette[rows[j][i]];if(ink){ctx.fillStyle=ink;ctx.fillRect(x+(i-rows[0].length/2)*k,y+(j-rows.length/2)*k,k,k);}}return true;
    }
    const spr=t&&FT.PixCampus?.propSprite(t);if(!spr)return false;
    const cv=spr.cv,k=Math.min(size/cv.width,size/cv.height);
    ctx.imageSmoothingEnabled=false;ctx.drawImage(cv,x-cv.width*k/2,y-cv.height*k/2,cv.width*k,cv.height*k);return true;
  }
  function highlight(ctx,w,f,view,scale,W,H){
    if(!f||f.char!=="janny"||!view||!scale||!f.stickyMode)return;
    const p=f.stickyPreview,copy=f.stickyMode===1;
    const slot=copy?p?.slot:p?.slot??selectedSlot(w,f);
    if(slot==null||slot<0)return;
    const col=colors[slot], X=x=>(x-view.x)*scale,Y=y=>(y-view.y)*scale;
    const list=copy?[]:tracks(w,f).filter(t=>t.slot===slot);
    ctx.save();ctx.strokeStyle=col;ctx.lineWidth=1.6;
    if(list.length===2){
      const [a,b]=list;const ax=X(a.x),ay=Y(a.y),bx=X(b.x),by=Y(b.y);
      // Only show a connecting thread when both endpoints are on screen.
      if([ax,bx].every(x=>x>=0&&x<=W)&&[ay,by].every(y=>y>=0&&y<=H)){
        if(FT.Embodied?.active())FT.Embodied.thread(ctx,ax,ay,bx,by,col,w.tick);
        else{ctx.globalAlpha=.7;ctx.setLineDash([5,5]);ctx.lineDashOffset=-(w.tick%10);ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();ctx.setLineDash([]);}
      }
      ctx.globalAlpha=1;
      for(const t of list){const x=X(t.x),y=Y(t.y);if(x<0||x>W||y<0||y>H)continue;ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.stroke();}
    }
    if(p){const x=X(p.x),y=Y(p.y),hw=p.w*scale/2+5,hh=p.h*scale/2+5;if(x+hw>=0&&x-hw<=W&&y+hh>=0&&y-hh<=H){
      ctx.globalAlpha=1;ctx.lineWidth=2;for(const sx of [-1,1])for(const sy of [-1,1]){const a=x+sx*hw,b=y+sy*hh;ctx.beginPath();ctx.moveTo(a-sx*8,b);ctx.lineTo(a,b);ctx.lineTo(a,b-sy*8);ctx.stroke();}
      ctx.font='800 10px Arial';ctx.textAlign='center';ctx.strokeStyle='#282131';ctx.lineWidth=3;const label=copy?'COPY':'RECALL';ctx.strokeText(label,x,y-hh-7);ctx.fillStyle=col;ctx.fillText(label,x,y-hh-7);
    }}ctx.restore();
  }
  function freeSlotForView(w,f){if(!w.stickyReplica)return freeSlot(w,f);const m=display(w,f);return colors.findIndex((_,i)=>!(m&((1<<i)|(1<<(i+8)))));}
  function wheelAnchor(f,view,scale,W,H){
    if(!view||!scale||!f)return [W/2,H/2];
    const clamp=FT.util.clamp;
    return [clamp((f.x-view.x)*scale,88,Math.max(88,W-88)),clamp((f.y-(f.h||60)-view.y)*scale-60,100,Math.max(100,H-185))];
  }
  // The gameplay hold counter saturates at `hold`; animate from presentation time instead.
  const fanClock=new WeakMap();
  function wheel(ctx,w,f,x,y,key="E"){
    if(!f)return;
    if(f.char!=="janny"||f.stickyHeld<hold||f.stickyMode===1){fanClock.delete(f);return;}
    const mask=display(w,f)&255;if(!mask){fanClock.delete(f);return;}
    const list=tracks(w,f),selected=selectedSlot(w,f),em=FT.Embodied?.active(),tick=Number(w.tick)||0;
    let state=fanClock.get(f);
    if(!state||state.world!==w||tick<state.last||tick-state.last>20){state={world:w,born:tick,last:tick};fanClock.set(f,state);}
    state.last=tick;
    const open=em&&!FT.Embodied.reduced()?Math.min(1,(tick-state.born+1)/12):1,eo=1-Math.pow(1-open,3);
    const slots=[];for(let i=0;i<8;i++)if(mask&(1<<i))slots.push(i);
    if(!slots.length)return;
    const pivotY=y+12,stackLift=14*eo,noteW=30,noteH=32;
    ctx.save();ctx.font='800 10px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
    // Shared paper stack: the notes themselves become the interface rather than sitting on a dark wheel.
    for(let s=0;s<Math.min(3,slots.length);s++){
      ctx.save();ctx.translate(x+s*.8,y+3+s*.9);ctx.rotate((-0.14+s*.07)*(1-eo));ctx.globalAlpha=.32-.07*s;
      ctx.fillStyle='#f6f1e7';ctx.strokeStyle='rgba(32,26,36,.32)';ctx.lineWidth=1;notePath(ctx,noteW,noteH,6);ctx.fill();ctx.stroke();ctx.restore();
    }

    for(let idx=0;idx<slots.length;idx++){
      const i=slots[idx],angle=i*Math.PI/4;
      const chosen=i===selected,peel=(chosen?10:0)*eo,lift=(chosen?5:0)*eo,dist=8+(52+peel)*eo;
      const xx=x+Math.sin(angle)*dist,yy=y-Math.cos(angle)*dist+lift;
      const rot=(1-eo)*(-.32+idx*.05)+Math.sin(angle)*.08+(chosen?-0.08:0);
      ctx.save();
      if(eo>.05){ctx.strokeStyle='rgba(110,90,100,'+(.18+.18*eo)+')';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,pivotY-8);ctx.lineTo(xx,yy+8);ctx.stroke();}
      ctx.translate(xx,yy);ctx.rotate(rot);
      ctx.globalAlpha=Math.min(1,.72+.28*eo+(chosen?.06:0));
      ctx.fillStyle='rgba(23,17,27,.24)';notePath(ctx,noteW+2,noteH+2,7);ctx.translate(1.1,1.5);ctx.fill();ctx.translate(-1.1,-1.5);
      ctx.fillStyle=colors[i];ctx.strokeStyle=chosen?'#fff8e7':'#201a26';ctx.lineWidth=chosen?2.4:1.4;notePath(ctx,noteW,noteH,6);ctx.fill();ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,.56)';ctx.beginPath();ctx.moveTo(noteW/2-7,noteH/2);ctx.lineTo(noteW/2,noteH/2-7);ctx.lineTo(noteW/2,noteH/2);ctx.closePath();ctx.fill();
      const t=list.find(t=>t.slot===i);if(!icon(ctx,t,0,-5,18)){ctx.fillStyle='#2b2430';ctx.fillRect(-7,-8,14,2);ctx.fillRect(-7,-3,9,2);}ctx.fillStyle='#2b2430';ctx.font='900 9px Arial';ctx.fillText(labels[i],0,9);pattern(ctx,i,-9,-11,7);
      if(chosen){ctx.strokeStyle='rgba(255,248,231,.92)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-noteW/2+4,-noteH/2+5);ctx.lineTo(-noteW/2+4,noteH/2-10);ctx.stroke();}
      ctx.restore();
    }
    ctx.restore();
  }
  FT.Janny={input,botInput,update,target,place,throwNote,flight,choose,display,wheel,paper,colors,labels,directions,hold,tracks,selectedSlot,highlight,icon,recent,wheelAnchor};
})(globalThis);
