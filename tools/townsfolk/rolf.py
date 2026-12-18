# Drunk Uncle Rolf: has been at the glögg stall since November. A beer belly in an ugly Christmas
# jumper with a puke stain, brown cords with the fly open, slippers, a Santa hat sliding off, a
# glowing red nose and a bottle of glögg in his hand.
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix
import bmesh
import folk, lib
from folk import dom, shell, new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, gauss, TORSO
VENDOR, OUT = folk.argv()
rnd = random.Random(21)
lib.setup(VENDOR, 'male', {
    'skin': (0.88, 0.64, 0.55), 'jumper': (0.15, 0.40, 0.18), 'cords': (0.40, 0.27, 0.15), 'slippers': (0.30, 0.18, 0.12),
    'hat': (0.72, 0.04, 0.05), 'fur': (0.93, 0.91, 0.86), 'hair': (0.62, 0.60, 0.58), 'nose': (0.95, 0.15, 0.10), 'bottle': (0.15, 0.30, 0.12),
}, eyebrows=True)
folk.soften()
folk.gut(0.6, sag=1.2, moobs=0.8)
folk.trousers('cords', top=0.97, bottom=0.08, loose=0.016, flare=0.015)
folk.top('jumper', 'jumper', bottom=0.9, sleeve=0.6, neck=1.5, off=lambda co: 0.02 + 0.006 * math.sin(co.z * 90))
folk.shoes('slippers', height=0.1, bulk=0.03)
folk.scalp('hair', front=1.72, side=1.63, back=1.56, off=0.008, bald_top=True)
# wild tufts over the ears
folk.locks([Vector((sx * 0.085, 0.02 + dy, 1.70 + dz)) for sx in (1, -1) for dy in (-0.02, 0.01, 0.04) for dz in (0.0, 0.02)], 0.06, 'hair', rnd,
           droop=Vector((0, 0.03, 0)), r=0.012, name='tufts')
HC = Vector((0.02, 0.01, 1.70))
lib.santa_hat(HC, 0.125, rnd=rnd, droop=1.6, tilt=-0.08)
new_object('nose', ball(Vector((0, -0.125, 1.665)), 0.024, sub=2), rigid('Head'), 'nose')
g = folk.hand_grip('_r')
new_object('bottle', folk.bottle(g + Vector((0, 0, -0.12)), Vector((0, 0, 1)), r=0.032, L=0.17), rigid('hand_r'), 'bottle')
lib.cull_body()
lib.finish(OUT, 'ROLF')
