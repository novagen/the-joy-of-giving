# Lineup at game scale: the five bosses (h from enemyTypes.js, idle pose), Max at 1.08 and a 2.6 m door.
import bpy, sys, os, math
import numpy as np
from mathutils import Vector, Matrix
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
BOSSES = [('futureghost', 2.99, 0.4, 'Flying_Idle'), ('jenkins', 2.89, 0, 'Idle'), ('rudolph', 3.12, 0, 'Idle'), ('satanclaus', 3.58, 0, 'Idle'), ('krampus', 4.48, 0, 'Idle')]
def imp(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
    return [o for o in bpy.data.objects if o not in before]
def zrange(objs):
    dg = bpy.context.evaluated_depsgraph_get(); zs = []; xs = []
    for o in objs:
        if o.type != 'MESH': continue
        me = o.evaluated_get(dg).to_mesh(); P = [o.matrix_world @ v.co for v in me.vertices]; zs += [p.z for p in P]; xs += [p.x for p in P]
    return min(zs), max(zs), min(xs), max(xs)
x = 0.0
def place(objs, arm, h, hover, act):
    global x
    arm.data.pose_position = 'REST'; bpy.context.view_layer.update()
    z0, z1, _, _ = zrange(objs); s = h / (z1 - z0)
    arm.scale = (s, s, s); arm.location = (0, 0, -z0 * s + hover); bpy.context.view_layer.update()
    arm.data.pose_position = 'POSE'
    if act:
        a = next(a for a in bpy.data.actions if a.name.startswith(act) and a.users >= 0 and arm.animation_data is not None) if False else None
    bpy.context.view_layer.update()
    _, _, xa, xb = zrange(objs); w = xb - xa
    arm.location.x = x - xa + 0.3; x += w + 0.6
for name, h, hover, act in BOSSES:
    acts_before = set(bpy.data.actions)
    objs = imp(f'{REPO}/src/assets/models/enemies/boss_{name}.glb')
    arm = next(o for o in objs if o.type == 'ARMATURE')
    new_acts = [a for a in bpy.data.actions if a not in acts_before]
    import re
    idle = next((a for a in new_acts if re.sub(r'\.\d+$', '', a.name) == act), None); print('ACT', name, [a.name for a in new_acts], idle)
    arm.animation_data_create(); arm.animation_data.action = idle
    if idle and idle.slots: arm.animation_data.action_slot = idle.slots[0]
    sc.frame_set(8)
    place(objs, arm, h, hover, act)
# Max, as in the game
objs = imp(f'{REPO}/src/assets/models/max.glb'); arm = next(o for o in objs if o.type == 'ARMATURE')
arm.scale = (1.08, 1.08, 1.08); bpy.context.view_layer.update(); z0, z1, xa, xb = zrange(objs); arm.location = (x - xa + 0.3, 0, -z0); x += (xb - xa) + 0.9
# a door: 2 m wide, 2.6 m tall
mat = bpy.data.materials.new('door'); mat.use_nodes = True; mat.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (0.25, 0.05, 0.02, 1)
for loc, size in (((x + 0.1, 0, 1.3), (0.2, 0.3, 2.6)), ((x + 2.3, 0, 1.3), (0.2, 0.3, 2.6)), ((x + 1.2, 0, 2.7), (2.4, 0.3, 0.2))):
    bpy.ops.mesh.primitive_cube_add(location=loc); c = bpy.context.object; c.scale = (size[0] / 2, size[1] / 2, size[2] / 2); c.data.materials.append(mat)
x += 2.6
# camera, lights, floor
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = t; prefs.get_devices()
        if any(d.type == t for d in prefs.devices): break
    except Exception: pass
for d in prefs.devices: d.use = True
sc.cycles.device = 'GPU'; sc.cycles.samples = 96; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 2400, 760; sc.view_settings.view_transform = 'AgX'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.05, 0.06, 1)
bpy.ops.mesh.primitive_plane_add(size=200); fl = bpy.context.object; fm = bpy.data.materials.new('f'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (0.1, 0.1, 0.11, 1); fl.data.materials.append(fm)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = x + 0.4
cam.location = (x / 2, -40, 2.4 + 40 * 0.06); cam.rotation_euler = (math.radians(90 - 3.4), 0, 0)
for n, loc, e in (('key', (x * 0.3, -12, 14), 9000), ('fill', (x * 0.8, -10, 5), 3500), ('rim', (x / 2, 10, 8), 6000)):
    l = bpy.data.lights.new(n, 'AREA'); l.energy = e; l.size = 12; o = bpy.data.objects.new(n, l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((x / 2, 0, 1.5)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
sc.render.filepath = OUT; bpy.ops.render.render(write_still=True); print('WROTE', OUT)
