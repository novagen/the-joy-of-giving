# Helpers for the non-human mobs (headless Blender 5.x), on top of tools/blender-bosses/bosslib.py:
# each mob keeps its Quaternius source rig, bone names and clips, gets reshaped and dressed with
# flat-coloured parts, and is saved as out/mob_<name>.blend and out/mob_<name>_raw.glb.
# Blender coords: Z up, the mob faces -Y, its left side is +X.
import os, sys
HERE_B = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE_B, '..', '..', 'blender-bosses'))
from bosslib import *  # noqa: F401,F403 (load, mat, tube, sphere, cone, box, torus, text, Body, Skin, merge, finish...)
import bosslib

VENDOR = os.environ.get('BEAST_VENDOR', os.path.join(HERE_B, 'vendor'))
OUT_B = os.environ.get('BEAST_OUT', os.path.join(HERE_B, 'out'))

# the clips each family in src/enemyTypes.js plays (plus Jump, which the stock blobs keep too)
CLIPS = {
    'blob': ['Idle', 'Walk', 'Bite_Front', 'HitRecieve', 'Death', 'Jump'],
    'big': ['Idle', 'Walk', 'Run', 'Punch', 'Weapon', 'HitReact', 'Death'],
    'deer': ['Idle', 'Walk', 'Gallop', 'Attack_Headbutt', 'Attack_Kick', 'Idle_HitReact1', 'Death'],
    'wolf': ['Idle', 'Walk', 'Gallop', 'Attack', 'Idle_HitReact1', 'Death'],
}


def variant(default='a'):
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return a[0] if a else default


class Mob:
    """a source model loaded in its rest pose: arm, body mesh, Body lookups, Skin binder, its materials,
    and the list of parts that finish() joins into one skinned mesh"""
    def __init__(self, src, body_name, seed=1, subdiv=0, reshape=None):
        random.seed(seed)
        self.arm, self.meshes = load(os.path.join(VENDOR, src))
        self.body = bpy.data.objects[body_name]
        assert self.body.matrix_world == Matrix(), 'body mesh is not in world space'
        if subdiv:  # the blobs are very low poly: smooth them so shells and scatter have faces to work with
            sd = self.body.modifiers.new('sub', 'SUBSURF'); sd.levels = subdiv
            self.body.modifiers.move(len(self.body.modifiers) - 1, 0)
            with bpy.context.temp_override(object=self.body, active_object=self.body, selected_editable_objects=[self.body]):
                bpy.ops.object.modifier_apply(modifier='sub')
        if reshape:  # reshape(co, vertex) moves body verts in the rest pose (weights stay)
            for v in self.body.data.vertices: reshape(v.co, v)
            self.body.data.update()
        self.B = Body(self.body); self.skin = Skin(self.arm, self.body)
        self.M = {m.name: m for m in self.body.data.materials}
        for o in self.meshes:
            for m in o.data.materials: self.M.setdefault(m.name, m)
        self.parts = [self.body] + [o for o in self.meshes if o is not self.body and o.parent_type != 'BONE']

    def reshape(self, fn):
        """fn(co, weights {bone: w}) moves body verts in the rest pose; lookups are rebuilt after"""
        names = [g.name for g in self.body.vertex_groups]
        for v in self.body.data.vertices: fn(v.co, {names[g.group]: g.weight for g in v.groups})
        self.body.data.update(); self.B = Body(self.body); self.skin = Skin(self.arm, self.body)
        if hasattr(self, '_bvh'): del self._bvh

    def drop(self, name):
        o = bpy.data.objects[name]; self.parts.remove(o); bpy.data.objects.remove(o)

    def color(self, name, hexcol, rough=None, emit=None, strength=2.0):
        p = self.M[name].node_tree.nodes['Principled BSDF']
        p.inputs['Base Color'].default_value = hexc(hexcol)
        if rough is not None: p.inputs['Roughness'].default_value = rough
        if emit is not None:
            p.inputs['Emission Color'].default_value = hexc(emit); p.inputs['Emission Strength'].default_value = strength

    def rigid(self, o, bone):
        self.skin.rigid(o, bone); self.parts.append(o); return o

    def follow(self, o, **kw):
        self.skin.follow(o, **kw); self.parts.append(o); return o

    def add(self, o):
        self.parts.append(o); return o

    def ray(self, x, z, side=-1, y0=None):
        """the body surface hit by a ray along Y at (x, z), from the front (side=-1) or the back (+1)"""
        from mathutils.bvhtree import BVHTree
        if not hasattr(self, '_bvh'):
            me = self.body.data; self._bvh = BVHTree.FromPolygons([v.co for v in me.vertices], [p.vertices for p in me.polygons])
        hit = self._bvh.ray_cast(V((x, side * 20 if y0 is None else y0, z)), V((0, -side, 0)))
        return (hit[0], hit[1]) if hit[0] else (None, None)

    def cast(self, origin, direction):
        self.ray(0, 0)  # builds the tree
        hit = self._bvh.ray_cast(V(origin), V(direction).normalized())
        return (hit[0], hit[1]) if hit[0] else (None, None)

    def loop(self, center, u, v, n=24, out=0.02, far=10):
        """points on the body surface round center in the plane spanned by u, v (for straps, twine, belts)"""
        pts = []
        for k in range(n):
            a = 2 * math.pi * k / n; d = V(u) * math.cos(a) + V(v) * math.sin(a)
            hp, hn = self.cast(V(center) + d * far, -d)
            if hp is not None: pts.append(hp + hn * out)
        return pts

    def shell(self, name, ids, offset, material, smooth=0):
        """like Body.shell, but welds the split vertices of flat-shaded sources first, so the pushed-out
        faces stay joined instead of falling apart into a checkerboard"""
        ids = set(ids); kd = self.B.kd
        bm = bmesh.new(); bm.from_mesh(self.body.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if not all(kd.find(v.co)[1] in ids for v in f.verts)], context='FACES')
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bm.normal_update()
        for v in bm.verts: v.co = v.co + v.normal * offset
        for _ in range(smooth): bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        o = new_obj(name, bm, material); o['shell'] = True
        for p in o.data.polygons: p.use_smooth = False
        bosslib.copy_groups(self.body, o)
        return self.add(o)

    def bbox(self, ids=None):
        return bbox_of(self.B.pts(ids) if ids is not None else [v.co for v in self.body.data.vertices])

    def done(self, name, family, decimate=0.6):
        finish(self.arm, self.parts, 'mob_' + name, CLIPS[family], out_dir=OUT_B, decimate=decimate)
        print('TOP', rest_top(self.arm))


# ---------------------------------------------------------------- Christmas leftovers, reused by several mobs
def santa_hat(name, base, r, up=V((0, 0, 1)), red=None, white=None, flop=V((0.6, 0.3, -0.2))):
    """a floppy Santa hat: base centre, brim radius r, axis up; flop bends the tip that way"""
    red = red or mat('HatRed', 0xc0141c, rough=0.8); white = white or mat('HatFur', 0xf4eee6, rough=1.0)
    up = V(up).normalized(); f = V(flop)
    pts = [base + up * (r * 2.4 * t) + f * (r * 2.0 * t * t) for t in (0, .25, .5, .75, 1)]
    parts = [tube(name, pts, [r * .95, r * .78, r * .55, r * .3, r * .08], red, segs=12),
             torus(name + 'Brim', base, up, r * 0.95, r * 0.28, white, segs=16, rsegs=6),
             sphere(name + 'Pom', pts[-1], r * 0.3, white, segs=8, rings=6)]
    return merge(name, parts)


def paper_crown(name, base, r, h, col=0xe8c020, up=V((0, 0, 1)), points=7):
    """a Christmas cracker paper crown (zig-zag band)"""
    bm = bmesh.new(); up = V(up).normalized(); x, y = bosslib._frame(up)
    n = points * 2; lo, hi = [], []
    for i in range(n):
        a = 2 * math.pi * i / n; d = x * math.cos(a) + y * math.sin(a)
        lo.append(bm.verts.new(base + d * r)); hi.append(bm.verts.new(base + d * r * 1.04 + up * (h if i % 2 == 0 else h * 0.45)))
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.012)
    o = new_obj(name, bm, mat('Crown%06x' % col, col, rough=0.7)); o['keep'] = True; return o


def scatter(ids, n, make, B, rng=random, normal_max=None, normal_min=None):
    """make(point, normal, i) for n random spots on the faces of ids; returns the made objects"""
    out = []
    for i, (p, nrm) in enumerate(B.surface(ids, n, rng)):
        if normal_min is not None and nrm.z < normal_min: continue
        if normal_max is not None and nrm.z > normal_max: continue
        o = make(p, nrm, i)
        if o: out.append(o)
    return out


def disc(name, c, nrm, r, material, segs=10, thick=0.02):
    return cone(name, c - V(nrm) * thick / 2, c + V(nrm) * thick / 2, r, material, segs=segs, r2=r)


def limb_ring(m, bone, t, material, far=0.6, n=20, r=0.03, wave=0.0, out=0.02, name='Ring'):
    """a ring of piping/strap round a limb at fraction t along a bone (zig-zag icing if wave)"""
    h, tl = bosslib.bone(m.arm, bone); ax = (tl - h).normalized(); c = h.lerp(tl, t)
    u, v = bosslib._frame(ax)
    pts = m.loop(c, u, v, n=n, out=out, far=far)
    if wave: pts = [p + ax * (wave if i % 2 else -wave) for i, p in enumerate(pts)]
    return tube(name, pts + pts[:1], r, material, segs=5, cap=False) if len(pts) > 4 else None


def icing_line(m, pts2d, material, r=0.025, side=-1, out=0.015, name='Icing'):
    """piping along (x, z) points on the front (side=-1) or back of the body"""
    pts = []
    for x, z in pts2d:
        hp, hn = m.ray(x, z, side)
        if hp is not None: pts.append(hp + hn * out)
    return tube(name, pts, r, material, segs=5) if len(pts) > 1 else None
