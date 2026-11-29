"""経験値ジェムの黒い背景（不透明の (0,0,0)）を透明にする。ふちから続く真っ黒だけを消す。
使い方: python3 tools/fix_gem_bg.py
"""
from PIL import Image
from collections import deque
p = 'assets/sprites/items/gem.png'
im = Image.open(p).convert('RGBA'); w, h = im.size; px = im.load()
q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]); seen = set()
while q:
    x, y = q.popleft()
    if (x, y) in seen or not (0 <= x < w and 0 <= y < h): continue
    seen.add((x, y))
    if px[x, y][:3] != (0, 0, 0): continue
    px[x, y] = (0, 0, 0, 0); q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
im.save(p); print('ok', sum(1 for x in range(w) for y in range(h) if px[x, y][3] == 0), 'px transparent')
