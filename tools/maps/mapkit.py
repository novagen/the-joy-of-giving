"""Tiny helper to draw the dungeon ASCII maps (src/world/zones/maps.js) without counting columns.
Rooms get walls, corridors carve through walls and get walls of their own where there is void."""

class Map:
    def __init__(self, w, h):
        self.W, self.H = w, h
        self.g = [[' '] * w for _ in range(h)]
        # which room each cell belongs to: picks the floor (and the zone's `rooms` table) in the game.
        # '.' = the zone's default floor. Corridors use self.hall.
        self.f = [['.'] * w for _ in range(h)]
        self.hall = '.'

    def get(self, x, y):
        return self.g[y][x] if 0 <= x < self.W and 0 <= y < self.H else ' '

    def set(self, x, y, c):
        self.g[y][x] = c
        return self

    def room(self, x0, y0, x1, y1, wall='#', floor=None):
        """inclusive outer bounds; interior floor. wall: the wall character for its new walls,
        floor: the room's floor/region letter (see Map.f)"""
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                edge = x in (x0, x1) or y in (y0, y1)
                if edge:
                    if self.g[y][x] == ' ':
                        self.g[y][x] = wall
                        if floor: self.f[y][x] = floor
                else:
                    self.g[y][x] = '.'
                    if floor: self.f[y][x] = floor
        return self

    def region(self, x0, y0, x1, y1, floor):
        """repaint the floor letter of a rectangle (inclusive), e.g. a rug or a stage"""
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.f[y][x] = floor
        return self

    def cave(self, cx, cy, rx, ry, seed=1, floor=None, wall='#'):
        """an irregular blob of floor (an ellipse with a wobbly edge), walled where it meets void"""
        import math, random
        rnd = random.Random(seed)
        bumps = [(rnd.uniform(0.75, 1.15), rnd.uniform(0, 6.28), k) for k in (2, 3, 5)]
        cells = []
        for y in range(max(1, cy - ry - 2), min(self.H - 1, cy + ry + 3)):
            for x in range(max(1, cx - rx - 2), min(self.W - 1, cx + rx + 3)):
                dx, dy = (x - cx) / rx, (y - cy) / ry
                a = math.atan2(dy, dx)
                r = 1 + sum(0.12 * (amp - 0.95) * 4 * math.sin(k * a + ph) for amp, ph, k in bumps) / 3
                if dx * dx + dy * dy <= r * r: cells.append((x, y))
        for x, y in cells: self.floor(x, y, floor, wall)
        return self

    def walls(self, x0, y0, x1, y1):
        """force a wall rectangle outline (for rooms inside rooms)"""
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if x in (x0, x1) or y in (y0, y1):
                    self.g[y][x] = '#'
        return self

    def floor(self, x, y, floor=None, wall='#'):
        self.g[y][x] = '.'
        if floor or self.hall != '.': self.f[y][x] = floor or self.hall
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                if self.get(x + dx, y + dy) == ' ' and 0 <= x + dx < self.W and 0 <= y + dy < self.H:
                    self.g[y + dy][x + dx] = wall
                    if floor or self.hall != '.': self.f[y + dy][x + dx] = floor or self.hall

    def h(self, y, x0, x1, wide=1, floor=None, wall='#'):
        for x in range(min(x0, x1), max(x0, x1) + 1):
            for k in range(wide):
                self.floor(x, y + k, floor, wall)
        return self

    def v(self, x, y0, y1, wide=1, floor=None, wall='#'):
        for y in range(min(y0, y1), max(y0, y1) + 1):
            for k in range(wide):
                self.floor(x + k, y, floor, wall)
        return self

    def put(self, x, y, s):
        """write a string (may be several rows separated by '/'); ' ' in s means leave as is"""
        for j, row in enumerate(s.split('/')):
            for i, c in enumerate(row):
                if c != ' ':
                    self.g[y + j][x + i] = c
        return self

    def seal(self):
        """a strip of void squeezed between two walls becomes wall (no black slits between rooms)"""
        for y in range(self.H):
            for x in range(self.W):
                if self.g[y][x] != ' ':
                    continue
                wall = lambda a, b: self.get(a, b) not in (' ',) and self.get(a, b) in self.sealers
                for a, b in (((x - 1, y), (x + 1, y)), ((x, y - 1), (x, y + 1))):
                    if wall(*a) and wall(*b):
                        self.g[y][x] = self.get(*a)
                        break
        return self

    sealers = '#'

    def hang_lights(self, walls):
        """a wall light ('t'/'T') drawn where no wall touches it slides to the nearest floor cell that has one"""
        near = ((1, 0), (-1, 0), (0, 1), (0, -1))
        has_wall = lambda x, y: any(self.get(x + dx, y + dy) in walls for dx, dy in near)
        for y in range(self.H):
            for x in range(self.W):
                c = self.g[y][x]
                if c not in 'tT' or has_wall(x, y):
                    continue
                best = None
                for r in range(1, 5):
                    for yy in range(y - r, y + r + 1):
                        for xx in range(x - r, x + r + 1):
                            if self.get(xx, yy) == '.' and has_wall(xx, yy):
                                d = abs(xx - x) + abs(yy - y)
                                if best is None or d < best[0]: best = (d, xx, yy)
                    if best: break
                self.g[y][x] = '.'
                if best: self.g[best[2]][best[1]] = c
        return self

    def text(self):
        return '\n'.join(''.join(r).rstrip() for r in self.g)

    def floors(self):
        """the room letters, only where there is something (void stays blank)"""
        return '\n'.join(''.join(self.f[y][x] if self.g[y][x] != ' ' else ' ' for x in range(self.W)).rstrip() for y in range(self.H))
