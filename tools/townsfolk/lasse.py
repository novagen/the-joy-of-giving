# Fat Lasse, pawnbroker, fence and glögg dealer (runs the shop). A huge hairy gut in a stained vest,
# a filthy apron, gold chains, grey joggers sliding down, plastic clogs, a dirty Santa hat and a
# cigarette.   blender -b --python lasse.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import folk, lib
from folk import dom, shell, new_object, rigid, near, ball, cyl, merge, tube, smooth, TORSO, box, torus
import bmesh

VENDOR, OUT = folk.argv()
rnd = random.Random(11)
lib.setup(VENDOR, 'male', {
    'skin': (0.86, 0.62, 0.50), 'vest': (0.88, 0.86, 0.78), 'joggers': (0.42, 0.42, 0.44), 'apron': (0.80, 0.76, 0.66),
    'clogs': (0.15, 0.45, 0.20), 'gold': (0.88, 0.68, 0.18), 'hat': (0.50, 0.05, 0.06), 'fur': (0.85, 0.82, 0.74),
    'hair': (0.25, 0.20, 0.16), 'paper': (0.95, 0.95, 0.92), 'ember': (1.0, 0.35, 0.05),
}, eyebrows=True)
folk.soften()

folk.gut(0.95, sag=1.4, moobs=1.4)

# joggers sliding down at the back, vest that doesn't cover the bottom of the gut
folk.trousers('joggers', top=0.95, bottom=0.07, loose=0.02, flare=0.02, back_drop=0.06)
folk.top('vest', 'vest', bottom=1.0, sleeve=0.0, neck=1.48, off=0.01,
         keep=lambda co, w: not (abs(co.x) > 0.13 and co.z > 1.38 and abs(co.y) < 0.12) and not (co.y < -0.05 and abs(co.x) < 0.1 and co.z > 1.42))
folk.shoes('clogs', height=0.11, bulk=0.03)

# a filthy apron tied round the gut (a curved panel in front of the belly)
me = lib.S['me']
ap = bmesh.new(); rows = []
cols = [-0.22 + 0.44 * i / 6 for i in range(7)]
for j in range(10):
    t = j / 9; z = 1.30 - 0.62 * t
    row = []
    for x in cols:
        # drape: the front-most body point at this x anywhere between here and the top of the apron
        ys = [v.co.y for v in me.vertices if abs(v.co.x - x) < 0.035 and z - 0.02 < v.co.z < 1.32 and v.co.y < 0.05]
        y = (min(ys) if ys else -0.2) - 0.03
        if z < 0.95: y = y + (-0.17 - y) * smooth(0.95, 0.68, z)  # tucks back in under the gut
        row.append(ap.verts.new(Vector((x * (1 + 0.15 * t), y, z))))
    rows.append(row)
for j in range(9):
    for i in range(6):
        ap.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
def apw(co):
    t = smooth(0.95, 0.7, co.z); side = smooth(-0.05, 0.05, co.x)
    return {'spine_01': 1 - t + 1e-3, 'thigh_l': t * side, 'thigh_r': t * (1 - side)}
o = new_object('apron', ap, apw, 'apron')
m = o.modifiers.new('Solidify', 'SOLIDIFY'); m.thickness = 0.006; o.modifiers.move(1, 0)
for sx in (1, -1):  # neck straps
    pts = [Vector((sx * 0.2, rows[0][0].co.y + 0.01, 1.30)), Vector((sx * 0.11, -0.12, 1.45)), Vector((sx * 0.07, -0.02, 1.53)), Vector((0, 0.05, 1.54))]
    new_object('strap%d' % sx, tube(pts, 0.009, sides=4), lambda co: near(co, 4), 'apron')

# gold chains on the hairy chest
ch = []
for k, (z, sag) in enumerate(((1.50, 0.13), (1.49, 0.20))):
    pts = lib.catenary(Vector((0.09, -0.06, z)), Vector((-0.09, -0.06, z)), sag, n=14)
    pts = [Vector((p.x, -0.11 - 0.05 * math.sin(math.pi * i / 14) - 0.02 * k, p.z)) for i, p in enumerate(pts)]
    ch.append(lib.chain(pts, 0.02))
ch.append(ball(Vector((0, -0.19, 1.29)), 0.025, sub=1, squash=(1, 0.4, 1)))
new_object('chains', merge(ch), lambda co: near(co, 3, only=TORSO), 'gold')
# rings on every finger he has left
rg = []
for s in ('_l', '_r'):
    for f in ('index_01', 'middle_01', 'ring_01'):
        p = lib.bone_head(f + s); sx = 1 if s == '_l' else -1
        rg.append(lib.torus(p + Vector((sx * 0.02, 0, 0)), 0.011, 0.004, axis=Vector((1, 0, 0)), seg=8, ring=4))
new_object('rings', merge(rg), lambda co: near(co, 2), 'gold')

# head: greasy short hair at the sides, dirty Santa hat, stubble is paint, cigarette
folk.scalp('hair', front=1.74, side=1.64, back=1.58, off=0.008)
HC = Vector((0, 0.005, 1.70))
lib.santa_hat(HC, 0.125, rnd=rnd, droop=1.3, tilt=0.03)
c0 = Vector((0.03, -0.115, 1.615)); c1 = c0 + Vector((0.025, -0.07, -0.012))
new_object('cig', cyl(c0, c1, 0.0055, sides=6), rigid('Head'), 'paper')
new_object('ember', ball(c1 + Vector((0.002, -0.004, 0)), 0.0065, sub=1), rigid('Head'), 'ember')

lib.cull_body()
lib.finish(OUT, 'LASSE')
