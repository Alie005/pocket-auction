"""Slice a 3x3 transparent auction-item spritesheet into normalized PNGs."""
from argparse import ArgumentParser
from pathlib import Path

from PIL import Image
import numpy as np
from scipy import ndimage as ndi

parser = ArgumentParser()
parser.add_argument("source", type=Path, help="RGBA 3x3 spritesheet")
parser.add_argument("--output", type=Path, default=Path("assets/items"))
args = parser.parse_args()

im = Image.open(args.source).convert("RGBA")
rgba = np.array(im)
alpha = rgba[..., 3]
H, W = alpha.shape

# The new sheet is already transparent. Keep antialiased edges, but discard
# isolated transparent-edge noise before cropping each cell.
fg = alpha > 8
names=['painting','ruby','clock','telescope','teapot','key','pearls','vase','crown_coin']
for k,name in enumerate(names):
    r,c=divmod(k,3)
    y0,y1,x0,x1=int(r*W/3),int((r+1)*W/3),int(c*W/3),int((c+1)*W/3)
    m=np.zeros_like(fg); m[y0:y1,x0:x1]=fg[y0:y1,x0:x1]
    m=ndi.binary_opening(m,iterations=1)
    l2,n2=ndi.label(m); sz=ndi.sum(m,l2,range(1,n2+1))
    m=np.isin(l2,[i+1 for i,s in enumerate(sz) if s>=max(100,.005*sz.max())])
    m=ndi.binary_closing(m,iterations=1)
    ys,xs=np.where(m); by0,by1=ys.min(),ys.max()
    alpha_out=np.where(m,alpha,0).astype('uint8')
    out=rgba.copy(); out[...,3]=alpha_out
    bb=(max(0,xs.min()-8),max(0,ys.min()-8),min(W,xs.max()+9),min(H,ys.max()+9))
    t=Image.fromarray(out).crop(bb)
    s=256/max(t.size)
    t=t.resize((round(t.width*s),round(t.height*s)),Image.Resampling.LANCZOS)
    args.output.mkdir(parents=True,exist_ok=True)
    t.save(args.output/f'{name}.png')
    print(name,t.size)
