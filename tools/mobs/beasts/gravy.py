# GRAVY BLOB (track 3, the kitchen): a lump of Christmas gravy that crawled out of the boat.
#   a: "Gravy Blob" - glossy brown, lumps, a wrinkled skin on top, fat globules, the gravy boat it escaped
#      worn as a hat, a ladle stuck in its side, a used plaster and a long black hair floating in it.
#   b: "Bisto Brute" - darker and lumpier, a paper cracker crown, pigs in blankets and sprouts sunk in it,
#      a fork stabbed in its back, peas.
# On Quaternius' CC0 Green Blob (rig and blob clips kept).
#   blender -b --python gravy.py -- a|b
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastlib import *
VAR = variant()
m = Mob('Blob_GreenBlob.gltf', 'Green_Blob', seed=31 if VAR == 'a' else 32)
B = m.B
mn, mx = m.bbox(); top = mx.z; print('BBOX', mn, mx)
GRAVY = 0x5a3010 if VAR == 'a' else 0x3a1e0a
m.color('Green_Main', GRAVY, rough=0.12)
LUMP = mat('Lump', 0x6e3e18 if VAR == 'a' else 0x4a2810, rough=0.3)
SKIN = mat('GravySkin', 0x684020, rough=0.55)
FAT = mat('Fat', 0xf2e6b8, rough=0.3)
allids = B.ids()
# lumps, half sunk into it
lumps = scatter(allids, 40 if VAR == 'a' else 70, lambda p, n, i: sphere('Lump', p - n * 0.03, random.uniform(0.05, 0.11) * (1.4 if VAR == 'b' else 1), LUMP, segs=7, rings=5, scale=(1, 1, 0.8)), B)
m.follow(merge('Lumps', lumps))
# a wrinkled skin on top (it has been standing since the Christmas Eve dinner)
top_ids = B.ids(test=lambda c: c.z > top - 0.3)
m.add(B.shell('Skin', top_ids, 0.008, SKIN, smooth=1))
wr = []
for k in range(9):
    a = random.uniform(0, 2 * math.pi); r0 = random.uniform(0.05, 0.3)
    p = V((math.cos(a) * r0, math.sin(a) * r0 - 0.05, 0))
    q = p + V((random.uniform(-.2, .2), random.uniform(-.2, .2), 0))
    pts = [p.lerp(q, t) for t in (0, .5, 1)]
    pts = [V((c.x, c.y, max((B.co(B.kd.find(V((c.x, c.y, top)))[1]).z), top - 0.3) + 0.035)) for c in pts]
    wr.append(tube('Wrinkle', pts, 0.022, SKIN, segs=5))
m.follow(merge('Wrinkles', wr))
# fat globules floating on it
fats = scatter(allids, 14, lambda p, n, i: disc('Fat', p + n * 0.01, n, random.uniform(0.03, 0.08), FAT, segs=8, thick=0.015), B)
m.follow(merge('Fats', fats))
head3 = bosslib.bone(m.arm, 'Head3')[0]
if VAR == 'a':
    # the gravy boat, upside... no, on its head like a hat, still dribbling
    PORC = mat('Porcelain', 0xf4f0e8, rough=0.15); GOLD = mat('GoldRim', 0xe0b040, rough=0.25, metal=1.0)
    c = V((0.05, 0.0, top + 0.08)); tilt = Quaternion((0, 1, 0), 0.35)
    boat = [sphere('Boat', c, 0.42, PORC, segs=16, rings=8, scale=(1, 0.55, 0.42), rot=tilt),
            torus('BoatRim', c + tilt @ V((0, 0, 0.17)), tilt @ V((0, 0, 1)), 0.4, 0.025, GOLD, segs=20, rsegs=5, scale=(1, 0.56, 1)),
            cone('Spout', c + tilt @ V((0.35, 0, 0.1)), c + tilt @ V((0.62, 0, 0.26)), 0.1, PORC, segs=8, r2=0.03),
            tube('Handle', [c + tilt @ V((-0.36, 0, 0.12)), c + tilt @ V((-0.56, 0, 0.18)), c + tilt @ V((-0.52, 0, -0.05)), c + tilt @ V((-0.34, 0, -0.06))], 0.03, PORC, segs=6),
            box('Foot', c + tilt @ V((0, 0, -0.2)), (0.24, 0.16, 0.06), PORC)]
    sp = c + tilt @ V((0.62, 0, 0.26))
    boat.append(tube('Dribble', [sp, sp + V((0.06, -0.02, -0.12)), sp + V((0.1, -0.03, -0.35))], [0.04, 0.035, 0.02], m.M['Green_Main'], segs=6))
    m.rigid(merge('Boat', boat), 'Head3')
    # a ladle stuck in its left side
    STEEL = mat('Steel', 0xb8bcc4, rough=0.2, metal=1.0)
    p0 = V((mx.x - 0.25, -0.15, top * 0.55)); d = V((0.8, 0.1, 0.65)).normalized()
    m.rigid(merge('Ladle', [tube('LadleStick', [p0 - d * 0.2, p0 + d * 0.75], 0.025, STEEL, segs=6),
                            sphere('LadleCup', p0 + d * 0.85 + V((0, 0, -0.03)), 0.12, STEEL, segs=10, rings=6, scale=(1, 1, 0.55))]), 'Head')
    # a used plaster and a long black hair, floating in it (it was on the kitchen floor before)
    front = min(B.pts(B.ids(test=lambda c: abs(c.x - 0.45) < 0.12 and abs(c.z - top * 0.4) < 0.12)), key=lambda c: c.y)
    PL = mat('Plaster', 0xe0b090, rough=0.7); PAD = mat('PlasterPad', 0xf4ece0, rough=0.9); BL = mat('OldBlood', 0x6a1810, rough=0.5)
    pl = [box('Plaster', front + V((0, -0.02, 0)), (0.48, 0.03, 0.16), PL, rot=Quaternion((0, 1, 0), 0.4), bevel=0.02),
          box('Pad', front + V((0, -0.045, 0)), (0.16, 0.02, 0.12), PAD, rot=Quaternion((0, 1, 0), 0.4)),
          sphere('Stain', front + V((0.005, -0.06, 0)), 0.045, BL, segs=6, rings=4, scale=(1, 0.3, 1))]
    m.follow(merge('Plaster', pl))
    HAIR = mat('Hair', 0x080604, rough=0.5)
    hp = []
    for k in range(9):
        t = k / 8; a = t * 3.5
        x = -0.55 + 0.7 * t; z = top * (0.75 - 0.25 * t) + 0.08 * math.sin(a * 2)
        fy = B.co(B.kd.find(V((x, -1.0, z)))[1]).y
        hp.append(V((x, fy - 0.012, z)))
    m.follow(tube('Hair', hp, 0.014, HAIR, segs=4))
    # and sweetcorn. Nobody served sweetcorn.
    CORN = mat('Corn', 0xf8d030, rough=0.35)
    m.follow(merge('Corn', scatter(allids, 22, lambda p, n, i: sphere('Corn', p + n * 0.02, 0.055, CORN, segs=6, rings=4, scale=(1, 0.8, 1.3)), B)))
    # it is gravy: drips running down
    drips = scatter(B.ids(test=lambda c: c.z < top * 0.5), 14, lambda p, n, i: sphere('Drip', p + n * 0.02, 0.05, m.M['Green_Main'], segs=6, rings=4, scale=(1, 1, 1.6)), B, normal_max=0.2)
    m.follow(merge('Drips', drips))
else:
    # a paper cracker crown, slipped down over one eye
    m.rigid(paper_crown('Crown', V((0.06, 0.02, top - 0.05)), 0.42, 0.22, col=0xe82060, up=V((0.25, -0.15, 1)), points=8), 'Head3')
    # pigs in blankets sunk into it, poking out
    SAUS = mat('Sausage', 0xb06040, rough=0.4); BACON = mat('Bacon', 0xc04838, rough=0.5); BFAT = mat('BaconFat', 0xf0d0c0, rough=0.5)
    pigs = []
    for p, n in B.surface(allids, 9):
        if n.z < -0.3: continue
        d = (n + V((random.uniform(-.6, .6), random.uniform(-.6, .6), 0.2))).normalized()
        a = p - n * 0.1; b = p + d * 0.6
        pigs.append(tube('Saus', [a, a.lerp(b, .5), b], [0.12, 0.13, 0.11], SAUS, segs=8))
        w = a.lerp(b, 0.6)
        pigs.append(tube('Bacon', [w - d * 0.07, w + d * 0.12], 0.145, BACON, segs=8))
        pigs.append(torus('BaconFat', w, d, 0.145, 0.02, BFAT, segs=10, rsegs=3))
    m.follow(merge('Pigs', pigs))
    # sprouts and peas
    SPR = mat('Sprout', 0x4a8a2a, rough=0.6); PEA = mat('Pea', 0x5ab83a, rough=0.4)
    sp = scatter(allids, 10, lambda p, n, i: sphere('Sprout', p, 0.1, SPR, segs=8, rings=6), B)
    sp += scatter(allids, 30, lambda p, n, i: sphere('Pea', p + n * 0.01, 0.035, PEA, segs=6, rings=4), B)
    m.follow(merge('Veg', sp))
    # a fork stabbed into its back
    STEEL = mat('Steel', 0xb8bcc4, rough=0.2, metal=1.0)
    bk = max(B.pts(B.ids(test=lambda c: abs(c.x) < 0.15 and abs(c.z - top * 0.6) < 0.1)), key=lambda c: c.y)
    d = V((0.2, 0.75, 0.6)).normalized(); f = []
    f.append(box('ForkHandle', bk + d * 0.4, (0.05, 0.04, 0.5), STEEL, rot=V((0, 0, 1)).rotation_difference(d)))
    for k in (-1, 0, 1):
        q = V((0, 0, 1)).rotation_difference(d); off = q @ V((k * 0.03, 0, 0))
        f.append(cone('Tine', bk + d * 0.15 + off, bk - d * 0.1 + off, 0.012, STEEL, segs=4))
    m.rigid(merge('Fork', f), 'Head2')
m.done('gravy' if VAR == 'a' else 'gravy_b', 'blob')
