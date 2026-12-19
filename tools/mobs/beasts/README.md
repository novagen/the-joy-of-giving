# Non-human mobs, modelled in Blender

The common monsters of the kitchen, the bakery and the frozen neighbour's are their own Blender models
now instead of recoloured stock monsters. Unlike the human mobs in `tools/mobs` (heroes' rig, Gemini paint),
these keep their Quaternius CC0 source rig, bone names and clips, the way `tools/blender-bosses` does Rudolph
and Krampus: each script reshapes the body and models costume and props around it (shells of the body, tubes,
spheres, cones, text), binds new parts to the nearest body weights or rigidly to one bone, and uses flat-coloured
materials, so there are no textures to ship. Each type has two bodies (`models: [...]` in `src/enemyTypes.js`), one
picked per spawn, on top of the usual size and colour variation.

| Zone | Type id | Script | Source rig | `a` body | `b` body |
| --- | --- | --- | --- | --- | --- |
| 3 The kitchen | `turkey` | `turkey.py` | Chicken blob | raw, trussed in twine, stuffing out of its arse, RAW thermometer | half roasted, burnt, apple in its beak, giblet bag hanging out |
| | `gravy` | `gravy.py` | Green blob | skin on top, gravy boat hat, ladle, plaster, hair and sweetcorn in it | cracker crown, pigs in blankets, sprouts, a fork in its back |
| | `ham` | `ham.py` | Pink blob | ham in aspic, cloves, pineapple-ring pasties with cherry nipples | glazed julskinka, scored and cloved, bone in a frill, fork in its arse |
| 4 The bakery | `gingerninja` | `gingerninja.py` | Big Ninja | flat cookie, icing cuffs, gumdrop buttons, candy-cane katana, BITE ME | burnt, glued crack, raisin eye patch and nipple tassels, a button eaten |
| | `gingerbunny` | `gingerbunny.py` | Big Bunny | chocolate leotard, collar and bow tie, cuffs, icing fishnets | ear bitten off, MERRY OR ELSE belly, stitched mouth, candy-cane shiv |
| | `gumdrop` | `gumdrop.py` | Mushnub blob (cap squashed into a gumdrop) | sugared red goon, bowler hat, cigarette, gold chain | dropped on the carpet: fluff, hair, toenail, dead fly, toothpick |
| 8 Hoarfrost | `yeti` | `yeti.py` | Big Yeti | white shag, icicles, the snowman's carrot, coal and scarf, yellow snow | hungover in a Christmas jumper, frozen glogg bottle, frozen glogg vomit |
| | `feralreindeer` | `feralreindeer.py` | Stag | rabid, snapped antler in tinsel, torn bell harness, arrow, frost | the neighbour's light-up lawn reindeer, plug dragging behind |
| | `frostwolf` | `frostwolf.py` | Wolf | ice spikes, frozen drool, SNOWBALL collar tag | dog jumper and elf hat, an elf's leg in its jaws |

```bash
BLENDER=/path/to/blender tools/mobs/beasts/build.sh                 # all nine types, both bodies
BLENDER=/path/to/blender tools/mobs/beasts/build.sh yeti frostwolf   # some of them
blender -b --python tools/mobs/beasts/yeti.py -- b                   # one body, into out/ (no bake)
```

`fetch.sh` downloads the sources into `vendor/` the first time (gitignored, like `out/`). `beastlib.py` has the
shared helpers on top of `tools/blender-bosses/bosslib.py` (the `Mob` loader, ray casts onto the body, loops round
it for straps and twine, welded shells for the flat-shaded animals, Santa hat, cracker crown, scatter). The bake
keeps only the clips the family plays and ~20 keys/s, like the stock monsters, so files are 0.1 to 0.4 MB.

`h` in `enemyTypes.js` is the full bind-pose height, hats and antlers included; both bodies of a type are scaled to it.

Previews: `blender -b out/mob_yeti_b.blend --python tools/blender-bosses/rview.py -- sheet.png [Walk:6 Punch:12]`
(the Blender model), `blender -b --python tools/mobs/beasts/gview.py -- src/assets/models/enemies/mob_yeti_b.glb sheet.png Walk:6`
(the baked game file), or `npx vite` and `/tools/enemies/preview.html?types=turkey,gravy,ham&anim=walk`.
