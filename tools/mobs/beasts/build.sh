#!/bin/bash
# Builds the non-human mobs: BLENDER=/path/to/blender tools/mobs/beasts/build.sh [turkey gravy ...]
# Each script builds two bodies (a and b) into $BEAST_OUT (default tools/mobs/beasts/out: mob_<name>[_b].blend and
# _raw.glb), then tools/blender-bosses/bake.mjs shrinks them into src/assets/models/enemies/mob_<name>[_b].glb.
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; BLENDER="${BLENDER:-blender}"
[ -d "$HERE/vendor" ] || "$HERE/fetch.sh"
NAMES="${*:-turkey gravy ham gingerninja gingerbunny gumdrop yeti feralreindeer frostwolf}"
for n in $NAMES; do for v in a b; do "$BLENDER" -b --python "$HERE/$n.py" -- $v 2>&1 | grep -E '^BOSS|Error|Traceback'; done; done
OUT="${BEAST_OUT:-$HERE/out}"
node "$HERE/../../blender-bosses/bake.mjs" "$OUT" $(for n in $NAMES; do echo mob_$n mob_${n}_b; done)
