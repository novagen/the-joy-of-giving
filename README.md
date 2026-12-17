# The Joy of Giving

A crude, juvenile, completely over-the-top Diablo-style action RPG for the browser, based on
Gingerdread's album *Vomiting glögg on mom's carpet* (featuring Kandy Pain). Adults only.

**Current state: v0.1, the base world.** No monsters, loot or combat yet. Just a world to walk around in.

## Play

```bash
npm install
npm run dev        # http://localhost:5173
```

- **Click** (or hold) to walk, **WASD / arrows** to move, **mouse wheel** to zoom
- **Right-drag** or **Q / E** rotates the camera. Walls and buildings in the way cut away or fade
- **C** swaps hero (The Singer / Kandy Pain), **M** lists the ways out of the current area
- Walk into a glowing doorway to go through it
- Debug: `?hero=kandy&zone=street` skips the splash and starts in a zone

## Builds

- `npm run build` writes `dist/` with relative paths (any static host)
- `npm run build:single` writes `dist-single/index.html`, one self-contained file

## Deploy

GitHub Actions (`.github/workflows/firebase-hosting.yml`) builds and deploys to Firebase Hosting
(project `stupid-game-9feff`):

- Push to `main` deploys the live site.
- Every PR gets a temporary preview URL (expires after 7 days), posted as a PR comment.

It needs the repo secret `FIREBASE_SERVICE_ACCOUNT`: the JSON key of a Google Cloud service account
with the **Firebase Hosting Admin** and **API Keys Viewer** roles. Manual deploy: `npm run build && npx firebase-tools deploy --only hosting`.

## The world

Hubs: **Mom's living room** (THE carpet, THE stain, the giant rooster) and **Home Town** outside: a small
snowed-in town around a square with a giant tree, glögg stall, signpost, and mom's house down the lane.
Every other area is a stub for one album track:

| Track | Area | Way in |
|---|---|---|
| 2 The Joy of Giving | MEGAMALL | Street |
| 3 Baste the Beast | Mom's kitchen | Living room |
| 4 Merry or Else | Gingerdread Bakery | Street, or the mall's service corridor |
| 5 Mrs Claus - Queen of the Night | Mrs Claus' dungeon | The little red door on the street |
| 6 Jingle Bells, Death Awaits | Beneath the floor | Living room hatch, kitchen cellar, church crypt |
| 7 Wheels of Yule | Sunset Pines retirement home | Street |
| 8 Hoarfrost | The frozen neighbour's house | Street |
| 9 Sleigh Bells of Slaughter | St. Headbang's church | Street, or the crypt tunnel |

Track 1 (intro) and 10 (credits) are not areas.

## Code map

- `src/main.js` renderer, camera, input, zone switching, HUD
- `src/engine/kit.js` `ZoneKit` builder: boxes, colliders, doors, rooms with cut-away walls, lights, snow, shared props
- `src/engine/nav.js` grid A* pathfinding and circle-vs-box collision
- `src/engine/textures.js` every texture, drawn on canvases at runtime (no image files)
- `src/heroes.js` the two placeholder heroes, built from boxes
- `src/world/zones/*.js` the areas. Add one by writing a zone and registering it in `src/world/index.js`

Everything is low-poly geometry built in code. CC0 model packs (Kenney, Quaternius) can be dropped in later.
