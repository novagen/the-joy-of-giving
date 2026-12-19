# GUMDROP GOON (track 4, the bakery): a sugared gumdrop with attitude.
#   a: the goon - red jelly, sugar crystals, a tiny bowler hat, a cigarette butt in its gob, a gold chain.
#   b: the floor drop - green, dropped on mum's carpet and licked: carpet fluff, a long hair, a toenail
#      clipping and a dead fly stuck to it, a bite out of the side, and a toothpick through its head.
# On Quaternius' CC0 Mushnub blob (rig and blob clips kept).   blender -b --python gumdrop.py -- a|b
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastlib import *
VAR = variant()
def dome(co, v):
    # squash the mushroom cap into a gumdrop: no overhanging rim, a rounded cone up to the top
    if co.z < 1.6: return
    t = min(1.0, (co.z - 1.6) / 1.62); R = 0.95 * max(0.0, 1 - t * t) ** 0.6 + 0.02
    c = V((0, -0.2, 0)); d = V((co.x, co.y, 0)) - c; r = d.length
    if r > R: co.x, co.y = c.x + d.x * R / r, c.y + d.y * R / r
m = Mob('Blob_Mushnub.gltf', 'Mushnub_Blob', seed=61 if VAR == 'a' else 62, subdiv=1, reshape=dome)
B = m.B; mn, mx = m.bbox(); top = mx.z
cap = B.ids(mats=['MushroomKing_Secondary']); stem = B.ids(mats=['MushroomKing_Main'])
JC = 0xd81030 if VAR == 'a' else 0x30c040
m.color('MushroomKing_Secondary', JC, rough=0.15); m.color('MushroomKing_Main', 0xc00c28 if VAR == 'a' else 0x28a838, rough=0.15)
SUGAR = mat('Sugar', 0xffffff, rough=0.3)
sug = scatter(cap | stem, 320, lambda p, n, i: box('Sugar', p + n * 0.01, (0.035, 0.035, 0.035), SUGAR, rot=Quaternion(V((random.random(), random.random(), 1)).normalized(), random.random() * 3)), B, normal_min=-0.2)
m.follow(merge('Sugar', sug))
mouth = V((0, front_y(B, 0, 0.7, r=0.12) - 0.02, 0.7))
if VAR == 'a':
    # bowler hat on the dome
    BLK = mat('Bowler', 0x141414, rough=0.4); BAND = mat('Band', 0x5a1010, rough=0.5)
    c = V((0.05, -0.2, 3.2))
    m.rigid(merge('Bowler', [sphere('Crown', c + V((0, 0, 0.08)), 0.3, BLK, segs=14, rings=8, scale=(1, 1, 0.75)),
                             cone('Brim', c - V((0, 0, 0.01)), c + V((0, 0, 0.02)), 0.5, BLK, segs=18, r2=0.48),
                             torus('Band', c + V((0, 0, 0.06)), V((0, 0, 1)), 0.3, 0.035, BAND, segs=16, rsegs=4)]), 'Head3')
    # cigarette in the gob, lit
    CIG = mat('Cig', 0xf4f0e8, rough=0.6); FIL = mat('Filter', 0xd89040, rough=0.6); EMB = mat('Ember', 0xff5010, emit=0xff3000, strength=4)
    d = V((0.5, -0.8, -0.15)).normalized()
    m.rigid(merge('Cig', [tube('Filter', [mouth, mouth + d * 0.08], 0.025, FIL, segs=6), tube('Cig', [mouth + d * 0.08, mouth + d * 0.3], 0.025, CIG, segs=6),
                          sphere('Ember', mouth + d * 0.31, 0.027, EMB, segs=6, rings=4)]), 'Head')
    m.rigid(merge('Gob', [sphere('Gob', mouth + V((0, 0.02, 0)), 0.09, mat('Gob', 0x3a0810, rough=0.4), segs=8, rings=5, scale=(1.4, 0.4, 0.6))]), 'Head')
    # gold chain round the neck (under the cap)
    GOLD = mat('Gold', 0xe8b030, rough=0.25, metal=1.0)
    ring = []
    for k in range(18):
        a = 2 * math.pi * k / 18; ring.append(torus('Link', V((math.cos(a) * 0.62, math.sin(a) * 0.62 + 0.02, 1.45 - 0.2 * max(0, -math.sin(a)))), V((-math.sin(a), math.cos(a), 0)), 0.05, 0.015, GOLD, segs=8, rsegs=3))
    m.follow(merge('Chain', ring))
else:
    # carpet fluff and dirt stuck to it
    FL = [mat('Fluff', 0x8a6a5a, rough=1.0), mat('Fluff2', 0xa08a70, rough=1.0), mat('Fluff3', 0x4a5a7a, rough=1.0)]
    fl = []
    for p, n in B.surface(cap | stem, 60):
        d = (n + V((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1)))).normalized()
        fl.append(tube('Fiber', [p, p + d * 0.06, p + d * 0.1 + V((0, 0, 0.03))], 0.01, random.choice(FL), segs=3))
    m.follow(merge('Fluff', fl))
    HAIR = mat('Hair', 0x1a1008, rough=0.5)
    hp = [V((-0.6 + 0.15 * k, (front_y(B, -0.6 + 0.15 * k, 1.5 + 0.15 * math.sin(k), r=0.1) or 9) - 0.015, 1.5 + 0.15 * math.sin(k))) for k in range(9)]
    m.follow(tube('Hair', [p for p in hp if p.y < 5], 0.012, HAIR, segs=4))
    # toenail clipping and a dead fly
    NAIL = mat('Toenail', 0xf0e0a0, rough=0.4)
    p = V((0.4, front_y(B, 0.4, 0.5, r=0.1) - 0.02, 0.5))
    nail = [tube('Nail', [p + V((-0.07, 0, 0)), p + V((0, -0.015, 0.025)), p + V((0.07, 0, 0))], 0.015, NAIL, segs=4, squash=0.4)]
    FLY = mat('Fly', 0x101010, rough=0.4); WING = mat('FlyWing', 0xc0c8d0, rough=0.2)
    f0 = V((-0.35, front_y(B, -0.35, 1.25, r=0.1) - 0.04, 1.25))
    nail += [sphere('FlyBody', f0, 0.05, FLY, segs=6, rings=4, scale=(1, 1, 1.5)), sphere('FlyEyes', f0 + V((0, -0.02, 0.07)), 0.035, mat('FlyEye', 0x801010), segs=6, rings=4),
             sphere('W1', f0 + V((0.06, -0.02, 0.01)), 0.05, WING, segs=6, rings=3, scale=(1.4, 0.2, 0.7)), sphere('W2', f0 + V((-0.06, -0.02, 0.01)), 0.05, WING, segs=6, rings=3, scale=(1.4, 0.2, 0.7))]
    m.follow(merge('Gross', nail))
    # toothpick through its head
    WOOD = mat('Toothpick', 0xe0c080, rough=0.7)
    m.rigid(tube('Toothpick', [V((-0.95, -0.1, 2.3)), V((0.95, -0.3, 2.6))], [0.005, 0.025, 0.025, 0.005][:2] if False else 0.022, WOOD, segs=6), 'Head3')
m.done('gumdrop' if VAR == 'a' else 'gumdrop_b', 'blob')
