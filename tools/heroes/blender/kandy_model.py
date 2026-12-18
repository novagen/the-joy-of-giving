# Kandy Pain, built in Blender on the Quaternius Superhero_Female base (same 65-bone rig as before).
# Run: blender -b --python kandy_model.py -- <work dir>      (or use build_kandy.sh)
# Writes <work dir>/kandy.blend (textures packed) and <work dir>/kandy_raw.glb.
# Blender coords: Z up, character faces -Y, her right side is -X.
import bpy, bmesh, math, os, random, sys
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

SRC = os.path.dirname(os.path.abspath(__file__))
VENDOR = os.path.join(SRC, '..', 'vendor')
# her tuned hair, taken from the old code-built Kandy
OLD = os.path.join(SRC, 'kandy-forge-parts.glb')
HERE = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/tmp/kandy-blender'
os.makedirs(HERE, exist_ok=True)
random.seed(7); np.random.seed(7)

def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def g(x, s): return math.exp(-(x / s) ** 2)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection

def objs_now(): return set(bpy.data.objects)

# ---------------------------------------------------------------- 1. hair + attachment frames from the old Kandy
before = objs_now()
bpy.ops.import_scene.gltf(filepath=OLD)
old = objs_now() - before
# where the old Kandy wore her hat and held the whip (Blender world space, bind pose). The game aims every
# weapon from the whip node, so it has to stay put.
frames = {
    'whip': Matrix(((1.0, 0.0, 0.0, -0.7261), (0.0, 1.0, 0.0, 0.0216), (0.0, 0.0, 1.0, 1.408099), (0, 0, 0, 1))),
    'hat_anchor': Matrix(((0.983844, 0.0, 0.17903, 0.01), (-0.035567, 0.980067, 0.19546, 0.0259),
                          (-0.175461, -0.19867, 0.964232, 1.739599), (0, 0, 0, 1))),
}
hair = bpy.data.objects['Hair_Long']
hair.name = 'KHair'
# the baked file stores quantized positions and folds the scale into the bind matrices,
# so bake the rest-pose skinning into the vertices to get real coordinates back
with bpy.context.temp_override(object=hair, active_object=hair, selected_objects=[hair], selected_editable_objects=[hair]):
    for m in list(hair.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
_mw = hair.matrix_world.copy(); hair.parent = None; hair.matrix_world = _mw
for o in old:
    if o is not hair: bpy.data.objects.remove(o, do_unlink=True)
for a in list(bpy.data.armatures):
    if a.users == 0: bpy.data.armatures.remove(a)

# ---------------------------------------------------------------- 2. base body + rig
before = objs_now()
bpy.ops.import_scene.gltf(filepath=os.path.join(VENDOR, 'Superhero_Female_FullBody.gltf'))
for o in objs_now() - before:
    if o.name.startswith('Icosphere'): bpy.data.objects.remove(o, do_unlink=True)
arm = bpy.data.objects['Armature']
body = bpy.data.objects['Superhero_Female']
hair.name = 'Hair'
hair.parent = arm
hair.modifiers.new('Armature', 'ARMATURE').object = arm

def bone_head(n): return arm.matrix_world @ arm.data.bones[n].head_local

# a little more cleavage, she insisted (same as the old recipe)
for v in body.data.vertices:
    c = v.co
    if abs(c.x) < 0.2 and c.y < 0:
        c.y -= 0.02 * g(c.z - 1.3, 0.06) * g(abs(c.x) - 0.075, 0.06)
body.data.update()

dg = bpy.context.evaluated_depsgraph_get()
bm_body = bmesh.new(); bm_body.from_mesh(body.data)
bvh = BVHTree.FromBMesh(bm_body)

def radial(z, ang, cx=0.0, cy=0.0, maxr=0.35):
    """surface point hit by a horizontal ray from (cx,cy,z) at angle ang (0 = front/-Y, + = towards +X)"""
    d = Vector((math.sin(ang), -math.cos(ang), 0))
    hit, n, i, dist = bvh.ray_cast(Vector((cx, cy, z)), d, maxr)
    return hit, d

def bodywide(z, cx, cy, bins=64, tol=0.02, xlim=0.4):
    """widest vertex extent per angle bin at height z (for skirts, robust between the legs)"""
    r = [0.05] * bins
    for v in body.data.vertices:
        c = v.co
        if abs(c.z - z) > tol or abs(c.x) > xlim: continue
        a = math.atan2(c.x, -(c.y - cy)); b = int(((a + math.pi) / (2 * math.pi)) * bins) % bins
        r[b] = max(r[b], math.hypot(c.x - cx, c.y - cy))
    return [max(r[i], (r[(i + 1) % bins] + r[i - 1]) / 2) for i in range(bins)]

# ---------------------------------------------------------------- textures (numpy, packed into the .blend)
def vnoise(n, cells, octaves=4, seed=0):
    rng = np.random.default_rng(seed); out = np.zeros((n, n)); amp = 1; tot = 0
    for o in range(octaves):
        c = cells * 2 ** o
        grid = rng.random((c + 1, c + 1)); grid[-1, :] = grid[0, :]; grid[:, -1] = grid[:, 0]
        t = np.linspace(0, c, n, endpoint=False); i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f)
        a = grid[i][:, i]; b = grid[i][:, i + 1]; cc = grid[i + 1][:, i]; d = grid[i + 1][:, i + 1]
        fx = f[None, :]; fy = f[:, None]
        out += amp * ((a * (1 - fx) + b * fx) * (1 - fy) + (cc * (1 - fx) + d * fx) * fy); tot += amp; amp *= 0.5
    return out / tot

def make_image(name, rgb, alpha=None, colorspace='sRGB'):
    n = rgb.shape[0]
    img = bpy.data.images.new(name, n, n, alpha=alpha is not None)
    img.colorspace_settings.name = colorspace  # set first: changing it later regenerates (blanks) the image
    a = np.ones((n, n)) if alpha is None else alpha
    px = np.dstack([rgb, a]).astype(np.float32)
    img.pixels.foreach_set(px[::-1].ravel()); img.update()  # blender images are bottom-up
    os.makedirs(os.path.join(HERE, 'textures'), exist_ok=True)
    img.filepath_raw = os.path.join(HERE, 'textures', name + '.png'); img.file_format = 'PNG'; img.save()
    img.source = 'FILE'; img.reload(); img.pack()
    return img

def normal_from_height(h, strength=4.0):
    gy, gx = np.gradient(h)
    nx, ny, nz = -gx * strength * h.shape[0] / 64, gy * strength * h.shape[0] / 64, np.ones_like(h)
    l = np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.dstack([nx / l * 0.5 + 0.5, ny / l * 0.5 + 0.5, nz / l * 0.5 + 0.5])

N = 256
# red velvet with panel seams (u tiles once per panel)
vel = vnoise(N, 8, 5, 1)
u = np.linspace(0, 1, N, endpoint=False)[None, :].repeat(N, 0)
seam = np.exp(-((np.minimum(u, 1 - u)) / 0.03) ** 2)
velvet = np.dstack([0.36 + 0.14 * vel, 0.008 + 0.012 * vel, 0.018 + 0.015 * vel]) * (1 - 0.55 * seam[..., None])
IMG_VELVET = make_image('T_Velvet', velvet ** 1.0)
# plain velvet (no seams) for the skirt, with fold shading along v
vel2 = vnoise(N, 6, 5, 2)
IMG_SKIRT = make_image('T_SkirtVelvet', np.dstack([0.38 + 0.13 * vel2, 0.01 + 0.012 * vel2, 0.02 + 0.014 * vel2]))
# fur: creamy white with clumps, strong normal map
fh = vnoise(N, 24, 4, 3) * 0.6 + vnoise(N, 64, 2, 4) * 0.4
IMG_FUR = make_image('T_Fur', np.dstack([0.80 + 0.2 * fh, 0.77 + 0.2 * fh, 0.72 + 0.2 * fh]))
IMG_FUR_N = make_image('T_Fur_N', normal_from_height(fh, 6.0), colorspace='Non-Color')
# braided leather (diagonal weave) for the whip handle
yy, xx = np.mgrid[0:N, 0:N] / N
weave = 0.5 + 0.5 * np.sin((xx * 6 + yy * 6) * 2 * math.pi) * np.sign(np.sin((xx * 6 - yy * 6) * 2 * math.pi))
IMG_BRAID = make_image('T_Braid', np.dstack([0.20 + 0.12 * weave, 0.08 + 0.05 * weave, 0.03 + 0.02 * weave]))
IMG_BRAID_N = make_image('T_Braid_N', normal_from_height(weave, 2.0), colorspace='Non-Color')

def material(name, color=(1, 1, 1), rough=0.5, metal=0.0, tex=None, ntex=None, nstr=1.0, double=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = tex
        nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
    if ntex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = ntex
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstr
        nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], p.inputs['Normal'])
    m.use_backface_culling = not double
    return m

M_LATEX = material('Latex', (0.012, 0.012, 0.015), rough=0.12, metal=0.0)
M_LEATHER = material('Leather', (0.02, 0.018, 0.016), rough=0.35)
M_VELVET = material('Velvet', tex=IMG_VELVET, rough=0.75)
M_SKIRT = material('SkirtVelvet', tex=IMG_SKIRT, rough=0.75, double=True)
M_FUR = material('Fur', tex=IMG_FUR, ntex=IMG_FUR_N, rough=1.0, nstr=1.0)
M_GOLD = material('Gold', (1.0, 0.72, 0.28), rough=0.25, metal=1.0)
M_STEEL = material('Steel', (0.85, 0.86, 0.9), rough=0.2, metal=1.0)
M_HATRED = material('HatVelvet', tex=IMG_SKIRT, rough=0.85)
M_BRAID = material('BraidedLeather', tex=IMG_BRAID, ntex=IMG_BRAID_N, rough=0.55)

# ---------------------------------------------------------------- mesh helpers
def new_obj(name, bm, mat, mats=None):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in (mats or [mat]): me.materials.append(m)
    o = bpy.data.objects.new(name, me); col.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    return o

def skin_from_body(o, weights=None):
    """parent to the rig with weights copied from the body (or given by weights(co) -> {bone: w})"""
    for vg in body.vertex_groups:
        if vg.name not in o.vertex_groups: o.vertex_groups.new(name=vg.name)
    if weights:
        for v in o.data.vertices:
            for bn, w in weights(v.co).items(): o.vertex_groups[bn].add([v.index], w, 'REPLACE')
    else:
        m = o.modifiers.new('dt', 'DATA_TRANSFER'); m.object = body
        m.use_vert_data = True; m.data_types_verts = {'VGROUP_WEIGHTS'}; m.vert_mapping = 'POLYINTERP_NEAREST'
        m.layers_vgroup_select_src = 'ALL'; m.layers_vgroup_select_dst = 'NAME'
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
            bpy.ops.object.modifier_apply(modifier=m.name)
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
        bpy.ops.object.vertex_group_clean(group_select_mode='ALL', limit=0.01)
        bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
        bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
    for vg in list(o.vertex_groups):  # drop empty groups
        if not any(vg.index in [gg.group for gg in v.groups] for v in o.data.vertices): o.vertex_groups.remove(vg)
    o.parent = arm
    o.modifiers.new('Armature', 'ARMATURE').object = arm
    return o

def on_bone(o, bone):
    """rigid prop: keep its world placement, follow a bone"""
    mw = o.matrix_world.copy()
    o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = bone
    bpy.context.view_layer.update()
    o.matrix_world = mw
    return o

def shell(name, keep, offset, mat, uvscale=None):
    """copy of the body faces where keep(center) is true, pushed out along the normal by offset(co)"""
    bm = bm_body.copy()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(f.calc_center_median())], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.normal_update()
    for v in bm.verts: v.co += v.normal * offset(v.co)
    if uvscale:
        uv = bm.loops.layers.uv.active
        for f in bm.faces:
            for l in f.loops: l[uv].uv *= uvscale
    o = new_obj(name, bm, mat)
    # the body's copy keeps its deform layer: recreate the groups in the same order
    for vg in body.vertex_groups: o.vertex_groups.new(name=vg.name)
    o.parent = arm; o.modifiers.new('Armature', 'ARMATURE').object = arm
    return o

def grid_mesh(rows, cols, point, closed=True, uv=lambda i, j: (i, j)):
    """surface from point(i, j) for i in cols, j in rows; returns bmesh"""
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    nc = cols if closed else cols + 1
    V = [[bm.verts.new(point(i, j)) for i in range(nc)] for j in range(rows + 1)]
    for j in range(rows):
        for i in range(cols):
            i2 = (i + 1) % nc if closed else i + 1
            f = bm.faces.new((V[j][i], V[j][i2], V[j + 1][i2], V[j + 1][i]))
            for l, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): l[uvl].uv = uv(ii, jj)
    bm.normal_update()
    return bm

def fix_normals(bm, outward_from=None):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

def tube(name, pts, radius, mat, closed=False, sides=10, fluff=0.0, seed=0):
    """sweep a ring along a polyline; fluff adds noisy lumps (fur)"""
    rng = random.Random(seed)
    P = [Vector(p) for p in pts]
    n = len(P)
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    # parallel-transport frames
    tans = []
    for k in range(n):
        a = P[k - 1] if (closed or k > 0) else P[k]; b = P[(k + 1) % n] if (closed or k < n - 1) else P[k]
        tans.append((b - a).normalized())
    ref = Vector((0, 0, 1)) if abs(tans[0].z) < 0.9 else Vector((1, 0, 0))
    nrm = tans[0].cross(ref).normalized()
    rings = []
    lumps = [[rng.uniform(-1, 1) for _ in range(sides)] for _ in range(n)]
    for k in range(n):
        t = tans[k]
        nrm = (nrm - t * nrm.dot(t)).normalized(); bin_ = t.cross(nrm)
        ring = []
        for s in range(sides):
            a = 2 * math.pi * s / sides
            r = radius * (1 + fluff * lumps[k][s])
            ring.append(bm.verts.new(P[k] + (nrm * math.cos(a) + bin_ * math.sin(a)) * r))
        rings.append(ring)
    segs = n if closed else n - 1
    for k in range(segs):
        A, B = rings[k], rings[(k + 1) % n]
        for s in range(sides):
            f = bm.faces.new((A[s], A[(s + 1) % sides], B[(s + 1) % sides], B[s]))
            for l, (ss, kk) in zip(f.loops, ((s, k), (s + 1, k), (s + 1, k + 1), (s, k + 1))): l[uvl].uv = (ss / sides * 2, kk * 0.25)
    if not closed:
        for ring in (rings[0], rings[-1]): bm.faces.new(ring)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_obj(name, bm, mat)

def smooth_path(pts, closed, it=2):
    for _ in range(it):
        n = len(pts); q = []
        for k in range(n):
            if not closed and (k == 0 or k == n - 1): q.append(pts[k]); continue
            q.append((pts[k - 1] + pts[k] * 2 + pts[(k + 1) % n]) / 4)
        pts = q
    return pts

def ring_band(name, z0, z1, cx, cy, off, mat, sides=40, maxr=0.3, arc=None):
    """a band hugging the body between heights z0..z1 (straps, belts, collars, garters)"""
    angs = [(-math.pi + 2 * math.pi * i / sides) for i in range(sides)] if arc is None else [arc[0] + (arc[1] - arc[0]) * i / sides for i in range(sides + 1)]
    R = {}
    for i, a in enumerate(angs):
        for j, z in enumerate((z0, z1)):
            hit, d = radial(z, a, cx, cy, maxr)
            R[i, j] = (hit + d * off) if hit else Vector((cx, cy, z)) + d * 0.05
    # average the two rows' radii so the band is a clean cylinder-ish strap
    for i in range(len(angs)):
        r = ((R[i, 0] - Vector((cx, cy, z0))).length + (R[i, 1] - Vector((cx, cy, z1))).length) / 2
        d = Vector((math.sin(angs[i]), -math.cos(angs[i]), 0))
        R[i, 0] = Vector((cx, cy, z0)) + d * r; R[i, 1] = Vector((cx, cy, z1)) + d * r
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    closed = arc is None; n = len(angs)
    out = [[bm.verts.new(R[i, j]) for i in range(n)] for j in (0, 1)]
    inn = [[bm.verts.new(Vector((cx, cy, R[i, j].z)) + (R[i, j] - Vector((cx, cy, R[i, j].z))) * 0.93) for i in range(n)] for j in (0, 1)]
    segs = n if closed else n - 1
    for i in range(segs):
        i2 = (i + 1) % n
        bm.faces.new((out[0][i], out[0][i2], out[1][i2], out[1][i]))
        bm.faces.new((inn[0][i2], inn[0][i], inn[1][i], inn[1][i2]))
        bm.faces.new((out[1][i], out[1][i2], inn[1][i2], inn[1][i]))
        bm.faces.new((inn[0][i], inn[0][i2], out[0][i2], out[0][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_obj(name, bm, mat), R, angs

def box(name, size, mat, loc=(0, 0, 0), bevel=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES')
    o = new_obj(name, bm, mat); o.location = loc; return o

def buckle(name, w, h, mat, loc, face_dir):
    """rectangular frame buckle facing along face_dir"""
    bm = bmesh.new(); t = min(w, h) * 0.18; d = 0.006
    for (sx, sy, cx, cz) in ((w, t, 0, h / 2 - t / 2), (w, t, 0, -h / 2 + t / 2), (t, h, w / 2 - t / 2, 0), (t, h, -w / 2 + t / 2, 0), (t * 0.6, h, 0, 0)):
        r = bmesh.ops.create_cube(bm, size=1.0)
        for v in r['verts']: v.co = Vector((v.co.x * sx + cx, v.co.y * d, v.co.z * sy + cz))
    o = new_obj(name, bm, mat)
    o.rotation_euler = (0, 0, math.atan2(face_dir.x, -face_dir.y)); o.location = loc
    return o

def join(objs, name):
    with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, selected_objects=objs):
        bpy.ops.object.join()
    objs[0].name = name; objs[0].data.name = name
    return objs[0]

def apply_xf(o):
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

def fluff_mesh(o, amount, scale=40.0, seed=0):
    """push verts along normals by noise (lumpy fur)"""
    rng = np.random.default_rng(seed); ph = rng.random(3) * 10
    me = o.data
    for v in me.vertices:
        c = v.co * scale
        nz = math.sin(c.x + ph[0]) * math.sin(c.y * 1.3 + ph[1]) * math.sin(c.z * 0.9 + ph[2])
        v.co += v.normal * amount * nz
    me.update()

# ---------------------------------------------------------------- 3. costume
FRONT = lambda a: abs(a) < math.pi / 2

# corset: lofted over the torso, sweetheart top edge, six velvet panels
def corset_top(x, back):
    ax = abs(x)
    return 1.385 + 0.022 * smooth(0.015, 0.07, ax) - 0.03 * smooth(0.1, 0.17, ax) - (0.035 if back else 0.0)
COLS, ROWS = 72, 16; Z0 = 0.985
cor_pts = {}
for i in range(COLS):
    a = -math.pi + 2 * math.pi * i / COLS
    hit, _ = radial(1.3, a, 0, 0.0)
    xest = hit.x if hit else 0.16 * math.sin(a)
    top = corset_top(xest, not FRONT(a))
    for j in range(ROWS + 1):
        z = Z0 + (top - Z0) * j / ROWS
        h, d = radial(z, a, 0, 0.0)
        cor_pts[i, j] = (h + d * 0.009) if h else Vector((0, 0, z)) + d * 0.12
# bridge the cleavage a little (a real corset doesn't follow every curve)
for j in range(ROWS + 1):
    for i in range(COLS):
        a = -math.pi + 2 * math.pi * i / COLS
        if abs(a) < 0.5:
            p = cor_pts[i, j]
            if p.z > 1.22: p.y = min(p.y, -0.11 - 0.02 * (1 - abs(a) / 0.5) + 0.0 * j)
bm = grid_mesh(ROWS, COLS, lambda i, j: cor_pts[i, j], uv=lambda i, j: (i / COLS * 6, j / ROWS * 1.5))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
corset = skin_from_body(new_obj('corset', bm, M_VELVET))
# fur trim along the top edge
top_path = smooth_path([cor_pts[i, ROWS] + Vector((0, 0, 0.004)) for i in range(COLS)], True, 2)
fur_top = tube('fur_top', top_path, 0.019, M_FUR, closed=True, sides=10, fluff=0.25, seed=1)
skin_from_body(fur_top)
# gold lacing up the front
lace = []
for k in range(7):
    z = 1.10 + k * 0.032
    h, d = radial(z, 0.0, 0, 0.0)
    p = cor_pts[COLS // 2, 0]  # front column
    y = min(cor_pts[COLS // 2, j].y for j in range(ROWS + 1) if abs(cor_pts[COLS // 2, j].z - z) < 0.03) - 0.004
    for sx in (-0.012, 0.012):
        s = bmesh.new(); bmesh.ops.create_uvsphere(s, u_segments=6, v_segments=4, radius=0.0055)
        o = new_obj('lace', s, M_GOLD); o.location = (sx, y, z); lace.append(o)
    if k < 6:
        for sgn in (-1, 1):
            o = tube('lace_x', [Vector((-0.012 * sgn, y, z)), Vector((0.012 * sgn, y - 0.002, z + 0.032))], 0.0025, M_GOLD, sides=5); lace.append(o)
for o in lace: apply_xf(o)
skin_from_body(join(lace, 'lacing'))

# belt + big gold buckle
belt, BR, BA = ring_band('belt', 1.032, 1.078, 0, 0.0, 0.016, M_LEATHER, sides=48)
skin_from_body(belt)
fp = BR[24, 0].lerp(BR[24, 1], 0.5)  # front middle (angle 0)
bk = buckle('belt_buckle', 0.085, 0.062, M_GOLD, fp + Vector((0, -0.006, 0)), Vector((0, -1, 0)))
apply_xf(bk); skin_from_body(bk)

# gloves: glossy gauntlets from mid-forearm, fur cuffs
gloves = shell('gloves', lambda c: abs(c.x) > 0.5 and c.z > 1.3, lambda c: 0.005 + 0.004 * smooth(0.5, 0.54, abs(c.x)) * (1 - smooth(0.6, 0.64, abs(c.x))), M_LATEX)
cuffs = []
for s in (-1, 1):
    cx = 0.51 * s
    pts = []
    for k in range(24):
        a = 2 * math.pi * k / 24
        d = Vector((0, math.cos(a), math.sin(a)))
        o = Vector((cx, 0.055, 1.415))
        hit, nn, ii, dist = bvh.ray_cast(o, d, 0.2)
        pts.append((hit + d * 0.012) if hit else o + d * 0.05)
    cuffs.append(tube('cuff', smooth_path(pts, True, 1), 0.02, M_FUR, closed=True, sides=10, fluff=0.25, seed=2 + s))
skin_from_body(join(cuffs, 'fur_cuffs'))

# boots: thigh-ish high glossy latex, buckled straps, platform + stiletto heel
def boot_off(c):
    return 0.007 + 0.006 * (1 - smooth(0.05, 0.14, c.z)) + 0.004 * smooth(0.55, 0.62, c.z)
boots = shell('boots', lambda c: c.z < 0.625 and abs(c.x) < 0.3, boot_off, M_LATEX)
bmb = bmesh.new(); bmb.from_mesh(boots.data)
bmesh.ops.delete(bmb, geom=[f for f in bmb.faces if f.calc_center_median().y < -0.05 and f.calc_center_median().z < 0.07], context='FACES')
for _ in range(12):
    sel = [v for v in bmb.verts if v.co.z < 0.07 and v.co.y < 0.02]
    bmesh.ops.smooth_vert(bmb, verts=sel, factor=0.6, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bmb.normal_update()
for v in bmb.verts:
    if v.co.z < 0.07 and v.co.y < 0.02: v.co += v.normal * 0.0015
bmb.to_mesh(boots.data); bmb.free()
# turned-down cuff at the top
cuffs = []
for s in (-1, 1):
    o, _, _ = ring_band('boot_cuff', 0.595, 0.64, 0.111 * s, 0.035, 0.016, M_LATEX, sides=36)
    cuffs.append(o)
skin_from_body(join(cuffs, 'boot_cuffs'))
straps, bucks = [], []
for s in (-1, 1):
    for z in (0.22, 0.31, 0.40, 0.49):
        cy = 0.03 + 0.045 * (0.535 - z) / 0.464  # follow the calf bone
        o, R, A = ring_band('strap', z - 0.012, z + 0.012, 0.111 * s, cy, 0.017, M_LEATHER, sides=32)
        straps.append(o)
        # buckle on the outer side
        a = math.pi / 2 * s
        k = min(range(len(A)), key=lambda i: abs(A[i] - a))
        p = R[k, 0].lerp(R[k, 1], 0.5)
        b = buckle('bb', 0.03, 0.034, M_STEEL, p + Vector((0.004 * s, 0, 0)), Vector((s, 0, 0)))
        apply_xf(b); bucks.append(b)
skin_from_body(join(straps, 'boot_straps'))
skin_from_body(join(bucks, 'boot_buckles'))
for s, side in ((-1, 'r'), (1, 'l')):
    x = 0.111 * s
    # pointed glossy toe cap hiding the toes
    tc = bmesh.new(); bmesh.ops.create_uvsphere(tc, u_segments=16, v_segments=10, radius=1.0)
    for v in tc.verts:
        c = v.co; yy = c.y
        v.co = Vector((c.x * 0.056 * (1 - 0.35 * max(0, -yy)), yy * 0.105, c.z * 0.048 * (1 - 0.3 * max(0, -yy))))
    cap = new_obj('toecap_' + side, tc, M_LATEX); cap.location = (x, -0.07, 0.038); apply_xf(cap)
    on_bone(cap, 'ball_' + side)
    # platform sole under the toes
    # stiletto
    st = bmesh.new()
    bmesh.ops.create_cone(st, cap_ends=True, segments=10, radius1=0.008, radius2=0.02, depth=0.10)
    heel = new_obj('heel_' + side, st, M_LATEX); heel.location = (x, 0.112, 0.05); apply_xf(heel)
    on_bone(heel, 'foot_' + side)

# garter strap with gold buckle on the right thigh (shows through the slit)
gar, GR, GA = ring_band('garter', 0.74, 0.775, -0.111, 0.04, 0.006, M_LEATHER, sides=32)
k = min(range(len(GA)), key=lambda i: abs(GA[i] - (-0.9)))
gb = buckle('garter_buckle', 0.03, 0.03, M_GOLD, GR[k, 0].lerp(GR[k, 1], 0.5), Vector((math.sin(GA[k]), -math.cos(GA[k]), 0)))
apply_xf(gb)
skin_from_body(join([gar, gb], 'garter'))

# skirt: asymmetric velvet skirt, slit up the front right, fur along the hem and slit
cy = 0.03; yTop = 1.025
fitTop, fitHip = bodywide(yTop, 0, cy), bodywide(0.9, 0, cy)
SROWS, SCOLS = 14, 64
slitA, slitB = -0.75, -0.05  # angle range left open
span = 2 * math.pi - (slitB - slitA)
def s_ang(i): return slitB + (i / SCOLS) * span
def s_rad(a, t):
    b = int(((a + math.pi) / (2 * math.pi)) * 64) % 64
    r0 = max(fitTop[b], 0.12) + 0.012; r1 = max(fitHip[b] + 0.03, r0)
    r = r0 + (r1 - r0) * (t / 0.3) if t < 0.3 else r1 + (t - 0.3) * 0.2
    return r * (1 + 0.07 * smooth(0.25, 1, t) * math.sin(a * 11))  # folds
def s_bot(a):  # longer at the back, mid-thigh at the front
    return 0.56 - 0.16 * (0.5 - 0.5 * math.cos(a))
spt = {}
for j in range(SROWS + 1):
    t = j / SROWS
    zrow = yTop + (0.5 - yTop) * t
    fitRow = bodywide(zrow, 0, cy, tol=0.03) if zrow > 0.62 else None
    if fitRow: fitRow = [max(fitRow[(b + k) % 64] for k in range(-1, 2)) for b in range(64)]
    for i in range(SCOLS + 1):
        a = s_ang(i); r = s_rad(a, t)
        if fitRow:
            b = int(((a + math.pi) / (2 * math.pi)) * 64) % 64
            r = max(r, fitRow[b] + 0.022)
        edge = min(i, SCOLS - i) / SCOLS
        rise = (1 - smooth(0, 0.2, edge)) * t * 0.24  # hem climbs towards the slit
        z = yTop + (s_bot(a) - yTop) * t - t * t * 0.02 + rise
        if j > 0:
            prev = spt[i, j - 1]; r = max(r, math.hypot(prev.x, prev.y - cy) + 0.004)
        spt[i, j] = Vector((math.sin(a) * r, cy - math.cos(a) * r, z))
bm = grid_mesh(SROWS, SCOLS, lambda i, j: spt[i, j], closed=False, uv=lambda i, j: (i / SCOLS * 4, j / SROWS * 2))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
def skirt_w(c):
    t = smooth(yTop, 0.45, c.z) * 0.8; wl = smooth(-0.08, 0.08, c.x)
    return {'pelvis': 1 - t + 1e-4, 'thigh_l': t * wl + 1e-4, 'thigh_r': t * (1 - wl) + 1e-4}
skirt = skin_from_body(new_obj('skirt', bm, M_SKIRT), skirt_w)
outline = [spt[0, j] for j in range(SROWS, -1, -1)][::-1]  # top -> bottom along one slit edge
outline = [spt[0, j] for j in range(0, SROWS + 1)] + [spt[i, SROWS] for i in range(1, SCOLS + 1)] + [spt[SCOLS, j] for j in range(SROWS - 1, -1, -1)]
hem = tube('skirt_fur', smooth_path(outline, False, 2), 0.032, M_FUR, sides=10, fluff=0.28, seed=5)
skin_from_body(hem, skirt_w)

# spiked collar with an O-ring and a jingle bell
col_obj, CR, CA = ring_band('collar', 1.488, 1.522, 0, 0.045, 0.01, M_LEATHER, sides=36)
spikes = []
for k in range(0, 36, 3):
    a = CA[k]; d = Vector((math.sin(a), -math.cos(a), 0)); p = CR[k, 0].lerp(CR[k, 1], 0.5)
    c = bmesh.new(); bmesh.ops.create_cone(c, cap_ends=True, segments=8, radius1=0.007, radius2=0.0, depth=0.022)
    o = new_obj('spike', c, M_STEEL)
    o.matrix_world = Matrix.Translation(p + d * 0.009) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    apply_xf(o); spikes.append(o)
front = CR[18, 0].lerp(CR[18, 1], 0.5)
ring_pts = [front + Vector((0.016 * math.sin(2 * math.pi * k / 16), -0.006, -0.02 + 0.016 * math.cos(2 * math.pi * k / 16))) for k in range(16)]
spikes.append(tube('oring', ring_pts, 0.0035, M_GOLD, closed=True, sides=6))
bs = bmesh.new(); bmesh.ops.create_uvsphere(bs, u_segments=10, v_segments=8, radius=0.012)
bell = new_obj('bell', bs, M_GOLD); bell.location = front + Vector((0, -0.01, -0.045)); apply_xf(bell); spikes.append(bell)
skin_from_body(join([col_obj] + spikes, 'collar'))

# santa hat on the head (same placement as before), floppy, big fur brim and pompom
def gl(x, y, z): return Vector((x, -z, y))  # glTF local -> blender local
r = 0.112
hp = []
cone = bmesh.new(); uvl = cone.loops.layers.uv.new('UVMap')
CR_, CS_ = 10, 18
V = []
for j in range(CR_ + 1):
    t = j / CR_
    row = []
    for i in range(CS_):
        a = 2 * math.pi * i / CS_
        rad = r * 0.98 * (1 - t) ** 0.9 + 0.004
        y = t * r * 2.6; zz = -t * t * r * 2.4; y -= t * t * t * r * 1.3
        row.append(cone.verts.new(gl(math.cos(a) * rad, y, math.sin(a) * rad + zz)))
    V.append(row)
for j in range(CR_):
    for i in range(CS_):
        f = cone.faces.new((V[j][i], V[j][(i + 1) % CS_], V[j + 1][(i + 1) % CS_], V[j + 1][i]))
        for l, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): l[uvl].uv = (ii / CS_ * 3, jj / CR_ * 2)
bmesh.ops.recalc_face_normals(cone, faces=cone.faces)
hat_cone = new_obj('hat_cone', cone, M_HATRED)
brim = tube('hat_brim', [gl(math.cos(2 * math.pi * k / 28) * r, 0.0, math.sin(2 * math.pi * k / 28) * r) for k in range(28)], r * 0.33, M_FUR, closed=True, sides=12, fluff=0.22, seed=9)
pb = bmesh.new(); bmesh.ops.create_icosphere(pb, subdivisions=3, radius=r * 0.36)
pom = new_obj('hat_pom', pb, M_FUR); fluff_mesh(pom, 0.008, 120, 3)
tip = gl(0, r * 2.6 - r * 1.3, -r * 2.4)
pom.location = tip
hat = join([hat_cone, brim, pom], 'santa_hat')
hat.matrix_world = frames['hat_anchor']
on_bone(hat, 'Head')

# gold hoop earrings
ears = []
hv = [v.co for v in body.data.vertices if 1.59 < v.co.z < 1.65 and -0.02 < v.co.y < 0.06]
for s in (-1, 1):
    side = [c for c in hv if c.x * s > 0]
    e = max(side, key=lambda c: abs(c.x))
    lobe = Vector((e.x, e.y, 1.6))
    pts = [lobe + Vector((0.004 * s, 0.014 * math.sin(2 * math.pi * k / 18), -0.016 + 0.016 * math.cos(2 * math.pi * k / 18))) for k in range(18)]
    ears.append(tube('hoop', pts, 0.0022, M_GOLD, closed=True, sides=6))
er = join(ears, 'earrings'); on_bone(er, 'Head')

# whip handle: braided grip, gold pommel, wrist loop. lashes are simulated in the game from whip_tip
whip = bpy.data.objects.new('whip', None); col.objects.link(whip)
whip.matrix_world = frames['whip']; on_bone(whip, 'hand_r')
wt = bpy.data.objects.new('whip_tip', None); col.objects.link(wt)
wt.parent = whip; wt.location = gl(0, 0, 0.12)
hb = bmesh.new(); uvl = hb.loops.layers.uv.new('UVMap')
handle_pts = [gl(0, 0, -0.11 + 0.23 * k / 12) for k in range(13)]
grip = tube('whip_grip', handle_pts, 0.017, M_BRAID, sides=10)
for v in grip.data.vertices:  # slight taper towards the lashes
    zz = -v.co.y
    v.co.x *= 1 - 0.15 * (zz + 0.11) / 0.23; v.co.z *= 1 - 0.15 * (zz + 0.11) / 0.23
pb = bmesh.new(); bmesh.ops.create_uvsphere(pb, u_segments=12, v_segments=8, radius=0.024)
pommel = new_obj('whip_pommel', pb, M_GOLD); pommel.location = gl(0, 0, -0.12)
collar_ring = tube('whip_ferrule', [gl(0.016 * math.cos(a), 0.016 * math.sin(a), 0.115) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)], 0.004, M_GOLD, closed=True, sides=6)
for o in (grip, pommel, collar_ring):
    o.parent = whip; o.matrix_parent_inverse = Matrix()

# ---------------------------------------------------------------- 4. hide body under the costume, makeup, finish
cut = bmesh.new(); cut.from_mesh(body.data)
def hidden(c):
    if c.z < 0.60 and abs(c.x) < 0.3: return True                                   # in boots
    if 1.0 < c.z < 1.33 and abs(c.x) < 0.17: return True                             # in corset
    if abs(c.x) > 0.53 and c.z > 1.3 and abs(c.x) < 0.62: return True                # gauntlet forearm
    return False
bmesh.ops.delete(cut, geom=[f for f in cut.faces if all(hidden(v.co) for v in f.verts)], context='FACES')
cut.to_mesh(body.data); cut.free()

# makeup: paint lips and smoky eyes straight into the skin texture
skin_img = None
for n in body.data.materials[0].node_tree.nodes:
    if n.type == 'TEX_IMAGE' and 'BaseColor' in n.image.name: skin_img = n.image
if skin_img:
    W, H = skin_img.size
    px = np.array(skin_img.pixels[:], dtype=np.float32).reshape(H, W, 4)
    uvl = body.data.uv_layers.active.data
    me = body.data
    def paint(p, c):
        ax = abs(p.x)
        lips = ((p.x * 0.6) / 0.017) ** 2 + ((p.z - 1.592) / 0.0085) ** 2
        if p.y < -0.06 and lips < 1: c = c * 0.15 + np.array([0.55, 0.02, 0.06]) * 0.85
        for sx in (-0.035, 0.035):
            e = ((p.x - sx) / 0.027) ** 2 + ((p.z - 1.667) / 0.015) ** 2
            if p.y < -0.04 and e < 1: c = c * (0.35 + 0.65 * e) + np.array([0.06, 0.03, 0.05]) * (1 - e) * 0.65
        return c
    for poly in me.polygons:
        cz = poly.center
        if not (1.55 < cz.z < 1.71 and cz.y < -0.03): continue
        li = list(poly.loop_indices)
        for k in range(1, len(li) - 1):
            tri = (li[0], li[k], li[k + 1])
            U = [Vector(uvl[t].uv) for t in tri]; P = [me.vertices[me.loops[t].vertex_index].co for t in tri]
            xs = [u.x * W for u in U]; ys = [u.y * H for u in U]
            x0, x1 = int(max(0, min(xs))), int(min(W - 1, max(xs) + 1)); y0, y1 = int(max(0, min(ys))), int(min(H - 1, max(ys) + 1))
            den = (ys[1] - ys[2]) * (xs[0] - xs[2]) + (xs[2] - xs[1]) * (ys[0] - ys[2])
            if abs(den) < 1e-9: continue
            for yy in range(y0, y1 + 1):
                for xx in range(x0, x1 + 1):
                    w0 = ((ys[1] - ys[2]) * (xx + 0.5 - xs[2]) + (xs[2] - xs[1]) * (yy + 0.5 - ys[2])) / den
                    w1 = ((ys[2] - ys[0]) * (xx + 0.5 - xs[2]) + (xs[0] - xs[2]) * (yy + 0.5 - ys[2])) / den
                    w2 = 1 - w0 - w1
                    if min(w0, w1, w2) < -0.02: continue
                    p = P[0] * w0 + P[1] * w1 + P[2] * w2
                    px[yy, xx, :3] = paint(p, px[yy, xx, :3])
    skin_img.pixels.foreach_set(px.ravel()); skin_img.pack()

# golden-blonde hair, more volume
for v in hair.data.vertices:
    c = v.co
    k = smooth(1.75, 1.35, c.z)
    c.x *= 1 + 0.12 * k; c.y = (c.y - 0.03) * (1 + 0.1 * k) + 0.03
    c.x += 0.006 * math.sin(c.z * 70) * k
hair.data.update()

for o in bpy.data.objects:
    if o.name.startswith('Eyebrows'):
        for m in o.data.materials:
            p_ = m.node_tree.nodes.get('Principled BSDF')
            for l in list(m.node_tree.links):
                if l.to_node == p_ and l.to_socket.name == 'Base Color': m.node_tree.links.remove(l)
            p_.inputs['Base Color'].default_value = (0.25, 0.15, 0.05, 1)

# root node named like before
root = bpy.data.objects.new('KandyPain', None); col.objects.link(root)
arm.parent = root

for o in bpy.data.objects:
    if o.type == 'MESH' and o.data.name != o.name: o.data.name = o.name

bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'kandy.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, 'kandy_raw.glb'), export_format='GLB', export_animations=False, export_yup=True, export_vertex_color='NONE')
print('BUILD OK', len(bpy.data.objects), 'objects')
