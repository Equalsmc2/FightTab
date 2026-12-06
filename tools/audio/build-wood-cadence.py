import numpy as np, scipy.signal as sig, zipfile, subprocess, json, os, sys
from pathlib import Path
z=zipfile.ZipFile(sys.argv[1]); sr=44100
cache={}; manifest=json.loads(Path('docs/audio/sources.json').read_text())
def sample(name,secs,reverse=False,hp=45,lp=14000):
 n=next(n for n in z.namelist() if n.endswith('/'+name)); data=z.read(n)
 x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i','pipe:0','-f','f32le','-ac','1','-ar',str(sr),'pipe:1'],input=data),dtype=np.float32).astype(float)
 peak=np.max(abs(x)); nz=np.flatnonzero(abs(x)>peak*.018); x=x[max(0,nz[0]-90):min(len(x),nz[-1]+180)] if len(nz) else x
 x=x[:int(sr*secs)]; x=sig.sosfilt(sig.butter(2,[hp,lp],btype='bandpass',fs=sr,output='sos'),x)
 if reverse:x=x[::-1].copy()
 if len(x)>0:x*=min(4,.74/max(.0001,np.max(abs(x)))); a=min(len(x)//3,int(sr*.004)); d=min(len(x)//3,int(sr*.026)); x[:a]*=np.linspace(0,1,a);x[-d:]*=np.linspace(1,0,d)
 return x,n

def mix(name,duration,layers,bass=0):
 y=np.zeros(int(duration*sr)); sources=[]
 for source,sec,rev,hp,lp,offset,gain in layers:
  x,n=sample(source,sec,rev,hp,lp);j=int(offset*sr);l=min(len(x),len(y)-j);y[j:j+l]+=gain*x[:l];sources.append({'source':n,'reverse':rev,'offset':offset,'gain':gain,'highpass':hp,'lowpass':lp})
 if bass:
  t=np.arange(len(y))/sr;y+=bass*np.sin(2*np.pi*(95*t-36*t*t))*np.exp(-t*27)*np.minimum(1,t/.004)
 y=np.tanh(y*1.12);y*=.84/max(.01,np.max(abs(y)));y[-int(.014*sr):]*=np.linspace(1,0,int(.014*sr));
 subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','96k','docs/audio/'+name+'.mp3'],input=y.astype('<f4').tobytes(),check=True)
 manifest[name+'.mp3']={'layers':sources,'durationProcessed':duration,'peakProcessed':float(np.max(abs(y))),'rmsProcessed':float(np.sqrt(np.mean(y*y))),'originalSynthBass':bass}
A=lambda n,t,r,h,l,o,g:(n,t,r,h,l,o,g)
mix('wood-capture-1',.25,[A('Move_DashStop.wav',.18,True,160,5500,0,.72),A('014_electric_s.wav',.065,False,750,10000,.09,.32),A('SE029_DashBrake.wav',.15,False,60,2400,.085,.48)],.07)
mix('wood-capture-2',.24,[A('000_airdash_2.wav',.17,True,190,7300,0,.62),A('SE029_DashBrake.wav',.13,False,65,3300,.07,.57)],.08)
mix('wood-release-1',.28,[A('SE_VisionDash.wav',.22,False,90,10000,0,.8),A('SE_ClothesSwing1.wav',.13,False,550,11000,.01,.34),A('Cmn_Shock.wav',.10,False,50,2200,0,.25)],.19)
mix('wood-release-2',.29,[A('000_airdash_1.wav',.25,False,90,11000,0,.72),A('SE049_SpecialSwing.wav',.18,False,160,6400,.025,.39)],.20)
mix('wood-crash',.28,[A('Hit_PunchD.wav',.22,False,65,7600,0,.73),A('SE029_DashBrake.wav',.19,False,100,5200,.01,.50)],.23)
mix('wood-punch',.28,[A('025_cleanhit_grap.wav',.23,False,55,6000,0,.72),A('Atk_MagicImpact.wav',.19,False,300,10000,.015,.44)],.23)
mix('wood-counter',.15,[A('SE_ClothesSwing2.wav',.12,False,120,8500,0,.63),A('014_electric_s.wav',.06,False,950,11000,.025,.40)],.06)
mix('wood-bounce',.24,[A('SE028_RunDash.wav',.14,False,150,7500,.01,.54),A('000_airdash_0.wav',.21,False,120,10000,0,.7)],.10)
Path('docs/audio/sources.json').write_text(json.dumps(manifest,indent=2))
print('Authored active composites:',[(k,round(v['rmsProcessed'],3)) for k,v in manifest.items() if k.startswith('wood-')])
