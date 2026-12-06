# FightTab 1.60.0 — Non-Cannon Coherence (review record)

Docs, review images and QA scripts only; game source and ZIPs are delivered separately.

- `docs/NON_CANNON_COHERENCE.md`: what changed, what was verified, what remains unverified.
- `docs/CONTINUATION.md`, `docs/NON_CANNON.md`, `docs/ARTISTIC_INTELLIGENCE.md`: updated copies from the 1.60.0 project.
- `shots/before-after-idle.png`: 1.59.0 vs 1.60.0 lobby (real Chromium, SwiftShader WebGL).
- `shots/bubble-*.png`, `shots/sheet-r4.png`: directional deformation:
  - rest;
  - punch from left and from right;
  - uppercut, stomp, sweep;
  - streak 7, ended hold, return to 0;
  - overhead carry.
- `shots/final-sphere-strikes.png`: punch vs kick on a destination sphere.
- `shots/final-lite.png`, `shots/final-phone.png`: `?ncgl=0` fallback; phone landscape (844×390).
- `shots/bubble-juggle.gif`: staged juggle. The fighter is repositioned beside the falling bubble before each strike. Shows the count 1→6, landing, hold, and return to 0.
- `qa/`: capture, stress and juggle-bot scripts (run against a local `tools/serve.mjs`), plus the new unit test file.
