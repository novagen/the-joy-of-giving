# Dungeon maps

Every track zone is a Diablo-style dungeon drawn as an ASCII map. `build.py` draws them with a few
helpers (`mapkit.py`: rooms, corridors that carve doorways, furniture strings) and writes
`src/world/zones/maps.js`. Edit the drawing here, then run:

    python3 tools/maps/build.py

The legend (walls, doors 1-9, `@` start, `B` boss, `m` monster pack, `L` weapon, `t`/`T` torches) is in
`src/engine/dungeon.js`. Each zone in `src/world/zones/tracks.js` says which characters are walls
(shelves, pews, ovens...) and what the doors lead to; any other letter is a floor mark its build()
puts props on.

Each map is a real place first and a dungeon second: rooms that make sense for the building (a
kitchen, a pantry, a dining room; shops off a concourse) rather than abstract mazes. `room()`,
`h()`, `v()` and `cave()` take `wall=` (the wall character) and `floor=` (a room letter). The room
letters are written out as `<zone>Floors` and pick each room's floor and wall-light style in
tracks.js (`floors` and `torch.rooms`). `cave()` carves a lumpy chamber for natural caves.
