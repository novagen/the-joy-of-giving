# Renders a baked game GLB in Blender (to check what the game gets): the bind pose sheet, or one 3/4 view per Action:frame
#   blender -b --python gview.py -- mob_x.glb out.png [Walk:6 Bite_Front:10 ...]
import bpy, sys, os
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
sys.argv = sys.argv[:sys.argv.index('--') + 1] + a[1:]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'blender-bosses', 'rview.py')).read())
