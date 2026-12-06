#!/usr/bin/env python3
"""Reproducible Non-Cannon share loops. numpy/Pillow + ffmpeg; no generated AI art.
Transcribes the same material as render-share-orb.py, with bounded periodic
material phase and the runtime's Cartesian wobble. Outputs static, GIF and MP4.
"""
from pathlib import Path
import re, subprocess
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'docs/share'
S=512; R=132; N=144; FPS=24
rows=re.findall(r"\{id:'([^']+)'.*?a:'#([0-9a-fA-F]{6})',b:'#([0-9a-fA-F]{6})'",(ROOT/'docs/js/noncannon.js').read_text())
v=(np.arange(S,dtype=np.float32)+.5-S/2)/R
X,Y=np.meshgrid(v,v)
def mix(a,b,w):
    if np.ndim(w): w=w[...,None]
    return a*(1-w)+b*w
def rgb(h):return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],dtype=np.float32)
def frame(i, kind):
    idx,(_,a,b)=next((j,row) for j,row in enumerate(rows) if row[0]==('online' if kind=='play' else 'bots'))
    A,B=rgb(a),rgb(b)
    if kind=='room': A,B=rgb('e9c2df'),rgb('575184') # authored warm variation on same shader
    phase=2*np.pi*i/N; t=17*2*np.pi/180+.22*np.sin(phase)+.09*np.sin(2*phase)
    x=X/(1+.013*np.sin(phase)); y=Y/(1-.013*np.sin(phase)); r=np.hypot(x,y)
    wobble=.018*np.sin(phase+.4)-.018*np.sin(.4)
    r=r*(1+wobble*(x*x-y*y)*.65+wobble*x*y*.35)
    dx=x/np.maximum(r,1);dy=y/np.maximum(r,1);nz=np.sqrt(np.maximum(1-dx*dx-dy*dy,0));identity=idx*1.31
    def lobe(px,py,k):return np.exp(-((dx-px)**2+(dy-py)**2)*k)
    l1=lobe(.38*np.sin(t*5+identity),-.27+.26*np.cos(t*4+identity),3.5)
    l2=lobe(-.40*np.cos(t*4+identity),.32*np.sin(t*3-identity)+.25,2.8)
    l3=lobe(.42*np.cos(t*3+identity+2),.33*np.sin(t*5+identity),3.8)
    pearl=mix(A,np.array([1,.97,.94],np.float32),.5);accent=mix(A[[1,2,0]],A,.30)
    col=mix(B*.92,A,.30+.68*l1);col=mix(col,accent,l2*.72);col=mix(col,pearl,l3*.47)
    col=col*(.76+.24*nz[...,None])+mix(A,pearl,.32)*((1-nz)**2*.15)[...,None]
    q=np.clip((r-(1-1.5/R))/(1.5/R),0,1);alpha=1-q*q*(3-2*q)
    rgba=np.uint8(np.rint(np.clip(np.dstack((col,alpha)),0,1)*255));rgba[rgba[:,:,3]==0,:3]=0
    return rgba

def render(kind):
    stem=OUT/f'living-orb-{kind}-v1'
    still=frame(0,kind);Image.fromarray(still).save(str(stem)+'.png',optimize=True)
    # A single global palette prevents frame-to-frame palette flicker. Reserve 255 for alpha.
    samples=[]
    for i in range(0,N,8):
        a=frame(i,kind);samples.append(a[a[:,:,3]>128,:3][::9])
    samples=np.concatenate(samples); w=256; h=len(samples)//w
    palette=Image.fromarray(samples[:h*w].reshape(h,w,3)).quantize(colors=96,method=Image.Quantize.MEDIANCUT)
    colors=palette.getpalette()[:96*3]; palette.putpalette(colors+colors[:3]*(256-96))
    gif=[]; durations=[]
    enc=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{S}x{S}','-framerate',str(FPS),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',str(stem)+'.mp4'],stdin=subprocess.PIPE) if kind=='play' else None
    for i in range(N):
        a=frame(i,kind); im=Image.fromarray(a[:,:,:3]).quantize(palette=palette,dither=Image.Dither.NONE)
        p=np.array(im);p[a[:,:,3]<128]=255
        im=Image.fromarray(p,mode='P');im.putpalette(colors+colors[:3]*(256-96));gif.append(im)
        durations.append(10*(round((i+1)*100/FPS)-round(i*100/FPS)))
        if enc:
            alpha=a[:,:,3:4].astype(np.float32)/255
            comp=np.rint(a[:,:,:3]*alpha+np.array([14,15,21],np.float32)*(1-alpha)).astype(np.uint8)
            enc.stdin.write(comp.tobytes())
    gif[0].save(str(stem)+'.gif',save_all=True,append_images=gif[1:],duration=durations,loop=0,transparency=255,disposal=2,optimize=False)
    if enc:
        enc.stdin.close(); assert enc.wait()==0
    print(kind,[(p.name,p.stat().st_size) for p in OUT.glob(stem.name+'.*')],flush=True)
if __name__=='__main__':
    render('play');render('room')
