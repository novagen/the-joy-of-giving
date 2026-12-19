# Grandpa Zombie: escaped from the retirement home in his hospital gown (open at the back, the
# nappy showing), a cardigan over it, pyjama bottoms, slippers, a comb-over, an oxygen tube in his
# nose and a walking stick with tinsel wrapped round it.
#   blender -b --python grandpa.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(702)
lib.setup(VENDOR, 'male', {
    'skin': (0.74, 0.72, 0.62), 'gown': (0.70, 0.82, 0.85), 'nappy': (0.95, 0.95, 0.92), 'pyjamas': (0.40, 0.50, 0.70),
    'slippers': (0.40, 0.25, 0.15), 'hair': (0.80, 0.80, 0.82), 'tube': (0.85, 0.92, 0.95), 'stick': (0.30, 0.20, 0.12),
    'tinsel': (0.85, 0.10, 0.15), 'tank': (0.25, 0.55, 0.30),
}, eyebrows=True)
folk.soften(12)
moblib.flatten_back(12)
folk.slim(0.86, 0.86)
folk.gut(0.5, sag=1.8, moobs=1.2)
folk.trousers('pyjamas', top=0.95, bottom=0.08, loose=0.02, flare=0.015)
# hospital gown: short sleeves, open down the back
folk.top('gown', 'gown', bottom=0.72, sleeve=0.32, neck=1.5, off=0.03,
         keep=lambda co, w: not (co.y > 0.05 and abs(co.x) < 0.04))
folk.shoes('slippers', height=0.1, bulk=0.03)
folk.scalp('hair', front=1.72, side=1.62, back=1.56, off=0.008, bald_top=True)
# oxygen tube from the nose over the ears down to a little tank on his back
for sx in (1, -1):
    pts = [Vector((sx * 0.01, -0.13, 1.63)), Vector((sx * 0.06, -0.11, 1.61)), Vector((sx * 0.085, -0.02, 1.64)), Vector((sx * 0.07, 0.06, 1.58)), Vector((sx * 0.03, 0.08, 1.52))]
    new_object('o2_%d' % sx, tube(pts, 0.004, sides=4, close=False), rigid('Head'), 'tube')
me = lib.S['me']
back = max((v.co.y for v in me.vertices if 1.2 < v.co.z < 1.35 and abs(v.co.x) < 0.08), default=0.15)
new_object('o2_tank', cyl(Vector((0.05, back + 0.03, 1.05)), Vector((0.05, back + 0.03, 1.38)), 0.05, sides=10), rigid('spine_03'), 'tank')
new_object('o2_line', tube([Vector((0.03, 0.08, 1.52)), Vector((0.04, back + 0.02, 1.45)), Vector((0.05, back + 0.03, 1.38))], 0.004, sides=4, close=False), lambda co: near(co, 3), 'tube')
# walking stick with tinsel wound round it
b = moblib.wielded('_r', 0.75, 0.014, 'stick', 'stick')
g = folk.hand_grip('_r')
tin = [Vector((g.x - 0.05 - t * 0.6, math.cos(t * 40) * 0.022, g.z + math.sin(t * 40) * 0.022)) for t in [k / 60 for k in range(61)]]
new_object('tinsel', tube(tin, 0.007, sides=4, close=False), rigid('hand_r'), 'tinsel')
lib.cull_body()
lib.finish(OUT, 'GRANDPA')
