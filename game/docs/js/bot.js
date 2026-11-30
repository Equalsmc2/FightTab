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
  const DIFF = { easy: { react: 22, guard: 0.25, combo: 0.35, aim: 0.6 }, normal: { react: 14, guard: 0.5, combo: 0.65, aim: 0.8 }, hard: { react: 8, guard: 0.72, combo: 0.9, aim: 0.95 } };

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
          if (d && w.doors[d.id].state === "broken") c -= 40;
          else if (d && w.doorBlocked(d, Math.sign(N.nodes[e.to].x - N.nodes[u].x))) c += 2500; // barricaded: find another way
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
      if (n.room !== f.room) continue;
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
    think(w, f) {
      if (!f || f.state === "dead" || f.frozen) { this.queue.length = 0; return 0; }
      if (f.state === "stopwind") return f.stopCharge < 180 && (f.stopCharge < FT.fighters.canary.stop.minCharge || !w.fighters.some(o=>o.team!==f.team && o.room===f.room && Math.abs(o.x-f.x)<100 && Math.abs(o.y-f.y)<90)) ? B.ability : 0;
      // scripted inputs (combos) take priority while running
      if (this.queue.length) {
        const q = this.queue[0];
        if (q.cond && !q.cond(f, w)) { this.queue.length = 0; }
        else { q.n--; if (q.n <= 0) this.queue.shift(); return q.b; }
      }
      let bits = 0;
      this.modeT--;
      // reflexes in hitstun
      if (FT.Fighter.inHitstun(f)) {
        if (f.combo.hits >= 3 && f.escapeCd <= 0 && this.rng() < 0.05 * this.d.combo) return B.dash;
        if (f.state === "tumble" && f.sf >= f.hs && this.rng() < 0.3) return B.jump;
        return this.di(f);
      }
      const goal = this.chooseGoal(w, f);
      const foe = this.closestFoe(w, f);
      if(f.grounded && f.state==="stand" && f.stopCharge===0 && (!foe || foe.d>300) && !w.stops.some(s=>s.owner===f.id) && this.rng()<.025) return B.ability;
      // carrying: an opportunist uses the stop to slip away, or passes to a teammate ahead
      if (goal.kind === "home" && foe && foe.d < 260 && f.stopCharge >= FT.fighters.canary.stop.minCharge && f.grounded && !w.stops.some(s => s.owner === f.id)) return B.ability;
      if (goal.kind === "home" && foe && foe.d < 90) {
        const homeDir = Math.sign(C.stands[f.team].x - f.x);
        const mate = w.fighters.find(o => o.team === f.team && o !== f && o.state !== "dead" && o.room === f.room && (o.x - f.x) * homeDir > 60 && Math.abs(o.x - f.x) < 360 && Math.abs(o.y - f.y) < 80);
        if (mate && this.rng() < 0.2) { f.face = homeDir; return B.pass | (homeDir > 0 ? B.right : B.left); }
      }
      const myStop = w.stops.find(s => s.owner === f.id);
      if (myStop && foe && goal.kind !== "home") return this.stopPlay(w, f, foe.o);
      if (foe && this.shouldFight(w, f, foe, goal)) { bits = this.fight(w, f, foe.o, foe.d); if (bits !== null) return bits; }
      return this.navigate(w, f, goal);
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
    chooseGoal(w, f) {
      const my = w.banners[f.team], theirs = w.banners[1 - f.team];
      if (theirs.state === "carried" && theirs.carrier === f.id) return { kind: "home", x: C.stands[f.team].x, y: 0, room: w.roomAt(C.stands[f.team].x, -30) };
      if (my.state === "carried") { const c = w.fighter(my.carrier); if (c) return { kind: "hunt", x: c.x, y: c.y, room: c.room, id: c.id }; }
      if (my.state === "dropped" || my.state === "thrown") return { kind: "recover", x: my.x, y: my.y, room: my.room };
      if (theirs.state === "dropped" || theirs.state === "thrown") return { kind: "steal", x: theirs.x, y: theirs.y, room: theirs.room };
      if (theirs.state === "carried") {
        const c = w.fighter(theirs.carrier);
        if (c && c.team === f.team) return { kind: "escort", x: c.x - c.face * 60, y: c.y, room: c.room, id: c.id };
      }
      // independent choice between defending and raiding, re-evaluated now and then
      if (this.modeT <= 0) {
        this.modeT = 600 + Math.floor(this.rng() * 600);
        const mates = w.fighters.filter(o => o.team === f.team && o !== f && o.state !== "dead");
        const home = C.stands[f.team];
        const defenders = mates.filter(o => Math.abs(o.x - home.x) < 1400 && o.y > -600).length;
        this.mode = defenders === 0 && this.rng() > this.aggr + 0.15 ? "defend" : "attack";
        // respond to a fresh team ping sometimes
        const ping = w.pings.find(p => p.team === f.team && p.id !== f.id && w.tick - p.at < 240);
        if (ping && this.rng() < 0.5) { this.mode = "ping"; this.pingTo = ping; }
      }
      if (this.mode === "defend") { const h = C.stands[f.team]; return { kind: "defend", x: h.x + (f.team ? -260 : 260), y: 0, room: w.roomAt(h.x, -30) }; }
      if (this.mode === "ping" && this.pingTo) return { kind: "ping", x: this.pingTo.x, y: this.pingTo.y + 90, room: this.pingTo.room };
      const st = C.stands[1 - f.team];
      return { kind: "raid", x: st.x, y: 0, room: w.roomAt(st.x, -30) };
    }
    shouldFight(w, f, foe, goal) {
      const carrying = w.banners[1 - f.team].carrier === f.id;
      // fight back for a while after being hit, then return to the objective
      if (f.hp < this.lastHp - 2 && foe.d < 200) this.aggroT = 60 + Math.floor(this.aggr * 90);
      this.lastHp = f.hp;
      if (this.aggroT > 0) this.aggroT--;
      if (goal.kind === "hunt" && foe.o.id === goal.id) return true;
      if (carrying) return foe.d < 55 && this.aggroT > 0 && this.rng() < 0.5;
      if (goal.kind === "recover" || goal.kind === "steal") return foe.d < 70;
      if (goal.kind === "defend" || goal.kind === "escort") return foe.d < 420;
      if (w.banners[1 - foe.o.team] && w.banners[f.team].carrier === foe.o.id) return true;
      if (this.aggroT > 0) return foe.d < 140;
      return foe.d < 50 + this.aggr * 40;
    }
    // ---------------------------------------------------------------- combat
    fight(w, f, o, dist) {
      const dx = o.x - f.x, dy = o.y - f.y, adx = Math.abs(dx);
      const face = sign(dx) || f.face;
      const dirKey = face > 0 ? B.right : B.left, awayKey = face > 0 ? B.left : B.right;
      const busy = !["stand", "crouch", "air", "land", "dash", "guard"].includes(f.state);
      if (busy) return 0;
      // defence: react to a committed attack in range
      if (o.state === "attack" && adx < 95 && Math.abs(dy) < 70) {
        if (this.react <= 0) this.react = this.d.react + Math.floor(this.rng() * 6);
        this.react--;
        if (this.react <= 1) {
          const m = FT.fighters.canary.moves[o.move];
          const r = this.rng();
          if (m && o.sf < m.s && f.cdCounter <= 0 && r < 0.18) { this.react = 0; return B.special | B.down; }
          if (r < this.d.guard) {
            const low = m && m.hit[0] && m.hit[0].guard === "low";
            this.queue = [{ n: 14, b: B.guard | (low ? B.down : 0) }]; this.react = 0; return B.guard | (low ? B.down : 0);
          }
          if (r < this.d.guard + 0.12) { this.react = 0; return B.dash | B.guard | awayKey; }
        }
      } else this.react = 0;
      // time stop: decisive moments only
      if (f.stopCharge >= FT.fighters.canary.stop.minCharge && f.grounded) {
        const carrier = w.banners[f.team].carrier === o.id;
        if ((carrier && adx < 320) || (o.state === "attack" && adx < 120 && this.rng() < 0.03) || (f.hp < 35 && adx < 100 && this.rng() < 0.02)) return B.ability;
      }
      if (f.state === "guard") return 0;
      // grounded spacing game
      if (f.grounded) {
        if (dy < -90 && adx < 80) return this.rng() < 0.5 ? (B.up | B.medium) : B.jump;
        if (adx > 150 && adx < 260 && Math.abs(dy) < 60 && !f.tromb && f.banner < 0 && this.rng() < 0.03) return B.special;
        if (adx > 110 && adx < 230 && Math.abs(dy) < 50 && f.cdLed <= 0 && this.rng() < 0.035) return B.special | dirKey;
        if (adx < 62 && Math.abs(dy) < 40) {
          f.face = face;
          const r = this.rng();
          if (o.state === "guard" && r < 0.35) return B.grab;
          if (r < this.d.combo) { this.queueCombo(face); return 0; }
          return r < 0.85 ? (B.down | B.medium) : B.light;
        }
        if (adx < 200 && this.rng() < 0.08 && f.cdLed > 0) return dirKey | B.dash;
        return dirKey | (dy < -60 && this.rng() < 0.04 ? B.jump : 0);
      }
      // airborne: drift in and swat
      if (adx < 70 && Math.abs(dy) < 70) return dy > 20 ? (B.down | B.heavy) : dy < -30 ? (B.up | B.medium) : B.medium;
      return dirKey;
    }
    queueCombo(face) {
      const hit = f => f.hitAny && !f.blocked;
      const fwd = face > 0 ? B.right : B.left;
      const r = this.rng();
      if (r < 0.45) this.queue = [ // light > medium > launcher > jump > air medium > air dash > heel drop
        { n: 1, b: B.light }, { n: 6, b: 0 }, { n: 1, b: B.medium, cond: hit }, { n: 9, b: 0 }, { n: 1, b: B.up | B.heavy, cond: hit }, { n: 12, b: 0 },
        { n: 1, b: B.jump, cond: hit }, { n: 8, b: 0 }, { n: 1, b: B.medium }, { n: 8, b: 0 }, { n: 1, b: B.dash | fwd, cond: hit }, { n: 5, b: 0 }, { n: 1, b: B.down | B.heavy }];
      else if (r < 0.75) this.queue = [{ n: 1, b: B.down | B.light }, { n: 6, b: 0 }, { n: 1, b: B.down | B.medium, cond: hit }, { n: 10, b: 0 }, { n: 1, b: fwd | B.heavy, cond: hit }];
      else this.queue = [{ n: 1, b: B.light }, { n: 6, b: 0 }, { n: 1, b: B.medium, cond: hit }, { n: 10, b: 0 }, { n: 1, b: B.heavy, cond: hit }];
    }
    stopPlay(w, f, o) {
      // during her own stop: reposition next to the most important target and land one decisive hit
      const carrier = w.fighters.find(x => x.team !== f.team && x.room === f.room && w.banners[f.team].carrier === x.id) || o;
      const dx = carrier.x - f.x, face = sign(dx) || f.face;
      if (Math.abs(dx) > 70) return face > 0 ? B.right : B.left;
      if (f.face !== face) return face > 0 ? B.right : B.left;
      return (face > 0 ? B.right : B.left) | B.heavy;
    }
    // ---------------------------------------------------------------- navigation
    navigate(w, f, goal) {
      const key = goal.kind + ":" + Math.round(goal.x / 200) + ":" + goal.room;
      const here = nearestNode(f);
      const dest = nodeFor(goal.x, goal.y, goal.room);
      if (key !== this.goalKey || !this.plan || --this.repath <= 0) {
        if (key !== this.goalKey) this.jitter = Math.floor(this.rng() * 1e6); this.goalKey = key; this.repath = 240; this.plan = path(w, here, dest, this.jitter) || []; this.step = 0; this.start = here;
        // skip a first waypoint that lies behind us on the way to the second
        while (this.plan.length >= 2 && this.plan[0].type === "walk") {
          const n0 = N.nodes[this.plan[0].node], n1 = N.nodes[this.plan[1].node];
          if (n0.room !== f.room || n1.room !== f.room || Math.abs(n0.y - f.y) > 40 || Math.abs(n1.y - n0.y) > 40) break;
          if (Math.abs(f.x - n1.x) <= Math.abs(n0.x - n1.x) + 10) { this.start = this.plan[0].node; this.plan.shift(); } else break;
        }
      }
      // same room as goal and no more edges needed: walk straight to it
      if (!this.plan.length || this.step >= this.plan.length) return this.walkTo(w, f, goal.x, goal.y, "walk");
      const nx = this.plan[this.step], node = N.nodes[nx.node];
      // advance when arrived
      if (f.room === node.room && Math.abs(f.x - node.x) < 18 && Math.abs(f.y - node.y) < 40) { this.step++; return this.navigate2(w, f, goal); }
      if (nx.type === "door" && f.room === node.room) { this.step++; return this.navigate2(w, f, goal); }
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
          if (st.state === "broken" || st.state === "swing") return side > 0 ? B.right : B.left;
          const standX = side > 0 ? d.x0 - 24 : d.x1 + 24;
          if (Math.abs(f.x - standX) > 22) return this.walkTo(w, f, standX, f.y, "walk");
          if (f.state === "door") return 0;
          this.tick2 = (this.tick2 || 0) + 1;
          if (w.doorBlocked(d, side) && this.tick2 % 60 === 0) { this.repath = 1; }
          return this.tick2 % 4 === 0 ? B.interact : 0;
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
    walkTo(w, f, x, y, mode) {
      const dx = x - f.x;
      let bits = Math.abs(dx) > 10 ? (dx > 0 ? B.right : B.left) : 0;
      // dash-run along long straight stretches
      if (Math.abs(dx) > 260 && f.grounded && f.state === "stand" && Math.abs(y - f.y) < 30 && w.tick % 34 === this.seat * 4) bits |= B.dash;
      if (y < f.y - 30) bits |= B.up; else if (y > f.y + 30 && f.grounded && f.ground && typeof f.ground.id === "string" && Math.abs(x - f.x) < 140) bits |= B.down | (this.alt() ? B.jump : 0);
      // hop over furniture (and anyone standing in the way) instead of shoving into them
      if (f.grounded && (bits & (B.left | B.right))) {
        const dir = bits & B.right ? 1 : -1;
        if (w.fighters.some(o => o.team !== f.team && o.state !== "dead" && o.room === f.room && Math.abs(o.y - f.y) < 30 && (o.x - f.x) * dir > 0 && Math.abs(o.x - f.x) < 70)) bits |= B.jump;
        if (w.props.some(p => p.block && !p.carrier && Math.abs(p.y - f.y) < 20 && (p.x - f.x) * dir > 0 && Math.abs(p.x - f.x) < p.w / 2 + 30)) bits |= B.jump;
      }
      // unstick: jump over obstacles / furniture
      if (Math.abs(f.x - this.lastX) < 0.5 && bits & (B.left | B.right)) this.stuck++; else this.stuck = 0;
      this.lastX = f.x;
      if (this.stuck > 20 && f.grounded) { this.stuck = 0; bits |= B.jump; if (this.rng() < 0.3) this.repath = 1; }
      if (!f.grounded && this.stuck > 5 && f.jumps > 0 && f.vy > 0) bits |= B.jump;
      // a long way up with nothing to stand on: try the wire
      if (!f.grounded && y < f.y - 160 && f.vy > 0 && !f.lassoUsed && this.rng() < 0.05) bits |= B.special | B.up;
      return bits;
    }
  }
  FT.Bot = Bot; FT.BotNav = { path, nearestNode };
})(globalThis);
