# Nisse the Flasher: dressed for the weather, underneath not so much. A skinny stooped old man in
# a beige trench coat to the knees, bare hairy shins, black socks held up by suspenders, sandals,
# a brown hat and a big moustache.
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix
import bmesh
import folk, lib
from folk import dom, shell, new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, gauss, TORSO
VENDOR, OUT = folk.argv()
rnd = random.Random(61)
lib.setup(VENDOR, 'male', {
    'skin': (0.86, 0.68, 0.58), 'coat': (0.72, 0.60, 0.40), 'socks': (0.05, 0.05, 0.05), 'sandals': (0.35, 0.22, 0.12),
    'hat': (0.30, 0.20, 0.12), 'band': (0.10, 0.08, 0.06), 'hair': (0.80, 0.78, 0.75), 'belt': (0.55, 0.45, 0.30),
}, eyebrows=True)
folk.soften()
folk.slim(0.82, 0.86)
folk.hunch(7)
folk.top('coat', 'coat', bottom=0.82, sleeve=0.6, neck=1.52, off=0.026, solid=0.006)
folk.coat_tails('coat', top_z=0.98, hem_z=0.50, grow=0.035)
belt = lib.ring_around(1.0, 0.04, n=36)
new_object('belt', lib.band(belt, 0.04, 0.008), lambda co: near(co, 4), 'belt')
folk.socks('socks', 0.30)
folk.shoes('sandals', height=0.05, bulk=0.02)
# sock suspenders
for s, sx in (('_l', 1), ('_r', -1)):
    k = lib.bone_head('calf' + s)
    new_object('garter' + s, lib.band(lib.ring_around(0.29, 0.006, n=20, bones={'calf' + s}, centre=Vector((k.x, k.y, 0))), 0.02, 0.004), rigid('calf' + s), 'band')
# fedora
HC = Vector((0, 0.01, 1.70))
hat = [cyl(HC + Vector((0, 0, 0.055)), HC + Vector((0, 0, 0.065)), 0.19, sides=20), cyl(HC + Vector((0, 0, 0.06)), HC + Vector((0, 0, 0.19)), 0.115, 0.1, sides=16)]
new_object('hat', merge(hat), rigid('Head'), 'hat')
new_object('hatband', cyl(HC + Vector((0, 0, 0.065)), HC + Vector((0, 0, 0.095)), 0.117, sides=16), rigid('Head'), 'band')
folk.scalp('hair', front=1.66, side=1.64, back=1.58, off=0.008, bald_top=True)
# walrus moustache
mo = []
for i in range(14):
    x = (i / 13 - 0.5) * 0.1
    root = Vector((x, -0.115, 1.635))
    mo.append(tube([root, root + Vector((x * 0.4, -0.015, -0.03)), root + Vector((x * 0.7, -0.01, -0.06))], 0.01, sides=4))
new_object('moustache', merge(mo), rigid('Head'), 'hair')
lib.cull_body()
lib.finish(OUT, 'NISSE')
