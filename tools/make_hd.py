"""画面の解像度（論理の2倍）で使う絵を作る。
- 魔女の待機・詠唱：71×109のコマを2倍（ニアレスト）にしてから0.9倍（LANCZOS）＝1コマ128×196。ゲームでは論理64×98で描く
  （ドット絵のまま0.9倍にすると目がくずれるので、画面の画素で縮める）
- 敗北の絵：元の大きな絵から白い背景を消して、魔女と同じくらいの大きさ（高さ124）に1回で縮める
- 顔グラ：元の大きな絵（assets/source/faces）から168×168に1回で縮める
使い方: python3 tools/make_hd.py
"""
from PIL import Image
from collections import deque
def hd_sheet(src, dst, fw=71, fh=109, n=4, k=.9):
    im = Image.open(src).convert('RGBA'); W2, H2 = round(fw * 2 * k), round(fh * 2 * k)
    out = Image.new('RGBA', (W2 * n, H2))
    for i in range(n):
        fr = im.crop((i * fw, 0, i * fw + fw, fh)).resize((fw * 2, fh * 2), Image.NEAREST).resize((W2, H2), Image.LANCZOS)
        out.paste(fr, (i * W2, 0))
    out.save(dst); return W2, H2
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
print(hd_sheet('assets/sprites/witch/witch_idle.png', 'assets/sprites/witch/witch_idle_hd.png'))
print(hd_sheet('assets/sprites/witch/witch_cast.png', 'assets/sprites/witch/witch_cast_hd.png'))
d = white_to_alpha(Image.open('assets/source/story/witch_defeat.png').crop((300, 150, 1700, 1080)))
d = d.crop(d.getbbox()); h = 124; d = d.resize((round(d.width * h / d.height), h), Image.LANCZOS); d.save('assets/sprites/witch/witch_defeat_hd.png'); print('defeat', d.size)
for k in ['face_normal', 'face_damage', 'face_levelup', 'face_itemget', 'face_awaken', 'cutin']:
    im = Image.open(f'assets/source/faces/{k}.png').convert('RGBA'); s = min(im.size)
    im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width - s) // 2 + s, (im.height - s) // 2 + s)).resize((168, 168), Image.LANCZOS)
    im.save(f'assets/sprites/faces/{k}.png')
print('faces ok')
