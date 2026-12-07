#!/usr/bin/env python3
"""Non-Cannon share material V3: reproducible periodic math, no AI artwork.
Run from anywhere with numpy and Pillow. Transparent PNG + looping GIF.
"""
from pathlib import Path
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]; OUT=ROOT/'docs/share'
S=288; R=116; N=120; FPS=20
v=(np.arange(S,dtype=np.float32)+.5-S/2)/R; X,Y=np.meshgrid(v,v)
TAU=2*np.pi

def rgb(h): return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],np.float32)
def mix(a,b,w): return a*(1-w[...,None])+b*w[...,None] if np.ndim(w) else a*(1-w)+b*w
PALETTES={
 'play': ['355b82','5479bd','73cbd1','b5e3d0','a19cdb','dbd5ee','e1b5c9'],
 'room': ['53416f','9b709e','d99cad','f1c59f','b7a7df','f0dcce','bd80b0']}

def frame(i,kind):
    t=TAU*i/N
    base,blue,teal,mint,violet,pearl,warm=map(rgb,PALETTES[kind])
    x=(X-.045*np.sin(t+.5))/(1+.016*np.sin(t-.4)); y=(Y-.025*np.cos(t))/(1+.016*np.sin(t-.4))
    a=np.arctan2(y,x)
    boundary=1+.076*np.sin(3*a+t+.4)+.042*np.cos(2*a-t+.8)+.018*np.sin(4*a-2*t+.3)
    r=np.hypot(x,y)/boundary
    dx=x/boundary;dy=y/boundary
    nz=np.sqrt(np.clip(1-r*r,0,1))
    u=dx+.12*np.sin(2.6*dy+t)+.045*np.sin(4*dx-2*t)
    v=dy+.11*np.cos(2.5*dx-t+.3)
    def lobe(px,py,k):return np.exp(-k*((u-px)**2+(v-py)**2))
    l1=lobe(.52*np.cos(t+.4),.49*np.sin(t+.4),1.95)
    l2=lobe(.57*np.cos(-t+2.5),.43*np.sin(-t+2.5),2.35)
    l3=lobe(.45*np.sin(2*t+1.4),.46*np.cos(t+.7),3.1)
    l4=lobe(.50*np.cos(t-1.8),.52*np.sin(t-1.8),4.6)
    c1=mix(blue,teal,.5+.5*np.sin(t-.8));c2=mix(mint,violet,.5+.5*np.cos(t+.6));c3=mix(violet,warm,.5+.5*np.sin(t+1.7))
    col=mix(base,c1,.23+.72*l1);col=mix(col,c2,.82*l2);col=mix(col,c3,.72*l3);col=mix(col,pearl,.34*l4)
    lit=np.clip(.52*nz-.24*dx-.19*dy+.16*(dx*np.cos(t)+dy*np.sin(t)),0,1)
    col=col*(.85+.23*lit[...,None]);highlight=lobe(-.27+.22*np.sin(t),-.34+.16*np.cos(t),5.1)
    col=mix(col,pearl,.27*highlight*(.45+.55*nz))
    col=mix(col,mix(base,c1,.32),.24*(1-nz)**2)
    q=np.clip((r-(1-1.3/R))/(1.3/R),0,1);alpha=1-q*q*(3-2*q)
    rgba=np.uint8(np.rint(np.clip(np.dstack((col,alpha)),0,1)*255));rgba[rgba[:,:,3]==0,:3]=0
    return rgba

def render(kind):
    stem=OUT/f'living-orb-{kind}-v3'; frames=[frame(i,kind) for i in range(N)]
    Image.fromarray(frames[0]).save(str(stem)+'.png',optimize=True)
    samples=np.concatenate([a[a[:,:,3]>128,:3][::13] for a in frames[::5]]); w=256;h=len(samples)//w
    pal=Image.fromarray(samples[:h*w].reshape(h,w,3)).quantize(colors=128,method=Image.Quantize.MEDIANCUT)
    colors=pal.getpalette()[:128*3];full=colors+colors[:3]*128;pal.putpalette(full)
    bayer=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]],np.float32)
    dither=(np.tile(bayer,(S//4,S//4))-.5*15)*.39
    gif=[]
    for a in frames:
        pixels=np.uint8(np.clip(a[:,:,:3].astype(np.float32)+dither[...,None],0,255))
        im=Image.fromarray(pixels).quantize(palette=pal,dither=Image.Dither.NONE)
        p=np.array(im);p[a[:,:,3]<128]=255
        im=Image.fromarray(p,mode='P');im.putpalette(full);gif.append(im)
    gif[0].save(str(stem)+'.gif',save_all=True,append_images=gif[1:],duration=1000//FPS,loop=0,transparency=255,disposal=2,optimize=False)
    print(kind, [(p.name,p.stat().st_size) for p in OUT.glob(stem.name+'.*')],flush=True)
if __name__=='__main__':
    for kind in ('play','room'): render(kind)
