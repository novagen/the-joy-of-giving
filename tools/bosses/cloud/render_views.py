# Orthographic preview renders of a .blend (Cycles, CPU).
#   blender -b <file.blend> --python render_views.py -- <out prefix> [views=front,side,back,q] [size=640] [mode=lit|flat]
# mode=flat renders every material as unlit flat colour (the input for the Gemini paint-over).
import bpy, math, sys
from mathutils import Vector
argv = sys.argv[sys.argv.index('--') + 1:]
prefix = argv[0]
opts = dict(a.split('=') for a in argv[1:])
views = opts.get('views', 'front,side,back,q').split(',')
size = int(opts.get('size', 640))
mode = opts.get('mode', 'lit')
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = int(opts.get('samples', 24))
sc.cycles.use_denoising = False
sc.render.resolution_x = size // 2 if opts.get('narrow', '1') == '1' else size
sc.render.resolution_y = size
sc.render.film_transparent = False
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'; sc.render.image_settings.color_depth = '8'
sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes['Background']
bg.inputs[0].default_value = (0.13, 0.13, 0.16, 1) if mode == 'lit' else (1, 1, 1, 1)
bg.inputs[1].default_value = 0.6 if mode == 'lit' else 1.0

if mode == 'flat':
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not bsdf: continue
        out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        em = nt.nodes.new('ShaderNodeEmission')
        src = bsdf.inputs['Base Color']
        if src.is_linked: nt.links.new(src.links[0].from_socket, em.inputs[0])
        else: em.inputs[0].default_value = src.default_value
        nt.links.new(em.outputs[0], out.inputs[0])
    sc.cycles.samples = 8
else:
    for name, rot, e in (('key', (50, 0, -35), 3.0), ('fill', (60, 0, 140), 1.2)):
        L = bpy.data.lights.new(name, 'SUN'); L.energy = e
        o = bpy.data.objects.new(name, L); sc.collection.objects.link(o)
        o.rotation_euler = [math.radians(a) for a in rot]

cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'
cam_d.ortho_scale = float(opts.get('ortho', 2.3))
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
cz = float(opts.get('cz', 1.02))
ANG = {'front': 0, 'q': 35, 'side': 90, 'back': 180, 'right': -90}
for v in views:
    a = math.radians(ANG[v])
    # camera on the -Y side for 'front' (the character faces -Y), orbiting around Z
    cam.location = Vector((-math.sin(a) * 6 * -1, -math.cos(a) * 6, cz)) if v != 'right' else Vector((-6, 0, cz))
    cam.location = Vector((math.sin(a) * 6, -math.cos(a) * 6, cz))
    cam.rotation_euler = (math.radians(90), 0, a)
    sc.render.filepath = f'{prefix}{v}.png'
    bpy.ops.render.render(write_still=True)
print('RENDER_OK')
