"""Build the homepage globe's summer surface.

Usage: python3 make-summer.py <public/images/globe/> <earth-blue-marble.jpg from npm three-globe>
"""
import sys
import numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS=None
R=sys.argv[1]
W,H=8192,4096
def load(p): return Image.open(p).convert('RGB').resize((W,H),Image.LANCZOS)
A=load(R+'nasa-satellite-8k.jpg'); C=load(sys.argv[2]); B=load(R+'nasa-blue-marble.jpg')
bl=lambda im,r: im.filter(ImageFilter.BoxBlur(r)).filter(ImageFilter.BoxBlur(r))
r=10
Ab,Bb,Cb=bl(A,r),bl(B,r),bl(C,r)
ss=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def snow(im):
    out=np.zeros((H,W),np.uint8)
    for y in range(0,H,512):
        x=np.asarray(im.crop((0,y,W,y+512)),np.float32)/255; mn=x.min(2);mx=x.max(2)
        out[y:y+512]=(255*ss(mn,.27,.45)*ss(-(mx-mn)/(mx+1e-3),-.32,-.18)).astype(np.uint8)
    return Image.fromarray(out)
def water(im):
    out=np.zeros((H,W),np.uint8)
    for y in range(0,H,512):
        x=np.asarray(im.crop((0,y,W,y+512)),np.float32)/255
        out[y:y+512]=(255*ss(x[...,2]-np.maximum(x[...,0],x[...,1]*.9),.02,.07)).astype(np.uint8)
    return Image.fromarray(out)
sA=snow(A).filter(ImageFilter.MaxFilter(5)); sC=snow(C).filter(ImageFilter.MaxFilter(9))
sA,sCd,sCw=bl(sA,3),bl(sC,4),bl(sC,40)
wat=water(C)
out=np.zeros((H,W,3),np.uint8)
S=512
for y in range(0,H,S):
    g=lambda im:np.asarray(im.crop((0,y,W,y+S)),np.float32)/255
    a,b,c,ab,bb,cb=map(g,(A,B,C,Ab,Bb,Cb)); sa,sc,scw,w=(g(i)[...,None] for i in (sA,sCd,sCw,wat))
    lat=(90-(np.arange(y,y+S)+.5)/H*180)[:,None,None]
    # summer color from the 2002 mosaic in the north, settled toward the newer one
    grey=bb.mean(2,keepdims=True); bs=grey+(bb-grey)*.80; bs=bs*np.array([1.0,.98,1.0],np.float32)
    north=np.maximum(ss(lat,22,44)*.8, ss(lat,42,52)); north=np.maximum(north,np.clip(scw*1.8,0,1)*ss(lat,20,35))
    ice=ss(bb.min(2,keepdims=True),.62,.8)
    tone=cb*(1-north)+bs*north
    la=lambda x:x.mean(2,keepdims=True)
    da=np.clip((la(a)+.03)/(la(ab)+.03),.6,1.6); dc=np.clip((la(c)+.03)/(la(cb)+.03),.6,1.6); db=np.clip((la(b)+.03)/(la(bb)+.03),.6,1.6)
    hi=ss(lat,44,54); sa=np.maximum(sa,ss(lat,58,64)); dn=dc*(1-sc)+db*sc; dn=dn*(1-hi)+db*hi; d=da*(1-sa)+dn*sa
    land=tone*d
    # Real ice stays: Greenland, Antarctica, high peaks.
    south=ss(-lat,50,58)
    land=land*(1-south)+c*south
    sea=c; w=w*(1-np.clip(sc*2,0,1)*ss(lat,45,55)*(1-ss(b.min(2,keepdims=True),.45,.7)))
    res=land*(1-w)+np.where(lat>55,np.minimum(sea,np.array([.12,.29,.52],np.float32)),sea)*w
    out[y:y+S]=(np.clip(res,0,1)*255+.5).astype(np.uint8)
# Close the seam at the date line.
k=26; t=(np.arange(1,k+1)/(k+1))[None,:,None]
out[:,W-k:]=(out[:,W-k-1:W-k]*(1-t)+out[:,:1]*t+.5).astype(np.uint8)
im=Image.fromarray(out)

im.save(R+'nasa-summer-8k.jpg',quality=84,optimize=True,progressive=True)
im.resize((4096,2048),Image.LANCZOS).save(R+'nasa-summer-4k.jpg',quality=85,optimize=True,progressive=True)
im.resize((2048,1024),Image.LANCZOS).save(R+'nasa-summer-2k.jpg',quality=85,optimize=True,progressive=True)
