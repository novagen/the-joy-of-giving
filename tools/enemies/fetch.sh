#!/bin/bash
# Downloads the raw enemy models into tools/enemies/vendor (gitignored). Then: node tools/enemies/bake.mjs
# Sources and licenses: see README.md next to this file.
set -e
V="$(cd "$(dirname "$0")" && pwd)/vendor"; mkdir -p "$V"; T=$(mktemp -d); cd "$T"
UA="Mozilla/5.0 (X11; Linux x86_64)"

# itch.io "name your own price" packs (free): download_url -> download page -> file url
itch() { # slug, filename regex
  local jar=$T/jar page csrf dl dpage csrf2
  page=$(curl -sL -A "$UA" -c $jar -b $jar "https://quaternius.itch.io/$1")
  csrf=$(echo "$page" | grep -oE 'name="csrf_token" value="[^"]*"' | head -1 | sed 's/.*value="//;s/"$//')
  dl=$(curl -s -A "$UA" -c $jar -b $jar -X POST --data-urlencode "csrf_token=$csrf" "https://quaternius.itch.io/$1/download_url" | python3 -c 'import sys,json;print(json.load(sys.stdin)["url"])')
  dpage=$(curl -sL -A "$UA" -c $jar -b $jar "$dl")
  csrf2=$(echo "$dpage" | grep -oE 'name="csrf_token" value="[^"]*"' | head -1 | sed 's/.*value="//;s/"$//')
  echo "$dpage" | python3 -c 'import re,sys,html
for m in re.finditer(r"data-upload_id=\"(\d+)\".*?<strong title=\"([^\"]+)\"",sys.stdin.read(),re.S): print(m.group(1)+"\t"+html.unescape(m.group(2)))' |
  while IFS=$'\t' read id name; do
    echo "$name" | grep -qE "$2" || continue
    u=$(curl -s -A "$UA" -c $jar -b $jar -e "$dl" -X POST --data-urlencode "csrf_token=$csrf2" "https://quaternius.itch.io/$1/file/$id?source=game_download&after_download_lightbox=1&as_props=1" | python3 -c 'import sys,json;print(json.load(sys.stdin)["url"])')
    curl -sL -A "$UA" -o "$name" "$u"; echo "got $name"
  done
  sleep 10 # itch rate-limits
}
itch characters-fantasy-races 'Standard'
itch bestiary-dungeon-monsters-kit 'Standard'
itch universal-animation-library-2 'Standard'
for z in *.zip; do unzip -qo "$z"; done
find . -path '*GLB*' -name '*.glb' \( -name 'Elf_*' -o -name 'Orc_Male*' -o -name 'Imp*' -o -name 'Puglin*' \) -exec cp {} "$V/" \;
cp "$(find . -name UAL2_Standard.glb | head -1)" "$V/"

# CC0 packs from quaternius.com. They live in Google Drive folders, which often refuse scripted downloads
# ("quota exceeded"), so these come from public game repos that ship the unmodified glTF files.
#   Ultimate Monsters  https://quaternius.com/packs/ultimatemonsters.html
#   Zombie Apocalypse  https://quaternius.com/packs/zombieapocalypsekit.html
#   Ultimate Animals   https://quaternius.com/packs/ultimateanimatedanimals.html
UM=https://raw.githubusercontent.com/flawlesshappiness/EmotionCreatures/HEAD/Assets/Quaternius/Ultimate%20Monsters
for p in Big/Demon Big/Yeti Big/Orc Big/Orc_Skull Big/Ninja Big/MushroomKing Big/Bunny Blob/GreenBlob Blob/PinkBlob Blob/Chicken Blob/Wizard Blob/Mushnub Blob/Cat Flying/Ghost Flying/Demon; do
  curl -sfL -o "$V/${p%%/*}_${p##*/}.gltf" "$UM/${p%%/*}/glTF/${p##*/}.gltf"
done
ZK="https://raw.githubusercontent.com/Mtjan18/3DGameZombieShooter/HEAD/3DAssets/Zombie%20Apocalypse%20Kit%20-%20March%202024/Characters/glTF"
for f in Zombie_Basic Zombie_Chubby Zombie_Ribcage Zombie_Arm Characters_Lis Characters_Matt Characters_Sam Characters_Shaun; do curl -sfL -o "$V/$f.gltf" "$ZK/$f.gltf"; done
AN="https://raw.githubusercontent.com/laoniutoushx/TD-demo-2024-04-03/HEAD/Asserts/Models/ulitimate%20animals/glTF"
for f in Stag Wolf; do curl -sfL -o "$V/$f.gltf" "$AN/$f.gltf"; done
ls -la "$V"; rm -rf "$T"
