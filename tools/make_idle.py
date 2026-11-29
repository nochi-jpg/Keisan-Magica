from PIL import Image
import numpy as np, colorsys
import sys
SRC, OUT, GEM, HAIR, HEM = sys.argv[1], sys.argv[2], eval(sys.argv[3]), eval(sys.argv[4]), eval(sys.argv[5])
src = np.array(Image.open(SRC).convert('RGBA'))
src[..., 3] = np.where(src[..., 3] > 128, 255, 0)
H, W = src.shape[:2]
SPLIT = 93  # 脚が始まる行（ここから下は動かさない）

def shift_region(img, ys, xs, dx, clear=True):
    out = img.copy()
    y0, y1 = ys; x0, x1 = xs
    reg = img[y0:y1, x0:x1].copy()
    if clear: out[y0:y1, x0:x1][reg[..., 3] > 0] = 0
    for y in range(y1 - y0):
        for x in range(x1 - x0):
            if reg[y, x, 3] > 0:
                out[y0 + y, x0 + x + dx] = reg[y, x]
    return out

def gem(img, mode):
    out = img.copy()
    for y in range(GEM[0], GEM[1]):
        for x in range(GEM[2], GEM[3]):
            r, g, b, a = out[y, x].astype(int)
            if a == 0: continue
            h, l, s = colorsys.rgb_to_hls(r/255, g/255, b/255)
            if s > 0.25 and 0.70 < h < 0.90:   # 紫の画素だけ
                l = min(0.85, l * 1.45) if mode == 'bright' else l * 0.6
                rr, gg, bb = colorsys.hls_to_rgb(h, l, s)
                out[y, x, :3] = [round(rr*255), round(gg*255), round(bb*255)]
    return out

def body(img, dy):
    out = np.zeros((H + 2, W, 4), np.uint8)
    out[1 + SPLIT:1 + H] = img[SPLIT:]
    upper = img[:SPLIT]
    if dy < 0:  # 上げたすき間は脚の1行目をのばしてうめる
        out[1 + SPLIT - 1] = img[SPLIT]
    tgt = out[1 + dy:1 + dy + SPLIT]
    m = upper[..., 3] > 0
    tgt[m] = upper[m]
    return out

f1 = body(gem(src, 'bright'), 0)
f2 = body(gem(shift_region(src, HAIR[:2], HAIR[2:], -1, clear=False), 'dark'), -1)
f3 = body(gem(src, 'bright'), 0)
f4 = body(gem(shift_region(src, HEM[:2], HEM[2:], -1), 'dark'), +1)
frames = [Image.fromarray(f) for f in (f1, f2, f3, f4)]
fw, fh = frames[0].size
sheet = Image.new('RGBA', (fw * 4, fh))
for i, f in enumerate(frames): sheet.paste(f, (i * fw, 0))
sheet.save(OUT+'_sheet.png')
print('frame', fw, fh, 'sheet', sheet.size)
# 確認用プレビュー（4倍・白背景・アニメ）
prev = []
for f in frames:
    bg = Image.new('RGBA', f.size, (255, 255, 255, 255)); bg.alpha_composite(f)
    prev.append(bg.convert('RGB').resize((fw * 4, fh * 4), Image.NEAREST))
prev[0].save(OUT+'_preview.gif', save_all=True, append_images=prev[1:], duration=200, loop=0)
strip = Image.new('RGB', (fw * 4 * 4 + 30, fh * 4), (230, 230, 230))
for i, p in enumerate(prev): strip.paste(p, (i * (fw * 4 + 10), 0))
strip.save(OUT+'_check.png')
