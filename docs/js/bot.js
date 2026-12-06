/* Independent CPU players. They read the same world state a player could see on screen
   (plus banner status from the HUD) and produce ordinary input bits — no special powers. */
(function (g) {
  "use strict";
  const FT = g.FT, { B, clamp, sign } = FT.util, C = FT.campus;
  const N = C.nav, IDX = C.navIndex;
  const adj = N.nodes.map(() => []);
  for (const e of N.edges) {
    const a = IDX[e.a], b = IDX[e.b];
    if (a === undefined || b === undefined) continue;
    const na = N.nodes[a], nb = N.nodes[b];
    const d = Math.hypot(na.x - nb.x, (na.y - nb.y) * 1.4);
    const extra = { walk: 0, door: 50, drop: 30, ladder: 90, lift: 260, skylight: 120, patch: 80 }[e.type] || 0;
    adj[a].push({ to: b, type: e.type, cost: d + extra });
    if (e.type !== "drop" && e.type !== "skylight" && e.type !== "patch") adj[b].push({ to: a, type: e.type, cost: d + extra });
  }
  const DIFF = { easy: { react: 12, guard: 0.45, combo: 0.55, aim: 0.6 }, normal: { react: 7, guard: 0.78, combo: 0.85, aim: 0.85 }, hard: { react: 3, guard: 0.94, combo: 0.97, aim: 0.98 } };

  function usable(w, e) {
    if (e.type === "skylight") return w.breaks[C.breakables.find(k => k.kind === "skylight" && Math.abs((k.x0 + k.x1) / 2 - N.nodes[e.to].x) < 900)?.id]?.broken ?? false;
    return true;
  }
  function path(w, from, to, jitter = 0) {
    const n = N.nodes.length, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), via = new Array(n);
    const done = new Uint8Array(n);
    dist[from] = 0;
    for (;;) {
      let u = -1, best = Infinity;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0 || u === to) break;
      done[u] = 1;
      for (const e of adj[u]) {
        let c = e.cost * (jitter ? 1 + (((u * 73856093) ^ (e.to * 19349663) ^ jitter) >>> 0) % 100 / 160 : 1);
        if (e.type === "skylight" || e.type === "patch") {
          const k = brkNear(w, N.nodes[u]);
          c += k && w.breaks[k.id].broken ? 0 : 600;
        }
        if (e.type === "door") {
          const d = doorBetween(N.nodes[u], N.nodes[e.to]);
          if (d && w.doorBlocked(d, Math.sign(N.nodes[e.to].x - N.nodes[u].x))) c += 2500; // barricaded: find another way
        }
        if (dist[u] + c < dist[e.to]) { dist[e.to] = dist[u] + c; prev[e.to] = u; via[e.to] = e.type; }
      }
    }
    if (!isFinite(dist[to])) return null;
    const out = []; let c = to;
    while (c !== from && c >= 0) { out.unshift({ node: c, type: via[c] }); c = prev[c]; }
    return out;
  }
  function brkNear(w, node) {
    let best = null, bd = 200;
    for (const k of C.breakables) { if (k.kind === "window") continue; const d = Math.abs((k.x0 + k.x1) / 2 - node.x) + Math.abs(k.y0 - node.y); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  function doorBetween(a, b) {
    return C.doors.find(d => Math.abs(d.y1 - a.y) < 10 && Math.abs(d.y1 - b.y) < 10 && Math.min(a.x, b.x) < d.x0 && Math.max(a.x, b.x) > d.x1);
  }
  function nearestNode(f) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < N.nodes.length; i++) {
      const n = N.nodes[i];
      if (C.areaId(n.room) !== f.room) continue;
      const dy = Math.abs(n.y - f.y);
      const d = Math.abs(n.x - f.x) + dy * 3 + (dy > 60 ? 600 : 0);
      if (d < bd) { bd = d; best = i; }
    }
    if (bd === Infinity) {
      for (let i = 0; i < N.nodes.length; i++) { const n = N.nodes[i]; const d = Math.abs(n.x - f.x) + Math.abs(n.y - f.y) * 2; if (d < bd) { bd = d; best = i; } }
    }
    return best;
  }
  function nodeFor(x, y, room) { return nearestNode({ x, y, room }); }

  class Bot {
    constructor(seat, diff = "normal", seed = 1) {
      this.seat = seat; this.d = DIFF[diff] || DIFF.normal;
      this.rng = FT.util.rng(seed * 7919 + seat * 31);
      this.aggr = 0.3 + this.rng() * 0.6;
      this.plan = null; this.goalKey = ""; this.repath = 0; this.queue = []; this.react = 0; this.stuck = 0; this.lastX = 0; this.mode = "attack";
      this.modeT = 0; this.wait = 0; this.held = 0; this.aggroT = 0; this.lastHp = 100;
    }
    // All actions are ordinary button inputs. Never write to fighter/world state.
    pulse(f, bits) { return bits & ~(f.held & (B.jump|B.dash|B.light|B.medium|B.heavy|B.grab|B.special|B.ability|B.interact|B.env|B.pass)); }
    think(w, f) {
      if (!f || !FT.Fighter.alive(f)) { this.plan=null; this.threatKey=""; return 0; }
      const P=FT.fighters[f.char], min=P.stop.minCharge;
      if(w.roomLocked(f.room)) return 0;
      if(f.frozen) return f.stopCharge>=min ? this.pulse(f,B.ability) : 0;
      if(f.hitstop>0) return f.held & B.guard;
      if(f.state==="netted") return this.pulse(f,w.tick%2?B.jump|B.light|B.medium|B.heavy:B.left|B.right|B.up|B.down);
      if(f.state==="grabbed"||f.state==="carried") return this.pulse(f,B.grab);
      if(f.state==="hold") return this.pulse(f,B.heavy);
      // Maintenance duct (reached only by human choice): crawl to the nearest drop grate and climb out.
      if(f.state==="vent")return 0;
      if(f.state==="crawl"){const g=(C.vents||[]).filter(v=>v.duct.room===f.room).sort((p,q)=>Math.abs(p.x-f.x)-Math.abs(q.x-f.x))[0];if(!g)return 0;const dx=g.x-f.x;return Math.abs(dx)<12?this.pulse(f,B.interact):(dx<0?B.left:B.right);}
      // Interiors: head for the depth door, crossing connecting passages (closet -> bathroom -> hall) when needed.
      const empty=!w.fighters.some(o=>o.team!==f.team&&o.room===f.room&&FT.Fighter.alive(o));
      // Pursuit across layers (aggressive bots only): follow a foe through the depth door and the closet passage, never into ducts.
      const lay=r=>C.rooms[r]?.layer||0,hidden=empty&&this.aggr>.4?w.fighters.filter(o=>o.team!==f.team&&FT.Fighter.alive(o)&&lay(o.room)===1&&o.room!==f.room):[];
      const nextTo=(a,b)=>(C.passages||[]).some(q=>(q.a===a&&q.b===b)||(q.b===a&&q.a===b));
      if(lay(f.room)===0&&hidden.length){const door=(C.backgroundDoors||[]).find(d=>d.a.room===f.room&&hidden.some(o=>o.room===d.b.room||nextTo(d.b.room,o.room)));
        if(door){const dx=door.a.x-f.x;return Math.abs(dx)<28&&f.grounded?this.pulse(f,B.interact):(dx<0?B.left:B.right)|(f.grounded&&w.tick%45===0?this.pulse(f,B.jump):0);}}
      const exit=(C.backgroundDoors||[]).find(d=>d.b.room===f.room),chase=lay(f.room)===1&&(C.passages||[]).find(q=>(q.a===f.room&&hidden.some(o=>o.room===q.b))||(q.b===f.room&&hidden.some(o=>o.room===q.a)));
      const pass=chase||!exit&&empty&&(C.passages||[]).find(q=>q.a===f.room);
      if(pass){const side=pass.b===f.room?-1:1,dx=pass.x+36*side-f.x,dir=dx<0?B.left:B.right;
        // A wooden slat or crate in the way is broken with ordinary attacks; jumps are retried until the lip is cleared.
        const moved=Math.abs(f.x-(this.lastX??f.x))>=.4;this.lastX=f.x;
        if(f.state==='attack')return dir;
        this.blocked=moved?0:(this.blocked||0)+1;
        if(this.blocked>10){this.tries=((this.tries||0)+1)%4;this.blocked=0;return dir|(this.tries<2?this.pulse(f,B.light):(f.grounded?this.pulse(f,B.jump):0));}
        if(moved)this.tries=0;
        return dir|(f.grounded&&w.tick%38===0?this.pulse(f,B.jump):0);}
      if(exit&&empty){const dx=exit.b.x-f.x;return Math.abs(dx)<28?this.pulse(f,B.interact):(dx<0?B.left:B.right)|(f.grounded&&w.tick%45===0?this.pulse(f,B.jump):0);}
      const sticky=P.sticky?FT.Janny.botInput(w,f):null;if(sticky!==null)return sticky;
      if(FT.Fighter.inHitstun(f)) {
        if(P.momentum&&!(f.woodRaw&B.taunt)&&Math.hypot(f.vx,f.vy)>5)return B.taunt;
        if(f.combo.hits>=3 && f.escapeCd<=0 && this.rng()<.15*this.d.combo) return this.pulse(f,B.dash);
        if(f.state==="tumble" && f.sf>=f.hs)return this.pulse(f,B.jump|this.di(f));
        if(f.vy>6 && w.supports(f,24).length && this.rng()<this.d.combo)return this.pulse(f,B.guard|this.di(f));
        return this.di(f);
      }
      const goal=this.chooseGoal(w,f), foe=this.closestFoe(w,f);
      if(P.momentum&&f.woodStored&&f.woodBank>0&&!(f.woodRaw&B.ability))return B.ability|(goal.x>f.x?B.right:B.left);
      if(P.momentum&&f.woodChain&&f.woodBeatAge>=15&&f.woodBeatAge<=19&&!(f.woodRaw&B.ability)&&goal.room===f.room&&Math.abs(goal.x-f.x)>110&&['stand','air','dash','airdash','woodexchange','squat','land'].includes(f.state)&&this.rng()<.75*this.d.aim){
        const dir=goal.x>f.x?B.right:B.left;
        return B.taunt|dir;
      }
      if(f.state==="slide" || f.state==="landroll") {
        const dir=sign(f.vx)||f.face, clear=!w.blockers({...f,state:"stand"},f.x-f.w/2,f.y-f.h+1,f.x+f.w/2,f.y-2,[]).length;
        const target=goal.room===f.room?sign(goal.x-f.x):dir;
        const continuing=!!this.slideObstacle && w.props.some(p=>p.id===this.slideObstacle&&FT.underpass(p)&&Math.abs(p.y-f.y)<12&&(p.x-f.x)*dir+p.w/2+f.w/2>0);
        if(!clear||continuing){const rev=P.powers!==false&&!f.carry&&f.banner<0&&(f.slideRev||w.tick>=(this.nextRev||0)&&(!foe||foe.d>280))&&f.stopCharge<P.stop.frames&&(f.slideRev||f.stopCharge<P.stop.minCharge)&&!w.stops.some(s=>s.owner===f.id);if(rev&&!f.slideRev)this.nextRev=w.tick+420;return B.down|(dir>0?B.right:B.left)|(rev?B.ability:0);}
        this.slideObstacle=0;
        const slope=f.ground,downhill=slope&&Number.isFinite(slope.y0)&&(slope.y1-slope.y0)*dir>0&&Math.abs(f.x-(dir>0?slope.x1:slope.x0))>35;
        const rev=f.slideRev&&f.stopCharge<P.stop.frames&&(!foe||foe.d>280)?B.ability:0;
        return (downhill&&target===dir&&Math.abs(goal.x-f.x)>45?B.down|(dir>0?B.right:B.left):0)|rev;
      }
      if(f.state==="woodcounter"||f.state==="woodreturn")return 0;
      if(f.state==="woodscooter"&&f.ground?.kind==="scooter"){
        if(foe&&foe.d<65 || goal.y<f.y-50)return this.pulse(f,B.jump|(goal.x>f.x?B.right:B.left));
        return 0;
      }
      if(f.state==="stopwind") {
        if(f.stopCharge>=P.stop.frames || (f.stopCharge>=min && foe && foe.d<260)) return 0;
        if(foe && foe.d<110) return 0; // release the watch, never use retired counter input
        return B.ability | (goal.room===f.room && Math.abs(goal.x-f.x)>40 ? (goal.x>f.x?B.right:B.left):0);
      }
      if(f.state==="climb" && !f.netClimb && w.climbs[f.ladder]?.kind==="rope")
        return goal.y>=f.y-18?this.pulse(f,B.jump|(goal.x>f.x?B.right:B.left)):B.up;
      if(f.state==="ledge" || f.state==="mantle")return B.up;
      if(f.state==="wallslide")return (f.wallSide>0?B.right:B.left)|B.up|(f.wallSpent?0:B.jump);
      if(f.state==="attack") return this.followup(w,f,foe);
      if(f.state==="climb" && f.netClimb){
        const n=w.nets.find(n=>n.id===f.netClimb);
        if(!n) return 0;
        if(f.y<=n.y0+37 || (goal.y>=f.y-15 && Math.abs(goal.x-f.x)>45)) return this.pulse(f,B.jump|(goal.x>f.x?B.right:B.left));
        return (goal.y<f.y-12?B.up:B.down) | (Math.abs(goal.x-f.x)>18?(goal.x>f.x?B.right:B.left):0);
      }
      if(!["stand","crouch","air","land","dash","guard","climb"].includes(f.state))return 0;
      const threat=this.threat(w,f);
      if(P.momentum&&!f.carry&&f.banner<0&&f.state!=="climb"&&threat&&!threat.grab&&threat.eta>=6&&threat.eta<=14&&!(f.held&B.special)&&this.d.guard>.8)return B.down|B.special;
      if(threat && !f.carry && f.banner<0 && f.state!=="climb") {
        if(this.threatKey!==threat.key){this.threatKey=threat.key;this.threatAt=w.tick;this.threatRoll=this.rng();}
        if(w.tick-this.threatAt>=this.d.react && this.threatRoll<this.d.guard){
          if(threat.grab) return this.pulse(f,B.dash|B.guard|(threat.x>f.x?B.left:B.right));
          // The old defensive counter is retired. Guard instead.
          return B.guard|(threat.low?B.down:0);
        }
      }else this.threatKey="";
      if(f.state==="guard")return 0;
      if(!f.carry&&f.banner<0&&!(f.held&B.interact)&&!threat&&w.cushions.some(c=>c.target===f.id&&!c.carrier&&!c.queued&&c.owner!==f.id&&c.room===f.room))return B.interact;
      if(P.powers!==false&&foe&&!f.carry&&f.banner<0){
        const c=w.cushions.find(c=>c.owner===f.id),d=foe.o;
        if(c&&!c.queued&&c.room===d.room&&Math.hypot(c.x-d.x,c.y-(d.y-30))<76&&Math.hypot(c.x-f.x,c.y-(f.y-30))>100)return this.pulse(f,B.down|B.special);
        if(!c&&f.grounded&&foe.d>130&&foe.d<270&&this.rng()<.008)return this.pulse(f,B.down|B.special);
      }
      if(f.banner<0 && !f.carry && w.opt.mode==="rivalry"){
        const b=w.banners.find(b=>!b.carrier && b.room===f.room && (b.team!==f.team || b.state!=="stand") && Math.abs(b.x-f.x)<45 && Math.abs(b.y-f.y)<55 && !b.frozen && !(b.lock>0&&b.lockTeam===f.team) && !(b.noCatchT>0&&b.noCatch===f.id));
        if(b){const dir=sign(b.x-f.x)||f.face;if(dir!==f.face)return dir>0?B.right:B.left;return this.pulse(f,B.grab);}
      }
      if(f.banner>=0){
        if(foe && foe.d<230 && f.stopCharge>=min && !w.stops.some(s=>s.owner===f.id))return this.pulse(f,B.ability);
        // A pass is an ordinary throw input, not a teleport. Use a clear same-floor lane.
        const d=sign(goal.x-f.x),receiver=w.fighters.find(o=>o.id!==f.id&&o.team===f.team&&FT.Fighter.alive(o)&&!o.frozen&&!o.heldBy&&!o.carry&&o.banner<0&&o.room===f.room&&Math.abs(o.y-f.y)<24&&(o.x-f.x)*d>100&&(o.x-f.x)*d<240);
        if(d&&receiver&&foe&&foe.d<135&&f.grounded&&f.state==="stand"&&!w.fighters.some(o=>o.team!==f.team&&FT.Fighter.alive(o)&&o.room===f.room&&Math.abs(o.y-f.y)<70&&(o.x-f.x)*d>10&&(o.x-receiver.x)*d<55)&&!w.blockers(f,Math.min(f.x,receiver.x)+18,f.y-72,Math.max(f.x,receiver.x)-18,f.y-6,[]).length)return this.pulse(f,B.pass|(d>0?B.right:B.left));
        // Avoid throwing the objective at opponents; prioritise an escape route.
        if(goal.kind==="home"&&foe&&foe.d<65&&f.grounded&&this.rng()<.35)return this.pulse(f,B.jump|(goal.x>f.x?B.right:B.left));
        return this.navigate(w,f,goal);
      }
      if(f.carry){
        if(f.carry.type==="cushion"){
          const c=w.cushions.find(q=>q.id===f.carry.id);
          // Throw the charge away from us and toward its owner or an opponent; never detonate while holding it.
          const target=foe?.o||w.fighter(c?.owner),dir=target&&target.id!==f.id?sign(target.x-f.x)||f.face:sign(goal.x-f.x)||f.face;
          return this.pulse(f,B.grab|(dir>0?B.right:B.left));
        }
        if(f.carry.type==="fighter")return this.pulse(f,B.grab);
        if(foe&&foe.d<260&&Math.abs(foe.o.y-f.y)<85){const dir=sign(foe.o.x-f.x)||f.face;if(dir!==f.face)return dir>0?B.right:B.left;return this.pulse(f,B.heavy);}
        const cargoSlide=this.slideApproach(w,f,goal.x,goal.y);if(cargoSlide!==null)return cargoSlide;
        if(w.opt.mode==="rivalry" && goal.kind!=="defend" && (!foe||foe.d>350))return this.pulse(f,B.grab);
      }
      if(!f.carry&&f.banner<0&&f.grounded&&f.state==="stand"&&(!foe||foe.d>100)&&goal.y>=f.y-40){
        const gear=w.props.find(p=>!p.dead&&!p.frozen&&!p.armed&&p.room===f.room&&((P.momentum&&p.kitOwner===f.id)||(P.powers!==false&&p.id===f.tromb))&&Math.abs(p.x-f.x)<48&&Math.abs(p.y-f.y)<24&&p.grounded&&FT.Fighter.canPickupProp(w,f,p));
        if(gear&&!(f.held&B.interact))return B.interact;
        const trap=w.cushions.find(c=>c.room===f.room&&!c.queued&&!c.carrier&&c.owner!==f.id&&(c.target===f.id||Math.hypot(c.x-f.x,c.y-(f.y-36))<40));
        if(trap&&!(f.held&B.interact))return B.interact;
      }
      if(P.powers!==false&&f.grounded&&f.state==="stand"&&f.stopCharge===0&&(!foe||foe.d>360)&&!w.stops.some(s=>s.owner===f.id)&&w.tick> (this.nextRev||0)){
        this.nextRev=w.tick+420;return this.pulse(f,B.ability);
      }
      const myStop=w.stops.find(s=>s.owner===f.id);
      if(myStop&&foe&&foe.d<260&&goal.kind!=="home")return this.pulse(f,this.stopPlay(w,f,foe.o));
      if(foe&&this.shouldFight(w,f,foe,goal)){const bits=this.fight(w,f,foe.o,foe.d);if(bits!==null)return this.pulse(f,bits);}
      return this.navigate(w,f,goal);
    }
    threat(w,f){
      const box={x0:f.x-f.w/2-8,x1:f.x+f.w/2+8,y0:f.y-f.h-4,y1:f.y+4};
      let best=null;const put=t=>{if(!best||t.eta<best.eta)best=t;};
      for(const o of w.fighters){
        if(o.team===f.team||o.room!==f.room||o.frozen||!FT.Fighter.alive(o))continue;
        if(o.state==="grab"&&Math.abs(o.x-f.x)<70&&Math.abs(o.y-f.y)<45&&(f.x-o.x)*o.face>=-8)put({key:`g${o.id}:${o.atkSerial}:${w.tick-o.sf}`,eta:Math.max(0,4-o.sf),x:o.x,grab:true});
        if(o.state!=="attack"||o.hitAny||o.hitIds?.includes(f.id))continue;
        const m=FT.fighters[o.char].moves[o.move];if(!m)continue;
        for(const h of (FT.moveHitboxes?FT.moveHitboxes(m):m.hit)){if(o.sf>h.f1)continue;const eta=Math.max(0,h.f0-o.sf);if(eta>20)continue;
          const shift=clamp(o.vx||0,-8,8)*Math.min(eta,8), r=FT.Fighter.hitRect({...o,x:o.x+shift},h);
          if(FT.util.overlap(r,box))put({key:`a${o.id}:${o.atkSerial}`,eta,x:o.x,low:h.guard==="low"});
        }
      }
      for(const p of w.props){if(!p.armed||p.carrier||p.frozen||p.room!==f.room||p.dead)continue;const owner=w.fighter(p.owner);if(owner&&owner.team===f.team)continue;
        for(let k=1;k<=14;k+=3){const x=p.x+p.vx*k,y=p.y+p.vy*k+.18*k*k;if(FT.util.overlap(box,{x0:x-p.w/2,x1:x+p.w/2,y0:y-p.h,y1:y})){put({key:`p${p.id}`,eta:k,x:p.x,projectile:true,mass:p.mass});break;}}
      }
      return best;
    }
    followup(w,f,foe){
      const P=FT.fighters[f.char],m=P.moves[f.move];
      if(!m||!f.hitAny||f.blocked||f.sf<m.s||!foe||foe.d>110)return 0;
      if(this.comboSerial!==f.atkSerial){this.comboSerial=f.atkSerial;this.comboRoll=this.rng();}
      if(this.comboRoll>this.d.combo)return 0;
      const step=P.pursuitRoute?.indexOf(f.move)??-1;
      if(step>=0 && step<P.pursuitRoute.length-1){
        if(this.d.combo>.9 && step===2 && this.comboRoll<.18 && f.airDash>0)return this.pulse(f,B.dash|B.up);
        return this.pulse(f,B.light);
      }
      const route=Object.values(P.autoRoutes).find(r=>r.includes(f.move)&&f.chain.length===r.indexOf(f.move)+1&&f.chain.every((v,i)=>v===r[i]));
      if(route&&route.indexOf(f.move)<route.length-1&&f.sf<m.s+m.a+7)return this.pulse(f,({1:B.light,2:B.medium,3:B.heavy})[m.lvl]);
      if(m.lvl<3 && !f.chain.includes(f.grounded?"5H":"jH"))return this.pulse(f,B.heavy);
      if(f.grounded&&m.jumpCancel&&foe.o.y<f.y-18)return this.pulse(f,B.jump|(foe.o.x>f.x?B.right:B.left));
      return 0;
    }
    di(f) { return this.rng() < 0.5 ? (f.vx > 0 ? B.left : B.right) | B.up : 0; }
    closestFoe(w, f) {
      let o = null, bd = Infinity;
      for (const x of w.fighters) {
        if (x.team === f.team || x.state === "dead" || x.state === "ko" || x.room !== f.room) continue;
        const d = Math.hypot(x.x - f.x, (x.y - f.y) * 1.5);
        if (d < bd) { bd = d; o = x; }
      }
      return o ? { o, d: bd } : null;
    }
    chooseGoal(w,f){
      if(w.opt.mode!=="rivalry") {const foe=this.closestFoe(w,f);return foe?{kind:"duel",x:foe.o.x,y:foe.o.y,room:foe.o.room}:{kind:"idle",x:f.x,y:f.y,room:f.room};}
      const my=w.banners[f.team],theirs=w.banners[1-f.team],home=C.stands[f.team],enemy=w.flagHomes[1-f.team];
      const homeGoal={kind:"home",x:home.x,y:0,room:w.roomAt(home.x,-30)};
      const raid={kind:"raid",x:enemy.x,y:enemy.y,room:w.roomAt(enemy.x,enemy.y-30)};
      if(theirs.carrier===f.id)return homeGoal;
      const mates=w.fighters.filter(o=>o.team===f.team&&FT.Fighter.alive(o)&&!o.heldBy&&o.banner<0);
      // Deterministic role allocation from public objectives and team positions. No shared omniscient state.
      const rank=(x,y,room)=>mates.slice().sort((a,b)=>metric(a,x,y,room)-metric(b,x,y,room)||a.seat-b.seat);
      const metric=(a,x,y,room)=>Math.abs(a.x-x)+Math.abs(a.y-y)*2+(a.room!==room?180:0)+(a.frozen?1200:0);
      if(my.state==="carried"||my.state==="dropped"||my.state==="thrown"){
        const c=my.carrier?w.fighter(my.carrier):my;
        if(c){const r=rank(c.x,c.y,c.room),i=r.indexOf(f);if(i>=0&&i<Math.max(1,Math.ceil(mates.length/2)))return {kind:my.carrier?"hunt":"recover",x:c.x,y:c.y,room:c.room,id:c.id};}
      }
      if(theirs.state==="carried"){
        const c=w.fighter(theirs.carrier);if(c){const dir=sign(home.x-c.x)||1;const r=rank(c.x,c.y,c.room),i=r.indexOf(f);return {kind:"escort",x:clamp(c.x+dir*(i===0?-70:120),C.areas[c.room].x0+30,C.areas[c.room].x1-30),y:c.y,room:c.room,id:c.id};}
      }
      if(theirs.state==="dropped"||theirs.state==="thrown")return {kind:"steal",x:theirs.x,y:theirs.y,room:theirs.room};
      if(mates.length>=3&&my.state==="stand"&&rank(home.x,0,homeGoal.room)[0]===f){
        // Defend only against an actual nearby intrusion; otherwise advance to midfield.
        const intrusion=w.fighters.find(o=>o.team!==f.team&&FT.Fighter.alive(o)&&Math.abs(o.x-home.x)<1700);
        if(intrusion)return {kind:"defend",x:intrusion.x,y:intrusion.y,room:intrusion.room,id:intrusion.id};
      }
      return raid;
    }
    shouldFight(w,f,foe,goal){
      if(goal.kind==="duel")return true;
      if(goal.kind==="hunt"&&foe.o.id===goal.id)return true;
      if(goal.kind==="escort"||goal.kind==="defend")return foe.d<240;
      if(goal.kind==="recover"||goal.kind==="steal")return foe.d<55&&Math.abs(goal.x-f.x)>65;
      return foe.d<75 || (foe.o.state==="netted"&&foe.d<135);
    }
    // ---------------------------------------------------------------- combat
    fight(w,f,o,dist){
      const dx=o.x-f.x,dy=o.y-f.y,adx=Math.abs(dx),dir=sign(dx)||f.face,forward=dir>0?B.right:B.left;
      const P=FT.fighters[f.char];
      if(o.state==="down"||o.state==="getup"||o.inv>0||o.spawnInv>0)return this.walkTo(w,f,o.x-dir*46,o.y,"walk");
      if(P.powers!==false&&f.stopCharge>=P.stop.minCharge&&!w.stops.some(s=>s.owner===f.id)&&Math.abs(dy)<85&&!(f.held&B.ability)){
        const protectedCast=adx>135&&adx<260&&!this.threat(w,f)&&Math.abs(o.vx||0)<P.dash.speed*.75;
        if((adx<160&&(w.banners[f.team].carrier===o.id||f.hp<35||o.state==="netted"))||protectedCast&&f.stopCharge>=180&&this.d.aim>.8)return B.ability;
      }
      const instrument=w.prop(f.tromb);
      if(instrument && FT.Fighter.canPickupProp(w,f,instrument) && instrument.room===f.room && instrument.grounded && !instrument.armed && Math.abs(instrument.x-f.x)<48 && Math.abs(instrument.y-f.y)<40 && !f.carry && f.banner<0 && adx>65 && !(f.held&B.interact))return B.interact;
      if(f.face!==dir)return forward;
      if(P.powers!==false&&instrument&&!instrument.dead&&!instrument.carrier&&!instrument.frozen&&!instrument.ext&&!instrument.slideRequest&&instrument.room===f.room&&!(f.held&B.special)){
        const angle=instrument.ang||0,tipDir=(instrument.flip?-1:1),dx=Math.cos(angle)*tipDir,dy=Math.sin(angle)*tipDir,tx=o.x-instrument.x,ty=o.y-o.h/2-(instrument.y-instrument.h/2),along=tx*dx+ty*dy,across=Math.abs(tx*dy-ty*dx);
        if(along>25&&along<88&&across<o.h*.45)return B.special;
      }
      const slide=this.slideApproach(w,f,o.x,o.y);if(slide!==null&&adx>60)return slide;
      if(P.momentum&&!(f.woodRaw&B.ability)){
        const bank=FT.Woodrow.bank(f);
        if(f.woodChain&&f.woodBeatAge>=15&&f.woodBeatAge<=19&&adx>85&&this.rng()<.7*this.d.aim)return B.taunt|forward|(dy<-70?B.up:0);
        if(!f.woodChain&&bank>f.mass*9&&adx>80&&adx<300&&this.rng()<.14*this.d.aim)return B.ability|forward|(dy<-70?B.up:0);
        if(!f.woodChain&&bank<f.mass*12&&Math.hypot(f.vx,f.vy)>9&&adx>110&&this.rng()<.08*this.d.aim)return B.taunt;
      }
      if(P.momentum&&adx<51&&Math.abs(dy)<35&&FT.Woodrow.bank(f)>45&&!(f.held&B.special)&&this.rng()<.22*this.d.aim)return B.special;
      if(P.momentum&&!f.grounded&&!f.woodUsed&&dy<-65&&f.vy>2&&!(f.held&B.special))return B.up|B.special|forward;
      if(P.momentum&&f.grounded&&adx>130&&adx<230&&Math.abs(dy)<40&&!w.props.some(p=>p.kind==="scooter"&&p.kitOwner===f.id)&&this.rng()<.035)return B.special|forward;
      if(o.state==="guard"&&o.grounded&&adx<53&&Math.abs(dy)<35)return B.grab;
      if(f.grounded && adx>18 && adx<46 && Math.abs(dy)<35 && this.rng()<.12*this.d.combo)return B.up|B.light;
      if(adx<105&&Math.abs(dy)<95){
        if(P.powers!==false&&(f.grounded||!f.lassoUsed)&&!w.nets.some(n=>n.owner===f.id)&&adx<75&&dy<5&&dy>-100&&this.rng()<.025*this.d.aim)return B.up|B.special|forward;
        const prefix=f.grounded?"":"j";let options=[];
        for(const [id,m] of Object.entries(P.moves)){
          if(m.autoOnly||!!m.air!==!f.grounded)continue;
          const button={L:B.light,M:B.medium,H:B.heavy}[id.slice(-1)];
          const d=id.replace(/^j/,"").slice(0,-1);const direction=d==="2"?B.down:d==="8"?B.up:d==="6"?forward:0;
          if(f.held&button)continue;
          const step=(m.motion||[]).reduce((sum,[a,b,v])=>sum+Math.max(0,Math.min(b,m.s)-a)*v,0);
          const tx=o.x+clamp(o.vx||0,-5,5)*Math.min(m.s,8),ty=o.y+clamp(o.vy||0,-5,5)*Math.min(m.s,7);
          const target={x0:tx-o.w/2,x1:tx+o.w/2,y0:ty-FT.Fighter.height(o),y1:ty};
          if(!(FT.moveHitboxes?FT.moveHitboxes(m):m.hit).some(h=>FT.util.overlap(FT.Fighter.hitRect({...f,x:f.x+dir*step},h),target)))continue;
          let score= m.hit[0].dmg*.65-m.s*.28+this.rng()*3;
          if(o.state==="attack")score-=m.s*.28;
          if(FT.Fighter.inHitstun(o)||o.state==="netted"||o.frozen)score+=m.lvl*2;
          if(m.hit[0].guard==="low"&&o.state==="guard"&&!o.crouch)score+=4;
          options.push({bits:button|direction,score});
        }
        options.sort((a,b)=>b.score-a.score);if(options.length)return options[0].bits;
      }
      if(adx>100&&adx<250&&Math.abs(dy)<55){
        if(P.powers!==false&&!f.tromb&&this.rng()<.035*this.d.aim)return B.special;
        if(P.powers!==false&&this.rng()<.055*this.d.aim)return B.special|forward;
        // Pick a nearby throwable only when a rival is still outside melee range.
        if(f.grounded&&w.props.some(p=>FT.Fighter.canPickupProp(w,f,p)&&!p.armed&&p.room===f.room&&(p.x-f.x)*dir>5&&(p.x-f.x)*dir<45&&Math.abs(p.y-f.y)<45)&&!w.fighters.some(a=>a!==f&&a.team===f.team&&a.room===f.room&&Math.abs(a.x-f.x)<65)&&this.rng()<.06)return B.grab;
      }
      if(dy<-70&&adx<100){if(P.momentum)return this.walkTo(w,f,o.x,o.y,"walk");return f.grounded?B.jump|forward:(f.jumps>0?B.jump|forward:B.up|forward);}
      if(!f.grounded&&f.state==="air"&&f.airDash>0&&adx>105&&adx<260&&Math.abs(dy)<60&&f.vy>=0&&!(f.held&B.dash)&&!w.blockers(f,Math.min(f.x,f.x+dir*100),f.y-f.h+1,Math.max(f.x,f.x+dir*100),f.y-2,[]).length)return forward|B.dash;
      if(adx>130&&f.grounded&&this.rng()<.10&&!w.blockers(f,Math.min(f.x,f.x+dir*75),f.y-f.h+1,Math.max(f.x,f.x+dir*75),f.y-2,[]).length)return forward|B.dash;
      return adx>32?this.walkTo(w,f,o.x,o.y,"walk"):0;
    }
    stopPlay(w, f, o) {
      // during her own stop: reposition next to the most important target and land one decisive hit
      const carrier = w.fighters.find(x => x.team !== f.team && x.room === f.room && w.banners[f.team].carrier === x.id) || o;
      const dx = carrier.x - f.x, face = sign(dx) || f.face;
      if (Math.abs(dx) > 70) return this.slideApproach(w,f,carrier.x,carrier.y)??(face > 0 ? B.right : B.left);
      if (f.face !== face) return face > 0 ? B.right : B.left;
      return (face > 0 ? B.right : B.left) | B.heavy;
    }
    // ---------------------------------------------------------------- navigation
    navigate(w, f, goal) {
      const key = goal.kind + ":" + goal.room + ":" + nodeFor(goal.x,goal.y,goal.room);
      const here = nearestNode(f);
      const dest = nodeFor(goal.x, goal.y, goal.room);
      if (key !== this.goalKey || !this.plan || --this.repath <= 0) {
        if (key !== this.goalKey) this.jitter = Math.floor(this.rng() * 1e6); this.goalKey = key; this.repath = 150; this.plan = path(w, here, dest, this.jitter) || []; this.step = 0; this.start = here;
        // skip a first waypoint that lies behind us on the way to the second
        while (this.plan.length >= 2 && this.plan[0].type === "walk") {
          const n0 = N.nodes[this.plan[0].node], n1 = N.nodes[this.plan[1].node];
          if (C.areaId(n0.room) !== f.room || C.areaId(n1.room) !== f.room || Math.abs(n0.y - f.y) > 40 || Math.abs(n1.y - n0.y) > 40) break;
          if (Math.abs(f.x - n1.x) <= Math.abs(n0.x - n1.x) + 10) { this.start = this.plan[0].node; this.plan.shift(); } else break;
        }
      }
      // same room as goal and no more edges needed: walk straight to it
      if (!this.plan.length || this.step >= this.plan.length) return this.walkTo(w, f, goal.x, goal.y, "walk");
      const nx = this.plan[this.step], node = N.nodes[nx.node];
      // advance when arrived
      if (f.room === C.areaId(node.room) && Math.abs(f.x - node.x) < (nx.type === "stair" ? 10 : 18) && Math.abs(f.y - node.y) < (nx.type === "stair" ? 3 : 40)) { this.step++; return this.navigate2(w, f, goal); }
      if (nx.type === "door" && f.room === C.areaId(node.room)) { this.step++; return this.navigate2(w, f, goal); }
      return this.edge(w, f, nx, node);
    }
    navigate2(w, f, goal) { if (this.step >= this.plan.length) return this.walkTo(w, f, goal.x, goal.y, "walk"); return this.edge(w, f, this.plan[this.step], N.nodes[this.plan[this.step].node]); }
    edge(w, f, nx, node) {
      const prev = this.step > 0 ? N.nodes[this.plan[this.step - 1].node] : N.nodes[this.start];
      switch (nx.type) {
        case "door": {
          const d = prev ? doorBetween(prev, node) : null;
          if (!d) return this.walkTo(w, f, node.x, node.y, "walk");
          const side = sign(((d.x0 + d.x1) / 2) - f.x);
          const st = w.doors[d.id];
          if (st.state === "open" || st.state === "swing") return side > 0 ? B.right : B.left;
          const standX = side > 0 ? d.x0 - 24 : d.x1 + 24;
          if (Math.abs(f.x - standX) > 22) return this.walkTo(w, f, standX, f.y, "walk");
          if (f.state === "door") return 0;
          this.tick2 = (this.tick2 || 0) + 1;
          if (FT.doorRule(d, "locked")) { const t = this.tick2 % 12; return t === 0 ? (side > 0 ? B.right : B.left) : t === 3 ? this.pulse(f, B.heavy) : 0; }   // locked: face it, hit it open
          if (w.doorBlocked(d, side) && this.tick2 % 60 === 0) { this.repath = 1; }
          return this.tick2 % 4 === 0 ? B.interact : 0;
        }
        case "stair": {
          const dx=node.x-f.x, dir=dx>0?B.right:B.left;
          // Route includes the turnaround landing; do not jump/drop through it.
          const downhill=node.y>f.y+15&&Math.abs(dx)>55&&f.grounded&&!f.carry&&f.banner<0&&f.ground&&["stairs","firestairs","bleachers"].includes(f.ground.kind)&&(f.ground.y1-f.ground.y0)*Math.sign(dx)>0;
          return (Math.abs(dx)>3?dir:0) | (node.y<f.y-2?B.up:node.y>f.y+2?B.down:0) | (downhill&&!(f.held&B.dash)?B.dash:0);
        }
        case "drop": {
          if (Math.abs(f.x - (prev ? prev.x : node.x)) > 20 && f.y < node.y - 40) return this.walkTo(w, f, prev ? prev.x : node.x, f.y, "walk");
          return f.grounded && f.y < node.y - 40 ? (this.alt() ? B.down | B.jump : B.down) : this.walkTo(w, f, node.x, node.y, "walk");
        }
        case "ladder": {
          const l = C.ladders.reduce((a, l) => (Math.abs((l.x0 + l.x1) / 2 - (prev ? prev.x : node.x)) < Math.abs((a.x0 + a.x1) / 2 - (prev ? prev.x : node.x)) ? l : a));
          const lx = (l.x0 + l.x1) / 2, up = node.y < f.y;
          if (f.state === "climb") return up ? B.up : B.down;
          if (Math.abs(f.x - lx) > 12) return this.walkTo(w, f, lx, f.y, "walk");
          return up ? B.up : B.down;
        }
        case "lift": {
          const li = C.lifts.findIndex(l => node.x > l.x0 - 20 && node.x < l.x1 + 20), l = C.lifts[li], st = w.lifts[li];
          const lx = (l.x0 + l.x1) / 2;
          const onLift = f.ground && f.ground.lift === li;
          if (onLift) { if (Math.abs(st.y - node.y) < 2) { this.step++; return 0; } return st.y === st.target && Math.abs(f.y - node.y) > 10 ? (this.alt() ? B.env : 0) : 0; }
          if (Math.abs(st.y - f.y) < 3) return this.walkTo(w, f, lx, f.y, "walk");
          // call the lift with the wall switch
          const sw = C.switches.find(s => s.lift === li && Math.abs(s.y - f.y) < 10);
          if (sw && Math.abs(f.x - sw.x) > 20) return this.walkTo(w, f, sw.x, f.y, "walk");
          return st.y === st.target && this.alt() ? B.env : 0;
        }
        case "skylight": case "patch": {
          const k = brkNear(w, prev || node);
          const kx = k ? (k.x0 + k.x1) / 2 : node.x;
          if (Math.abs(f.x - kx) > 20 && f.y < node.y - 100) return this.walkTo(w, f, kx, f.y, "walk");
          if (k && !w.breaks[k.id].broken) { return f.grounded ? B.jump : (f.vy > -1 ? B.down : 0); }
          return 0;
        }
        default: return this.walkTo(w, f, node.x, node.y, "walk");
      }
    }
    alt() { this.flip = !this.flip; return this.flip; }
    slideApproach(w,f,x,y){
      const P=FT.fighters[f.char],dir=sign(x-f.x),forward=dir>0?B.right:B.left;
      if(!dir||P.legacy||!f.grounded||f.carry?.type==="fighter"||Math.abs(y-f.y)>36)return null;
      const p=w.props.filter(p=>p.room===f.room&&FT.underpass(p)&&Math.abs(p.y-f.y)<8&&(p.x-f.x)*dir>0&&(p.x-f.x)*dir-p.w/2<78&&(x-p.x)*dir>p.w/2+f.w/2&&p.h-9>28).sort((a,b)=>Math.abs(a.x-f.x)-Math.abs(b.x-f.x))[0];
      if(!p||!FT.Carry.fitsUnder(f,w,p.h-9))return null;
      const gap=(p.x-f.x)*dir-(p.w+f.w)/2;
      if(gap>40&&Math.abs(f.vx)<P.run*.64)return forward;
      if(w.blockers({...f,state:"slide"},Math.min(f.x,p.x)+1,f.y-25,Math.max(f.x,p.x)-1,f.y-1,[]).length)return null;
      this.slideObstacle=p.id;
      if(f.state==="dash"||sign(f.vx)===dir&&Math.abs(f.vx)>P.run*.64)return forward|B.down;
      return forward|B.down|(f.held&B.dash?0:B.dash);
    }
    walkTo(w, f, x, y, mode) {
      const dx = x - f.x;
      let bits = Math.abs(dx) > 10 ? (dx > 0 ? B.right : B.left) : 0;
      const slide=this.slideApproach(w,f,x,y);if(slide!==null)return slide;
      const P=FT.fighters[f.char];
      if(P.momentum&&!f.carry&&f.banner<0&&y<f.y-85&&Math.abs(dx)<110&&!(f.held&B.special)){
        if(!f.grounded&&!f.woodUsed&&f.vy>-3)return bits|B.up|B.special;
        if(f.grounded&&f.state==="stand"&&!f.ground?.mass){
          const board=w.props.find(p=>p.kind==="springboard"&&!p.dead&&p.room===f.room&&p.grounded&&!p.armed&&(p.x-f.x)*(sign(dx)||f.face)>=0&&Math.abs(p.x-f.x)<100);
          if(board)return this.pulse(f,(board.x>f.x?B.right:B.left)|B.jump);
          return bits|B.up|B.special;
        }
      }
      // dash-run along long straight stretches
      if (Math.abs(dx) > 260 && f.grounded && ["stand","dash"].includes(f.state) && Math.abs(y - f.y) < 30 && !f.carry) bits |= B.dash;
      if (y < f.y - 30) bits |= B.up; else if (y > f.y + 30 && f.grounded && f.ground && typeof f.ground.id === "string" && Math.abs(x - f.x) < 140) bits |= B.down | (this.alt() ? B.jump : 0);
      // hop over furniture (and anyone standing in the way) instead of shoving into them
      if (f.grounded && (bits & (B.left | B.right))) {
        const slope=f.ground;
        if(!f.carry&&f.banner<0&&Math.abs(dx)>95&&slope&&["stairs","firestairs","bleachers"].includes(slope.kind)&&(slope.y1-slope.y0)*sign(dx)>0&&y>=f.y+15)return bits|B.down|(f.held&B.dash?0:B.dash);
        const dir = bits & B.right ? 1 : -1;
        if (w.fighters.some(o => o.team !== f.team && o.state !== "dead" && o.room === f.room && Math.abs(o.y - f.y) < 30 && (o.x - f.x) * dir > 0 && Math.abs(o.x - f.x) < 70)) bits |= B.jump;
        const prop=w.props.find(p=>p.room===f.room && !p.dead && p.block && !p.carrier && Math.abs(p.y-f.y)<20 && (p.x-f.x)*dir>0 && Math.abs(p.x-f.x)<p.w/2+36);
        if(prop){bits &= ~B.dash;bits|=prop.h<=FT.fighters[f.char].vaultHeight && Math.abs(f.vx)>3?B.up:B.jump;}
      }
      // unstick: jump over obstacles / furniture
      if (Math.abs(f.x - this.lastX) < 0.5 && bits & (B.left | B.right)) this.stuck++; else this.stuck = 0;
      this.lastX = f.x;
      if (this.stuck > 20 && f.grounded) { this.stuck = 0; bits |= B.jump; if (this.rng() < 0.3) this.repath = 1; }
      if (!f.grounded && this.stuck > 5 && f.jumps > 0 && f.vy > 0) bits |= B.jump;
      // a long way up with nothing to stand on: try deploying a net
      if (FT.fighters[f.char].powers!==false && y < f.y - 80 && Math.abs(dx)<95 && (f.grounded||!f.lassoUsed) && !w.nets.some(n=>n.owner===f.id) && f.state!=="climb" && this.rng()<.025) bits |= B.special | B.up;
      if(y<f.y-45 && w.nets.some(n=>n.team===f.team && n.room===f.room && n.age>=6 && f.x>=n.x0-20 &&
          f.x<=n.x1+20 && f.y>=n.y0 && f.y-f.h<=n.y1))bits|=B.up;
      // Avoid crossing visible enemy nets when a jump can clear their bottom edge.
      const net=w.nets.find(n=>n.team!==f.team&&n.room===f.room&&n.age>=6&&f.x>=n.x0-85&&f.x<=n.x1+85&&f.y>n.y0&&f.y-f.h<n.y1&&!n.escaped.includes(f.id));
      if(net&&f.grounded&&((dx>0&&f.x<net.x0)||(dx<0&&f.x>net.x1))){ if(Math.min(Math.abs(f.x-net.x0),Math.abs(f.x-net.x1))<55 && f.state==="stand"){const dir=dx>0?B.right:B.left;return f.face===sign(dx)?dir|B.heavy:dir;} if(f.y-f.h>=net.y1-12)bits &= ~B.jump; else if(Math.abs(dx)>100&&this.stuck<8)bits|=B.dash; }
      return bits;
    }
  }
  // Track-only drill opponent. Uses normal inputs, never writes fighter state.
  function echoDrill(w,f,target){
    if(!f||!target||!FT.Fighter.alive(f)||!FT.Fighter.alive(target)||f.frozen||w.roomLocked(f.room)||f.hitstop>0)return 0;
    const dx=target.x-f.x, toward=dx>=0?1:-1, speed=Math.abs(f.vx||0), dir=Math.sign(f.vx)||toward;
    const key=d=>d>0?B.right:B.left, run=d=>key(d)|B.dash;
    const held=f.woodRaw&B.ability, pulse=(d,attack=0)=>run(d)|(held?0:B.ability)|attack;
    if(FT.Fighter.inHitstun(f))return run(toward);
    if(f.woodStored&&f.woodBank>0)return pulse(toward);
    if(f.woodChain&&speed>=5.5){
      const away=dir!==toward, age=f.woodBeatAge||0, beat=age>=FT.MomentumRecursion.peak-1&&age<FT.MomentumRecursion.last;
      // Commit while facing the target; only reverse once the unfinished
      // hitbox is close enough to threaten them. No fabricated attacks.
      const close=Math.abs(dx),level=Math.abs(target.y-f.y)<65;
      if(!away&&speed>=24&&level){
        if(f.state==='attack'&&f.hitAny&&close<=12&&f.face===toward)return pulse(-dir);
        if(close<=speed+72&&close>=speed*.5&&['stand','air','land','squat','dash'].includes(f.state)&&!(f.held&B.light)&&!held&&!(w.residualTrails||[]).some(e=>e.ownerId===f.id&&Math.abs(e.x-f.x)<65))return run(dir)|B.light;
      }
      if(f.state==='attack')return run(dir);
      if(away&&Math.abs(dx)>155)return pulse(toward);
      if(beat&&!(f.woodRaw&B.taunt))return run(dir)|B.taunt;
      return run(dir);
    }
    if(f.woodBank>f.mass*6&&!held&&speed<6)return pulse(toward);
    if(speed>=8.5&&!(f.woodRaw&B.taunt))return B.taunt;
    return run(toward);
  }
  FT.Bot = Bot; FT.BotNav = { path, nearestNode }; FT.EchoDrill=echoDrill;
})(globalThis);
