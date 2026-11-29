import numpy as np, itertools, sys
from PIL import Image
def load(n,fw):
    a=np.array(Image.open(f'/home/claude/enemies2/{n}.png')).astype(float); k=a.shape[1]//fw
    return [a[:,i*fw:(i+1)*fw] for i in range(k)]
def shift(f,dx,dy):
    return np.roll(np.roll(f,dy,0),dx,1)
def upper(f):
    m=f[...,3]>0; ys=np.where(m.any(1))[0]; cut=ys.min()+int((ys.max()-ys.min())*.6)
    g=f.copy(); g[cut:]=0; return g
def dist(a,b):
    return np.abs(a[...,:3]*(a[...,3:]>0)-b[...,:3]*(b[...,3:]>0)).mean()+ 40*np.abs((a[...,3]>0).astype(float)-(b[...,3]>0)).mean()
def register(fr):
    ref=upper(fr[0]); out=[fr[0]]
    for f in fr[1:]:
        best=min(((dist(upper(shift(f,dx,0)),ref),dx) for dx in range(-2,3)))
        out.append(shift(f,best[1],0))
    return out
def order(fr):
    n=len(fr); D=np.array([[dist(a,b) for b in fr] for a in fr])
    def cost(p): return sum(D[p[i],p[(i+1)%n]] for i in range(n))
    orig=list(range(n)); best=orig; bc=cost(orig)
    # 2-opt から始めて改善（向きは問わない）
    p=orig[:]; improved=True
    while improved:
        improved=False
        for i in range(1,n-1):
            for j in range(i+1,n):
                q=p[:i]+p[i:j+1][::-1]+p[j+1:]
                if cost(q)<cost(p)-1e-9: p=q; improved=True
    return orig,bc,p,cost(p),D
if __name__=='__main__':
    for n,fw in (('boar',69),('knight',62),('demon',73)):
        fr=register(load(n,fw)); o,oc,p,pc,D=order(fr)
        steps=[round(D[p[i],p[(i+1)%len(p)]],1) for i in range(len(p))]
        print(n,'orig cost',round(oc,1),'new',round(pc,1),p,steps)
