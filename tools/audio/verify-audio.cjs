'use strict';
// Node mirror of the manifest-driven audio stage in UPLOAD_FIGHTTAB.bat. Usage: node tools/audio/verify-audio.cjs [projectRoot]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const EXT = /\.(mp3|wav|ogg|m4a|flac)$/i;
function walk(d) { const out = []; if (!fs.existsSync(d)) return out; for (const n of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, n.name); if (n.isDirectory()) out.push(...walk(p)); else out.push(p); } return out; }
function stage(root) {
  const m = JSON.parse(fs.readFileSync(path.join(root, 'docs/audio/audio-manifest.json'), 'utf8'));
  const ok = {}; for (const [k, v] of Object.entries(m.files)) if (v.publishable === true && v.sha256) ok[k] = v.sha256.toLowerCase();
  const approved = [], withheld = [], mismatch = [], missing = [];
  for (const d of ['docs/audio', 'docs/music']) for (const f of walk(path.join(root, d)).filter(f => EXT.test(f))) {
    const rel = path.relative(root, f).split(path.sep).join('/');
    if (rel in ok) { if (crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') === ok[rel]) approved.push(rel); else { mismatch.push(rel); fs.rmSync(f); } } else { withheld.push(rel); fs.rmSync(f); }
  }
  for (const rel of Object.keys(ok)) if (!fs.existsSync(path.join(root, rel))) missing.push(rel);
  const bank = path.join(root, 'docs/js/sample-bank.js');
  if (fs.existsSync(bank)) for (const mm of fs.readFileSync(bank, 'utf8').matchAll(/"([^"\/\\]+\.(?:mp3|wav|ogg))"/g)) { const rel = 'docs/audio/' + mm[1]; if (!approved.includes(rel)) missing.push(rel + ' (referenced by the sample bank)'); }
  for (const rel of ['docs/music/boogie-party.mp3', 'docs/music/heavy-battle-1.mp3', 'docs/music/noncannon-clair-de-lune.mp3']) if (!approved.includes(rel)) missing.push(rel + ' (required music)');
  return { approved, withheld, mismatch, missing: [...new Set(missing)] };
}
module.exports = { stage };
if (require.main === module) { const r = stage(path.resolve(process.argv[2] || '.')); console.log(`approved ${r.approved.length}, withheld ${r.withheld.length}, mismatch ${r.mismatch.length}, missing ${r.missing.length}`); if (r.mismatch.length || r.missing.length) { console.error(r); process.exit(1); } }
