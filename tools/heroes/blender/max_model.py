# Max Blasphemy, modelled in Blender (run headless, see README.md next to this file).
#
#   blender -b --python max_model.py -- <vendor dir> <out .blend>
#
# Starts from Quaternius' CC0 Superhero_Male body and its 65-bone rig (the same skeleton as the
# animation library the game uses), reshapes it into a beer-bellied metal singer and models his
# clothes, hair, beard, hat and junk around it. Every part ends up skinned to the original bones,
# so all the existing animations keep working. Coordinates: Blender's, metres, +Z up, the
# character faces -Y and his left hand is at +X. Parts get flat "region" materials here; the
# painted texture comes later (paint_texture.py).
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix, noise

argv = sys.argv[sys.argv.index('--') + 1:]
VENDOR, OUT = argv[0], argv[1]
rnd = random.Random(666)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(VENDOR, 'Superhero_Male_FullBody.gltf'), merge_vertices=True)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
body = bpy.data.objects['SuperHero_Male']
eyes = bpy.data.objects['Eyes']
for n in ('Icosphere', 'Eyebrows'):
    bpy.data.objects.remove(bpy.data.objects[n])
BONES = [b.name for b in arm.data.bones]
TORSO = {'pelvis', 'spine_01', 'spine_02', 'spine_03'}

def gauss(t): return math.exp(-t * t)
def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- materials (region colours)
REGION = {}
def region(name, rgb):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Roughness'].default_value = 0.8
    REGION[name] = m
    return m
for n, c in {
    'skin': (0.78, 0.52, 0.38), 'shirt': (0.03, 0.03, 0.03), 'vest': (0.06, 0.06, 0.07),
    'jeans': (0.07, 0.07, 0.08), 'boots': (0.02, 0.02, 0.02), 'leather': (0.05, 0.04, 0.04),
    'metal': (0.75, 0.75, 0.78), 'hair': (0.28, 0.17, 0.09), 'beard': (0.25, 0.16, 0.10),
    'hat': (0.70, 0.03, 0.04), 'fur': (0.92, 0.90, 0.86), 'bone': (0.90, 0.88, 0.80), 'rag': (0.75, 0.05, 0.05),
    'eyes': (0.9, 0.9, 0.9),
}.items():
    region(n, c)

def set_mat(obj, name):
    obj.data.materials.clear()
    obj.data.materials.append(REGION[name])

# ---------------------------------------------------------------- weights helpers
def vweights(obj):
    names = {g.index: g.name for g in obj.vertex_groups}
    return [{names[g.group]: g.weight for g in v.groups if g.weight > 1e-4} for v in obj.data.vertices]

def dominant(w): return max(w, key=w.get) if w else None

def new_object(name, bm, weights=None, mat=None):
    """bmesh -> skinned object parented to the armature. weights: list of {bone: w} per vertex, or a
    function(co) -> {bone: w}."""
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = arm
    for b in BONES:
        obj.vertex_groups.new(name=b)
    for i, v in enumerate(me.vertices):
        w = weights(v.co) if callable(weights) else weights[i]
        tot = sum(w.values()) or 1
        for b, x in w.items():
            obj.vertex_groups[b].add([i], x / tot, 'REPLACE')
    mod = obj.modifiers.new('Armature', 'ARMATURE')
    mod.object = arm
    if mat: set_mat(obj, mat)
    for p in me.polygons: p.use_smooth = True
    return obj

def rigid(bone): return lambda co: {bone: 1.0}

def blend_z(spec):
    """weights from height: spec = [(z, bone), ...] high to low, linear blend between neighbours"""
    def f(co):
        z = co.z
        if z >= spec[0][0]: return {spec[0][1]: 1.0}
        for (z0, b0), (z1, b1) in zip(spec, spec[1:]):
            if z >= z1:
                t = (z0 - z) / (z0 - z1)
                return {b0: 1 - t, b1: t} if b0 != b1 else {b0: 1.0}
        return {spec[-1][1]: 1.0}
    return f

def nearest_body_weights(co, k=4):
    """skin weights for loose geometry: inverse-distance blend of the closest body vertices"""
    hits = KD.find_n(co, k)
    out = {}
    for _, i, d in hits:
        s = 1 / max(d, 1e-3) ** 2
        for b, w in BODY_W[i].items(): out[b] = out.get(b, 0) + w * s
    return out

# ---------------------------------------------------------------- 1. reshape the body
W = vweights(body)
me = body.data
for v, w in zip(me.vertices, W):
    co = v.co
    torso = sum(w.get(k, 0) for k in TORSO)
    # beer belly: a big round bulge forward and a bit down, love handles at the sides
    front = smooth(0.06, -0.10, co.y)
    bel = gauss((co.z - 1.10) / 0.14) * gauss(co.x / 0.17) * front * torso
    co.y -= 0.13 * bel
    co.z -= 0.025 * bel
    side = gauss((co.z - 1.08) / 0.16) * torso
    co.x *= 1 + 0.16 * side
    co.y = 0.02 + (co.y - 0.02) * (1 + 0.10 * side)
    # thick neck, beefy arms, chunky legs (scale away from the bone axis)
    neck = w.get('neck_01', 0) + 0.5 * w.get('Head', 0) * smooth(1.62, 1.56, co.z)
    if neck > 0:
        co.x *= 1 + 0.18 * neck
        co.y = 0.03 + (co.y - 0.03) * (1 + 0.15 * neck)
    a = sum(w.get(k + s, 0) for k in ('upperarm', 'lowerarm') for s in ('_l', '_r'))
    if a > 0:
        dy, dz = co.y - 0.07, co.z - 1.456
        co.y, co.z = 0.07 + dy * (1 + 0.14 * a), 1.456 + dz * (1 + 0.14 * a)
    for s, sx in (('_l', 0.114), ('_r', -0.114)):
        l = w.get('thigh' + s, 0) + 0.6 * w.get('calf' + s, 0)
        if l > 0:
            co.x = sx + (co.x - sx) * (1 + 0.10 * l)
            co.y = 0.04 + (co.y - 0.04) * (1 + 0.10 * l)
me.update()
BODY_W = vweights(body)

from mathutils.kdtree import KDTree
KD = KDTree(len(me.vertices))
for v in me.vertices: KD.insert(v.co, v.index)
KD.balance()

# ---------------------------------------------------------------- 2. shells cut from the body
def shell(name, keep_vert, offset, mat, solid=0.0, cull_body=False, post=None):
    """copy the body faces whose vertices all pass keep_vert(co, w), pushed out along the normal by
    offset (number or function(co) -> number). They keep the body's skin weights."""
    bm = bmesh.new(); bm.from_mesh(me)
    bm.verts.ensure_lookup_table(); bm.normal_update()
    ok = [keep_vert(v.co, BODY_W[v.index]) for v in bm.verts]
    faces = [f for f in bm.faces if all(ok[v.index] for v in f.verts)]
    nb = bmesh.new(); vmap = {}; wts = []
    for f in faces:
        vs = []
        for v in f.verts:
            if v.index not in vmap:
                off = offset(v.co) if callable(offset) else offset
                co = v.co + v.normal * off
                if post: co = post(co)
                vmap[v.index] = nb.verts.new(co); wts.append(BODY_W[v.index])
            vs.append(vmap[v.index])
        nb.faces.new(vs)
    if cull_body:
        CULL.update(f.index for f in faces)
    obj = new_object(name, nb, wts, mat)
    if solid:
        m = obj.modifiers.new('Solidify', 'SOLIDIFY'); m.thickness = solid; m.offset = 1
        obj.modifiers.move(len(obj.modifiers) - 1, 0)
    return obj

CULL = set()
dom = dominant
is_torso = lambda co, w: dom(w) in TORSO or dom(w) in ('clavicle_l', 'clavicle_r')
PARTS = []

# jeans: baggy, a bit wider round the thighs, end above the boots
def jeans_off(co):
    return 0.012 + 0.012 * smooth(0.95, 0.55, co.z) * smooth(0.25, 0.45, co.z)
jeans = shell('jeans', lambda co, w: 0.17 < co.z < 1.0 and (dom(w) in ('pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'spine_01')),
              jeans_off, 'jeans', cull_body=True)
PARTS.append(jeans)
# shirt: black crop top riding up over the belly
shirt = shell('shirt', lambda co, w: is_torso(co, w) and 1.18 + 0.06 * smooth(0.0, -0.15, co.y) < co.z < 1.53 and dom(w) != 'neck_01',
              0.006, 'shirt', cull_body=True)
PARTS.append(shirt)
# studded leather vest, open at the front
vest = shell('vest', lambda co, w: is_torso(co, w) and 1.12 < co.z < 1.545 and not (abs(co.x) < 0.085 and co.y < 0.0),
             0.018, 'vest', solid=0.012)
PARTS.append(vest)
# belt
belt = shell('belt', lambda co, w: dom(w) in TORSO and 0.93 < co.z < 0.99, 0.03, 'leather', solid=0.01)
PARTS.append(belt)
# combat boots: fat shell round the feet and shins, flat thick sole
def boot_post(co):
    if co.z < 0.03: co = Vector((co.x, co.y, -0.02))
    return co
boots = shell('boots', lambda co, w: co.z < 0.26 and dom(w) in ('foot_l', 'foot_r', 'ball_l', 'ball_r', 'calf_l', 'calf_r'),
              lambda co: 0.03 + 0.012 * smooth(0.15, 0.0, co.z), 'boots', cull_body=True, post=boot_post)
PARTS.append(boots)
# spiked wristbands
bands = shell('wristbands', lambda co, w: dom(w) in ('lowerarm_l', 'lowerarm_r') and 0.6 < abs(co.x) < 0.7, 0.02, 'leather', solid=0.006)
PARTS.append(bands)
# scalp cap under the hair so nothing bald shows through
scalp = shell('scalp', lambda co, w: dom(w) == 'Head' and (co.z > 1.72 or (co.y > 0.0 and co.z > 1.6) or (abs(co.x) > 0.07 and co.z > 1.66 and co.y > -0.04)),
              0.012, 'hair')
PARTS.append(scalp)
# beard base over the jaw and chin
beardbase = shell('beardbase', lambda co, w: dom(w) in ('Head', 'neck_01') and co.y < -0.02 and 1.555 < co.z < 1.64 - 0.25 * max(0, -co.y - 0.06)
                  and not (abs(co.x) < 0.03 and co.z > 1.625), 0.014, 'beard')
PARTS.append(beardbase)

# cut the body faces hidden under clothes (no poke-through, fewer triangles)
bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[bm.faces[i] for i in CULL], context='FACES_ONLY')
loose = [v for v in bm.verts if not v.link_faces]
bmesh.ops.delete(bm, geom=loose, context='VERTS')
bm.to_mesh(me); me.update()
set_mat(body, 'skin')
set_mat(eyes, 'eyes')

# ---------------------------------------------------------------- 3. loose modelled parts
def tube(points, radius, sides=6, close=True):
    """bmesh tube along a polyline; radius = number or function(t 0..1)"""
    bm = bmesh.new(); rings = []
    n = len(points)
    a = None
    for i, p in enumerate(points):
        t = i / (n - 1)
        d = (points[min(i + 1, n - 1)] - points[max(i - 1, 0)]).normalized()
        if a is None:  # first frame, then parallel transport so the tube never twists or folds
            up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
            a = d.cross(up).normalized()
        else:
            a = (a - d * a.dot(d)).normalized()
        b = d.cross(a)
        r = radius(t) if callable(radius) else radius
        rings.append([bm.verts.new(p + (a * math.cos(k * 2 * math.pi / sides) + b * math.sin(k * 2 * math.pi / sides)) * r) for k in range(sides)])
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(sides):
            bm.faces.new((r0[k], r0[(k + 1) % sides], r1[(k + 1) % sides], r1[k]))
    if close:
        bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    return bm

def merge(bms):
    out = bmesh.new()
    for b in bms:
        me_ = bpy.data.meshes.new('tmp'); b.to_mesh(me_); out.from_mesh(me_); bpy.data.meshes.remove(me_)
    return out

HEAD_C = Vector((0, 0.005, 1.70))

# --- hair: a mane of curly locks, swept back off the face, over the back and shoulders
locks = []
for i in range(130):
    # roots over the skull behind the hairline (the face is the -Y side)
    while True:
        th = rnd.uniform(0, 2 * math.pi); ph = rnd.uniform(0.8, 1.5)  # below the hat brim
        d = Vector((math.sin(ph) * math.cos(th), math.sin(ph) * math.sin(th), math.cos(ph)))
        if d.y > -0.3 + 0.4 * (1 - d.z):
            break
    root = HEAD_C + Vector((d.x * 0.105, d.y * 0.11, d.z * 0.115))
    side = abs(d.x) > 0.55 and d.y < 0.35
    end_z = rnd.uniform(1.40, 1.50) if side else rnd.uniform(1.20, 1.36)
    # everything combs backwards; side locks fall beside the face onto the shoulders
    out = Vector((d.x * (1.4 if side else 0.8), max(d.y, 0.0) + (0.25 if side else 0.9), 0)).normalized()
    curl_ph = rnd.uniform(0, 6.28); curl_r = rnd.uniform(0.012, 0.022); curl_f = rnd.uniform(11, 17)
    pts = []
    N = 12
    for k in range(N):
        t = k / (N - 1)
        z = root.z + 0.02 * math.sin(min(t * 4, 1) * math.pi / 2) + (end_z - root.z) * smooth(0.05, 1, t)
        bulge = 0.04 * math.sin(min(t * 2.5, 1) * math.pi / 2) + 0.06 * t
        p = Vector((root.x, root.y, z)) + out * bulge
        # stay outside the head and neck
        c = Vector((p.x, p.y - 0.01, 0)); need = (0.125 if z > 1.56 else 0.135) + 0.01 * t
        if z > 1.48 and c.length < need:
            p += (c.normalized() if c.length > 1e-3 else Vector((0, 1, 0))) * (need - c.length)
        # keep the face clear
        if p.y < 0.02 and z < 1.78 and abs(p.x) < 0.125:
            p.x = math.copysign(0.125, p.x if abs(p.x) > 1e-4 else (d.x or 1))
        # rest on the shoulders / vest instead of sinking in
        if abs(p.x) < 0.26 and p.y < 0.12:
            p.z = max(p.z, 1.50 + 0.02 * t - 0.25 * max(0, abs(p.x) - 0.16))
        a = curl_ph + t * curl_f
        p += Vector((math.cos(a), math.sin(a), 0.4 * math.sin(a * 0.5))) * curl_r * smooth(0.2, 0.55, t)
        pts.append(p)
    locks.append(tube(pts, lambda t: 0.025 * (1 - 0.5 * t) + 0.006, sides=5))
hair = new_object('hair', merge(locks), blend_z([(1.62, 'Head'), (1.54, 'neck_01'), (1.44, 'spine_03')]), 'hair')
PARTS.append(hair)

# --- beard: a thick pointy brown beard
bl = []
for i in range(55):
    x = rnd.uniform(-0.075, 0.075)
    yb = -0.06 - 0.045 * gauss(x / 0.05)
    root = Vector((x, yb, rnd.uniform(1.575, 1.62)))
    length = 0.10 + 0.08 * gauss(x / 0.04)
    pts = []
    for k in range(6):
        t = k / 5
        p = root + Vector((-x * 0.4 * t, -0.03 * t, -length * t))
        p += Vector((math.sin(t * 9 + i), 0, 0)) * 0.006
        pts.append(p)
    bl.append(tube(pts, lambda t: 0.018 * (1 - 0.8 * t) + 0.003, sides=4))
beard = new_object('beard', merge(bl), lambda co: {'Head': 1.0}, 'beard')
PARTS.append(beard)

# --- santa hat: floppy cone with fur trim and a pompom, slouching back and to his right
hb = bmesh.new()
path = []
for k in range(14):
    t = k / 13
    path.append(Vector((-0.10 * t ** 2 * 1.6, 0.03 + 0.20 * t ** 1.5, 1.79 + 0.24 * t - 0.12 * t ** 3)))
cone = tube(path, lambda t: 0.125 * (1 - t) ** 0.9 + 0.012, sides=14)
trim_bm = bmesh.new()
bmesh.ops.create_cone(trim_bm, cap_ends=False, segments=24, radius1=0.135, radius2=0.135, depth=0.01)
trim = bmesh.new()
bmesh.ops.create_icosphere(trim, subdivisions=1, radius=1)
tr = []
for k in range(20):
    a = k / 20 * 2 * math.pi
    c = Vector((math.cos(a) * 0.128, 0.03 + math.sin(a) * 0.135, 1.785 + 0.012 * math.sin(a)))
    s = bmesh.new(); bmesh.ops.create_icosphere(s, subdivisions=2, radius=rnd.uniform(0.036, 0.045))
    for v in s.verts: v.co *= 1 + 0.12 * noise.noise(v.co * 60 + c * 7)
    bmesh.ops.translate(s, verts=s.verts, vec=c); tr.append(s)
pom = bmesh.new(); bmesh.ops.create_icosphere(pom, subdivisions=2, radius=0.05)
for v in pom.verts: v.co *= 1 + 0.15 * noise.noise(v.co * 40)
bmesh.ops.translate(pom, verts=pom.verts, vec=path[-1] + Vector((-0.01, 0.01, -0.03)))
hat = new_object('hat', cone, lambda co: {'Head': 1.0}, 'hat')
fur = new_object('hat_fur', merge(tr + [pom]), lambda co: {'Head': 1.0}, 'fur')
PARTS += [hat, fur]

# --- studs and spikes
def cone_at(p, n, h, r, sides=6):
    s = bmesh.new()
    bmesh.ops.create_cone(s, cap_ends=True, segments=sides, radius1=r, radius2=0.0005, depth=h)
    rot = n.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.transform(s, verts=s.verts, matrix=Matrix.Translation(p + n * h * 0.5) @ rot)
    return s

def surface_points(obj, every):
    """points + normals on the mesh boundary edges (after its modifiers), roughly `every` metres apart"""
    dg = bpy.context.evaluated_depsgraph_get()
    m = obj.evaluated_get(dg).to_mesh()
    bm = bmesh.new(); bm.from_mesh(m); bm.normal_update()
    out = []; acc = 0
    for e in bm.edges:
        if e.is_boundary:
            L = e.calc_length(); acc += L
            if acc >= every:
                acc = 0; p = (e.verts[0].co + e.verts[1].co) / 2
                n = (e.verts[0].normal + e.verts[1].normal).normalized()
                out.append((p, n))
    return out

st = []
vm = vest.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
vbm = bmesh.new(); vbm.from_mesh(vm); vbm.normal_update()
for e in vbm.edges:  # rows of studs along the front opening and the armholes
    if e.is_boundary and rnd.random() < 0.5:
        p = (e.verts[0].co + e.verts[1].co) / 2
        n = (e.verts[0].normal + e.verts[1].normal).normalized()
        if n.length > 0.5: st.append(cone_at(p + n * 0.004, n, 0.018, 0.007))
for f in vbm.faces:  # a scatter of spikes over the shoulders
    c = f.calc_center_median()
    if f.normal.z > 0.3 and c.z > 1.45 and rnd.random() < 0.35:
        st.append(cone_at(c, f.normal, 0.03, 0.009))
studs = new_object('studs', merge(st), lambda co: nearest_body_weights(co), 'metal')
PARTS.append(studs)
sp = []
bm_b = bands.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
bb = bmesh.new(); bb.from_mesh(bm_b); bb.normal_update()
for f in bb.faces:
    if f.calc_area() > 0.00008 and rnd.random() < 0.22:
        sp.append(cone_at(f.calc_center_median(), f.normal, 0.025, 0.007, sides=5))
spikes = new_object('wrist_spikes', merge(sp), lambda co: nearest_body_weights(co), 'metal')
PARTS.append(spikes)

# --- skull belt buckle and chest pendant
def skull(c, s, facing=Vector((0, -1, 0))):
    k = bmesh.new()
    bmesh.ops.create_uvsphere(k, u_segments=10, v_segments=8, radius=s)
    for v in k.verts:
        v.co.y *= 0.7
        if v.co.z < -0.3 * s: v.co.x *= 0.75   # narrower jaw
    jaw = bmesh.new(); bmesh.ops.create_cube(jaw, size=s)
    bmesh.ops.scale(jaw, verts=jaw.verts, vec=(1.0, 0.6, 0.6))
    bmesh.ops.translate(jaw, verts=jaw.verts, vec=(0, 0, -0.85 * s))
    out = merge([k, jaw])
    bmesh.ops.translate(out, verts=out.verts, vec=c)
    return out
buckle = new_object('buckle', skull(Vector((0, -0.215, 0.965)), 0.04), lambda co: {'pelvis': 1.0}, 'bone')
pendant = new_object('pendant', skull(Vector((0, -0.165, 1.37)), 0.025), lambda co: {'spine_03': 1.0}, 'bone')
PARTS += [buckle, pendant]

# --- chains: necklace and a wallet chain hanging off the belt
def chain(points, link=0.022):
    out = []
    # resample at link spacing
    pts = [points[0]]
    for a, b in zip(points, points[1:]):
        d = b - a; L = d.length; n = int(L / link)
        for i in range(1, n + 1): pts.append(a + d * (i / max(n, 1)))
    for i, p in enumerate(pts[:-1]):
        d = (pts[i + 1] - p).normalized()
        t = bmesh.new()
        bmesh.ops.create_circle(t, cap_ends=False, segments=8, radius=link * 0.55)
        geom = bmesh.ops.extrude_edge_only(t, edges=t.edges)
        # turn the ring into a flat torus-ish link by giving it thickness via solidify later
        rot = d.to_track_quat('X', 'Z').to_matrix().to_4x4() @ Matrix.Rotation(math.pi / 2 * (i % 2), 4, 'X')
        bmesh.ops.transform(t, verts=t.verts, matrix=Matrix.Translation(p) @ rot @ Matrix.Diagonal((1, 0.6, 1, 1)))
        out.append(t)
    return merge(out)

def catenary(a, b, sag, n=12):
    return [a.lerp(b, i / n) - Vector((0, 0, sag * math.sin(math.pi * i / n))) for i in range(n + 1)]

neck_pts = []
for k in range(19):
    a = math.pi * (0.1 + 0.8 * k / 18)
    neck_pts.append(Vector((math.cos(a) * 0.1, -0.06 - math.sin(a) * 0.1, 1.53 - 0.12 * math.sin(a) ** 4)))
neckchain = new_object('neckchain', chain(neck_pts, 0.02), lambda co: {'spine_03': 1.0}, 'metal')
walletchain = new_object('walletchain', chain(catenary(Vector((0.08, -0.2, 0.955)), Vector((0.2, 0.06, 0.93)), 0.18), 0.024),
                         lambda co: nearest_body_weights(co), 'metal')
for c in (neckchain, walletchain):
    m = c.modifiers.new('Solidify', 'SOLIDIFY'); m.thickness = 0.005; c.modifiers.move(1, 0)
PARTS += [neckchain, walletchain]

# --- red rag hanging out of his right back pocket
rb = bmesh.new(); grid = []
for j in range(8):
    row = []
    for i in range(5):
        u, t = i / 4, j / 7
        x = -0.11 - 0.07 * u + 0.02 * math.sin(t * 5)
        y = 0.16 + 0.02 * t + 0.015 * math.sin(u * 3 + t * 6)
        z = 0.93 - 0.26 * t - 0.03 * t * math.sin(u * 9)
        row.append(rb.verts.new((x - 0.01 * t, y, z)))
    grid.append(row)
for j in range(7):
    for i in range(4):
        rb.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
rag = new_object('rag', rb, lambda co: nearest_body_weights(co, 6), 'rag')
m = rag.modifiers.new('Solidify', 'SOLIDIFY'); m.thickness = 0.006; rag.modifiers.move(1, 0)
PARTS.append(rag)

# ---------------------------------------------------------------- 4. apply modifiers (keep armature), tidy
bpy.context.view_layer.update()
for o in [body, eyes] + PARTS:
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        if m.type != 'ARMATURE':
            bpy.ops.object.modifier_apply(modifier=m.name)
    for p in o.data.polygons: p.use_smooth = True
# region index per part, kept in an attribute so the painter knows what's what after joining
NAMES = list(REGION)
for o in [body, eyes] + PARTS:
    o['region'] = o.data.materials[0].name

bpy.ops.wm.save_as_mainfile(filepath=OUT)
tris = sum(len(o.data.polygons) for o in [body, eyes] + PARTS)
print('MAX_MODEL_OK parts=%d faces=%d' % (len(PARTS) + 2, tris))
