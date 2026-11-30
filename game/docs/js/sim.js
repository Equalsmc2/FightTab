/* FightTab authoritative simulation: fixed 60 Hz step shared by offline, LAN and online play.
   Rendering never changes state. All state is plain data so snapshots are cheap. */
(function (g) {
  "use strict";
  const FT = g.FT, U = FT.util, { clamp, sign, approach } = U;
  const C = FT.campus;
  const SUB = 7;
  // kind: [w, h, mass, material, hp, liftable, blocking, restitution, friction]
  const KINDS = {
    chair: [30, 36, 6, "wood", 46, 1, 0, 0.25, 0.5], desk: [64, 40, 18, "wood", 110, 1, 1, 0.15, 0.7],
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
    debris: [10, 6, 0.4, "wood", 9999, 0, 0, 0.25, 0.6]
  };
  const STRENGTH = { glass: 60, wood: 150, plastic: 120, metal: 260, paper: 40, can: 30, brass: 9999, rubber: 9999, concrete: 9999 };
  // Breakable thresholds (impact = mass * speed). Below strength: no damage.
  const BREAK_STR = { window: 60, skylight: 170, floor: 140 };

  // Small LED projectiles and loose debris keep their own lightweight contact rules.
  const physicalProp = p => p && Object.prototype.hasOwnProperty.call(KINDS,p.kind) && p.kind !== "led" && p.kind !== "debris";
  const propCollider = p => physicalProp(p) && !p.dead && !p.carrier;
  // A conservative rotated footprint, shared by simulation and guest rendering.
  function tromboneSize(ang, ext) {
    const l = ext ? 106 : 70, h = 26, c = Math.abs(Math.cos(ang)), sn = Math.abs(Math.sin(ang));
    return { w: l * c + h * sn, h: l * sn + h * c };
  }

  class World {
    constructor(opt = {}) {
      this.opt = Object.assign({ mode: "rivalry", seed: 1, captureLimit: 3, timeLimit: 8 * 60 * 60, respawn: 300,
        bannerReturn: 24 * 60, practice: false, friendlyFire: false }, opt);
      this.rng = U.rng(this.opt.seed);
      this.tick = 0; this.nextId = 1;
      this.fighters = []; this.props = []; this.spills = []; this.stops = []; this.resumeRooms = {}; this.nets=[];
      this.events = []; this.pings = [];
      this.doors = C.doors.map(d => ({ id: d.id, state: "closed", t: 0, hp: 3, cd: 0, dir: 0 }));
      this.breaks = C.breakables.map(b => ({ id: b.id, hp: b.hp, broken: false }));
      this.lifts = C.lifts.map(l => ({ id: l.id, y: l.yBot, target: l.yBot, v: 0 }));
      this.banners = C.stands.map((s, t) => ({ kind: "banner", w: 16, h: 72, mass: 3, ang: 0, team: t, state: "stand", x: s.x, y: -2, vx: 0, vy: 0, carrier: 0, timer: 0, lock: 0, lockTeam: -1, room: this.roomAt(s.x, -30), grounded: true }));
      this.match = { score: [0, 0], time: this.opt.timeLimit, over: false, winner: -1, reason: "", caps: [] };
      this.staticPlats = C.plats.map((p, i) => Object.assign({ id: "p" + i }, p));
      this.anchors=this.buildAnchors();
      this.climbs=C.ladders.concat(C.anchors.filter(a=>a.kind==="rope").map(a=>({
        x0:a.x-6,x1:a.x+6,y0:a.y-365,y1:0,kind:"rope"})));
      this.grid = this.buildGrid();
      if (!this.opt.noProps) for (const p of C.props) this.addProp(p.kind, p.x, p.y, { variant: p.variant });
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
      this.props.push(p); return p;
    }
    addFighter(o) {
      const prof = FT.fighters[o.char || "canary"];
      const sp = C.spawns[o.team][o.seat % 8];
      const f = {
        id: this.nextId++, seat: o.seat, team: o.team, name: o.name || "Canary", char: prof.id, cpu: !!o.cpu, human: !!o.human,
        x: sp.x, y: sp.y, vx: 0, vy: 0, w: prof.w, h: prof.h, mass: prof.mass, face: o.team ? -1 : 1, grounded: true, ground: null,
        room: this.roomAt(sp.x, -40), hp: prof.hp, state: "stand", sf: 0, move: "", hitIds: [], hitAny: false, chain: [], atkSerial: 0,
        hs: 0, hitstop: 0, inv: 0, armorT: 0, jumps: prof.airJumps, airDash: 1, lassoUsed: false, fastFall: false,
        combo: { hits: 0, used: {}, wb: false, gb: false, by: 0, grav: 1, dmg: 0 }, kd: false, trip: false, wbFlag: false, gbFlag: false, slamOk: false,
        escapeCd: 0, slamCd: 0, tromb: 0, trombT: 0, trombExt: false,
        stopCharge: 0, stopRecharge: 0, lasso: null, carry: null, heldBy: 0, holdT: 0, door: null, doorLock: 0, doorLockId: -1,
        drop: null, dropT: 0, guardT: 0, parryCd: 0, respawn: 0, spawnInv: 0, ladder: -1, held: 0, prevHeld: 0, buf: {}, pdir: {},
        stairBias: 0, hitstunAttacker: 0, stats: { kos: 0, downs: 0, caps: 0, returns: 0, dmg: 0, steals: 0 }, banner: -1,
        lastHitBy: 0, frozen: false, label: o.label || "", school: o.team, uniform: o.uniform ?? o.team, color: o.color ?? o.seat
      };
      this.fighters.push(f); return f;
    }
    // ---------- queries ----------
    roomAt(x, y) {
      const R = C.rooms;
      for (let i = 0; i < R.length; i++) { const r = R[i]; if (x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1) return i; }
      return -1;
    }
    fighter(id) { return this.fighters.find(f => f.id === id); }
    prop(id) { return this.props.find(p => p.id === id); }
    ev(t, o = {}) { o.t = t; o.tick = this.tick; this.events.push(o); }
    isFrozen(b) { return b.frozen; }
    stopIn(room) { return this.stops.find(s => s.room === room); }
    plats() {
      const out = this.staticPlats.slice();
      C.lifts.forEach((l, i) => out.push({ id: "lift" + i, x0: l.x0, x1: l.x1, y0: this.lifts[i].y, y1: this.lifts[i].y, kind: "lift", lift: i }));
      return out;
    }
    // Everything a body cannot pass through horizontally/vertically.
    blockers(b, x0, y0, x1, y1, out) {
      out.length = 0;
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
      for (const p of this.props) {
        if (p === b || p.dead || p.carrier || (!p.block && !(physicalProp(b) && propCollider(p)))) continue;
        const low=b?.state==="slide" || b?.state==="landroll";
        const bottom=low && p.kind==="desk" && p.grounded && !p.armed?p.y-p.h+9:p.y;
        const px0 = p.x - p.w / 2, px1 = p.x + p.w / 2, py0 = p.y - p.h;
        if (px0 < x1 && px1 > x0 && py0 < y1 && bottom > y0) out.push({ x0: px0, y0: py0, x1: px1,y1:bottom,type: "prop", ref: p });
      }
      return out;
    }
    surfaceY(p, x) { if (p.x1 === p.x0) return p.y0; const t = clamp((x - p.x0) / (p.x1 - p.x0), 0, 1); return p.y0 + (p.y1 - p.y0) * t; }
    // Supports under a body within a vertical window (for walking along slopes/stairs/lifts).
    supports(b, range) {
      const res = [], hw = b.w / 2 - 2;
      const list = this.blockers(b, b.x - hw, b.y - range, b.x + hw, b.y + range, this._sup || (this._sup = []));
      for (const s of list) if (s.y0 >= b.y - range && s.y0 <= b.y + range) res.push({ y: s.y0, ref: s.ref, kind: s.type });
      for (const p of this.plats()) {
        if (b.x < p.x0 || b.x > p.x1) continue;
        if (b.drop && b.drop === p.id && b.dropT > 0) continue;
        const y = this.surfaceY(p, b.x);
        if (y >= b.y - range && y <= b.y + range) res.push({ y, ref: p, kind: "plat", slope: p.y0 !== p.y1 });
      }
      return res;
    }
    // ---------- physics ----------
    moveBody(b) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) / SUB));
      for (let i = 0; i < n; i++) {
        this.stepX(b, b.vx / n);
        if(b.dead || (b.frozen&&this.roomResuming(b.room)) || (b.seat!==undefined && FT.Fighter.catchLaunched(this,b)))break;
        if(b.kind==="led"&&this.ledContact(b))break;
        if(physicalProp(b)&&this.propContact(b))break;
        this.stepY(b, b.vy / n);
        if(b.dead || (b.frozen&&this.roomResuming(b.room)) || (b.seat!==undefined && FT.Fighter.catchLaunched(this,b)))break;
        if(b.kind==="led"&&this.ledContact(b))break;
        if(physicalProp(b)&&this.propContact(b))break;
      }
      if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) { b.x = C.rooms[Math.max(0, b.room)].x0 + 100; b.y = C.rooms[Math.max(0, b.room)].y1 - 2; b.vx = b.vy = 0; }
    }
    stepX(b, dx) {
      if (!dx) { if (b.grounded) this.follow(b); return; }
      let nx = b.x + dx;
      const isF = !!b.seat || b.seat === 0;
      const bodyH=isF?FT.Fighter.height(b):b.h;
      const box = this.blockers(b, nx - b.w / 2, b.y - bodyH + 2, nx + b.w / 2, b.y - 2, this._bx || (this._bx = []));
      let hit = null;
      // Resolve the nearest solid first. A prop cannot transfer force through a wall.
      if (physicalProp(b)) box.sort((a,c)=>dx>0?a.x0-c.x0:c.x1-a.x1);
      for (const s of box) {
        if (physicalProp(b)) {
          if (s.x0 >= nx+b.w/2 || s.x1 <= nx-b.w/2) continue;
          // Allow pre-existing overlaps (e.g. dropped or rotated props) to separate.
          if(s.type==="prop" && (s.ref.x-b.x)*dx<0) continue;
        }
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
        if (dx > 0) nx = Math.min(nx, s.x0 - b.w / 2); else nx = Math.max(nx, s.x1 + b.w / 2);
        hit = s;
        if(physicalProp(b))break;
      }
      // never move backwards through a wall due to clamping
      if (dx > 0 && nx < b.x) nx = b.x; if (dx < 0 && nx > b.x) nx = b.x;
      b.x = nx;
      if (hit) this.onWall(b, hit, dx);
      if (b.grounded) this.follow(b);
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
          if (s.type === "door") continue;
          if (s.y0 < land) { land = s.y0; ref = s.ref; kind = s.type; }
        }
        for (const p of this.plats()) {
          if (b.x < p.x0 || b.x > p.x1) continue;
          if (b.drop && b.drop === p.id && b.dropT > 0) continue;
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
          if (s.y1 > b.y - b.h + 1) continue;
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
    follow(b) {
      const cand = this.supports(b, 15);
      if (!cand.length) { b.grounded = false; b.ground = null; return; }
      let pick = null;
      const pref = b.prefV || 0; // -1 prefer higher (up held), +1 prefer lower (down held)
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
      b.grounded = true; b.ground = ref;
      if (b.seat !== undefined) { FT.Fighter.land(this, b, speed); return; }
      // props
      if (b.kind === "led") { this.explodeLed(b,"floor"); return; }
      if (physicalProp(b) && kind === "prop") {
        this.collideProps(b,ref,"vy",1);
        // A resting stack follows its support, but an impact that moves the lower
        // object must not turn the upper object into a permanently grounded body.
        if (b.vy < -0.35 || (!ref.frozen && !ref.grounded && ref.vy>0.35) || b.dead || ref.dead) {
          b.grounded=false;b.ground=null;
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
        p.armed = Math.max(p.armed, 35); p.hitT = {};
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
      // Carry attack attribution down the chain, not just along the first throw.
      // A target moving into the impact can also pass its own attack back.
      const aa=a.armed>0,bb=b.armed>0;
      const ea=.5*a.mass*Math.max(0,va*dir)**2,eb=.5*b.mass*Math.max(0,-vb*dir)**2;
      const pass=(from,to)=>{to.owner=from.owner;to.team=from.team;to.token=from.token||0;to.armed=Math.max(to.armed,60);to.hitT={};};
      if(closing>2.2){
        if(aa&&(!bb||ea>=eb)&&Math.abs(dvB)>.35)pass(a,b);
        else if(bb&&(!aa||eb>ea)&&j/a.mass>.35)pass(b,a);
        else if(!aa&&!bb&&closing>=5){for(const p of [a,b])if(Math.hypot(p.vx,p.vy)>2.2){p.owner=0;p.team=-1;p.token=0;p.armed=35;p.hitT={};}}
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
      if (impact > 25) this.ev("impact", { x: p.x, y: p.y - p.h / 2, room: p.room, mat: p.mat, power: impact, kind: p.kind });
      const str = STRENGTH[p.mat] ?? 100;
      if (impact > str * 0.5) {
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
      this.spills.push({ x0: x - 46, x1: x + 46, y: fy, room, kind, life: 60 * 50 });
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
      st.hp -= impact - str;
      this.ev("crack", { x: b.x, y: b.y - b.h / 2, room: b.room, mat: k.mat, id: k.id });
      if (st.hp <= 0) { this.breakBreakable(k); return true; }
      return false;
    }
    breakBreakable(k) {
      const st = this.breaks[k.id]; if (st.broken) return;
      st.broken = true; st.hp = 0;
      const cx = (k.x0 + k.x1) / 2, cy = (k.y0 + k.y1) / 2;
      this.ev("shatter", { x: cx, y: cy, room: this.roomAt(cx, cy + 30), mat: k.mat, kind: k.kind });
      for (let i = 0; i < 3; i++) this.debris(cx + (this.rng() - 0.5) * (k.x1 - k.x0), cy, k.mat, this.roomAt(cx, cy + 40));
    }
    trySlam(b, d, dx) {
      const st = this.doors[d.id];
      if (st.cd > 0 || st.state !== "closed") return st.state !== "closed";
      const isF = b.seat !== undefined;
      const speed = Math.abs(b.vx);
      const aligned = b.y - b.h >= d.y0 - 6 && b.y <= d.y1 + 6;
      let ok = false;
      if (isF) ok = b.slamOk && speed >= 8 && b.slamCd <= 0 && FT.Fighter.inHitstun(b);
      else ok = b.mass * speed >= 70 && b.lift;
      if (!ok || !aligned) return false;
      st.state = "swing"; st.t = 42; st.cd = 24; st.dir = sign(dx); st.hp -= 1;
      if (st.hp <= 0) st.state = "broken";
      b.vx *= 0.86;
      if (isF) { b.slamCd = 100; b.hs += 8; b.slamOk = false; b.vx = sign(dx) * Math.max(Math.abs(b.vx), 9); b.vy = Math.min(b.vy, -3); b.grounded = false; b.state = "tumble"; }
      this.ev("slam", { x: (d.x0 + d.x1) / 2, y: d.y1 - 60, room: this.roomAt(b.x, b.y - 30), door: d.id, broken: st.state === "broken", power: speed * (b.mass || 1), dir: sign(dx) });
      return true;
    }
    openDoor(d, by) {
      const st = this.doors[d.id];
      if (st.state === "broken") return;
      st.state = "open"; st.t = Math.max(st.t, 26);
      this.ev("door", { x: (d.x0 + d.x1) / 2, y: d.y1 - 60, room: by.room, door: d.id });
    }
    doorBlocked(d, side) {
      // A heavy prop pressed against the far side of the doorway is a barricade.
      const x0 = side > 0 ? d.x1 : d.x0 - 46, x1 = side > 0 ? d.x1 + 46 : d.x0;
      return this.props.some(p => p.block && !p.carrier && p.x + p.w / 2 > x0 && p.x - p.w / 2 < x1 && p.y > d.y0 + 20 && p.y - p.h < d.y1 - 10);
    }
    // ---------- time domains ----------
    roomResuming(room) { return (this.resumeRooms[room] || 0) > 0; }
    roomPaused(room) { return this.roomResuming(room) || this.stops.some(s=>s.room===room && s.t>0); }
    computeFrozen() {
      const live=this.stops.filter(s=>s.t>0);
      const stopped=new Set(live.map(s=>s.room));
      const active=new Set(live.map(s=>s.owner));
      for(const f of this.fighters)f.frozen=this.roomResuming(f.room)||stopped.has(f.room)&&!active.has(f.id)&&!(f.heldBy&&active.has(f.heldBy));
      for(const p of this.props)p.frozen=this.roomResuming(p.room)||stopped.has(p.room)&&!(p.carrier&&active.has(p.carrier))&&!(p.personal>0);
      for(const b of this.banners)b.frozen=this.roomResuming(b.room)||stopped.has(b.room)&&!(b.state==="carried"&&active.has(b.carrier));
    }
    beginStop(f, kind, frames) {
      const s = { owner: f.id, room: f.room, t: frames, max: frames, kind, token: this.nextId++, start: this.tick, team: f.team };
      this.stops.push(s);
      this.ev(kind === "mini" ? "mini" : "stop", { x: f.x, y: f.y - 40, room: f.room, id: f.id });
      return s;
    }
    endStop(s, reason) {
      const i = this.stops.indexOf(s); if (i < 0) return;
      this.stops.splice(i, 1);
      const f = this.fighter(s.owner);
      const roomStillStopped = this.stops.some(t=>t.room===s.room && t.t>0);
      if (!roomStillStopped && !this.roomResuming(s.room)) {
        this.resumeRooms[s.room] = FT.RESUME_FRAMES;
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
        s.t--;
        if (!f || f.state === "ko" || f.state === "dead") this.endStop(s, "ko");
        else if (f.room !== s.room) this.endStop(s, "left");
        else if (s.t <= 0) this.endStop(s, "expired");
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
          b.vy = Math.min(b.vy + 0.55, 12);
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
        const c = this.fighter(b.carrier); if (!c || c.frozen) continue;
        const st = C.stands[c.team];
        if (Math.abs(c.x - st.x) < 56 && Math.abs(c.y - st.y) < 30) caps.push({ b, c });
      }
      if (caps.length) {
        for (const { b, c } of caps) {
          this.match.score[c.team]++; c.stats.caps++; c.banner = -1;
          this.match.caps.push({ tick: this.tick, team: c.team, id: c.id });
          FT.Carry.release(b); b.state = "stand"; b.carrier = 0; b.vx = b.vy = 0; b.grounded = true; b.lock = b.noCatchT = 0; const s = C.stands[b.team]; b.x = s.x; b.y = -2; b.room = this.roomAt(s.x, -30);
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
      const b = this.banners.filter(b => this.canGrabBanner(f,b,box)).sort((a,b) => Math.abs(a.x-f.x)-Math.abs(b.x-f.x) || a.team-b.team)[0];
      if (!b) return false;
      if (b.team === f.team) { this.returnBanner(b,f); return true; }
      b.state = "carried"; b.carrier = f.id; b.timer = 0; b.vx = b.vy = 0; b.grounded = false; b.ground = null; b.face = f.face;
      FT.Carry.release(b); f.banner = b.team; f.stats.steals++;
      this.ev("pickup", { x:b.x, y:b.y-40, room:b.room, team:b.team, id:f.id }); return true;
    }
    moveBodyBanner(body) { body.seat = undefined; this.moveBody(body); }
    dropBanner(b, c) {
      b.state = "dropped"; b.carrier = 0; b.timer = this.opt.bannerReturn; b.grounded = false; b.ground = null;
      if (c) { b.vx = c.vx * 0.5; b.vy = -4; b.room = c.room; c.banner = -1; FT.Carry.clear(this, b, c.x); }
      FT.Carry.release(b);
      b.lock = 20; b.lockTeam = c ? c.team : -1;
      this.ev("drop", { x: b.x, y: b.y - 40, room: b.room, team: b.team });
    }
    returnBanner(b, by) {
      if (by) { by.stats.returns++; }
      FT.Carry.release(b); b.state = "stand"; b.carrier = 0; b.vx = b.vy = 0; b.lock = b.noCatchT = 0; const s = C.stands[b.team]; b.x = s.x; b.y = -2; b.room = this.roomAt(s.x, -30); b.grounded = true;
      this.ev("return", { team: b.team, id: by ? by.id : 0, x: s.x, y: -60, room: b.room });
    }
    passBanner(f, dir) {
      const b = this.banners.find(x => x.carrier === f.id && x.state === "carried"); if (!b) return false;
      b.state = "thrown"; b.carrier = 0; f.banner = -1; b.grounded = false; b.ground = null;
      const up = dir.y < 0, down = dir.y > 0;
      b.vx = (dir.x || f.face) * (up ? 4 : 9) + f.vx * 0.4; b.vy = up ? -11 : down ? 2 : -6;
      FT.Carry.release(b); FT.Carry.clear(this,b,f.x); b.room = f.room; b.lock = 16; b.lockTeam = -2; b.thrower = f.id; b.timer = this.opt.bannerReturn;
      // thrower cannot immediately re-catch; everyone else can
      b.lockTeam = f.team; b.lock = 0; b.noCatch = f.id; b.noCatchT = 18;
      this.ev("pass", { x: f.x, y: f.y - 40, room: f.room, team: b.team, id: f.id });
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
      for (const room of Object.keys(this.resumeRooms)) if (--this.resumeRooms[room] <= 0) delete this.resumeRooms[room];
      this.computeFrozen();
      // fighters: input + state machine
      for (const f of this.fighters) FT.Fighter.input(this, f, inputs ? inputs[f.seat] || 0 : 0);
      for(const f of this.fighters){if(!f.ground?.mass)f.surfaceVX=f.surfaceVY=0;FT.Fighter.update(this,f);}
      FT.Fighter.resolveStops(this);
      this.computeFrozen(); // a newly completed charge freezes props on the same tick
      // props
      for (const p of this.props) {
        const x=p.x,y=p.y;this.updateProp(p);
        if(!p.block)continue;
        for(const f of this.fighters){
          if(f.ground!==p || !f.grounded || f.frozen || f.hitstop>0)continue;
          if(p.dead || p.carrier || p.armed){f.grounded=false;f.ground=null;continue;}
          f.surfaceVX=p.x-x;f.surfaceVY=p.y-y;
          if(f.surfaceVX || f.surfaceVY){
            const nx=f.x+f.surfaceVX,ny=f.y+f.surfaceVY;
            if(!this.blockers(f,nx-f.w/2,ny-FT.Fighter.height(f),nx+f.w/2,ny-1,[]).length){f.x=nx;f.y=ny;}
            else{f.grounded=false;f.ground=null;}
          }
        }
      }
      this.props = this.props.filter(p => !p.dead);
      // combat resolution (simultaneous)
      FT.Fighter.resolveHits(this);
      this.resolvePropHits();
      // fighter separation
      this.separate();
      // world machinery
      this.updateDoors(); this.updateLifts(); this.updateSpills();
      this.updateBanners();
      FT.Fighter.updateNets(this);
      for (const f of this.fighters) { const r = this.roomAt(f.x, f.y - f.h / 2); if (r >= 0) f.room = r; }
      this.updateStops();
      // Publish the final set of personal time domains, including counters, expirations,
      // room exits and contacts, instead of sending a stale frozen bit to remote views.
      this.computeFrozen();
      if (this.opt.mode === "rivalry" && !this.match.over) {
        this.match.time--;
        if (this.match.time <= 0) { const sc = this.match.score; this.finish(sc[0] === sc[1] ? -1 : sc[0] > sc[1] ? 0 : 1, "time"); }
      }
      this.pings = this.pings.filter(p => p.until > this.tick);
    }
    updateProp(p) {
      if (p.frozen) return;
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
        if (FT.Carry) FT.Carry.simStep(this, p, c); else { p.x = c.x + c.face * 4; p.y = c.y - c.h - 2; p.ang = 0; }
        p.vx = c.vx; p.vy = c.vy; p.room = c.room; p.grounded = false; p.av = 0;
        if (p.kind === "trombone") Object.assign(p, tromboneSize(0, p.ext));
        return;
      }
      if (p.life) { p.life--; if (p.life <= 0) { p.dead = true; return; } }
      if (p.armed > 0) p.armed--;
      if (p.kind === "trombone") { this.trombone(p); if (p.dead) return; }
      // A sleeping prop on another prop wakes when its support moves away or breaks.
      if(p.grounded&&physicalProp(p)&&p.ground?.kind&&physicalProp(p.ground)){
        const q=p.ground;
        if(!propCollider(q)||Math.abs(p.x-q.x)>=(p.w+q.w)/2-1||Math.abs(p.y-(q.y-q.h))>1.5){p.grounded=false;p.ground=null;p.rest0=0;}
      }
      const oldAng = p.ang;
      const g = p.kind === "led" ? 0.42 : 0.6;
      if (!p.grounded) { p.vy = Math.min(p.vy + g, 16); p.ang += p.av; }
      else {
        const sp = this.spillAt(p);
        p.vx = approach(p.vx, 0, p.fric * (sp ? 0.15 : 1) * 0.5 + 0.02);
        // settle rotation to a stable face
        const q = Math.round(p.ang / (Math.PI / 2)) * (Math.PI / 2);
        p.ang += (q - p.ang) * 0.35; p.av = 0;
        if (Math.abs(p.ang - q) < 0.01) p.ang = q;
      }
      // Trombone rotates with a continuous footprint; reject rotations that clip geometry.
      if (p.kind === "trombone") {
        const size = tromboneSize(p.ang, p.ext);
        const y = p.grounded ? p.y : p.y + (size.h - p.h) / 2;
        if (this.instrumentFits(p, p.x, y, size.w, size.h)) { p.y = y; p.w = size.w; p.h = size.h; }
        else { p.ang = oldAng; p.av *= -0.35; }
      } else {
        const quarter = Math.abs(Math.round(p.ang / (Math.PI / 2))) % 2 === 1;
        const k = KINDS[p.kind]; p.w = quarter ? k[1] : k[0]; p.h = quarter ? k[0] : k[1];
      }
      if(physicalProp(p)&&!p.grounded&&!p.armed&&p.vy>7){p.armed=35;p.owner=0;p.team=-1;p.token=0;p.hitT={};}
      if (p.grounded && Math.abs(p.vx) < 0.01 && p.rest0 > 30 && this.tick % 15) { p.vx = 0; }
      else this.moveBody(p);
      if (p.grounded && Math.abs(p.vx) < 0.01) p.rest0++; else p.rest0 = 0;
      const r = this.roomAt(p.x, p.y - p.h / 2); if (r >= 0) p.room = r;
      if (p.y > 600) p.dead = true;
      if (p.grounded && Math.abs(p.vx) < 1.5 && p.kind !== "trombone") p.armed = 0;
    }
    instrumentFits(p, x, y, width, height) {
      const eps = 0.05;
      if (this.blockers(p, x - width / 2 + eps, y - height + eps, x + width / 2 - eps, y - eps, []).length) return false;
      // One-way surfaces only oppose extension/rotation from above, not from underneath.
      for (const plat of this.plats()) {
        if (x + width / 2 <= plat.x0 || x - width / 2 >= plat.x1) continue;
        const sy = this.surfaceY(plat, clamp(x, plat.x0, plat.x1));
        if (p.y <= sy + 1 && y > sy + eps && y - height < sy) return false;
      }
      return true;
    }
    strokeInstrument(p, f) {
      const opening = !p.ext, size = tromboneSize(p.ang, opening);
      const dx = Math.cos(p.ang), dy = Math.sin(p.ang), cy = p.y - p.h / 2;
      // Extend only at the slide end. If the new tip meets geometry, move the body
      // backward along the same axis; no arbitrary forward acceleration in free air.
      const shift = opening ? 18 : -18;
      let travel = 0, x, y, fit = false;
      for (; travel <= (opening ? 36 : 0); travel++) {
        x = p.x + dx * (shift - travel);
        y = cy + dy * (shift - travel) + size.h / 2;
        if (this.instrumentFits(p, x, y, size.w, size.h)) { fit = true; break; }
      }
      if (!fit) { this.ev("deny", { id: f.id, x: p.x, y: p.y - p.h / 2, room: p.room }); return; }
      const wasGrounded = p.grounded, oldY = p.y;
      Object.assign(p, { x, y, w: size.w, h: size.h, ext: opening, rest0: 0 });
      f.trombT = 0; // active use keeps the instrument out; abandoned instruments still recall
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
      const f = this.fighter(p.instrumentOwner || p.owner); if (!f) return;
      if (p.slideRequest) {
        const requester = this.fighter(p.slideRequest); p.slideRequest = 0;
        if (requester && requester.tromb === p.id && requester.state !== "ko" && requester.state !== "dead") this.strokeInstrument(p, requester);
      }
      f.trombT++;
      const near = Math.abs(f.x - p.x) < 260 && f.room === p.room;
      const recall = FT.fighters.canary.specials.trombone.recall;
      if (!p.carrier && ((f.trombT > recall && !near) || f.trombT > recall * 2)) {
        p.dead = true; if (f.tromb === p.id) f.tromb = 0; this.ev("recall", { x: p.x, y: p.y - 10, room: p.room, id: f.id });
      }
      if (p.grounded && Math.abs(p.vx) < 1) p.armed = 0;
    }
    explodeLed(p,contact) {
      if(p.dead)return false;
      p.dead=true; // retain incoming velocity until hit resolution has read it
      const room=this.roomAt(p.x,p.y-p.h/2);
      this.ev("ledburst",{id:p.id,x:p.x,y:p.y-p.h/2,room:room>=0?room:p.room,variant:p.variant,contact});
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
          FT.Fighter.propHit(this,p,f,Math.hypot(p.vx,p.vy));return !!p.dead;
        }
      }
      for(const q of this.props){
        if(q===p||q.dead||q.kind==="led"||q.kind==="debris"||q.carrier===p.owner)continue;
        if(U.overlap(box,{x0:q.x-q.w/2,x1:q.x+q.w/2,y0:q.y-q.h,y1:q.y}))return this.explodeLed(p,"prop");
      }
      return false;
    }
    propContact(p) {
      if(p.dead||p.frozen||p.carrier||p.kind==="led"||!(p.armed>0))return false;
      const speed=Math.hypot(p.vx,p.vy);if(speed<=2.2)return false;
      const room=this.roomAt(p.x,p.y-p.h/2);
      for(const f of this.fighters){
        if(this.roomResuming(f.room)||!FT.Fighter.alive(f)||f.inv>0||f.spawnInv>0||(f.id===p.owner&&p.kind!=="debris"))continue;
        if(p.team>=0&&f.team===p.team&&!this.opt.friendlyFire)continue;
        if(p.hitT[f.id]!==undefined&&this.tick-p.hitT[f.id]<40)continue;
        if(f.room!==(room>=0?room:p.room)&&Math.abs(f.x-p.x)>60)continue;
        if(f.x+f.w/2<p.x-p.w/2||f.x-f.w/2>p.x+p.w/2||f.y-FT.Fighter.height(f)>p.y||f.y<p.y-p.h)continue;
        FT.Fighter.propHit(this,p,f,speed);return true;
      }
      return false;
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
        const dx = b.x - a.x, ov = (a.w + b.w) / 2 - Math.abs(dx);
        if (ov > 0 && Math.abs(a.y - b.y) < 30) {
          const push = Math.min(ov / 2, 2.2) * (dx === 0 ? (a.id < b.id ? 1 : -1) : sign(dx));
          a.vx -= push * 0.15; b.vx += push * 0.15;
          this.stepX(a, -push); this.stepX(b, push);
        }
      }
    }
    updateDoors() {
      for (const d of C.doors) {
        const st = this.doors[d.id];
        if (this.roomResuming(d.a) || this.roomResuming(d.b)) continue;
        if (st.cd > 0) st.cd--;
        if (st.state === "open" || st.state === "swing") {
          const frozen = this.stops.some(s => s.room === d.a || s.room === d.b);
          if (!frozen && st.t > 0) st.t--;
          if (st.t <= 0) {
            const busy = this.fighters.some(f => f.x + f.w / 2 > d.x0 && f.x - f.w / 2 < d.x1 && f.y > d.y0 && f.y - f.h < d.y1)
              || this.props.some(p => p.x + p.w / 2 > d.x0 && p.x - p.w / 2 < d.x1 && p.y > d.y0 && p.y - p.h < d.y1);
            if (!busy) { st.state = "closed"; }
          }
        }
      }
    }
    updateLifts() {
      C.lifts.forEach((l, i) => {
        const st = this.lifts[i];
        const room = st.y < l.yTop + 60 ? l.rooms[1] : l.rooms[0];
        if (this.roomPaused(room)) return;
        if (st.y === st.target) { st.v = 0; return; }
        const dy = clamp(st.target - st.y, -2.6, 2.6);
        // carry riders
        for (const b of [...this.fighters, ...this.props]) {
          if (b.grounded && b.ground && b.ground.lift === i && !b.frozen) { b.y += dy; }
        }
        st.y += dy; st.v = dy;
        if (st.y === st.target) this.ev("liftstop", { x: (l.x0 + l.x1) / 2, y: st.y, room });
      });
    }
    callLift(sw) {
      const l = C.lifts[sw.lift], st = this.lifts[sw.lift];
      if (st.y !== st.target) return;
      st.target = st.y === l.yBot ? l.yTop : l.yBot;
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
  FT.World = World; FT.KINDS = KINDS; FT.tromboneSize = tromboneSize;
})(globalThis);
