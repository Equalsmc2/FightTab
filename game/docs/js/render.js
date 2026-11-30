/* Renderer: reads world state, never writes it. */
(function (g) {
  "use strict";
  const FT = g.FT, C = FT.campus, E = () => FT.Env, { clamp, lerp } = FT.util;
  const VIEW_H = 540;
  // Facades end at each school's real exterior wall, so fire escapes, exterior doors and ladders stay in front of them.
  const FACADE_W = 4400;
  const BUILD = [{ school: 0, x0: 0, x1: FACADE_W }, { school: 1, x0: C.TOTAL - FACADE_W, x1: C.TOTAL }];
  const outsideDoor = d => C.rooms[d.a]?.outdoor || C.rooms[d.b]?.outdoor;

  class Renderer {
    constructor(canvas, settings) {
      this.cv = canvas; this.ctx = canvas.getContext("2d");
      this.settings = settings || { shake: 1, flashes: 1, intense: 1, hitboxes: false, labels: true };
      this.cam = { x: 0, y: -540, room: 0, init: false, shake: 0, sx: 0, sy: 0 };
      this.anims = new Map(); this.fx = []; this.pops = []; this.impact = 0; this.stopFx = []; this.t = 0;
      this.resize();
    }
    setViewport(i, n) { this.vpI = i; this.vpN = n; this.resize(); }
    vpRect() {
      const n = this.vpN || 1, i = this.vpI || 0, W = this.cv.width / n;
      return { x: Math.round(W * i), y: 0, w: Math.round(W), h: this.cv.height };
    }
    resize() {
      const dpr = Math.min(2, g.devicePixelRatio || 1);
      const W = this.cv.clientWidth || g.innerWidth, H = this.cv.clientHeight || g.innerHeight;
      if (this.cv.width !== Math.round(W * dpr) || this.cv.height !== Math.round(H * dpr)) { this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr); }
      const vp = this.vpRect();
      this.scale = (vp.h / VIEW_H) * (this.vpN > 1 ? 0.8 : 1);
      this.vw = vp.w / this.scale;
      if (this.vw > 1400) { this.scale = vp.w / 1400; this.vw = 1400; }
      this.vh = vp.h / this.scale;
    }
    anim(f) {
      let a = this.anims.get(f.id);
      if (!a) { a = { dist: 0, hairX: 0, hairY: 0, hvx: 0, hvy: 0, climb: 0, blinkT: 2 + Math.random() * 3, blink: 0, vx: 0, sq: 0, lastG: true }; this.anims.set(f.id, a); }
      return a;
    }
    // ---------------------------------------------------------------- events -> fx
    consume(events, world, localTeam) {
      for (const e of events) {
        const R = e.room;
        switch (e.t) {
          case "hit": {
            const lvl=e.lvl||0, big=lvl>=3||e.dmg>=9;
            this.hitParticles(e);
            if(R===this.cam.room){this.shake(big?5:lvl===2?2.6:1.1);if(big&&e.dmg>=10)this.impact=Math.max(this.impact,2);}
            break;
          }
          case "block": this.fx.push({x:e.x,y:e.y,room:R,kind:"guardEdge",life:9,max:9,r:19,col:"#9fd3ff",live:true}); break;
          case "parry": this.ring(e.x, e.y, R, 34, "#7cf2ff"); this.pop("PARRY", e.x, e.y - 30, R, "#7cf2ff"); if(R===this.cam.room)this.impact = Math.max(this.impact, 2); break;
          case "clash": this.ring(e.x, e.y, R, 40, "#ffe08a"); this.burst(e.x, e.y, R, 12, "#ffe08a", 5, "spark"); this.pop("CLASH", e.x, e.y - 30, R, "#ffe08a"); if(R===this.cam.room){this.shake(5);this.impact=2;} break;
          case "counter": this.pop("COUNTER", e.x, e.y - 40, R, "#f4c430"); this.stopFx.push({ kind: "mini", x: e.x, y: e.y, room: R, t: 0 }); break;
          case "stop": this.stopFx.push({ kind: "full", x: e.x, y: e.y, room: R, t: 0 }); break;
          case "resume": break; // Per-viewport reveal shutter is rendered by the game shell.
          case "stopclash": this.pop("NO STOP", e.x, e.y, R, "#ddd"); break;
          case "slam": this.burst(e.x, e.y, R, 14, "#e8c58a", 5, "wood"); this.ring(e.x, e.y, R, 44, "#fff"); this.pop(e.broken ? "BREAK!" : "SLAM!", e.x, e.y - 50, R, "#ffd27a"); if(R===this.cam.room){this.shake(8);this.impact=3;} break;
          case "shatter": this.burst(e.x, e.y, R, 18, "#d6eefc", 6, "glass"); if(R===this.cam.room)this.shake(4); break;
          case "crack": this.burst(e.x, e.y, R, 4, "#d6eefc", 3, "glass"); break;
          case "break": this.burst(e.x, e.y, R, 10, e.mat === "glass" ? "#d6eefc" : e.mat === "metal" ? "#b9c2cc" : "#c49a6c", 4, e.mat === "glass" ? "glass" : "wood"); break;
          case "impact": if (e.power > 60) this.dust(e.x, e.y, R, 4); break;
          case "wallbounce": {const a=this.anims.get(e.id);if(a)a.wallPose=9;} this.ring(e.x, e.y, R, 30, "#fff"); this.dust(e.x, e.y, R, 6); if(R===this.cam.room)this.shake(5); if(R===this.cam.room)this.impact = Math.max(this.impact, 2); break;
          case "groundbounce": this.dust(e.x, e.y, R, 8); if(R===this.cam.room)this.shake(4); break;
          case "knockdown": this.dust(e.x, e.y, R, 7); break;
          case "land": if ((e.power || 0) > 6) this.dust(e.x, e.y, R, 3); { const a = this.anims.get(e.id); if (a) a.sq = 1; } break;
          case "wallkick": case "jump": case "jump2": this.dust(e.x, e.y, R, 3); break;
          case "throw": {const a=this.anims.get(e.id);if(a){a.throwPose=10;a.throwDir=e.dir;} break;}
          case "strikeprop": if(e.frozen)this.fx.push({x:e.x,y:e.y,room:R,kind:"impactCut",life:7,max:7,dir:e.dir||1,r:14+4*(e.lvl||1),col:"#e9d39b",live:true}); break;
          case "thawprop": if(Math.hypot(e.vx,e.vy)>2)this.fx.push({x:e.x,y:e.y,room:R,kind:"releaseTrace",life:12,max:12,vx:e.vx*.25,vy:e.vy*.25,dir:Math.atan2(e.vy,e.vx),r:Math.min(56,12+Math.hypot(e.vx,e.vy)),col:"#ffe3a4",live:true}); break;
          case "dash": case "airdash": this.dust(e.x, e.y, R, 3); break;
          case "escape": this.ring(e.x, e.y, R, 50, "#ffffff"); this.pop("BREAK AWAY", e.x, e.y - 30, R, "#fff"); break;
          case "tech": this.ring(e.x, e.y - 30, R, 20, "#fff"); break;
          case "ko": this.burst(e.x, e.y, R, 16, "#ffffff", 6, "spark"); this.ring(e.x, e.y, R, 60, "#fff"); if(R===this.cam.room){this.shake(7);this.impact=Math.max(this.impact,3);} break;
          case "spawn": this.ring(e.x, e.y - 36, R, 36, "#ffffff"); break;
          case "ledburst": {const color=({amber:"#ffbd59",white:"#f5f7ff",red:"#ff6868",green:"#91f0a9"})[e.variant]||"#ffbd59";
            this.fx.push({x:e.x,y:e.y,room:R,kind:"hitCore",life:4,max:4,dir:1,r:8,col:color,live:true});
            this.burst(e.x,e.y,R,this.settings.intense?9:5,color,3.5,"spark");this.burst(e.x,e.y,R,3,"#f5f0dc",2,"glass");break;}
          case "led": this.burst(e.x, e.y, R, 5, "#ffcf7a", 2.5, "spark"); break;
          case "slide": this.fx.push({x:e.x,y:e.y,room:R,kind:"contact",life:6,max:6,dir:1,r:10,col:"#ffd36b",live:true}); break;
          case "netstrike": this.burst(e.x,e.y,R,5,"#c7a679",3,"wood"); break;
          case "netbreak": this.burst(e.x,e.y,R,14,"#c7a679",4,"wood"); break;
          case "latch": this.ring(e.x, e.y, R, 12, "#f0b35a"); break;
          case "score": this.pop("CAPTURE!", e.x, e.y - 20, R, e.team ? "#ffb15c" : "#a9cdf5", 1.4); if(R===this.cam.room)this.shake(4); break;
          case "pickup": this.pop("BANNER", e.x, e.y - 20, R, "#ffffff", 0.8); break;
          case "return": this.ring(e.x, e.y, R, 40, "#fff"); break;
          case "deny": this.pop("·", e.x, e.y, R, "#bbb", 0.6); break;
          case "blocked": this.pop("BLOCKED", e.x, e.y - 20, R, "#ff9a7a", 0.8); break;
        }
      }
    }
    // Hit particles are local presentation only: emitted once per confirmed hit.
    // Short contact core, directional sparks, and slower tumbling embers.
    hitParticles(e){
      const lvl=e.lvl||0, tier=lvl>=3||e.dmg>=9?3:Math.max(1,lvl), dir=e.dir<0?-1:1;
      const rich=!!this.settings.intense, count=(rich?[0,8,13,20]:[0,3,5,7])[tier];
      const hue=lvl===0?'#ffe4a7':tier===3?'#ffbe63':'#ffe1a2';
      const base={x:e.x,y:e.y,room:e.room,live:true,hitParticle:true};
      const coreLife=tier===3?5:3;
      this.fx.push({...base,kind:'hitCore',dir,r:7+tier*3,col:hue,life:coreLife,max:coreLife});
      for(let i=0;i<count;i++){
        const angle=(i+.25+Math.random()*.5)/count*Math.PI*2;
        const v=(2.4+tier*1.55)*(.55+Math.random()*.7);
        const life=8+tier*2+Math.random()*5;
        this.fx.push({...base,kind:i%3===0?'hitChip':'hitRay',vx:Math.cos(angle)*v+dir*tier*.85,vy:Math.sin(angle)*v,g:i%3===0?.23:.05,life,max:life,col:i%4===0?'#fffaf0':hue,r:i%3===0?1.4+tier*.38:1+tier*.32,rot:angle});
      }
      if(rich&&tier>=2){const life=10+tier;this.fx.push({...base,kind:'hitWave',dir,r:14+tier*5,col:hue,life,max:life});}
      if(this.fx.length>260)this.fx.splice(0,this.fx.length-260);
    }
    shake(a) { this.cam.shake = Math.max(this.cam.shake, a * this.settings.shake); }
    burst(x, y, room, n, col, sp, kind) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = sp * (0.4 + Math.random());
        this.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === "spark" ? 0 : 1.5), life: 18 + Math.random() * 14, max: 30, col, kind, room, rot: Math.random() * 6, g: kind === "spark" ? 0 : 0.25 });
      }
      if (this.fx.length > 260) this.fx.splice(0, this.fx.length - 260);
    }
    dust(x, y, room, n) { for (let i = 0; i < n; i++) this.fx.push({ x: x + (Math.random() - 0.5) * 20, y: y - 2, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.2, life: 22, max: 22, col: "rgba(230,220,200,.8)", kind: "dust", room, r: 4 + Math.random() * 4, g: -0.02 }); }
    ring(x, y, room, r, col) { this.fx.push({ x, y, life: 12, max: 12, col, kind: "ring", room, r }); }
    pop(s, x, y, room, col, scale = 1) { this.pops.push({ s, x, y, room, col, life: 50, max: 50, scale }); if (this.pops.length > 12) this.pops.shift(); }
    // ---------------------------------------------------------------- camera
    updateCamera(world, focus, dt) {
      const cam = this.cam;
      let fx = 0, fy = -200, room = cam.room;
      if (focus) { fx = focus.rx ?? focus.x; fy = focus.ry ?? focus.y; room = focus.room >= 0 ? focus.room : cam.room; }
      const R = C.rooms[room] || C.rooms[0];
      const vw = this.vw, vh = this.vh;
      const desired=focus?clamp((focus.vx||0)*10,-90,90)+(focus.face||0)*12:0;
      cam.look=cam.init?(cam.look||0)+(desired-(cam.look||0))*(1-Math.exp(-dt*9)):desired;
      const look=cam.look, foe=focus?.state==="attack" && world.fighter(focus.confirmId);
      if(foe && foe.room===room)fy+=clamp((foe.y-fy)*.32,-45,45);
      fy+=clamp((focus?.vy||0)*2.8,-32,26);
      let tx = fx - vw / 2 + look, ty = fy - vh * 0.6;
      const pad = 40;
      if (R.x1 - R.x0 + pad * 2 <= vw) tx = (R.x0 + R.x1) / 2 - vw / 2; else tx = clamp(tx, R.x0 - pad, R.x1 + pad - vw);
      const bottom = R.y1 + 34, top = R.outdoor ? R.y0 : R.y0 - 30;
      if (bottom - top <= vh) ty = bottom - vh; else ty = clamp(ty, top, bottom - vh);
      if (!cam.init) { cam.x = tx; cam.y = ty; cam.init = true; }
      const changed = room !== cam.room; cam.room = room;
      if (changed) cam.blend = 1;
      const k = 1 - Math.exp(-dt * (cam.blend > 0 ? 12 : 15));
      cam.blend = Math.max(0, (cam.blend || 0) - dt * 3);
      cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
      cam.shake *= Math.pow(0.0015, dt); if (cam.shake < 0.2) cam.shake = 0;
      cam.sx = (Math.random() - 0.5) * cam.shake; cam.sy = (Math.random() - 0.5) * cam.shake;
    }
    // ---------------------------------------------------------------- frame
    frame(world, focus, dt, opt = {}) {
      if (FT.PixCampus && this.settings.envStyle !== "vector") return this.framePixel(world, focus, dt, opt);
      return this.frameVector(world, focus, dt, opt);
    }
    frameVector(world, focus, dt, opt = {}) {
      this.t += dt; E().setTime(this.t);
      const ctx = this.ctx, cam = this.cam;
      this.updateCamera(world, focus, dt);
      const view = { x: cam.x + cam.sx, y: cam.y + cam.sy, w: this.vw, h: this.vh };
      const vp = this.vpRect();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save(); ctx.beginPath(); ctx.rect(vp.x, vp.y, vp.w, vp.h); ctx.clip();
      ctx.fillStyle = "#15131a"; ctx.fillRect(vp.x, vp.y, vp.w, vp.h);
      ctx.setTransform(this.scale, 0, 0, this.scale, vp.x - view.x * this.scale, vp.y - view.y * this.scale);
      const cur = cam.room, curR = C.rooms[cur];
      const visRooms = C.rooms.filter(r => r.x1 > view.x && r.x0 < view.x + view.w && r.y1 > view.y && r.y0 < view.y + view.h);
      const outdoorCur = curR.outdoor;
      const anyOutdoor = visRooms.some(r => r.outdoor);
      const Env = E();
      if (anyOutdoor) { Env.sky(ctx, view); Env.skyline(ctx, view); }
      for (const r of visRooms) {
        const P = Env.PAL[r.school === 1 ? 1 : 0];
        if (r.outdoor) { Env.outdoorGround(ctx, r, view); for (const d of C.decor) if (d.room === r.id) Env.decor(ctx, d, P, view); continue; }
        if (outdoorCur) continue;
        Env.interior(ctx, r, P, view);
        for (const d of C.decor) if (d.room === r.id) Env.decor(ctx, d, P, view);
      }
      if (outdoorCur) for (const b of BUILD) if (b.x1 > view.x && b.x0 < view.x + view.w && view.y + view.h > C.ROOF_Y) Env.facade(ctx, b.school, b.x0, b.x1, view);
      const hidden = (x0, y0, x1, y1) => outdoorCur && BUILD.some(b => x0 >= b.x0 - 1 && x1 <= b.x1 + 1 && y0 >= C.ROOF_Y + 1 && y1 <= 1);
      // structure
      for (const s of C.solids) {
        if (s.x1 < view.x - 30 || s.x0 > view.x + view.w + 30 || s.y1 < view.y - 30 || s.y0 > view.y + view.h + 30) continue;
        if (hidden(s.x0, s.y0, s.x1, s.y1)) continue;
        Env.cutSection(ctx, s, view);
      }
      // roof cap over facades
      if (outdoorCur) for (const b of BUILD) { Env.rect(ctx, b.x0, C.ROOF_Y, b.x1 - b.x0, 24, "#6b6570"); Env.rect(ctx, b.x0, C.ROOF_Y, b.x1 - b.x0, 4, "#9a948a"); }
      for (const p of world.plats()) {
        if (p.x1 < view.x || p.x0 > view.x + view.w) continue;
        if (hidden(p.x0, Math.min(p.y0, p.y1), p.x1, Math.max(p.y0, p.y1))) continue;
        Env.platform(ctx, p, Env.PAL[0]);
      }
      C.breakables.forEach(k => { if (k.x1 > view.x && k.x0 < view.x + view.w && !(hidden(k.x0, k.y0, k.x1, k.y1) && k.kind !== "window")) Env.breakable(ctx, k, world.breaks[k.id], view); });
      C.doors.forEach(d => {
        if (d.x1 < view.x - 60 || d.x0 > view.x + view.w + 60) return;
        if (hidden(d.x0, d.y0, d.x1, d.y1) && !outsideDoor(d)) return;
        Env.door(ctx, d, world.doors[d.id], Env.PAL[d.school || 0]);
        const ra = C.rooms[d.a], rb = C.rooms[d.b];
        if (cur === d.a || (outdoorCur && rb.outdoor && !ra.outdoor && false)) Env.doorLabel(ctx, d, "a");
        if (cur === d.b) Env.doorLabel(ctx, d, "b");
      });
      for (const l of C.ladders) if (l.x1 > view.x && l.x0 < view.x + view.w) Env.ladder(ctx, l);
      for (const sw of C.switches) if (sw.x > view.x && sw.x < view.x + view.w && !hidden(sw.x, sw.y - 80, sw.x + 1, sw.y)) Env.lightSwitch(ctx, sw, world.lifts[sw.lift].y !== world.lifts[sw.lift].target);
      for (const a of world.anchors) if (a.kind !== "edge" && a.kind !== "ladder" && a.x > view.x && a.x < view.x + view.w && !hidden(a.x, a.y, a.x + 1, a.y + 1)) Env.anchorMark(ctx, a);
      for (const s of world.spills) if (!hidden(s.x0, s.y - 5, s.x1, s.y)) Env.spill(ctx, s);
      C.stands.forEach((st, i) => { if (st.x > view.x - 100 && st.x < view.x + view.w + 100 && !hidden(st.x, -10, st.x + 1, 0)) Env.bannerStand(ctx, st, i); });
      // entities
      const visible = (room, x, y) => {
        if (room === cur) return true;
        const r = C.rooms[room]; if (!r) return false;
        if (outdoorCur && r.outdoor) return true;
        return x > curR.x0 - 50 && x < curR.x1 + 50 && y > curR.y0 - 40 && y < curR.y1 + 40;
      };
      for (const p of world.props) if (visible(p.room, p.x, p.y) && p.x > view.x - 80 && p.x < view.x + view.w + 80) Env.prop(ctx, opt.interp ? Object.assign({}, p, opt.interp(p)) : p);
      for (const b of world.banners) if (b.state !== "carried" && visible(b.room, b.x, b.y)) Env.bannerFlag(ctx, b, this.t);
      this.drawNets(ctx,world,visible);
      const fighters = world.fighters.filter(f => f.state !== "dead" && visible(f.room, f.x, f.y));
      for (const f of fighters) this.shadow(ctx, world, f);
      for (const f of fighters) this.fighter(ctx, world, f, dt, opt);
      // wires
      for (const f of fighters) if (f.lasso && f.lasso.phase !== "wind") this.wire(ctx, f);
      this.drawFx(ctx, world, dt, visible);
      // fog over other rooms when indoors
      if (!outdoorCur) {
        ctx.fillStyle = "rgba(20,18,26,.86)";
        for (const r of visRooms) if (r.id !== cur) ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
      }
      // time-stop presentation (room-local)
      this.drawStops(ctx, world, view, visRooms, visible, opt);
      if (this.settings.hitboxes) this.debugBoxes(ctx, world);
      this.drawStoredForce(ctx,world,visible);
      // labels: stagger tags that would overlap in a crowd
      const tags = fighters.filter(f => f.state !== "ko").sort((a, b) => a.x - b.x);
      const placed = [];
      for (const f of tags) {
        let lift = 0;
        for (const q of placed) if (Math.abs(q.x - f.x) < 62 && Math.abs(q.y - (f.y - lift)) < 15) lift += 16;
        f.tagLift = lift; placed.push({ x: f.x, y: f.y - lift });
      }
      for (const f of fighters) this.label(ctx, f, opt);
      this.drawPings(ctx, world, opt.team, view);
      this.drawPops(ctx, visible);
      // impact frame
      if (this.impact > 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = `rgba(255,248,230,${0.036 * this.impact * (this.settings.flashes && this.settings.intense ? 1 : 0)})`; ctx.fillRect(vp.x, vp.y, vp.w, vp.h);
        this.impact--;
      }
      ctx.restore();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.view = view;
    }
    // ---------------------------------------------------------------- Campus Reforged pixel pipeline
    // The world is drawn into a low-resolution framebuffer (1 art px = 1.5 world units, Canary's grid),
    // with the camera snapped to whole art pixels, then scaled up with nearest-neighbour sampling
    // (sharp-bilinear when the screen is not an integer multiple). Labels/pops stay crisp on top.
    lowres(w, h) {
      if (!this.lr || this.lr.width !== w || this.lr.height !== h) { this.lr = document.createElement("canvas"); this.lr.width = w; this.lr.height = h; this.lrx = this.lr.getContext("2d"); }
      this.lrx.imageSmoothingEnabled = false; return this.lrx;
    }
    drawPropPx(ctx, p) {
      const spr = FT.PixCampus.propSprite(p);
      if (!spr) { E().prop(ctx, p); return; }
      const PX = 1.5, w = (spr.w + spr.pad * 2) * PX, h = (spr.h + spr.pad * 2) * PX;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(p.x / PX) * PX, Math.round((p.y - p.h / 2) / PX) * PX);
      const q = Math.round((p.ang || 0) / (Math.PI / 2)) * (Math.PI / 2);
      ctx.rotate(Math.abs((p.ang || 0) - q) < 0.03 ? q : p.ang);
      if (p.flip) ctx.scale(-1, 1);
      ctx.drawImage(spr.cv, -w / 2, -h / 2, w, h); ctx.restore();
    }
    withArt(ctx, fn) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); fn(new FT.PixKit.Pen(ctx, this.vxp, this.vyp)); ctx.restore(); }
    framePixel(world, focus, dt, opt = {}) {
      this.t += dt; E().setTime(this.t);
      const main = this.ctx, cam = this.cam, PC = FT.PixCampus, PX = 1.5;
      this.updateCamera(world, focus, dt);
      const vp = this.vpRect(), art = this.scale * PX;
      const Wl = Math.ceil(vp.w / art), Hl = Math.ceil(vp.h / art);
      const vxp = Math.round((cam.x + cam.sx) / PX), vyp = Math.round((cam.y + cam.sy) / PX);
      this.vxp = vxp; this.vyp = vyp;
      const view = { x: vxp * PX, y: vyp * PX, w: Wl * PX, h: Hl * PX };
      const ctx = this.lowres(Wl, Hl);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
      const cur = cam.room, curR = C.rooms[cur];
      const visRooms = C.rooms.filter(r => r.x1 > view.x && r.x0 < view.x + view.w && r.y1 > view.y && r.y0 < view.y + view.h);
      const outdoorCur = curR.outdoor;
      // 1. parallax backdrop (sky, clouds, town) — visible outdoors and through every real window
      PC.drawBackdrop(ctx, vxp, vyp, Wl, Hl, this.t);
      // 2. room layers (cached, world aligned)
      for (const r of visRooms) {
        if (outdoorCur && !r.outdoor) continue;
        const L = PC.bakeRoom(r.id); ctx.drawImage(L.cv, L.ox - vxp, L.oy - vyp);
      }
      if (outdoorCur) for (const b of BUILD) if (b.x1 > view.x && b.x0 < view.x + view.w && view.y + view.h > C.ROOF_Y) { const F = PC.bakeFacade(b.school); ctx.drawImage(F.cv, F.ox - vxp, F.oy - vyp); }
      const hidden = (x0, y0, x1, y1) => outdoorCur && BUILD.some(b => x0 >= b.x0 - 1 && x1 <= b.x1 + 1 && y0 >= C.ROOF_Y + 1 && y1 <= 1);
      // 3. cut sections (walls, slabs) and ground
      C.solids.forEach((s, i) => {
        if (s.x1 < view.x - 30 || s.x0 > view.x + view.w + 30 || s.y1 < view.y - 30 || s.y0 > view.y + view.h + 30) return;
        if (hidden(s.x0, s.y0, s.x1, s.y1)) return;
        if (s.kind === "ground") {
          const y = Math.round(s.y0 / PX) - vyp; ctx.fillStyle = "#2c2522"; ctx.fillRect(0, y, Wl, Hl); ctx.fillStyle = "#3e3430"; ctx.fillRect(0, y, Wl, 2);
          // 1.5.2: each ground-floor room has its own section (floor slab, lawn, curb, plaza) under its floor
          if (PC.groundSection) for (const r of C.rooms) if (r.y1 === 0 && r.x1 > view.x && r.x0 < view.x + view.w) { const g = PC.groundSection(r.id); ctx.drawImage(g.cv, g.ox - vxp, y); }
          return;
        }
        const a = PC.solidArt(i); if (a) ctx.drawImage(a.cv, a.ox - vxp, a.oy - vyp);
      });
      // 4. dynamic gameplay objects: lift, glass/floor breakables, doors, ladders, switches, spills
      this.withArt(ctx, pen => {
        C.lifts.forEach((l, i) => { if (l.x1 > view.x && l.x0 < view.x + view.w && !hidden(l.x0, world.lifts[i].y - 1, l.x1, world.lifts[i].y)) PC.drawLift(pen, l, world.lifts[i].y); });
        C.breakables.forEach(k => { if (k.x1 > view.x && k.x0 < view.x + view.w && !(hidden(k.x0, k.y0, k.x1, k.y1) && k.kind !== "window")) PC.drawBreakable(pen, k, world.breaks[k.id]); });
        C.doors.forEach(d => {
          if (d.x1 < view.x - 60 || d.x0 > view.x + view.w + 60 || (hidden(d.x0, d.y0, d.x1, d.y1) && !outsideDoor(d))) return;
          PC.drawDoor(pen, d, world.doors[d.id]);
          if (cur === d.a) PC.drawDoorSign(pen, d, "a"); if (cur === d.b) PC.drawDoorSign(pen, d, "b");
        });
        for (const l of C.ladders) if (l.x1 > view.x && l.x0 < view.x + view.w) PC.drawLadder(pen, l);
        for (const sw of C.switches) if (sw.x > view.x && sw.x < view.x + view.w && !hidden(sw.x, sw.y - 80, sw.x + 1, sw.y)) PC.drawSwitch(pen, sw, world.lifts[sw.lift].y !== world.lifts[sw.lift].target);
        for (const s of world.spills) if (!hidden(s.x0, s.y - 5, s.x1, s.y)) PC.drawSpill(pen, s);
      });
      // 5. entities in world space (1/1.5 transform maps world units onto art pixels)
      ctx.setTransform(1 / PX, 0, 0, 1 / PX, -vxp, -vyp);
      const visible = (room, x, y) => {
        if (room === cur) return true;
        const r = C.rooms[room]; if (!r) return false;
        if (outdoorCur && r.outdoor) return true;
        return x > curR.x0 - 50 && x < curR.x1 + 50 && y > curR.y0 - 40 && y < curR.y1 + 40;
      };
      // Carried props are drawn once, by their carrier, between the body and the gripping hand.
      for (const p of world.props) if (!(p.carrier && world.fighter(p.carrier)) && visible(p.room, p.x, p.y) && p.x > view.x - 80 && p.x < view.x + view.w + 80) this.drawPropPx(ctx, opt.interp ? Object.assign({}, p, opt.interp(p)) : p);
      this.withArt(ctx, pen => { for (const b of world.banners) if (b.state !== "carried" && visible(b.room, b.x, b.y)) PC.drawBannerFlag(pen, b, this.t, false); });
      this.drawNets(ctx,world,visible);
      const fighters = world.fighters.filter(f => f.state !== "dead" && visible(f.room, f.x, f.y));
      this.withArt(ctx, pen => { for (const f of fighters) { const gy = f.grounded ? f.y : this.groundBelow(world, f.x, f.y), d = gy - f.y; if (d > 300) continue; const k = 1 - d / 300, x = Math.round(f.x / PX), y = Math.round(gy / PX) - 1, hw = Math.round(9 * (0.6 + 0.4 * k)); pen.r(x - hw, y, hw * 2, 1, `rgba(20,14,26,${0.34 * k})`); pen.r(x - hw + 2, y - 1, hw * 2 - 4, 1, `rgba(20,14,26,${0.2 * k})`); } });
      for (const f of fighters) if (!(f.state === "carried" && f.heldBy && fighters.some(c => c.id === f.heldBy && c.carry && c.carry.id === f.id) && (this.settings.style ?? "reforged") === "reforged")) this.fighter(ctx, world, f, dt, opt);
      for (const f of fighters) if (f.lasso && f.lasso.phase !== "wind") this.wire(ctx, f);
      this.drawFx(ctx, world, dt, visible);
      if (!outdoorCur) { ctx.fillStyle = "rgba(18,15,24,.88)"; for (const r of visRooms) if (r.id !== cur) ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0); }
      this.drawStops(ctx, world, view, visRooms, visible, opt);
      this.drawStoredForce(ctx, world, visible);
      // 6. upscale to the screen
      main.setTransform(1, 0, 0, 1, 0, 0);
      main.save(); main.beginPath(); main.rect(vp.x, vp.y, vp.w, vp.h); main.clip();
      if (Math.abs(art - Math.round(art)) < 0.01) { main.imageSmoothingEnabled = false; main.drawImage(this.lr, vp.x, vp.y, Wl * art, Hl * art); }
      else {
        const n = Math.max(1, Math.ceil(art));
        if (!this.mid || this.mid.width !== Wl * n || this.mid.height !== Hl * n) { this.mid = document.createElement("canvas"); this.mid.width = Wl * n; this.mid.height = Hl * n; this.midx = this.mid.getContext("2d"); }
        this.midx.imageSmoothingEnabled = false; this.midx.drawImage(this.lr, 0, 0, Wl * n, Hl * n);
        main.imageSmoothingEnabled = true; main.imageSmoothingQuality = "high"; main.drawImage(this.mid, vp.x, vp.y, Wl * art, Hl * art);
      }
      // 7. crisp overlay: name tags, pings, pops, debug boxes
      main.setTransform(this.scale, 0, 0, this.scale, vp.x - view.x * this.scale, vp.y - view.y * this.scale);
      if (this.settings.hitboxes) this.debugBoxes(main, world);
      const tags = fighters.filter(f => f.state !== "ko").sort((a, b) => a.x - b.x), placed = [];
      for (const f of tags) { let lift = 0; for (const q of placed) if (Math.abs(q.x - f.x) < 62 && Math.abs(q.y - (f.y - lift)) < 15) lift += 16; f.tagLift = lift; placed.push({ x: f.x, y: f.y - lift }); }
      for (const f of fighters) this.label(main, f, opt);
      this.drawPings(main, world, opt.team, view);
      this.drawPops(main, visible);
      if (this.impact > 0) { main.setTransform(1, 0, 0, 1, 0, 0); main.fillStyle = `rgba(255,248,230,${0.036 * this.impact * (this.settings.flashes && this.settings.intense ? 1 : 0)})`; main.fillRect(vp.x, vp.y, vp.w, vp.h); this.impact--; }
      main.restore(); main.setTransform(1, 0, 0, 1, 0, 0);
      this.view = view;
    }
    groundBelow(world, x, y) {
      let best = y + 400;
      for (const s of C.solids) if (x > s.x0 && x < s.x1 && s.y0 >= y - 1 && s.y0 < best) best = s.y0;
      for (const p of world.plats()) if (x >= p.x0 && x <= p.x1) { const py = world.surfaceY(p, x); if (py >= y - 1 && py < best) best = py; }
      return best;
    }
    shadow(ctx, world, f) {
      const gy = f.grounded ? f.y : this.groundBelow(world, f.x, f.y);
      const d = gy - f.y; if (d > 300) return;
      const k = 1 - d / 300;
      ctx.fillStyle = `rgba(20,14,26,${0.28 * k})`; ctx.beginPath(); ctx.ellipse(f.x, gy - 1, 16 * (0.6 + 0.4 * k), 3.5, 0, 0, 7); ctx.fill();
    }
    fighter(ctx, world, f, dt, opt) {
      const a = this.anim(f);
      const frozen = f.frozen;
      if (!frozen && !(f.hitstop>0) && dt>0) {
        if (f.grounded && Math.abs(f.vx) > 0.3) a.dist += Math.abs(f.vx) * dt * 60;
        // hair spring follows velocity
        a.hvx += ((-f.vx * 0.18) - a.hairX) * 0.3; a.hvx *= 0.7; a.hairX += a.hvx;
        a.hvy += ((f.grounded ? 0 : clamp(f.vy * 0.08, -1, 1)) - a.hairY) * 0.25; a.hvy *= 0.72; a.hairY += a.hvy;
        a.accel=f.vx-(a.vx??f.vx);a.vx=f.vx;
        // Motion context for the character animation (presentation only, frozen with the fighter).
        if (FT.AnimCore) {
          FT.AnimCore.track(a, f, dt);
          FT.AnimCore.stepsDriven = true;
          if (a.footstep && opt.localIds && opt.localIds[0] === f.id && FT.Audio && FT.Audio.footstep) FT.Audio.footstep();
          a.footstep = false;
        }
        // Presentation triggers for the stepped turn cel and the air-jump flip (frozen with the fighter).
        if (a.lastFace !== undefined && a.lastFace !== f.face && f.state === "stand" && f.grounded && Math.abs(f.vx) < 2) a.turnT = 5;
        a.lastFace = f.face; if (a.turnT > 0) a.turnT -= dt * 60;
        if (a.lastJumps !== undefined && f.jumps < a.lastJumps && !f.grounded) a.flipT = 14;
        a.lastJumps = f.jumps; if (a.flipT > 0) a.flipT -= dt * 60;
        if (f.state === "climb" && Math.abs(f.vy) > 0.1) a.climb += dt * 60;
        a.blinkT -= dt; if (a.blinkT < 0) { a.wink = Math.random() < 0.25 && f.state === "stand"; a.blink = a.wink ? 0.45 : 0.12; a.blinkT = 2.5 + Math.random() * 3; }
        if (a.blink > 0) a.blink -= dt;
        a.sq *= Math.pow(.8,dt*60); a.throwPose=Math.max(0,(a.throwPose||0)-dt*60); a.wallPose=Math.max(0,(a.wallPose||0)-dt*60);
      }
      if(!frozen && !(f.hitstop>0))a.poseTime=this.t;
      const poseTime=a.poseTime??this.t;
      const flash = f.spawnInv > 0 && this.settings.flashes && Math.floor(poseTime * 12) % 2 === 0;
      const tromb = !f.tromb;
      const alpha = f.state === "ko" ? Math.max(0.2, 1 - f.sf / 60) : flash ? 0.55 : 1;
      // One real objective pole, layered between the body and near hand.
      const b = world.banners.find(b => b.state === "carried" && b.carrier === f.id);
      const drawFlag = (hand) => {
        if (!b) return;
        const fb = Object.assign({}, b, { x: b.cdx !== undefined ? f.x+b.cdx : b.x, y: b.cdy !== undefined ? f.y+b.cdy : b.y, face:f.face });
        if(hand) { fb.x=hand[0]; fb.y=hand[1]+b.h/2; }
        const time=b.frozen ? poseTime : this.t;
        if (this.lr && ctx === this.lrx) this.withArt(ctx, pen => FT.PixCampus.drawBannerFlag(pen, fb, time, true)); else E().bannerFlag(ctx, fb, time);
      };
      const drawFn = (c, ff, o) => FT.drawFighter(c, ff, o, this.settings.style);
      if (FT.HairPhysics && !a.hairState) a.hairState=FT.HairPhysics.create();
      const base = { hairState:a.hairState, hairTime:opt.hairTime??this.t, hairDt:opt.hairTime===undefined?dt:undefined, hairFrozen:!!opt.hairFrozen, t: poseTime, anim: a, seat: f.seat, uniform: f.uniform, alpha, hasTromb: tromb, squash: a.sq, blink: a.blink > 0, wink: a.wink, smearColor: f.team ? "#ffe2bf" : "#dceaff", world };
      const reforged = (this.settings.style ?? "reforged") === "reforged" && FT.CharReforged;
      const held = f.carry && f.carry.type === "prop" ? world.prop(f.carry.id) : null;
      const rider = f.carry && f.carry.type === "fighter" ? world.fighter(f.carry.id) : null;
      const drawHeld = p => { const q = p.cdx !== undefined ? Object.assign({}, p, { x: f.x + p.cdx, y: f.y + p.cdy }) : p; if (this.lr && ctx === this.lrx) this.drawPropPx(ctx, q); else E().prop(ctx, q); };
      let info;
      if (reforged && b) {
        // Match interpolated carrier position in the grip IK as well as the flag art.
        const wb = Object.create(world); wb.banners = world.banners.map(q => q===b && b.cdx!==undefined ? Object.assign({},q,{x:f.x+b.cdx,y:f.y+b.cdy}) : q);
        const bo = Object.assign({},base,{world:wb});
        const other=["stopwind","stopcast","led","counter","lasso","guard","gstun"].includes(f.state);
        if(other) drawFlag();
        drawFn(ctx,f,Object.assign({},bo,{layer:"back"}));
        if(!other) drawFlag();
        info=drawFn(ctx,f,Object.assign({},bo,{layer:"front"}));
      } else if (reforged && (held || rider)) {
        // Layers: body and far arm, then the one real object (or the ally), then the near arm gripping it.
        const ra=rider&&this.anim(rider);
        if(ra&&FT.HairPhysics&&!ra.hairState)ra.hairState=FT.HairPhysics.create();
        const ro = rider && { hairState:ra.hairState,hairTime:opt.hairTime??this.t,hairDt:opt.hairTime===undefined?dt:undefined,hairFrozen:!!opt.hairFrozen,t:poseTime,anim:ra,seat:rider.seat,uniform:rider.uniform,world };
        if (rider) drawFn(ctx, rider, Object.assign({}, ro, { layer: "back" }));
        const behind = held && FT.Carry && FT.Carry.profile(held).behind;
        if (behind) drawHeld(held);
        drawFn(ctx, f, Object.assign({}, base, { layer: "back" }));
        if (held && !behind) drawHeld(held);
        if (rider) drawFn(ctx, rider, Object.assign({}, ro, { layer: "front" }));
        info = drawFn(ctx, f, Object.assign({}, base, { layer: "front" }));
      } else {
        info = drawFn(ctx, f, base);
        if (held) drawHeld(held);
        if (b) drawFlag(info.hand);
      }
      a.hand = info.hand;
      if(f.state==="netted"){
        ctx.save(); const x=f.x,y=f.y-37;
        for(let i=0;i<4;i++){
          const yy=y-24+i*13;ctx.strokeStyle="#403027";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-19,yy+5);ctx.lineTo(x+19,yy-5);ctx.stroke();
          ctx.strokeStyle="#c5a174";ctx.lineWidth=2.5;ctx.stroke();
        }
        ctx.fillStyle="#312720";ctx.fillRect(x-20,y-57,40,5);ctx.fillStyle="#f1cd85";ctx.fillRect(x-19,y-56,38*clamp((f.netMash||0)/8,0,1),3);
        ctx.restore();
      }
      if (f.state === "counter" && f.counterLive) {
        ctx.save(); ctx.strokeStyle = "rgba(244,196,48,.85)"; ctx.lineWidth = 2; ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.ellipse(f.x, f.y - 38, 26, 42, 0, 0, 7); ctx.stroke(); ctx.restore();
      }
      if (f.state === "guard" || f.state === "gstun") {
        ctx.save(); ctx.strokeStyle = f.guardT <= 6 ? "rgba(124,242,255,.9)" : "rgba(160,210,255,.55)"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(f.x, f.y - (f.crouch ? 26 : 36), 30, f.crouch ? 32 : 42, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      if (f.state === "stopcast") {
        ctx.save();ctx.strokeStyle="#e7d9a3";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(info.hand[0],info.hand[1],10-f.sf*2,0,Math.PI*2);ctx.stroke();ctx.restore();
      }
      if (f.state === "stopwind") {
        ctx.save(); const k=clamp((f.stopCharge||0)/FT.fighters.canary.stop.frames,0,1), x=info.hand[0],y=info.hand[1],n=8+14*(1-k);
        ctx.strokeStyle="#e7d9a3";ctx.lineWidth=1.6;for(const d of [-1,1]){ctx.beginPath();ctx.moveTo(x+d*n,y-5);ctx.lineTo(x+d*(n-4),y);ctx.lineTo(x+d*n,y+5);ctx.stroke();}
        ctx.fillStyle="#292b38";ctx.fillRect(f.x-17,f.y-94,34,4);ctx.fillStyle="#e6c86e";ctx.fillRect(f.x-16,f.y-93,32*k,2);ctx.restore();
      }
    }
    drawNets(ctx,world,visible){
      for(const n of world.nets||[]){
        const cx=(n.x0+n.x1)/2,cy=(n.y0+n.y1)/2;if(!visible(n.room,cx,cy))continue;
        const k=Math.min(1,(n.age+1)/6), x0=cx+(n.x0-cx)*k,x1=cx+(n.x1-cx)*k,y0=n.y1+(n.y0-n.y1)*k,y1=n.y1;
        const cols=Math.max(2,Math.round((n.x1-n.x0)/18)),rows=Math.max(3,Math.round((n.y1-n.y0)/18));
        const dx=(x1-x0)/cols,dy=(y1-y0)/rows;
        ctx.save();
        const rope=(a,b,c,d,w=4.5)=>{ctx.strokeStyle="#49382d";ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();ctx.strokeStyle="#c7a679";ctx.lineWidth=w-2;ctx.stroke();};
        if(n.ax!==undefined){rope(x0,y0,n.ax,n.ay,5);rope(x1,y0,n.ax,n.ay,5);}
        for(let i=0;i<=cols;i++)rope(x0+i*dx,y0,x0+i*dx,y1,i===0||i===cols?6:4.5);
        for(let j=0;j<=rows;j++){
          if(n.hp===1 && j===Math.floor(rows/2)){rope(x0,y0+j*dy,cx-7,y0+j*dy+4);rope(cx+7,y0+j*dy+4,x1,y0+j*dy);}
          else rope(x0,y0+j*dy,x1,y0+j*dy,j===0||j===rows?6:4.5);
        }
        for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const x=x0+i*dx,y=y0+j*dy;ctx.fillStyle="#58412f";ctx.fillRect(x-3,y-3,6,6);ctx.fillStyle="#e2c292";ctx.fillRect(x-1.5,y-2,3,3);}
        // Canvas rope end wraps and metal eyelets; team fabric tags, not magic energy.
        for(const x of [x0,x1]){ctx.fillStyle="#373842";ctx.fillRect(x-4,y0-5,8,8);ctx.fillStyle="#adb1ac";ctx.fillRect(x-2,y0-3,4,4);ctx.fillStyle=n.team?"#d98346":"#5278b0";ctx.fillRect(x-4,y0+8,8,12);}
        ctx.restore();
      }
    }
    wire(ctx, f) {
      const L = f.lasso, a = this.anim(f);
      const hx = a.hand ? a.hand[0] : f.x + f.face * 10, hy = a.hand ? a.hand[1] : f.y - 50;
      ctx.save(); ctx.lineCap = "round";
      const reel = L.phase === "reel";
      const mx = (hx + L.tx) / 2, my = (hy + L.ty) / 2 + (reel ? 0 : 14);
      ctx.strokeStyle = "#221c26"; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(mx, my, L.tx, L.ty); ctx.stroke();
      ctx.strokeStyle = reel ? "#f0b35a" : "#c98b3a"; ctx.lineWidth = 1.6; ctx.stroke();
      // hook / clip at the tip
      ctx.strokeStyle = "#9aa3ad"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(L.tx, L.ty, 3.5, 0, Math.PI * 1.5); ctx.stroke();
      if (reel) { ctx.strokeStyle = "rgba(255,230,170,.6)"; ctx.lineWidth = 1; for (let i = 1; i < 4; i++) { const t = (i / 4 + this.t * 2) % 1; ctx.beginPath(); ctx.arc(lerp(hx, L.tx, t), lerp(hy, L.ty, t), 1.4, 0, 7); ctx.stroke(); } }
      ctx.restore();
    }
    label(ctx, f, opt) {
      if (!this.settings.labels || f.state === "ko") return;
      const local = opt.localIds && opt.localIds.includes(f.id);
      const col = FT.Char.SEAT_COLORS[f.seat % 8];
      const y = f.y - 92 - (f.tagLift || 0);
      ctx.save();
      ctx.font = '800 9px "Archivo", Arial, sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const tag = (f.seat + 1) + " " + (f.label || f.name);
      const w = ctx.measureText(tag).width + 12;
      ctx.fillStyle = f.team ? "rgba(122,35,53,.9)" : "rgba(37,58,102,.9)";
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(f.x - w / 2, y - 7, w, 14, 4) : ctx.rect(f.x - w / 2, y - 7, w, 14); ctx.fill();
      ctx.fillStyle = col; ctx.fillRect(f.x - w / 2 + 3, y - 4, 3, 8);
      ctx.fillStyle = "#fff"; ctx.fillText(tag, f.x + 2, y + 0.5);
      if (local) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(f.x - 5, y + 9); ctx.lineTo(f.x + 5, y + 9); ctx.lineTo(f.x, y + 14); ctx.closePath(); ctx.fill(); }
      // tiny health pip line for everyone (readable in team fights)
      ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(f.x - 14, y + 16, 28, 3);
      ctx.fillStyle = f.hp > 35 ? "#7be07f" : "#ff7a5c"; ctx.fillRect(f.x - 14, y + 16, 28 * f.hp / 100, 3);
      ctx.restore();
    }
    drawFx(ctx, world, dt, visible) {
      const stopped = new Set(world.stops.map(s => s.room));
      for (const p of this.fx) {
        const fr = stopped.has(p.room) && !p.live;
        if (!fr) { const step=p.hitParticle?clamp(dt*60,0,3):1;p.life -= step; if (p.vx !== undefined) { p.x += p.vx*step; p.y += p.vy*step; p.vy += (p.g || 0)*step; p.vx *= Math.pow(p.hitParticle?.96:.92,step); } }
        if(p.life<=0)continue;
        if (!visible(p.room, p.x, p.y)) continue;
        const k = Math.max(0, p.life / p.max);
        ctx.save(); ctx.globalAlpha = k;
        if(p.kind==='hitCore'){
          ctx.translate(p.x,p.y);ctx.scale(p.dir,1);const r=p.r*(.6+k*.4);
          ctx.fillStyle=p.col;ctx.beginPath();ctx.moveTo(-r*.6,0);ctx.lineTo(-r*.12,-r*.75);ctx.lineTo(r*.3,-r*.25);ctx.lineTo(r,0);ctx.lineTo(r*.3,r*.25);ctx.lineTo(-r*.12,r*.75);ctx.closePath();ctx.fill();
          ctx.fillStyle='#fffaf1';ctx.fillRect(-r*.22,-1.4,r*.6,2.8);
        }else if(p.kind==='hitRay'){
          ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.vy,p.vx));const len=Math.hypot(p.vx,p.vy)*(1.15+k*.9);ctx.fillStyle=p.col;
          ctx.beginPath();ctx.moveTo(-len,-p.r*.34);ctx.lineTo(0,-p.r);ctx.lineTo(p.r,0);ctx.lineTo(0,p.r);ctx.lineTo(-len,p.r*.34);ctx.closePath();ctx.fill();
        }else if(p.kind==='hitChip'){
          ctx.translate(p.x,p.y);ctx.rotate(p.rot+(p.max-p.life)*.21);ctx.fillStyle=p.col;ctx.fillRect(-p.r,-p.r*.55,p.r*2,p.r*1.1);
        }else if(p.kind==='hitWave'){
          ctx.translate(p.x,p.y);ctx.scale(p.dir,1);ctx.strokeStyle=p.col;ctx.lineWidth=1.7*k;const r=p.r*(.6+(1-k)*.8);ctx.beginPath();ctx.ellipse(0,0,r*.65,r,0,-1.15,1.15);ctx.stroke();
        }else if(p.kind==="impactCut"){
          ctx.translate(p.x,p.y);ctx.scale(p.dir,1);const r=p.r*(1.05+(1-k)*.25);
          ctx.beginPath();ctx.moveTo(-r*.7,0);ctx.lineTo(-r*.12,-r*.21);ctx.lineTo(r*.65,-r*.7);ctx.lineTo(r*.33,-r*.12);ctx.lineTo(r*1.1,0);ctx.lineTo(r*.26,r*.13);ctx.lineTo(r*.58,r*.63);ctx.lineTo(-r*.18,r*.24);ctx.closePath();
          ctx.fillStyle=p.col;ctx.fill();ctx.strokeStyle="#342b35";ctx.lineWidth=1.6;ctx.stroke();ctx.fillStyle="#fffaf1";ctx.fillRect(-r*.15,-1.4,r*.55,2.8);
        }else if(p.kind==="shockEdge"||p.kind==="guardEdge"){
          ctx.translate(p.x,p.y);ctx.scale(p.dir||1,1);ctx.strokeStyle=p.col;ctx.lineWidth=2*k;const r=p.r*(.8+(1-k)*.55);
          ctx.beginPath();ctx.moveTo(-r*.2,-r*.8);ctx.lineTo(r*.45,-r*.28);ctx.lineTo(r*.65,0);ctx.lineTo(r*.45,r*.28);ctx.lineTo(-r*.2,r*.8);ctx.stroke();
        }else if(p.kind==="releaseTrace"){
          ctx.translate(p.x,p.y);ctx.rotate(p.dir);ctx.strokeStyle=p.col;ctx.lineWidth=2*k;for(let n=-1;n<=1;n++){ctx.beginPath();ctx.moveTo(-p.r*(1-k*.4),n*4);ctx.lineTo(0,n*2);ctx.stroke();}
        }else if (p.kind === "star") {
          const r = p.r * (0.7 + (1 - k) * 0.5);
          ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? r * 0.38 : r * (i % 4 ? 0.8 : 1); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath();
          ctx.fillStyle = p.col; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = "#221c26"; ctx.stroke();
          ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, 7); ctx.fill();
        } else if (p.kind === "contact") { ctx.translate(p.x,p.y); ctx.scale(p.dir,1); ctx.fillStyle=p.col; ctx.beginPath(); ctx.moveTo(-p.r*.3,0); ctx.lineTo(p.r*(1.3-k*.4),-p.r*.24); ctx.lineTo(p.r*.55,0); ctx.lineTo(p.r*(1.3-k*.4),p.r*.24); ctx.closePath(); ctx.fill(); } else if (p.kind === "streak") { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.4 * k; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.dir * p.len * (1.4 - k), p.y); ctx.stroke(); }
        else if (p.kind === "ring") { ctx.strokeStyle = p.col; ctx.lineWidth = 2.5 * k; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.3 - k * 0.6), 0, 7); ctx.stroke(); }
        else if (p.kind === "spark") { ctx.strokeStyle = p.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5); ctx.stroke(); }
        else if (p.kind === "dust") { const s = Math.max(1.5, Math.round(p.r * (1.4 - k * 0.6) / 1.5) * 1.5); ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x / 1.5) * 1.5 - s, Math.round(p.y / 1.5) * 1.5 - s / 2, s * 2, s); ctx.fillRect(Math.round(p.x / 1.5) * 1.5 - s / 2, Math.round(p.y / 1.5) * 1.5 - s, s, s * 2); }
        else { // material debris chips: whole art pixels, tumbling between two orientations
          if (!fr) p.rot += 0.2; const x = Math.round(p.x / 1.5) * 1.5, y = Math.round(p.y / 1.5) * 1.5, flip = Math.floor(p.rot * 2) % 2; ctx.fillStyle = p.col; ctx.fillRect(x - 1.5, y - 1.5, flip ? 4.5 : 3, flip ? 1.5 : 3); if (p.kind === "glass") { ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 1.5, y - 1.5, 1.5, 1.5); } }
        ctx.restore();
      }
      this.fx = this.fx.filter(p => p.life > 0).slice(-260);
    }
    drawPops(ctx, visible) {
      for (const p of this.pops) {
        p.life--; if (!visible(p.room, p.x, p.y)) continue;
        const k = p.life / p.max, s = (1 + (1 - k) * 0.15) * p.scale;
        ctx.save(); ctx.globalAlpha = Math.min(1, k * 2.5); ctx.translate(p.x, p.y - (1 - k) * 18); ctx.scale(s, s); ctx.rotate(-0.06);
        ctx.font = '900 15px "Archivo Black", "Arial Black", sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.lineWidth = 4; ctx.strokeStyle = "#221c26"; ctx.strokeText(p.s, 0, 0); ctx.fillStyle = p.col; ctx.fillText(p.s, 0, 0);
        ctx.restore();
      }
      this.pops = this.pops.filter(p => p.life > 0);
    }
    drawPings(ctx, world, team, view) {
      for (const p of world.pings) {
        if (p.team !== team || p.room !== this.cam.room) continue;
        const k = (p.until - world.tick) / 480;
        ctx.save(); ctx.globalAlpha = Math.min(1, k * 3);
        ctx.strokeStyle = FT.Char.SEAT_COLORS[(world.fighter(p.id) || {}).seat % 8 || 0]; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, 10 + Math.sin(this.t * 6) * 2, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x, p.y + 12); ctx.lineTo(p.x, p.y + 40); ctx.stroke();
        ctx.restore();
      }
    }
    drawStops(ctx, world, view, visRooms, visible, opt) {
      const fl = this.settings.flashes;
      const painted=new Set();
      for (const s of world.stops) {
        if(painted.has(s.room))continue;painted.add(s.room);
        const r = C.rooms[s.room]; if (!visRooms.includes(r)) continue;
        if (s.room !== this.cam.room && !(r.outdoor && C.rooms[this.cam.room].outdoor)) continue;
        const full = s.kind === "full";
        const age = world.tick - s.start;
        ctx.save();
        ctx.beginPath(); ctx.rect(r.x0, r.y0 - 40, r.x1 - r.x0, r.y1 - r.y0 + 80); ctx.clip();
        ctx.globalCompositeOperation = "saturation"; ctx.fillStyle = "hsl(0,0%,50%)"; ctx.globalAlpha = full ? 0.92 : 0.78;
        ctx.fillRect(view.x, view.y, view.w, view.h);
        ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 1; ctx.fillStyle = full ? "#b9c6ea" : "#efd8b8";
        ctx.fillRect(view.x, view.y, view.w, view.h);
        ctx.globalCompositeOperation = "source-over";
        // still air: fine horizontal hairlines (full) or a camera-shutter frame (mini)
        if (full) {
          // Muted edges and four still-frame brackets, no repeated scanline pattern.
          const inset=10, xx=view.x+inset, yy=view.y+inset, ww=view.w-2*inset, hh=view.h-2*inset;
          ctx.fillStyle="rgba(27,33,52,.14)";ctx.fillRect(view.x,view.y,view.w,12);ctx.fillRect(view.x,view.y+view.h-12,view.w,12);
          ctx.strokeStyle="rgba(236,225,194,.70)";ctx.lineWidth=2;
          for(const [x,y,dx,dy] of [[xx,yy,1,1],[xx+ww,yy,-1,1],[xx,yy+hh,1,-1],[xx+ww,yy+hh,-1,-1]]){ctx.beginPath();ctx.moveTo(x+dx*18,y);ctx.lineTo(x,y);ctx.lineTo(x,y+dy*18);ctx.stroke();}
        } else {
          ctx.strokeStyle = "rgba(255,250,235,.9)"; ctx.lineWidth = 6; ctx.strokeRect(view.x + 10, view.y + 10, view.w - 20, view.h - 20);
        }
        ctx.restore();
        // the stopper keeps her colour; everything she holds lives in her time
        for(const active of world.stops.filter(t=>t.room===s.room)){
        const f = world.fighter(active.owner);
        if (f && visible(f.room, f.x, f.y)) {
          this.fighter(ctx, world, f, 0, opt);
          if (f.lasso && f.lasso.phase !== "wind") this.wire(ctx, f);
          if (f.carry && f.carry.type === "fighter") { const o = world.fighter(f.carry.id); if (o) this.fighter(ctx, world, o, 0, opt); }
        }
        for (const p of world.props) if (p.personal > 0 && p.room === s.room) { if (this.lr && ctx === this.lrx) this.drawPropPx(ctx, p); else E().prop(ctx, p); }
        // remaining-time arc at the stopper (small, not a clock face)
        if (f) {
          ctx.save(); ctx.strokeStyle = "#f4c430"; ctx.lineWidth = 3; ctx.globalAlpha = 0.9;
          ctx.beginPath(); ctx.arc(f.x, f.y - 104, 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (active.t / active.max)); ctx.stroke(); ctx.restore();
        }
        }
      }
      // expanding wave at the moment time stops; resume is the per-viewport reveal.
      for (const w of this.stopFx) {
        w.t++;
        if (w.room !== this.cam.room) continue;
        const r = C.rooms[w.room];
        if (w.kind === "full" || w.kind === "mini") {
          const k = w.t / (w.kind === "full" ? 22 : 12);
          ctx.save(); ctx.globalAlpha = Math.max(0,1-k) * 0.65 * fl; ctx.strokeStyle = w.kind === "full" ? "#e9f0ff" : "#fff3dc"; ctx.lineWidth = 3 + (1 - k) * 6;
          ctx.beginPath(); ctx.arc(w.x, w.y, k * (w.kind === "full" ? 900 : 260), 0, 7); ctx.stroke(); ctx.restore();
        }
      }
      this.stopFx = this.stopFx.filter(w => w.t < 24);
    }
    drawStoredForce(ctx,world,visible){
      for(const p of world.props){const count=p.stopImpacts?.length||p.storedCount||0;if(!p.frozen||!count||!visible(p.room,p.x,p.y))continue;
        const vx=p.stopImpacts?p.vx:p.storedVX,vy=p.stopImpacts?p.vy:p.storedVY,mag=Math.hypot(vx||0,vy||0);
        ctx.save();ctx.translate(p.x,p.y-p.h/2);ctx.strokeStyle="#f1dca8";ctx.lineWidth=1.8;
        // Ticks count recorded strikes. Direction reflects net velocity, including cancellation.
        for(let i=0;i<Math.min(6,count);i++){const x=(i-(Math.min(6,count)-1)/2)*5;ctx.beginPath();ctx.moveTo(x,-p.h/2-8);ctx.lineTo(x+2,-p.h/2-13);ctx.stroke();}
        if(mag>.8){ctx.rotate(Math.atan2(vy,vx));const d=Math.min(34,8+mag*.43);ctx.beginPath();ctx.moveTo(5,0);ctx.lineTo(d,0);ctx.lineTo(d-5,-4);ctx.moveTo(d,0);ctx.lineTo(d-5,4);ctx.stroke();}ctx.restore();
      }
    }
    debugBoxes(ctx, world) {
      ctx.save(); ctx.lineWidth = 1;
      for (const f of world.fighters) {
        if (f.state === "dead") continue;
        const h = FT.Fighter.height(f);
        ctx.strokeStyle = f.inv > 0 || f.spawnInv > 0 ? "#7cf29b" : "#5ec4e8"; ctx.strokeRect(f.x - f.w / 2, f.y - h, f.w, h);
        for (const b of FT.Fighter.activeBoxes(f)) { ctx.fillStyle = "rgba(255,60,60,.35)"; ctx.fillRect(b.r.x0, b.r.y0, b.r.x1 - b.r.x0, b.r.y1 - b.r.y0); ctx.strokeStyle = "#ff3c3c"; ctx.strokeRect(b.r.x0, b.r.y0, b.r.x1 - b.r.x0, b.r.y1 - b.r.y0); }
      }
      for (const p of world.props) { ctx.strokeStyle = p.armed ? "#ff9a3c" : "rgba(255,255,255,.4)"; ctx.strokeRect(p.x - p.w / 2, p.y - p.h, p.w, p.h); }
      ctx.fillStyle = "#f4c430"; for (const a of world.anchors) { ctx.fillRect(a.x - 2, a.y - 2, 4, 4); }
      ctx.restore();
    }
  }
  FT.Renderer = Renderer;
  // Campus Reforged: bake every room, facade and cut section ahead of time, one item per idle tick while the
  // menu is up, so the first trip outdoors or into a new room never costs a frame (facades take ~50-90 ms).
  if (g.document && g.setTimeout && FT.PixCampus && FT.campus) {
    const jobs = [() => FT.PixCampus.bakeFacade(0), () => FT.PixCampus.bakeFacade(1)];
    FT.campus.rooms.forEach(r => jobs.push(() => FT.PixCampus.bakeRoom(r.id)));
    FT.campus.solids.forEach((s, i) => jobs.push(() => FT.PixCampus.solidArt(i)));
    const next = () => { const j = jobs.shift(); if (!j) return; try { j(); } catch (_) {} g.setTimeout(next, 16); };
    g.setTimeout(next, 250);
  }
})(globalThis);
