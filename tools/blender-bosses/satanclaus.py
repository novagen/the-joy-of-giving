# SATAN CLAUS, boss of the Crypt of St. Headbang's (track 9, Sleigh Bells of Slaughter).
# On Quaternius' CC0 Big Demon (rig + Idle/Walk/Run/Punch/Weapon/HitReact/Death kept).
# Fat red-velvet Santa coat hanging open over a "666" belly, burning beard, horns through the hat,
# cyborg eye "from the year 666", a candy-cane scythe, and a sack of organs on his back.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bosslib import *
random.seed(9)
arm, meshes = load(os.path.join(HERE, 'vendor/Big_Demon.gltf'))
body = bpy.data.objects['Demon']; bpy.data.objects.remove(bpy.data.objects['Trident'])
skin = Skin(arm, body)
M = {m.name: m for m in body.data.materials}
set_color(M['Demon_Main'], 0x4a0a10)          # scorched devil skin, darker than the suit
set_color(M['Black'], 0x1a1012)
SUIT, FUR = mat('Suit', 0xd8141c, rough=0.85), mat('Fur', 0xf4efe6, rough=1.0)
BOOT, GOLD = mat('Boot', 0x101010, rough=0.25), mat('Gold', 0xffc030, rough=0.3, metal=1.0)
STEEL, LENS = mat('Steel', 0x9aa0a8, rough=0.3, metal=1.0), mat('Lens', 0xff1a10, emit=0xff2010, strength=8)
FIRE, FIRE2 = mat('Fire', 0xff6a00, emit=0xff5000, strength=6), mat('FireCore', 0xffe060, emit=0xffd040, strength=8)
BEARD, SACK = mat('Beard', 0xe8e2d8, rough=1.0), mat('Sack', 0x7a5a32, rough=1.0)
INK, GUTS = mat('Ink', 0x14080a, rough=0.5), mat('Guts', 0xc04050, rough=0.3)
CANE_W = mat('CaneWhite', 0xfaf6f0, rough=0.3)
FLESH = mat('Flesh', 0xe0a890, rough=0.6)
dom = dominant(body)
mi = {m.name: i for i, m in enumerate(body.data.materials)}

# ---- 1. reshape: drop the halo, give him a huge hanging gut
bm = bmesh.new(); bm.from_mesh(body.data)
halo = [f for f in bm.faces if f.material_index == mi['Black'] and all(v.co.z > 2.86 and abs(v.co.x) < 0.75 for v in f.verts)]
bmesh.ops.delete(bm, geom=halo, context='FACES')
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
g = lambda x, s: math.exp(-(x / s) ** 2)
for v in bm.verts:
    c = v.co
    if c.z < 1.75 and abs(c.x) < 0.7 and c.y < 0.35:
        k = g(c.z - 1.12, 0.32) * g(c.x, 0.55)
        c.y -= 0.32 * k * (1 - (c.y + 0.7) / 1.1 * 0.3)
        c.x *= 1 + 0.18 * k
        c.z -= 0.08 * k * max(0, -c.y)  # it sags
bm.to_mesh(body.data); bm.free(); body.data.update()
skin = Skin(arm, body); dom = dominant(body)
vdom = {v.index: d for v, d in zip(body.data.vertices, dom)}
skinmat = lambda co: True

def region(bones, test=lambda c: True):
    ids = set(i for i, d in vdom.items() if d in bones and test(body.data.vertices[i].co))
    return lambda co: _lookup(co) in ids
_kd = KDTree(len(body.data.vertices))
for v in body.data.vertices: _kd.insert(v.co, v.index)
_kd.balance()
def _lookup(co): return _kd.find(co)[1]

parts = [body]
TORSO = {'Body', 'Hips', 'Abdomen', 'Torso', 'Shoulder.L', 'Shoulder.R', 'UpperArm.L', 'UpperArm.R', 'LowerArm.L', 'LowerArm.R'}
belly = lambda c: c.y < -0.25 and 0.78 < c.z < 1.5 and abs(c.x) < 0.42 + 0.1 * (1.5 - c.z)
notmain = set(i for p in body.data.polygons if p.material_index != mi['Demon_Main'] for i in p.vertices)
coat_ids = set(i for i, d in vdom.items() if d in TORSO and i not in notmain and not belly(body.data.vertices[i].co) and body.data.vertices[i].co.z > 0.8 and abs(body.data.vertices[i].co.x) < 1.62)
parts.append(shell('Coat', body, lambda co: _lookup(co) in coat_ids, 0.035, SUIT))
pants_ids = set(i for i, d in vdom.items() if d in ('UpperLeg.L', 'UpperLeg.R', 'Hips', 'Body') and i not in notmain and body.data.vertices[i].co.z < 1.0 and not belly(body.data.vertices[i].co))
parts.append(shell('Pants', body, lambda co: _lookup(co) in pants_ids, 0.03, SUIT))
boot_ids = set(i for i, d in vdom.items() if d in ('LowerLeg.L', 'LowerLeg.R', 'Foot.L', 'Foot.R'))
parts.append(shell('Boots', body, lambda co: _lookup(co) in boot_ids, 0.035, BOOT))
# fur trims: bands of the coat pushed further out
def band(name, ids, test, off, m):
    s = set(i for i in ids if test(body.data.vertices[i].co))
    return shell(name, body, lambda co: _lookup(co) in s, off, m)
parts.append(band('Hem', coat_ids, lambda c: c.z < 0.97, 0.09, FUR))
parts.append(band('Cuffs', coat_ids, lambda c: abs(c.x) > 1.45, 0.09, FUR))
parts.append(band('BootFur', boot_ids, lambda c: c.z > 0.42, 0.075, FUR))
parts.append(band('Placket', coat_ids, lambda c: c.y < -0.1 and (abs(c.x) < 0.62 and c.z < 1.62) and any(
    belly(V((c.x + dx, c.y + dy, c.z + dz))) for dx in (-0.09, 0, 0.09) for dy in (-0.09, 0.09) for dz in (-0.09, 0, 0.09)), 0.07, FUR))
# belt under the gut, with a gold 666 buckle
parts.append(band('Belt', pants_ids, lambda c: 0.88 < c.z < 0.99, 0.055, BOOT))
by = min(body.data.vertices[i].co.y for i in pants_ids if 0.88 < body.data.vertices[i].co.z < 0.99 and abs(body.data.vertices[i].co.x) < 0.1)
parts.append(box('Buckle', (0, by - 0.08, 0.935), (0.26, 0.04, 0.17), GOLD, bevel=0.01))
parts.append(text('BuckleTxt', '666', (0, by - 0.105, 0.935), 0.13, INK, depth=0.012))
# belly tattoo, navel
fy = min(v.co.y for v in body.data.vertices if abs(v.co.x) < 0.05 and 1.05 < v.co.z < 1.2)
parts.append(text('BellyTat', '666', (0, fy + 0.0, 1.22), 0.3, mat('Tat', 0x101018, rough=0.6), depth=0.04, bend=(None, 0.5)))
parts.append(sphere('Navel', (0, fy + 0.02, 1.08), 0.045, INK, segs=8, rings=6, scale=(1, 0.5, 1.3)))
for s in (1, -1):  # nipple rings
    parts.append(torus('Ring', (s * 0.26, fy + 0.12, 1.5), (0, 1, 0), 0.05, 0.012, GOLD, segs=10, rsegs=4))

# ---- 2. head: find the landmarks
head = [v.co for v, d in zip(body.data.vertices, dom) if d == 'Head']
eyes = [body.data.vertices[i].co for p in body.data.polygons if body.data.materials[p.material_index].name == 'Eye_Black' for i in p.vertices]
eyeR = sum((e for e in eyes if e.x < 0), V()) / max(1, sum(1 for e in eyes if e.x < 0))
top = max(c.z for c in head if abs(c.x) < 0.15 and body.data.vertices[0] is not None)
skin_head = [v.co for p in body.data.polygons if p.material_index == mi['Demon_Main'] for v in [body.data.vertices[i] for i in p.vertices] if vdom[v.index] == 'Head']
top = max(c.z for c in skin_head if abs(c.x) < 0.2)
front = min(c.y for c in skin_head if abs(c.x) < 0.1 and 1.75 < c.z < 2.0)
print('LANDMARKS top', top, 'front', front, 'eyeR', eyeR)
hp = []
# Santa hat jammed between the horns, flopping back
hb = V((0, 0.05, top - 0.12))
parts.append(torus('HatBrim', hb, (0, -0.25, 1), 0.36, 0.1, FUR, segs=18, rsegs=7, scale=(1, 0.95, 1)))
path = [hb + V((0, 0, 0.02)), hb + V((0, 0.04, 0.32)), hb + V((0.02, 0.16, 0.58)), hb + V((0.06, 0.38, 0.7)), hb + V((0.1, 0.6, 0.6)), hb + V((0.12, 0.72, 0.42))]
parts.append(tube('Hat', path, [0.36, 0.3, 0.22, 0.15, 0.09, 0.05], SUIT, segs=12))
parts.append(sphere('Pompom', path[-1] + V((0, 0.02, -0.06)), 0.12, FUR, segs=10, rings=7))
# cyborg eye (right eye): steel plate, bolts and a glowing red lens
parts.append(sphere('EyePlate', eyeR + V((0, -0.02, 0)), 0.2, STEEL, segs=12, rings=8, scale=(1.15, 0.45, 1)))
parts.append(sphere('Lens', eyeR + V((0, -0.1, 0)), 0.1, LENS, segs=10, rings=7))
for a in range(5):
    t = a / 5 * 2 * math.pi
    parts.append(sphere('Bolt', eyeR + V((math.cos(t) * 0.19, -0.07, math.sin(t) * 0.16)), 0.025, STEEL, segs=6, rings=4))
parts.append(tube('Wire', [eyeR + V((-0.18, 0, 0)), eyeR + V((-0.38, 0.1, -0.1)), eyeR + V((-0.5, 0.25, -0.05))], 0.018, INK, segs=5))

# ---- 3. the beard, on fire
chin = V((0, front + 0.12, 1.86))
beard_parts = []
for i in range(18):
    a = (i / 17 - 0.5) * 2.4  # spread across the jaw
    r0 = V((math.sin(a) * 0.42, front + 0.12 + (1 - math.cos(a)) * 0.35, 1.9 - abs(math.sin(a)) * 0.08))
    L = 0.32 + random.random() * 0.18 - abs(a) * 0.06
    pts = []
    for k in range(6):
        t = k / 5
        pts.append(r0 + V((math.sin(a) * 0.12 * t + random.uniform(-0.02, 0.02), -0.12 * math.sin(t * 2.6) - 0.04 * t, -L * t)))
    beard_parts.append(tube('Lock', pts, [0.1, 0.11, 0.1, 0.08, 0.05, 0.02], BEARD, segs=6))
    tip = pts[-1]
    # flames lick up from the singed tips
    for j in range(2 if i % 2 else 1):
        h0 = tip + V((random.uniform(-.04, .04), -0.08 - 0.05 * j, 0.0))
        fl = [h0, h0 + V((random.uniform(-.06, .06), -0.06, 0.14)), h0 + V((random.uniform(-.1, .1), -0.09, 0.3 + random.random() * 0.12))]
        beard_parts.append(tube('Flame', fl, [0.075, 0.06, 0.0], FIRE if j == 0 else FIRE2, segs=6))
for s in (1, -1):  # handlebar moustache
    beard_parts.append(tube('Stache', [V((0, front - 0.02, 1.98)), V((s * 0.22, front + 0.0, 1.95)), V((s * 0.4, front + 0.08, 2.02)), V((s * 0.48, front + 0.12, 2.14))],
                            [0.07, 0.07, 0.05, 0.02], BEARD, segs=6))
for o in beard_parts: skin.rigid(o, 'Head')
parts += beard_parts

# ---- 4. the candy-cane scythe (in the trident's place, left hand)
hand = V((1.88, 0.17, 1.76)); shaft = []
y0, y1, n = 1.25, -1.05, 12
for k in range(n):
    a, b = y0 + (y1 - y0) * k / n, y0 + (y1 - y0) * (k + 1) / n
    o = tube('Shaft', [V((hand.x, a, hand.z)), V((hand.x, b, hand.z))], 0.06, CANE_W if k % 2 else SUIT, segs=8)
    shaft.append(o)
blade = []
for k in range(9):
    t = k / 8
    blade.append(V((hand.x, y1 - 0.02 - 0.75 * math.sin(t * 2.2) , hand.z + 0.05 - 1.3 * t + 0.3 * t * t)))
bl = tube('Blade', blade, [0.09, 0.16, 0.18, 0.17, 0.15, 0.12, 0.09, 0.05, 0.01], STEEL, segs=4, squash=0.16)
shaft += [bl, sphere('Pommel', (hand.x, y0 + 0.04, hand.z), 0.08, GOLD, segs=8, rings=6),
          sphere('Skull', (hand.x, y1 - 0.02, hand.z + 0.04), 0.11, FUR, segs=8, rings=6, scale=(0.9, 1, 1.1))]
for o in shaft: skin.rigid(o, 'Middle1.L')
parts += shaft

# ---- 5. the sack on his back, organs falling out
sk = [sphere('Sack', (0.05, 0.95, 1.32), 0.42, SACK, segs=14, rings=10, scale=(1.05, 0.8, 1.15)),
      torus('Tie', (0.05, 0.98, 1.78), (0, 0, 1), 0.13, 0.04, INK, segs=10, rsegs=5),
      tube('Neck', [V((0.05, 0.98, 1.7)), V((0.05, 1.0, 1.84)), V((0.1, 1.05, 1.95))], [0.14, 0.11, 0.18], SACK, segs=10),
      tube('Guts', [V((0.25, 1.15, 1.6)), V((0.4, 1.25, 1.5)), V((0.48, 1.22, 1.3)), V((0.42, 1.12, 1.12)), V((0.5, 1.0, 1.0))], 0.05, GUTS, segs=7),
      tube('Arm', [V((-0.2, 1.1, 1.85)), V((-0.32, 1.18, 2.08)), V((-0.38, 1.2, 2.3))], [0.06, 0.055, 0.05], FLESH, segs=7),
      sphere('Hand', (-0.4, 1.21, 2.36), 0.07, FLESH, segs=8, rings=6, scale=(1, 0.6, 1.2)),
      text('SackTxt', 'NAUGHTY\nLIST', (0.05, 1.27, 1.32), 0.14, INK, normal=V((0, 1, 0)), depth=0.02)]
for o in sk: skin.rigid(o, 'Torso')
parts += sk
# shells and trims follow the body weights already; text/rings/buckle follow nearest body
for o in parts[1:]:
    if not o.vertex_groups: skin.follow(o)
finish(arm, parts, 'boss_satanclaus', ['Idle', 'Walk', 'Run', 'Punch', 'Weapon', 'HitReact', 'Death'])
