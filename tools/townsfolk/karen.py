# Karen From Number 9: wants to speak to Santa's manager. The asymmetric blonde bob, huge
# sunglasses, a pink puffer jacket, black leggings, fluffy boots and her phone, always filming.
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix
import bmesh
import folk, lib
from folk import dom, shell, new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, gauss, TORSO
VENDOR, OUT = folk.argv()
rnd = random.Random(31)
lib.setup(VENDOR, 'female', {
    'skin': (0.92, 0.74, 0.64), 'puffer': (0.92, 0.55, 0.70), 'leggings': (0.05, 0.05, 0.06), 'boots': (0.75, 0.60, 0.42),
    'hair': (0.92, 0.80, 0.52), 'glasses': (0.03, 0.03, 0.03), 'phone': (0.85, 0.75, 0.80), 'gold': (0.88, 0.68, 0.18),
}, eyebrows=True)
folk.soften()
folk.trousers('leggings', top=1.0, bottom=0.2, loose=0.004, flare=0.0)
pf = folk.top('puffer', 'puffer', bottom=0.82, sleeve=0.6, neck=1.53,
              off=lambda co: 0.03 + 0.014 * abs(math.sin(co.z * 32)) + 0.01 * abs(math.sin(abs(co.x) * 30)) * (abs(co.x) > 0.25))
lib.boots(0.30, mat='boots')
# the bob: a cap, long at her left, short at her right, a stiff swoop over the forehead
folk.scalp('hair', front=1.70, side=1.60, back=1.55, off=0.014)
roots = [p for p in folk.head_roots(rnd, 90, 1.60, front_limit=-0.05, hc=Vector((0, 0.01, 1.665)), r=0.105)]
folk.locks(roots, lambda p: 0.09 + 0.07 * smooth(-0.05, 0.08, p.x), 'hair', rnd, droop=Vector((0, 0.0, 0)), r=0.02, name='bob')
new_object('swoop', ball(Vector((0.02, -0.06, 1.77)), 0.07, sub=2, squash=(1.3, 0.8, 0.55), bumpy=0.05), rigid('Head'), 'hair')
gl = []
for sx in (1, -1):
    gl.append(box(Vector((sx * 0.04, -0.105, 1.655)), (0.06, 0.012, 0.042)))
    gl.append(tube([Vector((sx * 0.07, -0.10, 1.66)), Vector((sx * 0.08, -0.04, 1.665)), Vector((sx * 0.08, 0.01, 1.66))], 0.004, sides=4))
gl.append(box(Vector((0, -0.108, 1.665)), (0.03, 0.01, 0.01)))
new_object('sunglasses', merge(gl), rigid('Head'), 'glasses')
g = folk.hand_grip('_l')
new_object('phone', box(g + Vector((0.0, -0.02, 0.04)), (0.012, 0.075, 0.15)), rigid('hand_l'), 'phone')
new_object('earrings', merge([torus(Vector((sx * 0.075, -0.0, 1.60)), 0.014, 0.003, axis=Vector((1, 0, 0)), seg=10, ring=4) for sx in (1, -1)]), rigid('Head'), 'gold')
lib.cull_body()
lib.finish(OUT, 'KAREN')
