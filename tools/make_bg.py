# バトルの背景（昼・夕方・夜）を作る。素材は非公開リポジトリ keisan-magica-assets の zips/ をとかしたもの
#   /home/claude/assets_in/gandalf … GandalfHardcore FREE Platformer Assets
#   /home/claude/assets_in/tsfree  … Tiny Swords (Free Pack)
#   /home/claude/assets_in/ts      … Tiny Swords (Update 010)
# v0.7（11/30）：横の砂の道（奥の段ほど縦にうすく＝奥へ倒したように見せる）、
#   草・石・しげみは奥ほど小さく、手前（画面の下）に大きな木の先っぽ。2Dでもパースを感じるように
from PIL import Image, ImageEnhance
import numpy as np, random, os
A = '/home/claude/assets_in/'
G = A + 'gandalf/GandalfHardcore FREE Platformer Assets/GandalfHardcore Background layers/'
T = A + 'tsfree/Tiny Swords (Free Pack)/Terrain/'
U = A + 'ts/Tiny Swords (Update 010)/'
OUT = '/home/claude/bg/'
W, H = 683, 384; HOR = 150
# ゲームで見える範囲（この絵の座標）：x 191〜676、y 13〜301（その下は下の帯にかくれる）
ROAD_Y, ROAD_H = 204, (14, 22, 32)   # アーネシ（足元 y244）が道のまん中に立つ   # 道の上のはしと、3段（奥・まん中・手前）の高さ
def L(p): return Image.open(p).convert('RGBA')
def half(im): return im.resize((im.width // 2, im.height // 2), Image.BOX)
def scl(im, s): return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.BOX)
def depth(y):   # 奥（地平線）0.75倍 → 手前（下のはし）1.2倍
    return 0.75 + 0.45 * max(0, min(1, (y - HOR) / (H - HOR)))

def road_layer():
    tm = L(U + 'Terrain/Ground/Tilemap_Flat.png'); n = 12
    strip = Image.new('RGBA', (64 * n, 192))
    for i in range(n):
        for r in range(3): strip.alpha_composite(tm.crop((384, r * 64, 448, r * 64 + 64)), (i * 64, r * 64))
    strip = ImageEnhance.Color(strip).enhance(.75)
    a = np.array(strip).astype(float); a[..., :3] *= .92; strip = Image.fromarray(a.astype(np.uint8))
    out = Image.new('RGBA', (W, H)); y = ROAD_Y
    for r, h in enumerate(ROAD_H):
        band = strip.crop((0, r * 64, 64 * n, r * 64 + 64)).resize((32 * n, h), Image.BOX)
        for x in range(0, W, 32 * n): out.alpha_composite(band, (x, y))
        y += h
    return out

def build(season, castle, seed=7):
    random.seed(seed)
    c = Image.new('RGBA', (W, H)); ox, oy = -60, -28
    for f in ['GandalfHardcore Background layers_layer 5.png', 'GandalfHardcore Background layers_layer 4.png', castle,
              'GandalfHardcore Background layers_layer 3.png', 'GandalfHardcore Background layers_layer 2.png', 'GandalfHardcore Background layers_layer 1.png']:
        c.alpha_composite(L(G + season + '/' + f), (ox, oy))
    tm = L(T + 'Tileset/Tilemap_color1.png')
    grass = half(tm.crop((64, 64, 128, 128))); top = half(tm.crop((64, 0, 128, 64)))
    gr = Image.new('RGBA', (W, H - HOR))
    for y in range(0, H - HOR, 32):
        for x in range(0, W, 32): gr.alpha_composite(grass, (x, y))
    for x in range(0, W, 32): gr.alpha_composite(top, (x, 0))
    c.alpha_composite(gr, (0, HOR))
    a = np.array(c).astype(float); flat = np.array([96, 128, 70.0])   # 草地を少し平らにして、キャラと式を目立たせる
    a[HOR + 12:, :, :3] = a[HOR + 12:, :, :3] * 0.7 + flat * 0.3; c = Image.fromarray(a.astype(np.uint8))
    c.alpha_composite(road_layer())
    # かざり：奥ほど小さい
    tree = [half(L(T + f'Resources/Wood/Trees/Tree{i}.png').crop((0, 0, 192, 256 if i < 3 else 192))) for i in (1, 2, 3, 4)]
    bush = [L(T + f'Decorations/Bushes/Bushe{i}.png').crop((0, 0, 128, 128)) for i in (1, 2, 3, 4)]
    rock = [L(T + f'Decorations/Rocks/Rock{i}.png') for i in (1, 2, 3, 4)]
    dk = [L(U + f'Deco/{i:02d}.png') for i in range(1, 19)]
    small = [dk[i] for i in (0, 1, 3, 4, 6, 7, 9, 10)]          # きのこ・小石・草・小さいしげみ
    deco = []
    for x in (-20, 22, 60, 600, 640, 680): deco.append((tree[random.randrange(4)], x, HOR + 30 + random.randrange(12), 1))
    road_bot = ROAD_Y + sum(ROAD_H)
    def free(y): return y < ROAD_Y - 2 or y > road_bot + 6
    # 奥の列（道の上）と手前の列（道の下）に、小物を散らす
    for x, y in ((205, 172), (300, 180), (395, 170), (470, 184), (560, 176), (650, 186),
                 (230, 290), (330, 300), (420, 286), (505, 304), (590, 292), (668, 306), (150, 312), (260, 334), (460, 344), (620, 352)):
        deco.append((half(random.choice(small)), x + random.randrange(-12, 12), y, depth(y)))
    for x, y in ((250, 180), (520, 172), (380, 310), (640, 298)):   # しげみ・石
        deco.append((half(random.choice(bush + rock)), x, y, depth(y) * .8))
    deco.append((half(dk[16]), 204, 194, depth(194) * 1.2))          # 城のほうをさす 立てふだ（アーネシのうしろ）
    for im, x, y, s in sorted(deco, key=lambda d: d[2]):
        if s != 1: im = scl(im, s)
        c.alpha_composite(im, (int(x - im.width / 2), int(y - im.height)))
    # 手前の木の先っぽ（大きく・少し暗く）。敵より手前に描くので、べつの絵（fg）にする
    fg = Image.new('RGBA', (W, H))
    for x, i, y in ((318, 0, 236), (648, 1, 222)):
        t = L(T + f'Resources/Wood/Trees/Tree{i + 1}.png').crop((0, 0, 192, 256))
        a = np.array(t).astype(float); a[..., :3] *= .55; t = Image.fromarray(a.astype(np.uint8))
        fg.alpha_composite(t, (int(x - t.width / 2), y))
    return c, fg

def grade(c, mode):
    a = np.array(c).astype(float); rgb = a[..., :3]
    if mode == 'day': rgb = rgb * 0.88
    if mode == 'evening': rgb = rgb * np.array([1.0, 0.72, 0.55]) * 0.85 + np.array([20, 4, 0])
    if mode == 'night': rgb = rgb * np.array([0.42, 0.45, 0.75])
    a[..., :3] = np.clip(rgb, 0, 255); return Image.fromarray(a.astype(np.uint8)).convert('RGB')

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    base = {'day': build('Normal BG', 'Background Castle .png'), 'evening': build('Autumn BG', 'Background Castle Autumn.png'), 'night': build('Normal BG', 'Background Castle .png')}
    for m, (c, fg) in base.items():
        g = grade(c, m); g.save(f'{OUT}bg_{m}_683x384.png'); g.resize((1366, 768), Image.NEAREST).save(f'{OUT}bg_{m}.png')
        f = grade(fg, m).convert('RGBA'); f.putalpha(fg.getchannel('A')); f.save(f'{OUT}fg_{m}.png')
    print('ok')
