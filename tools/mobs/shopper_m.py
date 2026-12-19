# Black Friday Zombie (he): a skinny dad who camped outside the mall all night for a waffle iron.
# A torn puffer parka over a reindeer jumper, sagging jeans, trainers, a reindeer-antler headband,
# a waffle iron box in one hand and a crumpled flyer in the other.
#   blender -b --python shopper_m.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth
VENDOR, OUT = folk.argv()
rnd = random.Random(202)
lib.setup(VENDOR, 'male', {
    'skin': (0.60, 0.68, 0.52), 'parka': (0.20, 0.30, 0.22), 'jumper': (0.75, 0.10, 0.10), 'jeans': (0.20, 0.25, 0.40),
    'shoes': (0.30, 0.30, 0.32), 'hair': (0.30, 0.22, 0.15), 'antler': (0.50, 0.32, 0.18), 'band': (0.10, 0.10, 0.10),
    'box': (0.85, 0.85, 0.80), 'paper': (0.95, 0.90, 0.40),
}, eyebrows=True)
folk.soften(14)
# flatten the superhero's back muscles too (he is a dad, not an athlete)
moblib.flatten_back(14)
folk.slim(0.84, 0.86)
folk.trousers('jeans', top=0.95, bottom=0.08, loose=0.016, flare=0.012)
folk.top('jumper', 'jumper', bottom=0.9, sleeve=0.62, neck=1.5, off=0.01)
# the parka: puffy, ripped, one sleeve torn off at the elbow
holes = [(Vector((rnd.uniform(-0.25, 0.25), rnd.choice((-0.12, 0.14)), rnd.uniform(1.0, 1.35))), rnd.uniform(0.035, 0.06)) for _ in range(5)]
folk.top('parka', 'parka', bottom=0.84, sleeve=0.58, neck=1.53, front_open=0.06,
         off=lambda co: 0.045 + 0.015 * abs(math.sin(co.z * 30)),
         keep=lambda co, w: all((co - c).length > r for c, r in holes) and not (co.x < -0.42))
folk.shoes('shoes', height=0.1, bulk=0.028)
# greasy comb-over (stubble is paint)
folk.scalp('hair', front=1.72, side=1.62, back=1.56, off=0.008, bald_top=True)
# reindeer antler headband
band = [Vector((math.cos(a) * 0.1, 0.01, 1.69 + 0.095 * math.sin(a))) for a in [math.pi * k / 12 for k in range(13)]]
new_object('band', tube(band, 0.006, sides=4, close=False), rigid('Head'), 'band')
ant = []
for sx in (1, -1):
    b = Vector((sx * 0.06, 0.01, 1.78))
    main = [b, b + Vector((sx * 0.02, 0, 0.05)), b + Vector((sx * 0.05, 0.01, 0.10)), b + Vector((sx * 0.06, 0.02, 0.15))]
    ant.append(tube(main, lambda t: 0.012 * (1 - 0.5 * t), sides=5))
    for p, d in ((main[1], Vector((sx * 0.04, -0.01, 0.04))), (main[2], Vector((-sx * 0.01, -0.01, 0.05)))):
        ant.append(tube([p, p + d * 0.5, p + d], lambda t: 0.009 * (1 - 0.5 * t), sides=4))
new_object('antlers', merge(ant), rigid('Head'), 'antler')
# a waffle iron box in the right hand (by its carry strap), a crumpled flyer in the left
moblib.carried('_r', 0.30, 0.24, 0.11, 'box', 'waffle_box', handle='strap')
moblib.carried('_l', 0.17, 0.12, 0.006, 'paper', 'flyer', handle=None, gap=0.0)
lib.cull_body()
lib.finish(OUT, 'SHOPPER_M')
