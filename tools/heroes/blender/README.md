# Max in Blender

Both heroes are modelled in headless Blender on Quaternius' CC0 bodies and their 65-bone rig, the same
skeleton as `hero-anims.glb`. Max Blasphemy (`src/assets/models/max.glb`) is textured by Gemini, Kandy Pain
(`src/assets/models/kandy.glb`) uses textures generated in the script.

## Max

`build_max.sh` runs four stages (needs Blender 4.5, Python 3 with Pillow, Node, `GEMINI_API_KEY`):

1. **`max_model.py`** (Blender): starts from Quaternius' CC0 `Superhero_Male` body and its 65-bone rig
   (the same skeleton as `hero-anims.glb`), reshapes it (beer belly, love handles, thick neck, beefy
   arms) and models his gear around it: curly mane (130 locks), beard, floppy Santa hat with fur trim,
   crop top, open studded vest with spikes, ripped baggy jeans, belt with a skull buckle, skull pendant,
   neck and wallet chains, spiked wristbands, combat boots and a red rag in the back pocket. Clothes are
   shells cut from the body so they keep its skin weights; loose parts are weighted to a bone or to the
   nearest body vertices. Body faces hidden under clothes are deleted.
2. **`max_prep.py`** (Blender): joins everything into one skinned mesh, unwraps it to one atlas (face
   islands 2.5x bigger, hair and beard smaller, metal bits share one swatch), bakes per-texel position,
   normal and flat region colour, and renders the model from 6 orthographic cameras.
3. **`max_gemini.py`** (Python, stdlib + Pillow): sends each render plus the pixel-art reference
   (`max-reference.jpg`) to Gemini (`gemini-3-pro-image`), which paints over it keeping the silhouette.
   A paint-over whose outline drifts is retried, the best one is kept.
4. **`max_paint.py`** (Blender): projects the paint-overs back onto the atlas. A texel takes a view's
   colour only if that camera sees that very surface, weighted by how squarely it faces the camera and
   how far it is from the silhouette edge. Texels no camera saw (undersides of the arms, armpits) are
   filled from the nearest paint of the same material. Exports a GLB; `shrink.mjs` makes the texture
   1024 webp and quantizes the vertices.

```bash
BLENDER=/path/to/blender GEMINI_API_KEY=... tools/heroes/blender/build_max.sh /tmp/max-blender
SKIP_GEMINI=1 ...   # reuse the paint-overs in the work dir (only if the model didn't change)
```

Gemini paints differently every run, so a rebuild gives a slightly different Max.

## Kandy

```bash
BLENDER=/path/to/blender tools/heroes/blender/build_kandy.sh ~/kandy-work   # needs Blender 4.5+ and Node
```

`kandy_model.py` starts from `Superhero_Female` (with her old "more cleavage" tweak) and her tuned hair
from `kandy-forge-parts.glb` (taken from the code-built Kandy). It builds the outfit around her:

- a velvet corset lofted over the torso, with a sweetheart top edge, fur trim and gold lacing
- a belt with a gold buckle
- an asymmetric skirt, short at the front and long at the back, with a slit up the right leg and a fur hem
  along the hem and slit
- glossy gauntlets with fur cuffs
- latex boots with a turned-down cuff, four buckled straps, toe caps and stiletto heels
- a garter on the right thigh
- a spiked collar with an O-ring and a bell
- gold hoops
- a floppy Santa hat
- a braided whip handle with a gold pommel

Shells and lofted pieces copy the body's skin weights, the skirt is weighted between pelvis and thighs,
and the hat, earrings, toe caps, heels and whip are rigid on their bones. Body faces hidden under the
clothes are deleted, and lipstick and smoky eyes are painted into the skin texture.

Everything the game looks up by name stays where it was:

- `hand_r`
- `whip`, under the right hand, which the game uses to aim every weapon along +Z
- `whip_tip`, 0.12 further along

Don't model the whip's lashes. The game simulates them from `whip_tip`. `build_kandy.sh` saves
`kandy.blend` (textures packed) in the work dir, so you can open it and tweak it by hand.

`kandy_render.py` renders Cycles previews:

```bash
blender -b kandy.blend --python kandy_render.py -- /tmp/out
blender -b kandy.blend --python kandy_render.py -- /tmp/out Jog_Fwd_Loop:8 Sword_Attack:14
```

The first command renders the front, three-quarter, side and back views plus a face close-up. The second
renders poses from `hero-anims.glb`, applied the way the game applies them.

## Previews

- `render_views.py`: Cycles renders of any stage's `.blend`
  (`blender -b max_final.blend --python render_views.py -- /tmp/out_ views=front,q,side,back`).
- `compare.html`: side-by-side in three.js with an animation applied, one row per model:
  `npx vite`, then `/tools/heroes/blender/compare.html?models=/src/assets/models/max.glb,/other.glb&clip=Punch_Cross&t=0.35&views=front,q,side,back&zoom=head|chest|legs`.
