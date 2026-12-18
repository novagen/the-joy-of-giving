# Stage 3: Gemini paints over the untextured renders (stdlib + Pillow).
#   GEMINI_API_KEY=... python3 gemini.py <work dir> <boss id> [views...]
# Reads view_<name>.png from the work dir, writes paint_<name>.png. The front is painted first from
# the boss's description in bosses.json; every other view then gets the painted front as its design
# reference, so all sides agree. The paint-overs keep the render's silhouette, so paint.py can
# project them back onto the model.
import base64, io, json, os, sys, urllib.request, concurrent.futures as cf
from PIL import Image, ImageChops

WORK, BOSS = sys.argv[1], sys.argv[2]
ONLY = sys.argv[3:]
# CHAR_CFG: another character sheet (tools/townsfolk uses this script with townsfolk.json)
CFG_PATH = os.environ.get('CHAR_CFG') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bosses.json')
CFG = json.load(open(CFG_PATH))[BOSS]
ROLE = CFG.get('role', 'game boss')
MODEL = os.environ.get('GEMINI_MODEL', 'gemini-3-pro-image')
KEY = os.environ['GEMINI_API_KEY']
if not KEY.startswith(('AQ.', 'AIza')): KEY = 'AQ.' + KEY  # the project's key is stored without its prefix

VIEW_TEXT = {
    'front': 'the front (we see the face)',
    'back': 'the back',
    'left': 'the character\'s left side (profile)',
    'right': 'the character\'s right side (profile)',
    'head_front': 'a close-up of the head from the front: paint the face in detail',
    'head_left': 'a close-up of the head from the character\'s left, three-quarter view',
    'head_right': 'a close-up of the head from the character\'s right, three-quarter view',
    'head_back': 'a close-up of the head from behind',
    'top': 'above and in front (top-down view)',
}

RULES = (
    'CRITICAL: keep exactly the same silhouette, pose, framing, scale and position of every part. Every edge of '
    'the model must stay on the same pixels. Do not move, add or remove limbs, fingers, hair, spikes, props or any '
    'object, do not change the camera, keep the plain white background. Only change the surface colours and '
    'painted detail. Style: hand-painted stylized game texture with rich detail (fabric folds and weave, leather '
    'grain, skin pores and body hair, stains). Render it as flat albedo: even, shadowless, diffuse lighting, no cast '
    'shadows, no specular highlights, no rim light, no black outlines, not pixel art.')

FIRST = ('You are texturing a 3D {role} for an adults-only, crude, over-the-top Christmas death-metal brawler. '
         'The image is an untextured render of the 3D model (flat region colours hint at the materials) in a T-pose, '
         'orthographic camera, seen from {view}. Repaint it as the fully textured character. ' + RULES +
         ' The character: {char} {extra}')
REST = ('You are texturing a 3D {role} for an adults-only, crude, over-the-top Christmas death-metal brawler. '
        'Image 1 is the finished textured front view of this character: match its design, colours, materials and '
        'painted details exactly. Image 2 is an untextured render of the same 3D model in a T-pose, orthographic camera, '
        'seen from {view}. Repaint image 2 as the fully textured character. ' + RULES +
        ' The character: {char} {extra}')


def b64(path): return base64.b64encode(open(path, 'rb').read()).decode()


def silhouette_iou(a, b):
    """overlap of the non-white areas of two images (1.0 = same silhouette)"""
    ma, mb = (Image.open(x).convert('L').resize((256, 256)).point(lambda v: 255 if v < 235 else 0).convert('1') for x in (a, b))
    inter = ImageChops.logical_and(ma, mb).histogram()[-1]; union = ImageChops.logical_or(ma, mb).histogram()[-1]
    return inter / max(union, 1)


def paint(view):
    src = os.path.join(WORK, f'view_{view}.png'); out = os.path.join(WORK, f'paint_{view}.png')
    extra = CFG.get('views', {}).get(view, '')
    parts = []
    if view != 'front':
        parts.append({'inline_data': {'mime_type': 'image/png', 'data': b64(os.path.join(WORK, 'paint_front.png'))}})
    parts += [{'inline_data': {'mime_type': 'image/png', 'data': b64(src)}},
              {'text': (REST if view != 'front' else FIRST).format(view=VIEW_TEXT[view], char=CFG['character'], extra=extra, role=ROLE)}]
    body = {'contents': [{'role': 'user', 'parts': parts}],
            'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '1:1'}}}
    req = urllib.request.Request(
        f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent',
        data=json.dumps(body).encode(), headers={'Content-Type': 'application/json', 'x-goog-api-key': KEY})
    best = -1; err = ''
    for attempt in range(4):  # Gemini sometimes reframes the shot: try again until the outline matches
        try:
            res = json.load(urllib.request.urlopen(req, timeout=300))
            cand = (res.get('candidates') or [{}])[0]
            cparts = cand.get('content', {}).get('parts')
            if not cparts:  # refused or empty: note why and try again
                err = 'no image (%s)' % (cand.get('finishReason') or res.get('promptFeedback')); continue
            data = next((p.get('inlineData') or p.get('inline_data') for p in cparts if p.get('inlineData') or p.get('inline_data')), None)
            if not data:
                err = json.dumps(res)[:300]; continue
            img = base64.b64decode(data['data'])
            iou = silhouette_iou(src, io.BytesIO(img))
            if iou > best:
                best = iou; open(out, 'wb').write(img)
            if iou >= 0.88: break
        except Exception as e:  # noqa
            err = str(e)[:300]
    if best >= 0: return f'{view}: ok (silhouette match {best:.2f})'
    return f'{view}: FAILED {err}'


views = ONLY or ['front', 'back', 'left', 'right', 'head_front', 'head_back']
if not ONLY:
    for f in os.listdir(WORK):
        if f.startswith('paint_'): os.remove(os.path.join(WORK, f))
if 'front' in views:
    print(paint('front'), flush=True)
rest = [v for v in views if v != 'front']
with cf.ThreadPoolExecutor(5) as ex:
    for r in ex.map(paint, rest): print(r, flush=True)
