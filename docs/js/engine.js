(function (global) {
  "use strict";
  const R = global.FT_RULES, P = R.physics;
  const B = { LEFT: 1, RIGHT: 2, UP: 4, DOWN: 8, JUMP: 16, LIGHT: 32, HEAVY: 64, SPECIAL: 128, DODGE: 256 };
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const sign = Math.sign;
  const approach = (x, target, d) => x + clamp(target - x, -d, d);
  const overlaps = (a, b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
  function spawn(slot, stocks, fresh) {
    return { slot, x: R.starts[slot], y: fresh ? R.platforms[0].y : 84, vx: 0, vy: 0,
      face: slot % 2 ? -1 : 1, percent: 0, stocks, surface: fresh ? 0 : -1, jumps: 1,
      riseUsed: false, airDodge: false, dodge: 0, cooldown: 0, inv: fresh ? 0 : 96,
      hitlag: 0, stun: 0, hitDir: 0, attack: "", age: 0, hits: 0, drop: 0, ignoredPlatform: -1,
      coyote: fresh ? P.coyote : 0, jumpBuffer: 0, jumpAim: 0, buffered: 0, bufferAim: 0, bufferTime: 0,
      fastFall: false, previous: 0, respawn: 0, offline: false, input: 0, pose: "idle" };
  }
  function create(slots, training=false) {
    if (slots.length < 2 || slots.length > 4 || new Set(slots).size !== slots.length ||
        slots.some(i => !Number.isInteger(i) || i < 0 || i > 3)) throw Error("Choose two to four different seats.");
    return { tick: 0, phase: training ? "play" : "ready", countdown: training ? 0 : 120,
      time: R.matchTicks, training, overtime: false, winner: -1, players: slots.map(i => spawn(i,R.stocks,true)),
      eventId: 0, events: [] };
  }
  function emit(s, kind, p, extra={}) {
    s.events.push(Object.assign({ id: ++s.eventId, t: s.tick, kind, slot: p.slot, x: p.x, y: p.y-14 },extra));
    if (s.events.length > 16) s.events.shift();
  }
  function hurtbox(p) {
    return { x: p.x-P.halfWidth, y: p.y-P.bodyHeight, w: P.halfWidth*2, h: P.bodyHeight };
  }
  function activeBox(p) {
    const m = R.moves[p.attack];
    if (!m || p.age < m.startup || p.age >= m.startup+m.active) return null;
    const [x,y,w,h] = m.box;
    return { x: p.x+(p.face===1 ? x : -x-w), y:p.y+y, w, h };
  }
  function knockSpeed(move, percent) { return Math.min(21, move.base + move.growth * percent); }
  function chooseMove(p, key, input) {
    if (key===B.SPECIAL) return (input&B.UP) ? (p.riseUsed ? "" : "rise") : "burst";
    if (key===B.HEAVY) return (input&B.UP) ? "upSmash" : (input&B.DOWN) ? (p.surface<0 ? "spike" : "sweep") : "smash";
    return (input&B.UP) ? "upLight" : (input&B.DOWN) ? "downLight" : (p.surface<0 ? "aerial" : "jab");
  }
  function advance(p, input, presses) {
    const edge = (input & ~p.previous) | presses;
    p.previous=input; p.input=input;
    if (p.respawn || p.stocks<=0 || p.offline) return;
    const aim=(input|presses)&15;
    const dx=Number(!!(aim&B.RIGHT))-Number(!!(aim&B.LEFT));
    if (edge&B.JUMP) {p.jumpBuffer=P.buffer;p.jumpAim=aim;}
    const action=[B.DODGE,B.SPECIAL,B.HEAVY,B.LIGHT].find(key=>edge&key);
    if (action) { p.buffered=action; p.bufferAim=aim; p.bufferTime=P.buffer; }
    if (p.hitlag>0) { p.hitlag--; return; }
    if (p.inv>0) p.inv--;
    if (p.cooldown>0) p.cooldown--;
    if (p.drop>0 && --p.drop===0) p.ignoredPlatform=-1;
    if (p.surface>=0) p.coyote=P.coyote;
    else if (p.coyote>0) p.coyote--;
    if (p.stun===0 && !p.attack && p.dodge===0) {
      if (dx) p.face=dx;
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
        } else {
          const move=chooseMove(p,key,p.bufferAim);
          if (move) {
            if(actionX)p.face=actionX;
            p.attack=move; p.age=0; p.hits=0; p.inv=0; p.bufferTime=0;
            if (move==="rise") { p.riseUsed=true; p.surface=-1; p.coyote=0; p.vy=-1; p.fastFall=false; }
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
      const rate=grounded?P.accel:P.airAccel, speed=grounded?P.run:P.air;
      if (dx) p.vx=approach(p.vx,dx*speed*(p.attack && grounded?.24:1),rate);
      else p.vx*=grounded?P.friction:.971;
    }
    if (p.attack) {
      p.age++;
      const m=R.moves[p.attack];
      if (p.age===m.startup) {
        if (p.attack==="rise") { p.vy=-8.4; p.vx=p.face*.85; }
        if (p.attack==="burst") { p.vx=p.face*5.8; if(!grounded) p.vy*=.35; }
      }
      if (p.age>=m.startup+m.active+m.recovery) { p.attack=""; p.age=0; }
    }
    if (!grounded) {
      if (!p.stun && !p.dodge && (edge&B.DOWN) && p.vy>0) p.fastFall=true;
      const cap=p.fastFall?P.fastFall:P.fall;
      const gravity=P.gravity*(p.fastFall?1.8:1)*((p.input&B.JUMP)||p.vy>=0||p.stun||p.attack==="rise"?1:1.8);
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
        p.riseUsed=false; p.airDodge=false; p.fastFall=false;
      }
    }
    p.pose=p.stun?"hit":p.dodge?"dodge":p.attack|| (p.surface<0?(p.vy<0?"jump":"fall"):Math.abs(p.vx)>.7?"run":"idle");
  }
  function end(s, group) {
    s.phase="done"; s.winner=group[0]?.slot??-1;
  }
  function sudden(s, group) {
    if (group.length<2) { end(s,group); return; }
    s.overtime=true; s.phase="ready"; s.countdown=90; s.time=0;
    s.players.forEach(p=>{
      if (group.includes(p)) {Object.assign(p,spawn(p.slot,1,true)); p.percent=150;}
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
    for (const p of s.players) {
      if (p.respawn>0) {
        if (--p.respawn===0) Object.assign(p,spawn(p.slot,p.stocks,false));
        continue;
      }
      advance(p,(inputs[p.slot]||0)&511,(taps[p.slot]||0)&511);
    }
    // Collect first so simultaneous hits and four-way trades are independent of array order.
    const hits=[];
    for (const a of s.players) {
      if (!a.stocks || a.offline || a.respawn || !a.attack || a.stun) continue;
      const box=activeBox(a);
      if (!box) continue;
      for (const b of s.players) {
        if (a===b || !b.stocks || b.respawn || b.inv || b.offline || (a.hits&(1<<b.slot))) continue;
        if (overlaps(box,hurtbox(b))) { a.hits|=1<<b.slot; hits.push({a,b,move:R.moves[a.attack],face:a.face}); }
      }
    }
    for (const b of s.players) {
      const taken=hits.filter(h=>h.b===b); if (!taken.length) continue;
      b.percent=Math.min(999,b.percent+taken.reduce((n,h)=>n+h.move.damage,0));
      let vx=0,vy=0,maxLag=0;
      for (const h of taken) {
        const speed=knockSpeed(h.move,b.percent); vx+=h.face*h.move.vector[0]*speed; vy+=h.move.vector[1]*speed;
        maxLag=Math.max(maxLag,h.move.hitlag); h.a.hitlag=Math.max(h.a.hitlag,h.move.hitlag);
      }
      b.hitlag=Math.max(b.hitlag,maxLag); b.stun=Math.min(52,Math.round(6+Math.hypot(vx,vy)*1.6));
      b.vx=clamp(vx,-22,22); b.vy=clamp(vy,-22,22); b.surface=-1; b.coyote=0; b.attack=""; b.dodge=0;
      b.pose="hit"; b.fastFall=false; b.bufferTime=0; emit(s,"hit",b,{power:maxLag});
    }
    const wasAlive=s.players.filter(p=>p.stocks>0&&!p.offline);
    for (const p of wasAlive) {
      if (p.respawn) continue;
      if (p.x<R.blast.left || p.x>R.blast.right || p.y<R.blast.top || p.y>R.blast.bottom) {
        emit(s,"ko",p); if(!s.training) p.stocks--; p.attack=""; p.inv=0;
        if (p.stocks>0) p.respawn=55;
      }
    }
    if (s.training) return;
    const alive=wasAlive.filter(p=>p.stocks>0);
    if (alive.length===1) { end(s,alive); return; }
    if (!alive.length) { sudden(s,wasAlive); return; }
    if (!s.overtime && --s.time<=0) {
      const ranked=alive.slice().sort((a,b)=>b.stocks-a.stocks || a.percent-b.percent);
      const best=ranked[0]; const tied=ranked.filter(p=>p.stocks===best.stocks && p.percent===best.percent);
      if (tied.length>1) sudden(s,tied); else end(s,tied);
    }
  }
  function forfeit(s,slot) {
    const p=s.players.find(x=>x.slot===slot); if(!p || p.offline) return;
    p.offline=true; p.stocks=0; p.respawn=0; p.attack="";
    const active=s.players.filter(x=>x.stocks>0&&!x.offline); if(!s.training && s.phase!=="done" && active.length<2) end(s,active);
  }
  function bot(s,slot) {
    const p=s.players.find(x=>x.slot===slot);
    if(!p || !p.stocks || p.respawn || s.phase!=="play") return 0;
    const targets=s.players.filter(x=>x!==p && x.stocks && !x.respawn && !x.offline);
    targets.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
    const target=targets[0]; if(!target) return 0;
    const rhythm=s.tick+slot*11, off=p.x<112 || p.x>528;
    if (off || p.y>276) {
      const steer=p.x<320?B.RIGHT:B.LEFT;
      if(p.y>241 && p.vy>=0 && rhythm%7===0)
        return steer|B.UP|(p.jumps?B.JUMP:B.SPECIAL);
      return steer|(p.vy<0?B.JUMP:0);
    }
    const d=target.x-p.x, dy=target.y-p.y, dist=Math.abs(d);
    let mask=dist>17 ? (d>0?B.RIGHT:B.LEFT) : 0;
    if (dy< -28 && (p.surface>=0 || p.vy>=0&&p.jumps) && rhythm%15===0) mask|=B.JUMP;
    if (p.vy<0) mask|=B.JUMP;
    if(dy>20 && p.surface>0 && rhythm%19===0) mask|=B.DOWN|B.JUMP;
    if (dist<37 && Math.abs(dy)<42) {
      if(p.face!==sign(d) && d) mask|=d>0?B.RIGHT:B.LEFT;
      if(rhythm%29===0) mask|=B.HEAVY;
      else if(rhythm%12===0) mask|=B.LIGHT;
      if(dy< -13) mask|=B.UP;
      if(target.attack && rhythm%37===0) mask|=B.DODGE;
    } else if(dist<66 && Math.abs(dy)<24 && rhythm%46===0) mask|=B.SPECIAL;
    return mask;
  }
  global.FT = {B, R, create, step, bot, forfeit, hurtbox, activeBox, knockSpeed};
  if (typeof module !== "undefined") module.exports=global.FT;
})(globalThis);
