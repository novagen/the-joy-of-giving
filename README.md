# The Joy of Giving

A crude, juvenile, completely over-the-top Diablo-style action RPG for the browser, based on
Gingerdread's album *Vomiting glögg on mom's carpet* (featuring Kandy Pain). Adults only.

**Current state:** a walkable world, two heroes, ten weapons and monsters in every track zone.

## Play

```bash
npm install
npm run dev        # http://localhost:5173
```

- **Click** (or hold) to walk, **WASD / arrows** to move, **mouse wheel** to zoom
- **Right-drag** or **Q / E** rotates the camera. Walls and buildings in the way cut away or fade
- **Click a monster** to walk up and hit it (hold to keep hitting), **Space** swings at the nearest one, **C** swaps hero (Max Blasphemy / Kandy Pain), **M** lists the ways out of the current area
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

## The monsters

Every track zone has its own crowd plus a named champion; the two hubs are safe. Black Friday zombies and
a stripped Mall Santa in the mall, an undercooked turkey and THE BEAST in the kitchen, gingerbread ninjas and
the Muffin King in the bakery, leather-collared naughty elves and gimp goblins in Mrs Claus' dungeon,
ghosts under the floor, nana zombies and Old Man Jenkins in the retirement home, yetis, frost wolves and
Rudolph in the freezer house, and imps, demons and Satan Claus in the church.

Monsters hit back. The red orb is your health: it creeps back up when you stay out of trouble, and monsters
drop steaming mugs of glögg that heal. Die and mom finds you on the carpet. Cleared zones fill up again if
you come back after a while.

The models are free rigged and animated packs by [Quaternius](https://quaternius.com) (CC0, plus two free
packs under his asset license), recoloured and dressed up in code. See [tools/enemies/README.md](tools/enemies/README.md).

## The heroes

**Max Blasphemy** (lead growler: corpse paint, studded vest over a rooster tee, glögg belly, ripped jeans)
and **Kandy Pain** (Santa corset dress, thigh-high boots, a cat-o'-nine-tails). Both are rigged and animated:
idle, jog, talking, a dance if you leave them alone for 25 seconds, punch / whip attack on Space.

They are built from free CC0 assets by [Quaternius](https://quaternius.com) (Universal Base Characters and
Universal Animation Library), customized in code. See [tools/heroes/README.md](tools/heroes/README.md).

## Code map

- `src/main.js` renderer, camera, input, zone switching, HUD
- `src/heroes.js` loads the hero models and animations, animation state, Kandy's whip physics
- `src/enemies.js` loads, dresses and animates monsters, their AI and spawning; `src/enemyTypes.js` is the bestiary
- `src/weapons.js` the melee weapons; `src/loot.js` the glögg drop
- `src/engine/kit.js` `ZoneKit` builder: boxes, colliders, doors, rooms with cut-away walls, lights, snow, shared props
- `src/engine/nav.js` grid A* pathfinding and circle-vs-box collision
- `src/engine/textures.js` every world texture, drawn on canvases at runtime
- `src/world/zones/*.js` the areas. Add one by writing a zone and registering it in `src/world/index.js`

The world is low-poly geometry built in code. The heroes and monsters are Quaternius models customized by `tools/heroes` and `tools/enemies`.
