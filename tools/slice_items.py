from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage as ndi
im=Image.open('/mnt/user-data/uploads/1795713567764_image.png').convert('RGB')
a=np.array(im).astype(int); R,G,B=a[...,0],a[...,1],a[...,2]
mx=a.max(2); mn=a.min(2); H,W=mx.shape
bgc=(mn>=200)&((mx-mn)<=34)&(B>=R-6)
lab,n=ndi.label(bgc)
idx=np.arange(1,n+1)
area=ndi.sum(bgc,lab,idx)
edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
cnt_dark=ndi.sum(bgc&(mn<236),lab,idx); cnt_lite=ndi.sum(bgc&(mn>=246),lab,idx)
isbg=np.zeros(n+1,bool)
for i in idx:
    if i in edge: isbg[i]=True
    elif area[i-1]>=350 and cnt_dark[i-1]>.08*area[i-1] and cnt_lite[i-1]>.08*area[i-1]: isbg[i]=True
bg=isbg[lab]
fg=~bg
fg=ndi.binary_opening(fg,iterations=2)
names=['painting','ruby','clock','telescope','teapot','key','pearls','vase','crown_coin']
for k,name in enumerate(names):
    r,c=divmod(k,3)
    y0,y1,x0,x1=int(r*W/3),int((r+1)*W/3),int(c*W/3),int((c+1)*W/3)
    m=np.zeros_like(fg); m[y0:y1,x0:x1]=fg[y0:y1,x0:x1]
    ys,xs=np.where(m); by0,by1=ys.min(),ys.max()
    low=np.zeros_like(m); low[int(by1-(by1-by0)*.30):by1+1]=True
    cool=((mx-mn)<=34)&(B>=R-6)&(mx<=234)&(mn>=(172 if name=="key" else 125))
    sh=cool&low
    if name=='ruby':
        low2=np.zeros_like(m); low2[int(by1-(by1-by0)*.2):by1+1]=True
        sh|=(np.minimum(G,B)>=120)&low2
    m&=~sh
    m=ndi.binary_opening(m,iterations=2)
    l2,n2=ndi.label(m); sz=ndi.sum(m,l2,range(1,n2+1))
    m=np.isin(l2,[i+1 for i,s in enumerate(sz) if s>=max(150,.01*sz.max())])
    m=ndi.binary_closing(m,iterations=2)
    holes=ndi.binary_fill_holes(m)&~m
    lh,nh=ndi.label(holes); hs=ndi.sum(holes,lh,range(1,nh+1))
    m|=np.isin(lh,[i+1 for i,s in enumerate(hs) if s<120])
    m=ndi.binary_erosion(m,iterations=2)
    al=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1))
    rgba=im.convert('RGBA'); rgba.putalpha(al)
    ys,xs=np.where(m); bb=(xs.min()-4,ys.min()-4,xs.max()+5,ys.max()+5)
    t=rgba.crop(bb); s=256/max(t.size); t=t.resize((round(t.width*s),round(t.height*s)),Image.LANCZOS)
    t.save(f'assets/items/{name}.png'); print(name,t.size)
