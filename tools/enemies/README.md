# Enemy models

The mall and dungeon mobs are no longer stock models: they are modelled in Blender and painted by
Gemini, see `tools/mobs`. The rest below are the stock Quaternius monsters still in use.

The monsters are free, rigged and animated models, not built in code. `bake.mjs` strips them down
(only the clips the game uses, ~20 keys/s, WebP textures, quantized vertices) into
`src/assets/models/enemies/*.glb`, 6.4 MB for all 27, loaded per zone. Everything themed (colours,
Santa hats, beards, ball gags, collars, names, stats) happens at runtime in `src/enemyTypes.js`.

```bash
tools/enemies/fetch.sh                 # raw files -> tools/enemies/vendor (gitignored)
npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions sharp
node tools/enemies/bake.mjs [names]    # -> src/assets/models/enemies
npx vite                               # then open /tools/enemies/preview.html?anim=walk&view=front
```

`preview.html` renders every enemy type as the game builds it (`?types=a,b&anim=idle|walk|run|attack|hit|death&t=0.4&view=front|side|q`).
Add `?npc` to see the townsfolk from `src/npcs.js` instead (`anim` is then a clip name: Idle_Loop, Walk_Loop, Idle_Talking_Loop, Hit_Chest).

## Sources and licenses

All by [Quaternius](https://quaternius.com). No attribution is required for any of them; we credit him anyway.

| Pack | Used for | License |
|---|---|---|
| [Ultimate Monsters](https://quaternius.com/packs/ultimatemonsters.html) | orc, orc_skull, ninja, bunny, yeti, demon, mushroomking, chicken, greenblob, pinkblob, mushnub, cat, wizard, ghost, bat_demon | CC0 |
| [Zombie Apocalypse Kit](https://quaternius.com/packs/zombieapocalypsekit.html) | zombie, zombie_chubby, zombie_ribcage, zombie_arm | CC0 |
| [Ultimate Animated Animals](https://quaternius.com/packs/ultimateanimatedanimals.html) | stag, wolf | CC0 |
| [Universal Animation Library 2](https://quaternius.itch.io/universal-animation-library-2) (Standard) | anims2: zombie walk, hooks, knockback for the humanoids | CC0 |
| [Characters: Fantasy Races](https://quaternius.itch.io/characters-fantasy-races) (free Standard) | orc_m | [Quaternius Asset License](https://quaternius.com/license.html) |
| [Bestiary: Dungeon Monsters](https://quaternius.itch.io/bestiary-dungeon-monsters-kit) (free Standard) | imp | [Quaternius Asset License](https://quaternius.com/license.html) |

The Quaternius Asset License allows use in games (commercial too, no credit needed) but not
redistributing the assets as assets. So only the baked, game-ready files are in this repo, never the
raw packs, and the game must not offer the models for download as a pack.

The humanoids (imp, orc) share the heroes' skeleton, so they use the Universal
Animation Library clips the heroes use plus the UAL2 ones; `src/enemies.js` keeps only bone rotations
and rescales the hips so the clips fit their proportions.
