#!/usr/bin/env bash
# Builds src/assets/models/kandy.glb in Blender. See README.md in this folder.
#   BLENDER=/path/to/blender tools/heroes/blender/build_kandy.sh [work dir]
# The work dir keeps kandy.blend (textures packed) to open by hand, and kandy_raw.glb before shrinking.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$HERE/../../.."
B="${BLENDER:-blender}"
WORK="${1:-/tmp/kandy-blender}"; mkdir -p "$WORK"
"$B" -b --python "$HERE/kandy_model.py" -- "$WORK" | grep -E "BUILD OK|Error"
node "$ROOT/tools/heroes/shrink.mjs" "$WORK/kandy_raw.glb" "$ROOT/src/assets/models/kandy.glb" 1024
