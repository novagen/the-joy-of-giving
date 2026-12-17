# Hero forge

**Max is now modelled in Blender and textured by Gemini, see [`blender/README.md`](blender/README.md).**
The forge below builds Kandy (`src/assets/models/kandy.glb`); its old Max recipe still works
(`node tools/heroes/bake.cjs max` writes the unused `max-forge.glb`).

Builds the playable heroes from free CC0 assets by [Quaternius](https://quaternius.com):

- **Universal Base Characters** (Standard, free): the Superhero male/female bodies, Hair_Long, Hair_Beard, eyebrows. Files in `vendor/` (textures shrunk to 1K).
- **Universal Animation Library** (Standard, free): same 65-bone skeleton. A 14-clip subset is in
  `src/assets/models/hero-anims.glb` (idle, walk, jog, sprint, talk, dance, punches, sword attack, hit, death, roll, spell).

Both are CC0 (public domain), see the `LICENSE-*.txt` files in `vendor/`. No attribution is required, but we credit him anyway.

## How the costumes are made

Everything happens in `recipes.js`, using the helpers in `forge.js`, in the body's bind pose
(T-pose, metres, +Y up, facing +Z, the character's right side is -X):

- **Painted clothes**: `paintUV()` renders the body in UV space with a shader that chooses a colour from the
  3D position. Jeans, rips, corpse paint, tattoos, the corset and gloves are all just height/region rules.
- **Shells**: `shell()` copies body triangles in a region and pushes them out along the normal. They keep the
  body's skin weights, so the vest, jeans, boots, corset and fur trims animate for free.
- **Custom skinned meshes**: Kandy's skirt and fur hem (`skinned()`), weighted between pelvis and thighs.
- **Rigid props on bones**: Santa hats, boots (foot + toe cap so toes bend), skulls, chains, the whip handle.
  The whip's lashes are simulated at runtime in `src/heroes.js` from the `whip_tip` node.

## Preview and bake

```bash
npx vite                                       # then open:
# http://localhost:5173/tools/heroes/forge.html?hero=max&clip=Walk_Loop&t=0.3&views=front,side,back
#   hero=max|kandy, clip=<animation>|none, t=<seconds>, views=front,back,side,q,iso, zoom=head|chest|legs, hide=<mesh names>
node tools/heroes/bake.cjs                     # writes src/assets/models/kandy.glb
```

`bake.cjs` needs Playwright with Chromium (`npm i -g playwright && npx playwright install chromium`;
run it with `NODE_PATH=$(npm root -g)` if Playwright is installed globally). It compresses textures to WebP
and quantizes vertex data with glTF-Transform, so each hero is under 1 MB.
