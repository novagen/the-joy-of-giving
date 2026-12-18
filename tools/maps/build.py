"""Draws every dungeon zone's ASCII map and writes src/world/zones/maps.js.
Legend: see src/engine/dungeon.js. Run: python3 tools/maps/build.py"""
import json, os
from mapkit import Map

MAPS = {}

# ---------- Track 2: the MEGAMALL. Entrance atrium, a concourse of shops you can walk into, the food court,
# the MEGAMART with its checkouts and aisles, and Santa's grotto at the far end ----------
# rooms: a = mall tiles, s = shop floors, f = food court, k = megamart, g = grotto carpet
m = Map(58, 32)
m.room(0, 9, 10, 21, floor='a')                                    # entrance atrium
m.room(10, 9, 46, 19, floor='a')                                   # the concourse
for x0, x1 in ((10, 18), (18, 26), (26, 34), (34, 46)):           # shop units north of the concourse
    m.room(x0, 0, x1, 9, floor='s')
m.room(10, 19, 26, 31, floor='f')                                  # food court
m.room(26, 19, 46, 31, floor='k')                                  # MEGAMART
m.room(46, 4, 57, 26, floor='g')                                   # Santa's grotto
for y in range(11, 18): m.put(10, y, '.')                           # atrium opens onto the concourse
# shop windows ("W") with a doorway each
for x0, x1, door in ((10, 18, 14), (18, 26, 22), (26, 34, 30), (34, 46, 37)):
    for x in range(x0 + 1, x1): m.put(x, 9, 'W')
    m.put(door - 1, 9, '...')
for x in range(11, 26): m.put(x, 19, '.')                           # food court is open to the concourse
for x in range(27, 46): m.put(x, 19, 'W')                          # megamart glass front ...
m.put(30, 19, '...').put(41, 19, '...')                            # ... with two entrances
for y in range(10, 19): m.put(46, y, '.')                           # concourse runs into the grotto
m.put(0, 15, '1').put(40, 0, '2')
m.put(4, 15, '@').put(2, 11, 'x').put(8, 11, 'x').put(2, 19, 'x').put(8, 19, 'x')
m.put(4, 13, 'b').put(4, 17, 'b')
# concourse: fountain, escalator, benches, planters
m.put(24, 14, 'F').put(36, 13, 'E').put(16, 12, 'b').put(16, 16, 'b').put(31, 12, 'b').put(31, 16, 'b')
m.put(20, 14, 'm').put(42, 15, 'm')
m.put(11, 10, 'T').put(28, 10, 't').put(45, 10, 'T').put(11, 18, 't')
# shopfront signs hang inside each shop's back wall ('h'), the stock on display
m.put(14, 1, 'h').put(22, 1, 'h').put(30, 1, 'h').put(40, 1, 'h')
m.put(12, 2, 'RR.RR/....../RR.RR').put(12, 7, 'R.R').put(15, 6, 'm')          # BOXING GLOVES: racks
m.put(20, 3, 'qq.qq/.....').put(19, 6, 'qq').put(24, 6, 'qq')                 # SOCKS: display tables
m.put(27, 3, 'kkkkk').put(28, 6, 'y').put(32, 6, 'y').put(30, 7, 'm')         # KNUCKLE SANDWICH CO: counter, tables
m.put(36, 5, 'kkkkkkkk').put(36, 2, 'j').put(44, 2, 'j').put(39, 7, 'm')      # RETURNS: the desk and piles of returns
m.put(17, 1, 'T').put(25, 1, 't').put(33, 1, 'T').put(35, 1, 't')
m.put(38, 1, 'pp').put(43, 1, 'pp').put(43, 3, 'm')                           # returned crap, on pallets
# food court: counters along the back wall, tables in rows
m.put(11, 30, 'kkkk.kkkk.kkkkk').put(13, 29, 'H').put(18, 29, 'H').put(23, 29, 'H')
for y in (22, 25):
    for x in (13, 17, 21): m.put(x, y, 'y')
m.put(17, 27, 'm').put(11, 21, 'T').put(25, 27, 't')
# MEGAMART: checkouts behind the glass, then straight aisles with a cross aisle
m.put(28, 21, 'kk.kk.kk..kk.kk.kk')
for x in range(29, 45, 3):
    for y in list(range(23, 26)) + list(range(27, 31)):
        m.set(x, y, '=')
m.put(28, 26, 'pp').put(40, 26, 'p').put(36, 29, 'm').put(31, 24, 'm').put(43, 28, 'm').put(45, 30, 'L')
m.put(27, 20, 'T').put(45, 22, 't').put(27, 30, 't')
# grotto: a serpentine queue in red rope, Santa's throne at the end
for i, y in enumerate((7, 9, 11, 13, 15)):
    m.put(49 if i % 2 else 47, y, '-------')
m.put(51, 21, 'B').put(51, 23, 'g').put(48, 23, 'x').put(55, 23, 'x').put(48, 18, 'r').put(55, 18, 'r')
m.put(52, 5, 'T').put(47, 25, 't').put(55, 17, 'm').put(48, 5, 't')
m.region(47, 5, 56, 16, 'a')                                       # the queue stands on mall tiles
MAPS['mall'] = m

# ---------- Track 3: mom's kitchen. The kitchen, pantry, larder, dining room with the julbord, the laundry,
# and the oven, which is much bigger on the inside ----------
# rooms: k = kitchen checker, w = pantry boards, c = larder stone, p = dining parquet, l = laundry lino, h = inside the oven
m = Map(36, 33)
m.room(0, 0, 12, 9, floor='k')                                     # the kitchen
m.room(12, 0, 18, 5, wall='%', floor='w')                          # pantry
m.room(18, 0, 27, 5, floor='c')                                    # larder
m.room(12, 5, 28, 15, wall='%', floor='p')                         # dining room
m.room(0, 9, 12, 19, floor='l')                                    # laundry
m.room(6, 20, 34, 32, wall='X', floor='h')                         # inside the oven
m.put(12, 2, '.').put(12, 3, '.')                                  # kitchen -> pantry
m.put(18, 3, '.')                                                  # pantry -> larder
m.put(12, 7, '.').put(12, 8, '.')                                  # kitchen -> dining room
m.put(22, 5, '..')                                                 # larder -> dining room
m.put(3, 9, '..')                                                  # kitchen -> laundry
m.v(19, 15, 20, wide=2, floor='h', wall='X')                       # through the oven door
m.put(6, 0, '1').put(0, 15, '2')
# kitchen: counters round the walls, an island, the stove, the fridge, grandma
m.put(1, 1, 'cccc').put(8, 1, 'cccc').put(1, 2, 'c/c/c/c/c').put(5, 4, 'ccc/ccc')
m.put(6, 2, '@').put(3, 1, 's').put(10, 1, 'S').put(11, 3, 'F').put(9, 7, 'G').put(2, 8, 'm').put(10, 5, 'm')
m.put(5, 1, 'T').put(11, 8, 't')
# pantry: shelves along the walls (jam, herring, things best left unnamed)
m.put(13, 1, '=====').put(17, 2, '=').put(13, 3, '=').put(14, 4, 'm').put(16, 4, 't')
# larder: hams on hooks
m.put(19, 1, '.h.h.h.h/......../.h.h.h.h').put(25, 4, 'm').put(26, 1, 't')
# dining room: the julbord, chairs either side, the tree, the sideboard
m.put(15, 10, 'JJJJJJJJJJ').put(14, 9, 'y').put(26, 7, 'x').put(13, 6, 'dd').put(18, 7, 'm').put(24, 13, 'm')
m.put(16, 6, 'T').put(27, 12, 't').put(13, 14, 't')
# laundry: machines along the wall, drying racks with laundry nobody wanted to touch
m.put(1, 11, 'M/M/M').put(5, 12, 'D').put(8, 12, 'D').put(5, 16, 'D').put(9, 17, 'L').put(7, 14, 'm').put(1, 18, 'T')
# inside the oven: baking trays of roasting things, glowing elements, the altar of THE HAM
m.put(9, 23, 'rrrr').put(9, 28, 'rrrr').put(27, 23, 'rrrr').put(27, 28, 'rrrr')
m.put(17, 30, 'aaaaaa').put(19, 27, 'B').put(10, 25, 'm').put(29, 26, 'm').put(14, 30, 'm').put(25, 22, 'm')
m.put(7, 21, 'T').put(33, 21, 'T').put(7, 31, 't').put(33, 31, 't').put(19, 17, 'O')
MAPS['kitchen'] = m

# ---------- Track 4: Gingerdread Bakery. Shop, bakehouse, storeroom, proofing rooms, the Muffin King ----------
m = Map(52, 28)
# rooms: a = shop tiles, b = bakehouse tiles, c = storeroom concrete, d = proofing room boards, default = the hall
m.room(0, 0, 12, 10, floor='a')             # shop
m.room(12, 0, 36, 12, floor='b')            # bakehouse
m.room(12, 14, 28, 27, floor='c')           # storeroom
m.room(28, 14, 40, 27, floor='d')           # proofing rooms
m.room(36, 0, 51, 13)                       # the Muffin King's hall
m.put(12, 4, '.').put(12, 5, '.')
m.v(16, 12, 14)
m.h(20, 40, 44).v(44, 13, 20)
m.put(0, 5, '1').put(24, 0, '2')
m.put(4, 5, '@').put(3, 2, 'kk.kk').put(3, 8, 'kk.kk').put(9, 2, 's')
for x in range(14, 35, 4): m.put(x, 1, 'oo')                            # ovens along the back wall
m.put(14, 4, '__________..________').put(14, 8, '____..______________')  # conveyor lines
m.put(15, 6, 'm').put(31, 10, 'm').put(13, 11, 'T').put(35, 3, 't')
# the storeroom: pallet racking in rows, sacks of flour stacked in the aisles
for y in (17, 21, 25):
    m.put(14, y, '======.======')
m.put(14, 15, 'ff').put(25, 15, 'fff').put(17, 19, 'f').put(23, 23, 'ff').put(13, 23, 'f')
m.put(15, 19, 'm').put(22, 23, 'm').put(14, 26, 'L').put(27, 15, 't').put(20, 18, 't')
# proofing cells: a corridor with little rooms either side
for cx in (28, 32, 36):
    m.walls(cx, 14, cx + 4, 19).put(cx + 2, 19, '.')
    m.walls(cx, 21, cx + 4, 27).put(cx + 2, 21, '.')
m.put(28, 20, '.').put(40, 20, '.')
m.put(30, 16, 'm').put(38, 24, 'm').put(34, 25, 'D').put(30, 24, 'D').put(38, 16, 'D').put(34, 16, 't')
m.put(44, 4, 'B').put(44, 2, 'g').put(39, 2, 'o').put(49, 2, 'o').put(40, 9, 'm').put(48, 10, 'T').put(38, 11, 'T')
m.put(41, 6, 'c').put(47, 6, 'c')
MAPS['bakery'] = m

# ---------- Track 5: Mrs Claus' dungeon. Stairs, guard room, cell block, punishment hall, throne room ----------
m = Map(50, 30)
m.room(0, 0, 8, 8)                          # foot of the stairs
m.room(8, 0, 20, 10)                        # guard room
m.room(20, 0, 34, 12)                       # cell block
m.room(0, 12, 20, 22)                       # punishment hall (the naughty bench)
m.room(20, 16, 34, 29)                      # whip gallery
m.room(34, 6, 49, 22)                       # the throne room
m.put(8, 4, '.').put(20, 5, '.').put(20, 6, '.')
m.v(4, 8, 12)
m.v(14, 10, 12)
m.v(27, 12, 16)
m.put(20, 19, '.').put(34, 24, ' ').put(34, 20, '.')
m.put(0, 4, '1').put(4, 4, '@')
m.put(11, 3, 't').put(17, 3, 'm').put(10, 8, 'k').put(17, 8, 'k').put(12, 1, 'T')
# cells: bars '|' across the cell fronts
for x in (21, 25, 29):
    m.put(x, 1, '...#/...#/|.|#')
    m.put(x, 9, '|.|#/...#/...#')
m.put(33, 1, '#/#/#').put(33, 9, '#/#/#')
for x in (21, 25, 29): m.put(x, 3, '###').put(x, 9, '###')
m.put(22, 3, '|').put(26, 3, '|').put(30, 3, '|').put(22, 9, '|').put(26, 9, '|').put(30, 9, '|')
m.put(22, 2, 'p').put(26, 1, 'p').put(30, 2, 'p').put(26, 10, 'p').put(22, 11, 'p').put(32, 5, 'm').put(28, 6, 'm').put(23, 6, 'T')
m.put(10, 16, 'n').put(4, 18, 'n').put(16, 19, 'm').put(6, 15, 'm').put(2, 13, 'T').put(18, 21, 't').put(12, 13, 'w')
m.put(3, 20, 'L')
for y in (18, 21, 24, 27):
    m.put(22, y, '|.|.|') if y % 2 == 0 else m.put(28, y, '|.|.|')
m.put(25, 19, 'm').put(30, 26, 'm').put(21, 28, 't').put(33, 17, 'T')
m.put(41, 10, 'B').put(41, 8, 'Q').put(36, 9, 'P').put(46, 9, 'P').put(36, 18, 'P').put(46, 18, 'P')
m.put(38, 15, 'm').put(45, 15, 'S').put(35, 7, 'T').put(47, 7, 'T').put(41, 21, 't')
MAPS['dungeon'] = m

# ---------- Track 6: beneath the floor. Tunnels between a root cellar, the boiler, the sleigh and the ritual ----------
m = Map(50, 28)
# rooms: e = root cellar earth, c = boiler room concrete, k = coal dust, default = old flagstones
m.room(0, 0, 6, 6)                          # under the hatch
m.room(14, 0, 26, 8, floor='e')             # root cellar
m.room(30, 2, 42, 10, floor='c')            # boiler room
m.room(0, 12, 10, 20, floor='k')            # coal room
m.room(16, 14, 30, 24)                      # sleigh chamber
m.room(36, 14, 49, 27)                      # the candle circle
m.put(3, 0, '1').put(3, 2, '@').put(0, 18, '2')
m.v(3, 6, 9).h(9, 3, 9).v(9, 4, 9).h(4, 9, 14)            # winding tunnel to the root cellar
m.h(4, 26, 30)                                              # root cellar -> boiler
m.v(20, 8, 11).h(11, 5, 20).put(5, 12, '.')                # root cellar -> coal room (via a crawl)
m.v(5, 20, 25).h(25, 5, 16).v(16, 24, 25).put(16, 24, '.')   # coal room -> sleigh chamber (long way)
m.v(36, 10, 12).h(12, 33, 36).v(33, 12, 14).put(33, 14, ' ')
m.h(12, 33, 34)
m.v(34, 12, 19).h(19, 30, 34)                               # boiler -> sleigh chamber
m.h(21, 30, 36)                                             # sleigh -> candle circle
m.v(46, 10, 14).h(10, 42, 46)                               # boiler -> candle circle (back way)
m.put(10, 26, '3')                                          # the tunnel to the crypt
m.put(16, 2, 'r.r.r.r.r/........./r.r.r.r.r').put(22, 6, 'm').put(15, 7, 't')
m.put(34, 5, 'O').put(38, 8, 'm').put(31, 3, 'T')
m.put(3, 14, 'm').put(7, 17, 'k').put(2, 19, 't')
m.put(22, 19, 'S').put(26, 19, 'R').put(19, 22, 'm').put(28, 16, 'L').put(17, 15, 'T')
m.put(42, 20, 'B').put(40, 23, 'm').put(47, 16, 'm').put(37, 15, 'T').put(48, 26, 't')
m.put(14, 25, 't')
MAPS['basement'] = m

# ---------- Track 7: Sunset Pines. Lobby, residents' corridor, day room, dining hall, bingo hall, Jenkins' garage ----------
m = Map(54, 30)
# rooms: a = lobby lino, c = corridor carpet, r = residents' rooms, d = day room carpet, w = dining boards,
#        b = bingo hall, g = garage concrete (brick walls 'Z')
m.room(0, 0, 10, 10, floor='a')             # lobby
m.room(10, 3, 40, 7, floor='c')             # residents' corridor
for x in range(10, 40, 5):
    m.room(x, 0, x + 5, 3, floor='r').put(x + 2, 3, '.')   # rooms north
    m.room(x, 7, x + 5, 10, floor='r').put(x + 3, 7, '.')  # rooms south
m.room(40, 0, 53, 12, floor='d')            # day room (TV)
m.room(0, 14, 24, 29, floor='w')            # dining hall
m.room(24, 14, 38, 29, floor='b')           # bingo hall
m.room(38, 16, 53, 29, wall='Z', floor='g') # Jenkins' garage
m.put(10, 4, '.').put(10, 5, '.').put(40, 5, '.')
m.v(4, 10, 14)
m.v(46, 12, 16)
m.put(24, 20, '.').put(24, 21, '.').put(38, 26, '.')
m.put(0, 5, '1').put(4, 5, '@').put(2, 2, 'k').put(8, 2, 'k').put(5, 8, 's')
for x in range(10, 40, 5):
    m.put(x + 2, 1, 'b').put(x + 2, 9, 'b')
m.put(12, 1, ' ').put(27, 1, 'm').put(17, 9, 'm').put(32, 9, 'm').put(20, 4, 'T').put(35, 4, 'T')
m.put(46, 2, 'V').put(43, 5, 'a.a.a.a').put(49, 9, 'm').put(51, 1, 't').put(41, 10, 'N')
for y in (17, 21, 25):
    for x in (3, 9, 15):
        m.put(x, y, 'kkkk')
m.put(12, 23, 'm').put(4, 27, 'm').put(20, 16, 'L').put(1, 15, 'T')
m.put(26, 16, '.kk.kk.kk.kk./............./.kk.kk.kk.kk.').put(30, 25, 'C').put(28, 21, 'm').put(35, 27, 'T')
m.put(45, 23, 'B').put(45, 19, 'W').put(40, 18, 'm').put(51, 27, 'm').put(50, 17, 'T').put(39, 28, 't')
m.put(42, 21, 'X').put(48, 25, 'X')
MAPS['retirement'] = m

# ---------- Track 8 upstairs: the neighbour's freezer house ----------
# an ordinary house that froze from the inside: wallpaper and floorboards under the frost ('%' walls),
# and the back yard walled in by snowed-over hedges ('H').
# rooms: w = hall boards, r = living room carpet, k = kitchen lino, g = snow in the yard
m = Map(40, 22)
m.room(0, 0, 10, 10, wall='%', floor='w')   # hallway
m.room(10, 0, 24, 10, wall='%', floor='r')  # living room (Frosty)
m.room(24, 0, 39, 12, wall='%', floor='k')  # kitchen with the chest freezers
m.room(6, 12, 26, 21, wall='H', floor='g')  # the back yard, snowed in
m.put(10, 4, '.').put(10, 5, '.').put(24, 6, '.').put(24, 7, '.')
m.v(8, 10, 13, floor='g', wall='%').v(30, 12, 15, floor='g', wall='H').h(15, 26, 30, floor='g', wall='H')
m.put(0, 5, '1').put(4, 5, '@').put(3, 2, 'c').put(7, 8, 'c')
m.put(17, 5, 'F').put(13, 2, 'y').put(21, 8, 'y').put(17, 8, 'm').put(12, 8, 'o').put(19, 1, 'v')
m.put(27, 3, 'zzzz.zzzz').put(27, 9, 'zzzz.zzzz').put(36, 6, '3').put(33, 6, 'm').put(29, 1, 't').put(38, 10, 'T')
m.put(10, 15, 'm').put(20, 18, 'm').put(14, 19, 'L').put(16, 16, 'S').put(7, 13, 'T')
m.put(36, 6, '.').put(39, 6, '3')
MAPS['hoarfrost'] = m

# ---------- Track 8 downstairs: the deep freeze. Ice caves under the house, Rudolph at the bottom ----------
# Real caves: lumpy round chambers joined by crooked tunnels, not rooms.
m = Map(52, 32)
m.cave(4, 5, 3, 3, seed=1)                  # bottom of the stairs
m.cave(16, 8, 7, 4, seed=2)                 # the first cave
m.cave(35, 6, 9, 4, seed=3)                 # frozen lake
m.cave(10, 23, 8, 6, seed=4)                # the herd's pen
m.cave(29, 20, 6, 5, seed=5)                # wolf den
m.cave(43, 22, 6, 7, seed=6)                # Rudolph's stable
m.h(5, 4, 10).v(10, 5, 8)                   # stairs -> first cave
m.h(7, 22, 27).v(27, 6, 7)                  # first cave -> lake
m.v(14, 11, 18).h(18, 12, 14)               # first cave -> pen
m.h(22, 17, 23)                             # pen -> wolf den
m.v(32, 9, 15).h(15, 30, 32)                # lake -> wolf den
m.h(20, 34, 38)                             # wolf den -> stable
m.v(44, 9, 15, wide=2)                      # lake -> stable (the back way)
m.put(0, 5, '1').put(3, 5, '@')
m.put(13, 6, 'i').put(19, 9, 'ii').put(16, 11, 'i').put(15, 8, 'm').put(10, 9, 'T').put(21, 5, 't')
m.put(30, 5, '~~~~~~~~~/~~~~~~~~~~/~~~~~~~~~').put(36, 9, 'm').put(40, 3, 't').put(28, 7, 'T')
m.put(5, 21, 'i...i...i/i...i...i').put(5, 26, 'i...i...i').put(12, 21, 'm').put(7, 25, 'm').put(15, 27, 'L').put(3, 23, 'T')
m.put(26, 18, 'ii').put(32, 22, 'i').put(29, 20, 'm').put(25, 22, 't')
m.put(43, 22, 'B').put(43, 26, 'N').put(40, 17, 'm').put(46, 27, 'm').put(47, 18, 'T').put(38, 26, 't')
MAPS['freezer'] = m

# ---------- Track 9 upstairs: St. Headbang's. Narthex, nave with pews, side chapels, sacristy, bell tower ----------
m = Map(46, 30)
# rooms: default = flagstones, c = chancel marble, w = sacristy boards
m.room(0, 0, 10, 10)                        # narthex
m.room(10, 0, 36, 18)                       # the nave
m.room(36, 0, 45, 9, floor='c')             # Lady chapel
m.room(36, 9, 45, 18, floor='w')            # sacristy
m.room(10, 18, 24, 29, floor='c')           # side chapel of St. Riff
m.room(24, 18, 36, 29)                      # bell tower base (crypt stairs)
m.region(19, 1, 27, 3, 'c')                 # the chancel round the altar
m.put(10, 4, '.').put(10, 5, '.').put(36, 4, '.').put(36, 14, '.')
m.v(40, 8, 10).put(40, 8, '.').put(40, 9, '.').put(40, 10, '.')
m.put(17, 18, '.').put(30, 18, '.').put(24, 24, '.')
m.put(0, 5, '1').put(4, 5, '@').put(3, 2, 's').put(7, 2, 's').put(2, 8, 'x')
for y in range(5, 16, 2):
    m.put(13, y, '-----.-----').put(26, y, '-----').put(32, y, '---')
m.put(23, 2, 'A').put(16, 2, 'c').put(30, 2, 'c').put(16, 16, 'c').put(30, 16, 'c').put(20, 1, 'X')
m.put(24, 4, 'm').put(14, 10, 'm').put(32, 17, 'm').put(11, 1, 'T').put(35, 1, 'T')
m.put(40, 2, 'v').put(43, 6, 'm').put(44, 1, 't')
m.put(38, 11, 'kk.kk').put(41, 16, 'm').put(44, 17, 'L')
m.put(14, 21, 'ss.ss/.....').put(13, 26, 'm').put(22, 27, 't').put(11, 19, 'T')
m.put(30, 29, '2').put(27, 22, 'm').put(34, 19, 'T')
MAPS['church'] = m

# ---------- Track 9 downstairs: the crypt. Ossuary galleries, tombs, and the hell mouth ----------
m = Map(54, 30)
m.room(0, 0, 8, 8)                          # foot of the crypt stairs
m.room(8, 2, 34, 8)                         # ossuary gallery (bone niches)
m.room(0, 12, 14, 24)                       # tomb hall
m.room(14, 12, 28, 29)                      # the drowned chapel
m.room(34, 0, 53, 10)                       # catacomb maze
m.room(30, 12, 53, 29)                      # the hell mouth
m.put(0, 4, '1').put(4, 4, '@')
m.put(8, 4, '.').put(8, 5, '.')
m.v(4, 8, 12)
m.put(14, 18, '.').put(14, 19, '.')
m.put(34, 5, '.')
m.v(21, 8, 12)
m.h(26, 28, 30).put(30, 26, '.')
m.v(44, 10, 12)
m.put(25, 29, '3')
for x in range(10, 33, 3): m.put(x, 3, 'n').put(x, 7, 'n')
m.put(14, 5, 'm').put(28, 5, 'm').put(9, 3, 'T').put(31, 7, 't')
for y in (14, 17, 20):
    m.put(3, y, 'ss..ss..ss')
m.put(7, 22, 'm').put(2, 23, 'L').put(1, 13, 'T')
m.put(16, 14, '~~~~~.~~~~~/~~~~~.~~~~~/~~~~~.~~~~~').put(21, 21, 'm').put(18, 25, 'S').put(26, 27, 't').put(27, 13, 'T')
m.put(35, 1, '.#.#####.#.#####./'
              '.#.....#.#.....#./'
              '.###.#.#.###.#.#./'
              '.....#.......#.../'
              '##.#######.#####./'
              '.......#.........')
m.put(36, 7, 'm').put(48, 4, 'm').put(52, 1, 't')
m.put(41, 22, 'B').put(41, 15, 'P').put(33, 20, 'm').put(49, 26, 'm').put(36, 27, 'm').put(31, 13, 'T').put(51, 13, 'T')
m.put(37, 18, 'c').put(45, 18, 'c').put(37, 26, 'c').put(45, 26, 'c')
MAPS['crypt'] = m

# which characters are walls in each zone (the same as the zone's `walls` table in tracks.js)
WALLS = {'mall': '#=-kpW', 'kitchen': '#%=cJMXra', 'bakery': '#ofk_c=', 'dungeon': '#|k', 'basement': '#r', 'retirement': '#kZ',
         'hoarfrost': '%Hcz', 'freezer': '#i', 'church': '#-c', 'crypt': '#sc'}

if __name__ == '__main__':
    out = ['// Generated by tools/maps/build.py: edit the drawing there, then run it again.',
           '// Legend in src/engine/dungeon.js.', '']
    for k, mp in MAPS.items():
        mp.seal()
        mp.hang_lights(WALLS[k])
        out.append(f'export const {k} = `\n{mp.text()}\n`;\n')
        if any(c != '.' for row in mp.f for c in row):
            out.append(f'export const {k}Floors = `\n{mp.floors()}\n`;\n')
    path = os.path.join(os.path.dirname(__file__), '../../src/world/zones/maps.js')
    open(path, 'w').write('\n'.join(out))
