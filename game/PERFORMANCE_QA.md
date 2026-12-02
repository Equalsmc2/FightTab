# FightTab 1.12.5 — Performance & Neck Repair
Base: 1.12.4 Pixel Restoration. No new image generation or art redesign.

## Changes
- FPS counter in lower-right corner, enabled by default; Settings → Show frame rate (FPS) toggles it. Measures requestAnimationFrame presentation cadence over a rolling half-second sample (not the fixed 60Hz simulation tick); resets on hidden-tab gaps. Text updates twice per second.
- Eliminate full-screen canvas copying on ordinary live frames. Each frozen viewport still captures its first stopped frame and retains it until personal time resumes. Time-resume reveal stays independent; live viewport snapshots are released.
- Reuse ImageData upload buffers per native density and recycle evicted internal character canvases. Public cel objects remain stable after eviction. Same native pixel grid and cache limits, no motion quantization or detail reductions.
- Add a rotated, local neck bridge between the collar and inner head plate; only transparent gaps are filled. Existing head/jacket art, neck anchor and pose timing unchanged.

## Verification
- Final Node regression suite 413/413, including native neck continuity across authored poses, all 39 attack contact/start/recovery samples, both palettes, head offsets and rotated directional poses.
- Deterministic fingerprint both base and candidate: db6a3c92-d543308a-425c9621. Simulation, moves, input, animation keys, locomotion, hair/cloth physics, item locators, world geometry, audio and networking sources unchanged. Wire edition unchanged.
- Live Chromium keyboard checks: overlapping personal stops and independent viewport latches, post-stop reveal and stored projectile release (rerun on final revision); full locomotion including air jump, wall kick, slide jump, vault, climb, mantle and cart balance; walk/jog/sprint transition; personal-time trombone/net/grab/throw/door timing; flag pickup, catch, passing and scoring; dynamic uniform cloth both directions/teams. Some broad keyboard checks were on the first optimization revision before final neck-mask refinement; final full suite and focused browser checks passed afterward.
- New FPS browser test: real updates, UI toggle, practice movement, resize, no live snapshot allocation, public cel stability after eviction, exact recycled raster upload. No page errors. Screenshot inspected.

## Local performance sample (not a hardware guarantee)
Headless Chromium, 1280×720, seeded 4v4 CPU match with fighters initially grouped, 119 frame gaps per mode. Same workload and resolution. Render time is per Renderer.frame call; FPS is aggregate presented frame cadence. One sample per baseline/final build; process load and diverging AI timing can affect results.

| Mode | Render p50 ms old → new | Render p95 ms old → new | Mean FPS old → new |
|---|---:|---:|---:|
| Single view | 8.8 → 8.0 | 10.4 → 10.3 | 59.0 → 53.7 |
| Split view | 5.1 → 3.8 | 13.0 → 8.0 | 54.1 → 60.0 |

Rendering work decreased in these samples, particularly split screen, but single-view presented FPS was worse. No universal FPS improvement claimed. Native art remains full quality; further hardware profiling recommended.

## Limits
Browser tests execute installed scripts inline. Direct HTTP launch was blocked by environment policy; direct file/Pages launch, persistent settings on an ordinary web origin, live Internet multiplayer, Windows BAT execution, physical controllers and exhaustive human playtesting remain unverified. No deployment. Campus art and gameplay not modified. No claim of complete visual review of every frame.
