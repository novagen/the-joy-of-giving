# ABOMINABLE SNOWMAN (track 8, the frozen neighbour's): a yeti that moved into the neighbour's garden.
#   a: shaggy white fur with icy blue tips, icicles off the chin and arms, the snowman's carrot nose,
#      coal buttons and a striped scarf it took off the snowman it ate, and yellow snow where it's
#      been pissing.
#   b: hungover - dirty slush-grey fur, an ugly Christmas jumper and a Santa hat, a frozen bottle of
#      glogg in one fist and frozen purple glogg vomit hanging from its mouth.
# On Quaternius' CC0 Big Yeti (rig and big-monster clips kept).   blender -b --python yeti.py -- a|b
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastlib import *
VAR = variant()
m = Mob('Big_Yeti.gltf', 'Yeti', seed=91 if VAR == 'a' else 92)
B = m.B
FURC = 0xf4f8ff if VAR == 'a' else 0x8a8478
m.color('Yeti_Main', FURC, rough=1.0); m.color('Yeti_Secondary', 0x8ab8e0 if VAR == 'a' else 0x6a7080, rough=0.8)
m.color('Yeti_Teeth', 0xe8e0a0 if VAR == 'b' else 0xf0f0f0)
head = B.pts(B.ids(bones={'Head'})); top = max(c.z for c in head); front = min(c.y for c in head)
FUR = mat('Fur', FURC, rough=1.0); TIP = mat('FurTip', 0xa8d0f0 if VAR == 'a' else 0x5a5448, rough=1.0)
fur_ids = B.ids(mats=['Yeti_Main'])
torso = B.ids(bones={'Hips', 'Abdomen', 'Torso', 'Neck', 'Shoulder.L', 'Shoulder.R', 'UpperArm.L', 'UpperArm.R', 'Body'}, test=lambda c: c.z > 0.9 and c.z < 2.05)
if VAR == 'b': fur_ids = fur_ids - torso  # no fur through the jumper
tufts = []
for p, n in B.surface(fur_ids, 320):
    d = (n * 0.8 + V((0, 0, -0.7))).normalized(); L = random.uniform(0.12, 0.25)
    tufts.append(cone('Tuft', p - n * 0.02, p + d * L, random.uniform(0.04, 0.07), FUR if random.random() < 0.7 else TIP, segs=5))
m.follow(merge('Tufts', tufts))
ICE = mat('Ice', 0xc8ecff, rough=0.05)
if VAR == 'a':
    # icicles off the chin and the underside of the arms
    ic = []
    for p, n in B.surface(B.ids(test=lambda c: (c.z < 2.0 and c.z > 1.6 and abs(c.x) < 0.4 and c.y < 0) or (abs(c.x) > 0.6 and c.z > 1.6)), 60):
        if n.z > -0.3: continue
        ic.append(cone('Icicle', p, p + V((0, 0, -0.12 - random.random() * 0.22)), 0.035, ICE, segs=5))
    m.follow(merge('Icicles', ic))
    # the carrot nose, coal buttons, the scarf
    CAR = mat('Carrot', 0xf07018, rough=0.6); COAL = mat('Coal', 0x141414, rough=0.9)
    n0, nn = m.ray(0, 2.33)
    m.rigid(merge('Nose', [cone('Carrot', n0 + nn * -0.05, n0 + V((0.05, -0.5, -0.05)), 0.08, CAR, segs=8)]), 'Head')
    coal = []
    for z in (1.15, 1.4, 1.65):
        hp, hn = m.ray(0, z); coal.append(sphere('Coal', hp + hn * 0.05, 0.08, COAL, segs=6, rings=4, scale=(1, 0.6, 1)))
    for s in (1, -1):
        hp, hn = m.ray(s * 0.3, 1.62); coal.append(sphere('CoalNip', hp + hn * 0.05, 0.06, COAL, segs=6, rings=4, scale=(1, 0.6, 1)))
    m.follow(merge('Coal', coal))
    SC = [mat('ScarfRed', 0xd01828, rough=0.9), mat('ScarfGreen', 0x1a8a30, rough=0.9)]
    ring = m.loop(V((0, 0.16, 1.95)), (1, 0, 0), (0, 1, 0), n=20, out=0.06, far=1.0)
    sc = [tube('Scarf%d' % i, [ring[i], ring[(i + 1) % len(ring)]], 0.09, SC[i % 2], segs=6) for i in range(len(ring))]
    fr = min(ring, key=lambda p: p.y + abs(p.x) * 0.3)
    sc.append(tube('ScarfEnd', [fr + V((0.15, -0.05, 0)), fr + V((0.2, -0.12, -0.35)), fr + V((0.22, -0.1, -0.7))], 0.08, SC[0], segs=6, squash=0.4))
    m.follow(merge('Scarf', sc))
    # yellow snow
    PEE = mat('YellowSnow', 0xf0d830, rough=0.9)
    crotch = B.ids(mats=['Yeti_Main', 'Yeti_Secondary'], test=lambda c: 0.75 < c.z < 1.05 and abs(c.x) < 0.4 and c.y < 0.2)
    m.follow(merge('Pee', scatter(crotch, 30, lambda p, n, i: sphere('Pee', p + n * 0.02, random.uniform(0.05, 0.09), PEE, segs=6, rings=4), B) +
                   [cone('PeeIce', V((0.05, front_y(B, 0, 0.85) or -0.4, 0.82)), V((0.07, (front_y(B, 0, 0.85) or -0.4) - 0.05, 0.5)), 0.04, PEE, segs=5)]))
else:
    # ugly Christmas jumper: a shell on the torso and upper arms, white zig-zag bands, a reindeer-ish blob
    JR = mat('Jumper', 0xb01020, rough=0.95); JW = mat('JumperWhite', 0xf4f0e8, rough=0.95); JG = mat('JumperGreen', 0x1a7a2a, rough=0.95)
    m.add(B.shell('Jumper', torso, 0.09, JR, smooth=1))
    zz = []
    for z in (1.15, 1.85):
        pts = m.loop(V((0, 0.2, z)), (1, 0, 0), (0, 1, 0), n=30, out=0.11, far=1.2)
        pts = [p + V((0, 0, 0.05 if i % 2 else -0.05)) for i, p in enumerate(pts)]
        zz.append(tube('Zig', pts + pts[:1], 0.03, JW, segs=4, cap=False))
    for k in range(7):
        hp, hn = m.ray(-0.45 + 0.15 * k, 1.5)
        if hp is not None: zz.append(sphere('Flake', hp + hn * 0.12, 0.06, JW if k % 2 else JG, segs=6, rings=4, scale=(1, 0.4, 1)))
    m.follow(merge('JumperBits', zz))
    m.rigid(santa_hat('Hat', V((0.05, 0.05, top - 0.12)), 0.36, up=V((0.15, 0, 1)), flop=V((0.5, 0.4, -0.5))), 'Head')
    # frozen bottle of glogg in the left fist
    GL = mat('Bottle', 0x5a0a1a, rough=0.05); LAB = mat('Label', 0xe8c060, rough=0.6)
    h = V((2.0, -0.05, 1.86))
    bt = [tube('Bottle', [h + V((0, 0, -0.45)), h + V((0, 0, 0.15)), h + V((0, 0, 0.28)), h + V((0, 0, 0.5))], [0.13, 0.13, 0.05, 0.045], GL, segs=10),
          tube('Label', [h + V((0, 0, -0.3)), h + V((0, 0, -0.05))], 0.135, LAB, segs=10, cap=False)]
    bt += [cone('BottleIce', h + V((random.uniform(-.1, .1), random.uniform(-.1, .1), -0.42)), h + V((random.uniform(-.1, .1), random.uniform(-.1, .1), -0.62)), 0.03, ICE, segs=4) for _ in range(5)]
    m.rigid(merge('Bottle', bt), 'LowerArm.L')
    # frozen glogg vomit pouring out of the mouth
    VOM = mat('Vomit', 0x8a1a5a, rough=0.1); CH = mat('Chunks', 0xd89040, rough=0.6)
    mo, mn_ = m.ray(0, 2.1)
    vp = [mo + V((0, -0.05, 0)), mo + V((0, -0.2, -0.15)), mo + V((0.03, -0.28, -0.45)), mo + V((0, -0.3, -0.8)), mo + V((0.02, -0.32, -1.05))]
    vo = [tube('Vomit', vp, [0.1, 0.12, 0.11, 0.09, 0.05], VOM, segs=8)]
    vo += [sphere('Chunk', vp[1 + k % 3] + V((random.uniform(-.08, .08), -0.08, random.uniform(-.1, .1))), 0.035, CH, segs=5, rings=3) for k in range(10)]
    vo += [cone('VomIce', vp[-1], vp[-1] + V((0, 0, -0.2)), 0.04, VOM, segs=5)]
    m.rigid(merge('Vomit', vo), 'Head')
m.done('yeti' if VAR == 'a' else 'yeti_b', 'big')
