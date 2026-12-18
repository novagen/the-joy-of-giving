# Sad Busker: knows four chords, hates all of them. A skinny long-haired metalhead in a beanie,
# a patched denim battle vest over a faded band T-shirt, ripped black jeans, worn boots and a
# battered acoustic guitar on a strap.
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix
import bmesh
import folk, lib
from folk import dom, shell, new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, gauss, TORSO
VENDOR, OUT = folk.argv()
rnd = random.Random(41)
lib.setup(VENDOR, 'male', {
    'skin': (0.84, 0.66, 0.56), 'tee': (0.10, 0.10, 0.11), 'denim': (0.30, 0.40, 0.55), 'jeans': (0.08, 0.08, 0.09),
    'boots': (0.12, 0.09, 0.07), 'hair': (0.18, 0.13, 0.09), 'beanie': (0.35, 0.10, 0.10), 'wood': (0.55, 0.32, 0.12),
    'dark': (0.10, 0.06, 0.04), 'strap': (0.08, 0.08, 0.08),
}, eyebrows=True)
folk.soften()
folk.slim(0.84, 0.88)
folk.trousers('jeans', top=0.98, bottom=0.2, loose=0.01, flare=0.0)
folk.top('tee', 'tee', bottom=0.9, sleeve=0.36, neck=1.52, off=0.008)
folk.top('vest', 'denim', bottom=0.9, sleeve=0.0, neck=1.5, off=0.022, solid=0.006, front_open=0.06)
lib.boots(0.26, mat='boots')
# long greasy hair under a beanie
folk.scalp('beanie', front=1.73, side=1.66, back=1.62, off=0.02, name='beanie')
folk.scalp('hair', front=1.71, side=1.60, back=1.52, off=0.012)
roots = folk.head_roots(rnd, 110, 1.62, front_limit=-0.045, hc=Vector((0, 0.01, 1.68)), r=0.11)
folk.locks(roots, lambda p: 0.30 + 0.06 * smooth(-0.04, 0.1, p.y), 'hair', rnd, droop=Vector((0, 0.04, 0)), r=0.016, name='longhair')
# stubble beard
folk.locks([Vector((x, -0.095 + 0.25 * x * x, 1.60)) for x in (-0.05, -0.025, 0, 0.025, 0.05)], 0.05, 'hair', rnd, droop=Vector((0, -0.01, 0)), r=0.012, name='goatee')
# guitar slung across the belly, neck up to his left shoulder
gt = []
c = Vector((-0.03, -0.18, 1.03))
bodyshape = ball(c, 0.145, sub=3, squash=(1.0, 0.3, 1.15))
upper = ball(c + Vector((0.045, 0, 0.145)), 0.105, sub=3, squash=(1.0, 0.3, 1.0))
gt += [bodyshape, upper]
tip = c + Vector((0.28, -0.01, 0.37))
neck = cyl(c + Vector((0.08, -0.03, 0.2)), tip, 0.025, 0.022, sides=6)
head = box(tip + Vector((0.04, 0, 0.05)), (0.06, 0.02, 0.12), rot=Matrix.Rotation(-0.65, 3, 'Y'))
new_object('guitar', merge(gt), rigid('spine_02'), 'wood')
new_object('guitar_neck', merge([neck, head]), rigid('spine_02'), 'dark')
st = [Vector((0.12, -0.05, 1.35)), Vector((0.12, 0.08, 1.4)), Vector((0.0, 0.14, 1.2)), Vector((-0.16, 0.06, 0.98)), Vector((-0.2, -0.12, 0.95))]
new_object('strap', tube(st, 0.012, sides=4), lambda co: near(co, 4, only=TORSO), 'strap')
lib.cull_body()
lib.finish(OUT, 'BUSKER')
