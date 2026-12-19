# Choir Imp (he): a possessed choirboy. Red devil skin, little horns, a red cassock with a white
# ruffled surplice and ruff, a hymn book in one hand, bare clawed feet and a pointed tail.
#   blender -b --python choirimp.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(901)
lib.setup(VENDOR, 'male', {
    'skin': (0.75, 0.15, 0.10), 'cassock': (0.55, 0.04, 0.06), 'surplice': (0.95, 0.94, 0.90), 'horn': (0.20, 0.15, 0.12),
    'hair': (0.10, 0.06, 0.05), 'book': (0.10, 0.08, 0.08), 'gold': (0.88, 0.68, 0.18),
}, eyebrows=True)
folk.soften(10)
moblib.flatten_back(10)
folk.slim(0.85, 0.85)
folk.trousers('cassock', top=1.0, bottom=0.14, loose=0.02, flare=0.03)
folk.top('surplice', 'surplice', bottom=0.82, sleeve=0.5, neck=1.5, off=lambda co: 0.03 + 0.008 * math.sin(co.x * 90))
moblib.robe('cassock', hem=0.18, top=0.95, flare=0.08)
ruff = lib.ring_around(1.49, 0.03, n=30, bones={'neck_01', 'spine_03'})
new_object('ruff', merge([ball(p, 0.03, sub=1, squash=(1, 1, 0.6)) for p in ruff]), lambda co: {'neck_01': 1.0}, 'surplice')
folk.scalp('hair', front=1.72, side=1.62, back=1.55, off=0.012)
moblib.horns(base_z=1.76, length=0.1)
moblib.elf_ears(z=1.65, length=0.06)
# pointed tail out of the back of the cassock
tail = [Vector((0, 0.12, 0.92)), Vector((0, 0.25, 0.8)), Vector((0.05, 0.35, 0.55)), Vector((0.02, 0.42, 0.35)), Vector((-0.04, 0.5, 0.28))]
new_object('tail', tube(tail, lambda t: 0.025 * (1 - 0.7 * t), sides=6), lambda co: {'pelvis': 1.0}, 'skin')
new_object('tail_tip', lib.cone_at(tail[-1], Vector((-0.6, 0.6, -0.2)).normalized(), 0.07, 0.04, sides=4), lambda co: {'pelvis': 1.0}, 'skin')
moblib.carried('_l', 0.2, 0.15, 0.04, 'book', 'hymnbook', handle=None, gap=0.0)
lib.cull_body()
lib.finish(OUT, 'CHOIRIMP')
