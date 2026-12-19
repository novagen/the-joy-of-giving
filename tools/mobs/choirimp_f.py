# Choir Imp (she): a possessed Lucia singer. Red devil skin, horns through a crown of burning
# candles, a long white gown with a red sash, a black hymn book, long black hair, a pointed tail.
#   blender -b --python choirimp_f.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(902)
lib.setup(VENDOR, 'female', {
    'skin': (0.75, 0.15, 0.10), 'gown': (0.95, 0.94, 0.90), 'sash': (0.70, 0.02, 0.05), 'horn': (0.20, 0.15, 0.12),
    'hair': (0.06, 0.05, 0.05), 'book': (0.10, 0.08, 0.08), 'candle': (0.95, 0.93, 0.85), 'flame': (1.0, 0.55, 0.05), 'leaves': (0.15, 0.35, 0.12),
}, eyebrows=True)
folk.soften(6)
folk.top('gown', 'gown', bottom=0.9, sleeve=0.6, neck=1.5, off=0.018)
moblib.robe('gown', hem=0.06, top=1.0, flare=0.1)
sash = lib.ring_around(1.0, 0.03, n=32)
new_object('sash', lib.band(sash, 0.07, 0.01), lambda co: near(co, 4), 'sash')
folk.scalp('hair', front=1.70, side=1.60, back=1.55, off=0.012)
roots = folk.head_roots(rnd, 60, 1.58, front_limit=-0.05, hc=Vector((0, 0.01, 1.665)), r=0.105)
folk.locks(roots, lambda p: rnd.uniform(0.25, 0.35), 'hair', rnd, droop=Vector((0, 0.04, 0)), r=0.018, name='long_hair')
moblib.horns(base_z=1.75, spread=0.05, length=0.12)
# Lucia crown: a lingonberry wreath with burning candles
HC = Vector((0, 0.005, 1.72))
wreath = lib.torus(HC, 0.105, 0.02, seg=20, ring=6)
new_object('wreath', wreath, rigid('Head'), 'leaves')
cand, fl = [], []
for k in range(7):
    a = k / 7 * 2 * math.pi; p = HC + Vector((math.sin(a) * 0.105, -math.cos(a) * 0.105, 0.01))
    cand.append(cyl(p, p + Vector((0, 0, 0.11)), 0.012, sides=6)); fl.append(ball(p + Vector((0, 0, 0.13)), 0.015, sub=1, squash=(0.8, 0.8, 1.6)))
new_object('candles', merge(cand), rigid('Head'), 'candle')
new_object('flames', merge(fl), rigid('Head'), 'flame')
tail = [Vector((0, 0.12, 0.92)), Vector((0, 0.3, 0.8)), Vector((0.05, 0.38, 0.5)), Vector((-0.04, 0.45, 0.3))]
new_object('tail', tube(tail, lambda t: 0.022 * (1 - 0.7 * t), sides=6), lambda co: {'pelvis': 1.0}, 'skin')
new_object('tail_tip', lib.cone_at(tail[-1], Vector((-0.6, 0.6, -0.2)).normalized(), 0.07, 0.035, sides=4), lambda co: {'pelvis': 1.0}, 'skin')
moblib.carried('_r', 0.2, 0.15, 0.04, 'book', 'hymnbook', handle=None, gap=0.0)
lib.cull_body()
lib.finish(OUT, 'CHOIRIMP_F')
