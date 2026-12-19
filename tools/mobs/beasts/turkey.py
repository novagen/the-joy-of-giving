# UNDERCOOKED TURKEY (track 3, the kitchen): the Christmas bird, walking out of the oven on its own.
#   a: raw - plucked pink goosebump skin, quill stubs, kitchen twine trussing it like a bondage hog-tie,
#      paper frills on two drumsticks, stuffing bursting out of its arse, a meat thermometer in its back
#      that still says RAW, salmonella-green drool.
#   b: half roasted - golden on top, burnt black patches, an apple rammed in the beak, the pop-up timer
#      popped, the giblet bag dangling out behind like a used... giblet bag.
# On Quaternius' CC0 Chicken blob (rig and blob clips kept).   blender -b --python turkey.py -- a|b
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastlib import *
VAR = variant()
m = Mob('Blob_Chicken.gltf', 'Chicken_Blob', seed=41 if VAR == 'a' else 42)
B = m.B; mn, mx = m.bbox(); top = mx.z
body_ids = B.ids(mats=['Chicken_Main'])
if VAR == 'a':
    m.color('Chicken_Main', 0xf2b4a4, rough=0.35); m.color('Chicken_Red', 0xa02018, rough=0.3)
    SK = m.M['Chicken_Main']
else:
    m.color('Chicken_Main', 0xc8782c, rough=0.25); m.color('Chicken_Red', 0x5a1a0c, rough=0.4)
    SK = m.M['Chicken_Main']
m.color('Beak', 0xe8b050)
# goosebumps / crispy blisters all over
bumps = scatter(body_ids, 160, lambda p, n, i: sphere('Bump', p, 0.022, SK, segs=5, rings=3, scale=(1, 1, 0.6)), B)
m.follow(merge('Bumps', bumps))
# quill stubs where the feathers were
QUILL = mat('Quill', 0xf0e0d0, rough=0.5)
back = B.ids(mats=['Chicken_Main'], test=lambda c: c.y > 0.1)
q = scatter(back, 40, lambda p, n, i: cone('Quill', p - n * 0.01, p + n * 0.07, 0.015, QUILL, segs=4), B)
m.follow(merge('Quills', q))
# drumsticks poking out of the bottom, paper frills on the ends
MEAT = SK; BONE = mat('Bone', 0xf2ead8, rough=0.5); FRILL = mat('Frill', 0xffffff, rough=0.9)
ds = []
for s in (1, -1):
    a = V((s * 0.55, 0.1, 0.35)); b = a + V((s * 0.5, 0.15, -0.05))
    ds.append(tube('Drum', [a, a.lerp(b, .4), b], [0.25, 0.24, 0.1], MEAT, segs=10))
    ds.append(tube('DrumBone', [b, b + V((s * 0.2, 0.05, 0))], 0.045, BONE, segs=6))
    ds.append(cone('Frill', b + V((s * 0.17, 0.04, 0)), b + V((s * 0.32, 0.06, 0)), 0.11, FRILL, segs=10, r2=0.05))
    if VAR == 'b': ds.append(sphere('Char', a.lerp(b, .4) + V((0, 0, 0.18)), 0.13, mat('Burnt', 0x1a0c06, rough=0.9), segs=6, rings=4, scale=(1, 1, 0.4)))
m.rigid(merge('Drums', ds), 'Body')
backmost = max(c.y for c in B.pts(body_ids)); arse = V((0, backmost, 0.55))
if VAR == 'a':
    # trussed with kitchen twine: a loop round the waist, one round the chest, one over the top
    TW = mat('Twine', 0xe8dcc0, rough=1.0)
    tw = []
    for c, u, v in ((V((0, 0, 0.6)), (1, 0, 0), (0, 1, 0)), (V((0, 0, 1.15)), (1, 0, 0), (0, 1, 0)), (V((0, 0, 0.9)), (0, 1, 0), (0, 0, 1))):
        pts = m.loop(c, u, v, n=32, out=0.025)
        tw.append(tube('Twine', pts + pts[:1], 0.028, TW, segs=5, cap=False))
    m.follow(merge('Twine', tw))
    m.rigid(merge('Knot', [sphere('Knot', V((0, front_y(B, 0, 0.6) - 0.04, 0.6)), 0.06, TW, segs=6, rings=4),
                            tube('Tail1', [V((0, front_y(B, 0, 0.6) - 0.05, 0.6)), V((0.08, front_y(B, 0, 0.6) - 0.1, 0.4))], 0.015, TW, segs=4),
                            tube('Tail2', [V((0, front_y(B, 0, 0.6) - 0.05, 0.6)), V((-0.06, front_y(B, 0, 0.6) - 0.08, 0.38))], 0.015, TW, segs=4)]), 'Head')
    # stuffing bursting out of its arse
    BREAD = mat('Bread', 0xd8b070, rough=0.9); HERB = mat('Herb', 0x3a6a20, rough=0.8)
    st = []
    for k in range(26):
        p = arse + V((random.uniform(-.22, .22), random.uniform(0, .3), random.uniform(-.2, .2)))
        st.append(box('Crumb', p, (0.08, 0.08, 0.08), BREAD, rot=Quaternion(V((random.random(), random.random(), random.random())).normalized(), random.random() * 3)))
    for k in range(5):
        p = arse + V((random.uniform(-.15, .15), 0.2, random.uniform(-.1, .1)))
        st.append(tube('Sprig', [p, p + V((random.uniform(-.1, .1), 0.2, 0.12))], 0.012, HERB, segs=4))
        st.append(sphere('Leaf', p + V((0, 0.2, 0.12)), 0.04, HERB, segs=5, rings=3, scale=(1, 0.3, 1.6)))
    st.append(sphere('Hole', arse + V((0, -0.02, 0)), 0.24, mat('Inside', 0x9a3030, rough=0.3), segs=10, rings=6, scale=(1, 0.4, 0.9)))
    m.rigid(merge('Stuffing', st), 'Body')
    # meat thermometer stabbed in its back: RAW
    STEEL = mat('Steel', 0xc0c4cc, rough=0.2, metal=1.0); DIAL = mat('Dial', 0xf8f8f0, rough=0.4); RED = mat('Needle', 0xe01010, rough=0.4)
    p = V((0.25, backmost - 0.25, 1.35)); d = V((0.3, 0.6, 0.75)).normalized()
    th = [tube('Probe', [p - d * 0.3, p + d * 0.4], 0.02, STEEL, segs=6),
          cone('Dial', p + d * 0.4, p + d * 0.48, 0.16, DIAL, segs=14, r2=0.16),
          torus('Bezel', p + d * 0.48, d, 0.16, 0.02, STEEL, segs=14, rsegs=4)]
    tx = text('Raw', 'RAW', p + d * 0.49, 0.1, RED, normal=d, up=V((0, 0, 1)), depth=0.01)
    m.rigid(merge('Thermo', th + [tx]), 'Head')
    # salmonella drool
    GOO = mat('Salmonella', 0xb8e060, rough=0.05)
    bk = min(B.pts(B.ids(mats=['Beak'])), key=lambda c: c.y)
    m.rigid(merge('Drool', [tube('Drool', [bk + V((0, 0.05, -0.1)), bk + V((0.02, 0.02, -0.3)), bk + V((0, 0.03, -0.5))], [0.04, 0.03, 0.02], GOO, segs=6),
                            sphere('DroolDrop', bk + V((0, 0.03, -0.53)), 0.045, GOO, segs=6, rings=4, scale=(1, 1, 1.4))]), 'Head3')
else:
    # burnt patches on top
    BURNT = mat('Burnt', 0x1a0c06, rough=0.9)
    burn = scatter(B.ids(mats=['Chicken_Main'], test=lambda c: c.z > 1.2), 14, lambda p, n, i: sphere('Burn', p, random.uniform(0.09, 0.17), BURNT, segs=7, rings=4, scale=(1, 1, 0.25), rot=V((0, 0, 1)).rotation_difference(n)), B)
    m.follow(merge('Burns', burn))
    # an apple rammed in the beak
    bk = min(B.pts(B.ids(mats=['Beak'])), key=lambda c: c.y)
    m.rigid(merge('Apple', [sphere('Apple', bk + V((0, -0.12, -0.02)), 0.3, mat('Apple', 0xd01818, rough=0.25), segs=12, rings=8, scale=(1, 1, 0.9)),
                            tube('Stalk', [bk + V((0, -0.12, 0.25)), bk + V((0.02, -0.14, 0.38))], 0.015, mat('Stalk', 0x4a2a10), segs=4),
                            sphere('Leaf', bk + V((0.07, -0.14, 0.33)), 0.07, mat('AppleLeaf', 0x3a8a20), segs=5, rings=3, scale=(1.6, 0.3, 1))]), 'Head3')
    # the pop-up timer, popped
    RED = mat('Popup', 0xe01818, rough=0.4); WH = mat('PopupBase', 0xf0f0e8, rough=0.4)
    p = V((-0.2, 0.1, top - 0.35))
    m.rigid(merge('Popup', [cone('PopBase', p - V((0, 0, 0.05)), p + V((0, 0, 0.03)), 0.12, WH, segs=8, r2=0.1),
                            tube('PopStem', [p, p + V((0, 0, 0.4))], 0.05, RED, segs=6),
                            sphere('PopTop', p + V((0, 0, 0.4)), 0.07, RED, segs=6, rings=4)]), 'Head3')
    # the giblet bag still inside, dangling out of the back
    BAG = mat('GibletBag', 0xe8e0d0, rough=0.3); GIB = mat('Giblets', 0x6a1018, rough=0.2)
    m.rigid(merge('Giblets', [tube('BagNeck', [arse, arse + V((0, 0.15, -0.1)), arse + V((0.02, 0.22, -0.28))], [0.05, 0.04, 0.05], BAG, segs=6),
                              sphere('Bag', arse + V((0.03, 0.26, -0.42)), 0.16, BAG, segs=10, rings=6, scale=(1, 0.9, 1.25)),
                              sphere('Gib1', arse + V((0.06, 0.18, -0.44)), 0.07, GIB, segs=6, rings=4),
                              sphere('Gib2', arse + V((-0.02, 0.19, -0.5)), 0.06, GIB, segs=6, rings=4),
                              sphere('Hole', arse + V((0, -0.02, 0)), 0.18, mat('Inside', 0x6a2010, rough=0.3), segs=10, rings=6, scale=(1, 0.4, 0.9))]), 'Body')
    # juices running down
    JU = mat('Juice', 0xd09030, rough=0.05)
    m.follow(merge('Juice', scatter(body_ids, 16, lambda p, n, i: sphere('Juice', p + n * 0.01, 0.05, JU, segs=6, rings=4, scale=(1, 1, 1.8)), B, normal_max=0.1)))
m.done('turkey' if VAR == 'a' else 'turkey_b', 'blob')
