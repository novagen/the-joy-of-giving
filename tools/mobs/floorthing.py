# The Thing From Under the Floor: lives under mom's floorboards and eats elves. A tall, starved,
# grey-white thing with long clawed fingers, no eyes, a mouth too wide, tangled up in old fairy
# lights, a rotten tree skirt round its hips and the broken tree-top star jammed on its head.
#   blender -b --python floorthing.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(602)
lib.setup(VENDOR, 'male', {
    'skin': (0.78, 0.78, 0.74), 'skirt': (0.45, 0.08, 0.08), 'wire': (0.10, 0.25, 0.10), 'bulbs': (0.95, 0.80, 0.30),
    'star': (0.85, 0.70, 0.20), 'claw': (0.20, 0.18, 0.15), 'hair': (0.15, 0.13, 0.12),
}, eyebrows=False)
folk.soften(14)
moblib.flatten_back(12)
folk.slim(0.68, 0.72)
# starved: sunken belly, ribs pushed out are paint
def starve(co, w):
    torso = sum(w.get(k, 0) for k in lib.TORSO)
    co.y += 0.04 * torso * lib.gauss((co.z - 1.05) / 0.1) * smooth(0.05, -0.1, co.y)
lib.reshape(starve)
folk.skirt('skirt', waist_z=0.98, hem_z=0.62, flare=0.06)
# long claws on every finger
cl = []
for s, sx in (('_l', 1), ('_r', -1)):
    for f in ('index_03', 'middle_03', 'ring_03', 'pinky_03'):
        try: p = lib.bone_head(f + s)
        except KeyError: continue
        cl.append((f + s, lib.cone_at(p + Vector((sx * 0.01, 0, 0)), Vector((sx, -0.1, -0.15)).normalized(), 0.13, 0.008, sides=4)))
for i, (bone, bm) in enumerate(cl):
    new_object('claw%d' % i, bm, rigid(bone), 'claw')
# stringy hair
roots = folk.head_roots(rnd, 30, 1.66, front_limit=-0.03, hc=Vector((0, 0.01, 1.665)), r=0.105)
folk.locks(roots, lambda p: rnd.uniform(0.15, 0.3), 'hair', rnd, droop=Vector((0, 0.03, 0)), r=0.008, name='strands')
# tangled fairy lights: a wire wound round the torso and one arm, with bulbs
wire, bulbs = [], []
for k in range(80):
    t = k / 79; a = t * 2 * math.pi * 3.5; z = 1.38 - 0.42 * t
    r = 0.17 + 0.02 * math.sin(a * 3)
    p = Vector((math.sin(a) * r, 0.02 - math.cos(a) * r * 0.85, z)); wire.append(p)
    if k % 5 == 0: bulbs.append(ball(p * 1.0 + Vector((0, 0, -0.02)), 0.016, sub=1, squash=(0.8, 0.8, 1.4)))
new_object('lights', tube(wire, 0.005, sides=4, close=False), lambda co: near(co, 4, only=lib.TORSO), 'wire')
new_object('bulbs', merge(bulbs), lambda co: near(co, 4, only=lib.TORSO), 'bulbs')
# the broken tree-top star on its head
HC = Vector((0, 0.01, 1.78))
pts = []
for k in range(10):
    a = k / 10 * 2 * math.pi; r = 0.11 if k % 2 == 0 else 0.045
    pts.append(HC + Vector((math.sin(a) * r, 0.0, 0.08 + math.cos(a) * r)))
pts.append(pts[0])
new_object('star', tube(pts, 0.012, sides=4, close=False), rigid('Head'), 'star')
lib.cull_body()
lib.finish(OUT, 'FLOORTHING')
