# Contact sheet renders: blender -b file(.blend|.glb) --python rview.py -- out.png [Action:frame ...]
# Frames the rig's bbox, renders front, 3/4, side, back (or one 3/4 view per pose), Cycles GPU.
import bpy, sys, os, math
import numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; poses = [p for p in a[1:] if ':' in p]
src = bpy.data.filepath
sc = bpy.context.scene
if not src:
    pass
for o in list(bpy.data.objects):
    if o.name.startswith('Icosphere') or o.type in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = t; prefs.get_devices()
        if any(d.type == t for d in prefs.devices): break
    except Exception: pass
for d in prefs.devices: d.use = True
sc.cycles.device = 'GPU'; sc.cycles.samples = 64; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 520, 720
sc.view_settings.view_transform = 'AgX'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.05, 0.06, 1)
def bbox():
    dg = bpy.context.evaluated_depsgraph_get(); pts = []
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.hide_render or o.name == 'floor': continue
        me = o.evaluated_get(dg).to_mesh(); pts += [o.matrix_world @ v.co for v in me.vertices]
    P = np.array(pts); return P.min(0), P.max(0)
def light(name, loc, energy, size=3, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = energy; l.size = size; l.color = color
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'
floor = bpy.data.objects.new('floor', bpy.data.meshes.new('floor')); sc.collection.objects.link(floor)
floor.data.from_pydata([(-999, -999, 0), (999, -999, 0), (999, 999, 0), (-999, 999, 0)], [], [(0, 1, 2, 3)])
fm = bpy.data.materials.new('fm'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (0.12, 0.12, 0.13, 1); floor.data.materials.append(fm)
def shoot(path, ang):
    mn, mx = bbox(); c = (mn + mx) / 2; ext = mx - mn; H = ext[2]; R = max(ext[0], ext[1], H)
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    k = R * 1.3
    for n, l, e, col in (('key', (-1.2, -1.6, 1.6), 900, (1, .92, .85)), ('fill', (1.6, -1.0, 0.9), 350, (.85, .9, 1)), ('rim', (0.4, 1.8, 1.4), 700, (1, .85, .75))):
        L = light(n, Vector(l) * k + Vector((c[0], c[1], 0)), e * (R / 2.5) ** 2, size=R)
    d = Vector((math.sin(ang), -math.cos(ang), 0.18)).normalized()
    cam.location = Vector(c) + d * R * 4
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    cam.data.ortho_scale = max(H * 1.08, (max(ext[0], ext[1])) * 1.08 * 720 / 520)
    cam.data.clip_end = R * 10
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
tiles = []
tmp = OUT + '_tmp'
if not poses:
    if arm.animation_data: arm.animation_data.action = None
    arm.data.pose_position = 'REST'
    for i, ang in enumerate((0, -0.75, -math.pi / 2, math.pi)):
        p = f'{tmp}{i}.png'; shoot(p, ang); tiles.append(p)
else:
    arm.data.pose_position = 'POSE'; arm.animation_data_create()
    for i, ps in enumerate(poses):
        n, f = ps.split(':'); act = bpy.data.actions[n]
        arm.animation_data.action = act
        if act.slots: arm.animation_data.action_slot = act.slots[0]
        sc.frame_set(int(float(f))); bpy.context.view_layer.update()
        p = f'{tmp}{i}.png'; shoot(p, -0.75); tiles.append(p)
ims = []
for f in tiles:
    im = bpy.data.images.load(f); W, H = im.size; ims.append(np.array(im.pixels[:], dtype=np.float32).reshape(H, W, 4)); os.remove(f)
S = np.concatenate(ims, axis=1); o = bpy.data.images.new('sheet', S.shape[1], S.shape[0]); o.pixels.foreach_set(S.ravel()); o.update()
o.file_format = 'PNG'; o.save(filepath=OUT)
print('WROTE', OUT)
