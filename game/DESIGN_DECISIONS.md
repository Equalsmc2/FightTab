# Design decisions

Three kinds of decisions are listed separately: what the creator specified, what this build
proposes (tentative, open to change), and what changed after testing.

## 1. Creator requirements implemented as specified
- One production fighter, **Canary** (former Lotte). Inés and teleportation removed. Mirror matches in both uniforms.
- Two fictional schools: Northfield Academy (Owls; navy/silver/white/ice blue; brick, academic, lacrosse) and Suncrest High (Wildcats; orange/gold with burgundy; newer, open, arts and athletics). Players pick their school.
- School Rivalry capture-the-banner, 3v3/4v4, spawn in own gym, capture while own banner is missing, first to 3, 8 minutes, higher score at time wins, tie = draw, 100 HP, KO drops banner, 5 s respawn, pass/throw, own-team pickup returns, ~24 s auto-return, no friendly fire for allied attacks and team-owned objects.
- Light / medium / heavy normals with neutral/forward/up/down on ground and air; one directional special button; a separate ability button for time stop; dedicated guard with parry, dodge, grab and directional throw.
- Canary's four specials as described (counter → mini time stop; LED scatter; short heavy-object toss with second-press slide; wire lasso recovery).
- Time stop is a real simulation suspension, room-local, and **the first damaging hit Canary lands during stopped time resumes it** (applied once).
- Human agency: no roles, plans, recommended routes, auto-targeting or forced tutorials. Map is factual and hides enemies. Disconnected humans never become CPUs.
- Existing infrastructure: `Equalsmc2/FightTab`, GitHub Pages, Firebase project **Enter (enter-f1c88)**, collection `fighttab_rooms_v2`, anonymous auth, WebRTC with Firestore relay fallback, host-authoritative simulation.
- No AI-generated images or copied assets.

## 2. Tentative proposals (please review)

### Art style (creator choice)
Fighters use a **chunky 16-bit pixel style** (creator picked option D from the pixel-style sheet, `screenshots/19_pixel_styles.png`): the animated vector rig is rendered at 1/3 resolution each frame, limited to a per-school palette, given a 1-pixel outline and snapped to the pixel grid. Menu and HUD portraits use a finer pixel grid. Settings → Fighter art style can switch to the cute vector, minimal or minimal-pixel versions.

### Canary's appearance (creator direction, updated)
**Blonde twin tails and blue eyes**, cute and **mischievous** (creator requests). Big sparkly blue eyes with highlights and a lash flick, a cat-like grin with one tiny fang, one cocked eyebrow, blush marks, a springy ahoge strand, and an occasional wink when she idles. Fluffy twin tails tied high with big ribbon bows (ice blue for Northfield, pink-red for Suncrest) that swing on a spring with her movement; the tips curl. Soft plum-brown outlines instead of black, small round hands, white knee socks and rounded sneakers, a rounded pleated skirt with a hem stripe and a matching bow at the collar. The face turns calm and focused for the counter stance and time stop. A small copper wire loop at her hip nods to robotics club.
- Northfield: navy cardigan, white collar, ice-blue trim, silver accents, "N".
- Suncrest: orange varsity jacket with burgundy sleeves, gold "S", burgundy skirt.
- Her faith is part of who she is in the profile and the lore, not a visual gimmick or a power source; the in-game rig carries no religious symbol at gameplay scale. A small three-bar cross pendant on her portrait is a possible addition if the creator wants it.
- Seat identity in mirror matches: a seat-colour armband dot on the sleeve, a numbered name tag over the head (team-coloured), and the same colour/number in the HUD.

### Trombone (neutral special)
- Kept as the prop. Startup 14 f; arcs out ~150–250 px (more with the slide); 9 damage (11 with the slide). The second special press **while it is in the air** (up to 42 frames after the toss) extends the slide: the hitbox lengthens to ~104 px, the hit becomes harder and can slam a door.
- It is an ordinary 5-mass brass prop once thrown: anyone can pick it up and throw it (it then belongs to the thrower's team). Canary picks it up by walking over it. **Recall rule (proposal):** if it lies abandoned more than 260 px away or in another room for 6 s (or anywhere for 12 s) it is removed and she has it again ("she fetches it" — no magic return animation yet).
- Neutral special is unavailable while she carries a banner (hands full) or while the trombone is out (outside the slide window).

### Wire lasso (up special)
- Straight up without a direction, 45° with one. Range 250 px, 24 px/frame cast. Latches onto **authored fixtures**: ceiling lights, chandelier, pipes, the gym climbing rope, crane hooks, the projector mount, railings, ladder tops, flagpole, street lamps and the traffic signal, plus the ends of ledges/walkways. Reels at up to 12.5 px/f; releases on arrival, on jump (with a little lift), on attack (attack out of it), after 44 f, if the line of sight is blocked, or if hit.
- The wire stops at solid walls (no wall clipping, no cross-room travel). One cast per airtime (refreshed by landing, ladders, being hit). A miss retracts and gives one small upward hop (fair fallback recovery).
- Optional interactions kept: the tip snags light props (pulls them toward her) and whips an opponent for 3 damage with a small pull (blockable, not a grab).

### Counter edge cases
- Window: frames 3–17 (0.25 s). Total whiff ~42 f. Cooldown 150 f (2.5 s) whether it lands or not.
- Qualifies: any strike hitbox from an opponent, opposing team's thrown objects, LEDs, trombones. **Does not qualify:** throws/grabs (grab beats counter), neutral environment hazards with no owner.
- The triggering hit is negated; the attack instance cannot hit her again. Multi-hit moves only trigger once.
- Mini stop: 21 frames, room-local, everyone but her frozen, same one-hit rule as the full stop. It does not touch the full time-stop recharge. It is unavailable during her own full stop.

### Time stop rules
- Wind-up 10 f (interruptible). Duration 150 f (2.5 s). Recharge 720 f (12 s); ending it manually refunds 50 % of the unused fraction.
- Frozen: every fighter, prop, banner, door timer, lift and spill in that room except Canary and whatever she is carrying. Bodies entering a stopped room freeze. Match timer and network keep running.
- Objects she releases during her stop get **6 frames of her personal time**, then hang in the air with their velocity and spin preserved; they resume when time resumes. All objects released during one stop share **one damaging contact**: after the first lands, the rest are disarmed (no banked barrage).
- Grabbing, carrying and moving bodies are allowed (rescue an ally, drag an opponent to a door). Throwing an opponent is damaging contact and resumes time.
- A **blocked or parried** hit also counts as offensive contact and resumes time.
- Ends on: first damaging contact, manual E, 2.5 s, leaving the room, KO.
- **Multiple Canaries:** activation completes at the same tick in the same room → both fail (no update-order winner, both pay a full recharge). A room that just left a stop has a 0.75 s cooldown before another full stop can start there (prevents permanent freeze chains). Rooms are independent.

### LED scatter numbers
6 pieces, 2 damage each, max 3 pieces per target per volley (6 damage), only the first 2 add hitstun (10 f), 38–52 frame lifetime, one bounce, 66 f cooldown. Spread −35° to +3° (lower when airborne).

### Neutral hazards
Props nobody has touched are neutral: if they move fast enough (falling, bumped by a launched body) they can hurt anyone. Once a fighter throws, strikes or knocks a prop, it belongs to their team for friendly-fire purposes until it comes to rest.

### Balance starting points
Run 6.3 px/f, air 5.2, jump −13.4 (short hop −9.2), double jump −12, gravity 0.68, fast fall 15. Damage scaling 100/100/90/80…35 %, hitstun decay 5.5 %/hit, repeated moves in a combo lose 38 % hitstun per repeat, combo break-away after 3 hits (10 s cooldown). Throws 7–9 damage. Doors: 3 slams break them.

### Map and architecture
- Suncrest is a geometric mirror of Northfield (identical routes and distances) with different architecture and dressing (glass-wall commons, mural, cafeteria servery, band risers vs lockers, trophy case, library stacks, robotics pegboard). This guarantees no layout advantage; a non-mirrored Suncrest is a possible later step once routes are tuned with players.
- Every gym has three ways in: ground-floor door, balcony door from the upper floor, and a breakable roof skylight. A worn library/arts floor patch breaks through to the hall/commons below.
- Ordinary doors take 14 frames (7 interruptible), place you on the far side at floor level, facing away, with a short re-entry lock.

## 3. Changed after testing
- **Campus compacted** (~15 %): a solo CPU round trip took ~94 s; travel dominated 8-minute matches.
- **Run speed** raised 5.7 → 6.3 px/f for the same reason (movement also felt better).
- **Buffered inputs keep their direction**: up+heavy pressed during hitstop used to come out as neutral heavy.
- **Stairs need a held direction** (up to climb, down to descend) after walking under/through stair feet produced accidental climbs.
- **Door reach** widened and allowed from on top of a cart pressed against the door (bots and players got stuck).
- **Slam carry-through**: slammed fighters are guaranteed to clear the doorway (they used to stop inside the frame after hitstop).
- **Trombone** friction raised and speed reduced (it slid ~340 px; now ~240 px, ~330 with the slide).
- **Lasso** default aim changed to straight up (diagonal default missed fixtures directly overhead).
- **Short key taps** are latched between frames (a press-and-release inside one frame was lost).
- **Relay/LAN held inputs**: the v0.6 relay writer drops repeated input packets, so a held direction stopped refreshing and the host's stale-input rule released it after 0.5 s. Relayed guests now send on change plus a 200 ms keep-alive, the host waits 1.5 s before treating a relayed seat as idle, and LAN snapshots go out at 20 Hz with per-seat input acknowledgements.
- **Guest prediction** added for the local fighter's movement after the 8-client LAN test showed ~8–16 ticks of visible input delay.
- **Attack presentation**: the pale smear blobs were replaced by tapered motion trails that follow the striking hand or foot, plus a spiky impact star and speed streaks on hit.
- **CPU behaviour**: raiders stop fighting everyone they pass, hop over furniture and opponents, route around barricades, vary routes, and fight back only briefly when hit. This took matches from 0 captures to captures in most seeds.

## 1.0.9 presentation
- Keep exact combat timing and use confirmed simulation events for impact silhouettes, audio, throw reactions and frozen-prop release trails. Freeze object markers display recorded strikes and net momentum rather than invented force. Only props with accumulated strikes add extra snapshot fields.
- Preserve compact character anatomy; new poses use a four-phase running cycle and state-specific defense/landing/recovery and special cels. Previous artwork options remain available.
- Selected 54 samples for matching physical and time events; do not indiscriminately import the 75 MB archive. Fallback synth sound and music remain. Sample source attribution is not a license; public distribution permission must be verified.

## Watch rev (1.0.11)
Initial balance: empty bank, 1:1 rev-to-duration ratio, 5-second cap, 0.5-second minimum activation, 45% locomotion, no passive recharge, no early-release refund. Charge persists on interruption but resets on KO respawn. Counter spends only when bank >120 frames; existing room cooldown prevents chained overlapping stops.

### 1.0.13 — Side Profile
Removed the far-eye hint and second brow in the default YOMI renderer; only the near eye is rendered. No changes to simulation, run cycle, audio, or infrastructure.

## 1.0.13 Compact combat
Keep one eye in the YOMI side profile. Limit limb lengths after interpolation; reduce smear width and curvature. Align shorter attack envelopes to compact contact poses with modest tolerance. Preserve tested combo routes through fixed attack movement rather than stretched limbs or target tracking.

## v1.0.16 — Fabric, Hit Particles & Locked Watch

- Both legs render behind a pelvis-aligned skirt with knee-responsive hem and pleats. Refined anticipation/recovery, idle, jumps, dashes and defensive poses; existing gait and attack data unchanged.
- Confirmed hits emit short contact flashes, moving directional sparks and tumbling fragments. Reduced-effects setting lowers particle count; effect count and lifetime are bounded.
- Hold E with an empty watch to rev; release to lock the bank (0.5 s minimum, 5 s maximum). The next press activates the entire bank after the existing three-frame startup, even if held or combined with down. No top-ups. Hits interrupt revving and lock valid charge; startup interruption retains it. Counter still uses a bank over 2 seconds and otherwise grants 2 seconds without consuming the bank. HUD displays BANK, REV, SET or STOP. Bot and controls updated.
- 68/68 automated tests passed, including no-top-up behavior, counter thresholds, animation/skirt coverage and particle lifetime. Updated renderer pose sheet and combo GIFs included. Live multiplayer and Windows execution not retested.

## v1.0.17 — Sound Direction & Animation Timing
- Reaudited 61 supplied sound samples by original filename, source category, decoded waveform and duration; trimmed leading silence and excess tails, level-matched short sounds and preserved the time-stop/resume recordings. Source and measured processing details are in `docs/audio/sources.json`.
- Punch/kick and swing routing follows the actual move; glass LEDs, metal instruments, cans, throws and doors use appropriate contact cues. Counter and manual freeze both use supplied time-stop and resume audio. Rev pulses follow the visible watch pull cadence; quiet local footsteps track traveled distance. Existing synthesized fallback and volume controls remain available.
- Neutral arms hang closer to the torso. Normal attack windup/recovery and selected defensive/special recovery interpolation are snappier; contact frames, run gait, move data and collision rules are unchanged.
- 70 automated tests passed. All 61 files decoded using Chromium WebAudio and representative real event calls started the expected sample buffers; six real-renderer combo previews (300 frames) completed without page errors. Browser normal page navigation was blocked, so the audio smoke test used in-memory asset transport. Human listening, full browser gameplay, live multiplayer and Windows publishing were not verified. No public deployment. Supplied commercial-game audio licensing has not been verified.
