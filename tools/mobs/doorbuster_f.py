# The Doorbuster (she): flattens anyone between her and the last air fryer. A big woman in a
# purple quilted gilet over leopard print, leggings, elbow pads, chunky trainers, hair curlers, a whistle round her neck and the air fryer box under her arm.
#   blender -b --python doorbuster_f.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(204)
lib.setup(VENDOR, 'female', {
    'skin': (0.90, 0.66, 0.56), 'top': (0.80, 0.62, 0.30), 'gilet': (0.40, 0.15, 0.55), 'leggings': (0.05, 0.05, 0.06),
    'shoes': (0.95, 0.95, 0.95), 'pads': (0.06, 0.06, 0.07), 'hair': (0.92, 0.85, 0.60), 'curlers': (0.95, 0.45, 0.65),
    'box': (0.85, 0.82, 0.78), 'whistle': (0.80, 0.80, 0.82), 'cord': (0.10, 0.30, 0.80),
}, eyebrows=True)
folk.soften(10)
moblib.flatten_back(10)
folk.gut(0.7, z=1.02, sag=1.4, moobs=1.6, butt=1.6)
folk.trousers('leggings', top=1.02, bottom=0.1, loose=0.006, flare=0.0)
folk.top('top', 'top', bottom=0.92, sleeve=0.45, neck=1.48, off=0.01)
folk.top('gilet', 'gilet', bottom=0.88, sleeve=0.0, neck=1.5, front_open=0.05,
         off=lambda co: 0.035 + 0.012 * abs(math.sin(co.z * 34)))
folk.shoes('shoes', height=0.11, bulk=0.04)
for s, sx in (('_l', 1), ('_r', -1)):
    e = lib.bone_head('lowerarm' + s)
    new_object('ep' + s, ball(e + Vector((0, 0.035, 0)), 0.055, sub=2, squash=(0.8, 0.8, 0.9)), rigid('lowerarm' + s), 'pads')
# bleached hair with pink curlers all over
folk.scalp('hair', front=1.70, side=1.60, back=1.55, off=0.012)
HC = Vector((0, 0.005, 1.665))
cur = []
for i, p in enumerate(folk.head_roots(rnd, 24, 1.61, front_limit=-0.06, hc=HC, r=0.1)):
    d = (p - HC).normalized()
    cur.append(lib.cyl(p + d * 0.012 - d.cross(Vector((0, 0, 1))).normalized() * 0.03, p + d * 0.012 + d.cross(Vector((0, 0, 1))).normalized() * 0.03, 0.02, sides=8))
new_object('curlers', merge(cur), rigid('Head'), 'curlers')
# whistle on a cord
pts = lib.catenary(Vector((0.07, -0.02, 1.52)), Vector((-0.07, -0.02, 1.52)), 0.22, n=12)
pts = [Vector((p.x, -0.09 - 0.07 * math.sin(math.pi * i / 12), p.z)) for i, p in enumerate(pts)]
new_object('cord', tube(pts, 0.004, sides=4, close=False), lambda co: near(co, 3, only=lib.TORSO | {'neck_01'}), 'cord')
mid = pts[len(pts) // 2]
new_object('whistle', lib.cyl(mid + Vector((0, -0.01, -0.01)), mid + Vector((0, -0.05, -0.02)), 0.012, sides=8), lambda co: near(co, 3, only=lib.TORSO), 'whistle')
# the air fryer box in her right hand, by its carry strap
moblib.carried('_r', 0.30, 0.30, 0.28, 'box', 'fryer_box', handle='strap', gap=0.03)
lib.cull_body()
lib.finish(OUT, 'DOORBUSTER_F')
