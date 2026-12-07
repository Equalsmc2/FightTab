#!/usr/bin/env python3
"""Build compact playback-synchronized music envelopes. Requires ffmpeg + numpy."""
import base64, json, subprocess
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[2]
rate=12000; hz=25; hop=rate//hz; n=1024
out={}
for p in sorted((root/'docs/music').glob('*.mp3')):
    x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-ac','1','-ar',str(rate),'-f','f32le','-']),dtype='<f4')
    count=(len(x)+hop-1)//hop
    pad=np.pad(x,(n//2,n//2+hop))
    frames=np.lib.stride_tricks.sliding_window_view(pad,n)[::hop][:count]
    rms=np.sqrt(np.mean(frames**2,axis=1))
    fft=np.abs(np.fft.rfft(frames*np.hanning(n),axis=1))/(n/2)
    freq=np.fft.rfftfreq(n,1/rate)
    bands=[np.sqrt(np.sum(fft[:,(freq>=lo)&(freq<hi)]**2,axis=1)) for lo,hi in [(30,220),(220,1800),(1800,6000)]]
    features=np.stack([rms,*bands],axis=1)
    norms=np.maximum(np.percentile(features,97,axis=0),.003)
    q=np.rint(np.clip(features/norms,0,1)**.65*255).astype(np.uint8)
    # Signed 24-point waveform around the playhead, averaged in bins. No runtime decoding/routing.
    wave=frames[:,(n-hop)//2:(n+hop)//2].reshape(count,24,hop//24).mean(axis=2)
    wave=np.rint(np.clip(wave/ max(.03,float(np.percentile(np.abs(wave),98))),-1,1)*127+128).astype(np.uint8)
    data=np.concatenate([q,wave],axis=1)
    out[p.stem]={'duration':len(x)/rate,'hz':hz,'count':count,'data':base64.b64encode(data.tobytes()).decode()}
    print(p.name,count)
(root/'docs/data/music-resonance.js').write_text('/* Generated from the three shipped recordings; 25 Hz, 4 envelopes + 24 waveform samples. */\nFT.MusicResonanceData='+json.dumps(out,separators=(',',':'))+';\n')
