# Stage 2: join the boss into one skinned mesh, unwrap it to one texture atlas and render what the
# painter needs.   blender -b model.blend --python prep.py -- <work dir> [atlas=2048] [name=X] [headz=] [headcz=] [scale=] [bodycz=]
#
# Writes into <work dir>:
#   joined.blend             the joined, unwrapped model
#   atlas_pos.exr, atlas_nrm.exr, atlas_base.png   per-texel position, normal and flat region colour
#   atlas_mask.png           white where the atlas is used
#   view_<name>.png          shaded region-colour render, sent to Gemini to paint over
#   view_<name>_pos.exr      per-pixel world position from that camera (for the visibility test)
#   cameras.json             the orthographic cameras
import bpy, bmesh, json, math, os, sys
from mathutils import Vector
argv = sys.argv[sys.argv.index('--') + 1:]
WORK = argv[0]
opts = dict(a.split('=') for a in argv[1:])
ATLAS = int(opts.get('atlas', 2048))
NAME = opts.get('name', 'Boss')
HEAD_Z = float(opts.get('headz', 1.54))   # faces above this are the head (more texels)
HEAD_CZ = float(opts.get('headcz', 1.68)) # head close-up camera height
SCALE = float(opts.get('scale', 2.2))     # full-body camera width (m)
BODY_CZ = float(opts.get('bodycz', 1.0))
VIEW_PX = 1024
sc = bpy.context.scene
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
meshes = [o for o in bpy.data.objects if o.type == 'MESH']

# ---- remember which faces belong to the face/head (they get more texture resolution)
HEADY = {'Eyes'}
for o in meshes:
    me = o.data
    attr = me.attributes.new('head', 'BOOLEAN', 'FACE')
    for p in me.polygons:
        c = p.center
        attr.data[p.index].value = o.name in HEADY or (o.name == 'Body' and c.z > HEAD_Z)

# ---- join
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
body = bpy.data.objects['Body']
bpy.context.view_layer.objects.active = body
# the vendor meshes carry several UV maps with different names; drop them all before joining
for o in meshes:
    while len(o.data.uv_layers): o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap')
bpy.ops.object.join()
mx = body; mx.name = NAME + '_Mesh'; mx.data.name = NAME + '_Mesh'

# ---- UVs: smart project, even texel density, head islands 2.5x bigger, pack
while len(mx.data.uv_layers): mx.data.uv_layers.remove(mx.data.uv_layers[0])
mx.data.uv_layers.new(name='UVMap')
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')

METAL = {i for i, m in enumerate(mx.data.materials) if m.name.startswith('metal')}
HAIR = {i for i, m in enumerate(mx.data.materials) if m.name.split('.')[0] in ('hair', 'beard')}
bm = bmesh.new(); bm.from_mesh(mx.data)
uvl = bm.loops.layers.uv.active
head = bm.faces.layers.bool.get('head')
bm.faces.ensure_lookup_table()
parent = list(range(len(bm.faces)))
def find(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]; i = parent[i]
    return i
for e in bm.edges:
    lf = e.link_loops
    if len(lf) != 2: continue
    l1, l2 = lf
    # same island if the UVs agree on both ends of the shared edge
    a1, b1 = l1[uvl].uv, l1.link_loop_next[uvl].uv
    a2, b2 = l2.link_loop_next[uvl].uv, l2[uvl].uv
    if (a1 - a2).length < 1e-5 and (b1 - b2).length < 1e-5:
        ra, rb = find(l1.face.index), find(l2.face.index)
        if ra != rb: parent[ra] = rb
islands = {}
for f in bm.faces: islands.setdefault(find(f.index), []).append(f)
for fs in islands.values():
    mi = fs[0].material_index
    if mi in METAL: continue
    # hair and beard locks are just brown streaks: low resolution. The face gets 2.5x.
    k = 0.35 if mi in HAIR else 2.5 if sum(f[head] for f in fs) * 2 >= len(fs) else 1.0
    if k == 1.0: continue
    loops = [l for f in fs for l in f.loops]
    c = sum((l[uvl].uv for l in loops), Vector((0, 0))) / len(loops)
    for l in loops: l[uvl].uv = c + (l[uvl].uv - c) * k
bm.to_mesh(mx.data); bm.free()
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=0.0015, shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT')
# metal bits (studs, spikes, chain links) don't need painting: they all share one small swatch in
# the top right corner, everything else is squeezed out of its way
metal = {i for i, m in enumerate(mx.data.materials) if m.name.startswith('metal')}
uvd = mx.data.uv_layers.active.data
for p in mx.data.polygons:
    for li in p.loop_indices:
        uvd[li].uv = (0.996, 0.996) if p.material_index in metal else uvd[li].uv * 0.985
print('islands', len(islands))

# ---- bake per-texel position / normal / region colour into the atlas
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1
sc.cycles.use_denoising = False
sc.render.bake.margin = 0
def bake_with(shader_fn, name, float_buf):
    img = bpy.data.images.new(name, ATLAS, ATLAS, alpha=True, float_buffer=float_buf)
    img.generated_color = (0, 0, 0, 0)
    if float_buf: img.colorspace_settings.name = 'Non-Color'  # raw data, no sRGB curve
    saved = {}
    for m in mx.data.materials:
        nt = m.node_tree
        out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        saved[m.name] = out.inputs[0].links[0].from_socket if out.inputs[0].is_linked else None
        em = nt.nodes.new('ShaderNodeEmission'); em.name = 'bake_em'
        shader_fn(m, nt, em)
        nt.links.new(em.outputs[0], out.inputs[0])
        tex = nt.nodes.new('ShaderNodeTexImage'); tex.name = 'bake_img'; tex.image = img
        nt.nodes.active = tex
    bpy.ops.object.select_all(action='DESELECT'); mx.select_set(True); bpy.context.view_layer.objects.active = mx
    bpy.ops.object.bake(type='EMIT', margin=0, use_clear=True)
    for m in mx.data.materials:
        nt = m.node_tree
        out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        nt.nodes.remove(nt.nodes['bake_em']); nt.nodes.remove(nt.nodes['bake_img'])
        if saved[m.name]: nt.links.new(saved[m.name], out.inputs[0])
    return img
def geo(sock):
    # Cycles' bake mangles negative emission, so the vector is stored as v * 0.25 + 0.5 (|v| < 2)
    def f(m, nt, em):
        g = nt.nodes.new('ShaderNodeNewGeometry')
        mm = nt.nodes.new('ShaderNodeVectorMath'); mm.operation = 'MULTIPLY_ADD'
        mm.inputs[1].default_value = (0.25, 0.25, 0.25); mm.inputs[2].default_value = (0.5, 0.5, 0.5)
        nt.links.new(g.outputs[sock], mm.inputs[0]); nt.links.new(mm.outputs[0], em.inputs[0])
    return f
def base(m, nt, em):
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    em.inputs[0].default_value = b.inputs['Base Color'].default_value
def save(img, path, fmt):
    img.filepath_raw = path; img.file_format = fmt; img.save()
save(bake_with(geo('Position'), 'atlas_pos', True), os.path.join(WORK, 'atlas_pos.exr'), 'OPEN_EXR')
save(bake_with(geo('Normal'), 'atlas_nrm', True), os.path.join(WORK, 'atlas_nrm.exr'), 'OPEN_EXR')
save(bake_with(base, 'atlas_base', False), os.path.join(WORK, 'atlas_base.png'), 'PNG')
def white(m, nt, em): em.inputs[0].default_value = (1, 1, 1, 1)
save(bake_with(white, 'atlas_mask', False), os.path.join(WORK, 'atlas_mask.png'), 'PNG')  # which texels are used

# ---- the views Gemini paints: whole body from 4 sides, plus head close-ups
VIEWS = {
    'front': dict(yaw=0, cz=BODY_CZ, scale=SCALE), 'back': dict(yaw=180, cz=BODY_CZ, scale=SCALE),
    'left': dict(yaw=90, cz=BODY_CZ, scale=SCALE), 'right': dict(yaw=-90, cz=BODY_CZ, scale=SCALE),
    'head_front': dict(yaw=0, cz=HEAD_CZ, scale=0.62), 'head_left': dict(yaw=60, cz=HEAD_CZ, scale=0.62),
    'head_right': dict(yaw=-60, cz=HEAD_CZ, scale=0.62), 'head_back': dict(yaw=180, cz=HEAD_CZ, scale=0.62),
    'top': dict(yaw=0, pitch=-70, cz=1.2, scale=SCALE),
}
cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
sc.render.resolution_x = sc.render.resolution_y = VIEW_PX
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
cams = {}
def place(v):
    yaw = math.radians(v['yaw']); pitch = math.radians(v.get('pitch', 0))
    # yaw 0 = looking at his face (camera on -Y), positive yaw orbits towards his left (+X)
    d = Vector((math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), -math.sin(pitch)))
    target = Vector((0, 0, v['cz']))
    cam.location = target + d * 6
    cam.rotation_euler = (math.radians(90) + pitch, 0, yaw)
    cam_d.ortho_scale = v['scale']
    bpy.context.view_layer.update()
    m = cam.matrix_world
    return dict(origin=list(target), right=list(m.col[0].xyz), up=list(m.col[1].xyz), fwd=list(-m.col[2].xyz), scale=v['scale'], px=VIEW_PX)

# lights for the shaded render
lights = []
for name, rot, e in (('key', (55, 0, -30), 2.6), ('fill', (65, 0, 150), 1.0)):
    L = bpy.data.lights.new(name, 'SUN'); L.energy = e
    o = bpy.data.objects.new(name, L); sc.collection.objects.link(o)
    o.rotation_euler = [math.radians(a) for a in rot]; lights.append(o)

for name, v in VIEWS.items():
    cams[name] = place(v)
    # shaded render, white background
    for o in lights: o.hide_render = False
    w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.9
    sc.cycles.samples = 24; sc.cycles.filter_width = 1.5
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'
    sc.render.filepath = os.path.join(WORK, f'view_{name}.png')
    bpy.ops.render.render(write_still=True)
    # position pass (emission of world position, no filtering, raw floats)
for name, v in VIEWS.items():
    pass
# swap materials to position emission once for the position renders
# (chains and studs are see-through here: the clothes behind them get the paint, otherwise the
# links punch holes into the shirt print)
for m in mx.data.materials:
    nt = m.node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    if m.name.startswith('metal'):
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); nt.links.new(tr.outputs[0], out.inputs[0]); continue
    em = nt.nodes.new('ShaderNodeEmission'); g = nt.nodes.new('ShaderNodeNewGeometry')
    nt.links.new(g.outputs['Position'], em.inputs[0]); nt.links.new(em.outputs[0], out.inputs[0])
for o in lights: o.hide_render = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = 0
sc.cycles.samples = 1; sc.cycles.filter_width = 0.01
sc.view_settings.view_transform = 'Raw' if 'Raw' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'
sc.render.image_settings.color_depth = '32'
for name, v in VIEWS.items():
    place(v)
    sc.render.filepath = os.path.join(WORK, f'view_{name}_pos.exr')
    bpy.ops.render.render(write_still=True)
json.dump(cams, open(os.path.join(WORK, 'cameras.json'), 'w'), indent=1)

# restore the region materials and save
for m in mx.data.materials:
    nt = m.node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); nt.links.new(b.outputs[0], out.inputs[0])
sc.render.film_transparent = False
bpy.data.objects.remove(cam)
for o in lights: bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, 'joined.blend'))
print('PREP_OK', len(mx.data.vertices), 'verts')
