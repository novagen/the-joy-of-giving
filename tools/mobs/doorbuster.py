# The Doorbuster: a human battering ram who goes through the mall's glass doors at opening time.
# A huge gut in a tight ugly Christmas jumper, a bike helmet, knee and elbow pads, tracksuit bottoms,
# chunky trainers and a 75" TV box strapped to his back.
#   blender -b --python doorbuster.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(203)
lib.setup(VENDOR, 'male', {
    'skin': (0.90, 0.62, 0.52), 'jumper': (0.12, 0.42, 0.16), 'trackies': (0.45, 0.45, 0.48), 'stripe': (0.95, 0.95, 0.95),
    'shoes': (0.95, 0.95, 0.95), 'pads': (0.06, 0.06, 0.07), 'helmet': (0.08, 0.08, 0.09), 'tv': (0.80, 0.72, 0.58),
    'strap': (0.95, 0.45, 0.05), 'tache': (0.75, 0.38, 0.12), 'glass': (0.75, 0.90, 0.95),
}, eyebrows=True)
folk.soften(10)
folk.gut(0.9, sag=1.2, moobs=1.3, butt=1.3)
folk.trousers('trackies', top=1.0, bottom=0.08, loose=0.02, flare=0.018)
# white side stripes down the trackies
for sx in (1, -1):
    (folk.shell('stripe%d' % sx, lambda co, w, sx=sx: 0.1 < co.z < 0.98 and dom(w) in folk.LEG and abs(co.y - 0.03) < 0.022 and co.x * sx > 0.12,
                0.026, 'stripe'))
# the jumper rides up and leaves a strip of hairy gut
folk.top('jumper', 'jumper', bottom=1.0, sleeve=0.6, neck=1.5, off=0.012,
         keep=lambda co, w: not (co.y < -0.12 and co.z < 1.07))
folk.shoes('shoes', height=0.11, bulk=0.04)
# knee and elbow pads
pads = []
for s, sx in (('_l', 1), ('_r', -1)):
    k = lib.bone_head('calf' + s); e = lib.bone_head('lowerarm' + s)
    pads.append(('kp' + s, ball(k + Vector((0, -0.07, 0.0)), 0.075, sub=2, squash=(0.9, 0.55, 1.1)), 'calf' + s))
    pads.append(('ep' + s, ball(e + Vector((0, 0.04, 0)), 0.06, sub=2, squash=(0.8, 0.8, 0.9)), 'lowerarm' + s))
for n, bm, bone in pads:
    new_object(n, bm, rigid(bone), 'pads')
# bike helmet with vents, ginger moustache, a shard of glass in his forehead
HC = Vector((0, 0.01, 1.70))
hel = ball(HC + Vector((0, 0.015, 0.075)), 0.128, sub=3, squash=(0.95, 1.12, 0.62))
new_object('helmet', hel, rigid('Head'), 'helmet')
new_object('visor', box(HC + Vector((0, -0.135, 0.085)), (0.16, 0.04, 0.012), rot=lib.Matrix.Rotation(-0.3, 3, 'X')), rigid('Head'), 'helmet')
tache = [ball(Vector((sx * 0.025, -0.118, 1.625)), 0.022, sub=1, squash=(1.4, 0.6, 0.6), bumpy=0.2, seed=i) for i, sx in enumerate((1, -1))]
new_object('tache', merge(tache), rigid('Head'), 'tache')
new_object('shard', lib.cone_at(Vector((0.03, -0.115, 1.72)), Vector((0.2, -1, 0.3)).normalized(), 0.05, 0.015, sides=3), rigid('Head'), 'glass')
# 75" TV box on his back with ratchet straps over the shoulders
back = max((v.co.y for v in lib.S['me'].vertices if 1.1 < v.co.z < 1.4 and abs(v.co.x) < 0.1), default=0.15)
new_object('tvbox', box(Vector((0, back + 0.08, 1.2)), (0.82, 0.13, 0.52)), rigid('spine_03'), 'tv')
for sx in (1, -1):
    def front(x, z):  # just in front of the body (and its gut) at x, z
        ys = [v.co.y for v in lib.S['me'].vertices if abs(v.co.x - x) < 0.03 and abs(v.co.z - z) < 0.03]
        return (min(ys) if ys else -0.15) - 0.03
    pts = [Vector((sx * 0.13, back + 0.02, 1.45)), Vector((sx * 0.14, 0.0, 1.53)), Vector((sx * 0.14, front(sx * 0.14, 1.42), 1.42)),
           Vector((sx * 0.17, front(sx * 0.17, 1.3), 1.3)), Vector((sx * 0.24, front(sx * 0.24, 1.22) + 0.04, 1.22)), Vector((sx * 0.27, 0.05, 1.2)), Vector((sx * 0.25, back + 0.02, 1.2))]
    new_object('strap%d' % sx, tube(pts, 0.012, sides=4, close=False), lambda co: near(co, 4, only=lib.TORSO | {'clavicle_l', 'clavicle_r'}), 'strap')
lib.cull_body()
lib.finish(OUT, 'DOORBUSTER')
