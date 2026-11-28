"""Builds the clean stage plate + UI icon sprites from the supplied scene mock-up."""
import cv2, numpy as np
from PIL import Image
from scipy import ndimage as ndi
SRC='/mnt/user-data/uploads/1795791606868_image.png'
im=cv2.imread(SRC)
plate=im[0:725,:].copy()
mask=np.zeros(plate.shape[:2],np.uint8)
for x0,y0,x1,y1 in [(380,14,852,114),(376,130,858,250),(864,172,1094,300)]:
    mask[y0:y1,x0:x1]=255
mask=cv2.dilate(mask,np.ones((7,7),np.uint8))
# inpaint on a half-size copy, blur, then upsample: the background there is soft and out of focus
sm=cv2.resize(plate,None,fx=.5,fy=.5); mm=cv2.resize(mask,None,fx=.5,fy=.5,interpolation=cv2.INTER_NEAREST)
ip=cv2.inpaint(sm,mm,9,cv2.INPAINT_TELEA); ip=cv2.GaussianBlur(ip,(0,0),6)
ip=cv2.resize(ip,(plate.shape[1],plate.shape[0]),interpolation=cv2.INTER_CUBIC)
m3=cv2.GaussianBlur(mask,(0,0),3)[...,None]/255.0
out=(plate*(1-m3)+ip*m3).astype(np.uint8)
Image.fromarray(cv2.cvtColor(out,cv2.COLOR_BGR2RGB)).save('assets/plate.webp',quality=88)
Image.fromarray(cv2.cvtColor(out,cv2.COLOR_BGR2RGB)).save('/tmp/plate_check.png')
rgb=Image.open(SRC).convert('RGB'); a=np.array(rgb).astype(int)
ICONS={ # name: (x0,y0,x1,y1)
 'coin':(196,836,270,906),'gavel':(608,38,662,88),'help':(930,26,1004,100),'gear':(1030,26,1104,100),'menu':(1130,26,1204,100),
 'stopwatch':(890,194,952,254),'target':(608,766,660,818),'trophy':(996,780,1048,828),
 'medal1':(992,844,1026,880),'medal2':(992,898,1026,934),'medal3':(992,953,1026,989),
 'crown':(1032,846,1074,880),'star':(1034,898,1076,934),'bluestar':(1034,954,1072,990),'diamond':(1034,1008,1072,1044),
 'gavel_btn':(176,1002,240,1064),'nav_auction':(92,1148,168,1208),'nav_book':(340,1150,410,1208),'nav_friends':(594,1152,662,1208),'nav_trophy':(840,1148,910,1208),'nav_shop':(1080,1148,1150,1208),
 'laurel_l':(396,158,448,242),'laurel_r':(788,158,840,242)}
for n,(x0,y0,x1,y1) in ICONS.items():
    c=a[y0:y1,x0:x1]; h,w=c.shape[:2]
    border=np.concatenate([c[0],c[-1],c[:,0],c[:,-1]]); bg=np.median(border,axis=0)
    d=np.sqrt(((c-bg)**2).sum(2)); fg=d>34
    if n in('help','gear','menu'):
        yy,xx=np.mgrid[:h,:w]; fg=((xx-w/2)**2+(yy-h/2)**2)<=(min(h,w)/2-1)**2
    else:
        fg=ndi.binary_opening(fg,iterations=1); lab,k=ndi.label(fg)
        if k: fg=np.isin(lab,[i+1 for i,s in enumerate(ndi.sum(fg,lab,range(1,k+1))) if s>=.08*max(ndi.sum(fg,lab,range(1,k+1)))])
        fg=ndi.binary_closing(fg,iterations=2); fg=ndi.binary_fill_holes(fg)
    al=Image.fromarray((ndi.binary_erosion(fg,iterations=1)*255).astype('uint8')).filter(__import__('PIL.ImageFilter',fromlist=['x']).GaussianBlur(.8))
    t=Image.fromarray(c.astype('uint8')).convert('RGBA'); t.putalpha(al)
    bb=t.getbbox(); t=t.crop(bb) if bb else t; t.save(f'assets/ui/{n}.png')
print('ok')
