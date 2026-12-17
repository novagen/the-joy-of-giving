# Stage 4: project Gemini's paint-overs back onto the model, bake them into the atlas and export.
#   blender -b max_joined.blend --python max_paint.py -- <work dir> <out.glb>
# For every texel of the atlas (position + normal baked by max_prep.py) and every painted view:
# project the texel into the view, keep it only if the view's position pass shows that very surface
# there (not something in front of it) and the paint-over isn't background, weight it by how
# squarely the surface faces that camera and how far it is from the silhouette edge (where the
# paint-over may be a few pixels off). Texels no view sees keep their flat region colour.
import bpy, json, os, sys
import numpy as np
argv = sys.argv[sys.argv.index('--') + 1:]
WORK, OUT = argv[0], argv[1]
cams = json.load(open(os.path.join(WORK, 'cameras.json')))

def load(path, size=None):
    img = bpy.data.images.load(path)
    if path.endswith('.exr'): img.colorspace_settings.name = 'Non-Color'
    if size and (img.size[0], img.size[1]) != (size, size): img.scale(size, size)
    a = np.empty(img.size[0] * img.size[1] * 4, np.float32); img.pixels.foreach_get(a)
    out = a.reshape(img.size[1], img.size[0], 4)   # rows bottom-up, like the renders
    bpy.data.images.remove(img)
    return out

pos = load(os.path.join(WORK, 'atlas_pos.exr'))
nrm = load(os.path.join(WORK, 'atlas_nrm.exr'))
base = load(os.path.join(WORK, 'atlas_base.png'))
H, W = pos.shape[:2]
cover = load(os.path.join(WORK, 'atlas_mask.png'))[..., 0] > 0.5
P = (pos[cover][:, :3].astype(np.float64) - 0.5) * 4   # stored as v * 0.25 + 0.5
N = (nrm[cover][:, :3].astype(np.float64) - 0.5) * 4
N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6)
acc = np.zeros((len(P), 3)); wsum = np.zeros(len(P))

def erode_dist(mask, steps):
    """distance (in px, capped) from each mask pixel to the mask edge"""
    d = np.zeros(mask.shape, np.float32); m = mask.copy()
    for i in range(steps):
        d += m
        m = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
    return d

used = []
for name, c in cams.items():
    path = os.path.join(WORK, f'paint_{name}.png')
    if not os.path.exists(path): continue
    px = c['px']
    paint = load(path, px)
    vpos = load(os.path.join(WORK, f'view_{name}_pos.exr'))
    vmask = vpos[..., 3] > 0.5
    pmask = paint[..., :3].min(2) < 0.92   # Gemini's character (background is white)
    iou = (vmask & pmask).sum() / max((vmask | pmask).sum(), 1)
    if iou < 0.85:
        print(f'skip {name}: paint-over silhouette is off (IoU {iou:.2f})'); continue
    used.append(f'{name} ({iou:.2f})')
    o, r, u, f = (np.array(c[k]) for k in ('origin', 'right', 'up', 'fwd'))
    x = ((P - o) @ r / c['scale'] + 0.5) * px
    y = ((P - o) @ u / c['scale'] + 0.5) * px
    ix, iy = np.clip(x.astype(int), 0, px - 1), np.clip(y.astype(int), 0, px - 1)
    inside = (x >= 0) & (x < px) & (y >= 0) & (y < px)
    q = vpos[iy, ix]
    # the camera sees this texel if the surface it sees there is (almost) the same point
    vis = inside & (q[:, 3] > 0.5) & (np.linalg.norm(q[:, :3] - P, axis=1) < 0.015)
    facing = np.clip(-(N @ f), 0, 1) ** 2
    edge = np.clip(erode_dist(vmask & pmask, 6) / 6, 0, 1)[iy, ix]
    w = vis * facing * edge
    if name.startswith('head'):  # close-ups only paint the head (Gemini rearranges the chest in them)
        w = w * 3.0 * np.clip((P[:, 2] - 1.53) / 0.04, 0, 1)
    # bilinear sample of the paint
    x0, y0 = np.clip(np.floor(x - 0.5).astype(int), 0, px - 2), np.clip(np.floor(y - 0.5).astype(int), 0, px - 2)
    fx, fy = np.clip(x - 0.5 - x0, 0, 1)[:, None], np.clip(y - 0.5 - y0, 0, 1)[:, None]
    col = (paint[y0, x0, :3] * (1 - fx) * (1 - fy) + paint[y0, x0 + 1, :3] * fx * (1 - fy)
           + paint[y0 + 1, x0, :3] * (1 - fx) * fy + paint[y0 + 1, x0 + 1, :3] * fx * fy)
    acc += col * w[:, None]; wsum += w
print('views used:', ', '.join(used))

painted = acc / np.maximum(wsum, 1e-6)[:, None]
t = np.clip(wsum / 0.2, 0, 1)
print('texels painted: %.1f%%' % (100 * (wsum > 0.05).mean()))

# Texels no camera saw well (undersides of the arms, armpits, inside the vest...) are filled from
# the painted texels of the same material by push-pull (a blurry fill from the nearest paint), so
# they match their surroundings instead of showing the flat region colour.
def push_pull(col, w):
    levels = []
    c, ww = col * w[..., None], w.copy()
    while c.shape[0] > 1:
        levels.append((c, ww))
        h2 = c.shape[0] // 2
        c = c.reshape(h2, 2, h2, 2, 3).sum((1, 3)); ww = ww.reshape(h2, 2, h2, 2).sum((1, 3))
    up = c / np.maximum(ww, 1e-8)[..., None]
    for c, ww in reversed(levels):
        up = np.repeat(np.repeat(up, 2, 0), 2, 1)
        up = (up + np.roll(up, 1, 0) + np.roll(up, 1, 1) + np.roll(np.roll(up, 1, 0), 1, 1)) / 4  # no blocks
        a = np.clip(ww, 0, 1)[..., None]
        up = (c / np.maximum(ww, 1e-8)[..., None]) * a + up * (1 - a)
    return up

flat = base[..., :3]
grid_col = np.zeros((H, W, 3)); grid_col[cover] = painted
grid_t = np.zeros((H, W)); grid_t[cover] = t
key = np.round(flat * 255).astype(np.int32) @ np.array([65536, 256, 1])
out = np.zeros((H, W, 4), np.float32)
for r in np.unique(key[cover]):
    m = cover & (key == r)
    wr = grid_t * m
    if wr.sum() < 50:   # nothing painted in this material: keep its flat colour
        out[m, :3] = flat[m]; continue
    fill = push_pull(grid_col, wr)
    out[m, :3] = grid_col[m] * grid_t[m][:, None] + fill[m] * (1 - grid_t[m][:, None])
out[cover, 3] = 1

# metal swatch in the top right corner (studs, spikes, chains)
s = max(4, int(W * 0.004)); out[-2 * s:, -2 * s:] = (0.62, 0.62, 0.66, 1)
# bleed the islands outwards so mip-mapping and filtering never pick up black
filled = out[..., 3] > 0
for i in range(12):
    if filled.all(): break
    nb = np.zeros_like(out); cnt = np.zeros((H, W), np.float32)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        sh = np.roll(np.roll(out, dy, 0), dx, 1); shm = np.roll(np.roll(filled, dy, 0), dx, 1)
        nb += sh * shm[..., None]; cnt += shm
    grow = ~filled & (cnt > 0)
    out[grow] = nb[grow] / cnt[grow][:, None]; filled |= grow
out[..., 3] = 1

img = bpy.data.images.new('MaxBlasphemy_Atlas', W, H, alpha=False)
img.pixels.foreach_set(out.ravel())
img.filepath_raw = os.path.join(WORK, 'atlas_paint.png'); img.file_format = 'PNG'; img.save()
img.pack()

# one material for the whole hero
mx = bpy.data.objects['MaxBlasphemy_Mesh']
mat = bpy.data.materials.new('MaxBlasphemy'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.8
bsdf.inputs['Metallic'].default_value = 0.0
mx.data.materials.clear(); mx.data.materials.append(mat)
for p in mx.data.polygons: p.material_index = 0
for a in [a for a in mx.data.attributes if a.name == 'head']: mx.data.attributes.remove(a)
while len(mx.data.color_attributes): mx.data.color_attributes.remove(mx.data.color_attributes[0])  # vendor vertex colours

arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
root = bpy.data.objects.new('MaxBlasphemy', None); bpy.context.scene.collection.objects.link(root)
arm.parent = root
for o in list(bpy.data.objects):
    if o.type in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, 'max_final.blend'))
bpy.ops.object.select_all(action='DESELECT')
for o in (root, arm, mx): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=False,
                          export_skins=True, export_morph=False, export_image_format='AUTO', export_yup=True)
print('PAINT_OK', OUT)
