# Very Naughty Elf (she): Mrs Claus' head of discipline. A red latex elf dress with white fur
# trim, a black corset belt, fishnets, thigh-high boots, a spiked collar, pointy ears, a red elf hat,
# a long blonde ponytail and a tinsel flogger.   blender -b --python elf_f.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, smooth
VENDOR, OUT = folk.argv()
rnd = random.Random(502)
lib.setup(VENDOR, 'female', {
    'skin': (0.94, 0.76, 0.66), 'latex': (0.70, 0.02, 0.05), 'fur': (0.95, 0.93, 0.90), 'leather': (0.04, 0.04, 0.05),
    'metal': (0.75, 0.75, 0.78), 'boots': (0.03, 0.03, 0.04), 'tights': (0.15, 0.12, 0.12), 'hat': (0.70, 0.03, 0.05),
    'hair': (0.92, 0.80, 0.50), 'tinsel': (0.90, 0.75, 0.20), 'grip': (0.06, 0.06, 0.07),
}, eyebrows=True)
folk.soften(6)
folk.trousers('tights', top=1.0, bottom=0.2, loose=0.003, flare=0.0)
lib.boots(0.62, mat='boots', heel=0.05)
dress = folk.top('dress', 'latex', bottom=0.9, sleeve=0.0, neck=1.42, off=0.01,
                 keep=lambda co, w: not (co.z > 1.36 and abs(co.x) < 0.06 and co.y < 0))
sk = folk.skirt('latex', waist_z=0.98, hem_z=0.74, flare=0.05)
folk.fur_edges(sk, 'fur', rnd, step=0.03, r=(0.016, 0.02), out=0.008, pred=lambda p: p.z < 0.8, name='hem_fur')
belt = lib.ring_around(1.05, 0.02, n=36)
new_object('corset_belt', lib.band(belt, 0.12, 0.012), lambda co: near(co, 4), 'leather')
moblib.collar()
for s in ('_l', '_r'):  # opera gloves in black latex
    def glove(co, w, s=s):
        d = folk.dom(w) or ''
        return d in ('lowerarm' + s, 'hand' + s) or (d.endswith(s) and any(f in d for f in folk.FINGERS))
    folk.shell('glove' + s, glove, 0.006, 'leather', cull_body=True)
# blonde ponytail, red elf hat, pointy ears
folk.scalp('hair', front=1.70, side=1.60, back=1.55, off=0.012)
pts = [Vector((0, 0.10, 1.72)), Vector((0, 0.15, 1.68)), Vector((0, 0.17, 1.55)), Vector((0, 0.16, 1.42)), Vector((0, 0.15, 1.33))]
new_object('ponytail', tube(pts, lambda t: 0.04 * (1 - 0.6 * t) + 0.01, sides=8), lambda co: {'Head': 0.6, 'neck_01': 0.4}, 'hair')
moblib.elf_ears()
lib.santa_hat(Vector((0, 0.0, 1.67)), 0.112, rnd=rnd, droop=0.5, tilt=-0.1, hat='hat', fur='fur')
# tinsel flogger: a short handle, a tuft of tinsel strands
def tails(b, d):
    out = []
    for k in range(9):
        a = k / 9 * 2 * math.pi
        off = Vector((0, math.cos(a), math.sin(a))) * 0.02
        out.append(tube([b + off, b + d * 0.12 + off * 2, b + d * 0.26 + off * 3 + Vector((0, 0, -0.02))], 0.006, sides=4))
    return merge(out)
moblib.wielded('_r', 0.15, 0.015, 'grip', 'flogger', head=tails, head_mat='tinsel')
lib.cull_body()
lib.finish(OUT, 'ELF_F')
