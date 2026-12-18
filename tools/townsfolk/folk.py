# Shared clothes and body helpers for the townsfolk scripts (headless Blender). Builds on the boss
# modelling helpers in tools/bosses/cloud/lib.py: same Quaternius Superhero bodies and 65-bone rig,
# Blender coordinates (metres, +Z up, the character faces -Y, its left hand is at +X).
import os, sys, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bosses', 'cloud'))
import bmesh
from mathutils import Vector
import lib
from lib import gauss, smooth, dominant as dom, TORSO, shell, new_object, rigid, near, ball, cyl, box, merge, tube, torus, cone_at

LEG = ('pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'spine_01')
ARM = ('upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r')
FINGERS = ('index', 'middle', 'ring', 'pinky', 'thumb')
UPPER = TORSO | {'clavicle_l', 'clavicle_r', 'neck_01'} | set(ARM)


def argv():
    a = sys.argv[sys.argv.index('--') + 1:]
    return a[0], a[1]


def gut(size=1.0, z=1.06, sag=1.0, moobs=1.0, butt=1.0):
    """a beer belly (size 1 = Mall Santa's), wider waist, thicker neck and limbs"""
    def f(co, w):
        torso = sum(w.get(k, 0) for k in TORSO)
        front = smooth(0.06, -0.10, co.y)
        bel = gauss((co.z - z) / 0.19) * gauss(co.x / 0.21) * front * torso
        co.y -= 0.32 * size * bel
        co.z -= 0.07 * size * sag * bel * smooth(1.2, 0.95, co.z)
        for sx in (0.09, -0.09):
            co.y -= 0.045 * size * moobs * gauss((co.x - sx) / 0.07) * gauss((co.z - 1.33) / 0.07) * front * torso
        side = gauss((co.z - z) / 0.2) * torso
        co.x *= 1 + 0.24 * size * side
        co.y = 0.02 + (co.y - 0.02) * (1 + 0.14 * size * side)
        b = gauss((co.z - 0.88) / 0.1) * smooth(0.02, 0.12, co.y) * (w.get('pelvis', 0) + 0.5 * w.get('thigh_l', 0) + 0.5 * w.get('thigh_r', 0))
        co.y += 0.04 * size * butt * b
        neck = w.get('neck_01', 0) + 0.5 * w.get('Head', 0) * smooth(1.62, 1.56, co.z)
        if neck > 0:
            co.x *= 1 + 0.25 * size * neck
            co.y = 0.03 + (co.y - 0.03) * (1 + 0.2 * size * neck)
        a = sum(w.get(k, 0) for k in ARM)
        if a > 0:
            dy, dz = co.y - 0.07, co.z - 1.456
            co.y, co.z = 0.07 + dy * (1 + 0.22 * size * a), 1.456 + dz * (1 + 0.22 * size * a)
        for s, sx in (('_l', 0.114), ('_r', -0.114)):
            l = w.get('thigh' + s, 0) + 0.6 * w.get('calf' + s, 0)
            if l > 0:
                co.x = sx + (co.x - sx) * (1 + 0.16 * size * l)
                co.y = 0.04 + (co.y - 0.04) * (1 + 0.16 * size * l)
    lib.smooth_body(lambda co, w: sum(w.get(k, 0) for k in TORSO) > 0.5 and co.y < 0.0 and 0.95 < co.z < 1.42, 0.6, 12)
    lib.reshape(f)
    lib.smooth_body(lambda co, w: sum(w.get(k, 0) for k in TORSO) > 0.3 and 0.85 < co.z < 1.42, 0.5, 4)


def slim(k=0.85, shoulders=0.9):
    """thinner limbs and torso (a skinny man, not a superhero)"""
    def f(co, w):
        torso = sum(w.get(t, 0) for t in TORSO) + w.get('clavicle_l', 0) + w.get('clavicle_r', 0)
        if torso > 0:
            kk = 1 - (1 - (shoulders if co.z > 1.3 else k)) * torso
            co.x *= kk; co.y = 0.02 + (co.y - 0.02) * (1 - (1 - k) * torso)
        a = sum(w.get(t, 0) for t in ARM)
        if a > 0:
            dy, dz = co.y - 0.07, co.z - 1.456
            co.y, co.z = 0.07 + dy * (1 - (1 - k) * a), 1.456 + dz * (1 - (1 - k) * a)
        for s, sx in (('_l', 0.114), ('_r', -0.114)):
            l = w.get('thigh' + s, 0) + w.get('calf' + s, 0)
            if l > 0:
                co.x = sx + (co.x - sx) * (1 - (1 - k) * l)
                co.y = 0.04 + (co.y - 0.04) * (1 - (1 - k) * l)
    lib.smooth_body(lambda co, w: sum(w.get(t, 0) for t in TORSO) > 0.5 and co.y < 0.0 and 0.95 < co.z < 1.42, 0.5, 8)
    lib.reshape(f)


def hunch(deg=12, from_z=1.15):
    """bend the upper body forward (old age); the rig keeps working because bones are not moved,
    so keep it mild"""
    a = math.radians(deg)
    def f(co, w):
        if co.z <= from_z: return
        t = smooth(from_z, from_z + 0.4, co.z)
        dz = co.z - from_z
        co.y -= math.sin(a * t) * dz
    lib.reshape(f)


def trousers(mat, top=0.98, bottom=0.08, loose=0.012, flare=0.012, back_drop=0.0):
    return shell('trousers', lambda co, w: bottom < co.z < top - back_drop * smooth(-0.02, 0.12, co.y) and dom(w) in LEG,
                 lambda co: loose + flare * smooth(0.7, 0.3, co.z), mat, cull_body=True)


def top(name, mat, bottom=0.9, sleeve=0.64, neck=1.52, off=0.012, solid=0.0, keep=None, front_open=0.0):
    """shirt / jumper / jacket: torso + arms down to |x| < sleeve (0.64 = wrist, 0.35 short sleeve, 0 none)"""
    def k(co, w):
        d = dom(w)
        if d not in UPPER or co.z < bottom: return False
        if d == 'neck_01' and co.z > neck: return False
        if co.z > neck and abs(co.x) < 0.1: return False
        if d in ARM or d in ('clavicle_l', 'clavicle_r'):
            if abs(co.x) > sleeve: return False
        if front_open and co.y < 0.0 and abs(co.x) < front_open: return False
        return keep(co, w) if keep else True
    return shell(name, k, off if not callable(off) else off, mat, solid=solid, cull_body=True)


def skirt(mat, waist_z=0.98, hem_z=0.56, flare=0.035, n=40):
    waist = lib.ring_around(waist_z, 0.012, n=n, bones=set(TORSO) | {'thigh_l', 'thigh_r'})
    hips = lib.ring_around(0.84, 0.02, n=n, bones={'pelvis', 'thigh_l', 'thigh_r'})
    hem = lib.ring_around(hem_z, flare, n=n, bones={'thigh_l', 'thigh_r', 'calf_l', 'calf_r'})
    sk = bmesh.new(); rings = []
    for j in range(9):
        t = j / 8; ring = []
        for a_, h_, m_ in zip(waist, hips, hem):
            ring.append(sk.verts.new(a_.lerp(h_, t / 0.4) if t < 0.4 else h_.lerp(m_, (t - 0.4) / 0.6)))
        rings.append(ring)
    for j in range(8):
        for i in range(n):
            sk.faces.new((rings[j][i], rings[j + 1][i], rings[j + 1][(i + 1) % n], rings[j][(i + 1) % n]))
    def w(co):
        t = smooth(waist_z - 0.03, hem_z + 0.06, co.z); side = smooth(-0.06, 0.06, co.x)
        return {'pelvis': 1 - t + 1e-3, 'thigh_l': t * side, 'thigh_r': t * (1 - side)}
    o = new_object('skirt', sk, w, mat)
    m = o.modifiers.new('Solidify', 'SOLIDIFY'); m.thickness = 0.006; o.modifiers.move(1, 0)
    lib.cull_where(lambda c, ww: hem_z + 0.05 < c.z < waist_z - 0.02 and dom(ww) in ('pelvis', 'thigh_l', 'thigh_r'))
    return o


def coat_tails(mat, top_z=0.98, hem_z=0.45, grow=0.04, gap=0.0):
    """the lower half of a long coat: two panels per side hanging round each leg (so legs can walk)"""
    parts = []
    for bone, sx in (('thigh_l', 1), ('thigh_r', -1)):
        bm = bmesh.new(); rows = []; N = 14
        for j in range(8):
            t = j / 7; z = top_z - (top_z - hem_z) * t
            ring = lib.ring_around(z, grow + 0.05 * t, n=28, bones={'pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'} | set(TORSO))
            # keep the half of the loop on this side
            pts = [p for p in ring if p.x * sx >= -0.005]
            pts.sort(key=lambda p: math.atan2(p.y, p.x * sx))
            if gap: pts = [p for p in pts if not (p.y < 0 and abs(p.x) < gap)]
            rows.append([bm.verts.new(p) for p in pts])
        m = min(len(r) for r in rows)
        rows = [r[:m] for r in rows]
        for j in range(7):
            for i in range(m - 1):
                q = (rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i])
                bm.faces.new(q if sx > 0 else tuple(reversed(q)))
        def w(co, bone=bone):
            t = smooth(top_z, top_z - 0.3, co.z)
            return {'pelvis': 1 - t + 1e-3, bone: t}
        o = new_object('coat_' + bone, bm, w, mat)
        mm = o.modifiers.new('Solidify', 'SOLIDIFY'); mm.thickness = 0.008; o.modifiers.move(1, 0)
        parts.append(o)
    return parts


def shoes(mat='shoes', height=0.1, bulk=0.025):
    def post(co):
        if co.z < 0.03: co = Vector((co.x, co.y, -0.018))
        return co
    return shell('shoes', lambda co, w: co.z < height and dom(w) in ('foot_l', 'foot_r', 'ball_l', 'ball_r', 'calf_l', 'calf_r'),
                 lambda co: bulk, mat, cull_body=True, post=post)


def socks(mat, height=0.3):
    return shell('socks', lambda co, w: co.z < height and dom(w) in ('foot_l', 'foot_r', 'ball_l', 'ball_r', 'calf_l', 'calf_r'),
                 0.004, mat, cull_body=True)


def scalp(mat, front=1.70, side=1.62, back=1.52, off=0.012, bald_top=False, name='hair'):
    """short hair cap: everything on the head above a line that drops from the forehead to the nape"""
    def k(co, w):
        if dom(w) != 'Head': return False
        f = smooth(-0.06, 0.06, co.y)  # 0 at the face, 1 at the back
        lim = front + (back - front) * f
        if abs(co.x) > 0.06: lim = min(lim, side + (back - side) * f)
        if bald_top and co.z > 1.74 and abs(co.x) < 0.06 and co.y < 0.04: return False
        return co.z > lim
    return shell(name, k, off, mat)


def locks(roots, length, mat, rnd, droop=Vector((0, 0.02, 0)), r=0.014, name='locks', bone=None):
    """strands of hair: each root goes down by length, curving with droop"""
    out = []
    for i, root in enumerate(roots):
        L = length(root) if callable(length) else length
        pts = []
        for k in range(6):
            t = k / 5
            o = Vector((root.x, root.y, 0)); o = o.normalized() * 0.02 * t if o.length > 1e-4 else Vector()
            pts.append(root + o + droop * t + Vector((0, 0, -L * t)) + Vector((math.sin(t * 7 + i), math.cos(t * 5 + i), 0)) * 0.006)
        out.append(tube(pts, lambda t: r * (1 - 0.6 * t) + 0.003, sides=4))
    w = (lambda co: {'Head': 0.7, 'neck_01': 0.3}) if bone is None else rigid(bone)
    return new_object(name, merge(out), w, mat)


def head_roots(rnd, n, zmin, front_limit=-0.04, hc=Vector((0, 0.01, 1.68)), r=0.11):
    pts = []
    while len(pts) < n:
        a = rnd.uniform(0, 2 * math.pi); z = rnd.uniform(zmin, hc.z + r * 0.9)
        rr = r * math.sqrt(max(0.05, 1 - ((z - hc.z) / (r * 1.05)) ** 2))
        p = Vector((hc.x + math.cos(a) * rr, hc.y + math.sin(a) * rr * 1.1, z))
        if p.y < front_limit and z < hc.z + r * 0.55: continue  # keep the face clear
        pts.append(p)
    return pts


def fur_edges(obj, mat, rnd, step=0.028, r=(0.024, 0.032), out=0.018, pred=None, name=None):
    bm = bmesh.new(); bm.from_mesh(obj.data); bm.normal_update()
    fur = []; acc = 0
    for e in bm.edges:
        if not e.is_boundary: continue
        p = (e.verts[0].co + e.verts[1].co) / 2
        if pred and not pred(p): continue
        acc += e.calc_length()
        if acc < step: continue
        acc = 0; n = (e.verts[0].normal + e.verts[1].normal).normalized()
        fur.append(ball(p + n * out, rnd.uniform(*r), sub=1, bumpy=0.15, seed=len(fur)))
    return new_object(name or obj.name + '_fur', merge(fur), lambda co: near(co, 4), mat)


def held(bone, bm, mat, name):
    return new_object(name, bm, rigid(bone), mat)


def bottle(at, axis, mat='bottle', r=0.035, L=0.2):
    a = at; b = at + axis.normalized() * L
    n = b + axis.normalized() * 0.05; t = n + axis.normalized() * 0.06
    return merge([cyl(a, b, r, sides=10), cyl(b, n, r, r * 0.4, sides=10), cyl(n, t, r * 0.38, sides=8)])


def hand_grip(s):
    """a point in the palm of hand s ('_l'/'_r'), slightly in front of the fingers"""
    h = lib.bone_head('hand' + s); sx = 1 if s == '_l' else -1
    return h + Vector((sx * 0.08, -0.03, -0.02))


def soften(repeat=6):
    """iron out the superhero's six-pack and bulging arms a bit (ordinary townsfolk)"""
    lib.smooth_body(lambda co, w: (sum(w.get(k, 0) for k in TORSO) > 0.4 and co.y < 0.02 and 0.9 < co.z < 1.45)
                    or sum(w.get(k, 0) for k in ARM) > 0.6, 0.5, repeat)
