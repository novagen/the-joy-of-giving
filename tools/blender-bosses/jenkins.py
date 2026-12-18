# OLD MAN JENKINS, WHEELS OF YULE, boss of Sunset Pines Retirement Home (track 7).
# On Quaternius' CC0 Zombie Chubby (rig + zombie clips kept). A V8 wheelchair welded to his arse
# (reindeer skull on the front, sleigh bells on the bumper, tinsel on the spokes, barbed wire, nitrous,
# flaming exhausts), open-backed hospital gown over an adult nappy, nightcap, cataract eye, a candy-cane
# harpoon and a flamethrower advent wreath. He walks with the chair on, Flintstones style.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bosslib import *
random.seed(7)
arm, meshes = load(os.path.join(HERE, 'vendor/Zombie_Chubby.gltf'))
body = bpy.data.objects['Zombie_Chubby']; face = bpy.data.objects['Face']; tongue = bpy.data.objects['Tongue']
SKIN = mat('Skin', 0xd8b0a0, rough=0.7); NAPPY = mat('Nappy', 0xf2eee2, rough=0.9); MOUTH = mat('Mouth', 0x8a2a40, rough=0.4)
TEETH = mat('Dentures', 0xfaf6e8, rough=0.2); EYE = mat('Eye', 0x101010, rough=0.2); CATARACT = mat('Cataract', 0xd8e6ee, rough=0.1)
TONGUE = mat('Tongue', 0xb04858, rough=0.3)
# ---- swap the palette atlas for flat materials (no texture to ship)
img = next(i for i in bpy.data.images if i.size[0] > 0); W, H = img.size
px = np.array(img.pixels[:]).reshape(H, W, 4)
def colkey(o, p):
    uv = o.data.uv_layers.active.data
    u = sum((uv[l].uv for l in p.loop_indices), V((0, 0))) / p.loop_total
    c = px[min(H - 1, int(u.y * H)), min(W - 1, int(u.x * W))][:3]
    return '#%02x%02x%02x' % tuple(int(round(x * 255)) for x in c)
TABLE = {'#5f6397': SKIN, '#63503f': NAPPY, '#974870': MOUTH, '#979770': TEETH, '#141414': EYE, '#977b28': TONGUE}
for o in (body, face, tongue):
    keys = [colkey(o, p) for p in o.data.polygons]
    o.data.materials.clear()
    for m in (SKIN, NAPPY, MOUTH, TEETH, EYE, CATARACT, TONGUE): o.data.materials.append(m)
    idx = {m.name: i for i, m in enumerate(o.data.materials)}
    for p, k in zip(o.data.polygons, keys):
        m = TABLE.get(k, SKIN)
        if m is EYE and p.center.x > 0: m = CATARACT  # his left eye is milk
        p.material_index = idx[m.name]
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
B = Body(body); skin = Skin(arm, body)
GOWN = mat('Gown', 0x9cc4d8, rough=0.9); DOT = mat('GownDot', 0x3a6a8a, rough=0.9); STAIN = mat('Stain', 0x6a4a1a, rough=0.6)
CAP = mat('Nightcap', 0x2a3a7a, rough=0.9); HAIR = mat('Hair', 0xf0f0ea, rough=1.0); SPOT = mat('Spot', 0x8a5a3a, rough=0.8)
CHROME = mat('Chrome', 0xd8dce0, rough=0.12, metal=1.0); TIRE = mat('Tire', 0x141414, rough=0.6); FRAME = mat('Frame', 0x8a0c14, rough=0.3, metal=0.6)
SEAT = mat('Seat', 0x1a1a1a, rough=0.4); GOLD = mat('Gold', 0xe8b030, rough=0.3, metal=1.0); BONE = mat('Bone', 0xe8e0c8, rough=0.6)
NOS = mat('NOS', 0x1840c0, rough=0.25, metal=0.6); FIRE = mat('Fire', 0xff6a00, emit=0xff5000, strength=3); FIRE2 = mat('FireCore', 0xffe060, emit=0xffd040, strength=4)
TINSEL = mat('Tinsel', 0x30c060, rough=0.2, metal=1.0); WIRE = mat('Wire', 0x6a6a6a, rough=0.5, metal=0.8)
CANE_W = mat('CaneWhite', 0xfaf6f0, rough=0.3); CANE_R = mat('CaneRed', 0xd0101a, rough=0.3)
WREATH = mat('Wreath', 0x1a5a2a, rough=0.9); CANDLE = mat('Candle', 0xc01020, rough=0.5); SLIPPER = mat('Slipper', 0x6a3a5a, rough=1.0)
INK = mat('Ink', 0xf6f0f0, rough=0.5)
face['keep'] = True; tongue['keep'] = True  # never decimate his face
parts = [body, face, tongue]
# ---- hospital gown, open at the back so the nappy shows
gown_ids = B.ids(bones={'Abdomen', 'Torso', 'Shoulder.L', 'Shoulder.R', 'Hips', 'UpperArm.L', 'UpperArm.R'}, mats=['Skin'],
                 test=lambda c: c.y < 0.3 and 0.72 < c.z < 1.42 and abs(c.x) < 0.5 and not (c.y < -0.1 and c.z > 1.15 and abs(c.x) < 0.2))
parts.append(B.shell('Gown', gown_ids, 0.03, GOWN))
dots = []
for p, n in B.surface(gown_ids, 34):
    dots.append(sphere('Dot', p + n * 0.03, 0.035, DOT, segs=8, rings=4, scale=(1, 1, 0.25), rot=V((0, 0, 1)).rotation_difference(n)))
dm = merge('Dots', dots); skin.follow(dm); parts.append(dm)
for x in (-0.12, 0.12):  # the gown's ties flapping at the back
    t = tube('Tie', [V((x, 0.32, 1.05)), V((x * 1.4, 0.45, 0.95)), V((x * 1.2, 0.5, 0.82))], 0.02, GOWN, segs=5); skin.follow(t); parts.append(t)
# the nappy's brown secret
bk = max(B.pts(B.ids(mats=['Nappy'], test=lambda c: abs(c.x) < 0.08 and 0.5 < c.z < 0.65)), key=lambda c: c.y)
st = sphere('Stain', bk + V((0, 0.0, 0.0)), 0.13, STAIN, segs=10, rings=6, scale=(1.2, 0.35, 1)); skin.follow(st); parts.append(st)
# fuzzy slippers
parts.append(B.shell('Slippers', B.ids(bones={'Foot.L', 'Foot.R'}), 0.03, SLIPPER))
# ---- head: nightcap, comb-over tufts, liver spots, hearing aid, a hairy mole
hd = B.pts(B.ids(bones={'Head', 'TopMouth'}, mats=['Skin']))
top = max(c.z for c in hd)
cap0 = V((0, 0.3, top - 0.03))
capp = [cap0, cap0 + V((0, 0.03, 0.16)), cap0 + V((0.04, 0.12, 0.28)), cap0 + V((0.12, 0.28, 0.3)), cap0 + V((0.2, 0.4, 0.18)), cap0 + V((0.24, 0.44, 0.02))]
hp = [tube('Cap', capp, [0.18, 0.16, 0.13, 0.09, 0.06, 0.035], CAP, segs=12), torus('CapBrim', cap0, (0, 0.35, 1), 0.18, 0.045, HAIR, segs=14, rsegs=5),
      sphere('CapBall', capp[-1] + V((0, 0, -0.05)), 0.07, HAIR, segs=8, rings=6)]
for s in (1, -1):
    for k in range(5):
        p = V((s * 0.24, 0.12 + 0.05 * k, 1.38 + 0.03 * k))
        hp.append(cone('Tuft', p, p + V((s * (0.12 + random.random() * 0.06), 0.02, random.uniform(-0.04, 0.06))), 0.035, HAIR, segs=5))
for k in range(6):
    a = random.uniform(-1.2, 1.2); p = V((math.sin(a) * 0.2, 0.12 + math.cos(a) * 0.05, top - 0.1 - random.random() * 0.1))
    hp.append(sphere('Spot', p, 0.03, SPOT, segs=6, rings=4, scale=(1, 1, 0.4)))
hp.append(sphere('HearingAid', V((-0.27, 0.12, 1.43)), 0.04, mat('Beige', 0xe0c8a0, rough=0.5), segs=6, rings=4, scale=(0.6, 1, 1.3)))
mole = V((0.16, -0.12, 1.3)); hp.append(sphere('Mole', mole, 0.03, SPOT, segs=6, rings=4))
for k in range(4): hp.append(tube('MoleHair', [mole, mole + V((random.uniform(-.05, .05), -0.05, random.uniform(-.02, .06)))], [0.005, 0.003], mat('Black', 0x101010), segs=3, cap=False))
hm = merge('HeadBits', hp); skin.follow(hm, only=lambda b: b in ('Head', 'TopMouth')); parts.append(hm)
# ---- the V8 wheelchair, welded to his hips
W_ = []
cx, cy, cz, R = 0.52, 0.2, 0.42, 0.42
for s in (1, -1):
    c = V((s * cx, cy, cz))
    W_.append(torus('Tire', c, (1, 0, 0), R, 0.055, TIRE, segs=24, rsegs=6))
    W_.append(torus('Rim', c, (1, 0, 0), R - 0.07, 0.02, CHROME, segs=24, rsegs=4))
    W_.append(torus('Push', c + V((s * 0.05, 0, 0)), (1, 0, 0), R - 0.03, 0.012, CHROME, segs=20, rsegs=4))
    for k in range(8):
        a = k * math.pi / 8; d = V((0, math.cos(a), math.sin(a))) * (R - 0.08)
        W_.append(tube('Spoke', [c - d, c + d], 0.008, CHROME, segs=4, cap=False))
    W_.append(sphere('Hub', c, 0.06, CHROME, segs=8, rings=6, scale=(1.4, 1, 1)))
    for k in range(10):  # tinsel tufts on the spokes
        a = k * 2 * math.pi / 10; p = c + V((0, math.cos(a), math.sin(a))) * (R - 0.2)
        W_.append(sphere('Tinsel', p, 0.05, TINSEL, segs=5, rings=3, scale=(0.6, 1, 1)))
    W_.append(tube('Arm', [V((s * 0.42, -0.25, 0.72)), V((s * 0.42, 0.45, 0.72))], 0.03, FRAME, segs=6))
    W_.append(tube('Strut', [V((s * 0.42, -0.25, 0.72)), V((s * 0.42, -0.3, 0.12))], 0.025, FRAME, segs=6))
    W_.append(tube('Post', [V((s * 0.38, 0.52, 0.3)), V((s * 0.38, 0.55, 1.22)), V((s * 0.38, 0.75, 1.25))], 0.028, FRAME, segs=6))
    W_.append(torus('Caster', V((s * 0.3, -0.38, 0.09)), (1, 0, 0), 0.07, 0.025, TIRE, segs=12, rsegs=4))
    # barbed wire wound round the armrest
    hx = [V((s * 0.42 + 0.05 * math.cos(t * 1.6), -0.22 + 0.65 * t / 20, 0.72 + 0.05 * math.sin(t * 1.6))) for t in range(21)]
    W_.append(tube('Barbed', hx, 0.008, WIRE, segs=4, cap=False))
    for k in range(0, 21, 3): W_.append(cone('Barb', hx[k], hx[k] + (hx[k] - V((s * 0.42, hx[k].y, 0.72))).normalized() * 0.06, 0.008, WIRE, segs=3))
    # exhausts, flaming
    ex = [V((s * 0.22, 0.75, 0.45)), V((s * 0.3, 0.85, 0.6)), V((s * 0.32, 0.88, 1.3))]
    W_.append(tube('Exhaust', ex, 0.045, CHROME, segs=8))
    for k in range(3):
        W_.append(cone('Flame', ex[-1] + V((0, 0, 0.02)), ex[-1] + V((random.uniform(-.06, .06), random.uniform(0, .06), 0.25 + 0.1 * k)), 0.05 - 0.01 * k, FIRE if k else FIRE2, segs=6))
W_.append(box('Seat', (0, 0.12, 0.36), (0.78, 0.62, 0.08), SEAT, bevel=0.02))
W_.append(box('Backrest', (0, 0.56, 0.85), (0.74, 0.06, 0.62), SEAT, bevel=0.02))
W_.append(box('Footrest', (0, -0.36, 0.14), (0.5, 0.2, 0.03), FRAME, bevel=0.01))
# V8 engine on the back
W_.append(box('Block', (0, 0.76, 0.5), (0.42, 0.3, 0.28), FRAME, bevel=0.02))
for s in (1, -1):
    for k in range(4):
        W_.append(tube('Cyl', [V((s * 0.12, 0.66 + 0.07 * k, 0.6)), V((s * 0.26, 0.66 + 0.07 * k, 0.74))], 0.04, CHROME, segs=6))
W_.append(box('Blower', (0, 0.76, 0.72), (0.18, 0.25, 0.14), CHROME, bevel=0.02))
W_.append(tube('NOS', [V((0, 0.66, 0.98)), V((0, 0.66, 1.42))], 0.1, NOS, segs=10))
W_.append(text('NOStxt', 'NOS', (0, 0.765, 1.2), 0.1, INK, normal=V((0, 1, 0)), up=V((0, 0, 1)), depth=0.01))
# bumper with sleigh bells and a reindeer skull hood ornament
W_.append(tube('Bumper', [V((-0.45, -0.5, 0.25)), V((0, -0.58, 0.25)), V((0.45, -0.5, 0.25))], 0.03, CHROME, segs=6))
for k in range(5):
    x = -0.36 + 0.18 * k; W_.append(sphere('Bell', V((x, -0.58 + abs(x) * 0.15, 0.17)), 0.05, GOLD, segs=8, rings=5))
sk = V((0, -0.62, 0.42))
W_ += [sphere('Skull', sk, 0.11, BONE, segs=10, rings=7, scale=(0.9, 1, 0.85)), cone('Snout', sk + V((0, -0.05, -0.02)), sk + V((0, -0.25, -0.06)), 0.07, BONE, segs=6),
       sphere('Socket', sk + V((0.05, -0.08, 0.03)), 0.03, mat('Black', 0x101010), segs=6, rings=4), sphere('Socket', sk + V((-0.05, -0.08, 0.03)), 0.03, mat('Black', 0x101010), segs=6, rings=4),
       tube('Mount', [sk + V((0, 0.05, -0.1)), V((0, -0.55, 0.25))], 0.02, CHROME, segs=5)]
for s in (1, -1):
    ant = [sk + V((s * 0.06, 0.02, 0.06)), sk + V((s * 0.2, 0.05, 0.2)), sk + V((s * 0.3, 0.0, 0.38)), sk + V((s * 0.38, 0.06, 0.5))]
    W_.append(tube('Antler', ant, [0.025, 0.022, 0.016, 0.008], BONE, segs=5))
    W_.append(tube('Tine', [ant[1], ant[1] + V((s * 0.02, -0.08, 0.14))], [0.016, 0.006], BONE, segs=4))
wc = merge('Wheelchair', W_); skin.rigid(wc, 'Hips'); parts.append(wc)
# ---- candy-cane harpoon (right hand), flamethrower advent wreath (left hand)
hr = V((-1.02, 0.22, 1.32)); hz = []
for k in range(10):
    a, b = 0.6 - 0.16 * k, 0.6 - 0.16 * (k + 1)
    hz.append(tube('Cane', [V((hr.x, a, hr.z)), V((hr.x, b, hr.z))], 0.035, CANE_W if k % 2 else CANE_R, segs=7))
hz.append(tube('Hook', [V((hr.x, 0.6, hr.z)), V((hr.x, 0.7, hr.z + 0.08)), V((hr.x, 0.68, hr.z + 0.2)), V((hr.x, 0.58, hr.z + 0.22))], 0.035, CANE_R, segs=7))
tipb = V((hr.x, -1.0, hr.z))
hz.append(cone('Head', tipb, tipb + V((0, -0.25, 0)), 0.07, CHROME, segs=4))
for s in (1, -1): hz.append(cone('Barb', tipb + V((0, -0.08, 0)), tipb + V((s * 0.1, 0.06, 0)), 0.02, CHROME, segs=3))
hzm = merge('Harpoon', hz); skin.rigid(hzm, 'Middle1.R'); parts.append(hzm)
hl = V((1.02, 0.22, 1.32)); wr = []
wc0 = hl + V((0, -0.32, 0))
wr.append(torus('Wreath', wc0, (0, 0, 1), 0.2, 0.07, WREATH, segs=14, rsegs=6))
for k in range(12):
    a = k * 2 * math.pi / 12; wr.append(sphere('Berry', wc0 + V((math.cos(a) * 0.2, math.sin(a) * 0.2, 0.06)), 0.03, CANE_R, segs=6, rings=4))
for k in range(4):
    a = k * math.pi / 2 + 0.4; p = wc0 + V((math.cos(a) * 0.2, math.sin(a) * 0.2, 0.04))
    wr.append(tube('Candle', [p, p + V((0, 0, 0.16))], 0.03, CANDLE, segs=6))
    wr.append(cone('Wick', p + V((0, 0, 0.16)), p + V((0, -0.08, 0.34)), 0.035, FIRE, segs=6))
wr.append(tube('Nozzle', [hl, wc0 + V((0, 0.05, 0))], 0.045, CHROME, segs=6))
wr.append(cone('Jet', wc0 + V((0, -0.05, 0)), wc0 + V((0, -0.45, 0.02)), 0.09, FIRE, segs=7))
wr.append(cone('Jet2', wc0 + V((0, -0.05, 0)), wc0 + V((0, -0.3, 0.02)), 0.05, FIRE2, segs=6))
wrm = merge('Wreath', wr); skin.rigid(wrm, 'Middle1.L'); parts.append(wrm)
for o in parts[3:]:
    if not o.vertex_groups: skin.follow(o)
finish(arm, parts, 'boss_jenkins', ['Idle', 'Walk', 'Run', 'Run_Arms', 'Punch', 'Idle_Attack', 'HitReact', 'Death'])
print('TOP', rest_top(arm))
