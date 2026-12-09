/* FightTab authoritative simulation: fixed 60 Hz step shared by offline, LAN and online play.
   Rendering never changes state. All state is plain data so snapshots are cheap. */
(function (g) {
  "use strict";
  const FT = g.FT, U = FT.util, { clamp, sign, approach } = U;
  const C = FT.campus;
  const SUB = 7;
  // Overdrive traverses loose scenery, not combat hitboxes or architecture.
  const phaseStates=new Set(['stand','crouch','squat','land','air','dash','airdash','slide','landroll','attack','woodexchange']);
  const overdrivePhase=b=>b?.char==='dummy'&&b.seat!==undefined&&!b.frozen&&!b.heldBy&&!b.netTrap&&!b.carry&&phaseStates.has(b.state)&&!!(b.woodChain&&b.woodPassage&&!b.woodStored);
  // kind: [w, h, mass, material, hp, liftable, blocking, restitution, friction]
  const KINDS = {
    chair: [30, 36, 6, "wood", 46, 1, 0, 0.25, 0.5], desk: [64, 40, 18, "wood", 110, 1, 1, 0.15, 0.7],
    courtyardtable: [84, 48, 27, "metal", 180, 0, 1, 0.10, 0.82],
    book: [18, 8, 1, "paper", 18, 1, 0, 0.2, 0.6], can: [10, 16, 0.8, "can", 6, 1, 0, 0.3, 0.4],
    tray: [30, 5, 1, "plastic", 24, 1, 0, 0.35, 0.4], trashcan: [30, 42, 5, "metal", 70, 1, 0, 0.25, 0.5],
    cone: [24, 30, 1.5, "plastic", 50, 1, 0, 0.35, 0.5], ball: [14, 14, 1, "rubber", 999, 1, 0, 0.72, 0.08],
    lacrosse: [12, 12, 0.6, "rubber", 999, 1, 0, 0.8, 0.06],
    vending: [64, 110, 80, "metal", 320, 0, 1, 0.05, 0.9], locker: [40, 110, 50, "metal", 220, 0, 1, 0.05, 0.9],
    cart: [70, 50, 22, "metal", 200, 0, 1, 0.2, 0.06], bookcart: [60, 56, 20, "wood", 160, 0, 1, 0.2, 0.08],
    toolbox: [30, 20, 5, "metal", 120, 1, 0, 0.15, 0.6], robot: [44, 34, 10, "metal", 150, 1, 0, 0.2, 0.3],
    stand: [26, 56, 2, "metal", 60, 1, 0, 0.2, 0.5], easel: [34, 64, 4, "wood", 50, 1, 0, 0.2, 0.5],
    paint: [14, 18, 1.2, "can", 8, 1, 0, 0.25, 0.4],
    trombone: [70, 26, 5, "brass", 9999, 1, 0, 0.18, 1.1], led: [6, 6, 0.05, "glass", 9999, 0, 0, 0.35, 0.3],
    springboard: [50, 13, 9, "wood", 100, 0, 1, 0.18, 0.8],
    scooter: [48, 10, 5, "wood", 95, 0, 1, 0.18, 0.035],
    cushionBody: [24, 12, 1, "rubber", 999, 0, 0, .25, .45],
    stickyNote: [8, 8, 0.05, "paper", 1, 0, 0, 0, 0],
    debris: [10, 6, 0.4, "wood", 9999, 0, 0, 0.25, 0.6],
    // Non-Cannon slime bubble (slime.js): liftable, non-blocking, unbreakable, a soft rebound and grip.
    slime: [36, 36, 3, "rubber", 9999, 1, 0, 0.42, 0.22]
  };
  const STRENGTH = { glass: 60, wood: 150, plastic: 120, metal: 260, paper: 40, can: 30, brass: 9999, rubber: 9999, concrete: 9999 };
  // Breakable thresholds (impact = mass * speed). Below strength: no damage.
  const BREAK_STR = { window: 60, skylight: 170, floor: 140 };
  // Loose-object motion (Creator Engine Physics tab: physics.<field>). Same numbers as the original literals.
  const PHYS = { gravity: 0.6, ledGravity: 0.42, maxFall: 16, slide: 0.5, slideBase: 0.02, spillGrip: 0.15 };

  // Small LED projectiles and loose debris keep their own lightweight contact rules.
  const physicalProp = p => p && Object.prototype.hasOwnProperty.call(KINDS,p.kind) && p.kind !== "led" && p.kind !== "debris" && p.kind !== "stickyNote";
  const propCollider = p => physicalProp(p) && !p.dead && !p.carrier;
  // Upright furniture has a low-profile lane beneath the top; side-on legs are in the background.
  const underpass = p => !!(p && !p.dead && !p.carrier && p.grounded && !p.armed && ((p.kind==="desk" && Math.abs(Math.sin(p.ang||0))<.1)||(p.kind==="courtyardtable" && Math.cos(p.ang||0)>.995 && Math.abs(p.av||0)<.04 && Math.abs(p.vx||0)<1)));
  // A conservative rotated footprint, shared by simulation and guest rendering.
  function tromboneSize(ang, ext) {
    const l = ext ? 106 : 70, h = 26, c = Math.abs(Math.cos(ang)), sn = Math.abs(Math.sin(ang));
    return { w: l * c + h * sn, h: l * sn + h * c };
  }

  // The art places the bell at local (+3,-5), shifting by -18 when
  // extended. Keep the retracted centre as the fixed instrument anchor.
  // Two conservative pieces approximate the brass silhouette; the extra
  // length is only the narrow U-shaped slide, not a 26-unit-wide rectangle.
  function instrumentParts(p,x=p.x,y=p.y,ang=p.ang,ext=p.ext) {
    const size=tromboneSize(ang,ext),c=Math.cos(ang),sn=Math.sin(ang),flip=p.flip?-1:1,off=ext?18:0;
    const cy=y-size.h/2;
    return [[-35,-13,14,13],[-6,-11,ext?71:35,1]].map(([l,t,r,b])=>{
      const u=((l+r)/2-off)*flip,v=(t+b)/2;
      return {x:x+c*u-sn*v,y:cy+sn*u+c*v,hw:(r-l)/2,hh:(b-t)/2,c,sn};
    });
  }
  function partOverlaps(q,r) {
    const dx=(r.x0+r.x1)/2-q.x,dy=(r.y0+r.y1)/2-q.y,
      hw=(r.x1-r.x0)/2,hh=(r.y1-r.y0)/2,c=Math.abs(q.c),sn=Math.abs(q.sn);
    return Math.abs(dx)<hw+q.hw*c+q.hh*sn && Math.abs(dy)<hh+q.hw*sn+q.hh*c &&
      Math.abs(dx*q.c+dy*q.sn)<q.hw+hw*c+hh*sn && Math.abs(-dx*q.sn+dy*q.c)<q.hh+hw*sn+hh*c;
  }
  function instrumentOverlaps(p,r,x=p.x,y=p.y,ang=p.ang,ext=p.ext) {
    return instrumentParts(p,x,y,ang,ext).some(q=>partOverlaps(q,r));
  }
  function tipTouchesPart(x,y,r,q) {
    const dx=x-q.x,dy=y-q.y;
    return Math.hypot(Math.max(0,Math.abs(dx*q.c+dy*q.sn)-q.hw),Math.max(0,Math.abs(-dx*q.sn+dy*q.c)-q.hh))<=r;
  }
  const ROUND = new Set(["ball", "lacrosse", "slime"]);
  const quarterAngle = a => Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
  // Conservative continuous bounds: the sprite and its collision envelope agree at all angles.
  function propSize(kind, ang, ext=false, carried=false) {
    if(kind === "trombone") return tromboneSize(carried ? 0 : ang, ext);
    const k=KINDS[kind]; if(!k)return {w:1,h:1};
    if(carried || ROUND.has(kind) || !physicalProp({kind}))return {w:k[0],h:k[1]};
    const c=Math.abs(Math.cos(ang)),sn=Math.abs(Math.sin(ang));
    return {w:k[0]*c+k[1]*sn,h:k[0]*sn+k[1]*c};
  }
  // Impulse at a point, using rectangular inertia per unit mass. Grounded
  // cabinets resist tipping at their center of mass, not by an arbitrary axis lock.
  function propSpin(p, vx, vy, cx, cy) {
    const k=KINDS[p.kind]; if(!k||ROUND.has(p.kind))return 0;
    const rx=cx-p.x,ry=cy-(p.y-p.h/2);
    return clamp(8*(rx*vy-ry*vx)/(k[0]**2+k[1]**2),-.32,.32);
  }
  // Exact rotated-rectangle narrow phase for combat contact (movement remains
  // conservative AABB). This prevents a strike in an empty rotated corner.
  function propOverlaps(p,r){
    if(!physicalProp(p)||ROUND.has(p.kind)||p.kind==="trombone"||p.carrier)return true;
    const k=KINDS[p.kind],c=Math.cos(p.ang),sn=Math.sin(p.ang),
      dx=(r.x0+r.x1)/2-p.x,dy=(r.y0+r.y1)/2-(p.y-p.h/2),
      hw=(r.x1-r.x0)/2,hh=(r.y1-r.y0)/2;
    return Math.abs(dx*c+dy*sn)<=k[0]/2+hw*Math.abs(c)+hh*Math.abs(sn)&&
      Math.abs(-dx*sn+dy*c)<=k[1]/2+hw*Math.abs(sn)+hh*Math.abs(c);
  }
  function stableProp(p) {return propCollider(p)&&Math.abs(p.ang-quarterAngle(p.ang))<.13&&(p.frozen||Math.abs(p.av||0)<.045);}

  // Loose cargo needs its centre over a stable support, not just a sliver of contact.
  function cargoSupported(p,q){
    return stableProp(q)&&(q.grounded||q.frozen)&&Math.abs(p.x-q.x)<=q.w/2+0.5 &&
      Math.min(p.x+p.w/2,q.x+q.w/2)-Math.max(p.x-p.w/2,q.x-q.w/2)>=Math.min(6,p.w/3,q.w/3);
  }

  class World {
    constructor(opt = {}) {
      this.opt = Object.assign({ mode: "rivalry", seed: 1, captureLimit: 3, timeLimit: 8 * 60 * 60, respawn: 300,
        bannerReturn: 24 * 60, practice: false, friendlyFire: false }, opt);
      this.rng = U.rng(this.opt.seed);
      this.tick = 0; this.nextId = 1;
      this.fighters = []; this.yoPairs=[]; this.residualTrails=[]; this.props = []; this.stickyPairs = []; this.spills = []; this.stops = []; this.resumeRooms = {}; this.nets=[]; this.cushions=[];
      this.events = []; this.pings = [];
      const doorState=d=>({id:d.id,state:"closed",t:0,hp:FT.doorRule(d,"hp"),cd:0,dir:0,glass:true,open:0});
      this.backgroundDoors=(C.backgroundDoors||[]).map(doorState);
      this.doors = C.doors.map(doorState);
      this.breaks = C.breakables.map(b => ({ id: b.id, hp: b.hp, broken: false }));
      this.lifts = C.lifts.map(l => ({ id: l.id, y: l.yBot, target: l.yBot, v: 0 }));
      // Symmetric locations selected once per match. Seeded without consuming combat RNG.
      const location = this.opt.mode === "rivalry" ? ((Math.trunc(this.opt.seed || 0) % C.flagSpawns[0].length)+C.flagSpawns[0].length)%C.flagSpawns[0].length : 0;
      this.flagHomes = C.flagSpawns.map(p => p[location]);
      this.banners = this.flagHomes.map((s, t) => ({ kind: "banner", w: 16, h: 72, mass: 3, ang: 0, team: t, state: "stand", x: s.x, y: s.y, vx: 0, vy: 0, carrier: 0, timer: 0, lock: 0, lockTeam: -1, room: this.roomAt(s.x, s.y - 30), grounded: true }));
      this.match = { score: [0, 0], time: this.opt.timeLimit, over: false, winner: -1, reason: "", caps: [] };
      this.staticPlats = C.plats.map((p, i) => Object.assign({ id: "p" + i }, p));
      this.anchors=this.buildAnchors();
      this.climbs=C.ladders.concat(C.anchors.filter(a=>a.kind==="rope").map(a=>({src:a,
        x0:a.x-6,x1:a.x+6,y0:a.y-365,y1:0,kind:"rope"})));
      this.grid = this.buildGrid();
      // `home` = index in the layout list (C.props), so the Creator Engine can move a placed object and its saved spot.
      // Entries with `off` (removed) or `gone` (an editor-added object that was undone) are skipped.
      if (!this.opt.noProps) C.props.forEach((p, i) => !p.off && !p.gone && this.addProp(p.kind, p.x, p.y, { variant: p.variant, home: i, ...(p.kind === "courtyardtable" ? {school:p.school} : {}) }));
    }
    // ---------- setup ----------
    buildGrid() {
      const grid = new Map(), cell = 256;
      C.solids.forEach((s, i) => {
        for (let c = Math.floor(s.x0 / cell); c <= Math.floor(s.x1 / cell); c++) {
          if (!grid.has(c)) grid.set(c, []); grid.get(c).push(i);
        }
      });
      return { cell, map: grid };
    }
    buildAnchors() {
      const a = C.anchors.map(o => ({ x: o.x, y: o.y, kind: o.kind }));
      for (const p of C.plats) if (p.y0 === p.y1 && !["bleachers", "stairs", "firestairs", "car"].includes(p.kind)) {
        a.push({ x: p.x0 + 6, y: p.y0 - 2, kind: "edge" }, { x: p.x1 - 6, y: p.y0 - 2, kind: "edge" });
      }
      for (const l of C.ladders) a.push({ x: (l.x0 + l.x1) / 2, y: l.y0 + 8, kind: "ladder" });
      return a;
    }
    addProp(kind, x, y, extra = {}) {
      const k = KINDS[kind]; if (!k) return null;
      const p = { id: this.nextId++, kind, x, y, vx: 0, vy: 0, ang: 0, av: 0, w: k[0], h: k[1], mass: k[2], mat: k[3], hp: k[4],
        lift: !!k[5], block: !!k[6], rest: k[7], fric: k[8], owner: 0, team: -1, armed: 0, grounded: false, ground: null,
        carrier: 0, room: this.roomAt(x, y - k[1] / 2), personal: 0, life: 0, hitT: {}, volley: 0, token: 0, variant: extra.variant || "", ext: false, rest0: 0 };
      Object.assign(p, extra);
      if(extra.ang!==undefined)Object.assign(p,propSize(kind,p.ang,p.ext,!!p.carrier));
      this.props.push(p); return p;
    }
    addFighter(o) {
      const prof = FT.fighters[FT.characterId(o.char)];
      const sp = C.spawns[o.team][o.seat % 8];
      const f = {
        id: this.nextId++, seat: o.seat, team: o.team, name: o.name || prof.name, char: prof.id, cpu: !!o.cpu, human: !!o.human,
        x: sp.x, y: sp.y, vx: 0, vy: 0, w: prof.w, h: prof.h, mass: prof.mass, face: o.team ? -1 : 1, grounded: true, ground: null,
        room: this.roomAt(sp.x, -40), hp: prof.hp, state: "stand", sf: 0, move: "", hitIds: [], hitAny: false, chain: [], atkSerial: 0,
        hs: 0, hitstop: 0, inv: 0, armorT: 0, jumps: prof.airJumps, airDash: 1, lassoUsed: false, fastFall: false,
        combo: { hits: 0, used: {}, wb: false, gb: false, by: 0, grav: 1, dmg: 0 }, kd: false, trip: false, wbFlag: false, gbFlag: false, slamOk: false,
        escapeCd: 0, slamCd: 0, tromb: 0,
        stopCharge: 0, woodBank: 0, woodBankAngle: null, carry: null, heldBy: 0, holdT: 0, door: null, doorLock: 0, doorLockId: -1,
        drop: null, dropT: 0, guardT: 0, parryCd: 0, respawn: 0, spawnInv: 0, ladder: -1, held: 0, prevHeld: 0, buf: {}, pdir: {},
        stairBias: 0, hitstunAttacker: 0, stats: { kos: 0, downs: 0, caps: 0, returns: 0, dmg: 0, steals: 0 }, banner: -1,
        lastHitBy: 0, frozen: false, label: o.label || "", school: o.team, uniform: o.uniform ?? o.team, color: o.color ?? o.seat
      };
      this.fighters.push(f); return f;
    }
    // ---------- queries ----------
    roomAt(x, y) {
      if(C.track)return 0;
      const R = C.rooms;
      for (let i = 0; i < R.length; i++) { const r = R[i]; if (x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1) return C.areaId(i); }
      return -1;
    }
    fighter(id) { return this.fighters.find(f => f.id === id); }
    prop(id) { return this.props.find(p => p.id === id); }
    ev(t, o = {}) { o.t = t; o.tick = this.tick; this.events.push(o); }
    isFrozen(b) { return b.frozen; }
    stopIn(room) { return this.stops.find(s => s.room === C.areaId(room)); }
    plats() {
      const out = this.staticPlats.slice();
      C.lifts.forEach((l, i) => out.push({ id: "lift" + i, x0: l.x0, x1: l.x1, y0: this.lifts[i].y, y1: this.lifts[i].y, kind: "lift", lift: i }));
      return out;
    }
    // Everything a body cannot pass through horizontally/vertically.
    blockers(b, x0, y0, x1, y1, out) {
      out.length = 0;
      if(C.track&&y0<400&&y1>0)out.push({x0:-Infinity,x1:Infinity,y0:0,y1:400,type:"solid",ref:C.trackFloor});
      const cell = this.grid.cell, seen = this._seen || (this._seen = new Set()); seen.clear();
      for (let c = Math.floor(x0 / cell); c <= Math.floor(x1 / cell); c++) {
        const list = this.grid.map.get(c); if (!list) continue;
        for (const i of list) {
          if (seen.has(i)) continue; seen.add(i);
          const s = C.solids[i];
          if (s.x0 < x1 && s.x1 > x0 && s.y0 < y1 && s.y1 > y0) out.push({ x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1, type: "solid", ref: s });
        }
      }
      for (const d of C.doors) {
        const st = this.doors[d.id];
        if (st.state === "closed" && d.x0 < x1 && d.x1 > x0 && d.y0 < y1 && d.y1 > y0) out.push({ x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1, type: "door", ref: d });
      }
      for (const k of C.breakables) {
        if (!this.breaks[k.id].broken && k.x0 < x1 && k.x1 > x0 && k.y0 < y1 && k.y1 > y0) out.push({ x0: k.x0, y0: k.y0, x1: k.x1, y1: k.y1, type: "break", ref: k });
      }
      for (const l of C.lifts) {
        const y=this.lifts[l.id].y;
        if(l.x0<x1&&l.x1>x0&&y<y1&&y+10>y0)out.push({x0:l.x0,x1:l.x1,y0:y,y1:y+10,type:"lift",ref:{id:"lift"+l.id,kind:"lift",lift:l.id,x0:l.x0,x1:l.x1,y0:y,y1:y}});
      }
      for (const p of this.props) {
        if (p === b || p.dead || p.carrier || (!p.block && !((physicalProp(b)||b?.bodyThrow) && propCollider(p)))) continue;
        const low=b?.state==="slide" || b?.state==="landroll";
        const bottom=low && underpass(p) && (b.state!=="slide"||!FT.Carry||FT.Carry.fitsUnder(b,this,p.h-9))?p.y-p.h+9:p.y;
        const px0 = p.x - p.w / 2, px1 = p.x + p.w / 2, py0 = p.y - p.h;
        if (px0 < x1 && px1 > x0 && py0 < y1 && bottom > y0) out.push({ x0: px0, y0: py0, x1: px1,y1:bottom,type: "prop", ref: p });
      }
      return out;
    }
    rideable(f,p) {
      if(f.seat===undefined||!p||p.dead||p.carrier)return false;
      if(p.frozen && !f.frozen && this.stops.some(s=>s.owner===f.id&&s.room===p.room&&s.t>0))return true;
      if(p.frozen||["led","debris","ball","lacrosse","cone","stand","easel","slime"].includes(p.kind))return false;
      return p.w>=18&&stableProp(p);
    }
    propTops(b,lo,hi) {
      if(b.seat===undefined||overdrivePhase(b))return [];
      return this.props.filter(p=>this.rideable(b,p)&&b.x+b.w/2-2>p.x-p.w/2&&b.x-b.w/2+2<p.x+p.w/2&&p.y-p.h>=lo&&p.y-p.h<=hi).map(p=>({y:p.y-p.h,ref:p,kind:"prop"}));
    }
    surfaceY(p, x) { if (p.x1 === p.x0) return p.y0; const t = clamp((x - p.x0) / (p.x1 - p.x0), 0, 1); return p.y0 + (p.y1 - p.y0) * t; }
    // Supports under a body within a vertical window (for walking along slopes/stairs/lifts).
    supports(b, range) {
      const res = [], hw = b.w / 2 - 2;
      const list = this.blockers(b, b.x - hw, b.y - range, b.x + hw, b.y + range, this._sup || (this._sup = []));
      for (const s of list) if (s.y0 >= b.y - range && s.y0 <= b.y + range && !(b.seat!==undefined&&s.type==="prop") && !(physicalProp(b)&&s.type==="prop"&&!cargoSupported(b,s.ref))) res.push({ y: s.y0, ref: s.ref, kind: s.type });
      res.push(...this.propTops(b,b.y-range,b.y+range));
      for (const p of this.plats()) {
        if (b.x < p.x0 || b.x > p.x1) continue;
        if (p.kind!=="lift" && b.drop && b.drop === p.id && b.dropT > 0) continue;
        const y = this.surfaceY(p, b.x);
        if (y >= b.y - range && y <= b.y + range) res.push({ y, ref: p, kind: "plat", slope: p.y0 !== p.y1 });
      }
      return res;
    }
    // ---------- physics ----------
    moveBody(b) {
      if(b.seat!==undefined&&b.char==='dummy')FT.YOmotion?.guardTravel(this,b);
      const travel=b.seat!==undefined?FT.ProjectionFX.precisionTravel(b):1;
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy))*travel / SUB));
      for (let i = 0; i < n; i++) {
        this.stepX(b, b.vx * travel / n);
        if(b.dead || (b.frozen&&this.roomLocked(b.room)) || (b.seat!==undefined && FT.Fighter.catchLaunched(this,b)))break;
        if(b.seat!==undefined&&b.bodyThrow)FT.Fighter.thrownContact(this,b);
        if(b.seat===undefined)this.propSwitchContact(b);
        if(b.kind==="led"&&this.ledContact(b))break;
        if(physicalProp(b)&&this.propContact(b)&&!b.note?.recall)break;
        this.stepY(b, b.vy * travel / n);
        if(b.dead || (b.frozen&&this.roomLocked(b.room)) || (b.seat!==undefined && FT.Fighter.catchLaunched(this,b)))break;
        if(b.seat!==undefined&&b.bodyThrow)FT.Fighter.thrownContact(this,b);
        if(b.seat===undefined)this.propSwitchContact(b);
        if(b.kind==="led"&&this.ledContact(b))break;
        if(physicalProp(b)&&this.propContact(b)&&!b.note?.recall)break;
      }
      if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) { b.x = C.areas[Math.max(0, b.room)].x0 + 100; b.y = C.areas[Math.max(0, b.room)].y1 - 2; b.vx = b.vy = 0; }
    }
    stepX(b, dx) {
      if (!dx) { if (b.grounded) this.follow(b); return; }
      let nx = b.x + dx;
      const isF = !!b.seat || b.seat === 0;
      const bodyH=isF?FT.Fighter.height(b):b.h;
      const box = this.blockers(b, nx - b.w / 2, b.y - bodyH + 2, nx + b.w / 2, b.y - 2, this._bx || (this._bx = []));
      let hit = null;
      // Resolve the nearest solid first. A prop cannot transfer force through a wall.
      const phase=overdrivePhase(b);
      if (physicalProp(b)||b.bodyThrow||phase) box.sort((a,c)=>dx>0?a.x0-c.x0:c.x1-a.x1);
      for (const s of box) {
        if(phase&&s.type==='prop')continue;
        if(phase&&s.type==='door'&&this.overdriveDoor(b,s.ref,dx))continue;
        if (physicalProp(b)) {
          if (s.x0 >= nx+b.w/2 || s.x1 <= nx-b.w/2) continue;
          // Allow pre-existing overlaps (e.g. dropped or rotated props) to separate.
          if(s.type==="prop" && (s.ref.x-b.x)*dx<0) continue;
          // Thin instrument ends do not hit scenery in empty diagonal corners.
          // Floor support remains conservative, as in the rest of the game.
          if(b.kind==="trombone"&&!instrumentOverlaps(b,s,nx,b.y))continue;
          if(s.type==="prop"&&s.ref.kind==="trombone"&&!instrumentOverlaps(s.ref,{x0:nx-b.w/2,x1:nx+b.w/2,y0:b.y-b.h+2,y1:b.y-2}))continue;
        }
        // A fighter already inside moving furniture can back out; never let
        // this exemption open a route into another prop or a structural wall.
        if(isF&&s.type==="prop"&&b.x+b.w/2>s.x0+.1&&b.x-b.w/2<s.x1-.1&&
          (b.x-s.ref.x)*dx>=0)continue;
        if (s.type === "door" && this.trySlam(b, s.ref, dx)) continue;
        if (s.type === "break" && this.impactBreakable(s.ref, b, Math.abs(b.vx))) continue;
        if (!physicalProp(b) && b.grounded && s.y0 >= b.y - 14 && s.y0 < b.y && s.type !== "door") {
          // small step up (kerbs, fallen debris)
          const head = this.blockers(b, nx - b.w / 2, s.y0 - b.h, nx + b.w / 2, s.y0 - 1, this._hd || (this._hd = []));
          if (!head.length) { b.y = s.y0; continue; }
        }
        if (s.type === "prop") {
          if(isF){if(FT.Fighter.inHitstun(b) || (!(b.held&U.B.up) && b.state!=="squat"))this.pushProp(b,s.ref,dx);}
          else if (!physicalProp(b)) this.propBump(b, s.ref);
        }
        if(b.kind==="trombone"){
          // Stop at the last legal position, not at the edge of the inflated
          // broad-phase box (which could throw the whole instrument backwards).
          let lo=0,hi=1;for(let j=0;j<10;j++){
            const t=(lo+hi)/2;
            if(instrumentOverlaps(b,s,b.x+(nx-b.x)*t,b.y))hi=t;else lo=t;
          }
          nx=b.x+(nx-b.x)*lo;
        }else if (dx > 0) nx = Math.min(nx, s.x0 - b.w / 2); else nx = Math.max(nx, s.x1 + b.w / 2);
        hit = s;
        if(physicalProp(b)||b.bodyThrow||phase)break;
      }
      // never move backwards through a wall due to clamping
      if (dx > 0 && nx < b.x) nx = b.x; if (dx < 0 && nx > b.x) nx = b.x;
      b.x = nx;
      if (hit) this.onWall(b, hit, dx);
      if (b.grounded) this.follow(b, dx);
    }
    stepY(b, dy) {
      if (b.grounded && dy >= 0) return;
      if (!dy) return;
      if (dy < 0) b.grounded = false;
      const hw = b.w / 2 - 1;
      if (dy > 0) {
        const ny = b.y + dy;
        let land = Infinity, ref = null, kind = "";
        const list = this.blockers(b, b.x - hw, b.y - 1, b.x + hw, ny, this._by || (this._by = []));
        for (const s of list) {
          if (s.y0 < b.y - 1) continue;
          if (s.type === "break" && this.impactBreakable(s.ref, b, Math.abs(b.vy))) continue;
          if (s.type === "door" || (b.seat!==undefined&&s.type==="prop")) continue;
          if (s.y0 < land) { land = s.y0; ref = s.ref; kind = s.type; }
        }
        for(const p of this.propTops(b,b.y-1,ny))if(p.y<land){land=p.y;ref=p.ref;kind="prop";}
        for (const p of this.plats()) {
          if (b.x < p.x0 || b.x > p.x1) continue;
          if (p.kind!=="lift" && b.drop && b.drop === p.id && b.dropT > 0) continue;
          if (b.seat !== undefined && b.state === "climb") continue;
          const y = this.surfaceY(p, b.x);
          if (b.y <= y + 1 && ny >= y && y < land) { land = y; ref = p; kind = "plat"; }
        }
        if (ref) { b.y = land; this.onLand(b, ref, kind); }
        else b.y = ny;
      } else {
        const ny = b.y + dy;
        const list = this.blockers(b, b.x - hw, ny - b.h, b.x + hw, b.y - b.h + 1, this._by || (this._by = []));
        let ceil = -Infinity, hit = null;
        for (const s of list) {
          if (s.y1 > b.y - b.h + 1 || (s.type==="prop"&&overdrivePhase(b))) continue;
          if (s.type === "break" && this.impactBreakable(s.ref, b, Math.abs(b.vy))) continue;
          if (s.y1 > ceil) { ceil = s.y1; hit = s; }
        }
        if(hit && b.seat!==undefined && b.state==="air"){
          const edge=b.x<(hit.x0+hit.x1)/2?hit.x0-hw:hit.x1+hw;
          if(Math.abs(edge-b.x)<=4 && !this.blockers(b,edge-hw,ny-b.h,edge+hw,ny-1,[]).length){b.x=edge;b.y=ny;return;}
        }
        if (hit) { b.y = ceil + b.h; if(b.kind==="led")this.explodeLed(b,"ceiling"); else if(physicalProp(b)&&hit.type==="prop")this.collideProps(b,hit.ref,"vy",-1); else b.vy = b.seat === undefined ? Math.abs(b.vy) * b.rest : 0.5; }
        else b.y = ny;
      }
    }
    follow(b, dx = 0) {
      const cand = this.supports(b, 15);
      if (!cand.length) { b.grounded = false; b.ground = null; return; }
      // At a dock the elevator and the floor share a height. Give the moving
      // platform precedence for bodies whose center is actually on it, so
      // they remain attached when it leaves the floor. Lift refs are recreated
      // by plats(), so compare the stable lift index rather than object identity.
      const liftSupport = cand.find(c => c.ref.lift !== undefined && Math.abs(c.y-b.y)<1 && b.x>=c.ref.x0 && b.x<=c.ref.x1);
      if (liftSupport) { b.y=liftSupport.y; b.ground=liftSupport.ref; return; }
      let pick = null;
      const pref = b.prefV || 0; // -1 prefer higher (up held), +1 prefer lower (down held)
      const flight = p => p && (p.kind === "stairs" || p.kind === "firestairs");
      const landing = p => p && (p.kind === "stairlanding" || p.kind === "firelanding");
      // Follow the current flight, never switch to its overlapping return flight midspan.
      const current = cand.find(c => c.ref === b.ground);
      if (current && flight(b.ground)) { b.y = current.y; return; }
      // Entry is permitted only from the matching endpoint, in the direction of the flight.
      // This also works when ground is a flat one-way landing, not only bedrock.
      const enters = cand.filter(c => {
        if (!flight(c.ref) || !dx) return false;
        const p = c.ref, ex = dx > 0 ? p.x0 : p.x1, ey = dx > 0 ? p.y0 : p.y1;
        return Math.abs(b.x-ex) <= Math.max(Math.abs(dx)+.01,16) && Math.abs(b.y-ey)<2;
      });
      if (enters.length) {
        const higher=enters.find(c=>c.y < b.y-.001), lower=enters.find(c=>c.y > b.y+.001);
        const e=pref<0?higher:pref>0?lower:landing(b.ground)?(b.stairBias>0?lower:higher):null;
        if(e){ b.stairBias=e.y>b.y?1:-1; b.y=e.y;b.ground=e.ref;return; }
      }
      // At the end of a flight, transfer onto the exact-level landing before evaluating other slopes.
      if (flight(b.ground) && !current) {
        const flat=cand.filter(c=>!c.slope && Math.abs(c.y-b.y)<=10).sort((a,c)=>Math.abs(a.y-b.y)-Math.abs(c.y-b.y))[0];
        if(flat){b.stairBias=(b.ground.y1-b.ground.y0)*dx>0?1:-1;b.y=flat.y;b.ground=flat.ref;return;}
      }
      // No jumping between nearby flights merely by holding up/down away from an endpoint.
      for(let i=cand.length-1;i>=0;i--) if(flight(cand[i].ref)) cand.splice(i,1);
      if(!cand.length){b.grounded=false;b.ground=null;return;}
      if (pref < 0) pick = cand.reduce((a, c) => (c.y < a.y ? c : a));
      else if (pref > 0) pick = cand.reduce((a, c) => (c.y > a.y ? c : a));
      else pick = cand.find(c => c.ref === b.ground) || cand.reduce((a, c) => (Math.abs(c.y - b.y) < Math.abs(a.y - b.y) ? c : a));
      // a rising one-way slope is only taken deliberately (hold up) or when already on it
      if (pick.slope && pick.ref !== b.ground && pick.y < b.y - 0.5 && pref >= 0) {
        const flat = cand.filter(c => !(c.slope && c.ref !== b.ground && c.y < b.y - 0.5));
        if (flat.length) pick = flat.find(c => c.ref === b.ground) || flat[0];
      }
      b.y = pick.y; b.ground = pick.ref;
    }
    onLand(b, ref, kind) {
      const speed = b.vy;
      if(ref.kind==="springboard"&&!ref.frozen&&ref.grounded&&stableProp(ref)&&Math.cos(ref.ang)>.98&&speed>2&&b.kind!=="led"&&b.kind!=="springboard"){
        b.vy=FT.springboardVelocity(speed);b.grounded=false;b.ground=null;
        if(b.seat!==undefined){b.fastFall=false;b.jumpCut=false;b.coyote=0;if(["stand","air","squat","land","dash","slide","woodlaunch"].includes(b.state)){b.state="air";b.sf=0;}}
        this.ev("woodbounce",{x:b.x,y:b.y,room:b.room,id:b.id,dir:sign(b.vx)||1});return;
      }
      b.grounded = true; b.ground = ref;
      if (b.seat !== undefined) { if(b.bodyThrow&&kind==="prop"&&!ref.frozen&&speed>5){ref.vy+=Math.min(12,speed*b.mass/(b.mass+ref.mass));ref.grounded=false;ref.ground=null;ref.owner=b.bodyThrow.owner;ref.team=b.bodyThrow.team;ref.armed=25;ref.hitT={};} FT.Fighter.land(this, b, speed); if(b.char==='dummy'&&b.grounded&&b.vy>0)b.vy=0; return; }
      // props
      if (b.kind === "led") { this.explodeLed(b,"floor"); return; }
      if (physicalProp(b) && kind === "prop") {
        this.collideProps(b,ref,"vy",1);
        // A resting stack follows its support, but an impact that moves the lower
        // object must not turn the upper object into a permanently grounded body.
        if (!cargoSupported(b,ref) || b.vy < -0.35 || (!ref.frozen && !ref.grounded && ref.vy>0.35) || b.dead || ref.dead) {
          b.grounded=false;b.ground=null;
          // An off-centre landing slides off the edge instead of hovering on it.
          if(!cargoSupported(b,ref)&&!b.dead&&stableProp(ref)){
            b.vx+=Math.sign(b.x-ref.x||1)*Math.min(1.8,.5+Math.abs(b.x-ref.x)/Math.max(1,ref.w));
            b.vy=Math.min(b.vy,-.35);
          }
        } else { b.vy=0; }
        return;
      }
      this.propImpact(b, b.mass * speed, "floor");
      if (speed > 3 && b.rest > 0.1) { b.vy = -speed * b.rest; b.grounded = false; b.av *= 0.6; }
      else { b.vy = 0; b.av *= 0.3; }
      if (b.grounded && b.armed && Math.abs(b.vx) < 2) b.armed = 0;
    }
    onWall(b, s, dx) {
      const speed = Math.abs(b.vx);
      if (b.seat !== undefined) { FT.Fighter.wall(this, b, s, dx, speed); return; }
      if(b.kind==="led"){this.explodeLed(b,s.type==="prop"?"prop":"wall");return;}
      if (s.type === "prop") { if(physicalProp(b))this.collideProps(b,s.ref,"vx",sign(dx));else b.vx = -b.vx * 0.3; return; }
      this.propImpact(b, b.mass * speed, "wall");
      b.vx = -b.vx * Math.max(0.15, b.rest); b.av = -b.av * 0.5;
    }
    pushProp(f, p, dx) {
      if (p.frozen) return;
      if (FT.Fighter.inHitstun(f)) {
        const share = f.mass / (f.mass + p.mass) * 1.3;
        p.vx += f.vx * share; p.owner = f.lastHitBy || p.owner; p.team = this.teamOf(p.owner);
        p.armed = Math.max(p.armed, 35); p.hitT ??= {};
        f.vx *= -0.2; this.ev("bump", { x: p.x, y: p.y - p.h / 2, room: p.room, mass: p.mass });
        return;
      }
      if (!f.grounded) return;
      const mult = p.fric < 0.15 ? 1.5 : 1;
      const v = clamp(30 / p.mass, 0.25, 2.5) * mult * sign(dx);
      p.vx = approach(p.vx, v, 0.35);
    }
    propBump(a, p) {
      if (p.frozen) return;
      if (Math.abs(a.vx) > 2) { const share = a.mass / (a.mass + p.mass); p.vx += a.vx * share; a.vx *= -0.3; }
    }
    // Normal-axis impulse: J = (1+e)*closing/(1/mA+1/mB).
    // Frozen props are immobile obstacles now, and retain their finite-mass share
    // for thaw. No stored velocity is treated as actual movement while frozen.
    collideProps(a,b,axis,dir) {
      if(!propCollider(a)||!propCollider(b)||a.frozen||!dir)return 0;
      const supported=axis==="vy"&&dir>0&&b.grounded;
      const va=a[axis],vb=(b.frozen||supported)?0:b[axis];
      const closing=(va-vb)*dir;if(closing<=0.001)return 0;
      const e=closing<1.25?0:Math.min(.75,(a.rest+b.rest)/2);
      const j=(1+e)*closing/(1/a.mass+1/b.mass);
      const dvB=j/b.mass*dir;
      a[axis]=(b.frozen||supported)?-va*e:va-j/a.mass*dir;
      if(!supported||b.frozen)b[axis]+=dvB;
      // Preserve the natural cap for stored impulses and prevent extreme cascades.
      for(const p of [a,b]){const v=Math.hypot(p.vx,p.vy);if(v>60){p.vx*=60/v;p.vy*=60/v;}}
      if(axis==="vy"&&!b.frozen&&(b.vy<-.35||!b.grounded)){b.grounded=false;b.ground=null;}
      if(Math.abs(dvB)>.2)b.rest0=0;
      // A side collision at the other object's height generates torque. Do not
      // turn centered impacts into free angular energy or disturb resting stacks.
      if(axis==="vx"&&closing>2.2){
        const cy=clamp((Math.max(a.y-a.h,b.y-b.h)+Math.min(a.y,b.y))/2,b.y-b.h,b.y);
        if(b.block)b.av=clamp(b.av+propSpin(b,dvB,0,b.x,cy),-.6,.6);
        if(a.block)a.av=clamp(a.av+propSpin(a,-j/a.mass*dir,0,a.x,cy),-.6,.6);
      }
      // Carry attack attribution down the chain, not just along the first throw.
      // A target moving into the impact can also pass its own attack back.
      const aa=a.armed>0,bb=b.armed>0;
      const ea=.5*a.mass*Math.max(0,va*dir)**2,eb=.5*b.mass*Math.max(0,-vb*dir)**2;
      const pass=(from,to)=>{to.owner=from.owner;to.team=from.team;to.token=from.token||0;to.hitT??={};to.armed=Math.max(to.armed,60);};
      if(closing>2.2){
        if(aa&&(!bb||ea>=eb)&&Math.abs(dvB)>.35)pass(a,b);
        else if(bb&&(!aa||eb>ea)&&j/a.mass>.35)pass(b,a);
        else if(!aa&&!bb&&closing>=5){for(const p of [a,b])if(Math.hypot(p.vx,p.vy)>2.2){p.owner=0;p.team=-1;p.token=0;p.armed=35;p.hitT??={};}}
      }
      // Material damage follows transmitted impulse. Use half impulse per body,
      // so a glancing/light contact doesn't destroy heavy furniture arbitrarily.
      if(closing>2.2){
        const power=j*.5;
        this.propImpact(a,power,"prop");
        if(b.frozen)(b.stopImpacts||=[]).push(power);else this.propImpact(b,power,"prop");
        if(j>6)this.ev("impact",{x:(a.x+b.x)/2,y:(a.y-a.h/2+b.y-b.h/2)/2,room:a.room,mat:b.mat,kind:b.kind,power:j,chain:true});
      }
      return j;
    }
    teamOf(id) { const f = id && this.fighter(id); return f ? f.team : -1; }
    // ---------- props ----------
    propImpact(p, impact, what) {
      if (p.kind === "trombone" || p.kind === "led" || p.kind === "debris") return;
      if (impact > 25) this.ev("impact", { x: p.x, y: p.y - p.h / 2, room: p.room, mat: p.mat, power: impact, kind: p.kind, propId:p.id, cause:what });
      const str = STRENGTH[p.mat] ?? 100;
      // Recovery pads remain until redeployed; impacts still produce physical response.
      if (impact > str * 0.5 && !(p.kind==="springboard"&&p.variant==="recovery"&&p.kitOwner)) {
        p.hp -= (impact - str * 0.5) * 0.6;
        if (p.hp <= 0) this.breakProp(p);
      }
    }
    breakProp(p) {
      if (p.dead) return; p.dead = true;
      if (p.carrier) { const c = this.fighter(p.carrier); if (c && c.carry && c.carry.id === p.id) c.carry = null; }
      this.ev("break", { x: p.x, y: p.y - p.h / 2, room: p.room, mat: p.mat, kind: p.kind });
      const n = p.mass > 8 ? 3 : p.mass > 2 ? 2 : 0;
      for (let i = 0; i < n; i++) this.debris(p.x, p.y - p.h / 2, p.mat, p.room);
      if (p.mat === "can") this.spill(p.x, p.y, p.room, p.kind === "paint" ? "paint" : "soda");
    }
    debris(x, y, mat, room) {
      const d = this.addProp("debris", x, y, { variant: mat });
      d.vx = (this.rng() - 0.5) * 6; d.vy = -2 - this.rng() * 4; d.av = (this.rng() - 0.5) * 0.6; d.life = 900; d.room = room;
      const list = this.props.filter(q => q.kind === "debris");
      if (list.length > 36) list[0].dead = true;
    }
    spill(x, y, room, kind) {
      // find the floor under the spill
      const sup = this.supports({ x, y, w: 40, h: 10, seat: undefined }, 40);
      const fy = sup.length ? sup.reduce((a, c) => (c.y < a.y ? a : c)).y : y;
      this.spills.push({ x0: x - (kind==="paint"?138:160), x1: x + (kind==="paint"?138:160), y: fy, room, kind, life: 60 * 50 });
      if (this.spills.length > 12) this.spills.shift();
      this.ev("spill", { x, y: fy, room });
    }
    spillAt(b) {
      if (!b.grounded) return null;
      for (const s of this.spills) if (b.x > s.x0 && b.x < s.x1 && Math.abs(b.y - s.y) < 4) return s;
      return null;
    }
    impactBreakable(k, b, speed) {
      const st = this.breaks[k.id]; if (st.broken) return true;
      const impact = (b.mass || 1) * speed;
      const str = BREAK_STR[k.kind] ?? 100;
      if (impact <= str) { if (impact > 20) this.ev("thud", { x: b.x, y: b.y - b.h / 2, room: b.room, mat: k.mat }); return false; }
      return this.damageBreakable(k, impact - str, b.room);
    }
    // Direct strikes do material damage; the mass/speed threshold is only for collisions.
    damageBreakable(k, damage, room) {
      const st=this.breaks[k.id]; if(st.broken)return true;
      if(!Number.isFinite(damage)||damage<=0)return false;
      st.hp=Math.max(0,st.hp-damage);
      if(st.hp===0){this.breakBreakable(k,room);return true;}
      this.ev("crack",{x:(k.x0+k.x1)/2,y:(k.y0+k.y1)/2,room,mat:k.mat,id:k.id});
      return false;
    }
    doorState(d){return (d.background?this.backgroundDoors:this.doors)[d.id];}
    doorGlass(d,room){const st=this.doorState(d);if(!st?.glass)return;st.glass=false;this.ev('shatter',{x:(d.x0+d.x1)/2,y:d.y0+27,room,mat:'glass',kind:'door'});}
    strikeDoor(d, a, lvl, hitbox) {
      const st=this.doorState(d); if(st.state!=="closed")return;
      if(hitbox&&st.glass&&hitbox.y1<=d.y0+44&&hitbox.y1>=d.y0+12&&hitbox.y0<d.y0+44){this.doorGlass(d,a.room);return;}
      if(lvl>=3)this.doorGlass(d,a.room);
      st.hp=Math.max(0,st.hp-(lvl>=3?2:1));st.dir=a.face;
      const x=(d.x0+d.x1)/2,y=a.y-40;
      if(st.hp===0){this.swingDoor(d,a.face);this.ev("slam",{x,y,room:a.room,door:d.id,power:40,dir:a.face});}
      else this.ev("crack",{x,y,room:a.room,mat:"wood",id:d.id});
    }
    breakBreakable(k,room) {
      const st = this.breaks[k.id]; if (st.broken) return;
      st.broken = true; st.hp = 0;
      const cx = (k.x0 + k.x1) / 2, cy = (k.y0 + k.y1) / 2;
      this.ev("shatter", { x: cx, y: cy, room: this.roomAt(cx, cy + 30), mat: k.mat, kind: k.kind });
      // Wooden floor sections crumble into visual-only splinters; never become physics props.
      if (k.kind === "floor") return;
      for (let i = 0; i < 3; i++) this.debris(cx + (this.rng() - 0.5) * (k.x1 - k.x0), cy, k.mat, this.roomAt(cx, cy + 40));
    }
    // Doors are fixed architecture: impacts swing the leaf, never spawn a loose prop.
    swingDoor(d,dir) {
      const st=this.doorState(d);
      st.state="swing";st.t=FT.doorRule(d,"slamFrames");st.cd=FT.doorRule(d,"cooldown");st.dir=dir;
    }
    overdriveDoor(b,d,dx){
      if(!overdrivePhase(b)||!dx||this.roomPaused(d.a)||this.roomPaused(d.b))return false;
      const st=this.doors[d.id];if(st.state!=="closed")return true;
      if(b.y-FT.Fighter.height(b)<d.y0-6||b.y>d.y1+6)return false;
      // Reuse the existing break-open door convention (never spawn a door prop).
      st.hp=0;this.swingDoor(d,sign(dx));
      this.ev("slam",{x:(d.x0+d.x1)/2,y:d.y1-60,room:this.roomAt(b.x,b.y-30),door:d.id,power:Math.abs(b.vx),dir:sign(dx)});
      return true;
    }
    trySlam(b, d, dx, depth=false) {
      const st = this.doorState(d);
      if(this.roomLocked(d.a)||this.roomLocked(d.b))return false;
      if (st.cd > 0 || st.state !== "closed") return st.state !== "closed";
      const isF = b.seat !== undefined;
      const speed = depth?Math.hypot(b.vx||0,b.vy||0):Math.abs(b.vx);
      const aligned = depth?b.y>=d.y0&&b.y<=d.y1+16:b.y-b.h>=d.y0-6&&b.y<=d.y1+6;
      let ok = false;
      if (isF) ok = (depth||b.slamOk) && speed >= FT.doorRule(d,"slamSpeed") && (depth||b.slamCd <= 0) && FT.Fighter.inHitstun(b);
      else ok = physicalProp(b) && b.mass * speed >= FT.doorRule(d,"propSlam") && (b.lift || b.block || b.kind==="robot");
      if (!ok || !aligned) return false;
      const smash=!isF&&b.mass>=10&&b.mass*speed>=FT.doorRule(d,"smash");
      st.hp = Math.max(0,st.hp-(smash?3:1));
      this.swingDoor(d,sign(dx));
      if(smash||speed>=FT.doorRule(d,"glassSpeed"))this.doorGlass(d,b.room);
      if(!depth)b.vx *= 0.86;
      if (isF&&!depth) { b.slamCd = 100; b.hs += 8; b.slamOk = false; b.vx = sign(dx) * Math.max(Math.abs(b.vx), 9); b.vy = Math.min(b.vy, -3); b.grounded = false; b.state = "tumble"; }
      this.ev("slam", { x: (d.x0 + d.x1) / 2, y: d.y1 - 60, room: this.roomAt(b.x, b.y - 30), door: d.id, power: speed * (b.mass || 1), dir: sign(dx) });
      return true;
    }
    openDoor(d, by) {
      const st = this.doorState(d);
      if(st.state==="broken"||st.hp===0)return;
      if(st.state !== "swing")st.state = "open"; st.t = Math.max(st.t, FT.doorRule(d,"openFrames"));
      if(!st.dir)st.dir=by.face||1;
      this.ev("door", { x: (d.x0 + d.x1) / 2, y: d.y1 - 60, room: by.room, door: d.id });
    }
    doorBlocked(d, side) {
      // A heavy prop pressed against the far side of the doorway is a barricade.
      const x0 = side > 0 ? d.x1 : d.x0 - 46, x1 = side > 0 ? d.x1 + 46 : d.x0;
      return this.props.some(p => p.block && !p.carrier && p.x + p.w / 2 > x0 && p.x - p.w / 2 < x1 && p.y > d.y0 + 20 && p.y - p.h < d.y1 - 10);
    }
    // ---------- time domains ----------
    roomResuming(room) { return (this.resumeRooms[C.areaId(room)] || 0) > 0; }
    roomEntering(room) { return this.stops.some(s=>s.room===C.areaId(room)&&s.t>0&&s.entryUntil>this.tick); }
    roomLocked(room) { return this.roomResuming(room)||this.roomEntering(room); }
    roomPaused(room) { return this.roomResuming(room) || this.stops.some(s=>s.room===C.areaId(room) && s.t>0); }
    computeFrozen() {
      const live=this.stops.filter(s=>s.t>0);
      const stopped=new Set(live.map(s=>s.room));
      const active=new Set(live.map(s=>s.owner));
      const locked=new Set([...Object.keys(this.resumeRooms).filter(r=>this.resumeRooms[r]>0).map(Number),...live.filter(s=>s.entryUntil>this.tick).map(s=>s.room)]);
      for(const f of this.fighters)f.frozen=locked.has(f.room)||stopped.has(f.room)&&!active.has(f.id)&&!(f.heldBy&&active.has(f.heldBy));
      for(const p of this.props)p.frozen=locked.has(p.room)||stopped.has(p.room)&&!(p.carrier&&active.has(p.carrier))&&!(p.personal>0&&(p.kind!=="led"||active.has(p.owner)));
      for(const b of this.banners)b.frozen=locked.has(b.room)||stopped.has(b.room)&&!(b.state==="carried"&&active.has(b.carrier));
    }
    beginStop(f, kind, frames, tableau = false) {
      if(FT.fighters[f.char]?.powers===false)return null;
      const s = { owner: f.id, room: f.room, t: frames, max: frames, kind, token: this.nextId++, start: this.tick, team: f.team };
      // Only the initial full stop locks the room; a later personal-time activation
      // must never freeze existing active watch users. Direct simulation injections
      // may deliberately start immediately; actual ability inputs request tableau.
      if(tableau&&kind==='full'&&!this.stops.some(t=>t.room===f.room&&t.t>0))s.entryUntil=this.tick+FT.ENTRY_FRAMES;
      if(kind==='full'&&f.char==='canary'){
        const pair=f.timePose;
        if(!pair||pair.start>=0||this.tick-pair.cast>FT.fighters.canary.stop.startup+2)f.timePose=FT.TimePosePair(this.opt.seed,this.tick,f.id);
        f.timePose.start=this.tick;f.timePose.end=-1;f.timePose.room=f.room;delete f.timePose.endReason;
      }
      this.stops.push(s);
      this.ev(kind === "mini" ? "mini" : "stop", { x: f.x, y: f.y - 40, room: f.room, id: f.id });
      return s;
    }
    endStop(s, reason) {
      const i = this.stops.indexOf(s); if (i < 0) return;
      this.stops.splice(i, 1);
      const f = this.fighter(s.owner);
      const roomStillStopped = this.stops.some(t=>t.room===s.room && t.t>0);
      if(s.kind==='full'&&f?.timePose?.start===s.start&&f.room===s.room&&f.state!=='ko'&&f.state!=='dead'){f.timePose.end=this.tick;f.timePose.endReason=reason;}
      if (!roomStillStopped && !this.roomResuming(s.room)) {
        this.resumeRooms[s.room] = FT.RESUME_FRAMES;
        // Only fighters whose perception was stopped may queue a response.
        for(const victim of this.fighters) if(victim.room===s.room && victim.id!==s.owner && victim.frozen && FT.Fighter.alive(victim)) {
          victim.awareness={room:s.room, bits:0, dir:0, prev:victim.rawHeld??victim.held??0};
        }
        this.computeFrozen();
      }
      // Watch charge is spent at activation; ending a stop never passively refills it.
      this.ev("resume", { room: s.room, kind: s.kind, reason, id: s.owner, roomStillStopped, x:f?.x, y:f ? f.y-40 : undefined });
    }
    // A clash between active personal-time users is ordinary combat. Only contact
    // against a fighter without a running personal timer ends the attacker's stop.
    stopContact(attackerId, defenderId) {
      if (this.stops.some(s=>s.owner===defenderId && s.t>0)) return;
      for (const s of this.stops.slice()) if (s.owner === attackerId) this.endStop(s, "hit");
    }
    updateStops() {
      for (const s of this.stops.slice()) {
        const f = this.fighter(s.owner);
        if (!f || f.state === "ko" || f.state === "dead") this.endStop(s, "ko");
        else if (f.room !== s.room) this.endStop(s, "left");
        else if (!this.roomEntering(s.room)) { s.t--; if (s.t <= 0) this.endStop(s, "expired"); }
      }
    }
    // ---------- banners and match ----------
    bannerBox(b) { return { x0: b.x - 14, x1: b.x + 14, y0: b.y - b.h, y1: b.y }; }
    updateBanners() {
      if (this.opt.mode !== "rivalry") return;
      for (const b of this.banners) {
        if (b.frozen) continue;
        if (b.state === "carried") {
          const c = this.fighter(b.carrier);
          if (!c || c.state === "ko" || c.state === "dead") { this.dropBanner(b, c); continue; }
          FT.Carry.simStep(this, b, c); b.room = this.roomAt(c.x, c.y - c.h / 2); if (b.room < 0) b.room = c.room; b.face = c.face;
          continue;
        }
        if (b.state === "thrown" || b.state === "dropped") {
          if (b.lock > 0) b.lock--;
          if (b.noCatchT > 0) b.noCatchT--;
          b.vy = b.grounded ? 0 : Math.min(b.vy + 0.55, Math.max(12,b.vy));
          const body = { x: b.x, y: b.y, vx: b.vx, vy: b.vy, w: b.w, h: b.h, mass: b.mass, rest: 0.1, grounded: b.grounded, ground: b.ground, kind: "banner", room: b.room };
          if (!b.grounded || Math.abs(b.vx) > 0.01) { this.moveBodyBanner(body); }
          else this.follow(body);
          Object.assign(b, { x: body.x, y: body.y, vx: body.vx * (body.grounded ? 0.8 : 1), vy: body.vy, grounded: body.grounded, ground: body.ground });
          b.room = this.roomAt(b.x, b.y - 30) < 0 ? b.room : this.roomAt(b.x, b.y - 30);
          if (b.grounded && b.state === "thrown") b.state = "dropped";
          if (b.state === "dropped" || b.state === "thrown") { b.timer--; if (b.timer <= 0 || b.y > 300) { this.returnBanner(b, null); continue; } }
        }
      }
      // Captures (simultaneous captures in one tick are applied together).
      const caps = [];
      for (const b of this.banners) {
        if (b.state !== "carried") continue;
        const c = this.fighter(b.carrier); if (!c || c.frozen || b.frozen || c.team===b.team || !FT.Fighter.alive(c) || c.heldBy) continue;
        const st = C.stands[c.team];
        if (Math.abs(c.x - st.x) < 56 && Math.abs(c.y - st.y) < 30) caps.push({ b, c });
      }
      if (caps.length) {
        for (const { b, c } of caps) {
          this.match.score[c.team]++; c.stats.caps++; c.banner = -1;
          this.match.caps.push({ tick: this.tick, team: c.team, id: c.id });
          this.resetBanner(b);
          this.ev("score", { team: c.team, id: c.id, x: c.x, y: c.y - 60, room: c.room, score: this.match.score.slice() });
        }
        const lim = this.opt.captureLimit, sc = this.match.score;
        if (sc[0] >= lim || sc[1] >= lim) this.finish(sc[0] === sc[1] ? -1 : sc[0] > sc[1] ? 0 : 1, "captures");
      }
    }
    // Objective objects use the same grab reach and carrying offsets as other props.
    canGrabBanner(f, b, box) {
      if (this.opt.mode !== "rivalry" || f.carry || f.banner >= 0 || f.heldBy || f.frozen || b.frozen || b.carrier || b.state === "carried") return false;
      if (b.team === f.team && b.state === "stand") return false;
      if ((b.lock > 0 && b.lockTeam === f.team) || (b.noCatchT > 0 && b.noCatch === f.id)) return false;
      if (b.room !== f.room) return false;
      const q = this.bannerBox(b);
      return q.x1 >= box.x0 && q.x0 <= box.x1 && q.y1 >= box.y0 && q.y0 <= box.y1;
    }
    grabBanner(f, box) {
      const b = this.banners.filter(b => this.canGrabBanner(f,b,box)).sort((a,b) => (b.team===f.team)-(a.team===f.team) || Math.abs(a.x-f.x)-Math.abs(b.x-f.x) || a.team-b.team)[0];
      if (!b) return false;
      if (b.team === f.team) { this.returnBanner(b,f); return true; }
      const caught=b.state==="thrown";
      b.state = "carried"; b.carrier = f.id; b.timer = 0; b.vx = b.vy = 0; b.grounded = false; b.ground = null; b.face = f.face;
      FT.Carry.release(b); f.banner = b.team; f.stats.steals++;
      this.ev("pickup", { x:b.x, y:b.y-40, room:b.room, team:b.team, id:f.id, caught }); return true;
    }
    moveBodyBanner(body) { body.seat = undefined; this.moveBody(body); }
    dropBanner(b, c) {
      b.ang=0;
      b.state = "dropped"; b.carrier = 0; b.timer = this.opt.bannerReturn; b.grounded = false; b.ground = null;
      if (c) { b.vx = c.vx * 0.5; b.vy = -4; b.room = c.room; c.banner = -1; FT.Carry.clear(this, b, c.x); }
      FT.Carry.release(b);
      b.lock = 20; b.lockTeam = c ? c.team : -1;
      this.ev("drop", { x: b.x, y: b.y - 40, room: b.room, team: b.team });
    }
    resetBanner(b) {
      const s=this.flagHomes[b.team];
      const c=this.fighter(b.carrier); if(c && c.banner===b.team)c.banner=-1;
      FT.Carry.release(b);
      Object.assign(b,{state:"stand",carrier:0,vx:0,vy:0,ang:0,grounded:true,ground:null,lock:0,lockTeam:-1,noCatchT:0,noCatch:0,thrower:0,timer:0,x:s.x,y:s.y,room:this.roomAt(s.x,s.y-30)});
      b.frozen=this.roomLocked(b.room)||this.stops.some(s=>s.room===b.room);
    }
    returnBanner(b, by) {
      if (by) { by.stats.returns++; }
      const contact=by?{x:b.x,y:b.y-60,room:b.room}:null;
      this.resetBanner(b);
      this.ev("return", { team: b.team, id: by ? by.id : 0, x: b.x, y: b.y-60, room: b.room, ...contact });
    }
    passBanner(f, dir) {
      const b = this.banners.find(x => x.carrier === f.id && x.state === "carried"); if (!b) return false;
      b.ang=0;b.state = "thrown"; b.carrier = 0; f.banner = -1; b.grounded = false; b.ground = null;
      const up = dir.y < 0, down = dir.y > 0;
      b.vx = (dir.x || f.face) * (up ? 6 : down ? 8 : 14) + f.vx * 0.45; b.vy = up ? -13 : down ? 3 : -8;
      FT.Carry.release(b); FT.Carry.clear(this,b,f.x); b.room = f.room; b.lock = 16; b.lockTeam = -2; b.thrower = f.id; b.timer = this.opt.bannerReturn;
      // thrower cannot immediately re-catch; everyone else can
      b.lockTeam = f.team; b.lock = 0; b.noCatch = f.id; b.noCatchT = 18;
      this.ev("pass", { x: f.x, y: f.y - 40, room: f.room, team: b.team, id: f.id, vx:b.vx, vy:b.vy });
      FT.BackgroundDoors.aimThrow(this,f,b,dir.y);
      return true;
    }
    finish(winner, reason) {
      if (this.match.over) return;
      this.match.over = true; this.match.winner = winner; this.match.reason = reason;
      this.ev("final", { winner, reason, score: this.match.score.slice() });
    }
    // ---------- main step ----------
    step(inputs) {
      if (this.match.over && this.opt.mode === "rivalry") { this.events.length = 0; this.tick++; this.postOver = (this.postOver || 0) + 1; return; }
      this.events.length = 0;
      this.tick++;
      const doorwayBefore=FT.BackgroundDoors.capture(this);
      for (const room of Object.keys(this.resumeRooms)) if (--this.resumeRooms[room] <= 0) delete this.resumeRooms[room];
      this.computeFrozen();
      FT.BackgroundDoors.advance(this);
      FT.Vents.advance(this);
      this.computeFrozen();
      // fighters: input + state machine
      FT.YOmotion.schedule(this,inputs);
      for (const f of this.fighters) FT.Fighter.input(this, f, inputs ? inputs[f.seat] || 0 : 0);
      for(const f of this.fighters){if(!f.frozen&&f.ground?.mass&&!this.rideable(f,f.ground)){f.grounded=false;f.ground=null;}if(!f.ground?.mass)f.surfaceVX=f.surfaceVY=0;FT.YOmotion.step(this,f);}
      FT.Fighter.resolveStops(this);
      this.computeFrozen(); // a newly completed charge freezes props on the same tick
      if(this.stickyPairs.length)FT.Janny.update(this,false);
      // Track exact displacement (including impacts from another body) once per tick.
      const before=new Map(this.props.map(p=>[p,{x:p.x,y:p.y-p.h}]));
      // Update a stack from the bottom up, independent of creation order. Each
      // supported body receives the actual support displacement exactly once.
      const visited=new Set(), visiting=new Set();
      const advance=p=>{
        if(visited.has(p))return;
        if(visiting.has(p)){p.ground=null;p.grounded=false;return;}
        visiting.add(p);
        const q=p.ground;
        if(!p.dead&&!p.frozen&&!p.carrier&&p.grounded&&physicalProp(p)&&before.has(q)&&q!==p){
          advance(q);
          if(p.ground===q&&p.grounded){
            const old=before.get(q), nx=p.x+q.x-old.x, ny=q.y-q.h;
            if(!stableProp(q)||!(q.grounded||q.frozen)||Math.abs(p.y-old.y)>=1.5||!this.transportStack(p,q,nx,ny)||!cargoSupported(p,q)){
              p.ground=null;p.grounded=false;p.rest0=0;
            }
          }
        }
        if(!p.dead)this.updateProp(p);
        visiting.delete(p);visited.add(p);
      };
      for(const p of this.props)advance(p);
      this.settleCrowd();
      for(const f of this.fighters){
        const p=f.ground,old=before.get(p);
        if(!old||!f.grounded||f.frozen)continue;
        if(!this.rideable(f,p)){f.grounded=false;f.ground=null;f.surfaceVX=f.surfaceVY=0;continue;}
        const dx=p.x-old.x,dy=p.y-p.h-old.y;
        f.surfaceVX=dx;f.surfaceVY=dy;
        const nx=f.x+dx,ny=f.y+dy;
        if(!this.transportStack(f,p,nx,ny)){f.grounded=false;f.ground=null;f.surfaceVX=f.surfaceVY=0;}
      }
      this.props = this.props.filter(p => !p.dead);
      // combat resolution (simultaneous)
      FT.Fighter.resolveHits(this);
      FT.Residual.update(this);
      this.resolvePropHits();
      if(this.stickyPairs.length){FT.Janny.update(this,true);this.props=this.props.filter(p=>!p.dead);}
      // fighter separation
      this.separate();
      for(const f of this.fighters)this.releasePin(f);
      // world machinery
      this.updateDoors(); this.updateLifts(); this.updateSpills();
      for(const f of this.fighters)if(f.state==='carried'&&f.heldBy)FT.Fighter.syncCarried(this,f);
      this.updateBanners();
      this.updateCushions();
      FT.Fighter.updateNets(this);
      for (const f of this.fighters) { const r = this.roomAt(f.x, f.y - f.h / 2); if (r >= 0&&!f.heldBy) f.room = r; }
      for(const f of this.fighters)if(f.state==='carried'&&f.heldBy)FT.Fighter.syncCarried(this,f);
      FT.BackgroundDoors.step(this,doorwayBefore);
      this.updateStops();
      // Publish the final set of personal time domains, including counters, expirations,
      // room exits and contacts, instead of sending a stale frozen bit to remote views.
      this.computeFrozen();
      if (this.opt.mode === "rivalry" && !this.match.over) {
        this.match.time--;
        if (this.match.time <= 0) { const sc = this.match.score; this.finish(sc[0] === sc[1] ? -1 : sc[0] > sc[1] ? 0 : 1, "time"); }
      }
      this.pings = this.pings.filter(p => p.until > this.tick);
      FT.Script?.run(this);   // Creator Engine rules (script.js); no-op unless a rule is switched on
    }
    // Sweep a carried stack body, not just its destination, so a fast cart
    // cannot teleport its cargo through a narrow obstacle. Detach at the last
    // clear position if cargo cannot follow its base.
    transportStack(p,q,nx,ny){
      const h=p.seat===undefined?p.h:FT.Fighter.height(p);
      const x=p.x,y=p.y,n=Math.max(1,Math.ceil(Math.max(Math.abs(nx-x),Math.abs(ny-y))/SUB));
      for(let i=1;i<=n;i++){
        const xx=x+(nx-x)*i/n,yy=y+(ny-y)*i/n;
        if(this.blockers(p,xx-p.w/2+.05,yy-h+.05,xx+p.w/2-.05,yy-.05,[]).some(s=>s.ref!==q))return false;
        p.x=xx;p.y=yy;
      }
      return true;
    }
    // Resolve shallow residual overlaps from drops, rotation or crowded chains.
    // Corrections are positional only: no extra momentum, damage or frozen-body movement.
    settleCrowd(){
      const bodies=this.props.filter(propCollider).sort((a,b)=>a.x-b.x||a.id-b.id);
      const loaded=new Set(bodies.filter(p=>p.grounded&&p.ground?.mass).map(p=>p.ground));
      for(let pass=0;pass<2;pass++)for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
        const a=bodies[i],b=bodies[j];
        if(a.dead||b.dead||a.frozen&&b.frozen||a.ground===b||b.ground===a)continue;
        const ox=(a.w+b.w)/2-Math.abs(a.x-b.x),oy=Math.min(a.y,b.y)-Math.max(a.y-a.h,b.y-b.h);
        if(ox<=.12||oy<=.12)continue;
        const rect=p=>({x0:p.x-p.w/2+.05,x1:p.x+p.w/2-.05,y0:p.y-p.h+.05,y1:p.y-.05});
        if(a.kind==="trombone"&&!instrumentOverlaps(a,rect(b))||b.kind==="trombone"&&!instrumentOverlaps(b,rect(a)))continue;
        const dir=a.x<=b.x?1:-1, cap=Math.min(ox+.02,8);
        // Prefer moving the lighter body, but try its neighbour if blocked.
        const candidates=a.frozen?[b]:b.frozen?[a]:a.mass<=b.mass?[a,b]:[b,a];
        for(const p of candidates){
          // Do not shift a loaded base after its cargo has already advanced.
          if(loaded.has(p))continue;
          const q=p===a?b:a,dx=(p===a?-dir:dir)*cap,nx=p.x+dx;
          const steps=Math.ceil(Math.abs(dx)/4);let clear=true;
          for(let k=1;k<=steps;k++){const xx=p.x+dx*k/steps;if(this.blockers(p,xx-p.w/2+.05,p.y-p.h+.05,xx+p.w/2-.05,p.y-.05,[]).some(s=>s.ref!==q)){clear=false;break;}}
          if(!clear)continue;
          p.x=nx;p.rest0=0;
          if(p.grounded&&p.ground?.mass&&!cargoSupported(p,p.ground)){p.grounded=false;p.ground=null;}
          break;
        }
      }
    }
    // Pinning is a temporary spatial obstruction, not an additional stun or
    // damage source. Find a reachable clear side and ease out, never through
    // walls, doors, intact floors or unrelated furniture. Jump remains available.
    releasePin(f){
      if(overdrivePhase(f)||f.frozen||f.heldBy||f.netTrap||!FT.Fighter.alive(f)||["door","carried","grabbed","climb","ledge","mantle","vault"].includes(f.state))return;
      const h=FT.Fighter.height(f), box=(x,y)=>({x0:x-f.w/2+.1,x1:x+f.w/2-.1,y0:y-h+.1,y1:y-.1});
      const blockers=(x,y)=>{const r=box(x,y);return this.blockers(f,r.x0,r.y0,r.x1,r.y1,[]);};
      const overlap=blockers(f.x,f.y).filter(s=>s.type==="prop"&&(s.ref.mass>=10||f.char==="dummy")&&propOverlaps(s.ref,box(f.x,f.y)));
      if(!overlap.length)return;
      const allowed=new Set(overlap.map(s=>s.ref));
      const left=Math.min(...overlap.map(s=>s.x0))-f.w/2-.2,right=Math.max(...overlap.map(s=>s.x1))+f.w/2+.2;
      const want=(f.held&U.B.right?1:0)-(f.held&U.B.left?1:0);
      const candidates=want>0?[right,left]:want<0?[left,right]:[left,right].sort((a,b)=>Math.abs(a-f.x)-Math.abs(b-f.x));
      for(const nx of candidates){
        const dx=nx-f.x;if(Math.abs(dx)>140)continue;
        if(blockers(nx,f.y).length)continue;
        const steps=Math.ceil(Math.abs(dx)/4);let clear=true;
        for(let i=1;i<=steps;i++)if(blockers(f.x+dx*i/steps,f.y).some(s=>!allowed.has(s.ref))){clear=false;break;}
        if(!clear)continue;
        f.x+=clamp(dx,-8,8);if(f.ground?.mass&&!this.propTops(f,f.y-1,f.y+1).some(s=>s.ref===f.ground)){f.grounded=false;f.ground=null;}return;
      }
      // If both sides are blocked, rise onto the overlapping furniture only
      // if there is real headroom and the entire vertical exit is unobstructed.
      const ny=Math.min(...overlap.map(s=>s.y0))-.2,dy=ny-f.y;
      if(dy>=0||dy< -140||blockers(f.x,ny).length)return;
      const steps=Math.ceil(-dy/4);
      for(let i=1;i<=steps;i++)if(blockers(f.x,f.y+dy*i/steps).some(s=>!allowed.has(s.ref)))return;
      f.y+=Math.max(-8,dy);f.vy=Math.min(0,f.vy);f.grounded=false;f.ground=null;
    }
    updateProp(p) {
      if (p.frozen) return;
      if(p.kind==="stickyNote"){FT.Janny.flight(this,p);return;}
      if (p.stopImpacts) {
        const impacts = p.stopImpacts; delete p.stopImpacts;
        this.ev("thawprop", {id:p.id, x:p.x, y:p.y-p.h/2, room:p.room, vx:p.vx, vy:p.vy, count:impacts.length});
        for (const impact of impacts) { this.propImpact(p, impact, "strike"); if (p.dead) return; }
      }
      if (p.personal > 0) p.personal--;
      if (!p.carrier && p.cdx !== undefined && FT.Carry) FT.Carry.release(p);
      if (p.carrier) {
        if (p.kind === "trombone") p.slideRequest = 0;
        const c = this.fighter(p.carrier);
        if (!c || !c.carry || c.carry.id !== p.id) { p.carrier = 0; return; }
        // Carried objects sit in the carrier's hands at a per-kind grip profile (FT.Carry), easing there from
        // where they were picked up and swinging across the body on a turn. Deterministic: same on every client.
        Object.assign(p,propSize(p.kind,0,p.ext,true));
        if (FT.Carry) FT.Carry.simStep(this, p, c); else { p.x = c.x + c.face * 4; p.y = c.y - c.h - 2; p.ang = 0; }
        p.vx = c.vx; p.vy = c.vy; p.room = c.room; p.grounded = false; p.av = 0; delete p.tipTarget;

        return;
      }
      if(p.kind==="led"&&p.ledFuse>0&&p.ledFuseTick!==this.tick){
        if(--p.ledFuse===0){this.explodeLed(p,p.ledCause||"chain");return;}
      }
      if (p.life && !(p.kitOwner&&this.fighters.some(f=>f.ground===p&&f.grounded))) { p.life--; if (p.life <= 0) { if(p.kind==="led")this.explodeLed(p,"expiry");else p.dead=true; return; } }
      if (p.armed > 0) p.armed--;
      if (p.kind === "trombone") { this.trombone(p); if (p.dead) return; }
      // A sleeping prop on another prop wakes when its support moves away or breaks.
      if(p.grounded&&physicalProp(p)&&p.ground?.kind&&physicalProp(p.ground)){
        const q=p.ground;
        if(!cargoSupported(p,q)||Math.abs(p.y-(q.y-q.h))>1.5){p.grounded=false;p.ground=null;p.rest0=0;}
      }
      // A destroyed structural support must wake sleeping cargo immediately.
      if(p.grounded&&p.ground&&C.breakables[p.ground.id]===p.ground&&this.breaks[p.ground.id].broken){p.grounded=false;p.ground=null;p.rest0=0;}
      const oldAng = p.ang;
      const g = p.kind === "led" ? PHYS.ledGravity : PHYS.gravity;
      if (!p.grounded) {
        p.vy = Math.min(p.vy + g, Math.max(PHYS.maxFall,p.vy)); p.ang += p.av;
        delete p.tipTarget;
      } else {
        const sp = this.spillAt(p);
        const sideways=Math.abs(Math.round(p.ang/(Math.PI/2)))%2===1;
        // Wheels lose their low rolling resistance when the cart is on its side.
        const friction=sideways&&["cart","bookcart","robot"].includes(p.kind)? .65:p.fric;
        p.vx = approach(p.vx, 0, friction * (sp ? PHYS.spillGrip : 1) * PHYS.slide + PHYS.slideBase);
        if(p.kind==="scooter"&&p.ground&&["stairs","firestairs","bleachers"].includes(p.ground.kind)&&p.ground.x1>p.ground.x0)p.vx=clamp(p.vx+(p.ground.y1-p.ground.y0)/(p.ground.x1-p.ground.x0)*.48,-18,18);
        if(ROUND.has(p.kind)){p.ang+=p.vx/(p.w/2);p.av=0;}
        else {
          const q=quarterAngle(p.ang);
          if(p.block&&p.kind!=="trombone"&&p.tipTarget===undefined&&Math.abs(p.ang-q)<.12){
            // A wide, low object has a higher overturning barrier than a tall cabinet.
            const threshold=.018+.075*p.w/p.h;
            if(Math.abs(p.av)>threshold)p.tipTarget=q+Math.sign(p.av)*Math.PI/2;
          }
          const target=p.tipTarget??q;
          const delta=target-p.ang;
          p.ang+=clamp(delta*(p.tipTarget!==undefined?.20:.35),-.13,.13);
          p.av=p.ang-oldAng;
          if(Math.abs(target-p.ang)<.01){p.ang=target;p.av=0;delete p.tipTarget;}
        }
      }
      // Never expand a rotating rectangle through a wall, another prop or a floor.
      // For grounded bodies preserve the bottom contact; in the air preserve the center.
      if(p.ang!==oldAng&&!ROUND.has(p.kind)){
        const target=p.ang, bottom=p.y, center=p.y-p.h/2;
        // A fast turn may have a wider footprint halfway through than at either
        // endpoint. Sweep angular clearance; a blocked cabinet stops at its last
        // legal orientation rather than clipping through a neighbour or wall.
        const n=physicalProp(p)?Math.max(1,Math.ceil(Math.abs(target-oldAng)/.06)):1;
        let accepted=oldAng;
        for(let i=1;i<=n;i++){
          const ang=i===n?target:oldAng+(target-oldAng)*i/n,size=propSize(p.kind,ang,p.ext);
          let y=p.grounded?bottom:center+size.h/2;
          if(physicalProp(p)&&!this.instrumentFits(p,p.x,y,size.w,size.h,ang,p.ext)){
            // Loose props struck off the floor may rotate before their first
            // upward movement step. Keep the bottom clear instead of killing
            // the spin merely because the rotating silhouette grows downward.
            // Instruments are loose props too: preserve their upward spin while
            // still requiring a legal swept footprint. Heavy furniture stays strict.
            if(p.block||p.grounded||p.vy>=0||y<=bottom||
              !this.instrumentFits(p,p.x,bottom,size.w,size.h,ang,p.ext))break;
            y=bottom;
          }
          accepted=ang;p.y=y;p.w=size.w;p.h=size.h;
        }
        p.ang=accepted;
        if(accepted!==target){p.av=0;delete p.tipTarget;}
      }
      // Bound angular state without changing orientation (long rolling matches).
      if(Math.abs(p.ang)>Math.PI*8){const shift=Math.trunc(p.ang/(2*Math.PI))*2*Math.PI;p.ang-=shift;if(p.tipTarget!==undefined)p.tipTarget-=shift;}
      if(physicalProp(p)&&!p.grounded&&!p.armed&&p.vy>7){p.armed=35;p.owner=0;p.team=-1;p.token=0;p.hitT??={};}
      if (p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.av)<.001 && p.tipTarget===undefined && p.rest0 > 30 && this.tick % 15) { p.vx = 0; }
      else this.moveBody(p);
      if (p.grounded && Math.abs(p.vx) < 0.01) p.rest0++; else p.rest0 = 0;
      const r = this.roomAt(p.x, p.y - p.h / 2); if (r >= 0) p.room = r;
      if (p.y > 600) p.dead = true;
      if (p.grounded && Math.abs(p.vx) < 1.5 && Math.abs(p.av)<.045 && p.tipTarget===undefined && p.kind !== "trombone") p.armed = 0;
    }
    instrumentFits(p, x, y, width, height, ang=p.ang, ext=p.ext) {
      const eps = 0.05;
      const blockers=this.blockers(p,x-width/2+eps,y-height+eps,x+width/2-eps,y-eps,[]);
      if (blockers.some(b=>p.kind!=="trombone"||
        // A conservative bottom is still used for floors by the translation
        // solver. Never let a rotation grow that bottom through its support.
        (b.type!=="prop" && b.y0>=p.y-1 && y>b.y0+eps)||instrumentOverlaps(p,b,x,y,ang,ext))) return false;
      // Retain the established arcade floor support for general motion.
      // One-way surfaces only oppose extension/rotation from above.
      for (const plat of this.plats()) {
        if (x + width / 2 <= plat.x0 || x - width / 2 >= plat.x1) continue;
        const sy = this.surfaceY(plat, clamp(x, plat.x0, plat.x1));
        if (p.y <= sy + 1 && y > sy + eps && y - height < sy) return false;
      }
      return true;
    }
    // Sweep the actual rounded U-bend, including a small arcade tolerance.
    // The visual tip is at local (31,-5) before extension, and travels 36
    // units in the mirrored local +X direction. The bell cannot create thrust.
    instrumentTipContact(p) {
      const c=Math.cos(p.ang),sn=Math.sin(p.ang),axis=p.flip?-1:1,dx=axis*c,dy=axis*sn;
      const x=p.x+31*dx+5*sn,y=p.y-p.h/2+31*dy-5*c,r=6.5;
      const ex=x+36*dx,ey=y+36*dy;
      const candidates=this.blockers(p,Math.min(x,ex)-r-.1,Math.min(y,ey)-r-.1,Math.max(x,ex)+r+.1,Math.max(y,ey)+r+.1,[]);
      const parts=[];
      for(const b of candidates){
        // Use the other object's own rotated footprint, not its empty AABB corners.
        if(b.type==="prop"&&b.ref.kind==="trombone")parts.push(...instrumentParts(b.ref));
        else if(b.type==="prop"&&!ROUND.has(b.ref.kind)&&KINDS[b.ref.kind]){
          const q=b.ref,k=KINDS[q.kind];parts.push({x:q.x,y:q.y-q.h/2,hw:k[0]/2,hh:k[1]/2,c:Math.cos(q.ang),sn:Math.sin(q.ang)});
        } else parts.push({x:(b.x0+b.x1)/2,y:(b.y0+b.y1)/2,hw:(b.x1-b.x0)/2,hh:(b.y1-b.y0)/2,c:1,sn:0});
      }
      // A one-way stair/ledge only catches an extending tip from above.
      const plats=this.plats().filter(q=>{
        const xx=clamp(x,q.x0,q.x1);return dy>0.001&&y<=this.surfaceY(q,xx)+.5&&
          Math.max(x,ex)+r>=q.x0&&Math.min(x,ex)-r<=q.x1;
      });
      const hitAt=t=>{
        const px=x+dx*t,py=y+dy*t;
        if(parts.some(q=>tipTouchesPart(px,py,r,q)))return true;
        return plats.some(q=>{
          const sx=q.x1-q.x0,sy=q.y1-q.y0,len=sx*sx+sy*sy;
          const u=len?clamp(((px-q.x0)*sx+(py-q.y0)*sy)/len,0,1):0;
          return Math.hypot(px-q.x0-u*sx,py-q.y0-u*sy)<=r;
        });
      };
      // If already touching, only count contact when extending into it, not
      // moving away from a nearby surface (the tolerance must not be a magnet).
      // Compare distances at the start and a short forward probe per shape.
      const depth=(px,py,q)=>{const xx=px-q.x,yy=py-q.y;return Math.hypot(Math.max(0,Math.abs(xx*q.c+yy*q.sn)-q.hw),Math.max(0,Math.abs(-xx*q.sn+yy*q.c)-q.hh));};
      for(let i=parts.length-1;i>=0;i--){const q=parts[i],d0=depth(x,y,q),d1=depth(x+dx*.5,y+dy*.5,q);if(d0<=r&&d1>=d0-1e-6)parts.splice(i,1);}
      if(hitAt(0))return 0;
      for(let t=.5;t<=36;t+=.5)if(hitAt(t)){
        let lo=t-.5,hi=t;for(let i=0;i<7;i++){const mid=(lo+hi)/2;if(hitAt(mid))hi=mid;else lo=mid;}return hi;
      }
      return null;
    }
    strokeInstrument(p, f) {
      const opening = !p.ext, size = tromboneSize(p.ang, opening);
      const axis = p.flip ? -1 : 1;
      const dx = axis * Math.cos(p.ang), dy = axis * Math.sin(p.ang), cy = p.y - p.h / 2;
      const contact=opening?this.instrumentTipContact(p):null;
      // Only the tip sweep can create recoil. A blocked bell or shaft denies
      // the stroke instead of converting arbitrary clearance into propulsion.
      let travel=contact===null?0:Math.min(36,Math.max(0,36-contact));
      // A real tip contact may need a tiny extra retreat to clear the arcade
      // support bounds. Never increase recoil merely to clear a distant bell.
      const maxTravel=contact===null?0:Math.min(36,travel+3);
      const pose=t=>({x:p.x+dx*((opening?18:-18)-t),y:cy+dy*((opening?18:-18)-t)+size.h/2});
      let {x,y}=pose(travel);
      while(travel<maxTravel&&!this.instrumentFits(p,x,y,size.w,size.h,p.ang,opening)){
        travel=Math.min(maxTravel,travel+.25);({x,y}=pose(travel));
      }
      // A true contact may need the body to move back. Sweep that body in its
      // OLD configuration so the bell cannot teleport through another object.
      let fit=true;
      if(travel>0){
        for(let t=Math.min(2,travel);;t=Math.min(travel,t+2)){
          if(!this.instrumentFits(p,p.x-dx*t,p.y-dy*t,p.w,p.h,p.ang,p.ext)){fit=false;break;}
          if(t>=travel)break;
        }
      }
      if (!fit||!this.instrumentFits(p,x,y,size.w,size.h,p.ang,opening)) { this.ev("deny", { id: f.id, x: p.x, y: p.y - p.h / 2, room: p.room }); return; }
      const wasGrounded = p.grounded, oldY = p.y;
      Object.assign(p, { x, y, w: size.w, h: size.h, ext: opening, rest0: 0 });
      if (Math.abs(y - oldY) > 0.5) { p.grounded = false; p.ground = null; }
      if (opening) {
        p.owner = f.id; p.team = f.team; p.armed = Math.max(p.armed, 30); p.hitT = {};
        if (travel > 0) {
          const kick = 5 + 5 * travel / 36;
          p.vx = clamp(p.vx - dx * kick, -28, 28);
          p.vy = clamp(p.vy - dy * kick, -28, 28);
          if (p.vy < -0.1) { p.grounded = false; p.ground = null; }
          else if (wasGrounded && Math.abs(y - oldY) <= 0.5) { p.grounded = true; p.vy = 0; }
        }
        const stop = this.stops.find(s => s.owner === f.id);
        if (stop) p.token = stop.token;
      }
      this.ev("slide", { id: f.id, x: p.x, y: p.y - p.h / 2, room: p.room, ext: opening, contact: travel > 0 });
    }
    trombone(p) {
      if (p.slideRequest) {
        const requester = this.fighter(p.slideRequest); p.slideRequest = 0;
        if (requester && requester.id===p.instrumentOwner && requester.tromb === p.id && requester.state !== "ko" && requester.state !== "dead") this.strokeInstrument(p, requester);
      }
      if (p.grounded && Math.abs(p.vx) < 1) p.armed = 0;
    }
    // Ray sample against solid/door/breakable/prop blockers.
    // Whoopee cushion: persistent fictional prank charge, separate from physics props.
    // No lifetime, no collision envelope, one per owner. Attachment offsets are local
    // coordinates in the host prop's unrotated frame, not cached world coordinates.
    cushionClear(x,y,tx,ty,ignore=null){
      const n=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/3)),tmp=[];
      for(let i=1;i<=n;i++){
        const a=x+(tx-x)*i/n,b=y+(ty-y)*i/n,r={x0:a-.1,y0:b-.1,x1:a+.1,y1:b+.1};
        if(this.blockers(null,r.x0,r.y0,r.x1,r.y1,tmp).some(s=>s.ref!==ignore&&(s.type!=="prop"||propOverlaps(s.ref,r))))return false;
      }
      return true;
    }
    cushionPropPoint(p,x,y){
      const a=p.ang||0,cs=Math.cos(a),sn=Math.sin(a),cy=p.y-p.h/2;
      const boxes=p.kind==="trombone"?instrumentParts(p):[{x:p.x,y:cy,hw:KINDS[p.kind][0]/2,hh:KINDS[p.kind][1]/2,c:cs,sn}];
      let best=null;
      for(const b of boxes){
        const dx=x-b.x,dy=y-b.y,u=dx*b.c+dy*b.sn,v=-dx*b.sn+dy*b.c;
        let q=clamp(u,-b.hw,b.hw),r=clamp(v,-b.hh,b.hh),normal;
        if(Math.abs(u)<=b.hw&&Math.abs(v)<=b.hh){
          if(b.hw-Math.abs(u)<b.hh-Math.abs(v))q=(sign(u)||1)*b.hw;else r=(sign(v)||-1)*b.hh;
        }
        if(Math.abs(q)>=b.hw-.001 && (Math.abs(r)<b.hh-.001||Math.abs(u)-b.hw>Math.abs(v)-b.hh))normal=q>0?0:Math.PI;
        else normal=r>0?Math.PI/2:-Math.PI/2;
        const px=b.x+b.c*q-b.sn*r,py=b.y+b.sn*q+b.c*r;
        const nx=Math.cos(normal+a),ny=Math.sin(normal+a),ox=px+nx*5.5,oy=py+ny*5.5;
        const dist=Math.hypot(ox-x,oy-y);
        if(!best||dist<best.dist)best={x:ox,y:oy,dist,ang:normal+a+Math.PI/2};
      }
      return best;
    }
    attachCushionFighter(c,d,x,y){
      Object.assign(c,{target:d.id,prop:0,lift:-1,surface:null,carrier:0,fall:false,vx:0,vy:0,x,y,room:d.room,dx:(x-d.x)*(d.face||1),dy:y-d.y,ang:Math.PI/2});
    }
    takeCushion(f,c){
      if(!c||c.spent||c.recallBody||c.carrier||f.carry||f.banner>=0||f.heldBy||f.frozen||c.room!==f.room||this.roomPaused(c.room)&&!FT.inPersonalTime(this,f))return false;
      if(Math.abs(c.x-f.x)>54||c.y<f.y-78||c.y>f.y+7||!this.cushionClear(f.x,f.y-36,c.x,c.y,c.prop?this.prop(c.prop):null))return false;
      Object.assign(c,{carrier:f.id,target:0,prop:0,lift:-1,surface:null,resting:false,fall:false,vx:0,vy:0,ang:0,x:f.x+f.face*22,y:f.y-43});
      f.carry={type:'cushion',id:c.id,mass:1};this.ev('pickupprop',{id:f.id,x:c.x,y:c.y,room:f.room,kind:'cushion'});return true;
    }
    releaseCushion(f,throwing=false,dir=0,h=0){
      const c=this.cushions.find(q=>q.id===f.carry?.id&&q.carrier===f.id);if(!c)return false;
      const face=h||f.face||1;if(h)f.face=h;
      const x=f.x+face*22,y=f.y-43;
      Object.assign(c,{carrier:0,target:0,prop:0,lift:-1,surface:null,resting:false,fall:true,x:this.cushionClear(f.x,y,x,y)?x:f.x,y,room:f.room,vx:throwing?face*(dir<0?5:dir>0?8:12)+f.vx*.4:f.vx*.5,vy:throwing?(dir<0?-12:dir>0?4:-4):-2,thrower:f.id,flight:throwing?60:0});
      // Remember a valid playable location for rare out-of-bounds recovery.
      c.safeX=f.x;c.safeY=y;c.safeRoom=f.room;
      f.carry=null;return true;
    }
    plantCushion(f){
      if(this.cushions.some(c=>c.owner===f.id))return false;
      const S=FT.fighters.canary.specials.cushion, hx=f.x+f.face*14,hy=f.y-28;
      const c={id:this.nextId++,owner:f.id,team:f.team,x:hx,y:hy,room:f.room,ang:0,queued:false,prop:0,lift:-1,surface:null,fall:false,vy:0};
      const options=[];
      for(const p of this.props){
        if(!physicalProp(p)||p.dead||p.room!==f.room||p.carrier&&p.carrier!==f.id)continue;
        const pt=this.cushionPropPoint(p,hx,hy);
        if(pt&&pt.dist<=S.reach&&(pt.x-f.x)*f.face>=-12&&this.cushionClear(hx,hy,pt.x,pt.y,p))options.push({...pt,p});
      }
      options.sort((a,b)=>a.dist-b.dist||a.p.id-b.p.id);
      const people=this.fighters.filter(d=>d!==f&&d.room===f.room&&FT.Fighter.alive(d)).map(d=>{const x=d.x-(f.face||1)*(d.w/2+4),y=clamp(hy,d.y-FT.Fighter.height(d)+8,d.y-8);return {d,x,y,dist:Math.hypot(x-hx,y-hy)};}).filter(t=>t.dist<=S.reach&&(t.x-f.x)*f.face>=-4&&this.cushionClear(hx,hy,t.x,t.y)).sort((a,b)=>a.dist-b.dist||a.d.id-b.d.id);
      if(people.length&&(!options.length||people[0].dist<options[0].dist)){const t=people[0];this.attachCushionFighter(c,t.d,t.x,t.y);}
      else if(options.length){
        const {p,x,y,ang}=options[0], a=p.ang||0,dx=x-p.x,dy=y-(p.y-p.h/2);
        Object.assign(c,{x,y,ang,prop:p.id,u:Math.cos(a)*dx+Math.sin(a)*dy,v:-Math.sin(a)*dx+Math.cos(a)*dy,localAng:ang-a});
      }else{
        // Prefer a floor just below the hand. Near a wall, stick to the reachable face.
        const tx=f.x+f.face*20, floor=this.cushionFloor(tx,hy,f.y+8);
        let wall=null;
        for(let i=1;i<=32;i+=2){const x=hx+f.face*i;
          const b=this.blockers(null,x-.1,hy-.1,x+.1,hy+.1,[]).find(b=>b.type!=="prop"&&b.type!=="lift");
          if(b){wall={x:(f.face>0?b.x0:b.x1)-f.face*5.5,y:hy,ang:Math.PI/2,surface:{type:b.type,id:b.type==="solid"?C.solids.indexOf(b.ref):b.ref.id}};break;}}
        if(wall&&this.cushionClear(hx,hy,wall.x,wall.y)){Object.assign(c,wall);}
        else if(floor&&this.cushionClear(hx,hy,tx,floor.y-6,floor.ref))this.restCushion(c,tx,floor);
        else {c.fall=true;c.vy=0;}
      }
      c.room=this.roomAt(c.x,c.y);if(c.room<0)c.room=f.room;
      this.cushions.push(c);this.ev("cushionplant",{id:f.id,x:c.x,y:c.y,room:c.room});return true;
    }
    cushionFloor(x,y0,y1){
      if(y1<y0)return null;
      const floors=[];
      for(const s of this.blockers(null,x-.2,y0-.1,x+.2,y1+.1,[]))if(s.type!=="prop"&&s.y0>=y0-.1&&s.y0<=y1+.1)floors.push({y:s.y0,ref:s.ref,type:s.type});
      for(const p of this.plats())if(x>=p.x0&&x<=p.x1){const y=this.surfaceY(p,x);if(y>=y0-.1&&y<=y1+.1)floors.push({y,ref:p,type:p.kind==="lift"?"lift":"plat"});}
      return floors.sort((a,b)=>a.y-b.y)[0]||null;
    }
    restCushion(c,x,floor){
      Object.assign(c,{x,y:floor.y-6,ang:0,fall:false,vy:0,lift:floor.type==="lift"?floor.ref.lift:-1,surface:floor.type==="lift"?null:{type:floor.type,id:floor.type==="solid"?C.solids.indexOf(floor.ref):floor.ref.id},resting:true});
    }
    triggerCushion(f){
      const cs=this.cushions.filter(c=>c.owner===f.id&&!c.spent&&!c.queued);if(!cs.length)return false;
      for(const c of cs)c.queued=true;this.ev("cushionclick",{id:f.id,x:f.x,y:f.y-40,room:f.room});return true;
    }
    recoverCushion(c){
      // Keep the same persistent charge and its owner. Find real support in
      // the last playable room rather than parking below the level.
      const owner=this.fighter(c.owner),room=C.areas[c.safeRoom]||C.areas[c.room]||C.areas[owner?.room]||C.areas[0];
      const base=clamp(Number.isFinite(c.safeX)?c.safeX:Number.isFinite(c.x)?c.x:(room.x0+room.x1)/2,room.x0+12,room.x1-12);
      for(const dx of [0,12,-12,30,-30,60,-60,120,-120]){
        const x=clamp(base+dx,room.x0+12,room.x1-12),floor=this.cushionFloor(x,clamp(Number.isFinite(c.safeY)?c.safeY:room.y0,room.y0,room.y1-6),room.y1+.1)||this.cushionFloor(x,room.y0,room.y1+.1);
        if(!floor||this.roomAt(x,floor.y-6)!==room.id||!this.cushionClear(x,floor.y-6,x,floor.y-6))continue;
        Object.assign(c,{carrier:0,target:0,prop:0,vx:0,flight:0,room:room.id});this.restCushion(c,x,floor);return;
      }
      // All nearby contacts invalid: reset to a clear spawn location and fall.
      const spawn=C.spawns[c.team||0][0];
      Object.assign(c,{carrier:0,target:0,prop:0,lift:-1,surface:null,resting:false,fall:true,x:spawn.x,y:spawn.y-43,vx:0,vy:0,flight:0,room:this.roomAt(spawn.x,spawn.y-43),ang:0});
    }
    updateCushions(){
      const S=FT.fighters.canary.specials.cushion;
      for(const c of this.cushions){
        if(c.spent)continue;
        if(c.recallBody){const p=this.prop(c.id);if(p&&!p.dead){c.x=p.x;c.y=p.y-p.h/2;c.room=p.room;c.ang=p.ang;}else {c.spent=true;continue;}}
        if(c.carrier){const f=this.fighter(c.carrier);if(f&&FT.Fighter.alive(f)&&f.carry?.type==='cushion'&&f.carry.id===c.id){c.x=f.x+f.face*(f.state==="slide"?12:22);c.y=f.y-(f.state==="slide"?19:43);c.room=f.room;c.ang=0;}else{c.carrier=0;c.fall=true;c.vx=0;c.vy=0;}}
        else if(c.target){const d=this.fighter(c.target);if(d&&FT.Fighter.alive(d)){c.x=d.x+c.dx*(d.face||1);c.y=d.y+c.dy;c.room=d.room;}else if(!this.roomPaused(c.room)){c.target=0;c.fall=true;c.vx=0;c.vy=0;}}
        else if(c.prop){const p=this.prop(c.prop);
          if(p&&!p.dead){const a=p.ang||0,cs=Math.cos(a),sn=Math.sin(a);c.x=p.x+cs*c.u-sn*c.v;c.y=p.y-p.h/2+sn*c.u+cs*c.v;c.ang=a+c.localAng;c.room=p.room;}
          else if(!this.roomPaused(c.room)){c.prop=0;c.fall=true;c.vy=0;}
        }else if(c.lift>=0){c.y=this.lifts[c.lift].y-6;}
        if(c.surface&&!this.roomPaused(c.room)){
          if(c.surface.type==="break"&&this.breaks[c.surface.id]?.broken||c.surface.type==="door"&&this.doors[c.surface.id]?.state!=="closed"){c.surface=null;c.resting=false;c.fall=true;c.vy=0;}
        }
        if(!c.recallBody&&!this.roomPaused(c.room)&&c.fall){
          c.vy=Math.min(13,(c.vy||0)+.6);
          const ox=c.x,oy=c.y,nx=ox+(c.vx||0),ny=oy+c.vy;
          if(c.flight>0){c.flight--;c.ang+=.15*Math.sign(c.vx||1);}
          // Sweep the small thrown item, without adding solid collision to fighters.
          const steps=Math.max(1,Math.ceil(Math.hypot(nx-ox,ny-oy)/3));
          for(let i=1;i<=steps&&c.fall;i++){
            const x=ox+(nx-ox)*i/steps,y=oy+(ny-oy)*i/steps;
            const room=this.roomAt(x,y);if(room>=0&&this.roomPaused(room)){c.vx=0;c.vy=0;break;}
            const sampleRoom=room>=0?room:c.room;
            const support=ny>=oy?this.cushionFloor(x,c.y+5.9,y+6.1):null;
            if(support&&this.cushionClear(c.x,c.y,x,support.y-6,support.ref)){this.restCushion(c,x,support);c.vx=0;c.flight=0;break;}
            const p=c.flight>0?this.props.find(p=>physicalProp(p)&&!p.dead&&!p.carrier&&p.room===sampleRoom&&propOverlaps(p,{x0:x-4,x1:x+4,y0:y-4,y1:y+4})):null;
            if(!this.cushionClear(c.x,c.y,x,y,p)){
              // A blocked ray is not a surface attachment. Resolve the actual
              // physical contact, never freeze the cushion in empty space.
              const hit=this.blockers(null,x-.2,y-.2,x+.2,y+.2,[]).find(b=>b.ref!==p&&(b.type!=='prop'||propOverlaps(b.ref,{x0:x-.2,x1:x+.2,y0:y-.2,y1:y+.2})));
              const floor=ny>=oy?this.cushionFloor(x,c.y+5.9,y+6.1):null;
              if(floor){this.restCushion(c,x,floor);c.vx=0;c.flight=0;break;}
              if(hit&&hit.type==='prop'){
                if(c.flight>0){const q=hit.ref,pt=this.cushionPropPoint(q,c.x,c.y);if(pt){const a=q.ang||0,dx=pt.x-q.x,dy=pt.y-(q.y-q.h/2);Object.assign(c,{x:pt.x,y:pt.y,ang:pt.ang,prop:q.id,u:Math.cos(a)*dx+Math.sin(a)*dy,v:-Math.sin(a)*dx+Math.cos(a)*dy,localAng:pt.ang-a,fall:false,vx:0,vy:0});break;}}
                // Non-thrown drops slide off sides rather than sticking midair.
                if(ny>=oy&&c.y<=hit.y0){const q=hit.ref,pt=this.cushionPropPoint(q,c.x,c.y);if(pt){const a=q.ang||0,dx=pt.x-q.x,dy=pt.y-(q.y-q.h/2);Object.assign(c,{x:pt.x,y:pt.y,ang:pt.ang,prop:q.id,u:Math.cos(a)*dx+Math.sin(a)*dy,v:-Math.sin(a)*dx+Math.cos(a)*dy,localAng:pt.ang-a,fall:false,vx:0,vy:0});break;}}
              }
              if(hit&&hit.type!=='prop'&&hit.type!=='lift'&&c.flight>0){
                const faces=[{x:hit.x0-5.5,y:clamp(y,hit.y0,hit.y1),ang:Math.PI/2},{x:hit.x1+5.5,y:clamp(y,hit.y0,hit.y1),ang:-Math.PI/2},{x:clamp(x,hit.x0,hit.x1),y:hit.y0-6,ang:0},{x:clamp(x,hit.x0,hit.x1),y:hit.y1+6,ang:Math.PI}];
                const face=faces.sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y)).find(q=>this.cushionClear(c.x,c.y,q.x,q.y));
                if(face){Object.assign(c,face,{surface:{type:hit.type,id:hit.type==='solid'?C.solids.indexOf(hit.ref):hit.ref.id},fall:false,vx:0,vy:0,flight:0,resting:true});break;}
              }
              c.vx=0;if(c.vy<0)c.vy=0;
              // On the next tick gravity continues from the last clear point.
              break;}
            c.x=x;c.y=y;
            if(room>=0){c.room=room;c.safeX=x;c.safeY=y;c.safeRoom=room;}
            if(c.flight>0){
              const d=this.fighters.find(d=>d.id!==c.thrower&&FT.Fighter.alive(d)&&d.room===sampleRoom&&Math.abs(x-d.x)<=d.w/2+5&&y>=d.y-FT.Fighter.height(d)-4&&y<=d.y+4);
              if(d){this.attachCushionFighter(c,d,x,y);break;}
              if(p){const pt=this.cushionPropPoint(p,x,y);if(pt){const a=p.ang||0,dx=pt.x-p.x,dy=pt.y-(p.y-p.h/2);Object.assign(c,{x:pt.x,y:pt.y,ang:pt.ang,prop:p.id,u:Math.cos(a)*dx+Math.sin(a)*dy,v:-Math.sin(a)*dx+Math.cos(a)*dy,localAng:pt.ang-a,fall:false,vx:0,vy:0});break;}}
            }
          }
          if(c.y>40||(!this.opt.noncannon&&(c.x<-40||c.x>C.TOTAL+40))||!Number.isFinite(c.x)||!Number.isFinite(c.y))this.recoverCushion(c);
        }
        if(!c.recallBody&&!this.roomPaused(c.room)&&!c.carrier&&!c.target&&!c.prop&&(c.y>40||(!this.opt.noncannon&&(c.x<-40||c.x>C.TOTAL+40))))this.recoverCushion(c);
        const room=this.roomAt(c.x,c.y);if(room>=0&&!c.carrier&&!c.target&&!c.prop)c.room=room;
        if(!c.queued||this.roomPaused(c.room))continue;
        c.spent=true;
        if(c.recallBody){const p=this.prop(c.id);if(p)p.dead=true;}
        if(c.carrier){const f=this.fighter(c.carrier);if(f?.carry?.type==='cushion'&&f.carry.id===c.id)f.carry=null;c.carrier=0;}
        const parent=c.prop?this.prop(c.prop):null;
        this.ev("cushionburst",{id:c.id,x:c.x,y:c.y,room:c.room,radius:S.radius});
        for(const d of this.fighters){
          if(d.room!==c.room||d.frozen)continue;
          const x=clamp(c.x,d.x-d.w/2+.5,d.x+d.w/2-.5),y=clamp(c.y,d.y-FT.Fighter.height(d)+.5,d.y-.5);
          if(Math.hypot(x-c.x,y-c.y)<=S.radius&&this.cushionClear(c.x,c.y,x,y,parent))FT.Fighter.cushionHit(this,c,d,x,y);
        }
        // Ordinary mass-limited prop impulses, with no separate damage shortcut.
        for(const p of this.props){
          if(!physicalProp(p)||p.dead||p.frozen||p.carrier||p.room!==c.room)continue;
          const py=p.y-p.h/2, dx=p.x-c.x,dy=py-c.y,dist=Math.hypot(dx,dy),edge=Math.hypot(p.w/2,p.h/2);
          if(dist-edge>S.radius||!this.cushionClear(c.x,c.y,p.x,py,p)&&p!==parent)continue;
          const k=clamp((1-Math.max(0,dist-edge)/S.radius)*38/Math.sqrt(p.mass),0,13);
          p.vx+=(sign(dx)||1)*k;p.vy-=k*.65;p.grounded=false;p.ground=null;p.rest0=0;p.owner=c.owner;p.team=c.team;p.armed=40;p.hitT={};
        }
      }
      this.cushions=this.cushions.filter(c=>!c.spent);
    }
    ledClear(x,y,tx,ty) {
      const n=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/3)),tmp=[];
      for(let i=1;i<=n;i++){
        const px=x+(tx-x)*i/n,py=y+(ty-y)*i/n;
        const r={x0:px-.15,y0:py-.15,x1:px+.15,y1:py+.15};
        if(this.blockers(null,r.x0,r.y0,r.x1,r.y1,tmp).some(b=>b.type!=="prop"||propOverlaps(b.ref,r)))return false;
      }
      return true;
    }
    primeLed(p,cause="chain") {
      if(p.dead||p.kind!=="led"||p.ledFuse>0)return false;
      const S=FT.fighters.canary.specials.led;
      p.ledFuse=cause==="strike"?S.strikeDelay:S.chainDelay;p.ledFuseTick=this.tick;p.ledCause=cause;
      this.ev("ledprime",{id:p.id,x:p.x,y:p.y-p.h/2,room:p.room,variant:p.variant,cause});return true;
    }
    explodeLed(p,contact) {
      if(p.dead||p.frozen||this.roomLocked(p.room))return false;
      p.dead=true;
      const x=p.x,y=p.y-p.h/2, room=this.roomAt(x,y), R=room>=0?room:p.room;
      const S=FT.fighters.canary.specials.led;
      this.ev("ledburst",{id:p.id,x,y,room:R,variant:p.variant,contact,radius:S.radius});
      if(!(p.armed>0))return true;
      // Schedule neighbours, never recursively explode a stack in one tick.
      for(const q of this.props){
        if(q===p||q.dead||q.kind!=="led"||q.armed<=0)continue;
        const qy=q.y-q.h/2;
        if(Math.hypot(q.x-x,qy-y)<=S.chainRadius&&this.ledClear(x,y,q.x,qy))this.primeLed(q);
      }
      const ownStop=this.stops.find(s=>s.owner===p.owner&&s.t>0);
      for(const d of this.fighters){
        if(this.roomLocked(R)||ownStop&&!this.stops.includes(ownStop))break;
        if(d.room!==R||d.id===p.owner||!FT.Fighter.alive(d)||d.inv>0||d.spawnInv>0||d.team===p.team&&!this.opt.friendlyFire)continue;
        const tx=clamp(x,d.x-d.w/2+.5,d.x+d.w/2-.5),ty=clamp(y,d.y-FT.Fighter.height(d)+.5,d.y-.5);
        if(Math.hypot(tx-x,ty-y)>S.radius||!this.ledClear(x,y,tx,ty))continue;
        FT.Fighter.ledBlastHit(this,p,d,x,y);
      }
      return true;
    }
    ledContact(p) {
      if(p.dead||p.frozen)return !!p.dead;
      const box={x0:p.x-p.w/2,x1:p.x+p.w/2,y0:p.y-p.h,y1:p.y};
      const room=this.roomAt(p.x,p.y-p.h/2);
      // Check physical contacts along the actual substeps, not a full-frame ray
      // through walls. Allies remain transparent when friendly fire is disabled.
      if(p.armed>0)for(const f of this.fighters){
        if(f.id===p.owner||!FT.Fighter.alive(f)||f.inv>0||f.spawnInv>0||f.room!==room||(f.team===p.team&&!this.opt.friendlyFire))continue;
        if(U.overlap(box,{x0:f.x-f.w/2,x1:f.x+f.w/2,y0:f.y-FT.Fighter.height(f),y1:f.y})){
          FT.Fighter.propHit(this,p,f,Math.hypot(p.vx,p.vy));return !!p.dead||!!p.carrier;
        }
      }
      for(const q of this.props){
        if(q===p||q.dead||q.kind==="led"||q.kind==="debris"||q.carrier===p.owner)continue;
        if(U.overlap(box,{x0:q.x-q.w/2,x1:q.x+q.w/2,y0:q.y-q.h,y1:q.y}))return this.explodeLed(p,"prop");
      }
      return false;
    }
    propContact(p) {
      const recall=!!p.note?.recall;
      if(p.dead||p.frozen||p.carrier||p.kind==="led"||p.kind==="stickyNote"||(!recall&&!(p.armed>0)))return false;
      const linear=Math.hypot(p.vx,p.vy);
      // The sweeping edge of an actively tipping heavy object can hit even when
      // its centre is nearly stationary. Do not give idle rolling balls extra damage.
      const angular=p.block&&p.tipTarget!==undefined?Math.abs(p.av)*Math.min(45,Math.hypot(p.w,p.h)/2):0;
      const speed=Math.hypot(linear,angular);if(speed<=2.2)return false;
      const room=this.roomAt(p.x,p.y-p.h/2);
      let hit=false;
      for(const f of this.fighters){
        if((f.grounded&&f.ground===p&&this.rideable(f,p))||this.roomLocked(f.room)||!FT.Fighter.alive(f)||f.inv>0||f.spawnInv>0||(!recall&&f.id===p.owner&&p.kind!=="debris"))continue;
        if(!recall&&p.team>=0&&f.team===p.team&&!this.opt.friendlyFire)continue;
        if(p.hitT[f.id]!==undefined&&this.tick-p.hitT[f.id]<40)continue;
        if(f.room!==(room>=0?room:p.room)&&Math.abs(f.x-p.x)>60)continue;
        const contactX=f.x+(this.recessSpan?Math.round((p.x-f.x)/this.recessSpan)*this.recessSpan:0);
        if(contactX+f.w/2<p.x-p.w/2||contactX-f.w/2>p.x+p.w/2||f.y-FT.Fighter.height(f)>p.y||f.y<p.y-p.h)continue;
        if(!propOverlaps(p,{x0:contactX-f.w/2,x1:contactX+f.w/2,y0:f.y-FT.Fighter.height(f),y1:f.y}))continue;
        const vx=p.vx,vy=p.vy, counter=f.state==="counter"&&f.counterLive;
        FT.Fighter.propHit(this,p,f,speed);hit=true;
        if(!recall||counter||p.carrier)return true;
        // A recalled body keeps its pull after hitting a fighter; each body has
        // its own 40-tick contact ledger, and can hit multiple people per substep.
        p.vx=vx;p.vy=vy;p.armed=Math.max(p.armed,2);

      }
      return hit;
    }
    resolvePropHits() {
      for(const p of this.props)this.propContact(p);
      this.props=this.props.filter(p=>!p.dead);
    }
    separate() {
      const F = this.fighters;
      for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
        const a = F[i], b = F[j];
        if (a.team === b.team || !a.grounded || !b.grounded || a.frozen || b.frozen) continue;
        if (a.state === "ko" || b.state === "ko" || a.state === "dead" || b.state === "dead" || a.inv > 0 || b.inv > 0) continue;
        if (a.heldBy || b.heldBy || a.state === "netted" || b.state === "netted" || a.state === "door" || b.state === "door") continue;
        if(a.yoMate===b.id&&a.yoDue===false&&b.yoDue===false)continue;
        const dx = b.x - a.x, ov = (a.w + b.w) / 2 - Math.abs(dx);
        if (ov > 0 && Math.abs(a.y - b.y) < 30) {
          const push = Math.min(ov / 2, 2.2) * (dx === 0 ? (a.id < b.id ? 1 : -1) : sign(dx));
          if(!(a.char==='dummy'&&Math.abs(a.vx)>24&&a.woodFlow>0))a.vx -= push * 0.15;this.stepX(a,-push);
          if(!(b.char==='dummy'&&Math.abs(b.vx)>24&&b.woodFlow>0))b.vx += push * 0.15;this.stepX(b,push);
        }
      }
    }
    updateDoors() {
      for (const d of [...C.doors,...(C.backgroundDoorPrimary||[])]) {
        const st = this.doorState(d);
        if (this.roomLocked(d.a) || this.roomLocked(d.b)) continue;
        if (st.cd > 0) st.cd--;
        if(!this.roomPaused(d.a)&&!this.roomPaused(d.b)){const target=st.state==="closed"?0:1;st.open=approach(st.open??0,target,st.state==="swing"?.38:.2); }
        if (st.state === "open" || st.state === "swing" || st.state === "broken") {
          const frozen = this.roomPaused(d.a) || this.roomPaused(d.b);
          if (!frozen && st.t > 0) st.t--;
          if (!frozen && st.t <= 0) {
            // A paired depth doorway has one recovery clock, but two physical
            // openings. Wait for both to clear before rebuilding the leaf.
            const leaves=d.background?C.backgroundDoorLeaves.filter(l=>l.id===d.id):[d];
            const occupied=l=>this.fighters.some(b=>!b.dead&&!b.heldBy&&(!l.background||b.room===l.room)&&b.x+b.w/2>l.x0&&b.x-b.w/2<l.x1&&b.y>l.y0&&b.y-b.h<l.y1)||this.props.some(b=>!b.dead&&!b.carrier&&(!l.background||b.room===l.room)&&b.x+b.w/2>l.x0&&b.x-b.w/2<l.x1&&b.y>l.y0&&b.y-b.h<l.y1);
            const destroyed=st.hp===0||st.state==="broken";
            if(destroyed){st.state="broken";st.glass=false;}
            if(!leaves.some(occupied)){
              st.state="closed";
              if(destroyed){st.hp=FT.doorRule(d,"hp");st.glass=true;}
              else for(const l of leaves)this.ev("doorclose",{x:(l.x0+l.x1)/2,y:l.y1-60,room:l.room??l.a,other:l.background?undefined:l.b,door:d.id});
              // Keep st.open: the same eased closing animation runs on both leaves.
            }
          }
        }
      }
    }
    switchBox(sw){return {x0:sw.x-9,x1:sw.x+9,y0:sw.y-75,y1:sw.y-42};}
    propSwitchContact(p){
      if(p.frozen||p.dead||p.carrier||p.seat!==undefined||Math.hypot(p.vx,p.vy)<1.5)return;
      const r={x0:p.x-p.w/2,x1:p.x+p.w/2,y0:p.y-p.h,y1:p.y};
      for(const sw of C.switches){if(!U.overlap(r,this.switchBox(sw)))continue;
        p.switchHits??={};if(p.switchHits[sw.id]===this.tick||this.tick-(p.switchHits[sw.id]??-999)<18)continue;
        p.switchHits[sw.id]=this.tick;this.hitLift(sw);
      }
    }
    hitLift(sw){const st=this.lifts[sw.lift];this.callLift(sw,st.y===sw.y);}
    updateLifts() {
      C.lifts.forEach((l, i) => {
        const st = this.lifts[i];
        const room = st.y < l.yTop + 60 ? l.rooms[1] : l.rooms[0];
        if (l.rooms.some(r=>this.roomPaused(r))) {st.v=0;return;}
        if (st.y === st.target) { st.v = 0; return; }
        const dy = clamp(st.target - st.y, -2.6, 2.6);
        // A solid platform must not move through an occupied shaft. Riders move
        // with the deck; a body beneath an arriving deck can step out before it continues.
        const bodies=[...this.fighters,...this.props].filter(b=>!b.dead&&!b.carrier&&!b.heldBy&&b.state!=="dead");
        const riders=bodies.filter(b=>b.grounded&&b.ground?.lift===i&&!b.frozen&&b.x+b.w/2>l.x0&&b.x-b.w/2<l.x1);
        const riderSet=new Set(riders);
        const blocked=bodies.some(b=>{
          if(riderSet.has(b)||b.x+b.w/2<=l.x0||b.x-b.w/2>=l.x1)return false;
          const h=b.seat===undefined?b.h:FT.Fighter.height(b);
          return b.y>Math.min(st.y,st.y+dy)+.1&&b.y-h<Math.max(st.y,st.y+dy)+10-.1;
        })||riders.some(b=>{
          const h=b.seat===undefined?b.h:FT.Fighter.height(b);
          return this.blockers(b,b.x-b.w/2+.1,b.y+dy-h+.1,b.x+b.w/2-.1,b.y+dy-.1,[]).some(q=>q.ref?.lift!==i&&!riderSet.has(q.ref));
        });
        if(blocked){st.v=0;return;}
        for(const b of riders)b.y+=dy;
        st.y += dy; st.v = dy;
        if (st.y === st.target) this.ev("liftstop", { x: (l.x0 + l.x1) / 2, y: st.y, room });
      });
    }
    callLift(sw, ride = false) {
      if (!sw) return;
      const l = C.lifts[sw.lift], st = this.lifts[sw.lift];
      if (st.y !== st.target) return;
      const target = ride ? (st.y === l.yBot ? l.yTop : l.yBot) : sw.y;
      if (target === st.y) return;
      st.target = target;
      this.ev("lift", { x: sw.x, y: sw.y - 60, room: sw.room });
    }
    updateSpills() {
      for (const s of this.spills) if (!this.roomPaused(s.room)) s.life--;
      this.spills = this.spills.filter(s => s.life > 0);
    }
    ping(f, kind) {
      const last = this.pings.find(p => p.id === f.id);
      if (last && this.tick - last.at < 45) return;
      this.pings = this.pings.filter(p => p.id !== f.id);
      this.pings.push({ id: f.id, team: f.team, room: f.room, x: f.x, y: f.y - 90, kind: kind || "here", at: this.tick, until: this.tick + 60 * 8 });
      this.ev("ping", { team: f.team, id: f.id, room: f.room });
    }
  }
  FT.World = World; FT.underpass = underpass; FT.KINDS = KINDS; FT.PHYS = PHYS; FT.STRENGTH = STRENGTH; FT.BREAK_STR = BREAK_STR; FT.tromboneSize = tromboneSize; FT.propSize=propSize; FT.propSpin=propSpin; FT.propOverlaps=propOverlaps;
  FT.springboardVelocity=speed=>-Math.min(18,Math.max(11,speed*1.25));
})(globalThis);
