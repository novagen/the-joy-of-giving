# Boss of track 4 (Merry or Else, the bakery): The Muffin King.
# "Forty thousand gingerbread men know my name / I baked them an army, I iced them with teeth /
# They march down your street with a barbed-wire wreath / I wired the lights straight into my spine /
# I ate the star from the top of the tree." A hulking gingerbread brute with a bite out of his
# head, a mouth full of iced fangs, gumdrop buttons, a barbed-wire wreath for a collar, fairy
# lights wired down his spine, the tree's star burning through a crack in his belly and a giant
# muffin for a crown.
#   blender -b --python muffinking.py -- <vendor dir> <out .blend>
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector, Matrix, Quaternion, noise
import lib
from lib import gauss, smooth, new_object, rigid, near, ball, cyl, merge, tube, torus, cone_at

argv = sys.argv[sys.argv.index('--') + 1:]
VENDOR, OUT = argv[0], argv[1]
rnd = random.Random(4)
lib.setup(VENDOR, 'male', {
    'skin': (0.62, 0.33, 0.13), 'icing': (0.98, 0.96, 0.92), 'gumred': (0.85, 0.05, 0.12), 'gumgreen': (0.15, 0.65, 0.2),
    'wreath': (0.08, 0.30, 0.10), 'metal': (0.6, 0.6, 0.62), 'wire': (0.1, 0.1, 0.1), 'bulb': (1.0, 0.85, 0.3),
    'star': (1.0, 0.85, 0.15), 'cup': (0.85, 0.15, 0.20), 'muffin': (0.55, 0.30, 0.12), 'gold': (0.9, 0.7, 0.15), 'eyes': (1.0, 0.1, 0.05),
})
B = lib.bone_head

# ---------------------------------------------------------------- 1. the cookie body (metaballs)
mb = bpy.data.metaballs.new('cookie'); mb.resolution = 0.025; mb.render_resolution = 0.025; mb.threshold = 0.25
mbo = bpy.data.objects.new('cookie_mb', mb); bpy.context.scene.collection.objects.link(mbo)
def el(kind, co, r, a=None, b=None, size=(1, 1, 1), neg=False):
    e = mb.elements.new(type=kind); e.radius = r; e.use_negative = neg
    if co is not None: e.co = co
    if kind == 'CAPSULE':
        d = b - a; e.co = (a + b) / 2; e.size_x = d.length / 2
        e.rotation = Vector((1, 0, 0)).rotation_difference(d.normalized())
    if kind == 'ELLIPSOID':
        e.size_x, e.size_y, e.size_z = size
    return e
el('ELLIPSOID', Vector((0, 0.03, 1.16)), 0.6, size=(0.82, 0.55, 0.95))   # barrel chest and gut
el('ELLIPSOID', Vector((0, 0.03, 1.40)), 0.5, size=(1.05, 0.55, 0.6))   # big shoulders
el('CAPSULE', None, 0.2, a=Vector((0, 0.03, 1.5)), b=Vector((0, 0.02, 1.62)))  # neck
el('ELLIPSOID', Vector((0, 0.01, 1.80)), 0.4, size=(0.95, 0.62, 0.92))  # round head
el('BALL', Vector((-0.28, 0.0, 2.08)), 0.17, neg=True)                    # a bite out of the head
for s, sx in (('_l', 1), ('_r', -1)):
    el('CAPSULE', None, 0.19, a=B('upperarm' + s) + Vector((-sx * 0.03, 0, 0)), b=B('hand' + s))
    el('ELLIPSOID', B('hand' + s) + Vector((sx * 0.1, -0.005, 0)), 0.21, size=(1.1, 0.75, 1.0))  # mitten hands
    el('CAPSULE', None, 0.2, a=B('thigh' + s) + Vector((sx * 0.07, 0, 0.0)), b=B('foot' + s) + Vector((sx * 0.06, -0.02, 0.1)))
    el('ELLIPSOID', B('foot' + s) + Vector((sx * 0.06, -0.07, 0.04)), 0.21, size=(0.85, 1.3, 0.6))      # stumpy feet
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
cm = bpy.data.meshes.new_from_object(mbo.evaluated_get(dg))
bpy.data.objects.remove(mbo)
bm = bmesh.new(); bm.from_mesh(cm)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
for v in bm.verts:  # flat feet on the floor, a lumpy baked surface
    if v.co.z < 0.0: v.co.z = 0.0
    v.co += v.normal * 0.006 * noise.noise(v.co * 18) if v.normal.length else Vector()
bm.normal_update()
# skin weights: nearest bone segments (the cookie's limbs are fat capsules round the bones)
cookie_w = lib.segment_weights(['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head',
                                'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r',
                                'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r'])
cookie = new_object('cookie', bm, cookie_w, 'skin', part=False)
bpy.context.view_layer.update()
#print('ray test', cookie.ray_cast(Vector((0, -1, 1.2)), Vector((0, 1, 0)))[:2], cookie.matrix_world.to_translation(), lib.S['arm'].matrix_world.to_euler())

# ---------------------------------------------------------------- 2. icing, teeth, eyes, buttons
def on_cookie(p, d):
    """the cookie's surface seen from p along d, cast from inside the body outwards: (point, normal)"""
    inside = Vector((p.x, 0.02, p.z)) if abs(d.y) > 0.5 else Vector((p.x, p.y, 1.75))
    ok, loc, nrm, _ = cookie.ray_cast(inside, -d)
    if not ok: raise RuntimeError('missed the cookie at %s' % p)
    return loc, (nrm if nrm.dot(d) < 0 else -nrm)
def squiggle(c, R, axis, waves=7, amp=0.02, r=0.012, n=60):
    a = axis.normalized(); u = a.orthogonal().normalized(); v = a.cross(u)
    return tube([c + (u * math.cos(t) + v * math.sin(t)) * R + a * amp * math.sin(waves * t) for t in [i / n * 2 * math.pi for i in range(n + 1)]], r, sides=5, close=False)
ic = []
for s, sx in (('_l', 1), ('_r', -1)):
    ic.append(squiggle(B('hand' + s) - Vector((sx * 0.05, 0, 0)), 0.15, Vector((1, 0, 0)), amp=0.025))   # wrists
    ic.append(squiggle(Vector((sx * 0.175, 0.03, 0.3)), 0.145, Vector((0, 0, 1)), amp=0.025))  # ankles
new_object('icing_cuffs', merge(ic[:2]), lambda co: near(co, 6), 'icing')
new_object('icing_ankles', merge(ic[2:]), lambda co: near(co, 6), 'icing')
# angry icing brows and a mouth crammed with iced fangs
hd = []
for sx in (1, -1):
    pa, _ = on_cookie(Vector((sx * 0.16, -1, 1.93)), Vector((0, 1, 0))); pb, _ = on_cookie(Vector((sx * 0.04, -1, 1.88)), Vector((0, 1, 0)))
    hd.append(tube([pa + Vector((0, -0.01, 0)), (pa + pb) / 2 + Vector((0, -0.02, 0.01)), pb + Vector((0, -0.01, 0))], 0.017, sides=5))
    pe, ne = on_cookie(Vector((sx * 0.095, -1, 1.86)), Vector((0, 1, 0)))
    new_object('eye%d' % sx, ball(pe + ne * 0.005, 0.038, sub=2, squash=(1.1, 0.6, 0.8)), rigid('Head'), 'eyes')
mouth = []
for i in range(11):
    t = i / 10; x = -0.15 + 0.30 * t; z = 1.73 + 0.035 * math.cos((t - 0.5) * math.pi) - 0.02
    p, n = on_cookie(Vector((x, -1, z)), Vector((0, 1, 0)))
    mouth.append(p + n * 0.008)
    hd.append(cone_at(p + Vector((0, 0, 0.012)), Vector((0, -0.25, -1)).normalized(), 0.055, 0.014, sides=5))   # upper fangs
    if i % 2: hd.append(cone_at(p - Vector((0, 0, 0.05)), Vector((0, -0.25, 1)).normalized(), 0.04, 0.012, sides=5))  # lower fangs
hd.append(tube(mouth, 0.012, sides=5, close=False))
new_object('face_icing', merge(hd), rigid('Head'), 'icing')
# gumdrop buttons
for i, (z, m) in enumerate(((1.36, 'gumred'), (1.22, 'gumgreen'), (1.08, 'gumred'))):
    p, n = on_cookie(Vector((0, -1, z)), Vector((0, 1, 0)))
    new_object('gumdrop%d' % i, ball(p + n * 0.02, 0.05, sub=2, squash=(1, 1, 1)), lib.blend_z([(1.3, 'spine_03'), (1.1, 'spine_02'), (1.0, 'spine_01')]), m)
# the star from the top of the tree, burning in his gut
p, n = on_cookie(Vector((0.08, -1, 0.96)), Vector((0, 1, 0)))
st = bmesh.new(); ctr = st.verts.new(p + n * 0.02); rim = []
for k in range(10):
    a = k / 10 * 2 * math.pi; r = 0.09 if k % 2 == 0 else 0.04
    rim.append(st.verts.new(p + Vector((math.sin(a) * r, 0, math.cos(a) * r)) + n * 0.0))
for k in range(10): st.faces.new((ctr, rim[k], rim[(k + 1) % 10]))
star = new_object('star', st, rigid('spine_01'), 'star')
m = star.modifiers.new('Solidify', 'SOLIDIFY'); m.thickness = 0.02; star.modifiers.move(1, 0)

# ---------------------------------------------------------------- 3. barbed-wire wreath, fairy lights
nc = Vector((0, 0.03, 1.56))
wr = [torus(nc, 0.2, 0.05, seg=24, ring=8)]
for i in range(40):  # holly leaves sticking out
    a = i / 40 * 2 * math.pi; d = Vector((math.cos(a), math.sin(a), 0))
    wr.append(ball(nc + d * 0.22 + Vector((0, 0, rnd.uniform(-0.03, 0.04))), 0.04, sub=1, squash=(1, 0.4, 0.6)))
new_object('wreath', merge(wr), lambda co: {'neck_01': 0.5, 'spine_03': 0.5}, 'wreath')
bw = [tube([nc + Vector((math.cos(t) * (0.2 + 0.055 * math.cos(t * 9)), math.sin(t) * (0.2 + 0.055 * math.cos(t * 9)), 0.055 * math.sin(t * 9))) for t in [i / 140 * 2 * math.pi for i in range(141)]], 0.005, sides=4, close=False)]
for i in range(26):
    t = i / 26 * 2 * math.pi; d = Vector((math.cos(t), math.sin(t), 0))
    bw.append(cone_at(nc + d * 0.25, (d + Vector((0, 0, rnd.uniform(-0.6, 0.6)))).normalized(), 0.05, 0.008, sides=4))
new_object('barbed_wire', merge(bw), lambda co: {'neck_01': 0.5, 'spine_03': 0.5}, 'metal')
# fairy lights wired down his spine: a cable stapled in, bulbs every hand's width
cable, bulbs = [], []
for i in range(13):
    z = 1.62 - i * 0.065
    p, n = on_cookie(Vector((0.03 * math.sin(i * 1.3), 1, z)), Vector((0, -1, 0)))
    cable.append(p + n * 0.01)
    if i % 2 == 0: bulbs.append((p, n))
new_object('cable', tube(cable, 0.008, sides=4, close=False), lambda co: near(co, 6), 'wire')
for j, (p, n) in enumerate(bulbs):
    d = (n + Vector((0.3 * (1 if j % 2 else -1), 0, 0.2))).normalized()
    new_object('bulb%d' % j, merge([cyl(p, p + d * 0.03, 0.012, sides=6), ball(p + d * 0.06, 0.022, sub=1, squash=(1, 1, 1.3))]), lambda co: near(co, 6), 'bulb')

# ---------------------------------------------------------------- 4. the muffin crown
top, _ = on_cookie(Vector((0.05, 0.0, 3)), Vector((0, 0, -1)))
tilt = Matrix.Rotation(math.radians(14), 3, 'Y')
def place(v): return top + Vector((0, 0, -0.07)) + tilt @ v
cup = bmesh.new(); N = 24; lo, hi = [], []
for i in range(N):
    a = i / N * 2 * math.pi; rr = 1 + (0.05 if i % 2 else 0)
    lo.append(cup.verts.new(place(Vector((math.cos(a) * 0.12 * rr, math.sin(a) * 0.12 * rr, -0.02)))))
    hi.append(cup.verts.new(place(Vector((math.cos(a) * 0.16 * rr, math.sin(a) * 0.16 * rr, 0.13)))))
for i in range(N): cup.faces.new((lo[i], lo[(i + 1) % N], hi[(i + 1) % N], hi[i]))
cup.faces.new(list(reversed(lo)))
new_object('muffin_cup', cup, rigid('Head'), 'cup')
dome = ball(Vector((0, 0, 0)), 0.2, sub=3, squash=(1, 1, 0.6), bumpy=0.18, seed=7)
bmesh.ops.transform(dome, verts=dome.verts, matrix=Matrix.Translation(place(Vector((0, 0, 0.15)))) @ tilt.to_4x4())
new_object('muffin_top', dome, rigid('Head'), 'muffin')
cr = []
for k in range(7):  # a little gold crown stuck in the muffin
    a = k / 7 * 2 * math.pi
    cr.append(cone_at(place(Vector((math.cos(a) * 0.09, math.sin(a) * 0.09, 0.24))), tilt @ Vector((0, 0, 1)), 0.1, 0.03, sides=4))
cr.append(cyl(place(Vector((0, 0, 0.22))), place(Vector((0, 0, 0.27))), 0.1, sides=16))
new_object('crown', merge(cr), rigid('Head'), 'gold')

# ---------------------------------------------------------------- 5. swap the human body for the cookie
bpy.data.objects.remove(lib.S['eyes']); lib.S['eyes'] = None
old = lib.S['body']; bpy.data.objects.remove(old)
cookie.name = 'Body'; lib.S['body'] = cookie
lib.finish(OUT, 'MUFFINKING')
