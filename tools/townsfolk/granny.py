# Gun-Britt, 84: pensioner, pink velour tracksuit, grey perm, huge glasses, white trainers and a box
# of wine under her arm. Has outlived three husbands and plans to outlive you.
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix
import bmesh
import folk, lib
from folk import dom, shell, new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, gauss, TORSO
VENDOR, OUT = folk.argv()
rnd = random.Random(91)
lib.setup(VENDOR, 'female', {
    'skin': (0.90, 0.74, 0.66), 'velour': (0.85, 0.35, 0.60), 'trainers': (0.95, 0.95, 0.95), 'hair': (0.78, 0.76, 0.80),
    'glasses': (0.60, 0.20, 0.35), 'box': (0.65, 0.45, 0.25), 'tap': (0.10, 0.10, 0.10), 'gold': (0.88, 0.68, 0.18),
}, eyebrows=True)
folk.soften()
folk.gut(0.45, z=1.0, sag=1.6, moobs=1.2)
folk.hunch(10, 1.1)
folk.trousers('velour', top=1.02, bottom=0.08, loose=0.018, flare=0.02)
folk.top('jacket', 'velour', bottom=0.9, sleeve=0.6, neck=1.5, off=0.02)
folk.shoes('trainers', height=0.1, bulk=0.03)
# tight grey perm: lots of little curls
folk.scalp('hair', front=1.68, side=1.58, back=1.52, off=0.012)
HC = Vector((0, 0.0, 1.62))
curls = []
for p in folk.head_roots(rnd, 120, 1.58, front_limit=-0.04, hc=Vector((0, -0.02, 1.62)), r=0.105):
    curls.append(ball(p, rnd.uniform(0.022, 0.03), sub=1, bumpy=0.2, seed=len(curls)))
new_object('perm', merge(curls), rigid('Head'), 'hair')
gl = []
for sx in (1, -1):
    gl.append(torus(Vector((sx * 0.038, -0.125, 1.61)), 0.032, 0.005, axis=Vector((0, 1, 0)), seg=16, ring=4))
    gl.append(tube([Vector((sx * 0.07, -0.12, 1.615)), Vector((sx * 0.08, -0.07, 1.62)), Vector((sx * 0.082, -0.02, 1.615))], 0.004, sides=4))
gl.append(tube([Vector((0.006, -0.128, 1.615)), Vector((0, -0.13, 1.618)), Vector((-0.006, -0.128, 1.615))], 0.004, sides=4))
new_object('glasses', merge(gl), rigid('Head'), 'glasses')
pearls = [ball(p, 0.011, sub=1) for p in lib.ring_around(1.47, 0.02, n=24, bones={'neck_01', 'spine_03'})]
new_object('pearls', merge(pearls), lambda co: near(co, 3), 'gold')
g = folk.hand_grip('_l')
new_object('winebox', box(g + Vector((0, -0.02, 0.0)), (0.12, 0.22, 0.17)), rigid('hand_l'), 'box')
new_object('tap', cyl(g + Vector((0, -0.13, -0.05)), g + Vector((0, -0.17, -0.05)), 0.015, sides=8), rigid('hand_l'), 'tap')
lib.cull_body()
lib.finish(OUT, 'GRANNY')
