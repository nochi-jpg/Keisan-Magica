import sys; sys.path.insert(0,'/home/claude')
import seg, numpy as np
from PIL import Image
from scipy import ndimage
CFG={11:('slime',40,'ground'),9:('bird',48,'body'),10:('boar',48,'walk'),
     8:('mimic',52,'ground'),12:('knight',72,'walk'),13:('demon',80,'walk')}
NCOL=int(sys.argv[1]) if len(sys.argv)>1 else 24
def clean_mask(rgb):
    near=rgb.min(2)>=225
    lab,n=ndimage.label(near)
    border=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
    bg=np.isin(lab,list(border))
    light=(rgb.min(2)>=150)&((rgb.max(2)-rgb.min(2))<45)
    for _ in range(3):
        grow=ndimage.binary_dilation(bg)&light&~bg
        if not grow.any(): break
        bg|=grow
    return ~bg
def anchor(keep,rgb,mode):
    ys,xs=np.where(keep); bot=ys.max()
    if mode=='ground':
        low=keep[bot-6:bot+1]; lx=np.where(low.any(0))[0]; return (lx.min()+lx.max())/2, bot
    if mode=='walk': return ndimage.center_of_mass(keep)[1], bot
    # body: 鳥は翼をのぞいた胴体（下半分）の重心
    xr=xs.max(); tip=keep[:,xr-6:xr+1]; ty=np.where(tip.any(1))[0]
    return xr, ty.mean()
def build(i):
    name,th,mode=CFG[i]
    a,m,fr=seg.frames(i)
    km=clean_mask(a)
    res=[]
    for row in fr:
        y0=min(c[1] for c in row); y1=max(c[3] for c in row); X0=min(c[0] for c in row); X1=max(c[2] for c in row)
        sub=km[y0:y1,X0:X1]
        lab,n=ndimage.label(ndimage.binary_dilation(sub,iterations=2)); lab=lab*sub
        idx=range(1,n+1); cen=ndimage.center_of_mass(sub,lab,idx); size=ndimage.sum(sub,lab,idx)
        for (x0,_,x1,_) in row:
            keep=np.zeros_like(sub)
            for k,((cy,cx),sz) in enumerate(zip(cen,size)):
                if x0-X0<=cx<x1-X0 and sz>=25: keep|=(lab==k+1)
            res.append((a[y0:y1,X0:X1],keep))
    fr2=[]
    for rgb,keep in res:
        ys,xs=np.where(keep); ax,ay=anchor(keep,rgb,mode)
        rgba=np.dstack([rgb,np.where(keep,255,0)]).astype(np.uint8)
        fr2.append((rgba,ax,ay,xs.min(),xs.max(),ys.min(),ys.max()))
    L=max(f[1]-f[3] for f in fr2); R=max(f[4]-f[1] for f in fr2); U=max(f[2]-f[5] for f in fr2); D=max(f[6]-f[2] for f in fr2)
    W=int(L+R+3); H=int(U+D+3); k=th/H; w=max(1,round(W*k))
    small=[]
    for rgba,ax,ay,*_ in fr2:
        c=Image.new('RGBA',(W,H)); c.alpha_composite(Image.fromarray(rgba),(int(round(L-ax))+1,int(round(U-ay))+1))
        s=np.array(c.resize((w,th),Image.BOX)); s[...,3]=np.where(s[...,3]>140,255,0); small.append(s)
    sheet=np.concatenate(small,1)
    # 色数をへらして色むらをなくす（全コマ共通のパレット）
    op=sheet[...,3]>0; px=sheet[op][:,:3]
    pal=Image.fromarray(px.reshape(1,-1,3)).quantize(colors=NCOL,method=Image.MEDIANCUT,dither=Image.NONE)
    q=np.array(Image.fromarray(sheet[...,:3]).quantize(palette=pal,dither=Image.NONE).convert('RGB'))
    sheet[...,:3]=np.where(op[...,None],q,0)
    Image.fromarray(sheet).save(f'/home/claude/enemies2/{name}.png'); return name,w,th,len(small)
import os; os.makedirs('/home/claude/enemies2',exist_ok=True)
for i in CFG: print(build(i))
