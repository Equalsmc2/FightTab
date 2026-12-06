// Low-profile maintenance duct art (replaces the first 84px duct, which dwarfed the crawler).
// Duct room is 60 world px high = 40 units. Runtime layers: ceiling cutaway rows 0..7, projected floor plane rows 34..40,
// so the wall panel only occupies rows 8..33 and stays transparent elsewhere. 1 art unit = 1.5 world px.
// The old vent-duct / vent-grate-lit assets stay in the library (unused) because the gate has no asset.delete.
const fs = require('fs');
const ops = [];
let key;
const asset = (k, w, h) => { key = k; ops.push({ op: 'asset.create', library: 'room', key, w, h }); };
const R = (x, y, w, h, c) => ops.push({ op: 'rect', library: 'room', key, args: [x, y, w, h], color: c });
asset('vent-duct-low', 200, 40);
R(0, 8, 200, 26, '#7d8b92');
for (let p = 0; p < 2; p++) {
  const x = p * 100;
  R(x, 8, 2, 26, '#46535a'); R(x + 2, 8, 1, 26, '#a9b8bf');                                // seam + highlight
  for (let u = x + 8; u < x + 98; u += 7) R(u, 10, 1, 22, p ? '#84929a' : '#8896a0');       // brushed streaks
  R(x + 3, 15, 96, 3, '#a7b5bb'); R(x + 3, 18, 96, 1, '#56646b');                          // stiffener rib (lit top, shaded under)
  R(x + 3, 26, 96, 2, '#5b686f'); R(x + 3, 28, 96, 1, '#9aa8ae');
  for (const [rx, ry] of [[x + 6, 10], [x + 94, 10], [x + 6, 30], [x + 94, 30]]) { R(rx, ry, 2, 2, '#3f4a50'); R(rx, ry, 1, 1, '#c9d5da'); }   // rivets
}
R(30, 19, 3, 6, '#8a6a4a'); R(30, 25, 2, 3, '#6f553b');                                    // rust streak under a rivet line
R(128, 20, 10, 4, '#6f8b92'); R(131, 24, 4, 2, '#6f8b92');                                 // condensation
for (let i = 0; i < 3; i++) { R(150 + i * 6, 19, 2, 5, '#cbc27a'); R(152 + i * 6, 20, 2, 3, '#cbc27a'); R(154 + i * 6, 21, 2, 1, '#cbc27a'); }  // airflow chevrons
asset('vent-grate-lit-low', 40, 6);
R(0, 0, 40, 6, '#6a767d'); R(1, 1, 38, 4, '#f1e7b0');
for (let x = 3; x < 38; x += 4) { R(x, 1, 2, 4, '#6a767d'); R(x + 1, 1, 1, 4, '#a8b4ba'); }
R(0, 0, 40, 1, '#c2cfd5'); R(0, 5, 40, 1, '#47525a');
fs.mkdirSync('tools/art/jobs', { recursive: true });
fs.writeFileSync('tools/art/jobs/vent-low-checkpoint.json', JSON.stringify({ ops }, null, 2)); console.log(ops.length);
