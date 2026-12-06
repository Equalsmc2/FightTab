# 1.52.0 update

See `NON_CANNON_TOGETHER.md` for the periodic roster and new online waiting room. The previous notes below describe the base rendering and release/feedback paths.

# Non-Cannon (1.49.0)

Launch `PLAY_FIGHTTAB.bat` normally. Non-Cannon is now the default main menu. It is a single procedural room in a separate campus definition with a real player character and the existing movement, attack and input systems. Walk near a target and face it, then use a light, medium or heavy attack (J/K/L by default). The attack's active collision rectangle must overlap the target. Walking through one does nothing. The target flashes and plays a short tone before opening its destination. Esc opens options; change character there. Training and Track retain the current character; Bot Match opens the original roster/difficulty setup; Online opens the original host/join screen. Updates and Ideas also respond to attacks. `?schoolhub=1` retains the old school hub for development and comparison. `?classic=1` retains the classic menu.

## Updates

`docs/data/release-notes.js` is the player-facing update board. The local Creator Engine server's normal Save operation compares the committed previous/current tuning values and adds a dated, grouped count of changed properties. Unsaved experiments, intermediate slider movements, protection metadata and variants are not included. The board reloads its data when opened over HTTP; file-mode updates appear on page reload. The latest headline is visible in the lobby. Notes ship with the game when published using the existing uploader; there is no automatic deployment. For source-code/asset work outside the Creator Engine, edit the entries manually. Save-note writing failure is returned as a warning in the save response and logged by the server; it never rolls back the successfully saved tuning. The last 20 entries are retained.

## Suggestions

Hit Ideas, type a message of 1–2,000 characters, choose **Send online** or **Save on this browser only**. A locally saved suggestion can be read in `developer-feedback.html` on the same browser/profile and origin, with a JSON export button. It is NOT sent to the owner from another device. The page uses safe text rendering, not HTML insertion.

### Enable the shared inbox (one-time owner configuration)

The cloud implementation uses the existing Enter Firebase project and a new separate `fighttab_feedback_v1` Firestore collection; it does not change the multiplayer room service. No live rules, accounts, or cloud data were modified during this assignment. To enable it:

1. In Firebase Console for the configured project, enable Anonymous and Email/Password authentication, create the private developer account and copy its UID. If using the existing online service, Anonymous may already be enabled.
2. Open `tools/fighttab-feedback.rules.fragment`. Replace `OWNER_AUTH_UID` with that account's exact UID. Add the block inside the existing `/databases/{database}/documents` block in the Firestore rules. Preserve the multiplayer rules. Review any broad wildcard allow rules: Firestore rules are ORed and a permissive wildcard would defeat inbox privacy. Deploy only once you have verified this collection is create-only for anonymous players and readable only by the owner.
3. Deploy the new website build, then open `developer-feedback.html` on the published site and sign in with that private account. Test using a separate browser profile: anonymously send one suggestion, verify the owner's inbox receives it, and verify an ordinary anonymous user cannot list/read/change/delete submissions. The page itself is public; the records are protected by Firestore rules. Never store the owner's password in the site or ZIP.
4. Keep an eye on submission volume and Firebase quotas. This basic inbox has size validation but no sophisticated anti-spam protection. Do not solicit personal or sensitive information.

The player client reports success only after an HTTP acknowledgement from Firestore. Cloud delivery has not been verified; until the setup above is completed, the local inbox is the only tested storage path.

## Integration and verification

- Base: Claude's 1.48.0 integration output, all 18 Creator Engine tabs retained. New lobby lives in `docs/js/noncannon.js`, and the previous hub remains available.
- 511/511 Node tests pass (506 previous, five added). All 18 fighter/target combinations tested with native light attack frames, no activation from walking, one-shot route/debounce, notes category summary, local feedback validation/storage.
- All three recorded equivalence hashes (authored poses, live poses, default match simulation) matched after the core lobby implementation. No intentional gameplay changes.
- Full browser suite could not run: browser environment blocks navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`; fallback intercepted navigation was also blocked. The final rendered appearance, all DOM navigation, Windows BAT behavior, live Firestore delivery, hardware FPS and full human playtest are unverified. Bot setup and online use the existing routes; no claim of live multiplayer testing. The lobby deliberately uses a simple renderer rather than all game-world VFX; this is a menu, not an aesthetic overhaul of Creator Engine.

## 1.50.0 — Kinetic Materialism environment (Claude)

See CONTINUATION.md for the architecture. Controls are unchanged: move, jump, and J/K/L to strike a sphere.

### Performance findings (measured honestly)

All figures are for headless Chromium with **SwiftShader**, a software GPU that runs on the CPU, at 1280×720. No real GPU was available, so these are worst-case CPU numbers and **not** Yoga 9i numbers.

| Measure | Old 1.49 lobby | New lobby |
|---|---|---|
| Lobby JS cost per frame | 0.17 ms | 0.24–0.34 ms |
| Lobby JS cost per frame, 4× CPU throttle | 1.13 ms | 1.46–1.61 ms |
| Shader raster in SwiftShader, 576×324 | — | 32.5 ms (light tier: 24.5 ms) |
| Shader raster in SwiftShader, 1024×576 | — | 99 ms |
| Frame rate in SwiftShader | 60 FPS | 18–27 FPS at minimum scale |

- The frame-rate difference comes from the shader being rasterised on the CPU. On a GPU this is expected to be small, but that is **unverified**.
- Simulation is unaffected: the sim hash is identical, and the lobby's per-tick work is six springs plus event scanning.
- To measure on the real machine, run `await FT.NonCannonGL.bench()` in the console. `FT.NonCannonGL.stats` shows the current scale and tier.

### Licensing / references

- No third-party code or assets were copied. All shaders and sounds are original.
- References studied for technique only:
  - **bencho** (MIT): sound synthesis is Web Audio, not samples.
  - **React Bits** (MIT + Commons Clause): the RippleGrid packet formula `exp(-k x^2)` and fwidth anti-aliasing informed our own ripple packet.
  - **Paper Shaders** (Apache-2.0).
- snd.dev and motion-primitives were unreachable (DNS); their influence is only the general aim of "clean sine tones" and "magnetic lean" behaviour.

### Limitations

- The fallback renderer is flat-lit.
- Screenshots in the repo come from software rendering.
- The labels use the system UI font.

## 1.50.1 — Jump visibility hotfix
The player sprite's offscreen canvas follows vertical position instead of clipping everything above a floor-relative crop. The viewport reframes only when a high jump would otherwise clip the full sprite. Reflection mapping uses the same moving sprite rectangle. All 518 automated tests passed, including a new crop/viewport regression. No live visual or hardware FPS test in this pass.


## 1.51.0 — Flow

This is a shader refinement of 1.50.1, not a new menu or new gameplay architecture. The same six attackable objects, update board, suggestions and high-jump visibility remain. The procedural background now has slowly evolving cool/warm ribbons, more luminous flowing sphere pigments and no decorative pillars or pebbles. The actual physical boundaries remain; the 2D fallback uses a similar static palette. Ripple strength, floor slope displacement and lattice visibility were increased; the LOW tier uses the latest eight live waves. Adaptive scale starts at .70 and can reach .40; it decreases sooner on slow frames. No actual SND01 assets added in this pass.

519/519 tests passed. The new test checks that active waves are packed newest-first and expired slots cleared. Both GLSL tiers compiled and rendered independently in a headless EGL OpenGL ES context using llvmpipe. The review/noncannon-flow captures show actual shader output with synthetic camera/target/wave uniforms; they are NOT full-game screenshots and contain no fighter or labels. Last sequential isolated software-raster measurement at 768×432 (12 draws with glFinish per condition):

| Tier | 1.50.1 idle | 1.51.0 idle | 1.50.1 8 waves | 1.51.0 8 waves |
|---|---:|---:|---:|---:|
| Full | 7.69 ms | 5.78 ms | 9.89 ms | 5.38 ms |
| LOW | 5.90 ms | 4.44 ms | 9.59 ms | 5.29 ms |

These are environment-specific isolated shader-pass times, not FPS, and vary between runs. Chromium's WebGL context was unavailable in this environment; browser integration, actual gameplay visuals, hardware FPS and Windows BAT execution were not independently tested. Launch PLAY_FIGHTTAB.bat and try the real menu on the target hardware. For troubleshooting `?ncgl=0` still selects the 2D fallback, and `await FT.NonCannonGL.bench()` in browser console measures real frame intervals.

## 1.60.0 Coherence

The chair is now the slime bubble (`FT.Slime`, kind `slime`). It has directional soft-body dents, an embedded streak counter and host-authoritative multiplayer. The purple key light and a floor grid legible at rest are restored, and the destination spheres dent by attack family. See NON_CANNON_COHERENCE.md.
