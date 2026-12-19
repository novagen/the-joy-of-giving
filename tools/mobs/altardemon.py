# Altar Demon: crawled out from under the church altar wearing the priest's vestments. A hulking
# black-red demon (the superhero muscles kept), big ram horns, a gold-trimmed purple chasuble and a
# stole, a loincloth, cloven hooves, a smoking censer on a chain.
#   blender -b --python altardemon.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(904)
lib.setup(VENDOR, 'male', {
    'skin': (0.35, 0.06, 0.05), 'chasuble': (0.35, 0.08, 0.45), 'gold': (0.88, 0.68, 0.18), 'cloth': (0.15, 0.10, 0.08),
    'horn': (0.15, 0.12, 0.10), 'hoof': (0.08, 0.06, 0.05), 'metal': (0.60, 0.55, 0.40), 'ember': (1.0, 0.4, 0.05),
}, eyebrows=False)
# chasuble: a poncho-like vestment, front and back panels down to the knees, open at the sides
def keep(co, w):
    d = dom(w) or ''
    return d in lib.TORSO | {'clavicle_l', 'clavicle_r', 'neck_01'} and co.z < 1.52 and abs(co.x) < 0.24
folk.shell('chasuble', keep, 0.03, 'chasuble', cull_body=False)
for sy, nm in ((-1, 'front'), (1, 'back')):
    bm = __import__('bmesh').new(); rows = []
    for j in range(6):
        t = j / 5; z = 0.95 - 0.45 * t
        rows.append([bm.verts.new(Vector((x * (1 + 0.15 * t), sy * (0.16 + 0.04 * t), z))) for x in (-0.24, -0.08, 0.08, 0.24)])
    for j in range(5):
        for i in range(3):
            q = (rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i])
            bm.faces.new(q if sy < 0 else tuple(reversed(q)))
    o = new_object('chasuble_' + nm, bm, lambda co: {'pelvis': 1.0 - smooth(0.9, 0.5, co.z) * 0.6, 'spine_01': smooth(0.9, 0.5, co.z) * 0.6 + 1e-3}, 'chasuble')
    m = o.modifiers.new('Solidify', 'SOLIDIFY'); m.thickness = 0.01; o.modifiers.move(1, 0)
loin = lib.ring_around(0.95, 0.02, n=30)
new_object('belt', lib.band(loin, 0.05, 0.012), lambda co: near(co, 4), 'gold')
folk.trousers('cloth', top=0.98, bottom=0.82, loose=0.012, flare=0.0)
# cloven hooves
folk.shell('hooves', lambda co, w: co.z < 0.14 and dom(w) in ('foot_l', 'foot_r', 'ball_l', 'ball_r', 'calf_l', 'calf_r'), 0.03, 'hoof', cull_body=True,
           post=lambda co: Vector((co.x, co.y, -0.02)) if co.z < 0.03 else co)
# ram horns curling back
for sx in (1, -1):
    pts = []
    for k in range(12):
        t = k / 11; a = t * 4.2
        pts.append(Vector((sx * (0.07 + 0.06 * t + 0.03 * math.sin(a)), -0.02 + 0.09 * math.sin(a) * (1 - 0.3 * t), 1.74 + 0.07 * math.cos(a) - 0.05 * t)))
    new_object('horn%d' % sx, tube(pts, lambda t: 0.035 * (1 - 0.75 * t) + 0.005, sides=8), rigid('Head'), 'horn')
# censer swinging on a chain from the left hand
g = folk.hand_grip('_l')
ch = [g + Vector((0.04 + 0.03 * k, 0, 0)) for k in range(8)]
new_object('censer_chain', lib.chain(ch, 0.022), rigid('hand_l'), 'metal')
c = ch[-1] + Vector((0.07, 0, 0))
new_object('censer', merge([ball(c, 0.06, sub=2, squash=(1.2, 1, 1)), lib.cone_at(c + Vector((0.05, 0, 0)), Vector((1, 0, 0)), 0.05, 0.04, sides=8)]), rigid('hand_l'), 'gold')
new_object('embers', ball(c + Vector((-0.02, -0.04, 0)), 0.02, sub=1), rigid('hand_l'), 'ember')
lib.cull_body()
lib.finish(OUT, 'ALTARDEMON')
