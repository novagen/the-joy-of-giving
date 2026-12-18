# KRAMPUS, the final boss (summoned on the town square with all eight trophies).
# On Quaternius' CC0 Big Yeti (same rig and clips as the demon). Shaggy black goat-demon with giant
# curled horns, a metre of tongue, glowing eyes, hooves, black claws, a collar of sleigh bells, a chain
# bandolier, Santa's bloody hat and scalped beard as trophies, a birch switch, and a basket of kid.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bosslib import *
random.seed(13)
arm, meshes = load(os.path.join(HERE, 'vendor/Big_Yeti.gltf'))
body = bpy.data.objects['Yeti']; B = Body(body); skin = Skin(arm, body)
M = {m.name: m for m in body.data.materials}
set_color(M['Yeti_Main'], 0x1e130d); set_color(M['Yeti_Secondary'], 0x5a2622)
set_color(M['Yeti_Teeth'], 0xd8c47a); set_color(M['Tongue'], 0xb0102a)
ew = M['Eye_White'].node_tree.nodes['Principled BSDF']
ew.inputs['Base Color'].default_value = hexc(0xffc020); ew.inputs['Emission Color'].default_value = hexc(0xffa010); ew.inputs['Emission Strength'].default_value = 3
FUR = mat('KFur', 0x26170f, rough=1.0); HORN = mat('Horn', 0x2a2018, rough=0.45); HORN2 = mat('HornTip', 0xc8b890, rough=0.4)
TONGUE = mat('KTongue', 0xc0142e, rough=0.2); HOOF = mat('Hoof', 0x0c0a0a, rough=0.25); CLAW = mat('Claw', 0x141010, rough=0.3)
GOLD = mat('Gold', 0xe8b030, rough=0.3, metal=1.0); LEATHER = mat('Leather', 0x2a1a12, rough=0.5); IRON = mat('Iron', 0x5a5a60, rough=0.35, metal=1.0)
BIRCH = mat('Birch', 0x6a4a2a, rough=0.9); RIBBON = mat('Ribbon', 0xc0101a, rough=0.4); WICKER = mat('Wicker', 0x8a6030, rough=0.9)
SUIT = mat('Suit', 0xb81018, rough=0.85); WHITE = mat('Fur', 0xf2ece2, rough=1.0); BLOOD = mat('Blood', 0x5a0006, rough=0.15)
STOCK = mat('Stocking', 0xf6f0f0, rough=0.7); SHOE = mat('Shoe', 0x141414, rough=0.4); SKIN = mat('Kid', 0xf0c0a0, rough=0.6)
parts = [body]
head_ids = B.ids(bones={'Head'}); head = B.pts(head_ids)
top = max(c.z for c in head); front = min(c.y for c in head)
print('LANDMARKS top', top, 'front', front)

# ---- horns: two big ridged spirals, up, back, down and forward again
for s in (1, -1):
    base = V((s * 0.34, -0.02, 2.62)); pts = []; rad = []
    for k in range(26):
        t = k / 25; a = t * 1.75 * math.pi; R = 0.5 * (1 - 0.55 * t)
        pts.append(base + V((s * (0.05 + 0.55 * t + 0.25 * math.sin(t * math.pi)), R * (1 - math.cos(a)) - 0.05 * t, R * math.sin(a))))
        rad.append((0.17 * (1 - t) ** 0.8 + 0.012) * (1 + 0.1 * math.sin(t * 60)))
    h = tube('Horn', pts[:-4], rad[:-4], HORN, segs=9); skin.rigid(h, 'Head'); parts.append(h)
    h2 = tube('HornTip', pts[-5:], rad[-5:], HORN2, segs=9); skin.rigid(h2, 'Head'); parts.append(h2)
# ---- the tongue, all of it
tp = [V((0, front + 0.12, 1.92)), V((0, front - 0.05, 1.86)), V((0.04, front - 0.16, 1.7)), V((-0.03, front - 0.2, 1.5)), V((0.05, front - 0.17, 1.3)), V((0.0, front - 0.12, 1.12)), V((0.03, front - 0.15, 1.02))]
t_ = tube('Tongue', tp, [0.11, 0.11, 0.1, 0.09, 0.07, 0.04, 0.01], TONGUE, segs=8, squash=0.45); skin.rigid(t_, 'Head'); parts.append(t_)
for k in range(2):  # drool
    p = tp[2 + k % 4] + V((random.uniform(-.06, .06), -0.03, -0.05))
    d = sphere('Drool', p, 0.03, mat('Drool', 0xd0e0d0, rough=0.05), segs=6, rings=4, scale=(1, 1, 2.2)); skin.rigid(d, 'Head'); parts.append(d)
# ---- angry brows over the sleepy yeti eyes
for s_ in (1, -1):
    pts = []
    for k in range(5):
        t = k / 4; x = s_ * (0.06 + 0.42 * t); z = 2.36 + 0.16 * t
        pts.append(V((x, front_y(B, x, z, head_ids, 0.08) - 0.04, z)))
    br = tube('Brow', pts, [0.06, 0.075, 0.075, 0.065, 0.04], FUR, segs=6); skin.rigid(br, 'Head'); parts.append(br)
# ---- shaggy fur: tufts all over the fur, hanging down
fur_ids = B.ids(mats=['Yeti_Main'], notmats=['Eye_White', 'Eye_Black', 'Yeti_Teeth', 'Tongue'])
tufts = []
for p, n in B.surface(fur_ids, 420):
    d = (n * 0.8 + V((0, 0, -0.75))).normalized(); L = random.uniform(0.14, 0.3); r = random.uniform(0.045, 0.075)
    tufts.append(cone('Tuft', p - n * 0.02, p + d * L, r, FUR, segs=5))
tf = merge('Tufts', tufts); skin.follow(tf); parts.append(tf)
# ---- hooves and claws
parts.append(B.shell('Hooves', B.ids(bones={'Foot.L', 'Foot.R', 'LowerLeg.L', 'LowerLeg.R'}, test=lambda c: c.z < 0.2), 0.04, HOOF))
for s in (1, -1):
    fx = s * 0.36; parts.append(box('Cleft', (fx, -0.2, 0.07), (0.025, 0.2, 0.15), mat('Cleft', 0x000000), bevel=0.005))
for side in ('L', 'R'):
    for f in ('Index3', 'Middle3', 'Pinky3', 'Thumb2'):
        b = arm.data.bones[f'{f}.{side}']; h0, t0 = b.head_local, b.tail_local; d = (t0 - h0).normalized()
        c = cone('Claw', t0 - d * 0.04, t0 + d * 0.16 + V((0, 0, -0.04)), 0.045, CLAW, segs=6); skin.rigid(c, f'{f}.{side}'); parts.append(c)
# ---- collar of sleigh bells
neck_z = 1.8
ring = torus('Collar', (0, 0.18, neck_z), (0, 0.1, 1), 0.6, 0.05, LEATHER, segs=24, rsegs=5, scale=(1, 0.8, 1)); skin.follow(ring); parts.append(ring)
bells = []
for k in range(11):
    a = math.pi * (0.1 + 0.8 * k / 10)  # the front half
    p = V((math.cos(a) * 0.6, 0.18 - math.sin(a) * 0.48 - 0.04, neck_z - 0.1))
    bells.append(sphere('Bell', p, 0.085, GOLD, segs=8, rings=6))
    bells.append(box('Slit', p + V((0, -0.08, -0.02)), (0.09, 0.02, 0.02), mat('Cleft', 0x000000)))
bl = merge('Bells', bells); skin.follow(bl); parts.append(bl)
# ---- chain bandolier from the left shoulder to the right hip, laid on the skin
links = []
a0, a1 = V((0.5, -0.2, 1.75)), V((-0.45, -0.3, 0.95))
for k in range(17):
    t = k / 16; p = a0.lerp(a1, t)
    co, i, dist = B.kd.find(p + V((0, -0.5, 0)))
    best = min((B.co(j) for j in range(len(body.data.vertices)) if abs(B.co(j).z - p.z) < 0.06 and abs(B.co(j).x - p.x) < 0.06), key=lambda c: c.y, default=co)
    q = V((p.x, best.y - 0.07, p.z))
    axis = (a1 - a0).normalized(); side = V((0, 1, 0)) if k % 2 else axis.cross(V((0, 1, 0)))
    links.append(torus('Link', q, side, 0.055, 0.016, IRON, segs=10, rsegs=4, scale=(1.5, 1, 1)))
ch = merge('Chain', links); skin.follow(ch); parts.append(ch)
# ---- belt with Santa's scalped beard hanging off it as a trophy
belt = B.shell('Belt', B.ids(bones={'Hips', 'Body', 'UpperLeg.L', 'UpperLeg.R', 'Abdomen'}, test=lambda c: 0.98 < c.z < 1.1), 0.05, LEATHER); parts.append(belt)
by = min(c.y for c in B.pts(B.ids(test=lambda c: 0.98 < c.z < 1.1 and abs(c.x) < 0.1)))
locks = []
for k in range(11):
    x = 0.22 + 0.025 * k - 0.12; a = (k / 10 - 0.5)
    pts = [V((x + 0.2, by - 0.02, 1.02)), V((x + 0.22 + a * 0.08, by - 0.08, 0.85)), V((x + 0.22 + a * 0.15, by - 0.06, 0.62 - abs(a) * 0.1))]
    locks.append(tube('Scalp', pts, [0.06, 0.06, 0.015], WHITE, segs=5))
locks.append(sphere('ScalpBlood', (0.4, by - 0.03, 1.03), 0.1, BLOOD, segs=8, rings=5, scale=(1.4, 0.5, 0.6)))
locks.append(box('Buckle', (0, by - 0.06, 1.04), (0.22, 0.04, 0.16), IRON, bevel=0.015))
sc_ = merge('Scalp', locks); skin.follow(sc_); parts.append(sc_)
# ---- Santa's hat, much too small, blood dripping, jammed between the horns
hb = V((0.06, 0.0, top - 0.05))
hat = [torus('HatBrim', hb, (0.3, -0.1, 1), 0.2, 0.06, WHITE, segs=14, rsegs=5),
       tube('Hat', [hb, hb + V((0.08, 0.02, 0.22)), hb + V((0.2, 0.1, 0.34)), hb + V((0.34, 0.2, 0.3))], [0.2, 0.15, 0.08, 0.03], SUIT, segs=10),
       sphere('Pompom', hb + V((0.36, 0.22, 0.26)), 0.07, WHITE, segs=8, rings=6)]
for k in range(4):
    a = random.uniform(-1.2, 1.2); p = hb + V((math.sin(a) * 0.2, -math.cos(a) * 0.2 * 0.9, -0.05))
    hat.append(tube('Drip', [p, p + V((0, -0.01, -0.12 - random.random() * 0.12))], [0.025, 0.012], BLOOD, segs=5))
hm = merge('Hat', hat); skin.rigid(hm, 'Head'); parts.append(hm)
# ---- birch switch in the weapon hand (left, where the yeti's punch lands)
hand = V((1.9, 0.15, 1.86)); sticks = []
for k in range(11):
    a = 2 * math.pi * k / 11; r = 0.05
    p0 = hand + V((math.cos(a) * r, 0.55, math.sin(a) * r)); p2 = hand + V((math.cos(a) * (r + 0.25), -1.45, math.sin(a) * (r + 0.2) + 0.05))
    sticks.append(tube('Stick', [p0, (p0 + p2) / 2 + V((0, 0, random.uniform(-.03, .03))), p2], [0.022, 0.018, 0.008], BIRCH, segs=5))
sticks.append(torus('Ribbon', hand + V((0, 0.12, 0)), (0, 1, 0), 0.1, 0.035, RIBBON, segs=12, rsegs=5))
sticks.append(torus('Ribbon2', hand + V((0, -0.4, 0)), (0, 1, 0), 0.11, 0.03, RIBBON, segs=12, rsegs=5))
sw = merge('Switch', sticks); skin.rigid(sw, 'Middle1.L'); parts.append(sw)
# ---- the basket on his back, a naughty kid's legs kicking out of it
bk = [tube('Basket', [V((0, 0.95, 1.05)), V((0, 1.0, 1.75))], [0.4, 0.46], WICKER, segs=14),
      torus('Rim', (0, 1.0, 1.75), (0, 0.07, 1), 0.46, 0.05, BIRCH, segs=16, rsegs=5)]
for z in (1.2, 1.45):
    bk.append(torus('Band', (0, 0.96 + (z - 1.05) * 0.07, z), (0, 0.07, 1), 0.41 + (z - 1.05) * 0.09, 0.03, BIRCH, segs=16, rsegs=4))
bk.append(text('BasketTxt', 'NAUGHTY', (0, 1.43, 1.38), 0.16, mat('Ink', 0x14080a), normal=V((0, 1, 0)), depth=0.02))
for s in (1, -1):
    p0 = V((s * 0.13, 1.0, 1.6))
    leg = [p0 + V((s * 0.05 * k, 0.04 * k, 0.16 * k)) for k in range(7)]
    for k in range(6): bk.append(tube('Leg', [leg[k], leg[k + 1]], 0.055, STOCK if k % 2 == 0 else RIBBON, segs=7, cap=False))
    bk.append(sphere('Shoe', leg[-1] + V((0, -0.05, 0.04)), 0.08, SHOE, segs=8, rings=6, scale=(0.8, 1.5, 0.7)))
bs = merge('Basket', bk); skin.rigid(bs, 'Torso'); parts.append(bs)
finish(arm, parts, 'boss_krampus', ['Idle', 'Walk', 'Run', 'Punch', 'Weapon', 'HitReact', 'Death'])
print('TOP', rest_top(arm))
