# Max in Blender

Max Blasphemy (`src/assets/models/max.glb`) is modelled in headless Blender and textured by Gemini.
Kandy is still built in code by the forge one folder up.

## Pipeline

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

## Previews

- `render_views.py`: Cycles renders of any stage's `.blend`
  (`blender -b max_final.blend --python render_views.py -- /tmp/out_ views=front,q,side,back`).
- `compare.html`: side-by-side in three.js with an animation applied, one row per model:
  `npx vite`, then `/tools/heroes/blender/compare.html?models=/src/assets/models/max.glb,/other.glb&clip=Punch_Cross&t=0.35&views=front,q,side,back&zoom=head|chest|legs`.
