#!/usr/bin/env python3
"""Offline, deterministic straight-alpha render of the Non-Cannon GLSL orb material.
Requires numpy and Pillow. No browser, network, generative model, or external art.
The stationary material math is transcribed from docs/js/noncannon-gl.js::orb;
colors and identity are read from the actual Online target. No glow outside the
silhouette: additive room light cannot be represented on an arbitrary chat background.
"""
from pathlib import Path
import re
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SIZE = 1200
RADIUS = 300  # fits a centered ~1.91:1 crop with breathing room
TIME = 17.0
source = (ROOT / 'docs/js/noncannon.js').read_text()
rows = re.findall(r"\{id:'([^']+)'.*?a:'#([0-9a-fA-F]{6})',b:'#([0-9a-fA-F]{6})'", source)
idx, (_, a, b) = next((i, row) for i, row in enumerate(rows) if row[0] == 'online')
A, B = [np.array([int(h[i:i+2], 16)/255 for i in (0,2,4)]) for h in (a,b)]
t = TIME * 2*np.pi/180
id = idx * 1.31
v = (np.arange(SIZE, dtype=np.float32)+.5-SIZE/2)/RADIUS
x, y = np.meshgrid(v,v)
r = np.hypot(x,y)
nz = np.sqrt(np.maximum(1-r*r, 0))
dx,dy=x/np.maximum(r,1),y/np.maximum(r,1)
def lobe(px,py,k):
    return np.exp(-((dx-px)**2+(dy-py)**2)*k)
l1=lobe(.38*np.sin(t*5+id),-.27+.26*np.cos(t*4+id),3.5)
l2=lobe(-.40*np.cos(t*4+id),.32*np.sin(t*3-id)+.25,2.8)
l3=lobe(.42*np.cos(t*3+id+2),.33*np.sin(t*5+id),3.8)
def mix(a,b,w):
    if np.ndim(w): w=w[...,None]
    return a*(1-w)+b*w
pearl=mix(A,np.array([1,.97,.94]),.5)
accent=mix(A[[1,2,0]],A,.30)
col=mix(B*.92,A,.30+.68*l1)
col=mix(col,accent,l2*.72)
col=mix(col,pearl,l3*.47)
col=col*(.76+.24*nz[...,None])+mix(A,pearl,.32)*((1-nz)**2*.15)[...,None]
# Stationary glow = 0, wobble = 0, squash = 1, reflection = 0.
q=np.clip((r-(1-2/RADIUS))/(2/RADIUS),0,1)
alpha=1-q*q*(3-2*q)
rgba=np.uint8(np.rint(np.clip(np.dstack((col,alpha)),0,1)*255))
rgba[rgba[:,:,3]==0,:3]=0
out=ROOT/'docs/share/noncannon-orb-v1.png'
Image.fromarray(rgba,'RGBA').save(out,optimize=True)
print(out, out.stat().st_size)
