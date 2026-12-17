#!/usr/bin/env bash
# Builds src/assets/models/max.glb with Blender + Gemini. See README.md in this folder.
#   BLENDER=/path/to/blender GEMINI_API_KEY=... tools/heroes/blender/build_max.sh [work dir]
# Set SKIP_GEMINI=1 to reuse the paint_*.png already in the work dir (only valid if the model didn't change).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$HERE/../../.."
B="${BLENDER:-blender}"
WORK="${1:-/tmp/max-blender}"; mkdir -p "$WORK"
REF="${MAX_REFERENCE:-$HERE/max-reference.jpg}"
"$B" -b --python "$HERE/max_model.py" -- "$ROOT/tools/heroes/vendor" "$WORK/max_model.blend" | grep -E "OK|Error"
"$B" -b "$WORK/max_model.blend" --python "$HERE/max_prep.py" -- "$WORK" | grep -E "OK|Error"
[ "${SKIP_GEMINI:-}" = 1 ] || python3 "$HERE/max_gemini.py" "$WORK" "$REF"
"$B" -b "$WORK/max_joined.blend" --python "$HERE/max_paint.py" -- "$WORK" "$WORK/max_raw.glb" | grep -E "OK|Error|skip|used|painted"
node "$ROOT/tools/heroes/shrink.mjs" "$WORK/max_raw.glb" "$ROOT/src/assets/models/max.glb" 1024
