# GINGERBREAD BUNNY (track 4, the bakery): a gingerbread rabbit cutter the bakery was not supposed to own.
#   a: the centrefold - a dark chocolate leotard, a piped white collar and red icing bow tie, icing cuffs,
#      icing fishnets on the legs, a white icing cotton tail, a candy cane in its paw.
#   b: half eaten - one ear bitten off down to a crumbly stump, a white iced belly that says MERRY OR
#      ELSE, icing stitches where it was broken and glued, a candy cane sharpened into a shiv.
# On Quaternius' CC0 Big Bunny (rig and big-monster clips kept).   blender -b --python gingerbunny.py -- a|b
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastlib import *
VAR = variant()
m = Mob('Big_Bunny.gltf', 'Bunny', seed=81 if VAR == 'a' else 82)
m.drop('Carrot')
m.color('Bunny_Main', 0xa5622a, rough=0.75)
ICING = mat('Icing', 0xfff6ec, rough=0.5); RED = mat('IcingRed', 0xd0101a, rough=0.4)
if VAR == 'b':
    # bite the right ear off: pull everything past the first ear joint back to a stump
    s0, _ = bosslib.bone(m.arm, 'Ear2.R')
    def bite(co, w):
        k = w.get('Ear2.R', 0) + w.get('Ear3.R', 0)
        if k > 0.3: co[:] = s0 + (co - s0) * 0.25
    m.reshape(bite)
B = m.B
m.color('Bunny_Secondary', 0x2a1408 if VAR == 'a' else 0xfff6ec, rough=0.2 if VAR == 'a' else 0.5)
m.color('Eye_White', 0xf0f0f0)
# a candy cane in the left paw
hand = V((1.95, -0.05, 1.86)); CW = mat('CaneWhite', 0xfaf6f0, rough=0.3)
cane = []
pts = [hand + V((0, 0, -0.55)), hand + V((0, 0, 0.5)), hand + V((0, 0, 0.72)), hand + V((0, -0.12, 0.84)), hand + V((0, -0.26, 0.74)), hand + V((0, -0.28, 0.6))]
if VAR == 'b': pts = pts[:2]
cane.append(tube('Cane', pts, 0.05, CW, segs=8))
for k in range(12):
    t = k / 12; c = hand + V((0, 0, -0.5 + 1.0 * t))
    cane.append(torus('CaneStripe', c, V((0, 0.3, 1)), 0.05, 0.016, RED, segs=10, rsegs=3))
if VAR == 'b': cane.append(cone('Shiv', hand + V((0, 0, -0.55)), hand + V((0, 0, -0.85)), 0.05, CW, segs=8))
m.rigid(merge('Cane', cane), 'LowerArm.L')
neck_z = 1.92
if VAR == 'a':
    # collar, bow tie and cuffs
    col = m.loop(V((0, 0.12, neck_z)), (1, 0, 0), (0, 1, 0), n=24, out=0.03, far=0.7)
    pa = [tube('Collar', col + col[:1], 0.05, ICING, segs=6, cap=False)]
    fr, _ = m.ray(0, neck_z - 0.03)
    for s in (1, -1): pa.append(cone('Bow', fr + V((0, -0.05, 0)), fr + V((s * 0.18, -0.06, 0)), 0.02, RED, segs=4, r2=0.1))
    pa.append(sphere('Knot', fr + V((0, -0.07, 0)), 0.05, RED, segs=6, rings=4))
    m.follow(merge('Collar', pa))
    cuffs = []
    for s in ('.L', '.R'):
        for t in (0.78, 0.86, 0.94): 
            r = limb_ring(m, 'LowerArm' + s, t, ICING, far=0.5, r=0.03)
            if r: cuffs.append(r)
    m.follow(merge('Cuffs', cuffs))
    # fishnets: criss-cross icing on the lower legs
    net = []
    for s in ('.L', '.R'):
        h, tl = bosslib.bone(m.arm, 'LowerLeg' + s); ax = (tl - h).normalized(); u, v = bosslib._frame(ax)
        rings = [m.loop(h.lerp(tl, t), u, v, n=16, out=0.02, far=0.5) for t in [0.1 + 0.1 * k for k in range(8)]]
        rings = [r for r in rings if len(r) == 16]
        for j in range(16):
            for d in (1, -1):
                net.append(tube('Net', [rings[i][(j + d * i) % 16] for i in range(len(rings))], 0.01, ICING, segs=3))
    m.follow(merge('Fishnets', net))
    # cotton tail in icing, a fluffy ball
    tail = max(B.pts(B.ids()), key=lambda c: c.y if c.z < 1.3 and c.z > 0.7 else -9)
    m.follow(merge('Tail', [sphere('Tail', tail + V((0, 0.02, 0)), 0.15, ICING, segs=8, rings=6)] +
                   [sphere('Fluff', tail + V((random.uniform(-.1, .1), random.uniform(0, .1), random.uniform(-.1, .1))), 0.07, ICING, segs=5, rings=4) for _ in range(8)]))
    # red icing lipstick and lashes
    face = [icing_line(m, [(-0.08, 2.18), (0, 2.16), (0.08, 2.18)], RED, r=0.025, name='Lips')]
    for s in (1, -1):
        for k in range(3): face.append(icing_line(m, [(s * (0.2 + 0.06 * k), 2.42), (s * (0.23 + 0.07 * k), 2.5)], m.M['Eye_Black'], r=0.012, name='Lash'))
    m.follow(merge('Face', [f for f in face if f]))
else:
    # crumbs round the bitten stump, toothmarks
    CR = mat('Crumbs', 0x8a4a1a, rough=0.9)
    cr = [box('Crumb', s0 + V((random.uniform(-.12, .12), random.uniform(-.1, .1), random.uniform(-.05, .15))), (0.05, 0.05, 0.05), CR, rot=Quaternion(V((1, random.random(), 0)).normalized(), random.random() * 3)) for _ in range(18)]
    m.rigid(merge('Stump', cr), 'Ear1.R')
    # MERRY OR ELSE on the iced belly
    bp, bn = m.ray(0, 1.25)
    m.follow(text('Belly', 'MERRY\nOR ELSE', bp + bn * 0.02, 0.11, RED, normal=V((0, -1, 0)), depth=0.02))
    # icing stitches where it was glued back together (across the neck and one thigh)
    st = []
    for x in [-0.28 + 0.08 * k for k in range(8)]:
        st.append(icing_line(m, [(x - 0.03, neck_z + 0.05), (x + 0.03, neck_z - 0.05)], ICING, r=0.018, name='Stitch'))
    neck = m.loop(V((0, 0.1, neck_z)), (1, 0, 0), (0, 1, 0), n=24, out=0.015, far=0.7)
    st.append(tube('Seam', neck + neck[:1], 0.015, mat('Seam', 0x3a1a08), segs=4, cap=False))
    m.follow(merge('Stitches', [x for x in st if x]))
    # angry icing brows
    br = [icing_line(m, [(s * 0.08, 2.5), (s * 0.3, 2.56)], ICING, r=0.03, name='Brow') for s in (1, -1)]
    m.follow(merge('Brows', [b for b in br if b]))
m.done('gingerbunny' if VAR == 'a' else 'gingerbunny_b', 'big')
