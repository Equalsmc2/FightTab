## 1.48.0 — Integration and testing

All nine roadmap areas now have a working first version in one editor. This version checks they work together and adds one QA command.

**Map of the Creator Engine** (all values live in `docs/data/tuning.js`; every tab shares undo/redo, A/B, Keep, Versions, Changes → Open and Save):

| Tab | Data paths | Source | Changes the game? |
|---|---|---|---|
| Character, Attacks | `fighters.<c>.*`, `fighters.<c>.moves.*` | moves.js | yes |
| Poses | `anim.harrison/canary/attack.*`, `anim.*Time/Ease/Extra/Original.*` | canary-anim.js | look only |
| Actions | `anim.lib.*` | canary-anim.js POSE_LIBRARY | look only |
| Look | `look.*` | canary-art.js, new-girl-art.js | look only |
| Sprint look | `anim.harrisonRun.*` | canary-anim.js | look only |
| World | `plat.*`, `solid.*` | campus.js, hub-world.js | yes |
| Objects | `props.*`, `place.*` | sim.js KINDS, layouts | yes |
| Physics | `physics.*`, `material.*`, `breakable.*` | sim.js | yes |
| Doors & ladders | `doors.*`, `door.*`, `climb.*`, `ladder.*` | util.js, layouts | yes |
| Audio Workshop | `sound.*`, `audiomix.*` | audio.js | no |
| VFX Workshop | `effects.*`, `vfx.*` (lenses) | render.js, supernatural.js | no |
| Rules | `script.*` | script.js | yes |
| Abilities | `fighters.canary.stop.*`, `fighters.canary.specials.*`, `fighters.dummy.wood.*` | moves.js | yes |
| Assets | (catalogue, links to Art Studio and the other tools) | | |

"Changes the game" values must match for online play (everyone needs the same `docs/data/tuning.js`); look-only and audio/VFX values don't.

**One QA command**, from the FightTab folder: `bash tools/qa/creator-all.sh` runs all unit tests, three equivalence hashes (authored poses, live poses, simulation, which must not change while values are at their defaults), checks the data file, and runs the real-browser test. `SKIP_BROWSER=1` skips the browser part.

## 1.47.0 — Abilities (supernatural powers)

**Abilities**: every supernatural power and special in one tab, with sliders:
- **Time stop** (Canary, Janny): cast delay, maximum length, minimum charge, charge rate, move speed while charging, earliest manual end.
- **Momentum** (Harrison).
- **Counter, Cushion, LED, Trombone toss, Net**: the specials every fighter shares.

Use **Practice as** to switch fighter and **⚡ Full time-stop charge** to try a stop at once. **Custom powers** are rules that fire when a fighter uses a supernatural power, uses a special, or taunts (Canary). ＋ New custom power makes one (it pushes opponents away) and opens it in Rules to change. Janny's sticky-note rules are still code.

## 1.46.0 — Rules (visual scripting)

**Rules**: make the game react to what happens in a match without writing code. Each rule is a card with three blocks:
- **WHEN**: a fighter is hit, KO'd, blocks, parries, lands, jumps, dashes, hits a wall, is knocked down, techs, throws; the flag is taken or captured; a fighter respawns; glass/wood shatters; attacks clash; every N seconds; the match starts.
- **IF**: which character (anyone, Harrison, Canary or Janny), the one it happened to or the one who caused it, a minimum damage or speed, a chance %, and a wait between firings.
- **THEN**: heal, hurt (never KOs), launch upward, push away, freeze, spawn an object above, play an effect, play a sound or show text, for that fighter, the other one, everyone or their opponents.

Start from **＋ New rule** or an example (Lifesteal, Bouncy KOs, Book rain, Heavy landings, Parry praise). **▶ Test** runs a rule's action on your fighter at once, and the card glows each time its rule fires in play. Rules are saved like every other value (undo, A/B, Keep, Versions). They change the game, so online players need the same saved file.

## 1.45.0 — Audio Workshop

The **Sounds** tab is now the **Audio Workshop**. Play, and every sound the game makes shows up under **Just heard**. Click one to edit it: volume, pitch, and **pitch variation** (how much each play differs; 0 = identical every time). ▶ on any of 70 game events (combat, movement, objects, specials, momentum, flag) plays exactly what the game plays and tells you which sound that was. A selected sound lists each recorded variant with its own ▶, length and placeholder source. **Project mix** sets the level of all effects, the music and the built-in synthesized sounds. Audio is presentation only: online players don't need to match it.

## 1.44.0 — VFX Workshop

**VFX Workshop**: every effect the game draws for an event (hits, blocks, parries, KOs, breaking glass and wood, landings, dashes, specials, flag events, 58 in all) in categories, each with **▶** to play it on your fighter during Practice. **All effects** scales every effect's particle amount, particle speed, ring size, screen shake and popup text; select an event to scale it on top. Values are presentation only: they never change the fight, so online players don't need to match them.

## 1.43.0 — Physics

**Physics**: how loose objects fall and slide (gravity, maximum fall speed, floor friction, grip on spills), how hard an impact must be to damage each material, and to break windows, skylights and floors. Try values with the **test bench**: Drop or Throw any object next to your fighter (test objects are never saved).

## 1.42.0 — World: level geometry

Open **World** and click a platform or a wall in the game. Change where its ends are with the sliders. Fighters, objects and bots stand on the new surface at once, and the mirrored twin on the other school follows. **Show collision geometry** draws every surface (yellow) and block (blue). **Rooms → Go there** moves your fighter to any room. Most platform art is room decoration and stays put: the overlay shows the real surface.

## 1.41.0 — Look (character colours) and Assets

**Look**: pick Harrison, Canary or Janny and change any colour of their sprite with the colour picker. It shows at once in play. The tab lists the colours that visibly change the sprite; the rest are folded under "No visible change". The girls' body and uniforms are shared by Canary and Janny. **Assets**: thumbnails of every object's art with how many are in the level, the character and room art sets, sounds, and links to Art Studio and the other tools.

## 1.40.0 — Actions tab: the shared pose library

**Actions** edits every pose that is not an attack key: stances, hit reactions, throws, getups, rolls, wall/ledge/mantle/vault, dashes and landings, specials, the run/jog/walk/sprint/carry/climb/crawl/shuffle/backpedal cycles and the vent poses. Click a pose to freeze your fighter in it (start Practice first). Then drag the handles in the magnifier or use the sliders, and Save. Cycles have frame buttons and **⟳ Play cycle**. **Copy / Paste** moves values between poses. The H/C/J letters show which fighters were seen using a pose in sampled play; `·` means it was not seen (rare state). These poses are shared: an edit changes every place in the game that uses that pose.

## 1.39.0 — Structural keys for all three fighters

In Poses, select a character and move. Canary uses her existing structural controls. Janny and Harrison offer Insert wind-up/recovery key, duplicate, remove/restore added keys, and reversible removal of eligible original interior keys. The new keys are specific to a move; the original shared pose set remains shared. Added key Position and Transition bias appear in the timing inspector. Contact, release, active strike frames and stance endpoints are anchored, and very short regions may not have room for an integer key. Numeric edits, existing pose tools, A/B and save use the existing tuning pipeline. See CONTINUATION.md for limitations and browser verification status.

# FightTab Creator Engine — Quick Edit, Pose editing, Click to select, Objects, Doors & ladders

The Creator Engine is the real game with an editor dock attached. You play, pause, change a value, and feel the change immediately, without reloading. Changes start as **experiments**; nothing touches your project until you press **Save**.

## Quick start (5 minutes)

1. Double-click **`CREATOR_ENGINE.bat`** (needs Node 18+, same as `PLAY_FIGHTTAB.bat`). Your browser opens the game with the dock on the right.
   - Without the BAT: `node tools/serve.mjs --open --creator`, or open `docs/index.html?creator=1` (opening the file directly works, but **Save** then downloads a file instead of writing the project).
2. Click **Practice (Harrison)** in the dock. Run around and attack.
3. Open the **Character** tab, find **Run speed**, drag the slider. Keep running: the new speed is live.
4. Press **F8** to flip between **A** (saved values) and **B** (your experiment). The badge bottom-left says which one you're feeling.
5. Do an attack (for example 5L). The dock shows **Last attack: 5L**; click it to jump to that attack's values. Change **Knockback**, press **▶ Try it**.
6. Don't like it? **Ctrl+Z** (undo), **↺** (back to saved), **⌂** (back to the code default) or **Discard**. Like it? **Ctrl+S** / **Save**.

## Keys

| Key | What it does |
|---|---|
| F2 | Show / hide the dock |
| F6 | Pause / resume the match |
| F7 | Advance one frame (while paused) |
| F8 | A/B: saved values vs your experiment |
| Ctrl+Z / Ctrl+Y | Undo / redo value changes |
| Ctrl+S | Save experiments to the project |
| Enter / Esc | Leave a number box (game keys work again) |

The speed menu (1×, ½×, ¼×, 2×…) slows the match for close inspection.

## What the colours mean

- **Amber stripe**: an unsaved experiment.
- **Blue stripe**: a saved project value (differs from the code default).
- **Grey + 🔒**: protected. You must click **Unlock** before it can change.
- Header: “All saved” or “N unsaved experiments”.

## Click to select (in the game)

Move the mouse over the game: fighters and objects get a dashed outline and a name. **Click** one to select it (amber outline) and the dock opens its values:
- a fighter in the middle of an attack opens **that attack** (pause with F6 first to catch it);
- a fighter doing anything else opens their **Character** values;
- an object (chair, desk, trash can, ball…) opens its **Object** values: weight, durability, bounciness, friction.

**Drag an object** (press on it and move the mouse) to move it. The game pauses while you hold it; the object follows the cursor and rests on the highest floor, platform or desk top under it. Let go and that spot becomes where the object starts every match (an experiment like any value: Save, Ctrl+Z, F8, ⌂ all work). **Esc** while dragging puts it back. On the school campus, **Mirror on the other school** (on by default, in the Objects tab) moves the same object on the opposite school too, so the two sides stay identical and fair. Objects created during play (thrown, spawned) can be moved for this match only.

**Doors and ladders:** click a door, ladder or rope to open the **Doors & ladders** tab. A selected door shows its live state (open/closed, hits left, glass) with **Open it** and **Repair** buttons for testing. The tab tunes the rules every door shares (hits to break, how long it stays open, how long a slam keeps it open, slam cooldown, how hard a body or object must hit it to slam or smash it, glass-breaking speed) and climbing (each fighter's climb speed, grab distance, rope speed, jump-off height and push). Doors and ladders are built into the walls and roof, so they can't be moved, added or deleted.

**One door's own values:** a selected door has a **This door only** section. Every value starts grey, showing the shared value it follows. Change one to give just this door its own value (for example a stronger door or one that stays open longer); **⌂** puts it back on the shared value. **Locked** (0/1): a small brass padlock hangs under the handle while the door is closed; nobody can open it by hand (it shows LOCKED); it can still be slammed or broken open, and bots break through it. With **Mirror** on, the matching door on the other school gets the same values. Doors that have their own values are listed at the top of the tab with a **Select** button.

**One ladder's or rope's own values:** a selected ladder or rope has a **This ladder only** / **This rope only** section: climb speed (×, 1 = normal), grab distance (at least 12, because bots line up within 12 px), jump-off height and jump-off push. Grey values follow the shared climbing rules; **⌂** goes back to them. **Mirror** gives the matching ladder or rope on the other side the same values. Ladders and ropes with their own values are listed with a **Select** button.

**Add, duplicate, delete objects:**
- **Add**: Objects tab → pick a kind → **＋ Add a … in front of you**. It appears on the floor in front of your fighter, selected, ready to drag.
- **Duplicate**: select an object, press **Ctrl+D** (or ⧉ Duplicate). The copy appears next to it.
- **Delete**: select an object, press **Delete** (or 🗑 Delete). Level objects you deleted are listed under **Deleted level objects** with a **Restore** button.
- All three are experiments: Ctrl+Z, F8, Save and Discard work as usual. With **Mirror** on (school campus), the same object is added, duplicated or deleted on the other school too.
- Objects created during play (thrown, spawned) can be deleted for this match only.

The bar under the tabs shows the selection with shortcuts (Character, Attack, Pose for Harrison's attacks). Click empty space or ✕ to clear it. Works while playing or paused. Object changes apply to every object of that kind, including the ones already in the room.

## Tabs

- **Character**: movement, jumping/air, dashes and dodge, body (mass, health), and Harrison's momentum system.
- **Attacks**: pick an attack; timing (startup/active/recovery/level), on-hit (damage, hitstun, blockstun, knockback) and hitbox. For barrages, one slider moves every pulse by the same amount, keeping their differences.
- **Poses**: attack key poses for Harrison, Canary and Janny (buttons at the top pick the character). See below.
- **Actions**: the shared pose library (locomotion cycles, traversal, throws, stances, reactions, specials, vents). See the 1.40.0 section at the top.
- **Look**: character colours (palettes) for Harrison, Canary and Janny.
- **Assets**: catalogue of object/character/room art and sounds, with links to the editing tools.
- **Sprint look**: Harrison's four run profiles (lean, hip height, stride, arm swing…).
- **World**: click platforms and walls to change their geometry; collision overlay; jump to any room.
- **Physics**: object gravity/friction, material strength, breakable surfaces, drop/throw test bench.
- **Abilities**: time stop, momentum and the shared specials (counter, cushion, LED, trombone, net) in one place; Practice as any fighter; full time-stop charge; custom powers.
- **Rules**: visual scripting cards, WHEN event → IF conditions → THEN action, with example rules, ▶ Test, on/off and a live fire counter.
- **VFX Workshop**: preview any event's effects on your fighter; amount/speed/size/shake/text multipliers for all effects and per event.
- **Objects**: the selected object's **Placement** (start spot, mirror, duplicate, delete, back to the code default spot), deleted level objects with Restore, **＋ Add** for the chosen kind, then every kind of physical object (weight, durability, bounciness, friction) with how many are in the match.
- **Doors & ladders**: the selected door's live state (Open it / Repair) and its own values (This door only, Locked), the selected ladder's or rope's own values, doors / ladders with their own values, shared door rules, climbing rules.
- **Audio Workshop** (was Sounds): *Just heard* list of the sounds the game just played (click one to edit it), ▶ for every game event through the real audio code, each sound's recorded variants with their source, volume / pitch / pitch variation per sound, and the project mix (effects, music, synthesized sounds).
- **Changes**: everything that differs from code defaults, experiments first, with tags.
- **Versions**: variants you kept with **★ Keep variant**, and the automatic history of saves. **Load as experiment** brings an old version back without overwriting anything.
- **?**: this guide in short.

## Pose editing (Harrison's attacks)

Each Harrison kinetic attack is built from five hand-authored key poses: **1 Load** (wind-up), **2 Chamber**, **3 Contact**, **4 Follow-through**, **5 Recovery**. The game blends between them with uneven timing (fast strike, held contact).

1. Start Practice, do an attack, open **Poses**, click **Last attack** (or pick one from the list).
2. Harrison freezes on the **Contact** key in the real game (the game pauses). The **magnifier** at the top of the tab shows him enlarged, pixel for pixel; pick 2×–6×.
3. Click another key, drag the **timeline** (or ◀ ▶ / F7) to see any in-between frame, or **⟳ Loop** to watch the motion at ¼×, ½× or 1×.
4. **Drag the joints** in the magnifier: the **square** is the pelvis (height and weight shift), the **diamond** is the chest (spine lean), the **circles** are the hands and feet. The pose is solved so the joint lands under your cursor; limbs never stretch, so a hand stops when the arm is fully straight. One drag is one undo step.
   **Onion skin** shows the previous key in **blue** and the next key in **orange** behind Harrison, taken from the real game render (Harrison flickers for a moment in the main view while they are captured). Handles and onion skin each have an on/off box above the magnifier.
5. Fine-tune with the sliders: **Body** (pelvis height and shift, spine lean, body turn, shoulder turn, head), **Arms**, **Legs**, **Foot targets**. Limb angles: 0 hangs straight down, 90 points forward, 180 points up, negative goes behind the body.
6. **▶ Try it** performs the attack for real. **F8** compares with the saved poses. Save as usual.

Things to know:
- Several attacks share one set of poses (for example the punch “drive” poses are used by 6L, 5H, 6H, jH, acL3, acH3, j6L and j6H). The tab lists them: an edit changes all of them.
- Barrages (5L, 2L, 5M…) mirror the keys on alternate pulses and add a high/low pattern automatically.
- **⚠ foot can't reach its target**: the leg is too short for that foot position, so the foot will slide. Bring the target closer or lower the pelvis.
- The tab only shows values that can change the pose you are editing: on the ground the legs follow the foot targets (IK), so leg angles appear only for kicks used in the air; air punches tuck the legs; barrage strikes lock the striking arm straight on the contact and follow-through keys.
- Leaving the tab, pressing **Stop holding** or unpausing puts Harrison back exactly as he was.

## Pose editing (Canary and Janny)

Pick **Canary** or **Janny** at the top of the Poses tab. Poses are shown on your own fighter, so if you are playing someone else press **Practice as Canary / Janny**. Everything else works as for Harrison: magnifier, keys, timeline, loop, onion skin, drag handles, sliders, Try it, F8, Save.

- **Canary**: each attack has its own hand-authored track: one or more **Wind-up** keys, the **Contact** pose and **Follow-through** keys (usually 4–7 keys). An edit changes that attack only. Two deliberate links stay: Catch the Stumble (acH2) starts from 5H's contact pose, and its shove version (acH2Shove) uses acH2's keys. Her start and end stance is shared and not edited here. Choose **On block** or **On miss** on an attack with an alternate recovery to preview and edit its recoil. **On hit** returns to its normal track.
- **Janny**: her attacks use shared **pose sets** (named after the move style, e.g. *jab*, *roundhouse*): **Wind-up** keys, **Release (smear)**, **Contact** and **Follow-through** keys. One set can be used by several attacks, and a few of **Harrison's** attacks (acL4, Kinetic Punch on the ground and in the air, and the pursuit/flight attacks) use the same sets: the attack page lists every attack an edit reaches.
- On fast attacks two keys can fall on the same frame; the earlier one is then never shown exactly and its button is greyed.
- The game still adds its own acting on top of these keys (anticipation accents, contact counterposes, the spinning kick's rotation), so the frame you see is the key plus those touches. On the spinning kick (*roundhouse*) follow-through the game sets lean, turn and leg angles itself.
- Only values a key actually has are listed (some keys have no pelvis shift or foot targets).

## Key timing

Under the key's values, **Key timing** sets *when* the keys happen. Each key button shows the frame it lands on (for example `Chamber · f10.8`), and while you hold a key the fighter follows it to its new frame.

- **Harrison**: **Load key at** and **Chamber key at** are shares of the startup (0.3 = 30% of the way to the hit); **Recovery key at** is a share of the recovery. Contact and follow-through sit on the attack's frame data (change startup / active frames in the Attacks tab). The shares apply to every single-hit attack, or every string, that uses the same poses; strings (barrages) have their own shares. Load always stays before Chamber.
- **Canary**: every in-between key has a time: 0 = start, 1 = the hit (contact, fixed), 2 = back in stance. Wind-up keys live between 0 and 1, follow-through keys between 1 and 2, and a key always stays between its neighbours (typing a value past one stops just short of it).
- **Janny** (and the Harrison attacks that share her pose sets): wind-up and follow-through keys have relative **lengths**; making one longer pushes the keys after it later. The first wind-up key always starts the attack and the last follow-through key always ends it, so a lone wind-up or follow-through key has no length to set. Release (smear) is always the frame before the hit.
- Timing does not change frame data, hitboxes or how long the attack lasts: only how the body moves inside those frames.

## Structural Canary attack keys (1.37.0)

In **Poses → Canary → an attack**, pick an original key and use **Insert before** or **Insert after**. Each original interval supports three optional keys (`eN`, `eN_1`, `eN_2`) initialized at 50%, 25% and 75% of the interval respectively. Select an added key and use **Add in interval** to enable another. Each slot has its own pose, timing fraction and incoming timing bias; its timing follows the original surrounding keys. Fractions can cross; ties receive a tiny deterministic separation. The editor preserves the selected key's identity when sorting changes.

**Remove added key** disables a slot while keeping its values. **Remove original key** removes a non-contact key from interpolation, but retains its pose, timing, bias and identity. **Restore original #N** reactivates it. Contact and the two shared stance endpoints cannot be removed. Ctrl+Z/Y, F8, Save and Export use the same tuning paths; the editor checks protected pose/timing values before structural toggles. Shared moves retain their established links. Inserting or removing keys can change curve tangents; evaluate in practice. This remains bounded (three slots per original interval), not arbitrary track creation. Copy/paste, Janny/Harrison structure, locomotion and throws remain outstanding.

## Transitions, effects and export

In **Poses**, select a Canary attack key. **Timing bias** controls progress from the previous key. Scrub between those keys or run the loop to see the change. A bias of 1 reproduces the authored interpolation. A larger value delays movement and a smaller value brings it forward.

For example, open **Canary → 2H → On miss**, hold the recoil key and drag a hand or adjust a body value. The shared-pose note lists other moves that use the same recoil. Press F8 to compare with the saved pose. Use **On hit** to inspect the regular follow-through.

In **VFX**, change radius, strength or duration, then use the matching preview button during practice. The preview goes to the live renderer. The game uses those same settings when that event occurs.

In **Objects**, select a kind and choose a **Variant** when the campus layouts contain alternatives. **Add** places the selected variant. In **Versions**, **Export tuning.js** downloads the current values, tags and named variants, including your experiments. This file can be used as the tuning file in another copy of this build. Saving to disk starts a new undo history.

## Tags and protection

Every changed value can carry a tag: Manually authored, AI-assisted, Experimental, Intentional (keep even if odd), **Protected**, Under investigation, Known destructive bug. Protected values are pinned in the saved file (`lock`) and the project tests fail if anyone — including an AI agent — changes one without you unlocking it in the editor.

## Where your work lives

- Saved values: **`docs/data/tuning.js`** (plain, readable, committed with the game). The normal game loads it too, so saved changes ship.
- Every save also writes a copy to `docs/data/history/` (last 60 saves).
- Unsaved experiments are kept in the browser only as crash recovery; on the next launch you're asked whether to restore them. Save to keep them.

## Supported workflows (verified in a real browser)

- Change movement/jump/dash values during play and feel them without reloading.
- Inspect the last attack used and change its frame data, damage, stun, knockback and hitbox; replay it with ▶ Try it.
- Change Harrison's sprint look while running.
- Change a sound's volume/pitch and preview it.
- Freeze Harrison, Canary or Janny on any key or frame of an attack, magnified, sculpt the key and see it immediately; loop, step, try it; save and reload with the pose kept.
- Drag the pelvis, chest, hands and feet in the magnifier with onion skin of the neighbouring keys; undo a drag in one step.
- A/B between saved and experiment; undo/redo; reset to saved or code default.
- Save to the project file; reload and keep the values; save history and load an old save as an experiment; keep named variants.
- Give one door its own values or lock it (mirrored on the other school); see LOCKED when trying to open it; bots break through; save, reload and return it to the shared values.
- Click a door or ladder; change door strength, open times and slam thresholds, and climbing speeds; see the door's live state; save and reload.
- Add an object of any kind in front of your fighter, duplicate one (Ctrl+D), delete one (Delete) and restore it; mirrored on the other school; save, reload and undo.
- Drag a placed object to a new start spot (floors, platforms, desk tops), mirrored on the other school; save, reload, undo, A/B and reset it.
- Click a fighter or object in the game to open its values (attack in progress, character, object weight/durability/bounce/friction).
- Tag values; protect values against later changes.
- Pause, frame-step and slow motion.
- Raise, lower, lengthen or slope a platform and move walls, mirrored on the other school; see collision geometry; teleport between rooms; save and reload.
- Recolour a character (uniform, skin, hair) live, undo, save and reload; browse every object's art and jump to its physics.
- Freeze a fighter in any shared library pose (Actions), sculpt it with handles or sliders, step and play locomotion cycles, copy/paste between poses, undo, save and reload.

## Known limitations

- Pose editing covers attack keys (Poses) and the shared pose library (Actions). New animation states/tracks, and the procedural layers on top of poses (gait physics, IK grips), still require code. A library pose the game copies at load may not change in play.
- Handles appear only on an exact key (not on in-between frames or while looping). Elbows and knees have no handles of their own: they follow the hand/foot (two-bone solve) or their sliders.
- Onion skin ghosts are captured when you pick a key or change the zoom; they are hidden while looping.
- You can't add or remove keys; each attack has its authored keys. Canary supports incoming transition bias. Other track families use their authored interpolation.
- Dragging a hand or foot solves the pose so the joint follows the cursor; when the target is out of reach or the arm is near its limit, the joint stops short (it can miss by a few pixels at 3×).
- The magnifier copies the screen, so it shows what the camera sees (it follows your fighter).
- Click-select covers fighters, physical objects, doors, ladders and ropes. Depth doorways (bathroom/closet entrances), vents, lifts, walls and rooms are not selectable yet. Doors and ladders both support per-instance overrides. Locked doors show a padlock (depth doorways can't be locked); and doors/ladders can't be moved, added or deleted (they are cut into walls and the roof).
- Objects: an object's size, rotation and art are not editable. New objects can use variants already present in campus layouts. Duplicates keep their source variant.
- Placed objects are identified by their position in the level's object list. If the level code later adds or removes objects before it, a saved spot can end up on a different object: re-check moved objects after changing level code.
- Dropping snaps to floors, platforms and upright blocking objects (desks, tables). It does not check that the spot is clear of walls or other objects; the physics sorts out overlaps when play resumes.
- Selection outlines are approximate boxes, not the exact sprite outline.
- Object values and start spots are editable (Objects tab, dragging); structural stage layout and visual scripting still require code.
- Canary's hitboxes come from her animation, so the Hitbox group is hidden for her attacks.
- The dock covers the right side of the screen (drag its left edge to resize, F2 to hide).
- Online play: both players need the same `docs/data/tuning.js` or the simulation will differ.
- `CREATOR_ENGINE.bat` was included for Windows. The server has been exercised from Windows with Chrome (`node tools/serve.mjs --creator`).
- Nothing here has been human-playtested yet; values were verified by script in Chromium.
