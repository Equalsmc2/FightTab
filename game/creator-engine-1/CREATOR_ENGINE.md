# FightTab Creator Engine — Quick Edit (Milestone 1)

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

## Tabs

- **Character**: movement, jumping/air, dashes and dodge, body (mass, health), and Harrison's momentum system.
- **Attacks**: pick an attack; timing (startup/active/recovery/level), on-hit (damage, hitstun, blockstun, knockback) and hitbox. For barrages, one slider moves every pulse by the same amount, keeping their differences.
- **Sprint look**: Harrison's four run profiles (lean, hip height, stride, arm swing…).
- **Sounds**: volume and pitch per sound, with a ▶ preview.
- **Changes**: everything that differs from code defaults, experiments first, with tags.
- **Versions**: variants you kept with **★ Keep variant**, and the automatic history of saves. **Load as experiment** brings an old version back without overwriting anything.
- **?**: this guide in short.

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
- A/B between saved and experiment; undo/redo; reset to saved or code default.
- Save to the project file; reload and keep the values; save history and load an old save as an experiment; keep named variants.
- Tag values; protect values against later changes.
- Pause, frame-step and slow motion.

## Known limitations

- **No pose / keyframe editing yet** (Milestone 2). Animations other than the sprint profiles are code.
- You select things through the dock (fighter, attack list, last-attack chip), not by clicking fighters or objects in the scene.
- Props, environment objects, stages and visual scripting are not editable yet.
- Canary's hitboxes come from her animation, so the Hitbox group is hidden for her attacks.
- The dock covers the right side of the screen (drag its left edge to resize, F2 to hide).
- Online play: both players need the same `docs/data/tuning.js` or the simulation will differ.
- `CREATOR_ENGINE.bat` was written for Windows but tested only from Linux (`node tools/serve.mjs --creator`).
- Nothing here has been human-playtested yet; values were verified by script in Chromium.
