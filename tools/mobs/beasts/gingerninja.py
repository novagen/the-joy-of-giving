# GINGERDREAD NINJA (track 4, the bakery): a gingerbread man who did a correspondence course in killing.
#   a: fresh out of the oven - flat cookie body, zig-zag icing at the wrists and ankles, three gumdrop
#      buttons, candy-cane katanas, an icing scowl, BITE ME piped across his back.
#   b: burnt - charred black at the edges, a crack down his chest glued with icing, a raisin eye patch,
#      raisin nipples with icing tassels, one gumdrop button already eaten, NOT THE GUMDROPS on his back.
# On Quaternius' CC0 Big Ninja (rig and big-monster clips kept).   blender -b --python gingerninja.py -- a|b
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastlib import *
VAR = variant()
def flat(co, v):  # gingerbread is flat: squash the trunk, legs and head front to back
    if abs(co.x) < 0.75: co.y = 0.27 + (co.y - 0.27) * 0.62
m = Mob('Big_Ninja.gltf', 'Ninja', seed=71 if VAR == 'a' else 72, reshape=flat)
B = m.B
COOKIE = 0xa5622a if VAR == 'a' else 0x4a240e
m.color('Ninja_Main', COOKIE, rough=0.75); m.color('Ninja_Secondary', 0xc08048 if VAR == 'a' else 0x6a3a1a, rough=0.75)
m.color('Belt', 0xd0101a, rough=0.4); m.color('Gold', 0x30b040, rough=0.3); m.color('Birb_Secondary', 0xf6f2ec, rough=0.3)
ICING = mat('Icing', 0xfff6ec, rough=0.5)
# zig-zag icing at wrists and ankles
rings = [limb_ring(m, 'LowerArm' + s, 0.82, ICING, far=0.5, r=0.035, wave=0.04) for s in ('.L', '.R')]
rings += [limb_ring(m, 'LowerLeg' + s, 0.55, ICING, far=0.5, r=0.035, wave=0.04) for s in ('.L', '.R')]
m.follow(merge('Cuffs', [r for r in rings if r]))
# gumdrop buttons
GD = [mat('GumRed', 0xe01030, rough=0.15), mat('GumGreen', 0x20b040, rough=0.15), mat('GumWhite', 0xf8f0f0, rough=0.15)]
SUG = mat('Sugar', 0xffffff, rough=0.3)
bt = []
for i, z in enumerate((1.68, 1.45, 1.22)):
    hp, hn = m.ray(0, z)
    if VAR == 'b' and i == 1:  # eaten: a bitten hole
        bt.append(sphere('Hole', hp + hn * 0.005, 0.09, mat('Crumb', 0x2a1206, rough=0.9), segs=8, rings=5, scale=(1, 0.3, 1))); continue
    bt.append(sphere('Button', hp + hn * 0.04, 0.1, GD[i], segs=10, rings=6, scale=(1, 0.7, 1)))
    for k in range(6): bt.append(box('Sugar', hp + hn * 0.1 + V((random.uniform(-.06, .06), 0, random.uniform(-.06, .06))), (0.02, 0.02, 0.02), SUG))
m.follow(merge('Buttons', bt))
# candy-cane stripes on the katana in his hand
blade = B.ids(mats=['Birb_Secondary'], test=lambda c: c.x > 1.2 and c.y < -0.35)
if blade:
    import numpy as np
    P = np.array([tuple(c) for c in B.pts(blade)]); cen = P.mean(0); ax = V(np.linalg.svd(P - cen)[2][0]).normalized()
    ts = (P - cen) @ np.array(ax); rad = max(np.linalg.norm((P - cen) - np.outer(ts, ax), axis=1)) * 0.6 + 0.01
    RED = mat('CaneRed', 0xe01020, rough=0.3); st = []
    for k in range(10):
        c = V(cen) + ax * (ts.min() + (ts.max() - ts.min()) * (k + 0.5) / 10)
        st.append(cone('Stripe', c - ax * 0.03, c + ax * 0.03, rad, RED, segs=8, r2=rad))
    m.follow(merge('Stripes', st))
# the face: icing scowl and brows on the mask
head_top = max(c.z for c in B.pts(B.ids(bones={'Head'})))
face = [icing_line(m, [(x, 2.18 - 0.05 * math.cos(x * 9)) for x in (-0.16, -0.08, 0, 0.08, 0.16)], ICING, r=0.022, name='Scowl')]
for s in (1, -1): face.append(icing_line(m, [(s * 0.1, 2.62), (s * 0.22, 2.68), (s * 0.32, 2.66)], ICING, r=0.025, name='Brow'))
m.follow(merge('Face', [f for f in face if f]))
# writing on his back
bp, _ = m.ray(0, 2.45, side=1)
msg = 'BITE\nME' if VAR == 'a' else 'NOT THE\nGUMDROPS'
m.follow(text('Back', msg, bp + V((0, 0.03, 0)), 0.17 if VAR == 'a' else 0.1, ICING, normal=V((0, 1, 0)), depth=0.02))
if VAR == 'b':
    BURNT = mat('Char', 0x0e0806, rough=0.95)
    ext_ids = B.ids(mats=['Ninja_Main', 'Ninja_Secondary'], test=lambda c: abs(c.x) > 1.2 or c.z > 2.75 or c.z < 0.25)
    ch = scatter(ext_ids, 70, lambda p, n, i: sphere('Char', p, random.uniform(0.04, 0.09), BURNT, segs=6, rings=4, scale=(1, 1, 0.35), rot=V((0, 0, 1)).rotation_difference(n)), B)
    m.follow(merge('Char', ch))
    # a crack down the chest, glued with icing
    m.follow(icing_line(m, [(0.25, 1.95), (0.12, 1.8), (0.22, 1.62), (0.08, 1.45), (0.18, 1.28), (0.05, 1.1)], ICING, r=0.03, name='Crack'))
    # raisin eye patch and raisin nipples with icing tassels
    RAISIN = mat('Raisin', 0x1a0a10, rough=0.6)
    ew = B.pts(B.ids(mats=['Eye_White'], test=lambda c: c.x > 0)); eye = sum(ew, V()) / len(ew); eye.y = min(c.y for c in ew)
    pt = [sphere('Patch', V((eye.x, eye.y - 0.02, eye.z)), 0.17, RAISIN, segs=8, rings=5, scale=(1, 0.35, 0.9)),
          tube('PatchStrap', [V((eye.x - 0.25, eye.y + 0.06, eye.z + 0.14)), V((eye.x, eye.y - 0.06, eye.z + 0.04)), V((eye.x + 0.22, eye.y + 0.12, eye.z - 0.04))], 0.02, ICING, segs=4)]
    m.rigid(merge('Patch', pt), 'Head')
    nip = []
    for s in (1, -1):
        hp, hn = m.ray(s * 0.32, 1.72)
        nip.append(sphere('Nipple', hp + hn * 0.03, 0.085, RAISIN, segs=8, rings=5, scale=(1, 0.6, 1)))
        for k in range(5):
            a = -0.6 + 0.3 * k; q = hp + hn * 0.05
            nip.append(tube('Tassel', [q, q + V((math.sin(a) * 0.08, -0.03, -0.14))], 0.012, ICING, segs=4))
    m.follow(merge('Nipples', nip))
m.done('gingerninja' if VAR == 'a' else 'gingerninja_b', 'big')
