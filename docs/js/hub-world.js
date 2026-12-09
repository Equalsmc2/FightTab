/* Before the Bell — the hub world definition.
   The match campus (FT.campus, two schools mirrored) is left untouched. This file derives a second,
   swappable definition from the same builder: the Northfield half of the school, extended eastward with
   Main Street, two neighbourhood blocks and the player's home. FT.CampusSet.use('hub'|'match') swaps the
   definition IN PLACE on the shared FT.campus object, so every module that captured `const C = FT.campus`
   keeps working without being edited.

   World x (west -> east):  school 0..4400 | courtyard 4400..5440 | Main Street 5440..7240 |
   Linden Court 7240..10720 (two rooms) | Home 10720..12180 (bedroom upstairs, east end).
   The morning route therefore runs WEST, from the bed to the classroom door at x=4360. */
(function (g) {
  "use strict";
  const FT = g.FT;
  const MATCH = Object.assign({}, FT.campus);           // snapshot of the match definition (shared inner refs)
  const WT = 30, T = 20, DOOR_H = 124, SKY = -1640, ROOF_Y = -1080, UP_Y = -540;
  const CEIL = -780;                                    // outdoor rooms stop here; keeps baked layers small

  // ---- layout constants shared by geometry, art and gameplay --------------------------------------
  const L = {
    SCHOOL1: 4400, COURT1: 5440, STREET0: 5440, STREET1: 7240, SUB0: 7240, SUBMID: 8980, SUB1: 10720, HOME0: 10720, HOME1: 12180,
    // The house is sized against the 72-unit fighters (1 m is about 42 units): a bed is ~110 long, a desk ~70, a
    // wardrobe ~95 tall, doors 100, floor-to-floor 240 (kept taller than a jump so nobody bonks on every hop).
    FLOOR2: -240,                                       // upstairs floor surface
    HTOP: -480,                                         // top of the home room (roof slab sits in the top T)
    HDOOR: 100,                                         // home door height
    STAIR0: 11200, STAIR1: 11580,                       // stair foot (ground) .. top (upstairs)
    PART_X: 11720,                                      // bedroom wall; doorway beneath
    CLOSET0: 11780, CLOSET1: 11836,
    DESK0: 11868, DESK1: 11938,
    NIGHT0: 11974, NIGHT1: 12002,
    BED0: 12030, BED1: 12140, BEDTOP: -268,
    TABLE0: 11640, TABLE1: 11722, TABLE_Y: -42,         // dining table
    COUNT0: 11800, COUNT1: 11990, FRIDGE0: 11998, FRIDGE1: 12034,
    SOFA0: 10800, SOFA1: 10904, TV0: 11040, TV1: 11100, SHELF0: 10768, SHELF1: 10806,
    CLASS_DESK: 3560,                                   // the player's seat in Classroom 114
    COURT_DOOR: 4380,
    TITLE_X: 9420                                       // where the logo sequence is staged
  };
  L.BEDX = (L.BED0 + L.BED1) / 2;


  function buildHub() {
    const B = FT.campusBuild();                         // fresh, independent copy of the match build
    for(const key of ['solids','plats','breakables','props'])B[key]=B[key].filter(o=>!o.background);
    const keepX = 5440;
    const rooms = B.rooms.slice(0, 8).map(r => Object.assign({}, r));
    const R = (name, short, theme, x0, y0, x1, y1, outdoor) => { rooms.push({ id: rooms.length, name, short, school: -1, theme, x0, y0, x1, y1, outdoor }); return rooms.length - 1; };
    const MAIN = R("Main Street", "Main St", "mainstreet", L.STREET0, CEIL, L.STREET1, 0, true);   // 8
    const SUBW = R("Linden Court", "Linden Ct", "suburb", L.SUB0, CEIL, L.SUBMID, 0, true);         // 9
    const SUBE = R("Linden Court", "Linden Ct", "suburb", L.SUBMID, CEIL, L.SUB1, 0, true);         // 10
    const HOME = R("Home", "Home", "home", L.HOME0, L.HTOP, L.HOME1, 0, false);                       // 11
    const ROOF = R("Rooftop", "Roof", "roofhome", L.HOME0, L.HTOP - 380, L.HOME1, L.HTOP, true);             // 12
    const EXT = new Set([7, MAIN, SUBW, SUBE, ROOF]);
    const areaId = id => (EXT.has(id) ? 8 : id);
    const exterior = Object.assign({}, rooms[8], { name: "Outside", short: "Outside", x0: rooms[7].x0, x1: L.HOME1, y0: SKY });
    const areas = rooms.map(r => (areaId(r.id) === 8 ? exterior : r));
    const areaList = areas.filter((r, i) => r.id === i);

    const solids = B.solids.filter(s => s.kind !== "ground" && s.x1 <= keepX + 60 && s.y0 > SKY - 100 && s.x0 > -300);
    const plats = B.plats.filter(p => p.x1 <= keepX).map(p => Object.assign({}, p));
    const doors = B.doors.filter(d => d.school === 0).map(d => Object.assign({}, d));
    const breakables = B.breakables.filter(b => b.x1 <= keepX).map(b => Object.assign({}, b));
    const ladders = B.ladders.filter(l => l.x1 <= keepX).map(l => Object.assign({}, l));
    const lifts = B.lifts.filter(l => l.x1 <= keepX).map(l => Object.assign({}, l));
    const switches = B.switches.filter(s => s.x <= keepX).map(s => Object.assign({}, s));
    const anchors = B.anchors.filter(a => a.x <= keepX).map(a => Object.assign({}, a));
    const decor = B.decor.filter(d => d.room <= 7 && d.school === 0).map(d => Object.assign({}, d));
    const props = B.props.filter(p => p.school === 0).map(p => Object.assign({}, p));
    for (const p of props) { if (p.kind === "courtyardtable" && p.x === 5090) p.x = 4985; if (p.kind === "courtyardtable" && p.x === 5240) p.x = 5110; }   // clear of the brick monument
    const nav = { nodes: B.nav.nodes.filter(n => n.id.startsWith("N.")).map(n => Object.assign({}, n)), edges: B.nav.edges.filter(e => e.a.startsWith("N.") && e.b.startsWith("N.")).map(e => Object.assign({}, e)) };
    const navIndex = {}; nav.nodes.forEach((n, i) => { navIndex[n.id] = i; });

    const S = (x0, y0, x1, y1, mat = "plaster", kind = "wall") => solids.push({ x0, y0, x1, y1, mat, kind, hub: true });
    const P = (x0, y0, x1, y1, kind = "ledge") => plats.push({ x0, y0, x1, y1, kind, hub: true });
    const Pr = (kind, x, y = 0, variant) => props.push({ kind, x, y, variant, school: 0 });

    // ---- world bounds and bedrock
    solids.push({ x0: -400, y0: 0, x1: L.HOME1 + 400, y1: 400, mat: "ground", kind: "ground" });
    solids.push({ x0: -400, y0: SKY - 400, x1: L.HOME1 + 400, y1: SKY, mat: "air", kind: "bound" });
    solids.push({ x0: L.HOME1, y0: SKY, x1: L.HOME1 + 400, y1: 0, mat: "air", kind: "bound" });
    solids.push({ x0: -400, y0: SKY - 400, x1: 0, y1: ROOF_Y, mat: "air", kind: "bound" });
    // invisible ceiling over the outdoor blocks (rooftop traffic stays inside the baked art)
    solids.push({ x0: L.COURT1, y0: CEIL - 60, x1: L.HOME0, y1: CEIL, mat: "air", kind: "bound" });

    // ---- Home: one dollhouse room. The living room is double height; the upstairs sits over the kitchen.
    S(L.HOME0, L.HTOP + T, L.HOME0 + WT, -L.HDOOR, "plaster", "wall");                // front wall above the door
    S(L.HOME0, L.HTOP, L.HOME1, L.HTOP + T, "roof", "roof");                           // roof slab (standable from outside)
    S(L.HOME1 - WT, L.HTOP, L.HOME1 + 40, 0, "plaster", "wall");                       // east wall
    S(L.STAIR1, L.FLOOR2, L.HOME1 - WT, L.FLOOR2 + T, "wood", "floor");                // upstairs floor
    S(L.PART_X, L.HTOP + T, L.PART_X + WT, L.FLOOR2 - L.HDOOR, "plaster", "partition"); // bedroom wall, doorway beneath
    S(L.TABLE0, L.TABLE_Y, L.TABLE1, L.TABLE_Y + 6, "wood", "table");                  // dining table: stand on it or slide under
    P(L.STAIR0, 0, L.STAIR1, L.FLOOR2, "stairs");                                      // home stairs (rise east, descend west)
    P(L.SOFA0, -26, L.SOFA1, -26, "sofa");
    P(L.TV0 - 6, -24, L.TV1 + 6, -24, "shelf");                                        // low media cabinet
    P(L.COUNT0, -40, L.COUNT1, -40, "counter");                                        // kitchen counter
    P(L.BED0, L.BEDTOP, L.BED1, L.BEDTOP, "bed");
    P(L.DESK0, L.FLOOR2 - 34, L.DESK1, L.FLOOR2 - 34, "desk");
    P(L.NIGHT0, L.FLOOR2 - 28, L.NIGHT1, L.FLOOR2 - 28, "night");
    P(L.CLOSET0, L.FLOOR2 - 96, L.CLOSET1, L.FLOOR2 - 96, "closet");                  // wardrobe top
    P(L.BED0 + 20, L.FLOOR2 - 120, L.BED1 - 8, L.FLOOR2 - 120, "shelf");               // bedroom wall shelf
    P(L.HOME0 + 56, -150, L.HOME0 + 120, -150, "shelf");                               // living-room high shelf
    const homeDoor = { x0: L.HOME0, x1: L.HOME0 + WT, y0: -L.HDOOR, y1: 0, a: 10, b: 11, label: "Home", id: doors.length, school: 0 };
    doors.push(homeDoor);

    // ---- Linden Court (east block): neighbour D, trees, fence, driveway car
    const RIDGE = (x0, x1, y) => plats.push({ x0: x0 - 4, y0: y, x1: x1 + 4, y1: y, kind: "rooftop", house: true, hub: true });   // the standable ridge cap IS the roof's top
    const PORCH = (door, y = -122) => plats.push({ x0: door - 30, y0: y, x1: door + 62, y1: y, kind: "awning", house: true, hub: true });      // centred over the door
    RIDGE(10120, 10340, -300);                  // neighbour D roof ridge
    PORCH(10420);                               // neighbour D porch roof
    P(9890, -62, 10030, -62, "fence");
    P(9740, -250, 9900, -250, "tree");
    RIDGE(9300, 9560, -330);                   // house C
    PORCH(9620);
    P(9010, -68, 9190, -68, "car");
    P(10510, -48, 10590, -48, "planterbox");
    plats.push({ x0: 10596, y0: -118, x1: 10722, y1: -118, kind: "awning", house: true, hub: true });   // porch roof of the home, attached to its wall
    // ---- Linden Court (west block)
    RIDGE(8520, 8820, -320);                   // house B
    PORCH(8640);
    P(8880, -60, 8960, -60, "fence");
    P(8240, -260, 8400, -260, "tree");
    RIDGE(7800, 8060, -310);                   // house A
    PORCH(8040);
    P(7480, -68, 7650, -68, "car");
    P(7290, -62, 7390, -62, "fence");
    // ---- Main Street: four shopfronts with awnings and rooftops
    const SH = [[5470, 5900], [5940, 6300], [6430, 6830], [6870, 7090]];
    SH.forEach(([a, b], i) => {
      P(a + 10, -138 - (i % 2) * 10, b - 10, -138 - (i % 2) * 10, "awning");
      P(a + 30, -268, b - 30, -268, "rooftop");
    });
    P(7110, -190, 7230, -190, "shelter");        // bus stop shelter roof
    P(6310, -62, 6420, -62, "dumpster");         // alley dumpster
    // ---- low obstacles worth vaulting or sliding past (real solids, never mandatory to cross high)
    S(7860, -44, 7930, 0, "hedge", "hedge");
    S(9410, -44, 9480, 0, "hedge", "hedge");
    S(10200, -44, 10260, 0, "hedge", "hedge");
    S(6180, -40, 6250, 0, "planter", "planter");

    // ---- props the engine already knows (physical, kickable, shared with the match campus)
    Pr("trashcan", 6340); Pr("cone", 6290); Pr("ball", 7130); Pr("can", 6980); Pr("trashcan", 7440); Pr("cone", 8110);
    Pr("ball", 9180); Pr("can", 9660); Pr("trashcan", 9980); Pr("ball", 8700);
    
    Pr("book", L.CLOSET1 + 10, L.FLOOR2);

    // ---- banner stands (unused outside rivalry, but required by shared code)
    const stands = [{ x: 5000, y: 0, team: 0 }, { x: 5100, y: 0, team: 1 }];
    const bed = { x: L.BEDX, y: L.BEDTOP };
    const spawn = [0, 1, 2, 3, 4, 5, 6, 7].map(() => ({ x: bed.x, y: bed.y }));
    const flagSpawns = [0, 1].map(team => [0, 1, 2].map(() => ({ x: stands[team].x, y: 0, team, label: "Courtyard" })));

    const buildings = [
      { school: 0, x0: 0, x1: 4400, facade: 0 },
      { x0: L.HOME0, x1: L.HOME1, facade: "home" }
    ];
    // Where interactive things live; used by hub.js, art and the segment manager.
    return {
      H: B.H, T: B.T, WT: B.WT, SKY, TOTAL: L.HOME1, DOOR_H, ROOF_Y, UP_Y, rooms, areaId, areas, areaList, solids, plats, doors, breakables, ladders, lifts,
      switches, anchors, decor, props, nav, navIndex, spawns: [spawn, spawn.map(p => ({ ...p }))], stands, flagSpawns,
      buildings, groundKinds: { 7: "lawn", [MAIN]: "hubstreet", [SUBW]: "hubyard", [SUBE]: "hubyard", [HOME]: "hubhome" },
      hub: true, layout: L, bed, shops: SH, roomIds: { MAIN, SUBW, SUBE, HOME, ROOF }
    };
  }

  // ---- campus swap --------------------------------------------------------------------------------
  const HUBDEF = FT.BackgroundDoors.install(buildHub());
  // No tiled collision geometry or giant room canvases. Track ground is a
  // single analytic plane, with only visible scenery painted by the renderer.
  const TRACK_START=1000000;
  const trackRoom={id:0,name:"Athletics Track",short:"Track",school:0,theme:"track",outdoor:true,x0:-1e12,x1:1e12,y0:-1640,y1:0};
  const spawn=Array.from({length:8},()=>({x:TRACK_START,y:0}));
  const TRACKDEF={...MATCH,track:true,trackStart:TRACK_START,TOTAL:1e12,rooms:[trackRoom],areas:[trackRoom],areaList:[trackRoom],areaId:()=>0,solids:[],plats:[],doors:[],backgroundDoors:[],backgroundDoorLeaves:[],backgroundDoorPrimary:[],backgroundDoorRooms:{},breakables:[],ladders:[],lifts:[],switches:[],anchors:[],decor:[],props:[],buildings:[],nav:{nodes:[],edges:[]},navIndex:{},spawns:[spawn,spawn],stands:[spawn[0],spawn[0]],flagSpawns:[[spawn[0]],[spawn[0]]],trackFloor:{kind:"ground",mat:"ground",x0:-Infinity,x1:Infinity,y0:0,y1:400}};

  // Non-Cannon is an isolated campus; the original school and editor layouts remain intact.
  const ncRoom={id:0,name:"Non-Cannon",short:"Non-Cannon",school:0,theme:"hall",outdoor:false,x0:-100000,x1:100000,y0:-380,y1:1};
  const ncSpawn=Array.from({length:8},()=>({x:600,y:0}));
  const NCDEF={...TRACKDEF,track:false,hub:false,noncannon:true,TOTAL:5400,rooms:[ncRoom],areas:[ncRoom],areaList:[ncRoom],areaId:()=>0,
    solids:[{x0:-100000,x1:100000,y0:0,y1:80,kind:"ground",mat:"ground"},{x0:-100000,x1:100000,y0:-412,y1:-380,kind:"ceiling",mat:"concrete"}],
    plats:[],spawns:[ncSpawn,ncSpawn],stands:[ncSpawn[0],ncSpawn[0]],flagSpawns:[[ncSpawn[0]],[ncSpawn[0]]]};
  const CampusSet = {
    current: "match", match: MATCH, hub: HUBDEF, noncannon: NCDEF,
    use(name) {
      if (CampusSet.current === name) return false;
      const C = FT.campus, def = name === "hub" ? HUBDEF : name === "track" ? TRACKDEF : name === "noncannon" ? NCDEF : MATCH;
      for (const k of Object.keys(C)) delete C[k];
      Object.assign(C, def);
      CampusSet.current = name;
      FT.PixCampus?.flush();
      return true;
    }
  };
  FT.CampusSet = CampusSet;
  FT.HubLayout = L;

  // ---- segment manager ----------------------------------------------------------------------------
  // Segments are the independently loadable units of the morning route. The world is one continuous
  // simulation; a segment owns art (baked room layers), ambient actors and interactables. The manager
  // loads the active segment, warms its neighbours one layer per call, and evicts layers that are
  // two or more segments away, so memory stays flat however many times the route is repeated.
  const SEGMENTS = [
    { id: "bedroom", name: "Bedroom", box: [L.PART_X - 20, L.HTOP, L.HOME1, L.FLOOR2 + 20], rooms: [11], next: ["house"] },
    { id: "house", name: "House", box: [L.HOME0, L.HTOP, L.HOME1, 0], rooms: [11], next: ["bedroom", "neighbourhood"] },
    { id: "neighbourhood", name: "Neighbourhood", box: [7240, -1100, 10720, 0], rooms: [9, 10], next: ["house", "mainstreet"] },
    { id: "mainstreet", name: "Main Street", box: [5440, -1100, 7240, 0], rooms: [8], next: ["neighbourhood", "grounds"] },
    { id: "grounds", name: "School Grounds", box: [4400, -1700, 5440, 0], rooms: [7], next: ["mainstreet", "school"] },
    { id: "school", name: "School", box: [-300, -1700, 4400, 0], rooms: [0, 1, 2, 3, 4, 5, 6], next: ["grounds"] }
  ];
  const Segments = {
    list: SEGMENTS, active: null, warm: [], loaded: new Set(), listeners: [],
    at(x, y) { for (const s of SEGMENTS) if (x >= s.box[0] && x < s.box[2] && y >= s.box[1] && y < s.box[3]) return s; return null; },
    get(id) { return SEGMENTS.find(s => s.id === id); },
    on(fn) { Segments.listeners.push(fn); },
    reset() { Segments.active = null; Segments.warm.length = 0; Segments.loaded.clear(); },
    update(x, y) {
      const s = Segments.at(x, y); if (!s) return Segments.active;
      if (s !== Segments.active) {
        const prev = Segments.active; Segments.active = s;
        const keep = new Set([s.id, ...s.next]);
        // queue neighbours' rooms for warming; evict rooms belonging to far segments
        Segments.warm = [];
        for (const id of keep) for (const r of Segments.get(id).rooms) if (!Segments.warm.includes(r)) Segments.warm.push(r);
        for (const seg of SEGMENTS) if (!keep.has(seg.id)) for (const r of seg.rooms) { if (!Segments.warm.includes(r)) { FT.PixCampus?.evictRoom(r); Segments.loaded.delete(r); } }
        for (const fn of Segments.listeners) fn(s, prev);
      }
      return s;
    },
    // called once per frame from the hub; bakes at most one adjacent room layer per call
    pump() {
      if (!Segments.warm.length || !FT.PixCampus) return;
      const r = Segments.warm.shift();
      if (Segments.loaded.has(r) || FT.campus.rooms[r] == null) return;
      FT.PixCampus.bakeRoom(r); Segments.loaded.add(r);
    }
  };
  FT.Segments = Segments;
})(globalThis);
