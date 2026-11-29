import sys; sys.path.insert(0,'/home/claude')
import seg, numpy as np
from PIL import Image
from scipy import ndimage
# id: (name, target_height, anchor_mode)
CFG={11:('slime',40,'ground'),9:('bird',48,'eye'),10:('boar',48,'walk'),
     8:('mimic',52,'ground'),12:('knight',72,'walk'),13:('demon',80,'walk')}
def anchor(keep,rgb,mode):
    ys,xs=np.where(keep); bot=ys.max()
    if mode=='ground':
        low=keep[bot-6:bot+1]; lx=np.where(low.any(0))[0]; return (lx.min()+lx.max())/2, bot
    if mode=='walk':
        return ndimage.center_of_mass(keep)[1], bot
    red=keep&(rgb[...,0]>170)&(rgb[...,1]<80)&(rgb[...,2]<80)
    if red.sum()>3: cy,cx=ndimage.center_of_mass(red); return cx,cy
    cy,cx=ndimage.center_of_mass(keep); return cx,cy
def build(i):
    name,th,mode=CFG[i]
    cl=seg.cells(i); fr=[]
    for rgb,keep in cl:
        ys,xs=np.where(keep)
        ax,ay=anchor(keep,rgb,mode)
        rgba=np.dstack([rgb,np.where(keep,255,0)]).astype(np.uint8)
        fr.append((rgba,ax,ay,xs.min(),xs.max(),ys.min(),ys.max()))
    L=max(ax-x0 for _,ax,_,x0,_,_,_ in fr); R=max(x1-ax for _,ax,_,_,x1,_,_ in fr)
    U=max(ay-y0 for _,_,ay,_,_,y0,_ in fr); D=max(y1-ay for _,_,ay,_,_,_,y1 in fr)
    W=int(L+R+3); H=int(U+D+3)
    big=[]
    for rgba,ax,ay,*_ in fr:
        c=Image.new('RGBA',(W,H)); c.alpha_composite(Image.fromarray(rgba),(int(round(L-ax))+1,int(round(U-ay))+1)); big.append(c)
    k=th/H; w=max(1,round(W*k)); h=th
    small=[]
    for c in big:
        s=c.resize((w,h),Image.BOX); a=np.array(s); a[...,3]=np.where(a[...,3]>110,255,0); small.append(Image.fromarray(a))
    sheet=Image.new('RGBA',(w*len(small),h))
    for j,s in enumerate(small): sheet.paste(s,(j*w,0))
    sheet.save(f'/home/claude/enemies/{name}.png'); return name,w,h,len(small)
import os; os.makedirs('/home/claude/enemies',exist_ok=True)
for i in CFG: print(build(i))
