# Half-Eaten Elf: something under the floor had a go at him. An undead elf in a torn green tunic,
# a gnawed ribcage showing through, guts hanging out, one forearm chewed down to the bone, striped
# tights, one curly shoe, a ragged elf hat with a bell.   blender -b --python halfelf.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(601)
lib.setup(VENDOR, 'male', {
    'skin': (0.70, 0.72, 0.60), 'tunic': (0.10, 0.40, 0.15), 'tights': (0.90, 0.88, 0.85), 'shoes': (0.10, 0.40, 0.12),
    'hat': (0.10, 0.40, 0.15), 'fur': (0.90, 0.88, 0.82), 'hair': (0.85, 0.55, 0.20), 'bone': (0.92, 0.88, 0.78),
    'guts': (0.70, 0.20, 0.22), 'gold': (0.88, 0.68, 0.18),
}, eyebrows=True)
folk.soften(10)
moblib.flatten_back(10)
folk.slim(0.8, 0.82)
folk.trousers('tights', top=0.98, bottom=0.1, loose=0.004, flare=0.0)
# tunic with the belly torn away (ribs and guts show)
folk.top('tunic', 'tunic', bottom=0.93, sleeve=0.5, neck=1.5, off=0.014,
         keep=lambda co, w: not (co.y < -0.02 and 0.98 < co.z < 1.32 and abs(co.x) < 0.17) and not (co.x > 0.3))
ribs = []
for k in range(5):
    z = 1.28 - k * 0.055
    pts = [Vector((x, -0.095 - 0.025 * math.cos(x * 9), z - 0.02 * abs(x) * 5)) for x in [-0.15 + 0.3 * i / 8 for i in range(9)]]
    ribs.append(tube(pts, 0.011, sides=4))
new_object('ribs', merge(ribs), lambda co: near(co, 4, only=lib.TORSO), 'bone')
# guts: a lumpy mess in the open belly, one loop sagging out to the side
lumps = [ball(Vector((rnd.uniform(-0.1, 0.1), -0.1, rnd.uniform(1.02, 1.12))), rnd.uniform(0.03, 0.045), sub=1, bumpy=0.25, seed=k) for k in range(9)]
loop = [Vector((0.06, -0.12, 1.05)), Vector((0.12, -0.17, 1.02)), Vector((0.17, -0.17, 0.98)), Vector((0.19, -0.13, 0.96)), Vector((0.18, -0.1, 1.0))]
new_object('guts', merge(lumps + [tube(loop, 0.024, sides=6)]), lambda co: {'spine_01': 0.7, 'pelvis': 0.3}, 'guts')
# the left forearm gnawed to the bone: cut the flesh, put a bone in
lib.cull_where(lambda c, w: dom(w) == 'lowerarm_l' and c.x > 0.5)
a = lib.bone_head('lowerarm_l') + Vector((0.08, 0, 0)); b = lib.bone_head('hand_l')
new_object('ulna', merge([cyl(a, b, 0.012, sides=6), cyl(a + Vector((0, 0.015, 0)), b + Vector((0, 0.015, 0)), 0.01, sides=6)]), rigid('lowerarm_l'), 'bone')
# one curly shoe left (right foot), the other foot bare
for s, sx in (('_r', -1),):
    bb = lib.bone_head('ball' + s); f = lib.bone_head('foot' + s)
    new_object('shoe' + s, ball(Vector((bb.x, (bb.y + f.y) / 2, 0.04)), 0.06, sub=2, squash=(0.9, 2.0, 0.8)), rigid('foot' + s), 'shoes')
    pts = [Vector((bb.x, bb.y - 0.06, 0.03)), Vector((bb.x, bb.y - 0.13, 0.04)), Vector((bb.x, bb.y - 0.17, 0.08)), Vector((bb.x, bb.y - 0.15, 0.12))]
    new_object('toe' + s, merge([tube(pts, lambda t: 0.035 * (1 - t) + 0.006, sides=6), ball(pts[-1], 0.016, sub=1)]), rigid('ball' + s), 'shoes')
folk.scalp('hair', front=1.70, side=1.62, back=1.55, off=0.01)
moblib.elf_ears()
lib.santa_hat(Vector((0, 0.005, 1.68)), 0.118, rnd=rnd, droop=1.6, tilt=0.2, hat='hat', fur='fur')
lib.cull_body()
lib.finish(OUT, 'HALFELF')
