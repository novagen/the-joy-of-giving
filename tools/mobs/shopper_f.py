# Black Friday Zombie (she): died in the queue at 05:00 and kept shopping. A frizzy mum in a torn
# Christmas cardigan over a stained top, mom jeans, one trainer, a crooked Santa hat and three
# shopping bags she will never let go of.   blender -b --python shopper_f.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(201)
lib.setup(VENDOR, 'female', {
    'skin': (0.62, 0.70, 0.55), 'cardigan': (0.62, 0.08, 0.10), 'top': (0.85, 0.83, 0.75), 'jeans': (0.30, 0.42, 0.62),
    'shoes': (0.92, 0.92, 0.92), 'sock': (0.85, 0.85, 0.80), 'hair': (0.45, 0.30, 0.18), 'hat': (0.72, 0.04, 0.05), 'fur': (0.93, 0.91, 0.86),
    'bag': (0.95, 0.80, 0.10), 'bag2': (0.10, 0.35, 0.75), 'paper': (0.95, 0.95, 0.92),
}, eyebrows=True)
folk.soften()
folk.slim(0.9, 0.92)
folk.trousers('jeans', top=1.02, bottom=0.08, loose=0.012, flare=0.008)
folk.top('shirt', 'top', bottom=0.92, sleeve=0.35, neck=1.5, off=0.008)
# the cardigan: open at the front, sleeves pushed up, ragged (torn chunks missing)
holes = [(Vector((rnd.uniform(-0.25, 0.25), rnd.choice((-0.1, 0.12)), rnd.uniform(1.0, 1.4))), rnd.uniform(0.03, 0.06)) for _ in range(6)]
folk.top('cardigan', 'cardigan', bottom=0.86, sleeve=0.55, neck=1.5, off=lambda co: 0.022 + 0.006 * math.sin(co.z * 70), front_open=0.07,
         keep=lambda co, w: all((co - c).length > r for c, r in holes))
# one shoe lost in the stampede: a trainer on the left, a sock on the right
folk.shell('shoe_l', lambda co, w: co.z < 0.1 and dom(w) in ('foot_l', 'ball_l', 'calf_l'), 0.026, 'shoes', cull_body=True,
           post=lambda co: Vector((co.x, co.y, -0.018)) if co.z < 0.03 else co)
folk.shell('sock_r', lambda co, w: co.z < 0.2 and dom(w) in ('foot_r', 'ball_r', 'calf_r'), 0.006, 'sock', cull_body=True)
# frizzy hair and a crooked Santa hat
folk.scalp('hair', front=1.70, side=1.60, back=1.55, off=0.014)
roots = folk.head_roots(rnd, 70, 1.58, front_limit=-0.05, hc=Vector((0, 0.01, 1.665)), r=0.105)
folk.locks(roots, lambda p: rnd.uniform(0.08, 0.15), 'hair', rnd, droop=Vector((0, 0.03, 0)), r=0.02, name='frizz')
lib.santa_hat(Vector((0.02, 0.005, 1.645)), 0.118, rnd=rnd, droop=1.4, tilt=0.12)
# shopping bags: two in the left hand, one in the right (paper bags with rope handles)
moblib.carried('_l', 0.26, 0.22, 0.09, 'bag', 'bag_l1')
moblib.carried('_l', 0.20, 0.16, 0.08, 'bag2', 'bag_l2', gap=0.04)
moblib.carried('_r', 0.28, 0.24, 0.10, 'bag2', 'bag_r')
# a receipt a metre long hanging out of her cardigan pocket
pts = [Vector((0.12, -0.14, 0.98)), Vector((0.14, -0.16, 0.9)), Vector((0.13, -0.15, 0.8)), Vector((0.15, -0.17, 0.7))]
new_object('receipt', tube(pts, 0.012, sides=4), lambda co: near(co, 3), 'paper')
lib.cull_body()
lib.finish(OUT, 'SHOPPER_F')
