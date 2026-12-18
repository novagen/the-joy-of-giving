# Pastor Ingvar of St. Headbang's: midnight mass(acre). A black cassock to the ankles, a white dog
# collar, a gold cross hanging upside down, a bald head with a grey fringe, round glasses and a
# bottle of communion wine.
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix
import bmesh
import folk, lib
from folk import dom, shell, new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, gauss, TORSO
VENDOR, OUT = folk.argv()
rnd = random.Random(51)
lib.setup(VENDOR, 'male', {
    'skin': (0.88, 0.70, 0.60), 'cassock': (0.06, 0.06, 0.07), 'collar': (0.97, 0.97, 0.95), 'shoes': (0.04, 0.04, 0.04),
    'hair': (0.70, 0.70, 0.70), 'gold': (0.88, 0.68, 0.18), 'glasses': (0.55, 0.45, 0.25), 'bottle': (0.35, 0.05, 0.10),
}, eyebrows=True)
folk.soften()
folk.gut(0.45, sag=1.0, moobs=0.6)
folk.top('cassock', 'cassock', bottom=0.85, sleeve=0.6, neck=1.48, off=0.02)
lib.region('trousers', (0.06, 0.06, 0.07))
folk.trousers('trousers', top=0.98, bottom=0.08, loose=0.014)
folk.coat_tails('cassock', top_z=1.0, hem_z=0.12, grow=0.03)
folk.shoes('shoes', height=0.1, bulk=0.025)
col = lib.ring_around(1.50, 0.016, n=28, bones={'neck_01', 'Head'})
new_object('collar', lib.band(col, 0.045, 0.01), lambda co: {'neck_01': 1.0}, 'collar')
# upside-down cross on a chain
cr = [box(Vector((0, -0.17, 1.22)), (0.022, 0.012, 0.13)), box(Vector((0, -0.17, 1.19)), (0.075, 0.012, 0.022))]
pts = [Vector((0.08, -0.06, 1.47)), Vector((0.05, -0.15, 1.38)), Vector((0, -0.17, 1.29)), Vector((-0.05, -0.15, 1.38)), Vector((-0.08, -0.06, 1.47))]
cr.append(lib.chain(pts, 0.018))
new_object('cross', merge(cr), lambda co: near(co, 3, only=TORSO), 'gold')
folk.scalp('hair', front=1.66, side=1.63, back=1.58, off=0.008, bald_top=True)
lib.cull_where(lambda c, w: False)
gl = []
for sx in (1, -1):
    gl.append(torus(Vector((sx * 0.037, -0.103, 1.69)), 0.024, 0.003, axis=Vector((0, 1, 0)), seg=16, ring=4))
    gl.append(tube([Vector((sx * 0.061, -0.10, 1.695)), Vector((sx * 0.08, -0.05, 1.70)), Vector((sx * 0.083, 0.0, 1.69))], 0.003, sides=4))
gl.append(tube([Vector((0.012, -0.105, 1.695)), Vector((0, -0.11, 1.698)), Vector((-0.012, -0.105, 1.695))], 0.003, sides=4))
new_object('glasses', merge(gl), rigid('Head'), 'glasses')
g = folk.hand_grip('_l')
new_object('wine', folk.bottle(g + Vector((0, 0, -0.13)), Vector((0, 0, 1)), r=0.033, L=0.18), rigid('hand_l'), 'bottle')
lib.cull_body()
lib.finish(OUT, 'PASTOR')
