# Naughty Elf (he): one of Mrs Claus' toys. Bare chest in a leather harness, a spiked collar,
# leather hot pants over red-and-white striped stockings, curly elf shoes, pointy ears, a green elf
# hat with a bell and a candy-cane paddle.   blender -b --python elf_m.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, smooth
VENDOR, OUT = folk.argv()
rnd = random.Random(501)
lib.setup(VENDOR, 'male', {
    'skin': (0.92, 0.72, 0.60), 'leather': (0.04, 0.04, 0.05), 'metal': (0.75, 0.75, 0.78), 'stockings': (0.90, 0.88, 0.85),
    'shoes': (0.08, 0.40, 0.12), 'hat': (0.08, 0.45, 0.15), 'fur': (0.95, 0.93, 0.90), 'hair': (0.85, 0.55, 0.20),
    'cane': (0.92, 0.90, 0.88), 'cuffs': (0.05, 0.05, 0.06),
}, eyebrows=True)
folk.soften(8)
moblib.flatten_back(6)
folk.slim(0.9, 0.9)
folk.trousers('stockings', top=0.85, bottom=0.1, loose=0.004, flare=0.0)
folk.trousers('leather', top=1.0, bottom=0.8, loose=0.012, flare=0.0)
lib.PARTS[-1].name = 'hotpants'
moblib.curly_shoes('shoes')
moblib.harness()
moblib.collar()
for s in ('_l', '_r'):
    h = lib.bone_head('hand' + s); sx = 1 if s == '_l' else -1
    new_object('cuff' + s, lib.band(lib.ring_around(h.z, 0.01, n=16, bones={'lowerarm' + s}, centre=Vector((h.x - sx * 0.04, h.y, 0))), 0.05, 0.012),
               rigid('lowerarm' + s), 'cuffs')
folk.scalp('hair', front=1.70, side=1.62, back=1.55, off=0.01)
moblib.elf_ears()
lib.santa_hat(Vector((0, 0.005, 1.68)), 0.118, rnd=rnd, droop=0.6, tilt=0.15, hat='hat', fur='fur')
# a candy-cane paddle
moblib.wielded('_r', 0.14, 0.016, 'cane', 'paddle_grip', head=lambda b, d: box(b + d * 0.11, (0.22, 0.03, 0.12)))
lib.cull_body()
lib.finish(OUT, 'ELF_M')
