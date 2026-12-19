# Mobs, modelled in Blender

The common monsters of the zones (`src/enemyTypes.js`, zone defs `monsters`) are replacing the
re-skinned stock models with their own models, the same way as the bosses (`tools/bosses/cloud`)
and the townsfolk (`tools/townsfolk`): modelled in headless Blender on Quaternius' CC0 Superhero
bodies and their 65-bone rig (`tools/heroes/vendor`), painted by Gemini, driven in the game by the
heroes' human clips (`family: 'human'` or `'shambler'`). Costumes and props are part of the model.

A type can have several bodies: `models: ['mob_x_f', 'mob_x_m']`, and each spawn picks one, on top
of the size and skin variation every mob gets (`vary()` in `src/enemies.js`).

| Zone | Type id | Script | Who |
| --- | --- | --- | --- |
| 2 The mall | `shopper` | `shopper_f.py` | Black Friday Zombie (she): torn Christmas cardigan, mom jeans, one shoe lost, Santa hat, shopping bags |
| | | `shopper_m.py` | Black Friday Zombie (he): ripped puffer parka, reindeer jumper, antler headband, waffle iron box |
| | `doorbuster` | `doorbuster.py` | Doorbuster (he): huge gut in an ugly jumper, bike helmet, knee and elbow pads, a 75" TV box strapped on his back |
| | | `doorbuster_f.py` | Doorbuster (she): purple gilet over leopard print, curlers, elbow pads, whistle, the last air fryer |
| 5 The dungeon | `naughtyelf` | `elf_m.py` | Naughty Elf: leather harness, collar, hot pants, striped stockings, curly shoes, candy-cane paddle |
| | `naughtyelf_f` | `elf_f.py` | Very Naughty Elf: red latex elf dress, corset belt, opera gloves, fishnets, thigh boots, tinsel flogger |
| | `gimp` | `gimp.py` | Gimp Goblin: pot-bellied goblin in a latex gimp suit and hood, ball gag, belled collar and leash |

`moblib.py` has the mob helpers (bags and boxes carried by the handle, wielded sticks, collar,
harness, elf ears, curly shoes, flattening the superhero's back) on top of `tools/townsfolk/folk.py`.
Carried things are modelled sticking out along the arm in the T-pose so they hang straight down when
the arm hangs down. Descriptions for Gemini are in `mobs.json`.

```bash
BLENDER=/path/to/blender GEMINI_API_KEY=... tools/mobs/build.sh shopper_f /tmp/mob-shopper_f
STAGE=model ...      # stop after the Blender model and the untextured views (check view_*.png)
SKIP_GEMINI=1 ...    # reuse the paint-overs in the work dir
CHAR_CFG=tools/mobs/mobs.json python3 tools/bosses/cloud/gemini.py /tmp/mob-elf_m elf_m front   # repaint one view
```

Each writes `src/assets/models/enemies/mob_<id>.glb`: the mesh simplified by meshoptimizer and a
512 webp texture (`shrink.mjs`, needs `npm i --no-save meshoptimizer` besides the packages in
`tools/enemies/README.md`), 0.3 to 0.4 MB each. Gemini's safety filter sometimes refuses a view
(`IMAGE_SAFETY`), more often with bare skin and bondage gear together: ask again, or word the
description more like a cartoon. Check them with `npx vite`, then
`/tools/enemies/preview.html?types=shopper,doorbuster&anim=walk` (types with several bodies show each).
