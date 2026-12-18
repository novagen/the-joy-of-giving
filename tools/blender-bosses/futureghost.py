# GHOST OF CHRISTMAS YET TO COME, boss Beneath the Fucking Floor (track 6, Jingle Bells, Death Awaits):
# "Santa's dead but not yet gone" / "a beard of blood and eyes aglow" / "he still has his list".
# On Quaternius' CC0 Flying Ghost (rig + flying clips kept). Dead Santa as the reaper: a tattered black
# Santa hood with a long drooping point, glowing red eyes, a dripping beard of blood, bone hands,
# a noose of dead fairy lights, an R.I.P. SANTA tombstone pendant and the Naughty List unrolling to the floor.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bosslib import *
random.seed(66)
arm, meshes = load(os.path.join(HERE, 'vendor/Flying_Ghost.gltf'))
body = bpy.data.objects['Ghost']
M = {m.name: m for m in body.data.materials}
set_color(M['Ghost_Main'], 0x1a1620)
ew = M['Eye_White'].node_tree.nodes['Principled BSDF']
ew.inputs['Base Color'].default_value = hexc(0xff2010); ew.inputs['Emission Color'].default_value = hexc(0xff1808); ew.inputs['Emission Strength'].default_value = 4
# drop the bat ears (the hood goes there)
bm = bmesh.new(); bm.from_mesh(body.data)
ears = [f for f in bm.faces if all(v.co.z > 2.7 and abs(v.co.x) > 0.16 for v in f.verts)]
bmesh.ops.delete(bm, geom=ears, context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
bm.to_mesh(body.data); bm.free()
B = Body(body); skin = Skin(arm, body)
ROBE = mat('Robe', 0x121016, rough=0.95); TRIM = mat('Trim', 0x6a0a10, rough=0.9); BONE = mat('Bone', 0xd8d0b8, rough=0.6)
BLOOD = mat('Blood', 0x8a0010, rough=0.1); FUR = mat('DirtyFur', 0x9a9488, rough=1.0); STONE = mat('Stone', 0x707070, rough=0.9)
PAPER = mat('Paper', 0xe8dcb8, rough=0.9); INK = mat('Ink', 0x1a0a08, rough=0.6); WIRE = mat('Wire', 0x202a20, rough=0.6)
BULB = [mat('DeadR', 0x6a1010, rough=0.2), mat('DeadG', 0x105a20, rough=0.2), mat('DeadY', 0x7a6010, rough=0.2), mat('LiveR', 0xff2020, emit=0xff2020, strength=3)]
parts = [body]
face = lambda c: c.y < -0.3 and 1.3 < c.z < 2.38 and abs(c.x) < 0.44
face_out = lambda c: c.y < -0.18 and 1.2 < c.z < 2.52 and abs(c.x) < 0.56
# ---- hood over the head and body, open at the face; the point droops down the back
hood_ids = B.ids(mats=['Ghost_Main'], bones={'Head', 'Neck', 'Torso', 'Shoulder.L', 'Shoulder.R', 'Body1'}, test=lambda c: not face(c) and c.z > 1.05)
parts.append(B.shell('Hood', hood_ids, 0.1, ROBE))
rim = B.ids(mats=['Ghost_Main'], test=lambda c: face_out(c) and not face(c))
parts.append(B.shell('HoodRim', rim, 0.15, FUR))
top = max(c.z for c in B.pts(B.ids(bones={'Head', 'Neck'})))
tp = [V((0, 0.05, top - 0.15)), V((0, 0.15, top + 0.2)), V((0.05, 0.45, top + 0.38)), V((0.1, 0.85, top + 0.3)), V((0.14, 1.1, top - 0.05)), V((0.16, 1.18, top - 0.5))]
ht = [tube('HoodPoint', tp, [0.5, 0.42, 0.3, 0.18, 0.1, 0.05], ROBE, segs=12), sphere('Pompom', tp[-1] + V((0, 0, -0.1)), 0.13, FUR, segs=8, rings=6),
      torus('Moth', tp[2] + V((0.25, 0, 0)), (1, 0, 0), 0.06, 0.02, mat('Black', 0x000000), segs=8, rsegs=4)]
hm = merge('HoodTip', ht); skin.rigid(hm, 'Head'); parts.append(hm)
# ---- robe below, ending in tatters
robe_ids = B.ids(mats=['Ghost_Main'], bones={'Body1', 'Body2', 'Body3', 'Body4', 'Shoulder.L', 'Shoulder.R', 'Neck', 'Torso'}, test=lambda c: c.z <= 1.15 and not face(c))
parts.append(B.shell('Robe', robe_ids, 0.06, ROBE))
shreds = []
low = [c for c in B.pts(robe_ids)]
for k in range(26):
    c = random.choice(low); out = V((c.x, c.y - 0.1, 0)).normalized()
    shreds.append(tube('Shred', [c + out * 0.06, c + out * 0.12 + V((0, 0, -0.25)), c + out * 0.1 + V((random.uniform(-.05, .05), 0, -0.3 - random.random() * 0.12))], [0.07, 0.05, 0.005], ROBE, segs=4, squash=0.35))
sm = merge('Shreds', shreds); skin.follow(sm); parts.append(sm)
# ---- sleeves and bone hands
parts.append(B.shell('Sleeves', B.ids(bones={'UpperArm.L', 'UpperArm.R', 'LowerArm.L', 'LowerArm.R'}, mats=['Ghost_Main']), 0.06, ROBE))
parts.append(B.shell('Cuffs', B.ids(bones={'LowerArm.L', 'LowerArm.R'}, mats=['Ghost_Main'], test=lambda c: abs(c.x) > 1.85), 0.12, FUR))
hands = set()
for side in 'LR':
    for f in ('Index', 'Middle', 'Pinky', 'Thumb'):
        for k in (1, 2, 3): hands |= B.ids(bones={f'{f}{k}.{side}'})
for side in 'LR':
    for f in ('Index3', 'Middle3', 'Pinky3', 'Thumb3'):
        b = arm.data.bones[f'{f}.{side}']; d = (b.tail_local - b.head_local).normalized()
        c_ = cone('Claw', b.tail_local - d * 0.03, b.tail_local + d * 0.2, 0.04, BONE, segs=6); skin.rigid(c_, f'{f}.{side}'); parts.append(c_)
for p in body.data.polygons:
    if all(i in hands for i in p.vertices): p.material_index = list(body.data.materials).index(M['Ghost_Main'])
hand_m = len(body.data.materials); body.data.materials.append(BONE)
for p in body.data.polygons:
    if all(i in hands for i in p.vertices): p.material_index = hand_m
# ---- the beard of blood
mouth = [c for c in B.pts(B.ids(mats=['Eye_Black'])) if c.z < 1.8]
chin_z = min(c.z for c in B.pts(B.ids(mats=['Ghost_Main'], test=lambda c: c.y < -0.4 and abs(c.x) < 0.1 and c.z > 1.2)))
fy = lambda x, z: front_y(B, x, z, None, 0.08)
bd = []
for k in range(15):
    x = (k / 14 - 0.5) * 0.85; z0 = chin_z + 0.12 + abs(x) * 0.35; y0 = (fy(x, z0) or -0.55) - 0.03
    L = 0.45 + random.random() * 0.4 - abs(x) * 0.3
    pts = [V((x, y0, z0)), V((x * 1.05, y0 - 0.08, z0 - L * 0.4)), V((x * 1.08 + random.uniform(-.03, .03), y0 - 0.06, z0 - L * 0.8)), V((x * 1.1, y0 - 0.02, z0 - L))]
    bd.append(tube('Blood', pts, [0.07, 0.06, 0.04, 0.012], BLOOD, segs=6))
    if k % 3 == 0: bd.append(sphere('Drip', pts[-1] + V((0, 0, -0.09)), 0.035, BLOOD, segs=6, rings=4, scale=(1, 1, 1.5)))
bm_ = merge('BloodBeard', bd); skin.follow(bm_, only=lambda b: b in ('Head', 'Neck')); parts.append(bm_)
# ---- a noose of dead fairy lights and an R.I.P. SANTA tombstone pendant
nz = chin_z - 0.15; noose = []
ring_pts = []
for k in range(25):
    a = k / 24 * 2 * math.pi; x, y = math.sin(a) * 0.62, -math.cos(a) * 0.62
    yy = fy(x * 0.9, nz) if y < 0 else None
    ring_pts.append(V((x, (yy - 0.08) if yy and y < -0.3 else y, nz + 0.05 * math.cos(a))))
noose.append(tube('Cord', ring_pts, 0.018, WIRE, segs=4, cap=False))
for k in range(0, 24, 2):
    p = ring_pts[k]; noose.append(cone('Bulb', p, p + V((0, 0, -0.1)), 0.03, BULB[(k // 2) % 4] if k != 12 else BULB[3], segs=6))
pp = ring_pts[0] + V((0, -0.04, -0.4))
noose.append(tube('Chain', [ring_pts[0], pp + V((0, 0, 0.2))], 0.012, WIRE, segs=4))
noose.append(box('Stone', pp, (0.3, 0.06, 0.34), STONE, bevel=0.02))
noose.append(sphere('StoneTop', pp + V((0, 0, 0.16)), 0.15, STONE, segs=10, rings=6, scale=(1, 0.2, 0.6)))
noose.append(text('RIP', 'R.I.P.\nSANTA', pp + V((0, -0.035, 0.02)), 0.075, INK, depth=0.01))
nm = merge('Noose', noose); skin.follow(nm, only=lambda b: b in ('Head', 'Neck', 'Torso', 'Shoulder.L', 'Shoulder.R')); parts.append(nm)
# ---- the Naughty List, unrolling from the left hand to the floor
hl = (arm.data.bones['LowerArm.L'].tail_local + arm.data.bones['Middle1.L'].tail_local) / 2
ls = [tube('Roll', [hl + V((0, 0.0, 0.25)), hl + V((0, 0.0, -0.25))], 0.07, PAPER, segs=10),
      torus('RollEnd', hl + V((0, 0, 0.27)), (0, 0, 1), 0.06, 0.03, mat('Gold', 0xe8b030, rough=0.3, metal=1.0), segs=10, rsegs=4)]
sheet = []
for k in range(9):
    t = k / 8; sheet.append(hl + V((0.05 + 0.25 * math.sin(t * 2.5), -0.08 - 0.1 * t, -0.2 - 1.05 * t)))
ls.append(tube('Sheet', sheet, 0.21, PAPER, segs=4, squash=0.06, twist=0.0))
for k in range(1, 8, 2): ls.append(tube('Lines', [sheet[k], sheet[k + 1]], 0.12, INK, segs=4, squash=0.075))
ls.append(text('ListTxt', 'NAUGHTY', sheet[1] + V((0, -0.03, -0.05)), 0.09, BLOOD, depth=0.01))
lm = merge('List', ls); skin.rigid(lm, 'LowerArm.L'); parts.append(lm)
finish(arm, parts, 'boss_futureghost', ['Flying_Idle', 'Fast_Flying', 'Punch', 'Headbutt', 'HitReact', 'Death'])
print('TOP', rest_top(arm))
