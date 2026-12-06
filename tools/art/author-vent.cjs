// Authors the maintenance-duct art (layer 2): a tileable back-wall panel plus the two grate views.
// 1 art unit = 1.5 world px. Duct room is 84 world px high = 56 units; the projected floor plane (runtime) owns y > 45
// and the ceiling cutaway owns y < 15, so the wall panel only occupies rows 15..45 and stays transparent elsewhere.
const fs = require('fs');
const ops = [];
let key;
const asset = (k, w, h) => { key = k; ops.push({ op: 'asset.create', library: 'room', key, w, h }); };
const R = (x, y, w, h, c) => ops.push({ op: 'rect', library: 'room', key, args: [x, y, w, h], color: c });
// ---- vent-duct: two 100-unit galvanized panels (tiles seamlessly in x)
asset('vent-duct', 200, 56);
R(0, 15, 200, 30, '#7d8b92');
for (let p = 0; p < 2; p++) {
  const x = p * 100;
  R(x, 15, 2, 30, '#46535a'); R(x + 2, 15, 1, 30, '#a9b8bf');                               // seam + highlight
  for (let u = x + 8; u < x + 98; u += 7) R(u, 17, 1, 26, p ? '#84929a' : '#8896a0');          // brushed streaks
  R(x + 3, 24, 96, 3, '#a7b5bb'); R(x + 3, 27, 96, 1, '#56646b');                            // stiffener rib (lit top, shaded under)
  R(x + 3, 36, 96, 2, '#5b686f'); R(x + 3, 38, 96, 1, '#9aa8ae');
  for (const [rx, ry] of [[x + 6, 18], [x + 94, 18], [x + 6, 41], [x + 94, 41]]) { R(rx, ry, 2, 2, '#3f4a50'); R(rx, ry, 1, 1, '#c9d5da'); }   // rivets
}
R(30, 28, 3, 8, '#8a6a4a'); R(30, 36, 2, 4, '#6f553b');                                     // rust streak under a rivet line
R(128, 29, 10, 5, '#6f8b92'); R(131, 34, 4, 3, '#6f8b92');                                  // condensation
for (let i = 0; i < 3; i++) { R(150 + i * 6, 29, 2, 6, '#cbc27a'); R(152 + i * 6, 30, 2, 4, '#cbc27a'); R(154 + i * 6, 31, 2, 2, '#cbc27a'); }  // airflow chevrons
// ---- vent-grate: louvred ceiling grate seen from below (lower rooms), 40 x 10 units
asset('vent-grate', 40, 10);
R(0, 0, 40, 10, '#5a666d'); R(1, 1, 38, 8, '#2b3438');
for (let x = 3; x < 38; x += 4) { R(x, 2, 2, 6, '#8d9ba2'); R(x, 2, 1, 6, '#c7d3d8'); }
R(0, 0, 40, 1, '#aebcc2'); R(0, 9, 40, 1, '#3a454b');
// ---- vent-grate-lit: the same grate seen from inside the duct; room light spills through the slats
asset('vent-grate-lit', 40, 10);
R(0, 0, 40, 10, '#6a767d'); R(1, 1, 38, 8, '#f1e7b0');
for (let x = 3; x < 38; x += 4) { R(x, 1, 2, 8, '#6a767d'); R(x + 1, 1, 1, 8, '#a8b4ba'); }
R(0, 0, 40, 1, '#c2cfd5'); R(0, 9, 40, 1, '#47525a');
fs.mkdirSync('tools/art/jobs', { recursive: true });
fs.writeFileSync('tools/art/jobs/vent-checkpoint.json', JSON.stringify({ ops }, null, 2)); console.log(ops.length);
