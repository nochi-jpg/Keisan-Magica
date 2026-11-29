"""スライム・宝箱オバケの絵にもとからある影を消し、コマごとの跳ぶ高さを出す。
使い方: python3 tools/clean_jump_shadow.py  （assets/sprites/enemies/ の slime.png・mimic.png を上書き）
"""
import json
from PIL import Image
from collections import deque

SHEETS = {'slime': (32, 40, 10), 'mimic': (44, 52, 10)}

def comps(im):
    w, h = im.size; px = im.load(); seen = set(); out = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] < 20 or (x, y) in seen: continue
            q = deque([(x, y)]); seen.add((x, y)); pts = []
            while q:
                cx, cy = q.popleft(); pts.append((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in seen and px[nx, ny][3] >= 20:
                            seen.add((nx, ny)); q.append((nx, ny))
            out.append(pts)
    return out

jump = {}
for name, (fw, fh, n) in SHEETS.items():
    path = f'assets/sprites/enemies/{name}.png'
    sheet = Image.open(path).convert('RGBA'); res = []
    for i in range(n):
        fr = sheet.crop((i * fw, 0, i * fw + fw, fh)); cs = comps(fr)
        body = max(cs, key=len); bottom = max(y for _, y in body)
        px = fr.load()
        for c in cs:
            if c is body: continue
            if min(y for _, y in c) > bottom:  # 体より下にはなれている＝影
                for x, y in c: px[x, y] = (0, 0, 0, 0)
        res.append(fh - 1 - bottom)
        sheet.paste(fr, (i * fw, 0))
    sheet.save(path); jump[name] = res
print(json.dumps(jump))
