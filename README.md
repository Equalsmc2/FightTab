# FightTab

A browser platform fighter for two to four players. Everyone starts with the same moves, three stocks, and 0% damage. Higher damage sends a fighter farther on the next hit. The last fighter onstage wins.

## Play on Windows

Extract the whole ZIP first. Keep the BAT files next to the docs and tools folders.

| What you want to do | File to open |
| --- | --- |
| Fight a CPU, train, or play on one device | PLAY_FIGHTTAB.bat |
| Play with other devices on your Wi-Fi | PLAY_LAN.bat |
| Connect internet rooms to the existing Enter project | SETUP_ENTER_ONLINE.bat |
| Publish this folder or a later art update to Equalsmc2/FightTab | UPLOAD_FIGHTTAB.bat |

**Quick match** starts immediately against a CPU. **Local versus** has four configurable seats. Pick separate keyboard layouts, standard gamepads, or CPUs. Press a button on each gamepad so the browser can see it. **Training** gives you a standing or fighting dummy, unlimited respawns, position reset, hitboxes, and the current move frame.

The regular launcher opens the game directly from disk when Node.js is unavailable. Local play has no build step or network dependency. The LAN launcher uses Node.js 20 or newer and can install Node.js LTS through Windows Package Manager on first use.

## Play on the same Wi-Fi

1. One person runs PLAY_LAN.bat and leaves its window open. If Windows asks for local network access, choose your private network.
2. On that game's main menu, choose **LAN room**, then **Create room**.
3. Use **Copy invite** or give friends the LAN address printed by the BAT and the twelve-character room code. Other players open the link and press **Join**.
4. The host can start once two to four seats are occupied.

The terminal may list more than one address, for example when a VPN is active. Use the host computer's Wi-Fi address. The LAN server carries the match locally.

## Publish and play over the internet

1. Run SETUP_ENTER_ONLINE.bat once as the owner of Enter. It targets **enter-f1c88** and uses your Google sign-in. It reads the deployed Firestore rules, backs them up under the Windows user's LocalAppData/FightTab/backups folder, compiles the combined rules at Google, and adds the FightTab collection. It enables anonymous sign-in for the existing project if needed. If Firebase Authentication has never been started, the BAT gives the project's Get started link.
2. Run UPLOAD_FIGHTTAB.bat. Sign in to GitHub if prompted. The BAT pushes to **Equalsmc2/FightTab** and configures GitHub Pages to serve **main /docs**. It prints the Pages address. The first run can install Git and GitHub CLI.
3. Open the published page. Choose **Online room**, then **Create room**. Share the invite. Guests join from their own browsers and can use touch, keyboard, or a gamepad. Keep the host's game tab visible.

The host resolves movement, hits, stocks, and results. Enter matches players through Firestore. Directly connected fighters exchange inputs and snapshots over WebRTC. When a guest cannot connect directly during setup, Enter can relay that seat. A relayed match uses more of the shared project's Firestore quota and can feel less responsive. On the relay, the host coalesces state writes to about four per second for the whole room. Optional short-lived TURN credentials can be supplied by an HTTPS endpoint configured in docs/js/config.js.

Invitations accept new players for roughly ten minutes while the lobby is open. Starting the match locks the roster. Connected fighters can rematch. A departing guest forfeits the current match. If the host leaves, the room closes. Normal exits remove the room records. An abruptly closed browser can leave expired invitation data.

The Firebase helper checks Enter's registered web app, refreshes the included public web key if needed, and appends a marked block under the active document rules. Existing broader Firestore permissions can also apply to the new collection. The uploader clones the current GitHub branch before copying this folder over matching files. It preserves other files and uses a normal push. Keep working in your extracted folder for subsequent uploads.

## Controls

| Action | Keyboard 1 | Keyboard 2 | Standard gamepad |
| --- | --- | --- | --- |
| Move and aim | W A S D | Arrows | Left stick or D-pad |
| Jump | Space | Enter | A / Cross |
| Light | F | J | X / Square |
| Heavy | G | K | Y / Triangle |
| Special | H | L | B / Circle |
| Dodge | Left Shift | Right Shift | Either bumper |

Hold jump for height, tap for a short hop, and jump again in the air. Down and jump drops through a floating platform. Tap down during descent to fast-fall. Aim up or down when pressing an attack to select its direction. Down and heavy in midair spikes. Up and special is a rising recovery that refreshes on landing. A directional dodge gives a short invulnerability window. Steering during hitstun provides limited control over the launch.

A match lasts up to five minutes. At time, stocks decide first, then lower damage. Tied leaders enter sudden death on one stock at 150%. Simultaneous final ring-outs also trigger sudden death.

## Change the game

| File | What it controls |
| --- | --- |
| docs/js/rules.js | Stage collision, blast boundaries, stocks, movement, attack timing, damage and knockback |
| docs/js/engine.js | Fixed-step simulation shared by every play mode |
| docs/art/manifest.js | Sprite sheets, animation frames, foot anchors and stage background |
| ART.md | Pixel sizes, filenames and a working animation mapping example |

Run the regression suite with Node.js from the extracted folder.

    node --test tests/engine.test.cjs tests/setup.test.mjs tests/relay.test.cjs tests/input.test.cjs

The browser code, editable rules, Windows launchers and uploader are all included in this folder.

## Build verification

Four independent browser clients completed a LAN match through the normal host and join screens. The test confirmed the fifth-seat limit, directional damage, synchronized ring-outs, a shared winner, fresh stocks on rematch, a guest forfeit and shutdown when the host left. The included automated checks cover combat, input handling, relay delivery and merging rules into an existing Firestore document block. A live internet match using Enter and a native Windows publish run still require the signed-in owner environment.
