# Shared modelling helpers for the boss scripts (run inside headless Blender, see README.md).
#
# Every boss starts from one of Quaternius' CC0 Superhero bodies and its 65-bone rig (the same
# skeleton as the game's animation library), so the existing human animations drive them. Parts
# are skinned to the original bones. Coordinates: Blender's, metres, +Z up, the character faces -Y
# and its left hand is at +X. Parts get flat "region" materials here; prep.py / gemini.py /
# paint.py turn them into one painted texture afterwards.
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix, noise
from mathutils.kdtree import KDTree

TORSO = {'pelvis', 'spine_01', 'spine_02', 'spine_03'}
ARMS = {'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r'}
REGION = {}
PARTS = []
CULL = set()
S = {}  # arm, body, eyes, me, W, KD, BONES


def gauss(t): return math.exp(-t * t)


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def dominant(w): return max(w, key=w.get) if w else None


def setup(vendor, gender, regions, eyebrows=False):
    """load the body, make the region materials. Returns (arm, body)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    fn = 'Superhero_Male_FullBody.gltf' if gender == 'male' else 'Superhero_Female_FullBody.gltf'
    bpy.ops.import_scene.gltf(filepath=os.path.join(vendor, fn), merge_vertices=True)
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    body = next(o for o in bpy.data.objects if o.type == 'MESH' and o.name.lower().startswith('superhero'))
    body.name = 'Body'
    eyes = bpy.data.objects['Eyes']
    for o in list(bpy.data.objects):
        if o.name == 'Icosphere' or (o.name == 'Eyebrows' and not eyebrows):
            bpy.data.objects.remove(o)
    S.update(arm=arm, body=body, eyes=eyes, me=body.data, BONES=[b.name for b in arm.data.bones])
    for n, c in regions.items():
        region(n, c)
    if 'eyes' not in REGION: region('eyes', (0.9, 0.9, 0.9))
    rebuild_tree()
    return arm, body


def bone_head(name):
    return S['arm'].data.bones[name].head_local.copy()


def region(name, rgb):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Roughness'].default_value = 0.8
    REGION[name] = m
    return m


def set_mat(obj, name):
    obj.data.materials.clear()
    obj.data.materials.append(REGION[name])


def vweights(obj):
    names = {g.index: g.name for g in obj.vertex_groups}
    return [{names[g.group]: g.weight for g in v.groups if g.weight > 1e-4} for v in obj.data.vertices]


def reshape(fn):
    """fn(co, w) moves body vertex co in place (w = its bone weights). Rebuilds the lookup tree."""
    me = S['me']
    for v, w in zip(me.vertices, S['W']):
        fn(v.co, w)
    me.update()
    rebuild_tree()


def rebuild_tree():
    me = S['me']
    S['W'] = vweights(S['body'])
    kd = KDTree(len(me.vertices))
    for v in me.vertices: kd.insert(v.co, v.index)
    kd.balance(); S['KD'] = kd


def new_object(name, bm, weights=None, mat=None, part=True):
    """bmesh -> skinned object parented to the armature. weights: list of {bone: w} per vertex, or a
    function(co) -> {bone: w}."""
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = S['arm']
    for b in S['BONES']:
        obj.vertex_groups.new(name=b)
    for i, v in enumerate(me.vertices):
        w = weights(v.co) if callable(weights) else weights[i]
        tot = sum(w.values()) or 1
        for b, x in w.items():
            obj.vertex_groups[b].add([i], x / tot, 'REPLACE')
    mod = obj.modifiers.new('Armature', 'ARMATURE')
    mod.object = S['arm']
    if mat: set_mat(obj, mat)
    for p in me.polygons: p.use_smooth = True
    if part: PARTS.append(obj)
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


def near(co, k=4, only=None):
    """skin weights for loose geometry: inverse-distance blend of the closest body vertices"""
    out = {}
    for _, i, d in S['KD'].find_n(co, k * (4 if only else 1)):
        w = S['W'][i]
        if only and dominant(w) not in only: continue
        s = 1 / max(d, 1e-3) ** 2
        for b, x in w.items(): out[b] = out.get(b, 0) + x * s
    return out or {'spine_02': 1.0}


def shell(name, keep_vert, offset, mat, solid=0.0, cull_body=False, post=None):
    """copy the body faces whose vertices all pass keep_vert(co, w), pushed out along the normal by
    offset (number or function(co) -> number). They keep the body's skin weights."""
    me = S['me']; W = S['W']
    bm = bmesh.new(); bm.from_mesh(me)
    bm.verts.ensure_lookup_table(); bm.normal_update()
    ok = [keep_vert(v.co, W[v.index]) for v in bm.verts]
    faces = [f for f in bm.faces if all(ok[v.index] for v in f.verts)]
    nb = bmesh.new(); vmap = {}; wts = []
    for f in faces:
        vs = []
        for v in f.verts:
            if v.index not in vmap:
                off = offset(v.co) if callable(offset) else offset
                co = v.co + v.normal * off
                if post: co = post(co)
                vmap[v.index] = nb.verts.new(co); wts.append(W[v.index])
            vs.append(vmap[v.index])
        nb.faces.new(vs)
    if cull_body:
        CULL.update(f.index for f in faces)
    obj = new_object(name, nb, wts, mat)
    if solid:
        m = obj.modifiers.new('Solidify', 'SOLIDIFY'); m.thickness = solid; m.offset = 1
        obj.modifiers.move(len(obj.modifiers) - 1, 0)
    return obj


def cull_body():
    """delete the body faces hidden under clothes (no poke-through, fewer triangles)"""
    me = S['me']
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.faces[i] for i in CULL], context='FACES_ONLY')
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bm.to_mesh(me); me.update()
    CULL.clear()


def cull_where(pred):
    """mark body faces whose centre passes pred(co, w) for deletion"""
    me = S['me']; W = S['W']
    for p in me.polygons:
        w = W[p.vertices[0]]
        if pred(p.center, w): CULL.add(p.index)


def tube(points, radius, sides=6, close=True):
    """bmesh tube along a polyline; radius = number or function(t 0..1)"""
    bm = bmesh.new(); rings = []
    n = len(points); a = None
    for i, p in enumerate(points):
        t = i / (n - 1)
        d = (points[min(i + 1, n - 1)] - points[max(i - 1, 0)]).normalized()
        if a is None:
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


def ball(c, r, sub=2, squash=(1, 1, 1), bumpy=0.0, seed=0):
    s = bmesh.new(); bmesh.ops.create_icosphere(s, subdivisions=sub, radius=r)
    for v in s.verts:
        if bumpy: v.co *= 1 + bumpy * noise.noise(v.co * (8 / r) + Vector((seed, seed * 2, 0)))
        v.co = Vector((v.co.x * squash[0], v.co.y * squash[1], v.co.z * squash[2]))
    bmesh.ops.translate(s, verts=s.verts, vec=c)
    return s


def box(c, size, rot=None):
    s = bmesh.new(); bmesh.ops.create_cube(s, size=1)
    bmesh.ops.scale(s, verts=s.verts, vec=size)
    if rot: bmesh.ops.transform(s, verts=s.verts, matrix=rot.to_4x4() if hasattr(rot, 'to_4x4') else rot)
    bmesh.ops.translate(s, verts=s.verts, vec=c)
    return s


def cyl(a, b, r1, r2=None, sides=12, caps=True):
    """cylinder / cone from point a to point b"""
    s = bmesh.new(); d = b - a
    bmesh.ops.create_cone(s, cap_ends=caps, segments=sides, radius1=r1, radius2=r1 if r2 is None else r2, depth=d.length)
    rot = d.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.transform(s, verts=s.verts, matrix=Matrix.Translation((a + b) / 2) @ rot)
    return s


def cone_at(p, n, h, r, sides=6):
    s = bmesh.new()
    bmesh.ops.create_cone(s, cap_ends=True, segments=sides, radius1=r, radius2=0.0005, depth=h)
    rot = n.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.transform(s, verts=s.verts, matrix=Matrix.Translation(p + n * h * 0.5) @ rot)
    return s


def torus(c, R, r, axis=Vector((0, 0, 1)), seg=16, ring=6):
    s = bmesh.new(); rings = []
    for i in range(seg):
        a = i / seg * 2 * math.pi
        rings.append([s.verts.new(Vector(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))))
                      for b in (k / ring * 2 * math.pi for k in range(ring))])
    for i in range(seg):
        r0, r1 = rings[i], rings[(i + 1) % seg]
        for k in range(ring):
            s.faces.new((r0[k], r1[k], r1[(k + 1) % ring], r0[(k + 1) % ring]))
    rot = axis.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.transform(s, verts=s.verts, matrix=Matrix.Translation(c) @ rot)
    return s


def chain(points, link=0.022):
    out = []; pts = [points[0]]
    for a, b in zip(points, points[1:]):
        d = b - a; L = d.length; n = int(L / link)
        for i in range(1, n + 1): pts.append(a + d * (i / max(n, 1)))
    for i, p in enumerate(pts[:-1]):
        d = (pts[i + 1] - p).normalized()
        out.append(torus(Vector((0, 0, 0)), link * 0.45, link * 0.13, seg=8, ring=4))
        rot = d.to_track_quat('X', 'Z').to_matrix().to_4x4() @ Matrix.Rotation(math.pi / 2 * (i % 2), 4, 'X') @ Matrix.Rotation(math.pi / 2, 4, 'X')
        bmesh.ops.transform(out[-1], verts=out[-1].verts, matrix=Matrix.Translation(p + d * link * 0.5) @ rot)
    return merge(out)


def catenary(a, b, sag, n=12):
    return [a.lerp(b, i / n) - Vector((0, 0, sag * math.sin(math.pi * i / n))) for i in range(n + 1)]


def scatter_on(obj, every_face, fn, rnd):
    """call fn(centre, normal) for a random share of obj's evaluated faces"""
    dg = bpy.context.evaluated_depsgraph_get()
    m = obj.evaluated_get(dg).to_mesh()
    bm = bmesh.new(); bm.from_mesh(m); bm.normal_update()
    out = []
    for f in bm.faces:
        if rnd.random() < every_face:
            r = fn(f.calc_center_median(), f.normal.copy(), f)
            if r: out.append(r)
    return out


def finish(out, label):
    """apply modifiers (keep armature), tag regions, save"""
    body, eyes = S['body'], S['eyes']
    if eyes: set_mat(eyes, 'eyes')
    set_mat(body, 'skin')
    bpy.context.view_layer.update()
    objs = [body] + ([eyes] if eyes else []) + PARTS
    for o in [o for o in bpy.data.objects if o.name == 'Eyebrows']:
        set_mat(o, 'hair' if 'hair' in REGION else 'eyes'); objs.append(o)
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers):
            if m.type != 'ARMATURE':
                bpy.ops.object.modifier_apply(modifier=m.name)
        for p in o.data.polygons: p.use_smooth = True
    bpy.ops.wm.save_as_mainfile(filepath=out)
    tris = sum(len(o.data.polygons) for o in objs)
    print('%s_MODEL_OK parts=%d faces=%d' % (label, len(objs), tris))


def santa_hat(hc, r=0.125, droop=1.0, rnd=None, tilt=0.0, hat='hat', fur='fur'):
    """floppy Santa hat with a fur brim and pompom, sitting on a head centred at hc (radius ~r)"""
    rnd = rnd or random.Random(1)
    base = hc + Vector((0, 0.025, r * 0.68))
    path = []
    for k in range(14):
        t = k / 13
        path.append(base + Vector((-0.10 * droop * t ** 2 * 1.6 + tilt * t, 0.20 * t ** 1.5, 0.005 + 0.24 * t - 0.12 * droop * t ** 3)))
    cone = tube(path, lambda t: (r + 0.002) * (1 - t) ** 0.9 + 0.012, sides=14)
    tr = []
    for k in range(20):
        a = k / 20 * 2 * math.pi
        c = base + Vector((math.cos(a) * (r + 0.005), math.sin(a) * (r + 0.012), 0.012 * math.sin(a)))
        s = ball(c, rnd.uniform(0.036, 0.045), bumpy=0.12, seed=k)
        tr.append(s)
    tr.append(ball(path[-1] + Vector((-0.01, 0.01, -0.03)), 0.05, bumpy=0.15, seed=99))
    new_object('hat', cone, rigid('Head'), hat)
    new_object('hat_fur', merge(tr), rigid('Head'), fur)


def boots(height=0.26, mat='boots', heel=0.0):
    def post(co):
        if co.z < 0.03: co = Vector((co.x, co.y, -0.02))
        if heel and co.y > 0.02 and co.z < 0.03: co = Vector((co.x, co.y, -0.02 - heel))
        return co
    return shell('boots', lambda co, w: co.z < height and dominant(w) in ('foot_l', 'foot_r', 'ball_l', 'ball_r', 'calf_l', 'calf_r'),
                 lambda co: 0.03 + 0.012 * smooth(0.15, 0.0, co.z), mat, cull_body=True, post=post)


def smooth_body(pred, factor=0.5, repeat=8):
    """Laplacian-ish smoothing of the body vertices where pred(co, w) (irons out the superhero's abs)"""
    me = S['me']; W = S['W']
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    vs = [v for v in bm.verts if pred(v.co, W[v.index])]
    for _ in range(repeat):
        bmesh.ops.smooth_vert(bm, verts=vs, factor=factor, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(me); me.update(); bm.free()
    rebuild_tree()


def ring_around(z, grow, zfn=None, n=40, bones=TORSO | {'thigh_l', 'thigh_r'}, centre=None):
    """closed loop hugging the body at height z (or zfn(angle)), grow metres outside the skin"""
    me = S['me']; W = S['W']
    c = centre or Vector((0, 0.02, 0))
    pts = []
    for i in range(n):
        a = i / n * 2 * math.pi
        zz = zfn(a) if zfn else z
        d = Vector((math.sin(a), -math.cos(a), 0))
        best = 0.05
        for v, w in zip(me.vertices, W):
            if abs(v.co.z - zz) < 0.03 and dominant(w) in bones:
                r = Vector((v.co.x - c.x, v.co.y - c.y, 0))
                if r.length > 1e-4 and r.normalized().dot(d) > 0.985: best = max(best, r.dot(d))
        pts.append(Vector((c.x, c.y, zz)) + d * (best + grow))
    return pts


def band(pts, h, t, sides=None):
    """a flat closed strap (height h, thickness t) through a loop of points"""
    bm = bmesh.new(); n = len(pts); rows = []
    for i, p in enumerate(pts):
        out = Vector((p.x, p.y, 0)).normalized() if Vector((p.x, p.y, 0)).length > 1e-4 else Vector((0, -1, 0))
        rows.append([bm.verts.new(p + out * dx + Vector((0, 0, dz))) for dx, dz in ((0, -h / 2), (t, -h / 2), (t, h / 2), (0, h / 2))])
    for i in range(n):
        a, b = rows[i], rows[(i + 1) % n]
        for k in range(4):
            bm.faces.new((a[k], b[k], b[(k + 1) % 4], a[(k + 1) % 4]))
    return bm


def segment_weights(bones, power=6, k=2):
    """weights for geometry that doesn't follow the body (the cookie): blend of the k nearest bone
    segments, by inverse distance^power, so limbs bend cleanly instead of smearing into the torso"""
    arm = S['arm']
    segs = [(b, arm.data.bones[b].head_local.copy(), arm.data.bones[b].tail_local.copy()) for b in bones]
    def dist(p, a, b):
        ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9)))
        return (p - (a + ab * t)).length
    def f(co):
        ds = sorted(((dist(co, a, b), n) for n, a, b in segs))[:k]
        w = {n: 1 / max(d, 1e-3) ** power for d, n in ds}
        return w
    return f
