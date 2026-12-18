# Cycles previews of Kandy: blender -b kandy.blend --python kandy_render.py -- <outdir> [clip:frame ...]
# Without clips: front, three-quarter, side, back and a face close-up (FEET=1 adds the boots).
# With clips (e.g. Jog_Fwd_Loop:8 Sword_Attack:14): poses from hero-anims.glb, applied the way the game does
# (bone rotations only, translation just on root and pelvis).
import bpy, sys, os, math
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]; poses = args[1:]
os.makedirs(OUT, exist_ok=True)
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = t; prefs.get_devices()
        if any(d.type == t for d in prefs.devices): break
    except Exception: pass
for d in prefs.devices: d.use = True
sc.cycles.device = 'GPU'; sc.cycles.samples = 96; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 640, 900
sc.render.film_transparent = False
sc.view_settings.view_transform = 'AgX'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.035, 0.035, 0.045, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
def light(name, loc, energy, size=1.5, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = energy; l.size = size; l.color = color
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 1.0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
light('key', (-2.0, -2.5, 2.6), 500, color=(1.0, 0.9, 0.8))
light('fill', (2.5, -1.5, 1.5), 160, color=(0.8, 0.85, 1.0))
light('rim', (0.5, 3.0, 2.5), 350, color=(1.0, 0.8, 0.7))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 70
arm = bpy.data.objects['Armature']
def shoot(name, ang, dist=5.2, z=0.9, look=0.88, lens=70):
    cam.data.lens = lens
    cam.location = (math.sin(ang) * dist, -math.cos(ang) * dist, z + 0.25)
    cam.rotation_euler = (Vector((0, 0, look)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
if not poses:
    for n, a in (('front', 0), ('three_quarter', -0.7), ('side', -math.pi / 2), ('back', math.pi)):
        shoot(n, a)
    shoot('face', -0.35, dist=1.6, z=1.4, look=1.58, lens=70)
else:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(REPO, 'src/assets/models/hero-anims.glb'))
    new = set(bpy.data.objects) - before
    E = {o.name.split('.')[0]: o for o in new if o.type == 'EMPTY' and o.name.split('.')[0] in arm.data.bones}
    for o in new: o.hide_render = True
    acts = {o.name: (o.animation_data.action if o.animation_data else None) for o in E.values()}
    for o in E.values():
        if o.animation_data: o.animation_data.action = None
    bpy.context.view_layer.update()
    Erest = {n: o.matrix_world.copy() for n, o in E.items()}
    order = [b.name for b in arm.data.bones]  # parents come before children
    for p in poses:
        clip, frame = p.split(':')
        act = bpy.data.actions[clip]
        for n, o in E.items():
            o.animation_data_create(); o.animation_data.action = act
            sl = next((s_ for s_ in act.slots if s_.identifier == 'OB' + n), None)
            if sl: o.animation_data.action_slot = sl
        sc.frame_set(int(frame)); bpy.context.view_layer.update()
        for n in order:
            if n not in E: continue
            Bw = arm.matrix_world @ arm.data.bones[n].matrix_local
            W = E[n].matrix_world @ Erest[n].inverted() @ Bw
            arm.pose.bones[n].matrix = arm.matrix_world.inverted() @ W
            if n not in ('root', 'pelvis'): arm.pose.bones[n].location = (0, 0, 0)  # rotations only, keep her proportions
            bpy.context.view_layer.update()
        shoot(f'pose_{clip}_{frame}', -0.6)
