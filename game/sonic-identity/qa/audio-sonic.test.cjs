'use strict';
// 1.62.0 Sonic Identity: manifest/licensing, bank integrity, and event->sound choreography against a recording AudioContext.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto');
const FT0 = require('./load.cjs'); const root = path.join(__dirname, '..'), docs = path.join(root, 'docs');
const manifest = JSON.parse(fs.readFileSync(path.join(docs, 'audio/audio-manifest.json'), 'utf8'));
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const media = d => fs.readdirSync(path.join(docs, d)).filter(n => /\.(mp3|wav|ogg)$/i.test(n)).map(n => d + '/' + n);

test('manifest: every published audio/music file is listed with creator, source, licence, modification and a matching hash', () => {
  const actual = [...media('audio'), ...media('music')].map(p => 'docs/' + p).sort();
  assert.deepEqual(actual, Object.keys(manifest.files).sort());
  for (const [rel, m] of Object.entries(manifest.files)) {
    assert.equal(sha(path.join(root, rel)), m.sha256, rel);
    assert.equal(m.publishable, true, rel);
    assert.ok(m.originalAssets?.length && m.modification && m.licenses?.length && m.creatorCredit?.length, rel);
    for (const a of m.originalAssets) { assert.ok(a.creator && a.license, rel); if (!/original synthesis|Project original/.test(a.creator + a.license)) assert.ok(a.sourceUrl, rel); }
    if (m.licenses.includes('CC BY 4.0')) assert.equal(m.attributionRequired, true, rel);
  }
  const text = JSON.stringify(manifest.files);
  for (const banned of ['BlazBlue', 'Melty', 'Under Night', 'UNIB', 'Limbus', 'Atk_', 'Cmn_']) assert.ok(!text.includes(banned), banned);
  assert.ok(manifest.removedUnverified.length > 50);
  for (const r of manifest.removedUnverified) assert.ok(!fs.existsSync(path.join(root, r.file)) || (r.sameNameReplacement && manifest.files[r.file]), r.file);
});

test('sample bank resolves to published files and no audio file is unreferenced', () => {
  require('../docs/js/sample-bank.js'); const bank = globalThis.FT.sampleBank;
  const used = new Set(Object.values(bank).flat());
  for (const n of used) assert.ok(manifest.files['docs/audio/' + n]?.publishable, n);
  const onDisk = media('audio').map(p => path.basename(p));
  assert.deepEqual([...used].sort(), onDisk.sort());
  assert.ok(!fs.readFileSync(path.join(docs, 'js/audio.js'), 'utf8').match(/harrison-(instrumental|yomotion)/));
});

test('publishing stage mirrors the uploader: unlisted and edited audio is withheld, a clean copy passes', () => {
  const { stage } = require('../tools/audio/verify-audio.cjs');
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ftstage-')); fs.cpSync(docs, path.join(tmp, 'docs'), { recursive: true });
  let r = stage(tmp); assert.deepEqual([r.missing, r.mismatch, r.withheld], [[], [], []]); assert.ok(r.approved.length >= 270);
  fs.writeFileSync(path.join(tmp, 'docs/audio/stolen-clip.mp3'), 'x'); fs.appendFileSync(path.join(tmp, 'docs/audio/block-1.mp3'), 'x'); fs.rmSync(path.join(tmp, 'docs/music/boogie-party.mp3'));
  r = stage(tmp); assert.deepEqual(r.withheld, ['docs/audio/stolen-clip.mp3']); assert.deepEqual(r.mismatch, ['docs/audio/block-1.mp3']);
  assert.ok(r.missing.some(m => m.includes('boogie-party')) && r.missing.some(m => m.includes('block-1')));
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('credits orb credits every distributed third-party source', () => {
  const ui = fs.readFileSync(path.join(docs, 'js/ui.js'), 'utf8');
  for (const s of ['Helton Yan', 'heltonyan.itch.io/retroanimesfx', 'rubberduck', 'Till Behrend', 'legoluft', 'Boogie Party', 'Kevin MacLeod (incompetech.com)', 'Licensed under Creative Commons: By Attribution 4.0 License', 'MintoDog', 'Clair de Lune', 'SND01'])
    assert.ok(ui.includes(s), s);
});

// ---- behavioural harness: recording AudioContext + media elements
function harness() {
  const param = () => ({ value: 0, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ connect(x) { this.out = x; return x; }, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
  const shots = []; let clock = 0;
  class AC { get currentTime() { return clock; } constructor() { this.state = 'running'; this.sampleRate = 44100; this.destination = node(); }
    createGain() { return node(); } createDynamicsCompressor() { return node(); } createBiquadFilter() { const n = node(); n.isFilter = true; return n; } createStereoPanner() { return node(); } createOscillator() { return node(); }
    createBuffer() { return { getChannelData() { return new Float32Array(44100); } }; }
    createBufferSource() { const n = node(); n.start = function () { shots.push({ name: n.buffer?.name, rate: n.playbackRate.value, vol: n.dest?.gain.value, hz: n.dest?.out?.isFilter ? n.dest.out.frequency.value : null, pan: (n.dest?.out?.out || n.dest?.out)?.pan?.value }); }; const c = n.connect; n.connect = x => { n.dest = x; return x; }; return n; }
    decodeAudioData(ab) { return Promise.resolve({ name: Buffer.from(ab).toString() }); } resume() { return Promise.resolve(); } }
  const els = [];
  class Media { constructor(src) { this.src = src || ''; this.paused = true; this.volume = 1; this.muted = false; this.plays = 0; this.seeks = 0; this._t = 0; this.readyState = 4; this.L = {}; els.push(this); }
    set currentTime(v) { this._t = v; this.seeks++; } get currentTime() { return this._t; } addEventListener(t, f) { (this.L[t] ||= []).push(f); } load() {} pause() { this.paused = true; (this.L.pause || []).forEach(f => f()); } play() { this.paused = false; this.plays++; (this.L.playing || []).forEach(f => f()); return Promise.resolve(); } }
  let tickFn = null;
  const FT = { ...FT0, version: '9.9.9', ProjectionFX: { speed: f => f.spd || 0, barrierTier: () => 0 } };
  const ctx = { FT, AudioContext: AC, Audio: Media, URL, Buffer, document: { baseURI: 'https://x.test/g/', hidden: false, addEventListener() {} }, localStorage: { getItem() { return null; }, setItem() {} }, addEventListener() {},
    setInterval: fn => { tickFn = fn; return 1; }, clearInterval() {}, setTimeout: fn => { fn(); return 0; }, performance: { now: () => clock * 1000 }, Math, Set, Map, Promise, console,
    fetch: url => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new Uint8Array(Buffer.from(decodeURIComponent(String(url)).split('audio/')[1].split('?')[0])).buffer) }) };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(docs, 'js/sample-bank.js'), 'utf8'), ctx); vm.runInContext(fs.readFileSync(path.join(docs, 'js/audio.js'), 'utf8'), ctx);
  const a = ctx.FT.Audio; let ac;
  const fighters = {};
  const world = { stops: [], fighters: [], match: {}, fighter: id => fighters[id] };
  return { a, shots, els, fighters, world,
    async boot() { await a.unlock({ isTrusted: true }); await a.loadSamples(); },
    async tick(n = 1, dt = .06) { for (let i = 0; i < n; i++) { clock += dt; tickFn && tickFn(); await Promise.resolve(); await Promise.resolve(); } },
    ctx, clock: () => clock };
}
const names = h => h.shots.map(s => s.name);
async function ready() { const h = harness(); await h.boot(); h.shots.length = 0; return h; }
const ev = (t, o = {}) => ({ t, room: 0, x: 0, y: 0, id: 0, ...o });

test('missed swings are only whooshes; hits, blocks and parries are distinct sounds; heavier means louder', async () => {
  const h = await ready(), A = h.a;
  A.consume([ev('swing', { char: 'canary', move: '5L', lvl: 1 })], 0, 0); assert.ok(names(h).every(n => /^swing1-canary/.test(n)), names(h).join());
  assert.ok(!names(h).some(n => /^(punch|kick|block|mat-)/.test(n)));
  h.shots.length = 0; await h.tick(1, 1);
  A.consume([ev('hit', { char: 'janny', move: '5L', lvl: 1, by: 1, id: 2 })], 0, 0); const light = h.shots[0]; assert.match(light.name, /^(punch|kick)1-janny/);
  h.shots.length = 0; await h.tick(1, 1);
  A.consume([ev('hit', { char: 'janny', move: '5H', lvl: 3, by: 1, id: 2 })], 0, 0); const heavy = h.shots[0]; assert.match(heavy.name, /^(punch|kick)3-janny/); assert.ok(heavy.vol > light.vol);
  h.shots.length = 0; await h.tick(1, 1);
  A.consume([ev('block', { lvl: 2 })], 0, 0); assert.match(names(h)[0], /^block-[123]/); await h.tick(1, 1); h.shots.length = 0;
  A.consume([ev('block', { lvl: 0 })], 0, 0); assert.equal(names(h)[0], 'block-chip.mp3'); await h.tick(1, 1); h.shots.length = 0;
  A.consume([ev('parry')], 0, 0); assert.match(names(h)[0], /^parry-/);
});

test('each character has its own bank for the same attack', async () => {
  const seen = {};
  for (const ch of ['dummy', 'canary', 'janny']) { const h = await ready(); h.a.consume([ev('hit', { char: ch, move: '5M', lvl: 2, by: 1, id: 2 })], 0, 0); seen[ch] = h.shots[0].name; }
  assert.equal(new Set(Object.values(seen).map(n => n.split('-')[1])).size, 3, JSON.stringify(seen));
});

test('Harrison: strikes rise with real speed and with each strike of a rapid sequence', async () => {
  const h = await ready(), A = h.a; h.fighters[1] = { id: 1, char: 'dummy', spd: 0 };
  A.sync(h.world, 0, { id: 0, x: 0, char: 'canary', room: 0, grounded: false, hp: 100, vx: 0 }); h.shots.length = 0;
  const hit = async (combo) => { await h.tick(1, 1); h.shots.length = 0; A.consume([ev('hit', { char: 'dummy', move: '5L', lvl: 1, by: 1, id: 2, combo })], 0, 0); return h.shots[0].rate; };
  const slow = await hit(2); h.fighters[1].spd = 50; const fast = await hit(2), later = await hit(5);
  assert.ok(fast > slow && later > fast, [slow, fast, later].join());
});

test('materials: weight from impact power, resting contacts silent, per-prop dedup, glass and trombone distinct', async () => {
  const h = await ready(), A = h.a;
  A.consume([ev('impact', { mat: 'wood', kind: 'chair', power: 20, propId: 7 })], 0, 0); assert.match(names(h)[0], /^mat-wood-fall1/);
  await h.tick(1, 1); h.shots.length = 0; A.consume([ev('impact', { mat: 'metal', kind: 'locker', power: 95, propId: 8 })], 0, 0); assert.match(names(h)[0], /^mat-metal-hit3/);
  h.shots.length = 0; A.consume([ev('impact', { mat: 'metal', kind: 'locker', power: 95, propId: 8 })], 0, 0); assert.equal(h.shots.length, 0, 'same prop inside 140 ms');
  await h.tick(1, 1); A.consume([ev('impact', { mat: 'wood', kind: 'chair', power: 5, propId: 9 })], 0, 0); assert.equal(h.shots.length, 0, 'resting contact');
  A.consume([ev('shatter', { mat: 'glass', kind: 'window' })], 0, 0); assert.equal(names(h)[0], 'glass-shatter.mp3');
  await h.tick(1, 1); h.shots.length = 0; A.consume([ev('strikeprop', { mat: 'metal', kind: 'trombone', lvl: 2, id: 3 })], 0, 0); assert.equal(names(h)[0], 'trombone-hit.mp3');
  await h.tick(1, 1); h.shots.length = 0; A.consume([ev('strikeprop', { mat: 'x', kind: 'slime', lvl: 2, id: 4 })], 0, 0); assert.equal(h.shots.length, 0, 'bubble has its own sound');
  const light = (A.matName('wood', 'chair'), 1); assert.equal(A.matName('glass', 'x'), 'glass'); assert.equal(A.matName(null, 'locker'), 'metal'); assert.equal(A.matName('stone', 'x'), 'stone'); assert.equal(A.matName(null, 'ball'), 'body');
});

test('Non-Cannon bubble impacts are soft and scale with force', async () => {
  const h = await ready(), A = h.a; A.slimeImpact(.1, 1); await h.tick(1, 1); A.slimeImpact(1.2, 1);
  assert.ok(names(h).every(n => /^slime-/.test(n))); assert.ok(h.shots[1].vol > h.shots[0].vol * 1.5); assert.ok(h.shots[1].rate < h.shots[0].rate);
});

test('Canary time stop, ratchet and cushion; Janny stages; Harrison fracture/failure use their own sounds', async () => {
  const h = await ready(), A = h.a; const one = async (e, extra) => { await h.tick(1, 1); h.shots.length = 0; A.consume([ev(e, extra)], 0, 0); return names(h).join(); };
  assert.equal(await one('stop', { id: 0 }), 'time-stop.mp3'); assert.equal(await one('resume'), 'time-resume.mp3');
  assert.equal(await one('cushionplant'), 'cushion-plant.mp3'); assert.equal(await one('cushionburst'), 'cushion-burst.mp3');
  assert.equal(await one('stickyThrow'), 'janny-flick.mp3'); assert.equal(await one('stickyPlace'), 'janny-place.mp3'); assert.equal(await one('stickyRecall'), 'janny-peel.mp3,janny-pull.mp3'); assert.equal(await one('stickyMerge'), 'janny-merge.mp3');
  assert.equal(await one('wooddeny'), 'wood-fail.mp3');
  assert.match(await one('woodbankbreak', { id: 1, barrier: 1, speed: 30 }) + '', /fracture|wood-perfect/);
});

test('music: Boogie Party continues across fights, yields exclusively to Heavy Battle 1, returns to Clair de Lune lobby', async () => {
  const h = await ready(), A = h.a; A.music('match'); await h.tick(40);
  const boogie = h.els.find(e => /boogie-party\.mp3/.test(e.src) && !e.paused); assert.ok(boogie, 'Boogie Party plays in a match'); assert.ok(boogie.volume > 0);
  const plays = boogie.plays, seeks0 = boogie.seeks; A.music('match'); await h.tick(5); assert.equal(boogie.plays, plays, 'no restart'); assert.equal(boogie.seeks, seeks0);
  // Harrison speed music: solo speed monitoring drives the existing YOmotion level
  h.fighters[5] = { id: 5, char: 'dummy', spd: 40, woodChain: true, woodStored: false, hp: 100, room: 0, x: 0 };
  A.sync({ ...h.world, fighter: id => h.fighters[id] }, 0, h.fighters[5], true); await h.tick(60);
  const heavy = h.els.find(e => /heavy-battle-1\.mp3/.test(e.src)); assert.ok(heavy && !heavy.paused, 'Heavy Battle 1 plays at speed'); assert.ok(heavy.volume > 0);
  assert.ok(boogie.paused, 'combat music is not playing under the speed track'); assert.ok(!h.els.some(e => /harrison/.test(e.src)));
  h.fighters[5].spd = 0; A.sync({ ...h.world, fighter: id => h.fighters[id] }, 0, h.fighters[5], true); await h.tick(120);
  assert.ok(heavy.paused && !boogie.paused, 'combat music returns after the speed track'); assert.equal(boogie.seeks, seeks0, 'position kept');
  A.music('noncannon'); await h.tick(80); assert.ok(boogie.paused); assert.ok(h.els.some(e => /clair-de-lune/.test(e.src) && !e.paused));
  A.music('match'); await h.tick(80); assert.ok(!boogie.paused && boogie.seeks === seeks0, 'resumes in place'); assert.ok(h.els.find(e => /clair-de-lune/.test(e.src)).paused);
});

test('sound through walls (1.62.1): loud events from a connected room are muffled by door state and distance; quiet ones are not heard', async () => {
  const C = FT0.campus, d = C.doors.find(x => C.areaId(x.a) !== C.areaId(x.b)), here = C.areaId(d.a), there = C.areaId(d.b);
  const h = await ready(), A = h.a; h.world.doors = { [d.id]: { state: 'open' } };
  A.sync(h.world, here, { id: 0, x: d.x0 - 400, char: 'canary', room: here, grounded: false, hp: 100, vx: 0 }); h.shots.length = 0;
  const open = A.route(there, here); assert.ok(open && open.hops >= 1 && open.muffle > 1000 && open.vol > .5);
  A.consume([ev('ko', { room: there, id: 9 })], here, 0); assert.equal(h.shots.length, 1); const o = h.shots[0]; assert.ok(o.hz > 1000 && o.hz <= 1500); assert.ok(o.pan > 0, 'door is to the right');
  await h.tick(1, 1); h.shots.length = 0; h.world.doors[d.id].state = 'closed'; A.consume([ev('ko', { room: there, id: 9 })], here, 0);
  const c = h.shots[0]; assert.ok(c.hz < o.hz && c.vol < o.vol, 'closed door is duller and quieter');
  await h.tick(1, 1); h.shots.length = 0; A.consume([ev('swing', { room: there, id: 9, char: 'canary', move: '5L', lvl: 1 }), ev('hit', { room: there, char: 'canary', move: '5L', lvl: 1, by: 9, id: 8 })], here, 0);
  assert.equal(h.shots.length, 0, 'light swings and hits stay in their room');
  assert.equal(A.route(there, here + 999), null); assert.equal(A.route(here, here), null);
});
