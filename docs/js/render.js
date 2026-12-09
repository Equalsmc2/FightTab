/* Renderer: reads world state, never writes it. */
(function (g) {
  "use strict";
  const FT = g.FT, C = FT.campus, E = () => FT.Env, { clamp, lerp } = FT.util;
  const VIEW_H = 540;
  // Creator Engine VFX Workshop (presentation only): multipliers on the shared effect helpers (burst, dust, ring,
  // shake, pop). effects.all.<k> scales every effect; effects.<eventType>.<k> one kind of event. All 1 = unchanged.
  const VFX_KEYS = { amount: 1, speed: 1, size: 1, shake: 1, text: 1 };
  const VFX_EVENTS = ["hit","block","parry","clash","counter","ko","tech","escape","wallbounce","groundbounce","knockdown",
    "woodcrash","woodexchange","woodpunch","woodgrab","woodcatch","woodreturn","woodbounce","woodlaunch",
    "slam","shatter","crack","break","impact","strikeprop","thawprop","stompfloor","netstrike","netbreak","latch",
    "cushionplant","cushionclick","cushionburst","ledburst","ledprime","led","stickyThrow","stickyPlace","stickyMerge","stickyRecall",
    "land","jump","jump2","wallkick","dash","airdash","skid","slide","spawn","stop","stopclash",
    "score","pass","pickup","drop","return","deny","blocked"];
  const VFX = FT.VFXTuning = { all: { ...VFX_KEYS }, EVENTS: VFX_EVENTS };
  for (const t of VFX_EVENTS) VFX[t] = { ...VFX_KEYS };
  const vfxK = (r, k) => VFX.all[k] * (r.vfxEvent && VFX[r.vfxEvent] ? VFX[r.vfxEvent][k] : 1);
  const vfxN = (r, n) => { const m = vfxK(r, "amount"); return m === 1 ? n : Math.max(0, Math.round(n * m)); };
  // Facades end at each school's real exterior wall, so fire escapes, exterior doors and ladders stay in front of them.
  const FACADE_W = 4400;
  const BUILD_MATCH = [{ school: 0, x0: 0, x1: FACADE_W }, { school: 1, x0: C.TOTAL - FACADE_W, x1: C.TOTAL }];
  const buildings = () => C.buildings || BUILD_MATCH;
  const outsideDoor = d => C.rooms[d.a]?.outdoor || C.rooms[d.b]?.outdoor;

  // Stable in-place compaction: preserve particle order and the newest cap.
  function retainEffects(list, key, threshold, greater, limit=Infinity) {
    let write=0;
    for(let i=0;i<list.length;i++){
      const item=list[i];
      if(greater?item[key]>threshold:item[key]<threshold)list[write++]=item;
    }
    list.length=write;
    if(write>limit)list.splice(0,write-limit);
  }
  class Renderer {
    constructor(canvas, settings) {
      this.cv = canvas; this.ctx = canvas.getContext("2d");
      this.settings = settings || { shake: 1, flashes: 1, intense: 1, hitboxes: false, labels: true };
      this.cam = { x: 0, y: -540, room: 0, init: false, shake: 0, sx: 0, sy: 0 };
      this.flagCloth = new WeakMap(); this.anims = new Map(); this.fx = []; this.pops = []; this.impact = 0; this.stopFx = []; this.t = 0; this.superEvents=[]; this.superAnchors=new Map();
      this.resize();
    }
    setViewport(i, n) { this.vpI = i; this.vpN = n; this.resize(); }
    vpRect() {
      const n = this.vpN || 1, i = this.vpI || 0, W = this.cv.width / n;
      const x=Math.round(W*i);
      return { x, y:0, w:Math.round(W*(i+1))-x, h:this.cv.height };
    }
    resize() {
      const dpr = Math.min(FT.Mobile?.settings.enabled && FT.Mobile?.settings.lowRes ? 1 : 2, g.devicePixelRatio || 1);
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
        this.vfxEvent = e.t;   // Creator Engine VFX Workshop multipliers apply per event type
        const superEvent=FT.Supernatural?.event(e);if(superEvent){(this.superEvents??=[]).push(superEvent);if(this.superEvents.length>16)this.superEvents.shift();}
        switch (e.t) {
          case "stickyRecall": {this.fx.push({kind:"paperSeal",x:e.x,y:e.y,room:R,col:FT.Janny.colors[e.slot],r:21,life:14,max:14,reverse:true});break;}
          case "stickyThrow": case "stickyPlace": case "stickyMerge": {
            const col=FT.Janny.colors[e.slot];
            if(e.t==="stickyThrow"){this.fx.push({kind:"paperFlick",x:e.x,y:e.y,room:R,col,angle:Math.atan2(e.dy||0,e.dx||1),r:16,life:9,max:9});}
            else {const merge=e.t==="stickyMerge";this.fx.push({kind:"paperSeal",x:e.x,y:e.y,room:R,col,r:merge?29:16,life:merge?16:11,max:merge?16:11});this.burst(e.x,e.y,R,merge?5:3,col,merge?2.8:1.6,"stickyPaper");if(merge&&R===this.cam.room)this.shake(1.4);}break;
          }
          case "woodbeatready": break; // projected stride and audio share the simulation clock
          case "woodbeat": {
            if(e.perfect){const a=this.anims.get(e.id);if(a?.stride?.room===e.room)a.stride=null;}else this.failStride(e.id,e.room);
            // Only the localized stride cue; major breakthroughs are scene-space events.
            break;
          }
          case "woodcrash": this.fx.push({kind:'kineticFold',x:e.x,y:e.y,room:R,angle:0,r:29,col:'#efcfaf',life:10,max:10,reverse:true});if(R===this.cam.room)this.shake(1);break;
          case "woodexchange": {
            const absorb=e.mode?.startsWith('absorb'), self=e.mode?.endsWith('Self'),col=absorb?'#b6f4ed':'#e6fff3';
            const captured=e.captured??(absorb?e.amount:0),spent=absorb?0:e.amount||0,power=Math.max(captured,spent);
            
            
            const v=absorb?e.before:e.after,ang=Math.atan2(v?.[1]||0,v?.[0]||0);
            this.fx.push({kind:'kineticFold',x:e.tx,y:e.ty,room:R,col,angle:ang,r:Math.min(50,16+Math.sqrt(power)*1.2),life:12,max:12,reverse:absorb});
            if(!self&&Math.hypot(e.x-e.tx,e.y-e.ty)>6)this.fx.push({kind:'kineticLink',x:e.x,y:e.y,tx:e.tx,ty:e.ty,room:R,col,reverse:absorb,life:9,max:9});
            if(R===this.cam.room&&power>45&&!self)this.shake(Math.min(1.2,.3+Math.sqrt(power)*.025));break;
          }
          case "wooddeny": break;
          case "woodpunch": this.fx.push({kind:"kineticFold",x:e.x,y:e.y,room:R,angle:e.dir>0?0:Math.PI,r:36,col:"#f4d6a0",life:13,max:13});if(R===this.cam.room)this.shake(2.5);break;
          case "woodgrab": case "woodcatch": this.fx.push({kind:"kineticFold",x:e.x,y:e.y,room:R,col:"#b6f4ed",angle:0,r:28,life:13,max:13,reverse:true});if(R===this.cam.room)this.shake(2);break;
          case "woodreturn": this.fx.push({kind:"kineticFold",x:e.x,y:e.y,room:R,angle:e.angle,r:29,col:"#f4d6a0",life:12,max:12});break;
          case "woodbounce": case "woodlaunch": this.fx.push({kind:"kineticFold",x:e.x,y:e.y,room:R,angle:-Math.PI/2,r:26,col:"#f4d6a0",life:11,max:11,live:true});if(R===this.cam.room)this.shake(1.6);break;
          case "hit": {
            const lvl=e.lvl||0, big=lvl>=3||e.dmg>=9||e.impact==="meteor"||e.impact==="throw";
            this.hitParticles(e);
            if(R===this.cam.room){this.shake(big?9:e.impact==="launcher"?7:lvl===2?5:lvl===0?0:3);if(big)this.impact=Math.max(this.impact,2);}
            break;
          }
          case "block": this.fx.push({x:e.x,y:e.y,room:R,kind:"guardEdge",life:10,max:10,r:23,col:"#9fd3ff",live:true,hitParticle:true}); break;
          case "scripttext": this.pop(e.text, e.x, e.y, R, "#ffe08a"); break;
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
          case "stompfloor": this.dust(e.x,e.y,R,2); break;
          case "dash": case "airdash": this.dust(e.x, e.y, R, 3); break;
          case "skid": this.dust(e.x-(e.dir||1)*9,e.y,R,2); break;
          case "escape": this.ring(e.x, e.y, R, 50, "#ffffff"); this.pop("BREAK AWAY", e.x, e.y - 30, R, "#fff"); break;
          case "tech": this.ring(e.x, e.y - 30, R, 20, "#fff"); break;
          case "ko": this.burst(e.x, e.y, R, 16, "#ffffff", 6, "spark"); this.ring(e.x, e.y, R, 60, "#fff"); if(R===this.cam.room){this.shake(7);this.impact=Math.max(this.impact,3);} break;
          case "spawn": this.ring(e.x, e.y - 36, R, 36, "#ffffff"); break;
          case "cushionplant": this.burst(e.x,e.y,R,3,"#f4a6a7",1.3,"paper");break;
          case "cushionclick": this.ring(e.x,e.y,R,9,"#f4d3a3");break;
          case "cushionburst": {
            this.ring(e.x,e.y,R,e.radius||82,"#f3b9a9");
            this.burst(e.x,e.y,R,12,"#dc657b",5,"paper");
            this.burst(e.x,e.y,R,8,"#ffe3a4",4,"spark");
            for(let i=0;i<9;i++){const a=i*Math.PI*2/9;this.fx.push({x:e.x+Math.cos(a)*8,y:e.y+Math.sin(a)*8,vx:Math.cos(a)*2.5,vy:Math.sin(a)*1.8-.4,life:19,max:19,col:"#ecd9bb",kind:"dust",room:R,r:6+(i%3),g:-.025});}
            if(R===this.cam.room)this.shake(5);break;}
          case "ledburst": {
            this.fx.push({x:e.x,y:e.y,room:R,kind:"hitCore",life:4,max:4,dir:1,tier:1,r:12,col:"#ffe5a7",live:true,hitParticle:true,fresh:true});
            // Preserve the visible area cue, but replace glowing glass with paper and a brief crack.
            this.ring(e.x,e.y,R,(e.radius||42)/1.3,"#eee0c8");
            this.burst(e.x,e.y,R,this.settings.intense?6:3,"#ffcc80",3.6,"spark");
            this.burst(e.x,e.y,R,5,"#fff9ed",2.8,"paper");
            for(let i=0;i<3;i++)this.fx.push({x:e.x+(i-1)*3,y:e.y,vx:(i-1)*.65,vy:-.5-i*.13,life:12,max:12,col:"#e4ddd2",kind:"dust",room:R,r:3+i*.5,g:-.02});
            break;}
          case "ledprime": this.ring(e.x,e.y,R,10,"#ffdb9a");break;
          case "led": this.burst(e.x,e.y,R,3,"#fff9ed",1.4,"paper");break;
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
          case "blocked": this.pop(e.locked ? "LOCKED" : "BLOCKED", e.x, e.y - 20, R, "#ff9a7a", 0.8); break;
        }
      }
      this.vfxEvent = null;
    }
    // A trail is a world-space history. The authored sweep seeds a skipped/held
    // smear cel once; every subsequent sample leaves its old points in place.
    attackTrail(f,a,info,dt,opt={}) {
      const profile=FT.fighters[f.char||"canary"]||FT.fighters.canary;
      const m=f.state==='attack'&&!f.chain?.some(x=>typeof x==='string'&&x.startsWith('throw'))?profile.moves[f.move]:null;
      const special=({led:'led',toss:'trombone',lasso:'net'})[f.state];
      const timing=m||(special==='led'?FT.ledTiming(f,profile):profile.specials[special]);
      const key=m?f.move:special;
      if(!timing||!key){a.trailAttack=null;return;}
      if(opt.hairFrozen||f.frozen||dt<=0)return;
      const authored=m&&f.char==="canary";
      const sf=f.sf||0,face=f.face||1,start=timing.s-(authored?0:1);
      const end=timing.s+(authored?m.a-1:m?m.a:3);
      if(!a.trailAttack||a.trailAttack.key!==key||sf<a.trailAttack.sf||a.trailAttack.room!==f.room||a.trailAttack.face!==face)
        a.trailAttack={key,sf,room:f.room,face,emitted:false};
      const rec=a.trailAttack;rec.sf=sf;
      if(f.hitstop>0&&rec.emitted)return;
      if(sf<start){
        rec.root={x:f.x,y:f.y};
        // Retain the actual approach of a moving fighter, including curved air movement.
        if(sf>=start-(authored?5:3)){
          const h=rec.approach??=[];
          if(h.at(-1)?.sf===sf)h.pop();
          h.push({sf,x:f.x,y:f.y});
          if(h.length>(authored?6:4))h.shift();
        }
        return;
      }
      if(sf>end)return;
      const R=FT.CharReforged;
      if(!rec.trace){
        const raw=info.pose?.smear?info.pose:FT.CanaryAnim.celFor({...f,sf:start},{}).pose;
        rec.trace=R.attackTrace({...f,x:0,y:0},raw)||(m&&FT.CanaryAnim.attackRibbon(f,m));
        if(!rec.trace)return;
        const pts=rec.trace.points,span=pts.reduce((n,p,i)=>i?n+Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0,0);
        if(span<3||!Number.isFinite(span)||span>260){rec.trace=null;return;}
      }
      const trace=rec.trace,tip=R.attackTip(f,info.pose,trace.limb,trace.joint),tier=m?.lvl||2,rich=!!this.settings.intense,life=rich?5+tier*2:5;
      let p=rec.ribbon;
      if(p&&p.life>0&&this.fx.includes(p)){
        if(!tip)return;
        const last=p.points.at(-1),dist=Math.hypot(tip[0]-last[0],tip[1]-last[1]);
        // A teleport, room switch or discontinuous limb must not draw a slash across the map.
        if(dist>85){rec.ribbon=null;rec.root=null;return;}
        if(dist>.35){p.points.push(tip.slice());p.born.push(p.clock);p.life=Math.min(p.max,Math.max(p.life,life));}
        // Retain historical positions, including during a lunge; only age/trim them.
        while(p.points.length>28||(p.points.length>2&&p.clock-p.born[0]>p.max+3)){p.points.shift();p.born.shift();}
        p.x=f.x;p.y=f.y-40;return;
      }
      if(rec.emitted)return;
      const ox=Math.round(f.x/R.PX)*R.PX,oy=Math.round(f.y/R.PX)*R.PX;
      const root=rec.root&&Math.hypot(rec.root.x-f.x,rec.root.y-f.y)<60?rec.root:{x:ox,y:oy};
      // Smear poses deliberately skip intermediate anatomy. Seed their missing sweep
      // with measured root history, not a translated copy of the entire ribbon.
      const approach=(rec.approach||[]).filter(q=>Math.hypot(q.x-f.x,q.y-f.y)<60);
      const roots=[...(approach.length?approach:[{...root,sf:start-(trace.sweep||2)}]),{x:ox,y:oy,sf}];
      let points=trace.points.map((q,i)=>{
        const u=i/(trace.points.length-1);
        if(trace.sweep){
          const sample=start-trace.sweep*(1-u);
          const hi=roots.findIndex(r=>r.sf>=sample);
          const b=roots[hi<0?roots.length-1:hi],a=roots[Math.max(0,hi-1)];
          const v=clamp((sample-a.sf)/(b.sf-a.sf||1),0,1);
          return [q[0]+lerp(a.x,b.x,v),q[1]+lerp(a.y,b.y,v)];
        }
        const j=u*(roots.length-1),a=roots[Math.floor(j)],b=roots[Math.min(roots.length-1,Math.floor(j)+1)],v=j-Math.floor(j);
        return [q[0]+lerp(a.x,b.x,v),q[1]+lerp(a.y,b.y,v)];
      });
      const born=points.map((_,i)=>-(trace.sweep||2)*(1-i/(points.length-1))-(trace.sweep?sf-start:0));
      if(tip){
        const last=points.at(-1),dx=tip[0]-last[0],dy=tip[1]-last[1];
        if(Math.hypot(dx,dy)<85){
          if(trace.sweep){points.push(tip);born.push(0);}
          else points=points.map((q,i)=>{const u=i/(points.length-1);return [q[0]+dx*u*u,q[1]+dy*u*u];});
        }
      }
      rec.emitted=true;
      const style=trace.style;
      const width=style==="elbow"?.64:style==="knee"?.87:style==="heel"?1.15:style==="stomp"?.58:style==="hand"?.77:style==="shove"?1.23:1;
      p=rec.ribbon={kind:'attackRibbon',points,born,clock:0,limb:trace.limb,x:f.x,y:f.y-40,room:f.room,ownerId:f.id,tier,life,max:life,style,r:(rich?2.5+tier*1.6:2.4)*width,col:f.char==='dummy'?'#8ee1d5':'#c3b2ff',shade:f.char==='dummy'?'#285a68':'#4d387c',edge:f.char==='dummy'?'#5ba6ad':'#8b77d2',live:true,hitParticle:true,fresh:true};
      this.fx.push(p);if(this.fx.length>260)this.fx.splice(0,this.fx.length-260);
    }
    // Capture already-rendered cels, not re-evaluated historical skeletons. This
    // preserves hair, clothing and the actual running posture without another rig pass.
    speedEcho(f,a,info,dt,opt={}){
      const echoes=a.echoes??=[],pool=a.echoPool??=[],profile=FT.fighters[f.char||'canary']||FT.fighters.canary;
      if(opt.hairFrozen||f.frozen||f.hitstop>0||dt<=0)return;
      const eligible=!['hit','tumble','down','dead','ko','carried','grabbed','climb','netted','door','spawn'].includes(f.state);
      const speed=f.state==='airdash'||f.char==='dummy'&&f.woodFlow>0?Math.hypot(f.vx||0,f.vy||0):Math.abs(f.vx||0),threshold=profile.dash.speed*.88;
      const clock=a.echoClock=(a.echoClock||0)+(opt.motionSynced?0:Math.max(0,dt*60));
      // Clear old ghosts on room transitions / teleports / respawn.
      if(a.echoRoom!==f.room||a.echoRoot&&Math.hypot(f.x-a.echoRoot[0],f.y-a.echoRoot[1])>110||!eligible){while(echoes.length)pool.push(echoes.shift().cv);a.echoLast=null;a.echoRoom=f.room;}
      a.echoRoot=[f.x,f.y];
      // Visual-only strike echoes (Projection-Sorcery ghosts): one snapshot of the real rendered pose per Harrison barrage pulse. No gameplay state.
      {const se=a.strikeEchoes??=[],mm=f.char==='dummy'&&f.state==='attack'?profile.moves[f.move]:null;
        while(se.length&&(a.echoClock-se[0].born>11||se.length>5||se[0].room!==f.room))se.shift();
        const pi=mm&&(mm.kinetic==='barrage'||mm.kinetic==='impulse')&&mm.hit?.length?mm.hit.findIndex(h=>{const d=mm.kinetic==='impulse'?4:0;return f.sf>=h.f0+d&&f.sf<=h.f0+d+1;}):-1;   /* barrages: every pulse; impulse moves (kicks/heavy punches): the contact frame, +4 ticks so the flare lands as the displayed leg/arm reaches full extension */
        if(pi>=0&&info?.sprite&&g.document&&!opt.yoFixed){const key=f.atkSerial+':'+pi;
          if(a.strikeKey!==key){a.strikeKey=key;{const hb=mm.hit[pi],fx=a.strikeFx??=[];
            /* anchor the flare to the limb tip that is actually drawn (forward-most opaque pixels of the real sprite), not the hitbox tip: a crouched whiff no longer fires a beam far ahead of the foot, and a high/low hitbox offset no longer floats above the limb */
            let tx=f.face*(hb.x1-5),ty=(hb.y0+hb.y1)/2;
            try{const sp=info.sprite,sw=sp.cv.width,sh=sp.cv.height,sxs=sp.w/sw,sys=sp.h/sh,d=sp.cv.getContext('2d').getImageData(0,0,sw,sh).data;
              let best=-1,sumY=0,nY=0,r0=0,r1=sh;
              /* look for the tip near the hitbox height first (the striking limb), so a leaning head or lead hand is not mistaken for it; fall back to the whole sprite */
              const hy=(f.y+(hb.y0+hb.y1)/2-sp.y)/sys,band=24/sys;
              for(const [a0,a1] of [[Math.max(0,Math.floor(hy-band)),Math.min(sh,Math.ceil(hy+band))],[0,sh]]){
                if(a1<=a0)continue;r0=a0;r1=a1;best=-1;
                for(let c=sw-1;c>=0&&best<0;c--)for(let r=a0;r<a1;r++)if(d[(r*sw+c)*4+3]>60){best=c;break;}
                if(best>=0)break;}
              if(best>=0){for(let c=Math.max(0,best-2);c<=best;c++)for(let r=r0;r<r1;r++)if(d[(r*sw+c)*4+3]>60){sumY+=r;nY++;}
                const wx=sp.face>0?sp.x+(best+1)*sxs:sp.x-(best+1)*sxs,wy=sp.y+(nY?sumY/nY:sh/2)*sys,fwd=Math.min(hb.x1-5,Math.abs(wx-f.x)+1);
                tx=f.face*Math.max(8,fwd);ty=wy-f.y;}}catch(e){}
            const whiff=!f.hitAny&&!(f.hitIds&&f.hitIds.length);
            fx.push({x:f.x+tx,y:f.y+ty,ox:tx,oy:ty,bx:f.x+f.face*6,by:f.y-46,bxo:f.face*6,face:f.face,room:f.room,born:a.echoClock,big:pi===mm.hit.length-1||mm.kind==='kick'||mm.lvl===2,whiff,seed:(f.atkSerial*7+pi*13)%97});while(fx.length>8)fx.shift();}const src=info.sprite,cv=g.document.createElement('canvas');cv.width=src.cv.width;cv.height=src.cv.height;cv.getContext('2d').drawImage(src.cv,0,0);se.push({cv,x:src.x,y:src.y,w:src.w,h:src.h,face:src.face,born:a.echoClock,room:f.room,root:[f.x,f.y]});}}
        else if(!mm)a.strikeKey=null;}
      if(f.char==='dummy'&&!FT.ProjectionFX.aboveSprint(FT.ProjectionFX.visualSpeed(f))){while(echoes.length){const e=echoes.shift();if(pool.length<5)pool.push(e.cv);}a.echoLast=null;return;}
      const woodBurst=f.char==='dummy'&&(f.woodFlow>0||speed>profile.dash.speed*.98);
      const clarity=f.char==='dummy'?FT.ProjectionFX.combatClarity(f):0;
      const cap=woodBurst?Math.max(1,Math.round((this.settings.intense?5:3)*(1-.8*clarity))):(this.settings.intense?4:2), duration=woodBurst?Math.round((this.settings.intense?24:16)*(1-.6*clarity)):(this.settings.intense?19:12);
      while(echoes.length&&(clock-echoes[0].born>duration||echoes.length>cap))pool.push(echoes.shift().cv);
      while(pool.length>5)pool.pop();
      const need=woodBurst?profile.dash.speed*.62:threshold;
      if(!eligible||speed<need||!info?.sprite||!g.document||opt.yoFixed||clarity>.94||opt.framePressure&&clock%3!==0)return;
      const last=a.echoLast;if(last&&clock-last.clock<(woodBurst?Math.max(2,4.2-speed*.10):3.5))return;
      if(last&&Math.hypot(f.x-last.x,f.y-last.y)<27)return;
      const src=info.sprite, cv=echoes.length>=cap?echoes.shift().cv:pool.pop()||g.document.createElement('canvas');
      if(cv.width!==src.cv.width)cv.width=src.cv.width;if(cv.height!==src.cv.height)cv.height=src.cv.height;
      const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,cv.width,cv.height);c.drawImage(src.cv,0,0);
      // An ordinary trail is an immutable, full-colour snapshot of the rendered
      // fighter: same limbs, facing, uniform, hair and secondary motion. Only
      // opacity changes with age; do not recolour or re-pose the saved pixels.
      echoes.push({cv,x:src.x,y:src.y,w:src.w,h:src.h,face:src.face,born:clock,room:f.room,root:[f.x,f.y],duration});
      a.echoLast={x:f.x,y:f.y,clock};
    }
    drawSpeedEchoes(ctx,fighters,visible,view){
      for(const f of fighters){const a0=this.anims.get(f.id);
        for(const e of a0?.strikeEchoes||[]){if(e.room!==f.room||!visible(e.room,...e.root))continue;const k=clamp(1-(a0.echoClock-e.born)/11,0,1);if(k<=0)continue;
          ctx.save();ctx.imageSmoothingEnabled=false;
          const drift=-e.face*(3+16*(1-k)),put=()=>{if(e.face>0)ctx.drawImage(e.cv,e.x+drift,e.y,e.w,e.h);else{ctx.translate(e.x+drift,0);ctx.scale(-1,1);ctx.drawImage(e.cv,0,e.y,e.w,e.h);}};   /* ghosts trail backwards as they age */
          ctx.globalAlpha=.62*k;put();ctx.restore();ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.3*k;put();ctx.restore();}
      }
      for(const f of fighters){const a=this.anims.get(f.id);if(!a?.echoes||f.char==='dummy'&&!FT.ProjectionFX.aboveSprint(FT.ProjectionFX.visualSpeed(f)))continue;
        for(const e of a.echoes){if(e.room!==f.room||!visible(e.room,...e.root))continue;
          if(Math.hypot(f.x-e.root[0],f.y-e.root[1])<23)continue;
          if(e.root[0]<view.x-90||e.root[0]>view.x+view.w+90)continue;
          const k=clamp(1-(a.echoClock-e.born)/e.duration,0,1);if(k<=0)continue;
          ctx.save();ctx.globalAlpha=(this.settings.intense?.64:.40)*k*k*(f.char==='dummy'?(1-.94*FT.ProjectionFX.combatClarity(f)):1);ctx.imageSmoothingEnabled=false;
          if(e.face>0)ctx.drawImage(e.cv,e.x,e.y,e.w,e.h);else{ctx.translate(e.x,0);ctx.scale(-1,1);ctx.drawImage(e.cv,0,e.y,e.w,e.h);}ctx.restore();
        }
      }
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
      const coreLife=lvl===0?5:[0,6,8,9][tier];
      this.fx.push({...base,kind:'hitCore',dir,angle,tier,r:lvl===0?9:(rich?[0,14,22,32]:[0,12,17,23])[tier],col:hue,life:coreLife,max:coreLife,fresh:true});
      for(let i=0;i<count;i++){
        const ray=angle+(i%4===0?Math.PI:0)+(i%4===0?.8:2.4)*(Math.random()-.5);
        const v=(2.4+tier*1.8)*(.55+Math.random()*.7);
        const life=8+tier*2+Math.random()*5;
        this.fx.push({...base,kind:i%3===0?'hitChip':'hitRay',vx:Math.cos(ray)*v+Math.cos(angle)*tier*1.2,vy:Math.sin(ray)*v+Math.sin(angle)*tier*1.2,g:i%3===0?.23:.05,life,max:life,col:i%4===0?'#fffaf0':i%4===1?'#a7b5ee':i%4===2?'#d5b4ec':hue,r:i%3===0?1.4+tier*.38:1+tier*.32,rot:ray});
      }
      if(lvl!==0&&tier>=2&&(rich||special)){const life=12+tier;this.fx.push({...base,kind:'hitWave',dir,angle,r:18+tier*7,col:hue,life,max:life,fresh:true});}
      if(lvl!==0&&tier===3&&rich){const life=7;this.fx.push({...base,kind:'impactProngs',angle,r:30,col:'#fff4d9',life,max:life,fresh:true});}
      if(this.fx.length>260)this.fx.splice(0,this.fx.length-260);
    }
    shake(a) { this.cam.shake = Math.max(this.cam.shake, a * vfxK(this, "shake") * this.settings.shake); }
    burst(x, y, room, n, col, sp, kind) {
      n = vfxN(this, n); sp *= vfxK(this, "speed");
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = sp * (0.4 + Math.random());
        this.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === "spark" ? 0 : 1.5), life: 18 + Math.random() * 14, max: 30, col, kind, room, rot: Math.random() * 6, g: kind === "spark" ? 0 : 0.25 });
      }
      if (this.fx.length > 260) this.fx.splice(0, this.fx.length - 260);
    }
    dust(x, y, room, n) { n = vfxN(this, n); for (let i = 0; i < n; i++) this.fx.push({ x: x + (Math.random() - 0.5) * 20, y: y - 2, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.2, life: 22, max: 22, col: "rgba(230,220,200,.8)", kind: "dust", room, r: 4 + Math.random() * 4, g: -0.02 }); }
    ring(x, y, room, r, col) { this.fx.push({ x, y, life: 12, max: 12, col, kind: "ring", room, r: r * vfxK(this, "size") }); }
    pop(s, x, y, room, col, scale = 1) { scale *= vfxK(this, "text"); if (!(scale > 0)) return; this.pops.push({ s, x, y, room, col, life: 50, max: 50, scale }); if (this.pops.length > 12) this.pops.shift(); }
    // ---------------------------------------------------------------- camera
    updateCamera(world, focus, dt) {
      const cam = this.cam;
      let fx = 0, fy = -200, room = cam.room;
      if (focus) { const visual=FT.YOmotion?.render(focus)||focus;fx = focus.rx ?? visual.x; fy = focus.ry ?? visual.y; room = focus.room >= 0 ? focus.room : cam.room; }
      const R = C.areas[room] || C.areas[0];
      const targetStride=FT.ProjectionFX.strideTarget(focus);
      const cameraV=focus?.woodCaptureVisual?.vx??focus?.vx??0,cameraY=focus?.woodCaptureVisual?.vy??focus?.vy??0;
      const speed=focus?.woodCaptureVisual?Math.hypot(cameraV,cameraY):FT.ProjectionFX.visualSpeed(focus),active=FT.ProjectionFX.aboveSprint(speed)&&this.settings.supernatural!==false,direction=speed>1?cameraV/speed:0;
      // Keep a full-stride reserve throughout the rhythm, not just when the
      // new marker appears. Reserve the following speed step before impact.
      // This prevents the repeated zoom-out / snap-back sawtooth at each beat.
      const chain=!!focus?.woodChain&&speed>5.5,heading=Math.sign(cameraV),actualSpan=targetStride?Math.abs(targetStride.x-fx):0;
      if(chain&&cam.strideHeading&&heading&&heading!==cam.strideHeading)cam.reverseEase=.65;
      cam.strideHeading=chain?heading:0;cam.reverseEase=Math.max(0,(cam.reverseEase||0)-dt);
      const nextSpeed=chain?FT.ProjectionFX.barrierStep(Math.abs(cameraV),FT.MomentumRecursion.peak).next:0;
      const reserve=chain?Math.max(actualSpan,(FT.MomentumRecursion.peak-1)*nextSpeed):0;
      const reverseMode=!!cam.reverseEase,previousAnchor=cam.strideAnchor;
      cam.reverseBlend=FT.ProjectionFX.follow(cam.reverseBlend||0,reverseMode?1:0,dt,.17,.33);
      const opponent=focus?.yoMate&&world.fighter(focus.yoMate),runner=focus?.char==='dummy'?focus:opponent?.char==='dummy'?opponent:null;
      const separation=opponent?Math.hypot(opponent.x-fx,opponent.y-fy):Infinity;
      const crowded=opponent&&world.fighters.some(f=>f!==focus&&f!==opponent&&f.room===room&&f.hp>0&&Math.min(Math.hypot(f.x-fx,f.y-fy),Math.hypot(f.x-opponent.x,f.y-opponent.y))<260);
      const shared=runner&&opponent?.room===room&&!crowded&&!focus.frozen&&!opponent.frozen&&this.settings.supernatural!==false&&separation<460?clamp((.80-(runner.yoRate??1))/.42,0,1):0;
      cam.sharedCombat=FT.ProjectionFX.follow(cam.sharedCombat||0,shared,dt,.13,.30);
      const oldW=this.vw,oldH=this.vh,oldCenter=cam.init&&oldW>0?cam.x+oldW/2:null;
      if(this.cv){const vp=this.vpRect(),base=Math.max(vp.w/1400,vp.h/VIEW_H*(this.vpN>1?.8:1));
        const nativeW=vp.w/base,want=Math.min(3.2,Math.max(1,(reserve*(1+cam.reverseBlend)+220)/nativeW));
        const minimum=Math.min(3.2,Math.max(1,(actualSpan+164)/nativeW));
        cam.strideZoom=cam.init?FT.ProjectionFX.follow(cam.strideZoom||1,want,dt,.13,.55):want;
        const normalZoom=Math.max(cam.strideZoom,minimum);
        if(shared>0&&Number.isFinite(separation))cam.combatZoom=Math.max(.58,(Math.abs(opponent.x-fx)+290)/nativeW,(Math.abs(opponent.y-fy)+240)/(vp.h/base));
        const combatZoom=cam.combatZoom??normalZoom;
        const zoom=focus?.woodCaptureVisual&&cam.sharedCombat<.08&&oldW>0&&cam.init&&room===cam.room?oldW/nativeW:(cam.sharedCombat>.001?lerp(normalZoom,Math.min(normalZoom,combatZoom),cam.sharedCombat):normalZoom);this.scale=base/zoom;this.vw=vp.w/this.scale;this.vh=vp.h/this.scale;
        // Anchor zoom on the runner's existing screen position instead of the
        // left edge; resizing the view must not shove the runner sideways.
        if(cam.init&&oldW>0&&oldH>0&&room===cam.room){
          const anchor=clamp((fx-cam.x)/oldW,0,1),anchorY=clamp((fy-cam.y)/oldH,0,1);
          cam.x-=anchor*(this.vw-oldW);cam.y-=anchorY*(this.vh-oldH);
        }
      }
      const vw = this.vw, vh = this.vh;
      const framing=active?FT.ProjectionFX.overdriveLevel(speed,12,42):0;
      cam.bowFrame=active?FT.ProjectionFX.follow(cam.bowFrame||0,framing,dt,.30,.25):0;
      const ordinary=focus?clamp((focus.vx||0)*(focus.yoRate??1)*10,-90,90)+(focus.face||0)*12:0;
      // Steady look-ahead for the entire cadence; do not follow the marker's
      // remaining distance, which resets on each successful input.
      const cadenceLook=chain?heading*Math.min(vw*.37,reserve*.5)*(1-cam.reverseBlend):0;
      const baseLook=chain?cadenceLook:ordinary*(1-cam.bowFrame)-direction*vw*.18*cam.bowFrame;
      const mate=opponent,combat=shared;
      cam.yoBlend=FT.ProjectionFX.follow(cam.yoBlend||0,combat,dt,.10,.22);
      const combatLook=mate?clamp((mate.x-fx)*.48,-vw*.2,vw*.2):0;
      const desired=lerp(baseLook,combatLook,cam.yoBlend);
      cam.look=cam.init?(cam.look||0)+(desired-(cam.look||0))*(1-Math.exp(-dt*9)):desired;
      const look=cam.look, foe=focus?.state==="attack" && world.fighter(focus.confirmId);
      if(foe && foe.room===room)fy+=clamp((foe.y-fy)*.32,-45,45);
      fy+=clamp((focus?.vy||0)*2.8,-32,26);
      if(mate&&mate.room===room)fy=lerp(fy,(fy+mate.y)*.5,cam.yoBlend);
      const followK=1-Math.exp(-dt*(15+9*cam.bowFrame));
      const tracking=clamp(cameraV*(focus?.yoRate??1)*dt*60*(1-followK)/Math.max(.001,followK),-vw*.28,vw*.28)*(chain?1:cam.bowFrame)*(1-(cam.yoBlend||0)*.8);
      let tx = fx - vw / 2 + look + tracking + (this.bias ? this.bias.x : 0), ty = fy - vh * 0.6 + (this.bias ? this.bias.y : 0);
      if(targetStride&&targetStride.ticks>0&&cam.sharedCombat<.08){
        // Keep the real timing point visible where the viewport allows, without
        // moving the cue toward the camera or changing the world distance.
        const lo=Math.min(fx,targetStride.x)-vw*.10,hi=Math.max(fx,targetStride.x)+vw*.10;
        // The follow target includes velocity compensation, so clamping it
        // here would cancel that compensation. Clamp the actual camera below.
        if(hi-lo>vw)tx=focus.vx>0?fx-vw*.12:fx-vw*.88;
      }
      const pad = 40;
      // The continuous exterior follows the player without sector-edge clamps.
      if(!world.opt.track)tx = R.x1-R.x0+pad*2<=vw ? (R.x0+R.x1-vw)/2 : clamp(tx,R.x0-pad,R.x1+pad-vw);
      const bottom = R.y1 + (R.layer?110:34), top = R.outdoor ? R.y0 : R.y0 - (R.layer ? 70 : 30);
      if (R.layer === 2 && bottom - top <= vh) ty = (top + bottom - vh) / 2; else if (bottom - top <= vh) ty = bottom - vh; else ty = clamp(ty, top, bottom - vh);
      if (!cam.init) { cam.x = tx; cam.y = ty; cam.init = true; }
      const changed = room !== cam.room;
      // Rebase only this viewport; do not pan through unrelated world islands.
      if(changed){const link=(C.backgroundDoors||[]).find(d=>(d.a.room===cam.room&&d.b.room===room)||(d.b.room===cam.room&&d.a.room===room));if(link){const a=link.a.room===cam.room?link.a:link.b,z=a===link.a?link.b:link.a;cam.x+=z.x-a.x;cam.y+=z.y-a.y;this.beginDepth(world,link,a,z);}
        // Walking between two interiors on one layer: pan across the shared doorway slowly instead of the usual quick re-frame.
        const vt=!link&&focus?.bgTransit;
        // Crawl-through grate: same depth presentation, aperture is the grate opening in the room just left.
        if(vt?.vent&&world.tick-vt.tick<=2){cam.x+=vt.dx;cam.y+=vt.dy;this.beginDepth(world,{id:-1},{room:vt.from,x:0,y:0},{room:vt.to,x:vt.dx,y:vt.dy},vt.rect);}
        else cam.soft=!link&&!!R.layer&&!!C.rooms[cam.room]?.layer;}
      cam.room = room;
      if (changed) cam.blend = cam.soft ? 2.6 : 1;
      const k = 1 - Math.exp(-dt * (cam.blend > 0 ? (cam.soft ? 5 : 12) : 15+9*cam.bowFrame));
      cam.blend = Math.max(0, (cam.blend || 0) - dt * 3);
      cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
      if(targetStride&&cam.sharedCombat<.08&&cam.yoBlend<.08&&!cam.reverseEase){const lo=Math.min(fx,targetStride.x)-82,hi=Math.max(fx,targetStride.x)+82;
        if(hi-lo<=vw){cam.x=clamp(cam.x,hi-vw,lo);if(!world.opt.track&&R.x1-R.x0+pad*2>vw)cam.x=clamp(cam.x,R.x0-pad,R.x1+pad-vw);}}

      // A reversed cadence has a centered, bidirectional reserve. Anchor the
      // runner while its new cue moves into view, rather than snapping the
      // whole camera from one side of the runner to the other.
      if(chain&&reverseMode&&cam.sharedCombat<.08&&Number.isFinite(previousAnchor)&&!changed){
        const desiredAnchor=.5-(cam.yoBlend||0)*combatLook/vw;
        const anchor=lerp(previousAnchor,desiredAnchor,1-Math.exp(-dt*6));
        cam.x=fx-clamp(anchor,.08,.92)*vw;
        if(!world.opt.track&&R.x1-R.x0+pad*2>vw)cam.x=clamp(cam.x,R.x0-pad,R.x1+pad-vw);
      }
      if(mate&&cam.sharedCombat>.1&&mate.room===room){const lo=Math.min(fx,mate.x)-75,hi=Math.max(fx,mate.x)+75;if(hi-lo<=vw)cam.x=clamp(cam.x,hi-vw,lo);}
      // The zero-motion capture tick must not pull the camera backward.
      if(focus?.woodCaptureVisual&&chain&&!reverseMode&&!changed&&cam.sharedCombat<.08&&oldCenter!==null){
        cam.x=oldCenter-vw/2;
        if(!world.opt.track&&R.x1-R.x0+pad*2>vw)cam.x=clamp(cam.x,R.x0-pad,R.x1+pad-vw);
      }
      cam.strideAnchor=chain?clamp((fx-cam.x)/vw,0,1):null;
      cam.shake *= Math.pow(0.0015, dt); if (cam.shake < 0.2) cam.shake = 0;
      // Independent smooth low-frequency pressure wobble, no per-frame random speed jitter.
      const combatQuiet=FT.ProjectionFX.combatOptics(focus);
      const target=FT.ProjectionFX.overdriveLevel(speed,10,24)*combatQuiet;
      cam.projection=active?FT.ProjectionFX.follow(changed?0:cam.projection||0,target,dt,.30,.10):0;
      cam.fracture=active?FT.ProjectionFX.follow(changed?0:cam.fracture||0,Math.max(FT.ProjectionFX.overdriveLevel(speed,20,36)*.72,FT.ProjectionFX.overdriveLevel(speed,36,56))*combatQuiet,dt,.24,.10):0;
      cam.spectral=active?FT.ProjectionFX.follow(changed?0:cam.spectral||0,FT.ProjectionFX.overdriveLevel(speed,12,22)*combatQuiet,dt,.34,.10):0;
      if(speed>1){cam.projectionAngle=Math.atan2(cameraY,cameraV);}
      cam.pressureClock=(cam.pressureClock||0)+dt*(9+speed*.65);
      const pressure=cam.projection*cam.projection*.20*(Number(this.settings.shake)||0);
      cam.swayClock=(cam.swayClock||0)+dt*5;
      cam.sx = cam.shake ? (Math.random() - 0.5) * cam.shake : 0;
      cam.sy = (cam.shake ? (Math.random() - 0.5) * cam.shake : 0) + (pressure ? pressure*Math.sin(cam.swayClock) : 0);
    }
    // ---------------------------------------------------------------- frame
    frame(world, focus, dt, opt = {}) {
      return this.framePixel(world, focus, dt, opt);
    }
    // ---------------------------------------------------------------- Campus Reforged pixel pipeline
    // Camera snaps to native texels. The world camera dimensions still use world units.
    // Draw the pixel layer with nearest-neighbor sampling and paint text directly at device resolution.
    /* Depth traversal presentation. A doorway is a pure depth step (dx = 0), so the camera
       keeps the doorway fixed on screen while the room behind it opens up: the previous room
       is held as a receding backdrop outside an aperture that grows from the physical door
       opening to the whole viewport. Nothing fades to black and nothing is repositioned. */
    beginDepth(world,link,a,z,rect){
      const old=this.lr;if(!old||!old.width)return;
      const snap=this.depthSnap??=g.document.createElement('canvas');
      if(snap.width!==old.width)snap.width=old.width;if(snap.height!==old.height)snap.height=old.height;
      const sc=snap.getContext('2d');sc.setTransform(1,0,0,1,0,0);sc.globalCompositeOperation='copy';sc.drawImage(old,0,0);
      const leaf=FT.campus.backgroundDoorLeaves.find(l=>l.id===link.id&&l.room===a.room);
      this.cam.depth={t0:world.tick,dx:z.x-a.x,dy:z.y-a.y,ovx:this.vxp,ovy:this.vyp,leaf:rect||(leaf?{x0:leaf.x0,x1:leaf.x1,y0:leaf.y0,y1:leaf.y1}:{x0:a.x-38,x1:a.x+38,y0:a.y-124,y1:a.y})};
    }
    // Draws the receding previous room over the freshly rebased scene (low-res, art-pixel space).
    drawDepth(ctx,world,vxp,vyp,Wl,Hl,d){
      const q=this.cam.depth;if(!q)return;
      const age=world.tick-q.t0,DUR=FT.DEPTH_TICKS;
      if(age>=DUR||age<0||!this.depthSnap){this.cam.depth=null;return;}
      const u=age/DUR,e=1-Math.pow(1-u,3),PXu=FT.PixKit.PX,snap=this.depthSnap;
      // The live camera expressed in the previous room's coordinates registers the held backdrop with the world.
      const ox=(q.ovx-(vxp-q.dx/PXu))*d,oy=(q.ovy-(vyp-q.dy/PXu))*d,L=q.leaf;
      const ax0=(L.x0/PXu-q.ovx)*d,ax1=(L.x1/PXu-q.ovx)*d,ay0=(L.y0/PXu-q.ovy)*d,ay1=(L.y1/PXu-q.ovy)*d;
      const bx0=-ox-4,by0=-oy-4,bx1=Wl-ox+4,by1=Hl-oy+4;
      const x0=ax0+(bx0-ax0)*e,x1=ax1+(bx1-ax1)*e,y0=ay0+(by0-ay0)*e,y1=ay1+(by1-ay1)*e;
      ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      ctx.beginPath();ctx.rect(0,0,Wl,Hl);ctx.rect(x0+ox,y0+oy,x1-x0,y1-y0);ctx.clip('evenodd');
      ctx.drawImage(snap,Math.round(ox),Math.round(oy));
      ctx.fillStyle='rgba(10,18,20,'+(.42*(1-e)).toFixed(3)+')';ctx.fillRect(0,0,Wl,Hl);
      ctx.restore();
    }
    // Stepping through an aperture: slightly smaller, raised toward the back wall and dimmer while in depth.
    depthPresence(world,f){
      let k=0;const q=f.bgRequest,t=f.bgTransit;
      if(q&&f.state==='stand'){const n=world.tick-q.tick;k=n<=FT.DEPTH_REACH?0:Math.min(1,(n-FT.DEPTH_REACH)/(q.until-q.tick-FT.DEPTH_REACH));}
      else if(t?.depth){const n=world.tick-t.tick;if(n>=0&&n<FT.DEPTH_TICKS)k=1-n/FT.DEPTH_TICKS;}
      if(k<=0)return null;const e=k*k*(3-2*k);
      return {s:1-.12*e,rise:7*e,a:1-.22*e};
    }
    lowres(w, h) {
      if (!this.lr) { this.lr = document.createElement("canvas"); this.lrx = this.lr.getContext("2d"); }
      if(this.lr.width!==w)this.lr.width=w;if(this.lr.height!==h)this.lr.height=h;
      this.lrx.imageSmoothingEnabled = false; return this.lrx;
    }
    drawCushion(ctx,c){
      const art=FT.CushionArt,flat=!c.carrier&&!c.fall&&(!!c.target||!!c.prop||c.lift>=0||!!c.surface||c.resting===true);
      const key=flat?'flat':'inflated',rows=art[key];
      // Two immutable native-resolution sprites; no per-frame pixel loop or gradients.
      const cache=this.cushionSprites??={};let sprite=cache[key];
      if(!sprite){sprite=cache[key]=document.createElement('canvas');sprite.width=rows[0].length;sprite.height=rows.length;const p=sprite.getContext('2d');for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){const ink=art.palette[rows[y][x]];if(ink){p.fillStyle=ink;p.fillRect(x,y,1,1);}}}
      ctx.save();ctx.translate(Math.round(c.x*2)/2,Math.round(c.y*2)/2);ctx.rotate(c.ang||0);ctx.imageSmoothingEnabled=false;
      ctx.drawImage(sprite,-sprite.width*.75,-sprite.height*.75,sprite.width*1.5,sprite.height*1.5);
      if(c.queued){ctx.fillStyle='#fff0b1';ctx.fillRect(-1,-1,2,2);}
      if(c.note&&!c.note.recall)FT.Janny.paper(ctx,1,-5,7,c.note.slot);ctx.restore();
    }
    drawPropPx(ctx, p) {
      if(p.kind==="cushionBody")return; // native cushion sprite follows this recall body
      if(p.kind==="slime"){if(!FT.NonCannon?.drawsSlime?.(p))FT.Slime?.draw2d(ctx,p,FT.NonCannon?.slimeState?.(p),FT.Game?.world?.tick||0);return;}
      if(p.kind==="stickyNote"){ctx.save();ctx.translate(p.x,p.y-p.h/2);const ang=p.ang||0;
        ctx.rotate(ang);ctx.scale(.8+.2*Math.abs(Math.cos(ang*2)),1);FT.Janny.paper(ctx,-4,-4,8,Number(p.variant)||0);ctx.restore();return;}
      if(p.kind==="led"&&(p.frozen||p.ledFuse>0)){
        const x=p.x,y=p.y-p.h/2,r=p.ledFuse>0?9:7;
        ctx.save();ctx.strokeStyle="#493439";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.closePath();ctx.stroke();ctx.strokeStyle="#ffe4a2";ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
      }
      const spr = FT.PixCampus.propSprite(p);
      if (!spr) { E().prop(ctx, p); } else {
      const PX = FT.PixKit.PX, texel=FT.PixKit.TEXEL, w = (spr.w + spr.pad * 2) * PX, h = (spr.h + spr.pad * 2) * PX;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(p.x / texel) * texel, Math.round((p.y - p.h / 2) / texel) * texel);
      const q = Math.round((p.ang || 0) / (Math.PI / 2)) * (Math.PI / 2);
      ctx.rotate(Math.abs((p.ang || 0) - q) < 0.03 ? q : p.ang);
      if (p.flip) ctx.scale(-1, 1);
      ctx.drawImage(spr.cv, -w / 2, -h / 2, w, h); ctx.restore();
      }
      if(p.note&&!p.note.recall){
        ctx.save();ctx.translate(p.x,p.y-p.h/2);ctx.rotate(p.ang||0);
        FT.Janny.paper(ctx,-4,-4,8,p.note.slot);ctx.restore();
      }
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
    drawTrack(ctx,view,W,H){
      const sx=W/view.w,sy=H/view.h, Y=y=>Math.round((y-view.y)*sy), X=x=>Math.round((x-view.x)*sx);
      const band=(y,h,col)=>{ctx.fillStyle=col;ctx.fillRect(0,Y(y),W,Math.max(1,Math.round(h*sy)));};
      // Quiet, world-aligned athletics ground with repeating distance markers.
      band(-88,88,"#a75b4b");band(-88,3,"#eddfc5");band(-60,2,"#e9d2bb");band(-30,2,"#e9d2bb");band(-4,4,"#f5e7cb");band(0,view.h+100,"#533c37");band(0,9,"#774b42");band(9,3,"#382e2a");
      const origin=FT.campus.trackStart,spacing=240;
      for(let i=Math.floor((view.x-origin)/spacing);i<=Math.ceil((view.x+view.w-origin)/spacing);i++){
        const x=X(origin+i*spacing);ctx.fillStyle="#eed9b9";ctx.fillRect(x,Y(-86),Math.max(1,Math.round(3*sx)),Math.round(84*sy));
        ctx.fillStyle="#633a35";ctx.fillRect(x+4,Y(-23),Math.round(44*sx),Math.round(17*sy));ctx.font=`bold ${Math.max(8,Math.round(11*sy))}px monospace`;ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillStyle="#f4dfc4";ctx.fillText(String(i*240),x+6,Y(-14));
      }
    }
    withArt(ctx, fn) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); fn(new FT.PixKit.Pen(ctx, this.vxp, this.vyp)); ctx.restore(); }
    drawStoppedDoorLeaf(pen, door, state) {
      const PC=FT.PixCampus,{DENSITY:d}=FT.PixKit;
      const x=PC.X(door.x0), y=PC.X(door.y0), w=PC.X(door.x1)-x, h=PC.X(door.y1)-y;
      if(w<=0||h<=0)return;
      const grade=this.settings.supernatural!==false;
      const key=[w,h,door.school,state.state,state.hp,state.dir,state.glass,state.open,grade,door.rules?.hp??"",door.rules?.locked?1:0].join(':');
      const cache=this.stoppedDoorArt??=new Map();let sprite=cache.get(key);
      if(!sprite){
        const raw=g.document.createElement('canvas');raw.width=w*d;raw.height=h*d;
        PC.drawDoor(new FT.PixKit.Pen(raw.getContext('2d'),x,y),door,state,true);
        sprite=g.document.createElement('canvas');sprite.width=raw.width;sprite.height=raw.height;
        const c=sprite.getContext('2d');c.imageSmoothingEnabled=false;
        if(grade){c.filter=FT.Supernatural.doorColorGrade;c.drawImage(raw,0,0);c.filter='none';}
        else {c.drawImage(raw,0,0);c.globalCompositeOperation='source-atop';c.fillStyle='rgba(158,177,221,.65)';c.fillRect(0,0,sprite.width,sprite.height);c.globalCompositeOperation='source-over';}
        if(cache.size>=32)cache.delete(cache.keys().next().value);cache.set(key,sprite);
      }
      pen.c.drawImage(sprite,Math.round((x-pen.ox)*d),Math.round((y-pen.oy)*d));
    }
    framePixel(world, focus, dt, opt = {}) {
      this.t += opt.fxDt??dt;
      let main = this.ctx; const cam = this.cam, PC = FT.PixCampus, {PX,TEXEL,DENSITY:d} = FT.PixKit;
      if(opt.yoFixed){const q=opt.yoFixed,vp=this.vpRect();this.scale=vp.h/q.height;this.vw=vp.w/this.scale;this.vh=vp.h/this.scale;Object.assign(cam,{x:focus.x-this.vw*q.ax,y:focus.y-focus.h*.5-this.vh*q.ay,room:focus.room,init:true,sx:0,sy:0,projection:0,fracture:0,spectral:0});}
      else this.updateCamera(world, focus, opt.fxDt??dt);
      const vp = this.vpRect(), art = this.scale * TEXEL;
      const Wl = Math.ceil(vp.w / art), Hl = Math.ceil(vp.h / art);
      const vxp = Math.round((cam.x + cam.sx) / TEXEL)/d, vyp = Math.round((cam.y + cam.sy) / TEXEL)/d;
      this.vxp = vxp; this.vyp = vyp;
      const view = { x: vxp * PX, y: vyp * PX, w: Wl * TEXEL, h: Hl * TEXEL };
      let ctx = this.lowres(Wl, Hl);
      this.superAnchors?.clear();
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
      const cur = cam.room, curR = C.areas[cur];
      const visRooms = C.rooms.filter(r => r.x1 > view.x && r.x0 < view.x + view.w && r.y1 > view.y && r.y0 < view.y + view.h);
      const outdoorCur = curR.outdoor;
      // 1. parallax backdrop (sky, clouds, town) — visible outdoors and through every real window
      const backdropStop=world.stops.find(s=>s.room===cur&&s.kind==='full'&&s.t>0);
      if(backdropStop){if(this.backdropWorld!==world||this.backdropRoom!==cur||this.backdropStart!==backdropStop.start){this.backdropWorld=world;this.backdropRoom=cur;this.backdropStart=backdropStop.start;this.backdropTime=this.t;}}
      else if(!opt.captureResume){this.backdropWorld=null;this.backdropTime=undefined;}
      const hidden = (x0, y0, x1, y1) => outdoorCur && buildings().some(b => x0 >= b.x0 - 1 && x1 <= b.x1 + 1 && y0 >= C.ROOF_Y + 1 && y1 <= 1);
      const environmentSignature=backdropStop?JSON.stringify([world.doors.map(d=>[d.state,d.hp,d.dir]),world.breaks.map(b=>[b.hp,b.broken]),world.lifts.map(l=>[l.y,l.y!==l.target]),world.spills.map(s=>[s.x0,s.x1,s.y,s.kind]),this.backdropTime]):null;
      const opticalStrength=this.settings.intense&&this.settings.flashes?1:.42;
      const reusedEnvironment=this.settings.supernatural!==false&&backdropStop&&!opt.captureEntry&&!opt.captureResume&&world.tick-backdropStop.start>=FT.ENTRY_TRANSITION_FRAMES?FT.Supernatural?.reuseBackground?.(this.lr,view,curR,this,{world,start:backdropStop.start,signature:environmentSignature},opticalStrength):null;
      // A cache hit is valid only for the identical environment and snapped camera.
      // Boundary captures still redraw the ungraded scene; foreground is never reused.
      if(!reusedEnvironment){
      PC.drawBackdrop(ctx, vxp, vyp, Wl/d, Hl/d, this.settings.supernatural!==false&&(backdropStop||opt.captureResume)?this.backdropTime??this.t:this.t);
      if(C.rooms[cur]?.layer>=1){ctx.fillStyle=C.rooms[cur].layer===2?'#10171a':'#253b3d';ctx.fillRect(0,0,Wl,Hl);}
      // 2. room layers (cached, world aligned)
      if(world.opt.track)this.drawTrack(ctx,view,Wl,Hl);
      for (const r of world.opt.track?[]:visRooms) {
        if (outdoorCur && !r.outdoor) continue;
        const L = PC.bakeRoom(r.id); ctx.drawImage(L.cv, (L.ox-vxp)*d, (L.oy-vyp)*d);
      }
      if (outdoorCur) for (const b of buildings()) if (b.x1 > view.x && b.x0 < view.x + view.w && view.y + view.h > C.ROOF_Y) { const F = PC.bakeFacade(b.facade ?? b.school); ctx.drawImage(F.cv, (F.ox-vxp)*d, (F.oy-vyp)*d); }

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
      // 4. dynamic gameplay objects. Cull only geometry whose conservative
      // painted bounds miss the viewport; collision and simulation are untouched.
      const inY=(y0,y1,pad=0)=>y1+pad>=view.y&&y0-pad<=view.y+view.h;
      this.withArt(ctx, pen => {
        C.lifts.forEach((l, i) => { if (l.x1 > view.x && l.x0 < view.x + view.w && inY(world.lifts[i].y-140,world.lifts[i].y+12,4) && !hidden(l.x0, world.lifts[i].y - 1, l.x1, world.lifts[i].y)) PC.drawLift(pen, l, world.lifts[i].y); });
        C.breakables.forEach(k => { if (k.x1 > view.x && k.x0 < view.x + view.w && inY(k.y0,k.y1,12) && !(hidden(k.x0, k.y0, k.x1, k.y1) && k.kind !== "window")) PC.drawBreakable(pen, k, world.breaks[k.id]); });
        for(const d of C.backgroundDoorLeaves||[])if(d.room===cur&&d.x1>=view.x&&d.x0<=view.x+view.w){
          const st=world.doorState(d);PC.drawDoor(pen,d,st);
          if(FT.Supernatural?.doorStopSignal(world,d,cur,C))this.drawStoppedDoorLeaf(pen,d,st);
        }
        C.doors.forEach(d => {
          if (d.x1 < view.x - 60 || d.x0 > view.x + view.w + 60 || !inY(d.y0-40,d.y1+10) || (hidden(d.x0, d.y0, d.x1, d.y1) && !outsideDoor(d))) return;
          PC.drawDoor(pen, d, world.doors[d.id]);
          if(FT.Supernatural?.doorStopSignal(world,d,cur,C))this.drawStoppedDoorLeaf(pen,d,world.doors[d.id]);
          if (cur === C.areaId(d.a)) PC.drawDoorSign(pen, d, "a"); if (cur === C.areaId(d.b)) PC.drawDoorSign(pen, d, "b");
        });
        for (const l of C.ladders) if (l.x1 > view.x && l.x0 < view.x + view.w && inY(l.y0-45,l.y1+5)) PC.drawLadder(pen, l);
        for (const sw of C.switches) if (sw.x > view.x && sw.x < view.x + view.w && inY(sw.y-95,sw.y+5) && !hidden(sw.x, sw.y - 80, sw.x + 1, sw.y)) PC.drawSwitch(pen, sw, world.lifts[sw.lift].y !== world.lifts[sw.lift].target);
        for (const s of world.spills) if (s.x1>=view.x&&s.x0<=view.x+view.w&&inY(s.y-10,s.y+3)&&!hidden(s.x0, s.y - 5, s.x1, s.y)) PC.drawSpill(pen, s);
      });
      }
      // Still Hour is a cached environment color treatment, below props and fighters.
      // Paint foreground once on a transparent surface, then grade it over the
      // already graded/warped backdrop. Capture clean and treated views only
      // at boundaries (the real simulation remains unchanged).
      const activeFull=backdropStop;
      const fullResume=opt.captureResume&&((this.opticalWorld===world&&this.opticalRoom===cur&&this.opticalStart!==undefined)||world.fighters.some(f=>f.room===cur&&f.timePose?.end>=0&&world.tick-f.timePose.end<FT.RESUME_FRAMES));
      if(!activeFull&&!opt.captureResume){this.opticalWorld=null;this.opticalRoom=null;this.opticalStart=undefined;}
      const optical=this.settings.supernatural!==false&&FT.Supernatural?.background&&(activeFull||fullResume);
      let opticalTarget=null;
      if(optical){
        if(activeFull){this.opticalStart=activeFull.start;this.opticalWorld=world;this.opticalRoom=cur;}
        view.opticalRoom={id:curR.id,x0:curR.x0,x1:curR.x1,y0:curR.y0,y1:curR.y1};
        const strength=this.settings.intense&&this.settings.flashes?1:.42;
        const signature=environmentSignature??JSON.stringify([world.doors.map(d=>[d.state,d.hp,d.dir]),world.breaks.map(b=>[b.hp,b.broken]),world.lifts.map(l=>[l.y,l.y!==l.target]),world.spills.map(s=>[s.x0,s.x1,s.y,s.kind]),this.backdropTime]);
        opticalTarget=reusedEnvironment||FT.Supernatural.background(this.lr,view,curR,this,{world,start:this.opticalStart,tick:world.tick,signature},strength);
        const fg=this.opticalFG??=g.document.createElement('canvas');if(fg.width!==Wl)fg.width=Wl;if(fg.height!==Hl)fg.height=Hl;
        ctx=fg.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.filter='none';ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,Wl,Hl);
      }
      // 5. entities in world space (1/1.5 transform maps world units onto art pixels)
      ctx.setTransform(1/TEXEL,0,0,1/TEXEL,-vxp*d,-vyp*d);
      const visible = (room, x, y) => {
        if (room === cur) return true;
        const r = C.rooms[room]; if (!r) return false;
        if (outdoorCur && r.outdoor) return true;
        return x > curR.x0 - 50 && x < curR.x1 + 50 && y > curR.y0 - 40 && y < curR.y1 + 40;
      };
      if(FT.RoomArt?.dynamic) this.withArt(ctx,pen=>{for(const r of visRooms)if(!outdoorCur&&!r.outdoor)FT.RoomArt.dynamic(pen,r,view,world);});
      // Carried props are drawn once, by their carrier, between the body and the gripping hand.
      for (const p of world.props) if (!(p.carrier && world.fighter(p.carrier)) && visible(p.room, p.x, p.y) && p.x > view.x - 80 && p.x < view.x + view.w + 80) this.drawPropPx(ctx, opt.interp ? Object.assign({}, p, opt.interp(p)) : p);
      for(const c of world.cushions||[])if(!c.carrier&&!c.target&&visible(c.room,c.x,c.y)&&c.x>view.x-30&&c.x<view.x+view.w+30)this.drawCushion(ctx,c);
      this.withArt(ctx, pen => { for (const b of world.banners) if (world.opt.mode === "rivalry" && b.state !== "carried" && visible(b.room, b.x, b.y)) PC.drawBannerFlag(pen, b, this.t, false, this.flagPoints(b,b,opt.fxDt??dt,undefined,!!opt.hairFrozen,this.motionWorld===world?world.tick/60:opt.hairTime)); });
      this.drawNets(ctx,world,visible);
      if(FT.Embodied?.active())FT.Embodied.worldFx(ctx,world,cur);
      let plan=null;
      if(FT.Supernatural){
        // Simulation-synced renderers already age optical events in advanceEffects.
        if(this.motionWorld!==world||this.motionTick!==world.tick)this.ageSuperEvents(world,opt.hairFrozen?0:(opt.fxDt??dt)*60);
        const contacts=new Map();for(const f of world.fighters){const a=this.anims.get(f.id);if(a?.spatialContact>0&&f.grounded&&!f.frozen&&f.state==='stand')contacts.set(f.id,a.spatialContact);}
        plan=FT.Supernatural.collect(world,view,cur,this.superAnchors||new Map(),this.superEvents,this.settings,world.tick/60,!!focus?.frozen,{id:focus?.id,intro:!!opt.yoFixed,contacts,elastic:this.woodElastic});
        if(!opticalTarget&&!opt.hairFrozen&&(plan?.fields?.length||plan?.breaks?.length||plan?.fragments?.length)){
          const source=ctx.canvas,warped=FT.Supernatural.travel(source,plan,view);
          if(warped!==source){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='copy';ctx.imageSmoothingEnabled=false;ctx.drawImage(warped,0,0);ctx.restore();}
        }
      }
      const fighters = world.fighters.filter(f => f.state !== "dead" && visible(f.room, f.x, f.y) && !(opt.hiddenIds && opt.hiddenIds.has(f.id)));
      this.withArt(ctx, pen => { for (const f of fighters) { const gy = f.grounded ? f.y : this.groundBelow(world, f.x, f.y), d = gy - f.y; if (d > 300) continue; const k = 1 - d / 300, x = Math.round(f.x / PX), y = Math.round(gy / PX) - 1, hw = Math.round(9 * (0.6 + 0.4 * k)); pen.r(x - hw, y, hw * 2, 1, `rgba(20,14,26,${0.34 * k})`); pen.r(x - hw + 2, y - 1, hw * 2 - 4, 1, `rgba(20,14,26,${0.2 * k})`); } });
      // Hidden/offscreen actors are not sampled; discard their old pose history so
      // it cannot unexpectedly reappear on returning to a previously visited room.
      if (opt.bgArt) this.withArt(ctx, pen => opt.bgArt(pen, view, this));
      const visibleIds=new Set(fighters.map(f=>f.id));
      if(!opt.hairFrozen)for(const [id,a] of this.anims)if(!visibleIds.has(id)&&a.echoes?.length){while(a.echoes.length){const e=a.echoes.shift();if(a.echoPool.length<4)a.echoPool.push(e.cv);}a.echoLast=null;a.echoRoot=null;}
      this.drawSpeedEchoes(ctx,fighters,visible,view);
      this.drawResidualTrails(ctx,world,(room,x,y)=>visible(room,x,y)&&x>=view.x-150&&x<=view.x+view.w+150&&y>=view.y-150&&y<=view.y+view.h+150);
      // Simulation-clock motion continues for every fighter. Skip expensive
      // raster/cloth solves only for distant, unencumbered remote actors;
      // carried objects, local timing cues and frozen tableaux keep their path.
      const canCull=this.motionWorld===world&&this.motionTick===world.tick&&!opt.hairFrozen&&!opt.captureEntry&&!opt.captureResume;
      const paintFighter=f=>!canCull||opt.localIds?.includes(f.id)||f.carry||f.heldBy||f.banner>=0||f.state==='stopwind'||f.state==='stopcast'||f.state==='taunt'||(f.x>=view.x-350&&f.x<=view.x+view.w+350&&f.y>=view.y-350&&f.y<=view.y+view.h+350);
      for (const f of fighters) if (paintFighter(f) && !(f.state === "carried" && f.heldBy && fighters.some(c => c.id === f.heldBy && c.carry && c.carry.id === f.id))) {
        const dp=this.depthPresence(world,f);
        if(dp){ctx.save();ctx.translate(f.x,f.y-dp.rise);ctx.scale(dp.s,dp.s);ctx.translate(-f.x,-f.y);ctx.globalAlpha=dp.a;this.fighter(ctx, world, f, dt, opt);ctx.restore();}
        else this.fighter(ctx, world, f, dt, opt);
      }
      if (FT.RoomArt) this.withArt(ctx, pen => { for (const r of visRooms) if(!outdoorCur || r.outdoor) FT.RoomArt.foreground(pen,r,view,world); });
      if (opt.fgArt) this.withArt(ctx, pen => opt.fgArt(pen, view, this));
      // A cushion stuck to a fighter must remain visible on top of their body.
      for(const c of world.cushions||[])if(!c.carrier&&c.target&&visible(c.room,c.x,c.y)&&c.x>view.x-30&&c.x<view.x+view.w+30)this.drawCushion(ctx,c);
      // Combat effects are composed at display resolution after pixel art is upscaled.

      if (!outdoorCur) { ctx.fillStyle = "rgba(18,15,24,.88)"; for (const r of visRooms) if (r.id !== cur && C.areaId(r.id) !== cur) ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0); }
      this.drawStops(ctx, world, view, visRooms, visible, opt);
      this.drawStoredForce(ctx, world, visible);
      // The old emergency pose cut-in created a boxed duplicate of Canary.
      // Keep the authored pose only in world space so Golden Hour remains a
      // room-filling background phenomenon instead of a UI insert.
      if(opticalTarget){
        FT.Supernatural.gradeForeground(opticalTarget,this.opticalFG);
        // The ungraded scene is needed for shutter entry and the exit still.
        if(opt.captureEntry||opt.captureResume||!activeFull||world.tick-activeFull.start<FT.ENTRY_TRANSITION_FRAMES){const raw=this.lrx;raw.setTransform(1,0,0,1,0,0);raw.globalAlpha=1;raw.globalCompositeOperation='source-over';raw.filter='none';raw.drawImage(this.opticalFG,0,0);}
      }
      if(!opticalTarget&&this.cam.depth)this.drawDepth(ctx,world,vxp,vyp,Wl,Hl,d);
      // 6. upscale to the screen
      main.setTransform(1, 0, 0, 1, 0, 0);
      main.save(); main.beginPath(); main.rect(vp.x, vp.y, vp.w, vp.h); main.clip();
      main.imageSmoothingEnabled=false;
      // Pixel art is sampled nearest-neighbor; effects use the display's continuous
      // vector coordinates. Ordinary frames draw directly to the viewport. Only a
      // supernatural lens or freeze capture needs a combined offscreen scene.
      let scene=this.lr,sceneArt=art;
      // Travel optics have already been composited below the character layer.
      // Only unrelated lenses / time effects may touch the completed scene.
      // Capture the mature negative for the final latch, not an onset ring frozen forever.
      // The shell animates the entrance using the unfiltered boundary scene.
      if(opt.captureEntry&&plan?.time)plan={effects:[],time:{...plan.time,age:.6,amount:1,progress:1}};
      this.superPlan=plan;
      const fxVisible=(room,x,y)=>visible(room,x,y)&&x>view.x-160&&x<view.x+view.w+160&&y>view.y-160&&y<view.y+view.h+160;
      const hasFx=this.fx.length>0;
      const shownFx=hasFx&&this.fx.some(p=>p.life>0&&fxVisible(p.room,p.x,p.y));
      const paintFx=c=>{c.save();if(!outdoorCur){c.beginPath();c.rect(curR.x0,curR.y0-40,curR.x1-curR.x0,curR.y1-curR.y0+80);c.clip();}this.drawFx(c,world,opt.fxDt??dt,fxVisible,!!opt.hairFrozen);c.restore();};
      const combine=shownFx&&(opt.captureEntry||opt.captureResume);
      if(combine){
        const fxScene=this.fxScene??=g.document.createElement('canvas');
        const fw=Math.max(1,Math.min(1920,Math.ceil(Wl*art))),fh=Math.max(1,Math.round(fw*Hl/Wl));
        if(fxScene.width!==fw)fxScene.width=fw;if(fxScene.height!==fh)fxScene.height=fh;
        const fc=fxScene.getContext('2d'),fxScale=fw/view.w,fyScale=fh/view.h;
        fc.setTransform(1,0,0,1,0,0);fc.globalAlpha=1;fc.globalCompositeOperation='source-over';fc.imageSmoothingEnabled=false;
        if(opticalTarget)fc.clearRect(0,0,fw,fh);else fc.drawImage(this.lr,0,0,fw,fh);
        fc.setTransform(fxScale,0,0,fyScale,-view.x*fxScale,-view.y*fyScale);
        paintFx(fc);
        if(opticalTarget){
          const combined=this.opticalCombined??=g.document.createElement('canvas');if(combined.width!==fw)combined.width=fw;if(combined.height!==fh)combined.height=fh;
          const cc=combined.getContext('2d');cc.setTransform(1,0,0,1,0,0);cc.globalAlpha=1;cc.globalCompositeOperation='copy';cc.imageSmoothingEnabled=false;cc.drawImage(opticalTarget,0,0,fw,fh);cc.globalCompositeOperation='source-over';FT.Supernatural.gradeForeground(combined,fxScene);opticalTarget=combined;
          fc.setTransform(1,0,0,1,0,0);fc.globalCompositeOperation='destination-over';fc.drawImage(this.lr,0,0,fw,fh);fc.globalCompositeOperation='source-over';
        }
        scene=fxScene;sceneArt=Wl*art/fw;
      }
      const boundaryScene=scene;
      const directBubble=plan?.time&&opticalTarget&&!plan.effects.length&&(plan.time.progress??plan.time.amount)<1;
      if(directBubble)FT.Supernatural.drawBubble(main,scene,opticalTarget,view,{...plan.time,progress:plan.time.progress??plan.time.amount,dx:vp.x,dy:vp.y,w:Wl*art,h:Hl*art});
      else if(plan?.time&&opticalTarget){scene=(plan.time.progress??plan.time.amount)>=1?opticalTarget:FT.Supernatural.transitionTarget(scene,opticalTarget,view,plan.time);if(plan.effects.length)scene=FT.Supernatural.apply(scene,{effects:plan.effects,time:null},view,this.settings.supernaturalGPU===true);}
      else if(plan?.effects.length)scene=FT.Supernatural.apply(scene,{effects:plan.effects,time:null},view,this.settings.supernaturalGPU===true);
      if(!directBubble)main.drawImage(scene,vp.x,vp.y,Wl*art,Hl*art);
      if(hasFx&&!combine){
        if(shownFx){main.setTransform(this.scale,0,0,this.scale,vp.x-view.x*this.scale,vp.y-view.y*this.scale);paintFx(main);main.setTransform(1,0,0,1,0,0);}
        else this.drawFx(main,world,opt.fxDt??dt,()=>false,!!opt.hairFrozen);
      }
      if(opt.captureResume||opt.captureEntry){
        // Cache the boundary scene once at native resolution. Text/HUD remain sharp.
        const k=opt.captureResume?'resume':'entry';
        const base=this[k+'Base']??=document.createElement('canvas');base.width=boundaryScene.width;base.height=boundaryScene.height;base.getContext('2d').drawImage(boundaryScene,0,0);
        this[k+'View']={...view};this[k+'Art']=sceneArt;
        this[k+'Target']=null;if(opticalTarget){const target=g.document.createElement('canvas');target.width=boundaryScene.width;target.height=boundaryScene.height;target.getContext('2d').drawImage(opticalTarget,0,0,target.width,target.height);this[k+'Target']=target;}
        const overlay=this[k+'Overlay']??=document.createElement('canvas');overlay.width=this.cv.width;overlay.height=this.cv.height;
        if(opt.captureEntry)this.entryPending=true;
        main.restore();main=overlay.getContext('2d');main.save();main.beginPath();main.rect(vp.x,vp.y,vp.w,vp.h);main.clip();
      }
      // 7. crisp overlay: name tags, pings, pops, debug boxes
      main.setTransform(this.scale, 0, 0, this.scale, vp.x - view.x * this.scale, vp.y - view.y * this.scale);
      if(!opt.yoFixed)this.drawProjectedStrides(main,fighters,opt,view,world);
      if(!opt.hairFrozen)for(const f of fighters)if(f.yoMate){const mate=world.fighter(f.yoMate),v=FT.YOmotion.render(f),incoming=(f.yoRate??1)>=.98&&mate&&(mate.yoRate??1)<.94;
        main.save();main.globalAlpha=incoming?.8:Math.min(.65,(1-(f.yoRate??1))*.9);main.strokeStyle=incoming?'#f2bd83':'#9dcbdc';main.lineWidth=incoming?2:1.4;
        main.beginPath();main.ellipse(v.x,v.y-2,22,4,0,.14,Math.PI-.14);main.stroke();
        if(incoming){const dir=Math.sign(mate.x-f.x)||1,x=v.x+dir*24,y=v.y-f.h*.7;main.beginPath();main.moveTo(x+dir*9,y-5);main.lineTo(x,y);main.lineTo(x+dir*9,y+5);main.stroke();}main.restore();}
      if (opt.hitboxes) this.debugBoxes(main, world);
      if(world.opt.mode==="rivalry")this.objectiveMarkers(main,world,focus,view,visible);
      const tags = fighters.filter(f => f.state !== "ko").sort((a, b) => a.x - b.x), placed = [];
      for (const f of tags) { let lift = 0; for (const q of placed) if (Math.abs(q.x - f.x) < 62 && Math.abs(q.y - (f.y - lift)) < 15) lift += 16; f.tagLift = lift; placed.push({ x: f.x, y: f.y - lift }); }
      if (!opt.noLabels) for (const f of fighters) { this.label(main, f, opt); if (FT.Embodied?.active()) FT.Embodied.fighter(main, f, opt, world); }
      if (opt.worldOverlay) opt.worldOverlay(main, view, this);
      this.drawPings(main, world, opt.team, view);
      this.drawPops(main, visible, this.motionWorld===world&&this.motionTick===world.tick);
      if (this.impact > 0) { main.setTransform(1, 0, 0, 1, 0, 0); main.fillStyle = `rgba(255,248,230,${0.036 * this.impact * (this.settings.flashes && this.settings.intense ? 1 : 0)})`; main.fillRect(vp.x, vp.y, vp.w, vp.h); if(this.motionWorld!==world||this.motionTick!==world.tick)this.impact=Math.max(0,this.impact-(opt.fxDt??dt)*60); }
      main.restore(); main.setTransform(1, 0, 0, 1, 0, 0);
      this.view = view;
      if(!opt.yoFixed&&!opt.captureEntry&&!opt.captureResume&&opt.localIds?.includes(focus?.id)&&focus.char==='dummy'&&focus.woodChain&&!focus.frozen)this.navigationCue(world,focus,view,vp);
      if(!opt.yoFixed&&!opt.captureEntry&&!opt.captureResume)this.yoCut(world,focus,view,vp,opt,opt.fxDt??dt);
    }
    // Two live camera views, with no extra simulation ticks; retain the normal
    // view around nearby fighters, debug hitboxes and time stop.
    yoCut(world,focus,view,vp,opt,dt){
      const mate=focus?.yoMate&&world.fighter(focus.yoMate),runner=focus?.char==='dummy'&&focus.yoRate<.99?focus:mate?.char==='dummy'&&mate.yoRate<.99?mate:null;
      const rival=runner===focus?mate:focus;
      const cut=this.yoCutState??={blend:0};
      if(cut.world!==world||cut.viewer!==focus?.id||cut.room!==focus?.room){Object.assign(cut,{world,viewer:focus?.id,room:focus?.room,blend:0,a:0,b:0});}
      const px=f=>({x:(f.x-view.x)*this.scale,y:(f.y-f.h*.52-view.y)*this.scale});
      const inside=f=>{if(!f)return false;const p=px(f);return p.x>18&&p.x<vp.w-18&&p.y>16&&p.y<vp.h-16;};
      const third=runner&&rival&&world.fighters.some(f=>f!==runner&&f!==rival&&f.room===runner.room&&f.state!=='dead'&&f.state!=='ko'&&Math.min(Math.hypot(f.x-runner.x,f.y-runner.y),Math.hypot(f.x-rival.x,f.y-rival.y))<260);
      const distance=runner&&rival?Math.hypot(runner.x-rival.x,runner.y-rival.y):Infinity;
      const plan=runner&&rival&&FT.YOmotion?.cutPlan(runner,rival);
      const safe=!!(runner&&rival&&mate&&opt.localIds?.includes(focus.id)&&!focus.frozen&&!mate.frozen&&!opt.hairFrozen&&!opt.hitboxes&&this.settings.supernatural!==false&&runner.room===rival.room&&inside(focus)&&!third);
      const outside=f=>{if(!f)return false;const p=px(f),hw=f.w*this.scale/2,hh=f.h*this.scale/2;return p.x+hw<0||p.x-hw>vp.w||p.y+hh<0||p.y-hh>vp.h;};
      const offscreen=outside(mate),pred=runner&&rival&&FT.YOmotion.forecast(runner,rival),planSoon=pred?.approaching&&pred.entry<=Math.min(45,pred.horizon);
      const valid=safe&&offscreen&&planSoon&&distance>145;
      // One short introduction per encounter. Never keep two views during contact.
      if(!runner||!rival||runner.id!==cut.a||rival.id!==cut.b){Object.assign(cut,{a:runner?.id||0,b:rival?.id||0,played:false,age:0,blend:0});}
      if(valid&&!cut.played&&(this.t-(cut.lastCut??-100))>.8){cut.played=true;cut.age=0;cut.duration=plan?.duration||.4;cut.lastCut=this.t;}
      if(cut.played){cut.age+=Math.max(0,dt);const duration=cut.duration||.32, envelope=Math.max(0,Math.min(1,cut.age/(duration*.38),(duration-cut.age)/(duration*.36)));cut.blend=distance>130&&safe&&offscreen?envelope:Math.max(0,cut.blend-dt*9);if(cut.age>=duration)cut.blend=0;}
      if(opt.hairFrozen||focus?.frozen||third||!opt.localIds?.includes(focus?.id)){cut.blend=0;return;}
      if(cut.blend<=.001)return;
      const a=world.fighter(cut.a),b=world.fighter(cut.b);
      if(!a||!b||a.room!==focus.room||b.room!==focus.room){cut.blend=0;return;}
      const W=vp.w,H=vp.h,t=cut.blend,e=t*t*(3-2*t);
      const c=this.ctx; c.save();c.translate(vp.x,vp.y);c.beginPath();c.rect(0,0,W,H);c.clip();c.imageSmoothingEnabled=false;
      const panels=this.yoCutPanels??=[];
      const panel=(f,right)=>{
        const i=right?1:0;let r=panels[i];if(!r){const cv=g.document.createElement('canvas');r=panels[i]=new Renderer(cv,this.settings);}
        // Both live views cover only a close combat region, not the entire wide
        // overdrive scene. Reuse current simulation; never advance gameplay.
        const bw=Math.max(1,Math.round(W*.72)),bh=Math.max(1,Math.round(H*.72));if(r.cv.width!==bw)r.cv.width=bw;if(r.cv.height!==bh)r.cv.height=bh;
        r.fx=[];r.syncMotion(world,null,false,f);r.fx=this.fx;r.superEvents=this.superEvents;r.t=this.t;
        r.framePixel(world,f,0,{...opt,fxDt:0,localIds:opt.localIds,noLabels:true,yoFixed:{height:260,ax:right?.74:.26,ay:right?.66:.34},captureEntry:false,captureResume:false});
        c.save();c.beginPath();if(right){c.moveTo(W,H);c.lineTo(W,H*(1-e));c.lineTo(W*(1-e),H);}else{c.moveTo(0,0);c.lineTo(W*e,0);c.lineTo(0,H*e);}c.closePath();c.clip();c.drawImage(r.cv,0,0,W,H);c.restore();
      };
      // Panels grow from opposing corners and meet at one diagonal seam.
      panel(a,false);panel(b,true);
      c.strokeStyle='rgba(15,18,24,.9)';c.lineWidth=5;c.beginPath();c.moveTo(W*e,0);c.lineTo(0,H*e);if(e<.999){c.moveTo(W,H*(1-e));c.lineTo(W*(1-e),H);}c.stroke();
      c.strokeStyle='rgba(210,228,234,.8)';c.lineWidth=1.2;c.stroke();c.restore();
    }
    navigationCue(w,f,view,vp){
      const speed=Math.abs(f.vx||0);if(speed<=15)return;const dir=Math.sign(f.vx),c=this.ctx,scale=this.scale;
      const mate=f.yoMate&&w.fighter(f.yoMate), x=(mate?.x-view.x)*scale,y=(mate?.y-(mate?.h||0)/2-view.y)*scale;
      c.save();c.translate(vp.x,vp.y);c.beginPath();c.rect(0,0,vp.w,vp.h);c.clip();c.font='bold 11px Arial';c.textAlign='center';
      const cue=(x,y,txt,col)=>{c.fillStyle='rgba(20,24,32,.8)';c.fillRect(x-31,y-10,62,20);c.fillStyle=col;c.fillText(txt,x,y+4);};
      if(mate&&mate.room===f.room&&FT.YOmotion.clearPath(w,f,mate)&&(x<0||x>vp.w||y<0||y>vp.h))cue(clamp(x,34,vp.w-34),clamp(y,16,vp.h-16),x<0?'‹ RIVAL':x>vp.w?'RIVAL ›':y<0?'↑ RIVAL':'↓ RIVAL','#b8dced');
      if(!w.opt.track&&f.grounded){
        // One bounded broad-phase query for hard walls; the support preview
        // only follows visible local geometry and never redirects the fighter.
        const reach=Math.min(950,speed*18),end=f.x+dir*reach,box=w.blockers(f,Math.min(f.x,end),f.y-FT.Fighter.height(f)+3,Math.max(f.x,end),f.y+45,[]);
        const walls=box.filter(b=>b.type==='solid'&&b.y0<f.y-15&&(dir>0?b.x0>f.x:b.x1<f.x));
        let hazard=walls.length?Math.min(...walls.map(b=>Math.abs((dir>0?b.x0:b.x1)-f.x))):Infinity,label=walls.length?'WALL':null;
        const flats=box.filter(b=>b.type==='solid'&&Math.abs(b.y0-f.y)<16),plats=w.staticPlats.filter(p=>p.x0<Math.max(f.x,end)&&p.x1>Math.min(f.x,end));
        // Trace support samples only as far as the nearest hard wall. Steps
        // are deliberately coarse; no promise of a pixel-exact collision map.
        let lastY=f.y;
        for(let d=24;d<Math.min(reach,hazard);d+=24){const at=f.x+dir*d;
          const ys=flats.filter(b=>at>=b.x0&&at<=b.x1).map(b=>b.y0).concat(plats.filter(p=>at>=p.x0&&at<=p.x1).map(p=>w.surfaceY(p,at))).filter(y=>Math.abs(y-lastY)<24);
          if(!ys.length){hazard=d;label='DROP';break;}
          const y=ys.reduce((best,v)=>Math.abs(v-lastY)<Math.abs(best-lastY)?v:best,ys[0]);
          if(Math.abs(y-f.y)>22){hazard=d;label=y<f.y?'RISE':'STAIRS';break;}lastY=y;
        }
        if(label&&hazard<reach)cue(dir>0?vp.w-36:36,36,dir>0?label+' ›':'‹ '+label,'#f2c18a');
      }
      c.restore();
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
      if(world.opt.track)return 0;
      let best = y + 400;
      for (const s of C.solids) if (x > s.x0 && x < s.x1 && s.y0 >= y - 1 && s.y0 < best) best = s.y0;
      for (const p of world.plats()) if (x >= p.x0 && x <= p.x1) { const py = world.surfaceY(p, x); if (py >= y - 1 && py < best) best = py; }
      return best;
    }
    // Same pose-snapshot presentation as ordinary trails. The combat record
    // survives independently of frame rate / effects budget. Cache once.
    drawResidualTrails(ctx,world,visible){
      const list=world.residualTrails||[],cache=this.residualCache??=new Map(),live=new Set();
      for(const e of list){if(e.life<=0)continue;const key=e.ownerId+':'+e.serial+':'+e.born;live.add(key);if(!visible(e.room,e.x,e.y))continue;const ownerF=world.fighter(e.ownerId);if(e.born===world.tick&&ownerF&&ownerF.state==='attack'&&ownerF.sf===e.sf&&Math.hypot(ownerF.x-e.x,ownerF.y-e.y)<8)continue;
        let v=cache.get(key);if(!v){
          const pose=this.residualPoses?.get(key);
          const info=FT.drawFighter(null,e,{anim:{},reforgedPose:pose,externalSmear:true,volume:this.settings.volumeRig===true,uniform:e.uniform,seat:e.seat,spatialCloth:false,spriteArt:FT.CanarySpatial?.mask(this.settings)||0});const spr=info.sprite;if(!spr)continue;
          const cv=document.createElement('canvas');cv.width=spr.cv.width;cv.height=spr.cv.height;cv.getContext('2d').drawImage(spr.cv,0,0);v={...spr,cv};cache.set(key,v);
        }
        const k=e.life/e.duration;ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=.25+.46*k;
        // Only live residual attack geometry receives the spectral grade.
        // Cache a small native-resolution image once, never read the framebuffer.
        const dangerous=e.boxes?.length>0;
        if(dangerous&&!v.red){const cv=document.createElement('canvas');cv.width=v.cv.width;cv.height=v.cv.height;const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(v.cv,0,0);const im=c.getImageData(0,0,cv.width,cv.height),d=im.data,amount=e.duration>=22?.82:.63;
          for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const r=d[i],g=d[i+1],b=d[i+2],l=.2126*r+.7152*g+.0722*b;const rr=Math.min(255,l*1.65+12),gg=l*.68,bb=l*.64;d[i]=r+(rr-r)*amount;d[i+1]=g+(gg-g)*amount;d[i+2]=b+(bb-b)*amount;}c.putImageData(im,0,0);v.red=cv;}
        const x=v.face<0?0:v.x;if(v.face<0){ctx.translate(v.x,0);ctx.scale(-1,1);}
        if(dangerous&&v.red){const alpha=ctx.globalAlpha;ctx.globalAlpha=alpha*.17;ctx.drawImage(v.red,x-1.2,v.y,v.w,v.h);ctx.globalAlpha=alpha;ctx.drawImage(v.red,x,v.y,v.w,v.h);}else ctx.drawImage(v.cv,x,v.y,v.w,v.h);ctx.restore();
      }
      for(const key of cache.keys())if(!live.has(key))cache.delete(key);
      for(const key of this.residualPoses?.keys()||[])if(!live.has(key))this.residualPoses.delete(key);
    }
    shadow(ctx, world, f) {
      const gy = f.grounded ? f.y : this.groundBelow(world, f.x, f.y);
      const d = gy - f.y; if (d > 300) return;
      const k = 1 - d / 300;
      ctx.fillStyle = `rgba(20,14,26,${0.28 * k})`; ctx.beginPath(); ctx.ellipse(f.x, gy - 1, 16 * (0.6 + 0.4 * k), 3.5, 0, 0, 7); ctx.fill();
    }
    // Lightweight simulation-clock sampling: no raster, canvas, or secondary mesh work.
    // Every local tick is observed even when the browser presents only every fourth tick.
    syncMotion(world, audioId, guest=false, focus=null) {
      if(this.motionWorld!==world){this.residualCache?.clear();this.residualPoses?.clear();this.motionWorld=world;this.motionTick=world.tick;this.woodElastic=new Map();for(const a of this.anims.values()){delete a.motionPos;delete a.spatialContact;}}
      if(this.residualPoses?.size){const live=new Set((world.residualTrails||[]).map(e=>e.ownerId+':'+e.serial+':'+e.born));for(const key of this.residualPoses.keys())if(!live.has(key))this.residualPoses.delete(key);}
      const elapsed=world.tick-this.motionTick;
      if(elapsed<0){this.anims.clear();this.woodElastic?.clear();this.motionTick=world.tick;return;}
      const ticks=Math.min(12,Math.max(0,elapsed));
      if(ticks){this.motionTick=world.tick;this.advanceEffects(world,ticks);}
      const elastic=this.woodElastic??=new Map(),liveElastic=new Set();
      for(const f of world.fighters){
        if(f.char==='dummy'&&f.room>=0&&FT.Supernatural?.elasticStep){const next=FT.Supernatural.elasticStep(elastic.get(f.id),f,world.tick);if(next){elastic.set(f.id,next);liveElastic.add(f.id);}}
        if(f.room<0||f.state==='dead')continue;
        const vf=FT.YOmotion?.render(f)||f,a=this.anim(f),x=guest&&!f.predicted&&Number.isFinite(f.tx)?f.tx:vf.x,y=guest&&!f.predicted&&Number.isFinite(f.ty)?f.ty:vf.y;
        const prev=a.motionPos,dx=prev?x-prev.x:0,dy=prev?y-prev.y:0;
        const reset=!prev||prev.room!==f.room||Math.hypot(dx,dy)>Math.max(100,ticks*(f.char==='dummy'?Math.max(18,Math.abs(f.vx||0)+12):18))||elapsed>12;
        if(reset&&prev){a.gaitPhysics=null;a.spatialContact=0;a.moving=false;a.phaseT=0;a.trailAttack=null;a.echoLast=null;a.echoRoot=null;a.stride=null;a.strikeEchoes=[];a.strikeFx=[];a.strikeKey=null;if(a.echoes){const pool=a.echoPool??=[];while(a.echoes.length){const e=a.echoes.shift();if(pool.length<4)pool.push(e.cv);}}}
        a.motionPos={x,y,room:f.room};
        if(!ticks||f.frozen||world.roomLocked?.(f.room))continue;
        if(!(f.hitstop>0)){
          const distance=reset?0:Math.abs(dx-(f.surfaceVX||0)*ticks);
          this.advanceMotion(a,f.woodCaptureVisual?{...vf,...f.woodCaptureVisual}:vf,ticks/60*(f.yoRate??1),world,audioId,distance);
          // Age ghosts by live ticks even if no new pose is painted.
          a.echoClock=(a.echoClock||0)+ticks;
          // Prune on live ticks even for fighters not painted by a custom renderer.
          if(a.echoes){const pool=a.echoPool??=[];while(a.echoes.length&&a.echoClock-a.echoes[0].born>=a.echoes[0].duration){const e=a.echoes.shift();if(pool.length<5)pool.push(e.cv);}}
          if(a.strikeEchoes)a.strikeEchoes=a.strikeEchoes.filter(e=>a.echoClock-e.born<11);
          if(a.strikeFx)a.strikeFx=a.strikeFx.filter(e=>a.echoClock-e.born<12);
        }
        // Capture the actual stride-aware geometry even on an unpainted tick.
        // This is a pose calculation, not an extra raster pass; the real
        // sprite is copied when its matching frame is presented.
        if(f.char==='dummy')for(const e of world.residualTrails||[]){if(e.ownerId!==f.id||e.born!==world.tick)continue;const key=e.ownerId+':'+e.serial+':'+e.born,poses=this.residualPoses??=new Map();if(!poses.has(key)){const pose=(FT.Anim||FT.CanaryAnim).pose({...e,id:f.id,banner:-1},{anim:{...a,gaitPhysics:a.gaitPhysics&&{...a.gaitPhysics}},world,t:a.poseTime});poses.set(key,pose);}}
        // Sample attack geometry on actual ticks, only for actors in/near this view.
        // No sprite/cloth rasterization occurs here. A skipped smear still emits its trail.
        const near=!focus||f.room===focus.room||(C.rooms[f.room]?.outdoor&&C.rooms[focus.room]?.outdoor&&Math.abs(f.x-focus.x)<1600);
        if(near){const profile=FT.fighters[f.char||'canary']||FT.fighters.canary;
          const m=f.state==='attack'&&!f.chain?.some(x=>typeof x==='string'&&x.startsWith('throw'))?profile.moves[f.move]:null;
          const special=({led:'led',toss:'trombone',lasso:'net'})[f.state],timing=m||(special==='led'?FT.ledTiming(f,profile):profile.specials[special]);
          if(!timing)a.trailAttack=null;
          else if(f.sf>=timing.s-4&&f.sf<=timing.s+(m?m.a:3)&&(!(f.hitstop>0)||!a.trailAttack?.emitted)){
            const pose=f.sf<timing.s-1?null:(FT.Anim||FT.CanaryAnim).pose(f,{anim:a,world,t:a.poseTime});
            this.attackTrail(f,a,{pose},ticks/60);
          }
        }else a.trailAttack=null;
      }
      for(const id of elastic.keys())if(!liveElastic.has(id))elastic.delete(id);
    }
    advanceMotion(a,f,dt,world,audioId,distance) {
        if (f.grounded && Math.abs(f.vx) > 0.3) a.dist += distance ?? Math.abs(f.vx) * dt * 60;
        // hair spring follows velocity
        a.hvx += ((-f.vx * 0.18) - a.hairX) * 0.3; a.hvx *= 0.7; a.hairX += a.hvx;
        a.hvy += ((f.grounded ? 0 : clamp(f.vy * 0.08, -1, 1)) - a.hairY) * 0.25; a.hvy *= 0.72; a.hairY += a.hvy;
        a.accel=f.vx-(a.vx??f.vx);a.vx=f.vx;
        // Motion context for the character animation (presentation only, frozen with the fighter).
        if (FT.AnimCore) {
          FT.AnimCore.track(a, f, dt, distance);
          FT.WatchSpin?.track(a,f,dt,world);
          FT.AnimCore.stepsDriven = true;
          a.spatialContact=Math.max(0,(a.spatialContact||0)-dt*60/5);
          if(a.footstep&&f.char==='dummy'&&f.grounded&&f.state==='stand'&&a.gaitPhysics?.woodRun>.95&&FT.ProjectionFX.visualSpeed(f)>=40)a.spatialContact=1;
          if (a.footstep) a.stepCount = (a.stepCount | 0) + 1; // presentation counter (Non-Cannon floor ripples)
          if (a.footstep && audioId === f.id && FT.Audio && FT.Audio.footstep) FT.Audio.footstep(f.state==='crawl'?'crawl':undefined,f);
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
        a.poseTime=(a.poseTime||0)+dt;
        a.visualTicks=(a.visualTicks||0)+dt*60;
    }
    menaceLettering(ctx,f) {
      const t=f.sf||0,fade=Math.max(0,Math.min(1,(t-6)/8,(FT.TAUNT_FRAMES-t)/12));if(!fade)return;
      // Original hand-lettered katakana ゴ. Reused vector path; no image or font asset.
      const glyph=this.menaceGlyph||(this.menaceGlyph=new Path2D('M 7 25 L 35 13 Q 39 11 37 17 L 27 47 Q 26 51 21 52 L 0 58 L 4 47 L 18 43 L 24 27 L 3 35 Z M 30 4 L 40 0 L 37 10 L 27 14 Z M 42 3 L 50 0 L 46 9 L 38 12 Z'));
      const grad=this.menaceInk||(this.menaceInk=(()=>{const g=ctx.createLinearGradient(0,0,0,58);g.addColorStop(0,'#292043');g.addColorStop(.48,'#75518f');g.addColorStop(1,'#b260a0');return g;})());
      const layout=[[-63,-91,.55],[-35,-108,.36],[30,-102,.49],[57,-79,.35]];
      ctx.save();ctx.globalAlpha*=fade;
      for(let i=0;i<layout.length;i++){
        const [x,y,s]=layout[i],j=Math.floor(t/3),dx=Math.sin(j*1.71+i*4)*1.2,dy=Math.cos(j*1.12+i*2)*1.4;
        ctx.save();ctx.translate(f.x+x+dx,f.y+y+dy);ctx.scale(s,s);ctx.rotate(-.10+i*.045);
        ctx.lineJoin='round';ctx.strokeStyle='#f2c9e2';ctx.lineWidth=4.8;ctx.stroke(glyph);ctx.strokeStyle='#211628';ctx.lineWidth=3.5;ctx.stroke(glyph);ctx.fillStyle=grad;ctx.fill(glyph);ctx.restore();
      }ctx.restore();
    }
    fighter(ctx, world, f, dt, opt) {
      const a = this.anim(f),frozen=f.frozen, synced=this.motionWorld===world&&this.motionTick===world.tick;
      // Standalone renderer/workshop callers retain the original dt contract.
      if(!synced&&!frozen&&!(f.hitstop>0)&&dt>0&&!opt.hairFrozen)this.advanceMotion(a,f,dt,world,opt.localIds?.[0]);
      const motionDt=synced?(dt>0?Math.max(0,((a.visualTicks||0)-(a.paintVisualTicks??((a.visualTicks||0)-1)))/60):0):dt;
      if(dt>0)a.paintVisualTicks=a.visualTicks||0;
      const poseTime=a.poseTime??this.t;
      const flash = f.spawnInv > 0 && this.settings.flashes && Math.floor(poseTime * 12) % 2 === 0;
      const tromb = FT.fighters[f.char]?.powers!==false&&!f.tromb;
      const alpha = f.state === "ko" ? Math.max(0.2, 1 - f.sf / 60) : flash ? 0.55 : 1;
      // One real objective pole, layered between the body and near hand.
      const b = world.banners.find(b => b.state === "carried" && b.carrier === f.id);
      const drawFlag = (hand) => {
        if (!b) return;
        const fb = Object.assign({}, b, { x: b.cdx !== undefined ? f.x+b.cdx : b.x, y: b.cdy !== undefined ? f.y+b.cdy : b.y, face:f.face, vy:f.vy });
        if(hand) { fb.x=hand[0]; fb.y=hand[1]+b.h/2; }
        const time=b.frozen ? poseTime : this.t;
        this.withArt(ctx, pen => {
          let cloth=this.flagPoints(b,fb,motionDt,f.vx,!!opt.hairFrozen,synced?world.tick/60:opt.hairTime);
          // Fold the cloth toward the upper side of the tilted pole. The outdoor wind can otherwise drive it into the floor.
          if(fb.ang&&cloth){const fold=Math.abs(Math.sin(fb.ang)),root=Math.round(fb.x/1.5),dir=fb.face||1;cloth=cloth.map(([x,y,z])=>[root+(1-fold)*(x-root)+fold*dir*Math.abs(x-root)*.40,y,z]);}
          if(fb.ang){const x=(Math.round(fb.x/1.5)-pen.ox)*pen.density,y=(Math.round((fb.y-fb.h/2)/1.5)-pen.oy)*pen.density;ctx.translate(x,y);ctx.rotate(fb.ang);ctx.translate(-x,-y);}
          FT.PixCampus.drawBannerFlag(pen,fb,time,true,cloth);
        });
      };
      const drawFn = (c, ff, o) => {const v=FT.YOmotion?.render(ff)||ff;return FT.drawFighter(c,ff.woodCaptureVisual?{...v,...ff.woodCaptureVisual}:v,o);};
      if (FT.HairPhysics && !a.hairState) a.hairState=FT.HairPhysics.create();
      if(FT.UniformCloth&&!a.clothState)a.clothState=FT.UniformCloth.create();
      const base = { externalSmear:true, spriteArt:FT.CanarySpatial?.mask(this.settings)||0, volume:this.settings.volumeRig===true, spatialCloth:this.settings.spatialCloth!==false, spatialHair:this.settings.spatialCloth!==false, clothState:a.clothState, hairState:a.hairState, hairTime:synced?world.tick/60:(opt.hairTime??this.t), hairDt:synced?motionDt:(opt.hairTime===undefined?dt:undefined), hairFrozen:!!opt.hairFrozen, t: poseTime, anim: a, seat: f.seat, uniform: f.uniform, alpha, hasTromb: tromb, squash: a.sq, blink: a.blink > 0, wink: a.wink, smearColor: f.team ? "#ffe2bf" : "#dceaff", world,heroFreezeIds:opt.heroFreezeIds };
      const held = f.carry && f.carry.type === "prop" ? world.prop(f.carry.id) : null;
      const rider = f.carry && f.carry.type === "fighter" ? world.fighter(f.carry.id) : null;
      const drawHeld = p => { const q = p.cdx !== undefined ? Object.assign({}, p, { x: f.x + p.cdx, y: f.y + p.cdy }) : p; this.drawPropPx(ctx, q); };
      let info;
      if (b) {
        // Match interpolated carrier position in the grip IK as well as the flag art.
        const wb = Object.create(world); wb.banners = world.banners.map(q => q===b && b.cdx!==undefined ? Object.assign({},q,{x:f.x+b.cdx,y:f.y+b.cdy}) : q);
        const bo = Object.assign({},base,{world:wb});
        const other=["stopwind","stopcast","led","counter","lasso","guard","gstun","slide"].includes(f.state);
        if(other) drawFlag();
        drawFn(ctx,f,Object.assign({},bo,{layer:"back"}));
        if(!other) drawFlag();
        info=drawFn(ctx,f,Object.assign({},bo,{layer:"front"}));
      } else if (held || rider) {
        // Layers: body and far arm, then the one real object (or the ally), then the near arm gripping it.
        const ra=rider&&this.anim(rider);
        if(ra&&FT.HairPhysics&&!ra.hairState)ra.hairState=FT.HairPhysics.create();
        if(ra&&FT.UniformCloth&&!ra.clothState)ra.clothState=FT.UniformCloth.create();
        const ro = rider && { spriteArt:FT.CanarySpatial?.mask(this.settings)||0, spatialCloth:this.settings.spatialCloth!==false, spatialHair:this.settings.spatialCloth!==false, clothState:ra.clothState,hairState:ra.hairState,hairTime:synced?world.tick/60:(opt.hairTime??this.t),hairDt:synced?motionDt:(opt.hairTime===undefined?dt:undefined),hairFrozen:!!opt.hairFrozen,t:poseTime,anim:ra,seat:rider.seat,uniform:rider.uniform,world };
        // Resolve the loaded skeleton once; rider and hands share the exact
        // same visual anchor even between simulation/network snapshots.
        const cp=rider?FT.CanaryAnim.pose(f,base):null,pair=cp?.carryVisual;
        const cf=cp?{...base,reforgedPose:cp}:base;
        const rf=pair?{...rider,x:pair.x,y:pair.y,face:f.face}:rider;
        const riderOpt=pair?{...ro,reforgedPose:pair.pose}:ro;
        const behind = held && FT.Carry && FT.Carry.profile(held).behind;
        if (behind) drawHeld(held);
        drawFn(ctx, f, Object.assign({}, cf, { layer: "back" }));
        if (held && !behind) drawHeld(held);
        if (rider) {drawFn(ctx, rf, Object.assign({}, riderOpt, { layer: "all" }));const flag=world.banners.find(q=>q.carrier===rider.id&&q.state==="carried");if(flag)this.withArt(ctx,pen=>FT.PixCampus.drawBannerFlag(pen,flag,poseTime,true,this.flagPoints(flag,flag,motionDt,rider.vx,!!opt.hairFrozen,synced?world.tick/60:opt.hairTime)));}
        info = drawFn(ctx, f, Object.assign({}, cf, { layer: "front" }));
      } else {
        info = drawFn(ctx, f, base);
      }
      if(f.carry?.type==='cushion'){const c=world.cushions?.find(q=>q.id===f.carry.id);if(c)this.drawCushion(ctx,{...c,x:info.hand?.[0]??f.x+f.face*22,y:info.hand?.[1]??f.y-43});}
      if(f.state==='taunt')this.menaceLettering(ctx,f);
      if(f.char==="janny"&&f.stickyMode===1&&f.stickyHeld>0&&!f.carry&&!(f.banner>=0)&&!f.stickyToss&&info.hand){const slot=FT.Janny.colors.findIndex((_,i)=>!(FT.Janny.display(world,f)&((1<<i)|(1<<(i+8)))));if(slot>=0)FT.Janny.paper(ctx,info.hand[0]-3,info.hand[1]-3,6,slot);}
      a.hand = info.hand;
      if(f.char==='canary'&&info.spinWatch?.center&&this.superAnchors){this.superAnchors.set(f.id,{x:info.spinWatch.center[0],y:info.spinWatch.center[1],reveal:a.watchRevealAge??2,orbit:a.watchOrbit??0});}
      if(!synced)this.attackTrail(f,a,info,dt,opt);
      if(f.char==='dummy'&&info?.sprite){for(const e of world.residualTrails||[]){if(e.ownerId!==f.id||e.born!==world.tick||e.sf!==f.sf||e.x!==f.x||e.y!==f.y||e.face!==f.face)continue;const spr=info.sprite,cache=this.residualCache??=new Map(),key=e.ownerId+':'+e.serial+':'+e.born,cv=cache.get(key)?.cv||document.createElement('canvas');cv.width=spr.cv.width;cv.height=spr.cv.height;cv.getContext('2d').drawImage(spr.cv,0,0);cache.set(key,{...spr,cv});}}
      const residualSame=f.char==='dummy'&&(world.residualTrails||[]).some(e=>e.ownerId===f.id&&e.born===world.tick&&e.sf===f.sf&&Math.hypot(e.x-f.x,e.y-f.y)<3);
      this.speedEcho(f,a,(!b&&!held&&!rider&&!residualSame)?info:null,motionDt,{...opt,motionSynced:synced});
      if(!opt.yoFixed&&f.char==='dummy'&&opt.localIds?.includes(f.id))this.captureStride(f,a,info,world);
      if(f.state==="netted"){
        ctx.save(); const x=f.x,y=f.y-37;
        for(let i=0;i<4;i++){
          const yy=y-24+i*13;ctx.strokeStyle="#403027";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-19,yy+5);ctx.lineTo(x+19,yy-5);ctx.stroke();
          ctx.strokeStyle="#c5a174";ctx.lineWidth=2.5;ctx.stroke();
        }
        ctx.fillStyle="#312720";ctx.fillRect(x-20,y-57,40,5);ctx.fillStyle="#f1cd85";ctx.fillRect(x-19,y-56,38*clamp((f.netMash||0)/8,0,1),3);
        ctx.restore();
      }
      if ((f.state === "counter" && f.counterLive)||FT.Woodrow.counterLive(f)) {
        ctx.save(); ctx.strokeStyle = "rgba(244,196,48,.85)"; ctx.lineWidth = 2; ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.ellipse(f.x, f.y - 38, 26, 42, 0, 0, 7); ctx.stroke(); ctx.restore();
      }
      if (f.state === "guard" || f.state === "gstun") {
        ctx.save(); ctx.strokeStyle = f.guardT <= 6 ? "rgba(124,242,255,.9)" : "rgba(160,210,255,.55)"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(f.x, f.y - (f.crouch ? 26 : 36), 30, f.crouch ? 32 : 42, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      if (f.state === "stopcast") {
        ctx.save();ctx.strokeStyle="#e7d9a3";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc((info.spinWatch?.center||info.hand)[0],(info.spinWatch?.center||info.hand)[1],Math.max(0,10-f.sf*2),0,Math.PI*2);ctx.stroke();ctx.restore();
      }
      if (f.state === "stopwind" || f.slideRev) {
        ctx.save(); const k=clamp((f.stopCharge||0)/FT.fighters.canary.stop.frames,0,1);
        this.watchChargeParticles(ctx,f,info,a,world,opt,k,synced?world.tick/60:(opt.hairTime??this.t));
        ctx.fillStyle="#292b38";ctx.fillRect(f.x-17,f.y-94,34,4);ctx.fillStyle="#e6c86e";ctx.fillRect(f.x-16,f.y-93,32*k,2);ctx.restore();
      }
    }
    watchChargeParticles(ctx,f,info,anim,world,opt,k,timeNow){
      const center=info.spinWatch?.center||info.hand;
      if(!center||f.frozen||f.hitstop>0||k<=0||this.settings.flashes===false)return;
      // Analytic hot-metal sparks: discrete births, a curved ballistic path,
      // tapered incandescent tails, and independently cooling lifetimes.
      // The rev clock is simulation-based; no per-frame emission or particle heap.
      const tick=Math.max(0,f.slideRev||f.sf||0),step=k>.55?2:3,latest=Math.floor(tick/step);
      const count=Math.min(this.settings.intense?18:9,latest+1),golden=Math.PI*(3-Math.sqrt(5));
      const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
      ctx.save();ctx.lineJoin='round';
      for(let j=0;j<count;j++){
        const id=latest-j,age=tick-id*step,seed=id+f.id*997;
        const life=15+Math.floor(hash(seed+9)*19);if(age>=life)continue;
        const u=age/life,launch=id*golden+hash(seed+3)*1.15;
        const speed=(.85+hash(seed+5)*2.25)*(.72+.56*k),bend=(.018+hash(seed+11)*.029)*(id%3===0?-1:1);
        const path=t=>{const a=launch+bend*t,r=3.5+speed*t*(1-.013*t);return [center[0]+Math.cos(a)*r-(f.vx||0)*t*.44,center[1]+Math.sin(a)*r*.78-t*.34+.013*t*t];};
        const [x,y]=path(age),[tx,ty]=path(Math.max(0,age-(2.4+hash(seed+14)*3.8))),[mx,my]=path(Math.max(0,age-1.6));
        const dx=x-mx,dy=y-my,n=Math.hypot(dx,dy)||1,nx=-dy/n,ny=dx/n;
        const flicker=.70+.30*hash(seed+Math.floor(age/2)*17),alpha=Math.min(1,(1-u)*1.5)*flicker;
        const width=(.64+hash(seed+8)*.72)*(1-u*.5),hot=u<.48;
        // The two asymmetric wedges are actual tapered streaks, not glowing circles.
        ctx.globalAlpha=alpha;ctx.fillStyle=hot?'#d98b25':'#a86619';ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(mx+nx*width*1.8,my+ny*width*1.8,x+nx*width,y+ny*width);ctx.lineTo(x+dx*.45,y+dy*.45);ctx.lineTo(x-nx*width,y-ny*width);ctx.quadraticCurveTo(mx-nx*width*.8,my-ny*width*.8,tx,ty);ctx.fill();
        ctx.globalAlpha=alpha*.98;ctx.fillStyle=hot?'#fff1a2':'#efb549';ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(x+nx*width*.48,y+ny*width*.48);ctx.lineTo(x+dx*.45,y+dy*.45);ctx.lineTo(x-nx*width*.48,y-ny*width*.48);ctx.closePath();ctx.fill();
      }
      ctx.restore();
    }
    // Snapshot the actual in-game cel once per cadence, never draw another
    // skeleton or mutate the shared sprite cache. The pose is a rhythm marker.
    captureStride(f,a,info,world){
      const target=FT.ProjectionFX.strideTarget(f);
      if(!target){if(a.stride&&a.stride.room===f.room&&!f.frozen)this.failStride(f.id,f.room);a.stride=null;return;}
      const old=a.stride,key=old&&target.age>=old.lastAge&&old.chain===f.woodChain&&old.source===target.source?old.key:world.tick;
      if(a.stride?.key===key&&a.stride.room===f.room&&a.stride.face===f.face){if(target.age<FT.MomentumRecursion.peak)a.stride.target=target;a.stride.sampleTarget=target;a.stride.sampleTick=world.tick;a.stride.lastAge=target.age;return;}
      if(!info?.sprite||!g.document)return;
      // Pose the *successful acceleration*, not a screenshot of the current gait.
      // Advance a private copy of the presentation clock using the same free-motion
      // forecast as the position marker. This is not a prediction of collisions.
      const ghost={...f},ga={...a,headMotion:a.headMotion?{...a.headMotion}:null,bodyMotion:a.bodyMotion?{...a.bodyMotion}:null,traverseMotion:a.traverseMotion?{...a.traverseMotion}:null,combatMotion:a.combatMotion?{...a.combatMotion}:null,gaitPhysics:a.gaitPhysics?{...a.gaitPhysics,woodTouch:{...a.gaitPhysics.woodTouch},woodRelease:{...a.gaitPhysics.woodRelease}}:null};
      delete ga.tieState;delete ga.woodLast;delete ga.woodExit;delete ga.woodEnter;delete ga.woodPrior;
      for(const step of FT.ProjectionFX.strideTarget(f,true)?.motion||[]){Object.assign(ghost,step);FT.AnimCore.track(ga,ghost,1/60,Math.abs(step.vx));}
      const speed=Math.hypot(ghost.vx||0,ghost.vy||0),next=FT.ProjectionFX.barrierStep(speed,FT.MomentumRecursion.peak).next,ratio=next/Math.max(.001,speed);
      Object.assign(ghost,{x:target.x,y:target.y,vx:ghost.vx*ratio,vy:ghost.vy*ratio,woodChain:Math.min(9,(f.woodChain||1)+1),woodBeatAge:0,state:'woodexchange',sf:0,woodFlow:28});
      if(Math.abs(ghost.vy)>1e-6)ghost.grounded=false;
      ghost.x+=ghost.vx;ghost.y+=ghost.vy;FT.AnimCore.track(ga,ghost,1/60,Math.abs(ghost.vx));if(ga.gaitPhysics){ga.gaitPhysics.woodBeatAge=0;ga.gaitPhysics.woodBeatChain=ghost.woodChain;}
      const projected=FT.drawFighter(null,ghost,{anim:ga,uniform:f.uniform,seat:f.seat,volume:this.settings.volumeRig===true,spatialCloth:false,externalSmear:true,t:0});
      const src=projected.sprite||info.sprite,root=projected.sprite?ghost:f;
      const cv=g.document.createElement('canvas');cv.width=src.cv.width;cv.height=src.cv.height;const c=cv.getContext('2d');
      if(src.face<0){c.translate(cv.width,0);c.scale(-1,1);}c.drawImage(src.cv,0,0);c.setTransform(1,0,0,1,0,0);
      c.globalCompositeOperation='source-atop';const tint=c.createLinearGradient(0,0,cv.width,cv.height);tint.addColorStop(0,'rgba(189,232,255,.83)');tint.addColorStop(.52,'rgba(139,211,242,.72)');tint.addColorStop(1,'rgba(217,248,255,.77)');c.fillStyle=tint;c.fillRect(0,0,cv.width,cv.height);c.globalCompositeOperation='source-over';
      a.stride={cv,key,chain:f.woodChain,source:target.source,lastAge:target.age,room:f.room,face:f.face,ox:(src.face>0?src.x:src.x-src.w)-root.x,oy:src.y-root.y,w:src.w,h:src.h,target,sampleTick:world.tick,sampleTarget:target,pose:projected.pose};
    }
    failStride(id,room){const a=this.anims.get(id),s=a?.stride;if(!s||s.room!==room||!s.target)return;
      a.stride=null;let cv=s.cv;
      this.fx.push({kind:'strideFail',ownerId:id,room,x:s.target.x,y:s.target.y,s:{...s,cv},life:13,max:13,fresh:true});
    }
    paintStrideFail(ctx,p){const t=p.max-p.life,k=clamp(p.life/p.max,0,1),s=p.s;
      // Quiet, stationary dissolve; no displacement or camera impulse.
      ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=k*k*.7;ctx.drawImage(s.cv,p.x+s.ox,p.y+s.oy,s.w,s.h);ctx.restore();}
    drawProjectedStrides(ctx,fighters,opt,view,world){
      if(opt.hairFrozen)return;
      for(const f of fighters){if(!opt.localIds?.includes(f.id))continue;const s=this.anims.get(f.id)?.stride,t=s?.sampleTick===world.tick?s.sampleTarget:FT.ProjectionFX.strideTarget(f);if(!t||!s||s.room!==f.room)continue;
        const q=t.age<FT.MomentumRecursion.peak?t:s.target;if(!q||q.x<view.x-100||q.x>view.x+view.w+100||q.y<view.y-100||q.y>view.y+view.h+100)continue;
        const clarity=FT.ProjectionFX.combatClarity(f),x=q.x+s.ox,y=q.y+s.oy,near=clamp(1-t.ticks/(FT.MomentumRecursion.peak-1),0,1),late=t.age>=FT.MomentumRecursion.peak;
        ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=(late?.25:.64+near*.27)*(1-.36*clarity);ctx.drawImage(s.cv,x,y,s.w,s.h);
        // Small bright optical edge, clipped to the silhouette by the sprite itself.
        if(!late&&clarity<.75){ctx.globalAlpha=(.12+near*.17)*(1-clarity);ctx.drawImage(s.cv,x-1.4,y,s.w,s.h);ctx.drawImage(s.cv,x+1.4,y,s.w,s.h);if(t.ticks<=3&&this.settings.flashes!==false){ctx.globalCompositeOperation='screen';ctx.globalAlpha=.10+(3-t.ticks)*.09;ctx.drawImage(s.cv,x,y,s.w,s.h);}}
        ctx.restore();
      }
      // Timing projection stays crisp above environment-only optics.
      for(const p of this.fx){if(p.kind!=='strideFail'||p.life<=0||!opt.localIds?.includes(p.ownerId)||!fighters.some(f=>f.id===p.ownerId&&f.room===p.room))continue;const s=p.s,x=p.x+s.ox,y=p.y+s.oy;if(x+s.w+18<view.x||x-18>view.x+view.w+18||y+s.h+8<view.y||y>view.y+view.h)continue;this.paintStrideFail(ctx,p);}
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
      // Vent prompt: only for the local player standing under (or crawling beneath) a usable grate.
      if (local && FT.Vents && !f.ventAct) { const vn = FT.Vents.near(null, f); if (vn) {
        const kl = FT.Embodied?.keyLabel(f, 'interact') || 'F', t = vn.dir === 'up' ? kl + '  CLIMB' : kl + '  DROP', tw2 = ctx.measureText(t).width + 12, py = f.y - 44, px = f.x + 26 + tw2 / 2;
        ctx.fillStyle = "rgba(244,196,48,.95)"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(px - tw2 / 2, py - 7, tw2, 14, 4) : ctx.rect(px - tw2 / 2, py - 7, tw2, 14); ctx.fill();
        ctx.fillStyle = "#201a26"; ctx.fillText(t, px, py + .5); } }
      // classic: tiny health pip line for everyone; embodied/hybrid: feet-bound segments (FT.Embodied.fighter)
      if (!FT.Embodied?.active()) { ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(f.x - 14, y + 16, 28, 3);
      ctx.fillStyle = f.hp > 35 ? "#7be07f" : "#ff7a5c"; ctx.fillRect(f.x - 14, y + 16, 28 * f.hp / 100, 3); }
      ctx.restore();
    }
    woodIndicator(ctx,f,opt){
      const {bank,angle}=FT.Woodrow.readout(f),local=opt.localIds?.includes(f.id),chain=local?(f.woodChain||0):0,age=f.woodBeatAge||0;
      if(!bank&&!chain)return;
      const y=f.y-111-(f.tagLift||0),label=FT.Woodrow.amount(bank);
      ctx.save();ctx.font='900 14px Arial';ctx.textBaseline='middle';const width=Math.max(50,ctx.measureText(label).width+30),x=f.x-width/2;
      ctx.fillStyle='#f6f1e7';ctx.strokeStyle='#282631';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y-9);ctx.lineTo(x+width-5,y-9);ctx.lineTo(x+width,y-4);ctx.lineTo(x+width,y+9);ctx.lineTo(x+5,y+9);ctx.lineTo(x,y+4);ctx.closePath();ctx.fill();ctx.stroke();
      // A tiny compass bead conveys stored direction without drawing arrows in the world.
      ctx.save();ctx.translate(x+12,y);ctx.strokeStyle='#387e79';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.stroke();if(Number.isFinite(angle)&&bank){ctx.rotate(angle);ctx.fillStyle='#387e79';ctx.beginPath();ctx.arc(4,0,2.4,0,Math.PI*2);ctx.fill();}ctx.restore();
      ctx.fillStyle='#282631';ctx.textAlign='left';ctx.fillText(label,x+23,y);
      if(chain){const k=Math.min(1,age/FT.MomentumRecursion.last),ready=FT.MomentumRecursion.ready(age);ctx.fillStyle='#282631';ctx.fillRect(x,y+11,width,3);ctx.fillStyle=ready?'#fff5d2':'#65ab9d';ctx.fillRect(x,y+11,width*k,3);ctx.fillStyle='#a97c3b';ctx.fillRect(x+width*FT.MomentumRecursion.first/FT.MomentumRecursion.last,y+10,1,5);}
      ctx.restore();
    }
    effectFrozen(p,world,stopped,paused=false){
      const actor=p.kind==='attackRibbon'&&world.fighter?.(p.ownerId),owner=actor&&actor.room===p.room?actor:null;
      return paused||world.roomLocked?.(p.room)||stopped.has(p.room)&&!p.live||!!(owner&&(owner.frozen||owner.hitstop>0));
    }
    advanceEffect(p,step){
      if(step<=0)return;
      if(p.kind==='attackRibbon')p.clock=(p.clock||0)+step;
      if(p.fresh){p.fresh=false;}else p.life-=step;
      if(p.vx!==undefined){p.x+=p.vx*step;p.y+=p.vy*step;p.vy+=(p.g||0)*step;p.vx*=Math.pow(p.hitParticle?.96:.92,step);}
      if(p.rot!==undefined||(p.kind==='glass'||p.kind==='wood'||p.kind==='chip'))p.rot=(p.rot||0)+.16*step;
    }
    ageSuperEvents(world,ticks=0){
      const delta=Math.max(0,Number.isFinite(ticks)?ticks:0)/60;
      this.superEvents=(this.superEvents||[]).filter(e=>{
        const age=(Number.isFinite(e.age)?e.age:0)+delta;
        e.age=Number.isFinite(e.tick)&&Number.isFinite(world.tick)?Math.max(age,(world.tick-e.tick)/60):age;
        return Number.isFinite(e.duration)&&e.age<e.duration;
      });
    }
    advanceEffects(world,ticks){
      this.ageSuperEvents(world,ticks);
      const stopped=new Set(world.stops.map(s=>s.room));
      for(const p of this.fx)if(!this.effectFrozen(p,world,stopped))for(let i=0;i<ticks&&p.life>0;i++)this.advanceEffect(p,1);
      retainEffects(this.fx,"life",0,true,260);
      for(const p of this.pops)if(!world.roomLocked?.(p.room))p.life-=ticks;
      retainEffects(this.pops,"life",0,true);
      for(const p of this.stopFx)p.t+=ticks;
      retainEffects(this.stopFx,"t",24,false);
      this.impact=Math.max(0,this.impact-ticks);
    }
    // Contact flares + streaks (visual only): energy burst at each strike's contact point, spikes, an expanding ring, and bright streaks
    // linking successive contacts so a string draws a zig-zag of light (Projection-Sorcery / Smash-flare look).
    drawStrikeFlares(ctx,world,visible){
      if(!this.anims)return;
      for(const [id,a] of this.anims){const list=a.strikeFx;if(!list?.length)continue;const clk=a.echoClock||0;
        while(list.length&&clk-list[0].born>12)list.shift();
        // anchor to the fighter's live position (the kick tip travels with a lunging body) instead of a fixed world point
        const own0=world.fighter?.(id),own=own0&&(FT.YOmotion?.render?.(own0)||own0);if(own&&own0.room!==undefined)for(const e of list){if(e.room===own0.room){e.x=own.x+e.ox;e.y=own.y+e.oy;e.bx=own.x+e.bxo;e.by=own.y-46;}}
        const live=list.filter(e=>visible(e.room,e.x,e.y));if(!live.length)continue;
        ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
        for(let i=0;i<live.length;i++){const e=live[i],t=clk-e.born,k=clamp(1-t/9,0,1),wk=e.whiff?.55:1,fade=clamp(1-t/12,0,1)*(e.whiff?.6:1);
          // streak from the body to the contact, and from the previous contact to this one
          const prev=live[i-1];
          for(const [x0,y0,w] of [[e.bx,e.by,2.2],...(prev&&e.born-prev.born<=7?[[prev.x,prev.y,1.4]]:[])]){
            ctx.strokeStyle=`rgba(150,200,255,${.55*fade})`;ctx.lineWidth=w*2.6;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(e.x,e.y);ctx.stroke();
            ctx.strokeStyle=`rgba(255,255,255,${.9*fade})`;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(e.x,e.y);ctx.stroke();}
          if(k<=0)continue;
          const R=(e.big?17:11)*wk*(.55+.45*k),g0=ctx.createRadialGradient(e.x,e.y,0,e.x,e.y,R);
          g0.addColorStop(0,`rgba(255,255,255,${.95*k})`);g0.addColorStop(.35,`rgba(190,170,255,${.75*k})`);g0.addColorStop(1,'rgba(90,60,255,0)');
          ctx.fillStyle=g0;ctx.beginPath();ctx.arc(e.x,e.y,R,0,7);ctx.fill();
          // radial spikes
          const n=e.whiff?4:e.big?9:6;ctx.strokeStyle=`rgba(255,255,255,${.85*k})`;ctx.lineWidth=1.3;
          for(let j=0;j<n;j++){const ang=j/n*6.283+e.seed*.37,len=(e.big?26:16)*wk*(.4+.6*k)*(.6+.4*((e.seed+j*5)%7)/6);ctx.beginPath();ctx.moveTo(e.x+Math.cos(ang)*R*.35,e.y+Math.sin(ang)*R*.35);ctx.lineTo(e.x+Math.cos(ang)*len,e.y+Math.sin(ang)*len);ctx.stroke();}
          // expanding ring
          ctx.strokeStyle=`rgba(170,210,255,${.55*k})`;ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(e.x,e.y,(e.big?30:20)*wk*(1-k)+4,0,7);ctx.stroke();
        }
        ctx.restore();}
    }
    drawFx(ctx, world, dt, visible, paused=false) {
      this.drawStrikeFlares(ctx,world,visible);
      const stopped = new Set(world.stops.map(s => s.room)),synced=this.motionWorld===world&&this.motionTick===world.tick;
      for (const p of this.fx) {
        const fr=this.effectFrozen(p,world,stopped,paused);
        if(!synced&&!fr)this.advanceEffect(p,clamp(dt*60,0,6));
        if(p.life<=0||p.kind==='strideFail')continue;
        if (!visible(p.room, p.x, p.y)) continue;
        const k = Math.max(0, p.life / p.max);
        ctx.save(); ctx.globalAlpha = k;
        if(p.kind==='kineticFold'){
          // Pressure volume: filled, feathered crescent, no graphic strokes or arrows.
          ctx.translate(p.x,p.y);ctx.rotate(p.angle||0);const t=p.reverse?k:1-k,r=p.r*(.45+t*.95);
          ctx.scale(.48,1);const grad=ctx.createRadialGradient?.(0,0,r*.30,0,0,r);
          if(grad?.addColorStop){grad.addColorStop(0,'rgba(183,255,236,0)');grad.addColorStop(.66,'rgba(183,255,236,0)');grad.addColorStop(.82,'rgba(213,255,244,.27)');grad.addColorStop(.89,'rgba(255,250,226,.45)');grad.addColorStop(1,'rgba(213,255,244,0)');ctx.fillStyle=grad;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();}
        }else if(p.kind==='kineticLink'){
          // A travelling pocket of compressed air rather than a connector line.
          const t=p.reverse?k:1-k,x=lerp(p.x,p.tx,t),y=lerp(p.y,p.ty,t),r=13+8*Math.sin(t*Math.PI);ctx.translate(x,y);
          const grad=ctx.createRadialGradient?.(0,0,0,0,0,r);if(grad?.addColorStop){grad.addColorStop(0,'rgba(230,255,242,.42)');grad.addColorStop(.35,'rgba(178,239,229,.18)');grad.addColorStop(1,'rgba(178,239,229,0)');ctx.fillStyle=grad;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();}
        }else if(p.kind==='paperFlick'){
          ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.strokeStyle=p.col;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-p.r*(1-k),-5);ctx.quadraticCurveTo(-6,0,10,0);ctx.moveTo(-p.r*(1-k),5);ctx.quadraticCurveTo(-6,0,10,0);ctx.stroke();
        }else if(p.kind==='paperSeal'){
          ctx.translate(p.x,p.y);const t=p.reverse?k:1-k,r=p.r*(.4+t*.85);ctx.strokeStyle=p.col;ctx.lineWidth=1.6;
          for(let i=0;i<4;i++){ctx.save();ctx.rotate(i*Math.PI/2+Math.PI/4);ctx.beginPath();ctx.moveTo(-6,-r);ctx.lineTo(0,-r-5*k);ctx.lineTo(6,-r);ctx.stroke();ctx.restore();}
          ctx.globalAlpha=k*.62;ctx.beginPath();ctx.arc(0,0,r*.78,0,Math.PI*2);ctx.stroke();
        }else if(p.kind==='stickyPaper'){
          ctx.translate(p.x,p.y);ctx.rotate((p.rot||0)+(p.max-p.life)*.21);const fold=.35+.65*Math.abs(Math.cos((p.max-p.life)*.26));ctx.scale(fold,1);ctx.fillStyle=p.col;ctx.strokeStyle='#372b39';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(-3,-3);ctx.lineTo(3,-3);ctx.lineTo(3,1);ctx.lineTo(1,3);ctx.lineTo(-3,3);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#fff7d9';ctx.fillRect(1,1,2,2);
        }else if(p.kind==='attackRibbon'){
          const pts=p.points, n=pts.length;if(n<2){ctx.restore();continue;}
          // Each section uses its own age; no static arc moves with the fighter.
          const edge=(sign,scale)=>pts.map((q,i)=>{
            const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;
            const u=i/(n-1),age=clamp(1-(p.clock-(p.born?.[i]??0))/(p.max+3),0,1);
            const taper=p.style?Math.pow(Math.sin(Math.PI*(.018+.965*u)),.73):Math.sin(Math.PI*(.015+.965*u));
            const width=p.r*scale*taper*(age*age)*Math.sqrt(k);
            return [q[0]-dy/d*width*sign,q[1]+dx/d*width*sign];
          });
          const smoothPath=(arr,move)=>{if(move)ctx.moveTo(...arr[0]);else ctx.lineTo(...arr[0]);for(let i=1;i<arr.length-1;i++){const a=arr[i],b=arr[i+1];ctx.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);}ctx.lineTo(...arr.at(-1));};
          const left=edge(1,1),right=edge(-1,1);
          const scaled=(side,scale)=>side.map((q,i)=>[lerp(pts[i][0],q[0],scale),lerp(pts[i][1],q[1],scale)]);
          const shape=scale=>{ctx.beginPath();smoothPath(scaled(left,scale),true);smoothPath(scaled(right,scale).reverse(),false);ctx.closePath();};
          const first=pts[0],last=pts.at(-1),grad=ctx.createLinearGradient(first[0],first[1],last[0]+.01,last[1]);
          grad.addColorStop(0,'rgba(75,48,137,0)');grad.addColorStop(.23,p.shade||'#4d387c');grad.addColorStop(.69,p.col);grad.addColorStop(.94,p.style==="heel"||p.style==="shove"?"#fff5df":"#f3eaff");
          grad.addColorStop(1,p.style?"rgba(243,234,255,.28)":"#f1eaff");
          ctx.globalAlpha=k*.48;ctx.fillStyle=p.shade||'#4d387c';shape(1.12);ctx.fill();
          ctx.globalAlpha=k*.90;ctx.fillStyle=grad;shape(.82);ctx.fill();
          ctx.globalAlpha=k*.70;ctx.strokeStyle=p.col;ctx.lineWidth=Math.max(.65,p.r*.14)*Math.sqrt(k);ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();smoothPath(scaled(left,.58).slice(Math.floor(n*.28)),true);ctx.stroke();
          if(this.settings.intense&&p.tier>=2&&n>=4){ctx.globalAlpha=k*.49;ctx.strokeStyle=p.edge||'#8b77d2';ctx.lineWidth=.8;ctx.beginPath();smoothPath(scaled(right,1.25),true);ctx.stroke();}
        }else if(p.kind==='impactProngs'){
          ctx.translate(p.x,p.y);ctx.rotate(p.angle||0);ctx.globalAlpha=k;
          const r=p.r*(.7+.65*(1-k));
          for(const n of [-1,1]){ctx.beginPath();ctx.moveTo(r*.24,n*r*.36);ctx.lineTo(r*.65,n*r*.74);ctx.lineTo(r*.9,n*r*.91);ctx.lineTo(r*.66,n*r*.47);ctx.closePath();ctx.fillStyle=p.col;ctx.fill();ctx.strokeStyle='#fff8e7';ctx.lineWidth=.65;ctx.stroke();}
        }else if(['metalSpark','glassShard','splinter','materialChip'].includes(p.kind)){
          ctx.translate(p.x,p.y);ctx.rotate(p.kind==='metalSpark'?Math.atan2(p.vy,p.vx):p.rot+(p.max-p.life)*.16);ctx.fillStyle=p.col;ctx.strokeStyle='#fff8e7';ctx.lineWidth=.65;
          const r=p.r;ctx.beginPath();
          if(p.kind==='metalSpark'){ctx.moveTo(-r*3,0);ctx.lineTo(r*.8,-r*.45);ctx.lineTo(r*1.5,0);ctx.lineTo(r*.8,r*.45);}
          else if(p.kind==='glassShard'){ctx.moveTo(-r,-r*.5);ctx.lineTo(r*1.1,-r);ctx.lineTo(r*.2,r*1.3);}
          else if(p.kind==='splinter'){ctx.moveTo(-r*2,-r*.4);ctx.lineTo(r*1.8,-r*.65);ctx.lineTo(r,r*.55);ctx.lineTo(-r,r*.5);}
          else{ctx.moveTo(-r,-r);ctx.lineTo(r,-r*.6);ctx.lineTo(r*.5,r);ctx.lineTo(-r*.7,r*.6);}
          ctx.closePath();ctx.stroke();ctx.fill();
        }else if(p.kind==='hitCore'){
          ctx.translate(p.x,p.y);if(Number.isFinite(p.angle))ctx.rotate(p.angle);else ctx.scale(p.dir,1);
          const r=p.r*(.82+.30*(1-k)),long=r*(p.tier===3?1.5:1.12),wide=r*(p.tier===3?.72:.49);
          const light=ctx.createLinearGradient(-r,0,long,0);light.addColorStop(0,'rgba(113,69,152,.15)');light.addColorStop(.28,p.col);light.addColorStop(.55,'#fff9e7');light.addColorStop(1,'rgba(241,188,113,0)');
          ctx.globalAlpha=Math.min(1,k*1.25);ctx.fillStyle=light;
          ctx.beginPath();ctx.moveTo(-r,0);ctx.quadraticCurveTo(-r*.12,-wide*.19,r*.18,-wide);ctx.quadraticCurveTo(r*.18,-wide*.26,long,0);ctx.quadraticCurveTo(r*.18,wide*.26,r*.18,wide);ctx.quadraticCurveTo(-r*.12,wide*.19,-r,0);ctx.fill();
          ctx.globalAlpha=k*k;ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.ellipse(0,0,r*.30,Math.max(1,r*.09),0,0,Math.PI*2);ctx.fill();
          if(p.tier>=2){ctx.strokeStyle=p.col;ctx.lineWidth=1.25*k;ctx.globalAlpha=k*.75;for(const sign of [-1,1]){ctx.beginPath();ctx.moveTo(-r*.35,sign*r*.12);ctx.quadraticCurveTo(r*.02,sign*r*.58,r*.74,sign*r*.64);ctx.stroke();}}
        }else if(p.kind==='hitRay'){
          ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.vy,p.vx));const len=Math.hypot(p.vx,p.vy)*(1.15+k*.9);ctx.fillStyle=p.col;
          ctx.beginPath();ctx.moveTo(-len,0);ctx.quadraticCurveTo(-len*.30,-p.r*.38,0,-p.r);ctx.quadraticCurveTo(p.r*.8,-p.r*.5,p.r,0);ctx.quadraticCurveTo(p.r*.8,p.r*.5,0,p.r);ctx.quadraticCurveTo(-len*.30,p.r*.38,-len,0);ctx.fill();
        }else if(p.kind==='hitChip'){
          ctx.translate(p.x,p.y);ctx.rotate(p.rot+(p.max-p.life)*.21);ctx.fillStyle=p.col;ctx.beginPath();ctx.moveTo(-p.r*1.5,0);ctx.quadraticCurveTo(0,-p.r,p.r*1.5,0);ctx.quadraticCurveTo(0,p.r,-p.r*1.5,0);ctx.fill();
        }else if(p.kind==='hitWave'){
          ctx.translate(p.x,p.y);if(Number.isFinite(p.angle))ctx.rotate(p.angle);else ctx.scale(p.dir,1);const r=p.r*(.6+(1-k)*.8);ctx.beginPath();ctx.ellipse(0,0,r*.65,r,0,-1.15,1.15);ctx.strokeStyle='#8870c2';ctx.lineWidth=1.5*k;ctx.stroke();ctx.globalAlpha=k*.72;ctx.strokeStyle=p.col;ctx.beginPath();ctx.ellipse(0,0,r*.76,r*1.08,0,-1.02,1.02);ctx.lineWidth=1.05;ctx.stroke();ctx.globalAlpha=k*.48;ctx.strokeStyle='#b9d8f7';for(const sign of [-1,1]){ctx.beginPath();ctx.ellipse(0,0,r*.91,r*1.19,0,sign*.67-.18,sign*.67+.18);ctx.lineWidth=.8;ctx.stroke();}
        }else if(p.kind==="impactCut"){
          ctx.translate(p.x,p.y);ctx.scale(p.dir,1);const r=p.r*(1.05+(1-k)*.25);
          ctx.beginPath();ctx.moveTo(-r*.7,0);ctx.lineTo(-r*.12,-r*.21);ctx.lineTo(r*.65,-r*.7);ctx.lineTo(r*.33,-r*.12);ctx.lineTo(r*1.1,0);ctx.lineTo(r*.26,r*.13);ctx.lineTo(r*.58,r*.63);ctx.lineTo(-r*.18,r*.24);ctx.closePath();
          ctx.fillStyle=p.col;ctx.fill();ctx.strokeStyle="#fff5dd";ctx.lineWidth=.85;ctx.stroke();ctx.fillStyle="#fffaf1";ctx.beginPath();ctx.ellipse(r*.13,0,r*.28,1,0,0,Math.PI*2);ctx.fill();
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
        else if (p.kind === "dust") {const r=(p.r||4)*(1.5-k*.5);ctx.globalAlpha=k*k*.45;ctx.fillStyle=p.col;ctx.beginPath();ctx.ellipse(p.x,p.y,r*1.4,r*.55,Math.atan2(p.vy||0,p.vx||1)*.25,0,Math.PI*2);ctx.fill();}
        else { // Smooth, material-colored physical fragments instead of pixel squares.
          ctx.translate(p.x,p.y);ctx.rotate(p.rot||0);ctx.fillStyle=p.col;
          const r=p.kind==='glass'?3:2.5;ctx.beginPath();ctx.moveTo(-r,-r*.2);ctx.lineTo(r*.7,-r*.8);ctx.lineTo(r*.3,r*.75);ctx.closePath();ctx.fill();
          if(p.kind==='glass'){ctx.strokeStyle='#fff';ctx.lineWidth=.55;ctx.stroke();}
        }
        ctx.restore();
      }
      retainEffects(this.fx,"life",0,true,260);
    }
    drawPops(ctx, visible, synced=false) {
      for (const p of this.pops) {
        if(!synced)p.life--; if (!visible(p.room, p.x, p.y)) continue;
        const k = p.life / p.max, s = (1 + (1 - k) * 0.15) * p.scale;
        ctx.save(); ctx.globalAlpha = Math.min(1, k * 2.5); ctx.translate(p.x, p.y - (1 - k) * 18); ctx.scale(s, s); ctx.rotate(-0.06);
        ctx.font = '900 15px "Archivo Black", "Arial Black", sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.lineWidth = 4; ctx.strokeStyle = "#221c26"; ctx.strokeText(p.s, 0, 0); ctx.fillStyle = p.col; ctx.fillText(p.s, 0, 0);
        ctx.restore();
      }
      retainEffects(this.pops,"life",0,true);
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
        const r = C.areas[s.room]; if (!visRooms.some(v=>C.areaId(v.id)===s.room)) continue;
        if (s.room !== this.cam.room && !(r.outdoor && C.rooms[this.cam.room].outdoor)) continue;
        const full = s.kind === "full";
        // The new compositor grades the entire original scene once, including the
        // stopper. Avoid the old desaturation, duplicated character paint and brackets.
        if(this.settings.supernatural!==false&&FT.Supernatural?.gold&&s.room===this.cam.room&&world.stops.some(t=>t.room===s.room&&t.kind==="full"&&t.t>0)){
          for(const active of world.stops.filter(t=>t.room===s.room)){const f=world.fighter(active.owner);if(f&&visible(f.room,f.x,f.y)){ctx.save();ctx.strokeStyle="#f4c430";ctx.lineWidth=3;ctx.globalAlpha=.9;ctx.beginPath();ctx.arc(f.x,f.y-104,6,-Math.PI/2,-Math.PI/2+Math.PI*2*(active.t/active.max));ctx.stroke();ctx.restore();}}
          continue;
        }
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
        if(this.motionWorld!==world||this.motionTick!==world.tick)w.t++;
        if (w.room !== this.cam.room) continue;
        if ((w.kind === "full" && (this.settings.supernatural===false||!FT.Supernatural)) || w.kind === "mini") {
          const k = w.kind === "full" ? FT.TemporalCue.entryProgress(w.t) : w.t / 12;
          ctx.save(); ctx.globalAlpha = Math.max(0,1-k) * 0.65 * fl; ctx.strokeStyle = w.kind === "full" ? "#e9f0ff" : "#fff3dc"; ctx.lineWidth = 3 + (1 - k) * 6;
          ctx.beginPath(); ctx.arc(w.x, w.y, k * (w.kind === "full" ? 900 : 260), 0, 7); ctx.stroke(); ctx.restore();
        }
      }
      retainEffects(this.stopFx,"t",24,false);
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
      for(const e of world.residualTrails||[])for(const {r} of e.boxes){ctx.fillStyle='rgba(90,230,175,.20)';ctx.fillRect(r.x0,r.y0,r.x1-r.x0,r.y1-r.y0);ctx.strokeStyle='#82e8bf';ctx.strokeRect(r.x0,r.y0,r.x1-r.x0,r.y1-r.y0);}
      for (const p of world.props) { ctx.strokeStyle = p.armed ? "#ff9a3c" : "rgba(255,255,255,.4)"; ctx.strokeRect(p.x - p.w / 2, p.y - p.h, p.w, p.h); }
      ctx.restore();
    }
  }
  FT.Renderer = Renderer;
  // Bake visible rooms on demand. Full-campus prewarming allocated both enormous
  // facades and evicted nearby rooms during actual matches. No background bake.
})(globalThis);
