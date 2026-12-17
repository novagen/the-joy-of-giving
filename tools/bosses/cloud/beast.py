# Boss of track 3 (Baste the Beast, the kitchen): THE BEAST, Basted. "The ham alone walks out alive."
# A giant glazed Christmas ham on meaty legs: diamond-scored and studded with cloves, trussed in
# butcher's twine, pineapple rings with glacé cherries for nipples, an apple stuffed in its mouth,
# the shank bone sticking out of its top in a paper frill, a meat thermometer stabbed in its side and
# quilted oven mitts for hands.
#   blender -b --python beast.py -- <vendor dir> <out .blend>
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector, Matrix, noise
import lib
from lib import gauss, smooth, dominant as dom, TORSO, new_object, rigid, blend_z, ball, cyl, merge, tube, torus, cone_at

argv = sys.argv[sys.argv.index('--') + 1:]
VENDOR, OUT = argv[0], argv[1]
rnd = random.Random(3)
lib.setup(VENDOR, 'male', {
    'skin': (0.86, 0.48, 0.44), 'ham': (0.62, 0.26, 0.10), 'fat': (0.95, 0.85, 0.70), 'clove': (0.16, 0.08, 0.04),
    'bone': (0.92, 0.88, 0.78), 'paper': (0.98, 0.98, 0.96), 'twine': (0.85, 0.78, 0.62), 'pineapple': (0.98, 0.82, 0.25),
    'cherry': (0.85, 0.02, 0.08), 'apple': (0.80, 0.10, 0.06), 'mitt': (0.55, 0.75, 0.35), 'metal': (0.75, 0.75, 0.78),
    'hoof': (0.18, 0.12, 0.10), 'eyes': (0.95, 0.85, 0.2),
})
SPINE = blend_z([(1.6, 'spine_03'), (1.3, 'spine_02'), (1.12, 'spine_01'), (0.95, 'pelvis')])

# ---------------------------------------------------------------- 1. meaty limbs, no torso or head
def beef(co, w):
    a = sum(w.get(k + s, 0) for k in ('upperarm', 'lowerarm') for s in ('_l', '_r'))
    if a > 0:
        dy, dz = co.y - 0.07, co.z - 1.456
        co.y, co.z = 0.07 + dy * (1 + 0.35 * a), 1.456 + dz * (1 + 0.35 * a)
    for s, sx in (('_l', 0.114), ('_r', -0.114)):
        l = w.get('thigh' + s, 0) + w.get('calf' + s, 0) * (0.5 + 0.5 * smooth(0.15, 0.45, co.z))
        if l > 0:
            co.x = sx + (co.x - sx) * (1 + 0.45 * l)
            co.y = 0.04 + (co.y - 0.04) * (1 + 0.45 * l)
lib.reshape(beef)
lib.cull_where(lambda c, w: dom(w) in TORSO | {'neck_01', 'Head', 'clavicle_l', 'clavicle_r'} or (dom(w) in ('thigh_l', 'thigh_r') and c.z > 0.62))
bpy.data.objects.remove(lib.S['eyes']); lib.S['eyes'] = None
lib.boots(0.13, 'hoof')

# ---------------------------------------------------------------- 2. the ham
PROFILE = [(0.50, 0.0), (0.52, 0.16), (0.58, 0.30), (0.70, 0.40), (0.86, 0.45), (1.04, 0.445), (1.22, 0.405),
           (1.40, 0.34), (1.54, 0.26), (1.64, 0.18), (1.71, 0.11), (1.75, 0.06), (1.76, 0.0)]
DEPTH = 0.86  # front-back squash
def radius(z):
    for (z0, r0), (z1, r1) in zip(PROFILE, PROFILE[1:]):
        if z0 <= z <= z1:
            t = (z - z0) / (z1 - z0); t = t * t * (3 - 2 * t) if r1 == 0 or r0 == 0 else t
            return r0 + (r1 - r0) * t
    return 0.0
def surf(a, z, out=0.0):
    """point on the ham: a = angle (0 = front, -Y; +pi/2 = his left, +X)"""
    r = radius(z) + out
    bump = 1 + 0.03 * noise.noise(Vector((math.cos(a) * 2, math.sin(a) * 2, z * 3)))
    return Vector((math.sin(a) * r * bump, -math.cos(a) * r * DEPTH * bump + 0.02 * smooth(1.2, 0.6, z), z))
def normal_at(a, z):
    e = 0.01
    p = surf(a, z); n = (surf(a + e, z) - p).cross(surf(a, z + e) - p)
    return -n.normalized()

hb = bmesh.new(); NA, NZ = 40, 30
zs = [PROFILE[0][0] + (PROFILE[-1][0] - PROFILE[0][0]) * (0.5 - 0.5 * math.cos(math.pi * j / NZ)) for j in range(NZ + 1)]
rows = []
for j, z in enumerate(zs):
    if j in (0, NZ):
        rows.append([hb.verts.new(Vector((0, 0.02 * smooth(1.2, 0.6, z), z)))] * NA); continue
    rows.append([hb.verts.new(surf(i / NA * 2 * math.pi, z)) for i in range(NA)])
for j in range(NZ):
    for i in range(NA):
        a, b, c, d = rows[j][i], rows[j][(i + 1) % NA], rows[j + 1][(i + 1) % NA], rows[j + 1][i]
        vs = [a, b, c, d]; uniq = []
        for v in vs:
            if v not in uniq: uniq.append(v)
        if len(uniq) >= 3: hb.faces.new(uniq)
bmesh.ops.recalc_face_normals(hb, faces=hb.faces)
new_object('ham', hb, SPINE, 'ham')

# the fat cap: a pale rind band around the bottom edge
new_object('rind', lib.band([surf(i / 48 * 2 * math.pi, 0.595, 0.004) for i in range(48)], 0.06, 0.012), SPINE, 'fat')

# cloves at the crossings of the diamond scoring
cl = []
for row in range(9):
    z = 0.74 + row * 0.095
    if z > 1.62: break
    n = max(6, int(radius(z) * 2 * math.pi / 0.1))
    for k in range(n):
        a = (k + 0.5 * (row % 2)) / n * 2 * math.pi
        if row >= 6 and abs(math.sin(a / 2)) < 0.35: continue  # leave the face clear
        p = surf(a, z); nn = normal_at(a, z)
        cl.append(cone_at(p - nn * 0.01, nn, 0.05, 0.011, sides=4))
        cl.append(ball(p + nn * 0.04, 0.014, sub=1))
new_object('cloves', merge(cl), SPINE, 'clove')

# butcher's twine round it, and two strings over the top
tw = []
for z in (0.72, 0.98, 1.24, 1.47):
    tw.append(tube([surf(i / 48 * 2 * math.pi, z, 0.01) for i in range(49)], 0.008, sides=4, close=False))
for a in (math.pi / 2, -math.pi / 2):
    tw.append(tube([surf(a, z, 0.01) for z in [0.6 + 1.1 * t / 16 for t in range(17)]], 0.008, sides=4, close=False))
new_object('twine', merge(tw), SPINE, 'twine')

# pineapple rings with glacé cherry nipples
for sx in (1, -1):
    a = sx * 0.42; z = 1.22
    p = surf(a, z, 0.012); nn = normal_at(a, z)
    new_object('pineapple%d' % sx, torus(p, 0.075, 0.022, axis=nn, seg=20, ring=6), SPINE, 'pineapple')
    new_object('cherry%d' % sx, ball(p + nn * 0.02, 0.032, sub=2), SPINE, 'cherry')

# the face: two glowing clove eyes and an apple stuffed in its mouth
for sx in (1, -1):
    a = sx * 0.22; z = 1.53
    p = surf(a, z); nn = normal_at(a, z)
    new_object('eye%d' % sx, ball(p - nn * 0.012, 0.042, sub=2, squash=(1.2, 1, 0.75)), rigid('spine_03'), 'eyes')
    new_object('brow%d' % sx, cyl(surf(a - sx * 0.16, z + 0.075, 0.005), surf(a + sx * 0.12, z + 0.02, 0.005), 0.018, sides=6), rigid('spine_03'), 'clove')
p = surf(0, 1.37); nn = normal_at(0, 1.37)
new_object('apple', merge([ball(p + nn * 0.01, 0.1, sub=3, squash=(1, 0.95, 0.9)), cyl(p + nn * 0.09, p + nn * 0.13 + Vector((0, 0, 0.03)), 0.008, sides=5)]),
           rigid('spine_03'), 'apple')

# the shank bone out of the top, in a paper frill
top = Vector((0, 0.02, 1.70))
new_object('bone', merge([cyl(top, top + Vector((0, 0.03, 0.26)), 0.05, 0.045, sides=12),
                          ball(top + Vector((0.035, 0.03, 0.29)), 0.055, sub=2), ball(top + Vector((-0.035, 0.03, 0.29)), 0.055, sub=2)]),
           rigid('spine_03'), 'bone')
fr = bmesh.new(); N = 28; lo, hi = [], []
for i in range(N):
    a = i / N * 2 * math.pi; c = top + Vector((0, 0.03 * 0.4, 0.06))
    r0, r1 = 0.055, 0.1
    lo.append(fr.verts.new(c + Vector((math.cos(a) * r0, math.sin(a) * r0, 0))))
    hi.append(fr.verts.new(c + Vector((math.cos(a) * r1, math.sin(a) * r1, 0.11 + (0.035 if i % 2 else 0)))))
for i in range(N):
    fr.faces.new((lo[i], lo[(i + 1) % N], hi[(i + 1) % N], hi[i]))
frill = new_object('frill', fr, rigid('spine_03'), 'paper')
m = frill.modifiers.new('Solidify', 'SOLIDIFY'); m.thickness = 0.006; frill.modifiers.move(1, 0)

# meat thermometer stabbed into its right flank
p = surf(-1.9, 1.15); nn = normal_at(-1.9, 1.15)
tip = p - nn * 0.12; grip = p + nn * 0.22 + Vector((0, 0, 0.12))
new_object('thermometer', merge([cyl(tip, grip, 0.008, sides=6), cyl(grip, grip + (grip - tip).normalized() * 0.02, 0.06, sides=16)]),
           rigid('spine_02'), 'metal')

# ---------------------------------------------------------------- 3. quilted oven mitts
HANDS = ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')
lib.cull_where(lambda c, w: any(dom(w).startswith(h) for h in HANDS))
for s, sx in (('_l', 1), ('_r', -1)):
    h = lib.bone_head('hand' + s)
    g = ball(h + Vector((sx * 0.11, 0.0, 0.0)), 0.075, sub=3, squash=(1.7, 0.75, 1.15))
    t = ball(h + Vector((sx * 0.07, -0.06, 0.02)), 0.032, sub=2, squash=(1.6, 1, 1))
    cuff = cyl(h + Vector((-sx * 0.06, 0, 0)), h + Vector((sx * 0.02, 0, 0)), 0.085, 0.08, sides=14)
    new_object('mitt' + s, merge([g, t, cuff]), rigid('hand' + s), 'mitt')
lib.cull_body()
lib.finish(OUT, 'BEAST')
