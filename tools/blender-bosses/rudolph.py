# RUDOLPH, THE RED-NOSED BASTARD, boss of the Deep Freeze (track 8 Hoarfrost; his nose is nuclear waste
# in track 9 and glows with forbidden desire in track 5). On Quaternius' CC0 Stag (rig + deer clips kept).
# Mangy, scarred, a radioactive nose dripping glowing goo, red eyes, fangs, two machine guns on a harness
# with sleigh bells, fairy lights and a red thong strung in his antlers, icicles, a rump tattoo.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bosslib import *
random.seed(21)
arm, meshes = load(os.path.join(HERE, 'vendor/Stag.gltf'))
body = bpy.data.objects['Stag']; horns = bpy.data.objects['Stag_Horns']
B = Body(body); skin = Skin(arm, body)
M = {m.name: m for m in body.data.materials}
set_color(M['Material'], 0x5a3018); set_color(M['Material.003'], 0xb8a890); set_color(M['Material.010'], 0x2a1408)
eye = M['Material.011'].node_tree.nodes['Principled BSDF']
eye.inputs['Base Color'].default_value = hexc(0xff1008); eye.inputs['Emission Color'].default_value = hexc(0xff1008); eye.inputs['Emission Strength'].default_value = 2.5
for p in body.data.polygons: p.use_smooth = False   # keep the low-poly facets
NOSE = mat('Nose', 0xff1408, rough=0.15, emit=0xff1008, strength=3); GOO = mat('Goo', 0x60ff20, rough=0.05, emit=0x40ff10, strength=2.5)
FANG = mat('Fang', 0xf0ead0, rough=0.3); BLOOD = mat('Blood', 0x6a0008, rough=0.15)
LEATHER = mat('Leather', 0x24160e, rough=0.5); GOLD = mat('Gold', 0xe8b030, rough=0.3, metal=1.0)
GUN = mat('Gun', 0x2a2c30, rough=0.35, metal=0.9); BRASS = mat('Brass', 0xd0a040, rough=0.3, metal=1.0)
ICE = mat('Ice', 0xc8ecff, rough=0.05); THONG = mat('Thong', 0xe0105a, rough=0.4); INK = mat('Ink', 0x120a08, rough=0.6)
LIGHTS = [mat('LightR', 0xff2020, emit=0xff2020, strength=3), mat('LightG', 0x20ff40, emit=0x20ff40, strength=3),
          mat('LightY', 0xffd020, emit=0xffd020, strength=3), mat('LightB', 0x3060ff, emit=0x3060ff, strength=3)]
parts = [body]
head_ids = B.ids(bones={'Head'}); head = B.pts(head_ids)
tipy = min(c.y for c in head); tip = min(head, key=lambda c: c.y)
print('LANDMARKS muzzle', tip)
# ---- the nose: a radioactive bulb, dripping
n0 = V((0, tipy + 0.06, tip.z + 0.04))
no = [sphere('Nose', n0, 0.24, NOSE, segs=14, rings=10, scale=(1, 0.9, 0.85))]
for k in range(4):
    p = n0 + V((random.uniform(-.12, .12), -0.05, -0.15))
    no.append(tube('Goo', [p, p + V((0, -0.02, -0.15 - random.random() * 0.25))], [0.04, 0.02], GOO, segs=6))
    no.append(sphere('GooDrop', p + V((0, -0.02, -0.2 - random.random() * 0.2)), 0.035, GOO, segs=6, rings=4, scale=(1, 1, 1.4)))
# radiation trefoil on the bulb
for k in range(3):
    a = k * 2 * math.pi / 3 + math.pi / 2
    no.append(box('Tref', n0 + V((math.cos(a) * 0.09, -0.215, math.sin(a) * 0.09)), (0.09, 0.02, 0.07), INK, rot=Quaternion((0, 1, 0), -a)))
no.append(sphere('TrefC', n0 + V((0, -0.22, 0)), 0.03, INK, segs=6, rings=4, scale=(1, 0.4, 1)))
# fangs and a bloody muzzle
for s in (1, -1):
    for k in range(2):
        b = V((s * (0.09 + 0.08 * k), tipy + 0.28 + 0.1 * k, tip.z - 0.2))
        no.append(cone('Fang', b, b + V((0, -0.02, -0.22 + 0.06 * k)), 0.035, FANG, segs=6))
for k in range(5):
    p = V((random.uniform(-.25, .25), tipy + 0.3 + random.uniform(0, .25), tip.z - 0.22))
    no.append(tube('Blood', [p, p + V((0, 0, -0.1 - random.random() * 0.2))], [0.03, 0.012], BLOOD, segs=5))
nm = merge('Nose', no); skin.rigid(nm, 'Head'); parts.append(nm)
# ---- antlers: keep them, bind them to the head, string fairy lights and a thong in them
mw = horns.matrix_world.copy(); horns.parent = None; horns.matrix_world = mw
with bpy.context.temp_override(object=horns, active_object=horns, selected_editable_objects=[horns]):
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for p in horns.data.polygons: p.use_smooth = False
skin.rigid(horns, 'Head'); parts.append(horns)
hv = [v.co.copy() for v in horns.data.vertices]
lt = []
for k in range(46):
    c = random.choice(hv); n = horns.data.vertices[hv.index(c)].normal
    lt.append(sphere('Light', c + n * 0.03, 0.05, LIGHTS[k % 4], segs=6, rings=4))
# a pink thong snagged on the highest left tine
hi = max((c for c in hv if c.x > 0.4), key=lambda c: c.z)
lt.append(tube('ThongBand', [hi + V((-0.12, 0, -0.05)), hi + V((0, 0.02, 0.02)), hi + V((0.12, 0, -0.05)), hi + V((0.1, 0, -0.25)), hi + V((0, 0, -0.42)), hi + V((-0.1, 0, -0.25)), hi + V((-0.12, 0, -0.05))], 0.018, THONG, segs=5))
lt.append(cone('ThongTri', hi + V((0, 0, -0.2)), hi + V((0, 0, -0.45)), 0.13, THONG, segs=3))
lm = merge('Lights', lt); skin.rigid(lm, 'Head'); parts.append(lm)
# ---- harness with sleigh bells around the chest and neck
parts.append(B.shell('Strap', B.ids(test=lambda c: abs(c.y + 0.6) < 0.2 and c.z > 1.7), 0.045, LEATHER))
parts.append(B.shell('Strap2', B.ids(test=lambda c: abs(c.y - 0.6) < 0.2 and c.z > 1.7), 0.045, LEATHER))
neck_ids = B.ids(bones={'Neck1', 'Neck2'}, test=lambda c: abs(c.z - (2.95 + (c.y + 1.75) * -0.55)) < 0.2)
parts.append(B.shell('Collar', neck_ids, 0.05, LEATHER))
bells = []
for i in list(neck_ids)[::max(1, len(neck_ids) // 9)]:
    c = B.co(i); n = body.data.vertices[i].normal
    if n.z > 0.5: continue
    bells.append(sphere('Bell', c + n * 0.12, 0.08, GOLD, segs=8, rings=6))
bm_ = merge('Bells', bells); skin.follow(bm_); parts.append(bm_)
# ---- two machine guns strapped to the back, belt-fed
back_top = max(c.z for c in B.pts(B.ids(test=lambda c: abs(c.y + 0.2) < 0.15 and abs(c.x) < 0.1)))
gun = []
for s in (1, -1):
    g0 = V((s * 0.3, -0.2, back_top + 0.16))
    gun.append(box('Receiver', g0, (0.2, 0.7, 0.22), GUN, bevel=0.02))
    gun.append(tube('Jacket', [g0 + V((0, -0.35, 0.02)), g0 + V((0, -0.95, 0.02))], 0.08, GUN, segs=10))
    for k in range(5):
        gun.append(torus('Vent', g0 + V((0, -0.42 - 0.12 * k, 0.02)), (0, 1, 0), 0.08, 0.015, BRASS, segs=10, rsegs=4))
    gun.append(tube('Barrel', [g0 + V((0, -0.95, 0.02)), g0 + V((0, -1.35, 0.02))], 0.035, GUN, segs=8))
    gun.append(box('AmmoBox', g0 + V((s * 0.22, 0.35, -0.05)), (0.22, 0.3, 0.25), mat('Olive', 0x3a4220, rough=0.7), bevel=0.015))
    for k in range(7):
        t = k / 6; p = (g0 + V((s * 0.22, 0.3, 0.07))).lerp(g0 + V((s * 0.08, 0.0, 0.05)), t) + V((0, 0, 0.12 * math.sin(t * math.pi)))
        gun.append(cone('Round', p, p + V((s * 0.0, -0.03, 0.12)), 0.022, BRASS, segs=6))
gun.append(B.shell('GunStrap', B.ids(test=lambda c: abs(c.y + 0.1) < 0.18 and c.z > 1.7), 0.06, LEATHER))
gm = merge('Guns', gun[:-1]); skin.follow(gm, only=lambda b: b in ('Torso', 'Back', 'Torso2', 'Body')); parts.append(gm); parts.append(gun[-1])
# ---- icicles hanging off his belly and chin, tattoo on the rump
ice = []
belly = B.ids(test=lambda c: c.z < 2.0 and abs(c.x) < 0.45 and -0.9 < c.y < 0.7)
for p, n in B.surface(belly, 26):
    if n.z > -0.4: continue
    ice.append(cone('Icicle', p + V((0, 0, 0.02)), p + V((0, 0, -0.12 - random.random() * 0.22)), 0.04, ICE, segs=5))
im = merge('Icicles', ice); skin.follow(im); parts.append(im)
rump = max(B.pts(B.ids(test=lambda c: abs(c.x) < 0.05 and 2.5 < c.z < 2.9)), key=lambda c: c.y)
tat = text('Tat', 'SLEIGH\nME', (0.0, rump.y + 0.03, 2.62), 0.2, INK, normal=V((0, 1, 0)), depth=0.03)
skin.follow(tat); parts.append(tat)
finish(arm, parts, 'boss_rudolph', ['Idle', 'Walk', 'Gallop', 'Attack_Headbutt', 'Attack_Kick', 'Idle_HitReact1', 'Death'])
print('TOP', rest_top(arm))
