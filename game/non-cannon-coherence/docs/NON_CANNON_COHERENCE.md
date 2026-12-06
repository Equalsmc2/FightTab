# 1.60.0 — Non-Cannon Coherence

Based on 1.59.0 Non-Cannon Liquid (Part 1 project + Part 2 assets). Art direction: Kinetic Materialism. Make the things the interface already needs fun to use; no new toys, no decoration. Firebase configuration, security rules, feedback storage, networking and Creator Engine are byte-identical to 1.59.0.

## What changed

### Atmosphere (docs/js/noncannon-gl.js)
- The purple key light is back: a localized violet/magenta glow with a peach core sits on the horizon behind the play area, with cool and warm flank lights. The 1.51+ flowing colour ribbons remain, moved high into the sky and weakened, so they no longer compete with the play plane.
- Floor: violet base that deepens at grazing angles, light pools under spheres, contact shadows (fighter and bubble), and reflections displaced by the real ripple slope.
- **Floor grid always legible.** The world-space lattice (28-unit cells, dots at intersections) now has a resting brightness instead of only appearing with wave energy; passing waves still brighten and bend it. The Canvas fallback (`?ncgl=0`) got the same purple palette and a cheap 56-unit perspective grid (one batched path plus ~20 horizontal lines). It used to be teal and gridless.
- Spheres: three-lobe liquid pigment, wrap lighting from the key, purple floor bounce, a drifting broad sheen, 1.6% breathing, low-order silhouette waves. They now **dent** where they are struck. The dent's width, depth, stiffness and recovery depend on the attack family:
  - punch: narrow, quick snap;
  - kick: broad, deep, slow;
  - sweep: shallow and wobbly;
  - throw: a splash.
- The family is read from the move's key, animation and name (`moveTag`), not from its button. Canary 6M/jM/j2M and Janny 5H/6M/jM/j2M are kicks; 2x moves and slides are sweeps.

### The slime bubble replaces the chair (docs/js/slime.js, noncannon.js)
- New prop kind `slime`, appended to `FT.KINDS`, so existing script kind indices are unchanged. It is round, liftable, rubber, unbreakable and non-blocking. It sits in the lobby at x=658. It is still a native prop: punch, kick, juggle, pick up, carry overhead, throw, hit others with it, and carry it through the seam. Collaborative waiting in the online room works as before; there, the host owns it.
- **Soft body.** The radius is r(θ)=R0(1+a0+Σ_{k=2..6} a_k cos kθ+b_k sin kθ), using damped Rayleigh-drop modes.
  - Mode 1 is excluded (it is translation), and a0 keeps the enclosed area constant, so the bubble never scales uniformly.
  - A strike projects a Gaussian dent at the contact angle, half as instant displacement and half as inward velocity. The struck side compresses first:
    - from the left, the left side flattens;
    - an uppercut flattens the underside;
    - a stomp flattens the top;
    - a glancing contact adds a travelling, asymmetric component and spins the internal colour.
  - Speed stretches it along its travel; landing squashes it and it rebounds; at rest it sags slightly.
  - Successive impacts add into the same modes.
  - Bounded: amplitude limit 0.42 and velocity clamps. Under 4,000 ticks of absurd impulses (1e6 velocities, 1e9 impacts) the area stays within 3%.
- **Rendering.** WebGL draws it from the live modes, so the shadow, reflection and seam copy all follow the deformation. Internal colour lobes and highlights move with the shape, and strong hits stir it harder. The Canvas fallback has a simpler 2D version.
- **Internal combo counter.** The number is a dark violet pigment sampled in the body's own unit-disc space, so it stretches with the deformation and is clipped by the silhouette.
  - **Counting:** one count per real `strikeprop` contact, so persistent hitboxes cannot duplicate it while true multi-hits still count. The streak persists in the air and while carried, and is preserved through the seam. An attacker touching the ground does not reset it.
  - **Ending:** a meaningful landing (impact speed > 1.2) or 8 ticks at rest ends it. Resting contacts never re-trigger.
  - **On end:** the final number holds for 54 ticks, cooled in colour, then crossfades over 22 ticks back to a faint "0". A quiet SND01 `off` cue marks the end.
  - Kept restrained: no leaderboard, outline or popup.
- **Feel (lobby only).** Gentle buoyancy (net gravity 0.38) and air drag make juggling possible. Strikes are reshaped by intent: rising moves launch mostly upward, downward aerials spike it down, forward moves push further. This applies only to the bubble in the lobby; match balance and other props are untouched.
- **Navigation rule.** An attack spent on the bubble while it is airborne or carried cannot also activate a destination sphere. A resting bubble never blocks a strike on a sphere.
- **Spheres.** The bubble splashes a destination sphere only on true 3D contact (world distance including depth). Spheres far behind the play plane are never touched through their projected disc. A splash never activates anything.
- **Audio.** SND01 taps pitched by attack family with small random variation, a low tap on landing, and the `off` cue on a streak end. `interfaceSound(action, scale, rate)` takes an optional rate, clamped to 0.7–1.35.
- **Multiplayer.** The host is authoritative.
  - The bubble state rides in the host's existing pose packet as `slime {x,y,vx,vy,g,c,n,seq,im}`, validated by `cleanSlime`.
  - Guests draw an extrapolated, corrected ghost and predict their own strikes locally (deformation and count).
  - Guests send `ncBubble`. The host checks the range (140) and rate (one strike per 8 ticks per slot) before applying the impulse and the count, so several players can build one streak.
  - No new message types reach the match runtime, and the network edition string is unchanged.

## Verification (what was actually run)
- `node --test tests/*.test.cjs`: **559/559** pass.
  - New: `tests/noncannon-slime.test.cjs`, 8 tests covering:
    - seeding;
    - area/bounds/finiteness under absurd input;
    - directional dents;
    - count once per attack, across all three fighters;
    - one ending, the hold and the return to 0;
    - seam, carry and throw;
    - the navigation rule;
    - frozen time and 3D contact.
  - `noncannon-online.test.cjs`: the chair test was replaced by two bubble tests (the pose packet, plus guest strikes with rate/range limits and the ghost streak).
- `tools/qa/creator-all.sh`: **ALL PASSED**.
  - Authored-pose, live-pose and simulation equivalence hashes are unchanged.
  - The Creator real-browser suite passes.
  - The Non-Cannon real-browser suite passes: real J strikes by 3 characters on all 7 spheres, one transition each; walking through never activates; fallback strike works; no page errors.
- Firebase: `docs/js/config.js`, `net.js`, `feedback.js` and both rules fragments are byte-identical to 1.59.0 (`cmp`).
- Real Chromium (SwiftShader WebGL) stepped captures were inspected for:
  - idle;
  - punch from left and from right;
  - uppercut, stomp, sweep;
  - the streak 7, its hold, and the return to 0;
  - overhead carry;
  - punch, kick and sweep on spheres;
  - the `?ncgl=0` fallback;
  - a phone landscape view (844×390, iPhone 13 profile).
- Stress: 6,000 ticks of random input including special/ability buttons for Canary, Dummy and Janny. No NaN; outline radius 0.56–1.32 of rest; area 1.000; no destination activated.
- Performance (relative only): SwiftShader, 960×540, adaptive scale 0.40. Average frame 24.7 ms (1.59.0) vs 27.0 ms (1.60.0), about 9% more GPU work.

## Not verified
- Real hardware FPS on the low-power laptop baseline. Run `await FT.NonCannonGL.bench()` in the lobby and compare against 1.59.0.
- Two real browsers in multiplayer. The ghost, prediction and host validation are covered only by unit tests.
- Touch play on a real phone. The phone capture is emulated.
- Listening to the SND01 pitch variation by ear.
- Juggling skill ceiling with a human. A crude input bot reaches streaks of 2 (Canary, Janny) and 1 (Dummy). The scripted GIF reaches 6 by repositioning the fighter between strikes.
- Interactions with specific supernatural abilities (for example Janny duplicates striking the bubble) were not individually inspected. Frozen time is unit-tested; ability mashing is stable.

## Files
- New: `docs/js/slime.js`, `tests/noncannon-slime.test.cjs`, this file.
- Changed:
  - `docs/js/noncannon.js`, `noncannon-gl.js`, `sim.js` (kind), `carry.js` (grip), `render.js` (draw hook), `audio.js` (rate), `main.js` (`ncBubble`);
  - `docs/index.html` (script tag, `?v=1.60.0`);
  - `docs/js/util.js` (version);
  - `docs/data/release-notes.js`;
  - `tests/noncannon-online.test.cjs`.
