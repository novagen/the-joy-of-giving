# Drunk Lucia: the town's Lucia girl, still going since the 13th. A long white gown stained with
# glögg, a red sash, a crown of lingonberry leaves and burning candles, long blonde hair, and a
# mug of glögg.
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix
import bmesh
import folk, lib
from folk import dom, shell, new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, gauss, TORSO
VENDOR, OUT = folk.argv()
rnd = random.Random(81)
lib.setup(VENDOR, 'female', {
    'skin': (0.94, 0.78, 0.70), 'gown': (0.95, 0.94, 0.92), 'sash': (0.75, 0.04, 0.06), 'hair': (0.95, 0.85, 0.58),
    'leaves': (0.10, 0.35, 0.12), 'candle': (0.97, 0.96, 0.90), 'flame': (1.0, 0.75, 0.20), 'mug': (0.70, 0.10, 0.10), 'socks': (0.95, 0.95, 0.95),
}, eyebrows=True)
folk.soften()
folk.top('gown', 'gown', bottom=0.85, sleeve=0.6, neck=1.52, off=0.016)
folk.socks('socks', 0.12)
folk.shoes('socks', height=0.06, bulk=0.008)
sk = folk.skirt('gown', waist_z=0.98, hem_z=0.10, flare=0.09)
lib.cull_where(lambda c, w: 0.12 < c.z < 0.98 and dom(w) in ('calf_l', 'calf_r'))
sash = lib.ring_around(0.98, 0.03, n=36)
new_object('sash', lib.band(sash, 0.07, 0.01), lambda co: near(co, 4), 'sash')
tails = [tube([sash[3] + Vector((0, -0.015, 0)), sash[3] + Vector((0.02, -0.04, -0.15)), sash[3] + Vector((0.03, -0.05, -0.35))], 0.03, sides=4)]
new_object('sash_tails', merge(tails), lambda co: {'pelvis': 0.5, 'thigh_l': 0.5}, 'sash')
# long hair down the back
folk.scalp('hair', front=1.70, side=1.60, back=1.53, off=0.013)
roots = folk.head_roots(rnd, 110, 1.60, front_limit=-0.05, hc=Vector((0, 0.01, 1.665)), r=0.105)
folk.locks(roots, lambda p: 0.18 + 0.20 * smooth(-0.02, 0.08, p.y), 'hair', rnd, droop=Vector((0, 0.05, 0)), r=0.017, name='longhair')
# crown: lingonberry wreath and four candles
HC = Vector((0, 0.01, 1.665))
wr = [torus(HC + Vector((0, 0, 0.085)), 0.105, 0.022, seg=24, ring=6)]
for k in range(28):
    a = k / 28 * 2 * math.pi
    wr.append(ball(HC + Vector((math.cos(a) * 0.11, math.sin(a) * 0.11, 0.09)), 0.02, sub=1, squash=(1.4, 0.6, 0.7), bumpy=0.2, seed=k))
new_object('wreath', merge(wr), rigid('Head'), 'leaves')
cs, fl = [], []
for k in range(4):
    a = (k + 0.5) / 4 * 2 * math.pi
    p = HC + Vector((math.cos(a) * 0.105, math.sin(a) * 0.105, 0.09))
    cs.append(cyl(p, p + Vector((0, 0, 0.13)), 0.013, sides=8))
    fl.append(ball(p + Vector((0, 0, 0.155)), 0.014, sub=1, squash=(0.7, 0.7, 1.6)))
new_object('candles', merge(cs), rigid('Head'), 'candle')
new_object('flames', merge(fl), rigid('Head'), 'flame')
g = folk.hand_grip('_r')
mug = [cyl(g + Vector((0, -0.02, -0.04)), g + Vector((0, -0.02, 0.07)), 0.04, sides=12), torus(g + Vector((-0.045, -0.02, 0.015)), 0.025, 0.007, axis=Vector((0, 1, 0)), seg=10, ring=4)]
new_object('mug', merge(mug), rigid('hand_r'), 'mug')
lib.cull_body()
lib.finish(OUT, 'LUCIA')
