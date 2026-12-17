#!/bin/bash
# Builds the boss models: BLENDER=/path/to/blender tools/blender-bosses/build.sh [satanclaus krampus rudolph jenkins futureghost]
# Writes <name>.blend and <name>_raw.glb to $BOSS_OUT (default tools/blender-bosses/out), then bakes the game files.
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; BLENDER="${BLENDER:-blender}"
[ -d "$HERE/vendor" ] || "$HERE/fetch.sh"
NAMES="${*:-satanclaus krampus rudolph jenkins futureghost}"
for n in $NAMES; do "$BLENDER" -b --python "$HERE/$n.py" 2>&1 | grep -E '^BOSS|Error|Traceback' ; done
OUT="${BOSS_OUT:-$HERE/out}"
node "$HERE/bake.mjs" "$OUT" $(for n in $NAMES; do echo boss_$n; done)
