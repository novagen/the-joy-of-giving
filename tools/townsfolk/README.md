# Townsfolk, modelled in Blender

The people of Home Town (`src/npcs.js`) are modelled in headless Blender and painted by Gemini with
the boss pipeline in `tools/bosses/cloud` (same steps, see its README). They stand on Quaternius'
CC0 Superhero bodies and their 65-bone rig (`tools/heroes/vendor`), so the game drives them with the
heroes' clips (`Idle_Loop`, `Walk_Loop`, `Jog_Fwd_Loop`, `Idle_Talking_Loop`, `Hit_Chest`,
`Idle_FoldArms_Loop`). Costumes and props are part of the model.

| Type id (`src/npcs.js`) | Script | Who |
| --- | --- | --- |
| `lasse` | `lasse.py` | Fat Lasse, the pawnbroker: huge gut, stained vest and apron, gold chains, joggers, clogs, cigarette |
| `rolf` | `rolf.py` | Drunk Uncle Rolf: beer belly under an ugly Christmas jumper, cords, slippers, red nose, glögg bottle |
| `karen` | `karen.py` | Karen From Number 9: manager bob, huge sunglasses, pink puffer, leggings, fluffy boots, phone |
| `busker` | `busker.py` | Sad Busker: skinny metalhead, beanie, long hair, battle vest, ripped jeans, acoustic guitar |
| `pastor` | `pastor.py` | Pastor Ingvar: cassock, dog collar, upside-down cross, bald with a fringe, communion wine |
| `nisse` | `nisse.py` | Nisse the Flasher: stooped old man, trench coat, bare hairy shins, socks with suspenders, fedora |
| `elf` | `elf.py` | Mall Elf on a Smoke Break: elf tunic and hat, striped tights, curly shoes, pointy ears, cigarette |
| `lucia` | `lucia.py` | Drunk Lucia: white gown, red sash, candle crown, long blonde hair, glögg mug |
| `granny` | `granny.py` | Gun-Britt, 84: pink velour tracksuit, grey perm, big glasses, pearls, a box of wine |

`folk.py` has the shared clothes and body helpers (beer gut, slim, hunch, trousers, tops, skirts,
coat tails, shoes, hair caps and locks). Descriptions for Gemini are in `townsfolk.json`.

```bash
BLENDER=/path/to/blender GEMINI_API_KEY=... tools/townsfolk/build.sh rolf /tmp/town-rolf
STAGE=model ...      # stop after the Blender model and the untextured views (check view_*.png)
SKIP_GEMINI=1 ...    # reuse the paint-overs in the work dir
CHAR_CFG=tools/townsfolk/townsfolk.json python3 tools/bosses/cloud/gemini.py /tmp/town-rolf rolf back   # repaint one view
```

Each writes `src/assets/models/enemies/town_<id>.glb` (1024 webp texture, about 0.8 MB). Gemini
paints differently every run, so a rebuild gives a slightly different person.
Check them with `npx vite`, then `/tools/enemies/preview.html?npc&anim=walk`.
