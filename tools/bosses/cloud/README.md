# Bosses of tracks 2-5, modelled in Blender

The champions of the mall, the kitchen, the bakery and the dungeon are modelled in headless Blender
and textured by Gemini, the same way as Max (`tools/heroes/blender`, PR 14). This folder is a copy
of that pipeline, made generic so one script per boss plugs into it.

| Type id (`src/enemyTypes.js`) | Script | Who |
| --- | --- | --- |
| `mallsanta` | `mallsanta.py` | Mall Santa, Back From Break: a sagging drunk mall Santa, open jacket over a hairy NAUGHTY gut, fake beard yanked under his chin, boxing gloves, glögg in the back pocket |
| `beast` | `beast.py` | THE BEAST: a walking glazed Christmas ham, clove-studded and trussed, pineapple-ring nipples, an apple in its mouth, the shank bone in a paper frill, oven mitts and trotters |
| `muffinking` | `muffinking.py` | The Muffin King: a gingerbread brute (metaball cookie) with iced fangs, gumdrop buttons, a barbed-wire wreath, fairy lights wired down his spine, the tree's star burning in his gut and a muffin crown |
| `dungeonmaster` | `dungeonmaster.py` | Mrs Claus, Queen of the Night: granny glasses and bun, spiked collar, leather corset and apron, latex skirt, bell belt, thigh boots, a tinsel flogger |

Every boss is built on Quaternius' CC0 Superhero body and its 65-bone rig (`tools/heroes/vendor`),
so the game drives them with the heroes' human clips (`family: 'human'`). The Muffin King's cookie
body replaces the human mesh but keeps the rig.

## Pipeline

`build.sh <id> [work dir]` runs (needs Blender 4.5, Python 3 with Pillow, Node, `GEMINI_API_KEY`):

1. **`<id>.py`** (Blender): the model, with flat region materials. Helpers in `lib.py` (body
   reshaping, clothes as shells cut from the body that keep its skin weights, tubes, balls, rings,
   Santa hat, boots...).
2. **`prep.py`** (Blender): joins it into one skinned mesh, unwraps one atlas, bakes per-texel
   position / normal / region colour and renders orthographic views.
3. **`gemini.py`**: Gemini (`gemini-3-pro-image`) paints over the front view from the description in
   `bosses.json`, then paints the other views with the painted front as its design reference.
   Paint-overs whose outline drifts are retried.
4. **`paint.py`** (Blender): lines each paint-over up with its render (scale and shift search),
   projects them back onto the atlas (the view that faces a texel most squarely wins, the front
   view is preferred), fills what no camera saw, exports a GLB.
5. **`shrink.mjs`**: 1024 webp texture, quantized vertices, into
   `src/assets/models/enemies/boss_<id>.glb` (about 0.9 MB each).

```bash
BLENDER=/path/to/blender GEMINI_API_KEY=... tools/bosses/cloud/build.sh mallsanta /tmp/boss-mallsanta
SKIP_GEMINI=1 ...                                   # reuse the paint-overs in the work dir
python3 tools/bosses/cloud/gemini.py <work> <id> right head_front   # repaint single views
```

Gemini paints differently every run, so a rebuild gives a slightly different boss. Its safety
filter sometimes refuses a view of Mrs Claus (`IMAGE_SAFETY`); just ask for that view again.
`render_views.py` makes Cycles previews of any stage's `.blend`.
