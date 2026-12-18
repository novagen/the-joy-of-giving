# Stage 4: project Gemini's paint-overs back onto the model, bake them into the atlas and export.
#   blender -b joined.blend --python paint.py -- <work dir> <out.glb> [name=X] [headz=]
# For every texel of the atlas (position + normal baked by prep.py) and every painted view:
# project the texel into the view, keep it only if the view's position pass shows that very surface
# there (not something in front of it) and the paint-over isn't background, weight it by how
# squarely the surface faces that camera and how far it is from the silhouette edge (where the
# paint-over may be a few pixels off). Texels no view sees keep their flat region colour.
import bpy, json, os, sys
import numpy as np
argv = sys.argv[sys.argv.index('--') + 1:]
WORK, OUT = argv[0], argv[1]
opts = dict(a.split('=') for a in argv[2:])
NAME = opts.get('name', 'Boss')
HEAD_Z = float(opts.get('headz', 1.53))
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
acc = np.zeros((len(P), 3)); wsum = np.zeros(len(P)); wsharp = np.zeros(len(P)); front_cover = np.zeros(len(P))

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
    # Gemini's character: whatever differs from its (near-white) background colour, taken from the corners
    bg = np.median(np.concatenate([paint[:8, :8, :3].reshape(-1, 3), paint[-8:, -8:, :3].reshape(-1, 3),
                                   paint[:8, -8:, :3].reshape(-1, 3), paint[-8:, :8, :3].reshape(-1, 3)]), 0)
    pmask = np.abs(paint[..., :3] - bg).max(2) > 0.035
    rmask = vmask
    # ...unless near-white parts (fur, beard, pale skin) make the plain "not white" masks of both
    # images agree better: then compare those
    pm2 = paint[..., :3].min(2) < 0.92
    rm2 = load(os.path.join(WORK, f'view_{name}.png'), px)[..., :3].min(2) < 0.92
    iou_of = lambda a, b: (a & b).sum() / max((a | b).sum(), 1)
    if iou_of(rm2, pm2) > iou_of(rmask, pmask): rmask, pmask = rm2, pm2
    # Gemini often shifts or rescales its picture by a few pixels: find the scale and offset that
    # line its silhouette up with the render's (paint pixel = centre + (render pixel - centre) * s + d)
    G = 256; k = px // G
    rs, ps = rmask[::k, ::k], pmask[::k, ::k]
    yy, xx = np.mgrid[0:G, 0:G].astype(np.float32); cc = G / 2
    best = (-1, 1.0, 0, 0)
    # (close-ups are cut off by the frame, which fools the search: they stay as they are)
    for sc in (np.arange(0.88, 1.121, 0.01) if not name.startswith('head') else [1.0]):
        for dy in (range(-10, 11) if not name.startswith('head') else [0]):
            for dx in (range(-10, 11) if not name.startswith('head') else [0]):
                sx = np.clip(np.round(cc + (xx - cc) * sc + dx).astype(int), 0, G - 1)
                sy = np.clip(np.round(cc + (yy - cc) * sc + dy).astype(int), 0, G - 1)
                m = ps[sy, sx]; v = (rs & m).sum() / max((rs | m).sum(), 1)
                if v > best[0]: best = (v, sc, dx * k, dy * k)
    iou, S_, DX, DY = best
    def warp(x, y): return px / 2 + (x - px / 2) * S_ + DX, px / 2 + (y - px / 2) * S_ + DY
    if abs(S_ - 1) > 1e-3 or DX or DY: print(f'{name}: aligned paint-over (scale {S_:.2f}, shift {DX},{DY} px)')
    yy2, xx2 = np.mgrid[0:px, 0:px].astype(np.float32); wx, wy = warp(xx2, yy2)
    pmask = pmask[np.clip(np.round(wy).astype(int), 0, px - 1), np.clip(np.round(wx).astype(int), 0, px - 1)]
    # head close-ups only paint the head, away from the outline, so they may be a little looser
    if iou < (0.72 if name.startswith('head') else 0.8):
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
    facing = np.clip(-(N @ f), 0, 1) ** 4   # the view that faces a texel squarely wins (less ghosting)
    edge = np.clip(erode_dist(vmask & pmask, 6) / 6, 0, 1)[iy, ix]
    w = vis * facing * edge
    # the front is every other view's design reference: where it sees a texel well, it alone paints it
    # (otherwise a side view's own idea of a belly tattoo or a logo gets blended in)
    if name == 'front':
        front_cover = vis * edge * np.clip((np.clip(-(N @ f), 0, 1) - 0.12) / 0.15, 0, 1)   # seen, and not edge-on
    elif not name.startswith('head'):
        w = w * (1 - front_cover)
    if name.startswith('head'):  # close-ups only paint the head (Gemini rearranges the chest in them)
        w = w * 3.0 * np.clip((P[:, 2] - HEAD_Z) / 0.04, 0, 1)
    # bilinear sample of the paint (in the aligned paint-over)
    x, y = warp(x, y)
    x0, y0 = np.clip(np.floor(x - 0.5).astype(int), 0, px - 2), np.clip(np.floor(y - 0.5).astype(int), 0, px - 2)
    fx, fy = np.clip(x - 0.5 - x0, 0, 1)[:, None], np.clip(y - 0.5 - y0, 0, 1)[:, None]
    col = (paint[y0, x0, :3] * (1 - fx) * (1 - fy) + paint[y0, x0 + 1, :3] * fx * (1 - fy)
           + paint[y0 + 1, x0, :3] * (1 - fx) * fy + paint[y0 + 1, x0 + 1, :3] * fx * fy)
    # blend with w^4: the best view for a texel all but wins, so painted text or logos that two
    # views put in slightly different places don't show up twice
    acc += col * (w ** 4)[:, None]; wsum += w; wsharp += w ** 4
print('views used:', ', '.join(used))

painted = acc / np.maximum(wsharp, 1e-12)[:, None]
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

img = bpy.data.images.new(NAME + '_Atlas', W, H, alpha=False)
img.pixels.foreach_set(out.ravel())
img.filepath_raw = os.path.join(WORK, 'atlas_paint.png'); img.file_format = 'PNG'; img.save()
img.pack()

# one material for the whole hero
mx = bpy.data.objects[NAME + '_Mesh']
mat = bpy.data.materials.new(NAME); mat.use_nodes = True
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
root = bpy.data.objects.new(NAME, None); bpy.context.scene.collection.objects.link(root)
arm.parent = root
for o in list(bpy.data.objects):
    if o.type in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, 'final.blend'))
bpy.ops.object.select_all(action='DESELECT')
for o in (root, arm, mx): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=False,
                          export_skins=True, export_morph=False, export_image_format='AUTO', export_yup=True)
print('PAINT_OK', OUT)
