"""おはなしの顔グラを作る（320×320・透過）。元の大きな絵から1回だけ縮める。
使い方: python3 tools/make_story.py
"""
from PIL import Image
from collections import deque
S = 400
def white_to_alpha(im, tol=24):
    im = im.convert('RGBA'); w, h = im.size; px = im.load(); seen = set()
    q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    while q:
        x, y = q.popleft()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h): continue
        seen.add((x, y)); r, g, b, a = px[x, y]
        if a and min(r, g, b) < 255 - tol: continue
        px[x, y] = (0, 0, 0, 0); q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    return im
def fit(im):
    im = im.crop(im.getbbox()); w, h = im.size; s = S / max(w, h)
    im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
    out = Image.new('RGBA', (S, S)); out.alpha_composite(im, ((S - im.width) // 2, S - im.height)); return out
fit(white_to_alpha(Image.open('assets/source/story/king_sad.png'))).save('assets/sprites/story/king_sad.png')
for k in ['face_normal', 'face_levelup']:
    fit(Image.open(f'assets/source/faces/{k}.png').convert('RGBA')).save(f'assets/sprites/story/witch_{k[5:]}.png')
print('ok')
