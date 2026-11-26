(function (global) {
  "use strict";
  const R = global.FT_RULES, P = R.physics;
  const F = global.FTFighters || require("./fighters.js"), C = F.tempo;
  const Props = global.FTProps || require("./props.js");
  const B = { LEFT: 1, RIGHT: 2, UP: 4, DOWN: 8, JUMP: 16, LIGHT: 32, HEAVY: 64, ABILITY: 128, DODGE: 256, SPECIAL: 512 };
  const directionMask=B.LEFT|B.RIGHT|B.UP|B.DOWN;
  const actionMask=B.JUMP|B.LIGHT|B.HEAVY|B.ABILITY|B.DODGE|B.SPECIAL;
  const inputMask=directionMask|actionMask;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const sign = Math.sign;
  const approach = (x, target, d) => x + clamp(target - x, -d, d);
  const overlaps = (a, b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
  function spawn(slot, stocks, fresh, fighter) {
    return { slot, fighter, anim: 0, wind: 0, watch: 0, charges: C.blinkStock, recharge: 0,
      blinkLock: 0, follow: 0, setMark: false, x: R.starts[slot], y: fresh ? R.platforms[0].y : 84, vx: 0, vy: 0,
      face: slot % 2 ? -1 : 1, percent: 0, stocks, surface: fresh ? 0 : -1, jumps: 1,
      recoveryUsed: false, airDodge: false, dodge: 0, cooldown: 0, inv: fresh ? 0 : 96,
      hitlag: 0, stun: 0, hitDir: 0, attack: "", age: 0, hits: 0, drop: 0, ignoredPlatform: -1,
      coyote: fresh ? P.coyote : 0, jumpBuffer: 0, jumpAim: 0, buffered: 0, bufferAim: 0, bufferTime: 0,
      fastFall: false, previous: 0, respawn: 0, offline: false, input: 0, pose: "idle" };
  }
  function create(slots, training=false, roster={}) {
    if (slots.length < 2 || slots.length > 4 || new Set(slots).size !== slots.length ||
        slots.some(i => !Number.isInteger(i) || i < 0 || i > 3)) throw Error("Choose two to four different seats.");
    return { tick: 0, worldTick: 0, stop: null, thawGuard: 0, marks: [], markId: 0, props: [], propId: 0, phase: training ? "play" : "ready", countdown: training ? 0 : 120,
      time: R.matchTicks, training, overtime: false, winner: -1, players: slots.map(i => spawn(i,R.stocks,true,F.valid(roster[i]) ? roster[i] : F.defaultFor(i))),
      eventId: 0, events: [] };
  }
  function emit(s, kind, p, extra={}) {
    s.events.push(Object.assign({ id: ++s.eventId, t: s.tick, world: s.worldTick, kind, slot: p.slot, x: p.x, y: p.y-14 },extra));
    if (s.events.length > 16) s.events.shift();
  }
  function hurtbox(p) {
    return { x: p.x-P.halfWidth, y: p.y-P.bodyHeight, w: P.halfWidth*2, h: P.bodyHeight };
  }
  function moveFor(p, id=p.attack) { return F.names[p.fighter].moves[id]; }
  function activeBox(p) {
    const m = moveFor(p);
    if (!m?.box || p.age < m.startup || p.age >= m.startup+m.active) return null;
    const [x,y,w,h] = m.box;
    return { x: p.x+(p.face===1 ? x : -x-w), y:p.y+y, w, h };
  }
  function knockSpeed(move, percent) { return Math.min(21, move.base + move.growth * percent); }
  function chooseMove(p, key, input) {
    if(key===B.SPECIAL){
      const vertical=Number(!!(input&B.DOWN))-Number(!!(input&B.UP));
      if(vertical<0)return p.recoveryUsed?"":"upSpecial";
      if(vertical>0)return "downSpecial";
      if(!!(input&B.LEFT)!==!!(input&B.RIGHT))return "sideSpecial";
      return "neutralSpecial";
    }
    if (key===B.LIGHT && p.follow && !(input & (B.UP|B.DOWN))) return "blinkJab";
    if (key===B.HEAVY) return (input&B.UP) ? "upSmash" : (input&B.DOWN) ? (p.surface<0 ? "spike" : "sweep") : "smash";
    return (input&B.UP) ? "upLight" : (input&B.DOWN) ? "downLight" : (p.surface<0 ? "aerial" : "jab");
  }
  function seal(s,p) {
    if (!s.stop || s.stop.placed>=C.maxMarks) return;
    const upward = p.attack==="upLight" || p.attack==="upSmash";
    const low = ["spike","downLight","sweep"].includes(p.attack);
    s.marks.push({id:++s.markId, owner:p.slot, x:Math.round(p.x+(upward?5:23)*p.face),
      y:Math.round(p.y+(upward?-35:low?-5:-14)), delay:C.arm+C.beat*s.stop.placed, life:C.markLife});
    s.stop.placed++;
  }
  function resumeTime(s) {
    if (!s.stop) return;
    const p=s.players.find(f=>f.slot===s.stop.owner);
    if (p) emit(s,"thaw",p);
    s.stop=null; s.thawGuard=C.thawGuard;
  }
  function clearStock(s,p) {
    if(s.stop?.owner===p.slot) resumeTime(s);
    s.marks=s.marks.filter(m=>m.owner!==p.slot); s.props=s.props.filter(o=>o.owner!==p.slot); p.wind=0;
  }
  function startStop(s) {
    if(s.stop || s.thawGuard) return;
    const ready=s.players.filter(p=>p.wind===1 && p.stocks && !p.respawn && !p.offline && !p.stun);
    if(!ready.length) return;
    ready.sort((a,b)=>((a.slot-(s.tick%4)+4)%4)-((b.slot-(s.tick%4)+4)%4));
    const owner=ready[0];
    for (const p of s.players) if(p.wind){p.wind=0; if(p!==owner)p.watch=45;}
    owner.watch=C.watchCharge; owner.jumps=1;
    s.stop={owner:owner.slot,left:C.stop,placed:0}; seal(s,owner); emit(s,"stop",owner);
  }
  function updateAbility(p,s) {
    if(p.watch && !s.stop)p.watch--;
    if(p.wind>1)p.wind--;
    if(p.follow)p.follow--;
    if(p.blinkLock)p.blinkLock--;
    if(p.charges<C.blinkStock && --p.recharge<=0) {
      p.charges++; p.recharge=p.charges<C.blinkStock?C.blinkCharge:0;
    }
  }
  function blink(s,p,aim) {
    const dx=Number(!!(aim&B.RIGHT))-Number(!!(aim&B.LEFT));
    const dy=Number(!!(aim&B.DOWN))-Number(!!(aim&B.UP));
    const target=!dx&&!dy ? s.players.filter(f=>f!==p&&f.stocks&&!f.respawn&&!f.offline&&
      Math.hypot(f.x-p.x,f.y-p.y)<=C.blinkRange).sort((a,b)=>
        Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)||a.slot-b.slot)[0] : null;
    let tx,ty;
    if(target) {
      const side=sign(target.x-p.x)||p.face;
      tx=target.x+side*C.crossGap; ty=target.y;
    } else {
      const ax=dx||(!dy?p.face:0), length=Math.hypot(ax,dy)||1;
      tx=p.x+ax*C.blinkTravel/length; ty=p.y+dy*C.blinkTravel/length;
    }
    const ox=p.x, oy=p.y;
    const deck=R.platforms[0], solid={x:deck.x,y:deck.y,w:deck.w,h:deck.depth};
    const distance=Math.max(1,Math.ceil(Math.hypot(tx-ox,ty-oy)));
    for(let i=1;i<=distance;i++){
      const x=ox+(tx-ox)*i/distance,y=oy+(ty-oy)*i/distance;
      const body={x:x-P.halfWidth,y:y-P.bodyHeight,w:P.halfWidth*2,h:P.bodyHeight};
      if(overlaps(solid,body))break;
      p.x=x;p.y=y;
    }
    if(target)p.face=sign(target.x-p.x)||p.face;else if(dx)p.face=dx;
    p.surface=-1; p.coyote=0; p.vx=0; p.vy=0; p.fastFall=false;
    p.attack=""; p.age=0; p.hits=0; p.follow=12; p.blinkLock=C.blinkLock; p.inv=4;
    if(p.charges===C.blinkStock)p.recharge=C.blinkCharge;
    p.charges--; emit(s,"blink",p,{fromX:ox,fromY:oy,face:p.face});
  }
  function tryAbility(s,p,aim) {
    if(s.stop || p.wind || p.dodge || p.stun) return false;
    if(p.fighter==="lotte") {
      if(p.watch || s.thawGuard || p.attack)return false;
      p.wind=C.wind; p.inv=0; emit(s,"wind",p); return true;
    }
    if(p.blinkLock || !p.charges || (p.attack && !p.hits))return false;
    blink(s,p,aim); return true;
  }
  const sealMove={damage:8,base:2.9,growth:.043,vector:[.46,-.89],hitlag:3};
  function checkMarks(s,hits) {
    s.marks=s.marks.filter(m=>{
      if(m.delay>0){m.delay--;return true;}
      const owner=s.players.find(p=>p.slot===m.owner);
      if(!owner || !owner.stocks || owner.offline)return false;
      const caught=s.players.filter(p=>{
        if(p===owner || !p.stocks || p.respawn || p.offline || p.inv)return false;
        const h=hurtbox(p);
        return Math.hypot(m.x-clamp(m.x,h.x,h.x+h.w),m.y-clamp(m.y,h.y,h.y+h.h))<=C.radius;
      });
      for(const b of caught)hits.push({a:owner,b,move:sealMove,face:sign(b.x-m.x)||owner.face,trap:true});
      if(caught.length)emit(s,"seal",owner,{x:m.x,y:m.y});
      return !caught.length && --m.life>0;
    });
  }
  function advance(s, p, input, presses) {
    const edge = (input & ~p.previous) | presses;
    p.previous=input; p.input=input;
    if (p.respawn || p.stocks<=0 || p.offline) return;
    const aim=(input|presses)&directionMask;
    const dx=Number(!!(aim&B.RIGHT))-Number(!!(aim&B.LEFT));
    if (edge&B.JUMP) {p.jumpBuffer=P.buffer;p.jumpAim=aim;}
    const action=[B.DODGE,B.ABILITY,B.SPECIAL,B.HEAVY,B.LIGHT].find(key=>edge&key);
    if (action) { p.buffered=action; p.bufferAim=aim; p.bufferTime=P.buffer; }
    updateAbility(p,s);
    if (p.hitlag>0) { p.hitlag--; return; }
    p.anim++;
    if (p.inv>0) p.inv--;
    if (p.cooldown>0) p.cooldown--;
    if (p.drop>0 && --p.drop===0) p.ignoredPlatform=-1;
    if (p.surface>=0) p.coyote=P.coyote;
    else if (p.coyote>0) p.coyote--;
    if(p.bufferTime && p.buffered===B.ABILITY && tryAbility(s,p,p.bufferAim))p.bufferTime=0;
    if (p.stun===0 && !p.attack && !p.wind && p.dodge===0) {
      if (dx && !p.follow) p.face=dx;
      if (p.jumpBuffer>0) {
        if ((p.jumpAim&B.DOWN) && p.surface>0) {
          p.ignoredPlatform=p.surface; p.surface=-1; p.drop=14; p.coyote=0; p.y+=2; p.vy=1; p.jumpBuffer=0;
        } else if (p.surface>=0 || p.coyote>0 || p.jumps>0) {
          const first=p.surface>=0 || p.coyote>0;
          p.vy=first ? P.jump : P.doubleJump;
          if (!first) p.jumps--;
          p.surface=-1; p.coyote=0; p.jumpBuffer=0; p.fastFall=false;
        }
      }
      if (p.bufferTime>0) {
        const key=p.buffered;
        const actionX=Number(!!(p.bufferAim&B.RIGHT))-Number(!!(p.bufferAim&B.LEFT));
        if (key===B.DODGE) {
          if (!p.cooldown && (p.surface>=0 || !p.airDodge)) {
            p.dodge=12; p.inv=8; p.cooldown=40;
            if (p.surface<0) { p.airDodge=true; p.vy=((p.bufferAim&B.DOWN)?1:(p.bufferAim&B.UP)?-1:0)*3.5; }
            p.vx=actionX*4.5; p.bufferTime=0;
          }
        } else if(key!==B.ABILITY) {
          const move=chooseMove(p,key,p.bufferAim);
          const discOut=move==="neutralSpecial" && p.fighter==="ines" && s.props.some(o=>o.kind==="disc" && o.owner===p.slot);
          if (move && !discOut) {
            if(actionX)p.face=actionX;
            p.attack=move; p.age=0; p.hits=0; p.setMark=false; p.follow=0; p.inv=0; p.bufferTime=0;
          }
        }
      }
    }
    if (p.jumpBuffer>0) p.jumpBuffer--;
    if (p.bufferTime>0) p.bufferTime--;
    const grounded=p.surface>=0;
    if (p.stun>0) {
      p.stun--; p.vx+=dx*.045; p.vx*=.985;
    } else if (p.dodge>0) {
      p.dodge--; p.vx*=.96;
    } else {
      const rate=grounded?P.accel:P.airAccel, speed=(grounded?P.run:P.air)*F.names[p.fighter].speed;
      if (dx) p.vx=approach(p.vx,dx*speed*((p.attack || p.wind) && grounded?.24:1),rate);
      else p.vx*=grounded?P.friction:.971;
    }
    if (p.attack) {
      p.age++;
      const m=moveFor(p);
      const special=F.names[p.fighter].specials[p.attack];
      if(p.age===m.startup){
        if(special){
          emit(s,"special",p,{move:p.attack,face:p.face});
          if(m.prop)Props.release(s,p,m.prop);
          if(m.lift){
            p.recoveryUsed=true;p.surface=-1;p.coyote=0;p.fastFall=false;
            p.vy=-m.lift;p.vx=p.face*m.drift;
          }
        }else if(s.stop&&!p.setMark && p.attack!=="stompLand"){seal(s,p);p.setMark=true;}
      }
      if(p.age>=m.startup && p.age<m.startup+m.active){
        if(m.drive)p.vx=p.face*m.drive*(p.surface<0?.77:1);
        if(m.dive&&p.surface<0){p.vy=Math.max(p.vy,m.dive);p.vx*=.82;}
      }
      if (p.age>=m.startup+m.active+m.recovery) { p.attack=""; p.age=0; }
    }
    if (p.surface<0) {
      if (!p.stun && !p.dodge && !(edge&B.SPECIAL) && (edge&B.DOWN) && p.vy>0) p.fastFall=true;
      const cap=p.fastFall?P.fastFall:P.fall;
      const gravity=P.gravity*(p.fastFall?1.8:1)*((p.input&B.JUMP)||p.vy>=0||p.stun||p.attack==="upSpecial"?1:1.8);
      p.vy=p.vy>cap ? Math.max(cap,p.vy-.10) : Math.min(cap,p.vy+gravity);
    }
    const ox=p.x, oy=p.y;
    p.x+=p.vx; p.y+=p.vy;
    const stage=R.platforms[0];
    if (oy>stage.y+1 && oy-P.bodyHeight<stage.y+stage.depth && p.y>stage.y+1 && p.y-P.bodyHeight<stage.y+stage.depth) {
      if(ox+P.halfWidth<=stage.x && p.x+P.halfWidth>stage.x) {p.x=stage.x-P.halfWidth; p.vx=0;}
      if(ox-P.halfWidth>=stage.x+stage.w && p.x-P.halfWidth<stage.x+stage.w) {p.x=stage.x+stage.w+P.halfWidth; p.vx=0;}
    }
    if (p.vy<0 && oy-P.bodyHeight>=stage.y+stage.depth && p.y-P.bodyHeight<=stage.y+stage.depth &&
        p.x>stage.x-P.halfWidth+2 && p.x<stage.x+stage.w+P.halfWidth-2) {p.y=stage.y+stage.depth+P.bodyHeight; p.vy=0;}
    p.surface=-1;
    if (p.vy>=0) {
      let landing=-1;
      R.platforms.forEach((s,i)=>{
        if (i===p.ignoredPlatform || p.x<s.x-P.halfWidth+3 || p.x>s.x+s.w+P.halfWidth-3) return;
        if (oy<=s.y+.01 && p.y>=s.y && (landing<0 || s.y<R.platforms[landing].y)) landing=i;
      });
      if (landing>=0) {
        p.y=R.platforms[landing].y; p.vy=0; p.surface=landing; p.jumps=1;
        p.airDodge=false; p.fastFall=false; p.recoveryUsed=false;
      }
    }
    if(p.surface>=0 && p.attack==="downSpecial" && moveFor(p).dive && p.age>=moveFor(p).startup){
      p.attack="stompLand";p.age=1;p.vx*=.35;
      emit(s,"stomp",p,{y:p.y});
    }
    p.pose=p.stun?"hit":p.dodge?"dodge":p.wind?"wind":p.follow>7?"blink":p.attack|| (p.surface<0?(p.vy<0?"jump":"fall"):Math.abs(p.vx)>.7?"run":"idle");
  }
  function end(s, group) {
    s.phase="done"; s.winner=group[0]?.slot??-1;
  }
  function sudden(s, group) {
    if (group.length<2) { end(s,group); return; }
    s.stop=null; s.thawGuard=0; s.marks=[]; s.props=[];
    s.overtime=true; s.phase="ready"; s.countdown=90; s.time=0;
    s.players.forEach(p=>{
      if (group.includes(p)) {Object.assign(p,spawn(p.slot,1,true,p.fighter)); p.percent=150;}
      else { p.stocks=0; p.respawn=0; p.attack=""; }
    });
    emit(s,"sudden",group[0]);
  }
  function step(s, inputs=[], taps=[]) {
    if (s.phase==="done") return;
    s.tick++;
    if (s.phase==="ready") {
      if (--s.countdown<=0) s.phase="play";
      return;
    }
    if(!s.stop && s.thawGuard)s.thawGuard--;
    startStop(s);
    const frozen=!!s.stop;
    if(!frozen)s.worldTick++;
    for (const p of s.players) {
      if(frozen && p.slot!==s.stop.owner){
        p.previous=(inputs[p.slot]||0)&inputMask; p.input=p.previous; continue;
      }
      if (p.respawn>0) {
        if (--p.respawn===0) Object.assign(p,spawn(p.slot,p.stocks,false,p.fighter));
        continue;
      }
      advance(s,p,(inputs[p.slot]||0)&inputMask,(taps[p.slot]||0)&inputMask);
    }
    // Collect first so simultaneous hits and four-way trades are independent of array order.
    const hits=[];
    if(!frozen){
      checkMarks(s,hits);
      Props.advance(s,hits,hurtbox,overlaps,emit);
    }
    for (const a of s.players) {
      if (frozen || !a.stocks || a.offline || a.respawn || !a.attack || a.setMark || a.stun) continue;
      const box=activeBox(a);
      if (!box) continue;
      for (const b of s.players) {
        if (a===b || !b.stocks || b.respawn || b.inv || b.offline || (a.hits&(1<<b.slot))) continue;
        if (overlaps(box,hurtbox(b))) { a.hits|=1<<b.slot; hits.push({a,b,move:moveFor(a),face:a.attack==="stompLand"?(sign(b.x-a.x)||a.face):a.face}); }
      }
    }
    for (const b of s.players) {
      const taken=hits.filter(h=>h.b===b); if (!taken.length) continue;
      b.percent=Math.min(999,b.percent+taken.reduce((n,h)=>n+h.move.damage,0));
      let vx=0,vy=0,maxLag=0;
      for (const h of taken) {
        const speed=knockSpeed(h.move,b.percent); vx+=h.face*h.move.vector[0]*speed; vy+=h.move.vector[1]*speed;
        maxLag=Math.max(maxLag,h.move.hitlag); if(!h.trap)h.a.hitlag=Math.max(h.a.hitlag,h.move.hitlag);
      }
      b.hitlag=Math.max(b.hitlag,maxLag); b.stun=Math.min(52,Math.round(6+Math.hypot(vx,vy)*1.6));
      b.vx=clamp(vx,-22,22); b.vy=clamp(vy,-22,22); b.surface=-1; b.coyote=0; b.attack=""; b.dodge=0;
      if(b.wind){b.wind=0;b.watch=60;}
      b.pose="hit"; b.fastFall=false; b.bufferTime=0; emit(s,"hit",b,{power:maxLag});
    }
    const wasAlive=s.players.filter(p=>p.stocks>0&&!p.offline);
    for (const p of wasAlive) {
      if (p.respawn || frozen && p.slot!==s.stop?.owner) continue;
      if (p.x<R.blast.left || p.x>R.blast.right || p.y<R.blast.top || p.y>R.blast.bottom) {
        emit(s,"ko",p); clearStock(s,p); if(!s.training) p.stocks--; p.attack=""; p.inv=0;
        if (p.stocks>0) p.respawn=55;
      }
    }
    if(frozen && s.stop && --s.stop.left<=0)resumeTime(s);
    if (s.training) return;
    const alive=wasAlive.filter(p=>p.stocks>0);
    if (alive.length===1) { end(s,alive); return; }
    if (!alive.length) { sudden(s,wasAlive); return; }
    if (!frozen && !s.overtime && --s.time<=0) {
      const ranked=alive.slice().sort((a,b)=>b.stocks-a.stocks || a.percent-b.percent);
      const best=ranked[0]; const tied=ranked.filter(p=>p.stocks===best.stocks && p.percent===best.percent);
      if (tied.length>1) sudden(s,tied); else end(s,tied);
    }
  }
  function forfeit(s,slot) {
    const p=s.players.find(x=>x.slot===slot); if(!p || p.offline) return;
    clearStock(s,p); p.offline=true; p.stocks=0; p.respawn=0; p.attack="";
    const active=s.players.filter(x=>x.stocks>0&&!x.offline); if(!s.training && s.phase!=="done" && active.length<2) end(s,active);
  }
  function bot(s,slot) {
    const p=s.players.find(x=>x.slot===slot);
    if(!p || !p.stocks || p.respawn || s.phase!=="play") return 0;
    if(s.stop && s.stop.owner!==slot)return 0;
    const targets=s.players.filter(x=>x!==p && x.stocks && !x.respawn && !x.offline);
    targets.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
    const target=targets[0]; if(!target) return 0;
    const rhythm=s.tick+slot*11, off=p.x<112 || p.x>528;
    if (off || p.y>276) {
      const steer=p.x<320?B.RIGHT:B.LEFT;
      if(p.y>241 && p.vy>=0 && rhythm%7===0){
        if(p.jumps)return steer|B.JUMP;
        if(!p.recoveryUsed)return steer|B.UP|B.SPECIAL;
        if(!s.stop)return steer|B.UP|B.ABILITY;
      }
      if(s.stop?.owner===slot && p.y>220 && p.jumps && p.vy>=0)return steer|B.JUMP;
      return steer|(p.vy<0?B.JUMP:0);
    }
    const d=target.x-p.x, dy=target.y-p.y, dist=Math.abs(d);
    let mask=dist>17 ? (d>0?B.RIGHT:B.LEFT) : 0;
    if(s.stop?.owner===slot) {
      if(dist<32)mask=target.x>p.x?B.RIGHT:B.LEFT;
      if(rhythm%14===0)mask|=B.LIGHT;
      return mask;
    }
    if(p.fighter==="lotte" && !p.watch && !s.thawGuard && dist<77 && Math.abs(dy)<30 && rhythm%17===0)return B.ABILITY;
    if(p.fighter==="ines" && p.charges && !p.blinkLock && Math.abs(dy)<28 &&
      (p.attack&&p.hits || dist>27&&dist<78&&rhythm%18===0))return B.ABILITY;
    if(p.follow>5)return B.LIGHT;
    if(!p.attack && !p.stun && !p.wind){
      if(p.fighter==="lotte" && p.surface>=0 && dist<52 && Math.abs(dy)<24 && rhythm%83===0)return B.DOWN|B.SPECIAL;
      if(p.fighter==="ines" && dy>23 && dist<25 && p.surface<0 && rhythm%13===0)return B.DOWN|B.SPECIAL;
      if(Math.abs(dy)<22 && dist>48 && dist<125 && rhythm%61===0)return B.SPECIAL;
      if(Math.abs(dy)<17 && dist>18 && dist<47 && rhythm%31===0)return (d>0?B.RIGHT:B.LEFT)|B.SPECIAL;
    }
    if (dy< -28 && (p.surface>=0 || p.vy>=0&&p.jumps) && rhythm%15===0) mask|=B.JUMP;
    if (p.vy<0) mask|=B.JUMP;
    if(dy>20 && p.surface>0 && rhythm%19===0) mask|=B.DOWN|B.JUMP;
    if (dist<37 && Math.abs(dy)<42) {
      if(p.face!==sign(d) && d) mask|=d>0?B.RIGHT:B.LEFT;
      if(rhythm%29===0) mask|=B.HEAVY;
      else if(rhythm%12===0) mask|=B.LIGHT;
      if(dy< -13) mask|=B.UP;
      if(target.attack && rhythm%37===0) mask|=B.DODGE;
    }
    return mask;
  }
  global.FT = {B, R, directionMask, actionMask, inputMask, edition:3, create, step, bot, forfeit, hurtbox, activeBox, knockSpeed, moveFor, fighters:F.names, tempo:C};
  if (typeof module !== "undefined") module.exports=global.FT;
})(globalThis);
