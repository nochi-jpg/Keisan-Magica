from PIL import Image; import numpy as np
EXP={8:(5,5),9:(4,4),10:(4,4,4),11:(5,5),12:(3,3),13:(4,4)}
def runs(v,gap):
    idx=np.where(v)[0]; segs=[]; s=idx[0]; p=idx[0]
    for i in idx[1:]:
        if i-p>gap: segs.append((s,p+1)); s=i
        p=i
    segs.append((s,p+1)); return segs
def frames(i):
    a=np.array(Image.open(f'{i}.png').convert('RGB')).astype(int)
    m=a.min(2)<225
    bands=[b for b in runs(m.any(1),12) if b[1]-b[0]>20]
    out=[]
    for bi,(y0,y1) in enumerate(bands):
        sub=m[y0:y1]; segs=[s for s in runs(sub.any(0),3) if s[1]-s[0]>8]
        n=EXP[i][bi]
        if len(segs)!=n:
            xs=np.where(sub.any(0))[0]; w=(xs.max()+1-xs.min())/n
            segs=[(int(xs.min()+k*w),int(xs.min()+(k+1)*w)) for k in range(n)]
            print(i,'band',bi,'even split')
        out.append([(x0,y0,x1,y1) for x0,x1 in segs])
    return a,m,out
if __name__=='__main__':
    for i in EXP:
        a,m,fr=frames(i); print(i,[len(r) for r in fr],fr[0][:2])

from scipy import ndimage
def cells(i):
    a,m,fr=frames(i)
    res=[]
    for row in fr:
        y0=min(c[1] for c in row); y1=max(c[3] for c in row)
        X0=min(c[0] for c in row); X1=max(c[2] for c in row)
        sub=m[y0:y1,X0:X1]
        lab,n=ndimage.label(ndimage.binary_dilation(sub,iterations=2))
        lab=lab*sub
        cen=ndimage.center_of_mass(sub,lab,range(1,n+1))
        for (x0,_,x1,_) in row:
            keep=np.zeros_like(sub)
            for k,(cy,cx) in enumerate(cen):
                if x0-X0<=cx<x1-X0: keep|=(lab==k+1)
            res.append((a[y0:y1,X0:X1],keep))
    return res
def dot(i):
    a=np.array(Image.open(f'{i}.png').convert('RGB')).astype(float)
    gx=np.abs(np.diff(a,axis=1)).sum(2).sum(0)
    best=[]
    for p in np.arange(2.5,8,0.02):
        for o in np.arange(0,p,0.25):
            idx=np.round(np.arange(o,len(gx)-1,p)).astype(int)
            best.append((gx[idx].mean(),p,o))
    best.sort(reverse=True); return best[:2]
