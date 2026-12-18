#!/usr/bin/env bash
# Builds one townsperson: src/assets/models/enemies/town_<id>.glb with Blender + Gemini. See README.md.
#   BLENDER=/path/to/blender GEMINI_API_KEY=... tools/townsfolk/build.sh <id> [work dir]
# SKIP_GEMINI=1 reuses the paint_*.png already in the work dir (only valid if the model didn't change).
# STAGE=model stops after the Blender model and its preview views.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$HERE/../.."; PIPE="$ROOT/tools/bosses/cloud"
B="${BLENDER:-blender}"
ID="$1"; WORK="${2:-/tmp/town-$ID}"; mkdir -p "$WORK"
export CHAR_CFG="$HERE/townsfolk.json"
OPTS="$(python3 -c "import json; c=json.load(open('$CHAR_CFG'))['$ID']; print(' '.join(f'{k}={c[k]}' for k in ('name','headz','headcz','scale','bodycz') if k in c))")"
"$B" -b --python "$HERE/$ID.py" -- "$ROOT/tools/heroes/vendor" "$WORK/model.blend" | grep -E "OK|Error|rror"
"$B" -b "$WORK/model.blend" --python "$PIPE/prep.py" -- "$WORK" $OPTS | grep -E "OK|Error"
[ "${STAGE:-}" = model ] && exit 0
[ "${SKIP_GEMINI:-}" = 1 ] || python3 "$PIPE/gemini.py" "$WORK" "$ID"
"$B" -b "$WORK/joined.blend" --python "$PIPE/paint.py" -- "$WORK" "$WORK/raw.glb" $OPTS | grep -E "OK|Error|skip|used|painted"
node "$PIPE/shrink.mjs" "$WORK/raw.glb" "$ROOT/src/assets/models/enemies/town_$ID.glb" "${TEX:-1024}"
