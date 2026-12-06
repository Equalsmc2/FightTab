/* Maple Junction campus: one continuous 2D cross-section.
   Coordinates: x grows east, y grows downward, ground floor surface y = 0.
   Rooms are regions of the same physical world, so doors, stairs, ladders,
   skylights and slam transfers are real geometry rather than teleports.
   Suncrest is built as an exact geometric mirror of Northfield (no layout
   advantage) and dressed with its own architecture, props and decor. */
(function (g) {
  "use strict";
  const FT = g.FT;

  /* Layered school plan. The campus is one 2D cross-section (layer 0). Compact
     interiors lie physically BEHIND it on deeper layers: they keep the same world x
     as the main-layer wall they sit behind and differ only by a per-layer y offset,
     so a doorway is a pure depth move (dx = 0, dy = layer offset). Layer offsets make
     collision/visibility islands (rooms never overlap in x,y); the plan helpers map
     any interior point back to the main-layer room it hides behind.
       layer 0 main combat layer   layer 1 background interiors   layer 2 maintenance / crawl */
  FT.Layers = {
    LAYERS: [{ id: 0, name: 'main', offset: 0 }, { id: 1, name: 'interior', offset: -2400 }, { id: 2, name: 'maintenance', offset: -3600 }],
    offset(layer) { return this.LAYERS[layer]?.offset ?? 0; },
    // Declarative space table. x is world x (== plan x). `portals[].hostX` is the world x of
    // the main-layer door; `portals[].x` the same door's offset inside the space.
    defs(c) {
      const out = [];
      // 1.19.90 (merged): both bathroom entrances sit beneath the return-stair landing, mirrored between schools, so the
      // host of the whole interior stack is the stairwell. The stack stays depth-aligned: x0 = entrance - 150.
      for (const hall of c.rooms.filter(r => r.theme === 'hall')) {
        const stair = c.rooms.find(r => r.school === hall.school && r.theme === 'stair');
        out.push({ key: 'bathroom', theme: 'bathroom', layer: 1, host: stair.id, school: hall.school, w: 900, h: 360,
          name: (hall.school === 1 ? 'Suncrest' : 'Northfield') + ' Bathroom', short: 'Bathroom',
          portals: [{ kind: 'door', hostX: stair.school === 1 ? stair.x1 - 510 : stair.x0 + 510, x: 150, width: 76 }] });
      }
      // Custodial closet: a cramped vertical room opening off the bathroom's far wall (same layer, no depth step).
      for (const b of out.filter(d => d.key === 'bathroom'))
        out.push({ key: 'custodial', theme: 'custodial', layer: 1, host: b.host, school: b.school, w: 600, h: 450, before: 'bathroom',
          name: (b.school === 1 ? 'Suncrest' : 'Northfield') + ' Custodial Closet', short: 'Custodial', portals: [] });
      // Maintenance layer (2): a duct above the closet and one above the bathroom, joined end to end.
      for (const b of out.filter(d => d.key === 'bathroom')) {
        const nm = b.school === 1 ? 'Suncrest' : 'Northfield';
        out.push({ key: 'duct-closet', theme: 'vent', layer: 2, host: b.host, school: b.school, over: 'custodial', h: 60, name: nm + ' Closet Duct', short: 'Duct', portals: [] });
        out.push({ key: 'duct-bath', theme: 'vent', layer: 2, host: b.host, school: b.school, over: 'bathroom', h: 60, name: nm + ' Junction Duct', short: 'Duct', portals: [] });
      }
      return out;
    },
    // Crawl-through grates: x is world x in every layer. `up` = where a standing fighter reaches the grate from below
    // (null: exit-only, too high to reach); `drop` = landing in the lower room; `ceiling` = world y of the grate in the lower room.
    ventDefs: [
      { id: 'closet', lower: 'custodial', duct: 'duct-closet', at: 270, reach: 300, ceilingH: 450 },
      { id: 'bath', lower: 'bathroom', duct: 'duct-bath', at: 220, reach: null, ceilingH: 360 },
      { id: 'hall', lower: 'hall', duct: 'duct-bath', at: 550, reach: null, ceilingH: null }
    ],
    build(c) {
      c.spaces = []; c.backgroundDoors = []; c.passages = []; c.vents = [];
      const defs = this.defs(c);
      for (const def of defs) {
        const host = c.rooms[def.host], p = def.portals[0], id = c.rooms.length, floor = this.offset(def.layer), nxt = def.before && c.spaces.find(s => s.id === def.before && s.host === def.host), over = def.over && c.spaces.find(s => s.id === def.over && s.host === def.host);
        if (over) def.w = over.x1 - over.x0;
        const x0 = over ? over.x0 : nxt ? nxt.x0 - def.w : p.hostX - p.x, opens = defs.some(o => o.before === def.key && o.host === def.host);
        const room = { id, name: def.name, short: def.short, school: def.school, theme: def.theme, x0, y0: floor - def.h, x1: x0 + def.w, y1: floor, outdoor: false, layer: def.layer, host: def.host, space: def.key };
        c.rooms.push(room); c.areas.push(room); c.areaList.push(room);
        c.spaces.push({ id: def.key, room: id, layer: def.layer, host: def.host, x0: room.x0, x1: room.x1, floor, portals: [] });
        if (def.theme === 'bathroom') this.bathroom(c, room, opens);
        if (def.theme === 'custodial') this.custodial(c, room);
        if (def.theme === 'vent') this.duct(c, room, def);
        if (def.theme === 'vent') { if (def.key === 'duct-bath') { const l = c.spaces.find(q => q.id === 'duct-closet' && q.host === def.host); c.passages.push({ id: c.passages.length, a: l.room, b: id, x: x0, y: floor, layer: def.layer }); c.spaces[c.spaces.length - 1].passages = [c.passages.length - 1]; l.passages = [c.passages.length - 1]; } }
        else if (nxt) { c.passages.push({ id: c.passages.length, a: id, b: nxt.room, x: nxt.x0, y: floor, layer: def.layer }); c.spaces[c.spaces.length - 1].passages = [c.passages.length - 1]; nxt.passages = [...(nxt.passages || []), c.passages.length - 1]; }
        else { c.backgroundDoors.push({ id: c.backgroundDoors.length, a: { room: host.id, x: p.hostX, y: host.y1 }, b: { room: id, x: x0 + p.x, y: floor }, width: p.width, layer: def.layer });
          c.spaces[c.spaces.length - 1].portals.push(c.backgroundDoors.length - 1); }
      }
      this.buildVents(c);
      return c;
    },
    buildVents(c) {
      for (const hall of c.rooms.filter(r => r.theme === 'stair')) { // host of each interior stack (the stairwell, see defs)
        const sp = k => c.spaces.find(q => q.id === k && q.host === hall.id);
        for (const d of this.ventDefs) {
          const lower = d.lower === 'hall' ? { room: hall.id, x0: sp('bathroom').x0, floor: hall.y1, ceil: hall.y0 } : { room: sp(d.lower).room, x0: sp(d.lower).x0, floor: sp(d.lower).floor, ceil: sp(d.lower).floor - d.ceilingH }, duct = sp(d.duct);
          // The exit-only grate drops into the host room on clear floor beside the landing (inside the duct's span).
          const x = d.lower === 'hall' ? sp('bathroom').x0 + 150 + (hall.school === 1 ? -120 : 180) : lower.x0 + d.at;
          c.vents.push({ id: c.vents.length, kind: 'grate', x, width: 56, host: hall.id,
            up: d.reach ? { room: lower.room, x, y: lower.floor - d.reach } : null, drop: { room: lower.room, x, y: lower.floor }, ceiling: lower.ceil,
            duct: { room: duct.room, x, y: duct.floor } });
        }
      }
    },
    // Low maintenance duct: floor, ceiling (60 high: a crawler (44 hitbox, ~51 drawn) fits snugly, a standing fighter cannot), closed outer ends.
    duct(c, room, def) {
      const x0 = room.x0, x1 = room.x1, floor = room.y1, top = floor - 60;
      const solid = (a, b, d, e, kind = 'wall') => c.solids.push({ x0: a, y0: b, x1: d, y1: e, mat: 'metal', kind, background: true });
      solid(x0, floor, x1, floor + 24, 'slab'); solid(x0, top - 24, x1, top, 'slab');
      if (def.key === 'duct-closet') solid(x0 - 24, top - 24, x0, floor + 24);
      else solid(x1, top - 24, x1 + 24, floor + 24);
    },
    // Compact bathroom shell: real floor, ceiling, walls, sink counter, two breakable stalls.
    bathroom(c, room, opensLeft) {
      const x0 = room.x0, floor = room.y1, id = room.id;
      const solid = (a, b, d, e, kind = 'wall') => c.solids.push({ x0: a, y0: b, x1: d, y1: e, mat: 'concrete', kind, background: true });
      if (!opensLeft) solid(x0 - 24, floor - 384, x0, floor + 24); solid(x0 + 900, floor - 384, x0 + 924, floor + 24);
      solid(x0, floor, x0 + 900, floor + 24, 'slab'); solid(x0, floor - 384, x0 + 900, floor - 360, 'slab');
      // Sink counter is a real platform, with the doorway landing kept clear.
      c.plats.push({ x0: x0 + 320, y0: floor - 76, x1: x0 + 530, y1: floor - 76, kind: 'ledge', background: true });
      for (const x of [x0 + 610, x0 + 740]) c.breakables.push({ id: c.breakables.length, x0: x, y0: floor - 148, x1: x + 12, y1: floor, mat: 'wood', kind: 'stall', a: id, b: id, hp: 70, background: true });
      c.props.push({ kind: 'trashcan', x: x0 + 270, y: floor, background: true }, { kind: 'can', x: x0 + 565, y: floor, background: true }, { kind: 'cone', variant: 'wet', x: x0 + 850, y: floor, background: true });
    },
    // Cramped vertical storage: blocking cart and crates split the floor, three zig-zag shelves climb toward a ceiling vent bay.
    custodial(c, room) {
      const x0 = room.x0, floor = room.y1, id = room.id, top = floor - 474;
      const solid = (a, b, d, e, kind = 'wall') => c.solids.push({ x0: a, y0: b, x1: d, y1: e, mat: 'concrete', kind, background: true });
      solid(x0 - 24, top, x0, floor + 24); solid(x0, floor, x0 + 600, floor + 24, 'slab'); solid(x0, top, x0 + 600, top + 24, 'slab');
      solid(x0 + 588, top, x0 + 612, floor - 124);  // lintel over the doorway (the wall shared with the bathroom)
      for (const [a, b, y] of [[200, 350, 100], [390, 530, 200], [210, 350, 300]]) c.plats.push({ x0: x0 + a, y0: floor - y, x1: x0 + b, y1: floor - y, kind: 'ledge', background: true });
      for (const x of [56, 108]) c.breakables.push({ id: c.breakables.length, x0: x0 + x, y0: floor - 56, x1: x0 + x + 52, y1: floor, mat: 'wood', kind: 'crate', a: id, b: id, hp: 60, background: true });
      c.breakables.push({ id: c.breakables.length, x0: x0 + 36, y0: floor - 150, x1: x0 + 48, y1: floor, mat: 'wood', kind: 'stall', a: id, b: id, hp: 90, background: true });
      c.props.push({ kind: 'cart', x: x0 + 475, y: floor, background: true }, { kind: 'cone', variant: 'wet', x: x0 + 550, y: floor, background: true },
        { kind: 'toolbox', x: x0 + 270, y: floor - 100, background: true }, { kind: 'paint', x: x0 + 480, y: floor - 200, background: true }, { kind: 'can', x: x0 + 435, y: floor - 200, background: true },
        { kind: 'trashcan', x: x0 + 185, y: floor, background: true });
    },
    // The main-layer room a space hides behind, and an interior point seen in host coordinates.
    hostOf(c, room) { return c.rooms[room]?.host ?? room; },
    toHost(c, room, x, y) { const r = c.rooms[room]; return r && r.layer ? { room: r.host, x, y: y - r.y1 + c.rooms[r.host].y1 } : { room, x, y }; },
    // Authoring-time consistency check (used by the test suite).
    validate(c) {
      const bad = [], spans = {};
      for (const sp of c.spaces || []) {
        const list = spans[sp.layer] ??= [];
        for (const o of list) if (sp.x0 < o.x1 && sp.x1 > o.x0) bad.push(`overlap ${sp.id}@${sp.room} ${o.id}@${o.room}`);
        list.push(sp);
      }
      // Reachability: every space must connect to a depth portal directly or through passages.
      const adj = {}; for (const p of c.passages || []) { (adj[p.a] ??= []).push(p.b); (adj[p.b] ??= []).push(p.a); }
      for (const v of c.vents || []) { (adj[v.drop.room] ??= []).push(v.duct.room); (adj[v.duct.room] ??= []).push(v.drop.room); if (c.rooms[v.duct.room].x0 > v.x || c.rooms[v.duct.room].x1 < v.x) bad.push(`vent ${v.id} outside its duct`); if (c.rooms[v.drop.room].x0 > v.x || c.rooms[v.drop.room].x1 < v.x) bad.push(`vent ${v.id} outside its room`); }
      const reach = new Set((c.spaces || []).filter(sp => sp.portals.length).map(sp => sp.room)), q = [...reach];
      while (q.length) for (const n of adj[q.pop()] || []) if (!reach.has(n)) { reach.add(n); q.push(n); }
      for (const sp of c.spaces || []) if (!reach.has(sp.room)) bad.push(`unreachable ${sp.id}`);
      for (const p of c.passages || []) { const A = c.rooms[p.a], B = c.rooms[p.b]; if (A.x1 !== B.x0 || A.y1 !== B.y1 || p.x !== B.x0) bad.push(`passage ${p.id} not on a shared wall at one floor`); }
      for (const d of c.backgroundDoors || []) {
        if (d.a.x !== d.b.x) bad.push(`door ${d.id} not depth-aligned`);
        if (c.rooms[d.a.room].layer) bad.push(`door ${d.id} host is not main layer`);
      }
      return bad;
    }
  };

  // Background rooms are physically anchored spaces behind the main layer (see FT.Layers),
  // each a compact collision/visibility island. All simulation runs in the same World;
  // a doorway moves an actor by the portal's (0, layer offset) depth step.
  FT.BackgroundDoors = {
    install(c) {
      FT.Layers.build(c);c.backgroundDoorLeaves=[];
      // One physical state per paired door, two face-on projections. A normal
      // cutaway door's width is the wall thickness, not the leaf's face width.
      for(const d of c.backgroundDoors)for(const [a,z] of [[d.a,d.b],[d.b,d.a]])c.backgroundDoorLeaves.push({id:d.id,background:true,room:a.room,a:a.room,b:z.room,school:c.rooms[a.room].school,x0:a.x-d.width/2,x1:a.x+d.width/2,y0:a.y-c.DOOR_H,y1:a.y});
      c.backgroundDoorPrimary=c.backgroundDoorLeaves.filter((l,i)=>i%2===0);
      c.backgroundDoorRooms=Object.fromEntries(c.backgroundDoors.flatMap(d=>[[d.a.room,true],[d.b.room,true]]));
      return c;
    },
    near(w,b) {
      if(FT.campus.track)return null;
      for(const d of FT.campus.backgroundDoors||[])for(const [a,z] of [[d.a,d.b],[d.b,d.a]])
        if(b.room===a.room&&Math.abs(b.x-a.x)<=d.width/2&&b.y<=a.y+8&&b.y>=a.y-100)return {d,a,z};
      return null;
    },
    leaf(link){return (FT.campus.backgroundDoorLeaves||[]).find(l=>l.id===link.d.id&&l.room===link.a.room);},
    transfer(w,b,link,impact=false) {
      if(!link||b.dead||b.frozen||b.hitstop>0||b.heldBy||b.carrier||w.tick<(b.bgLock||0)||w.roomLocked(b.room))return false;
      const {a,z,d}=link,dx=z.x-a.x,dy=z.y-a.y;
      // Refuse an occupied landing instead of embedding actors in furniture.
      const nx=b.x+dx,ny=b.y+dy,bw=b.w||12,bh=b.h||12;
      if(w.blockers(b,nx-bw/2+.5,ny-bh+.5,nx+bw/2-.5,ny-.5,[]).length)return false;
      const leaf=this.leaf(link),st=leaf&&w.doorState(leaf);
      if(!leaf||!st)return false;
      if(impact&&(w.roomLocked(leaf.a)||w.roomLocked(leaf.b)))return false;
      if(impact&&(b.y-(b.h||12)<leaf.y0-6||b.y>leaf.y1+16||b.w>link.d.width+8))return false;
      if(impact&&st.state==='closed'){
        if(!w.trySlam(b,leaf,Math.sign(b.vx)||b.face||1,true))return false;
      }else if(!impact&&st.state==='closed')w.openDoor(leaf,b);
      const moved=new Set(),move=o=>{if(!o||moved.has(o))return;moved.add(o);o.x+=dx;o.y+=dy;o.room=z.room;o.bgLock=w.tick+(impact?24:12);o.bgRequest=null;o.ground=null;o.bgTransit={tick:w.tick,dx,dy,from:a.room,to:z.room,depth:!impact&&o===b,duration:Math.abs(b.vx)>12?5:10};
        // Coordinate histories must never become a hit sweep across the campus.
        for(const k of ['blitzPrev','yoVisual'])if(o[k])o[k]=null;
        // An intentional paired doorway is a coordinate rebase, not a lost cadence.
        if(o.char==='dummy'&&o.woodChain&&o.woodBeatRoom===a.room)o.woodBeatRoom=z.room;
        if(o.rx!==undefined){o.rx=o.x;o.ry=o.y;}
        if(o.safeRoom!==undefined){o.safeRoom=z.room;o.safeX=o.x;o.safeY=o.y;}
      };
      move(b);
      if(b.carry){const held=b.carry.type==='prop'?w.prop(b.carry.id):b.carry.type==='cushion'?w.cushions.find(c=>c.id===b.carry.id):w.fighter(b.carry.id);move(held);}
      for(const o of [...w.props,...w.fighters,...w.banners,...w.cushions])if(o!==b&&(o.carrier===b.id||o.heldBy===b.id||o.target===b.id))move(o);
      for(const c of w.cushions)if(c.prop&&moved.has(w.prop(c.prop))||c.target&&moved.has(w.fighter(c.target)))move(c);
      for(const flag of w.banners)if(flag.carrier&&moved.has(w.fighter(flag.carrier)))move(flag);
      // Open/closed, glass and damage are shared by both sides; no separate timer.
      w.ev('backgroundDoor',{id:b.id,room:z.room,x:b.x,y:b.y,door:d.id});
      return true;
    },
    voluntary(w,f){return this.transfer(w,f,this.near(w,f));},
    // Short, interruptible reach/turn for deliberate slow entry. The actual
    // room transfer still uses the same momentum-preserving rebasing routine.
    request(w,f){
      const link=this.near(w,f);if(!link||f.bgRequest||f.frozen||f.hitstop>0||w.tick<(f.bgLock||0)||w.roomLocked(f.room))return false;
      if(Math.abs(f.vx)>12||f.carry||f.banner>=0||f.state!=='stand')return this.transfer(w,f,link);
      const leaf=this.leaf(link),st=w.doorState(leaf);
      if(st.state==='broken'||st.state==='open'||st.state==='swing')return this.transfer(w,f,link);
      const nx=f.x+link.z.x-link.a.x,ny=f.y+link.z.y-link.a.y;
      if(w.blockers(f,nx-f.w/2+.5,ny-f.h+.5,nx+f.w/2-.5,ny-.5,[]).length)return false;
      f.bgRequest={id:link.d.id,room:f.room,tick:w.tick,until:w.tick+FT.DEPTH_REACH+FT.DEPTH_WALK};
      w.openDoor(leaf,f);return true;
    },
    advance(w){
      for(const f of w.fighters){const q=f.bgRequest;if(!q)continue;
        const link=this.near(w,f);
        if(!link||link.d.id!==q.id||f.room!==q.room||f.frozen||f.hitstop>0||f.heldBy||f.dead||f.state!=='stand'){f.bgRequest=null;continue;}
        if(w.tick>=q.until){f.bgRequest=null;this.transfer(w,f,link);}
      }
    },
    aimThrow(w,f,b,v){
      if(v>=0||!b)return false;const link=this.near(w,f);if(!link)return false;
      b.bgAim={id:link.d.id,room:link.a.room,until:w.tick+18};
      if(this.transfer(w,b,link,true)){b.bgAim=null;return true;}return false;
    },
    capture(w){
      const out=new Map(),rooms=FT.campus.backgroundDoorRooms;
      if(FT.campus.track||!rooms)return out;
      const capture=b=>{if(rooms[b.room]&&!b.dead&&!b.frozen&&!b.carrier&&!b.heldBy&&w.tick>=(b.bgLock||0))out.set(b,{x:b.x,y:b.y});};
      w.fighters.forEach(capture);w.props.forEach(capture);w.cushions.forEach(capture);w.banners.forEach(capture);return out;
    },
    step(w,before){
      if(FT.campus.track)return;
      for(const b of before.keys()){
        if(b.dead||b.frozen||b.carrier||b.heldBy||w.tick<(b.bgLock||0))continue;
        const aimed=b.bgAim&&b.bgAim.room===b.room&&b.bgAim.until>=w.tick;
        const forced=b.seat===undefined?aimed:(!b.bodyThrow||aimed)&&FT.Fighter.inHitstun(b)&&Math.hypot(b.vx,b.vy)>=8;
        if(!forced)continue;
        const old=before.get(b)||b;
        for(const d of FT.campus.backgroundDoors||[])for(const [a,z] of [[d.a,d.b],[d.b,d.a]]){
          if(b.room!==a.room||b.y>a.y+8||b.y<a.y-100||(aimed&&b.bgAim.id!==d.id))continue;
          if(Math.min(old.x,b.x)<=a.x+d.width/2&&Math.max(old.x,b.x)>=a.x-d.width/2){if(this.transfer(w,b,{d,a,z},true))b.bgAim=null;break;}
        }
      }
    }
  };

  // ---- Crawl-through ventilation (layer 2). Slow, physical, one fighter at a time; nothing is carried in.
  FT.VENT_REACH = 6; FT.VENT_HOIST = 10; FT.VENT_HANG = 7; FT.CRAWL_SPEED = 4.0; FT.AMBUSH_TICKS = 50; FT.AMBUSH_BONUS = 1.3;
  FT.Vents = {
    // up: standing on the ledge under an entry grate. down: crawling under any grate (drop to the room below).
    near(w, f) {
      for (const v of FT.campus.vents || []) {
        if (f.state === 'stand' && v.up && f.grounded && f.room === v.up.room && Math.abs(f.x - v.x) < 26 && Math.abs(f.y - v.up.y) < 6) return { v, dir: 'up' };
        if (f.state === 'crawl' && f.room === v.duct.room && Math.abs(f.x - v.x) < 26) return { v, dir: 'down' };
      }
      return null;
    },
    request(w, f) {
      const n = this.near(w, f);
      if (!n || f.ventAct || f.frozen || f.hitstop > 0 || w.tick < (f.bgLock || 0) || w.roomLocked(f.room)) return false;
      if (n.dir === 'up' && (f.carry || f.banner >= 0 || f.holdId)) { w.ev('ventdeny', { id: f.id, x: f.x, y: f.y, room: f.room }); return true; }
      const T = n.dir === 'up' ? FT.VENT_REACH + FT.VENT_HOIST : FT.VENT_HANG;
      f.ventAct = { id: n.v.id, dir: n.dir, tick: w.tick, until: w.tick + T, room: f.room };
      FT.Fighter.setState(f, 'vent'); f.vx = f.vy = 0; f.face = f.face || 1;
      w.ev('ventstart', { id: f.id, x: f.x, y: f.y, room: f.room, dir: n.dir });
      return true;
    },
    // Runs every tick before fighters act: ends or cancels climbs.
    advance(w) {
      for (const f of w.fighters) {
        const q = f.ventAct; if (!q) continue;
        const v = FT.campus.vents[q.id];
        if (!v || f.state !== 'vent' || f.room !== q.room || f.frozen || f.dead || f.heldBy || f.hitstop > 0 && w.tick < q.until - 1) { f.ventAct = null; if (f.state === 'vent') FT.Fighter.setState(f, q.dir === 'up' ? 'stand' : 'crawl'); continue; }
        if (w.tick >= q.until) { f.ventAct = null; this.transfer(w, f, v, q.dir); }
      }
    },
    transfer(w, f, v, dir) {
      const from = f.room, oldY = f.y;
      const rect = dir === 'up' ? { x0: v.x - 28, x1: v.x + 28, y0: v.ceiling, y1: v.ceiling + 24 } : { x0: v.x - 28, x1: v.x + 28, y0: v.duct.y - 60, y1: v.duct.y - 40 };
      if (dir === 'up') { f.room = v.duct.room; f.y = v.duct.y; f.grounded = true; f.vy = 0; FT.Fighter.setState(f, 'crawl'); }
      else { f.room = v.drop.room; f.y = v.ceiling + f.h + 2; f.grounded = false; f.vy = 1.5; FT.Fighter.setState(f, 'air'); }
      f.x = v.x; f.vx = 0; f.ground = null; f.crouch = false; f.bgLock = w.tick + 14; f.bgRequest = null; f.crawlT = 0;
      f.bgTransit = { tick: w.tick, dx: 0, dy: f.y - oldY, from, to: f.room, depth: true, vent: true, duration: FT.DEPTH_TICKS, rect };
      for (const k of ['blitzPrev', 'yoVisual']) if (f[k]) f[k] = null;
      if (f.rx !== undefined) { f.rx = f.x; f.ry = f.y; }
      if (f.safeRoom !== undefined) { f.safeRoom = f.room; f.safeX = f.x; f.safeY = f.y; }
      if (dir === 'down') f.ambushT = w.tick + FT.AMBUSH_TICKS;   // ceiling ambush: the first hit shortly after dropping out hits harder
      w.ev('ventpass', { id: f.id, x: f.x, y: f.y, room: f.room, dir });
    }
  };
  FT.DEPTH_TICKS = 14; FT.DEPTH_REACH = 5; FT.DEPTH_WALK = 7;
  const H = 540, T = 24, WT = 40, SKY = -1640, DOOR_H = 124;
  const N = { // north half x layout (Suncrest mirrors it)
    w0: 0, gym0: 40, gym1: 1240, hall0: 1280, hall1: 2400, st0: 2440, st1: 3200,
    cl0: 3240, cl1: 4360, ext1: 4400, court1: 5440
  };
  const STREET = 1640, TOTAL = N.court1 * 2 + STREET; // 12520
  const G = N.gym0, HL = N.hall0, ST = N.st0, CL = N.cl0, EX = N.ext1;
  const ROOF_Y = -2 * H, UP_Y = -H;

  function build() {
    const rooms = [], solids = [], plats = [], doors = [], breakables = [], ladders = [], lifts = [],
      switches = [], anchors = [], decor = [], props = [], nav = { nodes: [], edges: [] }, spawns = [[], []], stands = [];
    const R = (name, short, school, theme, x0, y0, x1, y1, outdoor = false) => {
      rooms.push({ id: rooms.length, name, short, school, theme, x0, y0, x1, y1, outdoor }); return rooms.length - 1;
    };
    // North rooms (ids 0..7), street (8), south rooms filled by mirroring (9..16).
    const nRooms = [
      ["Northfield Gym", "N Gym", "gym", N.gym0, -(2 * H - T), N.gym1, 0],
      ["Main Hall", "Hall", "hall", N.hall0, -(H - T), N.hall1, 0],
      ["Library", "Library", "library", N.hall0, -(2 * H - T), N.hall1, UP_Y],
      ["North Stairwell", "N Stairs", "stair", N.st0, -(2 * H - T), N.st1, 0],
      ["Classroom 114", "Classroom", "classroom", N.cl0, -(H - T), N.cl1, 0],
      ["Robotics Lab", "Robotics", "robotics", N.cl0, -(2 * H - T), N.cl1, UP_Y],
      ["Northfield Roof", "N Roof", "roof", N.w0, SKY, N.ext1, ROOF_Y],
      ["Owl Courtyard", "Courtyard", "courtyard", N.ext1, SKY, N.court1, 0]
    ];
    const sNames = [
      ["Suncrest Gym", "S Gym", "gym"], ["Commons", "Commons", "hall"], ["Arts Wing", "Arts", "library"],
      ["South Stairwell", "S Stairs", "stair"], ["Cafeteria", "Cafeteria", "classroom"], ["Band Room", "Band", "robotics"],
      ["Suncrest Roof", "S Roof", "roof"], ["Sun Court", "Sun Court", "courtyard"]
    ];
    nRooms.forEach(r => R(r[0], r[1], 0, r[2], r[3], r[4], r[5], r[6], r[2] === "roof" || r[2] === "courtyard"));
    R("Maple Street", "Street", -1, "street", N.court1, SKY, N.court1 + STREET, 0, true);
    for (let i = 7; i >= 0; i--) {
      const r = rooms[i], s = sNames[i];
      R(s[0], s[1], 1, s[2], TOTAL - r.x1, r.y0, TOTAL - r.x0, r.y1, r.outdoor);
    }
    const mirrorRoom = id => (id === 8 ? 8 : id < 8 ? 16 - id : 16 - id);

    // ---- North half geometry (school = 0). Each entry is mirrored for Suncrest.
    const half = { solids: [], plats: [], doors: [], breakables: [], ladders: [], lifts: [], switches: [], anchors: [], decor: [], props: [], nodes: [], edges: [] };
    const S = (x0, y0, x1, y1, mat = "brick", kind = "wall") => half.solids.push({ x0, y0, x1, y1, mat, kind });
    const P = (x0, y0, x1, y1, kind = "ledge") => half.plats.push({ x0, y0, x1, y1, kind });
    const D = (x0, floorY, a, b, label) => half.doors.push({ x0, x1: x0 + WT, y0: floorY - DOOR_H, y1: floorY, a, b, label });
    const Bk = (x0, y0, x1, y1, mat, kind, a, b, hp) => half.breakables.push({ x0, y0, x1, y1, mat, kind, a, b, hp });
    const A = (x, y, kind = "fixture") => half.anchors.push({ x, y, kind });
    const Dc = (room, kind, x, y, w, h, extra = {}) => half.decor.push(Object.assign({ room, kind, x, y, w, h }, extra));
    const Pr = (kind, x, y = 0, variant) => half.props.push({ kind, x, y, variant });
    // A wall with door openings at the given floor levels.
    function wall(x0, levels, top = ROOF_Y, mat = "brick") {
      // levels: floor y values that have a door. Build solid segments between openings.
      const openings = levels.map(f => [f - DOOR_H, f]).sort((p, q) => p[0] - q[0]);
      let y = top;
      for (const [o0, o1] of openings) {
        if(o0>y)S(x0,y,x0+WT,o0,mat);
        y=o1;
      }
      if (y < 0) S(x0, y, x0 + WT, 0, mat);
    }
    // Ground (bedrock) under everything is added once for the whole world below.
    // Exterior west wall and roof parapet.
    S(N.w0 - 200, ROOF_Y, N.gym0, 0, "brick", "edge");
    S(N.w0 - 200, SKY - 400, N.w0, ROOF_Y, "air", "bound");
    // Roof slab over the building (gaps for skylight and stair hatch).
    const skyX0 = G + 560, skyX1 = G + 720, hatchX0 = ST + 330, hatchX1 = ST + 410;
    S(N.w0, ROOF_Y, skyX0, ROOF_Y + T, "concrete", "slab");
    Bk(skyX0, ROOF_Y, skyX1, ROOF_Y + T, "glass", "skylight", 6, 0, 70);
    S(skyX1, ROOF_Y, hatchX0, ROOF_Y + T, "concrete", "slab");
    S(hatchX1, ROOF_Y, N.ext1, ROOF_Y + T, "concrete", "slab");
    S(N.w0 - 200, ROOF_Y - 26, N.w0 + 14, ROOF_Y, "concrete", "parapet");
    // Walls.
    wall(N.gym1, [0, UP_Y],ROOF_Y,"brick");
    wall(N.hall1, [0, UP_Y],ROOF_Y,"brick");
    wall(N.st1, [0, UP_Y],ROOF_Y,"brick");
    // Exterior east wall: ground door, a high window, and an upper fire-escape door.
    const winY0 = -330, winY1 = -200;
    S(N.cl1, ROOF_Y + T, N.cl1 + WT, UP_Y - DOOR_H, "brick");
    S(N.cl1, UP_Y, N.cl1 + WT, winY0, "brick");
    Bk(N.cl1, winY0, N.cl1 + WT, winY1, "glass", "window", 4, 7, 45);
    S(N.cl1, winY1, N.cl1 + WT, -DOOR_H, "brick");
    D(N.gym1, 0, 0, 1, "Main Hall"); D(N.gym1, UP_Y, 0, 2, "Library");
    D(N.hall1, 0, 1, 3, "Stairwell"); D(N.hall1, UP_Y, 2, 3, "Stairwell");
    D(N.st1, 0, 3, 4, "Classroom"); D(N.st1, UP_Y, 3, 5, "Robotics");
    D(N.cl1, 0, 4, 7, "Courtyard"); D(N.cl1, UP_Y, 5, 7, "Fire escape");
    // Upper floor slabs (gym is double height, stairwell has an open walkway).
    const patch0 = HL + 560, patch1 = HL + 700, lift0 = CL + 900, lift1 = CL + 1020;
    S(N.hall0, UP_Y, patch0, UP_Y + T, "concrete", "slab");
    Bk(patch0, UP_Y, patch1, UP_Y + T, "wood", "floor", 2, 1, 90);
    S(patch1, UP_Y, N.hall1, UP_Y + T, "concrete", "slab");
    S(N.hall1, UP_Y, N.st0, UP_Y + T, "concrete", "slab");
    S(N.st1, UP_Y, N.cl0, UP_Y + T, "concrete", "slab");
    S(N.cl0, UP_Y, lift0, UP_Y + T, "concrete", "slab");
    S(lift1, UP_Y, N.cl1, UP_Y + T, "concrete", "slab");
    S(N.cl1, UP_Y, N.ext1, UP_Y + T, "concrete", "slab");
    // Gym: bleachers up to a balcony that leads to the Library door.
    P(G + 440, 0, G + 980, UP_Y, "bleachers");
    P(G + 980, UP_Y, N.gym1, UP_Y, "balcony");
    P(G + 90, -250, G + 250, -250, "hoop");
    A(G + 180, -300, "hoop"); A(G + 600, -880, "light"); A(G + 980, -880, "light"); A(G + 330, -620, "rope");
    // Hall: trophy case top and lights.
    P(HL + 340, -150, HL + 500, -150, "trophy");
    A(HL + 200, -470, "light"); A(HL + 560, -470, "light"); A(HL + 920, -470, "light");
    // Library: shelf tops and a reading loft.
    P(HL + 60, -690, HL + 240, -690, "shelf"); P(HL + 840, -700, HL + 1080, -700, "loft");
    A(HL + 460, -1000, "chandelier"); A(HL + 960, -1000, "light");
    // Stairwell: grand stair up to an open walkway; ladder through the roof hatch.
    // Compact return stair: climb outwards, turn on a full landing, climb back.
    P(ST + 90, 0, ST + 450, -270, "stairs");
    P(ST + 450, -270, ST + 570, -270, "stairlanding");
    P(ST + 90, UP_Y, ST + 450, -270, "stairs");
    P(N.st0, UP_Y, N.st1, UP_Y, "walkway");
    half.ladders.push({ x0: hatchX0 + 22, x1: hatchX1 - 22, y0: ROOF_Y - 4, y1: UP_Y, kind: "hatch" });
    A(ST + 180, -980, "pipe"); A(N.st1 - 180, -980, "pipe"); A(ST + 380, -300, "rail");
    // Classroom / robotics: freight lift between floors.
    half.lifts.push({ x0: lift0, x1: lift1, yTop: UP_Y, yBot: 0, y: 0, rooms: [4, 5] });
    half.switches.push({ x: lift0 - 50, y: 0, lift: 0, room: 4 }); half.switches.push({ x: lift0 - 50, y: UP_Y, lift: 0, room: 5 });
    P(CL + 80, -130, CL + 220, -130, "counter");
    P(CL + 280, UP_Y - 90, CL + 500, UP_Y - 90, "bench");
    A(CL + 380, -470, "projector"); A(CL + 680, -1000, "crane"); A(CL + 180, -1000, "crane");
    // Courtyard: fire escape, ladder to roof, bench, tree.
    P(EX, UP_Y, EX + 110, UP_Y, "fire");
    P(EX + 110, 0, EX + 440, -270, "firestairs");
    P(EX + 440, -270, EX + 550, -270, "firelanding");
    P(EX + 110, UP_Y, EX + 440, -270, "firestairs");
    half.ladders.push({ x0: N.ext1 + 14, x1: N.ext1 + 44, y0: ROOF_Y - 4, y1: UP_Y, kind: "fire" });
    // Courtyard tables are movable physical props, not duplicate fixed platforms.
    P(EX + 840, -300, EX + 1000, -300, "tree");
    A(EX + 85, UP_Y - 70, "rail"); A(EX + 920, -360, "branch"); A(N.court1 - 60, -620, "flag");
    // Roof: HVAC block and antenna.
    S(HL + 200, ROOF_Y - 90, HL + 450, ROOF_Y, "metal", "hvac");
    P(HL + 900, ROOF_Y - 150, HL + 1060, ROOF_Y - 150, "tank");
    A(HL + 320, ROOF_Y - 260, "antenna"); A(CL + 380, ROOF_Y - 230, "antenna"); A(G + 900, ROOF_Y - 200, "rooflight");

    // Navigation graph (authored for the north half; mirrored).
    const nodes = half.nodes, edges = half.edges;
    const nd = (id, x, y, room) => nodes.push({ id, x, y, room });
    const ed = (a, b, type, cost) => edges.push({ a, b, type, cost });
    nd("gymW", G + 210, 0, 0); nd("gymE", N.gym1 - 40, 0, 0); nd("gymBl", G + 460, 0, 0); nd("gymBal", G + 1000, UP_Y, 0); nd("gymBalE", N.gym1 - 40, UP_Y, 0);
    nd("hallW", HL + 40, 0, 1); nd("hallE", N.hall1 - 40, 0, 1); nd("hallMid", HL + 630, 0, 1);
    nd("libW", HL + 40, UP_Y, 2); nd("libE", N.hall1 - 40, UP_Y, 2); nd("libPatch", HL + 630, UP_Y, 2);
    nd("stGW", ST + 40, 0, 3); nd("stGE", N.st1 - 40, 0, 3); nd("stBot", ST + 70, 0, 3); nd("stTurn", ST + 485, -270, 3); nd("stTop", ST + 78, UP_Y, 3);
    nd("stUW", ST + 40, UP_Y, 3); nd("stUE", N.st1 - 40, UP_Y, 3); nd("stLad", ST + 370, UP_Y, 3);
    nd("clW", CL + 40, 0, 4); nd("clE", N.cl1 - 40, 0, 4); nd("clLift", CL + 960, 0, 4);
    nd("robW", CL + 40, UP_Y, 5); nd("robE", N.cl1 - 40, UP_Y, 5); nd("robLift", CL + 960, UP_Y, 5);
    nd("roofHatch", ST + 370, ROOF_Y, 6); nd("roofSky", G + 640, ROOF_Y, 6); nd("roofE", N.cl1 + 20, ROOF_Y, 6);
    nd("crW", EX + 40, 0, 7); nd("crFe", EX + 90, 0, 7); nd("crTurn", EX + 475, -270, 7); nd("crFeTop", EX + 98, UP_Y, 7); nd("crLad", EX + 29, UP_Y, 7); nd("crE", N.court1 - 40, 0, 7);
    // walk edges inside rooms
    ed("gymW", "gymBl", "walk"); ed("gymBl", "gymE", "walk"); ed("gymBl", "gymBal", "walk"); ed("gymBal", "gymBalE", "walk");
    ed("gymW", "gymE", "walk");
    ed("hallW", "hallMid", "walk"); ed("hallMid", "hallE", "walk");
    ed("libW", "libPatch", "walk"); ed("libPatch", "libE", "walk");
    ed("stGW", "stBot", "walk"); ed("stBot", "stGE", "walk"); ed("stBot", "stTurn", "stair"); ed("stTurn", "stTop", "stair"); ed("stTop", "stUE", "walk");
    ed("stUW", "stTop", "walk"); ed("stUW", "stLad", "walk"); ed("stLad", "stTop", "walk");
    ed("clW", "clLift", "walk"); ed("clLift", "clE", "walk");
    ed("robW", "robLift", "walk"); ed("robLift", "robE", "walk");
    ed("roofSky", "roofHatch", "walk"); ed("roofHatch", "roofE", "walk");
    ed("crW", "crFe", "walk"); ed("crFe", "crTurn", "stair"); ed("crTurn", "crFeTop", "stair"); ed("crFeTop", "crLad", "walk"); ed("crFe", "crE", "walk");
    // drops (one-way down)
    ed("stUW", "stGW", "drop"); ed("gymBal", "gymBl", "drop");
    // doors (bidirectional)
    ed("gymE", "hallW", "door"); ed("gymBalE", "libW", "door"); ed("hallE", "stGW", "door"); ed("libE", "stUW", "door");
    ed("stGE", "clW", "door"); ed("stUE", "robW", "door"); ed("clE", "crW", "door"); ed("robE", "crFeTop", "door");
    // ladders, lift, skylight/patch (conditional, checked at runtime)
    ed("stLad", "roofHatch", "ladder"); ed("crLad", "roofE", "ladder");
    ed("clLift", "robLift", "lift");
    ed("roofSky", "gymW", "skylight"); ed("libPatch", "hallMid", "patch");

    // Decor (render-only) — school-specific dressing applied per side below.
    // Props and decor are added by dress() for each side.
    // Spawn points and banner stand.
    const spawnN = [80, 160, 260, 340, 420, 120, 200, 300].map(x => ({ x: G + x, y: 0 }));
    const standN = { x: G + 190, y: 0 };

    // ---- assemble world: north as-is, south mirrored.
    const mx = x => TOTAL - x;
    const mrect = o => Object.assign({}, o, { x0: mx(o.x1), x1: mx(o.x0) });
    const mplat = p => ({ x0: mx(p.x1), y0: p.y1, x1: mx(p.x0), y1: p.y0, kind: p.kind });
    for (const side of [0, 1]) {
      const map = side ? mrect : o => Object.assign({}, o);
      const rid = side ? mirrorRoom : r => r;
      half.solids.forEach(s => solids.push(map(s)));
      half.plats.forEach(p => plats.push(side ? mplat(p) : { ...p }));
      half.doors.forEach(d => {
        const o = map(d); o.a = rid(d.a); o.b = rid(d.b);
        if (side) { const t = o.a; o.a = o.b; o.b = t; }
        o.label = d.label; o.id = doors.length; o.school = side; doors.push(o);
      });
      half.breakables.forEach(b => { const o = map(b); o.a = rid(b.a); o.b = rid(b.b); o.id = breakables.length; breakables.push(o); });
      half.ladders.forEach(l => ladders.push(map(l)));
      half.lifts.forEach(l => { const o = map(l); o.rooms = l.rooms.map(rid); o.id = lifts.length; lifts.push(o); });
      half.switches.forEach(s => switches.push({ x: side ? mx(s.x) : s.x, y: s.y, lift: s.lift + side, room: rid(s.room), id: switches.length }));
      half.anchors.forEach(a => anchors.push({ x: side ? mx(a.x) : a.x, y: a.y, kind: a.kind }));
      half.nodes.forEach(n => nav.nodes.push({ id: (side ? "S." : "N.") + n.id, x: side ? mx(n.x) : n.x, y: n.y, room: rid(n.room) }));
      half.edges.forEach(e => nav.edges.push({ a: (side ? "S." : "N.") + e.a, b: (side ? "S." : "N.") + e.b, type: e.type }));
      spawns[side] = spawnN.map(p => ({ x: side ? mx(p.x) : p.x, y: p.y }));
      stands[side] = { x: side ? mx(standN.x) : standN.x, y: 0, team: side };
    }
    // Bedrock and world east edge.
    solids.push({ x0: -400, y0: 0, x1: TOTAL + 400, y1: 400, mat: "ground", kind: "ground" });
    solids.push({ x0: TOTAL - N.gym0, y0: ROOF_Y, x1: TOTAL + 200, y1: 0, mat: "brick", kind: "edge" });
    solids.push({ x0: TOTAL - N.w0, y0: SKY - 400, x1: TOTAL + 200, y1: ROOF_Y, mat: "air", kind: "bound" });
    solids.push({ x0: TOTAL - N.w0 - 14, y0: ROOF_Y - 26, x1: TOTAL + 200, y1: ROOF_Y, mat: "concrete", kind: "parapet" });
    solids.push({ x0: -400, y0: SKY - 400, x1: TOTAL + 400, y1: SKY, mat: "air", kind: "bound" });
    // The two roof edges facing the courtyards: a short parapet with a gap at the ladder.
    // Street furniture.
    const st0 = N.court1, st1 = N.court1 + STREET, mid = (st0 + st1) / 2;
    plats.push({ x0: mid - 520, y0: -70, x1: mid - 300, y1: -70, kind: "car" });
    plats.push({ x0: mid + 260, y0: -190, x1: mid + 470, y1: -190, kind: "shelter" });
    plats.push({ x0: mid - 90, y0: -260, x1: mid + 90, y1: -260, kind: "billboard" });
    anchors.push({ x: st0 + 240, y: -330, kind: "lamp" }, { x: st1 - 240, y: -330, kind: "lamp" }, { x: mid, y: -420, kind: "signal" });
    nav.nodes.push({ id: "street", x: mid, y: 0, room: 8 });
    nav.edges.push({ a: "N.crE", b: "street", type: "walk" }, { a: "street", b: "S.crE", type: "walk" });

    dress(0, rooms, decor, props, N, side => side);
    dress(1, rooms, decor, props, N, null, mx, mirrorRoom);
    // Street dressing.
    const sd = (kind, x, y, w, h, extra = {}) => decor.push(Object.assign({ room: 8, kind, x, y, w, h }, extra));
    sd("house", st0 + 160, -1, 420, 300, { hue: 0 }); sd("house", st1 - 580, -1, 420, 300, { hue: 1 });
    sd("lamp", st0 + 240, 0, 10, 340); sd("lamp", st1 - 240, 0, 10, 340);
    sd("car", mid - 540, 0, 260, 76); sd("shelter", mid + 250, 0, 230, 190); sd("billboard", mid - 100, 0, 200, 260);
    sd("signal", mid, 0, 12, 420); sd("crosswalk", mid - 180, 0, 360, 10); sd("hydrant", mid + 600, 0, 20, 32);
    sd("sign", st0 + 30, 0, 120, 200, { text: "NORTHFIELD ACADEMY", school: 0 });
    sd("sign", st1 - 150, 0, 120, 200, { text: "SUNCREST HIGH", school: 1 });
    props.push({ kind: "cone", x: mid - 230, y: 0 }, { kind: "cone", x: mid + 150, y: 0 }, { kind: "trashcan", x: mid + 520, y: 0 },
      { kind: "can", x: mid - 40, y: 0 }, { kind: "ball", x: mid + 60, y: 0 }, {kind:"courtyardtable",x:mid-350,y:0,variant:"street"},{kind:"courtyardtable",x:mid+370,y:0,variant:"street"});

    const flagSpawns = [0,1].map(team => [
      {...stands[team], label:"Rear gym"},
      {x: team ? mx(G+240) : G+240, y: ROOF_Y, team, label:"Back roof"},
      {x: team ? mx(HL+310) : HL+310, y: UP_Y, team, label:team?"Arts wing":"Library"}
    ]);
    const navIndex = {}; nav.nodes.forEach((n, i) => { navIndex[n.id] = i; });
    // Three exterior art sectors, one continuous gameplay/time/camera domain.
    // Keep the original geometry IDs for authored decor, door signs and tile caches.
    const areaId = id => id === 7 || id === 9 ? 8 : id;
    const exterior = {...rooms[8], name:"Outside", short:"Outside", x0:rooms[7].x0, x1:rooms[9].x1};
    const areas = rooms.map(r => areaId(r.id) === 8 ? exterior : r);
    const areaList = areas.filter((r,i) => r.id === i);

    return FT.BackgroundDoors.install({ H, T, WT, SKY, TOTAL, DOOR_H, ROOF_Y, UP_Y, rooms, areaId, areas, areaList, solids, plats, doors, breakables, ladders, lifts, switches, anchors, decor, props, nav, navIndex, spawns, stands, flagSpawns });
  }

  // School-specific props and decor. Geometry is identical; dressing differs.
  function dress(side, rooms, decor, props, N, _id, mx, mroom) {
    const X = x => (side ? mx(x) : x);
    const RM = r => (side ? mroom(r) : r);
    const dc = (room, kind, x, y, w, h, extra = {}) => {
      const o = Object.assign({ room: RM(room), kind, x: side ? mx(x + w) : x, y, w, h, school: side }, extra);
      decor.push(o);
    };
    const pr = (kind, x, y = 0, variant) => props.push({ kind, x: X(x), y, variant, school: side });
    const north = side === 0;
    const G = N.gym0, HL = N.hall0, ST = N.st0, CL = N.cl0, EX = N.ext1, GW = N.gym1 - N.gym0;
    // Gym
    dc(0, "gymfloor", G, 0, GW, 12);
    dc(0, "bleachers", G + 440, 0, 540, 540);
    dc(0, "banner_wall", G + 60, -900, 300, 200, { text: north ? "OWLS" : "WILDCATS" });
    dc(0, "hoop", G + 60, -250, 100, 120);
    dc(0, "scoreboard", G + 620, -760, 220, 110);
    dc(0, "pennants", G + 860, -1000, 330, 60);
    dc(0, "windowsHigh", G + 120, -1020, 1000, 120);
    pr("ball", G + 520, 0); pr(north ? "lacrosse" : "ball", G + 700, 0); pr("cart", G + 820, 0);
    // Hall / Commons
    dc(1, "clerestory", HL + 60, -470, 1000, 90);
    dc(1, "spiritband", HL + 620, -372, 300, 34, { text: north ? "GO OWLS" : "GO CATS" });
    dc(4, "clerestory", CL + 60, -470, 600, 90);
    dc(5, "clerestory", CL + 400, UP_Y - 470, 500, 90);
    if (north) {
      dc(1, "lockers", HL + 30, 0, 300, 120); dc(1, "lockers", HL + 760, 0, 300, 120);
      dc(1, "trophy", HL + 340, 0, 160, 150); dc(1, "board", HL + 540, -210, 200, 120, { text: "CLUBS" });
      dc(1, "poster", HL + 100, -270, 60, 80, { text: "LAX", hue: 0 }); dc(1, "poster", HL + 1000, -270, 70, 90, { text: "BAND", hue: 2 });
      pr("vending", HL + 900, 0); pr("trashcan", HL + 560, 0); pr("book", HL + 220, 0);
    } else {
      dc(1, "glasswall", HL + 40, 0, 600, 420); dc(1, "planter", HL + 760, 0, 160, 50);
      dc(1, "trophy", HL + 340, 0, 160, 150); dc(1, "board", HL + 840, -230, 220, 120, { text: "SPIRIT WEEK" });
      dc(1, "poster", HL + 680, -270, 60, 80, { text: "ART", hue: 1 });
      pr("vending", HL + 900, 0); pr("trashcan", HL + 560, 0); pr("can", HL + 220, 0);
    }
    // Library / Arts
    if (north) {
      dc(2, "shelves", HL + 40, UP_Y, 240, 150); dc(2, "shelves", HL + 300, UP_Y, 200, 170); dc(2, "shelves", HL + 820, UP_Y, 280, 170);
      dc(2, "windowsTall", HL + 480, UP_Y - 180, 300, 230); dc(2, "loft", HL + 840, UP_Y, 240, 160);
      pr("bookcart", HL + 760, UP_Y); pr("desk", HL + 520, UP_Y, "table"); pr("chair", HL + 470, UP_Y); pr("book", HL + 400, UP_Y); pr("book", HL + 1080, UP_Y);
    } else {
      dc(2, "easels", HL + 60, UP_Y, 300, 120); dc(2, "mural", HL + 380, UP_Y - 140, 420, 230); dc(2, "loft", HL + 840, UP_Y, 240, 160);
      dc(2, "shelves", HL + 820, UP_Y, 280, 120, { art: true }); dc(2, "shelves", HL + 40, UP_Y, 240, 150, { art: true });
      pr("bookcart", HL + 760, UP_Y, "supply"); pr("desk", HL + 520, UP_Y, "table"); pr("easel", HL + 470, UP_Y); pr("paint", HL + 400, UP_Y); pr("paint", HL + 1080, UP_Y);
    }
    // Stairwell
    dc(3, "stairs", ST + 30, 0, N.st1 - 150 - ST, 540);
    dc(3, "walkway", ST, UP_Y, N.st1 - ST, 20);
    dc(3, "exitsign", ST + 60, -170, 40, 18); dc(3, "exitsign", N.st1 - 100, UP_Y - 170, 40, 18);
    dc(3, "windowsTall", ST + 240, UP_Y - 120, 200, 300);
    pr("cone", ST + 650, 0, "wet");
    // Classroom / Cafeteria
    if (north) {
      dc(4, "chalkboard", CL + 240, -200, 380, 150, { text: "AP US HISTORY" }); dc(4, "windowsRow", CL + 680, -340, 200, 160);
      dc(4, "counter", CL + 80, 0, 140, 130);
      pr("desk", CL + 300, 0); pr("chair", CL + 360, 0); pr("desk", CL + 500, 0); pr("chair", CL + 560, 0); pr("desk", CL + 700, 0); pr("book", CL + 430, 0);
    } else {
      dc(4, "servery", CL + 60, 0, 300, 160); dc(4, "menu", CL + 240, -330, 260, 80); dc(4, "windowsRow", CL + 680, -340, 200, 160);
      dc(4, "counter", CL + 80, 0, 140, 130, { food: true });
      pr("desk", CL + 300, 0, "lunch"); pr("tray", CL + 310, -40); pr("can", CL + 360, 0); pr("desk", CL + 500, 0, "lunch"); pr("tray", CL + 510, -40); pr("can", CL + 580, 0); pr("cart", CL + 740, 0, "food");
    }
    dc(4, "liftshaft", CL + 900, 0, 120, 540);
    // Robotics / Band
    if (north) {
      dc(5, "pegboard", CL + 80, UP_Y - 150, 300, 130); dc(5, "bench", CL + 280, UP_Y, 220, 90); dc(5, "crane", CL + 140, UP_Y - 470, 640, 30);
      dc(5, "poster", CL + 600, UP_Y - 300, 80, 100, { text: "FIRST", hue: 3 }); dc(5, "arena", CL + 560, UP_Y, 280, 30);
      pr("robot", CL + 680, UP_Y); pr("toolbox", CL + 360, UP_Y - 90); pr("can", CL + 820, UP_Y); pr("chair", CL + 140, UP_Y);
    } else {
      dc(5, "risers", CL + 80, UP_Y, 520, 60); dc(5, "instruments", CL + 620, UP_Y - 200, 240, 120); dc(5, "bench", CL + 280, UP_Y, 220, 90, { band: true });
      dc(5, "poster", CL + 120, UP_Y - 320, 80, 100, { text: "WINTER CONCERT", hue: 1 });
      pr("stand", CL + 180, UP_Y); pr("stand", CL + 640, UP_Y); pr("chair", CL + 700, UP_Y); pr("chair", CL + 800, UP_Y); pr("toolbox", CL + 360, UP_Y - 90, "case");
    }
    // Roof
    dc(6, "roofdeck", N.w0, ROOF_Y, N.ext1 - N.w0, 6);
    dc(6, "vent", G + 300, ROOF_Y, 40, 46); dc(6, "vent", CL + 160, ROOF_Y, 34, 40); dc(6, "dish", ST + 560, ROOF_Y, 60, 70);
    dc(6, north ? "solar" : "solar", CL + 520, ROOF_Y, 280, 46); dc(6, "tennisball", G + 860, ROOF_Y, 6, 6); dc(6, "tennisball", HL + 640, ROOF_Y, 6, 6);
    dc(6, "hvac", HL + 200, ROOF_Y, 250, 90); dc(6, "tank", HL + 900, ROOF_Y, 160, 150); dc(6, "antenna", HL + 320, ROOF_Y, 10, 260);
    dc(6, "antenna", CL + 380, ROOF_Y, 8, 230);
    pr("chair", ST + 200, ROOF_Y, "lawn"); pr("cone", CL + 800, ROOF_Y);
    // Courtyard / Sun Court
    dc(7, "fireescape", EX, 0, 760, 560);
    dc(7, "tree", EX + 820, 0, 200, 420);
    pr("courtyardtable", EX + 690, 0, "park"); pr("courtyardtable", EX + 840, 0, "park");
    if (north) { dc(7, "goal", EX + 420, 0, 120, 110); dc(7, "flag", N.court1 - 60, 0, 8, 640, { school: 0 }); }
    else { dc(7, "mural_ext", EX + 380, -320, 240, 200); dc(7, "flag", N.court1 - 60, 0, 8, 640, { school: 1 }); dc(7, "planter", EX + 400, 0, 140, 50); }
    pr("trashcan", EX + 300, 0); pr(north ? "lacrosse" : "ball", EX + 960, 0); pr("can", EX + 600, 0);
  }

  FT.campus = build();
  FT.campusBuild = build;
})(globalThis);
