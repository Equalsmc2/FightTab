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
      this.flagCloth = new WeakMap(); this.anims = new Map(); this.fx = []; this.pops = []; this.impact = 0; this.stopFx = []; this.t = 0;
      this.resize();
    }
    setViewport(i, n) { this.vpI = i; this.vpN = n; this.resize(); }
    vpRect() {
      const n = this.vpN || 1, i = this.vpI || 0, W = this.cv.width / n;
      const x=Math.round(W*i);
      return { x, y:0, w:Math.round(W*(i+1))-x, h:this.cv.height };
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
            const lvl=e.lvl||0, big=lvl>=3||e.dmg>=9||e.impact==="meteor"||e.impact==="throw";
            this.hitParticles(e);
            if(R===this.cam.room){this.shake(big?9:e.impact==="launcher"?7:lvl===2?5:lvl===0?0:3);if(big)this.impact=Math.max(this.impact,2);}
            break;
          }
          case "block": this.fx.push({x:e.x,y:e.y,room:R,kind:"guardEdge",life:10,max:10,r:23,col:"#9fd3ff",live:true,hitParticle:true}); break;
          case "parry": this.ring(e.x, e.y, R, 34, "#7cf2ff"); this.pop("PARRY", e.x, e.y - 30, R, "#7cf2ff"); if(R===this.cam.room)this.impact = Math.max(this.impact, 2); break;
          case "clash": this.ring(e.x, e.y, R, 40, "#ffe08a"); this.burst(e.x, e.y, R, 12, "#ffe08a", 5, "spark"); this.pop("CLASH", e.x, e.y - 30, R, "#ffe08a"); if(R===this.cam.room){this.shake(5);this.impact=2;} break;
          case "counter": this.pop("COUNTER", e.x, e.y - 40, R, "#f4c430"); this.stopFx.push({ kind: "mini", x: e.x, y: e.y, room: R, t: 0 }); break;
          case "stop": this.stopFx.push({ kind: "full", x: e.x, y: e.y, room: R, t: 0 }); break;
          case "resume": break; // Per-viewport reveal shutter is rendered by the game shell.
          case "stopclash": this.pop("NO STOP", e.x, e.y, R, "#ddd"); break;
          case "slam": this.burst(e.x, e.y, R, 10, "#c9b9a8", 4); this.ring(e.x, e.y, R, 44, "#fff"); this.pop("SLAM!", e.x, e.y - 50, R, "#ffd27a"); if(R===this.cam.room){this.shake(8);this.impact=3;} break;
          case "shatter": this.burst(e.x,e.y,R,18,e.mat==="glass"?"#d6eefc":"#c49a6c",6,e.mat==="glass"?"glass":"wood"); if(R===this.cam.room)this.shake(4); break;
          case "crack": this.burst(e.x,e.y,R,4,e.mat==="glass"?"#d6eefc":"#c49a6c",3,e.mat==="glass"?"glass":"wood"); break;
          case "break": this.burst(e.x, e.y, R, 10, e.mat === "glass" ? "#d6eefc" : e.mat === "metal" ? "#b9c2cc" : "#c49a6c", 4, e.mat === "glass" ? "glass" : "wood"); break;
          case "impact": {
            // Aggregate chain contact; don't repeat individual prop impacts or strike cues.
            if(e.cause==="strike"||e.cause==="prop"||e.power<(e.chain?8:25))break;
            const strong=e.power>=55, metal=e.mat==="metal"||e.mat==="brass";
            const life=strong?12:8,col=metal?"#e3edf5":e.mat==="wood"?"#e9c18c":"#eee0bb";
            this.fx.push({x:e.x,y:e.y,room:R,kind:"hitCore",life,max:life,dir:1,tier:strong?2:1,r:clamp(9+e.power*.13,10,23),col,live:false,hitParticle:true,fresh:true});
            if(strong){this.materialParticles({...e,lvl:2});if(R===this.cam.room)this.shake(3);}
            break;
          }
          case "wallbounce": {const a=this.anims.get(e.id);if(a)a.wallPose=9;} this.ring(e.x, e.y, R, 30, "#fff"); this.dust(e.x, e.y, R, 6); if(R===this.cam.room)this.shake(5); if(R===this.cam.room)this.impact = Math.max(this.impact, 2); break;
          case "groundbounce": this.dust(e.x, e.y, R, 8); if(R===this.cam.room)this.shake(4); break;
          case "knockdown": this.dust(e.x, e.y, R, 7); break;
          case "land": if ((e.power || 0) > 6) this.dust(e.x, e.y, R, 3); { const a = this.anims.get(e.id); if (a) a.sq = 1; } break;
          case "wallkick": case "jump": case "jump2": this.dust(e.x, e.y, R, 3); break;
          case "throw": {const a=this.anims.get(e.id);if(a){a.throwPose=10;a.throwDir=e.dir;} break;}
          case "strikeprop": {
            const color=e.mat==="metal"||e.mat==="brass"?"#e1e8ef":e.mat==="wood"?"#e9c18c":"#eee0bb";
            this.fx.push({x:e.x,y:e.y,room:R,kind:"impactCut",life:10,max:10,dir:e.dir||1,r:12+4*(e.lvl||1),col:color,live:true,hitParticle:true,fresh:true});
            this.materialParticles(e);
            if(R===this.cam.room)this.shake(e.lvl>=3?5:2.5); break;
          }
          case "thawprop": if(Math.hypot(e.vx,e.vy)>2)this.fx.push({x:e.x,y:e.y,room:R,kind:"releaseTrace",life:12,max:12,vx:e.vx*.25,vy:e.vy*.25,dir:Math.atan2(e.vy,e.vx),r:Math.min(56,12+Math.hypot(e.vx,e.vy)),col:"#ffe3a4",live:true}); break;
          case "dash": case "airdash": this.dust(e.x, e.y, R, 3); break;
          case "skid": this.dust(e.x-(e.dir||1)*9,e.y,R,2); break;
          case "escape": this.ring(e.x, e.y, R, 50, "#ffffff"); this.pop("BREAK AWAY", e.x, e.y - 30, R, "#fff"); break;
          case "tech": this.ring(e.x, e.y - 30, R, 20, "#fff"); break;
          case "ko": this.burst(e.x, e.y, R, 16, "#ffffff", 6, "spark"); this.ring(e.x, e.y, R, 60, "#fff"); if(R===this.cam.room){this.shake(7);this.impact=Math.max(this.impact,3);} break;
          case "spawn": this.ring(e.x, e.y - 36, R, 36, "#ffffff"); break;
          case "ledburst": {const color=({amber:"#ffbd59",white:"#f5f7ff",red:"#ff6868",green:"#91f0a9"})[e.variant]||"#ffbd59";
            this.fx.push({x:e.x,y:e.y,room:R,kind:"hitCore",life:6,max:6,dir:1,tier:2,r:21,col:color,live:true,hitParticle:true,fresh:true});
            this.ring(e.x,e.y,R,(e.radius||42)/1.3,color);
            this.burst(e.x,e.y,R,this.settings.intense?12:6,color,5.5,"spark");this.burst(e.x,e.y,R,4,"#f5f0dc",3,"glass");break;}
          case "ledprime": this.ring(e.x,e.y,R,10,"#ffdb9a");break;
          case "led": this.burst(e.x, e.y, R, 5, "#ffcf7a", 2.5, "spark"); break;
          case "slide": this.fx.push({x:e.x,y:e.y,room:R,kind:"contact",life:6,max:6,dir:1,r:10,col:"#ffd36b",live:true}); break;
          case "netstrike": this.burst(e.x,e.y,R,5,"#c7a679",3,"wood"); break;
          case "netbreak": this.burst(e.x,e.y,R,14,"#c7a679",4,"wood"); break;
          case "latch": this.ring(e.x, e.y, R, 12, "#f0b35a"); break;
          case "score": this.pop("CAPTURE!", e.x, e.y - 20, R, e.team ? "#ffb15c" : "#a9cdf5", 1.4); if(R===this.cam.room)this.shake(4); break;
          case "pass": this.fx.push({x:e.x,y:e.y,room:R,kind:"releaseTrace",life:10,max:10,dir:Math.atan2(e.vy??-8,e.vx??1),r:24,col:e.team?"#ffb15c":"#a9cdf5",live:true,hitParticle:true,fresh:true}); break;
          case "pickup": this.pop(e.caught?"CAUGHT!":"FLAG TAKEN", e.x, e.y - 45, R, e.team?"#ffb15c":"#a9cdf5", .8); break;
          case "drop": this.pop("FLAG DROPPED",e.x,e.y-35,R,"#ffe4a7",.8);break;
          case "return": this.ring(e.x, e.y, R, 40, "#fff"); if(e.id)this.pop("FLAG RETURNED",e.x,e.y-30,R,"#fff",.9); break;
          case "deny": this.pop("·", e.x, e.y, R, "#bbb", 0.6); break;
          case "blocked": this.pop("BLOCKED", e.x, e.y - 20, R, "#ff9a7a", 0.8); break;
        }
      }
    }
    // Trigger on the authored strike window, not on every render or on a hit event.
    // A skipped one-tick smear still leaves its exact swept limb path on screen.
    attackTrail(f,a,info,dt,opt={}) {
      const profile=FT.fighters[f.char||"canary"]||FT.fighters.canary;
      const m=f.state==='attack'&&!f.chain?.some(x=>typeof x==='string'&&x.startsWith('throw'))?profile.moves[f.move]:null;
      const special=({led:'led',toss:'trombone',lasso:'net'})[f.state];
      const timing=m||(special==="led"?FT.ledTiming(f,profile):profile.specials[special]);
      const key=m?f.move:special;
      if(!timing||!key){a.trailAttack=null;return;}
      if(opt.hairFrozen||f.frozen||dt<=0)return;
      const sf=f.sf||0, face=f.face||1;
      if(!a.trailAttack||a.trailAttack.key!==key||sf<a.trailAttack.sf||a.trailAttack.room!==f.room||a.trailAttack.face!==face)
        a.trailAttack={key,sf,room:f.room,face,emitted:false};
      const rec=a.trailAttack;rec.sf=sf;
      const start=timing.s-1,end=timing.s+(m?m.a:3);
      if(sf<start||sf>end)return;
      // Keep the original authored arc, but reconstruct it at the interpolated
      // live fighter position for each active frame. Never drag a finished arc
      // into a different move, direction, room or recovery state.
      if(!rec.trace){
        const raw=info.pose?.smear?info.pose:FT.CanaryAnim.celFor({...f,sf:start},{}).pose;
        rec.trace=FT.CharReforged.attackTrace({...f,x:0,y:0},raw);
        if(!rec.trace)return;
        const pts=rec.trace.points,span=pts.reduce((n,p,i)=>i?n+Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0,0);
        if(span<3||!Number.isFinite(span)||span>260){rec.trace=null;return;}
      }
      const trace=rec.trace,px=FT.CharReforged.PX;
      const ox=Math.round(f.x/px)*px,oy=Math.round(f.y/px)*px;
      let points=trace.points.map(p=>[p[0]+ox,p[1]+oy]);
      // Taper the adjustment into the real striking limb position. A hand or
      // foot may change pose during an active lunge, independently of root motion.
      const tip=FT.CharReforged.attackTip(f,info.pose,trace.limb);
      if(tip){const last=points.at(-1),dx=tip[0]-last[0],dy=tip[1]-last[1];
        if(Math.hypot(dx,dy)<85)points=points.map((p,i)=>{const u=i/(points.length-1);return [p[0]+dx*u*u,p[1]+dy*u*u];});}
      const tier=m?.lvl||2,rich=!!this.settings.intense,life=rich?5+tier*2:5;
      if(rec.emitted){
        const p=rec.ribbon;
        if(p&&p.life>0&&this.fx.includes(p)){
          p.points=points;p.x=f.x;p.y=f.y-40;
          // During an active multi-frame strike the ribbon stays live. Freeze
          // the lifetime in hitstop, and release it to fade at the final pose.
          if(!(f.hitstop>0))p.life=Math.max(p.life,life);
          return;
        }
      }
      rec.emitted=true;
      const p=rec.ribbon={kind:'attackRibbon',points,limb:trace.limb,x:f.x,y:f.y-40,room:f.room,ownerId:f.id,tier,life,max:life,
        r:rich?2.5+tier*1.6:2.4,col:f.team?'#f4bc79':'#a8c7ed',live:true,hitParticle:true,fresh:true};
      this.fx.push(p);
      if(this.fx.length>260)this.fx.splice(0,this.fx.length-260);
    }
    materialParticles(e) {
      const mat=e.mat||'wood',metal=mat==='metal'||mat==='brass'||mat==='can';
      const col=({brass:'#f7c35a',metal:'#d1e5f2',can:'#efcaaa',wood:'#bf8957',glass:'#c9f3ff',plastic:'#eee1be',paper:'#fff3d5',rubber:'#a9a1a0'})[mat]||'#e1d4c1';
      const shape=metal?'metalSpark':mat==='glass'?'glassShard':mat==='wood'?'splinter':'materialChip';
      const tier=clamp(e.lvl||1,1,3),angle=Number.isFinite(e.angle)?e.angle:e.dir<0?Math.PI:0;
      const count=this.settings.intense?3+tier*2:2+tier;
      for(let i=0;i<count;i++){
        const a=angle+(Math.random()-.5)*2.8, v=2+Math.random()*(tier*2+2), life=8+tier*2+Math.random()*5;
        this.fx.push({kind:shape,x:e.x,y:e.y,room:e.room,live:!e.frozen,hitParticle:true,life,max:life,col,r:1.5+tier*.35,rot:a,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1.4,g:metal?.10:.25});
      }
      if(this.fx.length>260)this.fx.splice(0,this.fx.length-260);
    }
    // Hit particles are local presentation only: emitted once per confirmed hit.
    // Short contact core, directional sparks, and slower tumbling embers.
    hitParticles(e){
      const lvl=e.lvl||0, special=e.impact==="launcher"||e.impact==="meteor"||e.impact==="throw";
      const tier=e.impact==="meteor"||e.impact==="throw"||lvl>=3||e.dmg>=9?3:e.impact==="launcher"?2:Math.max(1,lvl),dir=e.dir<0?-1:1;
      const rich=!!this.settings.intense, count=lvl===0?3:(rich?[0,6,10,14]:[0,3,5,7])[tier];
      const angle=Number.isFinite(e.angle)?e.angle:(dir<0?Math.PI:0);
      const hue=lvl===0?'#ffe4a7':tier===3?'#f5a64c':tier===2?'#ffcf76':'#ffe9b0';
      const base={x:e.x,y:e.y,room:e.room,live:true,hitParticle:true};
      // A readable, ink-outlined contact cel; large impacts have longer directional shapes,
      // not more global hitstop. Even reduced-effects mode retains the contact cue.
      const coreLife=lvl===0?5:[0,7,9,11][tier];
      this.fx.push({...base,kind:'hitCore',dir,angle,tier,r:lvl===0?9:(rich?[0,14,22,32]:[0,12,17,23])[tier],col:hue,life:coreLife,max:coreLife,fresh:true});
      for(let i=0;i<count;i++){
        const ray=angle+(i%4===0?Math.PI:0)+(i%4===0?.8:2.4)*(Math.random()-.5);
        const v=(2.4+tier*1.8)*(.55+Math.random()*.7);
        const life=8+tier*2+Math.random()*5;
        this.fx.push({...base,kind:i%3===0?'hitChip':'hitRay',vx:Math.cos(ray)*v+Math.cos(angle)*tier*1.2,vy:Math.sin(ray)*v+Math.sin(angle)*tier*1.2,g:i%3===0?.23:.05,life,max:life,col:i%4===0?'#fffaf0':hue,r:i%3===0?1.4+tier*.38:1+tier*.32,rot:ray});
      }
      if(lvl!==0&&tier>=2&&(rich||special)){const life=12+tier;this.fx.push({...base,kind:'hitWave',dir,angle,r:18+tier*7,col:hue,life,max:life,fresh:true});}
      if(lvl!==0&&tier===3&&rich){const life=9;this.fx.push({...base,kind:'impactProngs',angle,r:34,col:'#fff4d9',life,max:life,fresh:true});}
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
      // Each outdoor room has its own framing. Blend between the two bounded
      // camera targets only in a small approach zone, not across the whole campus.
      // Both rooms remain drawn during the handoff so there is no background seam.
      const rawX = tx;
      const framed = r => r.x1 - r.x0 + pad * 2 <= vw
        ? (r.x0 + r.x1) / 2 - vw / 2
        : clamp(rawX, r.x0 - pad, r.x1 + pad - vw);
      tx = framed(R);
      if (R.outdoor && R.y1 === 0) {
        const exterior = C.rooms.filter(r => r.outdoor && r.y1 === 0);
        const span = 240;
        for (const other of exterior) {
          if (other === R) continue;
          const isLeft = other.x1 === R.x0, isRight = other.x0 === R.x1;
          if (!isLeft && !isRight) continue;
          const edge = isLeft ? R.x0 : R.x1;
          if (Math.abs(fx - edge) >= span) continue;
          const t = clamp((fx - edge + span) / (2 * span), 0, 1);
          const smooth = t * t * (3 - 2 * t);
          tx = isLeft ? lerp(framed(other), framed(R), smooth) : lerp(framed(R), framed(other), smooth);
          break;
        }
      }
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
      return this.framePixel(world, focus, dt, opt);
    }
    // ---------------------------------------------------------------- Campus Reforged pixel pipeline
    // Camera snaps to native texels. The world camera dimensions still use world units.
    // Draw the pixel layer with nearest-neighbor sampling and paint text directly at device resolution.
    lowres(w, h) {
      if (!this.lr || this.lr.width !== w || this.lr.height !== h) { this.lr = document.createElement("canvas"); this.lr.width = w; this.lr.height = h; this.lrx = this.lr.getContext("2d"); }
      this.lrx.imageSmoothingEnabled = false; return this.lrx;
    }
    drawPropPx(ctx, p) {
      if(p.kind==="led"&&(p.frozen||p.ledFuse>0)){
        const x=p.x,y=p.y-p.h/2,r=p.ledFuse>0?9:7;
        ctx.save();ctx.strokeStyle="#493439";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.closePath();ctx.stroke();ctx.strokeStyle="#ffe4a2";ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
      }
      const spr = FT.PixCampus.propSprite(p);
      if (!spr) { E().prop(ctx, p); return; }
      const PX = FT.PixKit.PX, texel=FT.PixKit.TEXEL, w = (spr.w + spr.pad * 2) * PX, h = (spr.h + spr.pad * 2) * PX;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(p.x / texel) * texel, Math.round((p.y - p.h / 2) / texel) * texel);
      const q = Math.round((p.ang || 0) / (Math.PI / 2)) * (Math.PI / 2);
      ctx.rotate(Math.abs((p.ang || 0) - q) < 0.03 ? q : p.ang);
      if (p.flip) ctx.scale(-1, 1);
      ctx.drawImage(spr.cv, -w / 2, -h / 2, w, h); ctx.restore();
    }
    flagPoints(b, shown, dt, velocity, paused=false, time=this.t) {
      let state=this.flagCloth.get(b); if(!state){state=FT.FlagCloth.create();this.flagCloth.set(b,state);}
      const x=Math.round(shown.x/1.5),y=Math.round(shown.y/1.5)-46;
      const vx=velocity??b.vx??0,vy=shown.vy??b.vy??0;
      const outdoors=!!C.rooms[shown.room]?.outdoor;
      // A moving flag sees still air; outdoor flags have stronger gusts at rest.
      const dir=outdoors?(b.team?-1:1):(shown.face||1);
      FT.FlagCloth.update(state,{x,y,time,dt,frozen:!!b.frozen||paused,wind:outdoors?.52:.14,dir,vx,vy});
      return FT.FlagCloth.points(state);
    }
    withArt(ctx, fn) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); fn(new FT.PixKit.Pen(ctx, this.vxp, this.vyp)); ctx.restore(); }
    framePixel(world, focus, dt, opt = {}) {
      this.t += dt;
      const main = this.ctx, cam = this.cam, PC = FT.PixCampus, {PX,TEXEL,DENSITY:d} = FT.PixKit;
      this.updateCamera(world, focus, dt);
      const vp = this.vpRect(), art = this.scale * TEXEL;
      const Wl = Math.ceil(vp.w / art), Hl = Math.ceil(vp.h / art);
      const vxp = Math.round((cam.x + cam.sx) / TEXEL)/d, vyp = Math.round((cam.y + cam.sy) / TEXEL)/d;
      this.vxp = vxp; this.vyp = vyp;
      const view = { x: vxp * PX, y: vyp * PX, w: Wl * TEXEL, h: Hl * TEXEL };
      const ctx = this.lowres(Wl, Hl);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
      const cur = cam.room, curR = C.rooms[cur];
      const visRooms = C.rooms.filter(r => r.x1 > view.x && r.x0 < view.x + view.w && r.y1 > view.y && r.y0 < view.y + view.h);
      const outdoorCur = curR.outdoor;
      // 1. parallax backdrop (sky, clouds, town) — visible outdoors and through every real window
      PC.drawBackdrop(ctx, vxp, vyp, Wl/d, Hl/d, this.t);
      // 2. room layers (cached, world aligned)
      for (const r of visRooms) {
        if (outdoorCur && !r.outdoor) continue;
        const L = PC.bakeRoom(r.id); ctx.drawImage(L.cv, (L.ox-vxp)*d, (L.oy-vyp)*d);
      }
      if (outdoorCur) for (const b of BUILD) if (b.x1 > view.x && b.x0 < view.x + view.w && view.y + view.h > C.ROOF_Y) { const F = PC.bakeFacade(b.school); ctx.drawImage(F.cv, (F.ox-vxp)*d, (F.oy-vyp)*d); }
      const hidden = (x0, y0, x1, y1) => outdoorCur && BUILD.some(b => x0 >= b.x0 - 1 && x1 <= b.x1 + 1 && y0 >= C.ROOF_Y + 1 && y1 <= 1);
      // 3. cut sections (walls, slabs) and ground
      C.solids.forEach((s, i) => {
        if (s.x1 < view.x - 30 || s.x0 > view.x + view.w + 30 || s.y1 < view.y - 30 || s.y0 > view.y + view.h + 30) return;
        if (hidden(s.x0, s.y0, s.x1, s.y1)) return;
        if (s.kind === "ground") {
          const y = (Math.round(s.y0 / PX) - vyp)*d; ctx.fillStyle = "#2c2522"; ctx.fillRect(0, y, Wl, Hl); ctx.fillStyle = "#3e3430"; ctx.fillRect(0, y, Wl, 2);
          // 1.5.2: each ground-floor room has its own section (floor slab, lawn, curb, plaza) under its floor
          if (PC.groundSection) for (const r of C.rooms) if (r.y1 === 0 && r.x1 > view.x && r.x0 < view.x + view.w) { const g = PC.groundSection(r.id); ctx.drawImage(g.cv, (g.ox-vxp)*d, y); }
          return;
        }
        const a = PC.solidArt(i); if (a) ctx.drawImage(a.cv, (a.ox-vxp)*d, (a.oy-vyp)*d);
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
      ctx.setTransform(1/TEXEL,0,0,1/TEXEL,-vxp*d,-vyp*d);
      const visible = (room, x, y) => {
        if (room === cur) return true;
        const r = C.rooms[room]; if (!r) return false;
        if (outdoorCur && r.outdoor) return true;
        return x > curR.x0 - 50 && x < curR.x1 + 50 && y > curR.y0 - 40 && y < curR.y1 + 40;
      };
      // Carried props are drawn once, by their carrier, between the body and the gripping hand.
      for (const p of world.props) if (!(p.carrier && world.fighter(p.carrier)) && visible(p.room, p.x, p.y) && p.x > view.x - 80 && p.x < view.x + view.w + 80) this.drawPropPx(ctx, opt.interp ? Object.assign({}, p, opt.interp(p)) : p);
      this.withArt(ctx, pen => { for (const b of world.banners) if (world.opt.mode === "rivalry" && b.state !== "carried" && visible(b.room, b.x, b.y)) PC.drawBannerFlag(pen, b, this.t, false, this.flagPoints(b,b,opt.fxDt??dt,undefined,!!opt.hairFrozen,opt.hairTime)); });
      this.drawNets(ctx,world,visible);
      const fighters = world.fighters.filter(f => f.state !== "dead" && visible(f.room, f.x, f.y));
      this.withArt(ctx, pen => { for (const f of fighters) { const gy = f.grounded ? f.y : this.groundBelow(world, f.x, f.y), d = gy - f.y; if (d > 300) continue; const k = 1 - d / 300, x = Math.round(f.x / PX), y = Math.round(gy / PX) - 1, hw = Math.round(9 * (0.6 + 0.4 * k)); pen.r(x - hw, y, hw * 2, 1, `rgba(20,14,26,${0.34 * k})`); pen.r(x - hw + 2, y - 1, hw * 2 - 4, 1, `rgba(20,14,26,${0.2 * k})`); } });
      for (const f of fighters) if (!(f.state === "carried" && f.heldBy && fighters.some(c => c.id === f.heldBy && c.carry && c.carry.id === f.id))) this.fighter(ctx, world, f, dt, opt);
      this.drawFx(ctx, world, opt.fxDt??dt, visible, !!opt.hairFrozen);
      if (!outdoorCur) { ctx.fillStyle = "rgba(18,15,24,.88)"; for (const r of visRooms) if (r.id !== cur) ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0); }
      this.drawStops(ctx, world, view, visRooms, visible, opt);
      this.drawStoredForce(ctx, world, visible);
      // 6. upscale to the screen
      main.setTransform(1, 0, 0, 1, 0, 0);
      main.save(); main.beginPath(); main.rect(vp.x, vp.y, vp.w, vp.h); main.clip();
      main.imageSmoothingEnabled=false;
      main.drawImage(this.lr,vp.x,vp.y,Wl*art,Hl*art);
      // 7. crisp overlay: name tags, pings, pops, debug boxes
      main.setTransform(this.scale, 0, 0, this.scale, vp.x - view.x * this.scale, vp.y - view.y * this.scale);
      if (opt.hitboxes) this.debugBoxes(main, world);
      if(world.opt.mode==="rivalry")this.objectiveMarkers(main,world,focus,view,visible);
      const tags = fighters.filter(f => f.state !== "ko").sort((a, b) => a.x - b.x), placed = [];
      for (const f of tags) { let lift = 0; for (const q of placed) if (Math.abs(q.x - f.x) < 62 && Math.abs(q.y - (f.y - lift)) < 15) lift += 16; f.tagLift = lift; placed.push({ x: f.x, y: f.y - lift }); }
      for (const f of fighters) this.label(main, f, opt);
      this.drawPings(main, world, opt.team, view);
      this.drawPops(main, visible);
      if (this.impact > 0) { main.setTransform(1, 0, 0, 1, 0, 0); main.fillStyle = `rgba(255,248,230,${0.036 * this.impact * (this.settings.flashes && this.settings.intense ? 1 : 0)})`; main.fillRect(vp.x, vp.y, vp.w, vp.h); this.impact=Math.max(0,this.impact-(opt.fxDt??dt)*60); }
      main.restore(); main.setTransform(1, 0, 0, 1, 0, 0);
      this.view = view;
    }
    objectiveMarkers(ctx,w,focus,view,visible){
      ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.font='900 10px Arial,sans-serif';
      const tag=(s,x,y,col)=>{const tw=ctx.measureText(s).width+12;ctx.fillStyle="rgba(29,26,34,.88)";ctx.fillRect(x-tw/2,y-8,tw,16);ctx.fillStyle=col;ctx.fillText(s,x,y);};
      for(const st of C.stands){if(!visible(w.roomAt(st.x,-30),st.x,st.y)||st.x<view.x-60||st.x>view.x+view.w+60||st.y<view.y||st.y>view.y+view.h+10)continue;
        const col=st.team?"#ffb15c":"#a9cdf5";ctx.fillStyle="rgba(29,26,34,.8)";ctx.fillRect(st.x-56,st.y-7,112,6);ctx.fillStyle=col;ctx.fillRect(st.x-56,st.y-5,112,3);ctx.fillRect(st.x-56,st.y-15,3,13);ctx.fillRect(st.x+53,st.y-15,3,13);
        tag(focus?.team===st.team&&focus.banner>=0?"CARRY FLAG HERE":"GYM CAPTURE",st.x,st.y-121,col);
      }
      for(const b of w.banners){if(b.state==="carried"||!visible(b.room,b.x,b.y)||b.x<view.x-35||b.x>view.x+view.w+35||b.y-85<view.y||b.y>view.y+view.h+85)continue;
        const col=b.team?"#ffb15c":"#a9cdf5";tag(focus?.team===b.team?(b.state==="stand"?"YOUR FLAG":"RETURN FLAG"):"ENEMY FLAG",b.x,b.y-86,col);
      }
      ctx.restore();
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
        const fb = Object.assign({}, b, { x: b.cdx !== undefined ? f.x+b.cdx : b.x, y: b.cdy !== undefined ? f.y+b.cdy : b.y, face:f.face, vy:f.vy });
        if(hand) { fb.x=hand[0]; fb.y=hand[1]+b.h/2; }
        const time=b.frozen ? poseTime : this.t;
        this.withArt(ctx, pen => FT.PixCampus.drawBannerFlag(pen, fb, time, true, this.flagPoints(b,fb,opt.fxDt??dt,f.vx,!!opt.hairFrozen,opt.hairTime)));
      };
      const drawFn = (c, ff, o) => FT.drawFighter(c, ff, o);
      if (FT.HairPhysics && !a.hairState) a.hairState=FT.HairPhysics.create();
      if(FT.UniformCloth&&!a.clothState)a.clothState=FT.UniformCloth.create();
      const base = { volume:this.settings.volumeRig===true, spatialCloth:this.settings.spatialCloth!==false, clothState:a.clothState, hairState:a.hairState, hairTime:opt.hairTime??this.t, hairDt:opt.hairTime===undefined?dt:undefined, hairFrozen:!!opt.hairFrozen, t: poseTime, anim: a, seat: f.seat, uniform: f.uniform, alpha, hasTromb: tromb, squash: a.sq, blink: a.blink > 0, wink: a.wink, smearColor: f.team ? "#ffe2bf" : "#dceaff", world };
      const held = f.carry && f.carry.type === "prop" ? world.prop(f.carry.id) : null;
      const rider = f.carry && f.carry.type === "fighter" ? world.fighter(f.carry.id) : null;
      const drawHeld = p => { const q = p.cdx !== undefined ? Object.assign({}, p, { x: f.x + p.cdx, y: f.y + p.cdy }) : p; this.drawPropPx(ctx, q); };
      let info;
      if (b) {
        // Match interpolated carrier position in the grip IK as well as the flag art.
        const wb = Object.create(world); wb.banners = world.banners.map(q => q===b && b.cdx!==undefined ? Object.assign({},q,{x:f.x+b.cdx,y:f.y+b.cdy}) : q);
        const bo = Object.assign({},base,{world:wb});
        const other=["stopwind","stopcast","led","counter","lasso","guard","gstun"].includes(f.state);
        if(other) drawFlag();
        drawFn(ctx,f,Object.assign({},bo,{layer:"back"}));
        if(!other) drawFlag();
        info=drawFn(ctx,f,Object.assign({},bo,{layer:"front"}));
      } else if (held || rider) {
        // Layers: body and far arm, then the one real object (or the ally), then the near arm gripping it.
        const ra=rider&&this.anim(rider);
        if(ra&&FT.HairPhysics&&!ra.hairState)ra.hairState=FT.HairPhysics.create();
        if(ra&&FT.UniformCloth&&!ra.clothState)ra.clothState=FT.UniformCloth.create();
        const ro = rider && { spatialCloth:this.settings.spatialCloth!==false, clothState:ra.clothState,hairState:ra.hairState,hairTime:opt.hairTime??this.t,hairDt:opt.hairTime===undefined?dt:undefined,hairFrozen:!!opt.hairFrozen,t:poseTime,anim:ra,seat:rider.seat,uniform:rider.uniform,world };
        if (rider) drawFn(ctx, rider, Object.assign({}, ro, { layer: "back" }));
        const behind = held && FT.Carry && FT.Carry.profile(held).behind;
        if (behind) drawHeld(held);
        drawFn(ctx, f, Object.assign({}, base, { layer: "back" }));
        if (held && !behind) drawHeld(held);
        if (rider) drawFn(ctx, rider, Object.assign({}, ro, { layer: "front" }));
        info = drawFn(ctx, f, Object.assign({}, base, { layer: "front" }));
      } else {
        info = drawFn(ctx, f, base);
      }
      a.hand = info.hand;
      this.attackTrail(f,a,info,dt,opt);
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
        ctx.save();ctx.strokeStyle="#e7d9a3";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(info.hand[0],info.hand[1],Math.max(0,10-f.sf*2),0,Math.PI*2);ctx.stroke();ctx.restore();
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
        const rope=(a,b,c,d,w=4.5)=>{
          ctx.strokeStyle="#44363d";ctx.lineWidth=w;
          ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();
          ctx.strokeStyle="#b89366";ctx.lineWidth=w-2.25;ctx.stroke();
          ctx.strokeStyle="#d4b589";ctx.lineWidth=.75;ctx.beginPath();
          ctx.moveTo(a-.75,b-.75);ctx.lineTo(c-.75,d-.75);ctx.stroke();
        };
        if(n.ax!==undefined){rope(x0,y0,n.ax,n.ay,5);rope(x1,y0,n.ax,n.ay,5);}
        for(let i=0;i<=cols;i++)rope(x0+i*dx,y0,x0+i*dx,y1,i===0||i===cols?6:4.5);
        for(let j=0;j<=rows;j++){
          if(n.hp===1 && j===Math.floor(rows/2)){rope(x0,y0+j*dy,cx-7,y0+j*dy+4);rope(cx+7,y0+j*dy+4,x1,y0+j*dy);}
          else rope(x0,y0+j*dy,x1,y0+j*dy,j===0||j===rows?6:4.5);
        }
        for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const x=x0+i*dx,y=y0+j*dy;ctx.fillStyle="#58412f";ctx.fillRect(x-3,y-3,6,6);ctx.fillStyle="#e2c292";ctx.fillRect(x-1.5,y-2,3,3);ctx.fillStyle="#977856";ctx.fillRect(x-.75,y+.75,1.5,.75);}
        // Canvas rope end wraps and metal eyelets; team fabric tags, not magic energy.
        for(const x of [x0,x1]){ctx.fillStyle="#373842";ctx.fillRect(x-4,y0-5,8,8);ctx.fillStyle="#adb1ac";ctx.fillRect(x-2,y0-3,4,4);ctx.fillStyle=n.team?"#d98346":"#5278b0";ctx.fillRect(x-4,y0+8,8,12);}
        ctx.restore();
      }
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
    drawFx(ctx, world, dt, visible, paused=false) {
      const stopped = new Set(world.stops.map(s => s.room));
      for (const p of this.fx) {
        const owner=p.kind==='attackRibbon'&&world.fighter?.(p.ownerId);
        const fr = paused || stopped.has(p.room) && !p.live || !!(owner&&(owner.frozen||owner.hitstop>0));
        if (!fr) { const step=p.hitParticle?clamp(dt*60,0,3):1;if(p.fresh){p.fresh=false;}else p.life -= step; if (p.vx !== undefined) { p.x += p.vx*step; p.y += p.vy*step; p.vy += (p.g || 0)*step; p.vx *= Math.pow(p.hitParticle?.96:.92,step); } }
        if(p.life<=0)continue;
        if (!visible(p.room, p.x, p.y)) continue;
        const k = Math.max(0, p.life / p.max);
        ctx.save(); ctx.globalAlpha = k;
        if(p.kind==='attackRibbon'){
          const pts=p.points;ctx.lineCap='round';ctx.lineJoin='round';
          // A short tapered two-tone path follows the real authored arc; no full-body afterimage.
          for(let i=1;i<pts.length;i++){
            const u=i/(pts.length-1),width=p.r*(.18+.82*u)*(.6+.4*k);
            ctx.globalAlpha=k*(.25+.65*u);ctx.strokeStyle='#483a47';ctx.lineWidth=width+1.8;
            ctx.beginPath();ctx.moveTo(...pts[i-1]);ctx.lineTo(...pts[i]);ctx.stroke();
            ctx.strokeStyle=p.col;ctx.lineWidth=width;ctx.stroke();
            if(p.tier>=2){ctx.strokeStyle='#fff7e5';ctx.lineWidth=Math.max(1,width*.34);ctx.stroke();}
          }
        }else if(p.kind==='impactProngs'){
          ctx.translate(p.x,p.y);ctx.rotate(p.angle||0);ctx.globalAlpha=k;
          const r=p.r*(.7+.65*(1-k));
          for(const n of [-1,1]){ctx.beginPath();ctx.moveTo(r*.24,n*r*.36);ctx.lineTo(r*.65,n*r*.74);ctx.lineTo(r*.9,n*r*.91);ctx.lineTo(r*.66,n*r*.47);ctx.closePath();ctx.fillStyle=p.col;ctx.strokeStyle='#392834';ctx.lineWidth=1.5;ctx.stroke();ctx.fill();}
        }else if(['metalSpark','glassShard','splinter','materialChip'].includes(p.kind)){
          ctx.translate(p.x,p.y);ctx.rotate(p.kind==='metalSpark'?Math.atan2(p.vy,p.vx):p.rot+(p.max-p.life)*.16);ctx.fillStyle=p.col;ctx.strokeStyle='#54414a';ctx.lineWidth=1;
          const r=p.r;ctx.beginPath();
          if(p.kind==='metalSpark'){ctx.moveTo(-r*3,0);ctx.lineTo(r*.8,-r*.45);ctx.lineTo(r*1.5,0);ctx.lineTo(r*.8,r*.45);}
          else if(p.kind==='glassShard'){ctx.moveTo(-r,-r*.5);ctx.lineTo(r*1.1,-r);ctx.lineTo(r*.2,r*1.3);}
          else if(p.kind==='splinter'){ctx.moveTo(-r*2,-r*.4);ctx.lineTo(r*1.8,-r*.65);ctx.lineTo(r,r*.55);ctx.lineTo(-r,r*.5);}
          else{ctx.moveTo(-r,-r);ctx.lineTo(r,-r*.6);ctx.lineTo(r*.5,r);ctx.lineTo(-r*.7,r*.6);}
          ctx.closePath();ctx.stroke();ctx.fill();
        }else if(p.kind==='hitCore'){
          ctx.translate(p.x,p.y);if(Number.isFinite(p.angle))ctx.rotate(p.angle);else ctx.scale(p.dir,1);
          const r=p.r*(.78+k*.22);ctx.globalAlpha=Math.min(1,k*2.2);
          // Bold outlined shape survives the low-res framebuffer and light campus backgrounds.
          ctx.beginPath();
          if(p.tier===1){ctx.moveTo(-r*.68,0);ctx.lineTo(-r*.12,-r*.18);ctx.lineTo(r*.12,-r*.56);ctx.lineTo(r*.28,-r*.14);ctx.lineTo(r,0);ctx.lineTo(r*.25,r*.18);ctx.lineTo(r*.08,r*.53);ctx.lineTo(-r*.16,r*.17);}
          else if(p.tier===2){ctx.moveTo(-r*.65,0);ctx.lineTo(-r*.12,-r*.22);ctx.lineTo(r*.32,-r*.72);ctx.lineTo(r*.33,-r*.25);ctx.lineTo(r,0);ctx.lineTo(r*.37,r*.2);ctx.lineTo(r*.22,r*.75);ctx.lineTo(-r*.12,r*.25);}
          else{ctx.moveTo(-r*.72,0);ctx.lineTo(-r*.28,-r*.18);ctx.lineTo(-r*.40,-r*.69);ctx.lineTo(r*.04,-r*.37);ctx.lineTo(r*.68,-r*.76);ctx.lineTo(r*.42,-r*.16);ctx.lineTo(r,0);ctx.lineTo(r*.36,r*.18);ctx.lineTo(r*.58,r*.64);ctx.lineTo(r*.01,r*.34);ctx.lineTo(-r*.36,r*.57);ctx.lineTo(-r*.24,r*.14);}
          ctx.closePath();
          ctx.strokeStyle='#342330';ctx.lineWidth=p.tier===3?3:2;ctx.lineJoin='miter';ctx.stroke();ctx.fillStyle=p.col;ctx.fill();
          ctx.fillStyle='#fffaf1';ctx.beginPath();ctx.moveTo(-r*.34,0);ctx.lineTo(r*.04,-r*.18);ctx.lineTo(r*.53,0);ctx.lineTo(r*.04,r*.18);ctx.closePath();ctx.fill();
        }else if(p.kind==='hitRay'){
          ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.vy,p.vx));const len=Math.hypot(p.vx,p.vy)*(1.15+k*.9);ctx.fillStyle=p.col;
          ctx.beginPath();ctx.moveTo(-len,-p.r*.34);ctx.lineTo(0,-p.r);ctx.lineTo(p.r,0);ctx.lineTo(0,p.r);ctx.lineTo(-len,p.r*.34);ctx.closePath();ctx.fill();
        }else if(p.kind==='hitChip'){
          ctx.translate(p.x,p.y);ctx.rotate(p.rot+(p.max-p.life)*.21);ctx.fillStyle=p.col;ctx.fillRect(-p.r,-p.r*.55,p.r*2,p.r*1.1);
        }else if(p.kind==='hitWave'){
          ctx.translate(p.x,p.y);if(Number.isFinite(p.angle))ctx.rotate(p.angle);else ctx.scale(p.dir,1);const r=p.r*(.6+(1-k)*.8);ctx.beginPath();ctx.ellipse(0,0,r*.65,r,0,-1.15,1.15);ctx.strokeStyle='#46313d';ctx.lineWidth=5*k;ctx.stroke();ctx.strokeStyle=p.col;ctx.lineWidth=2.8*k;ctx.stroke();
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
        ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 1; ctx.fillStyle = full ? "#bdc4da" : "#efd8b8";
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
          if (f.carry && f.carry.type === "fighter") { const o = world.fighter(f.carry.id); if (o) this.fighter(ctx, world, o, 0, opt); }
        }
        for (const p of world.props) if (p.personal > 0 && p.room === s.room) { this.drawPropPx(ctx, p); }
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
        ctx.strokeStyle = f.inv > 0 || f.spawnInv > 0 ? "#7cf29b" : "#5ec4e8"; for(const b of FT.Fighter.hurtBoxes(f))ctx.strokeRect(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0);
        for (const b of FT.Fighter.activeBoxes(f)) { ctx.fillStyle = "rgba(255,60,60,.35)"; ctx.fillRect(b.r.x0, b.r.y0, b.r.x1 - b.r.x0, b.r.y1 - b.r.y0); ctx.strokeStyle = "#ff3c3c"; ctx.strokeRect(b.r.x0, b.r.y0, b.r.x1 - b.r.x0, b.r.y1 - b.r.y0); }
      }
      for (const p of world.props) { ctx.strokeStyle = p.armed ? "#ff9a3c" : "rgba(255,255,255,.4)"; ctx.strokeRect(p.x - p.w / 2, p.y - p.h, p.w, p.h); }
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
