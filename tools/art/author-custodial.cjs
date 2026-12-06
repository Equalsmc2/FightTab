// Authors the custodial closet interior (layer-1 space behind the hall). Pure rect ops -> reviewable art-agent job.
// 1 art unit = 1.5 world px. Room 600x450 world px = 400x300 units. Standing line is the bottom row; shelf
// boards sit at world heights 100/200/300 above it (art y 233 / 167 / 100) to match the real ledge platforms.
const fs = require('fs');
const W = 400, H = 300, CHUNK = 200, rects = [];
// Authored with the doorway on the left, then mirrored: the closet opens off the bathroom's stall-free left end,
// so its doorway is on the closet's RIGHT edge.
const R = (x, y, w, h, c) => rects.push([W - x - w, y, w, h, c]);
// --- shell: ceiling, cinder-block wall, painted dado, concrete floor
R(0, 15, W, 258, '#a3a58f');
for (let y = 24; y < 150; y += 14) { R(0, y + 12, W, 2, '#8c8f7b'); R(0, y + 2, W, 1, '#b4b69f'); for (let x = (y / 14) % 2 ? -18 : 0; x < W; x += 36) R(x + 34, y, 2, 13, '#8c8f7b'); }
R(0, 150, W, 123, '#5f6e66'); R(0, 147, W, 4, '#3d4a47'); R(0, 151, W, 2, '#8da496');
for (let x = 0; x < W; x += 40) R(x, 156, 1, 117, '#546259');
// --- ceiling pipes (warm brown/steel), with joints and a slow drip stain
R(0, 17, W, 5, '#6f6a5c'); R(0, 18, W, 1, '#a39d86'); for (const x of [60, 150, 300, 380]) { R(x, 15, 6, 9, '#4e4a40'); R(x + 1, 16, 2, 7, '#8a846d'); }
R(318, 22, 3, 36, '#6f6a5c'); R(318, 22, 1, 36, '#a39d86'); R(330, 36, 2, 5, '#6aa0b2');
// --- bare bulb and a stepped pool of warm light (the room's one strong value anchor)
R(121, 15, 1, 20, '#2f3533'); R(117, 35, 9, 8, '#f6e7a6'); R(119, 37, 5, 4, '#fffbe2');
for (const [r, c] of [[58, '#aeab8b'], [44, '#b9b592'], [30, '#c6c09a'], [17, '#d4cca0']]) { const rv = Math.round(r * .55); for (let dy = -rv; dy < rv; dy++) { const hw = Math.round(r * Math.sqrt(1 - (dy / rv) ** 2)); R(121 - hw, 40 + dy, hw * 2, 1, c); } }
R(117, 35, 9, 8, '#f6e7a6'); R(119, 37, 5, 4, '#fffbe2');
// --- ceiling vent bay over the top shelf (world x 270..390): grate, frame, duct stub
R(176, 12, 88, 9, '#2f3b3f'); R(179, 14, 82, 5, '#162024'); for (let x = 182; x < 260; x += 7) R(x, 14, 3, 5, '#6f8189'); R(176, 21, 88, 2, '#85989f');
R(176, 12, 3, 12, '#6f8189'); R(261, 12, 3, 12, '#6f8189');
// --- steel racking: free-standing floor-to-top units. Posts reach the floor, back panels fill the bay, boards carry
// contact shadows and every item rests on a board. The three platform boards (art y 233 / 167 / 100) are real ledges.
const rack = (x, w, top, boards) => {
  const base = 289;
  R(x + 4, top, w - 8, base - top, '#2b3840');                                   // back panel: the bay is solid, nothing floats
  for (let y = top + 6; y < base; y += 8) R(x + 4, y, w - 8, 1, '#34444e');   // pegboard grooves
  for (const [px, sh] of [[x, 1], [x + w - 4, 0]]) { R(px, top, 4, base - top, '#4a5d69'); R(px + (sh ? 0 : 3), top, 1, base - top, sh ? '#8ea6b3' : '#2a373f'); R(px - 1, base - 1, 6, 3, '#1b2226'); }
  for (const y of boards) { R(x, y, w, 3, '#9db3bf'); R(x, y + 3, w, 3, '#3d4d58'); R(x + 4, y + 6, w - 8, 4, '#1f2a31'); R(x + 4, y + 10, w - 8, 2, '#26333a'); }
  R(x, base - 2, w, 4, '#3d4d58'); R(x - 3, base + 2, w + 6, 3, '#35393a');       // kick plate and floor contact shadow
  if (top < 150) R(x + w, top + 6, 5, 150 - top - 6, '#8e917b'); R(x + w, Math.max(top + 6, 150), 5, base - Math.max(top + 6, 150) - 4, '#4b5851');   // shadow cast on block and dado
};
const box = (x, y, w, h, a, b) => { R(x, y - h, w, h, a); R(x + 1, y - h + 1, w - 2, 2, b); R(x, y - h, 1, h, '#6d5030'); R(x + w - 1, y - h, 1, h, '#8d6c40'); R(x + 3, y - 4, w - 6, 1, '#6d5030'); };
const jug = (x, y, c) => { R(x, y - 12, 9, 12, c); R(x + 2, y - 15, 5, 3, '#e8e8dc'); R(x + 1, y - 11, 2, 9, '#ffffff22'.slice(0, 7)); };
const ream = (x, y) => { R(x, y - 5, 12, 5, '#e6e1cf'); R(x, y - 5, 12, 1, '#fffaf0'); R(x, y - 1, 12, 1, '#b9b39a'); };
// R1: tall rack (boards 100 [platform], 167, 233 [platform], bottom 282), R2: low rack (boards 167 [platform], 233, 282)
rack(167, 100, 100, [100, 167, 233, 282]);
rack(47, 93, 167, [167, 233, 282]);
// R1 stock: items on the boards, kept low so fighters stay readable
box(172, 282, 22, 18, '#b58f5a', '#d9b87d'); box(197, 282, 20, 14, '#a07a49', '#d2ae74'); box(222, 282, 24, 20, '#b58f5a', '#d9b87d'); box(249, 282, 14, 12, '#a07a49', '#d2ae74');
for (const x of [174, 196, 218]) ream(x, 233); jug(240, 233, '#4f8fb0'); jug(251, 233, '#d8b23a');
for (const x of [174, 187]) ream(x, 167); box(214, 167, 20, 12, '#b58f5a', '#d9b87d'); jug(242, 167, '#c0553f');
for (const x of [176, 188, 200]) { R(x, 93, 8, 7, '#e6e1cf'); R(x + 1, 94, 6, 1, '#fffaf0'); } box(228, 100, 22, 10, '#a07a49', '#d2ae74');
// R2 stock
box(52, 282, 24, 16, '#a07a49', '#d2ae74'); box(79, 282, 18, 22, '#b58f5a', '#d9b87d'); jug(102, 282, '#d8b23a'); jug(113, 282, '#4f8fb0'); box(122, 282, 14, 12, '#a07a49', '#d2ae74');
for (const x of [52, 66, 80]) ream(x, 233); jug(106, 233, '#c0553f'); jug(117, 233, '#4f8fb0');
for (const [x, c] of [[56, '#4f8fb0'], [62, '#d8b23a'], [68, '#4f8fb0'], [112, '#c0553f'], [118, '#d8b23a']]) { R(x, 167 - 11, 4, 11, c); R(x + 1, 167 - 13, 2, 2, '#e8e8dc'); }
// --- mop station on the back wall: rail on wall brackets, mops hanging to the bucket, bucket and wringer standing on the floor
R(300, 168, 62, 3, '#3d4d58'); R(300, 168, 62, 1, '#9db3bf'); for (const bx of [303, 356]) { R(bx, 168, 3, 12, '#2c3b40'); R(bx - 1, 176, 5, 4, '#4a5d69'); }
for (const [x, c] of [[308, '#cfc28a'], [326, '#7e8e98'], [346, '#cfc28a']]) { R(x, 171, 2, 78, '#8a6c47'); R(x - 5, 247, 12, 16, c); R(x - 4, 248, 10, 2, '#efe4b0'); for (let i = 0; i < 12; i += 3) R(x - 5 + i, 262, 2, 3, c); }
R(271, 262, 20, 22, '#c9a22a'); R(271, 262, 20, 3, '#e8c84a'); R(272, 266, 18, 1, '#7a6414'); R(289, 252, 2, 12, '#4a5d69'); R(268, 284, 26, 3, '#35393a');
// --- supply cabinet against the right wall: closed steel body standing on its feet, slatted door in front is live geometry
R(358, 196, 42, 100, '#2f3b3f'); R(361, 199, 36, 92, '#1b2528'); for (const y of [226, 252, 278]) R(361, y, 36, 3, '#5d737e');
for (const [x, y, c] of [[366, 214, '#4f8fb0'], [374, 214, '#d8b23a'], [382, 214, '#4f8fb0'], [368, 240, '#e6e1cf'], [380, 240, '#c0553f'], [366, 266, '#d8b23a'], [378, 266, '#4f8fb0']]) R(x, y, 6, 10, c);
R(356, 291, 6, 6, '#1b2226'); R(394, 291, 6, 6, '#1b2226'); R(356, 297, 44, 3, '#35393a');
// --- high frosted window, cold daylight against the warm bulb
R(260, 44, 56, 28, '#38474b'); R(263, 47, 50, 22, '#b3d0cd'); R(265, 49, 46, 2, '#e8f1e6'); R(287, 47, 2, 22, '#7c9a98');
// --- doorway to the bathroom (world x 600 after mirroring): steel jamb, lintel and caution strip
R(0, 205, 22, 12, '#3d4d58'); R(0, 205, 22, 2, '#9db3bf'); R(0, 217, 7, 83, '#3d4d58'); R(0, 217, 2, 83, '#9db3bf'); R(5, 217, 2, 83, '#25323a');
for (let y = 224; y < 282; y += 8) { R(7, y, 3, 4, '#e0b92d'); R(7, y + 4, 3, 4, '#22282a'); }
R(14, 195, 30, 8, '#2c3b40'); R(15, 196, 28, 6, '#2c3b40');
// --- threshold hazard tape on the floor strip at the doorway
for (let x = 0; x < 30; x += 12) { R(x, 288, 6, 6, '#d6b22b'); R(x + 6, 288, 6, 6, '#22282a'); }
const ops = [];
for (let i = 0; i < W / CHUNK; i++) {
  const key = 'custodial-checkpoint-' + i; ops.push({ op: 'asset.create', library: 'room', key, w: CHUNK, h: H });
  for (const [x, y, w, h, c] of rects) { const lo = Math.max(x, i * CHUNK), hi = Math.min(x + w, (i + 1) * CHUNK); if (hi > lo && h > 0) ops.push({ op: 'rect', library: 'room', key, args: [lo - i * CHUNK, y, hi - lo, h], color: c }); }
}
fs.mkdirSync('tools/art/jobs', { recursive: true }); fs.writeFileSync('tools/art/jobs/custodial-checkpoint.json', JSON.stringify({ ops }, null, 2)); console.log(ops.length);
