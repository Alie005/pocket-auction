"""Removes leftover grey shadow wisps from the bottom of each sliced prefab."""
from PIL import Image
import numpy as np, glob
from scipy import ndimage as ndi
for f in glob.glob('assets/items/*.png'):
    im=Image.open(f).convert('RGBA'); a=np.array(im).astype(int); h=a.shape[0]
    rgb=a[...,:3]; mx=rgb.max(2); mn=rgb.min(2); sat=(mx-mn)/np.maximum(mx,1)
    low=np.zeros(a.shape[:2],bool); low[int(h*.72):]=True
    wisp=low&(sat<.12)&(mx>=150)&(mx<=238)&(a[...,3]>0)
    if 'key' in f: wisp=low&(sat<.07)&(mx>=185)&(mx<=238)&(a[...,3]>0)
    al=a[...,3]>40; al&=~wisp
    al=ndi.binary_opening(al,iterations=2); lab,n=ndi.label(al)
    if n>1:
        sz=ndi.sum(al,lab,range(1,n+1)); al=np.isin(lab,[i+1 for i,s in enumerate(sz) if s>=.02*sz.max()])
    al=ndi.binary_closing(al,iterations=2)
    out=im.copy(); alpha=Image.fromarray((al*255).astype('uint8')).filter(__import__('PIL.ImageFilter',fromlist=['x']).GaussianBlur(.7))
    out.putalpha(alpha); bb=out.getbbox(); out=out.crop(bb); out.save(f); print(f,out.size)
