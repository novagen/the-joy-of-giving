# Boss of track 2 (The Joy of Giving, the mall): Mall Santa, Back From Break.
# A sagging, sweaty, half-drunk mall Santa: open jacket over a huge hairy gut, trousers sliding
# down at the back, fake beard yanked under his chin, boxing gloves ("IT'S A BOXING GLOVE FROM
# FUCKING ME") and a bottle of glögg in the back pocket.
#   blender -b --python mallsanta.py -- <vendor dir> <out .blend>
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
from mathutils import Vector, Matrix
import lib
from lib import gauss, smooth, dominant as dom, TORSO, shell, new_object, rigid, near, ball, cyl, box, merge, tube

argv = sys.argv[sys.argv.index('--') + 1:]
VENDOR, OUT = argv[0], argv[1]
rnd = random.Random(2)
lib.setup(VENDOR, 'male', {
    'skin': (0.85, 0.58, 0.46), 'jacket': (0.72, 0.04, 0.05), 'fur': (0.93, 0.91, 0.86), 'trousers': (0.66, 0.04, 0.05),
    'boots': (0.03, 0.03, 0.03), 'leather': (0.05, 0.04, 0.04), 'glove': (0.80, 0.06, 0.06), 'gold': (0.85, 0.65, 0.15),
    'beard': (0.96, 0.95, 0.92), 'hat': (0.72, 0.04, 0.05), 'bottle': (0.15, 0.30, 0.12), 'elastic': (0.9, 0.9, 0.9),
})

# ---------------------------------------------------------------- 1. the body: a gut for the ages
def fatten(co, w):
    torso = sum(w.get(k, 0) for k in TORSO)
    front = smooth(0.06, -0.10, co.y)
    bel = gauss((co.z - 1.06) / 0.19) * gauss(co.x / 0.21) * front * torso
    co.y -= 0.32 * bel
    co.z -= 0.07 * bel * smooth(1.2, 0.95, co.z)  # it sags
    for sx in (0.09, -0.09):  # moobs
        co.y -= 0.045 * gauss((co.x - sx) / 0.07) * gauss((co.z - 1.33) / 0.07) * front * torso
    side = gauss((co.z - 1.05) / 0.2) * torso
    co.x *= 1 + 0.24 * side
    co.y = 0.02 + (co.y - 0.02) * (1 + 0.14 * side)
    butt = gauss((co.z - 0.88) / 0.1) * smooth(0.02, 0.12, co.y) * (w.get('pelvis', 0) + 0.5 * w.get('thigh_l', 0) + 0.5 * w.get('thigh_r', 0))
    co.y += 0.04 * butt
    neck = w.get('neck_01', 0) + 0.5 * w.get('Head', 0) * smooth(1.62, 1.56, co.z)
    if neck > 0:
        co.x *= 1 + 0.25 * neck
        co.y = 0.03 + (co.y - 0.03) * (1 + 0.2 * neck)
    a = sum(w.get(k + s, 0) for k in ('upperarm', 'lowerarm') for s in ('_l', '_r'))
    if a > 0:
        dy, dz = co.y - 0.07, co.z - 1.456
        co.y, co.z = 0.07 + dy * (1 + 0.22 * a), 1.456 + dz * (1 + 0.22 * a)
    for s, sx in (('_l', 0.114), ('_r', -0.114)):
        l = w.get('thigh' + s, 0) + 0.6 * w.get('calf' + s, 0)
        if l > 0:
            co.x = sx + (co.x - sx) * (1 + 0.16 * l)
            co.y = 0.04 + (co.y - 0.04) * (1 + 0.16 * l)
lib.smooth_body(lambda co, w: sum(w.get(k, 0) for k in TORSO) > 0.5 and co.y < 0.0 and 0.95 < co.z < 1.42, 0.6, 12)
lib.reshape(fatten)
lib.smooth_body(lambda co, w: sum(w.get(k, 0) for k in TORSO) > 0.3 and 0.85 < co.z < 1.42, 0.5, 4)

# ---------------------------------------------------------------- 2. clothes cut from the body
LEG = ('pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'spine_01')
def pants_top(co):  # under the gut at the front, builder's crack at the back
    return 0.94 - 0.075 * smooth(-0.02, 0.12, co.y)
shell('trousers', lambda co, w: 0.2 < co.z < pants_top(co) and dom(w) in LEG,
      lambda co: 0.016 + 0.015 * smooth(0.7, 0.35, co.z), 'trousers', cull_body=True)
belt_pts = lib.ring_around(0, 0.03, zfn=lambda a: pants_top(Vector((0, -math.cos(a) * 0.2, 0))) - 0.02, n=36, bones=set(LEG))
new_object('belt', lib.band(belt_pts, 0.05, 0.012), lambda co: near(co, 4), 'leather')
lib.boots(0.30)

JACKET = TORSO | {'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'neck_01'}
def jacket_keep(co, w):
    d = dom(w)
    if d not in JACKET or co.z < 1.0: return False
    if d == 'neck_01' and co.z > 1.53: return False
    if abs(co.x) > 0.64: return False  # cuffs end at the wrist
    if co.y < 0.03 and abs(co.x) < 0.27 and co.z < 1.5:  # wide open front: the gut and moobs hang out
        return abs(co.x) > 0.13 + 0.14 * smooth(1.42, 1.08, co.z)
    return True
jacket = shell('jacket', jacket_keep, lambda co: 0.022 + 0.012 * smooth(1.3, 1.05, co.z), 'jacket', solid=0.012, cull_body=True)

# fur trim along every open edge of the jacket (front opening, hem, cuffs, collar)
bm = bmesh.new(); bm.from_mesh(jacket.data); bm.normal_update()
fur = []; acc = 0
for e in bm.edges:
    if not e.is_boundary: continue
    acc += e.calc_length()
    if acc < 0.028: continue
    acc = 0
    p = (e.verts[0].co + e.verts[1].co) / 2; n = (e.verts[0].normal + e.verts[1].normal).normalized()
    fur.append(ball(p + n * 0.02, rnd.uniform(0.026, 0.034), sub=1, bumpy=0.15, seed=len(fur)))
new_object('jacket_fur', merge(fur), lambda co: lib.near(co, 4), 'fur')

# gold buckle on the belt, under the gut
new_object('buckle', box(belt_pts[0] + Vector((0, -0.012, 0)), (0.12, 0.02, 0.075)), rigid('pelvis'), 'gold')

# ---------------------------------------------------------------- 3. boxing gloves instead of hands
HANDS = ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')
lib.cull_where(lambda c, w: any(dom(w).startswith(h) for h in HANDS))
for s, sx in (('_l', 1), ('_r', -1)):
    h = lib.bone_head('hand' + s)
    g = ball(h + Vector((sx * 0.085, -0.01, 0.0)), 0.085, sub=3, squash=(1.25, 1.05, 1.0))
    t = ball(h + Vector((sx * 0.07, -0.08, 0.01)), 0.035, sub=2, squash=(1.5, 1, 1))
    new_object('glove' + s, merge([g, t]), rigid('hand' + s), 'glove')
    cuff = cyl(h + Vector((-sx * 0.02, 0, 0)), h + Vector((sx * 0.05, 0, 0)), 0.07, 0.075, sides=14)
    new_object('cuff' + s, cuff, rigid('hand' + s), 'fur')
lib.cull_body()

# ---------------------------------------------------------------- 4. head: hat, fake beard yanked down
HC = Vector((0, 0.005, 1.70))
lib.santa_hat(HC, 0.13, rnd=rnd, droop=1.2)
locks = []
rot = Matrix.Rotation(math.radians(-14), 3, 'Y')  # hangs askew towards his right
pivot = Vector((0, -0.08, 1.56))
for i in range(70):
    x = rnd.uniform(-0.085, 0.085)
    root = Vector((x, -0.10 - 0.03 * gauss(x / 0.06), 1.555 + rnd.uniform(-0.01, 0.02) - 0.15 * x * x))
    length = 0.16 + 0.12 * gauss(x / 0.05)
    pts = []
    for k in range(6):
        t = k / 5
        p = root + Vector((-x * 0.3 * t, -0.04 * t - 0.03 * math.sin(t * 3), -length * t))
        p += Vector((math.sin(t * 9 + i), 0, 0)) * 0.008
        pts.append(pivot + rot @ (p - pivot))
    locks.append(tube(pts, lambda t: 0.022 * (1 - 0.7 * t) + 0.004, sides=4))
new_object('beard', merge(locks), lambda co: {'Head': 0.6, 'neck_01': 0.4}, 'beard')
# the elastic, from the beard up over the ears
for sx in (1, -1):
    a = pivot + rot @ (Vector((sx * 0.085, -0.10, 1.56)) - pivot)
    pts = [a.lerp(Vector((sx * 0.105, 0.0, 1.69)), t) + Vector((0, 0.02 * math.sin(t * 3.1), 0)) for t in (0, 0.25, 0.5, 0.75, 1)]
    new_object('elastic' + str(sx), tube(pts, 0.005, sides=4), rigid('Head'), 'elastic')

# ---------------------------------------------------------------- 5. glögg bottle in the back pocket
b0 = Vector((0.09, 0.2, 0.78)); b1 = Vector((0.11, 0.22, 0.98))
bottle = merge([cyl(b0, b1, 0.04, sides=12), cyl(b1, b1 + Vector((0.01, 0.01, 0.06)), 0.04, 0.015, sides=12),
                cyl(b1 + Vector((0.01, 0.01, 0.06)), b1 + Vector((0.015, 0.015, 0.12)), 0.014, sides=8)])
new_object('bottle', bottle, rigid('pelvis'), 'bottle')

lib.finish(OUT, 'MALLSANTA')
