# Helpers shared by the mob scripts (headless Blender), on top of tools/townsfolk/folk.py and
# tools/bosses/cloud/lib.py.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'townsfolk'))
from mathutils import Vector
import folk, lib
from lib import new_object, rigid, box, tube, merge


def carried(s, length, width, thick, mat, name, handle='rope', gap=0.06):
    """a bag or box carried by its handle in hand s ('_l'/'_r'). Modelled in the T-pose sticking out
    along the arm, so it hangs straight down when the arm hangs down (which is most of the time in
    the zombie and walk clips). length = top to bottom of the bag, width = front to back."""
    g = folk.hand_grip(s); sx = 1 if s == '_l' else -1
    top = g + Vector((sx * gap, 0, 0))
    c = top + Vector((sx * length / 2, 0, 0))
    parts = [box(c, (length, width, thick))]
    if handle == 'strap':  # a plastic carry strap over the top of a box
        parts.append(tube([top + Vector((0, -width * 0.25, thick * 0.4)), g + Vector((0, 0, 0.02)), top + Vector((0, width * 0.25, thick * 0.4))], 0.008, sides=4, close=False))
    if handle == 'rope':
        parts.append(tube([top + Vector((0, -width * 0.3, 0)), g + Vector((0, -0.01, 0.0)), top + Vector((0, width * 0.3, 0))], 0.006, sides=4, close=False))
    return new_object(name, merge(parts), rigid('hand' + s), mat)


def flatten_back(repeat=12):
    """iron out the superhero's back muscles (folk.soften only does the front)"""
    lib.smooth_body(lambda co, w: sum(w.get(k, 0) for k in lib.TORSO) + w.get('clavicle_l', 0) + w.get('clavicle_r', 0) > 0.4
                    and co.y > 0.0 and 0.9 < co.z < 1.5, 0.5, repeat)


def collar(mat='leather', spikes='metal', z=1.49, ring=True, bell=False):
    """a studded dog collar with a leash ring (and a jingle bell)"""
    col = lib.ring_around(z, 0.012, n=28, bones={'neck_01', 'Head'})
    new_object('collar', lib.band(col, 0.035, 0.01), lambda co: {'neck_01': 1.0}, mat)
    sp = []
    for p in col:
        o = Vector((p.x, p.y, 0)).normalized()
        if o.y > 0.3: continue
        sp.append(lib.cone_at(p + o * 0.01, o, 0.025, 0.007, sides=5))
    fr = col[0] + Vector((0, -0.02, -0.035))
    if ring: sp.append(lib.torus(fr, 0.02, 0.005, axis=Vector((0, 1, 0)), seg=12, ring=4))
    if bell: sp.append(lib.ball(fr + Vector((0, -0.01, -0.035)), 0.022, sub=2))
    new_object('collar_studs', merge(sp), lambda co: {'neck_01': 1.0}, spikes)
    return fr


def harness(mat='leather', metal='metal', front=True):
    """leather chest harness: two straps over the shoulders that cross in an O-ring on the chest,
    and a band round the ribs"""
    me = lib.S['me']
    def surf(x, z, back=False, out=0.012):
        ys = [v.co.y for v in me.vertices if abs(v.co.x - x) < 0.025 and abs(v.co.z - z) < 0.025 and abs(v.co.x) < 0.3]
        if not ys: return None
        return Vector((x, (max(ys) + out) if back else (min(ys) - out), z))
    ringc = surf(0, 1.27)
    parts = []
    for sx in (1, -1):
        pts = [surf(sx * 0.13, 1.47, back=True), Vector((sx * 0.13, 0.0, 1.53)), surf(sx * 0.12, 1.45), surf(sx * 0.07, 1.36), ringc + Vector((sx * 0.02, 0, 0))]
        pts = [p for p in pts if p]
        parts.append(tube(pts, 0.012, sides=4, close=False))
        pts = [ringc + Vector((sx * 0.02, 0, 0)), surf(sx * 0.1, 1.2), surf(sx * 0.17, 1.14), surf(sx * 0.12, 1.2, back=True), surf(0, 1.22, back=True)]
        parts.append(tube([p for p in pts if p], 0.012, sides=4, close=False))
    new_object('harness', merge(parts), lambda co: lib.near(co, 4, only=lib.TORSO | {'clavicle_l', 'clavicle_r'}), mat)
    new_object('harness_ring', lib.torus(ringc + Vector((0, -0.01, 0)), 0.03, 0.007, axis=Vector((0, 1, 0)), seg=14, ring=4), lambda co: {'spine_03': 1.0}, metal)


def elf_ears(mat='skin', z=1.66, length=0.08):
    for sx in (1, -1):
        new_object('ear%d' % sx, lib.cone_at(Vector((sx * 0.07, 0.0, z)), Vector((sx * 0.8, 0.25, 0.55)).normalized(), length, 0.025, sides=6), rigid('Head'), mat)


def wielded(s, length, radius, mat, name, head=None, head_mat=None):
    """a stick-like weapon held in hand s, along the arm (so it points where the fist points)"""
    g = folk.hand_grip(s); sx = 1 if s == '_l' else -1
    a = g + Vector((-sx * 0.04, 0, 0)); b = g + Vector((sx * length, 0, 0))
    new_object(name, lib.cyl(a, b, radius, sides=8), rigid('hand' + s), mat)
    if head:  # head(end point, outward direction along the arm) -> bmesh
        new_object(name + '_head', head(b, Vector((sx, 0, 0))), rigid('hand' + s), head_mat or mat)
    return b


def curly_shoes(mat='shoes'):
    for s, sx in (('_l', 1), ('_r', -1)):
        b = lib.bone_head('ball' + s); f = lib.bone_head('foot' + s)
        new_object('shoe' + s, lib.ball(Vector((b.x, (b.y + f.y) / 2, 0.04)), 0.06, sub=2, squash=(0.9, 2.0, 0.8)), rigid('foot' + s), mat)
        pts = [Vector((b.x, b.y - 0.06, 0.03)), Vector((b.x, b.y - 0.13, 0.04)), Vector((b.x, b.y - 0.17, 0.08)), Vector((b.x, b.y - 0.15, 0.12))]
        new_object('toe' + s, merge([tube(pts, lambda t: 0.035 * (1 - t) + 0.006, sides=6), lib.ball(pts[-1], 0.016, sub=1)]), rigid('ball' + s), mat)
    lib.cull_where(lambda c, w: c.z < 0.1 and folk.dom(w) in ('foot_l', 'foot_r', 'ball_l', 'ball_r'))


def horns(mat='horn', base_z=1.75, spread=0.06, length=0.12, r=0.022, curl=1.0, name='horns'):
    """a pair of curved devil horns on the forehead"""
    parts = []
    for sx in (1, -1):
        b = Vector((sx * spread, -0.04, base_z))
        pts = [b + Vector((sx * 0.03 * t * curl, 0.04 * t * t * curl, length * t)) for t in [k / 6 for k in range(7)]]
        parts.append(tube(pts, lambda t: r * (1 - 0.9 * t) + 0.002, sides=6))
    return new_object(name, merge(parts), rigid('Head'), mat)


def robe(mat, hem=0.1, top=0.98, flare=0.09, name='robe'):
    """an ankle-length robe skirt (cassock, cultist robe, nightgown)"""
    return folk.skirt(mat, waist_z=top, hem_z=hem, flare=flare)


def hood(mat, hc=Vector((0, 0.01, 1.67)), r=0.135, name='hood'):
    """a deep hood: a cowl round the back and sides of the head, open at the face, with a peak"""
    import bmesh, math
    bm = bmesh.new(); rows = []
    for j in range(8):
        v = j / 7; el = -0.75 + 2.0 * v  # elevation from under the jaw to over the top
        row = []
        for i in range(13):
            a = math.pi * (0.3 + 1.4 * i / 12)  # round the back, leaving the face open
            rr = r * (1.05 + 0.1 * v)
            p = hc + Vector((math.sin(a) * math.cos(el) * rr, -math.cos(a) * math.cos(el) * rr * 1.1, math.sin(el) * rr))
            if v > 0.85: p += Vector((0, 0.04 * (v - 0.85) / 0.15, 0.04 * (v - 0.85) / 0.15))
            row.append(bm.verts.new(p))
        rows.append(row)
    for j in range(7):
        for i in range(12):
            bm.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
    o = new_object(name, bm, lambda co: {'Head': 0.8, 'neck_01': 0.2}, mat)
    m = o.modifiers.new('Solidify', 'SOLIDIFY'); m.thickness = 0.01; o.modifiers.move(1, 0)
    return o
