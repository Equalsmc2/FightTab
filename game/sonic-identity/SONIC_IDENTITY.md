# 1.62.0 Sonic Identity

Philosophy: Kinetic Materialism. Sound is the audible consequence of a physical or supernatural event; function before decoration. Rule used throughout: **silence beats unnecessary layers**. A swing is a whoosh; contact exists only after a confirmed hit; blocks, parries and hits are three different sounds.

## What the supplied sounds are, and where they went
| Source | What it communicates | Used for |
|---|---|---|
| Shonen `FGHTImpt Melee 1-11` | punches, kicks, strong blocks | per-character hit banks (L1/L2/L3), block bank, clash, counter |
| Shonen `FGHTClth Swing`, `Dodge`, `Fly` | cloth and air movement | swings (three voices), kick whooshes, dashes, dodges, Canary coat |
| Shonen `FGHTBf Land`, `Jump`, `Throw` | footwork, landings, body throws | land/heavy land, jump, knockdown, throws, stomp-on-floor |
| Shonen `MAGSpel Ready/Charge/Release` | activation, charging, release of energy | parry shing, Harrison timing/storing/release/barrier, Janny reunion, reversed Canary time stop |
| Shonen `Explosion`, `Spark` | big/small energy bursts | KO boom under a strike, wall slam, clash sparks (used sparingly) |
| Shonen `Melee Gore`, `TOONWhis`, `FRWK` | gore, falling whistles, firework | **not used** (tone does not fit a school brawl) |
| 75 CC0 pack | wood / metal / glass / rock / generic hit, fall, break | 5 materials x hit/fall/break x 3 weights, doors, vents, trombone, can, slide |
| Glass Break (Till Behrend) | one clean glass breaking | environmental shatter tail **and**, pitched up/high-passed with a reversed swell, Harrison's spatial fracture |
| Atmospheric pack (`industry/`) | link, unlink, magnet start/off | Janny place latch, peel underlay, objects pulling together, reunion. Other themes and files not used |
| Original synthesis | clockwork, adhesive, rubber | ticks, spring, ratchet, tack, peel, cushion raspberry, thumps |

## Event routing (see AUDIO_CHOREOGRAPHY.md for every move)
- **Characters**: `swing/punch/kick x level x character` banks. Canary lower and scuffed with a dirty thud, Janny brighter and lighter with a paper flick, Harrison clean and tonal. Canary slaps, coat flaps and stomps keep dedicated sounds. A stomp on a body (`canaryStomp`) differs from a stomp on bare floor (`canaryStompFloor`).
- **Harrison**: pitch follows his released speed and the strike's position in a rapid sequence (0,2,4,7,9,12 steps, quarter-scaled so a chain climbs rhythmically); above speed 24 a pressure accent announces the swing. Timing ticks (`woodBeat`/`woodPerfect`), failed timings (`woodFail`), stored momentum (rising compression sweep), release (burst plus travelling air), barrier tiers (spatial fracture, final fracture). Fractures are hollow, high and reversed-swelled; ordinary glass is broadband and weighty.
- **Canary**: time stop entry is reversed energy pulled in, two escapement ticks, then silence under a low-passed, ducked score; exit is a winding spring, a click and a light burst. Winding ratchet pitch rises with banked time and locks with a clunk when full. Whoopee cushion: rubber raspberry. LED: glass tink. Trombone: pitched-down metal plus hollow body.
- **Janny**: throw = paper flick, place = adhesive tack plus a small latch, recall = peel then magnet pull, reunion = tack, burst and magnet release plus a quiet SND01 notice for the owner.
- **Materials**: `matImpact` picks material from the prop, tier from impact power (<40/<75/75+), pitch from power; impacts under power 14 are silent; one sound per prop per 140 ms; destruction sounds only on real `break`/`shatter`. Voices for environment are capped lower than combat so combat is never starved.
- **Bubble (Non-Cannon)**: soft low-passed elastic impacts, loudness and pitch from the real impulse; SND01 stays for the streak-end cue and the interface.
- **Space and mix**: stereo pan (max 0.6) and distance attenuation from the listener, local fighter never attenuated; mono-safe; environment sounds are muffled while a room is time-stopped; combat music ducks about 2.6 dB for heavy hits, parries and glass breaks; hard master compressor/limiter was already in place; no convolution or reverb was added.
- **Music**: Boogie Party for matches via two media elements that cross-fade at the recording's natural end (about 266 s) instead of restarting; pausing keeps the position, so the next fight continues; it fades out (not cuts) when Harrison's speed track takes over, Heavy Battle 1 loops sample-accurately (exactly 64 bars, 80.842 s, 190 BPM, LAME gapless header) and the old tracks and vocal blend are gone; Clair de Lune is untouched in Non-Cannon; hidden tabs pause everything; music/mute settings and the unlock behaviour are unchanged.

## Replaced and removed assets
All runtime SFX except SND01 were rebuilt (file names are reused for the same events, so the sample bank keys and the Creator Engine are unchanged). The following originals were removed from the runtime and are not published:
- **BlazBlue Centralfiction**: 20 files (airdash-1.mp3, airdash-2.mp3, cloth-1.mp3, cloth-2.mp3, crawl-2.mp3, grab-1.mp3, ...)
- **Under Night In-Birth II**: 17 files (ambush-heavy.mp3, block-2.mp3, counter-1.mp3, crawl-3.mp3, dash-1.mp3, door-1.mp3, ...)
- **Melty Blood Type Lumina**: 39 files (block-1.mp3, can-1.mp3, charge-1.mp3, clash-1.mp3, clash-2.mp3, crawl-1.mp3, ...)
- **unknown/not verified**: 5 files (canary-coat.mp3, canary-slap.mp3, canary-stomp.mp3, canary-throw-release.mp3, led-paper-toss.mp3)
- **Limbus Company (user-supplied, no licence record)**: 5 files (parry-1-limbus.mp3, parry-2-limbus.mp3, parry-3-limbus.mp3, parry-win-limbus.mp3, stagger-limbus-company.mp3)
- **Unlicensed time-stop/resume clips (anime/JoJo-sourced)**: 2 files (resume-1.mp3, stop-1.mp3)
- **Mixed layers from the above commercial games**: 4 files (wood-absorb-accent.mp3, wood-cadence-high.mp3, wood-cadence-low.mp3, wood-steer-accent.mp3)
- **Previous Harrison speed track(s) without a public redistribution licence**: 2 files (harrison-instrumental.mp3, harrison-yomotion.mp3)
The full list with file names is `removedUnverified` in `docs/audio/audio-manifest.json`. The old per-file `sources.json` files (which pointed at those commercial archives) were deleted.

## Publishing
`UPLOAD_FIGHTTAB.bat` no longer hardcodes sound names. It reads `docs/audio/audio-manifest.json`, keeps only `publishable` files whose SHA-256 matches, deletes everything else from the **staged** copy, and refuses to upload if any approved file, any file referenced by `sample-bank.js`, or any of the three music tracks is missing or altered. `tools/audio/verify-audio.cjs` is a Node mirror of that stage (used by the tests). The raw source libraries sit in `audio-sources/`, which the uploader never copies.

## Rebuilding the library
`python3 -I tools/audio/build_runtime_audio.py audio-sources .` regenerates every sound effect and `audio-manifest.json` (deterministic). `tools/audio/segments.json` holds the measured take boundaries.

## Verification that was actually run
- `node --test tests/*.test.cjs`: all pass, including `tests/audio-sonic.test.cjs` (manifest and licence checks, bank integrity, staged-publish simulation, event choreography against a recording AudioContext, music ownership and transitions).
- Real Chromium (SwiftShader) against a **staged publishing copy** served from a temp directory: all 271 samples decode, no missing audio files, no page errors, Boogie Party playing through a match, 34-43 distinct sounds per character in a bot fight (hits, clashes, KOs, wall slams, recoveries).
- `tools/audio/choreography.cjs`: all 132 moves resolve to non-empty swing and contact banks.

## Not verified / needs a human
- **No sound was auditioned.** Choices came from the library descriptions, duration, level and spectral centroid. Pitch ratios, thump levels, balance, ducking depth and loudness are unreviewed by ear.
- The 132 moves share a smaller number of banks (family x level x character), so individual moves are not each unique; special moves with their own events (Janny stickies, Canary stop, Harrison barrier) are.
- Whether the tick/ratchet/spring/peel/cushion synthesis sounds good is unknown.
- `UPLOAD_FIGHTTAB.bat` was not run (no Windows/PowerShell here); its logic is mirrored and tested in Node and the PowerShell was only read back.
- No real phone, iOS/Safari media unlock (the idle media element is primed on the first gesture), 30 FPS, two-browser multiplayer or colour/hearing accessibility test. Safari may still add a tiny gap at the Heavy Battle loop point.
- Time-stop world audio relies on the simulation emitting no events for frozen objects; a unit test covers the routing but not a live stop with props in flight. Early-ended stop behaves as before (`resume` event).
- Background-layer muffling by depth and per-bus sliders were not added.

## 1.62.1 - Sound through walls
`route(from, to)` finds the shortest link (door or vent, up to two hops) between the event's room and yours. Loud events only (`carries`: heavy hits, heavy blocks, impacts of power 60+, hard landings, KO, slam, shatter, break, wall bounce, clash, cushion burst, knockdown). Settings (guesses, **not auditioned**): one hop open 55% volume / 1500 Hz low-pass; one hop closed 38% / 650 Hz; two hops open 25% / 700 Hz; two hops closed 14% / 450 Hz; vents x0.9 volume, x0.8 cutoff. Pan comes from the door's x position relative to you (max 0.7). At most four such voices at once; the synthesized fallbacks are skipped for them so nothing plays unmuffled; they never duck the music. Not done: the screen-edge marker, a vent-specific timbre, depth-layer (background world) muffling, and Non-Cannon lobby spheres.
