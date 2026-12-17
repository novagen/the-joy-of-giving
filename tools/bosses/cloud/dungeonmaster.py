# Boss of track 5 (Mrs Claus - Queen of the Night, the dungeon): Mrs Claus herself.
# "I've got a whip made of tinsel and a throne made of toys ... in a black leather apron, making
# naughty elves pay ... a belt full of bells." A stern grey-haired granny dominatrix: white bun and
# granny glasses under a Santa hat, spiked collar, black leather corset with fur trim, red
# latex pencil skirt under a leather apron, opera gloves, thigh-high heeled boots, a belt of jingle bells and a cat-o'-nine-tails of
# tinsel in her right hand.
#   blender -b --python dungeonmaster.py -- <vendor dir> <out .blend>
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector, Matrix
import lib
from lib import gauss, smooth, dominant as dom, TORSO, shell, new_object, rigid, near, ball, cyl, merge, tube, torus, cone_at

argv = sys.argv[sys.argv.index('--') + 1:]
VENDOR, OUT = argv[0], argv[1]
rnd = random.Random(5)
lib.setup(VENDOR, 'female', {
    'skin': (0.90, 0.72, 0.62), 'leather': (0.04, 0.04, 0.05), 'boots': (0.03, 0.03, 0.04), 'fur': (0.95, 0.93, 0.90),
    'red': (0.65, 0.02, 0.06), 'hair': (0.88, 0.88, 0.90), 'hat': (0.70, 0.03, 0.05), 'metal': (0.75, 0.75, 0.78),
    'gold': (0.88, 0.68, 0.18), 'tinsel': (0.85, 0.10, 0.15), 'glasses': (0.7, 0.6, 0.3), 'apron': (0.06, 0.05, 0.05),
}, eyebrows=True)
B = lib.bone_head

# ---------------------------------------------------------------- 1. body: a bit fuller, older
def shape(co, w):
    torso = sum(w.get(k, 0) for k in TORSO)
    side = gauss((co.z - 1.0) / 0.12) * torso
    co.x *= 1 + 0.08 * side
    hip = gauss((co.z - 0.9) / 0.1) * (w.get('pelvis', 0) + 0.6 * w.get('thigh_l', 0) + 0.6 * w.get('thigh_r', 0))
    co.x *= 1 + 0.08 * hip
lib.reshape(shape)

# ---------------------------------------------------------------- 2. leather
LEGS = ('thigh_l', 'thigh_r')
def corset_keep(co, w):
    d = dom(w)
    if d in TORSO and 0.86 < co.z < 1.40: return True
    return False
corset = shell('corset', corset_keep, 0.008, 'leather', solid=0.006, cull_body=True)
# fur trim round the top of the corset (the bottom is under the belt)
bm = bmesh.new(); bm.from_mesh(corset.data); bm.normal_update()
fur = []; acc = 0
for e in bm.edges:
    if not e.is_boundary: continue
    p = (e.verts[0].co + e.verts[1].co) / 2
    if p.z < 1.3: continue
    acc += e.calc_length()
    if acc < 0.022: continue
    acc = 0; n = (e.verts[0].normal + e.verts[1].normal).normalized()
    fur.append(ball(p + n * 0.012, rnd.uniform(0.018, 0.024), sub=1, bumpy=0.15, seed=len(fur)))
new_object('corset_fur', merge(fur), lambda co: near(co, 4), 'fur')
# opera gloves to above the elbow
GL = ('upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r')
shell('gloves', lambda co, w: (dom(w) in GL or any(dom(w).startswith(f) for f in ('index', 'middle', 'ring', 'pinky', 'thumb'))) and abs(co.x) > 0.3,
      0.005, 'leather', cull_body=True)
# thigh-high boots
BOOT = ('thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r')
def boot_post(co):
    if co.z < 0.03: co = Vector((co.x, co.y, -0.015))
    return co
shell('boots', lambda co, w: dom(w) in BOOT and co.z < 0.70, lambda co: 0.012 + 0.008 * smooth(0.2, 0.0, co.z), 'boots', cull_body=True, post=boot_post)
for s, sx in (('_l', 1), ('_r', -1)):  # stiletto heels and a red sole edge
    f = B('foot' + s)
    new_object('heel' + s, cyl(Vector((f.x, f.y + 0.04, 0.0)), Vector((f.x, f.y + 0.03, -0.11)), 0.02, 0.008, sides=8), rigid('foot' + s), 'red')
# Lift the whole character by the heel height later in the game (the loader puts the lowest point on the floor).

# leather apron hanging from the belt, split up the middle so the legs can move
ap = bmesh.new()
for half, (bone, sx) in enumerate((('thigh_l', 1), ('thigh_r', -1))):
    rows = []
    for j in range(9):
        t = j / 8; z = 0.97 - 0.40 * t
        row = []
        for i in range(5):
            u = i / 4; x = sx * (0.005 + 0.15 * u * (1 + 0.1 * t))
            # find the body front at this spot and hang 3 cm in front of it
            ys = [v.co.y for v in lib.S['me'].vertices if abs(v.co.x - x) < 0.03 and abs(v.co.z - z) < 0.03]
            y = (min(ys) if ys else -0.12) - 0.035 - 0.03 * t
            row.append(ap.verts.new(Vector((x, y, z))))
        rows.append(row)
    for j in range(8):
        for i in range(4):
            q = (rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i])
            ap.faces.new(q if sx > 0 else tuple(reversed(q)))
def apron_w(co):
    t = smooth(0.95, 0.6, co.z); b = 'thigh_l' if co.x > 0 else 'thigh_r'
    return {'pelvis': 1 - t, b: t} if t < 1 else {b: 1.0}
apron = new_object('apron', ap, apron_w, 'apron')
m = apron.modifiers.new('Solidify', 'SOLIDIFY'); m.thickness = 0.008; apron.modifiers.move(1, 0)

# a red latex pencil skirt to the knee, under the apron
waist = lib.ring_around(0.98, 0.012, n=40, bones=set(TORSO) | {'thigh_l', 'thigh_r'})
hips = lib.ring_around(0.84, 0.02, n=40, bones={'pelvis', 'thigh_l', 'thigh_r'})
hem = lib.ring_around(0.56, 0.035, n=40, bones={'thigh_l', 'thigh_r', 'calf_l', 'calf_r'})
sk = bmesh.new(); rings = []
for j in range(9):
    t = j / 8
    ring = []
    for a_, h_, m_ in zip(waist, hips, hem):
        p = a_.lerp(h_, t / 0.4) if t < 0.4 else h_.lerp(m_, (t - 0.4) / 0.6)
        ring.append(sk.verts.new(p))
    rings.append(ring)
for j in range(8):
    for i in range(40):
        sk.faces.new((rings[j][i], rings[j + 1][i], rings[j + 1][(i + 1) % 40], rings[j][(i + 1) % 40]))
def skirt_w(co):
    t = smooth(0.95, 0.62, co.z); side = smooth(-0.06, 0.06, co.x)
    return {'pelvis': 1 - t + 1e-3, 'thigh_l': t * side, 'thigh_r': t * (1 - side)}
skirt = new_object('skirt', sk, skirt_w, 'red')
m = skirt.modifiers.new('Solidify', 'SOLIDIFY'); m.thickness = 0.006; skirt.modifiers.move(1, 0)
lib.cull_where(lambda c, w: 0.6 < c.z < 0.95 and dom(w) in ('pelvis', 'thigh_l', 'thigh_r'))

# belt full of bells
belt = lib.ring_around(0.97, 0.03, n=40, bones=set(TORSO) | {'thigh_l', 'thigh_r'})
new_object('belt', lib.band(belt, 0.045, 0.01), lambda co: near(co, 4), 'red')
bells = []
for i, p in enumerate(belt):
    if i % 3: continue
    o = Vector((p.x, p.y - 0.02, 0)).normalized()
    c = p + o * 0.035 + Vector((0, 0, -0.035))
    bells.append(ball(c, 0.022, sub=2)); bells.append(torus(c + Vector((0, 0, 0.022)), 0.007, 0.003, seg=6, ring=3))
new_object('bells', merge(bells), rigid('pelvis'), 'gold')

# ---------------------------------------------------------------- 3. collar, hair, glasses, hat
col = lib.ring_around(1.49, 0.012, n=28, bones={'neck_01', 'Head'})
new_object('collar', lib.band(col, 0.04, 0.01), lambda co: {'neck_01': 1.0}, 'leather')
sp = []
for i, p in enumerate(col):
    o = Vector((p.x, p.y, 0)).normalized()
    if o.y > 0.3: continue   # spikes round the front and sides
    sp.append(cone_at(p + o * 0.01, o, 0.035, 0.009, sides=5))
fr = col[0] + Vector((0, -0.02, -0.04))
sp.append(torus(fr, 0.022, 0.006, axis=Vector((0, 1, 0)), seg=12, ring=4))   # the leash ring
new_object('collar_spikes', merge(sp), lambda co: {'neck_01': 1.0}, 'metal')

HC = Vector((0, 0.005, 1.665))
shell('scalp', lambda co, w: dom(w) == 'Head' and (co.z > 1.70 or (co.y > 0.0 and co.z > 1.58) or (abs(co.x) > 0.06 and co.z > 1.65 and co.y > -0.04)),
      0.01, 'hair')
bun = [ball(Vector((0, 0.10, 1.70)), 0.075, sub=2, bumpy=0.1)]
for k in range(5):   # a few wisps
    a = k / 5 * 2 * math.pi
    bun.append(tube([Vector((0, 0.1, 1.70)) + Vector((math.cos(a) * 0.06, 0.03, math.sin(a) * 0.06)) * s for s in (0.6, 1.0, 1.2)], 0.012, sides=4))
new_object('bun', merge(bun), rigid('Head'), 'hair')
gl = []
for sx in (1, -1):
    gl.append(torus(Vector((sx * 0.035, -0.095, 1.655)), 0.026, 0.0035, axis=Vector((0, 1, 0)), seg=16, ring=4))
    gl.append(tube([Vector((sx * 0.061, -0.095, 1.66)), Vector((sx * 0.075, -0.05, 1.665)), Vector((sx * 0.078, 0.0, 1.66))], 0.003, sides=4))
gl.append(tube([Vector((0.009, -0.1, 1.66)), Vector((0, -0.104, 1.663)), Vector((-0.009, -0.1, 1.66))], 0.003, sides=4))
new_object('glasses', merge(gl), rigid('Head'), 'glasses')
lib.santa_hat(HC, 0.112, rnd=rnd, droop=0.9, tilt=0.06)

# ---------------------------------------------------------------- 4. the tinsel cat-o'-nine-tails, right hand
h = B('hand_r') + Vector((-0.06, -0.015, -0.01))
grip0, grip1 = h + Vector((0.02, 0, 0)), h + Vector((-0.12, 0, 0))
parts = [cyl(grip0, grip1, 0.017, sides=8), ball(grip0 + Vector((0.01, 0, 0)), 0.024, sub=1)]
tails = []
for k in range(9):
    a = k / 9 * 2 * math.pi
    pts = []
    for i in range(8):
        t = i / 7
        pts.append(grip1 + Vector((-0.45 * t, 0.025 * math.cos(a) * (1 + 3 * t), 0.025 * math.sin(a) * (1 + 3 * t) - 0.12 * t * t)))
    tails.append(tube(pts, lambda t: 0.012 * (1 - 0.5 * t), sides=4))
    for i in range(1, 8):   # tinsel fluff along each tail
        tails.append(ball(pts[i] + Vector((0, rnd.uniform(-0.01, 0.01), rnd.uniform(-0.01, 0.01))), 0.016, sub=1, bumpy=0.4, seed=k * 10 + i))
new_object('whip_grip', merge(parts), rigid('hand_r'), 'leather')
new_object('whip_tails', merge(tails), rigid('hand_r'), 'tinsel')

lib.cull_body()
lib.finish(OUT, 'MRSCLAUS')
