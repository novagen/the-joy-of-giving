#!/bin/bash
# Downloads the CC0 Quaternius source models the non-human mobs are built on into tools/mobs/beasts/vendor
# (gitignored). Same public mirrors as tools/enemies/fetch.sh (quaternius.com's Google Drive refuses scripts).
set -e
V="$(cd "$(dirname "$0")" && pwd)/vendor"; mkdir -p "$V"
UM=https://raw.githubusercontent.com/flawlesshappiness/EmotionCreatures/HEAD/Assets/Quaternius/Ultimate%20Monsters
for p in Big/Yeti Big/Ninja Big/Bunny Blob/GreenBlob Blob/PinkBlob Blob/Chicken Blob/Mushnub; do curl -sfL -o "$V/${p%%/*}_${p##*/}.gltf" "$UM/${p%%/*}/glTF/${p##*/}.gltf"; done
AN="https://raw.githubusercontent.com/laoniutoushx/TD-demo-2024-04-03/HEAD/Asserts/Models/ulitimate%20animals/glTF"
for f in Stag Wolf; do curl -sfL -o "$V/$f.gltf" "$AN/$f.gltf"; done
ls -la "$V"
