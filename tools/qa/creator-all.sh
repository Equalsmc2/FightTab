#!/usr/bin/env bash
# One command for the whole Creator Engine QA:
#   unit tests, the three equivalence hashes (against the values recorded below), and the real-browser test.
# Usage (from the FightTab folder):  bash tools/qa/creator-all.sh
#   SKIP_BROWSER=1 skips the browser test; CHROME_PATH picks the Chrome/Chromium binary for it.
# A hash differs only when a change alters authored poses, live poses or the simulation with default values.
# If that change is intended, update the expected value here and say why in CONTINUATION.md.
set -u
cd "$(dirname "$0")/../.."
POSE=98287d4557579d925a69ec8742da8c848b7db8916ef920e45faaec15377018b0
LIVE=5ea96e02909755a32dffdba88a03afee0c288278aff3dd30d2970a615e6234d3
SIM=764a3360b45385497f1568ee4c368741593ecb40bf695a3501c095bf3fb6576d
fail=0
step(){ printf '\n== %s\n' "$1"; }
check(){ if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: got $2, expected $3"; fail=1; fi; }
step "Unit tests"
node --test tests/*.test.cjs 2>&1 | grep -E '^# (tests|pass|fail)' ; [ "${PIPESTATUS[0]}" = 0 ] || fail=1
step "Equivalence hashes (default values must not change the game)"
check "authored poses"  "$(node tools/qa/creator-pose-hash.cjs . | awk 'END{print $2}')" "$POSE"
check "live poses"      "$(node tools/qa/creator-live-pose-hash.cjs "$PWD" | awk '{print $1}')" "$LIVE"
check "simulation"      "$(node tools/qa/creator-sim-hash.cjs "$PWD" | awk '{print $1}')" "$SIM"
step "Data file"
node -e "global.window=global;require('./docs/data/tuning.js');const n=Object.keys(FT.TUNING.values).length;console.log(n?'note: docs/data/tuning.js holds '+n+' saved values':'ok   docs/data/tuning.js has no saved values')"
if [ -z "${SKIP_BROWSER:-}" ]; then
  step "Real browser"
  out=$(node tools/qa/creator-browser.mjs 2>&1); rc=$?; echo "$out" | tail -1; [ $rc = 0 ] || fail=1
  out=$(node tools/qa/noncannon-browser.mjs 2>&1); rc=$?; echo "$out" | tail -1; [ $rc = 0 ] || fail=1
fi
step "Result"
if [ $fail = 0 ]; then echo "ALL PASSED"; else echo "SOMETHING FAILED (see above)"; exit 1; fi
