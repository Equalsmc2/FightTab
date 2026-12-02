# FightTab v1.9.21 — Personal Setup

- Selective personal-time acceleration on Canary's own live full or mini stop in her current room. Trombone toss authored clock 1.75x (14→8 startup ticks, 30→18 total); net deployment 2x (6→3 startup, 18→9 total). Integer action frames and crossed milestones retain a single release event and the pre-release smear. The host still advances physics, input buffers, invulnerability, stop/match clocks, prop arming, LED fuses and net lifetime once per real 60 Hz tick.
- Directional grab reaches a prop in 2 rather than 4 ticks, a teammate in 3 rather than 4; enemy combat grabs and objective grabs retain their old timing and priority. F pickup and teammate carry attachment are already immediate. Initial prop lift into the hands moves at 2x, with ordinary carried turns unchanged. Prop and teammate throw release remains immediate, with 1.75x / 1.5x authored recovery (grounded 13→8 / 13→9 ticks). The ordinary launch impulses, collision and no-melee-hitbox rules are preserved.
- Doors commit in 2 rather than 14 ticks. Initial and commit-stage barricade checks, door lock, end-of-traversal invulnerability and actual room-exit stop termination remain. An accelerated action that loses personal time resumes its ordinary clock after the existing reveal/freeze, rather than banking the bonus. Direct attack, watch, movement, counter, LED, damage, knockback, flag, scoring, HUD and networking behavior were otherwise left intact. Existing LED 14→5 startup / 41→15 total during personal stop preserved. No experimental whiff recovery changes.
- Slide scope decision: the existing mobile instrument stroke already executes in one physics tick, so a separate 1.5x speed multiplier is not meaningful. Earlier toss release/recovery lets the owner reach the second-press opportunity sooner; the stroke remains immediate for a live body or queued for a frozen body. No artificial delay or velocity/recoil multiplier was introduced. All item locators retained. The network edition/cache keys are bumped; all clients must update.
- Verification: 396/396 Node regressions (383 original, 13 new). Previous simulation fingerprint unchanged. Actual Chromium keyboard comparison verified normal and personal trombone and net casts, directional prop pickup/throw recovery, and fast door/room exit. Representative screenshots reviewed. Existing LED browser test (one normal volley 16 HP/4 hits; three prepared volleys 43 HP/13 hits), mirrored slide-contact browser checks, and item-marker browser checks pass; the marker test initially timed out on a flag-catch window while running concurrently, then passed on sequential rerun. No live Internet multiplayer, hardware controller, Mac or Windows BAT execution or full human-match balance testing. No deployment.

## Run locally
Open `docs/index.html` or use `PLAY_FIGHTTAB.bat`. To publish, put `UPLOAD_FIGHTTAB_1.9.21.bat` beside the matching ZIP and run it on Windows. This is the existing GitHub/Firebase publishing workflow.

## Regression commands
`node --test tests/*.test.cjs tests/*.test.mjs`

`python tests/browser-personal-setup.py`

The browser checks require Playwright and Chromium (`FT_CHROMIUM` can override the binary path).
