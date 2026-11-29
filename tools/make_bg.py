from PIL import Image, ImageEnhance
import numpy as np, random
random.seed(7)
G='/home/claude/assets_in/gandalf/GandalfHardcore FREE Platformer Assets/GandalfHardcore Background layers/'
T='/home/claude/assets_in/tsfree/Tiny Swords (Free Pack)/Terrain/'
W,H=683,384; HOR=150
def L(p): return Image.open(p).convert('RGBA')
def half(im): return im.resize((im.width//2,im.height//2),Image.BOX)
def build(season='Normal BG',castle='Background Castle .png'):
    c=Image.new('RGBA',(W,H))
    ox=-60; oy=-28
    for f in ['GandalfHardcore Background layers_layer 5.png','GandalfHardcore Background layers_layer 4.png',castle,
              'GandalfHardcore Background layers_layer 3.png','GandalfHardcore Background layers_layer 2.png','GandalfHardcore Background layers_layer 1.png']:
        c.alpha_composite(L(G+season+'/'+f),(ox,oy))
    tm=L(T+'Tileset/Tilemap_color1.png')
    grass=half(tm.crop((64,64,128,128)))   # 32x32
    top=half(tm.crop((64,0,128,64)))       # 上ふち
    gr=Image.new('RGBA',(W,H-HOR))
    for y in range(0,H-HOR,32):
        for x in range(0,W,32): gr.alpha_composite(grass,(x,y))
    for x in range(0,W,32): gr.alpha_composite(top,(x,0))
    c.alpha_composite(gr,(0,HOR))
    # 草地を少し平らにして、キャラと式を目立たせる
    a=np.array(c).astype(float); flat=np.array([96,128,70.0])
    region=a[HOR+12:,:,:3]; a[HOR+12:,:,:3]=region*0.7+flat*0.3; c=Image.fromarray(a.astype(np.uint8))
    tree=[half(L(T+f'Resources/Wood/Trees/Tree{i}.png').crop((0,0,192,256 if i<3 else 192))) for i in (1,2,3,4)]
    bush=[half(L(T+f'Decorations/Bushes/Bushe{i}.png').crop((0,0,128,128))) for i in (1,2,3,4)]
    rock=[half(L(T+f'Decorations/Rocks/Rock{i}.png')) for i in (1,2,3,4)]
    deco=[]
    for x in (-20,22,60,600,640,680): deco.append((tree[random.randrange(4)],x,HOR+30+random.randrange(12)))
    for x,y in ((-10,300),(650,320),(110,HOR+18),(560,HOR+20),(20,360),(615,372)): deco.append((bush[random.randrange(4)],x,y))
    for x,y in ((160,HOR+40),(520,HOR+60),(90,330),(590,250),(40,230)): deco.append((rock[random.randrange(4)],x,y))
    for im,x,y in sorted(deco,key=lambda d:d[2]):
        c.alpha_composite(im,(int(x-im.width/2),int(y-im.height)))
    return c
def grade(c,mode):
    a=np.array(c).astype(float); rgb=a[...,:3]
    if mode=='day': rgb=rgb*0.88
    if mode=='evening': rgb=rgb*np.array([1.0,0.72,0.55])*0.85+np.array([20,4,0])
    if mode=='night': rgb=rgb*np.array([0.42,0.45,0.75])
    a[...,:3]=np.clip(rgb,0,255); return Image.fromarray(a.astype(np.uint8)).convert('RGB')
base={'day':build(),'evening':build('Autumn BG','Background Castle Autumn.png'),'night':build()}
for m,c in base.items():
    g=grade(c,m); g.save(f'/home/claude/bg/bg_{m}_683x384.png'); g.resize((1366,768),Image.NEAREST).save(f'/home/claude/bg/bg_{m}.png')
print('ok')
