# FROST WOLF (track 8, the frozen neighbour's): the neighbour's dog, left out over Christmas. It coped.
#   a: frost-white fur, a ridge of ice spikes down its back, glowing ice-blue eyes, frozen drool and an
#      ice-crusted muzzle, a Christmas collar with a bone tag that says SNOWBALL.
#   b: still in the ugly Christmas dog jumper and elf hat they dressed it in, carrying a chewed elf's leg
#      (striped stocking, curly shoe) in its bloody jaws.
# On Quaternius' CC0 Wolf (rig and wolf clips kept).   blender -b --python frostwolf.py -- a|b
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastlib import *
VAR = variant()
m = Mob('Wolf.gltf', 'Wolf', seed=111 if VAR == 'a' else 112)
B = m.B
for p in m.body.data.polygons: p.use_smooth = False
head = B.pts(B.ids(bones={'Head'})); tipy = min(c.y for c in head); tip = min(head, key=lambda c: c.y)
hb = bosslib.bone(m.arm, 'Head')[0]
if VAR == 'a':
    m.color('Main', 0xd8e8f4, rough=0.9); m.color('Main_Light', 0xffffff, rough=0.9)
    m.color('Eyes_Black', 0x60d0ff, emit=0x40c0ff, strength=3)
    ICE = mat('Ice', 0xc8ecff, rough=0.05)
    # ice spikes down the spine
    sp = []
    for k in range(14):
        y = -1.3 + k * 0.17
        hp, hn = m.cast(V((0, y, 5)), V((0, 0, -1)))
        if hp is None: continue
        L = 0.25 + 0.15 * math.sin(k / 13 * math.pi)
        sp.append(cone('Spike', hp - V((0, 0, 0.03)), hp + V((0, 0.12, L)), 0.07, ICE, segs=5))
    m.follow(merge('Spikes', sp))
    # frozen drool and ice-crusted muzzle
    dr = [cone('Drool', V((x, tipy + 0.15, tip.z - 0.12)), V((x, tipy + 0.16, tip.z - 0.45 - random.random() * 0.2)), 0.03, ICE, segs=5) for x in (-0.1, -0.03, 0.06, 0.12)]
    dr += [sphere('Frost', p, 0.04, ICE, segs=5, rings=3) for p, n in B.surface(B.ids(bones={'Head'}, test=lambda c: c.y < tipy + 0.3), 20)]
    m.rigid(merge('Drool', dr), 'Head')
    # collar with a bone tag
    RED = mat('Collar', 0xc01020, rough=0.5); GOLD = mat('Gold', 0xe8b030, rough=0.3, metal=1.0); TAG = mat('Tag', 0xf0e8d8, rough=0.5)
    n1 = bosslib.bone(m.arm, 'Neck1')[0]; n2 = bosslib.bone(m.arm, 'Neck2')[0]; ax = (n2 - n1).normalized(); u, v = bosslib._frame(ax)
    ring = m.loop(n1.lerp(n2, 0.5), u, v, n=20, out=0.03, far=0.8)
    low = min(ring, key=lambda p: p.z)
    col = [tube('Collar', ring + ring[:1], 0.04, RED, segs=5, cap=False), torus('TagRing', low + V((0, 0, -0.04)), (0, 1, 0), 0.03, 0.008, GOLD, segs=8, rsegs=3)]
    t0 = low + V((0, -0.02, -0.14))
    col += [tube('TagBone', [t0 + V((-0.12, 0, 0)), t0 + V((0.12, 0, 0))], 0.04, TAG, segs=6)]
    col += [sphere('TagKnob', t0 + V((s * 0.13, 0, d * 0.03)), 0.035, TAG, segs=5, rings=3) for s in (1, -1) for d in (1, -1)]
    col.append(text('TagText', 'SNOWBALL', t0 + V((0, -0.045, 0)), 0.045, mat('Ink', 0x202020), normal=V((0, -1, 0)), depth=0.005))
    m.follow(merge('Collar', col), only=lambda b: b.startswith('Neck'))
else:
    m.color('Main', 0x6a6a70, rough=0.9); m.color('Main_Light', 0xb8b8b8, rough=0.9); m.color('Eyes_Black', 0xffd020, emit=0xd0a000, strength=1.5)
    JR = mat('Jumper', 0x1a6a2a, rough=0.95); JW = mat('JumperWhite', 0xf4f0e8, rough=0.95); JRED = mat('JumperRed', 0xc01020, rough=0.95)
    torso = B.ids(mats=['Main', 'Main_Light'], test=lambda c: -1.15 < c.y < 0.55 and c.z > 1.2)
    m.shell('Jumper', torso, 0.05, JR)
    zz = []
    for y in (-0.95, 0.35):
        pts = m.loop(V((0, y, 1.7)), (1, 0, 0), (0, 0, 1), n=28, out=0.07, far=1.2)
        pts = [p for p in pts if p.z > 1.15]
        pts = [p + V((0, 0.04 if i % 2 else -0.04, 0)) for i, p in enumerate(pts)]
        if len(pts) > 2: zz.append(tube('Zig', pts, 0.03, JW, segs=4))
    for k in range(6):
        hp, hn = m.cast(V((-0.3 + 0.12 * k, -0.3 + 0.1 * (k % 2), 5)), V((0, 0, -1)))
        if hp is not None: zz.append(sphere('Flake', hp + hn * 0.07, 0.06, JW if k % 2 else JRED, segs=6, rings=4, scale=(1, 1, 0.4)))
    m.follow(merge('JumperBits', zz))
    # elf hat between the ears
    top = max(c.z for c in head)
    m.rigid(santa_hat('Hat', V((0, hb.y - 0.05, top - 0.08)), 0.2, up=V((0, 0.3, 1)), red=mat('ElfGreen', 0x1a8a30, rough=0.8), white=mat('ElfBell', 0xe8b030, rough=0.3, metal=1.0), flop=V((0.3, 0.6, -0.3))), 'Head')
    # a chewed elf's leg in its jaws
    ST = [mat('StockRed', 0xd01020, rough=0.8), mat('StockWhite', 0xf4f0e8, rough=0.8)]
    SHOE = mat('ElfShoe', 0x1a7a2a, rough=0.6); MEAT = mat('Meat', 0xa01018, rough=0.3); BONE = mat('Bone', 0xf0e6d0, rough=0.5); BL = mat('Blood', 0x5a0006, rough=0.15)
    jaw = V((0, tipy + 0.25, tip.z - 0.12))
    a = jaw + V((-0.55, 0.02, 0)); b = jaw + V((0.45, 0.02, 0.02))
    lg = []
    for k in range(8):
        t0, t1 = k / 8, (k + 1) / 8
        lg.append(tube('Stock', [a.lerp(b, t0), a.lerp(b, t1)], 0.075 - 0.01 * t0, ST[k % 2], segs=8))
    lg.append(sphere('Shoe', a + V((-0.08, -0.05, 0)), 0.1, SHOE, segs=8, rings=6, scale=(1.4, 1.6, 0.9)))
    lg.append(tube('Curl', [a + V((-0.1, -0.18, 0)), a + V((-0.12, -0.32, 0.08)), a + V((-0.1, -0.3, 0.2))], [0.05, 0.03, 0.015], SHOE, segs=6))
    lg.append(sphere('Bell', a + V((-0.1, -0.3, 0.22)), 0.03, mat('Gold', 0xe8b030, rough=0.3, metal=1.0), segs=6, rings=4))
    lg.append(sphere('Stump', b + V((0.02, 0, 0)), 0.08, MEAT, segs=8, rings=5, scale=(0.6, 1, 1)))
    lg.append(tube('LegBone', [b, b + V((0.15, 0, 0.02))], 0.025, BONE, segs=5))
    lg += [tube('Drip', [b + V((0, 0, -0.05)), b + V((0.01 * k, 0, -0.25 - 0.1 * k))], [0.03, 0.01], BL, segs=4) for k in range(3)]
    lg += [tube('MouthBlood', [V((x, tipy + 0.2, tip.z - 0.1)), V((x, tipy + 0.22, tip.z - 0.35))], [0.03, 0.01], BL, segs=4) for x in (-0.12, 0.1)]
    m.rigid(merge('ElfLeg', lg), 'Head')
m.done('frostwolf' if VAR == 'a' else 'frostwolf_b', 'wolf')
