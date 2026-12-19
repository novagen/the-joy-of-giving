# FERAL REINDEER (track 8, the frozen neighbour's): Santa's reserve team, gone wild after he never came back.
#   a: rabid - mangy brown, frost crusted on its back, yellow eyes, rabid foam at the mouth, one antler
#      snapped off and the other tangled in tinsel, a torn harness with sleigh bells, a hunter's arrow in
#      its flank, icicles off its belly.
#   b: the neighbour's light-up lawn reindeer, come alive: white plastic, strings of warm LED bulbs
#      wound round it and its antlers, a red bow on its neck and the plug dragging behind on its cord.
# On Quaternius' CC0 Stag (rig and deer clips kept).   blender -b --python feralreindeer.py -- a|b
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastlib import *
VAR = variant()
m = Mob('Stag.gltf', 'Stag', seed=101 if VAR == 'a' else 102)
B = m.B; body = m.body
horns = bpy.data.objects['Stag_Horns']
mw = horns.matrix_world.copy(); horns.parent = None; horns.matrix_world = mw
with bpy.context.temp_override(object=horns, active_object=horns, selected_editable_objects=[horns]):
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for p in body.data.polygons: p.use_smooth = False
for p in horns.data.polygons: p.use_smooth = False
head = B.pts(B.ids(bones={'Head'})); tipy = min(c.y for c in head); tip = min(head, key=lambda c: c.y)
if VAR == 'a':
    m.color('Material', 0x5a3a20, rough=1.0); m.color('Material.003', 0x9a8a70, rough=1.0); m.color('Material.010', 0x2a1408)
    m.color('Material.011', 0xe8d020, emit=0xc0a000, strength=1.5)
    # snap the right antler off: drop its upper part
    bm = bmesh.new(); bm.from_mesh(horns.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x < -0.25 and v.co.z > 4.35], context='VERTS'); bm.to_mesh(horns.data); bm.free()
    stub = V((-0.3, -2.2, 4.3))
    BONE = mat('AntlerBreak', 0xe8dcc0, rough=0.7)
    m.rigid(merge('Stump', [sphere('Stump', stub, 0.1, BONE, segs=6, rings=4, scale=(1, 1, 0.5))]), 'Head')
    m.rigid(horns, 'Head')
    # tinsel tangled in the other antler
    TIN = [mat('TinselG', 0xe0c040, rough=0.15, metal=1.0), mat('TinselR', 0xd02030, rough=0.15, metal=1.0)]
    hv = [v.co.copy() for v in horns.data.vertices if v.co.x > 0.3]
    tn = []
    for k in range(3):
        pts = sorted(random.sample(hv, 6), key=lambda c: c.z)
        tn.append(tube('Tinsel', pts, 0.045, TIN[k % 2], segs=5))
        for p in pts: tn += [cone('Strand', p, p + V((random.uniform(-.1, .1), random.uniform(-.1, .1), -0.15)), 0.03, TIN[k % 2], segs=3) for _ in range(3)]
    m.rigid(merge('Tinsel', tn), 'Head')
    # rabid foam
    FOAM = mat('Foam', 0xf8f8f0, rough=0.3)
    fm = [sphere('Foam', V((random.uniform(-.2, .2), tipy + 0.25 + random.uniform(0, .25), tip.z - 0.2 + random.uniform(-.1, .05))), random.uniform(0.05, 0.1), FOAM, segs=6, rings=4) for _ in range(22)]
    fm += [tube('FoamDrip', [V((x, tipy + 0.35, tip.z - 0.25)), V((x, tipy + 0.37, tip.z - 0.6 - random.random() * 0.3))], [0.04, 0.015], FOAM, segs=5) for x in (-0.12, 0.05, 0.15)]
    m.rigid(merge('Foam', fm), 'Head')
    # frost crusted on the back
    FROST = mat('Frost', 0xe8f4ff, rough=0.6)
    m.shell('Frost', B.ids(test=lambda c: c.z > 2.6 and -0.9 < c.y < 1.3), 0.03, FROST)
    # torn harness with bells, one strap hanging loose
    LEATHER = mat('Leather', 0x24160e, rough=0.5); GOLD = mat('Gold', 0xe8b030, rough=0.3, metal=1.0)
    st = m.loop(V((0, -0.6, 2.4)), (1, 0, 0), (0, 0, 1), n=26, out=0.04, far=2)
    st = [p for p in st if not (p.x > 0.2 and p.z < 2.2)]  # torn on the left
    hr = [tube('Strap', st, 0.05, LEATHER, segs=5, cap=False)]
    hr += [sphere('Bell', p + V((0, 0, -0.08)), 0.08, GOLD, segs=8, rings=6) for p in st[::3]]
    lo = st[-1]; hr.append(tube('Loose', [lo, lo + V((0.05, 0.05, -0.4)), lo + V((0.08, 0.1, -0.8))], 0.05, LEATHER, segs=5))
    m.follow(merge('Harness', hr))
    # a hunter's arrow in its flank
    WOOD = mat('Shaft', 0x6a4a2a, rough=0.7); FL = mat('Fletch', 0xe02020, rough=0.8); BL = mat('Blood', 0x5a0006, rough=0.15)
    fp, fn = m.cast(V((3, 0.5, 2.3)), V((-1, 0, 0)))
    d = (fn + V((0, 0.4, 0.3))).normalized()
    ar = [tube('Arrow', [fp - d * 0.2, fp + d * 0.9], 0.025, WOOD, segs=5)]
    for k in range(3):
        q = Quaternion(d, k * 2.1); ar.append(box('Fletch', fp + d * 0.8 + q @ V((0, 0, 0.04)), (0.01, 0.15, 0.07), FL, rot=V((0, 1, 0)).rotation_difference(d)))
    ar += [tube('BloodRun', [fp + V((0, 0.03 * k, 0)), fp + V((0.03, 0.03 * k, -0.3 - 0.15 * k))], [0.04, 0.015], BL, segs=4) for k in range(3)]
    m.follow(merge('Arrow', ar))
    ICE = mat('Ice', 0xc8ecff, rough=0.05)
    ice = [cone('Icicle', p, p + V((0, 0, -0.12 - random.random() * 0.2)), 0.04, ICE, segs=5) for p, n in B.surface(B.ids(test=lambda c: c.z < 2.0 and abs(c.x) < 0.45 and -0.9 < c.y < 0.7), 30) if n.z < -0.4]
    m.follow(merge('Icicles', ice))
else:
    for k in ('Material', 'Material.003', 'Material.010'): m.color(k, 0xf4f2ee, rough=0.25)
    m.color('Material.001', 0xf4f2ee, rough=0.25); m.color('Material.011', 0x101010)
    m.rigid(horns, 'Head')
    WIRE = mat('Wire', 0x2a5a2a, rough=0.5)
    BULB = mat('Bulb', 0xfff0c0, rough=0.2, emit=0xffd890, strength=4)
    lt = []
    # spiral of lights round the body, neck and legs
    for y in [-1.1 + 0.3 * k for k in range(9)]:
        pts = m.loop(V((0, y, 2.35)), (1, 0, 0), (0, 0.3, 1), n=20, out=0.03, far=1.5)
        if len(pts) > 6:
            lt.append(tube('Wire', pts + pts[:1], 0.012, WIRE, segs=3, cap=False))
            lt += [sphere('Bulb', p, 0.045, BULB, segs=6, rings=4) for p in pts[::2]]
    m.follow(merge('Lights', lt))
    hv = [v.co.copy() for v in horns.data.vertices]
    hl = [sphere('Bulb', c, 0.05, BULB, segs=6, rings=4) for c in random.sample(hv, 40)]
    m.rigid(merge('AntlerLights', hl), 'Head')
    # red bow on the neck
    RB = mat('Bow', 0xd01020, rough=0.4)
    np_, nn = m.cast(V((0, -6, 3.0)), V((0, 1, 0)))
    m.follow(merge('Bow', [cone('BowL', np_, np_ + V((0.3, -0.05, 0.08)), 0.02, RB, segs=4, r2=0.14), cone('BowR', np_, np_ + V((-0.3, -0.05, 0.08)), 0.02, RB, segs=4, r2=0.14),
                           sphere('BowKnot', np_ + V((0, -0.05, 0)), 0.08, RB, segs=6, rings=4),
                           tube('Tail1', [np_, np_ + V((0.1, -0.05, -0.4))], 0.04, RB, segs=4, squash=0.3), tube('Tail2', [np_, np_ + V((-0.1, -0.05, -0.4))], 0.04, RB, segs=4, squash=0.3)]))
    # the cord out of its arse, plug dragging
    rp, rn = m.cast(V((0, 6, 2.5)), V((0, -1, 0)))
    PLUG = mat('Plug', 0x202020, rough=0.4); PIN = mat('Pin', 0xd0c080, rough=0.3, metal=1.0)
    cp = [rp, rp + V((0, 0.25, -0.2)), rp + V((0.05, 0.5, -0.9)), rp + V((0.1, 0.7, -1.8)), V((rp.x + 0.15, rp.y + 1.0, 0.12)), V((rp.x + 0.15, rp.y + 1.5, 0.08))]
    pl = [tube('Cord', cp, 0.03, PLUG, segs=5), box('Plug', cp[-1] + V((0, 0.1, 0)), (0.12, 0.2, 0.1), PLUG, bevel=0.02)]
    pl += [cone('Pin', cp[-1] + V((s * 0.03, 0.2, 0)), cp[-1] + V((s * 0.03, 0.3, 0)), 0.012, PIN, segs=4, r2=0.012) for s in (1, -1)]
    m.rigid(merge('Plug', pl), 'Tail1')
m.done('feralreindeer' if VAR == 'a' else 'feralreindeer_b', 'deer')
