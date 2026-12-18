# Boss models (Blender)

Five bosses are modelled in headless Blender instead of being recoloured stock monsters:

| Boss | Script | Base rig and clips (Quaternius, CC0) |
|---|---|---|
| Ghost of Christmas Yet To Come | `futureghost.py` | Ultimate Monsters, Flying Ghost |
| Old Man Jenkins | `jenkins.py` | Zombie Apocalypse Kit, Zombie Chubby |
| Rudolph, the Red-Nosed Bastard | `rudolph.py` | Ultimate Animated Animals, Stag |
| Satan Claus | `satanclaus.py` | Ultimate Monsters, Big Demon |
| Krampus (final boss) | `krampus.py` | Ultimate Monsters, Big Yeti |

Each script keeps the source rig, bone names and the clips its family in `src/enemyTypes.js` uses, reshapes
the body and models everything else around it (clothes as shells of the body, props as tubes, spheres,
cones and text). Clothes copy the body's skin weights, loose props are bound to one bone or to the nearest
body vertices. Everything is flat-coloured materials like the other monsters: no textures to ship.
All costume and props are in the model, so their `enemyTypes.js` entries have no `paint` or `props`.

```bash
BLENDER=/path/to/blender tools/blender-bosses/build.sh            # all five, or name some: build.sh krampus rudolph
BOSS_OUT=~/bosses tools/blender-bosses/build.sh                    # where the .blend and raw .glb files go (default tools/blender-bosses/out)
```

`build.sh` fetches the sources into `tools/blender-bosses/vendor` (gitignored) the first time, writes
`<name>.blend` and `<name>_raw.glb`, then `bake.mjs` shrinks them into `src/assets/models/enemies/boss_<name>.glb`
the same way `tools/enemies/bake.mjs` treats the stock monsters (rotation keys plus the hips, ~20 keys/s,
quantized). Needs the gltf-transform packages from `tools/enemies/README.md`. Tested with Blender 5.3.

`h` in `enemyTypes.js` is the full bind-pose height, horns and hats included, so the values there are set to
keep each body the size the old boss had.

Previews:

- `blender -b out/boss_krampus.blend --python tools/blender-bosses/rview.py -- sheet.png [Idle:10 Walk:5]`: Cycles
  contact sheet (front, 3/4, side, back in the bind pose, or one 3/4 view per `Action:frame`)
- `blender -b --python tools/blender-bosses/lineup.py -- lineup.png`: all five at game scale next to Max and a door
- `npx vite`, then `/tools/enemies/preview.html?types=futureghost,jenkins,rudolph,satanclaus,krampus&anim=attack`:
  the bosses exactly as the game builds them
