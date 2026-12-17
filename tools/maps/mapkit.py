"""Tiny helper to draw the dungeon ASCII maps (src/world/zones/maps.js) without counting columns.
Rooms get walls, corridors carve through walls and get walls of their own where there is void."""

class Map:
    def __init__(self, w, h):
        self.W, self.H = w, h
        self.g = [[' '] * w for _ in range(h)]

    def get(self, x, y):
        return self.g[y][x] if 0 <= x < self.W and 0 <= y < self.H else ' '

    def set(self, x, y, c):
        self.g[y][x] = c
        return self

    def room(self, x0, y0, x1, y1):
        """inclusive outer bounds; interior floor"""
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                edge = x in (x0, x1) or y in (y0, y1)
                if edge:
                    if self.g[y][x] == ' ':
                        self.g[y][x] = '#'
                else:
                    self.g[y][x] = '.'
        return self

    def walls(self, x0, y0, x1, y1):
        """force a wall rectangle outline (for rooms inside rooms)"""
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if x in (x0, x1) or y in (y0, y1):
                    self.g[y][x] = '#'
        return self

    def floor(self, x, y):
        self.g[y][x] = '.'
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                if self.get(x + dx, y + dy) == ' ' and 0 <= x + dx < self.W and 0 <= y + dy < self.H:
                    self.g[y + dy][x + dx] = '#'

    def h(self, y, x0, x1, wide=1):
        for x in range(min(x0, x1), max(x0, x1) + 1):
            for k in range(wide):
                self.floor(x, y + k)
        return self

    def v(self, x, y0, y1, wide=1):
        for y in range(min(y0, y1), max(y0, y1) + 1):
            for k in range(wide):
                self.floor(x + k, y)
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
                wall = lambda a, b: self.get(a, b) not in (' ',) and self.get(a, b) in '#'
                if (wall(x - 1, y) and wall(x + 1, y)) or (wall(x, y - 1) and wall(x, y + 1)):
                    self.g[y][x] = '#'
        return self

    def text(self):
        return '\n'.join(''.join(r).rstrip() for r in self.g)
