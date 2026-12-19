# CHRISTMAS HAM JELLY (track 3, the kitchen): the julskinka and its aspic, alive and wobbling.
#   a: ham in aspic - glossy pink jelly with chunks of ham, peas and egg slices set in it, cloves studded
#      all over, and two pineapple rings with a glacé cherry in each stuck on its chest like nipple pasties.
#   b: glazed Christmas ham - mustard and breadcrumb crust, criss-cross scoring with a clove in every
#      diamond, the bone sticking out of the top in a paper frill, a carving fork stuck in its arse.
# On Quaternius' CC0 Pink Blob (rig and blob clips kept).   blender -b --python ham.py -- a|b
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastlib import *
VAR = variant()
m = Mob('Blob_PinkBlob.gltf', 'Pink_Blob', seed=51 if VAR == 'a' else 52, subdiv=1)
B = m.B; mn, mx = m.bbox(); top = mx.z
allids = B.ids(mats=['Pink_Main', 'Pink_Secondary'])
CLOVE = mat('Clove', 0x2a1408, rough=0.8)
def clove(p, n, i):
    return merge('Clove', [tube('CloveStem', [p - n * 0.02, p + n * 0.05], 0.012, CLOVE, segs=4), sphere('CloveHead', p + n * 0.06, 0.025, CLOVE, segs=5, rings=3)])
if VAR == 'a':
    m.color('Pink_Main', 0xe88080, rough=0.05); m.color('Pink_Secondary', 0xf8b0a0, rough=0.05)
    HAM = mat('HamChunk', 0xd05860, rough=0.4); PEA = mat('Pea', 0x5ab83a, rough=0.4)
    EW = mat('EggWhite', 0xf8f4ec, rough=0.4); EY = mat('EggYolk', 0xf0b020, rough=0.5); CAR = mat('Carrot', 0xf07020, rough=0.5)
    bits = []
    for p, n in B.surface(allids, 70):
        r = random.random()
        if r < 0.35: bits.append(box('Ham', p - n * 0.02, (0.12, 0.09, 0.09), HAM, rot=Quaternion(V((random.random(), 1, random.random())).normalized(), random.random() * 3)))
        elif r < 0.7: bits.append(sphere('Pea', p, 0.035, PEA, segs=6, rings=4))
        elif r < 0.85: bits.append(disc('Carrot', p, n, 0.045, CAR, segs=8, thick=0.025))
        else:
            bits.append(disc('Egg', p, n, 0.1, EW, segs=10, thick=0.03)); bits.append(disc('Yolk', p + n * 0.012, n, 0.05, EY, segs=8, thick=0.02))
    m.follow(merge('Bits', bits))
    m.follow(merge('Cloves', scatter(allids, 30, clove, B)))
    # pineapple ring pasties with glacé cherry nipples
    PINE = mat('Pineapple', 0xf8d840, rough=0.3); CHERRY = mat('Cherry', 0xe00820, rough=0.1)
    pa = []
    for s in (1, -1):
        x, z = s * 0.3, 0.72; hp, hn = m.ray(x, z)
        n = hn.normalized(); c = hp + n * 0.02
        pa.append(torus('Ring', c, n, 0.16, 0.05, PINE, segs=14, rsegs=5, scale=(1, 1, 0.6)))
        pa.append(sphere('Cherry', c + n * 0.03, 0.08, CHERRY, segs=10, rings=6))
        pa.append(tube('CherryStalk', [c + n * 0.09, c + n * 0.13 + V((s * 0.04, 0, 0.12))], 0.01, mat('Stalk', 0x4a6a20), segs=4))
    m.rigid(merge('Pasties', pa), 'Head')
    # a sprig of parsley on top, it is a classy dish
    PAR = mat('Parsley', 0x2a7a20, rough=0.8)
    pr = [sphere('Parsley', V((random.uniform(-.1, .1), random.uniform(-.1, .1), top + 0.05)), 0.08, PAR, segs=6, rings=4, scale=(1, 1, 0.6)) for _ in range(5)]
    m.rigid(merge('Parsley', pr), 'Head3')
else:
    m.color('Pink_Main', 0xe8a080, rough=0.4); m.color('Pink_Secondary', 0xf0c0a0, rough=0.4)
    CRUST = mat('Crust', 0xc89030, rough=0.7)
    crust_ids = B.ids(test=lambda c: c.z > top * 0.45)
    m.add(B.shell('Crust', crust_ids, 0.025, CRUST, smooth=1))
    m.follow(merge('Crumbs', scatter(crust_ids, 120, lambda p, n, i: sphere('Crumb', p + n * 0.03, 0.025, CRUST, segs=4, rings=3), B)))
    # scoring: criss-cross cuts over the front, a clove in every diamond
    SC = mat('Scoring', 0x8a4a18, rough=0.6)
    lines, cl = [], []
    z0, z1 = top * 0.5, top * 0.95
    for k in range(-5, 6):
        for sgn in (1, -1):
            pts = []
            for t in range(10):
                z = z0 + (z1 - z0) * t / 9; x = k * 0.22 + sgn * (z - z0) * 0.9
                hp, hn = m.ray(x, z)
                if hp is not None and abs(x) < 0.9: pts.append(hp + hn * 0.012)
                elif len(pts) > 1: break
            if len(pts) > 2: lines.append(tube('Score', pts, 0.016, SC, segs=4))
    for i in range(-5, 6):
        for j in range(0, 5):
            z = z0 + 0.11 + j * 0.2; x = i * 0.22 + (0.11 if j % 2 else 0)
            hp, hn = m.ray(x, z)
            if hp is not None and abs(x) < 0.85 and z < z1: cl.append(clove(hp, hn, 0))
    m.follow(merge('Scoring', lines)); m.follow(merge('CloveGrid', cl))
    m.follow(merge('Cloves', scatter(B.ids(test=lambda c: c.z > top * 0.5 and c.y > 0), 18, clove, B, normal_max=0.95)))
    # the bone out of the top in a paper frill
    BONE = mat('Bone', 0xf2ead8, rough=0.5); FRILL = mat('Frill', 0xffffff, rough=0.9)
    b0 = V((0.05, 0.05, top - 0.1))
    m.rigid(merge('Bone', [tube('Bone', [b0, b0 + V((0.05, 0.02, 0.45))], 0.07, BONE, segs=8),
                           sphere('Knuckle', b0 + V((0.05, 0.02, 0.5)), 0.11, BONE, segs=8, rings=6, scale=(1.3, 1, 0.8)),
                           cone('Frill', b0 + V((0.03, 0.01, 0.12)), b0 + V((0.045, 0.015, 0.32)), 0.17, FRILL, segs=14, r2=0.09)]), 'Head3')
    # a carving fork in its arse
    STEEL = mat('Steel', 0xc0c4cc, rough=0.2, metal=1.0); WOOD = mat('Handle', 0x3a2010, rough=0.6)
    bk = V((0.1, max(c.y for c in B.pts(allids)) - 0.1, 0.45)); d = V((0.1, 0.8, 0.5)).normalized()
    f = [tube('ForkHandle', [bk + d * 0.25, bk + d * 0.65], 0.04, WOOD, segs=6), tube('ForkNeck', [bk, bk + d * 0.25], 0.02, STEEL, segs=5)]
    for k in (1, -1): f.append(cone('Tine', bk + V((k * 0.04, 0, 0)), bk + V((k * 0.04, 0, 0)) - d * 0.25, 0.015, STEEL, segs=4))
    m.rigid(merge('Fork', f), 'Head')
    # glaze dripping down
    GL = mat('Glaze', 0xd07020, rough=0.05)
    m.follow(merge('Glaze', scatter(B.ids(test=lambda c: top * 0.35 < c.z < top * 0.55), 18, lambda p, n, i: sphere('Glaze', p + n * 0.02, 0.05, GL, segs=6, rings=4, scale=(1, 1, 2)), B)))
m.done('ham' if VAR == 'a' else 'ham_b', 'blob')
