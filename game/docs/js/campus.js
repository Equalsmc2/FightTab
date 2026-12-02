/* Maple Junction campus: one continuous 2D cross-section.
   Coordinates: x grows east, y grows downward, ground floor surface y = 0.
   Rooms are regions of the same physical world, so doors, stairs, ladders,
   skylights and slam transfers are real geometry rather than teleports.
   Suncrest is built as an exact geometric mirror of Northfield (no layout
   advantage) and dressed with its own architecture, props and decor. */
(function (g) {
  "use strict";
  const FT = g.FT;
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
    P(EX + 780, -60, EX + 900, -60, "bench");
    P(EX + 840, -300, EX + 1000, -300, "tree");
    A(EX + 85, UP_Y - 70, "rail"); A(EX + 920, -360, "branch"); A(N.court1 - 60, -620, "flag");
    // Roof: HVAC block and antenna.
    S(HL + 200, ROOF_Y - 90, HL + 450, ROOF_Y, "metal", "hvac");
    P(HL + 900, ROOF_Y - 150, HL + 1060, ROOF_Y - 150, "tank");
    A(HL + 320, ROOF_Y - 260, "antenna"); A(CL + 380, ROOF_Y - 230, "antenna"); A(G + 900, ROOF_Y - 200, "light");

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
      { kind: "can", x: mid - 40, y: 0 }, { kind: "ball", x: mid + 60, y: 0 });

    const flagSpawns = [0,1].map(team => [
      {...stands[team], label:"Rear gym"},
      {x: team ? mx(G+240) : G+240, y: ROOF_Y, team, label:"Back roof"},
      {x: team ? mx(HL+310) : HL+310, y: UP_Y, team, label:team?"Arts wing":"Library"}
    ]);
    const navIndex = {}; nav.nodes.forEach((n, i) => { navIndex[n.id] = i; });
    return { H, T, WT, SKY, TOTAL, DOOR_H, ROOF_Y, UP_Y, rooms, solids, plats, doors, breakables, ladders, lifts, switches, anchors, decor, props, nav, navIndex, spawns, stands, flagSpawns };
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
    pr("cone", ST + 560, 0, "wet");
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
    dc(7, "tree", EX + 820, 0, 200, 420); dc(7, "parkbench", EX + 780, 0, 120, 60);
    if (north) { dc(7, "goal", EX + 420, 0, 120, 110); dc(7, "flag", N.court1 - 60, 0, 8, 640, { school: 0 }); }
    else { dc(7, "mural_ext", EX + 380, -320, 240, 200); dc(7, "flag", N.court1 - 60, 0, 8, 640, { school: 1 }); dc(7, "planter", EX + 400, 0, 140, 50); }
    pr("trashcan", EX + 300, 0); pr(north ? "lacrosse" : "ball", EX + 960, 0); pr("can", EX + 600, 0);
  }

  FT.campus = build();
  FT.campusBuild = build;
})(globalThis);
