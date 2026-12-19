# Mall Elf on a Smoke Break (union rules: fifteen minutes). A green elf tunic with red trim and a
# belt, red-and-white striped tights, curly-toed elf shoes, a green elf hat, pointy ears and a
# cigarette.
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix
import bmesh
import folk, lib
from folk import dom, shell, new_object, rigid, near, ball, cyl, box, merge, tube, torus, smooth, gauss, TORSO
VENDOR, OUT = folk.argv()
rnd = random.Random(71)
lib.setup(VENDOR, 'female', {
    'skin': (0.92, 0.74, 0.64), 'tunic': (0.08, 0.45, 0.15), 'trim': (0.75, 0.05, 0.06), 'tights': (0.92, 0.92, 0.92),
    'shoes': (0.08, 0.40, 0.12), 'hat': (0.08, 0.45, 0.15), 'fur': (0.95, 0.93, 0.90), 'hair': (0.55, 0.20, 0.08),
    'belt': (0.05, 0.04, 0.04), 'gold': (0.88, 0.68, 0.18), 'paper': (0.95, 0.95, 0.92), 'ember': (1.0, 0.35, 0.05),
}, eyebrows=True)
folk.soften()
folk.trousers('tights', top=1.0, bottom=0.1, loose=0.004, flare=0.0)
tun = folk.top('tunic', 'tunic', bottom=0.9, sleeve=0.6, neck=1.52, off=0.014)
sk = folk.skirt('tunic', waist_z=0.96, hem_z=0.70, flare=0.06)
# zig-zag red trim balls along the hem and cuffs
folk.fur_edges(sk, 'trim', rnd, step=0.03, r=(0.016, 0.02), out=0.008, pred=lambda p: p.z < 0.8, name='hem_trim')
folk.fur_edges(tun, 'trim', rnd, step=0.03, r=(0.014, 0.018), out=0.008, pred=lambda p: abs(p.x) > 0.5, name='cuff_trim')
belt = lib.ring_around(0.96, 0.025, n=36)
new_object('belt', lib.band(belt, 0.05, 0.01), lambda co: near(co, 4), 'belt')
new_object('buckle', box(belt[0] + Vector((0, -0.012, 0)), (0.07, 0.015, 0.05)), rigid('pelvis'), 'gold')
# elf shoes with curled toes
for s, sx in (('_l', 1), ('_r', -1)):
    b = lib.bone_head('ball' + s); f = lib.bone_head('foot' + s)
    shoe = [ball(Vector((b.x, (b.y + f.y) / 2, 0.04)), 0.06, sub=2, squash=(0.9, 2.0, 0.8))]
    pts = [Vector((b.x, b.y - 0.06, 0.03)), Vector((b.x, b.y - 0.13, 0.04)), Vector((b.x, b.y - 0.17, 0.08)), Vector((b.x, b.y - 0.15, 0.12))]
    shoe.append(tube(pts, lambda t: 0.035 * (1 - t) + 0.006, sides=6))
    new_object('shoe' + s, merge(shoe[:1]), rigid('foot' + s), 'shoes')
    new_object('toe' + s, merge(shoe[1:] + [ball(pts[-1], 0.016, sub=1)]), rigid('ball' + s), 'shoes')
lib.cull_where(lambda c, w: c.z < 0.1 and dom(w) in ('foot_l', 'foot_r', 'ball_l', 'ball_r'))
# messy red bun under the hat, pointy ears, cigarette
folk.scalp('hair', front=1.70, side=1.60, back=1.55, off=0.012)
roots = folk.head_roots(rnd, 40, 1.60, front_limit=-0.05, hc=Vector((0, 0.01, 1.665)), r=0.105)
folk.locks(roots, 0.08, 'hair', rnd, r=0.016, name='strands')
HC = Vector((0, 0.005, 1.665))
lib.santa_hat(HC, 0.112, rnd=rnd, droop=0.5, tilt=0.1, hat='hat', fur='trim')
for sx in (1, -1):
    new_object('ear%d' % sx, lib.cone_at(Vector((sx * 0.07, 0.0, 1.66)), Vector((sx * 0.8, 0.25, 0.55)).normalized(), 0.08, 0.025, sides=6), rigid('Head'), 'skin')
c0 = Vector((-0.025, -0.105, 1.585)); c1 = c0 + Vector((-0.03, -0.065, -0.015))
new_object('cig', cyl(c0, c1, 0.005, sides=6), rigid('Head'), 'paper')
new_object('ember', ball(c1 + Vector((-0.002, -0.004, 0)), 0.006, sub=1), rigid('Head'), 'ember')
lib.cull_body()
lib.finish(OUT, 'ELF')
