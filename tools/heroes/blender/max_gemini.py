# Stage 3: Gemini paints over the untextured renders (stdlib only).
#   GEMINI_API_KEY=... python3 max_gemini.py <work dir> <reference image> [model] [views...]
# Reads view_<name>.png from the work dir, writes paint_<name>.png. The paint-overs keep the
# render's silhouette, so max_paint.py can project them back onto the model.
import base64, io, json, os, sys, urllib.request, concurrent.futures as cf
from PIL import Image, ImageChops

WORK, REF = sys.argv[1], sys.argv[2]
MODEL = sys.argv[3] if len(sys.argv) > 3 else 'gemini-3-pro-image'
ONLY = sys.argv[4:]
KEY = os.environ['GEMINI_API_KEY']
if not KEY.startswith(('AQ.', 'AIza')): KEY = 'AQ.' + KEY  # the project's key is stored without its prefix

CHARACTER = (
    'Max Blasphemy, the lead singer of the Christmas death-metal band Gingerdread: a fat, hairy, beer-bellied '
    'metalhead in his forties. Long curly brown hair, thick dark-brown beard with a few grey streaks, '
    'black-metal corpse paint (black spiky war paint around the eyes and down the cheeks, on tanned skin), '
    'a red Santa hat with white fur trim and pompom. Black sleeveless crop t-shirt with a big white-and-red '
    'rooster head print, riding up over his hairy beer belly. Black leather biker vest covered in silver studs. '
    'Black studded leather wristbands. Black skinny-ish ripped jeans with torn knees and frayed holes showing skin, '
    'a bone-white skull belt buckle, silver wallet chain, a red bandana hanging from his right back pocket (only visible from behind and the right side), '
    'black lace-up combat boots with metal buckles. Tattoos: a black rooster on his right upper arm, a snowflake '
    'on his left forearm, crude scribbles and runes on the arms. Crude, filthy, beer-stained, adults-only humour.')

VIEW_TEXT = {
    'front': 'the front (we see his face and belly)',
    'back': 'the back. His vest has a big back patch: the GINGERDREAD band logo in blood-red dripping spiky metal letters with a gingerbread-man skull',
    'left': 'his left side (profile)',
    'right': 'his right side (profile, his rooster tattoo is on this upper arm)',
    'head_front': 'a close-up of his head from the front: paint the face and corpse paint in detail, eyes glaring',
    'head_left': 'a close-up of his head from his left, three-quarter view',
    'head_right': 'a close-up of his head from his right, three-quarter view',
    'head_back': 'a close-up of his head from behind: curly hair and the back of the Santa hat',
    'top': 'above and in front (top-down view)',
}

PROMPT = (
    'You are texturing a 3D game character. Image 1 is the character design reference (pixel art). '
    'Image 2 is an untextured render of the 3D model in a T-pose, orthographic camera, seen from {view}. '
    'Repaint image 2 as the fully textured character. CRITICAL: keep exactly the same silhouette, pose, framing, '
    'scale and position of every part. Every edge of the model must stay on the same pixels. Do not move, add or '
    'remove limbs, fingers, hair locks, spikes, chains or any object, do not change the camera, keep the plain '
    'white background. Only change the surface colours and painted detail. '
    'The character: {char} '
    'Style: hand-painted stylized game texture with rich detail (leather grain, denim weave, fabric folds, hair '
    'strands, skin with body hair). Render it as flat albedo: even, shadowless, diffuse lighting, no cast shadows, '
    'no specular highlights, no rim light, no black outlines, not pixel art.')

def b64(path): return base64.b64encode(open(path, 'rb').read()).decode()

def silhouette_iou(a, b):
    """overlap of the non-white areas of two images (1.0 = same silhouette)"""
    ma, mb = (Image.open(x).convert('L').resize((256, 256)).point(lambda v: 255 if v < 235 else 0).convert('1') for x in (a, b))
    inter = ImageChops.logical_and(ma, mb).histogram()[-1]; union = ImageChops.logical_or(ma, mb).histogram()[-1]
    return inter / max(union, 1)

def paint(view):
    body = {
        'contents': [{'role': 'user', 'parts': [
            {'inline_data': {'mime_type': 'image/png' if REF.endswith('png') else 'image/jpeg', 'data': b64(REF)}},
            {'inline_data': {'mime_type': 'image/png', 'data': b64(os.path.join(WORK, f'view_{view}.png'))}},
            {'text': PROMPT.format(view=VIEW_TEXT[view], char=CHARACTER)},
        ]}],
        'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '1:1'}},
    }
    req = urllib.request.Request(
        f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent',
        data=json.dumps(body).encode(), headers={'Content-Type': 'application/json', 'x-goog-api-key': KEY})
    src = os.path.join(WORK, f'view_{view}.png'); out = os.path.join(WORK, f'paint_{view}.png')
    best = -1
    for attempt in range(4):  # Gemini sometimes reframes the shot: try again until the outline matches
        try:
            res = json.load(urllib.request.urlopen(req, timeout=300))
            parts = res['candidates'][0]['content']['parts']
            data = next((p.get('inlineData') or p.get('inline_data') for p in parts if p.get('inlineData') or p.get('inline_data')), None)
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

# the head side and top views are available, but Gemini tends to reframe those (max_paint.py then
# skips them), so they're not painted by default
views = ONLY or ['front', 'back', 'left', 'right', 'head_front', 'head_back']
if not ONLY:
    for f in os.listdir(WORK):
        if f.startswith('paint_'): os.remove(os.path.join(WORK, f))
with cf.ThreadPoolExecutor(5) as ex:
    for r in ex.map(paint, views): print(r, flush=True)
