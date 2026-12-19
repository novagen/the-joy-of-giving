# Bingo Caller: the retirement home's entertainer, a greasy little showman in a gold sequin jacket
# and a bow tie, a Santa hat, a pencil moustache, a microphone in one hand and the bingo cage in
# the other.   blender -b --python bingo.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(703)
lib.setup(VENDOR, 'male', {
    'skin': (0.86, 0.66, 0.56), 'jacket': (0.85, 0.65, 0.15), 'shirt': (0.95, 0.95, 0.95), 'trousers': (0.08, 0.08, 0.10),
    'shoes': (0.05, 0.05, 0.05), 'hair': (0.10, 0.08, 0.06), 'hat': (0.72, 0.04, 0.05), 'fur': (0.93, 0.91, 0.86),
    'mic': (0.10, 0.10, 0.10), 'metal': (0.75, 0.75, 0.78), 'balls': (0.95, 0.90, 0.80), 'bow': (0.70, 0.02, 0.05),
}, eyebrows=True)
folk.soften(10)
moblib.flatten_back(10)
folk.gut(0.45, sag=1.0)
folk.trousers('trousers', top=1.0, bottom=0.08, loose=0.014, flare=0.012)
folk.top('shirt', 'shirt', bottom=0.95, sleeve=0.62, neck=1.5, off=0.008)
folk.top('jacket', 'jacket', bottom=0.88, sleeve=0.58, neck=1.5, front_open=0.06, off=0.022)
folk.shoes('shoes', height=0.1, bulk=0.025)
folk.scalp('hair', front=1.74, side=1.63, back=1.57, off=0.012)
lib.santa_hat(Vector((0.0, 0.005, 1.685)), 0.12, rnd=rnd, droop=1.0, tilt=-0.1)
bow = [lib.cone_at(Vector((0, -0.10, 1.49)), Vector((sx, 0, 0)), 0.06, 0.025, sides=4) for sx in (1, -1)]
new_object('bowtie', merge(bow + [ball(Vector((0, -0.10, 1.49)), 0.015, sub=1)]), lambda co: {'neck_01': 1.0}, 'bow')
# microphone (left), bingo cage full of balls (right, carried by its handle)
moblib.wielded('_l', 0.12, 0.012, 'mic', 'mic', head=lambda b, d: ball(b + d * 0.02, 0.028, sub=2), head_mat='metal')
g = folk.hand_grip('_r'); c = g + Vector((-0.2, 0, 0))
cage = [torus(c, 0.12, 0.006, axis=Vector((1, 0, 0)), seg=16, ring=4), torus(c, 0.12, 0.006, axis=Vector((0, 1, 0)), seg=16, ring=4),
        torus(c, 0.12, 0.006, axis=Vector((0, 0, 1)), seg=16, ring=4), cyl(g, c + Vector((0.12, 0, 0)), 0.008, sides=6)]
new_object('cage', merge(cage), rigid('hand_r'), 'metal')
new_object('balls', merge([ball(c + Vector((rnd.uniform(-0.06, 0.06), rnd.uniform(-0.06, 0.06), rnd.uniform(-0.08, -0.02))), 0.025, sub=1) for _ in range(10)]), rigid('hand_r'), 'balls')
lib.cull_body()
lib.finish(OUT, 'BINGO')
