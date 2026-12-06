# Creator Engine — audit of existing tools (1.22.9 → 1.23.0)

What existed before the Creator Engine, and how it fits. All pages below loaded in Chromium without page errors.

| Tool | What it does | Saves? | Fate |
|---|---|---|---|
| In-game practice tools (Tab in practice) | dummy behaviour, hitbox display, frame data readouts, practice profile | session only | Kept. Quick Edit reuses practice mode, hitbox toggle and reset. |
| `lab.html` | Canary animation viewer / pose inspection | no | Kept; candidate host for Milestone 2 pose editing. |
| `supernatural-lab.html`, `yomotion-lab.html` | effect and motion experiments | no | Kept as labs. |
| `wood-stride-preview.html` | Harrison's run profiles preview | no | Kept; its values are now editable live in the Sprint look tab. |
| `art-studio.html`, `art-direction.html` | art review/direction | download only | Kept; not wired to the tuning file. |
| `art-studio-room.html` | room art viewer | read-only | Kept. |
| `tools/art`, `tools/qa`, `tools/perf`, `tools/audio` | CLI pipelines for agents | files | Kept. |
| `tools/serve.mjs` | local server, LAN play | — | Extended with `--creator` (save endpoints; refused with `--lan`). |

Gaps found: no way to change gameplay numbers without editing code; no single file shared by human and agent; no undo, A/B, versions or protection. Milestone 1 addresses those for movement, attacks, sprint look and sounds.

Milestone 1 added: `docs/js/tuning.js` (runtime, ~80 lines, applied once at startup), `docs/data/tuning.js` (canonical values), `docs/js/creator/` (editor, loaded only with `?creator=1`), `CREATOR_ENGINE.bat`, `tests/creator-tuning.test.cjs`. Production cost: one small script and an empty table. `Game.timeScale` and `Game.stepOnce` hooks in main.js are inert unless the editor sets them.

Next milestones (proposed): 2 — pose/keyframe editing for attacks (on the 2.5D rig, in lab.html or the dock) with onion skin; 3 — click-to-select in the viewport (fighters, props) and prop/physics values; 4 — stage/environment objects.
