# The Joy of Giving

A crude, juvenile, completely over-the-top Diablo-style action RPG for the browser, based on
Gingerdread's album *Vomiting glögg on mom's carpet* (featuring Kandy Pain). Adults only.

**Play it:** https://stupid-game-9feff.web.app

**Current state:** two playable heroes, a small town hub with townsfolk and a pawn shop, eight track dungeons
plus two sub-levels, monsters and bosses in every dungeon, twelve weapons, loot, money, levelling, boss trophies
and a final boss.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
```

Pick a hero on the splash screen. Debug shortcuts in the URL:

- `?hero=kandy&zone=street` skips the splash and starts in a zone (`max` or `kandy`; any zone id from `src/world/zones`)
- `?fresh` ignores the saved game (weapons, bag, money, trophies, level) for this visit

## Controls

| Input | Does |
|---|---|
| Click / hold | Walk there |
| WASD / arrows | Move |
| Mouse wheel | Zoom |
| Right-drag or Q / E | Rotate the camera. A wall or building that hides your hero goes see-through |
| Click a monster | Walk up and hit it (hold to keep hitting) |
| Click a person | Walk up and talk. Fat Lasse opens his shop |
| Space | Swing at the nearest monster (and anyone standing next to it) |
| 1-9, Tab / Shift+Tab | Pick a weapon from the hotbar |
| F | Drink the best healing item for how hurt you are |
| I (Esc closes) | Inventory: equip, drag to reorder the belt, drop to the floor, use items |
| Esc | Close the shop |
| C | Swap hero (Max Blasphemy / Kandy Pain) |
| M | List the ways out of the current area |

Walk into a glowing doorway to go through it.

## The heroes

**Max Blasphemy** (lead growler: corpse paint, studded vest over a rooster tee, glögg belly, ripped jeans,
fights with his fists) and **Kandy Pain** (Santa corset dress, thigh-high boots, a cat-o'-nine-tails whip
with runtime rope physics). Both are rigged and animated: idle, jog, talking, a dance if you leave them
alone for 25 seconds, attacks for every weapon.

They are built from Quaternius' CC0 Universal Base Characters and Universal Animation Library, customized
in code by `tools/heroes`. See [tools/heroes/README.md](tools/heroes/README.md).

## The world

Hubs (no monsters): **Mom's living room** (THE carpet, THE stain, the giant rooster) and **Home Town**:
a small snowed-in town around a square with a giant tree, glögg stall, signpost and the Unholy Altar,
with paved footpaths up to every door and mom's house down the lane.

**Fat Lasse's Pawn & Glögg** is the old house in the north-west corner, behind the mall (follow the SHOP sign
from the alley by the North Pole Annex). Lasse stands behind the counter: click him to trade.

### Townsfolk

Six locals wander the town between their favourite spots, mutter at you when you walk past, and say something
new every time you click them: **Drunk Uncle Rolf** (can't walk straight), **Karen From Number 9**, the
**Sad Busker** by the tree, **Pastor Ingvar** of St. Headbang's, **Nisse the Flasher** and a **Mall Elf on a
Smoke Break**. Hit them and they complain and run off; nobody dies, they are not worth the XP. Hit Lasse and
his prices go up 10% per punch (an "assault surcharge", forgotten once you leave the shop).

They are the four survivor characters from Quaternius' Zombie Apocalypse Kit, recoloured and dressed in code
(`src/npcs.js`). A zone lists its people in its def (`npcs`, `npcSpots`).

Each album track is a Diablo-style dungeon (corridors, rooms, monster packs, the boss at the far end) drawn
as an ASCII map. Dungeons get an automap in the corner that fills in as you explore.

| Track | Area | Way in | Boss |
|---|---|---|---|
| 2 The Joy of Giving | MEGAMALL | Town, or the bakery's back door | Mall Santa, Back From Break |
| 3 Baste the Beast | Mom's Kitchen | Living room, or the cellar stairs | THE BEAST (Basted) |
| 4 Merry or Else | Gingerdread Bakery | Town, or the mall's service corridor | The Muffin King |
| 5 Mrs Claus - Queen of the Night | Mrs Claus' Dungeon | The little red door in town | Mrs Claus' Head Elf |
| 6 Jingle Bells, Death Awaits | Beneath the Fucking Floor | Living room hatch, kitchen cellar, tunnel from the crypt | Ghost of Christmas Yet To Come |
| 7 Wheels of Yule | Sunset Pines Retirement Home | Town | Old Man Jenkins |
| 8 Hoarfrost | The Neighbour's Freezer House | Town | (none, go down) |
| 8, below | The Deep Freeze (ice caves) | Stairs in the freezer house | Rudolph, the Red-Nosed Bastard |
| 9 Sleigh Bells of Slaughter | St. Headbang's Church | Town | (none, go down) |
| 9, below | The Crypt of St. Headbang's | Crypt stairs in the church, or the tunnel from beneath the floor | SATAN CLAUS |

Track 1 (intro) and 10 (credits) are not areas.

## Monsters, loot and levelling

Every dungeon has its own crowd: Black Friday shoppers, undercooked turkeys, gingerbread ninjas,
leather-collared naughty elves and gimps, ghosts, nana zombies, yetis and frost wolves, imps, demons and
cultists. Monsters spawn in packs with random size and tint, need line of sight to notice you, and hit back.
Cleared zones fill up again if you come back after 90 seconds or more.

- **Health:** the red orb. It creeps back up when you stay out of trouble. Die and mom finds you on the carpet.
- **Loot:** monsters drop glögg (drunk on the spot if you're hurt, otherwise bagged), healing food, zone-themed
  junk and now and then a weapon you don't have. Bosses always drop a pile.
- **Money:** most monsters drop a little pile of kronor (more for tougher ones, a lot for bosses), picked up by
  walking over it. Your wallet is next to the health orb.
- **Fat Lasse's shop:** buy healing items (glögg 15 kr up to a whole ham for 120 kr) and a couple of weapons
  you haven't found yet (a fresh pick each visit, no uniques). Sell him junk (1-14 kr each, "Sell all junk"
  does the lot), food (a third of his price) and weapons (a quarter of his price). Weapons you sell stay on
  his shelf and can be bought back. Your signature weapon is not for sale.
- **Weapons:** twelve melee weapons with rarities (common, magic, rare, unique). Max starts with his fists,
  Kandy with her whip. One more is lying in the living room, one in town and one in each track dungeon,
  and monsters can drop the ones you haven't found.
- **Levelling:** kills give XP (the monster's max health, doubled for bosses). Each level, up to 50, only
  raises max health (+12) for now and fully heals you.
- **Trophies and the final boss:** each of the eight bosses drops a unique trophy. With all eight, step on the
  Unholy Altar on the town square to summon **Krampus**. Kill him for the ending.

Progress is shared by both heroes and saved in `localStorage` (`joy.weapons.v1` for weapons, bag, money and trophies,
`joy.level.v1` for level and XP).

## Builds

- `npm run build` writes `dist/` with relative paths (any static host)
- `npm run build:single` writes `dist-single/index.html`, one self-contained file
- `npm run preview` serves the `dist/` build

## Deploy

GitHub Actions (`.github/workflows/firebase-hosting.yml`) builds and deploys to Firebase Hosting
(project `stupid-game-9feff`):

- Push to `main` deploys the live site: https://stupid-game-9feff.web.app
- Every PR from this repo gets a temporary preview URL (expires after 7 days), posted as a PR comment.

It needs the repo secret `FIREBASE_SERVICE_ACCOUNT`: the JSON key of a Google Cloud service account with the
**Firebase Hosting Admin** and **API Keys Viewer** roles. Manual deploy:
`npm run build && npx firebase-tools deploy --only hosting --project stupid-game-9feff`.

GitHub Pages is not used; the old Pages workflow was removed when the game moved to Firebase.

## Code map

- `src/main.js` renderer, camera, input, zone switching, HUD, combat, inventory, XP, loot and money drops, talking, the shop screen, altar and Krampus, automap
- `src/heroes.js` loads the hero models and animations, animation state, Kandy's whip physics
- `src/enemies.js` loads, dresses and animates monsters, their AI and spawning; `src/enemyTypes.js` is the bestiary
- `src/npcs.js` the townsfolk: looks, lines, wandering, talking, getting hit
- `src/weapons.js` the melee weapons (built in code); `src/loot.js` items, junk, healing, prices, coins, boss trophies and their drop models
- `src/engine/kit.js` `ZoneKit` builder: boxes, colliders, doors, rooms whose walls go see-through when they hide the hero, lights, snow, shared props
- `src/engine/dungeon.js` builds a dungeon zone from an ASCII map (legend in the file)
- `src/engine/nav.js` grid A* pathfinding and circle-vs-box collision
- `src/engine/textures.js` every world texture, drawn on canvases at runtime
- `src/world/zones/` the areas: `home.js`, `street.js` (the town), `shop.js` (Fat Lasse's), `tracks.js` (the dungeons), `maps.js` (generated)
- `src/world/index.js` the zone registry

Tools (not part of the game build):

- `tools/heroes` builds the hero models. See [its README](tools/heroes/README.md)
- `tools/enemies` downloads and bakes the monster and townsfolk models, plus preview pages. See [its README](tools/enemies/README.md)
- `tools/maps` draws the dungeon maps: edit `build.py`, run `python3 tools/maps/build.py` to regenerate `src/world/zones/maps.js`. See [its README](tools/maps/README.md)

## Asset licenses

- **World, weapons, props, textures, UI:** made in code for this project.
- **Heroes:** [Quaternius](https://quaternius.com) Universal Base Characters and Universal Animation Library, CC0.
  License files are in `tools/heroes/vendor/`.
- **Townsfolk:** [Quaternius](https://quaternius.com) Zombie Apocalypse Kit survivors (Lis, Matt, Sam, Shaun), CC0.
- **Monsters:** Quaternius packs. Ultimate Monsters, Zombie Apocalypse Kit, Ultimate Animated Animals and
  Universal Animation Library 2 are CC0. Characters: Fantasy Races and Bestiary: Dungeon Monsters (free Standard
  versions) are under the [Quaternius Asset License](https://quaternius.com/license.html), which allows use in
  games but not redistributing the raw files, so only the baked game models are committed. Per-model details in
  [tools/enemies/README.md](tools/enemies/README.md).

No attribution is required for any of them; we credit Quaternius anyway.
