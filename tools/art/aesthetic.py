#!/usr/bin/env python3
"""Offline perceptual art diagnostics. No learned beauty score, no runtime dependency."""
import argparse, hashlib, json, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

def lab(rgb):
    rgb=np.asarray(rgb,dtype=float)/255
    lin=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
    lms=lin@np.array([[.4122214708,.5363325363,.0514459929],[.2119034982,.6806995451,.1073969566],[.0883024619,.2817188376,.6299787005]]).T
    return np.cbrt(lms)@np.array([[.2104542553,.793617785,-.0040720468],[1.9779984951,-2.428592205,.4505937099],[.0259040371,.7827717662,-.808675766]]).T

def q(a,p): return float(np.percentile(a,p)) if a.size else 0.
def roundv(v):return round(float(v),5)
def analyze(file, crop=None, maps=None):
    im=Image.open(file).convert('RGBA')
    if crop: im=im.crop(tuple(crop))
    if im.width*im.height>16_000_000: raise ValueError('Image too large; crop or use native resolution')
    raw=np.asarray(im); valid=raw[:,:,3]>=128
    if not valid.any(): raise ValueError('No visible pixels')
    L=lab(raw[:,:,:3]); v=L[:,:,0]; c=np.hypot(L[:,:,1],L[:,:,2]); hue=(np.degrees(np.arctan2(L[:,:,2],L[:,:,1]))+360)%360
    edge=np.zeros(v.shape); dx=np.linalg.norm(L[:,1:]-L[:,:-1],axis=2); dy=np.linalg.norm(L[1:]-L[:-1],axis=2)
    mx=valid[:,1:]&valid[:,:-1]; my=valid[1:]&valid[:-1]; edge[:,1:]+=dx*mx;edge[1:]+=dy*my
    energy=edge[valid]; hist=np.histogram(v[valid],bins=16,range=(0,1))[0]; p=hist[hist>0]/hist.sum(); entropy=-np.sum(p*np.log2(p))/4
    huehist=np.histogram(hue[valid&(c>.04)],bins=12,range=(0,360))[0]; hh=huehist/(huehist.sum() or 1)
    sal=edge+.25*c; sal*=valid; yy,xx=np.indices(v.shape); mass=sal.sum(); center=[float((xx*sal).sum()/mass/max(1,im.width-1)),float((yy*sal).sum()/mass/max(1,im.height-1))] if mass else [.5,.5]
    # Compare horizontal lag at several fractions of image width; ignore constant signals.
    reps=[]
    for lag in sorted({max(1,round(im.width*f)) for f in [.025,.05,.1,.2,.25,.33]}):
        if lag>=im.width: continue
        mask=valid[:,lag:]&valid[:,:-lag]; a=v[:,lag:][mask]; b=v[:,:-lag][mask]
        if len(a)>3 and a.std()>1e-8 and b.std()>1e-8: reps.append([lag,roundv(np.corrcoef(a,b)[0,1])])
    scales=[]; counts=[]
    for step in [1,2,4,8,16,32]:
        if step>min(im.size):continue
        h,w=v.shape; H=h//step*step;W=w//step*step
        vals=edge[:H,:W].reshape(H//step,step,W//step,step); counts.append([step,int(np.sum(vals.max(axis=(1,3))>.08))]); scales.append([step,roundv(np.mean(vals.mean(axis=(1,3))>.035))])
    usable=[(s,n) for s,n in counts if n>0]; dim= -np.polyfit(np.log([s for s,n in usable]),np.log([n for s,n in usable]),1)[0] if len(usable)>=3 else None
    # Local isolated texels only where center and all neighbors visible; delta E threshold avoids RGB noise.
    inner=L[1:-1,1:-1]; iso=np.ones(inner.shape[:2],dtype=bool); ok=valid[1:-1,1:-1].copy()
    for dy0,dx0 in [(0,1),(2,1),(1,0),(1,2)]:
        other=L[dy0:dy0+inner.shape[0],dx0:dx0+inner.shape[1]]; iso&=np.linalg.norm(inner-other,axis=2)>.035; ok&=valid[dy0:dy0+inner.shape[0],dx0:dx0+inner.shape[1]]
    # 4x4 grid is normalized local contrast, not a claim of perceptual saliency.
    cells=[]
    for row in np.array_split(edge,4,axis=0):
        cells.append([roundv(z.mean()) if z.size else 0 for z in np.array_split(row,4,axis=1)])
    metrics={'valueSpan':q(v[valid],90)-q(v[valid],10),'valueStd':float(v[valid].std()),'chromaMean':float(c[valid].mean()),'chromaP90':q(c[valid],90),'edgeDensity':float((energy>.08).mean()),'edgeMean':float(energy.mean()),'valueEntropy':float(entropy),'isolatedRatio':float((iso&ok).sum()/max(1,ok.sum())),'repetitionPeak':max([0]+[r[1] for r in reps]),'detailBoxDimension':float(dim) if dim is not None else None,'opaqueFraction':float(valid.mean())}
    result={'size':list(im.size),'metrics':{k:roundv(x) if x is not None else None for k,x in metrics.items()},'valueQuantiles':[roundv(q(v[valid],i)) for i in [10,25,50,75,90]],'hueHistogram':[roundv(x) for x in hh],'visualCenter':[roundv(x) for x in center],'detailByScale':scales,'repeatLags':reps,'detailGrid':cells,'imageSha256':hashlib.sha256(Path(file).read_bytes()).hexdigest()}
    if maps:
        d=Path(maps);d.mkdir(parents=True,exist_ok=True);gray=np.uint8(np.clip(v,0,1)*255); Image.fromarray(np.dstack([gray,gray,gray,raw[:,:,3]])).save(d/'value.png')
        heat=np.clip(edge/.25,0,1); pix=np.uint8(np.stack([heat*255,np.sqrt(heat)*135,(1-heat)*65],axis=2)); Image.fromarray(pix).save(d/'detail.png')
        guide=im.copy();draw=ImageDraw.Draw(guide);w,h=im.size
        for f in [1/3,2/3,.382,.618]:
            draw.line((round(w*f),0,round(w*f),h),fill=(255,210,100,190));draw.line((0,round(h*f),w,round(h*f)),fill=(255,210,100,190))
        x,y=center[0]*(w-1),center[1]*(h-1);draw.ellipse((x-5,y-5,x+5,y+5),outline='white',width=2);guide.save(d/'composition.png')
    return result

def separation(background, sprite, x, y, out=None):
    bg=Image.open(background).convert('RGBA'); fg=Image.open(sprite).convert('RGBA')
    if x<0 or y<0 or x+fg.width>bg.width or y+fg.height>bg.height:raise ValueError('Sprite must fit inside background')
    raw=np.asarray(fg); mask=raw[:,:,3]>=128; h,w=mask.shape
    padded=np.pad(mask,1,constant_values=False); inside=mask.copy()
    for i,j in [(0,1),(2,1),(1,0),(1,2)]:inside &= padded[i:i+h,j:j+w]
    rim=mask & ~inside
    if not rim.any():raise ValueError('Sprite has no visible edge')
    bgcrop=np.asarray(bg.crop((x,y,x+w,y+h)))
    f=lab(raw[:,:,:3]); b=lab(bgcrop[:,:,:3]); delta=np.linalg.norm(f-b,axis=2)[rim]; value=np.abs(f[:,:,0]-b[:,:,0])[rim]
    if out:
        composite=bg.copy();composite.alpha_composite(fg,(x,y));composite.save(out)
    return {'position':[x,y],'samples':int(rim.sum()),'boundaryDeltaE10':roundv(q(delta,10)),'boundaryDeltaEMedian':roundv(q(delta,50)),'boundaryValue10':roundv(q(value,10)),'lowContrastFraction':roundv(np.mean(delta<.08)),'note':'Underlying background comparison at chosen placement, not a full gameplay occlusion test.'}

def main():
    p=argparse.ArgumentParser();p.add_argument('image');p.add_argument('--crop',nargs=4,type=int);p.add_argument('--maps');p.add_argument('--against');p.add_argument('--sprite');p.add_argument('--at',nargs=2,type=int);p.add_argument('--composite');a=p.parse_args();
    if a.sprite:
        if not a.at:raise ValueError('--sprite requires --at X Y')
        print(json.dumps(separation(a.image,a.sprite,*a.at,a.composite),separators=(',',':')));return
    r=analyze(a.image,a.crop,a.maps)
    if a.against:
        b=analyze(a.against,a.crop);r['delta']={k:roundv(v-b['metrics'][k]) for k,v in r['metrics'].items() if v is not None and b['metrics'][k] is not None}
    print(json.dumps(r,separators=(',',':'),allow_nan=False))
if __name__=='__main__': main()
