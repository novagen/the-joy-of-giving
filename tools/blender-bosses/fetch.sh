#!/bin/bash
# Downloads the CC0 Quaternius source models the bosses are built on into tools/blender-bosses/vendor (gitignored).
# Same public mirrors as tools/enemies/fetch.sh (the quaternius.com Google Drive refuses scripted downloads).
set -e
V="$(cd "$(dirname "$0")" && pwd)/vendor"; mkdir -p "$V"
UM=https://raw.githubusercontent.com/flawlesshappiness/EmotionCreatures/HEAD/Assets/Quaternius/Ultimate%20Monsters
for p in Big/Demon Big/Yeti Flying/Ghost; do curl -sfL -o "$V/${p%%/*}_${p##*/}.gltf" "$UM/${p%%/*}/glTF/${p##*/}.gltf"; done
curl -sfL -o "$V/Zombie_Chubby.gltf" "https://raw.githubusercontent.com/Mtjan18/3DGameZombieShooter/HEAD/3DAssets/Zombie%20Apocalypse%20Kit%20-%20March%202024/Characters/glTF/Zombie_Chubby.gltf"
curl -sfL -o "$V/Stag.gltf" "https://raw.githubusercontent.com/laoniutoushx/TD-demo-2024-04-03/HEAD/Asserts/Models/ulitimate%20animals/glTF/Stag.gltf"
ls -la "$V"
