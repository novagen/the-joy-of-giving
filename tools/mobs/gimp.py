# Gimp Goblin: Mrs Claus' little helper. A pot-bellied goblin zipped into a shiny black leather
# gimp suit and hood, a red ball gag, a studded collar with a jingle bell and a chain leash
# dragging behind, big green goblin ears poking out of the hood.
#   blender -b --python gimp.py -- <vendor dir> <out .blend>
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import moblib, folk, lib
from folk import new_object, rigid, near, ball, cyl, box, merge, tube, smooth, dom
VENDOR, OUT = folk.argv()
rnd = random.Random(503)
lib.setup(VENDOR, 'male', {
    'skin': (0.40, 0.55, 0.25), 'latex': (0.03, 0.03, 0.035), 'zip': (0.75, 0.75, 0.78), 'gag': (0.80, 0.03, 0.05),
    'leather': (0.06, 0.05, 0.05), 'metal': (0.75, 0.75, 0.78), 'gold': (0.88, 0.68, 0.18), 'boots': (0.03, 0.03, 0.04),
}, eyebrows=False)
folk.soften(10)
moblib.flatten_back(10)
folk.gut(0.75, sag=1.3, moobs=1.0, butt=1.2)
# head a bit bigger (goblin proportions; h in enemyTypes shrinks him to goblin size)
def big_head(co, w):
    hw = w.get('Head', 0)
    if hw > 0:
        c = Vector((0, 0.0, 1.62)); co[:] = c + (co - c) * (1 + 0.22 * hw)
lib.reshape(big_head)
# the gimp suit: everything but the hands, and a hood over the whole head
folk.shell('suit', lambda co, w: dom(w) not in ('hand_l', 'hand_r') and not any(f in (dom(w) or '') for f in folk.FINGERS) and co.z > 0.12,
           0.008, 'latex', cull_body=True)
lib.boots(0.2, mat='boots')
# zips: down the front, across the mouth
zp = []
me = lib.S['me']
def front(x, z):
    ys = [v.co.y for v in me.vertices if abs(v.co.x - x) < 0.02 and abs(v.co.z - z) < 0.02]
    return (min(ys) if ys else -0.15) - 0.012
zp.append(tube([Vector((0, front(0, z), z)) for z in (1.47, 1.35, 1.2, 1.05, 0.95)], 0.006, sides=4))
new_object('zip', merge(zp), lambda co: near(co, 4, only=lib.TORSO), 'zip')
# ball gag with a strap round the head
mouth = Vector((0, front(0, 1.6) - 0.01, 1.60))
new_object('gag', ball(mouth, 0.03, sub=2), rigid('Head'), 'gag')
strap = lib.ring_around(1.60, 0.01, n=24, bones={'Head'})
new_object('gag_strap', lib.band(strap, 0.018, 0.006), rigid('Head'), 'leather')
# goblin ears through holes in the hood
for sx in (1, -1):
    new_object('ear%d' % sx, lib.cone_at(Vector((sx * 0.085, 0.01, 1.67)), Vector((sx * 1.0, 0.15, 0.25)).normalized(), 0.15, 0.04, sides=6), rigid('Head'), 'skin')
# collar with a bell and a chain leash hanging down the front to the floor
ring = moblib.collar(bell=True)
pts = [ring + Vector((0, -0.01, -0.02)), ring + Vector((0.02, -0.12, -0.25)), ring + Vector((0.03, -0.2, -0.6)), Vector((ring.x + 0.04, ring.y - 0.22, 0.55))]
new_object('leash', lib.chain(lib.catenary(pts[0], pts[-1], 0.05, n=10), 0.025), lambda co: {'neck_01': 0.3, 'spine_03': 0.7}, 'metal')
lib.cull_body()
lib.finish(OUT, 'GIMP')
