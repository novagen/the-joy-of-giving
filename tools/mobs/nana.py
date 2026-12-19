# Nana Zombie: the retirement home's undead grandmother. A flannel nightie with a Christmas print,
# a woolly cardigan, thick compression stockings, fluffy slippers, a grey bun in a hairnet, huge
# glasses, false teeth on a string and a knitting needle to stab you with.
#   blender -b --python nana.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(701)
lib.setup(VENDOR, 'female', {
    'skin': (0.72, 0.74, 0.64), 'nightie': (0.85, 0.75, 0.80), 'cardigan': (0.55, 0.30, 0.40), 'stockings': (0.80, 0.65, 0.55),
    'slippers': (0.90, 0.60, 0.75), 'hair': (0.78, 0.78, 0.80), 'glasses': (0.45, 0.25, 0.15), 'needle': (0.75, 0.75, 0.78),
    'yarn': (0.75, 0.10, 0.12),
}, eyebrows=True)
folk.soften(10)
moblib.flatten_back(8)
folk.slim(0.88, 0.9)
folk.gut(0.35, z=1.0, sag=1.8, moobs=1.6)
folk.trousers('stockings', top=0.7, bottom=0.1, loose=0.006, flare=0.0)
folk.top('nightie_top', 'nightie', bottom=0.9, sleeve=0.4, neck=1.48, off=0.012)
folk.skirt('nightie', waist_z=0.98, hem_z=0.42, flare=0.07)
holes = [(Vector((rnd.uniform(-0.25, 0.25), rnd.choice((-0.12, 0.13)), rnd.uniform(1.0, 1.35))), rnd.uniform(0.03, 0.05)) for _ in range(4)]
folk.top('cardigan', 'cardigan', bottom=0.95, sleeve=0.56, neck=1.5, front_open=0.08,
         off=lambda co: 0.026 + 0.006 * math.sin(co.z * 80), keep=lambda co, w: all((co - c).length > r for c, r in holes))
folk.shoes('slippers', height=0.1, bulk=0.04)
# grey bun in a hairnet, big glasses
folk.scalp('hair', front=1.70, side=1.60, back=1.55, off=0.014)
new_object('bun', ball(Vector((0, 0.10, 1.71)), 0.06, sub=2, bumpy=0.12), rigid('Head'), 'hair')
gl = []
for sx in (1, -1):
    gl.append(torus(Vector((sx * 0.038, -0.118, 1.635)), 0.034, 0.005, axis=Vector((0, 1, 0)), seg=16, ring=4))
    gl.append(tube([Vector((sx * 0.07, -0.11, 1.64)), Vector((sx * 0.08, -0.06, 1.645)), Vector((sx * 0.082, -0.01, 1.64))], 0.004, sides=4))
new_object('glasses', merge(gl), rigid('Head'), 'glasses')
# knitting needle (right hand) with a scrap of half-knitted scarf, the ball of yarn (left)
moblib.wielded('_r', 0.3, 0.006, 'needle', 'needle', head=lambda b, d: box(b - d * 0.2 + Vector((0, 0, -0.06)), (0.12, 0.02, 0.12)), head_mat='yarn')
moblib.carried('_l', 0.1, 0.1, 0.1, 'yarn', 'yarnball', handle=None, gap=0.0)
lib.cull_body()
lib.finish(OUT, 'NANA')
