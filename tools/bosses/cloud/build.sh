#!/usr/bin/env bash
# Builds one boss: src/assets/models/enemies/boss_<id>.glb with Blender + Gemini. See README.md.
#   BLENDER=/path/to/blender GEMINI_API_KEY=... tools/bosses/cloud/build.sh <id> [work dir]
# SKIP_GEMINI=1 reuses the paint_*.png already in the work dir (only valid if the model didn't change).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$HERE/../../.."
B="${BLENDER:-blender}"
ID="$1"; WORK="${2:-/tmp/boss-$ID}"; mkdir -p "$WORK"
opt() { python3 -c "import json,sys; c=json.load(open('$HERE/bosses.json'))['$ID']; print(' '.join(f'{k}={c[k]}' for k in ('name','headz','headcz','scale','bodycz') if k in c))"; }
OPTS="$(opt)"
"$B" -b --python "$HERE/$ID.py" -- "$ROOT/tools/heroes/vendor" "$WORK/model.blend" | grep -E "OK|Error"
"$B" -b "$WORK/model.blend" --python "$HERE/prep.py" -- "$WORK" $OPTS | grep -E "OK|Error"
[ "${SKIP_GEMINI:-}" = 1 ] || python3 "$HERE/gemini.py" "$WORK" "$ID"
"$B" -b "$WORK/joined.blend" --python "$HERE/paint.py" -- "$WORK" "$WORK/raw.glb" $OPTS | grep -E "OK|Error|skip|used|painted"
node "$HERE/shrink.mjs" "$WORK/raw.glb" "$ROOT/src/assets/models/enemies/boss_$ID.glb" "${TEX:-1024}"
