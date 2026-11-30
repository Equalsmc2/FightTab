// Canary cel sheets straight from the source rig (no browser). Every distinct cel of every move with its
// tick range, or a sheet of state cels. Writes raw RGBA + JSON; tools/canary-sheet.py turns it into a PNG.
//   node tools/canary-sheets.cjs moves out.raw 5H acH2 acH3      node tools/canary-sheets.cjs states out.raw [prefixes]
//   python3 tools/canary-sheet.py out.raw out.png [zoom] [columns]          (UNIFORM=1 for Suncrest)
const path = require("path"), fs = require("fs");
const FT = require(path.join(__dirname, "..", "tests", "load.cjs"));
for (const f of ["canary-art.js", "hair-physics.js", "char-reforged.js", "canary-anim.js"]) require(path.join(__dirname, "..", "docs", "js", f));
const R = FT.CharReforged, A = FT.CanaryAnim, U = FT.CanaryArt.UNIFORMS[+(process.env.UNIFORM || 0)];
const [mode, outFile, ...args] = process.argv.slice(2);
const bufs = [], names = [];
const paint = (pose, name) => { const ras = new R.Ras(R.W, R.H); R.paint(ras, pose, U, {}); bufs.push(Buffer.from(ras.u.buffer)); names.push(name); };
if (mode === "motion") {
  // every 1.5.0 Motion Reforged pose, plus the five pursuit timelines' key cels
  for (const [n, pose] of Object.entries(A.M)) if (!args.length || args.some(x => n.startsWith(x))) paint(pose, n);
  for (const [id, sp] of Object.entries(A.PURSUIT)) if (!args.length || args.includes("pursuit")) { sp.a.forEach((c, i) => paint(c[0], id + " antic " + (i + 1))); paint(sp.sm, id + " smear"); paint(sp.hit, id + " contact"); sp.ft.forEach((c, i) => paint(c[0], id + " follow " + (i + 1))); }
} else if (mode === "moves") {
  for (const id of args.length ? args : Object.keys(FT.fighters.canary.moves)) {
    const m = FT.fighters.canary.moves[id], total = m.s + m.a + m.r; let last = null, start = 0;
    for (let sf = 0; sf <= total; sf++) { const c = A.celFor({ state: "attack", move: id, sf, char: "canary", face: 1 }, {}); if (last && c.pose !== last.pose) { paint(last.pose, `${id} ${last.name} ${start}-${sf - 1}`); start = sf; } if (!last || c.pose !== last.pose) last = c; }
    paint(last.pose, `${id} ${last.name} ${start}-${total}`);
  }
} else {
  const L=[["idle",{state:"stand"}],["run0",{state:"stand",vx:6.3},{dist:0}],["run1",{state:"stand",vx:6.3},{dist:15}],["run2",{state:"stand",vx:6.3},{dist:29}],["run3",{state:"stand",vx:6.3},{dist:43}],["run4",{state:"stand",vx:6.3},{dist:57}],["run5",{state:"stand",vx:6.3},{dist:71}],["run6",{state:"stand",vx:6.3},{dist:85}],["run7",{state:"stand",vx:6.3},{dist:99}],
["walk0",{state:"stand",vx:2.5},{dist:0}],["walk2",{state:"stand",vx:2.5},{dist:22}],["walk4",{state:"stand",vx:2.5},{dist:43}],["brake",{state:"stand",vx:-5}],["turn",{state:"stand"},{turnT:3}],
["squat",{state:"squat"}],["rise",{state:"air",vy:-10}],["apex",{state:"air",vy:0}],["fall",{state:"air",vy:6}],["flip",{state:"air",vy:0},{flipT:10}],["flip2",{state:"air",vy:0},{flipT:6}],["land",{state:"land",sf:0,lag:6}],
["dash",{state:"dash",sf:0}],["dash2",{state:"dash",sf:5}],["airdash",{state:"airdash"}],["guard",{state:"guard"}],["guardLow",{state:"guard",crouch:true}],["gstun",{state:"gstun",sf:1,hs:12}],
["hit",{state:"hit",sf:1,hs:20}],["hitHold",{state:"hit",sf:14,hs:20}],["hitAir",{state:"hit",grounded:false}],["wall",{state:"hit"},{wallPose:3}],["tumble",{state:"tumble",sf:4}],["down",{state:"down"}],["sitUp",{state:"getup",sf:2}],["getup",{state:"getup",sf:10}],["ko",{state:"ko"}],
["roll1",{state:"dodge",roll:true,sf:1}],["roll2",{state:"dodge",roll:true,sf:6}],["roll3",{state:"dodge",roll:true,sf:11}],["dodge",{state:"dodge",sf:4}],["grabWind",{state:"grab",sf:1}],["grabReach",{state:"grab",sf:5}],["hold",{state:"hold"}],["grabbed",{state:"grabbed"}],["throwF",{state:"attack",move:"5M",chain:["throw"]},{throwDir:"forward"}],["throwUp",{state:"attack",move:"5M",chain:["throw"]},{throwDir:"up"}],
["counter",{state:"counter",sf:4}],["ledGather",{state:"led",sf:2}],["ledWind",{state:"led",sf:6}],["ledSmear",{state:"led",sf:8}],["ledRel",{state:"led",sf:10}],["tossWind",{state:"toss",sf:2}],["tossLift",{state:"toss",sf:10}],["tossRel",{state:"toss",sf:15}],
["stopLift",{state:"stopcast",sf:0}],["stopSnap",{state:"stopcast",sf:2}],["revGrip",{state:"stopwind",stopCharge:10,sf:2}],["revPull",{state:"stopwind",stopCharge:0,sf:8}],["lassoWind",{state:"lasso",sf:1,lasso:{phase:"fly"}}],["lassoThrow",{state:"lasso",sf:6,lasso:{phase:"fly"}}],["reel",{state:"lasso",lasso:{phase:"reel"}}],["climb",{state:"climb"},{climb:12}],["door",{state:"door"}]];

  for (const [n, s, a] of L) { if (args.length && !args.some(x => n.startsWith(x))) continue; const f = Object.assign({ x: 0, y: 0, face: 1, char: "canary", grounded: true, sf: 0, vx: 0, vy: 0 }, s); paint(A.pose(f, { anim: a || {}, t: 0 }), n); }
}
fs.writeFileSync(outFile, Buffer.concat(bufs)); fs.writeFileSync(outFile + ".json", JSON.stringify({ n: bufs.length, w: R.W, h: R.H, ox: R.OX, oy: R.OY, names }));
console.log(bufs.length + " cels -> " + outFile);
