"""Draws every dungeon zone's ASCII map and writes src/world/zones/maps.js.
Legend: see src/engine/dungeon.js. Run: python3 tools/maps/build.py"""
import json, os
from mapkit import Map

MAPS = {}

# ---------- Track 2: the MEGAMALL. Concourse, a shelf maze of a megastore, stockroom, Santa's grotto ----------
m = Map(52, 28)
m.room(0, 0, 10, 10)                       # atrium
m.room(10, 0, 30, 8)                       # concourse
m.room(30, 0, 44, 8)                       # stockroom
m.room(12, 9, 40, 26)                      # MEGAMART floor
m.room(40, 9, 51, 27)                      # Santa's grotto
m.v(10, 4, 5).put(10, 4, '.').put(10, 5, '.')            # atrium -> concourse
m.v(20, 7, 10, wide=2)                                     # concourse -> megamart
m.put(30, 4, '..')                                         # concourse -> stockroom
m.put(40, 11, '.')                                         # megamart -> grotto queue
m.v(5, 10, 20).h(20, 5, 12)                                # atrium -> south corridor -> megamart
m.put(0, 5, '1').put(36, 0, '2')
m.put(4, 5, '@').put(2, 2, 'x').put(8, 2, 'x').put(3, 8, 'b').put(7, 8, 'b')
m.put(13, 1, 'h').put(18, 1, 'h').put(23, 1, 'h').put(28, 1, 'h')   # shopfronts on the north wall
m.put(15, 5, 'kk').put(25, 5, 'kk').put(20, 3, 'm')
m.put(11, 1, 'T').put(26, 7, 'T')
# stockroom: pallets and boxes
m.put(32, 2, 'pp.pp.pp/........../pp.pp.pp').put(34, 6, 'm')
m.put(41, 1, 'T')
# megamart: checkouts, two blocks of aisles, a cross aisle with toppled stuff
m.put(13, 11, 'kk.kk.kk...kk.kk.kk.kk.kk')
for x in range(15, 39, 3):
    for y in range(13, 18): m.set(x, y, '=')
    for y in range(20, 25): m.set(x + 1 if x < 37 else x, y, '=')
m.put(15, 13, '====').put(24, 17, '====').put(30, 13, '====').put(19, 20, '====').put(34, 20, '====')
m.put(21, 19, 'pp').put(33, 19, 'p').put(28, 24, '=')
m.put(17, 15, 'm').put(26, 22, 'm').put(32, 15, 'm').put(38, 22, 'm').put(14, 25, 'L')
m.put(13, 18, 'T').put(39, 12, 't').put(13, 25, 't')
# grotto: a serpentine queue in red rope, Santa's throne at the end
for i, y in enumerate((12, 14, 16, 18)):
    m.put(43 if i % 2 else 41, y, '--------')
m.put(46, 23, 'B').put(46, 25, 'g').put(42, 25, 'x').put(50, 25, 'x').put(44, 20, 'r').put(48, 20, 'r')
m.put(48, 10, 'T').put(41, 26, 't').put(50, 21, 'm')
MAPS['mall'] = m

# ---------- Track 3: mom's kitchen, the pantry, the larder, the scullery and the Hell Oven ----------
m = Map(42, 30)
m.room(0, 0, 14, 10)                        # the kitchen
m.room(14, 0, 30, 12)                       # pantry (shelf maze)
m.room(30, 0, 41, 12)                       # larder: hams on hooks
m.room(0, 14, 18, 26)                       # scullery (cellar stairs)
m.room(22, 16, 41, 29)                      # the Hell Oven
m.put(14, 4, '.').put(14, 5, '.')
m.v(6, 10, 14)
m.put(30, 9, '.').put(30, 10, '.')
m.v(36, 12, 16)
m.put(7, 0, '1').put(0, 20, '2')
m.put(7, 3, '@').put(3, 2, 'c').put(4, 2, 'c').put(5, 2, 'c').put(9, 2, 'cccc')   # counters along the back
m.put(4, 6, 'cc').put(9, 6, 'cc').put(4, 7, 'cc').put(9, 7, 'cc')                     # islands
m.put(2, 8, 'G').put(12, 8, 's')
for x in range(16, 29, 2):
    for y in range(2, 11):
        if not (y == 6 and x % 4 == 0) and not (y == 3 and x % 4 == 2): m.set(x, y, '=')
m.put(17, 6, 'm').put(25, 9, 'm').put(16, 1, 'T')
m.put(32, 2, '.h.h.h.h/........./.h.h.h.h/........./.h.h.h.h').put(36, 7, 'm').put(40, 11, 't')
m.put(2, 16, 'cccc..cccc').put(2, 22, 'cccc..cccc').put(9, 19, 'm').put(15, 24, 'L').put(1, 15, 'T')
m.put(31, 18, 'o').put(31, 23, 'B').put(31, 26, 'a').put(24, 18, 'm').put(38, 25, 'm')
m.put(25, 17, 'T').put(37, 17, 'T').put(23, 28, 't')
for x, y in ((26, 21), (36, 21), (26, 26), (36, 26)): m.put(x, y, '#')
MAPS['kitchen'] = m

# ---------- Track 4: Gingerdread Bakery. Shop, production floor, flour store, proofing cells, the Muffin King ----------
m = Map(52, 28)
m.room(0, 0, 12, 10)                        # shop
m.room(12, 0, 36, 12)                       # production floor
m.room(12, 14, 28, 27)                      # flour store (sack maze)
m.room(28, 14, 40, 27)                      # proofing cells
m.room(36, 0, 51, 13)                       # the Muffin King's hall
m.put(12, 4, '.').put(12, 5, '.')
m.v(16, 12, 14)
m.h(20, 40, 44).v(44, 13, 20)
m.put(0, 5, '1').put(24, 0, '2')
m.put(4, 5, '@').put(3, 2, 'kk.kk').put(3, 8, 'kk.kk').put(9, 2, 's')
for x in range(14, 35, 4): m.put(x, 1, 'oo')                            # ovens along the back wall
m.put(14, 4, '__________..________').put(14, 8, '____..______________')  # conveyor lines
m.put(15, 6, 'm').put(31, 10, 'm').put(13, 11, 'T').put(35, 3, 't')
m.put(14, 16, 'ff.fff.ff.ff/'
              'f...f....f.../'
              'f.f.f.ff.f.ff/'
              '..f...f..f.../'
              'fff.f.f.fff.f/'
              '....f.f...f../'
              '.ff.f.fff.f.f/'
              '..f.....f...f/'
              'f.fff.f.f.f.f/'
              '..........f..')
m.put(15, 19, 'm').put(22, 23, 'm').put(14, 26, 'L').put(27, 15, 't')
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
m.room(0, 0, 6, 6)                          # under the hatch
m.room(14, 0, 26, 8)                        # root cellar
m.room(30, 2, 42, 10)                       # boiler room
m.room(0, 12, 10, 20)                       # coal room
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
m.room(0, 0, 10, 10)                        # lobby
m.room(10, 3, 40, 7)                        # residents' corridor
for x in range(10, 40, 5):
    m.room(x, 0, x + 5, 3).put(x + 2, 3, '.')   # rooms north
    m.room(x, 7, x + 5, 10).put(x + 3, 7, '.')  # rooms south
m.room(40, 0, 53, 12)                       # day room (TV)
m.room(0, 14, 24, 29)                       # dining hall
m.room(24, 14, 38, 29)                      # bingo hall
m.room(38, 16, 53, 29)                      # Jenkins' garage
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
m = Map(40, 22)
m.room(0, 0, 10, 10)                        # hallway
m.room(10, 0, 24, 10)                       # living room (Frosty)
m.room(24, 0, 39, 12)                       # kitchen with the chest freezers
m.room(6, 12, 26, 21)                       # the garden room, snowed in
m.put(10, 4, '.').put(10, 5, '.').put(24, 6, '.').put(24, 7, '.')
m.v(8, 10, 13).v(30, 12, 15).h(15, 26, 30)
m.put(0, 5, '1').put(4, 5, '@').put(3, 2, 'c').put(7, 8, 'c')
m.put(17, 5, 'F').put(13, 2, 'y').put(21, 8, 'y').put(17, 8, 'm')
m.put(27, 3, 'zzzz.zzzz').put(27, 9, 'zzzz.zzzz').put(36, 6, '3').put(33, 6, 'm').put(29, 1, 't').put(38, 10, 'T')
m.put(10, 15, 'm').put(20, 18, 'm').put(14, 19, 'L').put(16, 16, 'S').put(7, 13, 'T')
m.put(36, 6, '.').put(39, 6, '3')
MAPS['hoarfrost'] = m

# ---------- Track 8 downstairs: the deep freeze. Ice caves under the house, Rudolph at the bottom ----------
m = Map(50, 30)
m.room(0, 0, 8, 7)                          # bottom of the stairs
m.room(8, 3, 22, 13)                        # the first cave
m.room(26, 0, 40, 9)                        # frozen lake
m.room(0, 16, 18, 29)                       # the herd's pen
m.room(22, 14, 36, 24)                      # wolf den
m.room(36, 13, 49, 29)                      # Rudolph's stable
m.put(0, 3, '1').put(3, 3, '@')
m.v(4, 7, 9).h(9, 4, 8).put(8, 9, '.')
m.h(6, 22, 26).put(22, 6, '.')
m.v(14, 13, 16)
m.v(33, 9, 14)
m.h(19, 18, 22)
m.put(36, 20, '.').put(36, 21, '.')
m.v(44, 9, 13).h(9, 40, 44).put(40, 5, '.').v(41, 5, 9)
m.put(10, 5, 'ii../i..i/....').put(18, 10, 'ii/i').put(15, 8, 'm').put(9, 11, 'T')
m.put(28, 3, '~~~~~~~~~/~~~~~~~~~/~~~~~~~~~').put(32, 7, 'm').put(38, 1, 't')
m.put(3, 19, 'i..i..i/i..i..i').put(3, 24, 'i..i..i/i..i..i').put(12, 21, 'm').put(6, 27, 'm').put(15, 27, 'L').put(1, 17, 'T')
m.put(25, 17, 'ii').put(32, 21, 'ii').put(28, 19, 'm').put(23, 23, 't')
m.put(43, 22, 'B').put(43, 26, 'N').put(39, 16, 'm').put(47, 27, 'm').put(48, 14, 'T').put(37, 28, 't')
MAPS['freezer'] = m

# ---------- Track 9 upstairs: St. Headbang's. Narthex, nave with pews, side chapels, sacristy, bell tower ----------
m = Map(46, 30)
m.room(0, 0, 10, 10)                        # narthex
m.room(10, 0, 36, 18)                       # the nave
m.room(36, 0, 45, 9)                        # Lady chapel
m.room(36, 9, 45, 18)                       # sacristy
m.room(10, 18, 24, 29)                      # side chapel of St. Riff
m.room(24, 18, 36, 29)                      # bell tower base (crypt stairs)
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

if __name__ == '__main__':
    out = ['// Generated by tools/maps/build.py: edit the drawing there, then run it again.',
           '// Legend in src/engine/dungeon.js.', '']
    for k, mp in MAPS.items():
        mp.seal()
        out.append(f'export const {k} = `\n{mp.text()}\n`;\n')
    path = os.path.join(os.path.dirname(__file__), '../../src/world/zones/maps.js')
    open(path, 'w').write('\n'.join(out))
    W = {'mall': '#=-kp', 'kitchen': '#=coa', 'bakery': '#ofk_c', 'dungeon': '#|k', 'basement': '#r', 'retirement': '#k', 'hoarfrost': '#cz', 'freezer': '#i', 'church': '#-c', 'crypt': '#sc'}
    with open('/tmp/maps/gen.txt', 'w') as f:
        for k, mp in MAPS.items():
            f.write(f'=={k} walls={W[k]}\n{mp.text()}\n')
