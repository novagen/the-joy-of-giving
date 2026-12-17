# Shared helpers for the boss models (headless Blender 5.x).
# Blender coords: Z up, the character faces -Y, its left side is +X.
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.kdtree import KDTree

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('BOSS_OUT', os.path.join(HERE, 'out'))
V = Vector

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def load(src):
    """import a raw source model; returns (armature, [skinned meshes]) in rest pose, no action"""
    reset()
    bpy.ops.import_scene.gltf(filepath=src)
    for o in list(bpy.data.objects):
        if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    if arm.animation_data: arm.animation_data.action = None
    arm.data.pose_position = 'REST'
    for pb in arm.pose.bones: pb.matrix_basis = Matrix()
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    return arm, meshes

def bone(arm, n):
    b = arm.data.bones[n]; return arm.matrix_world @ b.head_local, arm.matrix_world @ b.tail_local

# ---------------------------------------------------------------- materials (flat colours, the Quaternius look)
MATS = {}
def mat(name, color, rough=0.6, metal=0.0, emit=None, strength=2.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    c = hexc(color) if isinstance(color, int) else (color if len(color) == 4 else (*color, 1))
    p.inputs['Base Color'].default_value = c
    p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if emit is not None:
        e = emit if not isinstance(emit, int) else hexc(emit)
        p.inputs['Emission Color'].default_value = e; p.inputs['Emission Strength'].default_value = strength
    MATS[name] = m; return m

def hexc(h):
    r, g, b = ((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), 1)

def set_color(m, h):
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = hexc(h)

# ---------------------------------------------------------------- building parts with bmesh
def new_obj(name, bm, material):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if material: me.materials.append(material)
    for p in me.polygons: p.use_smooth = True
    return o

def _frame(d):
    d = d.normalized(); up = V((0, 0, 1)) if abs(d.z) < 0.95 else V((1, 0, 0))
    x = up.cross(d).normalized(); y = d.cross(x); return x, y

def tube(name, pts, radii, material, segs=8, cap=True, twist=0.0, squash=1.0):
    """a tube through pts (world) with a radius per point; parallel-transport frames"""
    pts = [V(p) for p in pts]; n = len(pts)
    if not hasattr(radii, '__len__'): radii = [radii] * n
    bm = bmesh.new(); rings = []
    d0 = (pts[1] - pts[0]); x, y = _frame(d0)
    prev_d = d0.normalized()
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        q = prev_d.rotation_difference(d); x = q @ x; y = q @ y; prev_d = d
        ring = []
        for s in range(segs):
            a = 2 * math.pi * s / segs + twist * i
            ring.append(bm.verts.new(p + (x * math.cos(a) * squash + y * math.sin(a)) * radii[i]))
        rings.append(ring)
    for i in range(n - 1):
        for s in range(segs):
            a, b = rings[i][s], rings[i][(s + 1) % segs]; c, d = rings[i + 1][(s + 1) % segs], rings[i + 1][s]
            bm.faces.new((a, b, c, d))
    if cap:
        for ring, rev in ((rings[0], True), (rings[-1], False)):
            if min(radii[0], radii[-1]) < 0: continue
            f = bm.faces.new(list(reversed(ring)) if rev else ring)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_obj(name, bm, material)

def sphere(name, center, r, material, segs=12, rings=8, scale=(1, 1, 1), rot=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1)
    M = Matrix.Translation(V(center)) @ (rot.to_matrix().to_4x4() if rot else Matrix()) @ Matrix.Diagonal((r * scale[0], r * scale[1], r * scale[2], 1))
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    return new_obj(name, bm, material)

def cone(name, base, tip, r, material, segs=8, r2=0.0):
    base, tip = V(base), V(tip); d = tip - base
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r2, depth=d.length)
    q = V((0, 0, 1)).rotation_difference(d.normalized())
    M = Matrix.Translation((base + tip) / 2) @ q.to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    return new_obj(name, bm, material)

def torus(name, center, axis, R, r, material, segs=16, rsegs=6, scale=(1, 1, 1)):
    bm = bmesh.new()
    rings = []
    for i in range(segs):
        a = 2 * math.pi * i / segs; ring = []
        for j in range(rsegs):
            b = 2 * math.pi * j / rsegs
            ring.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a) * scale[0], (R + r * math.cos(b)) * math.sin(a) * scale[1], r * math.sin(b) * scale[2])))
        rings.append(ring)
    for i in range(segs):
        for j in range(rsegs):
            bm.faces.new((rings[i][j], rings[(i + 1) % segs][j], rings[(i + 1) % segs][(j + 1) % rsegs], rings[i][(j + 1) % rsegs]))
    q = V((0, 0, 1)).rotation_difference(V(axis).normalized())
    bmesh.ops.transform(bm, matrix=Matrix.Translation(V(center)) @ q.to_matrix().to_4x4(), verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_obj(name, bm, material)

def box(name, center, size, material, rot=None, bevel=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=bevel, segments=1, affect='EDGES')
    M = Matrix.Translation(V(center)) @ (rot.to_matrix().to_4x4() if rot else Matrix()) @ Matrix.Diagonal((*size, 1))
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    return new_obj(name, bm, material)

def text(name, s, center, size, material, normal=V((0, -1, 0)), up=V((0, 0, 1)), depth=0.02, bend=None):
    """extruded text facing `normal`; bend=(axis point, radius) wraps it around a vertical cylinder"""
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = s; cu.size = size; cu.extrude = depth; cu.resolution_u = 2
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o); bpy.data.curves.remove(cu)
    n = V(normal).normalized(); u = V(up).normalized(); r = u.cross(n).normalized(); u = n.cross(r)
    # text local: x right, y up, z out of the page
    M = Matrix(((r.x, u.x, n.x), (r.y, u.y, n.y), (r.z, u.z, n.z))).to_4x4(); M.translation = V(center)
    me.transform(M)
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    me.materials.clear(); me.materials.append(material); ob['keep'] = True
    if bend:
        c, R = bend
        for v in me.vertices:
            p = v.co - V(center); x = p.dot(r); out = p.dot(n)
            a = x / R
            v.co = V(center) + u * p.dot(u) + r * (math.sin(a) * (R + out)) + n * ((math.cos(a) * (R + out)) - R)
    return ob

def shell(name, src, keep, offset, material, smooth_iters=0):
    """copy the faces of src whose verts all pass keep(co) and push them out along the normals"""
    bm = bmesh.new(); bm.from_mesh(src.data)
    kill = [f for f in bm.faces if not all(keep(v.co) for v in f.verts)]
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.normal_update()
    off = offset if callable(offset) else (lambda co, o=offset: o)
    for v in bm.verts: v.co = v.co + v.normal * off(v.co)
    for _ in range(smooth_iters): bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    o = new_obj(name, bm, None); o['shell'] = True
    o.data.materials.clear(); o.data.materials.append(material)
    for p in o.data.polygons: p.material_index = 0
    copy_groups(src, o, same_topology_hint=True)
    return o

# ---------------------------------------------------------------- skin weights
class Skin:
    """weights for new parts: copy from the nearest body vertices, or bind rigidly to one bone"""
    def __init__(self, arm, body):
        self.arm = arm; self.body = body
        me = body.data; self.kd = KDTree(len(me.vertices))
        for v in me.vertices: self.kd.insert(body.matrix_world @ v.co, v.index)
        self.kd.balance()
        names = [g.name for g in body.vertex_groups]
        self.w = [{names[g.group]: g.weight for g in v.groups if g.weight > 0.001} for v in me.vertices]

    def follow(self, o, k=4, only=None):
        """copy blended weights of the k nearest body verts (only: restrict to verts whose top bone matches)"""
        mw = o.matrix_world
        for v in o.data.vertices:
            p = mw @ v.co; acc = {}
            hits = self.kd.find_n(p, k * 3 if only else k)
            if only: hits = [h for h in hits if only(max(self.w[h[1]], key=self.w[h[1]].get, default=''))][:k] or hits[:k]
            tot = 0
            for co, i, d in hits:
                f = 1 / (d + 1e-4); tot += f
                for gname, w in self.w[i].items(): acc[gname] = acc.get(gname, 0) + w * f
            self._set(o, v.index, {gk: gv / tot for gk, gv in acc.items()})

    def rigid(self, o, bone_name):
        for v in o.data.vertices: self._set(o, v.index, {bone_name: 1.0})

    def _set(self, o, i, ws):
        ws = sorted(ws.items(), key=lambda kv: -kv[1])[:4]; s = sum(w for _, w in ws) or 1
        for gname, w in ws:
            g = o.vertex_groups.get(gname) or o.vertex_groups.new(name=gname)
            g.add([i], w / s, 'REPLACE')

def copy_groups(src, dst, same_topology_hint=False):
    """nearest-vertex copy of vertex groups from src to dst (used for shells)"""
    kd = KDTree(len(src.data.vertices))
    for v in src.data.vertices: kd.insert(v.co, v.index)
    kd.balance(); names = [g.name for g in src.vertex_groups]
    for v in dst.data.vertices:
        co, i, d = kd.find(v.co - v.normal * 0)  # nearest
        for g in src.data.vertices[i].groups:
            gg = dst.vertex_groups.get(names[g.group]) or dst.vertex_groups.new(name=names[g.group])
            gg.add([v.index], g.weight, 'REPLACE')

def bone_verts(obj, bone_name, thresh=0.5):
    """world positions of verts mostly weighted to bone_name"""
    gi = obj.vertex_groups[bone_name].index
    out = []
    for v in obj.data.vertices:
        for g in v.groups:
            if g.group == gi and g.weight >= thresh: out.append(obj.matrix_world @ v.co); break
    return out

def bbox_of(pts):
    P = np.array([tuple(p) for p in pts]); return V(P.min(0)), V(P.max(0))

def dominant(obj):
    names = [g.name for g in obj.vertex_groups]
    return [names[max(v.groups, key=lambda g: g.weight).group] if v.groups else None for v in obj.data.vertices]

# ---------------------------------------------------------------- finish: join, bind, save, export
def finish(arm, parts, name, keep_clips, out_dir=OUT, decimate=0.55):
    """join parts into one skinned mesh on arm, keep only keep_clips, save .blend and raw .glb"""
    for o in parts[1:]: dec(o, decimate)  # thin out the props (not the body or the shells, which must hug it)
    bpy.ops.object.select_all(action='DESELECT')
    main = parts[0]
    with bpy.context.temp_override(active_object=main, selected_editable_objects=parts, object=main):
        bpy.ops.object.join()
    main.name = name; main.data.name = name
    for m in list(main.modifiers): main.modifiers.remove(m)
    main.parent = arm; main.matrix_parent_inverse = Matrix()
    mod = main.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
    # drop empty groups
    for o in [main]:
        used = set(g.group for v in o.data.vertices for g in v.groups)
        for g in list(o.vertex_groups):
            if g.index not in used and g.name not in arm.data.bones: o.vertex_groups.remove(g)
    for a in list(bpy.data.actions):
        if a.name not in keep_clips: bpy.data.actions.remove(a)
    for a in bpy.data.actions: a.use_fake_user = True
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o is not main: bpy.data.objects.remove(o)
    arm.data.pose_position = 'POSE'
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out_dir, name + '.blend'), compress=True)
    glb = os.path.join(out_dir, name + '_raw.glb')
    bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', export_animations=True, export_animation_mode='ACTIONS',
                              export_force_sampling=True, export_frame_step=1, export_optimize_animation_size=True,
                              export_apply=False, export_yup=True, export_skins=True, export_morph=False, export_lights=False, export_cameras=False)
    print('BOSS', name, 'verts', len(main.data.vertices), 'faces', len(main.data.polygons), 'mats', len(main.data.materials))
    return main

def rest_top(arm):
    arm.data.pose_position = 'REST'; bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); zs = []
    for o in bpy.data.objects:
        if o.type == 'MESH': me = o.evaluated_get(dg).to_mesh(); zs += [(o.matrix_world @ v.co).z for v in me.vertices]
    arm.data.pose_position = 'POSE'; return min(zs), max(zs)

class Body:
    """the source body mesh: vertex lookups by bone, material and position, and shells from vertex sets"""
    def __init__(self, obj): self.o = obj; self.refresh()
    def refresh(self):
        me = self.o.data; self.dom = dominant(self.o)
        self.kd = KDTree(len(me.vertices))
        for v in me.vertices: self.kd.insert(v.co, v.index)
        self.kd.balance()
        self.vmat = {}
        for p in me.polygons:
            for i in p.vertices: self.vmat.setdefault(i, set()).add(me.materials[p.material_index].name)
    def co(self, i): return self.o.data.vertices[i].co
    def ids(self, bones=None, mats=None, test=None, notmats=None):
        out = set()
        for v, d in zip(self.o.data.vertices, self.dom):
            if bones and d not in bones: continue
            ms = self.vmat.get(v.index, set())
            if mats and not (ms & set(mats)): continue
            if notmats and (ms & set(notmats)): continue
            if test and not test(v.co): continue
            out.add(v.index)
        return out
    def shell(self, name, ids, off, material, smooth=0):
        ids = set(ids); return shell(name, self.o, lambda co: self.kd.find(co)[1] in ids, off, material, smooth)
    def pts(self, ids): return [self.co(i).copy() for i in ids]
    def surface(self, ids, n, rng=random):
        """n random (point, normal) samples on faces whose verts are all in ids"""
        me = self.o.data; faces = [p for p in me.polygons if all(i in ids for i in p.vertices)]
        areas = np.array([p.area for p in faces]); areas /= areas.sum()
        out = []
        for k in rng.choices(range(len(faces)), weights=areas, k=n):
            p = faces[k]; vs = [me.vertices[i].co for i in p.vertices]
            w = [rng.random() for _ in vs]; s = sum(w)
            out.append((sum((c * (wi / s) for c, wi in zip(vs, w)), V()), p.normal.copy()))
        return out

def dec(o, ratio=0.55):
    if o.get('shell') or o.get('keep') or len(o.data.polygons) < 60: return
    d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = ratio
    with bpy.context.temp_override(object=o, active_object=o, selected_editable_objects=[o]):
        bpy.ops.object.modifier_apply(modifier='dec')

def merge(name, objs):
    """join a list of new part objects into one (keeps materials); decimated unless it holds text"""
    has_text = any(o.get('keep') for o in objs)
    if has_text:
        for o in objs: dec(o)
    if len(objs) > 1:
        with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, object=objs[0]):
            bpy.ops.object.join()
    if not has_text: objs[0]['keep'] = False; dec(objs[0])
    objs[0]['keep'] = True
    objs[0].name = name; return objs[0]

def front_y(B, x, z, ids=None, r=0.06):
    """the most forward (-Y) body surface near (x, z)"""
    ys = [B.co(i).y for i in (ids or range(len(B.o.data.vertices))) if abs(B.co(i).x - x) < r and abs(B.co(i).z - z) < r]
    return min(ys) if ys else None
