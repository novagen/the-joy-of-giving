# Carol Cultist: sings carols backwards over a sacrifice. A big man in a black hooded robe with an
# upside-down cross, an ugly Christmas jumper showing at the neck, a goat-skull mask with candy-cane
# horns, a carol sheet and a sacrificial knife.   blender -b --python cultist.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(903)
lib.setup(VENDOR, 'male', {
    'skin': (0.85, 0.66, 0.56), 'robe': (0.05, 0.04, 0.05), 'jumper': (0.60, 0.05, 0.08), 'mask': (0.90, 0.86, 0.75),
    'horn': (0.92, 0.90, 0.88), 'gold': (0.75, 0.55, 0.15), 'blade': (0.80, 0.80, 0.85), 'grip': (0.25, 0.10, 0.05),
    'paper': (0.92, 0.88, 0.75), 'shoes': (0.05, 0.05, 0.05),
}, eyebrows=True)
folk.soften(10)
moblib.flatten_back(10)
folk.gut(0.4)
folk.trousers('robe', top=1.0, bottom=0.08, loose=0.03, flare=0.04)
folk.top('jumper', 'jumper', bottom=0.95, sleeve=0.6, neck=1.5, off=0.01)
folk.top('robe_top', 'robe', bottom=0.9, sleeve=0.6, neck=1.52, front_open=0.05, off=lambda co: 0.03 + 0.02 * smooth(0.4, 0.62, abs(co.x)))
moblib.robe('robe', hem=0.04, top=1.0, flare=0.12)
folk.shoes('shoes', height=0.08, bulk=0.025)
moblib.hood('robe', hc=Vector((0, 0.01, 1.67)), r=0.14)
# goat-skull mask with candy-cane horns
new_object('mask', ball(Vector((0, -0.10, 1.64)), 0.085, sub=2, squash=(0.9, 0.55, 1.25)), rigid('Head'), 'mask')
new_object('snout', ball(Vector((0, -0.15, 1.58)), 0.045, sub=2, squash=(0.8, 0.9, 1.1)), rigid('Head'), 'mask')
for sx in (1, -1):
    b = Vector((sx * 0.05, -0.08, 1.73))
    pts = [b + Vector((sx * 0.05 * math.sin(t * 2.5), 0.08 * t, 0.13 * t - 0.05 * t * t)) for t in [k / 7 for k in range(8)]]
    new_object('horn%d' % sx, tube(pts, lambda t: 0.018 * (1 - 0.6 * t), sides=6), rigid('Head'), 'horn')
# upside-down cross pendant
c = Vector((0, -0.2, 1.3))
new_object('cross', merge([box(c, (0.015, 0.012, 0.14)), box(c + Vector((0, 0, -0.03)), (0.07, 0.012, 0.015))]), lambda co: near(co, 3, only=lib.TORSO), 'gold')
# carol sheet (left), sacrificial knife (right)
moblib.carried('_l', 0.22, 0.16, 0.006, 'paper', 'carols', handle=None, gap=0.0)
moblib.wielded('_r', 0.1, 0.015, 'grip', 'knife', head=lambda b, d: lib.cone_at(b, d, 0.25, 0.03, sides=4), head_mat='blade')
lib.cull_body()
lib.finish(OUT, 'CULTIST')
